import { apiUrl } from './apiBase';

/**
 * Resilient client-side fetch & cache utility with:
 * - Automatic Capacitor native absolute API URL resolution (`https://turjumanquran-1448.ai.studio/api/...`)
 * - 90-second default per-attempt timeout (never aborts slow cold responses prematurely)
 * - 2 automatic retries with backoff on transient network errors, timeouts, or 5xx responses
 * - In-memory TTL caching and in-flight request deduplication
 */

export const DEFAULT_API_TIMEOUT_MS = 90_000;
export const DEFAULT_API_RETRIES = 2;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 120;
const BROWSER_API_CACHE_NAME = 'tarjuman-api-cache-v1';
const PERSISTENT_DATA_MIN_TTL_MS = 30 * 60 * 1000; // 30 min persistent browser cache for encyclopedia & library data

function isPersistentBrowserCacheAllowed(
  resolvedUrl: string,
  fetchInit?: RequestInit
): boolean {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  const method = (fetchInit?.method || 'GET').toUpperCase();
  if (method !== 'GET') return false;

  // Never persist owner-authenticated or private responses in Cache API
  const rawHeaders = fetchInit?.headers;
  if (rawHeaders) {
    try {
      const h = new Headers(rawHeaders);
      if (h.has('authorization') || h.has('x-owner-token')) return false;
    } catch {
      return false;
    }
  }
  return (
    resolvedUrl.includes('/api/hadith/') ||
    resolvedUrl.includes('/api/library/') ||
    resolvedUrl.includes('/api/kids-encyclopedia/')
  );
}

async function readBrowserCacheJson<T>(resolvedUrl: string): Promise<{ data: T; expiresAt: number } | null> {
  try {
    const cache = await window.caches.open(BROWSER_API_CACHE_NAME);
    const matched = await cache.match(resolvedUrl);
    if (!matched) return null;
    const expiresAt = Number(matched.headers.get('x-tarjuman-expires-at') || '0');
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      cache.delete(resolvedUrl).catch(() => {});
      return null;
    }
    const data = (await matched.json()) as T;
    return { data, expiresAt };
  } catch {
    return null;
  }
}

function writeBrowserCacheJson(resolvedUrl: string, data: unknown, expiresAt: number): void {
  try {
    const body = JSON.stringify(data);
    const resp = new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'x-tarjuman-expires-at': String(expiresAt)
      }
    });
    window.caches
      .open(BROWSER_API_CACHE_NAME)
      .then((cache) => cache.put(resolvedUrl, resp))
      .catch(() => {});
  } catch {
    // Ignore storage quota or private-browsing Cache API restrictions
  }
}

function pruneCacheIfNeeded() {
  if (responseCache.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of responseCache.entries()) {
    if (entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
}

function isRetryableHttpStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

export async function fetchWithRetry(
  url: string,
  options?: {
    retries?: number;
    timeoutMs?: number;
    fetchInit?: RequestInit;
  }
): Promise<Response> {
  const resolvedUrl = apiUrl(url);
  const retries = options?.retries ?? DEFAULT_API_RETRIES;
  const timeoutMs = Math.max(options?.timeoutMs ?? DEFAULT_API_TIMEOUT_MS, 5_000);
  const callerSignal = options?.fetchInit?.signal;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (callerSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const controller = new AbortController();
    let timedOut = false;
    const onCallerAbort = () => controller.abort();
    if (callerSignal) {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;

    try {
      const res = await fetch(resolvedUrl, {
        ...options?.fetchInit,
        signal: controller.signal
      });
      if (!res.ok && isRetryableHttpStatus(res.status) && attempt < retries) {
        lastError = new Error(`HTTP ${res.status}`);
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastError = timedOut
        ? new Error('انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.')
        : err;
      if (callerSignal?.aborted) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    } finally {
      if (timer) clearTimeout(timer);
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('تعذر الاتصال بالخادم حالياً.');
}

export async function cachedFetchJson<T>(
  url: string,
  options?: {
    ttlMs?: number;
    retries?: number;
    timeoutMs?: number;
    forceRefresh?: boolean;
    fetchInit?: RequestInit;
  }
): Promise<T> {
  const resolvedUrl = apiUrl(url);
  const ttlMs = options?.ttlMs ?? 60_000;
  const retries = options?.retries ?? DEFAULT_API_RETRIES;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const cacheKey = `${options?.fetchInit?.method || 'GET'}:${resolvedUrl}`;
  const canPersistBrowserCache = ttlMs > 0 && isPersistentBrowserCacheAllowed(resolvedUrl, options?.fetchInit);

  if (!options?.forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  }

  const inflight = inflightRequests.get(cacheKey);
  if (inflight && !options?.forceRefresh) {
    return inflight as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    if (!options?.forceRefresh && canPersistBrowserCache) {
      const persisted = await readBrowserCacheJson<T>(resolvedUrl);
      if (persisted) {
        responseCache.set(cacheKey, {
          data: persisted.data,
          expiresAt: Math.min(persisted.expiresAt, Date.now() + Math.max(ttlMs, 60_000))
        });
        pruneCacheIfNeeded();
        return persisted.data;
      }
    }

    const callerSignal = options?.fetchInit?.signal;
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (callerSignal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const controller = new AbortController();
      let timedOut = false;
      const onCallerAbort = () => controller.abort();
      if (callerSignal) {
        callerSignal.addEventListener('abort', onCallerAbort, { once: true });
      }
      const timer =
        timeoutMs > 0
          ? setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, timeoutMs)
          : null;

      try {
        const res = await fetch(resolvedUrl, {
          ...options?.fetchInit,
          signal: controller.signal
        });
        if (!res.ok) {
          const httpErr = new Error(`HTTP ${res.status}`);
          if (!isRetryableHttpStatus(res.status)) {
            throw httpErr;
          }
          throw httpErr;
        }
        const json = (await res.json()) as T;
        if (ttlMs > 0) {
          const memExpiresAt = Date.now() + ttlMs;
          responseCache.set(cacheKey, {
            data: json,
            expiresAt: memExpiresAt
          });
          pruneCacheIfNeeded();
          if (canPersistBrowserCache) {
            const browserExpiresAt = Date.now() + Math.max(ttlMs, PERSISTENT_DATA_MIN_TTL_MS);
            writeBrowserCacheJson(resolvedUrl, json, browserExpiresAt);
          }
        }
        return json;
      } catch (err) {
        lastError = timedOut
          ? new Error('انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.')
          : err;
        if (callerSignal?.aborted) {
          throw err;
        }
        const msg = err instanceof Error ? err.message : '';
        if (/^HTTP 4(?!08|29)\d\d$/.test(msg)) {
          throw err;
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        }
      } finally {
        if (timer) clearTimeout(timer);
        if (callerSignal) {
          callerSignal.removeEventListener('abort', onCallerAbort);
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('تعذر الاتصال بالخادم حالياً.');
  };

  const promise = execute().finally(() => {
    inflightRequests.delete(cacheKey);
  });

  inflightRequests.set(cacheKey, promise);
  return promise;
}

export function invalidateFetchCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    responseCache.clear();
    if (typeof window !== 'undefined' && 'caches' in window) {
      window.caches.delete(BROWSER_API_CACHE_NAME).catch(() => {});
    }
    return;
  }
  const resolvedPrefix = apiUrl(urlPrefix);
  for (const key of responseCache.keys()) {
    if (key.includes(urlPrefix) || key.includes(resolvedPrefix)) {
      responseCache.delete(key);
    }
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    window.caches
      .open(BROWSER_API_CACHE_NAME)
      .then(async (cache) => {
        const keys = await cache.keys();
        await Promise.all(
          keys
            .filter((req) => req.url.includes(urlPrefix) || req.url.includes(resolvedPrefix))
            .map((req) => cache.delete(req))
        );
      })
      .catch(() => {});
  }
}
