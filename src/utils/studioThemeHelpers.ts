/**
 * Helpers for Design Studio:
 * 1. Reciter live search with simple Arabic normalization (diacritics + hamza unification).
 * 2. Image file validation (handles empty MIME types from Android WebView pickers).
 * 3. Image compression to data URL (for persistent custom background, never blob: URL).
 * 4. Canvas pixel color palette extraction for «استيراد سمة من الهاتف».
 * 5. Persistence for custom background (IndexedDB + localStorage fallback)
 *    and imported theme palette (localStorage).
 */

export const IMPORTED_STUDIO_THEME_ID = 'imported-phone-theme';
export const IMPORTED_STUDIO_THEME_STORAGE_KEY = 'tarjuman_studio_imported_theme_v1';
export const STUDIO_BG_BRIGHTNESS_STORAGE_KEY = 'tarjuman_studio_bg_brightness_v1';
export const DEFAULT_STUDIO_BG_BRIGHTNESS_PCT = 50;
const STUDIO_BG_FALLBACK_LS_KEY = 'tarjuman_studio_custom_bg_v1';
const STUDIO_ASSETS_DB_NAME = 'tarjuman_studio_assets_v1';
const STUDIO_ASSETS_STORE_NAME = 'assets';
const STUDIO_BG_ASSET_KEY = 'custom_background';
const MAX_BG_DIMENSION = 1600;
const MAX_LS_BG_CHARS = 2_400_000;

export type PersistedStudioBackground =
  | {
      kind: 'image';
      dataUrl: string;
      fileName: string;
      mimeType?: string;
      updatedAt: number;
    }
  | {
      kind: 'video';
      blob: Blob;
      fileName: string;
      mimeType: string;
      updatedAt: number;
    };

export interface BackgroundBrightnessOverlay {
  brightnessPct: number;
  overlayAlpha: number;
  overlayColor: string;
}

/**
 * ONE shared formula for background brightness/dimming used identically across:
 * 1) Live image preview
 * 2) Live video preview scrim
 * 3) Exported PNG card
 * 4) Exported MP4/WebM video
 *
 * At 100%: fully bright (overlayAlpha = 0).
 * At 50%: balanced dimming for crisp Quran text (overlayAlpha = 0.45).
 * At 0%: dark scrim for maximum contrast (overlayAlpha = 0.90).
 */
export function computeBackgroundBrightnessOverlay(
  rawBrightnessPct?: number
): BackgroundBrightnessOverlay {
  const num =
    typeof rawBrightnessPct === 'number' && Number.isFinite(rawBrightnessPct)
      ? rawBrightnessPct
      : DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
  const brightnessPct = Math.max(0, Math.min(100, Math.round(num)));
  const overlayAlpha = Number((((100 - brightnessPct) / 100) * 0.9).toFixed(4));
  return {
    brightnessPct,
    overlayAlpha,
    overlayColor: `rgba(10, 9, 8, ${overlayAlpha})`
  };
}

export function loadSavedStudioBgBrightness(): number {
  try {
    const raw = localStorage.getItem(STUDIO_BG_BRIGHTNESS_STORAGE_KEY);
    if (raw === null) return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
    return Math.max(0, Math.min(100, Math.round(parsed)));
  } catch {
    return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
  }
}

export function saveStudioBgBrightness(pct: number): void {
  try {
    const safe = Math.max(0, Math.min(100, Math.round(pct)));
    localStorage.setItem(STUDIO_BG_BRIGHTNESS_STORAGE_KEY, String(safe));
  } catch {
    // ignore
  }
}

export interface ImportedStudioTheme {
  id: string;
  labelAr: string;
  cardTop: string;
  cardBottom: string;
  accentHex: string;
  swatchHex: string;
  swatches: string[];
  sourceName: string;
  createdAt: number;
}

/**
 * Simple Arabic normalization for reciter search:
 * strips tashkeel/diacritics & tatweel, unifies hamza forms, taa marbuta, and alif maqsura.
 */
export function normalizeReciterQuery(text: string): string {
  return (text || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Filters reciters list live using partial normalized match on name (or optional englishName).
 * An empty query returns the original list in its exact original order.
 */
export function filterRecitersList<T extends { name: string; englishName?: string }>(
  reciters: T[],
  query: string
): T[] {
  const norm = normalizeReciterQuery(query);
  if (!norm) return reciters;
  return reciters.filter((r) => {
    const normAr = normalizeReciterQuery(r.name);
    if (normAr.includes(norm)) return true;
    if (r.englishName && normalizeReciterQuery(r.englishName).includes(norm)) return true;
    return false;
  });
}

/**
 * Validates image file selection even when Android WebView provides an empty MIME type.
 */
export function isAcceptedImageFile(file: { type?: string; name?: string } | null | undefined): boolean {
  if (!file) return false;
  const mime = (file.type || '').trim().toLowerCase();
  if (mime.startsWith('image/')) return true;
  if (!mime || mime === 'application/octet-stream') {
    return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name || '');
  }
  return false;
}

/**
 * Classifies a picked background file as 'image', 'video', or null.
 * Handles empty/generic MIME types emitted by Android WebView file pickers.
 */
export function isAcceptedBackgroundMediaFile(
  file: { type?: string; name?: string } | null | undefined
): 'image' | 'video' | null {
  if (!file) return null;
  const mime = (file.type || '').trim().toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';
  if (!mime || mime === 'application/octet-stream') {
    const name = file.name || '';
    if (/\.(mp4|webm|mov|m4v|3gp|mkv|ogv)$/i.test(name)) return 'video';
    if (/\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(name)) return 'image';
  }
  return null;
}

/**
 * Converts RGB bytes (0..255) to lowercase `#rrggbb`.
 */
function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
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
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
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
    Math.round(hue2rgb(hn - 1 / 3) * 255)
  ];
}

function clampColorLuminance(
  rgb: [number, number, number],
  minL: number,
  maxL: number,
  maxS = 0.78
): [number, number, number] {
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  const nextL = Math.max(minL, Math.min(maxL, l));
  const nextS = Math.min(maxS, s);
  return hslToRgb(h, nextS, nextL);
}

/**
 * Extracts a high-contrast Quran-card palette from raw RGBA pixel data.
 * Ensures `cardTop` and `cardBottom` stay dark enough for crisp light Uthmani text
 * while `accentHex` stays luminous and readable.
 */
export function extractThemePaletteFromPixels(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number,
  sourceName = 'سمة مستوردة'
): ImportedStudioTheme {
  const buckets = new Map<string, { r: number; g: number; b: number; weight: number }>();
  const totalPixels = Math.max(0, Math.min(Math.floor(rgba.length / 4), width * height));
  const step = Math.max(1, Math.floor(totalPixels / 4096));

  for (let i = 0; i < totalPixels; i += step) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const a = rgba[idx + 3];
    if (a < 140) continue;

    // Quantize to 24-level buckets (step ~11) to group near-identical tones cleanly
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const [, s, l] = rgbToHsl(r, g, b);
    // Favor saturated mid-tones slightly so vibrant hues aren't drowned by gray borders
    const weight = 0.6 + s * 1.4 + (l > 0.12 && l < 0.88 ? 0.5 : 0);
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r * weight;
      existing.g += g * weight;
      existing.b += b * weight;
      existing.weight += weight;
    } else {
      buckets.set(key, { r: r * weight, g: g * weight, b: b * weight, weight });
    }
  }

  const ranked = Array.from(buckets.values())
    .map((b) => ({
      rgb: [b.r / b.weight, b.g / b.weight, b.b / b.weight] as [number, number, number],
      weight: b.weight
    }))
    .sort((a, b) => b.weight - a.weight);

  // Pick up to 5 distinct representative colors
  const distinct: Array<[number, number, number]> = [];
  for (const item of ranked) {
    const isFar = distinct.every((c) => {
      const dr = c[0] - item.rgb[0];
      const dg = c[1] - item.rgb[1];
      const db = c[2] - item.rgb[2];
      return Math.sqrt(dr * dr + dg * dg + db * db) >= 48;
    });
    if (isFar) {
      distinct.push(item.rgb);
      if (distinct.length >= 5) break;
    }
  }

  if (!distinct.length) {
    distinct.push([24, 58, 48], [12, 30, 26], [212, 175, 55]);
  }

  const primary = distinct[0];
  const secondary = distinct[1] || [
    Math.max(0, primary[0] * 0.68),
    Math.max(0, primary[1] * 0.68),
    Math.max(0, primary[2] * 0.68)
  ];

  // Choose the most vibrant swatch for the gold/highlight accent
  const accentSource = distinct
    .slice()
    .sort((a, b) => {
      const [, sa, la] = rgbToHsl(a[0], a[1], a[2]);
      const [, sb, lb] = rgbToHsl(b[0], b[1], b[2]);
      const scoreA = sa * 1.6 + (la > 0.25 && la < 0.85 ? 0.6 : 0);
      const scoreB = sb * 1.6 + (lb > 0.25 && lb < 0.85 ? 0.6 : 0);
      return scoreB - scoreA;
    })[0];

  const topRgb = clampColorLuminance(primary, 0.14, 0.30, 0.62);
  const bottomRgb = clampColorLuminance(secondary, 0.06, 0.17, 0.68);
  const swatchRgb = clampColorLuminance(primary, 0.24, 0.48, 0.72);
  const accentRgb = clampColorLuminance(accentSource, 0.56, 0.78, 0.85);

  // Build readable swatch preview strip from the image's raw distinct colors + derived tones
  const swatches = Array.from(
    new Set([
      ...distinct.map((c) => rgbToHex(c[0], c[1], c[2])),
      rgbToHex(topRgb[0], topRgb[1], topRgb[2]),
      rgbToHex(accentRgb[0], accentRgb[1], accentRgb[2])
    ])
  ).slice(0, 5);

  return {
    id: IMPORTED_STUDIO_THEME_ID,
    labelAr: 'سمة مستوردة',
    cardTop: rgbToHex(topRgb[0], topRgb[1], topRgb[2]),
    cardBottom: rgbToHex(bottomRgb[0], bottomRgb[1], bottomRgb[2]),
    swatchHex: rgbToHex(swatchRgb[0], swatchRgb[1], swatchRgb[2]),
    accentHex: rgbToHex(accentRgb[0], accentRgb[1], accentRgb[2]),
    swatches,
    sourceName,
    createdAt: Date.now()
  };
}

/**
 * Draws an HTMLImageElement onto a small offscreen canvas (<=96x96) and extracts a card palette.
 */
export function extractThemePaletteFromImage(
  img: HTMLImageElement,
  sourceName = 'سمة مستوردة'
): ImportedStudioTheme {
  const natW = img.naturalWidth || img.width || 64;
  const natH = img.naturalHeight || img.height || 64;
  const scale = Math.min(1, 96 / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return extractThemePaletteFromPixels([], 0, 0, sourceName);
  }
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  return extractThemePaletteFromPixels(imageData.data, w, h, sourceName);
}

/**
 * Compresses an HTMLImageElement into a persistent JPEG data URL (max dimension 1600px).
 * Never returns an ephemeral blob: URL.
 */
export function compressImageToDataUrl(
  img: HTMLImageElement,
  maxDimension = MAX_BG_DIMENSION,
  quality = 0.82
): string {
  const natW = img.naturalWidth || img.width || 1080;
  const natH = img.naturalHeight || img.height || 1920;
  const scale = Math.min(1, maxDimension / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#091522';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  try {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {
    // fall through to JPEG
  }
  return canvas.toDataURL('image/jpeg', quality);
}

function openStudioAssetsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(STUDIO_ASSETS_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STUDIO_ASSETS_STORE_NAME)) {
          db.createObjectStore(STUDIO_ASSETS_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Persists custom studio background (compressed data URL + file name) in IndexedDB
 * with localStorage fallback so it survives app restarts.
 */
export async function savePersistedStudioBackground(
  dataUrl: string,
  fileName: string
): Promise<boolean> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return false;
  const record: PersistedStudioBackground = {
    kind: 'image',
    dataUrl,
    fileName: fileName || 'صورة خلفية',
    mimeType: dataUrl.slice(5, dataUrl.indexOf(';')) || 'image/jpeg',
    updatedAt: Date.now()
  };

  const db = await openStudioAssetsDb();
  if (db) {
    const idbOk = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STUDIO_ASSETS_STORE_NAME, 'readwrite');
        tx.objectStore(STUDIO_ASSETS_STORE_NAME).put(record, STUDIO_BG_ASSET_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    try {
      db.close();
    } catch {
      // ignore
    }
    if (idbOk) {
      // Clean any older localStorage fallback copy to avoid duplicating large strings
      try {
        localStorage.removeItem(STUDIO_BG_FALLBACK_LS_KEY);
      } catch {
        // ignore
      }
      return true;
    }
  }

  try {
    if (dataUrl.length <= MAX_LS_BG_CHARS) {
      localStorage.setItem(STUDIO_BG_FALLBACK_LS_KEY, JSON.stringify(record));
      return true;
    }
  } catch {
    // ignore quota errors
  }
  return false;
}

/**
 * Persists a custom studio video background strictly as a Blob inside IndexedDB
 * (never inside localStorage and never as a temporary blob: URL).
 */
export async function savePersistedStudioBackgroundVideo(
  blob: Blob,
  fileName: string,
  mimeType?: string
): Promise<boolean> {
  if (!blob || blob.size <= 0) return false;
  const record: PersistedStudioBackground = {
    kind: 'video',
    blob,
    fileName: fileName || 'فيديو خلفية',
    mimeType: (mimeType || blob.type || 'video/mp4').split(';')[0].trim() || 'video/mp4',
    updatedAt: Date.now()
  };

  const db = await openStudioAssetsDb();
  if (!db) return false;
  const idbOk = await new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STUDIO_ASSETS_STORE_NAME, 'readwrite');
      tx.objectStore(STUDIO_ASSETS_STORE_NAME).put(record, STUDIO_BG_ASSET_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
  try {
    db.close();
  } catch {
    // ignore
  }
  if (idbOk) {
    try {
      localStorage.removeItem(STUDIO_BG_FALLBACK_LS_KEY);
    } catch {
      // ignore
    }
  }
  return idbOk;
}

/**
 * Loads the persisted custom studio background (image data URL or video Blob) if stored.
 */
export async function loadPersistedStudioBackground(): Promise<PersistedStudioBackground | null> {
  const db = await openStudioAssetsDb();
  if (db) {
    const record = await new Promise<PersistedStudioBackground | null>((resolve) => {
      try {
        const tx = db.transaction(STUDIO_ASSETS_STORE_NAME, 'readonly');
        const req = tx.objectStore(STUDIO_ASSETS_STORE_NAME).get(STUDIO_BG_ASSET_KEY);
        req.onsuccess = () => {
          const val = req.result as Record<string, unknown> | undefined;
          if (!val) {
            resolve(null);
            return;
          }
          if (val.kind === 'video' && val.blob instanceof Blob && val.blob.size > 0) {
            resolve({
              kind: 'video',
              blob: val.blob,
              fileName: typeof val.fileName === 'string' ? val.fileName : 'فيديو خلفية',
              mimeType:
                typeof val.mimeType === 'string' && val.mimeType
                  ? val.mimeType
                  : val.blob.type || 'video/mp4',
              updatedAt: typeof val.updatedAt === 'number' ? val.updatedAt : Date.now()
            });
            return;
          }
          if (typeof val.dataUrl === 'string' && val.dataUrl.startsWith('data:image/')) {
            resolve({
              kind: 'image',
              dataUrl: val.dataUrl,
              fileName: typeof val.fileName === 'string' ? val.fileName : 'صورة خلفية',
              mimeType: typeof val.mimeType === 'string' ? val.mimeType : undefined,
              updatedAt: typeof val.updatedAt === 'number' ? val.updatedAt : Date.now()
            });
            return;
          }
          resolve(null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    try {
      db.close();
    } catch {
      // ignore
    }
    if (record) return record;
  }

  try {
    const raw = localStorage.getItem(STUDIO_BG_FALLBACK_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<{
      dataUrl: string;
      fileName: string;
      mimeType?: string;
      updatedAt: number;
    }>;
    if (parsed && typeof parsed.dataUrl === 'string' && parsed.dataUrl.startsWith('data:image/')) {
      return {
        kind: 'image',
        dataUrl: parsed.dataUrl,
        fileName: typeof parsed.fileName === 'string' ? parsed.fileName : 'صورة خلفية',
        mimeType: parsed.mimeType,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now()
      };
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Clears the persisted custom studio background from IndexedDB and localStorage.
 */
export async function clearPersistedStudioBackground(): Promise<void> {
  const db = await openStudioAssetsDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STUDIO_ASSETS_STORE_NAME, 'readwrite');
        tx.objectStore(STUDIO_ASSETS_STORE_NAME).delete(STUDIO_BG_ASSET_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
    try {
      db.close();
    } catch {
      // ignore
    }
  }
  try {
    localStorage.removeItem(STUDIO_BG_FALLBACK_LS_KEY);
  } catch {
    // ignore
  }
}

/**
 * Persists an imported phone theme palette in localStorage.
 */
export function saveImportedStudioTheme(theme: ImportedStudioTheme): boolean {
  try {
    localStorage.setItem(IMPORTED_STUDIO_THEME_STORAGE_KEY, JSON.stringify(theme));
    return true;
  } catch {
    return false;
  }
}

/**
 * Restores the persisted imported phone theme palette from localStorage.
 */
export function loadImportedStudioTheme(): ImportedStudioTheme | null {
  try {
    const raw = localStorage.getItem(IMPORTED_STUDIO_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ImportedStudioTheme>;
    if (
      parsed &&
      typeof parsed.cardTop === 'string' &&
      typeof parsed.cardBottom === 'string' &&
      typeof parsed.accentHex === 'string'
    ) {
      return {
        id: IMPORTED_STUDIO_THEME_ID,
        labelAr: typeof parsed.labelAr === 'string' ? parsed.labelAr : 'سمة مستوردة',
        cardTop: parsed.cardTop,
        cardBottom: parsed.cardBottom,
        swatchHex: typeof parsed.swatchHex === 'string' ? parsed.swatchHex : parsed.cardTop,
        accentHex: parsed.accentHex,
        swatches: Array.isArray(parsed.swatches)
          ? parsed.swatches.filter((s): s is string => typeof s === 'string')
          : [parsed.cardTop, parsed.cardBottom, parsed.accentHex],
        sourceName: typeof parsed.sourceName === 'string' ? parsed.sourceName : 'سمة مستوردة',
        createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now()
      };
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Removes the persisted imported phone theme palette from localStorage.
 */
export function clearImportedStudioTheme(): void {
  try {
    localStorage.removeItem(IMPORTED_STUDIO_THEME_STORAGE_KEY);
  } catch {
    // ignore
  }
}
