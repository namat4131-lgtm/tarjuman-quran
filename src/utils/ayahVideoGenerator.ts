import {
  APP_COLOR_THEMES,
  AppColorThemeId,
  AppThemeModeTokens,
  getAppColorTheme,
  loadSavedAppColorTheme,
  loadSavedThemeMode
} from '../data/appThemes';
import { Reciter, Theme } from '../types';
import { getSurahAudioUrl } from '../data/recitersData';
import { OFFICIAL_APP_LOGO_URL } from './i18n';
import { getSurahAyahTimings } from './mp3QuranTimings';

export interface AyahVideoPhrase {
  index: number;
  words: string[];
  text: string;
  startWordIdx: number;
  endWordIdx: number;
  ayahNumber?: number;
  englishText?: string;
}

export interface TimedAyahVideoPhrase extends AyahVideoPhrase {
  startSec: number;
  endSec: number;
}

export interface ResolvedVideoFontInfo {
  fontFamily: string;
  targetFontName: string;
  displayFontName: string;
  pageNumber: number;
  isShamarliPageRange: boolean;
  usedFallback: boolean;
  reasonAr: string;
  fallbackNoticeAr: string | null;
}

export type AyahSyncMethod = 'word-timestamps' | 'proportional';

export interface PreparedAyahAudioClip {
  kind: 'buffer' | 'element';
  durationSec: number;
  waveformPeaks: number[];
  audioBuffer?: AudioBuffer;
  audioBuffers?: AudioBuffer[];
  audioElement?: HTMLAudioElement;
  sliceStartSec?: number;
  sliceEndSec?: number;
  sourceLabel: string;
  syncMethod: AyahSyncMethod;
  syncDescriptionAr: string;
  wordSegments?: Array<{ wordPos: number; startSec: number; endSec: number }>;
  endAyahNumber?: number;
  ayahBoundaries?: Array<{ ayahNumber: number; startSec: number; endSec: number }>;
  dispose: () => void;
}

export interface ApprovedVideoThemeOption {
  id: AppColorThemeId;
  name: string;
  shortName: string;
  swatches: [string, string, string];
  tokens: AppThemeModeTokens;
}

export interface AyahVideoRenderPayload {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  pageNumber: number;
  reciterName: string;
  englishTranslation: string;
  phrases: TimedAyahVideoPhrase[];
  fontInfo: ResolvedVideoFontInfo;
  themeTokens: AppThemeModeTokens;
  waveformPeaks: number[];
  durationSec: number;
  logoImg: HTMLImageElement | null;
}

export interface GeneratedAyahVideoResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  fileName: string; verifiedDurationSec?: number;
  durationSec: number;
  width: number;
  height: number;
  syncMethod: AyahSyncMethod;
  syncDescriptionAr: string;
  fontInfo: ResolvedVideoFontInfo;
}

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
const WAVEFORM_BAR_COUNT = 44;

const QURAN_COM_RECITATION_ID_BY_FOLDER: Record<string, number> = {
  Alafasy_128kbps: 7,
  Abdul_Basit_Murattal_192kbps: 2,
  Abdul_Basit_Mujawwad_128kbps: 1,
  'Abdurrahmaan_As-Sudais_192kbps': 3,
  'Abu_Bakr_Ash-Shaatree_128kbps': 4,
  Hani_Rifai_192kbps: 5,
  Husary_128kbps: 6,
  Husary_Muallim_128kbps: 12,
  Minshawy_Murattal_128kbps: 9,
  Minshawy_Mujawwad_128kbps: 8,
  'Saood_ash-Shuraym_128kbps': 10,
  Mohammad_al_Tablaway_128kbps: 11
};

const englishTranslationCache = new Map<string, string>();
const quranComChapterSegmentsCache = new Map<
  string,
  Map<string, { durationMs: number; fromMs: number; segments: Array<[number, number, number]> }>
>();

let uthmaniFontPromise: Promise<boolean> | null = null;
let cachedLogoImgPromise: Promise<HTMLImageElement | null> | null = null;

export function toArabicDigitsStr(n: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(n).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatVideoClockMmSs(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds + 0.05);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function loadOfficialLogoImage(): Promise<HTMLImageElement | null> {
  if (!cachedLogoImgPromise) {
    cachedLogoImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => {
        cachedLogoImgPromise = null;
        resolve(null);
      };
      img.src = OFFICIAL_APP_LOGO_URL;
    });
  }
  return cachedLogoImgPromise;
}

async function ensureUthmaniFontReady(): Promise<boolean> {
  if (typeof window === 'undefined' || !('FontFace' in window)) return false;
  if (!uthmaniFontPromise) {
    uthmaniFontPromise = (async () => {
      try {
        const woff2Face = new FontFace(
          'UthmanicHafs',
          'url(/fonts/UthmanicHafs1Ver18.woff2) format("woff2")'
        );
        const loaded = await woff2Face.load();
        document.fonts.add(loaded);
        await document.fonts.ready;
        return true;
      } catch {
        try {
          const ttfFace = new FontFace(
            'UthmanicHafs',
            'url(/fonts/UthmanicHafs-v-3.0.ttf) format("truetype")'
          );
          const loaded = await ttfFace.load();
          document.fonts.add(loaded);
          await document.fonts.ready;
          return true;
        } catch {
          if (document.fonts) {
            await document.fonts.ready;
          }
          return false;
        }
      }
    })();
  }
  return uthmaniFontPromise;
}

/**
 * Verify that a requested font family actually renders Arabic & Uthmani characters
 * with real glyph ink (never missing tofu boxes).
 */
function verifyFontSupportsUthmaniGlyphs(fontFamilyName: string, sampleText: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    if (!document.fonts || !document.fonts.check(`40px "${fontFamilyName}"`, sampleText)) {
      return false;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.font = `44px "${fontFamilyName}"`;
    const wArabic = ctx.measureText('ٱللَّهِ ٱلرَّحۡمَٰنِ').width;
    ctx.font = '44px "__non_existent_font__"';
    const wMissing = ctx.measureText('ٱللَّهِ ٱلرَّحۡمَٰنِ').width;
    return wArabic > 0 && wArabic !== wMissing;
  } catch {
    return false;
  }
}

async function tryLoadShamarliFromProjectAssets(sampleText: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('FontFace' in window)) return false;
  // Check if Shamarli is already registered in document.fonts
  if (verifyFontSupportsUthmaniGlyphs('Shamarli', sampleText)) {
    return true;
  }
  const candidateUrls = ['/api/font/Elgharib-A001.ttf', 'https://elgharibshamarly.site/Elgharib-A001.ttf']; // Elgharib Shamarli unmodified; charitable/voluntary only. Attribution: elgharibshamarly.site
  for (const fontUrl of candidateUrls) {
    try {
      const headRes = await fetch(fontUrl, { method: 'HEAD' });
      const ct = headRes.headers.get('content-type') || '';
      if (!headRes.ok || ct.includes('text/html')) continue;
      const fmt = fontUrl.endsWith('.woff2') ? 'woff2' : 'truetype';
      const face = new FontFace('Shamarli', `url(${fontUrl}) format("${fmt}")`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      await document.fonts.ready;
      if (verifyFontSupportsUthmaniGlyphs('Shamarli', sampleText)) {
        return true;
      }
    } catch {
      // Shamarli asset not present in project
    }
  }
  return false;
}

/**
 * Resolve & pre-load the exact Quran font based on Mushaf page number:
 * - Pages 1..106: target Shamarli if present & complete in project assets; otherwise
 *   fall back automatically to the approved KFGQPC Uthmani Hafs font with explicit notice.
 * - Pages 107..604: approved KFGQPC Uthmani Hafs font.
 */
export async function resolveAyahVideoFont(
  pageNumber: number,
  sampleArabicText: string
): Promise<ResolvedVideoFontInfo> {
  const safePage = Math.max(1, Math.min(604, Number(pageNumber) || 1));
  const isShamarliRange = safePage <= 106;

  await ensureUthmaniFontReady();
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.load('700 36px "Cairo"'),
        document.fonts.load('600 28px "Noto Sans"'),
        document.fonts.ready
      ]);
    } catch {
      // ignore font preload failures
    }
  }

  if (isShamarliRange) {
    const shamarliOk = await tryLoadShamarliFromProjectAssets(sampleArabicText);
    if (shamarliOk) {
      return {
        fontFamily: '"Shamarli", "UthmanicHafs", "KFGQPC HAFS Uthmanic Script", serif',
        targetFontName: 'خط الشمرلي (Shamarli)',
        displayFontName: 'خط الشمرلي (Shamarli)',
        pageNumber: safePage,
        isShamarliPageRange: true,
        usedFallback: false,
        reasonAr: `الصفحة ${toArabicDigitsStr(safePage)} (ضمن الصفحات ١–١٠٦: خط الشمرلي)`,
        fallbackNoticeAr: null
      };
    }

    return {
      fontFamily: '"UthmanicHafs", "KFGQPC HAFS Uthmanic Script", "KFGQPC Uthmanic Script HAFS", serif',
      targetFontName: 'خط الشمرلي (Shamarli)',
      displayFontName: 'الخط العثماني المعتمد (KFGQPC Uthmanic Hafs)',
      pageNumber: safePage,
      isShamarliPageRange: true,
      usedFallback: true,
      reasonAr: `الصفحة ${toArabicDigitsStr(safePage)} (ضمن الصفحات ١–١٠٦ — المستهدف الشمرلي مع الرجوع التلقائي للعثماني)`,
      fallbackNoticeAr:
        'تنبيه: تعذّر تحميل خط الشمرلي لعدم توفر ملفه في أصول المشروع الحالية، وتم الرجوع تلقائياً إلى الخط العثماني المعتمد لضمان وضوح التشكيل والرسم دون حروف مكسورة.'
    };
  }

  return {
    fontFamily: '"UthmanicHafs", "KFGQPC HAFS Uthmanic Script", "KFGQPC Uthmanic Script HAFS", serif',
    targetFontName: 'الخط العثماني المعتمد (KFGQPC Uthmanic Hafs)',
    displayFontName: 'الخط العثماني المعتمد (KFGQPC Uthmanic Hafs)',
    pageNumber: safePage,
    isShamarliPageRange: false,
    usedFallback: false,
    reasonAr: `الصفحة ${toArabicDigitsStr(safePage)} (بعد الصفحة ١٠٦: الخط العثماني المعتمد)`,
    fallbackNoticeAr: null
  };
}

/**
 * Resolve all approved application color themes directly from src/data/appThemes.ts (no invented colors).
 */
export function getApprovedVideoThemeOptions(
  modeOverride?: Theme
): {
  activeThemeId: AppColorThemeId;
  activeMode: Theme;
  options: ApprovedVideoThemeOption[];
} {
  const activeMode: Theme =
    modeOverride ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : loadSavedThemeMode());
  const savedThemeId = loadSavedAppColorTheme();

  const baseOptions: ApprovedVideoThemeOption[] = APP_COLOR_THEMES.map((def) => ({
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    swatches: def.swatches,
    tokens: activeMode === 'dark' ? def.dark : def.light
  }));

  if (savedThemeId === 'custom') {
    const customDef = getAppColorTheme('custom');
    baseOptions.push({
      id: 'custom',
      name: customDef.name,
      shortName: customDef.shortName,
      swatches: customDef.swatches,
      tokens: activeMode === 'dark' ? customDef.dark : customDef.light
    });
  }

  return {
    activeThemeId: savedThemeId,
    activeMode,
    options: baseOptions
  };
}

function cleanTranslationText(raw: string): string {
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fetch authentic English translation (Saheeh International) for the exact Surah:Ayah.
 */
export async function fetchAyahEnglishTranslation(
  surahNumber: number,
  ayahNumber: number
): Promise<string> {
  const key = `${surahNumber}:${ayahNumber}`;
  if (englishTranslationCache.has(key)) {
    return englishTranslationCache.get(key)!;
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/verses/by_key/${key}?translations=20`,
      { cache: 'force-cache' }
    );
    if (res.ok) {
      const data = await res.json();
      const rawText = data?.verse?.translations?.[0]?.text;
      if (typeof rawText === 'string' && rawText.trim().length > 0) {
        const cleaned = cleanTranslationText(rawText);
        englishTranslationCache.set(key, cleaned);
        return cleaned;
      }
    }
  } catch {
    // try backup official translation endpoint
  }

  try {
    const res = await fetch(
      `https://api.alquran.cloud/v1/ayah/${key}/en.sahih`,
      { cache: 'force-cache' }
    );
    if (res.ok) {
      const data = await res.json();
      const rawText = data?.data?.text;
      if (typeof rawText === 'string' && rawText.trim().length > 0) {
        const cleaned = cleanTranslationText(rawText);
        englishTranslationCache.set(key, cleaned);
        return cleaned;
      }
    }
  } catch {
    // ignore
  }

  throw new Error('تعذر جلب الترجمة الإنجليزية للآية حالياً');
}

function countBaseArabicChars(input: string): number {
  const stripped = input.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s]/g, '');
  return Math.max(1, stripped.length);
}

/**
 * Segment an Arabic Ayah into balanced readable phrases:
 * 1) Split at Quranic pause marks (ۖ ۗ ۘ ۙ ۚ ۛ) first.
 * 2) Subdivide long clauses so each chunk remains comfortable within ~1-2 card lines.
 * Preserves 100% of original words in exact order with zero omissions or duplicates.
 */
function splitTranslationChunks(text: string, count: number): string[] { const words = (text || '').trim().split(/\s+/).filter(Boolean); if (!words.length || count <= 1) return [text || '']; const chunks: string[] = []; for (let i = 0; i < count; i++) { const s = Math.floor((i * words.length) / count); const e = Math.floor(((i + 1) * words.length) / count); chunks.push(words.slice(s, Math.max(s + 1, e)).join(' ')); } return chunks; }
export function segmentArabicAyahIntoPhrases(ayahText: string): AyahVideoPhrase[] {
  const words = ayahText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [{ index: 0, words: [ayahText], text: ayahText, startWordIdx: 0, endWordIdx: 0 }];
  }

  const PAUSE_MARK_RE = /[\u06D6-\u06DB]/;
  const rawGroups: Array<{ start: number; end: number }> = [];

  let groupStart = 0;
  for (let i = 0; i < words.length; i++) {
    const hasPause = PAUSE_MARK_RE.test(words[i]);
    const isLast = i === words.length - 1;
    if (hasPause || isLast) {
      // Avoid creating a trailing 1-word orphan when a pause occurred earlier unless it's meaningful
      if (
        !isLast &&
        words.length - 1 - i === 1 &&
        i - groupStart + 1 >= 2
      ) {
        continue;
      }
      rawGroups.push({ start: groupStart, end: i });
      groupStart = i + 1;
    }
  }

  // Subdivide any group longer than 7 words or 42 base characters into balanced chunks (~2 lines max)
  const finalRanges: Array<{ start: number; end: number }> = [];
  for (const grp of rawGroups) {
    const grpWords = words.slice(grp.start, grp.end + 1);
    const grpBaseLen = grpWords.reduce((acc, w) => acc + countBaseArabicChars(w), 0);

    if (grpWords.length <= 7 && grpBaseLen <= 42) {
      finalRanges.push(grp);
      continue;
    }

    const numSubChunks = Math.max(
      2,
      Math.ceil(Math.max(grpWords.length / 6, grpBaseLen / 38))
    );
    const baseSize = Math.floor(grpWords.length / numSubChunks);
    const remainder = grpWords.length % numSubChunks;

    let offset = grp.start;
    for (let s = 0; s < numSubChunks; s++) {
      const len = baseSize + (s < remainder ? 1 : 0);
      if (len <= 0) continue;
      finalRanges.push({ start: offset, end: offset + len - 1 });
      offset += len;
    }
  }

  return finalRanges.map((r, idx) => {
    const chunkWords = words.slice(r.start, r.end + 1);
    return {
      index: idx,
      words: chunkWords,
      text: chunkWords.join(' '),
      startWordIdx: r.start,
      endWordIdx: r.end
    };
  });
}

async function fetchQuranComVerseWordSegments(
  recitationId: number,
  surahNumber: number,
  ayahNumber: number
): Promise<Array<{ wordPos: number; startSec: number; endSec: number }> | null> {
  const cacheKey = `${recitationId}:${surahNumber}`;
  let chapterMap = quranComChapterSegmentsCache.get(cacheKey);

  if (!chapterMap) {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/chapter_recitations/${recitationId}/${surahNumber}?segments=true`,
        { cache: 'force-cache' }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const timestamps = data?.audio_file?.timestamps;
      if (!Array.isArray(timestamps)) return null;

      chapterMap = new Map();
      for (const row of timestamps) {
        if (!row || typeof row.verse_key !== 'string' || !Array.isArray(row.segments)) continue;
        const validSegs = (row.segments as unknown[]).filter(
          (s): s is [number, number, number] =>
            Array.isArray(s) &&
            s.length >= 3 &&
            typeof s[0] === 'number' &&
            typeof s[1] === 'number' &&
            typeof s[2] === 'number'
        );
        chapterMap.set(row.verse_key, {
          durationMs: Number(row.duration) || 0,
          fromMs: Number(row.timestamp_from) || 0,
          segments: validSegs
        });
      }
      quranComChapterSegmentsCache.set(cacheKey, chapterMap);
    } catch {
      return null;
    }
  }

  const verseEntry = chapterMap.get(`${surahNumber}:${ayahNumber}`);
  if (!verseEntry || verseEntry.segments.length === 0) return null;

  const firstStartMs = Math.min(
    verseEntry.fromMs || verseEntry.segments[0][1],
    verseEntry.segments[0][1]
  );
  const lastEndMs = Math.max(
    ...verseEntry.segments.map((s) => s[2]),
    firstStartMs + (verseEntry.durationMs || 1000)
  );
  const spanMs = Math.max(200, lastEndMs - firstStartMs);

  const normalized: Array<{ wordPos: number; startSec: number; endSec: number }> = [];
  for (const [wordPos, sMs, eMs] of verseEntry.segments) {
    normalized.push({
      wordPos,
      startSec: Math.max(0, (sMs - firstStartMs) / spanMs),
      endSec: Math.max(0, (eMs - firstStartMs) / spanMs)
    });
  }
  return normalized;
}

/**
 * Distribute phrase start/end times across the actual audio clip duration:
 * - Uses normalized Quran.com word-level timestamps when available for the reciter.
 * - Falls back cleanly to proportional base-character weights with minimum display floor
 *   when word-level timestamps do not exist for the selected reciter.
 */
function countBaseChars(text: string): number {
  if (!text) return 1;
  const stripped = text.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, '');
  return Math.max(1, stripped.length);
}

export function buildTimedPhrases(
  phrases: AyahVideoPhrase[],
  durationSec: number,
  wordSegments?: Array<{ wordPos: number; startSec: number; endSec: number }>,
  ayahBoundaries?: Array<{ ayahNumber: number; startSec: number; endSec: number }>
): { timed: TimedAyahVideoPhrase[]; syncMethod: AyahSyncMethod } {
  const totalDur = Math.max(0.5, durationSec);
  if (phrases.length === 0) {
    return { timed: [], syncMethod: 'proportional' };
  }
  if (ayahBoundaries && ayahBoundaries.length > 1) {
    const timed: TimedAyahVideoPhrase[] = [];
    for (const b of ayahBoundaries) {
      const group = phrases.filter((p) => p.ayahNumber === b.ayahNumber);
      const weights = group.map((p) => Math.max(1, countBaseChars(p.text)));
      const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;
      let cursor = b.startSec;
      group.forEach((p, i) => { const endSec = i === group.length - 1 ? b.endSec : cursor + ((b.endSec - b.startSec) * weights[i]) / totalWeight; timed.push({ ...p, startSec: cursor, endSec }); cursor = endSec; });
    }
    if (timed.length === phrases.length) return { timed, syncMethod: 'proportional' };
  }
  if (phrases.length === 1) {
    return {
      timed: [{ ...phrases[0], startSec: 0, endSec: totalDur }],
      syncMethod: wordSegments && wordSegments.length > 0 ? 'word-timestamps' : 'proportional'
    };
  }

  // Attempt exact word-level segment mapping if wordSegments cover the Ayah
  if (wordSegments && wordSegments.length >= phrases.length) {
    const posBounds = new Map<number, { minStartNorm: number; maxEndNorm: number }>();
    for (const seg of wordSegments) {
      const cur = posBounds.get(seg.wordPos);
      if (!cur) {
        posBounds.set(seg.wordPos, { minStartNorm: seg.startSec, maxEndNorm: seg.endSec });
      } else {
        cur.minStartNorm = Math.min(cur.minStartNorm, seg.startSec);
        cur.maxEndNorm = Math.max(cur.maxEndNorm, seg.endSec);
      }
    }

    const mappedEndTimes: number[] = [];
    let validMonotonic = true;
    for (let i = 0; i < phrases.length - 1; i++) {
      const p = phrases[i];
      // 1-based word position of the last word in this phrase
      const targetWordPos = p.endWordIdx + 1;
      const nextWordPos = phrases[i + 1].startWordIdx + 1;
      const curBound = posBounds.get(targetWordPos);
      const nextBound = posBounds.get(nextWordPos);
      const boundaryNorm = nextBound
        ? nextBound.minStartNorm
        : curBound
        ? curBound.maxEndNorm
        : NaN;

      if (!Number.isFinite(boundaryNorm)) {
        validMonotonic = false;
        break;
      }
      const boundarySec = Math.max(0.25, Math.min(totalDur - 0.25, boundaryNorm * totalDur));
      const prevEnd = i > 0 ? mappedEndTimes[i - 1] : 0;
      if (boundarySec <= prevEnd + 0.35) {
        validMonotonic = false;
        break;
      }
      mappedEndTimes.push(boundarySec);
    }

    if (validMonotonic && mappedEndTimes.length === phrases.length - 1) {
      const timed: TimedAyahVideoPhrase[] = phrases.map((p, i) => ({
        ...p,
        startSec: i === 0 ? 0 : mappedEndTimes[i - 1],
        endSec: i === phrases.length - 1 ? totalDur : mappedEndTimes[i]
      }));
      return { timed, syncMethod: 'word-timestamps' };
    }
  }

  // Proportional distribution by character length with guaranteed minimum floor
  const minFloor = Math.min(1.15, (totalDur * 0.72) / phrases.length);
  const weights = phrases.map((p) => Math.max(3, countBaseArabicChars(p.text)));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const rawDurations = weights.map((w) => (w / totalWeight) * totalDur);
  const adjustedDurations = rawDurations.map((d) => Math.max(minFloor, d));
  const adjustedSum = adjustedDurations.reduce((a, b) => a + b, 0);
  const scaleFactor = totalDur / adjustedSum;

  let cursor = 0;
  const timed: TimedAyahVideoPhrase[] = phrases.map((p, idx) => {
    const startSec = cursor;
    const dur = adjustedDurations[idx] * scaleFactor;
    const endSec = idx === phrases.length - 1 ? totalDur : startSec + dur;
    cursor = endSec;
    return { ...p, startSec, endSec };
  });

  return { timed, syncMethod: 'proportional' };
}

function computeWaveformPeaksFromBuffer(
  audioBuffer: AudioBuffer,
  barCount = WAVEFORM_BAR_COUNT
): number[] {
  const channel = audioBuffer.getChannelData(0);
  const totalSamples = channel.length;
  if (totalSamples === 0) {
    return new Array(barCount).fill(0.35);
  }
  const bucketSize = Math.max(1, Math.floor(totalSamples / barCount));
  const rmsValues: number[] = [];
  let maxRms = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * bucketSize;
    const end = Math.min(totalSamples, start + bucketSize);
    let sumSq = 0;
    const step = Math.max(1, Math.floor((end - start) / 200));
    let count = 0;
    for (let j = start; j < end; j += step) {
      const sample = channel[j];
      sumSq += sample * sample;
      count++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, count));
    rmsValues.push(rms);
    if (rms > maxRms) maxRms = rms;
  }

  return rmsValues.map((v) => {
    const norm = Math.pow(v / maxRms, 0.72);
    return Math.max(0.16, Math.min(1.0, norm));
  });
}

function generateDefaultWaveformShape(barCount = WAVEFORM_BAR_COUNT): number[] {
  const out: number[] = [];
  for (let i = 0; i < barCount; i++) {
    const t = i / Math.max(1, barCount - 1);
    const env = Math.sin(t * Math.PI);
    const wave = 0.35 + 0.55 * env * (0.65 + 0.35 * Math.sin(i * 1.45));
    out.push(Math.max(0.18, Math.min(0.96, wave)));
  }
  return out;
}

/**
 * Load & decode the real Ayah audio for the currently selected Reciter:
 * - Supports all `everyAyahFolder` reciters (decoded PCM + real waveform peaks)
 * - Supports full-Surah `Mp3Quran` reciters that have `ayat_timing` timestamps via CORS-safe audio proxy
 */
export async function prepareAyahAudioClip(
  reciter: Reciter,
  surahNumber: number,
  ayahNumber: number,
  endAyahNumber: number = ayahNumber
): Promise<PreparedAyahAudioClip> {
  const endAyah = Math.max(ayahNumber, Math.min(endAyahNumber, ayahNumber + 39));
  const sss = String(surahNumber).padStart(3, '0');

  if (reciter.everyAyahFolder) {
    const audioBuffers: AudioBuffer[] = [];
    const ayahBoundaries: Array<{ ayahNumber: number; startSec: number; endSec: number }> = [];
    let offsetSec = 0;
    let directUrl = '';
    for (let a = ayahNumber; a <= endAyah; a++) {
    const aaa = String(a).padStart(3, '0');
    directUrl = `https://everyayah.com/data/${reciter.everyAyahFolder}/${sss}${aaa}.mp3`;
    const proxyUrl = `/api/quran/audio-proxy?url=${encodeURIComponent(directUrl)}`;

    let arrayBuffer: ArrayBuffer | null = null;
    for (const candidate of [directUrl, proxyUrl]) {
      try {
        const res = await fetch(candidate);
        if (res.ok) {
          const ab = await res.arrayBuffer();
          if (ab.byteLength >= 512) {
            arrayBuffer = ab;
            break;
          }
        }
      } catch {
        // try next URL
      }
    }

    if (!arrayBuffer) {
      throw new Error(`تعذر جلب ملف التلاوة للآية ${ayahNumber} بصوت ${reciter.name}`);
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const decodeCtx = new AudioCtx();
    let audioBuffer: AudioBuffer;
    try {
      audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
      void decodeCtx.close().catch(() => {});
    }

    audioBuffers.push(audioBuffer);
    ayahBoundaries.push({ ayahNumber: a, startSec: offsetSec, endSec: offsetSec + audioBuffer.duration });
    offsetSec += audioBuffer.duration;
    }
    const audioBuffer = audioBuffers[0];
    const durationSec = Math.max(0.5, offsetSec);
    const waveformPeaks = computeWaveformPeaksFromBuffer(audioBuffer, WAVEFORM_BAR_COUNT);

    // Check if Quran.com has real word-level segments for this reciter
    const quranComId = QURAN_COM_RECITATION_ID_BY_FOLDER[reciter.everyAyahFolder];
    const wordSegments = quranComId && endAyah === ayahNumber
      ? (await fetchQuranComVerseWordSegments(quranComId, surahNumber, ayahNumber)) || undefined
      : undefined;

    return {
      kind: 'buffer',
      durationSec,
      waveformPeaks,
      audioBuffer,
      audioBuffers,
      endAyahNumber: endAyah,
      ayahBoundaries,
      sourceLabel: directUrl,
      syncMethod: wordSegments && wordSegments.length > 0 ? 'word-timestamps' : 'proportional',
      syncDescriptionAr:
        wordSegments && wordSegments.length > 0
          ? 'توقيت أجزاء الآية مستمد من بيانات توقيت الكلمات للمقرئ ومضبوط على مدة المقطع الفعلية'
          : 'توزيع زمني تناسبي لأجزاء الآية وفق أطوالها على مدة تلاوة الآية الفعلية (لا تتوفر بيانات توقيت كلمات لهذا القارئ)',
      wordSegments,
      dispose: () => {}
    };
  }

  // Full-Surah Mp3Quran reciter: resolve exact [startSec, endSec] of the tapped Ayah
  if (reciter.server) {
    const timings = await getSurahAyahTimings(reciter.server, surahNumber, reciter.name);
    const match = timings?.find((t) => t.ayah === ayahNumber);
    if (match && match.endSec > match.startSec) {
      const rawSurahUrl = getSurahAudioUrl(reciter.server, surahNumber);
      const proxiedUrl = `/api/quran/audio-proxy?url=${encodeURIComponent(rawSurahUrl)}&chunk=1`;

      const audioEl = new Audio();
      audioEl.crossOrigin = 'anonymous';
      audioEl.preload = 'metadata';
      audioEl.src = proxiedUrl;

      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          reject(new Error('انتهت مهلة تحميل مقطع التلاوة'));
        }, 45000);

        const cleanup = () => {
          window.clearTimeout(timer);
          audioEl.onloadedmetadata = null;
          audioEl.onseeked = null;
          audioEl.oncanplay = null;
          audioEl.onerror = null;
        };

        audioEl.onerror = () => {
          cleanup();
          reject(new Error(`تعذر تحميل ملف السورة بصوت ${reciter.name}`));
        };

        audioEl.onloadedmetadata = () => {
          audioEl.onseeked = () => {
            cleanup();
            resolve();
          };
          audioEl.currentTime = Math.max(0, match.startSec);
        };
        audioEl.load();
      });

      const endMatch = (timings || []).find((t) => t.ayah === endAyah) || match;
    const clampedEnd = Number.isFinite(audioEl.duration)
        ? Math.min(endMatch.endSec, audioEl.duration)
        : endMatch.endSec;
      const durationSec = Math.max(1.2, clampedEnd - match.startSec);

      return {
        kind: 'element',
        durationSec,
        waveformPeaks: generateDefaultWaveformShape(WAVEFORM_BAR_COUNT),
        audioElement: audioEl,
        sliceStartSec: match.startSec,
        sliceEndSec: clampedEnd,
      endAyahNumber: endAyah,
      ayahBoundaries: (timings || []).filter((t) => t.ayah >= ayahNumber && t.ayah <= endAyah).map((t) => ({ ayahNumber: t.ayah, startSec: Math.max(0, t.startSec - match.startSec), endSec: Math.max(0, Math.min(t.endSec, clampedEnd) - match.startSec) })),
        sourceLabel: rawSurahUrl,
        syncMethod: 'proportional',
        syncDescriptionAr:
          'توزيع زمني تناسبي لأجزاء الآية على مدة الآية الفعلية المستخرجة من توقيت السورة (لا تتوفر بيانات توقيت كلمات منفردة لهذا القارئ)',
        dispose: () => {
          audioEl.pause();
          audioEl.removeAttribute('src');
          audioEl.load();
        }
      };
    }
  }

  throw new Error(
    `لا يتوفر مقطع صوتي منفرد أو توقيت دقيق لهذه الآية بصوت ${reciter.name}؛ اختر قارئاً بتلاوة آية بآية من قائمة القراء.`
  );
}

function wrapArabicWordsToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur: string[] = [];

  for (const w of words) {
    const candidate = [...cur, w].join(' ');
    if (ctx.measureText(candidate).width > maxWidth && cur.length > 0) {
      lines.push(cur.join(' '));
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length > 0) lines.push(cur.join(' '));
  return lines;
}

function wrapEnglishWordsToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur: string[] = [];

  for (const w of words) {
    const candidate = [...cur, w].join(' ');
    if (ctx.measureText(candidate).width > maxWidth && cur.length > 0) {
      lines.push(cur.join(' '));
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length > 0) lines.push(cur.join(' '));
  return lines;
}

function fitArabicPhraseLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontFamily: string,
  maxWidth: number,
  maxHeight: number, chunkCount?: number, chunkIdx?: number
): { fontSize: number; lineHeight: number; lines: string[] } {
  for (let size = 124; size >= 44; size -= 2) {
    const lh = Math.round(size * 1.95);
    ctx.font = `${size}px ${fontFamily}`;
    const lines = wrapArabicWordsToLines(ctx, text, maxWidth);
    if (lines.length * lh <= maxHeight) {
      return { fontSize: size, lineHeight: lh, lines };
    }
  }
  const fallbackSize = 40;
  const fallbackLh = Math.round(fallbackSize * 1.85);
  ctx.font = `${fallbackSize}px ${fontFamily}`;
  return {
    fontSize: fallbackSize,
    lineHeight: fallbackLh,
    lines: wrapArabicWordsToLines(ctx, text, maxWidth)
  };
}

function fitEnglishTranslationLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number, chunkCount?: number, chunkIdx?: number
): { fontSize: number; lineHeight: number; lines: string[] } {
  text = splitTranslationChunks(text, chunkCount || 1)[chunkIdx || 0] || text;
  for (let size = 44; size >= 24; size -= 1) {
    const lh = Math.round(size * 1.46);
    ctx.font = `500 ${size}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
    const lines = wrapEnglishWordsToLines(ctx, text, maxWidth);
    if (lines.length * lh <= maxHeight) {
      return { fontSize: size, lineHeight: lh, lines };
    }
  }
  const fallbackSize = 22;
  const fallbackLh = Math.round(fallbackSize * 1.4);
  ctx.font = `500 ${fallbackSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
  return {
    fontSize: fallbackSize,
    lineHeight: fallbackLh,
    lines: wrapEnglishWordsToLines(ctx, text, maxWidth)
  };
}

/**
 * Draw a single 1080×1920 portrait frame strictly matching the approved layout & theme tokens.
 */
export function drawAyahVideoFrame(
  ctx: CanvasRenderingContext2D,
  payload: AyahVideoRenderPayload,
  elapsedSec: number,
  liveWaveformOverride?: number[]
): void {
  const {
    surahName,
    ayahNumber,
    reciterName,
    englishTranslation,
    phrases,
    fontInfo,
    themeTokens: t,
    waveformPeaks,
    durationSec,
    logoImg
  } = payload;

  const W = VIDEO_WIDTH;
  const H = VIDEO_HEIGHT;

  // 1. Theme Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, t.bgPrimary);
  bgGrad.addColorStop(1, t.bgSurface);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.45, W * 0.65);
  glow.addColorStop(0, t.primarySoft);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Top App Branding: Official Logo verbatim (unclipped, uncolored) + «تطبيق ترجمان القرآن»
  const logoSize = 112;
  const logoX = (W - logoSize) / 2;
  const logoY = 92;

  if (logoImg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    ctx.restore();

    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(logoX, logoY, logoSize, logoSize);
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.headingColor || t.textPrimary;
  ctx.font = '800 38px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText('تطبيق ترجمان القرآن', W / 2, logoY + logoSize + 44);
  ctx.restore();

  // 3. Single Elegant Central Card containing ALL Ayah content
  const cardX = 64;
  const cardY = 294;
  const cardW = W - 128; // 952px
  const cardH = 1510;
  const cardRadius = 42;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = t.bgCard;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
  ctx.fill();
  ctx.restore();

  // Thin outer theme/gold border + delicate inner border
  ctx.strokeStyle = t.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
  ctx.stroke();

  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cardX + 14, cardY + 14, cardW - 28, cardH - 28, cardRadius - 10);
  ctx.stroke();

  // Determine current active phrase & smooth fade-in transition
  const clampedElapsed = Math.max(0, Math.min(durationSec, elapsedSec));
  let activePhraseIdx = 0;
  for (let i = 0; i < phrases.length; i++) {
    if (clampedElapsed >= phrases[i].startSec - 0.04) {
      activePhraseIdx = i;
    }
  }
  const activePhrase = phrases[activePhraseIdx] || phrases[0];
  const fadeWindowSec = 0.22;
  const timeInPhrase = Math.max(0, clampedElapsed - (activePhrase?.startSec ?? 0));
  const phraseAlpha =
    phrases.length > 1 && activePhraseIdx > 0 && timeInPhrase < fadeWindowSec
      ? Math.max(0.15, Math.min(1, timeInPhrase / fadeWindowSec))
      : 1;

  // 3A. Top inside card: Active Arabic Ayah Phrase (crossfaded cleanly in place)
  const arabicBoxTop = cardY + 130;
  const arabicBoxH = 540;
  const maxContentW = cardW - 110; // 842px

  if (activePhrase) {
    const fittedAr = fitArabicPhraseLayout(
      ctx,
      activePhrase.text,
      fontInfo.fontFamily,
      maxContentW,
      arabicBoxH - 24
    );
    ctx.save();
    ctx.globalAlpha = phraseAlpha;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.textPrimary;
    ctx.font = `${fittedAr.fontSize}px ${fontInfo.fontFamily}`;

    const totalArH = fittedAr.lines.length * fittedAr.lineHeight;
    let cursorY = arabicBoxTop + (arabicBoxH - totalArH) / 2 + fittedAr.lineHeight / 2;
    for (const line of fittedAr.lines) {
      ctx.fillText(line, W / 2, cursorY);
      cursorY += fittedAr.lineHeight;
    }
    ctx.restore();
  }

  // Subtle horizontal divider between Arabic and English translation
  const dividerY = cardY + 602;
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 90, dividerY);
  ctx.lineTo(cardX + cardW - 90, dividerY);
  ctx.stroke();

  // 3B. Middle inside card: Full English Translation (always complete & auto-scaled)
  const enBoxTop = dividerY + 34;
  const enBoxH = 350;
  const fittedEn = fitEnglishTranslationLayout(
    ctx,
    phrases[activePhraseIdx]?.englishText || englishTranslation,
    maxContentW,
    enBoxH - 16,
    phrases[activePhraseIdx]?.englishText ? 1 : phrases.length,
    phrases[activePhraseIdx]?.englishText ? 0 : activePhraseIdx
  );
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.textSecondary;
  ctx.font = `500 ${fittedEn.fontSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;

  const totalEnH = fittedEn.lines.length * fittedEn.lineHeight;
  let enCursorY = enBoxTop + (enBoxH - totalEnH) / 2 + fittedEn.lineHeight / 2;
  for (const line of fittedEn.lines) {
    ctx.fillText(line, W / 2, enCursorY);
    enCursorY += fittedEn.lineHeight;
  }
  ctx.restore();

  // 3C. Inside card: Surah Name, Ayah Number & Selected Reciter Name
  const metaY = cardY + 1142;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.primaryColor;
  ctx.font = '800 32px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    `سورة ${surahName} · ${payload.endAyahNumber && payload.endAyahNumber > ayahNumber ? `الآيات ${toArabicDigitsStr(ayahNumber)}–${toArabicDigitsStr(payload.endAyahNumber)}` : `الآية ${toArabicDigitsStr(ayahNumber)}`}`,
    W / 2,
    metaY
  );

  ctx.fillStyle = t.textSecondary;
  ctx.font = '600 26px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText(`بصوت القارئ ${reciterName}`, W / 2, metaY + 52);
  ctx.restore();

  // 3D. Bottom inside card: Animated Waveform Bars + Progress Bar + m:ss Time
  const progressRatio = durationSec > 0 ? Math.max(0, Math.min(1, clampedElapsed / durationSec)) : 0;
  const bars = liveWaveformOverride && liveWaveformOverride.length === waveformPeaks.length
    ? liveWaveformOverride
    : waveformPeaks;

  const waveAreaW = cardW - 140; // 812px
  const barCount = bars.length;
  const barGap = 8;
  const barWidth = Math.max(6, (waveAreaW - barGap * (barCount - 1)) / barCount);
  const waveCenterY = cardY + 1316;
  const maxBarH = 98;
  const waveStartX = cardX + (cardW - (barCount * barWidth + (barCount - 1) * barGap)) / 2;

  for (let i = 0; i < barCount; i++) {
    const ratio = i / Math.max(1, barCount - 1);
    const isPlayed = ratio <= progressRatio;
    const isTip = Math.abs(ratio - progressRatio) < 1.3 / barCount;
    const pulse = isTip ? 1 + 0.14 * Math.sin(clampedElapsed * 14) : 1;
    const bh = Math.max(14, Math.min(maxBarH, bars[i] * maxBarH * pulse));
    const bx = waveStartX + i * (barWidth + barGap);
    const by = waveCenterY - bh / 2;

    ctx.fillStyle = isTip ? t.accentColor : isPlayed ? t.primaryColor : t.borderColor;
    ctx.beginPath();
    ctx.roundRect(bx, by, barWidth, bh, barWidth / 2);
    ctx.fill();
  }

  // Progress bar
  const progX = waveStartX;
  const progW = barCount * barWidth + (barCount - 1) * barGap;
  const progY = cardY + 1396;
  const progH = 10;

  ctx.fillStyle = t.bgSubcard;
  ctx.beginPath();
  ctx.roundRect(progX, progY, progW, progH, progH / 2);
  ctx.fill();

  const fillW = Math.max(progressRatio > 0 ? progH : 0, progW * progressRatio);
  if (fillW > 0) {
    const pGrad = ctx.createLinearGradient(progX, 0, progX + progW, 0);
    pGrad.addColorStop(0, t.primaryColor);
    pGrad.addColorStop(1, t.accentColor);
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(progX, progY, fillW, progH, progH / 2);
    ctx.fill();
  }

  // Time labels: elapsed / total (m:ss)
  const timeY = cardY + 1442;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "Cairo", "Noto Sans", monospace';
  ctx.fillStyle = t.textSecondary;

  ctx.textAlign = 'left';
  ctx.fillText(formatVideoClockMmSs(clampedElapsed), progX, timeY);

  ctx.textAlign = 'right';
  ctx.fillText(formatVideoClockMmSs(durationSec), progX + progW, timeY);
  ctx.restore();
}

async function patchMp4DurationMetadata(blob: Blob, durationSec: number): Promise<Blob> { try { const buf = await blob.arrayBuffer(); const view = new DataView(buf); const u8 = new Uint8Array(buf); let movieTimescale = 1000; const setDur = (off: number, version: number, timescale: number) => { const v = Math.round(durationSec * timescale); if (version === 1) view.setBigUint64(off, BigInt(v)); else view.setUint32(off, v); }; const walk = (start: number, end: number): void => { let o = start; while (o + 8 <= end) { let size = view.getUint32(o); const type = String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]); let header = 8; if (size === 1) { size = Number(view.getBigUint64(o + 8)); header = 16; } else if (size === 0) { size = end - o; } if (size < header || o + size > end) break; const body = o + header; const version = u8[body]; if (type === 'mvhd' || type === 'mdhd') { const tsOff = body + (version === 1 ? 20 : 12); const timescale = view.getUint32(tsOff); if (type === 'mvhd' && timescale > 0) movieTimescale = timescale; if (timescale > 0) setDur(tsOff + 4, version, timescale); } else if (type === 'tkhd') { setDur(body + (version === 1 ? 28 : 20), version, movieTimescale); } else if (type === 'mehd') { setDur(body + 4, version, movieTimescale); } else if (type === 'elst') { const count = view.getUint32(body + 4); if (count === 1) setDur(body + 8, version, movieTimescale); } else if (type === 'moov' || type === 'trak' || type === 'mdia' || type === 'mvex' || type === 'edts') { walk(body, o + size); } o += size; } }; walk(0, buf.byteLength); return new Blob([buf], { type: blob.type || 'video/mp4' }); } catch { return blob; } } async function probeGeneratedVideoDuration(blob: Blob): Promise<number> { return new Promise((resolve) => { const url = URL.createObjectURL(blob); const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; const done = (d: number) => { URL.revokeObjectURL(url); resolve(d); }; const timer = window.setTimeout(() => done(NaN), 8000); v.onloadedmetadata = () => { window.clearTimeout(timer); done(v.duration); }; v.onerror = () => { window.clearTimeout(timer); done(NaN); }; v.src = url; }); } function selectSupportedVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('المتصفح الحالي لا يدعم تسجيل الفيديو (MediaRecorder)');
  }
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' }
  ];

  for (const cand of candidates) {
    if (MediaRecorder.isTypeSupported(cand.mimeType)) {
      return cand;
    }
  }
  throw new Error('لا توجد صيغة فيديو مدعومة في هذا المتصفح');
}

/**
 * Record a complete 1080×1920 audible MP4/WebM video combining synced Canvas frames + Ayah recitation audio.
 */
export async function recordAyahVideo(params: {
  payload: AyahVideoRenderPayload;
  audioClip: PreparedAyahAudioClip;
  signal: AbortSignal;
  targetCanvas?: HTMLCanvasElement | null;
  onProgress: (pct: number, elapsedSec: number, durationSec: number) => void;
}): Promise<GeneratedAyahVideoResult> {
  const { payload, audioClip, signal, targetCanvas, onProgress } = params;
  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const { mimeType, extension } = selectSupportedVideoMimeType();

  const canvas = targetCanvas || document.createElement('canvas');
  if (canvas.width !== VIDEO_WIDTH) canvas.width = VIDEO_WIDTH;
  if (canvas.height !== VIDEO_HEIGHT) canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة سياق الرسم لتوليد الفيديو');
  }

  // Paint initial frame synchronously before capturing stream
  drawAyahVideoFrame(ctx, payload, 0);

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const dest = audioCtx.createMediaStreamDestination();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;

  let bufferSource: AudioBufferSourceNode | null = null;
  const bufferSources: AudioBufferSourceNode[] = [];
  let elementSource: MediaElementAudioSourceNode | null = null;

  if (audioClip.kind === 'buffer' && audioClip.audioBuffer) {
    analyser.connect(dest);
    for (const buf of audioClip.audioBuffers?.length ? audioClip.audioBuffers : [audioClip.audioBuffer]) { const src = audioCtx.createBufferSource(); src.buffer = buf; src.connect(analyser); bufferSources.push(src); }
    bufferSource = bufferSources[0] ?? null;
  } else if (audioClip.kind === 'element' && audioClip.audioElement) {
    audioClip.audioElement.currentTime = audioClip.sliceStartSec || 0;
    elementSource = audioCtx.createMediaElementSource(audioClip.audioElement);
    elementSource.connect(analyser);
    analyser.connect(dest);
  } else {
    void audioCtx.close().catch(() => {});
    throw new Error('بيانات الصوت غير صالحة للتسجيل');
  }

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3_600_000,
    audioBitsPerSecond: 128_000
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  let rafId = 0;
  let intervalId = 0;
  let finished = false;
  const durationSec = Math.max(0.6, audioClip.durationSec);
  const freqData = new Uint8Array(analyser.frequencyBinCount);

  const cleanupAll = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (intervalId) window.clearInterval(intervalId);
    try {
      bufferSource?.stop();
    } catch {
      // ignore
    }
    try {
      bufferSource?.disconnect();
    } catch {
      // ignore
    }
    if (audioClip.kind === 'element' && audioClip.audioElement) {
      audioClip.audioElement.pause();
    }
    try {
      elementSource?.disconnect();
    } catch {
      // ignore
    }
    combinedStream.getTracks().forEach((tr) => tr.stop());
    void audioCtx.close().catch(() => {});
  };

  return new Promise<GeneratedAyahVideoResult>((resolve, reject) => {
    const onAbort = () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanupAll();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', onAbort);
      cleanupAll();
      reject(new Error('حدث خطأ أثناء تسجيل ملف الفيديو'));
    };

    recorder.onstop = async () => {
      signal.removeEventListener('abort', onAbort);
      cleanupAll();
      if (finished) return;
      finished = true;
      const rawBlob = new Blob(chunks, { type: mimeType }); const recordedSec = audioClip.durationSec + 0.25; const blob = extension === 'mp4' ? await patchMp4DurationMetadata(rawBlob, recordedSec) : rawBlob; const verifiedDurationSec = await probeGeneratedVideoDuration(blob); if (Number.isFinite(verifiedDurationSec) && verifiedDurationSec > 0 && verifiedDurationSec < audioClip.durationSec - 1) { reject(new Error('مدة الفيديو الناتجة (' + verifiedDurationSec.toFixed(1) + ' ثانية) أقصر من مدة التلاوة الكاملة (' + audioClip.durationSec.toFixed(1) + ' ثانية)، فلم يُقبل الملف المقتطع. أعد التوليد.')); return; }
      if (blob.size < 1024) {
        reject(new Error('تعذر إخراج ملف فيديو مكتمل، يُرجى إعادة المحاولة'));
        return;
      }
      const fileName = `tarjuman-surah-${payload.surahNumber}-ayah-${payload.ayahNumber}${payload.endAyahNumber && payload.endAyahNumber > payload.ayahNumber ? `-${payload.endAyahNumber}` : ''}.${extension}`;
      resolve({
        blob,
        mimeType,
        extension,
        fileName,
        durationSec,
        verifiedDurationSec, width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        syncMethod: audioClip.syncMethod,
        syncDescriptionAr: audioClip.syncDescriptionAr,
        fontInfo: payload.fontInfo
      });
    };

    recorder.start(1000);
    const startWallTime = performance.now();

    if (bufferSource) {
      let when = audioCtx.currentTime + 0.05; for (const src of bufferSources) { src.start(when); when += src.buffer?.duration ?? 0; }
    } else if (audioClip.kind === 'element' && audioClip.audioElement) {
      void audioClip.audioElement.play().catch(() => {});
    }

    const stepFrame = () => {
      if (finished || signal.aborted) return;

      let elapsed = (performance.now() - startWallTime) / 1000;
      if (audioClip.kind === 'element' && audioClip.audioElement) {
        const sliceStart = audioClip.sliceStartSec || 0;
        const elElapsed = audioClip.audioElement.currentTime - sliceStart;
        elapsed = elElapsed;
      }

      const clampedElapsed = Math.min(durationSec, Math.max(0, elapsed));

      // Compute subtle live waveform modulation combined with real peaks
      let liveBars: number[] | undefined;
      if (audioClip.kind === 'element') {
        analyser.getByteFrequencyData(freqData);
        liveBars = payload.waveformPeaks.map((base, idx) => {
          const bin = freqData[idx % freqData.length] || 0;
          const level = bin / 255;
          return Math.max(0.16, Math.min(1, base * 0.45 + level * 0.72));
        });
      }

      drawAyahVideoFrame(ctx, payload, clampedElapsed, liveBars);
      const pct = Math.min(99, Math.round((clampedElapsed / durationSec) * 100));
      onProgress(pct, clampedElapsed, durationSec);

      if (elapsed >= durationSec - 0.05) {
        // Draw final 100% frame cleanly before stopping recorder
        drawAyahVideoFrame(ctx, payload, durationSec);
        onProgress(100, durationSec, durationSec);
        window.setTimeout(() => {
          if (!finished && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
        return;
      }

      rafId = requestAnimationFrame(stepFrame);
    };

    rafId = requestAnimationFrame(stepFrame);
    // Keep frames advancing smoothly even if rAF pauses briefly when tab loses focus
    intervalId = window.setInterval(() => {
      if (!finished && !signal.aborted) {
        const wallElapsed = (performance.now() - startWallTime) / 1000;
        let elapsed = wallElapsed;
        if (audioClip.kind === 'element' && audioClip.audioElement) { const el = audioClip.audioElement; elapsed = el.currentTime - (audioClip.sliceStartSec ?? 0); if (elapsed < durationSec - 0.15 && (el.paused || el.ended)) { try { if ((el.ended && elapsed < durationSec - 1) || elapsed < -0.5) el.currentTime = audioClip.sliceStartSec ?? 0; void el.play(); } catch {} } if (wallElapsed > durationSec + 180 && elapsed < durationSec - 1) elapsed = durationSec + 1; }
        if (elapsed >= durationSec - 0.05 && recorder.state !== 'inactive') {
          drawAyahVideoFrame(ctx, payload, durationSec);
          onProgress(100, durationSec, durationSec);
          recorder.stop();
        }
      }
    }, 200);
  });
}
