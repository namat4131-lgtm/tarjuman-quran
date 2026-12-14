import { GoogleGenAI } from '@google/genai';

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
  userMessageAr: string;
  timedOut: boolean;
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

/**
 * Classifies Gemini / network / timeout errors into safe, specific Arabic user messages
 * without leaking API keys, raw stack traces, or sensitive internals.
 */
export function classifyGeminiError(err: unknown, forcedTimeout = false): ClassifiedAiError {
  const msg = err instanceof Error ? err.message : String(err || '');
  const rawStatus =
    Number((err as { status?: number; code?: number } | null)?.status) ||
    Number((err as { code?: number } | null)?.code) ||
    0;

  if (forcedTimeout || msg === AI_TIMEOUT_ERROR_CODE || /abort|timed?\s*out/i.test(msg)) {
    return {
      httpStatus: 504,
      errorCode: 'AI_REQUEST_TIMEOUT',
      timedOut: true,
      userMessageAr:
        'انتهت مهلة الرد من خدمة الذكاء الاصطناعي، حاول مجدداً. تم عرض النتائج المحلية المتاحة أدناه.'
    };
  }

  if (msg === 'MISSING_API_KEY') {
    return {
      httpStatus: 503,
      errorCode: 'MISSING_API_KEY',
      timedOut: false,
      userMessageAr:
        'خدمة الذكاء الاصطناعي غير مهيأة حالياً؛ تم عرض النتائج المحلية المتاحة من كتب التطبيق أدناه.'
    };
  }

  if (rawStatus === 429 || /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg)) {
    return {
      httpStatus: 429,
      errorCode: 'RATE_LIMITED',
      timedOut: false,
      userMessageAr:
        'خدمة الذكاء الاصطناعي مشغولة مؤقتاً بسبب كثرة الطلبات، حاول مجدداً بعد قليل. تم عرض النتائج المحلية أدناه.'
    };
  }

  if (rawStatus === 404 || /404|NOT_FOUND|no longer available/i.test(msg)) {
    return {
      httpStatus: 502,
      errorCode: 'MODEL_NOT_FOUND',
      timedOut: false,
      userMessageAr:
        'تعذّر الوصول إلى نموذج الذكاء الاصطناعي المحدد حالياً؛ تم عرض النتائج المحلية المتاحة أدناه.'
    };
  }

  if (rawStatus === 400 || /400|INVALID_ARGUMENT|API_KEY_INVALID/i.test(msg)) {
    return {
      httpStatus: 400,
      errorCode: 'BAD_REQUEST',
      timedOut: false,
      userMessageAr:
        'تعذّر معالجة الطلب عبر خدمة الذكاء الاصطناعي حالياً؛ تم عرض النتائج المحلية المتاحة أدناه.'
    };
  }

  return {
    httpStatus: 502,
    errorCode: 'UPSTREAM_ERROR',
    timedOut: false,
    userMessageAr:
      'الشرح الذكي غير متاح مؤقتاً، حاول مجدداً بعد قليل. تم عرض النتائج المحلية الموثقة أدناه.'
  };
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
