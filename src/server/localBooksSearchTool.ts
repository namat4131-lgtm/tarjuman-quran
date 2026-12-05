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
  expandArabicSearchTokenVariants,
  matchesArabicVariantGroups,
  normalizeArabicIsnadToken
} from './hadithIsnadEngine.ts';
import { VERIFIED_BAYAN_QA_BANK } from '../data/alBayanData.ts';

export const LOCAL_BOOKS_NOT_FOUND_AR = 'لم يُعثر عليه في كتب التطبيق الموجودة';
export const GEMINI_FLASH_MODEL = 'gemini-2.5-flash';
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
  if (islamicLibraryCache) return islamicLibraryCache;
  try {
    const filePath = path.resolve(process.cwd(), 'data', 'islamicLibrary.json');
    if (!fs.existsSync(filePath)) {
      islamicLibraryCache = [];
      return islamicLibraryCache;
    }
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
      books?: IslamicLibraryBookRecord[];
    };
    const books = Array.isArray(raw?.books) ? raw.books : [];
    islamicLibraryCache = books.map((book) => {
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
    return islamicLibraryCache;
  } catch {
    islamicLibraryCache = [];
    return islamicLibraryCache;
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
    const coreQuery = coreTokens.slice(0, 4).join(' ');
    if (normalizeArabicIsnadToken(coreQuery) !== normQ) {
      const relaxed = browseEncyclopediaHadiths({
        grade: 'all',
        bookId: 'all',
        q: coreQuery,
        page: 1,
        limit: 8
      });
      const seenH = new Set(collectedHadithItems.map((i) => `${i.bookId}:${i.idInBook}`));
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

const FALLBACK_ACTIVE_MODELS = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'];

function isModelUnavailableOrOverloaded(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('404') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('no longer available') ||
    msg.includes('not found for API version') ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand')
  );
}

async function runToolFlowForModel(opts: {
  ai: GoogleGenAI;
  model: string;
  combinedSystemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  preferScope: 'hadith' | 'bayan';
  temperature?: number;
}): Promise<GroundedGeminiToolRunResult> {
  const isGemini4 = opts.model.startsWith('gemini-4-');
  const tempCfg = !isGemini4 && typeof opts.temperature === 'number' ? { temperature: opts.temperature } : {};
  const tools = [{ functionDeclarations: [SEARCH_LOCAL_BOOKS_DECLARATION] }];

  const conversation: Content[] = [
    { role: 'user', parts: [{ text: opts.userPrompt }] }
  ];

  const allCollectedMap = new Map<string, LocalBookSearchResult>();
  let totalToolCalls = 0;
  let capturedFinalJsonText = '';

  // Allow up to 3 tool calls total; turn 0 forces search_local_books, subsequent turns allow AUTO tool call or direct JSON answer
  for (let turn = 0; turn <= MAX_TOOL_CALLS; turn++) {
    const canCallTools = totalToolCalls < MAX_TOOL_CALLS;
    const isMandatoryFirstTurn = turn === 0;

    const stepResponse = await opts.ai.models.generateContent({
      model: opts.model,
      contents: conversation,
      config: {
        systemInstruction: opts.combinedSystemInstruction,
        ...tempCfg,
        ...(canCallTools
          ? {
              tools,
              toolConfig: {
                functionCallingConfig: isMandatoryFirstTurn
                  ? {
                      mode: FunctionCallingConfigMode.ANY,
                      allowedFunctionNames: ['search_local_books']
                    }
                  : {
                      mode: FunctionCallingConfigMode.AUTO
                    }
              }
            }
          : {}),
        ...(!isMandatoryFirstTurn
          ? {
              responseMimeType: 'application/json',
              responseSchema: opts.responseSchema
            }
          : {})
      }
    });

    const candidateContent = stepResponse.candidates?.[0]?.content;
    const calls = stepResponse.functionCalls || [];

    if (!calls.length) {
      capturedFinalJsonText = stepResponse.text || '';
      break;
    }

    if (candidateContent) {
      conversation.push(candidateContent);
    }

    const responseParts: NonNullable<Content['parts']> = [];
    for (const call of calls) {
      if (call.name !== 'search_local_books') continue;
      if (totalToolCalls >= MAX_TOOL_CALLS) {
        responseParts.push({
          functionResponse: {
            ...(call.id ? { id: call.id } : {}),
            name: 'search_local_books',
            response: {
              ok: false,
              note: 'تم بلوغ الحد الأقصى لاستدعاءات الأداة (3 مرات). ابنِ الإجابة الآن من النتائج السابقة فقط.',
              results: []
            }
          }
        });
        continue;
      }

      totalToolCalls++;
      const queryArg =
        typeof (call.args as Record<string, unknown> | undefined)?.query === 'string'
          ? String((call.args as Record<string, unknown>).query)
          : '';
      const hits = executeSearchLocalBooks(queryArg, opts.preferScope);
      for (const hit of hits) {
        const key = `${hit.sourceType}:${hit.bookName}:${hit.numberOrId}`;
        if (!allCollectedMap.has(key)) {
          allCollectedMap.set(key, hit);
        }
      }

      responseParts.push({
        functionResponse: {
          ...(call.id ? { id: call.id } : {}),
          name: 'search_local_books',
          response: {
            ok: true,
            query: queryArg,
            totalReturned: hits.length,
            results: hits.map((h) => ({
              bookName: h.bookName,
              number: h.numberOrId,
              chapterOrBab: h.chapterOrBab,
              excerpt: h.excerpt,
              ...(h.gradeLabel ? { gradeLabel: h.gradeLabel } : {})
            }))
          }
        }
      });
    }

    if (responseParts.length > 0) {
      conversation.push({ role: 'user', parts: responseParts });
    }
  }

  const collectedResults = Array.from(allCollectedMap.values());

  // Strict grounding rule: if tool returned nothing across all attempts, do NOT fabricate from memory.
  if (collectedResults.length === 0) {
    return {
      foundAnyResults: false,
      toolCallsCount: totalToolCalls,
      collectedResults: [],
      responseText: '',
      usedModel: opts.model
    };
  }

  // If the AUTO turn already returned valid JSON, return it immediately (saves an extra API call!)
  if (capturedFinalJsonText.trim().startsWith('{')) {
    return {
      foundAnyResults: true,
      toolCallsCount: totalToolCalls,
      collectedResults,
      responseText: capturedFinalJsonText,
      usedModel: opts.model
    };
  }

  // Fallback synthesis turn if all 3 turns were tool calls
  const groundedEvidenceSummary = collectedResults
    .slice(0, 12)
    .map(
      (r, idx) =>
        `${idx + 1}) الكتاب: ${r.bookName} | الرقم/المعرّف: ${r.numberOrId} | الباب: ${r.chapterOrBab}${r.gradeLabel ? ` | الدرجة المسجلة: ${r.gradeLabel}` : ''}\nالمقتطف: ${r.excerpt}`
    )
    .join('\n\n');

  conversation.push({
    role: 'user',
    parts: [
      {
        text: `بناءً حصراً على نتائج أداة search_local_books أعلاه (المُلخّصة أدناه)، أخرج الآن الإجابة النهائية بصيغة JSON المطابقة للمخطط المطلوب، مع نسبة كل حكم أو نص إلى كتابه ورقمه بالضبط دون أي إضافة من خارج هذه النتائج:\n\n${groundedEvidenceSummary}`
      }
    ]
  });

  const finalResponse = await opts.ai.models.generateContent({
    model: opts.model,
    contents: conversation,
    config: {
      systemInstruction: opts.combinedSystemInstruction,
      ...tempCfg,
      responseMimeType: 'application/json',
      responseSchema: opts.responseSchema
    }
  });

  return {
    foundAnyResults: true,
    toolCallsCount: totalToolCalls,
    collectedResults,
    responseText: finalResponse.text || '{}',
    usedModel: opts.model
  };
}

/**
 * Runs Gemini with the mandatory local-only `search_local_books` tool:
 * - Turn 1 forces calling `search_local_books` before answering.
 * - Allows up to 3 total tool calls with alternative phrasings.
 * - If all tool calls return 0 results, immediately returns foundAnyResults=false
 *   so callers return the exact literal message: «لم يُعثر عليه في كتب التطبيق الموجودة».
 * - Otherwise produces the final structured JSON response strictly grounded ONLY in tool outputs.
 */
export async function runGeminiWithLocalBooksTool(opts: {
  ai: GoogleGenAI;
  model?: string;
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  preferScope: 'hadith' | 'bayan';
  temperature?: number;
}): Promise<GroundedGeminiToolRunResult> {
  const primaryModel = opts.model || GEMINI_FLASH_MODEL;
  const toolGroundingAddendum = `

قيد صارم إلزامي للبحث الداخلي (search_local_books):
- يجب استدعاء الأداة search_local_books للبحث في كتب التطبيق الموجودة فقط قبل الإجابة (ويمكنك استدعاؤها حتى 3 مرات بصياغات مختلفة عند الحاجة).
- ممنوع منعاً باتاً استخدام أي بحث ويب أو استكمال معلومات أو أحاديث أو أرقام أو أحكام من ذاكرة النموذج خارج نتائج الأداة search_local_books.
- تُبنى الإجابة النهائية حصراً على نتائج الأداة المرجعة مع نسبة كل حكم أو نص إلى اسم كتابه ورقمه كما ورد في نتائج الأداة.
- إذا لم ترجع الأداة أي نتيجة مطابقة، فالجواب حرفياً هو: «${LOCAL_BOOKS_NOT_FOUND_AR}».`;

  const combinedSystemInstruction = `${opts.systemInstruction}${toolGroundingAddendum}`;
  const candidateModels = Array.from(new Set([primaryModel, ...FALLBACK_ACTIVE_MODELS]));

  let lastErr: unknown = null;
  for (const candidateModel of candidateModels) {
    try {
      return await runToolFlowForModel({
        ai: opts.ai,
        model: candidateModel,
        combinedSystemInstruction,
        userPrompt: opts.userPrompt,
        responseSchema: opts.responseSchema,
        preferScope: opts.preferScope,
        temperature: opts.temperature
      });
    } catch (err) {
      lastErr = err;
      if (!isModelUnavailableOrOverloaded(err)) {
        throw err;
      }
      console.warn(
        `[LocalBooksTool] Model "${candidateModel}" unavailable/overloaded, trying next active model...`
      );
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('ALL_GEMINI_MODELS_UNAVAILABLE');
}
