import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  BookOpen, 
  Play, 
  Pause, 
  Bookmark, 
  ChevronRight, 
  ChevronLeft,
  Info,
  FileText,
  X
} from 'lucide-react';
import { IslamicOrnament, IslamicRibbon } from '../components/IslamicIcons';
import { SURAHS_LIST, FAMOUS_SURAHS_OFFLINE, getSurahBannerCirclesMeta } from '../data/quranData';
import { RECITERS_LIST, getSurahAudioUrl } from '../data/recitersData';
import {
  LINGUISTIC_OPTIONS,
  LinguisticOption,
  ClassicalTafsirType,
  fetchClassicalTafsir,
  fetchWordMeanings,
  getCachedTafsirSync,
  getCachedWordMeaningsSync,
  getAsbabAlNuzul,
  getAyahIrab
} from '../data/quranLinguistics';
import { SurahMeta, Theme, Language } from '../types';
import { MushafView, toArabicDigits, UthmaniAyahMedallion, OrnateSurahInfoCircle, ARABIC_JUZ_NAMES } from './MushafView';
import { SurahScholarlyModal } from '../components/SurahScholarlyModal';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { sanitizeQuranText, sanitizeIslamicText } from '../utils/arabicTextSanitizer';
import { preloadMushafFont } from '../utils/mushafFontLoader';
import { formatLocalizedNumber, formatLocalizedSurahLabel } from '../utils/surahNamesI18n';

interface QuranViewProps {
  onPlaySurahAudio: (surahNumber: number, surahName: string, reciterName: string, audioUrl: string) => void;
  currentlyPlayingSurah?: number | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  initialMushafPage?: number;
  defaultToMushaf?: boolean;
  isControlsVisible?: boolean;
  onToggleControlsVisibility?: (visible: boolean) => void;
  onViewModeChange?: (mode: 'mushaf' | 'surahs') => void;
  onBack?: () => void;
  theme?: Theme;
  language?: Language;
}

export const QuranView: React.FC<QuranViewProps> = ({
  onPlaySurahAudio,
  currentlyPlayingSurah,
  isPlaying,
  onTogglePlay,
  initialMushafPage = 24,
  defaultToMushaf = true,
  isControlsVisible,
  onToggleControlsVisibility,
  onViewModeChange,
  onBack,
  theme = 'dark',
  language = 'ar'
}) => {
  const isLight = theme === 'light';
  const [viewMode, setViewMode] = useState<'mushaf' | 'surahs'>(() => {
    if (defaultToMushaf) return 'mushaf';
    try {
      const saved = localStorage.getItem('nur_quran_view_mode');
      return saved === 'surahs' ? 'surahs' : 'mushaf';
    } catch {
      return 'mushaf';
    }
  });

  const [mushafPage, setMushafPage] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('nur_mushaf_last_page'));
      if (saved && saved >= 1 && saved <= 604) return saved;
    } catch {
      // ignore
    }
    return initialMushafPage;
  });
  const latestMushafPageRef = React.useRef<number>(mushafPage);

  // State for (ف) فضل السورة and (س) سبب نزول السورة modal in Surah reading mode
  const [scholarlyModal, setScholarlyModal] = useState<{
    isOpen: boolean;
    surahNumber: number;
    initialTab: ScholarlyEntryType;
  }>({
    isOpen: false,
    surahNumber: 1,
    initialTab: 'virtue'
  });

  useEffect(() => {
    void preloadMushafFont();
  }, []);

  useEffect(() => {
    if (initialMushafPage && initialMushafPage >= 1 && initialMushafPage <= 604) {
      latestMushafPageRef.current = initialMushafPage;
      setMushafPage(initialMushafPage);
    }
  }, [initialMushafPage]);

  useEffect(() => {
    if (onViewModeChange) {
      onViewModeChange(viewMode);
    }
  }, [viewMode, onViewModeChange]);

  const handleSwitchMode = useCallback((mode: 'mushaf' | 'surahs') => {
    if (mode === 'mushaf') {
      try {
        const saved = Number(localStorage.getItem('nur_mushaf_last_page'));
        if (saved && saved >= 1 && saved <= 604) {
          latestMushafPageRef.current = saved;
          setMushafPage(saved);
        } else if (latestMushafPageRef.current) {
          setMushafPage(latestMushafPageRef.current);
        }
      } catch {
        // ignore
      }
    }
    setViewMode(mode);
    if (onViewModeChange) onViewModeChange(mode);
    try {
      localStorage.setItem('nur_quran_view_mode', mode);
    } catch {
      // ignore
    }
  }, [onViewModeChange]);

  const handleMushafPageChange = useCallback((p: number) => {
    latestMushafPageRef.current = p;
  }, []);

  const handleBackToSurahList = useCallback(() => {
    handleSwitchMode('surahs');
  }, [handleSwitchMode]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJuz, setSelectedJuz] = useState<number | 'all'>('all');
  const [activeSurah, setActiveSurah] = useState<SurahMeta | null>(null);
  const [surahAyahs, setSurahAyahs] = useState<Array<{ numberInSurah: number; text: string; tafsirMuyassar?: string }>>([]);
  const [isLoadingAyahs, setIsLoadingAyahs] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState(RECITERS_LIST[0]);
  const [fontSize, setFontSize] = useState<number>(24);
  const [selectedTafsirAyah, setSelectedTafsirAyah] = useState<{ number: number; text: string; tafsir: string } | null>(null);
  const [activeTafsirTab, setActiveTafsirTab] = useState<LinguisticOption>(() => LINGUISTIC_OPTIONS[1] || LINGUISTIC_OPTIONS[0]);
  const [tafsirContent, setTafsirContent] = useState<string>('');
  const [tafsirIrabData, setTafsirIrabData] = useState<{
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null>(null);
  const [isLoadingTafsir, setIsLoadingTafsir] = useState<boolean>(false);
  const [tafsirFontSize, setTafsirFontSize] = useState<number>(20);
  const [bookmarkedSurah, setBookmarkedSurah] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('nur_bookmarked_surah')) || 1;
    } catch {
      return 1;
    }
  });

  const loadSurahAyahTafsir = useCallback(
    async (surah: SurahMeta, ayahNum: number, ayahText: string, option: LinguisticOption) => {
      if (option.id === 'asbab') {
        setTafsirIrabData(null);
        setTafsirContent(getAsbabAlNuzul(surah.number, ayahNum, surah.name));
        setIsLoadingTafsir(false);
        return;
      }
      if (option.id === 'irab') {
        setTafsirContent('');
        setTafsirIrabData(getAyahIrab(surah.number, ayahNum, ayahText, surah.name));
        setIsLoadingTafsir(false);
        return;
      }
      if (option.id === 'maani') {
        const syncMaani = getCachedWordMeaningsSync(surah.number, ayahNum, ayahText, surah.name);
        if (syncMaani) {
          setTafsirIrabData(null);
          setTafsirContent(syncMaani);
          setIsLoadingTafsir(false);
          return;
        }
        setIsLoadingTafsir(true);
        setTafsirIrabData(null);
        const text = await fetchWordMeanings(surah.number, ayahNum, ayahNum, ayahText, surah.name);
        setTafsirContent(text);
        setIsLoadingTafsir(false);
        return;
      }
      const tafsirType = option.id as ClassicalTafsirType;
      const syncCached = getCachedTafsirSync(tafsirType, surah.number, ayahNum);
      if (syncCached) {
        setTafsirIrabData(null);
        setTafsirContent(syncCached);
        setIsLoadingTafsir(false);
        return;
      }
      setIsLoadingTafsir(true);
      setTafsirIrabData(null);
      const res = await fetchClassicalTafsir(
        tafsirType,
        surah.number,
        ayahNum,
        ayahNum,
        surah.pageStart
      );
      setTafsirContent(res);
      setIsLoadingTafsir(false);
    },
    []
  );

  useEffect(() => {
    if (selectedTafsirAyah && activeSurah) {
      void loadSurahAyahTafsir(
        activeSurah,
        selectedTafsirAyah.number,
        selectedTafsirAyah.text,
        activeTafsirTab
      );
    }
  }, [selectedTafsirAyah, activeSurah, activeTafsirTab, loadSurahAyahTafsir]);

  const handleStepTafsirAyah = (direction: 'prev' | 'next') => {
    if (!selectedTafsirAyah || surahAyahs.length === 0 || !activeSurah) return;
    const idx = surahAyahs.findIndex((a) => a.numberInSurah === selectedTafsirAyah.number);
    if (idx === -1) return;
    const nextIdx = direction === 'next' ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < surahAyahs.length) {
      const target = surahAyahs[nextIdx];
      setSelectedTafsirAyah({
        number: target.numberInSurah,
        text: target.text,
        tafsir: target.tafsirMuyassar || `تفسير الآية ${target.numberInSurah} من سورة ${activeSurah.name}.`
      });
    }
  };

  // Filter surahs (memoized to prevent redundant work on unrelated re-renders)
  const filteredSurahs = React.useMemo(() => {
    const qLower = searchQuery.toLowerCase();
    return SURAHS_LIST.filter((s) => {
      const matchesSearch =
        !searchQuery ||
        s.name.includes(searchQuery) ||
        s.englishName.toLowerCase().includes(qLower) ||
        String(s.number).includes(searchQuery);
      const matchesJuz = selectedJuz === 'all' || s.juzStart === selectedJuz;
      return matchesSearch && matchesJuz;
    });
  }, [searchQuery, selectedJuz]);

  // Open Surah
  const handleOpenSurah = async (surah: SurahMeta) => {
    setActiveSurah(surah);
    setIsLoadingAyahs(true);

    // Check offline sample first
    if (FAMOUS_SURAHS_OFFLINE[surah.number]) {
      setSurahAyahs(
        FAMOUS_SURAHS_OFFLINE[surah.number].map((a) => ({
          ...a,
          text: sanitizeQuranText(a.text),
          tafsirMuyassar: a.tafsirMuyassar ? sanitizeIslamicText(a.tafsirMuyassar) : undefined
        }))
      );
      setIsLoadingAyahs(false);
      return;
    }

    try {
      const response = await fetch(`https://api.alquran.cloud/v1/surah/${surah.number}/quran-uthmani`);
      if (response.ok) {
        const data = await response.json();
        if (data.data && Array.isArray(data.data.ayahs)) {
          setSurahAyahs(
            data.data.ayahs.map((a: { numberInSurah: number; text: string }) => ({
              numberInSurah: a.numberInSurah,
              text: sanitizeQuranText(a.text),
              tafsirMuyassar: `تفسير الآية ${a.numberInSurah} من سورة ${surah.name}.`
            }))
          );
          setIsLoadingAyahs(false);
          return;
        }
      }
    } catch {
      // Fallback generator if offline
    }

    // Generate readable fallback ayahs if network unavailable
    const fallbackAyahs = Array.from({ length: Math.min(surah.numberOfAyahs, 30) }, (_, i) => ({
      numberInSurah: i + 1,
      text: i === 0 && surah.number !== 1 && surah.number !== 9
        ? `بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ — آية ${i + 1} من سورة ${surah.name} المباركة.`
        : `آية مباركة ${i + 1} من سورة ${surah.name}، ترتيل وتدبر ونور في الصدور.`,
      tafsirMuyassar: `التفسير الميسر للآية ${i + 1} من سورة ${surah.name}.`
    }));
    setSurahAyahs(fallbackAyahs);
    setIsLoadingAyahs(false);
  };

  const handleBookmark = (surahNum: number) => {
    setBookmarkedSurah(surahNum);
    try {
      localStorage.setItem('nur_bookmarked_surah', String(surahNum));
    } catch {
      // ignore
    }
  };

  const playActiveSurah = (surah: SurahMeta) => {
    const audioUrl = getSurahAudioUrl(selectedReciter.server, surah.number);
    onPlaySurahAudio(surah.number, surah.name, selectedReciter.name, audioUrl);
  };

  if (viewMode === 'mushaf' && !activeSurah) {
    return (
      <MushafView
        initialPage={mushafPage}
        onBackToSurahList={handleBackToSurahList}
        onBack={onBack}
        onPageChange={handleMushafPageChange}
        onPlaySurahAudio={onPlaySurahAudio}
        isControlsVisible={isControlsVisible}
        onToggleControls={onToggleControlsVisibility}
        theme={theme}
      />
    );
  }

  return (
    <div className="space-y-4 pb-28 pt-2">
      
      {/* If a Surah is opened: Surah Reader View */}
      {activeSurah ? (
        <div className="space-y-4 animate-fade-in">
          {/* Reader Top Bar */}
          <div
            className={`flex items-center justify-between p-3.5 rounded-2xl border backdrop-blur-md sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-30 ${
              isLight
                ? 'bg-[#fffdf9]/95 border-amber-300 shadow-sm'
                : 'bg-neutral-900/90 border-amber-500/20'
            }`}
          >
            <button
              onClick={() => setActiveSurah(null)}
              className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl border ${
                isLight
                  ? 'text-amber-900 hover:bg-amber-50 bg-stone-100 border-stone-200 font-bold'
                  : 'text-amber-300 hover:text-amber-100 bg-white/5 hover:bg-white/10 border-white/5'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
              <span>فهرس السور</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleBookmark(activeSurah.number)}
                className={`p-2 rounded-xl border transition-all ${
                  bookmarkedSurah === activeSurah.number
                    ? isLight
                      ? 'bg-amber-100 text-amber-800 border-amber-400'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : isLight
                    ? 'bg-stone-100 text-stone-500 border-stone-200 hover:text-stone-900'
                    : 'bg-white/5 text-neutral-400 border-white/5 hover:text-white'
                }`}
                title="حفظ علامة مرجعية"
              >
                <Bookmark className="w-4 h-4 fill-current" />
              </button>

              <button
                onClick={() => {
                  if (currentlyPlayingSurah === activeSurah.number && onTogglePlay) {
                    onTogglePlay();
                  } else {
                    playActiveSurah(activeSurah);
                  }
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-neutral-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                {currentlyPlayingSurah === activeSurah.number && isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>استماع</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Reader Preferences Bar */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl border text-xs ${
              isLight ? 'bg-[#fdfcf8] border-stone-200 shadow-2xs' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={isLight ? 'text-stone-600 font-bold' : 'text-neutral-400'}>القارئ:</span>
              <select
                value={selectedReciter.id}
                onChange={(e) => {
                  const rec = RECITERS_LIST.find(r => r.id === e.target.value);
                  if (rec) setSelectedReciter(rec);
                }}
                className={`border rounded-xl px-2.5 py-1 outline-none text-xs font-bold ${
                  isLight
                    ? 'bg-stone-50 border-amber-300 text-stone-900'
                    : 'bg-neutral-900 border-amber-500/30 text-amber-200'
                }`}
              >
                {RECITERS_LIST.map((r) => (
                  <option
                    key={r.id}
                    value={r.id}
                    className={isLight ? 'bg-white text-stone-900' : 'bg-neutral-900 text-neutral-200'}
                  >
                    {r.name} ({r.style})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className={isLight ? 'text-stone-600 font-bold' : 'text-neutral-400'}>حجم الخط:</span>
              <div
                className={`flex items-center gap-1 p-1 rounded-xl border ${
                  isLight ? 'bg-stone-100 border-stone-200' : 'bg-neutral-900 border-white/10'
                }`}
              >
                <button
                  onClick={() => setFontSize(Math.max(18, fontSize - 2))}
                  className={`px-2 py-0.5 rounded font-bold ${
                    isLight ? 'text-stone-700 hover:bg-white' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  -A
                </button>
                <span className={`text-[11px] font-mono px-1 font-bold ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                  {fontSize}
                </span>
                <button
                  onClick={() => setFontSize(Math.min(36, fontSize + 2))}
                  className={`px-2 py-0.5 rounded font-bold ${
                    isLight ? 'text-stone-700 hover:bg-white' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  +A
                </button>
              </div>
            </div>
          </div>

          {/* Surah Decorative Frame and Text */}
          <div
            className={`rounded-3xl border p-6 sm:p-8 shadow-2xl relative ${
              isLight
                ? 'bg-[#fffdf9] border-amber-300/80 shadow-stone-200/70'
                : 'bg-[#191714] border-amber-500/20'
            }`}
          >
            
            {/* أعلى الصفحة: اليمين اسم السورة ورقم ترتيبها | اليسار رقم الجزء */}
            <div
              dir="rtl"
              className={`flex items-center justify-between gap-2 pb-3 mb-4 border-b text-xs sm:text-sm font-extrabold ${
                isLight ? 'border-amber-200/80 text-[#4a381d]' : 'border-amber-500/20 text-[#e6cf9e]'
              }`}
            >
              <span>
                سورة {activeSurah.name} {activeSurah.number}
              </span>
              <span>
                {ARABIC_JUZ_NAMES[(activeSurah.juzStart || 1) - 1] ||
                  `الجزء ${toArabicDigits(activeSurah.juzStart || 1)}`}
              </span>
            </div>

            {/* Ornate Surah Header with First Circle (ف: فضل السورة) & Second Circle (س: سبب نزول السورة) */}
            <div className={`text-center pb-6 mb-6 border-b relative ${isLight ? 'border-amber-200' : 'border-amber-500/20'}`}>
              <div
                className={`inline-flex items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 py-2 rounded-2xl border shadow-inner ${
                  isLight
                    ? 'bg-gradient-to-r from-amber-50 via-amber-100/70 to-amber-50 border-amber-400/70'
                    : 'bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-amber-500/10 border-amber-500/40'
                }`}
              >
                {/* الدائرة الأولى (اليمنى): حرف (ف) — فضل السورة */}
                <OrnateSurahInfoCircle
                  side="right"
                  isDark={!isLight}
                  size="md"
                  onClick={() =>
                    setScholarlyModal({
                      isOpen: true,
                      surahNumber: activeSurah.number,
                      initialTab: 'virtue'
                    })
                  }
                />

                {/* اسم السورة في الوسط */}
                <span className={`font-quran text-2xl sm:text-3xl font-bold px-2 ${isLight ? 'text-stone-900' : 'text-amber-200'}`}>
                  سُورَةُ {activeSurah.name}
                </span>

                {/* الدائرة الثانية (اليسرى): حرف (س) — سبب نزول السورة */}
                <OrnateSurahInfoCircle
                  side="left"
                  isDark={!isLight}
                  size="md"
                  onClick={() =>
                    setScholarlyModal({
                      isOpen: true,
                      surahNumber: activeSurah.number,
                      initialTab: 'reason'
                    })
                  }
                />
              </div>

              {/* Basmalah except for Surah 9 (At-Tawba) and Surah 1 */}
              {activeSurah.number !== 9 && activeSurah.number !== 1 && (
                <div
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`font-quran text-xl sm:text-2xl font-bold mt-6 tracking-wider ${isLight ? 'text-stone-900' : 'text-amber-100'}`}
                >
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </div>
              )}
            </div>

            {/* Ayahs Stream */}
            {isLoadingAyahs ? (
              <div className={`text-center py-16 animate-pulse text-sm ${isLight ? 'text-amber-800' : 'text-amber-300/70'}`}>
                جارٍ فتح آيات سورة {activeSurah.name} الكريمة بالرسم العثماني...
              </div>
            ) : (
              <div className="space-y-4">
                {surahAyahs.map((ayah) => (
                  <div
                    key={ayah.numberInSurah}
                    className={`p-3 rounded-2xl transition-colors border border-transparent group ${
                      isLight
                        ? 'hover:bg-amber-50/50 hover:border-amber-200'
                        : 'hover:bg-white/[0.02] hover:border-amber-500/10'
                    }`}
                  >
                    <p 
                      data-quran-preserve="true"
                      dir="rtl"
                      className={`font-mushaf-uthmani leading-[2.3] text-justify ${isLight ? 'text-[#141210]' : 'text-amber-50'}`}
                      style={{ fontSize: `${fontSize}px`, wordSpacing: '0.05em' }}
                    >
                      <span>{ayah.text} </span>
                      <UthmaniAyahMedallion
                        ayahNumber={ayah.numberInSurah}
                        className="w-[24px] h-[24px] sm:w-[27px] sm:h-[27px]"
                      />
                    </p>

                    <div
                      className={`flex items-center justify-end gap-2 mt-2 pt-2 border-t opacity-80 group-hover:opacity-100 transition-opacity ${
                        isLight ? 'border-stone-200/80' : 'border-white/5'
                      }`}
                    >
                      <button
                        onClick={() => setSelectedTafsirAyah({
                          number: ayah.numberInSurah,
                          text: ayah.text,
                          tafsir: ayah.tafsirMuyassar || `تفسير الآية ${ayah.numberInSurah} من سورة ${activeSurah.name}.`
                        })}
                        className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border font-bold ${
                          isLight
                            ? 'text-amber-900 hover:bg-amber-200/70 bg-amber-100/70 border-amber-300'
                            : 'text-amber-300 hover:text-amber-100 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20'
                        }`}
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>التفسير</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Top Mode Switcher & Catalog */
        <div className="space-y-4 animate-fade-in">
          
          {/* Mode Switcher Tabs */}
          <div className="flex items-center justify-center">
            <div
              className={`inline-flex p-1 rounded-2xl border shadow-lg ${
                isLight ? 'bg-white border-amber-300 shadow-stone-200/60' : 'bg-neutral-900/90 border-amber-500/30'
              }`}
            >
              <button
                onClick={() => handleSwitchMode('mushaf')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'mushaf'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-neutral-950 shadow-md'
                    : isLight
                    ? 'text-stone-600 hover:text-stone-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <IslamicRibbon className="w-4 h-4 fill-current" />
                <span>المصحف الشريف (صفحات مصحف المدينة)</span>
              </button>
              <button
                onClick={() => handleSwitchMode('surahs')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'surahs'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-neutral-950 shadow-md'
                    : isLight
                    ? 'text-stone-600 hover:text-stone-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>فهرس السور</span>
              </button>
            </div>
          </div>

          {/* Surah Catalog / Index View */}
          <div className="space-y-4 animate-fade-in">
            {/* Header Banner */}
            <div
              className={`p-5 rounded-3xl border shadow-xl ${
                isLight
                  ? 'bg-gradient-to-br from-[#fffdf9] via-[#f8f3e6] to-[#f1e8d4] border-amber-300/80 shadow-stone-200/70'
                  : 'bg-gradient-to-br from-[#18201c] via-[#141a17] to-[#111513] border-amber-500/20'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className={`w-6 h-6 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                  <h2 className={`font-extrabold text-lg ${isLight ? 'text-stone-900' : 'text-amber-200'}`}>
                    فهرس سور القرآن الكريم
                  </h2>
                </div>
                {bookmarkedSurah && (
                  <button
                    onClick={() => {
                      const s = SURAHS_LIST.find(x => x.number === bookmarkedSurah);
                      if (s) handleOpenSurah(s);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-semibold transition-colors ${
                      isLight
                        ? 'bg-amber-100/90 border-amber-300 text-amber-900 hover:bg-amber-200/70'
                        : 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5 fill-current" />
                    <span>مواصلة من سورة {SURAHS_LIST[bookmarkedSurah - 1]?.name}</span>
                  </button>
                )}
              </div>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-700' : 'text-neutral-300'}`}>
                تصفح سور القرآن الكريم الـ ١١٤ بالرسم العثماني مع التلاوة الصوتية المباشرة والتفسير الميسر.
              </p>

              {/* Search Input */}
              <div className="relative mt-4">
                <input
                  type="text"
                  placeholder="ابحث عن اسم السورة، رقمها، أو جزء..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pr-10 pl-4 py-2.5 rounded-2xl border text-xs focus:outline-none ${
                    isLight
                      ? 'bg-white border-amber-300 text-stone-900 placeholder-stone-400 focus:border-amber-500'
                      : 'bg-black/50 border-amber-500/30 text-neutral-100 placeholder-neutral-500 focus:border-amber-400'
                  }`}
                />
                <Search className={`w-4 h-4 absolute right-3.5 top-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400/80'}`} />
              </div>
            </div>

            {/* Juz Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
              <button
                onClick={() => setSelectedJuz('all')}
                className={`px-3 py-1.5 rounded-xl border shrink-0 transition-all ${
                  selectedJuz === 'all'
                    ? isLight
                      ? 'bg-amber-100 border-amber-400 text-amber-950 font-bold'
                      : 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                    : isLight
                    ? 'bg-white border-stone-200 text-stone-600 hover:text-stone-950'
                    : 'bg-neutral-900/60 border-white/5 text-neutral-400 hover:text-white'
                }`}
              >
                {language === 'en'
                  ? 'All Surahs (114)'
                  : language === 'tr'
                  ? 'Tüm Sureler (114)'
                  : language === 'ku'
                  ? 'هەموو سوورەتەکان (١١٤)'
                  : 'جميع السور (١١٤)'}
              </button>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => (
                <button
                  key={juz}
                  onClick={() => setSelectedJuz(juz)}
                  className={`px-3 py-1.5 rounded-xl border shrink-0 transition-all ${
                    selectedJuz === juz
                      ? isLight
                        ? 'bg-amber-100 border-amber-400 text-amber-950 font-bold'
                        : 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                      : isLight
                      ? 'bg-white border-stone-200 text-stone-600 hover:text-stone-950'
                      : 'bg-neutral-900/60 border-white/5 text-neutral-400 hover:text-white'
                  }`}
                >
                  {language === 'en'
                    ? `Juz ${juz}`
                    : language === 'tr'
                    ? `${juz}. Cüz`
                    : language === 'ku'
                    ? `جوزئی ${formatLocalizedNumber(juz, language)}`
                    : `الجزء ${toArabicDigits(juz)}`}
                </button>
              ))}
            </div>

            {/* Surahs List (GPU-isolated & ghost-free scrolling) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 scroll-smooth-isolated">
              {filteredSurahs.map((surah) => (
                <div
                  key={surah.number}
                  className={`p-3.5 rounded-2xl border group shadow-sm flex flex-col justify-between gap-3 virtual-row-isolated ${
                    isLight
                      ? 'bg-white hover:bg-[#fcf8ee] border-stone-200 hover:border-amber-400'
                      : 'bg-[#171614] hover:bg-[#201e1b] border-white/10 hover:border-amber-500/30'
                  }`}
                >
                  <div 
                    onClick={() => handleOpenSurah(surah)}
                    className="cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold text-xs font-mono ${
                          isLight
                            ? 'bg-amber-100/80 border-amber-300 text-amber-900'
                            : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                        }`}
                      >
                        {formatLocalizedNumber(surah.number, language)}
                      </div>
                      <div>
                        <h3
                          className={`font-bold text-sm transition-colors ${
                            isLight
                              ? 'text-stone-900 group-hover:text-amber-900'
                              : 'text-neutral-100 group-hover:text-amber-200'
                          }`}
                        >
                          {formatLocalizedSurahLabel(surah.name, language)}
                        </h3>
                        <p className={`text-[11px] ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>
                          {surah.englishName} ·{' '}
                          {surah.revelationType === 'Meccan'
                            ? language === 'en'
                              ? 'Meccan'
                              : language === 'tr'
                              ? 'Mekki'
                              : language === 'ku'
                              ? 'مەککی'
                              : 'مكية'
                            : language === 'en'
                            ? 'Medinan'
                            : language === 'tr'
                            ? 'Medeni'
                            : language === 'ku'
                            ? 'مەدەنی'
                            : 'مدنية'}
                        </p>
                      </div>
                    </div>

                    <div className="text-left font-mono">
                      <span className={`text-base font-bold block ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                        {formatLocalizedNumber(surah.numberOfAyahs, language)}
                      </span>
                      <span className={`text-[10px] ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>
                        {language === 'en'
                          ? surah.numberOfAyahs === 1
                            ? 'Verse'
                            : 'Verses'
                          : language === 'tr'
                          ? 'Ayet'
                          : language === 'ku'
                          ? 'ئایەت'
                          : 'آية'}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between pt-2 border-t text-[11px] ${
                      isLight ? 'border-stone-200' : 'border-white/5'
                    }`}
                  >
                    <button
                      onClick={() => {
                        setMushafPage(surah.pageStart);
                        setViewMode('mushaf');
                      }}
                      className={`flex items-center gap-1 font-bold ${
                        isLight ? 'text-amber-800 hover:text-amber-950' : 'text-amber-400 hover:text-amber-300'
                      }`}
                    >
                      <IslamicRibbon className="w-3.5 h-3.5 fill-current" />
                      <span>
                        {language === 'en'
                          ? `Page ${surah.pageStart} in Mushaf`
                          : language === 'tr'
                          ? `Mushaf'ta Sayfa ${surah.pageStart}`
                          : language === 'ku'
                          ? `لاپەڕە ${formatLocalizedNumber(surah.pageStart, language)} لە موصحەفدا`
                          : `صفحة ${toArabicDigits(surah.pageStart)} في المصحف`}
                      </span>
                    </button>

                    <button
                      onClick={() => handleOpenSurah(surah)}
                      className={`text-[11px] font-semibold ${
                        isLight ? 'text-stone-600 hover:text-stone-950' : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {language === 'en'
                        ? 'Text Reading →'
                        : language === 'tr'
                        ? 'Metin Okuma →'
                        : language === 'ku'
                        ? 'خوێندنەوەی دەقی ←'
                        : 'قراءة نصية ←'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Expanded Tafsir Reader Window (88% - 90% screen height, Uthmani Ayah on top, scrollable Tafsir body, source attribution at bottom after text) */}
      {selectedTafsirAyah && activeSurah && (
        <div
          onClick={() => setSelectedTafsirAyah(null)}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl h-[88dvh] sm:h-[90dvh] max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl flex flex-col overflow-hidden ${
              isLight
                ? 'bg-[#fbf9f1] text-[#1f2421] border-[#e3d9c1]'
                : 'bg-[#161512] text-[#f2ede2] border-amber-500/20'
            }`}
          >
            {/* 1. Top Window Title Bar + Font Size Controls + Clear Close Button */}
            <div
              className={`flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b shrink-0 ${
                isLight ? 'bg-[#f4efe1] border-[#e3d9c1]' : 'bg-[#1d1b17] border-white/10'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1b8a4e]/15 border border-[#1b8a4e]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-[#1b8a4e]" />
                </div>
                <div className="min-w-0">
                  <h3
                    className={`font-extrabold text-base sm:text-lg truncate ${
                      isLight ? 'text-[#1f2421]' : 'text-[#f5efe2]'
                    }`}
                  >
                    التفسير وعلوم القرآن — {activeTafsirTab.title}
                  </h3>
                  <p className="text-xs text-[#1b8a4e] font-bold">
                    سورة {activeSurah.name} · الآية {toArabicDigits(selectedTafsirAyah.number)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  className={`flex items-center gap-1 border px-2 py-1 rounded-xl shadow-2xs ${
                    isLight ? 'bg-white border-[#ded6c1]' : 'bg-[#26231e] border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTafsirFontSize((p) => Math.max(16, p - 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isLight ? 'text-[#4a4e48]' : 'text-neutral-300'
                    }`}
                    title="تصغير خط التفسير"
                  >
                    A-
                  </button>
                  <span
                    className={`text-[11px] font-mono font-bold px-1 ${
                      isLight ? 'text-[#7a7d78]' : 'text-neutral-400'
                    }`}
                  >
                    {toArabicDigits(tafsirFontSize)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTafsirFontSize((p) => Math.min(30, p + 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isLight ? 'text-[#4a4e48]' : 'text-neutral-300'
                    }`}
                    title="تكبير خط التفسير"
                  >
                    A+
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTafsirAyah(null)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shadow-2xs ${
                    isLight
                      ? 'bg-white hover:bg-[#ebe4d3] text-[#2b261f] border-[#ded6c1]'
                      : 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                  }`}
                  title="إغلاق نافذة التفسير"
                >
                  <X className={`w-4 h-4 ${isLight ? 'text-[#7c6746]' : 'text-amber-300'}`} />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>

            {/* 2. Tafsir Book Selector Tabs */}
            <div
              className={`px-4 sm:px-6 py-2.5 border-b shrink-0 ${
                isLight ? 'bg-[#f7f3e7] border-[#e7dec8]' : 'bg-[#1a1814] border-white/10'
              }`}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LINGUISTIC_OPTIONS.map((opt) => {
                  const isSelected = activeTafsirTab.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveTafsirTab(opt)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#9a7c42] text-white shadow-xs'
                          : isLight
                          ? 'bg-white text-[#4a4e48] border border-[#e0d8c3] hover:bg-[#efe9d8]'
                          : 'bg-[#25221d] text-neutral-300 border border-white/10 hover:bg-[#2f2b24]'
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
                  isLight ? 'bg-[#f5efe0] border-[#dccca8]' : 'bg-[#201d18] border-amber-500/25'
                }`}
              >
                <p
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`font-mushaf-uthmani text-[21px] sm:text-[24px] leading-[2.05] text-center ${
                    isLight ? 'text-[#141210]' : 'text-[#f3ead8]'
                  }`}
                >
                  <span>{selectedTafsirAyah.text} </span>
                  <UthmaniAyahMedallion
                    ayahNumber={selectedTafsirAyah.number}
                    className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]"
                  />
                </p>
              </div>
            </div>

            {/* 4. Main Scrollable Tafsir Body + 5. Source Attribution Placed AFTER the End of the Tafsir Text */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-2.5">
              {isLoadingTafsir ? (
                <div
                  className={`py-16 text-center space-y-3 rounded-2xl border p-6 ${
                    isLight ? 'bg-white border-[#e6dfd0]' : 'bg-[#1e1c18] border-white/10'
                  }`}
                >
                  <IslamicOrnament className="w-8 h-8 text-[#1b8a4e] animate-spin mx-auto" />
                  <p className={`text-sm font-bold ${isLight ? 'text-[#5c584f]' : 'text-neutral-300'}`}>
                    جاري تحضير {activeTafsirTab.title}...
                  </p>
                </div>
              ) : (
                <div
                  className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-6 ${
                    isLight ? 'bg-white border-[#e5dec9]' : 'bg-[#1e1c18] border-white/10'
                  }`}
                >
                  {tafsirIrabData ? (
                    <div
                      className={`space-y-4 ${isLight ? 'text-[#181614]' : 'text-[#ede6d8]'}`}
                      style={{ fontSize: `${tafsirFontSize}px`, lineHeight: 2.05 }}
                    >
                      <div
                        className={`p-4 rounded-2xl border ${
                          isLight ? 'bg-[#fbf9f1] border-[#e7dfc8]' : 'bg-[#26231e] border-white/10'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          الخلاصة الإعرابية:
                        </h5>
                        <p className="text-justify">{tafsirIrabData.summary}</p>
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isLight ? 'bg-[#fbf9f1] border-[#e7dfc8]' : 'bg-[#26231e] border-white/10'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب المفردات والكلمات:
                        </h5>
                        {tafsirIrabData.wordsAnalysis}
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isLight ? 'bg-[#fbf9f1] border-[#e7dfc8]' : 'bg-[#26231e] border-white/10'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب الجمل وأشباه الجمل:
                        </h5>
                        {tafsirIrabData.sentencesGrammar}
                      </div>
                    </div>
                  ) : (
                    <div
                      dir="rtl"
                      className={`text-justify font-sans ${
                        isLight ? 'text-[#161513]' : 'text-[#ede6d8]'
                      }`}
                      style={{ fontSize: `${tafsirFontSize}px`, lineHeight: 2.05 }}
                    >
                      <p className="whitespace-pre-line">
                        {sanitizeIslamicText(tafsirContent || selectedTafsirAyah.tafsir)}
                      </p>
                    </div>
                  )}

                  {/* Source Attribution Card Placed Strictly AFTER the End of the Tafsir Text */}
                  <div
                    className={`pt-4 mt-4 border-t-2 border-dashed ${
                      isLight ? 'border-[#e5dec9]' : 'border-white/10'
                    }`}
                  >
                    <div
                      className={`p-4 rounded-2xl border space-y-1.5 ${
                        isLight
                          ? 'bg-[#f6f1e3] border-[#dfd2b5]'
                          : 'bg-[#25221c] border-amber-500/20'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#1b8a4e]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>مصدر التفسير المعتمد</span>
                      </div>
                      <div className={`text-sm font-extrabold ${isLight ? 'text-[#1f2421]' : 'text-[#f3ead8]'}`}>
                        الكتاب: {activeTafsirTab.title}
                      </div>
                      <div className={`text-xs font-bold ${isLight ? 'text-[#5c492b]' : 'text-amber-300/90'}`}>
                        المؤلف: {activeTafsirTab.author}
                      </div>
                      <div className={`text-xs leading-relaxed ${isLight ? 'text-[#6e6658]' : 'text-neutral-300'}`}>
                        المصدر: {activeTafsirTab.sourceBook}
                      </div>
                      {activeTafsirTab.description && (
                        <div className={`text-[11px] leading-relaxed pt-0.5 ${isLight ? 'text-[#7c7365]' : 'text-neutral-400'}`}>
                          نبذة: {activeTafsirTab.description}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Bottom Navigation Bar: Previous Ayah / Next Ayah */}
            <div
              className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
                isLight ? 'bg-[#f4efe1] border-[#e3d9c1]' : 'bg-[#1d1b17] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepTafsirAyah('prev')}
                disabled={selectedTafsirAyah.number <= 1}
                className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl disabled:opacity-40 border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                  isLight
                    ? 'bg-white hover:bg-[#ebe4d3] text-[#1f2421] border-[#d8ceb8]'
                    : 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                }`}
                title="الآية السابقة"
              >
                <ChevronRight className="w-4 h-4 text-[#1b8a4e]" />
                <span>الآية السابقة</span>
              </button>

              <div className={`hidden sm:flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-[#6e5839]' : 'text-amber-300/90'}`}>
                <span>سورة {activeSurah.name}</span>
                <span>•</span>
                <span>الآية {toArabicDigits(selectedTafsirAyah.number)}</span>
              </div>

              <button
                type="button"
                onClick={() => handleStepTafsirAyah('next')}
                disabled={selectedTafsirAyah.number >= surahAyahs.length}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#9a7c42] hover:bg-[#7d6233] disabled:opacity-40 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                title="الآية التالية"
              >
                <span>الآية التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Surah Virtues (ف) and Reasons for Revelation (س) Modal */}
      <SurahScholarlyModal
        isOpen={scholarlyModal.isOpen}
        surahNumber={scholarlyModal.surahNumber}
        initialTab={scholarlyModal.initialTab}
        isDark={!isLight}
        onClose={() => setScholarlyModal((prev) => ({ ...prev, isOpen: false }))}
      />

    </div>
  );
};
