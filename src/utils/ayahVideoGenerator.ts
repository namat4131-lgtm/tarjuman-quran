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
import { computeBackgroundBrightnessOverlay } from './studioThemeHelpers';
import { getSurahAyahTimings } from './mp3QuranTimings';
import {
  ShamarliCropRenderData,
  ShamarliGlyphRenderData,
  ShamarliGlyphToken,
  ShamarliRenderData
} from './shamarliAssets';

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
  missingCodepoints?: number[];
  shamarliCmapCount?: number;
  reasonAr: string;
  fallbackNoticeAr: string | null;
}

export interface ShareCardThemePalette {
  outerBgTop: string;
  outerBgBottom: string;
  outerBrandText: string;
  outerFooterText: string;
  outerLogoBorder: string;
  cardBgTop: string;
  cardBgBottom: string;
  cardGlow: string;
  goldStroke: string;
  goldInner: string;
  goldDivider: string;
  arabicText: string;
  englishText: string;
  surahText: string;
  metaText: string;
  badgeBg: string;
  badgeBorder: string;
  wavePlayed: string;
  waveTip: string;
  waveUnplayed: string;
  progressTrack: string;
  progressFillStart: string;
  progressFillEnd: string;
  isDarkCard: boolean;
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

export interface StudioColorSwatch {
  id: string;
  labelAr: string;
  cardTop: string;
  cardBottom: string;
  swatchHex: string;
  accentHex: string;
}

/**
 * 21 curated colors arranged strictly in 3 rows of 7 (7+7+7) for the Design Studio theme bar.
 */
export const STUDIO_21_COLORS: readonly StudioColorSwatch[] = [
  // Row 1 (7): Deep Warm Bronze, Gold, Amber, Earth & Espresso tones
  { id: 'c01', labelAr: 'برونزي دافئ', cardTop: '#4A3818', cardBottom: '#2A1F0C', swatchHex: '#7A5E2B', accentHex: '#E0C17A' },
  { id: 'c02', labelAr: 'ذهبي معتق', cardTop: '#564319', cardBottom: '#2E230B', swatchHex: '#A68332', accentHex: '#EBD18E' },
  { id: 'c03', labelAr: 'زيتوني داكن', cardTop: '#354020', cardBottom: '#1C2210', swatchHex: '#596B35', accentHex: '#C9D69B' },
  { id: 'c04', labelAr: 'كهرماني عميق', cardTop: '#5C3415', cardBottom: '#2F1908', swatchHex: '#A35C24', accentHex: '#F0BC88' },
  { id: 'c05', labelAr: 'طوبي فاخر', cardTop: '#582920', cardBottom: '#2D140F', swatchHex: '#964738', accentHex: '#EAB4A5' },
  { id: 'c06', labelAr: 'بنّي قرمزي', cardTop: '#432A22', cardBottom: '#221410', swatchHex: '#754A3C', accentHex: '#D8B7A6' },
  { id: 'c07', labelAr: 'رملي ليلي', cardTop: '#3B3630', cardBottom: '#1E1B18', swatchHex: '#6E655A', accentHex: '#D9D0C3' },

  // Row 2 (7): Tarjuman Emerald, Forest, Teal, Cyan & Ocean Blues
  { id: 'c08', labelAr: 'زمردي ترجمان', cardTop: '#0F4533', cardBottom: '#07241B', swatchHex: '#059669', accentHex: '#6EE7B7' },
  { id: 'c09', labelAr: 'أخضر مسجد', cardTop: '#164B38', cardBottom: '#0A281E', swatchHex: '#1B7A57', accentHex: '#86EFAC' },
  { id: 'c10', labelAr: 'تركواز عميق', cardTop: '#0F474C', cardBottom: '#072528', swatchHex: '#0D9488', accentHex: '#7DD3C8' },
  { id: 'c11', labelAr: 'بترولي هادئ', cardTop: '#123E52', cardBottom: '#08202B', swatchHex: '#1D6B8A', accentHex: '#8AD0EB' },
  { id: 'c12', labelAr: 'كحلي ترجمان', cardTop: '#142F52', cardBottom: '#09172A', swatchHex: '#1E4E8C', accentHex: '#93C5FD' },
  { id: 'c13', labelAr: 'نيلي سماء', cardTop: '#212A56', cardBottom: '#10142D', swatchHex: '#3B4DA3', accentHex: '#A5B4FC' },
  { id: 'c14', labelAr: 'بحري غامق', cardTop: '#132538', cardBottom: '#08111B', swatchHex: '#2C4A6B', accentHex: '#9FBAD8' },

  // Row 3 (7): Royal Plum, Burgundy, Rose, Slate, Graphite & Charcoal
  { id: 'c15', labelAr: 'بنفسجي ملكي', cardTop: '#382152', cardBottom: '#1C0F2B', swatchHex: '#6D3FA1', accentHex: '#D8B4FE' },
  { id: 'c16', labelAr: 'برقوقي داكن', cardTop: '#472145', cardBottom: '#241023', swatchHex: '#823D7E', accentHex: '#F0ABFC' },
  { id: 'c17', labelAr: 'عنّابي أصيل', cardTop: '#521E2E', cardBottom: '#290E17', swatchHex: '#963452', accentHex: '#FDA4AF' },
  { id: 'c18', labelAr: 'قرمزي هادئ', cardTop: '#4B1F24', cardBottom: '#260E11', swatchHex: '#8A3B44', accentHex: '#F3B4BC' },
  { id: 'c19', labelAr: 'سليت أنيق', cardTop: '#2B3642', cardBottom: '#151B22', swatchHex: '#50647A', accentHex: '#CBD5E1' },
  { id: 'c20', labelAr: 'جرافيت ناعم', cardTop: '#2B2D30', cardBottom: '#151618', swatchHex: '#54585E', accentHex: '#D4D4D8' },
  { id: 'c21', labelAr: 'فحمي كلاسيكي', cardTop: '#1E1D1A', cardBottom: '#0E0D0C', swatchHex: '#33312B', accentHex: '#E0C17A' }
];

export interface VideoPerformanceProfile {
  isLowEnd: boolean;
  width: number;
  height: number;
  fps: number;
  videoBitsPerSecond: number;
  audioBitsPerSecond: number;
  enableHeavyShadows: boolean;
  labelAr: string;
}

export type VideoQualityPresetId = '720p' | '1080p';
export type ImageQualityPresetId = '1080p' | '2160p';

export interface VideoQualityPreset {
  id: VideoQualityPresetId;
  width: number;
  height: number;
  fps: number;
  videoBitsPerSecond: number;
  audioBitsPerSecond: number;
  enableHeavyShadows: boolean;
  shortLabelAr: string;
  descAr: string;
}

export interface ImageQualityPreset {
  id: ImageQualityPresetId;
  width: number;
  height: number;
  shortLabelAr: string;
  descAr: string;
}

export const VIDEO_QUALITY_PRESETS: Record<VideoQualityPresetId, VideoQualityPreset> = {
  '720p': {
    id: '720p',
    width: 720,
    height: 1280,
    fps: 15,
    videoBitsPerSecond: 1_200_000,
    audioBitsPerSecond: 96_000,
    enableHeavyShadows: false,
    shortLabelAr: '720×1280',
    descAr: 'خفيفة للهواتف الضعيفة'
  },
  '1080p': {
    id: '1080p',
    width: 1080,
    height: 1920,
    fps: 24,
    videoBitsPerSecond: 2_200_000,
    audioBitsPerSecond: 128_000,
    enableHeavyShadows: true,
    shortLabelAr: '1080×1920',
    descAr: 'عالية الدقة'
  }
};

export const IMAGE_QUALITY_PRESETS: Record<ImageQualityPresetId, ImageQualityPreset> = {
  '1080p': {
    id: '1080p',
    width: 1080,
    height: 1920,
    shortLabelAr: '1080×1920',
    descAr: 'عالية قياسية'
  },
  '2160p': {
    id: '2160p',
    width: 2160,
    height: 3840,
    shortLabelAr: '2160×3840',
    descAr: 'فائقة الدقة 4K'
  }
};

export function estimateVideoSizeBytes(presetId: VideoQualityPresetId, durationSec: number): number {
  const preset = VIDEO_QUALITY_PRESETS[presetId];
  const safeSec = Math.max(1, Number.isFinite(durationSec) ? durationSec : 8);
  const totalBitsPerSec = preset.videoBitsPerSecond + preset.audioBitsPerSecond;
  // ~0.82 factor accounts for mostly static frames in H.264/VP8/VP9 VBR encoding
  return Math.round(((totalBitsPerSec * safeSec) / 8) * 0.82);
}

export function estimateImageSizeBytes(presetId: ImageQualityPresetId, hasCustomBg: boolean): number {
  if (presetId === '2160p') {
    return hasCustomBg ? 4_800_000 : 1_850_000;
  }
  return hasCustomBg ? 1_450_000 : 620_000;
}

export function isLowEndDeviceForVideo(): boolean {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : null;
  const cores = nav?.hardwareConcurrency ?? 4;
  const memGb = nav?.deviceMemory ?? 4;
  const ua = nav?.userAgent ?? '';
  const isAndroid = /Android/i.test(ua);
  return memGb <= 3 || cores <= 4 || (isAndroid && (memGb <= 4 || cores <= 6));
}

export function getDefaultVideoQualityPreset(): VideoQualityPresetId {
  return isLowEndDeviceForVideo() ? '720p' : '1080p';
}

export function buildVideoPerformanceProfile(presetId?: VideoQualityPresetId): VideoPerformanceProfile {
  const resolvedId = presetId || getDefaultVideoQualityPreset();
  const preset = VIDEO_QUALITY_PRESETS[resolvedId];
  return {
    isLowEnd: resolvedId === '720p',
    width: preset.width,
    height: preset.height,
    fps: preset.fps,
    videoBitsPerSecond: preset.videoBitsPerSecond,
    audioBitsPerSecond: preset.audioBitsPerSecond,
    enableHeavyShadows: preset.enableHeavyShadows,
    labelAr:
      resolvedId === '720p'
        ? `جودة خفيفة للهواتف الضعيفة (${preset.width}×${preset.height} · ${preset.fps}fps)`
        : `جودة عالية الدقة (${preset.width}×${preset.height} · ${preset.fps}fps)`
  };
}

export function detectVideoPerformanceProfile(): VideoPerformanceProfile {
  return buildVideoPerformanceProfile(getDefaultVideoQualityPreset());
}

export interface AyahVideoRenderPayload {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  pageNumber: number;
  reciterName: string;
  englishTranslation: string;
  translationDirection?: 'ltr' | 'rtl';
  phrases: TimedAyahVideoPhrase[];
  fontInfo: ResolvedVideoFontInfo;
  themeTokens: AppThemeModeTokens;
  waveformPeaks: number[];
  durationSec: number;
  logoImg: HTMLImageElement | null;
  backgroundImg?: HTMLImageElement | null;
  customBackgroundImg?: HTMLImageElement | null;
  customBackgroundVideo?: HTMLVideoElement | null;
  customBackgroundBrightness?: number;
  transparentCardForVideoBg?: boolean;
  customCardPalette?: { cardTop: string; cardBottom: string; accentHex?: string } | null;
  disableHeavyShadows?: boolean;
  shamarliRenderData?: ShamarliRenderData | null;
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
let shamarliLoadPromise: Promise<{
  loaded: boolean;
  cmap: Set<number> | null;
  sourceUrl: string | null;
}> | null = null;
let cachedLogoImgPromise: Promise<HTMLImageElement | null> | null = null;

export const SHAMARLI_FONT_FAMILY_NAME = 'ElgharibShamarli';
export const UTHMANI_FALLBACK_FONT_FAMILY_NAME = 'UthmanicHafs';
export const SHARE_CARD_OUTER_BG_TOP = '#141311';
export const SHARE_CARD_OUTER_BG_BOTTOM = '#0B0A09';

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

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '').trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [250, 246, 237];
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixHexColors(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  return rgbTupleToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function rgbaFromHex(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

/**
 * Derive an always-dark, high-contrast Instagram Reels palette for the Ayah Share Video Card:
 * - Outer canvas background stays strictly fixed warm charcoal/black on ALL themes.
 * - Inner rounded card is ALWAYS dark and tinted with the selected theme's color family
 *   (slightly softer deep hue when app mode is light; deeper velvet hue when app mode is dark).
 * - Gold double-frame, corner flourishes, divider, and light typography maintain crisp contrast.
 */
export function resolveShareCardThemePalette(
  tokens: AppThemeModeTokens
): ShareCardThemePalette {
  const cardSourceHex = tokens.bgCard.startsWith('#') ? tokens.bgCard : tokens.bgSurface;
  const isAppDark = relativeLuminance(cardSourceHex) < 0.34;
  const themeAccent = tokens.primaryColor.startsWith('#')
    ? tokens.primaryColor
    : tokens.accentColor;

  const deepTopSource = isAppDark
    ? tokens.accentScale['900'] || themeAccent
    : tokens.accentScale['800'] || themeAccent;
  const deepBottomSource = isAppDark
    ? tokens.accentScale['950'] || themeAccent
    : tokens.accentScale['900'] || themeAccent;

  const cardBgTop = isAppDark
    ? mixHexColors(deepTopSource, '#0B0A0C', 0.36)
    : mixHexColors(deepTopSource, '#131113', 0.24);
  const cardBgBottom = isAppDark
    ? mixHexColors(deepBottomSource, '#060608', 0.50)
    : mixHexColors(deepBottomSource, '#0D0C0E', 0.40);

  const goldStroke = '#E0C17A';
  const goldInner = 'rgba(224, 193, 122, 0.42)';
  const goldDivider = '#E3C784';

  return {
    outerBgTop: SHARE_CARD_OUTER_BG_TOP,
    outerBgBottom: SHARE_CARD_OUTER_BG_BOTTOM,
    outerBrandText: '#F6F1E5',
    outerFooterText: '#CFC7B6',
    outerLogoBorder: 'rgba(224, 193, 122, 0.48)',
    cardBgTop,
    cardBgBottom,
    cardGlow: rgbaFromHex(themeAccent, isAppDark ? 0.20 : 0.24),
    goldStroke,
    goldInner,
    goldDivider,
    arabicText: '#FAF6ED',
    englishText: mixHexColors(tokens.accentScale['100'] || '#E8E3D9', '#EBE7DE', 0.62),
    surahText: '#F2DBA1',
    metaText: '#DDD6C7',
    badgeBg: rgbaFromHex(themeAccent, 0.26),
    badgeBorder: 'rgba(224, 193, 122, 0.54)',
    wavePlayed: goldStroke,
    waveTip: '#FAEBBE',
    waveUnplayed: 'rgba(224, 193, 122, 0.30)',
    progressTrack: 'rgba(255, 255, 255, 0.16)',
    progressFillStart: tokens.accentScale['400'] || themeAccent,
    progressFillEnd: goldStroke,
    isDarkCard: true
  };
}

/**
 * Pure binary TrueType/OpenType `cmap` table parser (formats 4 and 12).
 * Returns the exact set of Unicode codepoints mapped to non-zero glyph IDs.
 */
function parseTtfCmapCodepoints(buffer: ArrayBuffer): Set<number> | null {
  try {
    const view = new DataView(buffer);
    if (buffer.byteLength < 12) return null;
    const numTables = view.getUint16(4, false);
    let cmapOffset = 0;

    for (let i = 0; i < numTables; i++) {
      const off = 12 + i * 16;
      if (off + 16 > buffer.byteLength) return null;
      const tag = String.fromCharCode(
        view.getUint8(off),
        view.getUint8(off + 1),
        view.getUint8(off + 2),
        view.getUint8(off + 3)
      );
      if (tag === 'cmap') {
        cmapOffset = view.getUint32(off + 8, false);
        break;
      }
    }

    if (!cmapOffset || cmapOffset + 4 > buffer.byteLength) return null;
    const numEnc = view.getUint16(cmapOffset + 2, false);
    let bestOffset = 0;
    let bestFormat = 0;

    for (let i = 0; i < numEnc; i++) {
      const recOff = cmapOffset + 4 + i * 8;
      if (recOff + 8 > buffer.byteLength) break;
      const platformId = view.getUint16(recOff, false);
      const encodingId = view.getUint16(recOff + 2, false);
      const subOffset = cmapOffset + view.getUint32(recOff + 4, false);
      if (subOffset + 4 > buffer.byteLength) continue;
      const format = view.getUint16(subOffset, false);

      const isUnicode =
        (platformId === 3 && (encodingId === 1 || encodingId === 10)) || platformId === 0;
      if (!isUnicode) continue;

      if (format === 12 || (format === 4 && bestFormat !== 12)) {
        bestOffset = subOffset;
        bestFormat = format;
      }
    }

    if (!bestOffset) return null;
    const codepoints = new Set<number>();

    if (bestFormat === 4) {
      const segCount = view.getUint16(bestOffset + 6, false) / 2;
      const endCodesOff = bestOffset + 14;
      const startCodesOff = endCodesOff + segCount * 2 + 2;
      const idDeltaOff = startCodesOff + segCount * 2;
      const idRangeOff = idDeltaOff + segCount * 2;

      for (let i = 0; i < segCount; i++) {
        const endCode = view.getUint16(endCodesOff + i * 2, false);
        const startCode = view.getUint16(startCodesOff + i * 2, false);
        const idDelta = view.getInt16(idDeltaOff + i * 2, false);
        const rangeOffsetVal = view.getUint16(idRangeOff + i * 2, false);
        if (startCode === 0xffff) break;

        for (let cp = startCode; cp <= endCode; cp++) {
          let gid = 0;
          if (rangeOffsetVal === 0) {
            gid = (cp + idDelta) & 0xffff;
          } else {
            const glyphOff = idRangeOff + i * 2 + rangeOffsetVal + (cp - startCode) * 2;
            if (glyphOff + 2 <= buffer.byteLength) {
              const rawGid = view.getUint16(glyphOff, false);
              if (rawGid !== 0) {
                gid = (rawGid + idDelta) & 0xffff;
              }
            }
          }
          if (gid !== 0) codepoints.add(cp);
        }
      }
      return codepoints;
    }

    if (bestFormat === 12) {
      const numGroups = view.getUint32(bestOffset + 12, false);
      for (let i = 0; i < numGroups; i++) {
        const gOff = bestOffset + 16 + i * 12;
        if (gOff + 12 > buffer.byteLength) break;
        const startChar = view.getUint32(gOff, false);
        const endChar = view.getUint32(gOff + 4, false);
        const startGid = view.getUint32(gOff + 8, false);
        for (let cp = startChar; cp <= endChar; cp++) {
          if (startGid + (cp - startChar) !== 0) codepoints.add(cp);
        }
      }
      return codepoints;
    }

    return null;
  } catch {
    return null;
  }
}

export function getMissingCodepointsForCmap(text: string, cmap: Set<number>): number[] {
  const missing = new Set<number>();
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    const cp = ch.codePointAt(0);
    if (cp !== undefined && !cmap.has(cp)) {
      missing.add(cp);
    }
  }
  return Array.from(missing);
}

/**
 * Actually load Elgharib Shamarli (/api/font/Elgharib-A001.ttf) via FontFace,
 * wait for document.fonts readiness, and parse its real binary cmap coverage table.
 */
async function ensureShamarliFontLoadedWithCmap(): Promise<{
  loaded: boolean;
  cmap: Set<number> | null;
  sourceUrl: string | null;
}> {
  if (typeof window === 'undefined' || !('FontFace' in window)) {
    return { loaded: false, cmap: null, sourceUrl: null };
  }
  if (!shamarliLoadPromise) {
    shamarliLoadPromise = (async () => {
      const fontUrl = '/api/font/Elgharib-A001.ttf'; // Elgharib Shamarli unmodified; charitable/voluntary only. Attribution: elgharibshamarly.site
      try {
        const res = await fetch(fontUrl, { cache: 'force-cache' });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || ct.includes('text/html')) {
          return { loaded: false, cmap: null, sourceUrl: null };
        }
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 1024) {
          return { loaded: false, cmap: null, sourceUrl: null };
        }
        const cmap = parseTtfCmapCodepoints(buf);
        const face = new FontFace(SHAMARLI_FONT_FAMILY_NAME, buf);
        const loadedFace = await face.load();
        document.fonts.add(loadedFace);
        await document.fonts.load(`48px "${SHAMARLI_FONT_FAMILY_NAME}"`);
        await document.fonts.ready;
        return { loaded: true, cmap, sourceUrl: fontUrl };
      } catch {
        return { loaded: false, cmap: null, sourceUrl: null };
      }
    })();
  }
  return shamarliLoadPromise;
}

/**
 * Resolve & pre-load the Quran font for the Ayah Share Card:
 * - Always loads & awaits Elgharib Shamarli (/api/font/Elgharib-A001.ttf) and inspects its real cmap.
 * - If ALL non-whitespace characters of the ayah exist in Elgharib Shamarli's cmap,
 *   draws the ENTIRE ayah with Elgharib Shamarli.
 * - If ANY character is missing from Elgharib Shamarli's cmap (or loading fails),
 *   falls back cleanly for the ENTIRE ayah to KFGQPC Uthmanic Hafs (UthmanicHafs) —
 *   never mixing two fonts inside one ayah, never stripping diacritics, never showing tofu boxes.
 */
export async function resolveAyahVideoFont(
  pageNumber: number,
  sampleArabicText: string
): Promise<ResolvedVideoFontInfo> {
  const safePage = Math.max(1, Math.min(604, Number(pageNumber) || 1));

  // Preload Shamarli + fallback Uthmani + UI fonts in parallel and wait for full readiness
  const [, shamarli] = await Promise.all([
    ensureUthmaniFontReady(),
    ensureShamarliFontLoadedWithCmap(),
    (async () => {
      if (typeof document !== 'undefined' && document.fonts) {
        try {
          await Promise.allSettled([
            document.fonts.load('800 38px "Cairo"'),
            document.fonts.load('700 32px "Cairo"'),
            document.fonts.load('600 26px "Cairo"'),
            document.fonts.load('500 32px "Noto Sans"'),
            document.fonts.ready
          ]);
        } catch {
          // ignore
        }
      }
    })()
  ]);

  if (shamarli.loaded && shamarli.cmap) {
    const missing = getMissingCodepointsForCmap(sampleArabicText, shamarli.cmap);
    if (missing.length === 0) {
      return {
        fontFamily: `"${SHAMARLI_FONT_FAMILY_NAME}", "${UTHMANI_FALLBACK_FONT_FAMILY_NAME}", serif`,
        targetFontName: 'خط الشمرلي (Elgharib Shamarli)',
        displayFontName: 'خط الشمرلي (Elgharib Shamarli)',
        pageNumber: safePage,
        isShamarliPageRange: true,
        usedFallback: false,
        missingCodepoints: [],
        shamarliCmapCount: shamarli.cmap.size,
        reasonAr: 'تغطية محارف الآية كاملة في خط الشمرلي (/api/font/Elgharib-A001.ttf)',
        fallbackNoticeAr: null
      };
    }

    const sampleHex = missing
      .slice(0, 4)
      .map((cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`)
      .join('، ');
    return {
      fontFamily: `"${UTHMANI_FALLBACK_FONT_FAMILY_NAME}", "KFGQPC HAFS Uthmanic Script", "KFGQPC Uthmanic Script HAFS", serif`,
      targetFontName: 'خط الشمرلي (Elgharib Shamarli)',
      displayFontName: 'الخط العثماني المعتمد (UthmanicHafs)',
      pageNumber: safePage,
      isShamarliPageRange: true,
      usedFallback: true,
      missingCodepoints: missing,
      shamarliCmapCount: shamarli.cmap.size,
      reasonAr: `تحتوي الآية على ${toArabicDigitsStr(missing.length)} محرفاً غير مغطى في خط الشمرلي`,
      fallbackNoticeAr: `تم فحص تغطية خط الشمرلي (Elgharib-A001.ttf، ${toArabicDigitsStr(shamarli.cmap.size)} محرفاً مرمزاً بصيغة أشكال العرض الخاصة وليس الترميز العربي القياسي U+0600–U+06FF) ووُجد ${toArabicDigitsStr(missing.length)} محرفاً غير مغطى (${sampleHex}...)؛ فرُسمت الآية كاملة بالخط العثماني المعتمد (UthmanicHafs) دون خلط خطين أو حذف أي تشكيل.`
    };
  }

  return {
    fontFamily: `"${UTHMANI_FALLBACK_FONT_FAMILY_NAME}", "KFGQPC HAFS Uthmanic Script", "KFGQPC Uthmanic Script HAFS", serif`,
    targetFontName: 'خط الشمرلي (Elgharib Shamarli)',
    displayFontName: 'الخط العثماني المعتمد (UthmanicHafs)',
    pageNumber: safePage,
    isShamarliPageRange: true,
    usedFallback: true,
    reasonAr: 'تعذّر تحميل خط الشمرلي (/api/font/Elgharib-A001.ttf) — استُخدم الخط العثماني المعتمد',
    fallbackNoticeAr:
      'تنبيه: تعذّر تحميل خط الشمرلي مؤقتاً أو التحقق من تغطيته، فرُسمت الآية كاملة بالخط العثماني المعتمد (UthmanicHafs) لضمان سلامة الحروف والتشكيل.'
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

async function fetchWithTimeout(
  url: string,
  timeoutMs = 6000
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { cache: 'force-cache', signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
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
    const res = await fetchWithTimeout(
      `https://api.quran.com/api/v4/verses/by_key/${key}?translations=20`,
      6000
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
    const res = await fetchWithTimeout(
      `https://api.alquran.cloud/v1/ayah/${key}/en.sahih`,
      6000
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

function fitArabicAndEnglishCardLayout(
  ctx: CanvasRenderingContext2D,
  arabicText: string,
  englishText: string,
  fontFamily: string,
  maxWidth: number,
  maxTotalHeight: number
): {
  arSize: number;
  arLineHeight: number;
  arLines: string[];
  enSize: number;
  enLineHeight: number;
  enLines: string[];
  dividerGap: number;
  dividerOrnamentH: number;
  totalHeight: number;
} {
  const hasEnglish = englishText.trim().length > 0;
  const arBaseLen = countBaseArabicChars(arabicText);
  const startArSize = arBaseLen <= 28 ? 116 : arBaseLen <= 55 ? 98 : 84;
  const startEnSize = englishText.length <= 90 ? 40 : 35;

  // Coordinated progressive step-down so Arabic, gold divider, and English all fit
  // comfortably inside safe inner-card margins without clipping or overlap.
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    const arSize = Math.round(startArSize - ratio * (startArSize - 32));
    const arLineHeight = Math.round(arSize * 2.02);
    ctx.font = `${arSize}px ${fontFamily}`;
    const arLines = wrapArabicWordsToLines(ctx, arabicText, maxWidth);
    const arTotalH = arLines.length * arLineHeight;

    let enSize = Math.round(startEnSize - ratio * (startEnSize - 20));
    let enLineHeight = Math.round(enSize * 1.48);
    let enLines: string[] = [];
    let enTotalH = 0;
    if (hasEnglish) {
      ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
      enLines = wrapEnglishWordsToLines(ctx, englishText, maxWidth - 20);
      enTotalH = enLines.length * enLineHeight;
    }

    const dividerGap = Math.round(52 - ratio * 24); // 52px -> 28px
    const dividerOrnamentH = 22;
    const totalHeight = hasEnglish
      ? arTotalH + dividerGap + dividerOrnamentH + dividerGap + enTotalH
      : arTotalH;

    if (totalHeight <= maxTotalHeight) {
      return {
        arSize,
        arLineHeight,
        arLines,
        enSize,
        enLineHeight,
        enLines,
        dividerGap,
        dividerOrnamentH,
        totalHeight
      };
    }
  }

  // Final safety pass for extraordinarily long ranges
  const arSize = 28;
  const arLineHeight = Math.round(arSize * 1.9);
  ctx.font = `${arSize}px ${fontFamily}`;
  const arLines = wrapArabicWordsToLines(ctx, arabicText, maxWidth);
  const enSize = 18;
  const enLineHeight = Math.round(enSize * 1.42);
  ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
  const enLines = hasEnglish ? wrapEnglishWordsToLines(ctx, englishText, maxWidth - 20) : [];
  const dividerGap = 24;
  const dividerOrnamentH = 20;
  const totalHeight = hasEnglish
    ? arLines.length * arLineHeight + dividerGap * 2 + dividerOrnamentH + enLines.length * enLineHeight
    : arLines.length * arLineHeight;

  return {
    arSize,
    arLineHeight,
    arLines,
    enSize,
    enLineHeight,
    enLines,
    dividerGap,
    dividerOrnamentH,
    totalHeight
  };
}

function drawGoldCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 34 * flipY);
  ctx.quadraticCurveTo(x, y, x + 34 * flipX, y);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 13 * flipX, y + 13 * flipY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldDividerOrnament(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  lineHalfSpan: number,
  color: string
): void {
  ctx.save();
  // Tapered left/right gradient lines meeting a crisp central diamond rosette
  const leftGrad = ctx.createLinearGradient(centerX - lineHalfSpan, centerY, centerX - 24, centerY);
  leftGrad.addColorStop(0, 'rgba(197, 155, 39, 0)');
  leftGrad.addColorStop(1, color);
  ctx.strokeStyle = leftGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(centerX - lineHalfSpan, centerY);
  ctx.lineTo(centerX - 26, centerY);
  ctx.stroke();

  const rightGrad = ctx.createLinearGradient(centerX + 24, centerY, centerX + lineHalfSpan, centerY);
  rightGrad.addColorStop(0, color);
  rightGrad.addColorStop(1, 'rgba(197, 155, 39, 0)');
  ctx.strokeStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(centerX + 26, centerY);
  ctx.lineTo(centerX + lineHalfSpan, centerY);
  ctx.stroke();

  // Central diamond + flanking micro dots
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - 10);
  ctx.lineTo(centerX + 10, centerY);
  ctx.lineTo(centerX, centerY + 10);
  ctx.lineTo(centerX - 10, centerY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(centerX - 22, centerY, 2.8, 0, Math.PI * 2);
  ctx.arc(centerX + 22, centerY, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const isVideo = typeof HTMLVideoElement !== 'undefined' && media instanceof HTMLVideoElement;
  const iw = isVideo ? media.videoWidth : (media as HTMLImageElement).naturalWidth || media.width;
  const ih = isVideo ? media.videoHeight : (media as HTMLImageElement).naturalHeight || media.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(media, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Draw the static outer background, branding header/footer, inner rounded card (or user image),
 * and clean single gold border onto a reusable offscreen layer so every animation frame blits in <1ms.
 */
function paintStaticCardChrome(
  ctx: CanvasRenderingContext2D,
  payload: AyahVideoRenderPayload,
  p: ShareCardThemePalette,
  enableShadows: boolean
): void {
  const W = VIDEO_WIDTH;
  const H = VIDEO_HEIGHT;
  const { logoImg } = payload;
  const customBackgroundImg = payload.customBackgroundImg || payload.backgroundImg || null;

  // 1. Fixed Warm Charcoal/Black Outer Background (Tarjuman Identity)
  const outerGrad = ctx.createLinearGradient(0, 0, 0, H);
  outerGrad.addColorStop(0, p.outerBgTop);
  outerGrad.addColorStop(1, p.outerBgBottom);
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Top Branding: Official Tarjuman Logo + «تطبيق ترجمان القرآن» + delicate gold underline dash
  const topLogoSize = 104;
  const topLogoX = (W - topLogoSize) / 2;
  const topLogoY = 54;

  if (logoImg) {
    ctx.save();
    if (enableShadows) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
    }
    ctx.beginPath();
    ctx.roundRect(topLogoX, topLogoY, topLogoSize, topLogoSize, 24);
    ctx.clip();
    ctx.drawImage(logoImg, topLogoX, topLogoY, topLogoSize, topLogoSize);
    ctx.restore();

    ctx.strokeStyle = p.outerLogoBorder;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(topLogoX, topLogoY, topLogoSize, topLogoSize, 24);
    ctx.stroke();
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.outerBrandText;
  ctx.font = '800 40px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText('تطبيق ترجمان القرآن', W / 2, topLogoY + topLogoSize + 44);
  ctx.restore();

  // Delicate small gold accent dash below top app title
  ctx.save();
  ctx.strokeStyle = p.goldStroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 48, 232);
  ctx.lineTo(W / 2 + 48, 232);
  ctx.stroke();
  ctx.restore();

  // 3. Large Rounded Inner Card carrying selected palette color (or user background image) + gold border
  const cardX = 64;
  const cardY = 264;
  const cardW = W - 128; // 952px
  const cardH = 1472;
  const cardRadius = 42;

  ctx.save();
  if (enableShadows) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
  }
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();

  const bgOverlay = computeBackgroundBrightnessOverlay(payload.customBackgroundBrightness);
  const customBgVideo = payload.customBackgroundVideo || null;

  if (payload.transparentCardForVideoBg) {
    // Live preview mode with hardware-decoded looping <video> behind the rounded card frame:
    // punch out the card region and paint the EXACT shared brightness scrim on top.
    ctx.clearRect(cardX, cardY, cardW, cardH);
    ctx.fillStyle = bgOverlay.overlayColor;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  } else if (customBgVideo && customBgVideo.readyState >= 2) {
    drawCoverMedia(ctx, customBgVideo, cardX, cardY, cardW, cardH);
    ctx.fillStyle = bgOverlay.overlayColor;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  } else if (customBackgroundImg) {
    drawCoverMedia(ctx, customBackgroundImg, cardX, cardY, cardW, cardH);
    ctx.fillStyle = bgOverlay.overlayColor;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  } else {
    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, p.cardBgTop);
    cardGrad.addColorStop(1, p.cardBgBottom);
    ctx.fillStyle = cardGrad;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  }
  ctx.restore();

  // Clean gold border frame (matching mockup #2)
  ctx.strokeStyle = p.goldStroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
  ctx.stroke();

  // 4. Bottom Footer Branding close to logo: «بواسطة تطبيق ترجمان القرآن» + small Tarjuman logo
  const footerText = 'بواسطة تطبيق ترجمان القرآن';
  const footerY = 1824;
  const footerLogoSize = 52;
  const footerGap = 14;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = '700 30px "Cairo", "Noto Sans Arabic", sans-serif';
  const footerTextW = ctx.measureText(footerText).width;
  const groupW = logoImg ? footerLogoSize + footerGap + footerTextW : footerTextW;
  const groupLeftX = W / 2 - groupW / 2;

  if (logoImg) {
    const flx = groupLeftX;
    const fly = footerY - footerLogoSize / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(flx, fly, footerLogoSize, footerLogoSize, 12);
    ctx.clip();
    ctx.drawImage(logoImg, flx, fly, footerLogoSize, footerLogoSize);
    ctx.restore();
    ctx.strokeStyle = p.outerLogoBorder;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(flx, fly, footerLogoSize, footerLogoSize, 12);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.outerFooterText;
  const textCenterX = logoImg
    ? groupLeftX + footerLogoSize + footerGap + footerTextW / 2
    : W / 2;
  ctx.fillText(footerText, textCenterX, footerY + 1);
  ctx.restore();
}

function resolveEffectivePalette(payload: AyahVideoRenderPayload): ShareCardThemePalette {
  const base = resolveShareCardThemePalette(payload.themeTokens);
  if (payload.customCardPalette) {
    return {
      ...base,
      cardBgTop: payload.customCardPalette.cardTop,
      cardBgBottom: payload.customCardPalette.cardBottom,
      badgeBg: 'rgba(0, 0, 0, 0.24)',
      progressFillStart: payload.customCardPalette.accentHex || base.progressFillStart
    };
  }
  return base;
}

/**
 * Draw a single unified 1080×1920 always-dark portrait Reels frame (shared by live preview,
 * PNG export, AND adaptive video recording):
 * Supports passing a pre-rendered `staticLayer` canvas to eliminate redundant work on weak phones.
 */
export function drawAyahVideoFrame(
  ctx: CanvasRenderingContext2D,
  payload: AyahVideoRenderPayload,
  elapsedSec: number,
  liveWaveformOverride?: number[],
  staticLayer?: HTMLCanvasElement | null
): void {
  const {
    surahName,
    ayahNumber,
    reciterName,
    englishTranslation,
    phrases,
    fontInfo,
    themeTokens,
    waveformPeaks,
    durationSec,
    logoImg
  } = payload;

  const p = resolveEffectivePalette(payload);
  const W = VIDEO_WIDTH;
  const H = VIDEO_HEIGHT;
  const enableShadows = !payload.disableHeavyShadows;
  const transDir: 'ltr' | 'rtl' = payload.translationDirection === 'rtl' ? 'rtl' : 'ltr';

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, W, H);
  } else {
    paintStaticCardChrome(ctx, payload, p, enableShadows);
  }

  const cardX = 64;
  const cardY = 264;
  const cardW = W - 128; // 952px
  const cardH = 1472;
  void H;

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

  // 3A. Dynamically balanced content trio inside inner card:
  //     Arabic Ayah -> Gold Ornament Divider -> English Translation
  const contentAreaTop = cardY + 86;
  const contentAreaH = 1004; // cardY + 86 .. cardY + 1090
  const maxContentW = cardW - 128; // 824px

  const activeArabicText = activePhrase?.text || '';
  const activeEnglishText =
    (activePhrase?.englishText && activePhrase.englishText.trim()) ||
    (phrases.length <= 1
      ? englishTranslation
      : splitTranslationChunks(englishTranslation, phrases.length)[activePhraseIdx] ||
        englishTranslation);
  const shamarliData = payload.shamarliRenderData;
  const hasEnglish = activeEnglishText.trim().length > 0;
  // Smooth highlight intensity: full bright at preview midpoint (phraseAlpha=1), subtle lift during transition
  const activeHighlightAlpha =
    phrases.length > 1 && activePhraseIdx > 0 && timeInPhrase < fadeWindowSec
      ? 0.42 + 0.58 * phraseAlpha
      : 1;

  // Helper: wrap glyph tokens word-by-word with per-token Elgharib page fontFamily
  const layoutGlyphLines = (
    tokens: ShamarliGlyphToken[],
    fontSize: number,
    maxWidth: number
  ): Array<Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }>> => {
    const lines: Array<Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }>> = [];
    const wordGap = Math.max(4, Math.round(fontSize * 0.14));

    const basmalahItems: Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }> = [];
    const bodyItems: Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }> = [];

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      ctx.font = `${fontSize}px "${t.fontFamily}", serif`;
      const w = Math.max(8, ctx.measureText(t.ch).width);
      const item = { token: t, tokenIdx: i, width: w };
      if (t.isBasmalah) basmalahItems.push(item);
      else bodyItems.push(item);
    }

    if (basmalahItems.length > 0) {
      lines.push(basmalahItems);
    }

    let cur: Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }> = [];
    let curW = 0;
    for (const item of bodyItems) {
      const nextW = cur.length > 0 ? curW + wordGap + item.width : item.width;
      if (nextW > maxWidth && cur.length > 0) {
        lines.push(cur);
        cur = [item];
        curW = item.width;
      } else {
        cur.push(item);
        curW = nextW;
      }
    }
    if (cur.length > 0) lines.push(cur);
    return lines;
  };

  if (shamarliData?.kind === 'glyphs' && shamarliData.tokens.length > 0) {
    // ── MODE 1: Authentic Elgharib Shamarli page word-glyphs (Surahs 1–3, pages 1–76) ──
    const gData: ShamarliGlyphRenderData = shamarliData;
    const tokenCount = gData.tokens.length;
    const startGlyphSize = tokenCount <= 10 ? 112 : tokenCount <= 22 ? 96 : tokenCount <= 42 ? 80 : 66;
    const startEnSize = activeEnglishText.length <= 90 ? 38 : 34;

    let arSize = 36;
    let arLineHeight = 64;
    let arLines: Array<Array<{ token: ShamarliGlyphToken; tokenIdx: number; width: number }>> = [];
    let enSize = 20;
    let enLineHeight = 30;
    let enLines: string[] = [];
    let dividerGap = 32;
    const dividerOrnamentH = 22;
    let totalHeight = 0;

    const steps = 38;
    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      const candArSize = Math.round(startGlyphSize - ratio * (startGlyphSize - 26));
      const candArLH = Math.round(candArSize * 1.9);
      const candArLines = layoutGlyphLines(gData.tokens, candArSize, maxContentW);
      const hasBasmalahLine =
        candArLines.length > 1 && candArLines[0].every((it) => it.token.isBasmalah);
      const basmalahExtraGap = hasBasmalahLine ? Math.round(candArSize * 0.28) : 0;
      const arTotalH = candArLines.length * candArLH + basmalahExtraGap;

      const candEnSize = Math.round(startEnSize - ratio * (startEnSize - 19));
      const candEnLH = Math.round(candEnSize * 1.46);
      let candEnLines: string[] = [];
      let enTotalH = 0;
      if (hasEnglish) {
        ctx.font = `500 ${candEnSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
        candEnLines = wrapEnglishWordsToLines(ctx, activeEnglishText, maxContentW - 20);
        enTotalH = candEnLines.length * candEnLH;
      }

      const candGap = Math.round(46 - ratio * 22);
      const candTotalH = hasEnglish
        ? arTotalH + candGap + dividerOrnamentH + candGap + enTotalH
        : arTotalH;

      arSize = candArSize;
      arLineHeight = candArLH;
      arLines = candArLines;
      enSize = candEnSize;
      enLineHeight = candEnLH;
      enLines = candEnLines;
      dividerGap = candGap;
      totalHeight = candTotalH;

      if (candTotalH <= contentAreaH) break;
    }

    const activeRange = gData.phraseRanges.find((r) => r.phraseIndex === activePhraseIdx);
    const hasBasmalahLine =
      arLines.length > 1 && arLines[0].every((it) => it.token.isBasmalah);
    const basmalahExtraGap = hasBasmalahLine ? Math.round(arSize * 0.28) : 0;
    const wordGap = Math.max(4, Math.round(arSize * 0.14));

    let cursorY = contentAreaTop + (contentAreaH - totalHeight) / 2 + arLineHeight / 2;
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    arLines.forEach((lineItems, lineIdx) => {
      const lineTotalW =
        lineItems.reduce((s, it) => s + it.width, 0) + Math.max(0, lineItems.length - 1) * wordGap;
      // RTL order: first token sits at the rightmost position, moving leftward
      let rightCursor = W / 2 + lineTotalW / 2;

      for (const item of lineItems) {
        const cx = rightCursor - item.width / 2;
        const isActive =
          phrases.length <= 1 ||
          !activeRange ||
          (item.tokenIdx >= activeRange.startTokenIdx && item.tokenIdx <= activeRange.endTokenIdx);

        ctx.save();
        ctx.font = `${arSize}px "${item.token.fontFamily}", serif`;
        if (isActive) {
          ctx.globalAlpha = activeHighlightAlpha;
          ctx.fillStyle = p.arabicText;
          if (enableShadows) {
            ctx.shadowColor = 'rgba(224, 193, 122, 0.28)';
            ctx.shadowBlur = 8;
          }
        } else {
          ctx.globalAlpha = 0.44;
          ctx.fillStyle = p.arabicText;
        }
        ctx.fillText(item.token.ch, cx, cursorY);
        ctx.restore();

        rightCursor -= item.width + wordGap;
      }

      cursorY += arLineHeight;
      if (hasBasmalahLine && lineIdx === 0) {
        cursorY += basmalahExtraGap;
      }
    });
    cursorY -= arLineHeight / 2;
    ctx.restore();

    if (enLines.length > 0) {
      const dividerCenterY = cursorY + dividerGap + dividerOrnamentH / 2;
      drawGoldDividerOrnament(ctx, W / 2, dividerCenterY, Math.min(290, maxContentW * 0.42), p.goldDivider);

      ctx.save();
      ctx.globalAlpha = phraseAlpha;
      ctx.direction = transDir;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.englishText;
      ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;

      let enY = dividerCenterY + dividerOrnamentH / 2 + dividerGap + enLineHeight / 2;
      for (const line of enLines) {
        ctx.fillText(line, W / 2, enY);
        enY += enLineHeight;
      }
      ctx.restore();
    }
  } else if (shamarliData?.kind === 'crop' && shamarliData.lines.length > 0) {
    // ── MODE 2: Authentic cropped 522-page Shamarli Mushaf lines (Surahs 4–114) ──
    const cData: ShamarliCropRenderData = shamarliData;
    const activeHighlights = cData.phraseHighlights.filter((h) => h.phraseIndex === activePhraseIdx);
    const hasBasmalahRow = Boolean(cData.basmalahGlyphs?.length && cData.basmalahFontFamily);

    // Reserve comfortable space for English translation below the cropped lines
    const enTargetSize = activeEnglishText.length <= 90 ? 37 : activeEnglishText.length <= 180 ? 32 : 28;
    let enSize = enTargetSize;
    let enLineHeight = Math.round(enSize * 1.46);
    let enLines: string[] = [];
    if (hasEnglish) {
      ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
      enLines = wrapEnglishWordsToLines(ctx, activeEnglishText, maxContentW - 20);
      if (enLines.length > 5 && enSize > 22) {
        enSize = Math.max(22, enSize - 6);
        enLineHeight = Math.round(enSize * 1.44);
        ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;
        enLines = wrapEnglishWordsToLines(ctx, activeEnglishText, maxContentW - 20);
      }
    }
    const dividerGap = cData.lines.length >= 6 ? 28 : 42;
    const dividerOrnamentH = 22;
    const enBlockH = hasEnglish
      ? dividerGap + dividerOrnamentH + dividerGap + enLines.length * enLineHeight
      : 0;
    const arMaxH = Math.max(240, contentAreaH - enBlockH);

    // Compute natural stacked dimensions using a single unified scale factor across all cropped lines
    const maxNaturalLineW = Math.max(...cData.lines.map((l) => l.sw), 1);
    const lineGapPx = 18;
    const naturalStackH =
      cData.lines.reduce((s, l) => s + l.sh, 0) + Math.max(0, cData.lines.length - 1) * lineGapPx;
    const basmalahRowH = hasBasmalahRow ? 104 : 0;
    const basmalahGap = hasBasmalahRow ? 22 : 0;
    const availLinesH = Math.max(120, arMaxH - basmalahRowH - basmalahGap);

    const scaleX = maxContentW / maxNaturalLineW;
    const scaleY = availLinesH / Math.max(1, naturalStackH);
    const cropScale = Math.min(1.42, scaleX, scaleY);

    const drawnLinesH =
      cData.lines.reduce((s, l) => s + l.sh * cropScale, 0) +
      Math.max(0, cData.lines.length - 1) * (lineGapPx * cropScale);
    const totalArBlockH = basmalahRowH + basmalahGap + drawnLinesH;
    const totalHeight = totalArBlockH + enBlockH;

    let cursorY = contentAreaTop + (contentAreaH - totalHeight) / 2;

    // Optional A001 Basmala row above ayah 1 outside glyph coverage
    if (hasBasmalahRow && cData.basmalahGlyphs && cData.basmalahFontFamily) {
      const bFontSize = Math.min(72, Math.max(46, Math.round(62 * Math.min(1.1, cropScale + 0.15))));
      const bGap = Math.max(6, Math.round(bFontSize * 0.16));
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${bFontSize}px "${cData.basmalahFontFamily}", serif`;

      const measured = cData.basmalahGlyphs.map((t) => ({
        ch: t.ch,
        w: Math.max(10, ctx.measureText(t.ch).width)
      }));
      const totalBW = measured.reduce((s, m) => s + m.w, 0) + Math.max(0, measured.length - 1) * bGap;
      let bx = W / 2 + totalBW / 2;
      const bActive = phrases.length <= 1 || activeHighlights.some((h) => h.includesBasmalah);
      ctx.fillStyle = p.arabicText;
      ctx.globalAlpha = bActive ? activeHighlightAlpha : 0.40;
      if (bActive) {
        ctx.shadowColor = 'rgba(224, 193, 122, 0.34)';
        ctx.shadowBlur = 10;
      }
      for (const m of measured) {
        ctx.fillText(m.ch, bx - m.w / 2, cursorY + basmalahRowH / 2);
        bx -= m.w + bGap;
      }
      ctx.restore();
      cursorY += basmalahRowH + basmalahGap;
    }

    // Draw every cropped Shamarli line canvas in order (dimmed base + crisp highlighted active chunk)
    cData.lines.forEach((lineObj, lineIdx) => {
      const drawW = lineObj.sw * cropScale;
      const drawH = lineObj.sh * cropScale;
      const drawX = (W - drawW) / 2;
      const drawY = cursorY;

      const lineActiveSpans = activeHighlights.filter((h) => h.lineIndex === lineIdx);
      const isWholeLineActive = phrases.length <= 1;

      ctx.save();
      if (!isWholeLineActive) {
        ctx.fillStyle = `rgba(224, 193, 122, ${0.1 * activeHighlightAlpha})`;
        for (const sp of lineActiveSpans) {
          const rightEdge = drawX + drawW * (1 - sp.startFromRight);
          const leftEdge = drawX + drawW * (1 - sp.endFromRight);
          const clipX = Math.max(drawX, Math.min(leftEdge, rightEdge) - 4);
          const clipW = Math.min(drawX + drawW - clipX, Math.abs(rightEdge - leftEdge) + 8);
          if (clipW > 1) ctx.fillRect(clipX, drawY, clipW, drawH);
        }
      }
      ctx.globalAlpha = isWholeLineActive ? 1 : lineActiveSpans.length > 0 ? 1 : 0.72;
      ctx.drawImage(lineObj.canvas, drawX, drawY, drawW, drawH);
      ctx.restore();

      cursorY += drawH + lineGapPx * cropScale;
    });

    const bottomOfAr = cursorY - lineGapPx * cropScale;

    if (enLines.length > 0) {
      const dividerCenterY = bottomOfAr + dividerGap + dividerOrnamentH / 2;
      drawGoldDividerOrnament(ctx, W / 2, dividerCenterY, Math.min(260, maxContentW * 0.34), p.goldDivider);

      ctx.save();
      ctx.globalAlpha = phraseAlpha;
      ctx.direction = transDir;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.englishText;
      ctx.font = `500 ${enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;

      let enY = dividerCenterY + dividerOrnamentH / 2 + dividerGap + enLineHeight / 2;
      for (const line of enLines) {
        ctx.fillText(line, W / 2, enY);
        enY += enLineHeight;
      }
      ctx.restore();
    }
  } else {
    // ── MODE 3: Network fallback ONLY — UthmanicHafs Unicode text ──
    const layout = fitArabicAndEnglishCardLayout(
      ctx,
      activeArabicText,
      activeEnglishText,
      fontInfo.fontFamily,
      maxContentW,
      contentAreaH
    );

    let cursorY = contentAreaTop + (contentAreaH - layout.totalHeight) / 2;

    ctx.save();
    ctx.globalAlpha = phraseAlpha;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.arabicText;
    ctx.font = `${layout.arSize}px ${fontInfo.fontFamily}`;

    cursorY += layout.arLineHeight / 2;
    for (const line of layout.arLines) {
      ctx.fillText(line, W / 2, cursorY);
      cursorY += layout.arLineHeight;
    }
    cursorY -= layout.arLineHeight / 2;
    ctx.restore();

    if (layout.enLines.length > 0) {
      const dividerCenterY = cursorY + layout.dividerGap + layout.dividerOrnamentH / 2;
      drawGoldDividerOrnament(ctx, W / 2, dividerCenterY, Math.min(290, maxContentW * 0.42), p.goldDivider);

      ctx.save();
      ctx.globalAlpha = phraseAlpha;
      ctx.direction = transDir;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.englishText;
      ctx.font = `500 ${layout.enSize}px "Noto Sans", "Cairo", system-ui, -apple-system, sans-serif`;

      let enY = dividerCenterY + layout.dividerOrnamentH / 2 + layout.dividerGap + layout.enLineHeight / 2;
      for (const line of layout.enLines) {
        ctx.fillText(line, W / 2, enY);
        enY += layout.enLineHeight;
      }
      ctx.restore();
    }
  }

  // 3B. Inside card bottom: Surah Name & Ayah Number inside an elegant gold-trimmed pill + Reciter
  const metaY = cardY + 1146;
  const surahBadgeText = `سورة ${surahName} • ${
    payload.endAyahNumber && payload.endAyahNumber > ayahNumber
      ? `الآيات ${toArabicDigitsStr(ayahNumber)}–${toArabicDigitsStr(payload.endAyahNumber)}`
      : `الآية ${toArabicDigitsStr(ayahNumber)}`
  }`;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = '800 30px "Cairo", "Noto Sans Arabic", sans-serif';
  const badgeTextW = ctx.measureText(surahBadgeText).width;
  const badgeW = Math.min(cardW - 140, Math.max(260, badgeTextW + 76));
  const badgeH = 58;
  const badgeX = (W - badgeW) / 2;
  const badgeY = metaY - badgeH / 2;

  ctx.fillStyle = p.badgeBg;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2);
  ctx.fill();

  ctx.strokeStyle = p.badgeBorder;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.surahText;
  ctx.fillText(surahBadgeText, W / 2, metaY + 1);

  ctx.fillStyle = p.metaText;
  ctx.font = '600 25px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText(`بصوت القارئ ${reciterName}`, W / 2, metaY + 62);
  ctx.restore();

  // 3C. Compact Animated Waveform Bars + Progress Bar + m:ss Time (inside bottom of inner card)
  const progressRatio = durationSec > 0 ? Math.max(0, Math.min(1, clampedElapsed / durationSec)) : 0;
  const bars =
    liveWaveformOverride && liveWaveformOverride.length === waveformPeaks.length
      ? liveWaveformOverride
      : waveformPeaks;

  const waveAreaW = cardW - 156; // 796px
  const barCount = bars.length;
  const barGap = 8;
  const barWidth = Math.max(6, (waveAreaW - barGap * (barCount - 1)) / barCount);
  const waveCenterY = cardY + 1296;
  const maxBarH = 74;
  const waveStartX = cardX + (cardW - (barCount * barWidth + (barCount - 1) * barGap)) / 2;

  for (let i = 0; i < barCount; i++) {
    const ratio = i / Math.max(1, barCount - 1);
    const isPlayed = ratio <= progressRatio;
    const isTip = Math.abs(ratio - progressRatio) < 1.3 / barCount;
    const pulse = isTip ? 1 + 0.14 * Math.sin(clampedElapsed * 14) : 1;
    const bh = Math.max(12, Math.min(maxBarH, bars[i] * maxBarH * pulse));
    const bx = waveStartX + i * (barWidth + barGap);
    const by = waveCenterY - bh / 2;

    ctx.fillStyle = isTip ? p.waveTip : isPlayed ? p.wavePlayed : p.waveUnplayed;
    ctx.beginPath();
    ctx.roundRect(bx, by, barWidth, bh, barWidth / 2);
    ctx.fill();
  }

  const progX = waveStartX;
  const progW = barCount * barWidth + (barCount - 1) * barGap;
  const progY = cardY + 1368;
  const progH = 8;

  ctx.fillStyle = p.progressTrack;
  ctx.beginPath();
  ctx.roundRect(progX, progY, progW, progH, progH / 2);
  ctx.fill();

  const fillW = Math.max(progressRatio > 0 ? progH : 0, progW * progressRatio);
  if (fillW > 0) {
    const pGrad = ctx.createLinearGradient(progX, 0, progX + progW, 0);
    pGrad.addColorStop(0, p.progressFillStart);
    pGrad.addColorStop(1, p.progressFillEnd);
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(progX, progY, fillW, progH, progH / 2);
    ctx.fill();
  }

  const timeY = cardY + 1412;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Cairo", "Noto Sans", monospace';
  ctx.fillStyle = p.metaText;

  ctx.textAlign = 'left';
  ctx.fillText(formatVideoClockMmSs(clampedElapsed), progX, timeY);

  ctx.textAlign = 'right';
  ctx.fillText(formatVideoClockMmSs(durationSec), progX + progW, timeY);
  ctx.restore();

  // 4. Bottom Footer is already rendered inside static layer / paintStaticCardChrome
  void logoImg;
  void cardH;
  void cardX;
}

/**
 * Exports the exact Design Studio Ayah card as a crisp high-resolution PNG Blob
 * at the real requested pixel dimensions (e.g., 1080×1920 or 2160×3840).
 */
export async function exportAyahCardPngBlob(
  payload: AyahVideoRenderPayload,
  elapsedSec?: number,
  options?: { width?: number; height?: number }
): Promise<Blob> {
  const targetW = Math.max(100, Math.round(options?.width || VIDEO_WIDTH));
  const targetH = Math.max(100, Math.round(options?.height || VIDEO_HEIGHT));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تهيئة لوحة تصدير الصورة');
  const previewMid =
    typeof elapsedSec === 'number'
      ? elapsedSec
      : payload.phrases[0]
      ? payload.phrases[0].startSec +
        (payload.phrases[0].endSec - payload.phrases[0].startSec) * 0.5
      : 0;

  // Yield briefly before drawing large canvases (e.g. 2160×3840) so UI stays responsive
  await new Promise((r) => window.setTimeout(r, 0));
  const scaleX = targetW / VIDEO_WIDTH;
  const scaleY = targetH / VIDEO_HEIGHT;
  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  drawAyahVideoFrame(ctx, payload, previewMid);
  ctx.restore();

  await new Promise((r) => window.setTimeout(r, 0));
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (blob) resolve(blob);
        else reject(new Error('تعذر تصدير بطاقة الصورة بهذه الدقة'));
      },
      'image/png',
      0.95
    );
  });
}

async function patchMp4DurationMetadata(blob: Blob, durationSec: number): Promise<Blob> { try { const buf = await blob.arrayBuffer(); const view = new DataView(buf); const u8 = new Uint8Array(buf); let movieTimescale = 1000; const setDur = (off: number, version: number, timescale: number) => { const v = Math.round(durationSec * timescale); if (version === 1) view.setBigUint64(off, BigInt(v)); else view.setUint32(off, v); }; const walk = (start: number, end: number): void => { let o = start; while (o + 8 <= end) { let size = view.getUint32(o); const type = String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]); let header = 8; if (size === 1) { size = Number(view.getBigUint64(o + 8)); header = 16; } else if (size === 0) { size = end - o; } if (size < header || o + size > end) break; const body = o + header; const version = u8[body]; if (type === 'mvhd' || type === 'mdhd') { const tsOff = body + (version === 1 ? 20 : 12); const timescale = view.getUint32(tsOff); if (type === 'mvhd' && timescale > 0) movieTimescale = timescale; if (timescale > 0) setDur(tsOff + 4, version, timescale); } else if (type === 'tkhd') { setDur(body + (version === 1 ? 28 : 20), version, movieTimescale); } else if (type === 'mehd') { setDur(body + 4, version, movieTimescale); } else if (type === 'elst') { const count = view.getUint32(body + 4); if (count === 1) setDur(body + 8, version, movieTimescale); } else if (type === 'moov' || type === 'trak' || type === 'mdia' || type === 'mvex' || type === 'edts') { walk(body, o + size); } o += size; } }; walk(0, buf.byteLength); return new Blob([buf], { type: blob.type || 'video/mp4' }); } catch { return blob; } } async function probeGeneratedVideoMetadata(blob: Blob): Promise<{ durationSec: number; width: number; height: number }> { return new Promise((resolve) => { const url = URL.createObjectURL(blob); const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; const done = (durationSec: number, width: number, height: number) => { URL.revokeObjectURL(url); resolve({ durationSec, width, height }); }; const timer = window.setTimeout(() => done(NaN, 0, 0), 8000); v.onloadedmetadata = () => { window.clearTimeout(timer); done(v.duration, v.videoWidth || 0, v.videoHeight || 0); }; v.onerror = () => { window.clearTimeout(timer); done(NaN, 0, 0); }; v.src = url; }); } function selectSupportedVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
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
 * Record an audible MP4/WebM video combining synced Canvas frames + Ayah recitation audio.
 * Optimized for low-end Android phones:
 * - Adaptive resolution/fps/bitrate (720×1280 @ 15fps @ 1.2Mbps on weak devices, 1080×1920 @ 24fps @ 2.2Mbps otherwise).
 * - Single cached static background layer (outer chrome + logo + card + border + footer) blitted per frame.
 * - Non-blocking scheduled frame loop with periodic yields to the browser event loop (never freezes UI).
 * - Zero frame array accumulation; MediaRecorder flushes chunks periodically (every 500ms).
 * - Instant cancel/abort cleanly stops ALL audio buffer nodes, releases offscreen canvas & tracks.
 */
export async function recordAyahVideo(params: {
  payload: AyahVideoRenderPayload;
  audioClip: PreparedAyahAudioClip;
  signal: AbortSignal;
  targetCanvas?: HTMLCanvasElement | null;
  performanceProfile?: VideoPerformanceProfile;
  onProgress: (pct: number, elapsedSec: number, durationSec: number) => void;
}): Promise<GeneratedAyahVideoResult> {
  const { payload, audioClip, signal, onProgress } = params;
  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const profile = params.performanceProfile || detectVideoPerformanceProfile();
  const { mimeType, extension } = selectSupportedVideoMimeType();

  // Render on an offscreen scaled canvas so UI preview canvas never blocks/reallocates heavily
  const recordCanvas = document.createElement('canvas');
  recordCanvas.width = profile.width;
  recordCanvas.height = profile.height;
  const recordCtx = recordCanvas.getContext('2d', { alpha: false });
  if (!recordCtx) {
    throw new Error('تعذر تهيئة سياق الرسم لتوليد الفيديو');
  }
  const scaleX = profile.width / VIDEO_WIDTH;
  const scaleY = profile.height / VIDEO_HEIGHT;

  // Build reusable cached static background layer once
  const staticLayer = document.createElement('canvas');
  staticLayer.width = VIDEO_WIDTH;
  staticLayer.height = VIDEO_HEIGHT;
  const staticCtx = staticLayer.getContext('2d', { alpha: false });
  const hasAnimatedVideoBg = Boolean(payload.customBackgroundVideo);
  const renderPayload: AyahVideoRenderPayload = {
    ...payload,
    transparentCardForVideoBg: false,
    disableHeavyShadows: !profile.enableHeavyShadows
  };
  if (staticCtx && !hasAnimatedVideoBg) {
    paintStaticCardChrome(
      staticCtx,
      renderPayload,
      resolveEffectivePalette(renderPayload),
      profile.enableHeavyShadows
    );
  }

  // Yield briefly after heavy static layer preparation so UI stays silky responsive
  await new Promise((r) => window.setTimeout(r, 0));
  if (signal.aborted) {
    staticLayer.width = 0;
    staticLayer.height = 0;
    recordCanvas.width = 0;
    recordCanvas.height = 0;
    throw new DOMException('Aborted', 'AbortError');
  }

  const drawScaledFrame = (elapsed: number, liveBars?: number[]) => {
    recordCtx.save();
    recordCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    drawAyahVideoFrame(
      recordCtx,
      renderPayload,
      elapsed,
      liveBars,
      staticCtx && !hasAnimatedVideoBg ? staticLayer : null
    );
    recordCtx.restore();
  };

  // Paint initial frame synchronously before capturing stream
  drawScaledFrame(0);

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const dest = audioCtx.createMediaStreamDestination();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;

  const bufferSources: AudioBufferSourceNode[] = [];
  let elementSource: MediaElementAudioSourceNode | null = null;

  if (audioClip.kind === 'buffer' && audioClip.audioBuffer) {
    analyser.connect(dest);
    const allBuffers = audioClip.audioBuffers?.length
      ? audioClip.audioBuffers
      : [audioClip.audioBuffer];
    for (const buf of allBuffers) {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(analyser);
      bufferSources.push(src);
    }
  } else if (audioClip.kind === 'element' && audioClip.audioElement) {
    audioClip.audioElement.currentTime = audioClip.sliceStartSec || 0;
    elementSource = audioCtx.createMediaElementSource(audioClip.audioElement);
    elementSource.connect(analyser);
    analyser.connect(dest);
  } else {
    staticLayer.width = 0;
    staticLayer.height = 0;
    recordCanvas.width = 0;
    recordCanvas.height = 0;
    void audioCtx.close().catch(() => {});
    throw new Error('بيانات الصوت غير صالحة للتسجيل');
  }

  const canvasStream = recordCanvas.captureStream(profile.fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: profile.videoBitsPerSecond,
    audioBitsPerSecond: profile.audioBitsPerSecond
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  let stepTimerId = 0;
  let watchdogId = 0;
  let finished = false;
  const durationSec = Math.max(0.6, audioClip.durationSec);
  const frameIntervalMs = Math.max(33, Math.round(1000 / profile.fps));
  const freqData = new Uint8Array(analyser.frequencyBinCount);

  const cleanupAll = () => {
    if (stepTimerId) window.clearTimeout(stepTimerId);
    if (watchdogId) window.clearInterval(watchdogId);
    for (const src of bufferSources) {
      try {
        src.stop();
      } catch {
        // ignore
      }
      try {
        src.disconnect();
      } catch {
        // ignore
      }
    }
    bufferSources.length = 0;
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
    // Immediately free offscreen canvas GPU/RAM allocations
    staticLayer.width = 0;
    staticLayer.height = 0;
    recordCanvas.width = 0;
    recordCanvas.height = 0;
  };

  return new Promise<GeneratedAyahVideoResult>((resolve, reject) => {
    const onAbort = () => {
      if (finished) return;
      finished = true;
      chunks.length = 0;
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
      chunks.length = 0;
      signal.removeEventListener('abort', onAbort);
      cleanupAll();
      reject(new Error('حدث خطأ أثناء تسجيل ملف الفيديو'));
    };

    recorder.onstop = async () => {
      signal.removeEventListener('abort', onAbort);
      const localChunks = chunks.slice();
      chunks.length = 0;
      cleanupAll();
      if (finished) return;
      finished = true;

      // Yield before MP4 container patching so UI updates 100% smoothly
      await new Promise((r) => window.setTimeout(r, 0));

      const rawBlob = new Blob(localChunks, { type: mimeType });
      localChunks.length = 0;
      const recordedSec = audioClip.durationSec + 0.2;
      const blob =
        extension === 'mp4' ? await patchMp4DurationMetadata(rawBlob, recordedSec) : rawBlob;
      const probed = await probeGeneratedVideoMetadata(blob);
      const verifiedDurationSec = probed.durationSec;
      if (
        Number.isFinite(verifiedDurationSec) &&
        verifiedDurationSec > 0 &&
        verifiedDurationSec < audioClip.durationSec - 1
      ) {
        reject(
          new Error(
            'مدة الفيديو الناتجة (' +
              verifiedDurationSec.toFixed(1) +
              ' ثانية) أقصر من مدة التلاوة الكاملة (' +
              audioClip.durationSec.toFixed(1) +
              ' ثانية)، فلم يُقبل الملف المقتطع. أعد التوليد.'
          )
        );
        return;
      }
      if (blob.size < 1024) {
        reject(new Error('تعذر إخراج ملف فيديو مكتمل، يُرجى إعادة المحاولة'));
        return;
      }
      const fileName = `tarjuman-surah-${payload.surahNumber}-ayah-${payload.ayahNumber}${
        payload.endAyahNumber && payload.endAyahNumber > payload.ayahNumber
          ? `-${payload.endAyahNumber}`
          : ''
      }.${extension}`;
      resolve({
        blob,
        mimeType,
        extension,
        fileName,
        durationSec,
        verifiedDurationSec,
        width: probed.width > 0 ? probed.width : profile.width,
        height: probed.height > 0 ? probed.height : profile.height,
        syncMethod: audioClip.syncMethod,
        syncDescriptionAr: audioClip.syncDescriptionAr,
        fontInfo: payload.fontInfo
      });
    };

    // Flush encoded chunks every 500ms to prevent RAM spike on weak phones
    recorder.start(500);
    const startWallTime = performance.now();

    if (bufferSources.length > 0) {
      let when = audioCtx.currentTime + 0.05;
      for (const src of bufferSources) {
        src.start(when);
        when += src.buffer?.duration ?? 0;
      }
    } else if (audioClip.kind === 'element' && audioClip.audioElement) {
      void audioClip.audioElement.play().catch(() => {});
    }

    let lastProgressReport = -1;
    let lastDrawWall = 0;

    // Non-blocking adaptive frame loop that yields explicitly via setTimeout
    const scheduleNext = (delayMs: number) => {
      if (finished || signal.aborted) return;
      stepTimerId = window.setTimeout(stepFrame, Math.max(8, delayMs));
    };

    const stepFrame = () => {
      if (finished || signal.aborted) return;
      const frameStart = performance.now();

      let elapsed = (frameStart - startWallTime) / 1000;
      if (audioClip.kind === 'element' && audioClip.audioElement) {
        const sliceStart = audioClip.sliceStartSec || 0;
        elapsed = audioClip.audioElement.currentTime - sliceStart;
      }

      const clampedElapsed = Math.min(durationSec, Math.max(0, elapsed));

      // Modulate waveform bars smoothly from real audio peaks & analyser when available
      let liveBars: number[] | undefined;
      if (audioClip.kind === 'element') {
        analyser.getByteFrequencyData(freqData);
        liveBars = renderPayload.waveformPeaks.map((base, idx) => {
          const bin = freqData[idx % freqData.length] || 0;
          const level = bin / 255;
          return Math.max(0.16, Math.min(1, base * 0.45 + level * 0.72));
        });
      }

      drawScaledFrame(clampedElapsed, liveBars);
      lastDrawWall = performance.now();

      const pct = Math.min(99, Math.round((clampedElapsed / durationSec) * 100));
      if (pct !== lastProgressReport) {
        lastProgressReport = pct;
        onProgress(pct, clampedElapsed, durationSec);
      }

      if (elapsed >= durationSec - 0.05) {
        drawScaledFrame(durationSec);
        onProgress(100, durationSec, durationSec);
        stepTimerId = window.setTimeout(() => {
          if (!finished && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
        return;
      }

      const drawCostMs = lastDrawWall - frameStart;
      // Ensure we always yield at least 8ms to keep touch/cancel button instant
      scheduleNext(Math.max(8, frameIntervalMs - drawCostMs));
    };

    scheduleNext(0);

    // Watchdog prevents stalling if tab loses focus or element audio pauses unexpectedly
    watchdogId = window.setInterval(() => {
      if (finished || signal.aborted) return;
      const wallElapsed = (performance.now() - startWallTime) / 1000;
      let elapsed = wallElapsed;
      if (audioClip.kind === 'element' && audioClip.audioElement) {
        const el = audioClip.audioElement;
        elapsed = el.currentTime - (audioClip.sliceStartSec ?? 0);
        if (elapsed < durationSec - 0.15 && (el.paused || el.ended)) {
          try {
            if ((el.ended && elapsed < durationSec - 1) || elapsed < -0.5) {
              el.currentTime = audioClip.sliceStartSec ?? 0;
            }
            void el.play();
          } catch {
            // ignore
          }
        }
        if (wallElapsed > durationSec + 180 && elapsed < durationSec - 1) {
          elapsed = durationSec + 1;
        }
      }
      if (elapsed >= durationSec - 0.05 && recorder.state !== 'inactive') {
        drawScaledFrame(durationSec);
        onProgress(100, durationSec, durationSec);
        recorder.stop();
      }
    }, 350);
  });
}
