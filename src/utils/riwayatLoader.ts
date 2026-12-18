import {
  getMushafEdition,
  RiwayahEditionId
} from '../data/mushafEditions';

export type RiwayahAyahSpan = [surah: number, ayah: number, start: number, end: number];

export interface RiwayahLine {
  kind: 'surah' | 'basmalah' | 'text';
  text: string;
  ayahs: RiwayahAyahSpan[];
  align?: 'center';
}

export interface RiwayahPage {
  page: number;
  firstSurah: number;
  lastSurah: number;
  lines: RiwayahLine[];
}

export interface RiwayahSurahMeta {
  surah: number;
  title: string;
  titlePage: number;
  titleLine: number;
  basmalah: boolean;
  ayahCount: number;
}

export interface RiwayahMushafData {
  id: string;
  name: string;
  version: string;
  ayahCount: number;
  source: string;
  surahs: RiwayahSurahMeta[];
  pages: RiwayahPage[];
}

export interface RiwayahLoadedBundle {
  editionId: RiwayahEditionId;
  data: RiwayahMushafData;
  fontFamily: string;
  ayahTextMap: Map<string, string>;
  ayahOrderMap: Map<string, number>;
}

const loadedBundles = new Map<RiwayahEditionId, RiwayahLoadedBundle>();
const loadedFonts = new Set<RiwayahEditionId>();
const loadedDataCache = new Map<RiwayahEditionId, RiwayahMushafData>();
const inflightLoads = new Map<RiwayahEditionId, Promise<RiwayahLoadedBundle>>();

/**
 * Strips ONLY the trailing end-of-ayah punctuation/number marker (e.g. `\u00a0\u06dd٩` or `\u00a0٢٨٥`)
 * while preserving the authentic Riwayah letters, diacritics, and waqf marks verbatim.
 */
export function stripTrailingAyahEndMark(text: string): string {
  return text.replace(/[\u00A0\s]*\u06DD?[\u0660-\u06690-9]+[\u00A0\s]*$/u, '').trim();
}

function buildAyahIndices(data: RiwayahMushafData): {
  ayahTextMap: Map<string, string>;
  ayahOrderMap: Map<string, number>;
} {
  const partsMap = new Map<string, string[]>();
  const orderedKeys: string[] = [];

  for (const page of data.pages) {
    for (const line of page.lines) {
      if (!line.ayahs || line.ayahs.length === 0) continue;
      for (const [surah, ayah, start, end] of line.ayahs) {
        const key = `${surah}:${ayah}`;
        const slice = line.text.slice(start, end).trim();
        if (!slice) continue;
        let arr = partsMap.get(key);
        if (!arr) {
          arr = [];
          partsMap.set(key, arr);
          orderedKeys.push(key);
        }
        arr.push(slice);
      }
    }
  }

  const ayahTextMap = new Map<string, string>();
  const ayahOrderMap = new Map<string, number>();

  orderedKeys.forEach((key, idx) => {
    const parts = partsMap.get(key) || [];
    const combined = parts.join(' ').replace(/\s+/g, ' ').trim();
    ayahTextMap.set(key, stripTrailingAyahEndMark(combined));
    ayahOrderMap.set(key, idx + 1);
  });

  return { ayahTextMap, ayahOrderMap };
}

async function fetchRiwayahJson(
  editionId: RiwayahEditionId,
  jsonUrl: string,
  forceRetry: boolean
): Promise<RiwayahMushafData> {
  if (!forceRetry) {
    const cached = loadedDataCache.get(editionId);
    if (cached) return cached;
  }

  const targetUrl = forceRetry ? `${jsonUrl}?retry=${Date.now()}` : jsonUrl;
  const res = await fetch(targetUrl, {
    cache: forceRetry ? 'reload' : 'default'
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${editionId} JSON`);
  }
  const parsed = (await res.json()) as RiwayahMushafData;
  if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length < 604) {
    throw new Error(`Invalid Riwayah JSON payload for ${editionId}`);
  }
  loadedDataCache.set(editionId, parsed);
  return parsed;
}

async function loadRiwayahFontFace(
  editionId: RiwayahEditionId,
  fontFamily: string,
  fontUrl: string,
  forceRetry: boolean
): Promise<void> {
  if (!forceRetry && loadedFonts.has(editionId)) return;
  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) {
    throw new Error('FontFace API is unavailable in this browser');
  }

  const targetUrl = forceRetry ? `${fontUrl}?retry=${Date.now()}` : fontUrl;
  const face = new FontFace(fontFamily, `url("${targetUrl}")`, {
    display: 'swap'
  });
  const loadedFace = await face.load();
  document.fonts.add(loadedFace);
  loadedFonts.add(editionId);
}

/**
 * Lazy runtime-only loader for a specific King Fahd Complex Riwayah JSON + TTF FontFace.
 * Zero assets are fetched at app startup; each Riwayah is only fetched on demand when selected.
 */
export async function loadRiwayahAssets(
  editionId: RiwayahEditionId,
  forceRetry = false
): Promise<RiwayahLoadedBundle> {
  if (!forceRetry) {
    const cachedBundle = loadedBundles.get(editionId);
    if (cachedBundle) return cachedBundle;
    const inflight = inflightLoads.get(editionId);
    if (inflight) return inflight;
  }

  const ed = getMushafEdition(editionId);
  if (!ed.jsonUrl || !ed.fontUrl || !ed.fontFamily) {
    throw new Error(`Missing runtime URLs for Riwayah edition ${editionId}`);
  }

  const promise = (async () => {
    const [data] = await Promise.all([
      fetchRiwayahJson(editionId, ed.jsonUrl!, forceRetry),
      loadRiwayahFontFace(editionId, ed.fontFamily!, ed.fontUrl!, forceRetry)
    ]);
    const { ayahTextMap, ayahOrderMap } = buildAyahIndices(data);
    const bundle: RiwayahLoadedBundle = {
      editionId,
      data,
      fontFamily: ed.fontFamily!,
      ayahTextMap,
      ayahOrderMap
    };
    loadedBundles.set(editionId, bundle);
    return bundle;
  })();

  inflightLoads.set(editionId, promise);
  try {
    return await promise;
  } finally {
    if (inflightLoads.get(editionId) === promise) {
      inflightLoads.delete(editionId);
    }
  }
}

export function getCachedRiwayahBundleSync(
  editionId: RiwayahEditionId
): RiwayahLoadedBundle | null {
  return loadedBundles.get(editionId) || null;
}

export function extractRiwayahFullAyahText(
  bundle: RiwayahLoadedBundle,
  surah: number,
  ayah: number
): string {
  return bundle.ayahTextMap.get(`${surah}:${ayah}`) || '';
}

export function getRiwayahSurahStartPage(
  data: RiwayahMushafData,
  surahNumber: number
): number {
  const found = data.surahs.find((s) => s.surah === surahNumber);
  return found?.titlePage ?? 1;
}

/**
 * Formats an Ayah copy/share string in the active Riwayah's exact ayah numbering and name,
 * strictly without trailing end-of-ayah punctuation, stamped with «بواسطة تطبيق ترجمان القرآن».
 */
export function formatRiwayahAyahReferenceText(opts: {
  ayahText: string;
  surahName: string;
  ayahNumberInSurah: number;
  riwayahName: string;
  arabicAyahNum: string;
  appUrl: string;
}): string {
  const cleanText = stripTrailingAyahEndMark(opts.ayahText);
  return `﴿${cleanText}﴾\n[سورة ${opts.surahName}: الآية ${opts.arabicAyahNum} — برواية ${opts.riwayahName}]\n\nبواسطة تطبيق ترجمان القرآن\n${opts.appUrl}`;
}
