import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Eye, Palette, RotateCcw, Sliders, Trash2, X } from 'lucide-react';
import {
  APP_COLOR_THEMES,
  AppColorThemeId,
  applyAppThemeToDocument,
  buildTokensFromCustomConfig,
  CustomAppThemeColors,
  CustomAppThemeConfig,
  getAppColorTheme,
  getDefaultCustomAppTheme,
  loadSavedCustomAppPresets,
  loadSavedCustomAppTheme,
  MUSHAF_REQUIRED_THEME_IDS,
  MUSHAF_THEME_PALETTES,
  RICH_CUSTOM_COLOR_SWATCHES,
  sanitizeHexColor,
  saveCustomAppPresets,
  saveCustomAppTheme,
  SavedCustomAppThemePreset,
} from '../data/appThemes';
import { Theme } from '../types';
import { IslamicSkyCrescent, IslamicSkySun } from './IslamicIcons';

interface AppThemeSelectorProps {
  mode: Theme;
  onToggleMode: () => void;
  appliedTheme: AppColorThemeId;
  previewTheme: AppColorThemeId | null;
  onPreviewTheme: (id: AppColorThemeId | null) => void;
  onApplyTheme: (id: AppColorThemeId) => void;
  userId?: string | null;
  compact?: boolean;
}

const APP_COLOR_CONTROLS: Array<{
  key: keyof CustomAppThemeColors;
  labelAr: string;
  group: 'surfaces' | 'accents' | 'text';
}> = [
  { key: 'bgPrimary', labelAr: 'الخلفية الرئيسية', group: 'surfaces' },
  { key: 'bgSurface', labelAr: 'خلفيات الأقسام', group: 'surfaces' },
  { key: 'bgCard', labelAr: 'البطاقات', group: 'surfaces' },
  { key: 'navBg', labelAr: 'شريط التنقل السفلي', group: 'surfaces' },
  { key: 'menuBg', labelAr: 'القوائم والنوافذ المنبثقة', group: 'surfaces' },
  { key: 'borderColor', labelAr: 'الحدود والفواصل', group: 'surfaces' },
  { key: 'primaryColor', labelAr: 'أزرار التطبيق', group: 'accents' },
  { key: 'accentColor', labelAr: 'التحديد والعناصر النشطة', group: 'accents' },
  { key: 'iconColor', labelAr: 'الأيقونات', group: 'accents' },
  { key: 'headingColor', labelAr: 'العناوين', group: 'text' },
  { key: 'textPrimary', labelAr: 'النصوص الرئيسية', group: 'text' },
  { key: 'textSecondary', labelAr: 'النصوص الثانوية', group: 'text' },
];

export const AppThemeSelector: React.FC<AppThemeSelectorProps> = ({
  mode,
  onToggleMode,
  appliedTheme,
  previewTheme,
  onPreviewTheme,
  onApplyTheme,
  userId = null,
  compact = false,
}) => {
  const isDark = mode === 'dark';
  const activeVisualId = previewTheme ?? appliedTheme;
  const isPreviewing = previewTheme !== null && previewTheme !== appliedTheme;
  const previewDef = isPreviewing ? getAppColorTheme(previewTheme) : null;

  const [isCustomStudioOpen, setIsCustomStudioOpen] = useState<boolean>(
    activeVisualId === 'custom'
  );
  const [draftCustom, setDraftCustom] = useState<CustomAppThemeConfig>(() =>
    loadSavedCustomAppTheme(mode, userId)
  );
  const [hexInputs, setHexInputs] = useState<Record<keyof CustomAppThemeColors, string>>(() => ({
    ...loadSavedCustomAppTheme(mode, userId).colors,
  }));
  const [activeColorField, setActiveColorField] = useState<keyof CustomAppThemeColors>('primaryColor');
  const [savedPresets, setSavedPresets] = useState<SavedCustomAppThemePreset[]>(() =>
    loadSavedCustomAppPresets(userId)
  );
  const [presetNameInput, setPresetNameInput] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Reload mode-specific saved custom colors when Day/Night mode or user changes
  useEffect(() => {
    const loaded = loadSavedCustomAppTheme(mode, userId);
    setDraftCustom(loaded);
    setHexInputs({ ...loaded.colors });
    setSavedPresets(loadSavedCustomAppPresets(userId));
  }, [mode, userId]);

  useEffect(() => {
    if (activeVisualId === 'custom') {
      setIsCustomStudioOpen(true);
    }
  }, [activeVisualId]);

  const customPreviewTokens = useMemo(
    () => buildTokensFromCustomConfig(draftCustom, mode),
    [draftCustom, mode]
  );

  const applyLiveCustomDraft = (next: CustomAppThemeConfig) => {
    setDraftCustom(next);
    setHexInputs({ ...next.colors });
    onPreviewTheme('custom');
    applyAppThemeToDocument(mode, 'custom', next, userId);
  };

  const handleUpdateColor = (key: keyof CustomAppThemeColors, rawHex: string) => {
    setHexInputs((prev) => ({ ...prev, [key]: rawHex }));
    const trimmed = rawHex.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      const safe = sanitizeHexColor(trimmed, draftCustom.colors[key]);
      const next: CustomAppThemeConfig = {
        ...draftCustom,
        colors: { ...draftCustom.colors, [key]: safe },
      };
      setDraftCustom(next);
      onPreviewTheme('custom');
      applyAppThemeToDocument(mode, 'custom', next, userId);
    }
  };

  const handlePickSwatch = (hex: string) => {
    const safe = sanitizeHexColor(hex);
    const next: CustomAppThemeConfig = {
      ...draftCustom,
      colors: { ...draftCustom.colors, [activeColorField]: safe },
    };
    applyLiveCustomDraft(next);
  };

  const handleSliderChange = (
    field: 'saturation' | 'brightness' | 'cardOpacity' | 'contrast',
    value: number
  ) => {
    const next: CustomAppThemeConfig = {
      ...draftCustom,
      [field]: value,
    };
    applyLiveCustomDraft(next);
  };

  const handleSaveCustomTheme = () => {
    saveCustomAppTheme(mode, draftCustom, userId);
    applyAppThemeToDocument(mode, 'custom', draftCustom, userId);
    onApplyTheme('custom');
    setStatusFeedback('تم حفظ وتطبيق سمة التخصيص اليدوي بنجاح');
    setTimeout(() => setStatusFeedback(null), 2600);
  };

  const handleCancelCustomChanges = () => {
    const restored = loadSavedCustomAppTheme(mode, userId);
    setDraftCustom(restored);
    setHexInputs({ ...restored.colors });
    onPreviewTheme(null);
    applyAppThemeToDocument(mode, appliedTheme, restored, userId);
    if (appliedTheme !== 'custom') {
      setIsCustomStudioOpen(false);
    }
  };

  const handleResetCustomDefaults = () => {
    const def = getDefaultCustomAppTheme(mode);
    applyLiveCustomDraft(def);
    setStatusFeedback('تمت استعادة الألوان الافتراضية للمعاينة — اضغط حفظ لاعتمادها');
    setTimeout(() => setStatusFeedback(null), 2600);
  };

  const handleSaveNamedPreset = () => {
    const cleanName = presetNameInput.trim();
    if (!cleanName) return;
    const newPreset: SavedCustomAppThemePreset = {
      id: `custom-${Date.now()}`,
      name: cleanName.slice(0, 40),
      createdAt: new Date().toISOString(),
      config: {
        colors: { ...draftCustom.colors },
        saturation: draftCustom.saturation,
        brightness: draftCustom.brightness,
        cardOpacity: draftCustom.cardOpacity,
        contrast: draftCustom.contrast,
      },
    };
    const nextPresets = [newPreset, ...savedPresets].slice(0, 12);
    setSavedPresets(nextPresets);
    saveCustomAppPresets(nextPresets, userId);
    setPresetNameInput('');
    setStatusFeedback(`تم حفظ التصميم «${newPreset.name}» في قائمة التصاميم المحفوظة`);
    setTimeout(() => setStatusFeedback(null), 2600);
  };

  const handleApplySavedPreset = (preset: SavedCustomAppThemePreset) => {
    const copy: CustomAppThemeConfig = {
      colors: { ...preset.config.colors },
      saturation: preset.config.saturation,
      brightness: preset.config.brightness,
      cardOpacity: preset.config.cardOpacity,
      contrast: preset.config.contrast,
    };
    saveCustomAppTheme(mode, copy, userId);
    setDraftCustom(copy);
    setHexInputs({ ...copy.colors });
    applyAppThemeToDocument(mode, 'custom', copy, userId);
    onApplyTheme('custom');
    setStatusFeedback(`تم تطبيق التصميم «${preset.name}»`);
    setTimeout(() => setStatusFeedback(null), 2400);
  };

  const handleDeleteSavedPreset = (presetId: string) => {
    const nextPresets = savedPresets.filter((p) => p.id !== presetId);
    setSavedPresets(nextPresets);
    saveCustomAppPresets(nextPresets, userId);
  };

  const isCustomApplied = appliedTheme === 'custom';
  const isCustomVisual = activeVisualId === 'custom';

  return (
    <div className="space-y-4" dir="rtl">
      {/* Section Header & Day/Night Sky Control */}
      <div
        className="rounded-2xl border p-4 transition-colors"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'var(--border-color)',
                color: 'var(--primary-color)',
              }}
            >
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3
                className="text-sm sm:text-base font-extrabold"
                style={{ color: 'var(--heading-color, var(--text-primary))' }}
              >
                السمات والألوان
              </h3>
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                اختر مظهر التطبيق وخلفية المصحف (أبيض، كريمي فاتح، فستقي فاتح، نعناعي، أصفر زبدي) أو إحدى السمات الكلاسيكية والتخصيص اليدوي
              </p>
            </div>
          </div>

          {/* Day/Night Mode Toggle + Sky Icon */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMode}
              title={isDark ? 'التحويل إلى الوضع النهاري' : 'التحويل إلى الوضع الليلي'}
              aria-label={isDark ? 'أيقونة الهلال — التبديل للوضع النهاري' : 'أيقونة الشمس — التبديل للوضع الليلي'}
              className="w-10 h-10 rounded-xl border flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'var(--border-color)',
                color: 'var(--primary-color)',
              }}
            >
              {isDark ? (
                <IslamicSkyCrescent className="w-5 h-5" />
              ) : (
                <IslamicSkySun className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMode}
              className="px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              {isDark ? 'الوضع الليلي' : 'الوضع النهاري'}
            </button>
          </div>
        </div>

        {/* Live Preview Confirmation Bar */}
        {isPreviewing && previewDef && (
          <div
            className="mt-3.5 p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2.5"
            style={{
              backgroundColor: 'var(--primary-soft)',
              borderColor: 'var(--primary-color)',
            }}
          >
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              <Eye className="w-4 h-4 shrink-0" style={{ color: 'var(--primary-color)' }} />
              <span>
                معاينة مباشرة: <strong>{previewDef.name}</strong> — لم يتم الحفظ بعد
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (previewDef.id === 'custom') {
                    handleSaveCustomTheme();
                  } else {
                    onApplyTheme(previewDef.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold text-white transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'var(--primary-color)' }}
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>اعتماد السمة</span>
              </button>
              <button
                type="button"
                onClick={handleCancelCustomChanges}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-secondary)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إلغاء</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick 5 Mushaf & App Paper Themes Strip (أبيض، كريمي فاتح، فستقي فاتح، نعناعي، أصفر زبدي) */}
      <div
        className="rounded-2xl border p-3.5 space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs sm:text-sm font-extrabold"
            style={{ color: 'var(--heading-color, var(--text-primary))' }}
          >
            مظاهر صفحة المصحف والخلفية
          </span>
          <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            تتغيّر خلفية المصحف وشريط السورة والأرقام فورًا
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MUSHAF_REQUIRED_THEME_IDS.map((themeId) => {
            const item = APP_COLOR_THEMES.find((t) => t.id === themeId);
            const pal = MUSHAF_THEME_PALETTES[themeId as keyof typeof MUSHAF_THEME_PALETTES];
            if (!item || !pal) return null;
            const isSelected = activeVisualId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-mushaf-theme-choice={item.id}
                onClick={() => {
                  setIsCustomStudioOpen(false);
                  onApplyTheme(item.id);
                }}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-transform active:scale-95 cursor-pointer text-center"
                style={{
                  backgroundColor: pal.bg,
                  borderColor: isSelected ? pal.surahBlack : pal.metaBorder,
                  color: pal.ink,
                  boxShadow: isSelected ? `0 0 0 2px ${pal.surahAccent}` : undefined,
                }}
              >
                <div className="w-full h-5 rounded-md border flex items-center justify-center text-[10px] font-bold"
                  style={{
                    backgroundColor: pal.surahBg,
                    borderColor: pal.surahBlack,
                    color: pal.surahText,
                  }}
                >
                  سُورَةُ البقرة
                </div>
                <span className="text-xs font-extrabold leading-tight">{item.name}</span>
                <span
                  dir="ltr"
                  className="text-[10px] font-mono opacity-75"
                  style={{ color: pal.metaMuted }}
                >
                  {pal.bg}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* All Built-In Themes Grid + Manual Custom Theme */}
      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-3`}>
        {APP_COLOR_THEMES.filter((item) => !MUSHAF_REQUIRED_THEME_IDS.includes(item.id)).map((item) => {
          const isApplied = appliedTheme === item.id;
          const isCurrentlyVisual = activeVisualId === item.id;
          const modeTokens = isDark ? item.dark : item.light;

          return (
            <div
              key={item.id}
              className="rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-3"
              style={{
                backgroundColor: modeTokens.bgCard,
                borderColor: isCurrentlyVisual ? modeTokens.primaryColor : modeTokens.borderColor,
                boxShadow: isCurrentlyVisual
                  ? `0 0 0 2px ${modeTokens.primarySoft}`
                  : undefined,
              }}
            >
              <div>
                <div
                  className="rounded-xl p-2.5 border mb-3"
                  style={{
                    backgroundColor: modeTokens.bgPrimary,
                    borderColor: modeTokens.borderColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      {item.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {isApplied ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white"
                        style={{ backgroundColor: modeTokens.primaryColor }}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                        مُفعّلة
                      </span>
                    ) : isCurrentlyVisual ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border"
                        style={{
                          backgroundColor: modeTokens.primarySoft,
                          borderColor: modeTokens.primaryColor,
                          color: modeTokens.primaryColor,
                        }}
                      >
                        <Eye className="w-3 h-3" />
                        معاينة
                      </span>
                    ) : null}
                  </div>

                  <div
                    className="rounded-lg p-2 border flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: modeTokens.bgCard,
                      borderColor: modeTokens.borderColor,
                    }}
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div
                        className="h-2 w-20 rounded-full"
                        style={{ backgroundColor: modeTokens.primaryColor }}
                      />
                      <div
                        className="h-1.5 w-28 rounded-full opacity-55"
                        style={{ backgroundColor: modeTokens.textSecondary }}
                      />
                    </div>
                    <span
                      className="px-2 py-1 rounded-md text-[10px] font-bold text-white shrink-0"
                      style={{ backgroundColor: modeTokens.primaryColor }}
                    >
                      ترجمان القرآن
                    </span>
                  </div>
                </div>

                <h4
                  className="text-sm font-extrabold"
                  style={{ color: modeTokens.textPrimary }}
                >
                  {item.name}
                </h4>
                <p
                  className="text-[11.5px] mt-1 leading-relaxed"
                  style={{ color: modeTokens.textSecondary }}
                >
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomStudioOpen(false);
                    onPreviewTheme(item.id === appliedTheme ? null : item.id);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: modeTokens.bgSubcard,
                    borderColor: modeTokens.borderColor,
                    color: modeTokens.textPrimary,
                  }}
                >
                  <Eye className="w-3.5 h-3.5" style={{ color: modeTokens.primaryColor }} />
                  <span>معاينة</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsCustomStudioOpen(false);
                    onApplyTheme(item.id);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap"
                  style={
                    isApplied
                      ? {
                          backgroundColor: modeTokens.primarySoft,
                          color: modeTokens.primaryColor,
                          border: `1px solid ${modeTokens.primaryColor}`,
                        }
                      : {
                          backgroundColor: modeTokens.primaryColor,
                          color: '#ffffff',
                        }
                  }
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isApplied ? 'مُختارة' : 'تطبيق'}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* 6th Theme Card: التخصيص اليدوي الكامل */}
        <div
          className="rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-3"
          style={{
            backgroundColor: customPreviewTokens.bgCard,
            borderColor: isCustomVisual
              ? customPreviewTokens.primaryColor
              : customPreviewTokens.borderColor,
            boxShadow: isCustomVisual
              ? `0 0 0 2px ${customPreviewTokens.primarySoft}`
              : undefined,
          }}
        >
          <div>
            <div
              className="rounded-xl p-2.5 border mb-3"
              style={{
                backgroundColor: customPreviewTokens.bgPrimary,
                borderColor: customPreviewTokens.borderColor,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1">
                  {[
                    draftCustom.colors.primaryColor,
                    draftCustom.colors.accentColor,
                    draftCustom.colors.iconColor,
                    draftCustom.colors.bgPrimary,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-full border border-black/20"
                      style={{ backgroundColor: sanitizeHexColor(hex) }}
                    />
                  ))}
                </div>
                {isCustomApplied ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: customPreviewTokens.primaryColor }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                    مُفعّلة
                  </span>
                ) : isCustomVisual ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border"
                    style={{
                      backgroundColor: customPreviewTokens.primarySoft,
                      borderColor: customPreviewTokens.primaryColor,
                      color: customPreviewTokens.primaryColor,
                    }}
                  >
                    <Eye className="w-3 h-3" />
                    معاينة
                  </span>
                ) : (
                  <span
                    className="text-[10px] font-bold"
                    style={{ color: customPreviewTokens.textSecondary }}
                  >
                    12 عنصراً
                  </span>
                )}
              </div>

              <div
                className="rounded-lg p-2 border flex items-center justify-between gap-2"
                style={{
                  backgroundColor: customPreviewTokens.bgCard,
                  borderColor: customPreviewTokens.borderColor,
                }}
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div
                    className="h-2 w-20 rounded-full"
                    style={{ backgroundColor: customPreviewTokens.primaryColor }}
                  />
                  <div
                    className="h-1.5 w-28 rounded-full opacity-65"
                    style={{ backgroundColor: customPreviewTokens.accentColor }}
                  />
                </div>
                <span
                  className="px-2 py-1 rounded-md text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: customPreviewTokens.primaryColor }}
                >
                  تخصيصك
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Sliders className="w-4 h-4 shrink-0" style={{ color: customPreviewTokens.primaryColor }} />
              <h4
                className="text-sm font-extrabold"
                style={{ color: customPreviewTokens.headingColor || customPreviewTokens.textPrimary }}
              >
                تخصيص يدوي
              </h4>
            </div>
            <p
              className="text-[11.5px] mt-1 leading-relaxed"
              style={{ color: customPreviewTokens.textSecondary }}
            >
              اختر كل لون بدقة من ١٨ درجة مشبعة أو كود HEX مع ضبط التشبيع والسطوع والشفافية والتباين
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsCustomStudioOpen((prev) => !prev);
                applyLiveCustomDraft(draftCustom);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: customPreviewTokens.bgSubcard,
                borderColor: customPreviewTokens.borderColor,
                color: customPreviewTokens.textPrimary,
              }}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: customPreviewTokens.primaryColor }} />
              <span>{isCustomStudioOpen ? 'إخفاء المحرر' : 'فتح المحرر'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveCustomTheme}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap"
              style={
                isCustomApplied
                  ? {
                      backgroundColor: customPreviewTokens.primarySoft,
                      color: customPreviewTokens.primaryColor,
                      border: `1px solid ${customPreviewTokens.primaryColor}`,
                    }
                  : {
                      backgroundColor: customPreviewTokens.primaryColor,
                      color: '#ffffff',
                    }
              }
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{isCustomApplied ? 'مُختارة' : 'اعتماد'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable 12-Element + 18-Swatch + 4-Slider + Named-Presets Manual Studio */}
      {isCustomStudioOpen && (
        <div
          className="rounded-2xl border p-4 space-y-5 transition-colors"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--primary-color)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4" style={{ color: 'var(--primary-color)' }} />
              <div>
                <h4
                  className="text-sm font-extrabold"
                  style={{ color: 'var(--heading-color, var(--text-primary))' }}
                >
                  استوديو التخصيص اليدوي الكامل ({isDark ? 'الوضع الليلي' : 'الوضع النهاري'})
                </h4>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  تظهر التعديلات فوراً على كامل الواجهة قبل الحفظ؛ اضغط «حفظ التعديلات» لتثبيتها
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetCustomDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الافتراضي</span>
            </button>
          </div>

          {statusFeedback && (
            <div
              className="px-3.5 py-2 rounded-xl border text-xs font-bold"
              style={{
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'var(--primary-color)',
                color: 'var(--text-primary)',
              }}
            >
              {statusFeedback}
            </div>
          )}

          {/* 18 Rich Saturated Color Swatches bound to Active Element */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                لوحة الألوان المشبعة السريعة (١٨ لوناً)
              </span>
              <span className="text-[11px] font-bold" style={{ color: 'var(--primary-color)' }}>
                العنصر المحدد حالياً:{' '}
                {APP_COLOR_CONTROLS.find((c) => c.key === activeColorField)?.labelAr}
              </span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5">
              {RICH_CUSTOM_COLOR_SWATCHES.map((sw) => {
                const isSelected =
                  sanitizeHexColor(draftCustom.colors[activeColorField]) ===
                  sanitizeHexColor(sw.hex);
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => handlePickSwatch(sw.hex)}
                    title={`${sw.nameAr} (${sw.hex})`}
                    className="group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-transform active:scale-95 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      borderColor: isSelected ? 'var(--primary-color)' : 'var(--border-color)',
                    }}
                  >
                    <span
                      className="w-6 h-6 rounded-lg border border-black/20 shadow-inner"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span
                      className="text-[9.5px] font-bold truncate w-full text-center"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {sw.nameAr}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 12 Independent Color Controls */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold block" style={{ color: 'var(--text-primary)' }}>
              التحكم المستقل بجميع عناصر الواجهة (١٢ عنصراً)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {APP_COLOR_CONTROLS.map((ctrl) => {
                const isSelected = activeColorField === ctrl.key;
                const safeHex = sanitizeHexColor(draftCustom.colors[ctrl.key]);
                return (
                  <div
                    key={ctrl.key}
                    onClick={() => setActiveColorField(ctrl.key)}
                    className="rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isSelected ? 'var(--primary-soft)' : 'var(--bg-subcard)',
                      borderColor: isSelected ? 'var(--primary-color)' : 'var(--border-color)',
                    }}
                  >
                    <div className="min-w-0">
                      <div
                        className="text-xs font-bold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {ctrl.labelAr}
                      </div>
                      <input
                        type="text"
                        value={hexInputs[ctrl.key] ?? safeHex}
                        onChange={(e) => handleUpdateColor(ctrl.key, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        dir="ltr"
                        maxLength={7}
                        aria-label={`كود HEX لـ ${ctrl.labelAr}`}
                        className="mt-1 w-24 px-2 py-0.5 rounded-md border text-[11px] font-mono uppercase tabular-nums focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <input
                      type="color"
                      value={safeHex}
                      onChange={(e) => handleUpdateColor(ctrl.key, e.target.value)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveColorField(ctrl.key);
                      }}
                      aria-label={`اختيار لون ${ctrl.labelAr}`}
                      className="w-9 h-9 rounded-lg border cursor-pointer shrink-0 bg-transparent p-0.5"
                      style={{ borderColor: 'var(--border-color)' }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Precision Sliders: Saturation, Brightness, Card Opacity, Contrast */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              {
                key: 'saturation' as const,
                label: 'شدة تشبيع الألوان',
                min: 50,
                max: 160,
                value: draftCustom.saturation,
              },
              {
                key: 'brightness' as const,
                label: 'درجة سطوع الألوان',
                min: 75,
                max: 125,
                value: draftCustom.brightness,
              },
              {
                key: 'cardOpacity' as const,
                label: 'شفافية خلفيات البطاقات',
                min: 65,
                max: 100,
                value: draftCustom.cardOpacity,
              },
              {
                key: 'contrast' as const,
                label: 'قوة التباين بين النص والخلفية',
                min: 85,
                max: 130,
                value: draftCustom.contrast,
              },
            ].map((sl) => (
              <div
                key={sl.key}
                className="rounded-xl border p-3 space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span style={{ color: 'var(--text-primary)' }}>{sl.label}</span>
                  <span className="tabular-nums font-mono" style={{ color: 'var(--primary-color)' }}>
                    {sl.value}%
                  </span>
                </div>
                <input
                  type="range"
                  min={sl.min}
                  max={sl.max}
                  step={1}
                  value={sl.value}
                  onChange={(e) => handleSliderChange(sl.key, Number(e.target.value))}
                  className="w-full accent-[var(--primary-color)] cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Named Custom Designs Save & Reuse */}
          <div
            className="rounded-xl border p-3 space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
              <Bookmark className="w-3.5 h-3.5" style={{ color: 'var(--primary-color)' }} />
              <span>التصاميم المخصصة المحفوظة ({savedPresets.length})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="سمِّ تصميمك (مثلاً: زمردي ليلي، مخطوطة دافئة...)"
                maxLength={40}
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={handleSaveNamedPreset}
                disabled={!presetNameInput.trim()}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white disabled:opacity-45 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'var(--primary-color)' }}
              >
                حفظ التصميم باسم
              </button>
            </div>

            {savedPresets.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {savedPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: sanitizeHexColor(preset.config.colors.primaryColor) }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: sanitizeHexColor(preset.config.colors.bgPrimary) }}
                      />
                    </span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {preset.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleApplySavedPreset(preset)}
                      className="text-[11px] font-extrabold underline cursor-pointer"
                      style={{ color: 'var(--primary-color)' }}
                    >
                      تطبيق
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedPreset(preset.id)}
                      aria-label={`حذف ${preset.name}`}
                      className="p-0.5 rounded hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Primary Save / Cancel Action Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCancelCustomChanges}
              className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              إلغاء التعديلات
            </button>
            <button
              type="button"
              onClick={handleSaveCustomTheme}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'var(--primary-color)' }}
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>حفظ وتطبيق التعديلات</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface AppThemeModalProps extends AppThemeSelectorProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppThemeModal: React.FC<AppThemeModalProps> = ({
  isOpen,
  onClose,
  mode,
  onToggleMode,
  appliedTheme,
  previewTheme,
  onPreviewTheme,
  onApplyTheme,
  userId = null,
}) => {
  if (!isOpen) return null;

  const handleClose = () => {
    if (previewTheme !== null) {
      onPreviewTheme(null);
      applyAppThemeToDocument(mode, appliedTheme, undefined, userId);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      dir="rtl"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border p-4 sm:p-6 shadow-2xl custom-scrollbar"
        style={{
          backgroundColor: 'var(--menu-bg, var(--bg-surface))',
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between pb-3 mb-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5" style={{ color: 'var(--primary-color)' }} />
            <h2
              className="text-base font-extrabold"
              style={{ color: 'var(--heading-color, var(--text-primary))' }}
            >
              السمات والألوان والتخصيص اليدوي
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
            aria-label="إغلاق نافذة السمات والألوان"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <AppThemeSelector
          mode={mode}
          onToggleMode={onToggleMode}
          appliedTheme={appliedTheme}
          previewTheme={previewTheme}
          onPreviewTheme={onPreviewTheme}
          onApplyTheme={(id) => {
            onApplyTheme(id);
            if (id !== 'custom') {
              onClose();
            }
          }}
          userId={userId}
          compact
        />
      </div>
    </div>
  );
};
