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
  editionTitle: string;
  translatorAr: string;
  publisherAr: string;
  /** Whether a verified KFGQPC edition is available ayah-by-ayah via direct CORS browser download */
  enabled: boolean;
  /** Official self-hosted pack URL (e.g., /translations/<code>.json) extracted strictly from verified qurancomplex.gov.sa files. Never bundled in JS! */
  resourceId?: number;
  sourceUrl?: string;
  sourceLabelAr: string;
  /** Verified remote JSON payload size in bytes measured against the live endpoint */
  estimatedBytes: number;
  /** Honest reason shown to the user when enabled === false */
  disabledReasonAr?: string;
}

export interface StoredTranslationPack {
  code: TranslationLangCode;
  resourceId: number;
  downloadedAt: number;
  sizeBytes: number;
  ayahCount: number;
  /** Flat array of 6,236 cleaned ayah translation strings in standard Mushaf order (1:1 .. 114:6) */
  verses: string[];
}

export interface StoredTranslationMeta {
  code: TranslationLangCode;
  downloadedAt: number;
  sizeBytes: number;
  ayahCount: number;
}

/**
 * Single source of truth for the 10 requested translation languages.
 * Strict policy:
 * - Only editions published/adopted by King Fahd Glorious Quran Printing Complex (مجمع الملك فهد لطباعة المصحف الشريف).
 * - ZERO translation text is bundled inside the application package or source code.
 * - Direct browser CORS download on user demand only (saved locally in IndexedDB for offline use).
 * - Languages lacking a verified ayah-by-ayah KFGQPC digital text over a direct CORS API remain disabled with an honest explanation.
 */
export const VERIFIED_TRANSLATION_CATALOG: readonly TranslationCatalogEntry[] = [
  {
    code: 'en',
    nameAr: 'الإنجليزية',
    nativeName: 'English',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/english_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'es',
    nameAr: 'الإسبانية',
    nativeName: 'Español',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/spanish_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): مسار spanish_nqt.pdf القديم يعود 404، وصفحة /isdarat-translations/ تحوّل إلى الرئيسية، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'fr',
    nameAr: 'الفرنسية',
    nativeName: 'Français',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/french_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'ru',
    nameAr: 'الروسية',
    nativeName: 'Русский',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/russian_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'zh',
    nameAr: 'الصينية',
    nativeName: '中文',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/chinese-nqt-1.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): مسار chinese-nqt-1.pdf القديم يعود 404، وصفحة /isdarat-translations/ تحوّل إلى الرئيسية، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'id',
    nameAr: 'الإندونيسية',
    nativeName: 'Bahasa Indonesia',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/indonesian_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502). أُزيل مصدر api.quran.com التزاماً بقصر المصادر على المجمع الرسمي فقط.',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): مسار indonesian_nqt.pdf يعود 404، وصفحة /isdarat-translations/ تحوّل للرئيسية. أُزيل الاعتماد السابق على api.quran.com التزاماً بحصر المصدر في بوابة المجمع الرسمية فقط.'
  },
  {
    code: 'ur',
    nameAr: 'الأردية',
    nativeName: 'اردو',
    direction: 'rtl',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/urdu_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'tr',
    nameAr: 'التركية',
    nativeName: 'Türkçe',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/turkish_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'ku',
    nameAr: 'الكردية السورانية',
    nativeName: 'کوردی (سۆرانی)',
    direction: 'rtl',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/kurdish_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
  },
  {
    code: 'sv',
    nameAr: 'السويدية',
    nativeName: 'Svenska',
    direction: 'ltr',
    editionTitle: 'غير متاحة حالياً على البوابة الرسمية للمجمع',
    translatorAr: '—',
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف (qurancomplex.gov.sa)',
    enabled: false,
    sourceLabelAr:
      'qurancomplex.gov.sa: /isdarat-translations/ يُحوّل للرئيسية (308→200)، مسار wp-content/uploads/isdarat/translations/swedish_nqt.pdf يعود 404، وepub.qurancomplex.gov.sa لا يُحلّ (502).',
    estimatedBytes: 0,
    disabledReasonAr:
      'غير متوفرة رقمياً حالياً على البوابة الرسمية لمجمع الملك فهد (qurancomplex.gov.sa): صفحة /isdarat-translations/ تحوّل إلى الرئيسية، مسار PDF القديم يعود 404، ونطاق epub.qurancomplex.gov.sa غير متاح، ولم تُستبدل بأي مصدر غير رسمي.'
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
 * Strips nested `<sup foot_note=...>...</sup >` markers cleanly, including malformed nested
 * footnote markup observed in resource 134 (Indonesian King Fahad Quran Complex).
 */
export function cleanVerifiedTranslationText(raw: string): string {
  if (!raw) return '';
  let s = raw;
  // Iteratively peel nested <sup ...>...</sup> tags
  for (let pass = 0; pass < 5; pass++) {
    const next = s.replace(/<sup\b[^>]*>(?:(?!<sup\b).)*?<\/sup>/gis, '');
    if (next === s) break;
    s = next;
  }
  // Handle malformed nested Indonesian KFGQPC markup like `<sup foot_note=682<sup ...>2</sup>2>1</sup>`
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
          if (item && item.code && Array.isArray(item.verses) && item.verses.length > 0) {
            result[item.code] = {
              code: item.code,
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
    if (pack && Array.isArray(pack.verses) && pack.verses.length >= 6236) {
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
  return pack.verses[idx] || '';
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
 * Downloads the full 6,236-ayah verified translation pack DIRECTLY from the official
 * CORS-enabled endpoint into the user's device (IndexedDB) for offline use.
 * Zero proxy, zero bundling in app package.
 */
export async function downloadTranslationPack(
  code: TranslationLangCode,
  options?: {
    signal?: AbortSignal;
    onProgress?: (pct: number, loadedBytes: number, totalBytes: number) => void;
  }
): Promise<StoredTranslationPack> {
  const entry = getTranslationCatalogEntry(code);
  if (!entry || !entry.enabled || !entry.sourceUrl || !entry.resourceId) {
    throw new Error(entry?.disabledReasonAr || 'هذه اللغة غير مفعّلة للتحميل حالياً');
  }

  const res = await fetch(entry.sourceUrl, {
    signal: options?.signal,
    mode: 'cors',
    credentials: 'omit'
  });

  if (!res.ok) {
    throw new Error(`تعذّر تنزيل الترجمة مباشرة من المصدر الرسمي (HTTP ${res.status})`);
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
    loadedBytes = rawJsonText.length;
  }

  if (options?.onProgress) {
    options.onProgress(95, loadedBytes, totalBytes || loadedBytes);
  }

  const parsed = JSON.parse(rawJsonText);
  const rawList: unknown[] = Array.isArray(parsed?.translations) ? parsed.translations : [];
  if (rawList.length < 6236) {
    throw new Error('ملف الترجمة المُنزّل غير مكتمل — أعد المحاولة');
  }

  const verses: string[] = new Array(rawList.length);
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] as { text?: string };
    verses[i] = cleanVerifiedTranslationText(typeof item?.text === 'string' ? item.text : '');
    // Yield periodically on weak phones during text sanitization
    if (i > 0 && i % 1500 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const storedSizeBytes = new TextEncoder().encode(JSON.stringify(verses)).byteLength;
  const pack: StoredTranslationPack = {
    code,
    resourceId: entry.resourceId,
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
