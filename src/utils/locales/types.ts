import type { Language } from '../i18n';

export type NonArabicLanguage = Exclude<Language, 'ar'>;

export type TranslationStatus = 'complete' | 'in-review' | 'unavailable';

export interface LocalePack {
  language: NonArabicLanguage;
  /** Exact Arabic -> Target translations */
  exact: Record<string, string>;
  /** Ordered compound sub-phrase replacements (longest first) */
  subphrases: Array<[string, string]>;
}

export interface FullLocalePack {
  language: Language;
  /** Exact canonical key -> Localized string */
  exact: Record<string, string>;
  /** Ordered compound sub-phrase replacements (longest first) */
  subphrases: Array<[string, string]>;
}

export interface TranslationAdminOverride {
  key: string; // Original Arabic text or structured key
  en?: string;
  tr?: string;
  ku?: string;
  status: Record<NonArabicLanguage, TranslationStatus>;
  sourceNote?: string;
  translator?: string;
  updatedAt: string;
}

export interface TranslationCoverageStats {
  totalKeys: number;
  counts: Record<Language, number>;
  missingKeys: Record<NonArabicLanguage, string[]>;
  overrideCount: number;
  rtlLanguages: Language[];
  ltrLanguages: Language[];
  generatedAt: string;
}

const ADMIN_OVERRIDES_STORAGE_KEY = 'tarjuman_i18n_admin_overrides_v1';

export function loadTranslationAdminOverrides(): Record<string, TranslationAdminOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ADMIN_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTranslationAdminOverrides(
  overrides: Record<string, TranslationAdminOverride>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage quota issues
  }
}

export function upsertTranslationAdminOverride(entry: TranslationAdminOverride): Record<string, TranslationAdminOverride> {
  const current = loadTranslationAdminOverrides();
  const next = {
    ...current,
    [entry.key]: {
      ...entry,
      updatedAt: new Date().toISOString()
    }
  };
  saveTranslationAdminOverrides(next);
  return next;
}

export function deleteTranslationAdminOverride(key: string): Record<string, TranslationAdminOverride> {
  const current = loadTranslationAdminOverrides();
  const next = { ...current };
  delete next[key];
  saveTranslationAdminOverrides(next);
  return next;
}
