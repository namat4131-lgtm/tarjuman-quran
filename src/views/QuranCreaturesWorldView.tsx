import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Square,
  Volume2,
  X,
  Search,
  Settings2,
  BookOpen
} from 'lucide-react';
import {
  QURAN_CREATURE_CATEGORIES,
  QURAN_CREATURE_RECITERS,
  QuranCreatureCategoryId,
  QuranCreatureItem,
  buildCreatureRecitationUrls
} from '../data/quranCreaturesWorldData';
import {
  Creature3DIllustration,
  CategoryFacelessIcon,
  InteractiveHumanBodyMap
} from '../components/QuranCreatureIllustrations';

interface QuranCreaturesWorldViewProps {
  isLight: boolean;
  items: QuranCreatureItem[];
  onBack: () => void;
  onOpenAdmin?: () => void;
}

export const QuranCreaturesWorldView: React.FC<QuranCreaturesWorldViewProps> = ({
  isLight,
  items,
  onBack,
  onOpenAdmin
}) => {
  const [selectedCategory, setSelectedCategory] = useState<QuranCreatureCategoryId>('animals');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [animatingCardId, setAnimatingCardId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<QuranCreatureItem | null>(null);
  const [modalMotionTick, setModalMotionTick] = useState<number>(0);

  // Real Quranic recitation audio state (never auto-plays on section load)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const fallbackIndexRef = useRef<number>(0);
  const fallbackUrlsRef = useRef<string[]>([]);

  const [selectedReciterId, setSelectedReciterId] = useState<string>('minshawy');
  const [isReciting, setIsReciting] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isSpeakingName, setIsSpeakingName] = useState<boolean>(false);

  const stopAllAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onplaying = null;
      audioRef.current.onwaiting = null;
    }
    setIsReciting(false);
    setIsLoadingAudio(false);
    setAudioProgress(0);
    setAudioError(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingName(false);
  }, []);

  // Stop all audio cleanly on unmount
  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Play real Quranic recitation (EveryAyah authenticated reciters, NEVER TTS)
  const playRealQuranRecitation = useCallback(
    (item: QuranCreatureItem, reciterIdOverride?: string) => {
      const reciterToUse = reciterIdOverride || selectedReciterId;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeakingName(false);
      setAudioError(null);

      const urls = buildCreatureRecitationUrls(
        item.surahNumber,
        item.ayahNumber,
        reciterToUse,
        item.customAudioUrl
      );
      fallbackUrlsRef.current = urls;
      fallbackIndexRef.current = 0;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.pause();
      audio.currentTime = 0;

      const tryLoadIndex = (idx: number) => {
        if (idx >= fallbackUrlsRef.current.length) {
          setIsLoadingAudio(false);
          setIsReciting(false);
          setAudioError('تعذّر تحميل التلاوة الصوتية حالياً. يرجى التأكد من الاتصال بالإنترنت وإعادة المحاولة.');
          return;
        }
        fallbackIndexRef.current = idx;
        setIsLoadingAudio(true);
        audio.src = fallbackUrlsRef.current[idx];
        audio.load();

        audio.onplaying = () => {
          setIsLoadingAudio(false);
          setIsReciting(true);
          setAudioError(null);
        };
        audio.onwaiting = () => {
          setIsLoadingAudio(true);
        };
        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            setAudioProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
          }
        };
        audio.onended = () => {
          setIsReciting(false);
          setAudioProgress(100);
        };
        audio.onerror = () => {
          tryLoadIndex(idx + 1);
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setIsLoadingAudio(false);
            setIsReciting(false);
          });
        }
      };

      tryLoadIndex(0);
    },
    [selectedReciterId]
  );

  const togglePlayPauseRecitation = () => {
    if (!activeItem) return;
    const audio = audioRef.current;
    if (isReciting && audio) {
      audio.pause();
      setIsReciting(false);
      return;
    }
    if (audio && audio.src && audio.currentTime > 0 && audio.currentTime < (audio.duration || 999)) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeakingName(false);
      audio.play().then(() => setIsReciting(true)).catch(() => {
        playRealQuranRecitation(activeItem);
      });
    } else {
      playRealQuranRecitation(activeItem);
    }
  };

  const replayRecitation = () => {
    if (!activeItem) return;
    setAudioProgress(0);
    playRealQuranRecitation(activeItem);
  };

  // Optional separate educational name pronunciation ONLY (completely isolated from Quran recitation)
  const speakCreatureNameOnly = (creatureName: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsReciting(false);
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(creatureName);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.88;
    utterance.pitch = 1.05;
    utterance.onstart = () => setIsSpeakingName(true);
    utterance.onend = () => setIsSpeakingName(false);
    utterance.onerror = () => setIsSpeakingName(false);
    window.speechSynthesis.speak(utterance);
  };

  const currentCategoryMeta = useMemo(
    () =>
      QURAN_CREATURE_CATEGORIES.find((c) => c.id === selectedCategory) ||
      QURAN_CREATURE_CATEGORIES[0],
    [selectedCategory]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<QuranCreatureCategoryId, number> = {
      animals: 0,
      insects: 0,
      plants: 0,
      'human-body': 0,
      birds: 0,
      'other-creations': 0
    };
    for (const item of items) {
      counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
    }
    return counts;
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim();
    if (q.length > 0) {
      return items.filter(
        (item) =>
          item.name.includes(q) ||
          item.surahName.includes(q) ||
          item.quranTerm.includes(q)
      );
    }
    return items.filter((item) => item.categoryId === selectedCategory);
  }, [items, selectedCategory, searchQuery]);

  const handleTapCreature = (item: QuranCreatureItem) => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    setAnimatingCardId(item.id);
    openTimerRef.current = window.setTimeout(() => {
      setAnimatingCardId(null);
      setActiveItem(item);
      setModalMotionTick((t) => t + 1);
      setAudioProgress(0);
      playRealQuranRecitation(item);
    }, 280);
  };

  const handleCloseModal = useCallback(() => {
    stopAllAudio();
    setActiveItem(null);
  }, [stopAllAudio]);

  const handleStepItem = (direction: -1 | 1) => {
    if (!activeItem || visibleItems.length === 0) return;
    const idx = visibleItems.findIndex((x) => x.id === activeItem.id);
    if (idx === -1) return;
    const nextIdx = (idx + direction + visibleItems.length) % visibleItems.length;
    const nextItem = visibleItems[nextIdx];
    stopAllAudio();
    setActiveItem(nextItem);
    setModalMotionTick((t) => t + 1);
    playRealQuranRecitation(nextItem);
  };

  // Close modal on Escape key
  useEffect(() => {
    if (!activeItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeItem, handleCloseModal]);

  const activeCategoryMeta = activeItem
    ? QURAN_CREATURE_CATEGORIES.find((c) => c.id === activeItem.categoryId) ||
      currentCategoryMeta
    : currentCategoryMeta;

  return (
    <div
      dir="rtl"
      className={`min-h-screen -mx-4 px-4 pt-2 pb-28 transition-colors duration-300 ${
        isLight ? 'bg-[#F5F2EA] text-[#211F1B]' : 'bg-[#141311] text-[#F0EEE9]'
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Clean Header Bar */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                onBack();
              }}
              aria-label="العودة إلى قسم الأطفال"
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                isLight
                  ? 'bg-[#FDFCF8] border-[#DFD7C8] text-[#211F1B] hover:bg-[#EFEAE0]'
                  : 'bg-[#1E1C19] border-white/10 text-[#F0EEE9] hover:bg-[#282521]'
              }`}
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1
                className={`text-xl sm:text-2xl font-extrabold tracking-tight truncate ${
                  isLight ? 'text-[#1E3B32]' : 'text-[#EBF5F0]'
                }`}
              >
                عالم المخلوقات في القرآن
              </h1>
              <p
                className={`text-xs sm:text-sm truncate ${
                  isLight ? 'text-[#5C564C]' : 'text-[#A8A49B]'
                }`}
              >
                6 أبواب تعليمية · {items.length} مخلوقاً موثقاً بالآية والتلاوة
              </p>
            </div>
          </div>

          {onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                onOpenAdmin();
              }}
              className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer ${
                isLight
                  ? 'bg-[#FDFCF8] border-[#DFD7C8] text-[#3D7259] hover:bg-[#EDF6F2]'
                  : 'bg-[#1E1C19] border-white/10 text-[#8BC4A3] hover:bg-[#1E2E27]'
              }`}
            >
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">إدارة المحتوى</span>
            </button>
          )}
        </header>

        {/* Calm Intro Banner & Search */}
        <section
          className={`rounded-3xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            isLight
              ? 'bg-[#FDFCF8] border-[#E3DBC9]'
              : 'bg-[#1C1A17] border-white/[0.08]'
          }`}
        >
          <div className="space-y-1">
            <h2
              className={`text-base sm:text-lg font-extrabold ${
                isLight ? 'text-[#211F1B]' : 'text-[#F4EFE6]'
              }`}
            >
              اضغط على أي صورة لتشاهد حركتها وتسمع الآية القرآنية
            </h2>
            <p className={`text-xs sm:text-sm ${isLight ? 'text-[#5C564C]' : 'text-[#A8A49B]'}`}>
              رسومات تعليمية ثلاثية الأبعاد هادئة بدون ملامح، مع تلاوة قرآنية حقيقية وشرح مبسّط للأطفال
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                isLight ? 'text-[#857B6C]' : 'text-[#8E897E]'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مخلوق أو سورة..."
              className={`w-full rounded-2xl border pr-10 pl-9 py-2.5 text-sm outline-none transition ${
                isLight
                  ? 'bg-[#F8F5ED] border-[#DFD7C8] text-[#211F1B] placeholder:text-[#857B6C] focus:border-[#3D7259]'
                  : 'bg-[#141311] border-white/10 text-[#F0EEE9] placeholder:text-[#7D7970] focus:border-[#639E82]'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* 6 Main Category Tabs (Bespoke Faceless 3D Icons — Zero Face Emojis) */}
        <nav aria-label="أبواب عالم المخلوقات في القرآن">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {QURAN_CREATURE_CATEGORIES.map((cat) => {
              const isSelected = !searchQuery.trim() && selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory(cat.id);
                  }}
                  data-testid={`creatures-cat-${cat.id}`}
                  className={`rounded-2xl border p-3 flex items-center gap-2.5 text-right transition cursor-pointer min-h-[64px] ${
                    isSelected
                      ? isLight
                        ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white shadow-sm'
                        : 'bg-[#2E6F5E] border-[#4E9A84] text-white shadow-md'
                      : isLight
                      ? 'bg-[#FDFCF8] border-[#E3DBC9] text-[#2B2722] hover:bg-[#F3EFE7]'
                      : 'bg-[#1C1A17] border-white/[0.08] text-[#E6E2DA] hover:bg-[#24211D]'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 p-1"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(255,255,255,0.18)'
                        : isLight
                        ? cat.softBgLight
                        : cat.softBgDark
                    }}
                  >
                    <CategoryFacelessIcon categoryId={cat.id} className="w-8 h-8" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-[13px] font-extrabold leading-tight truncate">
                      {cat.shortTitle}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 tabular-nums ${
                        isSelected
                          ? 'text-white/85'
                          : isLight
                          ? 'text-[#756C5E]'
                          : 'text-[#9B968C]'
                      }`}
                    >
                      {categoryCounts[cat.id]} عناصر
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Section Heading */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <div>
            <h2
              className={`text-lg sm:text-xl font-extrabold ${
                isLight ? 'text-[#211F1B]' : 'text-[#F5F1E8]'
              }`}
            >
              {searchQuery.trim()
                ? `نتائج البحث عن «${searchQuery.trim()}»`
                : currentCategoryMeta.title}
            </h2>
            <p className={`text-xs sm:text-sm mt-0.5 ${isLight ? 'text-[#665E52]' : 'text-[#A09B91]'}`}>
              {searchQuery.trim()
                ? `${visibleItems.length} نتيجة موثقة`
                : currentCategoryMeta.subtitle}
            </p>
          </div>
        </div>

        {/* Interactive Faceless Human Body Diagram (Shown when Human Body section is active) */}
        {!searchQuery.trim() && selectedCategory === 'human-body' && (
          <InteractiveHumanBodyMap
            items={visibleItems}
            activeItemId={activeItem?.id}
            onSelectOrgan={handleTapCreature}
            isLight={isLight}
          />
        )}

        {/* Large Clean 3D Interactive Creature Cards Grid */}
        {visibleItems.length === 0 ? (
          <div
            className={`rounded-3xl border p-10 text-center space-y-2 ${
              isLight ? 'bg-[#FDFCF8] border-[#E3DBC9]' : 'bg-[#1C1A17] border-white/10'
            }`}
          >
            <p className="text-base font-bold">لم يتم العثور على مخلوق بهذا الاسم</p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-xl bg-[#2E6F5E] text-white text-xs font-bold cursor-pointer"
            >
              عرض جميع المخلوقات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {visibleItems.map((item) => {
              const catMeta =
                QURAN_CREATURE_CATEGORIES.find((c) => c.id === item.categoryId) ||
                currentCategoryMeta;
              const isCardAnimating = animatingCardId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTapCreature(item)}
                  data-testid={`creature-card-${item.id}`}
                  className={`group rounded-[26px] border p-3.5 sm:p-4 text-center transition-transform duration-200 active:scale-[0.97] hover:-translate-y-0.5 cursor-pointer flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E6F5E] ${
                    isLight
                      ? 'bg-[#FDFCF8] border-[#E4DDD0] hover:border-[#BFA982] shadow-[0_6px_22px_rgba(33,31,27,0.05)]'
                      : 'bg-[#1D1B18] border-white/[0.08] hover:border-[#639E82]/50 shadow-[0_8px_24px_rgba(0,0,0,0.3)]'
                  }`}
                >
                  {/* Soft 3D Stage Container */}
                  <div
                    className="w-full aspect-square rounded-[20px] flex items-center justify-center p-3 sm:p-4 transition-colors"
                    style={{
                      backgroundColor: isLight ? catMeta.stageTintLight : catMeta.stageTintDark
                    }}
                  >
                    <Creature3DIllustration
                      artKey={item.artKey}
                      motionKind={item.motionKind}
                      isAnimating={isCardAnimating}
                      className="w-full h-full max-w-[148px] max-h-[148px] transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>

                  {/* Large Clear Arabic Creature Name Only (Zero Clutter) */}
                  <h3
                    className={`mt-3 text-lg sm:text-xl font-extrabold leading-snug ${
                      isLight ? 'text-[#211F1B]' : 'text-[#F6F2EA]'
                    }`}
                  >
                    {item.name}
                  </h3>

                  {/* Quiet Inline Quran Reference */}
                  <p
                    className={`mt-0.5 text-xs font-medium tabular-nums ${
                      isLight ? 'text-[#6D6559]' : 'text-[#A09B91]'
                    }`}
                  >
                    سورة {item.surahName} · {item.ayahNumber}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* EDUCATIONAL CREATURE DETAIL MODAL — Opens on Creature Tap             */}
      {/* ===================================================================== */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="creature-modal-title"
          onClick={handleCloseModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-xl max-h-[92vh] overflow-y-auto custom-scrollbar rounded-t-[30px] sm:rounded-[30px] border p-5 sm:p-6 space-y-5 shadow-2xl ${
              isLight
                ? 'bg-[#FDFCF8] border-[#E2D8C7] text-[#211F1B]'
                : 'bg-[#1B1916] border-white/10 text-[#F2EEE6]'
            }`}
          >
            {/* Modal Top Row: Category Label + Close Button */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-bold ${
                  isLight ? 'text-[#5C564C]' : 'text-[#A8A49B]'
                }`}
              >
                {activeCategoryMeta.title} · سورة {activeItem.surahName} ({activeItem.ayahNumber})
              </span>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="إغلاق البطاقة"
                className={`w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer ${
                  isLight
                    ? 'bg-[#F5F2EA] border-[#DFD7C8] text-[#211F1B] hover:bg-[#EAE3D5]'
                    : 'bg-[#26231F] border-white/10 text-[#F2EEE6] hover:bg-[#332F29]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive 3D Animated Creature Showcase Stage */}
            <div
              className="rounded-3xl p-5 sm:p-6 flex flex-col items-center text-center relative"
              style={{
                backgroundColor: isLight
                  ? activeCategoryMeta.stageTintLight
                  : activeCategoryMeta.stageTintDark
              }}
            >
              <button
                type="button"
                onClick={() => setModalMotionTick((t) => t + 1)}
                title="اضغط لإعادة الحركة"
                className="w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2E6F5E] rounded-full"
              >
                <div key={`${activeItem.id}-${modalMotionTick}`} className="w-full h-full">
                  <Creature3DIllustration
                    artKey={activeItem.artKey}
                    motionKind={activeItem.motionKind}
                    isAnimating={true}
                    className="w-full h-full"
                  />
                </div>
              </button>

              {/* Big Clear Arabic Name + Separate Name Pronunciation Button */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                <h2
                  id="creature-modal-title"
                  className={`text-3xl sm:text-4xl font-extrabold ${
                    isLight ? 'text-[#1F1C18]' : 'text-[#FAF6EE]'
                  }`}
                >
                  {activeItem.name}
                </h2>

                <button
                  type="button"
                  onClick={() => speakCreatureNameOnly(activeItem.name)}
                  className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    isSpeakingName
                      ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                      : isLight
                      ? 'bg-white/90 border-[#D8CEBC] text-[#3A342C] hover:bg-white'
                      : 'bg-black/30 border-white/15 text-[#ECE7DD] hover:bg-black/45'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>سماع الاسم</span>
                </button>
              </div>
              <p className={`text-[11px] mt-1.5 ${isLight ? 'text-[#5C5347]' : 'text-[#BDB6A8]'}`}>
                اضغط على الرسم لمشاهدة الحركة مرة أخرى
              </p>
            </div>

            {/* Verified Full Quranic Ayah Block */}
            <div
              className={`rounded-3xl border p-5 space-y-3 text-center ${
                isLight
                  ? 'bg-[#FAF6EC] border-[#E5DAC4]'
                  : 'bg-[#141310] border-white/[0.08]'
              }`}
            >
              <div
                className={`flex items-center justify-center gap-1.5 text-xs font-bold ${
                  isLight ? 'text-[#3D7259]' : 'text-[#8BC4A3]'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>قال الله تعالى:</span>
              </div>

              <p
                className={`font-quran text-2xl sm:text-[28px] leading-[2.15] ${
                  isLight ? 'text-[#1C1915]' : 'text-[#F8F3E8]'
                }`}
              >
                ﴿{activeItem.quranVerse}﴾
              </p>

              <p
                className={`text-xs sm:text-sm font-bold tabular-nums ${
                  isLight ? 'text-[#7D6233]' : 'text-[#D9C08B]'
                }`}
              >
                سورة {activeItem.surahName} : الآية {activeItem.ayahNumber}
              </p>
            </div>

            {/* Real Quranic Recitation Player (Strict Real Audio, Play/Pause/Replay + Reciter Picker) */}
            <div
              className={`rounded-3xl border p-4 space-y-3 ${
                isLight
                  ? 'bg-[#F3F8F5] border-[#CBE0D4]'
                  : 'bg-[#16221D] border-[#2C4B3E]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-extrabold ${
                    isLight ? 'text-[#1F513E]' : 'text-[#BBE3CF]'
                  }`}
                >
                  تلاوة الآية الكريمة
                </span>

                <select
                  aria-label="اختيار القارئ"
                  value={selectedReciterId}
                  onChange={(e) => {
                    const nextReciter = e.target.value;
                    setSelectedReciterId(nextReciter);
                    playRealQuranRecitation(activeItem, nextReciter);
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer ${
                    isLight
                      ? 'bg-white border-[#C5DBD0] text-[#1F4A39]'
                      : 'bg-[#101A16] border-[#355A4B] text-[#D7F0E3]'
                  }`}
                >
                  {QURAN_CREATURE_RECITERS.map((reciter) => (
                    <option key={reciter.id} value={reciter.id}>
                      {reciter.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Audio Progress Bar */}
              <div
                className={`w-full h-2 rounded-full overflow-hidden ${
                  isLight ? 'bg-[#D6E7DE]' : 'bg-white/10'
                }`}
              >
                <div
                  className="h-full rounded-full bg-[#2E6F5E] transition-all duration-150"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>

              {/* Playback Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={togglePlayPauseRecitation}
                  className="flex-1 min-w-[130px] px-4 py-3 rounded-2xl bg-[#2E6F5E] hover:bg-[#255C4E] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isReciting ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>
                    {isLoadingAudio
                      ? 'جارٍ التحميل...'
                      : isReciting
                      ? 'إيقاف مؤقت'
                      : 'استماع للتلاوة'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={replayRecitation}
                  className={`px-4 py-3 rounded-2xl border text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                    isLight
                      ? 'bg-white border-[#C5DBD0] text-[#1F513E] hover:bg-[#E7F3EC]'
                      : 'bg-[#101A16] border-[#355A4B] text-[#D7F0E3] hover:bg-[#1C2D26]'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة</span>
                </button>

                <button
                  type="button"
                  onClick={stopAllAudio}
                  aria-label="إيقاف التلاوة"
                  className={`px-3.5 py-3 rounded-2xl border text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                    isLight
                      ? 'bg-white border-[#D9D2C5] text-[#5C564C] hover:bg-[#F3EFE7]'
                      : 'bg-[#101A16] border-white/10 text-[#BDB6A8] hover:bg-white/5'
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>إيقاف</span>
                </button>
              </div>

              {audioError && (
                <p className="text-xs text-center font-semibold text-[#B4534B]">{audioError}</p>
              )}
            </div>

            {/* Child-Friendly Simplified Explanation */}
            <div
              className={`rounded-3xl border p-4 sm:p-5 space-y-2.5 ${
                isLight
                  ? 'bg-[#FFFFFF] border-[#E6DFD2]'
                  : 'bg-[#221F1B] border-white/[0.08]'
              }`}
            >
              <h3
                className={`text-sm font-extrabold ${
                  isLight ? 'text-[#2E6F5E]' : 'text-[#8BC4A3]'
                }`}
              >
                شرح مبسّط للطفل
              </h3>
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  isLight ? 'text-[#2E2A24]' : 'text-[#EDE8DF]'
                }`}
              >
                {activeItem.childExplanation}
              </p>
              {activeItem.wonderNote && (
                <p
                  className={`pt-2 border-t text-xs sm:text-sm font-semibold ${
                    isLight
                      ? 'border-[#EFE9DD] text-[#7D6233]'
                      : 'border-white/[0.07] text-[#D7BE8A]'
                  }`}
                >
                  {activeItem.wonderNote}
                </p>
              )}
            </div>

            {/* Previous / Next Navigation Inside Modal */}
            {visibleItems.length > 1 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleStepItem(-1)}
                  className={`flex-1 py-3 px-4 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isLight
                      ? 'bg-[#F6F3EC] border-[#DFD7C8] text-[#2B2722] hover:bg-[#ECE6DA]'
                      : 'bg-[#24211D] border-white/10 text-[#ECE7DE] hover:bg-[#2F2B26]'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStepItem(1)}
                  className={`flex-1 py-3 px-4 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isLight
                      ? 'bg-[#F6F3EC] border-[#DFD7C8] text-[#2B2722] hover:bg-[#ECE6DA]'
                      : 'bg-[#24211D] border-white/10 text-[#ECE7DE] hover:bg-[#2F2B26]'
                  }`}
                >
                  <span>التالي</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuranCreaturesWorldView;
