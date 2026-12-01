import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Quote,
  Scale,
  Search,
  ScrollText
} from 'lucide-react';
import { Theme } from '../types';
import {
  HADITH_SCIENCE_CATEGORIES,
  HADITH_SCIENCE_TERMS,
  HadithScienceCategoryId,
  HadithScienceTerm
} from '../data/hadithSciencesData';
import { normalizeHadithArabicSearch } from '../data/hadithEncyclopediaData';
import { IslamicOrnament } from './IslamicIcons';

interface HadithSciencesTabProps {
  theme: Theme;
  fontScale: number;
}

export const HadithSciencesTab: React.FC<HadithSciencesTabProps> = ({ theme, fontScale }) => {
  const isDark = theme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HadithScienceCategoryId>('all');
  const [expandedTermId, setExpandedTermId] = useState<string>(HADITH_SCIENCE_TERMS[0]?.id || '');

  const filteredTerms = useMemo(() => {
    const norm = normalizeHadithArabicSearch(searchQuery);
    return HADITH_SCIENCE_TERMS.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!norm) return true;
      const hay = normalizeHadithArabicSearch(
        `${item.term} ${item.categoryLabel} ${item.simpleDefinition} ${item.scientificDefinition} ${item.differenceFromSimilar} ${item.documentedExample.text}`
      );
      return hay.includes(norm);
    });
  }, [searchQuery, categoryFilter]);

  const bodyFontPx = Math.round(14 * fontScale);
  const quoteFontPx = Math.round(16 * fontScale);

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header Banner */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 ${
          isDark
            ? 'bg-[#171918] border-emerald-700/30 text-neutral-100'
            : 'bg-[#FFFDF9] border-[#E4DEC9] text-stone-900 shadow-xs'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black">
              موسوعة علوم الحديث والمصطلح ({HADITH_SCIENCE_TERMS.length} مصطلحاً علمياً)
            </h2>
            <p className="text-xs sm:text-sm opacity-80 mt-1 leading-relaxed">
              شرح علمي منهجي لجميع مصطلحات الحديث المعتمدة عند المحدثين: التعريف المبسط والعلمي، الشروط، كيفية المعرفة، المثال الموثق، الفروق الدقيقة، وأقوال الأئمة.
            </p>
          </div>
          <div
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
              isDark
                ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            المصادر: ابن الصلاح · ابن حجر · السيوطي · السخاوي
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مصطلح حديثي (مثل: الصحيح لذاته، المعلل، المدلس، الشاذ، المتواتر، الشاهد)..."
              className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-sm outline-none transition-colors ${
                isDark
                  ? 'bg-[#12110f] border-white/15 text-white placeholder:text-neutral-500 focus:border-amber-500'
                  : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-amber-600'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-[var(--he-primary)] text-white'
                  : isDark
                  ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                  : 'bg-[var(--he-surface-alt)] text-stone-700 hover:opacity-90'
              }`}
            >
              جميع الأقسام ({HADITH_SCIENCE_TERMS.length})
            </button>
            {HADITH_SCIENCE_CATEGORIES.map((cat) => {
              const count = HADITH_SCIENCE_TERMS.filter((t) => t.category === cat.id).length;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  style={active ? { backgroundColor: cat.accentHex, color: '#ffffff' } : undefined}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    active
                      ? ''
                      : isDark
                      ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Geometric Divider */}
      <div className="flex items-center gap-3 px-2 opacity-60">
        <div className={`h-px flex-1 ${isDark ? 'bg-amber-500/30' : 'bg-amber-600/30'}`} />
        <IslamicOrnament className="w-5 h-5 text-amber-500" />
        <span className="text-xs font-bold">
          النتائج المعروضة: {filteredTerms.length} من {HADITH_SCIENCE_TERMS.length}
        </span>
        <IslamicOrnament className="w-5 h-5 text-amber-500" />
        <div className={`h-px flex-1 ${isDark ? 'bg-amber-500/30' : 'bg-amber-600/30'}`} />
      </div>

      {/* Terms List */}
      {filteredTerms.length === 0 ? (
        <div
          className={`rounded-2xl border p-8 text-center text-sm ${
            isDark
              ? 'bg-[#1a1815] border-white/10 text-neutral-400'
              : 'bg-white border-stone-200 text-stone-500'
          }`}
        >
          لم يُعثر على مصطلح يطابق عبارة البحث الحالية. جرّب كلمة أخرى مثل «المرسل» أو «الشاذ» أو «الصحيح».
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTerms.map((term: HadithScienceTerm, index: number) => {
            const isOpen = expandedTermId === term.id;
            return (
              <article
                key={term.id}
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isDark
                    ? 'bg-[#1a1815] border-white/10'
                    : 'bg-white border-stone-200/90 shadow-xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedTermId(isOpen ? '' : term.id)}
                  className={`w-full px-4 sm:px-5 py-3.5 text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isOpen
                      ? isDark
                        ? 'bg-white/[0.04]'
                        : 'bg-[#fbf7ef]'
                      : isDark
                      ? 'hover:bg-white/[0.03]'
                      : 'hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl text-xs font-black flex items-center justify-center shrink-0 text-white tabular-nums"
                      style={{ backgroundColor: term.accentHex }}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black">{term.term}</h3>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                          style={{
                            backgroundColor: isDark ? `${term.accentHex}26` : `${term.accentHex}18`,
                            color: isDark ? '#f5f5f4' : term.accentHex
                          }}
                        >
                          {term.categoryLabel}
                        </span>
                      </div>
                      <p className="text-xs opacity-75 truncate mt-0.5">{term.simpleDefinition}</p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 shrink-0 opacity-70" />
                  ) : (
                    <ChevronDown className="w-5 h-5 shrink-0 opacity-70" />
                  )}
                </button>

                {isOpen && (
                  <div
                    className={`px-4 sm:px-6 pb-5 pt-4 border-t space-y-4 ${
                      isDark ? 'border-white/10' : 'border-stone-200/80'
                    }`}
                    style={{ fontSize: `${bodyFontPx}px` }}
                  >
                    {/* 1. التعريف المبسط + العلمي */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isDark
                            ? 'bg-[#141210] border-white/10'
                            : 'bg-[#fcfaf5] border-stone-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400 mb-1.5">
                          <BookOpen className="w-4 h-4" />
                          <span>١. التعريف المبسط</span>
                        </div>
                        <p className="leading-relaxed">{term.simpleDefinition}</p>
                      </div>

                      <div
                        className={`p-3.5 rounded-xl border ${
                          isDark
                            ? 'bg-[#141210] border-white/10'
                            : 'bg-[#f4f8fc] border-sky-200/80'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-sky-600 dark:text-sky-400 mb-1.5">
                          <ScrollText className="w-4 h-4" />
                          <span>التعريف العلمي الاصطلاحي</span>
                        </div>
                        <p className="leading-relaxed font-semibold">{term.scientificDefinition}</p>
                      </div>
                    </div>

                    {/* 2. شروطه */}
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isDark
                          ? 'bg-emerald-950/20 border-emerald-500/20'
                          : 'bg-emerald-50/50 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-400 mb-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>٢. شروطه وضوابطه</span>
                      </div>
                      <ul className="space-y-1.5 list-disc pr-5 leading-relaxed">
                        {term.conditions.map((cond, cIdx) => (
                          <li key={cIdx}>{cond}</li>
                        ))}
                      </ul>
                    </div>

                    {/* 3. كيفية معرفته */}
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isDark
                          ? 'bg-[#141210] border-white/10'
                          : 'bg-white border-stone-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black text-indigo-600 dark:text-indigo-400 mb-1.5">
                        <HelpCircle className="w-4 h-4" />
                        <span>٣. كيفية معرفته وتطبيقه عملياً</span>
                      </div>
                      <p className="leading-relaxed">{term.howToIdentify}</p>
                    </div>

                    {/* 4. مثال حديثي موثق */}
                    <div
                      className={`p-4 rounded-xl border-r-4 ${
                        isDark
                          ? 'bg-amber-950/20 border-amber-500 text-amber-50'
                          : 'bg-[#fffaf0] border-amber-500 text-stone-900'
                      }`}
                    >
                      <div className="text-xs font-black text-amber-600 dark:text-amber-400 mb-1.5">
                        ٤. مثال حديثي موثق
                      </div>
                      <p
                        className="font-quran leading-loose font-bold"
                        style={{ fontSize: `${quoteFontPx}px` }}
                      >
                        «{term.documentedExample.text}»
                      </p>
                      <div className="mt-2 text-xs font-bold opacity-80">
                        المصدر: {term.documentedExample.source}
                      </div>
                      <div className="mt-1 text-xs opacity-80 leading-relaxed">
                        وجه الاستشهاد: {term.documentedExample.note}
                      </div>
                    </div>

                    {/* 5. الفرق بينه وبين المصطلحات المشابهة */}
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isDark
                          ? 'bg-[#141210] border-white/10'
                          : 'bg-[#faf7fc] border-purple-200/80'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black text-purple-700 dark:text-purple-400 mb-1.5">
                        <Scale className="w-4 h-4" />
                        <span>٥. الفرق بينه وبين المصطلحات المشابهة</span>
                      </div>
                      <p className="leading-relaxed">{term.differenceFromSimilar}</p>
                    </div>

                    {/* 6. أقوال علماء الحديث فيه */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400">
                        <Quote className="w-4 h-4" />
                        <span>٦. أقوال علماء الحديث فيه</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {term.scholarQuotes.map((sq, sqIdx) => (
                          <div
                            key={sqIdx}
                            className={`p-3 rounded-xl border ${
                              isDark
                                ? 'bg-[#141210] border-white/10'
                                : 'bg-[#fbf8f2] border-stone-200'
                            }`}
                          >
                            <p className="leading-relaxed font-semibold">«{sq.quote}»</p>
                            <div className="mt-2 text-xs font-bold opacity-75">
                              — {sq.scholar} · <span className="font-normal">{sq.source}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
