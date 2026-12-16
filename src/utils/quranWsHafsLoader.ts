import type { Mushaf } from '@quran.ws/text';
import { SURAHS_LIST } from '../data/quranData';

export interface HafsLineWordToken {
  position: number;
  surahNumber: number;
  ayahNumber: number;
  verseKey: string;
  /** Rendered word text with authentic KFGQPC waqf & sajdah marks only (no ۞ star or brackets). */
  text: string;
  /** If this word is the last word of its ayah, contains the ayah number to draw the end medallion. */
  endAyahNumber?: number;
}

export type HafsMushafRow =
  | {
      type: 'surah-header';
      key: string;
      surahNumber: number;
      surahName: string;
      revelation: 'makki' | 'madani';
      ayahCount: number;
    }
  | {
      type: 'basmalah';
      key: string;
      surahNumber: number;
      text: string;
    }
  | {
      type: 'line';
      key: string;
      lineNumber: number;
      tokens: HafsLineWordToken[];
      /** Center short lines (opening pages 1-2 or final short line of a surah) instead of over-stretching. */
      isCentered: boolean;
    };

export interface HafsPageAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

export interface HafsRenderedPage {
  page: number;
  juz: number;
  rows: HafsMushafRow[];
  ayahs: HafsPageAyah[];
  primarySurahNumber: number;
  primarySurahName: string;
}

export interface HafsSearchResult {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  page: number;
  juz: number;
  textUthmani: string;
}

const HAFS_JSON_URL = '/data/hafs.json';

let mushafInstance: Mushaf | null = null;
let mushafLoadPromise: Promise<Mushaf> | null = null;
const renderedPageCache = new Map<number, HafsRenderedPage>();

/**
 * Lazy-load @quran.ws/text (code-split) and fetch the unmodified KFGQPC hafs.json dataset once.
 * Keeps initial app startup fast while giving instant (<1ms) access to all 604 pages after first load.
 */
export async function loadHafsMushaf(): Promise<Mushaf> {
  if (mushafInstance) return mushafInstance;
  if (mushafLoadPromise) return mushafLoadPromise;

  mushafLoadPromise = (async () => {
    const [{ Mushaf: MushafClass }, response] = await Promise.all([
      import('@quran.ws/text'),
      fetch(HAFS_JSON_URL, { cache: 'force-cache' })
    ]);

    if (!response.ok) {
      throw new Error(`Failed to load Hafs dataset (${response.status})`);
    }

    const doc = await response.json();
    const instance = MushafClass.fromJson(doc);
    mushafInstance = instance;

    return instance;
  })();

  try {
    return await mushafLoadPromise;
  } catch (err) {
    mushafLoadPromise = null;
    throw err;
  }
}

function buildRenderedPage(mushaf: Mushaf, pageNum: number): HafsRenderedPage {
  const clamped = Math.max(1, Math.min(604, pageNum));
  const cached = renderedPageCache.get(clamped);
  if (cached) return cached;

  const pageObj = mushaf.page(clamped);
  const basmalahText = mushaf.ayah(1, 1).text;

  // Map which printed line number each Surah starting on this page begins on
  const surahStartByLine = new Map<
    number,
    Array<{
      surahNumber: number;
      surahName: string;
      revelation: 'makki' | 'madani';
      ayahCount: number;
      includeBasmalah: boolean;
    }>
  >();

  for (const s of pageObj.surahs) {
    if (s.firstPage.number === clamped) {
      const firstLineNum = s.ayah(1).line?.number ?? 1;
      const list = surahStartByLine.get(firstLineNum) ?? [];
      const meta = SURAHS_LIST.find((item) => item.number === s.number);
      list.push({
        surahNumber: s.number,
        surahName: meta?.name || s.nameAr,
        revelation: s.revelation,
        ayahCount: s.ayahCount,
        // Surah 1 has Basmalah as numbered ayah 1; Surah 9 has no Basmalah
        includeBasmalah: s.hasBasmalah && s.number !== 1
      });
      surahStartByLine.set(firstLineNum, list);
    }
  }

  const rows: HafsMushafRow[] = [];
  const lines = pageObj.lines;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const startsHere = surahStartByLine.get(line.number);
    if (startsHere) {
      for (const st of startsHere) {
        rows.push({
          type: 'surah-header',
          key: `sh-${clamped}-${st.surahNumber}`,
          surahNumber: st.surahNumber,
          surahName: st.surahName,
          revelation: st.revelation,
          ayahCount: st.ayahCount
        });
        if (st.includeBasmalah) {
          rows.push({
            type: 'basmalah',
            key: `bs-${clamped}-${st.surahNumber}`,
            surahNumber: st.surahNumber,
            text: basmalahText
          });
        }
      }
    }

    const words = line.wordList;
    const tokens: HafsLineWordToken[] = words.map((w) => {
      const surahNumber = w.surah.number;
      const ayahObj = w.ayah;
      const ayahNumber = ayahObj?.number ?? 1;
      const isEndOfAyah = ayahObj !== null && w.position === ayahObj.end - 1;
      // Render ONLY waqf, sajdah, and sajdah_line marks — explicitly exclude division (۞) star marks
      const renderedWord = w.render(['waqf', 'sajdah', 'sajdah_line']);
      return {
        position: w.position,
        surahNumber,
        ayahNumber,
        verseKey: `${surahNumber}:${ayahNumber}`,
        text: renderedWord,
        ...(isEndOfAyah ? { endAyahNumber: ayahNumber } : {})
      };
    });

    // Determine if this line should be centered:
    // - Pages 1 and 2 (opening Madinah Mushaf framed/centered lines)
    // - Short final line of a Surah (e.g., last line of An-Nas / Al-Falaq / Al-Ikhlas) with <= 5 words
    const lastWord = words[words.length - 1];
    const nextLine = lines[i + 1];
    const endsSurah =
      lastWord &&
      lastWord.ayah !== null &&
      lastWord.ayah.number === lastWord.surah.ayahCount &&
      lastWord.position === lastWord.ayah.end - 1;
    const isShortClosingLine =
      (endsSurah && words.length <= 6) ||
      (!nextLine && words.length <= 4) ||
      (nextLine && surahStartByLine.has(nextLine.number) && words.length <= 6);

    rows.push({
      type: 'line',
      key: `ln-${clamped}-${line.number}`,
      lineNumber: line.number,
      tokens,
      isCentered: clamped <= 2 || Boolean(isShortClosingLine)
    });
  }

  // Build PageAyah[] array for full compatibility with Tafsir, Audio, Bookmarks, Notes, Tarteel, Share
  const ayahs: HafsPageAyah[] = pageObj.ayahs.map((a) => {
    const meta = SURAHS_LIST.find((s) => s.number === a.surah.number);
    return {
      number: a.index + 1,
      numberInSurah: a.number,
      text: a.render({ marks: ['waqf', 'sajdah', 'sajdah_line'], ayahMarks: false }),
      juz: a.juz?.number ?? pageObj.juz?.number ?? 1,
      hizbQuarter: 0,
      surah: {
        number: a.surah.number,
        name: meta?.name || a.surah.nameAr,
        englishName: meta?.englishName || a.surah.nameEn
      }
    };
  });

  const primarySurah =
    pageObj.surahs.find((s) => s.firstPage.number === clamped) || pageObj.surahs[0];
  const primaryMeta = SURAHS_LIST.find((s) => s.number === primarySurah.number);

  const built: HafsRenderedPage = {
    page: clamped,
    juz: pageObj.juz?.number ?? 1,
    rows,
    ayahs,
    primarySurahNumber: primarySurah.number,
    primarySurahName: primaryMeta?.name || primarySurah.nameAr
  };

  renderedPageCache.set(clamped, built);
  return built;
}

export function getCachedHafsPageSync(pageNum: number): HafsRenderedPage | null {
  const clamped = Math.max(1, Math.min(604, pageNum));
  if (renderedPageCache.has(clamped)) {
    return renderedPageCache.get(clamped)!;
  }
  if (mushafInstance) {
    return buildRenderedPage(mushafInstance, clamped);
  }
  return null;
}

export async function getHafsPage(pageNum: number): Promise<HafsRenderedPage> {
  const sync = getCachedHafsPageSync(pageNum);
  if (sync) return sync;
  const mushaf = await loadHafsMushaf();
  return buildRenderedPage(mushaf, pageNum);
}

/**
 * Resolve an ordered list of verse keys ("surah:ayah") directly from @quran.ws/text (hafs.json)
 * preserving 100% verbatim KFGQPC Uthmani text and Tashkeel.
 */
export async function getHafsAyahsByKeys(verseKeys: string[]): Promise<HafsPageAyah[]> {
  if (!verseKeys || verseKeys.length === 0) return [];
  const mushaf = await loadHafsMushaf();
  const out: HafsPageAyah[] = [];
  for (const vk of verseKeys) {
    const [sStr, aStr] = vk.split(':');
    const surahNum = Number(sStr);
    const ayahNum = Number(aStr);
    if (!surahNum || !ayahNum) continue;
    try {
      const a = mushaf.ayah(surahNum, ayahNum);
      if (!a) continue;
      const meta = SURAHS_LIST.find((s) => s.number === a.surah.number);
      out.push({
        number: a.index + 1,
        numberInSurah: a.number,
        text: a.render({ marks: ['waqf', 'sajdah', 'sajdah_line'], ayahMarks: false }),
        juz: a.juz?.number ?? a.page?.juz?.number ?? 1,
        hizbQuarter: 0,
        surah: {
          number: a.surah.number,
          name: meta?.name || a.surah.nameAr,
          englishName: meta?.englishName || a.surah.nameEn
        }
      });
    } catch {
      // skip invalid key
    }
  }
  return out;
}

const surahAyahsCache = new Map<number, Array<{ ayahNumber: number; text: string }>>();

/**
 * Load all Ayahs of a Surah verbatim from @quran.ws/text (hafs.json), cached per Surah.
 */
export async function getHafsSurahAyahs(
  surahNumber: number
): Promise<Array<{ ayahNumber: number; text: string }>> {
  const clamped = Math.max(1, Math.min(114, surahNumber));
  if (surahAyahsCache.has(clamped)) {
    return surahAyahsCache.get(clamped)!;
  }
  const mushaf = await loadHafsMushaf();
  const s = mushaf.surah(clamped);
  const out: Array<{ ayahNumber: number; text: string }> = [];
  for (let i = 1; i <= s.ayahCount; i++) {
    const a = mushaf.ayah(clamped, i);
    out.push({
      ayahNumber: a.number,
      text: a.render({ marks: ['waqf', 'sajdah', 'sajdah_line'], ayahMarks: false })
    });
  }
  surahAyahsCache.set(clamped, out);
  return out;
}

/**
 * Resolve exact Madinah Mushaf page number (1..604) for a specific Surah:Ayah from @quran.ws/text.
 */
export async function getHafsAyahExactPageNumber(
  surahNumber: number,
  ayahNumber: number
): Promise<number | null> {
  if (!surahNumber || surahNumber < 1 || surahNumber > 114 || !ayahNumber || ayahNumber < 1) {
    return null;
  }
  try {
    const mushaf = await loadHafsMushaf();
    const a = mushaf.ayah(surahNumber, ayahNumber);
    return a?.page?.number ?? null;
  } catch {
    return null;
  }
}

function normalizeArabicQuery(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Search directly inside @quran.ws/text (hafs.json) with zero Tanzil dependency.
 * Uses native mushaf.search() first, then normalized Arabic substring / Surah-name fallback.
 */
export async function searchHafsAyahs(query: string, limit = 30): Promise<HafsSearchResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const mushaf = await loadHafsMushaf();
  const seen = new Set<string>();
  const results: HafsSearchResult[] = [];

  const pushAyah = (ayah: typeof mushaf.ayahs[number]) => {
    const key = ayah.key;
    if (seen.has(key)) return;
    seen.add(key);
    const meta = SURAHS_LIST.find((s) => s.number === ayah.surah.number);
    results.push({
      surahNumber: ayah.surah.number,
      surahName: meta?.name || ayah.surah.nameAr,
      ayahNumber: ayah.number,
      page: ayah.page.number,
      juz: ayah.juz?.number ?? ayah.page.juz?.number ?? 1,
      textUthmani: ayah.render({ marks: ['waqf', 'sajdah', 'sajdah_line'], ayahMarks: false })
    });
  };

  const spans = mushaf.search(clean);
  for (const span of spans) {
    const ayah = span.firstAyah;
    if (!ayah) continue;
    pushAyah(ayah);
    if (results.length >= limit) return results;
  }

  // Normalized Arabic substring & Surah-name fallback (handles prefixes like المطففين / للمطففين and Uthmani spellings)
  if (results.length < limit) {
    const normQuery = normalizeArabicQuery(clean);
    if (normQuery.length >= 2) {
      const strippedAl = normQuery.startsWith('ال') && normQuery.length >= 4 ? normQuery.slice(2) : null;
      for (const ayah of mushaf.ayahs) {
        if (seen.has(ayah.key)) continue;
        const plain = normalizeArabicQuery(
          ayah.render({ marks: [], ayahMarks: false })
        );
        const surahMeta = SURAHS_LIST.find((s) => s.number === ayah.surah.number);
        const surahNorm = normalizeArabicQuery(surahMeta?.name || ayah.surah.nameAr);
        if (
          plain.includes(normQuery) ||
          (strippedAl && plain.includes(strippedAl)) ||
          (ayah.number === 1 && surahNorm.includes(normQuery))
        ) {
          pushAyah(ayah);
          if (results.length >= limit) break;
        }
      }
    }
  }

  return results;
}
