import { LiveChapterSummary, LiveHadithEntry } from '../data/hadithEncyclopediaTypes';

const DB_NAME = 'tarjuman_hadith_offline_v1';
const DB_VERSION = 1;
const STORE_BOOKS = 'downloadedBooks';
const STORE_RECENT = 'recentHadiths';
const MAX_RECENT_ITEMS = 40;

export interface OfflineBookPayload {
  bookId: string;
  bookTitleAr: string;
  edition: string;
  sourceName: string;
  sourceLicense: string;
  downloadedAt: string;
  sizeBytes: number;
  chapters: LiveChapterSummary[];
  hadiths: LiveHadithEntry[];
}

export interface OfflineBookMeta {
  bookId: string;
  bookTitleAr: string;
  edition: string;
  sourceName: string;
  sourceLicense: string;
  downloadedAt: string;
  sizeBytes: number;
  chapterCount: number;
  hadithCount: number;
}

export interface RecentCachedHadith extends LiveHadithEntry {
  cachedAt: number;
  cacheKey: string;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB غير متاح في هذا المتصفح.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BOOKS)) {
        db.createObjectStore(STORE_BOOKS, { keyPath: 'bookId' });
      }
      if (!db.objectStoreNames.contains(STORE_RECENT)) {
        const recentStore = db.createObjectStore(STORE_RECENT, { keyPath: 'cacheKey' });
        recentStore.createIndex('cachedAt', 'cachedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('تعذّر فتح قاعدة البيانات المحلية.'));
  });
}

export async function saveOfflineBook(payload: OfflineBookPayload): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKS, 'readwrite');
    tx.objectStore(STORE_BOOKS).put(payload);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('تعذّر حفظ الكتاب للاستخدام دون إنترنت.'));
    };
  });
}

export async function getOfflineBook(bookId: string): Promise<OfflineBookPayload | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BOOKS, 'readonly');
      const req = tx.objectStore(STORE_BOOKS).get(bookId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as OfflineBookPayload) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function listOfflineBooksMeta(): Promise<OfflineBookMeta[]> {
  if (!isIndexedDbAvailable()) return [];
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BOOKS, 'readonly');
      const req = tx.objectStore(STORE_BOOKS).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result as OfflineBookPayload[]) || [];
        resolve(
          rows.map((b) => ({
            bookId: b.bookId,
            bookTitleAr: b.bookTitleAr,
            edition: b.edition,
            sourceName: b.sourceName,
            sourceLicense: b.sourceLicense,
            downloadedAt: b.downloadedAt,
            sizeBytes: b.sizeBytes,
            chapterCount: b.chapters?.length || 0,
            hadithCount: b.hadiths?.length || 0
          }))
        );
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function deleteOfflineBook(bookId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKS, 'readwrite');
    tx.objectStore(STORE_BOOKS).delete(bookId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('تعذّر حذف النسخة المحفوظة.'));
    };
  });
}

export async function putRecentCachedHadith(entry: LiveHadithEntry): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECENT, 'readwrite');
      const store = tx.objectStore(STORE_RECENT);
      const cacheKey = `${entry.bookId}:${entry.idInBook}`;
      const record: RecentCachedHadith = {
        ...entry,
        cacheKey,
        cachedAt: Date.now()
      };
      store.put(record);

      // Enforce bounded LRU eviction (max MAX_RECENT_ITEMS)
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const items = ((allReq.result as RecentCachedHadith[]) || []).sort(
          (a, b) => b.cachedAt - a.cachedAt
        );
        if (items.length > MAX_RECENT_ITEMS) {
          for (const stale of items.slice(MAX_RECENT_ITEMS)) {
            store.delete(stale.cacheKey);
          }
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // non-fatal cache error
  }
}

export async function getRecentCachedHadiths(): Promise<RecentCachedHadith[]> {
  if (!isIndexedDbAvailable()) return [];
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RECENT, 'readonly');
      const req = tx.objectStore(STORE_RECENT).getAll();
      req.onsuccess = () => {
        db.close();
        const items = ((req.result as RecentCachedHadith[]) || []).sort(
          (a, b) => b.cachedAt - a.cachedAt
        );
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function clearRecentCachedHadiths(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECENT, 'readwrite');
      tx.objectStore(STORE_RECENT).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
}

export function formatBytesArabic(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 ك.ب';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} م.ب`;
  return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
}
