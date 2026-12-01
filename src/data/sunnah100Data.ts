import { SUNNAH_100_PART_1 } from './sunnah100Part1';
import { SUNNAH_100_PART_2 } from './sunnah100Part2';
import {
  SunnahItem,
  SunnahUserState,
  sanitizeSunnahItem
} from './sunnahBidahTypes';

export const INITIAL_SUNNAH_100: SunnahItem[] = [
  ...SUNNAH_100_PART_1,
  ...SUNNAH_100_PART_2
].map(sanitizeSunnahItem);

export const SUNNAH_ITEMS_STORAGE_KEY = 'ruh_sunnah_100_items_v1';
export const SUNNAH_USER_STORAGE_KEY = 'ruh_sunnah_100_user_state_v1';

export function loadSunnahItems(): SunnahItem[] {
  if (typeof window === 'undefined') return INITIAL_SUNNAH_100;
  try {
    const raw = localStorage.getItem(SUNNAH_ITEMS_STORAGE_KEY);
    if (!raw) return INITIAL_SUNNAH_100;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(sanitizeSunnahItem);
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SUNNAH_100;
}

export function saveSunnahItems(items: SunnahItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      SUNNAH_ITEMS_STORAGE_KEY,
      JSON.stringify(items.map(sanitizeSunnahItem))
    );
  } catch {
    // ignore quota errors
  }
}

export function resetSunnahItems(): SunnahItem[] {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(SUNNAH_ITEMS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return INITIAL_SUNNAH_100;
}

export const DEFAULT_SUNNAH_USER_STATE: SunnahUserState = {
  readIds: [],
  favoriteIds: [],
  appliedLog: {},
  dailySunnahId: null,
  dailyReminderEnabled: true
};

export function loadSunnahUserState(): SunnahUserState {
  if (typeof window === 'undefined') return DEFAULT_SUNNAH_USER_STATE;
  try {
    const raw = localStorage.getItem(SUNNAH_USER_STORAGE_KEY);
    if (!raw) return DEFAULT_SUNNAH_USER_STATE;
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      appliedLog:
        parsed.appliedLog && typeof parsed.appliedLog === 'object'
          ? parsed.appliedLog
          : {},
      dailySunnahId:
        typeof parsed.dailySunnahId === 'string' ? parsed.dailySunnahId : null,
      dailyReminderEnabled:
        typeof parsed.dailyReminderEnabled === 'boolean'
          ? parsed.dailyReminderEnabled
          : true
    };
  } catch {
    return DEFAULT_SUNNAH_USER_STATE;
  }
}

export function saveSunnahUserState(state: SunnahUserState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SUNNAH_USER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getSuggestedDailySunnah(
  items: SunnahItem[],
  pinnedId: string | null
): SunnahItem | null {
  const published = items.filter((item) => item.status === 'published');
  if (published.length === 0) return null;
  if (pinnedId) {
    const found = published.find((item) => item.id === pinnedId);
    if (found) return found;
  }
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return published[dayOfYear % published.length];
}
