import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  Share2,
  Play,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Video,
  Check,
  Ban,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { AppColorThemeId } from '../data/appThemes';
import { RECITERS_LIST } from '../data/recitersData';
import { Reciter } from '../types';
import { OFFICIAL_APP_LOGO_URL } from '../utils/i18n';
import {
  loadSavedReciter,
  loadSavedAyahCardThemeId,
  saveAyahCardThemeId
} from '../utils/userPreferences';
import { getHafsAyahExactPageNumber } from '../utils/quranWsHafsLoader';
import {
  AyahSyncMethod,
  buildTimedPhrases,
  detectVideoPerformanceProfile,
  drawAyahVideoFrame,
  fetchAyahEnglishTranslation,
  formatVideoClockMmSs,
  GeneratedAyahVideoResult,
  getApprovedVideoThemeOptions,
  loadOfficialLogoImage,
  prepareAyahAudioClip,
  recordAyahVideo,
  ResolvedVideoFontInfo,
  resolveAyahVideoFont,
  resolveShareCardThemePalette,
  segmentArabicAyahIntoPhrases,
  toArabicDigitsStr,
  VIDEO_HEIGHT,
  VIDEO_WIDTH
} from '../utils/ayahVideoGenerator';
import {
  isBasmalahStandaloneText,
  resolveShamarliCropRun,
  resolveShamarliGlyphRun,
  ShamarliRenderData,
  startsWithBasmalahText,
  stripLeadingBasmalahWords
} from '../utils/shamarliAssets';

const BASMALAH_ENGLISH_TRANSLATION =
  'In the name of Allāh, the Entirely Merciful, the Especially Merciful.';

function normalizeArabicForBasmalahCheck(text: string): string {
  return text
    .replace(/\uFEFF/g, '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitEnglishForPhrases(translation: string, phraseTexts: string[]): string[] {
  const words = translation.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return phraseTexts.map(() => '');
  const weights = phraseTexts.map((t) => Math.max(1, t.replace(/[^\u0621-\u064A]/g, '').length));
  const total = weights.reduce((s, w) => s + w, 0);
  let cursor = 0;
  return weights.map((w, i) => {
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

function alignEnglishWithArabicChunks(
  parts: Array<{ text: string }>,
  rawEnglish: string,
  surahNum: number,
  ayahNum: number
): string[] {
  if (!parts.length) return [];
  const trimmedEn = rawEnglish.trim();
  const BASMALAH_NORM = 'بسم الله الرحمن الرحيم';
  const enAlreadyHasBasmalah = /^in the name of all[aā]h/i.test(trimmedEn);

  if (surahNum !== 1 && surahNum !== 9 && ayahNum === 1 && !enAlreadyHasBasmalah) {
    const normFirst = normalizeArabicForBasmalahCheck(parts[0].text);
    if (normFirst === BASMALAH_NORM) {
      const restTexts = parts.slice(1).map((p) => p.text);
      const restEnglish = restTexts.length ? splitEnglishForPhrases(trimmedEn, restTexts) : [];
      return [BASMALAH_ENGLISH_TRANSLATION, ...restEnglish];
    }
    if (normFirst.startsWith(`${BASMALAH_NORM} `)) {
      const firstNonBasmalah = parts[0].text
        .replace(/^\uFEFF?\s*\S+\s+\S+\s+\S+\s+\S+\s*/, '')
        .trim();
      const alignedTexts = [firstNonBasmalah, ...parts.slice(1).map((p) => p.text)];
      const enChunks = splitEnglishForPhrases(trimmedEn, alignedTexts);
      enChunks[0] = enChunks[0]
        ? `${BASMALAH_ENGLISH_TRANSLATION} ${enChunks[0]}`
        : BASMALAH_ENGLISH_TRANSLATION;
      return enChunks;
    }
  }

  return splitEnglishForPhrases(
    trimmedEn,
    parts.map((p) => p.text)
  );
}

function buildConsistentAyahPhrases(
  rangeAyahs: Array<{ ayahNumber: number; text: string }>,
  firstAyahNum: number,
  surahNum: number,
  baseTranslation: string,
  rangeTranslationsMap: Record<number, string>
): Array<any> {
  return rangeAyahs.flatMap((a) => {
    let rawText = a.text;
    const isOpeningAyahOfSurah = a.ayahNumber === 1 && surahNum !== 1 && surahNum !== 9;

    // Strip leading Basmalah from Ayah 1 body if present in the data source so it is NEVER duplicated
    if (isOpeningAyahOfSurah && startsWithBasmalahText(rawText)) {
      rawText = stripLeadingBasmalahWords(rawText);
    }

    const parts = segmentArabicAyahIntoPhrases(rawText);

    // If starting at opening ayah of a surah (except 1 and 9), prepend exactly one dedicated Basmalah chunk
    let finalParts = parts;
    if (isOpeningAyahOfSurah) {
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

    const rawEn =
      a.ayahNumber === firstAyahNum ? baseTranslation : rangeTranslationsMap[a.ayahNumber] || '';
    const englishParts = alignEnglishWithArabicChunks(finalParts, rawEn, surahNum, a.ayahNumber);
    return finalParts.map((p, i) => ({
      ...p,
      ayahNumber: a.ayahNumber,
      englishText: englishParts[i] || ''
    }));
  });
}

export interface SharedAyahItem {
  numberInSurah: number;
  text: string;
}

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
  selectedReciter?: Reciter;
  riwayahLabel?: string;
  onTextShare?: () => void;
  onToast?: (message: string) => void; customBackgroundUrl?: string | null; initialThemeId?: string; studioTitle?: string;
}

interface GeneratedVideoState {
  url: string;
  result: GeneratedAyahVideoResult;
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

function formatFileSizeKbMb(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const AyahImageCardModal: React.FC<AyahImageCardModalProps> = ({
  isOpen,
  onClose,
  ayahText,
  surahNumber,
  surahName,
  ayahNumber,
  pageNumber,
  endAyahNumber: initialEndAyahNumber,
  availableAyahs,
  ayahsList,
  initialReciterFolder,
  selectedReciter,
  riwayahLabel, customBackgroundUrl, initialThemeId, studioTitle,
  onTextShare,
  onToast
}) => {
  const themeCatalog = useMemo(() => getApprovedVideoThemeOptions(), [isOpen]);
  const perfProfile = useMemo(() => detectVideoPerformanceProfile(), []);
  const [endAyah, setEndAyah] = useState<number>(ayahNumber);
  const [surahAyahs, setSurahAyahs] = useState<Array<{ ayahNumber: number; text: string }>>([]);
  const [totalAyahs, setTotalAyahs] = useState<number>(0);
  const [rangeTranslations, setRangeTranslations] = useState<Record<number, string>>({});
  const [selectedThemeId, setSelectedThemeId] = useState<AppColorThemeId>(
    () => (initialThemeId as AppColorThemeId) || loadSavedAyahCardThemeId() || themeCatalog.activeThemeId
  );

  // Sync default theme to user's currently active app theme only if no card theme was explicitly saved
  useEffect(() => {
    if (isOpen) {
      const savedCardTheme = loadSavedAyahCardThemeId();
      if (!savedCardTheme && !initialThemeId) {
        setSelectedThemeId(themeCatalog.activeThemeId);
      }
    }
  }, [isOpen, themeCatalog.activeThemeId]);

  // نطاق الآيات المتتالية: إعادة الضبط عند الفتح وجلب آيات السورة
  useEffect(() => {
    if (!isOpen) return;
    setEndAyah(Math.max(ayahNumber, initialEndAyahNumber || ayahNumber));
    const local = (availableAyahs?.length ? availableAyahs : ayahsList) || [];
    if (local.length) {
      setSurahAyahs(local.map((a) => ({ ayahNumber: a.numberInSurah, text: a.text })));
      setTotalAyahs(Math.max(...local.map((a) => a.numberInSurah)));
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`, {
      signal: controller.signal
    })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        const arr = j?.data?.ayahs;
        if (Array.isArray(arr) && arr.length) {
          setSurahAyahs(arr.map((a: any) => ({ ayahNumber: a.numberInSurah, text: a.text })));
          setTotalAyahs(j.data.numberOfAyahs || arr.length);
        }
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, surahNumber, ayahNumber, initialEndAyahNumber]);

  // جلب ترجمة كل آية إضافية في النطاق
  useEffect(() => {
    if (!isOpen || endAyah <= ayahNumber) return;
    let cancelled = false;
    const missing: number[] = [];
    for (let n = ayahNumber + 1; n <= endAyah; n++) if (!rangeTranslations[n]) missing.push(n);
    if (!missing.length) return;
    Promise.all(
      missing.map(async (n) => [n, await fetchAyahEnglishTranslation(surahNumber, n).catch(() => '')] as const)
    ).then((entries) => {
      if (cancelled) return;
      setRangeTranslations((prev) => {
        const next = { ...prev };
        entries.forEach(([n, t]) => { if (t) next[n] = t; });
        return next;
      });
    });
    return () => { cancelled = true; };
  }, [isOpen, surahNumber, ayahNumber, endAyah]);

  const activeThemeOption = useMemo(
    () =>
      themeCatalog.options.find((opt) => opt.id === selectedThemeId) ||
      themeCatalog.options.find((opt) => opt.id === 'gold') ||
      themeCatalog.options[0],
    [themeCatalog.options, selectedThemeId]
  );

  const effectiveReciter: Reciter = useMemo(() => {
    if (selectedReciter) return selectedReciter;
    if (initialReciterFolder) {
      const matched = RECITERS_LIST.find((r) => r.everyAyahFolder === initialReciterFolder);
      if (matched) return matched;
    }
    return loadSavedReciter();
  }, [selectedReciter, initialReciterFolder]);

  const [exactPageNumber, setExactPageNumber] = useState<number>(pageNumber);
  const [fontInfo, setFontInfo] = useState<ResolvedVideoFontInfo | null>(null);
  const [shamarliRenderData, setShamarliRenderData] = useState<ShamarliRenderData | null>(null);
  const [shamarliResolvedKey, setShamarliResolvedKey] = useState<string>('');
  const [englishTranslation, setEnglishTranslation] = useState<string>('');
  const [isLoadingBase, setIsLoadingBase] = useState<boolean>(false);
  const [isLoadingRange, setIsLoadingRange] = useState<boolean>(false);
  const isLoadingAssets = isLoadingBase || isLoadingRange;
  const [assetError, setAssetError] = useState<string | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null); const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null); useEffect(() => { if (!customBackgroundUrl) { setCustomBgImg(null); return; } const img = new Image(); img.onload = () => setCustomBgImg(img); img.onerror = () => setCustomBgImg(null); img.src = customBackgroundUrl; }, [customBackgroundUrl]);
  const [previewPhraseIdx, setPreviewPhraseIdx] = useState<number>(0);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingStageLabel, setRecordingStageLabel] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedVideoState | null>(null);
  const [syncNotice, setSyncNotice] = useState<{
    method: AyahSyncMethod;
    descriptionAr: string;
  } | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const generatedVideoUrlRef = useRef<string | null>(null);

  const rangeAyahs = useMemo(() => {
    const inRange = surahAyahs.filter((a) => a.ayahNumber >= ayahNumber && a.ayahNumber <= endAyah);
    return inRange.length ? inRange : [{ ayahNumber, text: ayahText }];
  }, [surahAyahs, ayahNumber, endAyah, ayahText]);
  const phrases = useMemo(
    () =>
      buildConsistentAyahPhrases(
        rangeAyahs,
        ayahNumber,
        surahNumber,
        englishTranslation,
        rangeTranslations
      ),
    [rangeAyahs, ayahNumber, surahNumber, englishTranslation, rangeTranslations]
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

  const revokeGeneratedVideo = useCallback(() => {
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedVideo(null);
  }, []);

  const rangeAyahsRef = useRef(rangeAyahs);
  const phrasesRef = useRef(phrases);
  const shamarliResolvedKeyRef = useRef(shamarliResolvedKey);
  const shamarliRenderDataRef = useRef(shamarliRenderData);
  const fontInfoRef = useRef(fontInfo);
  rangeAyahsRef.current = rangeAyahs;
  phrasesRef.current = phrases;
  shamarliResolvedKeyRef.current = shamarliResolvedKey;
  shamarliRenderDataRef.current = shamarliRenderData;
  fontInfoRef.current = fontInfo;

  const rangePhrasesKey = useMemo(
    () =>
      `${surahNumber}:${ayahNumber}-${endAyah}:${rangeAyahs.map((a) => `${a.ayahNumber}:${a.text.length}`).join(',')}`,
    [surahNumber, ayahNumber, endAyah, rangeAyahs]
  );

  const ensureUiFontsLoaded = useCallback(async () => {
    if (typeof document !== 'undefined' && document.fonts) {
      try {
        await Promise.allSettled([
          document.fonts.load('800 38px "Cairo"'),
          document.fonts.load('700 32px "Cairo"'),
          document.fonts.load('600 26px "Cairo"'),
          document.fonts.load('500 34px "Noto Sans"'),
          document.fonts.ready
        ]);
      } catch {
        // ignore
      }
    }
  }, []);

  const resolveShamarliAndFontForRange = useCallback(
    async (
      targetPage: number,
      targetEndAyah: number,
      targetPhrases: Array<{ text: string; ayahNumber?: number }>,
      fullArabicText: string
    ): Promise<{ fontInfo: ResolvedVideoFontInfo; renderData: ShamarliRenderData }> => {
      await ensureUiFontsLoaded();

      // 1) Try Elgharib Shamarli page fonts & word-glyph map (Surahs 1–3, pages 1–76)
      const isExpectedGlyphRange = surahNumber >= 1 && surahNumber <= 3;
      const glyphData = await resolveShamarliGlyphRun(
        surahNumber,
        ayahNumber,
        targetEndAyah,
        targetPhrases
      );
      if (glyphData) {
        const pagesLabel =
          glyphData.pages.length === 1
            ? `صفحة ${toArabicDigitsStr(glyphData.pages[0])}`
            : `صفحات ${glyphData.pages.map((pg) => toArabicDigitsStr(pg)).join('، ')}`;
        return {
          renderData: glyphData,
          fontInfo: {
            fontFamily: `"${glyphData.tokens[0]?.fontFamily || 'ElgharibShamarli_A001'}", serif`,
            targetFontName: 'خط الشمرلي (أحمد الغريب)',
            displayFontName: 'خط الشمرلي — أحمد الغريب',
            pageNumber: targetPage,
            isShamarliPageRange: true,
            usedFallback: false,
            reasonAr: `محارف كلمات أصلية مطابقة للمصحف (${pagesLabel})`,
            fallbackNoticeAr: null
          }
        };
      }

      if (isExpectedGlyphRange) {
        console.warn(
          `[Shamarli] Glyph map/font unavailable for ${surahNumber}:${ayahNumber}-${targetEndAyah}; falling back to Mushaf crop.`
        );
      }

      // 2) Crop authentic 522-page Shamarli Mushaf lines (Surahs 4–114 or glyph fallback)
      const cropData = await resolveShamarliCropRun(
        surahNumber,
        ayahNumber,
        targetEndAyah,
        targetPhrases
      );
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
            displayFontName: 'مصحف الشمرلي الأصلي (مقتصّ)',
            pageNumber: targetPage,
            isShamarliPageRange: true,
            usedFallback: isExpectedGlyphRange,
            reasonAr: `اقتصاص مباشر من ${pagesLabel}`,
            fallbackNoticeAr: null
          }
        };
      }

      // 3) Network-failure-only fallback to UthmanicHafs (logged to console, no user banner)
      console.warn(
        `[Shamarli] Both glyphs and Mushaf crop failed for ${surahNumber}:${ayahNumber}-${targetEndAyah}; falling back to UthmanicHafs.`
      );
      const fallbackFont = await resolveAyahVideoFont(targetPage, fullArabicText);
      return {
        renderData: { kind: 'uthmani', reason: fallbackFont.reasonAr },
        fontInfo: {
          ...fallbackFont,
          fallbackNoticeAr: null
        }
      };
    },
    [surahNumber, ayahNumber, ensureUiFontsLoaded]
  );

  // Load exact page number, logo, and English translation when modal opens
  const loadModalAssets = useCallback(async () => {
    setIsLoadingBase(true);
    setAssetError(null);
    setShamarliRenderData(null);
    setShamarliResolvedKey('');
    try {
      const [resolvedPage, loadedLogo, translationText] = await Promise.all([
        getHafsAyahExactPageNumber(surahNumber, ayahNumber).catch(() => pageNumber || 1),
        loadOfficialLogoImage().catch(() => null),
        fetchAyahEnglishTranslation(surahNumber, ayahNumber).catch(() => '')
      ]);
      const finalPage = resolvedPage || pageNumber || 1;
      setExactPageNumber(finalPage);
      setLogoImg(loadedLogo);
      setEnglishTranslation(translationText);
    } catch (err) {
      setAssetError(
        err instanceof Error ? err.message : 'تعذر تجهيز بيانات الآية أو الترجمة حالياً'
      );
    } finally {
      setIsLoadingBase(false);
    }
  }, [surahNumber, ayahNumber, pageNumber]);

  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsRecording(false);
      setIsLoadingBase(false);
      setIsLoadingRange(false);
      setShamarliRenderData(null);
      setShamarliResolvedKey('');
      revokeGeneratedVideo();
      return;
    }

    setPreviewPhraseIdx(0);
    setGenerationError(null);
    setSyncNotice(null);
    setProgressPct(0);
    setElapsedSec(0);
    setDurationSec(0);
    setRangeTranslations({});
    revokeGeneratedVideo();
    void loadModalAssets();

    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [isOpen, surahNumber, ayahNumber, revokeGeneratedVideo, loadModalAssets]);

  // Resolve Shamarli fonts/glyphs (or Mushaf line crops) whenever the selected ayah range changes.
  // Uses refs for phrases/rangeAyahs and separate isLoadingRange so parallel translation updates
  // never cancel an in-flight resolve or leave the loading overlay permanently stuck.
  useEffect(() => {
    if (!isOpen || assetError) {
      setIsLoadingRange(false);
      return;
    }
    if (
      shamarliResolvedKeyRef.current === rangePhrasesKey &&
      shamarliRenderDataRef.current &&
      fontInfoRef.current
    ) {
      setIsLoadingRange(false);
      return;
    }

    let cancelled = false;
    setIsLoadingRange(true);
    const currentRangeAyahs = rangeAyahsRef.current;
    const currentPhrases = phrasesRef.current;
    const fullArabicText = currentRangeAyahs.map((a) => a.text).join(' ');
    const targetPage = exactPageNumber || pageNumber || 1;

    let timeoutId = 0;
    const timeoutPromise = new Promise<{
      fontInfo: ResolvedVideoFontInfo;
      renderData: ShamarliRenderData;
    }>((_, reject) => {
      timeoutId = window.setTimeout(() => reject(new Error('shamarli-range-timeout')), 12000);
    });

    Promise.race([
      resolveShamarliAndFontForRange(targetPage, endAyah, currentPhrases, fullArabicText),
      timeoutPromise
    ])
      .catch(async () => {
        console.warn(
          `[Shamarli] Range resolution timed out for ${surahNumber}:${ayahNumber}-${endAyah}; falling back to UthmanicHafs.`
        );
        const fallbackFont = await resolveAyahVideoFont(targetPage, fullArabicText);
        return {
          renderData: { kind: 'uthmani' as const, reason: 'timeout-fallback' },
          fontInfo: { ...fallbackFont, fallbackNoticeAr: null }
        };
      })
      .then(({ fontInfo: resolvedFont, renderData }) => {
        if (cancelled) return;
        setFontInfo(resolvedFont);
        setShamarliRenderData(renderData);
        setShamarliResolvedKey(rangePhrasesKey);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setIsLoadingRange(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [
    isOpen,
    assetError,
    rangePhrasesKey,
    surahNumber,
    ayahNumber,
    exactPageNumber,
    pageNumber,
    endAyah,
    resolveShamarliAndFontForRange
  ]);

  // Clear generated video when user switches theme so video matches newly chosen theme
  const handleSelectTheme = (themeId: AppColorThemeId) => {
    if (isRecording) return;
    setSelectedThemeId(themeId);
    saveAyahCardThemeId(themeId);
    if (generatedVideo) {
      revokeGeneratedVideo();
    }
  };

  // Repaint live 9:16 preview canvas whenever theme, font, Shamarli data, translation, or preview phrase updates
  useEffect(() => {
    if (!isOpen || generatedVideo || isRecording) return;
    const canvas = previewCanvasRef.current;
    if (!canvas || !fontInfo || !shamarliRenderData || shamarliResolvedKey !== rangePhrasesKey) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewDur = Math.max(1, phrases.length * 3);
    const { timed } = buildTimedPhrases(phrases, previewDur);
    const safeIdx = Math.max(0, Math.min(timed.length - 1, previewPhraseIdx));
    const previewChunk = timed[safeIdx];
    const previewElapsed = previewChunk
      ? previewChunk.startSec + (previewChunk.endSec - previewChunk.startSec) * 0.5
      : 0;

    drawAyahVideoFrame(
      ctx,
      {
        surahNumber,
        surahName,
        ayahNumber,
        endAyahNumber: endAyah,
        pageNumber: exactPageNumber,
        reciterName: effectiveReciter.name,
        englishTranslation: englishTranslation || '',
        phrases: timed,
        fontInfo,
        themeTokens: activeThemeOption.tokens,
        waveformPeaks: previewWaveform,
        durationSec: previewDur,
        backgroundImg: customBgImg,
        customBackgroundImg: customBgImg,
        logoImg,
        shamarliRenderData
      },
      previewElapsed
    );
  }, [
    isOpen,
    generatedVideo,
    isRecording,
    fontInfo,
    shamarliRenderData,
    shamarliResolvedKey,
    rangePhrasesKey,
    phrases,
    previewPhraseIdx,
    surahNumber,
    surahName,
    ayahNumber,
    endAyah,
    exactPageNumber,
    effectiveReciter.name,
    englishTranslation,
    activeThemeOption.tokens,
    previewWaveform,
    customBgImg,
    logoImg
  ]);

  const handleGenerateVideo = async () => {
    if (isRecording || isLoadingAssets) return;
    setGenerationError(null);
    revokeGeneratedVideo();

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsRecording(true);
    setProgressPct(0);
    setElapsedSec(0);
    setDurationSec(0);

    let audioClip: Awaited<ReturnType<typeof prepareAyahAudioClip>> | null = null;
    try {
      setRecordingStageLabel('جاري تحميل الترجمة والخط وتلاوة القارئ...');
      const translation =
        englishTranslation ||
        (await fetchAyahEnglishTranslation(surahNumber, ayahNumber).catch(() => ''));
      if (!englishTranslation && translation) setEnglishTranslation(translation);

      const mergedTranslations: Record<number, string> = { ...rangeTranslations };
      if (endAyah > ayahNumber) {
        const missingNums: number[] = [];
        for (let n = ayahNumber + 1; n <= endAyah; n++) {
          if (!mergedTranslations[n]) missingNums.push(n);
        }
        if (missingNums.length > 0) {
          const fetchedEntries = await Promise.all(
            missingNums.map(
              async (n) =>
                [n, await fetchAyahEnglishTranslation(surahNumber, n).catch(() => '')] as const
            )
          );
          let changed = false;
          for (const [n, t] of fetchedEntries) {
            if (t) {
              mergedTranslations[n] = t;
              changed = true;
            }
          }
          if (changed) setRangeTranslations(mergedTranslations);
        }
      }

      const alignedPhrasesForRecord = buildConsistentAyahPhrases(
        rangeAyahs,
        ayahNumber,
        surahNumber,
        translation,
        mergedTranslations
      );

      const fullRangeArabicText = rangeAyahs.map((a) => a.text).join(' ');
      let resolvedFont = fontInfo;
      let resolvedRenderData = shamarliRenderData;
      if (!resolvedFont || !resolvedRenderData || shamarliResolvedKey !== rangePhrasesKey) {
        const res = await resolveShamarliAndFontForRange(
          exactPageNumber,
          endAyah,
          alignedPhrasesForRecord,
          fullRangeArabicText
        );
        resolvedFont = res.fontInfo;
        resolvedRenderData = res.renderData;
        setFontInfo(resolvedFont);
        setShamarliRenderData(resolvedRenderData);
        setShamarliResolvedKey(rangePhrasesKey);
      }

      const loadedLogo = logoImg || (await loadOfficialLogoImage());
      if (!logoImg && loadedLogo) setLogoImg(loadedLogo);

      audioClip = await prepareAyahAudioClip(effectiveReciter, surahNumber, ayahNumber, endAyah);
      if (controller.signal.aborted) {
        audioClip.dispose();
        return;
      }

      const joinedEnglish = rangeAyahs
        .map((a) => (a.ayahNumber === ayahNumber ? translation : mergedTranslations[a.ayahNumber] || ''))
        .filter(Boolean)
        .join(' ');
      const { timed, syncMethod } = buildTimedPhrases(
        alignedPhrasesForRecord,
        audioClip.durationSec,
        audioClip.wordSegments,
        audioClip.ayahBoundaries
      );

      setDurationSec(audioClip.durationSec);
      setSyncNotice({
        method: syncMethod,
        descriptionAr: audioClip.syncDescriptionAr
      });
      setRecordingStageLabel('جاري تسجيل الفيديو مع صوت التلاوة...');

      const result = await recordAyahVideo({
        payload: {
          surahNumber,
          surahName,
          ayahNumber,
          endAyahNumber: endAyah,
          pageNumber: exactPageNumber,
          reciterName: effectiveReciter.name,
          englishTranslation: joinedEnglish || translation,
          phrases: timed,
          fontInfo: resolvedFont,
          themeTokens: activeThemeOption.tokens,
          waveformPeaks: audioClip.waveformPeaks,
          durationSec: audioClip.durationSec,
          logoImg: loadedLogo,
          backgroundImg: customBgImg,
          customBackgroundImg: customBgImg,
          shamarliRenderData: resolvedRenderData
        },
        audioClip,
        signal: controller.signal,
        targetCanvas: previewCanvasRef.current,
        performanceProfile: perfProfile,
        onProgress: (pct, curSec, totalSec) => {
          setProgressPct(pct);
          setElapsedSec(curSec);
          setDurationSec(totalSec);
        }
      });

      if (controller.signal.aborted) return;

      const videoUrl = URL.createObjectURL(result.blob);
      generatedVideoUrlRef.current = videoUrl;
      setGeneratedVideo({ url: videoUrl, result });
      onToast?.(`تم توليد فيديو الآية (${result.extension.toUpperCase()}) بنجاح`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setRecordingStageLabel('');
        return;
      }
      setGenerationError(
        err instanceof Error ? err.message : 'تعذر توليد الفيديو حالياً، يُرجى إعادة المحاولة.'
      );
    } finally {
      audioClip?.dispose();
      setIsRecording(false);
      setRecordingStageLabel('');
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleCancelRecording = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecording(false);
    setRecordingStageLabel('');
    setProgressPct(0);
    setElapsedSec(0);
    onToast?.('تم إلغاء توليد الفيديو');
  };

  const normalizeVideoFile = (blob: Blob, fileName: string, mimeType?: string) => {
    const baseMime = (mimeType || blob.type || 'video/mp4').split(';')[0].trim().toLowerCase() || 'video/mp4';
    const extension = baseMime.includes('webm') ? 'webm' : baseMime.includes('quicktime') ? 'mov' : 'mp4';
    const safeBase = (fileName || 'tarjuman-ayah-video').split('.')[0].replace(/[/:*?"<>|]+/g, '-').trim() || 'tarjuman-ayah-video';
    const safeName = `${safeBase}.${extension}`;
    const cleanBlob = blob.type === baseMime ? blob : new Blob([blob], { type: baseMime });
    return { blob: cleanBlob, fileName: safeName, mimeType: baseMime, extension };
  };

  const blobToDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('video read failed'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });

  // Only use a native bridge when it really exposes the requested method.
  // Previously any bridge object caused an early return with a success
  // toast even when no save/share method existed, so nothing was saved.
  const callNativeBridge = async (methods: string[], blob: Blob, fileName: string, mimeType: string): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    const w = window as any;
    const bridge = w.Android || w.AndroidBridge || w.NativeBridge || w.TurjumanNative || null;
    if (!bridge) return false;
    const method = methods.find((name) => typeof bridge[name] === 'function');
    if (!method) return false;
    const dataUrl = await blobToDataUrl(blob);
    const result = bridge[method](dataUrl, fileName, mimeType);
    if (result && typeof result.then === 'function') await result;
    return true;
  };

  const saveVideoToDownloads = async (blob: Blob, fileName: string, mimeType?: string) => {
    const file = normalizeVideoFile(blob, fileName, mimeType);
    try {
      const savedNatively = await callNativeBridge(['saveVideo', 'saveFile', 'downloadVideo', 'downloadFile'], file.blob, file.fileName, file.mimeType);
      if (savedNatively) return { ...file, viaNative: true };
    } catch {
      // Fall through to the browser download below.
    }
    triggerBrowserDownload(file.blob, file.fileName);
    return { ...file, viaNative: false };
  };

  const downloadStartedMessage = (fileName: string, extension: string) => extension === 'webm' ? `بدأ تنزيل الفيديو: ${fileName} — ابحث عنه في مجلد التنزيلات (Downloads). صيغة WebM قد لا تظهر في بعض تطبيقات المعرض.` : `بدأ تنزيل الفيديو: ${fileName} — ابحث عنه في مجلد التنزيلات (Downloads)، وسيظهر في المعرض.`;

  const handleDownloadVideo = async () => {
    if (!generatedVideo) return;
    try {
      const saved = await saveVideoToDownloads(generatedVideo.result.blob, generatedVideo.result.fileName, generatedVideo.result.mimeType);
      onToast?.(saved.viaNative ? `تم حفظ الفيديو في المعرض: ${saved.fileName}` : downloadStartedMessage(saved.fileName, saved.extension));
    } catch {
      onToast?.('تعذّر بدء تنزيل الفيديو. جرّب زر «مشاركة مباشرة» أو أعد المحاولة.');
    }
  };

  const handleShareVideoFile = async () => {
    if (!generatedVideo) return;
    const { blob, fileName, mimeType } = generatedVideo.result;
    const file = normalizeVideoFile(blob, fileName, mimeType);
    try {
      const sharedNatively = await callNativeBridge(['shareVideo', 'shareFile'], file.blob, file.fileName, file.mimeType);
      if (sharedNatively) {
        onToast?.('تم فتح مشاركة الفيديو المسموع من التطبيق.');
        return;
      }
    } catch {
      // Fall through to the Web Share API below.
    }
    const videoFile = new File([file.blob], file.fileName, { type: file.mimeType });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const canShareFiles = typeof navigator.canShare !== 'function' || navigator.canShare({ files: [videoFile] });
      if (canShareFiles) {
        try {
          await navigator.share({
            title: `سورة ${surahName} — الآية ${toArabicDigitsStr(ayahNumber)}`,
            text: `تطبيق ترجمان القرآن — بصوت القارئ ${effectiveReciter.name} — تلاوة سورة ${surahName} (الآية ${toArabicDigitsStr(ayahNumber)})`,
            files: [videoFile],
          });
          onToast?.('تمت مشاركة الفيديو المسموع.');
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            onToast?.('أُلغيت المشاركة، ولم يُحفظ الفيديو.');
            return;
          }
        }
      }
    }
    try {
      const saved = await saveVideoToDownloads(file.blob, file.fileName, file.mimeType);
      onToast?.(saved.viaNative ? `تم حفظ الفيديو في المعرض: ${saved.fileName}` : `المشاركة المباشرة غير متاحة في هذا المتصفح، فبدأ تنزيل الفيديو بدلاً من ذلك: ${saved.fileName} — ابحث عنه في التنزيلات، وسيظهر في المعرض.`);
    } catch {
      onToast?.('تعذّرت المشاركة والحفظ. أعد المحاولة من متصفح حديث.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      data-testid="share-video-modal-backdrop"
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        data-testid="share-video-modal"
        className="box-border bg-[var(--menu-bg,#fbfaf6)] text-[var(--text-primary,#1c1b18)] border-t sm:border border-[var(--border-color,#d8d1c0)] rounded-t-3xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-5 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] shadow-2xl space-y-3.5 max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-8px)] sm:max-h-[95dvh] flex flex-col"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-color,#d8d1c0)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={OFFICIAL_APP_LOGO_URL}
              alt="تطبيق ترجمان القرآن"
              className="w-10 h-10 object-contain border border-[var(--border-color,#d8d1c0)] shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-base truncate">
                {studioTitle || 'مشاركة الآية كفيديو مسموع'}
              </h3>
              <p className="text-[11.5px] text-[var(--text-secondary,#545149)] truncate">
                سورة {surahName} · الآية {toArabicDigitsStr(ayahNumber)} · الصفحة{' '}
                {toArabicDigitsStr(exactPageNumber)} · {effectiveReciter.name}
                {riwayahLabel ? ` · ${riwayahLabel}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onTextShare && (
              <button
                type="button"
                data-testid="share-modal-text-share-btn"
                onClick={onTextShare}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-card,#fffdf8)] hover:opacity-90 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                title="مشاركة نصية للآية"
              >
                <Share2 className="w-3.5 h-3.5 text-[#059669]" />
                <span>مشاركة نصية</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة المشاركة"
              data-testid="share-video-close-btn"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[var(--text-secondary,#545149)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto min-h-0 space-y-3 pr-0.5 pb-[calc(64px+env(safe-area-inset-bottom,0px))]">
          {/* Approved App Color Themes Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5 text-xs">
              <span className="font-bold text-[var(--text-secondary,#545149)]">
                سمة الفيديو (من سمات التطبيق المعتمدة):
              </span>
              <span className="font-extrabold text-[var(--primary-color,#059669)]">
                {activeThemeOption.name}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="اختر سمة الألوان"
              className="grid grid-cols-5 sm:grid-cols-6 gap-1.5"
            >
              {themeCatalog.options.map((opt) => {
                const selected = opt.id === activeThemeOption.id;
                const innerPalette = resolveShareCardThemePalette(opt.tokens);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={isRecording}
                    data-testid={`share-theme-${opt.id}`}
                    onClick={() => handleSelectTheme(opt.id)}
                    className={`min-h-[48px] px-1.5 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                      selected
                        ? 'border-[var(--primary-color,#059669)] bg-[var(--primary-soft,rgba(5,150,105,0.12))] shadow-xs'
                        : 'border-[var(--border-color,#d8d1c0)] bg-[var(--bg-card,#fffdf8)] hover:opacity-90'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center border-2 shadow-2xs"
                      style={{
                        background: `linear-gradient(180deg, ${innerPalette.cardBgTop} 0%, ${innerPalette.cardBgBottom} 100%)`,
                        borderColor: innerPalette.goldStroke
                      }}
                      title={`لون البطاقة الداخلية: ${opt.name}`}
                    >
                      {selected ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.8]" style={{ color: innerPalette.arabicText }} />
                      ) : (
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: innerPalette.surahText }}
                        />
                      )}
                    </span>
                    <span className="text-[10px] font-bold truncate max-w-full">
                      {opt.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font & Page Metadata Bar */}
          {fontInfo && (
            <div
              data-testid="share-font-info"
              className="rounded-2xl border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-surface,#faf7f0)] p-3 space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  الخط: <span className="text-[var(--primary-color,#059669)]">{fontInfo.displayFontName}</span>
                </span>
                <span className="text-[11px] text-[var(--text-secondary,#545149)]">
                  {fontInfo.reasonAr}
                </span>
              </div>
              {fontInfo.fallbackNoticeAr && (
                <div
                  data-testid="share-font-fallback-notice"
                  className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/35 px-2.5 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>{fontInfo.fallbackNoticeAr}</span>
                </div>
              )}
            </div>
          )}

          {/* Asset Fetch Error */}
          {assetError && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 flex items-center justify-between gap-3 text-xs font-bold text-rose-700 dark:text-rose-300">
              <span>{assetError}</span>
              <button
                type="button"
                onClick={() => void loadModalAssets()}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white shrink-0 cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* 9:16 Live Preview Canvas OR Recorded Playable Video */}
          <div className="flex flex-col items-center gap-2">
            <div
              data-testid="share-video-live-preview"
              className="relative w-full max-w-[270px] sm:max-w-[300px] aspect-[9/16] rounded-2xl overflow-hidden border border-[var(--border-color,#d8d1c0)] shadow-lg bg-black/5 flex items-center justify-center"
            >
              {isLoadingAssets && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[var(--bg-primary,#f6f1e6)]/90 text-xs font-bold">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--primary-color,#059669)]" />
                  <span>جاري تجهيز المعاينة والترجمة...</span>
                </div>
              )}

              {generatedVideo ? (
                <video
                  data-testid="generated-ayah-video"
                  src={generatedVideo.url}
                  controls
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  width={VIDEO_WIDTH}
                  height={VIDEO_HEIGHT}
                  data-testid="share-video-preview-canvas"
                  className="w-full h-full object-contain block"
                />
              )}
            </div>

            {/* Phrase Stepper for Live Preview before Recording */}
            {!generatedVideo && !isRecording && phrases.length > 1 && (
              <div className="flex items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewPhraseIdx((prev) => (prev - 1 + phrases.length) % phrases.length)
                  }
                  className="p-1.5 rounded-lg border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-card,#fffdf8)] cursor-pointer"
                  title="الجزء السابق في المعاينة"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="font-bold text-[var(--text-secondary,#545149)]">
                  معاينة الجزء {toArabicDigitsStr(previewPhraseIdx + 1)} من{' '}
                  {toArabicDigitsStr(phrases.length)}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewPhraseIdx((prev) => (prev + 1) % phrases.length)}
                  className="p-1.5 rounded-lg border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-card,#fffdf8)] cursor-pointer"
                  title="الجزء التالي في المعاينة"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Recording Progress Indicator */}
            {isRecording && (
              <div
                data-testid="share-video-recording-progress"
                className="w-full rounded-2xl border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-surface,#faf7f0)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--primary-color,#059669)]" />
                    <span>{recordingStageLabel || 'جاري تسجيل الفيديو...'}</span>
                  </span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {progressPct}% · {formatVideoClockMmSs(elapsedSec)} /{' '}
                    {formatVideoClockMmSs(durationSec)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--bg-subcard,#efe8d8)] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: activeThemeOption.tokens.primaryColor
                    }}
                  />
                </div>
                <p className="text-[10.5px] font-semibold text-[var(--text-secondary,#545149)]">
                  {perfProfile.labelAr}
                </p>
              </div>
            )}

            {/* Sync & Output File Details after Generation */}
            {generatedVideo && (
              <div
                data-testid="generated-video-meta"
                className="w-full rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-1 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-emerald-800 dark:text-emerald-200">
                  <span>
                    جاهز للمشاركة ({generatedVideo.result.extension.toUpperCase()} ·{' '}
                    {generatedVideo.result.width}×{generatedVideo.result.height})
                  </span>
                  <span dir="ltr" className="font-mono">
                    {formatVideoClockMmSs(generatedVideo.result.durationSec)} ·{' '}
                    {formatFileSizeKbMb(generatedVideo.result.blob.size)} {' — المدة الكاملة المتحقق منها: '} {formatVideoClockMmSs(generatedVideo.result.verifiedDurationSec || generatedVideo.result.durationSec)}
                  </span>
                </div>
                {syncNotice && (
                  <p className="text-[11px] text-[var(--text-secondary,#545149)]">
                    طريقة التزامن: {syncNotice.descriptionAr}
                  </p>
                )}
              </div>
            )}

            {/* Generation Error with Retry */}
            {generationError && (
              <div
                data-testid="share-video-error"
                className="w-full rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 flex items-center justify-between gap-3 text-xs font-bold text-rose-700 dark:text-rose-300"
              >
                <span>{generationError}</span>
                <button
                  type="button"
                  data-testid="retry-ayah-video-btn"
                  onClick={() => void handleGenerateVideo()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 py-2" dir="rtl">
          <label className="text-xs font-bold" htmlFor="end-ayah-select">إلى الآية</label>
          <select id="end-ayah-select" data-testid="end-ayah-select" value={endAyah} onChange={(e) => { setEndAyah(Number(e.target.value)); setGeneratedVideo(null); }} className="min-h-[40px] rounded-lg border px-2 text-sm">
            {Array.from({ length: Math.max(1, Math.min(totalAyahs || ayahNumber, ayahNumber + 39) - ayahNumber + 1) }, (_, i) => ayahNumber + i).map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
          <span className="text-xs">{endAyah > ayahNumber ? `فيديو واحد للآيات ${ayahNumber}–${endAyah}` : 'آية واحدة'}</span>
          {totalAyahs > ayahNumber && totalAyahs - ayahNumber < 40 && (<button type="button" data-testid="whole-surah-to-end-btn" onClick={() => { setEndAyah(totalAyahs); setGeneratedVideo(null); }} className="min-h-[40px] rounded-lg border px-3 text-xs font-bold">حتى نهاية السورة</button>)}
        </div>
        {/* Bottom Action Bar */}
        <div className="pt-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] border-t border-[var(--border-color,#d8d1c0)] shrink-0">
          {isRecording ? (
            <button
              type="button"
              data-testid="cancel-ayah-video-btn"
              onClick={handleCancelRecording}
              className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              <span>إلغاء التوليد</span>
            </button>
          ) : generatedVideo ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="share-ayah-video-btn"
                onClick={() => void handleShareVideoFile()}
                className="min-h-[46px] py-2.5 px-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>مشاركة</span>
              </button>

              <button
                type="button"
                data-testid="download-ayah-video-btn"
                onClick={handleDownloadVideo}
                className="min-h-[46px] py-2.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>تنزيل</span>
              </button>

              <button
                type="button"
                onClick={() => void handleGenerateVideo()}
                className="min-h-[46px] py-2.5 px-2.5 rounded-xl border border-[var(--border-color,#d8d1c0)] bg-[var(--bg-card,#fffdf8)] hover:opacity-90 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>إعادة التوليد</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="generate-ayah-video-btn"
              disabled={isLoadingAssets || Boolean(assetError)}
              onClick={() => void handleGenerateVideo()}
              className="w-full min-h-[48px] py-2.5 px-4 mb-2.5 sm:mb-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
            >
              <Video className="w-4.5 h-4.5" />
              <span>توليد الفيديو المسموع</span>
              <Play className="w-4 h-4 fill-current" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
