import { useEffect } from 'react';
import { Language, TRANSLATIONS, getLanguageDir, LANGUAGE_OPTIONS } from './i18n';
import { sanitizeQuranText } from './arabicTextSanitizer';
import {
  findSurahEntry,
  formatLocalizedSurahLabel,
  getLocalizedSurahName,
  toLatinDigits
} from './surahNamesI18n';
import {
  LocalePack,
  NonArabicLanguage,
  TranslationAdminOverride,
  TranslationCoverageStats,
  loadTranslationAdminOverrides
} from './locales/types';

// Lazy-loaded in-memory cache: only the active non-Arabic language chunk is fetched on demand.
// When language === 'ar', ZERO foreign locale bundles are downloaded or held in RAM.
const loadedLocalePacks = new Map<NonArabicLanguage, LocalePack>();
const pendingLocaleLoads = new Map<NonArabicLanguage, Promise<LocalePack>>();
let cachedAdminOverrides: Record<string, TranslationAdminOverride> | null = null;

function getAdminOverrides(): Record<string, TranslationAdminOverride> {
  if (!cachedAdminOverrides) {
    cachedAdminOverrides = loadTranslationAdminOverrides();
  }
  return cachedAdminOverrides;
}

export function refreshTranslationAdminOverrides(): void {
  cachedAdminOverrides = loadTranslationAdminOverrides();
}

export async function loadLocalePack(language: NonArabicLanguage): Promise<LocalePack> {
  const existing = loadedLocalePacks.get(language);
  if (existing) return existing;

  const pending = pendingLocaleLoads.get(language);
  if (pending) return pending;

  const loader = (async () => {
    let pack: LocalePack;
    switch (language) {
      case 'en': {
        const mod = await import('./locales/en');
        pack = mod.EN_LOCALE_PACK;
        break;
      }
      case 'tr': {
        const mod = await import('./locales/tr');
        pack = mod.TR_LOCALE_PACK;
        break;
      }
      case 'ku': {
        const mod = await import('./locales/ku');
        pack = mod.KU_LOCALE_PACK;
        break;
      }
    }
    loadedLocalePacks.set(language, pack);
    return pack;
  })().finally(() => {
    pendingLocaleLoads.delete(language);
  });

  pendingLocaleLoads.set(language, loader);
  return loader;
}

/**
 * Runs a real multi-language audit across all 4 supported languages (on-demand for Owner Admin Panel).
 */
export async function runTranslationCoverageAudit(): Promise<{
  stats: TranslationCoverageStats;
  allKeys: string[];
  packs: Record<NonArabicLanguage, LocalePack>;
}> {
  const [en, tr, ku] = await Promise.all([
    loadLocalePack('en'),
    loadLocalePack('tr'),
    loadLocalePack('ku')
  ]);
  const overrides = getAdminOverrides();

  const keySet = new Set<string>([
    ...Object.keys(en.exact),
    ...Object.keys(tr.exact),
    ...Object.keys(ku.exact),
    ...Object.keys(overrides)
  ]);
  const allKeys = Array.from(keySet).sort((a, b) => a.localeCompare(b, 'ar'));

  const packs: Record<NonArabicLanguage, LocalePack> = { en, tr, ku };
  const counts: Record<Language, number> = {
    ar: allKeys.length,
    en: 0,
    tr: 0,
    ku: 0
  };
  const missingKeys: Record<NonArabicLanguage, string[]> = {
    en: [],
    tr: [],
    ku: []
  };

  for (const key of allKeys) {
    const ov = overrides[key];
    (['en', 'tr', 'ku'] as NonArabicLanguage[]).forEach((lang) => {
      const value = (ov && ov[lang]?.trim()) || packs[lang].exact[key];
      if (value && value.trim().length > 0) {
        counts[lang] += 1;
      } else {
        missingKeys[lang].push(key);
      }
    });
  }

  return {
    stats: {
      totalKeys: allKeys.length,
      counts,
      missingKeys,
      overrideCount: Object.keys(overrides).length,
      rtlLanguages: LANGUAGE_OPTIONS.filter((l) => l.dir === 'rtl').map((l) => l.code),
      ltrLanguages: LANGUAGE_OPTIONS.filter((l) => l.dir === 'ltr').map((l) => l.code),
      generatedAt: new Date().toISOString()
    },
    allKeys,
    packs
  };
}

/**
 * Pure numbers, countdown timers, timestamps, and punctuation.
 */
function isPureNumericOrSymbolText(text: string): boolean {
  return /^[\s\d٠-٩۰-۹.,:%°+\-–—/\\|()[\]{}•·!?@#&*=<>«»"'`~]+$/.test(text);
}

function hasArabicIndicDigits(text: string): boolean {
  return /[٠-٩۰-۹]/.test(text);
}

function formatNumForLang(raw: string, lang: NonArabicLanguage): string {
  return lang === 'en' || lang === 'tr' ? toLatinDigits(raw) : raw;
}

/**
 * Sacred Text Guard:
 * Strictly preserves Quranic verses (Uthmani script), authentic vocalized Hadith matn,
 * and invocations containing Quranic ornamental parentheses or heavy tashkeel.
 */
export function isSacredQuranicOrVocalizedText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (trimmed.includes('﴿') || trimmed.includes('﴾') || trimmed.includes('﷽')) {
    return true;
  }
  if (/[\u06D6-\u06ED\u0670\u0671]/.test(trimmed)) {
    return true;
  }
  const diacritics = trimmed.match(/[\u064B-\u065F]/g);
  if (diacritics && diacritics.length >= 6) {
    return true;
  }
  return false;
}

interface PatternRule {
  regex: RegExp;
  translate: (m: RegExpExecArray, lang: NonArabicLanguage) => string;
}

const PATTERN_TRANSLATORS: PatternRule[] = [
  // 1. Night Times Countdown (upcoming night vs tonight)
  {
    regex: /^بقي على الثلث الأخير \(الليلة القادمة\):\s*([٠-٩\d]+)\s*ساعة\s*و\s*([٠-٩\d]+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = formatNumForLang(m[1], lang);
      const min = formatNumForLang(m[2], lang);
      if (lang === 'tr') return `Son üçte bire (yarın gece): ${h} sa ${min} dk`;
      if (lang === 'ku') return `ماوە بۆ سێیەکی کۆتایی (شەوی داهاتوو): ${h} کاتژمێر و ${min} خولەک`;
      return `Until Last Third (tonight): ${h} hr ${min} min`;
    }
  },
  {
    regex: /^بقي على الثلث الأخير:\s*([٠-٩\d]+)\s*ساعة\s*و\s*([٠-٩\d]+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = formatNumForLang(m[1], lang);
      const min = formatNumForLang(m[2], lang);
      if (lang === 'tr') return `Son üçte bire kalan: ${h} sa ${min} dk`;
      if (lang === 'ku') return `ماوە بۆ سێیەکی کۆتایی: ${h} کاتژمێر و ${min} خولەک`;
      return `Until Last Third: ${h} hr ${min} min`;
    }
  },
  // 2. "الثلث الأخير: HH:MM ص/م"
  {
    regex: /^الثلث الأخير:\s*([٠-٩\d]{1,2}:[٠-٩\d]{2})(?:\s*(ص|م))?$/,
    translate: (m, lang) => {
      const time = formatNumForLang(m[1], lang);
      const suffix = m[2]
        ? m[2] === 'ص'
          ? lang === 'tr' ? ' ÖÖ' : lang === 'ku' ? ' ب.ن' : ' AM'
          : lang === 'tr' ? ' ÖS' : lang === 'ku' ? ' د.ن' : ' PM'
        : '';
      if (lang === 'tr') return `Son Üçte Bir: ${time}${suffix}`;
      if (lang === 'ku') return `سێیەکی کۆتایی: ${time}${suffix}`;
      return `Last Third: ${time}${suffix}`;
    }
  },
  // 3. "X ساعة و Y دقيقة" / "Y دقيقة"
  {
    regex: /^(?:([٠-٩\d]+)\s*ساعة\s*و\s*)?([٠-٩\d]+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = m[1] ? formatNumForLang(m[1], lang) : '';
      const min = formatNumForLang(m[2], lang);
      if (lang === 'tr') return h ? `${h} sa ${min} dk` : `${min} dk`;
      if (lang === 'ku') return h ? `${h} کاتژمێر و ${min} خولەک` : `${min} خولەک`;
      return h ? `${h} hr ${min} min` : `${min} min`;
    }
  },
  // 4. "متبقي X ساعة و Y دقيقة"
  {
    regex: /^متبقي\s+(?:([٠-٩\d]+)\s*ساعة\s*و\s*)?([٠-٩\d]+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = m[1] ? formatNumForLang(m[1], lang) : '';
      const min = formatNumForLang(m[2], lang);
      if (lang === 'tr') return h ? `Kalan: ${h} sa ${min} dk` : `Kalan: ${min} dk`;
      if (lang === 'ku') return h ? `ماوە: ${h} کاتژمێر و ${min} خولەک` : `ماوە: ${min} خولەک`;
      return h ? `Remaining: ${h} hr ${min} min` : `Remaining: ${min} min`;
    }
  },
  // 5. "سورة X — الآية Y" (with full 114-surah localization)
  {
    regex: /^سورة\s+(.+?)\s*([—–:\-|])\s*الآية\s+(.+)$/,
    translate: (m, lang) => {
      const surahLabel = formatLocalizedSurahLabel(m[1], lang);
      const ayahNum = formatNumForLang(m[3].trim(), lang);
      const sep = m[2] === ':' ? '—' : m[2];
      if (lang === 'tr') return `${surahLabel} ${sep} ${ayahNum}. Ayet`;
      if (lang === 'ku') return `${surahLabel} ${sep} ئایەتی ${ayahNum}`;
      return `${surahLabel} ${sep} Verse ${ayahNum}`;
    }
  },
  // 6. "سورة X" (with full 114-surah localization)
  {
    regex: /^سورة\s+(.+)$/,
    translate: (m, lang) => formatLocalizedSurahLabel(m[1], lang)
  },
  // 7. "الآية X" / "آية X"
  {
    regex: /^(?:الآية|آية)\s+([٠-٩\d\-–]+)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n}. Ayet`;
      if (lang === 'ku') return `ئایەتی ${n}`;
      return `Verse ${n}`;
    }
  },
  // 8. Tarteel completion banner: "بارك الله فيك! أتممت تدريب الصفحة X بالكامل."
  {
    regex: /^بارك الله فيك!\s*أتممت تدريب الصفحة\s+([٠-٩\d]+)\s+بالكامل\.?$/,
    translate: (m, lang) => {
      const p = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `Tebrikler! ${p}. sayfanın çalışmasını tamamen bitirdiniz.`;
      if (lang === 'ku') return `خوا بەرەکەتت تێ بخات! ڕاهێنانی لاپەڕە ${p}ت بە تەواوی تەواو کرد.`;
      return `Well done! You completed training for Page ${p}.`;
    }
  },
  // 9. "صفحة X من Y" / "صفحة X" / "ص X"
  {
    regex: /^(?:صفحة|ص)\s+([٠-٩\d]+)(?:\s*(?:من|\/)\s*([٠-٩\d]+))?$/,
    translate: (m, lang) => {
      const p1 = formatNumForLang(m[1], lang);
      const p2 = m[2] ? formatNumForLang(m[2], lang) : '';
      if (p2) {
        if (lang === 'tr') return `Sayfa ${p1} / ${p2}`;
        if (lang === 'ku') return `لاپەڕە ${p1} لە ${p2}`;
        return `Page ${p1} of ${p2}`;
      }
      if (lang === 'tr') return `Sayfa ${p1}`;
      if (lang === 'ku') return `لاپەڕە ${p1}`;
      return `Page ${p1}`;
    }
  },
  // 10. "الجزء X" / "الحزب X"
  {
    regex: /^الجزء\s+([٠-٩\d]+)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n}. Cüz`;
      if (lang === 'ku') return `جوزئی ${n}`;
      return `Juz ${n}`;
    }
  },
  {
    regex: /^الحزب\s+([٠-٩\d]+)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n}. Hizip`;
      if (lang === 'ku') return `حیزبی ${n}`;
      return `Hizb ${n}`;
    }
  },
  // 11. "سؤال X من Y"
  {
    regex: /^(?:سؤال|السؤال)\s+([٠-٩\d]+)\s+من\s+([٠-٩\d]+)$/,
    translate: (m, lang) => {
      const a = formatNumForLang(m[1], lang);
      const b = formatNumForLang(m[2], lang);
      if (lang === 'tr') return `Soru ${a} / ${b}`;
      if (lang === 'ku') return `پرسیاری ${a} لە ${b}`;
      return `Question ${a} of ${b}`;
    }
  },
  // 12. "المؤلفون (X)" / "فهرس الكتب (X)" / "عرض X من Y كتاب" / "فتح البطاقة والأجزاء (X)"
  {
    regex: /^المؤلفون\s*\(([٠-٩\d]+)\)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `Müellifler (${n})`;
      if (lang === 'ku') return `نووسەران (${n})`;
      return `Authors (${n})`;
    }
  },
  {
    regex: /^فهرس الكتب\s*\(([٠-٩\d]+)\)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `Kitap Fihristi (${n})`;
      if (lang === 'ku') return `پێرستی کتێبەکان (${n})`;
      return `Books Catalog (${n})`;
    }
  },
  {
    regex: /^عرض\s+([٠-٩\d]+)\s+من\s+([٠-٩\d]+)\s+كتاب$/,
    translate: (m, lang) => {
      const a = formatNumForLang(m[1], lang);
      const b = formatNumForLang(m[2], lang);
      if (lang === 'tr') return `${b} kitaptan ${a} tanesi gösteriliyor`;
      if (lang === 'ku') return `پیشاندانی ${a} لە ${b} کتێب`;
      return `Showing ${a} of ${b} books`;
    }
  },
  {
    regex: /^فتح البطاقة والأجزاء\s*\(([٠-٩\d]+)\)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `Kartı ve Ciltleri Aç (${n})`;
      if (lang === 'ku') return `کردنەوەی کارت و بەرگەکان (${n})`;
      return `Open Card & Volumes (${n})`;
    }
  },
  // 13. Counts: سورة / آية / مرة / مجلد / جزء / كتاب / حديث / يوم / صفحة / سؤال
  {
    regex: /^([٠-٩\d,]+)\s*(?:سورة|سور)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Sure`;
      if (lang === 'ku') return `${n} سوورەت`;
      return `${n} Surahs`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:آية|آيات)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Ayet`;
      if (lang === 'ku') return `${n} ئایەت`;
      return `${n} Verses`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:مرة|مرات)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} kez`;
      if (lang === 'ku') return `${n} جار`;
      return `${n} times`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:مجلد|مجلدات|مجلداً)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Cilt`;
      if (lang === 'ku') return `${n} بەرگ`;
      return `${n} ${n === '1' ? 'Volume' : 'Volumes'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:جزء|أجزاء|جزءاً)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Bölüm`;
      if (lang === 'ku') return `${n} بەش`;
      return `${n} ${n === '1' ? 'Part' : 'Parts'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:كتاب|كتاباً|كتب)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Kitap`;
      if (lang === 'ku') return `${n} کتێب`;
      return `${n} ${n === '1' ? 'Book' : 'Books'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:حديث|حديثاً|أحاديث)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Hadis`;
      if (lang === 'ku') return `${n} فەرموودە`;
      return `${n} ${n === '1' ? 'Hadith' : 'Hadiths'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:يوم|يوماً|أيام)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Gün`;
      if (lang === 'ku') return `${n} ڕۆژ`;
      return `${n} ${n === '1' ? 'Day' : 'Days'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:صفحة|صفحات)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Sayfa`;
      if (lang === 'ku') return `${n} لاپەڕە`;
      return `${n} ${n === '1' ? 'Page' : 'Pages'}`;
    }
  },
  {
    regex: /^([٠-٩\d,]+)\s*(?:سؤال|سؤالاً|أسئلة)$/,
    translate: (m, lang) => {
      const n = formatNumForLang(m[1], lang);
      if (lang === 'tr') return `${n} Soru`;
      if (lang === 'ku') return `${n} پرسیار`;
      return `${n} ${n === '1' ? 'Question' : 'Questions'}`;
    }
  },
  // 14. Time 12-hour period suffixes (ص / م)
  {
    regex: /^([٠-٩\d]{1,2}:[٠-٩\d]{2})\s*(ص|م)$/,
    translate: (m, lang) => {
      const t = formatNumForLang(m[1], lang);
      const isAm = m[2] === 'ص';
      if (lang === 'tr') return `${t} ${isAm ? 'ÖÖ' : 'ÖS'}`;
      if (lang === 'ku') return `${t} ${isAm ? 'ب.ن' : 'د.ن'}`;
      return `${t} ${isAm ? 'AM' : 'PM'}`;
    }
  }
];

/**
 * Translates any single string into the target language ('ar' | 'en' | 'tr' | 'ku')
 * while strictly preserving Quranic verses and authentic Arabic script.
 */
export function translateText(originalArabicText: string, language: Language): string {
  if (language === 'ar' || !originalArabicText) return originalArabicText;

  const leadingSpaces = originalArabicText.match(/^\s*/)?.[0] || '';
  const trailingSpaces = originalArabicText.match(/\s*$/)?.[0] || '';
  const trimmed = originalArabicText.trim();
  if (!trimmed) return originalArabicText;

  // Normalize Arabic-Indic digits to Latin digits for EN & TR on pure numeric/time strings
  if (isPureNumericOrSymbolText(trimmed)) {
    if ((language === 'en' || language === 'tr') && hasArabicIndicDigits(trimmed)) {
      return `${leadingSpaces}${toLatinDigits(trimmed)}${trailingSpaces}`;
    }
    return originalArabicText;
  }

  // 1. Admin custom overrides take highest priority
  const overrides = getAdminOverrides();
  const overrideEntry = overrides[trimmed];
  if (overrideEntry) {
    const customVal = overrideEntry[language];
    if (customVal && customVal.trim()) {
      return `${leadingSpaces}${customVal.trim()}${trailingSpaces}`;
    }
  }

  // 2. Check loaded lazy locale pack exact dictionary
  const pack = loadedLocalePacks.get(language);
  if (pack) {
    const exactHit = pack.exact[trimmed];
    if (exactHit) {
      return `${leadingSpaces}${exactHit}${trailingSpaces}`;
    }
  }

  // 3. Sacred Text Guard: Never alter Quranic verses or heavily vocalized Arabic script
  if (isSacredQuranicOrVocalizedText(trimmed)) {
    return originalArabicText;
  }

  // 4. Dynamic regex patterns (including Surah + Ayah patterns)
  for (const pattern of PATTERN_TRANSLATORS) {
    const match = pattern.regex.exec(trimmed);
    if (match) {
      return `${leadingSpaces}${pattern.translate(match, language)}${trailingSpaces}`;
    }
  }

  // 5. Standalone Surah name match (all 114 Surahs) — only for short non-vocalized UI labels
  if (trimmed.length <= 22 && !trimmed.includes('،') && !trimmed.includes('.')) {
    const surahMatch = findSurahEntry(trimmed);
    if (surahMatch) {
      return `${leadingSpaces}${getLocalizedSurahName(surahMatch.number, language)}${trailingSpaces}`;
    }
  }

  // 6. Sub-phrase replacements from loaded locale pack
  if (pack) {
    let result = trimmed;
    let replacedAny = false;
    for (const [arTerm, targetTerm] of pack.subphrases) {
      if (result.includes(arTerm)) {
        result = result.split(arTerm).join(targetTerm);
        replacedAny = true;
      }
    }
    if (replacedAny) {
      const normalized =
        language === 'en' || language === 'tr' ? toLatinDigits(result) : result;
      return `${leadingSpaces}${normalized}${trailingSpaces}`;
    }
  }

  return originalArabicText;
}

const originalTextNodeMap = new WeakMap<Node, string>();
const lastAppliedTextNodeMap = new WeakMap<Node, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();
const originalTitleMap = new WeakMap<Element, string>();
const originalAriaLabelMap = new WeakMap<Element, string>();
let lastGlobalTranslatedLanguage: Language = 'ar';

function shouldSkipDomNode(node: Node): boolean {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  if (!el) return false;

  const tag = el.tagName?.toLowerCase();
  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'svg' || tag === 'code') {
    return true;
  }

  if (
    el.closest(
      '[data-quran-preserve="true"], [data-no-dom-translate="true"], [data-i18n-fallback-badge="true"], .font-uthmani, .font-mushaf-uthmani'
    )
  ) {
    return true;
  }

  return false;
}

function clearUntranslatedFallbackBadges(root: HTMLElement): void {
  root.querySelectorAll('[data-i18n-fallback-badge="true"]').forEach((badge) => {
    badge.remove();
  });
  root.querySelectorAll('[data-i18n-hidden-arabic="true"]').forEach((el) => {
    (el as HTMLElement).style.display = '';
    el.removeAttribute('data-i18n-hidden-arabic');
  });
}

function hasLongUntranslatedArabicProse(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 75) return false;
  if (isSacredQuranicOrVocalizedText(trimmed)) return false;
  const arabicMatches = trimmed.match(/[\u0621-\u064A]/g);
  if (!arabicMatches) return false;
  return arabicMatches.length >= 45 && arabicMatches.length / trimmed.length > 0.45;
}

/**
 * Synchronizes direction, font class, attributes, and text nodes inside #root
 * for the selected language ('ar' | 'en' | 'tr' | 'ku').
 */
export function applyDomTranslations(language: Language): void {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('root');
  if (!root) return;

  const targetDir = getLanguageDir(language);
  const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === language);
  const bcp47 = langMeta?.bcp47 || language;

  if (document.documentElement.lang !== bcp47) {
    document.documentElement.lang = bcp47;
  }
  if (document.documentElement.dir !== targetDir) {
    document.documentElement.dir = targetDir;
  }

  // Apply Latin-Extended friendly font stack for LTR languages (EN, TR)
  if (targetDir === 'ltr') {
    document.body.style.fontFamily = "'Noto Sans', 'Cairo', system-ui, -apple-system, sans-serif";
  } else {
    document.body.style.fontFamily = '';
  }

  // Fast zero-overhead path for native Arabic when not transitioning from another language
  if (language === 'ar' && lastGlobalTranslatedLanguage === 'ar') {
    return;
  }

  if (language === 'ar') {
    clearUntranslatedFallbackBadges(root);
  }
  lastGlobalTranslatedLanguage = language;

  // 1. Update inner containers with explicit dir attributes (preserving Quran viewers, language selector, & LTR inputs/timers)
  const dirElements = root.querySelectorAll('[dir]');
  dirElements.forEach((el) => {
    if (el.getAttribute('data-quran-preserve') === 'true') return;
    if (el.getAttribute('data-preserve-dir') === 'true') return;
    if (el.closest('[data-quran-preserve="true"], [data-no-dom-translate="true"]')) return;
    if (el.classList.contains('tabular-nums')) return;
    const tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      const inputType = (el.getAttribute('type') || '').toLowerCase();
      if (inputType === 'email' || inputType === 'password' || inputType === 'url' || inputType === 'tel') {
        return;
      }
    }
    if (el.getAttribute('dir') !== targetDir) {
      el.setAttribute('dir', targetDir);
    }
  });

  // 2. Translate interactive attributes
  const attrElements = root.querySelectorAll('[placeholder], [title], [aria-label]');
  attrElements.forEach((el) => {
    if (el.closest('[data-no-dom-translate="true"], [data-quran-preserve="true"]')) return;
    for (const [attr, map] of [
      ['placeholder', originalPlaceholderMap],
      ['title', originalTitleMap],
      ['aria-label', originalAriaLabelMap]
    ] as const) {
      const val = el.getAttribute(attr);
      if (val !== null) {
        if (!map.has(el)) map.set(el, val);
        const orig = map.get(el) || val;
        const nextVal = translateText(orig, language);
        if (el.getAttribute(attr) !== nextVal) {
          el.setAttribute(attr, nextVal);
        }
      }
    }
  });

  // 3. Walk text nodes cleanly
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let currentNode: Node | null = walker.nextNode();
  const untranslatedDynamicElements = new Set<HTMLElement>();

  while (currentNode) {
    if (!shouldSkipDomNode(currentNode)) {
      const currentVal = currentNode.nodeValue || '';
      const trimmed = currentVal.trim();

      if (trimmed.length > 0) {
        const shouldTranslateNode =
          !isPureNumericOrSymbolText(trimmed) ||
          ((language === 'en' || language === 'tr') && hasArabicIndicDigits(trimmed)) ||
          (language === 'ar' && originalTextNodeMap.has(currentNode));

        if (shouldTranslateNode) {
          const lastApplied = lastAppliedTextNodeMap.get(currentNode);
          if (lastApplied === undefined || currentVal !== lastApplied) {
            originalTextNodeMap.set(currentNode, currentVal);
          }

          const baseArabic = originalTextNodeMap.get(currentNode) ?? currentVal;
          let translated = translateText(baseArabic, language);
          if (/[◉◎●○◌◍◯⚪⚫⦁⦿⦾\uFFFD]/.test(translated)) {
            translated = sanitizeQuranText(translated);
          }
          if (currentNode.nodeValue !== translated) {
            currentNode.nodeValue = translated;
          }
          lastAppliedTextNodeMap.set(currentNode, translated);

          // Mark long untranslated dynamic prose blocks in Latin languages (EN/TR) so user sees
          // an explicit localized notice + "Show original Arabic text" toggle instead of silent leakage
          if (
            (language === 'en' || language === 'tr') &&
            translated === baseArabic &&
            hasLongUntranslatedArabicProse(trimmed)
          ) {
            const parentEl = currentNode.parentElement;
            if (
              parentEl &&
              parentEl.tagName.toLowerCase() === 'p' &&
              !parentEl.previousElementSibling?.hasAttribute('data-i18n-fallback-badge') &&
              parentEl.parentElement
            ) {
              untranslatedDynamicElements.add(parentEl);
            }
          }
        }
      }
    }
    currentNode = walker.nextNode();
  }

  // 4. Attach lightweight localized fallback notice + toggle for untranslated scholarly prose
  if (language === 'en' || language === 'tr') {
    const t = TRANSLATIONS[language];
    untranslatedDynamicElements.forEach((el) => {
      if (!el.parentElement) return;
      const badge = document.createElement('div');
      badge.setAttribute('data-i18n-fallback-badge', 'true');
      badge.setAttribute('dir', 'ltr');
      badge.className =
        'mb-1.5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300';

      const msgSpan = document.createElement('span');
      msgSpan.textContent = t.translationUnavailableNotice;

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'underline font-bold cursor-pointer hover:opacity-80';
      toggleBtn.textContent = t.showOriginalArabic;

      el.style.display = 'none';
      el.setAttribute('data-i18n-hidden-arabic', 'true');
      el.setAttribute('dir', 'rtl');

      toggleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const isHidden = el.style.display === 'none';
        el.style.display = isHidden ? '' : 'none';
        toggleBtn.textContent = isHidden ? t.hideOriginalArabic : t.showOriginalArabic;
      });

      badge.appendChild(msgSpan);
      badge.appendChild(toggleBtn);
      el.parentElement.insertBefore(badge, el);
    });
  }
}

/**
 * React hook that lazily loads ONLY the active language pack and synchronizes the UI in real time.
 */
export function useGlobalDomTranslator(language: Language, currentView?: string): void {
  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;
    let isApplying = false;

    const runTranslation = () => {
      if (cancelled || isApplying) return;
      isApplying = true;
      try {
        applyDomTranslations(language);
      } finally {
        isApplying = false;
      }
    };

    const bootstrap = async () => {
      if (language !== 'ar') {
        await loadLocalePack(language);
      }
      if (!cancelled) {
        runTranslation();
      }
    };

    bootstrap();

    const root = document.getElementById('root');
    if (!root) return () => {
      cancelled = true;
    };

    const observer = new MutationObserver(() => {
      if (isApplying || cancelled) return;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        runTranslation();
      });
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [language, currentView]);
}
