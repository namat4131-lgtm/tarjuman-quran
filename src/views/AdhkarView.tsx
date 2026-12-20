import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  RotateCcw,
  Check,
  Heart,
  BookOpen,
  Volume2,
  VolumeX,
  Copy,
  Search,
  Bell,
  Settings2,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  Share2,
  Type,
  SkipForward,
  SkipBack,
  Square
} from 'lucide-react';
import { ALL_ADHKAR, ADHKAR_CATEGORIES, AdhkarCategoryMeta } from '../data/adhkarData';
import { sounds } from '../utils/audio';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';
import { DhikrItem, DhikrCategoryId, HadithGrade, Theme } from '../types';
import { IslamicOrnament } from '../components/IslamicIcons';
import { RuqyahView } from './RuqyahView';
import {
  copyTextToClipboardSafe,
  formatDuaOrTextForShare,
  shareTextWithBrandFallback
} from '../utils/copyHadithHelper';

interface AdhkarViewProps {
  initialCategory?: DhikrCategoryId;
  theme?: Theme;
  onOpenMushafPage?: (page: number) => void;
}

type TimingCategoryType = 'مقيّد بوقت' | 'مقيّد بمناسبة' | 'دعاء مطلق';

interface ReminderConfig {
  id: string;
  label: string;
  category: DhikrCategoryId;
  enabled: boolean;
  hour12: number; // 1..12
  minute: number; // 0..59
  period: 'ص' | 'م';
}

const DEFAULT_REMINDERS: ReminderConfig[] = [
  { id: 'rem-morning', label: 'منبّه أذكار الصباح', category: 'morning', enabled: true, hour12: 6, minute: 0, period: 'ص' },
  { id: 'rem-evening', label: 'منبّه أذكار المساء', category: 'evening', enabled: true, hour12: 5, minute: 0, period: 'م' },
  { id: 'rem-sleep', label: 'منبّه أذكار النوم', category: 'sleep', enabled: true, hour12: 10, minute: 30, period: 'م' },
  { id: 'rem-daily', label: 'التذكير اليومي بالاستغفار والذكر', category: 'istighfar', enabled: false, hour12: 1, minute: 30, period: 'م' },
];

const GRADE_OPTIONS: HadithGrade[] = [
  'متفق عليه',
  'صحيح',
  'حسن صحيح',
  'حسن',
  'قرآن كريم',
  'صيغة دعاء وصلاة على النبي ﷺ',
  'مختلف في تصحيحه'
];

export const AdhkarView: React.FC<AdhkarViewProps> = ({
  initialCategory = 'morning',
  theme = 'light',
  onOpenMushafPage
}) => {
  const isLight = theme === 'light';

  // Active Category & View Mode ('cards' vs 'categories-grid')
  const [activeCategory, setActiveCategory] = useState<DhikrCategoryId>(initialCategory);
  const [showCategoriesGrid, setShowCategoriesGrid] = useState<boolean>(false);
  const [quranicSubFilter, setQuranicSubFilter] = useState<'all' | 'أدعية من القرآن الكريم' | 'أدعية من السنة النبوية'>('all');

  // Sync initialCategory when navigating from Home (e.g. adhkar-sleep)
  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  // Custom / Admin Managed Adhkar Dataset persisted in localStorage
  const [adhkarList, setAdhkarList] = useState<DhikrItem[]>(() => {
    try {
      const saved = localStorage.getItem('rooh_adhkar_dataset_v9');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= ALL_ADHKAR.length) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return ALL_ADHKAR;
  });

  useEffect(() => {
    try {
      localStorage.setItem('rooh_adhkar_dataset_v9', JSON.stringify(adhkarList));
    } catch {
      // ignore
    }
  }, [adhkarList]);

  // Persistent Interactive Counter State
  const [userCounts, setUserCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('rooh_adhkar_counts_v2');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('rooh_adhkar_counts_v2', JSON.stringify(userCounts));
    } catch {
      // ignore
    }
  }, [userCounts]);

  // Favorites State (compatible with ProfileView key 'nur_favorite_adhkar')
  const [favorites, setFavorites] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('nur_favorite_adhkar');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Auto-advance toggle & Font Size state
  const [autoAdvance, setAutoAdvance] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rooh_adhkar_auto_advance');
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [fontSizeLevel, setFontSizeLevel] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('rooh_adhkar_font_size')) || 2; // 1..4
    } catch {
      return 2;
    }
  });

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [timingFilter, setTimingFilter] = useState<'all' | TimingCategoryType | 'favorites'>('all');

  // Expanded Takhrij / Source Drawer per Dhikr ID
  const [expandedTakhrijIds, setExpandedTakhrijIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals: Reminders & Admin Panel
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [reminders, setReminders] = useState<ReminderConfig[]>(() => {
    try {
      const saved = localStorage.getItem('rooh_adhkar_reminders_v1');
      return saved ? JSON.parse(saved) : DEFAULT_REMINDERS;
    } catch {
      return DEFAULT_REMINDERS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('rooh_adhkar_reminders_v1', JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  // Audio Playback State (Sleep Adhkar full sequential system + Quranic verses in Sheikh Mishary Alafasy's voice)
  const [playingDhikrId, setPlayingDhikrId] = useState<string | null>(null);
  const [isAudioPaused, setIsAudioPaused] = useState<boolean>(false);
  const [isSequentialSleepMode, setIsSequentialSleepMode] = useState<boolean>(false);
  const [sleepCurrentRepetition, setSleepCurrentRepetition] = useState<number>(1);
  const [sleepAudioProgress, setSleepAudioProgress] = useState<number>(0);
  const [repeatAudio, setRepeatAudio] = useState<boolean>(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const nextAudioRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const playbackSessionRef = useRef<number>(0);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Admin Form State
  const [editingDhikrId, setEditingDhikrId] = useState<string | null>(null);
  const [adminCategoryFilter, setAdminCategoryFilter] = useState<DhikrCategoryId>('morning');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);
  const [formState, setFormState] = useState<{
    title: string;
    category: DhikrCategoryId;
    text: string;
    count: number;
    sourceBook: string;
    hadithNumber: string;
    surahInfo: string;
    narrator: string;
    grade: HadithGrade;
    takhrijDetails: string;
    virtue: string;
    timingType: TimingCategoryType;
    audioUrl: string;
  }>({
    title: '',
    category: 'morning',
    text: '',
    count: 1,
    sourceBook: '',
    hadithNumber: '',
    surahInfo: '',
    narrator: '',
    grade: 'صحيح',
    takhrijDetails: '',
    virtue: '',
    timingType: 'مقيّد بوقت',
    audioUrl: ''
  });

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      playbackSessionRef.current += 1;
      unifiedAudioEngine.stopSection('adhkar');
      unifiedAudioEngine.stopSection('sleep-adhkar');
    };
  }, []);

  // Current Category Metadata
  const currentCategoryMeta: AdhkarCategoryMeta = useMemo(() => {
    return ADHKAR_CATEGORIES.find(c => c.id === activeCategory) || ADHKAR_CATEGORIES[0];
  }, [activeCategory]);

  // Filtered & Ordered Adhkar
  const displayedAdhkar = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return adhkarList
      .filter(item => item.isActive !== false)
      .filter(item => {
        if (timingFilter === 'favorites') {
          return !!favorites[item.id];
        }
        if (q.length > 0) {
          return (
            item.text.toLowerCase().includes(q) ||
            (item.topic && item.topic.toLowerCase().includes(q)) ||
            (item.source && item.source.toLowerCase().includes(q)) ||
            item.sourceBook.toLowerCase().includes(q) ||
            (item.narrator && item.narrator.toLowerCase().includes(q)) ||
            (item.takhrijDetails && item.takhrijDetails.toLowerCase().includes(q))
          );
        }
        if (item.category !== activeCategory) return false;
        if (activeCategory === 'quranic' && quranicSubFilter !== 'all') {
          return item.subCategory === quranicSubFilter;
        }
        return true;
      })
      .filter(item => {
        if (timingFilter === 'all' || timingFilter === 'favorites') return true;
        return item.timingType === timingFilter;
      })
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [adhkarList, activeCategory, quranicSubFilter, searchQuery, timingFilter, favorites]);

  // Active category all items for progress bar
  const activeCategoryItems = useMemo(() => {
    return adhkarList
      .filter(item => item.isActive !== false && item.category === activeCategory)
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [adhkarList, activeCategory]);

  const completedInCategory = useMemo(() => {
    return activeCategoryItems.filter(d => (userCounts[d.id] || 0) >= d.count).length;
  }, [activeCategoryItems, userCounts]);

  const progressPercent = activeCategoryItems.length > 0
    ? Math.round((completedInCategory / activeCategoryItems.length) * 100)
    : 0;

  // Increment Dhikr Counter
  const handleIncrement = (item: DhikrItem, indexInList: number) => {
    const current = userCounts[item.id] || 0;
    if (current < item.count) {
      const next = current + 1;
      setUserCounts(prev => ({ ...prev, [item.id]: next }));
      sounds.playBeadClick();

      if (next === item.count) {
        sounds.playCelebrationChime();

        // Auto-advance to next uncompleted dhikr if enabled
        if (autoAdvance && indexInList + 1 < displayedAdhkar.length) {
          const nextItem = displayedAdhkar[indexInList + 1];
          if (nextItem && cardRefs.current[nextItem.id]) {
            setTimeout(() => {
              cardRefs.current[nextItem.id]?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
              });
            }, 350);
          }
        }
      }
    }
  };

  // Reset Single Dhikr Counter
  const handleResetSingle = (id: string) => {
    setUserCounts(prev => ({ ...prev, [id]: 0 }));
  };

  // Reset Current Category Counters
  const handleResetCategory = () => {
    setUserCounts(prev => {
      const updated = { ...prev };
      activeCategoryItems.forEach(item => {
        updated[item.id] = 0;
      });
      return updated;
    });
  };

  // Reset All Categories Counters
  const handleResetAllCategories = () => {
    setUserCounts({});
  };

  // Toggle Favorite
  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('nur_favorite_adhkar', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Copy Dhikr with full scholarly attribution and official brand stamp
  const handleCopy = async (dhikr: DhikrItem) => {
    const fullCopy = formatDuaOrTextForShare({
      title: dhikr.topic,
      body: dhikr.text,
      reference: `${dhikr.source} • التكرار: ${dhikr.count} ${dhikr.count === 1 ? 'مرة' : 'مرات'}`
    });
    await copyTextToClipboardSafe(fullCopy);
    setCopiedId(dhikr.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Share Dhikr with official brand stamp and automatic copy fallback
  const handleShare = async (dhikr: DhikrItem) => {
    const shareText = formatDuaOrTextForShare({
      title: dhikr.topic,
      body: dhikr.text,
      reference: dhikr.source
    });
    const res = await shareTextWithBrandFallback({
      title: dhikr.topic || 'ذكر ودعاء',
      text: shareText
    });
    if (!res.shared && res.copied) {
      setCopiedId(dhikr.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Toggle Takhrij Drawer
  const toggleTakhrij = (id: string) => {
    setExpandedTakhrijIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Ordered Sleep Adhkar items for sequential playback
  const sleepAdhkarItems = useMemo(() => {
    return adhkarList
      .filter(item => item.isActive !== false && item.category === 'sleep')
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [adhkarList]);

  // Check if Dhikr item has authentic audio (Sleep Adhkar or Quranic verses)
  const getDhikrQuranAudioUrls = (dhikr: DhikrItem): string[] => {
    if (dhikr.audioUrls && dhikr.audioUrls.length > 0) {
      return dhikr.audioUrls.filter(u => u && u.trim().length > 0);
    }
    if (dhikr.audioUrl && dhikr.audioUrl.trim().length > 0) {
      return [dhikr.audioUrl.trim()];
    }
    return [];
  };

  const hasQuranAudio = (dhikr: DhikrItem): boolean => {
    return getDhikrQuranAudioUrls(dhikr).length > 0;
  };

  // Request / Release WakeLock so audio continues even when phone screen turns off
  const acquireWakeLock = async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !wakeLockRef.current) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // ignore if unsupported
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  };

  // Stop any active audio
  const stopAudioPlayback = () => {
    playbackSessionRef.current += 1;
    unifiedAudioEngine.stopSection('adhkar');
    unifiedAudioEngine.stopSection('sleep-adhkar');
    releaseWakeLock();
    setPlayingDhikrId(null);
    setIsAudioPaused(false);
    setIsSequentialSleepMode(false);
    setSleepCurrentRepetition(1);
    setSleepAudioProgress(0);
  };

  // Start or jump to a specific dhikr in Sleep Adhkar Sequential Playback Mode via unifiedAudioEngine
  const startSleepSequentialPlayback = (startIndex: number = 0) => {
    if (sleepAdhkarItems.length === 0) return;
    const clampedIndex = Math.max(0, Math.min(startIndex, sleepAdhkarItems.length - 1));

    playbackSessionRef.current += 1;
    const sessionId = playbackSessionRef.current;

    setIsSequentialSleepMode(true);
    setIsAudioPaused(false);
    acquireWakeLock();

    const playSleepItemStep = (dhikrIdx: number, repNum: number, urlIdx: number) => {
      if (playbackSessionRef.current !== sessionId) return;

      if (dhikrIdx >= sleepAdhkarItems.length) {
        // Reached the end of all Sleep Adhkar
        stopAudioPlayback();
        return;
      }

      const currentDhikr = sleepAdhkarItems[dhikrIdx];
      const urls = getDhikrQuranAudioUrls(currentDhikr);
      if (urls.length === 0) {
        playSleepItemStep(dhikrIdx + 1, 1, 0);
        return;
      }

      const targetCount = Math.max(1, currentDhikr.count || 1);
      setPlayingDhikrId(currentDhikr.id);
      setSleepCurrentRepetition(repNum);
      setIsAudioPaused(false);
      setSleepAudioProgress(0);

      // Scroll to the active dhikr card when starting a new dhikr
      if (repNum === 1 && urlIdx === 0 && cardRefs.current[currentDhikr.id]) {
        cardRefs.current[currentDhikr.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }

      // Preload upcoming audio URL metadata to eliminate silent gaps between recordings
      let nextPreloadUrl: string | null = null;
      if (urlIdx + 1 < urls.length) {
        nextPreloadUrl = urls[urlIdx + 1];
      } else if (repNum < targetCount) {
        nextPreloadUrl = urls[0];
      } else if (dhikrIdx + 1 < sleepAdhkarItems.length) {
        const nextDhikrUrls = getDhikrQuranAudioUrls(sleepAdhkarItems[dhikrIdx + 1]);
        if (nextDhikrUrls.length > 0) {
          nextPreloadUrl = nextDhikrUrls[0];
        }
      }
      if (nextPreloadUrl) {
        unifiedAudioEngine.preloadNext(nextPreloadUrl);
      }

      unifiedAudioEngine.playTrack(
        {
          id: `sleep-${currentDhikr.id}-${repNum}-${urlIdx}`,
          section: 'sleep-adhkar',
          title: `${currentDhikr.topic || `الذكر ${dhikrIdx + 1} من أذكار النوم`} (${repNum}/${targetCount})`,
          reciterName: 'الشيخ مشاري بن راشد العفاسي',
          surahOrDhikrName: currentDhikr.topic || 'أذكار النوم',
          trackNumber: dhikrIdx + 1,
          primaryUrl: urls[urlIdx]
        },
        {
          onPlay: () => {
            if (playbackSessionRef.current !== sessionId) return;
            setIsAudioPaused(false);
          },
          onPause: () => {
            if (playbackSessionRef.current !== sessionId) return;
            setIsAudioPaused(true);
          },
          onTimeUpdate: (cur, dur) => {
            if (playbackSessionRef.current !== sessionId) return;
            if (dur > 0) {
              setSleepAudioProgress(Math.min(100, Math.round((cur / dur) * 100)));
            }
          },
          onEnded: () => {
            if (playbackSessionRef.current !== sessionId) return;

            // Check if there are more audio segments inside this dhikr
            if (urlIdx + 1 < urls.length) {
              playSleepItemStep(dhikrIdx, repNum, urlIdx + 1);
              return;
            }

            // Completed one full reading of this dhikr: increment user counter
            setUserCounts(prev => {
              const cur = prev[currentDhikr.id] || 0;
              const updatedCount = Math.min(targetCount, Math.max(cur + 1, repNum));
              return { ...prev, [currentDhikr.id]: updatedCount };
            });

            // Respect prescribed repetition count before moving to the next dhikr
            if (repNum < targetCount) {
              playSleepItemStep(dhikrIdx, repNum + 1, 0);
            } else {
              // Automatically transition to the next dhikr in Sleep Adhkar
              playSleepItemStep(dhikrIdx + 1, 1, 0);
            }
          },
          onNext: () => {
            if (playbackSessionRef.current !== sessionId) return;
            if (dhikrIdx + 1 < sleepAdhkarItems.length) {
              playSleepItemStep(dhikrIdx + 1, 1, 0);
            } else {
              stopAudioPlayback();
            }
          },
          onPrev: () => {
            if (playbackSessionRef.current !== sessionId) return;
            playSleepItemStep(Math.max(0, dhikrIdx - 1), 1, 0);
          },
          onError: () => {
            if (playbackSessionRef.current !== sessionId) return;
            if (urlIdx + 1 < urls.length) {
              playSleepItemStep(dhikrIdx, repNum, urlIdx + 1);
            } else if (dhikrIdx + 1 < sleepAdhkarItems.length) {
              playSleepItemStep(dhikrIdx + 1, 1, 0);
            } else {
              stopAudioPlayback();
            }
          },
          onSectionPreempted: () => {
            playbackSessionRef.current += 1;
            setPlayingDhikrId(null);
            setIsAudioPaused(false);
            setIsSequentialSleepMode(false);
            setSleepAudioProgress(0);
          }
        }
      );
    };

    playSleepItemStep(clampedIndex, 1, 0);
  };

  // Pause or Resume active audio without losing position
  const togglePauseResumeSleepAudio = () => {
    if (!playingDhikrId) {
      startSleepSequentialPlayback(0);
      return;
    }

    if (isAudioPaused) {
      unifiedAudioEngine.resume();
      setIsAudioPaused(false);
      acquireWakeLock();
    } else {
      unifiedAudioEngine.pause();
      setIsAudioPaused(true);
    }
  };

  // Navigate to Next Sleep Dhikr
  const handleNextSleepDhikr = () => {
    if (sleepAdhkarItems.length === 0) return;
    const currentIdx = sleepAdhkarItems.findIndex(d => d.id === playingDhikrId);
    if (currentIdx === -1) {
      startSleepSequentialPlayback(0);
    } else if (currentIdx + 1 < sleepAdhkarItems.length) {
      startSleepSequentialPlayback(currentIdx + 1);
    } else {
      stopAudioPlayback();
    }
  };

  // Navigate to Previous Sleep Dhikr
  const handlePrevSleepDhikr = () => {
    if (sleepAdhkarItems.length === 0) return;
    const currentIdx = sleepAdhkarItems.findIndex(d => d.id === playingDhikrId);
    if (currentIdx <= 0) {
      startSleepSequentialPlayback(0);
    } else {
      startSleepSequentialPlayback(currentIdx - 1);
    }
  };

  // Play Dhikr Audio (Sequential for Sleep Adhkar, or single Quranic recitation for other categories via unifiedAudioEngine)
  const playDhikrAudio = (dhikr: DhikrItem) => {
    const urls = getDhikrQuranAudioUrls(dhikr);
    if (urls.length === 0) return;

    // If this is a Sleep Dhikr, use the Sleep Sequential Audio System
    if (dhikr.category === 'sleep') {
      if (playingDhikrId === dhikr.id) {
        togglePauseResumeSleepAudio();
        return;
      }
      const sleepIdx = sleepAdhkarItems.findIndex(d => d.id === dhikr.id);
      startSleepSequentialPlayback(sleepIdx >= 0 ? sleepIdx : 0);
      return;
    }

    if (playingDhikrId === dhikr.id) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    const sessionId = playbackSessionRef.current;
    setPlayingDhikrId(dhikr.id);

    const playTrackAtIndex = (idx: number) => {
      if (playbackSessionRef.current !== sessionId) return;

      if (idx >= urls.length) {
        if (repeatAudio) {
          playTrackAtIndex(0);
        } else {
          setPlayingDhikrId(null);
        }
        return;
      }

      if (idx + 1 < urls.length) {
        unifiedAudioEngine.preloadNext(urls[idx + 1]);
      }

      unifiedAudioEngine.playTrack(
        {
          id: `adhkar-${dhikr.id}-${idx}`,
          section: 'adhkar',
          title: dhikr.topic || 'ذكر قرآني',
          reciterName: 'الشيخ مشاري بن راشد العفاسي',
          surahOrDhikrName: dhikr.topic || 'الأذكار',
          primaryUrl: urls[idx]
        },
        {
          onEnded: () => {
            if (playbackSessionRef.current !== sessionId) return;
            playTrackAtIndex(idx + 1);
          },
          onError: () => {
            if (playbackSessionRef.current !== sessionId) return;
            if (idx + 1 < urls.length) {
              playTrackAtIndex(idx + 1);
            } else {
              setPlayingDhikrId(null);
            }
          },
          onSectionPreempted: () => {
            playbackSessionRef.current += 1;
            setPlayingDhikrId(null);
          }
        }
      );
    };

    playTrackAtIndex(0);
  };

  // Font size classes
  const getFontSizeClass = () => {
    switch (fontSizeLevel) {
      case 1:
        return 'text-base sm:text-lg leading-[2.1]';
      case 2:
        return 'text-lg sm:text-xl leading-[2.25]';
      case 3:
        return 'text-xl sm:text-2xl leading-[2.35]';
      case 4:
        return 'text-2xl sm:text-3xl leading-[2.45]';
      default:
        return 'text-lg sm:text-xl leading-[2.25]';
    }
  };

  const cycleFontSize = () => {
    setFontSizeLevel(prev => {
      const next = prev >= 4 ? 1 : prev + 1;
      try {
        localStorage.setItem('rooh_adhkar_font_size', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Grade Badge Color Styling
  const getGradeBadgeStyle = (grade: HadithGrade) => {
    switch (grade) {
      case 'قرآن كريم':
        return isLight
          ? 'bg-amber-100 text-amber-900 border-amber-300'
          : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'متفق عليه':
      case 'صحيح':
        return isLight
          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'حسن صحيح':
      case 'حسن':
        return isLight
          ? 'bg-teal-100 text-teal-900 border-teal-300'
          : 'bg-teal-500/15 text-teal-300 border-teal-500/30';
      case 'مختلف في تصحيحه':
        return isLight
          ? 'bg-orange-100 text-orange-900 border-orange-300'
          : 'bg-orange-500/15 text-orange-300 border-orange-500/30';
      default:
        return isLight
          ? 'bg-stone-100 text-stone-800 border-stone-300'
          : 'bg-white/10 text-neutral-300 border-white/15';
    }
  };

  // Admin Panel Handlers
  const handleStartEditDhikr = (dhikr: DhikrItem) => {
    setEditingDhikrId(dhikr.id);
    setAdminCategoryFilter(dhikr.category);
    setAdminError(null);
    setFormState({
      title: dhikr.title || '',
      category: dhikr.category,
      text: dhikr.text,
      count: dhikr.count,
      sourceBook: dhikr.sourceBook,
      hadithNumber: dhikr.hadithNumber || '',
      surahInfo: dhikr.surahInfo || '',
      narrator: dhikr.narrator || '',
      grade: dhikr.grade,
      takhrijDetails: dhikr.takhrijDetails,
      virtue: dhikr.virtue || '',
      timingType: dhikr.timingType || 'مقيّد بوقت',
      audioUrl: dhikr.audioUrl || ''
    });
  };

  const handleSaveAdminForm = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminSuccess(null);

    if (!formState.text.trim()) {
      setAdminError('يرجى إدخال نص الذكر كاملاً بالتشكيل دون اختصار.');
      return;
    }
    if (!formState.sourceBook.trim()) {
      setAdminError('لا يمكن حفظ أي ذكر دون توثيق اسم المصدر الشرعي (الكتاب).');
      return;
    }
    if (!formState.takhrijDetails.trim()) {
      setAdminError('يرجى إدخال تفاصيل التخريج والحكم على الحديث لضمان الموثوقية الشرعية.');
      return;
    }
    if (!formState.count || formState.count < 1) {
      setAdminError('يرجى تحديد عدد مرات التكرار الصحيح (1 أو أكثر).');
      return;
    }

    const formattedSource = `${formState.sourceBook.trim()}${
      formState.hadithNumber.trim() ? ` (${formState.hadithNumber.trim()})` : ''
    } - ${formState.grade}`;

    if (editingDhikrId) {
      setAdhkarList(prev =>
        prev.map(item =>
          item.id === editingDhikrId
            ? {
                ...item,
                title: formState.title.trim() || undefined,
                category: formState.category,
                text: formState.text.trim(),
                count: Number(formState.count),
                source: formattedSource,
                sourceBook: formState.sourceBook.trim(),
                hadithNumber: formState.hadithNumber.trim() || undefined,
                surahInfo: formState.surahInfo.trim() || undefined,
                narrator: formState.narrator.trim() || undefined,
                grade: formState.grade,
                takhrijDetails: formState.takhrijDetails.trim(),
                virtue: formState.virtue.trim() || undefined,
                timingType: formState.timingType,
                audioUrl: formState.audioUrl.trim() || undefined
              }
            : item
        )
      );
      setAdminSuccess('تم تحديث الذكر وتوثيقه بنجاح.');
      setEditingDhikrId(null);
    } else {
      const categoryItems = adhkarList.filter(i => i.category === formState.category);
      const nextOrder = categoryItems.length + 1;
      const newDhikr: DhikrItem = {
        id: `custom-${Date.now()}`,
        title: formState.title.trim() || undefined,
        category: formState.category,
        text: formState.text.trim(),
        count: Number(formState.count),
        source: formattedSource,
        sourceBook: formState.sourceBook.trim(),
        hadithNumber: formState.hadithNumber.trim() || undefined,
        surahInfo: formState.surahInfo.trim() || undefined,
        narrator: formState.narrator.trim() || undefined,
        grade: formState.grade,
        takhrijDetails: formState.takhrijDetails.trim(),
        virtue: formState.virtue.trim() || undefined,
        timingType: formState.timingType,
        audioUrl: formState.audioUrl.trim() || undefined,
        order: nextOrder,
        isActive: true
      };
      setAdhkarList(prev => [...prev, newDhikr]);
      setAdminSuccess('تمت إضافة الذكر الجديد وتوثيقه في القسم المختار.');
    }

    setFormState({
      title: '',
      category: adminCategoryFilter,
      text: '',
      count: 1,
      sourceBook: '',
      hadithNumber: '',
      surahInfo: '',
      narrator: '',
      grade: 'صحيح',
      takhrijDetails: '',
      virtue: '',
      timingType: 'مقيّد بوقت',
      audioUrl: ''
    });
  };

  const handleToggleActiveAdmin = (id: string) => {
    setAdhkarList(prev =>
      prev.map(item => (item.id === id ? { ...item, isActive: item.isActive === false ? true : false } : item))
    );
  };

  const handleDeleteAdmin = (id: string) => {
    setAdhkarList(prev => prev.filter(item => item.id !== id));
  };

  const handleMoveOrderAdmin = (id: string, direction: 'up' | 'down') => {
    const catItems = adhkarList
      .filter(i => i.category === adminCategoryFilter)
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    const idx = catItems.findIndex(i => i.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= catItems.length) return;

    const currentItem = catItems[idx];
    const targetItem = catItems[swapIdx];
    const currentOrder = currentItem.order ?? idx + 1;
    const targetOrder = targetItem.order ?? swapIdx + 1;

    setAdhkarList(prev =>
      prev.map(item => {
        if (item.id === currentItem.id) return { ...item, order: targetOrder };
        if (item.id === targetItem.id) return { ...item, order: currentOrder };
        return item;
      })
    );
  };

  const handleResetDatasetToDefault = () => {
    setAdhkarList(ALL_ADHKAR);
    localStorage.removeItem('rooh_adhkar_dataset_v8');
    localStorage.removeItem('rooh_adhkar_dataset_v9');
    setAdminSuccess('تمت استعادة قاعدة البيانات الشرعية الأصلية بنجاح.');
  };

  return (
    <div className="space-y-5 pb-32 pt-2">
      {/* Main Header Banner */}
      <div
        className={`relative overflow-hidden p-5 sm:p-6 rounded-3xl border shadow-xl transition-colors ${
          isLight
            ? 'bg-gradient-to-br from-[#fdfbf7] via-[#f6f0e4] to-[#efe6d5] border-amber-800/20 text-stone-900'
            : 'bg-gradient-to-br from-[#121915] via-[#101412] to-[#0c0f0d] border-emerald-500/25 text-neutral-100'
        }`}
      >
        <div className="absolute -left-8 -top-8 opacity-10 pointer-events-none">
          <IslamicOrnament className="w-36 h-36 text-emerald-500" />
        </div>

        {/* Top Bar with Title & Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 relative z-10">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
                isLight
                  ? 'bg-emerald-800/10 border-emerald-800/20 text-emerald-800'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                className={`font-extrabold text-lg sm:text-xl ${
                  isLight ? 'text-stone-900' : 'text-emerald-200'
                }`}
              >
                الأذكار والأدعية الشاملة
              </h2>
              <p className={`text-[11px] ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                مرجع موثّق من القرآن الكريم والسنة الصحيحة وحصن المسلم (١٧ قسماً رئيسياً)
              </p>
            </div>
          </div>

          {/* Quick Utility Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setShowCategoriesGrid(prev => !prev)}
              className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border font-semibold transition-all ${
                showCategoriesGrid
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                  : isLight
                  ? 'bg-white/80 hover:bg-white text-stone-800 border-stone-300'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/10'
              }`}
              title="فهرس الأقسام السبعة عشر"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>فهرس الأقسام (١٧)</span>
            </button>

            <button
              onClick={() => setIsRemindersModalOpen(true)}
              className={`flex items-center gap-1 text-xs px-2.5 py-2 rounded-xl border transition-all ${
                isLight
                  ? 'bg-white/80 hover:bg-white text-stone-700 border-stone-300'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
              }`}
              title="منبّه وتذكير الأذكار"
            >
              <Bell className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">المنبّه</span>
            </button>

            <button
              onClick={() => {
                setAdminCategoryFilter(activeCategory);
                setFormState(prev => ({ ...prev, category: activeCategory }));
                setIsAdminModalOpen(true);
              }}
              className={`flex items-center gap-1 text-xs px-2.5 py-2 rounded-xl border transition-all ${
                isLight
                  ? 'bg-white/80 hover:bg-white text-stone-700 border-stone-300'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
              }`}
              title="لوحة إدارة الأذكار والتوثيق"
            >
              <Settings2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline">إدارة الأذكار</span>
            </button>

            <button
              onClick={cycleFontSize}
              className={`flex items-center gap-1 text-xs px-2.5 py-2 rounded-xl border transition-all ${
                isLight
                  ? 'bg-white/80 hover:bg-white text-stone-700 border-stone-300'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
              }`}
              title="تكبير وتصغير حجم الخط"
            >
              <Type className="w-3.5 h-3.5" />
              <span>الخط ({fontSizeLevel}/4)</span>
            </button>
          </div>
        </div>

        {/* Active Category Description & Timing Classification */}
        <div
          className={`p-3.5 rounded-2xl border mb-3 relative z-10 ${
            isLight
              ? 'bg-white/75 border-amber-900/15'
              : 'bg-black/40 border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center ${
                  isLight ? 'bg-emerald-800 text-white' : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {currentCategoryMeta.number}
              </span>
              <h3 className={`font-bold text-sm sm:text-base ${isLight ? 'text-stone-900' : 'text-white'}`}>
                {currentCategoryMeta.label}
              </h3>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-lg border ${
                  currentCategoryMeta.timingBadge === 'مقيّد بوقت'
                    ? isLight
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : currentCategoryMeta.timingBadge === 'مقيّد بمناسبة'
                    ? isLight
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : isLight
                    ? 'bg-sky-100 text-sky-900 border-sky-300'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                }`}
              >
                {currentCategoryMeta.timingBadge}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetCategory}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl border transition-all ${
                  isLight
                    ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                }`}
                title="تصفير عداد هذا القسم"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير القسم</span>
              </button>
            </div>
          </div>

          <p className={`text-xs mb-3 leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
            {currentCategoryMeta.desc}
          </p>

          {/* Progress Bar */}
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={isLight ? 'text-stone-700 font-medium' : 'text-neutral-300 font-medium'}>
              إنجاز أذكار القسم الحالي
            </span>
            <span className={`font-bold font-mono ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
              {completedInCategory} من {activeCategoryItems.length} ({progressPercent}%)
            </span>
          </div>
          <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-stone-200' : 'bg-white/10'}`}>
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Counter Options & Global Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs relative z-10">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={e => {
                  const val = e.target.checked;
                  setAutoAdvance(val);
                  try {
                    localStorage.setItem('rooh_adhkar_auto_advance', JSON.stringify(val));
                  } catch {
                    // ignore
                  }
                }}
                className="rounded accent-emerald-500 w-3.5 h-3.5"
              />
              <span className={isLight ? 'text-stone-700' : 'text-neutral-300'}>
                الانتقال التلقائي للذكر التالي عند الاكتمال
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={repeatAudio}
                onChange={e => setRepeatAudio(e.target.checked)}
                className="rounded accent-amber-500 w-3.5 h-3.5"
              />
              <span className={isLight ? 'text-stone-700' : 'text-neutral-300'}>
                تكرار التلاوة الصوتية للآيات القرآنية
              </span>
            </label>
          </div>

          <button
            onClick={handleResetAllCategories}
            className={`text-[11px] underline transition-colors ${
              isLight ? 'text-stone-500 hover:text-red-700' : 'text-neutral-400 hover:text-rose-400'
            }`}
          >
            تصفير عدادات جميع الأقسام بالكامل
          </button>
        </div>
      </div>

      {/* Expandable 17 Categories Index Grid */}
      {showCategoriesGrid && (
        <div
          className={`p-4 sm:p-5 rounded-3xl border shadow-xl space-y-3 animate-fadeIn ${
            isLight
              ? 'bg-[#fcf9f2] border-amber-900/20 text-stone-900'
              : 'bg-neutral-900/90 border-emerald-500/25 text-neutral-100'
          }`}
        >
          <div className="flex items-center justify-between border-b pb-2.5 border-white/10">
            <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-emerald-400" />
              <span>جميع أقسام الأذكار والأدعية الشرعية (١٧ قسماً)</span>
            </h3>
            <button
              onClick={() => setShowCategoriesGrid(false)}
              className="text-xs text-neutral-400 hover:text-white px-2 py-1 rounded-lg"
            >
              إغلاق الفهرس
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {ADHKAR_CATEGORIES.map(cat => {
              const catItems = adhkarList.filter(i => i.isActive !== false && i.category === cat.id);
              const catDone = catItems.filter(i => (userCounts[i.id] || 0) >= i.count).length;
              const isSelected = activeCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setSearchQuery('');
                    setTimingFilter('all');
                    setShowCategoriesGrid(false);
                  }}
                  className={`text-right p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? isLight
                        ? 'bg-emerald-800 text-white border-emerald-700 shadow-md'
                        : 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-md'
                      : isLight
                      ? 'bg-white hover:bg-stone-50 border-stone-200 text-stone-800'
                      : 'bg-black/40 hover:bg-white/5 border-white/10 text-neutral-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-lg text-[11px] font-mono font-bold flex items-center justify-center ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : isLight
                            ? 'bg-stone-100 text-stone-700'
                            : 'bg-white/10 text-emerald-300'
                        }`}
                      >
                        {cat.number}
                      </span>
                      <span className="font-bold text-xs sm:text-sm">{cat.label}</span>
                    </div>
                    <span className="text-[10px] font-mono opacity-80 shrink-0">
                      {catDone}/{catItems.length}
                    </span>
                  </div>

                  <p className="text-[11px] opacity-75 line-clamp-1">{cat.desc}</p>

                  <div className="flex items-center justify-between w-full text-[10px] opacity-80 pt-1 border-t border-current/10">
                    <span>{cat.timingBadge}</span>
                    <span>{catItems.length} أذكار</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Timing Classification Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ابحث في نص الذكر، اسم السورة، الراوي، أو المصدر (مثل: البخاري، الكرب، آية الكرسي)..."
            className={`w-full pr-10 pl-8 py-2.5 rounded-2xl border text-xs sm:text-sm focus:outline-none transition-colors ${
              isLight
                ? 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
                : 'bg-neutral-900/80 border-white/10 text-white placeholder:text-neutral-500 focus:border-emerald-500/50'
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Timing Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', label: 'جميع الأذكار' },
              { id: 'favorites', label: 'الأذكار المفضلة' }
            ] as const
          ).map(tab => {
            const active = timingFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTimingFilter(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border shrink-0 transition-all ${
                  active
                    ? isLight
                      ? 'bg-amber-800 text-white border-amber-800'
                      : 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                    : isLight
                    ? 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                    : 'bg-neutral-900/60 text-neutral-400 border-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal 17 Categories Slider */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar text-xs">
        {ADHKAR_CATEGORIES.map(cat => {
          const isActive = activeCategory === cat.id && !searchQuery && timingFilter !== 'favorites';
          const catItems = adhkarList.filter(i => i.isActive !== false && i.category === cat.id);
          const catDone = catItems.filter(i => (userCounts[i.id] || 0) >= i.count).length;
          const isAllCatDone = catItems.length > 0 && catDone === catItems.length;

          return (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                setSearchQuery('');
                if (timingFilter === 'favorites') setTimingFilter('all');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border shrink-0 transition-all ${
                isActive
                  ? isLight
                    ? 'bg-emerald-800 border-emerald-700 text-white font-bold shadow-md'
                    : 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold shadow-md shadow-emerald-500/10'
                  : isLight
                  ? 'bg-white border-stone-300 text-stone-700 hover:bg-stone-100'
                  : 'bg-neutral-900/70 border-white/10 text-neutral-300 hover:text-white hover:border-white/20'
              }`}
            >
              <span className="opacity-70 font-mono text-[10px]">{cat.number}.</span>
              <span>{cat.label}</span>
              {isAllCatDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Sub-sections bar for "أدعية قرآنية ونبوية" */}
      {activeCategory === 'quranic' && !searchQuery && timingFilter !== 'favorites' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {(
            [
              { id: 'all', label: 'جميع الأدعية القرآنية والنبوية' },
              { id: 'أدعية من القرآن الكريم', label: 'القسم الأول: أدعية من القرآن الكريم' },
              { id: 'أدعية من السنة النبوية', label: 'القسم الثاني: أدعية من السنة النبوية' }
            ] as const
          ).map(sub => {
            const isSubActive = quranicSubFilter === sub.id;
            return (
              <button
                key={sub.id}
                onClick={() => setQuranicSubFilter(sub.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all ${
                  isSubActive
                    ? isLight
                      ? 'bg-emerald-800 text-white border-emerald-700 shadow-sm'
                      : 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-sm'
                    : isLight
                    ? 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                    : 'bg-neutral-900/70 text-neutral-300 border-white/10 hover:text-white'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Dedicated Sequential Audio Player for Sleep Adhkar (أذكار النوم — بصوت الشيخ مشاري بن راشد العفاسي) */}
      {activeCategory === 'sleep' && !searchQuery && timingFilter !== 'favorites' && (
        <div
          className={`p-4 sm:p-5 rounded-3xl border shadow-xl transition-all ${
            isLight
              ? 'bg-gradient-to-br from-emerald-50 via-[#FFFDF9] to-amber-50/60 text-stone-900 border-emerald-200 shadow-emerald-900/5'
              : 'bg-gradient-to-br from-emerald-950/60 via-[#111915] to-[#0c100e] text-neutral-100 border-emerald-500/35'
          }`}
        >
          {(() => {
            const activeSleepIndex = sleepAdhkarItems.findIndex(d => d.id === playingDhikrId);
            const activeSleepDhikr = activeSleepIndex >= 0 ? sleepAdhkarItems[activeSleepIndex] : null;
            const isSleepPlaying = activeSleepDhikr !== null && !isAudioPaused;
            const isSleepActive = activeSleepDhikr !== null;

            return (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                      isLight
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                        : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    }`}>
                      <Volume2 className={`w-5 h-5 ${isSleepPlaying ? (isLight ? 'animate-pulse text-amber-600' : 'animate-pulse text-amber-300') : ''}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className={`font-extrabold text-sm sm:text-base ${isLight ? 'text-emerald-950' : 'text-emerald-200'}`}>
                          المشغل الصوتي المتتابع لأذكار النوم
                        </h4>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isLight
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                        }`}>
                          الشيخ مشاري بن راشد العفاسي
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
                        تشغيل كامل ومتتابع لجميع أذكار النوم والآيات القرآنية مع الالتزام بعدد التكرار واستمرار القراءة عند قفل الشاشة
                      </p>
                    </div>
                  </div>

                  {/* Primary One-Click Sequential Play / Pause-Resume Button */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isSleepActive ? (
                      <button
                        type="button"
                        onClick={() => startSleepSequentialPlayback(0)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg transition-all cursor-pointer ${
                          isLight
                            ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-700/20'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-stone-950 shadow-emerald-500/20'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>تشغيل جميع أذكار النوم بالتتابع</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={togglePauseResumeSleepAudio}
                          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer ${
                            isSleepPlaying
                              ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                              : isLight
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                          }`}
                        >
                          {isSleepPlaying ? (
                            <>
                              <Pause className="w-4 h-4 fill-current" />
                              <span>إيقاف مؤقت</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 fill-current" />
                              <span>استئناف القراءة</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={stopAudioPlayback}
                          className={`flex items-center gap-1 px-3 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                            isLight
                              ? 'bg-white hover:bg-rose-50 text-stone-700 hover:text-rose-700 border-stone-200'
                              : 'bg-white/10 hover:bg-rose-500/20 text-neutral-200 hover:text-rose-200 border-white/15'
                          }`}
                          title="إيقاف المشغل بالكامل"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>إنهاء</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Transport Controls & Currently Playing Dhikr Status Box */}
                <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  isLight ? 'bg-white/90 border-emerald-200/80 shadow-sm' : 'bg-black/40 border-white/10'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          isSleepPlaying
                            ? 'bg-emerald-500 animate-ping'
                            : isSleepActive
                            ? 'bg-amber-500'
                            : 'bg-neutral-400'
                        }`}
                      />
                      <span className={`text-xs font-bold shrink-0 ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                        {isSleepActive
                          ? `يُقرأ الآن (${activeSleepIndex + 1} من ${sleepAdhkarItems.length}):`
                          : 'جاهز للتشغيل المتتابع:'}
                      </span>
                      <span className={`text-xs truncate font-medium ${isLight ? 'text-stone-800' : 'text-neutral-100'}`}>
                        {activeSleepDhikr
                          ? activeSleepDhikr.topic || activeSleepDhikr.text
                          : `اضغط «تشغيل جميع أذكار النوم بالتتابع» للاستماع إلى ${sleepAdhkarItems.length} ذكراً بصوت الشيخ مشاري العفاسي`}
                      </span>
                    </div>

                    {/* Previous / Next / Repetition Counter Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {activeSleepDhikr && (
                        <span className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl border ${
                          isLight
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}>
                          التكرار: {sleepCurrentRepetition} / {activeSleepDhikr.count}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={handlePrevSleepDhikr}
                        disabled={!isSleepActive || activeSleepIndex <= 0}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl disabled:opacity-40 disabled:pointer-events-none text-xs font-bold border transition-all cursor-pointer ${
                          isLight
                            ? 'bg-stone-100 hover:bg-stone-200 text-stone-800 border-stone-200'
                            : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
                        }`}
                        title="الذكر السابق"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>السابق</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNextSleepDhikr}
                        disabled={!isSleepActive || activeSleepIndex >= sleepAdhkarItems.length - 1}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl disabled:opacity-40 disabled:pointer-events-none text-xs font-bold border transition-all cursor-pointer ${
                          isLight
                            ? 'bg-stone-100 hover:bg-stone-200 text-stone-800 border-stone-200'
                            : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
                        }`}
                        title="الذكر التالي"
                      >
                        <span>التالي</span>
                        <SkipBack className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Live Audio Track Progress Bar */}
                  {isSleepActive && (
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-stone-200' : 'bg-white/10'}`}>
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-200"
                        style={{ width: `${sleepAudioProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Adhkar Cards List (or New Ruqyah Audio System when activeCategory === 'ruqyah') */}
      {activeCategory === 'ruqyah' && !searchQuery && timingFilter !== 'favorites' ? (
        <RuqyahView theme={theme} />
      ) : displayedAdhkar.length === 0 ? (
        <div
          className={`p-10 rounded-3xl border text-center space-y-2 ${
            isLight
              ? 'bg-white border-stone-200 text-stone-600'
              : 'bg-neutral-900/50 border-white/10 text-neutral-400'
          }`}
        >
          <BookOpen className="w-8 h-8 mx-auto opacity-50 mb-2" />
          <p className="font-bold text-sm">لا توجد أذكار مطابقة للبحث أو التصفية الحالية</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setTimingFilter('all');
              setQuranicSubFilter('all');
            }}
            className="text-xs text-emerald-400 underline mt-2"
          >
            إعادة عرض جميع أذكار القسم
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedAdhkar.map((dhikr, index) => {
            const current = userCounts[dhikr.id] || 0;
            const isDone = current >= dhikr.count;
            const isFav = !!favorites[dhikr.id];
            const isTakhrijOpen = !!expandedTakhrijIds[dhikr.id];
            const isAudioPlaying = playingDhikrId === dhikr.id;
            const isThisAudioPaused = isAudioPlaying && isAudioPaused;

            const prevSubCategory = index > 0 ? displayedAdhkar[index - 1].subCategory : undefined;
            const showSubCategoryHeader =
              activeCategory === 'quranic' &&
              !searchQuery &&
              dhikr.subCategory &&
              dhikr.subCategory !== prevSubCategory;

            return (
              <React.Fragment key={dhikr.id}>
                {showSubCategoryHeader && (
                  <div
                    className={`p-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-between ${
                      dhikr.subCategory === 'أدعية من القرآن الكريم'
                        ? isLight
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : isLight
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    }`}
                  >
                    <span>
                      {dhikr.subCategory === 'أدعية من القرآن الكريم'
                        ? 'القسم الأول: أدعية من القرآن الكريم'
                        : 'القسم الثاني: أدعية من السنة النبوية'}
                    </span>
                    <span className="text-xs font-normal opacity-80">
                      {dhikr.subCategory === 'أدعية من القرآن الكريم'
                        ? 'بنص الآيات القرآنية الكريمة'
                        : 'من الأحاديث الصحيحة والحسنة الثابتة'}
                    </span>
                  </div>
                )}

                <div
                  ref={el => {
                    cardRefs.current[dhikr.id] = el;
                  }}
                  className={`relative overflow-hidden rounded-3xl p-5 sm:p-6 border transition-all duration-300 ${
                    isAudioPlaying
                      ? isLight
                        ? 'bg-amber-50/95 border-amber-500 ring-2 ring-amber-400/50 shadow-xl'
                        : 'bg-emerald-950/40 border-amber-400/80 ring-2 ring-amber-400/30 shadow-xl shadow-amber-950/20'
                      : isDone
                      ? isLight
                        ? 'bg-emerald-50/90 border-emerald-500/50 shadow-sm'
                        : 'bg-emerald-950/25 border-emerald-500/45 shadow-lg shadow-emerald-950/20'
                      : isLight
                      ? 'bg-white border-stone-200/90 shadow-md hover:border-amber-700/30'
                      : 'bg-neutral-900/80 border-white/10 shadow-lg hover:border-emerald-500/25'
                  }`}
                >
                  {/* Card Top Bar (Number, Topic Tag, Grade Badge & Action Icons — without repeating dhikr text) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-current/10">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center ${
                          isLight ? 'bg-stone-100 text-stone-700' : 'bg-white/10 text-emerald-300'
                        }`}
                      >
                        {index + 1}
                      </span>

                      {dhikr.topic && (
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                            isLight
                              ? 'bg-stone-100 text-stone-800 border-stone-300'
                              : 'bg-white/5 text-amber-200 border-white/10'
                          }`}
                        >
                          {dhikr.topic}
                        </span>
                      )}

                      {/* Hadith Grade Badge */}
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${getGradeBadgeStyle(
                          dhikr.grade
                        )}`}
                      >
                        {dhikr.grade === 'قرآن كريم' || dhikr.grade === 'صيغة دعاء وصلاة على النبي ﷺ'
                          ? dhikr.grade
                          : `الدرجة: ${dhikr.grade}`}
                      </span>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border ${
                          isLight
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                        }`}
                      >
                        التكرار: {dhikr.count} {dhikr.count === 1 ? 'مرة' : 'مرات'}
                      </span>

                      {isAudioPlaying && dhikr.category === 'sleep' && (
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-lg bg-amber-500 text-stone-950 animate-pulse">
                          {isThisAudioPaused
                            ? `متوقف مؤقتاً (${sleepCurrentRepetition}/${dhikr.count})`
                            : `يُقرأ الآن (${sleepCurrentRepetition}/${dhikr.count})`}
                        </span>
                      )}
                    </div>

                    {/* Card Utility Actions (Audio for Sleep Adhkar & Quranic verses, Takhrij, Copy, Share, Favorite, Reset) */}
                    <div className="flex items-center gap-1 flex-wrap">
                      {hasQuranAudio(dhikr) && (
                        <button
                          onClick={() => playDhikrAudio(dhikr)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            isAudioPlaying
                              ? 'bg-amber-500 text-stone-950 border-amber-400 shadow-sm'
                              : isLight
                              ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                              : 'bg-white/5 hover:bg-white/10 text-emerald-300 border-white/10'
                          }`}
                          title={
                            isAudioPlaying
                              ? dhikr.category === 'sleep'
                                ? isThisAudioPaused
                                  ? 'استئناف القراءة'
                                  : 'إيقاف مؤقت'
                                : 'إيقاف التلاوة'
                              : 'استماع بصوت الشيخ مشاري العفاسي'
                          }
                        >
                          {isAudioPlaying ? (
                            dhikr.category === 'sleep' ? (
                              isThisAudioPaused ? (
                                <Play className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Pause className="w-3.5 h-3.5 fill-current" />
                              )
                            ) : (
                              <VolumeX className="w-3.5 h-3.5" />
                            )
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {isAudioPlaying
                              ? dhikr.category === 'sleep'
                                ? isThisAudioPaused
                                  ? 'استئناف'
                                  : 'إيقاف مؤقت'
                                : 'إيقاف'
                              : 'استماع'}
                          </span>
                        </button>
                      )}

                      <button
                        onClick={() => toggleTakhrij(dhikr.id)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          isTakhrijOpen
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : isLight
                            ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                            : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                        }`}
                        title="عرض المصدر والتخريج التفصيلي"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>التخريج</span>
                        {isTakhrijOpen ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>

                      <button
                        onClick={() => handleCopy(dhikr)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          isLight
                            ? 'border-stone-200 text-stone-600 hover:bg-stone-100'
                            : 'border-white/5 text-neutral-400 hover:text-white hover:bg-white/5'
                        }`}
                        title="نسخ الذكر مع المصدر"
                      >
                        {copiedId === dhikr.id ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        onClick={() => handleShare(dhikr)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          isLight
                            ? 'border-stone-200 text-stone-600 hover:bg-stone-100'
                            : 'border-white/5 text-neutral-400 hover:text-white hover:bg-white/5'
                        }`}
                        title="مشاركة الذكر"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => toggleFavorite(dhikr.id)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          isFav
                            ? 'text-rose-500 border-rose-500/30 bg-rose-500/10'
                            : isLight
                            ? 'border-stone-200 text-stone-600 hover:bg-stone-100'
                            : 'border-white/5 text-neutral-400 hover:text-white hover:bg-white/5'
                        }`}
                        title="إضافة للمفضلة"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        onClick={() => handleResetSingle(dhikr.id)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          isLight
                            ? 'border-stone-200 text-stone-600 hover:bg-stone-100'
                            : 'border-white/5 text-neutral-400 hover:text-white hover:bg-white/5'
                        }`}
                        title="تصفير عداد هذا الذكر"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* For Surah Al-Mulk (s-12): Audio-Only Card + Direct Navigation Button to Surah Al-Mulk in the Quran Section (NO written verse text) */}
                  {dhikr.id === 's-12' ? (
                    <div className="space-y-3 mb-3.5">
                      {/* Dedicated Audio Player Box for Surah Al-Mulk by Sheikh Mishary Alafasy */}
                      <div
                        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                          isLight
                            ? 'bg-emerald-50/90 border-emerald-300 text-stone-900'
                            : 'bg-emerald-950/35 border-emerald-500/30 text-neutral-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                              isAudioPlaying
                                ? 'bg-amber-500 text-stone-950 border-amber-400 shadow-md'
                                : isLight
                                ? 'bg-emerald-800 text-white border-emerald-700'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            }`}
                          >
                            <Volume2 className={`w-5 h-5 ${isAudioPlaying && !isThisAudioPaused ? 'animate-pulse' : ''}`} />
                          </div>
                          <div>
                            <div className="font-extrabold text-sm sm:text-base">
                              تلاوة سورة الملك كاملة (تبارك الذي بيده الملك)
                            </div>
                            <div className={`text-xs mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
                              بصوت القارئ الشيخ مشاري بن راشد العفاسي — من أول آية إلى آخر آية (٣٠ آية)
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => playDhikrAudio(dhikr)}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer shadow-md ${
                            isAudioPlaying
                              ? isThisAudioPaused
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                                : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-stone-950'
                          }`}
                        >
                          {isAudioPlaying ? (
                            isThisAudioPaused ? (
                              <>
                                <Play className="w-4 h-4 fill-current" />
                                <span>استئناف تلاوة سورة الملك</span>
                              </>
                            ) : (
                              <>
                                <Pause className="w-4 h-4 fill-current" />
                                <span>إيقاف مؤقت</span>
                              </>
                            )
                          ) : (
                            <>
                              <Play className="w-4 h-4 fill-current" />
                              <span>تشغيل سورة الملك بصوت العفاسي</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Direct Navigation Box to Surah Al-Mulk in the Holy Quran Section */}
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenMushafPage) {
                            onOpenMushafPage(562);
                          }
                        }}
                        className={`w-full p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 group cursor-pointer ${
                          isLight
                            ? 'bg-gradient-to-r from-amber-50 via-white to-amber-50 hover:from-amber-100 hover:to-amber-50 border-amber-400/80 text-stone-900 shadow-sm'
                            : 'bg-gradient-to-r from-amber-500/15 via-neutral-900/90 to-emerald-500/15 hover:from-amber-500/25 hover:to-emerald-500/25 border-amber-400/40 text-amber-100 shadow-md'
                        }`}
                      >
                        <div className="flex items-center gap-3 text-right">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 ${
                              isLight
                                ? 'bg-amber-800 text-amber-100 border-amber-700'
                                : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                            }`}
                          >
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                              <span>الانتقال إلى سورة الملك في القرآن الكريم</span>
                            </div>
                            <div className={`text-xs mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
                              فتح سورة الملك مباشرة في المصحف الشريف (الجزء ٢٩ — الصفحة ٥٦٢) للقراءة والتدبر
                            </div>
                          </div>
                        </div>

                        <div
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border shrink-0 transition-all ${
                            isLight
                              ? 'bg-amber-800 text-white border-amber-700 group-hover:bg-amber-900'
                              : 'bg-amber-400/20 text-amber-200 border-amber-400/40 group-hover:bg-amber-400 group-hover:text-stone-950'
                          }`}
                        >
                          فتح السورة ←
                        </div>
                      </button>
                    </div>
                  ) : (
                    /* Single Unabridged Voweled Dhikr Text (Displayed ONCE ONLY) */
                    <div
                      data-quran-preserve="true"
                      dir="rtl"
                      className={`font-quran ${getFontSizeClass()} text-justify mb-2.5 select-text px-1 whitespace-pre-line ${
                        isLight ? 'text-stone-900' : 'text-neutral-100'
                      }`}
                    >
                      <span className="font-sans font-bold text-sm sm:text-base ml-1.5 opacity-75">
                        {index + 1}-
                      </span>
                      {dhikr.text}
                    </div>
                  )}

                  {/* Source Directly Below the Dhikr Text */}
                  <div
                    className={`text-xs mb-3.5 px-1 leading-relaxed ${
                      isLight ? 'text-stone-600' : 'text-neutral-400'
                    }`}
                  >
                    <span className="font-bold">المصدر: </span>
                    <span>{dhikr.source}</span>
                  </div>

                  {/* Virtue / Merit Box (Authentic Hadith Virtues Only) */}
                  {dhikr.virtue && (
                    <div
                      className={`text-xs p-3.5 rounded-2xl border mb-4 leading-relaxed ${
                        isLight
                          ? 'bg-amber-50/90 border-amber-300/80 text-amber-950'
                          : 'bg-amber-500/5 border-amber-500/20 text-amber-200/90'
                      }`}
                    >
                      <span className="font-bold">الفضل والبركة: </span>
                      {dhikr.virtue}
                    </div>
                  )}

                {/* Expandable Scholarly Takhrij & Documentation Panel */}
                {isTakhrijOpen && (
                  <div
                    className={`p-4 rounded-2xl border mb-4 text-xs space-y-2 leading-relaxed animate-fadeIn ${
                      isLight
                        ? 'bg-stone-100/90 border-stone-300 text-stone-800'
                        : 'bg-black/50 border-emerald-500/30 text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b pb-2 border-current/10">
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        بطاقة التوثيق والتخريج الحديثي
                      </span>
                      <span className={`font-bold px-2 py-0.5 rounded border ${getGradeBadgeStyle(dhikr.grade)}`}>
                        {dhikr.grade}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="opacity-70">المصدر المعتمد: </span>
                        <span className="font-bold">{dhikr.sourceBook}</span>
                      </div>
                      {dhikr.hadithNumber && (
                        <div>
                          <span className="opacity-70">رقم الحديث / الأثر: </span>
                          <span className="font-mono font-bold">{dhikr.hadithNumber}</span>
                        </div>
                      )}
                      {dhikr.surahInfo && (
                        <div>
                          <span className="opacity-70">السورة والآيات: </span>
                          <span className="font-bold">{dhikr.surahInfo}</span>
                        </div>
                      )}
                      {dhikr.narrator && (
                        <div>
                          <span className="opacity-70">الصحابي الراوي: </span>
                          <span className="font-bold">{dhikr.narrator}</span>
                        </div>
                      )}
                      <div>
                        <span className="opacity-70">عدد التكرار المشروع: </span>
                        <span className="font-bold">{dhikr.count} مرات</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-current/10">
                      <span className="font-bold block mb-1 text-amber-600 dark:text-amber-300">
                        تفاصيل التخريج والتحقيق:
                      </span>
                      <p>{dhikr.takhrijDetails}</p>
                    </div>
                  </div>
                )}

                {/* Dedicated Interactive Counter Area */}
                <button
                  type="button"
                  onClick={() => handleIncrement(dhikr, index)}
                  className={`w-full py-3.5 px-5 rounded-2xl border font-bold transition-all flex items-center justify-between active:scale-[0.99] cursor-pointer ${
                    isDone
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-600/20'
                      : isLight
                      ? 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-950 border-emerald-300 shadow-sm'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border-emerald-500/35'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-mono ${
                        isDone
                          ? 'bg-white/20 text-white'
                          : isLight
                          ? 'bg-emerald-700 text-white'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : current}
                    </div>
                    <span className="text-xs sm:text-sm">
                      {isDone
                        ? 'اكتمل عدد تكرار الذكر بحمد الله'
                        : 'اضغط هنا للتسبيح والعدّ التفاعلي'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs opacity-80 hidden sm:inline">
                      التكرار المطلوب: {dhikr.count}
                    </span>
                    <div
                      className={`px-3.5 py-1 rounded-xl font-mono text-sm sm:text-base font-extrabold ${
                        isDone
                          ? 'bg-black/20 text-white'
                          : isLight
                          ? 'bg-white text-emerald-900 border border-emerald-200'
                          : 'bg-black/40 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {current} / {dhikr.count}
                    </div>
                  </div>
                </button>
              </div>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Reminders & Notifications Modal (12-Hour Format ص / م) */}
      {isRemindersModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 ${
              isLight
                ? 'bg-[#fcf9f2] border-stone-300 text-stone-900'
                : 'bg-[#121614] border-emerald-500/30 text-neutral-100'
            }`}
          >
            <div className="flex items-center justify-between border-b pb-3 border-current/10">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                <h3 className="font-extrabold text-base sm:text-lg">
                  منبّه وتذكير الأذكار اليومية (نظام ١٢ ساعة)
                </h3>
              </div>
              <button
                onClick={() => setIsRemindersModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs opacity-80 leading-relaxed">
              اضبط مواعيد التذكير بأذكار الصباح والمساء والنوم والورد اليومي بنظام ١٢ ساعة (صباحاً «ص» / مساءً «م»).
            </p>

            <div className="space-y-3">
              {reminders.map(rem => (
                <div
                  key={rem.id}
                  className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                    isLight
                      ? 'bg-white border-stone-200'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={rem.enabled}
                      onChange={e => {
                        const checked = e.target.checked;
                        setReminders(prev =>
                          prev.map(r => (r.id === rem.id ? { ...r, enabled: checked } : r))
                        );
                        if (checked && 'Notification' in window && Notification.permission === 'default') {
                          Notification.requestPermission();
                        }
                      }}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-xs sm:text-sm">{rem.label}</div>
                      <div className="text-[11px] opacity-70 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          الموعد المضبوط: {rem.hour12}:{String(rem.minute).padStart(2, '0')} {rem.period}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 12-Hour Selectors */}
                  <div className="flex items-center gap-1.5 text-xs">
                    <select
                      value={rem.hour12}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setReminders(prev =>
                          prev.map(r => (r.id === rem.id ? { ...r, hour12: val } : r))
                        );
                      }}
                      className={`px-2 py-1.5 rounded-xl border font-mono font-bold ${
                        isLight
                          ? 'bg-stone-100 border-stone-300 text-stone-900'
                          : 'bg-neutral-800 border-white/15 text-white'
                      }`}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <span>:</span>
                    <select
                      value={rem.minute}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setReminders(prev =>
                          prev.map(r => (r.id === rem.id ? { ...r, minute: val } : r))
                        );
                      }}
                      className={`px-2 py-1.5 rounded-xl border font-mono font-bold ${
                        isLight
                          ? 'bg-stone-100 border-stone-300 text-stone-900'
                          : 'bg-neutral-800 border-white/15 text-white'
                      }`}
                    >
                      {[0, 15, 30, 45].map(m => (
                        <option key={m} value={m}>
                          {String(m).padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <select
                      value={rem.period}
                      onChange={e => {
                        const val = e.target.value as 'ص' | 'م';
                        setReminders(prev =>
                          prev.map(r => (r.id === rem.id ? { ...r, period: val } : r))
                        );
                      }}
                      className={`px-2.5 py-1.5 rounded-xl border font-bold ${
                        isLight
                          ? 'bg-amber-100 border-amber-300 text-amber-900'
                          : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                      }`}
                    >
                      <option value="ص">ص</option>
                      <option value="م">م</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsRemindersModalOpen(false)}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                حفظ وإغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Control Panel Modal (لوحة إدارة الأذكار والتوثيق الشرعي) */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-5 ${
              isLight
                ? 'bg-[#fcf9f2] border-stone-300 text-stone-900'
                : 'bg-[#111513] border-emerald-500/30 text-neutral-100'
            }`}
          >
            <div className="flex items-center justify-between border-b pb-3 border-current/10 sticky top-0 bg-inherit z-10">
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-emerald-500" />
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg">
                    لوحة إدارة الأذكار والتوثيق الحديثي
                  </h3>
                  <p className="text-[11px] opacity-75">
                    إضافة أو تعديل أو ترتيب الأذكار مع إلزامية توثيق المصدر ودرجة الحديث
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAdminModalOpen(false);
                  setEditingDhikrId(null);
                  setAdminError(null);
                  setAdminSuccess(null);
                }}
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {adminError && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{adminError}</span>
              </div>
            )}

            {adminSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{adminSuccess}</span>
              </div>
            )}

            {/* Add / Edit Dhikr Form */}
            <form
              onSubmit={handleSaveAdminForm}
              className={`p-4 rounded-2xl border space-y-3 text-xs ${
                isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className="font-bold text-sm text-emerald-500 flex items-center justify-between">
                <span>{editingDhikrId ? 'تعديل الذكر المحدد' : 'إضافة ذكر جديد موثّق'}</span>
                {editingDhikrId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDhikrId(null);
                      setFormState({
                        title: '',
                        category: adminCategoryFilter,
                        text: '',
                        count: 1,
                        sourceBook: '',
                        hadithNumber: '',
                        surahInfo: '',
                        narrator: '',
                        grade: 'صحيح',
                        takhrijDetails: '',
                        virtue: '',
                        timingType: 'مقيّد بوقت',
                        audioUrl: ''
                      });
                    }}
                    className="text-xs text-rose-400 underline"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block mb-1 font-semibold">القسم *</label>
                  <select
                    value={formState.category}
                    onChange={e => {
                      const cat = e.target.value as DhikrCategoryId;
                      setFormState(prev => ({ ...prev, category: cat }));
                      setAdminCategoryFilter(cat);
                    }}
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    {ADHKAR_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.number}. {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-semibold">عنوان الذكر</label>
                  <input
                    type="text"
                    value={formState.title}
                    onChange={e => setFormState(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="مثال: سيد الاستغفار"
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-semibold">عدد مرات التكرار *</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={formState.count}
                    onChange={e => setFormState(prev => ({ ...prev, count: Number(e.target.value) }))}
                    className={`w-full p-2 rounded-xl border font-mono ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold">نص الذكر كاملاً بالتشكيل *</label>
                <textarea
                  rows={3}
                  value={formState.text}
                  onChange={e => setFormState(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="أدخل نص الذكر أو الآية كاملاً بالتشكيل الدقيق..."
                  className={`w-full p-2.5 rounded-xl border font-quran text-base ${
                    isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block mb-1 font-semibold">اسم الكتاب / المصدر الشرعي *</label>
                  <input
                    type="text"
                    value={formState.sourceBook}
                    onChange={e => setFormState(prev => ({ ...prev, sourceBook: e.target.value }))}
                    placeholder="مثال: صحيح البخاري"
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-semibold">رقم الحديث (أو السورة والآية)</label>
                  <input
                    type="text"
                    value={formState.hadithNumber}
                    onChange={e => setFormState(prev => ({ ...prev, hadithNumber: e.target.value }))}
                    placeholder="مثال: 6306"
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-semibold">درجة الحديث *</label>
                  <select
                    value={formState.grade}
                    onChange={e => setFormState(prev => ({ ...prev, grade: e.target.value as HadithGrade }))}
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    {GRADE_OPTIONS.map(g => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block mb-1 font-semibold">الصحابي الراوي</label>
                  <input
                    type="text"
                    value={formState.narrator}
                    onChange={e => setFormState(prev => ({ ...prev, narrator: e.target.value }))}
                    placeholder="مثال: أبو هريرة رضي الله عنه"
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-semibold">اسم السورة ورقم الآية (للآيات)</label>
                  <input
                    type="text"
                    value={formState.surahInfo}
                    onChange={e => setFormState(prev => ({ ...prev, surahInfo: e.target.value }))}
                    placeholder="مثال: سورة البقرة | الآية 255"
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-semibold">تصنيف التوقيت</label>
                  <select
                    value={formState.timingType}
                    onChange={e =>
                      setFormState(prev => ({
                        ...prev,
                        timingType: e.target.value as TimingCategoryType
                      }))
                    }
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    <option value="مقيّد بوقت">مقيّد بوقت</option>
                    <option value="مقيّد بمناسبة">مقيّد بمناسبة</option>
                    <option value="دعاء مطلق">دعاء مطلق</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold">تفاصيل التخريج والتحقيق العلمي *</label>
                <input
                  type="text"
                  value={formState.takhrijDetails}
                  onChange={e => setFormState(prev => ({ ...prev, takhrijDetails: e.target.value }))}
                  placeholder="مثال: أخرجه البخاري في كتاب الدعوات (6306)..."
                  className={`w-full p-2 rounded-xl border ${
                    isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block mb-1 font-semibold">الفضل والثواب الوارد (اختياري)</label>
                  <input
                    type="text"
                    value={formState.virtue}
                    onChange={e => setFormState(prev => ({ ...prev, virtue: e.target.value }))}
                    placeholder="مثال: من قالها حين يصبح..."
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold">رابط ملف صوتي خارجي MP3 (اختياري)</label>
                  <input
                    type="url"
                    value={formState.audioUrl}
                    onChange={e => setFormState(prev => ({ ...prev, audioUrl: e.target.value }))}
                    placeholder="https://..."
                    className={`w-full p-2 rounded-xl border ${
                      isLight ? 'bg-stone-50 border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingDhikrId ? 'حفظ التعديلات الموثّقة' : 'إضافة الذكر وتوثيقه'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetDatasetToDefault}
                  className="text-[11px] text-amber-500 hover:underline"
                >
                  استعادة قاعدة البيانات الافتراضية
                </button>
              </div>
            </form>

            {/* Existing Adhkar List in Selected Admin Category */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">
                  أذكار قسم ({ADHKAR_CATEGORIES.find(c => c.id === adminCategoryFilter)?.label}) — الترتيب والإظهار:
                </span>
                <select
                  value={adminCategoryFilter}
                  onChange={e => setAdminCategoryFilter(e.target.value as DhikrCategoryId)}
                  className={`p-1.5 rounded-xl border text-xs ${
                    isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                  }`}
                >
                  {ADHKAR_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.number}. {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {adhkarList
                  .filter(i => i.category === adminCategoryFilter)
                  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
                  .map(item => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                        item.isActive === false ? 'opacity-50' : ''
                      } ${isLight ? 'bg-white border-stone-200' : 'bg-black/40 border-white/10'}`}
                    >
                      <div className="truncate flex-1">
                        <div className="font-bold truncate">
                          {item.title || item.text.slice(0, 45)} ({item.count} مرات)
                        </div>
                        <div className="text-[10px] opacity-70 truncate">
                          {item.sourceBook} — الدرجة: {item.grade}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveOrderAdmin(item.id, 'up')}
                          className="p-1.5 rounded-lg hover:bg-white/10"
                          title="تحريك لأعلى"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrderAdmin(item.id, 'down')}
                          className="p-1.5 rounded-lg hover:bg-white/10"
                          title="تحريك لأسفل"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditDhikr(item)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-amber-400"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActiveAdmin(item.id)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-400"
                          title={item.isActive === false ? 'إظهار الذكر' : 'إخفاء الذكر'}
                        >
                          {item.isActive === false ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdmin(item.id)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-rose-400"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Sequential Player Bar for Sleep Adhkar while scrolling */}
      {activeCategory === 'sleep' && isSequentialSleepMode && playingDhikrId && (() => {
        const activeSleepIdx = sleepAdhkarItems.findIndex(d => d.id === playingDhikrId);
        const activeSleepItem = activeSleepIdx >= 0 ? sleepAdhkarItems[activeSleepIdx] : null;
        if (!activeSleepItem) return null;

        return (
          <div className="fixed bottom-[calc(5rem+var(--tj-safe-bottom))] left-[max(0.75rem,var(--tj-safe-left))] right-[max(0.75rem,var(--tj-safe-right))] z-40 max-w-2xl mx-auto">
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#0e1512]/95 border border-emerald-500/40 shadow-2xl backdrop-blur-md text-white space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isAudioPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-ping'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-bold">
                      <span>الذكر {activeSleepIdx + 1} من {sleepAdhkarItems.length}</span>
                      <span>•</span>
                      <span>التكرار {sleepCurrentRepetition} من {activeSleepItem.count}</span>
                      <span className="hidden sm:inline text-emerald-300">• الشيخ مشاري العفاسي</span>
                    </div>
                    <p className="text-xs text-neutral-100 truncate font-quran">
                      {activeSleepItem.topic || activeSleepItem.text}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handlePrevSleepDhikr}
                    disabled={activeSleepIdx <= 0}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white transition-all cursor-pointer"
                    title="الذكر السابق"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePauseResumeSleepAudio}
                    className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1 transition-all cursor-pointer ${
                      isAudioPaused
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                        : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                    }`}
                  >
                    {isAudioPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>استئناف</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>إيقاف مؤقت</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSleepDhikr}
                    disabled={activeSleepIdx >= sleepAdhkarItems.length - 1}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white transition-all cursor-pointer"
                    title="الذكر التالي"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={stopAudioPlayback}
                    className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 text-neutral-300 hover:text-rose-200 transition-all cursor-pointer"
                    title="إيقاف المشغل"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                </div>
              </div>

              <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-200"
                  style={{ width: `${sleepAudioProgress}%` }}
                />
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
