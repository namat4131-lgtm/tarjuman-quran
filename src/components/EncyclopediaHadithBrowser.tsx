import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Filter,
  GitBranch,
  Info,
  Loader2,
  RotateCcw,
  Search,
  UserCheck,
  X
} from 'lucide-react';
import { Theme } from '../types';
import {
  EncyclopediaBrowseItem,
  EncyclopediaBrowseResponse,
  EncyclopediaMatchedNarratorChip,
  HADITH_ATTRIBUTE_META,
  HadithAttributeTag,
  HadithSectionFilterKey,
  IsnadCoverageStatusResponse,
  IsnadVerificationStatus,
  JARH_TADIL_COLOR_META,
  JarhTadilGradeKey,
  NarratorRecord,
  PRIMARY_HADITH_GRADE_META
} from '../data/hadithEncyclopediaTypes';
import {
  formatArabicRouteCount,
  HadithEncyclopediaThemeSpec
} from '../data/hadithEncyclopediaThemes';
import { IslamicOrnament } from './IslamicIcons';
import { copyHadithFormatted } from '../utils/copyHadithHelper';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  cachedFetchJson,
  fetchWithRetry
} from '../utils/fastFetchCache';
import { formatCountLtr } from '../utils/apiBase';

export interface EncyclopediaBrowserSavedState {
  grade: HadithSectionFilterKey;
  bookId: string;
  q: string;
  companion: string;
  narratorId: string;
  narratorGrade: JarhTadilGradeKey | 'all';
  defect: HadithAttributeTag | 'all';
  isnadStatus: IsnadVerificationStatus | 'all';
  femaleOnly: boolean;
  page: number;
  scrollY: number;
}

interface EncyclopediaHadithBrowserProps {
  initialGrade?: HadithSectionFilterKey;
  initialBookId?: string;
  initialQuery?: string;
  initialNarratorId?: string;
  initialDefect?: HadithAttributeTag | 'all';
  savedState?: EncyclopediaBrowserSavedState | null;
  onSaveState?: (state: EncyclopediaBrowserSavedState) => void;
  coverageStatus: IsnadCoverageStatusResponse | null;
  fallbackGradeBreakdown?: IsnadCoverageStatusResponse['gradeBreakdown'] | null;
  statsLoading?: boolean;
  narrators: Record<string, NarratorRecord>;
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  theme: Theme;
  onOpenStandaloneHadith: (bookId: string, idInBook: number) => void;
  onSelectNarrator: (narratorId: string) => void;
  onBack: () => void;
}

const BOOK_OPTIONS = [
  { id: 'all', label: 'جميع المصنفات (25 كتاباً)' },
  { id: 'bukhari', label: 'صحيح البخاري' },
  { id: 'muslim', label: 'صحيح مسلم' },
  { id: 'abu-dawud', label: 'سنن أبي داود' },
  { id: 'tirmidhi', label: 'جامع الترمذي' },
  { id: 'nasai', label: 'سنن النسائي' },
  { id: 'ibn-majah', label: 'سنن ابن ماجه' },
  { id: 'malik', label: 'موطأ الإمام مالك' },
  { id: 'ahmad', label: 'مسند الإمام أحمد' },
  { id: 'darimi', label: 'سنن الدارمي' },
  { id: 'aladab-almufrad', label: 'الأدب المفرد' },
  { id: 'shamail', label: 'الشمائل المحمدية' },
  { id: 'bulugh', label: 'بلوغ المرام من أدلة الأحكام' },
  { id: 'riyad', label: 'رياض الصالحين' },
  { id: 'nawawi40', label: 'الأربعون النووية' },
  { id: 'qudsi40', label: 'الأربعون القدسية' },
  { id: 'ibn-khuzaymah', label: 'صحيح ابن خزيمة' },
  { id: 'ibn-hibban', label: 'صحيح ابن حبان' },
  { id: 'hakim', label: 'المستدرك على الصحيحين' },
  { id: 'daraqutni', label: 'سنن الدارقطني' },
  { id: 'abu-yala', label: 'مسند أبي يعلى الموصلي' },
  { id: 'bazzar', label: 'مسند البزار (البحر الزخار)' },
  { id: 'abd-al-razzaq', label: 'مصنف عبد الرزاق' },
  { id: 'bayhaqi', label: 'السنن الكبرى للبيهقي' },
  { id: 'tabarani', label: 'المعجم الكبير للطبراني' },
  { id: 'ibn-abi-shaybah', label: 'مصنف ابن أبي شيبة' }
];

const NARRATOR_GRADE_FILTER_OPTIONS: Array<{ id: JarhTadilGradeKey | 'all'; label: string }> = [
  { id: 'all', label: 'جميع أحكام الرواة' },
  { id: 'sahabi', label: 'صحابي / صحابية' },
  { id: 'thiqah-thabt', label: 'ثقة ثبت / ثقة ثقة (أخضر داكن)' },
  { id: 'thiqah', label: 'ثقة (أخضر)' },
  { id: 'saduq-thabt', label: 'صدوق ثبت (أخضر فاتح)' },
  { id: 'saduq', label: 'صدوق / لا بأس به (أزرق)' },
  { id: 'maqbul-mastur', label: 'مقبول / مستور (أزرق سماوي)' },
  { id: 'layyin', label: 'لين الحديث / سيئ الحفظ (أصفر)' },
  { id: 'daif', label: 'ضعيف (برتقالي)' },
  { id: 'daif-jiddan', label: 'ضعيف جداً (أحمر فاتح)' },
  { id: 'matruk', label: 'متروك الحديث (أحمر)' },
  { id: 'muttaham', label: 'متهم بالكذب (أحمر داكن)' },
  { id: 'kadhdhab', label: 'كذاب / وضاع (أحمر داكن جداً)' },
  { id: 'mudallis', label: 'مدلس — وصف خاص (بنفسجي)' },
  { id: 'majhul', label: 'مجهول / لم تتوفر ترجمة (رمادي)' }
];

export const EncyclopediaHadithBrowser: React.FC<EncyclopediaHadithBrowserProps> = ({
  initialGrade = 'all',
  initialBookId = 'all',
  initialQuery = '',
  initialNarratorId = 'all',
  initialDefect = 'all',
  savedState = null,
  onSaveState,
  coverageStatus,
  fallbackGradeBreakdown = null,
  statsLoading = false,
  narrators,
  encyclopediaTheme,
  theme,
  onOpenStandaloneHadith,
  onSelectNarrator,
  onBack
}) => {
  const isDark = theme === 'dark';

  const [grade, setGrade] = useState<HadithSectionFilterKey>(savedState?.grade ?? initialGrade);
  const [bookId, setBookId] = useState<string>(savedState?.bookId ?? initialBookId);
  const [qInput, setQInput] = useState<string>(savedState?.q ?? initialQuery);
  const [appliedQ, setAppliedQ] = useState<string>(savedState?.q ?? initialQuery);
  const [companionInput, setCompanionInput] = useState<string>(savedState?.companion ?? '');
  const [appliedCompanion, setAppliedCompanion] = useState<string>(savedState?.companion ?? '');
  const [narratorId, setNarratorId] = useState<string>(savedState?.narratorId ?? initialNarratorId);
  const [narratorGrade, setNarratorGrade] = useState<JarhTadilGradeKey | 'all'>(
    savedState?.narratorGrade ?? 'all'
  );
  const [defect, setDefect] = useState<HadithAttributeTag | 'all'>(savedState?.defect ?? initialDefect);
  const [isnadStatus, setIsnadStatus] = useState<IsnadVerificationStatus | 'all'>(
    savedState?.isnadStatus ?? 'all'
  );
  const [femaleOnly, setFemaleOnly] = useState<boolean>(savedState?.femaleOnly ?? false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(
    Boolean(savedState?.narratorId && savedState.narratorId !== 'all') ||
      Boolean(savedState?.companion) ||
      Boolean(savedState?.femaleOnly)
  );
  const [showColorLegend, setShowColorLegend] = useState<boolean>(false);

  const [page, setPage] = useState<number>(savedState?.page ?? 1);
  const [items, setItems] = useState<EncyclopediaBrowseItem[]>([]);
  const [matchedNarrators, setMatchedNarrators] = useState<EncyclopediaMatchedNarratorChip[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  const reqSeqRef = useRef<number>(0);
  const restoredScrollRef = useRef<boolean>(false);
  const initialSavedScrollYRef = useRef<number>(savedState?.scrollY ?? 0);

  // Live-as-you-type debounced search for both main query and companion filter (240ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedQ((prev) => {
        if (prev !== qInput) {
          setPage(1);
          return qInput;
        }
        return prev;
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [qInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedCompanion((prev) => {
        if (prev !== companionInput) {
          setPage(1);
          return companionInput;
        }
        return prev;
      });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [companionInput]);

  // Persist current browser state upstream so returning from a Hadith preserves query, filters, page & scroll
  useEffect(() => {
    if (!onSaveState) return;
    onSaveState({
      grade,
      bookId,
      q: qInput,
      companion: companionInput,
      narratorId,
      narratorGrade,
      defect,
      isnadStatus,
      femaleOnly,
      page,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0
    });
  }, [
    grade,
    bookId,
    qInput,
    companionInput,
    narratorId,
    narratorGrade,
    defect,
    isnadStatus,
    femaleOnly,
    page,
    onSaveState
  ]);

  const sortedNarrators = useMemo(() => {
    return Object.values(narrators)
      .filter((n) => n.id !== 'prophet-muhammad')
      .sort((a, b) => a.shortName.localeCompare(b.shortName, 'ar'));
  }, [narrators]);

  const gb = coverageStatus?.gradeBreakdown || fallbackGradeBreakdown;
  const hasStatsCounts = Boolean(gb || coverageStatus?.overall.processedHadiths);

  const sectionTabs: Array<{
    key: HadithSectionFilterKey;
    label: string;
    count: number | null;
    accentHex: string;
    isOverlap?: boolean;
  }> = useMemo(
    () => [
      {
        key: 'all',
        label: 'جميع الأحاديث الفريدة',
        count: hasStatsCounts ? (gb?.totalUniqueHadiths ?? coverageStatus?.overall.processedHadiths ?? null) : null,
        accentHex: encyclopediaTheme.primary
      },
      {
        key: 'sahih',
        label: 'الصحيحة',
        count: gb?.primaryGrades.sahih ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META.sahih.solidHex
      },
      {
        key: 'hasan',
        label: 'الحسنة',
        count: gb?.primaryGrades.hasan ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META.hasan.solidHex
      },
      {
        key: 'daif',
        label: 'الضعيفة',
        count: gb?.primaryGrades.daif ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META.daif.solidHex
      },
      {
        key: 'daif-jiddan',
        label: 'الضعيفة جداً',
        count: gb?.primaryGrades['daif-jiddan'] ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META['daif-jiddan'].solidHex
      },
      {
        key: 'munkar',
        label: 'المنكرة',
        count: gb?.attributes.munkar ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.munkar.solidHex,
        isOverlap: true
      },
      {
        key: 'shadh',
        label: 'الشاذة',
        count: gb?.attributes.shadh ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.shadh.solidHex,
        isOverlap: true
      },
      {
        key: 'malul',
        label: 'المعلولة',
        count: gb?.attributes.malul ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.malul.solidHex,
        isOverlap: true
      },
      {
        key: 'mawdu',
        label: 'الموضوعة والمكذوبة',
        count: gb?.primaryGrades.mawdu ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META.mawdu.solidHex
      },
      {
        key: 'unverified',
        label: 'مرفوع/غير محسوم لم يتحدد حكمه',
        count: gb?.primaryGrades.unverified ?? 0,
        accentHex: PRIMARY_HADITH_GRADE_META.unverified.solidHex
      },
      {
        key: 'mauquf',
        label: 'الموقوفة (آثار الصحابة)',
        count: coverageStatus?.attributionReconciliation?.mauquf ?? gb?.attributes.mauquf ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.mauquf.solidHex
      },
      {
        key: 'maqtu',
        label: 'المقطوعة (آثار التابعين)',
        count: coverageStatus?.attributionReconciliation?.maqtu ?? gb?.attributes.maqtu ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.maqtu.solidHex
      },
      {
        key: 'disputed',
        label: 'فيها خلاف بين العلماء',
        count: gb?.attributes.disputed ?? 0,
        accentHex: HADITH_ATTRIBUTE_META.disputed.solidHex,
        isOverlap: true
      }
    ],
    [gb, coverageStatus, encyclopediaTheme.primary]
  );

  useEffect(() => {
    const controller = new AbortController();
    const myReqSeq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('grade', grade);
    if (bookId !== 'all') params.set('bookId', bookId);
    if (appliedQ.trim()) params.set('q', appliedQ.trim());
    if (appliedCompanion.trim()) params.set('companion', appliedCompanion.trim());
    if (narratorId !== 'all') params.set('narratorId', narratorId);
    if (narratorGrade !== 'all') params.set('narratorGrade', narratorGrade);
    if (defect !== 'all') params.set('defect', defect);
    if (isnadStatus !== 'all') params.set('isnadStatus', isnadStatus);
    if (femaleOnly) params.set('femaleOnly', '1');
    params.set('page', String(page));
    params.set('limit', '20');

    const url = `/api/hadith/encyclopedia/browse?${params.toString()}`;

    cachedFetchJson<EncyclopediaBrowseResponse & { error?: string }>(url, {
      ttlMs: 120_000,
      timeoutMs: DEFAULT_API_TIMEOUT_MS,
      retries: DEFAULT_API_RETRIES,
      forceRefresh: retryCounter > 0,
      fetchInit: { signal: controller.signal }
    })
      .then((res) => {
        if (controller.signal.aborted || myReqSeq !== reqSeqRef.current) return;
        if (res && res.ok) {
          setItems(Array.isArray(res.items) ? res.items : []);
          setMatchedNarrators(Array.isArray(res.matchedNarrators) ? res.matchedNarrators : []);
          setTotal(Number(res.total) || 0);
          setTotalPages(Number(res.totalPages) || 1);
          if (!restoredScrollRef.current && initialSavedScrollYRef.current > 0) {
            restoredScrollRef.current = true;
            const y = initialSavedScrollYRef.current;
            requestAnimationFrame(() => {
              window.scrollTo({ top: y, behavior: 'auto' });
            });
          }
        } else {
          setError(res?.error || 'تعذّر جلب سجلات الموسوعة.');
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || myReqSeq !== reqSeqRef.current) return;
        setError('تعذّر الاتصال بخادم الموسوعة أو انتهت مهلة الطلب. يرجى إعادة المحاولة.');
      })
      .finally(() => {
        if (!controller.signal.aborted && myReqSeq === reqSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    grade,
    bookId,
    appliedQ,
    appliedCompanion,
    narratorId,
    narratorGrade,
    defect,
    isnadStatus,
    femaleOnly,
    page,
    retryCounter
  ]);

  const handleOpenHadithSavingScroll = (itemBookId: string, itemIdInBook: number) => {
    if (onSaveState) {
      onSaveState({
        grade,
        bookId,
        q: qInput,
        companion: companionInput,
        narratorId,
        narratorGrade,
        defect,
        isnadStatus,
        femaleOnly,
        page,
        scrollY: typeof window !== 'undefined' ? window.scrollY : 0
      });
    }
    onOpenStandaloneHadith(itemBookId, itemIdInBook);
  };

  const handleCopyItem = async (item: EncyclopediaBrowseItem) => {
    const key = `${item.bookId}-${item.idInBook}`;
    let fullTextToCopy = item.excerpt;
    try {
      const resp = await fetchWithRetry(
        `/api/hadith/encyclopedia/hadith/${encodeURIComponent(item.bookId)}/${item.idInBook}`,
        { timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
      );
      if (resp.ok) {
        const detail = await resp.json();
        if (detail?.ok && detail.fullText) {
          fullTextToCopy = detail.fullText;
        }
      }
    } catch {
      // gracefully fall back to excerpt if offline
    }
    const companionLabel =
      item.companionId && narrators[item.companionId]
        ? narrators[item.companionId].shortName
        : item.companionNameAr || undefined;
    const res = await copyHadithFormatted({
      text: fullTextToCopy,
      companionNameAr: companionLabel,
      bookTitleAr: item.bookTitleAr,
      hadithNumber: item.idInBook,
      gradeLabelAr: item.primaryGradeLabelAr
    });
    if (res.ok) {
      setCopiedId(key);
      setManualCopyText(null);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2200);
    } else {
      setManualCopyText(res.formatted);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQ(qInput);
    setAppliedCompanion(companionInput);
    setPage(1);
  };

  const handleResetFilters = () => {
    setGrade('all');
    setBookId('all');
    setQInput('');
    setAppliedQ('');
    setCompanionInput('');
    setAppliedCompanion('');
    setNarratorId('all');
    setNarratorGrade('all');
    setDefect('all');
    setIsnadStatus('all');
    setFemaleOnly(false);
    setPage(1);
  };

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
          <span>العودة إلى الصفحة الرئيسية للموسوعة</span>
        </button>

        <button
          type="button"
          onClick={() => setShowColorLegend((v) => !v)}
          className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <Info className="w-3.5 h-3.5 text-[var(--he-accent)]" />
          <span>{showColorLegend ? 'إخفاء دليل ألوان الجرح والتعديل' : 'دليل ألوان الرواة والأحكام'}</span>
        </button>
      </div>

      {/* Header Banner */}
      <div
        className="rounded-3xl p-6 sm:p-7 text-[#F8F5EE] space-y-3"
        style={{
          background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold" style={{ color: encyclopediaTheme.goldSoft }}>
          <IslamicOrnament className="w-4 h-4" />
          <span>الفهرس الحديثي الشامل لجميع السجلات الفعلية في قاعدة البيانات</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black">
          أقسام الأحاديث بحسب الحكم الحديثي الموثّق
        </h2>
        <p className="text-xs sm:text-sm opacity-90 max-w-3xl leading-relaxed">
          جميع الأعداد أدناه محسوبة مباشرة من{' '}
          <strong className="tabular-nums inline-block" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            {hasStatsCounts
              ? formatCountLtr(gb?.totalUniqueHadiths ?? coverageStatus?.overall.processedHadiths ?? 0)
              : statsLoading
              ? '...'
              : '—'}
          </strong>{' '}
          حديثاً فريداً مفحوصاً عبر المصنفات المعتمدة. لكل حديث حكم أساسي واحد دون تكرار في الإجمالي،
          بينما تُسجّل الأوصاف المتداخلة (كالمنكر والشاذ والمعلول والخلاف العلمي) بشكل مستقل،
          ولكل حديث صفحته المستقلة وشجرة إسناده التفاعلية.
        </p>
        {coverageStatus?.updatedAt && (
          <div className="text-[11px] opacity-80">
            آخر تحديث للفهرس الفعلي:{' '}
            {new Date(coverageStatus.updatedAt).toLocaleString('ar-EG')}
          </div>
        )}
      </div>

      {/* Optional 13-Tier Jarh wa Ta'dil Color Guide */}
      {showColorLegend && (
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--he-accent)]">
              نظام ألوان الجرح والتعديل للرواة (مستقل تماماً عن درجة الحديث)
            </h3>
            <p className="text-xs opacity-80 leading-relaxed">
              لون الراوي يعبّر عن حكم علماء الجرح والتعديل عليه، بينما لون بطاقة الحديث يعبّر عن درجة
              الحديث. قد يكون الحديث ضعيفاً للانقطاع مع كون رواته ثقات، وقد يكون المدلس ثقةً ولا يُساوى
              بالضعيف أو الكذاب.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {Object.values(JARH_TADIL_COLOR_META)
              .filter((m) => m.key !== 'prophet')
              .map((spec) => (
                <div
                  key={spec.key}
                  className="rounded-xl border p-3 flex items-start gap-2.5"
                  style={{
                    backgroundColor: isDark ? spec.bgDark : spec.bgLight,
                    borderColor: isDark ? spec.borderDark : spec.borderLight
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm shrink-0 mt-0.5"
                    style={{ backgroundColor: spec.solidHex }}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <div
                      className="font-black"
                      style={{ color: isDark ? spec.textDark : spec.textLight }}
                    >
                      {spec.label}
                    </div>
                    <div className="text-[11px] opacity-85 leading-snug">{spec.shortDesc}</div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 9-Category + Overlap Interactive Filter Strip */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {sectionTabs.map((tab) => {
            const active = grade === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setGrade(tab.key);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors flex items-center gap-2 whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: tab.accentHex,
                        borderColor: tab.accentHex,
                        color: '#ffffff'
                      }
                    : {
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)',
                        color: 'var(--text-primary)'
                      }
                }
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: active ? '#ffffff' : tab.accentHex }}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-90" dir="ltr">
                  ({hasStatsCounts && tab.count !== null ? formatCountLtr(tab.count) : '...'})
                </span>
              </button>
            );
          })}
        </div>

        {/* Comprehensive Search & Multi-Faceted Filters (Requirement 9) */}
        <form onSubmit={handleSearchSubmit} className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--he-border)' }}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="ابحث في المتن أو السند أو اسم راوٍ (عائشة، الزهري، البخاري، حديث النية)..."
                className={`w-full pr-10 pl-8 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold focus:outline-none ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100 placeholder:text-neutral-500'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900 placeholder:text-stone-400'
                }`}
              />
              {qInput && (
                <button
                  type="button"
                  onClick={() => {
                    setQInput('');
                    setAppliedQ('');
                    setPage(1);
                  }}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <select
                value={bookId}
                onChange={(e) => {
                  setBookId(e.target.value);
                  setPage(1);
                }}
                aria-label="تصفية حسب المصنف"
                className={`w-full px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900'
                }`}
              >
                {BOOK_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: encyclopediaTheme.primary }}
              >
                بحث وتصفية
              </button>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className="px-3 py-2.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--he-surface-alt)', borderColor: 'var(--he-border)' }}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>فلاتر متقدمة</span>
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                title="إعادة تعيين جميع الفلاتر"
                className="p-2.5 rounded-xl border cursor-pointer"
                style={{ backgroundColor: 'var(--he-surface-alt)', borderColor: 'var(--he-border)' }}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
              <input
                type="text"
                value={companionInput}
                onChange={(e) => setCompanionInput(e.target.value)}
                placeholder="اسم الصحابي أو الصحابية (مثلاً: أبو هريرة، عائشة)..."
                className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100 placeholder:text-neutral-500'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900 placeholder:text-stone-400'
                }`}
              />

              <select
                value={narratorId}
                onChange={(e) => {
                  setNarratorId(e.target.value);
                  setPage(1);
                }}
                aria-label="تصفية حسب الراوي"
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900'
                }`}
              >
                <option value="all">جميع الرواة (رجال ونساء)</option>
                {sortedNarrators.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.shortName} {n.gender === 'female' ? '(راوية)' : ''}
                  </option>
                ))}
              </select>

              <select
                value={narratorGrade}
                onChange={(e) => {
                  setNarratorGrade(e.target.value as JarhTadilGradeKey | 'all');
                  setPage(1);
                }}
                aria-label="تصفية حسب حكم الراوي"
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900'
                }`}
              >
                {NARRATOR_GRADE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                value={defect}
                onChange={(e) => {
                  setDefect(e.target.value as HadithAttributeTag | 'all');
                  setPage(1);
                }}
                aria-label="تصفية حسب نوع العلة أو الوصف"
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900'
                }`}
              >
                <option value="all">جميع الأوصاف والعلل</option>
                {Object.values(HADITH_ATTRIBUTE_META).map((attr) => (
                  <option key={attr.key} value={attr.key}>
                    {attr.label}
                  </option>
                ))}
              </select>

              <select
                value={isnadStatus}
                onChange={(e) => {
                  setIsnadStatus(e.target.value as IsnadVerificationStatus | 'all');
                  setPage(1);
                }}
                aria-label="تصفية حسب حالة شجرة الإسناد"
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-[#121514] border-white/10 text-neutral-100'
                    : 'bg-[#FAF8F2] border-[#DFD8C4] text-stone-900'
                }`}
              >
                <option value="all">جميع حالات الإسناد</option>
                <option value="complete">إسناد مكتمل وشجرة كاملة</option>
                <option value="incomplete">إسناد مختصر / معلّق</option>
                <option value="insufficient">بيانات إسناد غير متوفرة</option>
              </select>

              <label className="flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer select-none" style={{ borderColor: 'var(--he-border)' }}>
                <input
                  type="checkbox"
                  checked={femaleOnly}
                  onChange={(e) => {
                    setFemaleOnly(e.target.checked);
                    setPage(1);
                  }}
                />
                <span>الأحاديث التي في سندها صحابية أو راوية</span>
              </label>
            </div>
          )}
        </form>
      </div>

      {/* Matched Narrators Disambiguation Strip (Prevents conflating similarly named narrators!) */}
      {matchedNarrators.length > 0 && (
        <div
          className="rounded-2xl border p-4 space-y-2.5"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-black text-[var(--he-accent)]">
              <UserCheck className="w-4 h-4" />
              <span>رواة وصحابيات مطابقون للبحث (كل راوٍ بمعرّفه المستقل):</span>
            </div>
            {narratorId !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setNarratorId('all');
                  setPage(1);
                }}
                className="text-[11px] font-bold underline cursor-pointer opacity-80 hover:opacity-100"
              >
                إلغاء تحديد الراوي
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {matchedNarrators.map((mn) => {
              const isSelected = narratorId === mn.id;
              return (
                <div
                  key={mn.id}
                  className="inline-flex items-center rounded-xl border overflow-hidden text-xs font-bold"
                  style={{
                    backgroundColor: isSelected ? encyclopediaTheme.primary : 'var(--he-surface-alt)',
                    borderColor: isSelected ? encyclopediaTheme.primary : 'var(--he-border)',
                    color: isSelected ? '#FFFFFF' : undefined
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setNarratorId(isSelected ? 'all' : mn.id);
                      setPage(1);
                    }}
                    className="px-3 py-1.5 cursor-pointer flex items-center gap-1.5 hover:opacity-90"
                  >
                    <span>{mn.shortName}</span>
                    {mn.gender === 'female' && (
                      <span className="text-[10px] opacity-85">(راوية)</span>
                    )}
                    <span className="tabular-nums opacity-80" dir="ltr">
                      ({formatCountLtr(mn.hadithCount)})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectNarrator(mn.id)}
                    title={`عرض ترجمة ${mn.shortName}`}
                    className="px-2 py-1.5 border-r text-[10px] font-black cursor-pointer hover:opacity-90"
                    style={{ borderColor: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--he-border)' }}
                  >
                    الترجمة
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual Copy Fallback Box */}
      {manualCopyText && (
        <div
          className="rounded-2xl border p-4 space-y-2"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-black text-[var(--he-accent)]">
            <span>تعذّر النسخ التلقائي — يمكنك تحديد النص ونسخه مباشرة:</span>
            <button
              type="button"
              onClick={() => setManualCopyText(null)}
              className="underline cursor-pointer"
            >
              إغلاق
            </button>
          </div>
          <textarea
            readOnly
            value={manualCopyText}
            onFocus={(e) => e.currentTarget.select()}
            rows={4}
            className="w-full rounded-xl border p-3 text-xs leading-relaxed bg-transparent"
            style={{ borderColor: 'var(--he-border)' }}
          />
        </div>
      )}

      {/* Results Count Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold px-1">
        <div className="flex items-center gap-2">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 opacity-80">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--he-accent)]" />
              <span>جارٍ تحميل النتائج من الخادم...</span>
            </span>
          ) : error ? (
            <span className="opacity-75">تعذّر جلب عدد النتائج</span>
          ) : (
            <span>
              النتائج المطابقة الفعلية:{' '}
              <strong
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
                className="inline-block text-sm font-black tabular-nums text-[var(--he-accent)]"
              >
                {formatCountLtr(total)}
              </strong>{' '}
              حديثاً
            </span>
          )}
          {narratorId !== 'all' && narrators[narratorId] && (
            <span className="text-[11px] font-black text-[var(--he-accent)]">
              · مرويات: {narrators[narratorId].shortName}
            </span>
          )}
        </div>
        {!loading && !error && (
          <div className="tabular-nums opacity-75">
            صفحة{' '}
            <span dir="ltr" className="inline-block">
              {formatCountLtr(page)}
            </span>{' '}
            من{' '}
            <span dir="ltr" className="inline-block">
              {formatCountLtr(totalPages)}
            </span>
          </div>
        )}
      </div>

      {/* Results List */}
      {loading ? (
        <div
          className="rounded-2xl border p-12 flex items-center justify-center gap-2 text-sm font-bold"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <Loader2 className="w-5 h-5 animate-spin text-[var(--he-accent)]" />
          <span>جارٍ البحث...</span>
        </div>
      ) : error ? (
        <div
          className="rounded-2xl border p-6 text-center space-y-3"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <div className="text-sm font-bold text-rose-700 dark:text-rose-300">{error}</div>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center space-y-2"
          style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        >
          <div className="text-sm font-black">لا توجد سجلات مطابقة لمعايير البحث والتصفية الحالية</div>
          <p className="text-xs opacity-75">جرّب تخفيف بعض الفلاتر أو إعادة التعيين لعرض كافة الأحاديث.</p>
        </div>
      ) : (
        <div className="space-y-3 scroll-smooth-isolated">
          {items.map((item) => {
            const isMauquf = item.attributionKind === 'mauquf' || item.attributes?.includes('mauquf');
            const isMaqtu = item.attributionKind === 'maqtu' || item.attributes?.includes('maqtu');
            const gSpec = PRIMARY_HADITH_GRADE_META[item.primaryGrade || 'unverified'];
            const badgeColor = isMauquf
              ? HADITH_ATTRIBUTE_META.mauquf.solidHex
              : isMaqtu
              ? HADITH_ATTRIBUTE_META.maqtu.solidHex
              : gSpec.solidHex;
            const badgeTextColor = isMauquf
              ? isDark
                ? '#7DD3FC'
                : '#0369A1'
              : isMaqtu
              ? isDark
                ? '#C4B5FD'
                : '#6D28D9'
              : isDark
              ? gSpec.textDark
              : gSpec.textLight;
            const displayGradeLabel = isMauquf
              ? item.primaryGradeLabelAr?.includes('موقوف')
                ? item.primaryGradeLabelAr
                : 'موقوف (أثر صحابي)'
              : isMaqtu
              ? item.primaryGradeLabelAr?.includes('مقطوع')
                ? item.primaryGradeLabelAr
                : 'مقطوع (أثر تابعي)'
              : item.primaryGradeLabelAr;
            return (
              <article
                key={`${item.bookId}-${item.idInBook}`}
                className="rounded-2xl border p-5 space-y-3 virtual-row-isolated select-text"
                style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
              >
                {/* Clean unboxed metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-extrabold">
                    <span className="text-[var(--he-accent)]">{item.bookTitleAr}</span>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                    <span className="tabular-nums">حديث رقم {item.idInBook}</span>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                    <span className="opacity-80">{item.chapterTitleAr}</span>
                  </div>

                  <div
                    className="font-black flex items-center gap-1.5"
                    style={{ color: badgeTextColor }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: badgeColor }}
                      aria-hidden="true"
                    />
                    <span>{displayGradeLabel}</span>
                  </div>
                </div>

                {/* Excerpt */}
                <p className="text-sm sm:text-base font-bold leading-relaxed">
                  {item.excerpt}
                  {item.excerpt.length >= 215 ? '...' : ''}
                </p>

                {/* Secondary info & Scholar summary */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-xs" style={{ borderColor: 'var(--he-border)' }}>
                  <div className="flex flex-wrap items-center gap-2 opacity-85">
                    {item.companionNameAr && (
                      <span>
                        الراوي الأعلى:{' '}
                        {item.companionId && narrators[item.companionId] ? (
                          <button
                            type="button"
                            onClick={() => onSelectNarrator(item.companionId!)}
                            className="font-black underline cursor-pointer text-[var(--he-accent)]"
                          >
                            {narrators[item.companionId].shortName}
                          </button>
                        ) : (
                          <strong>{item.companionNameAr}</strong>
                        )}
                      </span>
                    )}
                    {item.companionNameAr && (
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                    )}
                    <span>{formatArabicRouteCount(item.routesCount)}</span>
                    {item.attributes.length > 0 && (
                      <>
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                        <span className="font-bold">
                          {item.attributes
                            .slice(0, 3)
                            .map((a) => HADITH_ATTRIBUTE_META[a]?.label || a)
                            .join(' / ')}
                        </span>
                      </>
                    )}
                    {item.hasFemaleNarrator && (
                      <>
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                        <span className="font-bold text-pink-700 dark:text-pink-300">
                          في سنده راوية من النساء
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyItem(item)}
                      className="px-3 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition-colors"
                      style={{
                        backgroundColor:
                          copiedId === `${item.bookId}-${item.idInBook}`
                            ? '#059669'
                            : 'var(--he-surface-alt)',
                        borderColor:
                          copiedId === `${item.bookId}-${item.idInBook}`
                            ? '#059669'
                            : 'var(--he-border)',
                        color:
                          copiedId === `${item.bookId}-${item.idInBook}` ? '#FFFFFF' : undefined
                      }}
                    >
                      {copiedId === `${item.bookId}-${item.idInBook}` ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تم نسخ الحديث</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ الحديث</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenHadithSavingScroll(item.bookId, item.idInBook)}
                      className="px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: encyclopediaTheme.primary }}
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>صفحة الحديث وشجرة الإسناد</span>
                    </button>
                  </div>
                </div>

                {item.scholarSummary && (
                  <div className="text-[11px] opacity-75 leading-relaxed">
                    أقوال المحققين: {item.scholarSummary}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(1)}
            className="px-3 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            الأولى
          </button>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابق</span>
          </button>
          <span className="text-xs font-black tabular-nums px-3" dir="ltr">
            {formatCountLtr(page)} / {formatCountLtr(totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <span>التالي</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(totalPages)}
            className="px-3 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            الأخيرة
          </button>
        </div>
      )}
    </div>
  );
};
