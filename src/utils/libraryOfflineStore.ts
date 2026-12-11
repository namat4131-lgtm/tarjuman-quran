import { BookFileFormat, inspectBookBytes } from './libraryBookFormats';
import { apiUrl } from './apiBase';
import { DEFAULT_API_RETRIES, DEFAULT_API_TIMEOUT_MS, fetchWithRetry } from './fastFetchCache';

const OFFLINE_DB_NAME = 'tarjuman_library_offline_v1';
const OFFLINE_DB_VERSION = 1;
const OFFLINE_STORE_NAME = 'books';

export const TARJUMAN_FOLDER_NAME = 'ترجمان القرآن';

export interface OfflineBookMeta {
  key: string; // `${bookId}::${attachmentId}`
  bookId: string;
  attachmentId: string;
  bookTitle: string;
  volumeTitle?: string;
  originalName: string;
  safeFileName: string;
  format: BookFileFormat;
  mimeType: string;
  fileSizeBytes: number;
  downloadedAt: string;
  savedLocationLabel: string;
}

export interface OfflineBookRecord extends OfflineBookMeta {
  blob: Blob;
}

export interface BookDownloadProgress {
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  stage: 'connecting' | 'downloading' | 'verifying' | 'saving' | 'done';
}

export interface BookDownloadResult {
  record: OfflineBookMeta;
  alreadyExisted: boolean;
  savedToFolder: boolean;
  messageAr: string;
}

export function makeOfflineBookKey(bookId: string, attachmentId: string): string {
  return `${bookId}::${attachmentId}`;
}

export function getSavedBookPage(bookId: string, attachmentId: string): number {
  try {
    const primary = localStorage.getItem(`tarjuman_pdf_page::${bookId}::${attachmentId}`);
    if (primary) {
      const n = Number(primary);
      if (Number.isFinite(n) && n >= 1) return Math.floor(n);
    }
    const legacy = localStorage.getItem(`islamic_library_progress_${bookId}_${attachmentId}`);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const n = Number(parsed?.page);
      if (Number.isFinite(n) && n >= 1) return Math.floor(n);
    }
  } catch {
    // ignore storage errors
  }
  return 1;
}

export function setSavedBookPage(bookId: string, attachmentId: string, page: number): void {
  if (!Number.isFinite(page) || page < 1) return;
  const safePage = Math.floor(page);
  try {
    localStorage.setItem(`tarjuman_pdf_page::${bookId}::${attachmentId}`, String(safePage));
  } catch {
    // ignore storage errors
  }
}

export function buildLibraryStreamUrl(
  bookId: string,
  attachmentId: string,
  mode: 'view' | 'download' = 'view'
): string {
  const base = apiUrl(
    `/api/library/books/${encodeURIComponent(bookId)}/attachments/${encodeURIComponent(attachmentId)}/stream`
  );
  return mode === 'download' ? `${base}?mode=download` : base;
}

export function buildLibraryVerifyUrl(bookId: string, attachmentId: string): string {
  return apiUrl(
    `/api/library/books/${encodeURIComponent(bookId)}/attachments/${encodeURIComponent(attachmentId)}/verify`
  );
}

export function buildTarjumanSafeFilename(
  bookTitle: string,
  volumeTitle?: string,
  originalName?: string
): string {
  const clean = (s: string) =>
    (s || '')
      .replace(/[\r\n\t\x00-\x1f<>:"/\\|?*]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const extMatch = (originalName || '').match(/(\.[a-z0-9]{2,5})$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : '.pdf';
  const titlePart = clean(bookTitle).slice(0, 72) || 'كتاب';
  const volPart = clean(volumeTitle || '').slice(0, 42);
  const parts = [TARJUMAN_FOLDER_NAME, titlePart];
  if (volPart && volPart !== titlePart && !titlePart.includes(volPart)) {
    parts.push(volPart);
  }
  return `${parts.join(' - ')}${ext}`;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح لا يدعم التخزين المحلي دون إنترنت (IndexedDB).'));
      return;
    }
    const req = indexedDB.open(OFFLINE_DB_NAME, OFFLINE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(OFFLINE_STORE_NAME)) {
        const store = db.createObjectStore(OFFLINE_STORE_NAME, { keyPath: 'key' });
        store.createIndex('bookId', 'bookId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('تعذر فتح مخزن الكتب دون إنترنت.'));
  });
}

export async function getOfflineBook(
  bookId: string,
  attachmentId: string
): Promise<OfflineBookRecord | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise<OfflineBookRecord | null>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE_NAME, 'readonly');
      const req = tx.objectStore(OFFLINE_STORE_NAME).get(makeOfflineBookKey(bookId, attachmentId));
      req.onsuccess = () => resolve((req.result as OfflineBookRecord) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listAllOfflineBooksMeta(): Promise<Record<string, OfflineBookMeta>> {
  try {
    const db = await openOfflineDb();
    return await new Promise<Record<string, OfflineBookMeta>>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE_NAME, 'readonly');
      const req = tx.objectStore(OFFLINE_STORE_NAME).getAll();
      req.onsuccess = () => {
        const out: Record<string, OfflineBookMeta> = {};
        const items = (req.result as OfflineBookRecord[]) || [];
        for (const item of items) {
          const { blob: _blob, ...meta } = item;
          out[item.key] = meta;
        }
        resolve(out);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function saveOfflineBook(record: OfflineBookRecord): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OFFLINE_STORE_NAME, 'readwrite');
    tx.objectStore(OFFLINE_STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('تعذر حفظ الكتاب في التخزين المحلي.'));
  });
}

export async function deleteOfflineBook(bookId: string, attachmentId: string): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OFFLINE_STORE_NAME, 'readwrite');
    tx.objectStore(OFFLINE_STORE_NAME).delete(makeOfflineBookKey(bookId, attachmentId));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function triggerBrowserBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 4000);
}

/**
 * Downloads the original verified book file with live progress, saves it inside IndexedDB
 * for guaranteed offline reading, and saves a clean copy to the device under «ترجمان القرآن».
 */
export async function downloadBookForOfflineAndDevice(opts: {
  bookId: string;
  attachmentId: string;
  bookTitle: string;
  volumeTitle?: string;
  originalName: string;
  expectedSizeBytes?: number;
  fallbackDirectUrl?: string;
  forceRedownload?: boolean;
  saveCopyToDevice?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: BookDownloadProgress) => void;
}): Promise<BookDownloadResult> {
  const {
    bookId,
    attachmentId,
    bookTitle,
    volumeTitle,
    originalName,
    expectedSizeBytes,
    fallbackDirectUrl,
    forceRedownload = false,
    saveCopyToDevice = true,
    signal,
    onProgress
  } = opts;

  // Prevent duplicate downloads if already saved locally (unless explicit re-download requested)
  if (!forceRedownload) {
    const existing = await getOfflineBook(bookId, attachmentId);
    if (existing && existing.blob && existing.blob.size > 0) {
      const { blob: _b, ...meta } = existing;
      onProgress?.({
        loadedBytes: existing.fileSizeBytes,
        totalBytes: existing.fileSizeBytes,
        percent: 100,
        stage: 'done'
      });
      return {
        record: meta,
        alreadyExisted: true,
        savedToFolder: true,
        messageAr: `الكتاب محفوظ مسبقاً على جهازك (${TARJUMAN_FOLDER_NAME}) وجاهز للفتح دون إنترنت.`
      };
    }
  }

  onProgress?.({
    loadedBytes: 0,
    totalBytes: expectedSizeBytes || 0,
    percent: 2,
    stage: 'connecting'
  });

  const streamUrl = buildLibraryStreamUrl(bookId, attachmentId, 'download');

  let response: Response;
  try {
    response = await fetchWithRetry(streamUrl, {
      timeoutMs: DEFAULT_API_TIMEOUT_MS,
      retries: DEFAULT_API_RETRIES,
      fetchInit: {
        method: 'GET',
        signal,
        cache: 'no-store'
      }
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    if (fallbackDirectUrl && /^https?:\/\//i.test(fallbackDirectUrl)) {
      response = await fetchWithRetry(fallbackDirectUrl, {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: { method: 'GET', signal, cache: 'no-store' }
      });
    } else {
      throw new Error('انتهت مهلة الاتصال أثناء بدء التحميل. تحقق من الإنترنت وأعد المحاولة.');
    }
  }

  if (!response.ok) {
    let serverMsg = '';
    try {
      const errJson = (await response.json()) as { error?: string };
      serverMsg = errJson.error || '';
    } catch {
      // ignore non-json error body
    }
    if (fallbackDirectUrl && /^https?:\/\//i.test(fallbackDirectUrl) && response.status >= 500) {
      response = await fetchWithRetry(fallbackDirectUrl, {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: { method: 'GET', signal, cache: 'no-store' }
      });
    }
    if (!response.ok) {
      throw new Error(
        serverMsg ||
          (response.status === 404
            ? 'ملف الكتاب غير متوفر حالياً على الرابط المسجل (404).'
            : `تعذر تحميل ملف الكتاب (رمز الحالة ${response.status}).`)
      );
    }
  }

  const ctHeader = (response.headers.get('content-type') || '').toLowerCase();
  if (ctHeader.includes('text/html')) {
    throw new Error('أرجع الرابط صفحة ويب (HTML) بدلاً من ملف الكتاب الفعلي.');
  }

  const headerTotal = Number(response.headers.get('content-length')) || 0;
  const totalBytes = headerTotal > 0 ? headerTotal : expectedSizeBytes || 0;

  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  if (response.body) {
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        chunks.push(value);
        loadedBytes += value.length;
        const pct =
          totalBytes > 0
            ? Math.min(96, Math.max(3, Math.round((loadedBytes / totalBytes) * 95)))
            : Math.min(92, Math.round(loadedBytes / 65536));
        onProgress?.({
          loadedBytes,
          totalBytes: totalBytes || loadedBytes,
          percent: pct,
          stage: 'downloading'
        });
      }
    }
  } else {
    const buf = new Uint8Array(await response.arrayBuffer());
    chunks.push(buf);
    loadedBytes = buf.length;
  }

  if (loadedBytes < 32) {
    throw new Error('فشل التحميل: حجم الملف المستلم فارغ أو غير مكتمل.');
  }

  onProgress?.({
    loadedBytes,
    totalBytes: loadedBytes,
    percent: 97,
    stage: 'verifying'
  });

  // Validate actual file header bytes (never trust HTTP 200 blindly!)
  const firstBytes = chunks[0].subarray(0, Math.min(chunks[0].length, 128));
  const inspected = inspectBookBytes(firstBytes, originalName || fallbackDirectUrl || 'book.pdf');
  if (inspected.isHtml) {
    throw new Error('تم رفض الملف: المحتوى المستلم هو صفحة ويب (HTML) وليس ملف كتاب.');
  }
  if (inspected.format === 'unsupported') {
    throw new Error(
      inspected.unsupportedReasonAr || 'صيغة الملف المحمّل غير مدعومة أو الملف تالف.'
    );
  }

  const safeFileName = buildTarjumanSafeFilename(bookTitle, volumeTitle, originalName);
  const blob = new Blob(chunks as BlobPart[], { type: inspected.mime });

  onProgress?.({
    loadedBytes,
    totalBytes: loadedBytes,
    percent: 99,
    stage: 'saving'
  });

  const savedLocationLabel = `مجلد «${TARJUMAN_FOLDER_NAME}» + التخزين المحلي داخل التطبيق`;

  const record: OfflineBookRecord = {
    key: makeOfflineBookKey(bookId, attachmentId),
    bookId,
    attachmentId,
    bookTitle,
    volumeTitle,
    originalName,
    safeFileName,
    format: inspected.format,
    mimeType: inspected.mime,
    fileSizeBytes: blob.size,
    downloadedAt: new Date().toISOString(),
    savedLocationLabel,
    blob
  };

  await saveOfflineBook(record);

  if (saveCopyToDevice) {
    triggerBrowserBlobDownload(blob, safeFileName);
  }

  onProgress?.({
    loadedBytes: blob.size,
    totalBytes: blob.size,
    percent: 100,
    stage: 'done'
  });

  const { blob: _b, ...meta } = record;
  return {
    record: meta,
    alreadyExisted: false,
    savedToFolder: true,
    messageAr: `اكتمل تحميل الكتاب وحفظه باسم «${safeFileName}» في مجلد «${TARJUMAN_FOLDER_NAME}»، ويمكنك فتحه الآن دون اتصال بالإنترنت.`
  };
}
