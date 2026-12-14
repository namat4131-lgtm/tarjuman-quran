import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Library,
  Loader2,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  X,
  RotateCcw
} from 'lucide-react';
import { Theme, Language } from '../types';
import { getLanguageDir } from '../utils/i18n';
import { AiHadithSearchResult, AiHadithVerdictStatus } from '../data/hadithEncyclopediaTypes';
import { IslamicOrnament } from './IslamicIcons';
import { apiUrl } from '../utils/apiBase';

interface HadithAiSearchTabProps {
  theme: Theme;
  language?: Language;
  fontScale: number;
  isOnline: boolean;
  initialQuery?: string;
  onOpenBook?: (bookId: string) => void;
  onOpenLibraryBook?: (bookId: string) => void;
}

const SAMPLE_QUERIES = [
  'إنما الأعمال بالنيات',
  'شرح الأربعين النووية',
  'ابن تيمية',
  'من كذب علي متعمدا',
  'آية الكرسي'
];

function getVerdictStyle(status: AiHadithVerdictStatus): {
  bg: string;
  text: string;
  border: string;
  isStrong: boolean;
} {
  switch (status) {
    case 'صحيح':
      return { bg: '#0BA846', text: '#FFFFFF', border: '#0BA846', isStrong: true };
    case 'حسن':
      return { bg: '#0B74F5', text: '#FFFFFF', border: '#0B74F5', isStrong: true };
    case 'مختلف في صحته':
      return { bg: '#D97706', text: '#FFFFFF', border: '#D97706', isStrong: false };
    case 'ضعيف':
      return { bg: '#EA580C', text: '#FFFFFF', border: '#EA580C', isStrong: false };
    case 'ضعيف جداً':
      return { bg: '#DC2626', text: '#FFFFFF', border: '#DC2626', isStrong: false };
    case 'موضوع':
    case 'مكذوب':
      return { bg: '#991B1B', text: '#FFFFFF', border: '#991B1B', isStrong: false };
    case 'لم يُعثر عليه في المصادر المفهرسة':
    case 'لا تتوفر معلومات كافية للحكم على الحديث':
    default:
      return { bg: '#475569', text: '#FFFFFF', border: '#475569', isStrong: false };
  }
}

export const HadithAiSearchTab: React.FC<HadithAiSearchTabProps> = ({
  theme,
  language = 'ar',
  fontScale,
  isOnline,
  initialQuery,
  onOpenBook,
  onOpenLibraryBook
}) => {
  const isDark = theme === 'dark';
  const [query, setQuery] = useState(initialQuery || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AiHadithSearchResult | null>(null);
  const [fallbackMatches, setFallbackMatches] = useState<
    AiHadithSearchResult['directLibraryMatches']
  >([]);
  const [fallbackLibraryBooks, setFallbackLibraryBooks] = useState<
    NonNullable<AiHadithSearchResult['libraryBookMatches']>
  >([]);
  const [fallbackQuranMatches, setFallbackQuranMatches] = useState<
    NonNullable<AiHadithSearchResult['quranMatches']>
  >([]);
  const [fallbackSuggestions, setFallbackSuggestions] = useState<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const autoRanInitialRef = useRef<string>('');

  useEffect(() => {
    const cleanInit = (initialQuery || '').trim();
    if (cleanInit.length >= 2 && autoRanInitialRef.current !== cleanInit) {
      autoRanInitialRef.current = cleanInit;
      setQuery(cleanInit);
      void runSearch(cleanInit);
    }
  }, [initialQuery]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const cancelSearch = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  };

  const openLibraryBookCard = (bookId: string, cardPath: string) => {
    if (onOpenLibraryBook) {
      onOpenLibraryBook(bookId);
    } else {
      window.location.assign(cardPath);
    }
  };

  const runSearch = async (targetQuery?: string) => {
    const q = (targetQuery ?? query).trim();
    if (q.length < 2) {
      setErrorMsg('يرجى كتابة نص حديث أو عنوان كتاب أو اسم مؤلف (حرفين على الأقل).');
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setQuery(q);
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setFallbackMatches([]);
    setFallbackLibraryBooks([]);
    setFallbackQuranMatches([]);
    setFallbackSuggestions([]);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOutLocally = false;
    const timeoutId = setTimeout(() => {
      timedOutLocally = true;
      controller.abort();
    }, 50_000);

    try {
      const res = await fetch(apiUrl('/api/hadith/ai-search'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ query: q, language })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setErrorMsg(
          data?.error ||
            'الشرح الذكي غير متاح مؤقتاً، حاول مجدداً بعد قليل. تم عرض النتائج المحلية المتاحة أدناه.'
        );
        if (Array.isArray(data?.directLibraryMatches)) {
          setFallbackMatches(data.directLibraryMatches);
        }
        if (Array.isArray(data?.libraryBookMatches)) {
          setFallbackLibraryBooks(data.libraryBookMatches);
        }
        if (Array.isArray(data?.quranMatches)) {
          setFallbackQuranMatches(data.quranMatches);
        }
        if (Array.isArray(data?.suggestions)) {
          setFallbackSuggestions(data.suggestions);
        }
        setResult(null);
        return;
      }
      setResult(data.result as AiHadithSearchResult);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort && !timedOutLocally) {
        return;
      }
      setErrorMsg(
        timedOutLocally
          ? 'انتهت مهلة الرد من خدمة الذكاء الاصطناعي، حاول مجدداً. تم عرض النتائج المحلية المتاحة أدناه.'
          : 'تعذّر الاتصال بخدمة الشرح الذكي حالياً؛ تم عرض النتائج المحلية المتاحة أدناه.'
      );
      setResult(null);
      try {
        const localRes = await fetch(
          apiUrl(`/api/library/smart-search?q=${encodeURIComponent(q)}&lang=${encodeURIComponent(language)}`)
        );
        const localData = await localRes.json().catch(() => null);
        if (localRes.ok && localData?.ok) {
          setFallbackMatches(localData.hadithMatches || []);
          setFallbackLibraryBooks(localData.libraryMatches || []);
          setFallbackQuranMatches(localData.quranMatches || []);
          setFallbackSuggestions(localData.suggestions || SAMPLE_QUERIES);
        }
      } catch {
        setFallbackSuggestions(SAMPLE_QUERIES);
      }
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoading(false);
    }
  };

  const bodyFontPx = Math.round(14 * fontScale);

  return (
    <div className="space-y-5" dir={getLanguageDir(language)}>
      {/* Offline Warning Banner */}
      {!isOnline && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            isDark
              ? 'bg-amber-950/40 border-amber-500/40 text-amber-100'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
          <div className="text-xs sm:text-sm leading-relaxed">
            <strong>أنت في وضع عدم الاتصال بالإنترنت:</strong> خدمة البحث الذكي بالذكاء الاصطناعي والتخريج السحابي تحتاج اتصالاً بالإنترنت. تبقى الكتب التي قمت بتحميلها محلياً وقسم علوم الحديث وموسوعة الرواة تعمل بكفاءة تامة دون إنترنت.
          </div>
        </div>
      )}

      {/* Search Card */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
          isDark
            ? 'bg-[#171918] border-emerald-700/30 text-neutral-100'
            : 'bg-[#FFFDF9] border-[#E4DEC9] text-stone-900 shadow-xs'
        }`}
      >
        <div>
          <h2 className="text-lg sm:text-xl font-black">
            البحث الذكي والتحقق من الأحاديث بالذكاء الاصطناعي
          </h2>
          <p className="text-xs sm:text-sm opacity-80 mt-1 leading-relaxed">
            اكتب نص الحديث أو جزءاً منه أو معناه، ليقوم النظام بفحصه في الفهرس الحديثي المفتوح وتحليله علمياً للإجابة عن وجوده ومصادره وأرقامه وطرقه ودرجته وأقوال العلماء فيه واختلاف ألفاظه وشواهده.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="space-y-3"
        >
          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!loading && query.trim().length >= 2) {
                  runSearch();
                }
              }
            }}
            placeholder="مثال: اكتب نص الحديث كاملاً أو جملة منه مثل «إنما الأعمال بالنيات» أو «شرح الأربعين النووية»..."
            className={`w-full p-3.5 rounded-xl border text-sm leading-relaxed outline-none resize-y ${
              isDark
                ? 'bg-[#12110f] border-white/15 text-white placeholder:text-neutral-500 focus:border-amber-500'
                : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-amber-600'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold opacity-70">أمثلة سريعة:</span>
              {SAMPLE_QUERIES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => runSearch(sample)}
                  disabled={loading}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-amber-50'
                  }`}
                >
                  {sample.length > 32 ? `${sample.slice(0, 32)}...` : sample}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl text-sm font-black bg-[var(--he-primary)] text-white hover:bg-[var(--he-primary-dark)] disabled:opacity-50 transition-colors flex items-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارٍ البحث والتحقيق...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>تحقق وابحث الآن</span>
                  </>
                )}
              </button>
              {loading && (
                <button
                  type="button"
                  onClick={cancelSearch}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition-colors ${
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

          {loading && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-amber-950/25 border-amber-500/35 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-amber-500" />
                <span>جارٍ البحث داخل المكتبة المحلية (571 كتاباً) وموسوعة الحديث ومشروع تنزيل (بحد أقصى ٤٨ ثانية)...</span>
              </div>
              <button
                type="button"
                onClick={cancelSearch}
                className="underline font-bold shrink-0 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          )}
        </form>

        {/* Scholarly Rule Banner */}
        <div
          className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
            isDark
              ? 'bg-[#141210] border-white/10 text-neutral-300'
              : 'bg-[#fbf7ef] border-amber-200 text-stone-700'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <div>
            <strong>ضوابط الأمانة العلمية:</strong> لا يُحكم على أي حديث بأنه «مكذوب» أو «موضوع» لمجرد عدم العثور عليه في المصادر المفهرسة، ويُفرّق بدقة بين «لم يُعثر عليه في المصادر المفهرسة» وبين «موضوع/مكذوب» الثابت عن أئمة الحديث، كما يُنسب كل حكم لصاحبه ومصدره دون تخمين.
          </div>
        </div>
      </div>

      {/* Error Message with Retry */}
      {errorMsg && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 text-sm flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          {query.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => runSearch()}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          )}
        </div>
      )}

      {/* Deterministic Local Matches Fallback if AI errored/degraded */}
      {!result &&
        (fallbackLibraryBooks.length > 0 ||
          fallbackMatches.length > 0 ||
          fallbackQuranMatches.length > 0 ||
          fallbackSuggestions.length > 0) && (
          <div
            className={`rounded-2xl border p-4 space-y-4 ${
              isDark ? 'bg-[#1a1815] border-white/10' : 'bg-white border-stone-200'
            }`}
          >
            {fallbackLibraryBooks.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-black flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <Library className="w-4 h-4" />
                  <span>كتب مطابقة في المكتبة الإسلامية ({fallbackLibraryBooks.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {fallbackLibraryBooks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => openLibraryBookCard(b.id, b.cardPath)}
                      className={`p-3 rounded-xl border text-xs text-right space-y-1 transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#141210] border-white/10 hover:border-amber-500/40'
                          : 'bg-[#fbf8f2] border-stone-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="font-extrabold">{b.title}</div>
                      <div className="text-[11px] opacity-80">
                        المؤلف: {b.authorName} · {b.categoryLabelAr}
                      </div>
                      <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        فتح بطاقة الكتاب ←
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {fallbackMatches.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-black">مطابقات نصية مباشرة من موسوعة الحديث المحلية</h3>
                <div className="space-y-2">
                  {fallbackMatches.map((m, idx) => (
                    <div
                      key={`${m.bookId}-${m.idInBook}-${idx}`}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        isDark ? 'bg-[#141210] border-white/10' : 'bg-[#fbf8f2] border-stone-200'
                      }`}
                    >
                      <div className="font-extrabold text-amber-600 dark:text-amber-400">
                        {m.bookTitleAr} — حديث {m.idInBook} ({m.chapterTitleAr})
                        {m.gradeLabel ? ` · ${m.gradeLabel}` : ''}
                      </div>
                      <p className="leading-relaxed">{m.excerpt}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {fallbackQuranMatches.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                  آيات قرآنية مطابقة (مشروع تنزيل — CC BY 3.0)
                </h3>
                {fallbackQuranMatches.map((q) => (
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
                    <div className="font-extrabold flex items-center justify-between gap-2">
                      <span>
                        {q.surahNameAr} — الآية {q.ayahNumber}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                    <p className="leading-loose">﴿ {q.textUthmani} ﴾</p>
                    <div className="text-[10px] opacity-80">{q.attribution}</div>
                  </a>
                ))}
              </div>
            )}

            {fallbackLibraryBooks.length === 0 &&
              fallbackMatches.length === 0 &&
              fallbackQuranMatches.length === 0 && (
                <div className="space-y-2.5 text-xs">
                  <p className="font-bold opacity-85">
                    لم يُعثر على نتائج مطابقة في المصادر المحلية. جرّب أحد المقترحات التالية:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(fallbackSuggestions.length > 0 ? fallbackSuggestions : SAMPLE_QUERIES).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => runSearch(s)}
                        className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                          isDark
                            ? 'bg-white/5 border-white/15 hover:border-amber-500/40'
                            : 'bg-stone-50 border-stone-300 hover:border-amber-400'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}

      {/* Structured 9-Point AI Analysis Result */}
      {result && (
        <div className="space-y-4" style={{ fontSize: `${bodyFontPx}px` }}>
          {/* Verdict Banner */}
          {(() => {
            const st = getVerdictStyle(result.verdictStatus);
            return (
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDark ? 'bg-[#1a1815] border-white/15' : 'bg-white border-stone-200 shadow-xs'
                }`}
              >
                <div
                  className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2"
                  style={{ backgroundColor: st.bg, color: st.text }}
                >
                  <div className="flex items-center gap-2">
                    {st.isStrong ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                    )}
                    <span className="text-sm sm:text-base font-black">
                      الحالة والدرجة: {result.verdictStatus}
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-black/20">
                    {result.foundInIndexedSources
                      ? 'ثابت الوجود في المصادر المفهرسة'
                      : 'غير ظاهر في المصادر المفهرسة حالياً'}
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Q1 & Q2: Existence & Where it appears */}
                  <div>
                    <h3 className="text-xs font-black text-amber-600 dark:text-amber-400 mb-1">
                      ١ و٢. هل الحديث موجود في المصادر المعتمدة وأين ورد؟
                    </h3>
                    <p className="leading-relaxed font-semibold">{result.presenceSummary}</p>
                  </div>

                  {/* Q3 & Q4: Books & Documented Numbers */}
                  <div>
                    <h3 className="text-xs font-black text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" />
                      <span>٣ و٤. الكتب التي أخرجته وأرقامه الموثقة</span>
                    </h3>
                    {result.booksCited.length === 0 ? (
                      <p className="text-xs opacity-75">
                        لم تُثبت مصادر حديثية مفهرسة لهذا النص بعينه ضمن البيانات المتاحة.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {result.booksCited.map((b, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded-xl border ${
                              isDark
                                ? 'bg-[#141210] border-white/10'
                                : 'bg-[#fbf8f2] border-stone-200'
                            }`}
                          >
                            <div className="font-extrabold text-sm">{b.bookName}</div>
                            <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                              الرقم: {b.hadithNumber}
                            </div>
                            {b.chapterOrBab && (
                              <div className="text-xs opacity-80 mt-0.5">{b.chapterOrBab}</div>
                            )}
                            {b.note && <div className="text-xs opacity-75 mt-1">{b.note}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Q5: Chains & Isnad */}
                  <div
                    className={`p-3.5 rounded-xl border ${
                      isDark ? 'bg-[#141210] border-white/10' : 'bg-[#fcfaf5] border-stone-200'
                    }`}
                  >
                    <h3 className="text-xs font-black text-sky-600 dark:text-sky-400 mb-1 flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4" />
                      <span>٥. طرقه وأسانيده</span>
                    </h3>
                    <p className="leading-relaxed">{result.chainsSummary}</p>
                  </div>

                  {/* Q6 & Q7: Grade & Scholar Rulings */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <Scale className="w-4 h-4" />
                      <span>٦ و٧. درجته وأقوال العلماء الذين حكموا عليه</span>
                    </h3>
                    <p className="leading-relaxed">{result.gradeExplanation}</p>

                    {result.scholarsRulings.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                        {result.scholarsRulings.map((sr, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl border ${
                              isDark
                                ? 'bg-emerald-950/20 border-emerald-500/20'
                                : 'bg-emerald-50/50 border-emerald-200'
                            }`}
                          >
                            <div className="text-xs font-black">{sr.scholar}</div>
                            <p className="text-xs leading-relaxed mt-1">{sr.ruling}</p>
                            <div className="text-[11px] opacity-75 mt-1">المصدر: {sr.source}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Q8 & Q9: Wording Differences & Shawahid/Mutabaat */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isDark ? 'bg-[#141210] border-white/10' : 'bg-white border-stone-200'
                      }`}
                    >
                      <h3 className="text-xs font-black text-purple-700 dark:text-purple-400 mb-1">
                        ٨. اختلاف الألفاظ والروايات
                      </h3>
                      <p className="leading-relaxed">{result.wordingDifferences}</p>
                    </div>
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isDark ? 'bg-[#141210] border-white/10' : 'bg-white border-stone-200'
                      }`}
                    >
                      <h3 className="text-xs font-black text-teal-700 dark:text-teal-400 mb-1">
                        ٩. الشواهد والمتابعات
                      </h3>
                      <p className="leading-relaxed">{result.shawahidAndMutabaat}</p>
                    </div>
                  </div>

                  {/* Islamic Library Book Matches (571 Books) */}
                  {result.libraryBookMatches && result.libraryBookMatches.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                        <Library className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-black">
                          كتب مطابقة من المكتبة الإسلامية المحلية ({result.libraryBookMatches.length})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {result.libraryBookMatches.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => openLibraryBookCard(b.id, b.cardPath)}
                            className={`p-3 rounded-xl border text-xs text-right space-y-1 transition-colors cursor-pointer ${
                              isDark
                                ? 'bg-[#141210] border-white/10 hover:border-amber-500/40'
                                : 'bg-[#fbf7ef] border-amber-200/80 hover:border-amber-400'
                            }`}
                          >
                            <div className="font-extrabold">{b.title}</div>
                            <div className="text-[11px] opacity-80">
                              المؤلف: {b.authorName} · {b.categoryLabelAr}
                            </div>
                            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                              فتح بطاقة الكتاب ←
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tanzil Quran Matches (CC BY 3.0) */}
                  {result.quranMatches && result.quranMatches.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                        آيات قرآنية مطابقة (مشروع تنزيل Tanzil.net — CC BY 3.0)
                      </div>
                      {result.quranMatches.map((q) => (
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
                          <div className="font-extrabold flex items-center justify-between gap-2">
                            <span>
                              {q.surahNameAr} — الآية {q.ayahNumber}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </div>
                          <p className="leading-loose">﴿ {q.textUthmani} ﴾</p>
                          <div className="text-[10px] opacity-80">{q.attribution}</div>
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Direct Grounded Matches from Open-Licensed Hadith Library */}
                  {result.directLibraryMatches.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2 opacity-75">
                        <IslamicOrnament className="w-4 h-4 text-amber-500" />
                        <span className="text-xs font-black">
                          مطابقات مباشرة من موسوعة الحديث المفتوحة (AhmedBaset/hadith-json)
                        </span>
                      </div>
                      <div className="space-y-2">
                        {result.directLibraryMatches.map((m, idx) => (
                          <div
                            key={`${m.bookId}-${m.idInBook}-${idx}`}
                            className={`p-3 rounded-xl border text-xs space-y-1 ${
                              isDark
                                ? 'bg-[#141210] border-white/10'
                                : 'bg-[#fbf7ef] border-amber-200/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-amber-600 dark:text-amber-400">
                                {m.bookTitleAr} — حديث {m.idInBook} ({m.chapterTitleAr})
                                {m.gradeLabel ? ` · ${m.gradeLabel}` : ''}
                              </span>
                              {onOpenBook && (
                                <button
                                  type="button"
                                  onClick={() => onOpenBook(m.bookId)}
                                  className="underline font-bold cursor-pointer hover:text-amber-500"
                                >
                                  فتح الكتاب
                                </button>
                              )}
                            </div>
                            <p className="leading-relaxed">{m.excerpt}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Clear Empty State with Search Suggestions when nothing matched */}
                  {!result.foundInIndexedSources &&
                    result.directLibraryMatches.length === 0 &&
                    (!result.libraryBookMatches || result.libraryBookMatches.length === 0) &&
                    (!result.quranMatches || result.quranMatches.length === 0) && (
                      <div
                        className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                          isDark
                            ? 'bg-black/35 border-white/10 text-neutral-200'
                            : 'bg-stone-50 border-stone-200 text-stone-800'
                        }`}
                      >
                        <div className="font-extrabold">
                          لم يُعثر على نتائج مطابقة في المصادر المعتمدة المتاحة هنا. جرّب أحد المقترحات التالية:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(result.suggestions && result.suggestions.length > 0
                            ? result.suggestions
                            : SAMPLE_QUERIES
                          ).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => runSearch(s)}
                              className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                                isDark
                                  ? 'bg-white/5 border-white/15 hover:border-amber-500/40'
                                  : 'bg-white border-stone-300 hover:border-amber-400'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Caution Note */}
                  <div
                    className={`p-3 rounded-xl border text-xs leading-relaxed ${
                      isDark
                        ? 'bg-amber-950/20 border-amber-500/25 text-amber-200'
                        : 'bg-amber-50/70 border-amber-200 text-amber-950'
                    }`}
                  >
                    {result.cautionNote}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
