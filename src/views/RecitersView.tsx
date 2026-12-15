import React, { useState, useMemo, useEffect } from 'react';
import {
  Headphones,
  Search,
  Play,
  Pause,
  Download,
  Volume2,
  Loader2,
  AlertCircle,
  RotateCcw,
  Heart,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  BookOpen,
  SkipForward,
  SkipBack,
  X,
  Layers
} from 'lucide-react';
import {
  FULL_RECITERS_CATALOG,
  LIBRARY_AUDIT_REPORT,
  QIRAAT_TREE,
  FullReciterItem,
  ReciterMushafItem,
  LibraryAuditReport,
  getSurahAudioUrl,
  syncRecitersFromMp3QuranApi
} from '../data/recitersData';
import { SURAHS_LIST } from '../data/quranData';
import { SurahMeta, Theme, Language } from '../types';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import { formatLocalizedSurahLabel } from '../utils/surahNamesI18n';
import {
  getLocalizedReciterCountry,
  getLocalizedReciterName,
  getLocalizedReciterStatus,
  getLocalizedRiwayahName
} from '../utils/reciterNamesI18n';

interface RecitersViewProps {
  onPlaySurahAudio: (surahNumber: number, surahName: string, reciterName: string, audioUrl: string) => void;
  currentlyPlayingSurah?: number | null;
  currentlyPlayingReciterName?: string;
  isPlaying?: boolean;
  isLoadingAudio?: boolean;
  audioError?: string | null;
  onTogglePlay?: () => void;
  onRetryAudio?: () => void;
  theme?: Theme;
  language?: Language;
}

interface FavoriteTrackItem {
  key: string;
  reciterId: string;
  reciterName: string;
  mushafId: string;
  mushafName: string;
  surahNumber: number;
  surahName: string;
  audioUrl: string;
}

interface LastPlayedSession {
  reciterId: string;
  reciterName: string;
  mushafId: string;
  mushafName: string;
  surahNumber: number;
  surahName: string;
  audioUrl: string;
}

export const RecitersView: React.FC<RecitersViewProps> = ({
  onPlaySurahAudio,
  currentlyPlayingSurah,
  currentlyPlayingReciterName,
  isPlaying = false,
  isLoadingAudio = false,
  audioError = null,
  onTogglePlay,
  onRetryAudio,
  theme = 'light',
  language = 'ar'
}) => {
  const isLight = theme === 'light';
  const isRtl = isRtlLanguage(language);
  // Catalog & Audit Report State (supports live sync with official Mp3Quran API)
  const [recitersCatalog, setRecitersCatalog] = useState<FullReciterItem[]>(FULL_RECITERS_CATALOG);
  const [auditReport, setAuditReport] = useState<LibraryAuditReport>(LIBRARY_AUDIT_REPORT);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [showAuditReportModal, setShowAuditReportModal] = useState<boolean>(false);

  // 3-Stage Hierarchy State:
  // Stage 1: Reciters List (selectedReciter === null)
  // Stage 2: Riwayahs / Mushafs for Selected Reciter (selectedReciter !== null, stage === 'riwayahs' or shown above Surahs)
  // Stage 3: 114 Surahs for Selected Riwayah (selectedMushaf !== null)
  const [selectedReciter, setSelectedReciter] = useState<FullReciterItem | null>(null);
  const [selectedMushaf, setSelectedMushaf] = useState<ReciterMushafItem | null>(null);
  const [activeStage, setActiveStage] = useState<'reciters' | 'riwayahs' | 'surahs'>('reciters');
  const [selectedSurahMeta, setSelectedSurahMeta] = useState<SurahMeta | null>(null);

  // Filter & Search State
  const [activeTab, setActiveTab] = useState<'all' | 'has_recordings' | 'riwayah_picker'>('all');
  const [selectedImamId, setSelectedImamId] = useState<string | null>(null);
  const [selectedRawiFilter, setSelectedRawiFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Favorites State persisted in localStorage
  const [favoritesList, setFavoritesList] = useState<FavoriteTrackItem[]>(() => {
    try {
      const saved = localStorage.getItem('rooh_library_favorites_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Last Played Session persisted in localStorage
  const [lastSession, setLastSession] = useState<LastPlayedSession | null>(() => {
    try {
      const saved = localStorage.getItem('rooh_library_last_session_v1');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('rooh_library_favorites_v2', JSON.stringify(favoritesList));
    } catch {
      // ignore
    }
  }, [favoritesList]);

  // Distinct Riwayah counts across the entire catalog
  const riwayahDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    recitersCatalog.forEach(r => {
      r.mushafs.forEach(m => {
        counts.set(m.name, (counts.get(m.name) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [recitersCatalog]);

  // Filtered Reciters for Stage 1
  const filteredReciters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recitersCatalog.filter(rec => {
      if (activeTab === 'has_recordings' && rec.totalRecordingsCount === 0) {
        return false;
      }
      if (selectedImamId) {
        const matchesImam = rec.mushafs.some(m => m.schoolId === selectedImamId);
        if (!matchesImam) return false;
      }
      if (selectedRawiFilter !== 'all') {
        const matchesRiwayah = rec.mushafs.some(
          m => m.name === selectedRawiFilter || m.rawiId === selectedRawiFilter || m.shortRiwayah === selectedRawiFilter
        );
        if (!matchesRiwayah) return false;
      }
      if (q) {
        const locName = getLocalizedReciterName(rec.name, language, rec.mushafs[0]?.server).toLowerCase();
        const locCountry = getLocalizedReciterCountry(rec.country, language).toLowerCase();
        const inName = rec.name.toLowerCase().includes(q) || rec.normalizedName.includes(q) || locName.includes(q);
        const inCountry = rec.country.toLowerCase().includes(q) || locCountry.includes(q);
        const inRiwayah = rec.mushafs.some(
          m =>
            m.name.toLowerCase().includes(q) ||
            m.imamName.toLowerCase().includes(q) ||
            m.rawiName.toLowerCase().includes(q) ||
            getLocalizedRiwayahName(m.name, language).toLowerCase().includes(q)
        );
        return inName || inCountry || inRiwayah;
      }
      return true;
    });
  }, [recitersCatalog, activeTab, selectedImamId, selectedRawiFilter, searchQuery, language]);

  // Filtered Surahs for Stage 3
  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || activeStage !== 'surahs') return SURAHS_LIST;
    return SURAHS_LIST.filter(
      s =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number).includes(q)
    );
  }, [searchQuery, activeStage]);

  // Set of available surah numbers for the currently selected Mushaf
  const availableSurahSet = useMemo(() => {
    if (!selectedMushaf) return new Set<number>();
    return new Set<number>(selectedMushaf.surahNumbers);
  }, [selectedMushaf]);

  // Live Sync Handler
  const handleSyncFromSource = async () => {
    setIsSyncing(true);
    const result = await syncRecitersFromMp3QuranApi();
    setRecitersCatalog(result.reciters);
    setAuditReport(result.report);
    setIsSyncing(false);
  };

  // Stage 1 -> Stage 2/3 handler when clicking a Reciter
  const handleSelectReciter = (reciter: FullReciterItem) => {
    setSelectedReciter(reciter);
    setSearchQuery('');

    // If a Riwayah filter is active, preselect the matching mushaf; otherwise default to first mushaf
    const matchingMushaf =
      selectedRawiFilter !== 'all'
        ? reciter.mushafs.find(
            m => m.name === selectedRawiFilter || m.rawiId === selectedRawiFilter || m.shortRiwayah === selectedRawiFilter
          ) || reciter.mushafs[0]
        : reciter.mushafs[0];

    setSelectedMushaf(matchingMushaf || null);
    // If the reciter has multiple riwayahs, show Stage 2 (Riwayahs selection) first so user picks the exact riwayah;
    // if only 1 riwayah, open Stage 3 (Surahs) with the Stage 2 Riwayah card clearly shown at the top.
    if (reciter.mushafs.length > 1) {
      setActiveStage('riwayahs');
    } else {
      setActiveStage('surahs');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Stage 2 -> Stage 3 handler when clicking a Riwayah/Mushaf
  const handleSelectMushaf = (mushaf: ReciterMushafItem) => {
    setSelectedMushaf(mushaf);
    setActiveStage('surahs');
    setSearchQuery('');
  };

  // Play Surah Audio
  const handlePlaySurah = (surah: SurahMeta) => {
    if (!selectedReciter || !selectedMushaf) return;
    if (!availableSurahSet.has(surah.number)) return;

    setSelectedSurahMeta(surah);
    const displayReciterLabel = `${selectedReciter.name} (${selectedMushaf.shortRiwayah})`;
    const isSameTrack =
      currentlyPlayingSurah === surah.number &&
      (currentlyPlayingReciterName === displayReciterLabel || currentlyPlayingReciterName === selectedReciter.name);

    if (isSameTrack && onTogglePlay && !audioError) {
      onTogglePlay();
      return;
    }

    const audioUrl = getSurahAudioUrl(selectedMushaf.server, surah.number);
    const session: LastPlayedSession = {
      reciterId: selectedReciter.id,
      reciterName: selectedReciter.name,
      mushafId: selectedMushaf.id,
      mushafName: selectedMushaf.name,
      surahNumber: surah.number,
      surahName: surah.name,
      audioUrl
    };
    setLastSession(session);
    try {
      localStorage.setItem('rooh_library_last_session_v1', JSON.stringify(session));
    } catch {
      // ignore
    }

    onPlaySurahAudio(surah.number, surah.name, displayReciterLabel, audioUrl);
  };

  // Resume from last position
  const handleResumeLastSession = () => {
    if (lastSession) {
      const foundReciter = recitersCatalog.find(r => r.id === lastSession.reciterId) || recitersCatalog[0];
      const foundMushaf =
        foundReciter.mushafs.find(m => m.id === lastSession.mushafId) || foundReciter.mushafs[0];
      const foundSurah = SURAHS_LIST.find(s => s.number === lastSession.surahNumber) || SURAHS_LIST[0];

      setSelectedReciter(foundReciter);
      setSelectedMushaf(foundMushaf);
      setSelectedSurahMeta(foundSurah);
      setActiveStage('surahs');
      onPlaySurahAudio(
        foundSurah.number,
        foundSurah.name,
        `${foundReciter.name} (${foundMushaf.shortRiwayah})`,
        lastSession.audioUrl
      );
    } else if (recitersCatalog.length > 0) {
      const firstRec = recitersCatalog[0];
      const firstMushaf = firstRec.mushafs[0];
      const fatihah = SURAHS_LIST[0];
      setSelectedReciter(firstRec);
      setSelectedMushaf(firstMushaf);
      setSelectedSurahMeta(fatihah);
      setActiveStage('surahs');
      const url = getSurahAudioUrl(firstMushaf.server, 1);
      onPlaySurahAudio(1, fatihah.name, `${firstRec.name} (${firstMushaf.shortRiwayah})`, url);
    }
  };

  // Next / Prev Surah in active Mushaf
  const handleStepSurah = (direction: 1 | -1) => {
    if (!selectedReciter || !selectedMushaf) return;
    const currentNum = selectedSurahMeta?.number || currentlyPlayingSurah || 1;
    const list = selectedMushaf.surahNumbers;
    if (list.length === 0) return;
    const idx = list.indexOf(currentNum);
    const nextIdx = idx === -1 ? 0 : (idx + direction + list.length) % list.length;
    const nextSurahNum = list[nextIdx];
    const nextSurah = SURAHS_LIST.find(s => s.number === nextSurahNum);
    if (nextSurah) {
      handlePlaySurah(nextSurah);
    }
  };

  // Toggle Favorite for current selected surah
  const currentActiveSurah = useMemo(() => {
    if (selectedSurahMeta) return selectedSurahMeta;
    if (currentlyPlayingSurah) {
      return SURAHS_LIST.find(s => s.number === currentlyPlayingSurah) || null;
    }
    return null;
  }, [selectedSurahMeta, currentlyPlayingSurah]);

  const currentTrackFavKey =
    selectedReciter && selectedMushaf && currentActiveSurah
      ? `${selectedReciter.id}_${selectedMushaf.id}_${currentActiveSurah.number}`
      : null;

  const isCurrentTrackFav = useMemo(() => {
    if (!currentTrackFavKey) return false;
    return favoritesList.some(f => f.key === currentTrackFavKey);
  }, [favoritesList, currentTrackFavKey]);

  const handleToggleCurrentFavorite = () => {
    if (!selectedReciter || !selectedMushaf || !currentActiveSurah) return;
    const key = `${selectedReciter.id}_${selectedMushaf.id}_${currentActiveSurah.number}`;
    const exists = favoritesList.some(f => f.key === key);
    if (exists) {
      setFavoritesList(prev => prev.filter(f => f.key !== key));
    } else {
      const audioUrl = getSurahAudioUrl(selectedMushaf.server, currentActiveSurah.number);
      setFavoritesList(prev => [
        {
          key,
          reciterId: selectedReciter.id,
          reciterName: selectedReciter.name,
          mushafId: selectedMushaf.id,
          mushafName: selectedMushaf.name,
          surahNumber: currentActiveSurah.number,
          surahName: currentActiveSurah.name,
          audioUrl
        },
        ...prev
      ]);
    }
  };

  return (
    <div className="space-y-4 pb-28 pt-2">
      {/* 1. Top Library Header Bar */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border shadow-sm flex items-center justify-between gap-3 ${
          isLight
            ? 'bg-gradient-to-br from-[#fdfcf8] via-[#faf6ed] to-[#f4ede0] border-[#e2dac9] shadow-stone-200/50'
            : 'bg-gradient-to-br from-[#161b18] via-[#131815] to-[#111513] border-white/[0.08]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {selectedReciter && (
            <button
              type="button"
              onClick={() => {
                if (activeStage === 'surahs' && selectedReciter.mushafs.length > 1) {
                  setActiveStage('riwayahs');
                } else {
                  setSelectedReciter(null);
                  setSelectedMushaf(null);
                  setActiveStage('reciters');
                }
              }}
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                isLight
                  ? 'bg-amber-100 hover:bg-amber-200/80 border-amber-300 text-amber-900'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
              }`}
              title="العودة للقائمة السابقة"
            >
              {isRtl ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
          )}
          <div className="min-w-0">
            <h2 className={`font-extrabold text-base sm:text-xl truncate ${isLight ? 'text-stone-900' : 'text-amber-100'}`}>
              المكتبة الصوتية للقرآن الكريم
            </h2>
            <p className={`text-[11px] sm:text-xs truncate mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              {auditReport.importedRecitersCount} قارئاً · {auditReport.totalMushafsCount} مصحفاً ورواية ·{' '}
              {auditReport.distinctRiwayahsCount} رواية · {auditReport.importedRecitersCount} لديهم تسجيلات
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAuditReportModal(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
              showAuditReportModal
                ? isLight
                  ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                  : 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : isLight
                ? 'bg-white hover:bg-amber-50 border-stone-200 text-stone-800 shadow-2xs'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-200'
            }`}
            title="التقرير الإداري للاستيراد والتحقق"
          >
            <ShieldCheck className={`w-4 h-4 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
            <span className="hidden sm:inline">تقرير الاستيراد</span>
          </button>

          <button
            type="button"
            onClick={handleSyncFromSource}
            disabled={isSyncing}
            className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-all cursor-pointer ${
              isLight
                ? 'bg-white hover:bg-amber-50 border-stone-200 text-amber-800 shadow-2xs'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-300'
            }`}
            title="مزامنة وتحديث القائمة الكاملة من المصدر الرسمي"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-emerald-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Collapsible Admin Verification Report Panel */}
      {showAuditReportModal && (
        <div
          className={`p-5 rounded-3xl border shadow-2xl space-y-4 animate-fadeIn ${
            isLight
              ? 'bg-gradient-to-br from-emerald-50/90 via-white to-[#faf6ee] border-emerald-300 shadow-stone-200/70'
              : 'bg-gradient-to-br from-emerald-950/50 via-[#121614] to-[#0d100f] border-emerald-500/35'
          }`}
        >
          <div
            className={`flex items-center justify-between border-b pb-3 ${
              isLight ? 'border-emerald-200' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className={`w-5 h-5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
              <div>
                <h3 className={`font-extrabold text-sm sm:text-base ${isLight ? 'text-emerald-950' : 'text-emerald-200'}`}>
                  التقرير الإداري للاستيراد والتحقق النهائي — Mp3Quran.net
                </h3>
                <p className={`text-[11px] ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                  تم فحص القراء الـ 45 السابقين ومقارنتهم بقاعدة البيانات الكاملة وتوحيد الأسماء ومنع التكرارات
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAuditReportModal(false)}
              className={`p-1.5 rounded-xl cursor-pointer ${
                isLight
                  ? 'bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className={`${isLight ? 'text-stone-600' : 'text-neutral-400'} text-[11px]`}>إجمالي السجلات في المصدر</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                {auditReport.sourceTotalRawEntries} سجلاً
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>شاملاً تعدد الروايات الخام</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-500/10 border-emerald-500/30'
              }`}
            >
              <div className={`${isLight ? 'text-emerald-800' : 'text-emerald-300'} text-[11px]`}>القراء المستوردون بنجاح</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
                {auditReport.importedRecitersCount} قارئاً فريداً
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-emerald-700/80' : 'text-emerald-200/70'}`}>بدون أي تكرار لأي قارئ</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className={`${isLight ? 'text-amber-800' : 'text-amber-300'} text-[11px]`}>التكرارات التي تم منعها</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                {auditReport.preventedDuplicatesCount} تكراراً
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-amber-800/80' : 'text-amber-200/70'}`}>تم دمج رواياتهم تحت القارئ الأصلي</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className={`${isLight ? 'text-stone-600' : 'text-neutral-400'} text-[11px]`}>إجمالي المصاحف والروايات</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-cyan-800' : 'text-cyan-300'}`}>
                {auditReport.totalMushafsCount} مصحفاً ({auditReport.distinctRiwayahsCount} رواية)
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>مرتبطة بشجرة القراءات العشر</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className={`${isLight ? 'text-stone-600' : 'text-neutral-400'} text-[11px]`}>إجمالي التسجيلات الصوتية</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
                {auditReport.totalAudioRecordingsCount.toLocaleString('en-US')} سورة صوتية
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>مربوطة مباشرة بخوادم المصدر</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-500/10 border-emerald-500/30'
              }`}
            >
              <div className={`${isLight ? 'text-emerald-800' : 'text-emerald-300'} text-[11px]`}>قراء اكتملت لديهم 114 سورة</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
                {auditReport.complete114RecitersCount} قارئاً
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-emerald-700/80' : 'text-emerald-200/70'}`}>مصحف كامل متوفر (114 سورة)</div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className={`${isLight ? 'text-amber-800' : 'text-amber-300'} text-[11px]`}>قراء بتسجيلات جزئية موثقة</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                {auditReport.partialRecitersCount} قارئاً
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-amber-800/80' : 'text-amber-200/70'}`}>
                إجمالي السور غير المسجلة بالمصدر: {auditReport.missingSurahRecordingsCount.toLocaleString('en-US')}
              </div>
            </div>

            <div
              className={`p-3 rounded-2xl border ${
                isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className={`${isLight ? 'text-stone-600' : 'text-neutral-400'} text-[11px]`}>الروابط المعطلة</div>
              <div className={`font-mono font-extrabold text-base sm:text-lg mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                {auditReport.brokenLinksCount} رابط معطل
              </div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>جميع الخوادم الصوتية مفعّلة</div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Top Hero / Active Player Card */}
      {!selectedReciter ? (
        <div
          className={`p-6 rounded-3xl border text-center space-y-3.5 shadow-sm ${
            isLight
              ? 'bg-gradient-to-b from-[#fdfcf8] to-[#faf6ed] border-[#e2dac9] shadow-stone-200/40'
              : 'bg-gradient-to-b from-[#171d1a] to-[#131815] border-white/[0.08]'
          }`}
        >
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto ${
              isLight
                ? 'bg-amber-100/80 border-amber-300 text-amber-800'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            <Headphones className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className={`font-extrabold text-base sm:text-lg ${isLight ? 'text-stone-900' : 'text-amber-100'}`}>
              اختر قارئاً للبدء
            </h3>
            <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              اضغط على القارئ ثم اختر المصحف والرواية ثم السورة — ويبدأ التشغيل من خادم المصدر مباشرة دون تخزين شيء في التطبيق.
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleResumeLastSession}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-300/80 text-emerald-900 shadow-2xs'
                  : 'bg-emerald-950/40 hover:bg-emerald-900/50 border-emerald-500/30 text-emerald-200'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {lastSession
                  ? `متابعة الاستماع: سورة ${lastSession.surahName} — ${lastSession.reciterName}`
                  : 'متابعة الاستماع من آخر موضع'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`p-5 sm:p-6 rounded-3xl border text-center space-y-4 shadow-sm ${
            isLight
              ? 'bg-gradient-to-b from-[#fdfcf8] to-[#faf6ed] border-[#e2dac9] shadow-stone-200/40'
              : 'bg-gradient-to-b from-[#171d1a] to-[#131815] border-white/[0.08]'
          }`}
        >
          <div className="space-y-1">
            <span className={`text-[11px] font-bold ${isLight ? 'text-amber-800' : 'text-amber-400/90'}`}>
              السورة المختارة
            </span>
            <h3 className={`font-extrabold text-lg sm:text-xl ${isLight ? 'text-stone-900' : 'text-amber-100'}`}>
              {currentActiveSurah ? `سورة ${currentActiveSurah.name}` : 'لم يبدأ التشغيل بعد'}
            </h3>
            <p className={`text-xs ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              {selectedMushaf ? `${selectedMushaf.name} — ${selectedMushaf.imamName}` : ''} · {selectedReciter.name}
            </p>
          </div>

          {/* Transport Controls (Next / Play-Pause / Prev) */}
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => handleStepSurah(1)}
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                isLight
                  ? 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-700 hover:text-stone-950'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
              }`}
              title="السورة التالية"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (currentActiveSurah) {
                  handlePlaySurah(currentActiveSurah);
                } else if (selectedMushaf && selectedMushaf.surahNumbers.length > 0) {
                  const firstNum = selectedMushaf.surahNumbers[0];
                  const firstSurah = SURAHS_LIST.find(s => s.number === firstNum) || SURAHS_LIST[0];
                  handlePlaySurah(firstSurah);
                }
              }}
              className="w-14 h-14 rounded-full bg-gradient-to-br from-[#3d7259] to-[#2c5240] hover:from-[#4f8c70] hover:to-[#325c49] text-white shadow-md shadow-emerald-950/25 border border-emerald-400/25 flex items-center justify-center transition-all cursor-pointer"
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            >
              {isLoadingAudio ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : isPlaying && currentActiveSurah ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleStepSurah(-1)}
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                isLight
                  ? 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-700 hover:text-stone-950'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
              }`}
              title="السورة السابقة"
            >
              <SkipBack className="w-4 h-4" />
            </button>
          </div>

          {/* Favorite & Download Buttons Row */}
          <div className="flex items-center justify-center gap-3 pt-1 flex-wrap">
            <button
              type="button"
              onClick={handleToggleCurrentFavorite}
              disabled={!currentActiveSurah}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                isCurrentTrackFav
                  ? isLight
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : isLight
                  ? 'bg-white hover:bg-stone-100 border-stone-300 text-stone-700'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isCurrentTrackFav ? 'fill-current text-rose-500' : ''}`} />
              <span>{isCurrentTrackFav ? 'محفوظة في المفضلة' : 'أضف للمفضلة'}</span>
            </button>

            {selectedMushaf && currentActiveSurah ? (
              <a
                href={getSurahAudioUrl(selectedMushaf.server, currentActiveSurah.number)}
                target="_blank"
                rel="noopener noreferrer"
                download
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-bold transition-all ${
                  isLight
                    ? 'bg-white hover:bg-stone-100 border-stone-300 text-stone-700 hover:text-stone-950'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل السورة</span>
              </a>
            ) : (
              <span
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-bold opacity-50 ${
                  isLight
                    ? 'bg-stone-100 border-stone-200 text-stone-400'
                    : 'bg-white/5 border-white/10 text-neutral-500'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل السورة</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Audio Error Banner with Retry */}
      {audioError && (
        <div
          className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isLight
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
            <span>{audioError}</span>
          </div>
          {onRetryAudio && (
            <button
              onClick={onRetryAudio}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          )}
        </div>
      )}

      {/* 3. Favorites Section Card (المفضلة) */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border space-y-2.5 ${
          isLight ? 'bg-[#fdfcf8] border-[#e2dac9] shadow-xs' : 'bg-[#161b18] border-white/[0.07]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className={`font-extrabold text-sm ${isLight ? 'text-stone-900' : 'text-amber-200'}`}>المفضلة</span>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
              isLight
                ? 'bg-stone-100 text-stone-700 border-stone-200'
                : 'bg-white/5 text-neutral-400 border-white/10'
            }`}
          >
            {favoritesList.length}
          </span>
        </div>
        {favoritesList.length === 0 ? (
          <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
            أضف السور التي تحب سماعها لتجدها هنا. المفضلة محفوظة على هذا الجهاز.
          </p>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar pt-1">
            {favoritesList.map(fav => (
              <div
                key={fav.key}
                className={`flex items-center gap-2 px-3 py-2 rounded-2xl border shrink-0 text-xs ${
                  isLight
                    ? 'bg-amber-50/70 border-amber-300 text-stone-800'
                    : 'bg-black/40 border-amber-500/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    const rec = recitersCatalog.find(r => r.id === fav.reciterId);
                    const mushaf = rec?.mushafs.find(m => m.id === fav.mushafId) || rec?.mushafs[0];
                    const surah = SURAHS_LIST.find(s => s.number === fav.surahNumber);
                    if (rec && mushaf && surah) {
                      setSelectedReciter(rec);
                      setSelectedMushaf(mushaf);
                      setSelectedSurahMeta(surah);
                      setActiveStage('surahs');
                    }
                    onPlaySurahAudio(fav.surahNumber, fav.surahName, fav.reciterName, fav.audioUrl);
                  }}
                  className="flex items-center gap-2 text-right cursor-pointer"
                >
                  <Play className={`w-3.5 h-3.5 fill-current shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
                  <div>
                    <div className={`font-bold ${isLight ? 'text-stone-900' : 'text-amber-100'}`}>
                      {formatLocalizedSurahLabel(fav.surahNumber, language)}
                    </div>
                    <div className={`text-[10px] ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                      {getLocalizedReciterName(fav.reciterName, language)} · {getLocalizedRiwayahName(fav.mushafName, language)}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFavoritesList(prev => prev.filter(x => x.key !== fav.key))}
                  className="p-1 text-stone-400 hover:text-rose-500 cursor-pointer"
                  title="إزالة من المفضلة"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Main Library Container: 3-Stage Hierarchy (القراء ← الروايات ← السور) */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border space-y-4 ${
          isLight ? 'bg-[#fdfcf8] border-[#e2dac9] shadow-sm' : 'bg-[#161b18] border-white/[0.07]'
        }`}
      >
        {/* Stage Header / Breadcrumb Bar */}
        {!selectedReciter ? (
          <div
            className={`flex items-center justify-between border-b pb-3 ${
              isLight ? 'border-stone-200' : 'border-white/10'
            }`}
          >
            <h3 className={`font-extrabold text-base sm:text-lg ${isLight ? 'text-stone-900' : 'text-amber-100'}`}>
              المرحلة الأولى: القراء
            </h3>
            <span className={`font-mono text-xs sm:text-sm font-bold ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              {filteredReciters.length}/{recitersCatalog.length}
            </span>
          </div>
        ) : (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
              isLight ? 'border-stone-200' : 'border-white/10'
            }`}
          >
            {/* Breadcrumb: القراء > اسم القارئ > الرواية */}
            <div className="flex items-center gap-1.5 text-xs sm:text-sm flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedReciter(null);
                  setSelectedMushaf(null);
                  setActiveStage('reciters');
                  setSearchQuery('');
                }}
                className={`font-bold transition-colors cursor-pointer ${
                  isLight ? 'text-stone-500 hover:text-amber-800' : 'text-neutral-400 hover:text-amber-300'
                }`}
              >
                القراء
              </button>
              <ChevronLeft className={`w-3.5 h-3.5 ${isLight ? 'text-stone-400' : 'text-neutral-500'}`} />
              <button
                type="button"
                onClick={() => setActiveStage('riwayahs')}
                className={`font-bold transition-colors cursor-pointer ${
                  activeStage === 'riwayahs'
                    ? isLight
                      ? 'text-amber-800'
                      : 'text-amber-300'
                    : isLight
                    ? 'text-stone-800 hover:text-amber-800'
                    : 'text-neutral-300 hover:text-amber-200'
                }`}
              >
                {getLocalizedReciterName(selectedReciter.name, language, selectedReciter.mushafs[0]?.server)}
              </button>
              {selectedMushaf && (
                <>
                  {isRtl ? (
                    <ChevronLeft className={`w-3.5 h-3.5 ${isLight ? 'text-stone-400' : 'text-neutral-500'}`} />
                  ) : (
                    <ChevronRight className={`w-3.5 h-3.5 ${isLight ? 'text-stone-400' : 'text-neutral-500'}`} />
                  )}
                  <span className={`font-extrabold ${isLight ? 'text-[#325c49]' : 'text-[#84b89c]'}`}>
                    {getLocalizedRiwayahName(selectedMushaf.name, language)}
                  </span>
                </>
              )}
            </div>

            <span className={`text-xs font-mono font-bold ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              {selectedMushaf ? `${selectedMushaf.surahTotal} سورة` : `${selectedReciter.mushafs.length} روايات`}
            </span>
          </div>
        )}

        {/* Search Input */}
        <div className="relative" dir={getLanguageDir(language)}>
          <Search
            className={`w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
              isLight ? 'text-stone-400' : 'text-neutral-400'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={
              !selectedReciter
                ? 'ابحث باسم القارئ أو الدولة أو الرواية أو السورة...'
                : 'ابحث باسم السورة أو رقمها (مثل: الفاتحة، البقرة، الملك)...'
            }
            className={`w-full ps-10 pe-8 py-3 rounded-2xl border text-xs sm:text-sm focus:outline-none ${
              isLight
                ? 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-amber-500'
                : 'bg-black/40 border-white/10 text-neutral-100 placeholder:text-neutral-500 focus:border-amber-500/40'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`absolute end-3 top-1/2 -translate-y-1/2 cursor-pointer ${
                isLight ? 'text-stone-400 hover:text-stone-800' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STAGE 1: RECITERS LIST + 3 FILTER TABS + 10 QIRA'AT TREE */}
        {!selectedReciter && (
          <>
            {/* 3 Segmented Filter Tabs */}
            <div
              className={`grid grid-cols-3 gap-2 p-1.5 rounded-2xl border text-xs ${
                isLight ? 'bg-stone-100 border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSelectedImamId(null);
                  setSelectedRawiFilter('all');
                }}
                className={`py-2.5 px-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeTab === 'all' && selectedRawiFilter === 'all' && !selectedImamId
                    ? 'bg-[#3d7259] text-white shadow-sm'
                    : isLight
                    ? 'text-stone-700 hover:text-stone-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>كل القراء</span>
                <span className="font-mono text-[11px] opacity-85">{recitersCatalog.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('has_recordings');
                }}
                className={`py-2.5 px-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeTab === 'has_recordings'
                    ? 'bg-[#3d7259] text-white shadow-sm'
                    : isLight
                    ? 'text-stone-700 hover:text-stone-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>لديهم تسجيلات</span>
                <span className="font-mono text-[11px] opacity-85">{recitersCatalog.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'riwayah_picker' ? 'all' : 'riwayah_picker')}
                className={`py-2.5 px-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeTab === 'riwayah_picker' || selectedRawiFilter !== 'all' || selectedImamId
                    ? 'bg-[#3d7259] text-white shadow-sm'
                    : isLight
                    ? 'text-stone-700 hover:text-stone-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>اختر الرواية</span>
                <span className="font-mono text-[11px] opacity-85">{auditReport.distinctRiwayahsCount}</span>
              </button>
            </div>

            {/* Qira'at & Riwayahs Tree Drawer */}
            {activeTab === 'riwayah_picker' && (
              <div
                className={`p-4 rounded-2xl border space-y-4 animate-fadeIn ${
                  isLight ? 'bg-amber-50/40 border-amber-300/80' : 'bg-black/40 border-amber-500/20'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className={`font-extrabold text-xs sm:text-sm ${isLight ? 'text-stone-900' : 'text-amber-200'}`}>
                      شجرة القراءات العشر — الإمام ← الراوي
                    </h4>
                    {(selectedImamId || selectedRawiFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedImamId(null);
                          setSelectedRawiFilter('all');
                        }}
                        className={`text-[11px] underline cursor-pointer font-bold ${
                          isLight ? 'text-rose-700' : 'text-rose-300'
                        }`}
                      >
                        إعادة ضبط التصفية
                      </button>
                    )}
                  </div>

                  {/* 10 Canonical Imams Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {QIRAAT_TREE.map(school => {
                      const isImamSelected = selectedImamId === school.id;
                      return (
                        <button
                          key={school.id}
                          type="button"
                          onClick={() => {
                            setSelectedImamId(isImamSelected ? null : school.id);
                            setSelectedRawiFilter('all');
                          }}
                          className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                            isImamSelected
                              ? isLight
                                ? 'bg-amber-100 border-amber-500 text-amber-950 shadow-xs'
                                : 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-sm'
                              : isLight
                              ? 'bg-white hover:bg-stone-50 border-stone-200 text-stone-800'
                              : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-200'
                          }`}
                        >
                          <div className="font-extrabold text-xs sm:text-sm">{school.name}</div>
                          <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>
                            {school.period} · {school.riwayahs.length} روايتان
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* If an Imam is selected, show his Rawis */}
                  {selectedImamId && (
                    <div
                      className={`p-3 rounded-xl border space-y-2 ${
                        isLight ? 'bg-amber-100/60 border-amber-300' : 'bg-amber-500/10 border-amber-500/30'
                      }`}
                    >
                      {(() => {
                        const school = QIRAAT_TREE.find(s => s.id === selectedImamId);
                        if (!school) return null;
                        return (
                          <>
                            <div className={`text-xs font-bold ${isLight ? 'text-amber-950' : 'text-amber-200'}`}>
                              {school.name} ← اختر الراوي:
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {school.riwayahs.map(rawi => {
                                const active = selectedRawiFilter === rawi.id;
                                return (
                                  <button
                                    key={rawi.id}
                                    type="button"
                                    onClick={() => setSelectedRawiFilter(active ? 'all' : rawi.id)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                      active
                                        ? 'bg-amber-500 text-stone-950 border-amber-400'
                                        : isLight
                                        ? 'bg-white text-stone-800 border-amber-300 hover:bg-amber-50'
                                        : 'bg-black/40 text-amber-100 border-white/15 hover:bg-white/10'
                                    }`}
                                  >
                                    {rawi.name}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Available Riwayahs in Source Chips */}
                <div className={`space-y-2 pt-2 border-t ${isLight ? 'border-amber-200' : 'border-white/10'}`}>
                  <h4 className={`font-bold text-xs ${isLight ? 'text-stone-800' : 'text-neutral-300'}`}>
                    الروايات المتوفرة في المصدر
                  </h4>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setSelectedRawiFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 transition-all cursor-pointer ${
                        selectedRawiFilter === 'all'
                          ? 'bg-[#3d7259] text-white border-emerald-400/35'
                          : isLight
                          ? 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                          : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      الكل ({auditReport.totalMushafsCount})
                    </button>
                    {riwayahDistribution.map(item => {
                      const active = selectedRawiFilter === item.name;
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => setSelectedRawiFilter(active ? 'all' : item.name)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#3d7259] text-white border-emerald-400/35'
                              : isLight
                              ? 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                              : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {item.name} ({item.count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Stage 1 Reciters Cards List */}
            <div className="space-y-2.5">
              {filteredReciters.map(reciter => {
                const displayName = getLocalizedReciterName(reciter.name, language, reciter.mushafs[0]?.server);
                const displayCountry = getLocalizedReciterCountry(reciter.country, language);
                const displayStatus = getLocalizedReciterStatus(reciter.hasCompleteMushaf, reciter.maxSurahCount, language);
                const displayLetter = language === 'ar' || language === 'ku' ? reciter.letter : (displayName.trim()[0] || 'Q').toUpperCase();
                return (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => handleSelectReciter(reciter)}
                  className={`w-full p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 text-start group cursor-pointer ${
                    isLight
                      ? 'bg-[#fffdf9] hover:bg-amber-50/50 border-stone-200 hover:border-amber-400 shadow-2xs'
                      : 'bg-black/35 hover:bg-white/[0.06] border-white/10 hover:border-amber-500/30'
                  }`}
                >
                  {/* Directional Chevron */}
                  {isRtl ? (
                    <ChevronLeft
                      className={`w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5 ${
                        isLight
                          ? 'text-stone-400 group-hover:text-amber-700'
                          : 'text-neutral-500 group-hover:text-amber-300'
                      }`}
                    />
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        isLight
                          ? 'text-stone-400 group-hover:text-amber-700'
                          : 'text-neutral-500 group-hover:text-amber-300'
                      }`}
                    />
                  )}

                  {/* Center Reciter Info */}
                  <div className="flex-1 min-w-0">
                    <h4
                      className={`font-extrabold text-sm sm:text-base transition-colors ${
                        isLight
                          ? 'text-stone-900 group-hover:text-amber-900'
                          : 'text-neutral-100 group-hover:text-amber-200'
                      }`}
                    >
                      {displayName}
                    </h4>
                    <p className={`text-xs mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                      {displayCountry}
                      {reciter.mushafs.length > 1
                        ? language === 'en'
                          ? ` · ${reciter.mushafs.length} Mushafs`
                          : language === 'tr'
                          ? ` · ${reciter.mushafs.length} Mushaf`
                          : language === 'ku'
                          ? ` · ${reciter.mushafs.length} موصحەف`
                          : ` · ${reciter.mushafs.length} مصاحف`
                        : ''}
                    </p>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-block text-[11px] font-bold px-3 py-0.5 rounded-full border ${
                          reciter.hasCompleteMushaf
                            ? isLight
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : isLight
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {displayStatus}
                      </span>
                    </div>
                  </div>

                  {/* Letter Badge */}
                  <div
                    className={`w-11 h-11 rounded-full border flex items-center justify-center font-extrabold text-sm shrink-0 ${
                      isLight
                        ? 'bg-amber-100/80 border-amber-300 text-amber-900'
                        : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                    }`}
                  >
                    {displayLetter}
                  </div>
                </button>
                );
              })}
            </div>
          </>
        )}

        {/* STAGE 2: RIWAYAHS FOR SELECTED RECITER */}
        {selectedReciter && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4
                className={`font-extrabold text-xs sm:text-sm flex items-center gap-1.5 ${
                  isLight ? 'text-stone-900' : 'text-amber-200'
                }`}
              >
                <Layers className={`w-4 h-4 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
                <span>المرحلة الثانية: الروايات والمصاحف المتاحة للقارئ ({selectedReciter.mushafs.length})</span>
              </h4>
              {selectedReciter.mushafs.length > 1 && activeStage === 'surahs' && (
                <button
                  type="button"
                  onClick={() => setActiveStage('riwayahs')}
                  className={`text-xs underline cursor-pointer font-bold ${
                    isLight ? 'text-amber-800' : 'text-amber-300'
                  }`}
                >
                  تغيير الرواية
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedReciter.mushafs.map(mushaf => {
                const isSelectedMushaf = selectedMushaf?.id === mushaf.id;
                return (
                  <button
                    key={mushaf.id}
                    type="button"
                    onClick={() => handleSelectMushaf(mushaf)}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelectedMushaf
                        ? isLight
                          ? 'bg-emerald-50/70 border-[#3d7259] text-stone-900 shadow-sm'
                          : 'bg-[#3d7259]/20 border-[#6ca888] text-amber-100 shadow-sm'
                        : isLight
                        ? 'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-800'
                        : 'bg-black/40 hover:bg-white/5 border-white/10 text-neutral-300'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div
                        className={`font-extrabold text-xs sm:text-sm truncate ${
                          isLight ? 'text-stone-900' : 'text-amber-100'
                        }`}
                      >
                        {mushaf.name}
                      </div>
                      <div className={`text-[11px] ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                        {mushaf.imamName} ← {mushaf.rawiName}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          isLight ? 'text-emerald-700' : 'text-emerald-300'
                        }`}
                      >
                        {mushaf.surahTotal} سورة متوفرة بصوت {selectedReciter.name}
                      </div>
                    </div>

                    <div
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                        isSelectedMushaf
                          ? 'bg-[#3d7259] text-white'
                          : isLight
                          ? 'bg-white text-stone-700 border border-stone-200'
                          : 'bg-white/5 text-neutral-400 border border-white/10'
                      }`}
                    >
                      {isSelectedMushaf ? 'الرواية المختارة' : 'اختيار الرواية'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 3: 114 SURAHS IN ORDER FROM AL-FATIHAH TO AN-NAS */}
        {selectedReciter && selectedMushaf && (
          <div className={`space-y-3 pt-2 border-t ${isLight ? 'border-stone-200' : 'border-white/10'}`}>
            <div className="flex items-center justify-between">
              <h4
                className={`font-extrabold text-xs sm:text-sm flex items-center gap-1.5 ${
                  isLight ? 'text-stone-900' : 'text-amber-200'
                }`}
              >
                <BookOpen className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`} />
                <span>المرحلة الثالثة: سور القرآن الكريم (من الفاتحة إلى الناس)</span>
              </h4>
              <span className={`text-xs ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                متاح {selectedMushaf.surahTotal} من 114 سورة
              </span>
            </div>

            {/* 2-Column Surahs Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredSurahs.map(surah => {
                const isAvailable = availableSurahSet.has(surah.number);
                const isThisPlaying =
                  currentlyPlayingSurah === surah.number &&
                  (currentlyPlayingReciterName?.includes(selectedReciter.name) ?? false);

                return (
                  <button
                    key={surah.number}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handlePlaySurah(surah)}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-2 ${
                      !isAvailable
                        ? isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-400 opacity-55 cursor-not-allowed'
                          : 'bg-black/20 border-white/5 text-neutral-600 opacity-45 cursor-not-allowed'
                        : isThisPlaying
                        ? isLight
                          ? 'bg-emerald-50/80 border-[#3d7259] text-stone-900 shadow-sm cursor-pointer'
                          : 'bg-[#3d7259]/25 border-[#6ca888] text-amber-100 shadow-sm cursor-pointer'
                        : isLight
                        ? 'bg-[#fffdf9] hover:bg-amber-50/50 border-stone-200 hover:border-amber-400 text-stone-900 cursor-pointer shadow-2xs'
                        : 'bg-black/35 hover:bg-white/[0.07] border-white/10 hover:border-amber-500/30 text-neutral-100 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl font-mono text-xs font-extrabold flex items-center justify-center shrink-0 border ${
                          isThisPlaying
                            ? 'bg-[#3d7259] text-white border-emerald-400/35'
                            : isLight
                            ? 'bg-amber-100/80 text-amber-900 border-amber-300'
                            : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                        }`}
                      >
                        {surah.number}
                      </span>
                      <div className="truncate">
                        <div className="font-bold text-xs sm:text-sm truncate">{surah.name}</div>
                        {!isAvailable && (
                          <div className={`text-[10px] ${isLight ? 'text-stone-400' : 'text-neutral-500'}`}>غير مسجلة</div>
                        )}
                      </div>
                    </div>

                    {isAvailable && (
                      <div className="shrink-0">
                        {isThisPlaying && isPlaying ? (
                          <Volume2 className={`w-4 h-4 animate-pulse ${isLight ? 'text-[#325c49]' : 'text-emerald-300'}`} />
                        ) : (
                          <Play className={`w-3.5 h-3.5 ${isLight ? 'text-stone-400' : 'text-neutral-500'}`} />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 5. Official Source Attribution Footer Card */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border space-y-1.5 text-xs leading-relaxed ${
          isLight
            ? 'bg-[#fdfcf8] border-[#e2dac9] text-stone-600 shadow-xs'
            : 'bg-[#161b18] border-white/[0.07] text-neutral-400'
        }`}
      >
        <div className={`font-bold ${isLight ? 'text-stone-900' : 'text-neutral-200'}`}>
          المصدر الصوتي والفهرس:{' '}
          <a
            href="https://www.mp3quran.net/ar"
            target="_blank"
            rel="noopener noreferrer"
            className={`underline ${isLight ? 'text-[#325c49] hover:text-amber-800' : 'text-[#84b89c] hover:text-amber-300'}`}
          >
            MP3 Quran
          </a>
        </div>
        <div className={`font-medium ${isLight ? 'text-stone-700' : 'text-neutral-300'}`}>
          نسأل الله أن يجزي القائمين على هذا العمل خير الجزاء
        </div>
        <p className={`text-[11px] ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>
          التسجيلات تُشغّل من خوادم المصدر ولا تُنسخ إلى تخزين التطبيق. ذكر المصدر هنا لا يعني أن الموقع مالك لهذا التطبيق أو شريك رسمي فيه.
        </p>
      </div>
    </div>
  );
};
