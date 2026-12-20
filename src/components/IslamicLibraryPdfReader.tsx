import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  ArrowRight,
  ZoomIn,
  ZoomOut,
  ChevronRight,
  ChevronLeft,
  Search,
  Download,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  WifiOff,
  RefreshCw,
  X
} from 'lucide-react';
import { normalizeLibraryArabic, formatFileSizeArabic } from '../data/islamicLibraryTypes';
import {
  BookFileFormat,
  EpubBookPage,
  ImageBookPage,
  detectBookFormatByName,
  formatLabelArabic,
  inspectBookBytes,
  parseEpubToPages,
  parseImageSeriesToPages
} from '../utils/libraryBookFormats';
import {
  BookDownloadProgress,
  OfflineBookMeta,
  TARJUMAN_FOLDER_NAME,
  buildLibraryStreamUrl,
  buildLibraryVerifyUrl,
  downloadBookForOfflineAndDevice,
  getOfflineBook,
  getSavedBookPage,
  setSavedBookPage
} from '../utils/libraryOfflineStore';

import { apiUrl } from '../utils/apiBase';
import { DEFAULT_API_RETRIES, DEFAULT_API_TIMEOUT_MS, fetchWithRetry } from '../utils/fastFetchCache';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PDFJS_ASSETS_BASE =
  typeof window !== 'undefined'
    ? new URL(`${import.meta.env.BASE_URL || '/'}pdfjs/`, window.location.href).href
    : `${import.meta.env.BASE_URL || '/'}pdfjs/`;
const PDFJS_COMMON_OPTIONS = {
  cMapUrl: `${PDFJS_ASSETS_BASE}cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${PDFJS_ASSETS_BASE}standard_fonts/`,
  wasmUrl: `${PDFJS_ASSETS_BASE}wasm/`,
  iccUrl: `${PDFJS_ASSETS_BASE}iccs/`,
  useSystemFonts: true
} as const;

const DOCUMENT_LOAD_TIMEOUT_MS = DEFAULT_API_TIMEOUT_MS;

export interface IslamicLibraryPdfReaderProps {
  bookId: string;
  pdfId: string;
  title: string;
  bookTitle?: string;
  volumeTitle?: string;
  originalName?: string;
  fileSizeBytes?: number;
  pdfUrl: string;
  initialPage?: number;
  theme: 'dark' | 'light';
  onClose: () => void;
  onPageSaved?: (bookId: string, pdfId: string, page: number, totalPages: number) => void;
  onOfflineStatusChanged?: (meta: OfflineBookMeta) => void;
}

interface SearchMatch {
  page: number;
  snippet: string;
}

const READER_THEME_KEY = 'tarjuman_book_reader_theme_v1';

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchPdfBytesWithProgress(
  url: string,
  signal: AbortSignal,
  expectedSizeBytes: number | undefined,
  onProgress: (percent: number, loadedBytes: number) => void
): Promise<Uint8Array> {
  let response: Response;
  try {
    response = await fetchWithRetry(url, {
      timeoutMs: DEFAULT_API_TIMEOUT_MS,
      retries: DEFAULT_API_RETRIES,
      fetchInit: {
        method: 'GET',
        signal,
        cache: 'no-store'
      }
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new Error('انتهت مهلة الاتصال بمصدر الكتاب. تحقق من الإنترنت وأعد المحاولة.');
  }

  if (!response.ok) {
    let serverErr = '';
    try {
      const json = (await response.json()) as { error?: string };
      serverErr = json.error || '';
    } catch {
      // ignore non-json error
    }
    throw new Error(
      serverErr ||
        (response.status === 404
          ? 'ملف الكتاب غير متوفر حالياً على الرابط المسجل (404).'
          : `تعذر جلب ملف الكتاب من الخادم (رمز الحالة ${response.status}).`)
    );
  }

  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html')) {
    throw new Error('أرجع مصدر الكتاب صفحة ويب (HTML) بدلاً من ملف PDF.');
  }

  const headerLen = Number(response.headers.get('content-length')) || 0;
  const totalBytes = headerLen > 0 ? headerLen : expectedSizeBytes || 0;

  if (!response.body) {
    const arr = new Uint8Array(await response.arrayBuffer());
    onProgress(95, arr.length);
    return arr;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  try {
    while (true) {
      if (signal.aborted) {
        reader.cancel().catch(() => {});
        throw new DOMException('Aborted', 'AbortError');
      }
      const chunkResult = await withTimeout(
        reader.read(),
        DEFAULT_API_TIMEOUT_MS,
        'توقف تدفق بيانات الكتاب بسبب بطء أو انقطاع الاتصال. أعد المحاولة.'
      );
      if (chunkResult.done) break;
      if (chunkResult.value && chunkResult.value.length > 0) {
        chunks.push(chunkResult.value);
        loaded += chunkResult.value.length;
        const pct =
          totalBytes > 0
            ? Math.min(96, Math.max(4, Math.round((loaded / totalBytes) * 95)))
            : Math.min(92, Math.max(8, Math.round(loaded / 65536)));
        onProgress(pct, loaded);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }
  return combined;
}

function getInitialReaderTheme(appTheme: 'dark' | 'light'): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(READER_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return appTheme;
}

export const IslamicLibraryPdfReader: React.FC<IslamicLibraryPdfReaderProps> = ({
  bookId,
  pdfId,
  title,
  bookTitle,
  volumeTitle,
  originalName,
  fileSizeBytes,
  pdfUrl,
  initialPage,
  theme,
  onClose,
  onPageSaved,
  onOfflineStatusChanged
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const lastRenderedPageRef = useRef<number | null>(null);
  const serverSaveTimerRef = useRef<number | null>(null);
  const imagePagesRef = useRef<ImageBookPage[]>([]);
  const downloadAbortRef = useRef<AbortController | null>(null);

  // Keep volatile callback & initial props in refs so parent re-renders NEVER trigger a document reload loop
  const onPageSavedRef = useRef(onPageSaved);
  onPageSavedRef.current = onPageSaved;
  const onOfflineStatusChangedRef = useRef(onOfflineStatusChanged);
  onOfflineStatusChangedRef.current = onOfflineStatusChanged;
  const initialPageRef = useRef(initialPage);
  const fileSizeBytesRef = useRef(fileSizeBytes);
  fileSizeBytesRef.current = fileSizeBytes;
  const titleRef = useRef(title);
  titleRef.current = title;

  const [readerTheme, setReaderTheme] = useState<'dark' | 'light'>(() =>
    getInitialReaderTheme(theme)
  );
  const isLight = readerTheme === 'light';

  const [chromeVisible, setChromeVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [detectedFormat, setDetectedFormat] = useState<BookFileFormat>(() =>
    detectBookFormatByName(originalName || pdfUrl).format
  );
  const [openedFromOffline, setOpenedFromOffline] = useState(false);
  const [offlineMeta, setOfflineMeta] = useState<OfflineBookMeta | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [docVersion, setDocVersion] = useState(0);
  const [viewportEpoch, setViewportEpoch] = useState(0);
  const [currentPage, setCurrentPage] = useState(() =>
    Math.max(1, initialPage || getSavedBookPage(bookId, pdfId))
  );
  const [pageInput, setPageInput] = useState(() =>
    String(Math.max(1, initialPage || getSavedBookPage(bookId, pdfId)))
  );
  const [scale, setScale] = useState(1);
  const [baseFitScale, setBaseFitScale] = useState(1);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [loadingStageText, setLoadingStageText] = useState('جاري فتح الكتاب...');
  const [loadingPercent, setLoadingPercent] = useState<number | null>(null);
  const [pageRendering, setPageRendering] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [unsupportedReason, setUnsupportedReason] = useState<string | null>(null);

  // Format-specific page stores
  const [epubPages, setEpubPages] = useState<EpubBookPage[]>([]);
  const [imagePages, setImagePages] = useState<ImageBookPage[]>([]);

  // Smooth paper page-turn animation & touch swipe state
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const swipeLockedAxisRef = useRef<'x' | 'y' | null>(null);

  // Search inside PDF / EPUB
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [searchStatusNote, setSearchStatusNote] = useState<string | null>(null);

  // Download & offline status
  const [downloadProgress, setDownloadProgress] = useState<BookDownloadProgress | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<{ kind: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Refit page smoothly on phone rotation / window resize without closing reader
  useEffect(() => {
    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setViewportEpoch((n) => n + 1);
      }, 180);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (resizeTimer) window.clearTimeout(resizeTimer);
    };
  }, []);

  const toggleReaderTheme = () => {
    setReaderTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(READER_THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const el = containerRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded iframe; toggle calm chrome instead
      setChromeVisible((v) => !v);
    }
  };

  // Persist reading position immediately to localStorage + debounced server PUT (stable identity!)
  const persistPage = useCallback(
    (page: number, total: number) => {
      if (page < 1 || total < 1) return;
      setSavedBookPage(bookId, pdfId, page);
      onPageSavedRef.current?.(bookId, pdfId, page, total);

      if (serverSaveTimerRef.current) {
        window.clearTimeout(serverSaveTimerRef.current);
      }
      serverSaveTimerRef.current = window.setTimeout(() => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        fetch(apiUrl('/api/library/reading-progress'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookId, pdfId, page, totalPages: total })
        }).catch(() => {
          // local storage already saved
        });
      }, 350);
    },
    [bookId, pdfId]
  );

  // Load book document (Offline-first IndexedDB -> Fast Range Lazy-Loading -> Automatic Direct-Fetch Fallback)
  useEffect(() => {
    let cancelled = false;
    let activeLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    const loadAbort = new AbortController();

    const cleanupImages = () => {
      for (const p of imagePagesRef.current) {
        try {
          URL.revokeObjectURL(p.objectUrl);
        } catch {
          // ignore
        }
      }
      imagePagesRef.current = [];
    };

    const resolveInitialTargetPage = (total: number) => {
      const savedLocal = getSavedBookPage(bookId, pdfId);
      const propInitial = initialPageRef.current || 1;
      const desired = savedLocal > 1 ? savedLocal : propInitial;
      return Math.min(total, Math.max(1, desired));
    };

    const openPdfDocumentFromBytes = async (rawBytes: Uint8Array) => {
      const inspected = inspectBookBytes(rawBytes.subarray(0, 128), originalName || pdfUrl);
      if (inspected.isHtml) {
        throw new Error('أرجع رابط الكتاب صفحة ويب (HTML) بدلاً من ملف PDF صالح.');
      }
      if (inspected.format !== 'pdf') {
        throw new Error(inspected.unsupportedReasonAr || 'الملف المستلم ليس ملف PDF صالحاً أو قد يكون تالفاً.');
      }
      const task = pdfjsLib.getDocument({
        data: rawBytes,
        ...PDFJS_COMMON_OPTIONS
      });
      activeLoadingTask = task;
      const doc = await withTimeout(
        task.promise,
        DOCUMENT_LOAD_TIMEOUT_MS,
        'انتهت مهلة تحميل المستند. يمكنك إعادة المحاولة.'
      );
      if (!doc.numPages || doc.numPages < 1) {
        doc.cleanup();
        throw new Error('ملف PDF لا يحتوي على صفحات صالحة للعرض.');
      }
      const restored = resolveInitialTargetPage(doc.numPages);
      // Verify the initial page actually decodes before showing the reader
      await withTimeout(
        doc.getPage(restored),
        30_000,
        'تعذر تجهيز الصفحة الأولى من ملف PDF.'
      );
      return { doc, restored };
    };

    const loadBook = async () => {
      setLoadingDoc(true);
      setLoadingPercent(null);
      setDocError(null);
      setUnsupportedReason(null);
      setEpubPages([]);
      cleanupImages();
      setImagePages([]);
      setNumPages(0);
      lastRenderedPageRef.current = null;
      setLoadingStageText('جاري التحقق من نسخة الكتاب...');

      // 1. Check IndexedDB offline vault first (instant offline reading!)
      const offlineRecord = await getOfflineBook(bookId, pdfId);
      if (cancelled) return;

      if (offlineRecord && offlineRecord.blob && offlineRecord.blob.size > 0) {
        const { blob, ...meta } = offlineRecord;
        setOfflineMeta(meta);
        setOpenedFromOffline(true);
        setLoadingStageText('جاري فتح النسخة المحفوظة دون إنترنت...');

        try {
          const headBytes = new Uint8Array(await blob.slice(0, 128).arrayBuffer());
          const inspected = inspectBookBytes(headBytes, offlineRecord.originalName || pdfUrl);
          if (cancelled) return;
          setDetectedFormat(inspected.format);

          if (inspected.format === 'unsupported' || inspected.isHtml) {
            setUnsupportedReason(
              inspected.unsupportedReasonAr || 'صيغة هذا الملف غير مدعومة للعرض داخل القارئ.'
            );
            setLoadingDoc(false);
            return;
          }

          if (inspected.format === 'pdf') {
            const rawBytes = new Uint8Array(await blob.arrayBuffer());
            if (cancelled) return;
            const { doc, restored } = await openPdfDocumentFromBytes(rawBytes);
            if (cancelled) {
              doc.cleanup();
              return;
            }
            pdfDocRef.current = doc;
            setNumPages(doc.numPages);
            setCurrentPage(restored);
            setPageInput(String(restored));
            setDocVersion((v) => v + 1);
            setLoadingDoc(false);
            return;
          }

          if (inspected.format === 'epub') {
            const buf = await blob.arrayBuffer();
            const pages = await parseEpubToPages(buf);
            if (cancelled) return;
            setEpubPages(pages);
            setNumPages(pages.length);
            const restored = resolveInitialTargetPage(pages.length);
            setCurrentPage(restored);
            setPageInput(String(restored));
            persistPage(restored, pages.length);
            setLoadingDoc(false);
            return;
          }

          if (inspected.format === 'images') {
            const pages = await parseImageSeriesToPages(blob, offlineRecord.originalName);
            if (cancelled) {
              pages.forEach((p) => URL.revokeObjectURL(p.objectUrl));
              return;
            }
            imagePagesRef.current = pages;
            setImagePages(pages);
            setNumPages(pages.length);
            const restored = resolveInitialTargetPage(pages.length);
            setCurrentPage(restored);
            setPageInput(String(restored));
            persistPage(restored, pages.length);
            setLoadingDoc(false);
            return;
          }
        } catch (err) {
          if (cancelled) return;
          setDocError(
            err instanceof Error
              ? err.message
              : 'تعذر قراءة النسخة المحفوظة؛ يمكنك إعادة تحميل الكتاب.'
          );
          setLoadingDoc(false);
          return;
        }
      }

      // 2. Online mode: verify source & format with bounded timeout
      setOpenedFromOffline(false);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setDocError('أنت غير متصل بالإنترنت حالياً وهذا الكتاب غير محفوظ على الجهاز. حمّله أثناء الاتصال لقراءته لاحقاً دون إنترنت.');
        setLoadingDoc(false);
        return;
      }

      const nameCheck = detectBookFormatByName(originalName || pdfUrl);
      if (nameCheck.format === 'unsupported') {
        setDetectedFormat('unsupported');
        setUnsupportedReason(nameCheck.unsupportedReasonAr || 'صيغة هذا الملف غير مدعومة.');
        setLoadingDoc(false);
        return;
      }

      const streamUrl = buildLibraryStreamUrl(bookId, pdfId, 'view');
      const verifyUrl = buildLibraryVerifyUrl(bookId, pdfId);

      try {
        setLoadingStageText('جاري فحص مصدر الكتاب...');
        let activeFormat: BookFileFormat = nameCheck.format;
        let resolvedSourceUrl = streamUrl;
        let supportsRange = true;
        let verifiedSizeBytes = fileSizeBytesRef.current;

        try {
          const verifyRes = await fetchWithRetry(verifyUrl, {
            timeoutMs: DEFAULT_API_TIMEOUT_MS,
            retries: DEFAULT_API_RETRIES,
            fetchInit: {
              cache: 'no-store',
              signal: loadAbort.signal
            }
          });

          const verifyData = (await verifyRes.json()) as {
            ok?: boolean;
            format?: BookFileFormat;
            supportsRange?: boolean;
            sizeBytes?: number;
            code?: string;
            error?: string;
          };

          if (!verifyRes.ok) {
            if (
              verifyData.code === 'UPSTREAM_RETURNED_HTML' ||
              verifyData.code === 'LINK_EXPIRED_OR_NOT_FOUND' ||
              verifyData.code === 'FILE_MISSING' ||
              verifyData.code === 'INVALID_SOURCE_URL'
            ) {
              throw new Error(verifyData.error || 'رابط الكتاب غير صالح أو غير متوفر حالياً.');
            }
            if (verifyData.code === 'ATTACHMENT_NOT_FOUND' && pdfUrl) {
              resolvedSourceUrl = pdfUrl;
            } else if (verifyData.error) {
              throw new Error(verifyData.error);
            }
          } else {
            if (verifyData.format) activeFormat = verifyData.format;
            if (verifyData.supportsRange === false) supportsRange = false;
            if (verifyData.sizeBytes && verifyData.sizeBytes > 0) {
              verifiedSizeBytes = verifyData.sizeBytes;
            }
            if (verifyData.format === 'unsupported' || verifyData.ok === false) {
              setDetectedFormat('unsupported');
              setUnsupportedReason(
                verifyData.error ||
                  'صيغة هذا الملف غير مدعومة للعرض داخل قارئ الكتب؛ الصيغ المدعومة هي PDF وEPUB والصور المجمعة.'
              );
              setLoadingDoc(false);
              return;
            }
          }
        } catch (verifyErr) {
          if (cancelled || loadAbort.signal.aborted) return;
          if (
            verifyErr instanceof Error &&
            (verifyErr.message.includes('HTML') ||
              verifyErr.message.includes('404') ||
              verifyErr.message.includes('غير متوفر') ||
              verifyErr.message.includes('غير صالح'))
          ) {
            throw verifyErr;
          }
          // If verify timed out transiently, proceed directly to stream loader
        }

        if (cancelled) return;
        setDetectedFormat(activeFormat);

        if (activeFormat === 'pdf') {
          let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
          let restoredPage = 1;

          // Stage A: Fast HTTP Range lazy loading (opens large 15-20MB books in ~1-2 seconds!)
          if (supportsRange) {
            setLoadingStageText('جاري فتح الكتاب بتحميل الصفحات عند الحاجة...');
            try {
              const rangeTask = pdfjsLib.getDocument({
                url: resolvedSourceUrl,
                rangeChunkSize: 131072,
                disableAutoFetch: true,
                disableStream: true,
                ...PDFJS_COMMON_OPTIONS
              });
              activeLoadingTask = rangeTask;
              const doc = await withTimeout(
                rangeTask.promise,
                DOCUMENT_LOAD_TIMEOUT_MS,
                'RANGE_LOAD_TIMEOUT'
              );
              if (cancelled) {
                doc.cleanup();
                return;
              }
              if (!doc.numPages || doc.numPages < 1) {
                doc.cleanup();
                throw new Error('ملف PDF لا يحتوي على صفحات صالحة للعرض.');
              }
              restoredPage = resolveInitialTargetPage(doc.numPages);
              // Confirm initial page actually loads via Range before declaring ready
              await withTimeout(
                doc.getPage(restoredPage),
                15_000,
                'RANGE_PAGE_TIMEOUT'
              );
              loadedDoc = doc;
            } catch (rangeErr) {
              if (cancelled) return;
              if (activeLoadingTask) {
                activeLoadingTask.destroy().catch(() => {});
                activeLoadingTask = null;
              }
              // Propagate definitive link/format errors immediately; fall back to direct fetch for Range/proxy issues
              const errMsg = rangeErr instanceof Error ? rangeErr.message : '';
              if (errMsg.includes('404') || errMsg.includes('Invalid PDF') || errMsg.includes('HTML')) {
                throw new Error('ملف PDF غير صالح أو تعذر العثور عليه على الخادم.');
              }
            }
          }

          // Stage B: Automatic WebView/Proxy-safe direct fetch fallback with live % progress + GitHub direct fallback
          if (!loadedDoc) {
            if (cancelled) return;
            setLoadingStageText('جاري جلب صفحات الكتاب...');
            setLoadingPercent(4);
            let rawBytes: Uint8Array;
            try {
              rawBytes = await fetchPdfBytesWithProgress(
                resolvedSourceUrl,
                loadAbort.signal,
                verifiedSizeBytes,
                (pct) => {
                  if (!cancelled) {
                    setLoadingPercent(pct);
                    setLoadingStageText(`جاري تجهيز الكتاب (${pct}%)...`);
                  }
                }
              );
            } catch (streamErr) {
              if (cancelled || loadAbort.signal.aborted) return;
              if (
                pdfUrl &&
                /^https:\/\//i.test(pdfUrl) &&
                resolvedSourceUrl !== pdfUrl
              ) {
                rawBytes = await fetchPdfBytesWithProgress(
                  pdfUrl,
                  loadAbort.signal,
                  verifiedSizeBytes,
                  (pct) => {
                    if (!cancelled) {
                      setLoadingPercent(pct);
                      setLoadingStageText(`جاري تجهيز الكتاب (${pct}%)...`);
                    }
                  }
                );
              } else {
                throw streamErr;
              }
            }
            if (cancelled) return;
            setLoadingStageText('جاري فك تشفير الصفحة الأولى...');
            setLoadingPercent(98);
            const opened = await openPdfDocumentFromBytes(rawBytes);
            if (cancelled) {
              opened.doc.cleanup();
              return;
            }
            loadedDoc = opened.doc;
            restoredPage = opened.restored;
          }

          if (cancelled) {
            loadedDoc.cleanup();
            return;
          }

          pdfDocRef.current = loadedDoc;
          setNumPages(loadedDoc.numPages);
          setCurrentPage(restoredPage);
          setPageInput(String(restoredPage));
          setDocVersion((v) => v + 1);
          setLoadingPercent(null);
          setLoadingDoc(false);
          return;
        }

        if (activeFormat === 'epub') {
          setLoadingStageText('جاري تجهيز صفحات كتاب EPUB...');
          const res = await fetch(resolvedSourceUrl, { signal: loadAbort.signal });
          if (!res.ok) throw new Error(`تعذر جلب ملف EPUB (رمز ${res.status}).`);
          const buf = await res.arrayBuffer();
          const inspected = inspectBookBytes(new Uint8Array(buf.slice(0, 128)), originalName || pdfUrl);
          if (inspected.isHtml || inspected.format !== 'epub') {
            throw new Error(inspected.unsupportedReasonAr || 'الملف المستلم ليس ملف EPUB صالحاً.');
          }
          const pages = await parseEpubToPages(buf);
          if (cancelled) return;
          setEpubPages(pages);
          setNumPages(pages.length);
          const restored = resolveInitialTargetPage(pages.length);
          setCurrentPage(restored);
          setPageInput(String(restored));
          persistPage(restored, pages.length);
          setLoadingDoc(false);
          return;
        }

        if (activeFormat === 'images') {
          setLoadingStageText('جاري تجهيز صفحات الصور...');
          const res = await fetch(resolvedSourceUrl, { signal: loadAbort.signal });
          if (!res.ok) throw new Error(`تعذر جلب ملف الصور (رمز ${res.status}).`);
          const blob = await res.blob();
          const pages = await parseImageSeriesToPages(blob, originalName || titleRef.current);
          if (cancelled) {
            pages.forEach((p) => URL.revokeObjectURL(p.objectUrl));
            return;
          }
          imagePagesRef.current = pages;
          setImagePages(pages);
          setNumPages(pages.length);
          const restored = resolveInitialTargetPage(pages.length);
          setCurrentPage(restored);
          setPageInput(String(restored));
          persistPage(restored, pages.length);
          setLoadingDoc(false);
          return;
        }

        setUnsupportedReason('صيغة هذا الملف غير مدعومة للعرض داخل قارئ الكتب.');
        setLoadingDoc(false);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'تعذر فتح ملف الكتاب حالياً. قد يكون الرابط منتهياً أو الاتصال غير مستقر.';
        setDocError(msg);
        setLoadingPercent(null);
        setLoadingDoc(false);
      }
    };

    const overallTimeoutId = window.setTimeout(() => {
      if (!cancelled && !pdfDocRef.current && imagePagesRef.current.length === 0) {
        loadAbort.abort();
        if (activeLoadingTask) {
          activeLoadingTask.destroy().catch(() => {});
          activeLoadingTask = null;
        }
        setLoadingPercent(null);
        setDocError('انتهت مهلة فتح الكتاب (30 ثانية). يمكنك إعادة المحاولة أو فتح الكتاب عبر العرض المباشر.');
        setLoadingDoc(false);
      }
    }, DOCUMENT_LOAD_TIMEOUT_MS);

    loadBook().finally(() => {
      window.clearTimeout(overallTimeoutId);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(overallTimeoutId);
      loadAbort.abort();
      if (serverSaveTimerRef.current) {
        window.clearTimeout(serverSaveTimerRef.current);
      }
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (pdfDocRef.current) {
        try {
          pdfDocRef.current.cleanup();
        } catch {
          // ignore
        }
        pdfDocRef.current = null;
      }
      if (activeLoadingTask) {
        activeLoadingTask.destroy().catch(() => {});
      }
      cleanupImages();
    };
  }, [bookId, pdfId, pdfUrl, originalName, reloadNonce, persistPage]);

  // Render active PDF page sharply on canvas + lazy pre-warm next page only
  useEffect(() => {
    if (
      loadingDoc ||
      detectedFormat !== 'pdf' ||
      !pdfDocRef.current ||
      !canvasRef.current ||
      numPages === 0
    ) {
      return;
    }

    let cancelled = false;
    const doc = pdfDocRef.current;

    const renderPage = async () => {
      setPageRendering(true);
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }

        // Release distant previous page resources to keep memory light
        const prevPageNum = lastRenderedPageRef.current;
        if (prevPageNum && Math.abs(prevPageNum - currentPage) > 2) {
          doc
            .getPage(prevPageNum)
            .then((oldPage) => oldPage.cleanup())
            .catch(() => {});
        }

        const page = await withTimeout(
          doc.getPage(currentPage),
          15_000,
          'انتهت مهلة تحميل هذه الصفحة من الكتاب.'
        );
        if (cancelled) return;

        // Calculate natural fit-to-viewport scale so book fills screen comfortably on both mobile & desktop
        const baseViewport = page.getViewport({ scale: 1 });
        const vpEl = viewportRef.current;
        let fitScale = 1.15;
        if (vpEl) {
          const availW = Math.max(260, vpEl.clientWidth - 24);
          const availH = Math.max(320, vpEl.clientHeight - 24);
          const wRatio = availW / baseViewport.width;
          const hRatio = availH / baseViewport.height;
          fitScale = Math.max(0.45, Math.min(2.0, Math.min(wRatio, hRatio)));
        }
        setBaseFitScale(fitScale);

        const effectiveScale = Number((fitScale * scale).toFixed(3));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: effectiveScale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.style.width = `${Math.max(1, Math.floor(viewport.width))}px`;
        canvas.style.height = `${Math.max(1, Math.floor(viewport.height))}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;

        if (!cancelled) {
          lastRenderedPageRef.current = currentPage;
          setPageRendering(false);
          persistPage(currentPage, numPages);

          // Lazy pre-warm only the immediate next page so flipping forward feels instant
          if (currentPage < numPages) {
            doc.getPage(currentPage + 1).catch(() => {});
          }
        }
      } catch (err) {
        if (
          !cancelled &&
          err &&
          (err as { name?: string }).name !== 'RenderingCancelledException'
        ) {
          setPageRendering(false);
          setDocError(
            err instanceof Error && err.message
              ? err.message
              : 'تعذر عرض هذه الصفحة من الكتاب؛ يمكنك إعادة المحاولة أو تحميل النسخة الكاملة.'
          );
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [currentPage, scale, numPages, detectedFormat, loadingDoc, docVersion, viewportEpoch, persistPage]);

  // Persist progress for EPUB / Image series when turning pages
  useEffect(() => {
    if ((detectedFormat === 'epub' || detectedFormat === 'images') && numPages > 0) {
      persistPage(currentPage, numPages);
    }
  }, [currentPage, numPages, detectedFormat, persistPage]);

  const goToPage = useCallback(
    (target: number, direction?: 'next' | 'prev') => {
      if (numPages <= 0) return;
      const clamped = Math.max(1, Math.min(numPages, Math.floor(target)));
      if (clamped === currentPage) {
        setPageInput(String(clamped));
        return;
      }
      const dir = direction || (clamped > currentPage ? 'next' : 'prev');
      setFlipDirection(dir);
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      window.setTimeout(() => setFlipDirection(null), 260);
    },
    [numPages, currentPage]
  );

  // Keyboard shortcuts (RTL-natural Arabic book: ArrowLeft = next page, ArrowRight = prev page)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToPage(currentPage + 1, 'next');
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        goToPage(currentPage - 1, 'prev');
      } else if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(2.6, Number((s + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))));
      } else if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, goToPage, onClose]);

  // Touch swipe page-turning (RTL Arabic book: swipe right -> next page, swipe left -> previous page)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || scale > 1.05) return;
    swipeStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now()
    };
    swipeLockedAxisRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipeStartRef.current || e.touches.length !== 1 || scale > 1.05) return;
    const dx = e.touches[0].clientX - swipeStartRef.current.x;
    const dy = e.touches[0].clientY - swipeStartRef.current.y;
    if (!swipeLockedAxisRef.current) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swipeLockedAxisRef.current = 'x';
      } else if (Math.abs(dy) > 12) {
        swipeLockedAxisRef.current = 'y';
      }
    }
    if (swipeLockedAxisRef.current === 'x') {
      setDragOffsetX(Math.max(-110, Math.min(110, dx * 0.45)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeStartRef.current || scale > 1.05) {
      setDragOffsetX(0);
      return;
    }
    const touch = e.changedTouches[0];
    const dx = touch.clientX - swipeStartRef.current.x;
    const dt = Date.now() - swipeStartRef.current.time;
    const wasHorizontal = swipeLockedAxisRef.current === 'x';
    swipeStartRef.current = null;
    swipeLockedAxisRef.current = null;
    setDragOffsetX(0);

    if (!wasHorizontal) return;
    const threshold = dt < 280 ? 36 : 64;
    if (dx > threshold) {
      // Swipe right in RTL Arabic book => next page
      goToPage(currentPage + 1, 'next');
    } else if (dx < -threshold) {
      // Swipe left in RTL Arabic book => previous page
      goToPage(currentPage - 1, 'prev');
    }
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(pageInput);
    if (Number.isFinite(n)) goToPage(n);
  };

  const handleDownloadBook = async (forceRedownload = false) => {
    if (downloadProgress && downloadProgress.stage !== 'done') return;
    setDownloadNotice(null);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    try {
      const result = await downloadBookForOfflineAndDevice({
        bookId,
        attachmentId: pdfId,
        bookTitle: bookTitle || title,
        volumeTitle,
        originalName: originalName || `${title}.pdf`,
        expectedSizeBytes: fileSizeBytes,
        fallbackDirectUrl: pdfUrl,
        forceRedownload,
        saveCopyToDevice: true,
        signal: controller.signal,
        onProgress: (p) => setDownloadProgress(p)
      });

      setOfflineMeta(result.record);
      onOfflineStatusChangedRef.current?.(result.record);
      setDownloadNotice({
        kind: result.alreadyExisted ? 'info' : 'success',
        text: result.messageAr
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setDownloadNotice({ kind: 'info', text: 'تم إلغاء تحميل الكتاب.' });
      } else {
        setDownloadNotice({
          kind: 'error',
          text: err instanceof Error ? err.message : 'تعذر تحميل الكتاب حالياً.'
        });
      }
    } finally {
      downloadAbortRef.current = null;
      window.setTimeout(() => setDownloadProgress(null), 1600);
    }
  };

  const handleSearchInsideBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const qNorm = normalizeLibraryArabic(searchTerm);
    if (!qNorm) return;

    setSearching(true);
    setSearchMatches([]);
    setSearchStatusNote(null);

    try {
      const matches: SearchMatch[] = [];
      if (detectedFormat === 'epub') {
        for (const p of epubPages) {
          const fullText = p.paragraphs.map((b) => b.text).join(' ');
          const norm = normalizeLibraryArabic(fullText);
          const idx = norm.indexOf(qNorm);
          if (idx !== -1) {
            matches.push({
              page: p.pageNumber,
              snippet: fullText.slice(Math.max(0, idx - 30), idx + 110)
            });
            if (matches.length >= 60) break;
          }
        }
      } else if (detectedFormat === 'pdf' && pdfDocRef.current) {
        const doc = pdfDocRef.current;
        const maxPagesToScan = Math.min(doc.numPages, 350);
        for (let p = 1; p <= maxPagesToScan; p++) {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          const fullText = content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          const normText = normalizeLibraryArabic(fullText);
          const idx = normText.indexOf(qNorm);
          if (idx !== -1) {
            const start = Math.max(0, idx - 30);
            matches.push({ page: p, snippet: fullText.slice(start, start + 120) || fullText.slice(0, 120) });
            if (matches.length >= 50) break;
          }
        }
        if (matches.length === 0) {
          setSearchStatusNote(
            'لم يُعثر على نص مطابق (بعض الكتب المصوّرة كصور دون طبقة نصية OCR لا تدعم البحث النصي).'
          );
        } else if (doc.numPages > maxPagesToScan) {
          setSearchStatusNote(`تم فحص أول ${maxPagesToScan} صفحة وعُثر على ${matches.length} نتيجة.`);
        }
      }
      setSearchMatches(matches);
      if (detectedFormat === 'epub' && matches.length === 0) {
        setSearchStatusNote('لم يُعثر على نص مطابق داخل صفحات الكتاب.');
      }
    } catch {
      setSearchStatusNote('حدث خطأ أثناء البحث داخل الكتاب.');
    } finally {
      setSearching(false);
    }
  };

  // Visual theme tokens aligned with «ترجمان القرآن» calm parchment & night sage palette
  const canvasBackdrop = isLight
    ? 'bg-[#EFE9DC] text-[#1D241F]'
    : 'bg-[#0D120F] text-[#E9E4D8]';
  const barSurface = isLight
    ? 'bg-[#FBF8F1]/95 border-[#DDD4C2] text-[#1D241F]'
    : 'bg-[#141B17]/95 border-white/10 text-[#EAE5DA]';
  const subtleBtn = isLight
    ? 'border-[#D5CCB9] bg-white/80 hover:bg-white text-[#242E27]'
    : 'border-white/15 bg-white/5 hover:bg-white/10 text-[#EAE5DA]';

  const pageTransformStyle: React.CSSProperties = {
    transform:
      dragOffsetX !== 0
        ? `translate3d(${dragOffsetX}px, 0, 0) rotateY(${dragOffsetX * -0.06}deg)`
        : flipDirection === 'next'
        ? 'perspective(1200px) rotateY(-4deg) scale(0.992)'
        : flipDirection === 'prev'
        ? 'perspective(1200px) rotateY(4deg) scale(0.992)'
        : 'perspective(1200px) rotateY(0deg) scale(1)',
    opacity: flipDirection ? 0.92 : 1,
    transition: dragOffsetX !== 0 ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease'
  };

  const activeEpubPage = detectedFormat === 'epub' ? epubPages[currentPage - 1] : null;
  const activeImagePage = detectedFormat === 'images' ? imagePages[currentPage - 1] : null;

  return (
    <div
      ref={containerRef}
      data-safe-area-managed="true"
      className={`fixed inset-0 z-[70] flex flex-col select-none pt-[var(--tj-safe-top)] pl-[var(--tj-safe-left)] pr-[var(--tj-safe-right)] pb-[calc(4.5rem+var(--tj-safe-bottom))] sm:pb-[max(1rem,var(--tj-safe-bottom))] ${canvasBackdrop}`}
      dir="rtl"
      data-testid="book-reader-modal"
    >
      {/* Minimal Top Bar */}
      <header
        className={`border-b backdrop-blur-md transition-all duration-200 ${barSurface} ${
          chromeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none h-0 overflow-hidden border-b-0'
        }`}
      >
        <div className="px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${subtleBtn}`}
              data-testid="reader-back-btn"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">مكتبة الكتب</span>
              <span className="sm:hidden">رجوع</span>
            </button>

            <div className="min-w-0 pr-1">
              <h2 className="text-xs sm:text-sm font-extrabold truncate">{title}</h2>
              <div className="text-[11px] opacity-70 flex items-center gap-1.5 truncate">
                <span>{formatLabelArabic(detectedFormat)}</span>
                {numPages > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      ص {currentPage} من {numPages}
                    </span>
                  </>
                )}
                {openedFromOffline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                      <WifiOff className="w-3 h-3" />
                      دون إنترنت
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(detectedFormat === 'pdf' || detectedFormat === 'epub') && numPages > 0 && (
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                  searchOpen ? 'bg-[#06684E] text-white border-[#06684E]' : subtleBtn
                }`}
                title="بحث داخل الكتاب"
                aria-label="بحث داخل الكتاب"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleReaderTheme}
              className={`min-h-[40px] min-w-[40px] rounded-xl border inline-flex items-center justify-center transition cursor-pointer ${subtleBtn}`}
              title={isLight ? 'الوضع الليلي' : 'الوضع النهاري'}
              aria-label={isLight ? 'الوضع الليلي' : 'الوضع النهاري'}
              data-testid="reader-theme-toggle"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className={`min-h-[40px] min-w-[40px] rounded-xl border inline-flex items-center justify-center transition cursor-pointer ${subtleBtn}`}
              title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
              aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
              data-testid="reader-fullscreen-btn"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {offlineMeta ? (
              <button
                type="button"
                onClick={() => handleDownloadBook(true)}
                disabled={Boolean(downloadProgress && downloadProgress.stage !== 'done')}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${subtleBtn}`}
                title={`محفوظ في «${TARJUMAN_FOLDER_NAME}» — اضغط لإعادة التحميل`}
                data-testid="reader-redownload-btn"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden md:inline">محفوظ · إعادة تحميل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleDownloadBook(false)}
                disabled={Boolean(downloadProgress && downloadProgress.stage !== 'done')}
                className="min-h-[40px] px-3 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer disabled:opacity-60"
                data-testid="reader-download-btn"
              >
                <Download className="w-4 h-4" />
                <span>
                  {downloadProgress && downloadProgress.stage !== 'done'
                    ? `${downloadProgress.percent}%`
                    : 'تحميل'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Live Download Progress Strip */}
        {downloadProgress && downloadProgress.stage !== 'done' && (
          <div className="px-4 py-2 border-t border-current/10 flex items-center gap-3 text-xs">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>
                  {downloadProgress.stage === 'verifying'
                    ? 'جاري التحقق من سلامة الملف...'
                    : downloadProgress.stage === 'saving'
                    ? `جاري الحفظ في مجلد «${TARJUMAN_FOLDER_NAME}»...`
                    : `جاري تحميل الكتاب (${formatFileSizeArabic(downloadProgress.loadedBytes)})...`}
                </span>
                <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                  {downloadProgress.percent}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-current/10 overflow-hidden">
                <div
                  className="h-full bg-[#06684E] transition-all duration-150"
                  style={{ width: `${downloadProgress.percent}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadAbortRef.current?.abort()}
              className="p-1.5 rounded-lg hover:bg-current/10"
              aria-label="إلغاء التحميل"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Download Status Notice */}
        {downloadNotice && (
          <div
            className={`px-4 py-2 border-t text-xs font-bold flex items-center justify-between gap-2 ${
              downloadNotice.kind === 'error'
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                : 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
            }`}
          >
            <span className="truncate">{downloadNotice.text}</span>
            <button
              type="button"
              onClick={() => setDownloadNotice(null)}
              className="p-1 rounded hover:bg-current/10 shrink-0"
              aria-label="إغلاق التنبيه"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Optional Compact Search Drawer */}
      {searchOpen && chromeVisible && (
        <div className={`px-4 py-3 border-b space-y-2.5 ${barSurface}`}>
          <form onSubmit={handleSearchInsideBook} className="flex items-center gap-2 max-w-2xl mx-auto">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بكلمة أو عبارة داخل صفحات الكتاب..."
              className={`flex-1 min-h-[40px] rounded-xl border px-3.5 text-xs outline-none ${
                isLight
                  ? 'bg-white border-[#D5CCB9] text-[#1D241F]'
                  : 'bg-[#0D120F] border-white/15 text-[#EAE5DA]'
              }`}
            />
            <button
              type="submit"
              disabled={searching}
              className="min-h-[40px] px-4 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 whitespace-nowrap"
            >
              {searching ? 'جاري البحث...' : 'بحث'}
            </button>
          </form>
          {searchStatusNote && (
            <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold text-center">
              {searchStatusNote}
            </p>
          )}
          {searchMatches.length > 0 && (
            <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-w-4xl mx-auto">
              {searchMatches.map((m, idx) => (
                <button
                  key={`${m.page}-${idx}`}
                  type="button"
                  onClick={() => {
                    goToPage(m.page);
                    setSearchOpen(false);
                  }}
                  className={`text-right rounded-xl border p-2.5 text-xs transition ${
                    m.page === currentPage
                      ? 'border-[#06684E] bg-[#06684E]/15'
                      : 'border-current/15 hover:bg-current/5'
                  }`}
                >
                  <div className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    صفحة {m.page}
                  </div>
                  <div className="opacity-80 line-clamp-2 mt-0.5">{m.snippet}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Book Reading Stage */}
      <div
        ref={viewportRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 relative overflow-auto flex items-center justify-center p-2.5 sm:p-5"
      >
        {/* Subtle Focus-Mode Return Trigger when Chrome is Hidden */}
        {!chromeVisible && (
          <button
            type="button"
            onClick={() => setChromeVisible(true)}
            className={`fixed top-[calc(0.75rem+var(--tj-safe-top))] right-[max(0.75rem,var(--tj-safe-right))] z-20 px-3 py-1.5 rounded-xl border text-xs font-bold backdrop-blur-md shadow-sm ${barSurface}`}
          >
            إظهار شريط القراءة
          </button>
        )}

        {loadingDoc ? (
          <div className="text-center space-y-3 max-w-sm w-full px-6" data-testid="reader-loading-state">
            <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#06684E]/30 border-t-[#06684E] animate-spin" />
            <div className="text-sm font-extrabold">{loadingStageText}</div>
            {loadingPercent !== null && (
              <div className="w-full space-y-1">
                <div className="w-full h-2 rounded-full bg-current/10 overflow-hidden">
                  <div
                    className="h-full bg-[#06684E] transition-all duration-150"
                    style={{ width: `${loadingPercent}%` }}
                  />
                </div>
                <div className="text-xs font-bold tabular-nums opacity-75">{loadingPercent}%</div>
              </div>
            )}
            <p className="text-xs opacity-70 leading-relaxed">
              تُحمَّل الصفحات عند الحاجة للحفاظ على سرعة التطبيق وفتح الكتاب من آخر صفحة توقفت عندها.
            </p>
          </div>
        ) : unsupportedReason ? (
          <div className="max-w-md text-center space-y-4 p-6 rounded-2xl border border-amber-500/35 bg-amber-500/10">
            <AlertTriangle className="w-9 h-9 text-amber-600 dark:text-amber-400 mx-auto" />
            <h3 className="text-base font-extrabold">صيغة الملف غير مدعومة للعرض المباشر</h3>
            <p className="text-xs leading-relaxed opacity-90">{unsupportedReason}</p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-xl bg-[#06684E] text-white text-xs font-bold"
            >
              العودة إلى مكتبة الكتب
            </button>
          </div>
        ) : docError ? (
          <div
            data-testid="reader-error-state"
            className="max-w-md text-center space-y-4 p-6 rounded-2xl border border-rose-500/35 bg-rose-500/10"
          >
            <AlertTriangle className="w-9 h-9 text-rose-500 mx-auto" />
            <h3 className="text-base font-extrabold">تعذر عرض الكتاب</h3>
            <p className="text-xs leading-relaxed opacity-90">{docError}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                data-testid="reader-retry-btn"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[40px] px-4 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                إعادة المحاولة
              </button>
              <a
                href={buildLibraryStreamUrl(bookId, pdfId, 'view')}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="reader-direct-view-btn"
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${subtleBtn}`}
              >
                العرض المباشر
              </a>
              <button
                type="button"
                onClick={() => handleDownloadBook(false)}
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${subtleBtn}`}
              >
                <Download className="w-3.5 h-3.5" />
                تحميل الكتاب
              </button>
              <button
                type="button"
                onClick={onClose}
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-bold ${subtleBtn}`}
              >
                رجوع للمكتبة
              </button>
            </div>
          </div>
        ) : (
          <div
            className="relative flex items-center justify-center my-auto"
            style={pageTransformStyle}
          >
            {/* Book Paper Frame with Soft Binding Edge */}
            <div
              onClick={(e) => {
                // Tap left/right edges to flip pages when not zoomed; tap center to toggle focus mode
                if (scale > 1.08) return;
                const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
                if (relX < 0.2) {
                  goToPage(currentPage + 1, 'next'); // Left edge = forward in RTL Arabic book
                } else if (relX > 0.8) {
                  goToPage(currentPage - 1, 'prev'); // Right edge = backward in RTL Arabic book
                } else {
                  setChromeVisible((v) => !v);
                }
              }}
              className={`relative rounded-lg overflow-hidden cursor-pointer ${
                isLight
                  ? 'shadow-[0_14px_38px_rgba(30,26,18,0.18),4px_0_0_#E5DEC9,8px_0_0_#D8CFB8]'
                  : 'shadow-[0_18px_46px_rgba(0,0,0,0.65),4px_0_0_#1D2520,8px_0_0_#141A16]'
              }`}
            >
              {/* Soft Arabic Book Spine Shadow on Right Binding Edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-5 z-10 bg-gradient-to-l from-black/14 via-black/5 to-transparent"
              />

              {detectedFormat === 'pdf' && (
                <div className="relative bg-white">
                  <canvas
                    ref={canvasRef}
                    data-testid="pdf-page-canvas"
                    className="block max-w-none transition-[filter] duration-200"
                    style={{
                      filter: isLight
                        ? 'none'
                        : 'brightness(0.84) contrast(1.06) sepia(0.08)'
                    }}
                  />
                  {pageRendering && (
                    <div className="absolute inset-0 bg-black/5 flex items-center justify-center pointer-events-none">
                      <div className="w-7 h-7 rounded-full border-2 border-[#06684E]/30 border-t-[#06684E] animate-spin" />
                    </div>
                  )}
                </div>
              )}

              {detectedFormat === 'epub' && activeEpubPage && (
                <article
                  data-testid="epub-page-content"
                  className={`w-[min(92vw,720px)] min-h-[68vh] p-6 sm:p-10 leading-loose transition-colors ${
                    isLight
                      ? 'bg-[#FFFDF7] text-[#1E241F]'
                      : 'bg-[#171E1A] text-[#E6E0D3]'
                  }`}
                  style={{ fontSize: `${Math.round(17 * scale)}px` }}
                >
                  <div className="text-xs font-bold opacity-60 pb-3 mb-4 border-b border-current/10 flex items-center justify-between">
                    <span className="truncate">{activeEpubPage.chapterTitle}</span>
                    <span className="tabular-nums shrink-0">{activeEpubPage.pageNumber}</span>
                  </div>
                  <div className="space-y-4 select-text">
                    {activeEpubPage.paragraphs.map((blk, i) =>
                      blk.kind === 'heading' ? (
                        <h3 key={i} className="font-extrabold text-[1.15em] text-[#06684E] dark:text-emerald-400">
                          {blk.text}
                        </h3>
                      ) : (
                        <p key={i} className="leading-[1.95]">
                          {blk.text}
                        </p>
                      )
                    )}
                  </div>
                </article>
              )}

              {detectedFormat === 'images' && activeImagePage && (
                <div className="bg-black/5 flex items-center justify-center">
                  <img
                    src={activeImagePage.objectUrl}
                    alt={activeImagePage.label}
                    referrerPolicy="no-referrer"
                    data-testid="image-page-view"
                    className="block max-h-[78vh] w-auto object-contain"
                    style={{
                      transform: `scale(${scale})`,
                      transformOrigin: 'center center',
                      filter: isLight ? 'none' : 'brightness(0.86) contrast(1.04)'
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clean Bottom Navigation & Zoom Bar */}
      {numPages > 0 && (
        <footer
          className={`border-t backdrop-blur-md transition-all duration-200 ${barSurface} ${
            chromeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full pointer-events-none h-0 overflow-hidden border-t-0'
          }`}
        >
          {/* Reading Progress Scrubber */}
          <div className="px-4 pt-2">
            <input
              type="range"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={(e) => goToPage(Number(e.target.value))}
              aria-label="شريط الانتقال السريع بين الصفحات"
              className="w-full h-1.5 accent-[#06684E] cursor-pointer"
            />
          </div>

          <div className="px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
            {/* Page Turn Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1, 'prev')}
                className="min-h-[40px] px-3 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                data-testid="reader-prev-btn"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابقة</span>
              </button>

              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => goToPage(currentPage + 1, 'next')}
                className="min-h-[40px] px-3 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                data-testid="reader-next-btn"
              >
                <span>التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Current Page / Total + Jump to Specific Page */}
            <form onSubmit={handlePageJumpSubmit} className="flex items-center gap-1.5 text-xs font-bold">
              <span className="hidden sm:inline opacity-75">صفحة</span>
              <input
                type="number"
                min={1}
                max={numPages}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                aria-label="رقم الصفحة"
                data-testid="reader-page-input"
                className={`w-16 min-h-[38px] text-center rounded-xl border text-xs font-bold tabular-nums outline-none ${
                  isLight
                    ? 'bg-white border-[#D5CCB9] text-[#1D241F]'
                    : 'bg-[#0D120F] border-white/15 text-[#EAE5DA]'
                }`}
              />
              <span className="tabular-nums opacity-80 whitespace-nowrap" data-testid="reader-total-pages">
                من {numPages}
              </span>
              <button
                type="submit"
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${subtleBtn}`}
                data-testid="reader-jump-btn"
              >
                انتقال
              </button>
            </form>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                className={`min-h-[38px] min-w-[38px] rounded-xl border inline-flex items-center justify-center cursor-pointer ${subtleBtn}`}
                title="تصغير"
                aria-label="تصغير"
                data-testid="reader-zoom-out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold tabular-nums min-w-[44px] text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.6, Number((s + 0.15).toFixed(2))))}
                className={`min-h-[38px] min-w-[38px] rounded-xl border inline-flex items-center justify-center cursor-pointer ${subtleBtn}`}
                title="تكبير"
                aria-label="تكبير"
                data-testid="reader-zoom-in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setScale(1)}
                className={`min-h-[38px] min-w-[38px] rounded-xl border inline-flex items-center justify-center cursor-pointer ${subtleBtn}`}
                title={`ملاءمة الشاشة (${Math.round(baseFitScale * 100)}%)`}
                aria-label="إعادة ضبط الحجم"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
