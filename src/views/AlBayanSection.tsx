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
  X
} from 'lucide-react';
import { AlBayanLogo } from '../components/AlBayanLogo';
import { Theme } from '../types';
import {
  BayanCategory,
  BayanAnswerItem,
  BAYAN_CATEGORIES,
  VERIFIED_BAYAN_QA_BANK,
  findVerifiedBayanMatch,
  buildOfficialSearchSources
} from '../data/alBayanData';

interface AlBayanSectionProps {
  theme: Theme;
}

const BAYAN_HISTORY_STORAGE_KEY = 'turjuman_albayan_history_v1';
const BAYAN_CLIENT_TIMEOUT_MS = 32_000;

export const AlBayanSection: React.FC<AlBayanSectionProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  // Selected category filter ('all' or one of the 7 required categories)
  const [selectedCategory, setSelectedCategory] = useState<BayanCategory | 'all'>('all');

  // Direct search & question box state
  const [questionInput, setQuestionInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Currently displayed structured answer card
  const [activeAnswer, setActiveAnswer] = useState<BayanAnswerItem>(() => VERIFIED_BAYAN_QA_BANK[0]);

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

  // Filtered verified questions bank by category & search query
  const filteredBankQuestions = useMemo(() => {
    const cleanQuery = questionInput.trim();
    return VERIFIED_BAYAN_QA_BANK.filter((item) => {
      const matchesCat =
        selectedCategory === 'all' || item.category === selectedCategory;
      if (!cleanQuery) return matchesCat;
      const matchesText =
        item.question.includes(cleanQuery) ||
        item.shortAnswer.includes(cleanQuery) ||
        item.keywords.some((k) => k.includes(cleanQuery) || cleanQuery.includes(k));
      return matchesCat && matchesText;
    });
  }, [selectedCategory, questionInput]);

  // Select a verified question card directly
  const handleSelectVerifiedQuestion = (item: BayanAnswerItem) => {
    setRequestError(null);
    setActiveAnswer(item);
    saveToHistory(item);
  };

  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsSubmitting(false);
    setRequestError(null);
  };

  // Submit a direct question in the search/question input
  const handleAskQuestion = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanQ = questionInput.trim();
    if (!cleanQ) return;

    // Abort any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setRequestError(null);
    setIsSubmitting(true);

    // 1. Check verified curated database first for instant, 100% documented answer
    const localMatch = findVerifiedBayanMatch(cleanQ, selectedCategory);
    if (localMatch) {
      setActiveAnswer(localMatch);
      saveToHistory(localMatch);
      setIsSubmitting(false);
      return;
    }

    // 2. Query server-side /api/bayan/ask endpoint with AbortController & 32s safety timeout
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOutLocally = false;
    const timeoutId = setTimeout(() => {
      timedOutLocally = true;
      controller.abort();
    }, BAYAN_CLIENT_TIMEOUT_MS);

    try {
      const response = await fetch('/api/bayan/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: cleanQ,
          category: selectedCategory === 'all' ? undefined : selectedCategory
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
          sources:
            Array.isArray(data.answer.sources) && data.answer.sources.length > 0
              ? data.answer.sources
              : buildOfficialSearchSources(cleanQ),
          hasReliableAnswer: Boolean(data.answer.hasReliableAnswer)
        };
        setActiveAnswer(serverItem);
        saveToHistory(serverItem);
        return;
      }

      setRequestError(data?.error || 'تعذّر الرد الآن، حاول مرة أخرى');
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort && !timedOutLocally) {
        // User explicitly cancelled the request
        return;
      }
      setRequestError('تعذّر الرد الآن، حاول مرة أخرى');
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
    <div className="space-y-5 animate-fade-in" dir="rtl">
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
              <Search className="w-4 h-4 text-amber-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="bayan-question-input"
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                data-testid="bayan-question-input"
                placeholder="اكتب سؤالك الشرعي هنا... (مثال: ما هي أقسام التوحيد؟ أو ما حكم جمع الصلاة للمسافر؟)"
                className={`w-full rounded-2xl border pr-10 pl-4 py-3 text-xs sm:text-sm font-semibold focus:outline-none transition-colors ${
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
                <span>جاري البحث داخل كتب التطبيق ومسائله الموثّقة (بحد أقصى ٣٠ ثانية)...</span>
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

          {requestError && !isSubmitting && (
            <div
              data-testid="bayan-error-banner"
              className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{requestError}</span>
              </div>
              <button
                type="button"
                onClick={() => setRequestError(null)}
                className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Main Layout: Active Structured Answer Card + Verified Questions & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Structured Answer Card (7 cols on desktop) */}
        <div className="lg:col-span-7 space-y-4">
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
                  روابط رسمية مباشرة للاستزادة دون نسخ للمحتوى
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeAnswer.sources.map((src, idx) => (
                  <a
                    key={`${src.url}-${idx}`}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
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
                      </div>
                      <div className="truncate mt-0.5">{src.title}</div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  </a>
                ))}
              </div>
            </div>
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
                {filteredBankQuestions.length} مسألة
              </span>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
              {filteredBankQuestions.map((item) => {
                const isCurrent = activeAnswer.id === item.id;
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
                      activeAnswer.question === hist.question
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
                      onClick={() => setActiveAnswer(hist)}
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
