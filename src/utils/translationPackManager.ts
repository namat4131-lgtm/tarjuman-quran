export type TranslationLangCode =
  | 'en'
  | 'es'
  | 'fr'
  | 'ru'
  | 'zh'
  | 'id'
  | 'ur'
  | 'tr'
  | 'ku'
  | 'sv';

export interface TranslationCatalogEntry {
  code: TranslationLangCode;
  nameAr: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
  /** Official QuranEnc.com translation key (e.g., english_rwwad) */
  translationKey: string;
  /** Exact version issued by QuranEnc.com */
  version: string;
  /** Last update date as published by QuranEnc.com (DD/MM/YYYY) */
  lastUpdate: string;
  editionTitle: string;
  translatorAr: string;
  publisherAr: string;
  /** Direct browse page on QuranEnc.com */
  browseUrl: string;
  /** Terms & Policies URL */
  licenseUrl: string;
  licenseLabelAr: string;
  /** Whether the verified pack is available for on-demand download */
  enabled: boolean;
  /** Self-hosted standalone pack URL (/translations/<code>.json). Never bundled in JS! */
  sourceUrl?: string;
  sourceLabelAr: string;
  /** Exact verified JSON pack file size in bytes */
  estimatedBytes: number;
  /** Honest reason shown to the user when enabled === false */
  disabledReasonAr?: string;
}

export interface StoredTranslationPack {
  code: TranslationLangCode;
  translationKey: string;
  version: string;
  downloadedAt: number;
  sizeBytes: number;
  ayahCount: number;
  /** Flat array of 6,236 unmodified ayah translation strings in standard Mushaf order (1:1 .. 114:6) */
  verses: string[];
}

export interface StoredTranslationMeta {
  code: TranslationLangCode;
  translationKey?: string;
  version?: string;
  downloadedAt: number;
  sizeBytes: number;
  ayahCount: number;
}

const QURANENC_TERMS_URL = 'https://quranenc.com/en/home';
const QURANENC_LICENSE_LABEL_AR =
  'شروط وسياسات QuranEnc.com (يُسمح بالتنزيل وإعادة النشر دون تعديل أو إضافة أو حذف، مع الإشارة للناشر والمصدر ورقم الإصدار، والتحديث لأحدث إصدار، ودون إعلانات غير لائقة)';

/**
 * Single source of truth for all 10 QuranEnc.com licensed translation packs.
 * - ZERO translation text is bundled inside the application JS bundle.
 * - Each language is served as its own standalone JSON pack under /translations/<code>.json
 *   and downloaded to the user's device (IndexedDB) strictly on demand.
 * - Exact translation text is preserved verbatim (NO modification, addition, or deletion)
 *   per QuranEnc.com Terms and Policies.
 */
export const VERIFIED_TRANSLATION_CATALOG: readonly TranslationCatalogEntry[] = [
  {
    code: 'en',
    nameAr: 'الإنجليزية',
    nativeName: 'English',
    direction: 'ltr',
    translationKey: 'english_rwwad',
    version: '1.0.22',
    lastUpdate: '09/12/2026',
    editionTitle: 'الترجمة الإنجليزية - مركز رواد الترجمة',
    translatorAr:
      'فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com',
    publisherAr: 'Rowwad Translation Center · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/english_rwwad',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/en.json',
    sourceLabelAr: 'QuranEnc.com — english_rwwad (v1.0.22)',
    estimatedBytes: 851730
  },
  {
    code: 'es',
    nameAr: 'الإسبانية',
    nativeName: 'Español',
    direction: 'ltr',
    translationKey: 'spanish_garcia',
    version: '1.0.2',
    lastUpdate: '26/02/2026',
    editionTitle: 'الترجمة الإسبانية (أمريكا اللاتينية) - عيسى غارسيا',
    translatorAr: 'محمد عيسى غارسيا (Muhammad Isa Garcia)',
    publisherAr: 'Muhammad Isa Garcia · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/spanish_garcia',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/es.json',
    sourceLabelAr: 'QuranEnc.com — spanish_garcia (v1.0.2)',
    estimatedBytes: 940811
  },
  {
    code: 'fr',
    nameAr: 'الفرنسية',
    nativeName: 'Français',
    direction: 'ltr',
    translationKey: 'french_rashid',
    version: '1.0.3',
    lastUpdate: '21/06/2026',
    editionTitle: 'الترجمة الفرنسية - رشيد معاش',
    translatorAr: 'رشيد معاش (Rachid Maach)',
    publisherAr: 'Rachid Maach · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/french_rashid',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/fr.json',
    sourceLabelAr: 'QuranEnc.com — french_rashid (v1.0.3)',
    estimatedBytes: 1021291
  },
  {
    code: 'ru',
    nameAr: 'الروسية',
    nativeName: 'Русский',
    direction: 'ltr',
    translationKey: 'russian_rwwad',
    version: '1.0.1',
    lastUpdate: '29/03/2026',
    editionTitle: 'الترجمة الروسية - مركز رواد الترجمة',
    translatorAr:
      'فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com',
    publisherAr: 'Rowwad Translation Center · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/russian_rwwad',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/ru.json',
    sourceLabelAr: 'QuranEnc.com — russian_rwwad (v1.0.1)',
    estimatedBytes: 1432203
  },
  {
    code: 'zh',
    nameAr: 'الصينية',
    nativeName: '中文',
    direction: 'ltr',
    translationKey: 'chinese_suliman',
    version: '1.0.8',
    lastUpdate: '09/10/2025',
    editionTitle: 'الترجمة الصينية - محمد سليمان',
    translatorAr: 'محمد مكين، مراجعة محمد سليمان وآخرين من المختصين',
    publisherAr: 'Muhammad Makeen / Muhammad Sulaiman · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/chinese_suliman',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/zh.json',
    sourceLabelAr: 'QuranEnc.com — chinese_suliman (v1.0.8)',
    estimatedBytes: 763128
  },
  {
    code: 'id',
    nameAr: 'الإندونيسية',
    nativeName: 'Bahasa Indonesia',
    direction: 'ltr',
    translationKey: 'indonesian_affairs',
    version: '1.0.1',
    lastUpdate: '23/06/2025',
    editionTitle: 'الترجمة الإندونيسية - وزارة الشؤون الدينية',
    translatorAr: 'وزارة الشؤون الدينية الإندونيسية (بإشراف مركز رواد الترجمة)',
    publisherAr: 'Indonesian Ministry of Religious Affairs · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/indonesian_affairs',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/id.json',
    sourceLabelAr: 'QuranEnc.com — indonesian_affairs (v1.0.1)',
    estimatedBytes: 1104291
  },
  {
    code: 'ur',
    nameAr: 'الأردية',
    nativeName: 'اردو',
    direction: 'rtl',
    translationKey: 'urdu_junagarhi',
    version: '1.1.3',
    lastUpdate: '13/08/2025',
    editionTitle: 'الترجمة الأردية - محمد جوناكرهي',
    translatorAr: 'محمد إبراهيم جوناكري (بإشراف مركز رواد الترجمة)',
    publisherAr: 'Muhammad Ibrahim Junagarhi · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/urdu_junagarhi',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/ur.json',
    sourceLabelAr: 'QuranEnc.com — urdu_junagarhi (v1.1.3)',
    estimatedBytes: 1459199
  },
  {
    code: 'tr',
    nameAr: 'التركية',
    nativeName: 'Türkçe',
    direction: 'ltr',
    translationKey: 'turkish_rwwad',
    version: '1.0.4',
    lastUpdate: '28/09/2025',
    editionTitle: 'الترجمة التركية - مركز رواد الترجمة',
    translatorAr:
      'فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com',
    publisherAr: 'Rowwad Translation Center · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/turkish_rwwad',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/tr.json',
    sourceLabelAr: 'QuranEnc.com — turkish_rwwad (v1.0.4)',
    estimatedBytes: 894946
  },
  {
    code: 'ku',
    nameAr: 'الكردية السورانية',
    nativeName: 'کوردی (سۆرانی)',
    direction: 'rtl',
    translationKey: 'kurdish_bamoki',
    version: '1.1.1',
    lastUpdate: '16/02/2023',
    editionTitle: 'الترجمة الكردية - محمد صالح باموكي',
    translatorAr: 'محمد صالح باموكي (بإشراف مركز رواد الترجمة)',
    publisherAr: 'Muhammad Salih Bamoki · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/kurdish_bamoki',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/ku.json',
    sourceLabelAr: 'QuranEnc.com — kurdish_bamoki (v1.1.1)',
    estimatedBytes: 1660192
  },
  {
    code: 'sv',
    nameAr: 'السويدية',
    nativeName: 'Svenska',
    direction: 'ltr',
    translationKey: 'swedish_rwwad',
    version: '1.0.2',
    lastUpdate: '28/06/2026',
    editionTitle: 'الترجمة السويدية - رواد الترجمة',
    translatorAr:
      'فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com',
    publisherAr: 'Rowwad Translation Center · المصدر: QuranEnc.com',
    browseUrl: 'https://quranenc.com/en/browse/swedish_rwwad',
    licenseUrl: QURANENC_TERMS_URL,
    licenseLabelAr: QURANENC_LICENSE_LABEL_AR,
    enabled: true,
    sourceUrl: '/translations/sv.json',
    sourceLabelAr: 'QuranEnc.com — swedish_rwwad (v1.0.2)',
    estimatedBytes: 866473
  }
];

/**
 * Exact ayah counts for all 114 surahs (total 6,236) used to map surah:ayah -> flat 0-based index
 * inside locally stored translation packs without bundling any Quran text.
 */
const SURAH_AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
  135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11,
  11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25,
  22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6,
  3, 5, 4, 5, 6
];

const SURAH_OFFSETS: number[] = (() => {
  const arr: number[] = [];
  let sum = 0;
  for (const c of SURAH_AYAH_COUNTS) {
    arr.push(sum);
    sum += c;
  }
  return arr;
})();

const DB_NAME = 'tarjuman_translation_packs_v1';
const DB_VERSION = 1;
const STORE_NAME = 'packs';
const SELECTED_LANG_KEY = 'tarjuman_studio_translation_lang_v1';

const memoryCache = new Map<TranslationLangCode, StoredTranslationPack>();

export function getTranslationCatalogEntry(
  code: TranslationLangCode | string | null | undefined
): TranslationCatalogEntry | undefined {
  return VERIFIED_TRANSLATION_CATALOG.find((item) => item.code === code);
}

export function formatPackSizeMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function loadSelectedTranslationLang(): TranslationLangCode | 'none' {
  try {
    const raw = localStorage.getItem(SELECTED_LANG_KEY);
    if (raw === 'none') return 'none';
    const entry = getTranslationCatalogEntry(raw);
    if (entry && entry.enabled) return entry.code;
  } catch {
    // ignore
  }
  return 'none';
}

export function saveSelectedTranslationLang(code: TranslationLangCode | 'none'): void {
  try {
    localStorage.setItem(SELECTED_LANG_KEY, code);
  } catch {
    // ignore
  }
}

export function getGlobalAyahIndex(surahNumber: number, ayahNumber: number): number {
  const sIdx = Math.max(0, Math.min(113, Math.floor(surahNumber) - 1));
  const maxAyah = SURAH_AYAH_COUNTS[sIdx] || 1;
  const aIdx = Math.max(0, Math.min(maxAyah - 1, Math.floor(ayahNumber) - 1));
  return SURAH_OFFSETS[sIdx] + aIdx;
}

/**
 * Legacy helper retained solely for external compatibility.
 * QuranEnc.com translation packs are NEVER passed through this helper because
 * QuranEnc.com Terms & Policies forbid any modification, addition, or deletion.
 */
export function cleanVerifiedTranslationText(raw: string): string {
  if (!raw) return '';
  let s = raw;
  for (let pass = 0; pass < 5; pass++) {
    const next = s.replace(/<sup\b[^>]*>(?:(?!<sup\b).)*?<\/sup>/gis, '');
    if (next === s) break;
    s = next;
  }
  s = s.replace(/<sup\b[^<]*?\d+>\d+<\/sup>/gi, '');
  s = s.replace(/<sup\b[^>]*>/gi, '');
  s = s.replace(/\d+>\d+<\/sup>/gi, '');
  s = s.replace(/<\/sup>/gi, '');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&quot;/g, '"');
  s = s.replace(/&#39;|&apos;/g, "'");
  s = s.replace(/&amp;/g, '&');
  s = s.replace(/&lt;/g, '<');
  s = s.replace(/&gt;/g, '>');
  s = s.replace(/&nbsp;/g, ' ');
  s = s.replace(/\s+([,.;:!?)])/g, '$1');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function openPacksDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح الحالي لا يدعم التخزين المحلي IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'code' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('تعذر فتح قاعدة التخزين المحلي'));
  });
}

export async function listInstalledTranslationPacks(): Promise<
  Record<string, StoredTranslationMeta>
> {
  const result: Record<string, StoredTranslationMeta> = {};
  try {
    const db = await openPacksDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result || []) as StoredTranslationPack[];
        for (const item of items) {
          if (item && item.code && Array.isArray(item.verses) && item.verses.length === 6236) {
            result[item.code] = {
              code: item.code,
              translationKey: item.translationKey,
              version: item.version,
              downloadedAt: item.downloadedAt,
              sizeBytes: item.sizeBytes,
              ayahCount: item.ayahCount
            };
          }
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    });
  } catch {
    // ignore storage read errors gracefully
  }
  return result;
}

export async function getInstalledTranslationPack(
  code: TranslationLangCode
): Promise<StoredTranslationPack | null> {
  if (memoryCache.has(code)) {
    return memoryCache.get(code)!;
  }
  try {
    const db = await openPacksDb();
    const pack = await new Promise<StoredTranslationPack | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(code);
      req.onsuccess = () => resolve((req.result as StoredTranslationPack) || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    });
    if (pack && Array.isArray(pack.verses) && pack.verses.length === 6236) {
      memoryCache.set(code, pack);
      return pack;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function getAyahTranslationFromInstalledPack(
  code: TranslationLangCode,
  surahNumber: number,
  ayahNumber: number
): Promise<string | null> {
  const entry = getTranslationCatalogEntry(code);
  if (!entry || !entry.enabled) return null;
  const pack = await getInstalledTranslationPack(code);
  if (!pack) return null;
  const idx = getGlobalAyahIndex(surahNumber, ayahNumber);
  return pack.verses[idx] ?? '';
}

export async function deleteTranslationPack(code: TranslationLangCode): Promise<void> {
  memoryCache.delete(code);
  const db = await openPacksDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(code);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

/**
 * Downloads the standalone 6,236-ayah QuranEnc.com translation pack from
 * /translations/<code>.json into the user's device (IndexedDB) for offline use.
 * Preserves the exact translation text verbatim (no modification, addition, or deletion).
 */
export async function downloadTranslationPack(
  code: TranslationLangCode,
  options?: {
    signal?: AbortSignal;
    onProgress?: (pct: number, loadedBytes: number, totalBytes: number) => void;
  }
): Promise<StoredTranslationPack> {
  const entry = getTranslationCatalogEntry(code);
  if (!entry || !entry.enabled || !entry.sourceUrl) {
    throw new Error(entry?.disabledReasonAr || 'هذه اللغة غير مفعّلة للتحميل حالياً');
  }

  const res = await fetch(entry.sourceUrl, {
    signal: options?.signal,
    cache: 'no-cache'
  });

  if (!res.ok) {
    throw new Error(`تعذّر تنزيل ملف الترجمة (HTTP ${res.status})`);
  }

  const headerTotal = Number(res.headers.get('content-length')) || 0;
  const totalBytes = headerTotal > 0 ? headerTotal : entry.estimatedBytes;

  let rawJsonText = '';
  let loadedBytes = 0;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    const parts: string[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        loadedBytes += value.byteLength;
        parts.push(decoder.decode(value, { stream: true }));
        if (options?.onProgress && totalBytes > 0) {
          options.onProgress(
            Math.min(92, Math.round((loadedBytes / totalBytes) * 92)),
            loadedBytes,
            totalBytes
          );
        }
      }
    }
    parts.push(decoder.decode());
    rawJsonText = parts.join('');
  } else {
    rawJsonText = await res.text();
    loadedBytes = new TextEncoder().encode(rawJsonText).byteLength;
  }

  if (options?.onProgress) {
    options.onProgress(95, loadedBytes, totalBytes || loadedBytes);
  }

  const parsed = JSON.parse(rawJsonText) as {
    code?: string;
    key?: string;
    version?: string;
    ayahCount?: number;
    verses?: unknown[];
  };
  const rawVerses = Array.isArray(parsed?.verses) ? parsed.verses : [];
  if (rawVerses.length !== 6236) {
    throw new Error('ملف الترجمة المُنزّل غير مكتمل (لا يطابق 6,236 آية)');
  }

  // Store verbatim strings without altering, adding, or deleting any word or footnote marker.
  const verses: string[] = rawVerses.map((v) => (typeof v === 'string' ? v : String(v ?? '')));
  const storedSizeBytes = loadedBytes > 0 ? loadedBytes : entry.estimatedBytes;

  const pack: StoredTranslationPack = {
    code,
    translationKey: parsed.key || entry.translationKey,
    version: parsed.version || entry.version,
    downloadedAt: Date.now(),
    sizeBytes: storedSizeBytes,
    ayahCount: verses.length,
    verses
  };

  const db = await openPacksDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(pack);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });

  memoryCache.set(code, pack);
  if (options?.onProgress) {
    options.onProgress(100, loadedBytes, totalBytes || loadedBytes);
  }
  return pack;
}
