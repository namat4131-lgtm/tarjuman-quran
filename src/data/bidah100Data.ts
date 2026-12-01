import { BIDAH_100_PART_1 } from './bidah100Part1';
import { BIDAH_100_PART_2 } from './bidah100Part2';
import {
  BidahItem,
  BidahUserState,
  sanitizeBidahItem
} from './sunnahBidahTypes';

export const INITIAL_BIDAH_100: BidahItem[] = [
  ...BIDAH_100_PART_1,
  ...BIDAH_100_PART_2
].map(sanitizeBidahItem);

export const BIDAH_ITEMS_STORAGE_KEY = 'ruh_bidah_100_items_v1';
export const BIDAH_USER_STORAGE_KEY = 'ruh_bidah_100_user_state_v1';

export function loadBidahItems(): BidahItem[] {
  if (typeof window === 'undefined') return INITIAL_BIDAH_100;
  try {
    const raw = localStorage.getItem(BIDAH_ITEMS_STORAGE_KEY);
    if (!raw) return INITIAL_BIDAH_100;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(sanitizeBidahItem);
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_BIDAH_100;
}

export function saveBidahItems(items: BidahItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      BIDAH_ITEMS_STORAGE_KEY,
      JSON.stringify(items.map(sanitizeBidahItem))
    );
  } catch {
    // ignore quota errors
  }
}

export function resetBidahItems(): BidahItem[] {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(BIDAH_ITEMS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return INITIAL_BIDAH_100;
}

export const DEFAULT_BIDAH_USER_STATE: BidahUserState = {
  readIds: [],
  favoriteIds: []
};

export function loadBidahUserState(): BidahUserState {
  if (typeof window === 'undefined') return DEFAULT_BIDAH_USER_STATE;
  try {
    const raw = localStorage.getItem(BIDAH_USER_STORAGE_KEY);
    if (!raw) return DEFAULT_BIDAH_USER_STATE;
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : []
    };
  } catch {
    return DEFAULT_BIDAH_USER_STATE;
  }
}

export function saveBidahUserState(state: BidahUserState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BIDAH_USER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}
