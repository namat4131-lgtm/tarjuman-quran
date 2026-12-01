import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Search,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Save,
  Trash2,
  RefreshCw,
  FileCheck2
} from 'lucide-react';
import type { Theme, Language } from '../types';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import {
  LocalePack,
  NonArabicLanguage,
  TranslationAdminOverride,
  TranslationCoverageStats,
  TranslationStatus,
  deleteTranslationAdminOverride,
  loadTranslationAdminOverrides,
  upsertTranslationAdminOverride
} from '../utils/locales/types';
import {
  applyDomTranslations,
  refreshTranslationAdminOverrides,
  runTranslationCoverageAudit
} from '../utils/globalTranslator';

interface TranslationAdminPanelProps {
  theme: Theme;
  activeLanguage?: Language;
}

const TARGET_LANGS: Array<{ code: NonArabicLanguage; label: string; dir: 'rtl' | 'ltr' }> = [
  { code: 'en', label: 'English (LTR)', dir: 'ltr' },
  { code: 'tr', label: 'Türkçe (LTR)', dir: 'ltr' },
  { code: 'ku', label: 'کوردی سۆرانی (RTL)', dir: 'rtl' },
  { code: 'kmr', label: 'Kurdî Kurmancî (LTR)', dir: 'ltr' }
];

const STATUS_LABELS: Record<TranslationStatus, string> = {
  complete: 'مكتملة',
  'in-review': 'قيد المراجعة',
  unavailable: 'غير متوفرة'
};

export const TranslationAdminPanel: React.FC<TranslationAdminPanelProps> = ({
  theme,
  activeLanguage = 'ar'
}) => {
  const isLight = theme === 'light';
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<TranslationCoverageStats | null>(null);
  const [allKeys, setAllKeys] = useState<string[]>([]);
  const [packs, setPacks] = useState<Record<NonArabicLanguage, LocalePack> | null>(null);
  const [overrides, setOverrides] = useState<Record<string, TranslationAdminOverride>>(() =>
    loadTranslationAdminOverrides()
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(25);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [newKeyInput, setNewKeyInput] = useState('');
  const [draftValues, setDraftValues] = useState<Record<NonArabicLanguage, string>>({
    en: '',
    tr: '',
    ku: '',
    kmr: ''
  });
  const [draftStatus, setDraftStatus] = useState<Record<NonArabicLanguage, TranslationStatus>>({
    en: 'complete',
    tr: 'complete',
    ku: 'complete',
    kmr: 'complete'
  });
  const [draftSourceNote, setDraftSourceNote] = useState('');
  const [draftTranslator, setDraftTranslator] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const runAudit = async () => {
    setLoading(true);
    try {
      const res = await runTranslationCoverageAudit();
      setStats(res.stats);
      setAllKeys(res.allKeys);
      setPacks(res.packs);
      setOverrides(loadTranslationAdminOverrides());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAudit();
  }, []);

  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allKeys;
    return allKeys.filter((k) => {
      if (k.toLowerCase().includes(q)) return true;
      const ov = overrides[k];
      for (const lang of ['en', 'tr', 'ku', 'kmr'] as NonArabicLanguage[]) {
        const val = (ov && ov[lang]) || packs?.[lang]?.exact[k] || '';
        if (val.toLowerCase().includes(q)) return true;
      }
      return false;
    });
  }, [allKeys, searchQuery, overrides, packs]);

  const startEditKey = (key: string) => {
    const ov = overrides[key];
    setEditingKey(key);
    setDraftValues({
      en: ov?.en ?? packs?.en.exact[key] ?? '',
      tr: ov?.tr ?? packs?.tr.exact[key] ?? '',
      ku: ov?.ku ?? packs?.ku.exact[key] ?? '',
      kmr: ov?.kmr ?? packs?.kmr.exact[key] ?? ''
    });
    setDraftStatus({
      en: ov?.status?.en ?? (packs?.en.exact[key] ? 'complete' : 'unavailable'),
      tr: ov?.status?.tr ?? (packs?.tr.exact[key] ? 'complete' : 'unavailable'),
      ku: ov?.status?.ku ?? (packs?.ku.exact[key] ? 'complete' : 'unavailable'),
      kmr: ov?.status?.kmr ?? (packs?.kmr.exact[key] ? 'complete' : 'unavailable')
    });
    setDraftSourceNote(ov?.sourceNote || '');
    setDraftTranslator(ov?.translator || '');
  };

  const handleCreateNewKey = () => {
    const clean = newKeyInput.trim();
    if (!clean) return;
    setNewKeyInput('');
    startEditKey(clean);
  };

  const handleSaveOverride = async () => {
    if (!editingKey) return;
    const next = upsertTranslationAdminOverride({
      key: editingKey,
      en: draftValues.en.trim(),
      tr: draftValues.tr.trim(),
      ku: draftValues.ku.trim(),
      kmr: draftValues.kmr.trim(),
      status: draftStatus,
      sourceNote: draftSourceNote.trim(),
      translator: draftTranslator.trim(),
      updatedAt: new Date().toISOString()
    });
    setOverrides(next);
    refreshTranslationAdminOverrides();
    if (activeLanguage !== 'ar') {
      applyDomTranslations(activeLanguage);
    }
    setEditingKey(null);
    setToast('تم حفظ الترجمة وتحديث التغطية الفورية بنجاح.');
    await runAudit();
  };

  const handleDeleteOverride = async (key: string) => {
    const next = deleteTranslationAdminOverride(key);
    setOverrides(next);
    refreshTranslationAdminOverrides();
    if (activeLanguage !== 'ar') {
      applyDomTranslations(activeLanguage);
    }
    setToast('تمت استعادة الترجمة الافتراضية لهذا المفتاح.');
    await runAudit();
  };

  const cardSurface = isLight
    ? 'bg-[#fdfcf8] border-stone-200 text-stone-900'
    : 'bg-[#161b18] border-white/[0.08] text-neutral-100';

  const inputCls = isLight
    ? 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400'
    : 'bg-black/35 border-white/15 text-neutral-100 placeholder:text-neutral-500';

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header + Live Audit Trigger */}
      <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                نظام إدارة الترجمات وتقرير التدقيق الشامل (٤ لغات / ٥ أنماط)
              </h2>
              <p className="text-xs opacity-75 mt-0.5">
                إدارة النصوص باللغات: العربية (RTL)، الإنجليزية (LTR)، التركية (LTR)، الكردية السورانية (RTL)، والكردية الكرمانجية (LTR).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={runAudit}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            تحديث تقرير التدقيق
          </button>
        </div>

        {toast && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-500 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* Automated Audit Summary Grid */}
        {stats && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold opacity-85">
              <FileCheck2 className="w-4 h-4 text-emerald-500" />
              <span>تقرير الفحص الآلي لتغطية اللغات والاتجاهات (RTL / LTR)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const count = stats.counts[opt.code] ?? 0;
                const pct = stats.totalKeys > 0 ? Math.round((count / stats.totalKeys) * 100) : 100;
                const missingCount =
                  opt.code === 'ar' ? 0 : stats.missingKeys[opt.code]?.length || 0;
                return (
                  <div
                    key={opt.code}
                    className={`rounded-2xl border p-3.5 space-y-1.5 ${
                      isLight ? 'bg-white border-stone-200' : 'bg-black/30 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold truncate">{opt.nativeLabel}</span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                        {opt.dir}
                      </span>
                    </div>
                    <div className="text-lg font-extrabold">
                      {count} / {stats.totalKeys}
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] flex items-center justify-between opacity-75">
                      <span>التغطية: {pct}%</span>
                      {missingCount > 0 ? (
                        <span className="text-amber-500 font-bold inline-flex items-center gap-0.5">
                          <AlertTriangle className="w-3 h-3" />
                          {missingCount} ناقص
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-bold">مكتمل</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add Custom Key & Search */}
      <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(25);
              }}
              placeholder="ابحث في مفاتيح الترجمة بأي لغة..."
              className={`w-full rounded-xl border pr-10 pl-3 py-2.5 text-xs outline-none ${inputCls}`}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newKeyInput}
              onChange={(e) => setNewKeyInput(e.target.value)}
              placeholder="أضف نصاً عربياً جديداً للترجمة المخصصة..."
              className={`flex-1 rounded-xl border px-3 py-2.5 text-xs outline-none ${inputCls}`}
            />
            <button
              type="button"
              onClick={handleCreateNewKey}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة مفتاح
            </button>
          </div>
        </div>

        {/* Inline Editor Drawer */}
        {editingKey && (
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              isLight ? 'bg-amber-50/60 border-amber-300' : 'bg-amber-950/20 border-amber-500/35'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold text-amber-500">النص العربي الأصلي</div>
                <div className="text-sm font-extrabold mt-0.5">{editingKey}</div>
              </div>
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                className="text-xs px-3 py-1 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer"
              >
                إلغاء
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TARGET_LANGS.map((lang) => (
                <div key={lang.code} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold">{lang.label}</label>
                    <select
                      value={draftStatus[lang.code]}
                      onChange={(e) =>
                        setDraftStatus((prev) => ({
                          ...prev,
                          [lang.code]: e.target.value as TranslationStatus
                        }))
                      }
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${inputCls}`}
                    >
                      <option value="complete">{STATUS_LABELS.complete}</option>
                      <option value="in-review">{STATUS_LABELS['in-review']}</option>
                      <option value="unavailable">{STATUS_LABELS.unavailable}</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    dir={lang.dir}
                    value={draftValues[lang.code]}
                    onChange={(e) =>
                      setDraftValues((prev) => ({ ...prev, [lang.code]: e.target.value }))
                    }
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                    placeholder={`أدخل الترجمة (${lang.label})`}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <input
                type="text"
                value={draftTranslator}
                onChange={(e) => setDraftTranslator(e.target.value)}
                placeholder="اسم المترجم أو المراجع (اختياري)"
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
              />
              <input
                type="text"
                value={draftSourceNote}
                onChange={(e) => setDraftSourceNote(e.target.value)}
                placeholder="مصدر الترجمة أو ملاحظات التوثيق (اختياري)"
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveOverride}
                className="px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                حفظ واعتماد الترجمة
              </button>
            </div>
          </div>
        )}

        {/* Paginated Keys Table */}
        <div className="text-xs opacity-75 font-bold">
          عرض {Math.min(visibleLimit, filteredKeys.length)} من أصل {filteredKeys.length} مفتاح ترجمة (تعديلات مخصصة: {Object.keys(overrides).length})
        </div>

        <div className="space-y-2">
          {filteredKeys.slice(0, visibleLimit).map((key) => {
            const ov = overrides[key];
            const enVal = ov?.en || packs?.en.exact[key] || '—';
            const trVal = ov?.tr || packs?.tr.exact[key] || '—';
            const kuVal = ov?.ku || packs?.ku.exact[key] || '—';
            const kmrVal = ov?.kmr || packs?.kmr.exact[key] || '—';
            const isCustomized = Boolean(ov);

            return (
              <div
                key={key}
                className={`rounded-2xl border p-3.5 space-y-2 ${
                  isLight ? 'bg-white border-stone-200' : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold">{key}</span>
                    {isCustomized && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 font-bold">
                        معدّل من لوحة الإدارة
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditKey(key)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold hover:bg-emerald-600/25 cursor-pointer"
                    >
                      تعديل
                    </button>
                    {isCustomized && (
                      <button
                        type="button"
                        onClick={() => handleDeleteOverride(key)}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 cursor-pointer"
                        title="استعادة الافتراضي"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  <div className="rounded-lg bg-black/5 dark:bg-white/5 px-2.5 py-1.5" dir="ltr">
                    <span className="font-bold opacity-60 mr-1">EN:</span>
                    <span>{enVal}</span>
                  </div>
                  <div className="rounded-lg bg-black/5 dark:bg-white/5 px-2.5 py-1.5" dir="ltr">
                    <span className="font-bold opacity-60 mr-1">TR:</span>
                    <span>{trVal}</span>
                  </div>
                  <div className="rounded-lg bg-black/5 dark:bg-white/5 px-2.5 py-1.5" dir="rtl">
                    <span className="font-bold opacity-60 ml-1">سۆرانی:</span>
                    <span>{kuVal}</span>
                  </div>
                  <div className="rounded-lg bg-black/5 dark:bg-white/5 px-2.5 py-1.5" dir="ltr">
                    <span className="font-bold opacity-60 mr-1">KMR:</span>
                    <span>{kmrVal}</span>
                  </div>
                </div>

                {(ov?.translator || ov?.sourceNote) && (
                  <div className="text-[10px] opacity-70 flex flex-wrap gap-3">
                    {ov.translator && <span>المترجم/المراجع: {ov.translator}</span>}
                    {ov.sourceNote && <span>المصدر: {ov.sourceNote}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredKeys.length > visibleLimit && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 25)}
              className="px-5 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              عرض المزيد ({Math.min(25, filteredKeys.length - visibleLimit)} متبقٍ)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
