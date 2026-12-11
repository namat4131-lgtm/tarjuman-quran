import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  GitBranch,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Users
} from 'lucide-react';
import { Theme } from '../types';
import {
  SupplementAuditReport,
  SupplementNarratorAuditRow
} from '../data/hadithEncyclopediaTypes';
import { HadithEncyclopediaThemeSpec } from '../data/hadithEncyclopediaThemes';
import { IslamicOrnament } from './IslamicIcons';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  fetchWithRetry
} from '../utils/fastFetchCache';

interface HadithSupplementDashboardProps {
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  theme: Theme;
  onRefreshCoverage: () => void;
  onSelectNarrator: (narratorId: string) => void;
  onBrowseNarratorHadiths: (narratorId: string) => void;
  onOpenBookInBrowser: (bookId: string) => void;
  onBack: () => void;
}

type AuditTab = 'narrators' | 'incomplete' | 'review-queue';
type NarratorAuditFilter =
  | 'all'
  | 'female'
  | 'male'
  | 'sahabi'
  | 'mudallis'
  | 'added'
  | 'incomplete';

export const HadithSupplementDashboard: React.FC<HadithSupplementDashboardProps> = ({
  encyclopediaTheme,
  theme,
  onRefreshCoverage,
  onSelectNarrator,
  onBrowseNarratorHadiths,
  onOpenBookInBrowser,
  onBack
}) => {
  const isDark = theme === 'dark';
  const [report, setReport] = useState<SupplementAuditReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningBatch, setRunningBatch] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AuditTab>('narrators');
  const [narratorFilter, setNarratorFilter] = useState<NarratorAuditFilter>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [reviewSearch, setReviewSearch] = useState<string>('');
  const [reviewBookFilter, setReviewBookFilter] = useState<string>('all');
  const [visibleNarratorCount, setVisibleNarratorCount] = useState<number>(60);
  const [visibleReviewCount, setVisibleReviewCount] = useState<number>(50);

  const loadReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithRetry('/api/hadith/supplement/report', {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES
      });
      const data = await res.json();
      const parsed: SupplementAuditReport | null =
        data && data.ok
          ? (data.report as SupplementAuditReport) ||
            (Array.isArray(data.narratorAuditRows) ? (data as SupplementAuditReport) : null)
          : null;
      if (parsed) {
        setReport(parsed);
      } else {
        setError(data?.error || 'تعذّر تحميل تقرير الاستدراك والمراجعة.');
      }
    } catch {
      setError('تعذّر الاتصال بالخادم لقراءة تقرير مشروع الاستدراك.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const handleRunSupplementBatch = async () => {
    if (runningBatch) return;
    setRunningBatch(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetchWithRetry('/api/hadith/supplement/run-batch', {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reparseCoreBooks: false })
        }
      });
      const data = await res.json();
      const parsed: SupplementAuditReport | null =
        data && data.ok
          ? (data.report as SupplementAuditReport) ||
            (Array.isArray(data.narratorAuditRows) ? (data as SupplementAuditReport) : null)
          : null;
      if (parsed) {
        setReport(parsed);
        setNotice(
          `تم تحديث الفحص والاستدراك بنجاح: إجمالي الموسوعة الآن ${parsed.currentTotalHadithsCount.toLocaleString(
            'ar-EG'
          )} حديثاً موثّقاً.`
        );
        onRefreshCoverage();
      } else {
        setError(data?.error || 'تعذّر تشغيل دفعة الاستدراك.');
      }
    } catch {
      setError('تعذّر الاتصال بالخادم لتنفيذ دفعة الاستدراك.');
    } finally {
      setRunningBatch(false);
    }
  };

  const filteredNarrators = useMemo<SupplementNarratorAuditRow[]>(() => {
    if (!report) return [];
    const q = searchText.trim().toLowerCase();
    return report.narratorAuditRows.filter((row) => {
      if (narratorFilter === 'female' && row.gender !== 'female') return false;
      if (narratorFilter === 'male' && row.gender !== 'male') return false;
      if (narratorFilter === 'sahabi' && row.tabaqah !== 'sahabi') return false;
      if (narratorFilter === 'mudallis' && !row.isMudallis) return false;
      if (narratorFilter === 'added' && row.addedCount === 0) return false;
      if (narratorFilter === 'incomplete' && row.reviewStatus === 'complete-initial') return false;
      if (q) {
        const hay = `${row.shortName} ${row.fullName} ${row.tabaqahLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report, narratorFilter, searchText]);

  const filteredReviewQueue = useMemo(() => {
    if (!report) return [];
    const q = reviewSearch.trim().toLowerCase();
    return (report.reviewQueueSample || []).filter((item) => {
      if (reviewBookFilter !== 'all' && item.bookId !== reviewBookFilter) return false;
      if (q) {
        const hay = `${item.bookTitleAr} ${item.excerpt} ${item.reasonAr} ${item.detectedGradeLabelAr} ${item.idInBook}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report, reviewSearch, reviewBookFilter]);

  if (loading) {
    return (
      <div
        className="rounded-3xl border p-12 flex flex-col items-center justify-center gap-3 text-sm font-bold"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        dir="rtl"
      >
        <Loader2 className="w-6 h-6 animate-spin text-[var(--he-accent)]" />
        <span>جارٍ تحميل لوحة متابعة مشروع الاستدراك الشامل للأحاديث...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Header & Action Bar */}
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
          <span>العودة إلى الرئيسية</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadReport}
            disabled={loading || runningBatch}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث الأرقام</span>
          </button>

          <button
            type="button"
            onClick={handleRunSupplementBatch}
            disabled={runningBatch}
            className="px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            {runningBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ClipboardCheck className="w-3.5 h-3.5" />
            )}
            <span>
              {runningBatch ? 'جارٍ فحص وتحديث الاستدراك...' : 'إعادة فحص ومطابقة دفعات الاستدراك'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs sm:text-sm font-bold text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Title & Honest Scope Banner */}
      <section
        className="rounded-3xl border p-6 sm:p-7 space-y-4"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
              <span>مشروع الاستدراك الشامل للأحاديث النبوية المنقوصة وتدقيق الرواة</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black leading-snug">
              لوحة متابعة الاستكمال والمراجعة العلمية الحقيقية
            </h1>
          </div>

          {report?.updatedAt && (
            <div className="text-xs font-bold opacity-75">
              آخر جرد موثّق:{' '}
              {new Date(report.updatedAt).toLocaleString('ar-EG', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          )}
        </div>

        {report?.honestScopeNoteAr && (
          <div
            className="rounded-2xl border p-4 flex items-start gap-3 text-xs sm:text-sm leading-relaxed"
            style={{ backgroundColor: 'var(--he-surface-alt)', borderColor: 'var(--he-border)' }}
          >
            <Info className="w-5 h-5 shrink-0 mt-0.5 text-[var(--he-accent)]" />
            <div className="space-y-1">
              <div className="font-black text-[var(--he-accent)]">
                بيان الأمانة العلمية والنطاق الفعلي للاستدراك (دون ادعاء اكتمال وهمي):
              </div>
              <p className="opacity-90 font-semibold">{report.honestScopeNoteAr}</p>
            </div>
          </div>
        )}
      </section>

      {report && (
        <>
          {/* 8 Real Audited KPI Metric Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold opacity-75">
                <Users className="w-4 h-4 text-[var(--he-accent)]" />
                <span>الرواة المراجَعون</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-[var(--he-accent)]">
                {report.reviewedNarratorsCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold opacity-80">
                {report.maleNarratorsCount.toLocaleString('ar-EG')} رجلاً ·{' '}
                {report.femaleNarratorsCount.toLocaleString('ar-EG')} من أمهات المؤمنين والصحابيات والراويات
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold opacity-75">
                <Database className="w-4 h-4 text-[#1D3962] dark:text-[#9FC0EC]" />
                <span>الأحاديث الموجودة مسبقاً</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums">
                {report.preExistingHadithsCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold opacity-80">
                محفوظة كاملة في المصنفات العشرة الأساسية دون حذف
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{
                backgroundColor: isDark ? 'rgba(6, 78, 59, 0.25)' : '#F0FDF4',
                borderColor: isDark ? '#059669' : '#86EFAC'
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>الأحاديث الصحيحة المضافة</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-emerald-800 dark:text-emerald-200">
                +{report.addedSahihCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold text-emerald-800/80 dark:text-emerald-200/80">
                أحاديث صحيحة موثّقة ومفحوصة ضد التكرار
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{
                backgroundColor: isDark ? 'rgba(20, 83, 45, 0.25)' : '#F7FEE7',
                borderColor: isDark ? '#65A30D' : '#BEF264'
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-lime-800 dark:text-lime-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>الأحاديث الحسنة المضافة</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-lime-900 dark:text-lime-200">
                +{report.addedHasanCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold text-lime-900/80 dark:text-lime-200/80">
                أحاديث حسنة ثابتة بنصّ أهل العلم المحققين
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold opacity-75">
                <GitBranch className="w-4 h-4 text-[var(--he-accent)]" />
                <span>الطرق والأسانيد الجديدة المرتبطة</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-[var(--he-accent)]">
                +{report.newRoutesLinkedCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold opacity-80">
                تشمل الطرق الموازية المدمجة دون تكرار المتن
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{
                backgroundColor: isDark ? 'rgba(120, 53, 15, 0.22)' : '#FFFBEB',
                borderColor: isDark ? '#D97706' : '#FCD34D'
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>قائمة المراجعة والتحقيق الإضافي</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-amber-900 dark:text-amber-200">
                {report.needsVerificationCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold text-amber-900/80 dark:text-amber-200/80">
                لم تُدرج في الاستدراك الصحيح لضعفها أو حاجتها لتحقيق
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold opacity-75">
                <BookOpen className="w-4 h-4 text-[var(--he-accent)]" />
                <span>إجمالي الموسوعة الحالي</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-[var(--he-accent)]">
                {report.currentTotalHadithsCount.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold opacity-80">
                موزّعة على 15 مصنفاً حديثياً موثّقاً
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-1"
              style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold opacity-75">
                <Users className="w-4 h-4 text-purple-700 dark:text-purple-300" />
                <span>رواة لم تكتمل مراجعتهم بعد</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-purple-800 dark:text-purple-300">
                {report.incompleteReviewNarrators.length.toLocaleString('ar-EG')}
              </div>
              <div className="text-[11px] font-bold opacity-80">
                مقلّو الرواية أو محتاجون لتوسيع مصنفات إضافية
              </div>
            </div>
          </section>

          {/* Book-by-Book Supplement Batches Table */}
          <section
            className="rounded-3xl border p-5 sm:p-6 space-y-4"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-black">
                دفعات المصنفات المستدرَكة (فحص حقيقي ومنع تكرار المتون)
              </h2>
              <p className="text-xs opacity-75">
                يُقارن كل حديث في المصنفات الخمسة المضافة بجميع الأحاديث الـ 42,144 السابقة؛ فالمتن
                الموجود يُحتسب طريقاً موازياً دون تكرار، ولا يُضاف إلا ما صحّ أو حَسُن بنصّ محقق.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] font-black opacity-80"
                    style={{ borderColor: 'var(--he-border)' }}
                  >
                    <th className="py-2.5 px-3">المصنّف</th>
                    <th className="py-2.5 px-3">المفحوص</th>
                    <th className="py-2.5 px-3">صحيح مُضاف</th>
                    <th className="py-2.5 px-3">حسن مُضاف</th>
                    <th className="py-2.5 px-3">طرق موازية مدمجة</th>
                    <th className="py-2.5 px-3">قائمة المراجعة</th>
                    <th className="py-2.5 px-3">تصفّح</th>
                  </tr>
                </thead>
                <tbody>
                  {report.bookBatches.map((b) => (
                    <tr
                      key={b.bookId}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--he-border)' }}
                    >
                      <td className="py-3 px-3 font-black">{b.bookTitleAr}</td>
                      <td className="py-3 px-3 tabular-nums font-bold">
                        {b.scannedTotal.toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-black text-emerald-700 dark:text-emerald-300">
                        +{b.addedSahih.toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-black text-lime-700 dark:text-lime-300">
                        +{b.addedHasan.toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-bold text-[var(--he-accent)]">
                        {b.linkedParallelRoutes.toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-bold text-amber-700 dark:text-amber-300">
                        {b.sentToReviewQueue.toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => onOpenBookInBrowser(b.bookId)}
                          className="px-3 py-1 rounded-lg border text-xs font-extrabold cursor-pointer hover:brightness-95"
                          style={{
                            backgroundColor: 'var(--he-surface-alt)',
                            borderColor: 'var(--he-border)',
                            color: 'var(--he-accent)'
                          }}
                        >
                          عرض الأحاديث
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Interactive 3-Tab Audit Explorer */}
          <section
            className="rounded-3xl border overflow-hidden"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <div
              className="p-4 border-b flex flex-wrap items-center gap-2"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              {(
                [
                  {
                    id: 'narrators' as AuditTab,
                    label: `تدقيق جميع الرواة (${report.reviewedNarratorsCount.toLocaleString('ar-EG')})`
                  },
                  {
                    id: 'incomplete' as AuditTab,
                    label: `الرواة الذين لم تكتمل مراجعتهم (${report.incompleteReviewNarrators.length.toLocaleString('ar-EG')})`
                  },
                  {
                    id: 'review-queue' as AuditTab,
                    label: `قائمة المراجعة والتحقيق الإضافي (${report.needsVerificationCount.toLocaleString('ar-EG')})`
                  }
                ]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black border cursor-pointer transition-colors"
                  style={
                    activeTab === t.id
                      ? {
                          backgroundColor: encyclopediaTheme.primary,
                          borderColor: encyclopediaTheme.primary,
                          color: '#FFFFFF'
                        }
                      : {
                          backgroundColor: 'var(--he-surface)',
                          borderColor: 'var(--he-border)'
                        }
                  }
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: All Audited Narrators (Men + Women, Sahabah + Sahabiyat + Tabi'in + Mudallisin) */}
            {activeTab === 'narrators' && (
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => {
                        setSearchText(e.target.value);
                        setVisibleNarratorCount(60);
                      }}
                      placeholder="ابحث باسم الراوي أو الصحابية أو الطبقة..."
                      className="w-full pr-10 pl-4 py-2.5 rounded-xl border text-xs sm:text-sm bg-transparent outline-none"
                      style={{ borderColor: 'var(--he-border)' }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'الكل' },
                        { id: 'female', label: 'أمهات المؤمنين والصحابيات والراويات' },
                        { id: 'male', label: 'الرجال' },
                        { id: 'sahabi', label: 'الصحابة' },
                        { id: 'mudallis', label: 'الموصوفون بالتدليس' },
                        { id: 'added', label: 'أُضيفت لهم روايات' },
                        { id: 'incomplete', label: 'غير مكتمل' }
                      ] as Array<{ id: NarratorAuditFilter; label: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setNarratorFilter(f.id);
                          setVisibleNarratorCount(60);
                        }}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer"
                        style={
                          narratorFilter === f.id
                            ? {
                                backgroundColor: encyclopediaTheme.primary,
                                borderColor: encyclopediaTheme.primary,
                                color: '#FFFFFF'
                              }
                            : {
                                backgroundColor: 'var(--he-surface-alt)',
                                borderColor: 'var(--he-border)'
                              }
                        }
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs font-bold opacity-75">
                  النتائج المطابقة: {filteredNarrators.length.toLocaleString('ar-EG')} راوياً وراوية
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr
                        className="border-b text-[11px] font-black opacity-80"
                        style={{ borderColor: 'var(--he-border)' }}
                      >
                        <th className="py-2.5 px-3">الراوي / الراوية</th>
                        <th className="py-2.5 px-3">الطبقة</th>
                        <th className="py-2.5 px-3">الأحاديث الفريدة</th>
                        <th className="py-2.5 px-3">إجمالي الطرق</th>
                        <th className="py-2.5 px-3">المضاف بالاستدراك</th>
                        <th className="py-2.5 px-3">الحالة</th>
                        <th className="py-2.5 px-3">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNarrators.slice(0, visibleNarratorCount).map((row) => (
                        <tr
                          key={row.narratorId}
                          className="border-b last:border-b-0"
                          style={{ borderColor: 'var(--he-border)' }}
                        >
                          <td className="py-3 px-3 font-black">
                            <button
                              type="button"
                              onClick={() => onSelectNarrator(row.narratorId)}
                              className="text-right hover:underline cursor-pointer text-[var(--he-accent)]"
                            >
                              {row.shortName}
                            </button>
                            <div className="text-[10px] font-bold opacity-75 mt-0.5">
                              {row.isMotherOfBelievers
                                ? 'أم المؤمنين'
                                : row.gender === 'female'
                                ? 'صحابية / راوية'
                                : 'راوٍ'}
                              {row.isMudallis ? ' · وصف عام بالتدليس (تُفحص صيغة كل سند)' : ''}
                            </div>
                          </td>
                          <td className="py-3 px-3 opacity-85">{row.tabaqahLabel}</td>
                          <td className="py-3 px-3 tabular-nums font-black">
                            {row.currentIndexedCount.toLocaleString('ar-EG')}
                            {row.addedCount > 0 && (
                              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 mr-1">
                                (+{row.addedCount.toLocaleString('ar-EG')})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 tabular-nums font-bold">
                            {row.routesCount.toLocaleString('ar-EG')}
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            {row.sahihCount + row.hasanCount > 0 ? (
                              <span className="font-black text-emerald-700 dark:text-emerald-300">
                                {row.sahihCount.toLocaleString('ar-EG')} صحيح
                                {row.hasanCount > 0
                                  ? ` · ${row.hasanCount.toLocaleString('ar-EG')} حسن`
                                  : ''}
                              </span>
                            ) : (
                              <span className="opacity-60">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[11px] font-black ${
                                row.reviewStatus === 'complete-initial'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : row.reviewStatus === 'partial-needs-more-sources'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {row.reviewStatus === 'complete-initial'
                                ? 'مغطّى ومراجَع'
                                : row.reviewStatus === 'partial-needs-more-sources'
                                ? 'تغطية محدودة — يحتاج توسعة'
                                : 'لم تُرصد رواية بعد'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onSelectNarrator(row.narratorId)}
                                className="px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer hover:brightness-95"
                                style={{
                                  backgroundColor: 'var(--he-surface-alt)',
                                  borderColor: 'var(--he-border)'
                                }}
                              >
                                الترجمة
                              </button>
                              {row.currentIndexedCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onBrowseNarratorHadiths(row.narratorId)}
                                  className="px-2.5 py-1 rounded-lg border text-[11px] font-black cursor-pointer hover:brightness-95 text-[var(--he-accent)]"
                                  style={{
                                    backgroundColor: 'var(--he-surface-alt)',
                                    borderColor: 'var(--he-border)'
                                  }}
                                >
                                  أحاديثه
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredNarrators.length > visibleNarratorCount && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleNarratorCount((c) => c + 60)}
                      className="px-5 py-2 rounded-xl border text-xs font-black cursor-pointer hover:brightness-95"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      عرض المزيد ({(filteredNarrators.length - visibleNarratorCount).toLocaleString('ar-EG')} متبقٍ)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Honest List of Incomplete-Review Narrators */}
            {activeTab === 'incomplete' && (
              <div className="p-5 sm:p-6 space-y-4">
                <div
                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <strong>قائمة الشفافية العلمية:</strong> يوثّق هذا الجدول كل راوٍ أو صحابية لم
                  تكتمل مراجعة جميع مروياته بعد في المصنفات الـ 15 المربوطة حالياً، دون أي ادعاء
                  وهمي بالاكتمال.
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {report.incompleteReviewNarrators.map((nr) => (
                    <div
                      key={nr.narratorId}
                      className="rounded-2xl border p-4 flex items-start justify-between gap-3"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <div className="space-y-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectNarrator(nr.narratorId)}
                          className="text-sm font-black hover:underline cursor-pointer text-[var(--he-accent)]"
                        >
                          {nr.shortName}
                        </button>
                        <div className="text-[11px] font-bold opacity-75">
                          {nr.gender === 'female' ? 'راوية / صحابية' : 'راوٍ'} · المرصود حالياً:{' '}
                          {nr.currentIndexedCount.toLocaleString('ar-EG')} حديث
                        </div>
                        <p className="text-xs opacity-85 leading-relaxed">{nr.reasonAr}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectNarrator(nr.narratorId)}
                        className="px-3 py-1.5 rounded-lg border text-[11px] font-black shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--he-surface)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        فتح الترجمة
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Transparent Review & Verification Queue */}
            {activeTab === 'review-queue' && (
              <div className="p-5 sm:p-6 space-y-4">
                <div
                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <strong>ضابط القبول العلمي:</strong> لم تُضف هذه الروايات إلى رصيد الاستدراك
                  الصحيح لأنها ضعيفة أو مختلف فيها أو لم يرد في مصدرها النصي حكم صريح بالصحة أو
                  الحسن، وتُعرض هنا بشفافية كاملة للمراجعة والتحقيق الإضافي.
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60" />
                    <input
                      type="text"
                      value={reviewSearch}
                      onChange={(e) => {
                        setReviewSearch(e.target.value);
                        setVisibleReviewCount(50);
                      }}
                      placeholder="ابحث في قائمة المراجعة باللفظ أو رقم الحديث أو سبب الإحالة..."
                      className="w-full pr-10 pl-4 py-2.5 rounded-xl border text-xs sm:text-sm bg-transparent outline-none"
                      style={{ borderColor: 'var(--he-border)' }}
                    />
                  </div>
                  <select
                    value={reviewBookFilter}
                    onChange={(e) => {
                      setReviewBookFilter(e.target.value);
                      setVisibleReviewCount(50);
                    }}
                    className="px-3 py-2.5 rounded-xl border text-xs font-bold bg-transparent"
                    style={{ borderColor: 'var(--he-border)' }}
                  >
                    <option value="all">جميع المصنفات المستدرَكة</option>
                    {report.bookBatches.map((b) => (
                      <option key={b.bookId} value={b.bookId}>
                        {b.bookTitleAr} ({b.sentToReviewQueue.toLocaleString('ar-EG')})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-xs font-bold opacity-75">
                  المعروض من قائمة المراجعة: {filteredReviewQueue.length.toLocaleString('ar-EG')} سجلاً
                  (من أصل {report.needsVerificationCount.toLocaleString('ar-EG')} إجمالاً)
                </div>

                <div className="space-y-2.5">
                  {filteredReviewQueue.slice(0, visibleReviewCount).map((item, idx) => (
                    <div
                      key={`${item.bookId}-${item.idInBook}-${idx}`}
                      className="rounded-2xl border p-4 space-y-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-black text-[var(--he-accent)]">
                          {item.bookTitleAr} · حديث رقم {item.idInBook.toLocaleString('ar-EG')}
                        </div>
                        <span className="font-extrabold text-amber-700 dark:text-amber-300">
                          الحالة المرصودة: {item.detectedGradeLabelAr}
                        </span>
                      </div>
                      <p className="font-semibold leading-relaxed opacity-90">{item.excerpt}</p>
                      <div className="text-[11px] opacity-80">
                        <strong>سبب الإحالة للمراجعة:</strong> {item.reasonAr}
                      </div>
                    </div>
                  ))}
                </div>

                {filteredReviewQueue.length > visibleReviewCount && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleReviewCount((c) => c + 50)}
                      className="px-5 py-2 rounded-xl border text-xs font-black cursor-pointer hover:brightness-95"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      عرض المزيد ({(filteredReviewQueue.length - visibleReviewCount).toLocaleString('ar-EG')} متبقٍ)
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
