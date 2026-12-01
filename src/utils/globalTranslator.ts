import { useEffect } from 'react';
import { Language, TRANSLATIONS, getLanguageDir, LANGUAGE_OPTIONS } from './i18n';
import { sanitizeQuranText } from './arabicTextSanitizer';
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
      case 'kmr': {
        const mod = await import('./locales/kmr');
        pack = mod.KMR_LOCALE_PACK;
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
 * Runs a real multi-language audit across all 5 language variants (on-demand for Owner Admin Panel).
 */
export async function runTranslationCoverageAudit(): Promise<{
  stats: TranslationCoverageStats;
  allKeys: string[];
  packs: Record<NonArabicLanguage, LocalePack>;
}> {
  const [en, tr, ku, kmr] = await Promise.all([
    loadLocalePack('en'),
    loadLocalePack('tr'),
    loadLocalePack('ku'),
    loadLocalePack('kmr')
  ]);
  const overrides = getAdminOverrides();

  const keySet = new Set<string>([
    ...Object.keys(en.exact),
    ...Object.keys(tr.exact),
    ...Object.keys(ku.exact),
    ...Object.keys(kmr.exact),
    ...Object.keys(overrides)
  ]);
  const allKeys = Array.from(keySet).sort((a, b) => a.localeCompare(b, 'ar'));

  const packs: Record<NonArabicLanguage, LocalePack> = { en, tr, ku, kmr };
  const counts: Record<Language, number> = {
    ar: allKeys.length,
    en: 0,
    tr: 0,
    ku: 0,
    kmr: 0
  };
  const missingKeys: Record<NonArabicLanguage, string[]> = {
    en: [],
    tr: [],
    ku: [],
    kmr: []
  };

  for (const key of allKeys) {
    const ov = overrides[key];
    (['en', 'tr', 'ku', 'kmr'] as NonArabicLanguage[]).forEach((lang) => {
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
 * Pure numbers, countdown timers, timestamps, and punctuation never need translation.
 */
function isPureNumericOrSymbolText(text: string): boolean {
  return /^[\s\d٠-٩.,:%°+\-–—/\\|()[\]{}•·!?@#&*=<>«»"'`~]+$/.test(text);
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
  // 1. "X ساعة و Y دقيقة" / "Y دقيقة"
  {
    regex: /^(?:(\d+)\s*ساعة\s*و\s*)?(\d+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = m[1];
      const min = m[2];
      if (lang === 'tr') return h ? `${h} sa ${min} dk` : `${min} dk`;
      if (lang === 'ku') return h ? `${h} کاتژمێر و ${min} خولەک` : `${min} خولەک`;
      if (lang === 'kmr') return h ? `${h} saet û ${min} xulek` : `${min} xulek`;
      return h ? `${h} hr ${min} min` : `${min} min`;
    }
  },
  // 2. "متبقي X ساعة و Y دقيقة"
  {
    regex: /^متبقي\s+(?:(\d+)\s*ساعة\s*و\s*)?(\d+)\s*دقيقة$/,
    translate: (m, lang) => {
      const h = m[1];
      const min = m[2];
      if (lang === 'tr') return h ? `Kalan: ${h} sa ${min} dk` : `Kalan: ${min} dk`;
      if (lang === 'ku') return h ? `ماوە: ${h} کاتژمێر و ${min} خولەک` : `ماوە: ${min} خولەک`;
      if (lang === 'kmr') return h ? `Mayî: ${h} saet û ${min} xulek` : `Mayî: ${min} xulek`;
      return h ? `Remaining: ${h} hr ${min} min` : `Remaining: ${min} min`;
    }
  },
  // 3. "سورة X — الآية Y"
  {
    regex: /^سورة\s+(.+?)\s*([—|-])\s*الآية\s+(.+)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]} Suresi ${m[2]} ${m[3]}. Ayet`;
      if (lang === 'ku') return `سوورەتی ${m[1]} ${m[2]} ئایەتی ${m[3]}`;
      if (lang === 'kmr') return `Sûreya ${m[1]} ${m[2]} Ayeta ${m[3]}`;
      return `Surah ${m[1]} ${m[2]} Verse ${m[3]}`;
    }
  },
  // 4. "سورة X"
  {
    regex: /^سورة\s+(.+)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]} Suresi`;
      if (lang === 'ku') return `سوورەتی ${m[1]}`;
      if (lang === 'kmr') return `Sûreya ${m[1]}`;
      return `Surah ${m[1]}`;
    }
  },
  // 5. "الآية X"
  {
    regex: /^الآية\s+(.+)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]}. Ayet`;
      if (lang === 'ku') return `ئایەتی ${m[1]}`;
      if (lang === 'kmr') return `Ayeta ${m[1]}`;
      return `Verse ${m[1]}`;
    }
  },
  // 6. "صفحة X من Y" / "صفحة X"
  {
    regex: /^صفحة\s+([٠-٩\d]+)(?:\s*من\s*([٠-٩\d]+))?$/,
    translate: (m, lang) => {
      if (m[2]) {
        if (lang === 'tr') return `Sayfa ${m[1]} / ${m[2]}`;
        if (lang === 'ku') return `لاپەڕە ${m[1]} لە ${m[2]}`;
        if (lang === 'kmr') return `Rûpel ${m[1]} ji ${m[2]}`;
        return `Page ${m[1]} of ${m[2]}`;
      }
      if (lang === 'tr') return `Sayfa ${m[1]}`;
      if (lang === 'ku') return `لاپەڕە ${m[1]}`;
      if (lang === 'kmr') return `Rûpel ${m[1]}`;
      return `Page ${m[1]}`;
    }
  },
  // 7. "الجزء X"
  {
    regex: /^الجزء\s+([٠-٩\d]+)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]}. Cüz`;
      if (lang === 'ku') return `جوزئی ${m[1]}`;
      if (lang === 'kmr') return `Cizûya ${m[1]}`;
      return `Juz ${m[1]}`;
    }
  },
  // 8. "سؤال X من Y"
  {
    regex: /^(?:سؤال|السؤال)\s+(\d+)\s+من\s+(\d+)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `Soru ${m[1]} / ${m[2]}`;
      if (lang === 'ku') return `پرسیاری ${m[1]} لە ${m[2]}`;
      if (lang === 'kmr') return `Pirs ${m[1]} ji ${m[2]}`;
      return `Question ${m[1]} of ${m[2]}`;
    }
  },
  // 9. "المؤلفون (X)" / "فهرس الكتب (X)"
  {
    regex: /^المؤلفون\s*\((\d+)\)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `Müellifler (${m[1]})`;
      if (lang === 'ku') return `نووسەران (${m[1]})`;
      if (lang === 'kmr') return `Nivîskar (${m[1]})`;
      return `Authors (${m[1]})`;
    }
  },
  {
    regex: /^فهرس الكتب\s*\((\d+)\)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `Kitap Fihristi (${m[1]})`;
      if (lang === 'ku') return `پێرستی کتێبەکان (${m[1]})`;
      if (lang === 'kmr') return `Fîhrista Pirtûkan (${m[1]})`;
      return `Books Catalog (${m[1]})`;
    }
  },
  // 10. "عرض X من Y كتاب"
  {
    regex: /^عرض\s+(\d+)\s+من\s+(\d+)\s+كتاب$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[2]} kitaptan ${m[1]} tanesi gösteriliyor`;
      if (lang === 'ku') return `پیشاندانی ${m[1]} لە ${m[2]} کتێب`;
      if (lang === 'kmr') return `${m[1]} ji ${m[2]} pirtûkan tê nîşandan`;
      return `Showing ${m[1]} of ${m[2]} books`;
    }
  },
  // 11. "فتح البطاقة والأجزاء (X)"
  {
    regex: /^فتح البطاقة والأجزاء\s*\((\d+)\)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `Kartı ve Ciltleri Aç (${m[1]})`;
      if (lang === 'ku') return `کردنەوەی کارت و بەرگەکان (${m[1]})`;
      if (lang === 'kmr') return `Kart û Bergan Veke (${m[1]})`;
      return `Open Card & Volumes (${m[1]})`;
    }
  },
  // 12. Counts: X سورة / X آية / X حديث / X كتاب / X مرة
  {
    regex: /^(\d+)\s*(?:سورة|سور)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]} Sure`;
      if (lang === 'ku') return `${m[1]} سوورەت`;
      if (lang === 'kmr') return `${m[1]} Sûre`;
      return `${m[1]} Surahs`;
    }
  },
  {
    regex: /^(\d+)\s*(?:آية|آيات)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]} Ayet`;
      if (lang === 'ku') return `${m[1]} ئایەت`;
      if (lang === 'kmr') return `${m[1]} Ayet`;
      return `${m[1]} Verses`;
    }
  },
  {
    regex: /^(\d+)\s*(?:مرة|مرات)$/,
    translate: (m, lang) => {
      if (lang === 'tr') return `${m[1]} kez`;
      if (lang === 'ku') return `${m[1]} جار`;
      if (lang === 'kmr') return `${m[1]} car`;
      return `${m[1]} times`;
    }
  },
  // 13. Time 12-hour period suffixes (ص / م)
  {
    regex: /^(\d{1,2}:\d{2})\s*(ص|م)$/,
    translate: (m, lang) => {
      const isAm = m[2] === 'ص';
      if (lang === 'tr') return `${m[1]} ${isAm ? 'ÖÖ' : 'ÖS'}`;
      if (lang === 'ku') return `${m[1]} ${isAm ? 'ب.ن' : 'د.ن'}`;
      if (lang === 'kmr') return `${m[1]} ${isAm ? 'BN' : 'PN'}`;
      return `${m[1]} ${isAm ? 'AM' : 'PM'}`;
    }
  }
];

/**
 * Translates any single string into the target language ('ar' | 'en' | 'tr' | 'ku' | 'kmr')
 * while strictly preserving Quranic verses and authentic Arabic script.
 */
export function translateText(originalArabicText: string, language: Language): string {
  if (language === 'ar' || !originalArabicText) return originalArabicText;

  const leadingSpaces = originalArabicText.match(/^\s*/)?.[0] || '';
  const trailingSpaces = originalArabicText.match(/\s*$/)?.[0] || '';
  const trimmed = originalArabicText.trim();
  if (!trimmed || isPureNumericOrSymbolText(trimmed)) {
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

  // 4. Dynamic regex patterns
  for (const pattern of PATTERN_TRANSLATORS) {
    const match = pattern.regex.exec(trimmed);
    if (match) {
      return `${leadingSpaces}${pattern.translate(match, language)}${trailingSpaces}`;
    }
  }

  // 5. Sub-phrase replacements from loaded locale pack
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
      return `${leadingSpaces}${result}${trailingSpaces}`;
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
      '[data-quran-preserve="true"], [data-no-dom-translate="true"], [data-i18n-fallback-badge="true"], .font-uthmani'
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
 * for the selected language ('ar' | 'en' | 'tr' | 'ku' | 'kmr').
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

  // Apply Latin-Extended friendly font stack for LTR languages (EN, TR, KMR)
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

  // 1. Update inner containers with explicit dir attributes (except sacred Quran viewers)
  const dirElements = root.querySelectorAll('[dir]');
  dirElements.forEach((el) => {
    if (el.getAttribute('data-quran-preserve') === 'true') return;
    if (el.getAttribute('data-preserve-dir') === 'true') return;
    if (el.getAttribute('dir') !== targetDir) {
      el.setAttribute('dir', targetDir);
    }
  });

  // 2. Translate interactive attributes
  const attrElements = root.querySelectorAll('[placeholder], [title], [aria-label]');
  attrElements.forEach((el) => {
    if (el.closest('[data-no-dom-translate="true"]')) return;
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

      if (trimmed.length > 0 && !isPureNumericOrSymbolText(trimmed)) {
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

        // Mark long untranslated dynamic prose blocks in Latin languages (EN/TR/KMR) so user sees
        // an explicit localized notice + "Show original Arabic text" toggle instead of silent leakage
        if (
          (language === 'en' || language === 'tr' || language === 'kmr') &&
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
    currentNode = walker.nextNode();
  }

  // 4. Attach lightweight localized fallback notice + toggle for untranslated scholarly prose
  if (language === 'en' || language === 'tr' || language === 'kmr') {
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
