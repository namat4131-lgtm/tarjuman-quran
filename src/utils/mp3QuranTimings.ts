export interface SurahAyahTiming {
  ayah: number;
  startSec: number;
  endSec: number;
}

interface Mp3QuranTimingReadEntry {
  id: number;
  name: string;
  rewaya: string;
  folder_url: string;
  soar_count?: number;
}

const READS_API_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';
const TIMING_API_BASE = 'https://www.mp3quran.net/api/v3/ayat_timing';

let cachedReads: Mp3QuranTimingReadEntry[] | null = null;
let readsPromise: Promise<Mp3QuranTimingReadEntry[]> | null = null;
const folderToReadIdMap = new Map<string, number>();
const nameToReadsMap = new Map<string, Mp3QuranTimingReadEntry[]>();
const surahTimingsCache = new Map<string, SurahAyahTiming[] | null>();
const surahTimingsInflight = new Map<string, Promise<SurahAyahTiming[] | null>>();

function normalizeServerKey(url?: string | null): string {
  if (!url) return '';
  return url
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

function normalizeArabicName(name?: string | null): string {
  if (!name) return '';
  return name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function ensureReadsLoaded(): Promise<Mp3QuranTimingReadEntry[]> {
  if (cachedReads) return cachedReads;
  if (readsPromise) return readsPromise;

  readsPromise = (async () => {
    try {
      const res = await fetch(READS_API_URL, { cache: 'force-cache' });
      if (!res.ok) return [];
      const data = await res.json();
      if (!Array.isArray(data)) return [];
      const valid = data.filter(
        (item): item is Mp3QuranTimingReadEntry =>
          Boolean(item && typeof item.id === 'number' && item.folder_url)
      );
      folderToReadIdMap.clear();
      nameToReadsMap.clear();
      for (const entry of valid) {
        const fKey = normalizeServerKey(entry.folder_url);
        if (fKey) folderToReadIdMap.set(fKey, entry.id);
        const nKey = normalizeArabicName(entry.name);
        if (nKey) {
          const list = nameToReadsMap.get(nKey) ?? [];
          list.push(entry);
          nameToReadsMap.set(nKey, list);
        }
      }
      cachedReads = valid;
      return valid;
    } catch {
      return [];
    } finally {
      if (!cachedReads) readsPromise = null;
    }
  })();

  return readsPromise;
}

export function prefetchMp3QuranTimingReads(): void {
  void ensureReadsLoaded();
}

function resolveReadIdSync(serverUrl?: string, reciterName?: string): number | null {
  if (!cachedReads) return null;
  const sKey = normalizeServerKey(serverUrl);
  if (sKey) {
    if (folderToReadIdMap.has(sKey)) {
      return folderToReadIdMap.get(sKey)!;
    }
    // Never fall back to a different riwayah or reciter's timing table when an explicit serverUrl isn't indexed
    return null;
  }
  const cleanName = normalizeArabicName(reciterName);
  if (cleanName && nameToReadsMap.has(cleanName)) {
    const matches = nameToReadsMap.get(cleanName)!;
    if (matches.length === 1) {
      return matches[0].id;
    }
    const hafsMatch = matches.find((m) => (m.rewaya || '').includes('حفص'));
    return hafsMatch?.id ?? null;
  }
  return null;
}

export function getCachedSurahAyahTimingsSync(
  serverUrl: string | undefined,
  surahNumber: number,
  reciterName?: string
): SurahAyahTiming[] | null {
  const readId = resolveReadIdSync(serverUrl, reciterName);
  if (!readId) return null;
  const cacheKey = `${readId}:${surahNumber}`;
  return surahTimingsCache.get(cacheKey) ?? null;
}

export async function getSurahAyahTimings(
  serverUrl: string | undefined,
  surahNumber: number,
  reciterName?: string
): Promise<SurahAyahTiming[] | null> {
  if (!surahNumber || surahNumber < 1 || surahNumber > 114) return null;
  await ensureReadsLoaded();
  const readId = resolveReadIdSync(serverUrl, reciterName);
  if (!readId) return null;

  const cacheKey = `${readId}:${surahNumber}`;
  if (surahTimingsCache.has(cacheKey)) {
    return surahTimingsCache.get(cacheKey) ?? null;
  }
  if (surahTimingsInflight.has(cacheKey)) {
    return surahTimingsInflight.get(cacheKey)!;
  }

  const promise = (async (): Promise<SurahAyahTiming[] | null> => {
    try {
      const url = `${TIMING_API_BASE}?surah=${surahNumber}&read=${readId}`;
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) {
        surahTimingsCache.set(cacheKey, null);
        return null;
      }
      const raw = await res.json();
      if (!Array.isArray(raw) || raw.length === 0) {
        surahTimingsCache.set(cacheKey, null);
        return null;
      }
      const parsed: SurahAyahTiming[] = raw
        .filter(
          (row) =>
            row &&
            typeof row.ayah === 'number' &&
            row.ayah >= 1 &&
            typeof row.start_time === 'number' &&
            typeof row.end_time === 'number'
        )
        .map((row) => ({
          ayah: row.ayah,
          startSec: Math.max(0, row.start_time / 1000),
          endSec: Math.max(0, row.end_time / 1000)
        }))
        .sort((a, b) => a.ayah - b.ayah);

      const finalResult = parsed.length > 0 ? parsed : null;
      surahTimingsCache.set(cacheKey, finalResult);
      return finalResult;
    } catch {
      return null;
    } finally {
      surahTimingsInflight.delete(cacheKey);
    }
  })();

  surahTimingsInflight.set(cacheKey, promise);
  return promise;
}

export async function getAyahTimingInSurah(
  serverUrl: string | undefined,
  surahNumber: number,
  ayahNumber: number,
  reciterName?: string
): Promise<SurahAyahTiming | null> {
  const timings = await getSurahAyahTimings(serverUrl, surahNumber, reciterName);
  if (!timings || timings.length === 0) return null;
  return timings.find((t) => t.ayah === ayahNumber) ?? null;
}

/**
 * Determine which Ayah is sounding at `currentSeconds` using real millisecond timings.
 */
export function findAyahAtTime(
  timings: SurahAyahTiming[] | null | undefined,
  currentSeconds: number
): number | null {
  if (!timings || timings.length === 0) return null;
  if (currentSeconds < timings[0].startSec) {
    return timings[0].ayah;
  }
  for (let i = 0; i < timings.length; i++) {
    const cur = timings[i];
    const next = timings[i + 1];
    const upperBound = next ? next.startSec : cur.endSec;
    if (currentSeconds >= cur.startSec - 0.12 && currentSeconds < upperBound) {
      return cur.ayah;
    }
  }
  return timings[timings.length - 1].ayah;
}

/**
 * Fallback proportional offset ONLY for reciters/mushafs missing from Mp3Quran ayat_timing API.
 */
export function findEstimatedAyahFraction(
  ayahTexts: Array<{ ayahNumber: number; text: string }>,
  targetAyahNumber: number
): number {
  if (!ayahTexts || ayahTexts.length === 0 || targetAyahNumber <= 1) return 0;
  let beforeChars = 0;
  let totalChars = 0;
  for (const item of ayahTexts) {
    const len = Math.max(8, item.text.length);
    if (item.ayahNumber < targetAyahNumber) {
      beforeChars += len;
    }
    totalChars += len;
  }
  if (totalChars <= 0) return 0;
  return Math.max(0, Math.min(0.97, beforeChars / totalChars));
}

export function findEstimatedAyahAtProgress(
  ayahTexts: Array<{ ayahNumber: number; text: string }>,
  progressSec: number,
  durationSec: number
): number | null {
  if (!ayahTexts || ayahTexts.length === 0) return null;
  if (!durationSec || durationSec <= 0 || progressSec <= 0) {
    return ayahTexts[0].ayahNumber;
  }
  const ratio = Math.max(0, Math.min(1, progressSec / durationSec));
  let totalChars = 0;
  for (const item of ayahTexts) {
    totalChars += Math.max(8, item.text.length);
  }
  if (totalChars <= 0) return ayahTexts[0].ayahNumber;
  let acc = 0;
  for (const item of ayahTexts) {
    acc += Math.max(8, item.text.length);
    if (acc / totalChars >= ratio) {
      return item.ayahNumber;
    }
  }
  return ayahTexts[ayahTexts.length - 1].ayahNumber;
}
