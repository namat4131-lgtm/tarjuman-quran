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
  Layers,
  Wifi,
  WifiOff,
  Trash2,
  Clock,
  HardDrive
} from 'lucide-react';
import {
  FULL_RECITERS_CATALOG,
  LIBRARY_AUDIT_REPORT,
  QIRAAT_TREE,
  RECITERS_LIST,
  FullReciterItem,
  ReciterMushafItem,
  LibraryAuditReport,
  getSurahAudioUrl,
  pickDefaultMushaf,
  normalizeArabicReciterName,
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
import {
  CachedSurahAudioRecord,
  EXPIRY_DAYS,
  buildCacheKey,
  deleteCachedSurahAudio,
  downloadSurahFor10Days,
  formatExpiryDateAr,
  getPlayableSurahAudioUrl,
  getRemainingDays,
  loadValidCachedSurahs
} from '../utils/reciterAudioCache';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';
import { loadHafsMushaf, getHafsSurahAyahs } from '../utils/quranWsHafsLoader';
import {
  prefetchMp3QuranTimingReads,
  getSurahAyahTimings,
  findAyahAtTime,
  findEstimatedAyahFraction,
  findEstimatedAyahAtProgress,
  SurahAyahTiming
} from '../utils/mp3QuranTimings';

interface RecitersViewProps {
  onPlaySurahAudio: (
    surahNumber: number,
    surahName: string,
    reciterName: string,
    audioUrl: string,
    opts?: { startTimeSeconds?: number; startTimeFraction?: number }
  ) => void;
  onUpdateActiveReciter?: (
    reciterName: string,
    surahNumber?: number,
    surahName?: string,
    newUrl?: string
  ) => void;
  hasActiveFloatingAudio?: boolean;
  currentlyPlayingSurah?: number | null;
  currentlyPlayingReciterName?: string;
  isPlaying?: boolean;
  isLoadingAudio?: boolean;
  audioError?: string | null;
  audioProgress?: number;
  audioDuration?: number;
  onSeekAudio?: (seconds: number) => void;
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

const formatPlayerClock = (seconds: number): string => {
  if (isNaN(seconds) || !isFinite(seconds) || seconds <= 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const RecitersView: React.FC<RecitersViewProps> = ({
  onPlaySurahAudio,
  onUpdateActiveReciter,
  hasActiveFloatingAudio = false,
  currentlyPlayingSurah,
  currentlyPlayingReciterName,
  isPlaying = false,
  isLoadingAudio = false,
  audioError = null,
  audioProgress = 0,
  audioDuration = 0,
  onSeekAudio,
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

  // 10-Day Temporary Offline Downloads Cache & Connection State
  const [cachedSurahs, setCachedSurahs] = useState<CachedSurahAudioRecord[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showDownloadsPanel, setShowDownloadsPanel] = useState<boolean>(false);
  const [playbackChoiceSurah, setPlaybackChoiceSurah] = useState<SurahMeta | null>(null);
  const [choiceStartAyah, setChoiceStartAyah] = useState<number>(1);
  const [isDownloadingSurah, setIsDownloadingSurah] = useState<boolean>(false);
  const [downloadStatusMsg, setDownloadStatusMsg] = useState<string | null>(null);
  const [playingFromAyahInfo, setPlayingFromAyahInfo] = useState<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
    totalAyahs: number;
    reciterName: string;
    ayahText?: string;
  } | null>(null);
  const [ayahModePlaying, setAyahModePlaying] = useState<boolean>(false);
  const [ayahModeProgress, setAyahModeProgress] = useState<number>(0);
  const [ayahModeDuration, setAyahModeDuration] = useState<number>(0);
  const [localAudioError, setLocalAudioError] = useState<string | null>(null);
  const [surahVerbatimAyahs, setSurahVerbatimAyahs] = useState<{
    surahNumber: number;
    ayahs: Array<{ ayahNumber: number; text: string }>;
  } | null>(null);
  const [surahTimingsState, setSurahTimingsState] = useState<{
    key: string;
    timings: SurahAyahTiming[] | null;
  } | null>(null);

  useEffect(() => {
    prefetchMp3QuranTimingReads();
  }, []);

  // Sync verbatim Uthmani Ayah text from @quran.ws/text whenever playingFromAyahInfo advances
  useEffect(() => {
    if (!playingFromAyahInfo) return;
    let cancelled = false;
    loadHafsMushaf()
      .then((mushaf) => {
        if (cancelled) return;
        const ayahObj = mushaf.ayah(playingFromAyahInfo.surahNumber, playingFromAyahInfo.ayahNumber);
        const verbatim = ayahObj?.render({ marks: ['waqf', 'sajdah', 'sajdah_line'], ayahMarks: false });
        if (verbatim) {
          setPlayingFromAyahInfo((prev) =>
            prev &&
            prev.surahNumber === playingFromAyahInfo.surahNumber &&
            prev.ayahNumber === playingFromAyahInfo.ayahNumber
              ? { ...prev, ayahText: verbatim }
              : prev
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [playingFromAyahInfo?.surahNumber, playingFromAyahInfo?.ayahNumber]);

  // Preload all verbatim Uthmani Ayahs & Mp3Quran ayah timings for the active player Surah
  const activeSurahNumberForSync =
    playingFromAyahInfo?.surahNumber ||
    (currentlyPlayingSurah ?? null) ||
    selectedSurahMeta?.number ||
    null;

  const activeTimingTarget = useMemo(() => {
    if (!activeSurahNumberForSync) return null;
    if (selectedMushaf && selectedReciter) {
      return {
        server: selectedMushaf.server,
        reciterName: selectedReciter.name
      };
    }
    if (currentlyPlayingReciterName) {
      const clean = currentlyPlayingReciterName.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const matched = recitersCatalog.find(
        (r) => r.name === clean || currentlyPlayingReciterName.includes(r.name)
      );
      const preferredMushaf = matched ? pickDefaultMushaf(matched.mushafs) : undefined;
      if (preferredMushaf && matched) {
        return {
          server: preferredMushaf.server,
          reciterName: matched.name
        };
      }
      return { server: undefined, reciterName: clean };
    }
    return null;
  }, [activeSurahNumberForSync, selectedMushaf, selectedReciter, currentlyPlayingReciterName, recitersCatalog]);

  useEffect(() => {
    if (!activeSurahNumberForSync) return;
    let cancelled = false;
    getHafsSurahAyahs(activeSurahNumberForSync)
      .then((ayahs) => {
        if (!cancelled) {
          setSurahVerbatimAyahs({ surahNumber: activeSurahNumberForSync, ayahs });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeSurahNumberForSync]);

  useEffect(() => {
    if (!activeSurahNumberForSync || !activeTimingTarget) return;
    let cancelled = false;
    const timingKey = `${activeTimingTarget.server || activeTimingTarget.reciterName}:${activeSurahNumberForSync}`;
    getSurahAyahTimings(
      activeTimingTarget.server,
      activeSurahNumberForSync,
      activeTimingTarget.reciterName
    )
      .then((timings) => {
        if (!cancelled) {
          setSurahTimingsState({ key: timingKey, timings });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeSurahNumberForSync, activeTimingTarget]);

  useEffect(() => {
    let active = true;
    loadValidCachedSurahs().then((valid) => {
      if (active) setCachedSurahs(valid);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const cachedSurahsMap = useMemo(() => {
    const map = new Map<string, CachedSurahAudioRecord>();
    for (const item of cachedSurahs) {
      map.set(item.id, item);
    }
    return map;
  }, [cachedSurahs]);

  const resolveEveryAyahFolderForReciter = (
    reciterName: string,
    directFolder?: string,
    mushaf?: ReciterMushafItem | null
  ): string | null => {
    const activeMushaf = mushaf ?? selectedMushaf;
    if (activeMushaf && (activeMushaf.rawiId !== 'hafs' || activeMushaf.style !== 'مرتل')) {
      return null;
    }
    if (directFolder) return directFolder;
    if (selectedReciter?.everyAyahFolder && reciterName.includes(selectedReciter.name)) {
      return selectedReciter.everyAyahFolder;
    }
    const clean = normalizeArabicReciterName(reciterName.replace(/\([^)]*\)/g, ' '));
    if (!clean) return null;
    const matched = RECITERS_LIST.find((r) => {
      if (!r.everyAyahFolder) return false;
      if (r.riwayahId && r.riwayahId !== 'hafs') return false;
      if (r.style !== 'مرتل') return false;
      return normalizeArabicReciterName(r.name) === clean;
    });
    return matched?.everyAyahFolder || null;
  };

  const playReciterFromSelectedAyah = (surah: SurahMeta, startAyah: number, reciterLabel: string): boolean => {
    const safeStart = Math.max(1, Math.min(surah.numberOfAyahs || 1, Math.floor(startAyah || 1)));
    const folder = resolveEveryAyahFolderForReciter(reciterLabel, selectedReciter?.everyAyahFolder, selectedMushaf);
    if (!folder) return false;
    setLocalAudioError(null);
    const playStep = (ayahNum: number) => {
      const s = String(surah.number).padStart(3, '0');
      const a = String(ayahNum).padStart(3, '0');
      const url = `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
      setAyahModeProgress(0);
      setAyahModeDuration(0);
      setPlayingFromAyahInfo({
        surahNumber: surah.number,
        surahName: surah.name,
        ayahNumber: ayahNum,
        totalAyahs: surah.numberOfAyahs,
        reciterName: reciterLabel
      });
      unifiedAudioEngine.playTrack(
        {
          id: `reciters-ayah-${surah.number}-${ayahNum}-${folder}`,
          section: 'reciters',
          title: `سورة ${surah.name} — الآية ${ayahNum}`,
          reciterName: reciterLabel,
          surahOrDhikrName: surah.name,
          trackNumber: surah.number,
          primaryUrl: url
        },
        {
          onPlay: () => {
            setLocalAudioError(null);
            setAyahModePlaying(true);
          },
          onPause: () => setAyahModePlaying(false),
          onLoadedMetadata: (dur) => setAyahModeDuration(dur),
          onTimeUpdate: (cur, dur) => {
            setAyahModeProgress(cur);
            if (dur > 0) setAyahModeDuration(dur);
          },
          onEnded: () => {
            if (ayahNum < surah.numberOfAyahs) {
              playStep(ayahNum + 1);
            } else {
              setAyahModePlaying(false);
              setPlayingFromAyahInfo(null);
            }
          },
          onError: (msg) => {
            setAyahModePlaying(false);
            setPlayingFromAyahInfo(null);
            setLocalAudioError(
              msg || `تعذّر تشغيل الآية ${ayahNum} بصوت ${reciterLabel}. يرجى التحقق من الاتصال وإعادة المحاولة.`
            );
          },
          onSectionPreempted: () => {
            setAyahModePlaying(false);
            setPlayingFromAyahInfo(null);
          }
        }
      );
    };
    playStep(safeStart);
    return true;
  };

  const handleDeleteDownload = async (id: string) => {
    await deleteCachedSurahAudio(id);
    const refreshed = await loadValidCachedSurahs();
    setCachedSurahs(refreshed);
  };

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

  // Sync active mini-player / audio immediately when switching reciter or riwayah
  const syncActivePlaybackWithReciter = (
    reciter: FullReciterItem,
    mushaf: ReciterMushafItem
  ) => {
    setLocalAudioError(null);
    const hasActiveTrack =
      hasActiveFloatingAudio ||
      Boolean(currentlyPlayingSurah) ||
      Boolean(playingFromAyahInfo) ||
      Boolean(unifiedAudioEngine.getActiveTrack());
    if (!hasActiveTrack) return;

    if (!mushaf.surahNumbers || mushaf.surahNumbers.length === 0) {
      unifiedAudioEngine.pause();
      setLocalAudioError(`لا تتوفر تسجيلات متاحة حالياً للقارئ ${reciter.name} (${mushaf.shortRiwayah}).`);
      return;
    }

    const preferredSurahNum =
      playingFromAyahInfo?.surahNumber ||
      currentlyPlayingSurah ||
      selectedSurahMeta?.number ||
      mushaf.surahNumbers[0];

    if (!mushaf.surahNumbers.includes(preferredSurahNum)) {
      const requestedMeta = SURAHS_LIST.find((s) => s.number === preferredSurahNum);
      unifiedAudioEngine.pause();
      setPlayingFromAyahInfo(null);
      setAyahModePlaying(false);
      setLocalAudioError(
        `سورة ${requestedMeta?.name || preferredSurahNum} غير مسجلة في رواية ${reciter.name} (${mushaf.shortRiwayah}). اختر سورة من السور المتوفرة.`
      );
      return;
    }

    const targetSurah = SURAHS_LIST.find((s) => s.number === preferredSurahNum);
    if (!targetSurah) return;

    const newReciterLabel = `${reciter.name} (${mushaf.shortRiwayah})`;
    const newUrl = getSurahAudioUrl(mushaf.server, targetSurah.number);
    setSelectedSurahMeta(targetSurah);

    if (isPlaying || isLoadingAudio || ayahModePlaying) {
      setPlayingFromAyahInfo(null);
      setAyahModePlaying(false);
      onPlaySurahAudio(targetSurah.number, targetSurah.name, newReciterLabel, newUrl);
    } else {
      setPlayingFromAyahInfo(null);
      onUpdateActiveReciter?.(newReciterLabel, targetSurah.number, targetSurah.name, newUrl);
    }
  };

  // Stage 1 -> Stage 2/3 handler when clicking a Reciter
  const handleSelectReciter = (reciter: FullReciterItem) => {
    setSelectedReciter(reciter);
    setSearchQuery('');
    setLocalAudioError(null);

    // If a Riwayah filter is active, preselect the matching mushaf; otherwise default to complete Hafs Murattal
    const matchingMushaf =
      selectedRawiFilter !== 'all'
        ? reciter.mushafs.find(
            m => m.name === selectedRawiFilter || m.rawiId === selectedRawiFilter || m.shortRiwayah === selectedRawiFilter
          ) || pickDefaultMushaf(reciter.mushafs)
        : pickDefaultMushaf(reciter.mushafs);

    setSelectedMushaf(matchingMushaf || null);
    if (matchingMushaf) {
      syncActivePlaybackWithReciter(reciter, matchingMushaf);
    }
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
    if (selectedReciter) {
      syncActivePlaybackWithReciter(selectedReciter, mushaf);
    }
  };

  // Open Playback Choice Modal (Online Stream vs 10-Day Temporary Offline Download)
  const handleSurahClick = (surah: SurahMeta) => {
    if (!selectedReciter || !selectedMushaf) return;
    if (!availableSurahSet.has(surah.number)) return;
    setSelectedSurahMeta(surah);
    let initialStartAyah = 1;
    try {
      const savedLast = localStorage.getItem('tarjuman_mushaf_last_ayah_v1');
      if (savedLast) {
        const parsed = JSON.parse(savedLast);
        if (parsed?.surah === surah.number && parsed?.ayah >= 1 && parsed?.ayah <= surah.numberOfAyahs) {
          initialStartAyah = parsed.ayah;
        }
      }
    } catch {
      // ignore
    }
    setChoiceStartAyah(initialStartAyah);
    setDownloadStatusMsg(null);
    setPlaybackChoiceSurah(surah);
  };

  // Direct Play Surah Audio (online stream or cached offline blob)
  const handlePlaySurah = async (surah: SurahMeta, opts?: { preferOffline?: boolean; startAyah?: number }) => {
    if (!selectedReciter || !selectedMushaf) return;
    if (!availableSurahSet.has(surah.number)) {
      setLocalAudioError(
        `سورة ${surah.name} غير مسجلة حالياً في ${selectedReciter.name} (${selectedMushaf.shortRiwayah}).`
      );
      return;
    }

    setLocalAudioError(null);
    setSelectedSurahMeta(surah);
    const displayReciterLabel = `${selectedReciter.name} (${selectedMushaf.shortRiwayah})`;

    if (opts?.startAyah && opts.startAyah > 1) {
      const startedAyahMode = playReciterFromSelectedAyah(surah, opts.startAyah, displayReciterLabel);
      if (startedAyahMode) {
        setPlaybackChoiceSurah(null);
        return;
      }
    }

    const remoteUrl = getSurahAudioUrl(selectedMushaf.server, surah.number);
    let finalUrl = remoteUrl;
    if (opts?.preferOffline) {
      const resolved = await getPlayableSurahAudioUrl(
        selectedReciter.id,
        selectedMushaf.id,
        surah.number,
        remoteUrl
      );
      finalUrl = resolved.url;
    }

    let startTimeSeconds: number | undefined;
    let startTimeFraction: number | undefined;
    if (opts?.startAyah && opts.startAyah > 1) {
      const timings = await getSurahAyahTimings(
        selectedMushaf.server,
        surah.number,
        selectedReciter.name
      );
      const timing = timings?.find((t) => t.ayah === opts.startAyah);
      if (timing) {
        startTimeSeconds = timing.startSec;
      } else {
        const ayahs = await getHafsSurahAyahs(surah.number);
        startTimeFraction = findEstimatedAyahFraction(ayahs, opts.startAyah);
      }
    }

    const session: LastPlayedSession = {
      reciterId: selectedReciter.id,
      reciterName: selectedReciter.name,
      mushafId: selectedMushaf.id,
      mushafName: selectedMushaf.name,
      surahNumber: surah.number,
      surahName: surah.name,
      audioUrl: remoteUrl
    };
    setLastSession(session);
    try {
      localStorage.setItem('rooh_library_last_session_v1', JSON.stringify(session));
    } catch {
      // ignore
    }

    setPlayingFromAyahInfo(null);
    setPlaybackChoiceSurah(null);
    onPlaySurahAudio(surah.number, surah.name, displayReciterLabel, finalUrl, {
      startTimeSeconds,
      startTimeFraction
    });
  };

  const handleDownloadAndPlay10Days = async (surah: SurahMeta) => {
    if (!selectedReciter || !selectedMushaf) return;
    const remoteUrl = getSurahAudioUrl(selectedMushaf.server, surah.number);
    setIsDownloadingSurah(true);
    setDownloadStatusMsg('جارٍ تنزيل السورة مؤقتاً على جهازك لمدة 10 أيام...');
    try {
      await downloadSurahFor10Days({
        reciterId: selectedReciter.id,
        reciterName: selectedReciter.name,
        mushafId: selectedMushaf.id,
        mushafName: selectedMushaf.name,
        surahNumber: surah.number,
        surahName: surah.name,
        remoteAudioUrl: remoteUrl
      });
      const valid = await loadValidCachedSurahs();
      setCachedSurahs(valid);
      setDownloadStatusMsg(`تم التنزيل المؤقت بنجاح — يُحذف تلقائياً بعد ${EXPIRY_DAYS} أيام.`);
      await handlePlaySurah(surah, { preferOffline: true });
    } catch (err) {
      setDownloadStatusMsg(
        err instanceof Error
          ? `${err.message} — يمكنك استخدام البث المباشر أونلاين.`
          : 'تعذّر التنزيل حالياً — يمكنك الاستماع بالبث المباشر أونلاين.'
      );
    } finally {
      setIsDownloadingSurah(false);
    }
  };

  // Resume from last position
  const handleResumeLastSession = () => {
    setLocalAudioError(null);
    if (lastSession) {
      const foundReciter = recitersCatalog.find(r => r.id === lastSession.reciterId);
      if (!foundReciter) {
        setLocalAudioError('تعذّر العثور على القارئ المحفوظ في الجلسة السابقة، يرجى اختيار القارئ من القائمة.');
        return;
      }
      const foundMushaf =
        foundReciter.mushafs.find(m => m.id === lastSession.mushafId) ||
        pickDefaultMushaf(foundReciter.mushafs);
      const foundSurah = SURAHS_LIST.find(s => s.number === lastSession.surahNumber);
      if (!foundMushaf || !foundSurah || !foundMushaf.surahNumbers.includes(foundSurah.number)) {
        setLocalAudioError('السورة أو الرواية المحفوظة غير متوفرة حالياً، يرجى اختيارها من القائمة.');
        return;
      }

      setSelectedReciter(foundReciter);
      setSelectedMushaf(foundMushaf);
      setSelectedSurahMeta(foundSurah);
      setActiveStage('surahs');
      onPlaySurahAudio(
        foundSurah.number,
        foundSurah.name,
        `${foundReciter.name} (${foundMushaf.shortRiwayah})`,
        getSurahAudioUrl(foundMushaf.server, foundSurah.number)
      );
    } else {
      setLocalAudioError('اختر قارئاً وسورة من القائمة لبدء التلاوة.');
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
    if ((isPlaying || hasActiveFloatingAudio) && currentlyPlayingSurah) {
      return SURAHS_LIST.find(s => s.number === currentlyPlayingSurah) || selectedSurahMeta || null;
    }
    if (selectedSurahMeta) return selectedSurahMeta;
    if (currentlyPlayingSurah) {
      return SURAHS_LIST.find(s => s.number === currentlyPlayingSurah) || null;
    }
    return null;
  }, [selectedSurahMeta, currentlyPlayingSurah, isPlaying, hasActiveFloatingAudio]);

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
    <div
      data-testid="reciters-view-container"
      className={`space-y-4 pb-28 pt-3 px-2.5 sm:px-4 rounded-3xl transition-colors ${
        isLight ? 'bg-[#F6F2E9] text-[#0F2E26]' : ''
      }`}
    >
      {/* 1. Top Library Header Bar */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border shadow-sm flex items-center justify-between gap-3 ${
          isLight
            ? 'bg-[#FFFDF8] border-[#D8D1C0] shadow-[0_4px_16px_rgba(15,46,38,0.05)]'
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

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${
              isOnline
                ? isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : isLight
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
            title={isOnline ? 'متصل بالإنترنت' : 'وضع دون اتصال'}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isOnline ? 'متصل' : 'دون اتصال'}</span>
          </span>

          <button
            type="button"
            onClick={() => setShowDownloadsPanel((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
              showDownloadsPanel
                ? isLight
                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-amber-500/25 border-amber-400 text-amber-200'
                : isLight
                ? 'bg-white hover:bg-amber-50 border-stone-200 text-stone-800 shadow-2xs'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-200'
            }`}
            title="التنزيلات المؤقتة (10 أيام)"
          >
            <HardDrive className="w-4 h-4" />
            <span>تنزيلاتي ({cachedSurahs.length})</span>
          </button>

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

      {/* Temporary 10-Day Downloads Management Panel */}
      {showDownloadsPanel && (
        <div
          className={`p-4 sm:p-5 rounded-3xl border space-y-3 ${
            isLight
              ? 'bg-[#fffdf9] border-amber-300 shadow-sm text-stone-900'
              : 'bg-[#161b18] border-amber-500/25 text-neutral-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b pb-2.5 border-stone-200/70 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-extrabold text-sm">التنزيلات المؤقتة على الجهاز (حذف تلقائي بعد {EXPIRY_DAYS} أيام)</h3>
                <p className="text-[11px] opacity-75">
                  تُحفظ التلاوات المختارة مؤقتاً للاستماع دون اتصال ثم تُحذف تلقائياً بعد مرور 10 أيام دون المساس ببقية بياناتك.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDownloadsPanel(false)}
              className="p-1.5 rounded-xl cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {cachedSurahs.length === 0 ? (
            <p className="text-xs opacity-75 py-2">
              لا توجد سور مُنزّلة مؤقتاً حالياً. عند اختيار أي سورة يمكنك اختيار «بث مباشر أونلاين» أو «تنزيل مؤقت لمدة 10 أيام».
            </p>
          ) : (
            <div className="space-y-2">
              {cachedSurahs.map((item) => {
                const remDays = getRemainingDays(item.expiresAt);
                const sizeMb = item.fileSizeBytes > 0 ? (item.fileSizeBytes / (1024 * 1024)).toFixed(1) : '—';
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
                      isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/30 border-white/10'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-extrabold text-xs sm:text-sm">
                        سورة {item.surahName} — {item.reciterName}
                      </div>
                      <div className="text-[11px] opacity-75 flex flex-wrap items-center gap-2">
                        <span>متبقٍ {remDays} {remDays === 1 ? 'يوم' : 'أيام'}</span>
                        <span>·</span>
                        <span>تاريخ الحذف التلقائي: {formatExpiryDateAr(item.expiresAt)}</span>
                        <span>·</span>
                        <span>{sizeMb} MB</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const resolved = await getPlayableSurahAudioUrl(
                            item.reciterId,
                            item.mushafId,
                            item.surahNumber,
                            item.remoteAudioUrl
                          );
                          onPlaySurahAudio(
                            item.surahNumber,
                            item.surahName,
                            `${item.reciterName} (دون اتصال)`,
                            resolved.url
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-emerald-700"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>تشغيل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDownload(item.id)}
                        className="p-1.5 rounded-xl border border-rose-300 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                        title="حذف التنزيل الآن"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Active Selected-Ayah Playback Strip */}
      {playingFromAyahInfo && (
        <div
          className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs font-bold ${
            isLight
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 animate-pulse shrink-0" />
            <span>
              تلاوة من الآية المحددة: سورة {playingFromAyahInfo.surahName} — الآية {playingFromAyahInfo.ayahNumber} من {playingFromAyahInfo.totalAyahs} ({playingFromAyahInfo.reciterName})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              unifiedAudioEngine.stopSection('reciters');
              setPlayingFromAyahInfo(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
          >
            إيقاف
          </button>
        </div>
      )}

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

      {/* 2. Top Hero / Active Player Card (Redesigned Cream, Deep Emerald & Gold Aesthetic — Zero Added Extra Controls) */}
      {(() => {
        const isAyahPlaybackActive = Boolean(playingFromAyahInfo);
        const effSurahMeta = playingFromAyahInfo
          ? SURAHS_LIST.find((s) => s.number === playingFromAyahInfo.surahNumber) || currentActiveSurah
          : currentActiveSurah;

        const timingKey = activeTimingTarget && effSurahMeta
          ? `${activeTimingTarget.server || activeTimingTarget.reciterName}:${effSurahMeta.number}`
          : '';
        const matchingTimings =
          surahTimingsState && surahTimingsState.key === timingKey
            ? surahTimingsState.timings
            : null;

        let currentAyahNum: number | null = null;
        if (playingFromAyahInfo) {
          currentAyahNum = playingFromAyahInfo.ayahNumber;
        } else if (effSurahMeta) {
          if (currentlyPlayingSurah === effSurahMeta.number && matchingTimings) {
            currentAyahNum = findAyahAtTime(matchingTimings, audioProgress) || 1;
          } else if (
            currentlyPlayingSurah === effSurahMeta.number &&
            surahVerbatimAyahs?.surahNumber === effSurahMeta.number &&
            audioDuration > 0
          ) {
            currentAyahNum =
              findEstimatedAyahAtProgress(surahVerbatimAyahs.ayahs, audioProgress, audioDuration) || 1;
          } else {
            currentAyahNum = 1;
          }
        }

        const currentAyahText =
          playingFromAyahInfo?.ayahText ||
          (effSurahMeta &&
          currentAyahNum &&
          surahVerbatimAyahs?.surahNumber === effSurahMeta.number
            ? surahVerbatimAyahs.ayahs.find((a) => a.ayahNumber === currentAyahNum)?.text
            : undefined);

        if (!selectedReciter) {
          return (
            <div
              data-testid="reciters-player-card"
              className={`p-6 rounded-3xl border text-center space-y-4 shadow-sm ${
                isLight
                  ? 'bg-[#FFFDF8] border-[#D8D1C0] shadow-[0_6px_24px_rgba(15,46,38,0.06)] text-[#0F2E26]'
                  : 'bg-gradient-to-b from-[#141d1a] to-[#0f1714] border-[#C59B27]/25 text-stone-100'
              }`}
            >
              {/* Ornate Circular Emblem with Open Mushaf SVG */}
              <div
                data-testid="reciters-player-emblem"
                className={`w-18 h-18 rounded-full border-2 flex items-center justify-center mx-auto relative ${
                  isLight
                    ? 'bg-[#F6F2E9] border-[#C59B27] text-[#059669] shadow-xs'
                    : 'bg-[#0F2E26] border-[#C59B27]/70 text-[#C59B27]'
                }`}
              >
                <div
                  className="absolute inset-1 rounded-full border border-dashed pointer-events-none"
                  style={{ borderColor: isLight ? 'rgba(197, 155, 39, 0.55)' : 'rgba(197, 155, 39, 0.4)' }}
                />
                <svg viewBox="0 0 36 36" fill="none" className="w-9 h-9" aria-hidden="true">
                  <path
                    d="M18 9.5C15.2 7.7 11.4 7 6.8 7.6C5.8 7.7 5.2 8.5 5.2 9.4V25.5C5.2 26.5 6.1 27.2 7.1 27.1C11.4 26.5 15.1 27.3 18 29M18 9.5C20.8 7.7 24.6 7 29.2 7.6C30.2 7.7 30.8 8.5 30.8 9.4V25.5C30.8 26.5 29.9 27.2 28.9 27.1C24.6 26.5 20.9 27.3 18 29M18 9.5V29"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9 13H14.5M9 17.5H14.5M21.5 13H27M21.5 17.5H27"
                    stroke="#C59B27"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              {effSurahMeta && currentAyahText ? (
                <div className="space-y-2 max-w-xl mx-auto">
                  <span
                    className={`text-[11px] font-extrabold tracking-wide block ${
                      isLight ? 'text-[#9A7418]' : 'text-[#C59B27]'
                    }`}
                  >
                    الآية {currentAyahNum || 1} من {effSurahMeta.numberOfAyahs} · سورة {effSurahMeta.name}
                  </span>
                  <p
                    dir="rtl"
                    data-quran-preserve="true"
                    data-testid="reciters-player-ayah-text"
                    className={`font-mushaf-uthmani text-[20px] sm:text-[23px] leading-[2] px-3.5 py-2.5 rounded-2xl border ${
                      isLight
                        ? 'bg-[#F6F2E9] border-[#D8D1C0] text-[#0F2E26]'
                        : 'bg-black/25 border-[#C59B27]/25 text-amber-50'
                    }`}
                  >
                    {currentAyahText}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-w-lg mx-auto">
                  <h3 className={`font-extrabold text-lg sm:text-xl ${isLight ? 'text-[#0F2E26]' : 'text-amber-100'}`}>
                    اختر قارئاً للبدء
                  </h3>
                  <p className={`text-xs leading-relaxed ${isLight ? 'text-[#4F625B]' : 'text-neutral-400'}`}>
                    اضغط على القارئ ثم اختر المصحف والرواية ثم السورة — ويبدأ التشغيل من خادم المصدر مباشرة دون تخزين شيء في التطبيق.
                  </p>
                </div>
              )}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleResumeLastSession}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    isLight
                      ? 'bg-[#059669] hover:bg-[#047857] border-[#059669] text-white shadow-sm'
                      : 'bg-[#059669] hover:bg-[#047857] border-[#C59B27]/40 text-white'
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
          );
        }

        const effPlaying = isAyahPlaybackActive ? ayahModePlaying : Boolean(isPlaying && currentActiveSurah);
        const effProgress = isAyahPlaybackActive ? ayahModeProgress : audioProgress;
        const effDuration = isAyahPlaybackActive ? ayahModeDuration : audioDuration;
        const pct = effDuration > 0 ? Math.min(100, Math.max(0, (effProgress / effDuration) * 100)) : 0;

        return (
          <div
            data-testid="reciters-player-card"
            className={`p-5 sm:p-6 rounded-3xl border text-center space-y-4 shadow-sm ${
              isLight
                ? 'bg-[#FFFDF8] border-[#D8D1C0] shadow-[0_8px_28px_rgba(15,46,38,0.08)] text-[#0F2E26]'
                : 'bg-gradient-to-b from-[#141d1a] to-[#0f1714] border-[#C59B27]/25 text-stone-100'
            }`}
          >
            {/* Ornate Circular Emblem with Open Mushaf SVG */}
            <div
              data-testid="reciters-player-emblem"
              className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full border-2 flex items-center justify-center mx-auto relative ${
                isLight
                  ? 'bg-[#F6F2E9] border-[#C59B27] text-[#059669] shadow-xs'
                  : 'bg-[#0F2E26] border-[#C59B27]/70 text-[#C59B27]'
              }`}
            >
              <div
                className="absolute inset-1 rounded-full border border-dashed pointer-events-none"
                style={{ borderColor: isLight ? 'rgba(197, 155, 39, 0.55)' : 'rgba(197, 155, 39, 0.4)' }}
              />
              <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
                <path
                  d="M18 9.5C15.2 7.7 11.4 7 6.8 7.6C5.8 7.7 5.2 8.5 5.2 9.4V25.5C5.2 26.5 6.1 27.2 7.1 27.1C11.4 26.5 15.1 27.3 18 29M18 9.5C20.8 7.7 24.6 7 29.2 7.6C30.2 7.7 30.8 8.5 30.8 9.4V25.5C30.8 26.5 29.9 27.2 28.9 27.1C24.6 26.5 20.9 27.3 18 29M18 9.5V29"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 13H14.5M9 17.5H14.5M21.5 13H27M21.5 17.5H27"
                  stroke="#C59B27"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Large Clear Surah Name + Current Ayah Label & Live Verbatim Text */}
            <div className="space-y-1.5">
              <span
                className={`text-[11px] font-extrabold tracking-wide ${
                  isLight ? 'text-[#9A7418]' : 'text-[#C59B27]'
                }`}
              >
                {effSurahMeta && currentAyahNum
                  ? `الآية ${currentAyahNum} من ${effSurahMeta.numberOfAyahs}`
                  : 'السورة المختارة'}
              </span>
              <h3
                className={`font-extrabold text-2xl sm:text-[26px] leading-tight ${
                  isLight ? 'text-[#0F2E26]' : 'text-amber-100'
                }`}
              >
                {effSurahMeta
                  ? `سورة ${effSurahMeta.name}`
                  : 'لم يبدأ التشغيل بعد'}
              </h3>

              {/* Verbatim Uthmani Ayah Text from @quran.ws/text, auto-updating as recitation progresses */}
              {currentAyahText && (
                <p
                  dir="rtl"
                  data-quran-preserve="true"
                  data-testid="reciters-player-ayah-text"
                  className={`font-mushaf-uthmani text-[20px] sm:text-[23px] leading-[2] max-w-xl mx-auto px-3.5 py-2.5 rounded-2xl border ${
                    isLight
                      ? 'bg-[#F6F2E9] border-[#D8D1C0] text-[#0F2E26]'
                      : 'bg-black/25 border-[#C59B27]/25 text-amber-50'
                  }`}
                >
                  {currentAyahText}
                </p>
              )}
            </div>

            {/* Reciter Card */}
            <div
              className={`mx-auto max-w-md px-4 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold ${
                isLight
                  ? 'bg-[#F6F2E9] border-[#D8D1C0] text-[#0F2E26]'
                  : 'bg-white/[0.04] border-[#C59B27]/20 text-neutral-200'
              }`}
            >
              <Headphones className="w-4 h-4 text-[#059669] shrink-0" />
              <span className="truncate">{selectedReciter.name}</span>
              {selectedMushaf && (
                <>
                  <span className="opacity-45">·</span>
                  <span className={`truncate font-medium ${isLight ? 'text-[#4F625B]' : 'text-neutral-400'}`}>
                    {selectedMushaf.name} — {selectedMushaf.imamName}
                  </span>
                </>
              )}
            </div>

            {/* Real Seekable Progress Bar + Real Audio Times */}
            <div className="max-w-md mx-auto w-full space-y-1.5 pt-0.5">
              <div
                dir="ltr"
                data-preserve-dir="true"
                data-testid="reciters-player-progress-bar"
                onClick={(e) => {
                  if (effDuration <= 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const targetSec = ratio * effDuration;
                  if (isAyahPlaybackActive) {
                    unifiedAudioEngine.seekTo(targetSec);
                    setAyahModeProgress(targetSec);
                  } else if (onSeekAudio) {
                    onSeekAudio(targetSec);
                  }
                }}
                className={`relative w-full h-2 rounded-full overflow-hidden cursor-pointer border ${
                  isLight ? 'bg-[#EFE9DC] border-[#D8D1C0]' : 'bg-white/10 border-white/10'
                }`}
              >
                <div
                  className="h-full bg-gradient-to-r from-[#059669] to-[#C59B27] transition-all duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div
                dir="ltr"
                data-preserve-dir="true"
                className={`flex items-center justify-between text-[11px] font-mono tabular-nums font-bold ${
                  isLight ? 'text-[#55665F]' : 'text-neutral-400'
                }`}
              >
                <span>{formatPlayerClock(effProgress)}</span>
                <span>{formatPlayerClock(effDuration)}</span>
              </div>
            </div>

            {/* Transport Controls (Next / Large Central Play-Pause / Prev) */}
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => handleStepSurah(1)}
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                  isLight
                    ? 'bg-[#F6F2E9] hover:bg-[#EBE3D1] border-[#D8D1C0] text-[#0F2E26]'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
                }`}
                title="السورة التالية"
                aria-label="السورة التالية"
              >
                <SkipForward className="w-4.5 h-4.5" />
              </button>

              <button
                type="button"
                data-testid="reciters-player-play-btn"
                onClick={() => {
                  if (isAyahPlaybackActive) {
                    if (ayahModePlaying) {
                      unifiedAudioEngine.pause();
                      setAyahModePlaying(false);
                    } else {
                      unifiedAudioEngine.resume();
                    }
                    return;
                  }
                  if (currentlyPlayingSurah && currentActiveSurah?.number === currentlyPlayingSurah && onTogglePlay) {
                    onTogglePlay();
                    return;
                  }
                  if (currentActiveSurah) {
                    void handlePlaySurah(currentActiveSurah);
                  } else if (selectedMushaf && selectedMushaf.surahNumbers.length > 0) {
                    const firstNum = selectedMushaf.surahNumbers[0];
                    const firstSurah = SURAHS_LIST.find(s => s.number === firstNum) || SURAHS_LIST[0];
                    void handlePlaySurah(firstSurah);
                  }
                }}
                className="w-16 h-16 rounded-full bg-[#059669] hover:bg-[#047857] text-white shadow-[0_6px_20px_rgba(5,150,105,0.3)] border-2 border-[#C59B27] flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                title={effPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                aria-label={effPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              >
                {isLoadingAudio ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : effPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleStepSurah(-1)}
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                  isLight
                    ? 'bg-[#F6F2E9] hover:bg-[#EBE3D1] border-[#D8D1C0] text-[#0F2E26]'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
                }`}
                title="السورة السابقة"
                aria-label="السورة السابقة"
              >
                <SkipBack className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Existing Favorite & Download Buttons Row */}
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
                    ? 'bg-[#F6F2E9] hover:bg-[#EBE3D1] border-[#D8D1C0] text-[#0F2E26]'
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
                      ? 'bg-[#F6F2E9] hover:bg-[#EBE3D1] border-[#D8D1C0] text-[#0F2E26]'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 text-[#059669]" />
                  <span>تنزيل السورة</span>
                </a>
              ) : (
                <span
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-bold opacity-50 ${
                    isLight
                      ? 'bg-[#F6F2E9] border-[#D8D1C0] text-[#6B7A74]'
                      : 'bg-white/5 border-white/10 text-neutral-500'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل السورة</span>
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Audio Error Banner with Retry */}
      {(audioError || localAudioError) && (
        <div
          data-testid="reciters-audio-error-banner"
          className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isLight
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
            <span>{localAudioError || audioError}</span>
          </div>
          {onRetryAudio && audioError && !localAudioError && (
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
                const cachedRec = cachedSurahsMap.get(
                  buildCacheKey(selectedReciter.id, selectedMushaf.id, surah.number)
                );
                const remDays = cachedRec ? getRemainingDays(cachedRec.expiresAt) : 0;

                return (
                  <button
                    key={surah.number}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleSurahClick(surah)}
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
                        {!isAvailable ? (
                          <div className={`text-[10px] ${isLight ? 'text-stone-400' : 'text-neutral-500'}`}>غير مسجلة</div>
                        ) : cachedRec ? (
                          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
                            مُنزّلة مؤقتاً · {remDays} {remDays === 1 ? 'يوم' : 'أيام'}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {isAvailable && (
                      <div className="shrink-0 flex items-center gap-1">
                        {cachedRec && (
                          <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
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

      {/* Stream vs 10-Day Temporary Download Choice Modal */}
      {playbackChoiceSurah && selectedReciter && selectedMushaf && (() => {
        const cacheId = buildCacheKey(selectedReciter.id, selectedMushaf.id, playbackChoiceSurah.number);
        const existingCache = cachedSurahsMap.get(cacheId);
        const remDays = existingCache ? getRemainingDays(existingCache.expiresAt) : 0;
        return (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !isDownloadingSurah && setPlaybackChoiceSurah(null)}
          >
            <div
              className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl ${
                isLight
                  ? 'bg-[#fffdf9] border-amber-300 text-stone-900'
                  : 'bg-[#161b18] border-amber-500/30 text-neutral-100'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base">
                    سورة {playbackChoiceSurah.name} — {selectedReciter.name}
                  </h3>
                  <p className="text-xs opacity-75 mt-0.5">
                    {selectedMushaf.name} · {playbackChoiceSurah.numberOfAyahs} آية
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isDownloadingSurah}
                  onClick={() => setPlaybackChoiceSurah(null)}
                  className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Optional Start From Specific Ayah (works for both per-ayah and timed full-surah recordings) */}
              {playbackChoiceSurah.numberOfAyahs > 1 && (
                <div
                  className={`p-3 rounded-2xl border space-y-2 ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/30 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <label htmlFor="reciter-start-ayah-input">البدء من آية محددة (اختياري):</label>
                    <span className="opacity-75">1 — {playbackChoiceSurah.numberOfAyahs}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="reciter-start-ayah-input"
                      type="number"
                      min={1}
                      max={playbackChoiceSurah.numberOfAyahs}
                      value={choiceStartAyah}
                      onChange={(e) =>
                        setChoiceStartAyah(
                          Math.max(1, Math.min(playbackChoiceSurah.numberOfAyahs, Number(e.target.value) || 1))
                        )
                      }
                      className={`w-24 px-3 py-1.5 rounded-xl border text-sm font-bold text-center ${
                        isLight ? 'bg-white border-amber-300 text-stone-900' : 'bg-neutral-900 border-amber-500/30 text-amber-100'
                      }`}
                    />
                    <span className="text-[11px] opacity-80">
                      {choiceStartAyah > 1
                        ? `ستبدأ التلاوة مباشرة من الآية رقم ${choiceStartAyah} وتستمر تتابعياً.`
                        : 'اتركها 1 لتشغيل السورة كاملة، أو اختر رقم الآية للبدء منها.'}
                    </span>
                  </div>
                </div>
              )}

              {/* Option A: Online Stream without Download */}
              <button
                type="button"
                disabled={isDownloadingSurah || !isOnline}
                onClick={() =>
                  void handlePlaySurah(playbackChoiceSurah, {
                    preferOffline: false,
                    startAyah: choiceStartAyah
                  })
                }
                className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer disabled:opacity-50 ${
                  isLight
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/40'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-extrabold text-sm flex items-center gap-1.5">
                    <Wifi className="w-4 h-4" />
                    <span>
                      {choiceStartAyah > 1
                        ? `بث مباشر من الآية ${choiceStartAyah} (دون تنزيل)`
                        : 'بث مباشر أونلاين (دون تنزيل)'}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-90">
                    استماع فوري عبر الإنترنت دون استهلاك مساحة التخزين على جهازك.
                  </div>
                </div>
                <Play className="w-5 h-5 shrink-0" />
              </button>

              {/* Option B: Temporary 10-Day Download on Device */}
              {existingCache ? (
                <div
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    isLight ? 'bg-amber-50 border-amber-300' : 'bg-amber-500/10 border-amber-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>مُنزّلة مؤقتاً على جهازك</span>
                    </span>
                    <span className="opacity-80">
                      متبقٍ {remDays} {remDays === 1 ? 'يوم' : 'أيام'} · يُحذف {formatExpiryDateAr(existingCache.expiresAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePlaySurah(playbackChoiceSurah, { preferOffline: true })}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>تشغيل دون اتصال</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDownload(existingCache.id)}
                      className="py-2 px-3 rounded-xl border border-rose-400 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isDownloadingSurah || !isOnline}
                  onClick={() => void handleDownloadAndPlay10Days(playbackChoiceSurah)}
                  className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer disabled:opacity-50 ${
                    isLight
                      ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-100'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-sm flex items-center gap-1.5">
                      {isDownloadingSurah ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>تنزيل مؤقت على الجهاز لمدة {EXPIRY_DAYS} أيام</span>
                    </div>
                    <div className="text-[11px] opacity-80">
                      للاستماع دون اتصال بالإنترنت، مع حذف تلقائي بعد مرور 10 أيام وإمكانية الحذف اليدوي في أي وقت.
                    </div>
                  </div>
                  <Clock className="w-5 h-5 shrink-0 opacity-75" />
                </button>
              )}

              {downloadStatusMsg && (
                <div className="text-xs font-bold text-amber-800 dark:text-amber-300 text-center">
                  {downloadStatusMsg}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
