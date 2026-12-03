/**
 * Lightweight client-side fetch cache with:
 * - In-memory TTL caching (avoids redundant network calls during navigation)
 * - In-flight request deduplication (prevents duplicate concurrent requests on fast clicks)
 * - Bounded retry with exponential backoff on transient failures
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 120;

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
  const ttlMs = options?.ttlMs ?? 60_000;
  const retries = options?.retries ?? 1;
  const timeoutMs = options?.timeoutMs ?? 12_000;
  const cacheKey = `${options?.fetchInit?.method || 'GET'}:${url}`;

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
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const callerSignal = options?.fetchInit?.signal;
      const onCallerAbort = () => controller.abort();
      if (callerSignal) {
        if (callerSignal.aborted) {
          controller.abort();
        } else {
          callerSignal.addEventListener('abort', onCallerAbort, { once: true });
        }
      }
      const timer =
        timeoutMs > 0
          ? setTimeout(() => {
              controller.abort();
            }, timeoutMs)
          : null;

      try {
        const res = await fetch(url, {
          ...options?.fetchInit,
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as T;
        if (ttlMs > 0) {
          responseCache.set(cacheKey, {
            data: json,
            expiresAt: Date.now() + ttlMs
          });
          pruneCacheIfNeeded();
        }
        return json;
      } catch (err) {
        lastError = err;
        // Do not retry if caller explicitly aborted
        if (callerSignal?.aborted) {
          throw err;
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        }
      } finally {
        if (timer) clearTimeout(timer);
        if (callerSignal) {
          callerSignal.removeEventListener('abort', onCallerAbort);
        }
      }
    }
    throw lastError;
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
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(urlPrefix)) {
      responseCache.delete(key);
    }
  }
}
