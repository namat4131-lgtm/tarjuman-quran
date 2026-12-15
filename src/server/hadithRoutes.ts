import fs from 'fs';
import path from 'path';
import express from 'express';
import { Type } from '@google/genai';
import {
  browseAllNarrators,
  browseEncyclopediaHadiths,
  collectMatchedNarratorRecords,
  type EngineBookSourceMeta,
  type EngineParsedHadithInput,
  ensureEncyclopediaIndexLoaded,
  ensureNarratorIndexLoaded,
  ensureNarratorsSupplementLoaded,
  ensurePersistedBookLoaded,
  ensureSummaryFileLoaded,
  ensureSupplementReportLoaded,
  expandArabicSearchTokenVariants,
  findParallelNarrationsInIndex,
  getIndexedHadithsByNarrator,
  getIsnadCoverageStatus,
  getNarratorIndexCounts,
  getNarratorRecordById,
  getSingleHadithIsnadRecord,
  ISNAD_UNAVAILABLE_MESSAGE,
  loadPersistedBookPublic,
  markHadithShardsStale,
  matchesArabicVariantGroups,
  matchesArabicVariantInNormalizedText,
  normalizeArabicIsnadToken,
  processIsnadBatch,
  readPrebuiltBrowsePage1ShardJson,
  readPrebuiltNarratorsPage1ShardJson,
  readPrebuiltStatusShardJson,
  warmEncyclopediaIndexInBackground
} from './hadithIsnadEngine.ts';
import { resolveExistingDataFileSync } from './remoteDataStore.ts';
import type {
  HadithAttributeTag,
  HadithSectionFilterKey,
  IsnadVerificationStatus,
  JarhTadilGradeKey
} from '../data/hadithEncyclopediaTypes.ts';
import {
  getSupplementAuditReport,
  runSupplementAuditAndBatch,
  SUPPLEMENT_BOOK_IDS
} from './hadithSupplementEngine.ts';
import {
  getNarratorFull12Stats,
  invalidateNarratorFullStatsCache
} from './hadithNarratorStatsEngine.ts';
import {
  AI_REQUEST_TIMEOUT_MS,
  classifyGeminiError,
  createServerGeminiClient,
  getConfiguredGeminiModel,
  getGeminiLanguageDirective,
  logAiServerTelemetry,
  normalizeApiLanguage
} from './aiConfig.ts';
import {
  LOCAL_BOOKS_NOT_FOUND_AR,
  runDeterministicLocalSearch,
  runGeminiWithLocalBooksTool
} from './localBooksSearchTool.ts';
import { getNotFoundMessage } from '../data/sourceRegistry.ts';

interface OpenBookSourceConfig {
  bookId: string;
  bookTitleAr: string;
  authorAr: string;
  category: 'nine-books' | 'additional-sources';
  edition: string;
  approxSizeMb: number;
  verifiedHadithCount: number;
  verifiedChapterCount: number;
  sourceName: string;
  sourceLicense: string;
  url: string;
  localPersistedBook?: boolean;
}

/**
 * Strict hardcoded allowlist of verified open-licensed (MIT) classical Hadith JSON books.
 * Zero user-controlled URLs -> prevents SSRF completely.
 * Exact counts measured directly from the live MIT JSON datasets and refreshed automatically on load.
 */
const OPEN_BOOK_SOURCES: Record<string, OpenBookSourceConfig> = {
  bukhari: {
    bookId: 'bukhari',
    bookTitleAr: 'صحيح البخاري',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    category: 'nine-books',
    edition: 'الطبعة السلطانية بترقيم محمد فؤاد عبد الباقي',
    approxSizeMb: 2.6,
    verifiedHadithCount: 7277,
    verifiedChapterCount: 97,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/bukhari.json'
  },
  muslim: {
    bookId: 'muslim',
    bookTitleAr: 'صحيح مسلم',
    authorAr: 'الإمام مسلم بن الحجاج النيسابوري',
    category: 'nine-books',
    edition: 'ترقيم محمد فؤاد عبد الباقي',
    approxSizeMb: 2.1,
    verifiedHadithCount: 7459,
    verifiedChapterCount: 57,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/muslim.json'
  },
  'abu-dawud': {
    bookId: 'abu-dawud',
    bookTitleAr: 'سنن أبي داود',
    authorAr: 'الإمام أبو داود سليمان بن الأشعث السجستاني',
    category: 'nine-books',
    edition: 'ترقيم محمد محيي الدين عبد الحميد / العالمية',
    approxSizeMb: 1.6,
    verifiedHadithCount: 5276,
    verifiedChapterCount: 43,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/abudawud.json'
  },
  tirmidhi: {
    bookId: 'tirmidhi',
    bookTitleAr: 'جامع الترمذي',
    authorAr: 'الإمام أبو عيسى محمد بن عيسى الترمذي',
    category: 'nine-books',
    edition: 'تحقيق أحمد شاكر ومحمد فؤاد عبد الباقي',
    approxSizeMb: 1.4,
    verifiedHadithCount: 4053,
    verifiedChapterCount: 49,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/tirmidhi.json'
  },
  nasai: {
    bookId: 'nasai',
    bookTitleAr: 'سنن النسائي (المجتبى)',
    authorAr: 'الإمام أحمد بن شعيب النسائي',
    category: 'nine-books',
    edition: 'تحقيق عبد الفتاح أبو غدة (ترقيم العالمية)',
    approxSizeMb: 1.3,
    verifiedHadithCount: 5768,
    verifiedChapterCount: 52,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/nasai.json'
  },
  'ibn-majah': {
    bookId: 'ibn-majah',
    bookTitleAr: 'سنن ابن ماجه',
    authorAr: 'الإمام محمد بن يزيد بن ماجه القزويني',
    category: 'nine-books',
    edition: 'تحقيق محمد فؤاد عبد الباقي',
    approxSizeMb: 1.1,
    verifiedHadithCount: 4345,
    verifiedChapterCount: 38,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/ibnmajah.json'
  },
  malik: {
    bookId: 'malik',
    bookTitleAr: 'موطأ الإمام مالك',
    authorAr: 'الإمام مالك بن أنس الأصبحي',
    category: 'nine-books',
    edition: 'رواية يحيى الليثي (ترقيم محمد فؤاد عبد الباقي)',
    approxSizeMb: 0.7,
    verifiedHadithCount: 1860,
    verifiedChapterCount: 61,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/malik.json'
  },
  ahmad: {
    bookId: 'ahmad',
    bookTitleAr: 'مسند الإمام أحمد',
    authorAr: 'الإمام أحمد بن حنبل الشيباني',
    category: 'nine-books',
    edition: 'مسند الإمام أحمد الكامل (26,997 حديثاً)',
    approxSizeMb: 5.8,
    verifiedHadithCount: 26997,
    verifiedChapterCount: 1,
    sourceName: 'AhmedBaset / hadith-json + Sanadset 650K',
    sourceLicense: 'MIT License / CC BY 4.0 (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/ahmed.json',
    localPersistedBook: true
  },
  darimi: {
    bookId: 'darimi',
    bookTitleAr: 'سنن الدارمي',
    authorAr: 'الإمام عبد الله بن عبد الرحمن الدارمي',
    category: 'nine-books',
    edition: 'تحقيق حسين سليم أسد',
    approxSizeMb: 0.5,
    verifiedHadithCount: 3406,
    verifiedChapterCount: 24,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/the_9_books/darimi.json'
  },
  'aladab-almufrad': {
    bookId: 'aladab-almufrad',
    bookTitleAr: 'الأدب المفرد',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    category: 'additional-sources',
    edition: 'تحقيق محمد فؤاد عبد الباقي',
    approxSizeMb: 0.4,
    verifiedHadithCount: 1326,
    verifiedChapterCount: 57,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/other_books/aladab_almufrad.json'
  },
  shamail: {
    bookId: 'shamail',
    bookTitleAr: 'الشمائل المحمدية',
    authorAr: 'الإمام أبو عيسى محمد بن عيسى الترمذي',
    category: 'additional-sources',
    edition: 'تحقيق عزت عبيد الدعاس / مراجعة الألباني',
    approxSizeMb: 0.2,
    verifiedHadithCount: 403,
    verifiedChapterCount: 56,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/other_books/shamail_muhammadiyah.json'
  },
  bulugh: {
    bookId: 'bulugh',
    bookTitleAr: 'بلوغ المرام من أدلة الأحكام',
    authorAr: 'الحافظ ابن حجر العسقلاني',
    category: 'additional-sources',
    edition: 'تحقيق سمير الزهيري / عبد الله البسام',
    approxSizeMb: 0.5,
    verifiedHadithCount: 1767,
    verifiedChapterCount: 16,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/other_books/bulugh_almaram.json'
  },
  riyad: {
    bookId: 'riyad',
    bookTitleAr: 'رياض الصالحين',
    authorAr: 'الإمام محيي الدين يحيى بن شرف النووي',
    category: 'additional-sources',
    edition: 'تحقيق شعيب الأرنؤوط / ماهر الفحل',
    approxSizeMb: 0.6,
    verifiedHadithCount: 1896,
    verifiedChapterCount: 20,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/other_books/riyad_assalihin.json'
  },
  nawawi40: {
    bookId: 'nawawi40',
    bookTitleAr: 'الأربعون النووية',
    authorAr: 'الإمام محيي الدين يحيى بن شرف النووي',
    category: 'additional-sources',
    edition: 'متن الأربعين النووية المحقق (42 حديثاً)',
    approxSizeMb: 0.1,
    verifiedHadithCount: 42,
    verifiedChapterCount: 1,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/forties/nawawi40.json'
  },
  qudsi40: {
    bookId: 'qudsi40',
    bookTitleAr: 'الأربعون القدسية',
    authorAr: 'منتقى الأحاديث القدسية الصحيحة',
    category: 'additional-sources',
    edition: 'الأربعون القدسية المحققة (40 حديثاً)',
    approxSizeMb: 0.1,
    verifiedHadithCount: 40,
    verifiedChapterCount: 1,
    sourceName: 'AhmedBaset / hadith-json',
    sourceLicense: 'MIT License (مصدر مفتوح الترخيص)',
    url: 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/forties/qudsi40.json'
  },
  'ibn-khuzaymah': {
    bookId: 'ibn-khuzaymah',
    bookTitleAr: 'صحيح ابن خزيمة',
    authorAr: 'الإمام أبو بكر محمد بن إسحاق بن خزيمة النيسابوري',
    category: 'additional-sources',
    edition: 'تحقيق د. محمد مصطفى الأعظمي (Sanadset 650K)',
    approxSizeMb: 7.8,
    verifiedHadithCount: 2851,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  'ibn-hibban': {
    bookId: 'ibn-hibban',
    bookTitleAr: 'صحيح ابن حبان',
    authorAr: 'الإمام أبو حاتم محمد بن حبان البستي التميمي',
    category: 'additional-sources',
    edition: 'صحيح ابن حبان بترتيب ابن بلبان (Sanadset 650K)',
    approxSizeMb: 21.3,
    verifiedHadithCount: 7635,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  hakim: {
    bookId: 'hakim',
    bookTitleAr: 'المستدرك على الصحيحين',
    authorAr: 'الإمام أبو عبد الله محمد بن عبد الله الحاكم النيسابوري',
    category: 'additional-sources',
    edition: 'المستدرك على الصحيحين للحاكم (Sanadset 650K)',
    approxSizeMb: 21.9,
    verifiedHadithCount: 8231,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  daraqutni: {
    bookId: 'daraqutni',
    bookTitleAr: 'سنن الدارقطني',
    authorAr: 'الإمام أبو الحسن علي بن عمر الدارقطني البغدادي',
    category: 'additional-sources',
    edition: 'سنن الدارقطني (Sanadset 650K)',
    approxSizeMb: 0.9,
    verifiedHadithCount: 4229,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  'abu-yala': {
    bookId: 'abu-yala',
    bookTitleAr: 'مسند أبي يعلى الموصلي',
    authorAr: 'الحافظ أبو يعلى أحمد بن علي بن المثنى التميمي الموصلي',
    category: 'additional-sources',
    edition: 'مسند أبي يعلى الموصلي (Sanadset 650K)',
    approxSizeMb: 1.3,
    verifiedHadithCount: 7493,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  bazzar: {
    bookId: 'bazzar',
    bookTitleAr: 'مسند البزار (البحر الزخار)',
    authorAr: 'الحافظ أبو بكر أحمد بن عمرو بن عبد الخالق البزار البصري',
    category: 'additional-sources',
    edition: 'مسند البزار — جزئي بالمصدر (Sanadset 650K)',
    approxSizeMb: 0.6,
    verifiedHadithCount: 3315,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  'abd-al-razzaq': {
    bookId: 'abd-al-razzaq',
    bookTitleAr: 'مصنف عبد الرزاق',
    authorAr: 'الحافظ أبو بكر عبد الرزاق بن همام الصنعاني',
    category: 'additional-sources',
    edition: 'مصنف عبد الرزاق الصنعاني (Sanadset 650K)',
    approxSizeMb: 2.1,
    verifiedHadithCount: 18733,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  bayhaqi: {
    bookId: 'bayhaqi',
    bookTitleAr: 'السنن الكبرى للبيهقي',
    authorAr: 'الإمام أبو بكر أحمد بن الحسين البيهقي',
    category: 'additional-sources',
    edition: 'السنن الكبرى للبيهقي فقط (Sanadset 650K)',
    approxSizeMb: 5.1,
    verifiedHadithCount: 19916,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  tabarani: {
    bookId: 'tabarani',
    bookTitleAr: 'المعجم الكبير للطبراني',
    authorAr: 'الحافظ أبو القاسم سليمان بن أحمد الطبراني',
    category: 'additional-sources',
    edition: 'المعجم الكبير للطبراني فقط (Sanadset 650K)',
    approxSizeMb: 3.9,
    verifiedHadithCount: 21220,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  },
  'ibn-abi-shaybah': {
    bookId: 'ibn-abi-shaybah',
    bookTitleAr: 'مصنف ابن أبي شيبة',
    authorAr: 'الحافظ أبو بكر عبد الله بن محمد بن أبي شيبة العبسي',
    category: 'additional-sources',
    edition: 'مصنف ابن أبي شيبة (Sanadset 650K)',
    approxSizeMb: 4.1,
    verifiedHadithCount: 37224,
    verifiedChapterCount: 1,
    sourceName: 'Sanadset 650K — Mendeley Data',
    sourceLicense: 'CC BY 4.0 — Sanadset 650K (Mendeley Data)',
    url: '',
    localPersistedBook: true
  }
};

interface RawBookJson {
  id?: number;
  metadata?: {
    length?: number;
    arabic?: { title?: string; author?: string };
  };
  chapters?: Array<{
    id: number;
    bookId?: number;
    arabic?: string;
    english?: string;
  }>;
  hadiths?: Array<{
    id: number;
    idInBook: number;
    chapterId: number;
    bookId?: number;
    arabic?: string;
  }>;
}

interface ParsedChapter {
  id: number;
  bookId: string;
  titleAr: string;
  titleEn?: string;
  hadithCount: number;
}

interface ParsedHadith {
  id: number;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  bookId: string;
  bookTitleAr: string;
  fullText: string;
  isnadText: string;
  matnText: string;
  normalizedSearch: string;
  edition: string;
  sourceLicense: string;
  sourceName: string;
}

interface CachedBookData {
  bookId: string;
  fetchedAt: string;
  lastAccessedAt: number;
  config: OpenBookSourceConfig;
  chapters: ParsedChapter[];
  hadiths: ParsedHadith[];
}

const MAX_RAM_BOOKS = 6;
const bookCache = new Map<string, CachedBookData>();
const inflightFetches = new Map<string, Promise<CachedBookData>>();

function normalizeArabicText(input: string): string {
  return normalizeArabicIsnadToken(input);
}

function buildMatchedSnippet(fullText: string, variantGroups: string[][], maxLen = 400): string | undefined {
  const cleaned = (fullText || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return undefined;
  if (cleaned.length <= maxLen) return cleaned;
  // Find approximate position of first matching variant in normalized text
  const flatVariants = variantGroups.flat().filter((v) => v.length >= 2);
  // Scan words in original text to preserve diacritics while locating match
  const words = cleaned.split(' ');
  let matchWordIdx = -1;
  for (let i = 0; i < words.length; i++) {
    const nw = normalizeArabicIsnadToken(words[i]);
    if (!nw) continue;
    if (flatVariants.some((v) => matchesArabicVariantInNormalizedText(nw, v))) {
      matchWordIdx = i;
      break;
    }
  }
  if (matchWordIdx < 0) return cleaned.slice(0, maxLen).trim();
  const startWord = Math.max(0, matchWordIdx - 14);
  const endWord = Math.min(words.length, matchWordIdx + 32);
  const slice = words.slice(startWord, endWord).join(' ').trim();
  const prefix = startWord > 0 ? '… ' : '';
  const suffix = endWord < words.length ? ' …' : '';
  return `${prefix}${slice.slice(0, maxLen)}${suffix}`;
}

async function loadOpenBookBounded(bookId: string, timeoutMs = 3500): Promise<CachedBookData | null> {
  const cached = bookCache.get(bookId);
  if (cached) {
    cached.lastAccessedAt = Date.now();
    return cached;
  }
  try {
    return await Promise.race([
      loadOpenBook(bookId),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs))
    ]);
  } catch {
    return null;
  }
}

const FULL_TEXT_SEARCH_CACHE_MAX = 120;
const FULL_TEXT_SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const fullTextSearchCache = new Map<
  string,
  { ts: number; data: Map<string, { snippet?: string; scoreBoost?: number }> }
>();

async function collectFullTextMatchesForQuery(
  rawQuery: string,
  bookIdFilter: string
): Promise<Map<string, { snippet?: string; scoreBoost?: number }>> {
  const resultMap = new Map<string, { snippet?: string; scoreBoost?: number }>();
  const normQ = normalizeArabicIsnadToken(rawQuery);
  if (!normQ || normQ.length < 2) return resultMap;

  const cacheKey = `${bookIdFilter}::${normQ}::${bookCache.size}`;
  const cachedEntry = fullTextSearchCache.get(cacheKey);
  if (cachedEntry && Date.now() - cachedEntry.ts < FULL_TEXT_SEARCH_CACHE_TTL_MS) {
    return cachedEntry.data;
  }

  const tokens = normQ.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) return resultMap;
  const variantGroups = tokens.map(expandArabicSearchTokenVariants);

  // Strict book-filter isolation: if caller requested a specific book outside OPEN_BOOK_SOURCES, never leak Bukhari/Muslim
  if (bookIdFilter !== 'all' && !OPEN_BOOK_SOURCES[bookIdFilter]) {
    return resultMap;
  }

  // Target books: requested book OR Sahihain + any already cached full-text books
  const targetBookIds =
    bookIdFilter !== 'all'
      ? [bookIdFilter]
      : Array.from(new Set(['bukhari', 'muslim', ...Array.from(bookCache.keys())]));

  await Promise.all(
    targetBookIds.map(async (bid) => {
      const bookData = await loadOpenBookBounded(bid, 8000);
      if (!bookData) return;
      for (const h of bookData.hadiths) {
        if (matchesArabicVariantGroups(h.normalizedSearch, variantGroups)) {
          const snippet = buildMatchedSnippet(h.matnText || h.fullText, variantGroups, 400);
          const phraseBonus = tokens.length >= 2 && h.normalizedSearch.includes(normQ) ? 35 : 0;
          resultMap.set(`${h.bookId}:${h.idInBook}`, {
            snippet,
            scoreBoost: 92 + phraseBonus
          });
        }
      }
    })
  );

  if (fullTextSearchCache.size >= FULL_TEXT_SEARCH_CACHE_MAX) {
    const firstKey = fullTextSearchCache.keys().next().value;
    if (firstKey) fullTextSearchCache.delete(firstKey);
  }
  fullTextSearchCache.set(cacheKey, { ts: Date.now(), data: resultMap });

  return resultMap;
}

/**
 * Cleanly distinguishes Isnad (سند الحديث) from Matn (متن الحديث) for readable typography
 * without modifying or dropping a single Arabic word from the authentic text.
 */
function splitIsnadAndMatn(rawText: string): { isnadText: string; matnText: string } {
  const cleaned = (rawText || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return { isnadText: '', matnText: '' };

  // Look for quoted matn first («...» or "...")
  const quoteIdx = cleaned.search(/[«"]/);
  if (quoteIdx > 18 && quoteIdx < cleaned.length - 12) {
    return {
      isnadText: cleaned.slice(0, quoteIdx).trim(),
      matnText: cleaned.slice(quoteIdx).trim()
    };
  }

  // Look for Prophet ﷺ honorific followed by speech/action marker
  const prophetPatterns = [
    /(صلى الله عليه وسلم\s*(?:قال|يقول|كان|نهى|أمر|خطب|سئل|أنه|أن)?\s*[:،]?)/u,
    /(صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ\s*(?:قَالَ|يَقُولُ|كَانَ|نَهَى|أَمَرَ|أَنَّهُ)?\s*[:،]?)/u,
    /(ﷺ\s*(?:قَالَ|قال|يَقُولُ|يقول|كَانَ|كان)?\s*[:،]?)/u
  ];

  for (const regex of prophetPatterns) {
    const match = regex.exec(cleaned);
    if (match && match.index > 10) {
      const cut = match.index + match[0].length;
      if (cut < cleaned.length - 12) {
        return {
          isnadText: cleaned.slice(0, cut).trim(),
          matnText: cleaned.slice(cut).trim()
        };
      }
    }
  }

  // Fallback: colon after classical transmission verb near first half
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 15 && colonIdx < Math.min(280, cleaned.length - 18)) {
    return {
      isnadText: cleaned.slice(0, colonIdx + 1).trim(),
      matnText: cleaned.slice(colonIdx + 1).trim()
    };
  }

  return { isnadText: '', matnText: cleaned };
}

function evictOldestBookIfNeeded(): void {
  if (bookCache.size < MAX_RAM_BOOKS) return;
  let oldestKey: string | null = null;
  let oldestTs = Infinity;
  for (const [k, v] of bookCache.entries()) {
    if (v.lastAccessedAt < oldestTs) {
      oldestTs = v.lastAccessedAt;
      oldestKey = k;
    }
  }
  if (oldestKey) {
    bookCache.delete(oldestKey);
  }
}

async function loadOpenBook(bookId: string, forceRefresh = false): Promise<CachedBookData> {
  const config = OPEN_BOOK_SOURCES[bookId];
  if (!config) {
    throw new Error('BOOK_NOT_IN_OPEN_ALLOWLIST');
  }

  if (!forceRefresh) {
    const cached = bookCache.get(bookId);
    if (cached) {
      cached.lastAccessedAt = Date.now();
      return cached;
    }
  }

  const existingPromise = inflightFetches.get(bookId);
  if (existingPromise && !forceRefresh) {
    return existingPromise;
  }

  const fetchPromise = (async (): Promise<CachedBookData> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    try {
      if (config.localPersistedBook) {
        await ensurePersistedBookLoaded(config.bookId);
        const rawLocal = loadPersistedBookPublic(config.bookId);
        if (!rawLocal || !rawLocal.recordsByIdInBook) {
          throw new Error(`LOCAL_BOOK_MISSING_${config.bookId}`);
        }
        const rawRecords = Object.values(rawLocal.recordsByIdInBook || {}).sort(
          (a, b) => (Number(a.idInBook) || 0) - (Number(b.idInBook) || 0)
        );
        const chapterCounts = new Map<number, { titleAr: string; count: number }>();
        const parsedHadiths: ParsedHadith[] = [];

        for (let i = 0; i < rawRecords.length; i++) {
          const rec = rawRecords[i];
          const idInBook = Number(rec.idInBook) || i + 1;
          const chId = Number.isFinite(Number(rec.chapterId)) ? Number(rec.chapterId) : 0;
          const chapterTitleAr = (rec.chapterTitleAr || '').trim() || config.bookTitleAr;
          const isnadText = String(rec.routes?.[0]?.rawSegment || '').trim();
          const matnText = String(rec.excerpt || '').trim();
          const fullText =
            isnadText && matnText
              ? `${isnadText}: ${matnText}`
              : matnText || isnadText;
          if (!fullText) continue;

          const existingCh = chapterCounts.get(chId);
          if (existingCh) {
            existingCh.count += 1;
          } else {
            chapterCounts.set(chId, { titleAr: chapterTitleAr, count: 1 });
          }

          parsedHadiths.push({
            id: idInBook,
            idInBook,
            chapterId: chId,
            chapterTitleAr,
            bookId: config.bookId,
            bookTitleAr: config.bookTitleAr,
            fullText,
            isnadText,
            matnText: matnText || fullText,
            normalizedSearch: normalizeArabicText(`${chapterTitleAr} ${fullText}`),
            edition: config.edition,
            sourceLicense: config.sourceLicense,
            sourceName: config.sourceName
          });
        }

        const chapters: ParsedChapter[] = Array.from(chapterCounts.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([id, info]) => ({
            id,
            bookId: config.bookId,
            titleAr: info.titleAr,
            hadithCount: info.count
          }));

        config.verifiedHadithCount = parsedHadiths.length;
        config.verifiedChapterCount = chapters.length;

        evictOldestBookIfNeeded();
        const cachedData: CachedBookData = {
          bookId: config.bookId,
          fetchedAt: rawLocal.lastUpdatedAt || new Date().toISOString(),
          lastAccessedAt: Date.now(),
          config,
          chapters,
          hadiths: parsedHadiths
        };
        bookCache.set(bookId, cachedData);
        return cachedData;
      }

      const response = await fetch(config.url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TarjumanAlQuran-HadithEncyclopedia/1.0'
        }
      });
      if (!response.ok) {
        throw new Error(`UPSTREAM_HTTP_${response.status}`);
      }
      const raw = (await response.json()) as RawBookJson;
      const rawChapters = Array.isArray(raw.chapters) ? raw.chapters : [];
      const rawHadiths = Array.isArray(raw.hadiths) ? raw.hadiths : [];

      const chapterTitleMap = new Map<number, string>();
      const chapterCounts = new Map<number, number>();
      for (const ch of rawChapters) {
        const titleAr = (ch.arabic || '').trim() || `باب رقم ${ch.id}`;
        chapterTitleMap.set(ch.id, titleAr);
      }

      const parsedHadiths: ParsedHadith[] = [];
      for (const h of rawHadiths) {
        const fullText = (h.arabic || '').trim();
        if (!fullText) continue;
        const chId = Number(h.chapterId) || 0;
        chapterCounts.set(chId, (chapterCounts.get(chId) || 0) + 1);
        const chapterTitleAr = chapterTitleMap.get(chId) || 'أبواب الكتاب';
        const { isnadText, matnText } = splitIsnadAndMatn(fullText);

        parsedHadiths.push({
          id: Number(h.id) || parsedHadiths.length + 1,
          idInBook: Number(h.idInBook) || Number(h.id) || parsedHadiths.length + 1,
          chapterId: chId,
          chapterTitleAr,
          bookId: config.bookId,
          bookTitleAr: config.bookTitleAr,
          fullText,
          isnadText,
          matnText,
          normalizedSearch: normalizeArabicText(`${chapterTitleAr} ${fullText}`),
          edition: config.edition,
          sourceLicense: config.sourceLicense,
          sourceName: config.sourceName
        });
      }

      const chapters: ParsedChapter[] = rawChapters
        .map((ch) => ({
          id: Number(ch.id),
          bookId: config.bookId,
          titleAr: (ch.arabic || '').trim() || `كتاب رقم ${ch.id}`,
          titleEn: ch.english || undefined,
          hadithCount: chapterCounts.get(Number(ch.id)) || 0
        }))
        .filter((ch) => ch.hadithCount > 0 || ch.titleAr.length > 0);

      config.verifiedHadithCount = parsedHadiths.length;
      config.verifiedChapterCount = chapters.length;

      evictOldestBookIfNeeded();
      const cachedData: CachedBookData = {
        bookId: config.bookId,
        fetchedAt: new Date().toISOString(),
        lastAccessedAt: Date.now(),
        config,
        chapters,
        hadiths: parsedHadiths
      };
      bookCache.set(bookId, cachedData);
      return cachedData;
    } finally {
      clearTimeout(timeout);
      inflightFetches.delete(bookId);
    }
  })();

  inflightFetches.set(bookId, fetchPromise);
  return fetchPromise;
}

const ALLOWED_AI_VERDICTS = new Set([
  'صحيح',
  'حسن',
  'ضعيف',
  'ضعيف جداً',
  'موضوع',
  'مكذوب',
  'لم يُعثر عليه في المصادر المفهرسة',
  'مختلف في صحته',
  'لا تتوفر معلومات كافية للحكم على الحديث'
]);

const COLLECTOR_SHORT_NAMES: Record<string, string> = {
  bukhari: 'الإمام البخاري',
  muslim: 'الإمام مسلم',
  'abu-dawud': 'الإمام أبو داود',
  tirmidhi: 'الإمام الترمذي',
  nasai: 'الإمام النسائي',
  'ibn-majah': 'الإمام ابن ماجه',
  malik: 'الإمام مالك',
  ahmad: 'الإمام أحمد',
  darimi: 'الإمام الدارمي',
  'aladab-almufrad': 'الإمام البخاري',
  shamail: 'الإمام الترمذي',
  bulugh: 'الحافظ ابن حجر',
  riyad: 'الإمام النووي',
  nawawi40: 'الإمام النووي',
  qudsi40: 'الأربعون القدسية',
  'ibn-khuzaymah': 'الإمام ابن خزيمة',
  'ibn-hibban': 'الإمام ابن حبان',
  hakim: 'الإمام الحاكم',
  daraqutni: 'الإمام الدارقطني',
  'abu-yala': 'أبو يعلى الموصلي',
  bazzar: 'الإمام البزار',
  'abd-al-razzaq': 'عبد الرزاق الصنعاني',
  bayhaqi: 'الإمام البيهقي',
  tabarani: 'الإمام الطبراني',
  'ibn-abi-shaybah': 'ابن أبي شيبة'
};

export function getEngineBookSourcesMeta(): EngineBookSourceMeta[] {
  return Object.values(OPEN_BOOK_SOURCES).map((src) => ({
    bookId: src.bookId,
    bookTitleAr: src.bookTitleAr,
    collectorShortName: COLLECTOR_SHORT_NAMES[src.bookId] || src.authorAr,
    verifiedHadithCount: bookCache.get(src.bookId)?.hadiths.length || src.verifiedHadithCount
  }));
}

export async function loadBookHadithsForIsnadEngine(
  bookId: string
): Promise<EngineParsedHadithInput[]> {
  const data = await loadOpenBook(bookId);
  return data.hadiths.map((h) => ({
    id: h.id,
    idInBook: h.idInBook,
    chapterId: h.chapterId,
    chapterTitleAr: h.chapterTitleAr,
    bookId: h.bookId,
    bookTitleAr: h.bookTitleAr,
    fullText: h.fullText,
    isnadText: h.isnadText,
    matnText: h.matnText
  }));
}

let isIsnadBatchLocked = false;
const VALID_NARRATOR_ID_RE = /^[a-z0-9-]{2,80}$/;

export function createHadithApiRouter(): express.Router {
  const router = express.Router();

  // In-memory response caches for instant (<5ms) first-response delivery with gzip
  let cachedCatalogResponseJson: string | null = null;
  let cachedCatalogBuiltAt = 0;
  let cachedStatusResponseJson: string | null = null;
  let cachedCompactStatusResponseJson: string | null = null;
  let cachedNarratorsPage1Json: string | null = null;
  const cachedBrowseResponses = new Map<string, string>();
  const cachedSearchResponses = new Map<string, string>();
  const MAX_BROWSE_CACHE_ENTRIES = 60;
  const MAX_SEARCH_CACHE_ENTRIES = 80;

  const invalidateHadithApiResponseCaches = () => {
    cachedCatalogResponseJson = null;
    cachedStatusResponseJson = null;
    cachedCompactStatusResponseJson = null;
    cachedNarratorsPage1Json = null;
    cachedBrowseResponses.clear();
    cachedSearchResponses.clear();
    markHadithShardsStale();
  };

  const buildCatalogResponseJson = (): string => {
    const books = Object.values(OPEN_BOOK_SOURCES).map((src) => {
      const cached = bookCache.get(src.bookId);
      const actualHadithCount = cached ? cached.hadiths.length : src.verifiedHadithCount;
      const actualChapterCount = cached ? cached.chapters.length : src.verifiedChapterCount;
      return {
        bookId: src.bookId,
        bookTitleAr: src.bookTitleAr,
        authorAr: src.authorAr,
        category: src.category,
        edition: src.edition,
        approxSizeMb: src.approxSizeMb,
        sourceName: src.sourceName,
        sourceLicense: src.sourceLicense,
        actualHadithCount,
        actualChapterCount,
        cachedInServer: Boolean(cached),
        loadedHadithCount: cached?.hadiths.length || null,
        loadedChapterCount: cached?.chapters.length || null,
        lastSyncAt: cached?.fetchedAt || null
      };
    });

    const totalOpenHadiths = books.reduce((sum, b) => sum + b.actualHadithCount, 0);
    const totalSahihainHadiths = books
      .filter((b) => b.bookId === 'bukhari' || b.bookId === 'muslim')
      .reduce((sum, b) => sum + b.actualHadithCount, 0);

    let indexedSummary: {
      totalUniqueHadiths: number;
      gradedHadiths?: number;
      ungradedHadiths?: number;
      gradedPercent?: number;
      completeIsnadCount: number;
      totalVerifiedRoutes: number;
      totalCanonicalNarrators: number;
      narratorsWithFullBio?: number;
      maleNarratorsCount?: number;
      femaleNarratorsCount?: number;
      femaleSahabiyatCount?: number;
      femaleTabiiyatAndLaterCount?: number;
      updatedAt: string;
      gradeBreakdown: ReturnType<typeof getIsnadCoverageStatus>['gradeBreakdown'];
    } | undefined;
    try {
      const compactShardJson = readPrebuiltStatusShardJson(true);
      const compactShard = compactShardJson ? JSON.parse(compactShardJson) : null;
      const summaryFilePath = resolveExistingDataFileSync('data/hadith-isnad/summary.json');
      const rawSummary =
        summaryFilePath && fs.existsSync(summaryFilePath)
          ? JSON.parse(fs.readFileSync(summaryFilePath, 'utf8'))
          : null;
      const reportFilePath = resolveExistingDataFileSync('data/hadith-isnad/audit-round3-report.json');
      const auditReport =
        reportFilePath && fs.existsSync(reportFilePath)
          ? JSON.parse(fs.readFileSync(reportFilePath, 'utf8'))
          : null;

      const sourceData = compactShard?.gradeBreakdown?.primaryGrades
        ? compactShard
        : rawSummary?.gradeBreakdown?.primaryGrades
        ? rawSummary
        : null;

      if (sourceData) {
        const pg = sourceData.gradeBreakdown.primaryGrades;
        const attrs = sourceData.gradeBreakdown.attributes || {};
        const ov = sourceData.overall || {};
        const ns = sourceData.narratorsSummary || {};
        const primaryGrades = {
          sahih: Number(pg.sahih) || 0,
          hasan: Number(pg.hasan) || 0,
          daif: Number(pg.daif) || 0,
          'daif-jiddan': Number(pg['daif-jiddan']) || 0,
          mawdu: Number(pg.mawdu) || 0,
          unverified: Number(pg.unverified) || 0
        };
        const totalUnique =
          Number(ov.totalHadithsInDatabase) ||
          Object.values(primaryGrades).reduce((sum, count) => sum + count, 0);
        const gradedHadiths =
          Number(ov.gradedHadiths) || Math.max(0, totalUnique - primaryGrades.unverified);
        const ungradedHadiths =
          ov.ungradedHadiths !== undefined ? Number(ov.ungradedHadiths) : primaryGrades.unverified;
        const totalCanonicalNarrators = Number(
          ns.totalCanonicalNarrators ??
            ov.totalCanonicalNarrators ??
            auditReport?.narrators?.totalCanonicalNarrators ??
            0
        );
        const narratorsWithFullBio = Number(
          ns.narratorsWithFullBio ?? auditReport?.narrators?.narratorsWithFullBio ?? 0
        );

        if (totalUnique > 0) {
          indexedSummary = {
            totalUniqueHadiths: totalUnique,
            gradedHadiths,
            ungradedHadiths,
            gradedPercent:
              ov.gradedPercent !== undefined
                ? Number(ov.gradedPercent)
                : Number(((gradedHadiths / totalUnique) * 100).toFixed(2)),
            completeIsnadCount: Number(ov.completeIsnadCount) || 0,
            totalVerifiedRoutes: Number(ov.totalVerifiedRoutes) || 0,
            totalCanonicalNarrators,
            ...(narratorsWithFullBio > 0 ? { narratorsWithFullBio } : {}),
            ...(ns.maleNarratorsCount !== undefined
              ? { maleNarratorsCount: Number(ns.maleNarratorsCount) }
              : {}),
            ...(ns.femaleNarratorsCount !== undefined
              ? { femaleNarratorsCount: Number(ns.femaleNarratorsCount) }
              : {}),
            ...(ns.femaleSahabiyatCount !== undefined
              ? { femaleSahabiyatCount: Number(ns.femaleSahabiyatCount) }
              : {}),
            ...(ns.femaleTabiiyatAndLaterCount !== undefined
              ? { femaleTabiiyatAndLaterCount: Number(ns.femaleTabiiyatAndLaterCount) }
              : {}),
            updatedAt: String(sourceData.updatedAt || new Date().toISOString()),
            gradeBreakdown: {
              totalUniqueHadiths: totalUnique,
              primaryGrades,
              attributes: {
                munkar: Number(attrs.munkar) || 0,
                shadh: Number(attrs.shadh) || 0,
                malul: Number(attrs.malul) || 0,
                disputed: Number(attrs.disputed) || 0,
                'agreed-upon': Number(attrs['agreed-upon']) || 0,
                maqtu: Number(attrs.maqtu) || 0,
                mauquf: Number(attrs.mauquf) || 0,
                muallaq: Number(attrs.muallaq) || 0,
                mursal: Number(attrs.mursal) || 0,
                mutawatir: Number(attrs.mutawatir) || 0
              }
            }
          };
        }
      }
    } catch {
      // keep catalog fast even if summary file is unavailable
    }

    return JSON.stringify({
      ok: true,
      serverTime: new Date().toISOString(),
      openBooksCount: books.length,
      totalOpenHadiths,
      totalSahihainHadiths,
      books,
      indexedSummary
    });
  };

  // Instant (<5ms) warm-up of lightweight prebuilt shards on boot — ZERO event-loop blocking!
  try {
    cachedCatalogResponseJson = buildCatalogResponseJson();
    cachedCatalogBuiltAt = Date.now();
    cachedCompactStatusResponseJson = readPrebuiltStatusShardJson(true);
    const defaultBrowseShard = readPrebuiltBrowsePage1ShardJson('all');
    if (defaultBrowseShard) {
      cachedBrowseResponses.set('all|all|all|all|all|all|0|1|20', defaultBrowseShard);
    }
    const sahihBrowseShard = readPrebuiltBrowsePage1ShardJson('sahih');
    if (sahihBrowseShard) {
      cachedBrowseResponses.set('sahih|all|all|all|all|all|0|1|20', sahihBrowseShard);
    }
    cachedNarratorsPage1Json = readPrebuiltNarratorsPage1ShardJson();
  } catch (err) {
    console.warn('[HadithCache] Instant shard warm-up warning:', err);
  }
  // Keep startup memory lean (~150MB vs ~1.2GB); lightweight shards serve boot & page-1 tabs in <5ms,
  // while cross-book search loads the full index lazily on demand unless WARM_HADITH_INDEX=1.
  if (process.env.WARM_HADITH_INDEX === '1') {
    warmEncyclopediaIndexInBackground();
  }

  // 1. Live Open-Licensed Library Catalog & Real Verified Counts (in-memory cached, on-demand summary.json)
  router.get('/library/catalog', async (_req, res) => {
    if (!resolveExistingDataFileSync('data/hadith-isnad/summary.json')) {
      await ensureSummaryFileLoaded();
      cachedCatalogResponseJson = null;
    }
    if (!cachedCatalogResponseJson || Date.now() - cachedCatalogBuiltAt > 60_000) {
      cachedCatalogResponseJson = buildCatalogResponseJson();
      cachedCatalogBuiltAt = Date.now();
    }
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(cachedCatalogResponseJson);
  });

  // 2. Chapters list for a specific open-licensed book
  router.get('/library/book/:bookId/chapters', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    const forceRefresh = req.query.refresh === '1';

    if (!OPEN_BOOK_SOURCES[bookId]) {
      res.status(404).json({
        ok: false,
        error: 'هذا الكتاب مصنّف ضمن الفهرس والتخريج الموثّق ولم يتوفر له مصدر نصي مفتوح الترخيص بعد.'
      });
      return;
    }

    try {
      const data = await loadOpenBook(bookId, forceRefresh);
      res.json({
        ok: true,
        bookId: data.bookId,
        bookTitleAr: data.config.bookTitleAr,
        authorAr: data.config.authorAr,
        edition: data.config.edition,
        sourceName: data.config.sourceName,
        sourceLicense: data.config.sourceLicense,
        approxSizeMb: data.config.approxSizeMb,
        totalHadiths: data.hadiths.length,
        fetchedAt: data.fetchedAt,
        chapters: data.chapters
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر جلب أبواب الكتاب من المصدر المفتوح حالياً. يُرجى المحاولة لاحقاً.'
      });
    }
  });

  // 3. Paginated hadiths inside a book (with chapter, text, or exact hadithNumber filter)
  router.get('/library/book/:bookId/hadiths', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    if (!OPEN_BOOK_SOURCES[bookId]) {
      res.status(404).json({
        ok: false,
        error: 'الكتاب المطلوب غير متوفر كنص كامل مفتوح الترخيص.'
      });
      return;
    }

    const chapterIdRaw = req.query.chapterId ? Number(req.query.chapterId) : null;
    const hadithNumberRaw = req.query.hadithNumber ? Number(req.query.hadithNumber) : null;
    const q = String(req.query.q || '').trim().slice(0, 160);
    const page = Math.max(1, Math.trunc(Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(40, Number(req.query.limit) || 15));

    try {
      const data = await loadOpenBook(bookId);
      let list = data.hadiths;

      if (chapterIdRaw !== null && Number.isFinite(chapterIdRaw)) {
        list = list.filter((h) => h.chapterId === chapterIdRaw);
      }
      if (hadithNumberRaw !== null && Number.isFinite(hadithNumberRaw)) {
        list = list.filter((h) => h.idInBook === hadithNumberRaw || h.id === hadithNumberRaw);
      }
      if (q) {
        const normQ = normalizeArabicText(q);
        const tokens = normQ.split(' ').filter((t) => t.length > 0);
        if (tokens.length > 0) {
          const variantGroups = tokens.map(expandArabicSearchTokenVariants);
          list = list.filter((h) => matchesArabicVariantGroups(h.normalizedSearch, variantGroups));
        }
      }

      const total = list.length;
      const start = (page - 1) * limit;
      const items = list.slice(start, start + limit).map(({ normalizedSearch: _ns, ...pub }) => pub);

      res.json({
        ok: true,
        bookId: data.bookId,
        bookTitleAr: data.config.bookTitleAr,
        edition: data.config.edition,
        sourceLicense: data.config.sourceLicense,
        fetchedAt: data.fetchedAt,
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        items
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر تحميل أحاديث الكتاب حالياً. تحقق من الاتصال بالإنترنت وأعد المحاولة.'
      });
    }
  });

  // 3b. Single-Hadith Sequential Reading by Position or idInBook (for Full-Width Reader & Prev/Next)
  router.get('/library/book/:bookId/hadith-by-pos', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    if (!OPEN_BOOK_SOURCES[bookId]) {
      res.status(404).json({
        ok: false,
        error: 'الكتاب المطلوب غير متوفر كنص كامل مفتوح الترخيص.'
      });
      return;
    }

    const chapterIdRaw = req.query.chapterId ? Number(req.query.chapterId) : null;
    const idInBookRaw = req.query.idInBook ? Number(req.query.idInBook) : null;
    const posRaw = req.query.pos ? Number(req.query.pos) : null;

    try {
      const data = await loadOpenBook(bookId);
      let scope = data.hadiths;
      if (chapterIdRaw !== null && Number.isFinite(chapterIdRaw)) {
        scope = scope.filter((h) => h.chapterId === chapterIdRaw);
      }

      const totalInScope = scope.length;
      if (totalInScope === 0) {
        res.status(404).json({
          ok: false,
          error: 'لا توجد أحاديث ضمن النطاق المحدد.'
        });
        return;
      }

      let index = 0;
      if (idInBookRaw !== null && Number.isFinite(idInBookRaw)) {
        const foundIdx = scope.findIndex((h) => h.idInBook === idInBookRaw || h.id === idInBookRaw);
        index = foundIdx >= 0 ? foundIdx : 0;
      } else if (posRaw !== null && Number.isFinite(posRaw)) {
        index = Math.max(0, Math.min(totalInScope - 1, Math.floor(posRaw) - 1));
      }

      const { normalizedSearch: _ns, ...pub } = scope[index];
      const currentPos = index + 1;
      const isSahihain = bookId === 'bukhari' || bookId === 'muslim';

      res.json({
        ok: true,
        item: pub,
        currentPos,
        totalInScope,
        hasPrev: currentPos > 1,
        hasNext: currentPos < totalInScope,
        prevPos: currentPos > 1 ? currentPos - 1 : null,
        nextPos: currentPos < totalInScope ? currentPos + 1 : null,
        bookMeta: {
          bookId: data.bookId,
          bookTitleAr: data.config.bookTitleAr,
          authorAr: data.config.authorAr,
          edition: data.config.edition,
          sourceLicense: data.config.sourceLicense,
          isSahihain,
          gradePolicyLabel: isSahihain ? 'صحيح (من أصول الصحيحين)' : 'يُراجع التحقيق والتخريج الموثّق',
          gradePolicyNote: isSahihain
            ? 'صحيح — من أصح الكتب بعد كتاب الله تعالى بتلقي الأمة لأصول الصحيحين بالقبول.'
            : 'تُراجع درجة هذا الحديث في كتب التخريج وتحقيقات أهل العلم؛ التزاماً بالأمانة العلمية لا يُصدر النظام حكماً غير موثّق.'
        }
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر تحميل الحديث المطلوب حالياً. تحقق من الاتصال بالإنترنت وأعد المحاولة.'
      });
    }
  });

  // 4. Opt-in full book download for client IndexedDB offline reading
  router.get('/library/book/:bookId/download', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    if (!OPEN_BOOK_SOURCES[bookId]) {
      res.status(404).json({
        ok: false,
        error: 'هذا الكتاب لا يملك نسخة نصية مفتوحة الترخيص للتحميل.'
      });
      return;
    }

    try {
      const data = await loadOpenBook(bookId);
      const compactHadiths = data.hadiths.map(({ normalizedSearch: _ns, ...pub }) => pub);
      res.json({
        ok: true,
        bookId: data.bookId,
        bookTitleAr: data.config.bookTitleAr,
        edition: data.config.edition,
        sourceName: data.config.sourceName,
        sourceLicense: data.config.sourceLicense,
        downloadedAt: new Date().toISOString(),
        chapters: data.chapters,
        hadiths: compactHadiths
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر تجهيز نسخة الكتاب للتحميل حالياً.'
      });
    }
  });

  // 5. Fast Unified Cross-Book Live Search (full-text Sahihain/open books + 15-book encyclopedia index, paginated)
  router.get('/library/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 180);
    const rawBookId = String(req.query.bookId || 'all').trim();
    const bookId = rawBookId === 'all' || /^[a-z0-9-]+$/.test(rawBookId) ? rawBookId : 'all';
    const page = Math.max(1, Math.min(500, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(40, Number(req.query.limit) || 20));

    const normQ = normalizeArabicIsnadToken(q);
    if (normQ.length < 2) {
      res.status(400).json({ ok: false, error: 'أدخل كلمتين أو حرفين على الأقل للبحث في المكتبة.' });
      return;
    }
    const tokens = normQ.split(' ').filter((t) => t.length >= 2);
    if (tokens.length === 0) {
      res.status(400).json({ ok: false, error: 'عبارة البحث قصيرة جداً.' });
      return;
    }

    const extraFullTextMatches = await collectFullTextMatchesForQuery(q, bookId);
    const browseResult = browseEncyclopediaHadiths({
      grade: 'all',
      bookId,
      q,
      page,
      limit,
      extraFullTextMatches
    });

    const pagedItems = browseResult.items.map((item) => {
      const cachedBook = bookCache.get(item.bookId);
      const fullEntry = cachedBook?.hadiths.find((h) => h.idInBook === item.idInBook);
      const srcCfg = OPEN_BOOK_SOURCES[item.bookId];
      return {
        bookId: item.bookId,
        bookTitleAr: item.bookTitleAr,
        idInBook: item.idInBook,
        chapterId: item.chapterId,
        chapterTitleAr: item.chapterTitleAr,
        isnadText: fullEntry?.isnadText || '',
        matnText: fullEntry?.matnText || item.excerpt,
        fullText: fullEntry?.fullText || item.excerpt,
        edition: srcCfg?.edition || '',
        sourceLicense: srcCfg?.sourceLicense || 'MIT License'
      };
    });

    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json({
      ok: true,
      query: q,
      searchedBooks: bookId !== 'all' ? [bookId] : Object.keys(OPEN_BOOK_SOURCES),
      total: browseResult.total,
      page: browseResult.page,
      limit: browseResult.limit,
      totalPages: browseResult.totalPages,
      totalReturned: pagedItems.length,
      items: pagedItems
    });
  });

  // 6. AI Smart Hadith & Library Search (Section 7 — Strict Scholarly Guardrails + Local Deterministic Fallback)
  router.post('/ai-search', async (req, res) => {
    const startedAt = Date.now();
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 650) {
      const language = normalizeApiLanguage(req.body?.language ?? req.query?.lang);
      const validationMsg =
        language === 'en'
          ? 'Please enter a Hadith text, book title, or author name (2 to 650 characters) to search and verify.'
          : language === 'tr'
          ? 'Lütfen arama ve doğrulama için bir hadis metni, kitap adı veya müellif adı girin (2–650 karakter).'
          : language === 'ku'
          ? 'تکایە دەقی فەرموودە یان ناوی کتێب یان ناوی نووسەر بنووسە (لە نێوان ٢ بۆ ٦٥٠ پیت) بۆ گەڕان و پشتڕاستکردنەوە.'
          : 'يرجى إدخال نص حديث أو عنوان كتاب أو اسم مؤلف (بين حرفين و 650 حرفاً) للبحث والتحقق.';
      res.status(400).json({
        ok: false,
        error: validationMsg
      });
      return;
    }

    const language = normalizeApiLanguage(req.body?.language ?? req.query?.lang);
    const notFoundText = getNotFoundMessage(language);
    const model = getConfiguredGeminiModel();

    // Step 1: Deterministic local search across ALL 571 Islamic Library books, Hadith encyclopedia, and Tanzil Quran
    const localBundle = await runDeterministicLocalSearch(rawQuery, 'hadith');
    const directLibraryMatches = localBundle.hadithMatches.map((h) => ({
      bookId: h.bookId,
      bookTitleAr: h.bookTitleAr,
      idInBook: h.idInBook,
      chapterTitleAr: h.chapterTitleAr || 'أبواب الكتاب',
      excerpt: h.excerpt,
      gradeLabel: h.gradeLabel
    }));
    const libraryBookMatches = localBundle.libraryMatches;
    const quranMatches = localBundle.quranMatches;

    const ai = createServerGeminiClient();
    if (!ai) {
      const classified = classifyGeminiError(new Error('MISSING_API_KEY'), false, language);
      const durationMs = Date.now() - startedAt;
      logAiServerTelemetry({
        route: '/api/hadith/ai-search',
        model,
        httpStatus: classified.httpStatus,
        durationMs,
        errorCode: classified.errorCode
      });
      res.status(classified.httpStatus).json({
        ok: false,
        degraded: true,
        timedOut: false,
        errorCode: classified.errorCode,
        error: classified.userMessage,
        provider: model,
        durationMs,
        directLibraryMatches,
        libraryBookMatches,
        quranMatches,
        suggestions: localBundle.suggestions
      });
      return;
    }

    try {
      const groundedContextParts: string[] = [];
      if (directLibraryMatches.length > 0) {
        groundedContextParts.push(
          'مطابقات موسوعة الحديث المحلية:\n' +
            directLibraryMatches
              .map(
                (m, i) =>
                  `${i + 1}) ${m.bookTitleAr} — رقم ${m.idInBook} (${m.chapterTitleAr})${m.gradeLabel ? ` [الدرجة المسجلة: ${m.gradeLabel}]` : ' [الدرجة المسجلة: غير مذكورة في البيانات]'}: ${m.excerpt}`
              )
              .join('\n')
        );
      }
      if (libraryBookMatches.length > 0) {
        groundedContextParts.push(
          'مطابقات المكتبة الإسلامية المحلية (571 كتاباً):\n' +
            libraryBookMatches
              .slice(0, 6)
              .map(
                (b, i) =>
                  `${i + 1}) كتاب «${b.title}» — المؤلف: ${b.authorName} — التصنيف: ${b.categoryLabelAr} (${b.id})`
              )
              .join('\n')
        );
      }
      if (quranMatches.length > 0) {
        groundedContextParts.push(
          'مطابقات القرآن الكريم (مشروع تنزيل Tanzil.net — CC BY 3.0):\n' +
            quranMatches
              .map((q, i) => `${i + 1}) ${q.surahNameAr} آية ${q.ayahNumber}: ﴿ ${q.textUthmani} ﴾`)
              .join('\n')
        );
      }

      const groundedContext =
        groundedContextParts.length > 0
          ? groundedContextParts.join('\n\n')
          : 'لم يُعثر على مطابقة نصية مباشرة في المصادر المحلية المعتمدة حالياً.';

      const systemInstruction = `أنت باحث متخصص في علم الحديث الشريف والمصادر الإسلامية الموثّقة داخل تطبيق «ترجمان القرآن».
تلتزم التزاماً صارماً مطلقاً بهذه الضوابط العلمية:
1. لا يجوز أبداً اختراع حديث أو اختراع درجة حديث (صحيح/حسن/ضعيف) أو اختراع أقوال علماء أو أرقام أحاديث غير واردة في المصادر المرفقة.
2. لا يجوز أبداً الحكم على أي نص بأنه «مكذوب» أو «موضوع» لمجرد عدم العثور عليه في المصادر المفهرسة.
3. إذا كانت الدرجة غير مذكورة صراحة في حقل «الدرجة المسجلة» للحديث في النتائج المرفقة، فاختر:
   "لا تتوفر معلومات كافية للحكم على الحديث" ووضّح أن الدرجة غير مسجلة في البيانات المفهرسة دون اختراع حكم.
4. إذا لم يُعثر على الحديث أو النص المطلوب فعلياً في المصادر المرفقة، اجعل foundInIndexedSources: false واختر:
   "لم يُعثر عليه في المصادر المفهرسة" واكتب في presenceSummary بالضبط: «${notFoundText}» واجعل booksCited وscholarsRulings فارغين تماماً.
5. يجب أن تكون قيمة verdictStatus واحدة بالضبط من هذه القائمة الحصرية (بالعربية كما هي تماماً لترجمتها في الواجهة):
   "صحيح" | "حسن" | "ضعيف" | "ضعيف جداً" | "موضوع" | "مكذوب" | "لم يُعثر عليه في المصادر المفهرسة" | "مختلف في صحته" | "لا تتوفر معلومات كافية للحكم على الحديث".
6. لا تستخدم أي رموز نجوم أو زخارف تشتت القارئ في الإجابة.${getGeminiLanguageDirective(language)}`;

      const prompt = `سؤال الباحث أو نص الحديث أو عنوان الكتاب المطلوب فحصه:
"${rawQuery}"
لغة الإجابة المطلوبة: "${language}"

نتائج الفحص المباشر في المصادر المعتمدة المتاحة داخل التطبيق:
${groundedContext}

أجب بدقة وفق البنية المحددة اعتماداً حصراً على المصادر المرفقة أعلاه دون أي إضافة أو تخمين من الذاكرة.`;

      const hadithResponseSchema = {
        type: Type.OBJECT,
        properties: {
          foundInIndexedSources: { type: Type.BOOLEAN },
          verdictStatus: { type: Type.STRING },
          presenceSummary: { type: Type.STRING },
          booksCited: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                bookName: { type: Type.STRING },
                hadithNumber: { type: Type.STRING },
                chapterOrBab: { type: Type.STRING },
                note: { type: Type.STRING }
              },
              required: ['bookName', 'hadithNumber']
            }
          },
          chainsSummary: { type: Type.STRING },
          gradeExplanation: { type: Type.STRING },
          scholarsRulings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                scholar: { type: Type.STRING },
                ruling: { type: Type.STRING },
                source: { type: Type.STRING }
              },
              required: ['scholar', 'ruling', 'source']
            }
          },
          wordingDifferences: { type: Type.STRING },
          shawahidAndMutabaat: { type: Type.STRING },
          cautionNote: { type: Type.STRING }
        },
        required: [
          'foundInIndexedSources',
          'verdictStatus',
          'presenceSummary',
          'booksCited',
          'chainsSummary',
          'gradeExplanation',
          'scholarsRulings',
          'wordingDifferences',
          'shawahidAndMutabaat',
          'cautionNote'
        ]
      };

      const toolRun = await runGeminiWithLocalBooksTool({
        ai,
        model,
        systemInstruction,
        userPrompt: prompt,
        rawQuery,
        responseSchema: hadithResponseSchema,
        preferScope: 'hadith',
        preCollectedBundle: localBundle,
        timeoutMs: AI_REQUEST_TIMEOUT_MS
      });

      const durationMs = Date.now() - startedAt;
      const usedModel = toolRun.usedModel || model;

      if (!toolRun.foundAnyResults) {
        const nf = language === 'ar' ? LOCAL_BOOKS_NOT_FOUND_AR : notFoundText;
        logAiServerTelemetry({
          route: '/api/hadith/ai-search',
          model: usedModel,
          httpStatus: 200,
          durationMs
        });
        res.json({
          ok: true,
          language,
          durationMs,
          result: {
            query: rawQuery,
            foundInIndexedSources: false,
            verdictStatus: 'لم يُعثر عليه في المصادر المفهرسة',
            presenceSummary: nf,
            booksCited: [],
            chainsSummary: nf,
            gradeExplanation: nf,
            scholarsRulings: [],
            wordingDifferences: nf,
            shawahidAndMutabaat: nf,
            cautionNote: nf,
            directLibraryMatches,
            libraryBookMatches,
            quranMatches,
            suggestions: localBundle.suggestions,
            provider: usedModel,
            analyzedAt: new Date().toISOString()
          }
        });
        return;
      }

      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(toolRun.responseText || '{}');
      } catch {
        parsed = {};
      }

      const foundInSources = Boolean(parsed.foundInIndexedSources);
      const hasAnyLocalHadithGrade = directLibraryMatches.some((m) => Boolean(m.gradeLabel));
      const rawVerdict = String(parsed.verdictStatus || '').trim();

      let safeVerdict: string;
      if (!foundInSources) {
        safeVerdict = 'لم يُعثر عليه في المصادر المفهرسة';
      } else if (
        !hasAnyLocalHadithGrade &&
        ['صحيح', 'حسن', 'ضعيف', 'ضعيف جداً', 'موضوع', 'مكذوب'].includes(rawVerdict)
      ) {
        // Hard anti-fabrication guard: NEVER claim a grade when the local data has no recorded grade
        safeVerdict = 'لا تتوفر معلومات كافية للحكم على الحديث';
      } else if (ALLOWED_AI_VERDICTS.has(rawVerdict)) {
        safeVerdict = rawVerdict;
      } else if (directLibraryMatches.length > 0 || libraryBookMatches.length > 0) {
        safeVerdict = 'لا تتوفر معلومات كافية للحكم على الحديث';
      } else {
        safeVerdict = 'لم يُعثر عليه في المصادر المفهرسة';
      }

      const defaultTexts = {
        found:
          language === 'en'
            ? 'Matching records were found in the verified local sources.'
            : language === 'tr'
            ? 'Doğrulanmış yerel kaynaklarda eşleşen kayıtlar bulundu.'
            : language === 'ku'
            ? 'لە سەرچاوە ناوخۆییە باوەڕپێکراوەکاندا ئەنجامی هاوتا دۆزرایەوە.'
            : 'تم العثور على مطابقات في المصادر المحلية المعتمدة.',
        chains:
          language === 'en'
            ? 'Consult the cited primary collections for detailed Isnad chains.'
            : language === 'tr'
            ? 'Ayrıntılı isnad zincirleri için zikredilen ana kaynaklara başvurunuz.'
            : language === 'ku'
            ? 'بۆ وردەکاریی سەنەدەکان سەیری سەرچاوە سەرەکییە ئاماژەپێکراوەکان بکە.'
            : 'تُراجع الأسانيد التفصيلية في المصادر الأصلية المذكورة.',
        ungraded:
          language === 'en'
            ? 'No explicit Hadith grade is recorded in the local index for this entry; the system never fabricates an undocumented grade.'
            : language === 'tr'
            ? 'Bu kayıt için yerel fihristte açık bir hadis derecesi kaydedilmemiştir; sistem belgelenmemiş bir hüküm uydurmaz.'
            : language === 'ku'
            ? 'پلەی ئەم فەرموودەیە بە ڕاشکاوی لە پێرستی ناوخۆییدا تۆمار نەکراوە و سیستەم هیچ حوکمێکی نابەڵگەنامەکراو دروست ناکات.'
            : 'الدرجة غير مسجلة صراحة في الفهرس المحلي لهذا الموضع، ولا يخترع النظام حكماً غير موثّق في البيانات.',
        wording:
          language === 'en'
            ? 'No notable wording differences were detected in the available records.'
            : language === 'tr'
            ? 'Mevcut verilerde belirgin bir lafız farkı tespit edilmedi.'
            : language === 'ku'
            ? 'لە داتا بەردەستەکاندا هیچ جیاوازییەکی بەرچاوی وشەیی تۆمار نەکراوە.'
            : 'لم تُرصد فروق لفظية بارزة ضمن البيانات المتاحة.',
        shawahid:
          language === 'en'
            ? 'Consult classical Takhrij and Zawa’id works to verify corroborating narrations.'
            : language === 'tr'
            ? 'Şahit ve mütâbaatlar için tahric ve zevâid eserlerine başvurunuz.'
            : language === 'ku'
            ? 'بۆ دڵنیابوون لە شەواهید و موتەبەعات سەیری کتێبەکانی تەخریج و زەوائد بکە.'
            : 'تُراجع كتب التخريج والزوائد للتحقق من الشواهد والمتابعات.',
        caution:
          language === 'en'
            ? 'Scholarly Notice: Smart Search relies strictly on the app’s verified sources and never fabricates a Hadith or unrecorded grade.'
            : language === 'tr'
            ? 'İlmî Uyarı: Akıllı Arama yalnızca uygulamadaki doğrulanmış kaynaklara dayanır; kayıtlı olmayan bir hadis veya derece uydurmaz.'
            : language === 'ku'
            ? 'ئاگاداری زانستی: گەڕانی زیرەک تەنها پشت بە سەرچاوە باوەڕپێکراوەکانی ناو بەرنامەکە دەبەستێت و هیچ فەرموودە یان پلەیەکی تۆمارنەکراو دروست ناکات.'
            : 'تنبيه علمي: البحث الذكي يستند حصراً إلى المصادر المعتمدة داخل التطبيق ولا يخترع حديثاً أو درجة غير مسجلة.',
      };

      logAiServerTelemetry({
        route: '/api/hadith/ai-search',
        model: usedModel,
        httpStatus: 200,
        durationMs
      });

      res.json({
        ok: true,
        language,
        durationMs,
        result: {
          query: rawQuery,
          foundInIndexedSources: foundInSources,
          verdictStatus: safeVerdict,
          presenceSummary: foundInSources
            ? String(parsed.presenceSummary || defaultTexts.found)
            : notFoundText,
          booksCited:
            foundInSources && Array.isArray(parsed.booksCited) ? parsed.booksCited.slice(0, 12) : [],
          chainsSummary: foundInSources
            ? String(parsed.chainsSummary || defaultTexts.chains)
            : notFoundText,
          gradeExplanation: foundInSources
            ? !hasAnyLocalHadithGrade && directLibraryMatches.length > 0
              ? defaultTexts.ungraded
              : String(parsed.gradeExplanation || '')
            : notFoundText,
          scholarsRulings:
            foundInSources && hasAnyLocalHadithGrade && Array.isArray(parsed.scholarsRulings)
              ? parsed.scholarsRulings.slice(0, 8)
              : [],
          wordingDifferences: foundInSources
            ? String(parsed.wordingDifferences || defaultTexts.wording)
            : notFoundText,
          shawahidAndMutabaat: foundInSources
            ? String(parsed.shawahidAndMutabaat || defaultTexts.shawahid)
            : notFoundText,
          cautionNote: String(parsed.cautionNote || '') || defaultTexts.caution,
          directLibraryMatches,
          libraryBookMatches,
          quranMatches,
          suggestions: localBundle.suggestions,
          provider: usedModel,
          analyzedAt: new Date().toISOString()
        }
      });
    } catch (err) {
      const classified = classifyGeminiError(err, false, language);
      const durationMs = Date.now() - startedAt;
      logAiServerTelemetry({
        route: '/api/hadith/ai-search',
        model,
        httpStatus: classified.httpStatus,
        durationMs,
        errorCode: classified.errorCode
      });
      res.status(classified.httpStatus).json({
        ok: false,
        degraded: true,
        timedOut: classified.timedOut,
        errorCode: classified.errorCode,
        error: classified.userMessage,
        provider: model,
        durationMs,
        directLibraryMatches,
        libraryBookMatches,
        quranMatches,
        suggestions: localBundle.suggestions
      });
    }
  });

  // 7. Real Persisted Isnad Coverage & Audit Status (supports ?compact=1 for tiny ~4KB gzip first-screen response)
  router.get('/isnad-index/status', async (req, res) => {
    const isCompact = req.query.compact === '1' || req.query.compact === 'true';
    try {
      if (isCompact) {
        if (!cachedCompactStatusResponseJson) {
          const fromShard = readPrebuiltStatusShardJson(true);
          if (fromShard) {
            cachedCompactStatusResponseJson = fromShard;
          } else {
            await ensureSummaryFileLoaded();
            const fullStatus = getIsnadCoverageStatus(getEngineBookSourcesMeta());
            cachedStatusResponseJson = JSON.stringify(fullStatus);
            cachedCompactStatusResponseJson = JSON.stringify({
              ...fullStatus,
              narratorsSummary: {
                ...fullStatus.narratorsSummary,
                allNarratorHadithCounts: {}
              }
            });
          }
        }
        res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.send(cachedCompactStatusResponseJson);
        return;
      }

      if (!cachedStatusResponseJson) {
        const fromShard = readPrebuiltStatusShardJson(false);
        if (fromShard) {
          cachedStatusResponseJson = fromShard;
        } else {
          await Promise.all([ensureSummaryFileLoaded(), ensureNarratorIndexLoaded()]);
          const status = getIsnadCoverageStatus(getEngineBookSourcesMeta());
          cachedStatusResponseJson = JSON.stringify(status);
        }
      }
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(cachedStatusResponseJson);
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر قراءة إحصائيات فهرس شجرة الإسناد حالياً.'
      });
    }
  });

  // 8. Resumable Disk-Persisted Batch Isnad Processor (Preventing duplicates & saving after each batch)
  router.post('/isnad-index/process-batch', async (req, res) => {
    if (isIsnadBatchLocked) {
      res.status(409).json({
        ok: false,
        error: 'توجد دفعة فهرسة أسانيد قيد التنفيذ حالياً. يرجى الانتظار لحظات ثم المحاولة مجدداً.'
      });
      return;
    }

    const rawScope = typeof req.body?.scope === 'string' ? req.body.scope.trim() : 'sahihain';
    const scope: 'sahihain' | 'all' | 'book' =
      rawScope === 'all' || rawScope === 'book' ? rawScope : 'sahihain';
    const bookId = typeof req.body?.bookId === 'string' ? req.body.bookId.trim() : undefined;
    const rawBatchSize = Number(req.body?.batchSize);
    const batchSize = Number.isFinite(rawBatchSize)
      ? Math.max(50, Math.min(3000, Math.floor(rawBatchSize)))
      : 1000;

    if (scope === 'book' && (!bookId || !OPEN_BOOK_SOURCES[bookId])) {
      res.status(400).json({
        ok: false,
        error: 'معرّف الكتاب المحدد غير مدرج ضمن المصادر النصية المعتمدة.'
      });
      return;
    }

    isIsnadBatchLocked = true;
    try {
      const result = await processIsnadBatch({
        scope,
        bookId,
        batchSize,
        allSources: getEngineBookSourcesMeta(),
        loadBookHadiths: loadBookHadithsForIsnadEngine
      });
      invalidateHadithApiResponseCaches();
      res.json({
        ok: true,
        batchReport: result.batchReport,
        status: result.status
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر إتمام دفعة فهرسة الأسانيد حالياً. تحقق من الاتصال بالإنترنت وأعد المحاولة.'
      });
    } finally {
      isIsnadBatchLocked = false;
    }
  });

  // 9. Persisted or On-The-Fly Verified Isnad Tree Record for Any Single Hadith
  router.get('/isnad-index/hadith/:bookId/:idInBook', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    const idInBook = Number(req.params.idInBook);

    if (!OPEN_BOOK_SOURCES[bookId]) {
      res.status(404).json({
        ok: false,
        error: ISNAD_UNAVAILABLE_MESSAGE
      });
      return;
    }
    if (!Number.isInteger(idInBook) || idInBook < 1 || idInBook > 100000) {
      res.status(400).json({
        ok: false,
        error: 'رقم الحديث غير صالح.'
      });
      return;
    }

    try {
      const sources = getEngineBookSourcesMeta();
      const sourceMeta = sources.find((s) => s.bookId === bookId)!;
      const record = await getSingleHadithIsnadRecord({
        bookId,
        idInBook,
        sourceMeta,
        loadBookHadiths: loadBookHadithsForIsnadEngine
      });
      if (!record) {
        res.status(404).json({
          ok: false,
          error: ISNAD_UNAVAILABLE_MESSAGE
        });
        return;
      }
      res.json({
        ok: true,
        record,
        matchedNarrators: collectMatchedNarratorRecords(record)
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: ISNAD_UNAVAILABLE_MESSAGE
      });
    }
  });

  // 10. Real Indexed Hadiths Linked to a Specific Narrator (Male or Female)
  router.get('/isnad-index/narrator/:narratorId/hadiths', async (req, res) => {
    const narratorId = String(req.params.narratorId || '').trim();
    if (!VALID_NARRATOR_ID_RE.test(narratorId)) {
      res.status(400).json({
        ok: false,
        error: 'معرّف الراوي غير صالح.'
      });
      return;
    }

    const rawBookId = String(req.query.bookId || 'all').trim();
    const bookId = rawBookId === 'all' || OPEN_BOOK_SOURCES[rawBookId] ? rawBookId : 'all';
    const page = Math.max(1, Math.min(500, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));

    try {
      await ensureNarratorIndexLoaded();
      const data = getIndexedHadithsByNarrator({
        narratorId,
        bookId,
        page,
        limit
      });
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.json({
        ok: true,
        narratorId,
        ...data
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر جلب الأحاديث المرتبطة بالراوي حالياً.'
      });
    }
  });

  // 11. Complete Encyclopedia Multi-Faceted Search & 9-Grade Filter Across ALL 42,144+ Indexed Hadiths
  const ALLOWED_SECTION_GRADES = new Set<HadithSectionFilterKey>([
    'all',
    'sahih',
    'hasan',
    'daif',
    'daif-jiddan',
    'munkar',
    'shadh',
    'malul',
    'mawdu',
    'unverified',
    'mauquf',
    'maqtu',
    'disputed'
  ]);
  const ALLOWED_ATTRIBUTES = new Set<HadithAttributeTag>([
    'munkar',
    'shadh',
    'malul',
    'disputed',
    'mursal',
    'mauquf',
    'maqtu',
    'muallaq',
    'mutawatir',
    'agreed-upon'
  ]);
  const ALLOWED_NARRATOR_GRADES = new Set<JarhTadilGradeKey>([
    'prophet',
    'sahabi',
    'thiqah-thabt',
    'thiqah',
    'saduq-thabt',
    'saduq',
    'maqbul-mastur',
    'layyin',
    'daif',
    'daif-jiddan',
    'matruk',
    'muttaham',
    'kadhdhab',
    'mudallis',
    'majhul'
  ]);
  const ALLOWED_ISNAD_STATUSES = new Set<IsnadVerificationStatus>([
    'complete',
    'incomplete',
    'insufficient'
  ]);

  router.get('/encyclopedia/browse', async (req, res) => {
    const rawGrade = (String(req.query.grade || 'all').trim() === 'ungraded' ? 'unverified' : String(req.query.grade || 'all').trim()) as HadithSectionFilterKey;
    const grade: HadithSectionFilterKey = ALLOWED_SECTION_GRADES.has(rawGrade) ? rawGrade : 'all';

    const rawBookId = String(req.query.bookId || 'all').trim();
    const bookId = rawBookId === 'all' || /^[a-z0-9-]+$/.test(rawBookId) ? rawBookId : 'all';

    const rawDefect = String(req.query.defect || 'all').trim();
    const defect: HadithAttributeTag | 'all' = ALLOWED_ATTRIBUTES.has(rawDefect as HadithAttributeTag)
      ? (rawDefect as HadithAttributeTag)
      : 'all';

    const rawNarratorGrade = String(req.query.narratorGrade || 'all').trim();
    const narratorGrade: JarhTadilGradeKey | 'all' = ALLOWED_NARRATOR_GRADES.has(
      rawNarratorGrade as JarhTadilGradeKey
    )
      ? (rawNarratorGrade as JarhTadilGradeKey)
      : 'all';

    const rawIsnadStatus = String(req.query.isnadStatus || 'all').trim() === 'missing' ? 'insufficient' : String(req.query.isnadStatus || 'all').trim();
    const isnadStatus: IsnadVerificationStatus | 'all' = ALLOWED_ISNAD_STATUSES.has(
      rawIsnadStatus as IsnadVerificationStatus
    )
      ? (rawIsnadStatus as IsnadVerificationStatus)
      : 'all';

    const rawNarratorId = String(req.query.narratorId || 'all').trim();
    const narratorId =
      rawNarratorId !== 'all' && VALID_NARRATOR_ID_RE.test(rawNarratorId) ? rawNarratorId : 'all';

    const q = String(req.query.q || '').trim().slice(0, 140);
    const companion = String(req.query.companion || '').trim().slice(0, 90);
    const femaleOnly = req.query.femaleOnly === '1' || req.query.femaleOnly === 'true';
    const page = Math.max(1, Math.trunc(Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(40, Number(req.query.limit) || 20));

    try {
      const isCacheableBrowse = !q && !companion;
      const browseCacheKey = isCacheableBrowse
        ? `${grade}|${bookId}|${narratorId}|${narratorGrade}|${defect}|${isnadStatus}|${femaleOnly ? 1 : 0}|${page}|${limit}`
        : '';
      const searchCacheKey = !isCacheableBrowse
        ? `${grade}|${bookId}|${narratorId}|${narratorGrade}|${defect}|${isnadStatus}|${femaleOnly ? 1 : 0}|${page}|${limit}|${q}|${companion}`
        : '';

      if (isCacheableBrowse && cachedBrowseResponses.has(browseCacheKey)) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.send(cachedBrowseResponses.get(browseCacheKey)!);
        return;
      }

      if (!isCacheableBrowse && cachedSearchResponses.has(searchCacheKey)) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.send(cachedSearchResponses.get(searchCacheKey)!);
        return;
      }

      // Instant shard fast-path for default page-1 of any grade/attribute tab (zero 18MB index load!)
      const isDefaultPage1ShardCandidate =
        isCacheableBrowse &&
        page === 1 &&
        limit === 20 &&
        bookId === 'all' &&
        narratorId === 'all' &&
        narratorGrade === 'all' &&
        defect === 'all' &&
        isnadStatus === 'all' &&
        !femaleOnly;

      if (isDefaultPage1ShardCandidate) {
        const shardJson = readPrebuiltBrowsePage1ShardJson(grade);
        if (shardJson) {
          cachedBrowseResponses.set(browseCacheKey, shardJson);
          res.setHeader('Cache-Control', 'public, max-age=60');
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.send(shardJson);
          return;
        }
      }

      // Ensure encyclopedia-index.json.gz (and narrator supplement if filtering by narrator) is fetched on demand
      await Promise.all([
        ensureEncyclopediaIndexLoaded(),
        narratorGrade !== 'all' || narratorId !== 'all'
          ? ensureNarratorsSupplementLoaded()
          : Promise.resolve(true)
      ]);

      const extraFullTextMatches = q
        ? await collectFullTextMatchesForQuery(q, bookId)
        : undefined;

      const result = browseEncyclopediaHadiths({
        grade,
        bookId,
        q,
        companion,
        narratorId,
        narratorGrade,
        defect,
        isnadStatus,
        femaleOnly,
        page,
        limit,
        extraFullTextMatches
      });

      const serialized = JSON.stringify(result);
      if (isCacheableBrowse) {
        if (cachedBrowseResponses.size >= MAX_BROWSE_CACHE_ENTRIES) {
          const oldestKey = cachedBrowseResponses.keys().next().value;
          if (oldestKey !== undefined) cachedBrowseResponses.delete(oldestKey);
        }
        cachedBrowseResponses.set(browseCacheKey, serialized);
      } else {
        if (cachedSearchResponses.size >= MAX_SEARCH_CACHE_ENTRIES) {
          const oldestKey = cachedSearchResponses.keys().next().value;
          if (oldestKey !== undefined) cachedSearchResponses.delete(oldestKey);
        }
        cachedSearchResponses.set(searchCacheKey, serialized);
      }

      res.setHeader('Cache-Control', 'public, max-age=60');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(serialized);
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر البحث في فهرس الموسوعة الكامل حالياً.'
      });
    }
  });

  // 12. Complete Standalone Hadith Page API (Full Text + Grading + Scholar Rulings + Isnad Tree + Parallel Routes)
  router.get('/encyclopedia/hadith/:bookId/:idInBook', async (req, res) => {
    const bookId = String(req.params.bookId || '').trim();
    const idInBook = Number(req.params.idInBook);

    const config = OPEN_BOOK_SOURCES[bookId];
    if (!config) {
      res.status(404).json({
        ok: false,
        error: 'المصنّف المطلوب غير مدرج ضمن المصادر المعتمدة.'
      });
      return;
    }
    if (!Number.isInteger(idInBook) || idInBook < 1 || idInBook > 100000) {
      res.status(400).json({
        ok: false,
        error: 'رقم الحديث غير صالح.'
      });
      return;
    }

    try {
      let found: ParsedHadith | undefined;
      try {
        const bookData = await loadOpenBook(bookId);
        found = bookData.hadiths.find(
          (h) => h.idInBook === idInBook || h.id === idInBook
        );
      } catch {
        found = undefined;
      }

      if (!found) {
        await ensurePersistedBookLoaded(bookId);
        const persistedBook = loadPersistedBookPublic(bookId);
        const persistedRec = persistedBook?.recordsByIdInBook?.[String(idInBook)];
        if (persistedRec) {
          const isnadText = String(persistedRec.routes?.[0]?.rawSegment || '').trim();
          const matnText = String(persistedRec.excerpt || '').trim();
          const fullText =
            isnadText && matnText ? `${isnadText}: ${matnText}` : matnText || isnadText;
          found = {
            id: Number(persistedRec.idInBook) || idInBook,
            idInBook: Number(persistedRec.idInBook) || idInBook,
            chapterId: Number.isFinite(Number(persistedRec.chapterId))
              ? Number(persistedRec.chapterId)
              : 0,
            chapterTitleAr: (persistedRec.chapterTitleAr || '').trim() || config.bookTitleAr,
            bookId: config.bookId,
            bookTitleAr: config.bookTitleAr,
            fullText,
            isnadText,
            matnText: matnText || fullText,
            normalizedSearch: '',
            edition: config.edition,
            sourceLicense: config.sourceLicense,
            sourceName: config.sourceName
          };
        }
      }

      if (!found) {
        res.status(404).json({
          ok: false,
          error: 'لم يُعثر على الحديث المطلوب في هذا المصنّف.'
        });
        return;
      }

      const sources = getEngineBookSourcesMeta();
      const sourceMeta = sources.find((s) => s.bookId === bookId)!;
      const record = await getSingleHadithIsnadRecord({
        bookId,
        idInBook: found.idInBook,
        sourceMeta,
        loadBookHadiths: loadBookHadithsForIsnadEngine
      });

      if (!record) {
        res.status(404).json({
          ok: false,
          error: ISNAD_UNAVAILABLE_MESSAGE
        });
        return;
      }

      const parallelNarrations = findParallelNarrationsInIndex({
        bookId: found.bookId,
        idInBook: found.idInBook,
        matnText: found.matnText || found.fullText,
        limit: 6
      });

      res.json({
        ok: true,
        bookId: found.bookId,
        bookTitleAr: config.bookTitleAr,
        authorAr: config.authorAr,
        edition: config.edition,
        sourceLicense: config.sourceLicense,
        idInBook: found.idInBook,
        chapterId: found.chapterId,
        chapterTitleAr: found.chapterTitleAr,
        fullText: found.fullText,
        isnadText: found.isnadText,
        matnText: found.matnText,
        record,
        matchedNarrators: collectMatchedNarratorRecords(record),
        parallelNarrations
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر تحميل صفحة الحديث الكاملة حالياً. تحقق من الاتصال وأعد المحاولة.'
      });
    }
  });

  // 13. Comprehensive Hadith Supplement & Audit Dashboard Report
  router.get('/supplement/report', async (_req, res) => {
    try {
      await ensureSupplementReportLoaded();
      const report = getSupplementAuditReport();
      if (!report) {
        res.status(404).json({
          ok: false,
          error: 'لم يُنفّذ فحص الاستدراك الشامل بعد.'
        });
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.json(report);
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر قراءة تقرير مشروع الاستدراك الشامل حالياً.'
      });
    }
  });

  // 14. Resumable Supplement & Audit Batch Execution Endpoint
  router.post('/supplement/run-batch', async (req, res) => {
    if (isIsnadBatchLocked) {
      res.status(409).json({
        ok: false,
        error: 'توجد دفعة فهرسة أو استدراك قيد التنفيذ حالياً. يُرجى الانتظار لحظات ثم المحاولة مجدداً.'
      });
      return;
    }

    const reparseCoreBooks = req.body?.reparseCoreBooks === true;
    const requestedBooksRaw = Array.isArray(req.body?.bookIds) ? req.body.bookIds : [];
    const allowedSuppSet = new Set<string>(SUPPLEMENT_BOOK_IDS);
    const targetSupplementBookIds = requestedBooksRaw
      .map((x: unknown) => String(x || '').trim())
      .filter((id: string) => allowedSuppSet.has(id));

    isIsnadBatchLocked = true;
    try {
      const report = await runSupplementAuditAndBatch({
        allSources: getEngineBookSourcesMeta(),
        loadBookHadiths: loadBookHadithsForIsnadEngine,
        reparseCoreBooks,
        targetSupplementBookIds: targetSupplementBookIds.length > 0 ? targetSupplementBookIds : undefined
      });
      invalidateNarratorFullStatsCache();
      invalidateHadithApiResponseCaches();
      res.json(report);
    } catch {
      res.status(502).json({
        ok: false,
        error: 'تعذّر تنفيذ دفعة الاستدراك الشامل حالياً. تحقق من الاتصال بالإنترنت وأعد المحاولة.'
      });
    } finally {
      isIsnadBatchLocked = false;
    }
  });

  // 15. Audited 12-Metric Independent Narrator Statistics + Classical Source Comparison
  router.get('/narrator/:narratorId/full-stats', async (req, res) => {
    const narratorId = String(req.params.narratorId || '').trim();
    if (!VALID_NARRATOR_ID_RE.test(narratorId)) {
      res.status(400).json({
        ok: false,
        error: 'معرّف الراوي غير صالح.'
      });
      return;
    }
    try {
      await ensureNarratorIndexLoaded();
      const stats = getNarratorFull12Stats(narratorId);
      if (!stats) {
        res.status(404).json({
          ok: false,
          error: 'لم يُعثر على سجل لهذا الراوي في قاعدة بيانات الموسوعة.'
        });
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.json(stats);
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر احتساب الإحصائيات المستقلة للراوي حالياً.'
      });
    }
  });

  // 16. Extended Narrators Directory (Search & Paginate All 10,210 Narrators)
  router.get('/encyclopedia/narrators', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 120);
    const rawTabaqah = String(req.query.tabaqah || 'all').trim();
    const allowedTabaqat = new Set([
      'all',
      'sahabi',
      'tabii',
      'atba-tabii',
      'shaykh-musannif',
      'musannif'
    ]);
    const tabaqah = allowedTabaqat.has(rawTabaqah) ? rawTabaqah : 'all';
    const rawGender = String(req.query.gender || 'all').trim();
    const gender: 'all' | 'male' | 'female' =
      rawGender === 'male' || rawGender === 'female' ? rawGender : 'all';
    const page = Math.max(1, Math.min(1000, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(60, Number(req.query.limit) || 36));

    try {
      const isDefaultNarratorsPage1 =
        !q && tabaqah === 'all' && gender === 'all' && page === 1 && limit === 36;
      if (isDefaultNarratorsPage1) {
        if (!cachedNarratorsPage1Json) {
          const fromShard = readPrebuiltNarratorsPage1ShardJson();
          if (fromShard) {
            cachedNarratorsPage1Json = fromShard;
          } else {
            await ensureNarratorIndexLoaded();
            cachedNarratorsPage1Json = JSON.stringify(
              browseAllNarrators({ q, tabaqah, gender, page, limit })
            );
          }
        }
        res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.send(cachedNarratorsPage1Json);
        return;
      }
      await ensureNarratorIndexLoaded();
      const result = browseAllNarrators({ q, tabaqah, gender, page, limit });
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.json(result);
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر البحث في سجل رواة الموسوعة حالياً.'
      });
    }
  });

  // 17. Single Narrator Full Biography Lookup (Works for All 10,210 Narrators)
  router.get('/encyclopedia/narrator/:narratorId', async (req, res) => {
    const narratorId = String(req.params.narratorId || '').trim();
    if (!VALID_NARRATOR_ID_RE.test(narratorId)) {
      res.status(400).json({
        ok: false,
        error: 'معرّف الراوي غير صالح.'
      });
      return;
    }
    try {
      await ensureNarratorIndexLoaded();
      const narrator = getNarratorRecordById(narratorId);
      if (!narrator) {
        res.status(404).json({
          ok: false,
          error: 'لم يُعثر على ترجمة لهذا الراوي في قاعدة بيانات الموسوعة.'
        });
        return;
      }
      const counts = getNarratorIndexCounts(narratorId);
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.json({
        ok: true,
        narrator,
        indexedHadithCount: counts.hadiths,
        indexedRoutesCount: counts.routes
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'تعذّر جلب ترجمة الراوي حالياً.'
      });
    }
  });

  return router;
}
