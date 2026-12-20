import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Repeat,
  RotateCcw,
  RotateCw,
  SkipForward,
  SkipBack,
  Volume2,
  Settings2,
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  Copy,
  Share2,
  ShieldCheck,
  Headphones,
  ListMusic,
  Loader2,
  AlertCircle
} from 'lucide-react';
import {
  RUQYAH_RECITERS,
  RUQYAH_CATEGORIES,
  INITIAL_RUQYAH_ITEMS,
  RuqyahReciter,
  RuqyahCategoryId,
  RuqyahItem,
  getAuthenticAudioUrlsForReciter
} from '../data/ruqyahData';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';
import { Theme } from '../types';

interface RuqyahViewProps {
  theme?: Theme;
}

const STORAGE_KEY_ITEMS = 'rooh_ruqyah_items_v4';
const STORAGE_KEY_FAVORITES = 'rooh_ruqyah_favorites_v4';
const STORAGE_KEY_RECITER = 'rooh_ruqyah_selected_reciter_v3';
const AUDIO_CACHE_NAME = 'rooh-ruqyah-audio-cache-v1';

export const RuqyahView: React.FC<RuqyahViewProps> = ({ theme = 'light' }) => {
  // Respect Night Mode (dark) and Day Mode (light) while preserving the design
  const isDark = theme === 'dark';

  // 1. Selected Reciter State (Default: 1. ماهر المعيقلي)
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RECITER);
      if (saved && RUQYAH_RECITERS.some(r => r.id === saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return RUQYAH_RECITERS[0].id;
  });

  const selectedReciter: RuqyahReciter = useMemo(() => {
    return RUQYAH_RECITERS.find(r => r.id === selectedReciterId) || RUQYAH_RECITERS[0];
  }, [selectedReciterId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RECITER, selectedReciterId);
    } catch {
      // ignore
    }
  }, [selectedReciterId]);

  // 2. Ruqyah Dataset State (Persisted in localStorage for Content Management)
  const [ruqyahItems, setRuqyahItems] = useState<RuqyahItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ITEMS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= INITIAL_RUQYAH_ITEMS.length) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_RUQYAH_ITEMS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(ruqyahItems));
    } catch {
      // ignore
    }
  }, [ruqyahItems]);

  // 3. Saved / Favorite Audio Items State
  const [favorites, setFavorites] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FAVORITES);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  // 4. Exclusive Single Accordion State: ONLY one category can be open at a time (or null if all closed)
  const [openCategoryId, setOpenCategoryId] = useState<RuqyahCategoryId | null>('general');
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const firstItemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pendingScrollCategoryRef = useRef<RuqyahCategoryId | null>(null);

  // Smooth deterministic scroll to the beginning of the newly opened section & its first item
  useEffect(() => {
    if (!openCategoryId || pendingScrollCategoryRef.current !== openCategoryId) return;
    const targetCategory = openCategoryId;
    pendingScrollCategoryRef.current = null;

    // Wait for the previous accordion section to collapse in the DOM before calculating top position
    const rafId = requestAnimationFrame(() => {
      const sectionEl = sectionRefs.current[targetCategory];
      if (sectionEl) {
        const navbarOffset = 76; // Sticky navbar clearance so section header + first item are clearly visible
        const rect = sectionEl.getBoundingClientRect();
        const absoluteTop = window.scrollY + rect.top - navbarOffset;
        window.scrollTo({
          top: Math.max(0, absoluteTop),
          behavior: 'smooth'
        });
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [openCategoryId]);

  // Filter Mode: 'all' | 'audio_only' | 'favorites'
  const [viewFilter, setViewFilter] = useState<'all' | 'audio_only' | 'favorites'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 5. Real Audio Playback Engine State (powered by unifiedAudioEngine)
  const [activeItem, setActiveItem] = useState<RuqyahItem | null>(null);
  const [activeQueue, setActiveQueue] = useState<RuqyahItem[]>([]);
  const [activeSubTrackUrls, setActiveSubTrackUrls] = useState<string[]>([]);
  const [activeSubTrackIndex, setActiveSubTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [isRepeatEnabled, setIsRepeatEnabled] = useState<boolean>(false);
  const [isSequentialMode, setIsSequentialMode] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const handleAudioEndedRef = useRef<() => void>(() => {});

  // Refs to access latest state inside audio event listeners
  const stateRef = useRef({
    activeItem,
    activeQueue,
    activeSubTrackUrls,
    activeSubTrackIndex,
    isRepeatEnabled,
    isSequentialMode,
    selectedReciter
  });

  useEffect(() => {
    stateRef.current = {
      activeItem,
      activeQueue,
      activeSubTrackUrls,
      activeSubTrackIndex,
      isRepeatEnabled,
      isSequentialMode,
      selectedReciter
    };
  }, [
    activeItem,
    activeQueue,
    activeSubTrackUrls,
    activeSubTrackIndex,
    isRepeatEnabled,
    isSequentialMode,
    selectedReciter
  ]);

  // 6. Admin Content Management Modal State
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [adminCategoryFilter, setAdminCategoryFilter] = useState<RuqyahCategoryId>('general');
  const [adminReciterId, setAdminReciterId] = useState<string>(RUQYAH_RECITERS[0].id);
  const [adminForm, setAdminForm] = useState<{
    title: string;
    categoryId: RuqyahCategoryId;
    arabicText: string;
    source: string;
    type: 'quran' | 'hadith';
    surahNumber: string;
    customAudioUrl: string;
  }>({
    title: '',
    categoryId: 'general',
    arabicText: '',
    source: '',
    type: 'quran',
    surahNumber: '1',
    customAudioUrl: ''
  });
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  // Pre-warm next Audio URL metadata via unifiedAudioEngine
  const preloadAndCacheAudio = useCallback((url: string) => {
    if (!url) return;
    unifiedAudioEngine.preloadNext(url);
  }, []);

  // Load and play a specific URL on the unified audio engine
  const playUrlOnElement = useCallback(
    (url: string, itemTitle?: string, reciterName?: string) => {
      if (!url) return;
      setAudioError(null);
      setIsLoadingAudio(true);

      const curItem = stateRef.current.activeItem;
      const curReciter = stateRef.current.selectedReciter;

      unifiedAudioEngine.playTrack(
        {
          id: `ruqyah-${curItem?.id || 'track'}-${url}`,
          section: 'ruqyah',
          title: itemTitle || curItem?.title || 'الرقية الشرعية',
          reciterName: reciterName || curReciter.name,
          primaryUrl: url
        },
        {
          onPlay: () => {
            setIsPlaying(true);
            setIsLoadingAudio(false);
            setAudioError(null);
          },
          onPause: () => {
            setIsPlaying(false);
          },
          onLoadingChange: (loading) => {
            setIsLoadingAudio(loading);
          },
          onLoadedMetadata: (dur) => {
            setDuration(dur || 0);
          },
          onTimeUpdate: (cur, dur) => {
            setCurrentTime(cur);
            if (dur > 0) setDuration(dur);
          },
          onEnded: () => {
            handleAudioEndedRef.current();
          },
          onError: (msg) => {
            setIsPlaying(false);
            setIsLoadingAudio(false);
            setAudioError(msg);
          },
          onSectionPreempted: () => {
            setIsPlaying(false);
            setIsLoadingAudio(false);
          }
        }
      );
    },
    []
  );

  // Retry playing current active track
  const handleRetryCurrentAudio = useCallback(() => {
    if (!activeItem) return;
    const currentUrl = activeSubTrackUrls[activeSubTrackIndex];
    if (currentUrl) {
      playUrlOnElement(currentUrl);
    } else {
      const urls = getAuthenticAudioUrlsForReciter(activeItem, selectedReciter);
      if (urls.length > 0) {
        setActiveSubTrackUrls(urls);
        setActiveSubTrackIndex(0);
        playUrlOnElement(urls[0]);
      }
    }
  }, [activeItem, activeSubTrackUrls, activeSubTrackIndex, playUrlOnElement, selectedReciter]);

  // Start playing a specific RuqyahItem with the currently selected reciter
  const startPlayingItem = useCallback(
    (item: RuqyahItem, queue: RuqyahItem[] = [], sequential = false, reciterOverride?: RuqyahReciter) => {
      const reciter = reciterOverride || stateRef.current.selectedReciter;
      const urls = getAuthenticAudioUrlsForReciter(item, reciter);

      if (urls.length === 0) {
        setAudioError(`لا يتوفر تسجيل صوتي لهذا المقطع بصوت القارئ ${reciter.name}.`);
        return;
      }

      setActiveItem(item);
      setActiveQueue(queue.length > 0 ? queue : [item]);
      setActiveSubTrackUrls(urls);
      setActiveSubTrackIndex(0);
      setIsSequentialMode(sequential);
      // Ensure only the active item's section is open (Single Accordion)
      setOpenCategoryId(prev => {
        if (prev !== item.categoryId) {
          pendingScrollCategoryRef.current = item.categoryId;
        }
        return item.categoryId;
      });
      playUrlOnElement(urls[0]);

      // Preload next sub-track if multi-ayah
      if (urls.length > 1) {
        preloadAndCacheAudio(urls[1]);
      }
    },
    [playUrlOnElement, preloadAndCacheAudio]
  );

  // Toggle Play/Pause for a specific item card
  const handleToggleItemPlay = (item: RuqyahItem, sectionItems: RuqyahItem[]) => {
    const urls = getAuthenticAudioUrlsForReciter(item, selectedReciter);
    if (urls.length === 0) return;

    if (activeItem?.id === item.id) {
      if (audioError) {
        handleRetryCurrentAudio();
        return;
      }
      if (isPlaying) {
        unifiedAudioEngine.pause();
        setIsPlaying(false);
      } else {
        setAudioError(null);
        if (unifiedAudioEngine.getActiveSection() === 'ruqyah') {
          unifiedAudioEngine.resume();
          setIsPlaying(true);
        } else {
          handleRetryCurrentAudio();
        }
      }
      return;
    }

    const playableSectionItems = sectionItems.filter(
      i => getAuthenticAudioUrlsForReciter(i, selectedReciter).length > 0
    );
    startPlayingItem(item, playableSectionItems, true);
  };

  // Play all playable items in a category sequentially
  const handlePlaySectionSequentially = (categoryId: RuqyahCategoryId, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const playable = ruqyahItems.filter(
      item =>
        item.categoryId === categoryId &&
        getAuthenticAudioUrlsForReciter(item, selectedReciter).length > 0
    );
    if (playable.length === 0) return;

    pendingScrollCategoryRef.current = categoryId;
    setOpenCategoryId(categoryId);
    startPlayingItem(playable[0], playable, true);
  };

  // Play entire Ruqyah across all sections sequentially
  const handlePlayFullRuqyahSequentially = () => {
    const allPlayable = ruqyahItems.filter(
      item => getAuthenticAudioUrlsForReciter(item, selectedReciter).length > 0
    );
    if (allPlayable.length === 0) return;
    startPlayingItem(allPlayable[0], allPlayable, true);
  };

  // When user switches reciter while an item is active, immediately switch stream to the new reciter's authentic voice
  const handleSelectReciter = (reciter: RuqyahReciter) => {
    setSelectedReciterId(reciter.id);
    setAudioError(null);

    if (activeItem) {
      const newUrls = getAuthenticAudioUrlsForReciter(activeItem, reciter);
      if (newUrls.length > 0) {
        setActiveSubTrackUrls(newUrls);
        setActiveSubTrackIndex(0);
        if (isPlaying) {
          playUrlOnElement(newUrls[0], activeItem.title, reciter.name);
        } else {
          unifiedAudioEngine.preloadNext(newUrls[0]);
        }
      } else {
        // Selected reciter does not have this track; stop cleanly without playing another reciter's voice
        unifiedAudioEngine.stopSection('ruqyah');
        setIsPlaying(false);
        setIsLoadingAudio(false);
        setActiveItem(null);
      }
    }
  };

  // Handle Track Ended: advance to next sub-track (ayah), or repeat, or advance to next item in queue
  const handleAudioEnded = () => {
    const {
      activeItem: curItem,
      activeQueue: queue,
      activeSubTrackUrls: subUrls,
      activeSubTrackIndex: subIdx,
      isRepeatEnabled: repeat,
      isSequentialMode: sequential
    } = stateRef.current;

    // 1. If there are more verses/surahs (sub-tracks) inside the current Ruqyah item, play the next one seamlessly
    if (subIdx + 1 < subUrls.length) {
      const nextSubIdx = subIdx + 1;
      setActiveSubTrackIndex(nextSubIdx);
      playUrlOnElement(subUrls[nextSubIdx]);
      if (nextSubIdx + 1 < subUrls.length) {
        preloadAndCacheAudio(subUrls[nextSubIdx + 1]);
      }
      return;
    }

    // 2. If repeat is enabled, replay current item from its first sub-track
    if (repeat && curItem && subUrls.length > 0) {
      setActiveSubTrackIndex(0);
      playUrlOnElement(subUrls[0]);
      return;
    }

    // 3. If sequential mode is active and there is a next item in the queue, play it
    if (sequential && curItem && queue.length > 0) {
      const currentIdxInQueue = queue.findIndex(i => i.id === curItem.id);
      if (currentIdxInQueue !== -1 && currentIdxInQueue + 1 < queue.length) {
        const nextItem = queue[currentIdxInQueue + 1];
        startPlayingItem(nextItem, queue, true);
        return;
      }
    }

    // Otherwise stop
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setCurrentTime(0);
  };
  handleAudioEndedRef.current = handleAudioEnded;

  // Skip to next or previous item in queue
  const handleSkipQueueItem = (direction: 'next' | 'prev') => {
    if (!activeItem || activeQueue.length === 0) return;
    const idx = activeQueue.findIndex(i => i.id === activeItem.id);
    if (idx === -1) return;
    const targetIdx = direction === 'next' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= activeQueue.length) return;
    startPlayingItem(activeQueue[targetIdx], activeQueue, isSequentialMode);
  };

  // Seek forward/backward by delta seconds (±10s)
  const handleSeekRelative = (deltaSeconds: number) => {
    const nextTime = Math.max(0, Math.min(duration || 0, currentTime + deltaSeconds));
    unifiedAudioEngine.seekTo(nextTime);
    setCurrentTime(nextTime);
  };

  // Seek to exact time from slider
  const handleSeekAbsolute = (newTime: number) => {
    unifiedAudioEngine.seekTo(newTime);
    setCurrentTime(newTime);
  };

  // Close Bottom Player
  const handleClosePlayer = () => {
    unifiedAudioEngine.stopSection('ruqyah');
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setAudioError(null);
    setActiveItem(null);
    setCurrentTime(0);
    setDuration(0);
  };

  /**
   * Exclusive Single Accordion Toggle + Auto-Scroll to Beginning of Opened Section:
   * - Clicking the currently open section closes it (null).
   * - Clicking any other section immediately closes the previous section, opens the clicked one,
   *   and scrolls smoothly to the start of the new section (first item).
   */
  const toggleCategoryAccordion = (categoryId: RuqyahCategoryId) => {
    setOpenCategoryId(prev => {
      const next = prev === categoryId ? null : categoryId;
      if (next) {
        pendingScrollCategoryRef.current = next;
      }
      return next;
    });
  };

  // Toggle Favorite Item
  const toggleFavorite = (id: string) => {
    setFavorites(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Copy Item Text & Source
  const handleCopyItem = (item: RuqyahItem) => {
    const textToCopy =
      item.type === 'hadith'
        ? `${item.title}\n${item.arabicText}\nالمصدر: ${item.source}`
        : `${item.title}\nالمصدر: ${item.source}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Share Item
  const handleShareItem = async (item: RuqyahItem) => {
    const shareText =
      item.type === 'hadith'
        ? `${item.title}\n${item.arabicText}\nالمصدر: ${item.source}\n\nقسم الرقية الشرعية - تطبيق ترجمان القرآن`
        : `${item.title}\nالمصدر: ${item.source}\n\nقسم الرقية الشرعية - تطبيق ترجمان القرآن`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: shareText
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyItem(item);
  };

  // Format MM:SS
  const formatTime = (sec: number) => {
    if (!sec || !isFinite(sec) || sec < 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Admin Content Management Handlers
  const handleOpenEditItem = (item: RuqyahItem) => {
    setEditingItemId(item.id);
    setAdminCategoryFilter(item.categoryId);
    const existingCustomUrl =
      item.customAudioByReciter?.[adminReciterId]?.[0] || '';
    setAdminForm({
      title: item.title,
      categoryId: item.categoryId,
      arabicText: item.arabicText,
      source: item.source,
      type: item.type,
      surahNumber: item.surahNumber ? String(item.surahNumber) : '1',
      customAudioUrl: existingCustomUrl
    });
    setAdminNotice(null);
  };

  const handleSaveAdminItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.title.trim() || !adminForm.source.trim()) {
      setAdminNotice('يرجى تعبئة عنوان المقطع والمصدر الشرعي.');
      return;
    }

    const trimmedUrl = adminForm.customAudioUrl.trim();
    const surahNum = Number(adminForm.surahNumber) || undefined;

    if (editingItemId) {
      setRuqyahItems(prev =>
        prev.map(item => {
          if (item.id !== editingItemId) return item;
          const updatedCustom = { ...(item.customAudioByReciter || {}) };
          if (trimmedUrl) {
            updatedCustom[adminReciterId] = [trimmedUrl];
          } else {
            delete updatedCustom[adminReciterId];
          }
          return {
            ...item,
            title: adminForm.title.trim(),
            categoryId: adminForm.categoryId,
            arabicText: adminForm.arabicText.trim() || item.arabicText,
            source: adminForm.source.trim(),
            type: adminForm.type,
            surahNumber: adminForm.type === 'quran' ? surahNum : undefined,
            customAudioByReciter: updatedCustom
          };
        })
      );
      setAdminNotice('تم حفظ التعديلات وربط التسجيل الصوتي بالقارئ والقسم المحدد.');
      setEditingItemId(null);
    } else {
      const newItem: RuqyahItem = {
        id: `ruqyah-custom-${Date.now()}`,
        categoryId: adminForm.categoryId,
        title: adminForm.title.trim(),
        arabicText: adminForm.arabicText.trim(),
        source: adminForm.source.trim(),
        type: adminForm.type,
        surahNumber: adminForm.type === 'quran' ? surahNum : undefined,
        isFullSurah: adminForm.type === 'quran' && !trimmedUrl,
        customAudioByReciter: trimmedUrl ? { [adminReciterId]: [trimmedUrl] } : {}
      };
      setRuqyahItems(prev => [...prev, newItem]);
      setAdminNotice('تمت إضافة مقطع الرقية الجديد وربطه بالقارئ والقسم بنجاح.');
    }

    setAdminForm({
      title: '',
      categoryId: adminCategoryFilter,
      arabicText: '',
      source: '',
      type: 'quran',
      surahNumber: '1',
      customAudioUrl: ''
    });
  };

  const handleDeleteAdminItem = (id: string) => {
    setRuqyahItems(prev => prev.filter(i => i.id !== id));
    if (activeItem?.id === id) {
      handleClosePlayer();
    }
    setAdminNotice('تم حذف المقطع من القائمة.');
  };

  const handleRestoreDefaults = () => {
    setRuqyahItems(INITIAL_RUQYAH_ITEMS);
    localStorage.removeItem(STORAGE_KEY_ITEMS);
    setAdminNotice('تمت استعادة البيانات الشرعية والصوتية الافتراضية بنجاح.');
  };

  // Count favorites
  const favoritesCount = useMemo(() => {
    return ruqyahItems.filter(i => favorites[i.id]).length;
  }, [ruqyahItems, favorites]);

  return (
    <div
      dir="rtl"
      className={`min-h-screen rounded-3xl p-3 sm:p-5 pb-40 space-y-5 transition-colors duration-300 ${
        isDark
          ? 'bg-[#111513] text-stone-100'
          : 'bg-[#f5f2ea] text-stone-900'
      }`}
    >
      {/* Top Header & Quick Actions */}
      <div
        className={`rounded-3xl p-5 sm:p-6 border shadow-sm transition-colors ${
          isDark
            ? 'bg-[#161b18] border-white/[0.07]'
            : 'bg-[#fdfcf8] border-[#e2dac9]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                isDark
                  ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300'
                  : 'bg-[#eaf2ed] border-[#cfe0d6] text-[#325c49]'
              }`}
            >
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1
                className={`text-xl sm:text-2xl font-extrabold ${
                  isDark ? 'text-stone-100' : 'text-[#2c241b]'
                }`}
              >
                الرقية الشرعية من القرآن والسنة
              </h1>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isDark ? 'text-stone-300' : 'text-[#6e604f]'
                }`}
              >
                آيات الرقية والشفاء والتحصين والأدعية النبوية المأثورة بأصوات عدد من القراء
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Play All Ruqyah Sequentially Button */}
            <button
              onClick={handlePlayFullRuqyahSequentially}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#3d7259] hover:bg-[#325c49] text-white shadow-sm transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>تشغيل الرقية كاملة بالتتابع</span>
            </button>

            {/* Admin Content Management Button */}
            <button
              onClick={() => {
                setAdminNotice(null);
                setIsAdminOpen(true);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                isDark
                  ? 'bg-stone-800/80 hover:bg-stone-800 text-stone-200 border-stone-700'
                  : 'bg-[#f5efe2] hover:bg-[#ece3d0] text-[#4a3e30] border-[#dfd4bc]'
              }`}
              title="إدارة محتوى الرقية الصوتية"
            >
              <Settings2 className="w-4 h-4 text-[#c59b27]" />
              <span>إدارة المحتوى</span>
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          أولاً: بطاقة «اختر القارئ» في أعلى القسم
         ===================================================================== */}
      <div
        className={`rounded-3xl p-5 sm:p-6 border shadow-sm transition-colors ${
          isDark
            ? 'bg-[#161b18] border-white/[0.07]'
            : 'bg-[#fdfcf8] border-[#e2dac9]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Headphones className="w-5 h-5 text-[#4f8c70]" />
            <h2
              className={`text-base sm:text-lg font-extrabold ${
                isDark ? 'text-stone-100' : 'text-[#2c241b]'
              }`}
            >
              اختر القارئ
            </h2>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-xl border ${
              isDark
                ? 'bg-stone-800/80 border-stone-700 text-amber-300'
                : 'bg-[#f7f0e2] border-[#e4d8be] text-[#7a5818]'
            }`}
          >
            القارئ المختار: {selectedReciter.name}
          </span>
        </div>

        {/* Selectable Reciter Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {RUQYAH_RECITERS.map(reciter => {
            const isSelected = reciter.id === selectedReciter.id;
            return (
              <button
                key={reciter.id}
                onClick={() => handleSelectReciter(reciter)}
                className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-bold border transition-all cursor-pointer text-right ${
                  isSelected
                    ? 'bg-[#3d7259] text-white border-[#325c49] shadow-sm'
                    : isDark
                    ? 'bg-[#1b221e] hover:bg-[#222b26] text-stone-200 border-white/[0.07]'
                    : 'bg-[#f5f0e4] hover:bg-[#ece4d3] text-[#3d3327] border-[#e0d6c1]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg text-[11px] font-mono flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : isDark
                        ? 'bg-stone-800 text-stone-300'
                        : 'bg-[#e8dec8] text-[#5c4d3b]'
                    }`}
                  >
                    {reciter.number}
                  </span>
                  <span className="truncate">{reciter.name}</span>
                </div>
                {isSelected && <Volume2 className="w-4 h-4 shrink-0 text-white" />}
              </button>
            );
          })}
        </div>

        {/* Filter Bar (All / Available Audio for Selected Reciter / Saved Favorites) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 mt-4 pt-4 border-t ${
            isDark ? 'border-white/[0.07]' : 'border-[#e8dfc9]/60'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setViewFilter('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                viewFilter === 'all'
                  ? isDark
                    ? 'bg-amber-600 text-white border-amber-500'
                    : 'bg-[#3d3327] text-white border-[#3d3327]'
                  : isDark
                  ? 'bg-stone-900 text-stone-300 border-stone-700'
                  : 'bg-[#f6f1e5] text-[#5c4d3b] border-[#e2d8c1]'
              }`}
            >
              جميع أقسام ومواد الرقية (٧ أقسام)
            </button>

            <button
              onClick={() => setViewFilter('audio_only')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                viewFilter === 'audio_only'
                  ? 'bg-[#3d7259] text-white border-[#325c49]'
                  : isDark
                  ? 'bg-stone-900 text-stone-300 border-stone-700'
                  : 'bg-[#f6f1e5] text-[#5c4d3b] border-[#e2d8c1]'
              }`}
            >
              الصوتيات المتاحة بصوت {selectedReciter.name}
            </button>

            <button
              onClick={() => setViewFilter('favorites')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                viewFilter === 'favorites'
                  ? 'bg-[#9a7c42] text-white border-[#826632]'
                  : isDark
                  ? 'bg-stone-900 text-stone-300 border-stone-700'
                  : 'bg-[#f6f1e5] text-[#5c4d3b] border-[#e2d8c1]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
              <span>الصوتيات المحفوظة ({favoritesCount})</span>
            </button>
          </div>

          {audioError && (
            <div className="flex items-center gap-2 text-xs text-rose-500 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{audioError}</span>
              {activeItem && (
                <button
                  type="button"
                  onClick={handleRetryCurrentAudio}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3d7259] text-white font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>إعادة المحاولة</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          ثانياً: أقسام الرقية الشرعية السبعة بنظام الفتح والإغلاق الحصري (Single Accordion)
         ===================================================================== */}
      <div className="space-y-3.5">
        {RUQYAH_CATEGORIES.map(category => {
          // Total items in database for this section (keeps badge count consistent)
          const allCategoryItems = ruqyahItems.filter(item => item.categoryId === category.id);

          // Items displayed inside the section:
          // - For Quranic items: only show if an authentic recording is available for the selected reciter (no empty/unavailable players)
          // - For Prophetic Duas (hadith): show full text (unless viewFilter === 'audio_only' and no audio is linked)
          const filteredItems = allCategoryItems.filter(item => {
            const hasAudio = getAuthenticAudioUrlsForReciter(item, selectedReciter).length > 0;
            if (viewFilter === 'favorites') return !!favorites[item.id];
            if (viewFilter === 'audio_only') return hasAudio;
            if (item.type === 'quran') return hasAudio;
            return true;
          });

          const playableInCategory = allCategoryItems.filter(
            item => getAuthenticAudioUrlsForReciter(item, selectedReciter).length > 0
          );

          // Exclusive Single Accordion check: only true for the single openCategoryId
          const isOpen = openCategoryId === category.id;
          const isCategoryPlaying =
            (isPlaying || isLoadingAudio) && activeItem?.categoryId === category.id;

          if (viewFilter === 'favorites' && filteredItems.length === 0) {
            return null;
          }

          return (
            <div
              key={category.id}
              ref={el => {
                sectionRefs.current[category.id] = el;
              }}
              className={`rounded-3xl border overflow-hidden transition-all duration-300 shadow-sm scroll-mt-20 ${
                isDark
                  ? 'bg-[#161b18] border-white/[0.07]'
                  : 'bg-[#fdfcf8] border-[#e2dac9]'
              }`}
            >
              {/* Accordion Header */}
              <div
                onClick={() => toggleCategoryAccordion(category.id)}
                role="button"
                aria-expanded={isOpen}
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleCategoryAccordion(category.id);
                  }
                }}
                className={`w-full p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors duration-200 ${
                  isOpen
                    ? isDark
                      ? 'bg-[#1b221e] border-b border-white/[0.07]'
                      : 'bg-[#f4efe2] border-b border-[#e2dac9]'
                    : isDark
                    ? 'hover:bg-[#191f1c]'
                    : 'hover:bg-[#f8f4ea]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-2xl font-mono text-sm font-extrabold flex items-center justify-center shrink-0 border ${
                      isCategoryPlaying
                        ? 'bg-[#3d7259] text-white border-[#325c49]'
                        : isDark
                        ? 'bg-stone-800 text-amber-300 border-stone-700'
                        : 'bg-[#ebe1cb] text-[#5a4628] border-[#dfd1b2]'
                    }`}
                  >
                    {category.number}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`font-extrabold text-base sm:text-lg ${
                          isDark ? 'text-stone-100' : 'text-[#2c241b]'
                        }`}
                      >
                        {category.title}
                      </h3>

                      {/* Item Count Badge next to each section (consistent count) */}
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-xl border ${
                          isDark
                            ? 'bg-stone-800 text-stone-200 border-stone-700'
                            : 'bg-[#fffdf8] text-[#6e5c44] border-[#ded2b6]'
                        }`}
                      >
                        {allCategoryItems.length} {allCategoryItems.length <= 10 && allCategoryItems.length >= 3 ? 'عناصر' : 'عنصر'}
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-0.5 line-clamp-1 ${
                        isDark ? 'text-stone-300' : 'text-[#736452]'
                      }`}
                    >
                      {category.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {playableInCategory.length > 0 && (
                    <button
                      type="button"
                      onClick={e => handlePlaySectionSequentially(category.id, e)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#3d7259] hover:bg-[#325c49] text-white shadow-sm transition-all cursor-pointer"
                      title={`تشغيل ${category.title} بصوت ${selectedReciter.name}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span className="hidden sm:inline">تشغيل القسم</span>
                    </button>
                  )}

                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-transform duration-200 ${
                      isDark
                        ? 'bg-stone-800/80 border-stone-700 text-stone-200'
                        : 'bg-[#fffdf8] border-[#e2d7be] text-[#5c4d3b]'
                    }`}
                  >
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
              </div>

              {/* Accordion Body (Rendered exclusively when openCategoryId === category.id) */}
              {isOpen && (
                <div className="p-4 sm:p-5 space-y-3.5 animate-fade-in">
                  {filteredItems.length === 0 ? (
                    <div
                      className={`p-6 rounded-2xl text-center text-xs sm:text-sm border ${
                        isDark
                          ? 'bg-stone-900/50 border-stone-800 text-stone-300'
                          : 'bg-[#faf6ee] border-[#e6dec8] text-[#6e604f]'
                      }`}
                    >
                      لا توجد مقاطع صوتية مسجلة لهذه الآيات المحددة بصوت القارئ {selectedReciter.name} حالياً. اختر قارئاً آخر للاستماع للآيات المحددة أو استخدم إدارة المحتوى لإضافة رابط صوتي.
                    </div>
                  ) : (
                    filteredItems.map((item, idx) => {
                      const itemAudioUrls = getAuthenticAudioUrlsForReciter(
                        item,
                        selectedReciter
                      );
                      const hasAuthenticAudio = itemAudioUrls.length > 0;
                      const isThisItemActive = activeItem?.id === item.id;
                      const isThisItemPlaying = isThisItemActive && isPlaying;
                      const isThisItemLoading = isThisItemActive && isLoadingAudio;
                      const isSaved = !!favorites[item.id];

                      return (
                        <div
                          key={item.id}
                          ref={el => {
                            if (idx === 0) {
                              firstItemRefs.current[category.id] = el;
                            }
                          }}
                          className={`rounded-2xl p-4 sm:p-5 border transition-all ${
                            isThisItemActive
                              ? isDark
                                ? 'bg-[#1c2621] border-[#4f8c70]/60 shadow-md'
                                : 'bg-[#f3f8f5] border-[#3d7259]/45 shadow-md'
                              : isDark
                              ? 'bg-[#131815] border-white/[0.06] hover:border-white/[0.12]'
                              : 'bg-[#faf7f0] border-[#e5dcc6] hover:border-[#d5c7a9]'
                          }`}
                        >
                          {/* =========================================================
                              حالة ١: الآيات والسور القرآنية (عرض صوتي مختصر دون نص الآية)
                             ========================================================= */}
                          {item.type === 'quran' ? (
                            <div className="space-y-3">
                              {/* Row 1: Title & Source Reference + Save/Share Actions */}
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-xl text-xs font-mono font-bold flex items-center justify-center shrink-0 border ${
                                      isThisItemActive
                                        ? 'bg-[#3d7259] text-white border-[#325c49]'
                                        : isDark
                                        ? 'bg-stone-800 text-stone-200 border-stone-700'
                                        : 'bg-[#efe7d4] text-[#5c4d3b] border-[#dfd3b8]'
                                    }`}
                                  >
                                    {idx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <h4
                                      className={`font-extrabold text-sm sm:text-base ${
                                        isDark ? 'text-stone-100' : 'text-[#2c241b]'
                                      }`}
                                    >
                                      {item.title}
                                    </h4>
                                    <p
                                      className={`text-xs mt-0.5 ${
                                        isDark ? 'text-amber-300/90' : 'text-[#7a5818]'
                                      }`}
                                    >
                                      {item.source}
                                    </p>
                                  </div>
                                </div>

                                {/* Save (Gold) & Share Buttons */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(item.id)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                      isSaved
                                        ? 'bg-[#c59b27] text-white border-[#ad861d] shadow-sm'
                                        : isDark
                                        ? 'bg-[#c59b27]/20 hover:bg-[#c59b27]/30 text-[#e8c35a] border-[#c59b27]/40'
                                        : 'bg-[#fbf3dc] hover:bg-[#f5e7c1] text-[#947012] border-[#dfc57b]'
                                    }`}
                                    title="حفظ في الرقية المفضلة"
                                  >
                                    <Bookmark
                                      className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                                    />
                                    <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleShareItem(item)}
                                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                      isDark
                                        ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700'
                                        : 'bg-[#fffdf8] hover:bg-[#f2ead9] text-[#5c4d3b] border-[#e2d8c1]'
                                    }`}
                                    title="مشاركة"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Row 2: Dedicated Inline Audio Player Directly Underneath the Title */}
                              {hasAuthenticAudio && (
                                <div
                                  className={`p-3 sm:p-3.5 rounded-2xl border flex flex-col gap-2.5 ${
                                    isDark
                                      ? 'bg-[#111513] border-white/[0.06]'
                                      : 'bg-[#fdfcf8] border-[#e2dac9]'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                                    {/* Play / Pause Button (Calm Raihan Emerald) + Reciter Label */}
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleItemPlay(item, filteredItems)}
                                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-sm shrink-0 ${
                                          isThisItemPlaying || isThisItemLoading
                                            ? 'bg-[#2c5240] text-white ring-2 ring-[#4f8c70]/40'
                                            : 'bg-[#3d7259] hover:bg-[#325c49] text-white'
                                        }`}
                                      >
                                        {isThisItemLoading ? (
                                          <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            <span>جاري التحميل...</span>
                                          </>
                                        ) : isThisItemPlaying ? (
                                          <>
                                            <Pause className="w-3.5 h-3.5 fill-current" />
                                            <span>إيقاف مؤقت</span>
                                          </>
                                        ) : (
                                          <>
                                            <Play className="w-3.5 h-3.5 fill-current" />
                                            <span>تشغيل التلاوة</span>
                                          </>
                                        )}
                                      </button>

                                      <div className="min-w-0">
                                        <span
                                          className={`text-xs font-bold block truncate ${
                                            isDark ? 'text-stone-200' : 'text-[#3d3327]'
                                          }`}
                                        >
                                          بصوت القارئ: {selectedReciter.name}
                                        </span>
                                        {isThisItemActive && activeSubTrackUrls.length > 1 && (
                                          <span className="text-[11px] font-mono text-[#4f8c70] font-bold">
                                            المقطع {activeSubTrackIndex + 1} من {activeSubTrackUrls.length}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Inline Seek -10s / +10s Controls when this item is active */}
                                    {isThisItemActive && (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleSeekRelative(-10)}
                                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                            isDark
                                              ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                                              : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                                          }`}
                                          title="تأخير ١٠ ثوانٍ"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          <span>-10ث</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleSeekRelative(10)}
                                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                            isDark
                                              ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                                              : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                                          }`}
                                          title="تقديم ١٠ ثوانٍ"
                                        >
                                          <RotateCw className="w-3 h-3" />
                                          <span>+10ث</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Inline Progress Bar when active */}
                                  {isThisItemActive && (
                                    <div className="flex items-center gap-2.5 pt-1" dir="ltr">
                                      <span className="text-[11px] font-mono opacity-75 w-10 text-right">
                                        {formatTime(currentTime)}
                                      </span>
                                      <input
                                        type="range"
                                        min={0}
                                        max={duration > 0 ? duration : 100}
                                        step={0.5}
                                        value={currentTime}
                                        onChange={e => handleSeekAbsolute(Number(e.target.value))}
                                        className={`flex-1 h-1.5 rounded-lg appearance-none cursor-pointer accent-[#3d7259] ${
                                          isDark ? 'bg-stone-700' : 'bg-[#e5dcc8]'
                                        }`}
                                      />
                                      <span className="text-[11px] font-mono opacity-75 w-10">
                                        {formatTime(duration)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* =========================================================
                               حالة ٢: الأدعية النبوية والأذكار (تبقى مكتوبة بنصها الكامل مع التشكيل)
                               ========================================================= */
                            <div>
                              {/* Top Row: Item Title + Save/Copy/Share */}
                              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={`w-7 h-7 rounded-xl text-xs font-mono font-bold flex items-center justify-center border ${
                                      isThisItemActive
                                        ? 'bg-[#3d7259] text-white border-[#325c49]'
                                        : isDark
                                        ? 'bg-stone-800 text-stone-200 border-stone-700'
                                        : 'bg-[#efe7d4] text-[#5c4d3b] border-[#dfd3b8]'
                                    }`}
                                  >
                                    {idx + 1}
                                  </span>
                                  <h4
                                    className={`font-extrabold text-sm sm:text-base ${
                                      isDark ? 'text-stone-100' : 'text-[#2c241b]'
                                    }`}
                                  >
                                    {item.title}
                                  </h4>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                  {/* Golden Save / Favorite Button */}
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(item.id)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                      isSaved
                                        ? 'bg-[#c59b27] text-white border-[#ad861d] shadow-sm'
                                        : isDark
                                        ? 'bg-[#c59b27]/20 hover:bg-[#c59b27]/30 text-[#e8c35a] border-[#c59b27]/40'
                                        : 'bg-[#fbf3dc] hover:bg-[#f5e7c1] text-[#947012] border-[#dfc57b]'
                                    }`}
                                    title="حفظ في الرقية المفضلة"
                                  >
                                    <Bookmark
                                      className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                                    />
                                    <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                                  </button>

                                  {/* Copy Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleCopyItem(item)}
                                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                      isDark
                                        ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700'
                                        : 'bg-[#fffdf8] hover:bg-[#f2ead9] text-[#5c4d3b] border-[#e2d8c1]'
                                    }`}
                                    title="نسخ النص مع المصدر"
                                  >
                                    {copiedId === item.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>

                                  {/* Share Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleShareItem(item)}
                                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                      isDark
                                        ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700'
                                        : 'bg-[#fffdf8] hover:bg-[#f2ead9] text-[#5c4d3b] border-[#e2d8c1]'
                                    }`}
                                    title="مشاركة"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Full Unabbreviated Voweled Prophetic Hadith Text */}
                              <div
                                data-quran-preserve="true"
                                dir="rtl"
                                className={`p-4 sm:p-5 rounded-2xl border mb-3 leading-[2.3] text-lg sm:text-xl font-serif text-right select-text ${
                                  isDark
                                    ? 'bg-[#111513] border-white/[0.06] text-[#f5f0e6]'
                                    : 'bg-[#fdfcf8] border-[#ece3cf] text-[#221c15]'
                                }`}
                              >
                                {item.arabicText}
                              </div>

                              {/* Source Directly Below the Text */}
                              <div
                                className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${
                                  isDark
                                    ? 'bg-[#161b18] border-white/[0.06] text-amber-300'
                                    : 'bg-[#f3ecdc] border-[#e2d6bc] text-[#5c4a32]'
                                }`}
                              >
                                <div className="font-bold">
                                  <span>المصدر: </span>
                                  <span className="font-medium">{item.source}</span>
                                </div>
                              </div>

                              {/* Audio Player Underneath Prophetic Dua IF Available */}
                              {hasAuthenticAudio && (
                                <div
                                  className={`mt-3 p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                                    isDark
                                      ? 'bg-[#111513] border-white/[0.06]'
                                      : 'bg-[#fdfcf8] border-[#e2dac9]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleToggleItemPlay(item, filteredItems)}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-sm ${
                                      isThisItemPlaying || isThisItemLoading
                                        ? 'bg-[#2c5240] text-white'
                                        : 'bg-[#3d7259] hover:bg-[#325c49] text-white'
                                    }`}
                                  >
                                    {isThisItemLoading ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>جاري التحميل...</span>
                                      </>
                                    ) : isThisItemPlaying ? (
                                      <>
                                        <Pause className="w-3.5 h-3.5 fill-current" />
                                        <span>إيقاف مؤقت</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                        <span>تشغيل بصوت {selectedReciter.name}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* =====================================================================
          ثالثاً: المشغل الصوتي الثابت أسفل الشاشة (Sticky Bottom Audio Player)
         ===================================================================== */}
      {activeItem && (
        <div
          dir="rtl"
          className="fixed bottom-[calc(4rem+var(--tj-safe-bottom))] left-0 right-0 z-40 pl-[max(0.75rem,var(--tj-safe-left))] pr-[max(0.75rem,var(--tj-safe-right))] sm:px-4 transition-all"
        >
          <div
            className={`max-w-4xl mx-auto rounded-3xl p-4 sm:p-5 border shadow-2xl backdrop-blur-md ${
              isDark
                ? 'bg-[#161c19]/95 border-white/[0.08] text-stone-100'
                : 'bg-[#fdfcf8]/95 border-[#d8cbb0] text-[#2c241b]'
            }`}
          >
            {/* Error Banner inside Player with Retry */}
            {audioError && (
              <div className="mb-3 p-2.5 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-500 font-bold">
                <div className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{audioError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryCurrentAudio}
                  className="flex items-center gap-1 px-3 py-1 rounded-xl bg-[#3d7259] text-white font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            )}

            {/* Top Row: Track Title, Reciter Name, Repeat & Close */}
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#3d7259] text-white flex items-center justify-center shrink-0 shadow-sm">
                  {isLoadingAudio ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ListMusic className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm sm:text-base truncate">
                    {activeItem.title}
                  </h4>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-amber-300' : 'text-[#8c6218]'
                    }`}
                  >
                    {isLoadingAudio
                      ? `جاري تجهيز التسجيل بصوت ${selectedReciter.name}...`
                      : `القارئ: ${selectedReciter.name}${
                          activeSubTrackUrls.length > 1
                            ? ` • المقطع (${activeSubTrackIndex + 1}/${activeSubTrackUrls.length})`
                            : ''
                        }`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Repeat Toggle Button */}
                <button
                  type="button"
                  onClick={() => setIsRepeatEnabled(prev => !prev)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isRepeatEnabled
                      ? 'bg-[#c59b27] text-white border-[#ad861d]'
                      : isDark
                      ? 'bg-stone-800 text-stone-300 border-stone-700'
                      : 'bg-[#f4eee0] text-[#5c4d3b] border-[#e0d4bc]'
                  }`}
                  title="تكرار المقطع الحالي"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">تكرار</span>
                </button>

                {/* Save Current Audio Button */}
                <button
                  type="button"
                  onClick={() => toggleFavorite(activeItem.id)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    favorites[activeItem.id]
                      ? 'bg-[#c59b27] text-white border-[#ad861d]'
                      : isDark
                      ? 'bg-stone-800 text-[#e0b846] border-stone-700'
                      : 'bg-[#fbf3dc] text-[#947012] border-[#dfc57b]'
                  }`}
                  title="حفظ في المفضلة"
                >
                  <Bookmark
                    className={`w-4 h-4 ${favorites[activeItem.id] ? 'fill-current' : ''}`}
                  />
                </button>

                {/* Close Player */}
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-stone-800 hover:bg-stone-700 text-stone-300 border-stone-700'
                      : 'bg-[#f4eee0] hover:bg-[#e8dec8] text-[#5c4d3b] border-[#e0d4bc]'
                  }`}
                  title="إغلاق المشغل"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Progress Slider Row */}
            <div className="flex items-center gap-3 mb-3" dir="ltr">
              <span className="text-[11px] font-mono opacity-75 w-11 text-right">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.5}
                value={currentTime}
                onChange={e => handleSeekAbsolute(Number(e.target.value))}
                className={`flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-[#3d7259] ${
                  isDark ? 'bg-stone-700' : 'bg-[#e5dcc8]'
                }`}
              />
              <span className="text-[11px] font-mono opacity-75 w-11">
                {formatTime(duration)}
              </span>
            </div>

            {/* Playback Transport Controls Row (Play/Pause, Seek ±10s, Next/Prev) */}
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              {/* Previous Track in Queue */}
              <button
                type="button"
                onClick={() => handleSkipQueueItem('prev')}
                disabled={
                  activeQueue.findIndex(i => i.id === activeItem.id) <= 0
                }
                className={`p-2.5 rounded-xl border transition-all cursor-pointer disabled:opacity-40 ${
                  isDark
                    ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                    : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                }`}
                title="المقطع السابق"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              {/* Rewind 10s */}
              <button
                type="button"
                onClick={() => handleSeekRelative(-10)}
                className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isDark
                    ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                    : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                }`}
                title="تأخير ١٠ ثوانٍ"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>-10ث</span>
              </button>

              {/* Main Play / Pause Button (Calm Raihan Emerald) */}
              <button
                type="button"
                onClick={() => handleToggleItemPlay(activeItem, activeQueue)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold bg-[#3d7259] hover:bg-[#325c49] text-white shadow-md transition-all cursor-pointer"
              >
                {isLoadingAudio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التحميل</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>تشغيل</span>
                  </>
                )}
              </button>

              {/* Fast-Forward 10s */}
              <button
                type="button"
                onClick={() => handleSeekRelative(10)}
                className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isDark
                    ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                    : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                }`}
                title="تقديم ١٠ ثوانٍ"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>+10ث</span>
              </button>

              {/* Next Track in Queue */}
              <button
                type="button"
                onClick={() => handleSkipQueueItem('next')}
                disabled={
                  activeQueue.findIndex(i => i.id === activeItem.id) === -1 ||
                  activeQueue.findIndex(i => i.id === activeItem.id) >=
                    activeQueue.length - 1
                }
                className={`p-2.5 rounded-xl border transition-all cursor-pointer disabled:opacity-40 ${
                  isDark
                    ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                    : 'bg-[#f4eee0] hover:bg-[#e8dec8] border-[#e0d4bc] text-[#3d3327]'
                }`}
                title="المقطع التالي"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          رابعاً: نافذة إدارة محتوى الرقية الصوتية (Admin Content Management Modal)
         ===================================================================== */}
      {isAdminOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            className={`w-full max-w-3xl rounded-3xl border p-5 sm:p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl ${
              isDark
                ? 'bg-[#161b18] border-white/[0.08] text-stone-100'
                : 'bg-[#fdfcf8] border-[#dfd3b8] text-[#2c241b]'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${
                isDark ? 'border-white/[0.07]' : 'border-[#e6dec8]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-[#c59b27]" />
                <h3 className="font-extrabold text-base sm:text-lg">
                  إدارة محتوى الرقية الشرعية والصوتيات
                </h3>
              </div>
              <button
                onClick={() => setIsAdminOpen(false)}
                className="p-2 rounded-xl hover:bg-black/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {adminNotice && (
              <div className="p-3.5 rounded-2xl bg-[#f7f0de] border border-[#dfc57b] text-[#7a5818] text-xs font-bold">
                {adminNotice}
              </div>
            )}

            {/* Add / Edit Form */}
            <form onSubmit={handleSaveAdminItem} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    القسم المناسب من أقسام الرقية:
                  </label>
                  <select
                    value={adminForm.categoryId}
                    onChange={e =>
                      setAdminForm(prev => ({
                        ...prev,
                        categoryId: e.target.value as RuqyahCategoryId
                      }))
                    }
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  >
                    {RUQYAH_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.number}. {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    ربط التسجيل الصوتي بالقارئ:
                  </label>
                  <select
                    value={adminReciterId}
                    onChange={e => setAdminReciterId(e.target.value)}
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  >
                    {RUQYAH_RECITERS.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.number}. {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">
                    عنوان المقطع أو السورة أو الدعاء:
                  </label>
                  <input
                    type="text"
                    value={adminForm.title}
                    onChange={e =>
                      setAdminForm(prev => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="مثال: آية الكرسي / سورة التوبة – الآية 40..."
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">نوع المادة:</label>
                  <select
                    value={adminForm.type}
                    onChange={e =>
                      setAdminForm(prev => ({
                        ...prev,
                        type: e.target.value as 'quran' | 'hadith'
                      }))
                    }
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  >
                    <option value="quran">آيات قرآنية (عرض صوتي مختصر)</option>
                    <option value="hadith">دعاء نبوي مأثور (عرض النص الكامل)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  النص الشرعي في قاعدة البيانات (يظهر في الواجهة للأدعية النبوية فقط):
                </label>
                <textarea
                  rows={3}
                  value={adminForm.arabicText}
                  onChange={e =>
                    setAdminForm(prev => ({ ...prev, arabicText: e.target.value }))
                  }
                  placeholder="أدخل الحديث النبوي الشريف أو الآية لحفظها في قاعدة البيانات..."
                  className={`w-full rounded-xl p-3 text-sm border font-serif ${
                    isDark
                      ? 'bg-stone-900 border-stone-700 text-stone-100'
                      : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    المصدر الشرعي (اسم السورة ورقم الآية أو مصدر الحديث):
                  </label>
                  <input
                    type="text"
                    value={adminForm.source}
                    onChange={e =>
                      setAdminForm(prev => ({ ...prev, source: e.target.value }))
                    }
                    placeholder="مثال: سورة التوبة: الآية 40 / صحيح مسلم (2186)"
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    رابط ملف صوتي مخصص للقارئ المختار (اختياري MP3):
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={adminForm.customAudioUrl}
                    onChange={e =>
                      setAdminForm(prev => ({
                        ...prev,
                        customAudioUrl: e.target.value
                      }))
                    }
                    placeholder="https://example.com/audio.mp3"
                    className={`w-full rounded-xl p-2.5 text-xs border ${
                      isDark
                        ? 'bg-stone-900 border-stone-700 text-stone-100'
                        : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#3d7259] hover:bg-[#325c49] text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingItemId ? 'حفظ التعديلات' : 'إضافة مقطع جديد'}</span>
                  </button>

                  {editingItemId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setAdminForm({
                          title: '',
                          categoryId: adminCategoryFilter,
                          arabicText: '',
                          source: '',
                          type: 'quran',
                          surahNumber: '1',
                          customAudioUrl: ''
                        });
                      }}
                      className="px-3 py-2 rounded-xl text-xs border"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className={`text-xs underline cursor-pointer ${
                    isDark ? 'text-amber-300' : 'text-[#8c6218]'
                  }`}
                >
                  استعادة البيانات الافتراضية
                </button>
              </div>
            </form>

            {/* Existing Items List for Management */}
            <div
              className={`border-t pt-4 space-y-3 ${
                isDark ? 'border-white/[0.07]' : 'border-[#e6dec8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold">
                  تصفية المقاطع حسب القسم للتعديل أو الحذف:
                </span>
                <select
                  value={adminCategoryFilter}
                  onChange={e =>
                    setAdminCategoryFilter(e.target.value as RuqyahCategoryId)
                  }
                  className={`rounded-xl px-3 py-1.5 text-xs border ${
                    isDark
                      ? 'bg-stone-900 border-stone-700 text-stone-100'
                      : 'bg-[#faf6ee] border-[#dfd3b8] text-[#2c241b]'
                  }`}
                >
                  {RUQYAH_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.number}. {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {ruqyahItems
                  .filter(i => i.categoryId === adminCategoryFilter)
                  .map(item => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                        isDark
                          ? 'bg-stone-900/70 border-stone-800'
                          : 'bg-[#faf6ee] border-[#e6dec8]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{item.title}</div>
                        <div className="text-[11px] opacity-75 truncate">
                          {item.source}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditItem(item)}
                          className={`p-2 rounded-xl bg-[#c59b27]/20 hover:bg-[#c59b27]/30 ${
                            isDark ? 'text-amber-300' : 'text-[#947012]'
                          }`}
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdminItem(item.id)}
                          className="p-2 rounded-xl bg-rose-500/12 text-rose-500 hover:bg-rose-500/20"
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
    </div>
  );
};
