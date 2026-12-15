import { Theme } from '../types';

export type AppColorThemeId = 'gold' | 'rose' | 'blue' | 'green' | 'purple' | 'custom';

export interface AppThemeModeTokens {
  bgPrimary: string;
  bgSurface: string;
  bgCard: string;
  bgSubcard: string;
  navBg: string;
  menuBg?: string;
  headingColor?: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
  primaryColor: string;
  primaryHover: string;
  primarySoft: string;
  accentColor: string;
  iconColor: string;
  inputBg: string;
  /** Override Tailwind v4 --color-amber-* tokens so accents across all views harmonize seamlessly */
  accentScale: Record<
    '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950',
    string
  >;
}

export interface AppColorThemeDefinition {
  id: AppColorThemeId;
  name: string;
  shortName: string;
  description: string;
  swatches: [string, string, string];
  light: AppThemeModeTokens;
  dark: AppThemeModeTokens;
}

/** 12 Independent App-Wide Color Controls + 4 Color Tuning Sliders for the 6th Theme («تخصيص يدوي») */
export interface CustomAppThemeColors {
  bgPrimary: string;       // 1. لون الخلفية الرئيسية
  bgSurface: string;       // 2. لون خلفيات الأقسام
  bgCard: string;          // 3. لون البطاقات
  primaryColor: string;    // 4. لون أزرار التطبيق
  iconColor: string;       // 5. لون الأيقونات
  headingColor: string;    // 6. لون العناوين
  textPrimary: string;     // 7. لون النصوص الرئيسية
  textSecondary: string;   // 8. لون النصوص الثانوية
  borderColor: string;     // 9. لون الحدود والفواصل
  accentColor: string;     // 10. لون التحديد والعناصر النشطة
  navBg: string;           // 11. لون شريط التنقل السفلي
  menuBg: string;          // 12. لون القوائم والنوافذ المنبثقة
}

export interface CustomAppThemeConfig {
  colors: CustomAppThemeColors;
  /** Saturation multiplier percent: 50 .. 160 (default 105) */
  saturation: number;
  /** Brightness multiplier percent: 75 .. 125 (default 100) */
  brightness: number;
  /** Card background opacity percent: 65 .. 100 (default 100) */
  cardOpacity: number;
  /** Text/Background contrast boost percent: 85 .. 130 (default 100) */
  contrast: number;
}

export interface SavedCustomAppThemePreset {
  id: string;
  name: string;
  createdAt: string;
  config: CustomAppThemeConfig;
}

/** 18 Rich Saturated Color Swatches requested for Manual Theme Customization */
export const RICH_CUSTOM_COLOR_SWATCHES: Array<{ nameAr: string; hex: string }> = [
  { nameAr: 'الأحمر القاني', hex: '#B91C1C' },
  { nameAr: 'الأحمر الناري', hex: '#E11D48' },
  { nameAr: 'العنابي', hex: '#7F1D3A' },
  { nameAr: 'البرتقالي', hex: '#EA580C' },
  { nameAr: 'الذهبي', hex: '#C59B27' },
  { nameAr: 'الأصفر', hex: '#EAB308' },
  { nameAr: 'الأخضر الزمردي', hex: '#059669' },
  { nameAr: 'الأخضر الفيروزي', hex: '#0D9488' },
  { nameAr: 'التركوازي', hex: '#0891B2' },
  { nameAr: 'الأزرق الملكي', hex: '#1D4ED8' },
  { nameAr: 'الأزرق السماوي', hex: '#0284C7' },
  { nameAr: 'النيلي', hex: '#3730A3' },
  { nameAr: 'البنفسجي', hex: '#6D28D9' },
  { nameAr: 'الأرجواني', hex: '#9333EA' },
  { nameAr: 'الوردي', hex: '#DB2777' },
  { nameAr: 'الأبيض العاجي', hex: '#FAF6EC' },
  { nameAr: 'الرمادي الفحمي', hex: '#272A2E' },
  { nameAr: 'الأسود العميق', hex: '#0B0D0F' },
];

export const DEFAULT_CUSTOM_APP_THEME_LIGHT: CustomAppThemeConfig = {
  colors: {
    bgPrimary: '#F6F2E9',
    bgSurface: '#FAF7F0',
    bgCard: '#FFFDF8',
    primaryColor: '#059669',
    iconColor: '#0D9488',
    headingColor: '#0F2E26',
    textPrimary: '#1C1B18',
    textSecondary: '#545149',
    borderColor: '#D8D1C0',
    accentColor: '#C59B27',
    navBg: '#FAF7F0',
    menuBg: '#FFFDF8',
  },
  saturation: 108,
  brightness: 100,
  cardOpacity: 100,
  contrast: 100,
};

export const DEFAULT_CUSTOM_APP_THEME_DARK: CustomAppThemeConfig = {
  colors: {
    bgPrimary: '#0B0D0F',
    bgSurface: '#13171B',
    bgCard: '#191F25',
    primaryColor: '#059669',
    iconColor: '#2DD4BF',
    headingColor: '#F3EFE6',
    textPrimary: '#F3F1EC',
    textSecondary: '#A8B0BA',
    borderColor: '#2D3741',
    accentColor: '#EAB308',
    navBg: '#11161B',
    menuBg: '#171D23',
  },
  saturation: 112,
  brightness: 100,
  cardOpacity: 96,
  contrast: 105,
};

export function getDefaultCustomAppTheme(mode: Theme): CustomAppThemeConfig {
  const src = mode === 'dark' ? DEFAULT_CUSTOM_APP_THEME_DARK : DEFAULT_CUSTOM_APP_THEME_LIGHT;
  return {
    colors: { ...src.colors },
    saturation: src.saturation,
    brightness: src.brightness,
    cardOpacity: src.cardOpacity,
    contrast: src.contrast,
  };
}

// ============================================================================
// Pure Hex <-> HSL Color Engine (Zero external dependencies, accurate tuning)
// ============================================================================
export function sanitizeHexColor(value: string, fallback = '#059669'): string {
  const cleaned = (value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const safe = sanitizeHexColor(hex);
  const n = parseInt(safe.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return [gray, gray, gray];
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(hn + 1 / 3) * 255),
    Math.round(hue2rgb(hn) * 255),
    Math.round(hue2rgb(hn - 1 / 3) * 255),
  ];
}

export function adjustHexColor(
  hex: string,
  opts: { saturationPct?: number; brightnessPct?: number; contrastPct?: number; isText?: boolean }
): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const satFactor = (opts.saturationPct ?? 100) / 100;
  const brightFactor = (opts.brightnessPct ?? 100) / 100;
  const contrastFactor = (opts.contrastPct ?? 100) / 100;

  let nextS = Math.max(0, Math.min(100, s * satFactor));
  let nextL = Math.max(2, Math.min(98, l * brightFactor));

  if (contrastFactor !== 1) {
    const delta = nextL - 50;
    const strength = opts.isText ? contrastFactor * 1.15 : contrastFactor;
    nextL = Math.max(2, Math.min(98, 50 + delta * strength));
  }

  const [nr, ng, nb] = hslToRgb(h, nextS, nextL);
  return rgbToHex(nr, ng, nb);
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export function buildAccentScaleFromHex(
  baseHex: string,
  saturationPct = 100
): AppThemeModeTokens['accentScale'] {
  const [r, g, b] = hexToRgb(baseHex);
  const [h, s] = rgbToHsl(r, g, b);
  const tunedS = Math.max(12, Math.min(96, s * (saturationPct / 100)));
  const mk = (l: number, sMult = 1) => {
    const [rr, gg, bb] = hslToRgb(h, Math.min(96, tunedS * sMult), l);
    return rgbToHex(rr, gg, bb);
  };
  return {
    '50': mk(96, 0.72),
    '100': mk(91, 0.78),
    '200': mk(82, 0.85),
    '300': mk(71, 0.92),
    '400': mk(60, 0.98),
    '500': mk(49, 1.0),
    '600': mk(41, 1.0),
    '700': mk(33, 0.98),
    '800': mk(26, 0.95),
    '900': mk(20, 0.9),
    '950': mk(12, 0.85),
  };
}

const GOLD_SCALE: AppThemeModeTokens['accentScale'] = {
  '50': '#fbf9f3',
  '100': '#f4efe2',
  '200': '#e8dfc6',
  '300': '#d9c8a1',
  '400': '#c7ae79',
  '500': '#b59657',
  '600': '#9a7c42',
  '700': '#7d6233',
  '800': '#654f2a',
  '900': '#524024',
  '950': '#302413',
};

const ROSE_SCALE: AppThemeModeTokens['accentScale'] = {
  '50': '#fcf5f7',
  '100': '#f8e8ed',
  '200': '#f0d2dc',
  '300': '#e4b2c3',
  '400': '#d48ca5',
  '500': '#c26b89',
  '600': '#a85170',
  '700': '#8c3f5b',
  '800': '#73344c',
  '900': '#5e2c40',
  '950': '#381724',
};

const BLUE_SCALE: AppThemeModeTokens['accentScale'] = {
  '50': '#f2f7fc',
  '100': '#e2eef9',
  '200': '#c5dcf2',
  '300': '#9ac2e8',
  '400': '#67a1db',
  '500': '#3f80c8',
  '600': '#2b63a8',
  '700': '#224f88',
  '800': '#1e4271',
  '900': '#1b375d',
  '950': '#11223b',
};

const GREEN_SCALE: AppThemeModeTokens['accentScale'] = {
  '50': '#f1f8f4',
  '100': '#dfefe6',
  '200': '#c0dfce',
  '300': '#93c8ac',
  '400': '#5fae86',
  '500': '#348f63',
  '600': '#22724d',
  '700': '#1c5b3f',
  '800': '#184933',
  '900': '#143c2b',
  '950': '#0b2218',
};

const PURPLE_SCALE: AppThemeModeTokens['accentScale'] = {
  '50': '#f8f5fc',
  '100': '#efe8f8',
  '200': '#dfd2f1',
  '300': '#c6b0e5',
  '400': '#a889d6',
  '500': '#8b66c4',
  '600': '#724ca9',
  '700': '#5e3d8e',
  '800': '#4e3375',
  '900': '#412c60',
  '950': '#26173b',
};

/**
 * 5 Built-In Unified App Themes («السمات والألوان») — Preserved 100% Untouched:
 * 1. الوردية  2. الزرقاء  3. الخضراء  4. البنفسجية  5. الذهبية
 * Plus the 6th theme: «تخصيص يدوي» (id: 'custom').
 */
export const APP_COLOR_THEMES: AppColorThemeDefinition[] = [
  {
    id: 'rose',
    name: 'السمة الوردية',
    shortName: 'وردي',
    description: 'وردي هادئ مع درجات ناعمة وخلفية كريمية مريحة للعين',
    swatches: ['#c26b89', '#e4b2c3', '#f7eef0'],
    light: {
      bgPrimary: '#f7f0f1',
      bgSurface: '#faf4f5',
      bgCard: '#fdf8f9',
      bgSubcard: '#f0e4e7',
      navBg: 'rgba(250, 244, 245, 0.94)',
      textPrimary: '#26191e',
      textSecondary: '#664e57',
      borderColor: '#e2ccd3',
      primaryColor: '#a85170',
      primaryHover: '#8c3f5b',
      primarySoft: 'rgba(168, 81, 112, 0.12)',
      accentColor: '#c26b89',
      iconColor: '#9c4866',
      inputBg: '#f9f2f4',
      accentScale: ROSE_SCALE,
    },
    dark: {
      bgPrimary: '#130e11',
      bgSurface: '#1a1317',
      bgCard: '#21181d',
      bgSubcard: '#2a1f25',
      navBg: 'rgba(24, 17, 21, 0.94)',
      textPrimary: '#f7eef1',
      textSecondary: '#c4aeb7',
      borderColor: 'rgba(228, 178, 195, 0.16)',
      primaryColor: '#df99b1',
      primaryHover: '#eab1c4',
      primarySoft: 'rgba(212, 140, 165, 0.16)',
      accentColor: '#d48ca5',
      iconColor: '#e4b2c3',
      inputBg: '#1c1519',
      accentScale: ROSE_SCALE,
    },
  },
  {
    id: 'blue',
    name: 'السمة الزرقاء',
    shortName: 'أزرق',
    description: 'أزرق سماوي وأزرق ملكي متوازن مع تباين مريح وواضح',
    swatches: ['#2b63a8', '#67a1db', '#eff3f8'],
    light: {
      bgPrimary: '#f2f3f5',
      bgSurface: '#f6f7f9',
      bgCard: '#fafbfd',
      bgSubcard: '#e6ecf3',
      navBg: 'rgba(246, 247, 249, 0.94)',
      textPrimary: '#172230',
      textSecondary: '#4c5d72',
      borderColor: '#cdd9e7',
      primaryColor: '#2b63a8',
      primaryHover: '#224f88',
      primarySoft: 'rgba(43, 99, 168, 0.12)',
      accentColor: '#3f80c8',
      iconColor: '#2b63a8',
      inputBg: '#f3f6fa',
      accentScale: BLUE_SCALE,
    },
    dark: {
      bgPrimary: '#0d1117',
      bgSurface: '#131922',
      bgCard: '#18202c',
      bgSubcard: '#202a39',
      navBg: 'rgba(18, 24, 33, 0.94)',
      textPrimary: '#edf2f8',
      textSecondary: '#a9b9cc',
      borderColor: 'rgba(154, 194, 232, 0.16)',
      primaryColor: '#7eb2e6',
      primaryHover: '#9ac2e8',
      primarySoft: 'rgba(103, 161, 219, 0.16)',
      accentColor: '#67a1db',
      iconColor: '#9ac2e8',
      inputBg: '#151c26',
      accentScale: BLUE_SCALE,
    },
  },
  {
    id: 'green',
    name: 'السمة الخضراء',
    shortName: 'أخضر',
    description: 'أخضر زمردي وأخضر إسلامي أصيل يمنح سكينة ووقاراً',
    swatches: ['#22724d', '#5fae86', '#f0f5f0'],
    light: {
      bgPrimary: '#f2f4ee',
      bgSurface: '#f7f8f3',
      bgCard: '#fbfcf8',
      bgSubcard: '#e6ede6',
      navBg: 'rgba(247, 248, 243, 0.94)',
      textPrimary: '#18241d',
      textSecondary: '#4d6055',
      borderColor: '#ccdccf',
      primaryColor: '#22724d',
      primaryHover: '#1c5b3f',
      primarySoft: 'rgba(34, 114, 77, 0.12)',
      accentColor: '#348f63',
      iconColor: '#22724d',
      inputBg: '#f4f7f2',
      accentScale: GREEN_SCALE,
    },
    dark: {
      bgPrimary: '#0d1410',
      bgSurface: '#131c17',
      bgCard: '#18241d',
      bgSubcard: '#202f26',
      navBg: 'rgba(18, 27, 22, 0.94)',
      textPrimary: '#eef5f0',
      textSecondary: '#abc0b3',
      borderColor: 'rgba(147, 200, 172, 0.16)',
      primaryColor: '#74be99',
      primaryHover: '#93c8ac',
      primarySoft: 'rgba(95, 174, 134, 0.16)',
      accentColor: '#5fae86',
      iconColor: '#93c8ac',
      inputBg: '#151f1a',
      accentScale: GREEN_SCALE,
    },
  },
  {
    id: 'purple',
    name: 'السمة البنفسجية',
    shortName: 'بنفسجي',
    description: 'بنفسجي أنيق مع درجات لافندر ناعمة ومتناسقة',
    swatches: ['#724ca9', '#a889d6', '#f5f1f8'],
    light: {
      bgPrimary: '#f5f1f7',
      bgSurface: '#f9f6fb',
      bgCard: '#fcfafe',
      bgSubcard: '#ebe4f2',
      navBg: 'rgba(249, 246, 251, 0.94)',
      textPrimary: '#20192b',
      textSecondary: '#5b4e6e',
      borderColor: '#d9cde6',
      primaryColor: '#724ca9',
      primaryHover: '#5e3d8e',
      primarySoft: 'rgba(114, 76, 169, 0.12)',
      accentColor: '#8b66c4',
      iconColor: '#724ca9',
      inputBg: '#f6f2fa',
      accentScale: PURPLE_SCALE,
    },
    dark: {
      bgPrimary: '#110e17',
      bgSurface: '#181320',
      bgCard: '#1f1929',
      bgSubcard: '#292136',
      navBg: 'rgba(22, 18, 30, 0.94)',
      textPrimary: '#f3eef9',
      textSecondary: '#baaecd',
      borderColor: 'rgba(198, 176, 229, 0.16)',
      primaryColor: '#b79be0',
      primaryHover: '#c6b0e5',
      primarySoft: 'rgba(168, 137, 214, 0.16)',
      accentColor: '#a889d6',
      iconColor: '#c6b0e5',
      inputBg: '#1a1523',
      accentScale: PURPLE_SCALE,
    },
  },
  {
    id: 'gold',
    name: 'السمة الذهبية',
    shortName: 'ذهبي',
    description: 'ذهبي هادئ مع درجات بيج وكريمي دافئة وأصيلة',
    swatches: ['#9a7c42', '#c7ae79', '#f6f1e6'],
    light: {
      bgPrimary: '#f6f1e6',
      bgSurface: '#faf6ec',
      bgCard: '#fdfbf4',
      bgSubcard: '#efe8d8',
      navBg: 'rgba(250, 246, 236, 0.94)',
      textPrimary: '#211e18',
      textSecondary: '#5e5648',
      borderColor: '#dfd5c0',
      primaryColor: '#9a7c42',
      primaryHover: '#7d6233',
      primarySoft: 'rgba(154, 124, 66, 0.13)',
      accentColor: '#b59657',
      iconColor: '#8a6d37',
      inputBg: '#f8f3e8',
      accentScale: GOLD_SCALE,
    },
    dark: {
      bgPrimary: '#12110f',
      bgSurface: '#181714',
      bgCard: '#1f1d19',
      bgSubcard: '#27241f',
      navBg: 'rgba(22, 20, 18, 0.94)',
      textPrimary: '#f2efe9',
      textSecondary: '#afa99e',
      borderColor: 'rgba(217, 200, 161, 0.15)',
      primaryColor: '#c9b07a',
      primaryHover: '#d9c8a1',
      primarySoft: 'rgba(199, 174, 121, 0.15)',
      accentColor: '#b59657',
      iconColor: '#d9c8a1',
      inputBg: '#1b1916',
      accentScale: GOLD_SCALE,
    },
  },
];

const GLOBAL_THEME_MODE_KEY = 'nur_theme';
const GLOBAL_COLOR_THEME_KEY = 'nur_app_color_theme_v1';
const CUSTOM_APP_THEME_CONFIG_KEY = 'nur_custom_app_theme_v1';
const CUSTOM_APP_THEME_PRESETS_KEY = 'nur_custom_app_theme_presets_v1';

const userScopedKey = (baseKey: string, userId?: string | null) =>
  userId ? `${baseKey}__user_${userId}` : baseKey;

export function isValidAppColorTheme(value: unknown): value is AppColorThemeId {
  return (
    value === 'gold' ||
    value === 'rose' ||
    value === 'blue' ||
    value === 'green' ||
    value === 'purple' ||
    value === 'custom'
  );
}

export function buildTokensFromCustomConfig(
  cfg: CustomAppThemeConfig,
  mode: Theme
): AppThemeModeTokens {
  const c = cfg.colors;
  const tune = (hex: string, isText = false) =>
    adjustHexColor(hex, {
      saturationPct: cfg.saturation,
      brightnessPct: cfg.brightness,
      contrastPct: cfg.contrast,
      isText,
    });

  const bgPrimary = tune(c.bgPrimary);
  const bgSurface = tune(c.bgSurface);
  const rawCard = tune(c.bgCard);
  const bgCard =
    cfg.cardOpacity < 100 ? hexToRgba(rawCard, cfg.cardOpacity / 100) : rawCard;
  const bgSubcard = adjustHexColor(bgSurface, {
    brightnessPct: mode === 'dark' ? 114 : 94,
  });
  const navBg = hexToRgba(tune(c.navBg), 0.95);
  const menuBg = tune(c.menuBg);
  const primaryColor = tune(c.primaryColor);
  const primaryHover = adjustHexColor(primaryColor, {
    brightnessPct: mode === 'dark' ? 112 : 88,
  });
  const accentColor = tune(c.accentColor);
  const iconColor = tune(c.iconColor);
  const headingColor = tune(c.headingColor, true);
  const textPrimary = tune(c.textPrimary, true);
  const textSecondary = tune(c.textSecondary, true);
  const borderColor = tune(c.borderColor);

  return {
    bgPrimary,
    bgSurface,
    bgCard,
    bgSubcard,
    navBg,
    menuBg,
    headingColor,
    textPrimary,
    textSecondary,
    borderColor,
    primaryColor,
    primaryHover,
    primarySoft: hexToRgba(primaryColor, mode === 'dark' ? 0.18 : 0.13),
    accentColor,
    iconColor,
    inputBg: bgSubcard,
    accentScale: buildAccentScaleFromHex(primaryColor, cfg.saturation),
  };
}

export function loadSavedCustomAppTheme(
  mode: Theme,
  userId?: string | null
): CustomAppThemeConfig {
  const modeSuffix = mode === 'dark' ? '_dark' : '_light';
  const baseKey = `${CUSTOM_APP_THEME_CONFIG_KEY}${modeSuffix}`;
  try {
    const raw =
      (userId ? localStorage.getItem(userScopedKey(baseKey, userId)) : null) ||
      localStorage.getItem(baseKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      const def = getDefaultCustomAppTheme(mode);
      if (parsed && parsed.colors) {
        return {
          colors: { ...def.colors, ...parsed.colors },
          saturation: Number(parsed.saturation) || def.saturation,
          brightness: Number(parsed.brightness) || def.brightness,
          cardOpacity: Number(parsed.cardOpacity) || def.cardOpacity,
          contrast: Number(parsed.contrast) || def.contrast,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultCustomAppTheme(mode);
}

export function saveCustomAppTheme(
  mode: Theme,
  config: CustomAppThemeConfig,
  userId?: string | null
): void {
  const modeSuffix = mode === 'dark' ? '_dark' : '_light';
  const baseKey = `${CUSTOM_APP_THEME_CONFIG_KEY}${modeSuffix}`;
  try {
    const json = JSON.stringify(config);
    localStorage.setItem(baseKey, json);
    if (userId) {
      localStorage.setItem(userScopedKey(baseKey, userId), json);
    }
  } catch {
    // ignore
  }
}

export function loadSavedCustomAppPresets(userId?: string | null): SavedCustomAppThemePreset[] {
  try {
    const raw =
      (userId ? localStorage.getItem(userScopedKey(CUSTOM_APP_THEME_PRESETS_KEY, userId)) : null) ||
      localStorage.getItem(CUSTOM_APP_THEME_PRESETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveCustomAppPresets(
  presets: SavedCustomAppThemePreset[],
  userId?: string | null
): void {
  try {
    const json = JSON.stringify(presets);
    localStorage.setItem(CUSTOM_APP_THEME_PRESETS_KEY, json);
    if (userId) {
      localStorage.setItem(userScopedKey(CUSTOM_APP_THEME_PRESETS_KEY, userId), json);
    }
  } catch {
    // ignore
  }
}

export function getAppColorTheme(
  id: AppColorThemeId,
  customOverride?: CustomAppThemeConfig | null
): AppColorThemeDefinition {
  if (id === 'custom') {
    const lightCfg = customOverride || loadSavedCustomAppTheme('light');
    const darkCfg = customOverride || loadSavedCustomAppTheme('dark');
    return {
      id: 'custom',
      name: 'تخصيص يدوي',
      shortName: 'تخصيص يدوي',
      description: 'تحكم كامل بجميع ألوان الواجهة مع تشبيع وسطوع وشفافية وتباين مخصص',
      swatches: [
        sanitizeHexColor(lightCfg.colors.primaryColor),
        sanitizeHexColor(lightCfg.colors.accentColor),
        sanitizeHexColor(lightCfg.colors.bgPrimary),
      ],
      light: buildTokensFromCustomConfig(lightCfg, 'light'),
      dark: buildTokensFromCustomConfig(darkCfg, 'dark'),
    };
  }
  return APP_COLOR_THEMES.find((t) => t.id === id) || APP_COLOR_THEMES[4];
}

export function loadSavedThemeMode(userId?: string | null): Theme {
  try {
    if (userId) {
      const userVal = localStorage.getItem(userScopedKey(GLOBAL_THEME_MODE_KEY, userId));
      if (userVal === 'light' || userVal === 'dark') return userVal;
    }
    const globalVal = localStorage.getItem(GLOBAL_THEME_MODE_KEY);
    if (globalVal === 'dark' || globalVal === 'light') return globalVal;
    // Default to light/day mode when no preference is saved
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: Theme, userId?: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(userScopedKey(GLOBAL_THEME_MODE_KEY, userId), mode);
    } else {
      localStorage.setItem(GLOBAL_THEME_MODE_KEY, mode);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSavedAppColorTheme(userId?: string | null): AppColorThemeId {
  try {
    if (userId) {
      const userVal = localStorage.getItem(userScopedKey(GLOBAL_COLOR_THEME_KEY, userId));
      if (isValidAppColorTheme(userVal)) return userVal;
    }
    const globalVal = localStorage.getItem(GLOBAL_COLOR_THEME_KEY);
    if (isValidAppColorTheme(globalVal)) return globalVal;
  } catch {
    // ignore
  }
  return 'gold';
}

export function saveAppColorTheme(id: AppColorThemeId, userId?: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(userScopedKey(GLOBAL_COLOR_THEME_KEY, userId), id);
    } else {
      localStorage.setItem(GLOBAL_COLOR_THEME_KEY, id);
    }
  } catch {
    // ignore
  }
}

/**
 * Applies BOTH the Day/Night mode class (`light` / `dark`) and the selected
 * color theme variables (`data-app-theme` + CSS custom properties) cleanly to <html>.
 * Supports all 5 built-in themes AND the 6th Manual Custom Theme («تخصيص يدوي»).
 */
export function applyAppThemeToDocument(
  mode: Theme,
  colorThemeId: AppColorThemeId,
  customConfigOverride?: CustomAppThemeConfig | null,
  userId?: string | null
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  let tokens: AppThemeModeTokens;
  if (colorThemeId === 'custom') {
    const cfg = customConfigOverride || loadSavedCustomAppTheme(mode, userId);
    tokens = buildTokensFromCustomConfig(cfg, mode);
  } else {
    const def = getAppColorTheme(colorThemeId);
    tokens = mode === 'dark' ? def.dark : def.light;
  }

  if (mode === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }

  root.setAttribute('data-app-theme', colorThemeId);

  root.style.setProperty('--bg-primary', tokens.bgPrimary);
  root.style.setProperty('--bg-surface', tokens.bgSurface);
  root.style.setProperty('--bg-card', tokens.bgCard);
  root.style.setProperty('--bg-subcard', tokens.bgSubcard);
  root.style.setProperty('--nav-bg', tokens.navBg);
  root.style.setProperty('--menu-bg', tokens.menuBg || tokens.bgCard);
  root.style.setProperty('--heading-color', tokens.headingColor || tokens.textPrimary);
  root.style.setProperty('--text-primary', tokens.textPrimary);
  root.style.setProperty('--text-secondary', tokens.textSecondary);
  root.style.setProperty('--border-color', tokens.borderColor);
  root.style.setProperty('--primary-color', tokens.primaryColor);
  root.style.setProperty('--primary-hover', tokens.primaryHover);
  root.style.setProperty('--primary-soft', tokens.primarySoft);
  root.style.setProperty('--accent-color', tokens.accentColor);
  root.style.setProperty('--icon-color', tokens.iconColor);
  root.style.setProperty('--input-bg', tokens.inputBg);

  // Sync Tailwind v4 amber-* utility shades to active color theme so buttons, icons, headings, and borders across every page harmonize cleanly
  (Object.keys(tokens.accentScale) as Array<keyof AppThemeModeTokens['accentScale']>).forEach(
    (shade) => {
      root.style.setProperty(`--color-amber-${shade}`, tokens.accentScale[shade]);
    }
  );

  if (document.body) {
    document.body.style.backgroundColor = tokens.bgPrimary;
    document.body.style.color = tokens.textPrimary;
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', tokens.bgPrimary);
  }
}
