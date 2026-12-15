/**
 * Offline Audio Cache with Automatic 10-Day Expiry for Reciters
 * (إدارة التخزين المؤقت لتلاوات القرّاء مع الحذف التلقائي بعد 10 أيام)
 */

export interface CachedSurahAudioRecord {
  id: string; // `${reciterId}__${mushafId}__${surahNumber}`
  reciterId: string;
  reciterName: string;
  mushafId: string;
  mushafName: string;
  surahNumber: number;
  surahName: string;
  remoteAudioUrl: string;
  downloadedAt: number; // timestamp in ms
  expiresAt: number; // timestamp in ms (downloadedAt + 10 days)
  fileSizeBytes: number;
}

const CACHE_NAME = 'tarjuman-audio-downloads-v1';
const METADATA_KEY = 'tarjuman_audio_downloads_metadata_v1';
export const EXPIRY_DAYS = 10;
export const EXPIRY_DURATION_MS = EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export function buildCacheKey(reciterId: string, mushafId: string, surahNumber: number): string {
  return `${reciterId}__${mushafId}__${surahNumber}`;
}

export function getRemainingDays(expiresAt: number, nowMs: number = Date.now()): number {
  const diffMs = expiresAt - nowMs;
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

export function formatExpiryDateAr(expiresAt: number): string {
  try {
    return new Date(expiresAt).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return new Date(expiresAt).toISOString().slice(0, 10);
  }
}

/**
 * Loads metadata and purges any expired audio tracks from Cache API and localStorage
 */
export async function loadValidCachedSurahs(nowMs: number = Date.now()): Promise<CachedSurahAudioRecord[]> {
  if (typeof window === 'undefined' && typeof localStorage === 'undefined') return [];
  let records: CachedSurahAudioRecord[] = [];
  try {
    const raw = localStorage.getItem(METADATA_KEY);
    if (raw) {
      records = JSON.parse(raw);
      if (!Array.isArray(records)) records = [];
    }
  } catch {
    records = [];
  }

  const now = nowMs;
  const valid: CachedSurahAudioRecord[] = [];
  const expired: CachedSurahAudioRecord[] = [];

  for (const item of records) {
    if (item.expiresAt && item.expiresAt > now) {
      valid.push(item);
    } else {
      expired.push(item);
    }
  }

  // Purge expired items from Cache API & update only our own metadata key (never touches other app data)
  if (expired.length > 0) {
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await caches.open(CACHE_NAME);
        for (const exp of expired) {
          await cache.delete(exp.remoteAudioUrl).catch(() => {});
        }
      } catch {
        // ignore
      }
    }
    try {
      localStorage.setItem(METADATA_KEY, JSON.stringify(valid));
    } catch {
      // ignore
    }
  }

  return valid;
}

/**
 * Checks whether a specific Surah is currently downloaded and valid
 */
export function findCachedSurahSync(
  reciterId: string,
  mushafId: string,
  surahNumber: number,
  nowMs: number = Date.now()
): CachedSurahAudioRecord | null {
  if (typeof window === 'undefined' && typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(METADATA_KEY);
    if (!raw) return null;
    const records: CachedSurahAudioRecord[] = JSON.parse(raw);
    const id = buildCacheKey(reciterId, mushafId, surahNumber);
    const item = records.find((r) => r.id === id);
    if (!item) return null;
    if (item.expiresAt && item.expiresAt <= nowMs) {
      return null;
    }
    return item;
  } catch {
    return null;
  }
}

/**
 * Downloads a Surah audio file for offline usage valid for 10 days
 */
export async function downloadSurahFor10Days(opts: {
  reciterId: string;
  reciterName: string;
  mushafId: string;
  mushafName: string;
  surahNumber: number;
  surahName: string;
  remoteAudioUrl: string;
}): Promise<CachedSurahAudioRecord> {
  const { reciterId, reciterName, mushafId, mushafName, surahNumber, surahName, remoteAudioUrl } = opts;
  const id = buildCacheKey(reciterId, mushafId, surahNumber);
  const now = Date.now();
  const expiresAt = now + EXPIRY_DURATION_MS;

  const resp = await fetch(remoteAudioUrl);
  if (!resp.ok) {
    throw new Error(`تعذّر تنزيل الملف الصوتي (${resp.status})`);
  }

  const blob = await resp.blob();
  const fileSizeBytes = blob.size;

  if ('caches' in window) {
    const cache = await caches.open(CACHE_NAME);
    const cacheResp = new Response(blob, {
      headers: {
        'Content-Type': blob.type || 'audio/mpeg',
        'Content-Length': String(fileSizeBytes)
      }
    });
    await cache.put(remoteAudioUrl, cacheResp);
  }

  const newRecord: CachedSurahAudioRecord = {
    id,
    reciterId,
    reciterName,
    mushafId,
    mushafName,
    surahNumber,
    surahName,
    remoteAudioUrl,
    downloadedAt: now,
    expiresAt,
    fileSizeBytes
  };

  // Update localStorage metadata
  try {
    const existing = await loadValidCachedSurahs();
    const updated = existing.filter((r) => r.id !== id);
    updated.unshift(newRecord);
    localStorage.setItem(METADATA_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }

  return newRecord;
}

/**
 * Resolves a playable URL for a Surah (Object URL if cached, remoteAudioUrl if not)
 */
export async function getPlayableSurahAudioUrl(
  reciterId: string,
  mushafId: string,
  surahNumber: number,
  fallbackRemoteUrl: string
): Promise<{ url: string; isOffline: boolean; remainingDays?: number }> {
  const cached = findCachedSurahSync(reciterId, mushafId, surahNumber);
  if (!cached) {
    return { url: fallbackRemoteUrl, isOffline: false };
  }

  if ('caches' in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const match = await cache.match(cached.remoteAudioUrl);
      if (match) {
        const blob = await match.blob();
        const objUrl = URL.createObjectURL(blob);
        return {
          url: objUrl,
          isOffline: true,
          remainingDays: getRemainingDays(cached.expiresAt)
        };
      }
    } catch {
      // fallback to remote
    }
  }

  return { url: fallbackRemoteUrl, isOffline: false };
}

/**
 * Deletes a cached Surah from device
 */
export async function deleteCachedSurahAudio(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(METADATA_KEY);
    if (raw) {
      const records: CachedSurahAudioRecord[] = JSON.parse(raw);
      const target = records.find((r) => r.id === id);
      if (target && 'caches' in window) {
        const cache = await caches.open(CACHE_NAME);
        await cache.delete(target.remoteAudioUrl).catch(() => {});
      }
      const updated = records.filter((r) => r.id !== id);
      localStorage.setItem(METADATA_KEY, JSON.stringify(updated));
    }
  } catch {
    // ignore
  }
}
