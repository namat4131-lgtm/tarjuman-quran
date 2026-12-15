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
  Mic,
  MicOff,
  ArrowRight
} from 'lucide-react';
import {
  IslamicOrnament,
  IslamicArch
} from '../components/IslamicIcons';
import {
  SURAHS_LIST,
  getSurahBannerCirclesMeta,
  getPageSurahBanners
} from '../data/quranData';
import { VirtualList } from '../components/VirtualList';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

const ALL_30_JUZS = Array.from({ length: 30 }, (_, i) => i + 1);
const ALL_604_PAGES = Array.from({ length: 604 }, (_, i) => i + 1);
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
  getReciterAyahOrSurahAudioUrl
} from '../data/recitersData';
import { Reciter, RiwayahItem, Theme } from '../types';
import { sanitizeQuranText, sanitizeIslamicText } from '../utils/arabicTextSanitizer';
import { AyahImageCardModal } from '../components/AyahImageCardModal';
import { QiraatTreeModal } from '../components/QiraatTreeModal';
import { AudioRecitersBottomSheet } from '../components/AudioRecitersBottomSheet';
import { SurahScholarlyModal } from '../components/SurahScholarlyModal';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { apiUrl } from '../utils/apiBase';
import {
  preloadMushafFont,
  useMushafFontReady,
  MUSHAF_KFGQPC_FONT_STACK
} from '../utils/mushafFontLoader';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';
import { appendOfficialBrandStamp, copyTextToClipboardSafe } from '../utils/copyHadithHelper';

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
export function toWesternPageNumber(page: number | string): string {
  const normalized = String(page)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validPage = !isNaN(parsed) ? Math.max(1, Math.min(604, parsed)) : 1;
  return String(validPage);
}

/**
 * Canonical Hizb Number Formatter (1 .. 60):
 * Guarantees clean English Numerals (1, 2, 3, 4 ... 60) across all 604 pages.
 */
export function toEnglishHizbNumber(hizb: number | string): string {
  const normalized = String(hizb)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validHizb = !isNaN(parsed) ? Math.max(1, Math.min(60, parsed)) : 1;
  return String(validHizb);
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
      ? 'w-[42px] h-[42px] sm:w-[46px] sm:h-[46px]'
      : 'w-[32px] h-[32px] sm:w-[36px] sm:h-[36px]';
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
      className={`relative inline-flex items-center justify-center shrink-0 select-none transition-transform active:scale-95 p-0 m-0 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${dimClass}`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className={`absolute inset-0 w-full h-full block pointer-events-none ${
          isDark ? 'text-[#c2a46d]' : 'text-[#b3945b]'
        }`}
      >
        <circle
          cx="24"
          cy="24"
          r="22"
          fill={isDark ? '#1c1813' : '#f6efe0'}
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <circle
          cx="24"
          cy="24"
          r="18.5"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeDasharray="2 1.5"
        />
      </svg>
      <span
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
          lineHeight: 1
        }}
        className={`absolute inset-0 z-10 flex items-center justify-center text-center font-extrabold select-none pointer-events-none ${
          size === 'md'
            ? 'text-[16px] sm:text-[18px]'
            : 'text-[13.5px] sm:text-[15px]'
        } ${isDark ? 'text-[#e3c994]' : 'text-[#6e5227]'}`}
      >
        {letter}
      </span>
    </button>
  );
};

/**
 * Canonical Mushaf Page Number Oval Frame (إطار بيضاوي كلاسيكي لرقم الصفحة في أسفل المصحف):
 * - Double-ring golden oval frame with delicate classical side botanical finials.
 * - Centered cleanly at the bottom of the Mushaf page.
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
      className="relative inline-flex items-center justify-center w-[98px] sm:w-[110px] h-[34px] sm:h-[36px] cursor-pointer group select-none"
      title="اضغط للانتقال إلى صفحة"
      aria-label={`Page ${westernPageStr}`}
    >
      <svg
        className={`w-full h-full transition-colors ${
          isDark
            ? 'text-[#cfa95d] group-hover:text-[#e6c781]'
            : 'text-[#b58932] group-hover:text-[#8c651c]'
        }`}
        viewBox="0 0 120 38"
        fill="none"
      >
        {/* Delicate horizontal botanical side finials */}
        <path
          d="M14 19 C9.5 15.5 6 16.5 3.5 19 C6 21.5 9.5 22.5 14 19 Z"
          fill="currentColor"
          opacity="0.82"
        />
        <path
          d="M106 19 C110.5 15.5 114 16.5 116.5 19 C114 21.5 110.5 22.5 106 19 Z"
          fill="currentColor"
          opacity="0.82"
        />
        {/* Outer classic oval frame */}
        <ellipse
          cx="60"
          cy="19"
          rx="44"
          ry="15.5"
          fill={isDark ? '#1d1810' : '#fdf7e7'}
          stroke="currentColor"
          strokeWidth="1.65"
        />
        {/* Inner fine double oval ring */}
        <ellipse
          cx="60"
          cy="19"
          rx="39.5"
          ry="12.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.85"
          opacity="0.72"
        />
        {/* Subtle top & bottom cardinal gold accents */}
        <circle cx="60" cy="4.2" r="1.2" fill="currentColor" />
        <circle cx="60" cy="33.8" r="1.2" fill="currentColor" />
      </svg>
      <span
        dir="ltr"
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Amiri', 'Cairo', 'Tajawal', serif",
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
        }}
        className={`absolute inset-0 flex items-center justify-center text-center text-[16px] sm:text-[17px] font-bold leading-none tracking-normal ${
          isDark ? 'text-[#f6e6c0]' : 'text-[#3c2a0f]'
        }`}
      >
        {westernPageStr}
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
// PREBUNDLED VERBATIM TANZIL MUSHAF PAGES (1, 24, 504, 505, 604 FOR 0ms START)
// Strictly verbatim text from data/quran-tanzil-uthmani-1.1.txt (zero alterations)
// ============================================================================
const TANZIL_BASMALAH_VARIANTS = [
  'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
  'بِّسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
] as const;

export function splitSurahStartBasmalah(
  surahNumber: number,
  ayahNumberInSurah: number,
  rawText: string
): { basmalahText: string | null; ayahText: string } {
  // Surah 1:1 IS the Basmalah itself; Surah 9 (At-Tawbah) has no Basmalah.
  if (ayahNumberInSurah !== 1 || surahNumber === 1 || surahNumber === 9) {
    return { basmalahText: null, ayahText: rawText };
  }
  for (const variant of TANZIL_BASMALAH_VARIANTS) {
    if (rawText === variant) {
      return { basmalahText: variant, ayahText: '' };
    }
    if (rawText.startsWith(variant + ' ')) {
      return {
        basmalahText: variant,
        ayahText: rawText.slice(variant.length + 1)
      };
    }
  }
  return { basmalahText: null, ayahText: rawText };
}

const PREBUNDLED_MUSHAF_PAGES: Record<number, PageAyah[]> = {
  1: [
    {
      number: 1,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 2,
      numberInSurah: 2,
      text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 3,
      numberInSurah: 3,
      text: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 4,
      numberInSurah: 4,
      text: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 5,
      numberInSurah: 5,
      text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 6,
      numberInSurah: 6,
      text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    },
    {
      number: 7,
      numberInSurah: 7,
      text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' }
    }
  ],
  24: [
    {
      number: 161,
      numberInSurah: 154,
      text: 'وَلَا تَقُولُوا۟ لِمَن يُقْتَلُ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتٌۢ ۚ بَلْ أَحْيَآءٌ وَلَـٰكِن لَّا تَشْعُرُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 162,
      numberInSurah: 155,
      text: 'وَلَنَبْلُوَنَّكُم بِشَىْءٍ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ وَنَقْصٍ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّـٰبِرِينَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 163,
      numberInSurah: 156,
      text: 'ٱلَّذِينَ إِذَآ أَصَـٰبَتْهُم مُّصِيبَةٌ قَالُوٓا۟ إِنَّا لِلَّهِ وَإِنَّآ إِلَيْهِ رَٰجِعُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 164,
      numberInSurah: 157,
      text: 'أُو۟لَـٰٓئِكَ عَلَيْهِمْ صَلَوَٰتٌ مِّن رَّبِّهِمْ وَرَحْمَةٌ ۖ وَأُو۟لَـٰٓئِكَ هُمُ ٱلْمُهْتَدُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 165,
      numberInSurah: 158,
      text: '۞ إِنَّ ٱلصَّفَا وَٱلْمَرْوَةَ مِن شَعَآئِرِ ٱللَّهِ ۖ فَمَنْ حَجَّ ٱلْبَيْتَ أَوِ ٱعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا ۚ وَمَن تَطَوَّعَ خَيْرًا فَإِنَّ ٱللَّهَ شَاكِرٌ عَلِيمٌ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 166,
      numberInSurah: 159,
      text: 'إِنَّ ٱلَّذِينَ يَكْتُمُونَ مَآ أَنزَلْنَا مِنَ ٱلْبَيِّنَـٰتِ وَٱلْهُدَىٰ مِنۢ بَعْدِ مَا بَيَّنَّـٰهُ لِلنَّاسِ فِى ٱلْكِتَـٰبِ ۙ أُو۟لَـٰٓئِكَ يَلْعَنُهُمُ ٱللَّهُ وَيَلْعَنُهُمُ ٱللَّـٰعِنُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 167,
      numberInSurah: 160,
      text: 'إِلَّا ٱلَّذِينَ تَابُوا۟ وَأَصْلَحُوا۟ وَبَيَّنُوا۟ فَأُو۟لَـٰٓئِكَ أَتُوبُ عَلَيْهِمْ ۚ وَأَنَا ٱلتَّوَّابُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 168,
      numberInSurah: 161,
      text: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ وَمَاتُوا۟ وَهُمْ كُفَّارٌ أُو۟لَـٰٓئِكَ عَلَيْهِمْ لَعْنَةُ ٱللَّهِ وَٱلْمَلَـٰٓئِكَةِ وَٱلنَّاسِ أَجْمَعِينَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 169,
      numberInSurah: 162,
      text: 'خَـٰلِدِينَ فِيهَا ۖ لَا يُخَفَّفُ عَنْهُمُ ٱلْعَذَابُ وَلَا هُمْ يُنظَرُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    },
    {
      number: 170,
      numberInSurah: 163,
      text: 'وَإِلَـٰهُكُمْ إِلَـٰهٌ وَٰحِدٌ ۖ لَّآ إِلَـٰهَ إِلَّا هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' }
    }
  ],
  504: [
    {
      number: 4525,
      numberInSurah: 15,
      text: 'وَوَصَّيْنَا ٱلْإِنسَـٰنَ بِوَٰلِدَيْهِ إِحْسَـٰنًا ۖ حَمَلَتْهُ أُمُّهُۥ كُرْهًا وَوَضَعَتْهُ كُرْهًا ۖ وَحَمْلُهُۥ وَفِصَـٰلُهُۥ ثَلَـٰثُونَ شَهْرًا ۚ حَتَّىٰٓ إِذَا بَلَغَ أَشُدَّهُۥ وَبَلَغَ أَرْبَعِينَ سَنَةً قَالَ رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَـٰلِحًا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4526,
      numberInSurah: 16,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا۟ وَنَتَجَاوَزُ عَن سَيِّـَٔاتِهِمْ فِىٓ أَصْحَـٰبِ ٱلْجَنَّةِ ۖ وَعْدَ ٱلصِّدْقِ ٱلَّذِى كَانُوا۟ يُوعَدُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4527,
      numberInSurah: 17,
      text: 'وَٱلَّذِى قَالَ لِوَٰلِدَيْهِ أُفٍّ لَّكُمَآ أَتَعِدَانِنِىٓ أَنْ أُخْرَجَ وَقَدْ خَلَتِ ٱلْقُرُونُ مِن قَبْلِى وَهُمَا يَسْتَغِيثَانِ ٱللَّهَ وَيْلَكَ ءَامِنْ إِنَّ وَعْدَ ٱللَّهِ حَقٌّ فَيَقُولُ مَا هَـٰذَآ إِلَّآ أَسَـٰطِيرُ ٱلْأَوَّلِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4528,
      numberInSurah: 18,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ حَقَّ عَلَيْهِمُ ٱلْقَوْلُ فِىٓ أُمَمٍ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ ٱلْجِنِّ وَٱلْإِنسِ ۖ إِنَّهُمْ كَانُوا۟ خَـٰسِرِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4529,
      numberInSurah: 19,
      text: 'وَلِكُلٍّ دَرَجَـٰتٌ مِّمَّا عَمِلُوا۟ ۖ وَلِيُوَفِّيَهُمْ أَعْمَـٰلَهُمْ وَهُمْ لَا يُظْلَمُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4530,
      numberInSurah: 20,
      text: 'وَيَوْمَ يُعْرَضُ ٱلَّذِينَ كَفَرُوا۟ عَلَى ٱلنَّارِ أَذْهَبْتُمْ طَيِّبَـٰتِكُمْ فِى حَيَاتِكُمُ ٱلدُّنْيَا وَٱسْتَمْتَعْتُم بِهَا فَٱلْيَوْمَ تُجْزَوْنَ عَذَابَ ٱلْهُونِ بِمَا كُنتُمْ تَسْتَكْبِرُونَ فِى ٱلْأَرْضِ بِغَيْرِ ٱلْحَقِّ وَبِمَا كُنتُمْ تَفْسُقُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    }
  ],
  505: [
    {
      number: 4531,
      numberInSurah: 21,
      text: '۞ وَٱذْكُرْ أَخَا عَادٍ إِذْ أَنذَرَ قَوْمَهُۥ بِٱلْأَحْقَافِ وَقَدْ خَلَتِ ٱلنُّذُرُ مِنۢ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِۦٓ أَلَّا تَعْبُدُوٓا۟ إِلَّا ٱللَّهَ إِنِّىٓ أَخَافُ عَلَيْكُمْ عَذَابَ يَوْمٍ عَظِيمٍ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4532,
      numberInSurah: 22,
      text: 'قَالُوٓا۟ أَجِئْتَنَا لِتَأْفِكَنَا عَنْ ءَالِهَتِنَا فَأْتِنَا بِمَا تَعِدُنَآ إِن كُنتَ مِنَ ٱلصَّـٰدِقِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4533,
      numberInSurah: 23,
      text: 'قَالَ إِنَّمَا ٱلْعِلْمُ عِندَ ٱللَّهِ وَأُبَلِّغُكُم مَّآ أُرْسِلْتُ بِهِۦ وَلَـٰكِنِّىٓ أَرَىٰكُمْ قَوْمًا تَجْهَلُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4534,
      numberInSurah: 24,
      text: 'فَلَمَّا رَأَوْهُ عَارِضًا مُّسْتَقْبِلَ أَوْدِيَتِهِمْ قَالُوا۟ هَـٰذَا عَارِضٌ مُّمْطِرُنَا ۚ بَلْ هُوَ مَا ٱسْتَعْجَلْتُم بِهِۦ ۖ رِيحٌ فِيهَا عَذَابٌ أَلِيمٌ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4535,
      numberInSurah: 25,
      text: 'تُدَمِّرُ كُلَّ شَىْءٍۭ بِأَمْرِ رَبِّهَا فَأَصْبَحُوا۟ لَا يُرَىٰٓ إِلَّا مَسَـٰكِنُهُمْ ۚ كَذَٰلِكَ نَجْزِى ٱلْقَوْمَ ٱلْمُجْرِمِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4536,
      numberInSurah: 26,
      text: 'وَلَقَدْ مَكَّنَّـٰهُمْ فِيمَآ إِن مَّكَّنَّـٰكُمْ فِيهِ وَجَعَلْنَا لَهُمْ سَمْعًا وَأَبْصَـٰرًا وَأَفْـِٔدَةً فَمَآ أَغْنَىٰ عَنْهُمْ سَمْعُهُمْ وَلَآ أَبْصَـٰرُهُمْ وَلَآ أَفْـِٔدَتُهُم مِّن شَىْءٍ إِذْ كَانُوا۟ يَجْحَدُونَ بِـَٔايَـٰتِ ٱللَّهِ وَحَاقَ بِهِم مَّا كَانُوا۟ بِهِۦ يَسْتَهْزِءُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4537,
      numberInSurah: 27,
      text: 'وَلَقَدْ أَهْلَكْنَا مَا حَوْلَكُم مِّنَ ٱلْقُرَىٰ وَصَرَّفْنَا ٱلْـَٔايَـٰتِ لَعَلَّهُمْ يَرْجِعُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    },
    {
      number: 4538,
      numberInSurah: 28,
      text: 'فَلَوْلَا نَصَرَهُمُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ قُرْبَانًا ءَالِهَةًۢ ۖ بَلْ ضَلُّوا۟ عَنْهُمْ ۚ وَذَٰلِكَ إِفْكُهُمْ وَمَا كَانُوا۟ يَفْتَرُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' }
    }
  ],
  604: [
    {
      number: 6222,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ قُلْ هُوَ ٱللَّهُ أَحَدٌ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' }
    },
    {
      number: 6223,
      numberInSurah: 2,
      text: 'ٱللَّهُ ٱلصَّمَدُ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' }
    },
    {
      number: 6224,
      numberInSurah: 3,
      text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' }
    },
    {
      number: 6225,
      numberInSurah: 4,
      text: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' }
    },
    {
      number: 6226,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' }
    },
    {
      number: 6227,
      numberInSurah: 2,
      text: 'مِن شَرِّ مَا خَلَقَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' }
    },
    {
      number: 6228,
      numberInSurah: 3,
      text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' }
    },
    {
      number: 6229,
      numberInSurah: 4,
      text: 'وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' }
    },
    {
      number: 6230,
      numberInSurah: 5,
      text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' }
    },
    {
      number: 6231,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    },
    {
      number: 6232,
      numberInSurah: 2,
      text: 'مَلِكِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    },
    {
      number: 6233,
      numberInSurah: 3,
      text: 'إِلَـٰهِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    },
    {
      number: 6234,
      numberInSurah: 4,
      text: 'مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    },
    {
      number: 6235,
      numberInSurah: 5,
      text: 'ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    },
    {
      number: 6236,
      numberInSurah: 6,
      text: 'مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' }
    }
  ]
};

/**
 * Display-only verbatim Tanzil renderer:
 * - Preserves 100% of Tanzil text characters without altering any Quranic letter or diacritic.
 * - Visually hides U+06DE (۞ Rub' al-Hizb black 8-pointed star) from text flow so no black star dot disrupts reading.
 * - Emphasizes U+0670 (Dagger Alif الألف الخنجرية) cleanly via .mushaf-dagger-alif without breaking cursive Arabic joining.
 * - Styles U+06E9 (۩ Sajdah) in refined antique gold.
 */
function renderMushafDisplayText(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(\u0670|\u06DE\s?|\u06E9)/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part === '\u0670') {
      return (
        <span key={idx} className="mushaf-dagger-alif">
          {part}
        </span>
      );
    }
    if (part.startsWith('\u06DE')) {
      return (
        <span key={idx} className="sr-only" aria-hidden="true">
          {part}
        </span>
      );
    }
    if (part === '\u06E9') {
      return (
        <span key={idx} className="mushaf-sajdah-mark" aria-label="علامة سجدة التلاوة">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Refined Golden Ayah Start Marker (إطار/علامة بداية الآية):
 * - Visually marks the opening of every ayah with an authentic golden Islamic finial
 *   without covering or touching any letter or diacritic.
 * - Scales proportionally with the fitted Mushaf font size and pairs harmoniously with the gold end medallion.
 */
export const AyahStartMarker: React.FC<{
  ayahNumber: number;
  isDark?: boolean;
}> = ({ ayahNumber, isDark = false }) => {
  const strokeMain = isDark ? '#dfbb68' : '#b48328';
  const fillAccent = isDark ? '#f1d488' : '#c99738';
  return (
    <span
      data-ayah-start={ayahNumber}
      aria-hidden="true"
      className="inline-flex items-center justify-center select-none shrink-0 pointer-events-none"
      style={{
        width: '0.44em',
        height: '0.94em',
        marginLeft: '0.16em',
        marginRight: '0.04em',
        verticalAlign: '-0.12em'
      }}
    >
      <svg viewBox="0 0 12 24" className="w-full h-full overflow-visible" fill="none">
        {/* Classical curved opening bracket toward the RTL ayah start */}
        <path
          d="M9.6 2.8 C4.8 5.2 3.2 8.4 3.2 12 C3.2 15.6 4.8 18.8 9.6 21.2"
          stroke={strokeMain}
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <path
          d="M9.4 5.8 C6.8 7.6 5.9 9.7 5.9 12 C5.9 14.3 6.8 16.4 9.4 18.2"
          stroke={fillAccent}
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.82"
        />
        {/* Delicate center gold diamond jewel */}
        <polygon points="2.2,12 4.1,10.3 6.0,12 4.1,13.7" fill={fillAccent} />
      </svg>
    </span>
  );
};

/**
 * Gold Numbered Ayah End Medallion (علامة نهاية الآية الذهبية المرقّمة):
 * - Renders crisp, legible Eastern Arabic numerals (١، ٢، ...، ٢٨٦) inside a rich antique-gold scalloped rosette.
 * - Explicitly uses 'Amiri Quran' / 'Amiri' for the numeral inside the rosette so KFGQPC v18 never draws
 *   a tiny nested double-circle over the digit.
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
        fontSize: digitCount >= 3 ? '0.41em' : digitCount === 2 ? '0.49em' : '0.57em',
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
              width: '1.26em',
              height: '1.26em',
              marginRight: '0.18em',
              marginLeft: '0.1em',
              verticalAlign: '-0.2em'
            }
          : { verticalAlign: 'middle', marginLeft: '3px', marginRight: '3px' }
      }
      aria-label={`آية ${label}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" fill="none">
        {/* Rich antique-gold 8-petal scalloped rosette */}
        <path
          d="M18 1.5 L22.2 4.5 L27.3 4.1 L29.7 8.5 L34.0 11.4 L32.9 16.3 L34.9 20.9 L31.5 24.8 L30.7 29.7 L25.8 30.9 L22.2 34.5 L18 32.3 L13.8 34.5 L10.2 30.9 L5.3 29.7 L4.5 24.8 L1.1 20.9 L3.1 16.3 L2.0 11.4 L6.3 8.5 L8.7 4.1 L13.8 4.5 Z"
          fill={isDark ? '#332714' : '#f1dca2'}
          stroke={isDark ? '#dfba63' : '#b28226'}
          strokeWidth="1.5"
        />
        {/* Inner luminous gold ring & warm cream numeral disk */}
        <circle
          cx="18"
          cy="18"
          r="11.8"
          fill={isDark ? '#1a150c' : '#fdf8ea'}
          stroke={isDark ? '#cba24d' : '#c69738'}
          strokeWidth="1.2"
        />
        <circle
          cx="18"
          cy="18"
          r="9.9"
          stroke={isDark ? '#e8c87a' : '#d8b464'}
          strokeWidth="0.6"
          strokeDasharray="1.4 1.3"
        />
        {/* Four cardinal burnished-gold pearls */}
        <circle cx="18" cy="4.4" r="1.25" fill={isDark ? '#e8c673' : '#9c6e1b'} />
        <circle cx="18" cy="31.6" r="1.25" fill={isDark ? '#e8c673' : '#9c6e1b'} />
        <circle cx="4.4" cy="18" r="1.25" fill={isDark ? '#e8c673' : '#9c6e1b'} />
        <circle cx="31.6" cy="18" r="1.25" fill={isDark ? '#e8c673' : '#9c6e1b'} />
      </svg>
      <span
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Amiri Quran', 'Amiri', 'Scheherazade New', serif",
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
          ...numeralSizeStyle
        }}
        className={`absolute inset-0 flex items-center justify-center font-bold leading-none pt-[0.04em] ${
          isDark ? 'text-[#fff2cc]' : 'text-[#2a1b08]'
        } ${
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
 * Ornate Classic Floral Surah Header Band (شريط ترويسة السورة المزخرف بالورود والنباتات الكلاسيكية):
 * - Inspired by classic illuminated Mushaf banners (e.g. page 601 floral surah headers).
 * - Displays centered «سُورَةُ ...» in the EXACT current Mushaf font (KFGQPC Uthmanic Script HAFS).
 * - Uses non-stretched crisp floral rose & botanical vine SVG wings + compact metadata (مكية/مدنية + آياتها)
 *   rendered in clean Amiri/Cairo numerals so KFGQPC never replaces metadata digits with circles.
 */
export const SurahFloralHeaderBand: React.FC<{
  surahNumber: number;
  surahName: string;
  isDark: boolean;
  compactLevel?: 0 | 1 | 2;
  onOpenVirtue: () => void;
  onOpenReason: () => void;
}> = ({ surahNumber, surahName, isDark, compactLevel = 0, onOpenVirtue, onOpenReason }) => {
  const surahMeta = SURAHS_LIST.find((s) => s.number === surahNumber);
  const revelationArabic = surahMeta?.revelationType === 'Medinan' ? 'مدنية' : 'مكية';
  const ayatCount = surahMeta?.numberOfAyahs;

  const goldStroke = isDark ? '#d8b460' : '#b08024';
  const goldLight = isDark ? '#f0d38b' : '#dfc06e';
  const bandBg = isDark ? '#1e1911' : '#f7edd2';
  const cartoucheBg = isDark ? '#15120c' : '#fffdf6';
  const leafDark = isDark ? '#6f9c65' : '#4a7752';
  const leafLight = isDark ? '#8bb87f' : '#739f72';
  const roseOuter = isDark ? '#d18872' : '#c67860';
  const roseInner = isDark ? '#f0b89e' : '#e7ab92';

  const bandHeightClass =
    compactLevel === 2
      ? 'h-[32px]'
      : compactLevel === 1
      ? 'h-[36px] sm:h-[40px]'
      : 'h-[42px] sm:h-[46px]';

  const titleSizeClass =
    compactLevel === 2
      ? 'text-[15.5px] sm:text-[17.5px]'
      : compactLevel === 1
      ? 'text-[17.5px] sm:text-[19.5px]'
      : 'text-[19px] sm:text-[22px]';

  const metaSizeClass =
    compactLevel === 2 ? 'text-[9.5px] sm:text-[10.5px]' : 'text-[10.5px] sm:text-[11.5px]';

  const FloralWingSvg: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 44"
      preserveAspectRatio="xMidYMid meet"
      className={`h-full w-[64px] sm:w-[96px] shrink-0 pointer-events-none ${flip ? 'scale-x-[-1]' : ''}`}
      fill="none"
    >
      {/* Flowing golden arabesque stem */}
      <path
        d="M4 22 C18 8 36 9 52 22 C68 35 86 35 104 22"
        stroke={goldStroke}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M4 22 C18 36 36 35 52 22 C68 9 86 9 104 22"
        stroke={goldLight}
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Botanical sage leaves along the vine */}
      <path d="M22 14 C25 7 34 6 38 11 C32 14 27 16 22 14 Z" fill={leafDark} opacity="0.82" />
      <path d="M22 30 C25 37 34 38 38 33 C32 30 27 28 22 30 Z" fill={leafDark} opacity="0.82" />
      <path d="M64 13 C69 7 78 7 82 12 C76 15 70 15 64 13 Z" fill={leafLight} opacity="0.82" />
      <path d="M64 31 C69 37 78 37 82 32 C76 29 70 29 64 31 Z" fill={leafLight} opacity="0.82" />
      {/* Primary 6-petal illuminated rose blossom */}
      <g transform="translate(52, 22)">
        <circle cx="0" cy="-5.2" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="4.5" cy="-2.6" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="4.5" cy="2.6" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="0" cy="5.2" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="-4.5" cy="2.6" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="-4.5" cy="-2.6" r="3.4" fill={roseOuter} opacity="0.85" />
        <circle cx="0" cy="0" r="3.6" fill={roseInner} />
        <circle cx="0" cy="0" r="1.8" fill={goldStroke} />
      </g>
      {/* Secondary bud blossom */}
      <g transform="translate(88, 22)">
        <circle cx="0" cy="-3.4" r="2.3" fill={roseOuter} opacity="0.8" />
        <circle cx="3" cy="1.8" r="2.3" fill={roseOuter} opacity="0.8" />
        <circle cx="-3" cy="1.8" r="2.3" fill={roseOuter} opacity="0.8" />
        <circle cx="0" cy="0" r="2" fill={goldLight} />
      </g>
      {/* Delicate gold pearl accents */}
      <circle cx="14" cy="22" r="2" fill={goldStroke} />
      <circle cx="35" cy="22" r="1.4" fill={goldLight} />
    </svg>
  );

  return (
    <div
      data-surah-banner={surahNumber}
      data-no-page-tap="true"
      dir="rtl"
      className={`relative mx-auto w-full select-none flex items-center justify-between overflow-hidden rounded-[12px] border-[1.5px] px-1.5 sm:px-2.5 ${bandHeightClass}`}
      style={{
        backgroundColor: bandBg,
        borderColor: goldStroke,
        boxShadow: isDark
          ? 'inset 0 0 0 2px rgba(216,180,96,0.16)'
          : 'inset 0 0 0 2px rgba(176,128,36,0.16)'
      }}
    >
      {/* Right Wing: Clickable (ف) فضل السورة + مكية/مدنية + Floral Rose Vine */}
      <div className="relative z-10 flex items-center gap-1 shrink-0 h-full">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenVirtue();
          }}
          title={`فضل سورة ${surahName}`}
          className={`inline-flex items-center gap-1 cursor-pointer group font-bold ${metaSizeClass} ${
            isDark ? 'text-[#efd79d]' : 'text-[#55380f]'
          }`}
          style={{ fontFamily: "'Amiri', 'Cairo', serif" }}
        >
          <span
            className={`inline-flex items-center justify-center rounded-full border font-extrabold leading-none transition-transform group-hover:scale-105 ${
              compactLevel === 2 ? 'w-[17px] h-[17px] text-[9.5px]' : 'w-[20px] h-[20px] text-[10.5px]'
            } ${
              isDark
                ? 'bg-[#251e12] border-[#d2aa5a] text-[#f4d890]'
                : 'bg-[#fdf8ea] border-[#b48428] text-[#6d4912]'
            }`}
          >
            ف
          </span>
          <span className="leading-none whitespace-nowrap">{revelationArabic}</span>
        </button>
        <FloralWingSvg />
      </div>

      {/* Center Illuminated Scalloped Cartouche: Surah Name in the EXACT current Mushaf font */}
      <div
        className="relative z-10 flex items-center justify-center px-3 sm:px-5 h-[80%] rounded-full border shrink min-w-0"
        style={{
          backgroundColor: cartoucheBg,
          borderColor: goldStroke,
          boxShadow: isDark
            ? 'inset 0 0 0 1px rgba(240,211,139,0.28)'
            : 'inset 0 0 0 1px rgba(223,192,110,0.55)'
        }}
      >
        <span
          className={`text-center font-mushaf-uthmani font-bold tracking-normal leading-none whitespace-nowrap ${titleSizeClass} ${
            isDark ? 'text-[#f8e6ba]' : 'text-[#2b1a06]'
          }`}
          style={{ fontFamily: MUSHAF_KFGQPC_FONT_STACK }}
        >
          سُورَةُ {surahName}
        </span>
      </div>

      {/* Left Wing: Mirrored Floral Rose Vine + آياتها + Clickable (س) سبب النزول */}
      <div className="relative z-10 flex items-center gap-1 shrink-0 h-full">
        <FloralWingSvg flip />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenReason();
          }}
          title={`سبب نزول سورة ${surahName}`}
          className={`inline-flex items-center gap-1 cursor-pointer group font-bold ${metaSizeClass} ${
            isDark ? 'text-[#efd79d]' : 'text-[#55380f]'
          }`}
          style={{ fontFamily: "'Amiri', 'Cairo', serif" }}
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
              compactLevel === 2 ? 'w-[17px] h-[17px] text-[9.5px]' : 'w-[20px] h-[20px] text-[10.5px]'
            } ${
              isDark
                ? 'bg-[#251e12] border-[#d2aa5a] text-[#f4d890]'
                : 'bg-[#fdf8ea] border-[#b48428] text-[#6d4912]'
            }`}
          >
            س
          </span>
        </button>
      </div>
    </div>
  );
};

/**
 * Replaces trailing Arabic-Indic verse numbers inside a standalone text segment
 * with gold numbered ayah medallions (keeping U+06DE hidden from visual flow).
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
      return (
        <span key={i} className="sr-only" aria-hidden="true">
          {tok}
        </span>
      );
    }
    return (
      <React.Fragment key={i}>
        {renderMushafDisplayText(tok)}
        {!isLast ? ' ' : ''}
      </React.Fragment>
    );
  });
}

// ============================================================================
// TWO-TIER MUSHAF PAGE CACHE (RAM LRU + localStorage) — TEXT-ONLY VERBATIM TANZIL
// ============================================================================
const mushafPageMemoryCache = new Map<number, PageAyah[]>(
  Object.entries(PREBUNDLED_MUSHAF_PAGES).map(([k, v]) => [Number(k), v])
);
const inFlightPageFetchMap = new Map<number, Promise<PageAyah[]>>();

const PAGE_STORAGE_PREFIX = 'nur_mushaf_page_v6_tanzil_';

function isFakePlaceholderPageAyahs(list: PageAyah[]): boolean {
  if (!Array.isArray(list) || list.length === 0) return true;
  const first = list[0];
  if (!first || typeof first.text !== 'string') return true;
  return /^سورة\s+.+—\s+الآية\s+.+\(صفحة\s+/.test(first.text.trim());
}

function sanitizePageAyahsList(list: PageAyah[]): PageAyah[] {
  return list.map((a) => ({
    ...a,
    text: String(a.text || '')
  }));
}

function getCachedMushafPageSync(page: number): PageAyah[] | null {
  if (mushafPageMemoryCache.has(page)) {
    const mem = mushafPageMemoryCache.get(page)!;
    if (!isFakePlaceholderPageAyahs(mem)) return mem;
    mushafPageMemoryCache.delete(page);
  }
  try {
    const raw = localStorage.getItem(PAGE_STORAGE_PREFIX + page);
    if (raw) {
      const parsed = JSON.parse(raw) as PageAyah[];
      if (Array.isArray(parsed) && parsed.length > 0 && !isFakePlaceholderPageAyahs(parsed)) {
        const cleaned = sanitizePageAyahsList(parsed);
        mushafPageMemoryCache.set(page, cleaned);
        return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function getImmediateMushafPageSync(page: number): PageAyah[] {
  return getCachedMushafPageSync(page) || [];
}

function saveMushafPageToCache(page: number, ayahs: PageAyah[]): void {
  if (!ayahs || ayahs.length === 0) return;
  const cleanedAyahs = sanitizePageAyahsList(ayahs);
  if (mushafPageMemoryCache.has(page)) {
    mushafPageMemoryCache.delete(page);
  }
  mushafPageMemoryCache.set(page, cleanedAyahs);
  if (mushafPageMemoryCache.size > 80) {
    for (const k of mushafPageMemoryCache.keys()) {
      if (!PREBUNDLED_MUSHAF_PAGES[k] && k !== page) {
        mushafPageMemoryCache.delete(k);
        break;
      }
    }
  }

  setTimeout(() => {
    try {
      localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
    } catch {
      try {
        const toDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PAGE_STORAGE_PREFIX)) {
            toDelete.push(k);
            if (toDelete.length >= 20) break;
          }
        }
        toDelete.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
      } catch {
        // ignore
      }
    }
  }, 0);
}

/**
 * Helper to fetch with an AbortController timeout so stalled requests never block the queue
 */
async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function mapServerQuranPagePayload(page: number, payload: any): PageAyah[] | null {
  if (!payload || !Array.isArray(payload.ayahs) || payload.ayahs.length === 0) return null;
  return payload.ayahs.map((a: any) => {
    const surahNum = Number(a.surahNumber || a.surah?.number) || 1;
    const surahMeta = SURAHS_LIST.find((s) => s.number === surahNum) || SURAHS_LIST[0];
    const rawByLine = a.byLine && typeof a.byLine === 'object' ? a.byLine : undefined;
    return {
      number: Number(a.number) || (page - 1) * 10 + Number(a.numberInSurah || 1),
      numberInSurah: Number(a.numberInSurah) || 1,
      // VERBATIM authentic Tanzil text from data/quran-tanzil-uthmani-1.1.txt
      text: String(a.text || ''),
      juz: Number(a.juz) || Math.min(30, Math.floor((page - 1) / 20) + 1),
      hizbQuarter: Number(a.hizbQuarter) || 1,
      surah: {
        number: surahMeta.number,
        name: surahMeta.name,
        englishName: surahMeta.englishName
      },
      ...(rawByLine && Object.keys(rawByLine).length > 0 ? { byLine: rawByLine } : {})
    };
  });
}

/**
 * Deterministic Tanzil Quran Page Fetch (1..604):
 * Sourced strictly & verbatim from data/quran-tanzil-uthmani-1.1.txt via /api/quran/page/:page.
 * External APIs (quran.com, alquran.cloud) and Promise.race are completely eliminated.
 */
async function fetchAndCacheMushafPage(page: number): Promise<PageAyah[]> {
  const cached = getCachedMushafPageSync(page);
  if (cached && cached.length > 0) {
    return cached;
  }

  if (inFlightPageFetchMap.has(page)) {
    return inFlightPageFetchMap.get(page)!;
  }

  const promise = (async (): Promise<PageAyah[]> => {
    try {
      const resp = await fetchJsonWithTimeout(apiUrl(`/api/quran/page/${page}`), 6000);
      const mapped = mapServerQuranPagePayload(page, resp);
      if (mapped && mapped.length > 0) {
        saveMushafPageToCache(page, mapped);
        return mapped;
      }
    } catch {
      // Fallback to cache on error
    }

    if (cached && cached.length > 0) return cached;
    return [];
  })();

  inFlightPageFetchMap.set(page, promise);
  try {
    return await promise;
  } finally {
    inFlightPageFetchMap.delete(page);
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

export const MushafView: React.FC<MushafViewProps> = ({
  initialPage = 504,
  onBackToSurahList,
  onBack,
  onPageChange,
  isControlsVisible: externalControlsVisible,
  onToggleControls,
  theme = 'light'
}) => {
  // Automatically follow the main app's Dark / Light mode (no separate dark-mode toggle inside Mushaf)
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

  // Current Page (1 - 604)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('nur_mushaf_last_page'));
      if (saved && saved >= 1 && saved <= 604) return saved;
    } catch {
      // ignore
    }
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      return initialPage;
    }
    return 504;
  });

  // Top/Bottom Mushaf Navigation Bars visibility
  const [internalControlsVisible, setInternalControlsVisible] = useState<boolean>(false);
  const isControlsVisible =
    externalControlsVisible !== undefined ? externalControlsVisible : internalControlsVisible;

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

  // Preload & track Mushaf font readiness so text displays immediately with fast fallback then swaps seamlessly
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
    fontSize: 20,
    lineHeight: 1.88,
    compactLevel: 0
  });
  const playingAudioModeRef = useRef<'ayah' | 'surah'>('ayah');

  // Free Tarteel Voice Recitation Training Mode (100% free, independent of normal Mushaf view & audio player)
  const [isTarteelMode, setIsTarteelMode] = useState<boolean>(false);

  // Page ayahs loaded synchronously from cache (never fake «آية» placeholder text!)
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>(() =>
    getImmediateMushafPageSync(currentPage)
  );
  const [pageAyahsPageNum, setPageAyahsPageNum] = useState<number>(currentPage);

  // Selected Ayah & Ayah Bottom Sheet:
  // STRICT RULE: Never auto-select or highlight any Ayah on open or page flip!
  // Only select an Ayah when the user explicitly clicks/taps on it (or jumps to a specific saved bookmark/note/favorite).
  const [selectedAyah, setSelectedAyah] = useState<PageAyah | null>(null);
  const [isAyahSheetOpen, setIsAyahSheetOpen] = useState(false);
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
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => RECITERS_LIST[0]);
  const [selectedRiwayah, setSelectedRiwayah] = useState<RiwayahItem>(
    () => QIRAAT_TREE[0].riwayahs[0]
  );
  const [isPlayingAyahAudio, setIsPlayingAyahAudio] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const handleAyahEndedRef = useRef<() => void>(() => {});

  // Library (المكتبة: التفسير ومعاني الكلمات) State
  const [activeLibraryTab, setActiveLibraryTab] = useState<LinguisticOption>(
    () => LINGUISTIC_OPTIONS[0]
  );
  const [libraryContent, setLibraryContent] = useState<string>('');
  const [libraryIrabData, setLibraryIrabData] = useState<{
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(20);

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

  // Derive canonical Surah (name + order 1..114) and Juz (1..30) accurately and instantaneously for all 604 pages
  const canonicalSurahForPage = useMemo(() => {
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
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentSurahName = canonicalSurahForPage.name;
  const currentSurahNumber = canonicalSurahForPage.number;
  const currentSurahCirclesMeta = useMemo(
    () => getSurahBannerCirclesMeta(currentSurahNumber),
    [currentSurahNumber]
  );
  const pageSurahBanners = useMemo(
    () => getPageSurahBanners(currentPage),
    [currentPage]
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

  const currentJuz = useMemo(() => {
    if (selectedAyah && pageAyahsPageNum === currentPage && selectedAyah.juz) {
      return Math.max(1, Math.min(30, selectedAyah.juz));
    }
    const matchingHizb =
      MUSHAF_60_HIZBS.slice()
        .reverse()
        .find((h) => h.page <= currentPage) || MUSHAF_60_HIZBS[0];
    return matchingHizb.juz;
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentJuzVerbal = ARABIC_JUZ_NAMES[currentJuz - 1] || `الجزء ${toArabicDigits(currentJuz)}`;

  // Group page ayahs into consecutive Surah blocks for pure-text Mushaf rendering
  const pageSurahGroups = useMemo(() => {
    if (pageAyahsPageNum !== currentPage || pageAyahs.length === 0) return [];
    const groups: Array<{
      surahNumber: number;
      surahName: string;
      ayahs: PageAyah[];
      startsSurahHere: boolean;
    }> = [];
    for (const ayah of pageAyahs) {
      const last = groups[groups.length - 1];
      if (last && last.surahNumber === ayah.surah.number) {
        last.ayahs.push(ayah);
      } else {
        groups.push({
          surahNumber: ayah.surah.number,
          surahName: ayah.surah.name,
          ayahs: [ayah],
          startsSurahHere: ayah.numberInSurah === 1
        });
      }
    }
    return groups;
  }, [currentPage, pageAyahs, pageAyahsPageNum]);

  // Quran Ayah Search Effect inside Jump/Search Modal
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
        const res = await fetch(
          apiUrl(`/api/quran/search?q=${encodeURIComponent(trimmed)}&limit=30`)
        );
        if (!res.ok) throw new Error('search_failed');
        const data = await res.json();
        if (!cancelled) {
          setAyahSearchResults(Array.isArray(data?.results) ? data.results : []);
          setIsSearchingAyahs(false);
        }
      } catch {
        if (!cancelled) {
          setAyahSearchResults([]);
          setAyahSearchError('تعذّر البحث الآن، يرجى المحاولة مرة أخرى');
          setIsSearchingAyahs(false);
        }
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ayahSearchQuery, isJumpModalOpen, jumpModalTab]);

  // Exact Hizb calculation (1..60) linked to authentic Quranic positions & dynamic Ayah selection
  const currentHizbMeta = useMemo(() => {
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
  }, [currentPage, selectedAyah]);

  // Detect if a Hizb begins on the current page
  const hizbStartOnPage = useMemo(() => {
    const found = MUSHAF_60_HIZBS.find((h) => h.page === currentPage);
    if (!found) return null;
    return {
      ...found,
      topPct: 14
    };
  }, [currentPage]);

  // Exact Hizb & Quarter calculation (1..60 Hizb in English Numerals + Quarter fraction 1/4, 1/2, 3/4)
  const currentHizbQuarterDisplay = useMemo(() => {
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

    const hizbIdx = MUSHAF_60_HIZBS.findIndex((h) => h.hizb === currentHizbMeta.hizb);
    const nextHizb = MUSHAF_60_HIZBS[hizbIdx + 1];
    const startP = currentHizbMeta.page;
    const endP = nextHizb ? nextHizb.page : 605;
    const span = Math.max(1, endP - startP);
    const rel = Math.max(0, currentPage - startP);
    const approxRem = Math.min(3, Math.floor((rel / span) * 4));
    const quarterFraction =
      approxRem === 1 ? '1/4' : approxRem === 2 ? '1/2' : approxRem === 3 ? '3/4' : '';
    const englishHizbStr = toEnglishHizbNumber(currentHizbMeta.hizb);

    return {
      hizbNum: currentHizbMeta.hizb,
      englishHizbStr,
      quarterFraction,
      fullLabel: quarterFraction
        ? `${quarterFraction} الحزب ${englishHizbStr}`
        : `الحزب ${englishHizbStr}`,
      hizbMeta: currentHizbMeta
    };
  }, [currentPage, selectedAyah, pageAyahs, pageAyahsPageNum, currentHizbMeta]);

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
      const clamped = Math.max(1, Math.min(604, newPage));
      currentPageRef.current = clamped;
      prevInitialPageRef.current = clamped;
      setCurrentPage(clamped);

      const hasExplicitTarget =
        targetAyahNumInSurah !== undefined || targetPosition !== undefined;

      // Synchronously update pageAyahs from cache (verbatim Tanzil)
      const syncCached = getCachedMushafPageSync(clamped);
      const immediateAyahs = syncCached && syncCached.length > 0 ? syncCached : [];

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
          setSelectedAyah(null);
          pendingTargetRef.current = null;
        }
      } else {
        setSelectedAyah(null);
        pendingTargetRef.current = hasExplicitTarget
          ? {
              page: clamped,
              ayahNumberInSurah: targetAyahNumInSurah,
              surahNumber: targetSurahNum,
              position: targetPosition
            }
          : null;
      }

      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      if (!hasExplicitTarget) {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
      unifiedAudioEngine.stopSection('mushaf-ayah');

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

  // Sync external initialPage prop changes ONLY when initialPage was changed externally by parent
  useEffect(() => {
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

  // Priority Current Page Fetch + Lightweight Neighbor Text Preloading (currentPage + 1, + 2, - 1)
  useEffect(() => {
    let isCancelled = false;
    let preloadTimer: ReturnType<typeof setTimeout> | null = null;

    const loadCurrentAndPreloadNeighbors = async () => {
      const ayahsList = await fetchAndCacheMushafPage(currentPage);
      if (isCancelled || currentPageRef.current !== currentPage) return;

      if (ayahsList && ayahsList.length > 0) {
        setPageAyahs(ayahsList);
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

      // Preload neighbor Tanzil text pages quickly in the background while reading current page
      preloadTimer = setTimeout(() => {
        if (isCancelled || currentPageRef.current !== currentPage) return;
        if (currentPage < 604) {
          void fetchAndCacheMushafPage(currentPage + 1);
        }
        if (currentPage + 2 <= 604) {
          void fetchAndCacheMushafPage(currentPage + 2);
        }
        if (currentPage > 1) {
          void fetchAndCacheMushafPage(currentPage - 1);
        }
      }, 80);
    };

    void loadCurrentAndPreloadNeighbors();

    return () => {
      isCancelled = true;
      if (preloadTimer) {
        clearTimeout(preloadTimer);
      }
    };
  }, [currentPage]);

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

  // Step between Ayahs on the current page (used in Sheet Header & inside Library)
  const handleStepAyah = (direction: 'prev' | 'next') => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    const idx = pageAyahs.findIndex(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah === selectedAyah.numberInSurah
    );
    if (direction === 'next') {
      if (idx >= 0 && idx < pageAyahs.length - 1) {
        setSelectedAyah(pageAyahs[idx + 1]);
      } else if (currentPage < 604) {
        goToPage(currentPage + 1, undefined, undefined, 'first');
      }
    } else {
      if (idx > 0) {
        setSelectedAyah(pageAyahs[idx - 1]);
      } else if (currentPage > 1) {
        goToPage(currentPage - 1, undefined, undefined, 'last');
      }
    }
  };

  // Play single Ayah (if reciter has EveryAyah folder) or genuine Surah audio from reciter's own server (NEVER silently substitute Alafasy!)
  const handlePlayAyahAudio = (ayah: PageAyah, customReciter?: Reciter, keepRange = false) => {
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
      unifiedAudioEngine.stopSection('mushaf-ayah');
      setIsPlayingAyahAudio(false);
      return;
    }

    const hasAyahAudio = Boolean(reciterToUse.everyAyahFolder);
    let audioUrl = '';
    if (hasAyahAudio) {
      playingAudioModeRef.current = 'ayah';
      audioUrl = getReciterAyahOrSurahAudioUrl(reciterToUse, ayah.surah.number, ayah.numberInSurah);
    } else if (reciterToUse.server) {
      playingAudioModeRef.current = 'surah';
      setIsRangePlaying(false);
      audioUrl = getSurahAudioUrl(reciterToUse.server, ayah.surah.number);
      showToast(`تلاوة سورة ${ayah.surah.name} كاملة بصوت ${reciterToUse.name}`);
    } else {
      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      showToast('لا يتوفر تسجيل صوتي متاح لهذا القارئ حالياً');
      return;
    }

    setSelectedAyah(ayah);
    setPlayingAyahNumber(ayah.number);
    setIsPlayingAyahAudio(true);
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

    unifiedAudioEngine.playTrack(
      {
        id: hasAyahAudio
          ? `mushaf-ayah-${ayah.surah.number}-${ayah.numberInSurah}-${reciterToUse.id}`
          : `mushaf-surah-${ayah.surah.number}-${reciterToUse.id}`,
        section: 'mushaf-ayah',
        title: hasAyahAudio
          ? `${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}`
          : `سورة ${ayah.surah.name} كاملة`,
        reciterName: reciterToUse.name,
        primaryUrl: audioUrl
      },
      {
        onPlay: () => setIsPlayingAyahAudio(true),
        onPause: () => setIsPlayingAyahAudio(false),
        onEnded: () => handleAyahEndedRef.current(),
        onError: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
          showToast('تعذّر تشغيل المقطع الصوتي حالياً، يرجى المحاولة مرة أخرى');
        },
        onSectionPreempted: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
        }
      }
    );
  };

  const handleAyahAudioEnded = () => {
    if (playingAudioModeRef.current === 'surah') {
      setIsRangePlaying(false);
      setIsPlayingAyahAudio(false);
      return;
    }
    if (isRangePlaying && playRangeQueueRef.current.length > 0) {
      const nextIndex = playRangeIndexRef.current + 1;
      if (nextIndex < playRangeQueueRef.current.length) {
        playRangeIndexRef.current = nextIndex;
        const nextAyah = playRangeQueueRef.current[nextIndex];
        setSelectedAyah(nextAyah);
        handlePlayAyahAudio(nextAyah, undefined, true);
        return;
      } else if (playRangeRemainingRepeatsRef.current > 1) {
        playRangeRemainingRepeatsRef.current -= 1;
        playRangeIndexRef.current = 0;
        const firstAyah = playRangeQueueRef.current[0];
        setSelectedAyah(firstAyah);
        handlePlayAyahAudio(firstAyah, undefined, true);
        return;
      }
    } else if (selectedAyah && pageAyahs.length > 0) {
      // Continue sequentially from the selected ayah through the remaining ayahs on the page
      const currIdx = pageAyahs.findIndex(
        (a) =>
          a.surah.number === selectedAyah.surah.number &&
          a.numberInSurah === selectedAyah.numberInSurah
      );
      if (currIdx >= 0 && currIdx + 1 < pageAyahs.length) {
        const nextAyah = pageAyahs[currIdx + 1];
        setSelectedAyah(nextAyah);
        handlePlayAyahAudio(nextAyah, undefined, false);
        return;
      }
    }
    setIsRangePlaying(false);
    setIsPlayingAyahAudio(false);
  };
  handleAyahEndedRef.current = handleAyahAudioEnded;

  const handleStartPlayUntil = () => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    if (!selectedReciter.everyAyahFolder) {
      setIsPlayUntilOpen(false);
      handlePlayAyahAudio(selectedAyah, selectedReciter, false);
      return;
    }
    const sameSurahAyahs = pageAyahs.filter(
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

  // Copy Ayah with or without Tashkeel (with official app stamp)
  const handleCopyAyah = (ayah: PageAyah, withTashkeel = true) => {
    const rawText = withTashkeel ? ayah.text : stripArabicTashkeel(ayah.text);
    const formatted = appendOfficialBrandStamp(
      `﴿${rawText}﴾\n[${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}]`
    );
    void copyTextToClipboardSafe(formatted);
    showToast(
      withTashkeel
        ? 'تم نسخ الآية بالتشكيل مع ختم تطبيق ترجمان القرآن'
        : 'تم نسخ الآية بدون تشكيل مع ختم تطبيق ترجمان القرآن'
    );
  };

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

  // Open Unified Verse Share Modal (صورة | نص | مسموعة مع معاينة فورية)
  const handleOpenShareDialog = () => {
    if (!selectedAyah) return;
    setIsImageCardModalOpen(true);
  };

  // ============================================================================
  // 4. DIRECT DOM AYAH SELECTION & CONTINUOUS TOUCH/SWIPE NAVIGATION ENGINE
  // ============================================================================
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageContentRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchLastX = useRef<number | null>(null);
  const touchLastY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const touchMaxDistanceRef = useRef<number>(0);
  const isPinchGestureRef = useRef<boolean>(false);
  const lastSwipeTimeRef = useRef<number>(0);
  const lastFlipTimeRef = useRef<number>(0);
  const lastTouchTapTimeRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);

  // Auto-fit all 15 lines + floral Surah headers cleanly inside the Tarjuman frame (zero scroll, zero clipping)
  const runAutoFitMushafPage = useCallback(() => {
    const container = scrollContainerRef.current;
    const content = pageContentRef.current;
    if (!container || !content) return;
    if (pageAyahsPageNum !== currentPage || pageSurahGroups.length === 0) return;

    const availHeight = container.clientHeight;
    const availWidth = container.clientWidth;
    if (availHeight < 120 || availWidth < 120) return;

    const surahHeaderCount = pageSurahGroups.filter((g) => g.startsSurahHere).length;
    const defaultCompact: 0 | 1 | 2 =
      surahHeaderCount >= 3 ? 2 : surahHeaderCount === 2 ? 1 : 0;

    const maxFont = currentPage <= 2 ? 30 : Math.min(28, Math.max(23.5, availWidth * 0.062));
    const minFont = 10.5;

    const computeLineHeight = (fs: number): number => {
      if (currentPage <= 2) return 2.02;
      if (surahHeaderCount >= 3) return fs >= 18 ? 1.78 : fs >= 15 ? 1.72 : 1.64;
      if (fs >= 21) return 1.92;
      if (fs >= 17) return 1.84;
      if (fs >= 14) return 1.76;
      return 1.68;
    };

    const applyMeasure = (fs: number) => {
      const lh = computeLineHeight(fs);
      content.style.setProperty('--mushaf-fs', `${fs.toFixed(2)}px`);
      content.style.setProperty('--mushaf-basmalah-fs', `${Math.max(12, fs * 0.96).toFixed(2)}px`);
      content.style.setProperty('--mushaf-lh', String(lh));
      return lh;
    };

    const fitsContainer = (): boolean => {
      return container.scrollHeight <= container.clientHeight + 1 && container.scrollWidth <= container.clientWidth + 1;
    };

    let lo = minFont;
    let hi = maxFont;
    let bestFs = minFont;
    let bestLh = computeLineHeight(minFont);

    for (let iter = 0; iter < 13; iter++) {
      const mid = (lo + hi) / 2;
      const lh = applyMeasure(mid);
      if (fitsContainer()) {
        bestFs = mid;
        bestLh = lh;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    // Apply tiny safety margin (0.35px) so subpixel font hinting never triggers clipping
    const safeFs = Math.max(minFont, Number((bestFs - 0.35).toFixed(2)));
    const safeLh = applyMeasure(safeFs);
    const nextCompact: 0 | 1 | 2 =
      defaultCompact === 2 ? 2 : safeFs < 15.5 ? 2 : safeFs < 18.5 ? Math.max(defaultCompact, 1) as 0 | 1 | 2 : defaultCompact;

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
  }, [currentPage, pageAyahsPageNum, pageSurahGroups]);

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

  // Register a single non-passive touchmove listener on the Mushaf viewport so mobile browsers / Android WebViews
  // allow vertical scrolling inside zoomed pages while locking horizontal page-flip gestures smoothly!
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
        if (ev.cancelable && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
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
    isPinchGestureRef.current = false;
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
    isNotesOpen
  ]);

  const handleSelectAyahAndOpenSheet = useCallback(
    (ayah: PageAyah) => {
      setSelectedAyah(ayah);
      setSheetDragOffsetY(0);
      setIsAyahSheetOpen(true);
      void preloadPageTafsir('muyassar', currentPageRef.current);
      if (isControlsVisible) {
        toggleControls(false);
      }
    },
    [isControlsVisible, toggleControls]
  );

  /**
   * Unified 0ms Page Tap / Press Resolver:
   * Inspects exact DOM [data-verse-key] hit first (on both click & touch), or outer edge tap flip.
   */
  const handlePageTapAtClientCoords = useCallback(
    (clientX: number, clientY: number, directTarget?: HTMLElement | null) => {
      const boxEl = pageBoxRef.current;
      if (!boxEl) return;
      const rect = boxEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (clientY < rect.top - 4 || clientY > rect.bottom + 4) return;

      const activePage = currentPageRef.current;
      const hitEl = (directTarget?.closest?.('[data-verse-key]') ||
        document.elementFromPoint(clientX, clientY)?.closest?.('[data-verse-key]')) as
        | HTMLElement
        | null;

      if (hitEl && pageAyahsPageNum === activePage && pageAyahs.length > 0) {
        const verseKey = hitEl.getAttribute('data-verse-key');
        const hitAyah = pageAyahs.find(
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
              if (isControlsVisible) toggleControls(false);
            }
          } else {
            handleSelectAyahAndOpenSheet(hitAyah);
          }
          return;
        }
      }

      const rawXPct = ((clientX - rect.left) / rect.width) * 100;
      if (rawXPct > 94.5) {
        if (activePage > 1) goToPage(activePage - 1);
        return;
      }
      if (rawXPct < 5.5) {
        if (activePage < 604) goToPage(activePage + 1);
      }
    },
    [
      goToPage,
      handleSelectAyahAndOpenSheet,
      isAyahSheetOpen,
      isControlsVisible,
      pageAyahs,
      pageAyahsPageNum,
      selectedAyah,
      toggleControls
    ]
  );

  /**
   * Single-page flip helper with a minimal 50ms duplicate-event guard so overlapping touch+pointer events
   * never skip 2 pages, while allowing continuous rapid flipping across all 604 pages without ever locking.
   */
  const executeSwipeGesture = useCallback(
    (deltaX: number, deltaY: number) => {
      const now = Date.now();
      const activePage = currentPageRef.current;

      // Horizontal swipe: Page Flip
      // deltaX > 0: finger moved to the RIGHT (السحب بالإصبع إلى اليمين: الانتقال من الصفحة 5 إلى الصفحة 6)
      // deltaX < 0: finger moved to the LEFT (السحب بالإصبع إلى اليسار: الرجوع من الصفحة 6 إلى الصفحة 5)
      if (Math.abs(deltaX) > 26 && Math.abs(deltaX) > Math.abs(deltaY) * 1.08) {
        lastSwipeTimeRef.current = now;
        if (now - lastFlipTimeRef.current < 50) return true;
        lastFlipTimeRef.current = now;

        if (deltaX > 0) {
          if (activePage < 604) goToPage(activePage + 1);
        } else {
          if (activePage > 1) goToPage(activePage - 1);
        }
        return true;
      }

      // Vertical swipe inside the Mushaf page:
      // - Swipe UP (deltaY < -40): Show the Mushaf menu bar if not already visible
      // - Swipe DOWN (deltaY > 40): Hide the Mushaf menu bar if currently visible
      if (
        !isAyahSheetOpen &&
        !isLibraryOpen &&
        Math.abs(deltaY) > 40 &&
        Math.abs(deltaY) > Math.abs(deltaX) * 1.18
      ) {
        lastSwipeTimeRef.current = now;
        if (deltaY < 0) {
          if (!isControlsVisible) {
            toggleControls(true);
          }
        } else {
          if (isControlsVisible) {
            toggleControls(false);
          }
        }
        return true;
      }

      return false;
    },
    [goToPage, isAyahSheetOpen, isLibraryOpen, isControlsVisible, toggleControls]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isPinchGestureRef.current = true;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    isPinchGestureRef.current = false;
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
      isPinchGestureRef.current = true;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 999;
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
    if (isPinchGestureRef.current || touchStartX.current === null) {
      isPinchGestureRef.current = false;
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
    if (!didSwipe && maxMove <= 28 && elapsed < 700) {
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
    // If the mobile browser/WebView fired touchcancel after the user already dragged a valid swipe distance,
    // complete the swipe instead of dropping it!
    if (!isPinchGestureRef.current && touchStartX.current !== null) {
      const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
      const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
      const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
      const deltaX = endX - touchStartX.current;
      const deltaY = endY - (touchStartY.current ?? endY);
      executeSwipeGesture(deltaX, deltaY);
    }
    isPinchGestureRef.current = false;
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
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) return;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) {
      activePointerIdRef.current = null;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      return;
    }
    const deltaX = e.clientX - touchStartX.current;
    const deltaY = e.clientY - (touchStartY.current ?? e.clientY);
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;

    executeSwipeGesture(deltaX, deltaY);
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
    if (!isNaN(p) && p >= 1 && p <= 604) {
      goToPage(p);
      setIsJumpModalOpen(false);
      setJumpInputValue('');
    } else {
      showToast('يرجى إدخال رقم صفحة صحيح بين ١ و ٦٠٤');
    }
  };

  // Check which colored ribbons are pinned to this page
  const hasRedRibbon = bookmarks.red.page === currentPage;
  const hasGreenRibbon = bookmarks.green.page === currentPage;
  const hasBlueRibbon = bookmarks.blue.page === currentPage;

  // Active selected verseKey (highlight stays visible when an Ayah is selected or playing)
  const selectedVerseKey = selectedAyah
    ? `${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`
    : '';
  const isHighlightVisible = Boolean(
    selectedAyah && (isAyahSheetOpen || isPlayingAyahAudio || selectedVerseKey)
  );

  // Smoothly keep the actively playing / selected Ayah in view inside the ornate Mushaf text frame
  useEffect(() => {
    if (!selectedVerseKey || (!isPlayingAyahAudio && !isAyahSheetOpen)) return;
    const container = pageBoxRef.current;
    if (!container) return;
    const el = container.querySelector(
      `[data-verse-key="${selectedVerseKey}"]`
    ) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedVerseKey, isPlayingAyahAudio, isAyahSheetOpen, currentPage]);

  const isSelectedAyahFavorited = selectedAyah
    ? Boolean(favoriteAyahs[getAyahKey(selectedAyah)])
    : false;
  const selectedAyahSavedNote = selectedAyah ? ayahNotes[getAyahKey(selectedAyah)] : undefined;

  // Ayahs of the active Surah on the current page (for Share & Play Until selectors)
  const currentSurahAyahsOnPage = selectedAyah
    ? pageAyahs.filter((a) => a.surah.number === selectedAyah.surah.number)
    : pageAyahs;

  return (
    <div
      dir="rtl"
      data-preserve-dir="true"
      data-mushaf-root="true"
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none transition-colors duration-200 bg-[#f6eedb] text-[#16110a]"
    >
      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] left-1/2 transform -translate-x-1/2 z-[80] bg-[#1f2421]/95 text-[#f7f6f2] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-[13.5px] font-bold pointer-events-none">
          <Check className="w-4 h-4 text-[#22a05b]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Mushaf Controls Bar (Revealed smoothly when swiping up or clicking top header, enlarged +1 step) */}
      <div
        className={`fixed top-0 inset-x-0 z-40 max-w-2xl mx-auto px-3 pt-[calc(env(safe-area-inset-top,0px)+8px)] pb-2 transition-all duration-300 ease-out ${
          isControlsVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`p-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center justify-between ${
            isDark
              ? 'bg-[#1b1916]/95 border-amber-500/25 text-white'
              : 'bg-[#f5efe0]/95 border-[#d5c49e] text-[#2b2317]'
          }`}
        >
          <button
            onClick={() => {
              if (isControlsVisible) toggleControls(false);
              setIsSurahModalOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 text-amber-200 border-white/5'
                : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
            }`}
          >
            <IslamicArch className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-[#8b734b]'}`} />
            <div className="text-right">
              <span className="text-[13.5px] sm:text-sm font-extrabold">
                سورة {currentSurahName} {currentSurahNumber}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 mr-0.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
            />
          </button>

          {/* Quick (ف) and (س) triggers in the floating toolbar for the current Surah */}
          <div className="flex items-center gap-1">
            <OrnateSurahInfoCircle
              side="right"
              isDark={isDark}
              size="sm"
              onClick={() => openSurahScholarlyModal(currentSurahNumber, 'virtue')}
            />
            <OrnateSurahInfoCircle
              side="left"
              isDark={isDark}
              size="sm"
              onClick={() => openSurahScholarlyModal(currentSurahNumber, 'reason')}
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-rose-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#b42318] border-[#dfd1b2]'
              }`}
              title="الفواصل الملونة"
            >
              <Bookmark className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">الفواصل</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsFavoritesModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-emerald-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#1b8a4e] border-[#dfd1b2]'
              }`}
              title="الآيات المفضلة"
            >
              <Heart className="w-4 h-4" />
              <span className="hidden sm:inline">المفضلة</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsAudioRecitersOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  : 'bg-[#efe5ce] hover:bg-[#e6d8b8] border-[#cfb98b] text-[#5c492b]'
              }`}
              title="القراء"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">القراء</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setJumpModalTab('page');
                setIsJumpModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#3d311f] border-[#dfd1b2]'
              }`}
              title="الانتقال إلى صفحة أو البحث"
            >
              <Search className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#8b734b]'}`} />
              <span className="hidden sm:inline">بحث / صفحة</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setJuzModalTab('juz');
                setIsJuzModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[13px] sm:text-[13.5px] font-bold cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
              }`}
            >
              <span>
                ج {toArabicDigits(currentJuz)} · ح {toEnglishHizbNumber(currentHizbMeta.hizb)}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
              />
            </button>

            {onBackToSurahList && (
              <button
                onClick={onBackToSurahList}
                className={`p-1.5 rounded-xl border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-amber-300 border-white/5'
                    : 'bg-white/80 hover:bg-white text-[#5c492b] hover:text-[#1b8a4e] border-[#dfd1b2]'
                }`}
                title="فهرس السور"
              >
                <List className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          MAIN AUTHENTIC TEXT MUSHAF VIEWPORT (VERBATIM TANZIL + KFGQPC HAFS)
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
        style={{
          touchAction: 'pan-y',
          overscrollBehaviorX: 'contain',
          WebkitUserSelect: 'none',
          userSelect: 'none'
        }}
        className={`relative flex-1 min-h-0 w-full h-[100dvh] flex flex-col items-center justify-between overflow-hidden transition-all duration-300 ease-out pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] bg-[#f6eedb] text-[#16110a] ${
          isControlsVisible
            ? 'pt-[calc(62px+env(safe-area-inset-top,0px))] pb-[calc(66px+env(safe-area-inset-bottom,0px))]'
            : 'pt-[calc(env(safe-area-inset-top,0px)+3px)] pb-[calc(env(safe-area-inset-bottom,0px)+4px)]'
        }`}
      >
        {/* TOP CORNERS OF EVERY MUSHAF PAGE (Right: Surah Name | Center: (ف)(س) | Left: Juz Name) */}
        <div
          dir="rtl"
          data-no-dom-translate="true"
          data-no-page-tap="true"
          className="relative w-full max-w-[600px] mx-auto px-3 sm:px-4 pt-1 pb-1 flex items-center justify-between gap-2 z-25 shrink-0"
        >
          {/* الزاوية اليمنى العليا: اسم السورة */}
          <button
            type="button"
            data-testid="mushaf-top-surah-corner"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsSurahModalOpen(true);
            }}
            title={`سورة ${currentSurahName} — اضغط لفتح فهرس السور`}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[13.5px] sm:text-[15px] font-bold transition-colors cursor-pointer select-none bg-[#fffbf0] border-[#c8a355] text-[#453011] hover:border-[#9e7424]"
            style={{ fontFamily: "'Amiri', 'Cairo', serif" }}
          >
            <span>سورة {currentSurahName}</span>
          </button>

          {/* المنتصف: دائرتا فضل السورة (ف) وسبب النزول (س) */}
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <OrnateSurahInfoCircle
              side="right"
              isDark={false}
              size="sm"
              onClick={() => openSurahScholarlyModal(currentSurahNumber, 'virtue')}
            />
            <OrnateSurahInfoCircle
              side="left"
              isDark={false}
              size="sm"
              onClick={() => openSurahScholarlyModal(currentSurahNumber, 'reason')}
            />
          </div>

          {/* الزاوية اليسرى العليا: اسم ورقم الجزء */}
          <button
            type="button"
            data-testid="mushaf-top-juz-corner"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setJuzModalTab('juz');
              setIsJuzModalOpen(true);
            }}
            title={`${currentJuzVerbal} — اضغط لفتح فهرس الأجزاء الثلاثين`}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[13.5px] sm:text-[15px] font-bold transition-colors cursor-pointer select-none bg-[#fffbf0] border-[#c8a355] text-[#453011] hover:border-[#9e7424]"
            style={{ fontFamily: "'Amiri', 'Cairo', serif" }}
          >
            <span>{currentJuzVerbal}</span>
          </button>
        </div>

        {/* Hanging Colored Bookmark Ribbons at Top Edge (الأحمر، الأخضر، الأزرق) */}
        <div className="absolute top-[calc(2.35rem+env(safe-area-inset-top,0px))] left-6 sm:left-12 z-25 flex items-start gap-1.5 pointer-events-none">
          {hasRedRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#d92d20] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأحمر محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
          {hasGreenRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#1b8a4e] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأخضر محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
          {hasBlueRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#2563eb] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأزرق محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>

        {/* =================================================================
            CLASSIC TARJUMAN ORNATE FRAME & WARM CREAM (#FFF9EC) VERBATIM TANZIL PAGE:
            - Always warm light cream (#FFF9EC) with deep high-contrast dark ink (#16110A)
              across ALL global app themes (even when the rest of the app is in dark mode)
            - 100% pure verbatim Tanzil text — zero altered letters or diacritics
            - Keeps KFGQPC Uthmanic Script HAFS font intact
            - Auto-fitted 15-line layout: zero scrollbars, zero clipping across all 604 pages
           ================================================================= */}
        <div className="relative flex-1 min-h-0 w-full max-w-[600px] mx-auto px-2 sm:px-3 py-0.5 flex items-center justify-center overflow-hidden">
          <div
            ref={pageBoxRef}
            data-mushaf-page={currentPage}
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
            className="relative w-full h-full mx-auto select-none cursor-pointer rounded-[18px] p-[5px] sm:p-[6px] transition-colors bg-[#f3e6c8] border-2 border-[#b58932]/85 shadow-[0_10px_28px_rgba(122,90,34,0.14)]"
          >
            {/* Inner double-hairline Tarjuman gold frame on warm light cream (#FFF9EC) paper */}
            <div
              data-mushaf-paper="true"
              className="relative w-full h-full rounded-[13px] border overflow-hidden flex flex-col bg-[#fff9ec] border-[#c8a355] shadow-[inset_0_0_0_2px_rgba(181,137,50,0.14)]"
            >
              {/* Original Tarjuman Ornate 4-Corner Geometric & Floral Flourishes */}
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                fill="none"
                className="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 sm:w-7 sm:h-7 z-20 text-[#b58932]/85"
              >
                <path d="M33 3 H14 C9 3 5 7 3 13 V33" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="25" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                <path d="M18 6 L20.5 8.5 L18 11 L15.5 8.5 Z" fill="currentColor" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                fill="none"
                className="pointer-events-none absolute top-1.5 left-1.5 w-6 h-6 sm:w-7 sm:h-7 z-20 scale-x-[-1] text-[#b58932]/85"
              >
                <path d="M33 3 H14 C9 3 5 7 3 13 V33" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="25" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                <path d="M18 6 L20.5 8.5 L18 11 L15.5 8.5 Z" fill="currentColor" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                fill="none"
                className="pointer-events-none absolute bottom-1.5 right-1.5 w-6 h-6 sm:w-7 sm:h-7 z-20 scale-y-[-1] text-[#b58932]/85"
              >
                <path d="M33 3 H14 C9 3 5 7 3 13 V33" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="25" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                <path d="M18 6 L20.5 8.5 L18 11 L15.5 8.5 Z" fill="currentColor" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                fill="none"
                className="pointer-events-none absolute bottom-1.5 left-1.5 w-6 h-6 sm:w-7 sm:h-7 z-20 scale-[-1] text-[#b58932]/85"
              >
                <path d="M33 3 H14 C9 3 5 7 3 13 V33" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="25" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                <path d="M18 6 L20.5 8.5 L18 11 L15.5 8.5 Z" fill="currentColor" />
              </svg>

              {/* Free Tarteel Recitation Training Mode Overlay */}
              {isTarteelMode && (
                <TarteelTrainingOverlay
                  currentPage={currentPage}
                  pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}
                  isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}
                  isDark={false}
                  onExit={() => setIsTarteelMode(false)}
                  onGoToPage={(targetPage) => goToPage(targetPage)}
                />
              )}

              {/* Zero-Scroll Auto-Fitted 15-Line Verbatim Tanzil Text Canvas */}
              {!isTarteelMode && (
                <div
                  ref={scrollContainerRef}
                  dir="rtl"
                  data-mushaf-text-canvas="true"
                  className="relative flex-1 min-h-0 overflow-hidden px-4 sm:px-6 py-3 sm:py-4 flex flex-col justify-center text-[#16110a]"
                >
                  {pageAyahsPageNum === currentPage && pageSurahGroups.length > 0 ? (
                    <div
                      ref={pageContentRef}
                      style={
                        {
                          '--mushaf-fs': `${fittedLayout.fontSize}px`,
                          '--mushaf-basmalah-fs': `${Math.max(12, fittedLayout.fontSize * 0.96)}px`,
                          '--mushaf-lh': String(fittedLayout.lineHeight)
                        } as React.CSSProperties
                      }
                      className={`w-full ${
                        fittedLayout.compactLevel === 2
                          ? 'space-y-1.5'
                          : fittedLayout.compactLevel === 1
                          ? 'space-y-2'
                          : 'space-y-2.5'
                      } ${currentPage === 1 || currentPage === 2 ? 'max-w-[460px] mx-auto' : ''}`}
                    >
                      {pageSurahGroups.map((group) => {
                        const firstAyahSplit = group.startsSurahHere
                          ? splitSurahStartBasmalah(
                              group.surahNumber,
                              group.ayahs[0].numberInSurah,
                              group.ayahs[0].text
                            )
                          : null;
                        const isCenteredShortPage = currentPage <= 2;

                        return (
                          <div
                            key={`surah-block-${currentPage}-${group.surahNumber}-${group.ayahs[0].numberInSurah}`}
                            className={
                              fittedLayout.compactLevel === 2
                                ? 'space-y-1'
                                : fittedLayout.compactLevel === 1
                                ? 'space-y-1.5'
                                : 'space-y-2'
                            }
                          >
                            {/* Classic Ornate Floral Surah Header Band (Always warm gold/emerald-sage on cream) */}
                            {group.startsSurahHere && (
                              <SurahFloralHeaderBand
                                surahNumber={group.surahNumber}
                                surahName={group.surahName}
                                isDark={false}
                                compactLevel={fittedLayout.compactLevel}
                                onOpenVirtue={() =>
                                  openSurahScholarlyModal(group.surahNumber, 'virtue')
                                }
                                onOpenReason={() =>
                                  openSurahScholarlyModal(group.surahNumber, 'reason')
                                }
                              />
                            )}

                            {/* Verbatim Tanzil Basmalah Line (skipped automatically for Surah 1:1 & Surah 9) */}
                            {firstAyahSplit?.basmalahText && (
                              <div
                                data-quran-preserve="true"
                                data-tanzil-verbatim="true"
                                data-kfgqpc-ready={isUthmaniFontReady ? 'true' : 'false'}
                                className="text-center leading-snug font-mushaf-uthmani text-[#1b140b]"
                                style={{
                                  fontFamily: MUSHAF_KFGQPC_FONT_STACK,
                                  fontSize: 'var(--mushaf-basmalah-fs, 19px)'
                                }}
                              >
                                {renderMushafDisplayText(firstAyahSplit.basmalahText)}
                              </div>
                            )}

                            {/* Continuous RTL Ayah Flow with Anchored Start Markers, Gold End Medallions & Direct Click/Tap Highlighting */}
                            <div
                              data-quran-preserve="true"
                              data-kfgqpc-ready={isUthmaniFontReady ? 'true' : 'false'}
                              className={`${
                                isCenteredShortPage ? 'text-center' : 'text-justify'
                              } font-mushaf-uthmani text-[#16110a]`}
                              style={{
                                fontFamily: MUSHAF_KFGQPC_FONT_STACK,
                                fontSize: 'var(--mushaf-fs, 20px)',
                                lineHeight: 'var(--mushaf-lh, 1.88)',
                                textAlignLast: 'center'
                              }}
                            >
                              {group.ayahs.map((ayah, idx) => {
                                const verseKey = `${ayah.surah.number}:${ayah.numberInSurah}`;
                                const isActive =
                                  isHighlightVisible && selectedVerseKey === verseKey;
                                const renderedAyahText =
                                  idx === 0 && firstAyahSplit
                                    ? firstAyahSplit.ayahText
                                    : ayah.text;

                                // Anchor start marker to the first word and end medallion to the last word so neither wraps onto an orphan line
                                const trimmed = renderedAyahText.trim();
                                const firstSpace = trimmed.indexOf(' ');
                                const lastSpace = trimmed.lastIndexOf(' ');
                                const isSingleWord = firstSpace === -1;
                                const firstWord = isSingleWord ? trimmed : trimmed.slice(0, firstSpace);
                                const middleSegment =
                                  !isSingleWord && lastSpace > firstSpace
                                    ? trimmed.slice(firstSpace, lastSpace + 1)
                                    : !isSingleWord
                                    ? ' '
                                    : '';
                                const lastWord = isSingleWord ? '' : trimmed.slice(lastSpace + 1);

                                return (
                                  <React.Fragment key={verseKey}>
                                    <span
                                      data-verse-key={verseKey}
                                      data-surah={ayah.surah.number}
                                      data-ayah={ayah.numberInSurah}
                                      className={`inline transition-colors duration-150 ${
                                        isActive
                                          ? 'ayah-highlight-active'
                                          : 'hover:bg-[#c4ae78]/15 rounded-[6px]'
                                      }`}
                                    >
                                      {isSingleWord ? (
                                        <span className="whitespace-nowrap inline">
                                          <AyahStartMarker
                                            ayahNumber={ayah.numberInSurah}
                                            isDark={false}
                                          />
                                          <span data-tanzil-verbatim="true">
                                            {renderMushafDisplayText(firstWord)}
                                          </span>
                                          <UthmaniAyahMedallion
                                            ayahNumber={ayah.numberInSurah}
                                            isDark={false}
                                            fluid
                                          />
                                        </span>
                                      ) : (
                                        <>
                                          <span className="whitespace-nowrap inline">
                                            <AyahStartMarker
                                              ayahNumber={ayah.numberInSurah}
                                              isDark={false}
                                            />
                                            <span data-tanzil-verbatim="true">
                                              {renderMushafDisplayText(firstWord)}
                                            </span>
                                          </span>
                                          <span data-tanzil-verbatim="true">
                                            {renderMushafDisplayText(middleSegment)}
                                          </span>
                                          <span className="whitespace-nowrap inline">
                                            <span data-tanzil-verbatim="true">
                                              {renderMushafDisplayText(lastWord)}
                                            </span>
                                            <UthmaniAyahMedallion
                                              ayahNumber={ayah.numberInSurah}
                                              isDark={false}
                                              fluid
                                            />
                                          </span>
                                        </>
                                      )}
                                    </span>{' '}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Clean Loading Skeleton while fetching verbatim Tanzil page from local API */
                    <div className="w-full my-auto space-y-3.5 py-2">
                      {Array.from({ length: 12 }, (_, idx) => (
                        <div
                          key={`skel-${idx}`}
                          className="h-4 rounded-full animate-pulse bg-[#ece3cf]"
                          style={{ width: idx === 0 || idx === 11 ? '68%' : '96%' }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* =================================================================
            DEDICATED BOTTOM FOOTER ROW (OUTSIDE THE 15 VERSE LINES):
            1. Center: Page Number inside classic double-ring golden oval frame
            2. Left beside it: Independent Hizb & Quarter badge
            3. Right beside it: Back arrow + Free Tarteel Voice Recitation button
           ================================================================= */}
        <div
          data-no-page-tap="true"
          className="relative w-full max-w-[600px] mx-auto pt-1 pb-2 flex items-center justify-center px-4 z-20 shrink-0"
        >
          {/* Back Arrow + Free Tarteel Voice Recitation Training Button */}
          <div className="absolute right-2.5 sm:right-5 flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mushaf-back-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (isTarteelMode) {
                  setIsTarteelMode(false);
                }
                if (onBack) {
                  onBack();
                } else if (onBackToSurahList) {
                  onBackToSurahList();
                }
              }}
              title="رجوع للقائمة السابقة"
              aria-label="رجوع للقائمة السابقة"
              className="relative w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none active:scale-95 after:content-[''] after:absolute after:-inset-1.5 bg-[#fffbf0] border-[#b58932] text-[#4a3412] hover:border-[#8c651c] shadow-[inset_0_0_0_1.5px_rgba(181,137,50,0.24)]"
            >
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="tarteel-mic-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (!isTarteelMode) {
                  if (isControlsVisible) toggleControls(false);
                  setIsAyahSheetOpen(false);
                  setSelectedAyah(null);
                }
                setIsTarteelMode((prev) => !prev);
              }}
              title={
                isTarteelMode
                  ? 'إيقاف تدريب الترتيل والعودة للصفحة'
                  : 'تدريب على الترتيل (تسميع صوتي مجاني)'
              }
              aria-label={
                isTarteelMode
                  ? 'إيقاف تدريب الترتيل'
                  : 'بدء تدريب على الترتيل'
              }
              aria-pressed={isTarteelMode}
              className={`relative w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none after:content-[''] after:absolute after:-inset-1.5 ${
                isTarteelMode
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-md ring-4 ring-emerald-500/25'
                  : 'bg-[#fffbf0] border-[#b58932] text-[#4a3412] hover:border-[#8c651c] shadow-[inset_0_0_0_1.5px_rgba(181,137,50,0.24)]'
              }`}
            >
              {isTarteelMode ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Centered Classic Oval Page Number Frame */}
          <MushafPageNumberBadge
            page={currentPage}
            isDark={false}
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setJumpModalTab('page');
              setIsJumpModalOpen(true);
            }}
          />

          {/* Independent, Compact, Clearly Bordered Hizb & Quarter Badge */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const targetHizb = hizbStartOnPage || currentHizbQuarterDisplay.hizbMeta;
              if (currentPage !== targetHizb.page) {
                goToPage(targetHizb.page, targetHizb.ayah, targetHizb.surah);
                const sName =
                  SURAHS_LIST.find((s) => s.number === targetHizb.surah)?.name || '';
                showToast(
                  `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} (سورة ${sName}: الآية ${toArabicDigits(targetHizb.ayah)} - ص ${toWesternPageNumber(targetHizb.page)})`
                );
              } else {
                const startAyahObj = pageAyahs.find(
                  (a) =>
                    a.surah.number === targetHizb.surah &&
                    a.numberInSurah === targetHizb.ayah
                );
                if (
                  startAyahObj &&
                  (!selectedAyah ||
                    selectedAyah.surah.number !== startAyahObj.surah.number ||
                    selectedAyah.numberInSurah !== startAyahObj.numberInSurah)
                ) {
                  setSelectedAyah(startAyahObj);
                  showToast(
                    `بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} — سورة ${startAyahObj.surah.name}: الآية ${toArabicDigits(targetHizb.ayah)}`
                  );
                } else {
                  if (isControlsVisible) toggleControls(false);
                  setJuzModalTab('hizb');
                  setIsJuzModalOpen(true);
                }
              }
            }}
            className="absolute left-3 sm:left-5 inline-flex items-center justify-center h-[30px] sm:h-[32px] px-3 cursor-pointer group select-none"
            title={`${currentHizbQuarterDisplay.fullLabel} — اضغط للانتقال إلى بداية الحزب أو فتح فهرس الأحزاب`}
            aria-label={currentHizbQuarterDisplay.fullLabel}
          >
            <span className="absolute inset-0 rounded-full border transition-colors bg-[#fffbf0] border-[#b58932] group-hover:border-[#8c651c] shadow-[inset_0_0_0_1.5px_rgba(181,137,50,0.24)]" />
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                fontVariantNumeric: 'tabular-nums lining-nums',
                fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
              }}
              className="relative z-10 flex items-center gap-1.5 text-[13px] sm:text-[14px] font-bold leading-none whitespace-nowrap text-[#3c2a0f]"
            >
              {currentHizbQuarterDisplay.quarterFraction && (
                <>
                  <span
                    dir="ltr"
                    data-no-dom-translate="true"
                    className="font-extrabold text-[#6e5225]"
                  >
                    {currentHizbQuarterDisplay.quarterFraction}
                  </span>
                  <span className="w-[1px] h-3.5 bg-[#b58932]/50" />
                </>
              )}
              <span className="inline-flex items-center gap-1">
                <span>الحزب</span>
                <span
                  dir="ltr"
                  data-no-dom-translate="true"
                  className="font-extrabold"
                >
                  {currentHizbQuarterDisplay.englishHizbStr}
                </span>
              </span>
            </span>
          </button>
        </div>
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

                {/* Left Side (RTL): Favorite Heart (المفضلة) & Share Icon (المشاركة) in Ayah Green */}
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => handleToggleFavoriteAyah(selectedAyah)}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="المفضلة"
                  >
                    <Heart
                      className={`w-6 h-6 ${
                        isSelectedAyahFavorited ? 'fill-[#1b8a4e] text-[#1b8a4e]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenShareDialog}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="مشاركة"
                  >
                    <Share2 className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Sheet Content (Ordered strictly as in the attached video, enlarged +1 step) */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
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
                {/* 3. تلاوة */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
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
                        {selectedReciter.name}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAudioRecitersOpen(true)}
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
                  onClick={() => {
                    const lastOnPage =
                      currentSurahAyahsOnPage[currentSurahAyahsOnPage.length - 1]
                        ?.numberInSurah || selectedAyah.numberInSurah;
                    setPlayUntilEndAyahNum(Math.max(selectedAyah.numberInSurah, lastOnPage));
                    setIsPlayUntilOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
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
                    onClick={() => setReaderFontSize((p) => Math.max(16, p - 2))}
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
                    onClick={() => setReaderFontSize((p) => Math.min(30, p + 2))}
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
                      onClick={() => setActiveLibraryTab(opt)}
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
                        نص القرآن الكريم: <span className="font-semibold text-amber-600 dark:text-amber-400">مشروع تنزيل (Tanzil Project — Uthmani text, v1.1, CC BY 3.0)</span> · الخط العثماني الرسمي: <span className="font-semibold text-amber-600 dark:text-amber-400">مجمع الملك فهد لطباعة المصحف الشريف (KFGQPC Uthmanic Script HAFS)</span>، موثق في <span className="font-mono text-[10px]">data/quran-tanzil-ATTRIBUTION.md</span>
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
          setSelectedReciter(r);
          const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
          if (targetAyah) {
            if (!selectedAyah) setSelectedAyah(targetAyah);
            handlePlayAyahAudio(targetAyah, r);
          } else {
            const surahUrl = getSurahAudioUrl(r.server, currentSurahNumber);
            setIsPlayingAyahAudio(true);
            unifiedAudioEngine.playTrack(
              {
                id: `mushaf-surah-${currentSurahNumber}-${r.id}`,
                section: 'mushaf-ayah',
                title: `سورة ${currentSurahName}`,
                reciterName: r.name,
                primaryUrl: surahUrl
              },
              {
                onPlay: () => setIsPlayingAyahAudio(true),
                onPause: () => setIsPlayingAyahAudio(false),
                onEnded: () => setIsPlayingAyahAudio(false),
                onError: () => setIsPlayingAyahAudio(false),
                onSectionPreempted: () => setIsPlayingAyahAudio(false)
              }
            );
          }
          showToast(`جاري التلاوة بصوت القارئ: ${r.name}`);
        }}
        isPlaying={isPlayingAyahAudio}
        onTogglePlay={() => {
          if (isPlayingAyahAudio) {
            unifiedAudioEngine.stopSection('mushaf-ayah');
            setIsPlayingAyahAudio(false);
            return;
          }
          const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
          if (targetAyah) {
            handlePlayAyahAudio(targetAyah);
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
          const matching = RECITERS_LIST.find((rec) => rec.riwayahId === r.id);
          if (matching) {
            setSelectedReciter(matching);
          }
          showToast(`تم تفعيل: ${r.name}`);
        }}
      />

      {/* Unified Verse Share Modal (صورة | نص | مسموعة مع ٥ ألوان ومعاينة فورية) */}
      {selectedAyah && (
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
              renderItem={(s) => (
                <div className="pb-1.5 h-full">
                  <div
                    onClick={() => {
                      goToPage(s.pageStart);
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
                          {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · {s.numberOfAyahs}{' '}
                          آية
                        </p>
                      </div>
                    </div>

                    <div className="text-left font-mono text-[13px] text-stone-500 shrink-0">
                      <span>ص {toArabicDigits(s.pageStart)}</span>
                    </div>
                  </div>
                </div>
              )}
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
                  const startPage = hizbFirst ? hizbFirst.page : (jNum - 1) * 20 + 2;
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
                items={MUSHAF_60_HIZBS}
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
                        goToPage(hItem.page, hItem.ayah, hItem.surah);
                        setIsJuzModalOpen(false);
                        showToast(
                          `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(hItem.hizb)} — سورة ${sName}: الآية ${toArabicDigits(hItem.ayah)} (ص ${toWesternPageNumber(hItem.page)})`
                        );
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
                        سورة {sName}: الآية {toArabicDigits(hItem.ayah)}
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
                  : 'الانتقال إلى صفحة في المصحف (١ – ٦٠٤)'}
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
                      min="1"
                      max="604"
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
                  items={ALL_604_PAGES}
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
                      أدخل كلمتين على الأقل أو حرفين للبحث الفوري في المصحف الشريف (نص Tanzil الحرفي).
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
                    ayahSearchResults.map((resItem) => (
                      <button
                        key={`${resItem.surahNumber}:${resItem.ayahNumber}`}
                        type="button"
                        onClick={() => {
                          goToPage(resItem.page, resItem.ayahNumber, resItem.surahNumber);
                          setIsJumpModalOpen(false);
                          setIsAyahSheetOpen(true);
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
                            ص {toWesternPageNumber(resItem.page)}
                          </span>
                        </div>
                        <p
                          dir="rtl"
                          data-quran-preserve="true"
                          data-tanzil-verbatim="true"
                          className="font-mushaf-uthmani text-[16px] leading-loose line-clamp-2"
                        >
                          {resItem.textUthmani}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            <div
              className={`mt-2.5 pt-2 border-t text-[11px] text-center leading-relaxed ${
                isDark ? 'border-white/10 text-neutral-400' : 'border-stone-200 text-stone-600'
              }`}
            >
              نص القرآن الكريم يُقدَّم حرفياً من <span className="font-semibold text-amber-600 dark:text-amber-400">مشروع تنزيل (Tanzil Project — Uthmani text, v1.1, CC BY 3.0)</span>، والخط العثماني الرسمي <span className="font-semibold text-amber-600 dark:text-amber-400">KFGQPC Uthmanic Script HAFS</span> — مراجعته في <span className="font-mono text-[10.5px]">data/quran-tanzil-ATTRIBUTION.md</span>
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
