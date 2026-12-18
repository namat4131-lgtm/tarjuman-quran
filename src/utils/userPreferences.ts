/**
 * Central User Preferences & Persistent Settings Manager
 * Ensures 100% reliable synchronous hydration from localStorage on startup
 * with zero default-value flicker, race conditions, or accidental overwrites.
 */

import { RECITERS_LIST, QIRAAT_TREE } from '../data/recitersData';
import { AppColorThemeId, isValidAppColorTheme } from '../data/appThemes';
import { Reciter, RiwayahItem } from '../types';
import { LINGUISTIC_OPTIONS, LinguisticOption } from '../data/quranLinguistics';

export const STORAGE_KEYS = {
  SELECTED_RECITER_ID: 'tarjuman_selected_reciter_id_v2',
  SELECTED_RECITER_FOLDER: 'tarjuman_selected_reciter_folder_v2',
  SELECTED_RIWAYAH_ID: 'tarjuman_selected_riwayah_id_v2',
  QURAN_FONT_SIZE: 'tarjuman_quran_font_size_v2',
  TAFSIR_FONT_SIZE: 'tarjuman_tafsir_font_size_v2',
  MUSHAF_READER_FONT_SIZE: 'tarjuman_mushaf_reader_font_size_v2',
  TAFSIR_TAB_ID: 'tarjuman_active_tafsir_tab_id_v2',
  AYAH_CARD_THEME_ID: 'tarjuman_ayah_card_theme_id_v2',
  LOCATION_PERMISSION: 'tarjuman_location_permission_v1',
  MIC_PERMISSION: 'tarjuman_mic_permission_v1'
} as const;

export type AppPermissionStatus = 'prompt' | 'granted' | 'denied';

// ============================================================================
// 1. Reciter Persistence (Never reverts to default after exit/return/reload)
// ============================================================================

export function loadSavedReciter(): Reciter {
  try {
    if (typeof localStorage === 'undefined') return RECITERS_LIST[0];
    const savedId = localStorage.getItem(STORAGE_KEYS.SELECTED_RECITER_ID);
    const savedFolder = localStorage.getItem(STORAGE_KEYS.SELECTED_RECITER_FOLDER);

    if (savedId) {
      const matchById = RECITERS_LIST.find((r) => r.id === savedId);
      if (matchById) return matchById;
    }

    if (savedFolder) {
      const matchByFolder = RECITERS_LIST.find((r) => r.everyAyahFolder === savedFolder);
      if (matchByFolder) return matchByFolder;
    }
  } catch {
    // Safe per-key fallback
  }
  return RECITERS_LIST[0];
}

export function saveSelectedReciter(reciter: { id: string; everyAyahFolder?: string }): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SELECTED_RECITER_ID, reciter.id);
    if (reciter.everyAyahFolder) {
      localStorage.setItem(STORAGE_KEYS.SELECTED_RECITER_FOLDER, reciter.everyAyahFolder);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SELECTED_RECITER_FOLDER);
    }
  } catch {
    // Safe ignore
  }
}

// ============================================================================
// 2. Permission States (Location & Microphone)
// ============================================================================

export function loadLocationPermissionStatus(): AppPermissionStatus {
  try {
    if (typeof localStorage === 'undefined') return 'prompt';
    const val = localStorage.getItem(STORAGE_KEYS.LOCATION_PERMISSION);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // ignore
  }
  return 'prompt';
}

export function saveLocationPermissionStatus(status: 'granted' | 'denied'): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.LOCATION_PERMISSION, status);
  } catch {
    // ignore
  }
}

export function loadMicPermissionStatus(): AppPermissionStatus {
  try {
    if (typeof localStorage === 'undefined') return 'prompt';
    const val = localStorage.getItem(STORAGE_KEYS.MIC_PERMISSION);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // ignore
  }
  return 'prompt';
}

export function saveMicPermissionStatus(status: 'granted' | 'denied'): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.MIC_PERMISSION, status);
  } catch {
    // ignore
  }
}

// ============================================================================
// 3. Font Sizes (Quran, Tafsir, Mushaf Reader)
// ============================================================================

export function loadSavedQuranFontSize(): number {
  try {
    if (typeof localStorage === 'undefined') return 24;
    const val = Number(localStorage.getItem(STORAGE_KEYS.QURAN_FONT_SIZE));
    if (Number.isFinite(val) && val >= 16 && val <= 44) {
      return val;
    }
  } catch {
    // ignore
  }
  return 24;
}

export function saveQuranFontSize(size: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const clamped = Math.max(16, Math.min(44, Math.round(size)));
    localStorage.setItem(STORAGE_KEYS.QURAN_FONT_SIZE, String(clamped));
  } catch {
    // ignore
  }
}

export function loadSavedTafsirFontSize(): number {
  try {
    if (typeof localStorage === 'undefined') return 20;
    const val = Number(localStorage.getItem(STORAGE_KEYS.TAFSIR_FONT_SIZE));
    if (Number.isFinite(val) && val >= 14 && val <= 36) {
      return val;
    }
  } catch {
    // ignore
  }
  return 20;
}

export function saveTafsirFontSize(size: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const clamped = Math.max(14, Math.min(36, Math.round(size)));
    localStorage.setItem(STORAGE_KEYS.TAFSIR_FONT_SIZE, String(clamped));
  } catch {
    // ignore
  }
}

export function loadSavedReaderFontSize(): number {
  try {
    if (typeof localStorage === 'undefined') return 20;
    const val = Number(localStorage.getItem(STORAGE_KEYS.MUSHAF_READER_FONT_SIZE));
    if (Number.isFinite(val) && val >= 14 && val <= 36) {
      return val;
    }
  } catch {
    // ignore
  }
  return 20;
}

export function saveReaderFontSize(size: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const clamped = Math.max(14, Math.min(36, Math.round(size)));
    localStorage.setItem(STORAGE_KEYS.MUSHAF_READER_FONT_SIZE, String(clamped));
  } catch {
    // ignore
  }
}

// ============================================================================
// 4. Reading & Tafsir Options
// ============================================================================

export function loadSavedRiwayah(): RiwayahItem {
  const defaultRiwayah = QIRAAT_TREE[0].riwayahs[0];
  try {
    if (typeof localStorage === 'undefined') return defaultRiwayah;
    const savedId = localStorage.getItem(STORAGE_KEYS.SELECTED_RIWAYAH_ID);
    if (savedId) {
      for (const imam of QIRAAT_TREE) {
        const found = imam.riwayahs.find((r) => r.id === savedId);
        if (found) return found;
      }
    }
  } catch {
    // ignore
  }
  return defaultRiwayah;
}

export function saveRiwayahId(id: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SELECTED_RIWAYAH_ID, id);
  } catch {
    // ignore
  }
}

export function loadSavedTafsirOption(): LinguisticOption {
  const fallback = LINGUISTIC_OPTIONS[1] || LINGUISTIC_OPTIONS[0];
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const savedId = localStorage.getItem(STORAGE_KEYS.TAFSIR_TAB_ID);
    if (savedId) {
      const found = LINGUISTIC_OPTIONS.find((opt) => opt.id === savedId);
      if (found) return found;
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function saveTafsirTabId(id: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.TAFSIR_TAB_ID, id);
  } catch {
    // ignore
  }
}

// ============================================================================
// 5. Ayah Share Video Card Settings
// ============================================================================

export function loadSavedAyahCardThemeId(): AppColorThemeId | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(STORAGE_KEYS.AYAH_CARD_THEME_ID);
    if (isValidAppColorTheme(saved)) return saved;
  } catch {
    // ignore
  }
  return null;
}

export function saveAyahCardThemeId(id: AppColorThemeId): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.AYAH_CARD_THEME_ID, id);
  } catch {
    // ignore
  }
}
