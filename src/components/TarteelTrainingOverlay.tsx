import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Mic,
  MicOff,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronRight,
  ChevronLeft,
  Eye
} from 'lucide-react';
import {
  tokenizeAyahWords,
  evaluateRecitationAgainstAyah,
  saveLastTarteelPage
} from '../utils/tarteelRecitationEngine';
import { MUSHAF_FAST_FALLBACK_FONT, useMushafFontReady } from '../utils/mushafFontLoader';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

export interface TarteelAyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface TarteelTrainingOverlayProps {
  currentPage: number;
  pageAyahs: TarteelAyahItem[];
  isLoadingPage: boolean;
  isDark: boolean;
  onExit: () => void;
  onGoToPage: (page: number) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence?: number };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function toArabicDigitsLocal(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

/**
 * 100% Free Tarteel-style Voice Recitation Training Overlay
 * - Starts with a completely blank Mushaf page (zero verses visible)
 * - Listens to user voice via microphone and reveals verses sequentially (آية آية)
 * - Alerts immediately with visual highlighting when a recitation mismatch occurs and lets user retry the ayah
 * - Includes an explicit Exit button restoring the full normal Mushaf page
 */
export const TarteelTrainingOverlay: React.FC<TarteelTrainingOverlayProps> = ({
  currentPage,
  pageAyahs,
  isLoadingPage,
  isDark,
  onExit,
  onGoToPage
}) => {
  const isUthmaniReady = useMushafFontReady();

  // Number of fully revealed ayahs on this page (starts at 0 -> blank page!)
  const [revealedCount, setRevealedCount] = useState<number>(0);
  // Word index currently matched within the active (next-to-reveal) ayah
  const [matchedWordIdx, setMatchedWordIdx] = useState<number>(0);
  // Error state when a mismatch occurs
  const [errorState, setErrorState] = useState<{
    wordIndex: number;
    expectedWord: string;
    spokenWord: string | null;
  } | null>(null);
  // Optional brief hint for the next word when user gets stuck
  const [showNextWordHint, setShowNextWordHint] = useState<boolean>(false);
  // Live microphone listening state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micStatusMessage, setMicStatusMessage] = useState<string>('');
  const [lastHeardText, setLastHeardText] = useState<string>('');
  const [speechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef<boolean>(true);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Refs synced with latest state so SpeechRecognition callbacks never read stale closures
  const revealedCountRef = useRef<number>(revealedCount);
  revealedCountRef.current = revealedCount;
  const matchedWordIdxRef = useRef<number>(matchedWordIdx);
  matchedWordIdxRef.current = matchedWordIdx;

  // Tokenize all ayahs on the current page
  const tokenizedAyahs = useMemo(
    () => pageAyahs.map((a) => tokenizeAyahWords(a.text)),
    [pageAyahs]
  );
  const tokenizedAyahsRef = useRef(tokenizedAyahs);
  tokenizedAyahsRef.current = tokenizedAyahs;

  const isPageCompleted = pageAyahs.length > 0 && revealedCount >= pageAyahs.length;

  // Persist last trained page in localStorage whenever training is active on a page
  useEffect(() => {
    saveLastTarteelPage(currentPage);
  }, [currentPage]);

  // Reset blank page state when changing Mushaf page
  useEffect(() => {
    setRevealedCount(0);
    setMatchedWordIdx(0);
    setErrorState(null);
    setShowNextWordHint(false);
    setLastHeardText('');
  }, [currentPage]);

  // Auto-scroll gently as ayahs are revealed
  useEffect(() => {
    if (scrollContainerRef.current && revealedCount > 0) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [revealedCount, matchedWordIdx]);

  // Pause any background Quran audio when entering Tarteel voice training mode
  useEffect(() => {
    try {
      unifiedAudioEngine.stopAll();
    } catch {
      // ignore
    }
  }, []);

  const stopRecognition = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onstart = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    }
    setIsListening(false);
  }, []);

  const processTranscript = useCallback((transcript: string, isFinal: boolean) => {
    const tokensList = tokenizedAyahsRef.current;
    const activeAyahIdx = revealedCountRef.current;
    if (!tokensList || activeAyahIdx >= tokensList.length) return;

    const currentTokens = tokensList[activeAyahIdx];
    const result = evaluateRecitationAgainstAyah(
      transcript,
      currentTokens,
      matchedWordIdxRef.current,
      isFinal
    );

    if (result.matchedWordCount > matchedWordIdxRef.current) {
      setMatchedWordIdx(result.matchedWordCount);
      setErrorState(null);
      setShowNextWordHint(false);
    }

    if (result.ayahCompleted) {
      setRevealedCount((prev) => Math.min(tokensList.length, prev + 1));
      setMatchedWordIdx(0);
      setErrorState(null);
      setShowNextWordHint(false);
      return;
    }

    if (result.hasError && result.errorWordIndex !== null && result.expectedWord) {
      setErrorState({
        wordIndex: result.errorWordIndex,
        expectedWord: result.expectedWord,
        spokenWord: result.spokenWord
      });
    }
  }, []);

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicStatusMessage('التعرف الصوتي غير مدعوم في هذا المتصفح، يرجى استخدام Chrome أو متصفح حديث.');
      setIsListening(false);
      return;
    }

    // Tear down any previous instance first
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    shouldKeepListeningRef.current = true;
    setMicStatusMessage('');

    const rec = new Ctor();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      setMicStatusMessage('');
    };

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      let interimChunk = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res?.[0]?.transcript?.trim() || '';
        if (!txt) continue;
        if (res.isFinal) {
          finalChunk = finalChunk ? `${finalChunk} ${txt}` : txt;
        } else {
          interimChunk = interimChunk ? `${interimChunk} ${txt}` : txt;
        }
      }
      const combined = (finalChunk || interimChunk).trim();
      if (combined) {
        setLastHeardText(combined);
      }
      if (finalChunk) {
        processTranscript(finalChunk, true);
      } else if (interimChunk) {
        processTranscript(interimChunk, false);
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicStatusMessage('يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح أو الهاتف للبدء.');
      } else if (event.error === 'audio-capture') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicStatusMessage('لم يتم العثور على ميكروفون متاح حالياً.');
      } else if (event.error === 'no-speech' || event.error === 'aborted') {
        // Transient silence — auto-restart handled by onend
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (shouldKeepListeningRef.current && revealedCountRef.current < tokenizedAyahsRef.current.length) {
        restartTimerRef.current = setTimeout(() => {
          if (shouldKeepListeningRef.current) {
            try {
              rec.start();
            } catch {
              // ignore duplicate start error
            }
          }
        }, 220);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setMicStatusMessage('اضغط على زر الميكروفون لتفعيل الاستماع الصوتي.');
      setIsListening(false);
    }
  }, [processTranscript]);

  // Start listening automatically when entering Tarteel training mode; clean up on unmount
  useEffect(() => {
    if (speechSupported) {
      startRecognition();
    } else {
      setMicStatusMessage('المتصفح الحالي لا يدعم التعرف الصوتي (SpeechRecognition).');
    }
    return () => {
      stopRecognition();
    };
  }, [speechSupported, startRecognition, stopRecognition]);

  const handleToggleMic = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isListening) {
      stopRecognition();
    } else {
      startRecognition();
    }
  };

  const handleRetryCurrentAyah = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMatchedWordIdx(0);
    setErrorState(null);
    setShowNextWordHint(false);
    setLastHeardText('');
    if (!isListening && speechSupported) {
      startRecognition();
    }
  };

  const handleExit = (e: React.MouseEvent) => {
    e.stopPropagation();
    stopRecognition();
    onExit();
  };

  const currentAyah = !isPageCompleted ? pageAyahs[revealedCount] : null;
  const currentAyahTokens = !isPageCompleted ? tokenizedAyahs[revealedCount] || [] : [];
  const nextExpectedWord =
    currentAyahTokens[matchedWordIdx]?.display || currentAyahTokens[0]?.display || '';

  return (
    <div
      dir="rtl"
      data-no-page-tap="true"
      data-testid="tarteel-training-overlay"
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`absolute inset-0 z-30 flex flex-col rounded-2xl border overflow-hidden transition-colors ${
        isDark
          ? 'bg-[#141310] border-[#b99b66]/35 text-[#ece6d8]'
          : 'bg-[#fbf9f1] border-[#d8c8a2] text-[#141210]'
      }`}
    >
      {/* Compact Top Training Control Bar */}
      <div
        className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark
            ? 'bg-[#1a1814] border-[#b99b66]/25'
            : 'bg-[#f4ede0] border-[#dfd1b2]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleToggleMic}
            title={isListening ? 'إيقاف الاستماع مؤقتاً' : 'تشغيل الاستماع الصوتي'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              isListening
                ? 'bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-500/20'
                : isDark
                ? 'bg-white/10 text-amber-200 hover:bg-white/15'
                : 'bg-white text-[#5c492b] border border-[#d5c49e] hover:bg-amber-50'
            }`}
          >
            {isListening ? (
              <Mic className="w-4 h-4 animate-pulse" />
            ) : (
              <MicOff className="w-4 h-4" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] sm:text-[13px] font-extrabold truncate">
                تدريب الترتيل
              </span>
              <span
                className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {toArabicDigitsLocal(revealedCount)} / {toArabicDigitsLocal(pageAyahs.length)}
              </span>
            </div>
            <p
              className={`text-[10.5px] truncate ${
                isDark ? 'text-neutral-400' : 'text-[#6c5b3e]'
              }`}
            >
              {isPageCompleted
                ? 'أتممت تلاوة الصفحة كاملة بنجاح'
                : isListening
                ? 'جاري الاستماع — اقرأ لتظهر الآيات تباعاً'
                : 'الاستماع متوقف — اضغط الميكروفون للمتابعة'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExit}
          data-testid="tarteel-exit-btn"
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-extrabold border shrink-0 transition-colors cursor-pointer ${
            isDark
              ? 'bg-white/5 hover:bg-white/10 border-white/15 text-amber-200'
              : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#4a381d]'
          }`}
        >
          <X className="w-3.5 h-3.5" />
          <span>خروج من التدريب</span>
        </button>
      </div>

      {/* Immediate Error Alert Banner (only visible when a recitation mistake is detected) */}
      {errorState && !isPageCompleted && (
        <div
          data-testid="tarteel-error-banner"
          className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${
            isDark
              ? 'bg-rose-950/75 border-rose-500/40 text-rose-100'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isDark ? 'text-rose-400' : 'text-rose-600'
              }`}
            />
            <div className="text-[12px] leading-snug min-w-0">
              <div className="font-extrabold">
                خطأ في التلاوة — راجع موضع الكلمة وأعد القراءة
              </div>
              <div className="opacity-90 mt-0.5 flex flex-wrap items-center gap-x-2">
                <span>
                  المطلوب:{' '}
                  <strong
                    className={`px-1.5 py-0.5 rounded ${
                      isDark ? 'bg-rose-500/25 text-amber-200' : 'bg-rose-200/70 text-rose-950'
                    }`}
                  >
                    {errorState.expectedWord}
                  </strong>
                </span>
                {errorState.spokenWord && (
                  <span className="opacity-80">
                    (المسموع: {errorState.spokenWord})
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRetryCurrentAyah}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-extrabold shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-rose-700 hover:bg-rose-600 text-white'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة الآية</span>
          </button>
        </div>
      )}

      {/* Mic Permission / Support Notice */}
      {micStatusMessage && (
        <div
          className={`px-3 py-2 border-b text-[12px] font-bold flex items-center gap-2 shrink-0 ${
            isDark
              ? 'bg-amber-950/60 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{micStatusMessage}</span>
        </div>
      )}

      {/* Main Blank Mushaf Training Canvas — Starts Empty and Reveals Ayahs Sequentially */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col"
      >
        {isLoadingPage && pageAyahs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 opacity-70">
            <div className="w-7 h-7 rounded-full border-2 border-current border-t-transparent animate-spin" />
            <p className="text-xs font-bold">جاري تجهيز آيات الصفحة للتدريب...</p>
          </div>
        ) : revealedCount === 0 && matchedWordIdx === 0 && !errorState ? (
          /* Blank Mushaf page before the user starts reciting */
          <div
            data-testid="tarteel-blank-state"
            className="flex-1 flex flex-col items-center justify-center text-center px-3 select-none"
          >
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 border ${
                isListening
                  ? isDark
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : isDark
                  ? 'bg-white/5 border-white/15 text-amber-300'
                  : 'bg-[#f4ede0] border-[#d5c49e] text-[#6b5023]'
              }`}
            >
              <Mic className={`w-6 h-6 ${isListening ? 'animate-pulse' : ''}`} />
            </div>
            <p className="text-sm sm:text-base font-extrabold mb-1">
              الصفحة مخفية للتسميع — ابدأ التلاوة بصوتك
            </p>
            <p
              className={`text-xs max-w-xs leading-relaxed ${
                isDark ? 'text-neutral-400' : 'text-[#6c5b3e]'
              }`}
            >
              ستظهر الآيات آيةً آية مع قراءتك الصحيحة، وسينبّهك التطبيق فوراً عند أي خطأ مع إمكانية إعادة الآية.
            </p>
            {lastHeardText && (
              <p
                className={`mt-3 text-[11.5px] px-3 py-1 rounded-xl border max-w-xs truncate ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-neutral-300'
                    : 'bg-[#f4ede0] border-[#dfd1b2] text-[#4a381d]'
                }`}
              >
                المسموع: {lastHeardText}
              </p>
            )}
          </div>
        ) : (
          /* Revealed Ayahs + Active Ayah Progressive Reveal */
          <div
            data-quran-preserve="true"
            className={`text-[24px] sm:text-[27px] leading-[2.15] text-justify ${
              isUthmaniReady ? 'font-mushaf-uthmani' : ''
            }`}
            style={{
              fontFamily: isUthmaniReady ? undefined : MUSHAF_FAST_FALLBACK_FONT
            }}
          >
            {/* 1. Fully revealed ayahs */}
            {pageAyahs.slice(0, revealedCount).map((ayah) => (
              <span
                key={`${ayah.surah.number}:${ayah.numberInSurah}`}
                data-testid="tarteel-revealed-ayah"
                className="inline"
              >
                <span>{ayah.text}</span>{' '}
                <span
                  className={`inline-flex items-center justify-center mx-1 px-1.5 py-0.5 rounded-full text-[13px] font-bold align-middle border ${
                    isDark
                      ? 'bg-[#201c15] border-[#b99b66]/60 text-[#e8cf99]'
                      : 'bg-[#f4ede0] border-[#c2a76f] text-[#5c4520]'
                  }`}
                  style={{ fontFamily: "'Cairo', system-ui, sans-serif" }}
                >
                  {toArabicDigitsLocal(ayah.numberInSurah)}
                </span>{' '}
              </span>
            ))}

            {/* 2. Currently recited ayah (revealing matched words + red error spot when mismatched) */}
            {currentAyah && (matchedWordIdx > 0 || errorState) && (
              <span
                data-testid="tarteel-active-ayah"
                className={`inline rounded-lg px-1 py-0.5 ${
                  isDark ? 'bg-emerald-500/10' : 'bg-emerald-50/90'
                }`}
              >
                {currentAyahTokens.slice(0, matchedWordIdx).map((tok, idx) => (
                  <span key={`m-${idx}`}>{tok.display} </span>
                ))}
                {errorState && (
                  <span
                    data-testid="tarteel-error-highlight"
                    className={`inline-block px-1.5 py-0.5 mx-0.5 rounded-lg border-2 font-bold ${
                      isDark
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-rose-100 border-rose-500 text-rose-900'
                    }`}
                  >
                    {currentAyahTokens[errorState.wordIndex]?.display || errorState.expectedWord}
                  </span>
                )}
              </span>
            )}
          </div>
        )}

        {/* Completion Celebration Card when all ayahs on this page are recited */}
        {isPageCompleted && (
          <div
            className={`mt-5 p-3.5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
              isDark
                ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-100'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold">
                بارك الله فيك! أتممت تدريب الصفحة {toArabicDigitsLocal(currentPage)} بالكامل.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRevealedCount(0);
                  setMatchedWordIdx(0);
                  setErrorState(null);
                  if (speechSupported) startRecognition();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 border-white/15 text-emerald-200 hover:bg-white/10'
                    : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100/60'
                }`}
              >
                إعادة الصفحة
              </button>
              {currentPage < 604 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoToPage(currentPage + 1);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  الصفحة التالية
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Helper Strip (Hint + Retry + Page Navigation) */}
      <div
        className={`px-3 py-2 border-t flex items-center justify-between gap-2 shrink-0 ${
          isDark
            ? 'bg-[#1a1814] border-[#b99b66]/20'
            : 'bg-[#f4ede0] border-[#dfd1b2]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {!isPageCompleted && currentAyah && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNextWordHint((v) => !v);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11.5px] font-bold border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-200'
                    : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#5c492b]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showNextWordHint && nextExpectedWord ? nextExpectedWord : 'تلميح'}</span>
              </button>

              {(matchedWordIdx > 0 || errorState) && (
                <button
                  type="button"
                  onClick={handleRetryCurrentAyah}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11.5px] font-bold border cursor-pointer ${
                    isDark
                      ? 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-200'
                      : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#5c492b]'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة الآية</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Page navigation inside Tarteel mode */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={(e) => {
              e.stopPropagation();
              if (currentPage > 1) onGoToPage(currentPage - 1);
            }}
            className={`p-1.5 rounded-lg border disabled:opacity-35 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-amber-200'
                : 'bg-white border-[#d5c49e] text-[#5c492b]'
            }`}
            title="الصفحة السابقة"
            aria-label="الصفحة السابقة"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-[11.5px] font-bold px-1">
            ص {toArabicDigitsLocal(currentPage)}
          </span>
          <button
            type="button"
            disabled={currentPage >= 604}
            onClick={(e) => {
              e.stopPropagation();
              if (currentPage < 604) onGoToPage(currentPage + 1);
            }}
            className={`p-1.5 rounded-lg border disabled:opacity-35 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-amber-200'
                : 'bg-white border-[#d5c49e] text-[#5c492b]'
            }`}
            title="الصفحة التالية"
            aria-label="الصفحة التالية"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
