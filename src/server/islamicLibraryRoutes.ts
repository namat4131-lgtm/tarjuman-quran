import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  INITIAL_LIBRARY_AUDIT,
  LIBRARY_AUTHORS_SEED,
  LIBRARY_BOOKS_SEED,
  LIBRARY_CATEGORIES,
  type LibraryAuditMetadata,
  type LibraryAuthorRecord,
  type LibraryBookRecord,
  type LibraryCategoryId,
  type BookFileStatus,
  isSameBookIdentity,
  matchesLibrarySearch,
  normalizeLibraryArabic
} from '../data/islamicLibraryData.ts';
import type { LibraryPdfAttachment, LibraryReportSnapshot } from '../data/islamicLibraryTypes.ts';
import type { OwnerTokenVerifier } from './kidsEncyclopediaRoutes.ts';
import {
  fetchRepoJson,
  getRemoteCacheFilePath,
  getWritableDataDir,
  resolveExistingDataFileSync
} from './remoteDataStore.ts';

interface ReadingProgressEntry {
  bookId: string;
  pdfId: string;
  page: number;
  totalPages: number;
  updatedAt: string;
}

interface PersistedLibraryDb {
  version: number;
  patchesVersion?: number;
  updatedAt: string;
  books: LibraryBookRecord[];
  authors: LibraryAuthorRecord[];
  audit: LibraryAuditMetadata;
  readingProgress: Record<string, ReadingProgressEntry>;
}

interface UploadSessionMeta {
  uploadId: string;
  uploadKey: string;
  bookId: string;
  volumeId?: string;
  replacePdfId?: string;
  originalName: string;
  fileSizeBytes: number;
  totalChunks: number;
  chunkSize: number;
  createdAt: string;
}

const DB_SCHEMA_VERSION = 2;
const LIBRARY_PATCHES_VERSION = 13;
const DATA_ROOT = path.resolve(process.cwd(), 'data');
const LIBRARY_DB_FILE = path.join(DATA_ROOT, 'islamicLibrary.json');
const LIBRARY_PDF_DIR = path.join(DATA_ROOT, 'library-pdfs');
const LIBRARY_CHUNKS_DIR = path.join(DATA_ROOT, 'library-pdf-chunks');
const MAX_PDF_BYTES = 150 * 1024 * 1024; // 150 MB via chunked resumable upload
const MAX_CHUNK_BYTES = 4 * 1024 * 1024;

const ALLOWED_CATEGORIES = new Set<LibraryCategoryId>(LIBRARY_CATEGORIES.map((c) => c.id));
const ALLOWED_STATUSES = new Set<BookFileStatus>([
  'pdf-attached',
  'awaiting-pdf',
  'needs-review',
  'upload-failed'
]);
const AUTHOR_PALETTE = [
  '#06684E',
  '#1C3D7A',
  '#9C4A1A',
  '#733B87',
  '#0F5C73',
  '#7F2944',
  '#2E5D34',
  '#5B4636',
  '#1E3A5F',
  '#4C1D95'
];
const CATEGORY_MAP = new Map(LIBRARY_CATEGORIES.map((c) => [c.id, c]));

const PERMANENTLY_REMOVED_AUTHOR_IDS = new Set([
  'abu-hamzah-al-muhajir',
  'abd-al-rahman-al-dawsari',
  'yaqwb-alfswy',
  'hamud-al-shuaybi-atiyyah-salim-al-abbad',
  'abu-jafr-althawy',
  'ali-al-khudayr',
  'abu-al-nur-al-maqdisi',
  'abw-jfr-mhmd-bn-jryr-altbry'
]);

const PERMANENTLY_REMOVED_BOOK_IDS = new Set([
  'book-muhammad-ibn-abd-al-wahhab-5',
  'book-muhammad-ibn-abd-al-wahhab-13',
  'book-muhammad-ibn-abd-al-wahhab-27',
  'book-muhammad-ibn-abd-al-wahhab-28',
  'book-muhammad-ibn-abd-al-wahhab-30',
  'book-abd-al-rahman-al-dawsari-1',
  'book-abd-al-rahman-al-dawsari-2',
  'book-abd-al-rahman-al-dawsari-3',
  'book-abd-al-rahman-al-dawsari-4',
  'book-aba-butayn-3',
  'book-yaqwb-alfswy-1',
  'book-unknown-140',
  'book-muhammad-ibn-nasr-al-marwazi-3',
  'book-hafiz-al-hakami-2',
  'book-al-tabari-4',
  'book-al-tabari-6',
  'book-yahya-ibn-main-1',
  'book-ibn-waddah-1',
  'book-al-shawkani-6',
  'book-unverified-attribution-group-2',
  'book-imam-al-bukhari-6',
  'book-al-karaji-1',
  'book-al-nawawi-1',
  'book-al-nawawi-5',
  'book-unknown-83',
  'book-unknown-81',
  'book-unknown-82',
  'book-unknown-149',
  'book-unknown-153',
  'book-unknown-125',
  'book-unknown-138',
  'book-hamad-ibn-muammar-3',
  'book-unknown-165',
  'book-unknown-19',
  'book-unknown-171',
  'book-unknown-155',
  'book-hamad-ibn-muammar-5',
  'book-ishaq-ibn-abd-al-rahman-1',
  'book-abd-al-rahman-ibn-hasan-3',
  'book-aba-butayn-8',
  'book-sulayman-ibn-sahman-8',
  'book-unverified-attribution-group-1',
  'book-unknown-37',
  'book-unknown-38',
  'book-unknown-39',
  'book-unknown-40',
  'book-abu-jafr-althawy-1',
  'book-unknown-41',
  'book-unknown-42',
  'book-nasir-al-fahd-1',
  'book-nasir-al-fahd-3',
  'book-nasir-al-fahd-4',
  'book-nasir-al-fahd-5',
  'book-nasir-al-fahd-6',
  'book-nasir-al-fahd-7',
  'book-nasir-al-fahd-8',
  'book-nasir-al-fahd-9',
  'book-nasir-al-fahd-10',
  'book-nasir-al-fahd-11',
  'book-ali-al-khudayr-1',
  'book-ali-al-khudayr-2',
  'book-abu-al-nur-al-maqdisi-1',
  'book-unknown-124',
  'book-sulayman-ibn-sahman-4'
]);

const REMOVED_WAHHAB_NORM_TITLES = new Set([
  normalizeLibraryArabic('مختصر السيرة النبوية'),
  normalizeLibraryArabic('كشف الشبهات'),
  normalizeLibraryArabic('الأصول الثلاثة والأصول الستة والقواعد الأربع'),
  normalizeLibraryArabic('مجموعة كتب الفقه للإمام محمد بن عبد الوهاب'),
  normalizeLibraryArabic('مفيد المستفيد في كفر تارك التوحيد')
]);

// Permanently deleted books that must never reappear after reload, restart, or re-import
function isPermanentlyRemovedBook(title: string, authorId?: string, bookId?: string): boolean {
  if (bookId && PERMANENTLY_REMOVED_BOOK_IDS.has(bookId)) return true;
  if (authorId && PERMANENTLY_REMOVED_AUTHOR_IDS.has(authorId)) return true;
  const normTitle = normalizeLibraryArabic(title || '');
  if (normTitle.includes('هموم والام') || normTitle.includes('هموم الام')) return true;
  if (authorId === 'muhammad-ibn-abd-al-wahhab' && REMOVED_WAHHAB_NORM_TITLES.has(normTitle)) return true;
  return false;
}

// In-memory cache to prevent re-reading and re-parsing islamicLibrary.json on every request
let cachedLibraryDb: PersistedLibraryDb | null = null;
let cachedReportSnapshot: LibraryReportSnapshot | null = null;
let cachedPublicCatalogJson: string | null = null;
let cachedDefaultCompactPage1Json: string | null = null;
let cachedCategoryCounts: Record<string, number> | null = null;
let cachedLibraryVersionTag = '';

function invalidateLibraryMemoryCache(nextDb?: PersistedLibraryDb) {
  if (nextDb) {
    cachedLibraryDb = nextDb;
    cachedReportSnapshot = null;
    cachedPublicCatalogJson = null;
    cachedDefaultCompactPage1Json = null;
    cachedCategoryCounts = null;
    cachedLibraryVersionTag = `"lib-${nextDb.updatedAt}-${nextDb.books.length}"`;
  } else {
    cachedLibraryDb = null;
    cachedReportSnapshot = null;
    cachedPublicCatalogJson = null;
    cachedDefaultCompactPage1Json = null;
    cachedCategoryCounts = null;
    cachedLibraryVersionTag = '';
  }
}

function getEffectiveStatusForServer(book: LibraryBookRecord): BookFileStatus {
  const hasRealPdf =
    (book.pdfAttachments?.length || 0) > 0 ||
    (Array.isArray(book.volumes) && book.volumes.some((v) => Boolean(v.pdfUrl)));
  if (hasRealPdf) return 'pdf-attached';
  if (book.status === 'upload-failed') return 'upload-failed';
  return 'awaiting-pdf';
}

function computeCategoryCounts(activeBooks: LibraryBookRecord[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cat of LIBRARY_CATEGORIES) counts[cat.id] = 0;
  for (const book of activeBooks) {
    counts[book.primaryCategory] = (counts[book.primaryCategory] || 0) + 1;
    for (const sec of book.secondaryCategories || []) {
      counts[sec] = (counts[sec] || 0) + 1;
    }
  }
  return counts;
}

function toCompactBookCard(book: LibraryBookRecord): LibraryBookRecord & { pdfAttachmentsCount: number } {
  syncBookVolumesFromAttachmentsInMemory(book);
  const attCount = book.pdfAttachments?.length || 0;
  const effectiveVolumesCount =
    attCount > 0 ? attCount : Math.max(1, book.volumesCount || book.volumes?.length || 1);
  return {
    ...book,
    volumesCount: effectiveVolumesCount,
    volumesCountLabel: book.volumesCountLabel || formatArabicVolumesCount(effectiveVolumesCount),
    volumes: [],
    pdfAttachments: attCount > 0 ? [book.pdfAttachments[0]] : [],
    pdfAttachmentsCount: attCount
  };
}

function purgePermanentlyRemovedBooks(db: PersistedLibraryDb): boolean {
  let modified = false;
  const removedBookIds = new Set<string>();

  const nextBooks = db.books.filter((book) => {
    if (isPermanentlyRemovedBook(book.title, book.authorId, book.id)) {
      removedBookIds.add(book.id);
      modified = true;
      return false;
    }
    return true;
  });

  if (removedBookIds.size > 0) {
    db.books = nextBooks;
    if (db.readingProgress && typeof db.readingProgress === 'object') {
      for (const key of Object.keys(db.readingProgress)) {
        const entry = db.readingProgress[key];
        if (entry && removedBookIds.has(entry.bookId)) {
          delete db.readingProgress[key];
        }
      }
    }
  }

  // Remove orphaned author if their books were permanently deleted
  const activeAuthorIds = new Set(db.books.map((b) => b.authorId));
  const nextAuthors = db.authors.filter((a) => {
    if (PERMANENTLY_REMOVED_AUTHOR_IDS.has(a.id) && !activeAuthorIds.has(a.id)) {
      modified = true;
      return false;
    }
    return true;
  });
  if (nextAuthors.length !== db.authors.length) {
    db.authors = nextAuthors;
  }

  return modified;
}

function ensureDirs() {
  try {
    if (!fs.existsSync(DATA_ROOT)) fs.mkdirSync(DATA_ROOT, { recursive: true });
    if (!fs.existsSync(LIBRARY_PDF_DIR)) fs.mkdirSync(LIBRARY_PDF_DIR, { recursive: true });
    if (!fs.existsSync(LIBRARY_CHUNKS_DIR)) fs.mkdirSync(LIBRARY_CHUNKS_DIR, { recursive: true });
  } catch {
    // Production container may have read-only workspace; writable /tmp dir is used on demand.
  }
}

function assertInsideDir(baseDir: string, targetPath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  return resolvedTarget;
}

function atomicWriteJson(filePath: string, payload: unknown) {
  const serialized = JSON.stringify(payload, null, 2);
  let targetPath: string;
  if (process.env.FORCE_REMOTE_DATA === '1') {
    const writableRoot = getWritableDataDir();
    targetPath = path.resolve(writableRoot, path.basename(filePath));
  } else {
    try {
      ensureDirs();
      targetPath = assertInsideDir(DATA_ROOT, filePath);
    } catch {
      const writableRoot = getWritableDataDir();
      targetPath = path.resolve(writableRoot, path.basename(filePath));
    }
  }

  try {
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } catch {
    const fallbackRoot = getWritableDataDir();
    const fallbackTarget = path.resolve(fallbackRoot, path.basename(filePath));
    const tmpPath = `${fallbackTarget}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, fallbackTarget);
  }

  if (path.basename(filePath) === path.basename(LIBRARY_DB_FILE) && payload && typeof payload === 'object') {
    invalidateLibraryMemoryCache(payload as PersistedLibraryDb);
  }
}

function cleanStr(val: unknown, maxLen = 1500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
  } catch {
    // ignore invalid URL
  }
  return undefined;
}

function slugifySafe(prefix: string, raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9\u0621-\u064a]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38);
  return `${prefix}-${base || 'item'}-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
}

function extractOwnerToken(req: express.Request): string | undefined {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const headerToken = req.headers['x-owner-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) return headerToken.trim();
  return undefined;
}

function formatArabicVolumesCount(count: number): string {
  if (count <= 1) return 'مجلد واحد';
  if (count === 2) return 'مجلدان';
  if (count <= 10) return `${count} مجلدات`;
  return `${count} مجلداً`;
}

function deriveBookStatus(book: LibraryBookRecord): BookFileStatus {
  const hasRealPdf =
    (Array.isArray(book.pdfAttachments) && book.pdfAttachments.length > 0) ||
    (Array.isArray(book.volumes) && book.volumes.some((v) => Boolean(v.pdfUrl)));
  if (hasRealPdf) return 'pdf-attached';
  if (book.lastUploadError || book.status === 'upload-failed') return 'upload-failed';
  return 'awaiting-pdf';
}

function normalizeLibraryBookRecord(book: LibraryBookRecord): boolean {
  let changed = false;
  const attCount = Array.isArray(book.pdfAttachments) ? book.pdfAttachments.length : 0;

  // Single source of truth for review flag (preserve legacy status === 'needs-review' into needsReview)
  const unifiedNeedsReview = Boolean(book.needsReview || book.status === 'needs-review');
  if (Boolean(book.needsReview) !== unifiedNeedsReview) {
    book.needsReview = unifiedNeedsReview;
    changed = true;
  }

  // Attachment status strictly reflects PDF availability (never overwritten by needs-review)
  const derivedStatus = deriveBookStatus(book);
  if (book.status !== derivedStatus) {
    book.status = derivedStatus;
    changed = true;
  }

  // Volumes count & label always match actual pdfAttachments.length when PDFs are attached
  if (attCount > 0) {
    const expectedLabel = formatArabicVolumesCount(attCount);
    if (book.volumesCount !== attCount) {
      book.volumesCount = attCount;
      changed = true;
    }
    if ((book.volumesCountLabel || '').trim() !== expectedLabel) {
      book.volumesCountLabel = expectedLabel;
      changed = true;
    }
  } else {
    const safeVolCount = Math.max(1, Number(book.volumesCount) || (Array.isArray(book.volumes) ? book.volumes.length : 1));
    if (book.volumesCount !== safeVolCount) {
      book.volumesCount = safeVolCount;
      changed = true;
    }
    if (!book.volumesCountLabel || !book.volumesCountLabel.trim()) {
      book.volumesCountLabel = formatArabicVolumesCount(safeVolCount);
      changed = true;
    }
  }

  return changed;
}

/**
 * Ensures in-memory `book.volumes` always accurately reflects all attached PDF files
 * (e.g. المسند shows all 44 volumes, each linked to its own GitHub PDF URL, never "مجلد واحد").
 */
function syncBookVolumesFromAttachmentsInMemory(book: LibraryBookRecord): void {
  const atts = Array.isArray(book.pdfAttachments) ? book.pdfAttachments : [];
  if (atts.length === 0) {
    // Ensure books without PDFs have zero broken pdfUrl references
    if (Array.isArray(book.volumes)) {
      book.volumes = book.volumes.map((v) => ({
        ...v,
        pdfUrl: undefined,
        pdfAttachmentId: undefined,
        status: book.status === 'upload-failed' ? 'upload-failed' : 'awaiting-pdf'
      }));
    }
    return;
  }

  book.volumesCount = atts.length;
  book.volumesCountLabel = formatArabicVolumesCount(atts.length);

  const existingVols = Array.isArray(book.volumes) ? book.volumes : [];
  const allVolsHaveValidPdf =
    existingVols.length === atts.length &&
    existingVols.every((v) => Boolean(v.pdfUrl) && Boolean(v.pdfAttachmentId));

  if (allVolsHaveValidPdf) {
    return;
  }

  const existingByAttId = new Map(
    existingVols.filter((v) => v.pdfAttachmentId).map((v) => [v.pdfAttachmentId!, v])
  );
  const existingByUrl = new Map(
    existingVols.filter((v) => v.pdfUrl).map((v) => [v.pdfUrl!, v])
  );

  book.volumes = atts.map((att, idx) => {
    const matched = existingByAttId.get(att.id) || existingByUrl.get(att.pdfUrl);
    const volNum = String(idx + 1);
    const cleanOrig = (att.originalName || att.fileName || '').replace(/\.pdf$/i, '').trim();
    const rawVolTitle = (att.volumeTitle || '').trim();
    const isOpaqueCodeTitle = /^[a-z0-9._-]+$/i.test(rawVolTitle);
    const displayTitle =
      matched?.title && !matched.title.includes('(النسخة الرئيسية)')
        ? matched.title
        : rawVolTitle && !isOpaqueCodeTitle
        ? rawVolTitle
        : atts.length === 1
        ? book.title
        : `${book.title} — المجلد ${volNum}`;

    return {
      id: matched?.id || `${book.id}-v-${idx + 1}`,
      number: volNum,
      title: displayTitle,
      description:
        matched?.description || (isOpaqueCodeTitle && cleanOrig ? `الملف: ${cleanOrig}.pdf` : undefined),
      pdfAttachmentId: att.id,
      pdfFileName: att.originalName || att.fileName,
      pdfUrl: att.pdfUrl,
      fileSizeBytes: att.fileSizeBytes,
      status: 'pdf-attached'
    };
  });
}

function readLocalRepoJsonSync<T>(repoRelPath: string): T | null {
  try {
    const cleanRel = repoRelPath.replace(/^\/+/, '').replace(/\\/g, '/');
    const targetPath = path.resolve(process.cwd(), cleanRel);
    if (!targetPath.startsWith(process.cwd() + path.sep) || !fs.existsSync(targetPath)) {
      return null;
    }
    return JSON.parse(fs.readFileSync(targetPath, 'utf8')) as T;
  } catch {
    return null;
  }
}

function applyLocalLibraryPatchesSync(db: PersistedLibraryDb): boolean {
  const additions = readLocalRepoJsonSync<RemoteLibraryAdditionsFile>('library-additions.json');
  const pdfMapping = readLocalRepoJsonSync<RemotePdfMappingFile>('library-pdf-mapping.json');
  const reviewUpdates = readLocalRepoJsonSync<RemoteReviewUpdatesFile>('library-review-updates.json');
  return applyRemoteLibraryPatches(db, additions, pdfMapping, reviewUpdates);
}

function loadOrSeedLibraryDb(): PersistedLibraryDb {
  if (cachedLibraryDb) {
    return cachedLibraryDb;
  }

  ensureDirs();
  let existing: PersistedLibraryDb | null = null;
  if (fs.existsSync(LIBRARY_DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LIBRARY_DB_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.books) && Array.isArray(parsed.authors)) {
        existing = parsed as PersistedLibraryDb;
      }
    } catch {
      existing = null;
    }
  }

  // Fresh seed OR seamless upgrade from v1 -> v2 (15 categories + complete catalog)
  if (!existing || Number(existing.version) < DB_SCHEMA_VERSION) {
    const preservedReadingProgress: Record<string, ReadingProgressEntry> =
      existing && existing.readingProgress && typeof existing.readingProgress === 'object'
        ? existing.readingProgress
        : {};

    const fresh: PersistedLibraryDb = {
      version: DB_SCHEMA_VERSION,
      patchesVersion: LIBRARY_PATCHES_VERSION,
      updatedAt: new Date().toISOString(),
      books: LIBRARY_BOOKS_SEED.filter((b) => !isPermanentlyRemovedBook(b.title, b.authorId, b.id)).map((b) => ({
        ...b,
        volumes: b.volumes.map((v) => ({ ...v })),
        pdfAttachments: [...b.pdfAttachments]
      })),
      authors: LIBRARY_AUTHORS_SEED.filter((a) => !PERMANENTLY_REMOVED_AUTHOR_IDS.has(a.id)).map((a) => ({
        ...a,
        specialties: [...a.specialties]
      })),
      audit: { ...INITIAL_LIBRARY_AUDIT, lastUpdatedAt: new Date().toISOString() },
      readingProgress: preservedReadingProgress
    };
    applyLocalLibraryPatchesSync(fresh);
    purgePermanentlyRemovedBooks(fresh);
    for (const book of fresh.books) {
      normalizeLibraryBookRecord(book);
      syncBookVolumesFromAttachmentsInMemory(book);
    }
    atomicWriteJson(LIBRARY_DB_FILE, fresh);
    return fresh;
  }

  // Ensure readingProgress exists and always merge seed + library-additions + pdf-mapping + review-updates
  let changed = false;
  if (purgePermanentlyRemovedBooks(existing)) {
    changed = true;
  }
  if (!existing.readingProgress || typeof existing.readingProgress !== 'object') {
    existing.readingProgress = {};
    changed = true;
  }
  const authorIds = new Set(existing.authors.map((a) => a.id));
  for (const seedAuthor of LIBRARY_AUTHORS_SEED) {
    if (PERMANENTLY_REMOVED_AUTHOR_IDS.has(seedAuthor.id)) continue;
    if (!authorIds.has(seedAuthor.id)) {
      existing.authors.push({ ...seedAuthor, specialties: [...seedAuthor.specialties] });
      changed = true;
    }
  }
  const bookIds = new Set(existing.books.map((b) => b.id));
  for (const seedBook of LIBRARY_BOOKS_SEED) {
    if (isPermanentlyRemovedBook(seedBook.title, seedBook.authorId, seedBook.id)) continue;
    if (!bookIds.has(seedBook.id)) {
      existing.books.push({
        ...seedBook,
        volumes: seedBook.volumes.map((v) => ({ ...v })),
        pdfAttachments: [...seedBook.pdfAttachments]
      });
      changed = true;
    }
  }
  if (applyLocalLibraryPatchesSync(existing)) {
    changed = true;
  }
  if (purgePermanentlyRemovedBooks(existing)) {
    changed = true;
  }
  for (const book of existing.books) {
    if (normalizeLibraryBookRecord(book)) {
      changed = true;
    }
    syncBookVolumesFromAttachmentsInMemory(book);
  }
  if (changed) {
    existing.patchesVersion = LIBRARY_PATCHES_VERSION;
    existing.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, existing);
  } else {
    existing.patchesVersion = LIBRARY_PATCHES_VERSION;
    invalidateLibraryMemoryCache(existing);
  }
  return existing;
}

interface RemoteLibraryAdditionsFile {
  books?: LibraryBookRecord[];
  authors?: LibraryAuthorRecord[];
}

interface RemotePdfMappingFile {
  books?: Array<{
    book_id: string;
    files?: Array<{
      part_label?: string;
      file_name?: string;
      size_bytes?: number;
      pdfUrl?: string;
    }>;
  }>;
}

interface RemoteReviewUpdatesFile {
  newAuthors?: LibraryAuthorRecord[];
  updates?: Array<{
    id: string;
    needsReview?: boolean;
    notes?: string;
    remainingReason?: string;
    title?: string;
    authorName?: string;
    authorId?: string;
    primaryCategory?: string;
    summary?: string;
    duplicateOf?: string;
  }>;
}

let libraryRemoteLoadPromise: Promise<PersistedLibraryDb> | null = null;

function finalizeLibraryDbInMemory(db: PersistedLibraryDb): PersistedLibraryDb {
  purgePermanentlyRemovedBooks(db);
  if (!db.readingProgress || typeof db.readingProgress !== 'object') {
    db.readingProgress = {};
  }
  const authorIds = new Set(db.authors.map((a) => a.id));
  for (const seedAuthor of LIBRARY_AUTHORS_SEED) {
    if (PERMANENTLY_REMOVED_AUTHOR_IDS.has(seedAuthor.id)) continue;
    if (!authorIds.has(seedAuthor.id)) {
      db.authors.push({ ...seedAuthor, specialties: [...seedAuthor.specialties] });
      authorIds.add(seedAuthor.id);
    }
  }
  const bookIds = new Set(db.books.map((b) => b.id));
  for (const seedBook of LIBRARY_BOOKS_SEED) {
    if (isPermanentlyRemovedBook(seedBook.title, seedBook.authorId, seedBook.id)) continue;
    if (!bookIds.has(seedBook.id)) {
      db.books.push({
        ...seedBook,
        volumes: seedBook.volumes.map((v) => ({ ...v })),
        pdfAttachments: [...seedBook.pdfAttachments]
      });
      bookIds.add(seedBook.id);
    }
  }
  for (const book of db.books) {
    normalizeLibraryBookRecord(book);
    syncBookVolumesFromAttachmentsInMemory(book);
  }
  invalidateLibraryMemoryCache(db);
  return db;
}

function applyRemoteLibraryPatches(
  db: PersistedLibraryDb,
  additions: RemoteLibraryAdditionsFile | null,
  pdfMapping: RemotePdfMappingFile | null,
  reviewUpdates: RemoteReviewUpdatesFile | null
): boolean {
  const now = new Date().toISOString();
  const initialBookIds = new Set(db.books.map((b) => b.id));
  const authorById = new Map(db.authors.map((a) => [a.id, a]));
  const bookById = new Map(db.books.map((b) => [b.id, b]));
  let mutated = false;

  // 1. Add missing authors from additions & reviewUpdates
  for (const srcAuthors of [additions?.authors, reviewUpdates?.newAuthors]) {
    if (!Array.isArray(srcAuthors)) continue;
    for (const a of srcAuthors) {
      if (!a?.id || PERMANENTLY_REMOVED_AUTHOR_IDS.has(a.id) || authorById.has(a.id)) continue;
      const authorRecord: LibraryAuthorRecord = {
        ...a,
        specialties: Array.isArray(a.specialties) && a.specialties.length > 0 ? [...a.specialties] : ['العلوم الشرعية'],
        cardColorHex: a.cardColorHex || AUTHOR_PALETTE[db.authors.length % AUTHOR_PALETTE.length]
      };
      db.authors.push(authorRecord);
      authorById.set(authorRecord.id, authorRecord);
      mutated = true;
    }
  }

  // 2. Always merge books and GitHub PDF attachments from library-additions.json
  const transientlyAddedIds = new Set<string>();
  if (Array.isArray(additions?.books)) {
    for (const b of additions.books) {
      if (!b?.id || isPermanentlyRemovedBook(b.title, b.authorId, b.id)) continue;
      const existing = bookById.get(b.id);
      if (existing) {
        if (!Array.isArray(existing.pdfAttachments)) existing.pdfAttachments = [];
        const existingUrls = new Set(existing.pdfAttachments.map((a) => a.pdfUrl));
        for (const att of b.pdfAttachments || []) {
          if (att?.pdfUrl && !existingUrls.has(att.pdfUrl)) {
            existing.pdfAttachments.push({ ...att });
            existingUrls.add(att.pdfUrl);
            mutated = true;
          }
        }
        continue;
      }
      const cloned: LibraryBookRecord = {
        ...b,
        alternativeTitles: Array.isArray(b.alternativeTitles) ? [...b.alternativeTitles] : [],
        secondaryCategories: Array.isArray(b.secondaryCategories) ? [...b.secondaryCategories] : [],
        volumes: Array.isArray(b.volumes) ? b.volumes.map((v) => ({ ...v })) : [],
        pdfAttachments: Array.isArray(b.pdfAttachments) ? b.pdfAttachments.map((p) => ({ ...p })) : []
      };
      db.books.push(cloned);
      bookById.set(cloned.id, cloned);
      transientlyAddedIds.add(cloned.id);
    }
  }

  // 3. Always apply library-pdf-mapping.json GitHub PDF URLs
  if (Array.isArray(pdfMapping?.books)) {
    for (const entry of pdfMapping.books) {
      if (!entry?.book_id || !Array.isArray(entry.files) || entry.files.length === 0) continue;
      const book = bookById.get(entry.book_id);
      if (!book) continue;
      if (!Array.isArray(book.pdfAttachments)) book.pdfAttachments = [];
      const existingUrls = new Set(book.pdfAttachments.map((a) => a.pdfUrl));
      entry.files.forEach((f, idx) => {
        if (!f?.pdfUrl || existingUrls.has(f.pdfUrl)) return;
        const fileName = f.file_name || `volume-${idx + 1}.pdf`;
        book.pdfAttachments.push({
          id: `${book.id}-gh-${idx + 1}`,
          fileName,
          originalName: fileName,
          fileSizeBytes: Number(f.size_bytes) || 0,
          pdfUrl: f.pdfUrl,
          volumeNumber: String(book.pdfAttachments.length + 1),
          volumeTitle: f.part_label || fileName.replace(/\.pdf$/i, ''),
          uploadedAt: now
        });
        existingUrls.add(f.pdfUrl);
        if (initialBookIds.has(book.id)) {
          mutated = true;
        }
      });
    }
  }

  // 4. Always apply library-review-updates.json (metadata corrections & duplicate merges)
  const duplicateIdsToRemove = new Set<string>();
  if (Array.isArray(reviewUpdates?.updates)) {
    for (const upd of reviewUpdates.updates) {
      if (!upd?.id) continue;
      const book = bookById.get(upd.id);
      if (!book) continue;
      const isInitialBook = initialBookIds.has(book.id);

      if (upd.title && book.title !== upd.title) {
        book.title = upd.title;
        if (isInitialBook) mutated = true;
      }
      if (upd.authorId && book.authorId !== upd.authorId) {
        book.authorId = upd.authorId;
        if (isInitialBook) mutated = true;
      }
      if (upd.authorName && book.authorName !== upd.authorName) {
        book.authorName = upd.authorName;
        if (isInitialBook) mutated = true;
      }
      if (
        upd.primaryCategory &&
        ALLOWED_CATEGORIES.has(upd.primaryCategory as LibraryCategoryId) &&
        book.primaryCategory !== upd.primaryCategory
      ) {
        book.primaryCategory = upd.primaryCategory as LibraryCategoryId;
        if (isInitialBook) mutated = true;
      }
      if (upd.summary && book.summary !== upd.summary) {
        book.summary = upd.summary;
        if (isInitialBook) mutated = true;
      }
      if (typeof upd.needsReview === 'boolean' && Boolean(book.needsReview) !== upd.needsReview) {
        book.needsReview = upd.needsReview;
        if (isInitialBook) mutated = true;
      }
      const nextNote = upd.remainingReason || upd.notes;
      if (nextNote && book.reviewNote !== nextNote) {
        book.reviewNote = nextNote;
        if (isInitialBook) mutated = true;
      }

      if (upd.duplicateOf && upd.duplicateOf !== book.id) {
        const target = bookById.get(upd.duplicateOf);
        if (target) {
          if (!Array.isArray(target.pdfAttachments)) target.pdfAttachments = [];
          const targetUrls = new Set(target.pdfAttachments.map((a) => a.pdfUrl));
          const targetIds = new Set(target.pdfAttachments.map((a) => a.id));
          let nextAttNum = target.pdfAttachments.length + 1;
          for (const att of book.pdfAttachments || []) {
            if (att.pdfUrl && !targetUrls.has(att.pdfUrl)) {
              let nextId = att.id;
              if (!nextId || targetIds.has(nextId)) {
                while (targetIds.has(`${target.id}-pdf-${nextAttNum}`)) nextAttNum++;
                nextId = `${target.id}-pdf-${nextAttNum}`;
                nextAttNum++;
              }
              target.pdfAttachments.push({ ...att, id: nextId });
              targetUrls.add(att.pdfUrl);
              targetIds.add(nextId);
              target.status = 'pdf-attached';
              mutated = true;
            }
          }
          const prevAltCount = (target.alternativeTitles || []).length;
          const altSet = new Set([...(target.alternativeTitles || []), book.title, ...(book.alternativeTitles || [])]);
          altSet.delete(target.title);
          const nextAlts = Array.from(altSet);
          if (nextAlts.length !== prevAltCount) {
            target.alternativeTitles = nextAlts;
            mutated = true;
          }
          duplicateIdsToRemove.add(book.id);
          if (isInitialBook) {
            mutated = true;
          }
        }
      }
    }
    if (duplicateIdsToRemove.size > 0) {
      db.books = db.books.filter((b) => !duplicateIdsToRemove.has(b.id));
    }
  }

  for (const addedId of transientlyAddedIds) {
    if (!duplicateIdsToRemove.has(addedId)) {
      mutated = true;
      break;
    }
  }

  return mutated;
}

/**
 * Ensures the Islamic Library database is loaded into memory.
 * - Bundled metadata (`data/islamicLibrary.json` + root `library-*.json` patches):
 *   reads locally with zero network and always merges additions, PDF mappings, and review updates.
 * - Remote fallback (`FORCE_REMOTE_DATA=1` or when local files are absent):
 *   fetches from GitHub and always merges all three patch files, caching in `/tmp` + memory.
 * - PDFs always remain hosted externally on GitHub (`tarjuman-library-1` to `6`) and load on demand.
 */
export async function ensureLibraryDbLoaded(): Promise<PersistedLibraryDb> {
  if (cachedLibraryDb) {
    return cachedLibraryDb;
  }

  const localExisting = resolveExistingDataFileSync('data/islamicLibrary.json');
  if (localExisting && localExisting === path.resolve(LIBRARY_DB_FILE)) {
    return loadOrSeedLibraryDb();
  }

  if (libraryRemoteLoadPromise) {
    return libraryRemoteLoadPromise;
  }

  libraryRemoteLoadPromise = (async (): Promise<PersistedLibraryDb> => {
    const resolvedCachePath = getRemoteCacheFilePath(`data/islamicLibrary.resolved.v${LIBRARY_PATCHES_VERSION}.json`);
    if (fs.existsSync(resolvedCachePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(resolvedCachePath, 'utf8')) as PersistedLibraryDb;
        if (
          parsed &&
          parsed.patchesVersion === LIBRARY_PATCHES_VERSION &&
          Array.isArray(parsed.books) &&
          Array.isArray(parsed.authors)
        ) {
          return finalizeLibraryDbInMemory(parsed);
        }
      } catch {
        // re-fetch cleanly if cache was incomplete
      }
    }

    const remoteBase = await fetchRepoJson<PersistedLibraryDb>('data/islamicLibrary.json', 25_000);
    if (remoteBase && Array.isArray(remoteBase.books) && Array.isArray(remoteBase.authors)) {
      const [additions, pdfMapping, reviewUpdates] = await Promise.all([
        fetchRepoJson<RemoteLibraryAdditionsFile>('library-additions.json', 25_000),
        fetchRepoJson<RemotePdfMappingFile>('library-pdf-mapping.json', 25_000),
        fetchRepoJson<RemoteReviewUpdatesFile>('library-review-updates.json', 25_000)
      ]);
      applyRemoteLibraryPatches(remoteBase, additions, pdfMapping, reviewUpdates);
      remoteBase.patchesVersion = LIBRARY_PATCHES_VERSION;

      const finalized = finalizeLibraryDbInMemory(remoteBase);
      try {
        const dir = path.dirname(resolvedCachePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const tmpPath = `${resolvedCachePath}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tmpPath, JSON.stringify(finalized), 'utf8');
        fs.renameSync(tmpPath, resolvedCachePath);
      } catch {
        // non-fatal cache write failure
      }
      return finalized;
    }

    // Offline fallback: use in-repo seed catalog + local patch files
    return loadOrSeedLibraryDb();
  })();

  try {
    return await libraryRemoteLoadPromise;
  } finally {
    libraryRemoteLoadPromise = null;
  }
}

function ensureAuthorInDb(
  db: PersistedLibraryDb,
  authorName: string,
  preferredCategory?: LibraryCategoryId
): LibraryAuthorRecord {
  const cleanName = cleanStr(authorName, 200) || 'كتب لم يثبت مؤلفها في القائمة (قيد المراجعة التوثيقية)';
  const norm = normalizeLibraryArabic(cleanName);
  const existing = db.authors.find(
    (a) =>
      normalizeLibraryArabic(a.name) === norm ||
      normalizeLibraryArabic(a.shortName) === norm
  );
  if (existing) return existing;

  const catLabel = preferredCategory ? CATEGORY_MAP.get(preferredCategory)?.shortLabel : 'العلوم الشرعية';
  const created: LibraryAuthorRecord = {
    id: slugifySafe('author', cleanName),
    name: cleanName,
    shortName: cleanName.length > 42 ? cleanName.slice(0, 42) : cleanName,
    specialties: [catLabel || 'العلوم الشرعية'],
    bio: `مؤلف مسجل في المكتبة الإسلامية ضمن تخصص ${catLabel || 'العلوم الشرعية'}.`,
    cardColorHex: AUTHOR_PALETTE[db.authors.length % AUTHOR_PALETTE.length]
  };
  db.authors.push(created);
  return created;
}

function computeRealReport(db: PersistedLibraryDb): LibraryReportSnapshot {
  const activeBooks = db.books.filter((b) => !b.deleted);
  const deletedBooks = db.books.filter((b) => b.deleted);

  const booksWithPdfCount = activeBooks.filter(
    (b) =>
      (Array.isArray(b.pdfAttachments) && b.pdfAttachments.length > 0) ||
      b.volumes.some((v) => Boolean(v.pdfUrl))
  ).length;

  const uploadFailedCount = activeBooks.filter((b) => b.status === 'upload-failed').length;
  const needsReviewCount = activeBooks.filter((b) => Boolean(b.needsReview)).length;
  const booksAwaitingPdfCount = Math.max(0, activeBooks.length - booksWithPdfCount);

  const activeAuthorIds = new Set(activeBooks.map((b) => b.authorId));
  const totalVolumesCount = activeBooks.reduce(
    (sum, b) => sum + Math.max(1, b.volumesCount || b.volumes.length),
    0
  );
  const totalPdfFilesCount = activeBooks.reduce(
    (sum, b) => sum + (Array.isArray(b.pdfAttachments) ? b.pdfAttachments.length : 0),
    0
  );

  return {
    extractedTitlesCount: Math.max(
      db.audit.extractedTitlesCount,
      activeBooks.length + db.audit.mergedDuplicatesCount
    ),
    authorsCount: activeAuthorIds.size,
    addedBooksCount: activeBooks.length,
    mergedDuplicatesCount: db.audit.mergedDuplicatesCount,
    notAddedCount: db.audit.notAddedCount || 0,
    booksWithPdfCount,
    booksAwaitingPdfCount,
    needsReviewCount,
    uploadFailedCount,
    deletedBooksCount: deletedBooks.length,
    totalVolumesCount,
    totalPdfFilesCount,
    deduplicationNotes: db.audit.deduplicationNotes,
    excludedEntries: db.audit.excludedEntries
  };
}

function parsePlainListLines(text: string): Array<{ title: string; authorName: string }> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*\d٠-٩]+[.)\-\s]*/, '').trim())
    .filter((l) => l.length >= 2);

  return lines.map((line) => {
    const separators = [' | ', ' — ', ' – ', ' - ', ' : ', '، تأليف ', ' تأليف ', ' لـ '];
    for (const sep of separators) {
      const idx = line.indexOf(sep);
      if (idx > 2) {
        const title = line.slice(0, idx).trim();
        const authorName = line.slice(idx + sep.length).trim();
        if (title && authorName) return { title, authorName };
      }
    }
    return { title: line, authorName: '' };
  });
}

function parseCsvRows(csvText: string): Array<Record<string, string>> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const split = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };
  const headers = split(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  return lines.slice(1).map((line) => {
    const cols = split(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) obj[h] = cols[i] ?? '';
    });
    return obj;
  });
}

export function createIslamicLibraryRouter(verifyOwnerAuthToken: OwnerTokenVerifier): express.Router {
  const router = express.Router();
  router.use(express.json({ limit: '12mb' }));

  function buildAuthorsSorted(db: PersistedLibraryDb, activeBooksAll: LibraryBookRecord[], includeAllForOwner: boolean) {
    const authorBookCounts: Record<string, number> = {};
    for (const b of activeBooksAll) {
      authorBookCounts[b.authorId] = (authorBookCounts[b.authorId] || 0) + 1;
    }
    return [...db.authors]
      .filter((a) => (authorBookCounts[a.id] || 0) > 0 || includeAllForOwner)
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
      .map((a) => ({
        ...a,
        booksCount: authorBookCounts[a.id] || 0
      }));
  }

  function buildDefaultPublicCatalogJson(db: PersistedLibraryDb): string {
    const activeBooksAll = db.books.filter((b) => !b.deleted);
    for (const b of activeBooksAll) {
      syncBookVolumesFromAttachmentsInMemory(b);
    }
    const authorsSorted = buildAuthorsSorted(db, activeBooksAll, false);
    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }
    if (!cachedCategoryCounts) {
      cachedCategoryCounts = computeCategoryCounts(activeBooksAll);
    }

    return JSON.stringify({
      total: activeBooksAll.length,
      totalActiveBooks: activeBooksAll.length,
      books: activeBooksAll,
      categoryCounts: cachedCategoryCounts,
      authors: authorsSorted,
      report: cachedReportSnapshot,
      readingProgress: db.readingProgress
    });
  }

  function buildDefaultCompactPage1Json(db: PersistedLibraryDb): string {
    const activeBooksAll = db.books.filter((b) => !b.deleted);
    for (const b of activeBooksAll) {
      syncBookVolumesFromAttachmentsInMemory(b);
    }
    const sorted = [...activeBooksAll].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    const limit = 24;
    const pageBooks = sorted.slice(0, limit).map(toCompactBookCard);
    const authorsSorted = buildAuthorsSorted(db, activeBooksAll, false);
    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }
    if (!cachedCategoryCounts) {
      cachedCategoryCounts = computeCategoryCounts(activeBooksAll);
    }

    return JSON.stringify({
      total: activeBooksAll.length,
      totalActiveBooks: activeBooksAll.length,
      page: 1,
      limit,
      totalPages: Math.max(1, Math.ceil(activeBooksAll.length / limit)),
      hasMore: activeBooksAll.length > limit,
      compact: true,
      books: pageBooks,
      categoryCounts: cachedCategoryCounts,
      authors: authorsSorted,
      report: cachedReportSnapshot,
      readingProgress: db.readingProgress
    });
  }

  // Warm-load v2 DB and compact page-1 JSON cache on boot ONLY when local data/islamicLibrary.json exists.
  // In production (where data/ is excluded from the deploy bundle), the DB is fetched on demand from GitHub.
  if (resolveExistingDataFileSync('data/islamicLibrary.json') === path.resolve(LIBRARY_DB_FILE)) {
    const initialDb = loadOrSeedLibraryDb();
    cachedDefaultCompactPage1Json = buildDefaultCompactPage1Json(initialDb);
  }

  const requireOwner = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const check = verifyOwnerAuthToken(extractOwnerToken(req));
    if (!check.valid) {
      return res.status(401).json({
        error: 'يتطلب هذا الإجراء تسجيل الدخول بصلاحية المالك المعتمد.'
      });
    }
    return next();
  };

  // ==================== PUBLIC CATALOG & REPORT ====================
  router.get('/catalog', async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const isOwner = verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const includeDeleted = req.query.includeDeleted === 'true' && isOwner;
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const sort = req.query.sort === 'category' ? 'category' : 'alphabetical';
    const compact = req.query.compact === '1' || req.query.compact === 'true';
    const includeMeta = req.query.includeMeta !== '0' && req.query.includeMeta !== 'false';
    const bookIdsRaw = typeof req.query.bookIds === 'string' ? req.query.bookIds.trim() : '';
    const pageParam = Number(req.query.page);
    const limitParam = Number(req.query.limit);
    const hasPagination =
      Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 200;
    const safePage = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
    const safeLimit = hasPagination ? Math.floor(limitParam) : 0;

    // Fast path 1: pre-serialized compact page 1 (24 books + categoryCounts + authors + report, <1ms + gzip)
    const isDefaultCompactPage1 =
      !isOwner &&
      !includeDeleted &&
      !category &&
      !authorId &&
      !status &&
      !search.trim() &&
      !bookIdsRaw &&
      compact &&
      includeMeta &&
      sort === 'alphabetical' &&
      hasPagination &&
      safePage === 1 &&
      safeLimit === 24;

    if (isDefaultCompactPage1) {
      if (!cachedDefaultCompactPage1Json) {
        cachedDefaultCompactPage1Json = buildDefaultCompactPage1Json(db);
      }
      if (cachedLibraryVersionTag) {
        res.setHeader('ETag', `${cachedLibraryVersionTag}-p1c`);
      }
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(cachedDefaultCompactPage1Json);
      return;
    }

    // Fast path 2: legacy unpaginated full public catalog (pre-serialized in memory)
    const isDefaultPublicRequest =
      !isOwner &&
      !includeDeleted &&
      !category &&
      !authorId &&
      !status &&
      !search.trim() &&
      !bookIdsRaw &&
      !hasPagination &&
      !compact &&
      includeMeta;

    if (isDefaultPublicRequest) {
      if (!cachedPublicCatalogJson) {
        cachedPublicCatalogJson = buildDefaultPublicCatalogJson(db);
      }
      if (cachedLibraryVersionTag) {
        res.setHeader('ETag', cachedLibraryVersionTag);
      }
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(cachedPublicCatalogJson);
      return;
    }

    const activeBooksAll = db.books.filter((b) => !b.deleted);
    let books = includeDeleted ? [...db.books] : activeBooksAll;

    if (bookIdsRaw) {
      const idSet = new Set(
        bookIdsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 500)
      );
      books = books.filter((b) => idSet.has(b.id));
    }

    if (category && ALLOWED_CATEGORIES.has(category as LibraryCategoryId)) {
      const cat = category as LibraryCategoryId;
      books = books.filter((b) => b.primaryCategory === cat || b.secondaryCategories.includes(cat));
    }
    if (authorId) {
      books = books.filter((b) => b.authorId === authorId);
    }
    if (status && ALLOWED_STATUSES.has(status as BookFileStatus)) {
      if (status === 'needs-review') {
        books = books.filter((b) => Boolean(b.needsReview));
      } else {
        books = books.filter((b) => getEffectiveStatusForServer(b) === status);
      }
    }
    if (search.trim()) {
      books = books.filter((b) => matchesLibrarySearch(b, search, CATEGORY_MAP));
    }

    books = [...books].sort((a, b) => {
      if (sort === 'category') {
        const orderA = CATEGORY_MAP.get(a.primaryCategory)?.order ?? 99;
        const orderB = CATEGORY_MAP.get(b.primaryCategory)?.order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
      }
      return a.title.localeCompare(b.title, 'ar');
    });

    const totalMatched = books.length;
    let totalPages = 1;
    let hasMore = false;
    if (hasPagination) {
      totalPages = Math.max(1, Math.ceil(totalMatched / safeLimit));
      const start = (safePage - 1) * safeLimit;
      hasMore = start + safeLimit < totalMatched;
      books = books.slice(start, start + safeLimit);
    }

    const responseBooks = compact ? books.map(toCompactBookCard) : books;

    if (cachedLibraryVersionTag) {
      res.setHeader('ETag', cachedLibraryVersionTag);
    }
    res.setHeader('Cache-Control', isOwner ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');

    if (!includeMeta) {
      res.json({
        total: totalMatched,
        totalActiveBooks: activeBooksAll.length,
        page: hasPagination ? safePage : 1,
        limit: hasPagination ? safeLimit : totalMatched,
        totalPages,
        hasMore,
        compact,
        books: responseBooks
      });
      return;
    }

    const authorsSorted = buildAuthorsSorted(db, activeBooksAll, isOwner);
    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }
    if (!cachedCategoryCounts) {
      cachedCategoryCounts = computeCategoryCounts(activeBooksAll);
    }

    res.json({
      total: totalMatched,
      totalActiveBooks: activeBooksAll.length,
      page: hasPagination ? safePage : 1,
      limit: hasPagination ? safeLimit : totalMatched,
      totalPages,
      hasMore,
      compact,
      books: responseBooks,
      categoryCounts: cachedCategoryCounts,
      authors: authorsSorted,
      report: cachedReportSnapshot,
      readingProgress: db.readingProgress
    });
  });

  // On-demand single-book full detail (returns all volumes & all PDF attachments)
  router.get('/books/:bookId', async (req, res) => {
    const bookId = typeof req.params.bookId === 'string' ? req.params.bookId.trim() : '';
    if (!bookId || bookId.length > 160) {
      return res.status(400).json({ error: 'معرّف الكتاب غير صالح.' });
    }
    const db = await ensureLibraryDbLoaded();
    const isOwner = verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const book = db.books.find((b) => b.id === bookId && (isOwner || !b.deleted));
    if (!book) {
      return res.status(404).json({ error: 'الكتاب المطلوب غير موجود.' });
    }
    syncBookVolumesFromAttachmentsInMemory(book);
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    return res.json({ ok: true, book });
  });

  router.get('/report', async (_req, res) => {
    const db = await ensureLibraryDbLoaded();
    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.json(cachedReportSnapshot);
  });

  // ==================== READING PROGRESS PERSISTENCE ====================
  router.get('/reading-progress', async (_req, res) => {
    const db = await ensureLibraryDbLoaded();
    res.json({ readingProgress: db.readingProgress || {} });
  });

  router.put('/reading-progress', async (req, res) => {
    const bookId = cleanStr(req.body?.bookId, 120);
    const pdfId = cleanStr(req.body?.pdfId, 120);
    const page = Number(req.body?.page);
    const totalPages = Number(req.body?.totalPages);
    if (!bookId || !pdfId || !Number.isFinite(page) || page < 1) {
      return res.status(400).json({ error: 'بيانات موضع القراءة غير صالحة.' });
    }
    const db = await ensureLibraryDbLoaded();
    const key = `${bookId}::${pdfId}`;
    db.readingProgress[key] = {
      bookId,
      pdfId,
      page: Math.floor(page),
      totalPages: Number.isFinite(totalPages) && totalPages >= 1 ? Math.floor(totalPages) : Math.floor(page),
      updatedAt: new Date().toISOString()
    };
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ saved: db.readingProgress[key] });
  });

  // ==================== SAFE PERMANENT PDF SERVING ====================
  router.get('/files/:filename', (req, res) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+\.pdf$/i.test(rawName)) {
      return res.status(400).json({ error: 'اسم الملف غير صالح.' });
    }
    let targetPath: string;
    try {
      targetPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, rawName));
    } catch {
      return res.status(400).json({ error: 'مسار الملف غير مسموح.' });
    }
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ error: 'ملف PDF المطلوب غير موجود.' });
    }
    const fd = fs.openSync(targetPath, 'r');
    const headerBuf = Buffer.alloc(5);
    fs.readSync(fd, headerBuf, 0, 5, 0);
    fs.closeSync(fd);
    if (headerBuf.toString('utf8') !== '%PDF-') {
      return res.status(415).json({ error: 'الملف تالف أو ليس ملف PDF صالحاً.' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${path.basename(targetPath)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(targetPath);
  });

  // ==================== VALIDATED BOOK STREAMING (RANGE LAZY-LOADING + FORMAT & ANTI-HTML GUARD) ====================
  type DetectedBookFormat = 'pdf' | 'epub' | 'images' | 'unsupported';

  const ALLOWED_REMOTE_BOOK_HOSTS = new Set(['raw.githubusercontent.com']);
  const VALID_RANGE_HEADER_RE = /^bytes=(\d+)-(\d*)$/;

  function detectFormatByExtension(nameOrUrl: string): DetectedBookFormat {
    const clean = (nameOrUrl || '').split('?')[0].split('#')[0].toLowerCase();
    if (clean.endsWith('.pdf')) return 'pdf';
    if (clean.endsWith('.epub')) return 'epub';
    if (/\.(cbz|png|jpe?g|webp|gif)$/.test(clean)) return 'images';
    return 'unsupported';
  }

  function detectFormatFromMagicBytes(buf: Buffer, fallbackName: string): {
    format: DetectedBookFormat;
    mime: string;
    isHtml: boolean;
  } {
    const headAscii = buf.subarray(0, Math.min(buf.length, 96)).toString('utf8').trimStart().toLowerCase();
    if (
      headAscii.startsWith('<!doctype html') ||
      headAscii.startsWith('<html') ||
      headAscii.startsWith('<head') ||
      headAscii.startsWith('<body')
    ) {
      return { format: 'unsupported', mime: 'text/html', isHtml: true };
    }
    if (buf.length >= 5 && buf.subarray(0, 5).toString('utf8') === '%PDF-') {
      return { format: 'pdf', mime: 'application/pdf', isHtml: false };
    }
    if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
      const extFmt = detectFormatByExtension(fallbackName);
      if (extFmt === 'epub') return { format: 'epub', mime: 'application/epub+zip', isHtml: false };
      if (extFmt === 'images') return { format: 'images', mime: 'application/zip', isHtml: false };
      return { format: 'unsupported', mime: 'application/zip', isHtml: false };
    }
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { format: 'images', mime: 'image/jpeg', isHtml: false };
    }
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { format: 'images', mime: 'image/png', isHtml: false };
    }
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { format: 'images', mime: 'image/webp', isHtml: false };
    }
    if (buf.length >= 6 && buf.subarray(0, 6).toString('ascii').startsWith('GIF8')) {
      return { format: 'images', mime: 'image/gif', isHtml: false };
    }
    const extFmt = detectFormatByExtension(fallbackName);
    if (extFmt === 'pdf') return { format: 'pdf', mime: 'application/pdf', isHtml: false };
    if (extFmt === 'epub') return { format: 'epub', mime: 'application/epub+zip', isHtml: false };
    if (extFmt === 'images') return { format: 'images', mime: 'image/jpeg', isHtml: false };
    return { format: 'unsupported', mime: 'application/octet-stream', isHtml: false };
  }

  function buildSafeDownloadFilename(bookTitle: string, attachment: { originalName?: string; volumeTitle?: string; fileName?: string }, ext = '.pdf'): string {
    const cleanPart = (s: string) =>
      (s || '')
        .replace(/[\r\n\t\x00-\x1f<>:"/\\|?*]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const baseTitle = cleanPart(bookTitle).slice(0, 70);
    const vol = cleanPart(attachment.volumeTitle || '').slice(0, 40);
    const origNoExt = cleanPart((attachment.originalName || attachment.fileName || '').replace(/\.[a-z0-9]{2,5}$/i, '')).slice(0, 50);
    const parts = ['ترجمان القرآن', baseTitle || origNoExt || 'كتاب'];
    if (vol && vol !== baseTitle && !baseTitle.includes(vol)) {
      parts.push(vol);
    }
    const safeExt = /^\.[a-z0-9]{2,5}$/i.test(ext) ? ext.toLowerCase() : '.pdf';
    return `${parts.join(' - ')}${safeExt}`;
  }

  function resolveBookAttachmentSource(
    db: PersistedLibraryDb,
    bookId: string,
    attachmentId: string
  ): {
    book: LibraryBookRecord;
    attachment: {
      id: string;
      pdfUrl: string;
      originalName: string;
      fileName: string;
      volumeTitle?: string;
      fileSizeBytes?: number;
    };
  } | null {
    const book = db.books.find((b) => b.id === bookId && !b.deleted);
    if (!book) return null;
    const att = (book.pdfAttachments || []).find((a) => a.id === attachmentId);
    if (att && att.pdfUrl) {
      return { book, attachment: att };
    }
    const vol = (book.volumes || []).find(
      (v) => (v.pdfAttachmentId === attachmentId || v.id === attachmentId) && Boolean(v.pdfUrl)
    );
    if (vol && vol.pdfUrl) {
      return {
        book,
        attachment: {
          id: vol.pdfAttachmentId || vol.id,
          pdfUrl: vol.pdfUrl,
          originalName: vol.pdfFileName || `${book.title} - ${vol.title}.pdf`,
          fileName: vol.pdfFileName || `${vol.id}.pdf`,
          volumeTitle: vol.title,
          fileSizeBytes: vol.fileSizeBytes
        }
      };
    }
    return null;
  }

  function validateAllowedUpstreamUrl(rawUrl: string): { kind: 'local'; filename: string } | { kind: 'remote'; url: URL } | null {
    const trimmed = (rawUrl || '').trim();
    if (trimmed.startsWith('/api/library/files/')) {
      const fn = decodeURIComponent(trimmed.slice('/api/library/files/'.length).split('?')[0]);
      if (!/^[a-zA-Z0-9._-]+\.(pdf|epub|cbz|png|jpe?g|webp|gif)$/i.test(fn)) return null;
      return { kind: 'local', filename: fn };
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (!ALLOWED_REMOTE_BOOK_HOSTS.has(host)) return null;
      if (!parsed.pathname.startsWith('/namat4131-lgtm/')) return null;
      return { kind: 'remote', url: parsed };
    } catch {
      return null;
    }
  }

  async function fetchUpstreamWithRetry(
    url: string,
    init: RequestInit,
    retries = 2,
    timeoutMs = 25_000
  ): Promise<globalThis.Response> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const upstream = await fetch(url, {
          ...init,
          signal: controller.signal,
          redirect: 'follow'
        });
        clearTimeout(timeout);
        if (upstream.status >= 500 && attempt < retries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
        return upstream;
      } catch (err) {
        clearTimeout(timeout);
        lastErr = err;
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('UPSTREAM_FETCH_FAILED');
  }

  // Lightweight source verification probe (checks link availability, HTML error pages, real format, and Range support)
  router.get('/books/:bookId/attachments/:attachmentId/verify', async (req, res) => {
    const bookId = cleanStr(req.params.bookId, 140);
    const attachmentId = cleanStr(req.params.attachmentId, 160);
    const db = await ensureLibraryDbLoaded();
    const resolved = resolveBookAttachmentSource(db, bookId, attachmentId);
    if (!resolved) {
      return res.status(404).json({
        ok: false,
        code: 'ATTACHMENT_NOT_FOUND',
        error: 'لم يُعثر على ملف الكتاب المطلوب في قاعدة بيانات المكتبة.'
      });
    }

    const source = validateAllowedUpstreamUrl(resolved.attachment.pdfUrl);
    if (!source) {
      return res.status(400).json({
        ok: false,
        code: 'INVALID_SOURCE_URL',
        error: 'رابط ملف الكتاب غير صالح أو غير معتمد.'
      });
    }

    const fallbackName = resolved.attachment.originalName || resolved.attachment.fileName || resolved.attachment.pdfUrl;

    if (source.kind === 'local') {
      try {
        const targetPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, source.filename));
        if (!fs.existsSync(targetPath)) {
          return res.status(404).json({
            ok: false,
            code: 'FILE_MISSING',
            error: 'ملف الكتاب غير موجود على الخادم حالياً.'
          });
        }
        const stat = fs.statSync(targetPath);
        const fd = fs.openSync(targetPath, 'r');
        const headBuf = Buffer.alloc(Math.min(64, stat.size));
        fs.readSync(fd, headBuf, 0, headBuf.length, 0);
        fs.closeSync(fd);
        const detected = detectFormatFromMagicBytes(headBuf, fallbackName);
        if (detected.isHtml) {
          return res.status(502).json({
            ok: false,
            code: 'UPSTREAM_RETURNED_HTML',
            error: 'الملف المحفوظ يحتوي صفحة ويب (HTML) بدلاً من ملف الكتاب الفعلي.'
          });
        }
        return res.json({
          ok: detected.format !== 'unsupported',
          format: detected.format,
          mime: detected.mime,
          sizeBytes: stat.size,
          supportsRange: true,
          safeFileName: buildSafeDownloadFilename(resolved.book.title, resolved.attachment, path.extname(fallbackName) || '.pdf')
        });
      } catch {
        return res.status(500).json({ ok: false, code: 'LOCAL_READ_ERROR', error: 'تعذر فحص ملف الكتاب المحلي.' });
      }
    }

    try {
      const probeRes = await fetchUpstreamWithRetry(
        source.url.toString(),
        {
          method: 'GET',
          headers: {
            Range: 'bytes=0-63',
            'User-Agent': 'TarjumanAlQuran-Library/2.0'
          }
        },
        1,
        9_000
      );

      if (!probeRes.ok && probeRes.status !== 206) {
        return res.status(probeRes.status === 404 ? 404 : 502).json({
          ok: false,
          code: probeRes.status === 404 ? 'LINK_EXPIRED_OR_NOT_FOUND' : 'UPSTREAM_HTTP_ERROR',
          upstreamStatus: probeRes.status,
          error:
            probeRes.status === 404
              ? 'رابط ملف الكتاب غير متوفر أو تم حذفه من المصدر (404).'
              : `تعذر الوصول إلى مصدر ملف الكتاب (رمز الحالة ${probeRes.status}).`
        });
      }

      const ct = (probeRes.headers.get('content-type') || '').toLowerCase();
      const probeBuf = Buffer.from(await probeRes.arrayBuffer());
      const detected = detectFormatFromMagicBytes(probeBuf, fallbackName);
      if (ct.includes('text/html') || detected.isHtml) {
        return res.status(502).json({
          ok: false,
          code: 'UPSTREAM_RETURNED_HTML',
          error: 'أرجع رابط الكتاب صفحة ويب (HTML) بدلاً من ملف الكتاب الفعلي.'
        });
      }

      const contentRange = probeRes.headers.get('content-range') || '';
      const rangeTotalMatch = contentRange.match(/\/(\d+)$/);
      const totalSize = rangeTotalMatch
        ? Number(rangeTotalMatch[1])
        : Number(probeRes.headers.get('content-length')) || resolved.attachment.fileSizeBytes || probeBuf.length;
      const extMatch = fallbackName.match(/(\.[a-z0-9]{2,5})$/i);

      return res.json({
        ok: detected.format !== 'unsupported',
        format: detected.format,
        mime: detected.mime,
        sizeBytes: totalSize,
        supportsRange: probeRes.status === 206 || probeRes.headers.get('accept-ranges') === 'bytes',
        safeFileName: buildSafeDownloadFilename(resolved.book.title, resolved.attachment, extMatch ? extMatch[1] : '.pdf')
      });
    } catch {
      return res.status(502).json({
        ok: false,
        code: 'UPSTREAM_UNREACHABLE',
        error: 'تعذر الاتصال بخادم ملفات الكتب حالياً. تحقق من الاتصال بالإنترنت وأعد المحاولة.'
      });
    }
  });

  // Streaming HEAD + GET endpoint supporting true HTTP Range lazy-loading and validated full downloads
  const handleStreamAttachment: express.RequestHandler = async (req, res) => {
    const bookId = cleanStr(req.params.bookId, 140);
    const attachmentId = cleanStr(req.params.attachmentId, 160);
    const mode = req.query.mode === 'download' ? 'download' : 'view';
    const isHead = req.method === 'HEAD';

    const db = await ensureLibraryDbLoaded();
    const resolved = resolveBookAttachmentSource(db, bookId, attachmentId);
    if (!resolved) {
      res.status(404).json({ ok: false, code: 'ATTACHMENT_NOT_FOUND', error: 'ملف الكتاب المطلوب غير موجود.' });
      return;
    }

    const source = validateAllowedUpstreamUrl(resolved.attachment.pdfUrl);
    if (!source) {
      res.status(400).json({ ok: false, code: 'INVALID_SOURCE_URL', error: 'رابط ملف الكتاب غير صالح.' });
      return;
    }

    const fallbackName = resolved.attachment.originalName || resolved.attachment.fileName || resolved.attachment.pdfUrl;
    const extMatch = fallbackName.match(/(\.[a-z0-9]{2,5})$/i);
    const safeFileName = buildSafeDownloadFilename(resolved.book.title, resolved.attachment, extMatch ? extMatch[1] : '.pdf');
    const asciiFallback = `${bookId}-${attachmentId}${extMatch ? extMatch[1].toLowerCase() : '.pdf'}`.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dispositionType = mode === 'download' ? 'attachment' : 'inline';
    const contentDisposition = `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeFileName)}`;

    const rawRange = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
    const validRange = rawRange && VALID_RANGE_HEADER_RE.test(rawRange) ? rawRange : '';

    // 1) Local persisted file on disk
    if (source.kind === 'local') {
      let targetPath: string;
      try {
        targetPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, source.filename));
      } catch {
        res.status(400).json({ ok: false, error: 'مسار الملف غير مسموح.' });
        return;
      }
      if (!fs.existsSync(targetPath)) {
        res.status(404).json({ ok: false, code: 'FILE_MISSING', error: 'ملف الكتاب غير موجود على الخادم.' });
        return;
      }
      const stat = fs.statSync(targetPath);
      const fd = fs.openSync(targetPath, 'r');
      const headBuf = Buffer.alloc(Math.min(64, stat.size));
      fs.readSync(fd, headBuf, 0, headBuf.length, 0);
      fs.closeSync(fd);
      const detected = detectFormatFromMagicBytes(headBuf, fallbackName);
      if (detected.isHtml) {
        res.status(502).json({ ok: false, code: 'UPSTREAM_RETURNED_HTML', error: 'الملف غير صالح (صفحة HTML).' });
        return;
      }
      if (detected.format === 'unsupported') {
        res.status(415).json({ ok: false, code: 'UNSUPPORTED_FORMAT', error: 'صيغة هذا الملف غير مدعومة للعرض.' });
        return;
      }

      res.setHeader('Content-Type', detected.mime);
      res.setHeader('Content-Disposition', contentDisposition);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Book-Format', detected.format);
      res.setHeader('Cache-Control', 'public, max-age=3600');

      if (isHead) {
        res.setHeader('Content-Length', String(stat.size));
        res.status(200).end();
        return;
      }

      if (validRange) {
        const match = VALID_RANGE_HEADER_RE.exec(validRange)!;
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start >= stat.size || start > end) {
          res.setHeader('Content-Range', `bytes */${stat.size}`);
          res.status(416).end();
          return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        fs.createReadStream(targetPath, { start, end }).pipe(res);
        return;
      }

      res.status(200);
      res.setHeader('Content-Length', String(stat.size));
      fs.createReadStream(targetPath).pipe(res);
      return;
    }

    // 2) Allowlisted GitHub remote book file with Range forwarding + anti-HTML magic-byte inspection
    try {
      const upstreamHeaders: Record<string, string> = {
        'User-Agent': 'TarjumanAlQuran-Library/2.0'
      };
      if (validRange && !isHead) {
        upstreamHeaders.Range = validRange;
      }

      const upstreamRes = await fetchUpstreamWithRetry(source.url.toString(), {
        method: isHead ? 'HEAD' : 'GET',
        headers: upstreamHeaders
      });

      if (!upstreamRes.ok && upstreamRes.status !== 206) {
        res.status(upstreamRes.status === 404 ? 404 : 502).json({
          ok: false,
          code: upstreamRes.status === 404 ? 'LINK_EXPIRED_OR_NOT_FOUND' : 'UPSTREAM_HTTP_ERROR',
          error:
            upstreamRes.status === 404
              ? 'ملف الكتاب غير متوفر على الرابط المسجّل (404).'
              : `تعذر جلب ملف الكتاب من المصدر (رمز ${upstreamRes.status}).`
        });
        return;
      }

      const upstreamCt = (upstreamRes.headers.get('content-type') || '').toLowerCase();
      if (upstreamCt.includes('text/html')) {
        res.status(502).json({
          ok: false,
          code: 'UPSTREAM_RETURNED_HTML',
          error: 'أرجع مصدر الكتاب صفحة ويب (HTML) بدلاً من ملف الكتاب الفعلي.'
        });
        return;
      }

      const extFormat = detectFormatByExtension(fallbackName);
      const defaultMime =
        extFormat === 'pdf'
          ? 'application/pdf'
          : extFormat === 'epub'
          ? 'application/epub+zip'
          : extFormat === 'images'
          ? 'image/jpeg'
          : 'application/octet-stream';

      if (isHead) {
        res.setHeader('Content-Type', defaultMime);
        res.setHeader('Content-Disposition', contentDisposition);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader(
          'Access-Control-Expose-Headers',
          'Accept-Ranges, Content-Length, Content-Range, Content-Disposition, X-Book-Format'
        );
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Book-Format', extFormat);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        const len = upstreamRes.headers.get('content-length');
        if (len) res.setHeader('Content-Length', len);
        res.status(200).end();
        return;
      }

      if (!upstreamRes.body) {
        res.status(502).json({ ok: false, code: 'EMPTY_UPSTREAM_BODY', error: 'لم يستجب مصدر الملف ببيانات صالحة.' });
        return;
      }

      const reader = upstreamRes.body.getReader();
      const firstRead = await reader.read();
      if (firstRead.done || !firstRead.value || firstRead.value.length === 0) {
        res.status(502).json({ ok: false, code: 'EMPTY_FILE', error: 'ملف الكتاب فارغ أو غير مكتمل.' });
        return;
      }

      const firstChunk = Buffer.from(firstRead.value);
      const startsAtZero = !validRange || validRange.startsWith('bytes=0-');
      let resolvedMime = defaultMime;
      let resolvedFormat: DetectedBookFormat = extFormat;

      if (startsAtZero) {
        const detected = detectFormatFromMagicBytes(firstChunk, fallbackName);
        if (detected.isHtml) {
          reader.cancel().catch(() => {});
          res.status(502).json({
            ok: false,
            code: 'UPSTREAM_RETURNED_HTML',
            error: 'استلم الخادم صفحة HTML بدلاً من ملف الكتاب الفعلي.'
          });
          return;
        }
        if (detected.format === 'unsupported') {
          reader.cancel().catch(() => {});
          res.status(415).json({
            ok: false,
            code: 'UNSUPPORTED_FORMAT',
            error: 'صيغة هذا الملف غير مدعومة للعرض داخل القارئ.'
          });
          return;
        }
        resolvedMime = detected.mime;
        resolvedFormat = detected.format;
      }

      res.status(upstreamRes.status === 206 ? 206 : 200);
      res.setHeader('Content-Type', resolvedMime);
      res.setHeader('Content-Disposition', contentDisposition);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Accept-Ranges, Content-Length, Content-Range, Content-Disposition, X-Book-Format'
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Book-Format', resolvedFormat);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const contentLen = upstreamRes.headers.get('content-length');
      if (contentLen) res.setHeader('Content-Length', contentLen);
      const contentRange = upstreamRes.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      let clientClosed = false;
      const onClose = () => {
        clientClosed = true;
        reader.cancel().catch(() => {});
      };
      req.on('close', onClose);
      res.on('close', onClose);

      if (!clientClosed && !res.writableEnded && !res.destroyed) {
        res.write(firstChunk);
      }
      while (!clientClosed && !res.writableEnded && !res.destroyed) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.length > 0 && !clientClosed && !res.writableEnded && !res.destroyed) {
          if (!res.write(Buffer.from(value))) {
            await new Promise<void>((resolveDrain) => {
              const finish = () => {
                res.off('drain', finish);
                res.off('close', finish);
                res.off('error', finish);
                resolveDrain();
              };
              res.once('drain', finish);
              res.once('close', finish);
              res.once('error', finish);
            });
          }
        }
      }
      if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).json({
          ok: false,
          code: 'STREAM_FAILED',
          error: 'حدث خطأ أثناء تحميل ملف الكتاب من المصدر. يرجى المحاولة مجدداً.'
        });
      } else if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    }
  };

  router.head('/books/:bookId/attachments/:attachmentId/stream', handleStreamAttachment);
  router.get('/books/:bookId/attachments/:attachmentId/stream', handleStreamAttachment);

  // ==================== RESUMABLE CHUNKED PDF UPLOAD (ANDROID/MOBILE READY) ====================
  router.post('/uploads/init', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const bookId = cleanStr(req.body?.bookId, 120);
    const originalName = cleanStr(req.body?.originalName, 240) || 'book.pdf';
    const fileSizeBytes = Number(req.body?.fileSizeBytes);
    const totalChunks = Number(req.body?.totalChunks);
    const chunkSize = Number(req.body?.chunkSize) || 512 * 1024;
    const volumeId = cleanStr(req.body?.volumeId, 120) || undefined;
    const replacePdfId = cleanStr(req.body?.replacePdfId, 120) || undefined;

    const book = db.books.find((b) => b.id === bookId && !b.deleted);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    if (!Number.isFinite(fileSizeBytes) || fileSizeBytes < 32 || fileSizeBytes > MAX_PDF_BYTES) {
      return res.status(400).json({
        error: 'حجم ملف PDF غير صالح (الحد الأقصى ١٥٠ ميجابايت للملف الواحد).'
      });
    }
    if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 600) {
      return res.status(400).json({ error: 'عدد أجزاء الرفع غير صالح.' });
    }

    ensureDirs();
    const uploadKey = crypto
      .createHash('sha256')
      .update(`${bookId}|${volumeId || 'main'}|${originalName}|${fileSizeBytes}|${totalChunks}`)
      .digest('hex')
      .slice(0, 24);
    const uploadId = `up_${uploadKey}`;
    const sessionDir = assertInsideDir(LIBRARY_CHUNKS_DIR, path.join(LIBRARY_CHUNKS_DIR, uploadId));
    if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

    const metaPath = assertInsideDir(sessionDir, path.join(sessionDir, 'meta.json'));
    const meta: UploadSessionMeta = {
      uploadId,
      uploadKey,
      bookId,
      volumeId,
      replacePdfId,
      originalName,
      fileSizeBytes,
      totalChunks,
      chunkSize,
      createdAt: new Date().toISOString()
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');

    // Inspect already-uploaded chunks for true resumable upload!
    const uploadedChunks: number[] = [];
    for (let i = 0; i < totalChunks; i++) {
      const cPath = path.join(sessionDir, `chunk-${i}.bin`);
      if (fs.existsSync(cPath) && fs.statSync(cPath).size > 0) {
        uploadedChunks.push(i);
      }
    }

    return res.json({ uploadId, uploadedChunks, totalChunks, chunkSize });
  });

  router.post('/uploads/:uploadId/chunk', requireOwner, (req, res) => {
    const uploadId = String(req.params.uploadId || '');
    if (!/^up_[a-f0-9]{16,32}$/.test(uploadId)) {
      return res.status(400).json({ error: 'معرف جلسة الرفع غير صالح.' });
    }
    const chunkIndex = Number(req.body?.chunkIndex);
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || !base64Data) {
      return res.status(400).json({ error: 'بيانات الجزء المرفوع غير صالحة.' });
    }

    let sessionDir: string;
    try {
      sessionDir = assertInsideDir(LIBRARY_CHUNKS_DIR, path.join(LIBRARY_CHUNKS_DIR, uploadId));
    } catch {
      return res.status(400).json({ error: 'مسار جلسة الرفع غير صالح.' });
    }
    const metaPath = assertInsideDir(sessionDir, path.join(sessionDir, 'meta.json'));
    if (!fs.existsSync(metaPath)) {
      return res.status(404).json({ error: 'انتهت جلسة الرفع أو غير موجودة؛ أعد محاولة الرفع.' });
    }
    const meta: UploadSessionMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (chunkIndex >= meta.totalChunks) {
      return res.status(400).json({ error: 'رقم الجزء خارج النطاق.' });
    }

    const buf = Buffer.from(base64Data, 'base64');
    if (buf.length === 0 || buf.length > MAX_CHUNK_BYTES) {
      return res.status(400).json({ error: 'حجم الجزء المرفوع غير مقبول.' });
    }

    // Immediate magic-byte check on chunk 0
    if (chunkIndex === 0 && buf.subarray(0, 5).toString('utf8') !== '%PDF-') {
      return res.status(400).json({
        error: 'الملف المختار ليس ملف PDF صحيحاً (فشل التحقق من ترويسة %PDF-).'
      });
    }

    const chunkPath = assertInsideDir(sessionDir, path.join(sessionDir, `chunk-${chunkIndex}.bin`));
    fs.writeFileSync(chunkPath, buf);
    return res.json({ receivedChunk: chunkIndex, bytes: buf.length });
  });

  router.post('/uploads/:uploadId/complete', requireOwner, async (req, res) => {
    const uploadId = String(req.params.uploadId || '');
    if (!/^up_[a-f0-9]{16,32}$/.test(uploadId)) {
      return res.status(400).json({ error: 'معرف جلسة الرفع غير صالح.' });
    }

    let sessionDir: string;
    try {
      sessionDir = assertInsideDir(LIBRARY_CHUNKS_DIR, path.join(LIBRARY_CHUNKS_DIR, uploadId));
    } catch {
      return res.status(400).json({ error: 'مسار غير مسموح.' });
    }
    const metaPath = assertInsideDir(sessionDir, path.join(sessionDir, 'meta.json'));
    if (!fs.existsSync(metaPath)) {
      return res.status(404).json({ error: 'جلسة الرفع غير موجودة.' });
    }

    const meta: UploadSessionMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === meta.bookId && !b.deleted);
    if (!book) return res.status(404).json({ error: 'الكتاب المرتبط بالملف غير موجود.' });

    // Verify all chunks exist
    const chunkPaths: string[] = [];
    let totalBytes = 0;
    for (let i = 0; i < meta.totalChunks; i++) {
      const cPath = assertInsideDir(sessionDir, path.join(sessionDir, `chunk-${i}.bin`));
      if (!fs.existsSync(cPath)) {
        return res.status(400).json({
          error: `الجزء رقم ${i + 1} مفقود؛ يرجى استكمال الرفع.`,
          missingChunk: i
        });
      }
      totalBytes += fs.statSync(cPath).size;
      chunkPaths.push(cPath);
    }

    if (totalBytes < 32 || totalBytes > MAX_PDF_BYTES) {
      return res.status(400).json({ error: 'الحجم النهائي للملف يتجاوز الحد المسموح.' });
    }

    ensureDirs();
    const safePrefix = book.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'book';
    const finalFileName = `${safePrefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.pdf`;
    const finalPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, finalFileName));
    const tmpFinalPath = `${finalPath}.assembling`;

    // Assemble chunks sequentially into permanent storage
    const writeFd = fs.openSync(tmpFinalPath, 'w');
    try {
      for (const cPath of chunkPaths) {
        const data = fs.readFileSync(cPath);
        fs.writeSync(writeFd, data);
      }
    } finally {
      fs.closeSync(writeFd);
    }

    // Re-verify magic bytes of assembled permanent file
    const checkFd = fs.openSync(tmpFinalPath, 'r');
    const hdr = Buffer.alloc(5);
    fs.readSync(checkFd, hdr, 0, 5, 0);
    fs.closeSync(checkFd);
    if (hdr.toString('utf8') !== '%PDF-') {
      fs.unlinkSync(tmpFinalPath);
      return res.status(400).json({ error: 'الملف المجمّع ليس ملف PDF صالحاً.' });
    }

    fs.renameSync(tmpFinalPath, finalPath);

    // Cleanup temp chunks directory
    try {
      fs.rmSync(sessionDir, { recursive: true, force: true });
    } catch {
      // non-fatal cleanup warning
    }

    const targetVolume = meta.volumeId
      ? book.volumes.find((v) => v.id === meta.volumeId)
      : undefined;

    const attachment: LibraryPdfAttachment = {
      id: `pdf-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      fileName: finalFileName,
      originalName: meta.originalName,
      fileSizeBytes: totalBytes,
      pdfUrl: `/api/library/files/${finalFileName}`,
      volumeNumber: targetVolume?.number,
      volumeTitle: targetVolume?.title,
      uploadedAt: new Date().toISOString()
    };

    if (!Array.isArray(book.pdfAttachments)) book.pdfAttachments = [];

    // Handle replace if replacePdfId provided
    if (meta.replacePdfId) {
      const oldIdx = book.pdfAttachments.findIndex((a) => a.id === meta.replacePdfId);
      if (oldIdx !== -1) {
        const oldAtt = book.pdfAttachments[oldIdx];
        try {
          const oldPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, oldAtt.fileName));
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        } catch {
          // ignore
        }
        book.pdfAttachments.splice(oldIdx, 1);
        for (const v of book.volumes) {
          if (v.pdfAttachmentId === meta.replacePdfId) {
            v.pdfAttachmentId = undefined;
            v.pdfUrl = undefined;
            v.pdfFileName = undefined;
            v.fileSizeBytes = undefined;
            v.status = 'awaiting-pdf';
          }
        }
      }
    }

    book.pdfAttachments.push(attachment);

    if (targetVolume) {
      targetVolume.pdfAttachmentId = attachment.id;
      targetVolume.pdfUrl = attachment.pdfUrl;
      targetVolume.pdfFileName = attachment.originalName;
      targetVolume.fileSizeBytes = attachment.fileSizeBytes;
      targetVolume.status = 'pdf-attached';
    } else if (book.volumes.length === 1 && !book.volumes[0].pdfUrl) {
      book.volumes[0].pdfAttachmentId = attachment.id;
      book.volumes[0].pdfUrl = attachment.pdfUrl;
      book.volumes[0].pdfFileName = attachment.originalName;
      book.volumes[0].fileSizeBytes = attachment.fileSizeBytes;
      book.volumes[0].status = 'pdf-attached';
    }

    book.lastUploadError = undefined;
    normalizeLibraryBookRecord(book);
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);

    return res.json({ book, attachment, report: computeRealReport(db) });
  });

  // Record upload failure honestly on the book record
  router.post('/books/:id/upload-failed', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === req.params.id && !b.deleted);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    const reason = cleanStr(req.body?.reason, 300) || 'فشل رفع الملف؛ يمكنك إعادة المحاولة.';
    book.lastUploadError = reason;
    if (!book.pdfAttachments.length) {
      book.status = 'upload-failed';
    }
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book, report: computeRealReport(db) });
  });

  // Delete an attached PDF permanently from storage
  router.delete('/books/:id/pdfs/:pdfId', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });

    const idx = (book.pdfAttachments || []).findIndex((a) => a.id === req.params.pdfId);
    if (idx === -1) return res.status(404).json({ error: 'ملف PDF المطلوب غير موجود في هذا الكتاب.' });

    const [removed] = book.pdfAttachments.splice(idx, 1);
    try {
      const targetPath = assertInsideDir(LIBRARY_PDF_DIR, path.join(LIBRARY_PDF_DIR, removed.fileName));
      if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
    } catch {
      // ignore missing file on disk
    }

    for (const v of book.volumes) {
      if (v.pdfAttachmentId === removed.id) {
        v.pdfAttachmentId = undefined;
        v.pdfUrl = undefined;
        v.pdfFileName = undefined;
        v.fileSizeBytes = undefined;
        v.status = 'awaiting-pdf';
      }
    }

    normalizeLibraryBookRecord(book);
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book, removedPdfId: removed.id, report: computeRealReport(db) });
  });

  // ==================== AUTHOR MANAGEMENT ====================
  router.post('/authors', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const name = cleanStr(req.body?.name, 200);
    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'يرجى إدخال اسم المؤلف كاملاً.' });
    }
    const norm = normalizeLibraryArabic(name);
    const dup = db.authors.find(
      (a) => normalizeLibraryArabic(a.name) === norm || normalizeLibraryArabic(a.shortName) === norm
    );
    if (dup) {
      return res.status(409).json({ error: `المؤلف «${dup.name}» موجود بالفعل.`, author: dup });
    }

    const specialties = Array.isArray(req.body?.specialties)
      ? req.body.specialties.map((s: unknown) => cleanStr(s, 60)).filter(Boolean)
      : [cleanStr(req.body?.specialty, 60) || 'العلوم الشرعية'];

    const colorRaw = cleanStr(req.body?.cardColorHex, 20);
    const cardColorHex = /^#[0-9a-fA-F]{6}$/.test(colorRaw)
      ? colorRaw
      : AUTHOR_PALETTE[db.authors.length % AUTHOR_PALETTE.length];

    const author: LibraryAuthorRecord = {
      id: slugifySafe('author', name),
      name,
      shortName: cleanStr(req.body?.shortName, 80) || name,
      deathYear: cleanStr(req.body?.deathYear, 40) || undefined,
      specialties: specialties.length ? specialties : ['العلوم الشرعية'],
      bio: cleanStr(req.body?.bio, 600) || `مؤلف مضاف إلى المكتبة الإسلامية الشاملة.`,
      cardColorHex
    };

    db.authors.push(author);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.status(201).json({ author, report: computeRealReport(db) });
  });

  // ==================== BOOK CRUD, TRANSFER & MERGE ====================
  router.post('/books', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const body = req.body || {};
    const title = cleanStr(body.title, 260);
    if (!title || title.length < 2) {
      return res.status(400).json({ error: 'يرجى إدخال اسم صحيح للكتاب.' });
    }
    if (isPermanentlyRemovedBook(title, typeof body.authorId === 'string' ? body.authorId : undefined)) {
      return res.status(400).json({ error: 'هذا العنوان محذوف نهائياً من المكتبة ولا يمكن إعادة إضافته.' });
    }

    const primaryCategory: LibraryCategoryId = ALLOWED_CATEGORIES.has(body.primaryCategory)
      ? body.primaryCategory
      : 'aqeedah-tawheed';
    const secondaryCategories: LibraryCategoryId[] = Array.isArray(body.secondaryCategories)
      ? body.secondaryCategories.filter(
          (c: unknown) => ALLOWED_CATEGORIES.has(c as LibraryCategoryId) && c !== primaryCategory
        )
      : [];

    let author: LibraryAuthorRecord | undefined;
    if (typeof body.authorId === 'string' && body.authorId.trim()) {
      author = db.authors.find((a) => a.id === body.authorId.trim());
    }
    const rawAuthorName = cleanStr(body.authorName, 200);
    if (!author) {
      author = ensureAuthorInDb(
        db,
        rawAuthorName || 'كتب لم يثبت مؤلفها في القائمة (قيد المراجعة التوثيقية)',
        primaryCategory
      );
    }

    const needsReview = !rawAuthorName && !body.authorId ? true : Boolean(body.needsReview);
    const activeBooks = db.books.filter((b) => !b.deleted);
    const dup = activeBooks.find((b) =>
      isSameBookIdentity({ title, authorName: author!.name, authorId: author!.id }, b)
    );
    if (dup && body.forceCreate !== true) {
      return res.status(409).json({
        error: `الكتاب «${dup.title}» لنفس المؤلف موجود بالفعل في المكتبة.`,
        duplicateId: dup.id
      });
    }

    const volumesCount = Math.max(1, Math.min(80, Number(body.volumesCount) || 1));
    const partNumber = cleanStr(body.partNumber, 40) || undefined;
    const status: BookFileStatus = needsReview ? 'needs-review' : 'awaiting-pdf';

    const volumes = Array.from({ length: volumesCount }, (_, i) => {
      const num = partNumber && volumesCount === 1 ? partNumber : String(i + 1);
      return {
        id: slugifySafe('vol', num),
        number: num,
        title: volumesCount === 1 && !partNumber ? `${title} (النسخة الرئيسية)` : `${title} — الجزء ${num}`,
        status
      };
    });

    const newBook: LibraryBookRecord = {
      id: slugifySafe('book', title),
      title,
      alternativeTitles: Array.isArray(body.alternativeTitles)
        ? body.alternativeTitles.map((x: unknown) => cleanStr(x, 200)).filter(Boolean)
        : [],
      authorId: author.id,
      authorName: author.name,
      primaryCategory,
      secondaryCategories,
      summary:
        cleanStr(body.summary, 1500) ||
        `كتاب «${title}» من مؤلفات ${author.name}، محفوظ في قاعدة بيانات المكتبة الإسلامية.`,
      volumesCount,
      volumesCountLabel:
        cleanStr(body.volumesCountLabel, 120) ||
        (volumesCount === 1 ? 'مجلد واحد' : volumesCount === 2 ? 'مجلدان' : `${volumesCount} مجلدات`),
      partNumber,
      bundledFilesNote: cleanStr(body.bundledFilesNote, 300) || undefined,
      volumes,
      pdfAttachments: [],
      status,
      needsReview,
      reviewNote: cleanStr(body.reviewNote, 400) || undefined,
      externalUrl: sanitizeHttpUrl(body.externalUrl),
      externalSourceName: cleanStr(body.externalSourceName, 120) || undefined,
      updatedAt: new Date().toISOString()
    };

    db.books.push(newBook);
    db.audit.extractedTitlesCount += 1;
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.status(201).json({ book: newBook, author, report: computeRealReport(db) });
  });

  router.put('/books/:id', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const idx = db.books.findIndex((b) => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    const existing = db.books[idx];
    const body = req.body || {};

    const nextTitle = cleanStr(body.title ?? existing.title, 260) || existing.title;
    const nextPrimary: LibraryCategoryId = ALLOWED_CATEGORIES.has(body.primaryCategory)
      ? body.primaryCategory
      : existing.primaryCategory;
    const nextSecondary: LibraryCategoryId[] = Array.isArray(body.secondaryCategories)
      ? body.secondaryCategories.filter(
          (c: unknown) => ALLOWED_CATEGORIES.has(c as LibraryCategoryId) && c !== nextPrimary
        )
      : existing.secondaryCategories;

    // Support transferring book to another author by authorId OR authorName
    let authorId = existing.authorId;
    let authorName = existing.authorName;
    if (typeof body.authorId === 'string' && body.authorId.trim() && body.authorId !== existing.authorId) {
      const targetAuthor = db.authors.find((a) => a.id === body.authorId.trim());
      if (targetAuthor) {
        authorId = targetAuthor.id;
        authorName = targetAuthor.name;
      }
    } else if (
      typeof body.authorName === 'string' &&
      body.authorName.trim() &&
      body.authorName.trim() !== existing.authorName
    ) {
      const a = ensureAuthorInDb(db, body.authorName.trim(), nextPrimary);
      authorId = a.id;
      authorName = a.name;
    }

    const nextNeedsReview =
      typeof body.needsReview === 'boolean' ? body.needsReview : existing.needsReview;
    const volumesCount =
      body.volumesCount !== undefined
        ? Math.max(1, Math.min(80, Number(body.volumesCount) || existing.volumesCount))
        : existing.volumesCount;

    const updated: LibraryBookRecord = {
      ...existing,
      title: nextTitle,
      authorId,
      authorName,
      primaryCategory: nextPrimary,
      secondaryCategories: nextSecondary,
      summary: body.summary !== undefined ? cleanStr(body.summary, 1500) : existing.summary,
      volumesCount,
      volumesCountLabel:
        body.volumesCountLabel !== undefined
          ? cleanStr(body.volumesCountLabel, 140)
          : existing.volumesCountLabel,
      partNumber: body.partNumber !== undefined ? cleanStr(body.partNumber, 40) || undefined : existing.partNumber,
      bundledFilesNote:
        body.bundledFilesNote !== undefined
          ? cleanStr(body.bundledFilesNote, 300) || undefined
          : existing.bundledFilesNote,
      needsReview: nextNeedsReview,
      reviewNote:
        body.reviewNote !== undefined ? cleanStr(body.reviewNote, 400) || undefined : existing.reviewNote,
      externalUrl: body.externalUrl !== undefined ? sanitizeHttpUrl(body.externalUrl) : existing.externalUrl,
      externalSourceName:
        body.externalSourceName !== undefined
          ? cleanStr(body.externalSourceName, 120) || undefined
          : existing.externalSourceName,
      updatedAt: new Date().toISOString()
    };

    if (body.status === 'needs-review') {
      updated.needsReview = true;
    } else if (body.status && ALLOWED_STATUSES.has(body.status)) {
      updated.status = body.status;
    }
    normalizeLibraryBookRecord(updated);

    db.books[idx] = updated;
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book: updated, report: computeRealReport(db) });
  });

  // Add volume / part to book
  router.post('/books/:id/volumes', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === req.params.id && !b.deleted);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });

    const volTitle = cleanStr(req.body?.title, 220);
    if (!volTitle) return res.status(400).json({ error: 'يرجى إدخال عنوان الجزء أو المجلد.' });

    const vol = {
      id: slugifySafe('vol', String(req.body?.number || book.volumes.length + 1)),
      number: cleanStr(String(req.body?.number ?? book.volumes.length + 1), 24),
      title: volTitle,
      description: cleanStr(req.body?.description, 500) || undefined,
      status: 'awaiting-pdf' as BookFileStatus
    };

    book.volumes.push(vol);
    book.volumesCount = Math.max(book.volumesCount, book.volumes.length);
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.status(201).json({ book, volume: vol, report: computeRealReport(db) });
  });

  // Merge two matching book records
  router.post('/books/merge', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const targetId = cleanStr(req.body?.targetId, 120);
    const sourceId = cleanStr(req.body?.sourceId, 120);
    if (!targetId || !sourceId || targetId === sourceId) {
      return res.status(400).json({ error: 'يرجى تحديد كتابين مختلفين للدمج.' });
    }
    const target = db.books.find((b) => b.id === targetId && !b.deleted);
    const source = db.books.find((b) => b.id === sourceId && !b.deleted);
    if (!target || !source) {
      return res.status(404).json({ error: 'أحد السجلين غير موجود.' });
    }

    const altSet = new Set([...target.alternativeTitles, source.title, ...source.alternativeTitles]);
    altSet.delete(target.title);
    target.alternativeTitles = Array.from(altSet);

    const existingVolTitles = new Set(target.volumes.map((v) => normalizeLibraryArabic(v.title)));
    for (const v of source.volumes) {
      if (!existingVolTitles.has(normalizeLibraryArabic(v.title))) {
        target.volumes.push({ ...v });
      }
    }

    const existingPdfIds = new Set(target.pdfAttachments.map((p) => p.id));
    for (const p of source.pdfAttachments || []) {
      if (!existingPdfIds.has(p.id)) target.pdfAttachments.push({ ...p });
    }

    target.status = deriveBookStatus(target);
    target.mergedFromIds = Array.from(new Set([...(target.mergedFromIds || []), source.id]));
    target.updatedAt = new Date().toISOString();

    source.deleted = true;
    source.deletedAt = new Date().toISOString();
    db.audit.mergedDuplicatesCount += 1;
    db.audit.deduplicationNotes.push(`دُمج السجل «${source.title}» في «${target.title}» بتأكيد المشرف.`);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);

    return res.json({ mergedBook: target, archivedSourceId: source.id, report: computeRealReport(db) });
  });

  // Soft delete & restore
  router.delete('/books/:id', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    book.deleted = true;
    book.deletedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ deletedId: book.id, report: computeRealReport(db) });
  });

  router.post('/books/:id/restore', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    book.deleted = false;
    book.deletedAt = undefined;
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book, report: computeRealReport(db) });
  });

  // Bulk Importer (TXT / CSV / JSON)
  router.post('/import', requireOwner, async (req, res) => {
    const db = await ensureLibraryDbLoaded();
    const format = req.body?.format === 'csv' ? 'csv' : req.body?.format === 'txt' ? 'txt' : 'json';
    const rawContent = typeof req.body?.content === 'string' ? req.body.content : '';
    if (!rawContent.trim()) return res.status(400).json({ error: 'محتوى القائمة فارغ.' });

    let entries: Array<Record<string, unknown>> = [];
    if (format === 'txt') {
      entries = parsePlainListLines(rawContent);
    } else if (format === 'csv') {
      entries = parseCsvRows(rawContent);
    } else {
      try {
        const parsed = JSON.parse(rawContent);
        entries = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.books) ? parsed.books : [];
      } catch {
        return res.status(400).json({ error: 'صيغة JSON غير صالحة.' });
      }
    }

    if (!entries.length) return res.status(400).json({ error: 'لم يتم استخراج عناوين صالحة.' });
    if (entries.length > 1000) {
      return res.status(400).json({ error: 'الحد الأقصى للدفعة الواحدة هو ١٠٠٠ عنوان.' });
    }

    let importedCount = 0;
    let duplicateSkippedCount = 0;
    let needsReviewCount = 0;

    for (let start = 0; start < entries.length; start += 50) {
      const slice = entries.slice(start, start + 50);
      for (const row of slice) {
        const title = cleanStr(row.title, 260);
        if (!title || title.length < 2) continue;
        if (isPermanentlyRemovedBook(title)) continue;
        const rawAuthor = cleanStr(row.authorName || row.author, 200);
        const primaryCategory: LibraryCategoryId = ALLOWED_CATEGORIES.has(
          row.primaryCategory as LibraryCategoryId
        )
          ? (row.primaryCategory as LibraryCategoryId)
          : 'aqeedah-tawheed';
        const needsReview = !rawAuthor || Boolean(row.needsReview);
        const author = ensureAuthorInDb(
          db,
          rawAuthor || 'كتب لم يثبت مؤلفها في القائمة (قيد المراجعة التوثيقية)',
          primaryCategory
        );

        const activeBooks = db.books.filter((b) => !b.deleted);
        const dup = activeBooks.find((b) =>
          isSameBookIdentity({ title, authorName: author.name, authorId: author.id }, b)
        );
        if (dup) {
          duplicateSkippedCount += 1;
          continue;
        }

        const status: BookFileStatus = needsReview ? 'needs-review' : 'awaiting-pdf';
        const newBook: LibraryBookRecord = {
          id: slugifySafe('book', title),
          title,
          alternativeTitles: [],
          authorId: author.id,
          authorName: author.name,
          primaryCategory,
          secondaryCategories: [],
          summary: cleanStr(row.summary, 1200) || `كتاب «${title}» مضاف ضمن دفعة الاستيراد.`,
          volumesCount: 1,
          volumesCountLabel: cleanStr(row.volumesCountLabel, 120) || 'مجلد واحد',
          volumes: [
            {
              id: slugifySafe('vol', '1'),
              number: '1',
              title: `${title} (النسخة الرئيسية)`,
              status
            }
          ],
          pdfAttachments: [],
          status,
          needsReview,
          reviewNote: needsReview ? 'يحتاج مراجعة وتثبيت اسم المؤلف.' : undefined,
          updatedAt: new Date().toISOString()
        };
        db.books.push(newBook);
        importedCount += 1;
        if (needsReview) needsReviewCount += 1;
      }
      db.updatedAt = new Date().toISOString();
      atomicWriteJson(LIBRARY_DB_FILE, db);
    }

    db.audit.extractedTitlesCount += entries.length;
    db.audit.mergedDuplicatesCount += duplicateSkippedCount;
    db.audit.lastUpdatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);

    return res.json({
      extractedCount: entries.length,
      importedCount,
      duplicateSkippedCount,
      needsReviewCount,
      report: computeRealReport(db)
    });
  });

  return router;
}
