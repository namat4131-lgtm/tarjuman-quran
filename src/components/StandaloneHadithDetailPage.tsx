import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AArrowDown,
  AArrowUp,
  AlertOctagon,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  GitBranch,
  Info,
  Loader2,
  Quote,
  Scale,
  Share2,
  UserCheck
} from 'lucide-react';
import { Theme } from '../types';
import {
  classifyNarratorJarhTadil,
  HADITH_ATTRIBUTE_META,
  NarratorRecord,
  PerNarrationTadlisItem,
  PRIMARY_HADITH_GRADE_META,
  StandaloneHadithDetailResponse
} from '../data/hadithEncyclopediaTypes';
import {
  formatArabicRouteCount,
  HadithEncyclopediaCustomConfig,
  HadithEncyclopediaThemeSpec,
  NarratorHadithStats
} from '../data/hadithEncyclopediaThemes';
import { IslamicOrnament } from './IslamicIcons';
import { LiveParsedIsnadDiagram, ParsedIsnadNodeItem } from './IsnadTreeDiagram';
import {
  copyHadithFormatted,
  formatHadithForCopy,
  shareTextWithBrandFallback
} from '../utils/copyHadithHelper';
import { analyzePerNarrationTadlis } from '../utils/hadithTadlisAnalyzer';
import {
  cachedFetchJson,
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  invalidateFetchCache
} from '../utils/fastFetchCache';

const ISNAD_UNAVAILABLE_TEXT = 'لم يكتمل توثيق إسناد هذا الحديث';

interface StandaloneHadithDetailPageProps {
  bookId: string;
  idInBook: number;
  narrators: Record<string, NarratorRecord>;
  narratorStatsMap: Record<string, NarratorHadithStats>;
  encyclopediaTheme: HadithEncyclopediaThemeSpec;
  customThemeConfig?: HadithEncyclopediaCustomConfig | null;
  theme: Theme;
  fontScale: number;
  onFontScaleChange: (scale: number) => void;
  onSelectNarrator: (narratorId: string) => void;
  onRegisterNarrators?: (recs: Record<string, NarratorRecord>) => void;
  onUnmatchedNarratorClick?: (name: string) => void;
  onOpenOtherHadith: (bookId: string, idInBook: number) => void;
  onBack: () => void;
}

export const StandaloneHadithDetailPage: React.FC<StandaloneHadithDetailPageProps> = ({
  bookId,
  idInBook,
  narrators,
  narratorStatsMap,
  encyclopediaTheme,
  customThemeConfig = null,
  theme,
  fontScale,
  onFontScaleChange,
  onSelectNarrator,
  onRegisterNarrators,
  onUnmatchedNarratorClick,
  onOpenOtherHadith,
  onBack
}) => {
  const isDark = theme === 'dark';
  const [data, setData] = useState<StandaloneHadithDetailResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const treeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);

    const url = `/api/hadith/encyclopedia/hadith/${encodeURIComponent(bookId)}/${idInBook}`;
    if (reloadTick > 0) invalidateFetchCache(url);

    cachedFetchJson<StandaloneHadithDetailResponse & { error?: string }>(url, {
      ttlMs: 10 * 60_000,
      timeoutMs: DEFAULT_API_TIMEOUT_MS,
      retries: DEFAULT_API_RETRIES,
      fetchInit: { signal: controller.signal }
    })
      .then((res) => {
        if (cancelled) return;
        if (res && res.ok) {
          const typed = res as StandaloneHadithDetailResponse;
          setData(typed);
          if (typed.matchedNarrators && Object.keys(typed.matchedNarrators).length > 0) {
            onRegisterNarrators?.(typed.matchedNarrators);
          }
        } else {
          setError(res?.error || 'تعذّر تحميل صفحة الحديث الكاملة.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('تعذّر الاتصال بالخادم لجلب صفحة الحديث. تحقق من الاتصال وأعد المحاولة.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [bookId, idInBook, reloadTick]);

  const effectiveNarrators = useMemo<Record<string, NarratorRecord>>(
    () => ({ ...narrators, ...(data?.matchedNarrators || {}) }),
    [narrators, data?.matchedNarrators]
  );

  const parsedPaths = useMemo<ParsedIsnadNodeItem[][]>(() => {
    if (!data?.record?.routes || data.record.routes.length === 0) return [];
    return data.record.routes.map((rt) =>
      rt.nodes.map((nd) => ({
        name: nd.name,
        roleKind: nd.roleKind,
        subtitle: nd.subtitle,
        matchedNarrator: nd.matchedNarratorId ? effectiveNarrators[nd.matchedNarratorId] : undefined,
        gender: nd.gender,
        transmissionLabel: nd.transmissionLabel,
        auditionKind: nd.auditionKind
      }))
    );
  }, [data, effectiveNarrators]);

  const tadlisFindings = useMemo<PerNarrationTadlisItem[]>(() => {
    if (!data?.record) return [];
    if (Array.isArray(data.record.tadlisFindings) && data.record.tadlisFindings.length > 0) {
      return data.record.tadlisFindings;
    }
    if (!data.record.routes || data.record.routes.length === 0) return [];
    return analyzePerNarrationTadlis({
      bookId: data.bookId,
      routes: data.record.routes,
      narrators: effectiveNarrators,
      rawIsnadFallback: data.isnadText || data.fullText || ''
    });
  }, [data, effectiveNarrators]);

  const tadlisByNarratorId = useMemo(() => {
    const map: Record<string, PerNarrationTadlisItem> = {};
    for (const item of tadlisFindings) {
      if (!map[item.narratorId] || item.auditionKind === 'explicit-sima') {
        map[item.narratorId] = item;
      }
    }
    return map;
  }, [tadlisFindings]);

  const matchedNarratorsList = useMemo(() => {
    if (!data?.record?.matchedNarratorIds) return [];
    return data.record.matchedNarratorIds
      .map((id) => effectiveNarrators[id])
      .filter((x): x is NarratorRecord => Boolean(x));
  }, [data, effectiveNarrators]);

  const handleCopyText = async () => {
    if (!data) return;
    const companionLabel =
      data.record.companionId && effectiveNarrators[data.record.companionId]
        ? effectiveNarrators[data.record.companionId].shortName
        : data.record.companionNameAr || undefined;
    const res = await copyHadithFormatted({
      text: data.fullText || data.matnText,
      companionNameAr: companionLabel,
      bookTitleAr: data.bookTitleAr,
      hadithNumber: data.idInBook,
      gradeLabelAr: data.record.primaryGradeLabelAr
    });
    if (res.ok) {
      setCopied(true);
      setManualCopyText(null);
      setTimeout(() => setCopied(false), 2200);
    } else {
      setManualCopyText(res.formatted);
    }
  };

  const handleShareText = async () => {
    if (!data) return;
    const companionLabel =
      data.record.companionId && effectiveNarrators[data.record.companionId]
        ? effectiveNarrators[data.record.companionId].shortName
        : data.record.companionNameAr || undefined;
    const formatted = formatHadithForCopy({
      text: data.fullText || data.matnText,
      companionNameAr: companionLabel,
      bookTitleAr: data.bookTitleAr,
      hadithNumber: data.idInBook,
      gradeLabelAr: data.record.primaryGradeLabelAr
    });
    const res = await shareTextWithBrandFallback({
      title: `${data.bookTitleAr} — حديث رقم ${data.idInBook}`,
      text: formatted
    });
    if (!res.shared) {
      if (res.copied) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } else {
        setManualCopyText(res.formatted);
      }
    }
  };

  if (loading) {
    return (
      <div
        className="rounded-3xl border p-12 flex flex-col items-center justify-center gap-3 text-sm font-bold"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        dir="rtl"
      >
        <Loader2 className="w-6 h-6 animate-spin text-[var(--he-accent)]" />
        <span>جارٍ تحميل الصفحة الكاملة للحديث وشجرة إسناده وتخريجه...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        className="rounded-3xl border p-8 space-y-4 text-center"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
        dir="rtl"
      >
        <div className="text-sm font-black text-rose-700 dark:text-rose-300">
          {error || 'تعذّر العثور على الحديث المطلوب.'}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setReloadTick((v) => v + 1)}
            className="px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            إعادة المحاولة
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer"
            style={{ backgroundColor: 'var(--he-surface-alt)', borderColor: 'var(--he-border)' }}
          >
            العودة إلى الموسوعة
          </button>
        </div>
      </div>
    );
  }

  const primaryGrade = data.record.primaryGrade || 'unverified';
  const gradeSpec = PRIMARY_HADITH_GRADE_META[primaryGrade];
  const attributes = data.record.attributes || [];
  const rulings = data.record.scholarRulings || [];
  const hasTree = parsedPaths.length > 0 && parsedPaths[0].length >= 3;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Action & Navigation Bar */}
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
          <span>العودة إلى الفهرس</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => treeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="px-3.5 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>شجرة الإسناد ({formatArabicRouteCount(data.record.routesCount)})</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition-colors"
            style={{
              backgroundColor: copied ? '#059669' : 'var(--he-surface)',
              borderColor: copied ? '#059669' : 'var(--he-border)',
              color: copied ? '#FFFFFF' : undefined
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم نسخ الحديث' : 'نسخ الحديث'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareText}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition-colors hover:brightness-95"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>مشاركة الحديث</span>
          </button>

          <div
            className="flex items-center rounded-xl border overflow-hidden"
            style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
          >
            <button
              type="button"
              onClick={() => onFontScaleChange(Math.max(0.85, Number((fontScale - 0.1).toFixed(2))))}
              className="px-2.5 py-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              title="تصغير الخط"
            >
              <AArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onFontScaleChange(Math.min(1.45, Number((fontScale + 0.1).toFixed(2))))}
              className="px-2.5 py-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              title="تكبير الخط"
            >
              <AArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Manual Copy Fallback Box when Clipboard API is blocked */}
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

      {/* Mawdu' Explicit Scientific Warning Banner */}
      {primaryGrade === 'mawdu' && (
        <div
          className="rounded-2xl border p-4 flex items-start gap-3 text-xs sm:text-sm font-bold leading-relaxed"
          style={{
            backgroundColor: isDark ? gradeSpec.bgDark : gradeSpec.bgLight,
            borderColor: isDark ? gradeSpec.borderDark : gradeSpec.borderLight,
            color: isDark ? gradeSpec.textDark : gradeSpec.textLight
          }}
        >
          <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            تنبيه علمي هام: نصّ أهل العلم المحققون على أن هذا الحديث موضوع أو باطل، ولا تجوز روايته أو
            نسبته إلى النبي ﷺ إلا على سبيل البيان والتحذير منه.
          </div>
        </div>
      )}

      {/* Main Standalone Hadith Card */}
      <article
        className="rounded-3xl border overflow-hidden"
        style={{ backgroundColor: 'var(--he-surface)', borderColor: 'var(--he-border)' }}
      >
        {/* Header Metadata Strip (Clean unboxed metadata separated by ·) */}
        <header
          className="px-6 sm:px-8 py-5 border-b space-y-3"
          style={{
            backgroundColor: isDark ? gradeSpec.bgDark : gradeSpec.bgLight,
            borderColor: isDark ? gradeSpec.borderDark : gradeSpec.borderLight
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold opacity-85">
                <span>{data.bookTitleAr}</span>
                <span aria-hidden="true">·</span>
                <span>حديث رقم {data.idInBook.toLocaleString('ar-EG')}</span>
                <span aria-hidden="true">·</span>
                <span>{data.chapterTitleAr}</span>
              </div>
              <div className="text-xs opacity-75">
                المصنّف: {data.authorAr} · الطبعة: {data.edition}
              </div>
            </div>

            <div className="text-left space-y-0.5">
              {(() => {
                const isMauquf = data.record.attributionKind === 'mauquf' || attributes.includes('mauquf');
                const isMaqtu = data.record.attributionKind === 'maqtu' || attributes.includes('maqtu');
                const labelPrefix = isMauquf || isMaqtu ? 'التصنيف الحديثي:' : 'درجة الحديث:';
                const badgeHex = isMauquf
                  ? HADITH_ATTRIBUTE_META.mauquf.solidHex
                  : isMaqtu
                  ? HADITH_ATTRIBUTE_META.maqtu.solidHex
                  : gradeSpec.solidHex;
                const textColor = isMauquf
                  ? isDark
                    ? '#7DD3FC'
                    : '#0369A1'
                  : isMaqtu
                  ? isDark
                    ? '#C4B5FD'
                    : '#6D28D9'
                  : isDark
                  ? gradeSpec.textDark
                  : gradeSpec.textLight;
                const displayText = isMauquf
                  ? data.record.primaryGradeLabelAr?.includes('موقوف')
                    ? data.record.primaryGradeLabelAr
                    : 'موقوف (أثر صحابي)'
                  : isMaqtu
                  ? data.record.primaryGradeLabelAr?.includes('مقطوع')
                    ? data.record.primaryGradeLabelAr
                    : 'مقطوع (أثر تابعي)'
                  : data.record.primaryGradeLabelAr || gradeSpec.label;
                return (
                  <>
                    <div
                      className="text-sm font-black flex items-center gap-2"
                      style={{ color: textColor }}
                    >
                      <span
                        className="inline-block w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: badgeHex }}
                        aria-hidden="true"
                      />
                      <span>
                        {labelPrefix} {displayText}
                      </span>
                    </div>
                    {data.record.attributedSpeakerAr && (isMauquf || isMaqtu) && (
                      <div className="text-[11px] font-bold opacity-85">
                        القائل المنسوب إليه: {data.record.attributedSpeakerAr}
                      </div>
                    )}
                    {data.record.attributionEvidenceAr && (
                      <div className="text-[11px] opacity-75">
                        الدليل النصي: {data.record.attributionEvidenceAr}
                      </div>
                    )}
                  </>
                );
              })()}
              {attributes.length > 0 && (
                <div className="text-[11px] font-bold opacity-85">
                  الأوصاف المسجّلة:{' '}
                  {attributes.map((a) => HADITH_ATTRIBUTE_META[a]?.label || a).join(' · ')}
                </div>
              )}
            </div>
          </div>

          {/* Companion Link Row */}
          {data.record.companionNameAr && (
            <div className="pt-2 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold opacity-80">الصحابي / الصحابية راوي الحديث:</span>
              {data.record.companionId && effectiveNarrators[data.record.companionId] ? (
                <button
                  type="button"
                  onClick={() => onSelectNarrator(data.record.companionId!)}
                  className="font-black underline cursor-pointer text-[var(--he-accent)]"
                >
                  {effectiveNarrators[data.record.companionId].shortName} (عرض الترجمة الكاملة)
                </button>
              ) : (
                <span className="font-black">{data.record.companionNameAr}</span>
              )}
            </div>
          )}
        </header>

        <div className="p-6 sm:p-8 space-y-8">
          {/* 1. Full Authentic Arabic Text (Isnad + Matn cleanly distinguished) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
              <span>نص الحديث الكامل (السند والمتن)</span>
            </div>

            {data.isnadText && (
              <div
                className="rounded-2xl border p-4 sm:p-5 text-sm leading-loose opacity-90"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)',
                  fontSize: `${(15 * fontScale).toFixed(1)}px`
                }}
              >
                <div className="text-[11px] font-black opacity-70 mb-1.5">السند:</div>
                <p className="font-semibold">{data.isnadText}</p>
              </div>
            )}

            <div
              className="rounded-2xl border p-5 sm:p-6 leading-[2.15] font-bold"
              style={{
                backgroundColor: isDark ? '#101412' : '#FFFEFA',
                borderColor: 'var(--he-border)',
                fontSize: `${(19 * fontScale).toFixed(1)}px`
              }}
            >
              <div className="text-[11px] font-black text-[var(--he-accent)] mb-2">متن الحديث:</div>
              <p>{data.matnText || data.fullText}</p>
            </div>
          </section>

          {/* 2. Grade Reason & All Documented Scholarly Rulings */}
          <section
            className="pt-6 border-t space-y-4"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <Scale className="w-4 h-4" />
              <span>الحكم الحديثي وسببه وأقوال علماء الحديث</span>
            </div>

            {data.record.gradeReasonAr && (
              <div
                className="rounded-2xl border p-4 sm:p-5 space-y-1.5 text-xs sm:text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="font-black text-[var(--he-accent)]">
                  سبب الحكم وبيان الدرجة:
                </div>
                <p className="font-semibold opacity-95">{data.record.gradeReasonAr}</p>
                {data.record.hasDisagreement && (
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300 pt-1">
                    تنبيه منهجي: اختلف المحققون في هذا الحديث، وعُرضت جميع الأقوال الموثّقة أدناه
                    منسوبةً لأصحابها دون إخفاء الخلاف.
                  </p>
                )}
              </div>
            )}

            {rulings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rulings.map((r, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border p-4 space-y-1.5 text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)'
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-black text-[var(--he-accent)]">
                      <Quote className="w-3.5 h-3.5 shrink-0" />
                      <span>{r.scholar}</span>
                    </div>
                    <p className="font-bold text-sm">«{r.rulingAr}»</p>
                    <div className="text-[11px] opacity-75">المصدر: {r.source}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="rounded-2xl border p-4 text-xs opacity-80 leading-relaxed"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                لم تُربط أقوال محققين آلياً بهذا السجل في المصادر المتاحة حالياً؛ يُرجع إلى كتب
                التخريج والتحقيق المعتمدة قبل الجزم بالحكم.
              </div>
            )}
          </section>

          {/* 3. Matched Narrators in This Chain (with Individual Jarh wa Ta'dil Colors — Strictly Decoupled from Hadith Grade!) */}
          {matchedNarratorsList.length > 0 && (
            <section
              className="pt-6 border-t space-y-3"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                  <UserCheck className="w-4 h-4" />
                  <span>
                    الرواة الموثّقون في إسناد هذا الحديث (الضغط على أي راوٍ يفتح ترجمته التفصيلية)
                  </span>
                </div>
                <span className="text-[11px] opacity-75">
                  لون كل راوٍ يعكس حكم الجرح والتعديل عليه فردياً لا درجة الحديث
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {matchedNarratorsList.map((nr) => {
                  const cls = classifyNarratorJarhTadil(nr);
                  return (
                    <button
                      key={nr.id}
                      type="button"
                      onClick={() => onSelectNarrator(nr.id)}
                      className="text-right rounded-xl border p-3.5 space-y-1 cursor-pointer transition-transform hover:scale-[1.01]"
                      style={{
                        backgroundColor: isDark ? cls.spec.bgDark : cls.spec.bgLight,
                        borderColor: isDark ? cls.spec.borderDark : cls.spec.borderLight
                      }}
                    >
                      <div
                        className="text-xs font-black flex items-center justify-between gap-2"
                        style={{ color: isDark ? cls.spec.textDark : cls.spec.textLight }}
                      >
                        <span>
                          {nr.shortName}
                          {nr.gender === 'female' ? ' (راوية)' : ''}
                        </span>
                        <span className="text-[10px] font-bold opacity-85">{cls.spec.label}</span>
                      </div>
                      <div className="text-[11px] opacity-80 line-clamp-1">
                        {nr.tabaqahLabel} · {nr.reliabilityGrade}
                      </div>
                      {cls.isMudallis && (() => {
                        const tf = tadlisByNarratorId[nr.id];
                        if (tf?.auditionKind === 'explicit-sima') {
                          return (
                            <div className="text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                              في هذا السند: ثبت التصريح بالسماع ({tf.transmissionPhrase})
                            </div>
                          );
                        }
                        return (
                          <div className="text-[10px] font-black text-purple-800 dark:text-purple-300">
                            في هذا السند: وردت {tf?.transmissionPhrase ? `«${tf.transmissionPhrase}»` : 'العنعنة'} — تنبيه لدراسة الاتصال (لا يُحكم بالانقطاع آلياً)
                          </div>
                        );
                      })()}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3B. Per-Narration Tadlis Study Panel (Strictly Chain-Specific — Never Auto-Downgrades Hadith!) */}
          {tadlisFindings.length > 0 && (
            <section
              className="pt-6 border-t space-y-4"
              style={{ borderColor: 'var(--he-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[var(--he-accent)]">
                  <Scale className="w-4 h-4 shrink-0" />
                  <span>
                    دراسة التدليس وصيغة الأداء في هذا السند (خاصة بهذه الرواية — {tadlisFindings.length}{' '}
                    {tadlisFindings.length === 1 ? 'موضع' : 'مواضع'})
                  </span>
                </div>
                <span className="text-[11px] font-bold opacity-75">
                  لا تُغيَّر درجة الحديث آلياً بمجرد ورود راوٍ موصوف بالتدليس
                </span>
              </div>

              <div
                className="rounded-2xl border p-4 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <strong>الضابط المنهجي:</strong> يُفصل في الموسوعة بين{' '}
                <strong>الصفة العامة للراوي</strong> في كتب الرجال وبين{' '}
                <strong>الحكم على هذه الرواية بعينها</strong>؛ فإذا صرّح الراوي بالسماع (حدثني /
                حدثنا / أخبرني / أخبرنا / سمعت) أُثبت ذلك في دراسة الإسناد، وإذا وردت العنعنة عُرض
                تنبيه علمي لدراسة الاتصال دون الحكم تلقائياً بانقطاع الحديث أو تضعيفه.
              </div>

              <div className="space-y-4">
                {tadlisFindings.map((item, idx) => {
                  const isExplicit = item.auditionKind === 'explicit-sima';
                  const recInfo = effectiveNarrators[item.narratorId];
                  const generalStatus = recInfo
                    ? `${recInfo.reliabilityGrade} (${recInfo.tabaqahLabel})`
                    : 'راوٍ موثّق في كتب الرجال';
                  return (
                    <div
                      key={`${item.narratorId}-${item.routeIndex}-${idx}`}
                      className="rounded-2xl border p-5 space-y-3.5"
                      style={{
                        backgroundColor: isExplicit
                          ? isDark
                            ? 'rgba(6, 78, 59, 0.22)'
                            : '#F0FDF4'
                          : isDark
                          ? 'rgba(88, 28, 135, 0.16)'
                          : '#FAF5FF',
                        borderColor: isExplicit
                          ? isDark
                            ? '#059669'
                            : '#86EFAC'
                          : isDark
                          ? '#9333EA'
                          : '#D8B4FE'
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectNarrator(item.narratorId)}
                              className="text-sm sm:text-base font-black underline cursor-pointer text-[var(--he-accent)]"
                            >
                              {item.narratorName}
                            </button>
                            <span className="text-[11px] font-bold opacity-75">
                              (الطريق رقم {(item.routeIndex + 1).toLocaleString('ar-EG')})
                            </span>
                          </div>
                          <div className="text-xs font-semibold opacity-85">
                            <strong>الصفة العامة للراوي (منفصلة عن هذا السند):</strong>{' '}
                            {generalStatus}
                          </div>
                        </div>

                        <div
                          className="px-3 py-1.5 rounded-xl text-xs font-black border"
                          style={
                            isExplicit
                              ? {
                                  backgroundColor: isDark ? '#065F46' : '#DCFCE7',
                                  borderColor: isDark ? '#34D399' : '#16A34A',
                                  color: isDark ? '#D1FAE5' : '#14532D'
                                }
                              : {
                                  backgroundColor: isDark ? '#451A03' : '#FEF3C7',
                                  borderColor: isDark ? '#F59E0B' : '#D97706',
                                  color: isDark ? '#FDE68A' : '#92400E'
                                }
                          }
                        >
                          {isExplicit
                            ? `ثبت التصريح بالسماع في هذا السند: «${item.transmissionPhrase}»`
                            : `صيغة الأداء: «${item.transmissionPhrase}» — تنبيه لدراسة الاتصال`}
                        </div>
                      </div>

                      <div
                        className="rounded-xl border p-3.5 text-xs sm:text-sm font-bold leading-relaxed"
                        style={{
                          backgroundColor: 'var(--he-surface)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="text-[11px] font-black opacity-70 mb-1">
                          الخلاصة الخاصة بهذا السند:
                        </div>
                        <p>{item.verdictSummaryAr}</p>
                      </div>

                      {/* Ibn Hajar Tadlis Rank & Source */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div
                          className="rounded-xl border p-3.5 space-y-1"
                          style={{
                            backgroundColor: 'var(--he-surface)',
                            borderColor: 'var(--he-border)'
                          }}
                        >
                          <div className="font-black text-[var(--he-accent)]">
                            مرتبة الراوي في طبقات المدلسين:
                          </div>
                          <div className="font-bold">{item.tadlisRankLabel}</div>
                          {item.tadlisTypeDescription && (
                            <p className="opacity-85 leading-relaxed">{item.tadlisTypeDescription}</p>
                          )}
                          {item.tadlisSource && (
                            <div className="text-[11px] opacity-70 pt-0.5">
                              المصدر: {item.tadlisSource}
                            </div>
                          )}
                        </div>

                        {/* Differing Jarh wa Ta'dil Scholar Opinions */}
                        <div
                          className="rounded-xl border p-3.5 space-y-2"
                          style={{
                            backgroundColor: 'var(--he-surface)',
                            borderColor: 'var(--he-border)'
                          }}
                        >
                          <div className="font-black text-[var(--he-accent)]">
                            أقوال علماء الجرح والتعديل في الراوي (مع توثيق المصادر):
                          </div>
                          {item.scholarOpinions.length > 0 ? (
                            <ul className="space-y-1.5">
                              {item.scholarOpinions.map((op, opIdx) => (
                                <li key={opIdx} className="leading-relaxed">
                                  <strong className="text-[var(--he-accent)]">{op.scholar}:</strong>{' '}
                                  <span>«{op.statement}»</span>{' '}
                                  <span className="text-[11px] opacity-70">({op.source})</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="opacity-75">
                              راجع صفحة الترجمة الكاملة للراوي للاطلاع على سائر أقوال النقاد.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 4. Interactive Unified Branching Isnad Tree (For EVERY Grade whenever Isnad exists!) */}
          <section
            ref={treeRef}
            className="pt-6 border-t space-y-3"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                <GitBranch className="w-4 h-4" />
                <span>شجرة الإسناد التفاعلية للحديث (من النبي ﷺ إلى المصنّف)</span>
              </div>
              <span className="text-[11px] opacity-75">
                حالة الإسناد:{' '}
                {data.record.status === 'complete'
                  ? 'إسناد مكتمل'
                  : 'إسناد غير مكتمل بعد'}
              </span>
            </div>

            {hasTree ? (
              <LiveParsedIsnadDiagram
                hadithTitle={`${data.bookTitleAr} — حديث رقم ${data.idInBook}`}
                matnText={data.matnText || data.fullText}
                isnadText={data.isnadText || data.fullText}
                bookTitleAr={data.bookTitleAr}
                collectorName={data.authorAr}
                hadithNumber={String(data.idInBook)}
                nodes={parsedPaths[0]}
                extraPaths={parsedPaths.slice(1)}
                narratorStatsMap={narratorStatsMap}
                encyclopediaTheme={encyclopediaTheme}
                customThemeConfig={customThemeConfig}
                theme={theme}
                onSelectNarrator={onSelectNarrator}
                onUnmatchedNarratorClick={onUnmatchedNarratorClick}
              />
            ) : (
              <div
                className="rounded-2xl border p-6 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <Info className="w-5 h-5 mx-auto opacity-70" />
                <div className="text-sm font-black">{ISNAD_UNAVAILABLE_TEXT}</div>
                <p className="text-xs opacity-75 max-w-lg mx-auto leading-relaxed">
                  التزاماً بالأمانة العلمية لا ينشئ النظام شجرة إسناد وهمية عند غياب سلسلة الرواة في
                  النص المرتبط.
                </p>
              </div>
            )}
          </section>

          {/* 5. Cross-Book Parallel Narrations / Wording Variants & Takhrij */}
          <section
            className="pt-6 border-t space-y-3"
            style={{ borderColor: 'var(--he-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
              <BookOpen className="w-4 h-4" />
              <span>التخريج والمصادر والطرق الموازية واختلاف الألفاظ في سائر المصنفات</span>
            </div>

            <div
              className="rounded-2xl border p-4 text-xs space-y-1.5"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div>
                <strong>المصدر الأساسي:</strong> {data.bookTitleAr} — {data.authorAr}
              </div>
              <div>
                <strong>الباب والرقم:</strong> {data.chapterTitleAr} — حديث رقم {data.idInBook}
              </div>
              <div>
                <strong>الطبعة والترخيص:</strong> {data.edition} · {data.sourceLicense}
              </div>
            </div>

            {data.parallelNarrations.length > 0 ? (
              <div className="space-y-2.5">
                <div className="text-xs font-bold opacity-80">
                  روايات وطرق موازية مرصودة في مصنفات الموسوعة ({data.parallelNarrations.length}):
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  {data.parallelNarrations.map((p) => {
                    const pSpec = PRIMARY_HADITH_GRADE_META[p.primaryGrade || 'unverified'];
                    return (
                      <div
                        key={`${p.bookId}-${p.idInBook}`}
                        className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                            <span className="text-[var(--he-accent)]">{p.bookTitleAr}</span>
                            <span aria-hidden="true">·</span>
                            <span>رقم {p.idInBook}</span>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: isDark ? pSpec.textDark : pSpec.textLight }}>
                              {p.primaryGradeLabelAr}
                            </span>
                            {p.companionNameAr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="opacity-80">عن {p.companionNameAr}</span>
                              </>
                            )}
                          </div>
                          <p className="text-xs opacity-85 line-clamp-2 leading-relaxed">
                            {p.excerpt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenOtherHadith(p.bookId, p.idInBook)}
                          className="px-3.5 py-2 rounded-xl text-xs font-black border shrink-0 cursor-pointer hover:brightness-95"
                          style={{
                            backgroundColor: 'var(--he-surface)',
                            borderColor: 'var(--he-border)',
                            color: 'var(--he-accent)'
                          }}
                        >
                          مقارنة وفتح الحديث
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-xs opacity-75">
                لم تُرصد رواية موازية مطابقة لفظياً في المصنفات الأخرى ضمن الفهرس السريع؛ يمكن
                البحث بجملة من المتن في البحث الشامل للموسوعة.
              </div>
            )}
          </section>
        </div>
      </article>
    </div>
  );
};
