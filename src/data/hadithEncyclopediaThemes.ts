import type React from 'react';
import { HadithRecord } from './hadithEncyclopediaTypes';
import { hexToRgba, sanitizeHexColor } from './appThemes';

export type HadithEncyclopediaBuiltInThemeId =
  | 'emerald'
  | 'navy'
  | 'heritage'
  | 'royal-purple'
  | 'charcoal';

export type HadithEncyclopediaThemeId = HadithEncyclopediaBuiltInThemeId | 'custom';

export interface HadithEncyclopediaThemeSpec {
  id: HadithEncyclopediaBuiltInThemeId;
  nameAr: string;
  subtitleAr: string;
  primary: string;
  primaryDark: string;
  primaryHover: string;
  accentLight: string;
  accentDark: string;
  gold: string;
  goldSoft: string;
  pageBgLight: string;
  pageBgDark: string;
  surfaceLight: string;
  surfaceDark: string;
  surfaceAltLight: string;
  surfaceAltDark: string;
  borderLight: string;
  borderDark: string;
  /** 4 harmonious KPI card gradients/colors tailored to this theme */
  kpiCards: [string, string, string, string];
  swatchColors: [string, string, string];
}

/** 16 Independent Color Controls for Hadith Encyclopedia & Isnad Tree Manual Theme («التخصيص اليدوي») */
export interface HadithEncyclopediaCustomColors {
  pageBg: string;              // 1. لون الخلفية العامة
  cardBg: string;              // 2. لون خلفية البطاقات
  sahabiCardBg: string;        // 3. لون بطاقة الصحابي
  tabiiCardBg: string;         // 4. لون بطاقة التابعي
  atbaCardBg: string;          // 5. لون بطاقة تابع التابعي
  otherNarratorCardBg: string; // 6. لون بطاقة بقية الرواة
  collectorCardBg: string;     // 7. لون بطاقة المصنف
  cardBorder: string;          // 8. لون حدود البطاقات
  edgeLineColor: string;       // 9. لون خطوط اتصال الأسانيد
  arrowColor: string;          // 10. لون الأسهم
  narratorNameColor: string;   // 11. لون أسماء الرواة
  hadithTextColor: string;     // 12. لون نصوص الأحاديث
  headingColor: string;        // 13. لون العناوين الرئيسية
  subHeadingColor: string;     // 14. لون العناوين الفرعية
  statsNumberColor: string;    // 15. لون الأرقام والإحصائيات
  buttonIconColor: string;     // 16. لون الأزرار والأيقونات
}

export interface HadithEncyclopediaCustomConfig {
  colors: HadithEncyclopediaCustomColors;
  /** Font scale multiplier: 0.85 .. 1.35 (default 1.0) */
  fontScale: number;
  /** Card opacity percentage: 65 .. 100 (default 100) */
  cardOpacity: number;
}

export interface SavedHadithCustomThemePreset {
  id: string;
  name: string;
  createdAt: string;
  config: HadithEncyclopediaCustomConfig;
}

export const HADITH_THEME_STORAGE_KEY = 'hadith_encyclopedia_theme_v1';
export const HADITH_CUSTOM_THEME_KEY = 'hadith_encyclopedia_custom_config_v1';
export const HADITH_CUSTOM_PRESETS_KEY = 'hadith_encyclopedia_custom_presets_v1';

export const HADITH_ENCYCLOPEDIA_THEMES: Record<
  HadithEncyclopediaBuiltInThemeId,
  HadithEncyclopediaThemeSpec
> = {
  emerald: {
    id: 'emerald',
    nameAr: 'السمة الزمردية',
    subtitleAr: 'الأخضر الإسلامي الداكن مع الذهبي الهادئ',
    primary: '#08584A',
    primaryDark: '#063B32',
    primaryHover: '#0A6A59',
    accentLight: '#08584A',
    accentDark: '#7AD4BE',
    gold: '#855A24',
    goldSoft: '#E9D2A2',
    pageBgLight: '#FAF8F3',
    pageBgDark: '#0E1211',
    surfaceLight: '#FFFDF9',
    surfaceDark: '#151817',
    surfaceAltLight: '#F4F1E8',
    surfaceAltDark: '#121514',
    borderLight: '#E4DEC9',
    borderDark: 'rgba(16, 185, 129, 0.22)',
    kpiCards: ['#08584A', '#1D3962', '#855A24', '#593259'],
    swatchColors: ['#08584A', '#063B32', '#E9D2A2']
  },
  navy: {
    id: 'navy',
    nameAr: 'السمة الكحلية',
    subtitleAr: 'الأزرق الداكن الملكي مع لمسات ذهبية',
    primary: '#16355F',
    primaryDark: '#0D2240',
    primaryHover: '#1D4478',
    accentLight: '#16355F',
    accentDark: '#9BC1F2',
    gold: '#9B6F2B',
    goldSoft: '#F1DAB0',
    pageBgLight: '#F4F7FB',
    pageBgDark: '#0C1119',
    surfaceLight: '#FFFFFF',
    surfaceDark: '#131A26',
    surfaceAltLight: '#EAF0F7',
    surfaceAltDark: '#0F1520',
    borderLight: '#D5DFEC',
    borderDark: 'rgba(96, 165, 250, 0.22)',
    kpiCards: ['#16355F', '#0F5257', '#8E6427', '#423363'],
    swatchColors: ['#16355F', '#0D2240', '#F1DAB0']
  },
  heritage: {
    id: 'heritage',
    nameAr: 'السمة التراثية',
    subtitleAr: 'البني الدافئ والعاجي وألوان المخطوطات',
    primary: '#6B4423',
    primaryDark: '#472B14',
    primaryHover: '#7D512B',
    accentLight: '#6B4423',
    accentDark: '#E6C396',
    gold: '#9C6B2F',
    goldSoft: '#F3DFBE',
    pageBgLight: '#FBF5E9',
    pageBgDark: '#14100D',
    surfaceLight: '#FFFDF7',
    surfaceDark: '#1C1612',
    surfaceAltLight: '#F3E9D6',
    surfaceAltDark: '#17120E',
    borderLight: '#E3D3B8',
    borderDark: 'rgba(217, 165, 92, 0.24)',
    kpiCards: ['#6B4423', '#3E5245', '#8C5B24', '#5A3A47'],
    swatchColors: ['#6B4423', '#472B14', '#F3DFBE']
  },
  'royal-purple': {
    id: 'royal-purple',
    nameAr: 'السمة البنفسجية',
    subtitleAr: 'البنفسجي الملكي مع درجات هادئة متزنة',
    primary: '#4B285C',
    primaryDark: '#331940',
    primaryHover: '#5B3370',
    accentLight: '#4B285C',
    accentDark: '#D7B5EB',
    gold: '#8D672D',
    goldSoft: '#EFE0BC',
    pageBgLight: '#FAF7FC',
    pageBgDark: '#120E16',
    surfaceLight: '#FFFFFF',
    surfaceDark: '#1A1421',
    surfaceAltLight: '#F1EAF6',
    surfaceAltDark: '#15101B',
    borderLight: '#DFD2EA',
    borderDark: 'rgba(192, 132, 252, 0.22)',
    kpiCards: ['#4B285C', '#243F63', '#845E2B', '#28594E'],
    swatchColors: ['#4B285C', '#331940', '#EFE0BC']
  },
  charcoal: {
    id: 'charcoal',
    nameAr: 'السمة الفحمية',
    subtitleAr: 'الرمادي الفحمي الداكن مع الذهبي الهادئ',
    primary: '#2E3338',
    primaryDark: '#1C2024',
    primaryHover: '#3C4248',
    accentLight: '#2E3338',
    accentDark: '#E5CA8E',
    gold: '#966F29',
    goldSoft: '#ECD39B',
    pageBgLight: '#F5F5F3',
    pageBgDark: '#101214',
    surfaceLight: '#FFFFFF',
    surfaceDark: '#181B1E',
    surfaceAltLight: '#ECECE8',
    surfaceAltDark: '#141619',
    borderLight: '#DCDCD5',
    borderDark: 'rgba(212, 175, 55, 0.24)',
    kpiCards: ['#2E3338', '#1F3A52', '#7E5E24', '#4B364B'],
    swatchColors: ['#2E3338', '#1C2024', '#ECD39B']
  }
};

export const HADITH_ENCYCLOPEDIA_THEME_LIST: HadithEncyclopediaThemeSpec[] = [
  HADITH_ENCYCLOPEDIA_THEMES.emerald,
  HADITH_ENCYCLOPEDIA_THEMES.navy,
  HADITH_ENCYCLOPEDIA_THEMES.heritage,
  HADITH_ENCYCLOPEDIA_THEMES['royal-purple'],
  HADITH_ENCYCLOPEDIA_THEMES.charcoal
];

export function getDefaultHadithCustomConfig(isDark: boolean): HadithEncyclopediaCustomConfig {
  if (isDark) {
    return {
      colors: {
        pageBg: '#0E1211',
        cardBg: '#161C1A',
        sahabiCardBg: '#12332A',
        tabiiCardBg: '#142B42',
        atbaCardBg: '#271E3D',
        otherNarratorCardBg: '#1F262A',
        collectorCardBg: '#362714',
        cardBorder: '#2C423B',
        edgeLineColor: '#2DD4BF',
        arrowColor: '#EAB308',
        narratorNameColor: '#F4F1EA',
        hadithTextColor: '#EFECE4',
        headingColor: '#F8F5ED',
        subHeadingColor: '#A9B8B2',
        statsNumberColor: '#EAB308',
        buttonIconColor: '#059669'
      },
      fontScale: 1,
      cardOpacity: 98
    };
  }
  return {
    colors: {
      pageBg: '#FAF8F3',
      cardBg: '#FFFDF9',
      sahabiCardBg: '#E6F4EF',
      tabiiCardBg: '#E8F0FA',
      atbaCardBg: '#F1EBFA',
      otherNarratorCardBg: '#F4F1E8',
      collectorCardBg: '#FBF2DE',
      cardBorder: '#D5CBB5',
      edgeLineColor: '#08584A',
      arrowColor: '#B45309',
      narratorNameColor: '#16211E',
      hadithTextColor: '#1F1D18',
      headingColor: '#083A31',
      subHeadingColor: '#5B564A',
      statsNumberColor: '#855A24',
      buttonIconColor: '#08584A'
    },
    fontScale: 1,
    cardOpacity: 100
  };
}

export function buildHadithCustomConfigFromTheme(
  baseThemeId: HadithEncyclopediaBuiltInThemeId,
  isDark: boolean
): HadithEncyclopediaCustomConfig {
  const base = HADITH_ENCYCLOPEDIA_THEMES[baseThemeId] || HADITH_ENCYCLOPEDIA_THEMES.emerald;
  const def = getDefaultHadithCustomConfig(isDark);
  return {
    colors: {
      ...def.colors,
      pageBg: isDark ? base.pageBgDark : base.pageBgLight,
      cardBg: isDark ? base.surfaceDark : base.surfaceLight,
      cardBorder: isDark ? '#334155' : base.borderLight,
      edgeLineColor: isDark ? base.accentDark : base.primary,
      arrowColor: isDark ? base.goldSoft : base.gold,
      headingColor: isDark ? '#F5F3EE' : base.primaryDark,
      statsNumberColor: isDark ? base.goldSoft : base.gold,
      buttonIconColor: base.primary
    },
    fontScale: 1,
    cardOpacity: 100
  };
}

export function loadHadithThemeId(): HadithEncyclopediaThemeId {
  try {
    const saved = localStorage.getItem(HADITH_THEME_STORAGE_KEY);
    if (saved === 'custom' || (saved && saved in HADITH_ENCYCLOPEDIA_THEMES)) {
      return saved as HadithEncyclopediaThemeId;
    }
  } catch {
    // ignore storage errors
  }
  return 'emerald';
}

export function saveHadithThemeId(id: HadithEncyclopediaThemeId): void {
  try {
    localStorage.setItem(HADITH_THEME_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function loadHadithCustomConfig(isDark: boolean): HadithEncyclopediaCustomConfig {
  const key = `${HADITH_CUSTOM_THEME_KEY}_${isDark ? 'dark' : 'light'}`;
  const def = getDefaultHadithCustomConfig(isDark);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.colors) {
        return {
          colors: { ...def.colors, ...parsed.colors },
          fontScale: Math.max(0.85, Math.min(1.35, Number(parsed.fontScale) || 1)),
          cardOpacity: Math.max(65, Math.min(100, Number(parsed.cardOpacity) || 100))
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return def;
}

export function saveHadithCustomConfig(
  isDark: boolean,
  config: HadithEncyclopediaCustomConfig
): void {
  const key = `${HADITH_CUSTOM_THEME_KEY}_${isDark ? 'dark' : 'light'}`;
  try {
    localStorage.setItem(key, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function loadHadithCustomPresets(): SavedHadithCustomThemePreset[] {
  try {
    const raw = localStorage.getItem(HADITH_CUSTOM_PRESETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveHadithCustomPresets(presets: SavedHadithCustomThemePreset[]): void {
  try {
    localStorage.setItem(HADITH_CUSTOM_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore
  }
}

export function getEffectiveHadithThemeSpec(
  themeId: HadithEncyclopediaThemeId,
  isDark: boolean,
  customConfig?: HadithEncyclopediaCustomConfig | null
): HadithEncyclopediaThemeSpec {
  if (themeId !== 'custom') {
    return HADITH_ENCYCLOPEDIA_THEMES[themeId] || HADITH_ENCYCLOPEDIA_THEMES.emerald;
  }
  const cfg = customConfig || loadHadithCustomConfig(isDark);
  const c = cfg.colors;
  return {
    id: 'emerald',
    nameAr: 'التخصيص اليدوي',
    subtitleAr: 'تحكم مستقل بـ ١٦ عنصراً في الموسوعة وشجرة الأسانيد',
    primary: sanitizeHexColor(c.buttonIconColor, '#08584A'),
    primaryDark: sanitizeHexColor(c.headingColor, '#063B32'),
    primaryHover: sanitizeHexColor(c.edgeLineColor, '#0A6A59'),
    accentLight: sanitizeHexColor(c.buttonIconColor, '#08584A'),
    accentDark: sanitizeHexColor(c.edgeLineColor, '#7AD4BE'),
    gold: sanitizeHexColor(c.statsNumberColor, '#855A24'),
    goldSoft: sanitizeHexColor(c.arrowColor, '#E9D2A2'),
    pageBgLight: sanitizeHexColor(c.pageBg, '#FAF8F3'),
    pageBgDark: sanitizeHexColor(c.pageBg, '#0E1211'),
    surfaceLight: sanitizeHexColor(c.cardBg, '#FFFDF9'),
    surfaceDark: sanitizeHexColor(c.cardBg, '#161C1A'),
    surfaceAltLight: sanitizeHexColor(c.otherNarratorCardBg, '#F4F1E8'),
    surfaceAltDark: sanitizeHexColor(c.otherNarratorCardBg, '#1F262A'),
    borderLight: sanitizeHexColor(c.cardBorder, '#D5CBB5'),
    borderDark: sanitizeHexColor(c.cardBorder, '#2C423B'),
    kpiCards: [
      sanitizeHexColor(c.buttonIconColor, '#08584A'),
      sanitizeHexColor(c.edgeLineColor, '#1D3962'),
      sanitizeHexColor(c.statsNumberColor, '#855A24'),
      sanitizeHexColor(c.collectorCardBg, '#593259')
    ],
    swatchColors: [
      sanitizeHexColor(c.buttonIconColor, '#08584A'),
      sanitizeHexColor(c.sahabiCardBg, '#12332A'),
      sanitizeHexColor(c.arrowColor, '#EAB308')
    ]
  };
}

export function getHadithThemeCssVars(
  themeId: HadithEncyclopediaThemeId,
  isDark: boolean,
  customConfig?: HadithEncyclopediaCustomConfig | null
): React.CSSProperties {
  if (themeId === 'custom') {
    const cfg = customConfig || loadHadithCustomConfig(isDark);
    const c = cfg.colors;
    const cardSurface =
      cfg.cardOpacity < 100
        ? hexToRgba(sanitizeHexColor(c.cardBg), cfg.cardOpacity / 100)
        : sanitizeHexColor(c.cardBg);
    return {
      '--he-primary': sanitizeHexColor(c.buttonIconColor),
      '--he-primary-dark': sanitizeHexColor(c.headingColor),
      '--he-primary-hover': sanitizeHexColor(c.edgeLineColor),
      '--he-accent': sanitizeHexColor(c.buttonIconColor),
      '--he-gold': sanitizeHexColor(c.statsNumberColor),
      '--he-gold-soft': sanitizeHexColor(c.arrowColor),
      '--he-page-bg': sanitizeHexColor(c.pageBg),
      '--he-surface': cardSurface,
      '--he-surface-alt': sanitizeHexColor(c.otherNarratorCardBg),
      '--he-border': sanitizeHexColor(c.cardBorder),
      '--he-hadith-text': sanitizeHexColor(c.hadithTextColor),
      '--he-heading': sanitizeHexColor(c.headingColor),
      '--he-subheading': sanitizeHexColor(c.subHeadingColor),
      '--he-stats-number': sanitizeHexColor(c.statsNumberColor),
      '--he-narrator-name': sanitizeHexColor(c.narratorNameColor),
      '--he-font-scale': String(cfg.fontScale || 1)
    } as React.CSSProperties;
  }

  const spec = HADITH_ENCYCLOPEDIA_THEMES[themeId] || HADITH_ENCYCLOPEDIA_THEMES.emerald;
  return {
    '--he-primary': spec.primary,
    '--he-primary-dark': spec.primaryDark,
    '--he-primary-hover': spec.primaryHover,
    '--he-accent': isDark ? spec.accentDark : spec.accentLight,
    '--he-gold': spec.gold,
    '--he-gold-soft': spec.goldSoft,
    '--he-page-bg': isDark ? spec.pageBgDark : spec.pageBgLight,
    '--he-surface': isDark ? spec.surfaceDark : spec.surfaceLight,
    '--he-surface-alt': isDark ? spec.surfaceAltDark : spec.surfaceAltLight,
    '--he-border': isDark ? spec.borderDark : spec.borderLight
  } as React.CSSProperties;
}

export interface NarratorHadithStats {
  /** Distinct curated Hadiths where this narrator appears (NEVER double-counts multiple routes of 1 hadith) */
  distinctHadithCount: number;
  /** Total distinct Isnad routes/chains where this narrator appears across all curated Hadiths */
  totalChainCount: number;
  /** Distinct Hadiths where this narrator is the Companion (primary narrator) */
  asCompanionHadithCount: number;
  /** Actual curated Hadith records linked to this narrator */
  hadiths: HadithRecord[];
}

/**
 * Computes real, strictly deduplicated narrator statistics from the live database of Hadiths.
 */
export function computeNarratorHadithStatsMap(
  allHadiths: HadithRecord[]
): Record<string, NarratorHadithStats> {
  const map: Record<string, NarratorHadithStats> = {};

  const ensure = (nid: string): NarratorHadithStats => {
    if (!map[nid]) {
      map[nid] = {
        distinctHadithCount: 0,
        totalChainCount: 0,
        asCompanionHadithCount: 0,
        hadiths: []
      };
    }
    return map[nid];
  };

  for (const h of allHadiths) {
    const seenNarratorsInThisHadith = new Set<string>();

    if (h.companionId) {
      seenNarratorsInThisHadith.add(h.companionId);
      const compStats = ensure(h.companionId);
      compStats.asCompanionHadithCount += 1;
    }

    for (const ch of h.chains) {
      const seenInChain = new Set<string>(ch.narratorIds);
      seenInChain.forEach((nid) => {
        const st = ensure(nid);
        st.totalChainCount += 1;
        seenNarratorsInThisHadith.add(nid);
      });
    }

    seenNarratorsInThisHadith.forEach((nid) => {
      const st = ensure(nid);
      st.distinctHadithCount += 1;
      st.hadiths.push(h);
    });
  }

  return map;
}

/**
 * Natural Arabic count formatter for distinct Hadiths:
 * 1 -> حديث واحد (1)
 * 2 -> حديثان (2)
 * 3..10 -> 3 أحاديث
 * 11+ -> 12 حديثاً
 */
export function formatArabicHadithCount(count: number): string {
  if (count <= 0) return '0 أحاديث';
  if (count === 1) return 'حديث واحد (1)';
  if (count === 2) return 'حديثان (2)';
  if (count >= 3 && count <= 10) return `${count} أحاديث`;
  return `${count} حديثاً`;
}

export function formatArabicRouteCount(count: number): string {
  if (count <= 0) return '0 طرق';
  if (count === 1) return 'طريق واحد';
  if (count === 2) return 'طريقان';
  if (count >= 3 && count <= 10) return `${count} طرق`;
  return `${count} طريقاً`;
}
