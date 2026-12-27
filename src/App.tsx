import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { ViewType, Theme, Language } from './types';
import { CityLocation, isValidSavedCity, normalizeToMainCity } from './data/geoDatabase';
import { 
  PrayerCalculationSettings, 
  DEFAULT_PRAYER_SETTINGS 
} from './data/prayerCalculation';
import { SURAHS_LIST } from './data/quranData';
import { Navbar } from './components/Navbar';
import { AdhanRuntime } from './components/AdhanSettingsCard';
import { BottomNav } from './components/BottomNav';
import { AudioPlayerFloating } from './components/AudioPlayerFloating';
import { CascadingLocationPickerModal } from './components/CascadingLocationPickerModal';
import { AppThemeModal } from './components/AppThemeSelector';
import { SectionLoadBoundary } from './components/SectionLoadBoundary';
import {
  AppColorThemeId,
  applyAppThemeToDocument,
  loadSavedAppColorTheme,
  loadSavedThemeMode,
  saveAppColorTheme,
  saveThemeMode,
} from './data/appThemes';
import { unifiedAudioEngine, AudioSectionId } from './utils/unifiedAudioEngine';
import { useGlobalDomTranslator } from './utils/globalTranslator';
import {
  TRANSLATIONS,
  getLanguageDir,
  LANGUAGE_OPTIONS,
  normalizeStoredLanguage
} from './utils/i18n';
import { loadLocationPermissionStatus } from './utils/userPreferences';
import { loadSavedMushafEdition } from './data/mushafEditions';

function shouldMushafStartWithControlsVisible(): boolean {
  const ed = loadSavedMushafEdition();
  return ed !== 'madinah' && ed !== 'shamarli';
}

const APP_VIEW_TYPES: ViewType[] = [
  'home', 'quran', 'quran-mushaf', 'prayer', 'qibla', 'adhkar', 'adhkar-sleep',
  'tasbih', 'feelings', 'khitma', 'reciters', 'ruqyah', 'kids', 'quiz',
  'dhikr-group', 'channels', 'asma-sifat', 'hadith-encyclopedia', 'islamic-library',
  'profile', 'settings', 'auth', 'about', 'owner'
];

function loadSavedAppView(): ViewType {
  try {
    const saved = localStorage.getItem('nur_app_current_view_v1');
    return saved && APP_VIEW_TYPES.includes(saved as ViewType) ? (saved as ViewType) : 'home';
  } catch {
    return 'home';
  }
}

// Eager HomeView for instant first paint; all other sections lazy-load on demand for fast startup & low RAM
import { HomeView } from './views/HomeView';

const QuranView = React.lazy(() =>
  import('./views/QuranView').then((m) => ({ default: m.QuranView }))
);
const PrayerTimesView = React.lazy(() =>
  import('./views/PrayerTimesView').then((m) => ({ default: m.PrayerTimesView }))
);
const AdhkarView = React.lazy(() =>
  import('./views/AdhkarView').then((m) => ({ default: m.AdhkarView }))
);
const TasbihView = React.lazy(() =>
  import('./views/TasbihView').then((m) => ({ default: m.TasbihView }))
);
const FeelingsView = React.lazy(() =>
  import('./views/FeelingsView').then((m) => ({ default: m.FeelingsView }))
);
const KhitmaView = React.lazy(() =>
  import('./views/KhitmaView').then((m) => ({ default: m.KhitmaView }))
);
const RecitersView = React.lazy(() =>
  import('./views/RecitersView').then((m) => ({ default: m.RecitersView }))
);
const RuqyahView = React.lazy(() =>
  import('./views/RuqyahView').then((m) => ({ default: m.RuqyahView }))
);
const KidsView = React.lazy(() =>
  import('./views/KidsView').then((m) => ({ default: m.KidsView }))
);
const QuizView = React.lazy(() =>
  import('./views/QuizView').then((m) => ({ default: m.QuizView }))
);
const DhikrGroupView = React.lazy(() =>
  import('./views/DhikrGroupView').then((m) => ({ default: m.DhikrGroupView }))
);
const ProfileView = React.lazy(() =>
  import('./views/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const OwnerView = React.lazy(() =>
  import('./views/OwnerView').then((m) => ({ default: m.OwnerView }))
);
const QiblaView = React.lazy(() =>
  import('./views/QiblaView').then((m) => ({ default: m.QiblaView }))
);
const ChannelsView = React.lazy(() =>
  import('./views/ChannelsView').then((m) => ({ default: m.ChannelsView }))
);
const AsmaWaSifatSection = React.lazy(() =>
  import('./views/AsmaWaSifatSection').then((m) => ({ default: m.AsmaWaSifatSection }))
);
const HadithEncyclopediaView = React.lazy(() =>
  import('./views/HadithEncyclopediaView').then((m) => ({ default: m.HadithEncyclopediaView }))
);
const IslamicLibraryView = React.lazy(() =>
  import('./views/IslamicLibraryView').then((m) => ({ default: m.IslamicLibraryView }))
);

import {
  AuthUserSession,
  getActiveAuthSession,
  syncAccountsToServerInBackground
} from './utils/authService';

export default function App() {
  const [currentView, setCurrentViewState] = useState<ViewType>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('owner_reset_token')) {
        return 'owner';
      }
      if (params.get('reset_token')) {
        return 'auth';
      }
      const viewParam = params.get('view');
      if (viewParam === 'islamic-library') return 'islamic-library';
      if (viewParam === 'hadith') return 'hadith-encyclopedia';
      if (viewParam === 'channels') return 'channels';
      return loadSavedAppView();
    }
    return loadSavedAppView();
  });

  const [pendingLibraryBookId, setPendingLibraryBookId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const bid = params.get('bookId');
      return bid ? bid.trim() : null;
    }
    return null;
  });

  const previousViewRef = useRef<ViewType>('home');
  const currentViewRef = useRef<ViewType>(currentView);
  currentViewRef.current = currentView;
  // Blocks any stale/delayed popstate carrying view='quran'|'quran-mushaf' from reopening Mushaf right after exit
  const mushafExitBlockRef = useRef<boolean>(false);

  // Unified navigation handler that avoids duplicate history entries for the same view
  const setCurrentView = React.useCallback((nextView: ViewType) => {
    if (nextView === 'quran' || nextView === 'quran-mushaf') {
      mushafExitBlockRef.current = false;
    }
    const prev = currentViewRef.current;
    if (nextView !== prev) {
      if (prev !== 'qibla') {
        previousViewRef.current = prev;
      }
      currentViewRef.current = nextView;
      setCurrentViewState(nextView);
      if (typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function') {
        try {
          const curState =
            window.history.state && typeof window.history.state === 'object'
              ? (window.history.state as Record<string, unknown>)
              : null;
          if (curState?.view === nextView && !curState?.mushafBackGuard) {
            window.history.replaceState({ view: nextView, from: prev }, '');
          } else {
            window.history.pushState({ view: nextView, from: prev }, '');
          }
        } catch {
          // ignore history restrictions in sandboxed environments
        }
      }
    } else if (nextView === 'qibla') {
      setCurrentViewState('qibla');
    }
  }, []);

  const handleBackFromQibla = React.useCallback(() => {
    const fallbackView =
      previousViewRef.current && previousViewRef.current !== 'qibla'
        ? previousViewRef.current
        : 'home';
    currentViewRef.current = fallbackView;
    setCurrentViewState(fallbackView);
  }, []);

  // Mandatory Mushaf exit rule: always return directly to the main menu ('home') while preserving saved page & edition
  const handleBackFromQuran = React.useCallback(() => {
    mushafExitBlockRef.current = true;
    previousViewRef.current = 'home';
    currentViewRef.current = 'home';
    setCurrentViewState('home');
    try {
      localStorage.setItem('nur_app_current_view_v1', 'home');
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.history) {
      try {
        window.history.replaceState({ view: 'home' }, '');
      } catch {
        // ignore
      }
    }
  }, []);

  // Refs for top-level modals so Back/Escape close them before navigating
  const isCitySelectorOpenRef = useRef<boolean>(false);
  const isThemeModalOpenRef = useRef<boolean>(false);

  // Sync with phone hardware Back button (popstate) & Escape key
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const existing =
        window.history.state && typeof window.history.state === 'object'
          ? (window.history.state as Record<string, unknown>)
          : null;
      if (!existing?.mushafBackGuard) {
        window.history.replaceState({ ...(existing || {}), view: currentViewRef.current }, '');
      }
    } catch {
      // ignore
    }

    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.mushafBackGuard) {
        return;
      }
      if (isThemeModalOpenRef.current) {
        setIsThemeModalOpen(false);
        return;
      }
      if (isCitySelectorOpenRef.current) {
        setIsCitySelectorOpen(false);
        return;
      }
      const targetView = (event.state && (event.state.view as ViewType)) || '';
      if (
        mushafExitBlockRef.current &&
        (targetView === 'quran' || targetView === 'quran-mushaf')
      ) {
        try {
          window.history.replaceState({ view: 'home' }, '');
        } catch {
          // ignore
        }
        if (currentViewRef.current !== 'home') {
          currentViewRef.current = 'home';
          setCurrentViewState('home');
        }
        return;
      }
      if (targetView) {
        if (targetView !== currentViewRef.current) {
          currentViewRef.current = targetView;
          setCurrentViewState(targetView);
        }
        return;
      }
      if (currentViewRef.current === 'qibla') {
        const fallback =
          previousViewRef.current && previousViewRef.current !== 'qibla'
            ? previousViewRef.current
            : 'home';
        currentViewRef.current = fallback;
        setCurrentViewState(fallback);
      } else if (currentViewRef.current !== 'home') {
        currentViewRef.current = 'home';
        setCurrentViewState('home');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isThemeModalOpenRef.current) {
        setIsThemeModalOpen(false);
        return;
      }
      if (isCitySelectorOpenRef.current) {
        setIsCitySelectorOpen(false);
        return;
      }
      if (currentViewRef.current === 'qibla') {
        handleBackFromQibla();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleBackFromQibla]);

  const [authUser, setAuthUser] = useState<AuthUserSession | null>(() =>
    getActiveAuthSession()
  );

  useEffect(() => {
    syncAccountsToServerInBackground();
  }, []);
  
  // Theme state: dark (ليلي) / light (نهاري) — persisted globally & per user
  const [theme, setTheme] = useState<Theme>(() => loadSavedThemeMode(getActiveAuthSession()?.id));

  // Unified 5-theme color system («السمات والألوان»): rose | blue | green | purple | gold
  const [appColorTheme, setAppColorTheme] = useState<AppColorThemeId>(() =>
    loadSavedAppColorTheme(getActiveAuthSession()?.id)
  );
  const [previewColorTheme, setPreviewColorTheme] = useState<AppColorThemeId | null>(null);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  isThemeModalOpenRef.current = isThemeModalOpen;

  // Reload per-user saved theme preferences whenever account session changes
  useEffect(() => {
    const uid = authUser?.id || null;
    setTheme(loadSavedThemeMode(uid));
    setAppColorTheme(loadSavedAppColorTheme(uid));
    setPreviewColorTheme(null);
  }, [authUser?.id]);

  // Language state: ar (العربية RTL) | en (English LTR) | tr (Türkçe LTR) | ku (کوردی سۆرانی RTL)
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return normalizeStoredLanguage(localStorage.getItem('nur_language'));
    } catch {
      return 'ar';
    }
  });

  // Synchronize all UI texts, attributes, modals, and directionality across the entire app
  useGlobalDomTranslator(language, currentView);

  const [selectedCity, setSelectedCity] = useState<CityLocation | null>(() => {
    try {
      const saved =
        localStorage.getItem('nur_selected_city_v3') ||
        localStorage.getItem('nur_selected_city');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidSavedCity(parsed)) {
          if ((parsed.defaultMethod as string) === 'Tehran') {
            parsed.defaultMethod = 'Egypt';
          }
          return normalizeToMainCity(parsed);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return null;
  });

  const [prayerSettings, setPrayerSettings] = useState<PrayerCalculationSettings>(() => {
    try {
      const saved = localStorage.getItem('nur_prayer_settings_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && ((parsed.method as string) === 'Tehran' || !parsed.method)) {
          parsed.method = DEFAULT_PRAYER_SETTINGS.method;
        }
        return { ...DEFAULT_PRAYER_SETTINGS, ...parsed };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PRAYER_SETTINGS;
  });

  // On first open without a valid saved location, open the location choice modal
  // (user may pick GPS, pick a city manually, or close/defer without Baghdad ever being forced)
  const [isCitySelectorOpen, setIsCitySelectorOpen] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('owner_reset_token') || params.get('reset_token')) {
          return false;
        }
      }
      const saved =
        localStorage.getItem('nur_selected_city_v3') ||
        localStorage.getItem('nur_selected_city');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidSavedCity(parsed)) return false;
      }
      // If location permission was explicitly denied, do not trigger auto modal; keep quiet fallback
      if (loadLocationPermissionStatus() === 'denied') {
        return false;
      }
      return true;
    } catch {
      return true;
    }
  });

  isCitySelectorOpenRef.current = isCitySelectorOpen;

  // Medina Mushaf page state
  const [mushafPage, setMushafPage] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('nur_mushaf_last_page')) || 24;
    } catch {
      return 24;
    }
  });

  // Madinah & Shamarli start in immersive full-screen (controls hidden); the 7 Riwayat stay permanently visible.
  const [isMushafControlsVisible, setIsMushafControlsVisible] = useState<boolean>(() =>
    shouldMushafStartWithControlsVisible()
  );
  useEffect(() => {
    if (currentView === 'quran' || currentView === 'quran-mushaf') {
      setIsMushafControlsVisible(shouldMushafStartWithControlsVisible());
    }
  }, [currentView]);
  const [quranViewMode, setQuranViewMode] = useState<'mushaf' | 'surahs'>(() => {
    try {
      return localStorage.getItem('nur_quran_view_mode') === 'surahs' ? 'surahs' : 'mushaf';
    } catch {
      return 'mushaf';
    }
  });
  const isMushafFullscreenActive = (currentView === 'quran' || currentView === 'quran-mushaf') && quranViewMode === 'mushaf';

  useEffect(() => {
    const saveAppState = () => {
      try {
        const persistedMadinahPage =
          Number(localStorage.getItem('nur_mushaf_last_page')) || mushafPage;
        localStorage.setItem(
          'nur_app_state_v1',
          JSON.stringify({
            view: currentViewRef.current,
            quranViewMode,
            mushafPage: persistedMadinahPage
          })
        );
        localStorage.setItem('nur_app_current_view_v1', currentViewRef.current);
        localStorage.setItem('nur_quran_view_mode', quranViewMode);
      } catch {
        // State is also saved by its owning features; storage may be unavailable in private mode.
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveAppState();
    };
    saveAppState();
    window.addEventListener('pagehide', saveAppState);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', saveAppState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentView, quranViewMode, mushafPage]);

  // Unified Audio state for Quran & Reciters
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioTitle, setAudioTitle] = useState<string>('');
  const [audioSubtitle, setAudioSubtitle] = useState<string>('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [currentlyPlayingSurah, setCurrentlyPlayingSurah] = useState<number | null>(null);
  const [currentlyPlayingReciterName, setCurrentlyPlayingReciterName] = useState<string>('');

  // Synchronously apply Day/Night mode & active/preview color theme to root html tag before paint
  useLayoutEffect(() => {
    applyAppThemeToDocument(theme, previewColorTheme ?? appColorTheme, undefined, authUser?.id);
    saveThemeMode(theme, authUser?.id);
  }, [theme, appColorTheme, previewColorTheme, authUser?.id]);

  // Sync language and direction to html tag
  useEffect(() => {
    try {
      localStorage.setItem('nur_language', language);
      const meta = LANGUAGE_OPTIONS.find((l) => l.code === language);
      document.documentElement.lang = meta?.bcp47 || language;
      document.documentElement.dir = getLanguageDir(language);
    } catch {
      // ignore
    }
  }, [language]);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      saveThemeMode(next, authUser?.id);
      return next;
    });
  };

  const handleApplyAppColorTheme = (nextColorTheme: AppColorThemeId) => {
    setAppColorTheme(nextColorTheme);
    setPreviewColorTheme(null);
    saveAppColorTheme(nextColorTheme, authUser?.id);
  };

  const handleSelectLanguage = (lang: Language) => {
    setLanguage(lang);
  };

  // Subscribe to unifiedAudioEngine so AudioPlayerFloating ALWAYS updates immediately when
  // MushafView, RecitersView, or QuranView plays or changes reciter directly
  useEffect(() => {
    const QURAN_FLOATING_SECTIONS = new Set<AudioSectionId>([
      'global-quran',
      'mushaf-ayah',
      'quran-surah',
      'reciters'
    ]);
    return unifiedAudioEngine.subscribe((snap) => {
      if (snap.track && QURAN_FLOATING_SECTIONS.has(snap.track.section)) {
        setAudioUrl(snap.track.primaryUrl);
        setAudioTitle(snap.track.title);
        setAudioSubtitle(`بصوت القارئ ${snap.track.reciterName}`);
        setCurrentlyPlayingReciterName(snap.track.reciterName);
        if (typeof snap.track.trackNumber === 'number' && snap.track.trackNumber >= 1) {
          setCurrentlyPlayingSurah(snap.track.trackNumber);
        }
        setIsPlayingAudio(snap.isPlaying);
        setIsLoadingAudio(snap.isLoading);
        setAudioProgress(snap.progress);
        setAudioDuration(snap.duration);
        setAudioError(snap.error);
      } else if (!snap.section) {
        setIsPlayingAudio(false);
        setIsLoadingAudio(false);
      }
    });
  }, []);

  // Audio handlers powered by unifiedAudioEngine
  const handlePlaySurahAudio = (
    surahNumber: number,
    surahName: string,
    reciterName: string,
    url: string,
    opts?: { startTimeSeconds?: number; startTimeFraction?: number }
  ) => {
    setCurrentlyPlayingSurah(surahNumber);
    setCurrentlyPlayingReciterName(reciterName);
    setAudioTitle(`سورة ${surahName}`);
    setAudioSubtitle(`بصوت القارئ ${reciterName}`);
    setAudioUrl(url);
    setAudioError(null);
    setIsLoadingAudio(true);

    // Derive next/prev surah URL if standard 3-digit surah URL pattern (e.g. /001.mp3)
    const buildAdjacentSurahUrl = (targetSurahNum: number): string | null => {
      if (targetSurahNum < 1 || targetSurahNum > 114) return null;
      const padded = String(targetSurahNum).padStart(3, '0');
      if (/\/\d{3}\.mp3(\?.*)?$/i.test(url)) {
        return url.replace(/\/\d{3}\.mp3(\?.*)?$/i, `/${padded}.mp3`);
      }
      return null;
    };

    const nextSurahUrl = buildAdjacentSurahUrl(surahNumber + 1);
    if (nextSurahUrl) {
      unifiedAudioEngine.preloadNext(nextSurahUrl);
    }

    unifiedAudioEngine.playTrack(
      {
        id: `global-quran-${surahNumber}-${reciterName}`,
        section: 'global-quran',
        title: `سورة ${surahName}`,
        reciterName,
        surahOrDhikrName: surahName,
        trackNumber: surahNumber,
        primaryUrl: url,
        startTimeSeconds: opts?.startTimeSeconds,
        startTimeFraction: opts?.startTimeFraction
      },
      {
        onPlay: () => {
          setIsPlayingAudio(true);
          setIsLoadingAudio(false);
          setAudioError(null);
        },
        onPause: () => {
          setIsPlayingAudio(false);
        },
        onLoadingChange: (loading) => {
          setIsLoadingAudio(loading);
        },
        onLoadedMetadata: (dur) => {
          setAudioDuration(dur);
        },
        onTimeUpdate: (cur, dur) => {
          setAudioProgress(cur);
          if (dur > 0) setAudioDuration(dur);
        },
        onEnded: () => {
          // Automatically advance to the next Surah with the same reciter & riwayah
          const nextNum = surahNumber + 1;
          const nextSurahMeta = SURAHS_LIST.find(s => s.number === nextNum);
          const nextUrl = buildAdjacentSurahUrl(nextNum);
          if (nextSurahMeta && nextUrl) {
            handlePlaySurahAudio(nextSurahMeta.number, nextSurahMeta.name, reciterName, nextUrl);
          } else {
            setIsPlayingAudio(false);
            setIsLoadingAudio(false);
            setAudioProgress(0);
          }
        },
        onNext: () => {
          const nextNum = surahNumber + 1;
          const nextSurahMeta = SURAHS_LIST.find(s => s.number === nextNum);
          const nextUrl = buildAdjacentSurahUrl(nextNum);
          if (nextSurahMeta && nextUrl) {
            handlePlaySurahAudio(nextSurahMeta.number, nextSurahMeta.name, reciterName, nextUrl);
          }
        },
        onPrev: () => {
          const prevNum = surahNumber - 1;
          const prevSurahMeta = SURAHS_LIST.find(s => s.number === prevNum);
          const prevUrl = buildAdjacentSurahUrl(prevNum);
          if (prevSurahMeta && prevUrl) {
            handlePlaySurahAudio(prevSurahMeta.number, prevSurahMeta.name, reciterName, prevUrl);
          }
        },
        onError: (msg) => {
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
          setAudioError(msg);
        },
        onSectionPreempted: () => {
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
        }
      }
    );
  };

  const handleUpdateActiveReciter = (
    reciterName: string,
    surahNumber?: number,
    surahName?: string,
    newUrl?: string
  ) => {
    if (!audioUrl && !currentlyPlayingSurah && !unifiedAudioEngine.getActiveTrack()) return;
    setCurrentlyPlayingReciterName(reciterName);
    setAudioSubtitle(`بصوت القارئ ${reciterName}`);
    if (typeof surahNumber === 'number' && surahName) {
      setCurrentlyPlayingSurah(surahNumber);
      setAudioTitle(`سورة ${surahName}`);
    }
    if (newUrl) {
      setAudioUrl(newUrl);
      setAudioProgress(0);
    }
    const activeTrack = unifiedAudioEngine.getActiveTrack();
    if (activeTrack) {
      unifiedAudioEngine.updateActiveTrackMetadata({
        reciterName,
        ...(typeof surahNumber === 'number' && surahName
          ? { trackNumber: surahNumber, surahOrDhikrName: surahName, title: `سورة ${surahName}` }
          : {}),
        ...(newUrl ? { primaryUrl: newUrl } : {})
      });
    }
  };

  const handleRetryAudio = () => {
    if (unifiedAudioEngine.getActiveTrack()) {
      unifiedAudioEngine.retryCurrentTrack();
      return;
    }
    if (!audioUrl || !currentlyPlayingSurah) return;
    if (!currentlyPlayingReciterName) {
      setAudioError('تعذّر تحديد القارئ — يرجى إعادة اختيار القارئ والسورة.');
      return;
    }
    const surahMeta = SURAHS_LIST.find(s => s.number === currentlyPlayingSurah);
    handlePlaySurahAudio(
      currentlyPlayingSurah,
      surahMeta ? surahMeta.name : '',
      currentlyPlayingReciterName,
      audioUrl
    );
  };

  const handlePlayQuickSurah = (surahNumber: number) => {
    const s = SURAHS_LIST.find(x => x.number === surahNumber) || SURAHS_LIST[0];
    const defaultUrl = `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${String(s.number).padStart(3, '0')}.mp3`;
    handlePlaySurahAudio(s.number, s.name, 'مشاري بن راشد العفاسي', defaultUrl);
  };

  const handleTogglePlayAudio = () => {
    if (!audioUrl) return;
    if (isPlayingAudio) {
      unifiedAudioEngine.pause();
      setIsPlayingAudio(false);
    } else {
      setAudioError(null);
      const activeTrack = unifiedAudioEngine.getActiveTrack();
      if (activeTrack && activeTrack.primaryUrl === audioUrl) {
        unifiedAudioEngine.resume();
      } else if (currentlyPlayingSurah) {
        handleRetryAudio();
      }
    }
  };

  const handleSeekAudio = (seconds: number) => {
    unifiedAudioEngine.seekTo(seconds);
    setAudioProgress(seconds);
  };

  const handleCloseAudio = () => {
    unifiedAudioEngine.stopAll();
    setIsPlayingAudio(false);
    setIsLoadingAudio(false);
    setAudioError(null);
    setAudioUrl(null);
    setCurrentlyPlayingSurah(null);
    setCurrentlyPlayingReciterName('');
  };

  const handleSelectCity = (city: CityLocation) => {
    const cleanCity = normalizeToMainCity(city);
    const prevCc = (selectedCity?.countryCode || selectedCity?.countryEn || '').toLowerCase();
    const nextCc = (cleanCity.countryCode || cleanCity.countryEn || '').toLowerCase();
    const isCityOrCountryChanged =
      !selectedCity || selectedCity.id !== cleanCity.id || prevCc !== nextCc;

    setSelectedCity(cleanCity);
    try {
      localStorage.setItem('nur_selected_city_v3', JSON.stringify(cleanCity));
    } catch {
      // ignore
    }

    // If the user previously selected a manual calculation method, preserve their explicit choice;
    // otherwise apply the country's recommended default method.
    if (isCityOrCountryChanged && cleanCity.defaultMethod && !prayerSettings.hasCustomMethod) {
      const syncedSettings: PrayerCalculationSettings = {
        ...prayerSettings,
        method: cleanCity.defaultMethod,
        hasCustomMethod: false
      };
      setPrayerSettings(syncedSettings);
      try {
        localStorage.setItem('nur_prayer_settings_v3', JSON.stringify(syncedSettings));
      } catch {
        // ignore
      }
    }
  };

  const handleUpdatePrayerSettings = (newSettings: PrayerCalculationSettings) => {
    const nextSettings: PrayerCalculationSettings = {
      ...newSettings,
      hasCustomMethod: true
    };
    setPrayerSettings(nextSettings);
    try {
      localStorage.setItem('nur_prayer_settings_v3', JSON.stringify(nextSettings));
    } catch {
      // ignore
    }
  };

  // Scroll to top & cleanly stop section-scoped audio on view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (currentView !== 'adhkar' && currentView !== 'adhkar-sleep') {
      unifiedAudioEngine.stopSection('adhkar');
      unifiedAudioEngine.stopSection('sleep-adhkar');
    }
    if (currentView !== 'ruqyah' && currentView !== 'adhkar') {
      unifiedAudioEngine.stopSection('ruqyah');
    }
    if (currentView !== 'quran' && currentView !== 'quran-mushaf') {
      unifiedAudioEngine.stopSection('mushaf-ayah');
    }
  }, [currentView]);

  return (
    <div
      className="min-h-screen flex flex-col font-sans transition-colors duration-300 selection:bg-amber-500/25"
      style={{
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      
      {/* Top Navbar with Language Dropdown, Sky Icon, Day/Night Toggle & Color Themes */}
      {!isMushafFullscreenActive && (
        <Navbar
          currentView={currentView}
          setCurrentView={setCurrentView}
          selectedCity={selectedCity}
          onOpenCitySelector={() => setIsCitySelectorOpen(true)}
          isPlayingAudio={isPlayingAudio}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenThemesModal={() => setIsThemeModalOpen(true)}
          language={language}
          onSelectLanguage={handleSelectLanguage}
        />
      )}

      {/* Main View Area */}
      <main
        className={
          isMushafFullscreenActive
            ? "flex-1 w-full p-0"
            : "flex-1 max-w-4xl w-full mx-auto pt-3 pl-[max(1rem,var(--tj-safe-left))] pr-[max(1rem,var(--tj-safe-right))] pb-[calc(5.5rem+var(--tj-safe-bottom))]"
        }
      >
        {currentView === 'home' && (
          <HomeView
            setCurrentView={setCurrentView}
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            onOpenCitySelector={() => setIsCitySelectorOpen(true)}
            onPlaySurah={handlePlayQuickSurah}
            theme={theme}
            language={language}
            prayerSettings={prayerSettings}
          />
        )}

        <SectionLoadBoundary
          resetKey={currentView}
          loadingLabel={TRANSLATIONS[language].loadingSection}
          timeoutMs={9000}
          onBackHome={() => setCurrentView('home')}
        >
        {(currentView === 'quran' || currentView === 'quran-mushaf') && (
          <QuranView
            onPlaySurahAudio={handlePlaySurahAudio}
            onUpdateActiveReciter={handleUpdateActiveReciter}
            hasActiveFloatingAudio={Boolean(audioUrl)}
            currentlyPlayingSurah={currentlyPlayingSurah}
            isPlaying={isPlayingAudio}
            onTogglePlay={handleTogglePlayAudio}
            initialMushafPage={mushafPage}
            defaultToMushaf={true}
            isControlsVisible={isMushafControlsVisible}
            onToggleControlsVisibility={(vis) => setIsMushafControlsVisible(vis)}
            onViewModeChange={(mode) => setQuranViewMode(mode)}
            onBack={handleBackFromQuran}
            theme={theme}
            language={language}
          />
        )}

        <AdhanRuntime city={selectedCity} prayerSettings={prayerSettings} />
      {currentView === 'prayer' && (
          <PrayerTimesView
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            setCurrentView={setCurrentView}
            onOpenCitySelector={() => setIsCitySelectorOpen(true)}
            prayerSettings={prayerSettings}
            theme={theme}
            language={language}
          />
        )}

        {currentView === 'qibla' && (
          <QiblaView
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            onOpenCitySelector={() => setIsCitySelectorOpen(true)}
            onBack={handleBackFromQibla}
            theme={theme}
            language={language}
          />
        )}

        {(currentView === 'adhkar' || currentView === 'adhkar-sleep') && (
          <AdhkarView
            initialCategory={currentView === 'adhkar-sleep' ? 'sleep' : 'morning'}
            theme={theme}
            onOpenMushafPage={(page) => {
              setMushafPage(page);
              try {
                localStorage.setItem('nur_mushaf_last_page', String(page));
                localStorage.setItem('nur_khitma_page', String(page));
                localStorage.setItem('nur_quran_view_mode', 'mushaf');
              } catch {
                // ignore
              }
              setQuranViewMode('mushaf');
              setIsMushafControlsVisible(shouldMushafStartWithControlsVisible());
              setCurrentView('quran-mushaf');
            }}
          />
        )}

        {currentView === 'tasbih' && (
          <TasbihView />
        )}

        {currentView === 'feelings' && (
          <FeelingsView onBack={() => setCurrentView('home')} />
        )}

        {currentView === 'khitma' && (
          <KhitmaView 
            onOpenMushafPage={(page) => {
              setMushafPage(page);
              setCurrentView('quran-mushaf');
            }}
            setCurrentView={setCurrentView}
            theme={theme}
          />
        )}

        {currentView === 'reciters' && (
          <RecitersView
            onPlaySurahAudio={handlePlaySurahAudio}
            onUpdateActiveReciter={handleUpdateActiveReciter}
            hasActiveFloatingAudio={Boolean(audioUrl)}
            currentlyPlayingSurah={currentlyPlayingSurah}
            currentlyPlayingReciterName={currentlyPlayingReciterName}
            isPlaying={isPlayingAudio}
            isLoadingAudio={isLoadingAudio}
            audioError={audioError}
            audioProgress={audioProgress}
            audioDuration={audioDuration}
            onSeekAudio={handleSeekAudio}
            onTogglePlay={handleTogglePlayAudio}
            onRetryAudio={handleRetryAudio}
            theme={theme}
            language={language}
          />
        )}

        {currentView === 'ruqyah' && (
          <RuqyahView theme={theme} />
        )}

        {currentView === 'kids' && (
          <KidsView theme={theme} onBack={() => setCurrentView('home')} />
        )}

        {currentView === 'quiz' && (
          <QuizView theme={theme} onBack={() => setCurrentView('home')} />
        )}

        {currentView === 'dhikr-group' && (
          <DhikrGroupView theme={theme} onBack={() => setCurrentView('home')} />
        )}

        {currentView === 'channels' && (
          <React.Suspense
            fallback={
              <div className="p-8 text-center text-xs font-bold opacity-70">
                {TRANSLATIONS[language].loadingSection}
              </div>
            }
          >
            <ChannelsView
              theme={theme}
              language={language}
              onBack={() => setCurrentView('home')}
              onOpenLibraryBook={(bookId) => {
                setPendingLibraryBookId(bookId);
                setCurrentView('islamic-library');
              }}
            />
          </React.Suspense>
        )}

        {currentView === 'asma-sifat' && (
          <div className="pb-28 pt-1 space-y-4">
            <button type="button" onClick={() => setCurrentView('home')} className={`p-2.5 rounded-2xl border transition-all active:scale-95 cursor-pointer ${theme === 'dark' ? 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10' : 'bg-stone-100 border-stone-300 text-amber-900 hover:bg-stone-200'}`} title="رجوع" aria-label="رجوع">
              <span aria-hidden="true" className="block text-lg leading-none">←</span>
            </button>
            <React.Suspense fallback={<div className="p-8 text-center text-xs font-bold opacity-70">{TRANSLATIONS[language].loadingSection}</div>}>
              <AsmaWaSifatSection theme={theme} language={language} />
            </React.Suspense>
          </div>
        )}

        {currentView === 'hadith-encyclopedia' && (
          <HadithEncyclopediaView
            theme={theme}
            language={language}
            onToggleTheme={handleToggleTheme}
            onBack={() => setCurrentView('home')}
            onOpenLibraryBook={(bookId) => {
              setPendingLibraryBookId(bookId);
              setCurrentView('islamic-library');
            }}
          />
        )}

        {currentView === 'islamic-library' && (
          <IslamicLibraryView
            theme={theme}
            language={language}
            ownerToken={authUser?.ownerToken}
            initialBookId={pendingLibraryBookId}
            onClearInitialBookId={() => setPendingLibraryBookId(null)}
            onBack={() => setCurrentView('home')}
          />
        )}

        {(currentView === 'profile' ||
          currentView === 'settings' ||
          currentView === 'auth' ||
          currentView === 'about') && (
          <ProfileView
            initialSection={currentView}
            setCurrentView={setCurrentView}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            appColorTheme={appColorTheme}
            previewColorTheme={previewColorTheme}
            onPreviewColorTheme={setPreviewColorTheme}
            onApplyColorTheme={handleApplyAppColorTheme}
            language={language}
            onSelectLanguage={handleSelectLanguage}
            selectedCity={selectedCity}
            onOpenCitySelector={() => setIsCitySelectorOpen(true)}
            authUser={authUser}
            onAuthUserChange={setAuthUser}
          />
        )}

        {currentView === 'owner' && (
          <OwnerView
            theme={theme}
            language={language}
            authUser={authUser}
            onAuthUserChange={setAuthUser}
            setCurrentView={setCurrentView}
          />
        )}
        </SectionLoadBoundary>
      </main>

      {/* Floating Audio Bar (Visible whenever audio plays, cleanly above Mushaf bottom bar when controls visible) */}
      {audioUrl && (!isMushafFullscreenActive || isMushafControlsVisible) && (
        <AudioPlayerFloating
          title={audioTitle}
          subtitle={audioSubtitle}
          isPlaying={isPlayingAudio}
          isLoading={isLoadingAudio}
          error={audioError}
          onTogglePlay={handleTogglePlayAudio}
          onRetry={handleRetryAudio}
          onClose={handleCloseAudio}
          progress={audioProgress}
          duration={audioDuration}
          onSeek={handleSeekAudio}
          theme={theme}
          language={language}
        />
      )}

      {/* Bottom Floating Navigation Bar */}
      <BottomNav
        currentView={currentView}
        setCurrentView={(view) => {
          setCurrentView(view);
          if (view === 'quran' || view === 'quran-mushaf') {
            setIsMushafControlsVisible(shouldMushafStartWithControlsVisible());
          } else {
            setIsMushafControlsVisible(false);
          }
        }}
        theme={theme}
        language={language}
        isVisible={!isMushafFullscreenActive}
        authUser={authUser}
      />

      {/* Comprehensive Cascading Location & Prayer Settings Modal */}
      <CascadingLocationPickerModal
        isOpen={isCitySelectorOpen}
        onClose={() => setIsCitySelectorOpen(false)}
        selectedCity={selectedCity}
        onSelectCity={handleSelectCity}
        settings={prayerSettings}
        onUpdateSettings={handleUpdatePrayerSettings}
        theme={theme}
        language={language}
      />

      {/* Unified App Themes Modal («السمات والألوان») */}
      <AppThemeModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
        mode={theme}
        onToggleMode={handleToggleTheme}
        appliedTheme={appColorTheme}
        previewTheme={previewColorTheme}
        onPreviewTheme={setPreviewColorTheme}
        onApplyTheme={handleApplyAppColorTheme}
        userId={authUser?.id}
      />

    </div>
  );
}
