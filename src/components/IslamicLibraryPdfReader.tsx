import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  ZoomIn,
  ZoomOut,
  ChevronRight,
  ChevronLeft,
  Search,
  Download,
  Bookmark,
  RotateCcw,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { normalizeLibraryArabic } from '../data/islamicLibraryTypes';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface IslamicLibraryPdfReaderProps {
  bookId: string;
  pdfId: string;
  title: string;
  pdfUrl: string;
  initialPage?: number;
  theme: 'dark' | 'light';
  onClose: () => void;
  onPageSaved?: (bookId: string, pdfId: string, page: number, totalPages: number) => void;
}

interface SearchMatch {
  page: number;
  snippet: string;
}

function getLocalSavedPage(bookId: string, pdfId: string): number {
  try {
    const raw = localStorage.getItem(`tarjuman_pdf_page::${bookId}::${pdfId}`);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 1) return Math.floor(num);
  } catch {
    // ignore storage errors
  }
  return 1;
}

function setLocalSavedPage(bookId: string, pdfId: string, page: number) {
  try {
    localStorage.setItem(`tarjuman_pdf_page::${bookId}::${pdfId}`, String(page));
  } catch {
    // ignore storage errors
  }
}

export const IslamicLibraryPdfReader: React.FC<IslamicLibraryPdfReaderProps> = ({
  bookId,
  pdfId,
  title,
  pdfUrl,
  initialPage,
  theme,
  onClose,
  onPageSaved
}) => {
  const isLight = theme === 'light';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(() =>
    Math.max(1, initialPage || getLocalSavedPage(bookId, pdfId))
  );
  const [pageInput, setPageInput] = useState(() =>
    String(Math.max(1, initialPage || getLocalSavedPage(bookId, pdfId)))
  );
  const [scale, setScale] = useState(1.15);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [docError, setDocError] = useState<string | null>(null);
  const [useNativeFallback, setUseNativeFallback] = useState(false);

  // Search inside PDF
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [searchStatusNote, setSearchStatusNote] = useState<string | null>(null);

  // Persist reading position locally + on server
  const persistPage = useCallback(
    (page: number, total: number) => {
      setLocalSavedPage(bookId, pdfId, page);
      onPageSaved?.(bookId, pdfId, page, total);
      fetch('/api/library/reading-progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId, pdfId, page, totalPages: total })
      }).catch(() => {
        // local storage already saved
      });
    },
    [bookId, pdfId, onPageSaved]
  );

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    setLoadingDoc(true);
    setDocError(null);

    const loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          doc.cleanup();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        const restored = Math.min(
          doc.numPages,
          Math.max(1, initialPage || getLocalSavedPage(bookId, pdfId))
        );
        setCurrentPage(restored);
        setPageInput(String(restored));
        setLoadingDoc(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDocError('تعذر تحليل ملف PDF داخل القارئ المتقدم؛ يمكنك المتابعة بالعرض المباشر.');
        setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
      loadingTask.destroy().catch(() => {});
    };
  }, [pdfUrl, bookId, pdfId, initialPage]);

  // Render active page on canvas
  useEffect(() => {
    if (useNativeFallback || !pdfDocRef.current || !canvasRef.current || numPages === 0) return;

    let cancelled = false;
    const doc = pdfDocRef.current;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }
        const page = await doc.getPage(currentPage);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) {
          persistPage(currentPage, numPages);
        }
      } catch (err) {
        if (!cancelled && err && (err as { name?: string }).name !== 'RenderingCancelledException') {
          setDocError('تعذر رسم هذه الصفحة؛ جرب التكبير/التصغير أو العرض المباشر.');
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [currentPage, scale, numPages, useNativeFallback, persistPage]);

  const goToPage = (target: number) => {
    if (numPages <= 0) return;
    const clamped = Math.max(1, Math.min(numPages, Math.floor(target)));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(pageInput);
    if (Number.isFinite(n)) goToPage(n);
  };

  const handleSearchInsidePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = pdfDocRef.current;
    const qNorm = normalizeLibraryArabic(searchTerm);
    if (!doc || !qNorm) return;

    setSearching(true);
    setSearchMatches([]);
    setSearchStatusNote(null);

    try {
      const matches: SearchMatch[] = [];
      const maxPagesToScan = Math.min(doc.numPages, 400);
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
          const snippetStart = Math.max(0, idx - 35);
          const snippet = fullText.slice(snippetStart, snippetStart + 120) || fullText.slice(0, 120);
          matches.push({ page: p, snippet });
          if (matches.length >= 60) break;
        }
      }
      setSearchMatches(matches);
      if (matches.length === 0) {
        setSearchStatusNote(
          'لم يُعثر على نص مطابق داخل الصفحات المفحوصة (ملاحظة: الكتب المصورة كصور بدون طبقة نص OCR لا تدعم البحث النصي).'
        );
      } else if (doc.numPages > maxPagesToScan) {
        setSearchStatusNote(`تم فحص أول ${maxPagesToScan} صفحة وعُثر على ${matches.length} نتيجة.`);
      }
    } catch {
      setSearchStatusNote('حدث خطأ أثناء البحث داخل صفحات الكتاب.');
    } finally {
      setSearching(false);
    }
  };

  const shellClass = isLight
    ? 'bg-stone-100 text-stone-900 border-stone-300'
    : 'bg-[#101412] text-neutral-100 border-white/15';
  const toolbarClass = isLight
    ? 'bg-white border-stone-200 text-stone-800'
    : 'bg-[#161c18] border-white/10 text-neutral-100';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col" dir="rtl">
      {/* Top Bar */}
      <div className={`px-3 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${toolbarClass}`}>
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <FileText className="w-5 h-5 text-emerald-500 shrink-0" />
          <div className="min-w-0">
            <div className="font-extrabold text-sm truncate">{title}</div>
            {numPages > 0 && (
              <div className="text-[11px] opacity-75 flex items-center gap-1.5">
                <Bookmark className="w-3 h-3 text-emerald-500" />
                تم حفظ موضع القراءة تلقائياً عند الصفحة {currentPage} من {numPages}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!useNativeFallback && (
            <>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border ${
                  searchOpen
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : isLight
                    ? 'bg-stone-100 border-stone-300'
                    : 'bg-white/10 border-white/15'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                بحث داخل الكتاب
              </button>

              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.55, Number((s - 0.15).toFixed(2))))}
                className="p-2 rounded-xl border border-current/15 hover:bg-current/10"
                title="تصغير"
                aria-label="تصغير"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold px-1.5 min-w-[44px] text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))}
                className="p-2 rounded-xl border border-current/15 hover:bg-current/10"
                title="تكبير"
                aria-label="تكبير"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setScale(1.15)}
                className="p-2 rounded-xl border border-current/15 hover:bg-current/10"
                title="إعادة ضبط الحجم"
                aria-label="إعادة ضبط الحجم"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setUseNativeFallback((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-current/15 hover:bg-current/10"
          >
            {useNativeFallback ? 'القارئ التفاعلي' : 'عرض مباشر'}
          </button>

          <a
            href={pdfUrl}
            download
            className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            تحميل
          </a>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-rose-600/15 text-rose-500 hover:bg-rose-600/25"
            aria-label="إغلاق قارئ الكتاب"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Drawer */}
      {searchOpen && !useNativeFallback && (
        <div className={`px-4 py-3 border-b space-y-2.5 ${toolbarClass}`}>
          <form onSubmit={handleSearchInsidePdf} className="flex items-center gap-2 max-w-2xl">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="اكتب كلمة أو عبارة للبحث داخل صفحات الكتاب..."
              className={`flex-1 rounded-xl border px-3.5 py-2 text-xs outline-none ${
                isLight
                  ? 'bg-stone-50 border-stone-300 text-stone-900'
                  : 'bg-[#101412] border-white/15 text-neutral-100'
              }`}
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold disabled:opacity-50"
            >
              {searching ? 'جاري البحث...' : 'بحث'}
            </button>
          </form>

          {searchStatusNote && <p className="text-xs text-amber-500 font-semibold">{searchStatusNote}</p>}

          {searchMatches.length > 0 && (
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {searchMatches.map((m, idx) => (
                <button
                  key={`${m.page}-${idx}`}
                  type="button"
                  onClick={() => goToPage(m.page)}
                  className={`text-right rounded-xl border p-2.5 text-xs transition ${
                    m.page === currentPage
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-current/15 hover:bg-current/5'
                  }`}
                >
                  <div className="font-extrabold text-emerald-500">صفحة {m.page}</div>
                  <div className="opacity-80 line-clamp-2 mt-0.5">{m.snippet}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Viewport */}
      <div className={`flex-1 overflow-auto flex justify-center p-3 sm:p-6 ${shellClass}`}>
        {useNativeFallback ? (
          <iframe
            src={pdfUrl}
            title={title}
            className="w-full h-full min-h-[70vh] rounded-2xl bg-white border border-stone-300"
          />
        ) : loadingDoc ? (
          <div className="self-center text-center space-y-2">
            <div className="text-sm font-extrabold">جاري فتح الكتاب وتحميل الصفحات...</div>
            <div className="text-xs opacity-70">سيُفتح تلقائياً عند آخر صفحة وصلت إليها.</div>
          </div>
        ) : docError ? (
          <div className="self-center max-w-md text-center space-y-3 p-6 rounded-3xl border border-amber-500/30 bg-amber-500/10">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
            <div className="text-sm font-bold">{docError}</div>
            <button
              type="button"
              onClick={() => setUseNativeFallback(true)}
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
            >
              فتح بالعرض المباشر للمتصفح
            </button>
          </div>
        ) : (
          <div className="inline-block shadow-2xl rounded-xl overflow-hidden bg-white self-start">
            <canvas ref={canvasRef} className="block max-w-none" />
          </div>
        )}
      </div>

      {/* Bottom Page Navigation Bar */}
      {!useNativeFallback && numPages > 0 && (
        <div className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-center gap-3 ${toolbarClass}`}>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
            الصفحة السابقة
          </button>

          <form onSubmit={handlePageJumpSubmit} className="flex items-center gap-1.5 text-xs font-bold">
            <span>صفحة</span>
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className={`w-16 text-center rounded-lg border py-1 text-xs outline-none ${
                isLight
                  ? 'bg-stone-50 border-stone-300 text-stone-900'
                  : 'bg-[#101412] border-white/20 text-neutral-100'
              }`}
            />
            <span>من {numPages}</span>
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg border border-current/20 hover:bg-current/10"
            >
              انتقال
            </button>
          </form>

          <button
            type="button"
            disabled={currentPage >= numPages}
            onClick={() => goToPage(currentPage + 1)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
          >
            الصفحة التالية
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
