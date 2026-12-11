import fs from 'fs';
import path from 'path';
import {
  type Content,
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

export const LOCAL_BOOKS_NOT_FOUND_AR = 'لم يُعثر عليه في كتب التطبيق الموجودة';
export const GEMINI_FLASH_MODEL = 'gemini-2.5-flash';
const FALLBACK_FLASH_MODELS = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;
const MAX_LOCAL_RESULTS_PER_CALL = 8;
const MAX_TOOL_CALLS = 3;

export interface LocalBookSearchResult {
  sourceType: 'hadith' | 'islamic-library' | 'bayan-qa';
  bookName: string;
  numberOrId: string;
  chapterOrBab: string;
  excerpt: string;
  gradeLabel?: string;
}

interface IslamicLibraryBookRecord {
  id: string;
  title: string;
  alternativeTitles?: string[];
  authorName?: string;
  primaryCategory?: string;
  summary?: string;
  volumes?: Array<{ title?: string }>;
}

interface CachedLibraryEntry {
  book: IslamicLibraryBookRecord;
  normalizedSearch: string;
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

let islamicLibraryCache: CachedLibraryEntry[] | null = null;
let bayanQaCache: CachedBayanEntry[] | null = null;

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
  'ماهو'
]);

function getIslamicLibraryIndex(): CachedLibraryEntry[] {
  if (islamicLibraryCache && islamicLibraryCache.length > 0) return islamicLibraryCache;
  try {
    const resolvedRemoteCache = getRemoteCacheFilePath('data/islamicLibrary.resolved.json');
    const filePath =
      resolveExistingDataFileSync('data/islamicLibrary.json') ||
      (fs.existsSync(resolvedRemoteCache) ? resolvedRemoteCache : null);
    if (!filePath || !fs.existsSync(filePath)) {
      return [];
    }
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
      books?: IslamicLibraryBookRecord[];
    };
    const books = Array.isArray(raw?.books) ? raw.books : [];
    const entries = books.map((book) => {
      const volTitles = Array.isArray(book.volumes)
        ? book.volumes.map((v) => v.title || '').join(' ')
        : '';
      const altTitles = Array.isArray(book.alternativeTitles)
        ? book.alternativeTitles.join(' ')
        : '';
      return {
        book,
        normalizedSearch: normalizeArabicIsnadToken(
          `${book.title || ''} ${altTitles} ${book.authorName || ''} ${book.primaryCategory || ''} ${book.summary || ''} ${volTitles}`
        )
      };
    });
    if (entries.length > 0) {
      islamicLibraryCache = entries;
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

function extractCoreTokens(normQ: string): string[] {
  const allTokens = normQ.split(' ').filter((t) => t.length >= 2);
  const nonFiller = allTokens.filter((t) => !ARABIC_QUERY_FILLERS.has(t));
  return (nonFiller.length > 0 ? nonFiller : allTokens).slice(0, 6);
}

/**
 * Searches ONLY within the app's local verified data sources:
 * 1) data/hadith-isnad (all books indexed in encyclopedia-index.json)
 * 2) Verified Bayan QA bank (VERIFIED_BAYAN_QA_BANK)
 * 3) data/islamicLibrary.json
 * Strictly zero web search or external lookups. Returns up to 8 results.
 */
export function executeSearchLocalBooks(
  rawQuery: string,
  preferScope: 'hadith' | 'bayan' = 'hadith'
): LocalBookSearchResult[] {
  const cleaned = String(rawQuery || '').trim().slice(0, 220);
  const normQ = normalizeArabicIsnadToken(cleaned);
  if (!normQ || normQ.length < 2) return [];

  const coreTokens = extractCoreTokens(normQ);
  if (coreTokens.length === 0) return [];
  const variantGroups = coreTokens.map(expandArabicSearchTokenVariants);

  const scored: Array<{ result: LocalBookSearchResult; score: number; dedupKey: string }> = [];

  // 1. Search ALL indexed books in data/hadith-isnad (encyclopedia-index.json)
  const hadithHits = browseEncyclopediaHadiths({
    grade: 'all',
    bookId: 'all',
    q: cleaned,
    page: 1,
    limit: 8
  });

  const collectedHadithItems = [...(hadithHits.items || [])];
  if (collectedHadithItems.length < 4 && coreTokens.length > 0) {
    const candidateQueries: string[] = [];
    const core4 = coreTokens.slice(0, 4).join(' ');
    if (normalizeArabicIsnadToken(core4) !== normQ) candidateQueries.push(core4);
    if (coreTokens.length >= 2) {
      candidateQueries.push(coreTokens.slice(0, 2).join(' '));
      if (coreTokens.length >= 3) {
        candidateQueries.push(`${coreTokens[1]} ${coreTokens[2]}`);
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
    const baseScore = preferScope === 'hadith' ? 140 - i * 4 : 110 - i * 4;
    const sahihBonus = item.bookId === 'bukhari' || item.bookId === 'muslim' ? 14 : 0;
    scored.push({
      dedupKey: `hadith:${item.bookId}:${item.idInBook}`,
      score: baseScore + sahihBonus,
      result: {
        sourceType: 'hadith',
        bookName: item.bookTitleAr,
        numberOrId: String(item.idInBook),
        chapterOrBab: item.chapterTitleAr || 'أبواب الكتاب',
        excerpt: item.excerpt,
        gradeLabel: item.primaryGradeLabelAr
      }
    });
  }

  // 2. Search Verified Bayan QA bank (مسائل البيان الموثقة)
  const bayanEntries = getBayanQaIndex();
  const minBayanHits = coreTokens.length <= 2 ? coreTokens.length : Math.ceil(coreTokens.length * 0.55);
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
      const scopeBase = preferScope === 'bayan' ? 150 : 95;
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
          bookName: 'مسائل البيان الموثقة (ترجمان القرآن)',
          numberOrId: entry.id,
          chapterOrBab: entry.category,
          excerpt: excerptParts.join(' | ').slice(0, 620)
        }
      });
    }
  }

  // 3. Search data/islamicLibrary.json
  const libraryEntries = getIslamicLibraryIndex();
  const minLibHits = coreTokens.length <= 2 ? coreTokens.length : Math.ceil(coreTokens.length * 0.65);
  for (const entry of libraryEntries) {
    let matchedCount = 0;
    for (const group of variantGroups) {
      if (matchesArabicVariantGroups(entry.normalizedSearch, [group])) {
        matchedCount++;
      }
    }
    if (matchedCount >= minLibHits) {
      const ratio = matchedCount / coreTokens.length;
      const exactBonus = entry.normalizedSearch.includes(normQ) ? 25 : 0;
      scored.push({
        dedupKey: `lib:${entry.book.id}`,
        score: 75 + Math.round(ratio * 35) + exactBonus,
        result: {
          sourceType: 'islamic-library',
          bookName: entry.book.title,
          numberOrId: entry.book.id,
          chapterOrBab: entry.book.primaryCategory || entry.book.authorName || 'المكتبة الإسلامية',
          excerpt: `${entry.book.authorName ? `المؤلف: ${entry.book.authorName} — ` : ''}${entry.book.summary || ''}`.slice(
            0,
            420
          )
        }
      });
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

export const SEARCH_LOCAL_BOOKS_DECLARATION: FunctionDeclaration = {
  name: 'search_local_books',
  description:
    'أداة بحث داخلية تبحث حصراً في كتب التطبيق الموجودة (فهرس موسوعة الحديث النبوي، والمكتبة الإسلامية، ومسائل البيان الموثقة). استدعِها قبل الإجابة للعثور على النصوص والأحكام الموثقة بصياغات مناسبة، وحتى 3 مرات عند الحاجة.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          'عبارة البحث بالعربية (كلمات مفتاحية واضحة من الحديث أو المسألة أو اسم الكتاب) للبحث داخل كتب التطبيق فقط.'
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

export const AI_REQUEST_TIMEOUT_MS = 30_000;
export const AI_TIMEOUT_ERROR_CODE = 'AI_REQUEST_TIMEOUT';
export const AI_ERROR_USER_MESSAGE_AR = 'تعذّر الرد الآن، حاول مرة أخرى';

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

function isFallbackEligibleError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number } | null)?.status;
  return (
    status === 404 ||
    status === 503 ||
    status === 429 ||
    /not found|NOT_FOUND|no longer available|is not supported|deprecated|unknown model|UNAVAILABLE|high demand|overloaded|RESOURCE_EXHAUSTED/i.test(
      msg
    )
  );
}

async function runGroundedSingleModel(opts: {
  ai: GoogleGenAI;
  model: string;
  combinedSystemInstruction: string;
  userPrompt: string;
  rawQuery?: string;
  responseSchema: Schema;
  preferScope: 'hadith' | 'bayan';
  temperature?: number;
  deadline: number;
  preCollected: LocalBookSearchResult[];
}): Promise<GroundedGeminiToolRunResult> {
  const { model, deadline } = opts;
  const abortController = new AbortController();
  const tempCfg = typeof opts.temperature === 'number' ? { temperature: opts.temperature } : {};

  const allCollectedMap = new Map<string, LocalBookSearchResult>();
  let totalToolCalls = opts.preCollected.length > 0 ? 1 : 0;

  const addHits = (hits: LocalBookSearchResult[]) => {
    for (const hit of hits) {
      const key = `${hit.sourceType}:${hit.bookName}:${hit.numberOrId}`;
      if (!allCollectedMap.has(key)) {
        allCollectedMap.set(key, hit);
      }
    }
  };
  addHits(opts.preCollected);

  // If upfront local search returned nothing, allow ONE fast Gemini tool turn to rephrase classical Arabic keywords
  if (allCollectedMap.size === 0) {
    const tools = [{ functionDeclarations: [SEARCH_LOCAL_BOOKS_DECLARATION] }];
    const remainingForTool = deadline - Date.now();
    const stepResponse = await withHardTimeout(
      opts.ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: opts.userPrompt }] }],
        config: {
          systemInstruction: opts.combinedSystemInstruction,
          ...tempCfg,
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
      }
    }
  }

  const collectedResults = Array.from(allCollectedMap.values());

  // Strict grounding rule: if local books returned nothing, do NOT fabricate from memory.
  if (collectedResults.length === 0) {
    return {
      foundAnyResults: false,
      toolCallsCount: totalToolCalls,
      collectedResults: [],
      responseText: '',
      usedModel: model
    };
  }

  // Single fast grounded JSON synthesis call on gemini-2.5-flash (strictly bounded by remaining timeout)
  const groundedEvidenceSummary = collectedResults
    .slice(0, 10)
    .map(
      (r, idx) =>
        `${idx + 1}) الكتاب: ${r.bookName} | الرقم/المعرّف: ${r.numberOrId} | الباب: ${r.chapterOrBab}${r.gradeLabel ? ` | الدرجة المسجلة: ${r.gradeLabel}` : ''}\nالمقتطف: ${r.excerpt}`
    )
    .join('\n\n');

  const synthesisPrompt = `${opts.userPrompt}

نتائج البحث الداخلي الموثّقة من كتب التطبيق فقط (search_local_books):
${groundedEvidenceSummary}

أخرج الآن الإجابة النهائية بصيغة JSON المطابقة للمخطط المطلوب، بناءً حصراً على النتائج الداخلية أعلاه ومع نسبة كل نص أو حكم إلى كتابه ورقمه بدقة، دون أي بحث ويب أو إضافة من خارج هذه النتائج.`;

  const remainingForSynthesis = deadline - Date.now();
  const finalResponse = await withHardTimeout(
    opts.ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: synthesisPrompt }] }],
      config: {
        systemInstruction: opts.combinedSystemInstruction,
        ...tempCfg,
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

/**
 * Runs strictly `gemini-2.5-flash` grounded ONLY in the app's local books & verified issues:
 * - Searches local books (`data/hadith-isnad`, `VERIFIED_BAYAN_QA_BANK`, `data/islamicLibrary.json`) with ZERO web search.
 * - Enforces a hard 30-second maximum timeout (`timeoutMs`, default 30,000 ms).
 * - If no local results exist, returns foundAnyResults=false so callers return «لم يُعثر عليه في كتب التطبيق الموجودة».
 */
export async function runGeminiWithLocalBooksTool(opts: {
  ai: GoogleGenAI;
  model?: string;
  systemInstruction: string;
  userPrompt: string;
  rawQuery?: string;
  responseSchema: Schema;
  preferScope: 'hadith' | 'bayan';
  temperature?: number;
  timeoutMs?: number;
}): Promise<GroundedGeminiToolRunResult> {
  const toolGroundingAddendum = `

قيد صارم إلزامي للبحث الداخلي (كتب التطبيق فقط):
- ممنوع منعاً باتاً استخدام أي بحث ويب أو استكمال معلومات أو أحاديث أو أرقام أو أحكام من ذاكرة النموذج خارج نتائج كتب التطبيق المرفقة.
- تُبنى الإجابة النهائية حصراً على النتائج الداخلية المرجعة مع نسبة كل حكم أو نص إلى اسم كتابه ورقمه كما ورد في النتائج.
- إذا لم توجد نتيجة مطابقة في كتب التطبيق، فالجواب حرفياً هو: «${LOCAL_BOOKS_NOT_FOUND_AR}».`;

  const combinedSystemInstruction = `${opts.systemInstruction}${toolGroundingAddendum}`;
  const timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : AI_REQUEST_TIMEOUT_MS;
  const deadline = Date.now() + Math.max(5_000, timeoutMs);

  // Ensure external data indexes are available on demand before local search (production deploys exclude data/)
  await Promise.all([
    ensureEncyclopediaIndexLoaded().catch(() => {}),
    ensureLibraryDbLoaded().catch(() => {})
  ]);

  // Fast upfront local-books search once across all candidate models (strictly local data, zero web search)
  const initialSearchText = (opts.rawQuery || opts.userPrompt || '').trim();
  const preCollected =
    initialSearchText.length >= 2
      ? executeSearchLocalBooks(initialSearchText, opts.preferScope)
      : [];

  const primaryModel = (opts.model || GEMINI_FLASH_MODEL).trim() || GEMINI_FLASH_MODEL;
  const candidateModels = [
    primaryModel,
    ...FALLBACK_FLASH_MODELS.filter((m) => m !== primaryModel)
  ];

  let lastErr: unknown = null;
  for (let i = 0; i < candidateModels.length; i++) {
    const model = candidateModels[i];
    if (Date.now() >= deadline) {
      throw new Error(AI_TIMEOUT_ERROR_CODE);
    }
    try {
      return await runGroundedSingleModel({
        ai: opts.ai,
        model,
        combinedSystemInstruction,
        userPrompt: opts.userPrompt,
        rawQuery: opts.rawQuery,
        responseSchema: opts.responseSchema,
        preferScope: opts.preferScope,
        temperature: opts.temperature,
        deadline,
        preCollected
      });
    } catch (err) {
      lastErr = err;
      const isTimeout = err instanceof Error && err.message === AI_TIMEOUT_ERROR_CODE;
      if (isTimeout) throw err;
      if (i < candidateModels.length - 1 && isFallbackEligibleError(err)) {
        console.warn(
          `[LocalBooksAI] Model "${model}" unavailable/overloaded, falling back to "${candidateModels[i + 1]}":`,
          err instanceof Error ? err.message : String(err)
        );
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Gemini request failed');
}
