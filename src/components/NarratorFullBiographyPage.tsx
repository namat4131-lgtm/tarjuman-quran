import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  GraduationCap,
  Loader2,
  Quote,
  Scale,
  UserCheck,
  Users
} from 'lucide-react';
import { Theme } from '../types';
import {
  classifyNarratorJarhTadil,
  HadithBookRecord,
  HadithRecord,
  IsnadCoverageStatusResponse,
  JARH_TADIL_COLOR_META,
  NarratorRecord
} from '../data/hadithEncyclopediaTypes';
import {
  formatArabicHadithCount,
  formatArabicRouteCount,
  HadithEncyclopediaThemeSpec,
  NarratorHadithStats
} from '../data/hadithEncyclopediaThemes';
import { IslamicOrnament } from './IslamicIcons';
import {
  cachedFetchJson,
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS
} from '../utils/fastFetchCache';

interface IndexedNarratorHadithItem {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  status: 'complete' | 'incomplete' | 'insufficient';
  routesCount: number;
  excerpt: string;
  hasFemaleNarrator: boolean;
}

interface NarratorFullBiographyPageProps {
  narrator: NarratorRecord;
  narrators: Record<string, NarratorRecord>;
  books: Record<string, HadithBookRecord>;
  curatedHadiths: HadithRecord[];
  narratorStatsMap: Record<string, NarratorHadithStats>;
  coverageStatus: IsnadCoverageStatusResponse | null;
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  theme: Theme;
  onSelectNarrator: (narratorId: string) => void;
  onOpenCuratedHadith: (hadithId: string) => void;
  onOpenStandaloneHadith: (bookId: string, idInBook: number) => void;
  onBack: () => void;
}

interface NarratorFull12StatsData {
  ok: true;
  narratorId: string;
  computedAt: string;
  metrics: {
    totalNarrationsInDb: number;
    uniqueMatnCount: number;
    inSahihaynCount: number;
    inBukhariCount: number;
    inMuslimCount: number;
    inOtherBooksCount: number;
    sahihCount: number;
    hasanCount: number;
    daifCount: number;
    mutawatirCount: number;
    uniqueToNarratorCount: number;
    totalRoutesCount: number;
  };
  attributionSplit: {
    marfuCount: number;
    mawqufCount: number;
    maqtuCount: number;
    asCompanionCount: number;
    asChainNarratorCount: number;
  };
  perBookBreakdown: Array<{
    bookId: string;
    bookTitleAr: string;
    narrationsCount: number;
    routesCount: number;
  }>;
  classicalReferenceCounts: Array<{
    count: number;
    sourceAr: string;
    methodologyAr: string;
  }>;
  auditNoteAr: string;
}

const BOOK_FILTER_OPTIONS = [
  { id: 'all', label: 'جميع المصنفات (٢٥)' },
  { id: 'bukhari', label: 'البخاري' },
  { id: 'muslim', label: 'مسلم' },
  { id: 'abu-dawud', label: 'أبو داود' },
  { id: 'tirmidhi', label: 'الترمذي' },
  { id: 'nasai', label: 'النسائي' },
  { id: 'ibn-majah', label: 'ابن ماجه' },
  { id: 'malik', label: 'الموطأ' },
  { id: 'ahmad', label: 'أحمد' },
  { id: 'darimi', label: 'الدارمي' },
  { id: 'ibn-hibban', label: 'ابن حبان' },
  { id: 'ibn-khuzaymah', label: 'ابن خزيمة' },
  { id: 'hakim', label: 'المستدرك للحاكم' },
  { id: 'daraqutni', label: 'سنن الدارقطني' },
  { id: 'abu-yala', label: 'مسند أبي يعلى' },
  { id: 'bazzar', label: 'مسند البزار' },
  { id: 'abd-al-razzaq', label: 'مصنف عبد الرزاق' },
  { id: 'bayhaqi', label: 'السنن الكبرى للبيهقي' },
  { id: 'tabarani', label: 'المعجم الكبير للطبراني' },
  { id: 'ibn-abi-shaybah', label: 'مصنف ابن أبي شيبة' },
  { id: 'aladab-almufrad', label: 'الأدب المفرد' },
  { id: 'shamail', label: 'الشمائل' },
  { id: 'bulugh', label: 'بلوغ المرام' },
  { id: 'riyad', label: 'رياض الصالحين' },
  { id: 'nawawi40', label: 'الأربعون النووية' },
  { id: 'qudsi40', label: 'الأربعون القدسية' }
];

export const NarratorFullBiographyPage: React.FC<NarratorFullBiographyPageProps> = ({
  narrator,
  narrators,
  books,
  curatedHadiths,
  narratorStatsMap,
  coverageStatus,
  encyclopediaTheme,
  theme,
  onSelectNarrator,
  onOpenCuratedHadith,
  onOpenStandaloneHadith,
  onBack
}) => {
  const isDark = theme === 'dark';
  const [indexedItems, setIndexedItems] = useState<IndexedNarratorHadithItem[]>([]);
  const [indexedTotal, setIndexedTotal] = useState<number>(0);
  const [indexedPage, setIndexedPage] = useState<number>(1);
  const [indexedTotalPages, setIndexedTotalPages] = useState<number>(1);
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [loadingIndexed, setLoadingIndexed] = useState<boolean>(false);
  const [full12Stats, setFull12Stats] = useState<NarratorFull12StatsData | null>(null);
  const [loadingFullStats, setLoadingFullStats] = useState<boolean>(false);

  const jarhClass = useMemo(() => classifyNarratorJarhTadil(narrator), [narrator]);
  const jarhSpec = jarhClass.spec;

  const curatedLinked = useMemo(
    () =>
      curatedHadiths.filter(
        (h) =>
          h.companionId === narrator.id ||
          h.chains.some((c) => c.narratorIds.includes(narrator.id))
      ),
    [curatedHadiths, narrator.id]
  );

  const curatedStats = narratorStatsMap[narrator.id];
  const indexedStats = coverageStatus?.narratorsSummary.allNarratorHadithCounts[narrator.id];

  const uniqueHadithsCount = indexedStats?.hadiths || curatedStats?.distinctHadithCount || 0;
  const totalRoutesCount = indexedStats?.routes || curatedStats?.totalChainCount || 0;

  const graphTeachers = useMemo(
    () =>
      narrator.teacherIds
        .map((id) => narrators[id])
        .filter((x): x is NarratorRecord => Boolean(x)),
    [narrator.teacherIds, narrators]
  );

  const graphStudents = useMemo(
    () =>
      narrator.studentIds
        .map((id) => narrators[id])
        .filter((x): x is NarratorRecord => Boolean(x)),
    [narrator.studentIds, narrators]
  );

  useEffect(() => {
    setIndexedPage(1);
    setBookFilter('all');
  }, [narrator.id]);

  // Fetch audited 12-metric independent statistics from the 15-book database
  useEffect(() => {
    if (narrator.id === 'prophet-muhammad') {
      setFull12Stats(null);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setLoadingFullStats(true);
    cachedFetchJson<NarratorFull12StatsData>(
      `/api/hadith/narrator/${encodeURIComponent(narrator.id)}/full-stats`,
      {
        ttlMs: 10 * 60_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: { signal: controller.signal }
      }
    )
      .then((data) => {
        if (!cancelled && data && data.ok && data.metrics) {
          setFull12Stats(data as NarratorFull12StatsData);
        } else if (!cancelled) {
          setFull12Stats(null);
        }
      })
      .catch(() => {
        if (!cancelled) setFull12Stats(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingFullStats(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [narrator.id]);

  useEffect(() => {
    if (narrator.id === 'prophet-muhammad') {
      setIndexedItems([]);
      setIndexedTotal(0);
      setIndexedTotalPages(1);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setLoadingIndexed(true);

    const params = new URLSearchParams();
    params.set('page', String(indexedPage));
    params.set('limit', '12');
    if (bookFilter !== 'all') params.set('bookId', bookFilter);

    cachedFetchJson<{
      ok: boolean;
      items?: IndexedNarratorHadithItem[];
      total?: number;
      totalPages?: number;
    }>(
      `/api/hadith/isnad-index/narrator/${encodeURIComponent(narrator.id)}/hadiths?${params.toString()}`,
      {
        ttlMs: 5 * 60_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: { signal: controller.signal }
      }
    )
      .then((data) => {
        if (cancelled) return;
        if (data && data.ok) {
          setIndexedItems(Array.isArray(data.items) ? data.items : []);
          setIndexedTotal(Number(data.total) || 0);
          setIndexedTotalPages(Number(data.totalPages) || 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIndexedItems([]);
          setIndexedTotal(0);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingIndexed(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [narrator.id, indexedPage, bookFilter]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center gap-2 cursor-pointer transition-colors ${
            isDark
              ? 'bg-[#171918] border-white/10 text-neutral-100 hover:bg-white/10'
              : 'bg-white border-[#DFD8C4] text-[var(--he-accent)] hover:bg-[var(--he-surface-alt)]'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span
            className="inline-block w-3 h-3 rounded-sm shrink-0"
            style={{ backgroundColor: jarhSpec.solidHex }}
            aria-hidden="true"
          />
          <span style={{ color: isDark ? jarhSpec.textDark : jarhSpec.textLight }}>
            حكم الجرح والتعديل: {jarhSpec.label}
          </span>
          {jarhClass.isMudallis && (
            <>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span
                className="font-extrabold"
                style={{
                  color: isDark
                    ? JARH_TADIL_COLOR_META.mudallis.textDark
                    : JARH_TADIL_COLOR_META.mudallis.textLight
                }}
              >
                وصف خاص: مدلس (ينظر في صيغة روايته)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main 13-Point Scholarly Profile */}
      <article
        className="rounded-3xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--he-surface)',
          borderColor: 'var(--he-border)'
        }}
      >
        {/* Points 1 & 2: Full Name, Kunyah, Lineage, Tabaqah, Death Year */}
        <header
          className="px-6 sm:px-8 py-6 text-[#F8F5EE] space-y-4"
          style={{
            background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold opacity-85">
                ١. الاسم الكامل والكنية والنسب · ٢. الطبقة وتاريخ الوفاة
                {narrator.gender === 'female' ? ' · من الراويات الثقات' : ''}
              </div>
              <h1 className="text-xl sm:text-2xl font-black leading-snug">{narrator.fullName}</h1>
              <div className="text-xs sm:text-sm opacity-90 font-semibold">
                {narrator.kunyahAndLaqab} · {narrator.nisbahAndCity}
              </div>
            </div>

            <div className="px-4 py-3 rounded-2xl bg-black/25 border border-white/15 text-xs space-y-1 shrink-0">
              <div className="font-black" style={{ color: encyclopediaTheme.goldSoft }}>
                {narrator.tabaqahLabel}
              </div>
              <div className="opacity-90">
                الولادة: {narrator.birthYear || 'غير محددة'} · الوفاة:{' '}
                {narrator.deathYear || 'غير محددة'}
              </div>
            </div>
          </div>

          {/* Explicit Written Judgment + Color Indicator */}
          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <UserCheck className="w-4 h-4 shrink-0" style={{ color: encyclopediaTheme.goldSoft }} />
              <span className="font-bold opacity-85">رتبة الراوي الموثّقة:</span>
              <span className="font-black">{narrator.reliabilityGrade}</span>
            </div>
            <div className="text-[11px] opacity-85">
              ملاحظة علمية: لون الراوي يعبّر عن حكم الجرح والتعديل عليه ولا يُخلط بدرجة الحديث
            </div>
          </div>
        </header>

        <div className="p-5 sm:p-8 space-y-8">
          {/* Points 5 & 6: Audited 12-Metric Independent Statistics + Classical Source Comparison */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                <span>٥. الإحصاء الحديثي المدقّق (١٢ مؤشراً مستقلاً) · ٦. الأسانيد والطرق والمصادر</span>
              </div>
              {loadingFullStats && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold opacity-75">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جارٍ احتساب الجرد المستقل...</span>
                </span>
              )}
            </div>

            {/* 12 Independent Strictly Separated Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                {
                  label: '١. مجموع المرويات بالمصنفات الـ ١٥',
                  value: full12Stats?.metrics.totalNarrationsInDb ?? uniqueHadithsCount,
                  sub: 'جميع السجلات المرتبطة بالراوي'
                },
                {
                  label: '٢. الأحاديث دون تكرار المتون',
                  value: full12Stats?.metrics.uniqueMatnCount ?? uniqueHadithsCount,
                  sub: 'متون فريدة بعد تجميع المكرر'
                },
                {
                  label: '٣. الروايات في الصحيحين',
                  value: full12Stats?.metrics.inSahihaynCount ?? 0,
                  sub: 'صحيح البخاري + صحيح مسلم'
                },
                {
                  label: '٤. صحيح البخاري',
                  value: full12Stats?.metrics.inBukhariCount ?? 0,
                  sub: 'سجلاته في الجامع الصحيح'
                },
                {
                  label: '٥. صحيح مسلم',
                  value: full12Stats?.metrics.inMuslimCount ?? 0,
                  sub: 'سجلاته في صحيح مسلم'
                },
                {
                  label: '٦. بقية كتب السنة الـ ١٣',
                  value: full12Stats?.metrics.inOtherBooksCount ?? 0,
                  sub: 'السنن والموطأ والمسند والمستدركات'
                },
                {
                  label: '٧. الأحاديث الصحيحة',
                  value: full12Stats?.metrics.sahihCount ?? 0,
                  sub: 'المحكوم بصحتها موثقاً'
                },
                {
                  label: '٨. الأحاديث الحسنة',
                  value: full12Stats?.metrics.hasanCount ?? 0,
                  sub: 'المحكوم بحسنها موثقاً'
                },
                {
                  label: '٩. الأحاديث الضعيفة',
                  value: full12Stats?.metrics.daifCount ?? 0,
                  sub: 'ضعيف وضعيف جداً'
                },
                {
                  label: '١٠. المتواترة الثابتة بالتواتر فقط',
                  value: full12Stats?.metrics.mutawatirCount ?? 0,
                  sub: 'لا يُحتسب تلقائياً من كثرة الطرق'
                },
                {
                  label: '١١. الأحاديث التي انفرد بها',
                  value: full12Stats?.metrics.uniqueToNarratorCount ?? 0,
                  sub: 'انفرد برواية متنها بالموسوعة'
                },
                {
                  label: '١٢. عدد الأسانيد والطرق المختلفة',
                  value: full12Stats?.metrics.totalRoutesCount ?? totalRoutesCount,
                  sub: formatArabicRouteCount(full12Stats?.metrics.totalRoutesCount ?? totalRoutesCount)
                }
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-2xl border p-3.5 space-y-1"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-[11px] font-bold opacity-80 leading-snug">{m.label}</div>
                  <div
                    className="text-xl font-black tabular-nums"
                    style={{ color: 'var(--he-stats-number, var(--he-accent))' }}
                  >
                    {m.value.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[10.5px] opacity-70 leading-snug">{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Attribution Split (Marfu' / Mawquf / Maqtu' + Role) & Jarh Rating Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {full12Stats && (
                <div
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-xs font-extrabold text-[var(--he-accent)]">
                    التصنيف حسب الرفع والوقف وموضع الراوي في الإسناد
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border p-2" style={{ borderColor: 'var(--he-border)' }}>
                      <div className="text-[10.5px] opacity-75">مرفوع</div>
                      <div className="text-sm font-black tabular-nums">
                        {full12Stats.attributionSplit.marfuCount.toLocaleString('ar-EG')}
                      </div>
                    </div>
                    <div className="rounded-xl border p-2" style={{ borderColor: 'var(--he-border)' }}>
                      <div className="text-[10.5px] opacity-75">موقوف</div>
                      <div className="text-sm font-black tabular-nums">
                        {full12Stats.attributionSplit.mawqufCount.toLocaleString('ar-EG')}
                      </div>
                    </div>
                    <div className="rounded-xl border p-2" style={{ borderColor: 'var(--he-border)' }}>
                      <div className="text-[10.5px] opacity-75">مقطوع</div>
                      <div className="text-sm font-black tabular-nums">
                        {full12Stats.attributionSplit.maqtuCount.toLocaleString('ar-EG')}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] opacity-80 leading-relaxed flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      رواية صحابي مباشر:{' '}
                      <strong className="tabular-nums">
                        {full12Stats.attributionSplit.asCompanionCount.toLocaleString('ar-EG')}
                      </strong>
                    </span>
                    <span>
                      ضمن سلسلة الإسناد:{' '}
                      <strong className="tabular-nums">
                        {full12Stats.attributionSplit.asChainNarratorCount.toLocaleString('ar-EG')}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              <div
                className="rounded-2xl border p-4 space-y-1.5"
                style={{
                  backgroundColor: isDark ? jarhSpec.bgDark : jarhSpec.bgLight,
                  borderColor: isDark ? jarhSpec.borderDark : jarhSpec.borderLight
                }}
              >
                <div
                  className="text-[11px] font-bold"
                  style={{ color: isDark ? jarhSpec.textDark : jarhSpec.textLight }}
                >
                  التصنيف اللوني الموثّق للراوي (الجرح والتعديل)
                </div>
                <div
                  className="text-base font-black"
                  style={{ color: isDark ? jarhSpec.textDark : jarhSpec.textLight }}
                >
                  {jarhSpec.label}
                </div>
                <div className="text-[11px] opacity-85 leading-relaxed">{jarhSpec.shortDesc}</div>
              </div>
            </div>

            {/* Classical Source Reference Comparison (Separated strictly from DB count) */}
            {full12Stats && full12Stats.classicalReferenceCounts.length > 0 && (
              <div
                className="rounded-2xl border p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="text-xs font-extrabold text-[var(--he-accent)]">
                  المقارنة مع الإحصاء التاريخي الموثّق في كتب التراجم والمسانيد
                </div>
                {full12Stats.classicalReferenceCounts.map((ref, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-baseline justify-between gap-2 text-xs border-b pb-2 last:border-b-0 last:pb-0"
                    style={{ borderColor: 'var(--he-border)' }}
                  >
                    <div className="space-y-0.5">
                      <div className="font-extrabold">
                        المرجع: {ref.sourceAr}
                      </div>
                      <div className="text-[11px] opacity-80 leading-relaxed">
                        منهجية العدّ: {ref.methodologyAr}
                      </div>
                    </div>
                    <div className="text-lg font-black tabular-nums text-[#855A24] dark:text-[var(--he-gold-soft)] shrink-0">
                      {ref.count.toLocaleString('ar-EG')} مروية
                    </div>
                  </div>
                ))}
                <p className="text-[11px] opacity-80 leading-relaxed pt-1">
                  {full12Stats.auditNoteAr}
                </p>
              </div>
            )}

            {/* Per-Book Distribution inside the 15 Indexed Books */}
            {full12Stats && full12Stats.perBookBreakdown.length > 0 && (
              <div
                className="rounded-2xl border p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="text-xs font-extrabold text-[var(--he-accent)]">
                  توزيع مرويات الراوي على المصنفات المفهرسة
                </div>
                <div className="flex flex-wrap gap-2">
                  {full12Stats.perBookBreakdown.map((bk) => (
                    <button
                      key={bk.bookId}
                      type="button"
                      onClick={() => {
                        setBookFilter(bk.bookId);
                        setIndexedPage(1);
                      }}
                      className="px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer hover:underline transition-colors"
                      style={{
                        backgroundColor:
                          bookFilter === bk.bookId ? 'var(--he-primary)' : 'var(--he-surface)',
                        color: bookFilter === bk.bookId ? '#ffffff' : undefined,
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <span>{bk.bookTitleAr}: </span>
                      <span className="tabular-nums font-black">
                        {bk.narrationsCount.toLocaleString('ar-EG')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Points 11 & 12: Tadlis & Ikhtilat (Special Scholarly Conditions) */}
          {(narrator.tadlisInfo?.isMudallis || narrator.ikhtilatInfo?.hasIkhtilat) && (
            <section
              className="pt-6 border-t space-y-4"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <Scale className="w-4 h-4" />
                <span>١١. بيان التدليس ومرتبته · ١٢. الاختلاط والرواية قبله وبعده</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {narrator.tadlisInfo?.isMudallis && (
                  <div
                    className="rounded-2xl border p-5 space-y-2.5"
                    style={{
                      backgroundColor: isDark
                        ? JARH_TADIL_COLOR_META.mudallis.bgDark
                        : JARH_TADIL_COLOR_META.mudallis.bgLight,
                      borderColor: isDark
                        ? JARH_TADIL_COLOR_META.mudallis.borderDark
                        : JARH_TADIL_COLOR_META.mudallis.borderLight
                    }}
                  >
                    <div
                      className="text-xs font-black"
                      style={{
                        color: isDark
                          ? JARH_TADIL_COLOR_META.mudallis.textDark
                          : JARH_TADIL_COLOR_META.mudallis.textLight
                      }}
                    >
                      وصف التدليس (لا يُساوى بالكذب أو الضعف)
                    </div>
                    {narrator.tadlisInfo.rankLabel && (
                      <div className="text-xs font-extrabold leading-relaxed">
                        <strong>المرتبة:</strong> {narrator.tadlisInfo.rankLabel}
                      </div>
                    )}
                    {narrator.tadlisInfo.typeDescription && (
                      <p className="text-xs leading-relaxed opacity-90">
                        {narrator.tadlisInfo.typeDescription}
                      </p>
                    )}
                    {narrator.tadlisInfo.source && (
                      <div className="text-[11px] font-bold opacity-80">
                        المرجع: {narrator.tadlisInfo.source}
                      </div>
                    )}
                    <div className="text-[11px] leading-relaxed pt-2 border-t border-current/15 opacity-90">
                      <strong>ضابط منهجي:</strong> هذا الوصف خاص بترجمة الراوي العامة، ولا يُعدّ حكماً
                      تلقائياً على جميع أحاديثه ولا يُغيّر درجة الحديث آلياً؛ بل تُفحص صيغة الأداء
                      (حدثني/أخبرني/سمعت مقابل عن) في كل إسناد على حدة.
                    </div>
                  </div>
                )}

                {narrator.ikhtilatInfo?.hasIkhtilat && (
                  <div
                    className="rounded-2xl border p-5 space-y-2.5"
                    style={{
                      backgroundColor: isDark
                        ? JARH_TADIL_COLOR_META.layyin.bgDark
                        : JARH_TADIL_COLOR_META.layyin.bgLight,
                      borderColor: isDark
                        ? JARH_TADIL_COLOR_META.layyin.borderDark
                        : JARH_TADIL_COLOR_META.layyin.borderLight
                    }}
                  >
                    <div
                      className="text-xs font-black flex items-center gap-1.5"
                      style={{
                        color: isDark
                          ? JARH_TADIL_COLOR_META.layyin.textDark
                          : JARH_TADIL_COLOR_META.layyin.textLight
                      }}
                    >
                      <AlertTriangle className="w-4 h-4" />
                      <span>الاختلاط وتغيّر الحفظ</span>
                    </div>
                    {narrator.ikhtilatInfo.dateOrEra && (
                      <div className="text-xs font-bold leading-relaxed">
                        <strong>التاريخ / المرحلة:</strong> {narrator.ikhtilatInfo.dateOrEra}
                      </div>
                    )}
                    {narrator.ikhtilatInfo.beforeIkhtilatNote && (
                      <p className="text-xs leading-relaxed opacity-90">
                        <strong>الرواية عنه قبل الاختلاط:</strong>{' '}
                        {narrator.ikhtilatInfo.beforeIkhtilatNote}
                      </p>
                    )}
                    {narrator.ikhtilatInfo.afterIkhtilatNote && (
                      <p className="text-xs leading-relaxed opacity-90">
                        <strong>الرواية عنه بعد الاختلاط:</strong>{' '}
                        {narrator.ikhtilatInfo.afterIkhtilatNote}
                      </p>
                    )}
                    {narrator.ikhtilatInfo.source && (
                      <div className="text-[11px] font-bold opacity-80">
                        المرجع: {narrator.ikhtilatInfo.source}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Points 3 & 4: Teachers & Students */}
          <section
            className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div
              className="rounded-2xl border p-5 space-y-3"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <GraduationCap className="w-4 h-4" />
                <span>٣. الشيوخ الذين روى عنهم</span>
              </div>
              {graphTeachers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {graphTeachers.map((t) => {
                    const tc = classifyNarratorJarhTadil(t);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectNarrator(t.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:underline flex items-center gap-1.5"
                        style={{
                          backgroundColor: isDark ? tc.spec.bgDark : tc.spec.bgLight,
                          borderColor: isDark ? tc.spec.borderDark : tc.spec.borderLight,
                          color: isDark ? tc.spec.textDark : tc.spec.textLight
                        }}
                      >
                        <span>{t.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="text-xs opacity-85 leading-relaxed">
                <strong>في كتب التراجم:</strong>{' '}
                {narrator.documentedTeachers.length > 0
                  ? narrator.documentedTeachers.join('، ')
                  : 'تُراجع تراجم الشيوخ في تهذيب الكمال.'}
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-3"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex items-center gap-2 text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                <Users className="w-4 h-4" />
                <span>٤. التلاميذ الذين رووا عنه</span>
              </div>
              {graphStudents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {graphStudents.map((s) => {
                    const sc = classifyNarratorJarhTadil(s);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectNarrator(s.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:underline flex items-center gap-1.5"
                        style={{
                          backgroundColor: isDark ? sc.spec.bgDark : sc.spec.bgLight,
                          borderColor: isDark ? sc.spec.borderDark : sc.spec.borderLight,
                          color: isDark ? sc.spec.textDark : sc.spec.textLight
                        }}
                      >
                        <span>{s.shortName}</span>
                        {s.gender === 'female' ? <span>(راوية)</span> : null}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="text-xs opacity-85 leading-relaxed">
                <strong>في كتب التراجم:</strong>{' '}
                {narrator.documentedStudents.length > 0
                  ? narrator.documentedStudents.join('، ')
                  : 'تُراجع تراجم التلاميذ في تهذيب الكمال.'}
              </div>
            </div>
          </section>

          {/* Point 13: Interactive Isnad Relations Tree */}
          <section
            className="pt-6 border-t space-y-4"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <GitBranch className="w-4 h-4" />
              <span>١٣. شجرة علاقاته الإسنادية (الشيوخ ← الراوي ← التلاميذ)</span>
            </div>

            <div
              className={`rounded-2xl border p-5 space-y-5 ${
                isDark ? 'bg-[#101312] border-white/10' : 'bg-[#FDFBF7] border-[#E7E0D3]'
              }`}
            >
              <div className="space-y-2 text-center">
                <div className="text-[11px] font-extrabold opacity-70">الشيوخ (المروي عنهم)</div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {graphTeachers.length > 0 ? (
                    graphTeachers.map((t) => {
                      const tc = classifyNarratorJarhTadil(t);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectNarrator(t.id)}
                          className="px-3.5 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-transform hover:scale-[1.02]"
                          style={{
                            backgroundColor: isDark ? tc.spec.bgDark : tc.spec.bgLight,
                            borderColor: isDark ? tc.spec.borderDark : tc.spec.borderLight,
                            color: isDark ? tc.spec.textDark : tc.spec.textLight
                          }}
                        >
                          <div>{t.shortName}</div>
                          <div className="text-[10px] font-semibold opacity-80">{tc.spec.label}</div>
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-xs opacity-70">
                      {narrator.documentedTeachers.slice(0, 4).join(' · ') || '—'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-center">
                <svg width="24" height="30" viewBox="0 0 24 30" fill="none" aria-hidden="true">
                  <line x1="12" y1="0" x2="12" y2="21" stroke="#D97706" strokeWidth="2.5" />
                  <polygon points="12,30 6,19 18,19" fill="#D97706" />
                </svg>
              </div>

              <div className="flex justify-center">
                <div
                  className="px-6 py-3.5 rounded-2xl border-2 text-center max-w-md w-full space-y-1"
                  style={{
                    backgroundColor: isDark ? jarhSpec.bgDark : jarhSpec.bgLight,
                    borderColor: isDark ? jarhSpec.borderDark : jarhSpec.borderLight,
                    color: isDark ? jarhSpec.textDark : jarhSpec.textLight
                  }}
                >
                  <div className="text-base font-black">{narrator.shortName}</div>
                  <div className="text-xs font-bold opacity-85">
                    {narrator.tabaqahLabel} · {jarhSpec.label}
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <svg width="24" height="30" viewBox="0 0 24 30" fill="none" aria-hidden="true">
                  <line x1="12" y1="0" x2="12" y2="21" stroke="#15803D" strokeWidth="2.5" />
                  <polygon points="12,30 6,19 18,19" fill="#15803D" />
                </svg>
              </div>

              <div className="space-y-2 text-center">
                <div className="text-[11px] font-extrabold opacity-70">التلاميذ (الراوون عنه)</div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {graphStudents.length > 0 ? (
                    graphStudents.map((s) => {
                      const sc = classifyNarratorJarhTadil(s);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onSelectNarrator(s.id)}
                          className="px-3.5 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-transform hover:scale-[1.02]"
                          style={{
                            backgroundColor: isDark ? sc.spec.bgDark : sc.spec.bgLight,
                            borderColor: isDark ? sc.spec.borderDark : sc.spec.borderLight,
                            color: isDark ? sc.spec.textDark : sc.spec.textLight
                          }}
                        >
                          <div>{s.shortName}</div>
                          <div className="text-[10px] font-semibold opacity-80">{sc.spec.label}</div>
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-xs opacity-70">
                      {narrator.documentedStudents.slice(0, 5).join(' · ') || '—'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Points 8, 9, 10: Jarh wa Ta'dil Quotes with Critic Name, Statement & Reference Volume/Page */}
          <section
            className="pt-6 border-t space-y-3"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
              <Quote className="w-4 h-4" />
              <span>
                ٨–١٠. أقوال علماء الجرح والتعديل (اسم العالم الناقد · نص الحكم · المرجع والجزء والصفحة)
              </span>
            </div>

            <div className="space-y-3">
              {narrator.jarhWaTadil.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border p-4 space-y-1.5 text-xs sm:text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="font-black text-[var(--he-accent)]">{q.scholar}</div>
                  <p className="font-semibold">«{q.statement}»</p>
                  <div className="text-[11px] opacity-75 font-bold">المرجع: {q.source}</div>
                </div>
              ))}
            </div>

            {narrator.biographySources.length > 0 && (
              <div className="text-xs opacity-80 pt-1 leading-relaxed">
                <strong>مصادر التوثيق والتراجم:</strong> {narrator.biographySources.join(' · ')}
              </div>
            )}
          </section>

          {/* Point 7: ALL Hadiths Participated In (Curated + Full 10-Book Server Index) */}
          <section
            className="pt-6 border-t space-y-5"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <BookOpen className="w-4 h-4" />
              <span>٧. جميع الأحاديث التي شارك في روايتها</span>
            </div>

            {curatedLinked.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black opacity-80">
                  أحاديث محقّقة متعددة الطرق ({curatedLinked.length})
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  {curatedLinked.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-black text-sm">{h.title}</div>
                        <p className="text-xs opacity-80 line-clamp-2 leading-relaxed">«{h.matn}»</p>
                        <div className="text-[11px] opacity-75 font-semibold">
                          {books[h.primaryBookId]?.bookTitle || h.primaryBookId} · رقم{' '}
                          {h.primaryHadithNumber} · {h.gradeLabel} ·{' '}
                          {formatArabicRouteCount(h.chains.length)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenCuratedHadith(h.id)}
                        className="px-4 py-2 rounded-xl text-xs font-black text-white shrink-0 flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: encyclopediaTheme.primary }}
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>صفحة الحديث والشجرة</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full 10-Book Indexed Hadiths */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-black opacity-80">
                  الأحاديث المفهرسة من جميع المصنفات ({indexedTotal.toLocaleString('ar-EG')})
                </h3>
                <div className="flex flex-wrap items-center gap-1">
                  {BOOK_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBookFilter(opt.id);
                        setIndexedPage(1);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors whitespace-nowrap"
                      style={
                        bookFilter === opt.id
                          ? {
                              backgroundColor: encyclopediaTheme.primary,
                              borderColor: encyclopediaTheme.primary,
                              color: '#ffffff'
                            }
                          : {
                              backgroundColor: 'var(--he-surface-alt)',
                              borderColor: 'var(--he-border)'
                            }
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingIndexed ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs font-bold opacity-75">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ جلب الأحاديث المرتبطة بالراوي من فهرس الموسوعة...</span>
                </div>
              ) : indexedItems.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-2.5">
                    {indexedItems.map((item) => (
                      <div
                        key={`${item.bookId}-${item.idInBook}`}
                        className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                            <span>{item.bookTitleAr}</span>
                            <span aria-hidden="true">·</span>
                            <span>حديث رقم {item.idInBook}</span>
                            <span aria-hidden="true">·</span>
                            <span className="opacity-75 font-bold">
                              {formatArabicRouteCount(item.routesCount)}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold opacity-75">
                            {item.chapterTitleAr}
                          </div>
                          <p className="text-xs opacity-85 line-clamp-2 leading-relaxed">
                            {item.excerpt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenStandaloneHadith(item.bookId, item.idInBook)}
                          className="px-3.5 py-2 rounded-xl text-xs font-black border shrink-0 flex items-center gap-1.5 cursor-pointer hover:brightness-95"
                          style={{
                            backgroundColor: 'var(--he-surface)',
                            borderColor: 'var(--he-border)',
                            color: 'var(--he-accent)'
                          }}
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>صفحة الحديث الكاملة</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {indexedTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        disabled={indexedPage <= 1}
                        onClick={() => setIndexedPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        <span>السابق</span>
                      </button>
                      <span className="text-xs font-bold tabular-nums px-2">
                        صفحة {indexedPage} من {indexedTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={indexedPage >= indexedTotalPages}
                        onClick={() => setIndexedPage((p) => Math.min(indexedTotalPages, p + 1))}
                        className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <span>التالي</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div
                  className="rounded-2xl border p-5 text-center text-xs opacity-80 leading-relaxed"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  لا توجد أحاديث مفهرسة إضافية ضمن عامل التصفية الحالي ({formatArabicHadithCount(0)}).
                </div>
              )}
            </div>
          </section>
        </div>
      </article>
    </div>
  );
};
