import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Search,
  FileText,
  Layers,
  Users,
  BarChart3,
  Settings,
  AlertTriangle,
  Filter,
  X,
  Plus,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Library,
  Bookmark,
  ArrowUpDown,
  Download,
  WifiOff,
  RotateCw,
  Sparkles,
  ExternalLink,
  Loader2
} from 'lucide-react';
import {
  LIBRARY_CATEGORIES,
  LibraryAuthorRecord,
  LibraryBookRecord,
  LibraryCategoryId,
  LibraryReportSnapshot,
  BookFileStatus,
  matchesLibrarySearch,
  normalizeLibraryArabic,
  formatFileSizeArabic
} from '../data/islamicLibraryTypes';
import {
  LIBRARY_AUTHORS_SEED,
  LIBRARY_BOOKS_SEED,
  INITIAL_LIBRARY_AUDIT
} from '../data/islamicLibraryData';
import { IslamicLibraryAdminPanel } from '../components/IslamicLibraryAdminPanel';
import { AddLibraryBookModal } from '../components/AddLibraryBookModal';
import { IslamicLibraryPdfReader } from '../components/IslamicLibraryPdfReader';
import { uploadLibraryPdfResumable } from '../utils/libraryPdfUpload';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  cachedFetchJson,
  invalidateFetchCache
} from '../utils/fastFetchCache';
import { apiUrl } from '../utils/apiBase';
import {
  BookDownloadProgress,
  OfflineBookMeta,
  downloadBookForOfflineAndDevice,
  getSavedBookPage,
  listAllOfflineBooksMeta,
  makeOfflineBookKey
} from '../utils/libraryOfflineStore';
import { detectBookFormatByName, formatLabelArabic } from '../utils/libraryBookFormats';
import { Language } from '../types';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import { formatLocalizedUnitCount } from '../utils/pluralI18n';
import { formatLocalizedNumber } from '../utils/surahNamesI18n';

interface IslamicLibraryViewProps {
  theme: 'dark' | 'light';
  language?: Language;
  onBack: () => void;
  ownerToken?: string;
  initialBookId?: string | null;
  onClearInitialBookId?: () => void;
}

type LibraryMainTab = 'categories' | 'authors' | 'books' | 'smart-search' | 'report' | 'admin';

interface LibrarySmartSearchResult {
  query: string;
  totalMatches: number;
  durationMs?: number;
  emptyMessageAr?: string;
  suggestions?: string[];
  libraryMatches: Array<{
    id: string;
    title: string;
    authorName: string;
    categoryLabelAr: string;
    summary: string;
    status: string;
    pdfCount: number;
    volumesCount: number;
    cardPath: string;
  }>;
  hadithMatches: Array<{
    bookId: string;
    bookTitleAr: string;
    idInBook: number;
    chapterTitleAr: string;
    excerpt: string;
    gradeLabel?: string;
  }>;
  quranMatches: Array<{
    surahNumber: number;
    surahNameAr: string;
    ayahNumber: number;
    textUthmani: string;
    url: string;
    attribution: string;
  }>;
}

const LIBRARY_SMART_SEARCH_SAMPLES = [
  'شرح الأربعين النووية',
  'ابن تيمية',
  'كتاب التوحيد',
  'إنما الأعمال بالنيات',
  'آية الكرسي'
];

interface AuthorWithCount extends LibraryAuthorRecord {
  booksCount: number;
}

interface ReadingProgressEntry {
  bookId: string;
  pdfId: string;
  page: number;
  totalPages: number;
  updatedAt: string;
}

const CATEGORY_MAP = new Map(LIBRARY_CATEGORIES.map((c) => [c.id, c]));
const LIBRARY_OFFLINE_CATALOG_KEY = 'tarjuman_library_catalog_cache_v1';

function readCachedCatalogSnapshot(): {
  books?: LibraryBookRecord[];
  authors?: AuthorWithCount[];
  report?: LibraryReportSnapshot;
  categoryCounts?: Record<string, number>;
  totalActiveBooks?: number;
} | null {
  try {
    const raw = localStorage.getItem(LIBRARY_OFFLINE_CATALOG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.books) && parsed.books.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupted cache
  }
  return null;
}

function readLocalSavedPage(bookId: string, pdfId: string): number | undefined {
  const saved = getSavedBookPage(bookId, pdfId);
  return saved > 1 ? saved : undefined;
}

function getEffectiveBookStatus(book: LibraryBookRecord): BookFileStatus {
  const hasRealPdf =
    (book.pdfAttachments?.length || 0) > 0 ||
    (Array.isArray(book.volumes) && book.volumes.some((v) => Boolean(v.pdfUrl)));
  if (hasRealPdf) {
    return 'pdf-attached';
  }
  if (book.status === 'upload-failed') {
    return 'upload-failed';
  }
  return 'awaiting-pdf';
}

function formatArabicVolumesCount(count: number): string {
  if (count <= 1) return 'مجلد واحد';
  if (count === 2) return 'مجلدان';
  if (count <= 10) return `${count} مجلدات`;
  return `${count} مجلداً`;
}

type CompactAwareBook = LibraryBookRecord & { pdfAttachmentsCount?: number };

function getEffectiveVolumesCount(book: CompactAwareBook): number {
  const attCount = Math.max(book.pdfAttachments?.length || 0, book.pdfAttachmentsCount || 0);
  if (attCount > 0) return attCount;
  return Math.max(1, book.volumesCount || book.volumes?.length || 1);
}

function getEffectiveVolumesLabel(book: CompactAwareBook, language: Language = 'ar'): string {
  const attCount = Math.max(book.pdfAttachments?.length || 0, book.pdfAttachmentsCount || 0);
  const safeCount = attCount > 0 ? attCount : Math.max(1, book.volumesCount || book.volumes?.length || 1);
  if (language !== 'ar') {
    return formatLocalizedUnitCount(safeCount, 'volume', language);
  }
  if (attCount > 0) {
    return formatArabicVolumesCount(attCount);
  }
  return book.volumesCountLabel || formatArabicVolumesCount(safeCount);
}

function getEffectiveBookVolumes(book: LibraryBookRecord): LibraryBookRecord['volumes'] {
  const atts = Array.isArray(book.pdfAttachments) ? book.pdfAttachments : [];
  if (atts.length === 0) {
    return (book.volumes || []).map((v) => ({
      ...v,
      pdfUrl: undefined,
      pdfAttachmentId: undefined
    }));
  }
  const existingVols = Array.isArray(book.volumes) ? book.volumes : [];
  if (
    existingVols.length === atts.length &&
    existingVols.every((v) => Boolean(v.pdfUrl) && Boolean(v.pdfAttachmentId))
  ) {
    return existingVols;
  }
  const byAttId = new Map(
    existingVols.filter((v) => v.pdfAttachmentId).map((v) => [v.pdfAttachmentId!, v])
  );
  const byUrl = new Map(
    existingVols.filter((v) => v.pdfUrl).map((v) => [v.pdfUrl!, v])
  );
  return atts.map((att, idx) => {
    const matched = byAttId.get(att.id) || byUrl.get(att.pdfUrl);
    const volNum = String(idx + 1);
    const rawVolTitle = (att.volumeTitle || '').trim();
    const isOpaqueCodeTitle = /^[a-z0-9._-]+$/i.test(rawVolTitle);
    const displayTitle =
      matched?.title && !matched.title.includes('(النسخة الرئيسية)')
        ? matched.title
        : rawVolTitle && !isOpaqueCodeTitle
        ? rawVolTitle
        : atts.length === 1
        ? book.title
        : `${book.title} — المجلد ${volNum}`;
    return {
      id: matched?.id || `${book.id}-v-${idx + 1}`,
      number: volNum,
      title: displayTitle,
      description: matched?.description,
      pdfAttachmentId: att.id,
      pdfFileName: att.originalName || att.fileName,
      pdfUrl: att.pdfUrl,
      fileSizeBytes: att.fileSizeBytes,
      status: 'pdf-attached'
    };
  });
}

function buildFallbackReport(books: LibraryBookRecord[]): LibraryReportSnapshot {
  const active = books.filter((b) => !b.deleted);
  const authorSet = new Set(active.map((b) => b.authorId));
  const withPdf = active.filter(
    (b) => (b.pdfAttachments?.length || 0) > 0 || b.volumes.some((v) => Boolean(v.pdfUrl))
  ).length;
  return {
    extractedTitlesCount: Math.max(
      INITIAL_LIBRARY_AUDIT.extractedTitlesCount,
      active.length + INITIAL_LIBRARY_AUDIT.mergedDuplicatesCount
    ),
    authorsCount: authorSet.size,
    addedBooksCount: active.length,
    mergedDuplicatesCount: INITIAL_LIBRARY_AUDIT.mergedDuplicatesCount,
    notAddedCount: INITIAL_LIBRARY_AUDIT.notAddedCount,
    booksWithPdfCount: withPdf,
    booksAwaitingPdfCount: Math.max(0, active.length - withPdf),
    needsReviewCount: active.filter((b) => Boolean(b.needsReview)).length,
    uploadFailedCount: active.filter((b) => b.status === 'upload-failed').length,
    deletedBooksCount: books.filter((b) => b.deleted).length,
    totalVolumesCount: active.reduce(
      (s, b) =>
        s +
        ((b.pdfAttachments?.length || 0) > 0
          ? b.pdfAttachments.length
          : Math.max(1, b.volumesCount || b.volumes.length)),
      0
    ),
    totalPdfFilesCount: active.reduce((s, b) => s + (b.pdfAttachments?.length || 0), 0),
    deduplicationNotes: INITIAL_LIBRARY_AUDIT.deduplicationNotes,
    excludedEntries: INITIAL_LIBRARY_AUDIT.excludedEntries
  };
}

function buildFallbackAuthors(books: LibraryBookRecord[]): AuthorWithCount[] {
  const counts: Record<string, number> = {};
  for (const b of books) {
    if (!b.deleted) counts[b.authorId] = (counts[b.authorId] || 0) + 1;
  }
  return LIBRARY_AUTHORS_SEED.filter((a) => (counts[a.id] || 0) > 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    .map((a) => ({ ...a, booksCount: counts[a.id] || 0 }));
}

export const IslamicLibraryView: React.FC<IslamicLibraryViewProps> = ({
  theme,
  language = 'ar',
  onBack,
  ownerToken: propOwnerToken,
  initialBookId,
  onClearInitialBookId
}) => {
  const isLight = theme === 'light';
  const [sessionOwnerToken, setSessionOwnerToken] = useState<string | undefined>(propOwnerToken);

  const [activeTab, setActiveTab] = useState<LibraryMainTab>('categories');
  const [books, setBooks] = useState<CompactAwareBook[]>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.books || LIBRARY_BOOKS_SEED;
  });
  const [authors, setAuthors] = useState<AuthorWithCount[]>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.authors || buildFallbackAuthors(cached?.books || LIBRARY_BOOKS_SEED);
  });
  const [report, setReport] = useState<LibraryReportSnapshot>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.report || buildFallbackReport(cached?.books || LIBRARY_BOOKS_SEED);
  });
  const [serverCategoryCounts, setServerCategoryCounts] = useState<Record<string, number> | null>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.categoryCounts || null;
  });
  const [totalActiveBooks, setTotalActiveBooks] = useState<number>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.totalActiveBooks || cached?.report?.addedBooksCount || LIBRARY_BOOKS_SEED.length;
  });
  const [totalMatchedBooks, setTotalMatchedBooks] = useState<number>(() => {
    const cached = readCachedCatalogSnapshot();
    return cached?.totalActiveBooks || cached?.report?.addedBooksCount || LIBRARY_BOOKS_SEED.length;
  });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasMoreBooks, setHasMoreBooks] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [loadingBooksPage, setLoadingBooksPage] = useState<boolean>(false);
  const [bookDetailsById, setBookDetailsById] = useState<Record<string, LibraryBookRecord>>({});
  const [loadingBookDetailId, setLoadingBookDetailId] = useState<string | null>(null);
  const [readingProgress, setReadingProgress] = useState<Record<string, ReadingProgressEntry>>({});
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [serverCatalogLoaded, setServerCatalogLoaded] = useState(false);

  // Offline saved books & live download manager
  const [offlineBooksMap, setOfflineBooksMap] = useState<Record<string, OfflineBookMeta>>({});
  const [activeDownloads, setActiveDownloads] = useState<Record<string, BookDownloadProgress>>({});
  const [downloadNotice, setDownloadNotice] = useState<{
    kind: 'success' | 'info' | 'error';
    text: string;
    retry?: () => void;
  } | null>(null);
  const downloadAbortRefs = useRef<Record<string, AbortController>>({});

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [authorSearchQuery, setAuthorSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LibraryCategoryId | 'all'>('all');
  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BookFileStatus | 'offline-saved'>('all');
  const [bookSortMode, setBookSortMode] = useState<'alphabetical' | 'category'>('alphabetical');
  const [visibleBooksLimit, setVisibleBooksLimit] = useState<number>(24);
  const filtersInitializedRef = useRef(false);
  const booksFetchSeqRef = useRef(0);

  // Smart Search (البحث الذكي — wired to /api/library/smart-search -> search_local_books engine)
  const [smartSearchQuery, setSmartSearchQuery] = useState('');
  const [smartSearchLoading, setSmartSearchLoading] = useState(false);
  const [smartSearchError, setSmartSearchError] = useState<string | null>(null);
  const [smartSearchResult, setSmartSearchResult] = useState<LibrarySmartSearchResult | null>(null);
  const smartSearchAbortRef = useRef<AbortController | null>(null);

  // Modals & Book Detail
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [volumeSearch, setVolumeSearch] = useState('');
  const [activeReader, setActiveReader] = useState<{
    bookId: string;
    pdfId: string;
    title: string;
    bookTitle: string;
    volumeTitle?: string;
    originalName?: string;
    fileSizeBytes?: number;
    url: string;
    initialPage?: number;
  } | null>(null);

  // Inline quick PDF attach on Book Detail page
  const detailFileInputRef = useRef<HTMLInputElement | null>(null);
  const [detailAttachVolId, setDetailAttachVolId] = useState<string | undefined>(undefined);
  const [detailReplacePdfId, setDetailReplacePdfId] = useState<string | undefined>(undefined);
  const [detailUploadProgress, setDetailUploadProgress] = useState<number>(0);
  const [detailUploadStatus, setDetailUploadStatus] = useState<string | null>(null);
  const [detailUploadError, setDetailUploadError] = useState<string | null>(null);
  const [detailUploading, setDetailUploading] = useState(false);

  useEffect(() => {
    if (propOwnerToken) setSessionOwnerToken(propOwnerToken);
  }, [propOwnerToken]);

  // Debounce search query for smooth server-side search without firing per keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Load saved offline books from IndexedDB on mount
  const refreshOfflineBooks = useCallback(async () => {
    const meta = await listAllOfflineBooksMeta();
    setOfflineBooksMap(meta);
  }, []);

  useEffect(() => {
    refreshOfflineBooks();
    return () => {
      Object.values(downloadAbortRefs.current).forEach((ctrl) => ctrl.abort());
      smartSearchAbortRef.current?.abort();
    };
  }, [refreshOfflineBooks]);

  const runLibrarySmartSearch = useCallback(async (overrideQuery?: string) => {
    const q = (overrideQuery ?? smartSearchQuery).trim();
    if (q.length < 2) {
      setSmartSearchError('يرجى إدخال كلمة بحث واحدة على الأقل (حرفين فأكثر).');
      return;
    }

    if (smartSearchAbortRef.current) {
      smartSearchAbortRef.current.abort();
      smartSearchAbortRef.current = null;
    }

    setSmartSearchQuery(q);
    setActiveTab('smart-search');
    setSmartSearchLoading(true);
    setSmartSearchError(null);
    setSmartSearchResult(null);

    const controller = new AbortController();
    smartSearchAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch(
        apiUrl(`/api/library/smart-search?q=${encodeURIComponent(q)}&lang=${encodeURIComponent(language)}`),
        { signal: controller.signal }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setSmartSearchError(
          data?.error || 'تعذّر إتمام البحث الذكي حالياً، يرجى المحاولة مرة أخرى.'
        );
        return;
      }
      setSmartSearchResult({
        query: data.query || q,
        totalMatches: Number(data.totalMatches) || 0,
        durationMs: typeof data.durationMs === 'number' ? data.durationMs : undefined,
        emptyMessageAr: data.emptyMessageAr,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : LIBRARY_SMART_SEARCH_SAMPLES,
        libraryMatches: Array.isArray(data.libraryMatches) ? data.libraryMatches : [],
        hadithMatches: Array.isArray(data.hadithMatches) ? data.hadithMatches : [],
        quranMatches: Array.isArray(data.quranMatches) ? data.quranMatches : []
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setSmartSearchError('انتهت مهلة البحث الذكي أو تم إلغاؤه. يمكنك إعادة المحاولة.');
      } else {
        setSmartSearchError('تعذّر الاتصال بخدمة البحث الذكي حالياً، يرجى المحاولة مرة أخرى.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (smartSearchAbortRef.current === controller) {
        smartSearchAbortRef.current = null;
      }
      setSmartSearchLoading(false);
    }
  }, [smartSearchQuery]);

  // Reset fallback pagination when filters change
  useEffect(() => {
    setVisibleBooksLimit(24);
  }, [selectedCategory, selectedAuthorId, statusFilter, searchQuery, bookSortMode]);

  const buildBooksQueryUrl = useCallback(
    (opts: {
      page: number;
      includeMeta: boolean;
      category: LibraryCategoryId | 'all';
      authorId: string | null;
      status: 'all' | BookFileStatus | 'offline-saved';
      search: string;
      sort: 'alphabetical' | 'category';
      offlineIds: string[];
    }) => {
      const params = new URLSearchParams();
      params.set('page', String(opts.page));
      params.set('limit', '24');
      params.set('compact', '1');
      params.set('sort', opts.sort);
      if (!opts.includeMeta) params.set('includeMeta', '0');
      if (opts.category !== 'all') params.set('category', opts.category);
      if (opts.authorId) params.set('authorId', opts.authorId);
      if (opts.status === 'offline-saved') {
        if (opts.offlineIds.length > 0) {
          params.set('bookIds', opts.offlineIds.join(','));
        }
      } else if (opts.status !== 'all') {
        params.set('status', opts.status);
      }
      if (opts.search.trim()) params.set('search', opts.search.trim());
      return `/api/library/catalog?${params.toString()}`;
    },
    []
  );

  const loadFullBookDetail = useCallback(async (bookId: string, forceRefresh = false) => {
    const detailUrl = `/api/library/books/${encodeURIComponent(bookId)}`;
    if (forceRefresh) invalidateFetchCache(detailUrl);
    setLoadingBookDetailId(bookId);
    try {
      const data = await cachedFetchJson<{ ok?: boolean; book?: LibraryBookRecord }>(detailUrl, {
        ttlMs: 120_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        forceRefresh
      });
      if (data?.book) {
        setBookDetailsById((prev) => ({ ...prev, [bookId]: data.book! }));
      }
    } catch {
      // keep compact card fallback if offline
    } finally {
      setLoadingBookDetailId((curr) => (curr === bookId ? null : curr));
    }
  }, []);

  const loadCatalogFromServer = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setCatalogError(null);
    const defaultPage1Url = '/api/library/catalog?page=1&limit=24&compact=1&sort=alphabetical';
    try {
      if (forceRefresh) {
        invalidateFetchCache('/api/library/catalog');
        setBookDetailsById({});
      }
      const data = await cachedFetchJson<{
        total?: number;
        totalActiveBooks?: number;
        page?: number;
        hasMore?: boolean;
        books?: CompactAwareBook[];
        categoryCounts?: Record<string, number>;
        authors?: AuthorWithCount[];
        report?: LibraryReportSnapshot;
        readingProgress?: Record<string, ReadingProgressEntry>;
      }>(defaultPage1Url, {
        ttlMs: 60_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        forceRefresh
      });
      if (Array.isArray(data.books)) setBooks(data.books);
      if (Array.isArray(data.authors)) setAuthors(data.authors);
      if (data.report) setReport(data.report);
      if (data.categoryCounts && typeof data.categoryCounts === 'object') {
        setServerCategoryCounts(data.categoryCounts);
      }
      const activeTotal =
        typeof data.totalActiveBooks === 'number'
          ? data.totalActiveBooks
          : data.report?.addedBooksCount || data.total || data.books?.length || 0;
      setTotalActiveBooks(activeTotal);
      setTotalMatchedBooks(typeof data.total === 'number' ? data.total : activeTotal);
      setCurrentPage(data.page || 1);
      setHasMoreBooks(Boolean(data.hasMore));
      if (data.readingProgress && typeof data.readingProgress === 'object') {
        setReadingProgress((prev) => ({ ...prev, ...data.readingProgress }));
      }
      setServerCatalogLoaded(true);
      if (Array.isArray(data.books) && data.books.length > 0) {
        try {
          localStorage.setItem(
            LIBRARY_OFFLINE_CATALOG_KEY,
            JSON.stringify({
              books: data.books,
              authors: data.authors,
              report: data.report,
              categoryCounts: data.categoryCounts,
              totalActiveBooks: activeTotal
            })
          );
        } catch {
          // ignore quota errors
        }
      }
    } catch {
      setCatalogError('تعذّر تحميل أحدث بيانات المكتبة الإسلامية من الخادم. تحقق من اتصال الإنترنت وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogFromServer();
  }, [loadCatalogFromServer]);

  const openBookInReader = useCallback(
    (
      book: LibraryBookRecord,
      att: {
        id: string;
        pdfUrl: string;
        originalName?: string;
        volumeTitle?: string;
        fileSizeBytes?: number;
      },
      customTitle?: string
    ) => {
      const key = makeOfflineBookKey(book.id, att.id);
      const localPage = readLocalSavedPage(book.id, att.id);
      const serverPage = readingProgress[key]?.page;
      const initialPage = localPage || serverPage;
      setActiveReader({
        bookId: book.id,
        pdfId: att.id,
        title: customTitle || (att.volumeTitle ? `${book.title} — ${att.volumeTitle}` : book.title),
        bookTitle: book.title,
        volumeTitle: att.volumeTitle,
        originalName: att.originalName || `${book.title}.pdf`,
        fileSizeBytes: att.fileSizeBytes,
        url: att.pdfUrl,
        initialPage
      });
    },
    [readingProgress]
  );

  const handleDownloadAttachment = useCallback(
    async (
      book: LibraryBookRecord,
      att: {
        id: string;
        pdfUrl: string;
        originalName?: string;
        volumeTitle?: string;
        fileSizeBytes?: number;
      },
      forceRedownload = false
    ) => {
      const key = makeOfflineBookKey(book.id, att.id);
      if (activeDownloads[key]) return;

      const controller = new AbortController();
      downloadAbortRefs.current[key] = controller;
      setDownloadNotice(null);
      setActiveDownloads((prev) => ({
        ...prev,
        [key]: {
          loadedBytes: 0,
          totalBytes: att.fileSizeBytes || 0,
          percent: 2,
          stage: 'connecting'
        }
      }));

      try {
        const result = await downloadBookForOfflineAndDevice({
          bookId: book.id,
          attachmentId: att.id,
          bookTitle: book.title,
          volumeTitle: att.volumeTitle,
          originalName: att.originalName || `${book.title}.pdf`,
          expectedSizeBytes: att.fileSizeBytes,
          fallbackDirectUrl: att.pdfUrl,
          forceRedownload,
          saveCopyToDevice: true,
          signal: controller.signal,
          onProgress: (p) => {
            setActiveDownloads((prev) => ({ ...prev, [key]: p }));
          }
        });

        setOfflineBooksMap((prev) => ({
          ...prev,
          [result.record.key]: result.record
        }));
        setDownloadNotice({
          kind: result.alreadyExisted ? 'info' : 'success',
          text: result.messageAr
        });
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          setDownloadNotice({
            kind: 'info',
            text: `تم إلغاء تحميل «${book.title}».`
          });
        } else {
          setDownloadNotice({
            kind: 'error',
            text: err instanceof Error ? err.message : 'تعذر تحميل ملف الكتاب حالياً.',
            retry: () => handleDownloadAttachment(book, att, forceRedownload)
          });
        }
      } finally {
        delete downloadAbortRefs.current[key];
        setActiveDownloads((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    [activeDownloads]
  );

  const handleCancelDownload = useCallback((bookId: string, attId: string) => {
    const key = makeOfflineBookKey(bookId, attId);
    downloadAbortRefs.current[key]?.abort();
  }, []);

  const handleReaderPageSaved = useCallback(
    (bId: string, pId: string, page: number, totalPages: number) => {
      setReadingProgress((prev) => ({
        ...prev,
        [`${bId}::${pId}`]: {
          bookId: bId,
          pdfId: pId,
          page,
          totalPages,
          updatedAt: new Date().toISOString()
        }
      }));
    },
    []
  );

  const handleReaderOfflineChanged = useCallback((meta: OfflineBookMeta) => {
    setOfflineBooksMap((prev) => ({ ...prev, [meta.key]: meta }));
  }, []);

  const handleCloseReader = useCallback(() => {
    setActiveReader(null);
  }, []);

  const offlineBookIds = useMemo(() => {
    const set = new Set<string>();
    Object.values(offlineBooksMap).forEach((m) => set.add(m.bookId));
    return set;
  }, [offlineBooksMap]);

  const activeBooks = useMemo(() => books.filter((b) => !b.deleted), [books]);
  const bookById = useMemo(() => new Map(activeBooks.map((b) => [b.id, b])), [activeBooks]);
  const selectedBook = selectedBookId
    ? bookDetailsById[selectedBookId] || bookById.get(selectedBookId) || null
    : null;

  // Fetch filtered/sorted page 1 from server whenever filters or debounced search change
  const fetchBooksPageFromServer = useCallback(
    async (pageNum: number, append: boolean) => {
      if (!serverCatalogLoaded) return;
      const offlineIdsArr = Array.from(offlineBookIds);
      if (statusFilter === 'offline-saved' && offlineIdsArr.length === 0) {
        setBooks([]);
        setTotalMatchedBooks(0);
        setCurrentPage(1);
        setHasMoreBooks(false);
        return;
      }

      const seq = ++booksFetchSeqRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoadingBooksPage(true);
      }

      const isDefaultQuery =
        pageNum === 1 &&
        selectedCategory === 'all' &&
        !selectedAuthorId &&
        statusFilter === 'all' &&
        !debouncedSearchQuery.trim() &&
        bookSortMode === 'alphabetical';

      const url = buildBooksQueryUrl({
        page: pageNum,
        includeMeta: isDefaultQuery,
        category: selectedCategory,
        authorId: selectedAuthorId,
        status: statusFilter,
        search: debouncedSearchQuery,
        sort: bookSortMode,
        offlineIds: offlineIdsArr
      });

      try {
        const data = await cachedFetchJson<{
          total?: number;
          totalActiveBooks?: number;
          page?: number;
          hasMore?: boolean;
          books?: CompactAwareBook[];
        }>(url, {
          ttlMs: 60_000,
          timeoutMs: DEFAULT_API_TIMEOUT_MS,
          retries: DEFAULT_API_RETRIES
        });
        if (seq !== booksFetchSeqRef.current) return;
        const incoming = Array.isArray(data.books) ? data.books : [];
        if (append) {
          setBooks((prev) => {
            const seen = new Set(prev.map((b) => b.id));
            const merged = [...prev];
            for (const b of incoming) {
              if (!seen.has(b.id)) {
                seen.add(b.id);
                merged.push(b);
              }
            }
            return merged;
          });
        } else {
          setBooks(incoming);
        }
        if (typeof data.total === 'number') setTotalMatchedBooks(data.total);
        if (typeof data.totalActiveBooks === 'number') setTotalActiveBooks(data.totalActiveBooks);
        setCurrentPage(data.page || pageNum);
        setHasMoreBooks(Boolean(data.hasMore));
      } catch {
        // retain current list on transient error
      } finally {
        if (seq === booksFetchSeqRef.current) {
          setLoadingMore(false);
          setLoadingBooksPage(false);
        }
      }
    },
    [
      serverCatalogLoaded,
      offlineBookIds,
      statusFilter,
      selectedCategory,
      selectedAuthorId,
      debouncedSearchQuery,
      bookSortMode,
      buildBooksQueryUrl
    ]
  );

  useEffect(() => {
    if (!serverCatalogLoaded) return;
    if (!filtersInitializedRef.current) {
      filtersInitializedRef.current = true;
      return;
    }
    fetchBooksPageFromServer(1, false);
  }, [
    serverCatalogLoaded,
    selectedCategory,
    selectedAuthorId,
    statusFilter,
    debouncedSearchQuery,
    bookSortMode,
    fetchBooksPageFromServer
  ]);

  const categoryCounts = useMemo(() => {
    const map = new Map<LibraryCategoryId, number>();
    for (const cat of LIBRARY_CATEGORIES) map.set(cat.id, 0);
    if (serverCategoryCounts) {
      for (const cat of LIBRARY_CATEGORIES) {
        map.set(cat.id, serverCategoryCounts[cat.id] || 0);
      }
      return map;
    }
    for (const book of activeBooks) {
      map.set(book.primaryCategory, (map.get(book.primaryCategory) || 0) + 1);
      for (const sec of book.secondaryCategories) {
        map.set(sec, (map.get(sec) || 0) + 1);
      }
    }
    return map;
  }, [activeBooks, serverCategoryCounts]);

  const filteredBooks = useMemo(() => {
    if (serverCatalogLoaded) {
      return activeBooks;
    }
    const list = activeBooks.filter((book) => {
      if (
        selectedCategory !== 'all' &&
        book.primaryCategory !== selectedCategory &&
        !book.secondaryCategories.includes(selectedCategory)
      ) {
        return false;
      }
      if (selectedAuthorId && book.authorId !== selectedAuthorId) {
        return false;
      }
      if (statusFilter === 'offline-saved') {
        if (!offlineBookIds.has(book.id)) return false;
      } else if (statusFilter === 'needs-review') {
        if (!book.needsReview) return false;
      } else if (statusFilter !== 'all' && getEffectiveBookStatus(book) !== statusFilter) {
        return false;
      }
      if (searchQuery.trim() && !matchesLibrarySearch(book, searchQuery, CATEGORY_MAP)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (bookSortMode === 'category') {
        const orderA = CATEGORY_MAP.get(a.primaryCategory)?.order ?? 99;
        const orderB = CATEGORY_MAP.get(b.primaryCategory)?.order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
      }
      return a.title.localeCompare(b.title, 'ar');
    });
  }, [
    serverCatalogLoaded,
    activeBooks,
    selectedCategory,
    selectedAuthorId,
    statusFilter,
    offlineBookIds,
    searchQuery,
    bookSortMode
  ]);

  const filteredAuthors = useMemo(() => {
    const q = normalizeLibraryArabic(authorSearchQuery);
    if (!q) return authors;
    return authors.filter((a) => {
      const hay = normalizeLibraryArabic(
        `${a.name} ${a.shortName} ${a.specialties.join(' ')} ${a.bio}`
      );
      return hay.includes(q);
    });
  }, [authors, authorSearchQuery]);

  const selectedAuthorObj = useMemo(
    () => authors.find((a) => a.id === selectedAuthorId) || null,
    [authors, selectedAuthorId]
  );

  const openCategoryBooks = (catId: LibraryCategoryId) => {
    setSelectedCategory(catId);
    setSelectedAuthorId(null);
    setSelectedBookId(null);
    setActiveTab('books');
  };

  const openAuthorBooks = (authorId: string) => {
    setSelectedAuthorId(authorId);
    setSelectedCategory('all');
    setSelectedBookId(null);
    setActiveTab('books');
  };

  const openBookDetail = (bookId: string) => {
    setSelectedBookId(bookId);
    setVolumeSearch('');
    setDetailUploadError(null);
    setDetailUploadStatus(null);
    if (!bookDetailsById[bookId]) {
      loadFullBookDetail(bookId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!initialBookId) return;
    setSelectedBookId(initialBookId);
    setVolumeSearch('');
    setDetailUploadError(null);
    setDetailUploadStatus(null);
    if (!bookDetailsById[initialBookId]) {
      loadFullBookDetail(initialBookId);
    }
    onClearInitialBookId?.();
  }, [initialBookId]);

  const statusBadge = (status: BookFileStatus) => {
    switch (status) {
      case 'pdf-attached':
        return {
          label: 'PDF مرفق',
          cls: 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/35'
        };
      case 'needs-review':
        return {
          label: 'يحتاج مراجعة',
          cls: 'bg-amber-600/15 text-amber-700 dark:text-amber-400 border-amber-500/35'
        };
      case 'upload-failed':
        return {
          label: 'فشل الرفع',
          cls: 'bg-rose-600/15 text-rose-600 dark:text-rose-400 border-rose-500/35'
        };
      default:
        return {
          label: 'لا يوجد ملف بعد',
          cls: 'bg-blue-600/15 text-blue-600 dark:text-blue-400 border-blue-500/35'
        };
    }
  };

  const triggerDetailPdfPicker = (volumeId?: string, replacePdfId?: string) => {
    if (!sessionOwnerToken) {
      setDetailUploadError('سجّل الدخول كمالك من تبويب «إدارة المكتبة» أو زر «إضافة كتاب» لإرفاق ملفات PDF.');
      return;
    }
    setDetailAttachVolId(volumeId);
    setDetailReplacePdfId(replacePdfId);
    setDetailUploadError(null);
    setTimeout(() => detailFileInputRef.current?.click(), 20);
  };

  const handleDetailPdfPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const pickedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (!pickedFiles.length || !selectedBook || !sessionOwnerToken) return;

    setDetailUploading(true);
    setDetailUploadError(null);
    let okCount = 0;

    for (let i = 0; i < pickedFiles.length; i++) {
      const file = pickedFiles[i];
      setDetailUploadProgress(1);
      setDetailUploadStatus(`جاري رفع ${file.name}...`);
      try {
        await uploadLibraryPdfResumable({
          file,
          bookId: selectedBook.id,
          ownerToken: sessionOwnerToken,
          volumeId: detailAttachVolId,
          replacePdfId: i === 0 ? detailReplacePdfId : undefined,
          onProgress: (ev) => {
            setDetailUploadProgress(ev.percent);
            setDetailUploadStatus(
              ev.stage === 'resuming'
                ? `استكمال الرفع (${ev.percent}%) — ${file.name}`
                : `جاري الرفع (${ev.percent}%) — ${file.name}`
            );
          }
        });
        okCount += 1;
      } catch (err) {
        setDetailUploadError(err instanceof Error ? err.message : 'فشل رفع الملف.');
      }
    }

    setDetailUploading(false);
    setDetailReplacePdfId(undefined);
    setDetailAttachVolId(undefined);
    if (okCount > 0) {
      setDetailUploadStatus(`تم حفظ ${okCount} ملف PDF في التخزين الدائم بنجاح.`);
      loadFullBookDetail(selectedBook.id, true);
      loadCatalogFromServer(true);
    } else {
      setDetailUploadStatus(null);
      loadCatalogFromServer(true);
    }
  };

  const handleDeleteDetailPdf = async (bookId: string, pdfId: string) => {
    if (!sessionOwnerToken) return;
    try {
      const res = await fetch(
        apiUrl(`/api/library/books/${encodeURIComponent(bookId)}/pdfs/${encodeURIComponent(pdfId)}`),
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${sessionOwnerToken}` }
        }
      );
      if (res.ok) {
        setDetailUploadStatus('تم حذف ملف PDF من التخزين الدائم.');
        loadFullBookDetail(bookId, true);
        loadCatalogFromServer(true);
      }
    } catch {
      setDetailUploadError('تعذر حذف الملف.');
    }
  };

  const surfaceCard = isLight
    ? 'bg-white border-stone-200/90 text-stone-900 shadow-sm'
    : 'bg-[#161c18] border-white/10 text-neutral-100';
  const inputStyle = isLight
    ? 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
    : 'bg-[#101412] border-white/15 text-neutral-100 placeholder:text-neutral-500 focus:border-emerald-500';

  // =========================================================================
  // BOOK DETAIL VIEW (MULTI-PDF + RESUMABLE UPLOAD + VOLUMES + READER)
  // =========================================================================
  if (selectedBook) {
    const primaryCat = CATEGORY_MAP.get(selectedBook.primaryCategory);
    const badge = statusBadge(getEffectiveBookStatus(selectedBook));
    const effectiveVolumesLabel = getEffectiveVolumesLabel(selectedBook, language);
    const effectiveVolumes = getEffectiveBookVolumes(selectedBook);
    const filteredVolumes = effectiveVolumes.filter((v) => {
      if (!volumeSearch.trim()) return true;
      const q = normalizeLibraryArabic(volumeSearch);
      return normalizeLibraryArabic(`${v.number} ${v.title} ${v.description || ''} ${v.pdfFileName || ''}`).includes(q);
    });

    return (
      <div className="pb-28 pt-2 max-w-5xl mx-auto space-y-5" dir={getLanguageDir(language)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedBookId(null)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition ${
              isLight
                ? 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
                : 'bg-[#161c18] border-white/10 text-neutral-100 hover:bg-white/5'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى المكتبة
          </button>
          <span className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${badge.cls}`}>
            {badge.label}
          </span>
        </div>

        <input
          ref={detailFileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple={!detailReplacePdfId}
          onChange={handleDetailPdfPicked}
          className="hidden"
        />

        <div className={`rounded-3xl border overflow-hidden ${surfaceCard}`}>
          <div
            className="p-6 sm:p-8 text-white"
            style={{ backgroundColor: primaryCat?.cardBgHex || '#06684E' }}
          >
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {primaryCat && (
                <button
                  type="button"
                  onClick={() => openCategoryBooks(primaryCat.id)}
                  className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold"
                >
                  {primaryCat.label}
                </button>
              )}
              {selectedBook.secondaryCategories.map((scId) => {
                const sc = CATEGORY_MAP.get(scId);
                if (!sc) return null;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => openCategoryBooks(sc.id)}
                    className="px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-[11px] font-semibold"
                  >
                    {sc.shortLabel}
                  </button>
                );
              })}
            </div>

            <h1 data-arabic-exempt="true" className="text-2xl sm:text-3xl font-extrabold leading-snug">
              {selectedBook.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openAuthorBooks(selectedBook.authorId)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold"
              >
                <Users className="w-4 h-4" />
                <span data-arabic-exempt="true">{selectedBook.authorName}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black/20 text-xs font-bold">
                <Layers className="w-4 h-4" />
                {effectiveVolumesLabel}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {selectedBook.needsReview && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    بطاقة تحتاج مراجعة توثيقية
                  </div>
                  <p className="text-xs opacity-85 leading-relaxed">
                    {selectedBook.reviewNote || 'يمكن مراجعة النسبة أو نقل الكتاب إلى المؤلف الصحيح من لوحة الإدارة.'}
                  </p>
                </div>
              </div>
            )}

            {selectedBook.bundledFilesNote && (
              <div className="rounded-2xl border border-blue-500/35 bg-blue-500/10 p-4 text-xs leading-relaxed">
                <span className="font-extrabold">ملاحظة تجميع الملفات: </span>
                {selectedBook.bundledFilesNote}
              </div>
            )}

            <p className="text-sm leading-relaxed opacity-90">{selectedBook.summary}</p>

            {/* Attached PDFs Section */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ملفات PDF المرفقة للكتاب ({selectedBook.pdfAttachments?.length || 0})
                </h2>
                <button
                  type="button"
                  disabled={detailUploading}
                  onClick={() => triggerDetailPdfPicker(undefined, undefined)}
                  className="px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  إرفاق ملف PDF جديد
                </button>
              </div>

              {detailUploading && (
                <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>{detailUploadStatus}</span>
                    <span className="text-emerald-500">{detailUploadProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-current/10 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${detailUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {detailUploadError && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-500 font-bold">
                  {detailUploadError}
                </div>
              )}
              {!detailUploading && detailUploadStatus && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-500 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {detailUploadStatus}
                </div>
              )}

              {downloadNotice && (
                <div
                  role="status"
                  data-testid="library-download-notice"
                  className={`rounded-2xl border p-3.5 text-xs font-bold flex items-center justify-between gap-2 ${
                    downloadNotice.kind === 'error'
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : downloadNotice.kind === 'info'
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {downloadNotice.kind === 'error' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    {downloadNotice.text}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {downloadNotice.kind === 'error' && downloadNotice.retry && (
                      <button
                        type="button"
                        onClick={downloadNotice.retry}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                      >
                        إعادة المحاولة
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDownloadNotice(null)}
                      className="p-1 rounded-lg hover:bg-black/10"
                      aria-label="إغلاق الإشعار"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {loadingBookDetailId === selectedBook.id && !bookDetailsById[selectedBook.id] ? (
                <div
                  className={`rounded-2xl border p-5 text-center flex items-center justify-center gap-2 text-xs font-bold ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101512] border-white/10'
                  }`}
                >
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
                  <span>جارٍ تحميل جميع أجزاء ومرفقات الكتاب...</span>
                </div>
              ) : (!selectedBook.pdfAttachments || selectedBook.pdfAttachments.length === 0) ? (
                <div
                  className={`rounded-2xl border p-5 text-center space-y-2 ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101512] border-white/10'
                  }`}
                >
                  <div className="text-sm font-bold">لا يوجد ملف بعد</div>
                  <p className="text-xs opacity-70">
                    لا يوجد ملف PDF مرفق لهذا الكتاب حالياً. يمكن للمالك إرفاق ملف PDF واحد أو عدة مجلدات لاحقاً.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedBook.pdfAttachments.map((att) => {
                    const attKey = makeOfflineBookKey(selectedBook.id, att.id);
                    const prog = readingProgress[attKey];
                    const localSavedPage = readLocalSavedPage(selectedBook.id, att.id);
                    const lastPage = localSavedPage || prog?.page;
                    const offlineMeta = offlineBooksMap[attKey];
                    const dlProgress = activeDownloads[attKey];
                    const fmt = detectBookFormatByName(att.originalName || att.pdfUrl);

                    return (
                      <div
                        key={att.id}
                        className={`rounded-2xl border p-4 space-y-2.5 ${
                          isLight ? 'bg-emerald-50/40 border-emerald-200' : 'bg-emerald-950/15 border-emerald-500/25'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="font-extrabold text-sm truncate flex items-center gap-2">
                              <span className="truncate">{att.volumeTitle || att.originalName}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                                {formatLabelArabic(fmt.format)}
                              </span>
                            </div>
                            <div className="text-xs opacity-75 flex flex-wrap items-center gap-2">
                              <span>الحجم: {formatFileSizeArabic(att.fileSizeBytes)}</span>
                              {att.volumeTitle && <span className="truncate max-w-[240px]">• {att.originalName}</span>}
                              {lastPage && lastPage > 1 && (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
                                  <Bookmark className="w-3.5 h-3.5" />
                                  آخر صفحة: {lastPage}{prog?.totalPages ? ` / ${prog.totalPages}` : ''}
                                </span>
                              )}
                              {offlineMeta && (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                                  <WifiOff className="w-3.5 h-3.5" />
                                  محفوظ دون إنترنت
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              data-testid={`detail-view-btn-${att.id}`}
                              onClick={() => openBookInReader(selectedBook, att)}
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                            >
                              <BookOpen className="w-4 h-4" />
                              {lastPage && lastPage > 1 ? `عرض (ص ${lastPage})` : 'عرض'}
                            </button>

                            {dlProgress ? (
                              <button
                                type="button"
                                onClick={() => handleCancelDownload(selectedBook.id, att.id)}
                                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 tabular-nums"
                              >
                                <X className="w-3.5 h-3.5" />
                                جاري التحميل {dlProgress.percent}%
                              </button>
                            ) : offlineMeta ? (
                              <button
                                type="button"
                                data-testid={`detail-redownload-btn-${att.id}`}
                                onClick={() => handleDownloadAttachment(selectedBook, att, true)}
                                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                                  isLight
                                    ? 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                    : 'bg-emerald-950/30 border-emerald-500/35 text-emerald-300 hover:bg-emerald-900/35'
                                }`}
                                title="محفوظ مسبقاً — اضغط لإعادة التحميل"
                              >
                                <RotateCw className="w-3.5 h-3.5" />
                                إعادة التحميل
                              </button>
                            ) : (
                              <button
                                type="button"
                                data-testid={`detail-download-btn-${att.id}`}
                                onClick={() => handleDownloadAttachment(selectedBook, att, false)}
                                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                                  isLight
                                    ? 'bg-white border-stone-300 text-stone-800 hover:bg-stone-50'
                                    : 'bg-[#101512] border-white/15 text-neutral-100 hover:bg-white/10'
                                }`}
                              >
                                <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                تحميل
                              </button>
                            )}

                            {sessionOwnerToken && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => triggerDetailPdfPicker(undefined, att.id)}
                                  className="min-h-[40px] px-3 py-2 rounded-xl bg-blue-600/15 text-blue-500 text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  استبدال
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDetailPdf(selectedBook.id, att.id)}
                                  className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-600/15 text-rose-500 text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  حذف
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {dlProgress && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold opacity-80 tabular-nums">
                              <span>
                                {dlProgress.stage === 'verifying'
                                  ? 'التحقق من سلامة الملف...'
                                  : dlProgress.stage === 'saving'
                                  ? 'الحفظ في مجلد «ترجمان القرآن» والتخزين المحلي...'
                                  : 'جاري تحميل ملف الكتاب...'}
                              </span>
                              <span>{dlProgress.percent}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-current/10 overflow-hidden">
                              <div
                                className="h-full bg-[#06684E] transition-all"
                                style={{ width: `${dlProgress.percent}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Structured Volumes List */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  الأجزاء والمجلدات ({effectiveVolumes.length})
                </h2>
                {effectiveVolumes.length > 6 && (
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={volumeSearch}
                      onChange={(e) => setVolumeSearch(e.target.value)}
                      placeholder="ابحث داخل الأجزاء..."
                      className={`w-full rounded-xl border pr-9 pl-3 py-2 text-xs outline-none ${inputStyle}`}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredVolumes.map((vol) => {
                  const matchedAtt =
                    selectedBook.pdfAttachments?.find(
                      (a) =>
                        (vol.pdfAttachmentId && a.id === vol.pdfAttachmentId) ||
                        (vol.pdfUrl && a.pdfUrl === vol.pdfUrl)
                    ) || undefined;
                  const effectiveAttId = matchedAtt?.id || vol.pdfAttachmentId || vol.id;
                  const volKey = makeOfflineBookKey(selectedBook.id, effectiveAttId);
                  const volProg = readingProgress[volKey];
                  const volLastPage = readLocalSavedPage(selectedBook.id, effectiveAttId) || volProg?.page;
                  const volOffline = offlineBooksMap[volKey];
                  const volDl = activeDownloads[volKey];

                  return (
                    <div
                      key={vol.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                        isLight ? 'bg-stone-50/80 border-stone-200' : 'bg-[#101512] border-white/10'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-emerald-600/15 text-emerald-600 dark:text-emerald-400">
                            {language === 'en'
                              ? `Volume ${vol.number}`
                              : language === 'tr'
                              ? `${vol.number}. Cilt`
                              : language === 'ku'
                              ? `بەرگی ${Number.isFinite(Number(vol.number)) ? formatLocalizedNumber(Number(vol.number), language) : vol.number}`
                              : `الجزء ${vol.number}`}
                          </span>
                          <span className="text-[11px] font-bold opacity-75">
                            {volOffline
                              ? 'محفوظ دون إنترنت'
                              : vol.pdfUrl
                              ? 'متاح للعرض والتحميل'
                              : 'لا يوجد ملف بعد'}
                          </span>
                        </div>
                        <h3 data-arabic-exempt="true" className="font-bold text-sm">{vol.title}</h3>
                        {vol.description && (
                          <p className="text-xs opacity-75 leading-relaxed">{vol.description}</p>
                        )}
                        {vol.fileSizeBytes && (
                          <p className="text-[11px] opacity-65">
                            {vol.pdfFileName} ({formatFileSizeArabic(vol.fileSizeBytes)})
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {vol.pdfUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                openBookInReader(
                                  selectedBook,
                                  {
                                    id: effectiveAttId,
                                    pdfUrl: vol.pdfUrl!,
                                    originalName: matchedAtt?.originalName || vol.pdfFileName || `${vol.title}.pdf`,
                                    volumeTitle: vol.title,
                                    fileSizeBytes: matchedAtt?.fileSizeBytes || vol.fileSizeBytes
                                  },
                                  `${selectedBook.title} — ${vol.title}`
                                )
                              }
                              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              {volLastPage && volLastPage > 1 ? `عرض (ص ${volLastPage})` : 'عرض الجزء'}
                            </button>

                            {volDl ? (
                              <button
                                type="button"
                                onClick={() => handleCancelDownload(selectedBook.id, effectiveAttId)}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 tabular-nums"
                              >
                                <X className="w-3.5 h-3.5" />
                                {volDl.percent}%
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadAttachment(
                                    selectedBook,
                                    {
                                      id: effectiveAttId,
                                      pdfUrl: vol.pdfUrl!,
                                      originalName: matchedAtt?.originalName || vol.pdfFileName || `${vol.title}.pdf`,
                                      volumeTitle: vol.title,
                                      fileSizeBytes: matchedAtt?.fileSizeBytes || vol.fileSizeBytes
                                    },
                                    Boolean(volOffline)
                                  )
                                }
                                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 ${
                                  isLight
                                    ? 'bg-white border-stone-300 text-stone-800 hover:bg-stone-100'
                                    : 'bg-white/5 border-white/15 text-neutral-100 hover:bg-white/10'
                                }`}
                              >
                                {volOffline ? (
                                  <>
                                    <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                                    إعادة التحميل
                                  </>
                                ) : (
                                  <>
                                    <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    تحميل
                                  </>
                                )}
                              </button>
                            )}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => triggerDetailPdfPicker(vol.id, vol.pdfAttachmentId)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-600 dark:text-blue-400 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {vol.pdfUrl ? 'استبدال PDF الجزء' : 'إرفاق PDF لهذا الجزء'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {activeReader && (
          <IslamicLibraryPdfReader
            bookId={activeReader.bookId}
            pdfId={activeReader.pdfId}
            title={activeReader.title}
            bookTitle={activeReader.bookTitle}
            volumeTitle={activeReader.volumeTitle}
            originalName={activeReader.originalName}
            fileSizeBytes={activeReader.fileSizeBytes}
            pdfUrl={activeReader.url}
            initialPage={activeReader.initialPage}
            theme={theme}
            onClose={handleCloseReader}
            onOfflineStatusChanged={handleReaderOfflineChanged}
            onPageSaved={handleReaderPageSaved}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // MAIN LIBRARY PORTAL
  // =========================================================================
  return (
    <div className="pb-28 pt-2 max-w-6xl mx-auto space-y-6" dir={getLanguageDir(language)}>
      {/* Top Hero Banner with Prominent «إضافة كتاب» Button */}
      <div
        className={`rounded-3xl border p-5 sm:p-7 relative overflow-hidden ${
          isLight
            ? 'bg-gradient-to-l from-[#06684E] via-[#0B5B4A] to-[#1C3D7A] border-emerald-800/30 text-white'
            : 'bg-gradient-to-l from-[#064e3b] via-[#0d3b3e] to-[#172c57] border-emerald-500/25 text-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                العودة للرئيسية
              </button>
              <button
                type="button"
                onClick={() => setShowAddBookModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs sm:text-sm font-extrabold shadow-md transition"
              >
                <Plus className="w-4 h-4" />
                إضافة كتاب
              </button>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
              <Library className="w-7 h-7 text-amber-300 shrink-0" />
              المكتبة الإسلامية الشاملة
            </h1>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              {language === 'en'
                ? 'Includes all books and authors from the complete catalog across 15 scholarly disciplines, with colorful author cards, permanent resumable PDF uploads from your phone, and a built-in PDF reader that saves your last page and supports search and zoom.'
                : language === 'tr'
                ? 'Tam katalogdaki tüm kitapları ve müellifleri 15 ilmi disipline ayrılmış olarak sunar; renkli müellif kartları, telefondan kalıcı PDF yükleme ve son sayfayı kaydedip arama ile yakınlaştırmayı destekleyen yerleşik PDF okuyucu içerir.'
                : language === 'ku'
                ? 'هەموو کتێب و نووسەرانی پێڕستی تەواو لەخۆ دەگرێت بەسەر ١٥ بەشی زانستیدا دابەشکراوە، لەگەڵ کارتی ڕەنگاوڕەنگی نووسەران، بارکردنی هەمیشەیی فایلەکانی PDF لە مۆبایلەوە، و خوێنەری ناوخۆیی PDF کە دوایین لاپەڕە هەڵدەگرێت و پشتگیری گەڕان و گەورەکردن دەکات.'
                : 'تضم جميع الكتب والمؤلفين من القائمة الكاملة موزعة على ١٥ تخصصاً علمياً، مع بطاقات مؤلفين ملونة، ورفع متدرج دائم لملفات PDF من الهاتف، وقارئ PDF داخلي يحفظ آخر صفحة ويدعم البحث والتكبير.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full lg:w-auto">
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold">{report.addedBooksCount}</div>
              <div className="text-[11px] text-white/85">كتاباً مسجلاً</div>
            </div>
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold">{report.authorsCount}</div>
              <div className="text-[11px] text-white/85">مؤلفاً وعالماً</div>
            </div>
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold">{report.booksWithPdfCount}</div>
              <div className="text-[11px] text-white/85">PDF مرفق</div>
            </div>
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold">{report.booksAwaitingPdfCount}</div>
              <div className="text-[11px] text-white/85">بانتظار PDF</div>
            </div>
          </div>
        </div>

        {/* Instant Global Search + Smart Search Trigger */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim().length >= 2) {
              runLibrarySmartSearch(searchQuery.trim());
            }
          }}
          className="mt-5 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim() && activeTab !== 'books' && activeTab !== 'smart-search') {
                  setActiveTab('books');
                }
              }}
              placeholder="ابحث عن أي كتاب أو مؤلف أو تخصص أو جزء من مجلد (اضغط Enter للبحث الذكي)..."
              className="w-full rounded-2xl bg-white/15 border border-white/25 pr-12 pl-10 py-3 text-sm text-white placeholder:text-white/75 outline-none focus:bg-white/20 focus:border-white/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            )}
          </div>
          <button
            type="submit"
            data-testid="library-hero-smart-search-btn"
            onClick={(e) => {
              e.preventDefault();
              if (searchQuery.trim().length >= 2) {
                runLibrarySmartSearch(searchQuery.trim());
              } else {
                setActiveTab('smart-search');
              }
            }}
            className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>البحث الذكي</span>
          </button>
        </form>
      </div>

      {/* Loading / Final Error Notice with Retry */}
      {loading && !serverCatalogLoaded && (
        <div className={`rounded-2xl border p-3.5 text-xs font-bold flex items-center justify-center gap-2 ${surfaceCard}`}>
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          <span>جارٍ تحميل فهرس المكتبة الإسلامية الكامل من الخادم...</span>
        </div>
      )}

      {!loading && catalogError && (
        <div
          role="alert"
          data-testid="library-catalog-error"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-bold text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{catalogError}</span>
          </span>
          <button
            type="button"
            onClick={() => loadCatalogFromServer(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'categories' as LibraryMainTab, label: 'التصنيفات الـ ١٥', icon: <Layers className="w-4 h-4" /> },
            { id: 'authors' as LibraryMainTab, label: `المؤلفون (${authors.length})`, icon: <Users className="w-4 h-4" /> },
            { id: 'books' as LibraryMainTab, label: `فهرس الكتب (${totalActiveBooks})`, icon: <BookOpen className="w-4 h-4" /> },
            { id: 'smart-search' as LibraryMainTab, label: 'البحث الذكي', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'report' as LibraryMainTab, label: 'تقرير الإنجاز الحقيقي', icon: <BarChart3 className="w-4 h-4" /> },
            { id: 'admin' as LibraryMainTab, label: 'إدارة المكتبة', icon: <Settings className="w-4 h-4" /> }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-2 border transition ${
                activeTab === tab.id
                  ? 'bg-[#06684E] text-white border-[#06684E] shadow-md'
                  : isLight
                  ? 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                  : 'bg-[#161c18] border-white/10 text-neutral-300 hover:bg-white/5'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAddBookModal(true)}
          className="px-4 py-2.5 rounded-2xl bg-[#1C3D7A] hover:bg-blue-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          إضافة كتاب وإرفاق PDF
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: 15 PRIMARY COLORED CATEGORIES */}
      {/* =================================================================== */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">التصنيفات العلمية الرئيسية (١٥ تخصصاً)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LIBRARY_CATEGORIES.map((cat) => {
              const count = categoryCounts.get(cat.id) || 0;
              const viewCatCta =
                language === 'en'
                  ? 'View Category Books →'
                  : language === 'tr'
                  ? 'Kategori Kitaplarını Göster →'
                  : language === 'ku'
                  ? 'کتێبەکانی بەشەکە ببینە ←'
                  : 'عرض كتب التخصص ←';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => openCategoryBooks(cat.id)}
                  className={`${isRtlLanguage(language) ? 'text-right' : 'text-left'} rounded-3xl p-5 text-white transition-transform hover:-translate-y-0.5 shadow-md flex flex-col justify-between min-h-[146px]`}
                  style={{ backgroundColor: cat.cardBgHex }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-white/15">
                        {formatLocalizedNumber(cat.order, language)}
                      </span>
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-black/20">
                        {formatLocalizedUnitCount(count, 'book', language)}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold leading-snug">{cat.label}</h3>
                    <p className="text-xs text-white/85 leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                  <div className="pt-3 text-xs font-bold text-white/95 flex items-center justify-end">
                    {viewCatCta}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: COLORFUL AUTHOR CARDS (FULL NAMES, NO PORTRAITS) */}
      {/* =================================================================== */}
      {activeTab === 'authors' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">بطاقات المؤلفين ({filteredAuthors.length})</h2>
              <p className="text-xs opacity-75 mt-0.5">
                اضغط على بطاقة أي مؤلف لعرض جميع مؤلفاته مرتبة أبجدياً أو حسب التخصص.
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={authorSearchQuery}
                onChange={(e) => setAuthorSearchQuery(e.target.value)}
                placeholder="ابحث باسم المؤلف أو التخصص..."
                className={`w-full rounded-2xl border pr-10 pl-4 py-2.5 text-xs outline-none ${inputStyle}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAuthors.map((author) => {
              const viewWorksCta =
                language === 'en'
                  ? 'View Works →'
                  : language === 'tr'
                  ? 'Eserleri Göster →'
                  : language === 'ku'
                  ? 'بەرهەمەکان ببینە ←'
                  : 'عرض المؤلفات ←';
              return (
                <button
                  key={author.id}
                  type="button"
                  onClick={() => openAuthorBooks(author.id)}
                  className={`${isRtlLanguage(language) ? 'text-right' : 'text-left'} rounded-3xl p-5 sm:p-6 text-white shadow-md transition-transform hover:-translate-y-0.5 flex flex-col justify-between min-h-[168px]`}
                  style={{ backgroundColor: author.cardColorHex }}
                >
                  <div className="space-y-2.5">
                    <h3
                      data-arabic-exempt="true"
                      className="text-base sm:text-lg font-extrabold leading-snug text-white"
                    >
                      {author.name}
                    </h3>
                    <p className="text-xs font-medium text-white/90 leading-relaxed">
                      {author.specialties.join(' • ')}
                    </p>
                  </div>

                  <div className="pt-4 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white/95">
                    <span>{viewWorksCta}</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-black/20">
                      {formatLocalizedUnitCount(author.booksCount, 'work', language)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: FULL BOOKS DIRECTORY + SORT (ALPHABETICAL / CATEGORY) */}
      {/* =================================================================== */}
      {activeTab === 'books' && (
        <div className="space-y-4">
          <div className={`rounded-3xl border p-4 space-y-3 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as LibraryCategoryId | 'all')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${inputStyle}`}
                >
                  <option value="all">جميع التصنيفات الـ ١٥ ({totalActiveBooks})</option>
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.order}. {c.label} ({categoryCounts.get(c.id) || 0})
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | BookFileStatus | 'offline-saved')
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${inputStyle}`}
                >
                  <option value="all">كل الحالات</option>
                  <option value="pdf-attached">PDF مرفق</option>
                  <option value="offline-saved">محفوظة دون إنترنت ({offlineBookIds.size})</option>
                  <option value="awaiting-pdf">لا يوجد ملف بعد</option>
                  <option value="needs-review">يحتاج مراجعة</option>
                  <option value="upload-failed">فشل الرفع</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setBookSortMode((m) => (m === 'alphabetical' ? 'category' : 'alphabetical'))
                  }
                  className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${inputStyle}`}
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
                  الترتيب: {bookSortMode === 'alphabetical' ? 'أبجدياً' : 'حسب التخصص'}
                </button>
              </div>

              <div className="text-xs font-bold opacity-75">
                {(() => {
                  const shown = serverCatalogLoaded
                    ? filteredBooks.length
                    : Math.min(filteredBooks.length, visibleBooksLimit);
                  const total = serverCatalogLoaded ? totalMatchedBooks : filteredBooks.length;
                  const base =
                    language === 'en'
                      ? `Showing ${shown} of ${total} ${total === 1 ? 'book' : 'books'}`
                      : language === 'tr'
                      ? `${total} kitaptan ${shown} tanesi gösteriliyor`
                      : language === 'ku'
                      ? `پیشاندانی ${formatLocalizedNumber(shown, language)} لە ${formatLocalizedNumber(total, language)} کتێب`
                      : `عرض ${shown} من ${total} كتاب`;
                  const offlineSuffix =
                    offlineBookIds.size > 0
                      ? language === 'en'
                        ? ` · ${offlineBookIds.size} offline`
                        : language === 'tr'
                        ? ` · ${offlineBookIds.size} çevrimdışı`
                        : language === 'ku'
                        ? ` · ${formatLocalizedNumber(offlineBookIds.size, language)} بێ ئینتەرنێت`
                        : ` · ${offlineBookIds.size} دون إنترنت`
                      : '';
                  const loadingSuffix =
                    loading || loadingBooksPage
                      ? language === 'en'
                        ? ' · Updating...'
                        : language === 'tr'
                        ? ' · Güncelleniyor...'
                        : language === 'ku'
                        ? ' · نوێ دەکرێتەوە...'
                        : ' · جاري التحديث...'
                      : '';
                  return `${base}${offlineSuffix}${loadingSuffix}`;
                })()}
              </div>
            </div>

            {downloadNotice && (
              <div
                role="status"
                data-testid="library-download-notice"
                className={`rounded-2xl border p-3.5 text-xs font-bold flex items-center justify-between gap-2 ${
                  downloadNotice.kind === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : downloadNotice.kind === 'info'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  {downloadNotice.kind === 'error' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  {downloadNotice.text}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {downloadNotice.kind === 'error' && downloadNotice.retry && (
                    <button
                      type="button"
                      onClick={downloadNotice.retry}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                    >
                      إعادة المحاولة
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDownloadNotice(null)}
                    className="p-1 rounded-lg hover:bg-black/10"
                    aria-label="إغلاق الإشعار"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {selectedAuthorObj && (
              <div
                className="rounded-2xl p-4 text-white flex flex-wrap items-center justify-between gap-3"
                style={{ backgroundColor: selectedAuthorObj.cardColorHex }}
              >
                <div className="space-y-1">
                  <div data-arabic-exempt="true" className="text-base font-extrabold">{selectedAuthorObj.name}</div>
                  <div className="text-xs text-white/90">
                    {selectedAuthorObj.deathYear ? `${selectedAuthorObj.deathYear} • ` : ''}
                    {selectedAuthorObj.specialties.join(' • ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAuthorId(null)}
                  className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  عرض جميع المؤلفين
                </button>
              </div>
            )}
          </div>

          {filteredBooks.length === 0 ? (
            <div className={`rounded-3xl border p-10 text-center space-y-3 ${surfaceCard}`}>
              <BookOpen className="w-10 h-10 mx-auto opacity-40" />
              <div className="font-extrabold text-base">لا توجد كتب مطابقة للبحث الحالي</div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedAuthorId(null);
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#06684E] text-white text-xs font-bold"
              >
                إعادة ضبط الفلاتر
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(serverCatalogLoaded ? filteredBooks : filteredBooks.slice(0, visibleBooksLimit)).map((book) => {
                  const primaryCat = CATEGORY_MAP.get(book.primaryCategory);
                  const badge = statusBadge(getEffectiveBookStatus(book));
                  const effectiveVolumesLabel = getEffectiveVolumesLabel(book, language);
                  const firstPdf = book.pdfAttachments?.[0];
                  const firstKey = firstPdf ? makeOfflineBookKey(book.id, firstPdf.id) : '';
                  const prog = firstKey ? readingProgress[firstKey] : undefined;
                  const localLastPage = firstPdf ? readLocalSavedPage(book.id, firstPdf.id) : undefined;
                  const lastPage = localLastPage || prog?.page;
                  const offlineMeta = firstKey ? offlineBooksMap[firstKey] : undefined;
                  const dlProgress = firstKey ? activeDownloads[firstKey] : undefined;

                  return (
                    <div
                      key={book.id}
                      data-testid={`library-book-card-${book.id}`}
                      className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition hover:shadow-md ${surfaceCard}`}
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="text-[11px] font-bold px-2.5 py-1 rounded-lg text-white"
                            style={{ backgroundColor: primaryCat?.cardBgHex || '#06684E' }}
                          >
                            {primaryCat?.shortLabel}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {offlineMeta && (
                              <span className="text-[11px] font-bold px-2 py-1 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                                <WifiOff className="w-3 h-3" />
                                دون إنترنت
                              </span>
                            )}
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openBookDetail(book.id)}
                          className={`${isRtlLanguage(language) ? 'text-right' : 'text-left'} block w-full group`}
                        >
                          <h3
                            data-arabic-exempt="true"
                            className="text-base font-extrabold leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition"
                          >
                            {book.title}
                          </h3>
                        </button>

                        <div className="flex flex-wrap items-center gap-2 text-xs opacity-80">
                          <button
                            type="button"
                            onClick={() => openAuthorBooks(book.authorId)}
                            className={`font-bold hover:underline ${isRtlLanguage(language) ? 'text-right' : 'text-left'}`}
                          >
                            <span data-arabic-exempt="true">{book.authorName}</span>
                          </button>
                          <span>•</span>
                          <span>{effectiveVolumesLabel}</span>
                          {firstPdf?.fileSizeBytes ? (
                            <>
                              <span>•</span>
                              <span>{formatFileSizeArabic(firstPdf.fileSizeBytes)}</span>
                            </>
                          ) : null}
                        </div>

                        {book.bundledFilesNote && (
                          <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                            {book.bundledFilesNote}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 pt-3 border-t border-current/10">
                        <div className="flex flex-wrap items-center gap-2">
                          {firstPdf && (
                            <>
                              <button
                                type="button"
                                data-testid={`library-view-btn-${book.id}`}
                                onClick={() => openBookInReader(book, firstPdf, book.title)}
                                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                {lastPage && lastPage > 1 ? `عرض (ص ${lastPage})` : 'عرض'}
                              </button>

                              {dlProgress ? (
                                <button
                                  type="button"
                                  data-testid={`library-cancel-download-btn-${book.id}`}
                                  onClick={() => handleCancelDownload(book.id, firstPdf.id)}
                                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 tabular-nums"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  {dlProgress.percent}%
                                </button>
                              ) : offlineMeta ? (
                                <button
                                  type="button"
                                  data-testid={`library-redownload-btn-${book.id}`}
                                  onClick={() => handleDownloadAttachment(book, firstPdf, true)}
                                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                                    isLight
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                                      : 'bg-emerald-950/35 border-emerald-500/35 text-emerald-300 hover:bg-emerald-900/40'
                                  }`}
                                  title="الكتاب محفوظ على جهازك — اضغط لإعادة التحميل"
                                >
                                  <RotateCw className="w-3.5 h-3.5" />
                                  إعادة التحميل
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`library-download-btn-${book.id}`}
                                  onClick={() => handleDownloadAttachment(book, firstPdf, false)}
                                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                                    isLight
                                      ? 'bg-stone-50 border-stone-300 text-stone-800 hover:bg-stone-100'
                                      : 'bg-white/5 border-white/15 text-neutral-100 hover:bg-white/10'
                                  }`}
                                >
                                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  تحميل
                                </button>
                              )}
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => openBookDetail(book.id)}
                            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                              firstPdf
                                ? isLight
                                  ? 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                                  : 'bg-white/8 hover:bg-white/12 text-neutral-200'
                                : 'bg-[#06684E] hover:bg-emerald-700 text-white font-extrabold'
                            }`}
                          >
                            التفاصيل والأجزاء ({getEffectiveVolumesCount(book)})
                          </button>
                        </div>

                        {dlProgress && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold opacity-80 tabular-nums">
                              <span>
                                {dlProgress.stage === 'verifying'
                                  ? 'التحقق من الملف...'
                                  : dlProgress.stage === 'saving'
                                  ? 'الحفظ دون إنترنت...'
                                  : 'جاري التحميل...'}
                              </span>
                              <span>{dlProgress.percent}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-current/10 overflow-hidden">
                              <div
                                className="h-full bg-[#06684E] transition-all"
                                style={{ width: `${dlProgress.percent}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {(serverCatalogLoaded ? hasMoreBooks : filteredBooks.length > visibleBooksLimit) && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => {
                      if (serverCatalogLoaded) {
                        fetchBooksPageFromServer(currentPage + 1, true);
                      } else {
                        setVisibleBooksLimit((prev) => prev + 24);
                      }
                    }}
                    className="px-6 py-2.5 rounded-2xl bg-[#06684E] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer inline-flex items-center gap-2"
                  >
                    {loadingMore && <RefreshCw className="w-4 h-4 animate-spin" />}
                    {loadingMore
                      ? 'جارٍ تحميل المزيد من الكتب...'
                      : (() => {
                          const remaining = serverCatalogLoaded
                            ? Math.max(0, totalMatchedBooks - filteredBooks.length)
                            : Math.max(0, filteredBooks.length - visibleBooksLimit);
                          return `عرض المزيد من الكتب (${Math.min(24, remaining)} من أصل ${remaining} متبقٍ)`;
                        })()}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3B: SMART SEARCH (البحث الذكي — /api/library/smart-search)       */}
      {/* =================================================================== */}
      {activeTab === 'smart-search' && (
        <div className="space-y-4" data-testid="library-smart-search-panel">
          <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${surfaceCard}`}>
            <div>
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>البحث الذكي في المكتبة الإسلامية والمصادر المعتمدة</span>
              </h2>
              <p className="text-xs opacity-75 mt-1 leading-relaxed">
                {language === 'en'
                  ? `Searches directly across all ${formatLocalizedUnitCount(totalActiveBooks, 'book', language)} in the local library with accurate Arabic normalization, matching titles, authors, and summaries alongside verified Hadiths and Quranic verses.`
                  : language === 'tr'
                  ? `Yerel kütüphanedeki ${formatLocalizedUnitCount(totalActiveBooks, 'book', language)} içinde hassas Arapça normalleştirme ile başlık, müellif ve özetlerde doğrudan arama yapar; ilgili sahih hadisleri ve Kur'an ayetlerini gösterir.`
                  : language === 'ku'
                  ? `ڕاستەوخۆ لە هەموو ${formatLocalizedUnitCount(totalActiveBooks, 'book', language)}ی کتێبخانەی ناوخۆییدا دەگەڕێت بە هاوتا کردنی ناونیشان و نووسەر و پوختەکان، لەگەڵ پیشاندانی فەرموودە و ئایەتە پەیوەندیدارەکان لە سەرچاوە باوەڕپێکراوەکانەوە.`
                  : `يبحث مباشرة في جميع كتب المكتبة المحلية (${totalActiveBooks} كتاباً) بالتطبيع العربي الدقيق ومطابقة العناوين والمؤلفين والملخصات، مع عرض الأحاديث والآيات القرآنية المرتبطة من المصادر المفتوحة المعتمدة.`}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLibrarySmartSearch();
              }}
              className="space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none" />
                  <input
                    type="text"
                    value={smartSearchQuery}
                    onChange={(e) => setSmartSearchQuery(e.target.value)}
                    data-testid="library-smart-search-input"
                    placeholder="مثال: شرح الأربعين النووية، ابن تيمية، كتاب التوحيد، آية الكرسي..."
                    className={`w-full rounded-2xl border pr-10 pl-4 py-3 text-sm font-semibold outline-none ${inputStyle}`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={smartSearchLoading || smartSearchQuery.trim().length < 2}
                  data-testid="library-smart-search-submit"
                  className="px-6 py-3 rounded-2xl bg-[#06684E] hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {smartSearchLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جارٍ البحث الذكي...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>بحث ذكي</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold opacity-70">أمثلة سريعة:</span>
                {LIBRARY_SMART_SEARCH_SAMPLES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={smartSearchLoading}
                    onClick={() => runLibrarySmartSearch(sample)}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                      isLight
                        ? 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-emerald-50 hover:border-emerald-300'
                        : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {smartSearchLoading && (
            <div className={`rounded-3xl border p-8 text-center flex flex-col items-center justify-center gap-3 ${surfaceCard}`}>
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600 dark:text-emerald-400" />
              <div className="text-sm font-extrabold">جارٍ فحص فهرس المكتبة المحلية والمصادر المعتمدة...</div>
            </div>
          )}

          {!smartSearchLoading && smartSearchError && (
            <div
              role="alert"
              data-testid="library-smart-search-error"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{smartSearchError}</span>
              </span>
              <button
                type="button"
                onClick={() => runLibrarySmartSearch()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          )}

          {!smartSearchLoading && smartSearchResult && (
            <div className="space-y-4" data-testid="library-smart-search-results">
              {smartSearchResult.libraryMatches.length > 0 && (
                <div className={`rounded-3xl border p-5 space-y-3 ${surfaceCard}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <Library className="w-5 h-5" />
                      <span>كتب مطابقة في المكتبة الإسلامية ({smartSearchResult.libraryMatches.length})</span>
                    </h3>
                    <span className="text-xs opacity-70">
                      {language === 'en'
                        ? `Results for "${smartSearchResult.query}"`
                        : language === 'tr'
                        ? `"${smartSearchResult.query}" için sonuçlar`
                        : language === 'ku'
                        ? `ئەنجامەکان بۆ «${smartSearchResult.query}»`
                        : `نتائج لعبارة «${smartSearchResult.query}»`}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {smartSearchResult.libraryMatches.map((b) => (
                      <div
                        key={b.id}
                        data-testid={`smart-search-book-${b.id}`}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                          isLight
                            ? 'bg-stone-50/80 border-stone-200 hover:border-emerald-400'
                            : 'bg-[#101512] border-white/10 hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                              {b.categoryLabelAr}
                            </span>
                            <span className="opacity-75">
                              {b.pdfCount > 0
                                ? formatLocalizedUnitCount(b.pdfCount, 'pdfFile', language)
                                : formatLocalizedUnitCount(b.volumesCount, 'volume', language)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openBookDetail(b.id)}
                            className="text-start block w-full cursor-pointer"
                          >
                            <h4 data-arabic-exempt="true" className="text-sm sm:text-base font-extrabold leading-snug hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                              {b.title}
                            </h4>
                          </button>
                          <div className="text-xs font-bold opacity-80">
                            المؤلف: <span data-arabic-exempt="true">{b.authorName}</span>
                          </div>
                          {b.summary && (
                            <p className="text-xs opacity-75 leading-relaxed line-clamp-2">{b.summary}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10">
                          <button
                            type="button"
                            onClick={() => openBookDetail(b.id)}
                            className="px-4 py-2 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>فتح بطاقة الكتاب والملفات</span>
                          </button>
                          <a
                            href={b.cardPath}
                            onClick={(e) => {
                              e.preventDefault();
                              openBookDetail(b.id);
                            }}
                            className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>رابط البطاقة</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {smartSearchResult.quranMatches.length > 0 && (
                <div className={`rounded-3xl border p-5 space-y-3 ${surfaceCard}`}>
                  <h3 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                    آيات قرآنية مطابقة (مشروع تنزيل Tanzil.net — CC BY 3.0)
                  </h3>
                  <div className="space-y-2">
                    {smartSearchResult.quranMatches.map((q) => (
                      <a
                        key={`${q.surahNumber}:${q.ayahNumber}`}
                        href={q.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`block p-3.5 rounded-2xl border text-xs space-y-1 ${
                          isLight
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : 'bg-emerald-950/25 border-emerald-500/30 text-emerald-100'
                        }`}
                      >
                        <div className="font-extrabold flex items-center justify-between gap-2">
                          <span>{q.surahNameAr} — الآية {q.ayahNumber}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </div>
                        <p data-quran-preserve="true" dir="rtl" className="leading-loose text-sm">
                          ﴿ {q.textUthmani} ﴾
                        </p>
                        <div className="text-[10px] opacity-80">{q.attribution}</div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {smartSearchResult.hadithMatches.length > 0 && (
                <div className={`rounded-3xl border p-5 space-y-3 ${surfaceCard}`}>
                  <h3 className="text-sm font-extrabold text-amber-700 dark:text-amber-400">
                    مطابقات من موسوعة الحديث النبوي ({smartSearchResult.hadithMatches.length})
                  </h3>
                  <div className="space-y-2">
                    {smartSearchResult.hadithMatches.map((h, i) => (
                      <div
                        key={`${h.bookId}-${h.idInBook}-${i}`}
                        className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                          isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101512] border-white/10'
                        }`}
                      >
                        <div className="font-extrabold text-amber-600 dark:text-amber-400">
                          <span data-arabic-exempt="true">{h.bookTitleAr}</span> — حديث {h.idInBook} (<span data-arabic-exempt="true">{h.chapterTitleAr}</span>)
                          {h.gradeLabel ? ` · ${h.gradeLabel}` : ''}
                        </div>
                        <p data-arabic-exempt="true" dir="rtl" className="leading-relaxed">{h.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {smartSearchResult.totalMatches === 0 && (
                <div className={`rounded-3xl border p-8 text-center space-y-3 ${surfaceCard}`}>
                  <BookOpen className="w-9 h-9 mx-auto opacity-40" />
                  <div className="font-extrabold text-sm">
                    {smartSearchResult.emptyMessageAr ||
                      'لم يُعثر على نتائج مطابقة في المكتبة المحلية وموسوعة الحديث.'}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {(smartSearchResult.suggestions || LIBRARY_SMART_SEARCH_SAMPLES).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => runLibrarySmartSearch(s)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          isLight
                            ? 'bg-stone-50 border-stone-200 hover:border-emerald-400'
                            : 'bg-white/5 border-white/10 hover:border-emerald-500/40'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: REAL 7-POINT COMPLETION REPORT */}
      {/* =================================================================== */}
      {activeTab === 'report' && (
        <div className={`rounded-3xl border p-6 space-y-5 ${surfaceCard}`}>
          <div>
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              تقرير الإنجاز الحقيقي للمكتبة الإسلامية
            </h2>
            <p className="text-xs opacity-75 mt-1">
              جميع الأرقام السبعة أدناه محسوبة فعلياً من قاعدة البيانات المحفوظة على الخادم.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: '١. إجمالي العناوين المستخرجة', value: report.extractedTitlesCount, tone: 'text-emerald-500' },
              { label: '٢. عدد المؤلفين', value: report.authorsCount, tone: 'text-blue-500' },
              { label: '٣. عدد الكتب المضافة', value: report.addedBooksCount, tone: 'text-emerald-500' },
              { label: '٤. الكتب المكررة التي جرى دمجها', value: report.mergedDuplicatesCount, tone: 'text-amber-500' },
              { label: '٥. الكتب التي لم تتم إضافتها', value: report.notAddedCount, tone: 'text-stone-500 dark:text-neutral-300' },
              { label: '٦. الكتب التي أُرفق بها PDF', value: report.booksWithPdfCount, tone: 'text-emerald-500' },
              { label: '٧. الكتب التي تنتظر إرفاق PDF', value: report.booksAwaitingPdfCount, tone: 'text-blue-500' },
              { label: 'إجمالي الأجزاء والمجلدات المفهرسة', value: report.totalVolumesCount, tone: 'text-purple-500' }
            ].map((item, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-4 text-center space-y-1 ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101512] border-white/10'
                }`}
              >
                <div className={`text-2xl font-extrabold ${item.tone}`}>{item.value}</div>
                <div className="text-[11px] font-bold opacity-80 leading-snug">{item.label}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ضوابط الدمج والفصل المطبّقة على القائمة الأصلية
            </h3>
            <ul className="space-y-1.5 text-xs opacity-85 leading-relaxed list-disc pr-5">
              {report.deduplicationNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: ADMIN MANAGEMENT */}
      {/* =================================================================== */}
      {activeTab === 'admin' && (
        <IslamicLibraryAdminPanel
          theme={theme}
          ownerToken={sessionOwnerToken}
          onOwnerTokenAcquired={(tok) => setSessionOwnerToken(tok)}
          onDataChanged={loadCatalogFromServer}
        />
      )}

      {/* ADD BOOK MODAL */}
      {showAddBookModal && (
        <AddLibraryBookModal
          theme={theme}
          authors={authors}
          ownerToken={sessionOwnerToken}
          onOwnerTokenAcquired={(tok) => setSessionOwnerToken(tok)}
          onClose={() => setShowAddBookModal(false)}
          onSaved={() => loadCatalogFromServer()}
        />
      )}

      {/* IN-APP BOOK READER */}
      {activeReader && (
        <IslamicLibraryPdfReader
          bookId={activeReader.bookId}
          pdfId={activeReader.pdfId}
          title={activeReader.title}
          bookTitle={activeReader.bookTitle}
          volumeTitle={activeReader.volumeTitle}
          originalName={activeReader.originalName}
          fileSizeBytes={activeReader.fileSizeBytes}
          pdfUrl={activeReader.url}
          initialPage={activeReader.initialPage}
          theme={theme}
          onClose={handleCloseReader}
          onOfflineStatusChanged={handleReaderOfflineChanged}
          onPageSaved={handleReaderPageSaved}
        />
      )}
    </div>
  );
};
