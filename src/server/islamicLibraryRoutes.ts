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

interface ReadingProgressEntry {
  bookId: string;
  pdfId: string;
  page: number;
  totalPages: number;
  updatedAt: string;
}

interface PersistedLibraryDb {
  version: number;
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

// Permanently deleted books that must never reappear after reload, restart, or re-import
function isPermanentlyRemovedBook(title: string, authorId?: string): boolean {
  const normTitle = normalizeLibraryArabic(title || '');
  if (normTitle.includes('هموم والام') || normTitle.includes('هموم الام')) return true;
  if (authorId === 'abu-hamzah-al-muhajir') return true;
  return false;
}

// In-memory cache to prevent re-reading and re-parsing islamicLibrary.json on every request
let cachedLibraryDb: PersistedLibraryDb | null = null;
let cachedReportSnapshot: LibraryReportSnapshot | null = null;
let cachedLibraryVersionTag = '';

function invalidateLibraryMemoryCache(nextDb?: PersistedLibraryDb) {
  if (nextDb) {
    cachedLibraryDb = nextDb;
    cachedReportSnapshot = null;
    cachedLibraryVersionTag = `"lib-${nextDb.updatedAt}-${nextDb.books.length}"`;
  } else {
    cachedLibraryDb = null;
    cachedReportSnapshot = null;
    cachedLibraryVersionTag = '';
  }
}

function purgePermanentlyRemovedBooks(db: PersistedLibraryDb): boolean {
  let modified = false;
  const removedBookIds = new Set<string>();

  const nextBooks = db.books.filter((book) => {
    if (isPermanentlyRemovedBook(book.title, book.authorId)) {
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

  // Remove orphaned author if their sole book was permanently deleted
  const activeAuthorIds = new Set(db.books.map((b) => b.authorId));
  const nextAuthors = db.authors.filter((a) => {
    if (a.id === 'abu-hamzah-al-muhajir' && !activeAuthorIds.has(a.id)) {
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
  if (!fs.existsSync(DATA_ROOT)) fs.mkdirSync(DATA_ROOT, { recursive: true });
  if (!fs.existsSync(LIBRARY_PDF_DIR)) fs.mkdirSync(LIBRARY_PDF_DIR, { recursive: true });
  if (!fs.existsSync(LIBRARY_CHUNKS_DIR)) fs.mkdirSync(LIBRARY_CHUNKS_DIR, { recursive: true });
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
  ensureDirs();
  const resolved = assertInsideDir(DATA_ROOT, filePath);
  const tmpPath = `${resolved}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, resolved);
  if (resolved === path.resolve(LIBRARY_DB_FILE) && payload && typeof payload === 'object') {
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

function deriveBookStatus(book: LibraryBookRecord): BookFileStatus {
  const hasRealPdf =
    (Array.isArray(book.pdfAttachments) && book.pdfAttachments.length > 0) ||
    book.volumes.some((v) => Boolean(v.pdfUrl));
  if (hasRealPdf) return 'pdf-attached';
  if (book.lastUploadError) return 'upload-failed';
  if (book.needsReview) return 'needs-review';
  return 'awaiting-pdf';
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
      updatedAt: new Date().toISOString(),
      books: LIBRARY_BOOKS_SEED.filter((b) => !isPermanentlyRemovedBook(b.title, b.authorId)).map((b) => ({
        ...b,
        volumes: b.volumes.map((v) => ({ ...v })),
        pdfAttachments: [...b.pdfAttachments]
      })),
      authors: LIBRARY_AUTHORS_SEED.filter((a) => a.id !== 'abu-hamzah-al-muhajir').map((a) => ({
        ...a,
        specialties: [...a.specialties]
      })),
      audit: { ...INITIAL_LIBRARY_AUDIT, lastUpdatedAt: new Date().toISOString() },
      readingProgress: preservedReadingProgress
    };
    purgePermanentlyRemovedBooks(fresh);
    atomicWriteJson(LIBRARY_DB_FILE, fresh);
    return fresh;
  }

  // Ensure readingProgress exists and merge any missing seed records without overwriting user edits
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
    if (seedAuthor.id === 'abu-hamzah-al-muhajir') continue;
    if (!authorIds.has(seedAuthor.id)) {
      existing.authors.push({ ...seedAuthor, specialties: [...seedAuthor.specialties] });
      changed = true;
    }
  }
  const bookIds = new Set(existing.books.map((b) => b.id));
  for (const seedBook of LIBRARY_BOOKS_SEED) {
    if (isPermanentlyRemovedBook(seedBook.title, seedBook.authorId)) continue;
    if (!bookIds.has(seedBook.id)) {
      existing.books.push({
        ...seedBook,
        volumes: seedBook.volumes.map((v) => ({ ...v })),
        pdfAttachments: [...seedBook.pdfAttachments]
      });
      changed = true;
    }
  }
  if (changed) {
    existing.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, existing);
  } else {
    invalidateLibraryMemoryCache(existing);
  }
  return existing;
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
  const needsReviewCount = activeBooks.filter(
    (b) => b.status === 'needs-review' || Boolean(b.needsReview)
  ).length;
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

  // Warm-load and persist v2 DB on boot
  loadOrSeedLibraryDb();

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
  router.get('/catalog', (req, res) => {
    const db = loadOrSeedLibraryDb();
    const isOwner = verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const includeDeleted = req.query.includeDeleted === 'true' && isOwner;
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const pageParam = Number(req.query.page);
    const limitParam = Number(req.query.limit);
    const hasPagination =
      Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 200;

    let books = includeDeleted ? [...db.books] : db.books.filter((b) => !b.deleted);

    if (category && ALLOWED_CATEGORIES.has(category as LibraryCategoryId)) {
      const cat = category as LibraryCategoryId;
      books = books.filter((b) => b.primaryCategory === cat || b.secondaryCategories.includes(cat));
    }
    if (authorId) {
      books = books.filter((b) => b.authorId === authorId);
    }
    if (status && ALLOWED_STATUSES.has(status as BookFileStatus)) {
      books = books.filter((b) => b.status === status);
    }
    if (search.trim()) {
      books = books.filter((b) => matchesLibrarySearch(b, search, CATEGORY_MAP));
    }

    const totalMatched = books.length;
    if (hasPagination) {
      const safePage = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
      const safeLimit = Math.floor(limitParam);
      const start = (safePage - 1) * safeLimit;
      books = books.slice(start, start + safeLimit);
    }

    const activeBooksAll = db.books.filter((b) => !b.deleted);
    const authorBookCounts: Record<string, number> = {};
    for (const b of activeBooksAll) {
      authorBookCounts[b.authorId] = (authorBookCounts[b.authorId] || 0) + 1;
    }

    const authorsSorted = [...db.authors]
      .filter((a) => (authorBookCounts[a.id] || 0) > 0 || isOwner)
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
      .map((a) => ({
        ...a,
        booksCount: authorBookCounts[a.id] || 0
      }));

    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }

    if (cachedLibraryVersionTag) {
      res.setHeader('ETag', cachedLibraryVersionTag);
    }
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.json({
      total: totalMatched,
      books,
      authors: authorsSorted,
      report: cachedReportSnapshot,
      readingProgress: db.readingProgress
    });
  });

  router.get('/report', (_req, res) => {
    const db = loadOrSeedLibraryDb();
    if (!cachedReportSnapshot) {
      cachedReportSnapshot = computeRealReport(db);
    }
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.json(cachedReportSnapshot);
  });

  // ==================== READING PROGRESS PERSISTENCE ====================
  router.get('/reading-progress', (_req, res) => {
    const db = loadOrSeedLibraryDb();
    res.json({ readingProgress: db.readingProgress || {} });
  });

  router.put('/reading-progress', (req, res) => {
    const bookId = cleanStr(req.body?.bookId, 120);
    const pdfId = cleanStr(req.body?.pdfId, 120);
    const page = Number(req.body?.page);
    const totalPages = Number(req.body?.totalPages);
    if (!bookId || !pdfId || !Number.isFinite(page) || page < 1) {
      return res.status(400).json({ error: 'بيانات موضع القراءة غير صالحة.' });
    }
    const db = loadOrSeedLibraryDb();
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

  // ==================== RESUMABLE CHUNKED PDF UPLOAD (ANDROID/MOBILE READY) ====================
  router.post('/uploads/init', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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

  router.post('/uploads/:uploadId/complete', requireOwner, (req, res) => {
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
    const db = loadOrSeedLibraryDb();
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
    book.status = 'pdf-attached';
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);

    return res.json({ book, attachment, report: computeRealReport(db) });
  });

  // Record upload failure honestly on the book record
  router.post('/books/:id/upload-failed', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
  router.delete('/books/:id/pdfs/:pdfId', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
        v.status = book.needsReview ? 'needs-review' : 'awaiting-pdf';
      }
    }

    book.status = deriveBookStatus(book);
    book.updatedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book, removedPdfId: removed.id, report: computeRealReport(db) });
  });

  // ==================== AUTHOR MANAGEMENT ====================
  router.post('/authors', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
  router.post('/books', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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

  router.put('/books/:id', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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

    if (body.status && ALLOWED_STATUSES.has(body.status)) {
      updated.status = body.status;
    } else {
      updated.status = deriveBookStatus(updated);
    }

    db.books[idx] = updated;
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ book: updated, report: computeRealReport(db) });
  });

  // Add volume / part to book
  router.post('/books/:id/volumes', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
  router.post('/books/merge', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
  router.delete('/books/:id', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) return res.status(404).json({ error: 'الكتاب غير موجود.' });
    book.deleted = true;
    book.deletedAt = new Date().toISOString();
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(LIBRARY_DB_FILE, db);
    return res.json({ deletedId: book.id, report: computeRealReport(db) });
  });

  router.post('/books/:id/restore', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
  router.post('/import', requireOwner, (req, res) => {
    const db = loadOrSeedLibraryDb();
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
