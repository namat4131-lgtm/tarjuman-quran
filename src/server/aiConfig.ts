import { GoogleGenAI } from '@google/genai';

export type ApiLanguage = 'ar' | 'en' | 'tr' | 'ku';

/**
 * Single centralized Gemini AI configuration for server-side routes only.
 * Never exposed to client bundles; API keys are read strictly from server env.
 *
 * Note: Live API verification showed `gemini-2.5-flash` returning HTTP 404 NOT_FOUND
 * ("This model models/gemini-2.5-flash is no longer available to new users. Please update your code
 * to use models/gemini-3.5-flash-lite"). `DEFAULT_GEMINI_MODEL` therefore defaults to the active
 * `gemini-3.5-flash-lite` model and can be overridden via the documented `GEMINI_MODEL` env var.
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const AI_REQUEST_TIMEOUT_MS = 48_000;
export const AI_TIMEOUT_ERROR_CODE = 'AI_REQUEST_TIMEOUT';

export type AiErrorCode =
  | 'MISSING_API_KEY'
  | 'AI_REQUEST_TIMEOUT'
  | 'RATE_LIMITED'
  | 'BAD_REQUEST'
  | 'MODEL_NOT_FOUND'
  | 'UPSTREAM_ERROR';

export interface ClassifiedAiError {
  httpStatus: number;
  errorCode: AiErrorCode;
  userMessage: string;
  userMessageAr: string;
  timedOut: boolean;
}

export function normalizeApiLanguage(raw: unknown): ApiLanguage {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'en' || val.startsWith('en-')) return 'en';
  if (val === 'tr' || val.startsWith('tr-')) return 'tr';
  if (val === 'ku' || val === 'ckb' || val.startsWith('ku-') || val.startsWith('ckb-')) return 'ku';
  return 'ar';
}

/**
 * Returns an explicit output-language directive for Gemini prompts while strictly
 * preserving Arabic Quranic verses, quoted Hadith matn, and book titles verbatim.
 */
export function getGeminiLanguageDirective(language: ApiLanguage): string {
  if (language === 'en') {
    return `\n\nLANGUAGE REQUIREMENT: Write all explanations, summaries, evidence commentary, scholarly notes, and caution notes in clear, accurate English. Keep Quranic verses (inside ﴿ ﴾), quoted Arabic Hadith texts (matn), and Arabic library book titles/author names verbatim in their original Arabic script (you may briefly clarify their meaning in English alongside them). Do NOT write UI prose in Arabic.`;
  }
  if (language === 'tr') {
    return `\n\nDİL GEREKSİNİMİ: Tüm açıklamaları, özetleri, delil izahlarını, ilmî notları ve uyarıları açık, akıcı ve sahih İslami Türkçe ile yazın. Kur'an ayetlerini (﴿ ﴾ içinde), nakledilen Arapça hadis metinlerini ve Arapça kitap/müellif adlarını orijinal Arapça metniyle aynen koruyun (gerekirse yanında Türkçe açıklamasını verin).`;
  }
  if (language === 'ku') {
    return `\n\nداواکاریی زمان: هەموو ڕوونکردنەوە، کورتە، شیکردنەوەی بەڵگە، تێبینیی زانستی و ئاگادارییەکان بە کوردیی ناوەندیی سۆرانیی پاراو و بە ڕێنووسی عەرەبیی کوردی (ڕ ڵ ڤ گ چ پ ژ ێ ۆ ە) بنووسە — هەرگیز ڕێنووسی لاتینی بەکارمەهێنە. ئایەتە قورئانییەکان (لەناو ﴿ ﴾) و مەتنی فەرموودە و ناوی کتێبە عەرەبییەکان وەک خۆیان بە عەرەبی بپارێزە.`;
  }
  return '';
}

/**
 * Reads the Gemini API key strictly on the server from supported platform env variables.
 * Never logs or returns the key value anywhere.
 */
export function getGeminiApiKey(): string {
  const fromGemini = typeof process.env.GEMINI_API_KEY === 'string' ? process.env.GEMINI_API_KEY.trim() : '';
  if (fromGemini) return fromGemini;
  const fromGeneric = typeof process.env.API_KEY === 'string' ? process.env.API_KEY.trim() : '';
  return fromGeneric;
}

/**
 * Returns the active Gemini model from the single central config (overridable via GEMINI_MODEL).
 */
export function getConfiguredGeminiModel(): string {
  const fromEnv = typeof process.env.GEMINI_MODEL === 'string' ? process.env.GEMINI_MODEL.trim() : '';
  return fromEnv || DEFAULT_GEMINI_MODEL;
}

/**
 * Creates a server-side @google/genai client with the required telemetry header.
 * Returns null if no server API key is configured.
 */
export function createServerGeminiClient(explicitApiKey?: string): GoogleGenAI | null {
  const apiKey = (explicitApiKey !== undefined ? explicitApiKey : getGeminiApiKey()).trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

const ERROR_MESSAGES: Record<AiErrorCode, Record<ApiLanguage, string>> = {
  AI_REQUEST_TIMEOUT: {
    ar: 'انتهت مهلة الرد من خدمة الذكاء الاصطناعي، حاول مجدداً. تم عرض النتائج المحلية المتاحة أدناه.',
    en: 'The AI service timed out. Please try again. Available local results are displayed below.',
    tr: 'Yapay zekâ yanıtı zaman aşımına uğradı. Lütfen tekrar deneyin. Mevcut yerel sonuçlar aşağıda gösterildi.',
    ku: 'کاتی وەڵامی خزمەتگوزاری زیرەکی دەستکرد تەواو بوو، دووبارە هەوڵبدەرەوە. ئەنجامە ناوخۆییەکان لە خوارەوە پیشاندران.',
  },
  MISSING_API_KEY: {
    ar: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً؛ تم عرض النتائج المحلية المتاحة من كتب التطبيق أدناه.',
    en: 'The AI explanation service is not configured right now; available local results from the app library are shown below.',
    tr: 'Yapay zekâ servisi şu anda yapılandırılmamış; uygulama kütüphanesinden yerel sonuçlar aşağıda gösterildi.',
    ku: 'خزمەتگوزاری زیرەکی دەستکرد لە ئێستادا ڕێکنەخراوە؛ ئەنجامە ناوخۆییەکانی کتێبەکانی بەرنامە لە خوارەوە پیشاندران.',
  },
  RATE_LIMITED: {
    ar: 'خدمة الذكاء الاصطناعي مشغولة مؤقتاً بسبب كثرة الطلبات، حاول مجدداً بعد قليل. تم عرض النتائج المحلية أدناه.',
    en: 'The AI service is temporarily busy due to high demand. Please retry shortly. Local results are shown below.',
    tr: 'Yoğunluk nedeniyle yapay zekâ servisi geçici olarak meşgul. Biraz sonra tekrar deneyin. Yerel sonuçlar aşağıda gösterildi.',
    ku: 'خزمەتگوزاری زیرەکی دەستکرد بەهۆی زۆریی داواکارییەوە کاتییانە سەرقاڵە، کەمێکی تر هەوڵبدەرەوە. ئەنجامە ناوخۆییەکان لە خوارەوە پیشاندران.',
  },
  MODEL_NOT_FOUND: {
    ar: 'تعذّر الوصول إلى نموذج الذكاء الاصطناعي المحدد حالياً؛ تم عرض النتائج المحلية المتاحة أدناه.',
    en: 'Could not reach the configured AI model right now; available local results are shown below.',
    tr: 'Belirtilen yapay zekâ modeline şu anda ulaşılamadı; mevcut yerel sonuçlar aşağıda gösterildi.',
    ku: 'لە ئێستادا نەتوانرا پەیوەندی بە مۆدێلی زیرەکی دەستکردەوە بکرێت؛ ئەنجامە ناوخۆییەکان لە خوارەوە پیشاندران.',
  },
  BAD_REQUEST: {
    ar: 'تعذّر معالجة الطلب عبر خدمة الذكاء الاصطناعي حالياً؛ تم عرض النتائج المحلية المتاحة أدناه.',
    en: 'Could not process the request via the AI service right now; available local results are shown below.',
    tr: 'İstek şu anda yapay zekâ servisiyle işlenemedi; mevcut yerel sonuçlar aşağıda gösterildi.',
    ku: 'لە ئێستادا نەتوانرا داواکارییەکە لە ڕێگەی زیرەکی دەستکردەوە پرۆسێس بکرێت؛ ئەنجامە ناوخۆییەکان لە خوارەوە پیشاندران.',
  },
  UPSTREAM_ERROR: {
    ar: 'الشرح الذكي غير متاح مؤقتاً، حاول مجدداً بعد قليل. تم عرض النتائج المحلية الموثقة أدناه.',
    en: 'Smart explanation is temporarily unavailable. Please try again shortly. Verified local results are shown below.',
    tr: 'Akıllı açıklama geçici olarak kullanılamıyor. Biraz sonra tekrar deneyin. Doğrulanmış yerel sonuçlar aşağıda gösterildi.',
    ku: 'شیکردنەوەی زیرەک بە شێوەی کاتی بەردەست نییە، کەمێکی تر هەوڵبدەرەوە. ئەنجامە ناوخۆییە باوەڕپێکراوەکان لە خوارەوە پیشاندران.',
  },
};

/**
 * Classifies Gemini / network / timeout errors into safe, specific localized user messages
 * without leaking API keys, raw stack traces, or sensitive internals.
 */
export function classifyGeminiError(
  err: unknown,
  forcedTimeout = false,
  language: ApiLanguage = 'ar'
): ClassifiedAiError {
  const msg = err instanceof Error ? err.message : String(err || '');
  const rawStatus =
    Number((err as { status?: number; code?: number } | null)?.status) ||
    Number((err as { code?: number } | null)?.code) ||
    0;

  const make = (httpStatus: number, errorCode: AiErrorCode, timedOut: boolean): ClassifiedAiError => ({
    httpStatus,
    errorCode,
    timedOut,
    userMessage: ERROR_MESSAGES[errorCode][language] || ERROR_MESSAGES[errorCode].ar,
    userMessageAr: ERROR_MESSAGES[errorCode].ar,
  });

  if (forcedTimeout || msg === AI_TIMEOUT_ERROR_CODE || /abort|timed?\s*out/i.test(msg)) {
    return make(504, 'AI_REQUEST_TIMEOUT', true);
  }
  if (msg === 'MISSING_API_KEY') {
    return make(503, 'MISSING_API_KEY', false);
  }
  if (rawStatus === 429 || /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg)) {
    return make(429, 'RATE_LIMITED', false);
  }
  if (rawStatus === 404 || /404|NOT_FOUND|no longer available/i.test(msg)) {
    return make(502, 'MODEL_NOT_FOUND', false);
  }
  if (rawStatus === 400 || /400|INVALID_ARGUMENT|API_KEY_INVALID/i.test(msg)) {
    return make(400, 'BAD_REQUEST', false);
  }
  return make(502, 'UPSTREAM_ERROR', false);
}

/**
 * Logs ONLY safe operational telemetry on the server (route, model, status, duration, error code).
 * Never logs API keys, headers, or user-sensitive payloads.
 */
export function logAiServerTelemetry(info: {
  route: string;
  model: string;
  httpStatus: number;
  durationMs: number;
  errorCode?: string;
}): void {
  const payload = {
    route: info.route,
    model: info.model,
    httpStatus: info.httpStatus,
    durationMs: Math.max(0, Math.round(info.durationMs)),
    ...(info.errorCode ? { errorCode: info.errorCode } : {})
  };
  if (info.httpStatus >= 400 || info.errorCode) {
    console.error('[AI-Telemetry]', JSON.stringify(payload));
  } else {
    console.info('[AI-Telemetry]', JSON.stringify(payload));
  }
}
