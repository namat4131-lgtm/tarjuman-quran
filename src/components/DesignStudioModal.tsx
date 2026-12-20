import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Mic,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  Video,
  X
} from 'lucide-react';
import { SURAHS_LIST } from '../data/quranData';
import { RECITERS_LIST } from '../data/recitersData';
import { Reciter } from '../types';
import { OFFICIAL_APP_LOGO_URL } from '../utils/i18n';
import { loadSavedReciter, saveSelectedReciter } from '../utils/userPreferences';
import { getHafsAyahExactPageNumber } from '../utils/quranWsHafsLoader';
import {
  AyahSyncMethod,
  buildTimedPhrases,
  buildVideoPerformanceProfile,
  drawAyahVideoFrame,
  estimateImageSizeBytes,
  estimateVideoSizeBytes,
  exportAyahCardPngBlob,
  formatVideoClockMmSs,
  GeneratedAyahVideoResult,
  getApprovedVideoThemeOptions,
  getDefaultVideoQualityPreset,
  IMAGE_QUALITY_PRESETS,
  ImageQualityPresetId,
  isLowEndDeviceForVideo,
  loadOfficialLogoImage,
  prepareAyahAudioClip,
  recordAyahVideo,
  resolveAyahVideoFont,
  ResolvedVideoFontInfo,
  segmentArabicAyahIntoPhrases,
  STUDIO_21_COLORS,
  toArabicDigitsStr,
  VIDEO_HEIGHT,
  VIDEO_QUALITY_PRESETS,
  VIDEO_WIDTH,
  VideoQualityPresetId
} from '../utils/ayahVideoGenerator';
import {
  isBasmalahStandaloneText,
  resolveShamarliCropRun,
  resolveShamarliGlyphRun,
  ShamarliRenderData,
  startsWithBasmalahText,
  stripLeadingBasmalahWords
} from '../utils/shamarliAssets';
import {
  deleteTranslationPack,
  downloadTranslationPack,
  formatPackSizeMb,
  getAyahTranslationFromInstalledPack,
  getTranslationCatalogEntry,
  loadSelectedTranslationLang,
  saveSelectedTranslationLang,
  StoredTranslationMeta,
  TranslationLangCode,
  VERIFIED_TRANSLATION_CATALOG,
  listInstalledTranslationPacks
} from '../utils/translationPackManager';

const STUDIO_COLOR_STORAGE_KEY = 'tarjuman_studio_color_id_v1';
const STUDIO_VIDEO_QUALITY_STORAGE_KEY = 'tarjuman_studio_video_quality_v1';
const STUDIO_IMAGE_QUALITY_STORAGE_KEY = 'tarjuman_studio_image_quality_v1';
const APP_STAMP = 'بواسطة تطبيق ترجمان القرآن';
const BASMALAH_EN_LINE = 'In the name of Allah, the Entirely Merciful, the Especially Merciful.';

interface DesignStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast?: (message: string) => void;
}

interface AyahItem {
  numberInSurah: number;
  text: string;
}

interface SearchHit {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
}

interface GeneratedVideoState {
  url: string;
  result: GeneratedAyahVideoResult;
}

function normalizeSearch(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

function stripDiacritics(s: string): string {
  return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').trim();
}

function loadSavedStudioColorId(): string {
  try {
    const saved = localStorage.getItem(STUDIO_COLOR_STORAGE_KEY);
    if (saved && STUDIO_21_COLORS.some((c) => c.id === saved)) return saved;
  } catch {
    // ignore
  }
  return STUDIO_21_COLORS[0].id;
}

function saveStudioColorId(id: string): void {
  try {
    localStorage.setItem(STUDIO_COLOR_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

function loadSavedVideoQuality(): VideoQualityPresetId {
  try {
    const saved = localStorage.getItem(STUDIO_VIDEO_QUALITY_STORAGE_KEY);
    if (saved === '720p' || saved === '1080p') return saved;
  } catch {
    // ignore
  }
  return getDefaultVideoQualityPreset();
}

function saveVideoQuality(id: VideoQualityPresetId): void {
  try {
    localStorage.setItem(STUDIO_VIDEO_QUALITY_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

function loadSavedImageQuality(): ImageQualityPresetId {
  try {
    const saved = localStorage.getItem(STUDIO_IMAGE_QUALITY_STORAGE_KEY);
    if (saved === '1080p' || saved === '2160p') return saved;
  } catch {
    // ignore
  }
  return '1080p';
}

function saveImageQuality(id: ImageQualityPresetId): void {
  try {
    localStorage.setItem(STUDIO_IMAGE_QUALITY_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

async function probeImageBlobDimensions(blob: Blob): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      const dims = { width: bmp.width, height: bmp.height };
      bmp.close();
      return dims;
    } catch {
      // fall through to Image probe
    }
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function splitTranslationAcrossPhrases(
  translation: string,
  phraseTexts: string[],
  langCode: TranslationLangCode | 'none'
): string[] {
  const trimmed = translation.trim();
  if (!trimmed || langCode === 'none') return phraseTexts.map(() => '');
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (!words.length) return phraseTexts.map(() => '');
  const weights = phraseTexts.map((t) => Math.max(1, t.replace(/[^\u0621-\u064A]/g, '').length));
  const total = weights.reduce((s, w) => s + w, 0);
  let cursor = 0;
  return weights.map((_, i) => {
    const end =
      i === weights.length - 1
        ? words.length
        : Math.min(
            words.length,
            Math.max(
              cursor + 1,
              Math.round((words.length * weights.slice(0, i + 1).reduce((s, x) => s + x, 0)) / total)
            )
          );
    const chunk = words.slice(cursor, end).join(' ');
    cursor = end;
    return chunk;
  });
}

function buildStudioPhrases(
  rangeAyahs: Array<{ ayahNumber: number; text: string }>,
  surahNum: number,
  translationsByAyah: Record<number, string>,
  langCode: TranslationLangCode | 'none'
) {
  return rangeAyahs.flatMap((a) => {
    let rawText = a.text;
    const isOpeningOfSurah = a.ayahNumber === 1 && surahNum !== 1 && surahNum !== 9;
    if (isOpeningOfSurah && startsWithBasmalahText(rawText)) {
      rawText = stripLeadingBasmalahWords(rawText);
    }

    const parts = segmentArabicAyahIntoPhrases(rawText);
    let finalParts = parts;
    if (isOpeningOfSurah) {
      const hasStandaloneBasmalah = parts.length > 0 && isBasmalahStandaloneText(parts[0].text);
      if (!hasStandaloneBasmalah) {
        finalParts = [
          {
            index: 0,
            words: ['بِسْمِ', 'ٱللَّهِ', 'ٱلرَّحْمَٰنِ', 'ٱلرَّحِيمِ'],
            text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
            startWordIdx: 0,
            endWordIdx: 3
          },
          ...parts.map((p, idx) => ({ ...p, index: idx + 1 }))
        ];
      }
    }

    const rawTrans = langCode === 'none' ? '' : translationsByAyah[a.ayahNumber] || '';
    const transParts = splitTranslationAcrossPhrases(
      rawTrans,
      finalParts.map((p) => p.text),
      langCode
    );
    if (
      isOpeningOfSurah &&
      langCode === 'en' &&
      rawTrans &&
      !/^in the name of all[aā]h/i.test(rawTrans.trim()) &&
      finalParts.length > 1 &&
      isBasmalahStandaloneText(finalParts[0].text)
    ) {
      const restTrans = splitTranslationAcrossPhrases(
        rawTrans,
        finalParts.slice(1).map((p) => p.text),
        langCode
      );
      return finalParts.map((p, i) => ({
        ...p,
        ayahNumber: a.ayahNumber,
        englishText: i === 0 ? BASMALAH_EN_LINE : restTrans[i - 1] || ''
      }));
    }

    return finalParts.map((p, i) => ({
      ...p,
      ayahNumber: a.ayahNumber,
      englishText: transParts[i] || ''
    }));
  });
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 120000);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });
}

async function callNativeBridge(
  methods: string[],
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, Record<string, unknown> | undefined>;
  const bridge = w.Android || w.AndroidBridge || w.NativeBridge || w.TurjumanNative || null;
  if (!bridge) return false;
  const method = methods.find((name) => typeof bridge[name] === 'function');
  if (!method) return false;
  const dataUrl = await blobToDataUrl(blob);
  const fn = bridge[method] as (d: string, n: string, m: string) => unknown;
  const res = fn(dataUrl, fileName, mimeType);
  if (res && typeof (res as Promise<unknown>).then === 'function') {
    await res;
  }
  return true;
}

function normalizeVideoFile(blob: Blob, fileName: string, mimeType?: string) {
  const baseMime =
    (mimeType || blob.type || 'video/mp4').split(';')[0].trim().toLowerCase() || 'video/mp4';
  const extension = baseMime.includes('webm')
    ? 'webm'
    : baseMime.includes('quicktime')
    ? 'mov'
    : 'mp4';
  const safeBase =
    (fileName || 'tarjuman-ayah-video')
      .split('.')[0]
      .replace(/[/:*?"<>|]+/g, '-')
      .trim() || 'tarjuman-ayah-video';
  const safeName = `${safeBase}.${extension}`;
  const cleanBlob = blob.type === baseMime ? blob : new Blob([blob], { type: baseMime });
  return { blob: cleanBlob, fileName: safeName, mimeType: baseMime, extension };
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const DesignStudioModal: React.FC<DesignStudioModalProps> = ({
  isOpen,
  onClose,
  onToast
}) => {
  const themeCatalog = useMemo(() => getApprovedVideoThemeOptions(), []);
  const deviceIsLowEnd = useMemo(() => isLowEndDeviceForVideo(), []);
  const [videoQuality, setVideoQuality] = useState<VideoQualityPresetId>(() => loadSavedVideoQuality());
  const [imageQuality, setImageQuality] = useState<ImageQualityPresetId>(() => loadSavedImageQuality());
  const activeVideoProfile = useMemo(() => buildVideoPerformanceProfile(videoQuality), [videoQuality]);
  const activeImagePreset = useMemo(() => IMAGE_QUALITY_PRESETS[imageQuality], [imageQuality]);

  // Verse selection state (default: Al-Baqarah 153 matching mockup layout feel)
  const [surahNumber, setSurahNumber] = useState<number>(2);
  const [fromAyah, setFromAyah] = useState<number>(153);
  const [toAyah, setToAyah] = useState<number>(153);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState<boolean>(false);
  const [exactPageNumber, setExactPageNumber] = useState<number>(23);

  // Search state inside the horizontal bar
  const [query, setQuery] = useState<string>('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>('');
  const [showHitsDropdown, setShowHitsDropdown] = useState<boolean>(false);

  // Theme 21-color palette & custom background image
  const [isThemesOpen, setIsThemesOpen] = useState<boolean>(false);
  const [selectedColorId, setSelectedColorId] = useState<string>(() => loadSavedStudioColorId());
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customBgName, setCustomBgName] = useState<string>('');
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [customBgLoading, setCustomBgLoading] = useState<boolean>(false);
  const customBgUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reciter selection
  const [reciterId, setReciterId] = useState<string>(() => loadSavedReciter().id);

  // On-demand offline translation pack state (ZERO bundled translation texts!)
  const [selectedLang, setSelectedLang] = useState<TranslationLangCode | 'none'>(() =>
    loadSelectedTranslationLang()
  );
  const [isLangPanelOpen, setIsLangPanelOpen] = useState<boolean>(false);
  const [installedPacks, setInstalledPacks] = useState<Record<string, StoredTranslationMeta>>({});
  const [downloadingLang, setDownloadingLang] = useState<TranslationLangCode | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);
  const [downloadError, setDownloadError] = useState<string>('');
  const [disabledNoticeLang, setDisabledNoticeLang] = useState<TranslationLangCode | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const [translationsByAyah, setTranslationsByAyah] = useState<Record<number, string>>({});

  // Canvas preview assets
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [fontInfo, setFontInfo] = useState<ResolvedVideoFontInfo | null>(null);
  const [shamarliRenderData, setShamarliRenderData] = useState<ShamarliRenderData | null>(null);
  const [shamarliResolvedKey, setShamarliResolvedKey] = useState<string>('');
  const [loadingRenderAssets, setLoadingRenderAssets] = useState<boolean>(false);
  const [previewPhraseIdx, setPreviewPhraseIdx] = useState<number>(0);

  // Video generation state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingStageLabel, setRecordingStageLabel] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedVideoState | null>(null);
  const [syncNotice, setSyncNotice] = useState<{ method: AyahSyncMethod; descriptionAr: string } | null>(
    null
  );
  const [isExportingImage, setIsExportingImage] = useState<boolean>(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);
  const generatedVideoUrlRef = useRef<string | null>(null);

  const surah = useMemo(
    () => SURAHS_LIST.find((s) => s.number === surahNumber) || SURAHS_LIST[0],
    [surahNumber]
  );
  const reciter: Reciter = useMemo(
    () => RECITERS_LIST.find((r) => r.id === reciterId) || loadSavedReciter(),
    [reciterId]
  );
  const activeColor = useMemo(
    () => STUDIO_21_COLORS.find((c) => c.id === selectedColorId) || STUDIO_21_COLORS[0],
    [selectedColorId]
  );
  const activeLangEntry = useMemo(
    () => (selectedLang === 'none' ? undefined : getTranslationCatalogEntry(selectedLang)),
    [selectedLang]
  );
  const activeThemeTokens = useMemo(
    () =>
      themeCatalog.options.find((opt) => opt.id === themeCatalog.activeThemeId)?.tokens ||
      themeCatalog.options[0].tokens,
    [themeCatalog]
  );

  const rangeAyahs = useMemo(() => {
    const filtered = ayahs.filter((a) => a.numberInSurah >= fromAyah && a.numberInSurah <= toAyah);
    return filtered.length
      ? filtered.map((a) => ({ ayahNumber: a.numberInSurah, text: a.text }))
      : [];
  }, [ayahs, fromAyah, toAyah]);

  const phrases = useMemo(
    () => buildStudioPhrases(rangeAyahs, surahNumber, translationsByAyah, selectedLang),
    [rangeAyahs, surahNumber, translationsByAyah, selectedLang]
  );

  const previewWaveform = useMemo(() => {
    const bars: number[] = [];
    for (let i = 0; i < 44; i++) {
      const t = i / 43;
      const env = Math.sin(t * Math.PI);
      bars.push(Math.max(0.18, Math.min(0.95, 0.34 + 0.54 * env * (0.65 + 0.35 * Math.sin(i * 1.4)))));
    }
    return bars;
  }, []);

  const joinedTranslationText = useMemo(() => {
    if (selectedLang === 'none') return '';
    return rangeAyahs
      .map((a) => translationsByAyah[a.ayahNumber] || '')
      .filter(Boolean)
      .join(' ');
  }, [rangeAyahs, translationsByAyah, selectedLang]);

  const rangeKey = useMemo(
    () =>
      `${surahNumber}:${fromAyah}-${toAyah}:${rangeAyahs.map((a) => `${a.ayahNumber}:${a.text.length}`).join(',')}`,
    [surahNumber, fromAyah, toAyah, rangeAyahs]
  );

  const revokeVideo = useCallback(() => {
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedVideo(null);
  }, []);

  // Load installed translation packs metadata & official logo once modal opens
  useEffect(() => {
    if (!isOpen) {
      videoAbortRef.current?.abort();
      videoAbortRef.current = null;
      downloadAbortRef.current?.abort();
      downloadAbortRef.current = null;
      setIsRecording(false);
      setDownloadingLang(null);
      revokeVideo();
      return;
    }
    let cancelled = false;
    void listInstalledTranslationPacks().then((meta) => {
      if (!cancelled) setInstalledPacks(meta);
    });
    void loadOfficialLogoImage()
      .then((img) => {
        if (!cancelled) setLogoImg(img);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, revokeVideo]);

  // Revoke any active object URL only on actual component unmount (StrictMode-safe)
  useEffect(() => {
    return () => {
      if (customBgUrlRef.current && customBgUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
      customBgUrlRef.current = null;
    };
  }, []);

  // Fetch surah ayahs when surahNumber changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingAyahs(true);
    fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const arr = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
        setAyahs(arr.map((a: { numberInSurah: number; text: string }) => ({ numberInSurah: a.numberInSurah, text: a.text })));
      })
      .catch(() => {
        if (!cancelled) setAyahs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAyahs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, surahNumber]);

  // Update exact Mushaf page number whenever surah or fromAyah changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void getHafsAyahExactPageNumber(surahNumber, fromAyah)
      .then((pg) => {
        if (!cancelled && pg) setExactPageNumber(pg);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, surahNumber, fromAyah]);

  // Load translations from locally installed IndexedDB pack ONLY (zero network fetch, zero bundled text!)
  useEffect(() => {
    if (!isOpen || selectedLang === 'none' || !installedPacks[selectedLang]) {
      setTranslationsByAyah({});
      return;
    }
    let cancelled = false;
    const nums: number[] = [];
    for (let n = fromAyah; n <= toAyah; n++) nums.push(n);
    Promise.all(
      nums.map(async (n) => {
        const text = await getAyahTranslationFromInstalledPack(selectedLang, surahNumber, n);
        return [n, text || ''] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      const map: Record<number, string> = {};
      for (const [n, t] of entries) map[n] = t;
      setTranslationsByAyah(map);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedLang, installedPacks, surahNumber, fromAyah, toAyah]);

  // Resolve Shamarli glyph/crop rendering assets whenever verse range changes
  const phrasesRef = useRef(phrases);
  const rangeAyahsRef = useRef(rangeAyahs);
  phrasesRef.current = phrases;
  rangeAyahsRef.current = rangeAyahs;

  const resolveShamarliForRange = useCallback(
    async (
      targetSurah: number,
      startAyah: number,
      endAyah: number,
      targetPage: number,
      targetPhrases: Array<{ text: string; ayahNumber?: number }>,
      fullArabicText: string
    ): Promise<{ fontInfo: ResolvedVideoFontInfo; renderData: ShamarliRenderData }> => {
      if (typeof document !== 'undefined' && document.fonts) {
        await Promise.allSettled([
          document.fonts.load('800 38px "Cairo"'),
          document.fonts.load('700 32px "Cairo"'),
          document.fonts.load('500 34px "Noto Sans"'),
          document.fonts.ready
        ]).catch(() => {});
      }

      const glyphData = await resolveShamarliGlyphRun(targetSurah, startAyah, endAyah, targetPhrases);
      if (glyphData) {
        const pagesLabel =
          glyphData.pages.length === 1
            ? `صفحة ${toArabicDigitsStr(glyphData.pages[0])}`
            : `صفحات ${glyphData.pages.map((pg) => toArabicDigitsStr(pg)).join('، ')}`;
        return {
          renderData: glyphData,
          fontInfo: {
            fontFamily: `"${glyphData.tokens[0]?.fontFamily || 'ElgharibShamarli_A001'}", serif`,
            targetFontName: 'خط الشمرلي',
            displayFontName: 'خط الشمرلي الأصلي',
            pageNumber: targetPage,
            isShamarliPageRange: true,
            usedFallback: false,
            reasonAr: `محارف مطابقة للمصحف (${pagesLabel})`,
            fallbackNoticeAr: null
          }
        };
      }

      const cropData = await resolveShamarliCropRun(targetSurah, startAyah, endAyah, targetPhrases);
      if (cropData) {
        const pagesLabel =
          cropData.pages.length === 1
            ? `صفحة الشمرلي ${toArabicDigitsStr(cropData.pages[0])}`
            : `صفحات الشمرلي ${cropData.pages.map((pg) => toArabicDigitsStr(pg)).join('، ')}`;
        return {
          renderData: cropData,
          fontInfo: {
            fontFamily: 'ShamarliCrop',
            targetFontName: 'مصحف الشمرلي الأصلي',
            displayFontName: 'مصحف الشمرلي الأصلي',
            pageNumber: targetPage,
            isShamarliPageRange: true,
            usedFallback: false,
            reasonAr: `اقتصاص مباشر من ${pagesLabel}`,
            fallbackNoticeAr: null
          }
        };
      }

      const fallbackFont = await resolveAyahVideoFont(targetPage, fullArabicText);
      return {
        renderData: { kind: 'uthmani', reason: fallbackFont.reasonAr },
        fontInfo: { ...fallbackFont, fallbackNoticeAr: null }
      };
    },
    []
  );

  useEffect(() => {
    if (!isOpen || !rangeAyahs.length) return;
    let cancelled = false;
    setLoadingRenderAssets(true);
    setPreviewPhraseIdx(0);
    const fullText = rangeAyahsRef.current.map((a) => a.text).join(' ');

    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setLoadingRenderAssets(false);
    }, 12000);

    resolveShamarliForRange(
      surahNumber,
      fromAyah,
      toAyah,
      exactPageNumber,
      phrasesRef.current,
      fullText
    )
      .then((res) => {
        if (cancelled) return;
        setFontInfo(res.fontInfo);
        setShamarliRenderData(res.renderData);
        setShamarliResolvedKey(rangeKey);
      })
      .catch(async () => {
        if (cancelled) return;
        const fallback = await resolveAyahVideoFont(exactPageNumber, fullText);
        if (cancelled) return;
        setFontInfo({ ...fallback, fallbackNoticeAr: null });
        setShamarliRenderData({ kind: 'uthmani', reason: 'fallback' });
        setShamarliResolvedKey(rangeKey);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setLoadingRenderAssets(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isOpen, rangeKey, surahNumber, fromAyah, toAyah, exactPageNumber, rangeAyahs.length, resolveShamarliForRange]);

  // Paint live 9:16 preview card immediately whenever any setting changes
  useEffect(() => {
    if (!isOpen || generatedVideo || isRecording) return;
    const canvas = previewCanvasRef.current;
    if (!canvas || !fontInfo || !shamarliRenderData || shamarliResolvedKey !== rangeKey) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewDur = Math.max(1, phrases.length * 4);
    const { timed } = buildTimedPhrases(phrases, previewDur);
    const safeIdx = Math.max(0, Math.min(timed.length - 1, previewPhraseIdx));
    const activeChunk = timed[safeIdx];
    const elapsed = activeChunk
      ? activeChunk.startSec + (activeChunk.endSec - activeChunk.startSec) * 0.45
      : 0;

    drawAyahVideoFrame(
      ctx,
      {
        surahNumber,
        surahName: surah.name,
        ayahNumber: fromAyah,
        endAyahNumber: toAyah,
        pageNumber: exactPageNumber,
        reciterName: reciter.name,
        englishTranslation: joinedTranslationText,
        translationDirection: activeLangEntry?.direction || 'ltr',
        phrases: timed,
        fontInfo,
        themeTokens: activeThemeTokens,
        waveformPeaks: previewWaveform,
        durationSec: previewDur,
        logoImg,
        customBackgroundImg: customBgImg,
        customCardPalette: {
          cardTop: activeColor.cardTop,
          cardBottom: activeColor.cardBottom,
          accentHex: activeColor.accentHex
        },
        shamarliRenderData
      },
      elapsed
    );
  }, [
    isOpen,
    generatedVideo,
    isRecording,
    fontInfo,
    shamarliRenderData,
    shamarliResolvedKey,
    rangeKey,
    phrases,
    previewPhraseIdx,
    surahNumber,
    surah.name,
    fromAyah,
    toAyah,
    exactPageNumber,
    reciter.name,
    joinedTranslationText,
    activeLangEntry,
    activeThemeTokens,
    previewWaveform,
    logoImg,
    customBgImg,
    activeColor
  ]);

  // Instant search handler
  const runSearch = async (rawQuery?: string) => {
    const q = (rawQuery ?? query).trim();
    if (!q) {
      setHits([]);
      setShowHitsDropdown(false);
      return;
    }
    setSearching(true);
    setSearchError('');
    setShowHitsDropdown(true);
    const local = SURAHS_LIST.filter((s) => normalizeSearch(s.name).includes(normalizeSearch(q)))
      .slice(0, 5)
      .map((s) => ({
        surahNumber: s.number,
        surahName: s.name,
        ayahNumber: 1,
        text: `سورة ${s.name} — ${toArabicDigitsStr(s.numberOfAyahs)} آية`
      }));
    try {
      const res = await fetch(
        `https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/quran-uthmani`
      );
      const json = await res.json();
      const matches: SearchHit[] = (json?.data?.matches || [])
        .slice(0, 15)
        .map((m: { surah: { number: number; name: string }; numberInSurah: number; text: string }) => ({
          surahNumber: m.surah.number,
          surahName: m.surah.name,
          ayahNumber: m.numberInSurah,
          text: m.text
        }));
      const combined = [...local, ...matches];
      setHits(combined);
      if (!combined.length) setSearchError('لا توجد نتائج مطابقة.');
    } catch {
      setHits(local);
      if (!local.length) setSearchError('تعذّر البحث الآن، تحقّق من الاتصال.');
    } finally {
      setSearching(false);
    }
  };

  const handlePickHit = (hit: SearchHit) => {
    revokeVideo();
    setSurahNumber(hit.surahNumber);
    setFromAyah(hit.ayahNumber);
    setToAyah(hit.ayahNumber);
    setQuery('');
    setHits([]);
    setShowHitsDropdown(false);
  };

  const handlePickSurah = (num: number) => {
    revokeVideo();
    setSurahNumber(num);
    setFromAyah(1);
    setToAyah(1);
  };

  const clearCustomBackground = useCallback(() => {
    if (customBgUrlRef.current && customBgUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(customBgUrlRef.current);
    }
    customBgUrlRef.current = null;
    setCustomBgUrl(null);
    setCustomBgName('');
    setCustomBgImg(null);
    setCustomBgLoading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handlePickColor = (id: string) => {
    setSelectedColorId(id);
    saveStudioColorId(id);
    if (customBgUrlRef.current) {
      clearCustomBackground();
    }
    if (generatedVideo) revokeVideo();
  };

  const handleBgFileSelect = (file?: File | null) => {
    if (!file) return;
    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const isImageExt = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|svg)$/i.test(file.name || '');
    if (!isImageMime && !isImageExt) {
      onToast?.('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP)');
      return;
    }

    setCustomBgLoading(true);
    const applyLoadedImage = (src: string, img: HTMLImageElement) => {
      if (customBgUrlRef.current && customBgUrlRef.current !== src && customBgUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
      customBgUrlRef.current = src;
      setCustomBgUrl(src);
      setCustomBgName(file.name || 'صورة خلفية');
      setCustomBgImg(img);
      setCustomBgLoading(false);
      if (generatedVideo) revokeVideo();
      onToast?.('تم تطبيق خلفية الصورة المختارة على البطاقة');
    };

    const loadViaDataUrlFallback = () => {
      const reader = new FileReader();
      reader.onerror = () => {
        setCustomBgLoading(false);
        onToast?.('تعذّر قراءة الصورة المختارة، جرّب صورة بصيغة JPG أو PNG');
      };
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) {
          setCustomBgLoading(false);
          onToast?.('تعذّر قراءة الصورة المختارة');
          return;
        }
        const img = new Image();
        img.onload = () => applyLoadedImage(dataUrl, img);
        img.onerror = () => {
          setCustomBgLoading(false);
          onToast?.('صيغة الصورة غير مدعومة في هذا المتصفح، جرّب JPG أو PNG');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    };

    try {
      const blobUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => applyLoadedImage(blobUrl, img);
      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        loadViaDataUrlFallback();
      };
      img.src = blobUrl;
    } catch {
      loadViaDataUrlFallback();
    }
  };

  const handleDownloadPack = async (code: TranslationLangCode) => {
    const entry = getTranslationCatalogEntry(code);
    if (!entry || !entry.enabled) return;
    downloadAbortRef.current?.abort();
    const ctrl = new AbortController();
    downloadAbortRef.current = ctrl;
    setDownloadingLang(code);
    setDownloadPct(0);
    setDownloadError('');
    try {
      const pack = await downloadTranslationPack(code, {
        signal: ctrl.signal,
        onProgress: (pct) => setDownloadPct(pct)
      });
      setInstalledPacks((prev) => ({
        ...prev,
        [code]: {
          code: pack.code,
          translationKey: pack.translationKey,
          version: pack.version,
          downloadedAt: pack.downloadedAt,
          sizeBytes: pack.sizeBytes,
          ayahCount: pack.ayahCount
        }
      }));
      setSelectedLang(code);
      saveSelectedTranslationLang(code);
      if (generatedVideo) revokeVideo();
      onToast?.(`تم تنزيل ترجمة ${entry.nameAr} للعمل دون إنترنت`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'تعذّر تنزيل الترجمة مباشرة من المصدر (قد يمنع المتصفح أو الاتصال ذلك).'
      );
    } finally {
      setDownloadingLang(null);
      setDownloadPct(0);
      if (downloadAbortRef.current === ctrl) downloadAbortRef.current = null;
    }
  };

  const handleDeletePack = async (code: TranslationLangCode) => {
    const entry = getTranslationCatalogEntry(code);
    try {
      await deleteTranslationPack(code);
      setInstalledPacks((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      if (selectedLang === code) {
        setTranslationsByAyah({});
      }
      if (generatedVideo) revokeVideo();
      onToast?.(`تم حذف ترجمة ${entry?.nameAr || ''} من الجهاز`);
    } catch {
      onToast?.('تعذّر حذف ملف الترجمة');
    }
  };

  const handleSelectLanguage = (code: TranslationLangCode | 'none') => {
    if (code === 'none') {
      setSelectedLang('none');
      saveSelectedTranslationLang('none');
      setDisabledNoticeLang(null);
      setIsLangPanelOpen(false);
      if (generatedVideo) revokeVideo();
      return;
    }
    const entry = getTranslationCatalogEntry(code);
    if (!entry) return;
    if (!entry.enabled) {
      setDisabledNoticeLang(code);
      return;
    }
    setDisabledNoticeLang(null);
    setSelectedLang(code);
    saveSelectedTranslationLang(code);
    if (generatedVideo) revokeVideo();
    if (installedPacks[code]) {
      setIsLangPanelOpen(false);
    }
  };

  const buildFormattedShareText = useCallback(
    (includeDiacritics: boolean): string => {
      const ayahBody = rangeAyahs
        .map((a) => `${includeDiacritics ? a.text : stripDiacritics(a.text)} ﴿${toArabicDigitsStr(a.ayahNumber)}﴾`)
        .join(' ');
      const rangeStr =
        toAyah > fromAyah
          ? `الآيات ${toArabicDigitsStr(fromAyah)}–${toArabicDigitsStr(toAyah)}`
          : `الآية ${toArabicDigitsStr(fromAyah)}`;
      const transBlock =
        selectedLang !== 'none' && joinedTranslationText && activeLangEntry
          ? `\n\n${joinedTranslationText}\n(${activeLangEntry.editionTitle} — QuranEnc.com v${activeLangEntry.version})`
          : '';
      return `﴿ ${ayahBody} ﴾\nسورة ${surah.name} — ${rangeStr}${transBlock}\n\n${APP_STAMP}`;
    },
    [rangeAyahs, fromAyah, toAyah, surah.name, selectedLang, joinedTranslationText]
  );

  // Action 3: Copy Ayah text
  const handleCopyText = async () => {
    if (!rangeAyahs.length) return;
    const text = buildFormattedShareText(true);
    try {
      await navigator.clipboard.writeText(text);
      onToast?.('تم نسخ نص الآية');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onToast?.('تم نسخ نص الآية');
    }
  };

  // Action 4: Text share
  const handleShareText = async () => {
    if (!rangeAyahs.length) return;
    const text = buildFormattedShareText(true);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `سورة ${surah.name} — الآية ${toArabicDigitsStr(fromAyah)}`,
          text
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyText();
  };

  // Action 2: Share image card PNG
  const handleShareImageCard = async () => {
    if (!rangeAyahs.length || isExportingImage) return;
    setIsExportingImage(true);
    try {
      const fullText = rangeAyahs.map((a) => a.text).join(' ');
      let activeFont = fontInfo;
      let activeData = shamarliRenderData;
      if (!activeFont || !activeData || shamarliResolvedKey !== rangeKey) {
        const res = await resolveShamarliForRange(
          surahNumber,
          fromAyah,
          toAyah,
          exactPageNumber,
          phrases,
          fullText
        );
        activeFont = res.fontInfo;
        activeData = res.renderData;
      }
      const loadedLogo = logoImg || (await loadOfficialLogoImage().catch(() => null));
      const previewDur = Math.max(1, phrases.length * 4);
      const { timed } = buildTimedPhrases(phrases, previewDur);
      const safeIdx = Math.max(0, Math.min(timed.length - 1, previewPhraseIdx));
      const activeChunk = timed[safeIdx];
      const elapsed = activeChunk
        ? activeChunk.startSec + (activeChunk.endSec - activeChunk.startSec) * 0.45
        : 0;

      const blob = await exportAyahCardPngBlob(
        {
          surahNumber,
          surahName: surah.name,
          ayahNumber: fromAyah,
          endAyahNumber: toAyah,
          pageNumber: exactPageNumber,
          reciterName: reciter.name,
          englishTranslation: joinedTranslationText,
          translationDirection: activeLangEntry?.direction || 'ltr',
          phrases: timed,
          fontInfo: activeFont,
          themeTokens: activeThemeTokens,
          waveformPeaks: previewWaveform,
          durationSec: previewDur,
          logoImg: loadedLogo,
          customBackgroundImg: customBgImg,
          customCardPalette: {
            cardTop: activeColor.cardTop,
            cardBottom: activeColor.cardBottom,
            accentHex: activeColor.accentHex
          },
          shamarliRenderData: activeData
        },
        elapsed,
        {
          width: activeImagePreset.width,
          height: activeImagePreset.height
        }
      );

      const probedDims = await probeImageBlobDimensions(blob);
      const dimsLabel = probedDims
        ? `${probedDims.width}×${probedDims.height}`
        : `${activeImagePreset.width}×${activeImagePreset.height}`;

      const fileName = `tarjuman-card-${surahNumber}-${fromAyah}${toAyah > fromAyah ? `-${toAyah}` : ''}-${dimsLabel}.png`;
      const nativeOk = await callNativeBridge(
        ['shareImage', 'shareFile'],
        blob,
        fileName,
        'image/png'
      ).catch(() => false);
      if (nativeOk) {
        onToast?.(`تم فتح مشاركة بطاقة الآية (${dimsLabel})`);
        return;
      }
      const imgFile = new File([blob], fileName, { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [imgFile] }))
      ) {
        try {
          await navigator.share({
            title: `سورة ${surah.name} — الآية ${toArabicDigitsStr(fromAyah)}`,
            text: APP_STAMP,
            files: [imgFile]
          });
          onToast?.(`تمت مشاركة بطاقة الآية (${dimsLabel})`);
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      triggerBrowserDownload(blob, fileName);
      onToast?.(`تم تنزيل بطاقة الصورة (${dimsLabel} · ${formatFileSize(blob.size)})`);
    } catch {
      onToast?.('تعذّر تصدير بطاقة الصورة، أعد المحاولة');
    } finally {
      setIsExportingImage(false);
    }
  };

  // Action 1: Generate audio video (adaptive low-end profile, real progress, instant cancel)
  const handleGenerateVideo = async () => {
    if (isRecording || !rangeAyahs.length) return;
    setGenerationError(null);
    revokeVideo();

    const ctrl = new AbortController();
    videoAbortRef.current = ctrl;
    setIsRecording(true);
    setProgressPct(0);
    setElapsedSec(0);
    setDurationSec(0);

    let audioClip: Awaited<ReturnType<typeof prepareAyahAudioClip>> | null = null;
    try {
      setRecordingStageLabel('جارٍ تجهيز التلاوة والخط...');
      const fullText = rangeAyahs.map((a) => a.text).join(' ');
      let activeFont = fontInfo;
      let activeData = shamarliRenderData;
      if (!activeFont || !activeData || shamarliResolvedKey !== rangeKey) {
        const res = await resolveShamarliForRange(
          surahNumber,
          fromAyah,
          toAyah,
          exactPageNumber,
          phrases,
          fullText
        );
        activeFont = res.fontInfo;
        activeData = res.renderData;
        setFontInfo(activeFont);
        setShamarliRenderData(activeData);
        setShamarliResolvedKey(rangeKey);
      }

      const loadedLogo = logoImg || (await loadOfficialLogoImage().catch(() => null));
      if (!logoImg && loadedLogo) setLogoImg(loadedLogo);

      audioClip = await prepareAyahAudioClip(reciter, surahNumber, fromAyah, toAyah);
      if (ctrl.signal.aborted) {
        audioClip.dispose();
        return;
      }

      const { timed, syncMethod } = buildTimedPhrases(
        phrases,
        audioClip.durationSec,
        audioClip.wordSegments,
        audioClip.ayahBoundaries
      );

      setDurationSec(audioClip.durationSec);
      setSyncNotice({ method: syncMethod, descriptionAr: audioClip.syncDescriptionAr });
      setRecordingStageLabel('جارٍ تسجيل الفيديو مع الصوت...');

      const result = await recordAyahVideo({
        payload: {
          surahNumber,
          surahName: surah.name,
          ayahNumber: fromAyah,
          endAyahNumber: toAyah,
          pageNumber: exactPageNumber,
          reciterName: reciter.name,
          englishTranslation: joinedTranslationText,
          translationDirection: activeLangEntry?.direction || 'ltr',
          phrases: timed,
          fontInfo: activeFont,
          themeTokens: activeThemeTokens,
          waveformPeaks: audioClip.waveformPeaks,
          durationSec: audioClip.durationSec,
          logoImg: loadedLogo,
          customBackgroundImg: customBgImg,
          customCardPalette: {
            cardTop: activeColor.cardTop,
            cardBottom: activeColor.cardBottom,
            accentHex: activeColor.accentHex
          },
          shamarliRenderData: activeData
        },
        audioClip,
        signal: ctrl.signal,
        performanceProfile: activeVideoProfile,
        onProgress: (pct, cur, total) => {
          setProgressPct(pct);
          setElapsedSec(cur);
          setDurationSec(total);
        }
      });

      if (ctrl.signal.aborted) return;
      const url = URL.createObjectURL(result.blob);
      generatedVideoUrlRef.current = url;
      setGeneratedVideo({ url, result });
      onToast?.(`تم توليد الفيديو المسموع (${result.extension.toUpperCase()})`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setGenerationError(
        err instanceof Error ? err.message : 'تعذّر توليد الفيديو حالياً، أعد المحاولة.'
      );
    } finally {
      audioClip?.dispose();
      setIsRecording(false);
      setRecordingStageLabel('');
      if (videoAbortRef.current === ctrl) videoAbortRef.current = null;
    }
  };

  const handleCancelRecording = () => {
    videoAbortRef.current?.abort();
    videoAbortRef.current = null;
    setIsRecording(false);
    setRecordingStageLabel('');
    setProgressPct(0);
    setElapsedSec(0);
    onToast?.('تم إلغاء التوليد وتنظيف الموارد فوراً');
  };

  const handleShareGeneratedVideo = async () => {
    if (!generatedVideo) return;
    const file = normalizeVideoFile(
      generatedVideo.result.blob,
      generatedVideo.result.fileName,
      generatedVideo.result.mimeType
    );
    try {
      const ok = await callNativeBridge(['shareVideo', 'shareFile'], file.blob, file.fileName, file.mimeType);
      if (ok) {
        onToast?.('تم فتح مشاركة الفيديو المسموع');
        return;
      }
    } catch {
      // fallback to Web Share
    }
    const videoFile = new File([file.blob], file.fileName, { type: file.mimeType });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [videoFile] }))
    ) {
      try {
        await navigator.share({
          title: `سورة ${surah.name} — الآية ${toArabicDigitsStr(fromAyah)}`,
          text: `${APP_STAMP} — بصوت القارئ ${reciter.name}`,
          files: [videoFile]
        });
        onToast?.('تمت مشاركة الفيديو');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    triggerBrowserDownload(file.blob, file.fileName);
    onToast?.(`بدأ تنزيل الفيديو: ${file.fileName}`);
  };

  const handleDownloadGeneratedVideo = async () => {
    if (!generatedVideo) return;
    const file = normalizeVideoFile(
      generatedVideo.result.blob,
      generatedVideo.result.fileName,
      generatedVideo.result.mimeType
    );
    try {
      const ok = await callNativeBridge(
        ['saveVideo', 'saveFile', 'downloadVideo', 'downloadFile'],
        file.blob,
        file.fileName,
        file.mimeType
      );
      if (ok) {
        onToast?.(`تم حفظ الفيديو: ${file.fileName}`);
        return;
      }
    } catch {
      // fallback
    }
    triggerBrowserDownload(file.blob, file.fileName);
    onToast?.(`بدأ تنزيل الفيديو: ${file.fileName}`);
  };

  if (!isOpen) return null;

  const isSelectedLangInstalled =
    selectedLang !== 'none' && Boolean(installedPacks[selectedLang]);
  const selectedLangLabel =
    selectedLang === 'none'
      ? 'بدون ترجمة'
      : activeLangEntry && activeLangEntry.enabled
      ? `${activeLangEntry.nameAr}${installedPacks[selectedLang] ? ' · منزّلة' : ' · غير منزّلة'}`
      : 'بدون ترجمة';

  const estVideoDurationSec =
    durationSec > 0 ? durationSec : Math.max(5, Math.min(180, Math.max(1, phrases.length) * 4.5));
  const estVideo720Bytes = estimateVideoSizeBytes('720p', estVideoDurationSec);
  const estVideo1080Bytes = estimateVideoSizeBytes('1080p', estVideoDurationSec);
  const estImage1080Bytes = estimateImageSizeBytes('1080p', Boolean(customBgImg));
  const estImage2160Bytes = estimateImageSizeBytes('2160p', Boolean(customBgImg));

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="مستودع التصميم"
      className="fixed inset-0 z-[120] overflow-y-auto bg-[#F5F0E4] text-[#0E2B50]"
    >
      {/* Top Tarjuman Deep Navy Header Bar with thin Gold bottom line */}
      <header className="sticky top-0 z-30 border-b-2 border-[#C59B27] bg-[#0B335E] px-4 pt-[max(env(safe-area-inset-top,0px),12px)] pb-3 text-white shadow-md">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0 text-right">
            <h2 className="text-xl font-black leading-tight tracking-tight text-white">
              مستودع التصميم
            </h2>
            <p className="mt-0.5 truncate text-xs font-semibold text-white/80">
              صمّم بطاقة أو فيديو آية وشاركه
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="رجوع وإغلاق مستودع التصميم"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-3.5 px-3.5 pt-3.5 pb-[max(env(safe-area-inset-bottom,0px),28px)]">
        {/* FIRST BAR: اختيار الآية (One horizontal RTL row: بحث عن آية + اسم السورة + من آية + إلى آية) */}
        <section className="relative rounded-2xl border border-[#DFD6C2] bg-white p-3 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-black text-[#0E2B50]">اختيار الآية</h3>
            {loadingAyahs && (
              <span className="flex items-center gap-1 text-[11px] font-bold text-[#059669]">
                <Loader2 className="h-3 w-3 animate-spin" /> جارٍ التحميل
              </span>
            )}
          </div>

          <div className="grid grid-cols-[1.45fr_1fr_0.58fr_0.58fr] gap-1.5">
            {/* 1. بحث عن آية */}
            <div className="relative rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] px-2 py-1.5">
              <label className="block text-[10px] font-bold text-[#5C6673]">بحث عن آية</label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuery(val);
                    if (!val.trim()) {
                      setHits([]);
                      setShowHitsDropdown(false);
                      setSearchError('');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void runSearch();
                    }
                  }}
                  placeholder="اكتب كلمات من الآية"
                  className="w-full min-w-0 bg-transparent text-[11.5px] font-bold text-[#0E2B50] outline-none placeholder:font-semibold placeholder:text-[#8A929C]"
                />
                <button
                  type="button"
                  onClick={() => void runSearch()}
                  aria-label="بحث عن آية"
                  className="shrink-0 cursor-pointer text-[#0B335E] hover:text-[#059669]"
                >
                  {searching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* 2. اسم السورة */}
            <div className="rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] px-2 py-1.5">
              <label className="block text-[10px] font-bold text-[#5C6673]">اسم السورة</label>
              <select
                value={surahNumber}
                onChange={(e) => handlePickSurah(Number(e.target.value))}
                className="w-full min-w-0 cursor-pointer bg-transparent text-[11.5px] font-black text-[#0E2B50] outline-none"
              >
                {SURAHS_LIST.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. من آية */}
            <div className="rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] px-1.5 py-1.5 text-center">
              <label className="block text-[10px] font-bold text-[#5C6673]">من آية</label>
              <select
                value={fromAyah}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  revokeVideo();
                  setFromAyah(v);
                  if (v > toAyah) setToAyah(v);
                }}
                className="w-full cursor-pointer bg-transparent text-center text-[11.5px] font-black text-[#0E2B50] outline-none"
              >
                {Array.from({ length: surah.numberOfAyahs }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. إلى آية */}
            <div className="rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] px-1.5 py-1.5 text-center">
              <label className="block text-[10px] font-bold text-[#5C6673]">إلى آية</label>
              <select
                value={toAyah}
                onChange={(e) => {
                  revokeVideo();
                  setToAyah(Math.max(fromAyah, Number(e.target.value)));
                }}
                className="w-full cursor-pointer bg-transparent text-center text-[11.5px] font-black text-[#0E2B50] outline-none"
              >
                {Array.from({ length: surah.numberOfAyahs }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search hits dropdown */}
          {showHitsDropdown && (hits.length > 0 || searchError) && (
            <div className="absolute inset-x-3 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-[#D4CAB4] bg-white p-2 shadow-xl">
              <div className="mb-1 flex items-center justify-between px-1.5">
                <span className="text-[11px] font-bold text-[#5C6673]">نتائج البحث</span>
                <button
                  type="button"
                  onClick={() => setShowHitsDropdown(false)}
                  className="cursor-pointer rounded-full p-1 text-[#5C6673] hover:bg-black/5"
                  aria-label="إغلاق النتائج"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {searchError && (
                <p className="px-2 py-2 text-center text-xs font-bold text-amber-800">
                  {searchError}
                </p>
              )}
              <div className="space-y-1.5">
                {hits.map((h, i) => (
                  <button
                    key={`${h.surahNumber}-${h.ayahNumber}-${i}`}
                    type="button"
                    onClick={() => handlePickHit(h)}
                    className="w-full cursor-pointer rounded-xl border border-[#E5DEC9] bg-[#FBF9F4] p-2.5 text-right transition-colors hover:border-[#059669]"
                  >
                    <span className="block text-[11px] font-black text-[#059669]">
                      سورة {h.surahName} — الآية {toArabicDigitsStr(h.ayahNumber)}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm font-bold leading-7 text-[#0E2B50]">
                      {h.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* LIVE 9:16 DESIGN CARD PREVIEW (Mockup #2 with Tarjuman identity only) */}
        <section className="flex flex-col items-center gap-2">
          <div className="relative aspect-[9/16] w-full max-w-[275px] overflow-hidden rounded-[22px] border border-[#C59B27]/60 bg-[#0D0C0A] shadow-[0_14px_34px_rgba(14,43,80,0.22)]">
            {loadingRenderAssets && !generatedVideo && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/55 text-xs font-bold text-white">
                <Loader2 className="h-6 w-6 animate-spin text-[#E0C17A]" />
                <span>جارٍ تجهيز بطاقة الآية...</span>
              </div>
            )}
            {generatedVideo ? (
              <video
                src={generatedVideo.url}
                controls
                playsInline
                className="h-full w-full bg-black object-contain"
              />
            ) : (
              <canvas
                ref={previewCanvasRef}
                width={VIDEO_WIDTH}
                height={VIDEO_HEIGHT}
                className="block h-full w-full object-contain"
              />
            )}
          </div>

          {!generatedVideo && !isRecording && phrases.length > 1 && (
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPreviewPhraseIdx((p) => (p - 1 + phrases.length) % phrases.length)}
                className="cursor-pointer rounded-lg border border-[#DDD5C4] bg-white p-1 text-[#0E2B50]"
                aria-label="المقطع السابق"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="font-bold text-[#4B5563]">
                مقطع {toArabicDigitsStr(previewPhraseIdx + 1)} من {toArabicDigitsStr(phrases.length)}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhraseIdx((p) => (p + 1) % phrases.length)}
                className="cursor-pointer rounded-lg border border-[#DDD5C4] bg-white p-1 text-[#0E2B50]"
                aria-label="المقطع التالي"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Recording Progress Bar (real progress + adaptive profile + instant cancel) */}
          {isRecording && (
            <div className="w-full rounded-2xl border border-[#D7CEBA] bg-white p-3 shadow-sm">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#0E2B50]">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-4 w-4 animate-spin text-[#059669]" />
                  <span>{recordingStageLabel || 'جارٍ التوليد...'}</span>
                </span>
                <span dir="ltr" className="font-mono tabular-nums text-[#059669]">
                  {progressPct}% · {formatVideoClockMmSs(elapsedSec)} / {formatVideoClockMmSs(durationSec)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECE6D7]">
                <div
                  className="h-full bg-[#059669] transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10.5px] font-semibold text-[#5C6673]">
                {activeVideoProfile.labelAr}
              </p>
              <button
                type="button"
                onClick={handleCancelRecording}
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700"
              >
                <Ban className="h-4 w-4" />
                <span>إلغاء التوليد فوراً</span>
              </button>
            </div>
          )}

          {/* Generated Video Summary & Share Controls */}
          {generatedVideo && !isRecording && (
            <div className="w-full rounded-2xl border border-emerald-500/35 bg-emerald-50 p-3 text-xs shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-emerald-900">
                <span>
                  جاهز ({generatedVideo.result.extension.toUpperCase()} · {generatedVideo.result.width}×{generatedVideo.result.height})
                </span>
                <span dir="ltr" className="font-mono">
                  {formatVideoClockMmSs(generatedVideo.result.verifiedDurationSec || generatedVideo.result.durationSec)} ·{' '}
                  {formatFileSize(generatedVideo.result.blob.size)}
                </span>
              </div>
              {syncNotice && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-800/80">
                  التزامن: {syncNotice.descriptionAr}
                </p>
              )}
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void handleShareGeneratedVideo()}
                  className="flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#059669] py-2.5 text-xs font-extrabold text-white"
                >
                  <Share2 className="h-3.5 w-3.5" /> مشاركة
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadGeneratedVideo()}
                  className="flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#C59B27] py-2.5 text-xs font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> تنزيل
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateVideo()}
                  className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C5C0B4] bg-white py-2.5 text-xs font-extrabold text-[#0E2B50]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> إعادة
                </button>
              </div>
            </div>
          )}

          {generationError && (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-800">
              <span>{generationError}</span>
              <button
                type="button"
                onClick={() => void handleGenerateVideo()}
                className="shrink-0 cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-white"
              >
                إعادة
              </button>
            </div>
          )}
        </section>

        {/* ROW: لغة ترجمة الآية + السمات button (Matches Mockup #1!) */}
        <section className="space-y-2">
          <div className="flex items-stretch gap-2">
            {/* Translation Language Selector Trigger */}
            <button
              type="button"
              onClick={() => {
                setIsLangPanelOpen((prev) => !prev);
                setIsThemesOpen(false);
                setShowHitsDropdown(false);
              }}
              className="flex flex-1 cursor-pointer items-center justify-between rounded-2xl border border-[#D7CEBA] bg-white px-3.5 py-2.5 text-right shadow-xs"
            >
              <div className="min-w-0">
                <span className="block text-[11px] font-bold text-[#0E2B50]">
                  لغة ترجمة الآية
                </span>
                <span className="block truncate text-xs font-semibold text-[#5C6673]">
                  {selectedLangLabel}
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#4B5563] transition-transform ${
                  isLangPanelOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* السمات Icon Button (4 colored dots like mockup #1) */}
            <button
              type="button"
              onClick={() => {
                setIsThemesOpen((prev) => !prev);
                setIsLangPanelOpen(false);
                setShowHitsDropdown(false);
              }}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 py-2 shadow-xs transition-all ${
                isThemesOpen
                  ? 'border-[#C59B27] bg-[#0B335E] text-white'
                  : 'border-[#C59B27] bg-[#0B335E] text-white'
              }`}
            >
              <span className="text-xs font-black">السمات</span>
              <span className="grid grid-cols-2 gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#EC4899]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]" />
              </span>
            </button>
          </div>

          {/* Attribution bar when an enabled translation is selected (QuranEnc.com terms #2 & #3) */}
          {selectedLang !== 'none' && activeLangEntry?.enabled && isSelectedLangInstalled && !isLangPanelOpen && (
            <p className="rounded-xl border border-[#DDD5C4] bg-white/80 px-3 py-1.5 text-[10.5px] font-semibold leading-5 text-[#4B5563]">
              المصدر: <a href={activeLangEntry.browseUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0B335E] underline">QuranEnc.com</a> · {activeLangEntry.editionTitle} · <span dir="ltr" className="font-mono font-bold">v{activeLangEntry.version}</span>
            </p>
          )}

          {/* Inline prompt if selected enabled language is NOT yet downloaded */}
          {selectedLang !== 'none' && activeLangEntry?.enabled && !isSelectedLangInstalled && !isLangPanelOpen && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="font-extrabold text-amber-950">
                  ترجمة {activeLangEntry.nameAr} غير منزّلة بعد
                </p>
                <p className="text-[11px] font-semibold text-amber-900/80">
                  الحجم قبل التنزيل: {formatPackSizeMb(activeLangEntry.estimatedBytes)} · تُحفظ للعمل دون إنترنت
                </p>
              </div>
              {downloadingLang === activeLangEntry.code ? (
                <span className="flex items-center gap-1.5 font-mono text-xs font-black text-[#059669]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> {downloadPct}%
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleDownloadPack(activeLangEntry.code)}
                  className="flex cursor-pointer items-center gap-1 rounded-xl bg-[#059669] px-3 py-1.5 text-[11px] font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> تنزيل الآن
                </button>
              )}
            </div>
          )}

          {/* Translation Language Panel (All 10 QuranEnc.com standalone packs with exact version, size, download & delete) */}
          {isLangPanelOpen && (
            <div className="space-y-2 rounded-2xl border border-[#D7CEBA] bg-white p-3 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#0E2B50]">
                  ترجمات معاني القرآن (QuranEnc.com)
                </span>
                <button
                  type="button"
                  onClick={() => setIsLangPanelOpen(false)}
                  className="cursor-pointer rounded-full p-1 text-[#5C6673] hover:bg-black/5"
                  aria-label="إغلاق قائمة اللغات"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="rounded-xl bg-[#F7F4EC] px-2.5 py-1.5 text-[10.5px] font-semibold leading-5 text-[#4B5563]">
                المصدر: <a href="https://quranenc.com/en/home" target="_blank" rel="noopener noreferrer" className="font-bold text-[#0B335E] underline">QuranEnc.com</a> — تُعرض كل ترجمة بنصّها الأصلي دون تعديل أو حذف مع ذكر الناشر ورقم الإصدار، وتُنزّل على جهازك عند الطلب فقط.
              </p>

              {downloadError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-bold text-rose-800">
                  {downloadError}
                </p>
              )}

              {/* Option: No Translation */}
              <button
                type="button"
                onClick={() => handleSelectLanguage('none')}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                  selectedLang === 'none'
                    ? 'border-[#059669] bg-emerald-50 text-emerald-900'
                    : 'border-[#E5DEC9] bg-[#FBF9F4] text-[#0E2B50]'
                }`}
              >
                <span>بدون ترجمة</span>
                {selectedLang === 'none' && <Check className="h-4 w-4 text-[#059669]" />}
              </button>

              <div className="max-h-64 space-y-1.5 overflow-y-auto pl-0.5">
                {VERIFIED_TRANSLATION_CATALOG.map((entry) => {
                  const meta = installedPacks[entry.code];
                  const isDownloading = downloadingLang === entry.code;
                  const isSelected = selectedLang === entry.code;

                  if (!entry.enabled) {
                    return (
                      <div
                        key={entry.code}
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 opacity-85"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setDisabledNoticeLang((prev) => (prev === entry.code ? null : entry.code))
                          }
                          className="flex w-full cursor-pointer items-center justify-between text-right"
                        >
                          <div>
                            <span className="text-xs font-extrabold text-stone-600">
                              {entry.nameAr} ({entry.nativeName})
                            </span>
                            <span className="mr-2 rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                              معطّلة
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-stone-500">السبب</span>
                        </button>
                        {disabledNoticeLang === entry.code && entry.disabledReasonAr && (
                          <p className="mt-1.5 border-t border-stone-200 pt-1.5 text-[11px] font-semibold leading-5 text-stone-700">
                            {entry.disabledReasonAr}
                          </p>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={entry.code}
                      className={`rounded-xl border px-3 py-2 ${
                        isSelected
                          ? 'border-[#059669] bg-emerald-50/70'
                          : 'border-[#E5DEC9] bg-[#FBF9F4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectLanguage(entry.code)}
                          className="min-w-0 flex-1 cursor-pointer text-right"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-black text-[#0E2B50]">
                              {entry.nameAr}
                            </span>
                            <span className="text-[11px] font-semibold text-[#5C6673]">
                              {entry.nativeName}
                            </span>
                            <span dir="ltr" className="rounded bg-[#0B335E]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#0B335E]">
                              v{entry.version}
                            </span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-[#059669]" />}
                          </div>
                          <span className="mt-0.5 block truncate text-[10px] font-semibold text-[#5C6673]">
                            {entry.editionTitle}
                          </span>
                          <span className="mt-0.5 block text-[10.5px] font-semibold text-[#6B7280]">
                            {meta
                              ? `منزّلة دون إنترنت · v${meta.version || entry.version} · ${formatPackSizeMb(meta.sizeBytes)}`
                              : `الحجم قبل التنزيل: ${formatPackSizeMb(entry.estimatedBytes)} · ${entry.lastUpdate}`}
                          </span>
                        </button>

                        {isDownloading ? (
                          <span className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 font-mono text-[11px] font-black text-emerald-800">
                            <Loader2 className="h-3 w-3 animate-spin" /> {downloadPct}%
                          </span>
                        ) : meta ? (
                          <button
                            type="button"
                            onClick={() => void handleDeletePack(entry.code)}
                            aria-label={`حذف ترجمة ${entry.nameAr}`}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" /> حذف
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleDownloadPack(entry.code)}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#059669] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
                          >
                            <Download className="h-3 w-3" /> تنزيل
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 21-COLOR THEME BAR (Strictly 7+7+7 grid) + «خلفية من اختيار ملف» below */}
          {isThemesOpen && (
            <div className="space-y-3 rounded-2xl border border-[#D7CEBA] bg-white p-3 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#0E2B50]">
                  سمات البطاقة ({toArabicDigitsStr(STUDIO_21_COLORS.length)} لوناً)
                </span>
                <span className="text-[11px] font-bold text-[#059669]">
                  {customBgUrl ? 'صورة مخصصة' : activeColor.labelAr}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {STUDIO_21_COLORS.map((swatch) => {
                  const selected = !customBgUrl && swatch.id === selectedColorId;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => handlePickColor(swatch.id)}
                      title={swatch.labelAr}
                      aria-label={swatch.labelAr}
                      className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 transition-transform ${
                        selected
                          ? 'scale-105 border-[#C59B27] ring-2 ring-[#C59B27]/40'
                          : 'border-black/10 hover:scale-105'
                      }`}
                      style={{
                        background: `linear-gradient(160deg, ${swatch.cardTop} 0%, ${swatch.swatchHex} 55%, ${swatch.cardBottom} 100%)`
                      }}
                    >
                      {selected && <Check className="h-4 w-4 stroke-[3] text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="studio-bg-file-input"
                  className="relative flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-[#0B335E]/50 bg-[#F7F4EC] px-3 py-2.5 text-xs font-extrabold text-[#0B335E] transition-colors hover:bg-[#EFE9DC] active:bg-[#E7DFCE]"
                >
                  <input
                    id="studio-bg-file-input"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                    aria-label="اختيار صورة خلفية من المعرض أو الملفات"
                    onChange={(e) => {
                      const picked = e.target.files?.[0] || null;
                      handleBgFileSelect(picked);
                      e.currentTarget.value = '';
                    }}
                  />
                  {customBgLoading ? (
                    <Loader2 className="pointer-events-none h-4 w-4 shrink-0 animate-spin text-[#059669]" />
                  ) : customBgUrl ? (
                    <img
                      src={customBgUrl}
                      alt=""
                      className="pointer-events-none h-5 w-5 shrink-0 rounded object-cover ring-1 ring-[#C59B27]"
                    />
                  ) : (
                    <ImageIcon className="pointer-events-none h-4 w-4 shrink-0" />
                  )}
                  <span className="pointer-events-none truncate">
                    {customBgLoading
                      ? 'جارٍ تحميل الصورة...'
                      : customBgName
                      ? `خلفية: ${customBgName}`
                      : 'خلفية من اختيار ملف'}
                  </span>
                </label>
                {customBgUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      clearCustomBackground();
                      if (generatedVideo) revokeVideo();
                      onToast?.('تمت إزالة خلفية الصورة والعودة للون السمة');
                    }}
                    className="shrink-0 cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    إزالة
                  </button>
                )}
              </div>
              {customBgUrl && (
                <p className="text-[10.5px] font-semibold text-[#059669]">
                  تم تطبيق الصورة خلفية لبطاقة التصميم مع طبقة تعتيم خفيفة لوضوح الآية.
                </p>
              )}
            </div>
          )}
        </section>

        {/* اختيار القارئ dropdown */}
        <section className="rounded-2xl border border-[#D7CEBA] bg-white px-3.5 py-2.5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="studio-reciter-select" className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E2B50]">
              <Mic className="h-3.5 w-3.5 text-[#059669]" />
              <span>اختيار القارئ</span>
            </label>
          </div>
          <select
            id="studio-reciter-select"
            value={reciterId}
            onChange={(e) => {
              const id = e.target.value;
              setReciterId(id);
              const found = RECITERS_LIST.find((r) => r.id === id);
              if (found) saveSelectedReciter(found);
              if (generatedVideo) revokeVideo();
            }}
            className="mt-1 w-full cursor-pointer bg-transparent text-xs font-bold text-[#374151] outline-none"
          >
            {RECITERS_LIST.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </section>

        {/* جودة التصدير (Video & Image resolution selector persisted in localStorage) */}
        <section
          aria-label="جودة التصدير"
          className="space-y-2.5 rounded-2xl border border-[#D7CEBA] bg-white p-3 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-black text-[#0E2B50]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669]" />
              <span>جودة التصدير</span>
            </h3>
            <span className="text-[10.5px] font-bold text-[#5C6673]">
              الافتراضي لجهازك: {deviceIsLowEnd ? '720×1280' : '1080×1920'}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#374151]">
              <span>جودة الفيديو المصدر</span>
              <span className="text-[10px] font-semibold text-[#6B7280]">
                الحجم تقديري للمقطع الحالي (~{toArabicDigitsStr(Math.round(estVideoDurationSec))} ث)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['720p', '1080p'] as VideoQualityPresetId[]).map((presetId) => {
                const preset = VIDEO_QUALITY_PRESETS[presetId];
                const selected = videoQuality === presetId;
                const estBytes = presetId === '720p' ? estVideo720Bytes : estVideo1080Bytes;
                return (
                  <button
                    key={presetId}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setVideoQuality(presetId);
                      saveVideoQuality(presetId);
                      if (generatedVideo) revokeVideo();
                    }}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-right transition-colors ${
                      selected
                        ? 'border-[#059669] bg-emerald-50 text-emerald-950 ring-1 ring-[#059669]/30'
                        : 'border-[#DDD5C4] bg-[#FBF9F4] text-[#0E2B50] hover:bg-[#F3EDE0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span dir="ltr" className="font-mono text-xs font-black">
                        {preset.shortLabelAr}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#059669]" />}
                    </div>
                    <span className="mt-0.5 block text-[10px] font-bold text-[#4B5563]">
                      {preset.descAr} · {preset.fps}fps
                    </span>
                    <span dir="ltr" className="mt-0.5 block font-mono text-[10px] font-bold text-[#059669]">
                      ~{formatFileSize(estBytes)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#ECE6D7] pt-2">
            <span className="block text-[11px] font-bold text-[#374151]">
              جودة الصورة المصدرة (PNG)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['1080p', '2160p'] as ImageQualityPresetId[]).map((presetId) => {
                const preset = IMAGE_QUALITY_PRESETS[presetId];
                const selected = imageQuality === presetId;
                const estBytes = presetId === '1080p' ? estImage1080Bytes : estImage2160Bytes;
                return (
                  <button
                    key={presetId}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setImageQuality(presetId);
                      saveImageQuality(presetId);
                    }}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-right transition-colors ${
                      selected
                        ? 'border-[#0B335E] bg-[#0B335E]/5 text-[#0B335E] ring-1 ring-[#0B335E]/25'
                        : 'border-[#DDD5C4] bg-[#FBF9F4] text-[#0E2B50] hover:bg-[#F3EDE0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span dir="ltr" className="font-mono text-xs font-black">
                        {preset.shortLabelAr}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#0B335E]" />}
                    </div>
                    <span className="mt-0.5 block text-[10px] font-bold text-[#4B5563]">
                      {preset.descAr}
                    </span>
                    <span dir="ltr" className="mt-0.5 block font-mono text-[10px] font-bold text-[#0B335E]">
                      ~{formatFileSize(estBytes)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* EXACTLY 4 ACTION BUTTONS (No duplicate video button!) */}
        <section className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            disabled={isRecording || !rangeAyahs.length}
            onClick={() => void handleGenerateVideo()}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#059669] px-3 py-3 text-sm font-black text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {isRecording ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Video className="h-4 w-4 shrink-0" />
            )}
            <span>توليد الفيديو المسموع</span>
          </button>

          <button
            type="button"
            disabled={isExportingImage || !rangeAyahs.length}
            onClick={() => void handleShareImageCard()}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-[#059669] bg-white px-3 py-3 text-sm font-black text-[#059669] shadow-xs transition-colors hover:bg-emerald-50 disabled:opacity-50"
          >
            {isExportingImage ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImageIcon className="h-4 w-4 shrink-0" />
            )}
            <span>مشاركة بطاقة صورة</span>
          </button>

          <button
            type="button"
            disabled={!rangeAyahs.length}
            onClick={() => void handleCopyText()}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#CFC7B5] bg-white px-3 py-3 text-sm font-black text-[#0E2B50] shadow-xs transition-colors hover:bg-[#FAF7F0] disabled:opacity-50"
          >
            <Copy className="h-4 w-4 shrink-0" />
            <span>نسخ نص الآية</span>
          </button>

          <button
            type="button"
            disabled={!rangeAyahs.length}
            onClick={() => void handleShareText()}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#CFC7B5] bg-white px-3 py-3 text-sm font-black text-[#0E2B50] shadow-xs transition-colors hover:bg-[#FAF7F0] disabled:opacity-50"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>مشاركة نصية</span>
          </button>
        </section>

        <p className="pt-1 text-center text-[11px] font-semibold text-[#6B7280]">
          {APP_STAMP}
        </p>
      </main>
    </div>
  );
};
