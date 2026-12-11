import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  GraduationCap,
  Loader2,
  Quote,
  Search,
  UserCheck,
  Users
} from 'lucide-react';
import { Theme } from '../types';
import {
  HadithBookRecord,
  HadithRecord,
  IsnadCoverageStatusResponse,
  NarratorRecord
} from '../data/hadithEncyclopediaTypes';
import { normalizeHadithArabicSearch } from '../data/hadithEncyclopediaData';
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

interface FemaleNarratorsSectionProps {
  narrators: Record<string, NarratorRecord>;
  books: Record<string, HadithBookRecord>;
  hadiths: HadithRecord[];
  narratorStatsMap: Record<string, NarratorHadithStats>;
  coverageStatus: IsnadCoverageStatusResponse | null;
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  theme: Theme;
  selectedNarratorId: string | null;
  onSelectNarratorId: (narratorId: string | null) => void;
  onOpenCuratedHadith: (hadithId: string) => void;
  onOpenLiveBookHadith: (bookId: string, idInBook: number) => void;
  onOpenAnyNarrator: (narratorId: string) => void;
  onBack: () => void;
}

type FemaleCategoryFilter = 'all' | 'mothers' | 'sahabiyat' | 'tabiiyat-later';

export const FemaleNarratorsSection: React.FC<FemaleNarratorsSectionProps> = ({
  narrators,
  books,
  hadiths,
  narratorStatsMap,
  coverageStatus,
  encyclopediaTheme,
  theme,
  selectedNarratorId,
  onSelectNarratorId,
  onOpenCuratedHadith,
  onOpenLiveBookHadith,
  onOpenAnyNarrator,
  onBack
}) => {
  const isDark = theme === 'dark';
  const [categoryFilter, setCategoryFilter] = useState<FemaleCategoryFilter>('all');
  const [searchText, setSearchText] = useState('');

  // Server-indexed Hadiths for the currently selected female narrator
  const [indexedItems, setIndexedItems] = useState<IndexedNarratorHadithItem[]>([]);
  const [indexedTotal, setIndexedTotal] = useState<number>(0);
  const [indexedPage, setIndexedPage] = useState<number>(1);
  const [indexedTotalPages, setIndexedTotalPages] = useState<number>(1);
  const [indexedBookFilter, setIndexedBookFilter] = useState<string>('all');
  const [loadingIndexed, setLoadingIndexed] = useState<boolean>(false);

  const femaleNarrators = useMemo(() => {
    return Object.values(narrators).filter((n) => n.gender === 'female');
  }, [narrators]);

  const countsByCategory = useMemo(() => {
    const mothers = femaleNarrators.filter((n) => n.isMotherOfBelievers).length;
    const sahabiyat = femaleNarrators.filter((n) => n.tabaqah === 'sahabi').length;
    const later = femaleNarrators.filter((n) => n.tabaqah !== 'sahabi').length;
    return {
      all: femaleNarrators.length,
      mothers,
      sahabiyat,
      later
    };
  }, [femaleNarrators]);

  const getRealHadithCountsForFemale = (narratorId: string) => {
    const curated = narratorStatsMap[narratorId];
    const indexed = coverageStatus?.narratorsSummary.femaleNarratorHadithCounts[narratorId];
    const curatedHadiths = curated?.distinctHadithCount || 0;
    const curatedRoutes = curated?.totalChainCount || 0;
    const indexedHadiths = indexed?.hadiths || 0;
    const indexedRoutes = indexed?.routes || 0;
    const combinedDisplay = indexedHadiths > 0 ? indexedHadiths : curatedHadiths;
    return {
      curatedHadiths,
      curatedRoutes,
      indexedHadiths,
      indexedRoutes,
      combinedDisplay
    };
  };

  const filteredFemales = useMemo(() => {
    const normQ = normalizeHadithArabicSearch(searchText);
    return femaleNarrators
      .filter((n) => {
        if (categoryFilter === 'mothers' && !n.isMotherOfBelievers) return false;
        if (categoryFilter === 'sahabiyat' && n.tabaqah !== 'sahabi') return false;
        if (categoryFilter === 'tabiiyat-later' && n.tabaqah === 'sahabi') return false;
        if (normQ) {
          const hay = normalizeHadithArabicSearch(
            `${n.shortName} ${n.fullName} ${n.kunyahAndLaqab} ${n.nisbahAndCity} ${n.tabaqahLabel} ${(n.aliases || []).join(' ')}`
          );
          if (!hay.includes(normQ)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const countA = getRealHadithCountsForFemale(a.id).combinedDisplay;
        const countB = getRealHadithCountsForFemale(b.id).combinedDisplay;
        if (countB !== countA) return countB - countA;
        if (a.isMotherOfBelievers && !b.isMotherOfBelievers) return -1;
        if (!a.isMotherOfBelievers && b.isMotherOfBelievers) return 1;
        return a.shortName.localeCompare(b.shortName, 'ar');
      });
  }, [femaleNarrators, categoryFilter, searchText, narratorStatsMap, coverageStatus]);

  const selectedFemale = useMemo(() => {
    if (!selectedNarratorId) return null;
    const found = narrators[selectedNarratorId];
    return found && found.gender === 'female' ? found : null;
  }, [selectedNarratorId, narrators]);

  // Fetch paginated real indexed Hadiths for selected female narrator
  useEffect(() => {
    if (!selectedFemale) {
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
    if (indexedBookFilter !== 'all') params.set('bookId', indexedBookFilter);

    cachedFetchJson<{
      ok: boolean;
      items?: IndexedNarratorHadithItem[];
      total?: number;
      totalPages?: number;
    }>(
      `/api/hadith/isnad-index/narrator/${encodeURIComponent(selectedFemale.id)}/hadiths?${params.toString()}`,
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
  }, [selectedFemale?.id, indexedPage, indexedBookFilter]);

  useEffect(() => {
    setIndexedPage(1);
    setIndexedBookFilter('all');
  }, [selectedNarratorId]);

  const totalFemaleIndexedHadiths = useMemo(() => {
    if (!coverageStatus?.narratorsSummary.femaleNarratorHadithCounts) return 0;
    return Object.values(coverageStatus.narratorsSummary.femaleNarratorHadithCounts).reduce(
      (sum, item) => sum + (item.hadiths || 0),
      0
    );
  }, [coverageStatus]);

  // =========================================================================
  // 8-POINT COMPLETE BIOGRAPHY & INTERACTIVE ISNAD VIEW FOR A FEMALE NARRATOR
  // =========================================================================
  if (selectedFemale) {
    const curatedLinkedHadiths = hadiths.filter(
      (h) =>
        h.companionId === selectedFemale.id ||
        h.chains.some((c) => c.narratorIds.includes(selectedFemale.id))
    );
    const counts = getRealHadithCountsForFemale(selectedFemale.id);
    const graphTeachers = selectedFemale.teacherIds
      .map((id) => narrators[id])
      .filter((x): x is NarratorRecord => Boolean(x));
    const graphStudents = selectedFemale.studentIds
      .map((id) => narrators[id])
      .filter((x): x is NarratorRecord => Boolean(x));

    return (
      <div className="space-y-6" dir="rtl">
        {/* Top Return Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectNarratorId(null)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center gap-2 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#171918] border-white/10 text-neutral-100 hover:bg-white/10'
                : 'bg-white border-[#DFD8C4] text-[var(--he-accent)] hover:bg-[var(--he-surface-alt)]'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى قائمة الصحابيات والراويات</span>
          </button>

          <span
            className="text-xs font-black px-3 py-1.5 rounded-xl border"
            style={{
              backgroundColor: isDark ? 'rgba(190, 24, 93, 0.18)' : '#FDF2F8',
              borderColor: isDark ? '#F472B6' : '#DB2777',
              color: isDark ? '#FBCFE8' : '#9D174D'
            }}
          >
            {selectedFemale.isMotherOfBelievers
              ? 'من أمهات المؤمنين رضي الله عنهن'
              : selectedFemale.tabaqah === 'sahabi'
              ? 'صحابية جليلة رضي الله عنها'
              : 'راوية من رواة الحديث الثقات'}
          </span>
        </div>

        {/* Main Biography Card */}
        <article
          className="rounded-3xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--he-surface)',
            borderColor: 'var(--he-border)'
          }}
        >
          {/* 1. الاسم الكامل والنسب والكنية | 2. الطبقة */}
          <header
            className="px-6 sm:px-8 py-6 text-[#F8F5EE] space-y-3"
            style={{
              background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold" style={{ color: encyclopediaTheme.goldSoft }}>
                  ١. الاسم الكامل والنسب والكنية · ٢. الطبقة
                </div>
                <h2 className="text-xl sm:text-2xl font-black leading-snug">
                  {selectedFemale.fullName}
                </h2>
                <p className="text-xs sm:text-sm opacity-90 font-semibold">
                  {selectedFemale.kunyahAndLaqab} · {selectedFemale.nisbahAndCity}
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-black/25 border border-white/15 text-xs space-y-1 shrink-0">
                <div className="font-black" style={{ color: encyclopediaTheme.goldSoft }}>
                  {selectedFemale.tabaqahLabel}
                </div>
                <div className="opacity-90">
                  الولادة: {selectedFemale.birthYear} · الوفاة: {selectedFemale.deathYear}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
              <UserCheck className="w-4 h-4 shrink-0" style={{ color: encyclopediaTheme.goldSoft }} />
              <span className="font-bold opacity-85">رتبة التوثيق:</span>
              <span className="font-black">{selectedFemale.reliabilityGrade}</span>
            </div>
          </header>

          <div className="p-5 sm:p-8 space-y-8">
            {/* 5. عدد الأحاديث التي روتها (أرقام حقيقية مفصلة) */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                <span>٥. إحصاء الأحاديث والطرق المرتبطة بها في قاعدة البيانات</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className="rounded-2xl border p-4 space-y-1"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    في فهرس الصحيحين والمصنفات المفحوصة
                  </div>
                  <div className="text-2xl font-black tabular-nums text-[var(--he-accent)]">
                    {counts.indexedHadiths.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] opacity-75">
                    ضمن {formatArabicRouteCount(counts.indexedRoutes)} موثّقاً
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 space-y-1"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    الأحاديث المحقّقة متعددة الطرق
                  </div>
                  <div className="text-2xl font-black tabular-nums text-[#855A24] dark:text-[var(--he-gold-soft)]">
                    {counts.curatedHadiths.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] opacity-75">
                    بإجمالي {formatArabicRouteCount(counts.curatedRoutes)}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 space-y-1"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    الأمانة الإحصائية
                  </div>
                  <div className="text-xs font-bold leading-relaxed pt-1 opacity-90">
                    جميع الأرقام محسوبة مباشرة من الأسانيد المفحوصة دون تكرار أو أرقام افتراضية.
                  </div>
                </div>
              </div>
            </section>

            {/* 3. الشيوخ & 4. التلاميذ */}
            <section
              className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div
                className="rounded-2xl border p-4 sm:p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                  <GraduationCap className="w-4 h-4" />
                  <span>٣. الشيوخ الذين روت عنهم</span>
                </div>
                {graphTeachers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {graphTeachers.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (t.gender === 'female') onSelectNarratorId(t.id);
                          else onOpenAnyNarrator(t.id);
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer hover:underline ${
                          isDark
                            ? 'bg-white/5 border-white/15 text-neutral-100'
                            : 'bg-white border-stone-200 text-stone-800'
                        }`}
                      >
                        {t.shortName}
                        {t.gender === 'female' ? ' (راوية)' : ''}
                      </button>
                    ))}
                  </div>
                )}
                <div className="text-xs opacity-80 leading-relaxed">
                  <strong>في كتب التراجم:</strong> {selectedFemale.documentedTeachers.join('، ')}
                </div>
              </div>

              <div
                className="rounded-2xl border p-4 sm:p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="flex items-center gap-2 text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                  <Users className="w-4 h-4" />
                  <span>٤. التلاميذ الذين رووا عنها</span>
                </div>
                {graphStudents.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {graphStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          if (s.gender === 'female') onSelectNarratorId(s.id);
                          else onOpenAnyNarrator(s.id);
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer hover:underline ${
                          isDark
                            ? 'bg-white/5 border-white/15 text-neutral-100'
                            : 'bg-white border-stone-200 text-stone-800'
                        }`}
                      >
                        {s.shortName}
                        {s.gender === 'female' ? ' (راوية)' : ''}
                      </button>
                    ))}
                  </div>
                )}
                <div className="text-xs opacity-80 leading-relaxed">
                  <strong>في كتب التراجم:</strong> {selectedFemale.documentedStudents.join('، ')}
                </div>
              </div>
            </section>

            {/* 8. شجرة الإسناد التفاعلية للراوية (الشيوخ -> الراوية -> التلاميذ) */}
            <section
              className="pt-6 border-t space-y-4"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <GitBranch className="w-4 h-4" />
                <span>٨. شجرة الإسناد والطرق التي ظهرت فيها</span>
              </div>

              <div
                className={`rounded-2xl border p-5 space-y-5 ${
                  isDark ? 'bg-[#101312] border-white/10' : 'bg-[#FDFBF7] border-[#E7E0D3]'
                }`}
              >
                {/* Upper Layer: Teachers */}
                <div className="space-y-2 text-center">
                  <div className="text-[11px] font-extrabold opacity-70">
                    طبقة الشيوخ (المروي عنهم)
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {graphTeachers.length > 0 ? (
                      graphTeachers.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            if (t.gender === 'female') onSelectNarratorId(t.id);
                            else onOpenAnyNarrator(t.id);
                          }}
                          className="px-3.5 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-transform hover:scale-[1.02]"
                          style={{
                            backgroundColor: isDark ? '#33220B' : '#FFF4DE',
                            borderColor: isDark ? '#E59824' : '#D97706',
                            color: isDark ? '#FFE8BF' : '#6B3400'
                          }}
                        >
                          {t.shortName}
                        </button>
                      ))
                    ) : (
                      <span className="text-xs opacity-70">
                        {selectedFemale.documentedTeachers.slice(0, 3).join(' · ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Downward Arrow */}
                <div className="flex justify-center">
                  <svg width="24" height="32" viewBox="0 0 24 32" fill="none" aria-hidden="true">
                    <line x1="12" y1="0" x2="12" y2="23" stroke="#D97706" strokeWidth="2.5" />
                    <polygon points="12,32 6,21 18,21" fill="#D97706" />
                  </svg>
                </div>

                {/* Center Focus Node: This Female Narrator */}
                <div className="flex justify-center">
                  <div
                    className="px-6 py-3.5 rounded-2xl border-2 text-center shadow-sm max-w-md w-full"
                    style={{
                      backgroundColor: isDark ? 'rgba(190, 24, 93, 0.2)' : '#FDF2F8',
                      borderColor: isDark ? '#F472B6' : '#DB2777',
                      color: isDark ? '#FCE7F3' : '#831843'
                    }}
                  >
                    <div className="text-base font-black">{selectedFemale.shortName}</div>
                    <div className="text-xs font-semibold opacity-85 mt-0.5">
                      {selectedFemale.tabaqahLabel}
                    </div>
                  </div>
                </div>

                {/* Downward Arrow */}
                <div className="flex justify-center">
                  <svg width="24" height="32" viewBox="0 0 24 32" fill="none" aria-hidden="true">
                    <line x1="12" y1="0" x2="12" y2="23" stroke="#129E4B" strokeWidth="2.5" />
                    <polygon points="12,32 6,21 18,21" fill="#129E4B" />
                  </svg>
                </div>

                {/* Lower Layer: Students */}
                <div className="space-y-2 text-center">
                  <div className="text-[11px] font-extrabold opacity-70">
                    طبقة التلاميذ (الراوون عنها من الرجال والنساء)
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {graphStudents.length > 0 ? (
                      graphStudents.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            if (s.gender === 'female') onSelectNarratorId(s.id);
                            else onOpenAnyNarrator(s.id);
                          }}
                          className="px-3.5 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-transform hover:scale-[1.02]"
                          style={{
                            backgroundColor:
                              s.gender === 'female'
                                ? isDark
                                  ? 'rgba(190, 24, 93, 0.18)'
                                  : '#FDF2F8'
                                : isDark
                                ? '#0E291A'
                                : '#EBFBF1',
                            borderColor:
                              s.gender === 'female'
                                ? isDark
                                  ? '#F472B6'
                                  : '#DB2777'
                                : isDark
                                ? '#22C55E'
                                : '#129E4B',
                            color:
                              s.gender === 'female'
                                ? isDark
                                  ? '#FBCFE8'
                                  : '#9D174D'
                                : isDark
                                ? '#C9F8DA'
                                : '#0A4D24'
                          }}
                        >
                          {s.shortName}
                          {s.gender === 'female' ? ' · راوية' : ''}
                        </button>
                      ))
                    ) : (
                      <span className="text-xs opacity-75">
                        {selectedFemale.documentedStudents.slice(0, 5).join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 7. أقوال العلماء في الجرح والتعديل مع المصادر */}
            <section
              className="pt-6 border-t space-y-3"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-2 text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                <Quote className="w-4 h-4" />
                <span>٧. أقوال العلماء في الجرح والتعديل مع المصادر</span>
              </div>
              <div className="space-y-2.5">
                {selectedFemale.jarhWaTadil.map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border p-4 space-y-1 text-xs sm:text-sm leading-relaxed"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)'
                    }}
                  >
                    <div className="font-black text-[var(--he-accent)]">{q.scholar}</div>
                    <p className="font-semibold">{q.statement}</p>
                    <div className="text-[11px] opacity-75">المصدر: {q.source}</div>
                  </div>
                ))}
              </div>
              {selectedFemale.biographySources.length > 0 && (
                <div className="text-xs opacity-75 pt-1">
                  <strong>مصادر الترجمة:</strong> {selectedFemale.biographySources.join(' · ')}
                </div>
              )}
            </section>

            {/* 6. قائمة الأحاديث المرتبطة بها فعلياً (المحققة + المفهرسة من الصحيحين) */}
            <section
              className="pt-6 border-t space-y-5"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                  <BookOpen className="w-4 h-4" />
                  <span>٦. قائمة الأحاديث المرتبطة بها فعلياً وشجرة إسناد كل حديث</span>
                </div>
              </div>

              {/* Part A: Curated Multi-Chain Hadiths */}
              {curatedLinkedHadiths.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black opacity-80">
                    أحاديث محقّقة متعددة الطرق ({curatedLinkedHadiths.length})
                  </h4>
                  <div className="grid grid-cols-1 gap-3">
                    {curatedLinkedHadiths.map((h) => (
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
                          <p className="text-xs opacity-80 line-clamp-2 leading-relaxed">
                            «{h.matn}»
                          </p>
                          <div className="text-[11px] opacity-70 font-semibold">
                            {books[h.primaryBookId]?.bookTitle || h.primaryBookId} · رقم{' '}
                            {h.primaryHadithNumber} · {formatArabicRouteCount(h.chains.length)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCuratedHadith(h.id)}
                          className="px-4 py-2 rounded-xl text-xs font-black text-white shrink-0 flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                          style={{ backgroundColor: encyclopediaTheme.primary }}
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>فتح الحديث والشجرة</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Part B: Real Server-Indexed Hadiths from Sahihain & Open Library */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black opacity-80">
                    الأحاديث المرصودة في فهرس المصنفات النصية ({indexedTotal.toLocaleString('ar-EG')})
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs">
                    {[
                      { id: 'all', label: 'جميع المصنفات' },
                      { id: 'bukhari', label: 'صحيح البخاري' },
                      { id: 'muslim', label: 'صحيح مسلم' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setIndexedBookFilter(opt.id);
                          setIndexedPage(1);
                        }}
                        className="px-2.5 py-1 rounded-lg font-bold border cursor-pointer"
                        style={
                          indexedBookFilter === opt.id
                            ? {
                                backgroundColor: 'var(--primary-color)',
                                borderColor: 'var(--primary-color)',
                                color: '#fff'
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
                    <span>جارٍ تحميل الأحاديث المرتبطة من فهرس الأسانيد...</span>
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
                              <span>·</span>
                              <span>حديث رقم {item.idInBook}</span>
                              <span>·</span>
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
                            onClick={() => onOpenLiveBookHadith(item.bookId, item.idInBook)}
                            className="px-3.5 py-2 rounded-xl text-xs font-black border shrink-0 flex items-center gap-1.5 cursor-pointer hover:brightness-95"
                            style={{
                              backgroundColor: 'var(--he-surface)',
                              borderColor: 'var(--he-border)',
                              color: 'var(--he-accent)'
                            }}
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>فتح وشجرة الإسناد</span>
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
                    لم يُرصد لها حديث إضافي ضمن المصنفات المفحوصة حتى الآن؛ يمكنك استكمال فهرسة بقية
                    الكتب التسعة من لوحة «إحصائيات إنجاز شجرة الإسناد».
                  </div>
                )}
              </div>
            </section>
          </div>
        </article>
      </div>
    );
  }

  // =========================================================================
  // MAIN DIRECTORY: الصحابيات والراويات من النساء
  // =========================================================================
  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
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
          <span>العودة إلى الصفحة الرئيسية للموسوعة</span>
        </button>
      </div>

      {/* Header Banner */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-[#F8F5EE] space-y-4"
        style={{
          background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: encyclopediaTheme.goldSoft }}>
              <IslamicOrnament className="w-4 h-4" />
              <span>قسم متكامل لرواية النساء في كتب السنة النبوية</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black">الصحابيات والراويات من النساء</h2>
            <p className="text-xs sm:text-sm opacity-90 max-w-2xl leading-relaxed">
              تراجم موثّقة لأمهات المؤمنين والصحابيات الجليلات والتابعيات وأتباع التابعين والمحدّثات،
              مع ربط حقيقي بالأحاديث والأسانيد في الصحيحين وسائر مصنفات الموسوعة دون اختلاق أو تكرار.
            </p>
          </div>
        </div>

        {/* Real Statistics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-2xl bg-black/20 border border-white/10 p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black tabular-nums">
              {countsByCategory.all.toLocaleString('ar-EG')}
            </div>
            <div className="text-[11px] font-bold opacity-85 mt-0.5">إجمالي الراويات الموثّقات</div>
          </div>
          <div className="rounded-2xl bg-black/20 border border-white/10 p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black tabular-nums">
              {countsByCategory.mothers.toLocaleString('ar-EG')}
            </div>
            <div className="text-[11px] font-bold opacity-85 mt-0.5">أمهات المؤمنين</div>
          </div>
          <div className="rounded-2xl bg-black/20 border border-white/10 p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black tabular-nums">
              {countsByCategory.sahabiyat.toLocaleString('ar-EG')}
            </div>
            <div className="text-[11px] font-bold opacity-85 mt-0.5">الصحابيات الجليلات</div>
          </div>
          <div className="rounded-2xl bg-black/20 border border-white/10 p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black tabular-nums">
              {totalFemaleIndexedHadiths.toLocaleString('ar-EG')}
            </div>
            <div className="text-[11px] font-bold opacity-85 mt-0.5">رواية مفهرسة في المصنفات</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          backgroundColor: 'var(--he-surface)',
          borderColor: 'var(--he-border)'
        }}
      >
        <div className="relative">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="ابحث باسم الصحابية أو التابعية أو الكنية أو النسبة (مثلاً: عائشة، أم سلمة، عمرة، حفصة)..."
            className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-sm font-semibold focus:outline-none ${
              isDark
                ? 'bg-[#121514] border-white/10 text-neutral-100 placeholder:text-neutral-500'
                : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900 placeholder:text-stone-400'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `الكل (${countsByCategory.all})` },
              { id: 'mothers', label: `أمهات المؤمنين (${countsByCategory.mothers})` },
              { id: 'sahabiyat', label: `الصحابيات (${countsByCategory.sahabiyat})` },
              { id: 'tabiiyat-later', label: `التابعيات ومن بعدهن (${countsByCategory.later})` }
            ] as Array<{ id: FemaleCategoryFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors"
              style={
                categoryFilter === tab.id
                  ? {
                      backgroundColor: encyclopediaTheme.primary,
                      borderColor: encyclopediaTheme.primary,
                      color: '#ffffff'
                    }
                  : {
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)',
                      color: 'var(--text-primary)'
                    }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFemales.map((rec) => {
          const counts = getRealHadithCountsForFemale(rec.id);
          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => onSelectNarratorId(rec.id)}
              className="text-right rounded-2xl border p-5 space-y-3 transition-all hover:scale-[1.01] cursor-pointer flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--he-surface)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="space-y-2 w-full">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-[10.5px] font-black px-2.5 py-0.5 rounded-lg border"
                    style={{
                      backgroundColor: rec.isMotherOfBelievers
                        ? isDark
                          ? 'rgba(217, 119, 6, 0.2)'
                          : '#FFFBEB'
                        : isDark
                        ? 'rgba(190, 24, 93, 0.18)'
                        : '#FDF2F8',
                      borderColor: rec.isMotherOfBelievers
                        ? isDark
                          ? '#F59E0B'
                          : '#D97706'
                        : isDark
                        ? '#F472B6'
                        : '#DB2777',
                      color: rec.isMotherOfBelievers
                        ? isDark
                          ? '#FDE68A'
                          : '#92400E'
                        : isDark
                        ? '#FBCFE8'
                        : '#9D174D'
                    }}
                  >
                    {rec.isMotherOfBelievers
                      ? 'أم المؤمنين'
                      : rec.tabaqah === 'sahabi'
                      ? 'صحابية'
                      : 'تابعية / راوية'}
                  </span>
                  <span className="text-[11px] font-bold opacity-70">ت {rec.deathYear}</span>
                </div>

                <h3 className="text-base font-black leading-snug">{rec.shortName}</h3>
                <p className="text-xs opacity-75 line-clamp-1">{rec.kunyahAndLaqab}</p>
                <p className="text-[11px] opacity-70">{rec.tabaqahLabel}</p>
              </div>

              <div
                className="w-full pt-3 border-t flex items-center justify-between gap-2 text-xs"
                style={{ borderColor: 'var(--he-border)' }}
              >
                <span className="font-extrabold text-[var(--he-accent)] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {counts.indexedHadiths > 0
                      ? `${formatArabicHadithCount(counts.indexedHadiths)} (مفهرس)`
                      : counts.curatedHadiths > 0
                      ? `${formatArabicHadithCount(counts.curatedHadiths)} (محقّق)`
                      : 'ترجمة موثّقة'}
                  </span>
                </span>
                <span className="text-[11px] font-bold opacity-75 flex items-center gap-1">
                  <GitBranch className="w-3 h-3" />
                  <span>الترجمة والشجرة</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
