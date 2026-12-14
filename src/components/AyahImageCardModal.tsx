import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Image as ImageIcon,
  FileText,
  Volume2,
  ChevronDown,
  Loader2,
  Mic2
} from 'lucide-react';
import { toArabicDigits } from '../views/MushafView';
import { OFFICIAL_APP_LOGO_URL } from '../utils/i18n';
import { apiUrl } from '../utils/apiBase';

export interface SharedAyahItem {
  numberInSurah: number;
  text: string;
}

export type VerseShareMode = 'image' | 'text' | 'audio';
export type ShareCardThemeId = 'ivory' | 'emerald' | 'midnight' | 'obsidian' | 'sage';

interface ShareCardTheme {
  id: ShareCardThemeId;
  name: string;
  swatchBg: string;
  swatchRing: string;
  bgStart: string;
  bgEnd: string;
  outerBorder: string;
  innerBorder: string;
  bannerBg: string;
  bannerBorder: string;
  cartoucheBg: string;
  ornamentStroke: string;
  ornamentFill: string;
  titleText: string;
  verseText: string;
  ayahBadgeBg: string;
  ayahBadgeBorder: string;
  ayahBadgeText: string;
  metaText: string;
  footerDivider: string;
  brandText: string;
  logoBorder: string;
  isDarkCard: boolean;
}

export const SHARE_CARD_THEMES: ShareCardTheme[] = [
  {
    id: 'ivory',
    name: 'الرق الذهبي',
    swatchBg: '#f6eedc',
    swatchRing: '#b89455',
    bgStart: '#fcf9f0',
    bgEnd: '#f3ead6',
    outerBorder: '#c2a268',
    innerBorder: '#dfd0b0',
    bannerBg: '#efe4cf',
    bannerBorder: '#8c6d3f',
    cartoucheBg: '#fdf9f0',
    ornamentStroke: '#b99962',
    ornamentFill: '#e7d8bc',
    titleText: '#231a0f',
    verseText: '#17130f',
    ayahBadgeBg: '#f5ead3',
    ayahBadgeBorder: '#b28c4b',
    ayahBadgeText: '#7a5926',
    metaText: '#6f5939',
    footerDivider: '#dfd0b4',
    brandText: '#15713f',
    logoBorder: '#c2a268',
    isDarkCard: false
  },
  {
    id: 'emerald',
    name: 'الزمردي الملكي',
    swatchBg: '#0b4434',
    swatchRing: '#e2c27d',
    bgStart: '#062b21',
    bgEnd: '#0f4c3b',
    outerBorder: '#d7b56d',
    innerBorder: 'rgba(215, 181, 109, 0.35)',
    bannerBg: 'rgba(255, 255, 255, 0.06)',
    bannerBorder: '#d7b56d',
    cartoucheBg: '#09382b',
    ornamentStroke: 'rgba(226, 194, 125, 0.65)',
    ornamentFill: 'rgba(226, 194, 125, 0.14)',
    titleText: '#f7e5bc',
    verseText: '#faf6ec',
    ayahBadgeBg: 'rgba(226, 194, 125, 0.16)',
    ayahBadgeBorder: '#d9b871',
    ayahBadgeText: '#f5dc9f',
    metaText: '#c8dfcf',
    footerDivider: 'rgba(215, 181, 109, 0.3)',
    brandText: '#f2d48f',
    logoBorder: '#d7b56d',
    isDarkCard: true
  },
  {
    id: 'midnight',
    name: 'ليل المسجد',
    swatchBg: '#102445',
    swatchRing: '#dfb96c',
    bgStart: '#091529',
    bgEnd: '#152d52',
    outerBorder: '#d5b064',
    innerBorder: 'rgba(213, 176, 100, 0.35)',
    bannerBg: 'rgba(255, 255, 255, 0.05)',
    bannerBorder: '#d5b064',
    cartoucheBg: '#0e203d',
    ornamentStroke: 'rgba(223, 185, 108, 0.6)',
    ornamentFill: 'rgba(223, 185, 108, 0.14)',
    titleText: '#f6e2b3',
    verseText: '#f5f3ec',
    ayahBadgeBg: 'rgba(223, 185, 108, 0.15)',
    ayahBadgeBorder: '#d8b468',
    ayahBadgeText: '#f3d896',
    metaText: '#b8cbe6',
    footerDivider: 'rgba(213, 176, 100, 0.28)',
    brandText: '#edd08c',
    logoBorder: '#d5b064',
    isDarkCard: true
  },
  {
    id: 'obsidian',
    name: 'حجر الكعبة',
    swatchBg: '#1b1814',
    swatchRing: '#d4af37',
    bgStart: '#11100e',
    bgEnd: '#201c16',
    outerBorder: '#cfa844',
    innerBorder: 'rgba(207, 168, 68, 0.34)',
    bannerBg: 'rgba(207, 168, 68, 0.09)',
    bannerBorder: '#cfa844',
    cartoucheBg: '#181510',
    ornamentStroke: 'rgba(212, 175, 55, 0.6)',
    ornamentFill: 'rgba(212, 175, 55, 0.14)',
    titleText: '#f4d987',
    verseText: '#fbf6ea',
    ayahBadgeBg: 'rgba(212, 175, 55, 0.16)',
    ayahBadgeBorder: '#d4af37',
    ayahBadgeText: '#f2d37c',
    metaText: '#cfc3aa',
    footerDivider: 'rgba(207, 168, 68, 0.28)',
    brandText: '#e8c76b',
    logoBorder: '#d4af37',
    isDarkCard: true
  },
  {
    id: 'sage',
    name: 'فجر الندى',
    swatchBg: '#dceae0',
    swatchRing: '#2d6a4f',
    bgStart: '#f2f7f3',
    bgEnd: '#e1ede4',
    outerBorder: '#4c8668',
    innerBorder: '#b7d2c0',
    bannerBg: '#d8e9dd',
    bannerBorder: '#2d6a4f',
    cartoucheBg: '#f4f9f5',
    ornamentStroke: '#599474',
    ornamentFill: '#cae0d1',
    titleText: '#143324',
    verseText: '#11241b',
    ayahBadgeBg: '#d8eadf',
    ayahBadgeBorder: '#3b7a57',
    ayahBadgeText: '#1d5639',
    metaText: '#38634d',
    footerDivider: '#bfd7c6',
    brandText: '#17663e',
    logoBorder: '#4c8668',
    isDarkCard: false
  }
];

interface ShareAudioReciterOption {
  folder: string;
  label: string;
}

const SHARE_AUDIO_RECITERS: ShareAudioReciterOption[] = [
  { folder: 'Alafasy_128kbps', label: 'مشاري راشد العفاسي' },
  { folder: 'Husary_128kbps', label: 'محمود خليل الحصري' },
  { folder: 'Minshawy_Murattal_128kbps', label: 'محمد صديق المنشاوي' },
  { folder: 'Maher_AlMuaiqly_64kbps', label: 'ماهر المعيقلي' },
  { folder: 'Abdul_Basit_Murattal_192kbps', label: 'عبد الباسط عبد الصمد' },
  { folder: 'Abdurrahmaan_As-Sudais_192kbps', label: 'عبد الرحمن السديس' },
  { folder: 'Saood_ash-Shuraym_128kbps', label: 'سعود الشريم' },
  { folder: 'Yasser_Ad-Dussary_128kbps', label: 'ياسر الدوسري' },
  { folder: 'Abu_Bakr_Ash-Shaatree_128kbps', label: 'أبو بكر الشاطري' },
  { folder: 'Ghamadi_40kbps', label: 'سعد الغامدي' },
  { folder: 'Hudhaify_128kbps', label: 'علي الحذيفي' },
  { folder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', label: 'أحمد بن علي العجمي' }
];

const SHARE_AUDIO_FOLDER_SET = new Set(SHARE_AUDIO_RECITERS.map((r) => r.folder));
const DEFAULT_ATTRIBUTION_TEXT = 'بواسطة تطبيق ترجمان القرآن';

interface AyahImageCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  ayahText: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  ayahsList?: SharedAyahItem[];
  availableAyahs?: SharedAyahItem[];
  pageNumber: number;
  initialReciterFolder?: string;
  onToast?: (message: string) => void;
}

let uthmaniFontLoadedPromise: Promise<void> | null = null;

async function ensureUthmaniMushafFontLoaded(): Promise<void> {
  if (typeof window === 'undefined' || !('FontFace' in window)) return;
  if (!uthmaniFontLoadedPromise) {
    uthmaniFontLoadedPromise = (async () => {
      try {
        const font = new FontFace(
          'UthmanicHafs',
          'url(/fonts/UthmanicHafs1Ver18.woff2) format("woff2")'
        );
        const loaded = await font.load();
        document.fonts.add(loaded);
        await document.fonts.ready;
      } catch {
        if (document.fonts) {
          await document.fonts.ready;
        }
      }
    })();
  }
  return uthmaniFontLoadedPromise;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

export const AyahImageCardModal: React.FC<AyahImageCardModalProps> = ({
  isOpen,
  onClose,
  ayahText,
  surahNumber,
  surahName,
  ayahNumber,
  endAyahNumber,
  ayahsList,
  availableAyahs,
  pageNumber,
  initialReciterFolder,
  onToast
}) => {
  const [shareMode, setShareMode] = useState<VerseShareMode>('image');
  const [selectedThemeId, setSelectedThemeId] = useState<ShareCardThemeId>('ivory');
  const [fromAyahNum, setFromAyahNum] = useState<number>(ayahNumber);
  const [toAyahNum, setToAyahNum] = useState<number>(endAyahNumber || ayahNumber);
  const [audioReciterFolder, setAudioReciterFolder] = useState<string>(() =>
    initialReciterFolder && SHARE_AUDIO_FOLDER_SET.has(initialReciterFolder)
      ? initialReciterFolder
      : 'Alafasy_128kbps'
  );
  const [isCopied, setIsCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreparingAudio, setIsPreparingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      void ensureUthmaniMushafFontLoaded();
      setFromAyahNum(ayahNumber);
      setToAyahNum(endAyahNumber || ayahNumber);
      setAudioError(null);
      setStatusMessage(null);
      if (initialReciterFolder && SHARE_AUDIO_FOLDER_SET.has(initialReciterFolder)) {
        setAudioReciterFolder(initialReciterFolder);
      }
    }
  }, [isOpen, ayahNumber, endAyahNumber, initialReciterFolder]);

  const selectableAyahs = useMemo<SharedAyahItem[]>(() => {
    if (availableAyahs && availableAyahs.length > 0) return availableAyahs;
    if (ayahsList && ayahsList.length > 0) return ayahsList;
    return [{ numberInSurah: ayahNumber, text: ayahText }];
  }, [availableAyahs, ayahsList, ayahNumber, ayahText]);

  const effectiveAyahs = useMemo<SharedAyahItem[]>(() => {
    const minN = Math.min(fromAyahNum, toAyahNum);
    const maxN = Math.max(fromAyahNum, toAyahNum);
    const filtered = selectableAyahs.filter(
      (a) => a.numberInSurah >= minN && a.numberInSurah <= maxN
    );
    if (filtered.length > 0) return filtered;
    return [{ numberInSurah: ayahNumber, text: ayahText }];
  }, [selectableAyahs, fromAyahNum, toAyahNum, ayahNumber, ayahText]);

  const activeTheme = useMemo(
    () => SHARE_CARD_THEMES.find((t) => t.id === selectedThemeId) || SHARE_CARD_THEMES[0],
    [selectedThemeId]
  );

  const firstAyahNum = effectiveAyahs[0]?.numberInSurah || ayahNumber;
  const lastAyahNum = effectiveAyahs[effectiveAyahs.length - 1]?.numberInSurah || ayahNumber;
  const isAudioRangeWithinLimit = lastAyahNum - firstAyahNum < 20;

  const formattedSurahTitle = surahName.startsWith('سورة')
    ? surahName
    : `سُورَةُ ${surahName}`;

  const rangeLabel =
    firstAyahNum === lastAyahNum
      ? `الآية ${toArabicDigits(firstAyahNum)}`
      : `الآيات ${toArabicDigits(firstAyahNum)} - ${toArabicDigits(lastAyahNum)}`;

  const formattedShareText = useMemo(() => {
    const versesBody = effectiveAyahs
      .map((a) => `${a.text.trim()} ﴿${toArabicDigits(a.numberInSurah)}﴾`)
      .join(' ');
    return `${versesBody}\n\n[سورة ${surahName} · ${rangeLabel}]\n${DEFAULT_ATTRIBUTION_TEXT}`;
  }, [effectiveAyahs, surahName, rangeLabel]);

  const audioReciterLabel = useMemo(
    () =>
      SHARE_AUDIO_RECITERS.find((r) => r.folder === audioReciterFolder)?.label ||
      'مشاري راشد العفاسي',
    [audioReciterFolder]
  );

  const audioApiUrl = useMemo(() => {
    const clampedTo = Math.min(lastAyahNum, firstAyahNum + 19);
    const params = new URLSearchParams({
      surah: String(surahNumber),
      from: String(firstAyahNum),
      to: String(clampedTo),
      reciter: audioReciterFolder
    });
    return apiUrl(`/api/quran/share-audio?${params.toString()}`);
  }, [surahNumber, firstAyahNum, lastAyahNum, audioReciterFolder]);

  useEffect(() => {
    setAudioError(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.load();
    }
  }, [audioApiUrl, shareMode]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  /**
   * Build high-resolution PNG card faithfully matching the live preview and selected theme:
   * - All 5 color themes with gradient surface, ornate double frame & corner diamonds
   * - Surah cartouche banner
   * - Authentic Madinah Mushaf Uthmani font with an ornate Ayah number emblem immediately after EVERY ayah
   * - Official app logo + default attribution «بواسطة تطبيق ترجمان القرآن»
   */
  const buildMushafImageBlob = async (): Promise<Blob | null> => {
    await ensureUthmaniMushafFontLoaded();
    const logoImg = await loadCanvasImage(OFFICIAL_APP_LOGO_URL);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const theme = activeTheme;
    const width = 1600;
    const totalChars = effectiveAyahs.reduce((acc, a) => acc + a.text.length, 0);
    const isLongContent = effectiveAyahs.length > 2 || totalChars > 240;
    const isVeryLongContent = effectiveAyahs.length > 5 || totalChars > 520;
    const fontSize = isVeryLongContent ? 42 : isLongContent ? 48 : 56;
    const lineHeight = isVeryLongContent ? 92 : isLongContent ? 104 : 120;

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${fontSize}px "UthmanicHafs", "Amiri Quran", "Scheherazade New", serif`;

    // Build tokens with ornate ayah number marker immediately after EVERY ayah
    const tokens: Array<{ word: string; isAyahEnd?: boolean }> = [];
    for (const item of effectiveAyahs) {
      const words = item.text.trim().split(/\s+/).filter(Boolean);
      for (const w of words) {
        tokens.push({ word: w });
      }
      tokens.push({
        word: `﴿${toArabicDigits(item.numberInSurah)}﴾`,
        isAyahEnd: true
      });
    }

    const maxTextWidth = width - 260;
    const lines: Array<Array<{ word: string; isAyahEnd?: boolean }>> = [];
    let currentLine: Array<{ word: string; isAyahEnd?: boolean }> = [];

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const testLine = [...currentLine, tok];
      const testStr = testLine.map((t) => t.word).join(' ');
      const metrics = ctx.measureText(testStr);
      if (metrics.width > maxTextWidth && currentLine.length > 0 && !tok.isAyahEnd) {
        lines.push(currentLine);
        currentLine = [tok];
      } else {
        currentLine.push(tok);
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    const bannerY = 66;
    const bannerH = 128;
    const footerH = 165;
    const totalBlockHeight = lines.length * lineHeight;
    const height = Math.max(980, bannerY + bannerH + totalBlockHeight + footerH + 170);

    canvas.width = width;
    canvas.height = height;

    // 1. Background vertical gradient matching theme
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, theme.bgStart);
    bgGrad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial luminosity in center
    const radGrad = ctx.createRadialGradient(
      width / 2,
      height * 0.44,
      60,
      width / 2,
      height * 0.44,
      width * 0.58
    );
    radGrad.addColorStop(
      0,
      theme.isDarkCard ? 'rgba(255, 232, 180, 0.06)' : 'rgba(255, 255, 255, 0.45)'
    );
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Refined double ornamental frame + 4 corner Islamic diamond accents
    ctx.strokeStyle = theme.outerBorder;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(30, 30, width - 60, height - 60, 28);
    ctx.stroke();

    ctx.strokeStyle = theme.innerBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(42, 42, width - 84, height - 84, 20);
    ctx.stroke();

    const drawCornerDiamond = (cx: number, cy: number) => {
      ctx.save();
      ctx.fillStyle = theme.outerBorder;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 9);
      ctx.lineTo(cx - 9, cy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawCornerDiamond(58, 58);
    drawCornerDiamond(width - 58, 58);
    drawCornerDiamond(58, height - 58);
    drawCornerDiamond(width - 58, height - 58);

    // 3. Top Ornate Surah Header Banner
    const bannerX = 82;
    const bannerW = width - 164;
    ctx.fillStyle = theme.bannerBg;
    ctx.strokeStyle = theme.bannerBorder;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 20);
    ctx.fill();
    ctx.stroke();

    const drawArabesqueFlank = (startX: number, direction: 1 | -1) => {
      ctx.save();
      ctx.strokeStyle = theme.ornamentStroke;
      ctx.fillStyle = theme.ornamentFill;
      ctx.lineWidth = 2;
      const centerY = bannerY + bannerH / 2;
      for (let i = 0; i < 4; i++) {
        const cx = startX + direction * (52 + i * 92);
        ctx.beginPath();
        ctx.arc(cx, centerY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, centerY, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawArabesqueFlank(bannerX + 26, 1);
    drawArabesqueFlank(bannerX + bannerW - 26, -1);

    const cartoucheW = 460;
    const cartoucheH = 92;
    const cartoucheX = (width - cartoucheW) / 2;
    const cartoucheY = bannerY + (bannerH - cartoucheH) / 2;

    ctx.fillStyle = theme.cartoucheBg;
    ctx.strokeStyle = theme.bannerBorder;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cartoucheX, cartoucheY, cartoucheW, cartoucheH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.titleText;
    ctx.font = 'bold 46px "UthmanicHafs", "Amiri Quran", "Amiri", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(formattedSurahTitle, width / 2, bannerY + bannerH / 2);

    // 4. Draw Quranic Verses (with ornate ayah number emblem immediately after every ayah)
    ctx.fillStyle = theme.verseText;
    ctx.font = `${fontSize}px "UthmanicHafs", "Amiri Quran", "Scheherazade New", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    const contentAreaTop = bannerY + bannerH + 54;
    const contentAreaBottom = height - footerH - 42;
    const startY =
      contentAreaTop +
      Math.max(
        lineHeight / 2,
        (contentAreaBottom - contentAreaTop - totalBlockHeight) / 2 + lineHeight / 2
      );

    for (let k = 0; k < lines.length; k++) {
      const yPos = startY + k * lineHeight;
      const lineStr = lines[k].map((t) => t.word).join(' ');
      ctx.fillText(lineStr, width / 2, yPos);
    }

    // 5. Refined Footer Divider + Metadata + Official Logo + «بواسطة تطبيق ترجمان القرآن»
    const footerTopY = height - footerH - 12;
    ctx.strokeStyle = theme.footerDivider;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(110, footerTopY);
    ctx.lineTo(width - 110, footerTopY);
    ctx.stroke();

    ctx.fillStyle = theme.metaText;
    ctx.font = 'bold 26px "Cairo", "Amiri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `سورة ${surahName} · ${rangeLabel} · الصفحة ${toArabicDigits(pageNumber)}`,
      width / 2,
      footerTopY + 42
    );

    // Brand row: Official App Logo + «بواسطة تطبيق ترجمان القرآن»
    const brandY = footerTopY + 106;
    ctx.font = 'bold 28px "Cairo", "Amiri", sans-serif';
    const brandTextWidth = ctx.measureText(DEFAULT_ATTRIBUTION_TEXT).width;
    const logoSize = 56;
    const gap = 18;
    const totalBrandW = logoImg ? logoSize + gap + brandTextWidth : brandTextWidth;
    const brandRightX = width / 2 + totalBrandW / 2;

    if (logoImg) {
      const logoCenterX = brandRightX - logoSize / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(logoCenterX, brandY, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(
        logoImg,
        logoCenterX - logoSize / 2,
        brandY - logoSize / 2,
        logoSize,
        logoSize
      );
      ctx.restore();

      ctx.strokeStyle = theme.logoBorder;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(logoCenterX, brandY, logoSize / 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = theme.brandText;
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillText(DEFAULT_ATTRIBUTION_TEXT, brandRightX - logoSize - gap, brandY + 2);
    } else {
      ctx.fillStyle = theme.brandText;
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillText(DEFAULT_ATTRIBUTION_TEXT, width / 2, brandY + 2);
    }

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
    });
  };

  const handleDownloadImage = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      const blob = await buildMushafImageBlob();
      if (!blob) return;
      const fileName = `tarjuman-quran-${surahNumber}-${firstAyahNum}${
        lastAyahNum !== firstAyahNum ? `-${lastAyahNum}` : ''
      }.png`;
      triggerBrowserDownload(blob, fileName);
      notify('تم حفظ بطاقة الآية بصيغة PNG بنجاح');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareImage = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      const blob = await buildMushafImageBlob();
      if (!blob) return;
      const fileName = `tarjuman-quran-${surahNumber}-${firstAyahNum}${
        lastAyahNum !== firstAyahNum ? `-${lastAyahNum}` : ''
      }.png`;

      if (navigator.share) {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: `${formattedSurahTitle} — ${rangeLabel}`,
              text: formattedShareText,
              files: [file]
            });
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
              return;
            }
          }
        }
      }
      triggerBrowserDownload(blob, fileName);
      notify('تم تنزيل صورة البطاقة للمشاركة');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyFormattedText = async () => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(formattedShareText);
        setIsCopied(true);
        notify('تم نسخ نص الآيات مع أرقامها للمشاركة');
        setTimeout(() => setIsCopied(false), 2200);
      } catch {
        // ignore
      }
    }
  };

  const handleShareFormattedText = async () => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(formattedShareText);
      } catch {
        // ignore
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${surahName} — ${rangeLabel}`,
          text: formattedShareText
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    setIsCopied(true);
    notify('تم نسخ نص الآيات بالتشكيل للمشاركة');
    setTimeout(() => setIsCopied(false), 2200);
  };

  const fetchRealAudioBlob = async (): Promise<{ blob: Blob; fileName: string } | null> => {
    setAudioError(null);
    setIsPreparingAudio(true);
    try {
      const clampedTo = Math.min(lastAyahNum, firstAyahNum + 19);
      const fileName = `tarjuman-quran-s${surahNumber}-a${firstAyahNum}${
        clampedTo !== firstAyahNum ? `-${clampedTo}` : ''
      }.mp3`;
      const res = await fetch(audioApiUrl);
      if (!res.ok) {
        throw new Error('تعذر تجهيز ملف التلاوة الصوتية حالياً');
      }
      const contentType = res.headers.get('content-type') || '';
      const blob = await res.blob();
      if (blob.size < 512 || (!contentType.includes('audio') && !contentType.includes('octet-stream'))) {
        throw new Error('ملف التلاوة غير مكتمل، يُرجى المحاولة مجدداً');
      }
      return {
        blob: new Blob([blob], { type: 'audio/mpeg' }),
        fileName
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر تحميل التلاوة الصوتية حالياً';
      setAudioError(msg);
      notify(msg);
      return null;
    } finally {
      setIsPreparingAudio(false);
    }
  };

  const handleShareAudioFile = async () => {
    if (isPreparingAudio) return;
    const result = await fetchRealAudioBlob();
    if (!result) return;

    const audioFile = new File([result.blob], result.fileName, {
      type: 'audio/mpeg'
    });

    if (navigator.share) {
      const canShareFiles =
        typeof navigator.canShare === 'function'
          ? navigator.canShare({ files: [audioFile] })
          : false;
      if (canShareFiles) {
        try {
          await navigator.share({
            title: `تلاوة ${formattedSurahTitle} — ${rangeLabel}`,
            text: `تلاوة ${formattedSurahTitle} (${rangeLabel}) بصوت ${audioReciterLabel}\n${DEFAULT_ATTRIBUTION_TEXT}`,
            files: [audioFile]
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
        }
      }
    }

    // Real audio file download fallback when browser doesn't support Web Share with audio files
    triggerBrowserDownload(result.blob, result.fileName);
    notify('تم تنزيل ملف التلاوة الصوتي (MP3) بنجاح للمشاركة');
  };

  const handleDownloadAudioFile = async () => {
    if (isPreparingAudio) return;
    const result = await fetchRealAudioBlob();
    if (!result) return;
    triggerBrowserDownload(result.blob, result.fileName);
    notify('تم تنزيل ملف التلاوة الصوتي (MP3) بنجاح');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        className="bg-[#fbfaf6] dark:bg-[#171512] text-stone-900 dark:text-stone-100 border-t sm:border border-amber-400/50 dark:border-amber-500/25 rounded-t-3xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl space-y-3.5 max-h-[94dvh] flex flex-col animate-slide-up"
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-stone-200 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={OFFICIAL_APP_LOGO_URL}
              alt="ترجمان القرآن"
              className="w-9 h-9 rounded-full object-cover border border-amber-500/50 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-amber-100 truncate">
                مشاركة الآيات القرآنية
              </h3>
              <p className="text-[11.5px] text-stone-600 dark:text-stone-400 truncate">
                سورة {surahName} · {rangeLabel} · الصفحة {toArabicDigits(pageNumber)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Clear Share Mode Tabs: صورة | نص | مسموعة */}
        <div
          role="tablist"
          aria-label="نمط المشاركة"
          className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-stone-200/75 dark:bg-white/5 border border-stone-300/60 dark:border-white/10 shrink-0"
        >
          {(
            [
              { id: 'image' as const, label: 'صورة', Icon: ImageIcon },
              { id: 'text' as const, label: 'نص', Icon: FileText },
              { id: 'audio' as const, label: 'مسموعة', Icon: Volume2 }
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = shareMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`share-mode-${id}`}
                onClick={() => setShareMode(id)}
                className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#15713f] text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Ayah Range Selector (من / إلى) */}
        {selectableAyahs.length > 1 && (
          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-white/5 border border-stone-200 dark:border-white/10">
              <span className="text-xs font-bold text-stone-500 dark:text-stone-400 shrink-0">
                من الآية
              </span>
              <div className="relative flex-1">
                <select
                  value={fromAyahNum}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFromAyahNum(val);
                    if (toAyahNum < val) setToAyahNum(val);
                  }}
                  className="w-full appearance-none bg-transparent py-1 pr-1 pl-5 text-left text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                >
                  {selectableAyahs.map((a) => (
                    <option
                      key={a.numberInSurah}
                      value={a.numberInSurah}
                      className="text-stone-900 bg-white"
                    >
                      {surahName}: {toArabicDigits(a.numberInSurah)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute left-0 top-1.5 pointer-events-none" />
              </div>
            </label>

            <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-white/5 border border-stone-200 dark:border-white/10">
              <span className="text-xs font-bold text-stone-500 dark:text-stone-400 shrink-0">
                إلى الآية
              </span>
              <div className="relative flex-1">
                <select
                  value={toAyahNum}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setToAyahNum(val);
                    if (val < fromAyahNum) setFromAyahNum(val);
                  }}
                  className="w-full appearance-none bg-transparent py-1 pr-1 pl-5 text-left text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                >
                  {selectableAyahs.map((a) => (
                    <option
                      key={a.numberInSurah}
                      value={a.numberInSurah}
                      className="text-stone-900 bg-white"
                    >
                      {surahName}: {toArabicDigits(a.numberInSurah)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute left-0 top-1.5 pointer-events-none" />
              </div>
            </label>
          </div>
        )}

        {/* 5 Distinct Color Themes Selector (Live Instant Preview Switcher) */}
        <div className="space-y-1.5 shrink-0">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-bold text-stone-600 dark:text-stone-400">
              اختر ثيم البطاقة (٥ ألوان):
            </span>
            <span className="text-xs font-bold text-[#15713f] dark:text-amber-300">
              {activeTheme.name}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="ألوان بطاقة المشاركة"
            className="grid grid-cols-5 gap-1.5 sm:gap-2"
          >
            {SHARE_CARD_THEMES.map((themeItem) => {
              const isSelected = themeItem.id === activeTheme.id;
              return (
                <button
                  key={themeItem.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  data-testid={`share-theme-${themeItem.id}`}
                  onClick={() => setSelectedThemeId(themeItem.id)}
                  className={`min-h-[44px] px-1.5 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#15713f] dark:border-amber-400 bg-emerald-50/70 dark:bg-amber-500/10 shadow-xs'
                      : 'border-stone-200 dark:border-white/10 bg-white/70 dark:bg-white/5 hover:border-stone-300 dark:hover:border-white/20'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shadow-inner"
                    style={{
                      backgroundColor: themeItem.swatchBg,
                      border: `2px solid ${themeItem.swatchRing}`
                    }}
                  >
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5"
                        style={{ color: themeItem.isDarkCard ? '#f8e6b8' : '#15713f' }}
                      />
                    )}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-stone-700 dark:text-stone-300 truncate max-w-full leading-tight">
                    {themeItem.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* INSTANT LIVE PREVIEW AREA */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-0.5 space-y-3">
          {shareMode === 'text' ? (
            /* TEXT MODE LIVE PREVIEW */
            <div
              data-testid="share-live-preview-text"
              className="rounded-2xl p-4 sm:p-5 border-2 shadow-md space-y-4 transition-all duration-200"
              style={{
                background: `linear-gradient(180deg, ${activeTheme.bgStart} 0%, ${activeTheme.bgEnd} 100%)`,
                borderColor: activeTheme.outerBorder
              }}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: activeTheme.footerDivider }}>
                <span
                  className="text-xs font-extrabold"
                  style={{ color: activeTheme.metaText }}
                >
                  معاينة النص الجاهز للمشاركة
                </span>
                <span
                  className="text-xs font-bold"
                  style={{ color: activeTheme.titleText }}
                >
                  سورة {surahName} · {rangeLabel}
                </span>
              </div>

              <div
                data-quran-preserve="true"
                dir="rtl"
                className="font-mushaf-uthmani text-[20px] sm:text-[24px] leading-[2.2] text-right select-text"
                style={{ color: activeTheme.verseText }}
              >
                {effectiveAyahs.map((item) => (
                  <React.Fragment key={item.numberInSurah}>
                    <span>{item.text.trim()} </span>
                    <span
                      className="inline-block font-bold mx-0.5"
                      style={{ color: activeTheme.ayahBadgeText }}
                    >
                      ﴿{toArabicDigits(item.numberInSurah)}﴾
                    </span>{' '}
                  </React.Fragment>
                ))}
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between gap-3 flex-wrap"
                style={{ borderColor: activeTheme.footerDivider }}
              >
                <span
                  className="text-xs font-bold"
                  style={{ color: activeTheme.metaText }}
                >
                  [سورة {surahName} · {rangeLabel}]
                </span>
                <div className="flex items-center gap-2">
                  <img
                    src={OFFICIAL_APP_LOGO_URL}
                    alt="شعار ترجمان القرآن"
                    className="w-6 h-6 rounded-full object-cover"
                    style={{ border: `1.5px solid ${activeTheme.logoBorder}` }}
                  />
                  <span
                    className="text-xs font-extrabold"
                    style={{ color: activeTheme.brandText }}
                  >
                    {DEFAULT_ATTRIBUTION_TEXT}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* IMAGE & AUDIO LIVE CARD PREVIEW */
            <div className="space-y-3">
              <div
                data-testid="share-live-preview-card"
                className="w-full rounded-2xl shadow-xl p-4 sm:p-6 flex flex-col justify-between items-center relative overflow-hidden transition-all duration-200 select-text"
                style={{
                  background: `linear-gradient(180deg, ${activeTheme.bgStart} 0%, ${activeTheme.bgEnd} 100%)`,
                  border: `2px solid ${activeTheme.outerBorder}`
                }}
              >
                {/* Inner subtle frame */}
                <div
                  className="pointer-events-none absolute inset-2 rounded-[14px]"
                  style={{ border: `1px solid ${activeTheme.innerBorder}` }}
                />

                {/* 1. Ornate Surah Header Banner */}
                <div
                  className="relative z-10 w-full max-w-xl mx-auto rounded-xl px-3 py-2 flex items-center justify-between"
                  style={{
                    backgroundColor: activeTheme.bannerBg,
                    border: `1.5px solid ${activeTheme.bannerBorder}`
                  }}
                >
                  <div className="hidden sm:flex items-center opacity-80">
                    <svg
                      className="w-24 h-7"
                      viewBox="0 0 120 34"
                      fill="none"
                      stroke={activeTheme.ornamentStroke}
                    >
                      <circle cx="20" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="20" cy="17" r="4.5" strokeWidth="1.2" />
                      <circle cx="54" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="54" cy="17" r="4.5" strokeWidth="1.2" />
                      <circle cx="88" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="88" cy="17" r="4.5" strokeWidth="1.2" />
                    </svg>
                  </div>

                  <div
                    className="mx-auto px-5 sm:px-9 py-1 rounded-lg text-center"
                    style={{
                      backgroundColor: activeTheme.cartoucheBg,
                      border: `1px solid ${activeTheme.bannerBorder}`
                    }}
                  >
                    <h2
                      data-quran-preserve="true"
                      className="font-mushaf-uthmani text-lg sm:text-2xl font-bold tracking-wide"
                      style={{ color: activeTheme.titleText }}
                    >
                      {formattedSurahTitle}
                    </h2>
                  </div>

                  <div className="hidden sm:flex items-center opacity-80 transform scale-x-[-1]">
                    <svg
                      className="w-24 h-7"
                      viewBox="0 0 120 34"
                      fill="none"
                      stroke={activeTheme.ornamentStroke}
                    >
                      <circle cx="20" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="20" cy="17" r="4.5" strokeWidth="1.2" />
                      <circle cx="54" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="54" cy="17" r="4.5" strokeWidth="1.2" />
                      <circle cx="88" cy="17" r="10" fill={activeTheme.ornamentFill} strokeWidth="1.4" />
                      <circle cx="88" cy="17" r="4.5" strokeWidth="1.2" />
                    </svg>
                  </div>
                </div>

                {/* 2. Quranic Ayahs with Ornate Ayah-Number Emblem Immediately After EVERY Ayah */}
                <div className="relative z-10 my-auto py-4 sm:py-5 px-2 sm:px-5 text-center w-full">
                  <p
                    data-quran-preserve="true"
                    dir="rtl"
                    className="font-mushaf-uthmani text-[21px] sm:text-[27px] leading-[2.25] tracking-normal text-center"
                    style={{ color: activeTheme.verseText }}
                  >
                    {effectiveAyahs.map((item) => (
                      <React.Fragment key={item.numberInSurah}>
                        <span>{item.text.trim()} </span>
                        <span
                          className="inline-flex items-center justify-center align-middle mx-1 px-2 py-0.5 rounded-full text-[13px] sm:text-[15px] font-bold leading-none select-none"
                          style={{
                            backgroundColor: activeTheme.ayahBadgeBg,
                            border: `1.5px solid ${activeTheme.ayahBadgeBorder}`,
                            color: activeTheme.ayahBadgeText
                          }}
                          aria-label={`آية ${item.numberInSurah}`}
                        >
                          ﴿{toArabicDigits(item.numberInSurah)}﴾
                        </span>{' '}
                      </React.Fragment>
                    ))}
                  </p>
                </div>

                {/* 3. Refined Footer: Reference + Official Logo + «بواسطة تطبيق ترجمان القرآن» */}
                <div
                  className="relative z-10 w-full pt-3 border-t flex flex-col items-center justify-center gap-2 text-center"
                  style={{ borderColor: activeTheme.footerDivider }}
                >
                  <span
                    className="text-xs sm:text-[13px] font-bold"
                    style={{ color: activeTheme.metaText }}
                  >
                    سورة {surahName} · {rangeLabel} · الصفحة {toArabicDigits(pageNumber)}
                  </span>

                  <div className="flex items-center justify-center gap-2">
                    <img
                      src={OFFICIAL_APP_LOGO_URL}
                      alt="شعار ترجمان القرآن"
                      className="w-7 h-7 rounded-full object-cover shadow-xs"
                      style={{ border: `1.5px solid ${activeTheme.logoBorder}` }}
                    />
                    <span
                      className="text-xs sm:text-[13px] font-extrabold tracking-tight"
                      style={{ color: activeTheme.brandText }}
                    >
                      {DEFAULT_ATTRIBUTION_TEXT}
                    </span>
                  </div>
                </div>
              </div>

              {/* AUDIO MODE LIVE RECITATION PLAYER & RECITER PICKER */}
              {shareMode === 'audio' && (
                <div
                  data-testid="share-live-preview-audio"
                  className="rounded-2xl p-3.5 sm:p-4 bg-white dark:bg-white/5 border border-stone-200 dark:border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Mic2 className="w-4 h-4 text-[#15713f] dark:text-amber-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-stone-800 dark:text-stone-100">
                        القارئ للتلاوة الصوتية (MP3)
                      </span>
                    </div>
                    <div className="relative min-w-[180px] flex-1 sm:flex-initial">
                      <select
                        value={audioReciterFolder}
                        onChange={(e) => setAudioReciterFolder(e.target.value)}
                        aria-label="اختيار القارئ للمشاركة الصوتية"
                        className="w-full appearance-none rounded-xl bg-stone-100 dark:bg-white/10 border border-stone-200 dark:border-white/10 py-2 pr-3 pl-7 text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                      >
                        {SHARE_AUDIO_RECITERS.map((rec) => (
                          <option
                            key={rec.folder}
                            value={rec.folder}
                            className="text-stone-900 bg-white"
                          >
                            {rec.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-stone-400 absolute left-2 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {!isAudioRangeWithinLimit && (
                    <p className="text-[11.5px] font-medium text-amber-700 dark:text-amber-300">
                      ملاحظة: الحد الأقصى للمشاركة الصوتية في ملف واحد هو ٢٠ آية متتالية؛ سيتم تجهيز أول ٢٠ آية من النطاق المحدد.
                    </p>
                  )}

                  <audio
                    ref={audioRef}
                    controls
                    preload="metadata"
                    src={audioApiUrl}
                    onError={() =>
                      setAudioError('تعذر تشغيل المعاينة الصوتية حالياً، يمكنك إعادة المحاولة أو تغيير القارئ.')
                    }
                    className="w-full h-10 rounded-lg"
                  />

                  {audioError && (
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                      {audioError}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {statusMessage && (
            <div className="text-center text-xs font-bold text-[#15713f] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/40 rounded-xl py-2 px-3">
              {statusMessage}
            </div>
          )}
        </div>

        {/* Bottom Primary Action Buttons per Share Mode */}
        <div className="pt-2 border-t border-stone-200 dark:border-white/10 shrink-0">
          {shareMode === 'image' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleShareImage}
                disabled={isGenerating}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-[#15713f] hover:bg-[#115c33] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>{isGenerating ? 'جاري التجهيز...' : 'مشاركة الصورة'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={isGenerating}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>حفظ كصورة (PNG)</span>
              </button>
            </div>
          )}

          {shareMode === 'text' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleShareFormattedText}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-[#15713f] hover:bg-[#115c33] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة النص</span>
              </button>

              <button
                type="button"
                onClick={handleCopyFormattedText}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-stone-200/90 dark:bg-white/10 hover:bg-stone-300/80 dark:hover:bg-white/15 text-stone-900 dark:text-stone-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                {isCopied ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                )}
                <span>{isCopied ? 'تم النسخ' : 'نسخ النص'}</span>
              </button>
            </div>
          )}

          {shareMode === 'audio' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleShareAudioFile}
                disabled={isPreparingAudio}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-[#15713f] hover:bg-[#115c33] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                {isPreparingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>{isPreparingAudio ? 'جاري تجهيز الصوت...' : 'مشاركة الصوت (MP3)'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadAudioFile}
                disabled={isPreparingAudio}
                className="min-h-[46px] py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل التلاوة (MP3)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
