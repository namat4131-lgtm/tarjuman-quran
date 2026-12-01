import React, { useEffect, useState } from 'react';
import { Bookmark, Check, RotateCcw, Sliders, Trash2 } from 'lucide-react';
import {
  RICH_CUSTOM_COLOR_SWATCHES,
  sanitizeHexColor,
} from '../data/appThemes';
import {
  buildHadithCustomConfigFromTheme,
  getDefaultHadithCustomConfig,
  HADITH_ENCYCLOPEDIA_THEME_LIST,
  HadithEncyclopediaBuiltInThemeId,
  HadithEncyclopediaCustomColors,
  HadithEncyclopediaCustomConfig,
  loadHadithCustomPresets,
  saveHadithCustomPresets,
  SavedHadithCustomThemePreset,
} from '../data/hadithEncyclopediaThemes';

interface HadithCustomThemeStudioProps {
  isDark: boolean;
  config: HadithEncyclopediaCustomConfig;
  onChangeLive: (next: HadithEncyclopediaCustomConfig) => void;
  onSaveAndApply: (next: HadithEncyclopediaCustomConfig) => void;
}

const HADITH_16_CONTROLS: Array<{
  key: keyof HadithEncyclopediaCustomColors;
  labelAr: string;
  section: 'general' | 'tree' | 'typography';
}> = [
  { key: 'pageBg', labelAr: 'الخلفية العامة', section: 'general' },
  { key: 'cardBg', labelAr: 'خلفية البطاقات', section: 'general' },
  { key: 'cardBorder', labelAr: 'حدود البطاقات', section: 'general' },
  { key: 'buttonIconColor', labelAr: 'الأزرار والأيقونات', section: 'general' },
  { key: 'sahabiCardBg', labelAr: 'بطاقة الصحابي', section: 'tree' },
  { key: 'tabiiCardBg', labelAr: 'بطاقة التابعي', section: 'tree' },
  { key: 'atbaCardBg', labelAr: 'بطاقة تابع التابعي', section: 'tree' },
  { key: 'otherNarratorCardBg', labelAr: 'بطاقة بقية الرواة', section: 'tree' },
  { key: 'collectorCardBg', labelAr: 'بطاقة المصنّف', section: 'tree' },
  { key: 'edgeLineColor', labelAr: 'خطوط اتصال الأسانيد', section: 'tree' },
  { key: 'arrowColor', labelAr: 'لون الأسهم', section: 'tree' },
  { key: 'narratorNameColor', labelAr: 'أسماء الرواة', section: 'typography' },
  { key: 'hadithTextColor', labelAr: 'نصوص الأحاديث', section: 'typography' },
  { key: 'headingColor', labelAr: 'العناوين الرئيسية', section: 'typography' },
  { key: 'subHeadingColor', labelAr: 'العناوين الفرعية', section: 'typography' },
  { key: 'statsNumberColor', labelAr: 'الأرقام والإحصائيات', section: 'typography' },
];

export const HadithCustomThemeStudio: React.FC<HadithCustomThemeStudioProps> = ({
  isDark,
  config,
  onChangeLive,
  onSaveAndApply,
}) => {
  const [activeKey, setActiveKey] = useState<keyof HadithEncyclopediaCustomColors>('sahabiCardBg');
  const [hexMap, setHexMap] = useState<Record<keyof HadithEncyclopediaCustomColors, string>>(() => ({
    ...config.colors,
  }));
  const [savedPresets, setSavedPresets] = useState<SavedHadithCustomThemePreset[]>(() =>
    loadHadithCustomPresets()
  );
  const [presetName, setPresetName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setHexMap({ ...config.colors });
  }, [config]);

  const setColor = (key: keyof HadithEncyclopediaCustomColors, raw: string) => {
    setHexMap((prev) => ({ ...prev, [key]: raw }));
    const cleaned = raw.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(cleaned) || /^#[0-9a-fA-F]{3}$/.test(cleaned)) {
      const safe = sanitizeHexColor(cleaned, config.colors[key]);
      onChangeLive({
        ...config,
        colors: { ...config.colors, [key]: safe },
      });
    }
  };

  const handleSeedFromBuiltIn = (baseId: HadithEncyclopediaBuiltInThemeId) => {
    const seeded = buildHadithCustomConfigFromTheme(baseId, isDark);
    onChangeLive(seeded);
    setNotice('تم تحميل ألوان السمة كنقطة بداية — يمكنك تعديل كل عنصر بحرية');
    setTimeout(() => setNotice(null), 2400);
  };

  const handleReset = () => {
    const def = getDefaultHadithCustomConfig(isDark);
    onChangeLive(def);
    setNotice('تمت استعادة الإعدادات الافتراضية لسمة التخصيص اليدوي');
    setTimeout(() => setNotice(null), 2400);
  };

  const handleSavePreset = () => {
    const name = presetName.trim();
    if (!name) return;
    const item: SavedHadithCustomThemePreset = {
      id: `he-custom-${Date.now()}`,
      name: name.slice(0, 40),
      createdAt: new Date().toISOString(),
      config: {
        colors: { ...config.colors },
        fontScale: config.fontScale,
        cardOpacity: config.cardOpacity,
      },
    };
    const next = [item, ...savedPresets].slice(0, 12);
    setSavedPresets(next);
    saveHadithCustomPresets(next);
    setPresetName('');
    setNotice(`تم حفظ السمة المخصصة «${item.name}»`);
    setTimeout(() => setNotice(null), 2400);
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    saveHadithCustomPresets(next);
  };

  const panelBg = isDark ? 'bg-stone-900/90 border-stone-800' : 'bg-stone-50 border-stone-200';
  const subCard = isDark ? 'bg-stone-950/75 border-stone-800' : 'bg-white border-stone-200';
  const textMain = isDark ? 'text-stone-100' : 'text-stone-900';
  const textMuted = isDark ? 'text-stone-400' : 'text-stone-600';

  return (
    <div className={`mt-4 rounded-2xl border p-4 space-y-4 ${panelBg}`} dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--he-accent)]" />
          <div>
            <h4 className={`text-sm font-extrabold ${textMain}`}>
              محرر التخصيص اليدوي للموسوعة وشجرة الأسانيد (١٦ عنصراً مستقلاً)
            </h4>
            <p className={`text-[11px] ${textMuted}`}>
              كل طبقة في شجرة الإسناد وكل عنصر في الواجهة يقبل لوناً مستقلاً تماماً مع معاينة فورية
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${subCard} ${textMain}`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة الضبط</span>
        </button>
      </div>

      {notice && (
        <div className="px-3 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Quick Start from any of the 5 built-in Encyclopedia themes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`text-[11px] font-bold ml-1 ${textMuted}`}>
          ابدأ من سمة جاهزة وعدّلها:
        </span>
        {HADITH_ENCYCLOPEDIA_THEME_LIST.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleSeedFromBuiltIn(t.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${subCard} ${textMain}`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: t.primary }}
            />
            <span>{t.nameAr}</span>
          </button>
        ))}
      </div>

      {/* Live Mini Isnad Tree Preview */}
      <div
        className="rounded-xl border p-3.5 space-y-2.5 transition-colors"
        style={{
          backgroundColor: sanitizeHexColor(config.colors.pageBg),
          borderColor: sanitizeHexColor(config.colors.cardBorder),
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-extrabold"
            style={{ color: sanitizeHexColor(config.colors.headingColor) }}
          >
            معاينة مباشرة لطبقات شجرة الإسناد والنص
          </span>
          <span
            className="text-xs font-extrabold tabular-nums"
            style={{ color: sanitizeHexColor(config.colors.statsNumberColor) }}
          >
            ٤٣٬٧٨٢ حديثاً
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 py-1">
          {[
            { label: 'الصحابي', bg: config.colors.sahabiCardBg },
            { label: 'التابعي', bg: config.colors.tabiiCardBg },
            { label: 'تابع التابعي', bg: config.colors.atbaCardBg },
            { label: 'بقية الرواة', bg: config.colors.otherNarratorCardBg },
            { label: 'المصنّف', bg: config.colors.collectorCardBg },
          ].map((node, idx, arr) => (
            <React.Fragment key={node.label}>
              <div
                className="px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold shadow-sm"
                style={{
                  backgroundColor: sanitizeHexColor(node.bg),
                  borderColor: sanitizeHexColor(config.colors.cardBorder),
                  color: sanitizeHexColor(config.colors.narratorNameColor),
                  opacity: config.cardOpacity / 100,
                }}
              >
                {node.label}
              </div>
              {idx < arr.length - 1 && (
                <span
                  className="font-black text-xs select-none"
                  style={{ color: sanitizeHexColor(config.colors.arrowColor) }}
                >
                  ←
                </span>
              )}
            </React.Fragment>
          ))}
        </div>

        <div
          className="rounded-xl border p-2.5"
          style={{
            backgroundColor: sanitizeHexColor(config.colors.cardBg),
            borderColor: sanitizeHexColor(config.colors.cardBorder),
            opacity: config.cardOpacity / 100,
          }}
        >
          <p
            className="leading-relaxed font-semibold"
            style={{
              color: sanitizeHexColor(config.colors.hadithTextColor),
              fontSize: `${Math.round(13 * config.fontScale)}px`,
            }}
          >
            «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى»
          </p>
          <p
            className="text-[11px] mt-1"
            style={{ color: sanitizeHexColor(config.colors.subHeadingColor) }}
          >
            معاينة خط المتن والعنوان الفرعي وحدود البطاقة
          </p>
        </div>
      </div>

      {/* 18 Rich Swatches bound to Active Element */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-xs font-extrabold ${textMain}`}>
            لوحة الألوان المشبعة السريعة (١٨ لوناً)
          </span>
          <span className="text-[11px] font-bold text-[var(--he-accent)]">
            تلوين: {HADITH_16_CONTROLS.find((c) => c.key === activeKey)?.labelAr}
          </span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5">
          {RICH_CUSTOM_COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              onClick={() => setColor(activeKey, sw.hex)}
              title={`${sw.nameAr} (${sw.hex})`}
              className={`flex flex-col items-center gap-1 p-1 rounded-xl border cursor-pointer transition-transform active:scale-95 ${subCard}`}
            >
              <span
                className="w-5 h-5 rounded-md border border-black/20"
                style={{ backgroundColor: sw.hex }}
              />
              <span className={`text-[9px] font-bold truncate w-full text-center ${textMuted}`}>
                {sw.nameAr}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* All 16 Independent Color Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {HADITH_16_CONTROLS.map((ctrl) => {
          const isSelected = activeKey === ctrl.key;
          const safeHex = sanitizeHexColor(config.colors[ctrl.key]);
          return (
            <div
              key={ctrl.key}
              onClick={() => setActiveKey(ctrl.key)}
              className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                isSelected
                  ? 'border-[var(--he-primary)] bg-[var(--he-primary)]/10'
                  : subCard
              }`}
            >
              <div className="min-w-0">
                <div className={`text-xs font-bold truncate ${textMain}`}>{ctrl.labelAr}</div>
                <input
                  type="text"
                  value={hexMap[ctrl.key] ?? safeHex}
                  onChange={(e) => setColor(ctrl.key, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  dir="ltr"
                  maxLength={7}
                  className={`mt-1 w-24 px-2 py-0.5 rounded-md border text-[11px] font-mono uppercase tabular-nums focus:outline-none ${subCard} ${textMain}`}
                />
              </div>
              <input
                type="color"
                value={safeHex}
                onChange={(e) => setColor(ctrl.key, e.target.value)}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveKey(ctrl.key);
                }}
                aria-label={ctrl.labelAr}
                className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 cursor-pointer shrink-0 bg-transparent p-0.5"
              />
            </div>
          );
        })}
      </div>

      {/* Font Size & Card Opacity Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className={`rounded-xl border p-3 space-y-1.5 ${subCard}`}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={textMain}>حجم خطوط الموسوعة والأسانيد</span>
            <span className="tabular-nums font-mono text-[var(--he-accent)]">
              {Math.round(config.fontScale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={85}
            max={135}
            step={5}
            value={Math.round(config.fontScale * 100)}
            onChange={(e) =>
              onChangeLive({ ...config, fontScale: Number(e.target.value) / 100 })
            }
            className="w-full cursor-pointer"
          />
        </div>

        <div className={`rounded-xl border p-3 space-y-1.5 ${subCard}`}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={textMain}>شفافية خلفيات البطاقات</span>
            <span className="tabular-nums font-mono text-[var(--he-accent)]">
              {config.cardOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={65}
            max={100}
            step={1}
            value={config.cardOpacity}
            onChange={(e) =>
              onChangeLive({ ...config, cardOpacity: Number(e.target.value) })
            }
            className="w-full cursor-pointer"
          />
        </div>
      </div>

      {/* Save Multiple Named Custom Encyclopedia Themes */}
      <div className={`rounded-xl border p-3 space-y-2.5 ${subCard}`}>
        <div className={`flex items-center gap-1.5 text-xs font-extrabold ${textMain}`}>
          <Bookmark className="w-3.5 h-3.5 text-[var(--he-accent)]" />
          <span>السمات المخصصة المحفوظة للموسوعة ({savedPresets.length})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="اسم التصميم (مثلاً: شجرة الأندلس، مخطوطة ليلية...)"
            maxLength={40}
            className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border text-xs focus:outline-none ${subCard} ${textMain}`}
          />
          <button
            type="button"
            onClick={handleSavePreset}
            disabled={!presetName.trim()}
            className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold text-white bg-[var(--he-primary)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            حفظ التصميم باسم
          </button>
        </div>

        {savedPresets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {savedPresets.map((p) => (
              <div
                key={p.id}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs ${panelBg}`}
              >
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{ backgroundColor: sanitizeHexColor(p.config.colors.sahabiCardBg) }}
                  />
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{ backgroundColor: sanitizeHexColor(p.config.colors.buttonIconColor) }}
                  />
                </span>
                <span className={`font-bold ${textMain}`}>{p.name}</span>
                <button
                  type="button"
                  onClick={() => onSaveAndApply(p.config)}
                  className="text-[11px] font-extrabold underline text-[var(--he-accent)] cursor-pointer"
                >
                  تطبيق
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePreset(p.id)}
                  aria-label={`حذف ${p.name}`}
                  className={`p-0.5 cursor-pointer ${textMuted}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save & Apply CTA */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => onSaveAndApply(config)}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-[var(--he-primary)] hover:opacity-95 cursor-pointer whitespace-nowrap"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>حفظ وتطبيق التخصيص اليدوي</span>
        </button>
      </div>
    </div>
  );
};
