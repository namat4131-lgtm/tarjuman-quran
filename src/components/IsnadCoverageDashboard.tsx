import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  GitBranch,
  Layers,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Users
} from 'lucide-react';
import { Theme } from '../types';
import {
  HADITH_ATTRIBUTE_META,
  HadithAttributeTag,
  HadithSectionFilterKey,
  IsnadCoverageStatusResponse,
  PRIMARY_HADITH_GRADE_META,
  PrimaryHadithGrade
} from '../data/hadithEncyclopediaTypes';
import { HadithEncyclopediaThemeSpec } from '../data/hadithEncyclopediaThemes';
import { IslamicOrnament } from './IslamicIcons';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  fetchWithRetry
} from '../utils/fastFetchCache';

interface IsnadCoverageDashboardProps {
  status: IsnadCoverageStatusResponse | null;
  loading: boolean;
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  theme: Theme;
  onRefreshStatus: () => Promise<void>;
  onStatusUpdated: (nextStatus: IsnadCoverageStatusResponse) => void;
  onOpenBook: (bookId: string) => void;
  onOpenFemaleNarrators: () => void;
  onOpenEncyclopediaGrade?: (grade: HadithSectionFilterKey) => void;
  onBack: () => void;
}

export const IsnadCoverageDashboard: React.FC<IsnadCoverageDashboardProps> = ({
  status,
  loading,
  encyclopediaTheme,
  theme,
  onRefreshStatus,
  onStatusUpdated,
  onOpenBook,
  onOpenFemaleNarrators,
  onOpenEncyclopediaGrade,
  onBack
}) => {
  const isDark = theme === 'dark';
  const [processing, setProcessing] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [activeBookRunning, setActiveBookRunning] = useState<string | null>(null);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const stopAutoRef = useRef(false);

  useEffect(() => {
    return () => {
      stopAutoRef.current = true;
    };
  }, []);

  const runSingleBatch = async (
    scope: 'sahihain' | 'all' | 'book',
    bookId?: string,
    batchSize = 1500
  ): Promise<{ ok: boolean; allDone: boolean }> => {
    setProcessing(true);
    setErrorMessage(null);
    setActiveBookRunning(bookId || scope);
    try {
      const res = await fetchWithRetry('/api/hadith/isnad-index/process-batch', {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope, bookId, batchSize })
        }
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || 'تعذّر تنفيذ دفعة فهرسة الأسانيد حالياً.');
        return { ok: false, allDone: false };
      }
      if (data.status) {
        onStatusUpdated(data.status);
      }
      const rep = data.batchReport;
      if (rep?.processedBookTitleAr && rep.newlyProcessedInBatch > 0) {
        setBatchMessage(
          `تم فحص وحفظ ${rep.newlyProcessedInBatch.toLocaleString('ar-EG')} حديثاً من «${rep.processedBookTitleAr}» (المتبقي في المصنف: ${rep.remainingInBook.toLocaleString('ar-EG')}).`
        );
      } else if (rep?.allTargetCompleted) {
        setBatchMessage('تم إتمام فحص جميع الأحاديث في النطاق المحدد وحفظ النتائج على الخادم.');
      }
      return { ok: true, allDone: Boolean(rep?.allTargetCompleted) };
    } catch {
      setErrorMessage('تعذّر الاتصال بالخادم لتنفيذ دفعة فهرسة الأسانيد.');
      return { ok: false, allDone: false };
    } finally {
      setProcessing(false);
      setActiveBookRunning(null);
    }
  };

  const startAutoBatchLoop = async (scope: 'sahihain' | 'all') => {
    stopAutoRef.current = false;
    setAutoRunning(true);
    setErrorMessage(null);

    let safetyIter = 0;
    while (!stopAutoRef.current && safetyIter < 40) {
      safetyIter++;
      const res = await runSingleBatch(scope, undefined, 1500);
      if (!res.ok || res.allDone) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    setAutoRunning(false);
  };

  const handlePauseAuto = () => {
    stopAutoRef.current = true;
    setAutoRunning(false);
    setBatchMessage('تم إيقاف التشغيل التلقائي مؤقتاً مع حفظ جميع الدفعات المنجزة على الخادم.');
  };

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

        <button
          type="button"
          onClick={() => onRefreshStatus()}
          disabled={loading || processing}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
            isDark
              ? 'bg-[#171918] border-white/10 text-neutral-200 hover:bg-white/10'
              : 'bg-white border-[#DFD8C4] text-stone-700 hover:bg-[var(--he-surface-alt)]'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث الإحصائيات</span>
        </button>
      </div>

      {/* Header Banner */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-[#F8F5EE] space-y-3"
        style={{
          background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold" style={{ color: encyclopediaTheme.goldSoft }}>
          <IslamicOrnament className="w-4 h-4" />
          <span>لوحة التحقق والتدقيق الفعلي لأشجار الأسانيد</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black">إحصائيات إنجاز شجرة الإسناد</h2>
        <p className="text-xs sm:text-sm opacity-90 max-w-3xl leading-relaxed">
          تعرض هذه اللوحة الأرقام الحقيقية المستخلصة من فحص كل حديث فعلياً على الخادم مع حفظ التقدم
          بعد كل دفعة. لا تُعلن نسبة 100% للأسانيد المكتملة ما لم يُفحص كل حديث ويثبت اكتمال إسناده
          في المصدر المرتبط دون أي اختلاق.
        </p>
      </div>

      {!status ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm font-bold opacity-75">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>جارٍ قراءة إحصائيات فهرس الأسانيد من الخادم...</span>
        </div>
      ) : (
        <>
          {/* Two Clear Scopes: Sahihain Scope & Overall Database Scope */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Scope 1: Sahihain (Bukhari + Muslim — 14,736 Hadiths) */}
            <div
              className="rounded-3xl border p-5 sm:p-6 space-y-4"
              style={{
                backgroundColor: 'var(--he-surface)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base sm:text-lg font-black">
                    نطاق الصحيحين (البخاري ومسلم)
                  </h3>
                </div>
                <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
                  تم فحص {status.sahihScope.auditedPercent}%
                </span>
              </div>

              {/* Dual Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>نسبة الإسناد المكتمل الموثّق</span>
                  <span className="tabular-nums font-black text-emerald-700 dark:text-emerald-300">
                    {status.sahihScope.completionPercent}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden bg-stone-200 dark:bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, status.sahihScope.completionPercent)}%`,
                      backgroundColor: '#15803D'
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums">
                    {status.sahihScope.totalSahihHadiths.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">إجمالي الصحيحين</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                    {status.sahihScope.completeSahihCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">شجرة إسناد مكتملة</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-amber-700 dark:text-amber-400">
                    {status.sahihScope.incompleteSahihCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">إسناد غير مكتمل/معلّق</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-rose-700 dark:text-rose-400">
                    {status.sahihScope.insufficientSahihCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">بيانات غير كافية</div>
                </div>
                <div
                  className="rounded-2xl border p-3 sm:col-span-2"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-[var(--he-accent)]">
                    {status.sahihScope.totalSahihRoutes.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">
                    إجمالي الطرق والأسانيد الموثّقة في الصحيحين
                  </div>
                </div>
              </div>
            </div>

            {/* Scope 2: Full Encyclopedia Open Books (42,144 Hadiths) */}
            <div
              className="rounded-3xl border p-5 sm:p-6 space-y-4"
              style={{
                backgroundColor: 'var(--he-surface)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-[var(--he-accent)]" />
                  <h3 className="text-base sm:text-lg font-black">
                    إجمالي مصنفات الموسوعة النصية
                  </h3>
                </div>
                <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-sky-600/15 text-sky-700 dark:text-sky-300 tabular-nums">
                  تم فحص {status.overall.auditedPercent}%
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>نسبة الإسناد المكتمل من الإجمالي</span>
                  <span className="tabular-nums font-black text-sky-700 dark:text-sky-300">
                    {status.overall.completionPercent}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden bg-stone-200 dark:bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, status.overall.completionPercent)}%`,
                      backgroundColor: encyclopediaTheme.primary
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums">
                    {status.overall.totalHadithsInDatabase.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">إجمالي قاعدة البيانات</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                    {status.overall.completeIsnadCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">شجرة إسناد مكتملة</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-amber-700 dark:text-amber-400">
                    {status.overall.incompleteIsnadCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">إسناد غير مكتمل</div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-rose-700 dark:text-rose-400">
                    {status.overall.insufficientDataCount.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">بيانات غير كافية</div>
                </div>
                <div
                  className="rounded-2xl border p-3 sm:col-span-2"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="text-lg font-black tabular-nums text-[var(--he-accent)]">
                    {status.overall.totalVerifiedRoutes.toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[11px] font-bold opacity-75">
                    إجمالي الطرق والأسانيد المفحوصة ({status.overall.processedHadiths.toLocaleString('ar-EG')} حديثاً)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Real Audited Grade Breakdown Across ALL Unique Hadiths (Zero Double-Counting) */}
          {status.gradeBreakdown && (
            <div
              className="rounded-3xl border p-5 sm:p-6 space-y-5"
              style={{
                backgroundColor: 'var(--he-surface)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    التصنيف الفعلي لجميع الأحاديث وفق الحكم الحديثي الموثّق (
                    {status.gradeBreakdown.totalUniqueHadiths.toLocaleString('ar-EG')} حديثاً فريداً
                    {status.overall.gradedHadiths !== undefined &&
                    status.overall.ungradedHadiths !== undefined
                      ? ` · المُدرَّجة ${status.overall.gradedHadiths.toLocaleString('ar-EG')} · غير المُدرَّجة ${status.overall.ungradedHadiths.toLocaleString('ar-EG')}`
                      : ''}
                    )
                  </h3>
                  <p className="text-xs opacity-75 mt-1">
                    كل حديث يحمل حكماً أساسياً واحداً (مجموعها يطابق الإجمالي دون ازدواجية)، وتُحسب
                    الأوصاف المتداخلة (منكر، شاذ، معلول، مختلف فيه...) في عدّادات مستقلة.
                  </p>
                </div>
                {status.updatedAt && (
                  <span className="text-[11px] font-bold opacity-75">
                    آخر تحديث:{' '}
                    {new Date(status.updatedAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </span>
                )}
              </div>

              {/* 6 Primary Grades */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {(
                  [
                    'sahih',
                    'hasan',
                    'daif',
                    'daif-jiddan',
                    'mawdu',
                    'unverified'
                  ] as PrimaryHadithGrade[]
                ).map((gKey) => {
                  const meta = PRIMARY_HADITH_GRADE_META[gKey];
                  const count = status.gradeBreakdown?.primaryGrades[gKey] || 0;
                  return (
                    <button
                      key={gKey}
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.(gKey)}
                      className="rounded-2xl border p-3.5 text-right space-y-1 transition-all hover:brightness-95 cursor-pointer"
                      style={{
                        backgroundColor: isDark ? meta.bgDark : meta.bgLight,
                        borderColor: isDark ? meta.borderDark : meta.borderLight,
                        color: isDark ? meta.textDark : meta.textLight
                      }}
                    >
                      <div className="text-xl sm:text-2xl font-black tabular-nums">
                        {count.toLocaleString('ar-EG')}
                      </div>
                      <div className="text-xs font-black">{meta.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Independent Overlapping Attributes */}
              <div className="space-y-2">
                <div className="text-xs font-black opacity-80">
                  أوصاف وأقسام حديثية مستقلة (تتداخل مع الحكم الأساسي دون تضخيم الإجمالي):
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      'malul',
                      'munkar',
                      'shadh',
                      'disputed',
                      'agreed-upon',
                      'muallaq',
                      'mursal',
                      'mauquf',
                      'maqtu',
                      'mutawatir'
                    ] as HadithAttributeTag[]
                  ).map((tag) => {
                    const meta = HADITH_ATTRIBUTE_META[tag];
                    const count = status.gradeBreakdown?.attributes[tag] || 0;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          onOpenEncyclopediaGrade?.(
                            tag === 'malul' ||
                              tag === 'munkar' ||
                              tag === 'shadh' ||
                              tag === 'disputed' ||
                              tag === 'mauquf' ||
                              tag === 'maqtu'
                              ? tag
                              : 'all'
                          )
                        }
                        className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-95"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.solidHex }}
                        />
                        <span>{meta.label}:</span>
                        <strong className="tabular-nums">{count.toLocaleString('ar-EG')}</strong>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mutually Exclusive Attribution Reconciliation (Zero Double-Counting) */}
              {status.attributionReconciliation && (
                <div
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)'
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
                    <span>
                      المطابقة الحصرية للتصنيف (المرفوع مقابل الموقوف والمقطوع — دون ازدواجية في العدّ)
                    </span>
                    <span className="tabular-nums opacity-80">
                      المجموع: {status.attributionReconciliation.totalUniqueRecords.toLocaleString('ar-EG')} سجل
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.('sahih')}
                      className="rounded-xl border p-2.5 text-right cursor-pointer hover:brightness-95"
                      style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
                    >
                      <div className="font-black tabular-nums text-sm text-emerald-600 dark:text-emerald-400">
                        {status.attributionReconciliation.gradedMarfu.toLocaleString('ar-EG')}
                      </div>
                      <div className="opacity-80 font-bold">مرفوع مُدرَّج</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.('unverified')}
                      className="rounded-xl border p-2.5 text-right cursor-pointer hover:brightness-95"
                      style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
                    >
                      <div className="font-black tabular-nums text-sm text-amber-600 dark:text-amber-400">
                        {status.attributionReconciliation.ungradedMarfu.toLocaleString('ar-EG')}
                      </div>
                      <div className="opacity-80 font-bold">مرفوع بلا درجة</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.('mauquf')}
                      className="rounded-xl border p-2.5 text-right cursor-pointer hover:brightness-95"
                      style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
                    >
                      <div className="font-black tabular-nums text-sm text-sky-600 dark:text-sky-400">
                        {status.attributionReconciliation.mauquf.toLocaleString('ar-EG')}
                      </div>
                      <div className="opacity-80 font-bold">موقوف (صحابي)</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.('maqtu')}
                      className="rounded-xl border p-2.5 text-right cursor-pointer hover:brightness-95"
                      style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
                    >
                      <div className="font-black tabular-nums text-sm text-violet-600 dark:text-violet-400">
                        {status.attributionReconciliation.maqtu.toLocaleString('ar-EG')}
                      </div>
                      <div className="opacity-80 font-bold">مقطوع (تابعي)</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEncyclopediaGrade?.('unverified')}
                      className="rounded-xl border p-2.5 text-right cursor-pointer hover:brightness-95"
                      style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
                    >
                      <div className="font-black tabular-nums text-sm opacity-85">
                        {status.attributionReconciliation.undetermined.toLocaleString('ar-EG')}
                      </div>
                      <div className="opacity-80 font-bold">غير محسوم النسبة</div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Narrators Breakdown (Men + Women) */}
          <div
            className="rounded-3xl border p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary-color)' }}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold opacity-75">إجمالي الرواة الموثّقين في المعجم</div>
                  <div className="text-xl font-black tabular-nums">
                    {status.narratorsSummary.totalCanonicalNarrators.toLocaleString('ar-EG')} راوياً وراوية
                    {status.narratorsSummary.narratorsWithFullBio !== undefined && (
                      <span className="text-sm font-bold opacity-80 mr-2">
                        ({status.narratorsSummary.narratorsWithFullBio.toLocaleString('ar-EG')} بتراجم كاملة)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-xs font-bold space-y-1">
                <div>
                  الرواة الرجال:{' '}
                  <strong className="tabular-nums">
                    {status.narratorsSummary.maleNarratorsCount.toLocaleString('ar-EG')}
                  </strong>
                </div>
                <div>
                  الصحابيات والراويات من النساء:{' '}
                  <strong className="tabular-nums text-pink-700 dark:text-pink-300">
                    {status.narratorsSummary.femaleNarratorsCount.toLocaleString('ar-EG')}
                  </strong>{' '}
                  <span className="opacity-75">
                    ({status.narratorsSummary.femaleSahabiyatCount} صحابية ·{' '}
                    {status.narratorsSummary.femaleTabiiyatAndLaterCount} تابعية ومحدّثة)
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFemaleNarrators}
              className="px-4 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer hover:opacity-90 flex items-center gap-1.5"
              style={{ backgroundColor: encyclopediaTheme.primary }}
            >
              <Users className="w-4 h-4" />
              <span>استعراض قسم الصحابيات والراويات</span>
            </button>
          </div>

          {/* Resumable Server Batch Processing Control Panel */}
          <div
            className="rounded-3xl border p-5 sm:p-6 space-y-4"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm sm:text-base font-black">
                  <Layers className="w-5 h-5 text-[var(--he-accent)]" />
                  <span>المعالجة المرحلية الموثّقة للأسانيد على الخادم (دفعات متتابعة)</span>
                </div>
                <p className="text-xs opacity-75 leading-relaxed">
                  تُفحص الأحاديث على دفعات فعلية (1,500 حديث لكل دفعة) مع منع التكرار وحفظ التقدم
                  مباشرة على القرص بعد كل دفعة بحيث يمكن استئناف الفهرسة في أي وقت.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!autoRunning ? (
                <>
                  <button
                    type="button"
                    disabled={processing || status.overall.allScanned}
                    onClick={() => runSingleBatch('all', undefined, 1500)}
                    className="px-4 py-2.5 rounded-xl text-xs font-black text-white flex items-center gap-2 cursor-pointer disabled:opacity-45 hover:opacity-90"
                    style={{ backgroundColor: encyclopediaTheme.primary }}
                  >
                    {processing && activeBookRunning === 'all' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <GitBranch className="w-4 h-4" />
                    )}
                    <span>فحص دفعة جديدة (1,500 حديث)</span>
                  </button>

                  <button
                    type="button"
                    disabled={processing || status.overall.allScanned}
                    onClick={() => startAutoBatchLoop('all')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black border flex items-center gap-2 cursor-pointer disabled:opacity-45 ${
                      isDark
                        ? 'bg-white/5 border-white/15 text-neutral-100 hover:bg-white/10'
                        : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-800 hover:brightness-95'
                    }`}
                  >
                    <Play className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>تشغيل متتابع لاستكمال بقية المصنفات</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handlePauseAuto}
                  className="px-4 py-2.5 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-2 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>إيقاف مؤقت (يُحفظ التقدم تلقائياً)</span>
                </button>
              )}

              {status.sahihScope.allSahihScanned && (
                <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/10">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تم فحص جميع أحاديث الصحيحين (14,736 حديثاً)</span>
                </span>
              )}
            </div>

            {batchMessage && (
              <div
                className="rounded-xl border px-4 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200"
                style={{
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0'
                }}
              >
                {batchMessage}
              </div>
            )}

            {errorMessage && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Per-Book Detailed Coverage Breakdown */}
          <div
            className="rounded-3xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            <div
              className="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex items-center gap-2 text-sm font-black">
                <BookOpen className="w-4 h-4 text-[var(--he-accent)]" />
                <span>تفصيل إنجاز شجرة الإسناد لكل مصنّف ({status.books.length} مصنفات نصية)</span>
              </div>
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--he-border)' }}>
              {status.books.map((bk) => {
                const scanPct =
                  bk.totalHadiths > 0
                    ? Math.min(100, Number(((bk.processedCount / bk.totalHadiths) * 100).toFixed(1)))
                    : 0;
                const completePct =
                  bk.totalHadiths > 0
                    ? Math.min(100, Number(((bk.completeCount / bk.totalHadiths) * 100).toFixed(1)))
                    : 0;
                const isRunningThis = processing && activeBookRunning === bk.bookId;

                return (
                  <div
                    key={bk.bookId}
                    className="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    style={{ borderColor: 'var(--he-border)' }}
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenBook(bk.bookId)}
                          className="text-sm sm:text-base font-black hover:underline cursor-pointer"
                        >
                          {bk.bookTitleAr}
                        </button>
                        {bk.isSahihain && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                            الصحيحان
                          </span>
                        )}
                        {bk.completedBook ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-sky-600/15 text-sky-700 dark:text-sky-300">
                            اكتمل الفحص ({scanPct}%)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-500/15 opacity-80">
                            مفحوص: {scanPct}%
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-80">
                        <span>
                          الإجمالي:{' '}
                          <strong className="tabular-nums">
                            {bk.totalHadiths.toLocaleString('ar-EG')}
                          </strong>
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400">
                          مكتمل الإسناد:{' '}
                          <strong className="tabular-nums">
                            {bk.completeCount.toLocaleString('ar-EG')} ({completePct}%)
                          </strong>
                        </span>
                        <span className="text-amber-700 dark:text-amber-400">
                          غير مكتمل:{' '}
                          <strong className="tabular-nums">
                            {bk.incompleteCount.toLocaleString('ar-EG')}
                          </strong>
                        </span>
                        <span className="text-rose-700 dark:text-rose-400">
                          غير كافٍ:{' '}
                          <strong className="tabular-nums">
                            {bk.insufficientCount.toLocaleString('ar-EG')}
                          </strong>
                        </span>
                        <span>
                          الطرق:{' '}
                          <strong className="tabular-nums">
                            {bk.totalRoutes.toLocaleString('ar-EG')}
                          </strong>
                        </span>
                        <span className="text-pink-700 dark:text-pink-300">
                          برواية نساء:{' '}
                          <strong className="tabular-nums">
                            {bk.femaleLinkedHadiths.toLocaleString('ar-EG')}
                          </strong>
                        </span>
                      </div>

                      <div className="w-full max-w-xl h-2 rounded-full overflow-hidden bg-stone-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${completePct}%`,
                            backgroundColor: bk.isSahihain ? '#15803D' : encyclopediaTheme.primary
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenBook(bk.bookId)}
                        className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        تصفح المصنف
                      </button>
                      {!bk.completedBook && (
                        <button
                          type="button"
                          disabled={processing || autoRunning}
                          onClick={() => runSingleBatch('book', bk.bookId, 1500)}
                          className="px-3.5 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-45 hover:opacity-90"
                          style={{ backgroundColor: encyclopediaTheme.primary }}
                        >
                          {isRunningThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <GitBranch className="w-3.5 h-3.5" />
                          )}
                          <span>فحص دفعة</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
