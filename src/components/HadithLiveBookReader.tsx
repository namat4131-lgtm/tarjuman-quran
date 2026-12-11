import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Copy,
  Database,
  GitBranch,
  HardDrive,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  WifiOff
} from 'lucide-react';
import { Theme } from '../types';
import {
  HADITH_GRADE_COLOR_SYSTEM,
  HadithBookRecord,
  HadithRecord,
  IndexedHadithIsnadRecord,
  LiveChapterSummary,
  LiveHadithEntry,
  NarratorRecord,
  resolveHadithGradeBadge
} from '../data/hadithEncyclopediaTypes';
import { normalizeHadithArabicSearch } from '../data/hadithEncyclopediaData';
import {
  deleteOfflineBook,
  formatBytesArabic,
  getOfflineBook,
  OfflineBookMeta,
  OfflineBookPayload,
  putRecentCachedHadith,
  saveOfflineBook
} from '../utils/hadithOfflineStorage';
import { IslamicOrnament } from './IslamicIcons';
import { LiveParsedIsnadDiagram, ParsedIsnadNodeItem } from './IsnadTreeDiagram';
import {
  HadithEncyclopediaThemeSpec,
  NarratorHadithStats
} from '../data/hadithEncyclopediaThemes';
import { copyHadithFormatted } from '../utils/copyHadithHelper';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  fetchWithRetry
} from '../utils/fastFetchCache';

interface HadithLiveBookReaderProps {
  book: HadithBookRecord;
  curatedHadiths: HadithRecord[];
  narrators?: Record<string, NarratorRecord>;
  narratorStatsMap?: Record<string, NarratorHadithStats>;
  encyclopediaTheme?: HadithEncyclopediaThemeSpec;
  theme: Theme;
  fontScale: number;
  isOnline: boolean;
  offlineMeta?: OfflineBookMeta;
  actualHadithCount?: number;
  actualChapterCount?: number;
  initialFocusSearch?: boolean;
  initialHadithIdInBook?: number | null;
  onOfflineChanged: () => void;
  onBack: () => void;
  onSelectCuratedHadith: (hadithId: string) => void;
  onSelectNarrator?: (narratorId: string) => void;
  onSelectNarratorHadiths?: (narratorId: string) => void;
  onRegisterNarrators?: (recs: Record<string, NarratorRecord>) => void;
}

interface SingleLiveHadithState {
  item: LiveHadithEntry;
  currentPos: number;
  totalInScope: number;
  hasPrev: boolean;
  hasNext: boolean;
  prevPos: number | null;
  nextPos: number | null;
  isSahihain: boolean;
  gradePolicyLabel: string;
  gradePolicyNote: string;
}

const PAGE_SIZE = 15;

function findMatchedNarrator(
  rawName: string,
  narrators?: Record<string, NarratorRecord>
): NarratorRecord | undefined {
  if (!narrators || !rawName) return undefined;
  const normTarget = normalizeHadithArabicSearch(rawName);
  if (normTarget.length < 4) return undefined;

  const list = Object.values(narrators);
  // 1. Exact shortName or fullName match
  for (const n of list) {
    if (n.id === 'prophet-muhammad') continue;
    const normShort = normalizeHadithArabicSearch(n.shortName);
    const normFull = normalizeHadithArabicSearch(n.fullName);
    if (normShort === normTarget || normFull === normTarget) {
      return n;
    }
  }
  // 2. High-confidence multi-word inclusion match
  if (normTarget.split(' ').length >= 2) {
    for (const n of list) {
      if (n.id === 'prophet-muhammad') continue;
      const normShort = normalizeHadithArabicSearch(n.shortName);
      if (normShort.length >= 6 && (normTarget.includes(normShort) || normShort.includes(normTarget))) {
        return n;
      }
    }
  }
  return undefined;
}

/**
 * Extracts ONLY the actual documented narrators from the authentic Arabic Isnad string
 * in strict top-down order: النبي محمد ﷺ -> الصحابي / الراوي الأعلى -> ... -> المصنف.
 * Never fabricates placeholder narrators or guesses undocumented tabaqat.
 */
function buildParsedIsnadNodes(
  isnadText: string,
  collectorShortName: string,
  bookTitleAr: string,
  hadithNumber: string,
  narrators?: Record<string, NarratorRecord>
): ParsedIsnadNodeItem[] {
  if (!isnadText || isnadText.trim().length < 6) return [];

  // Detect explicit Companion marker (رضي الله عنه/عنها/عنهما) before stripping it
  const explicitSahabiNormSet = new Set<string>();
  const ridaRegex =
    /(?:عن|عَنْ|سمعت|سَمِعْتُ)\s+([^\s،,:]+(?:\s+[^\s،,:]+){0,4})\s+(?:رضي الله عن|رَضِيَ اللَّهُ عَنْ)/g;
  let rMatch: RegExpExecArray | null;
  while ((rMatch = ridaRegex.exec(isnadText)) !== null) {
    if (rMatch[1]) {
      explicitSahabiNormSet.add(normalizeHadithArabicSearch(rMatch[1]));
    }
  }

  // Strip invisible BiDi controls & tashkil for clean Arabic token boundary splitting (JS \b never matches Arabic!)
  const normalizedRaw = isnadText
    .replace(/[\u200E\u200F\u202A-\u202E\u061C\uFEFF]/g, ' ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/صلى الله عليه وسلم|ﷺ/g, ' ')
    .replace(/رضي الله عنه[ما]*|رضي الله عنها|رضي الله عنهم/g, ' ')
    .replace(/[-–—]\s*(?:يعني|وهو|قال)\s+[^-–—،,:]{2,40}[-–—]?/g, ' ')
    .replace(/[،,:؛."«»()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const delimited = ` ${normalizedRaw} `
    .replace(
      /(?<=^|\s)(?:و?حدثنا|و?حدثني|و?أخبرنا|و?اخبرنا|و?أخبرني|و?اخبرني|و?أنبأنا|و?انبانا|و?أنبأني|و?انباني|نا|ثنا|أرنا|وعن|عن|سمعت|سمع|أنه سمع|انه سمع|أنها سمعت|انها سمعت|قال\s+حدثنا|قال\s+أخبرنا)(?=\s|$)/gu,
      ' | '
    )
    .replace(/(?<=^|\s)(?:قال|قالت|يقول|تقول)(?=\s|$)/gu, ' | ');

  const conjoinedSplitRe =
    /\s+و(?=(?:أبو|أبي|ابو|ابي|ابن|أم|ام|محمد|عبد|علي|عمر|عمرو|عثمان|سعيد|سعد|يحيى|يحيي|أحمد|احمد|إبراهيم|ابراهيم|إسحاق|اسحاق|إسماعيل|اسماعيل|خالد|زيد|سليمان|معمر|شعبة|شعبه|سفيان|مالك|قتيبة|قتيبه|مسدد|وكيع|هشام|حماد|عائشة|عايشه|حفصة|حفصه|زهير|هناد|نصر|بشر|الحسن|الحسين|أنس|انس|جابر|عطاء|نافع|عكرمة|عكرمه|قتادة|قتاده|الأعمش|الاعمش|يونس|شعيب|الليث|منصور|جرير|يزيد|عيسى|عيسي|موسى|موسي|هارون|داود|صالح)(?:\s|$))/gu;

  const stopFragments = new Set([
    'أن',
    'ان',
    'أنه',
    'انه',
    'أنها',
    'انها',
    'عن',
    'رسول الله',
    'النبي',
    'صلى الله عليه وسلم',
    'كلاهما',
    'جميعا',
    'بمعناه',
    'نحوه',
    'مثله',
    'بهذا الإسناد',
    'بهذا الاسناد'
  ]);

  const rawParts: string[] = [];
  for (const part of delimited.split('|')) {
    // Split any conjoined dual shaykhs (take first clean narrator name in single-chain fallback)
    const subPieces = part.split(conjoinedSplitRe);
    const cleanedPart = (subPieces[0] || '')
      .replace(/(?:^|\s)(?:أن|ان|أنه|انه|أنها|انها|رسول الله|النبي|قال|قالت|فقال|فقالت|يقول|تقول|بمعناه|نحوه|مثله|كلاهما|جميعا|بهذا الإسناد|بهذا الاسناد)(?=\s|$)/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (
      cleanedPart.length >= 3 &&
      cleanedPart.length <= 48 &&
      !stopFragments.has(cleanedPart)
    ) {
      rawParts.push(cleanedPart);
    }
  }

  if (rawParts.length === 0) return [];

  // Reverse classical collector->prophet wording into strict Top-Down order: Prophet ﷺ -> Collector
  const topDownNarrators = [...rawParts].reverse();
  const deduped: string[] = [];
  for (const name of topDownNarrators) {
    if (deduped[deduped.length - 1] !== name) {
      deduped.push(name);
    }
  }

  const nodes: ParsedIsnadNodeItem[] = [
    {
      name: 'النبي محمد ﷺ',
      roleKind: 'prophet',
      subtitle: 'مصدر الوحي ﷺ'
    }
  ];

  deduped.slice(0, 16).forEach((rawName, idx) => {
    const matched = findMatchedNarrator(rawName, narrators);
    const norm = normalizeHadithArabicSearch(rawName);
    const isExplicitSahabi =
      matched?.tabaqah === 'sahabi' || explicitSahabiNormSet.has(norm);

    if (matched) {
      nodes.push({
        name: matched.shortName,
        roleKind: matched.tabaqah === 'sahabi' ? 'sahabi' : 'narrator',
        subtitle: matched.tabaqahLabel,
        matchedNarrator: matched
      });
    } else if (isExplicitSahabi) {
      nodes.push({
        name: rawName,
        roleKind: 'sahabi',
        subtitle: 'الصحابي راوي الحديث'
      });
    } else {
      nodes.push({
        name: rawName,
        roleKind: 'narrator',
        subtitle:
          idx === 0
            ? 'الراوي الأعلى في السند'
            : `راوٍ في السند (الترتيب ${idx + 1})`
      });
    }
  });

  nodes.push({
    name: collectorShortName,
    roleKind: 'collector',
    subtitle: `${bookTitleAr} · حديث ${hadithNumber}`
  });

  return nodes;
}

/**
 * Splits classical Arabic Isnads containing explicit «ح» (تحويل الإسناد) markers
 * into separate real documented routes without fabricating any narrator names.
 */
function buildParsedIsnadPaths(
  isnadText: string,
  collectorShortName: string,
  bookTitleAr: string,
  hadithNumber: string,
  narrators?: Record<string, NarratorRecord>
): ParsedIsnadNodeItem[][] {
  if (!isnadText || isnadText.trim().length < 6) return [];
  const tahwilSegments = isnadText
    .split(/(?:\s+ح\s+|\s+ح،\s+|،\s*ح\s+)/)
    .map((seg) => seg.trim())
    .filter((seg) => seg.length >= 10);

  if (tahwilSegments.length <= 1) {
    const single = buildParsedIsnadNodes(
      isnadText,
      collectorShortName,
      bookTitleAr,
      hadithNumber,
      narrators
    );
    return single.length >= 3 ? [single] : [];
  }

  const parsedPaths: ParsedIsnadNodeItem[][] = [];
  for (const seg of tahwilSegments.slice(0, 4)) {
    const p = buildParsedIsnadNodes(
      seg,
      collectorShortName,
      bookTitleAr,
      hadithNumber,
      narrators
    );
    if (p.length >= 3) parsedPaths.push(p);
  }
  if (parsedPaths.length === 0) {
    const fallback = buildParsedIsnadNodes(
      isnadText,
      collectorShortName,
      bookTitleAr,
      hadithNumber,
      narrators
    );
    return fallback.length >= 3 ? [fallback] : [];
  }
  return parsedPaths;
}

function extractCompanionFromIsnad(isnadText: string): string | null {
  if (!isnadText) return null;
  const ridaMatch = isnadText.match(
    /(?:عن|عَنْ)\s+([^\s،,:]+(?:\s+[^\s،,:]+){0,4})\s+(?:رضي الله عن|رَضِيَ اللَّهُ عَنْ)/
  );
  if (ridaMatch && ridaMatch[1]) {
    return ridaMatch[1].trim();
  }
  const parsed = buildParsedIsnadNodes(isnadText, '', '', '');
  if (parsed.length >= 2 && parsed[1] && parsed[1].name.length >= 3) {
    return parsed[1].name;
  }
  return null;
}

export const HadithLiveBookReader: React.FC<HadithLiveBookReaderProps> = ({
  book,
  curatedHadiths,
  narrators,
  narratorStatsMap,
  encyclopediaTheme,
  theme,
  fontScale,
  isOnline,
  offlineMeta,
  actualHadithCount,
  actualChapterCount,
  initialFocusSearch = false,
  initialHadithIdInBook = null,
  onOfflineChanged,
  onBack,
  onSelectCuratedHadith,
  onSelectNarrator,
  onSelectNarratorHadiths,
  onRegisterNarrators
}) => {
  const isDark = theme === 'dark';
  const hasLiveApi = book.availability === 'live-full-api' && Boolean(book.openApiSlug);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [chapters, setChapters] = useState<LiveChapterSummary[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [hadiths, setHadiths] = useState<LiveHadithEntry[]>([]);
  const [totalCount, setTotalCount] = useState(actualHadithCount || 0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [searchText, setSearchText] = useState('');
  const [hadithNumberInput, setHadithNumberInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedNumber, setAppliedNumber] = useState('');

  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingHadiths, setLoadingHadiths] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dataSourceMode, setDataSourceMode] = useState<'online' | 'offline-db'>('online');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [offlinePayload, setOfflinePayload] = useState<OfflineBookPayload | null>(null);

  // Full-Width Single Hadith Reading Page state (Isnad tree visible directly on every Hadith)
  const [singleHadith, setSingleHadith] = useState<SingleLiveHadithState | null>(null);
  const [loadingSingle, setLoadingSingle] = useState(false);
  const [showParsedIsnadTree, setShowParsedIsnadTree] = useState(true);
  const [serverIsnadRecord, setServerIsnadRecord] = useState<IndexedHadithIsnadRecord | null>(null);
  const [serverMatchedNarrators, setServerMatchedNarrators] = useState<
    Record<string, NarratorRecord>
  >({});
  const [loadingServerIsnad, setLoadingServerIsnad] = useState(false);
  const liveIsnadSectionRef = useRef<HTMLDivElement | null>(null);

  const effectiveNarrators = useMemo<Record<string, NarratorRecord>>(
    () => ({ ...(narrators || {}), ...serverMatchedNarrators }),
    [narrators, serverMatchedNarrators]
  );

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  useEffect(() => {
    if (initialFocusSearch && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
    }
  }, [initialFocusSearch, book.id]);

  // Open a specific live hadith in Full-Width Single Hadith Page mode (online or offline)
  const openSingleHadith = async (opts: { pos?: number; idInBook?: number; chapterId?: number | null }) => {
    if (!hasLiveApi) return;
    setLoadingSingle(true);
    setShowParsedIsnadTree(true);
    setServerIsnadRecord(null);
    setServerMatchedNarrators({});
    setErrorMsg(null);
    const scopeChapterId = opts.chapterId !== undefined ? opts.chapterId : selectedChapterId;

    try {
      const isSahihain = book.id === 'bukhari' || book.id === 'muslim';
      const gradePolicyLabel = isSahihain
        ? 'صحيح (من أصول الصحيحين)'
        : 'يُراجع التحقيق والتخريج الموثّق';
      const gradePolicyNote = isSahihain
        ? 'صحيح — من أصح الكتب بعد كتاب الله تعالى بتلقي الأمة لأصول الصحيحين بالقبول.'
        : 'تُراجع درجة هذا الحديث في كتب التخريج وتحقيقات أهل العلم؛ التزاماً بالأمانة العلمية لا يُصدر النظام حكماً غير موثّق.';

      // Offline reading from IndexedDB
      if (!isOnline || (dataSourceMode === 'offline-db' && offlinePayload)) {
        const localBook = offlinePayload || (await getOfflineBook(book.id));
        if (!localBook) {
          setErrorMsg('هذا الكتاب غير محفوظ محلياً للقراءة دون اتصال.');
          return;
        }
        let scope = localBook.hadiths;
        if (scopeChapterId !== null) {
          scope = scope.filter((h) => h.chapterId === scopeChapterId);
        }
        if (scope.length === 0) return;

        let idx = 0;
        if (opts.idInBook !== undefined) {
          const found = scope.findIndex((h) => h.idInBook === opts.idInBook || h.id === opts.idInBook);
          idx = found >= 0 ? found : 0;
        } else if (opts.pos !== undefined) {
          idx = Math.max(0, Math.min(scope.length - 1, opts.pos - 1));
        }

        const item = scope[idx];
        const currentPos = idx + 1;
        setSingleHadith({
          item,
          currentPos,
          totalInScope: scope.length,
          hasPrev: currentPos > 1,
          hasNext: currentPos < scope.length,
          prevPos: currentPos > 1 ? currentPos - 1 : null,
          nextPos: currentPos < scope.length ? currentPos + 1 : null,
          isSahihain,
          gradePolicyLabel,
          gradePolicyNote
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Live server sequential fetch
      const params = new URLSearchParams();
      if (scopeChapterId !== null) params.set('chapterId', String(scopeChapterId));
      if (opts.idInBook !== undefined) params.set('idInBook', String(opts.idInBook));
      else if (opts.pos !== undefined) params.set('pos', String(opts.pos));

      const res = await fetchWithRetry(
        `/api/hadith/library/book/${encodeURIComponent(book.id)}/hadith-by-pos?${params.toString()}`,
        { timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'تعذّر تحميل صفحة الحديث حالياً.');
        return;
      }
      const item: LiveHadithEntry = data.item;
      putRecentCachedHadith(item);
      setSingleHadith({
        item,
        currentPos: Number(data.currentPos) || 1,
        totalInScope: Number(data.totalInScope) || 1,
        hasPrev: Boolean(data.hasPrev),
        hasNext: Boolean(data.hasNext),
        prevPos: data.prevPos ?? null,
        nextPos: data.nextPos ?? null,
        isSahihain: Boolean(data.bookMeta?.isSahihain),
        gradePolicyLabel: data.bookMeta?.gradePolicyLabel || gradePolicyLabel,
        gradePolicyNote: data.bookMeta?.gradePolicyNote || gradePolicyNote
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMsg('تعذّر تحميل صفحة الحديث حالياً.');
    } finally {
      setLoadingSingle(false);
    }
  };

  // Load chapters
  const loadChapters = async (forceRefresh = false) => {
    if (!hasLiveApi) return;
    setLoadingChapters(true);
    setErrorMsg(null);
    try {
      const localBook = await getOfflineBook(book.id);
      if (localBook && (!isOnline || !forceRefresh)) {
        setOfflinePayload(localBook);
      }

      if (!isOnline) {
        if (localBook) {
          setChapters(localBook.chapters);
          setTotalCount(localBook.hadiths.length);
          setDataSourceMode('offline-db');
          setLastSyncAt(localBook.downloadedAt);
          return;
        }
        setErrorMsg(
          'أنت غير متصل بالإنترنت حالياً ولم يتم تحميل هذا الكتاب للقراءة دون اتصال. اتصل بالإنترنت للقراءة الفورية أو تحميل الكتاب.'
        );
        return;
      }

      const res = await fetchWithRetry(
        `/api/hadith/library/book/${encodeURIComponent(book.id)}/chapters${
          forceRefresh ? '?refresh=1' : ''
        }`,
        { timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (localBook) {
          setChapters(localBook.chapters);
          setDataSourceMode('offline-db');
          setLastSyncAt(localBook.downloadedAt);
          showToast('تعذّر الوصول للمصدر السحابي، تم عرض النسخة المحفوظة على جهازك.');
          return;
        }
        setErrorMsg(data.error || 'تعذّر تحميل أبواب الكتاب حالياً.');
        return;
      }
      setChapters(data.chapters || []);
      if (typeof data.totalHadiths === 'number') setTotalCount(data.totalHadiths);
      setDataSourceMode('online');
      setLastSyncAt(data.fetchedAt || null);
      if (forceRefresh) {
        showToast('تم التحقق من تحديثات الكتاب من المصدر المفتوح بنجاح.');
      }
    } catch {
      const localBook = await getOfflineBook(book.id);
      if (localBook) {
        setOfflinePayload(localBook);
        setChapters(localBook.chapters);
        setDataSourceMode('offline-db');
        setLastSyncAt(localBook.downloadedAt);
      } else {
        setErrorMsg('تعذّر الاتصال بالخادم لجلب أبواب الكتاب.');
      }
    } finally {
      setLoadingChapters(false);
    }
  };

  useEffect(() => {
    setSelectedChapterId(null);
    setPage(1);
    setSearchText('');
    setHadithNumberInput('');
    setAppliedSearch('');
    setAppliedNumber('');
    setHadiths([]);
    setOfflinePayload(null);
    setSingleHadith(null);
    loadChapters(false);
  }, [book.id, isOnline]);

  useEffect(() => {
    if (initialHadithIdInBook && hasLiveApi) {
      openSingleHadith({ idInBook: initialHadithIdInBook, chapterId: null });
    }
  }, [initialHadithIdInBook, book.id]);

  // Fetch verified server-persisted Isnad tree record whenever a single live Hadith is opened
  useEffect(() => {
    if (!singleHadith || !isOnline || !hasLiveApi) {
      setServerIsnadRecord(null);
      setServerMatchedNarrators({});
      setLoadingServerIsnad(false);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setLoadingServerIsnad(true);
    fetchWithRetry(
      `/api/hadith/isnad-index/hadith/${encodeURIComponent(book.id)}/${encodeURIComponent(
        String(singleHadith.item.idInBook)
      )}`,
      {
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        fetchInit: { signal: controller.signal }
      }
    )
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data && data.ok && data.record) {
          setServerIsnadRecord(data.record as IndexedHadithIsnadRecord);
          const matchedMap = (data.matchedNarrators || {}) as Record<string, NarratorRecord>;
          setServerMatchedNarrators(matchedMap);
          if (Object.keys(matchedMap).length > 0) {
            onRegisterNarrators?.(matchedMap);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerIsnadRecord(null);
          setServerMatchedNarrators({});
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingServerIsnad(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [singleHadith?.item.bookId, singleHadith?.item.idInBook, book.id, isOnline, hasLiveApi]);

  // Load paginated hadiths list
  useEffect(() => {
    if (!hasLiveApi) return;

    let cancelled = false;
    const fetchPage = async () => {
      setLoadingHadiths(true);
      setErrorMsg(null);

      try {
        if (!isOnline || (dataSourceMode === 'offline-db' && offlinePayload)) {
          const localBook = offlinePayload || (await getOfflineBook(book.id));
          if (!localBook) {
            if (!cancelled) {
              setHadiths([]);
              setTotalCount(0);
              setTotalPages(1);
            }
            return;
          }
          let list = localBook.hadiths;
          if (selectedChapterId !== null) {
            list = list.filter((h) => h.chapterId === selectedChapterId);
          }
          if (appliedNumber) {
            const num = Number(appliedNumber);
            if (Number.isFinite(num)) {
              list = list.filter((h) => h.idInBook === num || h.id === num);
            }
          }
          if (appliedSearch) {
            const norm = normalizeHadithArabicSearch(appliedSearch);
            const tokens = norm.split(' ').filter(Boolean);
            list = list.filter((h) => {
              const hay = normalizeHadithArabicSearch(`${h.chapterTitleAr} ${h.fullText}`);
              return tokens.every((tk) => hay.includes(tk));
            });
          }
          const total = list.length;
          const start = (page - 1) * PAGE_SIZE;
          const slice = list.slice(start, start + PAGE_SIZE);
          if (!cancelled) {
            setHadiths(slice);
            setTotalCount(total);
            setTotalPages(Math.max(1, Math.ceil(total / PAGE_SIZE)));
            setDataSourceMode('offline-db');
          }
          return;
        }

        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', String(PAGE_SIZE));
        if (selectedChapterId !== null) params.set('chapterId', String(selectedChapterId));
        if (appliedSearch) params.set('q', appliedSearch);
        if (appliedNumber) params.set('hadithNumber', appliedNumber);

        const res = await fetchWithRetry(
          `/api/hadith/library/book/${encodeURIComponent(book.id)}/hadiths?${params.toString()}`,
          { timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (!cancelled) setErrorMsg(data.error || 'تعذّر جلب الأحاديث حالياً.');
          return;
        }
        const items: LiveHadithEntry[] = data.items || [];
        if (!cancelled) {
          setHadiths(items);
          setTotalCount(Number(data.total) || 0);
          setTotalPages(Number(data.totalPages) || 1);
          setDataSourceMode('online');
          setLastSyncAt(data.fetchedAt || null);
          items.slice(0, 3).forEach((entry) => {
            putRecentCachedHadith(entry);
          });
        }
      } catch {
        if (!cancelled) setErrorMsg('تعذّر تحميل صفحة الأحاديث حالياً.');
      } finally {
        if (!cancelled) setLoadingHadiths(false);
      }
    };

    fetchPage();
    return () => {
      cancelled = true;
    };
  }, [
    book.id,
    hasLiveApi,
    isOnline,
    dataSourceMode,
    offlinePayload,
    selectedChapterId,
    page,
    appliedSearch,
    appliedNumber
  ]);

  const handleDownloadOffline = async () => {
    if (!isOnline || !hasLiveApi) return;
    setDownloadingOffline(true);
    setErrorMsg(null);
    try {
      const res = await fetchWithRetry(
        `/api/hadith/library/book/${encodeURIComponent(book.id)}/download`,
        { timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'تعذّر تحميل الكتاب للاستخدام دون إنترنت.');
        return;
      }
      const approxBytes = new Blob([JSON.stringify(data)]).size;
      const payload: OfflineBookPayload = {
        bookId: book.id,
        bookTitleAr: data.bookTitleAr || book.bookTitle,
        edition: data.edition || book.standardEdition || '',
        sourceName: data.sourceName || book.dataSourceName || '',
        sourceLicense: data.sourceLicense || book.licenseInfo || '',
        downloadedAt: data.downloadedAt || new Date().toISOString(),
        sizeBytes: approxBytes,
        chapters: data.chapters || [],
        hadiths: data.hadiths || []
      };
      await saveOfflineBook(payload);
      setOfflinePayload(payload);
      onOfflineChanged();
      showToast(
        `تم حفظ «${book.bookTitle}» على جهازك للقراءة دون إنترنت (${formatBytesArabic(approxBytes)}).`
      );
    } catch {
      setErrorMsg('حدث خطأ أثناء تحميل النسخة المحلية للكتاب.');
    } finally {
      setDownloadingOffline(false);
    }
  };

  const handleDeleteOffline = async () => {
    await deleteOfflineBook(book.id);
    setOfflinePayload(null);
    if (isOnline) setDataSourceMode('online');
    onOfflineChanged();
    showToast('تم حذف النسخة المحفوظة محلياً وتحرير مساحة التخزين بنجاح.');
  };

  const handleCopyHadith = async (h: LiveHadithEntry) => {
    const key = `${h.bookId}-${h.idInBook}`;
    const compName = extractCompanionFromIsnad(h.isnadText) || undefined;
    const res = await copyHadithFormatted({
      text: h.fullText || h.matnText,
      companionNameAr: compName,
      bookTitleAr: h.bookTitleAr,
      hadithNumber: h.idInBook,
      gradeLabelAr:
        h.bookId === 'bukhari' || h.bookId === 'muslim'
          ? 'صحيح'
          : undefined
    });
    if (res.ok) {
      setCopiedKey(key);
      showToast('تم نسخ الحديث');
      setTimeout(() => setCopiedKey(null), 2200);
    } else {
      showToast('تعذّر النسخ التلقائي — يرجى تحديد النص ونسخه يدوياً.');
    }
  };

  const selectedChapterObj = useMemo(
    () => chapters.find((c) => c.id === selectedChapterId) || null,
    [chapters, selectedChapterId]
  );

  // Check if the opened single live hadith matches one of our deeply curated multi-chain Hadiths
  const matchedCuratedHadith = useMemo(() => {
    if (!singleHadith) return null;
    const targetNum = String(singleHadith.item.idInBook);
    return (
      curatedHadiths.find(
        (ch) =>
          (ch.primaryBookId === book.id && ch.primaryHadithNumber === targetNum) ||
          ch.takhrij.some((t) => t.bookId === book.id && t.hadithNumber.includes(targetNum))
      ) || null
    );
  }, [singleHadith, curatedHadiths, book.id]);

  const matnFontPx = Math.round(21 * fontScale);
  const isnadFontPx = Math.round(15 * fontScale);

  // =========================================================================
  // FULL-WIDTH SINGLE HADITH READING PAGE (Section 3 — Exact 11-Section Order)
  // =========================================================================
  if (singleHadith) {
    const h = singleHadith.item;
    const copyId = `${h.bookId}-${h.idInBook}`;
    const extractedCompanion =
      matchedCuratedHadith?.takhrij[0]?.companionName ||
      extractCompanionFromIsnad(h.isnadText);
    const parsedChainNodes = buildParsedIsnadNodes(
      h.isnadText,
      book.shortCollectorName || book.collectorName,
      h.bookTitleAr,
      String(h.idInBook),
      narrators
    );

    return (
      <div className="w-full space-y-6" dir="rtl">
        {/* Top Reading Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSingleHadith(null)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center gap-2 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#171918] border-white/10 text-neutral-100 hover:bg-white/10'
                : 'bg-white border-[#DFD8C4] text-[var(--he-accent)] hover:bg-[var(--he-surface-alt)]'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى قائمة أحاديث {book.bookTitle}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowParsedIsnadTree(true);
                setTimeout(() => {
                  liveIsnadSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              style={{ backgroundColor: encyclopediaTheme?.primary || 'var(--primary-color)' }}
            >
              <GitBranch className="w-4 h-4" />
              <span>شجرة الإسناد</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyHadith(h)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? 'bg-[#171918] border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-[#DFD8C4] text-stone-700 hover:bg-[var(--he-surface-alt)]'
              }`}
            >
              {copiedKey === copyId ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>تم نسخ الحديث</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>نسخ الحديث</span>
                </>
              )}
            </button>
          </div>
        </div>

        {loadingSingle ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 opacity-80">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--he-accent)]" />
            <span className="text-sm font-bold">جارٍ تحميل الحديث...</span>
          </div>
        ) : (
          <article
            className={`w-full rounded-3xl border overflow-hidden ${
              isDark
                ? 'bg-[var(--he-surface)] border-[var(--he-border)] text-neutral-100'
                : 'bg-[var(--he-surface)] border-[var(--he-border)] text-[#1C1B18] shadow-xs'
            }`}
          >
            {/* 1. اسم المصنف واسم الكتاب | 2. رقم الحديث | 3. عنوان الباب */}
            <header className="bg-gradient-to-l from-[var(--he-primary)] to-[var(--he-primary-dark)] px-5 sm:px-8 py-6 text-[#F8F5EE] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[var(--he-gold-soft)]">
                    ١. المصنّف واسم الكتاب
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black leading-snug">
                    {h.bookTitleAr}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F8F5EE]/85 font-semibold">
                    {book.collectorName} (ت {book.deathYear})
                  </p>
                </div>

                {/* 2. رقم الحديث */}
                <div className="px-4 py-2.5 rounded-2xl bg-black/25 border border-white/10 text-center shrink-0">
                  <div className="text-[11px] font-bold text-[var(--he-gold-soft)]">٢. رقم الحديث</div>
                  <div className="text-xl sm:text-2xl font-black tabular-nums mt-0.5">
                    {h.idInBook.toLocaleString('ar-EG')}
                  </div>
                </div>
              </div>

              {/* 3. عنوان الباب */}
              <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <BookOpen className="w-4 h-4 text-[var(--he-gold-soft)] shrink-0" />
                <span className="font-bold text-[var(--he-gold-soft)]">٣. عنوان الباب:</span>
                <span className="font-extrabold">{h.chapterTitleAr}</span>
              </div>
            </header>

            <div className="p-5 sm:p-8 space-y-8">
              {/* 4. متن الحديث بخط عربي كبير وواضح */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                  <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                  <span>٤. متن الحديث الشريف</span>
                </div>
                <div
                  className={`w-full rounded-2xl p-5 sm:p-7 border font-quran leading-[2.25] font-bold ${
                    isDark
                      ? 'bg-[#101413] border-emerald-700/30 text-[#F8F5EE]'
                      : 'bg-[#FBF8F1] border-[var(--he-border)] text-[#1A1A18]'
                  }`}
                  style={{ fontSize: `${matnFontPx}px` }}
                >
                  {h.matnText || h.fullText}
                </div>
              </section>

              {/* 5. اسم الصحابي الراوي */}
              <section
                className={`pt-6 border-t space-y-2 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                  <UserCheck className="w-4 h-4" />
                  <span>٥. الصحابي راوي الحديث</span>
                </div>
                <p className="text-base sm:text-lg font-extrabold">
                  {extractedCompanion || 'يُراجع اسم الصحابي في سياق السند الكامل أدناه'}
                </p>
              </section>

              {/* 6. السند كاملاً */}
              <section
                className={`pt-6 border-t space-y-3 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                  ٦. السند كاملاً
                </div>
                <div
                  className={`w-full rounded-2xl p-5 sm:p-6 border leading-[2.1] font-semibold ${
                    isDark
                      ? 'bg-[#12161B] border-white/10 text-neutral-200'
                      : 'bg-[#F4F7FA] border-[#DCE4EE] text-stone-800'
                  }`}
                  style={{ fontSize: `${isnadFontPx}px` }}
                >
                  {h.isnadText ||
                    'ورد النص متصلاً ضمن المتن الكامل أعلاه؛ لم يُفصل صدر الإسناد عن المتن في هذه الرواية.'}
                </div>
              </section>

              {/* 5. درجة الحديث & 6. حكم العلماء عليه (بالألوان الستة المعتمدة + العبارة الصريحة) */}
              <section
                className={`pt-6 border-t space-y-3 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                  ٥ - ٦. درجة الحديث وحكم العلماء عليه
                </div>
                {(() => {
                  const gradeBadge = matchedCuratedHadith
                    ? resolveHadithGradeBadge(matchedCuratedHadith)
                    : singleHadith.isSahihain
                    ? {
                        spec: HADITH_GRADE_COLOR_SYSTEM.sahih,
                        explicitLabel: singleHadith.gradePolicyLabel || 'حديث صحيح (في الصحيحين)'
                      }
                    : {
                        spec: HADITH_GRADE_COLOR_SYSTEM.disputed,
                        explicitLabel:
                          singleHadith.gradePolicyLabel || 'يُراجع حكم أهل العلم على هذا الحديث'
                      };
                  const sp = gradeBadge.spec;
                  return (
                    <div
                      className="rounded-2xl p-5 border-2 space-y-3"
                      style={{
                        backgroundColor: isDark ? sp.bgDark : sp.bgLight,
                        borderColor: isDark ? sp.borderDark : sp.borderLight,
                        color: isDark ? sp.textDark : sp.textLight
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2.5 text-sm sm:text-base font-black">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: sp.solidHex }}
                        />
                        <ShieldCheck className="w-5 h-5 shrink-0" />
                        <span>{gradeBadge.explicitLabel}</span>
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                        {matchedCuratedHadith
                          ? matchedCuratedHadith.gradeSummary
                          : singleHadith.gradePolicyNote}
                      </p>
                      {matchedCuratedHadith && matchedCuratedHadith.scholarlyRulings.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-current/15">
                          {matchedCuratedHadith.scholarlyRulings.map((sr, i) => (
                            <div key={i} className="text-xs leading-relaxed">
                              <strong>{sr.scholar}:</strong> {sr.ruling}{' '}
                              <span className="opacity-75">({sr.source})</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </section>

              {/* 7. سبب الحكم إن كان معلولاً أو ضعيفاً */}
              {matchedCuratedHadith &&
                (matchedCuratedHadith.weaknessOrIlalReason ||
                  matchedCuratedHadith.ilalNotes.length > 0) && (
                  <section
                    className={`pt-6 border-t space-y-2.5 ${
                      isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                    }`}
                  >
                    <div className="text-xs font-black" style={{ color: '#DC2626' }}>
                      ٧. سبب الحكم وبيان العلة أو الضعف
                    </div>
                    {matchedCuratedHadith.weaknessOrIlalReason && (
                      <p className="text-xs sm:text-sm leading-relaxed font-semibold">
                        {matchedCuratedHadith.weaknessOrIlalReason}
                      </p>
                    )}
                    {matchedCuratedHadith.ilalNotes.map((il, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl border text-xs leading-relaxed"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <strong>{il.critic}:</strong> {il.issue}{' '}
                        <span className="opacity-75">({il.source})</span>
                      </div>
                    ))}
                  </section>
                )}

              {/* 8. تخريج الحديث ومصادره الأخرى */}
              <section
                className={`pt-6 border-t space-y-3 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                  ٨. تخريج الحديث ومصادره الأخرى
                </div>
                <div className="space-y-2 text-sm leading-relaxed">
                  <p className="font-bold">
                    • المصدر الأساسي: {h.bookTitleAr} — {h.chapterTitleAr} — حديث رقم {h.idInBook} ({h.edition}).
                  </p>
                  {matchedCuratedHadith && matchedCuratedHadith.takhrij.length > 0 ? (
                    <div className="space-y-2 pt-1">
                      {matchedCuratedHadith.takhrij.map((tk, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border text-xs sm:text-sm ${
                            isDark ? 'bg-white/[0.03] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                          }`}
                        >
                          <strong>{tk.bookTitle}</strong> — {tk.kitabAndBab} · رقم {tk.hadithNumber} ({tk.volumeAndPage})
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm opacity-75">
                      الترخيص والمصدر الرقمي: {h.sourceName} · {h.sourceLicense}.
                    </p>
                  )}
                </div>
              </section>

              {/* 9. شجرة الإسناد التفاعلية (مفتوحة ومباشرة لجميع الأحاديث في كل المصنفات) */}
              <section
                ref={liveIsnadSectionRef}
                className={`pt-6 border-t space-y-4 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-xs font-black text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                      ٩. شجرة الإسناد التفاعلية (من النبي ﷺ إلى المصنّف)
                    </div>
                    {serverIsnadRecord && (
                      <span
                        className="text-[10.5px] font-black px-2 py-0.5 rounded-lg"
                        style={
                          serverIsnadRecord.status === 'complete'
                            ? { backgroundColor: 'rgba(21, 128, 61, 0.14)', color: '#15803D' }
                            : serverIsnadRecord.status === 'incomplete'
                            ? { backgroundColor: 'rgba(217, 119, 6, 0.14)', color: '#B45309' }
                            : { backgroundColor: 'rgba(220, 38, 38, 0.14)', color: '#DC2626' }
                        }
                      >
                        {serverIsnadRecord.status === 'complete'
                          ? `إسناد موثّق (${serverIsnadRecord.routesCount} ${serverIsnadRecord.routesCount === 1 ? 'طريق' : 'طرق'})`
                          : serverIsnadRecord.status === 'incomplete'
                          ? 'إسناد مختصر / معلّق'
                          : 'بيانات الإسناد غير كافية'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowParsedIsnadTree((v) => !v)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)',
                      color: 'var(--primary-color)'
                    }}
                  >
                    {showParsedIsnadTree ? 'إخفاء الشجرة' : 'إظهار شجرة الإسناد'}
                  </button>
                </div>

                {/* Highlight Female Narrators participating in this Hadith's Isnad */}
                {serverIsnadRecord && serverIsnadRecord.femaleNarratorIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-black opacity-80">الراويات من النساء في هذا السند:</span>
                    {serverIsnadRecord.femaleNarratorIds.map((fid) => {
                      const fRec = effectiveNarrators[fid];
                      if (!fRec) return null;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => onSelectNarrator?.(fid)}
                          className="px-2.5 py-1 rounded-xl border text-[11px] font-black cursor-pointer hover:underline"
                          style={{
                            backgroundColor: isDark ? 'rgba(190, 24, 93, 0.18)' : '#FDF2F8',
                            borderColor: isDark ? '#F472B6' : '#DB2777',
                            color: isDark ? '#FBCFE8' : '#9D174D'
                          }}
                        >
                          {fRec.shortName}
                        </button>
                      );
                    })}
                  </div>
                )}

                {matchedCuratedHadith && (
                  <button
                    type="button"
                    onClick={() => onSelectCuratedHadith(matchedCuratedHadith.id)}
                    className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[var(--he-primary)] hover:bg-[var(--he-primary-dark)] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <GitBranch className="w-4 h-4 text-[var(--he-gold-soft)]" />
                    <span>
                      فتح الشجرة الجامعة الموثّقة لجميع طرق الحديث ({matchedCuratedHadith.chains.length} طرق)
                    </span>
                  </button>
                )}

                {showParsedIsnadTree &&
                  (() => {
                    if (loadingServerIsnad && !serverIsnadRecord) {
                      return (
                        <div className="py-6 flex items-center justify-center gap-2 text-xs font-bold opacity-75">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>جارٍ تحميل شجرة الإسناد الموثّقة...</span>
                        </div>
                      );
                    }

                    // Prefer server-verified multi-route Isnad paths; gracefully fall back to client parser offline
                    let allParsedPaths: ParsedIsnadNodeItem[][] = [];
                    if (serverIsnadRecord) {
                      if (serverIsnadRecord.routes.length > 0) {
                        allParsedPaths = serverIsnadRecord.routes.map((rt) =>
                          rt.nodes.map((nd) => ({
                            name: nd.name,
                            roleKind: nd.roleKind,
                            subtitle: nd.subtitle,
                            matchedNarrator: nd.matchedNarratorId
                              ? effectiveNarrators[nd.matchedNarratorId]
                              : undefined,
                            gender: nd.gender,
                            transmissionLabel: nd.transmissionLabel,
                            auditionKind: nd.auditionKind
                          }))
                        );
                      }
                    } else {
                      allParsedPaths = buildParsedIsnadPaths(
                        h.isnadText,
                        book.shortCollectorName,
                        h.bookTitleAr,
                        String(h.idInBook),
                        effectiveNarrators
                      );
                    }

                    const primaryNodes = allParsedPaths[0] || (serverIsnadRecord ? [] : parsedChainNodes);
                    const secondaryPaths = allParsedPaths.slice(1);

                    return primaryNodes.length >= 3 ? (
                      <div className="space-y-2.5">
                        <LiveParsedIsnadDiagram
                          hadithTitle={h.chapterTitleAr}
                          matnText={h.matnText || h.fullText}
                          isnadText={h.isnadText}
                          bookTitleAr={h.bookTitleAr}
                          collectorName={book.collectorName}
                          hadithNumber={String(h.idInBook)}
                          nodes={primaryNodes}
                          extraPaths={secondaryPaths}
                          narratorStatsMap={narratorStatsMap}
                          encyclopediaTheme={encyclopediaTheme}
                          theme={theme}
                          onSelectNarrator={(nid) => onSelectNarrator?.(nid)}
                          onSelectNarratorHadiths={(nid) => onSelectNarratorHadiths?.(nid)}
                          onUnmatchedNarratorClick={(name) =>
                            showToast(
                              `الراوي «${name}» ورد في نص هذا السند، ولم تُدرج ترجمته التفصيلية في معجم الرواة الموسّع بعد.`
                            )
                          }
                        />
                        {statusNotice && (
                          <div
                            className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
                              isDark
                                ? 'bg-[#171B19] border-emerald-700/40 text-emerald-200'
                                : 'bg-[#EEF6F3] border-[#C7DFD7] text-[var(--he-accent)]'
                            }`}
                          >
                            {statusNotice}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className={`rounded-2xl border p-5 text-xs sm:text-sm text-center font-bold ${
                          isDark
                            ? 'bg-[#101413] border-white/10'
                            : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                        }`}
                      >
                        {serverIsnadRecord?.unavailableMessage ||
                          'لم يكتمل توثيق إسناد هذا الحديث'}
                      </div>
                    );
                  })()}
              </section>

              {/* 10. شرح الكلمات الغريبة */}
              <section
                className={`pt-6 border-t space-y-2.5 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                  ١٠. شرح الكلمات الغريبة
                </div>
                {matchedCuratedHadith?.gharibWords && matchedCuratedHadith.gharibWords.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {matchedCuratedHadith.gharibWords.map((gw, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border text-xs sm:text-sm space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="font-black text-[var(--primary-color)]">{gw.word}</div>
                        <div className="leading-relaxed opacity-90">{gw.meaning}</div>
                        {gw.source && <div className="text-[11px] opacity-65">({gw.source})</div>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm leading-relaxed opacity-80">
                    لم تُدرج مفردات غريبة مستقلة لهذا الرقم بعد؛ ويُرجع في غريب ألفاظه إلى «النهاية في غريب الحديث» لابن الأثير وشروح {h.bookTitleAr}.
                  </p>
                )}
              </section>

              {/* 11. الفوائد والأحكام المستنبطة */}
              <section
                className={`pt-6 border-t space-y-2.5 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[#593259] dark:text-[#D9B4D9]">
                  ١١. الفوائد والأحكام المستنبطة
                </div>
                {matchedCuratedHadith && matchedCuratedHadith.benefits.length > 0 ? (
                  <ul className="space-y-2 text-xs sm:text-sm leading-relaxed">
                    {matchedCuratedHadith.benefits.map((bf, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-black text-[var(--primary-color)]">•</span>
                        <span>{bf}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs sm:text-sm leading-relaxed opacity-80">
                    يدخل هذا الحديث ضمن أبواب «{h.chapterTitleAr}» في {h.bookTitleAr}، وتُستنبط فوائده من شروح الأئمة المعتبرين على الكتاب.
                  </p>
                )}
              </section>

              {/* 12. الانتقال إلى طرق الحديث الأخرى والمتابعات والشواهد */}
              <section
                className={`pt-6 border-t space-y-2.5 ${
                  isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                }`}
              >
                <div className="text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                  ١٢. طرق الحديث الأخرى واختلاف الألفاظ والمتابعات
                </div>
                {matchedCuratedHadith ? (
                  <div className="space-y-3">
                    {matchedCuratedHadith.wordingDifferences.map((wd, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border text-xs sm:text-sm space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="font-black">{wd.source}</div>
                        <div className="font-quran text-base font-bold">«{wd.wording}»</div>
                        <div className="opacity-80">{wd.note}</div>
                      </div>
                    ))}
                    {matchedCuratedHadith.mutabaatAndShawahid.map((ms) => (
                      <div
                        key={ms.id}
                        className="p-3.5 rounded-xl border text-xs sm:text-sm space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="font-black">{ms.meetingPointLabel}</div>
                        <div className="opacity-80">
                          {ms.source} ({ms.hadithNumber}) — {ms.summary}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => onSelectCuratedHadith(matchedCuratedHadith.id)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--primary-color)' }}
                    >
                      <GitBranch className="w-4 h-4" />
                      <span>الانتقال إلى صفحة مقارنة جميع طرق هذا الحديث</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm leading-relaxed opacity-80">
                    لمطالعة الطرق والشواهد الأخرى لهذا الحديث، ابحث بجملة من متنه في قسم «التخريج وجمع الطرق» أو «البحث الحديثي».
                  </p>
                )}
              </section>
            </div>
          </article>
        )}

        {/* Manual Bottom Navigation Bar: الحديث السابق | الحديث التالي (NEVER auto-advances) */}
        <nav
          aria-label="التنقل بين الأحاديث"
          className={`w-full rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-[#171918] border-white/10 text-neutral-100'
              : 'bg-white border-[var(--he-border)] text-stone-900 shadow-xs'
          }`}
        >
          <button
            type="button"
            disabled={!singleHadith.hasPrev || loadingSingle}
            onClick={() =>
              singleHadith.prevPos && openSingleHadith({ pos: singleHadith.prevPos })
            }
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-black flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              isDark
                ? 'bg-[#1D3962] text-white hover:bg-[#254778]'
                : 'bg-[#F4F2EA] text-[#1D3962] border border-[#DFD8C4] hover:bg-[#EAE5D7]'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
            <span>الحديث السابق</span>
          </button>

          <div className="text-center text-xs sm:text-sm font-extrabold tabular-nums">
            <div>
              الحديث {singleHadith.currentPos.toLocaleString('ar-EG')} من{' '}
              {singleHadith.totalInScope.toLocaleString('ar-EG')}
            </div>
            <div className="text-[11px] font-semibold opacity-70 mt-0.5">
              {selectedChapterObj ? selectedChapterObj.titleAr : book.bookTitle}
            </div>
          </div>

          <button
            type="button"
            disabled={!singleHadith.hasNext || loadingSingle}
            onClick={() =>
              singleHadith.nextPos && openSingleHadith({ pos: singleHadith.nextPos })
            }
            className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-black bg-[var(--he-primary)] text-white hover:bg-[var(--he-primary-dark)] flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>الحديث التالي</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </nav>
      </div>
    );
  }

  // =========================================================================
  // BOOK OVERVIEW, ORDERED CHAPTERS & HADITH LIST
  // =========================================================================
  return (
    <div className="w-full space-y-6" dir="rtl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center gap-2 cursor-pointer ${
            isDark
              ? 'bg-[#171918] border-white/10 text-neutral-100 hover:bg-white/10'
              : 'bg-white border-[#DFD8C4] text-[var(--he-accent)] hover:bg-[var(--he-surface-alt)]'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى مكتبة المصنفات</span>
        </button>

        {hasLiveApi && (
          <div className="flex flex-wrap items-center gap-2">
            {isOnline && (
              <button
                type="button"
                onClick={() => loadChapters(true)}
                disabled={loadingChapters}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                    : 'bg-white border-[#DFD8C4] text-stone-700 hover:bg-[var(--he-surface-alt)]'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingChapters ? 'animate-spin' : ''}`} />
                <span>فحص التحديثات</span>
              </button>
            )}

            {offlineMeta ? (
              <button
                type="button"
                onClick={handleDeleteOffline}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-rose-950/40 border-rose-500/35 text-rose-200 hover:bg-rose-950/60'
                    : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف النسخة المحفوظة ({formatBytesArabic(offlineMeta.sizeBytes)})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownloadOffline}
                disabled={downloadingOffline || !isOnline}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-black bg-[var(--he-primary)] text-white hover:bg-[var(--he-primary-dark)] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {downloadingOffline ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جارٍ التحميل...</span>
                  </>
                ) : (
                  <>
                    <CloudDownload className="w-3.5 h-3.5" />
                    <span>تحميل للقراءة دون إنترنت (~{book.approxSizeMb || 1.2} م.ب)</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {statusNotice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold ${
            isDark
              ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-200'
              : 'bg-[#EEF6F3] border-[#C7DFD7] text-[var(--he-accent)]'
          }`}
        >
          {statusNotice}
        </div>
      )}

      {/* Book Provenance & Biography Card */}
      <div
        className={`rounded-3xl border overflow-hidden ${
          isDark ? 'bg-[#171918] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
        }`}
      >
        <div className="bg-gradient-to-l from-[var(--he-primary)] to-[var(--he-primary-dark)] px-5 sm:px-7 py-5 text-[#F8F5EE]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black">{book.bookTitle}</h2>
              <p className="text-xs sm:text-sm font-semibold text-[var(--he-gold-soft)]">
                {book.collectorName} (ت {book.deathYear})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {offlineMeta && (
                <span className="px-3 py-1.5 rounded-xl bg-black/25 text-[var(--he-gold-soft)] inline-flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>محفوظ دون إنترنت</span>
                </span>
              )}
              <span className="px-3 py-1.5 rounded-xl bg-black/25 tabular-nums">
                {hasLiveApi
                  ? `${(actualHadithCount || totalCount).toLocaleString('ar-EG')} حديث · ${(
                      actualChapterCount || chapters.length
                    ).toLocaleString('ar-EG')} باباً`
                  : `${curatedHadiths.length} أحاديث مشجّرة ومخرّجة`}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <p className="leading-relaxed">{book.biography}</p>
          <p className="leading-relaxed opacity-85">
            <strong>منهج الكتاب: </strong>
            {book.methodology}
          </p>

          <div
            className={`p-4 rounded-2xl border grid grid-cols-1 md:grid-cols-3 gap-3 text-xs ${
              isDark ? 'bg-[#121514] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
            }`}
          >
            <div>
              <span className="font-black text-[#855A24] dark:text-[var(--he-gold-soft)] block mb-0.5">
                الطبعة والترقيم المعتمد:
              </span>
              <span>{book.standardEdition || 'الطبعة المحققة المعتمدة'}</span>
            </div>
            <div>
              <span className="font-black text-[#855A24] dark:text-[var(--he-gold-soft)] block mb-0.5">
                المصدر والترخيص القانوني:
              </span>
              <span>{book.licenseInfo || 'فهرس علمي موثّق'}</span>
            </div>
            <div>
              <span className="font-black text-[#855A24] dark:text-[var(--he-gold-soft)] block mb-0.5">
                حالة القراءة والمزامنة:
              </span>
              <span>
                {hasLiveApi
                  ? dataSourceMode === 'offline-db'
                    ? 'قراءة محلية من النسخة المحفوظة دون إنترنت'
                    : `متصل بالمصدر المفتوح${
                        lastSyncAt ? ` (${new Date(lastSyncAt).toLocaleDateString('ar-EG')})` : ''
                      }`
                  : 'فهرس علمي وتخريج موثّق'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Curated Deep Isnad-Tree Hadiths Linked to this Book */}
      {curatedHadiths.length > 0 && (
        <div
          className={`rounded-3xl border p-5 space-y-3.5 ${
            isDark ? 'bg-[#171918] border-[var(--he-border)]' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
          }`}
        >
          <h3 className="text-sm sm:text-base font-black flex items-center gap-2 text-[var(--he-accent)] dark:text-[var(--he-accent)]">
            <ShieldCheck className="w-5 h-5" />
            <span>أحاديث مشجّرة بالأسانيد والطرق من هذا المصنّف ({curatedHadiths.length})</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {curatedHadiths.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectCuratedHadith(h.id)}
                className={`p-4 rounded-2xl border text-right cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#121514] border-white/10 hover:border-emerald-500/50'
                    : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] hover:border-[var(--he-primary)]'
                }`}
              >
                <div className="text-xs font-extrabold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                  {h.attributionBadge} · حديث {h.primaryHadithNumber}
                </div>
                <div className="text-sm font-black mt-1 line-clamp-1">{h.title}</div>
                <div className="text-xs opacity-75 line-clamp-1 mt-1">{h.matn}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Transparent Licensing Notice for Curated-Only Books */}
      {!hasLiveApi && (
        <div
          className={`rounded-3xl border p-5 sm:p-6 space-y-2.5 ${
            isDark
              ? 'bg-[#171918] border-white/10 text-neutral-200'
              : 'bg-[#F4F7FA] border-[#DCE4EE] text-stone-800'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-black text-[#1D3962] dark:text-[#9FC0EC]">
            <Info className="w-5 h-5 shrink-0" />
            <span>حالة النص الكامل والالتزام بالترخيص القانوني</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed">
            التزاماً بالمنهج العلمي الصارم والترخيص القانوني المفتوح، لا تقوم الموسوعة بسحب محتوى محمي من مواقع غير مرخصة ولا تولّد نصوصاً تجريبية. يتوفر لهذا المصنّف بطاقته العلمية الكاملة وتخريجاته المرتبطة بالأحاديث المشجّرة، ويمكن استيراد طبعة رقمية مرخصة بصيغة JSON عبر «إدارة الموسوعة والتوثيق».
          </p>
        </div>
      )}

      {/* FULL LIVE / OFFLINE CHAPTER & HADITH BROWSER */}
      {hasLiveApi && (
        <div className="space-y-5">
          {/* In-Book Search & Ordered Chapters Selector */}
          <div
            className={`rounded-3xl border p-5 space-y-4 ${
              isDark ? 'bg-[#171918] border-white/10' : 'bg-white border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
                <Database className="w-5 h-5 text-[var(--he-accent)] dark:text-[var(--he-accent)]" />
                <span>
                  الأبواب والبحث داخل {book.bookTitle} ({totalCount.toLocaleString('ar-EG')} حديث)
                </span>
              </h3>
              {!isOnline && (
                <span className="text-xs font-bold flex items-center gap-1.5 text-[#855A24] dark:text-[var(--he-gold-soft)]">
                  <WifiOff className="w-4 h-4" />
                  <span>وضع عدم الاتصال</span>
                </span>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedSearch(searchText.trim());
                setAppliedNumber(hadithNumberInput.trim());
                setPage(1);
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-55" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="ابحث داخل الكتاب بكلمة من المتن أو اسم راوٍ أو باب..."
                  className={`w-full min-h-[44px] pr-10 pl-3 py-2.5 rounded-xl border text-sm outline-none ${
                    isDark
                      ? 'bg-[#111413] border-white/15 text-white focus:border-emerald-500'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900 focus:border-[var(--he-primary)]'
                  }`}
                />
              </div>
              <div className="sm:col-span-3">
                <input
                  type="number"
                  min={1}
                  value={hadithNumberInput}
                  onChange={(e) => setHadithNumberInput(e.target.value)}
                  placeholder="رقم الحديث"
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
                    isDark
                      ? 'bg-[#111413] border-white/15 text-white focus:border-emerald-500'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900 focus:border-[var(--he-primary)]'
                  }`}
                />
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-black bg-[var(--he-primary)] text-white hover:bg-[var(--he-primary-dark)] cursor-pointer transition-colors"
                >
                  بحث
                </button>
                {(appliedSearch || appliedNumber || selectedChapterId !== null) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText('');
                      setHadithNumberInput('');
                      setAppliedSearch('');
                      setAppliedNumber('');
                      setSelectedChapterId(null);
                      setPage(1);
                    }}
                    className={`min-h-[44px] py-2.5 px-3.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-300'
                        : 'bg-white border-[#DFD8C4] text-stone-700'
                    }`}
                  >
                    إعادة
                  </button>
                )}
              </div>
            </form>

            {/* Ordered Chapters Dropdown */}
            {chapters.length > 0 && (
              <div className="space-y-2 pt-1">
                <label className="text-xs font-extrabold opacity-80 block">
                  فهرس الكتب والأبواب المرتّبة ({chapters.length.toLocaleString('ar-EG')} باباً):
                </label>
                <select
                  value={selectedChapterId === null ? '' : String(selectedChapterId)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedChapterId(val === '' ? null : Number(val));
                    setPage(1);
                  }}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-bold outline-none ${
                    isDark
                      ? 'bg-[#111413] border-white/15 text-white'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900'
                  }`}
                >
                  <option value="">جميع الأبواب والكتب في {book.bookTitle}</option>
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.id}. {ch.titleAr} ({ch.hadithCount.toLocaleString('ar-EG')} حديث)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {errorMsg && (
            <div
              className={`rounded-2xl border p-4 text-sm ${
                isDark
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                  : 'bg-[#FBF6EA] border-[#E4D3AE] text-[#5C3D12]'
              }`}
            >
              {errorMsg}
            </div>
          )}

          {(loadingChapters || loadingHadiths) && (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 opacity-80">
              <Loader2 className="w-7 h-7 animate-spin text-[var(--he-accent)]" />
              <span className="text-xs sm:text-sm font-bold">جارٍ تحميل النصوص الموثّقة للكتاب...</span>
            </div>
          )}

          {!loadingHadiths && !errorMsg && (
            <div className="space-y-4">
              {selectedChapterObj && (
                <div className="flex items-center gap-3 px-2">
                  <div className={`h-px flex-1 ${isDark ? 'bg-emerald-700/40' : 'bg-[#D8D0BC]'}`} />
                  <IslamicOrnament className="w-5 h-5 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                  <span className="text-sm font-black">{selectedChapterObj.titleAr}</span>
                  <IslamicOrnament className="w-5 h-5 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                  <div className={`h-px flex-1 ${isDark ? 'bg-emerald-700/40' : 'bg-[#D8D0BC]'}`} />
                </div>
              )}

              {hadiths.length === 0 ? (
                <div
                  className={`rounded-3xl border p-10 text-center text-sm ${
                    isDark
                      ? 'bg-[#171918] border-white/10 text-neutral-400'
                      : 'bg-white border-[var(--he-border)] text-stone-500'
                  }`}
                >
                  لا توجد نتائج مطابقة لهذا الفلتر داخل الكتاب.
                </div>
              ) : (
                hadiths.map((h) => (
                  <article
                    key={`${h.bookId}-${h.id}-${h.idInBook}`}
                    className={`rounded-3xl border overflow-hidden transition-colors ${
                      isDark
                        ? 'bg-[#171918] border-white/10 hover:border-emerald-700/50'
                        : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)]/50 shadow-xs'
                    }`}
                  >
                    <div
                      className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                        isDark
                          ? 'bg-[#121514] border-white/10 text-neutral-300'
                          : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-extrabold">
                        <span className="text-[var(--he-accent)] dark:text-[var(--he-accent)] tabular-nums">
                          حديث رقم {h.idInBook.toLocaleString('ar-EG')}
                        </span>
                        <span aria-hidden="true" className="opacity-40">·</span>
                        <span>{h.chapterTitleAr}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyHadith(h);
                          }}
                          className={`px-3 py-1.5 rounded-xl border font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                            copiedKey === `${h.bookId}-${h.idInBook}`
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : isDark
                              ? 'bg-[#171918] border-white/10 text-neutral-200 hover:bg-white/10'
                              : 'bg-white border-[#DFD8C4] text-stone-700 hover:bg-[var(--he-surface-alt)]'
                          }`}
                        >
                          {copiedKey === `${h.bookId}-${h.idInBook}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>تم نسخ الحديث</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>نسخ الحديث</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openSingleHadith({ idInBook: h.idInBook })}
                          className="px-3.5 py-1.5 rounded-xl bg-[var(--he-primary)] text-white font-bold text-xs hover:bg-[var(--he-primary-dark)] cursor-pointer transition-colors"
                        >
                          قراءة صفحة الحديث كاملة
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openSingleHadith({ idInBook: h.idInBook })}
                      className="w-full p-5 sm:p-6 text-right space-y-3 cursor-pointer block"
                    >
                      {h.isnadText && (
                        <p className="text-xs sm:text-sm opacity-75 leading-relaxed line-clamp-2">
                          {h.isnadText}
                        </p>
                      )}
                      <p
                        className="font-quran leading-[2.1] font-bold"
                        style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
                      >
                        {h.matnText || h.fullText}
                      </p>
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs opacity-70">
                        <span>
                          {h.bookTitleAr} · حديث {h.idInBook}
                        </span>
                        <span className="font-bold text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                          اضغط للعرض الكامل بالسند والتخريج ←
                        </span>
                      </div>
                    </button>
                  </article>
                ))
              )}

              {/* Page Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-1.5 disabled:opacity-40 cursor-pointer ${
                      isDark
                        ? 'bg-[#171918] border-white/10 text-neutral-200'
                        : 'bg-white border-[#DFD8C4] text-stone-800'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>الصفحة السابقة</span>
                  </button>
                  <span className="text-xs sm:text-sm font-extrabold tabular-nums">
                    صفحة {page.toLocaleString('ar-EG')} من {totalPages.toLocaleString('ar-EG')}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-1.5 disabled:opacity-40 cursor-pointer ${
                      isDark
                        ? 'bg-[#171918] border-white/10 text-neutral-200'
                        : 'bg-white border-[#DFD8C4] text-stone-800'
                    }`}
                  >
                    <span>الصفحة التالية</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
