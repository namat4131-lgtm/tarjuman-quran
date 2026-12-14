import fs from 'fs';
import {
  type FunctionDeclaration,
  FunctionCallingConfigMode,
  type GoogleGenAI,
  type Schema,
  Type
} from '@google/genai';
import {
  browseEncyclopediaHadiths,
  ensureEncyclopediaIndexLoaded,
  expandArabicSearchTokenVariants,
  matchesArabicVariantGroups,
  normalizeArabicIsnadToken
} from './hadithIsnadEngine.ts';
import { ensureLibraryDbLoaded } from './islamicLibraryRoutes.ts';
import { getRemoteCacheFilePath, resolveExistingDataFileSync } from './remoteDataStore.ts';
import { VERIFIED_BAYAN_QA_BANK } from '../data/alBayanData.ts';
import { LIBRARY_CATEGORIES } from '../data/islamicLibraryTypes.ts';
import {
  NOT_FOUND_IN_APPROVED_SOURCES_AR,
  TANZIL_ATTRIBUTION_AR
} from '../data/sourceRegistry.ts';
import {
  AI_REQUEST_TIMEOUT_MS,
  AI_TIMEOUT_ERROR_CODE,
  getConfiguredGeminiModel
} from './aiConfig.ts';

export { AI_REQUEST_TIMEOUT_MS, AI_TIMEOUT_ERROR_CODE };
export const LOCAL_BOOKS_NOT_FOUND_AR = NOT_FOUND_IN_APPROVED_SOURCES_AR;
export const AI_ERROR_USER_MESSAGE_AR = 'الشرح الذكي غير متاح مؤقتاً، حاول مجدداً بعد قليل.';

const MAX_LOCAL_RESULTS_PER_CALL = 10;
const MAX_TOOL_CALLS = 3;
const TANZIL_TIMEOUT_MS = 4_500;

export interface LocalBookSearchResult {
  sourceType: 'hadith' | 'islamic-library' | 'bayan-qa' | 'quran-tanzil';
  bookName: string;
  authorName?: string;
  numberOrId: string;
  chapterOrBab: string;
  excerpt: string;
  gradeLabel?: string;
  cardPath?: string;
  externalUrl?: string;
  attribution?: string;
}

export interface LibraryBookSearchMatch {
  id: string;
  title: string;
  authorId?: string;
  authorName: string;
  primaryCategory: string;
  categoryLabelAr: string;
  summary: string;
  status: string;
  pdfCount: number;
  volumesCount: number;
  cardPath: string;
  apiPath: string;
  score: number;
}

export interface HadithSearchMatch {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterTitleAr: string;
  excerpt: string;
  gradeLabel?: string;
  sourceAttribution: string;
}

export interface QuranTanzilMatch {
  surahNumber: number;
  surahNameAr: string;
  ayahNumber: number;
  textUthmani: string;
  url: string;
  attribution: string;
}

export interface BayanQaMatch {
  id: string;
  category: string;
  question: string;
  shortAnswer: string;
  evidence: string;
  scholarlyDifference?: string;
}

export interface DeterministicLocalSearchBundle {
  query: string;
  normalizedQuery: string;
  libraryMatches: LibraryBookSearchMatch[];
  hadithMatches: HadithSearchMatch[];
  quranMatches: QuranTanzilMatch[];
  bayanQaMatches: BayanQaMatch[];
  unifiedResults: LocalBookSearchResult[];
  suggestions: string[];
}

interface IslamicLibraryBookRecord {
  id: string;
  title: string;
  alternativeTitles?: string[];
  authorId?: string;
  authorName?: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  summary?: string;
  status?: string;
  volumesCount?: number;
  pdfAttachments?: Array<{ id?: string; pdfUrl?: string }>;
  volumes?: Array<{ title?: string; pdfUrl?: string }>;
}

interface CachedLibraryEntry {
  book: IslamicLibraryBookRecord;
  categoryLabelAr: string;
  normTitle: string;
  normAlt: string;
  normAuthor: string;
  normCategory: string;
  normSummary: string;
  normAll: string;
  pdfCount: number;
}

interface CachedBayanEntry {
  id: string;
  category: string;
  question: string;
  shortAnswer: string;
  evidence: string;
  scholarlyDifference?: string;
  normalizedSearch: string;
}

const CATEGORY_LABEL_MAP = new Map<string, string>(
  LIBRARY_CATEGORIES.map((c) => [c.id, c.label])
);

let islamicLibraryCache: { mtimeMs: number; filePath: string; entries: CachedLibraryEntry[] } | null = null;
let bayanQaCache: CachedBayanEntry[] | null = null;
const tanzilQueryCache = new Map<string, QuranTanzilMatch[]>();

const ARABIC_QUERY_FILLERS = new Set([
  'ما',
  'هو',
  'هي',
  'هل',
  'حكم',
  'في',
  'من',
  'عن',
  'علي',
  'الي',
  'ان',
  'لا',
  'لم',
  'لن',
  'الاسلام',
  'الشرع',
  'حديث',
  'الحديث',
  'صحه',
  'صحيح',
  'معني',
  'تفسير',
  'قال',
  'رسول',
  'الله',
  'صلي',
  'عليه',
  'وسلم',
  'هذا',
  'هذه',
  'التي',
  'الذي',
  'كيف',
  'متي',
  'اين',
  'لماذا',
  'ماهي',
  'ماهو',
  'كتاب',
  'كتب',
  'مؤلفات',
  'ابحث',
  'بحث',
  'اعطني',
  'اذكر'
]);

const DEFAULT_SEARCH_SUGGESTIONS = [
  'شرح الأربعين النووية',
  'ابن تيمية',
  'إنما الأعمال بالنيات',
  'آية الكرسي',
  'كتاب التوحيد',
  'تفسير ابن كثير'
];

/**
 * Strips leading Arabic definite article «ال» from a normalized token when length >= 4
 * so queries like «النوويه» and «نوويه» or «الاربعين» and «اربعين» always align.
 */
function stripDefiniteAl(token: string): string {
  if (token.startsWith('ال') && token.length >= 4) {
    return token.slice(2);
  }
  return token;
}

function buildTokenVariants(token: string): string[] {
  const base = expandArabicSearchTokenVariants(token);
  const set = new Set<string>(base);
  const stripped = stripDefiniteAl(token);
  if (stripped !== token && stripped.length >= 2) {
    set.add(stripped);
    for (const v of expandArabicSearchTokenVariants(stripped)) {
      set.add(v);
    }
  }
  if (!token.startsWith('ال') && token.length >= 2) {
    set.add(`ال${token}`);
  }
  return Array.from(set);
}

function textMatchesAnyVariant(haystack: string, variants: string[]): boolean {
  if (!haystack) return false;
  for (const v of variants) {
    if (v && haystack.includes(v)) return true;
  }
  return false;
}

function isDocumentedHadithGrade(
  primaryGrade?: string,
  gradeLabelAr?: string
): string | undefined {
  if (!gradeLabelAr) return undefined;
  const trimmed = gradeLabelAr.trim();
  if (!trimmed) return undefined;
  if (primaryGrade === 'unverified') return undefined;
  if (/غير محكوم|غير مثبت|لا تتوفر|يراجع/i.test(trimmed)) return undefined;
  return trimmed;
}

function getIslamicLibraryIndex(): CachedLibraryEntry[] {
  try {
    const resolvedRemoteCache = getRemoteCacheFilePath('data/islamicLibrary.resolved.json');
    const filePath =
      resolveExistingDataFileSync('data/islamicLibrary.json') ||
      (fs.existsSync(resolvedRemoteCache) ? resolvedRemoteCache : null);
    if (!filePath || !fs.existsSync(filePath)) {
      return [];
    }

    const stat = fs.statSync(filePath);
    if (
      islamicLibraryCache &&
      islamicLibraryCache.filePath === filePath &&
      islamicLibraryCache.mtimeMs === stat.mtimeMs &&
      islamicLibraryCache.entries.length > 0
    ) {
      return islamicLibraryCache.entries;
    }

    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
      books?: IslamicLibraryBookRecord[];
    };
    const books = Array.isArray(raw?.books) ? raw.books : [];
    const entries: CachedLibraryEntry[] = books.map((book) => {
      const catId = book.primaryCategory || '';
      const categoryLabelAr = CATEGORY_LABEL_MAP.get(catId) || catId || 'المكتبة الإسلامية';
      const secCatLabels = Array.isArray(book.secondaryCategories)
        ? book.secondaryCategories.map((c) => CATEGORY_LABEL_MAP.get(c) || c).join(' ')
        : '';
      const volTitles = Array.isArray(book.volumes)
        ? book.volumes.map((v) => v.title || '').join(' ')
        : '';
      const altTitles = Array.isArray(book.alternativeTitles)
        ? book.alternativeTitles.join(' ')
        : '';

      const normTitle = normalizeArabicIsnadToken(book.title || '');
      const normAlt = normalizeArabicIsnadToken(`${altTitles} ${volTitles}`);
      const normAuthor = normalizeArabicIsnadToken(book.authorName || '');
      const normCategory = normalizeArabicIsnadToken(`${categoryLabelAr} ${catId} ${secCatLabels}`);
      const normSummary = normalizeArabicIsnadToken(book.summary || '');
      const normAll = `${normTitle} ${normAlt} ${normAuthor} ${normCategory} ${normSummary}`.trim();

      const pdfCount = Array.isArray(book.pdfAttachments) ? book.pdfAttachments.length : 0;

      return {
        book,
        categoryLabelAr,
        normTitle,
        normAlt,
        normAuthor,
        normCategory,
        normSummary,
        normAll,
        pdfCount
      };
    });

    if (entries.length > 0) {
      islamicLibraryCache = { mtimeMs: stat.mtimeMs, filePath, entries };
    }
    return entries;
  } catch {
    return [];
  }
}

function getBayanQaIndex(): CachedBayanEntry[] {
  if (bayanQaCache) return bayanQaCache;
  bayanQaCache = VERIFIED_BAYAN_QA_BANK.map((item) => ({
    id: item.id,
    category: item.category,
    question: item.question,
    shortAnswer: item.shortAnswer,
    evidence: item.evidence,
    scholarlyDifference: item.scholarlyDifference,
    normalizedSearch: normalizeArabicIsnadToken(
      `${item.category} ${item.question} ${(item.keywords || []).join(' ')} ${item.shortAnswer} ${item.evidence} ${item.scholarlyDifference || ''}`
    )
  }));
  return bayanQaCache;
}

function extractCoreTokens(normQ: string, keepBookKeywords = false): string[] {
  const allTokens = normQ.split(' ').filter((t) => t.length >= 2);
  if (keepBookKeywords) {
    const filtered = allTokens.filter(
      (t) => !['في', 'من', 'عن', 'الي', 'علي', 'هل', 'ما', 'هو', 'هي', 'ابحث', 'بحث'].includes(t)
    );
    return (filtered.length > 0 ? filtered : allTokens).slice(0, 8);
  }
  const nonFiller = allTokens.filter((t) => !ARABIC_QUERY_FILLERS.has(t));
  return (nonFiller.length > 0 ? nonFiller : allTokens).slice(0, 6);
}

/**
 * Searches ALL 571 books in data/islamicLibrary.json across title, alternative titles,
 * authorName, Arabic category label, summary, and volume titles with Arabic normalization
 * and field-weighted relevance ranking.
 */
export function searchIslamicLibraryLocal(
  rawQuery: string,
  limit = 8
): LibraryBookSearchMatch[] {
  const cleaned = String(rawQuery || '').trim().slice(0, 220);
  const normQ = normalizeArabicIsnadToken(cleaned);
  if (!normQ || normQ.length < 2) return [];

  const tokens = extractCoreTokens(normQ, true);
  if (tokens.length === 0) return [];
  const variantGroups = tokens.map(buildTokenVariants);
  const strippedNormQ = tokens.map(stripDefiniteAl).join(' ');

  const entries = getIslamicLibraryIndex();
  const minRequired =
    tokens.length <= 2 ? tokens.length : Math.max(2, Math.ceil(tokens.length * 0.6));

  const ranked: LibraryBookSearchMatch[] = [];

  for (const entry of entries) {
    let allMatches = 0;
    let titleMatches = 0;
    let authorMatches = 0;
    let altMatches = 0;
    let catMatches = 0;
    let summaryMatches = 0;

    for (const group of variantGroups) {
      const inTitle = textMatchesAnyVariant(entry.normTitle, group);
      const inAuthor = textMatchesAnyVariant(entry.normAuthor, group);
      const inAlt = textMatchesAnyVariant(entry.normAlt, group);
      const inCat = textMatchesAnyVariant(entry.normCategory, group);
      const inSummary = textMatchesAnyVariant(entry.normSummary, group);

      if (inTitle || inAuthor || inAlt || inCat || inSummary) {
        allMatches++;
        if (inTitle) titleMatches++;
        if (inAuthor) authorMatches++;
        if (inAlt) altMatches++;
        if (inCat) catMatches++;
        if (inSummary) summaryMatches++;
      }
    }

    if (allMatches < minRequired) continue;

    let score = 0;
    if (entry.normTitle === normQ) score += 260;
    else if (entry.normTitle.includes(normQ)) score += 170;
    else if (strippedNormQ.length >= 4 && entry.normTitle.includes(strippedNormQ)) score += 140;

    if (entry.normAuthor === normQ) score += 220;
    else if (entry.normAuthor.includes(normQ)) score += 155;

    if (entry.normAlt.includes(normQ)) score += 110;
    if (entry.normCategory.includes(normQ)) score += 80;

    score += titleMatches * 42;
    score += authorMatches * 38;
    score += altMatches * 24;
    score += catMatches * 16;
    score += summaryMatches * 10;

    if (allMatches === tokens.length) score += 45;
    if (entry.pdfCount > 0) score += 6;

    ranked.push({
      id: entry.book.id,
      title: entry.book.title,
      authorId: entry.book.authorId,
      authorName: entry.book.authorName || 'غير محدد',
      primaryCategory: entry.book.primaryCategory || '',
      categoryLabelAr: entry.categoryLabelAr,
      summary: (entry.book.summary || '').slice(0, 320),
      status: entry.pdfCount > 0 ? 'pdf-attached' : entry.book.status || 'awaiting-pdf',
      pdfCount: entry.pdfCount,
      volumesCount: entry.book.volumesCount || Math.max(1, entry.pdfCount),
      cardPath: `/?view=islamic-library&bookId=${encodeURIComponent(entry.book.id)}`,
      apiPath: `/api/library/books/${encodeURIComponent(entry.book.id)}`,
      score
    });
  }

  ranked.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ar'));
  return ranked.slice(0, limit);
}

// Well-known Quranic verse shortcuts mapped to authentic Surah:Ayah keys (served via Tanzil CC BY 3.0)
const FAMOUS_QURAN_REFERENCES: Array<{ pattern: RegExp; key: string }> = [
  { pattern: /ايه الكرسي|الكرسي|الحي القيوم|لا تاخذه سنه/, key: '2:255' },
  { pattern: /سوره الاخلاص|قل هو الله احد|الله الصمد/, key: '112:1' },
  { pattern: /سوره الفاتحه|الحمد لله رب العالمين|اهدنا الصراط/, key: '1:1' },
  { pattern: /لا اكراه في الدين/, key: '2:256' },
  { pattern: /ايه الدين|تداينتم بدين/, key: '2:282' },
  { pattern: /فاسالوا اهل الذكر/, key: '16:43' },
  { pattern: /سوره الفلق|قل اعوذ برب الفلق/, key: '113:1' },
  { pattern: /سوره الناس|قل اعوذ برب الناس/, key: '114:1' },
  { pattern: /وما خلقت الجن والانس/, key: '51:56' },
  { pattern: /ان الله مع الصابرين|استعينوا بالصبر والصلاه/, key: '2:153' },
  { pattern: /الا بذكر الله تطمئن القلوب/, key: '13:28' },
  { pattern: /ادعوني استجب لكم/, key: '40:60' },
  { pattern: /ان مع العسر يسرا/, key: '94:6' },
  { pattern: /لا يكلف الله نفسا الا وسعها/, key: '2:286' },
  { pattern: /من يتق الله يجعل له مخرجا/, key: '65:2' }
];

const SURAH_NAME_TO_NUMBER: Record<string, number> = {
  الفاتحه: 1,
  البقره: 2,
  'ال عمران': 3,
  النساء: 4,
  المائده: 5,
  الانعام: 6,
  الاعراف: 7,
  الانفال: 8,
  التوبه: 9,
  يونس: 10,
  هود: 11,
  يوسف: 12,
  الرعد: 13,
  ابراهيم: 14,
  الحجر: 15,
  النحل: 16,
  الاسراء: 17,
  الكهف: 18,
  مريم: 19,
  طه: 20,
  الانبياء: 21,
  الحج: 22,
  المومنون: 23,
  النور: 24,
  الفرقان: 25,
  الشعراء: 26,
  النمل: 27,
  القصص: 28,
  العنكبوت: 29,
  الروم: 30,
  لقمان: 31,
  السجده: 32,
  الاحزاب: 33,
  سبا: 34,
  فاطر: 35,
  يس: 36,
  الصافات: 37,
  ص: 38,
  الزمر: 39,
  غافر: 40,
  فصلت: 41,
  الشوري: 42,
  الزخرف: 43,
  الدخان: 44,
  الجاثيه: 45,
  الاحقاف: 46,
  محمد: 47,
  الفتح: 48,
  الحجرات: 49,
  ق: 50,
  الذاريات: 51,
  الطور: 52,
  النجم: 53,
  القمر: 54,
  الرحمن: 55,
  الواقعه: 56,
  الحديد: 57,
  المجادله: 58,
  الحشر: 59,
  الممتحنه: 60,
  الصف: 61,
  الجمعه: 62,
  المنافقون: 63,
  التغابن: 64,
  الطلاق: 65,
  التحريم: 66,
  الملك: 67,
  القلم: 68,
  الحاقه: 69,
  المعارج: 70,
  نوح: 71,
  الجن: 72,
  المزمل: 73,
  المدثر: 74,
  القيامه: 75,
  الانسان: 76,
  المرسلات: 77,
  النبا: 78,
  النازعات: 79,
  عبس: 80,
  التكوير: 81,
  الانفطار: 82,
  المطففين: 83,
  الانشقاق: 84,
  البروج: 85,
  الطارق: 86,
  الاعلي: 87,
  الغاشيه: 88,
  الفجر: 89,
  البلد: 90,
  الشمس: 91,
  الليل: 92,
  الضحي: 93,
  الشرح: 94,
  التين: 95,
  العلق: 96,
  القدر: 97,
  البينه: 98,
  الزلزله: 99,
  العاديات: 100,
  القارعه: 101,
  التكاثر: 102,
  العصر: 103,
  الهمزه: 104,
  الفيل: 105,
  قريش: 106,
  الماعون: 107,
  الكوثر: 108,
  الكافرون: 109,
  النصر: 110,
  المسد: 111,
  الاخلاص: 112,
  الفلق: 113,
  الناس: 114
};

async function fetchJsonWithTimeout(url: string, timeoutMs = TANZIL_TIMEOUT_MS): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'tarjuman-alquran-app' }
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTanzilAyahByKey(key: string): Promise<QuranTanzilMatch | null> {
  const data = await fetchJsonWithTimeout(
    `https://api.alquran.cloud/v1/ayah/${encodeURIComponent(key)}/quran-uthmani`
  );
  const d = data?.data;
  if (!d?.text || !d?.surah?.number || !d?.numberInSurah) return null;
  const surahNumber = Number(d.surah.number);
  const ayahNumber = Number(d.numberInSurah);
  return {
    surahNumber,
    surahNameAr: String(d.surah.name || `سورة ${surahNumber}`),
    ayahNumber,
    textUthmani: String(d.text).trim(),
    url: `https://tanzil.net/#${surahNumber}:${ayahNumber}`,
    attribution: TANZIL_ATTRIBUTION_AR
  };
}

/**
 * Fetches verified Quranic verses from the open-licensed Tanzil text (CC BY 3.0)
 * when a query references a Surah/Ayah, famous verse, or Quranic expression.
 */
export async function searchTanzilQuran(rawQuery: string): Promise<QuranTanzilMatch[]> {
  const cleaned = String(rawQuery || '').trim().slice(0, 180);
  const normQ = normalizeArabicIsnadToken(cleaned);
  if (!normQ || normQ.length < 3) return [];

  if (tanzilQueryCache.has(normQ)) {
    return tanzilQueryCache.get(normQ)!;
  }

  const results: QuranTanzilMatch[] = [];
  const seenKeys = new Set<string>();

  const pushMatch = (m: QuranTanzilMatch | null) => {
    if (!m) return;
    const k = `${m.surahNumber}:${m.ayahNumber}`;
    if (seenKeys.has(k)) return;
    seenKeys.add(k);
    results.push(m);
  };

  // 1. Direct numeric Surah:Ayah reference (e.g. 2:255)
  const numericRef = cleaned.match(/\b(\d{1,3})\s*[:/]\s*(\d{1,3})\b/);
  if (numericRef) {
    const s = Number(numericRef[1]);
    const a = Number(numericRef[2]);
    if (s >= 1 && s <= 114 && a >= 1 && a <= 286) {
      pushMatch(await fetchTanzilAyahByKey(`${s}:${a}`));
    }
  }

  // 2. Named Surah + Ayah number (e.g. سورة البقرة آية 255 / البقرة 255)
  if (results.length === 0) {
    const numMatch = normQ.match(/\b(\d{1,3})\b/);
    for (const [surahNorm, surahNum] of Object.entries(SURAH_NAME_TO_NUMBER)) {
      if (
        normQ.includes(`سوره ${surahNorm}`) ||
        (numMatch && normQ.includes(surahNorm))
      ) {
        const ayahNum = numMatch ? Math.max(1, Math.min(286, Number(numMatch[1]))) : 1;
        pushMatch(await fetchTanzilAyahByKey(`${surahNum}:${ayahNum}`));
        break;
      }
    }
  }

  // 3. Famous verse references (آية الكرسي، سورة الإخلاص، لا إكراه في الدين، ...)
  if (results.length === 0) {
    for (const ref of FAMOUS_QURAN_REFERENCES) {
      if (ref.pattern.test(normQ)) {
        pushMatch(await fetchTanzilAyahByKey(ref.key));
        if (results.length >= 2) break;
      }
    }
  }

  // 4. Open Tanzil full-text phrase search when the user explicitly asks about a Quranic verse/wording
  const looksQuranic =
    /(?:قران|سوره|ايه|الايه|ايات|قال الله|قوله تعالي|تفسير)/.test(normQ);
  if (results.length === 0 && looksQuranic) {
    const phraseTokens = normQ
      .split(' ')
      .filter(
        (t) =>
          t.length >= 2 &&
          ![
            'ما',
            'هي',
            'هو',
            'هل',
            'في',
            'من',
            'عن',
            'معني',
            'تفسير',
            'نص',
            'ايه',
            'الايه',
            'ايات',
            'سوره',
            'القران',
            'الكريم',
            'اذكر',
            'لي',
            'قال',
            'الله',
            'تعالي',
            'قوله',
            'حكم'
          ].includes(t)
      );
    const searchPhrase = phraseTokens.slice(0, 4).join(' ').trim();
    if (searchPhrase.length >= 3) {
      const searchJson = await fetchJsonWithTimeout(
        `https://api.alquran.cloud/v1/search/${encodeURIComponent(searchPhrase)}/all/quran-simple-clean`
      );
      const matches = Array.isArray(searchJson?.data?.matches) ? searchJson.data.matches : [];
      for (const m of matches.slice(0, 2)) {
        const s = Number(m?.surah?.number);
        const a = Number(m?.numberInSurah);
        if (s >= 1 && s <= 114 && a >= 1) {
          const uthmani = await fetchTanzilAyahByKey(`${s}:${a}`);
          if (uthmani) {
            pushMatch(uthmani);
          } else {
            pushMatch({
              surahNumber: s,
              surahNameAr: String(m?.surah?.name || `سورة ${s}`),
              ayahNumber: a,
              textUthmani: String(m?.text || '').trim(),
              url: `https://tanzil.net/#${s}:${a}`,
              attribution: TANZIL_ATTRIBUTION_AR
            });
          }
        }
      }
    }
  }

  if (tanzilQueryCache.size > 200) {
    tanzilQueryCache.clear();
  }
  tanzilQueryCache.set(normQ, results);
  return results;
}

/**
 * Searches ONLY within the app's local verified data sources synchronously:
 * 1) data/islamicLibrary.json (all 571 books — title, alternativeTitles, author, category, summary)
 * 2) data/hadith-isnad (all indexed books — text, narrator, collection, chapter)
 * 3) VERIFIED_BAYAN_QA_BANK (curated issues)
 */
export function executeSearchLocalBooks(
  rawQuery: string,
  preferScope: 'hadith' | 'bayan' | 'library' = 'hadith'
): LocalBookSearchResult[] {
  const cleaned = String(rawQuery || '').trim().slice(0, 220);
  const normQ = normalizeArabicIsnadToken(cleaned);
  if (!normQ || normQ.length < 2) return [];

  const coreTokens = extractCoreTokens(normQ, false);
  const variantGroups = coreTokens.map(buildTokenVariants);
  const scored: Array<{ result: LocalBookSearchResult; score: number; dedupKey: string }> = [];

  // 1. Search ALL 571 Islamic Library books
  const libraryHits = searchIslamicLibraryLocal(cleaned, 8);
  for (let i = 0; i < libraryHits.length; i++) {
    const lib = libraryHits[i];
    const scopeBoost = preferScope === 'library' ? 180 : preferScope === 'bayan' ? 105 : 85;
    scored.push({
      dedupKey: `lib:${lib.id}`,
      score: scopeBoost + Math.min(120, Math.round(lib.score / 3)) - i * 4,
      result: {
        sourceType: 'islamic-library',
        bookName: lib.title,
        authorName: lib.authorName,
        numberOrId: lib.id,
        chapterOrBab: lib.categoryLabelAr,
        excerpt: `المؤلف: ${lib.authorName} — التصنيف: ${lib.categoryLabelAr}${lib.summary ? ` — ${lib.summary}` : ''}`.slice(
          0,
          440
        ),
        cardPath: lib.cardPath,
        attribution: 'المكتبة الإسلامية المحلية — تطبيق ترجمان القرآن'
      }
    });
  }

  // 2. Search ALL indexed Hadith books in data/hadith-isnad
  const hadithHits = browseEncyclopediaHadiths({
    grade: 'all',
    bookId: 'all',
    q: cleaned,
    page: 1,
    limit: 8
  });

  const collectedHadithItems = [...(hadithHits.items || [])];
  if (collectedHadithItems.length < 4 && coreTokens.length >= 2) {
    const candidateQueries: string[] = [];
    const coreAll = coreTokens.slice(0, 5).join(' ');
    if (normalizeArabicIsnadToken(coreAll) !== normQ) candidateQueries.push(coreAll);
    if (coreTokens.length === 2 || coreTokens.length === 3) {
      const core2 = coreTokens.slice(0, 2).join(' ');
      if (normalizeArabicIsnadToken(core2) !== normQ && core2 !== coreAll) {
        candidateQueries.push(core2);
      }
    }
    const seenH = new Set(collectedHadithItems.map((i) => `${i.bookId}:${i.idInBook}`));
    for (const qTry of candidateQueries) {
      if (collectedHadithItems.length >= 6) break;
      const relaxed = browseEncyclopediaHadiths({
        grade: 'all',
        bookId: 'all',
        q: qTry,
        page: 1,
        limit: 8
      });
      for (const item of relaxed.items || []) {
        const key = `${item.bookId}:${item.idInBook}`;
        if (!seenH.has(key)) {
          seenH.add(key);
          collectedHadithItems.push(item);
        }
      }
    }
  }

  for (let i = 0; i < collectedHadithItems.length; i++) {
    const item = collectedHadithItems[i];
    const baseScore = preferScope === 'hadith' ? 165 - i * 5 : preferScope === 'bayan' ? 130 - i * 5 : 95 - i * 5;
    const sahihBonus = item.bookId === 'bukhari' || item.bookId === 'muslim' ? 16 : 0;
    const safeGrade = isDocumentedHadithGrade(item.primaryGrade, item.primaryGradeLabelAr);
    scored.push({
      dedupKey: `hadith:${item.bookId}:${item.idInBook}`,
      score: baseScore + sahihBonus,
      result: {
        sourceType: 'hadith',
        bookName: item.bookTitleAr,
        numberOrId: String(item.idInBook),
        chapterOrBab: item.chapterTitleAr || 'أبواب الكتاب',
        excerpt: item.excerpt,
        gradeLabel: safeGrade,
        attribution: 'موسوعة الحديث النبوي المحلية (AhmedBaset/hadith-json — مفتوح المصدر)'
      }
    });
  }

  // 3. Search Verified Bayan QA bank
  if (coreTokens.length > 0) {
    const bayanEntries = getBayanQaIndex();
    const minBayanHits = coreTokens.length <= 2 ? coreTokens.length : Math.ceil(coreTokens.length * 0.6);
    for (const entry of bayanEntries) {
      let matchedCount = 0;
      for (const group of variantGroups) {
        if (matchesArabicVariantGroups(entry.normalizedSearch, [group])) {
          matchedCount++;
        }
      }
      if (matchedCount >= minBayanHits) {
        const ratio = matchedCount / coreTokens.length;
        const exactBonus = entry.normalizedSearch.includes(normQ) ? 35 : 0;
        const scopeBase = preferScope === 'bayan' ? 155 : 90;
        const excerptParts = [
          `السؤال: ${entry.question}`,
          `الجواب: ${entry.shortAnswer}`,
          `الدليل: ${entry.evidence}`
        ];
        if (entry.scholarlyDifference) {
          excerptParts.push(`الخلاف المعتبر: ${entry.scholarlyDifference}`);
        }
        scored.push({
          dedupKey: `bayan:${entry.id}`,
          score: scopeBase + Math.round(ratio * 40) + exactBonus,
          result: {
            sourceType: 'bayan-qa',
            bookName: 'قاعدة مسائل البيان الموثّقة (ترجمان القرآن)',
            numberOrId: entry.id,
            chapterOrBab: entry.category,
            excerpt: excerptParts.join(' | ').slice(0, 620),
            attribution: 'قاعدة مسائل البيان الموثّقة داخل التطبيق'
          }
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const deduped: LocalBookSearchResult[] = [];
  const seen = new Set<string>();
  for (const row of scored) {
    if (seen.has(row.dedupKey)) continue;
    seen.add(row.dedupKey);
    deduped.push(row.result);
    if (deduped.length >= MAX_LOCAL_RESULTS_PER_CALL) break;
  }

  return deduped;
}

/**
 * Deterministic local + open-licensed Tanzil search that ALWAYS works even without
 * an AI model or API key. Guarantees non-empty local results whenever books, hadiths,
 * or Quran verses match.
 */
export async function runDeterministicLocalSearch(
  rawQuery: string,
  preferScope: 'hadith' | 'bayan' | 'library' = 'bayan',
  options?: { includeTanzil?: boolean }
): Promise<DeterministicLocalSearchBundle> {
  const cleaned = String(rawQuery || '').trim().slice(0, 240);
  const normQ = normalizeArabicIsnadToken(cleaned);

  await Promise.all([
    ensureEncyclopediaIndexLoaded().catch(() => {}),
    ensureLibraryDbLoaded().catch(() => {})
  ]);

  const libraryMatches = searchIslamicLibraryLocal(cleaned, 10);

  // Hadith direct matches
  const hadithMatches: HadithSearchMatch[] = [];
  const seenHadith = new Set<string>();
  if (normQ.length >= 2) {
    const coreTokens = extractCoreTokens(normQ, false);
    const tryQueries = [cleaned];
    if (coreTokens.length >= 2) {
      const joined = coreTokens.slice(0, 4).join(' ');
      if (normalizeArabicIsnadToken(joined) !== normQ) tryQueries.push(joined);
    }
    for (const qTry of tryQueries) {
      if (hadithMatches.length >= 8) break;
      try {
        const hits = browseEncyclopediaHadiths({
          grade: 'all',
          bookId: 'all',
          q: qTry,
          page: 1,
          limit: 8
        });
        for (const h of hits.items || []) {
          const key = `${h.bookId}:${h.idInBook}`;
          if (seenHadith.has(key)) continue;
          seenHadith.add(key);
          hadithMatches.push({
            bookId: h.bookId,
            bookTitleAr: h.bookTitleAr,
            idInBook: h.idInBook,
            chapterTitleAr: h.chapterTitleAr || 'أبواب الكتاب',
            excerpt: h.excerpt.slice(0, 320),
            gradeLabel: isDocumentedHadithGrade(h.primaryGrade, h.primaryGradeLabelAr),
            sourceAttribution: 'موسوعة الحديث النبوي المحلية (AhmedBaset/hadith-json — مفتوح المصدر)'
          });
        }
      } catch {
        // ignore if hadith index unavailable
      }
    }
  }

  // Verified Bayan QA matches
  const bayanQaMatches: BayanQaMatch[] = [];
  if (normQ.length >= 2) {
    const coreTokens = extractCoreTokens(normQ, false);
    const variantGroups = coreTokens.map(buildTokenVariants);
    const minHits = coreTokens.length <= 2 ? coreTokens.length : Math.ceil(coreTokens.length * 0.6);
    if (coreTokens.length > 0) {
      for (const entry of getBayanQaIndex()) {
        let matched = 0;
        for (const group of variantGroups) {
          if (matchesArabicVariantGroups(entry.normalizedSearch, [group])) matched++;
        }
        if (matched >= minHits) {
          bayanQaMatches.push({
            id: entry.id,
            category: entry.category,
            question: entry.question,
            shortAnswer: entry.shortAnswer,
            evidence: entry.evidence,
            scholarlyDifference: entry.scholarlyDifference
          });
        }
      }
    }
  }

  // Open-licensed Tanzil Quran matches (CC BY 3.0)
  const quranMatches =
    options?.includeTanzil !== false ? await searchTanzilQuran(cleaned).catch(() => []) : [];

  // Unified results for Gemini grounding
  const unifiedResults: LocalBookSearchResult[] = [];
  for (const qm of quranMatches) {
    unifiedResults.push({
      sourceType: 'quran-tanzil',
      bookName: 'القرآن الكريم (مشروع تنزيل — Tanzil.net، رخصة CC BY 3.0)',
      numberOrId: `${qm.surahNumber}:${qm.ayahNumber}`,
      chapterOrBab: `${qm.surahNameAr} — الآية ${qm.ayahNumber}`,
      excerpt: `﴿ ${qm.textUthmani} ﴾ [${qm.surahNameAr}: ${qm.ayahNumber}]`,
      externalUrl: qm.url,
      attribution: qm.attribution
    });
  }

  const syncResults = executeSearchLocalBooks(cleaned, preferScope);
  const seenKeys = new Set(unifiedResults.map((r) => `${r.sourceType}:${r.numberOrId}`));
  for (const r of syncResults) {
    const k = `${r.sourceType}:${r.bookName}:${r.numberOrId}`;
    if (!seenKeys.has(k)) {
      seenKeys.add(k);
      unifiedResults.push(r);
    }
  }

  return {
    query: cleaned,
    normalizedQuery: normQ,
    libraryMatches,
    hadithMatches,
    quranMatches,
    bayanQaMatches: bayanQaMatches.slice(0, 4),
    unifiedResults: unifiedResults.slice(0, 12),
    suggestions: DEFAULT_SEARCH_SUGGESTIONS
  };
}

export const SEARCH_LOCAL_BOOKS_DECLARATION: FunctionDeclaration = {
  name: 'search_local_books',
  description:
    'أداة بحث داخلية تبحث في فهرس المكتبة الإسلامية المحلية (571 كتاباً)، وموسوعة الحديث النبوي المحلية، وقاعدة مسائل البيان الموثّقة. استدعِها للبحث بكلمات مفتاحية عربية واضحة عند عدم وجود نتائج أولية كافية.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          'عبارة البحث بالعربية (كلمات مفتاحية واضحة من الحديث أو المسألة أو عنوان الكتاب أو اسم المؤلف).'
      }
    },
    required: ['query']
  }
};

export interface GroundedGeminiToolRunResult {
  foundAnyResults: boolean;
  toolCallsCount: number;
  collectedResults: LocalBookSearchResult[];
  responseText: string;
  usedModel: string;
}

async function withHardTimeout<T>(
  promise: Promise<T>,
  remainingMs: number,
  abortController: AbortController
): Promise<T> {
  if (remainingMs <= 0) {
    abortController.abort();
    throw new Error(AI_TIMEOUT_ERROR_CODE);
  }
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race<T>([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          abortController.abort();
          reject(new Error(AI_TIMEOUT_ERROR_CODE));
        }, remainingMs);
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Runs the centralized Gemini model (`getConfiguredGeminiModel()`, strictly without removed models)
 * grounded ONLY in the app's local books, local Hadith encyclopedia, and Tanzil CC BY 3.0 Quran text.
 * Enforces an explicit AbortController timeout (default 48s).
 */
export async function runGeminiWithLocalBooksTool(opts: {
  ai: GoogleGenAI;
  model?: string;
  systemInstruction: string;
  userPrompt: string;
  rawQuery?: string;
  responseSchema: Schema;
  preferScope: 'hadith' | 'bayan' | 'library';
  preCollectedBundle?: DeterministicLocalSearchBundle;
  timeoutMs?: number;
}): Promise<GroundedGeminiToolRunResult> {
  const model = (opts.model || getConfiguredGeminiModel()).trim();
  const timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : AI_REQUEST_TIMEOUT_MS;
  const deadline = Date.now() + Math.max(5_000, timeoutMs);
  const abortController = new AbortController();

  const toolGroundingAddendum = `

قواعد صارمة إلزامية للتوثيق والإسناد ومنع الاختلاق:
- اعتمد حصراً على المصادر المرفقة أدناه من كتب التطبيق المحلية وموسوعة الحديث ونص القرآن من Tanzil (CC BY 3.0).
- ممنوع منعاً باتاً اختراع أي حديث نبوي أو اختراع درجة حديث (صحيح/حسن/ضعيف) أو اختراع فتوى. لا تذكر درجة لحديث إلا إذا كانت مذكورة صراحة في حقل «الدرجة المسجلة» ضمن النتائج المرفقة مع نسبتها لمصدرها.
- عند ذكر آية قرآنية، اذكر اسم السورة ورقم الآية وإسناد مشروع تنزيل (Tanzil.net — CC BY 3.0).
- عند الاستشهاد بكتاب من المكتبة، اذكر عنوان الكتاب واسم مؤلفه كما ورد في النتائج.
- إذا لم تجد النص أو الحكم في المصادر المرفقة أدناه، فصرح بوضوح: «${NOT_FOUND_IN_APPROVED_SOURCES_AR}» ولا تخمّن أبداً.`;

  const combinedSystemInstruction = `${opts.systemInstruction}${toolGroundingAddendum}`;

  const bundle =
    opts.preCollectedBundle ||
    (await runDeterministicLocalSearch(opts.rawQuery || opts.userPrompt || '', opts.preferScope));

  const allCollectedMap = new Map<string, LocalBookSearchResult>();
  let totalToolCalls = bundle.unifiedResults.length > 0 ? 1 : 0;

  const addHits = (hits: LocalBookSearchResult[]) => {
    for (const hit of hits) {
      const key = `${hit.sourceType}:${hit.bookName}:${hit.numberOrId}`;
      if (!allCollectedMap.has(key)) {
        allCollectedMap.set(key, hit);
      }
    }
  };
  addHits(bundle.unifiedResults);

  // If upfront deterministic search returned nothing, allow ONE Gemini tool call to try alternate classical keywords
  if (allCollectedMap.size === 0) {
    const tools = [{ functionDeclarations: [SEARCH_LOCAL_BOOKS_DECLARATION] }];
    const remainingForTool = deadline - Date.now();
    const stepResponse = await withHardTimeout(
      opts.ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: opts.userPrompt }] }],
        config: {
          abortSignal: abortController.signal,
          systemInstruction: combinedSystemInstruction,
          tools,
          toolConfig: {
            functionCallingConfig: {
              mode: FunctionCallingConfigMode.ANY,
              allowedFunctionNames: ['search_local_books']
            }
          }
        }
      }),
      remainingForTool,
      abortController
    );

    const calls = stepResponse.functionCalls || [];
    for (const call of calls) {
      if (call.name !== 'search_local_books') continue;
      if (totalToolCalls >= MAX_TOOL_CALLS) break;
      totalToolCalls++;
      const queryArg =
        typeof (call.args as Record<string, unknown> | undefined)?.query === 'string'
          ? String((call.args as Record<string, unknown>).query)
          : '';
      if (queryArg.trim()) {
        addHits(executeSearchLocalBooks(queryArg, opts.preferScope));
        const extraQuran = await searchTanzilQuran(queryArg).catch(() => []);
        for (const qm of extraQuran) {
          addHits([
            {
              sourceType: 'quran-tanzil',
              bookName: 'القرآن الكريم (مشروع تنزيل — Tanzil.net، رخصة CC BY 3.0)',
              numberOrId: `${qm.surahNumber}:${qm.ayahNumber}`,
              chapterOrBab: `${qm.surahNameAr} — الآية ${qm.ayahNumber}`,
              excerpt: `﴿ ${qm.textUthmani} ﴾ [${qm.surahNameAr}: ${qm.ayahNumber}]`,
              externalUrl: qm.url,
              attribution: qm.attribution
            }
          ]);
        }
      }
    }
  }

  const collectedResults = Array.from(allCollectedMap.values());

  // Strict anti-fabrication rule: if zero verified sources match, NEVER hallucinate from memory
  if (collectedResults.length === 0) {
    return {
      foundAnyResults: false,
      toolCallsCount: totalToolCalls,
      collectedResults: [],
      responseText: '',
      usedModel: model
    };
  }

  const groundedEvidenceSummary = collectedResults
    .slice(0, 10)
    .map((r, idx) => {
      const parts = [
        `${idx + 1}) النوع: ${r.sourceType}`,
        `المصدر/الكتاب: ${r.bookName}`,
        r.authorName ? `المؤلف: ${r.authorName}` : '',
        `الرقم/المعرّف: ${r.numberOrId}`,
        `الباب/التصنيف: ${r.chapterOrBab}`,
        r.gradeLabel ? `الدرجة المسجلة في المصدر: ${r.gradeLabel}` : 'الدرجة المسجلة: غير مذكورة في البيانات (يُمنع اختراع درجة)',
        r.attribution ? `الإسناد: ${r.attribution}` : ''
      ].filter(Boolean);
      return `${parts.join(' | ')}\nالمقتطف: ${r.excerpt}`;
    })
    .join('\n\n');

  const synthesisPrompt = `${opts.userPrompt}

نتائج البحث الموثّقة من المصادر المعتمدة المتاحة فقط (search_local_books وTanzil):
${groundedEvidenceSummary}

أخرج الآن الإجابة النهائية بصيغة JSON المطابقة للمخطط المطلوب، بناءً حصراً على النتائج المرفقة أعلاه.
تذكير حاسم:
- إذا لم تكن النتائج المرفقة تجيب فعلياً عن نص السؤال أو الحديث المطلوب (مثلاً إذا كان الحديث المذكور في السؤال غير موجود أو مختلقاً ولم يرد مطابِقه في النتائج أعلاه)، فاجعل hasReliableAnswer أو foundInIndexedSources يساوي false وقل صراحة: «${NOT_FOUND_IN_APPROVED_SOURCES_AR}» دون اختراع أي درجة أو حكم.
- لا تذكر درجة لحديث إلا إذا وُجدت صراحة في حقل «الدرجة المسجلة في المصدر» أعلاه.`;

  const remainingForSynthesis = deadline - Date.now();
  const finalResponse = await withHardTimeout(
    opts.ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: synthesisPrompt }] }],
      config: {
        abortSignal: abortController.signal,
        systemInstruction: combinedSystemInstruction,
        responseMimeType: 'application/json',
        responseSchema: opts.responseSchema
      }
    }),
    remainingForSynthesis,
    abortController
  );

  return {
    foundAnyResults: true,
    toolCallsCount: totalToolCalls,
    collectedResults,
    responseText: finalResponse.text || '{}',
    usedModel: model
  };
}
