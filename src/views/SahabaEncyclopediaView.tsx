import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Feather,
  Filter,
  Library,
  RotateCcw,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Users,
  XCircle
} from 'lucide-react';
import {
  CLASSICAL_SAHABA_REFERENCES,
  SAHABA_CATEGORIES,
  SAHABA_SEED_DATA,
  SahabaCategoryId,
  SahabaRecord,
  matchesSahabaQuery
} from '../data/sahabaEncyclopediaData';
import { SAHABA_QUIZ_QUESTIONS_DB } from '../data/sahabaQuizBank';
import { CompanionGeometricEmblem } from '../components/AngelsSymbolicEmblems';
import { ImportedQuestionRecord } from '../data/importedQuestionBank404';

interface SahabaEncyclopediaViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
  onOpenAngels: () => void;
  onOpenAdmin?: () => void;
}

type SahabaMainTab = 'directory' | 'quiz' | 'sources';

const QUICK_SEARCH_EXAMPLES = [
  'سيف الله المسلول',
  'أمين هذه الأمة',
  'ذات النطاقين',
  'ترجمان القرآن',
  'غسيل الملائكة',
  'أول شهيدة'
];

export const SahabaEncyclopediaView: React.FC<SahabaEncyclopediaViewProps> = ({
  theme,
  onBack,
  onOpenAngels,
  onOpenAdmin
}) => {
  const isLight = theme === 'light';
  const [companions, setCompanions] = useState<SahabaRecord[]>(() =>
    SAHABA_SEED_DATA.filter((s) => s.published && s.approved)
  );
  const [activeTab, setActiveTab] = useState<SahabaMainTab>('directory');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<SahabaCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [narratorsOnly, setNarratorsOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(24);

  // Interactive post-story question answer inside Biography page
  const [postStoryChoice, setPostStoryChoice] = useState<number | null>(null);

  // Full 200+ Quiz Bank state
  const [quizDifficulty, setQuizDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [quizQuestions, setQuizQuestions] = useState<ImportedQuestionRecord[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/kids-encyclopedia/sahaba')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.items) && data.items.length > 0) {
          setCompanions(data.items);
        }
      })
      .catch(() => {
        // Keep instant seed fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: companions.length };
    for (const cat of SAHABA_CATEGORIES) {
      if (cat.id === 'all') continue;
      const cid = cat.id as Exclude<SahabaCategoryId, 'all'>;
      map[cid] = companions.filter((c) => c.categories.includes(cid)).length;
    }
    return map;
  }, [companions]);

  const filteredCompanions = useMemo(() => {
    return companions.filter((c) => {
      if (activeCategory !== 'all' && !c.categories.includes(activeCategory)) return false;
      if (narratorsOnly && !c.categories.includes('hadith-narrators') && !(c.hadithCountNumber && c.hadithCountNumber > 0)) {
        return false;
      }
      if (searchQuery.trim() && !matchesSahabaQuery(c, searchQuery)) return false;
      return true;
    });
  }, [companions, activeCategory, narratorsOnly, searchQuery]);

  const selectedCompanion = useMemo(
    () => companions.find((c) => c.id === selectedId) || null,
    [companions, selectedId]
  );

  const openBiography = (id: string) => {
    setSelectedId(id);
    setPostStoryChoice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startQuizRound = (diff: 'all' | 'easy' | 'medium' | 'hard' = quizDifficulty) => {
    const pool =
      diff === 'all'
        ? SAHABA_QUIZ_QUESTIONS_DB
        : SAHABA_QUIZ_QUESTIONS_DB.filter((q) => q.difficulty === diff);
    const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, 12);
    setQuizQuestions(picked);
    setQuizIndex(0);
    setQuizChoice(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  useEffect(() => {
    if (activeTab === 'quiz' && quizQuestions.length === 0) {
      startQuizRound('all');
    }
  }, [activeTab]);

  // Surface tokens
  const pageBg = isLight
    ? 'bg-[#F8F4EA] text-[#1D2922]'
    : 'bg-[#0C1411] text-[#F1F5F2]';
  const cardBg = isLight
    ? 'bg-white border-[#E5DEC9]'
    : 'bg-[#121F1B] border-white/10';
  const subtleBg = isLight
    ? 'bg-[#F3EDE0] border-[#E5DEC9]'
    : 'bg-[#172822] border-white/10';
  const mutedText = isLight ? 'text-[#5A675F]' : 'text-[#A2B6AC]';

  const getAccentForCompanion = (c: SahabaRecord): string => {
    if (c.categories.includes('mothers-of-believers')) return '#A21CAF';
    if (c.categories.includes('ten-promised')) return '#B45309';
    if (c.gender === 'female') return '#9333EA';
    if (c.categories.includes('badr')) return '#15803D';
    if (c.categories.includes('ansar')) return '#059669';
    return '#0F766E';
  };

  // ==================== INDEPENDENT BIOGRAPHY PAGE ====================
  if (selectedCompanion) {
    const accent = getAccentForCompanion(selectedCompanion);
    const idxInList = filteredCompanions.findIndex((c) => c.id === selectedCompanion.id);
    const prevComp = idxInList > 0 ? filteredCompanions[idxInList - 1] : null;
    const nextComp =
      idxInList >= 0 && idxInList < filteredCompanions.length - 1
        ? filteredCompanions[idxInList + 1]
        : null;

    const categoryLabels = selectedCompanion.categories
      .map((cid) => SAHABA_CATEGORIES.find((m) => m.id === cid)?.shortLabel)
      .filter(Boolean);

    const pq = selectedCompanion.postStoryQuestion;

    return (
      <div dir="rtl" className={`min-h-screen pb-16 ${pageBg}`}>
        <div className="max-w-5xl mx-auto px-4 pt-5 space-y-6">
          {/* Top Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition ${cardBg}`}
            >
              <ArrowRight className="w-4 h-4" />
              العودة إلى موسوعة الصحابة والصحابيات
            </button>

            <div className="flex items-center gap-2">
              {prevComp && (
                <button
                  type="button"
                  onClick={() => openBiography(prevComp.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${cardBg}`}
                >
                  <ChevronRight className="w-4 h-4" />
                  {prevComp.shortName}
                </button>
              )}
              {nextComp && (
                <button
                  type="button"
                  onClick={() => openBiography(nextComp.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${cardBg}`}
                >
                  {nextComp.shortName}
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Hero Biography Card */}
          <header
            className="rounded-3xl p-6 md:p-8 border"
            style={{
              backgroundColor: isLight ? '#FFFDF7' : '#13221D',
              borderColor: `${accent}44`
            }}
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <div
                className="shrink-0 w-24 h-24 rounded-2xl border flex items-center justify-center"
                style={{
                  backgroundColor: isLight ? `${accent}12` : `${accent}24`,
                  borderColor: `${accent}44`
                }}
              >
                <CompanionGeometricEmblem
                  gender={selectedCompanion.gender}
                  isMother={selectedCompanion.categories.includes('mothers-of-believers')}
                  isTenPromised={selectedCompanion.categories.includes('ten-promised')}
                  className="w-16 h-16"
                />
              </div>

              <div className="flex-1 space-y-2.5">
                <div className={`text-xs font-bold flex flex-wrap items-center gap-2 ${mutedText}`}>
                  {categoryLabels.map((lbl, idx) => (
                    <React.Fragment key={lbl}>
                      {idx > 0 && <span>·</span>}
                      <span style={{ color: idx === 0 ? accent : undefined }}>{lbl}</span>
                    </React.Fragment>
                  ))}
                </div>

                <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">
                  {selectedCompanion.shortName}{' '}
                  <span className={`text-base md:text-lg font-bold ${mutedText}`}>
                    {selectedCompanion.gender === 'female' ? 'رضي الله عنها' : 'رضي الله عنه'}
                  </span>
                </h1>

                <p className="text-sm md:text-base font-bold">{selectedCompanion.fullName}</p>

                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs md:text-sm font-bold ${mutedText}`}>
                  <span>الكنية: {selectedCompanion.kunyah}</span>
                  <span>·</span>
                  <span style={{ color: accent }}>اللقب: {selectedCompanion.laqab}</span>
                  <span>·</span>
                  <span>الوفاة: {selectedCompanion.deathYear}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Kids Educational Story Corner (Prominently placed for children!) */}
          <section
            className={`rounded-3xl p-6 border space-y-5 ${
              isLight
                ? 'bg-gradient-to-br from-[#F0FAF7] to-[#FFFDF7] border-[#C9E7DF]'
                : 'bg-gradient-to-br from-[#0F2420] to-[#121F1B] border-emerald-500/25'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Feather className="w-5 h-5" style={{ color: accent }} />
              <h2 className="text-lg md:text-xl font-extrabold">القصة التعليمية المبسطة للأطفال</h2>
            </div>

            <p className="text-base leading-loose font-medium">{selectedCompanion.kidsStory}</p>

            {/* Top 3 Moments */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-extrabold" style={{ color: accent }}>
                أهم ٣ مواقف مضيئة في السيرة
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {selectedCompanion.topThreeMoments.map((moment, i) => (
                  <div key={i} className={`rounded-2xl p-4 border space-y-1.5 ${cardBg}`}>
                    <div className="text-xs font-extrabold" style={{ color: accent }}>
                      الموقف {i + 1}
                    </div>
                    <p className="text-sm font-bold leading-relaxed">{moment}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Lessons Learned & Highlight Fact */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`rounded-2xl p-4 border space-y-2 ${cardBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: accent }}>
                  الدروس التربوية المستفادة
                </h3>
                <ul className="space-y-1.5 text-sm list-disc pr-5">
                  {selectedCompanion.lessonsLearned.map((lesson, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {lesson}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`rounded-2xl p-4 border space-y-2 ${cardBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: accent }}>
                  معلومة تاريخية مميزة
                </h3>
                <p className="text-sm leading-relaxed">{selectedCompanion.highlightFact}</p>
              </div>
            </div>

            {/* Interactive Post-Story Question */}
            <div className={`rounded-2xl p-5 border space-y-3.5 ${cardBg}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm md:text-base font-extrabold flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4" style={{ color: accent }} />
                  سؤال تفاعلي بعد القصة
                </h3>
                {postStoryChoice !== null && (
                  <button
                    type="button"
                    onClick={() => setPostStoryChoice(null)}
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border ${subtleBg}`}
                  >
                    <RotateCcw className="w-3 h-3" /> إعادة
                  </button>
                )}
              </div>

              <p className="text-sm md:text-base font-bold">{pq.question}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {pq.options.map((opt, idx) => {
                  const answered = postStoryChoice !== null;
                  const isCorrect = idx === pq.correctIndex;
                  const isSelected = postStoryChoice === idx;
                  let cls = isLight
                    ? 'bg-[#FAF6EC] border-[#DDD5C2] hover:border-[#0F766E]'
                    : 'bg-[#172822] border-white/15 hover:border-emerald-400';
                  if (answered) {
                    if (isCorrect) {
                      cls = isLight
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                        : 'bg-emerald-900/50 border-emerald-400 text-emerald-100';
                    } else if (isSelected) {
                      cls = isLight
                        ? 'bg-red-100 border-red-400 text-red-950'
                        : 'bg-red-900/40 border-red-400 text-red-100';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => setPostStoryChoice(idx)}
                      className={`text-right px-4 py-2.5 rounded-xl border text-sm font-bold transition flex items-center justify-between gap-2 ${cls}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {answered && isSelected && !isCorrect && (
                        <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {postStoryChoice !== null && (
                <div className={`text-xs md:text-sm leading-relaxed pt-1 ${mutedText}`}>
                  <span className="font-extrabold">التوضيح: </span>
                  {pq.explanation} · <span className="font-extrabold">المصدر: {pq.source}</span>
                </div>
              )}
            </div>
          </section>

          {/* Full 17-Field Historical Biography Card */}
          <section className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className={`px-6 py-4 border-b flex items-center gap-2.5 ${subtleBg}`}>
              <ScrollText className="w-5 h-5" style={{ color: accent }} />
              <h2 className="text-lg font-extrabold">البطاقة التاريخية الكاملة الموثقة (١٧ محوراً)</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <tbody className="divide-y divide-black/10 dark:divide-white/10 text-sm">
                  {[
                    { label: '١. الاسم الكامل', value: selectedCompanion.fullName },
                    { label: '٢. الكنية', value: selectedCompanion.kunyah },
                    { label: '٣. اللقب', value: selectedCompanion.laqab },
                    { label: '٤. سبب اللقب', value: selectedCompanion.laqabReason },
                    { label: '٥. النسب والقبيلة', value: selectedCompanion.lineageAndTribe },
                    { label: '٦. سنة الميلاد', value: selectedCompanion.birthYear },
                    { label: '٧. مكان الميلاد', value: selectedCompanion.birthPlace },
                    { label: '٨. قصة الإسلام', value: selectedCompanion.islamStory },
                    { label: '٩. أبرز المواقف', value: selectedCompanion.majorStances },
                    { label: '١٠. الغزوات والمشاركات', value: selectedCompanion.battlesAndParticipation },
                    { label: '١١. الفضائل والمناقب الموثقة', value: selectedCompanion.verifiedVirtues },
                    {
                      label: '١٢. عدد الأحاديث ومنهج الاحتساب',
                      value:
                        selectedCompanion.hadithCountNumber !== undefined
                          ? `نحو ${selectedCompanion.hadithCountNumber} حديثاً — ${selectedCompanion.hadithCountNote}`
                          : selectedCompanion.hadithCountNote
                    },
                    { label: '١٣. الشيوخ والتلاميذ', value: selectedCompanion.teachersAndStudents },
                    { label: '١٤. الأبناء والذرية', value: selectedCompanion.children },
                    { label: '١٥. مكان الوفاة', value: selectedCompanion.deathPlace },
                    {
                      label: '١٦. سنة الوفاة والأقوال فيها',
                      value: `${selectedCompanion.deathYear} — ${selectedCompanion.deathYearOpinions}`
                    },
                    {
                      label: '١٧. المصادر والمراجع المعتمدة',
                      value: selectedCompanion.sources.join(' · ')
                    }
                  ].map((row) => (
                    <tr key={row.label}>
                      <th className={`w-48 md:w-60 px-5 py-3.5 font-extrabold align-top ${subtleBg}`}>
                        {row.label}
                      </th>
                      <td className="px-5 py-3.5 leading-relaxed">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ==================== MAIN SAHABA ENCYCLOPEDIA HUB ====================
  const shownCompanions = filteredCompanions.slice(0, visibleLimit);

  return (
    <div dir="rtl" className={`min-h-screen pb-16 ${pageBg}`}>
      <div className="max-w-6xl mx-auto px-4 pt-5 space-y-6">
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition ${cardBg}`}
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى موسوعة الأطفال
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAngels}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-extrabold text-white bg-[#0284C7] hover:bg-[#0369A1] transition"
            >
              <Compass className="w-4 h-4" />
              موسوعة الملائكة عليهم السلام
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${cardBg}`}
              >
                <Settings className="w-4 h-4" />
                إدارة التراجم والاستيراد
              </button>
            )}
          </div>
        </div>

        {/* Hero Banner */}
        <header
          className={`rounded-3xl p-6 md:p-8 border ${
            isLight
              ? 'bg-gradient-to-br from-[#F0F9F6] via-[#FFFDF7] to-[#FDF5E6] border-[#DCE8DF]'
              : 'bg-gradient-to-br from-[#0E241E] via-[#111D19] to-[#1E1A12] border-white/10'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className={`text-xs font-bold ${mutedText}`}>
                موسوعة التراجم والسيرة الموثقة · {companions.length} صحابياً وصحابية · ١١ تصنيفاً · {SAHABA_QUIZ_QUESTIONS_DB.length} سؤالاً
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
                موسوعة الصحابة والصحابيات رضي الله عنهم
              </h1>
              <p className={`text-sm md:text-base leading-relaxed ${mutedText}`}>
                قاعدة بيانات حقيقية قابلة للتوسع تضم تراجم الصحابة الكرام والصحابيات الجليلات من الإصابة والاستيعاب وأسد الغابة وسير أعلام النبلاء، مع قصص تربوية للأطفال وأسئلة تفاعلية وبحث متقدم بالألقاب والكنى والقبائل.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-3">
              <div className={`w-20 h-20 rounded-2xl border flex items-center justify-center ${cardBg}`}>
                <CompanionGeometricEmblem gender="male" isTenPromised className="w-14 h-14" />
              </div>
              <div className={`w-20 h-20 rounded-2xl border flex items-center justify-center ${cardBg}`}>
                <CompanionGeometricEmblem gender="female" isMother className="w-14 h-14" />
              </div>
            </div>
          </div>

          {/* Main Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { id: 'directory' as const, label: `دليل التراجم (${companions.length})`, icon: Users },
              {
                id: 'quiz' as const,
                label: `مسابقات الصحابة (${SAHABA_QUIZ_QUESTIONS_DB.length} سؤال)`,
                icon: BadgeCheck
              },
              { id: 'sources' as const, label: 'المصادر ومنهج التوثيق', icon: Library }
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold border transition ${
                    active
                      ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-sm'
                      : `${cardBg} hover:opacity-90`
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* TAB 1: DIRECTORY + ADVANCED SEARCH + 11 CATEGORIES */}
        {activeTab === 'directory' && (
          <div className="space-y-5">
            {/* Search & Quick Title Chips */}
            <div className={`rounded-3xl p-5 border space-y-4 ${cardBg}`}>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleLimit(24);
                    }}
                    placeholder="ابحث بالاسم، الكنية، اللقب (مثل: سيف الله المسلول)، القبيلة، أو سنة الوفاة..."
                    className={`w-full pr-10 pl-4 py-3 rounded-xl border text-sm outline-none ${subtleBg}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setNarratorsOnly((v) => !v)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition shrink-0 ${
                    narratorsOnly
                      ? 'bg-[#4338CA] text-white border-[#4338CA]'
                      : subtleBg
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  رواة الحديث فقط
                </button>
              </div>

              {/* Quick Laqab Search Examples */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-bold ${mutedText}`}>جرّب البحث باللقب:</span>
                {QUICK_SEARCH_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setSearchQuery(example);
                      setActiveCategory('all');
                    }}
                    className={`px-3 py-1 rounded-lg border font-bold transition ${subtleBg} hover:opacity-85`}
                  >
                    {example}
                  </button>
                ))}
                {(searchQuery || activeCategory !== 'all' || narratorsOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setNarratorsOnly(false);
                    }}
                    className="px-3 py-1 rounded-lg font-extrabold text-red-600 dark:text-red-400"
                  >
                    مسح الفلاتر
                  </button>
                )}
              </div>

              {/* All 11 Category Filter Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                {SAHABA_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  const count = categoryCounts[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setVisibleLimit(24);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition ${
                        active ? 'text-white shadow-sm' : subtleBg
                      }`}
                      style={
                        active
                          ? { backgroundColor: cat.accentHex, borderColor: cat.accentHex }
                          : undefined
                      }
                    >
                      {cat.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Results Counter */}
            <div className={`text-xs font-bold flex items-center justify-between px-1 ${mutedText}`}>
              <span>
                عدد النتائج المعروضة: {shownCompanions.length} من أصل {filteredCompanions.length} ترجمة موثقة
              </span>
              {activeCategory !== 'all' && (
                <span>
                  {SAHABA_CATEGORIES.find((c) => c.id === activeCategory)?.description}
                </span>
              )}
            </div>

            {/* Companions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {shownCompanions.map((c) => {
                const accent = getAccentForCompanion(c);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openBiography(c.id)}
                    className={`text-right rounded-3xl p-5 border transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between gap-4 ${cardBg}`}
                    style={{ borderColor: `${accent}33` }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isLight ? `${accent}12` : `${accent}24`,
                            borderColor: `${accent}44`
                          }}
                        >
                          <CompanionGeometricEmblem
                            gender={c.gender}
                            isMother={c.categories.includes('mothers-of-believers')}
                            isTenPromised={c.categories.includes('ten-promised')}
                            className="w-9 h-9"
                          />
                        </div>
                        <div className={`text-[11px] font-extrabold text-left ${mutedText}`}>
                          <div>{c.kunyah}</div>
                          <div style={{ color: accent }}>ت {c.deathYear}</div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base md:text-lg font-extrabold leading-snug">
                          {c.shortName}
                        </h3>
                        <p className="text-xs font-bold" style={{ color: accent }}>
                          {c.laqab}
                        </p>
                        <p className={`text-xs leading-relaxed line-clamp-2 ${mutedText}`}>
                          {c.kidsStory}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-bold">
                      <span className={`truncate max-w-[65%] ${mutedText}`}>
                        {c.hadithCountNumber != null && c.hadithCountNumber > 0
                          ? `مرويات: نحو ${c.hadithCountNumber}`
                          : c.deathPlace}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 font-extrabold shrink-0"
                        style={{ color: accent }}
                      >
                        اقرأ الترجمة
                        <ChevronLeft className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredCompanions.length === 0 && (
              <div className={`rounded-2xl p-8 text-center border ${cardBg}`}>
                <p className="font-bold">لم يتم العثور على صحابي أو صحابية بهذا البحث.</p>
              </div>
            )}

            {/* Show More / Show All */}
            {filteredCompanions.length > visibleLimit && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 24)}
                  className="px-6 py-2.5 rounded-xl bg-[#0F766E] text-white font-extrabold text-sm hover:opacity-95"
                >
                  عرض ٢٤ ترجمة إضافية
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredCompanions.length)}
                  className={`px-5 py-2.5 rounded-xl border font-extrabold text-sm ${cardBg}`}
                >
                  عرض جميع النتائج ({filteredCompanions.length})
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: 200+ SAHABA QUIZ BANK */}
        {activeTab === 'quiz' && (
          <section className={`rounded-3xl p-6 border space-y-5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">
                  بنك مسابقات الصحابة والصحابيات ({SAHABA_QUIZ_QUESTIONS_DB.length} سؤالاً موثقاً)
                </h2>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  أسئلة متدرجة في الألقاب والكنى والمواقف والفضائل، مرتبطة أيضاً ببنك المسابقات الدينية العام في التطبيق.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'كل المستويات' },
                    { id: 'easy', label: 'سهل' },
                    { id: 'medium', label: 'متوسط' },
                    { id: 'hard', label: 'متقدم' }
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setQuizDifficulty(d.id);
                      startQuizRound(d.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                      quizDifficulty === d.id
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : subtleBg
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {quizFinished ? (
              <div className={`rounded-2xl p-8 text-center border space-y-4 ${subtleBg}`}>
                <BadgeCheck className="w-12 h-12 mx-auto text-emerald-600" />
                <h3 className="text-2xl font-extrabold">بارك الله فيك! أتممت الجولة</h3>
                <p className="text-base font-bold">
                  نتيجتك: {quizScore} من {quizQuestions.length} إجابة صحيحة
                </p>
                <button
                  type="button"
                  onClick={() => startQuizRound(quizDifficulty)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] text-white font-extrabold text-sm hover:opacity-95"
                >
                  <RotateCcw className="w-4 h-4" />
                  ابدأ جولة جديدة
                </button>
              </div>
            ) : (
              quizQuestions[quizIndex] && (
                <div className="space-y-4">
                  <div className={`flex items-center justify-between text-xs font-extrabold ${mutedText}`}>
                    <span>
                      السؤال {quizIndex + 1} من {quizQuestions.length}
                    </span>
                    <span>النقاط: {quizScore}</span>
                  </div>

                  <div className={`rounded-2xl p-5 border space-y-4 ${subtleBg}`}>
                    <h3 className="text-base md:text-lg font-extrabold leading-relaxed">
                      {quizQuestions[quizIndex].text}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {quizQuestions[quizIndex].options.map((opt, idx) => {
                        const q = quizQuestions[quizIndex];
                        const answered = quizChoice !== null;
                        const isCorrect = idx === q.answer;
                        const isSelected = quizChoice === idx;
                        let cls = isLight
                          ? 'bg-white border-[#DDD5C2] hover:border-[#0F766E]'
                          : 'bg-[#101C18] border-white/15 hover:border-emerald-400';
                        if (answered) {
                          if (isCorrect) {
                            cls = isLight
                              ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                              : 'bg-emerald-900/50 border-emerald-400 text-emerald-100';
                          } else if (isSelected) {
                            cls = isLight
                              ? 'bg-red-100 border-red-400 text-red-950'
                              : 'bg-red-900/40 border-red-400 text-red-100';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              setQuizChoice(idx);
                              if (idx === q.answer) setQuizScore((s) => s + 1);
                            }}
                            className={`text-right px-4 py-3 rounded-xl border text-sm font-bold transition flex items-center justify-between gap-2 ${cls}`}
                          >
                            <span>{opt}</span>
                            {answered && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {answered && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizChoice !== null && (
                      <div className="pt-2 space-y-3">
                        <div className={`text-xs md:text-sm leading-relaxed ${mutedText}`}>
                          <span className="font-extrabold">الفائدة: </span>
                          {quizQuestions[quizIndex].explain} ·{' '}
                          <span className="font-extrabold">
                            المصدر: {quizQuestions[quizIndex].source}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (quizIndex + 1 >= quizQuestions.length) {
                              setQuizFinished(true);
                            } else {
                              setQuizIndex((i) => i + 1);
                              setQuizChoice(null);
                            }
                          }}
                          className="px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-extrabold"
                        >
                          {quizIndex + 1 >= quizQuestions.length
                            ? 'عرض النتيجة النهائية'
                            : 'السؤال التالي'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </section>
        )}

        {/* TAB 3: CLASSICAL SOURCES & METHODOLOGY */}
        {activeTab === 'sources' && (
          <section className="space-y-5">
            <div className={`rounded-3xl p-6 border space-y-3 ${cardBg}`}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="text-xl font-extrabold">منهج التوثيق العلمي في موسوعة الصحابة</h2>
              </div>
              <ul className={`text-sm space-y-2 list-disc pr-5 leading-relaxed ${mutedText}`}>
                <li>
                  تعتمد جميع التراجم على أمهات كتب التراجم والصحابة المعتمدة وعلى الصحيحين والسنن دون تلفيق ألقاب أو تواريخ غير ثابتة.
                </li>
                <li>
                  عند تعدد أقوال المؤرخين في سنة الوفاة أو مكانها، تُذكر الأقوال المعتبرة بوضوح.
                </li>
                <li>
                  في إحصاء الأحاديث المروية، يُبيَّن سبب اختلاف الأرقام بين المسانيد والمجاميع بحسب احتساب المكررات والأسانيد أو الاقتصار على أصول المتون.
                </li>
                <li>
                  الصحابي الواحد يرتبط بعدة تصنيفات (مثل المهاجرين وأهل بدر والعشرة المبشرين) داخل سجل واحد موحّد دون تكراره في قاعدة البيانات.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CLASSICAL_SAHABA_REFERENCES.map((ref) => (
                <div key={ref.title} className={`rounded-2xl p-5 border space-y-2 ${cardBg}`}>
                  <div className="flex items-center gap-2">
                    <BookMarked className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h3 className="text-base font-extrabold">{ref.title}</h3>
                  </div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {ref.author}
                  </div>
                  <p className={`text-xs md:text-sm leading-relaxed ${mutedText}`}>{ref.note}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
