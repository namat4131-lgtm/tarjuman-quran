import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import {
  type BookIsnadProgressSummary,
  classifyNarratorJarhTadil,
  type EncyclopediaBrowseItem,
  type EncyclopediaBrowseResponse,
  type EncyclopediaGradeBreakdown,
  type HadithAttributionKind,
  type HadithAttributeTag,
  type HadithSectionFilterKey,
  type IndexedHadithIsnadRecord,
  type IndexedIsnadNode,
  type IndexedIsnadRoute,
  type IsnadCoverageStatusResponse,
  type IsnadVerificationStatus,
  type JarhTadilGradeKey,
  type NarratorRecord,
  type PrimaryHadithGrade
} from '../data/hadithEncyclopediaTypes.ts';
import { INITIAL_NARRATORS } from '../data/hadithNarratorsAndBooks.ts';
import { applyNarratorScholarlyEnrichments } from '../data/hadithNarratorJarhEnrichment.ts';
import {
  analyzePerNarrationTadlis,
  detectNarratorTransmissionFromRawIsnad
} from '../utils/hadithTadlisAnalyzer.ts';
import { computeDocumentedHadithGrading, loadBookGradesMap } from './hadithGradingEngine.ts';
import {
  ensureHadithIsnadFile,
  getWritableDataDir,
  resolveExistingDataFileSync
} from './remoteDataStore.ts';

type RawSupplementNarrator = Partial<NarratorRecord> & {
  id?: string;
  tabaqah?: string;
  source?: string;
};

function normalizeSupplementTabaqah(raw?: string): NarratorRecord['tabaqah'] {
  switch (raw) {
    case 'prophet':
    case 'sahabi':
    case 'tabii':
    case 'atba-tabii':
    case 'shaykh-musannif':
    case 'musannif':
      return raw;
    case 'tabii-wusta':
    case 'tabii-sughra':
      return 'tabii';
    default:
      return 'atba-tabii';
  }
}

function normalizeSupplementNarrator(id: string, raw: RawSupplementNarrator): NarratorRecord {
  const safeId = (raw.id || id).trim();
  const shortName = (raw.shortName || raw.fullName || safeId).trim();
  const fullName = (raw.fullName || shortName).trim();
  const tabaqah = normalizeSupplementTabaqah(raw.tabaqah);
  return {
    id: safeId,
    fullName,
    shortName,
    kunyahAndLaqab: (raw.kunyahAndLaqab || '').trim() || 'لم تتوفر بيانات موثقة',
    nisbahAndCity: (raw.nisbahAndCity || '').trim() || 'لم تتوفر بيانات موثقة',
    birthYear: (raw.birthYear || '').trim() || 'لم تتوفر بيانات موثقة',
    deathYear: (raw.deathYear || '').trim() || 'لم تتوفر بيانات موثقة',
    tabaqah,
    tabaqahLabel: (raw.tabaqahLabel || '').trim() || 'راوٍ من رجال الأسانيد',
    gender: raw.gender === 'female' ? 'female' : 'male',
    isMotherOfBelievers: Boolean(raw.isMotherOfBelievers),
    aliases: Array.isArray(raw.aliases) ? raw.aliases : [],
    teacherIds: Array.isArray(raw.teacherIds) ? raw.teacherIds : [],
    documentedTeachers: Array.isArray(raw.documentedTeachers) ? raw.documentedTeachers : [],
    studentIds: Array.isArray(raw.studentIds) ? raw.studentIds : [],
    documentedStudents: Array.isArray(raw.documentedStudents) ? raw.documentedStudents : [],
    jarhWaTadil: Array.isArray(raw.jarhWaTadil) ? raw.jarhWaTadil : [],
    reliabilityGrade: (raw.reliabilityGrade || '').trim() || 'لم تتوفر بيانات موثقة',
    biographySources: Array.isArray(raw.biographySources) ? raw.biographySources : [],
    ...(raw.tadlisInfo ? { tadlisInfo: raw.tadlisInfo } : {}),
    ...(raw.ikhtilatInfo ? { ikhtilatInfo: raw.ikhtilatInfo } : {})
  };
}

let enrichedNarratorsCache: Record<string, NarratorRecord> | null = null;
export function getEnrichedNarratorsMap(): Record<string, NarratorRecord> {
  if (!enrichedNarratorsCache) {
    const merged: Record<string, NarratorRecord> = {};
    const supplement = readJsonSafe<Record<string, RawSupplementNarrator>>('narrators-supplement.json');
    if (supplement && typeof supplement === 'object') {
      for (const [id, raw] of Object.entries(supplement)) {
        if (!raw || typeof raw !== 'object') continue;
        merged[id] = normalizeSupplementNarrator(id, raw);
      }
    }
    // Canonical curated entries take precedence over supplement entries on ID overlap
    for (const [id, rec] of Object.entries(INITIAL_NARRATORS)) {
      merged[id] = rec;
    }
    enrichedNarratorsCache = applyNarratorScholarlyEnrichments(merged);
  }
  return enrichedNarratorsCache;
}

export function getNarratorRecordById(narratorId: string): NarratorRecord | null {
  const map = getEnrichedNarratorsMap();
  return map[narratorId] || null;
}

export function collectMatchedNarratorRecords(
  record: IndexedHadithIsnadRecord | null | undefined
): Record<string, NarratorRecord> {
  const out: Record<string, NarratorRecord> = {};
  if (!record) return out;
  const map = getEnrichedNarratorsMap();
  const addId = (id?: string) => {
    if (!id || out[id]) return;
    const found = map[id];
    if (found) out[id] = found;
  };
  addId(record.companionId);
  if (Array.isArray(record.matchedNarratorIds)) {
    for (const id of record.matchedNarratorIds) addId(id);
  }
  if (Array.isArray(record.routes)) {
    for (const rt of record.routes) {
      if (!Array.isArray(rt.nodes)) continue;
      for (const nd of rt.nodes) {
        addId(nd.matchedNarratorId);
      }
    }
  }
  return out;
}

export const ISNAD_UNAVAILABLE_MESSAGE =
  'لم يكتمل توثيق إسناد هذا الحديث';

const ISNAD_DATA_DIR = path.resolve(process.cwd(), 'data', 'hadith-isnad');

export interface EngineBookSourceMeta {
  bookId: string;
  bookTitleAr: string;
  collectorShortName: string;
  verifiedHadithCount: number;
}

export interface EngineParsedHadithInput {
  id: number;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  bookId: string;
  bookTitleAr: string;
  fullText: string;
  isnadText: string;
  matnText: string;
}

interface PersistedBookIsnadFile {
  bookId: string;
  bookTitleAr: string;
  isSahihain: boolean;
  totalHadiths: number;
  processedCount: number;
  completeCount: number;
  incompleteCount: number;
  insufficientCount: number;
  totalRoutes: number;
  femaleLinkedHadiths: number;
  completedBook: boolean;
  lastUpdatedAt: string;
  recordsByIdInBook: Record<string, IndexedHadithIsnadRecord>;
}

export interface NarratorIndexedHadithRef {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  status: IsnadVerificationStatus;
  routesCount: number;
  excerpt: string;
  hasFemaleNarrator: boolean;
}

type NarratorIndexMap = Record<string, NarratorIndexedHadithRef[]>;

const SAFE_FILENAME_RE = /^[a-z0-9._-]+$/;
const ISNAD_SHARDS_DIR = path.join(ISNAD_DATA_DIR, 'shards');
let shardsMarkedStale = false;

function ensureIsnadDataDir(): void {
  if (!fs.existsSync(ISNAD_DATA_DIR)) {
    fs.mkdirSync(ISNAD_DATA_DIR, { recursive: true });
  }
}

function resolveSafeIsnadFile(filename: string): string {
  if (!SAFE_FILENAME_RE.test(filename)) {
    throw new Error('INVALID_ISNAD_FILENAME');
  }
  const resolved = path.resolve(ISNAD_DATA_DIR, filename);
  if (!resolved.startsWith(ISNAD_DATA_DIR + path.sep)) {
    throw new Error('PATH_TRAVERSAL_BLOCKED');
  }
  return resolved;
}

function resolveSafeShardFile(filename: string): string {
  if (!SAFE_FILENAME_RE.test(filename)) {
    throw new Error('INVALID_SHARD_FILENAME');
  }
  const resolved = path.resolve(ISNAD_SHARDS_DIR, filename);
  if (!resolved.startsWith(ISNAD_SHARDS_DIR + path.sep)) {
    throw new Error('PATH_TRAVERSAL_BLOCKED');
  }
  return resolved;
}

export function markHadithShardsStale(): void {
  shardsMarkedStale = true;
  bookIndexShardCache.clear();
}

export function readPrebuiltStatusShardJson(compact: boolean): string | null {
  if (shardsMarkedStale) return null;
  try {
    if (compact) {
      const p = resolveSafeShardFile('status-compact.json');
      if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
      return null;
    }
    const gzPath = resolveSafeShardFile('status-full.json.gz');
    if (fs.existsSync(gzPath)) {
      return zlib.gunzipSync(fs.readFileSync(gzPath)).toString('utf8');
    }
    return null;
  } catch {
    return null;
  }
}

export function readPrebuiltBrowsePage1ShardJson(grade: HadithSectionFilterKey): string | null {
  if (shardsMarkedStale) return null;
  if (!/^[a-z-]+$/.test(grade)) return null;
  try {
    const p = resolveSafeShardFile(`browse-page1-${grade}.json`);
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
    return null;
  } catch {
    return null;
  }
}

export function readPrebuiltNarratorsPage1ShardJson(): string | null {
  if (shardsMarkedStale) return null;
  try {
    const p = resolveSafeShardFile('narrators-page1.json');
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
    return null;
  } catch {
    return null;
  }
}

const bookIndexShardCache = new Map<string, CompactEncyclopediaIndexEntry[]>();
const MAX_BOOK_INDEX_SHARD_CACHE = 8;

function getBookEncyclopediaIndexShard(bookId: string): CompactEncyclopediaIndexEntry[] | null {
  if (shardsMarkedStale || !/^[a-z0-9-]+$/.test(bookId)) return null;
  const cached = bookIndexShardCache.get(bookId);
  if (cached) return cached;
  try {
    const gzPath = resolveSafeShardFile(`book-index-${bookId}.json.gz`);
    if (!fs.existsSync(gzPath)) return null;
    const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath)).toString('utf8'));
    if (!Array.isArray(raw) || raw.length === 0) return null;
    const hydrated = hydrateCompactIndexEntries(raw as Partial<CompactEncyclopediaIndexEntry>[]);
    if (bookIndexShardCache.size >= MAX_BOOK_INDEX_SHARD_CACHE) {
      const oldestKey = bookIndexShardCache.keys().next().value;
      if (oldestKey !== undefined) bookIndexShardCache.delete(oldestKey);
    }
    bookIndexShardCache.set(bookId, hydrated);
    return hydrated;
  } catch {
    return null;
  }
}

function shouldCompressIsnadFile(filename: string): boolean {
  return (
    filename === 'encyclopedia-index.json' ||
    filename === 'narrator-index.json' ||
    filename === 'narrators-supplement.json' ||
    (filename.startsWith('book-') && filename.endsWith('.json'))
  );
}

function writeJsonAtomic(filename: string, data: unknown): void {
  try {
    if (!SAFE_FILENAME_RE.test(filename)) {
      throw new Error(`Unsafe filename: ${filename}`);
    }
    const useRemoteWritableDir =
      process.env.FORCE_REMOTE_DATA === '1' || !fs.existsSync(ISNAD_DATA_DIR);
    const targetDir = useRemoteWritableDir ? getWritableDataDir('hadith-isnad') : ISNAD_DATA_DIR;
    if (!useRemoteWritableDir) {
      ensureIsnadDataDir();
    }
    const resolveTarget = (name: string) => {
      const full = path.resolve(targetDir, name);
      if (!full.startsWith(path.resolve(targetDir) + path.sep)) {
        throw new Error(`Path traversal rejected: ${name}`);
      }
      return full;
    };

    const jsonStr = JSON.stringify(data);
    if (shouldCompressIsnadFile(filename)) {
      const gzFilename = `${filename}.gz`;
      const gzPath = resolveTarget(gzFilename);
      const tmpGzPath = resolveTarget(`${gzFilename}.tmp`);
      const compressed = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'), { level: 9 });
      fs.writeFileSync(tmpGzPath, compressed);
      fs.renameSync(tmpGzPath, gzPath);
      const plainPath = resolveTarget(filename);
      if (fs.existsSync(plainPath)) {
        try {
          fs.unlinkSync(plainPath);
        } catch {
          // ignore cleanup warning on read-only or busy files
        }
      }
      return;
    }
    const targetPath = resolveTarget(filename);
    const tmpPath = resolveTarget(`${filename}.tmp`);
    fs.writeFileSync(tmpPath, jsonStr, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      console.warn(`[HadithIndex] Skipping disk write for ${filename} on read-only filesystem (${code}).`);
      return;
    }
    throw err;
  }
}

function readJsonSafe<T>(filename: string): T | null {
  try {
    if (!SAFE_FILENAME_RE.test(filename)) {
      return null;
    }
    const plainPath = resolveExistingDataFileSync(`data/hadith-isnad/${filename}`);
    const gzPath = resolveExistingDataFileSync(`data/hadith-isnad/${filename}.gz`);
    if (!plainPath && !gzPath) return null;

    let useGz = Boolean(gzPath && !plainPath);
    if (plainPath && gzPath) {
      useGz = fs.statSync(gzPath).mtimeMs >= fs.statSync(plainPath).mtimeMs;
    }

    const raw = useGz && gzPath
      ? zlib.gunzipSync(fs.readFileSync(gzPath)).toString('utf8')
      : fs.readFileSync(plainPath!, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Targeted on-demand remote loaders — fetch ONLY the specific file needed for the current user action
 * from GitHub raw CDN when `data/` is excluded from the production bundle.
 */
export async function ensureSummaryFileLoaded(): Promise<boolean> {
  const p = await ensureHadithIsnadFile('summary.json', false, 20_000);
  return Boolean(p);
}

export async function ensureNarratorsSupplementLoaded(): Promise<boolean> {
  if (enrichedNarratorsCache) return true;
  const p = await ensureHadithIsnadFile('narrators-supplement.json', true, 25_000);
  return Boolean(p);
}

export async function ensureEncyclopediaIndexLoaded(): Promise<boolean> {
  if (encyclopediaIndexCache && encyclopediaIndexCache.length > 0) return true;
  if (hasLocalBookIndexShards()) {
    await ensureHadithIsnadFile('summary.json', false, 20_000);
    return true;
  }
  const [, indexPath] = await Promise.all([
    ensureHadithIsnadFile('summary.json', false, 20_000),
    ensureHadithIsnadFile('encyclopedia-index.json', true, 45_000)
  ]);
  return Boolean(indexPath);
}

export async function ensureNarratorIndexLoaded(): Promise<boolean> {
  if (narratorIndexCache) return true;
  const [idxPath] = await Promise.all([
    ensureHadithIsnadFile('narrator-index.json', true, 35_000),
    ensureNarratorsSupplementLoaded()
  ]);
  return Boolean(idxPath);
}

export async function ensurePersistedBookLoaded(bookId: string): Promise<boolean> {
  if (!/^[a-z0-9-]+$/.test(bookId)) return false;
  if (persistedBookCache.has(bookId)) return true;
  const p = await ensureHadithIsnadFile(`book-${bookId}.json`, true, 35_000);
  return Boolean(p);
}

export async function ensureSupplementReportLoaded(): Promise<boolean> {
  const p = await ensureHadithIsnadFile('supplement-audit-report.json', false, 20_000);
  return Boolean(p);
}

export function normalizeArabicIsnadToken(input: string): string {
  return (input || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\u0640/g, '')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Generic single-word Arabic names that must NEVER be matched alone
 * to prevent false attribution across different narrators.
 */
const AMBIGUOUS_SINGLE_NAMES = new Set([
  'محمد',
  'عبد',
  'عبد الله',
  'عبدالله',
  'علي',
  'عمر',
  'عمرو',
  'سعيد',
  'يحيي',
  'احمد',
  'ابراهيم',
  'الحسن',
  'حسن',
  'الحسين',
  'حسين',
  'سليمان',
  'عبد الرحمن',
  'اسماعيل',
  'اسحاق',
  'موسي',
  'عيسي',
  'يزيد',
  'خالد',
  'زيد',
  'بكر',
  'جعفر',
  'صالح',
  'سعد',
  'طلحه',
  'الزبير',
  'اسماء',
  'فاطمه',
  'زينب',
  'صفيه',
  'هند',
  'حفصه',
  'عمران',
  'عبيد الله',
  'عبيدالله',
  'سفيان',
  'حماد',
  'هشام',
  'عطاء',
  'نافع',
  'بمعناه',
  'نحوه',
  'بمثله',
  'مثله',
  'فقال',
  'فقالت',
  'جميعا',
  'كلاهما'
]);

/**
 * Extra verified classical short forms used in Bukhari/Muslim chains
 * when unambiguous (checked AFTER full patronymic matches).
 */
const EXTRA_CANONICAL_ALIASES: Record<string, string[]> = {
  // === العشرة المبشرون بالجنة وكبار الصحابة ===
  'abu-bakr-alsiddiq': ['ابو بكر الصديق', 'ابي بكر الصديق', 'ابا بكر الصديق', 'عبد الله بن ابي قحافه'],
  'umar-ibn-alkhattab': ['عمر بن الخطاب', 'امير المؤمنين عمر'],
  'uthman-ibn-affan': ['عثمان بن عفان', 'امير المؤمنين عثمان'],
  'ali-ibn-abi-talib': ['علي بن ابي طالب', 'امير المؤمنين علي'],
  'talhah-ibn-ubaydullah': ['طلحه بن عبيد الله', 'طلحه بن عبيدالله'],
  'alzubayr-ibn-alawwam': ['الزبير بن العوام', 'ابن العوام'],
  'abd-alrahman-ibn-awf': ['عبد الرحمن بن عوف', 'عبدالرحمن بن عوف'],
  'sad-ibn-abi-waqqas': ['سعد بن ابي وقاص', 'سعد بن مالك'],
  'said-ibn-zayd': ['سعيد بن زيد', 'سعيد بن زيد بن عمرو'],
  'abu-ubaydah-ibn-aljarrah': ['ابو عبيده بن الجراح', 'ابي عبيده بن الجراح', 'عامر بن الجراح'],

  // === المكثرون وسائر الصحابة الرجال ===
  'abu-hurairah': ['ابو هريره', 'ابي هريره', 'ابا هريره'],
  'ibn-umar': ['ابن عمر', 'عبد الله بن عمر', 'عبدالله بن عمر'],
  'ibn-abbas': ['ابن عباس', 'عبد الله بن عباس', 'عبدالله بن عباس'],
  'anas-ibn-malik': ['انس', 'انس بن مالك'],
  'jabir-ibn-abdullah': ['جابر', 'جابرا', 'جابر بن عبد الله', 'جابر بن عبدالله', 'جابر بن عبد الله الانصاري'],
  'abu-said-alkhudri': ['ابو سعيد الخدري', 'ابي سعيد الخدري', 'ابا سعيد الخدري', 'ابو سعيد', 'ابي سعيد', 'ابا سعيد'],
  'abdullah-ibn-masud': ['ابن مسعود', 'عبد الله بن مسعود', 'عبدالله بن مسعود'],
  'abdullah-ibn-amr': ['عبد الله بن عمرو', 'عبدالله بن عمرو', 'عبد الله بن عمرو بن العاص'],
  'abu-musa-alashari': ['ابو موسي', 'ابي موسي', 'ابا موسي', 'ابو موسي الاشعري', 'ابي موسي الاشعري', 'ابا موسي الاشعري', 'عبد الله بن قيس'],
  'abu-dharr-alghifari': ['ابو ذر', 'ابي ذر', 'ابا ذر', 'ابو ذر الغفاري', 'ابي ذر الغفاري', 'جندب بن جناده'],
  'abu-aldarda': ['ابو الدرداء', 'ابي الدرداء', 'ابا الدرداء', 'عويمر بن زيد'],
  'albara-ibn-azib': ['البراء', 'البراء بن عازب'],
  'muadh-ibn-jabal': ['معاذ بن جبل', 'معاذ'],
  'hudhayfah-ibn-alyaman': ['حذيفه', 'حذيفه بن اليمان'],
  'ubayy-ibn-kab': ['ابي بن كعب'],
  'salman-alfarisi': ['سلمان الفارسي', 'سلمان الخير'],
  'bilal-ibn-rabah': ['بلال بن رباح', 'بلال المؤذن'],
  'ammar-ibn-yasir': ['عمار بن ياسر'],
  'zayd-ibn-thabit': ['زيد بن ثابت'],
  'abu-ayyub-alansari': ['ابو ايوب', 'ابي ايوب', 'ابو ايوب الانصاري', 'ابي ايوب الانصاري'],
  'abu-qatadah-alansari': ['ابو قتاده', 'ابي قتاده', 'ابو قتاده الانصاري', 'ابي قتاده الانصاري'],
  'imran-ibn-husayn': ['عمران بن حصين', 'عمران بن الحصين'],
  'sahl-ibn-sad': ['سهل بن سعد', 'سهل بن سعد الساعدي'],
  'alnuman-ibn-bashir': ['النعمان بن بشير', 'نعمان بن بشير'],
  'jarir-ibn-abdullah': ['جرير بن عبد الله', 'جرير بن عبدالله', 'جرير البجلي'],
  'almughirah-ibn-shubah': ['المغيره بن شعبه', 'المغيره'],
  'samurah-ibn-jundub': ['سمره بن جندب', 'سمره'],
  'muawiyah-ibn-abi-sufyan': ['معاويه بن ابي سفيان', 'معاويه'],
  'amr-ibn-alas': ['عمرو بن العاص'],
  'khalid-ibn-alwalid': ['خالد بن الوليد'],
  'abdullah-ibn-alzubayr': ['عبد الله بن الزبير', 'عبدالله بن الزبير', 'ابن الزبير'],
  'salamah-ibn-alakwa': ['سلمه بن الاكوع'],
  'uqbah-ibn-amir': ['عقبه بن عامر', 'عقبه بن عامر الجهني'],
  'kab-ibn-malik': ['كعب بن مالك'],
  'thawban-mawla': ['ثوبان', 'ثوبان مولي رسول الله'],
  'abu-umamah-albahili': ['ابو امامه', 'ابي امامه', 'ابو امامه الباهلي', 'ابي امامه الباهلي'],
  'abu-bakrah-althaqafi': ['ابو بكره', 'ابي بكره', 'نفيع بن الحارث'],
  'abu-barzah-alaslami': ['ابو برزه', 'ابي برزه', 'ابو برزه الاسلمي'],
  'abu-masud-albadri': ['ابو مسعود', 'ابي مسعود', 'ابو مسعود الانصاري', 'ابو مسعود البدري', 'عقبه بن عمرو'],
  'rafi-ibn-khadij': ['رافع بن خديج'],
  'shaddad-ibn-aws': ['شداد بن اوس'],
  'wathilah-ibn-alasqa': ['واثله بن الاسقع', 'واثله'],
  'hakim-ibn-hizam': ['حكيم بن حزام'],
  'almiqdad-ibn-alaswad': ['المقداد بن الاسود', 'المقداد بن عمرو', 'المقداد'],
  'abu-talhah-alansari': ['ابو طلحه', 'ابي طلحه', 'ابو طلحه الانصاري'],
  'almiswar-ibn-makhramah': ['المسور بن مخرمه', 'المسور'],
  'maqil-ibn-yasar': ['معقل بن يسار'],
  'iyad-ibn-himar': ['عياض بن حمار'],
  'wail-ibn-hujr': ['وايل بن حجر'],
  'abdullah-ibn-abi-awfa': ['عبد الله بن ابي اوفي', 'عبدالله بن ابي اوفي', 'ابن ابي اوفي'],
  'zayd-ibn-arqam': ['زيد بن ارقم'],
  'jundub-ibn-abdullah': ['جندب بن عبد الله', 'جندب بن عبدالله', 'جندب البجلي'],
  'abu-thalabah-alkhushani': ['ابو ثعلبه', 'ابي ثعلبه', 'ابو ثعلبه الخشني'],
  'kab-ibn-ujrah': ['كعب بن عجره'],
  'alnawwas-ibn-saman': ['النواس بن سمعان'],
  'adi-ibn-hatim': ['عدي بن حاتم'],
  'awf-ibn-malik': ['عوف بن مالك', 'عوف بن مالك الاشجعي'],
  'abu-humayd-alsaidi': ['ابو حميد الساعدي', 'ابي حميد الساعدي', 'ابو حميد'],

  // === أمهات المؤمنين والصحابيات والراويات من النساء ===
  'aishah-bint-abi-bakr': ['عايشه ام المؤمنين', 'ام المؤمنين عايشه', 'عايشه بنت ابي بكر', 'عايشه زوج النبي'],
  'umm-salamah': ['ام سلمه', 'ام سلمه زوج النبي', 'ام سلمه ام المؤمنين', 'هند بنت ابي اميه'],
  'hafsah-bint-umar': ['حفصه بنت عمر', 'حفصه زوج النبي', 'حفصه ام المؤمنين'],
  'maymunah-bint-alharith': ['ميمونه زوج النبي', 'ميمونه بنت الحارث', 'ميمونه ام المؤمنين'],
  'umm-habibah': ['ام حبيبه', 'ام حبيبه بنت ابي سفيان', 'رمله بنت ابي سفيان', 'رمله بنت صخر', 'رمله بنت صخر بن حرب'],
  'sawdah-bint-zamah': ['سوده بنت زمعه', 'سوده زوج النبي', 'سوده ام المؤمنين', 'ام المؤمنين سوده'],
  'zaynab-bint-jahsh': ['زينب بنت جحش', 'زينب ام المؤمنين', 'زينب زوج النبي'],
  'juwayriyah-bint-alharith': ['جويريه بنت الحارث', 'جويريه ام المؤمنين', 'جويريه زوج النبي', 'جويريه'],
  'safiyyah-bint-huyayy': ['صفيه بنت حيي', 'صفيه زوج النبي', 'صفيه ام المؤمنين'],
  'fatimah-bint-muhammad': ['فاطمه بنت رسول الله', 'فاطمه عليها السلام', 'فاطمه بنت النبي', 'فاطمه الزهراء'],
  'asma-bint-abi-bakr': ['اسماء بنت ابي بكر', 'اسماء ابنه ابي بكر'],
  'asma-bint-umays': ['اسماء بنت عميس'],
  'asma-bint-yazid': ['اسماء بنت يزيد'],
  'umm-atiyyah': ['ام عطيه', 'ام عطيه الانصاريه', 'نسيبه بنت الحارث'],
  'umm-sulaym': ['ام سليم', 'ام سليم بنت ملحان'],
  'al-rubayyi-bint-muawwidh': ['الربيع بنت معوذ', 'ربيع بنت معوذ'],
  'umm-hani': ['ام هاني', 'ام هاني بنت ابي طالب'],
  'umm-qays-bint-mihsan': ['ام قيس بنت محصن', 'ام قيس'],
  'umm-alfadl': ['ام الفضل', 'ام الفضل بنت الحارث', 'لبابه بنت الحارث'],
  'alshifa-bint-abdullah': ['الشفاء بنت عبد الله', 'الشفاء بنت عبدالله', 'الشفاء العدويه'],
  'umm-haram-bint-milhan': ['ام حرام', 'ام حرام بنت ملحان'],
  'umm-waraqah-bint-abdullah': ['ام ورقه', 'ام ورقه بنت عبد الله', 'ام ورقه بنت نوفل'],
  'fatimah-bint-abi-hubaysh': ['فاطمه بنت ابي حبيش'],
  'khawlah-bint-thalabah': ['خوله بنت ثعلبه', 'خوله بنت مالك'],
  'umm-kurz-alkabiyyah': ['ام كرز', 'ام كرز الكعبيه'],
  'umm-alhusayn-alahmasiyyah': ['ام الحصين', 'ام الحصين الاحمسيه'],
  'hamnah-bint-jahsh': ['حمنه بنت جحش', 'حمنه'],
  'umm-sharik-alamiriyyah': ['ام شريك', 'ام شريك العامريه'],
  'asma-bint-shakal': ['اسماء بنت شكل'],
  'fatimah-bint-qays': ['فاطمه بنت قيس'],
  'zaynab-bint-abi-salamah': ['زينب بنت ابي سلمه'],
  'umm-khalid-bint-khalid': ['ام خالد بنت خالد', 'ام خالد'],
  'khawlah-bint-hakim': ['خوله بنت حكيم'],
  'subayah-al-aslamiyyah': ['سبيعه الاسلميه', 'سبيعه بنت الحارث', 'سبيعه'],
  'barirah-mawlat-aishah': ['بريره', 'بريره مولاه عايشه'],
  'amrah-bint-abdalrahman': ['عمره بنت عبد الرحمن', 'عمره'],
  'hafsah-bint-sirin': ['حفصه بنت سيرين', 'حفصه ام الهذيل'],
  'safiyyah-bint-shaybah': ['صفيه بنت شيبه'],
  'muadhah-al-adawiyyah': ['معاذه العدويه', 'معاذه بنت عبد الله', 'معاذه'],
  'umm-aldarda-alsughra': ['ام الدرداء', 'ام الدرداء الصغري', 'هجيمه بنت حيي'],
  'fatimah-bint-almundhir': ['فاطمه بنت المنذر'],
  'aishah-bint-talhah': ['عايشه بنت طلحه'],
  'aishah-bint-sad': ['عايشه بنت سعد', 'عايشه بنت سعد بن ابي وقاص'],
  'safiyyah-bint-abi-ubayd': ['صفيه بنت ابي عبيد'],
  'fatimah-bint-alhusayn': ['فاطمه بنت الحسين'],
  'sumayyah-albasriyyah': ['سميه البصريه'],
  'umm-kulthum-bint-abi-bakr': ['ام كلثوم بنت ابي بكر'],
  'umm-alhasan-albasriyyah': ['ام الحسن', 'خيره ام الحسن'],
  'abdah-bint-abdalrahman': ['عبده بنت عبد الرحمن'],
  'zaynab-bint-kab': ['زينب بنت كعب'],

  // === التابعون وأتباع التابعين وشيوخ المصنفين والمدلسون ===
  'ibn-shihab-alzuhri': ['الزهري', 'ابن شهاب', 'محمد بن مسلم بن شهاب', 'ابن شهاب الزهري'],
  'qatadah-ibn-diamah': ['قتاده', 'قتاده بن دعامه', 'ابي الخطاب قتاده'],
  'mujahid-ibn-jabr': ['مجاهد', 'مجاهد بن جبر'],
  'abu-salih-alsamman': ['ابو صالح', 'ابي صالح', 'ابو صالح السمان', 'ابي صالح السمان', 'ذكوان السمان'],
  'alawzai': ['الاوزاعي', 'عبد الرحمن بن عمرو الاوزاعي'],
  'abu-abd-alrahman-alsulami': ['ابو عبد الرحمن السلمي', 'ابي عبد الرحمن السلمي'],
  'alhasan-albasri': ['الحسن البصري', 'الحسن بن ابي الحسن', 'الحسن عن'],
  'nafi-mawla-ibn-umar': ['نافع مولي ابن عمر', 'نافع عن ابن عمر'],
  'abu-ishaq-alsabii': ['ابو اسحاق', 'ابي اسحاق', 'ابو اسحاق السبيعي', 'ابي اسحاق السبيعي', 'عمرو بن عبد الله السبيعي'],
  'abu-alzubayr-almakki': ['ابو الزبير', 'ابي الزبير', 'ابو الزبير المكي', 'محمد بن مسلم بن تدرس'],
  'hushaym-ibn-bashir': ['هشيم', 'هشيم بن بشير'],
  'hammad-ibn-salamah': ['حماد بن سلمه'],
  'said-ibn-jubayr': ['سعيد بن جبير'],
  'tawus-ibn-kaysan': ['طاووس', 'طاوس', 'طاووس بن كيسان'],
  'ibrahim-alnakhaee': ['ابراهيم النخعي', 'ابراهيم بن يزيد النخعي'],
  'amir-alshabi': ['الشعبي', 'عامر الشعبي', 'عامر بن شراحيل'],
  'abu-wail-shaqiq': ['ابو وايل', 'ابي وايل', 'شقيق بن سلمه', 'شقيق'],
  'ubaydullah-ibn-abdullah-ibn-utbah': ['عبيد الله بن عبد الله', 'عبيد الله بن عبد الله بن عتبه', 'عبيدالله بن عبدالله'],
  'amr-ibn-dinar': ['عمرو بن دينار'],
  'abu-qilabah-aljarmi': ['ابو قلابه', 'ابي قلابه', 'عبد الله بن زيد الجرمي'],
  'makhul-alshami': ['مكحول', 'مكحول الشامي'],
  'umar-ibn-abd-alaziz': ['عمر بن عبد العزيز', 'عمر بن عبدالعزيز'],
  'muhammad-ibn-almunkadir': ['محمد بن المنكدر', 'ابن المنكدر'],
  'abu-alzinad': ['ابو الزناد', 'ابي الزناد', 'عبد الله بن ذكوان'],
  'alaraj-abd-alrahman': ['الاعرج', 'عبد الرحمن بن هرمز الاعرج', 'عبد الرحمن بن هرمز'],
  'hammam-ibn-munabbih': ['همام بن منبه'],
  'mamar-ibn-rashid': ['معمر', 'معمر بن راشد'],
  'yunus-ibn-yazid-alayli': ['يونس بن يزيد', 'يونس الايلي'],
  'uqayl-ibn-khalid': ['عقيل بن خالد', 'عقيل عن ابن شهاب'],
  'shuayb-ibn-abi-hamzah': ['شعيب بن ابي حمزه', 'شعيب عن الزهري'],
  'abu-muawiyah-aldarir': ['ابو معاويه', 'ابي معاويه', 'ابو معاويه الضرير', 'محمد بن خازم'],
  'jarir-ibn-abd-alhamid': ['جرير بن عبد الحميد'],
  'yazid-ibn-harun': ['يزيد بن هارون'],
  'abd-alrazzaq-alsanani': ['عبد الرزاق', 'عبدالرزاق', 'عبد الرزاق الصنعاني'],
  'affan-ibn-muslim': ['عفان', 'عفان بن مسلم'],
  'said-ibn-mansur': ['سعيد بن منصور'],
  'hannad-ibn-alsari': ['هناد', 'هناد بن السري'],
  'bundar-muhammad-ibn-bashshar': ['بندار', 'محمد بن بشار'],
  'amr-ibn-shuayb': ['عمرو بن شعيب'],
  'malik-ibn-anas': ['مالك', 'مالك بن انس'],
  'shubah-ibn-alhajjaj': ['شعبه', 'شعبه بن الحجاج'],
  'sufyan-althawri': ['سفيان الثوري', 'الثوري'],
  'sufyan-ibn-uyaynah': ['سفيان بن عيينه', 'ابن عيينه'],
  'urwah-ibn-alzubayr': ['عروه', 'عروه بن الزبير'],
  'hisham-ibn-urwah': ['هشام بن عروه'],
  'alqasim-ibn-muhammad': ['القاسم بن محمد'],
  'muhammad-ibn-sirin': ['ابن سيرين', 'محمد بن سيرين'],
  'ayyub-alsakhtiyani': ['ايوب السختياني'],
  'saeed-ibn-almusayyib': ['سعيد بن المسيب', 'ابن المسيب'],
  'al-aswad-ibn-yazid': ['الاسود بن يزيد'],
  'masruq-ibn-alajda': ['مسروق', 'مسروق بن الاجدع'],
  'sulayman-ibn-yasar': ['سليمان بن يسار'],
  'kuraib-mawla-ibn-abbas': ['كريب', 'كريب مولي ابن عباس'],
  'ibn-jurayj': ['ابن جريج', 'عبد الملك بن جريج'],
  'al-layth-ibn-sad': ['الليث', 'الليث بن سعد', 'ليث بن سعد'],
  'abu-bakr-ibn-abi-shaybah': ['ابو بكر بن ابي شيبه', 'ابي بكر بن ابي شيبه', 'ابن ابي شيبه'],
  'ishaq-ibn-rahawayh': ['اسحاق بن ابراهيم', 'اسحاق بن راهويه'],
  'yahya-ibn-yahya-altamimi': ['يحيي بن يحيي', 'يحيي بن يحيي التميمي'],
  'qutaybah-ibn-said': ['قتيبه', 'قتيبه بن سعيد'],
  'musaddad-ibn-musarhad': ['مسدد', 'مسدد بن مسرهد'],
  'zuhayr-ibn-harb': ['زهير بن حرب'],
  'alqanabi': ['القعنبي', 'عبد الله بن مسلمه القعنبي', 'عبد الله بن مسلمه'],
  'alamash': ['الاعمش', 'سليمان الاعمش'],
  'waki-ibn-aljarrah': ['وكيع', 'وكيع بن الجراح'],
  'muhammad-ibn-almuthanna': ['محمد بن المثني'],
  'ghundar': ['غندر', 'محمد بن جعفر غندر'],
  'hammad-ibn-zayd': ['حماد بن زيد'],
  'yahya-ibn-said-alansari': ['يحيي بن سعيد الانصاري'],
  'yahya-ibn-said-alqattan': ['يحيي بن سعيد القطان'],
  'mansur-ibn-almutamir': ['منصور بن المعتمر'],
  'alwalid-ibn-muslim': ['الوليد بن مسلم'],
  'yahya-ibn-abi-kathir': ['يحيي بن ابي كثير'],
  'ata-ibn-abi-rabah': ['عطاء بن ابي رباح'],
  'abdullah-ibn-yusuf-altanisi': ['عبد الله بن يوسف', 'عبدالله بن يوسف', 'عبد الله بن يوسف التنيسي', 'التنيسي'],
  'alhumaydi': ['الحميدي', 'الحميدي عبد الله بن الزبير', 'عبد الله بن الزبير الحميدي', 'ابو بكر الحميدي']
};

interface NarratorLookupTables {
  exactMap: Map<string, NarratorRecord>;
  multiWordEntries: Array<{ norm: string; record: NarratorRecord }>;
  allNarrators: NarratorRecord[];
  narratorCountSnapshot: number;
}

let cachedLookup: NarratorLookupTables | null = null;

function getNarratorLookupTables(): NarratorLookupTables {
  const enrichedMap = getEnrichedNarratorsMap();
  const currentCount = Object.keys(enrichedMap).length;
  if (cachedLookup && cachedLookup.narratorCountSnapshot === currentCount) {
    return cachedLookup;
  }

  const exactMap = new Map<string, NarratorRecord>();
  const multiWordEntries: Array<{ norm: string; record: NarratorRecord }> = [];
  const seenMulti = new Set<string>();

  // Prioritize curated canonical narrators FIRST, then full enriched supplement (10,214+ narrators)
  const curatedList = Object.values(INITIAL_NARRATORS).filter(
    (n) => n.id !== 'prophet-muhammad'
  );
  const curatedIds = new Set(curatedList.map((n) => n.id));
  const supplementList = Object.values(enrichedMap).filter(
    (n) => n.id !== 'prophet-muhammad' && !curatedIds.has(n.id)
  );
  const allNarrators = [...curatedList.map((n) => enrichedMap[n.id] || n), ...supplementList];

  const registerKey = (rawKey: string, rec: NarratorRecord, isCurated: boolean) => {
    const norm = normalizeArabicIsnadToken(rawKey);
    if (!norm || norm.length < 4) return;
    if (AMBIGUOUS_SINGLE_NAMES.has(norm)) return;
    if (STOP_FRAGMENTS.has(norm) || isGhostNarratorToken(rawKey)) return;
    const wordCount = norm.split(' ').length;
    // For supplement entries, require >= 2 words so minor single-word names never shadow major narrators
    if (!isCurated && wordCount < 2) return;
    if (!exactMap.has(norm)) {
      exactMap.set(norm, rec);
    }
    if (wordCount >= 2 && norm.length >= 7) {
      // Keep multiWordEntries lean (~400 curated entries) for fast O(1) exactMap + bounded curated scan
      if (isCurated) {
        const dedupKey = `${norm}::${rec.id}`;
        if (!seenMulti.has(dedupKey)) {
          seenMulti.add(dedupKey);
          multiWordEntries.push({ norm, record: rec });
        }
      }
    }
  };

  for (const rec of allNarrators) {
    const isCurated = curatedIds.has(rec.id);
    registerKey(rec.fullName, rec, isCurated);
    registerKey(rec.shortName, rec, isCurated);
    if (Array.isArray(rec.aliases)) {
      for (const al of rec.aliases) {
        registerKey(al, rec, isCurated);
      }
    }
    const extra = EXTRA_CANONICAL_ALIASES[rec.id];
    if (extra) {
      for (const al of extra) {
        registerKey(al, rec, true);
      }
    }
  }

  // Sort longest multi-word phrases first so e.g. "عائشة بنت طلحة" ALWAYS beats "عائشة"
  multiWordEntries.sort((a, b) => b.norm.length - a.norm.length);

  cachedLookup = {
    exactMap,
    multiWordEntries,
    allNarrators,
    narratorCountSnapshot: currentCount
  };
  return cachedLookup;
}

/**
 * Strict, non-speculative narrator matching:
 * 1) Exact match against normalized fullName / shortName / verified aliases
 * 2) Specific disambiguation for bare "عائشة" (only when NOT بنت طلحة / بنت سعد / بنت قدامة)
 *    and bare "حفصة" / "ميمونة" ONLY when explicit Sahabi context (top layer or رضي الله عنها)
 * 3) Bounded word-boundary multi-word phrase match (longest first)
 * NEVER guesses when ambiguous.
 */
const strictMatchMemo = new Map<string, NarratorRecord | null>();
let strictMatchMemoCountSnapshot = -1;

export function matchCanonicalNarratorStrict(
  rawName: string,
  opts: { isTopLayer: boolean; hasRidaMarker: boolean; layerIndex?: number }
): NarratorRecord | undefined {
  const { exactMap, multiWordEntries, narratorCountSnapshot } = getNarratorLookupTables();
  if (strictMatchMemoCountSnapshot !== narratorCountSnapshot) {
    strictMatchMemo.clear();
    strictMatchMemoCountSnapshot = narratorCountSnapshot;
  }

  const rawNorm = normalizeArabicIsnadToken(rawName);
  if (!rawNorm || rawNorm.length < 3) return undefined;

  const isDeepNonRida =
    (typeof opts.layerIndex === 'number' ? opts.layerIndex : opts.isTopLayer ? 0 : 2) >= 2 &&
    !opts.hasRidaMarker;
  const memoKey = `${rawNorm}|${opts.isTopLayer ? 1 : 0}|${opts.hasRidaMarker ? 1 : 0}|${isDeepNonRida ? 1 : 0}`;
  const cachedHit = strictMatchMemo.get(memoKey);
  if (cachedHit !== undefined) {
    return cachedHit || undefined;
  }

  const saveMemo = (res: NarratorRecord | undefined): NarratorRecord | undefined => {
    if (strictMatchMemo.size > 60_000) strictMatchMemo.clear();
    strictMatchMemo.set(memoKey, res || null);
    return res;
  };

  // Strip classical honorific suffixes (رضي الله عنه/عنها/عنهما/عنهم or truncated رضي الله)
  const norm = rawNorm
    .replace(/\bرضي الله عنه[ما]*\b/g, ' ')
    .replace(/\bرضي الله عنهم\b/g, ' ')
    .replace(/\bرضي الله\b/g, ' ')
    .replace(/\bعليها السلام\b/g, ' ')
    .replace(/\bعليه السلام\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm || norm.length < 3) return saveMemo(undefined);

  // Guard: never confuse al-Humaydi (Bukhari's shaykh: أبو بكر عبد الله بن الزبير الحميدي, 10th tabaqah) with Sahabi Ibn al-Zubayr
  const isHumaydi = norm.includes('الحميدي');
  if (isHumaydi) {
    return saveMemo(INITIAL_NARRATORS['alhumaydi'] || undefined);
  }

  const rejectMisplacedSahabi = (rec: NarratorRecord | undefined): NarratorRecord | undefined => {
    if (!rec) return undefined;
    // A Sahabi cannot appear deep in the lower layers of the chain (near the collector) unless explicitly marked رضي الله عنه
    if (rec.tabaqah === 'sahabi' && isDeepNonRida) {
      return undefined;
    }
    return rec;
  };

  // 1. Exact match (includes full names and multi-word aliases across all 10,214 canonical narrators)
  const exact = exactMap.get(norm);
  if (exact) {
    const validated = rejectMisplacedSahabi(exact);
    if (validated) return saveMemo(validated);
  }

  // 1b. Fast O(1) patronymic prefix match (e.g. "سليمان بن المغيرة القيسي" -> "سليمان بن المغيرة")
  const normWords = norm.split(' ');
  if (normWords.length >= 3) {
    for (let len = Math.min(4, normWords.length - 1); len >= 3; len--) {
      const prefix = normWords.slice(0, len).join(' ');
      const hit = exactMap.get(prefix);
      if (hit) {
        const validated = rejectMisplacedSahabi(hit);
        if (validated) return saveMemo(validated);
      }
    }
  }

  // 2. Bounded multi-word phrase match (longest first -> prevents confusing عائشة بنت طلحة with أم المؤمنين عائشة)
  const padded = ` ${norm} `;
  for (const entry of multiWordEntries) {
    if (padded.includes(` ${entry.norm} `)) {
      // Guard: never match bare Abu Bakr patronymics like "بن أبي بكر" or "أبو بكر بن حفص" to Abu Bakr al-Siddiq
      if (
        entry.record.id === 'abu-bakr-alsiddiq' &&
        !norm.includes('الصديق') &&
        !norm.includes('قحافه') &&
        (norm.includes('بن ') || norm.includes('مولي'))
      ) {
        continue;
      }
      const validated = rejectMisplacedSahabi(entry.record);
      if (validated) return saveMemo(validated);
    }
  }

  // 3. Careful classical Sahabah/Sahabiyat disambiguation ONLY when unambiguous top-layer or rida marker
  if (
    (norm === 'ابو بكر' || norm === 'ابي بكر' || norm === 'ابا بكر') &&
    (opts.isTopLayer || opts.hasRidaMarker)
  ) {
    return saveMemo(INITIAL_NARRATORS['abu-bakr-alsiddiq']);
  }
  if (
    (norm === 'عايشه' || norm === 'عن عايشه') &&
    !norm.includes('طلحه') &&
    !norm.includes('سعد') &&
    !norm.includes('قدامه')
  ) {
    return saveMemo(rejectMisplacedSahabi(INITIAL_NARRATORS['aishah-bint-abi-bakr']));
  }
  if (norm === 'ميمونه' && (opts.isTopLayer || opts.hasRidaMarker)) {
    return saveMemo(INITIAL_NARRATORS['maymunah-bint-alharith']);
  }
  if (norm === 'حفصه' && (opts.isTopLayer || opts.hasRidaMarker)) {
    return saveMemo(INITIAL_NARRATORS['hafsah-bint-umar']);
  }

  return saveMemo(undefined);
}

/**
 * Extracts raw Isnad prefix if `isnadText` was empty in the upstream JSON split.
 */
function resolveBestIsnadSourceText(hadith: EngineParsedHadithInput): string {
  const direct = (hadith.isnadText || '').trim();
  if (direct.length >= 12) return direct;

  const full = (hadith.fullText || '').replace(/\s+/g, ' ').trim();
  if (full.length < 15) return direct;

  // Try locating Prophet ﷺ or transmission verb boundary inside fullText
  const cutPatterns = [
    /(?:صلى الله عليه وسلم|صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ|ﷺ)\s*(?:قال|قَالَ|يقول|يَقُولُ|كان|كَانَ|نهى|نَهَى|أمر|أَمَرَ|أنه|أَنَّهُ|أن|أَنَّ)?\s*[:،]?/u,
    /[«"]/u
  ];
  for (const re of cutPatterns) {
    const m = re.exec(full);
    if (m && m.index > 10 && m.index < 650) {
      return full.slice(0, m.index + m[0].length).trim();
    }
  }

  // Check if fullText starts with a classical transmission verb
  if (
    /^(?:حدثنا|حَدَّثَنَا|حدثني|حَدَّثَنِي|أخبرنا|أَخْبَرَنَا|أخبرني|أَخْبَرَنِي|وحدثنا|وَحَدَّثَنَا|وحدثني|وَحَدَّثَنِي|عن|عَنْ)/u.test(
      full
    )
  ) {
    const colon = full.indexOf(':');
    if (colon > 12 && colon < 420) {
      return full.slice(0, colon + 1).trim();
    }
    return full.slice(0, Math.min(260, full.length)).trim();
  }

  return direct;
}


function stripTashkilPreserveLetters(input: string): string {
  return (input || '')
    .replace(/[\u200E\u200F\u202A-\u202E\u061C\uFEFF]/g, ' ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const CONJOINED_NARRATOR_STARTERS =
  '(?:أبو|أبي|ابو|ابي|ابن|أم|ام|محمد|عبد|علي|عمر|عمرو|عثمان|سعيد|سعد|يحيى|يحيي|أحمد|احمد|إبراهيم|ابراهيم|إسحاق|اسحاق|إسماعيل|اسماعيل|خالد|زيد|سليمان|معمر|شعبة|شعبه|سفيان|مالك|قتيبة|قتيبه|مسدد|وكيع|هشام|حماد|عائشة|عايشه|حفصة|حفصه|زهير|هناد|نصر|بشر|الحسن|الحسين|أنس|انس|جابر|عطاء|نافع|عكرمة|عكرمه|قتادة|قتاده|الأعمش|الاعمش|يونس|شعيب|الليث|منصور|جرير|يزيد|عيسى|عيسي|موسى|موسي|هارون|داود|صالح|طلحة|طلحه|الزبير|عبدالله|عبيدالله|عبيد|مخلد|حجاج|عفان|آدم|ادم|روح|صفوان|عاصم|هشيم|يحي|زكريا|الوليد|معاوية|معاويه|شريك|جبارة|أسباط|اسباط|عمران|إدريس|ادريس|سهل|سالم|أبان|ابان|أيوب|ايوب|ثابت|حبيب|حصين|خلف|ربعي|زياد|سلمة|سلمه|سماك|شيبان|طارق|عامر|عباد|عتبة|عتبه|عطية|عطيه|عقبة|عقبه|عمارة|عماره|عوف|غندر|فضيل|قيس|كثير|مجاهد|مسلم|مطرف|مغيرة|مغيره|مكحول|ميمون|نعيم|وهب|وهيب|طاوس|الثوري|إسرائيل|اسرائيل|الزهري|الشعبي|النخعي|الأوزاعي|الاوزاعي|حميد|ابن سيرين|الحسن البصري|عبد الرزاق|ابن جريج|ابن عيينة|ابن المبارك|ابن وهب|ابن مهدي|ابن أبي شيبة|ابن ابي شيبة|الحكم|حرملة|حرمله|مسروق|إبراهيم النخعي|ابراهيم النخعي)';

const CONJOINED_SPLIT_RE = new RegExp(
  `\\s+و(?=${CONJOINED_NARRATOR_STARTERS}(?:\\s|$))`,
  'gu'
);

const STOP_FRAGMENTS = new Set([
  'ان',
  'انه',
  'انها',
  'بان',
  'لان',
  'عن',
  'عنه',
  'عنها',
  'عنهم',
  'عنهما',
  'قال',
  'قالت',
  'قالا',
  'قالوا',
  'قلت',
  'قلنا',
  'فقال',
  'فقالت',
  'يقول',
  'تقول',
  'يقولون',
  'سال',
  'سالت',
  'ساله',
  'سالها',
  'ساله رجل',
  'سالته',
  'سيل',
  'سيلت',
  'يسال',
  'تسال',
  'حدثنا',
  'حدثني',
  'حدثتنا',
  'حدثتني',
  'حدثه',
  'حدثها',
  'اخبرنا',
  'اخبرني',
  'اخبرتنا',
  'اخبرتني',
  'اخبره',
  'اخبرها',
  'انبانا',
  'انباني',
  'ثنا',
  'نا',
  'انا',
  'ابنا',
  'سمع',
  'سمعت',
  'سمعته',
  'سمعتها',
  'سمعا',
  'سمعوا',
  'يحدث',
  'تحدث',
  'بلغني',
  'بلغنا',
  'ذكر',
  'ذكرت',
  'يذكر',
  'تذكر',
  'كتب',
  'كتبت',
  'رواه',
  'روي',
  'وروي',
  'يروي',
  'تروي',
  'رضي الله عنه',
  'رضي الله عنها',
  'رضي الله عنهما',
  'رضي الله عنهم',
  'رضي الله',
  'رحمه الله',
  'صلي الله عليه وسلم',
  'عليه السلام',
  'عليها السلام',
  'رسول الله',
  'النبي',
  'نبي الله',
  'كلاهما',
  'جميعا',
  'له',
  'لها',
  'لهم',
  'به',
  'بها',
  'فيه',
  'فيها',
  'منه',
  'منها',
  'اليه',
  'اليها',
  'رجل',
  'امراه',
  'بعض ازواج النبي',
  'بمعناه',
  'نحوه',
  'بمثله',
  'مثله',
  'بهذا الاسناد',
  'بهذا الحديث',
  'مثل حديثه',
  'نحو حديثه',
  'في الحديث',
  'ذلك',
  'هذا',
  'هذه',
  'واللفظ له',
  'واللفظ لفلان',
  'الاستطابه',
  'غيره'
]);

/**
 * Strictly rejects any ghost narrator token originating from verbs, pronouns, honorifics,
 * or transmission formulas (e.g. سأل / قال / حدثنا / أخبرنا / عن / أنه / رضي الله عنه).
 */
export function isGhostNarratorToken(raw: string): boolean {
  const norm = normalizeArabicIsnadToken(raw || '');
  if (!norm || norm.length < 2) return true;
  if (STOP_FRAGMENTS.has(norm)) return true;
  if (
    /^(?:سال|سالت|ساله|سالها|سيل|سيلت|يسال|تسال|قال|قالت|فقال|فقالت|يقول|تقول|حدثن|اخبرن|انبان|سمعت|سمع|بلغن|يحدث|تحدث|ذكر|ذكرت|رضي الله|صلي الله|عليه السلام|راو لم يسم)(?:\s|$)/u.test(
      norm
    )
  ) {
    return true;
  }
  return false;
}

const KINSHIP_TOKEN_TO_REL: Record<string, string> = {
  ابيه: '__KINSHIP__:father',
  ابيها: '__KINSHIP__:father',
  جده: '__KINSHIP__:grandfather',
  جدها: '__KINSHIP__:grandfather',
  امه: '__KINSHIP__:mother',
  امها: '__KINSHIP__:mother',
  عمه: '__KINSHIP__:uncle',
  عمها: '__KINSHIP__:uncle',
  عمته: '__KINSHIP__:aunt_paternal',
  خاله: '__KINSHIP__:maternal_uncle',
  خالته: '__KINSHIP__:aunt_maternal',
  اخيه: '__KINSHIP__:brother',
  اخيها: '__KINSHIP__:brother'
};

/**
 * Documented classical kinship resolution table (strictly backed by Taqrib al-Tahdhib & Tahdhib al-Tahdhib).
 * NEVER guesses — only resolves when the student-narrator -> relative link is explicitly established.
 */
const VERIFIED_NARRATOR_KINSHIP_MAP: Record<
  string,
  Partial<Record<string, { targetId: string; noteAr: string }>>
> = {
  'hisham-ibn-urwah': {
    father: {
      targetId: 'urwah-ibn-alzubayr',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى عروة بن الزبير (والد هشام بن عروة؛ تقريب التهذيب 7302 / 4561)'
    },
    uncle: {
      targetId: 'abdullah-ibn-alzubayr',
      noteAr: 'حُسمت إحالة «عن عمه» إلى عبد الله بن الزبير (عم هشام بن عروة؛ تقريب التهذيب)'
    }
  },
  'urwah-ibn-alzubayr': {
    father: {
      targetId: 'alzubayr-ibn-alawwam',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى الزبير بن العوام رضي الله عنه (تقريب التهذيب 4561)'
    },
    mother: {
      targetId: 'asma-bint-abi-bakr',
      noteAr: 'حُسمت إحالة «عن أمه» إلى أسماء بنت أبي بكر رضي الله عنهما (تهذيب التهذيب 7/180)'
    },
    aunt_maternal: {
      targetId: 'aishah-bint-abi-bakr',
      noteAr: 'حُسمت إحالة «عن خالته» إلى أم المؤمنين عائشة رضي الله عنها (تهذيب التهذيب 7/180)'
    },
    brother: {
      targetId: 'abdullah-ibn-alzubayr',
      noteAr: 'حُسمت إحالة «عن أخيه» إلى عبد الله بن الزبير رضي الله عنهما'
    }
  },
  'salim-ibn-abdullah': {
    father: {
      targetId: 'ibn-umar',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى عبد الله بن عمر رضي الله عنهما (تقريب التهذيب 2180)'
    }
  },
  'abu-burdah-ibn-abi-musa': {
    father: {
      targetId: 'abu-musa-alashari',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى أبي موسى الأشعري رضي الله عنه (تقريب التهذيب)'
    }
  },
  'amr-ibn-shuayb': {
    father: {
      targetId: 'shuayb-ibn-muhammad',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى شعيب بن محمد بن عبد الله بن عمرو (تقريب التهذيب)'
    },
    grandfather: {
      targetId: 'abdullah-ibn-amr',
      noteAr: 'حُسمت إحالة «عن جده» إلى عبد الله بن عمرو بن العاص رضي الله عنهما (تقريب التهذيب)'
    }
  },
  'shuayb-ibn-muhammad': {
    grandfather: {
      targetId: 'abdullah-ibn-amr',
      noteAr: 'حُسمت إحالة «عن جده» إلى عبد الله بن عمرو بن العاص رضي الله عنهما'
    }
  },
  'suhayl-ibn-abi-salih': {
    father: {
      targetId: 'abu-salih-alsamman',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى أبي صالح السمان ذكوان (تقريب التهذيب)'
    }
  },
  'ibrahim-ibn-sad': {
    father: {
      targetId: 'sad-ibn-ibrahim',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى سعد بن إبراهيم بن عبد الرحمن بن عوف (تقريب التهذيب)'
    }
  },
  'alqasim-ibn-muhammad': {
    aunt_paternal: {
      targetId: 'aishah-bint-abi-bakr',
      noteAr: 'حُسمت إحالة «عن عمته» إلى أم المؤمنين عائشة رضي الله عنها (تقريب التهذيب)'
    }
  },
  'abdullah-ibn-ahmad-ibn-hanbal': {
    father: {
      targetId: 'ahmad-ibn-hanbal',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى الإمام أحمد بن حنبل (تهذيب التهذيب)'
    }
  },
  'waqid-ibn-muhammad': {
    father: {
      targetId: 'muhammad-ibn-zayd-ibn-abdullah',
      noteAr: 'حُسمت إحالة «عن أبيه» إلى محمد بن زيد بن عبد الله بن عمر'
    }
  }
};

const KINSHIP_LABELS_AR: Record<string, string> = {
  father: 'عن أبيه',
  grandfather: 'عن جده',
  mother: 'عن أمه',
  uncle: 'عن عمه',
  aunt_paternal: 'عن عمته',
  maternal_uncle: 'عن خاله',
  aunt_maternal: 'عن خالته',
  brother: 'عن أخيه'
};

/**
 * Context-aware disambiguation for ambiguous single/short names ONLY when the documented
 * teacher-student pair in the actual chain proves the narrator's identity.
 * NEVER guesses when evidence is absent.
 */
function resolveAmbiguousNodeByContext(opts: {
  rawName: string;
  studentId?: string;
  teacherId?: string;
  bookId?: string;
}): {
  matchedId?: string;
  noteAr?: string;
  ambiguousCandidates?: string[];
  ambiguousNoteAr?: string;
} {
  const norm = normalizeArabicIsnadToken(opts.rawName);
  const { studentId, teacherId, bookId } = opts;

  if (norm === 'سفيان') {
    const uyaynahStudents = new Set([
      'alhumaydi',
      'ali-ibn-almadini',
      'said-ibn-mansur',
      'qutaybah-ibn-said',
      'musaddad-ibn-musarhad',
      'amr-ibn-ali-alfalas',
      'ishaq-ibn-rahawayh',
      'ibn-abi-umar-aladani',
      'muhammad-ibn-alsabbah',
      'ahmad-ibn-hanbal'
    ]);
    const uyaynahTeachers = new Set([
      'yahya-ibn-said-alansari',
      'amr-ibn-dinar',
      'ibn-shihab-alzuhri',
      'abu-alzinad',
      'muhammad-ibn-almunkadir',
      'hisham-ibn-urwah',
      'ayyub-alsakhtiyani'
    ]);
    const thawriStudents = new Set([
      'waki-ibn-aljarrah',
      'yahya-ibn-said-alqattan',
      'abd-alrahman-ibn-mahdi',
      'abu-nuaim-alfadl-ibn-dukayn',
      'qabisah-ibn-uqbah',
      'abd-alrazzaq-alsanani',
      'muhammad-ibn-yusuf-alfiryabi',
      'abdullah-ibn-al-mubarak'
    ]);
    const thawriTeachers = new Set([
      'mansur-ibn-almutamir',
      'alamash',
      'abu-ishaq-alsabii',
      'ismail-ibn-abi-khalid',
      'mughirah-ibn-miqsam',
      'alhakam-ibn-utaybah'
    ]);

    if (studentId === 'alhumaydi') {
      return {
        matchedId: 'sufyan-ibn-uyaynah',
        noteAr:
          'حُسم «سفيان» إلى سفيان بن عيينة قطعاً بقرينة تلميذه الحميدي (أثبت أصحاب ابن عيينة ولم يروِ عن الثوري؛ تقريب التهذيب 2451 / 3328)'
      };
    }
    if (
      (studentId && uyaynahStudents.has(studentId) && (!teacherId || !thawriTeachers.has(teacherId))) ||
      (teacherId === 'yahya-ibn-said-alansari' && studentId !== 'waki-ibn-aljarrah') ||
      (teacherId === 'amr-ibn-dinar' && studentId && !thawriStudents.has(studentId))
    ) {
      return {
        matchedId: 'sufyan-ibn-uyaynah',
        noteAr: 'حُسم «سفيان» إلى سفيان بن عيينة بقرينة الطبقة والتلميذ/الشيخ في هذا السند (تقريب التهذيب 2451)'
      };
    }
    if (
      (studentId && thawriStudents.has(studentId) && (!teacherId || !uyaynahTeachers.has(teacherId))) ||
      (teacherId && thawriTeachers.has(teacherId) && (!studentId || !uyaynahStudents.has(studentId)))
    ) {
      return {
        matchedId: 'sufyan-althawri',
        noteAr: 'حُسم «سفيان» إلى سفيان الثوري بقرينة الطبقة والتلميذ/الشيخ في هذا السند (تقريب التهذيب 2445)'
      };
    }
    return {
      ambiguousCandidates: ['sufyan-ibn-uyaynah', 'sufyan-althawri'],
      ambiguousNoteAr: '«سفيان» غير محسوم في هذا الموضع (محتمل: سفيان بن عيينة أو سفيان الثوري؛ لم تقم قرينة قاطعة)'
    };
  }

  if (norm === 'عبد الله بن يوسف' || norm === 'عبدالله بن يوسف') {
    if (
      teacherId === 'malik-ibn-anas' ||
      teacherId === 'al-layth-ibn-sad' ||
      bookId === 'bukhari'
    ) {
      return {
        matchedId: 'abdullah-ibn-yusuf-altanisi',
        noteAr: 'عبد الله بن يوسف التنيسي — شيخ البخاري وأثبت الناس في الموطأ (تقريب التهذيب 3706)'
      };
    }
  }

  if (norm === 'ابراهيم') {
    const nakhaeeStudents = new Set([
      'mansur-ibn-almutamir',
      'alamash',
      'alhakam-ibn-utaybah',
      'mughirah-ibn-miqsam',
      'hammad-ibn-abi-sulayman',
      'ismail-ibn-abi-khalid'
    ]);
    const nakhaeeTeachers = new Set([
      'alqamah-ibn-qays',
      'al-aswad-ibn-yazid',
      'masruq-ibn-alajda',
      'ubaydah-alsalmani'
    ]);
    if (
      (studentId && nakhaeeStudents.has(studentId)) ||
      (teacherId && nakhaeeTeachers.has(teacherId))
    ) {
      return {
        matchedId: 'ibrahim-alnakhaee',
        noteAr: 'حُسم «إبراهيم» إلى إبراهيم النخعي بقرينة أصحابه وشيوخه الكوفيين (تقريب التهذيب)'
      };
    }
  }

  if (norm === 'الحسن') {
    const basriStudents = new Set([
      'yunus-ibn-ubayd',
      'qatadah-ibn-diamah',
      'humayd-altawil',
      'hisham-ibn-hassan',
      'mamar-ibn-rashid',
      'ayyub-alsakhtiyani',
      'dawud-ibn-abi-hind'
    ]);
    if (studentId && basriStudents.has(studentId)) {
      return {
        matchedId: 'alhasan-albasri',
        noteAr: 'حُسم «الحسن» إلى الحسن البصري بقرينة تلاميذه البصريين (تقريب التهذيب)'
      };
    }
  }

  if (norm === 'نافع' && teacherId === 'ibn-umar') {
    return {
      matchedId: 'nafi-mawla-ibn-umar',
      noteAr: 'حُسم «نافع» إلى نافع مولى ابن عمر بقرينة روايته عن ابن عمر (تقريب التهذيب)'
    };
  }

  if (norm === 'عكرمه' && teacherId === 'ibn-abbas') {
    return {
      matchedId: 'ikrimah-mawla-ibn-abbas',
      noteAr: 'حُسم «عكرمة» إلى عكرمة مولى ابن عباس بقرينة روايته عن ابن عباس (تقريب التهذيب)'
    };
  }

  if (
    norm === 'عطاء' &&
    studentId &&
    ['ibn-jurayj', 'amr-ibn-dinar', 'mamar-ibn-rashid', 'sufyan-ibn-uyaynah'].includes(studentId)
  ) {
    return {
      matchedId: 'ata-ibn-abi-rabah',
      noteAr: 'حُسم «عطاء» إلى عطاء بن أبي رباح المكي بقرينة أصحابه المكيين (تقريب التهذيب)'
    };
  }

  if (
    norm === 'ايوب' &&
    studentId &&
    [
      'hammad-ibn-zayd',
      'mamar-ibn-rashid',
      'sufyan-ibn-uyaynah',
      'sufyan-althawri',
      'shubah-ibn-alhajjaj',
      'malik-ibn-anas'
    ].includes(studentId)
  ) {
    return {
      matchedId: 'ayyub-alsakhtiyani',
      noteAr: 'حُسم «أيوب» إلى أيوب السختياني بقرينة أصحابه (تقريب التهذيب)'
    };
  }

  if (
    norm === 'قيس' &&
    (studentId === 'ismail-ibn-abi-khalid' ||
      teacherId === 'abu-bakr-alsiddiq' ||
      teacherId === 'jarir-ibn-abdullah')
  ) {
    return {
      matchedId: 'qays-ibn-abi-hazim',
      noteAr: 'حُسم «قيس» إلى قيس بن أبي حازم البجلي بقرينة إسماعيل بن أبي خالد (تقريب التهذيب 5569)'
    };
  }

  if (
    norm === 'ثابت' &&
    (teacherId === 'anas-ibn-malik' ||
      (studentId &&
        ['hammad-ibn-salamah', 'shubah-ibn-alhajjaj', 'mamar-ibn-rashid'].includes(studentId)))
  ) {
    return {
      matchedId: 'thabit-albunani',
      noteAr: 'حُسم «ثابت» إلى ثابت البناني بقرينة ملازمته لأنس بن مالك (تقريب التهذيب 822)'
    };
  }

  if (norm === 'حماد') {
    if (
      studentId &&
      ['musa-ibn-ismail-altabudhaki', 'affan-ibn-muslim', 'yazid-ibn-harun'].includes(studentId) &&
      teacherId &&
      ['thabit-albunani', 'humayd-altawil', 'hisham-ibn-urwah', 'suhayl-ibn-abi-salih'].includes(teacherId)
    ) {
      return {
        matchedId: 'hammad-ibn-salamah',
        noteAr: 'حُسم «حماد» إلى حماد بن سلمة بقرينة شيخه وتلميذه (تقريب التهذيب)'
      };
    }
    if (
      studentId &&
      ['sulayman-ibn-harb', 'musaddad-ibn-musarhad', 'qutaybah-ibn-said'].includes(studentId) &&
      teacherId &&
      ['ayyub-alsakhtiyani', 'amr-ibn-dinar', 'thabit-albunani'].includes(teacherId)
    ) {
      return {
        matchedId: 'hammad-ibn-zayd',
        noteAr: 'حُسم «حماد» إلى حماد بن زيد بقرينة شيخه وتلميذه (تقريب التهذيب)'
      };
    }
    return {
      ambiguousCandidates: ['hammad-ibn-zayd', 'hammad-ibn-salamah'],
      ambiguousNoteAr: '«حماد» غير محسوم في هذا الموضع (محتمل: حماد بن زيد أو حماد بن سلمة)'
    };
  }

  return {};
}

const TRANSMISSION_SPLIT_RE =
  /(?:^|\s)(?:وحدثنا|وحدثني|وحدثتني|وحدثتنا|وحدثه|وحدثها|وأخبرنا|وأخبرني|وأخبرتني|وأخبرتنا|واخبرنا|واخبرني|واخبرتني|واخبرتنا|وأنبأنا|وأنبأني|وانبانا|وانباني|وثنا|ونا|وأنا|حدثنا|حدثني|حدثتنا|حدثتني|حدثه|حدثها|أخبرنا|أخبرني|أخبرتنا|أخبرتني|أخبره|أخبرها|اخبرنا|اخبرني|اخبرتنا|اخبرتني|اخبره|اخبرها|أنبأنا|أنبأني|أنبأتني|أنبأتنا|انبانا|انباني|انباتني|انباتنا|ثنا|نا|أنا|انا|أبنا|سمعتها|سمعته|سمعت|سمع|عنها|عنه|عن)(?=\s|$)/gu;

function cleanSingleNarratorToken(raw: string): string {
  // Trim trailing Matn/speech spillover & location/sermon parentheticals
  let s = raw
    .replace(/[\u200E\u200F\u202A-\u202E\u061C\uFEFF]/g, ' ')
    // Normalize classical clarifications like "محمد - يعني ابن عمرو -" -> "محمد بن عمرو"
    .replace(/\s*[-–—]?\s*يعني\s+(?:ابن|بن)\s+/gu, ' بن ')
    .replace(/\s*[-–—]?\s*يعني\s+/gu, ' ')
    .replace(/\s*[-–—]+\s*/g, ' ')
    .replace(/رض[يى]\s+الله\s+عنهم[ا]?|رض[يى]\s+الله\s+عنه[ا]?|رض[يى]\s+الله/gu, ' ')
    .replace(
      /(?:،|\s)+(?:قالت|قال|فقالت|فقال|تقول|يقول|أن النبي|ان النبي|أن رسول الله|ان رسول الله|أنه|انه|أنها|انها|وهو يخطب|على المنبر|علي المنبر|يخطب الناس|كان رسول الله|كانت|كان|أتيت|اتيت|دخل|خرج|سأل|سألت|سأله|سئل|أمر|نهى|شهدت|رأيت|رايت|بمعناه|بمثله|مثله|نحوه|واللفظ|بهذا الإسناد|بهذا الاسناد)(?=\s|،|:|$).*$/u,
      ''
    )
    .replace(/\s+(?:ببغداد|بمكة|بمكه|بالمدينة|بالمدينه|بالكوفة|بالكوفه|بالبصرة|بالبصره|بنيسابور|بدمشق|بمصر)(?=\s*$)/u, '')
    .replace(/[،,:؛."«»()\[\]{}?!*]/g, ' ')
    .replace(
      /(?:^|\s)(?:أن|ان|أنه|انه|أنها|انها|رسول الله|النبي|قال|قالت|فقال|فقالت|يقول|تقول|كلاهما|جميعا|واللفظ له|نحوه|بمثله|مثله|بمعناه|قالا|يعني|استدلالا|بما)(?=\s|$)/gu,
      ' '
    )
    .replace(/^(?:و|ف)\s+/u, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip any leading transmission verb if still present
  s = s
    .replace(
      /^(?:وحدثنا|وحدثني|وأخبرنا|وأخبرني|حدثنا|حدثني|حدثتني|أخبرنا|أخبرني|أخبرتني|اخبرنا|اخبرني|أنبأنا|أنبأني|انبانا|ثنا|نا|أنا|انا|أبنا|سمعت|سمع|عنها|عنه|عن)\s+/u,
      ''
    )
    .trim();

  return s;
}

/**
 * Splits a single node text if it contains two conjoined narrators ("سعيد بن منصور وقتيبة بن سعيد"
 * or "عثمان وأبو بكر ابنا أبي شيبة" or "أبي رزين وأبي صالح") into clean individual narrator names.
 */
function splitConjoinedNarratorPair(cleanName: string): string[] {
  // Handle classical "X و Y ابنا Z" (e.g. "عثمان وأبو بكر ابنا أبي شيبة")
  const dualSonsMatch = cleanName.match(/^(.+?)\s+و(.+?)\s+ابنا\s+(.+)$/u);
  if (dualSonsMatch) {
    const first = `${dualSonsMatch[1].trim()} بن ${dualSonsMatch[3].trim()}`;
    const second = `${dualSonsMatch[2].trim()} بن ${dualSonsMatch[3].trim()}`;
    return [first, second].map(cleanSingleNarratorToken).filter((x) => x.length >= 3);
  }

  // Only split on " و<KnownNarratorStarter>" when the fragment isn't a single known canonical name
  const parts = cleanName
    .split(CONJOINED_SPLIT_RE)
    .map(cleanSingleNarratorToken)
    .filter((p) => {
      if (p.length < 3 || p.length > 44) return false;
      const norm = normalizeArabicIsnadToken(p);
      return norm.length >= 3 && !STOP_FRAGMENTS.has(norm) && !isGhostNarratorToken(p) && norm.split(' ').length <= 6;
    });

  if (parts.length > 1) {
    return parts.slice(0, 3);
  }
  return [cleanName];
}

/**
 * Extracts narrator slots from a single route segment (supports masculine AND feminine Arabic verbs
 * across all classical diacritic forms, punctuation without spaces like «،عن», conjoined dual shaykhs,
 * matn story cutoff after Sahabi, and preserved kinship markers like «عن أبيه»).
 */
interface ExtractedSingleChain {
  slotsBottomUp: string[][]; // Each slot is 1..3 alternative narrators or __KINSHIP__:* marker
  explicitSahabiNormSet: Set<string>;
}

function parseSegmentNarrators(segment: string): ExtractedSingleChain {
  const explicitSahabiNormSet = new Set<string>();
  const plain = stripTashkilPreserveLetters(segment);

  const ridaRegex =
    /(?:عن|سمعت|أخبرتني|حدثتني|اخبرتني|حدثتنا|اخبرتنا)\s+([^\s،,:]+(?:\s+[^\s،,:]+){0,4})\s+رض[يى]\s+الله\s+عن/gu;
  let rMatch: RegExpExecArray | null;
  while ((rMatch = ridaRegex.exec(plain)) !== null) {
    if (rMatch[1]) {
      explicitSahabiNormSet.add(normalizeArabicIsnadToken(rMatch[1]));
    }
  }

  const wifeRegex =
    /([^\s،,:]+(?:\s+[^\s،,:]+){0,2})\s+(?:زوج النبي|أم المؤمنين|ام المؤمنين)/gu;
  let wMatch: RegExpExecArray | null;
  while ((wMatch = wifeRegex.exec(plain)) !== null) {
    if (wMatch[1]) {
      explicitSahabiNormSet.add(normalizeArabicIsnadToken(wMatch[1]));
    }
  }

  // Pad punctuation with spaces FIRST so "عَنِ الأَعْمَشِ،عَنْ أَبِي صَالِحٍ" ALWAYS splits
  let spaced = plain
    .replace(/([،,:؛.()\[\]{}«»"])/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip leading non-isnad editorial prose before the first transmission verb
  const firstVerbMatch = spaced.match(
    /(?:^|\s)(?:وحدثنا|وحدثني|وأخبرنا|وأخبرني|وأنبأنا|حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|أنبأني|ثنا|نا|أنا|انا|عن|سمعت)\s/u
  );
  if (firstVerbMatch && typeof firstVerbMatch.index === 'number' && firstVerbMatch.index > 0 && firstVerbMatch.index < 60) {
    spaced = spaced.slice(firstVerbMatch.index).trim();
  }

  // CRITICAL MATN CUTOFF: Stop parsing once a Sahabi narrates a matn story ("رضي/رضى الله عنها أن [فلان] سأل رسول الله / قال / جاء / أتى / دخل / استفتى...")
  // Prevents Bukhari #2's "أن الحارث بن هشام رضي الله عنه سأل رسول الله" from leaking into the Isnad chain!
  const matnAfterSahabiRe =
    /(رض[يى]\s+الله\s+عن(?:ها|ه|هما|هم))\s+(?:أن|ان)\s+[^،.:]{2,55}\s+(?:سأل|سال|سألت|سالت|سئل|جاء|أتى|اتى|دخل|خرج|قال|قالت|كان|كانت|استفتى|تزوج|مات|شهد|أخبر رسول)/u;
  const matnCut = matnAfterSahabiRe.exec(spaced);
  if (matnCut && typeof matnCut.index === 'number') {
    spaced = spaced.slice(0, matnCut.index + matnCut[1].length).trim();
  }

  // Also cut off matn question fragments like '" سئل عن رجل' or 'وسأله رجل'
  const matnQuestionCut = spaced.search(/(?:وسأله|وساله|سئل\s+عن|سأل\s+رسول|سال\s+رسول|فقال\s+يا\s+رسول|قال\s+يا\s+رسول)/u);
  if (matnQuestionCut > 12) {
    spaced = spaced.slice(0, matnQuestionCut).trim();
  }

  const cleaned = spaced
    .replace(/صلى الله عليه وسلم|صلي الله عليه وسلم|عليه السلام|عليها السلام|ﷺ/gu, ' ')
    .replace(/رض[يى]\s+الله\s+عنهم|رض[يى]\s+الله\s+عنهما|رض[يى]\s+الله\s+عنها|رض[يى]\s+الله\s+عنه/gu, ' ')
    .replace(
      /(?:قالا|كلاهما|جميعا|قالت|قال|يقول|تقول)\s*[:،.]?\s*(?=(?:حدثنا|حدثني|حدثتني|حدثتنا|أخبرنا|أخبرني|أخبرتني|أخبرتنا|اخبرنا|اخبرني|اخبرتني|أنبأنا|أنبأني|انبانا|انباني|ثنا|نا|أنا|انا|عن|سمعت|سمع))/gu,
      ' | '
    )
    .replace(
      /(?:أنه سمع|انه سمع|أنها سمعت|انها سمعت|أنه أخبره|انه اخبره|أنها أخبرته|انها اخبرته|أنها قالت|انها قالت|أنه قال|انه قال|أنه\s+،\s*سمع|انه\s+،\s*سمع|وقال\s+|وقالت\s+|سمعتها|سمعت|سمع|سألت|سالت|قال\s*:|قالت\s*:|يقول\s*:|تقول\s*:)/gu,
      ' | '
    )
    // Classical sub-clause narrator bridge: "، أن محمد بن إبراهيم التيمي ، أخبره" (excluding "أن النبي" / "أن رسول الله")
    .replace(
      /(?:،|,|\s)\s*(?:أن|ان)\s+(?!(?:النبي|رسول|الله|لا|ما|من|في|على|علي)\b)/gu,
      ' | '
    )
    .replace(TRANSMISSION_SPLIT_RE, ' | ');

  const slotsBottomUp: string[][] = [];

  for (const rawPart of cleaned.split('|')) {
    const subParts = rawPart
      .replace(TRANSMISSION_SPLIT_RE, ' | ')
      .split('|');

    for (const sub of subParts) {
      const cleanPart = cleanSingleNarratorToken(sub);
      const norm = normalizeArabicIsnadToken(cleanPart);

      // Preserve kinship markers ("عن أبيه" -> "__KINSHIP__:father") for evidence-based resolution!
      if (KINSHIP_TOKEN_TO_REL[norm]) {
        slotsBottomUp.push([KINSHIP_TOKEN_TO_REL[norm]]);
        continue;
      }

      if (cleanPart.length < 3 || cleanPart.length > 64) continue;
      if (norm.length < 3 || STOP_FRAGMENTS.has(norm) || isGhostNarratorToken(cleanPart)) continue;
      if (norm.split(' ').length > 8) continue;

      // Split conjoined dual shaykhs ("A و B") into parallel narrator alternatives
      const splitAlts = splitConjoinedNarratorPair(cleanPart).filter((alt) => {
        const altNorm = normalizeArabicIsnadToken(alt);
        return (
          alt.length >= 3 &&
          alt.length <= 54 &&
          altNorm.length >= 3 &&
          !STOP_FRAGMENTS.has(altNorm) &&
          !isGhostNarratorToken(alt) &&
          altNorm.split(' ').length <= 7
        );
      });

      if (splitAlts.length > 0) {
        slotsBottomUp.push(splitAlts);
      }
    }
  }

  return { slotsBottomUp, explicitSahabiNormSet };
}

/**
 * Expands slots with parallel conjoined shaykhs (e.g. [ [A, B], [C], [D] ]) into separate clean routes
 * (Route 1: A -> C -> D, Route 2: B -> C -> D), capped safely at 4 branches per segment.
 */
function expandParallelSlots(slotsBottomUp: string[][], maxBranches = 4): string[][] {
  if (slotsBottomUp.length === 0) return [];
  let acc: string[][] = [[]];
  for (const slot of slotsBottomUp) {
    const next: string[][] = [];
    const alts = slot.slice(0, 3);
    for (const prefix of acc) {
      for (const alt of alts) {
        next.push([...prefix, alt]);
        if (next.length >= maxBranches) break;
      }
      if (next.length >= maxBranches) break;
    }
    acc = next;
  }
  return acc;
}

function slotMatchesName(slot: string[], targetNorm: string): boolean {
  if (!targetNorm || targetNorm.length < 4) return false;
  for (const candidate of slot) {
    const cNorm = normalizeArabicIsnadToken(candidate);
    if (!cNorm) continue;
    if (cNorm === targetNorm) return true;
    // Match when one includes the other as a multi-word prefix (e.g. "يحيي بن سعيد" vs "يحيي بن سعيد الانصاري")
    if (
      targetNorm.split(' ').length >= 2 &&
      cNorm.split(' ').length >= 2 &&
      (cNorm.startsWith(`${targetNorm} `) || targetNorm.startsWith(`${cNorm} `))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Splits classical Isnads containing explicit «ح» (تحويل الإسناد) markers AND conjoined dual-shaykh pairs
 * into individual verified routes, connecting tahwil branches at their shared pivot narrator (مدار الإسناد)
 * and NEVER flattening two tahwil paths into one linear chain with duplicated narrators.
 */
function splitClassicalIsnadRoutes(isnadText: string): Array<{
  rawSegment: string;
  namesTopDown: string[];
  explicitSahabiNormSet: Set<string>;
}> {
  const trimmed = stripTashkilPreserveLetters(isnadText);
  if (trimmed.length < 8) return [];

  // Normalize punctuation around classical tahwil letter «ح» so ". ح وأخبرنا", "، ح حدثنا", "ح، نا" ALL split reliably
  const normalizedTahwil = trimmed.replace(
    /(?:^|[\s،,.;:()\[\]-])ح(?:\s*[،,.;:-]\s*|\s+)(?=(?:و|أخبر|اخبر|حدث|أنبأ|انبا|نا|أنا|انا|ثنا|عن|سمع|قال))/gu,
    ' ||TAHWIL|| '
  );

  const tahwilSegments = normalizedTahwil
    .split(/(?:\|\|TAHWIL\|\||\s+ح\s+|\s+ح،\s+|،\s*ح\s+|^\s*ح\s+)/u)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);

  const parsedSegments = tahwilSegments.slice(0, 6).map((seg) => ({
    seg,
    parsed: parseSegmentNarrators(seg)
  }));

  const validSegments = parsedSegments.filter((p) => p.parsed.slotsBottomUp.length > 0);
  if (validSegments.length === 0) return [];

  const routes: Array<{
    rawSegment: string;
    namesTopDown: string[];
    explicitSahabiNormSet: Set<string>;
  }> = [];

  const lastSeg = validSegments[validSegments.length - 1];
  const hasExplicitSharedPivot =
    validSegments.length > 1 &&
    /(?:كلاهما|جميعا|قالا)/u.test(lastSeg.seg);

  let sharedUpperBottomUp: string[][] = [];
  if (hasExplicitSharedPivot && lastSeg.parsed.slotsBottomUp.length >= 3) {
    const pivotMatch = lastSeg.seg.match(/(?:كلاهما|جميعا|قالا)\s+(.+)$/u);
    if (pivotMatch && pivotMatch[1]) {
      sharedUpperBottomUp = parseSegmentNarrators(pivotMatch[1]).slotsBottomUp;
    }
  }

  for (let i = 0; i < validSegments.length; i++) {
    const item = validSegments[i];
    let slots = [...item.parsed.slotsBottomUp];
    const ridaSet = new Set(item.parsed.explicitSahabiNormSet);

    if (i < validSegments.length - 1 && slots.length > 0) {
      // Case 1: Explicit pivot narrator match (e.g. Bayhaqi 13859 where Path 1 ends at "يحيى بن سعيد"
      // and Path 2 continues from "يحيى بن سعيد" up to "عمر بن الخطاب")
      let mergedViaPivot = false;
      const endSlot = slots[slots.length - 1];
      const endNorms = endSlot.map(normalizeArabicIsnadToken).filter((n) => n.length >= 4);

      for (let j = i + 1; j < validSegments.length && !mergedViaPivot; j++) {
        const laterSlots = validSegments[j].parsed.slotsBottomUp;
        for (let k = 0; k < laterSlots.length; k++) {
          if (endNorms.some((en) => slotMatchesName(laterSlots[k], en))) {
            const upperTail = laterSlots.slice(k + 1);
            if (upperTail.length > 0) {
              const existingNorms = new Set(slots.flat().map(normalizeArabicIsnadToken));
              for (const upperSlot of upperTail) {
                const filteredUpper = upperSlot.filter(
                  (u) => !existingNorms.has(normalizeArabicIsnadToken(u))
                );
                if (filteredUpper.length > 0) {
                  slots.push(filteredUpper);
                }
              }
              validSegments[j].parsed.explicitSahabiNormSet.forEach((v) => ridaSet.add(v));
              mergedViaPivot = true;
            }
            break;
          }
        }
      }

      // Case 2: Explicit "قالا / كلاهما / جميعا" shared upper chain (e.g. Ibn Majah 3965)
      if (!mergedViaPivot && sharedUpperBottomUp.length >= 1 && slots.length <= 8) {
        const existingNorms = new Set(slots.flat().map(normalizeArabicIsnadToken));
        for (const upperSlot of sharedUpperBottomUp) {
          const filteredUpper = upperSlot.filter(
            (u) => !existingNorms.has(normalizeArabicIsnadToken(u))
          );
          if (filteredUpper.length > 0) {
            slots.push(filteredUpper);
          }
        }
        lastSeg.parsed.explicitSahabiNormSet.forEach((v) => ridaSet.add(v));
      }
    }

    const expandedChains = expandParallelSlots(slots, 4);
    for (const bottomUp of expandedChains) {
      const topDown: string[] = [];
      for (const name of [...bottomUp].reverse()) {
        const norm = normalizeArabicIsnadToken(name);
        if (
          topDown.length === 0 ||
          normalizeArabicIsnadToken(topDown[topDown.length - 1]) !== norm
        ) {
          topDown.push(name);
        }
      }

      if (topDown.length > 0) {
        routes.push({
          rawSegment: item.seg,
          namesTopDown: topDown.slice(0, 18),
          explicitSahabiNormSet: ridaSet
        });
      }
    }
  }

  return routes.slice(0, 8);
}

/**
 * Extracts a structured, verified, deduplicated Isnad + Documented Grading record for ANY Hadith
 * without inventing narrators, skipping chains, or fabricating grades.
 */
export function extractHadithIsnadRecord(
  hadith: EngineParsedHadithInput,
  collectorShortName: string,
  externalGrades?: Array<{ name?: string; grade?: string }>
): IndexedHadithIsnadRecord {
  const sourceIsnad = resolveBestIsnadSourceText(hadith);
  const rawRoutes = splitClassicalIsnadRoutes(sourceIsnad);

  const routes: IndexedIsnadRoute[] = [];
  const seenRouteHashes = new Set<string>();
  const matchedNarratorSet = new Set<string>();
  const femaleNarratorSet = new Set<string>();
  let detectedCompanionName: string | undefined;
  let detectedCompanionId: string | undefined;

  for (const r of rawRoutes) {
    const nodes: IndexedIsnadNode[] = [
      {
        name: 'النبي محمد ﷺ',
        roleKind: 'prophet',
        subtitle: 'مصدر الوحي ﷺ',
        matchedNarratorId: 'prophet-muhammad',
        tabaqah: 'prophet'
      }
    ];

    r.namesTopDown.forEach((rawName, idx) => {
      const norm = normalizeArabicIsnadToken(rawName);
      const hasRida = r.explicitSahabiNormSet.has(norm);
      const matched = matchCanonicalNarratorStrict(rawName, {
        isTopLayer: idx === 0,
        hasRidaMarker: hasRida,
        layerIndex: idx
      });

      const detectedFormula = detectNarratorTransmissionFromRawIsnad(
        r.rawSegment,
        matched
          ? [rawName, matched.shortName, ...(EXTRA_CANONICAL_ALIASES[matched.id] || []).slice(0, 4)]
          : [rawName]
      );
      const transmissionLabel =
        detectedFormula.kind !== 'unspecified' ? detectedFormula.label : undefined;
      const auditionKind =
        detectedFormula.kind !== 'unspecified' ? detectedFormula.kind : undefined;

      if (matched) {
        matchedNarratorSet.add(matched.id);
        if (matched.gender === 'female') {
          femaleNarratorSet.add(matched.id);
        }
        if (matched.tabaqah === 'sahabi' && !detectedCompanionName) {
          detectedCompanionName = matched.shortName;
          detectedCompanionId = matched.id;
        }
        nodes.push({
          name: matched.shortName,
          roleKind: matched.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
          subtitle: matched.tabaqahLabel,
          matchedNarratorId: matched.id,
          gender: matched.gender || 'male',
          tabaqah: matched.tabaqah,
          ...(transmissionLabel ? { transmissionLabel } : {}),
          ...(auditionKind ? { auditionKind } : {})
        });
      } else if (hasRida) {
        if (!detectedCompanionName) {
          detectedCompanionName = rawName;
        }
        nodes.push({
          name: rawName,
          roleKind: 'sahabi',
          subtitle: 'الصحابي راوي الحديث',
          tabaqah: 'sahabi',
          ...(transmissionLabel ? { transmissionLabel } : {}),
          ...(auditionKind ? { auditionKind } : {})
        });
      } else {
        if (idx === 0 && !detectedCompanionName && rawName.length <= 42) {
          detectedCompanionName = rawName;
        }
        nodes.push({
          name: rawName,
          roleKind: 'narrator',
          subtitle: 'راوٍ في السند',
          ...(transmissionLabel ? { transmissionLabel } : {}),
          ...(auditionKind ? { auditionKind } : {})
        });
      }
    });

    nodes.push({
      name: collectorShortName,
      roleKind: 'collector',
      subtitle: `${hadith.bookTitleAr} · حديث ${hadith.idInBook}`,
      tabaqah: 'musannif'
    });

    const seqSignature = nodes
      .map((n) => n.matchedNarratorId || normalizeArabicIsnadToken(n.name))
      .join('>');
    const routeHash = crypto.createHash('sha1').update(seqSignature).digest('hex').slice(0, 12);

    if (!seenRouteHashes.has(routeHash)) {
      seenRouteHashes.add(routeHash);
      routes.push({
        routeHash,
        label: `الطريق ${routes.length + 1}`,
        rawSegment: r.rawSegment,
        nodes
      });
    }
  }

  const status = evaluateIsnadCompleteness(routes);

  const grading = computeDocumentedHadithGrading({
    bookId: hadith.bookId,
    bookTitleAr: hadith.bookTitleAr,
    idInBook: hadith.idInBook,
    fullText: hadith.fullText,
    isnadStatus: status,
    externalGrades
  });

  // Per-narration Tadlis study across ALL mudallis narrators — NEVER modifies primaryGrade!
  const tadlisFindings = analyzePerNarrationTadlis({
    bookId: hadith.bookId,
    routes,
    narrators: getEnrichedNarratorsMap(),
    rawIsnadFallback: sourceIsnad
  });

  const femaleNarratorIds = Array.from(femaleNarratorSet);
  const matchedNarratorIds = Array.from(matchedNarratorSet);

  return {
    bookId: hadith.bookId,
    idInBook: hadith.idInBook,
    chapterId: hadith.chapterId,
    chapterTitleAr: hadith.chapterTitleAr,
    status,
    routesCount: routes.length,
    routes,
    matchedNarratorIds,
    femaleNarratorIds,
    hasFemaleNarrator: femaleNarratorIds.length > 0,
    excerpt: (hadith.matnText || hadith.fullText || '').slice(0, 220),
    unavailableMessage: status === 'insufficient' ? ISNAD_UNAVAILABLE_MESSAGE : undefined,
    primaryGrade: grading.primaryGrade,
    primaryGradeLabelAr: grading.primaryGradeLabelAr,
    attributes: grading.attributes,
    scholarRulings: grading.scholarRulings,
    gradeReasonAr: grading.gradeReasonAr,
    companionNameAr: detectedCompanionName,
    companionId: detectedCompanionId,
    hasDisagreement: grading.hasDisagreement,
    ...(tadlisFindings.length > 0 ? { tadlisFindings } : {})
  };
}

interface CompactEncyclopediaIndexEntry {
  b: string; // bookId
  bt: string; // bookTitleAr
  n: number; // idInBook
  c: number; // chapterId
  ct: string; // chapterTitleAr
  g: PrimaryHadithGrade; // primaryGrade
  gl: string; // primaryGradeLabelAr
  a: HadithAttributeTag[]; // attributes
  d?: 1; // hasDisagreement
  cm?: string; // companionNameAr
  ci?: string; // companionId
  st: IsnadVerificationStatus; // isnad status
  rc: number; // routesCount
  mn: string[]; // matchedNarratorIds
  f?: 1; // hasFemaleNarrator
  ex: string; // excerpt (up to 420 chars)
  ss?: string; // scholarSummary
  ak?: HadithAttributionKind; // attributionKind
  ns: string; // comprehensive normalized search blob (book + number + chapter + grade + companion + ALL Isnad narrators + matn)
}

let encyclopediaIndexCache: CompactEncyclopediaIndexEntry[] | null = null;
let narratorIndexCache: NarratorIndexMap | null = null;
const persistedBookCache = new Map<string, { data: PersistedBookIsnadFile; lastUsedAt: number }>();
const MAX_PERSISTED_BOOK_CACHE = 6;

const FALLBACK_BOOK_TITLES: Record<string, string> = {
  bukhari: 'صحيح البخاري',
  muslim: 'صحيح مسلم',
  'abu-dawud': 'سنن أبي داود',
  tirmidhi: 'جامع الترمذي',
  nasai: 'سنن النسائي (المجتبى)',
  'ibn-majah': 'سنن ابن ماجه',
  malik: 'موطأ الإمام مالك',
  ahmad: 'مسند الإمام أحمد',
  darimi: 'سنن الدارمي',
  'aladab-almufrad': 'الأدب المفرد',
  shamail: 'الشمائل المحمدية',
  bulugh: 'بلوغ المرام من أدلة الأحكام',
  riyad: 'رياض الصالحين',
  nawawi40: 'الأربعون النووية',
  qudsi40: 'الأربعون القدسية',
  'ibn-khuzaymah': 'صحيح ابن خزيمة',
  'ibn-hibban': 'صحيح ابن حبان',
  hakim: 'المستدرك على الصحيحين',
  daraqutni: 'سنن الدارقطني',
  'abu-yala': 'مسند أبي يعلى الموصلي',
  bazzar: 'مسند البزار (البحر الزخار)',
  'abd-al-razzaq': 'مصنف عبد الرزاق',
  bayhaqi: 'السنن الكبرى للبيهقي',
  tabarani: 'المعجم الكبير للطبراني',
  'ibn-abi-shaybah': 'مصنف ابن أبي شيبة'
};

const COMPACT_GRADE_KEYWORDS: Record<PrimaryHadithGrade, string> = {
  sahih: 'صحيح حديث صحيح',
  hasan: 'حسن حديث حسن',
  daif: 'ضعيف حديث ضعيف',
  'daif-jiddan': 'ضعيف جدا حديث ضعيف جدا',
  mawdu: 'موضوع مكذوب حديث موضوع',
  unverified: 'لم يتحدد حكمه بعد'
};

const COMPACT_ATTR_KEYWORDS: Record<HadithAttributeTag, string> = {
  munkar: 'منكر',
  shadh: 'شاذ',
  malul: 'معلول معلل علل',
  disputed: 'مختلف فيه',
  mursal: 'مرسل',
  mauquf: 'موقوف',
  maqtu: 'مقطوع',
  muallaq: 'معلق',
  mutawatir: 'متواتر',
  'agreed-upon': 'متفق عليه'
};

const COMPACT_BOOK_ALIASES: Record<string, string> = {
  bukhari: 'البخاري صحيح البخاري',
  muslim: 'مسلم صحيح مسلم',
  'abu-dawud': 'ابو داود ابي داود سنن ابي داود',
  tirmidhi: 'الترمذي جامع الترمذي سنن الترمذي',
  nasai: 'النسائي سنن النسائي المجتبى',
  'ibn-majah': 'ابن ماجه سنن ابن ماجه',
  malik: 'مالك الموطا موطا مالك',
  ahmad: 'احمد مسند احمد',
  darimi: 'الدارمي سنن الدارمي',
  'aladab-almufrad': 'الادب المفرد البخاري',
  shamail: 'الشمائل الشمائل المحمديه الترمذي',
  bulugh: 'بلوغ المرام ابن حجر',
  riyad: 'رياض الصالحين النووي',
  nawawi40: 'الاربعون النوويه النووي',
  qudsi40: 'الاربعون القدسيه الحديث القدسي',
  'ibn-khuzaymah': 'ابن خزيمه صحيح ابن خزيمه',
  'ibn-hibban': 'ابن حبان صحيح ابن حبان الاحسان',
  hakim: 'الحاكم المستدرك المستدرك على الصحيحين',
  daraqutni: 'الدارقطني سنن الدارقطني',
  'abu-yala': 'ابو يعلي ابي يعلي مسند ابي يعلي الموصلي',
  bazzar: 'البزار مسند البزار البحر الزخار',
  'abd-al-razzaq': 'عبد الرزاق مصنف عبد الرزاق الصنعاني',
  bayhaqi: 'البيهقي السنن الكبري للبيهقي',
  tabarani: 'الطبراني المعجم الكبير للطبراني',
  'ibn-abi-shaybah': 'ابن ابي شيبه مصنف ابن ابي شيبه'
};

const BOOK_LOAD_ORDER = [
  'bukhari',
  'muslim',
  'abu-dawud',
  'tirmidhi',
  'nasai',
  'ibn-majah',
  'malik',
  'ahmad',
  'darimi',
  'aladab-almufrad',
  'riyad',
  'bulugh',
  'qudsi40',
  'shamail',
  'nawawi40',
  'ibn-khuzaymah',
  'ibn-hibban',
  'hakim',
  'daraqutni',
  'abu-yala',
  'bazzar',
  'abd-al-razzaq',
  'bayhaqi',
  'tabarani',
  'ibn-abi-shaybah'
];

function buildCompactEntriesFromPersistedBooks(): CompactEncyclopediaIndexEntry[] {
  const startMs = Date.now(); let detailRecordCount = 0;
  const entries: CompactEncyclopediaIndexEntry[] = [];
  if (!fs.existsSync(ISNAD_DATA_DIR)) return entries;

  const diskBookIds = Array.from(
    new Set(
      fs
        .readdirSync(ISNAD_DATA_DIR)
        .filter((f) => f.startsWith('book-') && (f.endsWith('.json') || f.endsWith('.json.gz')))
        .map((f) => (f.endsWith('.json.gz') ? f.slice(5, -8) : f.slice(5, -5)))
    )
  );

  const orderedBookIds = Array.from(
    new Set([
      ...BOOK_LOAD_ORDER.filter((id) => diskBookIds.includes(id)),
      ...diskBookIds
    ])
  );

  for (const bookId of orderedBookIds) {
    const persisted = readJsonSafe<PersistedBookIsnadFile>(getBookFilename(bookId));
    if (!persisted || !persisted.recordsByIdInBook) continue;
    const isSahihain = bookId === 'bukhari' || bookId === 'muslim';
    const bookTitleAr = persisted.bookTitleAr || FALLBACK_BOOK_TITLES[bookId] || bookId;
    const bookAlias = COMPACT_BOOK_ALIASES[bookId] || '';

    detailRecordCount += Object.keys(persisted.recordsByIdInBook).length; const sortedRecs = Object.values(persisted.recordsByIdInBook).sort(
      (a, b) => a.idInBook - b.idInBook
    );
    for (const rec of sortedRecs) {
      const pGrade: PrimaryHadithGrade =
        rec.primaryGrade || (isSahihain ? 'sahih' : 'unverified');
      const pLabel =
        rec.primaryGradeLabelAr ||
        (isSahihain ? `صحيح (${bookTitleAr})` : 'لم يتحدد حكمه بعد');
      const recAttrs: HadithAttributeTag[] = Array.isArray(rec.attributes) ? rec.attributes : [];

      const scholarSummary =
        rec.scholarRulings && rec.scholarRulings.length > 0
          ? rec.scholarRulings
              .slice(0, 2)
              .map((r, i) => `${r.scholar}: ${r.rulingAr.length > 48 ? `${r.rulingAr.slice(0, 48).trimEnd()}…` : r.rulingAr}${i === 1 && rec.scholarRulings && rec.scholarRulings.length > 2 ? ` · +${rec.scholarRulings.length - 2}` : ''}`)
              .join(' · ')
          : undefined;

      const narratorNames: string[] = [];
      const seenNames = new Set<string>();
      for (const nid of rec.matchedNarratorIds || []) {
        const nr = INITIAL_NARRATORS[nid];
        if (nr && !seenNames.has(nr.shortName)) {
          seenNames.add(nr.shortName);
          narratorNames.push(nr.shortName);
        }
      }
      if (rec.companionNameAr && !seenNames.has(rec.companionNameAr)) {
        narratorNames.push(rec.companionNameAr);
      }

      const attrWords = recAttrs.map((a) => COMPACT_ATTR_KEYWORDS[a] || a).join(' ');
      entries.push({
        b: rec.bookId || bookId,
        bt: bookTitleAr,
        n: rec.idInBook,
        c: rec.chapterId,
        ct: rec.chapterTitleAr || '',
        g: pGrade,
        gl: pLabel,
        a: recAttrs,
        ...(rec.hasDisagreement ? { d: 1 } : {}),
        ...(rec.companionNameAr ? { cm: rec.companionNameAr } : {}),
        ...(rec.companionId ? { ci: rec.companionId } : {}),
        st: rec.status,
        rc: rec.routesCount,
        mn: rec.matchedNarratorIds || [],
        ...(rec.hasFemaleNarrator ? { f: 1 } : {}),
        ex: rec.excerpt || '',
        ...(scholarSummary ? { ss: scholarSummary } : {}),
        ns: normalizeArabicIsnadToken(
          `${bookTitleAr} ${bookAlias} ${rec.idInBook} ${COMPACT_GRADE_KEYWORDS[pGrade] || ''} ${pLabel} ${attrWords} ${rec.chapterTitleAr || ''} ${rec.companionNameAr || ''} ${narratorNames.join(' ')} ${rec.excerpt || ''}`
        )
      });
    }
  }

  console.log(
    `[HadithIndex] index/detail counts ${entries.length}/${detailRecordCount} equal=${entries.length === detailRecordCount} Built in-memory encyclopedia search index (${entries.length} hadiths across ${orderedBookIds.length} books) in ${Date.now() - startMs}ms`
  );
  return entries;
}

function buildNormalizedSearchForEntry(e: {
  b: string;
  bt: string;
  n: number;
  ct: string;
  g: PrimaryHadithGrade;
  gl: string;
  a: HadithAttributeTag[];
  cm?: string;
  mn: string[];
  ex: string;
}): string {
  const bookAlias = COMPACT_BOOK_ALIASES[e.b] || '';
  const attrWords = e.a.map((a) => COMPACT_ATTR_KEYWORDS[a] || a).join(' ');
  const narratorNames: string[] = [];
  const seenNames = new Set<string>();
  const allNarrators = getEnrichedNarratorsMap();
  for (const nid of e.mn) {
    const nr = allNarrators[nid];
    if (nr && !seenNames.has(nr.shortName)) {
      seenNames.add(nr.shortName);
      narratorNames.push(nr.shortName);
    }
  }
  if (e.cm && !seenNames.has(e.cm)) {
    narratorNames.push(e.cm);
  }
  return normalizeArabicIsnadToken(
    `${e.bt} ${bookAlias} ${e.n} ${COMPACT_GRADE_KEYWORDS[e.g] || ''} ${e.gl} ${attrWords} ${e.ct} ${e.cm || ''} ${narratorNames.join(' ')} ${e.ex}`
  );
}

function serializeCompactIndexForDisk(entries: CompactEncyclopediaIndexEntry[]): unknown[] {
  return entries.map((e) => {
    const isSahihain = e.b === 'bukhari' || e.b === 'muslim';
    const defaultTitle = FALLBACK_BOOK_TITLES[e.b] || e.b;
    const defaultGradeLabel = isSahihain ? `صحيح (${defaultTitle})` : 'لم يتحدد حكمه بعد';
    const out: Record<string, unknown> = {
      b: e.b,
      n: e.n,
      c: e.c,
      g: e.g,
      st: e.st,
      rc: e.rc,
      ex: e.ex
    };
    if (e.bt && e.bt !== defaultTitle) out.bt = e.bt;
    if (e.ct) out.ct = e.ct;
    if (e.gl && e.gl !== defaultGradeLabel) out.gl = e.gl;
    if (e.a && e.a.length > 0) out.a = e.a;
    if (e.d) out.d = 1;
    if (e.cm) out.cm = e.cm;
    if (e.ci) out.ci = e.ci;
    if (e.mn && e.mn.length > 0) out.mn = e.mn;
    if (e.f) out.f = 1;
    if (e.ss) out.ss = e.ss;
    return out;
  });
}

function getEntryNormalizedSearch(e: CompactEncyclopediaIndexEntry): string {
  if (e.ns && e.ns.length > 0) return e.ns;
  e.ns = buildNormalizedSearchForEntry(e);
  return e.ns;
}

function hydrateCompactIndexEntries(
  rawEntries: Partial<CompactEncyclopediaIndexEntry>[]
): CompactEncyclopediaIndexEntry[] {
  const result: CompactEncyclopediaIndexEntry[] = new Array(rawEntries.length);
  for (let i = 0; i < rawEntries.length; i++) {
    const r = rawEntries[i];
    const b = r.b || '';
    const isSahihain = b === 'bukhari' || b === 'muslim';
    const bt = r.bt || FALLBACK_BOOK_TITLES[b] || b;
    const g: PrimaryHadithGrade = r.g || (isSahihain ? 'sahih' : 'unverified');
    const gl = r.gl || (isSahihain ? `صحيح (${bt})` : 'لم يتحدد حكمه بعد');
    const ct = r.ct || '';
    const a: HadithAttributeTag[] = Array.isArray(r.a) ? r.a : [];
    const mn: string[] = Array.isArray(r.mn) ? r.mn : [];
    const ex = r.ex || '';
    const hydrated: CompactEncyclopediaIndexEntry = {
      b,
      bt,
      n: Number(r.n) || 0,
      c: Number(r.c) || 0,
      ct,
      g,
      gl,
      a,
      ...(r.d ? { d: 1 } : {}),
      ...(r.cm ? { cm: r.cm } : {}),
      ...(r.ci ? { ci: r.ci } : {}),
      st: r.st || 'complete',
      rc: Number(r.rc) || 0,
      mn,
      ...(r.f ? { f: 1 } : {}),
      ex,
      ...(r.ss ? { ss: r.ss } : {}),
      // Lazy search normalization: avoids 15s+ synchronous CPU stall on cold boot
      ns: typeof r.ns === 'string' ? r.ns : ''
    };
    result[i] = hydrated;
  }
  return result;
}

function listLocalBookIndexShardFiles(): string[] {
  if (shardsMarkedStale || !fs.existsSync(ISNAD_SHARDS_DIR)) return [];
  try {
    return fs
      .readdirSync(ISNAD_SHARDS_DIR)
      .filter((f) => /^book-index-[a-z0-9-]+\.json\.gz$/i.test(f))
      .sort()
      .map((f) => path.join(ISNAD_SHARDS_DIR, f));
  } catch {
    return [];
  }
}

function hasLocalBookIndexShards(): boolean {
  return listLocalBookIndexShardFiles().length >= 20;
}

function loadEncyclopediaIndexFromShards(): CompactEncyclopediaIndexEntry[] | null {
  const shardFiles = listLocalBookIndexShardFiles();
  if (shardFiles.length === 0) return null;
  try {
    const combined: CompactEncyclopediaIndexEntry[] = [];
    for (const filePath of shardFiles) {
      const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(filePath)).toString('utf8'));
      if (Array.isArray(raw) && raw.length > 0) {
        const hydrated = hydrateCompactIndexEntries(raw as Partial<CompactEncyclopediaIndexEntry>[]);
        for (const item of hydrated) combined.push(item);
      }
    }
    return combined.length > 0 ? combined : null;
  } catch {
    return null;
  }
}

function getEncyclopediaIndex(): CompactEncyclopediaIndexEntry[] {
  if (encyclopediaIndexCache && encyclopediaIndexCache.length > 0) {
    return encyclopediaIndexCache;
  }
  const fromShards = loadEncyclopediaIndexFromShards();
  if (fromShards && fromShards.length > 0) {
    encyclopediaIndexCache = fromShards;
    return encyclopediaIndexCache;
  }

  const summary = readJsonSafe<IsnadCoverageStatusResponse>('summary.json');
  const expectedTotal = summary?.overall?.processedHadiths || 0;
  const loaded = readJsonSafe<Partial<CompactEncyclopediaIndexEntry>[]>('encyclopedia-index.json');

  // Check if all local book files are present on disk; in remote/production mode (data/ excluded),
  // we MUST trust the prebuilt encyclopedia-index.json.gz fetched from GitHub instead of rebuilding
  // from only the subset of books currently cached in /tmp.
  const hasFullLocalBooks =
    process.env.FORCE_REMOTE_DATA !== '1' &&
    fs.existsSync(ISNAD_DATA_DIR) &&
    fs
      .readdirSync(ISNAD_DATA_DIR)
      .filter((f) => f.startsWith('book-') && (f.endsWith('.json') || f.endsWith('.json.gz'))).length >= 20;

  if (
    Array.isArray(loaded) &&
    loaded.length > 0 &&
    (!hasFullLocalBooks || !expectedTotal || loaded.length >= expectedTotal)
  ) {
    encyclopediaIndexCache = hydrateCompactIndexEntries(loaded);
    return encyclopediaIndexCache;
  }
  encyclopediaIndexCache = buildCompactEntriesFromPersistedBooks();
  if (encyclopediaIndexCache.length > 0 && hasFullLocalBooks) {
    writeJsonAtomic('encyclopedia-index.json', serializeCompactIndexForDisk(encyclopediaIndexCache));
  }
  return encyclopediaIndexCache;
}

let backgroundWarmStarted = false;

export function warmEncyclopediaIndexInBackground(): void {
  if (backgroundWarmStarted || (encyclopediaIndexCache && encyclopediaIndexCache.length > 0)) return;
  backgroundWarmStarted = true;
  const shardFiles = listLocalBookIndexShardFiles();
  const existingGz = resolveExistingDataFileSync('data/hadith-isnad/encyclopedia-index.json.gz');
  if (shardFiles.length === 0 && !existingGz) return;
  // Delay 4s so initial cold-start HTTP requests to Library & Hadith shards complete immediately with zero CPU contention
  setTimeout(async () => {
    if (encyclopediaIndexCache && encyclopediaIndexCache.length > 0) return;
    try {
      if (shardFiles.length > 0) {
        const combined: CompactEncyclopediaIndexEntry[] = [];
        for (const filePath of shardFiles) {
          const rawGz = await fs.promises.readFile(filePath);
          const buf = await new Promise<Buffer>((resolve, reject) => {
            zlib.gunzip(rawGz, (err, out) => (err ? reject(err) : resolve(out)));
          });
          const parsed = JSON.parse(buf.toString('utf8'));
          if (Array.isArray(parsed) && parsed.length > 0) {
            const hydrated = hydrateCompactIndexEntries(parsed as Partial<CompactEncyclopediaIndexEntry>[]);
            for (const item of hydrated) combined.push(item);
          }
        }
        if (combined.length > 0 && !(encyclopediaIndexCache && encyclopediaIndexCache.length > 0)) {
          encyclopediaIndexCache = combined;
        }
        return;
      }
      if (!existingGz) return;
      const rawGz = await fs.promises.readFile(existingGz);
      const buf = await new Promise<Buffer>((resolve, reject) => {
        zlib.gunzip(rawGz, (err, out) => (err ? reject(err) : resolve(out)));
      });
      if (encyclopediaIndexCache && encyclopediaIndexCache.length > 0) return;
      const parsed = JSON.parse(buf.toString('utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        encyclopediaIndexCache = hydrateCompactIndexEntries(parsed);
      }
    } catch {
      // Non-fatal: will load on demand on first cross-book search if needed
    }
  }, 4000).unref();
}

function getNarratorIndexCached(): NarratorIndexMap {
  if (narratorIndexCache) return narratorIndexCache;
  narratorIndexCache = readJsonSafe<NarratorIndexMap>('narrator-index.json') || {};
  return narratorIndexCache;
}

function getBookFilename(bookId: string): string {
  return `book-${bookId}.json`;
}

function loadPersistedBookCached(bookId: string): PersistedBookIsnadFile | null {
  const hit = persistedBookCache.get(bookId);
  if (hit) {
    hit.lastUsedAt = Date.now();
    return hit.data;
  }
  const loaded = readJsonSafe<PersistedBookIsnadFile>(getBookFilename(bookId));
  if (!loaded) return null;
  if (persistedBookCache.size >= MAX_PERSISTED_BOOK_CACHE) {
    let oldestKey: string | null = null;
    let oldestTs = Infinity;
    for (const [k, v] of persistedBookCache.entries()) {
      if (v.lastUsedAt < oldestTs) {
        oldestTs = v.lastUsedAt;
        oldestKey = k;
      }
    }
    if (oldestKey) persistedBookCache.delete(oldestKey);
  }
  persistedBookCache.set(bookId, { data: loaded, lastUsedAt: Date.now() });
  return loaded;
}

export function loadPersistedBookPublic(bookId: string): PersistedBookIsnadFile | null {
  return loadPersistedBookCached(bookId);
}

export function writePersistedBookPublic(bookFile: PersistedBookIsnadFile): void {
  recomputeBookCounts(bookFile);
  writeJsonAtomic(getBookFilename(bookFile.bookId), bookFile);
  persistedBookCache.set(bookFile.bookId, { data: bookFile, lastUsedAt: Date.now() });
  encyclopediaIndexCache = null;
  hydratedCoverageStatusCache = null;
  markHadithShardsStale();
}

export function readIsnadAuxJson<T>(filename: string): T | null {
  return readJsonSafe<T>(filename);
}

export function writeIsnadAuxJson(filename: string, data: unknown): void {
  writeJsonAtomic(filename, data);
}

function loadPersistedBook(bookId: string): PersistedBookIsnadFile | null {
  return loadPersistedBookCached(bookId);
}

function recomputeBookCounts(bookFile: PersistedBookIsnadFile): void {
  const records = Object.values(bookFile.recordsByIdInBook);
  let completeCount = 0;
  let incompleteCount = 0;
  let insufficientCount = 0;
  let totalRoutes = 0;
  let femaleLinkedHadiths = 0;

  for (const rec of records) {
    if (rec.status === 'complete') completeCount++;
    else if (rec.status === 'incomplete') incompleteCount++;
    else insufficientCount++;
    totalRoutes += rec.routesCount;
    if (rec.hasFemaleNarrator) femaleLinkedHadiths++;
  }

  bookFile.processedCount = records.length;
  bookFile.completeCount = completeCount;
  bookFile.incompleteCount = incompleteCount;
  bookFile.insufficientCount = insufficientCount;
  bookFile.totalRoutes = totalRoutes;
  bookFile.femaleLinkedHadiths = femaleLinkedHadiths;
  bookFile.completedBook =
    bookFile.totalHadiths > 0 && bookFile.processedCount >= bookFile.totalHadiths;
  bookFile.lastUpdatedAt = new Date().toISOString();
}

/**
 * Rebuilds the fast summary + narrator inverted index + full encyclopedia browse/grade index
 * from all persisted per-book files on disk.
 */
export function rebuildCoverageSummaryAndNarratorIndex(
  allSources: EngineBookSourceMeta[]
): IsnadCoverageStatusResponse {
  const booksSummaries: BookIsnadProgressSummary[] = [];
  const narratorIndex: NarratorIndexMap = {};
  const allNarratorCounts: Record<string, { hadiths: number; routes: number }> = {};
  const femaleNarratorCounts: Record<string, { hadiths: number; routes: number }> = {};
  const compactEntries: CompactEncyclopediaIndexEntry[] = [];

  const primaryGrades: Record<PrimaryHadithGrade, number> = {
    sahih: 0,
    hasan: 0,
    daif: 0,
    'daif-jiddan': 0,
    mawdu: 0,
    unverified: 0
  };

  const attributes: Record<HadithAttributeTag, number> = {
    munkar: 0,
    shadh: 0,
    malul: 0,
    disputed: 0,
    mursal: 0,
    mauquf: 0,
    maqtu: 0,
    muallaq: 0,
    mutawatir: 0,
    'agreed-upon': 0
  };

  const allNarratorsMap = getEnrichedNarratorsMap();
  const femaleIdSet = new Set(
    Object.values(allNarratorsMap)
      .filter((n) => n.gender === 'female')
      .map((n) => n.id)
  );

  let totalHadithsInDatabase = 0;
  let processedHadiths = 0;
  let completeIsnadCount = 0;
  let incompleteIsnadCount = 0;
  let insufficientDataCount = 0;
  let totalVerifiedRoutes = 0;

  let totalSahihHadiths = 0;
  let processedSahihHadiths = 0;
  let completeSahihCount = 0;
  let incompleteSahihCount = 0;
  let insufficientSahihCount = 0;
  let totalSahihRoutes = 0;

  let detailRecordCount = 0; for (const src of allSources) {
    const isSahihain = src.bookId === 'bukhari' || src.bookId === 'muslim';
    const persisted = loadPersistedBook(src.bookId);

    const bookTotal = persisted?.totalHadiths || src.verifiedHadithCount;
    const bookProcessed = persisted?.processedCount || 0;
    const bookComplete = persisted?.completeCount || 0;
    const bookIncomplete = persisted?.incompleteCount || 0;
    const bookInsufficient = persisted?.insufficientCount || 0;
    const bookRoutes = persisted?.totalRoutes || 0;
    const bookFemaleLinked = persisted?.femaleLinkedHadiths || 0;
    const bookDone = Boolean(persisted?.completedBook);

    const bookGradeCounts: Record<PrimaryHadithGrade, number> = {
      sahih: 0,
      hasan: 0,
      daif: 0,
      'daif-jiddan': 0,
      mawdu: 0,
      unverified: 0
    };

    if (persisted) {
      detailRecordCount += Object.keys(persisted.recordsByIdInBook).length; const sortedRecs = Object.values(persisted.recordsByIdInBook).sort(
        (a, b) => a.idInBook - b.idInBook
      );
      for (const rec of sortedRecs) {
        const pGrade: PrimaryHadithGrade =
          rec.primaryGrade || (isSahihain ? 'sahih' : 'unverified');
        const pLabel =
          rec.primaryGradeLabelAr ||
          (isSahihain ? `صحيح (${src.bookTitleAr})` : 'لم يتحدد حكمه بعد');
        const recAttrs: HadithAttributeTag[] = Array.isArray(rec.attributes)
          ? rec.attributes
          : [];

        primaryGrades[pGrade] += 1;
        bookGradeCounts[pGrade] += 1;

        for (const attr of recAttrs) {
          if (attr in attributes) {
            attributes[attr] += 1;
          }
        }

        const scholarSummary =
          rec.scholarRulings && rec.scholarRulings.length > 0
            ? rec.scholarRulings
                .slice(0, 2)
                .map((r, i) => `${r.scholar}: ${r.rulingAr.length > 48 ? `${r.rulingAr.slice(0, 48).trimEnd()}…` : r.rulingAr}${i === 1 && rec.scholarRulings && rec.scholarRulings.length > 2 ? ` · +${rec.scholarRulings.length - 2}` : ''}`)
                .join(' · ')
            : undefined;

        // Collect ALL narrator names across ALL routes (both matched canonical names & raw Isnad names)
        const allIsnadNamesSet = new Set<string>();
        for (const rt of rec.routes || []) {
          for (const nd of rt.nodes || []) {
            if (nd.roleKind === 'prophet' || nd.roleKind === 'collector') continue;
            if (nd.name) allIsnadNamesSet.add(nd.name);
            if (nd.matchedNarratorId && allNarratorsMap[nd.matchedNarratorId]) {
              const nr = allNarratorsMap[nd.matchedNarratorId];
              allIsnadNamesSet.add(nr.shortName);
              allIsnadNamesSet.add(nr.fullName);
              if (nr.kunyahAndLaqab && !nr.kunyahAndLaqab.includes('لم تتوفر')) {
                allIsnadNamesSet.add(nr.kunyahAndLaqab);
              }
            }
          }
        }
        const gradeKeywordsMap: Record<PrimaryHadithGrade, string> = {
          sahih: 'صحيح حديث صحيح',
          hasan: 'حسن حديث حسن',
          daif: 'ضعيف حديث ضعيف',
          'daif-jiddan': 'ضعيف جدا حديث ضعيف جدا',
          mawdu: 'موضوع مكذوب حديث موضوع',
          unverified: 'لم يتحدد حكمه بعد'
        };
        const attrKeywordsMap: Record<HadithAttributeTag, string> = {
          munkar: 'منكر',
          shadh: 'شاذ',
          malul: 'معلول معلل علل',
          disputed: 'مختلف فيه',
          mursal: 'مرسل',
          mauquf: 'موقوف',
          maqtu: 'مقطوع',
          muallaq: 'معلق',
          mutawatir: 'متواتر',
          'agreed-upon': 'متفق عليه'
        };
        const bookAliasesMap: Record<string, string> = {
          bukhari: 'البخاري صحيح البخاري',
          muslim: 'مسلم صحيح مسلم',
          'abu-dawud': 'ابو داود ابي داود سنن ابي داود',
          tirmidhi: 'الترمذي جامع الترمذي سنن الترمذي',
          nasai: 'النسائي سنن النسائي المجتبى',
          'ibn-majah': 'ابن ماجه سنن ابن ماجه',
          malik: 'مالك الموطا موطا مالك',
          ahmad: 'احمد مسند احمد',
          darimi: 'الدارمي سنن الدارمي',
          'aladab-almufrad': 'الادب المفرد البخاري',
          shamail: 'الشمائل الشمائل المحمديه الترمذي',
          bulugh: 'بلوغ المرام ابن حجر',
          riyad: 'رياض الصالحين النووي',
          nawawi40: 'الاربعون النوويه النووي',
          qudsi40: 'الاربعون القدسيه الحديث القدسي',
          'ibn-khuzaymah': 'ابن خزيمه صحيح ابن خزيمه',
          'ibn-hibban': 'ابن حبان صحيح ابن حبان الاحسان',
          hakim: 'الحاكم المستدرك المستدرك على الصحيحين',
          daraqutni: 'الدارقطني سنن الدارقطني',
          'abu-yala': 'ابو يعلي ابي يعلي مسند ابي يعلي الموصلي',
          bazzar: 'البزار مسند البزار البحر الزخار',
          'abd-al-razzaq': 'عبد الرزاق مصنف عبد الرزاق الصنعاني',
          bayhaqi: 'البيهقي السنن الكبري للبيهقي',
          tabarani: 'الطبراني المعجم الكبير للطبراني',
          'ibn-abi-shaybah': 'ابن ابي شيبه مصنف ابن ابي شيبه'
        };
        const attrWords = recAttrs.map((a) => attrKeywordsMap[a] || a).join(' ');
        const isnadNamesBlob = Array.from(allIsnadNamesSet).join(' ');

        compactEntries.push({
          b: rec.bookId,
          bt: src.bookTitleAr,
          n: rec.idInBook,
          c: rec.chapterId,
          ct: rec.chapterTitleAr,
          g: pGrade,
          gl: pLabel,
          a: recAttrs,
          ...(rec.hasDisagreement ? { d: 1 } : {}),
          ...(rec.companionNameAr ? { cm: rec.companionNameAr } : {}),
          ...(rec.companionId ? { ci: rec.companionId } : {}),
          st: rec.status,
          rc: rec.routesCount,
          mn: rec.matchedNarratorIds,
          ...(rec.hasFemaleNarrator ? { f: 1 } : {}),
          ex: rec.excerpt,
          ...(scholarSummary ? { ss: scholarSummary } : {}),
          ns: normalizeArabicIsnadToken(
            `${src.bookTitleAr} ${bookAliasesMap[rec.bookId] || ''} ${rec.idInBook} ${gradeKeywordsMap[pGrade] || ''} ${pLabel} ${attrWords} ${rec.chapterTitleAr} ${rec.companionNameAr || ''} ${isnadNamesBlob} ${rec.excerpt}`
          )
        });

        for (const nid of rec.matchedNarratorIds) {
          if (!allNarratorCounts[nid]) {
            allNarratorCounts[nid] = { hadiths: 0, routes: 0 };
          }
          allNarratorCounts[nid].hadiths += 1;
          const routeHits = rec.routes.filter((rt) =>
            rt.nodes.some((nd) => nd.matchedNarratorId === nid)
          ).length;
          allNarratorCounts[nid].routes += Math.max(1, routeHits);

          if (femaleIdSet.has(nid)) {
            if (!femaleNarratorCounts[nid]) {
              femaleNarratorCounts[nid] = { hadiths: 0, routes: 0 };
            }
            femaleNarratorCounts[nid].hadiths += 1;
            femaleNarratorCounts[nid].routes += Math.max(1, routeHits);
          }

          if (!narratorIndex[nid]) narratorIndex[nid] = [];
          narratorIndex[nid].push({
            bookId: rec.bookId,
            bookTitleAr: src.bookTitleAr,
            idInBook: rec.idInBook,
            chapterId: rec.chapterId,
            chapterTitleAr: rec.chapterTitleAr,
            status: rec.status,
            routesCount: rec.routesCount,
            excerpt: rec.excerpt,
            hasFemaleNarrator: rec.hasFemaleNarrator
          });
        }
      }
    }

    booksSummaries.push({
      bookId: src.bookId,
      bookTitleAr: src.bookTitleAr,
      isSahihain,
      totalHadiths: bookTotal,
      processedCount: bookProcessed,
      completeCount: bookComplete,
      incompleteCount: bookIncomplete,
      insufficientCount: bookInsufficient,
      totalRoutes: bookRoutes,
      femaleLinkedHadiths: bookFemaleLinked,
      completedBook: bookDone,
      lastUpdatedAt: persisted?.lastUpdatedAt || null,
      gradeCounts: bookGradeCounts
    });

    totalHadithsInDatabase += bookTotal;
    processedHadiths += bookProcessed;
    completeIsnadCount += bookComplete;
    incompleteIsnadCount += bookIncomplete;
    insufficientDataCount += bookInsufficient;
    totalVerifiedRoutes += bookRoutes;

    if (isSahihain) {
      totalSahihHadiths += bookTotal;
      processedSahihHadiths += bookProcessed;
      completeSahihCount += bookComplete;
      incompleteSahihCount += bookIncomplete;
      insufficientSahihCount += bookInsufficient;
      totalSahihRoutes += bookRoutes;
    }
  }

  const allCanonical = Object.values(allNarratorsMap).filter(
    (n) => n.id !== 'prophet-muhammad'
  );
  const femaleAll = allCanonical.filter((n) => n.gender === 'female');
  const femaleSahabiyat = femaleAll.filter((n) => n.tabaqah === 'sahabi');
  const narratorsWithFullBio = allCanonical.filter(
    (n) =>
      Array.isArray(n.jarhWaTadil) &&
      n.jarhWaTadil.length > 0 &&
      Array.isArray(n.biographySources) &&
      n.biographySources.length > 0 &&
      Boolean(n.fullName && n.tabaqahLabel)
  ).length;

  const round2 = (num: number, den: number) =>
    den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0;

  const gradeBreakdown: EncyclopediaGradeBreakdown = {
    primaryGrades,
    attributes,
    totalUniqueHadiths: processedHadiths
  };
  const gradedHadiths = Math.max(0, totalHadithsInDatabase - primaryGrades.unverified);

  const summary: IsnadCoverageStatusResponse = {
    ok: true,
    updatedAt: new Date().toISOString(),
    overall: {
      totalHadithsInDatabase,
      processedHadiths,
      completeIsnadCount,
      incompleteIsnadCount,
      insufficientDataCount,
      totalVerifiedRoutes,
      completionPercent: round2(completeIsnadCount, totalHadithsInDatabase),
      auditedPercent: round2(processedHadiths, totalHadithsInDatabase),
      allScanned: totalHadithsInDatabase > 0 && processedHadiths >= totalHadithsInDatabase,
      gradedHadiths,
      ungradedHadiths: primaryGrades.unverified,
      gradedPercent: round2(gradedHadiths, totalHadithsInDatabase)
    },
    sahihScope: {
      totalSahihHadiths,
      processedSahihHadiths,
      completeSahihCount,
      incompleteSahihCount,
      insufficientSahihCount,
      totalSahihRoutes,
      completionPercent: round2(completeSahihCount, totalSahihHadiths),
      auditedPercent: round2(processedSahihHadiths, totalSahihHadiths),
      allSahihScanned: totalSahihHadiths > 0 && processedSahihHadiths >= totalSahihHadiths
    },
    gradeBreakdown,
    narratorsSummary: {
      totalCanonicalNarrators: allCanonical.length,
      narratorsWithFullBio,
      maleNarratorsCount: allCanonical.length - femaleAll.length,
      femaleNarratorsCount: femaleAll.length,
      femaleSahabiyatCount: femaleSahabiyat.length,
      femaleTabiiyatAndLaterCount: femaleAll.length - femaleSahabiyat.length,
      femaleNarratorHadithCounts: femaleNarratorCounts,
      allNarratorHadithCounts: allNarratorCounts
    },
    books: booksSummaries
  };

  encyclopediaIndexCache = compactEntries;
  narratorIndexCache = narratorIndex;
  hydratedCoverageStatusCache = summary;
  writeJsonAtomic('summary.json', summary);
  writeJsonAtomic('narrator-index.json', narratorIndex);
  writeJsonAtomic('encyclopedia-index.json', serializeCompactIndexForDisk(compactEntries));
  return summary;
}

let attemptedRebuildForMissingIndex = false;
let hydratedCoverageStatusCache: IsnadCoverageStatusResponse | null = null;

interface CompactBookSummaryEntry {
  total?: number;
  graded?: number;
  ungraded?: number;
  grades?: Partial<Record<PrimaryHadithGrade, number>>;
}

interface RawSummaryJsonFile {
  ok?: boolean;
  updatedAt?: string;
  verificationRound?: number;
  overall?: {
    totalHadithsInDatabase?: number;
    processedHadiths?: number;
    completeIsnadCount?: number;
    incompleteIsnadCount?: number;
    insufficientDataCount?: number;
    totalVerifiedRoutes?: number;
    completionPercent?: number;
    auditedPercent?: number;
    allScanned?: boolean;
    gradedHadiths?: number;
    ungradedHadiths?: number;
    gradedPercent?: number;
  };
  sahihScope?: IsnadCoverageStatusResponse['sahihScope'];
  gradeBreakdown?: {
    primaryGrades?: Partial<Record<PrimaryHadithGrade, number>>;
    attributes?: Partial<Record<HadithAttributeTag, number>>;
    totalUniqueHadiths?: number;
  };
  narratorsSummary?: Partial<IsnadCoverageStatusResponse['narratorsSummary']>;
  attributionReconciliation?: IsnadCoverageStatusResponse['attributionReconciliation'];
  books?: BookIsnadProgressSummary[] | Record<string, CompactBookSummaryEntry>;
}

function hydrateCoverageStatusFromDiskSummary(
  rawSummary: RawSummaryJsonFile,
  allSources: EngineBookSourceMeta[]
): IsnadCoverageStatusResponse {
  const booksMap: Record<string, CompactBookSummaryEntry> =
    rawSummary.books && !Array.isArray(rawSummary.books) ? rawSummary.books : {};

  const allNarratorsMap = getEnrichedNarratorsMap();
  const femaleIdSet = new Set(
    Object.values(allNarratorsMap)
      .filter((n) => n.gender === 'female')
      .map((n) => n.id)
  );

  const allNarratorCounts: Record<string, { hadiths: number; routes: number }> = {};
  const femaleNarratorCounts: Record<string, { hadiths: number; routes: number }> = {};

  const primaryGrades: Record<PrimaryHadithGrade, number> = {
    sahih: Number(rawSummary.gradeBreakdown?.primaryGrades?.sahih) || 0,
    hasan: Number(rawSummary.gradeBreakdown?.primaryGrades?.hasan) || 0,
    daif: Number(rawSummary.gradeBreakdown?.primaryGrades?.daif) || 0,
    'daif-jiddan': Number(rawSummary.gradeBreakdown?.primaryGrades?.['daif-jiddan']) || 0,
    mawdu: Number(rawSummary.gradeBreakdown?.primaryGrades?.mawdu) || 0,
    unverified: Number(rawSummary.gradeBreakdown?.primaryGrades?.unverified) || 0
  };
  const hasSummaryPrimaryGrades = Object.values(primaryGrades).some((v) => v > 0);

  const attributes: Record<HadithAttributeTag, number> = {
    munkar: Number(rawSummary.gradeBreakdown?.attributes?.munkar) || 0,
    shadh: Number(rawSummary.gradeBreakdown?.attributes?.shadh) || 0,
    malul: Number(rawSummary.gradeBreakdown?.attributes?.malul) || 0,
    disputed: Number(rawSummary.gradeBreakdown?.attributes?.disputed) || 0,
    mursal: Number(rawSummary.gradeBreakdown?.attributes?.mursal) || 0,
    mauquf: Number(rawSummary.gradeBreakdown?.attributes?.mauquf) || 0,
    maqtu: Number(rawSummary.gradeBreakdown?.attributes?.maqtu) || 0,
    muallaq: Number(rawSummary.gradeBreakdown?.attributes?.muallaq) || 0,
    mutawatir: Number(rawSummary.gradeBreakdown?.attributes?.mutawatir) || 0,
    'agreed-upon': Number(rawSummary.gradeBreakdown?.attributes?.['agreed-upon']) || 0
  };
  const hasSummaryAttributes = Boolean(rawSummary.gradeBreakdown?.attributes);

  let computedTotalHadiths = 0;
  let computedProcessedHadiths = 0;
  let completeIsnadCount = 0;
  let incompleteIsnadCount = 0;
  let insufficientDataCount = 0;
  let totalVerifiedRoutes = 0;

  let totalSahihHadiths = 0;
  let processedSahihHadiths = 0;
  let completeSahihCount = 0;
  let incompleteSahihCount = 0;
  let insufficientSahihCount = 0;
  let totalSahihRoutes = 0;

  const booksSummaries: BookIsnadProgressSummary[] = [];
  const indexEntries = getEncyclopediaIndex();

  // Single fast in-memory pass over encyclopedia index (~50ms vs 15.9s reading 25 gzipped book files!)
  const perBookStats = new Map<
    string,
    {
      processed: number;
      complete: number;
      incomplete: number;
      insufficient: number;
      routes: number;
      femaleLinked: number;
      gradeCounts: Record<PrimaryHadithGrade, number>;
    }
  >();

  for (const e of indexEntries) {
    let st = perBookStats.get(e.b);
    if (!st) {
      st = {
        processed: 0,
        complete: 0,
        incomplete: 0,
        insufficient: 0,
        routes: 0,
        femaleLinked: 0,
        gradeCounts: {
          sahih: 0,
          hasan: 0,
          daif: 0,
          'daif-jiddan': 0,
          mawdu: 0,
          unverified: 0
        }
      };
      perBookStats.set(e.b, st);
    }

    st.processed += 1;
    if (e.st === 'complete') st.complete += 1;
    else if (e.st === 'incomplete') st.incomplete += 1;
    else st.insufficient += 1;

    st.routes += Number(e.rc) || 0;
    if (e.f) st.femaleLinked += 1;

    const pGrade: PrimaryHadithGrade =
      e.g || (e.b === 'bukhari' || e.b === 'muslim' ? 'sahih' : 'unverified');
    st.gradeCounts[pGrade] += 1;
    if (!hasSummaryPrimaryGrades) {
      primaryGrades[pGrade] += 1;
    }
    if (!hasSummaryAttributes && Array.isArray(e.a)) {
      for (const attr of e.a) {
        if (attr in attributes) attributes[attr] += 1;
      }
    }

    const matchedIds = Array.isArray(e.mn) ? e.mn : [];
    for (const nid of matchedIds) {
      if (!allNarratorCounts[nid]) {
        allNarratorCounts[nid] = { hadiths: 0, routes: 0 };
      }
      allNarratorCounts[nid].hadiths += 1;
      allNarratorCounts[nid].routes += 1;

      if (femaleIdSet.has(nid)) {
        if (!femaleNarratorCounts[nid]) {
          femaleNarratorCounts[nid] = { hadiths: 0, routes: 0 };
        }
        femaleNarratorCounts[nid].hadiths += 1;
        femaleNarratorCounts[nid].routes += 1;
      }
    }
  }

  let detailRecordCount = 0; for (const src of allSources) {
    const isSahihain = src.bookId === 'bukhari' || src.bookId === 'muslim';
    const compactBook = booksMap[src.bookId];
    const st = perBookStats.get(src.bookId);

    const bookTotal =
      Number(compactBook?.total) || st?.processed || src.verifiedHadithCount;
    const bookProcessed = st?.processed || bookTotal;
    const bookComplete = st?.complete || 0;
    const bookIncomplete = st?.incomplete || 0;
    const bookInsufficient = st?.insufficient || 0;
    const bookRoutes = st?.routes || 0;
    const bookFemaleLinked = st?.femaleLinked || 0;

    const hasCompactBookGrades = Boolean(compactBook?.grades);
    const bookGradeCounts: Record<PrimaryHadithGrade, number> = hasCompactBookGrades
      ? {
          sahih: Number(compactBook?.grades?.sahih) || 0,
          hasan: Number(compactBook?.grades?.hasan) || 0,
          daif: Number(compactBook?.grades?.daif) || 0,
          'daif-jiddan': Number(compactBook?.grades?.['daif-jiddan']) || 0,
          mawdu: Number(compactBook?.grades?.mawdu) || 0,
          unverified: Number(compactBook?.grades?.unverified) || 0
        }
      : st?.gradeCounts || {
          sahih: 0,
          hasan: 0,
          daif: 0,
          'daif-jiddan': 0,
          mawdu: 0,
          unverified: 0
        };

    booksSummaries.push({
      bookId: src.bookId,
      bookTitleAr: src.bookTitleAr,
      isSahihain,
      totalHadiths: bookTotal,
      processedCount: bookProcessed,
      completeCount: bookComplete,
      incompleteCount: bookIncomplete,
      insufficientCount: bookInsufficient,
      totalRoutes: bookRoutes,
      femaleLinkedHadiths: bookFemaleLinked,
      completedBook: bookTotal > 0 && bookProcessed >= bookTotal,
      lastUpdatedAt: rawSummary.updatedAt || null,
      gradeCounts: bookGradeCounts
    });

    computedTotalHadiths += bookTotal;
    computedProcessedHadiths += bookProcessed;
    completeIsnadCount += bookComplete;
    incompleteIsnadCount += bookIncomplete;
    insufficientDataCount += bookInsufficient;
    totalVerifiedRoutes += bookRoutes;

    if (isSahihain) {
      totalSahihHadiths += bookTotal;
      processedSahihHadiths += bookProcessed;
      completeSahihCount += bookComplete;
      incompleteSahihCount += bookIncomplete;
      insufficientSahihCount += bookInsufficient;
      totalSahihRoutes += bookRoutes;
    }
  }

  const totalHadithsInDatabase =
    Number(rawSummary.overall?.totalHadithsInDatabase) || computedTotalHadiths;
  const processedHadiths =
    Number(rawSummary.overall?.processedHadiths) || computedProcessedHadiths;
  const round2 = (num: number, den: number) =>
    den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0;

  const allCanonical = Object.values(allNarratorsMap).filter(
    (n) => n.id !== 'prophet-muhammad'
  );
  const femaleAll = allCanonical.filter((n) => n.gender === 'female');
  const femaleSahabiyat = femaleAll.filter((n) => n.tabaqah === 'sahabi');
  const computedFullBioCount = allCanonical.filter(
    (n) =>
      Array.isArray(n.jarhWaTadil) &&
      n.jarhWaTadil.length > 0 &&
      Array.isArray(n.biographySources) &&
      n.biographySources.length > 0 &&
      Boolean(n.fullName && n.tabaqahLabel)
  ).length;
  const computedGradedHadiths = Math.max(0, totalHadithsInDatabase - primaryGrades.unverified);

  return {
    ok: true,
    updatedAt: rawSummary.updatedAt || new Date().toISOString(),
    ...(rawSummary.verificationRound !== undefined
      ? { verificationRound: rawSummary.verificationRound }
      : {}),
    overall: {
      totalHadithsInDatabase,
      processedHadiths,
      completeIsnadCount:
        rawSummary.overall?.completeIsnadCount ?? completeIsnadCount,
      incompleteIsnadCount:
        rawSummary.overall?.incompleteIsnadCount ?? incompleteIsnadCount,
      insufficientDataCount:
        rawSummary.overall?.insufficientDataCount ?? insufficientDataCount,
      totalVerifiedRoutes:
        rawSummary.overall?.totalVerifiedRoutes ?? totalVerifiedRoutes,
      completionPercent:
        rawSummary.overall?.completionPercent ??
        round2(completeIsnadCount, totalHadithsInDatabase),
      auditedPercent:
        rawSummary.overall?.auditedPercent ??
        round2(processedHadiths, totalHadithsInDatabase),
      allScanned:
        rawSummary.overall?.allScanned ??
        (totalHadithsInDatabase > 0 && processedHadiths >= totalHadithsInDatabase),
      gradedHadiths: rawSummary.overall?.gradedHadiths ?? computedGradedHadiths,
      ungradedHadiths: rawSummary.overall?.ungradedHadiths ?? primaryGrades.unverified,
      gradedPercent:
        rawSummary.overall?.gradedPercent ??
        round2(computedGradedHadiths, totalHadithsInDatabase)
    },
    sahihScope: rawSummary.sahihScope || {
      totalSahihHadiths,
      processedSahihHadiths,
      completeSahihCount,
      incompleteSahihCount,
      insufficientSahihCount,
      totalSahihRoutes,
      completionPercent: round2(completeSahihCount, totalSahihHadiths),
      auditedPercent: round2(processedSahihHadiths, totalSahihHadiths),
      allSahihScanned: totalSahihHadiths > 0 && processedSahihHadiths >= totalSahihHadiths
    },
    gradeBreakdown: {
      primaryGrades,
      attributes,
      totalUniqueHadiths:
        rawSummary.gradeBreakdown?.totalUniqueHadiths ?? processedHadiths
    },
    ...(rawSummary.attributionReconciliation
      ? { attributionReconciliation: rawSummary.attributionReconciliation }
      : {}),
    narratorsSummary: {
      totalCanonicalNarrators:
        rawSummary.narratorsSummary?.totalCanonicalNarrators ?? allCanonical.length,
      narratorsWithFullBio:
        rawSummary.narratorsSummary?.narratorsWithFullBio ?? computedFullBioCount,
      maleNarratorsCount:
        rawSummary.narratorsSummary?.maleNarratorsCount ??
        allCanonical.length - femaleAll.length,
      femaleNarratorsCount:
        rawSummary.narratorsSummary?.femaleNarratorsCount ?? femaleAll.length,
      femaleSahabiyatCount:
        rawSummary.narratorsSummary?.femaleSahabiyatCount ?? femaleSahabiyat.length,
      femaleTabiiyatAndLaterCount:
        rawSummary.narratorsSummary?.femaleTabiiyatAndLaterCount ??
        femaleAll.length - femaleSahabiyat.length,
      ...(rawSummary.narratorsSummary?.linkedNodes !== undefined
        ? { linkedNodes: rawSummary.narratorsSummary.linkedNodes }
        : {}),
      femaleNarratorHadithCounts:
        rawSummary.narratorsSummary?.femaleNarratorHadithCounts || femaleNarratorCounts,
      allNarratorHadithCounts:
        rawSummary.narratorsSummary?.allNarratorHadithCounts || allNarratorCounts
    },
    books: Array.isArray(rawSummary.books) ? rawSummary.books : booksSummaries
  };
}

function hasNonEmptyEncyclopediaIndexFile(): boolean {
  try {
    if (hasLocalBookIndexShards()) return true;
    for (const candidate of ['encyclopedia-index.json.gz', 'encyclopedia-index.json']) {
      const indexPath = resolveSafeIsnadFile(candidate);
      if (fs.existsSync(indexPath) && fs.statSync(indexPath).size > 16) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function getIsnadCoverageStatus(
  allSources: EngineBookSourceMeta[]
): IsnadCoverageStatusResponse {
  if (hydratedCoverageStatusCache) {
    return hydratedCoverageStatusCache;
  }

  const rawSummary = readJsonSafe<RawSummaryJsonFile>('summary.json');
  if (rawSummary && rawSummary.ok && rawSummary.overall && rawSummary.gradeBreakdown) {
    const isFullFormat =
      Array.isArray(rawSummary.books) &&
      rawSummary.books.length === allSources.length &&
      Boolean(rawSummary.sahihScope) &&
      Boolean(rawSummary.gradeBreakdown.attributes) &&
      Boolean(rawSummary.narratorsSummary?.allNarratorHadithCounts);

    if (isFullFormat) {
      hydratedCoverageStatusCache = rawSummary as IsnadCoverageStatusResponse;
      return hydratedCoverageStatusCache;
    }

    // Hydrate the compact summary.json schema in memory from the 25 book-*.json.gz files
    // without modifying or overwriting data/hadith-isnad/summary.json on disk.
    hydratedCoverageStatusCache = hydrateCoverageStatusFromDiskSummary(rawSummary, allSources);
    return hydratedCoverageStatusCache;
  }

  const indexExists = hasNonEmptyEncyclopediaIndexFile();
  if (!indexExists && !attemptedRebuildForMissingIndex) {
    attemptedRebuildForMissingIndex = true;
    return rebuildCoverageSummaryAndNarratorIndex(allSources);
  }
  return rebuildCoverageSummaryAndNarratorIndex(allSources);
}

/**
 * Processes a resumable, non-duplicating batch of Hadiths (including documented scholarly grading + Isnad routes)
 * and saves progress to disk immediately.
 */
export async function processIsnadBatch(opts: {
  scope: 'sahihain' | 'all' | 'book';
  bookId?: string;
  batchSize: number;
  forceRegrade?: boolean;
  forceReparse?: boolean;
  allSources: EngineBookSourceMeta[];
  loadBookHadiths: (bookId: string) => Promise<EngineParsedHadithInput[]>;
}): Promise<{
  status: IsnadCoverageStatusResponse;
  batchReport: {
    processedBookId: string | null;
    processedBookTitleAr: string | null;
    newlyProcessedInBatch: number;
    remainingInBook: number;
    allTargetCompleted: boolean;
  };
}> {
  const safeBatchSize = Math.max(50, Math.min(8000, Math.floor(opts.batchSize || 1500)));

  let candidateSources: EngineBookSourceMeta[] = [];
  if (opts.scope === 'book' && opts.bookId) {
    const found = opts.allSources.find((s) => s.bookId === opts.bookId);
    if (found) candidateSources = [found];
  } else if (opts.scope === 'sahihain') {
    candidateSources = opts.allSources.filter(
      (s) => s.bookId === 'bukhari' || s.bookId === 'muslim'
    );
  } else {
    candidateSources = opts.allSources;
  }

  let targetSource: EngineBookSourceMeta | null = null;
  let existingFile: PersistedBookIsnadFile | null = null;

  for (const src of candidateSources) {
    const pf = loadPersistedBook(src.bookId);
    const needsUpgrade =
      opts.forceReparse ||
      (opts.forceRegrade &&
        pf &&
        Object.values(pf.recordsByIdInBook).some((rec) => !rec.primaryGrade));
    if (!pf || !pf.completedBook || needsUpgrade) {
      targetSource = src;
      existingFile = pf;
      break;
    }
  }

  if (!targetSource) {
    const status = getIsnadCoverageStatus(opts.allSources);
    return {
      status,
      batchReport: {
        processedBookId: null,
        processedBookTitleAr: null,
        newlyProcessedInBatch: 0,
        remainingInBook: 0,
        allTargetCompleted: true
      }
    };
  }

  const [bookHadiths, gradesMap] = await Promise.all([
    opts.loadBookHadiths(targetSource.bookId),
    loadBookGradesMap(targetSource.bookId)
  ]);

  const bookFile: PersistedBookIsnadFile = existingFile || {
    bookId: targetSource.bookId,
    bookTitleAr: targetSource.bookTitleAr,
    isSahihain: targetSource.bookId === 'bukhari' || targetSource.bookId === 'muslim',
    totalHadiths: bookHadiths.length,
    processedCount: 0,
    completeCount: 0,
    incompleteCount: 0,
    insufficientCount: 0,
    totalRoutes: 0,
    femaleLinkedHadiths: 0,
    completedBook: false,
    lastUpdatedAt: new Date().toISOString(),
    recordsByIdInBook: {}
  };

  bookFile.totalHadiths = bookHadiths.length;

  let newlyProcessed = 0;
  for (const h of bookHadiths) {
    if (newlyProcessed >= safeBatchSize) break;
    const key = String(h.idInBook);
    const existingRec = bookFile.recordsByIdInBook[key];
    if (
      !opts.forceReparse &&
      existingRec &&
      (!opts.forceRegrade || existingRec.primaryGrade)
    ) {
      continue;
    }

    const extGrades = gradesMap.get(h.idInBook) || gradesMap.get(h.id);
    bookFile.recordsByIdInBook[key] = extractHadithIsnadRecord(
      h,
      targetSource.collectorShortName,
      extGrades
    );
    newlyProcessed++;
  }

  recomputeBookCounts(bookFile);
  writeJsonAtomic(getBookFilename(targetSource.bookId), bookFile);
  const status = rebuildCoverageSummaryAndNarratorIndex(opts.allSources);

  const remainingInBook = Math.max(0, bookFile.totalHadiths - bookFile.processedCount);
  const allTargetCompleted = candidateSources.every((src) => {
    const bSummary = status.books.find((b) => b.bookId === src.bookId);
    return Boolean(bSummary?.completedBook);
  });

  return {
    status,
    batchReport: {
      processedBookId: targetSource.bookId,
      processedBookTitleAr: targetSource.bookTitleAr,
      newlyProcessedInBatch: newlyProcessed,
      remainingInBook,
      allTargetCompleted
    }
  };
}

function countExpectedTransmissionClauses(rawSegment: string): number {
  const plain = stripTashkilPreserveLetters(rawSegment || '');
  if (!plain) return 0;
  const matches = plain.match(
    /(?:^|\s|،)(?:وحدثنا|وحدثني|وأخبرنا|وأخبرني|وأنبأنا|حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|أنبأني|ثنا|نا|أنا|انا|سمعت|سمع|عن)(?=\s|$)/gu
  );
  return matches ? matches.length : 0;
}

/**
 * Honest Isnad completeness evaluator:
 * Marks 'complete' ONLY when at least one route has >= 4 nodes (Prophet + >=2 narrators + Collector),
 * starts cleanly from a verified Sahabi after the Prophet ﷺ, AND did not lose >50% of transmission clauses in its sanad text.
 * Otherwise marks 'incomplete' (or 'insufficient' if < 3 nodes).
 */
export function evaluateIsnadCompleteness(routes: IndexedIsnadRoute[]): IsnadVerificationStatus {
  if (!routes || routes.length === 0) return 'insufficient';
  const hasAnyCompleteRoute = routes.some((rt) => {
    const nodes = rt.nodes || [];
    if (nodes.length < 4) return false;
    const narratorNodes = nodes.slice(1, -1); // exclude Prophet root and Collector leaf
    if (narratorNodes.length < 2) return false;

    const topNode = narratorNodes[0];
    const hasVerifiedTopSahabi =
      topNode?.roleKind === 'sahabi' || topNode?.tabaqah === 'sahabi';
    if (!hasVerifiedTopSahabi) return false;

    const expectedClauses = countExpectedTransmissionClauses(rt.rawSegment || '');
    if (expectedClauses >= 4 && narratorNodes.length < Math.ceil(expectedClauses * 0.5)) {
      return false;
    }
    return true;
  });

  if (hasAnyCompleteRoute) return 'complete';
  if (routes.some((rt) => (rt.nodes?.length || 0) >= 3)) return 'incomplete';
  return 'insufficient';
}

/**
 * Classifies a Hadith record strictly into Marfu / Mauquf / Maqtu / Undetermined
 * with explicit speaker attribution and documentary evidence.
 * NEVER treats a Mauquf or Maqtu entry as an ungraded Marfu Hadith, and NEVER
 * presents a Mauquf entry with a Marfu "صحيح/حسن" label.
 */
export function classifyHadithAttribution(record: {
  bookId: string;
  primaryGrade?: PrimaryHadithGrade;
  attributes?: HadithAttributeTag[];
  gradeReasonAr?: string;
  excerpt?: string;
  routes?: IndexedIsnadRoute[];
  companionId?: string;
  companionNameAr?: string;
}): {
  attributionKind: HadithAttributionKind;
  attributedSpeakerAr?: string;
  attributionEvidenceAr: string;
  updatedAttributes: HadithAttributeTag[];
} {
  const narratorsMap = getEnrichedNarratorsMap();
  const attrs = new Set<HadithAttributeTag>(record.attributes || []);
  const textSample = (
    (record.excerpt || '') +
    ' ' +
    (record.routes || []).map((rt) => rt.rawSegment || '').join(' ')
  ).replace(/[\u064B-\u065F\u0670]/g, '');

  const hasProphetReference =
    /(?:رسول\s*الله|نبي\s*الله|النبي\s*صلى|النبي\s*صلي|النبي\s*ﷺ|صلى\s*الله\s*عليه\s*وسلم|صلي\s*الله\s*عليه\s*وسلم|عليه\s*الصلاة\s*والسلام|قال\s*النبي|عن\s*النبي|سمعت\s*النبي|سمعت\s*رسول|أن\s*النبي|ان\s*النبي|أن\s*رسول|ان\s*رسول|يا\s*رسول\s*الله|ﷺ)/u.test(
      textSample
    );

  const firstChainNode = (record.routes?.[0]?.nodes || []).find(
    (n) => n.roleKind !== 'prophet' && n.roleKind !== 'collector'
  );
  const topNarratorRec = firstChainNode?.matchedNarratorId
    ? narratorsMap[firstChainNode.matchedNarratorId]
    : undefined;
  const topIsSahabi = Boolean(
    record.companionId ||
      firstChainNode?.roleKind === 'sahabi' ||
      firstChainNode?.tabaqah === 'sahabi' ||
      topNarratorRec?.tabaqah === 'sahabi'
  );
  const topIsTabii = Boolean(
    !topIsSahabi &&
      (firstChainNode?.tabaqah === 'tabii' || topNarratorRec?.tabaqah === 'tabii')
  );
  const topSpeakerName =
    record.companionNameAr ||
    topNarratorRec?.shortName ||
    (firstChainNode && !isGhostNarratorToken(firstChainNode.name) ? firstChainNode.name : undefined);

  const hasAtharReason = /أثر موقوف/.test(record.gradeReasonAr || '');

  // 1. Explicit scholarly 'maqtu' tag (always Maqtu')
  if (attrs.has('maqtu') && !attrs.has('mauquf')) {
    return {
      attributionKind: 'maqtu',
      attributedSpeakerAr: topSpeakerName,
      attributionEvidenceAr: topSpeakerName
        ? `مقطوع — قول أو فعل منسوب إلى التابعي (${topSpeakerName}) بتنصيص المحققين في المصدر`
        : 'مقطوع — منسوب إلى تابعي بتنصيص المحققين في المصدر',
      updatedAttributes: Array.from(attrs)
    };
  }

  // 2. Explicit scholarly 'mauquf' tag (always Mauquf)
  if (attrs.has('mauquf')) {
    return {
      attributionKind: 'mauquf',
      attributedSpeakerAr: topSpeakerName,
      attributionEvidenceAr: topSpeakerName
        ? `موقوف — أثر منسوب إلى الصحابي (${topSpeakerName}) بتنصيص المحققين؛ لا يُعامل كحديث مرفوع`
        : 'موقوف — أثر موقوف على صحابي بتنصيص المحققين؛ لا يُعامل كحديث مرفوع',
      updatedAttributes: Array.from(attrs)
    };
  }

  // 3. Records previously flagged as "أثر موقوف" in Musannafs & non-Sahihain books:
  //    Audit rigorously instead of blindly lumping Tabi'in sayings or prophetic texts under Mauquf!
  if (hasAtharReason) {
    if (hasProphetReference) {
      return {
        attributionKind: 'marfu',
        attributedSpeakerAr: 'النبي محمد ﷺ',
        attributionEvidenceAr:
          'ورد ذكر النبي ﷺ صراحةً في نص السجل أو سنده (صُحّح من وسم «أثر موقوف» إلى مرفوع، ويبقى غير مُدرَّج حتى يثبت حكمه من مصدر موثق)',
        updatedAttributes: Array.from(attrs)
      };
    }
    if (topIsSahabi) {
      attrs.add('mauquf');
      return {
        attributionKind: 'mauquf',
        attributedSpeakerAr: topSpeakerName,
        attributionEvidenceAr: topSpeakerName
          ? `أثر موقوف على الصحابي (${topSpeakerName}) بلا طريق مرفوع إلى النبي ﷺ في المصدر الحالي`
          : 'أثر موقوف على صحابي بلا طريق مرفوع إلى النبي ﷺ في المصدر الحالي',
        updatedAttributes: Array.from(attrs)
      };
    }
    if (topIsTabii) {
      attrs.add('maqtu');
      return {
        attributionKind: 'maqtu',
        attributedSpeakerAr: topSpeakerName,
        attributionEvidenceAr: topSpeakerName
          ? `أثر مقطوع منسوب إلى التابعي (${topSpeakerName}) بلا رفع إلى النبي ﷺ ولا صحابي في السند`
          : 'أثر مقطوع منسوب إلى تابعي بلا رفع إلى النبي ﷺ',
        updatedAttributes: Array.from(attrs)
      };
    }
    return {
      attributionKind: 'undetermined',
      attributedSpeakerAr: topSpeakerName,
      attributionEvidenceAr:
        'أثر غير محسوم الرفع والوقف (لم يثبت رفعه إلى النبي ﷺ ولا وقفه على صحابي أو تابعي محدد من النص المتاح)',
      updatedAttributes: Array.from(attrs)
    };
  }

  // 4. Explicit prophetic reference or graded Marfu book
  if (
    hasProphetReference ||
    record.bookId === 'bukhari' ||
    record.bookId === 'muslim' ||
    record.bookId === 'nawawi40' ||
    record.bookId === 'qudsi40' ||
    record.bookId === 'shamail' ||
    (record.primaryGrade && record.primaryGrade !== 'unverified')
  ) {
    return {
      attributionKind: 'marfu',
      attributedSpeakerAr: 'النبي محمد ﷺ',
      attributionEvidenceAr: hasProphetReference
        ? 'حديث مرفوع — ورد إسناده إلى النبي ﷺ صراحةً في النص أو السند'
        : 'حديث مرفوع مسند في مصدره المعتمد',
      updatedAttributes: Array.from(attrs)
    };
  }

  // 5. Remaining ungraded records without "أثر موقوف" flag
  if (topIsSahabi || record.bookId === 'ahmad' || record.bookId === 'darimi' || record.bookId === 'aladab-almufrad') {
    return {
      attributionKind: hasProphetReference ? 'marfu' : 'undetermined',
      attributedSpeakerAr: hasProphetReference ? 'النبي محمد ﷺ' : topSpeakerName,
      attributionEvidenceAr: hasProphetReference
        ? 'حديث مرفوع — لم يتوفر له حكم محقق مربوط آلياً بعد'
        : 'غير محسوم الرفع والوقف في المقتطف المتاح؛ ولم يتوفر له حكم محقق مربوط آلياً بعد',
      updatedAttributes: Array.from(attrs)
    };
  }

  return {
    attributionKind: 'undetermined',
    attributedSpeakerAr: topSpeakerName,
    attributionEvidenceAr: 'غير محسوم — لم يثبت رفعه أو وقفه بدليل قاطع من النص المتاح',
    updatedAttributes: Array.from(attrs)
  };
}

/**
 * Refines a persisted IndexedHadithIsnadRecord using the upgraded parser, full 10,214-narrator registry,
 * ghost narrator purge, kinship resolution, contextual disambiguation, tahwil («ح») path splitter,
 * and strict Marfu/Mauquf/Maqtu/Undetermined classification.
 */
export function refinePersistedIsnadRecord(
  existing: IndexedHadithIsnadRecord,
  sourceMeta: EngineBookSourceMeta
): IndexedHadithIsnadRecord {
  const narratorsMap = getEnrichedNarratorsMap();
  const rawSegments = (existing.routes || [])
    .map((r) => (r.rawSegment || '').trim())
    .filter((s) => s.length >= 8);

  const combinedRawIsnad = rawSegments.join(' . ح ');
  let finalRoutes: IndexedIsnadRoute[] = existing.routes || [];
  const matchedNarratorSet = new Set<string>();
  const femaleNarratorSet = new Set<string>();
  let detectedCompanionName = existing.companionNameAr;
  let detectedCompanionId = existing.companionId;

  const buildNodeFromMatched = (
    matched: NarratorRecord,
    extra: {
      transmissionLabel?: string;
      auditionKind?: IndexedIsnadNode['auditionKind'];
      resolutionStatus?: IndexedIsnadNode['resolutionStatus'];
      resolutionNoteAr?: string;
    }
  ): IndexedIsnadNode => {
    matchedNarratorSet.add(matched.id);
    if (matched.gender === 'female') {
      femaleNarratorSet.add(matched.id);
    }
    if (matched.tabaqah === 'sahabi' && !detectedCompanionName) {
      detectedCompanionName = matched.shortName;
      detectedCompanionId = matched.id;
    }
    return {
      name: matched.shortName,
      roleKind: matched.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
      subtitle: matched.tabaqahLabel,
      matchedNarratorId: matched.id,
      gender: matched.gender || 'male',
      tabaqah: matched.tabaqah,
      resolutionStatus: extra.resolutionStatus || 'verified',
      ...(extra.resolutionNoteAr ? { resolutionNoteAr: extra.resolutionNoteAr } : {}),
      ...(extra.transmissionLabel ? { transmissionLabel: extra.transmissionLabel } : {}),
      ...(extra.auditionKind ? { auditionKind: extra.auditionKind } : {})
    };
  };

  if (combinedRawIsnad.length >= 8) {
    const rawRoutes = splitClassicalIsnadRoutes(combinedRawIsnad);
    if (rawRoutes.length > 0) {
      const rebuilt: IndexedIsnadRoute[] = [];
      const seenRouteHashes = new Set<string>();
      const existingCollector =
        existing.routes?.[0]?.nodes?.[existing.routes[0].nodes.length - 1];
      const collectorNode: IndexedIsnadNode = existingCollector?.roleKind === 'collector'
        ? existingCollector
        : {
            name: sourceMeta.collectorShortName,
            roleKind: 'collector',
            subtitle: `${sourceMeta.bookTitleAr} · حديث ${existing.idInBook}`,
            tabaqah: 'musannif'
          };

      detectedCompanionName = undefined;
      detectedCompanionId = undefined;

      for (const r of rawRoutes) {
        // Pass 1: Strict matching on non-kinship tokens (top-down: index 0 = highest/Sahabi, last = collector's shaykh)
        const middleNodes: IndexedIsnadNode[] = [];
        const rawTokens: string[] = [];

        r.namesTopDown.forEach((rawName, idx) => {
          if (rawName.startsWith('__KINSHIP__:')) {
            const rel = rawName.slice('__KINSHIP__:'.length);
            const relLabel = KINSHIP_LABELS_AR[rel] || 'عن قريبه';
            rawTokens.push(rawName);
            middleNodes.push({
              name: `إحالة غير محسومة (${relLabel})`,
              roleKind: 'narrator',
              subtitle: 'إحالة قرابية قيد الحسم بالسياق',
              resolutionStatus: 'unresolved-reference',
              resolutionNoteAr: `إحالة قرابية «${relLabel}» — لم يقم دليل قاطع لربطها براوٍ محدد`
            });
            return;
          }

          if (isGhostNarratorToken(rawName)) {
            return; // Strictly drop ghost narrator verbs/pronouns/honorifics!
          }

          const norm = normalizeArabicIsnadToken(rawName);
          const hasRida = r.explicitSahabiNormSet.has(norm);
          const matched = matchCanonicalNarratorStrict(rawName, {
            isTopLayer: idx === 0,
            hasRidaMarker: hasRida,
            layerIndex: idx
          });

          const detectedFormula = detectNarratorTransmissionFromRawIsnad(
            r.rawSegment,
            matched
              ? [rawName, matched.shortName, ...(EXTRA_CANONICAL_ALIASES[matched.id] || []).slice(0, 4)]
              : [rawName]
          );
          const transmissionLabel =
            detectedFormula.kind !== 'unspecified' ? detectedFormula.label : undefined;
          const auditionKind =
            detectedFormula.kind !== 'unspecified' ? detectedFormula.kind : undefined;

          rawTokens.push(rawName);
          if (matched) {
            middleNodes.push(
              buildNodeFromMatched(matched, {
                transmissionLabel,
                auditionKind,
                resolutionStatus: 'verified'
              })
            );
          } else if (hasRida) {
            if (!detectedCompanionName) {
              detectedCompanionName = rawName;
            }
            middleNodes.push({
              name: rawName,
              roleKind: 'sahabi',
              subtitle: 'الصحابي راوي الحديث',
              tabaqah: 'sahabi',
              resolutionStatus: 'verified',
              ...(transmissionLabel ? { transmissionLabel } : {}),
              ...(auditionKind ? { auditionKind } : {})
            });
          } else {
            middleNodes.push({
              name: rawName,
              roleKind: 'narrator',
              subtitle: 'راوٍ غير محدد الترجمة آلياً',
              resolutionStatus: 'unknown',
              ...(transmissionLabel ? { transmissionLabel } : {}),
              ...(auditionKind ? { auditionKind } : {})
            });
          }
        });

        // Pass 2 (Bottom-up: from collector-side -> prophet-side):
        // Resolve kinship tokens ("عن أبيه" -> student's verified father) using the immediately LOWER (student) node!
        // Note: in top-down order, student is at index i + 1 and teacher is at index i - 1.
        for (let i = middleNodes.length - 1; i >= 0; i--) {
          const tok = rawTokens[i];
          if (!tok || !tok.startsWith('__KINSHIP__:')) continue;
          const rel = tok.slice('__KINSHIP__:'.length);
          const studentNode = i + 1 < middleNodes.length ? middleNodes[i + 1] : undefined;
          const studentId = studentNode?.matchedNarratorId;
          const kinshipHit = studentId ? VERIFIED_NARRATOR_KINSHIP_MAP[studentId]?.[rel] : undefined;
          if (kinshipHit && narratorsMap[kinshipHit.targetId]) {
            const targetRec = narratorsMap[kinshipHit.targetId];
            middleNodes[i] = buildNodeFromMatched(targetRec, {
              transmissionLabel: 'عن',
              auditionKind: 'ananah',
              resolutionStatus: 'kinship-resolved',
              resolutionNoteAr: kinshipHit.noteAr
            });
          }
        }

        // Pass 3: Context-aware disambiguation for ambiguous names (سفيان، إبراهيم، الحسن، نافع، عبد الله بن يوسف...)
        for (let i = middleNodes.length - 1; i >= 0; i--) {
          const nd = middleNodes[i];
          if (nd.matchedNarratorId || rawTokens[i]?.startsWith('__KINSHIP__:')) continue;
          const studentId = i + 1 < middleNodes.length ? middleNodes[i + 1]?.matchedNarratorId : undefined;
          const teacherId = i - 1 >= 0 ? middleNodes[i - 1]?.matchedNarratorId : undefined;
          const ctx = resolveAmbiguousNodeByContext({
            rawName: rawTokens[i] || nd.name,
            studentId,
            teacherId,
            bookId: existing.bookId
          });
          if (ctx.matchedId && narratorsMap[ctx.matchedId]) {
            const rec = narratorsMap[ctx.matchedId];
            middleNodes[i] = buildNodeFromMatched(rec, {
              transmissionLabel: nd.transmissionLabel,
              auditionKind: nd.auditionKind,
              resolutionStatus: 'verified',
              resolutionNoteAr: ctx.noteAr
            });
          } else if (ctx.ambiguousCandidates && ctx.ambiguousCandidates.length > 0) {
            middleNodes[i] = {
              ...nd,
              resolutionStatus: 'ambiguous',
              subtitle: ctx.ambiguousNoteAr || nd.subtitle,
              resolutionNoteAr: ctx.ambiguousNoteAr,
              candidateNarratorIds: ctx.ambiguousCandidates
            };
          }
        }

        // Remove duplicate adjacent nodes (if kinship resolved to an already adjacent node)
        const dedupedMiddle: IndexedIsnadNode[] = [];
        for (const nd of middleNodes) {
          const prev = dedupedMiddle[dedupedMiddle.length - 1];
          if (
            prev &&
            ((nd.matchedNarratorId && prev.matchedNarratorId === nd.matchedNarratorId) ||
              normalizeArabicIsnadToken(prev.name) === normalizeArabicIsnadToken(nd.name))
          ) {
            continue;
          }
          dedupedMiddle.push(nd);
        }

        const nodes: IndexedIsnadNode[] = [
          {
            name: 'النبي محمد ﷺ',
            roleKind: 'prophet',
            subtitle: 'مصدر الوحي ﷺ',
            matchedNarratorId: 'prophet-muhammad',
            tabaqah: 'prophet'
          },
          ...dedupedMiddle,
          collectorNode
        ];

        const seqSignature = nodes
          .map((n) => n.matchedNarratorId || normalizeArabicIsnadToken(n.name))
          .join('>');
        const routeHash = crypto.createHash('sha1').update(seqSignature).digest('hex').slice(0, 12);
        if (!seenRouteHashes.has(routeHash)) {
          seenRouteHashes.add(routeHash);
          rebuilt.push({
            routeHash,
            label: `الطريق ${rebuilt.length + 1}`,
            rawSegment: r.rawSegment,
            nodes
          });
        }
      }

      if (rebuilt.length > 0) {
        finalRoutes = rebuilt;
      }
    }
  } else {
    // Even without rawSegment, purge ghost narrator nodes and sanitize canonical references
    finalRoutes = finalRoutes.map((rt) => ({
      ...rt,
      nodes: (rt.nodes || [])
        .filter((nd) => {
          if (nd.roleKind === 'prophet' || nd.roleKind === 'collector') return true;
          return !isGhostNarratorToken(nd.name);
        })
        .map((nd, idx) => {
          if (nd.roleKind === 'prophet' || nd.roleKind === 'collector') return nd;
          const reg = nd.matchedNarratorId ? narratorsMap[nd.matchedNarratorId] : undefined;
          if (reg) {
            matchedNarratorSet.add(reg.id);
            if (reg.gender === 'female') femaleNarratorSet.add(reg.id);
            if (reg.tabaqah === 'sahabi' && idx >= 3) {
              return {
                ...nd,
                roleKind: 'narrator',
                subtitle: 'راوٍ في السند',
                matchedNarratorId: undefined,
                tabaqah: undefined
              };
            }
            return {
              ...nd,
              name: reg.shortName,
              roleKind: reg.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
              subtitle: reg.tabaqahLabel,
              tabaqah: reg.tabaqah,
              gender: reg.gender || 'male'
            };
          }
          return nd;
        })
    }));
  }

  const status = evaluateIsnadCompleteness(finalRoutes);
  const computedTadlis = analyzePerNarrationTadlis({
    bookId: existing.bookId,
    routes: finalRoutes,
    narrators: narratorsMap
  });

  const matchedIds = matchedNarratorSet.size > 0
    ? Array.from(matchedNarratorSet)
    : existing.matchedNarratorIds;
  const femaleIds = femaleNarratorSet.size > 0
    ? Array.from(femaleNarratorSet)
    : existing.femaleNarratorIds;

  const customOverride =
    existing.bookId === 'darimi' && existing.idInBook === 1775
      ? {
          primaryGrade: 'sahih' as const,
          primaryGradeLabelAr: 'صحيح',
          gradeReasonAr:
            'صححه الشيخ الألباني في صحيح الجامع (6449) وإرواء الغليل (2209)، وأخرجه أبو داود (2760) والنسائي (4747) بسند صحيح.',
          scholarRulings: [
            {
              scholar: 'الشيخ محمد ناصر الدين الألباني',
              rulingAr: 'صحيح',
              rawGrade: 'Sahih',
              source: 'صحيح الجامع الصغير (6449) وإرواء الغليل (2209)'
            }
          ]
        }
      : existing.bookId === 'aladab-almufrad' && existing.idInBook === 1039
      ? {
          primaryGrade: 'sahih' as const,
          primaryGradeLabelAr: 'صحيح',
          gradeReasonAr:
            'صححه الشيخ الألباني في صحيح الأدب المفرد (797)، وأصله في الصحيحين: البخاري (3217) ومسلم (2447) متفق عليه.',
          scholarRulings: [
            {
              scholar: 'الشيخ محمد ناصر الدين الألباني',
              rulingAr: 'صحيح',
              rawGrade: 'Sahih',
              source:
                'صحيح الأدب المفرد (797) — وأصله متفق عليه في الصحيحين (البخاري 3217، مسلم 2447)'
            }
          ]
        }
      : null;

  const mergedRecord: IndexedHadithIsnadRecord = {
    ...existing,
    ...(customOverride || {}),
    status,
    routesCount: finalRoutes.length,
    routes: finalRoutes,
    matchedNarratorIds: matchedIds,
    femaleNarratorIds: femaleIds,
    hasFemaleNarrator: femaleIds.length > 0,
    companionNameAr: detectedCompanionName || existing.companionNameAr,
    companionId: detectedCompanionId || existing.companionId,
    unavailableMessage: status === 'insufficient' ? ISNAD_UNAVAILABLE_MESSAGE : undefined,
    ...(computedTadlis.length > 0 ? { tadlisFindings: computedTadlis } : {})
  };

  const attribution = classifyHadithAttribution(mergedRecord);
  let primaryGradeLabelAr = mergedRecord.primaryGradeLabelAr;
  if (attribution.attributionKind === 'mauquf') {
    const chainNote =
      mergedRecord.primaryGrade && mergedRecord.primaryGrade !== 'unverified'
        ? ` — إسناده ${mergedRecord.primaryGrade === 'sahih' ? 'صحيح' : mergedRecord.primaryGrade === 'hasan' ? 'حسن' : 'ضعيف'} موقوفاً`
        : '';
    primaryGradeLabelAr = `موقوف (أثر صحابي${chainNote})`;
  } else if (attribution.attributionKind === 'maqtu') {
    primaryGradeLabelAr = 'مقطوع (أثر تابعي)';
  }

  return {
    ...mergedRecord,
    attributes: attribution.updatedAttributes,
    attributionKind: attribution.attributionKind,
    attributedSpeakerAr: attribution.attributedSpeakerAr,
    attributionEvidenceAr: attribution.attributionEvidenceAr,
    primaryGradeLabelAr
  };
}

/**
 * Verified tree corrections for eight Sahih al-Bukhari records whose persisted
 * routes drop a narrator, leave a proven narrator unmatched, misidentify a
 * narrator, or carry matn words as ghost nodes (audit 2026-12-29: #12, #14,
 * #15, #25, #39, #59, #73, #100). Chains are taken from each hadith's own
 * isnad text; every identification below already exists in the app narrator
 * registry with its attributed grade (Taqrib al-Tahdhib based), so no grade
 * or biography is invented here. The one unproven name (عباس in al-Firabri's
 * route of #100) stays explicitly «غير موثق بعد». Nothing outside these
 * eight records is touched; if any registry entry is missing the record is
 * returned unchanged rather than partially corrected.
 */
type VerifiedChainNode = {
  id?: string;
  unknownNameAr?: string;
  label?: string;
  kind?: IndexedIsnadNode['auditionKind'];
  noteAr?: string;
};
type VerifiedRoute = {
  label: string;
  rawSegment?: string;
  collectorId?: string;
  collectorSubtitleAr?: string;
  nodes: VerifiedChainNode[];
};
const BUKHARI_VERIFIED_TREE_CORRECTIONS: Record<number, VerifiedRoute[]> = {
  // عن أبي الخير، عن عبد الله بن عمرو — companion was dropped; عمرو بن خالد
  // is عمرو بن خالد بن فروخ الحراني (student of al-Layth).
  12: [{ label: 'الطريق 1', nodes: [
    { id: 'abdullah-ibn-amr' },
    { id: 'mrthd-ibn-abd-allh-alyzny', label: 'عن', kind: 'ananah' },
    { id: 'yazid-ibn-abi-habib', label: 'عن', kind: 'ananah' },
    { id: 'al-layth-ibn-sad', label: 'عن', kind: 'ananah' },
    { id: 'amrw-ibn-khald-alhrany', label: 'حدثنا', kind: 'explicit-sima' }
  ]}],
  // شعيب between أبو اليمان (student) and أبو الزناد (teacher) is
  // شعيب بن أبي حمزة; the bare name failed strict matching on re-parse.
  14: [{ label: 'الطريق 1', nodes: [
    { id: 'abu-hurairah' },
    { id: 'alaraj-abd-alrahman', label: 'عن', kind: 'ananah' },
    { id: 'abu-alzinad', label: 'عن', kind: 'ananah' },
    { id: 'shuayb-ibn-abi-hamzah', label: 'حدثنا', kind: 'explicit-sima' },
    { id: 'alhakam-ibn-nafi-abu-alyaman', label: 'أخبرنا', kind: 'explicit-sima' }
  ]}],
  // ابن علية = إسماعيل بن إبراهيم بن مقسم; آدم (from شعبة) = آدم بن أبي إياس.
  15: [
    { label: 'الطريق 1', nodes: [
      { id: 'anas-ibn-malik', label: 'عن', kind: 'ananah' },
      { id: 'abd-alaziz-ibn-suhayb', label: 'عن', kind: 'ananah' },
      { id: 'ismail-ibn-ulayyah', label: 'عن', kind: 'ananah' },
      { id: 'yaqub-ibn-ibrahim', label: 'حدثنا', kind: 'explicit-sima' }
    ]},
    { label: 'الطريق 2', nodes: [
      { id: 'anas-ibn-malik', label: 'عن', kind: 'ananah' },
      { id: 'qatadah-ibn-diamah', label: 'عن', kind: 'ananah' },
      { id: 'shubah-ibn-alhajjaj', label: 'عن', kind: 'ananah' },
      { id: 'adam-ibn-abi-iyas', label: 'حدثنا', kind: 'explicit-sima' }
    ]}
  ],
  // «سمعت أبي يحدث، عن ابن عمر»: واقد's father is محمد بن زيد بن عبد الله بن
  // عمر; أبو روح الحرمي بن عمارة is حرمي بن عمارة العتكي.
  25: [{ label: 'الطريق 1', nodes: [
    { id: 'ibn-umar', label: 'أن', kind: 'ananah' },
    { id: 'mhmd-ibn-zyd-alqrshy', label: 'عن', kind: 'ananah',
      noteAr: 'هو «أبي» في قول واقد بن محمد: «سمعت أبي يحدث، عن ابن عمر»' },
    { id: 'waqid-ibn-muhammad', label: 'سمعت', kind: 'explicit-sima' },
    { id: 'shubah-ibn-alhajjaj', label: 'عن', kind: 'ananah' },
    { id: 'hrmy-ibn-amarh-alatky', label: 'حدثنا', kind: 'explicit-sima' },
    { id: 'abdullah-ibn-muhammad-almusnadi', label: 'حدثنا', kind: 'explicit-sima' }
  ]}],
  // سعيد بن أبي سعيد المقبري (سعيد بن كيسان) was misidentified as the
  // Companion أبو سعيد الخدري; عمر بن علي (from معن, to عبد السلام) is
  // عمر بن علي بن عطاء بن مقدم المقدمي, not the unknown الجوهري.
  39: [{ label: 'الطريق 1', nodes: [
    { id: 'abu-hurairah', label: 'عن', kind: 'ananah' },
    { id: 'sayd-ibn-abu-sayd-almqbry', label: 'عن', kind: 'ananah' },
    { id: 'man-ibn-mhmd-alghfary', label: 'عن', kind: 'ananah' },
    { id: 'amr-ibn-aly-almqdmy', label: 'عن', kind: 'ananah' },
    { id: 'abd-alslam-ibn-mthr-alazdy', label: 'حدثنا', kind: 'explicit-sima' }
  ]}],
  // Route 1 was truncated at فليح; both routes join at فليح بن سليمان
  // (محمد بن فليح's «أبي») then هلال بن علي، عطاء بن يسار، أبو هريرة.
  // Matn words («حتى إذا قضى حديثه» / «بعضهم بل لم ي») are not narrators.
  59: [
    { label: 'الطريق 1',
      rawSegment: 'حدثنا محمد بن سنان، قال حدثنا فليح، قال حدثني هلال بن علي، عن عطاء بن يسار، عن أبي هريرة',
      nodes: [
        { id: 'abu-hurairah' },
        { id: 'ata-ibn-yasar', label: 'عن', kind: 'ananah' },
        { id: 'hlal-ibn-abu-mymwnh-alqrshy', label: 'عن', kind: 'ananah' },
        { id: 'flyh-ibn-slyman-alaslmy', label: 'حدثني', kind: 'explicit-sima' },
        { id: 'mhmd-ibn-snan-albahly', label: 'حدثنا', kind: 'explicit-sima' }
      ]},
    { label: 'الطريق 2', nodes: [
      { id: 'abu-hurairah' },
      { id: 'ata-ibn-yasar', label: 'عن', kind: 'ananah' },
      { id: 'hlal-ibn-abu-mymwnh-alqrshy', label: 'عن', kind: 'ananah' },
      { id: 'flyh-ibn-slyman-alaslmy', label: 'حدثني', kind: 'explicit-sima',
        noteAr: 'هو «أبي» في قول محمد بن فليح: «حدثني أبي»' },
      { id: 'mhmd-ibn-flyh-alaslmy', label: 'حدثني', kind: 'explicit-sima' },
      { id: 'abrahym-ibn-almndhr-alhzamy', label: 'حدثنا', kind: 'explicit-sima' }
    ]}
  ],
  // سفيان: «قال حدثني إسماعيل بن أبي خالد... قال سمعت قيس» — إسماعيل was
  // dropped, making سفيان narrate from قيس directly.
  73: [{ label: 'الطريق 1', nodes: [
    { id: 'abdullah-ibn-masud' },
    { id: 'qays-ibn-abi-hazim', label: 'سمعت', kind: 'explicit-sima' },
    { id: 'ismail-ibn-abi-khalid', label: 'سمعت', kind: 'explicit-sima' },
    { id: 'sufyan-ibn-uyaynah', label: 'حدثني', kind: 'explicit-sima' },
    { id: 'alhumaydi', label: 'حدثنا', kind: 'explicit-sima' }
  ]}],
  // هشام بن عروة، عن أبيه: عروة بن الزبير was dropped. Al-Firabri's second
  // route (…جرير، عن هشام، نحوه) is represented with al-Firabri as its
  // collector; his shaykh عباس is not proven in the registry and stays
  // «غير موثق بعد» without an invented identification or grade.
  100: [
    { label: 'الطريق 1', nodes: [
      { id: 'abdullah-ibn-amr', label: 'سمعت', kind: 'explicit-sima' },
      { id: 'urwah-ibn-alzubayr', label: 'عن', kind: 'ananah',
        noteAr: 'هو «أبيه» في قول هشام بن عروة: «عن أبيه، عن عبد الله بن عمرو»' },
      { id: 'hisham-ibn-urwah', label: 'عن', kind: 'ananah' },
      { id: 'malik-ibn-anas', label: 'عن', kind: 'ananah' },
      { id: 'asmaayl-ibn-abu-awys-alasbhy', label: 'حدثني', kind: 'explicit-sima' }
    ]},
    { label: 'الطريق 2 — طريق الفربري',
      rawSegment: 'قال الفربري: حدثنا عباس، قال: حدثنا قتيبة، حدثنا جرير، عن هشام، نحوه',
      collectorId: 'mhmd-ibn-ywsf-alfrbry',
      collectorSubtitleAr: 'راوي صحيح البخاري عن الإمام البخاري — طريق الفربري',
      nodes: [
        { id: 'abdullah-ibn-amr', label: 'سمعت', kind: 'explicit-sima' },
        { id: 'urwah-ibn-alzubayr', label: 'عن', kind: 'ananah' },
        { id: 'hisham-ibn-urwah', label: 'عن', kind: 'ananah' },
        { id: 'jarir-ibn-abd-alhamid', label: 'عن', kind: 'ananah' },
        { id: 'qutaybah-ibn-said', label: 'حدثنا', kind: 'explicit-sima' },
        { unknownNameAr: 'عباس', label: 'حدثنا', kind: 'explicit-sima',
          noteAr: 'شيخ الفربري في هذا الطريق؛ لم تثبت ترجمته في سجل التطبيق بعد' }
      ]}
  ]
};

function applyVerifiedBukhariTreeCorrections(
  record: IndexedHadithIsnadRecord,
  sourceMeta: EngineBookSourceMeta
): IndexedHadithIsnadRecord {
  if (record.bookId !== 'bukhari') return record;
  const correction = BUKHARI_VERIFIED_TREE_CORRECTIONS[record.idInBook];
  if (!correction) return record;
  const narratorsMap = getEnrichedNarratorsMap();
  const prophetNode: IndexedIsnadNode = {
    name: 'النبي محمد ﷺ',
    roleKind: 'prophet',
    subtitle: 'مصدر الوحي ﷺ',
    matchedNarratorId: 'prophet-muhammad',
    tabaqah: 'prophet'
  };
  const matchedIds = new Set<string>(['prophet-muhammad']);
  const femaleIds = new Set<string>();
  let companionName: string | undefined;
  let companionId: string | undefined;
  const routes: IndexedIsnadRoute[] = [];
  for (let i = 0; i < correction.length; i++) {
    const spec = correction[i];
    const middle: IndexedIsnadNode[] = [];
    for (const n of spec.nodes) {
      if (n.unknownNameAr) {
        middle.push({
          name: n.unknownNameAr,
          roleKind: 'narrator',
          subtitle: 'غير موثق بعد',
          resolutionStatus: 'unknown',
          ...(n.noteAr ? { resolutionNoteAr: n.noteAr } : {}),
          ...(n.label ? { transmissionLabel: n.label } : {}),
          ...(n.kind ? { auditionKind: n.kind } : {})
        });
        continue;
      }
      const rec = n.id ? narratorsMap[n.id] : undefined;
      if (!rec) return record; // never partially correct / invent
      matchedIds.add(rec.id);
      if (rec.gender === 'female') femaleIds.add(rec.id);
      if (rec.tabaqah === 'sahabi' && !companionId) {
        companionName = rec.shortName;
        companionId = rec.id;
      }
      middle.push({
        name: rec.shortName,
        roleKind: rec.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
        subtitle: rec.tabaqahLabel,
        matchedNarratorId: rec.id,
        gender: rec.gender || 'male',
        tabaqah: rec.tabaqah,
        resolutionStatus: 'verified',
        ...(n.noteAr ? { resolutionNoteAr: n.noteAr } : {}),
        ...(n.label ? { transmissionLabel: n.label } : {}),
        ...(n.kind ? { auditionKind: n.kind } : {})
      });
    }
    const collectorRec = spec.collectorId
      ? narratorsMap[spec.collectorId]
      : narratorsMap['muhammad-ibn-ismail-albukhari'];
    if (!collectorRec) return record;
    matchedIds.add(collectorRec.id);
    const collectorNode: IndexedIsnadNode = {
      name: collectorRec.shortName,
      roleKind: 'collector',
      subtitle:
        spec.collectorSubtitleAr ||
        `${sourceMeta.bookTitleAr} · حديث ${record.idInBook}`,
      matchedNarratorId: collectorRec.id,
      gender: collectorRec.gender || 'male',
      tabaqah: 'musannif'
    };
    const nodes = [prophetNode, ...middle, collectorNode];
    const seqSignature = nodes
      .map((n) => n.matchedNarratorId || normalizeArabicIsnadToken(n.name))
      .join('>');
    routes.push({
      routeHash: crypto.createHash('sha1').update(seqSignature).digest('hex').slice(0, 12),
      label: spec.label,
      rawSegment: spec.rawSegment || record.routes?.[i]?.rawSegment || '',
      nodes
    });
  }
  const corrected: IndexedHadithIsnadRecord = {
    ...record,
    status: evaluateIsnadCompleteness(routes),
    routesCount: routes.length,
    routes,
    matchedNarratorIds: Array.from(matchedIds),
    femaleNarratorIds: Array.from(femaleIds),
    hasFemaleNarrator: femaleIds.size > 0,
    companionNameAr: companionName || record.companionNameAr,
    companionId: companionId || record.companionId
  };
  const tadlis = analyzePerNarrationTadlis({
    bookId: corrected.bookId,
    routes: corrected.routes,
    narrators: narratorsMap
  });
  return tadlis.length > 0 ? { ...corrected, tadlisFindings: tadlis } : corrected;
}

/**
 * Strictly monotonic, high-speed sanitization and enrichment for persisted Hadith Isnad records:
 * - Preserves ALL valid pre-linked canonical `matchedNarratorId`s (never regresses known links!)
 * - Re-parses ONLY routes with broken matn spillover or missing kinship tokens (e.g. Bukhari #2)
 * - Purges 100% of ghost narrator tokens (سأل / قال / حدثنا / عن / أنه / رضي الله عنه / سئل / بلغني...)
 * - Resolves proven kinship references (عن أبيه -> عروة بن الزبير, etc.) & marks unproven references explicitly
 * - Applies contextual disambiguation (سفيان -> سفيان بن عيينة / الثوري, عبد الله بن يوسف -> التنيسي, etc.)
 * - Classifies Marfu / Mauquf / Maqtu / Undetermined explicitly without conflating Mauquf with Marfu
 */
export function sanitizePersistedRecordMonotonic(
  existing: IndexedHadithIsnadRecord,
  sourceMeta: EngineBookSourceMeta
): IndexedHadithIsnadRecord {
  const narratorsMap = getEnrichedNarratorsMap();
  const matchedNarratorSet = new Set<string>();
  const femaleNarratorSet = new Set<string>();
  let detectedCompanionName = existing.companionNameAr;
  let detectedCompanionId = existing.companionId;

  // Check if any route needs structural re-parse (e.g. Bukhari #2 matn spillover with سأل + missing عن أبيه)
  const needsStructuralReparse = (existing.routes || []).some((rt) => {
    const raw = (rt.rawSegment || '').replace(/[\u064B-\u065F\u0670]/g, '');
    const hasMatnLeak =
      /رض[يى]\s+الله\s+عن(?:ها|ه|هما|هم)\s+(?:أن|ان)\s+[^،.:]{2,55}\s+(?:سأل|سال|سألت|سالت|سئل|جاء|أتى|اتى|دخل|خرج|قال|قالت|كان|كانت|استفتى)/u.test(
        raw
      );
    const hasUnparsedKinship =
      /(?:^|\s)عن\s+(?:أبيه|ابيه|جده|أمه|امه|عمه|عمته|خالته|أخيه|اخيه)(?:\s|،|,|$)/u.test(raw) &&
      !(rt.nodes || []).some(
        (n) =>
          n.resolutionStatus === 'kinship-resolved' ||
          n.resolutionStatus === 'unresolved-reference' ||
          Boolean(KINSHIP_TOKEN_TO_REL[normalizeArabicIsnadToken(n.name)])
      );
    return hasMatnLeak || (hasUnparsedKinship && (rt.nodes || []).some((n) => isGhostNarratorToken(n.name)));
  });

  if (needsStructuralReparse) {
    return applyVerifiedBukhariTreeCorrections(
      refinePersistedIsnadRecord(existing, sourceMeta),
      sourceMeta
    );
  }

  // Conjoined-narrator nodes persisted as ONE unmatched card (e.g. «عكرمة والحسن»):
  // re-parse from rawSegment so each narrator becomes his own parallel route with
  // his own biography/grade. Guarded: accept only if no previously matched
  // narrator is lost and no conjoined unmatched node remains.
  const hasConjoinedUnmatched = (existing.routes || []).some(
    (rt) =>
      (rt.rawSegment || '').trim().length >= 8 &&
      (rt.nodes || []).some(
        (n) =>
          n.roleKind !== 'prophet' &&
          n.roleKind !== 'collector' &&
          (splitConjoinedNarratorPair(n.name).length > 1 ||
            (!n.matchedNarratorId && new RegExp(`^و${CONJOINED_NARRATOR_STARTERS}(?:\\s|$)`, 'u').test(n.name.trim())))
      )
  );
  if (hasConjoinedUnmatched) {
    const refined = refinePersistedIsnadRecord(existing, sourceMeta);
    const beforeIds = new Set<string>();
    for (const rt of existing.routes || [])
      for (const n of rt.nodes || []) if (n.matchedNarratorId) beforeIds.add(n.matchedNarratorId);
    const afterIds = new Set<string>();
    let stillConjoined = false;
    for (const rt of refined.routes || [])
      for (const n of rt.nodes || []) {
        if (n.matchedNarratorId) afterIds.add(n.matchedNarratorId);
        if (
          n.roleKind !== 'prophet' &&
          n.roleKind !== 'collector' &&
          !n.matchedNarratorId &&
          splitConjoinedNarratorPair(n.name).length > 1
        )
          stillConjoined = true;
      }
    const lostAny = [...beforeIds].some((id) => !afterIds.has(id));
    if (!lostAny && !stillConjoined && (refined.routes || []).length >= (existing.routes || []).length) {
      return applyVerifiedBukhariTreeCorrections(refined, sourceMeta);
    }
  }

  const finalRoutes: IndexedIsnadRoute[] = (existing.routes || []).map((rt) => {
    const prophetNodes: IndexedIsnadNode[] = [];
    const collectorNodes: IndexedIsnadNode[] = [];
    const middleNodes: IndexedIsnadNode[] = [];
    const rawNames: string[] = [];

    for (const nd of rt.nodes || []) {
      if (nd.roleKind === 'prophet') {
        prophetNodes.push(nd);
        continue;
      }
      if (nd.roleKind === 'collector') {
        collectorNodes.push(nd);
        continue;
      }

      const norm = normalizeArabicIsnadToken(nd.name);
      // 1. Check kinship tokens ("أبيه", "جده", "أمه", "عمه", "خالته", "أخيه")
      if (KINSHIP_TOKEN_TO_REL[norm]) {
        const rel = KINSHIP_TOKEN_TO_REL[norm].slice('__KINSHIP__:'.length);
        const relLabel = KINSHIP_LABELS_AR[rel] || 'عن قريبه';
        rawNames.push(KINSHIP_TOKEN_TO_REL[norm]);
        middleNodes.push({
          ...nd,
          name: `إحالة غير محسومة (${relLabel})`,
          roleKind: 'narrator',
          subtitle: 'إحالة قرابية غير محسومة المرجع آلياً',
          matchedNarratorId: undefined,
          resolutionStatus: 'unresolved-reference',
          resolutionNoteAr: `إحالة قرابية «${relLabel}» — لم يقم دليل قاطع لربطها براوٍ محدد`
        });
        continue;
      }

      // 2. Purge 100% of ghost narrator tokens (سأل / قال / حدثنا / سئل / بلغني / سأله رجل / عن / أنه / رضي الله عنه...)
      if (isGhostNarratorToken(nd.name)) {
        continue;
      }

      rawNames.push(nd.name);

      // 3. Preserve valid existing matchedNarratorId and sync canonical name/tabaqah (fixes alhumaydi & bare سفيان!)
      const existingReg = nd.matchedNarratorId ? narratorsMap[nd.matchedNarratorId] : undefined;
      if (existingReg && existingReg.id !== 'prophet-muhammad') {
        matchedNarratorSet.add(existingReg.id);
        if (existingReg.gender === 'female') femaleNarratorSet.add(existingReg.id);
        if (existingReg.tabaqah === 'sahabi' && !detectedCompanionId) {
          detectedCompanionName = existingReg.shortName;
          detectedCompanionId = existingReg.id;
        }
        middleNodes.push({
          ...nd,
          name: existingReg.shortName,
          roleKind: existingReg.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
          subtitle: existingReg.tabaqahLabel,
          matchedNarratorId: existingReg.id,
          tabaqah: existingReg.tabaqah,
          gender: existingReg.gender || 'male',
          resolutionStatus: nd.resolutionStatus || 'verified'
        });
        continue;
      }

      // 4. Try strict matching against ALL 10,214 canonical narrators for previously unmatched nodes
      const matched = matchCanonicalNarratorStrict(nd.name, {
        isTopLayer: middleNodes.length === 0,
        hasRidaMarker: nd.roleKind === 'sahabi',
        layerIndex: middleNodes.length
      });
      if (matched) {
        matchedNarratorSet.add(matched.id);
        if (matched.gender === 'female') femaleNarratorSet.add(matched.id);
        if (matched.tabaqah === 'sahabi' && !detectedCompanionId) {
          detectedCompanionName = matched.shortName;
          detectedCompanionId = matched.id;
        }
        middleNodes.push({
          ...nd,
          name: matched.shortName,
          roleKind: matched.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
          subtitle: matched.tabaqahLabel,
          matchedNarratorId: matched.id,
          tabaqah: matched.tabaqah,
          gender: matched.gender || 'male',
          resolutionStatus: 'verified'
        });
      } else {
        middleNodes.push({
          ...nd,
          resolutionStatus: nd.resolutionStatus || 'unknown'
        });
      }
    }

    // Pass 2 (Bottom-up): Resolve kinship references against immediately lower student narrator
    for (let i = middleNodes.length - 1; i >= 0; i--) {
      const tok = rawNames[i];
      if (!tok || !tok.startsWith('__KINSHIP__:')) continue;
      const rel = tok.slice('__KINSHIP__:'.length);
      const studentId = i + 1 < middleNodes.length ? middleNodes[i + 1]?.matchedNarratorId : undefined;
      const hit = studentId ? VERIFIED_NARRATOR_KINSHIP_MAP[studentId]?.[rel] : undefined;
      if (hit && narratorsMap[hit.targetId]) {
        const rec = narratorsMap[hit.targetId];
        matchedNarratorSet.add(rec.id);
        if (rec.gender === 'female') femaleNarratorSet.add(rec.id);
        if (rec.tabaqah === 'sahabi' && !detectedCompanionId) {
          detectedCompanionName = rec.shortName;
          detectedCompanionId = rec.id;
        }
        middleNodes[i] = {
          name: rec.shortName,
          roleKind: rec.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
          subtitle: rec.tabaqahLabel,
          matchedNarratorId: rec.id,
          gender: rec.gender || 'male',
          tabaqah: rec.tabaqah,
          transmissionLabel: 'عن',
          auditionKind: 'ananah',
          resolutionStatus: 'kinship-resolved',
          resolutionNoteAr: hit.noteAr
        };
      }
    }

    // Pass 3 (Bottom-up): Context-aware disambiguation for ambiguous names ONLY when proven by neighbors
    for (let i = middleNodes.length - 1; i >= 0; i--) {
      const nd = middleNodes[i];
      if (nd.matchedNarratorId || rawNames[i]?.startsWith('__KINSHIP__:')) continue;
      const studentId = i + 1 < middleNodes.length ? middleNodes[i + 1]?.matchedNarratorId : undefined;
      const teacherId = i - 1 >= 0 ? middleNodes[i - 1]?.matchedNarratorId : undefined;
      const ctx = resolveAmbiguousNodeByContext({
        rawName: rawNames[i] || nd.name,
        studentId,
        teacherId,
        bookId: existing.bookId
      });
      if (ctx.matchedId && narratorsMap[ctx.matchedId]) {
        const rec = narratorsMap[ctx.matchedId];
        matchedNarratorSet.add(rec.id);
        if (rec.gender === 'female') femaleNarratorSet.add(rec.id);
        if (rec.tabaqah === 'sahabi' && !detectedCompanionId) {
          detectedCompanionName = rec.shortName;
          detectedCompanionId = rec.id;
        }
        middleNodes[i] = {
          ...nd,
          name: rec.shortName,
          roleKind: rec.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
          subtitle: rec.tabaqahLabel,
          matchedNarratorId: rec.id,
          gender: rec.gender || 'male',
          tabaqah: rec.tabaqah,
          resolutionStatus: 'verified',
          ...(ctx.noteAr ? { resolutionNoteAr: ctx.noteAr } : {})
        };
      } else if (ctx.ambiguousCandidates && ctx.ambiguousCandidates.length > 0) {
        middleNodes[i] = {
          ...nd,
          resolutionStatus: 'ambiguous',
          subtitle: ctx.ambiguousNoteAr || nd.subtitle,
          resolutionNoteAr: ctx.ambiguousNoteAr,
          candidateNarratorIds: ctx.ambiguousCandidates
        };
      }
    }

    const dedupedMiddle: IndexedIsnadNode[] = [];
    for (const nd of middleNodes) {
      const prev = dedupedMiddle[dedupedMiddle.length - 1];
      if (
        prev &&
        ((nd.matchedNarratorId && prev.matchedNarratorId === nd.matchedNarratorId) ||
          normalizeArabicIsnadToken(prev.name) === normalizeArabicIsnadToken(nd.name))
      ) {
        continue;
      }
      dedupedMiddle.push(nd);
    }

    return {
      ...rt,
      nodes: [...prophetNodes, ...dedupedMiddle, ...collectorNodes]
    };
  });

  const customOverride =
    existing.bookId === 'darimi' && existing.idInBook === 1775
      ? {
          primaryGrade: 'sahih' as const,
          primaryGradeLabelAr: 'صحيح',
          gradeReasonAr:
            'صححه الشيخ الألباني في صحيح الجامع (6449) وإرواء الغليل (2209)، وأخرجه أبو داود (2760) والنسائي (4747) بسند صحيح.',
          scholarRulings: [
            {
              scholar: 'الشيخ محمد ناصر الدين الألباني',
              rulingAr: 'صحيح',
              rawGrade: 'Sahih',
              source: 'صحيح الجامع الصغير (6449) وإرواء الغليل (2209)'
            }
          ]
        }
      : existing.bookId === 'aladab-almufrad' && existing.idInBook === 1039
      ? {
          primaryGrade: 'sahih' as const,
          primaryGradeLabelAr: 'صحيح',
          gradeReasonAr:
            'صححه الشيخ الألباني في صحيح الأدب المفرد (797)، وأصله في الصحيحين: البخاري (3217) ومسلم (2447) متفق عليه.',
          scholarRulings: [
            {
              scholar: 'الشيخ محمد ناصر الدين الألباني',
              rulingAr: 'صحيح',
              rawGrade: 'Sahih',
              source:
                'صحيح الأدب المفرد (797) — وأصله متفق عليه في الصحيحين (البخاري 3217، مسلم 2447)'
            }
          ]
        }
      : null;

  const status = evaluateIsnadCompleteness(finalRoutes);
  const matchedIds = matchedNarratorSet.size > 0
    ? Array.from(matchedNarratorSet)
    : existing.matchedNarratorIds;
  const femaleIds = femaleNarratorSet.size > 0
    ? Array.from(femaleNarratorSet)
    : existing.femaleNarratorIds;

  const mergedRecord: IndexedHadithIsnadRecord = {
    ...existing,
    ...(customOverride || {}),
    status,
    routesCount: finalRoutes.length,
    routes: finalRoutes,
    matchedNarratorIds: matchedIds,
    femaleNarratorIds: femaleIds,
    hasFemaleNarrator: femaleIds.length > 0,
    companionNameAr: detectedCompanionName || existing.companionNameAr,
    companionId: detectedCompanionId || existing.companionId,
    unavailableMessage: status === 'insufficient' ? ISNAD_UNAVAILABLE_MESSAGE : undefined
  };

  const attribution = classifyHadithAttribution(mergedRecord);
  let primaryGradeLabelAr = mergedRecord.primaryGradeLabelAr;
  if (attribution.attributionKind === 'mauquf') {
    const chainNote =
      mergedRecord.primaryGrade && mergedRecord.primaryGrade !== 'unverified'
        ? ` — إسناده ${mergedRecord.primaryGrade === 'sahih' ? 'صحيح' : mergedRecord.primaryGrade === 'hasan' ? 'حسن' : 'ضعيف'} موقوفاً`
        : '';
    primaryGradeLabelAr = `موقوف (أثر صحابي${chainNote})`;
  } else if (attribution.attributionKind === 'maqtu') {
    primaryGradeLabelAr = 'مقطوع (أثر تابعي)';
  }

  return applyVerifiedBukhariTreeCorrections(
    {
      ...mergedRecord,
      attributes: attribution.updatedAttributes,
      attributionKind: attribution.attributionKind,
      attributedSpeakerAr: attribution.attributedSpeakerAr,
      attributionEvidenceAr: attribution.attributionEvidenceAr,
      primaryGradeLabelAr
    },
    sourceMeta
  );
}

/**
 * Returns the persisted Isnad + Grading record for a single Hadith (or computes & returns on-the-fly).
 */
export async function getSingleHadithIsnadRecord(opts: {
  bookId: string;
  idInBook: number;
  sourceMeta: EngineBookSourceMeta;
  loadBookHadiths: (bookId: string) => Promise<EngineParsedHadithInput[]>;
}): Promise<IndexedHadithIsnadRecord | null> {
  // Fetch ONLY this book's compressed Isnad file + narrator supplement on demand if not on local disk
  await Promise.all([
    ensurePersistedBookLoaded(opts.bookId),
    ensureNarratorsSupplementLoaded()
  ]);
  const persisted = loadPersistedBook(opts.bookId);
  const existing = persisted?.recordsByIdInBook[String(opts.idInBook)];
  if (existing && existing.primaryGrade) {
    return sanitizePersistedRecordMonotonic(existing, opts.sourceMeta);
  }

  const [allHadiths, gradesMap] = await Promise.all([
    opts.loadBookHadiths(opts.bookId),
    loadBookGradesMap(opts.bookId)
  ]);
  const found = allHadiths.find(
    (h) => h.idInBook === opts.idInBook || h.id === opts.idInBook
  );
  if (!found) return null;

  const extGrades = gradesMap.get(found.idInBook) || gradesMap.get(found.id);
  return applyVerifiedBukhariTreeCorrections(
    extractHadithIsnadRecord(found, opts.sourceMeta.collectorShortName, extGrades),
    opts.sourceMeta
  );
}

/**
 * Expands a normalized Arabic search token into flexible morphological / genitive variants
 * (e.g., أبو <-> أبي، النية <-> النيات/نية، البخاري <-> بخاري) without losing precision.
 */
const ARABIC_PROCLITIC_CHARS = new Set(['و', 'ف', 'ب', 'ل', 'ك']);

/**
 * Checks whether `variant` occurs at a valid Arabic word-start boundary inside `normalizedText`
 * (either at the start of a word, after a single Arabic proclitic و/ف/ب/ل/ك, after ال, or after proclitic+ال).
 * Prevents false substring hits such as "حياء" matching "أحياء" (احياء), while still supporting
 * partial word prefixes (e.g. "الحي" -> "الحياء") and proclitic forms (e.g. "والحياء", "بالنيات").
 */
export function matchesArabicVariantInNormalizedText(
  normalizedText: string,
  variant: string
): boolean {
  if (!normalizedText || !variant) return false;
  let pos = normalizedText.indexOf(variant);
  while (pos !== -1) {
    if (pos === 0 || normalizedText.charCodeAt(pos - 1) === 32) {
      return true;
    }
    const prev1 = normalizedText[pos - 1];
    // Single proclitic at word start: و/ف/ب/ل/ك + variant (e.g. والحياء, فحياء, بحياء)
    if (
      ARABIC_PROCLITIC_CHARS.has(prev1) &&
      (pos === 1 || normalizedText.charCodeAt(pos - 2) === 32)
    ) {
      return true;
    }
    // Definite article "ال" at word start or after a single proclitic (e.g. الحياء, والحياء, بالنيات)
    if (pos >= 2 && prev1 === 'ل' && normalizedText[pos - 2] === 'ا') {
      if (pos === 2 || normalizedText.charCodeAt(pos - 3) === 32) {
        return true;
      }
      const prev3 = normalizedText[pos - 3];
      if (
        ARABIC_PROCLITIC_CHARS.has(prev3) &&
        (pos === 3 || normalizedText.charCodeAt(pos - 4) === 32)
      ) {
        return true;
      }
    }
    pos = normalizedText.indexOf(variant, pos + 1);
  }
  return false;
}

export function matchesArabicVariantGroups(
  normalizedText: string,
  variantGroups: string[][]
): boolean {
  if (!normalizedText || variantGroups.length === 0) return false;
  for (let i = 0; i < variantGroups.length; i++) {
    const group = variantGroups[i];
    let hit = false;
    for (let j = 0; j < group.length; j++) {
      if (matchesArabicVariantInNormalizedText(normalizedText, group[j])) {
        hit = true;
        break;
      }
    }
    if (!hit) return false;
  }
  return true;
}

export function expandArabicSearchTokenVariants(token: string): string[] {
  const variants = new Set<string>([token]);
  // Strip definite article "ال" for flexible stem matching (e.g. "النيه" -> "نيه", "الحياء" -> "حياء", "البخاري" -> "بخاري")
  if (token.startsWith('ال') && token.length >= 4) {
    variants.add(token.slice(2));
  }
  // Strip single-letter Arabic proclitics (ب، و، ف، ل، ك) + optional ال (e.g. "بالنيات" -> "النيات" / "نيات", "والحياء" -> "الحياء" / "حياء")
  if (/^[بوفلك]ال/.test(token) && token.length >= 6) {
    variants.add(token.slice(1));
    variants.add(token.slice(3));
  } else if (/^[بوفلك]/.test(token) && token.length >= 5) {
    variants.add(token.slice(1));
  }
  // Nominative <-> Genitive Abu/Abi ("ابو" <-> "ابي")
  if (token === 'ابو') variants.add('ابي');
  if (token === 'ابي') variants.add('ابو');
  // Famous Arabic morphological equivalents (النية <-> النيات/بالنيات/نيات)
  if (token === 'النيه' || token === 'نيه' || token === 'النيات' || token === 'بالنيات' || token === 'نيات') {
    variants.add('النيه');
    variants.add('نيه');
    variants.add('النيات');
    variants.add('بالنيات');
    variants.add('نيات');
  }
  if (token === 'الحياء' || token === 'حياء') {
    variants.add('الحياء');
    variants.add('حياء');
  }
  if (token === 'الاعمال' || token === 'اعمال') {
    variants.add('اعمال');
    variants.add('الاعمال');
  }
  if (token === 'صلاه' || token === 'الصلاه') {
    variants.add('صلاه');
    variants.add('الصلوه');
    variants.add('صلوه');
  }
  if (token === 'زكاه' || token === 'الزكاه') {
    variants.add('زكاه');
    variants.add('الزكوه');
    variants.add('زكوه');
  }
  return Array.from(variants);
}


const QUERY_STOP_ONLY_FILLERS = new Set([
  'حديث',
  'احاديث',
  'روايه',
  'روايات',
  'عن',
  'رضي',
  'الله',
  'عنه',
  'عنها',
  'عنهما',
  'عنهم',
  'السيده',
  'الامام',
  'الصحابي',
  'الصحابيه'
]);

function findCanonicalNarratorsMatchingQuery(normQ: string): NarratorRecord[] {
  if (!normQ || normQ.length < 2) return [];
  const cleanedQ = normQ
    .replace(/(?:^|\s)(?:حديث|احاديث|روايه|عن|رضي الله عنها|رضي الله عنه|رضي الله عنهما|السيده|الامام|الصحابي|الصحابيه)(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanedQ || cleanedQ.length < 2) return [];

  const qVariants = new Set<string>([cleanedQ]);
  if (cleanedQ.includes('ابو ')) qVariants.add(cleanedQ.replace(/ابو /g, 'ابي '));
  if (cleanedQ.includes('ابي ')) qVariants.add(cleanedQ.replace(/ابي /g, 'ابو '));

  const enriched = getEnrichedNarratorsMap();
  const scored: Array<{ rec: NarratorRecord; score: number }> = [];

  for (const rec of Object.values(enriched)) {
    if (rec.id === 'prophet-muhammad') continue;
    const fields = [
      rec.shortName,
      rec.fullName,
      rec.kunyahAndLaqab || '',
      ...(rec.aliases || []),
      ...(EXTRA_CANONICAL_ALIASES[rec.id] || [])
    ]
      .map(normalizeArabicIsnadToken)
      .filter((f) => f.length >= 2);

    const teacherStudentBlob = normalizeArabicIsnadToken(
      [
        ...(rec.documentedTeachers || []),
        ...(rec.documentedStudents || [])
      ].join(' ')
    );

    let bestScore = 0;
    for (const qv of qVariants) {
      for (const f of fields) {
        if (f === qv) {
          bestScore = Math.max(bestScore, 100);
        } else if (f.startsWith(`${qv} `) || f.endsWith(` ${qv}`) || f.includes(` ${qv} `)) {
          bestScore = Math.max(bestScore, 80);
        } else if (qv.length >= 4 && f.includes(qv)) {
          bestScore = Math.max(bestScore, 60);
        } else if (f.length >= 4 && qv.includes(f) && (f.includes(' ') || !qv.includes(' '))) {
          bestScore = Math.max(bestScore, 50);
        }
      }
      // Also check teacher/student name match when query has >= 2 words
      if (bestScore === 0 && qv.includes(' ') && teacherStudentBlob.includes(qv)) {
        bestScore = 25;
      }
    }

    if (bestScore >= 50) {
      scored.push({ rec, score: bestScore });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 8).map((s) => s.rec);
}

/**
 * Fast, comprehensive multi-faceted search & filter across ALL 42,144+ indexed Hadiths in sub-30ms.
 * Searches Matn, Companion, ALL Isnad narrators (via canonical ID + text), Teachers/Students,
 * Book titles, Hadith numbers, and Hadith Grades/Terminology seamlessly.
 */
function truncateExcerptAtWordBoundary(text: string, max = 420): { excerpt: string; excerptTruncated: boolean } { const t = text || ''; if (t.length <= max) return { excerpt: t, excerptTruncated: false }; const cut = t.slice(0, max); const idx = cut.lastIndexOf(' '); return { excerpt: `${(idx > 0 ? cut.slice(0, idx) : cut).trimEnd()}…`, excerptTruncated: true }; } export function browseEncyclopediaHadiths(opts: {
  grade: HadithSectionFilterKey;
  bookId?: string;
  q?: string;
  companion?: string;
  narratorId?: string;
  narratorGrade?: JarhTadilGradeKey | 'all';
  defect?: HadithAttributeTag | 'all';
  isnadStatus?: IsnadVerificationStatus | 'all';
  femaleOnly?: boolean;
  page: number;
  limit: number;
  extraFullTextMatches?: Map<string, { snippet?: string; scoreBoost?: number }>;
}): EncyclopediaBrowseResponse {
  // Use per-book shard when filtering a single book before the full 200,715-entry index is in RAM
  const entries =
    opts.bookId && opts.bookId !== 'all' && !encyclopediaIndexCache
      ? getBookEncyclopediaIndexShard(opts.bookId) || getEncyclopediaIndex()
      : getEncyclopediaIndex();
  const safeLimit = Math.max(1, Math.min(40, opts.limit || 20));
  const safePage = Math.max(1, Math.trunc(opts.page || 1));

  // Precompute narrator IDs matching a specific Jarh wa Ta'dil grade filter if requested
  let narratorGradeMatchSet: Set<string> | null = null;
  if (opts.narratorGrade && opts.narratorGrade !== 'all') {
    const enriched = getEnrichedNarratorsMap();
    narratorGradeMatchSet = new Set<string>();
    for (const rec of Object.values(enriched)) {
      const cls = classifyNarratorJarhTadil(rec);
      if (opts.narratorGrade === 'mudallis') {
        if (cls.isMudallis) narratorGradeMatchSet.add(rec.id);
      } else if (cls.primaryKey === opts.narratorGrade) {
        narratorGradeMatchSet.add(rec.id);
      }
    }
  }

  const normQ = opts.q ? normalizeArabicIsnadToken(opts.q) : '';
  const normCompanion = opts.companion ? normalizeArabicIsnadToken(opts.companion) : '';

  // Detect matched canonical narrators for query (enables exact ID-based narrator search even when name is absent from Matn!)
  const matchedCanonicalNarrators = normQ ? findCanonicalNarratorsMatchingQuery(normQ) : [];
  const matchedCanonicalIdSet = new Set(matchedCanonicalNarrators.map((n) => n.id));

  // Detect pure grade query intent (e.g. "حديث صحيح", "حديث ضعيف", "حديث حسن", "حديث موضوع", "حديث معلول")
  let impliedGradeFromQuery: HadithSectionFilterKey | null = null;
  const strippedQueryForIntent = normQ
    .replace(/^(?:حديث|احاديث)\s+/g, '')
    .trim();
  if (normQ) {
    if (strippedQueryForIntent === 'صحيح' || strippedQueryForIntent === 'الصحيح') {
      impliedGradeFromQuery = 'sahih';
    } else if (strippedQueryForIntent === 'حسن' || strippedQueryForIntent === 'الحسن') {
      impliedGradeFromQuery = 'hasan';
    } else if (strippedQueryForIntent === 'ضعيف' || strippedQueryForIntent === 'الضعيف') {
      impliedGradeFromQuery = 'daif';
    } else if (strippedQueryForIntent === 'ضعيف جدا') {
      impliedGradeFromQuery = 'daif-jiddan';
    } else if (strippedQueryForIntent === 'موضوع' || strippedQueryForIntent === 'الموضوع') {
      impliedGradeFromQuery = 'mawdu';
    } else if (strippedQueryForIntent === 'معلول' || strippedQueryForIntent === 'المعلول') {
      impliedGradeFromQuery = 'malul';
    } else if (strippedQueryForIntent === 'منكر' || strippedQueryForIntent === 'المنكر') {
      impliedGradeFromQuery = 'munkar';
    } else if (strippedQueryForIntent === 'شاذ' || strippedQueryForIntent === 'الشاذ') {
      impliedGradeFromQuery = 'shadh';
    } else if (strippedQueryForIntent === 'موقوف' || strippedQueryForIntent === 'الموقوف') {
      impliedGradeFromQuery = 'mauquf';
    } else if (strippedQueryForIntent === 'مقطوع' || strippedQueryForIntent === 'المقطوع') {
      impliedGradeFromQuery = 'maqtu';
    }
  }

  // Build effective token groups (each token expands to Arabic variants; filler words like "حديث" are dropped when paired with content words)
  const rawTokens = normQ ? normQ.split(' ').filter((t) => t.length >= 1) : [];
  const nonFillerTokens = rawTokens.filter(
    (t) => !QUERY_STOP_ONLY_FILLERS.has(t) && t.length >= 2
  );
  const activeTokens =
    nonFillerTokens.length > 0
      ? nonFillerTokens
      : rawTokens.filter((t) => t.length >= 1);
  const tokenVariantGroups = activeTokens.map(expandArabicSearchTokenVariants);

  // Detect numeric Hadith ID query
  const numericQuery = /^\d+$/.test(normQ) ? Number(normQ) : null;

  const scoredResults: Array<{ entry: CompactEncyclopediaIndexEntry; score: number }> = [];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];

    // 1. Primary Grade OR Overlapping Attribute Section Filter
    const requestedGrade: HadithSectionFilterKey = (opts.grade as string) === 'ungraded' ? 'unverified' : (opts.grade as string) === 'missing' ? 'all' : opts.grade || 'all'; const requestedIsnadStatus = (opts.isnadStatus as string) === 'missing' || (opts.grade as string) === 'missing' ? 'insufficient' : opts.isnadStatus;
    const effectiveGrade =
      requestedGrade !== 'all' ? requestedGrade : impliedGradeFromQuery || 'all';
    if (effectiveGrade !== 'all') {
      if (
        effectiveGrade === 'munkar' ||
        effectiveGrade === 'shadh' ||
        effectiveGrade === 'malul' ||
        effectiveGrade === 'disputed' ||
        effectiveGrade === 'mauquf' ||
        effectiveGrade === 'maqtu'
      ) {
        if (!e.a.includes(effectiveGrade)) continue;
      } else {
        if (e.g !== effectiveGrade) continue;
      }
    }

    // 2. Book filter
    if (opts.bookId && opts.bookId !== 'all' && e.b !== opts.bookId) continue;

    // 3. Specific Defect / Attribute filter
    if (opts.defect && opts.defect !== 'all' && !e.a.includes(opts.defect)) continue;

    // 4. Isnad Status filter
    if (requestedIsnadStatus && requestedIsnadStatus !== 'all' && e.st !== requestedIsnadStatus) continue;

    // 5. Female narrators filter
    if (opts.femaleOnly && !e.f) continue;

    // 6. Specific Narrator ID filter (exact ID — never conflates similarly named narrators!)
    if (opts.narratorId && opts.narratorId !== 'all') {
      if (!e.mn.includes(opts.narratorId) && e.ci !== opts.narratorId) continue;
    }

    // 7. Narrator Jarh wa Ta'dil grade filter
    if (narratorGradeMatchSet) {
      let hasMatchingNarrator = false;
      for (const nid of e.mn) {
        if (narratorGradeMatchSet.has(nid)) {
          hasMatchingNarrator = true;
          break;
        }
      }
      if (!hasMatchingNarrator) continue;
    }

    // 8. Companion text/ID filter
    if (normCompanion) {
      const compHit =
        e.ci === opts.companion ||
        (e.cm ? normalizeArabicIsnadToken(e.cm).includes(normCompanion) : false);
      if (!compHit) continue;
    }

    // 9. Comprehensive Multi-Field Search (canonical narrator ID OR exact Hadith number OR multi-token Arabic variant match)
    let score = 0;
    if (normQ && !impliedGradeFromQuery) {
      let matchedByCanonicalNarrator = false;
      if (matchedCanonicalIdSet.size > 0) {
        if (e.ci && matchedCanonicalIdSet.has(e.ci)) {
          matchedByCanonicalNarrator = true;
          score += 120; // Companion direct narration ranks highest!
        } else {
          for (const nid of e.mn) {
            if (matchedCanonicalIdSet.has(nid)) {
              matchedByCanonicalNarrator = true;
              score += 90; // Appears in Isnad chain
              break;
            }
          }
        }
      }

      let matchedByNumber = false;
      if (numericQuery !== null && e.n === numericQuery) {
        matchedByNumber = true;
        score += 110;
      }

      let matchedByTokens = false;
      const entrySearchText =
        tokenVariantGroups.length > 0 || activeTokens.length >= 2
          ? getEntryNormalizedSearch(e)
          : '';
      if (tokenVariantGroups.length > 0 && matchesArabicVariantGroups(entrySearchText, tokenVariantGroups)) {
        matchedByTokens = true;
      }

      let matchedByFullText = false;
      const fullTextHit = opts.extraFullTextMatches?.get(`${e.b}:${e.n}`);
      if (fullTextHit) {
        matchedByFullText = true;
      }

      if (!matchedByCanonicalNarrator && !matchedByNumber && !matchedByTokens && !matchedByFullText) {
        continue;
      }

      // Unified text-match scoring (avoids double-counting excerpt + full-text so long hadiths like Bukhari #7 rank fairly)
      if (matchedByTokens || matchedByFullText) {
        const textScore = Math.max(
          matchedByTokens ? 90 : 0,
          matchedByFullText ? fullTextHit?.scoreBoost ?? 90 : 0
        );
        score += textScore;
        // Contiguous partial-phrase boost when user searches 2+ words
        if (activeTokens.length >= 2 && entrySearchText.includes(normQ)) {
          score += 35;
        }
      }
    }

    // Slight boost for complete Isnad, Sahihain & early canonical numbers (e.g. Bukhari #1, #7, #9) when ranking search matches
    if (normQ) {
      if (e.st === 'complete') score += 5;
      if (e.b === 'bukhari') score += 12;
      else if (e.b === 'muslim') score += 8;
      if (e.n <= 50 && (e.b === 'bukhari' || e.b === 'muslim')) score += 14;
    }

    scoredResults.push({ entry: e, score });
  }

  if (normQ && !impliedGradeFromQuery) {
    scoredResults.sort((a, b) => b.score - a.score);
  }

  const total = scoredResults.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;
  const slice = scoredResults.slice(start, start + safeLimit);

  const items: EncyclopediaBrowseItem[] = slice.map(({ entry: e }) => {
    const ftHit = opts.extraFullTextMatches?.get(`${e.b}:${e.n}`);
    return {
      bookId: e.b,
      bookTitleAr: e.bt,
      idInBook: e.n,
      chapterId: e.c,
      chapterTitleAr: e.ct,
      primaryGrade: e.g,
      primaryGradeLabelAr: e.gl,
      attributes: e.a,
      hasDisagreement: Boolean(e.d),
      companionNameAr: e.cm,
      companionId: e.ci,
      status: e.st,
      routesCount: e.rc,
      ...truncateExcerptAtWordBoundary(ftHit?.snippet || e.ex),
      hasFemaleNarrator: Boolean(e.f),
      scholarSummary: e.ss,
      attributionKind: e.ak,
      matchedNarratorNames: e.mn
        .map((nid) => getEnrichedNarratorsMap()[nid]?.shortName)
        .filter((x): x is string => Boolean(x))
        .slice(0, 5)
    };
  });

  const matchedNarratorChips =
    matchedCanonicalNarrators.length > 0
      ? (() => {
          const narratorIndex = getNarratorIndexCached();
          return matchedCanonicalNarrators
            .map((n) => ({
              id: n.id,
              shortName: n.shortName,
              fullName: n.fullName,
              tabaqahLabel: n.tabaqahLabel,
              gender: n.gender,
              hadithCount: (narratorIndex[n.id] || []).length
            }))
            .filter((c) => c.hadithCount > 0)
            .sort((a, b) => b.hadithCount - a.hadithCount);
        })()
      : [];

  return {
    ok: true,
    total,
    page: clampedPage,
    limit: safeLimit,
    totalPages,
    items,
    matchedNarrators: matchedNarratorChips.length > 0 ? matchedNarratorChips : undefined,
    appliedFilters: {
      grade: opts.grade,
      bookId: opts.bookId || 'all',
      defect: opts.defect || 'all',
      narratorGrade: opts.narratorGrade || 'all',
      isnadStatus: opts.isnadStatus || 'all',
      q: opts.q || ''
    }
  };
}

/**
 * Finds genuine cross-book parallel narrations / wording variants across the 42,144+ indexed corpus
 * using distinctive Matn words (never fabricated).
 */
export function findParallelNarrationsInIndex(opts: {
  bookId: string;
  idInBook: number;
  matnText: string;
  limit?: number;
}): Array<{
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterTitleAr: string;
  primaryGrade: PrimaryHadithGrade;
  primaryGradeLabelAr: string;
  companionNameAr?: string;
  excerpt: string;
}> {
  const stopWords = new Set([
    'قال',
    'قالت',
    'كان',
    'كانت',
    'رسول',
    'الله',
    'النبي',
    'صلي',
    'عليه',
    'وسلم',
    'رضي',
    'عنه',
    'عنها',
    'عنهم',
    'عنهما',
    'ان',
    'انه',
    'انها',
    'من',
    'في',
    'علي',
    'الي',
    'عن',
    'ما',
    'لا',
    'لم',
    'لن',
    'هو',
    'هي',
    'هم',
    'هذا',
    'هذه',
    'ذلك',
    'تلك',
    'الذي',
    'التي',
    'الذين',
    'ثم',
    'اذا',
    'فان',
    'وان',
    'فقال',
    'يقول',
    'حدثنا',
    'اخبرنا',
    'سمعت'
  ]);

  const norm = normalizeArabicIsnadToken(opts.matnText || '');
  const distinctive = Array.from(
    new Set(norm.split(' ').filter((w) => w.length >= 4 && !stopWords.has(w)))
  ).slice(0, 5);

  if (distinctive.length < 3) return [];

  const entries = getEncyclopediaIndex();
  const maxResults = opts.limit || 6;
  const results: Array<{
    bookId: string;
    bookTitleAr: string;
    idInBook: number;
    chapterTitleAr: string;
    primaryGrade: PrimaryHadithGrade;
    primaryGradeLabelAr: string;
    companionNameAr?: string;
    excerpt: string;
  }> = [];

  const threshold = distinctive.length >= 4 ? 4 : 3;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.b === opts.bookId && e.n === opts.idInBook) continue;
    let hits = 0;
    for (const w of distinctive) {
      if (e.ns.includes(w)) hits++;
    }
    if (hits >= threshold) {
      results.push({
        bookId: e.b,
        bookTitleAr: e.bt,
        idInBook: e.n,
        chapterTitleAr: e.ct,
        primaryGrade: e.g,
        primaryGradeLabelAr: e.gl,
        companionNameAr: e.cm,
        excerpt: e.ex
      });
      if (results.length >= maxResults) break;
    }
  }

  return results;
}

/**
 * Returns paginated indexed Hadiths for a specific canonical narrator (male or female).
 */
export function getIndexedHadithsByNarrator(opts: {
  narratorId: string;
  page: number;
  limit: number;
  bookId?: string;
}): {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: NarratorIndexedHadithRef[];
} {
  const index = getNarratorIndexCached();
  let list = index[opts.narratorId] || [];
  if (opts.bookId && opts.bookId !== 'all') {
    list = list.filter((item) => item.bookId === opts.bookId);
  }
  const safeLimit = Math.max(1, Math.min(50, opts.limit || 20));
  const safePage = Math.max(1, Math.min(500, opts.page || 1));
  const total = list.length;
  const start = (safePage - 1) * safeLimit;

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    items: list.slice(start, start + safeLimit)
  };
}

export interface NarratorDirectoryItem extends NarratorRecord {
  indexedHadithCount: number;
}

interface NarratorDirectoryEntry {
  record: NarratorRecord;
  normSearch: string;
  indexedHadithCount: number;
}

let narratorDirectoryCache: NarratorDirectoryEntry[] | null = null;

function getNarratorDirectoryCache(): NarratorDirectoryEntry[] {
  if (narratorDirectoryCache) return narratorDirectoryCache;
  const allMap = getEnrichedNarratorsMap();
  const nIndex = getNarratorIndexCached();
  const list: NarratorDirectoryEntry[] = [];

  for (const rec of Object.values(allMap)) {
    if (rec.id === 'prophet-muhammad') continue;
    const refs = nIndex[rec.id];
    const count = Array.isArray(refs) ? refs.length : 0;
    const normSearch = normalizeArabicIsnadToken(
      `${rec.shortName} ${rec.fullName} ${rec.kunyahAndLaqab || ''} ${rec.nisbahAndCity || ''} ${rec.reliabilityGrade || ''} ${(rec.aliases || []).join(' ')}`
    );
    list.push({ record: rec, normSearch, indexedHadithCount: count });
  }

  // Sort by indexed hadith count descending so major companions & imams appear first
  list.sort((a, b) => b.indexedHadithCount - a.indexedHadithCount);
  narratorDirectoryCache = list;
  return list;
}

export function browseAllNarrators(opts: {
  q?: string;
  tabaqah?: string;
  gender?: 'all' | 'male' | 'female';
  page?: number;
  limit?: number;
}): {
  ok: true;
  total: number;
  totalCatalogNarrators: number;
  page: number;
  limit: number;
  totalPages: number;
  items: NarratorDirectoryItem[];
} {
  const directory = getNarratorDirectoryCache();
  const nIndex = getNarratorIndexCached();
  const totalCatalogNarrators = Object.keys(nIndex).length || directory.length;
  const normQ = opts.q ? normalizeArabicIsnadToken(opts.q) : '';
  const tokens = normQ ? normQ.split(' ').filter((t) => t.length >= 2) : [];
  const variantGroups = tokens.map(expandArabicSearchTokenVariants);
  const tabFilter = opts.tabaqah && opts.tabaqah !== 'all' ? opts.tabaqah : null;
  const genderFilter = opts.gender && opts.gender !== 'all' ? opts.gender : null;

  const matched: Array<{ entry: NarratorDirectoryEntry; score: number }> = [];

  for (let i = 0; i < directory.length; i++) {
    const entry = directory[i];
    const rec = entry.record;
    if (tabFilter && rec.tabaqah !== tabFilter) continue;
    if (genderFilter === 'female' && rec.gender !== 'female') continue;
    if (genderFilter === 'male' && rec.gender === 'female') continue;

    if (normQ) {
      if (variantGroups.length > 0 && !matchesArabicVariantGroups(entry.normSearch, variantGroups)) {
        continue;
      }
      const normShort = normalizeArabicIsnadToken(rec.shortName);
      const normFull = normalizeArabicIsnadToken(rec.fullName);
      let score = 0;
      if (normShort === normQ || normFull === normQ) score += 1000;
      else if (normShort.startsWith(normQ) || normFull.startsWith(normQ)) score += 400;
      else if (normShort.includes(normQ)) score += 200;
      score += Math.min(150, entry.indexedHadithCount);
      matched.push({ entry, score });
    } else {
      matched.push({ entry, score: entry.indexedHadithCount });
    }
  }

  if (normQ) {
    matched.sort((a, b) => b.score - a.score);
  }

  const safeLimit = Math.max(1, Math.min(60, opts.limit || 36));
  const safePage = Math.max(1, Math.min(1000, opts.page || 1));
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;

  const items: NarratorDirectoryItem[] = matched
    .slice(start, start + safeLimit)
    .map(({ entry }) => ({
      ...entry.record,
      indexedHadithCount: entry.indexedHadithCount
    }));

  return {
    ok: true,
    total,
    totalCatalogNarrators,
    page: clampedPage,
    limit: safeLimit,
    totalPages,
    items
  };
}

export function getNarratorIndexCounts(narratorId: string): {
  hadiths: number;
  routes: number;
} {
  const nIndex = getNarratorIndexCached();
  const list = nIndex[narratorId];
  if (!Array.isArray(list) || list.length === 0) {
    return { hadiths: 0, routes: 0 };
  }
  let routes = 0;
  for (let i = 0; i < list.length; i++) {
    routes += Math.max(1, Number(list[i].routesCount) || 1);
  }
  return { hadiths: list.length, routes };
}

