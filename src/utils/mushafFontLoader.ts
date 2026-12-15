import { useEffect, useState } from 'react';

export const MUSHAF_PRIMARY_FONT_FAMILY = 'KFGQPC HAFS Uthmanic Script';
const MUSHAF_COMPAT_FONT_FAMILY = 'KFGQPC Uthmanic Script HAFS';
const MUSHAF_FONT_URL = '/fonts/UthmanicHafs-v-3.0.ttf';
const MUSHAF_FONT_CACHE_NAME = 'tarjuman-kfgqpc-hafs-v3';

export const MUSHAF_KFGQPC_FONT_STACK =
  "'KFGQPC HAFS Uthmanic Script', 'KFGQPC Uthmanic Script HAFS', 'UthmanicHafs', 'Amiri Quran', 'Scheherazade New', 'Amiri', serif";

export const MUSHAF_FAST_FALLBACK_FONT =
  "'Amiri Quran', 'Scheherazade New', 'Amiri', 'Noto Naskh Arabic', serif";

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
      document.fonts.check(`400 26px "${MUSHAF_PRIMARY_FONT_FAMILY}"`) ||
      document.fonts.check(`400 26px "${MUSHAF_COMPAT_FONT_FAMILY}"`)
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
 * Preload & cache the unmodified KFGQPC HAFS Uthmanic Script font (UthmanicHafs-v-3.0.ttf)
 * bundled in @quran.ws/text@0.1.0.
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

    try {
      if (document.fonts && typeof document.fonts.load === 'function') {
        const sample = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
        const [primaryFaces, compatFaces] = await Promise.all([
          document.fonts.load(`400 26px "${MUSHAF_PRIMARY_FONT_FAMILY}"`, sample),
          document.fonts.load(`400 26px "${MUSHAF_COMPAT_FONT_FAMILY}"`, sample)
        ]);
        if (
          primaryFaces.length > 0 ||
          compatFaces.length > 0 ||
          document.fonts.check(`400 26px "${MUSHAF_PRIMARY_FONT_FAMILY}"`) ||
          document.fonts.check(`400 26px "${MUSHAF_COMPAT_FONT_FAMILY}"`)
        ) {
          notifyListeners(true);
          return true;
        }
      }
    } catch {
      // ignore and fall back cleanly
    }

    return isFontLoaded;
  })();

  return preloadPromise;
}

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
