import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  BookOpen,
  ExternalLink,
  History,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Scale,
  Send,
  ShieldCheck,
  Clock,
  Loader2,
  X,
  AlertTriangle,
  Library,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react';
import { AlBayanLogo } from '../components/AlBayanLogo';
import { Theme, Language } from '../types';
import { getLanguageDir } from '../utils/i18n';
import { formatLocalizedUnitCount } from '../utils/pluralI18n';
import {
  BayanCategory,
  BayanAnswerItem,
  BAYAN_CATEGORIES,
  VERIFIED_BAYAN_QA_BANK,
  findVerifiedBayanMatch
} from '../data/alBayanData';
import {
  getLocalizedSourceRegistry,
  getPersonalFatwaDisclaimer
} from '../data/sourceRegistry';
import { apiUrl } from '../utils/apiBase';

interface AlBayanSectionProps {
  theme: Theme;
  language?: Language;
  onOpenLibraryBook?: (bookId: string) => void;
}

interface LocalFallbackBundle {
  libraryMatches?: Array<{
    id: string;
    title: string;
    authorName: string;
    categoryLabelAr: string;
    summary: string;
    cardPath: string;
  }>;
  hadithMatches?: Array<{
    bookId: string;
    bookTitleAr: string;
    idInBook: number;
    chapterTitleAr: string;
    excerpt: string;
    gradeLabel?: string;
  }>;
  quranMatches?: Array<{
    surahNumber: number;
    surahNameAr: string;
    ayahNumber: number;
    textUthmani: string;
    url: string;
    attribution: string;
  }>;
  suggestions?: string[];
}

const BAYAN_HISTORY_STORAGE_KEY = 'turjuman_albayan_history_v1';
const BAYAN_CLIENT_TIMEOUT_MS = 50_000;

export const AlBayanSection: React.FC<AlBayanSectionProps> = ({ theme, language = 'ar', onOpenLibraryBook }) => {
  const isDark = theme === 'dark';
  const dir = getLanguageDir(language);
  const localizedSourceRegistry = useMemo(() => getLocalizedSourceRegistry(language), [language]);
  const localizedFatwaDisclaimer = useMemo(() => getPersonalFatwaDisclaimer(language), [language]);

  // Selected category filter ('all' or one of the 7 required categories)
  const [selectedCategory, setSelectedCategory] = useState<BayanCategory | 'all'>('all');

  // Direct search & question box state
  const [questionInput, setQuestionInput] = useState<string>('');
  const [submittedQuestion, setSubmittedQuestion] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [localFallback, setLocalFallback] = useState<LocalFallbackBundle | null>(null);
  const [fallbackFatwaDisclaimer, setFallbackFatwaDisclaimer] = useState<string | null>(null);
  const [showSourceRegistry, setShowSourceRegistry] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Currently displayed structured answer card (null while loading a new question or when an error occurs)
  const [activeAnswer, setActiveAnswer] = useState<BayanAnswerItem | null>(() => VERIFIED_BAYAN_QA_BANK[0]);

  // Saved history of previous questions
  const [historyItems, setHistoryItems] = useState<BayanAnswerItem[]>(() => {
    try {
      const raw = localStorage.getItem(BAYAN_HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(BAYAN_HISTORY_STORAGE_KEY, JSON.stringify(historyItems.slice(0, 30)));
    } catch {
      // ignore storage errors
    }
  }, [historyItems]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const saveToHistory = (item: BayanAnswerItem) => {
    const stamped: BayanAnswerItem = {
      ...item,
      askedAt: new Date().toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    setHistoryItems((prev) => {
      const filtered = prev.filter(
        (existing) => existing.question.trim() !== stamped.question.trim()
      );
      return [stamped, ...filtered].slice(0, 30);
    });
  };

  // All verified questions in selected category
  const categoryBankQuestions = useMemo(() => {
    return VERIFIED_BAYAN_QA_BANK.filter(
      (item) => selectedCategory === 'all' || item.category === selectedCategory
    );
  }, [selectedCategory]);

  // Curated verified questions matching the typed input (used to highlight matches without hiding the list)
  const matchedBankQuestions = useMemo(() => {
    const cleanQuery = questionInput.trim();
    if (!cleanQuery) return categoryBankQuestions;
    return categoryBankQuestions.filter((item) => {
      return (
        item.question.includes(cleanQuery) ||
        item.shortAnswer.includes(cleanQuery) ||
        item.keywords.some((k) => k.includes(cleanQuery) || cleanQuery.includes(k))
      );
    });
  }, [categoryBankQuestions, questionInput]);

  // Never show a misleading empty "0 مسألة" panel when the user types or submits a new live question
  const isNewQuestionOutsideBank =
    Boolean(questionInput.trim()) && matchedBankQuestions.length === 0;
  const displayedBankQuestions = isNewQuestionOutsideBank
    ? categoryBankQuestions
    : matchedBankQuestions;

  // Select a verified question card directly
  const handleSelectVerifiedQuestion = (item: BayanAnswerItem) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsSubmitting(false);
    setSubmittedQuestion(item.question);
    setRequestError(null);
    setLocalFallback(null);
    setFallbackFatwaDisclaimer(null);
    setActiveAnswer(item);
    saveToHistory(item);
  };

  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsSubmitting(false);
    setRequestError('تم إلغاء الطلب الحالي. يمكنك إعادة المحاولة أو كتابة سؤال آخر.');
  };

  // Submit a direct question in the search/question input (via button or Enter key)
  const handleAskQuestion = async (e?: React.FormEvent, overrideQuestion?: string) => {
    if (e) e.preventDefault();
    const cleanQ = (overrideQuestion ?? questionInput).trim();
    if (!cleanQ) return;

    if (overrideQuestion !== undefined) {
      setQuestionInput(cleanQ);
    }

    // Abort any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setSubmittedQuestion(cleanQ);
    setRequestError(null);
    setLocalFallback(null);
    setFallbackFatwaDisclaimer(null);
    setIsSubmitting(true);

    // 1. Check verified curated database first ONLY for exact/high-precision matches
    const localMatch = findVerifiedBayanMatch(cleanQ, selectedCategory);
    if (localMatch) {
      setActiveAnswer(localMatch);
      saveToHistory(localMatch);
      setIsSubmitting(false);
      return;
    }

    // Clear previous answer immediately so stale answers from earlier questions NEVER appear as the answer to the current question
    setActiveAnswer(null);

    // 2. Query server-side /api/bayan/ask endpoint with AbortController & 50s safety timeout
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOutLocally = false;
    const timeoutId = setTimeout(() => {
      timedOutLocally = true;
      controller.abort();
    }, BAYAN_CLIENT_TIMEOUT_MS);

    try {
      const response = await fetch(apiUrl('/api/bayan/ask'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: cleanQ,
          category: selectedCategory === 'all' ? undefined : selectedCategory,
          language
        })
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.ok && data?.answer) {
        const serverItem: BayanAnswerItem = {
          id: `bayan-ans-${Date.now()}`,
          category: data.answer.category || (selectedCategory === 'all' ? 'الفقه' : selectedCategory),
          question: cleanQ,
          keywords: [],
          shortAnswer: data.answer.shortAnswer,
          evidence: data.answer.evidence,
          scholarlyDifference: data.answer.scholarlyDifference || undefined,
          sources: Array.isArray(data.answer.sources) ? data.answer.sources : [],
          hasReliableAnswer: Boolean(data.answer.hasReliableAnswer),
          isPersonalFatwa: Boolean(data.answer.isPersonalFatwa),
          fatwaDisclaimer: data.answer.fatwaDisclaimer || undefined,
          providerModel: data.answer.providerModel || data.provider || undefined
        };
        setActiveAnswer(serverItem);
        saveToHistory(serverItem);
        return;
      }

      setActiveAnswer(null);
      setRequestError(
        data?.error || 'الشرح الذكي غير متاح مؤقتاً، حاول مجدداً بعد قليل. تم عرض النتائج المحلية المتاحة أدناه.'
      );
      if (data?.localResults) {
        setLocalFallback(data.localResults as LocalFallbackBundle);
      }
      if (data?.fatwaDisclaimer) {
        setFallbackFatwaDisclaimer(String(data.fatwaDisclaimer));
      }
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort && !timedOutLocally) {
        // User explicitly cancelled the request
        return;
      }
      setActiveAnswer(null);
      setRequestError(
        timedOutLocally
          ? 'انتهت مهلة الرد من خدمة الذكاء الاصطناعي، حاول مجدداً. تم عرض النتائج المحلية المتاحة أدناه.'
          : 'تعذّر الاتصال بخدمة الشرح الذكي حالياً؛ تم البحث في المصادر المحلية أدناه.'
      );
      // Deterministic local fallback even if AI call timed out / network dropped
      try {
        const localRes = await fetch(
          apiUrl(`/api/library/smart-search?q=${encodeURIComponent(cleanQ)}&lang=${encodeURIComponent(language)}`)
        );
        const localData = await localRes.json().catch(() => null);
        if (localRes.ok && localData?.ok) {
          setLocalFallback({
            libraryMatches: localData.libraryMatches || [],
            hadithMatches: localData.hadithMatches || [],
            quranMatches: localData.quranMatches || [],
            suggestions: localData.suggestions || []
          });
        }
      } catch {
        // ignore secondary fallback error
      }
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsSubmitting(false);
    }
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllHistory = () => {
    setHistoryItems([]);
    try {
      localStorage.removeItem(BAYAN_HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 animate-fade-in" dir={dir}>
      {/* Header & Search / Direct Question Box */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-lg transition-colors ${
          isDark
            ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
            : 'bg-[#fdfcf8] border-stone-300/80 text-stone-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3.5">
            <AlBayanLogo size="md" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                البيان — مساعد الإجابة عن الأسئلة الشرعية
              </h2>
              <p
                className={`text-xs mt-0.5 ${
                  isDark ? 'text-neutral-400' : 'text-stone-600'
                }`}
              >
                إجابات شرعية موثقة مقسمة إلى الجواب المختصر والدليل والمصدر المعتمد مع بيان الخلاف المعتبر بوضوح
              </p>
            </div>
          </div>

          <span
            className={`text-[11px] font-bold px-3 py-1 rounded-xl border ${
              isDark
                ? 'bg-[#2E6F5E]/20 border-[#52A78F]/35 text-[#B8E2D2]'
                : 'bg-[#E6F4EE] border-[#52A78F]/45 text-[#194236]'
            }`}
          >
            دون تخمين أو اختلاق للأدلة
          </span>
        </div>

        {/* 7 Required Islamic Categories */}
        <div className="space-y-2 mb-4">
          <div
            className={`text-xs font-bold ${
              isDark ? 'text-amber-300/90' : 'text-amber-900'
            }`}
          >
            التصنيفات الشرعية المعتمدة (٧ تصنيفات):
          </div>
          <div
            className="flex flex-wrap items-center gap-2"
            data-testid="bayan-categories-bar"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              data-testid="bayan-category-all"
              className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                  : isDark
                  ? 'bg-black/30 border-white/10 text-neutral-300 hover:border-amber-500/35'
                  : 'bg-stone-100 border-stone-200 text-stone-800 hover:border-amber-400'
              }`}
            >
              جميع التصنيفات
            </button>

            {BAYAN_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    const firstInCat = VERIFIED_BAYAN_QA_BANK.find(
                      (item) => item.category === cat.id
                    );
                    if (firstInCat) {
                      setRequestError(null);
                      setLocalFallback(null);
                      setFallbackFatwaDisclaimer(null);
                      setActiveAnswer(firstInCat);
                    }
                  }}
                  data-testid={`bayan-category-${cat.id}`}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                      : isDark
                      ? 'bg-black/30 border-white/10 text-neutral-200 hover:border-amber-500/35'
                      : 'bg-stone-100 border-stone-200 text-stone-800 hover:border-amber-400'
                  }`}
                  title={cat.description}
                >
                  {cat.id}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Direct Question Input Form */}
        <form onSubmit={handleAskQuestion} className="space-y-2.5">
          <label
            htmlFor="bayan-question-input"
            className={`block text-xs font-bold ${
              isDark ? 'text-neutral-300' : 'text-stone-700'
            }`}
          >
            ابحث في المسائل الشرعية أو اكتب سؤالك مباشرة:
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-amber-500 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="bayan-question-input"
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                data-testid="bayan-question-input"
                placeholder="اكتب سؤالك الشرعي هنا... (مثال: ما هي أقسام التوحيد؟ أو ما حكم جمع الصلاة للمسافر؟)"
                className={`w-full rounded-2xl border ps-10 pe-4 py-3 text-xs sm:text-sm font-semibold focus:outline-none transition-colors ${
                  isDark
                    ? 'bg-black/45 border-white/15 text-neutral-100 placeholder:text-neutral-500 focus:border-amber-500'
                    : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-amber-600'
                }`}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isSubmitting || !questionInput.trim()}
                data-testid="bayan-submit-btn"
                className="flex-1 sm:flex-none px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{isSubmitting ? 'جاري التحقق الشرعي...' : 'عرض البيان'}</span>
              </button>

              {isSubmitting && (
                <button
                  type="button"
                  onClick={handleCancelRequest}
                  data-testid="bayan-cancel-btn"
                  className={`px-4 py-3 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200 hover:bg-rose-500/25'
                      : 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                  <span>إلغاء</span>
                </button>
              )}
            </div>
          </div>

          {isSubmitting && (
            <div
              className={`rounded-2xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-amber-950/25 border-amber-500/35 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-amber-500" />
                <span>جاري البحث داخل كتب التطبيق وموسوعة الحديث ومشروع تنزيل (بحد أقصى ٤٨ ثانية)...</span>
              </div>
              <button
                type="button"
                onClick={handleCancelRequest}
                className="underline font-bold shrink-0 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Main Layout: Active Structured Answer Card + Verified Questions & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Structured Answer Card (7 cols on desktop) */}
        <div className="lg:col-span-7 space-y-4">
          {isSubmitting ? (
            <div
              data-testid="bayan-loading-card"
              role="status"
              aria-live="polite"
              className={`rounded-3xl border p-6 sm:p-8 shadow-xl space-y-5 transition-colors ${
                isDark
                  ? 'bg-gradient-to-br from-[#211d18] via-[#1b1815] to-[#151310] border-amber-500/40 text-neutral-100'
                  : 'bg-gradient-to-br from-[#fffdf9] via-[#faf5e8] to-[#f4ecda] border-amber-500/45 text-stone-900'
              }`}
            >
              {submittedQuestion && (
                <div className="border-b border-amber-500/20 pb-3.5">
                  <div className={`text-xs font-bold mb-1 ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                    جاري إعداد البيان للسؤال الحالي:
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold leading-relaxed">
                    السؤال: {submittedQuestion}
                  </h3>
                </div>
              )}

              <div className="flex flex-col items-center justify-center text-center py-6 space-y-3">
                <Loader2 className="w-9 h-9 animate-spin text-amber-500" />
                <div className="text-sm sm:text-base font-extrabold">
                  جارٍ البحث والتحقق الشرعي في المصادر المعتمدة...
                </div>
                <p className={`text-xs max-w-md leading-relaxed ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
                  يُفحص السؤال الآن داخل كتب المكتبة الإسلامية المحلية (571 كتاباً)، وموسوعة الحديث النبوي، ونص القرآن الكريم من مشروع تنزيل (بحد أقصى ٤٨ ثانية).
                </p>
                <button
                  type="button"
                  onClick={handleCancelRequest}
                  className={`mt-1 px-4 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200 hover:bg-rose-500/25'
                      : 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إلغاء الطلب</span>
                </button>
              </div>
            </div>
          ) : !activeAnswer ? (
            <div
              data-testid="bayan-answer-error-card"
              role="alert"
              className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-4 transition-colors ${
                isDark
                  ? 'bg-[#211918] border-rose-500/40 text-neutral-100'
                  : 'bg-[#fffaf9] border-rose-300 text-stone-900'
              }`}
            >
              {submittedQuestion && (
                <div className="border-b border-rose-500/20 pb-3.5">
                  <div className="text-xs font-bold text-rose-500 mb-1">
                    تعذّر إتمام الجواب للسؤال الحالي:
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold leading-relaxed">
                    السؤال: {submittedQuestion}
                  </h3>
                </div>
              )}

              <div
                data-testid="bayan-error-banner"
                className={`rounded-2xl border p-4 text-xs sm:text-sm font-bold flex items-start gap-2.5 ${
                  isDark
                    ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                <span className="leading-relaxed">
                  {requestError || 'تعذّر إتمام البحث الذكي حالياً؛ يرجى إعادة المحاولة.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-testid="bayan-retry-btn"
                  onClick={() => handleAskQuestion(undefined, submittedQuestion || questionInput)}
                  className="px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة المحاولة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRequestError(null);
                    setLocalFallback(null);
                    setFallbackFatwaDisclaimer(null);
                    setActiveAnswer(VERIFIED_BAYAN_QA_BANK[0]);
                  }}
                  className={`px-4 py-2.5 rounded-2xl border text-xs font-bold cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/15 text-neutral-200 hover:bg-white/10'
                      : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  العودة للمسائل المحققة
                </button>
              </div>

              {fallbackFatwaDisclaimer && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5 ${
                    isDark
                      ? 'bg-amber-950/40 border-amber-500/45 text-amber-200'
                      : 'bg-amber-50 border-amber-400 text-amber-950'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>{fallbackFatwaDisclaimer}</span>
                </div>
              )}

              {localFallback && (
                <div
                  data-testid="bayan-local-fallback"
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isDark
                      ? 'bg-black/35 border-amber-500/30 text-neutral-100'
                      : 'bg-stone-50 border-amber-300 text-stone-900'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                    <Library className="w-4 h-4 shrink-0" />
                    <span>نتائج محلية موثّقة من كتب التطبيق وموسوعة الحديث ومشروع تنزيل</span>
                  </div>

                  {(localFallback.quranMatches?.length || 0) > 0 && (
                    <div className="space-y-1.5">
                      {localFallback.quranMatches!.map((q) => (
                        <a
                          key={`${q.surahNumber}:${q.ayahNumber}`}
                          href={q.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`block p-3 rounded-xl border text-xs space-y-1 ${
                            isDark
                              ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-100'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          }`}
                        >
                          <div className="font-extrabold">
                            {q.surahNameAr} — الآية {q.ayahNumber} (Tanzil CC BY 3.0)
                          </div>
                          <p data-quran-preserve="true" dir="rtl" className="leading-loose">﴿ {q.textUthmani} ﴾</p>
                        </a>
                      ))}
                    </div>
                  )}

                  {(localFallback.libraryMatches?.length || 0) > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {localFallback.libraryMatches!.slice(0, 6).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            if (onOpenLibraryBook) onOpenLibraryBook(b.id);
                            else window.location.assign(b.cardPath);
                          }}
                          className={`p-3 rounded-xl border text-start text-xs transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-white/5 border-white/10 hover:border-amber-500/40'
                              : 'bg-white border-stone-200 hover:border-amber-400'
                          }`}
                        >
                          <div data-arabic-exempt="true" className="font-extrabold truncate">{b.title}</div>
                          <div className="text-[11px] opacity-75 mt-0.5">
                            <span data-arabic-exempt="true">{b.authorName}</span> · <span>{b.categoryLabelAr}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {(localFallback.hadithMatches?.length || 0) > 0 && (
                    <div className="space-y-1.5">
                      {localFallback.hadithMatches!.slice(0, 4).map((h, i) => (
                        <div
                          key={`${h.bookId}-${h.idInBook}-${i}`}
                          className={`p-3 rounded-xl border text-xs space-y-1 ${
                            isDark ? 'bg-white/5 border-white/10' : 'bg-white border-stone-200'
                          }`}
                        >
                          <div className="font-extrabold text-amber-600 dark:text-amber-400">
                            <span data-arabic-exempt="true">{h.bookTitleAr}</span> — حديث {h.idInBook}
                            {h.gradeLabel ? ` (${h.gradeLabel})` : ''}
                          </div>
                          <p data-arabic-exempt="true" dir="rtl" className="leading-relaxed">{h.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {(localFallback.libraryMatches?.length || 0) === 0 &&
                    (localFallback.hadithMatches?.length || 0) === 0 &&
                    (localFallback.quranMatches?.length || 0) === 0 && (
                      <p className="text-xs opacity-80">
                        لم أجد ذلك في المصادر المعتمدة المتاحة هنا. جرّب صياغة أبسط أو ابحث باسم الكتاب أو المؤلف.
                      </p>
                    )}
                </div>
              )}
            </div>
          ) : (
            <div
              data-testid="bayan-answer-card"
              className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-5 transition-colors ${
                isDark
                  ? 'bg-gradient-to-br from-[#211d18] via-[#1b1815] to-[#151310] border-amber-500/35 text-neutral-100'
                  : 'bg-gradient-to-br from-[#fffdf9] via-[#faf5e8] to-[#f4ecda] border-amber-500/45 text-stone-900'
              }`}
            >
              {/* Question Header & Category Metadata */}
              <div className="border-b border-amber-500/20 pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div
                    className={`flex items-center gap-2 font-bold ${
                      isDark ? 'text-amber-300' : 'text-amber-900'
                    }`}
                  >
                    <span>التصنيف: {activeAnswer.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeAnswer.hasReliableAnswer
                        ? 'إجابة محققة وموثقة'
                        : 'تنبيه منهجي (توقف لعدم ثبوت نص خاص)'}
                    </span>
                  </div>
                </div>

                <h3
                  data-testid="bayan-active-question"
                  className="text-base sm:text-lg font-extrabold leading-relaxed"
                >
                  السؤال: {activeAnswer.question}
                </h3>

              {activeAnswer.isPersonalFatwa && (
                <div
                  data-testid="bayan-fatwa-disclaimer"
                  className={`mt-2 p-3.5 rounded-2xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                    isDark
                      ? 'bg-amber-950/45 border-amber-500/45 text-amber-200'
                      : 'bg-amber-50 border-amber-400 text-amber-950'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <strong className="block mb-0.5">تنبيه مهم — ليس فتوى شرعية:</strong>
                    <span>{activeAnswer.fatwaDisclaimer || localizedFatwaDisclaimer}</span>
                  </div>
                </div>
              )}
            </div>

            {/* 1. الجواب المختصر */}
            <div
              data-testid="bayan-short-answer-box"
              className={`p-4 rounded-2xl border space-y-2 ${
                activeAnswer.hasReliableAnswer
                  ? isDark
                    ? 'bg-black/35 border-white/10'
                    : 'bg-white/90 border-stone-200/90'
                  : isDark
                  ? 'bg-amber-950/30 border-amber-500/40'
                  : 'bg-amber-50 border-amber-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {activeAnswer.hasReliableAnswer ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <h4
                  className={`text-xs sm:text-sm font-extrabold ${
                    isDark ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  الجواب المختصر
                </h4>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed font-medium">
                {activeAnswer.shortAnswer}
              </p>
            </div>

            {/* 2. الدليل (آية قرآنية أو حديث صحيح) */}
            <div
              data-testid="bayan-evidence-box"
              className={`p-4 rounded-2xl border space-y-2 ${
                isDark
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-neutral-100'
                  : 'bg-emerald-50/70 border-emerald-300/80 text-stone-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
                <h4
                  className={`text-xs sm:text-sm font-extrabold ${
                    isDark ? 'text-emerald-300' : 'text-emerald-900'
                  }`}
                >
                  الدليل من القرآن الكريم أو السنة الصحيحة
                </h4>
              </div>
              <p
                data-quran-preserve="true"
                className="text-xs sm:text-sm leading-loose font-semibold"
              >
                {activeAnswer.evidence}
              </p>
            </div>

            {/* 3. بيان الخلاف المعتبر بين العلماء (إن وجد — دون مطالبة المستخدم باختيار مذهب) */}
            {activeAnswer.scholarlyDifference && (
              <div
                data-testid="bayan-difference-box"
                className={`p-4 rounded-2xl border space-y-2 ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/30 text-neutral-200'
                    : 'bg-amber-50/80 border-amber-300 text-stone-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-500 shrink-0" />
                  <h4
                    className={`text-xs sm:text-sm font-extrabold ${
                      isDark ? 'text-amber-300' : 'text-amber-900'
                    }`}
                  >
                    بيان الخلاف الفقهي المعتبر بين أهل العلم
                  </h4>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">
                  {activeAnswer.scholarlyDifference}
                </p>
              </div>
            )}

            {/* 4. المصدر (روابط مباشرة للمصادر الموثوقة مثل الدرر السنية وإسلام ويب) */}
            <div
              data-testid="bayan-sources-box"
              className={`p-4 rounded-2xl border space-y-3 ${
                isDark
                  ? 'bg-black/40 border-white/10'
                  : 'bg-white/90 border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <h4
                    className={`text-xs sm:text-sm font-extrabold ${
                      isDark ? 'text-amber-300' : 'text-amber-900'
                    }`}
                  >
                    المصدر والتوثيق العلمي
                  </h4>
                </div>
                <span
                  className={`text-[11px] ${
                    isDark ? 'text-neutral-400' : 'text-stone-500'
                  }`}
                >
                  مصادر فعلية موثّقة من المكتبة المحلية وموسوعة الحديث ومشروع تنزيل
                </span>
              </div>

              {activeAnswer.sources.length === 0 ? (
                <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
                  لم تُثبت مصادر مطابقة لهذا النص ضمن المصادر المعتمدة المتاحة هنا.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeAnswer.sources.map((src, idx) => {
                    const isInternalBook = Boolean(src.bookId);
                    if (isInternalBook) {
                      return (
                        <button
                          key={`${src.bookId}-${idx}`}
                          type="button"
                          onClick={() => {
                            if (onOpenLibraryBook && src.bookId) {
                              onOpenLibraryBook(src.bookId);
                            } else if (src.cardPath) {
                              window.location.assign(src.cardPath);
                            }
                          }}
                          data-testid={`bayan-source-link-${idx}`}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold text-right transition-all cursor-pointer ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-amber-200 hover:border-amber-500/40 hover:bg-white/10'
                              : 'bg-stone-50 border-stone-200 text-amber-950 hover:border-amber-400 hover:bg-amber-50/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] text-amber-500 font-extrabold">
                              {src.siteName}
                            </div>
                            <div className="truncate mt-0.5">{src.title}</div>
                            <div className="text-[10px] opacity-75 mt-0.5">فتح بطاقة الكتاب داخل التطبيق</div>
                          </div>
                          <Library className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        </button>
                      );
                    }
                    const isExternal = /^https?:\/\//i.test(src.url);
                    return (
                      <a
                        key={`${src.url}-${idx}`}
                        href={src.url}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        data-testid={`bayan-source-link-${idx}`}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold transition-all ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-amber-200 hover:border-amber-500/40 hover:bg-white/10'
                            : 'bg-stone-50 border-stone-200 text-amber-950 hover:border-amber-400 hover:bg-amber-50/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-amber-500 font-extrabold">
                            {src.siteName}
                            {src.license ? ` · ${src.license}` : ''}
                          </div>
                          <div className="truncate mt-0.5">{src.title}</div>
                          {src.attribution && (
                            <div className="text-[10px] opacity-75 truncate mt-0.5">{src.attribution}</div>
                          )}
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          )}

          {/* Open-Licensed Verified Source Registry (سجل المصادر والتراخيص المفتوحة) */}
          <div
            data-testid="bayan-source-registry"
            className={`rounded-3xl border p-4 sm:p-5 shadow-md transition-colors ${
              isDark
                ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
                : 'bg-[#fdfcf8] border-stone-300/80 text-stone-900'
            }`}
          >
            <button
              type="button"
              onClick={() => setShowSourceRegistry((prev) => !prev)}
              className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-extrabold">
                    سجل المصادر المعتمدة والتراخيص المفتوحة ({localizedSourceRegistry.length} مصادر)
                  </div>
                  <div className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
                    المكتبة المحلية (571 كتاباً)، موسوعة الحديث المفتوحة، مشروع تنزيل (CC BY 3.0)، وسجل Sanadset (CC BY 4.0)
                  </div>
                </div>
              </div>
              {showSourceRegistry ? (
                <ChevronUp className="w-4 h-4 shrink-0 opacity-75" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0 opacity-75" />
              )}
            </button>

            {showSourceRegistry && (
              <div className="mt-4 space-y-2.5 border-t border-amber-500/15 pt-3.5">
                {localizedSourceRegistry.map((src) => {
                  const isExternal = /^https?:\/\//i.test(src.url);
                  return (
                    <div
                      key={src.id}
                      className={`p-3 rounded-2xl border text-xs space-y-1 ${
                        isDark
                          ? 'bg-black/35 border-white/10'
                          : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold">{src.name}</span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${
                            src.status === 'registered-not-bundled'
                              ? isDark
                                ? 'bg-amber-950/30 border-amber-500/35 text-amber-300'
                                : 'bg-amber-50 border-amber-300 text-amber-900'
                              : isDark
                              ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          }`}
                        >
                          {src.statusLabel}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-85">
                        <strong>الترخيص:</strong> {src.license}
                      </div>
                      <div className="text-[11px] opacity-85 leading-relaxed">
                        <strong>الإسناد:</strong> {src.attribution}
                      </div>
                      {src.note && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-300 leading-relaxed">
                          {src.note}
                        </div>
                      )}
                      {isExternal && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline pt-0.5"
                        >
                          <span>{src.url}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right/Secondary Column: Curated Verified Questions + Saved Question History (5 cols on desktop) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Curated Verified Questions in Selected Category */}
          <div
            className={`rounded-3xl border p-5 shadow-lg space-y-3 ${
              isDark
                ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
                : 'bg-[#fdfcf8] border-stone-300/80 text-stone-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-extrabold">
                مسائل شرعية محققة ({selectedCategory === 'all' ? 'جميع التصنيفات' : selectedCategory})
              </h3>
              <span
                className={`text-[11px] ${
                  isDark ? 'text-neutral-400' : 'text-stone-500'
                }`}
              >
                {formatLocalizedUnitCount(displayedBankQuestions.length, 'topic', language)}
              </span>
            </div>

            {isNewQuestionOutsideBank && (
              <div
                className={`rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${
                  isDark
                    ? 'bg-amber-950/25 border-amber-500/30 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                سؤالك جديد وغير مدرج في المسائل الجاهزة — اضغط «عرض البيان» أو Enter للتحقق منه مباشرة من المصادر المعتمدة.
              </div>
            )}

            <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
              {displayedBankQuestions.map((item) => {
                const isCurrent = activeAnswer?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectVerifiedQuestion(item)}
                    data-testid={`bayan-bank-question-${item.id}`}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex flex-col gap-1 ${
                      isCurrent
                        ? isDark
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                          : 'bg-amber-50 border-amber-500 text-amber-950'
                        : isDark
                        ? 'bg-black/30 border-white/10 text-neutral-200 hover:border-amber-500/30'
                        : 'bg-stone-50 border-stone-200 text-stone-800 hover:border-amber-400'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-amber-500">
                      {item.category}
                    </div>
                    <div className="text-xs font-extrabold leading-relaxed">
                      {item.question}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved History of Previous Questions (سجل الأسئلة السابقة وإمكانية الرجوع إليها) */}
          <div
            data-testid="bayan-history-panel"
            className={`rounded-3xl border p-5 shadow-lg space-y-3 ${
              isDark
                ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
                : 'bg-[#fdfcf8] border-stone-300/80 text-stone-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs sm:text-sm font-extrabold">
                  سجل الأسئلة السابقة ({historyItems.length})
                </h3>
              </div>

              {historyItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  data-testid="bayan-clear-history-btn"
                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    isDark
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-300 hover:bg-rose-500/25'
                      : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح السجل</span>
                </button>
              )}
            </div>

            {historyItems.length === 0 ? (
              <p
                className={`text-xs py-4 text-center ${
                  isDark ? 'text-neutral-400' : 'text-stone-500'
                }`}
              >
                لم تقم باستعراض أو طرح أسئلة بعد. سيُحفظ سجل أسئلتك هنا للرجوع إليها في أي وقت.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pl-1">
                {historyItems.map((hist) => (
                  <div
                    key={hist.id}
                    data-testid="bayan-history-item"
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                      activeAnswer?.question === hist.question
                        ? isDark
                          ? 'bg-amber-500/15 border-amber-500/40'
                          : 'bg-amber-50/80 border-amber-400'
                        : isDark
                        ? 'bg-black/30 border-white/10'
                        : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setRequestError(null);
                        setLocalFallback(null);
                        setFallbackFatwaDisclaimer(null);
                        setSubmittedQuestion(hist.question);
                        setActiveAnswer(hist);
                      }}
                      className="flex-1 text-right min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-500 font-bold">
                        <span>{hist.category}</span>
                        {hist.askedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 opacity-80">
                              <Clock className="w-2.5 h-2.5" />
                              {hist.askedAt}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        {hist.question}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveHistoryItem(hist.id)}
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100 text-rose-400 cursor-pointer shrink-0"
                      title="حذف من السجل"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlBayanSection;
