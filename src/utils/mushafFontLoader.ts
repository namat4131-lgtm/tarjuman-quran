import { useEffect, useState } from 'react';

export const MUSHAF_PRIMARY_FONT_FAMILY = 'KFGQPC Uthmanic Script HAFS';
const MUSHAF_LEGACY_FONT_FAMILY = 'UthmanicHafs';
const MUSHAF_FONT_URL = '/fonts/UthmanicHafs1Ver18.woff2';
const MUSHAF_FONT_CACHE_NAME = 'tarjuman-mushaf-fonts-v2';

export const MUSHAF_KFGQPC_FONT_STACK =
  "'KFGQPC Uthmanic Script HAFS', 'UthmanicHafs', 'Amiri Quran', 'Scheherazade New', 'Amiri', 'Noto Naskh Arabic', serif";

/**
 * Clear Arabic fallback font stack used before or if KFGQPC fails to load,
 * preserving every Uthmani letter, diacritic, and stop sign intact.
 */
export const MUSHAF_FAST_FALLBACK_FONT =
  "'Amiri Quran', 'Scheherazade New', 'Amiri', 'Noto Naskh Arabic', 'Cairo', serif";

let isFontLoaded = false;
let preloadPromise: Promise<boolean> | null = null;
const listeners = new Set<(ready: boolean) => void>();

function notifyListeners(ready: boolean): void {
  if (ready === isFontLoaded) return;
  isFontLoaded = ready;
  listeners.forEach((cb) => {
    try {
      cb(ready);
    } catch {
      // ignore subscriber errors
    }
  });
}

function checkFontLoadedSync(): boolean {
  if (isFontLoaded) return true;
  if (typeof document === 'undefined' || !document.fonts) return false;
  try {
    if (
      document.fonts.check(`400 24px "${MUSHAF_PRIMARY_FONT_FAMILY}"`) ||
      document.fonts.check(`400 24px "${MUSHAF_LEGACY_FONT_FAMILY}"`)
    ) {
      isFontLoaded = true;
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/**
 * Preload & cache the official KFGQPC Uthmanic Script HAFS (v18) font once
 * from the locally bundled KFGQPC WOFF2 asset (/fonts/UthmanicHafs1Ver18.woff2).
 */
export function preloadMushafFont(): Promise<boolean> {
  if (checkFontLoadedSync()) {
    return Promise.resolve(true);
  }
  if (preloadPromise) {
    return preloadPromise;
  }

  preloadPromise = (async (): Promise<boolean> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    // 1. Warm Cache API in the background so subsequent visits never re-download the font file
    try {
      if ('caches' in window && window.caches) {
        const cache = await window.caches.open(MUSHAF_FONT_CACHE_NAME);
        const existing = await cache.match(MUSHAF_FONT_URL);
        if (!existing) {
          const resp = await fetch(MUSHAF_FONT_URL, { cache: 'force-cache' });
          if (resp.ok) {
            await cache.put(MUSHAF_FONT_URL, resp.clone());
          }
        }
      }
    } catch {
      // ignore Cache API errors in restricted contexts
    }

    // 2. Trigger FontFace load for KFGQPC Uthmanic Script HAFS + legacy alias and notify listeners
    try {
      if (document.fonts && typeof document.fonts.load === 'function') {
        const [kfgqpcFaces, legacyFaces] = await Promise.all([
          document.fonts.load(`400 24px "${MUSHAF_PRIMARY_FONT_FAMILY}"`, 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'),
          document.fonts.load(`400 24px "${MUSHAF_LEGACY_FONT_FAMILY}"`, 'بِسْمِ ٱللَّهِ')
        ]);
        if (
          kfgqpcFaces.length > 0 ||
          legacyFaces.length > 0 ||
          document.fonts.check(`400 24px "${MUSHAF_PRIMARY_FONT_FAMILY}"`) ||
          document.fonts.check(`400 24px "${MUSHAF_LEGACY_FONT_FAMILY}"`)
        ) {
          notifyListeners(true);
          return true;
        }
      }
    } catch {
      // ignore and fall back cleanly to clear Arabic fallback stack without breaking characters
    }

    return isFontLoaded;
  })();

  return preloadPromise;
}

/**
 * React hook that starts KFGQPC Mushaf font preloading immediately and returns whether it is ready.
 * While `false`, callers render readable Tanzil text immediately using MUSHAF_FAST_FALLBACK_FONT;
 * once `true`, text swaps seamlessly to KFGQPC Uthmanic Script HAFS with zero blank delay.
 */
export function useMushafFontReady(): boolean {
  const [ready, setReady] = useState<boolean>(() => checkFontLoadedSync());

  useEffect(() => {
    if (checkFontLoadedSync()) {
      setReady(true);
      return;
    }
    const listener = (isReady: boolean) => setReady(isReady);
    listeners.add(listener);
    void preloadMushafFont().then((loaded) => {
      if (loaded) setReady(true);
    });
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return ready;
}
