import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Pause, Play, Search, X } from 'lucide-react';
import {
  RECITERS_LIST,
  getReciterAyahOrSurahAudioUrl,
  getSurahAudioUrl,
  isSurahAvailableForReciter,
  normalizeArabicReciterName,
  reciterSupportsAyahByAyah,
} from '../data/recitersData';
import { Reciter } from '../types';

interface AudioRecitersBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentSurahNumber: number;
  currentSurahName: string;
  currentAyahNumber?: number;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenQiraatModal: () => void;
  activeRiwayahName: string;
}

/**
 * ترتيب القراء المرجعي في أعلى القائمة بحسب معرّفاتهم الفعلية في RECITERS_LIST
 * دون حذف أي قارئ متاح ودون اختراع أي قارئ أو مصدر صوت.
 */
const FEATURED_RECITER_IDS: readonly string[] = [
  'mp3q_118', // محمود خليل الحصري
  'mp3q_123', // مشاري بن راشد العفاسي (مشاري العفاسي)
  'mp3q_30',  // سعد الغامدي
  'mp3q_273', // هيثم الدخين
  'mp3q_54',  // عبد الرحمن السديس
  'mp3q_31',  // سعود الشريم
  'mp3q_76',  // علي جابر
  'mp3q_5',   // أحمد العجمي (أحمد بن علي العجمي)
  'mp3q_1',   // إبراهيم الأخضر
  'mp3q_92',  // ياسر الدوسري
  'mp3q_86',  // ناصر القطامي
];

function buildOrderedReciters(source: Reciter[]): Reciter[] {
  const byId = new Map<string, Reciter>();
  for (const r of source) {
    byId.set(r.id, r);
  }
  const featured: Reciter[] = [];
  const addedIds = new Set<string>();
  for (const id of FEATURED_RECITER_IDS) {
    const match = byId.get(id);
    if (match && !addedIds.has(match.id)) {
      featured.push(match);
      addedIds.add(match.id);
    }
  }
  const rest = source.filter((r) => !addedIds.has(r.id));
  return [...featured, ...rest];
}

const ORDERED_RECITERS: Reciter[] = buildOrderedReciters(RECITERS_LIST);

function matchesReciterQuery(reciter: Reciter, rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;

  const normalizedQuery = normalizeArabicReciterName(trimmed);
  const normalizedName = normalizeArabicReciterName(reciter.name);
  const normalizedRiwayah = normalizeArabicReciterName(reciter.riwayahName || '');
  const normalizedCountry = normalizeArabicReciterName(reciter.country || '');

  if (normalizedQuery) {
    const tokens = normalizedQuery.split(' ').filter(Boolean);
    const combinedArabic = `${normalizedName} ${normalizedRiwayah} ${normalizedCountry}`;
    if (tokens.every((tok) => combinedArabic.includes(tok))) {
      return true;
    }
  }

  // Fallback for English queries when an English name field exists on the record
  const maybeEnglish = (reciter as Reciter & { englishName?: string }).englishName;
  if (maybeEnglish && maybeEnglish.toLowerCase().includes(trimmed.toLowerCase())) {
    return true;
  }

  return false;
}

export const AudioRecitersBottomSheet: React.FC<AudioRecitersBottomSheetProps> = ({
  isOpen,
  onClose,
  currentSurahNumber,
  currentAyahNumber,
  selectedReciter,
  onSelectReciter,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingReciterId, setPendingReciterId] = useState<string>(selectedReciter.id);
  const [previewingReciterId, setPreviewingReciterId] = useState<string | null>(null);
  const [loadingReciterId, setLoadingReciterId] = useState<string | null>(null);
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>({});

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewRequestIdRef = useRef(0);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const stopPreview = useCallback(() => {
    previewRequestIdRef.current += 1;
    const audio = previewAudioRef.current;
    if (audio) {
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        // Ignore browser load reset edge cases
      }
    }
    setPreviewingReciterId(null);
    setLoadingReciterId(null);
  }, []);

  // Reset temporary selection and search when opening; always stop preview on close/unmount
  useEffect(() => {
    if (isOpen) {
      setPendingReciterId(selectedReciter.id);
      setSearchQuery('');
      setPreviewErrors({});
      stopPreview();
    } else {
      stopPreview();
    }
  }, [isOpen, selectedReciter.id, stopPreview]);

  // Scroll ONLY the internal list container to the currently selected reciter on open
  // if it is not already fully visible (no jump for visible top reciters, never scrolls page behind).
  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const container = listContainerRef.current;
      const row = rowRefs.current.get(selectedReciter.id);
      if (!container || !row) return;

      const containerRect = container.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const isAlreadyVisible =
        rowRect.top >= containerRect.top && rowRect.bottom <= containerRect.bottom;
      if (isAlreadyVisible) return;

      const targetOffsetInContainer = rowRect.top - containerRect.top + container.scrollTop;
      const centeredTop =
        targetOffsetInContainer - (container.clientHeight - rowRect.height) / 2;
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      container.scrollTop = Math.max(0, Math.min(maxScroll, centeredTop));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, selectedReciter.id]);

  useEffect(() => {
    return () => {
      stopPreview();
    };
  }, [stopPreview]);

  // Escape key closes without applying or disturbing external playback
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopPreview();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, stopPreview]);

  const filteredReciters = useMemo(() => {
    return ORDERED_RECITERS.filter((r) => matchesReciterQuery(r, searchQuery));
  }, [searchQuery]);

  const handleTogglePreview = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, reciter: Reciter) => {
      e.stopPropagation();

      if (previewingReciterId === reciter.id || loadingReciterId === reciter.id) {
        stopPreview();
        return;
      }

      stopPreview();

      const hasCurrentSurah = isSurahAvailableForReciter(reciter, currentSurahNumber);
      if (!hasCurrentSurah || (!reciter.server && !reciter.everyAyahFolder)) {
        setPreviewErrors((prev) => ({
          ...prev,
          [reciter.id]: 'الصوت غير متاح لهذه السورة',
        }));
        return;
      }

      const ayahNumber = currentAyahNumber && currentAyahNumber > 0 ? currentAyahNumber : 1;
      const primaryUrl = getReciterAyahOrSurahAudioUrl(reciter, currentSurahNumber, ayahNumber);
      const supportsAyah = reciterSupportsAyahByAyah(reciter);
      const sameReciterFallbackUrl =
        supportsAyah && reciter.server ? getSurahAudioUrl(reciter.server, currentSurahNumber) : null;

      if (!primaryUrl) {
        setPreviewErrors((prev) => ({
          ...prev,
          [reciter.id]: 'تعذّر تحديد مصدر الصوت لهذا القارئ',
        }));
        return;
      }

      setPreviewErrors((prev) => {
        if (!prev[reciter.id]) return prev;
        const next = { ...prev };
        delete next[reciter.id];
        return next;
      });

      const requestId = previewRequestIdRef.current + 1;
      previewRequestIdRef.current = requestId;
      setLoadingReciterId(reciter.id);
      setPreviewingReciterId(null);

      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio();
        previewAudioRef.current.preload = 'none';
      }
      const audio = previewAudioRef.current;

      const attemptPlay = (url: string, fallbackUrl: string | null) => {
        if (previewRequestIdRef.current !== requestId) return;

        audio.onplaying = () => {
          if (previewRequestIdRef.current !== requestId) return;
          setLoadingReciterId(null);
          setPreviewingReciterId(reciter.id);
        };

        audio.onended = () => {
          if (previewRequestIdRef.current !== requestId) return;
          setPreviewingReciterId(null);
          setLoadingReciterId(null);
        };

        audio.onerror = () => {
          if (previewRequestIdRef.current !== requestId) return;
          if (fallbackUrl && fallbackUrl !== url) {
            attemptPlay(fallbackUrl, null);
            return;
          }
          setLoadingReciterId(null);
          setPreviewingReciterId(null);
          setPreviewErrors((prev) => ({
            ...prev,
            [reciter.id]: 'تعذّر تحميل معاينة الصوت',
          }));
        };

        audio.src = url;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (previewRequestIdRef.current !== requestId) return;
            if (fallbackUrl && fallbackUrl !== url) {
              attemptPlay(fallbackUrl, null);
              return;
            }
            setLoadingReciterId(null);
            setPreviewingReciterId(null);
            setPreviewErrors((prev) => ({
              ...prev,
              [reciter.id]: 'تعذّر تشغيل معاينة الصوت',
            }));
          });
        }
      };

      attemptPlay(primaryUrl, sameReciterFallbackUrl);
    },
    [currentAyahNumber, currentSurahNumber, loadingReciterId, previewingReciterId, stopPreview]
  );

  const handleCancel = useCallback(() => {
    stopPreview();
    onClose();
  }, [onClose, stopPreview]);

  const handleApply = useCallback(() => {
    stopPreview();
    const chosen = ORDERED_RECITERS.find((r) => r.id === pendingReciterId) || selectedReciter;
    if (chosen && chosen.id !== selectedReciter.id) {
      onSelectReciter(chosen);
    }
    onClose();
  }, [onClose, onSelectReciter, pendingReciterId, selectedReciter, stopPreview]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      onClick={handleCancel}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-3 sm:p-4 animate-fade-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="اختر القارئ"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] flex flex-col bg-white text-[#1c2420] rounded-[22px] overflow-hidden shadow-2xl border border-[#dfdbd2]"
      >
        {/* Top Green Header Bar */}
        <div className="relative flex items-center justify-center bg-[#0F6E4A] px-4 py-3.5 shrink-0">
          <button
            type="button"
            onClick={handleCancel}
            aria-label="إغلاق دون تغيير القارئ"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-white/95 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
          <h3 className="text-[20px] sm:text-[21px] font-bold text-white tracking-tight">
            اختر القارئ
          </h3>
        </div>

        {/* Search Input */}
        <div className="px-3 pt-3 pb-2.5 bg-white shrink-0">
          <div className="relative">
            <Search
              className="w-5 h-5 text-[#222925] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن قارئ..."
              aria-label="ابحث عن قارئ"
              className="w-full pr-11 pl-4 py-2.5 rounded-xl bg-[#fcfcfa] border border-[#dcd8d0] text-[15px] text-[#1c2420] placeholder:text-[#7c7f7c] focus:outline-none focus:border-[#0F6E4A] focus:ring-2 focus:ring-[#0F6E4A]/15 transition-colors"
            />
          </div>
        </div>

        {/* Scrollable Reciters List */}
        <div
          ref={listContainerRef}
          role="radiogroup"
          aria-label="قائمة القراء"
          className="flex-1 min-h-0 overflow-y-auto px-3 pb-3 space-y-2 custom-scrollbar bg-white"
        >
          {filteredReciters.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#f2f4f2] flex items-center justify-center mb-3">
                <Search className="w-5 h-5 text-[#6b756f]" />
              </div>
              <p className="text-[16px] font-bold text-[#2b342f]">لا توجد نتائج</p>
              <p className="text-[13px] text-[#6f7872] mt-1">
                جرّب البحث باسم آخر من أسماء القراء
              </p>
            </div>
          ) : (
            filteredReciters.map((reciter) => {
              const isSelected = pendingReciterId === reciter.id;
              const isPreviewing = previewingReciterId === reciter.id;
              const isLoadingPreview = loadingReciterId === reciter.id;
              const previewError = previewErrors[reciter.id];
              const hasCurrentSurah = isSurahAvailableForReciter(reciter, currentSurahNumber);

              return (
                <div
                  key={reciter.id}
                  ref={(el) => {
                    if (el) {
                      rowRefs.current.set(reciter.id, el);
                    } else {
                      rowRefs.current.delete(reciter.id);
                    }
                  }}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onClick={() => setPendingReciterId(reciter.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPendingReciterId(reciter.id);
                    }
                  }}
                  className={`w-full cursor-pointer select-none rounded-xl px-3.5 py-2.5 border flex items-center gap-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#0F6E4A]/40 ${
                    isSelected
                      ? 'bg-[#E7F5ED] border-[#0F6E4A] border-[1.5px]'
                      : 'bg-white border-[#e1ddd5] hover:border-[#0F6E4A]/45 hover:bg-[#f7fbf8]'
                  }`}
                >
                  {/* Radio Circle (Right side in RTL) */}
                  <span
                    aria-hidden="true"
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#0F6E4A] border-[#0F6E4A] text-white'
                        : 'bg-white border-[1.75px] border-[#969d98]'
                    }`}
                  >
                    {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                  </span>

                  {/* Reciter Arabic Name & Optional Error/Availability Note */}
                  <div className="flex-1 min-w-0 text-right">
                    <div
                      className={`text-[18px] leading-snug truncate ${
                        isSelected ? 'font-bold text-[#0e2d21]' : 'font-medium text-[#222925]'
                      }`}
                    >
                      {reciter.name}
                    </div>
                    {previewError ? (
                      <div className="text-[12px] text-[#b42318] font-medium mt-0.5 truncate">
                        {previewError}
                      </div>
                    ) : !hasCurrentSurah ? (
                      <div className="text-[11.5px] text-[#8a6d3b] font-medium mt-0.5 truncate">
                        السورة الحالية غير متاحة بصوته
                      </div>
                    ) : null}
                  </div>

                  {/* Circular Preview Play/Pause Button (Left side in RTL) */}
                  <button
                    type="button"
                    onClick={(e) => handleTogglePreview(e, reciter)}
                    aria-label={
                      isPreviewing
                        ? `إيقاف معاينة القارئ ${reciter.name}`
                        : `معاينة صوت القارئ ${reciter.name}`
                    }
                    className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center border-[1.75px] transition-colors cursor-pointer ${
                      isPreviewing
                        ? 'bg-[#0F6E4A] border-[#0F6E4A] text-white shadow-sm'
                        : previewError
                        ? 'bg-white border-[#c8372d] text-[#c8372d] hover:bg-[#fef2f2]'
                        : 'bg-white border-[#0F6E4A] text-[#0F6E4A] hover:bg-[#E7F5ED]'
                    }`}
                  >
                    {isLoadingPreview ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isPreviewing ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current mr-[-1px]" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Fixed Bottom Apply Button */}
        <div className="px-3 py-3 bg-white border-t border-[#eeebe4] shrink-0">
          <button
            type="button"
            onClick={handleApply}
            className="w-full py-3 rounded-xl bg-[#0F6E4A] hover:bg-[#0c5a3c] active:scale-[0.99] text-white text-[19px] font-bold transition-all shadow-sm cursor-pointer"
          >
            تطبيق
          </button>
        </div>
      </div>
    </div>
  );
};
