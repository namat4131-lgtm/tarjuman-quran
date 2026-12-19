import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import {
  Volume2,
  Pause,
  Play,
  Copy,
  Share2,
  X,
  List,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Search,
  BookOpen,
  Check,
  Heart,
  Bookmark,
  BookmarkPlus,
  SkipBack,
  Pencil,
  Trash2,
  Plus,
  CornerDownLeft,
  Repeat,
  Loader2,
  RotateCcw
} from 'lucide-react';
import {
  IslamicOrnament,
  IslamicArch
} from '../components/IslamicIcons';
import { UnifiedMushafChrome } from '../components/UnifiedMushafChrome';
import {
  SURAHS_LIST,
  getSurahBannerCirclesMeta,
  getPageSurahBanners
} from '../data/quranData';
import { VirtualList } from '../components/VirtualList';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

const ALL_30_JUZS = Array.from({ length: 30 }, (_, i) => i + 1);
import {
  LINGUISTIC_OPTIONS,
  LinguisticOption,
  ClassicalTafsirType,
  fetchClassicalTafsir,
  fetchWordMeanings,
  getCachedTafsirSync,
  getCachedWordMeaningsSync,
  preloadPageTafsir,
  getAsbabAlNuzul,
  getAyahIrab,
  stripArabicTashkeel
} from '../data/quranLinguistics';
import {
  RECITERS_LIST,
  QIRAAT_TREE,
  getSurahAudioUrl,
  getReciterAyahOrSurahAudioUrl,
  isSurahAvailableForReciter,
  reciterSupportsAyahByAyah
} from '../data/recitersData';
import { Reciter, RiwayahItem, Theme } from '../types';
import { sanitizeQuranText, sanitizeIslamicText } from '../utils/arabicTextSanitizer';
import { AyahImageCardModal } from '../components/AyahImageCardModal';
import { QiraatTreeModal } from '../components/QiraatTreeModal';
import { AudioRecitersBottomSheet } from '../components/AudioRecitersBottomSheet';
import { SurahScholarlyModal } from '../components/SurahScholarlyModal';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import {
  preloadMushafFont,
  useMushafFontReady,
  MUSHAF_KFGQPC_FONT_STACK
} from '../utils/mushafFontLoader';
import {
  getCachedHafsPageSync,
  getHafsPage,
  getHafsAyahsByKeys,
  getHafsSurahAyahs,
  getHafsAyahExactPageNumber,
  HafsRenderedPage,
  searchHafsAyahs
} from '../utils/quranWsHafsLoader';
import {
  prefetchMp3QuranTimingReads,
  getCachedSurahAyahTimingsSync,
  getSurahAyahTimings,
  findAyahAtTime,
  findEstimatedAyahFraction,
  SurahAyahTiming
} from '../utils/mp3QuranTimings';
import {
  MUSHAF_THEMES,
  MushafThemeId,
  getMushafThemeCssVars,
  loadSavedMushafTheme,
  saveMushafTheme
} from '../data/mushafThemes';
import {
  MUSHAF_EDITIONS,
  MushafEditionId,
  RiwayahEditionId,
  isRiwayahEditionId,
  getLocalizedMushafEditionMeta,
  SHAMARLI_JUZ_START_PAGES,
  SHAMARLI_60_HIZBS,
  getMushafEdition,
  getShamarliSurahStartPage,
  getShamarliSurahNumberForPage,
  getShamarliJuzForPage,
  getShamarliHizbForPage,
  loadSavedMushafEdition,
  saveMushafEdition
} from '../data/mushafEditions';
import {
  loadRiwayahAssets,
  getCachedRiwayahBundleSync,
  extractRiwayahFullAyahText,
  getRiwayahSurahStartPage,
  formatRiwayahAyahReferenceText,
  stripTrailingAyahEndMark,
  RiwayahLoadedBundle
} from '../utils/riwayatLoader';
import {
  computeShamarliCropSegments,
  loadShamarliCoords,
  SHAMARLI_PAGE_HEIGHT,
  SHAMARLI_PAGE_WIDTH,
  ShamarliCoordsData
} from '../utils/shamarliAssets';
import { Language, OFFICIAL_APP_LOGO_URL, normalizeStoredLanguage } from '../utils/i18n';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';
import {
  APP_OFFICIAL_URL,
  appendOfficialBrandStamp,
  copyTextToClipboardSafe,
  shareTextWithBrandFallback
} from '../utils/copyHadithHelper';
import {
  loadSavedReciter,
  saveSelectedReciter,
  loadSavedRiwayah,
  saveRiwayahId,
  loadSavedReaderFontSize,
  saveReaderFontSize,
  loadSavedTafsirOption,
  saveTafsirTabId
} from '../utils/userPreferences';

export interface BookmarkRecord {
  id: 'red' | 'green' | 'blue' | string;
  colorType: 'red' | 'green' | 'blue';
  title: string;
  colorHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  page: number;
  ayahNumberInSurah: number;
  surahNumber: number;
  surahName: string;
  dateStr: string;
  isCustom?: boolean;
}

export interface FavoriteAyahRecord {
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  text: string;
  dateStr: string;
}

export interface AyahNoteRecord {
  id: string;
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  ayahText: string;
  noteText: string;
  updatedAt: string;
}

export interface PageAyah {
  number: number; // global ayah number 1-6236
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  /** Exact line-by-line Uthmani text map (lineNumber 1..15 -> Uthmani words on that line) */
  byLine?: Record<number, string>;
}

/**
 * Exact Per-Line, Per-Ayah Bounding Segment on the 15-Line Madinah Mushaf Page.
 * Ensures that:
 * - A 1-line Ayah highlights only its exact start-to-end span on that line.
 * - A 2-line or 3-line Ayah highlights each of its line segments without touching neighboring Ayahs.
 * - A short Ayah in the middle of a line highlights ONLY itself and never the rest of the line.
 */
export interface AyahLineSegment {
  key: string;
  verseKey: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  ayahNumberInSurah: number;
  lineNumber: number; // 1..15
  topPct: number;
  heightPct: number;
  rightPct: number;
  widthPct: number;
  textUthmani: string;
  ayah: PageAyah;
}

interface MushafViewProps {
  initialPage?: number;
  onBackToSurahList?: () => void;
  onBack?: () => void;
  onPageChange?: (page: number) => void;
  onPlaySurahAudio?: (
    surahNumber: number,
    surahName: string,
    reciterName: string,
    audioUrl: string
  ) => void;
  isControlsVisible?: boolean;
  onToggleControls?: (visible: boolean) => void;
  theme?: Theme;
}

// Helper to convert western digits to Arabic digits (e.g. 24 -> ٢٤)
export function toArabicDigits(num: number | string): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => arabicDigits[parseInt(d, 10)]);
}

/**
 * Canonical Mushaf Page Number Formatter (1 .. 604):
 * Guarantees sequential Western Arabic Numerals (1, 2, 3, 4, 5 ... 604) across all 604 pages,
 * converting any Eastern Arabic-Indic digits if ever present and preventing any ornate circle ligatures.
 */
export function toWesternPageNumber(
  page: number | string,
  minPage = 1,
  maxPage = 604
): string {
  const normalized = String(page)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validPage = !isNaN(parsed) ? Math.max(minPage, Math.min(maxPage, parsed)) : minPage;
  return String(validPage);
}

/**
 * Canonical Hizb Number Formatter (1 .. 60):
 * Guarantees clean English Numerals (1, 2, 3, 4 ... 60) across all pages.
 */
export function toEnglishHizbNumber(hizb: number | string): string {
  const normalized = String(hizb)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validHizb = !isNaN(parsed) ? Math.max(1, Math.min(60, parsed)) : 1;
  return String(validHizb);
}

export function getMadinahMushafPageImageUrl(page: number): string {
  return getMushafEdition('madinah').getImageUrl(page);
}

/**
 * Ornate Surah Circle Component (الدائرة الزخرفية لشريط السورة):
 * - Preserves the ornate double-ring golden circle in its exact position and size.
 * - First Circle (right): حرف (ف) ويرمز إلى «فضل السورة».
 * - Second Circle (left): حرف (س) ويرمز إلى «سبب نزول السورة».
 * - Uses an elegant Arabic font in a calm golden color matching the Mushaf.
 */
export const OrnateSurahInfoCircle: React.FC<{
  side: 'right' | 'left';
  revelationLabel?: 'MAKKIYYAH' | 'MADANIYYAH';
  ayatCount?: number;
  isDark: boolean;
  size?: 'sm' | 'md';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ side, isDark, size = 'sm', onClick }) => {
  const dimClass =
    size === 'md'
      ? 'w-[36px] h-[36px] sm:w-[40px] sm:h-[40px]'
      : 'w-[24px] h-[24px] sm:w-[27px] sm:h-[27px]';
  const letter = side === 'right' ? 'ف' : 'س';
  const titleText = side === 'right' ? 'فضل السورة (ف)' : 'سبب نزول السورة (س)';

  return (
    <button
      type="button"
      dir="rtl"
      data-no-dom-translate="true"
      data-no-page-tap="true"
      data-surah-ornate-circle={side}
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(e);
      }}
      title={titleText}
      aria-label={titleText}
      className={`relative inline-flex items-center justify-center shrink-0 select-none transition-transform active:scale-95 p-0 m-0 after:content-[''] after:absolute after:-inset-2 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${dimClass}`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className="absolute inset-0 w-full h-full block pointer-events-none"
        style={{ color: isDark ? '#c2a46d' : 'var(--mushaf-meta-border, #b3945b)' }}
      >
        <circle
          cx="24"
          cy="24"
          r="21.5"
          fill={isDark ? '#1c1813' : 'var(--mushaf-meta-bg, #f6efe0)'}
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <circle
          cx="24"
          cy="24"
          r="17.8"
          stroke={isDark ? '#c2a46d' : 'var(--mushaf-surah-black, #161411)'}
          strokeOpacity="0.4"
          strokeWidth="0.9"
          strokeDasharray="2 1.5"
        />
      </svg>
      <span
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
          lineHeight: 1,
          color: isDark ? '#e3c994' : 'var(--mushaf-meta-text, #3d311c)'
        }}
        className={`absolute inset-0 z-10 flex items-center justify-center text-center font-extrabold select-none pointer-events-none ${
          size === 'md'
            ? 'text-[15px] sm:text-[17px]'
            : 'text-[12.5px] sm:text-[14px]'
        }`}
      >
        {letter}
      </span>
    </button>
  );
};

export interface MushafPageCrop {
  leftPct: number;
  rightPct: number;
  topPct: number;
  bottomPct: number;
  keptWidthPct: number;
  keptHeightPct: number;
}

/**
 * Display-only reversible CSS crop config per Mushaf edition & page.
 * - Madinah (604): untouched zero-crop policy (100% original page preserved).
 * - Shamarli (522):
 *   - Opening illuminated carpet pages (p002, p003): kept 100% uncropped so no ornament is clipped.
 *   - Standard pages (p004..p522): removes outer cream margins & blue/yellow decorative frame
 *     while maintaining positive safe margin from all measured Quranic ink, surah headers,
 *     ayah markers, and diacritics (measured on 1240×1754 JPGs across start/middle/end pages).
 */
export function getMushafPageCrop(
  editionId: MushafEditionId,
  page: number
): MushafPageCrop {
  if (editionId === 'shamarli' && page >= 4) {
    return {
      leftPct: 12.9,
      rightPct: 11.7,
      topPct: 8.1,
      bottomPct: 9.1,
      keptWidthPct: 75.4,
      keptHeightPct: 82.8
    };
  }
  if (editionId === 'madinah') {
    return {
      leftPct: 0,
      rightPct: 0,
      topPct: 0.6,
      bottomPct: 1.4,
      keptWidthPct: 100,
      keptHeightPct: 98,
    };
  }
  return {
    leftPct: 0,
    rightPct: 0,
    topPct: 0,
    bottomPct: 0,
    keptWidthPct: 100,
    keptHeightPct: 100
  };
}

/**
 * Theme-Responsive Mushaf Page Number Badge (رقم الصفحة أسفل المصحف متناغم مع المظهر النشط):
 */
export const MushafPageNumberBadge: React.FC<{
  page: number;
  isDark: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ page, isDark, onClick }) => {
  const westernPageStr = toWesternPageNumber(page);
  return (
    <button
      type="button"
      data-testid="mushaf-page-oval"
      onClick={onClick}
      className="relative inline-flex items-center justify-center w-[72px] sm:w-[82px] h-[30px] sm:h-[32px] cursor-pointer group select-none shrink-0 transition-transform active:scale-95"
      title="اضغط للانتقال إلى صفحة"
      aria-label={`صفحة ${westernPageStr}`}
    >
      <svg
        className="w-full h-full transition-colors"
        style={{ color: isDark ? '#cfa95d' : 'var(--mushaf-frame-green, #1E5236)' }}
        viewBox="0 0 120 46"
        fill="none"
      >
        <path
          d="M14 23 C9.5 19.2 6 20.4 3.5 23 C6 25.6 9.5 26.8 14 23 Z"
          fill="var(--mushaf-frame-motif, #b28f46)"
          opacity="0.92"
        />
        <path
          d="M106 23 C110.5 19.2 114 20.4 116.5 23 C114 25.6 110.5 26.8 106 23 Z"
          fill="var(--mushaf-frame-motif, #b28f46)"
          opacity="0.92"
        />
        <ellipse
          cx="60"
          cy="23"
          rx="45"
          ry="18.2"
          fill={isDark ? '#1d1810' : 'var(--mushaf-bar-btn-bg, #fcf8ee)'}
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <ellipse
          cx="60"
          cy="23"
          rx="40.5"
          ry="14.4"
          fill="none"
          stroke="var(--mushaf-frame-motif, #b28f46)"
          strokeWidth="1"
          opacity="0.9"
        />
      </svg>
      <span
        dir="ltr"
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Amiri', 'Cairo', 'Tajawal', serif",
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
          color: isDark ? '#f6e6c0' : 'var(--mushaf-meta-text, #263628)'
        }}
        className="absolute inset-0 flex items-center justify-center text-center text-[14.5px] sm:text-[16px] font-extrabold leading-none tracking-normal"
      >
        {westernPageStr}
      </span>
    </button>
  );
};

/**
 * Ornate Small Bottom-Left Hizb Frame Badge (ح/رقم):
 * Displays the current Hizb inside a creamy/emerald/gold Islamic cartouche frame.
 */
export const OrnateHizbFrameBadge: React.FC<{
  hizbStr: string;
  isDark?: boolean;
  title?: string;
  ariaLabel?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ hizbStr, isDark = false, title, ariaLabel, onClick }) => {
  return (
    <button
      type="button"
      data-testid="mushaf-hizb-badge"
      onClick={onClick}
      className="relative inline-flex items-center justify-center min-w-[60px] sm:min-w-[68px] h-[30px] sm:h-[32px] cursor-pointer group select-none shrink-0 transition-transform active:scale-95"
      title={title}
      aria-label={ariaLabel}
    >
      <svg
        className="w-full h-full transition-colors"
        style={{ color: isDark ? '#cfa95d' : 'var(--mushaf-frame-green, #1E5236)' }}
        viewBox="0 0 108 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M14 5 H94 L103 14 V34 L94 43 H14 L5 34 V14 L14 5 Z"
          fill={isDark ? '#1d1810' : 'var(--mushaf-bar-btn-bg, #fcf8ee)'}
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <path
          d="M17 8.5 H91 L99 16.5 V31.5 L91 39.5 H17 L9 31.5 V16.5 L17 8.5 Z"
          fill="none"
          stroke="var(--mushaf-frame-motif, #b28f46)"
          strokeWidth="1.1"
          opacity="0.92"
        />
        <circle cx="9" cy="24" r="2" fill="var(--mushaf-frame-motif, #b28f46)" />
        <circle cx="99" cy="24" r="2" fill="var(--mushaf-frame-motif, #b28f46)" />
      </svg>
      <span
        dir="rtl"
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Amiri', 'Cairo', 'Tajawal', serif",
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
          color: isDark ? '#f6e6c0' : 'var(--mushaf-meta-text, #263628)'
        }}
        className="absolute inset-0 flex items-center justify-center text-center text-[13.5px] sm:text-[15px] font-extrabold leading-none whitespace-nowrap px-2"
      >
        {`ح/${hizbStr}`}
      </span>
    </button>
  );
};

// Arabic Juz verbal names (الجزء الأول ... الجزء الثلاثون) matching the Madinah Mushaf header
export const ARABIC_JUZ_NAMES: string[] = [
  'الجزء الأول',
  'الجزء الثاني',
  'الجزء الثالث',
  'الجزء الرابع',
  'الجزء الخامس',
  'الجزء السادس',
  'الجزء السابع',
  'الجزء الثامن',
  'الجزء التاسع',
  'الجزء العاشر',
  'الجزء الحادي عشر',
  'الجزء الثاني عشر',
  'الجزء الثالث عشر',
  'الجزء الرابع عشر',
  'الجزء الخامس عشر',
  'الجزء السادس عشر',
  'الجزء السابع عشر',
  'الجزء الثامن عشر',
  'الجزء التاسع عشر',
  'الجزء العشرون',
  'الجزء الحادي والعشرون',
  'الجزء الثاني والعشرون',
  'الجزء الثالث والعشرون',
  'الجزء الرابع والعشرون',
  'الجزء الخامس والعشرون',
  'الجزء السادس والعشرون',
  'الجزء السابع والعشرون',
  'الجزء الثامن والعشرون',
  'الجزء التاسع والعشرون',
  'الجزء الثلاثون'
];

// Canonical 60 Hizbs of the Madinah Mushaf (exact Surah, Ayah, Page, and Juz for each Hizb 1..60)
const MUSHAF_60_HIZBS: Array<{
  hizb: number;
  page: number;
  surah: number;
  ayah: number;
  juz: number;
}> = [
  { hizb: 1, page: 1, surah: 1, ayah: 1, juz: 1 },
  { hizb: 2, page: 11, surah: 2, ayah: 75, juz: 1 },
  { hizb: 3, page: 22, surah: 2, ayah: 142, juz: 2 },
  { hizb: 4, page: 32, surah: 2, ayah: 203, juz: 2 },
  { hizb: 5, page: 42, surah: 2, ayah: 253, juz: 3 },
  { hizb: 6, page: 51, surah: 3, ayah: 15, juz: 3 },
  { hizb: 7, page: 62, surah: 3, ayah: 93, juz: 4 },
  { hizb: 8, page: 72, surah: 3, ayah: 171, juz: 4 },
  { hizb: 9, page: 82, surah: 4, ayah: 24, juz: 5 },
  { hizb: 10, page: 92, surah: 4, ayah: 88, juz: 5 },
  { hizb: 11, page: 102, surah: 4, ayah: 148, juz: 6 },
  { hizb: 12, page: 112, surah: 5, ayah: 27, juz: 6 },
  { hizb: 13, page: 121, surah: 5, ayah: 82, juz: 7 },
  { hizb: 14, page: 132, surah: 6, ayah: 36, juz: 7 },
  { hizb: 15, page: 142, surah: 6, ayah: 111, juz: 8 },
  { hizb: 16, page: 151, surah: 7, ayah: 1, juz: 8 },
  { hizb: 17, page: 162, surah: 7, ayah: 88, juz: 9 },
  { hizb: 18, page: 173, surah: 7, ayah: 171, juz: 9 },
  { hizb: 19, page: 182, surah: 8, ayah: 41, juz: 10 },
  { hizb: 20, page: 192, surah: 9, ayah: 34, juz: 10 },
  { hizb: 21, page: 201, surah: 9, ayah: 93, juz: 11 },
  { hizb: 22, page: 212, surah: 10, ayah: 26, juz: 11 },
  { hizb: 23, page: 222, surah: 11, ayah: 6, juz: 12 },
  { hizb: 24, page: 231, surah: 11, ayah: 84, juz: 12 },
  { hizb: 25, page: 242, surah: 12, ayah: 53, juz: 13 },
  { hizb: 26, page: 252, surah: 13, ayah: 19, juz: 13 },
  { hizb: 27, page: 262, surah: 15, ayah: 1, juz: 14 },
  { hizb: 28, page: 272, surah: 16, ayah: 51, juz: 14 },
  { hizb: 29, page: 282, surah: 17, ayah: 1, juz: 15 },
  { hizb: 30, page: 292, surah: 17, ayah: 99, juz: 15 },
  { hizb: 31, page: 302, surah: 18, ayah: 75, juz: 16 },
  { hizb: 32, page: 312, surah: 20, ayah: 1, juz: 16 },
  { hizb: 33, page: 322, surah: 21, ayah: 1, juz: 17 },
  { hizb: 34, page: 332, surah: 22, ayah: 1, juz: 17 },
  { hizb: 35, page: 342, surah: 23, ayah: 1, juz: 18 },
  { hizb: 36, page: 352, surah: 24, ayah: 21, juz: 18 },
  { hizb: 37, page: 362, surah: 25, ayah: 21, juz: 19 },
  { hizb: 38, page: 371, surah: 26, ayah: 111, juz: 19 },
  { hizb: 39, page: 382, surah: 27, ayah: 56, juz: 20 },
  { hizb: 40, page: 392, surah: 28, ayah: 51, juz: 20 },
  { hizb: 41, page: 402, surah: 29, ayah: 46, juz: 21 },
  { hizb: 42, page: 413, surah: 31, ayah: 22, juz: 21 },
  { hizb: 43, page: 422, surah: 33, ayah: 31, juz: 22 },
  { hizb: 44, page: 431, surah: 34, ayah: 24, juz: 22 },
  { hizb: 45, page: 442, surah: 36, ayah: 28, juz: 23 },
  { hizb: 46, page: 451, surah: 37, ayah: 145, juz: 23 },
  { hizb: 47, page: 462, surah: 39, ayah: 32, juz: 24 },
  { hizb: 48, page: 472, surah: 40, ayah: 41, juz: 24 },
  { hizb: 49, page: 482, surah: 41, ayah: 47, juz: 25 },
  { hizb: 50, page: 491, surah: 43, ayah: 24, juz: 25 },
  { hizb: 51, page: 502, surah: 46, ayah: 1, juz: 26 },
  { hizb: 52, page: 513, surah: 48, ayah: 18, juz: 26 },
  { hizb: 53, page: 522, surah: 51, ayah: 31, juz: 27 },
  { hizb: 54, page: 531, surah: 55, ayah: 1, juz: 27 },
  { hizb: 55, page: 542, surah: 58, ayah: 1, juz: 28 },
  { hizb: 56, page: 553, surah: 62, ayah: 1, juz: 28 },
  { hizb: 57, page: 562, surah: 67, ayah: 1, juz: 29 },
  { hizb: 58, page: 572, surah: 72, ayah: 1, juz: 29 },
  { hizb: 59, page: 582, surah: 78, ayah: 1, juz: 30 },
  { hizb: 60, page: 591, surah: 87, ayah: 1, juz: 30 }
];

function getArabicDate(): string {
  try {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    return `${toArabicDigits(y)}/${toArabicDigits(m)}/${toArabicDigits(d)}`;
  } catch {
    return '٢٠٢٦/٩/٦';
  }
}

const DEFAULT_COLORED_BOOKMARKS: Record<'red' | 'green' | 'blue', BookmarkRecord> = {
  red: {
    id: 'red',
    colorType: 'red',
    title: 'الفاصل الأحمر',
    colorHex: '#d92d20',
    bgClass: 'bg-rose-500/20 text-rose-300 border-rose-500',
    borderClass: 'border-rose-500',
    textClass: 'text-rose-600',
    page: 100,
    ayahNumberInSurah: 135,
    surahNumber: 4,
    surahName: 'النساء',
    dateStr: '٢٠٢٦/٩/٦'
  },
  green: {
    id: 'green',
    colorType: 'green',
    title: 'الفاصل الأخضر',
    colorHex: '#1b8a4e',
    bgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500',
    borderClass: 'border-emerald-500',
    textClass: 'text-emerald-600',
    page: 504,
    ayahNumberInSurah: 15,
    surahNumber: 46,
    surahName: 'الأحقاف',
    dateStr: '٢٠٢٦/٩/٦'
  },
  blue: {
    id: 'blue',
    colorType: 'blue',
    title: 'الفاصل الأزرق',
    colorHex: '#2563eb',
    bgClass: 'bg-blue-500/20 text-blue-300 border-blue-500',
    borderClass: 'border-blue-500',
    textClass: 'text-blue-600',
    page: 293,
    ayahNumberInSurah: 1,
    surahNumber: 18,
    surahName: 'الكهف',
    dateStr: '٢٠٢٦/٩/٦'
  }
};

// ============================================================================
// KFGQPC HAFS TEXT DISPLAY HELPERS (@quran.ws/text v0.1.0 — ZERO TANZIL)
// ============================================================================

/**
 * Verbatim display helper for KFGQPC Hafs tokens from @quran.ws/text:
 * - Never alters Quranic letters, diacritics, waqf, sakt, or sajdah marks.
 * - Does NOT split words across DOM spans (preserves 100% native OpenType/HarfBuzz shaping).
 * - Strips only any stray star/division mark (U+06DE) or ornate brackets if ever present.
 */
function renderMushafDisplayText(text: string): string {
  if (!text) return '';
  return text.replace(/[\u06DE\uFD3E\uFD3F﴿﴾۞]/g, '');
}

/**
 * Theme-Harmonized Numbered Ayah End Medallion (علامة نهاية الآية المرقّمة):
 * - Crisp classical 8-point rosette with clear Eastern Arabic numerals (١، ٢، ...، ٢٨٦).
 * - Generous side margins prevent any overlap with adjacent Quranic letters or diacritics.
 */
export const UthmaniAyahMedallion: React.FC<{
  ayahNumber: number | string;
  className?: string;
  isDark?: boolean;
  fluid?: boolean;
}> = ({ ayahNumber, className, isDark = false, fluid = false }) => {
  const label =
    typeof ayahNumber === 'number' ? toArabicDigits(ayahNumber) : String(ayahNumber).trim();
  const digitCount = label.length;

  const numeralSizeStyle = fluid
    ? {
        fontSize: digitCount >= 3 ? '0.39em' : digitCount === 2 ? '0.47em' : '0.55em',
        lineHeight: 1
      }
    : undefined;

  return (
    <span
      data-ayah-end={label}
      className={`inline-flex items-center justify-center relative select-none shrink-0 ${
        fluid ? '' : className || 'w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]'
      }`}
      style={
        fluid
          ? {
              width: '1.08em',
              height: '1.08em',
              marginRight: '0.14em',
              marginLeft: '0.04em',
              verticalAlign: '-0.16em'
            }
          : { verticalAlign: 'middle', marginLeft: '4px', marginRight: '4px' }
      }
      aria-label={`آية ${label}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" fill="none">
        <path
          d="M18 2 L22.5 5.4 L28 5.4 L30.6 10.6 L34 15.2 L32.6 20.6 L34 26 L29.4 29.4 L26 34 L20.6 32.6 L15.4 32.6 L10 34 L6.6 29.4 L2 26 L3.4 20.6 L2 15.2 L5.4 10.6 L8 5.4 L13.5 5.4 Z"
          fill={isDark ? '#332714' : 'var(--mushaf-ayah-fill, #f2e1b5)'}
          stroke={isDark ? '#dfba63' : 'var(--mushaf-ayah-ring, #a57e2e)'}
          strokeWidth="1.5"
        />
        <circle
          cx="18"
          cy="18"
          r="11.2"
          fill={isDark ? '#1a150c' : 'var(--mushaf-ayah-inner, #fdf9ee)'}
          stroke={isDark ? '#cba24d' : 'var(--mushaf-ayah-ring, #a57e2e)'}
          strokeOpacity={isDark ? '0.85' : '0.58'}
          strokeWidth="1"
        />
      </svg>
      <span
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Amiri', 'Cairo', serif",
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
          color: isDark ? '#fff2cc' : 'var(--mushaf-ayah-num, #1c1509)',
          ...numeralSizeStyle
        }}
        className={`absolute inset-0 flex items-center justify-center font-bold leading-none pt-[0.04em] ${
          fluid
            ? ''
            : digitCount >= 3
            ? 'text-[9.5px] sm:text-[10.5px]'
            : digitCount === 2
            ? 'text-[11px] sm:text-[12px]'
            : 'text-[12.5px] sm:text-[13.5px]'
        }`}
      >
        {label}
      </span>
    </span>
  );
};

/**
 * Original «روح وريحان» / Tarjuman Ornate Floral Surah Header Band:
 * - Restores the authentic pill-framed floral rose & olive-leaf surah band design
 *   harmonized with each of the 3 independent Mushaf themes (أبيض، فستقي فاتح، كريمي فاتح).
 * - Displays centered «سُورَةُ ...» in unmodified KFGQPC HAFS Uthmanic Script.
 */
export const SurahFloralHeaderBand: React.FC<{
  surahNumber: number;
  surahName: string;
  isDark: boolean;
  compactLevel?: 0 | 1 | 2;
  verbatimTitle?: string;
  fontFamilyOverride?: string;
  ayahCountOverride?: number;
  showScholarlyCircles?: boolean;
  onOpenVirtue: () => void;
  onOpenReason: () => void;
}> = ({
  surahNumber,
  surahName,
  compactLevel = 0,
  verbatimTitle,
  fontFamilyOverride,
  ayahCountOverride,
  showScholarlyCircles = false,
  onOpenVirtue,
  onOpenReason
}) => {
  const surahMeta = SURAHS_LIST.find((s) => s.number === surahNumber);
  const revelationArabic = surahMeta?.revelationType === 'Medinan' ? 'مدنية' : 'مكية';
  const ayatCount =
    typeof ayahCountOverride === 'number' ? ayahCountOverride : surahMeta?.numberOfAyahs;

  const bandHeightClass =
    compactLevel === 2
      ? 'h-[28px] sm:h-[32px]'
      : compactLevel === 1
      ? 'h-[32px] sm:h-[36px]'
      : 'h-[36px] sm:h-[40px]';

  const titleSizeClass =
    compactLevel === 2
      ? 'text-[15.5px] sm:text-[17.5px]'
      : compactLevel === 1
      ? 'text-[17.5px] sm:text-[19.5px]'
      : 'text-[19px] sm:text-[22px]';

  const metaSizeClass =
    compactLevel === 2 ? 'text-[9.5px] sm:text-[10.5px]' : 'text-[10.5px] sm:text-[11.5px]';

  const FloralRoseWing: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 36"
      preserveAspectRatio="xMidYMid meet"
      className={`h-full w-[28px] sm:w-[78px] shrink-0 pointer-events-none ${flip ? 'scale-x-[-1]' : ''}`}
      fill="none"
    >
      <path
        d="M4 18 C22 6, 46 6, 62 18 C46 30, 22 30, 4 18 Z"
        fill="var(--mushaf-surah-cartouche, #FCF8EE)"
        fillOpacity="0.55"
        stroke="var(--mushaf-surah-border, #A47E35)"
        strokeWidth="0.95"
        strokeOpacity="0.65"
      />
      <path
        d="M62 18 C75 11, 90 11, 104 18 C90 25, 75 25, 62 18 Z"
        fill="var(--mushaf-surah-bg-mid, #E9DAB6)"
        fillOpacity="0.7"
        stroke="var(--mushaf-surah-border, #A47E35)"
        strokeWidth="0.85"
        strokeOpacity="0.55"
      />
      <ellipse cx="24" cy="11.5" rx="7.5" ry="2.7" transform="rotate(-18 24 11.5)" fill="var(--mushaf-floral-leaf, #6A8E59)" fillOpacity="0.88" />
      <ellipse cx="24" cy="24.5" rx="7.5" ry="2.7" transform="rotate(18 24 24.5)" fill="var(--mushaf-floral-leaf, #6A8E59)" fillOpacity="0.88" />
      <ellipse cx="46" cy="11.5" rx="6.8" ry="2.4" transform="rotate(18 46 11.5)" fill="var(--mushaf-floral-leaf-dark, #476A39)" fillOpacity="0.8" />
      <ellipse cx="46" cy="24.5" rx="6.8" ry="2.4" transform="rotate(-18 46 24.5)" fill="var(--mushaf-floral-leaf-dark, #476A39)" fillOpacity="0.8" />
      <circle cx="35" cy="18" r="5.2" fill="var(--mushaf-floral-rose, #C66A65)" fillOpacity="0.92" />
      <circle cx="35" cy="18" r="2.2" fill="var(--mushaf-floral-rose-core, #E6B754)" />
      <circle cx="13" cy="18" r="2.1" fill="var(--mushaf-floral-rose, #C66A65)" fillOpacity="0.75" />
      <circle cx="80" cy="18" r="2.6" fill="var(--mushaf-floral-rose, #C66A65)" fillOpacity="0.82" />
      <circle cx="80" cy="18" r="1.1" fill="var(--mushaf-floral-rose-core, #E6B754)" />
      <circle cx="94" cy="18" r="1.4" fill="var(--mushaf-surah-accent, #9A7228)" fillOpacity="0.75" />
    </svg>
  );

  return (
    <div
      data-surah-banner={surahNumber}
      data-no-page-tap="true"
      dir="rtl"
      className={`relative mx-auto w-full select-none flex items-center justify-between overflow-hidden rounded-[12px] border-[1.4px] px-1.5 sm:px-2.5 transition-colors ${bandHeightClass}`}
      style={{
        background:
          'linear-gradient(180deg, var(--mushaf-surah-bg, #F2E7CC) 0%, var(--mushaf-surah-bg-mid, #E9DAB6) 100%)',
        borderColor: 'var(--mushaf-surah-border, #A47E35)',
        boxShadow: 'inset 0 0 0 2px var(--mushaf-surah-cartouche, #FCF8EE)'
      }}
    >
      {/* Right Wing: مكية/مدنية + Floral Rose Wing */}
      <div className="relative z-10 flex items-center gap-1 sm:gap-1.5 shrink-0 h-full">
        {showScholarlyCircles ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenVirtue();
            }}
            title={`فضل سورة ${surahName}`}
            className={`inline-flex items-center gap-1 cursor-pointer group font-bold ${metaSizeClass}`}
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
              color: 'var(--mushaf-meta-text, #3A2C16)'
            }}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full border font-extrabold leading-none transition-transform group-hover:scale-105 ${
                compactLevel === 2 ? 'w-[17px] h-[17px] text-[9.5px]' : 'w-[19px] h-[19px] text-[10.5px]'
              }`}
              style={{
                backgroundColor: 'var(--mushaf-surah-cartouche, #FCF8EE)',
                borderColor: 'var(--mushaf-surah-border, #A47E35)',
                color: 'var(--mushaf-meta-text, #3A2C16)'
              }}
            >
              ف
            </span>
            <span className="leading-none whitespace-nowrap">{revelationArabic}</span>
          </button>
        ) : (
          <span
            className={`inline-flex items-center font-bold leading-none whitespace-nowrap ${metaSizeClass}`}
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
              color: 'var(--mushaf-meta-text, #3A2C16)'
            }}
          >
            {revelationArabic}
          </span>
        )}
        <FloralRoseWing />
      </div>

      {/* Center Classical Cartouche */}
      <div
        className="relative z-10 flex items-center justify-center px-2 sm:px-5 h-[78%] rounded-full border-[1.35px] shrink min-w-0"
        style={{
          backgroundColor: 'var(--mushaf-surah-cartouche, #FCF8EE)',
          borderColor: 'var(--mushaf-surah-border, #A47E35)'
        }}
      >
        <span
          data-riwayah-font={fontFamilyOverride ? 'true' : undefined}
          className={`text-center font-mushaf-uthmani font-bold tracking-normal leading-none whitespace-nowrap ${titleSizeClass}`}
          style={{
            fontFamily: fontFamilyOverride || MUSHAF_KFGQPC_FONT_STACK,
            color: 'var(--mushaf-surah-text, #15110B)'
          }}
        >
          {verbatimTitle || `سُورَةُ ${surahName}`}
        </span>
      </div>

      {/* Left Wing: Floral Rose Wing + آياتها */}
      <div className="relative z-10 flex items-center gap-1 sm:gap-1.5 shrink-0 h-full">
        <FloralRoseWing flip />
        {showScholarlyCircles ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenReason();
            }}
            title={`سبب نزول سورة ${surahName}`}
            className={`inline-flex items-center gap-1 cursor-pointer group font-bold ${metaSizeClass}`}
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
              color: 'var(--mushaf-meta-text, #3A2C16)'
            }}
          >
            {typeof ayatCount === 'number' && (
              <span
                className="leading-none whitespace-nowrap"
                style={{
                  fontFamily: "'Amiri', 'Cairo', serif",
                  fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
                }}
              >
                آياتها {toArabicDigits(ayatCount)}
              </span>
            )}
            <span
              className={`inline-flex items-center justify-center rounded-full border font-extrabold leading-none transition-transform group-hover:scale-105 ${
                compactLevel === 2 ? 'w-[17px] h-[17px] text-[9.5px]' : 'w-[19px] h-[19px] text-[10.5px]'
              }`}
              style={{
                backgroundColor: 'var(--mushaf-surah-cartouche, #FCF8EE)',
                borderColor: 'var(--mushaf-surah-border, #A47E35)',
                color: 'var(--mushaf-meta-text, #3A2C16)'
              }}
            >
              س
            </span>
          </button>
        ) : (
          typeof ayatCount === 'number' && (
            <span
              className={`font-bold leading-none whitespace-nowrap ${metaSizeClass}`}
              style={{
                fontFamily: "'Amiri', 'Cairo', serif",
                fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
                color: 'var(--mushaf-meta-text, #3A2C16)'
              }}
            >
              آياتها {toArabicDigits(ayatCount)}
            </span>
          )
        )}
      </div>
    </div>
  );
};

/**
 * Replaces trailing Arabic-Indic verse numbers inside a standalone text segment
 * with clean numbered ayah medallions.
 */
function renderTextWithOrnateMedallions(text: string): React.ReactNode {
  const tokens = text.trim().split(/\s+/);
  return tokens.map((tok, i) => {
    const isLast = i === tokens.length - 1;
    if (/^[٠-٩0-9]+$/.test(tok)) {
      return (
        <React.Fragment key={i}>
          <UthmaniAyahMedallion
            ayahNumber={tok}
            className="w-[22px] h-[22px] sm:w-[24px] sm:h-[24px]"
          />
          {!isLast ? ' ' : ''}
        </React.Fragment>
      );
    }
    if (tok === '۞' || tok === '\u06DE') {
      return null;
    }
    return (
      <React.Fragment key={i}>
        {renderMushafDisplayText(tok)}
        {!isLast ? ' ' : ''}
      </React.Fragment>
    );
  });
}

function getCachedMushafPageSync(page: number): PageAyah[] | null {
  const cached = getCachedHafsPageSync(page);
  return cached ? cached.ayahs : null;
}

function getImmediateMushafPageSync(page: number): PageAyah[] {
  return getCachedMushafPageSync(page) || [];
}

async function fetchAndCacheMushafPage(page: number): Promise<HafsRenderedPage | null> {
  try {
    return await getHafsPage(page);
  } catch {
    return null;
  }
}


// Shared offscreen Canvas for exact typographical width measurement of Uthmani words on each line
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;
function measureUthmaniSegmentWeight(text: string): number {
  if (!text) return 1;
  if (typeof document !== 'undefined') {
    if (!sharedMeasureCtx) {
      const c = document.createElement('canvas');
      sharedMeasureCtx = c.getContext('2d');
    }
    if (sharedMeasureCtx) {
      sharedMeasureCtx.font = '32px "UthmanicHafs", "Amiri Quran", "Amiri", serif';
      const w = sharedMeasureCtx.measureText(text).width;
      if (w > 0) return w;
    }
  }
  // Fallback proportional letter count (stripping zero-width harakat)
  const baseChars = text.replace(
    /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
    ''
  );
  return Math.max(2, baseChars.length);
}

/**
 * Compute Per-Line, Per-Ayah Bounding Segments (AyahLineSegment[]) for any Madinah Mushaf Page.
 */
export function computePageLineSegments(
  page: number,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!ayahs || ayahs.length === 0) return [];

  const LINE_RIGHT_MARGIN_PCT = page <= 2 ? 6.0 : 3.2;
  const LINE_ACTIVE_WIDTH_PCT = page <= 2 ? 88.0 : 92.2;
  const getLineTopPct = (lineNum: number) => 1.35 + (lineNum - 1) * 6.585;
  const LINE_HEIGHT_PCT = 6.45;

  // Check if ayahs have exact `byLine` line layout metadata
  const hasExactLineData = ayahs.some(
    (a) => a.byLine && Object.keys(a.byLine).length > 0
  );

  // Map: lineNumber (1..15) -> ordered array of { ayah, textUthmani }
  const linesMap = new Map<
    number,
    Array<{
      ayah: PageAyah;
      verseKey: string;
      textUthmani: string;
      weight: number;
    }>
  >();

  if (hasExactLineData) {
    for (const ayah of ayahs) {
      const verseKey = `${ayah.surah.number}:${ayah.numberInSurah}`;
      const byLine = ayah.byLine || {};
      for (const [lineStr, textSegment] of Object.entries(byLine)) {
        const ln = Number(lineStr);
        if (!ln || ln < 1 || ln > 15) continue;
        if (!linesMap.has(ln)) linesMap.set(ln, []);
        linesMap.get(ln)!.push({
          ayah,
          verseKey,
          textUthmani: textSegment,
          weight: measureUthmaniSegmentWeight(textSegment)
        });
      }
    }
  } else {
    // Fallback proportional distribution across the 15 lines if `byLine` not yet loaded
    const allWordRuns: Array<{ ayah: PageAyah; word: string }> = [];
    for (const ayah of ayahs) {
      const words = ayah.text.trim().split(/\s+/).filter(Boolean);
      for (const w of words) {
        allWordRuns.push({ ayah, word: w });
      }
      allWordRuns.push({
        ayah,
        word: toArabicDigits(ayah.numberInSurah)
      });
    }
    const totalWords = Math.max(1, allWordRuns.length);
    const totalLines = page <= 2 ? 7 : 15;
    const startLine = page === 1 ? 2 : page === 2 ? 3 : 1;

    for (let i = 0; i < allWordRuns.length; i++) {
      const item = allWordRuns[i];
      const relLine = Math.min(
        totalLines - 1,
        Math.floor((i / totalWords) * totalLines)
      );
      const ln = startLine + relLine;
      const verseKey = `${item.ayah.surah.number}:${item.ayah.numberInSurah}`;
      if (!linesMap.has(ln)) linesMap.set(ln, []);
      const arr = linesMap.get(ln)!;
      if (arr.length > 0 && arr[arr.length - 1].verseKey === verseKey) {
        arr[arr.length - 1].textUthmani += ` ${item.word}`;
        arr[arr.length - 1].weight = measureUthmaniSegmentWeight(
          arr[arr.length - 1].textUthmani
        );
      } else {
        arr.push({
          ayah: item.ayah,
          verseKey,
          textUthmani: item.word,
          weight: measureUthmaniSegmentWeight(item.word)
        });
      }
    }
  }

  const segments: AyahLineSegment[] = [];

  for (const [lineNumber, runs] of Array.from(linesMap.entries()).sort(
    (a, b) => a[0] - b[0]
  )) {
    const totalLineWeight = runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = LINE_RIGHT_MARGIN_PCT;

    runs.forEach((run, idx) => {
      const widthPct = (run.weight / totalLineWeight) * LINE_ACTIVE_WIDTH_PCT;
      segments.push({
        key: `${run.verseKey}-L${lineNumber}-${idx}`,
        verseKey: run.verseKey,
        surahNumber: run.ayah.surah.number,
        ayahNumberInSurah: run.ayah.numberInSurah,
        lineNumber,
        topPct: getLineTopPct(lineNumber),
        heightPct: LINE_HEIGHT_PCT,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: run.textUthmani,
        ayah: run.ayah
      });
      cursorRightPct += widthPct;
    });
  }

  return segments;
}

export interface MadinahPngLineRun {
  verseKey: string;
  surahNumber: number;
  ayahNumberInSurah: number;
  weight: number;
  charCount: number;
}

export interface MadinahPngLineRow {
  lineNumber: number;
  runs: MadinahPngLineRun[];
  totalCharCount: number;
}

export interface MadinahPngPageLayout {
  page: number;
  verseKeys: string[];
  lines: MadinahPngLineRow[];
}

const madinahPngLayoutCache = new Map<number, MadinahPngPageLayout>();
const madinahPngLayoutInflight = new Map<number, Promise<MadinahPngPageLayout | null>>();

/**
 * Runtime-only 1405 AH Madinah Mushaf line-break geometry loader for `files.quran.app` PNGs.
 * NOTE: Extracts ONLY verse_key, line_number (1..15), and stripped word width weights for tap boxes;
 * NEVER stores or renders remote Quran text — all Quran text comes strictly verbatim from @quran.ws/text.
 */
async function fetchMadinahPngPageLayout(page: number): Promise<MadinahPngPageLayout | null> {
  const safePage = Math.max(1, Math.min(604, Math.floor(page) || 1));
  const cached = madinahPngLayoutCache.get(safePage);
  if (cached) return cached;
  const inflight = madinahPngLayoutInflight.get(safePage);
  if (inflight) return inflight;

  const promise = (async (): Promise<MadinahPngPageLayout | null> => {
    try {
      const resp = await fetch(
        `https://api.quran.com/api/v4/verses/by_page/${safePage}?words=true&per_page=50&word_fields=text_uthmani,line_number,char_type_name&fields=verse_key`,
        { cache: 'force-cache' }
      );
      if (!resp.ok) return null;
      const json = (await resp.json()) as {
        verses?: Array<{
          verse_key?: string;
          words?: Array<{
            line_number?: number;
            char_type_name?: string;
            text_uthmani?: string;
            text?: string;
          }>;
        }>;
      };
      if (!json?.verses || json.verses.length === 0) return null;

      const verseKeys: string[] = [];
      const lineMap = new Map<number, MadinahPngLineRun[]>();

      for (const verse of json.verses) {
        const vk = String(verse.verse_key || '').trim();
        if (!vk) continue;
        const [sStr, aStr] = vk.split(':');
        const surahNumber = Number(sStr);
        const ayahNumberInSurah = Number(aStr);
        if (!surahNumber || !ayahNumberInSurah) continue;
        verseKeys.push(vk);

        for (const w of verse.words || []) {
          const ln = Number(w.line_number);
          if (!ln || ln < 1 || ln > 15) continue;
          const isEnd = w.char_type_name === 'end';
          const raw = String(w.text_uthmani || w.text || '');
          const baseLen = isEnd
            ? 0
            : raw.replace(
                /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
                ''
              ).length;
          const weight = (isEnd ? 2.6 : Math.max(1.6, baseLen)) + 1.0;
          const charCount = (isEnd ? 2 : Math.max(1, baseLen)) + 1;

          if (!lineMap.has(ln)) lineMap.set(ln, []);
          const runs = lineMap.get(ln)!;
          const last = runs[runs.length - 1];
          if (last && last.verseKey === vk) {
            last.weight += weight;
            last.charCount += charCount;
          } else {
            runs.push({
              verseKey: vk,
              surahNumber,
              ayahNumberInSurah,
              weight,
              charCount
            });
          }
        }
      }

      const lines: MadinahPngLineRow[] = Array.from(lineMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([lineNumber, runs]) => ({
          lineNumber,
          runs,
          totalCharCount: runs.reduce((acc, r) => acc + r.charCount, 0)
        }));

      const built: MadinahPngPageLayout = { page: safePage, verseKeys, lines };
      madinahPngLayoutCache.set(safePage, built);
      return built;
    } catch {
      return null;
    } finally {
      madinahPngLayoutInflight.delete(safePage);
    }
  })();

  madinahPngLayoutInflight.set(safePage, promise);
  return promise;
}

/**
 * Computes exact per-line, per-ayah bounding boxes directly matching the 1405 AH
 * `files.quran.app/hafs/madani/width_1024/pageNNN.png` 15-line grid, while pulling all
 * Ayah objects verbatim from `@quran.ws/text` (`public/data/hafs.json`).
 */
export function computePngSegmentsFromMadinahLayout(
  page: number,
  layout: MadinahPngPageLayout | null,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!layout || layout.page !== page || !ayahs || ayahs.length === 0) return [];

  const ayahByKey = new Map<string, PageAyah>();
  for (const a of ayahs) {
    ayahByKey.set(`${a.surah.number}:${a.numberInSurah}`, a);
  }

  const populatedLines = new Set(layout.lines.map((l) => l.lineNumber));
  const segments: AyahLineSegment[] = [];

  for (const row of layout.lines) {
    if (row.runs.length === 0) continue;
    const ln = row.lineNumber;

    let topPct = 1.9 + (ln - 1) * 6.37;
    let heightPct = 5.95;
    let rowRightPct = 4.2;
    let rowSpanPct = 91.6;

    if (page === 1) {
      topPct = 14.1 + (ln - 2) * 5.5;
      heightPct = 4.9;
      rowSpanPct = Math.min(82, Math.max(40, row.totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else if (page === 2) {
      topPct = 18.6 + (ln - 3) * 5.45;
      heightPct = 4.9;
      rowSpanPct = Math.min(82, Math.max(46, row.totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else {
      const nextLinePopulated = populatedLines.has(ln + 1);
      const isCenteredClosing = !nextLinePopulated && row.totalCharCount <= 36;
      if (isCenteredClosing || row.totalCharCount <= 22) {
        rowSpanPct = Math.min(91.6, Math.max(24, row.totalCharCount * 2.35));
        rowRightPct = 50 - rowSpanPct / 2;
      }
    }

    const totalWeight = row.runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = rowRightPct;

    row.runs.forEach((run, runIdx) => {
      const ayahObj = ayahByKey.get(run.verseKey);
      if (!ayahObj) return;
      const widthPct = (run.weight / totalWeight) * rowSpanPct;
      segments.push({
        key: `${run.verseKey}-M${ln}-${runIdx}`,
        verseKey: run.verseKey,
        surahNumber: run.surahNumber,
        ayahNumberInSurah: run.ayahNumberInSurah,
        lineNumber: ln,
        topPct,
        heightPct,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: ayahObj.text,
        ayah: ayahObj
      });
      cursorRightPct += widthPct;
    });
  }

  return segments;
}

/**
 * Fallback PNG-aligned bounding boxes derived from @quran.ws/text when offline.
 */
export function computePngAyahOverlaySegments(
  page: number,
  renderedPage: HafsRenderedPage | null,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!renderedPage || renderedPage.page !== page || !ayahs || ayahs.length === 0) {
    return [];
  }

  const ayahByKey = new Map<string, PageAyah>();
  for (const a of ayahs) {
    ayahByKey.set(`${a.surah.number}:${a.numberInSurah}`, a);
  }

  const segments: AyahLineSegment[] = [];
  let lineIdxOnly = 0;

  renderedPage.rows.forEach((row, slotIdx) => {
    if (row.type !== 'line' || row.tokens.length === 0) return;

    let topPct = 0.6 + slotIdx * 6.46;
    let heightPct = 5.9;
    let rowRightPct = 4.2;
    let rowSpanPct = 91.6;

    // Group consecutive tokens on this line belonging to the same Ayah
    const runs: Array<{
      verseKey: string;
      surahNumber: number;
      ayahNumberInSurah: number;
      weight: number;
      charCount: number;
      textParts: string[];
    }> = [];

    for (const tok of row.tokens) {
      const baseLen = tok.text.replace(
        /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
        ''
      ).length;
      const w = Math.max(1.6, baseLen) + (tok.endAyahNumber ? 2.4 : 0) + 1.0;
      const last = runs[runs.length - 1];
      if (last && last.verseKey === tok.verseKey) {
        last.weight += w;
        last.charCount += Math.max(1, baseLen) + (tok.endAyahNumber ? 2 : 0) + 1;
        last.textParts.push(tok.text);
      } else {
        runs.push({
          verseKey: tok.verseKey,
          surahNumber: tok.surahNumber,
          ayahNumberInSurah: tok.ayahNumber,
          weight: w,
          charCount: Math.max(1, baseLen) + (tok.endAyahNumber ? 2 : 0) + 1,
          textParts: [tok.text]
        });
      }
    }

    const totalCharCount = runs.reduce((acc, r) => acc + r.charCount, 0);

    if (page === 1) {
      topPct = 13.2 + lineIdxOnly * 5.28;
      heightPct = 4.65;
      rowSpanPct = Math.min(82, Math.max(46, totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else if (page === 2) {
      topPct = 18.6 + lineIdxOnly * 5.28;
      heightPct = 4.65;
      rowSpanPct = Math.min(82, Math.max(50, totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else if (row.isCentered) {
      rowSpanPct = Math.min(91.6, Math.max(24, totalCharCount * 2.35));
      rowRightPct = 50 - rowSpanPct / 2;
    }

    lineIdxOnly += 1;

    const totalWeight = runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = rowRightPct;

    runs.forEach((run, runIdx) => {
      const ayahObj = ayahByKey.get(run.verseKey);
      if (!ayahObj) return;
      const widthPct = (run.weight / totalWeight) * rowSpanPct;
      segments.push({
        key: `${run.verseKey}-S${slotIdx}-${runIdx}`,
        verseKey: run.verseKey,
        surahNumber: run.surahNumber,
        ayahNumberInSurah: run.ayahNumberInSurah,
        lineNumber: slotIdx + 1,
        topPct,
        heightPct,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: run.textParts.join(' '),
        ayah: ayahObj
      });
      cursorRightPct += widthPct;
    });
  });

  return segments;
}

/**
 * Pure Coordinate Hit-Testing Helper:
 * Finds the exact PageAyah at (xPctFromLeft, yPctFromTop) (0..100) from computed AyahLineSegment[].
 * NEVER assumes or falls back to the first Ayah on the page (ayahs[0]).
 */
export function findAyahInSegments(
  segments: AyahLineSegment[],
  ayahs: PageAyah[],
  xPctFromLeft: number,
  yPctFromTop: number
): PageAyah | null {
  if (!ayahs || ayahs.length === 0 || !segments || segments.length === 0) return null;
  const rightPct = 100 - xPctFromLeft;

  // 1. Exact bounding segment hit
  const exactHit = segments.find(
    (seg) =>
      yPctFromTop >= seg.topPct - 0.6 &&
      yPctFromTop <= seg.topPct + seg.heightPct + 0.6 &&
      rightPct >= seg.rightPct - 1.2 &&
      rightPct <= seg.rightPct + seg.widthPct + 1.2
  );
  if (exactHit) {
    return (
      exactHit.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === exactHit.surahNumber &&
          a.numberInSurah === exactHit.ayahNumberInSurah
      ) ||
      null
    );
  }

  // 2. Nearest segment on the tapped line (heavily weighting vertical line proximity)
  let bestSeg: AyahLineSegment | null = null;
  let bestScore = Infinity;
  for (const seg of segments) {
    const centerY = seg.topPct + seg.heightPct / 2;
    const dy = Math.abs(yPctFromTop - centerY) * 5.0;
    const dx =
      rightPct >= seg.rightPct && rightPct <= seg.rightPct + seg.widthPct
        ? 0
        : Math.min(
            Math.abs(rightPct - seg.rightPct),
            Math.abs(rightPct - (seg.rightPct + seg.widthPct))
          );
    const score = dy + dx;
    if (score < bestScore) {
      bestScore = score;
      bestSeg = seg;
    }
  }

  if (bestSeg) {
    return (
      bestSeg.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === bestSeg!.surahNumber &&
          a.numberInSurah === bestSeg!.ayahNumberInSurah
      ) ||
      null
    );
  }

  return null;
}

// Module-level instance counter guaranteeing only one active Mushaf Back/Escape listener ever runs
let activeMushafBackInstanceId = 0;

export const MushafView: React.FC<MushafViewProps> = ({
  initialPage = 504,
  onBackToSurahList,
  onBack,
  onPageChange,
  isControlsVisible: externalControlsVisible,
  onToggleControls,
  theme = 'light'
}) => {
  // Independent 3-theme Mushaf page theme state (white, pistachio #E3F0D8, cream) — strictly separate from global app themes
  const [mushafThemeId, setMushafThemeId] = useState<MushafThemeId>(() => loadSavedMushafTheme());
  const [isMushafThemeModalOpen, setIsMushafThemeModalOpen] = useState<boolean>(false);
  const mushafThemeVars = useMemo(() => getMushafThemeCssVars(mushafThemeId), [mushafThemeId]);
  const handleSelectMushafTheme = useCallback((id: MushafThemeId) => {
    setMushafThemeId(id);
    saveMushafTheme(id);
  }, []);

  // Automatically follow the main app's Dark / Light mode for modal chrome ONLY (never affects Mushaf page theme)
  const [domDark, setDomDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncDomTheme = () => {
      setDomDark(document.documentElement.classList.contains('dark'));
    };
    syncDomTheme();
    const observer = new MutationObserver(syncDomTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    return () => observer.disconnect();
  }, [theme]);

  const isDark = theme ? theme === 'dark' : domDark;

  // Track active UI language so Mushaf edition names/descriptions in "السمات" match app language (ar/en/tr/ku)
  const [uiLanguage, setUiLanguage] = useState<Language>(() => {
    try {
      return normalizeStoredLanguage(localStorage.getItem('nur_language'));
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncLang = () => {
      try {
        setUiLanguage(normalizeStoredLanguage(localStorage.getItem('nur_language')));
      } catch {
        // ignore
      }
    };
    syncLang();
    window.addEventListener('storage', syncLang);
    return () => window.removeEventListener('storage', syncLang);
  }, [isMushafThemeModalOpen]);

  // Extensible Mushaf Edition state (Madinah 604 / Shamarli 522 / 7 King Fahd Complex Riwayat)
  const [mushafEditionId, setMushafEditionId] = useState<MushafEditionId>(() =>
    loadSavedMushafEdition()
  );
  const activeMushafEdition = useMemo(
    () => getMushafEdition(mushafEditionId),
    [mushafEditionId]
  );
  const activeMushafEditionRef = useRef(activeMushafEdition);
  activeMushafEditionRef.current = activeMushafEdition;
  const activeMushafEditionMeta = useMemo(
    () => getLocalizedMushafEditionMeta(activeMushafEdition, uiLanguage),
    [activeMushafEdition, uiLanguage]
  );
  const editionPagesList = useMemo(
    () =>
      Array.from(
        { length: Math.max(1, activeMushafEdition.maxPage - activeMushafEdition.minPage + 1) },
        (_, i) => activeMushafEdition.minPage + i
      ),
    [activeMushafEdition.minPage, activeMushafEdition.maxPage]
  );
  const isShamarliEdition = mushafEditionId === 'shamarli';
  const isRiwayahEdition = isRiwayahEditionId(mushafEditionId);
  const activeRiwayahEditionId: RiwayahEditionId | null = isRiwayahEdition
    ? mushafEditionId
    : null;

  // Lazy runtime state for the selected King Fahd Complex Riwayah (never prefetches all 7 at startup)
  const [riwayahBundle, setRiwayahBundle] = useState<RiwayahLoadedBundle | null>(() =>
    activeRiwayahEditionId ? getCachedRiwayahBundleSync(activeRiwayahEditionId) : null
  );
  const [riwayahLoadStatus, setRiwayahLoadStatus] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >(() =>
    activeRiwayahEditionId
      ? getCachedRiwayahBundleSync(activeRiwayahEditionId)
        ? 'loaded'
        : 'loading'
      : 'idle'
  );
  const [riwayahLoadError, setRiwayahLoadError] = useState<string | null>(null);
  const [riwayahRetryNonce, setRiwayahRetryNonce] = useState<number>(0);
  const [riwayahCompactLevel, setRiwayahCompactLevel] = useState<0 | 1 | 2>(0);
  const [isRiwayahTextShareOpen, setIsRiwayahTextShareOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!activeRiwayahEditionId) {
      setRiwayahBundle(null);
      setRiwayahLoadStatus('idle');
      setRiwayahLoadError(null);
      return;
    }

    const forceRetry = riwayahRetryNonce > 0;
    const syncCached = !forceRetry ? getCachedRiwayahBundleSync(activeRiwayahEditionId) : null;
    if (syncCached) {
      setRiwayahBundle(syncCached);
      setRiwayahLoadStatus('loaded');
      setRiwayahLoadError(null);
      return;
    }

    let cancelled = false;
    setRiwayahBundle(null);
    setRiwayahLoadStatus('loading');
    setRiwayahLoadError(null);

    loadRiwayahAssets(activeRiwayahEditionId, forceRetry)
      .then((bundle) => {
        if (cancelled) return;
        setRiwayahBundle(bundle);
        setRiwayahLoadStatus('loaded');
        setRiwayahLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setRiwayahLoadStatus('error');
        setRiwayahLoadError(
          err instanceof Error ? err.message : 'تعذّر تحميل بيانات أو خط الرواية'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [activeRiwayahEditionId, riwayahRetryNonce]);

  // Current Page within active Mushaf bounds (Madinah/Riwayat 1..604 | Shamarli 2..522)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const initialEd = getMushafEdition(loadSavedMushafEdition());
    try {
      const saved = Number(localStorage.getItem(initialEd.lastPageStorageKey));
      if (saved && saved >= initialEd.minPage && saved <= initialEd.maxPage) {
        return saved;
      }
    } catch {
      // ignore
    }
    if (initialEd.id === 'shamarli') {
      return initialEd.minPage;
    }
    if (initialPage && initialPage >= initialEd.minPage && initialPage <= initialEd.maxPage) {
      return initialPage;
    }
    return 504;
  });

  // Runtime CDN/raw page image state (URL-only, zero local bundled page images)
  const [pageImageStatus, setPageImageStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [pageImageRetry, setPageImageRetry] = useState<{ page: number; count: number }>({
    page: currentPage,
    count: 0
  });
  const mushafImgRef = useRef<HTMLImageElement | null>(null);
  const preloadedAdjacentImgsRef = useRef<HTMLImageElement[]>([]);

  const currentRetryCount = pageImageRetry.page === currentPage ? pageImageRetry.count : 0;
  const currentPageImageUrl = useMemo(() => {
    if (activeMushafEdition.kind !== 'image') return '';
    const baseUrl = activeMushafEdition.getImageUrl(currentPage);
    return currentRetryCount > 0 ? `${baseUrl}?retry=${currentRetryCount}` : baseUrl;
  }, [activeMushafEdition, currentPage, currentRetryCount]);

  useEffect(() => {
    if (activeMushafEdition.kind !== 'image') {
      setPageImageStatus('loaded');
      return;
    }
    const imgEl = mushafImgRef.current;
    if (
      imgEl &&
      imgEl.complete &&
      imgEl.naturalWidth > 0 &&
      imgEl.getAttribute('src') === currentPageImageUrl
    ) {
      setPageImageStatus('loaded');
    } else {
      setPageImageStatus('loading');
    }
  }, [activeMushafEdition.kind, currentPageImageUrl]);

  // Preload the 2 adjacent pages (currentPage - 1 and currentPage + 1) at runtime (image Mushafs only)
  useEffect(() => {
    if (typeof window === 'undefined' || activeMushafEdition.kind !== 'image') return;
    const { minPage, maxPage, getImageUrl } = activeMushafEdition;
    const adjacentPages = [currentPage - 1, currentPage + 1].filter(
      (p) => p >= minPage && p <= maxPage && p !== currentPage
    );
    preloadedAdjacentImgsRef.current = adjacentPages.map((p) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = getImageUrl(p);
      return img;
    });
  }, [activeMushafEdition, currentPage]);

  // Only Madinah and Shamarli allow their chrome to be toggled by Android Back and start in immersive full-screen mode (hidden controls).
  const [internalControlsVisible, setInternalControlsVisible] = useState<boolean>(() => {
    const initialEd = getMushafEdition(loadSavedMushafEdition());
    if (initialEd.id === 'madinah' || initialEd.id === 'shamarli') {
      return false;
    }
    return true;
  });
  const canToggleMushafControls =
    activeMushafEdition.id === 'madinah' || activeMushafEdition.id === 'shamarli';
  const isControlsVisible =
    !canToggleMushafControls ||
    (externalControlsVisible !== undefined ? externalControlsVisible : internalControlsVisible);

  const toggleControls = useCallback(
    (force?: boolean) => {
      const nextVal = force !== undefined ? force : !isControlsVisible;
      setInternalControlsVisible(nextVal);
      if (onToggleControls) {
        onToggleControls(nextVal);
      }
    },
    [isControlsVisible, onToggleControls]
  );

  // Refs keeping the single mount-scoped popstate listener synchronized with latest state
  // without re-pushing history entries on visibility changes.
  const isControlsVisibleRef = useRef<boolean>(isControlsVisible);
  isControlsVisibleRef.current = isControlsVisible;
  const canToggleMushafControlsRef = useRef<boolean>(canToggleMushafControls);
  canToggleMushafControlsRef.current = canToggleMushafControls;
  const toggleControlsRef = useRef(toggleControls);
  toggleControlsRef.current = toggleControls;
  const closeTopModalRef = useRef<() => boolean>(() => false);
  const baseHistoryStateRef = useRef<Record<string, unknown> | null>(null);
  const hasGuardEntryRef = useRef<boolean>(false);
  const didPushGuardRef = useRef<boolean>(false);
  const isExitingViaUiRef = useRef<boolean>(false);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const onBackToSurahListRef = useRef(onBackToSurahList);
  onBackToSurahListRef.current = onBackToSurahList;

  // Clean UI exit via the Mushaf back arrow, Escape, or hardware Back when controls are visible.
  // Always returns directly to the main menu ('home') synchronously with zero history.back() race,
  // while keeping the saved edition & page intact.
  const handleExitMushafHome = useCallback((_triggeredByPopState = false) => {
    if (isExitingViaUiRef.current) return;
    isExitingViaUiRef.current = true;
    hasGuardEntryRef.current = false;
    didPushGuardRef.current = false;

    if (typeof window !== 'undefined' && window.history) {
      try {
        window.history.replaceState({ view: 'home' }, '');
      } catch {
        // ignore
      }
    }

    if (onBackRef.current) {
      onBackRef.current();
    } else if (onBackToSurahListRef.current) {
      onBackToSurahListRef.current();
    }
  }, []);

  const handleExitMushafHomeRef = useRef(handleExitMushafHome);
  handleExitMushafHomeRef.current = handleExitMushafHome;

  // Single unified Back handler for Android Back (popstate) & Escape key:
  // 1) If any modal/sheet/overlay/Tarteel inside Mushaf is open -> close it first.
  // 2) If Madinah/Shamarli AND controls are hidden -> reveal controls (showing the clear Back arrow).
  // 3) If controls are visible (2nd Back on Madinah/Shamarli, or 1st Back on all 7 Riwayat) -> exit straight to main menu.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history) return;
    const instanceId = ++activeMushafBackInstanceId;
    isExitingViaUiRef.current = false;

    const existingState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : null;

    if (existingState?.mushafBackGuard) {
      const cleanedBase: Record<string, unknown> = { ...existingState };
      delete cleanedBase.mushafBackGuard;
      baseHistoryStateRef.current = cleanedBase;
      hasGuardEntryRef.current = true;
      didPushGuardRef.current = false;
    } else {
      const baseState: Record<string, unknown> = existingState
        ? { ...existingState }
        : { view: 'quran-mushaf' };
      baseHistoryStateRef.current = baseState;
      try {
        window.history.pushState({ ...baseState, mushafBackGuard: true }, '');
        hasGuardEntryRef.current = true;
        didPushGuardRef.current = true;
      } catch {
        hasGuardEntryRef.current = false;
        didPushGuardRef.current = false;
      }
    }

    const rearmGuard = () => {
      try {
        const base = baseHistoryStateRef.current || { view: 'quran-mushaf' };
        window.history.pushState({ ...base, mushafBackGuard: true }, '');
        hasGuardEntryRef.current = true;
        didPushGuardRef.current = true;
      } catch {
        // ignore restricted history environments
      }
    };

    const runUnifiedBack = (source: 'popstate' | 'escape', event?: Event) => {
      if (activeMushafBackInstanceId !== instanceId || isExitingViaUiRef.current) return;

      // Priority 1: close topmost open modal/sheet/overlay/Tarteel inside Mushaf
      const closedOverlay = closeTopModalRef.current();
      if (closedOverlay) {
        event?.stopImmediatePropagation();
        if (source === 'popstate') rearmGuard();
        return;
      }

      // Priority 2: Madinah/Shamarli with controls hidden -> show controls & Back arrow (do NOT exit yet)
      if (canToggleMushafControlsRef.current && !isControlsVisibleRef.current) {
        event?.stopImmediatePropagation();
        toggleControlsRef.current(true);
        if (source === 'popstate') rearmGuard();
        return;
      }

      // Priority 3: controls are visible (Madinah/Shamarli or permanently-visible 7 Riwayat) -> exit straight to home
      event?.stopImmediatePropagation();
      handleExitMushafHomeRef.current(source === 'popstate');
    };

    const handlePopState = (event: PopStateEvent) => {
      runUnifiedBack('popstate', event);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      runUnifiedBack('escape', event);
    };

    window.addEventListener('popstate', handlePopState, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('popstate', handlePopState, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      if (
        !isExitingViaUiRef.current &&
        window.history.state &&
        typeof window.history.state === 'object' &&
        (window.history.state as Record<string, unknown>).mushafBackGuard
      ) {
        try {
          const cleanState: Record<string, unknown> = {
            ...(window.history.state as Record<string, unknown>)
          };
          delete cleanState.mushafBackGuard;
          window.history.replaceState(cleanState, '');
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Mushaf Root ref & Index Modal state (unified full-screen layout without zoom/fullscreen button)
  const mushafRootRef = useRef<HTMLDivElement | null>(null);
  const [isIndexNavModalOpen, setIsIndexNavModalOpen] = useState<boolean>(false);

  // Preload & track unmodified KFGQPC HAFS Uthmanic Script font readiness
  const isUthmaniFontReady = useMushafFontReady();
  useEffect(() => {
    void preloadMushafFont();
  }, []);

  // Auto-fitted 15-line page typography state (zero scroll, zero clipping across all 604 pages & screens)
  const [fittedLayout, setFittedLayout] = useState<{
    fontSize: number;
    lineHeight: number;
    compactLevel: 0 | 1 | 2;
  }>({
    fontSize: 23,
    lineHeight: 1.55,
    compactLevel: 0
  });
  const playingAudioModeRef = useRef<'ayah' | 'surah'>('ayah');
  const playRequestIdRef = useRef<number>(0);
  const activeSurahTimingsRef = useRef<SurahAyahTiming[] | null>(null);
  const lastTrackedAyahRef = useRef<string>('');

  // Free Tarteel Voice Recitation Training Mode (100% free, independent of normal Mushaf view & audio player)
  const [isTarteelMode, setIsTarteelMode] = useState<boolean>(false);

  // Exact 15-line page model loaded lazily from @quran.ws/text (hafs.json)
  const [renderedPage, setRenderedPage] = useState<HafsRenderedPage | null>(() =>
    getCachedHafsPageSync(currentPage)
  );
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>(() =>
    getImmediateMushafPageSync(currentPage)
  );
  const [pageAyahsPageNum, setPageAyahsPageNum] = useState<number>(currentPage);
  // Runtime 1405 AH PNG layout alignment + verbatim @quran.ws/text Ayahs for the rendered PNG
  const [pngLayoutState, setPngLayoutState] = useState<{
    page: number;
    layout: MadinahPngPageLayout;
    ayahs: PageAyah[];
  } | null>(null);

  // Selected Ayah & Ayah Bottom Sheet:
  // STRICT RULE: Never auto-select or highlight any Ayah on open or page flip!
  // Only select an Ayah when the user explicitly clicks/taps on it (or jumps to a specific saved bookmark/note/favorite).
  const [selectedAyah, setSelectedAyah] = useState<PageAyah | null>(null);
  const [isAyahSheetOpen, setIsAyahSheetOpen] = useState(false);
  const [shamarliCoords, setShamarliCoords] = useState<ShamarliCoordsData | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetDragOffsetY, setSheetDragOffsetY] = useState(0);
  const sheetDragStartYRef = useRef<number | null>(null);
  const sheetStartExpandedRef = useRef<boolean>(false);

  // Sub-modals / Sub-sheets triggered from the Ayah Bottom Sheet
  const [isBookmarksSheetOpen, setIsBookmarksSheetOpen] = useState(false);
  const [isPlayUntilOpen, setIsPlayUntilOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);

  // Unified Verse Share Modal (صورة | نص | مسموعة)
  const [isImageCardModalOpen, setIsImageCardModalOpen] = useState(false);

  // Play Until (تشغيل إلى آية محددة) State
  const [playUntilEndAyahNum, setPlayUntilEndAyahNum] = useState<number>(1);
  const [playRangeRepeatCount, setPlayRangeRepeatCount] = useState<number>(1);
  const [isRangePlaying, setIsRangePlaying] = useState<boolean>(false);
  const playRangeQueueRef = useRef<PageAyah[]>([]);
  const playRangeIndexRef = useRef<number>(0);
  const playRangeRemainingRepeatsRef = useRef<number>(1);

  // Audio & Reciter State
  const [isAudioRecitersOpen, setIsAudioRecitersOpen] = useState(false);
  const [isQiraatModalOpen, setIsQiraatModalOpen] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => loadSavedReciter());
  const [selectedRiwayah, setSelectedRiwayah] = useState<RiwayahItem>(() => loadSavedRiwayah());
  const [isPlayingAyahAudio, setIsPlayingAyahAudio] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const isPlayingAyahAudioRef = useRef(isPlayingAyahAudio);
  isPlayingAyahAudioRef.current = isPlayingAyahAudio;
  const activeAudioAyahRef = useRef<PageAyah | null>(null);
  const handleAyahEndedRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!isShamarliEdition || (!selectedAyah && !isPlayingAyahAudio)) return;
    let cancelled = false;
    void loadShamarliCoords().then((coords) => {
      if (!cancelled && coords) setShamarliCoords(coords);
    });
    return () => {
      cancelled = true;
    };
  }, [isShamarliEdition, Boolean(selectedAyah), isPlayingAyahAudio]);

  // Pre-warm Mp3Quran ayah timings on mount & when page/reciter changes so "تلاوة" starts at the exact Ayah with 0ms wait
  useEffect(() => {
    prefetchMp3QuranTimingReads();
  }, []);

  useEffect(() => {
    if (!selectedReciter || selectedReciter.everyAyahFolder || !selectedReciter.server) return;
    const surahNumbers = new Set<number>();
    if (selectedAyah?.surah.number) surahNumbers.add(selectedAyah.surah.number);
    const activeAyahList =
      pngLayoutState && pngLayoutState.page === currentPage && pngLayoutState.ayahs.length > 0
        ? pngLayoutState.ayahs
        : pageAyahs;
    for (const a of activeAyahList) {
      surahNumbers.add(a.surah.number);
    }
    surahNumbers.forEach((sNum) => {
      void getSurahAyahTimings(selectedReciter.server, sNum, selectedReciter.name);
    });
  }, [currentPage, selectedReciter, selectedAyah?.surah.number, pngLayoutState, pageAyahs]);

  // Library (المكتبة: التفسير ومعاني الكلمات) State
  const [activeLibraryTab, setActiveLibraryTab] = useState<LinguisticOption>(
    () => loadSavedTafsirOption()
  );
  const [libraryContent, setLibraryContent] = useState<string>('');
  const [libraryIrabData, setLibraryIrabData] = useState<{
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(() => loadSavedReaderFontSize());

  // Modals for Surahs / Ajzaa & Hizbs / Page Jump & Quran Search
  const [isSurahModalOpen, setIsSurahModalOpen] = useState(false);
  const [isJuzModalOpen, setIsJuzModalOpen] = useState(false);
  const [juzModalTab, setJuzModalTab] = useState<'juz' | 'hizb'>('juz');
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);
  const [jumpModalTab, setJumpModalTab] = useState<'page' | 'search'>('page');
  const [jumpInputValue, setJumpInputValue] = useState('');
  const [surahSearchText, setSurahSearchText] = useState('');
  const [ayahSearchQuery, setAyahSearchQuery] = useState('');
  const [ayahSearchResults, setAyahSearchResults] = useState<
    Array<{
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      page: number;
      juz: number;
      textUthmani: string;
    }>
  >([]);
  const [isSearchingAyahs, setIsSearchingAyahs] = useState(false);
  const [ayahSearchError, setAyahSearchError] = useState<string | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // ============================================================================
  // 1. THREE INDEPENDENT COLORED BOOKMARKS (الأحمر، الأخضر، الأزرق) + CUSTOM BOOKMARKS
  // ============================================================================
  const [bookmarks, setBookmarks] = useState<Record<'red' | 'green' | 'blue', BookmarkRecord>>(
    () => {
      try {
        const savedV2 = localStorage.getItem('nur_mushaf_colored_bookmarks_v2');
        if (savedV2) {
          const parsed = JSON.parse(savedV2);
          if (parsed.red && parsed.green && parsed.blue) return parsed;
        }
        const legacy = localStorage.getItem('nur_mushaf_colored_bookmarks');
        if (legacy) {
          const old = JSON.parse(legacy);
          return {
            red: {
              ...DEFAULT_COLORED_BOOKMARKS.red,
              ...(old.red || {}),
              id: 'red',
              colorType: 'red',
              title: old.red?.title || 'الفاصل الأحمر'
            },
            green: {
              ...DEFAULT_COLORED_BOOKMARKS.green,
              ...(old.green || {}),
              id: 'green',
              colorType: 'green',
              title:
                old.green?.title && old.green.title !== 'فاصل آخر'
                  ? old.green.title
                  : 'الفاصل الأخضر'
            },
            blue: {
              ...DEFAULT_COLORED_BOOKMARKS.blue,
              ...(old.yellow || {}),
              id: 'blue',
              colorType: 'blue',
              title: 'الفاصل الأزرق',
              colorHex: '#2563eb'
            }
          };
        }
      } catch {
        // ignore
      }
      return DEFAULT_COLORED_BOOKMARKS;
    }
  );

  const [customBookmarks, setCustomBookmarks] = useState<BookmarkRecord[]>(() => {
    try {
      const saved = localStorage.getItem('nur_mushaf_custom_bookmarks');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [editingBookmarkTitle, setEditingBookmarkTitle] = useState<string>('');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState<string>('');
  const [newBookmarkColor, setNewBookmarkColor] = useState<'red' | 'green' | 'blue'>('green');

  const persistBookmarks = (
    nextPrimary: Record<'red' | 'green' | 'blue', BookmarkRecord>,
    nextCustom: BookmarkRecord[] = customBookmarks
  ) => {
    setBookmarks(nextPrimary);
    setCustomBookmarks(nextCustom);
    try {
      localStorage.setItem('nur_mushaf_colored_bookmarks_v2', JSON.stringify(nextPrimary));
      localStorage.setItem(
        'nur_mushaf_colored_bookmarks',
        JSON.stringify({
          red: nextPrimary.red,
          yellow: nextPrimary.blue,
          green: nextPrimary.green
        })
      );
      localStorage.setItem('nur_mushaf_custom_bookmarks', JSON.stringify(nextCustom));
    } catch {
      // ignore
    }
  };

  // ============================================================================
  // 2. FAVORITE AYAHS (المفضلة) & AYAH NOTES (الملاحظات)
  // ============================================================================
  const [favoriteAyahs, setFavoriteAyahs] = useState<Record<string, FavoriteAyahRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_favorite_ayahs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  const [ayahNotes, setAyahNotes] = useState<Record<string, AyahNoteRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_mushaf_ayah_notes');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });
  const [noteDraftText, setNoteDraftText] = useState<string>('');

  const getAyahKey = (ayah: PageAyah | null): string => {
    if (!ayah) return '';
    return `${ayah.surah.number}:${ayah.numberInSurah}`;
  };

  const handleToggleFavoriteAyah = (ayah: PageAyah) => {
    const key = getAyahKey(ayah);
    const next = { ...favoriteAyahs };
    if (next[key]) {
      delete next[key];
      showToast(
        `أُزيلت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) من المفضلة`
      );
    } else {
      next[key] = {
        key,
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        page: currentPage,
        text: ayah.text,
        dateStr: getArabicDate()
      };
      showToast(
        `حُفظت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) في المفضلة`
      );
    }
    setFavoriteAyahs(next);
    try {
      localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveAyahNote = () => {
    if (!selectedAyah) return;
    const key = getAyahKey(selectedAyah);
    const trimmed = noteDraftText.trim();
    const next = { ...ayahNotes };
    if (!trimmed) {
      delete next[key];
      setAyahNotes(next);
      try {
        localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast('تم حذف الملاحظة');
      return;
    }

    next[key] = {
      id: key,
      key,
      surahNumber: selectedAyah.surah.number,
      surahName: selectedAyah.surah.name,
      ayahNumberInSurah: selectedAyah.numberInSurah,
      page: currentPage,
      ayahText: selectedAyah.text,
      noteText: trimmed,
      updatedAt: getArabicDate()
    };
    setAyahNotes(next);
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(
      `تم حفظ ملاحظتك على ${selectedAyah.surah.name}: ${toArabicDigits(
        selectedAyah.numberInSurah
      )}`
    );
  };

  const handleDeleteAyahNote = (key: string) => {
    const next = { ...ayahNotes };
    delete next[key];
    setAyahNotes(next);
    if (selectedAyah && getAyahKey(selectedAyah) === key) {
      setNoteDraftText('');
    }
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('تم حذف الملاحظة');
  };

  // Current page object in the active Riwayah JSON (1..604)
  const currentRiwayahPage = useMemo(() => {
    if (!isRiwayahEdition || !riwayahBundle || riwayahBundle.editionId !== mushafEditionId) {
      return null;
    }
    return riwayahBundle.data.pages[currentPage - 1] || null;
  }, [isRiwayahEdition, riwayahBundle, mushafEditionId, currentPage]);

  // Derive canonical Surah (name + order 1..114) cleanly per active Mushaf edition
  const canonicalSurahForPage = useMemo(() => {
    if (isShamarliEdition) {
      const surahNum = getShamarliSurahNumberForPage(currentPage);
      return SURAHS_LIST.find((s) => s.number === surahNum) || SURAHS_LIST[0];
    }
    if (isRiwayahEdition && currentRiwayahPage) {
      const found = SURAHS_LIST.find((s) => s.number === currentRiwayahPage.firstSurah);
      if (found) return found;
    }
    if (selectedAyah && pageAyahsPageNum === currentPage) {
      const found = SURAHS_LIST.find((s) => s.number === selectedAyah.surah.number);
      if (found) return found;
    }
    const startingOnPage = SURAHS_LIST.find((s) => s.pageStart === currentPage);
    if (startingOnPage) return startingOnPage;
    return (
      SURAHS_LIST.slice()
        .reverse()
        .find((s) => s.pageStart <= currentPage) || SURAHS_LIST[0]
    );
  }, [
    isShamarliEdition,
    isRiwayahEdition,
    currentRiwayahPage,
    currentPage,
    selectedAyah,
    pageAyahsPageNum
  ]);

  const currentSurahName = canonicalSurahForPage.name;
  const currentSurahNumber = canonicalSurahForPage.number;
  const currentSurahCirclesMeta = useMemo(
    () => getSurahBannerCirclesMeta(currentSurahNumber),
    [currentSurahNumber]
  );
  const pageSurahBanners = useMemo(
    () => (isShamarliEdition || isRiwayahEdition ? [] : getPageSurahBanners(currentPage)),
    [isShamarliEdition, isRiwayahEdition, currentPage]
  );

  // State for (ف) فضل السورة and (س) سبب نزول السورة modal
  const [scholarlyModalState, setScholarlyModalState] = useState<{
    isOpen: boolean;
    surahNumber: number;
    initialTab: ScholarlyEntryType;
  }>({
    isOpen: false,
    surahNumber: 1,
    initialTab: 'virtue'
  });

  const openSurahScholarlyModal = useCallback(
    (surahNum: number, tab: ScholarlyEntryType) => {
      setScholarlyModalState({
        isOpen: true,
        surahNumber: surahNum,
        initialTab: tab
      });
    },
    []
  );

  // Close topmost open modal, sheet, or overlay inside Mushaf before toggling reader bars on Back
  closeTopModalRef.current = () => {
    if (isQiraatModalOpen) {
      setIsQiraatModalOpen(false);
      return true;
    }
    if (isAudioRecitersOpen) {
      setIsAudioRecitersOpen(false);
      return true;
    }
    if (isImageCardModalOpen) {
      setIsImageCardModalOpen(false);
      return true;
    }
    if (isRiwayahTextShareOpen) {
      setIsRiwayahTextShareOpen(false);
      return true;
    }
    if (scholarlyModalState.isOpen) {
      setScholarlyModalState((prev) => ({ ...prev, isOpen: false }));
      return true;
    }
    if (isPlayUntilOpen) {
      setIsPlayUntilOpen(false);
      return true;
    }
    if (isLibraryOpen) {
      setIsLibraryOpen(false);
      return true;
    }
    if (isNotesOpen) {
      setIsNotesOpen(false);
      return true;
    }
    if (isFavoritesModalOpen) {
      setIsFavoritesModalOpen(false);
      return true;
    }
    if (isBookmarksSheetOpen) {
      setIsBookmarksSheetOpen(false);
      return true;
    }
    if (isMushafThemeModalOpen) {
      setIsMushafThemeModalOpen(false);
      return true;
    }
    if (isSurahModalOpen) {
      setIsSurahModalOpen(false);
      return true;
    }
    if (isJuzModalOpen) {
      setIsJuzModalOpen(false);
      return true;
    }
    if (isJumpModalOpen) {
      setIsJumpModalOpen(false);
      return true;
    }
    if (isIndexNavModalOpen) {
      setIsIndexNavModalOpen(false);
      return true;
    }
    if (isAyahSheetOpen) {
      setIsAyahSheetOpen(false);
      return true;
    }
    if (isTarteelMode) {
      setIsTarteelMode(false);
      return true;
    }
    return false;
  };

  const currentJuz = useMemo(() => {
    if (isShamarliEdition) {
      return getShamarliJuzForPage(currentPage);
    }
    if (selectedAyah && pageAyahsPageNum === currentPage && selectedAyah.juz) {
      return Math.max(1, Math.min(30, selectedAyah.juz));
    }
    const matchingHizb =
      MUSHAF_60_HIZBS.slice()
        .reverse()
        .find((h) => h.page <= currentPage) || MUSHAF_60_HIZBS[0];
    return matchingHizb.juz;
  }, [isShamarliEdition, currentPage, selectedAyah, pageAyahsPageNum]);

  const currentJuzVerbal = ARABIC_JUZ_NAMES[currentJuz - 1] || `الجزء ${toArabicDigits(currentJuz)}`;

  // Quran Ayah Search Effect inside Jump/Search Modal — powered exclusively by @quran.ws/text (hafs.json)
  useEffect(() => {
    if (!isJumpModalOpen || jumpModalTab !== 'search') return;
    const trimmed = ayahSearchQuery.trim();
    if (trimmed.length < 2) {
      setAyahSearchResults([]);
      setAyahSearchError(null);
      setIsSearchingAyahs(false);
      return;
    }
    let cancelled = false;
    setIsSearchingAyahs(true);
    setAyahSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const results = await searchHafsAyahs(trimmed, 30);
        if (!cancelled) {
          setAyahSearchResults(results);
          setIsSearchingAyahs(false);
        }
      } catch {
        if (!cancelled) {
          setAyahSearchResults([]);
          setAyahSearchError('تعذّر البحث الآن، يرجى المحاولة مرة أخرى');
          setIsSearchingAyahs(false);
        }
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ayahSearchQuery, isJumpModalOpen, jumpModalTab]);

  // Exact Hizb calculation (1..60) per active Mushaf edition
  const currentHizbMeta = useMemo(() => {
    if (isShamarliEdition) {
      return getShamarliHizbForPage(currentPage);
    }
    if (selectedAyah && selectedAyah.hizbQuarter) {
      const hNum = Math.max(1, Math.min(60, Math.ceil(selectedAyah.hizbQuarter / 4)));
      return MUSHAF_60_HIZBS[hNum - 1] || MUSHAF_60_HIZBS[0];
    }
    let matched = MUSHAF_60_HIZBS[0];
    for (const item of MUSHAF_60_HIZBS) {
      if (item.page <= currentPage) {
        matched = item;
      } else {
        break;
      }
    }
    return matched;
  }, [isShamarliEdition, currentPage, selectedAyah]);

  // Detect if a Hizb begins on the current page
  const hizbStartOnPage = useMemo(() => {
    const list = isShamarliEdition ? SHAMARLI_60_HIZBS : MUSHAF_60_HIZBS;
    const found = list.find((h) => h.page === currentPage);
    if (!found) return null;
    return {
      ...found,
      topPct: 14
    };
  }, [isShamarliEdition, currentPage]);

  // Exact Hizb calculation (1..60 in English Numerals, with exact Shamarli lookup and zero approximation)
  const currentHizbQuarterDisplay = useMemo(() => {
    if (isShamarliEdition) {
      const englishHizbStr = toEnglishHizbNumber(currentHizbMeta.hizb);
      return {
        hizbNum: currentHizbMeta.hizb,
        englishHizbStr,
        quarterFraction: '',
        fullLabel: `الحزب ${englishHizbStr}`,
        hizbMeta: currentHizbMeta
      };
    }

    let activeQuarter = 0;

    if (selectedAyah && selectedAyah.hizbQuarter) {
      activeQuarter = selectedAyah.hizbQuarter;
    } else if (pageAyahsPageNum === currentPage && pageAyahs.length > 0) {
      const quartersOnPage = pageAyahs
        .map((a) => a.hizbQuarter)
        .filter((q): q is number => typeof q === 'number' && q > 0);
      if (quartersOnPage.length > 0) {
        activeQuarter = Math.max(...quartersOnPage);
      }
    }

    if (activeQuarter > 0) {
      const hizbNum = Math.max(1, Math.min(60, Math.ceil(activeQuarter / 4)));
      const englishHizbStr = toEnglishHizbNumber(hizbNum);
      const rem = (activeQuarter - 1) % 4;
      const quarterFraction =
        rem === 1 ? '1/4' : rem === 2 ? '1/2' : rem === 3 ? '3/4' : '';
      const hizbMeta = MUSHAF_60_HIZBS[hizbNum - 1] || currentHizbMeta;
      return {
        hizbNum,
        englishHizbStr,
        quarterFraction,
        fullLabel: quarterFraction
          ? `${quarterFraction} الحزب ${englishHizbStr}`
          : `الحزب ${englishHizbStr}`,
        hizbMeta
      };
    }

    const englishHizbStr = toEnglishHizbNumber(currentHizbMeta.hizb);

    return {
      hizbNum: currentHizbMeta.hizb,
      englishHizbStr,
      quarterFraction: '',
      fullLabel: `الحزب ${englishHizbStr}`,
      hizbMeta: currentHizbMeta
    };
  }, [isShamarliEdition, currentPage, selectedAyah, pageAyahs, pageAyahsPageNum, currentHizbMeta]);

  // Fast Page Navigation with Instant Synchronous Cache Lookup and Stable Callback Reference
  const currentPageRef = useRef<number>(currentPage);
  currentPageRef.current = currentPage;

  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const pendingTargetRef = useRef<{
    page: number;
    ayahNumberInSurah?: number;
    surahNumber?: number;
    position?: 'first' | 'last';
  } | null>(null);
  const prevInitialPageRef = useRef<number | undefined>(initialPage);

  const goToPage = useCallback(
    (
      newPage: number,
      targetAyahNumInSurah?: number,
      targetSurahNum?: number,
      targetPosition?: 'first' | 'last'
    ) => {
      const ed = activeMushafEditionRef.current;
      const clamped = Math.max(ed.minPage, Math.min(ed.maxPage, newPage));
      const preservePlayback = isPlayingAyahAudioRef.current;
      currentPageRef.current = clamped;
      prevInitialPageRef.current = clamped;
      setCurrentPage(clamped);

      if (ed.id === 'shamarli') {
        setRenderedPage(null);
        setPageAyahs([]);
        setPageAyahsPageNum(clamped);
        setPngLayoutState(null);
        if (!preservePlayback) {
          setSelectedAyah(null);
          pendingTargetRef.current = null;
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
        }
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);

        try {
          localStorage.setItem(ed.lastPageStorageKey, String(clamped));
        } catch {
          // ignore
        }

        if (onPageChangeRef.current) {
          onPageChangeRef.current(clamped);
        }
        return;
      }

      const hasExplicitTarget =
        targetAyahNumInSurah !== undefined || targetPosition !== undefined;

      if (ed.kind === 'riwayah') {
        setRenderedPage(null);
        setPngLayoutState(null);
        if (!preservePlayback) setSelectedAyah(null);
        pendingTargetRef.current = hasExplicitTarget
          ? {
              page: clamped,
              ayahNumberInSurah: targetAyahNumInSurah,
              surahNumber: targetSurahNum,
              position: targetPosition
            }
          : null;
        if (!preservePlayback) {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
        }
        if (!hasExplicitTarget) {
          setIsAyahSheetOpen(false);
          setSheetExpanded(false);
        }

        try {
          localStorage.setItem(ed.lastPageStorageKey, String(clamped));
          if (ed.id === 'hafs') {
            localStorage.setItem('nur_khitma_page', String(clamped));
          }
        } catch {
          // ignore
        }

        if (onPageChangeRef.current) {
          onPageChangeRef.current(clamped);
        }
        return;
      }

      // Synchronously update page from @quran.ws/text memory cache if already loaded (Madinah image mode)
      const syncRendered = getCachedHafsPageSync(clamped);
      const syncCached = syncRendered ? syncRendered.ayahs : null;
      const immediateAyahs = syncCached && syncCached.length > 0 ? syncCached : [];

      setRenderedPage(syncRendered);
      setPageAyahs(immediateAyahs);
      setPageAyahsPageNum(clamped);

      if (syncCached && syncCached.length > 0) {
        if (hasExplicitTarget) {
          let found: PageAyah | null = null;
          if (targetPosition === 'first') {
            found = syncCached[0] || null;
          } else if (targetPosition === 'last') {
            found = syncCached[syncCached.length - 1] || null;
          } else if (targetAyahNumInSurah !== undefined) {
            found =
              syncCached.find(
                (a) =>
                  (targetSurahNum ? a.surah.number === targetSurahNum : true) &&
                  a.numberInSurah === targetAyahNumInSurah
              ) || null;
          }
          setSelectedAyah(found);
          pendingTargetRef.current = null;
        } else {
          if (!preservePlayback) setSelectedAyah(null);
          pendingTargetRef.current = null;
        }
      } else {
        if (!preservePlayback) setSelectedAyah(null);
        pendingTargetRef.current = hasExplicitTarget
          ? {
              page: clamped,
              ayahNumberInSurah: targetAyahNumInSurah,
              surahNumber: targetSurahNum,
              position: targetPosition
            }
          : null;
      }

      if (!preservePlayback) {
        setIsPlayingAyahAudio(false);
        setIsRangePlaying(false);
      }
      if (!hasExplicitTarget) {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }

      try {
        localStorage.setItem('nur_mushaf_last_page', String(clamped));
        localStorage.setItem('nur_khitma_page', String(clamped));
      } catch {
        // ignore
      }

      if (onPageChangeRef.current) {
        onPageChangeRef.current(clamped);
      }
    },
    []
  );

  const handleSelectMushafEdition = useCallback(
    (nextId: MushafEditionId) => {
      const nextEd = getMushafEdition(nextId);
      const surahToKeep = currentSurahNumber;
      let targetPage = SURAHS_LIST.find((s) => s.number === surahToKeep)?.pageStart ?? 1;
      if (nextId === 'shamarli') {
        targetPage = getShamarliSurahStartPage(surahToKeep);
      } else if (isRiwayahEditionId(nextId)) {
        const cachedNext = getCachedRiwayahBundleSync(nextId);
        if (cachedNext) {
          targetPage = getRiwayahSurahStartPage(cachedNext.data, surahToKeep);
        }
      }

      if (!nextEd.supportsAudioAndTarteel) {
        unifiedAudioEngine.stopSection('mushaf-ayah');
        activeAudioAyahRef.current = null;
        setIsPlayingAyahAudio(false);
        setIsRangePlaying(false);
        setIsTarteelMode(false);
        setIsPlayUntilOpen(false);
        setIsAudioRecitersOpen(false);
      }

      activeMushafEditionRef.current = nextEd;
      setMushafEditionId(nextId);
      saveMushafEdition(nextId);
      if (nextId === 'madinah' || nextId === 'shamarli') {
        toggleControls(false);
      } else {
        toggleControls(true);
      }
      setRiwayahRetryNonce(0);
      setPageImageStatus(nextEd.kind === 'image' ? 'loading' : 'loaded');
      setPngLayoutState(null);
      if (!isPlayingAyahAudio || !nextEd.supportsAudioAndTarteel) {
        setSelectedAyah(null);
      }
      setIsAyahSheetOpen(false);
      setSheetExpanded(false);
      setIsRiwayahTextShareOpen(false);
      goToPage(targetPage);
      const localizedNext = getLocalizedMushafEditionMeta(nextEd, uiLanguage);
      showToast(`تم التبديل إلى ${localizedNext.name} — سورة ${currentSurahName}`);
    },
    [currentSurahNumber, currentSurahName, goToPage, isPlayingAyahAudio, showToast, toggleControls, uiLanguage]
  );

  // Sync external initialPage prop changes ONLY when in Madinah edition and changed externally by parent
  useEffect(() => {
    if (activeMushafEditionRef.current.id !== 'madinah') return;
    if (
      initialPage &&
      initialPage >= 1 &&
      initialPage <= 604 &&
      prevInitialPageRef.current !== initialPage
    ) {
      prevInitialPageRef.current = initialPage;
      if (currentPageRef.current !== initialPage) {
        goToPage(initialPage);
      }
    }
  }, [initialPage, goToPage]);

  // Populate pageAyahs cleanly from the active Riwayah bundle for the current page (1..604)
  useEffect(() => {
    if (!isRiwayahEdition) return;
    setRenderedPage(null);
    setPngLayoutState(null);

    if (!riwayahBundle || riwayahBundle.editionId !== mushafEditionId) {
      setPageAyahs([]);
      setPageAyahsPageNum(currentPage);
      return;
    }

    const rPage = riwayahBundle.data.pages[currentPage - 1];
    if (!rPage) {
      setPageAyahs([]);
      setPageAyahsPageNum(currentPage);
      return;
    }

    const seenKeys = new Set<string>();
    const mapped: PageAyah[] = [];
    const pageHizb =
      MUSHAF_60_HIZBS.slice()
        .reverse()
        .find((h) => h.page <= currentPage) || MUSHAF_60_HIZBS[0];
    const approxHizbQuarter = (pageHizb.hizb - 1) * 4 + 1;

    for (const line of rPage.lines) {
      for (const [surahNum, ayahNum] of line.ayahs) {
        const key = `${surahNum}:${ayahNum}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const sMeta = SURAHS_LIST.find((s) => s.number === surahNum) || SURAHS_LIST[0];
        const fullText = extractRiwayahFullAyahText(riwayahBundle, surahNum, ayahNum);
        const orderNum = riwayahBundle.ayahOrderMap.get(key) || ayahNum;
        mapped.push({
          number: orderNum,
          numberInSurah: ayahNum,
          text: fullText,
          juz: pageHizb.juz,
          hizbQuarter: approxHizbQuarter,
          surah: {
            number: sMeta.number,
            name: sMeta.name,
            englishName: sMeta.englishName
          }
        });
      }
    }

    setPageAyahs(mapped);
    setPageAyahsPageNum(currentPage);

    setSelectedAyah((prev) => {
      const target = pendingTargetRef.current;
      if (target && target.page === currentPage) {
        pendingTargetRef.current = null;
        if (target.position === 'first') return mapped[0] || null;
        if (target.position === 'last') return mapped[mapped.length - 1] || null;
        if (target.ayahNumberInSurah !== undefined) {
          return (
            mapped.find(
              (a) =>
                (target.surahNumber ? a.surah.number === target.surahNumber : true) &&
                a.numberInSurah === target.ayahNumberInSurah
            ) || null
          );
        }
      }
      if (prev) {
        return (
          mapped.find(
            (a) =>
              a.surah.number === prev.surah.number &&
              a.numberInSurah === prev.numberInSurah
          ) || null
        );
      }
      return null;
    });
  }, [isRiwayahEdition, riwayahBundle, mushafEditionId, currentPage]);

  // Lazy-load @quran.ws/text (hafs.json) & warm neighbor pages cleanly in memory (Madinah image mode only)
  useEffect(() => {
    if (isShamarliEdition || isRiwayahEdition) {
      if (isShamarliEdition) {
        setPngLayoutState(null);
        setRenderedPage(null);
        if (!isTarteelMode) {
          setPageAyahs([]);
          setPageAyahsPageNum(currentPage);
        }
      }
      return;
    }

    let isCancelled = false;
    let preloadTimer: ReturnType<typeof setTimeout> | null = null;

    const loadCurrentAndPreloadNeighbors = async () => {
      const [pageObj, pngLayout] = await Promise.all([
        fetchAndCacheMushafPage(currentPage),
        fetchMadinahPngPageLayout(currentPage)
      ]);
      if (isCancelled || currentPageRef.current !== currentPage) return;

      let pngResolvedAyahs: PageAyah[] = [];
      if (pngLayout && pngLayout.verseKeys.length > 0) {
        pngResolvedAyahs = await getHafsAyahsByKeys(pngLayout.verseKeys);
        if (isCancelled || currentPageRef.current !== currentPage) return;
        if (pngResolvedAyahs.length > 0) {
          setPngLayoutState({
            page: currentPage,
            layout: pngLayout,
            ayahs: pngResolvedAyahs
          });
        }
      }

      if (pageObj && pageObj.ayahs.length > 0) {
        const ayahsList =
          pngResolvedAyahs.length > 0 ? pngResolvedAyahs : pageObj.ayahs;
        setRenderedPage(pageObj);
        setPageAyahs(pageObj.ayahs);
        setPageAyahsPageNum(currentPage);

        setSelectedAyah((prev) => {
          const target = pendingTargetRef.current;
          if (target && target.page === currentPage) {
            pendingTargetRef.current = null;
            if (target.position === 'first') return ayahsList[0] || null;
            if (target.position === 'last') return ayahsList[ayahsList.length - 1] || null;
            if (target.ayahNumberInSurah !== undefined) {
              return (
                ayahsList.find(
                  (a) =>
                    (target.surahNumber ? a.surah.number === target.surahNumber : true) &&
                    a.numberInSurah === target.ayahNumberInSurah
                ) || null
              );
            }
          }
          if (prev) {
            const updatedPrev = ayahsList.find(
              (a) =>
                a.surah.number === prev.surah.number &&
                a.numberInSurah === prev.numberInSurah
            );
            return updatedPrev || null;
          }
          return null;
        });
      }

      preloadTimer = setTimeout(() => {
        if (isCancelled || currentPageRef.current !== currentPage) return;
        if (currentPage < 604) {
          void fetchAndCacheMushafPage(currentPage + 1);
          void fetchMadinahPngPageLayout(currentPage + 1);
        }
        if (currentPage + 2 <= 604) void fetchAndCacheMushafPage(currentPage + 2);
        if (currentPage > 1) {
          void fetchAndCacheMushafPage(currentPage - 1);
          void fetchMadinahPngPageLayout(currentPage - 1);
        }
      }, 60);
    };

    void loadCurrentAndPreloadNeighbors();

    return () => {
      isCancelled = true;
      if (preloadTimer) {
        clearTimeout(preloadTimer);
      }
    };
  }, [currentPage, isShamarliEdition, isRiwayahEdition]);

  // Populate current Surah Ayahs for Tarteel mode when active in Shamarli edition
  useEffect(() => {
    if (!isShamarliEdition || !isTarteelMode) return;
    let cancelled = false;
    void getHafsSurahAyahs(currentSurahNumber).then((surahAyahs) => {
      if (cancelled || currentPageRef.current !== currentPage) return;
      const mapped: PageAyah[] = surahAyahs.map((a, idx) => ({
        number: idx + 1,
        numberInSurah: a.ayahNumber,
        text: a.text,
        juz: currentJuz,
        hizbQuarter: 0,
        surah: {
          number: currentSurahNumber,
          name: currentSurahName,
          englishName: canonicalSurahForPage.englishName
        }
      }));
      setPageAyahs(mapped);
      setPageAyahsPageNum(currentPage);
    });
    return () => {
      cancelled = true;
    };
  }, [
    isShamarliEdition,
    isTarteelMode,
    currentPage,
    currentSurahNumber,
    currentSurahName,
    currentJuz,
    canonicalSurahForPage.englishName
  ]);

  // ============================================================================
  // 3. INSTANT LIBRARY & TAFSIR LOADER (0ms Synchronous Cache Hit + On-Demand Fetch)
  // ============================================================================
  const loadLibraryData = useCallback(
    async (ayah: PageAyah, option: LinguisticOption) => {
      // 1. Check Synchronous Local Cache First (0ms — no spinner if already cached!)
      if (option.id === 'asbab') {
        const asbabText = getAsbabAlNuzul(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.surah.name
        );
        setLibraryIrabData(null);
        setLibraryContent(asbabText);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'irab') {
        const irabObj = getAyahIrab(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        setLibraryContent('');
        setLibraryIrabData(irabObj);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'maani') {
        const syncMaani = getCachedWordMeaningsSync(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        if (syncMaani) {
          setLibraryIrabData(null);
          setLibraryContent(syncMaani);
          setIsLoadingLibrary(false);
          return;
        }
        setIsLoadingLibrary(true);
        setLibraryIrabData(null);
        const text = await fetchWordMeanings(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.number,
          ayah.text,
          ayah.surah.name,
          currentPage
        );
        setLibraryContent(text);
        setIsLoadingLibrary(false);
        return;
      }

      const tafsirType = option.id as ClassicalTafsirType;
      const syncTafsir = getCachedTafsirSync(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah
      );
      if (syncTafsir) {
        setLibraryIrabData(null);
        setLibraryContent(syncTafsir);
        setIsLoadingLibrary(false);
        // Ensure rest of currentPage is preloaded in background for this Tafsir
        void preloadPageTafsir(tafsirType, currentPage);
        return;
      }

      // 2. Not in local cache yet -> fetch on-demand & cache page batch
      setIsLoadingLibrary(true);
      setLibraryIrabData(null);
      const tafsirText = await fetchClassicalTafsir(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah,
        ayah.number,
        currentPage
      );
      setLibraryContent(tafsirText);
      setIsLoadingLibrary(false);
    },
    [currentPage]
  );

  useEffect(() => {
    if (isLibraryOpen && selectedAyah) {
      void loadLibraryData(selectedAyah, activeLibraryTab);
    }
  }, [isLibraryOpen, selectedAyah, activeLibraryTab, loadLibraryData]);

  // Active Ayahs matching the displayed Madinah PNG (100% verbatim @quran.ws/text)
  const activePageAyahs = useMemo(() => {
    if (
      pngLayoutState &&
      pngLayoutState.page === currentPage &&
      pngLayoutState.ayahs.length > 0
    ) {
      return pngLayoutState.ayahs;
    }
    return pageAyahs;
  }, [pngLayoutState, currentPage, pageAyahs]);
  const activePageAyahsRef = useRef(activePageAyahs);
  activePageAyahsRef.current = activePageAyahs;

  // Step between Ayahs on the current page (used in Sheet Header & inside Library)
  const handleStepAyah = (direction: 'prev' | 'next') => {
    if (!selectedAyah || activePageAyahs.length === 0) return;
    const idx = activePageAyahs.findIndex(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah === selectedAyah.numberInSurah
    );
    if (direction === 'next') {
      if (idx >= 0 && idx < activePageAyahs.length - 1) {
        setSelectedAyah(activePageAyahs[idx + 1]);
      } else if (currentPage < activeMushafEdition.maxPage) {
        goToPage(currentPage + 1, undefined, undefined, 'first');
      }
    } else {
      if (idx > 0) {
        setSelectedAyah(activePageAyahs[idx - 1]);
      } else if (currentPage > activeMushafEdition.minPage) {
        goToPage(currentPage - 1, undefined, undefined, 'last');
      }
    }
  };

  // Play single Ayah (if reciter has EveryAyah folder) or seek to exact Ayah timestamp inside reciter's Surah MP3
  const handlePlayAyahAudio = async (
    ayah: PageAyah,
    customReciter?: Reciter,
    keepRange = false
  ): Promise<void> => {
    if (!activeMushafEditionRef.current.supportsAudioAndTarteel) {
      playRequestIdRef.current += 1;
      unifiedAudioEngine.stopSection('mushaf-ayah');
      activeAudioAyahRef.current = null;
      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
      return;
    }

    const reciterToUse = customReciter || selectedReciter;
    if (!keepRange) {
      setIsRangePlaying(false);
    }

    if (
      isPlayingAyahAudio &&
      playingAyahNumber === ayah.number &&
      !customReciter &&
      !keepRange
    ) {
      playRequestIdRef.current += 1;
      unifiedAudioEngine.stopSection('mushaf-ayah');
      activeAudioAyahRef.current = null;
      setIsPlayingAyahAudio(false);
      return;
    }

    const reqId = ++playRequestIdRef.current;
    if (!isSurahAvailableForReciter(reciterToUse, ayah.surah.number)) {
      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      showToast(`سورة ${ayah.surah.name} غير مسجلة بصوت القارئ ${reciterToUse.name}`);
      return;
    }

    const hasAyahAudio = reciterSupportsAyahByAyah(reciterToUse);

    if (!hasAyahAudio && !reciterToUse.server) {
      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      showToast('لا يتوفر تسجيل صوتي متاح لهذا القارئ حالياً');
      return;
    }

    setSelectedAyah(ayah);
    activeAudioAyahRef.current = ayah;
    setPlayingAyahNumber(ayah.number);
    setIsPlayingAyahAudio(true);
    lastTrackedAyahRef.current = `${ayah.surah.number}:${ayah.numberInSurah}`;
    try {
      localStorage.setItem(
        'tarjuman_mushaf_last_ayah_v1',
        JSON.stringify({
          page: currentPage,
          surah: ayah.surah.number,
          ayah: ayah.numberInSurah
        })
      );
    } catch {
      // ignore
    }

    if (hasAyahAudio) {
      playingAudioModeRef.current = 'ayah';
      activeSurahTimingsRef.current = null;
      const audioUrl = getReciterAyahOrSurahAudioUrl(
        reciterToUse,
        ayah.surah.number,
        ayah.numberInSurah
      );
      unifiedAudioEngine.playTrack(
        {
          id: `mushaf-ayah-${ayah.surah.number}-${ayah.numberInSurah}-${reciterToUse.id}`,
          section: 'mushaf-ayah',
          title: `سورة ${ayah.surah.name} — الآية ${toArabicDigits(ayah.numberInSurah)}`,
          reciterName: reciterToUse.name,
          surahOrDhikrName: ayah.surah.name,
          trackNumber: ayah.surah.number,
          primaryUrl: audioUrl
        },
        {
          onPlay: () => setIsPlayingAyahAudio(true),
          onPause: () => setIsPlayingAyahAudio(false),
          onEnded: () => handleAyahEndedRef.current(),
          onError: () => {
            setIsPlayingAyahAudio(false);
            setIsRangePlaying(false);
            activeAudioAyahRef.current = null;
            showToast('تعذّر تشغيل المقطع الصوتي حالياً، يرجى المحاولة مرة أخرى');
          },
          onSectionPreempted: () => {
            setIsPlayingAyahAudio(false);
            setIsRangePlaying(false);
            activeAudioAyahRef.current = null;
          }
        }
      );
      return;
    }

    // Full-Surah reciter: resolve exact Mp3Quran millisecond timing for the tapped Ayah
    playingAudioModeRef.current = 'surah';
    setIsRangePlaying(false);
    const audioUrl = getSurahAudioUrl(reciterToUse.server, ayah.surah.number);

    let timings = getCachedSurahAyahTimingsSync(
      reciterToUse.server,
      ayah.surah.number,
      reciterToUse.name
    );
    if (!timings) {
      timings = await getSurahAyahTimings(
        reciterToUse.server,
        ayah.surah.number,
        reciterToUse.name
      );
      if (playRequestIdRef.current !== reqId) return;
    }

    activeSurahTimingsRef.current = timings;
    const targetTiming = timings?.find((t) => t.ayah === ayah.numberInSurah) ?? null;

    let startTimeSeconds: number | undefined;
    let startTimeFraction: number | undefined;
    if (targetTiming) {
      // Exact millisecond start offset (if Ayah 1 has e.g. 2.16s after Basmalah or 0s if no Basmalah)
      startTimeSeconds = targetTiming.startSec;
    } else if (ayah.numberInSurah > 1) {
      const surahAyahs = await getHafsSurahAyahs(ayah.surah.number);
      if (playRequestIdRef.current !== reqId) return;
      startTimeFraction = findEstimatedAyahFraction(surahAyahs, ayah.numberInSurah);
    }

    if (ayah.numberInSurah > 1) {
      showToast(
        `تلاوة سورة ${ayah.surah.name} من الآية ${toArabicDigits(ayah.numberInSurah)} بصوت ${reciterToUse.name}`
      );
    } else {
      showToast(`تلاوة سورة ${ayah.surah.name} بصوت ${reciterToUse.name}`);
    }

    unifiedAudioEngine.playTrack(
      {
        id: `mushaf-surah-${ayah.surah.number}-${ayah.numberInSurah}-${reciterToUse.id}`,
        section: 'mushaf-ayah',
        title: `سورة ${ayah.surah.name} — الآية ${toArabicDigits(ayah.numberInSurah)}`,
        reciterName: reciterToUse.name,
        surahOrDhikrName: ayah.surah.name,
        trackNumber: ayah.surah.number,
        primaryUrl: audioUrl,
        startTimeSeconds,
        startTimeFraction
      },
      {
        onPlay: () => setIsPlayingAyahAudio(true),
        onPause: () => setIsPlayingAyahAudio(false),
        onTimeUpdate: (cur) => {
          if (playingAudioModeRef.current !== 'surah' || !activeSurahTimingsRef.current) return;
          if (targetTiming && cur < targetTiming.startSec - 0.6) return;
          const curAyahNum = findAyahAtTime(activeSurahTimingsRef.current, cur);
          if (!curAyahNum) return;
          const key = `${ayah.surah.number}:${curAyahNum}`;
          if (lastTrackedAyahRef.current !== key) {
            lastTrackedAyahRef.current = key;
          const matchedAyah = activePageAyahsRef.current.find(
              (a) => a.surah.number === ayah.surah.number && a.numberInSurah === curAyahNum
            );
            if (matchedAyah) {
            activeAudioAyahRef.current = matchedAyah;
              setSelectedAyah(matchedAyah);
              setPlayingAyahNumber(matchedAyah.number);
          } else {
            void getHafsSurahAyahs(ayah.surah.number).then(async (surahAyahs) => {
              if (
                playRequestIdRef.current !== reqId ||
                lastTrackedAyahRef.current !== key
              ) return;
              const surahMeta = SURAHS_LIST.find((s) => s.number === ayah.surah.number);
              const sourceAyah = surahAyahs[curAyahNum - 1];
              if (!sourceAyah || !surahMeta) return;
              const currentAyah: PageAyah = {
                number: sourceAyah.ayahNumber,
                numberInSurah: curAyahNum,
                text: sourceAyah.text,
                juz: ayah.juz,
                hizbQuarter: ayah.hizbQuarter,
                surah: {
                  number: surahMeta.number,
                  name: surahMeta.name,
                  englishName: surahMeta.englishName
                }
              };
              activeAudioAyahRef.current = currentAyah;
              setSelectedAyah(currentAyah);
              setPlayingAyahNumber(currentAyah.number);
              const activeEditionId = activeMushafEditionRef.current.id;
              let targetPage: number | null = null;
              if (activeEditionId === 'madinah') {
                targetPage = await getHafsAyahExactPageNumber(
                  currentAyah.surah.number,
                  currentAyah.numberInSurah
                );
              } else if (activeEditionId === 'shamarli') {
                const coords = shamarliCoords || await loadShamarliCoords();
                targetPage =
                  coords?.[String(currentAyah.surah.number)]?.[
                    currentAyah.numberInSurah - 1
                  ]?.[0] ?? null;
              }
              if (targetPage) {
                if (
                  targetPage !== currentPageRef.current &&
                  playRequestIdRef.current === reqId &&
                  lastTrackedAyahRef.current === key
                ) {
                  goToPage(targetPage, currentAyah.numberInSurah, currentAyah.surah.number);
                }
              }
            });
            }
            unifiedAudioEngine.updateActiveTrackMetadata({
              title: `سورة ${ayah.surah.name} — الآية ${toArabicDigits(curAyahNum)}`
            });
          }
        },
        onEnded: () => handleAyahEndedRef.current(),
        onError: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
          activeAudioAyahRef.current = null;
          showToast('تعذّر تشغيل المقطع الصوتي حالياً، يرجى المحاولة مرة أخرى');
        },
        onSectionPreempted: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
          activeAudioAyahRef.current = null;
        }
      }
    );
  };

  const handleAyahAudioEnded = async () => {
    if (playingAudioModeRef.current === 'surah') {
      setIsRangePlaying(false);
      setIsPlayingAyahAudio(false);
      activeAudioAyahRef.current = null;
      return;
    }
    if (isRangePlaying && playRangeQueueRef.current.length > 0) {
      const nextIndex = playRangeIndexRef.current + 1;
      if (nextIndex < playRangeQueueRef.current.length) {
        playRangeIndexRef.current = nextIndex;
        const nextAyah = playRangeQueueRef.current[nextIndex];
        setSelectedAyah(nextAyah);
        activeAudioAyahRef.current = nextAyah;
        handlePlayAyahAudio(nextAyah, undefined, true);
        return;
      } else if (playRangeRemainingRepeatsRef.current > 1) {
        playRangeRemainingRepeatsRef.current -= 1;
        playRangeIndexRef.current = 0;
        const firstAyah = playRangeQueueRef.current[0];
        setSelectedAyah(firstAyah);
        activeAudioAyahRef.current = firstAyah;
        handlePlayAyahAudio(firstAyah, undefined, true);
        return;
      }
    } else {
      const currentAyah = activeAudioAyahRef.current || selectedAyah;
      const surahMeta = currentAyah
        ? SURAHS_LIST.find((s) => s.number === currentAyah.surah.number)
        : undefined;
      if (currentAyah && surahMeta && currentAyah.numberInSurah < surahMeta.numberOfAyahs) {
        const requestId = playRequestIdRef.current;
        const nextNumber = currentAyah.numberInSurah + 1;
        const surahAyahs = await getHafsSurahAyahs(currentAyah.surah.number);
        if (playRequestIdRef.current !== requestId) return;
        const sourceAyah = surahAyahs[nextNumber - 1];
        if (sourceAyah) {
          const nextAyah: PageAyah = {
            ...currentAyah,
            number: sourceAyah.ayahNumber,
            numberInSurah: nextNumber,
            text: sourceAyah.text
          };
          setSelectedAyah(nextAyah);
          activeAudioAyahRef.current = nextAyah;
          setPlayingAyahNumber(nextAyah.number);
          const activeEditionId = activeMushafEditionRef.current.id;
          let targetPage: number | null = null;
          if (activeEditionId === 'madinah') {
            targetPage = await getHafsAyahExactPageNumber(
              nextAyah.surah.number,
              nextAyah.numberInSurah
            );
          } else if (activeEditionId === 'shamarli') {
            const coords = shamarliCoords || await loadShamarliCoords();
            targetPage =
              coords?.[String(nextAyah.surah.number)]?.[nextAyah.numberInSurah - 1]?.[0] ??
              null;
          }
          if (targetPage) {
            if (playRequestIdRef.current !== requestId) return;
            if (targetPage !== currentPageRef.current) {
              goToPage(targetPage, nextAyah.numberInSurah, nextAyah.surah.number);
            }
          }
          void handlePlayAyahAudio(nextAyah);
          return;
        }
      }
    }
    setIsRangePlaying(false);
    setIsPlayingAyahAudio(false);
    activeAudioAyahRef.current = null;
  };
  handleAyahEndedRef.current = handleAyahAudioEnded;

  const handleStartPlayUntil = () => {
    if (!activeMushafEditionRef.current.supportsAudioAndTarteel) {
      setIsPlayUntilOpen(false);
      setIsRangePlaying(false);
      showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
      return;
    }
    if (!selectedAyah || activePageAyahs.length === 0) return;
    if (!reciterSupportsAyahByAyah(selectedReciter)) {
      setIsPlayUntilOpen(false);
      handlePlayAyahAudio(selectedAyah, selectedReciter, false);
      return;
    }
    const sameSurahAyahs = activePageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= selectedAyah.numberInSurah &&
        a.numberInSurah <= playUntilEndAyahNum
    );
    const queue = sameSurahAyahs.length > 0 ? sameSurahAyahs : [selectedAyah];
    playRangeQueueRef.current = queue;
    playRangeIndexRef.current = 0;
    playRangeRemainingRepeatsRef.current = playRangeRepeatCount;
    setIsRangePlaying(true);
    setIsPlayUntilOpen(false);
    handlePlayAyahAudio(queue[0], undefined, true);
    showToast(
      `تشغيل من ${selectedAyah.surah.name}: ${toArabicDigits(
        queue[0].numberInSurah
      )} إلى ${toArabicDigits(queue[queue.length - 1].numberInSurah)}`
    );
  };

  // Build canonical clean formatted Ayah share string (uses active Riwayah ayah count & name when in Riwayat mode)
  const buildAyahCopyShareText = useCallback(
    (ayah: PageAyah, withTashkeel = true): string => {
      const ed = activeMushafEditionRef.current;
      if (ed.kind === 'riwayah') {
        const meta = getLocalizedMushafEditionMeta(ed, 'ar');
        const cleaned = stripTrailingAyahEndMark(ayah.text);
        const body = withTashkeel ? cleaned : stripArabicTashkeel(cleaned);
        return formatRiwayahAyahReferenceText({
          ayahText: body,
          surahName: ayah.surah.name,
          ayahNumberInSurah: ayah.numberInSurah,
          riwayahName: meta.shortName,
          arabicAyahNum: toArabicDigits(ayah.numberInSurah),
          appUrl: APP_OFFICIAL_URL
        });
      }
      const rawText = withTashkeel ? ayah.text : stripArabicTashkeel(ayah.text);
      return appendOfficialBrandStamp(
        `﴿${rawText}﴾\n[${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}]`
      );
    },
    []
  );

  // Copy Ayah with or without Tashkeel (with official app stamp & active Riwayah attribution)
  const handleCopyAyah = (ayah: PageAyah, withTashkeel = true) => {
    const formatted = buildAyahCopyShareText(ayah, withTashkeel);
    void copyTextToClipboardSafe(formatted);
    showToast(
      withTashkeel
        ? 'تم نسخ الآية بالتشكيل مع ختم تطبيق ترجمان القرآن'
        : 'تم نسخ الآية بدون تشكيل مع ختم تطبيق ترجمان القرآن'
    );
  };

  const handleTextShareSelectedAyah = useCallback(
    async (ayah: PageAyah) => {
      const formatted = buildAyahCopyShareText(ayah, true);
      const res = await shareTextWithBrandFallback({
        title: `سورة ${ayah.surah.name} — الآية ${toArabicDigits(ayah.numberInSurah)}`,
        text: formatted
      });
      if (res.copied) {
        showToast('تم نسخ المشاركة النصية للآية مع ختم تطبيق ترجمان القرآن');
      } else if (res.shared) {
        showToast('تمت المشاركة بنجاح');
      }
    },
    [buildAyahCopyShareText, showToast]
  );

  // Save/Set one of the 3 colored bookmarks (الأحمر، الأخضر، الأزرق)
  const handleSetColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const updated: BookmarkRecord = {
      ...bookmarks[color],
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate()
    };

    const nextPrimary = {
      ...bookmarks,
      [color]: updated
    };
    persistBookmarks(nextPrimary, customBookmarks);
    showToast(
      `تم حفظ ${updated.title} عند ${updated.surahName}: ${toArabicDigits(
        updated.ayahNumberInSurah
      )} - الصفحة ${toArabicDigits(currentPage)}`
    );
  };

  const handleClearColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const cleared: BookmarkRecord = {
      ...bookmarks[color],
      page: 0,
      ayahNumberInSurah: 0,
      surahNumber: 0,
      surahName: 'غير محدد',
      dateStr: '—'
    };
    persistBookmarks({ ...bookmarks, [color]: cleared }, customBookmarks);
    showToast(`تم تفريغ موضع ${bookmarks[color].title}`);
  };

  const handleCreateCustomBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const title = newBookmarkTitle.trim() || `فاصل قراءة (${customBookmarks.length + 1})`;
    const colorHex =
      newBookmarkColor === 'red'
        ? '#d92d20'
        : newBookmarkColor === 'blue'
        ? '#2563eb'
        : '#1b8a4e';
    const created: BookmarkRecord = {
      id: `custom-${Date.now()}`,
      colorType: newBookmarkColor,
      title,
      colorHex,
      bgClass: 'bg-emerald-500/20',
      borderClass: 'border-emerald-500',
      textClass: 'text-emerald-600',
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate(),
      isCustom: true
    };
    const nextCustom = [created, ...customBookmarks];
    persistBookmarks(bookmarks, nextCustom);
    setNewBookmarkTitle('');
    showToast(`تم إنشاء الفاصل «${title}» في الصفحة ${toArabicDigits(currentPage)}`);
  };

  const handleJumpToBookmark = (bm: BookmarkRecord) => {
    if (!bm.page || bm.page < 1) {
      showToast('هذا الفاصل غير محفوظ في صفحة بعد، اضغط حفظ لتثبيته');
      return;
    }
    setIsBookmarksSheetOpen(false);
    setIsAyahSheetOpen(false);
    goToPage(bm.page, bm.ayahNumberInSurah, bm.surahNumber);
    showToast(
      `الانتقال إلى ${bm.title}: ${bm.surahName} (${toArabicDigits(
        bm.ayahNumberInSurah
      )}) - ص ${toArabicDigits(bm.page)}`
    );
  };

  // Open Verse Share Modal: Video+Text when audio is supported (Madinah/Shamarli/Hafs), Clean Text Share for the other 6 Riwayat
  const handleOpenShareDialog = () => {
    if (!selectedAyah) return;
    if (!activeMushafEdition.supportsAudioAndTarteel) {
      setIsRiwayahTextShareOpen(true);
      return;
    }
    setIsRiwayahTextShareOpen(true); // المشاركة المسموعة والتصاميم انتقلت إلى مستودع التصميم في الرئيسية
  };

  // ============================================================================
  // 4. DIRECT DOM AYAH SELECTION & CONTINUOUS TOUCH/SWIPE NAVIGATION ENGINE
  // ============================================================================
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageContentRef = useRef<HTMLDivElement | null>(null);
  const riwayatPageContainerRef = useRef<HTMLDivElement | null>(null);
  const riwayatLinesRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchLastX = useRef<number | null>(null);
  const touchLastY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const touchMaxDistanceRef = useRef<number>(0);
  const lastSwipeTimeRef = useRef<number>(0);
  const lastFlipTimeRef = useRef<number>(0);
  const lastTouchTapTimeRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);

  // Auto-fit exact 15 Madinah Mushaf rows to maximize KFGQPC font size with ZERO scroll and ZERO clipping (horizontally & vertically)
  const runAutoFitMushafPage = useCallback(() => {
    const container = scrollContainerRef.current;
    const content = pageContentRef.current;
    if (!container || !content) return;
    if (!renderedPage || renderedPage.page !== currentPage || renderedPage.rows.length === 0) return;

    const availHeight = container.clientHeight;
    const availWidth = container.clientWidth;
    if (availHeight < 120 || availWidth < 120) return;

    const surahHeaderCount = renderedPage.rows.filter((r) => r.type === 'surah-header').length;
    const defaultCompact: 0 | 1 | 2 =
      surahHeaderCount >= 3 ? 2 : surahHeaderCount === 2 ? 1 : 0;

    // Maximize KFGQPC font size cleanly inside the original Ruh wa Raihan frame with zero overlap
    const maxFont = currentPage <= 2 ? 46 : Math.min(42, Math.max(32, availWidth * 0.095));
    const minFont = 13.5;

    const lineEls = Array.from(
      content.querySelectorAll<HTMLElement>('[data-mushaf-line-row="true"]')
    );
    const allRowEls = Array.from(content.children) as HTMLElement[];

    const computeLineHeight = (fs: number): number => {
      if (currentPage <= 2) return 1.72;
      return fs >= 28 ? 1.38 : fs >= 22 ? 1.42 : 1.46;
    };

    const applyMeasure = (fs: number) => {
      const lh = computeLineHeight(fs);
      content.style.setProperty('--mushaf-fs', `${fs.toFixed(2)}px`);
      content.style.setProperty('--mushaf-basmalah-fs', `${Math.max(16, fs * 0.96).toFixed(2)}px`);
      content.style.setProperty('--mushaf-lh', String(lh));
      return lh;
    };

    const fitsContainer = (fs: number): boolean => {
      // 1) Vertical fit: sum actual row heights + clean inter-row breathing room so tall diacritics never overlap or clip
      let totalRowsH = 0;
      for (const rowEl of allRowEls) {
        totalRowsH += rowEl.getBoundingClientRect().height;
      }
      const minVerticalAir = Math.max(12, allRowEls.length * 1.4);
      if (totalRowsH + minVerticalAir > availHeight) return false;

      // 2) Horizontal fit: guarantee crisp non-overlapping word separation while maximizing KFGQPC font size
      const minWordGap = Math.max(2.6, fs * 0.14);
      for (const el of lineEls) {
        const rowW = el.clientWidth;
        if (rowW <= 0) continue;
        if (el.children.length > 0) {
          let kidsW = 0;
          for (let i = 0; i < el.children.length; i++) {
            kidsW += el.children[i].getBoundingClientRect().width;
          }
          const requiredW = kidsW + Math.max(0, el.children.length - 1) * minWordGap;
          if (requiredW > rowW - 1.5) return false;
        } else if (el.scrollWidth > rowW + 1) {
          return false;
        }
      }
      return true;
    };

    let lo = minFont;
    let hi = maxFont;
    let bestFs = minFont;
    let bestLh = computeLineHeight(minFont);

    for (let iter = 0; iter < 15; iter++) {
      const mid = (lo + hi) / 2;
      const lh = applyMeasure(mid);
      if (fitsContainer(mid)) {
        bestFs = mid;
        bestLh = lh;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    // Small 0.35px subpixel margin so glyph ascenders/descenders never clip or touch
    const safeFs = Math.max(minFont, Number((bestFs - 0.35).toFixed(2)));
    const safeLh = applyMeasure(safeFs);
    const nextCompact: 0 | 1 | 2 =
      defaultCompact === 2 ? 2 : safeFs < 18 ? 2 : safeFs < 21 ? (Math.max(defaultCompact, 1) as 0 | 1 | 2) : defaultCompact;

    setFittedLayout((prev) => {
      if (
        Math.abs(prev.fontSize - safeFs) < 0.15 &&
        Math.abs(prev.lineHeight - safeLh) < 0.02 &&
        prev.compactLevel === nextCompact
      ) {
        return prev;
      }
      return { fontSize: safeFs, lineHeight: safeLh, compactLevel: nextCompact };
    });
  }, [currentPage, renderedPage]);

  useLayoutEffect(() => {
    runAutoFitMushafPage();
  }, [runAutoFitMushafPage, isUthmaniFontReady, isControlsVisible, isTarteelMode]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    let rafId = 0;
    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => runAutoFitMushafPage());
    };
    const ro = new ResizeObserver(scheduleFit);
    ro.observe(container);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(scheduleFit).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [runAutoFitMushafPage]);

  // Auto-fit King Fahd Complex 7 Riwayat pages to maximize font size & fill the available safe viewport
  // between the permanently visible bars (~2px margin per side) with zero wrapping, zero clipping, and zero scroll.
  const runAutoFitRiwayahPage = useCallback(() => {
    if (!isRiwayahEdition || riwayahLoadStatus !== 'loaded') return;
    const container = riwayatPageContainerRef.current;
    const linesEl = riwayatLinesRef.current;
    if (!container || !linesEl || !currentRiwayahPage || currentRiwayahPage.lines.length === 0) {
      return;
    }

    const availHeight = container.clientHeight;
    const availWidth = container.clientWidth;
    if (availHeight < 120 || availWidth < 120) return;

    const csContainer = window.getComputedStyle(container);
    const cPadL = parseFloat(csContainer.paddingLeft) || 0;
    const cPadR = parseFloat(csContainer.paddingRight) || 0;
    const cPadT = parseFloat(csContainer.paddingTop) || 0;
    const cPadB = parseFloat(csContainer.paddingBottom) || 0;
    const usableHeight = Math.max(80, availHeight - cPadT - cPadB);
    const usableWidth = Math.max(80, availWidth - cPadL - cPadR);

    const surahCount = currentRiwayahPage.lines.filter((l) => l.kind === 'surah').length;
    const defaultCompact: 0 | 1 | 2 = surahCount >= 3 ? 2 : surahCount === 2 ? 1 : 0;

    const textLineEls = Array.from(
      linesEl.querySelectorAll<HTMLElement>('[data-riwayah-text-line="true"]')
    );
    const allRowEls = Array.from(linesEl.children) as HTMLElement[];

    const isShortPage = currentRiwayahPage.lines.length < 10;
    const maxFont = isShortPage
      ? Math.min(54, Math.max(30, usableWidth * 0.14))
      : Math.min(48, Math.max(30, usableWidth * 0.125));
    const minFont = 8;

    const computeLh = (fs: number) => {
      if (isShortPage) return 1.56;
      return fs >= 28 ? 1.32 : fs >= 22 ? 1.36 : fs >= 16 ? 1.44 : 1.50;
    };

    const applyRiwayahVars = (fs: number) => {
      const lh = computeLh(fs);
      linesEl.style.setProperty('--riwayah-fs', `${fs.toFixed(2)}px`);
      linesEl.style.setProperty('--riwayah-basmalah-fs', `${Math.max(minFont, fs * 0.94).toFixed(2)}px`);
      linesEl.style.setProperty('--riwayah-lh', String(lh));
      return lh;
    };

    const hasAnyHorizontalOverflow = (el: HTMLElement): boolean => {
      if (el.scrollWidth > el.clientWidth + 0.5) return true;
      const containerRect = container.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const rangeRect = range.getBoundingClientRect();
      if (rangeRect.width > 0) {
        if (
          rangeRect.left < containerRect.left + 0.5 ||
          rangeRect.right > containerRect.right - 0.5
        ) {
          return true;
        }
      }
      return false;
    };

    const measureTotalRowsHeight = (fs: number, lh: number): { totalH: number; wrapped: boolean } => {
      let totalRowsH = 0;
      const singleLineCeiling = fs * lh * 1.68;
      for (const rowEl of allRowEls) {
        const h = rowEl.getBoundingClientRect().height;
        totalRowsH += h;
        if (rowEl.getAttribute('data-riwayah-text-line') === 'true' && h > singleLineCeiling) {
          return { totalH: totalRowsH, wrapped: true };
        }
      }
      return { totalH: totalRowsH, wrapped: false };
    };

    const fitsRiwayahContainer = (fs: number, lh: number): boolean => {
      // 1) Intrinsic single-line width + Range edge-bound checks (~2px container safe margin per side)
      for (const el of textLineEls) {
        const cw = el.clientWidth;
        if (cw <= 0) continue;
        const prevWs = el.style.whiteSpace;
        const prevW = el.style.width;
        el.style.whiteSpace = 'nowrap';
        el.style.width = 'max-content';
        const intrinsicWidth = el.getBoundingClientRect().width;
        el.style.width = prevW;
        el.style.whiteSpace = prevWs;
        if (intrinsicWidth > cw - 0.5) return false;
        if (hasAnyHorizontalOverflow(el)) return false;
      }

      // 2) Confirm zero soft line wrapping + total row height fits comfortably inside usableHeight
      const { totalH, wrapped } = measureTotalRowsHeight(fs, lh);
      if (wrapped) return false;
      const minVerticalGap = Math.max(4, (allRowEls.length - 1) * 0.5);
      return totalH + minVerticalGap <= usableHeight;
    };

    // Temporarily clear inline gap while measuring intrinsic height
    linesEl.style.gap = '';

    let lo = minFont;
    let hi = maxFont;
    let bestFs = minFont;

    for (let iter = 0; iter < 16; iter++) {
      const mid = (lo + hi) / 2;
      const lh = applyRiwayahVars(mid);
      if (fitsRiwayahContainer(mid, lh)) {
        bestFs = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    let safeFs = Math.max(minFont, Number((bestFs - 0.2).toFixed(2)));
    let safeLh = applyRiwayahVars(safeFs);
    // Final post-fit safety guard: step down if any line still overflows on either side or vertically
    while (safeFs > minFont) {
      const hOverflow = textLineEls.some((el) => hasAnyHorizontalOverflow(el));
      const { totalH, wrapped } = measureTotalRowsHeight(safeFs, safeLh);
      const vOverflow = wrapped || totalH > usableHeight;
      if (!hOverflow && !vOverflow) break;
      safeFs = Math.max(minFont, Number((safeFs - 0.2).toFixed(2)));
      safeLh = applyRiwayahVars(safeFs);
    }

    // Vertical distribution:
    // - Full pages (>=10 lines): justify-between spans line 1 top to last line bottom (touching ~2px bounds)
    // - Short pages (<10 lines, e.g. p1/p2/surah-ends): cap inter-line gap to prevent distorted spacing
    if (isShortPage) {
      const { totalH } = measureTotalRowsHeight(safeFs, safeLh);
      const remaining = Math.max(0, usableHeight - totalH);
      const cappedGap = Math.min(18, Math.max(4, Math.floor(remaining / (allRowEls.length + 1))));
      linesEl.style.gap = `${cappedGap}px`;
    } else {
      linesEl.style.gap = '';
    }

    const nextCompact: 0 | 1 | 2 =
      defaultCompact === 2
        ? 2
        : safeFs < 17.5
        ? 2
        : safeFs < 20.5
        ? (Math.max(defaultCompact, 1) as 0 | 1 | 2)
        : defaultCompact;

    setRiwayahCompactLevel((prev) => (prev === nextCompact ? prev : nextCompact));
  }, [isRiwayahEdition, riwayahLoadStatus, currentRiwayahPage, currentPage]);

  useLayoutEffect(() => {
    runAutoFitRiwayahPage();
  }, [runAutoFitRiwayahPage, isControlsVisible, isTarteelMode]);

  useEffect(() => {
    if (!isRiwayahEdition || riwayahLoadStatus !== 'loaded') return;
    const container = riwayatPageContainerRef.current;
    if (!container) return;
    let rafId = 0;
    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => runAutoFitRiwayahPage());
    };
    const ro = new ResizeObserver(scheduleFit);
    ro.observe(container);
    const fontsSet = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fontsSet?.ready) {
      fontsSet.ready.then(scheduleFit).catch(() => {});
    }
    fontsSet?.addEventListener?.('loadingdone', scheduleFit);
    window.addEventListener('resize', scheduleFit);
    window.addEventListener('orientationchange', scheduleFit);
    window.visualViewport?.addEventListener('resize', scheduleFit);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      fontsSet?.removeEventListener?.('loadingdone', scheduleFit);
      window.removeEventListener('resize', scheduleFit);
      window.removeEventListener('orientationchange', scheduleFit);
      window.visualViewport?.removeEventListener('resize', scheduleFit);
    };
  }, [isRiwayahEdition, riwayahLoadStatus, runAutoFitRiwayahPage]);

  // Register a single non-passive touchmove listener on the Mushaf viewport so horizontal swipe
  // page-flip gestures lock smoothly on mobile browsers without disrupting vertical scroll.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onNativeTouchMove = (ev: TouchEvent) => {
      if (ev.touches.length === 1 && touchStartX.current !== null && touchStartY.current !== null) {
        touchLastX.current = ev.touches[0].clientX;
        touchLastY.current = ev.touches[0].clientY;
        const dx = touchLastX.current - touchStartX.current;
        const dy = touchLastY.current - touchStartY.current;
        const dist = Math.hypot(dx, dy);
        if (dist > touchMaxDistanceRef.current) {
          touchMaxDistanceRef.current = dist;
        }
        if (ev.cancelable && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
          ev.preventDefault();
        }
      }
    };
    el.addEventListener('touchmove', onNativeTouchMove, { passive: false });
    return () => {
      el.removeEventListener('touchmove', onNativeTouchMove);
    };
  }, []);

  // Reset touch/pointer tracking whenever any modal opens or closes so touch state is always fresh
  useEffect(() => {
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
    activePointerIdRef.current = null;
  }, [
    isLibraryOpen,
    isBookmarksSheetOpen,
    isFavoritesModalOpen,
    isAudioRecitersOpen,
    isSurahModalOpen,
    isJuzModalOpen,
    isJumpModalOpen,
    isImageCardModalOpen,
    isPlayUntilOpen,
    isNotesOpen,
    isMushafThemeModalOpen,
    isIndexNavModalOpen
  ]);

  const handleSelectAyahAndOpenSheet = useCallback(
    (ayah: PageAyah) => {
      setSelectedAyah(ayah);
      setSheetDragOffsetY(0);
      setIsAyahSheetOpen(true);
      try {
        localStorage.setItem(
          'tarjuman_mushaf_last_ayah_v1',
          JSON.stringify({
            page: currentPageRef.current,
            surah: ayah.surah.number,
            ayah: ayah.numberInSurah,
            surahName: ayah.surah.name,
            text: ayah.text
          })
        );
      } catch {
        // ignore
      }
      void preloadPageTafsir('muyassar', currentPageRef.current);
    },
    []
  );

  /**
   * Unified 0ms Page Tap / Press Resolver:
   * - If an Ayah region ([data-verse-key]) is tapped -> open Ayah sheet WITHOUT toggling integrated bars.
   * - Empty page taps never change bar visibility.
   */
  const handlePageTapAtClientCoords = useCallback(
    (clientX: number, clientY: number, directTarget?: HTMLElement | null) => {
      if (
        directTarget &&
        directTarget.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
      ) {
        return;
      }

      const hitEl = (directTarget?.closest?.('[data-verse-key], [data-riwayah-verse-key]') ||
        document
          .elementFromPoint(clientX, clientY)
          ?.closest?.('[data-verse-key], [data-riwayah-verse-key]')) as HTMLElement | null;

      if (hitEl && activePageAyahs.length > 0) {
        const verseKey =
          hitEl.getAttribute('data-riwayah-verse-key') || hitEl.getAttribute('data-verse-key');
        const hitAyah = activePageAyahs.find(
          (a) => `${a.surah.number}:${a.numberInSurah}` === verseKey
        );
        if (hitAyah) {
          if (
            selectedAyah &&
            selectedAyah.surah.number === hitAyah.surah.number &&
            selectedAyah.numberInSurah === hitAyah.numberInSurah
          ) {
            if (isAyahSheetOpen) {
              setIsAyahSheetOpen(false);
              setSheetExpanded(false);
              setSelectedAyah(null);
            } else {
              setIsAyahSheetOpen(true);
            }
          } else {
            handleSelectAyahAndOpenSheet(hitAyah);
          }
          return;
        }
      }

      if (canToggleMushafControls) {
        toggleControls(!isControlsVisible);
      }
    },
    [
      activePageAyahs,
      handleSelectAyahAndOpenSheet,
      isAyahSheetOpen,
      selectedAyah,
      canToggleMushafControls,
      isControlsVisible,
      toggleControls
    ]
  );

  /**
   * Single-page flip helper with a minimal 50ms duplicate-event guard so overlapping touch+pointer events
   * never skip 2 pages, while allowing continuous rapid flipping across both Mushafs within bounds.
   */
  const executeSwipeGesture = useCallback(
    (deltaX: number, deltaY: number) => {
      const now = Date.now();
      const activePage = currentPageRef.current;

      // Horizontal swipe: Page Flip
      // deltaX > 0: finger moved to the RIGHT (next page)
      // deltaX < 0: finger moved to the LEFT (previous page)
      if (Math.abs(deltaX) > 28 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
        lastSwipeTimeRef.current = now;
        if (now - lastFlipTimeRef.current < 50) return true;
        lastFlipTimeRef.current = now;

        if (deltaX > 0) {
          if (activePage < activeMushafEditionRef.current.maxPage) goToPage(activePage + 1);
        } else {
          if (activePage > activeMushafEditionRef.current.minPage) goToPage(activePage - 1);
        }
        return true;
      }

      return false;
    },
    [goToPage]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl &&
      targetEl.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const clientX = e.touches[0].clientX;
    const clientY = e.touches[0].clientY;
    touchStartX.current = clientX;
    touchStartY.current = clientY;
    touchLastX.current = clientX;
    touchLastY.current = clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    if (touchStartX.current !== null && touchStartY.current !== null && e.touches.length === 1) {
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      touchLastX.current = curX;
      touchLastY.current = curY;
      const dx = curX - touchStartX.current;
      const dy = curY - touchStartY.current;
      const dist = Math.hypot(dx, dy);
      if (dist > touchMaxDistanceRef.current) {
        touchMaxDistanceRef.current = dist;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) {
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
    const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
    const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
    const deltaX = endX - touchStartX.current;
    const deltaY = endY - (touchStartY.current ?? endY);
    const maxMove = Math.max(touchMaxDistanceRef.current, Math.hypot(deltaX, deltaY));
    const elapsed = Date.now() - touchStartTime.current;

    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;

    const didSwipe = executeSwipeGesture(deltaX, deltaY);
    if (!didSwipe && maxMove <= 20 && elapsed < 700) {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        targetEl.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
      ) {
        return;
      }
      lastTouchTapTimeRef.current = Date.now();
      handlePageTapAtClientCoords(endX, endY, targetEl);
    }
  };

  const handleTouchCancel = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
      const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
      const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
      const deltaX = endX - touchStartX.current;
      const deltaY = endY - (touchStartY.current ?? endY);
      executeSwipeGesture(deltaX, deltaY);
    }
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
  };

  // Pointer fallback for mouse/pen/hybrid dragging (ignores native touch pointers when touch handlers already ran)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (e.button !== 0) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl &&
      targetEl.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
    ) {
      return;
    }
    activePointerIdRef.current = e.pointerId;
    touchStartX.current = e.clientX;
    touchStartY.current = e.clientY;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null || touchStartY.current === null) return;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
    const dist = Math.hypot(e.clientX - touchStartX.current, e.clientY - touchStartY.current);
    if (dist > touchMaxDistanceRef.current) {
      touchMaxDistanceRef.current = dist;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) {
      activePointerIdRef.current = null;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const deltaX = e.clientX - touchStartX.current;
    const deltaY = e.clientY - (touchStartY.current ?? e.clientY);
    const maxMove = Math.max(touchMaxDistanceRef.current, Math.hypot(deltaX, deltaY));
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;

    const didSwipe = executeSwipeGesture(deltaX, deltaY);
    if (!didSwipe && maxMove > 14) {
      // Suppress synthetic onClick after an aborted drag
      lastSwipeTimeRef.current = Date.now();
    }
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current === e.pointerId && touchStartX.current !== null) {
      const endX = touchLastX.current ?? e.clientX;
      const endY = touchLastY.current ?? e.clientY;
      executeSwipeGesture(endX - touchStartX.current, endY - (touchStartY.current ?? endY));
    }
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
  };

  // Bottom Sheet Drag Handlers (سحب اللوحة لأعلى لتوسيعها أو لأسفل لإغلاقها بسلاسة)
  const handleSheetDragStart = (clientY: number) => {
    sheetDragStartYRef.current = clientY;
    sheetStartExpandedRef.current = sheetExpanded;
  };

  const handleSheetDragMove = (clientY: number) => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = clientY - sheetDragStartYRef.current;
    setSheetDragOffsetY(deltaY);
  };

  const handleSheetDragEnd = () => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = sheetDragOffsetY;
    sheetDragStartYRef.current = null;
    setSheetDragOffsetY(0);

    if (deltaY < -50) {
      setSheetExpanded(true);
    } else if (deltaY > 60) {
      if (sheetStartExpandedRef.current) {
        if (deltaY > 165) {
          setIsAyahSheetOpen(false);
          setSheetExpanded(false);
        } else {
          setSheetExpanded(false);
        }
      } else {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
    }
  };

  // Jump to specific page input submit
  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpInputValue, 10);
    const { minPage, maxPage } = activeMushafEdition;
    if (!isNaN(p) && p >= minPage && p <= maxPage) {
      goToPage(p);
      setIsJumpModalOpen(false);
      setJumpInputValue('');
    } else {
      showToast(
        `يرجى إدخال رقم صفحة صحيح بين ${toArabicDigits(minPage)} و ${toArabicDigits(maxPage)}`
      );
    }
  };

  // Active selected verseKey (highlight stays visible when an Ayah is selected or playing)
  const selectedVerseKey = selectedAyah
    ? `${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`
    : '';
  const isHighlightVisible = Boolean(
    selectedAyah && (isAyahSheetOpen || isPlayingAyahAudio || selectedVerseKey)
  );

  // PNG-aligned interactive ayah regions (Madinah only): exact 1405 AH Madinah PNG line geometry + @quran.ws/text fallback
  const pngOverlaySegments = useMemo(() => {
    if (isShamarliEdition) return [];
    if (pngLayoutState && pngLayoutState.page === currentPage) {
      const exact = computePngSegmentsFromMadinahLayout(
        currentPage,
        pngLayoutState.layout,
        activePageAyahs
      );
      if (exact.length > 0) return exact;
    }
    return computePngAyahOverlaySegments(currentPage, renderedPage, activePageAyahs);
  }, [isShamarliEdition, currentPage, pngLayoutState, renderedPage, activePageAyahs]);

  // Smoothly keep the actively playing / selected Ayah in view inside the Mushaf text frame
  useEffect(() => {
    if (!selectedVerseKey || (!isPlayingAyahAudio && !isAyahSheetOpen)) return;
    const container = pageBoxRef.current;
    if (!container) return;
    const el = container.querySelector(
      `[data-verse-key="${selectedVerseKey}"], [data-riwayah-verse-key="${selectedVerseKey}"]`
    ) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [selectedVerseKey, isPlayingAyahAudio, isAyahSheetOpen, currentPage]);

  const isSelectedAyahFavorited = selectedAyah
    ? Boolean(favoriteAyahs[getAyahKey(selectedAyah)])
    : false;
  const selectedAyahSavedNote = selectedAyah ? ayahNotes[getAyahKey(selectedAyah)] : undefined;

  // Ayahs of the active Surah on the current page (for Share & Play Until selectors)
  const currentSurahAyahsOnPage = selectedAyah
    ? activePageAyahs.filter((a) => a.surah.number === selectedAyah.surah.number)
    : activePageAyahs;

  const pageCrop = useMemo(
    () => getMushafPageCrop(mushafEditionId, currentPage),
    [mushafEditionId, currentPage]
  );
  const shamarliHighlightSegments = useMemo(() => {
    if (!isShamarliEdition || !selectedAyah || !shamarliCoords) return [];
    return computeShamarliCropSegments(
      shamarliCoords,
      selectedAyah.surah.number,
      selectedAyah.numberInSurah,
      selectedAyah.numberInSurah
    ).filter((segment) => segment.page === currentPage);
  }, [isShamarliEdition, selectedAyah, shamarliCoords, currentPage]);
  const croppedAspectWidth = activeMushafEdition.aspectWidth * (pageCrop.keptWidthPct / 100);
  const croppedAspectHeight = activeMushafEdition.aspectHeight * (pageCrop.keptHeightPct / 100);

  return (
    <div
      ref={mushafRootRef}
      dir="rtl"
      data-preserve-dir="true"
      data-mushaf-root="true"
      data-mushaf-theme={mushafThemeId}
      data-mushaf-edition={mushafEditionId}
      onDoubleClick={(e) => e.preventDefault()}
      style={{
        ...mushafThemeVars,
        height: '100dvh',
        minHeight: '100dvh',
        boxSizing: 'border-box',
        touchAction: 'manipulation',
        backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
        color: 'var(--mushaf-ink, #16120C)'
      }}
      className="fixed inset-0 h-[100dvh] z-30 flex flex-col justify-between overflow-hidden select-none transition-colors duration-200"
    >
      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed top-[calc(3.75rem+env(safe-area-inset-top,0px))] left-1/2 transform -translate-x-1/2 z-[80] bg-[#1f2421]/95 text-[#f7f6f2] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-[13.5px] font-bold pointer-events-none">
          <Check className="w-4 h-4 text-[#22a05b]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =====================================================================
          UNIFIED FULL-SCREEN MUSHAF VIEWPORT FOR ALL EDITIONS
          - On open: both bars are visible
          - Android Back toggles the bars only for Madinah and Shamarli
          - Double tap: never triggers zoom
         ===================================================================== */}
      <div
        ref={viewportRef}
        data-no-dom-translate="true"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onDoubleClick={(e) => e.preventDefault()}
        onClick={(e) => {
          if (isTarteelMode) return;
          const now = Date.now();
          if (
            now - lastSwipeTimeRef.current < 360 ||
            now - lastTouchTapTimeRef.current < 480
          ) {
            return;
          }
          handlePageTapAtClientCoords(e.clientX, e.clientY, e.target as HTMLElement | null);
        }}
        style={{
          touchAction: 'pan-y',
          overscrollBehaviorX: 'contain',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
          color: 'var(--mushaf-ink, #16120C)'
        }}
        className={`relative flex-1 min-h-0 w-full flex flex-col items-center justify-between overflow-hidden transition-colors duration-200 ${
          isControlsVisible ? '' : 'pt-[var(--tj-safe-top)] pb-[var(--tj-safe-bottom)]'
        }`}
      >
        <UnifiedMushafChrome
          isControlsVisible={isControlsVisible}
          juzLabel={currentJuzVerbal}
          surahNumber={currentSurahNumber}
          surahName={currentSurahName}
          hizbNumberLabel={currentHizbQuarterDisplay.englishHizbStr}
          hizbFullLabel={currentHizbQuarterDisplay.fullLabel}
          pageNumber={currentPage}
          pageNumberLabel={toWesternPageNumber(
            currentPage,
            activeMushafEdition.minPage,
            activeMushafEdition.maxPage
          )}
          isTarteelMode={isTarteelMode}
          supportsAudioAndTarteel={activeMushafEdition.supportsAudioAndTarteel}
          tightPagePadding={isRiwayahEdition || isShamarliEdition || mushafEditionId === 'madinah'}
          pageBoxRef={pageBoxRef}
          onOpenJuz={() => {
            setJuzModalTab('juz');
            setIsJuzModalOpen(true);
          }}
          onOpenSurah={() => setIsSurahModalOpen(true)}
          onOpenHizb={() => {
            setJuzModalTab('hizb');
            setIsJuzModalOpen(true);
          }}
          onOpenReason={() => openSurahScholarlyModal(currentSurahNumber, 'reason')}
          onOpenVirtue={() => openSurahScholarlyModal(currentSurahNumber, 'virtue')}
          onBackHome={() => handleExitMushafHome(false)}
          onToggleTarteel={() => {
            if (!activeMushafEdition.supportsAudioAndTarteel) {
              showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
              return;
            }
            if (!isTarteelMode) {
              setIsAyahSheetOpen(false);
              setSelectedAyah(null);
            }
            setIsTarteelMode((prev) => !prev);
          }}
          onOpenJump={() => {
            setJumpModalTab('page');
            setIsJumpModalOpen(true);
          }}
          onOpenTheme={() => setIsMushafThemeModalOpen(true)}
          onOpenSearch={() => {
            setJumpModalTab('search');
            setIsJumpModalOpen(true);
          }}
        >
          {/* Free Tarteel Recitation Training Mode Overlay */}
          {isTarteelMode ? (
            <div
              data-mushaf-frame="true"
              data-no-page-tap="true"
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[700px] h-full p-2 flex flex-col overflow-hidden transition-colors duration-200"
              style={{
                backgroundColor: 'var(--mushaf-bg, #FAF5E8)'
              }}
            >
              <TarteelTrainingOverlay
                currentPage={currentPage}
                pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}
                isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}
                isDark={false}
                onExit={() => setIsTarteelMode(false)}
                onGoToPage={(targetPage) => goToPage(targetPage)}
              />
            </div>
          ) : (
            <div
              className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
              style={{ containerType: 'size' }}
            >
              {/* Frameless Full-Width / Aspect-Preserved Mushaf Canvas */}
              <div
                data-mushaf-frame="true"
                data-mushaf-image-status={isRiwayahEdition ? riwayahLoadStatus : pageImageStatus}
                className="relative flex items-center justify-center p-0 overflow-hidden transition-colors duration-200 shrink-0"
                style={{
                  width: isRiwayahEdition
                    ? 'min(100cqw, max(360px, calc(100cqh * 0.68)), 760px)'
                    : `min(100cqw, calc(100cqh * ${croppedAspectWidth} / ${croppedAspectHeight}))`,
                  height: isRiwayahEdition
                    ? '100cqh'
                    : `min(100cqh, calc(100cqw * ${croppedAspectHeight} / ${croppedAspectWidth}))`,
                  backgroundColor: 'var(--mushaf-bg, #FAF5E8)'
                }}
              >

                {isRiwayahEdition ? (
                  <div
                    ref={riwayatPageContainerRef}
                    data-testid="mushaf-riwayah-page"
                    data-riwayah-id={mushafEditionId}
                    dir="rtl"
                    data-quran-preserve="true"
                    data-riwayah-font="true"
                    style={{ touchAction: 'pan-y' }}
                    className="box-border relative w-full h-full px-[2px] py-[2px] flex flex-col justify-between overflow-hidden"
                  >
                    {riwayahLoadStatus === 'error' ? (
                      <div
                        data-testid="mushaf-riwayah-error"
                        data-no-page-tap="true"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center"
                        style={{
                          backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
                          color: 'var(--mushaf-meta-text, #263628)'
                        }}
                      >
                        <p className="text-sm sm:text-base font-extrabold">
                          تعذّر تحميل نص أو خط {activeMushafEditionMeta.name}
                        </p>
                        <p
                          className="text-xs max-w-[260px] leading-relaxed"
                          style={{ color: 'var(--mushaf-meta-muted, #655432)' }}
                        >
                          تحقّق من الاتصال بالإنترنت ثم أعد المحاولة.
                        </p>
                        {riwayahLoadError && (
                          <p className="text-[11px] opacity-70 max-w-[260px] truncate" dir="ltr">
                            {riwayahLoadError}
                          </p>
                        )}
                        <button
                          type="button"
                          data-testid="mushaf-riwayah-retry-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRiwayahRetryNonce((n) => n + 1);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E5236] hover:bg-[#163F29] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer active:scale-95 shadow-sm"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>إعادة المحاولة</span>
                        </button>
                      </div>
                    ) : riwayahLoadStatus === 'loading' ||
                      !riwayahBundle ||
                      riwayahBundle.editionId !== mushafEditionId ||
                      !currentRiwayahPage ? (
                      <div
                        data-testid="mushaf-riwayah-loading"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center"
                        style={{
                          backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
                          color: 'var(--mushaf-meta-text, #263628)'
                        }}
                      >
                        <Loader2 className="w-7 h-7 animate-spin text-[#1E5236]" />
                        <p className="text-sm font-bold">
                          جاري تحميل {activeMushafEditionMeta.name} وخط مجمع الملك فهد...
                        </p>
                      </div>
                    ) : (
                      <div
                        ref={riwayatLinesRef}
                        data-testid="mushaf-riwayah-lines"
                        dir="rtl"
                        data-quran-preserve="true"
                        data-riwayah-font="true"
                        className={`w-full h-full py-0 flex flex-col ${
                          currentRiwayahPage.lines.length < 10 ? 'justify-center' : 'justify-between'
                        }`}
                      >
                        {currentRiwayahPage.lines.map((line, lineIdx) => {
                          const riwayahFontCss = `'${riwayahBundle.fontFamily}', serif`;

                          if (line.kind === 'surah') {
                            const surahEntry =
                              riwayahBundle.data.surahs.find(
                                (s) => s.titlePage === currentPage && s.titleLine === lineIdx + 1
                              ) ||
                              riwayahBundle.data.surahs.find(
                                (s) => s.title.trim() === line.text.trim()
                              );
                            const sNum = surahEntry?.surah ?? canonicalSurahForPage.number;
                            const matchedRiwayahSurah =
                              surahEntry?.surah === sNum
                                ? surahEntry
                                : riwayahBundle.data.surahs.find((s) => s.surah === sNum);
                            const sName =
                              SURAHS_LIST.find((s) => s.number === sNum)?.name ||
                              canonicalSurahForPage.name;
                            return (
                              <div
                                key={`rw-surah-${lineIdx}`}
                                data-riwayah-line={lineIdx}
                                data-riwayah-kind="surah"
                                className="w-full shrink-0 py-[1px]"
                              >
                                <SurahFloralHeaderBand
                                  surahNumber={sNum}
                                  surahName={sName}
                                  isDark={false}
                                  compactLevel={riwayahCompactLevel}
                                  verbatimTitle={line.text}
                                  fontFamilyOverride={riwayahFontCss}
                                  ayahCountOverride={matchedRiwayahSurah?.ayahCount}
                                  onOpenVirtue={() => openSurahScholarlyModal(sNum, 'virtue')}
                                  onOpenReason={() => openSurahScholarlyModal(sNum, 'reason')}
                                />
                              </div>
                            );
                          }

                          if (line.kind === 'basmalah') {
                            return (
                              <div
                                key={`rw-basmalah-${lineIdx}`}
                                data-riwayah-line={lineIdx}
                                data-riwayah-kind="basmalah"
                                data-riwayah-text-line="true"
                                dir="rtl"
                                data-quran-preserve="true"
                                className="box-border w-full px-0 text-center whitespace-nowrap shrink-0 select-none"
                                style={{
                                  fontFamily: riwayahFontCss,
                                  fontSize: 'var(--riwayah-basmalah-fs, 20px)',
                                  lineHeight: 'var(--riwayah-lh, 1.45)',
                                  color: 'var(--mushaf-ink, #16120C)',
                                  fontFeatureSettings: '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "ccmp" 1, "mark" 1, "mkmk" 1',
                                  textRendering: 'optimizeLegibility'
                                }}
                              >
                                {line.text.trim()}
                              </div>
                            );
                          }

                          // Display-only edge whitespace bounds (removes stray leading \t and trailing spaces without altering Quran text)
                          const trimStartIdx = line.text.search(/\S/);
                          const lineStart = trimStartIdx === -1 ? 0 : trimStartIdx;
                          const trimmedRight = line.text.replace(/[ \t]+$/g, '');
                          const lineEnd = Math.max(lineStart, trimmedRight.length);
                          const displayText = line.text.slice(lineStart, lineEnd);
                          const wordCount = displayText.trim().split(/\s+/).filter(Boolean).length;
                          const isCenteredLine = line.align === 'center' || wordCount <= 1;
                          const sortedSpans = [...line.ayahs].sort((a, b) => a[2] - b[2]);
                          const nodes: React.ReactNode[] = [];
                          let cursor = lineStart;

                          sortedSpans.forEach(([sNum, aNum, rawStart, rawEnd], sIdx) => {
                            const start = Math.max(lineStart, Math.min(lineEnd, rawStart));
                            const end = Math.max(start, Math.min(lineEnd, rawEnd));
                            if (start > cursor) {
                              nodes.push(line.text.slice(cursor, start));
                            }
                            const segText = line.text.slice(start, end);
                            if (segText) {
                              const verseKey = `${sNum}:${aNum}`;
                              const isVerseSelected =
                                isHighlightVisible && selectedVerseKey === verseKey;
                              nodes.push(
                                <span
                                  key={`${verseKey}-${sIdx}`}
                                  data-riwayah-verse-key={verseKey}
                                  className="cursor-pointer rounded-[4px]"
                                  style={
                                    isVerseSelected
                                      ? { backgroundColor: 'rgba(5, 150, 105, 0.17)' }
                                      : undefined
                                  }
                                >
                                  {segText}
                                </span>
                              );
                            }
                            cursor = end;
                          });
                          if (cursor < lineEnd) {
                            nodes.push(line.text.slice(cursor, lineEnd));
                          }

                          return (
                            <div
                              key={`rw-text-${lineIdx}`}
                              data-riwayah-line={lineIdx}
                              data-riwayah-kind="text"
                              data-riwayah-text-line="true"
                              dir="rtl"
                              data-quran-preserve="true"
                              className={
                                isCenteredLine
                                  ? 'box-border w-full px-0 text-center whitespace-nowrap shrink-0'
                                  : 'box-border w-full px-0 whitespace-nowrap shrink-0'
                              }
                              style={{
                                fontFamily: riwayahFontCss,
                                fontSize: 'var(--riwayah-fs, 22px)',
                                lineHeight: 'var(--riwayah-lh, 1.45)',
                                color: 'var(--mushaf-ink, #16120C)',
                                fontFeatureSettings: '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "ccmp" 1, "mark" 1, "mkmk" 1',
                                textRendering: 'optimizeLegibility',
                                ...(isCenteredLine
                                  ? {}
                                  : {
                                      textAlign: 'justify',
                                      textAlignLast: 'justify',
                                      textJustify: 'inter-word'
                                    })
                              }}
                            >
                              {nodes}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Display-only Overflow-Hidden Crop Viewport + Proportionally Scaled Original Canvas */}
                    <div
                      data-testid="mushaf-crop-viewport"
                      style={{ touchAction: 'pan-y' }}
                      className="relative w-full h-full overflow-hidden"
                    >
                      <div
                        data-testid="mushaf-crop-canvas"
                        style={{
                          position: 'absolute',
                          width: `${(10000 / pageCrop.keptWidthPct).toFixed(4)}%`,
                          height: `${(10000 / pageCrop.keptHeightPct).toFixed(4)}%`,
                          left: `${((-pageCrop.leftPct / pageCrop.keptWidthPct) * 100).toFixed(4)}%`,
                          top: `${((-pageCrop.topPct / pageCrop.keptHeightPct) * 100).toFixed(4)}%`,
                          touchAction: 'pan-y'
                        }}
                      >
                        {/* Soft Ayah Highlight Layer UNDER the multiply-blended PNG so Uthmani ink stays razor sharp */}
                        {isHighlightVisible && selectedVerseKey && pngOverlaySegments.length > 0 && (
                          <div
                            aria-hidden="true"
                            data-testid="mushaf-ayah-highlight-layer"
                            className="absolute inset-0 z-[5] pointer-events-none"
                          >
                            {pngOverlaySegments
                              .filter((seg) => seg.verseKey === selectedVerseKey)
                              .map((seg) => {
                                const leftPct = Math.max(0, 100 - seg.rightPct - seg.widthPct);
                                return (
                                  <div
                                    key={`hl-${seg.key}`}
                                    data-highlighted-verse={seg.verseKey}
                                    className="absolute rounded-[5px]"
                                    style={{
                                      top: `${seg.topPct}%`,
                                      height: `${seg.heightPct}%`,
                                      left: `${leftPct}%`,
                                      width: `${seg.widthPct}%`,
                                      backgroundColor: 'rgba(5, 150, 105, 0.17)'
                                    }}
                                  />
                                );
                              })}
                          </div>
                        )}
                        {isHighlightVisible && isShamarliEdition && selectedVerseKey &&
                          shamarliHighlightSegments.map((segment, idx) => {
                            const left = Math.max(0, segment.sx);
                            const top = Math.max(0, segment.sy);
                            const right = Math.min(SHAMARLI_PAGE_WIDTH, segment.sx + segment.sw);
                            const bottom = Math.min(SHAMARLI_PAGE_HEIGHT, segment.sy + segment.sh);
                            if (right <= left || bottom <= top) return null;
                            return (
                              <div
                                key={`shamarli-highlight-${segment.ayahNumber}-${idx}`}
                                data-testid="mushaf-ayah-highlight"
                                data-highlighted-verse={selectedVerseKey}
                                aria-hidden="true"
                                className="absolute z-[5] pointer-events-none rounded-[5px]"
                                style={{
                                  left: `${(left / SHAMARLI_PAGE_WIDTH) * 100}%`,
                                  top: `${(top / SHAMARLI_PAGE_HEIGHT) * 100}%`,
                                  width: `${((right - left) / SHAMARLI_PAGE_WIDTH) * 100}%`,
                                  height: `${((bottom - top) / SHAMARLI_PAGE_HEIGHT) * 100}%`,
                                  backgroundColor: 'rgba(5, 150, 105, 0.17)'
                                }}
                              />
                            );
                          })}

                        <img
                          ref={mushafImgRef}
                          data-testid="mushaf-page-image"
                          data-mushaf-page-img={currentPage}
                          src={currentPageImageUrl}
                          alt={`صفحة ${currentPage} من ${activeMushafEdition.shortName} - سورة ${currentSurahName}`}
                          draggable={false}
                          decoding="async"
                          onLoad={() => setPageImageStatus('loaded')}
                          onError={() => setPageImageStatus('error')}
                          className={`relative z-[10] w-full h-full object-contain block select-none pointer-events-none transition-opacity duration-150 ${
                            pageImageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                          }`}
                          style={{
                            mixBlendMode: 'multiply'
                          }}
                        />

                        {/* Transparent interactive Ayah tap overlay layer (aligned 1:1 with cropped/scaled PNG; preserves swipes) */}
                        {pageImageStatus === 'loaded' && pngOverlaySegments.length > 0 && (
                          <div
                            data-testid="mushaf-ayah-tap-overlay"
                            style={{ touchAction: 'pan-y' }}
                            className="absolute inset-0 z-[15] pointer-events-auto"
                          >
                            {pngOverlaySegments.map((seg) => {
                              const leftPct = Math.max(0, 100 - seg.rightPct - seg.widthPct);
                              return (
                                <div
                                  key={seg.key}
                                  data-verse-key={seg.verseKey}
                                  aria-label={`سورة ${seg.ayah.surah.name} الآية ${toArabicDigits(seg.ayahNumberInSurah)}`}
                                  className="absolute cursor-pointer bg-transparent"
                                  style={{
                                    top: `${seg.topPct}%`,
                                    height: `${seg.heightPct}%`,
                                    left: `${leftPct}%`,
                                    width: `${seg.widthPct}%`
                                  }}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {pageImageStatus === 'loading' && (
                      <div
                        data-testid="mushaf-img-loading"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center"
                        style={{
                          backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
                          color: 'var(--mushaf-meta-text, #263628)'
                        }}
                      >
                        <Loader2 className="w-7 h-7 animate-spin text-[#1E5236]" />
                        <p className="text-sm font-bold">
                          جاري تحميل الصفحة {toWesternPageNumber(currentPage)}...
                        </p>
                      </div>
                    )}

                    {pageImageStatus === 'error' && (
                      <div
                        data-testid="mushaf-img-error"
                        data-no-page-tap="true"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center"
                        style={{
                          backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
                          color: 'var(--mushaf-meta-text, #263628)'
                        }}
                      >
                        <p className="text-sm sm:text-base font-extrabold">
                          تعذّر تحميل صورة الصفحة {toWesternPageNumber(currentPage)}
                        </p>
                        <p
                          className="text-xs max-w-[240px] leading-relaxed"
                          style={{ color: 'var(--mushaf-meta-muted, #655432)' }}
                        >
                          تحقّق من الاتصال بالإنترنت ثم أعد المحاولة.
                        </p>
                        <button
                          type="button"
                          data-testid="mushaf-img-retry-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPageImageStatus('loading');
                            setPageImageRetry((prev) => ({
                              page: currentPage,
                              count: prev.page === currentPage ? prev.count + 1 : 1
                            }));
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E5236] hover:bg-[#163F29] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer active:scale-95 shadow-sm"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>إعادة المحاولة</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </UnifiedMushafChrome>
      </div>

      {/* =====================================================================
          AYAH DRAGGABLE BOTTOM SHEET (لوحة الآية السفلية - مطابقة للفيديو 00:03 - 00:08)
          - pointer-events-none on outer wrapper so the visible Mushaf page above the sheet
            remains 100% interactive for tapping another Ayah or swiping to flip pages!
         ===================================================================== */}
      {isAyahSheetOpen && selectedAyah && (
        <div
          data-no-page-tap="true"
          className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none flex flex-col justify-end transition-opacity duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              transform: `translateY(${Math.max(-40, sheetDragOffsetY)}px)`
            }}
            className={`pointer-events-auto w-full max-w-lg mx-auto rounded-t-[28px] border-t shadow-[0_-14px_44px_rgba(0,0,0,0.38)] flex flex-col pb-[max(env(safe-area-inset-bottom,0px),12px)] transition-all duration-200 ease-out ${
              isDark
                ? 'bg-[#191815] border-amber-500/20 text-[#f2ede2]'
                : 'bg-[#f3f2ed] border-[#d5c49e] text-[#1f2421]'
            } ${sheetExpanded ? 'max-h-[88dvh]' : 'max-h-[62dvh]'}`}
          >
            {/* Top Drag Handle + Header Bar (الأحقاف: ١٧ on right | Star & Share on left) */}
            <div
              onTouchStart={(e) => handleSheetDragStart(e.touches[0].clientY)}
              onTouchMove={(e) => handleSheetDragMove(e.touches[0].clientY)}
              onTouchEnd={handleSheetDragEnd}
              onMouseDown={(e) => handleSheetDragStart(e.clientY)}
              onMouseMove={(e) => {
                if (sheetDragStartYRef.current !== null) handleSheetDragMove(e.clientY);
              }}
              onMouseUp={handleSheetDragEnd}
              className={`pt-2.5 pb-3 px-5 border-b cursor-grab active:cursor-grabbing select-none shrink-0 ${
                isDark ? 'border-white/10' : 'border-[#e2e0d8]'
              }`}
            >
              {/* Centered Grab Handle Pill */}
              <div
                onClick={() => setSheetExpanded((prev) => !prev)}
                className={`w-11 h-1.5 rounded-full mx-auto mb-3 cursor-pointer ${
                  isDark ? 'bg-white/20' : 'bg-[#c9c7be]'
                }`}
                title="اسحب لأعلى أو لأسفل"
              />

              <div className="flex items-center justify-between">
                {/* Right Side (RTL): Surah Name : Ayah Number + Subtle Prev/Next Ayah steppers */}
                <div className="flex items-center gap-2">
                  <h3
                    className={`text-[22px] sm:text-[24px] font-bold tracking-tight ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                  </h3>
                  <div className="flex items-center gap-0.5 mr-1">
                    <button
                      type="button"
                      onClick={() => handleStepAyah('prev')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية السابقة"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepAyah('next')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية التالية"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Left Side (RTL): Favorite Heart (المفضلة), Share Icon (المشاركة) & Close (إغلاق) */}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleFavoriteAyah(selectedAyah)}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="المفضلة"
                  >
                    <Heart
                      className={`w-5.5 h-5.5 ${
                        isSelectedAyahFavorited ? 'fill-[#1b8a4e] text-[#1b8a4e]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    data-testid="ayah-sheet-share-header-btn"
                    onClick={handleOpenShareDialog}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="مشاركة"
                  >
                    <Share2 className="w-5.5 h-5.5" />
                  </button>

                  <button
                    type="button"
                    data-testid="ayah-sheet-close-btn"
                    onClick={() => {
                      setIsAyahSheetOpen(false);
                      setSheetExpanded(false);
                      setSelectedAyah(null);
                    }}
                    className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                      isDark
                        ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                        : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                    }`}
                    title="إغلاق"
                    aria-label="إغلاق"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Sheet Content (Ordered cleanly with Verbatim Uthmani Ayah Card + Copy/Share/Play + Bookmarks/Library) */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
              {/* Verbatim Selected Ayah Preview & Quick Actions (نص الآية بالتشكيل + نسخ + مشاركة + تلاوة) */}
              <div
                data-testid="ayah-sheet-text-card"
                className={`rounded-2xl border p-3.5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${
                  isDark
                    ? 'bg-[#22201c] border-amber-500/20 text-[#f3ead8]'
                    : 'bg-[#FFFDF8] border-[#D8D1C0] text-[#0F2E26]'
                }`}
              >
                <p
                  dir="rtl"
                  data-quran-preserve="true"
                  data-riwayah-font={isRiwayahEdition ? 'true' : undefined}
                  data-testid="ayah-sheet-verbatim-text"
                  className="font-mushaf-uthmani text-[20px] sm:text-[22px] leading-[1.95] text-center select-text"
                  style={{
                    fontFamily:
                      isRiwayahEdition && activeMushafEdition.fontFamily
                        ? `'${activeMushafEdition.fontFamily}', ${MUSHAF_KFGQPC_FONT_STACK}`
                        : MUSHAF_KFGQPC_FONT_STACK
                  }}
                >
                  {selectedAyah.text}{' '}
                  <UthmaniAyahMedallion
                    ayahNumber={selectedAyah.numberInSurah}
                    className="w-[22px] h-[22px]"
                  />
                </p>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="ayah-sheet-copy-btn"
                    onClick={() => handleCopyAyah(selectedAyah, true)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-white/5 hover:bg-white/10 border-white/10 text-[#f2ede2]'
                        : 'bg-[#F6F2E9] hover:bg-[#ebe4d4] border-[#D8D1C0] text-[#0F2E26]'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                    <span>نسخ الآية</span>
                  </button>

                  <button
                    type="button"
                    data-testid="ayah-sheet-share-btn"
                    onClick={handleOpenShareDialog}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-white/5 hover:bg-white/10 border-white/10 text-[#f2ede2]'
                        : 'bg-[#F6F2E9] hover:bg-[#ebe4d4] border-[#D8D1C0] text-[#0F2E26]'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                    <span>
                      {activeMushafEdition.supportsAudioAndTarteel ? 'مشاركة' : 'مشاركة نصية'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="ayah-sheet-play-btn"
                    aria-disabled={!activeMushafEdition.supportsAudioAndTarteel}
                    onClick={() => handlePlayAyahAudio(selectedAyah)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors shadow-xs ${
                      activeMushafEdition.supportsAudioAndTarteel
                        ? 'bg-[#059669] hover:bg-[#047857] text-white'
                        : 'bg-stone-300/80 text-stone-600 dark:bg-white/10 dark:text-neutral-400'
                    }`}
                  >
                    {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number ? (
                      <Pause className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Play className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number
                        ? 'إيقاف'
                        : 'تلاوة'}
                    </span>
                  </button>
                </div>
              </div>

              {/* CARD 1: الفاصل الأحمر & فاصل آخر... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {/* 1. الفاصل الأحمر */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetColoredBookmark('red')}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    <Bookmark className="w-5 h-5 text-[#d92d20] fill-[#d92d20] shrink-0" />
                    <div className="flex-1">
                      <div
                        className={`text-[17.5px] font-semibold ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الفاصل الأحمر
                      </div>
                      <div
                        className={`text-[13.5px] mt-0.5 flex items-center gap-2 ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        <span>{bookmarks.red.dateStr}</span>
                        <span>
                          {bookmarks.red.surahName}:{' '}
                          {toArabicDigits(bookmarks.red.ayahNumberInSurah)} - الصفحة{' '}
                          {toArabicDigits(bookmarks.red.page)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {bookmarks.red.page > 0 && bookmarks.red.page !== currentPage && (
                    <button
                      type="button"
                      onClick={() => handleJumpToBookmark(bookmarks.red)}
                      className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-bold shrink-0 cursor-pointer ${
                        isDark
                          ? 'bg-white/10 hover:bg-white/15'
                          : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                      }`}
                    >
                      انتقال
                    </button>
                  )}
                </div>

                {/* 2. فاصل آخر... */}
                <button
                  type="button"
                  onClick={() => setIsBookmarksSheetOpen(true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookmarkPlus className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div className="flex-1 flex items-center justify-between">
                    <span
                      className={`text-[17.5px] font-medium ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      فاصل آخر...
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full bg-[#d92d20]"
                        title={`الفاصل الأحمر: ص ${toArabicDigits(bookmarks.red.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#1b8a4e]"
                        title={`الفاصل الأخضر: ص ${toArabicDigits(bookmarks.green.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#2563eb]"
                        title={`الفاصل الأزرق: ص ${toArabicDigits(bookmarks.blue.page)}`}
                      />
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 2: تلاوة & تشغيل إلى... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {!activeMushafEdition.supportsAudioAndTarteel && (
                  <div
                    data-testid="riwayah-audio-unavailable-banner"
                    className={`px-4 py-2.5 text-xs font-bold text-center ${
                      isDark
                        ? 'bg-amber-500/15 text-amber-200'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    التلاوة الصوتية غير متاحة لهذه الرواية بعد
                  </div>
                )}

                {/* 3. تلاوة */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    !activeMushafEdition.supportsAudioAndTarteel
                      ? 'opacity-55'
                      : isDark
                      ? 'hover:bg-white/5'
                      : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    aria-disabled={!activeMushafEdition.supportsAudioAndTarteel}
                    onClick={() => handlePlayAyahAudio(selectedAyah)}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number ? (
                      <Pause className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    ) : (
                      <Play className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    )}
                    <div className="flex-1">
                      <span
                        className={`text-[17.5px] font-medium block ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number
                          ? 'إيقاف التلاوة'
                          : 'تلاوة'}
                      </span>
                      <span
                        className={`text-[13px] block ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        {activeMushafEdition.supportsAudioAndTarteel
                          ? selectedReciter.name
                          : 'التلاوة الصوتية غير متاحة لهذه الرواية بعد'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-disabled={!activeMushafEdition.supportsAudioAndTarteel}
                    onClick={() => {
                      if (!activeMushafEdition.supportsAudioAndTarteel) {
                        showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
                        return;
                      }
                      setIsAudioRecitersOpen(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-semibold shrink-0 cursor-pointer ${
                      isDark
                        ? 'bg-white/10 hover:bg-white/15'
                        : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                    }`}
                  >
                    تغيير القارئ
                  </button>
                </div>

                {/* 4. تشغيل إلى... */}
                <button
                  type="button"
                  aria-disabled={!activeMushafEdition.supportsAudioAndTarteel}
                  onClick={() => {
                    if (!activeMushafEdition.supportsAudioAndTarteel) {
                      showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
                      return;
                    }
                    const lastOnPage =
                      currentSurahAyahsOnPage[currentSurahAyahsOnPage.length - 1]
                        ?.numberInSurah || selectedAyah.numberInSurah;
                    setPlayUntilEndAyahNum(Math.max(selectedAyah.numberInSurah, lastOnPage));
                    setIsPlayUntilOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    !activeMushafEdition.supportsAudioAndTarteel
                      ? 'opacity-55'
                      : isDark
                      ? 'hover:bg-white/5'
                      : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <SkipBack className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[17.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    تشغيل إلى...
                  </span>
                </button>
              </div>

              {/* CARD 3: المكتبة (التفسير ومعاني الكلمات) */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsLibraryOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookOpen className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div>
                    <div
                      className={`text-[17.5px] font-semibold ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      المكتبة
                    </div>
                    <div
                      className={`text-[13.5px] mt-0.5 ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      التفسير ومعاني الكلمات
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 4: الملاحظات */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNoteDraftText(selectedAyahSavedNote?.noteText || '');
                    setIsNotesOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Pencil className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    <div>
                      <div
                        className={`text-[17.5px] font-medium ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الملاحظات
                      </div>
                      {selectedAyahSavedNote && (
                        <div className="text-[13px] text-[#1b8a4e] line-clamp-1 mt-0.5">
                          {selectedAyahSavedNote.noteText}
                        </div>
                      )}
                    </div>
                  </div>
                  {Object.keys(ayahNotes).length > 0 && (
                    <span
                      className={`text-[13px] font-mono ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      ({toArabicDigits(Object.keys(ayahNotes).length)})
                    </span>
                  )}
                </button>
              </div>

              {/* CARD 5: نسخ الآية بالتشكيل وبدونه */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy className="w-4.5 h-4.5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بالتشكيل
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, false)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                    }`}
                  />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بدون تشكيل
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unified Verse Share Modal is mounted below via AyahImageCardModal */}

      {/* Clean Text Share Modal for the 6 non-Hafs Riwayat (with official app logo, stamp & audio-unavailable notice) */}
      {isRiwayahTextShareOpen && selectedAyah && (
        <div
          data-testid="riwayah-text-share-modal"
          onClick={() => setIsRiwayahTextShareOpen(false)}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-[#d8d1c0] text-stone-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={OFFICIAL_APP_LOGO_URL}
                  alt="تطبيق ترجمان القرآن"
                  className="w-9 h-9 rounded-lg object-contain border border-[#d8d1c0] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-extrabold text-sm sm:text-base truncate">
                    مشاركة الآية نصياً
                  </h3>
                  <p className="text-[11.5px] opacity-75 truncate">
                    سورة {selectedAyah.surah.name} · الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} ·{' '}
                    {activeMushafEditionMeta.shortName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="riwayah-text-share-close-btn"
                onClick={() => setIsRiwayahTextShareOpen(false)}
                className="p-1.5 rounded-full text-stone-400 hover:text-amber-500 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                isDark ? 'bg-[#221f1a] border-white/10' : 'bg-[#f8f5ec] border-[#dfd3b6]'
              }`}
            >
              <p
                dir="rtl"
                data-quran-preserve="true"
                data-riwayah-font={isRiwayahEdition ? 'true' : undefined}
                data-testid="riwayah-text-share-preview"
                className="text-xl sm:text-2xl leading-[1.95] text-center select-text"
                style={{
                  fontFamily:
                    isRiwayahEdition && activeMushafEdition.fontFamily
                      ? `'${activeMushafEdition.fontFamily}', ${MUSHAF_KFGQPC_FONT_STACK}`
                      : MUSHAF_KFGQPC_FONT_STACK
                }}
              >
                ﴿{stripTrailingAyahEndMark(selectedAyah.text)}﴾
              </p>
              <p className="text-xs font-bold text-center text-[#059669]">
                [سورة {selectedAyah.surah.name}: الآية {toArabicDigits(selectedAyah.numberInSurah)} — برواية{' '}
                {getLocalizedMushafEditionMeta(activeMushafEdition, 'ar').shortName}]
              </p>
              <p className="text-[11px] text-center opacity-70">بواسطة تطبيق ترجمان القرآن</p>
            </div>

            <div
              data-testid="riwayah-video-audio-unavailable-notice"
              className={`rounded-xl border px-3 py-2 text-xs font-bold text-center ${
                isDark
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              التلاوة الصوتية غير متاحة لهذه الرواية بعد
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="riwayah-text-share-copy-btn"
                onClick={() => handleCopyAyah(selectedAyah, true)}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-[#f2ede2]'
                    : 'bg-[#f3f2ed] hover:bg-[#e5e2d9] border-[#d8d1c0] text-[#0F2E26]'
                }`}
              >
                <Copy className="w-4 h-4 text-[#059669]" />
                <span>نسخ الآية</span>
              </button>

              <button
                type="button"
                data-testid="riwayah-text-share-send-btn"
                onClick={() => void handleTextShareSelectedAyah(selectedAyah)}
                className="py-2.5 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة نصية</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          COLORED BOOKMARKS MANAGER (نظام الفواصل الملونة الثلاثة المستقلة + فاصل آخر)
         ===================================================================== */}
      {isBookmarksSheetOpen && (
        <div
          onClick={() => setIsBookmarksSheetOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div>
                <h3 className="text-lg font-bold text-[#1f2421]">الفواصل الملونة</h3>
                <p className="text-xs text-[#7a7d78]">
                  احفظ موضع قراءتك في ٣ فواصل ملونة مستقلة أو أنشئ فاصلاً إضافياً
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBookmarksSheetOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              {/* The 3 Independent Colored Bookmarks: Red, Green, Blue */}
              <div className="bg-white rounded-2xl shadow-xs divide-y divide-[#f0efea] overflow-hidden">
                {(['red', 'green', 'blue'] as const).map((colorKey) => {
                  const bm = bookmarks[colorKey];
                  const iconColor =
                    colorKey === 'red'
                      ? 'text-[#d92d20] fill-[#d92d20]'
                      : colorKey === 'green'
                      ? 'text-[#1b8a4e] fill-[#1b8a4e]'
                      : 'text-[#2563eb] fill-[#2563eb]';
                  const isEditingThis = editingBookmarkId === bm.id;

                  return (
                    <div key={bm.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Bookmark className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
                          <div>
                            {isEditingThis ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingBookmarkTitle}
                                  onChange={(e) => setEditingBookmarkTitle(e.target.value)}
                                  className="px-2.5 py-1 rounded-lg border border-[#d5d3cb] text-sm font-bold bg-[#faf9f5] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextTitle =
                                      editingBookmarkTitle.trim() || bm.title;
                                    persistBookmarks({
                                      ...bookmarks,
                                      [colorKey]: { ...bm, title: nextTitle }
                                    });
                                    setEditingBookmarkId(null);
                                    showToast('تم تعديل اسم الفاصل');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#1b8a4e] text-white text-xs font-bold"
                                >
                                  حفظ
                                </button>
                              </div>
                            ) : (
                              <div className="text-[15.5px] font-bold text-[#1f2421]">
                                {bm.title}
                              </div>
                            )}

                            {bm.page > 0 ? (
                              <div className="text-xs text-[#7a7d78] mt-0.5">
                                {bm.dateStr} &nbsp;·&nbsp; سورة {bm.surahName}: الآية{' '}
                                {toArabicDigits(bm.ayahNumberInSurah)} - الصفحة{' '}
                                {toArabicDigits(bm.page)}
                              </div>
                            ) : (
                              <div className="text-xs text-[#9c9e99] mt-0.5">
                                غير محفوظ حالياً — اضغط «حفظ هنا» لتثبيته
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBookmarkId(bm.id);
                              setEditingBookmarkTitle(bm.title);
                            }}
                            className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#1f2421] hover:bg-[#f3f2ed] cursor-pointer"
                            title="تعديل اسم الفاصل"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {bm.page > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearColoredBookmark(colorKey)}
                              className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#d92d20] hover:bg-rose-50 cursor-pointer"
                              title="حذف موضع الفاصل"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSetColoredBookmark(colorKey)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          حفظ في هذا الموضع ({selectedAyah?.surah.name || currentSurahName}:{' '}
                          {toArabicDigits(selectedAyah?.numberInSurah || 1)})
                        </button>

                        {bm.page > 0 && (
                          <button
                            type="button"
                            onClick={() => handleJumpToBookmark(bm)}
                            className="py-2 px-3.5 rounded-xl bg-[#f3f2ed] hover:bg-[#e5e3dc] text-[#1f2421] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CornerDownLeft className="w-3.5 h-3.5 text-[#1b8a4e]" />
                            <span>العودة إليه (ص {toArabicDigits(bm.page)})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create Another Custom Bookmark (إنشاء فاصل آخر) */}
              <form
                onSubmit={handleCreateCustomBookmark}
                className="bg-white rounded-2xl p-4 shadow-xs space-y-3"
              >
                <div className="text-xs font-bold text-[#1f2421] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#1b8a4e]" />
                  <span>إنشاء فاصل آخر جديد في الموضع الحالي:</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اسم الفاصل (مثال: ورد المراجعة، ختمة رمضان)..."
                    value={newBookmarkTitle}
                    onChange={(e) => setNewBookmarkTitle(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#f4f3ee] border border-[#e2e0d8] text-xs text-[#1f2421] focus:outline-none focus:border-[#1b8a4e]"
                  />

                  <div className="flex items-center gap-1 bg-[#f4f3ee] p-1 rounded-xl border border-[#e2e0d8]">
                    {(['red', 'green', 'blue'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewBookmarkColor(c)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-transform ${
                          newBookmarkColor === c ? 'scale-110 ring-2 ring-[#1f2421]/30' : 'opacity-60'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full ${
                            c === 'red'
                              ? 'bg-[#d92d20]'
                              : c === 'green'
                              ? 'bg-[#1b8a4e]'
                              : 'bg-[#2563eb]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#1b8a4e] text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </form>

              {/* Additional Custom Bookmarks List */}
              {customBookmarks.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xs divide-y divide-[#f0efea] overflow-hidden">
                  {customBookmarks.map((cbm) => (
                    <div
                      key={cbm.id}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Bookmark
                          className="w-4 h-4 shrink-0"
                          style={{ color: cbm.colorHex, fill: cbm.colorHex }}
                        />
                        <div>
                          <div className="text-sm font-bold text-[#1f2421]">{cbm.title}</div>
                          <div className="text-[11.5px] text-[#7a7d78]">
                            {cbm.dateStr} · {cbm.surahName}:{' '}
                            {toArabicDigits(cbm.ayahNumberInSurah)} - الصفحة{' '}
                            {toArabicDigits(cbm.page)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleJumpToBookmark(cbm)}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f2ed] hover:bg-[#e5e3dc] text-[#1b8a4e] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = customBookmarks.filter((x) => x.id !== cbm.id);
                            persistBookmarks(bookmarks, filtered);
                            showToast('تم حذف الفاصل');
                          }}
                          className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#d92d20] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PLAY UNTIL MODAL (تشغيل إلى آية محددة)
         ===================================================================== */}
      {isPlayUntilOpen && selectedAyah && (
        <div
          onClick={() => setIsPlayUntilOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] bg-[#f4f3ee] text-[#1f2421] rounded-[24px] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#e2e0d8] pb-2.5">
              <h3 className="text-[17px] font-bold text-[#1f2421]">تشغيل إلى آية محددة</h3>
              <button
                type="button"
                onClick={() => setIsPlayUntilOpen(false)}
                className="text-[#7a7d78] hover:text-[#1f2421]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">من الآية:</span>
                <span className="font-bold text-[#1f2421]">
                  {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                </span>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">إلى الآية:</span>
                <select
                  value={playUntilEndAyahNum}
                  onChange={(e) => setPlayUntilEndAyahNum(Number(e.target.value))}
                  className="font-bold text-[#1b8a4e] bg-transparent focus:outline-none cursor-pointer"
                >
                  {currentSurahAyahsOnPage
                    .filter((a) => a.numberInSurah >= selectedAyah.numberInSurah)
                    .map((a) => (
                      <option key={a.number} value={a.numberInSurah}>
                        {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78] flex items-center gap-1.5">
                  <Repeat className="w-4 h-4 text-[#1b8a4e]" />
                  <span>تكرار النطاق:</span>
                </span>
                <select
                  value={playRangeRepeatCount}
                  onChange={(e) => setPlayRangeRepeatCount(Number(e.target.value))}
                  className="font-bold text-[#1f2421] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value={1}>مرة واحدة</option>
                  <option value={2}>مرتان</option>
                  <option value={3}>٣ مرات</option>
                  <option value={5}>٥ مرات</option>
                </select>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">القارئ:</span>
                <button
                  type="button"
                  onClick={() => setIsAudioRecitersOpen(true)}
                  className="font-bold text-[#1b8a4e] text-xs cursor-pointer"
                >
                  {selectedReciter.name} ▾
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartPlayUntil}
              className="w-full py-3 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>بدء التلاوة</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          LIBRARY MODAL / SHEET (المكتبة: معاني الكلمات، التفسير الميسر، ابن كثير، السعدي، الطبري، القرطبي، البغوي...)
          - تحميل فوري (0ms) من الكاش المحلي دون انتظار
          - التنقل بين الآيات مباشرة من داخل المكتبة دون إعادة تحميل
         ===================================================================== */}
      {/* =====================================================================
          TAFSIR & QURANIC LIBRARY WINDOW (نافذة التفسير وعلوم القرآن الموسّعة)
          - تفتح على مساحة كبيرة تشغل 88% إلى 90% من ارتفاع الشاشة
          - عنوان النافذة في الأعلى مع زر إغلاق واضح وأزرار تكبير/تصغير الخط
          - عرض الآية المحددة في الأعلى داخل مساحة مستقلة وأنيقة بخط المصحف العثماني الأصلي
          - نص التفسير هو العنصر الرئيسي ويأخذ أكبر مساحة ممكنة مع قابلية التمرير العمودي الكامل
          - مصدر التفسير واسم الكتاب والمؤلف في أسفل النافذة بعد انتهاء نص التفسير (وليس فوقه ولا يغطي النص)
          - أزرار الآية السابقة والآية التالية في موضع واضح ومستقل بالأسفل
         ===================================================================== */}
      {isLibraryOpen && selectedAyah && (
        <div
          onClick={() => setIsLibraryOpen(false)}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl h-[88dvh] sm:h-[90dvh] max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#161512] text-[#f2ede2] border-amber-500/20'
                : 'bg-[#fbf9f1] text-[#1f2421] border-[#e3d9c1]'
            }`}
          >
            {/* 1. Top Window Title Bar + Font Controls + Clear Close Button */}
            <div
              className={`flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b shrink-0 ${
                isDark ? 'bg-[#1d1b17] border-white/10' : 'bg-[#f4efe1] border-[#e3d9c1]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1b8a4e]/15 border border-[#1b8a4e]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-[#1b8a4e]" />
                </div>
                <div className="min-w-0">
                  <h3
                    className={`font-extrabold text-base sm:text-lg truncate ${
                      isDark ? 'text-[#f5efe2]' : 'text-[#1f2421]'
                    }`}
                  >
                    التفسير وعلوم القرآن — {activeLibraryTab.title}
                  </h3>
                  <p className="text-xs text-[#1b8a4e] font-bold">
                    سورة {selectedAyah.surah.name} · الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} · صفحة{' '}
                    {toArabicDigits(currentPage)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Font Size Controls (A+ / A-) */}
                <div
                  className={`flex items-center gap-1 border px-2 py-1 rounded-xl shadow-2xs ${
                    isDark ? 'bg-[#26231e] border-white/10' : 'bg-white border-[#ded6c1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setReaderFontSize((p) => {
                        const next = Math.max(16, p - 2);
                        saveReaderFontSize(next);
                        return next;
                      });
                    }}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isDark ? 'text-neutral-300' : 'text-[#4a4e48]'
                    }`}
                    title="تصغير خط التفسير"
                  >
                    A-
                  </button>
                  <span
                    className={`text-[11px] font-mono font-bold px-1 ${
                      isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                    }`}
                  >
                    {toArabicDigits(readerFontSize)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReaderFontSize((p) => {
                        const next = Math.min(30, p + 2);
                        saveReaderFontSize(next);
                        return next;
                      });
                    }}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isDark ? 'text-neutral-300' : 'text-[#4a4e48]'
                    }`}
                    title="تكبير خط التفسير"
                  >
                    A+
                  </button>
                </div>

                {/* Clear Close Button */}
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(false)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shadow-2xs ${
                    isDark
                      ? 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                      : 'bg-white hover:bg-[#ebe4d3] text-[#2b261f] border-[#ded6c1]'
                  }`}
                  title="إغلاق نافذة التفسير"
                  aria-label="إغلاق نافذة التفسير"
                >
                  <X className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#7c6746]'}`} />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>

            {/* 2. Tafsir Book Selector Tabs (عند تغيير التفسير يتغير النص والمصدر معاً) */}
            <div
              className={`px-4 sm:px-6 py-2.5 border-b shrink-0 ${
                isDark ? 'bg-[#1a1814] border-white/10' : 'bg-[#f7f3e7] border-[#e7dec8]'
              }`}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LINGUISTIC_OPTIONS.map((opt) => {
                  const isSelected = activeLibraryTab.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setActiveLibraryTab(opt);
                        saveTafsirTabId(opt.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1b8a4e] text-white shadow-xs'
                          : isDark
                          ? 'bg-[#25221d] text-neutral-300 border border-white/10 hover:bg-[#2f2b24]'
                          : 'bg-white text-[#4a4e48] border border-[#e0d8c3] hover:bg-[#efe9d8]'
                      }`}
                    >
                      {opt.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Selected Ayah in an Independent, Elegant Container at the Top in Original Uthmani Font */}
            <div className="px-4 sm:px-6 pt-3.5 pb-2 shrink-0">
              <div
                className={`px-4 py-3 sm:py-3.5 rounded-2xl border shadow-2xs max-h-[22dvh] overflow-y-auto ${
                  isDark
                    ? 'bg-[#201d18] border-amber-500/25'
                    : 'bg-[#f5efe0] border-[#dccca8]'
                }`}
              >
                <p
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`font-mushaf-uthmani text-[21px] sm:text-[24px] leading-[2.05] text-center ${
                    isDark ? 'text-[#f3ead8]' : 'text-[#141210]'
                  }`}
                >
                  <span>{selectedAyah.text} </span>
                  <UthmaniAyahMedallion
                    ayahNumber={selectedAyah.numberInSurah}
                    className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]"
                  />
                </p>
              </div>
            </div>

            {/* 4. Main Scrollable Tafsir Text Area + 5. Source Attribution Placed AFTER the End of the Tafsir Text */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-2.5">
              {isLoadingLibrary ? (
                <div
                  className={`py-16 text-center space-y-3 rounded-2xl border p-6 ${
                    isDark ? 'bg-[#1e1c18] border-white/10' : 'bg-white border-[#e6dfd0]'
                  }`}
                >
                  <IslamicOrnament className="w-8 h-8 text-[#1b8a4e] animate-spin mx-auto" />
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-neutral-300' : 'text-[#5c584f]'
                    }`}
                  >
                    جاري تحضير {activeLibraryTab.title}...
                  </p>
                </div>
              ) : (
                <div
                  className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-6 ${
                    isDark ? 'bg-[#1e1c18] border-white/10' : 'bg-white border-[#e5dec9]'
                  }`}
                >
                  {/* Primary Tafsir / Linguistic Text */}
                  {libraryIrabData ? (
                    <div
                      className={`space-y-4 ${isDark ? 'text-[#ede6d8]' : 'text-[#181614]'}`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <div
                        className={`p-4 rounded-2xl border ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          الخلاصة الإعرابية:
                        </h5>
                        <p className="text-justify">{libraryIrabData.summary}</p>
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب المفردات والكلمات:
                        </h5>
                        {libraryIrabData.wordsAnalysis}
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب الجمل وأشباه الجمل:
                        </h5>
                        {libraryIrabData.sentencesGrammar}
                      </div>
                    </div>
                  ) : (
                    <div
                      dir="rtl"
                      className={`text-justify font-sans ${
                        isDark ? 'text-[#ede6d8]' : 'text-[#161513]'
                      }`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <p className="whitespace-pre-line">{sanitizeIslamicText(libraryContent)}</p>
                    </div>
                  )}

                  {/* Source Attribution Card Placed Strictly AFTER the End of the Tafsir Text */}
                  <div
                    className={`pt-4 mt-4 border-t-2 border-dashed ${
                      isDark ? 'border-white/10' : 'border-[#e5dec9]'
                    }`}
                  >
                    <div
                      className={`p-4 rounded-2xl border space-y-1.5 ${
                        isDark
                          ? 'bg-[#25221c] border-amber-500/20'
                          : 'bg-[#f6f1e3] border-[#dfd2b5]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#1b8a4e]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>مصدر التفسير المعتمد</span>
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          isDark ? 'text-[#f3ead8]' : 'text-[#1f2421]'
                        }`}
                      >
                        الكتاب: {activeLibraryTab.title}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isDark ? 'text-amber-300/90' : 'text-[#5c492b]'
                        }`}
                      >
                        المؤلف: {activeLibraryTab.author}
                      </div>
                      <div
                        className={`text-xs leading-relaxed ${
                          isDark ? 'text-neutral-300' : 'text-[#6e6658]'
                        }`}
                      >
                        المصدر: {activeLibraryTab.sourceBook}
                      </div>
                      {activeLibraryTab.description && (
                        <div
                          className={`text-[11px] leading-relaxed pt-0.5 ${
                            isDark ? 'text-neutral-400' : 'text-[#7c7365]'
                          }`}
                        >
                          نبذة: {activeLibraryTab.description}
                        </div>
                      )}
                      <div
                        className={`pt-2 mt-1.5 border-t border-dashed text-[11px] leading-relaxed ${
                          isDark ? 'border-white/10 text-neutral-400' : 'border-[#dfd2b5] text-[#7c7365]'
                        }`}
                      >
                        النص والخط: مجمع الملك فهد لطباعة المصحف الشريف عبر quran-text by quran-ws — https://github.com/quran-ws/quran-text — CC BY 4.0
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Bottom Navigation Bar: Previous Ayah / Next Ayah / Close (لا يغطي نص التفسير) */}
            <div
              className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
                isDark ? 'bg-[#1d1b17] border-white/10' : 'bg-[#f4efe1] border-[#e3d9c1]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepAyah('prev')}
                className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                  isDark
                    ? 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                    : 'bg-white hover:bg-[#ebe4d3] text-[#1f2421] border-[#d8ceb8]'
                }`}
                title="الآية السابقة"
              >
                <ChevronRight className="w-4 h-4 text-[#1b8a4e]" />
                <span>الآية السابقة</span>
              </button>

              <div
                className={`hidden sm:flex items-center gap-1.5 text-xs font-bold ${
                  isDark ? 'text-amber-300/90' : 'text-[#6e5839]'
                }`}
              >
                <span>سورة {selectedAyah.surah.name}</span>
                <span>•</span>
                <span>الآية {toArabicDigits(selectedAyah.numberInSurah)}</span>
              </div>

              <button
                type="button"
                onClick={() => handleStepAyah('next')}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                title="الآية التالية"
              >
                <span>الآية التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NOTES MODAL (الملاحظات والتدبر الشخصي على الآيات)
         ===================================================================== */}
      {isNotesOpen && selectedAyah && (
        <div
          onClick={() => setIsNotesOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-[#1b8a4e]" />
                <div>
                  <h3 className="font-bold text-base text-[#1f2421]">الملاحظات</h3>
                  <p className="text-xs text-[#7a7d78]">
                    {selectedAyah.surah.name}: الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} (صفحة{' '}
                    {toArabicDigits(currentPage)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotesOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-2.5">
              <p
                data-quran-preserve="true"
                dir="rtl"
                className="font-mushaf-uthmani text-base text-[#4a3c28] line-clamp-2"
              >
                ﴿ {selectedAyah.text} ﴾
              </p>
              <textarea
                rows={3}
                value={noteDraftText}
                onChange={(e) => setNoteDraftText(e.target.value)}
                placeholder="اكتب ملاحظتك أو فائدتك التدبرية حول هذه الآية..."
                className="w-full p-3 rounded-xl bg-[#f7f6f1] border border-[#e2e0d8] text-sm text-[#1f2421] focus:outline-none focus:border-[#1b8a4e]"
              />
              <div className="flex items-center justify-end gap-2">
                {selectedAyahSavedNote && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAyahNote(getAyahKey(selectedAyah))}
                    className="px-3 py-2 rounded-xl bg-rose-50 text-[#d92d20] text-xs font-bold cursor-pointer"
                  >
                    حذف الملاحظة
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveAyahNote}
                  className="px-5 py-2 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs font-bold cursor-pointer"
                >
                  حفظ الملاحظة
                </button>
              </div>
            </div>

            {/* All Saved Notes List */}
            {Object.values(ayahNotes).length > 0 && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                <div className="text-xs font-bold text-[#7a7d78] px-1">
                  جميع ملاحظاتك المحفوظة ({toArabicDigits(Object.values(ayahNotes).length)}):
                </div>
                {Object.values(ayahNotes).map((n) => (
                  <div
                    key={n.id}
                    className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1b8a4e]">
                        سورة {n.surahName}: الآية {toArabicDigits(n.ayahNumberInSurah)} (ص{' '}
                        {toArabicDigits(n.page)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNotesOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(n.page, n.ayahNumberInSurah, n.surahNumber);
                          }}
                          className="text-xs font-bold text-[#1b8a4e] hover:underline cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAyahNote(n.key)}
                          className="text-[#7a7d78] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#1f2421] leading-relaxed">{n.noteText}</p>
                    <span className="text-[10.5px] text-[#8a8d88] block">{n.updatedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          FAVORITE AYAHS MODAL (الآيات المفضلة المحفوظة)
         ===================================================================== */}
      {isFavoritesModalOpen && (
        <div
          onClick={() => setIsFavoritesModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#1b8a4e] fill-[#1b8a4e]" />
                <h3 className="font-bold text-base text-[#1f2421]">
                  الآيات المفضلة ({toArabicDigits(Object.values(favoriteAyahs).length)})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFavoritesModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {Object.values(favoriteAyahs).length === 0 ? (
                <div className="py-12 text-center text-xs text-[#7a7d78]">
                  لم تقم بإضافة آيات إلى المفضلة بعد. اضغط على أيقونة المفضلة في قائمة الآية لحفظها.
                </div>
              ) : (
                Object.values(favoriteAyahs).map((fav) => (
                  <div
                    key={fav.key}
                    className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1b8a4e]">
                        سورة {fav.surahName}: الآية {toArabicDigits(fav.ayahNumberInSurah)} · ص{' '}
                        {toArabicDigits(fav.page)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsFavoritesModalOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(fav.page, fav.ayahNumberInSurah, fav.surahNumber);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f2ed] text-[#1b8a4e] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...favoriteAyahs };
                            delete next[fav.key];
                            setFavoriteAyahs(next);
                            localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
                          }}
                          className="text-[#7a7d78] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      data-quran-preserve="true"
                      dir="rtl"
                      className="font-mushaf-uthmani text-lg text-[#1f2421] leading-loose"
                    >
                      ﴿ {fav.text} ﴾
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Audio & MP3 Quran Reciters Bottom Sheet */}
      <AudioRecitersBottomSheet
        isOpen={isAudioRecitersOpen}
        onClose={() => setIsAudioRecitersOpen(false)}
        currentSurahNumber={currentSurahNumber}
        currentSurahName={currentSurahName}
        currentAyahNumber={selectedAyah?.numberInSurah}
        selectedReciter={selectedReciter}
        onSelectReciter={(r) => {
          if (!activeMushafEditionRef.current.supportsAudioAndTarteel) {
            showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
            return;
          }
          if (!isSurahAvailableForReciter(r, currentSurahNumber)) {
            showToast(`سورة ${currentSurahName} غير مسجلة بصوت القارئ ${r.name}`);
            return;
          }
          setSelectedReciter(r);
          saveSelectedReciter(r);
          const targetAyah =
            selectedAyah || (activePageAyahs.length > 0 ? activePageAyahs[0] : null);
          if (targetAyah) {
            if (!selectedAyah) setSelectedAyah(targetAyah);
            void handlePlayAyahAudio(targetAyah, r);
          } else {
            if (!r.server) {
              setIsPlayingAyahAudio(false);
              showToast(`لا يتوفر ملف سورة متاح للقارئ ${r.name}`);
              return;
            }
            const surahUrl = getSurahAudioUrl(r.server, currentSurahNumber);
            setIsPlayingAyahAudio(true);
            unifiedAudioEngine.playTrack(
              {
                id: `mushaf-surah-${currentSurahNumber}-${r.id}`,
                section: 'mushaf-ayah',
                title: `سورة ${currentSurahName}`,
                reciterName: r.name,
                surahOrDhikrName: currentSurahName,
                trackNumber: currentSurahNumber,
                primaryUrl: surahUrl
              },
              {
                onPlay: () => setIsPlayingAyahAudio(true),
                onPause: () => setIsPlayingAyahAudio(false),
                onEnded: () => setIsPlayingAyahAudio(false),
                onError: () => {
                  setIsPlayingAyahAudio(false);
                  showToast('تعذّر تشغيل السورة بصوت هذا القارئ حالياً');
                },
                onSectionPreempted: () => setIsPlayingAyahAudio(false)
              }
            );
          }
          showToast(`جاري التلاوة بصوت القارئ: ${r.name}`);
        }}
        isPlaying={isPlayingAyahAudio}
        onTogglePlay={() => {
          if (!activeMushafEditionRef.current.supportsAudioAndTarteel) {
            unifiedAudioEngine.stopSection('mushaf-ayah');
            setIsPlayingAyahAudio(false);
            showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
            return;
          }
          if (isPlayingAyahAudio) {
            unifiedAudioEngine.stopSection('mushaf-ayah');
            setIsPlayingAyahAudio(false);
            return;
          }
          const targetAyah =
            selectedAyah || (activePageAyahs.length > 0 ? activePageAyahs[0] : null);
          if (targetAyah) {
            void handlePlayAyahAudio(targetAyah);
          }
        }}
        onOpenQiraatModal={() => setIsQiraatModalOpen(true)}
        activeRiwayahName={selectedRiwayah.name}
      />

      {/* Hierarchical Qira'at Tree Modal */}
      <QiraatTreeModal
        isOpen={isQiraatModalOpen}
        onClose={() => setIsQiraatModalOpen(false)}
        selectedRiwayahId={selectedRiwayah.id}
        onSelectRiwayah={(r) => {
          setSelectedRiwayah(r);
          saveRiwayahId(r.id);
          const matching = RECITERS_LIST.find((rec) => rec.riwayahId === r.id);
          if (matching) {
            setSelectedReciter(matching);
            saveSelectedReciter(matching);
          }
          showToast(`تم تفعيل: ${r.name}`);
        }}
      />

      {/* Unified Verse Share Modal (صورة | نص | مسموعة مع ٥ ألوان ومعاينة فورية) */}
      {selectedAyah && activeMushafEdition.supportsAudioAndTarteel && (
        <AyahImageCardModal
          isOpen={isImageCardModalOpen}
          onClose={() => setIsImageCardModalOpen(false)}
          ayahText={selectedAyah.text}
          surahNumber={selectedAyah.surah.number}
          surahName={selectedAyah.surah.name}
          ayahNumber={selectedAyah.numberInSurah}
          endAyahNumber={selectedAyah.numberInSurah}
          availableAyahs={currentSurahAyahsOnPage.map((a) => ({
            numberInSurah: a.numberInSurah,
            text: a.text
          }))}
          pageNumber={currentPage}
          initialReciterFolder={selectedReciter.everyAyahFolder}
          selectedReciter={selectedReciter}
          riwayahLabel={isRiwayahEdition ? activeMushafEditionMeta.shortName : undefined}
          onTextShare={() => void handleTextShareSelectedAyah(selectedAyah)}
          onToast={showToast}
        />
      )}

      {/* Surahs Index Modal (فهرس السور الـ ١١٤ — Virtualized & Ghost-Free) */}
      {isSurahModalOpen && (
        <div
          onClick={() => setIsSurahModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <IslamicArch className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-[15.5px]">
                  فهرس سور القرآن الكريم (١١٤)
                </h3>
              </div>
              <button
                onClick={() => setIsSurahModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="ابحث عن اسم السورة أو رقمها..."
                value={surahSearchText}
                onChange={(e) => setSurahSearchText(e.target.value)}
                className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-[13.5px] focus:outline-none focus:border-amber-500 ${
                  isDark
                    ? 'bg-[#221f1a] border-white/10 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
            </div>

            <VirtualList
              items={SURAHS_LIST.filter(
                (s) =>
                  s.name.includes(surahSearchText) ||
                  s.englishName.toLowerCase().includes(surahSearchText.toLowerCase()) ||
                  String(s.number).includes(surahSearchText)
              )}
              itemHeight={64}
              maxHeight="60dvh"
              className="pr-1 flex-1"
              getKey={(s) => s.number}
              renderItem={(s) => {
                const targetPage = isShamarliEdition
                  ? getShamarliSurahStartPage(s.number)
                  : isRiwayahEdition && riwayahBundle && riwayahBundle.editionId === mushafEditionId
                  ? getRiwayahSurahStartPage(riwayahBundle.data, s.number)
                  : s.pageStart;
                return (
                  <div className="pb-1.5 h-full">
                    <div
                      onClick={() => {
                        goToPage(targetPage);
                        setIsSurahModalOpen(false);
                      }}
                      className={`cursor-pointer h-full flex items-center justify-between px-3 rounded-xl border ${
                        currentSurahNumber === s.number
                          ? isDark
                            ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                            : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                          : isDark
                          ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                          : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center font-mono text-[13px] ${
                            isDark
                              ? 'bg-[#2c2518] border-amber-500/30 text-amber-300'
                              : 'bg-amber-100 border-amber-300 text-amber-900'
                          }`}
                        >
                          {s.number}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-[13.5px] sm:text-sm font-bold truncate">سورة {s.name}</h4>
                          <p className="text-[11.5px] text-stone-500 truncate">
                            {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                            {isRiwayahEdition && riwayahBundle && riwayahBundle.editionId === mushafEditionId
                              ? riwayahBundle.data.surahs.find((rs) => rs.surah === s.number)
                                  ?.ayahCount ?? s.numberOfAyahs
                              : s.numberOfAyahs}{' '}
                            آية
                          </p>
                        </div>
                      </div>

                      <div className="text-left font-mono text-[13px] text-stone-500 shrink-0">
                        <span>ص {toArabicDigits(targetPage)}</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          </div>
        </div>
      )}

      {/* Ajzaa (30) & Hizbs (60) Index Modal (فهرس الأجزاء الثلاثين والأحزاب الستين — Virtualized & Ghost-Free) */}
      {isJuzModalOpen && (
        <div
          onClick={() => setIsJuzModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <IslamicArch className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-[15.5px]">
                  فهرس الأجزاء (٣٠) والأحزاب (٦٠)
                </h3>
              </div>
              <button
                onClick={() => setIsJuzModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Switcher Tabs: الأجزاء (٣٠) | الأحزاب (٦٠) */}
            <div
              className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${
                isDark ? 'bg-[#211e19] border-white/10' : 'bg-[#f4efe1] border-[#e2d6bc]'
              }`}
            >
              <button
                type="button"
                onClick={() => setJuzModalTab('juz')}
                className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                  juzModalTab === 'juz'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                الأجزاء (٣٠)
              </button>
              <button
                type="button"
                onClick={() => setJuzModalTab('hizb')}
                className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                  juzModalTab === 'hizb'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                الأحزاب (٦٠)
              </button>
            </div>

            {juzModalTab === 'juz' ? (
              <VirtualList
                items={ALL_30_JUZS}
                columns={2}
                itemHeight={84}
                maxHeight="58dvh"
                className="pr-1 flex-1"
                getKey={(jNum) => jNum}
                renderItem={(jNum) => {
                  const hizbFirst = MUSHAF_60_HIZBS[(jNum - 1) * 2];
                  const startPage = isShamarliEdition
                    ? SHAMARLI_JUZ_START_PAGES[jNum - 1] ?? 2
                    : hizbFirst
                    ? hizbFirst.page
                    : (jNum - 1) * 20 + 2;
                  const isSelected = currentJuz === jNum;
                  return (
                    <button
                      onClick={() => {
                        goToPage(startPage);
                        setIsJuzModalOpen(false);
                      }}
                      className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                            : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                          : isDark
                          ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                          : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                      }`}
                    >
                      <span className="text-[13.5px] font-bold truncate">{ARABIC_JUZ_NAMES[jNum - 1]}</span>
                      <div className="flex items-center justify-between text-[11.5px] text-stone-500 font-mono mt-1.5">
                        <span>
                          الحزبان {toEnglishHizbNumber((jNum - 1) * 2 + 1)}-
                          {toEnglishHizbNumber(jNum * 2)}
                        </span>
                        <span>ص {toWesternPageNumber(startPage)}</span>
                      </div>
                    </button>
                  );
                }}
              />
            ) : (
              <VirtualList
                items={
                  isShamarliEdition
                    ? (SHAMARLI_60_HIZBS as Array<{
                        hizb: number;
                        page: number;
                        juz: number;
                        surah: number;
                        ayah?: number;
                      }>)
                    : (MUSHAF_60_HIZBS as Array<{
                        hizb: number;
                        page: number;
                        juz: number;
                        surah: number;
                        ayah?: number;
                      }>)
                }
                columns={2}
                itemHeight={96}
                maxHeight="58dvh"
                className="pr-1 flex-1"
                getKey={(hItem) => hItem.hizb}
                renderItem={(hItem) => {
                  const isSelected = currentHizbMeta.hizb === hItem.hizb;
                  const sName =
                    SURAHS_LIST.find((s) => s.number === hItem.surah)?.name || '';
                  return (
                    <button
                      onClick={() => {
                        if (!isShamarliEdition && hItem.ayah !== undefined) {
                          goToPage(hItem.page, hItem.ayah, hItem.surah);
                          showToast(
                            `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(hItem.hizb)} — سورة ${sName}: الآية ${toArabicDigits(hItem.ayah)} (ص ${toWesternPageNumber(hItem.page)})`
                          );
                        } else {
                          goToPage(hItem.page);
                          showToast(
                            `الانتقال إلى الحزب ${toEnglishHizbNumber(hItem.hizb)} — سورة ${sName} (ص ${toWesternPageNumber(hItem.page)})`
                          );
                        }
                        setIsJuzModalOpen(false);
                      }}
                      className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                            : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                          : isDark
                          ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                          : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13.5px] font-extrabold inline-flex items-center gap-1">
                          <span>الحزب</span>
                          <span dir="ltr" data-no-dom-translate="true">
                            {toEnglishHizbNumber(hItem.hizb)}
                          </span>
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                          الجزء {toArabicDigits(hItem.juz)}
                        </span>
                      </div>
                      <div className="text-[12.5px] opacity-85 mt-1 truncate">
                        {!isShamarliEdition && hItem.ayah !== undefined
                          ? `سورة ${sName}: الآية ${toArabicDigits(hItem.ayah)}`
                          : `سورة ${sName}`}
                      </div>
                      <div className="text-[11.5px] text-stone-500 font-mono mt-1 text-left">
                        ص {toWesternPageNumber(hItem.page)}
                      </div>
                    </button>
                  );
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Jump To Page & Ayah Search Modal */}
      {isJumpModalOpen && (
        <div
          onClick={() => setIsJumpModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <h3 className="font-bold text-[15.5px]">
                {jumpModalTab === 'search'
                  ? 'البحث في آيات القرآن الكريم'
                  : `الانتقال إلى صفحة في المصحف (${toArabicDigits(activeMushafEdition.minPage)} – ${toArabicDigits(activeMushafEdition.maxPage)})`}
              </h3>
              <button
                onClick={() => setIsJumpModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Switcher Tabs: الانتقال إلى صفحة | البحث في الآيات */}
            <div
              className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${
                isDark ? 'bg-[#211e19] border-white/10' : 'bg-[#f4efe1] border-[#e2d6bc]'
              }`}
            >
              <button
                type="button"
                data-testid="jump-tab-page"
                onClick={() => setJumpModalTab('page')}
                className={`py-2 rounded-xl text-[13px] font-extrabold cursor-pointer ${
                  jumpModalTab === 'page'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                الانتقال إلى صفحة
              </button>
              <button
                type="button"
                data-testid="jump-tab-search"
                onClick={() => setJumpModalTab('search')}
                className={`py-2 rounded-xl text-[13px] font-extrabold cursor-pointer ${
                  jumpModalTab === 'search'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                البحث في الآيات
              </button>
            </div>

            {jumpModalTab === 'page' ? (
              <>
                <form onSubmit={handleJumpSubmit} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={activeMushafEdition.minPage}
                      max={activeMushafEdition.maxPage}
                      autoFocus
                      placeholder={`أدخل رقم الصفحة (مثلاً: ${currentPage})`}
                      value={jumpInputValue}
                      onChange={(e) => setJumpInputValue(e.target.value)}
                      className={`flex-1 px-4 py-2.5 rounded-xl border font-mono text-center text-lg font-bold focus:outline-none focus:border-amber-500 ${
                        isDark
                          ? 'bg-[#221f1a] border-amber-500/40 text-amber-300'
                          : 'bg-white border-amber-400 text-amber-900'
                      }`}
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white font-bold text-[13.5px] cursor-pointer shrink-0"
                    >
                      انتقال
                    </button>
                  </div>
                </form>

                <div className="text-[11.5px] font-bold opacity-70">
                  أو اختر الصفحة مباشرة من الفهرس السريع:
                </div>

                <VirtualList
                  items={editionPagesList}
                  columns={4}
                  itemHeight={48}
                  maxHeight="40dvh"
                  className="pr-1 flex-1"
                  getKey={(p) => p}
                  renderItem={(pageNum) => {
                    const isSelected = currentPage === pageNum;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          goToPage(pageNum);
                          setIsJumpModalOpen(false);
                        }}
                        className={`h-full rounded-xl border font-mono text-xs font-bold flex items-center justify-center cursor-pointer ${
                          isSelected
                            ? isDark
                              ? 'bg-[#2d2517] border-amber-500 text-amber-200'
                              : 'bg-[#fdf2d7] border-amber-500 text-amber-950'
                            : isDark
                            ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                            : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }}
                />
              </>
            ) : (
              <div className="flex flex-col space-y-3 min-h-0 flex-1">
                <div className="relative">
                  <input
                    type="text"
                    autoFocus
                    dir="rtl"
                    data-testid="ayah-search-input"
                    placeholder="اكتب كلمة أو جملة من الآية للبحث..."
                    value={ayahSearchQuery}
                    onChange={(e) => setAyahSearchQuery(e.target.value)}
                    className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-[13.5px] focus:outline-none focus:border-amber-500 ${
                      isDark
                        ? 'bg-[#221f1a] border-white/10 text-white'
                        : 'bg-white border-stone-300 text-stone-900'
                    }`}
                  />
                  <Search className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 max-h-[44dvh] pr-0.5">
                  {ayahSearchQuery.trim().length < 2 ? (
                    <div className="py-8 text-center text-xs opacity-70">
                      أدخل كلمتين على الأقل أو حرفين للبحث الفوري في المصحف الشريف (مصحف المدينة — مجمع الملك فهد لطباعة المصحف الشريف).
                    </div>
                  ) : isSearchingAyahs ? (
                    <div className="py-8 text-center text-xs opacity-70">جاري البحث في آيات المصحف...</div>
                  ) : ayahSearchError ? (
                    <div className="py-8 text-center text-xs text-rose-500">{ayahSearchError}</div>
                  ) : ayahSearchResults.length === 0 ? (
                    <div className="py-8 text-center text-xs opacity-70">
                      لم يتم العثور على آيات مطابقة لعبارة البحث.
                    </div>
                  ) : (
                    ayahSearchResults.map((resItem) => {
                      const targetResPage = isShamarliEdition
                        ? getShamarliSurahStartPage(resItem.surahNumber)
                        : resItem.page;
                      return (
                      <button
                        key={`${resItem.surahNumber}:${resItem.ayahNumber}`}
                        type="button"
                        onClick={() => {
                          if (isShamarliEdition) {
                            goToPage(targetResPage);
                          } else {
                            goToPage(resItem.page, resItem.ayahNumber, resItem.surahNumber);
                            setIsAyahSheetOpen(true);
                          }
                          setIsJumpModalOpen(false);
                        }}
                        className={`w-full text-right p-3 rounded-2xl border transition-colors cursor-pointer space-y-1.5 ${
                          isDark
                            ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-[#f2ede2]'
                            : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-900'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11.5px] font-bold text-[#1b8a4e]">
                          <span>
                            سورة {resItem.surahName} · الآية {toArabicDigits(resItem.ayahNumber)}
                          </span>
                          <span className="font-mono text-stone-500">
                            ص {toWesternPageNumber(targetResPage)}
                          </span>
                        </div>
                        <p
                          dir="rtl"
                          data-quran-preserve="true"
                          className="font-mushaf-uthmani text-[16px] leading-loose line-clamp-2"
                        >
                          {resItem.textUthmani}
                        </p>
                      </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div
              className={`mt-2.5 pt-2 border-t text-[11px] text-center leading-relaxed ${
                isDark ? 'border-white/10 text-neutral-400' : 'border-stone-200 text-stone-600'
              }`}
            >
              النص والخط: مجمع الملك فهد لطباعة المصحف الشريف عبر quran-text by quran-ws — https://github.com/quran-ws/quran-text — CC BY 4.0
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Mushaf-Only 3-Theme Picker Modal (أبيض، فستقي فاتح #E3F0D8، كريمي فاتح) — Completely Separate from App Themes */}
      {isMushafThemeModalOpen && (
        <div
          data-testid="mushaf-theme-picker"
          onClick={() => setIsMushafThemeModalOpen(false)}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4 max-h-[88dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div>
                <h3 className="font-extrabold text-[15.5px]">مظهر صفحة المصحف</h3>
                <p className="text-[11.5px] opacity-70 mt-0.5">
                  مستقل عن مظهر بقية التطبيق ويُحفظ تلقائيًا
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMushafThemeModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-0.5">
              <div className="grid grid-cols-3 gap-2.5">
                {MUSHAF_THEMES.map((item) => {
                  const isSelected = mushafThemeId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-mushaf-theme-choice={item.id}
                      aria-pressed={isSelected}
                      onClick={() => {
                        handleSelectMushafTheme(item.id);
                        setIsMushafThemeModalOpen(false);
                      }}
                      className="flex flex-col items-center gap-2 p-2.5 rounded-2xl border-2 transition-transform active:scale-95 cursor-pointer text-center"
                      style={{
                        backgroundColor: item.bg,
                        borderColor: isSelected ? item.frameCorner : item.frameInner,
                        color: item.ink,
                        boxShadow: isSelected ? `0 0 0 2px ${item.frameOuter}` : undefined
                      }}
                    >
                      <div
                        className="w-full h-10 rounded-xl border p-1 flex flex-col justify-between"
                        style={{
                          backgroundColor: item.bg,
                          borderColor: item.frameOuter
                        }}
                      >
                        <div
                          className="w-full h-3 rounded-md border flex items-center justify-center text-[8px] font-bold"
                          style={{
                            backgroundColor: item.surahBg,
                            borderColor: item.surahBorder,
                            color: item.surahText
                          }}
                        >
                          سُورَةُ الفاتحة
                        </div>
                        <div className="space-y-0.5 px-1">
                          <div className="h-[2px] rounded-full w-full opacity-55" style={{ backgroundColor: item.ink }} />
                          <div className="h-[2px] rounded-full w-4/5 mx-auto opacity-40" style={{ backgroundColor: item.ink }} />
                        </div>
                      </div>
                      <span className="text-xs font-extrabold leading-tight">{item.name}</span>
                      <span
                        dir="ltr"
                        className="text-[10px] font-mono opacity-75"
                        style={{ color: item.metaMuted }}
                      >
                        {item.bg}
                      </span>
                      {isSelected && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: item.surahBg,
                            color: item.metaText
                          }}
                        >
                          <Check className="w-3 h-3" />
                          مُفعل
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Extensible Mushaf Edition Selector ("نوع المصحف") inside Themes modal only — Madinah, Shamarli + 7 King Fahd Riwayat */}
              <div
                className={`pt-3.5 border-t space-y-2.5 ${
                  isDark ? 'border-white/10' : 'border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-extrabold">نوع المصحف</span>
                  <span className="text-[11px] opacity-70 truncate max-w-[180px]">
                    {activeMushafEditionMeta.shortName}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع المصحف">
                  {MUSHAF_EDITIONS.map((ed) => {
                    const isSelected = mushafEditionId === ed.id;
                    const localized = getLocalizedMushafEditionMeta(ed, uiLanguage);
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        data-testid={`mushaf-edition-choice-${ed.id}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          if (ed.id !== mushafEditionId) {
                            handleSelectMushafEdition(ed.id);
                          }
                          setIsMushafThemeModalOpen(false);
                        }}
                        className={`p-2.5 rounded-2xl border-2 text-right transition-all active:scale-95 cursor-pointer flex flex-col justify-between gap-1 ${
                          isSelected
                            ? isDark
                              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100'
                              : 'bg-[#eef6ec] border-[#1E5236] text-[#173a25]'
                            : isDark
                            ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                            : 'bg-[#faf7ef] border-[#ded5be] hover:bg-[#f2ecdc] text-stone-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-[12px] font-extrabold leading-snug">
                            {localized.name}
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1E5236] dark:text-emerald-400" />
                          )}
                        </div>
                        <span className="text-[10px] opacity-75 leading-snug">
                          {localized.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unified Index & Navigation Modal triggered by compact (ف) button in Integrated Bottom Bar */}
      {isIndexNavModalOpen && (
        <div
          data-testid="mushaf-index-nav-modal"
          onClick={() => setIsIndexNavModalOpen(false)}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#181613] border-emerald-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-[#1E5236]/40 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div>
                <h3 className="font-extrabold text-[15.5px]">الفهرس والتنقل</h3>
                <p className="text-[11.5px] opacity-75 mt-0.5">
                  سورة {currentSurahName} · {currentJuzVerbal} · الحزب{' '}
                  {currentHizbQuarterDisplay.englishHizbStr} · صفحة {toWesternPageNumber(currentPage)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsIndexNavModalOpen(false)}
                className="text-stone-400 hover:text-emerald-600 p-1 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="index-nav-page-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setJumpModalTab('page');
                  setIsJumpModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <BookOpen className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">
                    الصفحات ({toArabicDigits(activeMushafEdition.minPage)}–{toArabicDigits(activeMushafEdition.maxPage)})
                  </div>
                  <div className="text-[11px] opacity-70">انتقال سريع لأي صفحة</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-surah-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setIsSurahModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <IslamicArch className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">فهرس السور (١١٤)</div>
                  <div className="text-[11px] opacity-70">سورة {currentSurahName}</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-juz-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setJuzModalTab('juz');
                  setIsJuzModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <List className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">الأجزاء (٣٠)</div>
                  <div className="text-[11px] opacity-70">{currentJuzVerbal}</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-hizb-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setJuzModalTab('hizb');
                  setIsJuzModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <Bookmark className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">الأحزاب (٦٠)</div>
                  <div className="text-[11px] opacity-70">
                    الحزب {currentHizbQuarterDisplay.englishHizbStr}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-search-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setJumpModalTab('search');
                  setIsJumpModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <Search className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">البحث في الآيات</div>
                  <div className="text-[11px] opacity-70">ابحث بأي كلمة قرآنية</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-reciters-btn"
                onClick={() => {
                  if (!activeMushafEditionRef.current.supportsAudioAndTarteel) {
                    showToast('التلاوة الصوتية غير متاحة لهذه الرواية بعد');
                    return;
                  }
                  setIsIndexNavModalOpen(false);
                  setIsAudioRecitersOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <Volume2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">القراء والروايات</div>
                  <div className="text-[11px] opacity-70 truncate max-w-[110px]">
                    {selectedReciter.name}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-bookmarks-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setIsBookmarksSheetOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <Bookmark className="w-5 h-5 text-rose-600 fill-current shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">الفواصل الملونة</div>
                  <div className="text-[11px] opacity-70">حفظ موضع القراءة</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="index-nav-favorites-btn"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  setIsFavoritesModalOpen(true);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620]'
                    : 'bg-[#f8f5ec] border-[#dfd3b6] hover:bg-[#f2ebd8]'
                }`}
              >
                <Heart className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-[13px] font-extrabold">الآيات المفضلة</div>
                  <div className="text-[11px] opacity-70">مراجعة المحفوظات</div>
                </div>
              </button>
            </div>

            {/* Scholarly info shortcuts for current Surah */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  openSurahScholarlyModal(currentSurahNumber, 'virtue');
                }}
                className="flex-1 py-2 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors bg-emerald-700/10 border-emerald-700/30 text-emerald-800 dark:text-emerald-300"
              >
                فضل سورة {currentSurahName} (ف)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsIndexNavModalOpen(false);
                  openSurahScholarlyModal(currentSurahNumber, 'reason');
                }}
                className="flex-1 py-2 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors bg-emerald-700/10 border-emerald-700/30 text-emerald-800 dark:text-emerald-300"
              >
                سبب نزول سورة {currentSurahName} (س)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Surah Virtues (ف) and Reasons for Revelation (س) Modal */}
      <SurahScholarlyModal
        isOpen={scholarlyModalState.isOpen}
        surahNumber={scholarlyModalState.surahNumber}
        initialTab={scholarlyModalState.initialTab}
        isDark={isDark}
        onClose={() =>
          setScholarlyModalState((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
};
