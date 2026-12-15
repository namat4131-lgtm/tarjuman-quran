import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AArrowDown,
  AArrowUp,
  AlertOctagon,
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Bookmark,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  FileJson,
  GitBranch,
  GraduationCap,
  HardDrive,
  Layers,
  Library,
  Loader2,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Scale,
  ScrollText,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import { Theme, Language } from '../types';
import {
  DEFAULT_API_RETRIES,
  DEFAULT_API_TIMEOUT_MS,
  cachedFetchJson,
  invalidateFetchCache
} from '../utils/fastFetchCache';
import { formatCountLtr } from '../utils/apiBase';
import {
  computeNarratorHadithStatsMap,
  formatArabicHadithCount,
  formatArabicRouteCount,
  getEffectiveHadithThemeSpec,
  getHadithThemeCssVars,
  HADITH_ENCYCLOPEDIA_THEME_LIST,
  HadithEncyclopediaCustomConfig,
  HadithEncyclopediaThemeId,
  loadHadithCustomConfig,
  loadHadithThemeId,
  saveHadithCustomConfig,
  saveHadithThemeId
} from '../data/hadithEncyclopediaThemes';
import { HadithCustomThemeStudio } from '../components/HadithCustomThemeStudio';
import {
  classifyNarratorJarhTadil,
  classifyNarratorReliability,
  HADITH_ATTRIBUTE_META,
  HADITH_GRADE_BANNERS,
  HADITH_GRADE_COLOR_SYSTEM,
  HADITH_TOPICS,
  HadithAttributeTag,
  HadithEncyclopediaStore,
  HadithGrade,
  HadithRecord,
  HadithSectionFilterKey,
  HadithTopicId,
  ISNAD_CONTINUITY_CARDS,
  IsnadChainRecord,
  IsnadContinuityType,
  IsnadCoverageStatusResponse,
  JARH_TADIL_COLOR_META,
  LiveCatalogBookStats,
  LiveCatalogResponse,
  LiveHadithEntry,
  NARRATOR_RELIABILITY_META,
  NarratorRecord,
  NarratorTabaqah,
  PRIMARY_HADITH_GRADE_META,
  PrimaryHadithGrade,
  resolveHadithGradeBadge,
  resolveHadithTakhrijRank,
  TABAQAH_STYLE_META
} from '../data/hadithEncyclopediaTypes';
import {
  getHadithsByBook,
  getHadithsByNarrator,
  loadHadithEncyclopediaStore,
  loadHadithFavorites,
  normalizeHadithArabicSearch,
  resetHadithEncyclopediaStore,
  saveHadithEncyclopediaStore,
  saveHadithFavorites
} from '../data/hadithEncyclopediaData';
import { HADITH_SCIENCE_TERMS } from '../data/hadithSciencesData';
import { IsnadTreeDiagram } from '../components/IsnadTreeDiagram';
import { HadithSciencesTab } from '../components/HadithSciencesTab';
import { HadithAiSearchTab } from '../components/HadithAiSearchTab';
import { HadithLiveBookReader } from '../components/HadithLiveBookReader';
import { HadithRulingsTerminologySection } from '../components/HadithRulingsTerminologySection';
import { FemaleNarratorsSection } from '../components/FemaleNarratorsSection';
import { IsnadCoverageDashboard } from '../components/IsnadCoverageDashboard';
import {
  EncyclopediaBrowserSavedState,
  EncyclopediaHadithBrowser
} from '../components/EncyclopediaHadithBrowser';
import { StandaloneHadithDetailPage } from '../components/StandaloneHadithDetailPage';
import { NarratorFullBiographyPage } from '../components/NarratorFullBiographyPage';
import { HadithSupplementDashboard } from '../components/HadithSupplementDashboard';
import { IslamicOrnament } from '../components/IslamicIcons';
import {
  clearRecentCachedHadiths,
  formatBytesArabic,
  getRecentCachedHadiths,
  listOfflineBooksMeta,
  OfflineBookMeta
} from '../utils/hadithOfflineStorage';
import { copyHadithFormatted, copyTextToClipboardSafe } from '../utils/copyHadithHelper';
import { analyzePerNarrationTadlis } from '../utils/hadithTadlisAnalyzer';

interface HadithEncyclopediaViewProps {
  theme: Theme;
  language?: Language;
  onBack?: () => void;
  onToggleTheme?: () => void;
  initialTab?: 'browse' | 'books' | 'narrators' | 'admin' | 'sciences' | 'ai-search';
  onOpenLibraryBook?: (bookId: string) => void;
}

type EncyclopediaPage =
  | 'home'
  | 'encyclopedia-browse'
  | 'standalone-hadith'
  | 'narrator-bio'
  | 'books'
  | 'book-reader'
  | 'hadith-list'
  | 'hadith-detail'
  | 'search-results'
  | 'isnad-hub'
  | 'takhrij-hub'
  | 'narrators'
  | 'female-narrators'
  | 'isnad-coverage'
  | 'supplement-audit'
  | 'rulings-terminology'
  | 'sciences'
  | 'ai-search'
  | 'admin';

type GradeListFilter =
  | 'all'
  | 'sahih-all'
  | 'muttafaq'
  | 'bukhari-only'
  | 'muslim-only'
  | 'sunan-other'
  | 'sahih'
  | 'hasan'
  | 'disputed'
  | 'daif'
  | 'malul'
  | 'mawdu'
  | 'favorites';

function mapInitialTabToPage(tab?: HadithEncyclopediaViewProps['initialTab']): EncyclopediaPage {
  switch (tab) {
    case 'books':
      return 'books';
    case 'narrators':
      return 'narrators';
    case 'sciences':
      return 'sciences';
    case 'ai-search':
      return 'ai-search';
    case 'admin':
      return 'admin';
    default:
      return 'home';
  }
}

export const HadithEncyclopediaView: React.FC<HadithEncyclopediaViewProps> = ({
  theme,
  language = 'ar',
  onBack,
  onToggleTheme,
  initialTab,
  onOpenLibraryBook
}) => {
  const isDark = theme === 'dark';

  const [store, setStore] = useState<HadithEncyclopediaStore>(() =>
    loadHadithEncyclopediaStore()
  );
  const [favorites, setFavorites] = useState<string[]>(() => loadHadithFavorites());

  // Main Page State
  const [page, setPage] = useState<EncyclopediaPage>(() => mapInitialTabToPage(initialTab));
  const [previousListPage, setPreviousListPage] = useState<EncyclopediaPage>('home');

  // Selected Entities
  const [selectedHadithId, setSelectedHadithId] = useState<string | null>(null);
  const [showIsnadInDetail, setShowIsnadInDetail] = useState<boolean>(true);
  const [selectedNarratorId, setSelectedNarratorId] = useState<string | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [bookReaderFocusSearch, setBookReaderFocusSearch] = useState<boolean>(false);
  const [bookReaderInitialHadithNum, setBookReaderInitialHadithNum] = useState<number | null>(null);

  // Full 42,144-Hadith Encyclopedia Browser, Standalone Hadith Page & Full 13-Point Narrator Biography Page
  const [browseInitialGrade, setBrowseInitialGrade] = useState<HadithSectionFilterKey>('all');
  const [browseInitialBookId, setBrowseInitialBookId] = useState<string>('all');
  const [browseInitialQuery, setBrowseInitialQuery] = useState<string>('');
  const [aiSearchInitialQuery, setAiSearchInitialQuery] = useState<string>('');
  const [browseInitialNarratorId, setBrowseInitialNarratorId] = useState<string>('all');
  const [browseInitialDefect, setBrowseInitialDefect] = useState<HadithAttributeTag | 'all'>('all');
  const [browserSavedState, setBrowserSavedState] = useState<EncyclopediaBrowserSavedState | null>(
    null
  );
  const [unmatchedNarratorName, setUnmatchedNarratorName] = useState<string | null>(null);
  const [browseKey, setBrowseKey] = useState<number>(0);
  const [standaloneTarget, setStandaloneTarget] = useState<{
    bookId: string;
    idInBook: number;
  } | null>(null);
  const [fullBioNarratorId, setFullBioNarratorId] = useState<string | null>(null);
  const [previousStandalonePage, setPreviousStandalonePage] =
    useState<EncyclopediaPage>('encyclopedia-browse');
  const [previousBioPage, setPreviousBioPage] = useState<EncyclopediaPage>('narrators');

  const isnadSectionRef = useRef<HTMLDivElement | null>(null);

  // Filters
  const [gradeListFilter, setGradeListFilter] = useState<GradeListFilter>('all');
  const [topicFilter, setTopicFilter] = useState<'all' | HadithTopicId>('all');
  const [continuityFilter, setContinuityFilter] = useState<IsnadContinuityType | null>(null);
  const [companionFilter, setCompanionFilter] = useState<string>('all');
  const [narratorFilter, setNarratorFilter] = useState<string>('all');
  const [bookListFilter, setBookListFilter] = useState<string>('all');
  const [booksCategoryFilter, setBooksCategoryFilter] = useState<'all' | 'nine-books' | 'additional-sources'>('all');

  // Global Search State
  const [homeSearchInput, setHomeSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchBookFilter, setSearchBookFilter] = useState<string>('all');
  const [liveSearchResults, setLiveSearchResults] = useState<LiveHadithEntry[]>([]);
  const [liveSearchLoading, setLiveSearchLoading] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);
  const [liveSearchQueried, setLiveSearchQueried] = useState('');

  // Narrators Directory Filter + Server Pagination (all 10,210 narrators)
  const [narratorSearch, setNarratorSearch] = useState('');
  const [narratorTabaqahFilter, setNarratorTabaqahFilter] = useState<'all' | NarratorTabaqah>('all');
  const [narratorGenderFilter, setNarratorGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [selectedFemaleNarratorId, setSelectedFemaleNarratorId] = useState<string | null>(null);
  const [dynamicNarrators, setDynamicNarrators] = useState<Record<string, NarratorRecord>>({});
  const [narratorDirPage, setNarratorDirPage] = useState<number>(1);
  const [narratorDirItems, setNarratorDirItems] = useState<
    Array<NarratorRecord & { indexedHadithsCount?: number; indexedRoutesCount?: number }>
  >([]);
  const [narratorDirTotal, setNarratorDirTotal] = useState<number | null>(null);
  const [narratorDirTotalPages, setNarratorDirTotalPages] = useState<number>(1);
  const [narratorDirLoading, setNarratorDirLoading] = useState<boolean>(false);
  const [narratorDirServerReady, setNarratorDirServerReady] = useState<boolean>(false);

  const registerDynamicNarrators = React.useCallback((recs: Record<string, NarratorRecord>) => {
    if (!recs || Object.keys(recs).length === 0) return;
    setDynamicNarrators((prev) => {
      let changed = false;
      for (const id of Object.keys(recs)) {
        if (!prev[id]) {
          changed = true;
          break;
        }
      }
      if (!changed) return prev;
      return { ...prev, ...recs };
    });
  }, []);

  const effectiveNarrators = useMemo<Record<string, NarratorRecord>>(
    () => ({ ...dynamicNarrators, ...store.narrators }),
    [dynamicNarrators, store.narrators]
  );

  // Reading Preferences & Status
  const [fontScale, setFontScale] = useState<number>(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineBooksMeta, setOfflineBooksMeta] = useState<OfflineBookMeta[]>([]);
  const [recentCacheCount, setRecentCacheCount] = useState<number>(0);

  // Real Live Database Catalog Stats (NO estimates!)
  const [catalogData, setCatalogData] = useState<LiveCatalogResponse | null>(null);
  const [catalogLoaded, setCatalogLoaded] = useState<boolean>(false);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Real Persisted Isnad Coverage & Audit Status
  const [isnadCoverageStatus, setIsnadCoverageStatus] = useState<IsnadCoverageStatusResponse | null>(
    null
  );
  const [loadingCoverage, setLoadingCoverage] = useState<boolean>(false);

  // Encyclopedia 5 Built-In Themes + 6th Manual Custom Theme (persisted across sessions with live preview)
  const [encyclopediaThemeId, setEncyclopediaThemeId] = useState<HadithEncyclopediaThemeId>(() =>
    loadHadithThemeId()
  );
  const [themeModalOpen, setThemeModalOpen] = useState<boolean>(false);
  const [previewThemeId, setPreviewThemeId] = useState<HadithEncyclopediaThemeId>(() =>
    loadHadithThemeId()
  );
  const [hadithCustomConfig, setHadithCustomConfig] = useState<HadithEncyclopediaCustomConfig>(() =>
    loadHadithCustomConfig(isDark)
  );

  useEffect(() => {
    setHadithCustomConfig(loadHadithCustomConfig(isDark));
  }, [isDark]);

  // Narrator Hadiths Interactive Modal (Real DB counts + live open-library matches)
  const [narratorHadithsModalId, setNarratorHadithsModalId] = useState<string | null>(null);
  const [narratorLiveItems, setNarratorLiveItems] = useState<LiveHadithEntry[]>([]);
  const [narratorLiveTotal, setNarratorLiveTotal] = useState<number | null>(null);
  const [narratorLiveLoading, setNarratorLiveLoading] = useState<boolean>(false);

  const activeThemeSpec = useMemo(
    () => getEffectiveHadithThemeSpec(encyclopediaThemeId, isDark, hadithCustomConfig),
    [encyclopediaThemeId, isDark, hadithCustomConfig]
  );

  const activeThemeCssVars = useMemo(
    () => getHadithThemeCssVars(encyclopediaThemeId, isDark, hadithCustomConfig),
    [encyclopediaThemeId, isDark, hadithCustomConfig]
  );

  const activeCustomTreeConfig = encyclopediaThemeId === 'custom' ? hadithCustomConfig : null;

  const narratorStatsMap = useMemo(
    () => computeNarratorHadithStatsMap(store.hadiths),
    [store.hadiths]
  );

  // Reset directory page when filters change
  useEffect(() => {
    setNarratorDirPage(1);
  }, [narratorSearch, narratorTabaqahFilter, narratorGenderFilter]);

  // Fetch paginated narrators across the full 10,210-narrator catalog when on the directory page
  useEffect(() => {
    if (page !== 'narrators' || !isOnline) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setNarratorDirLoading(true);
      const params = new URLSearchParams();
      if (narratorSearch.trim()) params.set('q', narratorSearch.trim());
      if (narratorTabaqahFilter !== 'all') params.set('tabaqah', narratorTabaqahFilter);
      if (narratorGenderFilter !== 'all') params.set('gender', narratorGenderFilter);
      params.set('page', String(narratorDirPage));
      params.set('limit', '36');

      cachedFetchJson<{
        ok?: boolean;
        items?: Array<NarratorRecord & { indexedHadithsCount?: number; indexedRoutesCount?: number }>;
        total?: number;
        totalPages?: number;
      }>(`/api/hadith/encyclopedia/narrators?${params.toString()}`, {
        ttlMs: 120_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES
      })
        .then((res) => {
          if (cancelled) return;
          if (res && res.ok && Array.isArray(res.items)) {
            const list = res.items as Array<
              NarratorRecord & { indexedHadithsCount?: number; indexedRoutesCount?: number }
            >;
            setNarratorDirItems(list);
            setNarratorDirTotal(typeof res.total === 'number' ? res.total : list.length);
            setNarratorDirTotalPages(Math.max(1, Number(res.totalPages) || 1));
            setNarratorDirServerReady(true);
            const batch: Record<string, NarratorRecord> = {};
            for (const item of list) {
              batch[item.id] = item;
            }
            registerDynamicNarrators(batch);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setNarratorDirServerReady(false);
          }
        })
        .finally(() => {
          if (!cancelled) setNarratorDirLoading(false);
        });
    }, narratorSearch.trim() ? 200 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    page,
    isOnline,
    narratorSearch,
    narratorTabaqahFilter,
    narratorGenderFilter,
    narratorDirPage,
    registerDynamicNarrators
  ]);

  // On-demand fetch if selectedNarratorId or fullBioNarratorId is from the 9,967 supplement and not yet cached
  useEffect(() => {
    const missingId =
      (selectedNarratorId && !effectiveNarrators[selectedNarratorId] ? selectedNarratorId : null) ||
      (fullBioNarratorId && !effectiveNarrators[fullBioNarratorId] ? fullBioNarratorId : null);
    if (!missingId || !isOnline) return;
    let cancelled = false;
    cachedFetchJson<{ ok?: boolean; narrator?: NarratorRecord }>(
      `/api/hadith/encyclopedia/narrator/${encodeURIComponent(missingId)}`,
      { ttlMs: 300_000, timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
    )
      .then((res) => {
        if (!cancelled && res && res.ok && res.narrator) {
          registerDynamicNarrators({ [res.narrator.id]: res.narrator as NarratorRecord });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedNarratorId, fullBioNarratorId, effectiveNarrators, isOnline, registerDynamicNarrators]);

  // Fetch real open-library occurrences whenever user opens a narrator's Hadiths list modal
  useEffect(() => {
    if (!narratorHadithsModalId) {
      setNarratorLiveItems([]);
      setNarratorLiveTotal(null);
      setNarratorLiveLoading(false);
      return;
    }
    const rec = effectiveNarrators[narratorHadithsModalId];
    if (!rec || rec.id === 'prophet-muhammad' || !isOnline) {
      setNarratorLiveItems([]);
      setNarratorLiveTotal(null);
      setNarratorLiveLoading(false);
      return;
    }

    let cancelled = false;
    setNarratorLiveLoading(true);
    setNarratorLiveItems([]);
    setNarratorLiveTotal(null);

    cachedFetchJson<{ ok?: boolean; items?: LiveHadithEntry[]; total?: number }>(
      `/api/hadith/library/search?q=${encodeURIComponent(rec.shortName)}&limit=20`,
      { ttlMs: 120_000, timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
    )
      .then((data) => {
        if (cancelled) return;
        if (data && data.ok) {
          setNarratorLiveItems(Array.isArray(data.items) ? data.items : []);
          setNarratorLiveTotal(
            typeof data.total === 'number'
              ? data.total
              : Array.isArray(data.items)
              ? data.items.length
              : 0
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNarratorLiveItems([]);
          setNarratorLiveTotal(null);
        }
      })
      .finally(() => {
        if (!cancelled) setNarratorLiveLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [narratorHadithsModalId, effectiveNarrators, isOnline]);

  // Admin state (preserved 100%)
  const [adminSubTab, setAdminSubTab] = useState<
    'hadiths' | 'add-hadith' | 'add-narrator' | 'import-export'
  >('hadiths');
  const [adminMessage, setAdminMessage] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newMatn, setNewMatn] = useState('');
  const [newCompanionId, setNewCompanionId] = useState('abu-hurairah');
  const [newTopicId, setNewTopicId] = useState<HadithTopicId>('iman-aqidah');
  const [newBookId, setNewBookId] = useState('bukhari');
  const [newKitabAndBab, setNewKitabAndBab] = useState('');
  const [newHadithNumber, setNewHadithNumber] = useState('');
  const [newVolumeAndPage, setNewVolumeAndPage] = useState('');
  const [newGrade, setNewGrade] = useState<HadithGrade>('sahih');
  const [newAttributionBadge, setNewAttributionBadge] = useState('رواه البخاري');
  const [newExplanation, setNewExplanation] = useState('');
  const [newChainNarratorIds, setNewChainNarratorIds] = useState<string[]>([
    'prophet-muhammad',
    'abu-hurairah'
  ]);
  const [chainNarratorPicker, setChainNarratorPicker] = useState<string>('abu-salih-alsamman');
  const [newChainContinuity, setNewChainContinuity] = useState<IsnadContinuityType>('muttasil');
  const [newChainConnectedText, setNewChainConnectedText] = useState('');
  const [newChainRuling, setNewChainRuling] = useState('');
  const [newChainRulingSource, setNewChainRulingSource] = useState('');
  const [newStatus, setNewStatus] = useState<'published' | 'pending-review'>('published');

  const [nrFullName, setNrFullName] = useState('');
  const [nrShortName, setNrShortName] = useState('');
  const [nrKunyah, setNrKunyah] = useState('');
  const [nrCity, setNrCity] = useState('');
  const [nrBirth, setNrBirth] = useState('');
  const [nrDeath, setNrDeath] = useState('');
  const [nrTabaqah, setNrTabaqah] = useState<NarratorTabaqah>('tabii');
  const [nrReliability, setNrReliability] = useState('');
  const [nrTeacherId, setNrTeacherId] = useState('abu-hurairah');
  const [nrCritic, setNrCritic] = useState('');
  const [nrCriticQuote, setNrCriticQuote] = useState('');
  const [nrCriticSource, setNrCriticSource] = useState('');
  const [nrBioSource, setNrBioSource] = useState('');
  const [jsonImportText, setJsonImportText] = useState('');

  const refreshOfflineMetrics = async () => {
    const [booksMeta, recentItems] = await Promise.all([
      listOfflineBooksMeta(),
      getRecentCachedHadiths()
    ]);
    setOfflineBooksMeta(booksMeta);
    setRecentCacheCount(recentItems.length);
  };

  // Load real database statistics from backend catalog (90s timeout, 2 automatic retries)
  const fetchLiveCatalog = async (forceRefresh = false) => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      if (forceRefresh) invalidateFetchCache('/api/hadith/library/catalog');
      const data = await cachedFetchJson<LiveCatalogResponse>('/api/hadith/library/catalog', {
        ttlMs: 60_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        forceRefresh
      });
      if (data && data.ok) {
        setCatalogData(data);
        setCatalogError(null);
      } else {
        setCatalogError('تعذّر تحميل إحصائيات موسوعة الحديث من الخادم. يرجى إعادة المحاولة.');
      }
    } catch {
      setCatalogError('تعذّر الاتصال بخادم موسوعة الحديث أو انتهت مهلة الطلب. تحقق من الإنترنت وأعد المحاولة.');
    } finally {
      setCatalogLoaded(true);
      setCatalogLoading(false);
    }
  };

  const fetchIsnadCoverageStatus = async (forceRefresh = false) => {
    setLoadingCoverage(true);
    try {
      const statusUrl = '/api/hadith/isnad-index/status?compact=1';
      if (forceRefresh) invalidateFetchCache(statusUrl);
      const data = await cachedFetchJson<IsnadCoverageStatusResponse>(statusUrl, {
        ttlMs: 60_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES,
        forceRefresh
      });
      if (data && data.ok) {
        setIsnadCoverageStatus(data);
      }
    } catch {
      // handled gracefully when offline or retried via main banner
    } finally {
      setLoadingCoverage(false);
    }
  };

  useEffect(() => {
    refreshOfflineMetrics();
    fetchLiveCatalog();
    fetchIsnadCoverageStatus();
    const onOnline = () => {
      setIsOnline(true);
      fetchLiveCatalog(true);
      fetchIsnadCoverageStatus();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load full isnad-index/status payload when opening browser, coverage dashboard, or narrators directory
  useEffect(() => {
    if (
      (page === 'encyclopedia-browse' ||
        page === 'isnad-coverage' ||
        page === 'narrators' ||
        page === 'female-narrators') &&
      !isnadCoverageStatus &&
      !loadingCoverage
    ) {
      fetchIsnadCoverageStatus();
    }
  }, [page, isnadCoverageStatus, loadingCoverage]);

  const offlineBooksMap = useMemo(() => {
    const map: Record<string, OfflineBookMeta> = {};
    for (const item of offlineBooksMeta) map[item.bookId] = item;
    return map;
  }, [offlineBooksMeta]);

  const liveCatalogMap = useMemo(() => {
    const map: Record<string, LiveCatalogBookStats> = {};
    if (catalogData?.books) {
      for (const b of catalogData.books) map[b.bookId] = b;
    }
    return map;
  }, [catalogData]);

  const totalOfflineBytes = useMemo(
    () => offlineBooksMeta.reduce((acc, b) => acc + (b.sizeBytes || 0), 0),
    [offlineBooksMeta]
  );

  const allNarratorsList = useMemo(() => Object.values(store.narrators), [store.narrators]);
  const allBooksList = useMemo(() => Object.values(store.books), [store.books]);
  const sahabahList = useMemo(
    () => allNarratorsList.filter((n) => n.tabaqah === 'sahabi'),
    [allNarratorsList]
  );
  const publishedHadiths = useMemo(
    () => store.hadiths.filter((h) => h.status === 'published'),
    [store.hadiths]
  );

  // REAL Database Statistics for the 4 Square Colored KPI Cards & 9-Section Breakdown (ZERO sample/fake numbers!)
  const realStats = useMemo(() => {
    const idxSummary = catalogData?.indexedSummary;
    const gb = isnadCoverageStatus?.gradeBreakdown || idxSummary?.gradeBreakdown;
    const offlineTotalHadiths = offlineBooksMeta.reduce((sum, b) => sum + (b.hadithCount || 0), 0);
    const offlineSahihainHadiths = offlineBooksMeta
      .filter((b) => b.bookId === 'bukhari' || b.bookId === 'muslim')
      .reduce((sum, b) => sum + (b.hadithCount || 0), 0);

    const totalHadiths = gb
      ? gb.totalUniqueHadiths
      : catalogData
      ? catalogData.totalOpenHadiths
      : offlineTotalHadiths > 0
      ? offlineTotalHadiths
      : publishedHadiths.length;

    const totalSahih = gb
      ? gb.primaryGrades.sahih
      : catalogData
      ? catalogData.totalSahihainHadiths
      : offlineSahihainHadiths > 0
      ? offlineSahihainHadiths
      : publishedHadiths.filter((h) => h.grade === 'muttafaq' || h.grade === 'sahih').length;

    const totalBooks = allBooksList.length;
    const totalNarrators =
      isnadCoverageStatus?.narratorsSummary?.totalCanonicalNarrators ||
      idxSummary?.totalCanonicalNarrators ||
      Math.max(0, allNarratorsList.length - 1); // excluding Prophet ﷺ root node
    const narratorsWithFullBio =
      isnadCoverageStatus?.narratorsSummary?.narratorsWithFullBio ??
      idxSummary?.narratorsWithFullBio ??
      null;
    const femaleNarratorsCount =
      isnadCoverageStatus?.narratorsSummary?.femaleNarratorsCount ??
      idxSummary?.femaleNarratorsCount ??
      allNarratorsList.filter((n) => n.gender === 'female').length;

    const completeIsnadCount =
      isnadCoverageStatus?.overall.completeIsnadCount ?? idxSummary?.completeIsnadCount ?? null;
    const totalVerifiedRoutes =
      isnadCoverageStatus?.overall.totalVerifiedRoutes ?? idxSummary?.totalVerifiedRoutes ?? null;
    const totalOpenRawRecords = catalogData?.totalOpenHadiths ?? null;
    const ungradedHadiths =
      gb?.primaryGrades.unverified ??
      isnadCoverageStatus?.overall.ungradedHadiths ??
      idxSummary?.ungradedHadiths ??
      0;
    const gradedHadiths =
      isnadCoverageStatus?.overall.gradedHadiths ??
      idxSummary?.gradedHadiths ??
      Math.max(0, totalHadiths - ungradedHadiths);

    return {
      totalHadiths,
      gradedHadiths,
      ungradedHadiths,
      totalSahih,
      totalOpenRawRecords,
      completeIsnadCount,
      totalVerifiedRoutes,
      hasGradeBreakdown: Boolean(gb),
      totalBooks,
      totalNarrators,
      narratorsWithFullBio,
      femaleNarratorsCount,
      realGrades: {
        sahih: gb?.primaryGrades.sahih ?? totalSahih,
        hasan: gb?.primaryGrades.hasan ?? 0,
        daif: gb?.primaryGrades.daif ?? 0,
        daifJiddan: gb?.primaryGrades['daif-jiddan'] ?? 0,
        mawdu: gb?.primaryGrades.mawdu ?? 0,
        unverified: gb?.primaryGrades.unverified ?? 0,
        munkar: gb?.attributes.munkar ?? 0,
        shadh: gb?.attributes.shadh ?? 0,
        malul: gb?.attributes.malul ?? 0,
        disputed: gb?.attributes.disputed ?? 0,
        agreedUpon: gb?.attributes['agreed-upon'] ?? 0,
        lastUpdatedAt: isnadCoverageStatus?.updatedAt || idxSummary?.updatedAt || ''
      },
      curatedCounts: {
        all: publishedHadiths.length,
        sahihAll: publishedHadiths.filter((h) => h.grade === 'muttafaq' || h.grade === 'sahih').length,
        muttafaq: publishedHadiths.filter((h) => resolveHadithTakhrijRank(h).id === 'muttafaq').length,
        bukhariOnly: publishedHadiths.filter((h) => resolveHadithTakhrijRank(h).id === 'bukhari-only').length,
        muslimOnly: publishedHadiths.filter((h) => resolveHadithTakhrijRank(h).id === 'muslim-only').length,
        sunanOther: publishedHadiths.filter((h) => resolveHadithTakhrijRank(h).id === 'sunan-other').length,
        hasan: publishedHadiths.filter((h) => h.grade === 'hasan').length,
        disputed: publishedHadiths.filter((h) => resolveHadithGradeBadge(h).spec.key === 'disputed').length,
        daif: publishedHadiths.filter((h) => h.grade === 'daif').length,
        malul: publishedHadiths.filter((h) => resolveHadithGradeBadge(h).spec.key === 'malul').length,
        mawdu: publishedHadiths.filter((h) => h.grade === 'mawdu').length
      }
    };
  }, [
    isnadCoverageStatus,
    catalogData,
    offlineBooksMeta,
    publishedHadiths,
    allBooksList.length,
    allNarratorsList.length
  ]);

  const selectedHadith = useMemo(
    () => (selectedHadithId ? store.hadiths.find((h) => h.id === selectedHadithId) || null : null),
    [selectedHadithId, store.hadiths]
  );

  const selectedNarrator = useMemo(
    () => (selectedNarratorId ? effectiveNarrators[selectedNarratorId] || null : null),
    [selectedNarratorId, effectiveNarrators]
  );

  const selectedBook = useMemo(
    () => (selectedBookId ? store.books[selectedBookId] || null : null),
    [selectedBookId, store.books]
  );

  // Filtered list for hadith-list page AND prev/next navigation in single-hadith page
  const activeHadithList = useMemo(() => {
    return publishedHadiths.filter((h) => {
      const badge = resolveHadithGradeBadge(h);
      const takhrijRank = resolveHadithTakhrijRank(h);

      if (gradeListFilter === 'favorites') {
        if (!favorites.includes(h.id)) return false;
      } else if (gradeListFilter === 'sahih-all') {
        if (h.grade !== 'muttafaq' && h.grade !== 'sahih') return false;
      } else if (gradeListFilter === 'muttafaq') {
        if (takhrijRank.id !== 'muttafaq') return false;
      } else if (gradeListFilter === 'bukhari-only') {
        if (takhrijRank.id !== 'bukhari-only') return false;
      } else if (gradeListFilter === 'muslim-only') {
        if (takhrijRank.id !== 'muslim-only') return false;
      } else if (gradeListFilter === 'sunan-other') {
        if (takhrijRank.id !== 'sunan-other') return false;
      } else if (gradeListFilter === 'disputed') {
        if (badge.spec.key !== 'disputed') return false;
      } else if (gradeListFilter === 'malul') {
        if (badge.spec.key !== 'malul') return false;
      } else if (gradeListFilter !== 'all' && h.grade !== gradeListFilter) {
        return false;
      }

      if (topicFilter !== 'all' && h.topicId !== topicFilter) return false;

      if (continuityFilter) {
        if (!h.chains.some((c) => c.continuityType === continuityFilter)) return false;
      }

      if (companionFilter !== 'all' && h.companionId !== companionFilter) {
        return false;
      }

      if (narratorFilter !== 'all') {
        const appearsInHadith =
          h.companionId === narratorFilter ||
          h.chains.some((c) => c.narratorIds.includes(narratorFilter));
        if (!appearsInHadith) return false;
      }

      if (bookListFilter !== 'all') {
        const appearsInBook =
          h.primaryBookId === bookListFilter ||
          h.takhrij.some((t) => t.bookId === bookListFilter) ||
          h.chains.some((c) => c.bookId === bookListFilter);
        if (!appearsInBook) return false;
      }

      return true;
    });
  }, [
    publishedHadiths,
    gradeListFilter,
    topicFilter,
    continuityFilter,
    companionFilter,
    narratorFilter,
    bookListFilter,
    favorites
  ]);

  // Curated search matches for Search Results page
  const curatedSearchMatches = useMemo(() => {
    const q = normalizeHadithArabicSearch(searchQuery);
    if (!q) return [];
    return publishedHadiths.filter((h) => {
      if (searchBookFilter !== 'all') {
        const hasBook =
          h.primaryBookId === searchBookFilter ||
          h.takhrij.some((t) => t.bookId === searchBookFilter) ||
          h.chains.some((c) => c.bookId === searchBookFilter);
        if (!hasBook) return false;
      }
      const comp = store.narrators[h.companionId];
      const primaryBook = store.books[h.primaryBookId];
      const chainNarratorNames = h.chains
        .flatMap((c) => c.narratorIds)
        .map((id) => {
          const r = store.narrators[id];
          return r ? `${r.fullName} ${r.shortName} ${r.kunyahAndLaqab}` : id;
        })
        .join(' ');
      const booksBlob = [
        primaryBook?.bookTitle || '',
        primaryBook?.collectorName || '',
        ...h.takhrij.map((t) => `${t.bookTitle} ${t.kitabAndBab} ${t.hadithNumber}`)
      ].join(' ');
      const allText = `${h.title} ${h.matn} ${comp?.fullName || ''} ${comp?.shortName || ''} ${chainNarratorNames} ${booksBlob} ${h.primaryHadithNumber} ${h.gradeLabel}`;
      return normalizeHadithArabicSearch(allText).includes(q);
    });
  }, [publishedHadiths, searchQuery, searchBookFilter, store.narrators, store.books]);

  const filteredNarrators = useMemo(() => {
    const q = normalizeHadithArabicSearch(narratorSearch);
    return allNarratorsList.filter((n) => {
      if (n.id === 'prophet-muhammad') return false;
      if (narratorTabaqahFilter !== 'all' && n.tabaqah !== narratorTabaqahFilter) return false;
      if (narratorGenderFilter === 'female' && n.gender !== 'female') return false;
      if (narratorGenderFilter === 'male' && n.gender === 'female') return false;
      if (!q) return true;
      return normalizeHadithArabicSearch(
        `${n.fullName} ${n.shortName} ${n.kunyahAndLaqab} ${n.nisbahAndCity} ${n.reliabilityGrade}`
      ).includes(q);
    });
  }, [allNarratorsList, narratorSearch, narratorTabaqahFilter, narratorGenderFilter]);

  const filteredBooksList = useMemo(() => {
    if (booksCategoryFilter === 'all') return allBooksList;
    return allBooksList.filter((b) =>
      booksCategoryFilter === 'nine-books'
        ? b.category === 'nine-books'
        : b.category !== 'nine-books'
    );
  }, [allBooksList, booksCategoryFilter]);

  // Execute Global Search (Curated + Live Open Books)
  const executeGlobalSearch = async (rawQuery: string, targetBookId = searchBookFilter) => {
    const trimmed = rawQuery.trim();
    setSearchQuery(trimmed);
    setHomeSearchInput(trimmed);
    setPage('search-results');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (trimmed.length < 2) {
      setLiveSearchResults([]);
      setLiveSearchQueried('');
      setLiveSearchError('أدخل كلمتين أو عبارة واضحة للبحث في المصنفات الحديثية.');
      return;
    }

    if (!isOnline) {
      setLiveSearchResults([]);
      setLiveSearchQueried(trimmed);
      setLiveSearchError(
        'البحث السحابي في نصوص الكتب التسعة المفتوحة يتطلب اتصالاً بالإنترنت؛ تُعرض أدناه النتائج المتوفرة محلياً.'
      );
      return;
    }

    setLiveSearchLoading(true);
    setLiveSearchError(null);
    setLiveSearchQueried(trimmed);
    try {
      const params = new URLSearchParams({
        q: trimmed,
        bookId: targetBookId === 'all' ? 'all' : targetBookId,
        limit: '25',
        page: '1'
      });
      const data = await cachedFetchJson<{
        ok?: boolean;
        error?: string;
        items?: typeof liveSearchResults;
      }>(`/api/hadith/library/search?${params.toString()}`, {
        ttlMs: 120_000,
        timeoutMs: DEFAULT_API_TIMEOUT_MS,
        retries: DEFAULT_API_RETRIES
      });
      if (!data || !data.ok) {
        setLiveSearchError(data?.error || 'تعذّر إتمام البحث في المكتبة المفتوحة حالياً.');
        setLiveSearchResults([]);
        return;
      }
      setLiveSearchResults(data.items || []);
    } catch {
      setLiveSearchError('تعذّر الاتصال بخادم المكتبة الحديثية أو انتهت مهلة الطلب. يرجى إعادة المحاولة.');
      setLiveSearchResults([]);
    } finally {
      setLiveSearchLoading(false);
    }
  };

  // Navigation Helpers
  const openHadithDetail = (
    hadithId: string,
    opts?: { showIsnad?: boolean; fromPage?: EncyclopediaPage }
  ) => {
    setPreviousListPage(opts?.fromPage || (page === 'hadith-detail' ? previousListPage : page));
    setSelectedHadithId(hadithId);
    setShowIsnadInDetail(opts?.showIsnad ?? true);
    setPage('hadith-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBookReader = (
    bookId: string,
    opts?: { focusSearch?: boolean; initialHadithNumber?: number | null }
  ) => {
    setSelectedBookId(bookId);
    setBookReaderFocusSearch(Boolean(opts?.focusSearch));
    setBookReaderInitialHadithNum(opts?.initialHadithNumber ?? null);
    setPage('book-reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openGradeSection = (grade: GradeListFilter) => {
    setGradeListFilter(grade);
    setTopicFilter('all');
    setContinuityFilter(null);
    setCompanionFilter('all');
    setNarratorFilter('all');
    setBookListFilter('all');
    setPage('hadith-list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEncyclopediaBrowser = (opts?: {
    grade?: HadithSectionFilterKey;
    bookId?: string;
    query?: string;
    narratorId?: string;
    defect?: HadithAttributeTag | 'all';
  }) => {
    setBrowserSavedState(null);
    setBrowseInitialGrade(opts?.grade || 'all');
    setBrowseInitialBookId(opts?.bookId || 'all');
    setBrowseInitialQuery(opts?.query || '');
    setBrowseInitialNarratorId(opts?.narratorId || 'all');
    setBrowseInitialDefect(opts?.defect || 'all');
    setBrowseKey((k) => k + 1);
    setPage('encyclopedia-browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStandaloneHadith = (
    bookId: string,
    idInBook: number,
    fromPage?: EncyclopediaPage
  ) => {
    setPreviousStandalonePage(
      fromPage || (page === 'standalone-hadith' ? previousStandalonePage : page)
    );
    setStandaloneTarget({ bookId, idInBook });
    setPage('standalone-hadith');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNarratorFullBio = (narratorId: string, fromPage?: EncyclopediaPage) => {
    const targetPrev = fromPage || (page === 'narrator-bio' ? previousBioPage : page);
    if (!effectiveNarrators[narratorId]) {
      if (isOnline) {
        cachedFetchJson<{ ok?: boolean; narrator?: NarratorRecord }>(
          `/api/hadith/encyclopedia/narrator/${encodeURIComponent(narratorId)}`,
          { ttlMs: 300_000, timeoutMs: DEFAULT_API_TIMEOUT_MS, retries: DEFAULT_API_RETRIES }
        )
          .then((res) => {
            if (res && res.ok && res.narrator) {
              registerDynamicNarrators({ [res.narrator.id]: res.narrator as NarratorRecord });
              setSelectedNarratorId(null);
              setPreviousBioPage(targetPrev);
              setFullBioNarratorId(res.narrator.id);
              setPage('narrator-bio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              setSelectedNarratorId(narratorId);
            }
          })
          .catch(() => setSelectedNarratorId(narratorId));
        return;
      }
      setSelectedNarratorId(narratorId);
      return;
    }
    setSelectedNarratorId(null);
    setPreviousBioPage(targetPrev);
    setFullBioNarratorId(narratorId);
    setPage('narrator-bio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpFromRulingsFilter = (filterTarget: string) => {
    if (filterTarget === 'book:sahih-bukhari') {
      openBookReader('bukhari');
      return;
    }
    if (filterTarget === 'book:sahih-muslim') {
      openBookReader('muslim');
      return;
    }
    const fullBrowserTargets: HadithSectionFilterKey[] = [
      'all',
      'sahih',
      'hasan',
      'daif',
      'daif-jiddan',
      'munkar',
      'shadh',
      'malul',
      'mawdu',
      'disputed',
      'unverified',
      'mauquf',
      'maqtu'
    ];
    if (fullBrowserTargets.includes(filterTarget as HadithSectionFilterKey)) {
      openEncyclopediaBrowser({ grade: filterTarget as HadithSectionFilterKey });
      return;
    }
    const allowed: GradeListFilter[] = [
      'all',
      'sahih-all',
      'muttafaq',
      'bukhari-only',
      'muslim-only',
      'sunan-other',
      'favorites'
    ];
    if (allowed.includes(filterTarget as GradeListFilter)) {
      openGradeSection(filterTarget as GradeListFilter);
      return;
    }
    openEncyclopediaBrowser({ grade: 'all' });
  };

  const updateStore = (next: HadithEncyclopediaStore) => {
    setStore(next);
    saveHadithEncyclopediaStore(next);
  };

  const toggleFavorite = (hadithId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(hadithId)
        ? prev.filter((x) => x !== hadithId)
        : [...prev, hadithId];
      saveHadithFavorites(next);
      return next;
    });
  };

  const handleCopy = async (text: string, key: string) => {
    const res = await copyTextToClipboardSafe(text);
    if (res.ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  // Admin handlers (preserved 100%)
  const handleCreateHadith = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMatn.trim()) {
      setAdminMessage('يرجى إدخال عنوان الحديث ونص المتن كاملاً.');
      return;
    }
    const id = `hadith-custom-${Date.now()}`;
    const book = store.books[newBookId];
    const comp = store.narrators[newCompanionId];
    const chainObj: IsnadChainRecord = {
      id: `chain-${Date.now()}`,
      label: `طريق ${comp?.shortName || ''} — ${book?.bookTitle || newBookId}`,
      bookId: newBookId,
      hadithNumber: newHadithNumber.trim() || 'لم تتوفر بيانات موثقة',
      kitabAndBab: newKitabAndBab.trim() || 'لم تتوفر بيانات موثقة',
      volumeAndPage: newVolumeAndPage.trim() || 'لم تتوفر بيانات موثقة',
      continuityType: newChainContinuity,
      narratorIds:
        newChainNarratorIds.length >= 2
          ? newChainNarratorIds
          : ['prophet-muhammad', newCompanionId],
      connectedText:
        newChainConnectedText.trim() ||
        newChainNarratorIds.map((nid) => store.narrators[nid]?.shortName || nid).join(' ← '),
      wordingInSource: newMatn.trim(),
      isnadRuling: newChainRuling.trim() || 'لم تتوفر بيانات موثقة',
      isnadRulingSource: newChainRulingSource.trim() || 'لم تتوفر بيانات موثقة'
    };

    const newRecord: HadithRecord = {
      id,
      title: newTitle.trim(),
      matn: newMatn.trim(),
      companionId: newCompanionId,
      topicId: newTopicId,
      primaryBookId: newBookId,
      primaryKitabAndBab: newKitabAndBab.trim() || 'لم تتوفر بيانات موثقة',
      primaryHadithNumber: newHadithNumber.trim() || 'لم تتوفر بيانات موثقة',
      primaryVolumeAndPage: newVolumeAndPage.trim() || 'لم تتوفر بيانات موثقة',
      grade: newGrade,
      gradeLabel: HADITH_GRADE_BANNERS[newGrade].label,
      gradeSummary: newChainRuling.trim() || 'حديث مضاف عبر لوحة إدارة الموسوعة.',
      attributionBadge: newAttributionBadge.trim() || book?.shortCollectorName || 'مصدر حديثي',
      scholarlyRulings: newChainRuling.trim()
        ? [
            {
              scholar: newChainRulingSource.trim() || 'توثيق الإدارة',
              scope: 'hadith',
              ruling: newChainRuling.trim(),
              source: newChainRulingSource.trim() || 'لم تتوفر بيانات موثقة'
            }
          ]
        : [],
      takhrij: [
        {
          bookId: newBookId,
          bookTitle: book?.bookTitle || newBookId,
          kitabAndBab: newKitabAndBab.trim() || 'لم تتوفر بيانات موثقة',
          hadithNumber: newHadithNumber.trim() || 'لم تتوفر بيانات موثقة',
          volumeAndPage: newVolumeAndPage.trim() || 'لم تتوفر بيانات موثقة',
          companionName: comp?.fullName || ''
        }
      ],
      chains: [chainObj],
      mutabaatAndShawahid: [],
      wordingDifferences: [],
      ilalNotes: [],
      isnadConvergenceNote: 'طريق مسجل حديثاً عبر لوحة إدارة الموسوعة وقابل لإضافة طرق ومتابعات إضافية.',
      explanation: newExplanation.trim() || 'لم تتوفر بيانات موثقة',
      benefits: [],
      status: newStatus
    };

    updateStore({
      ...store,
      hadiths: [newRecord, ...store.hadiths]
    });
    setNewTitle('');
    setNewMatn('');
    setNewKitabAndBab('');
    setNewHadithNumber('');
    setNewVolumeAndPage('');
    setNewExplanation('');
    setNewChainConnectedText('');
    setNewChainRuling('');
    setNewChainRulingSource('');
    setAdminMessage('تمت إضافة الحديث وربطه بالسند الموحّد والكتاب بنجاح.');
    setAdminSubTab('hadiths');
  };

  const handleCreateNarrator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nrFullName.trim() || !nrShortName.trim()) {
      setAdminMessage('يرجى إدخال الاسم الكامل والاسم المختصر للراوي.');
      return;
    }
    const existing = allNarratorsList.find(
      (n) =>
        normalizeHadithArabicSearch(n.fullName) === normalizeHadithArabicSearch(nrFullName) ||
        normalizeHadithArabicSearch(n.shortName) === normalizeHadithArabicSearch(nrShortName)
    );
    if (existing) {
      setAdminMessage(
        `الراوي «${existing.shortName}» موجود بالفعل في السجل الموحّد ولا يُسمح بالتكرار.`
      );
      return;
    }

    const id = `narrator-${Date.now()}`;
    const newNarrator: NarratorRecord = {
      id,
      fullName: nrFullName.trim(),
      shortName: nrShortName.trim(),
      kunyahAndLaqab: nrKunyah.trim() || 'لم تتوفر بيانات موثقة',
      nisbahAndCity: nrCity.trim() || 'لم تتوفر بيانات موثقة',
      birthYear: nrBirth.trim() || 'لم تتوفر بيانات موثقة',
      deathYear: nrDeath.trim() || 'لم تتوفر بيانات موثقة',
      tabaqah: nrTabaqah,
      tabaqahLabel: TABAQAH_STYLE_META[nrTabaqah].label,
      teacherIds: nrTeacherId ? [nrTeacherId] : [],
      documentedTeachers:
        nrTeacherId && store.narrators[nrTeacherId]
          ? [store.narrators[nrTeacherId].shortName]
          : [],
      studentIds: [],
      documentedStudents: [],
      jarhWaTadil:
        nrCritic.trim() && nrCriticQuote.trim()
          ? [
              {
                scholar: nrCritic.trim(),
                statement: nrCriticQuote.trim(),
                source: nrCriticSource.trim() || 'لم تتوفر بيانات موثقة'
              }
            ]
          : [],
      reliabilityGrade: nrReliability.trim() || 'لم تتوفر بيانات موثقة',
      biographySources: nrBioSource.trim() ? [nrBioSource.trim()] : ['لم تتوفر بيانات موثقة']
    };

    const nextNarrators = { ...store.narrators, [id]: newNarrator };
    if (nrTeacherId && nextNarrators[nrTeacherId]) {
      const teacher = nextNarrators[nrTeacherId];
      if (!teacher.studentIds.includes(id)) {
        nextNarrators[nrTeacherId] = {
          ...teacher,
          studentIds: [...teacher.studentIds, id]
        };
      }
    }

    updateStore({ ...store, narrators: nextNarrators });
    setNrFullName('');
    setNrShortName('');
    setNrKunyah('');
    setNrCity('');
    setNrBirth('');
    setNrDeath('');
    setNrReliability('');
    setNrCritic('');
    setNrCriticQuote('');
    setNrCriticSource('');
    setNrBioSource('');
    setAdminMessage(
      `تم تسجيل الراوي «${newNarrator.shortName}» في قاعدة البيانات الموحّدة وربطه بشيخه.`
    );
  };

  const handleToggleHadithStatus = (hadithId: string) => {
    const nextHadiths = store.hadiths.map((h) =>
      h.id === hadithId
        ? {
            ...h,
            status: (h.status === 'published' ? 'pending-review' : 'published') as
              | 'published'
              | 'pending-review'
          }
        : h
    );
    updateStore({ ...store, hadiths: nextHadiths });
  };

  const handleDeleteHadith = (hadithId: string) => {
    updateStore({
      ...store,
      hadiths: store.hadiths.filter((h) => h.id !== hadithId)
    });
    if (selectedHadithId === hadithId) {
      setSelectedHadithId(null);
      setPage('home');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tarjuman-hadith-encyclopedia.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonImportText) as Partial<HadithEncyclopediaStore>;
      if (!parsed || (!parsed.hadiths && !parsed.narrators && !parsed.books)) {
        setAdminMessage('ملف JSON غير صالح؛ يجب أن يحتوي على hadiths أو narrators أو books.');
        return;
      }
      const next: HadithEncyclopediaStore = {
        narrators: { ...store.narrators, ...(parsed.narrators || {}) },
        books: { ...store.books, ...(parsed.books || {}) },
        hadiths: Array.isArray(parsed.hadiths) ? parsed.hadiths : store.hadiths
      };
      updateStore(next);
      setJsonImportText('');
      setAdminMessage('تم استيراد بيانات الموسوعة ودمجها مع السجل الموحّد بنجاح.');
    } catch {
      setAdminMessage('تعذّر قراءة نص JSON؛ تأكد من سلامة الصيغة.');
    }
  };

  // Curated single-hadith navigation scope (manual Prev / Next)
  const detailNavList = useMemo(() => {
    if (selectedHadith && activeHadithList.some((h) => h.id === selectedHadith.id)) {
      return activeHadithList;
    }
    return publishedHadiths;
  }, [selectedHadith, activeHadithList, publishedHadiths]);

  const detailCurrentIndex = useMemo(() => {
    if (!selectedHadith) return -1;
    return detailNavList.findIndex((h) => h.id === selectedHadith.id);
  }, [selectedHadith, detailNavList]);

  const gradeSectionTitleMap: Record<GradeListFilter, string> = {
    all: 'جميع الأحاديث المشجّرة والموثّقة',
    'sahih-all': 'الأحاديث الصحيحة والمتفق عليها',
    muttafaq: 'المتفق عليه (أخرجه البخاري ومسلم)',
    'bukhari-only': 'الأحاديث التي انفرد بها الإمام البخاري',
    'muslim-only': 'الأحاديث التي انفرد بها الإمام مسلم',
    'sunan-other': 'أحاديث أصحاب السنن وبقية المصنفات',
    sahih: 'الأحاديث الصحيحة',
    hasan: 'الأحاديث الحسنة',
    disputed: 'أحاديث فيها خلاف علمي في الحكم أو تحتاج بياناً',
    daif: 'الأحاديث الضعيفة (للبيان العلمي)',
    malul: 'الأحاديث المعلولة والمنكرة وشديدة الضعف',
    mawdu: 'الأحاديث الموضوعة (للتحذير العلمي الموثّق)',
    favorites: 'الأحاديث المحفوظة في المفضلة'
  };

  // EXACTLY 6 Distinct, Non-Duplicated Main Encyclopedia Sections (All sub-pages preserved inside parent sections)
  const encyclopediaSections: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accentBg: string;
    onClick: () => void;
    subActions?: Array<{ label: string; onClick: () => void }>;
  }> = [
    {
      id: 'hadith-library',
      title: 'مكتبة الأحاديث',
      subtitle:
        catalogData || isnadCoverageStatus
          ? `${formatCountLtr(realStats.totalHadiths)} حديثاً في ${formatCountLtr(realStats.totalBooks)} مصنفاً بمختلف درجاتها ومصادرها وأسانيدها`
          : 'جارٍ تحميل إحصائيات المصنفات والأحاديث المفهرسة...',
      icon: <BookOpen className="w-5 h-5" />,
      accentBg: '#08584A',
      onClick: () => openEncyclopediaBrowser({ grade: 'all' }),
      subActions: [
        {
          label: `مكتبة المصنفات (${formatCountLtr(realStats.totalBooks)})`,
          onClick: () => {
            setPage('books');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        },
        {
          label: 'البحث الحديثي الذكي',
          onClick: () => {
            setPage('ai-search');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        },
        {
          label: 'لوحة الاستدراك الشامل',
          onClick: () => {
            setPage('supplement-audit');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      ]
    },
    {
      id: 'hadith-rulings',
      title: 'أحكام الحديث',
      subtitle: realStats.hasGradeBreakdown
        ? `تصنيف الأحاديث (${formatCountLtr(realStats.realGrades.sahih)} صحيح · ${formatCountLtr(realStats.realGrades.hasan)} حسن · ${formatCountLtr(realStats.realGrades.daif)} ضعيف · ${formatCountLtr(realStats.realGrades.mawdu)} موضوع) وأقوال العلماء وأسباب الحكم`
        : 'تصنيف الأحاديث بحسب أحكام العلماء وأسباب الحكم...',
      icon: <Scale className="w-5 h-5" />,
      accentBg: '#15803D',
      onClick: () => {
        setPage('rulings-terminology');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      subActions: [
        {
          label: 'الأحاديث الصحيحة',
          onClick: () => openEncyclopediaBrowser({ grade: 'sahih' })
        },
        {
          label: 'الضعيفة والمعلولة',
          onClick: () => openEncyclopediaBrowser({ grade: 'daif' })
        }
      ]
    },
    {
      id: 'hadith-terminology',
      title: 'مصطلح الحديث',
      subtitle: `${HADITH_SCIENCE_TERMS.length} مصطلحاً وتعريفاً وضابطاً في قبول الحديث ورده وأقسام الخبر`,
      icon: <ScrollText className="w-5 h-5" />,
      accentBg: '#855A24',
      onClick: () => {
        setPage('sciences');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    {
      id: 'hadith-sciences',
      title: 'علوم الحديث',
      subtitle: 'علم العلل والتخريج ومختلف الحديث والناسخ والمنسوخ وجمع المتابعات والشواهد',
      icon: <Layers className="w-5 h-5" />,
      accentBg: '#1D3962',
      onClick: () => {
        setPage('takhrij-hub');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      subActions: [
        {
          label: 'الأحاديث المعلولة',
          onClick: () => openEncyclopediaBrowser({ grade: 'malul' })
        },
        {
          label: 'علوم المصطلح والضوابط',
          onClick: () => {
            setPage('sciences');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      ]
    },
    {
      id: 'narrators-jarh-tadil',
      title: 'الرواة والجرح والتعديل',
      subtitle:
        catalogData || isnadCoverageStatus
          ? `${formatCountLtr(realStats.totalNarrators)} راوياً وصحابية ومحدّثة${
              realStats.narratorsWithFullBio !== null
                ? ` (${formatCountLtr(realStats.narratorsWithFullBio)} بتراجم كاملة)`
                : ''
            } بأقوال النقاد ومراتب الجرح والتعديل ومروياتهم`
          : 'تراجم الرواة والصحابيات ومراتب الجرح والتعديل ومروياتهم...',
      icon: <Users className="w-5 h-5" />,
      accentBg: '#593259',
      onClick: () => {
        setPage('narrators');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      subActions: [
        {
          label: `الصحابيات والراويات (${formatCountLtr(realStats.femaleNarratorsCount)})`,
          onClick: () => {
            setSelectedFemaleNarratorId(null);
            setPage('female-narrators');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      ]
    },
    {
      id: 'isnad-trees',
      title: 'شجرة الأسانيد',
      subtitle: isnadCoverageStatus
        ? `${formatCountLtr(isnadCoverageStatus.overall.completeIsnadCount)} شجرة إسناد مكتملة و${formatCountLtr(isnadCoverageStatus.overall.totalVerifiedRoutes)} طريقاً موثّقاً`
        : 'عرض عمودي وتفرّعات الطرق والأسانيد وتدقيق التغطية الفعلية',
      icon: <GitBranch className="w-5 h-5" />,
      accentBg: '#0F766E',
      onClick: () => {
        setPage('isnad-hub');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      subActions: [
        {
          label: 'تقرير إنجاز شجرة الإسناد',
          onClick: () => {
            fetchIsnadCoverageStatus();
            setPage('isnad-coverage');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      ]
    }
  ];

  const handleBackNavigation = () => {
    if (page === 'home') {
      onBack?.();
      return;
    }
    if (page === 'book-reader') {
      setPage('books');
      return;
    }
    if (page === 'hadith-detail') {
      setSelectedHadithId(null);
      setPage(previousListPage === 'hadith-detail' ? 'home' : previousListPage);
      return;
    }
    if (page === 'standalone-hadith') {
      setStandaloneTarget(null);
      setPage(
        previousStandalonePage === 'standalone-hadith'
          ? 'encyclopedia-browse'
          : previousStandalonePage
      );
      return;
    }
    if (page === 'narrator-bio') {
      setFullBioNarratorId(null);
      setPage(previousBioPage === 'narrator-bio' ? 'narrators' : previousBioPage);
      return;
    }
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      style={{
        ...activeThemeCssVars,
        backgroundColor: 'var(--he-page-bg)'
      }}
      className={`w-full min-h-screen pb-28 pt-2 px-1 sm:px-2 rounded-3xl transition-colors ${
        isDark ? 'text-[#F3F1EA]' : 'text-[#1C1B18]'
      }`}
      dir="rtl"
    >
      {/* ================================================================= */}
      {/* CALM, CLEAN UTILITY TOP BAR (No clutter, high contrast)           */}
      {/* ================================================================= */}
      <div
        className={`w-full rounded-2xl border px-4 sm:px-5 py-3 mb-6 flex flex-wrap items-center justify-between gap-3 ${
          isDark
            ? 'bg-[var(--he-surface)] border-[var(--he-border)]'
            : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {(page !== 'home' || onBack) && (
            <button
              type="button"
              onClick={handleBackNavigation}
              className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-100 hover:bg-white/10'
                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-[var(--he-accent)] hover:opacity-90'
              }`}
            >
              <ArrowRight className="w-4 h-4" />
              <span>{page === 'home' ? 'الرئيسية' : 'رجوع'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPage('home');
              setSelectedHadithId(null);
              setSelectedBookId(null);
            }}
            className="text-right min-w-0 cursor-pointer"
          >
            <div className="text-sm sm:text-base font-black text-[var(--he-accent)] truncate">
              موسوعة الحديث النبوي الشريف
            </div>
          </button>
        </div>

        {/* Reading Font Scale + Encyclopedia Themes + Light/Dark Switch + Connection Indicator */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPreviewThemeId(encyclopediaThemeId);
              setThemeModalOpen(true);
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors text-white"
            style={{
              backgroundColor: activeThemeSpec.primary,
              borderColor: activeThemeSpec.primaryDark
            }}
            title="اختيار سمة الألوان لموسوعة الحديث"
          >
            <Palette className="w-4 h-4" style={{ color: activeThemeSpec.goldSoft }} />
            <span>سمات الموسوعة</span>
          </button>

          <div
            className={`flex items-center gap-0.5 px-1.5 py-1 rounded-xl border ${
              isDark
                ? 'bg-black/30 border-white/10'
                : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
            }`}
            title="تكبير وتصغير خط القراءة"
          >
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
              className={`p-1.5 rounded-lg cursor-pointer ${
                isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-white text-stone-700'
              }`}
              aria-label="تصغير الخط"
            >
              <AArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setFontScale(1)}
              className="px-1.5 font-mono text-[11px] font-bold tabular-nums opacity-80 cursor-pointer"
              title="الخط الافتراضي"
            >
              {Math.round(fontScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
              className={`p-1.5 rounded-lg cursor-pointer ${
                isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-white text-stone-700'
              }`}
              aria-label="تكبير الخط"
            >
              <AArrowUp className="w-4 h-4" />
            </button>
          </div>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-[var(--he-gold-soft)] hover:bg-white/10'
                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-[var(--he-accent)] hover:opacity-90'
              }`}
              title={isDark ? 'تبديل للوضع النهاري' : 'تبديل للوضع الليلي'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">{isDark ? 'نهاري' : 'ليلي'}</span>
            </button>
          )}

          <span
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border hidden sm:inline-flex items-center gap-1.5 ${
              isOnline
                ? isDark
                  ? 'bg-emerald-950/40 border-emerald-700/40 text-emerald-300'
                  : 'bg-[#EEF6F3] border-[#C7DFD7] text-[var(--he-accent)]'
                : isDark
                ? 'bg-amber-950/40 border-amber-700/40 text-amber-200'
                : 'bg-[#FBF6EA] border-[#E4D3AE] text-[#855A24]'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'متصل' : 'دون إنترنت'}</span>
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 1. HOMEPAGE — SPACIOUS TITLE, SEARCH, 2x2 KPI CARDS, 11 SECTIONS  */}
      {/* ================================================================= */}
      {page === 'home' && (
        <div className="space-y-8">
          {/* Editorial Title + Top Search Bar */}
          <section
            className={`rounded-3xl border px-5 sm:px-8 py-7 sm:py-9 space-y-6 ${
              isDark
                ? 'bg-[var(--he-surface)] border-[var(--he-border)]'
                : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="text-center space-y-3 max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-3">
                <span className={`h-px w-12 ${isDark ? 'bg-emerald-700/50' : 'bg-[#D6CEB8]'}`} />
                <IslamicOrnament className="w-6 h-6 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                <span className={`h-px w-12 ${isDark ? 'bg-emerald-700/50' : 'bg-[#D6CEB8]'}`} />
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[var(--he-accent)] dark:text-[#F8F5EE]">
                موسوعة الحديث النبوي الشريف
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed opacity-75">
                مكتبة حديثية علمية لقراءة دواوين السنة النبوية، ودراسة شجرة الإسناد وتراجم الرواة، والتخريج، وعلوم الحديث بموثوقية عالية
              </p>
            </div>

            {/* Clear Top Search Bar — Searches ALL 42,144+ Indexed Hadiths */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                openEncyclopediaBrowser({ grade: 'all', query: homeSearchInput.trim() });
              }}
              className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-[var(--he-accent)] dark:text-[var(--he-accent)] pointer-events-none" />
                <input
                  type="text"
                  value={homeSearchInput}
                  onChange={(e) => setHomeSearchInput(e.target.value)}
                  placeholder={
                    catalogData || isnadCoverageStatus
                      ? `ابحث في ${formatCountLtr(realStats.totalHadiths)} حديثاً باللفظ أو الصحابي أو الراوي أو رقم الحديث...`
                      : 'ابحث في موسوعة الحديث باللفظ أو الصحابي أو الراوي أو رقم الحديث...'
                  }
                  className={`w-full min-h-[52px] pr-12 pl-4 py-3 rounded-2xl border text-sm sm:text-base font-semibold outline-none transition-colors ${
                    isDark
                      ? 'bg-[#101312] border-white/15 text-white placeholder:text-neutral-500 focus:border-emerald-500'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-[#1C1B18] placeholder:text-stone-500 focus:border-[var(--he-primary)] focus:bg-white'
                  }`}
                />
              </div>
              <button
                type="submit"
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[var(--he-primary)] hover:bg-[var(--he-primary-dark)] text-white text-sm sm:text-base font-black transition-colors cursor-pointer whitespace-nowrap"
              >
                بحث في الموسوعة الكاملة
              </button>
              <button
                type="button"
                data-testid="hadith-home-smart-search-btn"
                onClick={() => {
                  setAiSearchInitialQuery(homeSearchInput.trim());
                  setPage('ai-search');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[52px] px-5 py-3 rounded-2xl border text-sm font-black transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2 ${
                  isDark
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200 hover:bg-amber-500/25'
                    : 'bg-amber-50 border-amber-400 text-amber-950 hover:bg-amber-100'
                }`}
              >
                <Brain className="w-4 h-4 shrink-0" />
                <span>البحث الذكي</span>
              </button>
            </form>
          </section>

          {/* Final Fetch Error Banner with Retry (shown only after all retries fail) */}
          {!catalogLoading && catalogError && !catalogData && !isnadCoverageStatus && (
            <div
              role="alert"
              data-testid="hadith-stats-error"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3"
            >
              <span>{catalogError}</span>
              <button
                type="button"
                onClick={() => {
                  fetchLiveCatalog(true);
                  fetchIsnadCoverageStatus(true);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* 2×2 COLORED SQUARE KPI CARDS (REAL AUDITED DB COUNTS ONLY) */}
          <section aria-label="إحصائيات قاعدة البيانات" className="space-y-3">
            <div className="grid grid-cols-2 gap-4 sm:gap-5">
              {/* 1. Top-Right: إجمالي الأحاديث */}
              <button
                type="button"
                onClick={() => openEncyclopediaBrowser({ grade: 'all' })}
                style={{ backgroundColor: activeThemeSpec.kpiCards[0] }}
                className="group rounded-3xl hover:brightness-110 text-[#F8F5EE] p-5 sm:p-7 min-h-[172px] sm:min-h-[208px] flex flex-col justify-between text-right transition-all active:scale-[0.985] cursor-pointer shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 flex items-center justify-center"
                    style={{ color: activeThemeSpec.goldSoft }}
                  >
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <ChevronLeft
                    className="w-5 h-5 opacity-75 group-hover:-translate-x-1 transition-transform"
                    style={{ color: activeThemeSpec.goldSoft }}
                  />
                </div>

                <div className="space-y-1.5 mt-4">
                  <div
                    data-testid="hadith-kpi-total"
                    className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight tabular-nums whitespace-nowrap"
                  >
                    {catalogData || isnadCoverageStatus ? (
                      <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                        {formatCountLtr(realStats.totalHadiths)}
                      </span>
                    ) : catalogLoading ? (
                      <span className="text-sm sm:text-base font-bold opacity-85">جارٍ التحميل...</span>
                    ) : (
                      <span className="text-sm sm:text-base font-bold opacity-85">تعذّر التحميل</span>
                    )}
                  </div>
                  <div className="text-base sm:text-xl font-black leading-snug">
                    إجمالي الأحاديث المفهرسة
                  </div>
                  <div className="text-xs sm:text-sm text-[#F8F5EE]/80 font-medium">
                    {catalogData || isnadCoverageStatus ? (
                      realStats.hasGradeBreakdown ? (
                        <>
                          المُدرَّجة:{' '}
                          <span dir="ltr" className="inline-block font-bold tabular-nums">
                            {formatCountLtr(realStats.gradedHadiths)}
                          </span>{' '}
                          · غير المُدرَّجة:{' '}
                          <span dir="ltr" className="inline-block font-bold tabular-nums">
                            {formatCountLtr(realStats.ungradedHadiths)}
                          </span>
                        </>
                      ) : realStats.totalOpenRawRecords &&
                        realStats.totalOpenRawRecords !== realStats.totalHadiths ? (
                        <>
                          أحاديث فريدة بعد توحيد الترقيم من{' '}
                          <span dir="ltr" className="inline-block tabular-nums">
                            {formatCountLtr(realStats.totalOpenRawRecords)}
                          </span>{' '}
                          سجل في الكتب المفتوحة
                        </>
                      ) : (
                        'سجلات حقيقية مفهرسة في جميع المصنفات'
                      )
                    ) : (
                      'يُجلب الإجمالي الحقيقي من الخادم...'
                    )}
                  </div>
                </div>
              </button>

              {/* 2. Top-Left: المصنفات */}
              <button
                type="button"
                onClick={() => {
                  setPage('books');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{ backgroundColor: activeThemeSpec.kpiCards[1] }}
                className="group rounded-3xl hover:brightness-110 text-[#F8F5EE] p-5 sm:p-7 min-h-[172px] sm:min-h-[208px] flex flex-col justify-between text-right transition-all active:scale-[0.985] cursor-pointer shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 flex items-center justify-center"
                    style={{ color: activeThemeSpec.goldSoft }}
                  >
                    <Library className="w-6 h-6" />
                  </div>
                  <ChevronLeft
                    className="w-5 h-5 opacity-75 group-hover:-translate-x-1 transition-transform"
                    style={{ color: activeThemeSpec.goldSoft }}
                  />
                </div>

                <div className="space-y-1.5 mt-4">
                  <div className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight tabular-nums whitespace-nowrap">
                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                      {formatCountLtr(realStats.totalBooks)}
                    </span>
                  </div>
                  <div className="text-base sm:text-xl font-black leading-snug">
                    المصنفات
                  </div>
                  <div className="text-xs sm:text-sm text-[#F8F5EE]/80 font-medium">
                    مجموع كتب الحديث ({formatCountLtr(realStats.totalBooks)} مصنفاً مفهرساً)
                  </div>
                </div>
              </button>

              {/* 3. Bottom-Right: الأحاديث الصحيحة */}
              <button
                type="button"
                onClick={() => openEncyclopediaBrowser({ grade: 'sahih' })}
                style={{ backgroundColor: activeThemeSpec.kpiCards[2] }}
                className="group rounded-3xl hover:brightness-110 text-[#F8F5EE] p-5 sm:p-7 min-h-[172px] sm:min-h-[208px] flex flex-col justify-between text-right transition-all active:scale-[0.985] cursor-pointer shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 text-[#F5DFB0] flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <ChevronLeft className="w-5 h-5 text-[#F5DFB0]/70 group-hover:-translate-x-1 transition-transform" />
                </div>

                <div className="space-y-1.5 mt-4">
                  <div className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight tabular-nums whitespace-nowrap">
                    {catalogData || isnadCoverageStatus ? (
                      <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                        {formatCountLtr(realStats.totalSahih)}
                      </span>
                    ) : catalogLoading ? (
                      <span className="text-sm sm:text-base font-bold opacity-85">جارٍ التحميل...</span>
                    ) : (
                      <span className="text-sm sm:text-base font-bold opacity-85">—</span>
                    )}
                  </div>
                  <div className="text-base sm:text-xl font-black leading-snug">
                    الأحاديث الصحيحة
                  </div>
                  <div className="text-xs sm:text-sm text-[#F8F5EE]/80 font-medium">
                    بحسب أحكام العلماء الموثّقة
                  </div>
                </div>
              </button>

              {/* 4. Bottom-Left: رواة الحديث */}
              <button
                type="button"
                onClick={() => {
                  setPage('narrators');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{ backgroundColor: activeThemeSpec.kpiCards[3] }}
                className="group rounded-3xl hover:brightness-110 text-[#F8F5EE] p-5 sm:p-7 min-h-[172px] sm:min-h-[208px] flex flex-col justify-between text-right transition-all active:scale-[0.985] cursor-pointer shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 text-[#EBD6EB] flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <ChevronLeft className="w-5 h-5 text-[#EBD6EB]/70 group-hover:-translate-x-1 transition-transform" />
                </div>

                <div className="space-y-1.5 mt-4">
                  <div className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight tabular-nums whitespace-nowrap">
                    {catalogData || isnadCoverageStatus ? (
                      <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                        {formatCountLtr(realStats.totalNarrators)}
                      </span>
                    ) : catalogLoading ? (
                      <span className="text-sm sm:text-base font-bold opacity-85">جارٍ التحميل...</span>
                    ) : (
                      <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                        {formatCountLtr(realStats.totalNarrators)}
                      </span>
                    )}
                  </div>
                  <div className="text-base sm:text-xl font-black leading-snug">
                    رواة الحديث
                  </div>
                  <div className="text-xs sm:text-sm text-[#F8F5EE]/80 font-medium">
                    {realStats.narratorsWithFullBio !== null ? (
                      <>
                        <span dir="ltr" className="inline-block font-bold tabular-nums">
                          {formatCountLtr(realStats.narratorsWithFullBio)}
                        </span>{' '}
                        بتراجم كاملة
                      </>
                    ) : (
                      'رجالاً ونساءً'
                    )}
                    {realStats.totalVerifiedRoutes !== null ? (
                      <>
                        {' '}
                        ·{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatCountLtr(realStats.totalVerifiedRoutes)}
                        </span>{' '}
                        طريقاً
                      </>
                    ) : (
                      ' · أعلام الأسانيد'
                    )}
                  </div>
                </div>
              </button>
            </div>
          </section>

          {/* FULL-DATABASE 9-SECTION HADITH GRADE CLASSIFICATION (REAL AUDITED NUMBERS — ZERO DOUBLE COUNTING) */}
          <section
            aria-label="تصنيف جميع أحاديث الموسوعة حسب الحكم الحديثي"
            className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${
              isDark
                ? 'bg-[var(--he-surface)] border-white/10'
                : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-[var(--he-accent)]" />
                  <h2 className="text-lg sm:text-xl font-black">
                    حصر وتصنيف جميع الأحاديث حسب الحكم الحديثي الموثّق
                  </h2>
                </div>
                <p className="text-xs opacity-75 leading-relaxed">
                  {catalogData || isnadCoverageStatus ? (
                    <>
                      أرقام حقيقية مستخرجة مباشرة من الفهرس الموحّد: المجموع{' '}
                      <span dir="ltr" className="inline-block font-bold tabular-nums">
                        {formatCountLtr(realStats.totalHadiths)}
                      </span>{' '}
                      (المُدرَّجة{' '}
                      <span dir="ltr" className="inline-block font-bold tabular-nums">
                        {formatCountLtr(realStats.gradedHadiths)}
                      </span>{' '}
                      · غير المُدرَّجة{' '}
                      <span dir="ltr" className="inline-block font-bold tabular-nums">
                        {formatCountLtr(realStats.ungradedHadiths)}
                      </span>
                      {realStats.completeIsnadCount !== null && (
                        <>
                          {' '}
                          ·{' '}
                          <span dir="ltr" className="inline-block tabular-nums">
                            {formatCountLtr(realStats.completeIsnadCount)}
                          </span>{' '}
                          بشجرة إسناد مكتملة
                        </>
                      )}
                      ). مجموع الفئات الأساسية الست يساوي{' '}
                      <span dir="ltr" className="inline-block font-bold tabular-nums">
                        {formatCountLtr(realStats.totalHadiths)}
                      </span>{' '}
                      بدقة دون أي عدّ مزدوج، وتُعرض الأوصاف المتداخلة في صف مستقل.
                    </>
                  ) : catalogLoading ? (
                    'جارٍ تحميل أعداد الأحاديث وتوزيع الأحكام من الخادم...'
                  ) : (
                    'تعذّر تحميل توزيع الأحكام من الخادم حالياً.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {realStats.realGrades.lastUpdatedAt && (
                  <span className="text-[11px] font-bold opacity-70">
                    آخر تحديث:{' '}
                    {new Date(realStats.realGrades.lastUpdatedAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => openEncyclopediaBrowser({ grade: 'all' })}
                  className="px-3.5 py-2 rounded-xl text-xs font-black text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: activeThemeSpec.primary }}
                >
                  فتح متصفح الموسوعة الكامل ←
                </button>
              </div>
            </div>

            {/* 6 Primary Non-Overlapping Grades (Sum === Total Unique Hadiths) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {(
                [
                  'sahih',
                  'hasan',
                  'daif',
                  'daif-jiddan',
                  'mawdu',
                  'unverified'
                ] as PrimaryHadithGrade[]
              ).map((gKey) => {
                const meta = PRIMARY_HADITH_GRADE_META[gKey];
                const countMap: Record<PrimaryHadithGrade, number> = {
                  sahih: realStats.realGrades.sahih,
                  hasan: realStats.realGrades.hasan,
                  daif: realStats.realGrades.daif,
                  'daif-jiddan': realStats.realGrades.daifJiddan,
                  mawdu: realStats.realGrades.mawdu,
                  unverified: realStats.realGrades.unverified
                };
                return (
                  <button
                    key={gKey}
                    type="button"
                    onClick={() => openEncyclopediaBrowser({ grade: gKey })}
                    className="rounded-2xl border p-4 text-right space-y-1 transition-all hover:brightness-95 cursor-pointer"
                    style={{
                      backgroundColor: isDark ? meta.bgDark : meta.bgLight,
                      borderColor: isDark ? meta.borderDark : meta.borderLight,
                      color: isDark ? meta.textDark : meta.textLight
                    }}
                  >
                    <div className="text-xl sm:text-2xl font-black tabular-nums whitespace-nowrap">
                      {realStats.hasGradeBreakdown ? (
                        <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                          {formatCountLtr(countMap[gKey])}
                        </span>
                      ) : catalogLoading ? (
                        <span className="text-xs font-bold opacity-75">جارٍ التحميل...</span>
                      ) : (
                        '—'
                      )}
                    </div>
                    <div className="text-xs font-black leading-snug">{meta.label}</div>
                    <div className="text-[10px] opacity-80">اضغط لعرض الجميع</div>
                  </button>
                );
              })}
            </div>

            {/* Independent Overlapping Attributes Row (Munkar, Shadh, Ma'lul, Disputed) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="text-xs font-black opacity-75">
                أوصاف وعلل حديثية مستقلة (قد تتداخل مع الحكم الأساسي):
              </span>
              {(
                [
                  { id: 'malul' as const, count: realStats.realGrades.malul },
                  { id: 'munkar' as const, count: realStats.realGrades.munkar },
                  { id: 'shadh' as const, count: realStats.realGrades.shadh },
                  { id: 'disputed' as const, count: realStats.realGrades.disputed }
                ]
              ).map((item) => {
                const meta = HADITH_ATTRIBUTE_META[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openEncyclopediaBrowser({ grade: item.id })}
                    className="px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 cursor-pointer hover:brightness-95 transition-all"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)'
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.solidHex }}
                    />
                    <span>{meta.label}</span>
                    <strong className="tabular-nums text-[var(--he-accent)]" dir="ltr">
                      ({realStats.hasGradeBreakdown ? formatCountLtr(item.count) : catalogLoading ? '...' : '—'})
                    </strong>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6 DISTINCT MAIN SECTIONS CARD GRID (Zero Duplication, All Sub-Pages Accessible) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2.5">
                <IslamicOrnament className="w-5 h-5 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                <h2 className="text-lg sm:text-xl font-black">أقسام الموسوعة العلمية (٦ أقسام مستقلة)</h2>
              </div>
              {favorites.length > 0 && (
                <button
                  type="button"
                  onClick={() => openGradeSection('favorites')}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                    isDark
                      ? 'bg-[#171918] border-white/10 text-[var(--he-gold-soft)] hover:bg-white/10'
                      : 'bg-white border-[var(--he-border)] text-[#855A24] hover:bg-[var(--he-surface-alt)]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>المفضلة ({favorites.length})</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {encyclopediaSections.map((sec) => (
                <div
                  key={sec.id}
                  className={`group rounded-2xl border p-5 flex flex-col justify-between gap-3 transition-all ${
                    isDark
                      ? 'bg-[var(--he-surface)] border-white/10 hover:border-emerald-700/60 hover:bg-[#191E1C]'
                      : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)]/50 hover:shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    onClick={sec.onClick}
                    className="w-full text-right flex items-start gap-4 cursor-pointer"
                  >
                    <div
                      className="w-12 h-12 rounded-2xl text-[#F8F5EE] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: sec.accentBg }}
                    >
                      {sec.icon}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-black leading-snug">{sec.title}</h3>
                        <ChevronLeft className="w-4 h-4 opacity-40 group-hover:opacity-90 group-hover:-translate-x-1 transition-all shrink-0" />
                      </div>
                      <p className="text-xs opacity-75 leading-relaxed">{sec.subtitle}</p>
                    </div>
                  </button>

                  {sec.subActions && sec.subActions.length > 0 && (
                    <div
                      className="flex flex-wrap items-center gap-2 pt-2.5 border-t"
                      style={{ borderColor: 'var(--he-border)' }}
                    >
                      {sec.subActions.map((sub, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={sub.onClick}
                          className="px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors hover:brightness-95"
                          style={{
                            backgroundColor: 'var(--he-surface-alt)',
                            borderColor: 'var(--he-border)',
                            color: 'var(--he-accent)'
                          }}
                        >
                          {sub.label} ←
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Compact Footer Bar: Offline Storage Status + Discreet Admin Access */}
          <div
            className={`rounded-2xl border px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
              isDark
                ? 'bg-[var(--he-surface)] border-white/10 text-neutral-300'
                : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-700'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <HardDrive className="w-4 h-4 text-[var(--he-accent)] dark:text-[var(--he-accent)]" />
                <span>
                  الكتب المحفوظة للقراءة دون إنترنت: {offlineBooksMeta.length} (
                  {formatBytesArabic(totalOfflineBytes)})
                </span>
              </span>
              {recentCacheCount > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await clearRecentCachedHadiths();
                    await refreshOfflineMetrics();
                  }}
                  className="font-bold text-[#6E2438] dark:text-rose-300 hover:underline cursor-pointer"
                >
                  مسح الذاكرة المؤقتة ({recentCacheCount})
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setPage('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-extrabold text-[#1D3962] dark:text-[#9FC0EC] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
              <span>إدارة الموسوعة والتوثيق</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1B. FULL 42,144-HADITH ENCYCLOPEDIA BROWSER & MULTI-FACET SEARCH  */}
      {/* ================================================================= */}
      {page === 'encyclopedia-browse' && (
        <EncyclopediaHadithBrowser
          key={browseKey}
          initialGrade={browseInitialGrade}
          initialBookId={browseInitialBookId}
          initialQuery={browseInitialQuery}
          initialNarratorId={browseInitialNarratorId}
          initialDefect={browseInitialDefect}
          savedState={browserSavedState}
          onSaveState={setBrowserSavedState}
          coverageStatus={isnadCoverageStatus}
          fallbackGradeBreakdown={catalogData?.indexedSummary?.gradeBreakdown ?? null}
          statsLoading={catalogLoading && !catalogData && !isnadCoverageStatus}
          narrators={store.narrators}
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          onOpenStandaloneHadith={(bookId, idInBook) =>
            openStandaloneHadith(bookId, idInBook, 'encyclopedia-browse')
          }
          onSelectNarrator={(nid) => setSelectedNarratorId(nid)}
          onBack={() => {
            setPage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 1C. STANDALONE COMPLETE HADITH PAGE (FOR ANY OF 42,144 HADITHS)   */}
      {/* ================================================================= */}
      {page === 'standalone-hadith' && standaloneTarget && (
        <StandaloneHadithDetailPage
          bookId={standaloneTarget.bookId}
          idInBook={standaloneTarget.idInBook}
          narrators={effectiveNarrators}
          narratorStatsMap={narratorStatsMap}
          encyclopediaTheme={activeThemeSpec}
          customThemeConfig={activeCustomTreeConfig}
          theme={theme}
          fontScale={fontScale}
          onFontScaleChange={setFontScale}
          onSelectNarrator={(nid) => setSelectedNarratorId(nid)}
          onRegisterNarrators={registerDynamicNarrators}
          onUnmatchedNarratorClick={(name) => setUnmatchedNarratorName(name)}
          onOpenOtherHadith={(bId, num) => openStandaloneHadith(bId, num, previousStandalonePage)}
          onBack={() => {
            setStandaloneTarget(null);
            setPage(
              previousStandalonePage === 'standalone-hadith'
                ? 'encyclopedia-browse'
                : previousStandalonePage
            );
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 1D. COMPLETE 13-POINT NARRATOR BIOGRAPHY PAGE                     */}
      {/* ================================================================= */}
      {page === 'narrator-bio' && fullBioNarratorId && effectiveNarrators[fullBioNarratorId] && (
        <NarratorFullBiographyPage
          narrator={effectiveNarrators[fullBioNarratorId]}
          narrators={effectiveNarrators}
          books={store.books}
          curatedHadiths={publishedHadiths}
          narratorStatsMap={narratorStatsMap}
          coverageStatus={isnadCoverageStatus}
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          onSelectNarrator={(nid) => openNarratorFullBio(nid, previousBioPage)}
          onOpenCuratedHadith={(hid) => openHadithDetail(hid, { showIsnad: true, fromPage: 'narrator-bio' })}
          onOpenStandaloneHadith={(bId, num) => openStandaloneHadith(bId, num, 'narrator-bio')}
          onBack={() => {
            setFullBioNarratorId(null);
            setPage(previousBioPage === 'narrator-bio' ? 'narrators' : previousBioPage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 2. COLLECTIONS / BOOKS LIBRARY PAGE (Section 5)                   */}
      {/* ================================================================= */}
      {page === 'books' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-4 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
                  مكتبة المصنفات وكتب الحديث ({allBooksList.length} كتاباً)
                </h2>
                <p className="text-xs sm:text-sm opacity-75 mt-1">
                  تصفّح الكتب التسعة والمصادر الحديثية الإضافية، مع عرض الأعداد الفعلية للأحاديث والأبواب المتوفرة في قاعدة البيانات
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `الكل (${allBooksList.length})` },
                    {
                      id: 'nine-books',
                      label: `الكتب التسعة (${allBooksList.filter((b) => b.category === 'nine-books').length})`
                    },
                    {
                      id: 'additional-sources',
                      label: `مصادر إضافية (${allBooksList.filter((b) => b.category !== 'nine-books').length})`
                    }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBooksCategoryFilter(tab.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      booksCategoryFilter === tab.id
                        ? 'bg-[var(--he-primary)] text-white'
                        : isDark
                        ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                        : 'bg-[var(--he-surface-alt)] text-stone-700 border border-[#DFD8C4] hover:bg-[#EFEAD9]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredBooksList.map((book) => {
              const liveStats = liveCatalogMap[book.id];
              const offlineBook = offlineBooksMap[book.id];
              const curatedLinked = getHadithsByBook(store, book.id);
              const isFullOpenBook = book.availability === 'live-full-api';

              // REAL available counts only (ZERO estimates!)
              const realHadithCount = isFullOpenBook
                ? liveStats?.actualHadithCount ?? offlineBook?.hadithCount ?? curatedLinked.length
                : curatedLinked.length;
              const realChapterCount = isFullOpenBook
                ? liveStats?.actualChapterCount ?? offlineBook?.chapterCount ?? null
                : null;

              return (
                <article
                  key={book.id}
                  className={`rounded-3xl border overflow-hidden flex flex-col justify-between transition-colors ${
                    isDark
                      ? 'bg-[var(--he-surface)] border-white/10 hover:border-emerald-700/50'
                      : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)]/45 shadow-xs'
                  }`}
                >
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                          {book.category === 'nine-books' ? 'من الكتب التسعة' : 'مصدر حديثي إضافي'}
                          {offlineBook ? ' · محفوظ دون إنترنت' : ''}
                        </div>
                        <h3 className="text-lg sm:text-xl font-black leading-snug">
                          {book.bookTitle}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold opacity-80">
                          {book.collectorName} (ت {book.deathYear})
                        </p>
                      </div>
                      <div
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor:
                            book.category === 'nine-books' ? '#08584A' : '#1D3962'
                        }}
                      >
                        <BookMarked className="w-5 h-5 text-[var(--he-gold-soft)]" />
                      </div>
                    </div>

                    {/* Real Database Counts Row */}
                    <div
                      className={`grid grid-cols-2 gap-3 p-3.5 rounded-2xl border text-center ${
                        isDark ? 'bg-[#101312] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                      }`}
                    >
                      <div>
                        <div className="text-lg sm:text-xl font-black text-[var(--he-accent)] dark:text-[var(--he-accent)] tabular-nums">
                          {catalogLoading && realHadithCount === 0 ? (
                            <span className="text-xs font-bold opacity-65">...</span>
                          ) : (
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                              {formatCountLtr(realHadithCount)}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-bold opacity-75">
                          {isFullOpenBook ? 'حديث متوفر فعلياً' : 'أحاديث مخرّجة بالموسوعة'}
                        </div>
                      </div>
                      <div className={`border-r ${isDark ? 'border-white/10' : 'border-[#DFD8C4]'}`}>
                        <div className="text-lg sm:text-xl font-black text-[#1D3962] dark:text-[#9FC0EC] tabular-nums">
                          {realChapterCount !== null ? (
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                              {formatCountLtr(realChapterCount)}
                            </span>
                          ) : (
                            'فهرس وتخريج'
                          )}
                        </div>
                        <div className="text-[11px] font-bold opacity-75">
                          {realChapterCount !== null ? 'كتاباً وباباً مرتّباً' : 'مصدر مرجعي موثّق'}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed opacity-80 line-clamp-2">
                      {book.methodology}
                    </p>
                  </div>

                  {/* Two Explicit Action Buttons: تصفح الكتاب + البحث داخل الكتاب */}
                  <div
                    className={`px-5 sm:px-6 py-4 border-t flex flex-wrap gap-2.5 ${
                      isDark ? 'bg-[#111413] border-white/10' : 'bg-[var(--he-surface-alt)]/70 border-[var(--he-border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openBookReader(book.id, { focusSearch: false })}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--he-primary)] hover:bg-[var(--he-primary-dark)] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>تصفح الكتاب</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openBookReader(book.id, { focusSearch: true })}
                      className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/15 text-neutral-100 hover:bg-white/10'
                          : 'bg-white border-[#DFD8C4] text-[#1D3962] hover:bg-[#F3EFE4]'
                      }`}
                    >
                      <Search className="w-4 h-4" />
                      <span>البحث داخل الكتاب</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="text-xs opacity-70 text-center pt-1">
            بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)
          </p>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2B. LIVE BOOK READER (Chapters + Full-Width Single Hadith Reader) */}
      {/* ================================================================= */}
      {page === 'book-reader' && selectedBook && (
        <HadithLiveBookReader
          book={selectedBook}
          curatedHadiths={getHadithsByBook(store, selectedBook.id)}
          narrators={effectiveNarrators}
          narratorStatsMap={narratorStatsMap}
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          fontScale={fontScale}
          isOnline={isOnline}
          offlineMeta={offlineBooksMap[selectedBook.id]}
          actualHadithCount={liveCatalogMap[selectedBook.id]?.actualHadithCount}
          actualChapterCount={liveCatalogMap[selectedBook.id]?.actualChapterCount}
          initialFocusSearch={bookReaderFocusSearch}
          initialHadithIdInBook={bookReaderInitialHadithNum}
          onOfflineChanged={refreshOfflineMetrics}
          onBack={() => setPage('books')}
          onSelectCuratedHadith={(hid) =>
            openHadithDetail(hid, { showIsnad: true, fromPage: 'book-reader' })
          }
          onSelectNarrator={(nid) => setSelectedNarratorId(nid)}
          onSelectNarratorHadiths={(nid) => setNarratorHadithsModalId(nid)}
          onRegisterNarrators={registerDynamicNarrators}
        />
      )}

      {/* ================================================================= */}
      {/* 3. HADITH LIST BY GRADE / ALL / SAHIH / HASAN / DAIF / MAWDU      */}
      {/* ================================================================= */}
      {page === 'hadith-list' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-5 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
                {gradeSectionTitleMap[gradeListFilter]}
              </h2>
              <p className="text-xs sm:text-sm opacity-75">
                اختر أي حديث لفتحه في صفحة قراءة واسعة كاملة العرض تتضمن المتن والسند والحكم والتخريج وشجرة الإسناد
              </p>
            </div>

            {/* Grade & Takhrij Rank Filter Segmented Bar (with 6-Color Semantic Dots) */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `الكل (${realStats.curatedCounts.all})` },
                  {
                    id: 'sahih-all',
                    label: `صحيح (${realStats.curatedCounts.sahihAll})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.sahih.solidHex
                  },
                  {
                    id: 'muttafaq',
                    label: `متفق عليه (${realStats.curatedCounts.muttafaq})`,
                    dotHex: '#15803D'
                  },
                  {
                    id: 'bukhari-only',
                    label: `انفرد به البخاري (${realStats.curatedCounts.bukhariOnly})`,
                    dotHex: '#0F766E'
                  },
                  {
                    id: 'muslim-only',
                    label: `انفرد به مسلم (${realStats.curatedCounts.muslimOnly})`,
                    dotHex: '#0D9488'
                  },
                  {
                    id: 'hasan',
                    label: `حسن (${realStats.curatedCounts.hasan})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.hasan.solidHex
                  },
                  {
                    id: 'disputed',
                    label: `فيه خلاف (${realStats.curatedCounts.disputed})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.disputed.solidHex
                  },
                  {
                    id: 'daif',
                    label: `ضعيف (${realStats.curatedCounts.daif})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.daif.solidHex
                  },
                  {
                    id: 'malul',
                    label: `معلول / منكر (${realStats.curatedCounts.malul})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.malul.solidHex
                  },
                  {
                    id: 'mawdu',
                    label: `موضوع (${realStats.curatedCounts.mawdu})`,
                    dotHex: HADITH_GRADE_COLOR_SYSTEM.mawdu.solidHex
                  },
                  { id: 'favorites', label: `المفضلة (${favorites.length})` }
                ] as Array<{ id: GradeListFilter; label: string; dotHex?: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGradeListFilter(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                    gradeListFilter === tab.id
                      ? 'bg-[var(--he-primary)] text-white'
                      : isDark
                      ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                      : 'bg-[var(--he-surface-alt)] text-stone-700 border border-[#DFD8C4] hover:bg-[#EFEAD9]'
                  }`}
                >
                  {tab.dotHex && (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                      style={{ backgroundColor: tab.dotHex }}
                    />
                  )}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Companion, Narrator & Book Precision Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-bold opacity-75 block">تصفية حسب الصحابي:</label>
                <select
                  value={companionFilter}
                  onChange={(e) => setCompanionFilter(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                    isDark
                      ? 'bg-black/30 border-white/15 text-neutral-100'
                      : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-800'
                  }`}
                >
                  <option value="all">جميع الصحابة</option>
                  {sahabahList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold opacity-75 block">تصفية حسب الراوي في السند:</label>
                <select
                  value={narratorFilter}
                  onChange={(e) => setNarratorFilter(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                    isDark
                      ? 'bg-black/30 border-white/15 text-neutral-100'
                      : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-800'
                  }`}
                >
                  <option value="all">جميع الرواة</option>
                  {allNarratorsList
                    .filter((n) => n.id !== 'prophet-muhammad')
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.shortName} ({n.tabaqahLabel})
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold opacity-75 block">تصفية حسب المصنّف:</label>
                <select
                  value={bookListFilter}
                  onChange={(e) => setBookListFilter(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                    isDark
                      ? 'bg-black/30 border-white/15 text-neutral-100'
                      : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-800'
                  }`}
                >
                  <option value="all">جميع المصنفات</option>
                  {allBooksList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(companionFilter !== 'all' || narratorFilter !== 'all' || bookListFilter !== 'all' || topicFilter !== 'all') && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="opacity-75 font-bold">
                  النتائج المطابقة: {activeHadithList.length.toLocaleString('ar-EG')} حديث
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCompanionFilter('all');
                    setNarratorFilter('all');
                    setBookListFilter('all');
                    setTopicFilter('all');
                    setContinuityFilter(null);
                  }}
                  className="text-xs font-extrabold underline cursor-pointer text-[var(--he-accent)]"
                >
                  إلغاء جميع الفلاتر الإضافية
                </button>
              </div>
            )}

            {/* Topic Filter */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-bold opacity-70 ml-1">الموضوع:</span>
              <button
                type="button"
                onClick={() => setTopicFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  topicFilter === 'all'
                    ? 'bg-[#1D3962] text-white'
                    : isDark
                    ? 'bg-white/5 text-neutral-300'
                    : 'bg-[var(--he-surface-alt)] text-stone-700'
                }`}
              >
                الكل
              </button>
              {HADITH_TOPICS.map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setTopicFilter(tp.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    topicFilter === tp.id
                      ? 'bg-[#1D3962] text-white'
                      : isDark
                      ? 'bg-white/5 text-neutral-300'
                      : 'bg-[var(--he-surface-alt)] text-stone-700'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>

            {/* Quick Access to Full Sahihain / Open Books when browsing All or Sahih */}
            {(gradeListFilter === 'all' || gradeListFilter === 'sahih-all') && (
              <div
                className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-[#101413] border-[var(--he-border)]'
                    : 'bg-[#EEF6F3] border-[#C7DFD7]'
                }`}
              >
                <div className="text-xs sm:text-sm leading-relaxed">
                  <strong className="text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                    {gradeListFilter === 'sahih-all' ? (
                      <>
                        يتوفر أيضاً{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                          {formatCountLtr(realStats.totalSahih)}
                        </span>{' '}
                        حديثاً صحيحاً في الموسوعة:
                      </>
                    ) : (
                      <>
                        يتوفر أيضاً{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                          {formatCountLtr(realStats.totalHadiths)}
                        </span>{' '}
                        حديثاً كاملاً في الكتب المفتوحة:
                      </>
                    )}
                  </strong>{' '}
                  يمكنك فتح صحيح البخاري أو صحيح مسلم أو أي مصنّف من الكتب التسعة للتصفح الكامل.
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openBookReader('bukhari')}
                    className="px-3.5 py-2 rounded-xl bg-[var(--he-primary)] text-white text-xs font-bold hover:bg-[var(--he-primary-dark)] cursor-pointer"
                  >
                    صحيح البخاري
                  </button>
                  <button
                    type="button"
                    onClick={() => openBookReader('muslim')}
                    className="px-3.5 py-2 rounded-xl bg-[#1D3962] text-white text-xs font-bold hover:bg-[#152B4B] cursor-pointer"
                  >
                    صحيح مسلم
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage('books')}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/15 text-neutral-100'
                        : 'bg-white border-[#C7DFD7] text-[var(--he-accent)]'
                    }`}
                  >
                    كل المصنفات
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Spacious Full-Width Hadith Cards with 6-Color Grading Badge + Takhrij Rank */}
          {activeHadithList.length === 0 ? (
            <div
              className={`rounded-3xl border p-12 text-center text-sm ${
                isDark ? 'bg-[var(--he-surface)] border-white/10 text-neutral-400' : 'bg-white border-[var(--he-border)] text-stone-500'
              }`}
            >
              لا توجد أحاديث مطابقة لهذا التصنيف حالياً.
            </div>
          ) : (
            <div className="space-y-4">
              {activeHadithList.map((h) => {
                const badge = resolveHadithGradeBadge(h);
                const takhrijRank = resolveHadithTakhrijRank(h);
                const comp = store.narrators[h.companionId];
                const book = store.books[h.primaryBookId];
                return (
                  <article
                    key={h.id}
                    className={`rounded-3xl border overflow-hidden transition-colors ${
                      isDark
                        ? 'bg-[var(--he-surface)] border-white/10 hover:border-emerald-700/60'
                        : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)]/50 shadow-xs'
                    }`}
                    style={{
                      borderRightWidth: '5px',
                      borderRightColor: badge.spec.solidHex
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => openHadithDetail(h.id, { fromPage: 'hadith-list', showIsnad: true })}
                      className="w-full p-5 sm:p-6 text-right space-y-3.5 cursor-pointer block"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 font-bold">
                          {/* 6-Color Semantic Grade Badge (Color + Explicit Text Label) */}
                          <span
                            className="px-2.5 py-1 rounded-lg font-extrabold inline-flex items-center gap-1.5 border"
                            style={{
                              backgroundColor: isDark ? badge.spec.bgDark : badge.spec.bgLight,
                              borderColor: isDark ? badge.spec.borderDark : badge.spec.borderLight,
                              color: isDark ? badge.spec.textDark : badge.spec.textLight
                            }}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: badge.spec.solidHex }}
                            />
                            <span>{badge.explicitLabel}</span>
                          </span>
                          <span
                            className="px-2.5 py-1 rounded-lg font-extrabold text-white"
                            style={{ backgroundColor: badge.spec.solidHex }}
                          >
                            {takhrijRank.label}
                          </span>
                          <span className="opacity-75">
                            {book?.bookTitle || h.primaryBookId} · رقم {h.primaryHadithNumber}
                          </span>
                        </div>
                        <span className="font-extrabold text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                          {h.chains.length} {h.chains.length === 1 ? 'طريق' : 'طرق موثّقة'}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-black leading-snug">{h.title}</h3>

                      <p
                        className="font-quran leading-[2.1] font-bold"
                        style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
                      >
                        «{h.matn}»
                      </p>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
                        <span>
                          الصحابي: {comp?.shortName || '—'} · التصنيف: {h.gradeLabel}
                        </span>
                        <span className="font-extrabold text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                          فتح بطاقة الحديث الكاملة وشجرة الإسناد ←
                        </span>
                      </div>
                    </button>
                    <div
                      className="px-5 py-2.5 border-t flex items-center justify-end gap-2"
                      style={{ borderColor: 'var(--he-border)', backgroundColor: 'var(--he-surface-alt)' }}
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await copyHadithFormatted({
                            text: h.matn,
                            companionNameAr: comp?.fullName || comp?.shortName,
                            bookTitleAr: book?.bookTitle || h.primaryBookId,
                            hadithNumber: h.primaryHadithNumber,
                            gradeLabelAr: badge.explicitLabel
                          });
                          if (res.ok) {
                            setCopiedKey(`list-${h.id}`);
                            setTimeout(() => setCopiedKey(null), 2200);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: copiedKey === `list-${h.id}` ? '#059669' : 'var(--he-surface)',
                          borderColor: copiedKey === `list-${h.id}` ? '#059669' : 'var(--he-border)',
                          color: copiedKey === `list-${h.id}` ? '#FFFFFF' : undefined
                        }}
                      >
                        {copiedKey === `list-${h.id}` ? (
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
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. FULL-WIDTH STRUCTURED 12-ITEM HADITH READING CARD              */}
      {/* ================================================================= */}
      {page === 'hadith-detail' && selectedHadith && (
        <div className="w-full space-y-6">
          {(() => {
            const h = selectedHadith;
            const gradeBadge = resolveHadithGradeBadge(h);
            const takhrijRank = resolveHadithTakhrijRank(h);
            const companion = store.narrators[h.companionId];
            const primaryBook = store.books[h.primaryBookId];
            const isFav = favorites.includes(h.id);
            const hasPrev = detailCurrentIndex > 0;
            const hasNext = detailCurrentIndex >= 0 && detailCurrentIndex < detailNavList.length - 1;
            const prevHadith = hasPrev ? detailNavList[detailCurrentIndex - 1] : null;
            const nextHadith = hasNext ? detailNavList[detailCurrentIndex + 1] : null;

            return (
              <>
                {/* Top Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={handleBackNavigation}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center gap-2 cursor-pointer ${
                      isDark
                        ? 'bg-[var(--he-surface)] border-white/10 text-neutral-100 hover:bg-white/10'
                        : 'bg-white border-[#DFD8C4] text-[var(--he-accent)] hover:bg-[var(--he-surface-alt)]'
                    }`}
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>العودة إلى القائمة</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(h.id)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        isFav
                          ? 'bg-[#855A24] border-[#855A24] text-white'
                          : isDark
                          ? 'bg-[var(--he-surface)] border-white/10 text-neutral-200'
                          : 'bg-white border-[#DFD8C4] text-stone-700'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                      <span>{isFav ? 'محفوظ في المفضلة' : 'حفظ في المفضلة'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await copyHadithFormatted({
                          text: h.matn,
                          companionNameAr: companion?.fullName || companion?.shortName,
                          bookTitleAr: primaryBook?.bookTitle || h.primaryBookId,
                          hadithNumber: h.primaryHadithNumber,
                          gradeLabelAr: `${gradeBadge.explicitLabel} (${takhrijRank.label})`
                        });
                        if (res.ok) {
                          setCopiedKey(h.id);
                          setTimeout(() => setCopiedKey(null), 2200);
                        }
                      }}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        copiedKey === h.id
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isDark
                          ? 'bg-[var(--he-surface)] border-white/10 text-neutral-200'
                          : 'bg-white border-[#DFD8C4] text-stone-700'
                      }`}
                    >
                      {copiedKey === h.id ? (
                        <>
                          <Check className="w-4 h-4" />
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

                {/* FULL-WIDTH STRUCTURED 12-ITEM HADITH CARD */}
                <article
                  className={`w-full rounded-3xl border overflow-hidden ${
                    isDark
                      ? 'bg-[var(--he-surface)] border-[var(--he-border)] text-neutral-100'
                      : 'bg-[var(--he-surface)] border-[var(--he-border)] text-[#1C1B18] shadow-xs'
                  }`}
                >
                  {/* Semantic 6-Color Header Band (Items 3 & 4 Summary + Grade Pill) */}
                  <header
                    className="px-5 sm:px-8 py-6 text-white space-y-4"
                    style={{ backgroundColor: gradeBadge.spec.solidHex }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-xl bg-black/25 border border-white/20 text-xs font-black">
                            {gradeBadge.explicitLabel}
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-white/15 border border-white/20 text-xs font-extrabold">
                            {takhrijRank.label}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black leading-snug pt-1">
                          {h.title}
                        </h2>
                      </div>

                      <div className="px-4 py-2.5 rounded-2xl bg-black/25 border border-white/15 text-center shrink-0">
                        <div className="text-[11px] font-bold opacity-90">رقم الحديث</div>
                        <div className="text-lg sm:text-xl font-black tabular-nums mt-0.5">
                          {h.primaryHadithNumber}
                        </div>
                        {h.primaryVolumeAndPage && (
                          <div className="text-[11px] opacity-85 mt-0.5">
                            {h.primaryVolumeAndPage}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <button
                        type="button"
                        onClick={() => primaryBook && openBookReader(primaryBook.id)}
                        className="inline-flex items-center gap-2 font-black hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>{primaryBook?.bookTitle || h.primaryBookId}</span>
                      </button>
                      <span className="font-bold opacity-90">{h.primaryKitabAndBab}</span>
                    </div>
                  </header>

                  <div className="p-5 sm:p-8 space-y-8">
                    {/* ١. نص الحديث (المتن الشريف) */}
                    <section className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-black text-[var(--he-accent)]">
                        <IslamicOrnament className="w-4 h-4 text-[#855A24] dark:text-[var(--he-gold-soft)]" />
                        <span>١. نص الحديث (المتن الشريف)</span>
                      </div>
                      <div
                        className={`w-full rounded-2xl p-6 sm:p-8 border font-quran leading-[2.3] font-bold ${
                          isDark
                            ? 'bg-[#101413] border-emerald-700/30 text-[#F8F5EE]'
                            : 'bg-[#FBF8F1] border-[var(--he-border)] text-[#1A1A18]'
                        }`}
                        style={{ fontSize: `${Math.round(23 * fontScale)}px` }}
                      >
                        «{h.matn}»
                      </div>
                    </section>

                    {/* ٢. اسم الصحابي الراوي | ٣. اسم الكتاب والمصنّف | ٤. رقم الحديث والباب */}
                    <section
                      className={`pt-6 border-t grid grid-cols-1 md:grid-cols-3 gap-4 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      {/* ٢. اسم الصحابي */}
                      <div
                        className={`rounded-2xl border p-4 space-y-2 ${
                          isDark ? 'bg-[#111413] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                          <UserCheck className="w-4 h-4" />
                          <span>٢. الصحابي راوي الحديث</span>
                        </div>
                        {companion ? (
                          <button
                            type="button"
                            onClick={() => setSelectedNarratorId(companion.id)}
                            className="w-full text-right group cursor-pointer space-y-0.5"
                          >
                            <div className="text-sm sm:text-base font-black group-hover:underline">
                              {companion.fullName}
                            </div>
                            <div className="text-[11px] opacity-75">
                              {companion.tabaqahLabel} · ت {companion.deathYear} — اضغط لعرض الترجمة
                            </div>
                          </button>
                        ) : (
                          <p className="text-xs font-bold opacity-75">لم تتوفر بيانات موثقة</p>
                        )}
                      </div>

                      {/* ٣. اسم الكتاب والمصنّف */}
                      <div
                        className={`rounded-2xl border p-4 space-y-2 ${
                          isDark ? 'bg-[#111413] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-[var(--he-accent)]">
                          <Library className="w-4 h-4" />
                          <span>٣. الكتاب والمصنّف ومرتبة التخريج</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => primaryBook && openBookReader(primaryBook.id)}
                          className="w-full text-right group cursor-pointer space-y-0.5"
                        >
                          <div className="text-sm sm:text-base font-black group-hover:underline">
                            {primaryBook?.bookTitle || h.primaryBookId}
                          </div>
                          <div className="text-[11px] opacity-75">
                            {primaryBook?.collectorName || '—'} · {takhrijRank.label}
                          </div>
                        </button>
                      </div>

                      {/* ٤. رقم الحديث والباب */}
                      <div
                        className={`rounded-2xl border p-4 space-y-2 ${
                          isDark ? 'bg-[#111413] border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                          <BookOpen className="w-4 h-4" />
                          <span>٤. رقم الحديث والكتاب والباب</span>
                        </div>
                        <div className="text-sm sm:text-base font-black tabular-nums">
                          حديث رقم {h.primaryHadithNumber}
                        </div>
                        <div className="text-[11px] opacity-75 leading-relaxed">
                          {h.primaryKitabAndBab}
                          {h.primaryVolumeAndPage ? ` · ${h.primaryVolumeAndPage}` : ''}
                        </div>
                      </div>
                    </section>

                    {/* ٥. درجة الحديث (باللون المعتمد + العبارة الصريحة) و ٦. حكم العلماء عليه */}
                    <section
                      className={`pt-6 border-t space-y-4 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[var(--he-accent)]">
                        ٥ و ٦. درجة الحديث وحكم العلماء عليه
                      </div>

                      {/* 5. Semantic 6-Color Grading Card */}
                      <div
                        className="rounded-2xl border p-5 space-y-2.5"
                        style={{
                          backgroundColor: isDark ? gradeBadge.spec.bgDark : gradeBadge.spec.bgLight,
                          borderColor: isDark ? gradeBadge.spec.borderDark : gradeBadge.spec.borderLight,
                          borderRightWidth: '5px',
                          borderRightColor: gradeBadge.spec.solidHex
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            className="flex items-center gap-2 text-base sm:text-lg font-black"
                            style={{
                              color: isDark ? gradeBadge.spec.textDark : gradeBadge.spec.textLight
                            }}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: gradeBadge.spec.solidHex }}
                            />
                            <span>{gradeBadge.explicitLabel}</span>
                          </div>
                          <span
                            className="px-3 py-1 rounded-xl text-xs font-extrabold text-white"
                            style={{ backgroundColor: gradeBadge.spec.solidHex }}
                          >
                            {gradeBadge.spec.label}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed">{h.gradeSummary}</p>
                      </div>

                      {/* 6. Scholarly Rulings */}
                      {h.scholarlyRulings.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="text-xs font-extrabold opacity-80">
                            أقوال العلماء الموثّقة ({h.scholarlyRulings.length}):
                          </div>
                          {h.scholarlyRulings.map((sr, idx) => (
                            <div
                              key={idx}
                              className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1 ${
                                isDark
                                  ? 'bg-[#111413] border-white/10'
                                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                                  {sr.scholar}
                                </span>
                                <span className="text-xs opacity-70">{sr.source}</span>
                              </div>
                              <p className="leading-relaxed">{sr.ruling}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* ٧. سبب الحكم إن كان معلولاً أو ضعيفاً أو فيه خلاف */}
                    <section
                      className={`pt-6 border-t space-y-3 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[#881337] dark:text-rose-300">
                        ٧. سبب الحكم وبيان العلل والدقائق الإسنادية
                      </div>

                      {h.weaknessOrIlalReason && (
                        <div
                          className="p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed"
                          style={{
                            backgroundColor: isDark ? gradeBadge.spec.bgDark : gradeBadge.spec.bgLight,
                            borderColor: isDark ? gradeBadge.spec.borderDark : gradeBadge.spec.borderLight
                          }}
                        >
                          <strong className="block mb-1">السبب العلمي للحكم:</strong>
                          <span>{h.weaknessOrIlalReason}</span>
                        </div>
                      )}

                      {h.ilalNotes.length > 0 ? (
                        <div className="space-y-2.5">
                          {h.ilalNotes.map((il, idx) => (
                            <div
                              key={idx}
                              className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1 ${
                                isDark
                                  ? 'bg-rose-950/20 border-rose-800/35'
                                  : 'bg-rose-50/60 border-rose-200'
                              }`}
                            >
                              <div className="font-black">
                                {il.critic}{' '}
                                <span className="opacity-70 font-normal">({il.source})</span>
                              </div>
                              <p className="leading-relaxed">{il.issue}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        !h.weaknessOrIlalReason && (
                          <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                            إسناده متصل بنقل العدل الضابط، ولم يثبت فيه عند أهل الصنعة شذوذ ولا علة قادحة.
                          </p>
                        )
                      )}
                    </section>

                    {/* ٨. تخريج الحديث ومصادره الأخرى */}
                    <section
                      className={`pt-6 border-t space-y-3 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[#1D3962] dark:text-[#9FC0EC]">
                        ٨. تخريج الحديث ومصادره الأخرى ({h.takhrij.length})
                      </div>
                      <div className="space-y-2.5">
                        {h.takhrij.map((tk, idx) => (
                          <div
                            key={idx}
                            className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm ${
                              isDark
                                ? 'bg-[#111413] border-white/10'
                                : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="font-black">{tk.bookTitle}</div>
                              <div className="opacity-80">
                                {tk.kitabAndBab} · رقم {tk.hadithNumber} · {tk.volumeAndPage}
                              </div>
                              {tk.notes && <div className="text-xs opacity-75">{tk.notes}</div>}
                            </div>
                            {store.books[tk.bookId] && (
                              <button
                                type="button"
                                onClick={() => openBookReader(tk.bookId)}
                                className="px-3 py-1.5 rounded-xl bg-[#1D3962] text-white text-xs font-bold hover:opacity-90 cursor-pointer shrink-0"
                              >
                                فتح المصنّف
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* ٩. شجرة الإسناد التفاعلية متعددة الألوان */}
                    <section
                      ref={isnadSectionRef}
                      className={`pt-6 border-t space-y-5 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs font-black text-[var(--he-accent)]">
                          ٩. شجرة الإسناد التفاعلية (ملوّنة حسب الطبقات من النبي ﷺ نزولاً إلى المصنّف)
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowIsnadInDetail((v) => !v)}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--he-primary)] hover:bg-[var(--he-primary-dark)] text-white text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <GitBranch className="w-4 h-4 text-[var(--he-gold-soft)]" />
                          <span>
                            {showIsnadInDetail ? 'طيّ شجرة الإسناد' : 'عرض شجرة الإسناد'}
                          </span>
                        </button>
                      </div>

                      {/* Per-Narration Tadlis Study for Curated Hadith Chains (Strictly Separate from General Narrator Status) */}
                      {(() => {
                        const curatedRoutes = (h.chains || []).map((ch, rIdx) => {
                          const nodes = ch.narratorIds.map((nid, idx) => {
                            const nr = store.narrators[nid];
                            return {
                              name: nr?.shortName || nid,
                              roleKind: (
                                idx === 0
                                  ? 'prophet'
                                  : nr?.tabaqah === 'sahabi'
                                  ? 'sahabi'
                                  : 'narrator'
                              ) as 'prophet' | 'sahabi' | 'narrator' | 'collector',
                              subtitle: nr?.tabaqahLabel || '',
                              matchedNarratorId: nid
                            };
                          });
                          return {
                            routeIndex: rIdx,
                            routeHash: ch.id || `curated-${rIdx}`,
                            label: ch.label || `الطريق ${rIdx + 1}`,
                            rawSegment: ch.connectedText || '',
                            nodes
                          };
                        });
                        const rawChainsText = (h.chains || [])
                          .map((ch) => ch.connectedText || '')
                          .join(' | ');
                        const curatedTadlis = analyzePerNarrationTadlis({
                          bookId: h.primaryBookId,
                          routes: curatedRoutes,
                          narrators: store.narrators,
                          rawIsnadFallback: rawChainsText
                        });
                        if (curatedTadlis.length === 0) return null;
                        return (
                          <div
                            className="rounded-2xl border p-4 sm:p-5 space-y-3"
                            style={{
                              backgroundColor: 'var(--he-surface-alt)',
                              borderColor: 'var(--he-border)'
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-[var(--he-accent)]">
                              <span>
                                دراسة التدليس وصيغة الأداء في أسانيد هذا الحديث (خاصة بهذه الرواية)
                              </span>
                              <span className="text-[11px] font-bold opacity-75">
                                لا تتغير درجة الحديث آلياً بمجرد ورود راوٍ موصوف بالتدليس
                              </span>
                            </div>
                            <div className="space-y-3">
                              {curatedTadlis.map((tf, tfIdx) => {
                                const isExplicit = tf.auditionKind === 'explicit-sima';
                                return (
                                  <div
                                    key={`${tf.narratorId}-${tf.routeIndex}-${tfIdx}`}
                                    className="rounded-xl border p-3.5 space-y-2 text-xs"
                                    style={{
                                      backgroundColor: 'var(--he-surface)',
                                      borderColor: isExplicit
                                        ? isDark
                                          ? '#059669'
                                          : '#86EFAC'
                                        : isDark
                                        ? '#9333EA'
                                        : '#D8B4FE'
                                    }}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedNarratorId(tf.narratorId)}
                                        className="font-black underline cursor-pointer text-[var(--he-accent)]"
                                      >
                                        {tf.narratorName}
                                      </button>
                                      <span
                                        className={`px-2.5 py-1 rounded-lg font-black text-[11px] ${
                                          isExplicit
                                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                                        }`}
                                      >
                                        {isExplicit
                                          ? `ثبت التصريح بالسماع: «${tf.transmissionPhrase}»`
                                          : `صيغة الأداء: «${tf.transmissionPhrase}» — تنبيه لدراسة الاتصال`}
                                      </span>
                                    </div>
                                    <p className="font-bold leading-relaxed">{tf.verdictSummaryAr}</p>
                                    <div className="opacity-80">
                                      <strong>المرتبة:</strong> {tf.tadlisRankLabel} ({tf.tadlisSource})
                                    </div>
                                    {tf.scholarOpinions.length > 0 && (
                                      <div className="pt-1 border-t border-current/10 space-y-1">
                                        {tf.scholarOpinions.slice(0, 3).map((op, opIdx) => (
                                          <div key={opIdx} className="leading-relaxed">
                                            <strong>{op.scholar}:</strong> «{op.statement}»{' '}
                                            <span className="opacity-70">({op.source})</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {showIsnadInDetail && (
                        <IsnadTreeDiagram
                          hadith={h}
                          narrators={store.narrators}
                          books={store.books}
                          narratorStatsMap={narratorStatsMap}
                          encyclopediaTheme={activeThemeSpec}
                          customThemeConfig={activeCustomTreeConfig}
                          theme={theme}
                          onSelectNarrator={(nid) => setSelectedNarratorId(nid)}
                          onSelectNarratorHadiths={(nid) => setNarratorHadithsModalId(nid)}
                          onSelectBook={(bid) => openBookReader(bid)}
                        />
                      )}
                    </section>

                    {/* ١٠. شرح الكلمات الغريبة */}
                    <section
                      className={`pt-6 border-t space-y-3 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[#855A24] dark:text-[var(--he-gold-soft)]">
                        ١٠. شرح الكلمات الغريبة والمفردات النبوية
                      </div>
                      {h.gharibWords && h.gharibWords.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {h.gharibWords.map((gw, idx) => (
                            <div
                              key={idx}
                              className={`p-4 rounded-2xl border space-y-1 text-xs sm:text-sm ${
                                isDark
                                  ? 'bg-[#111413] border-white/10'
                                  : 'bg-[#FBF8F1] border-[var(--he-border)]'
                              }`}
                            >
                              <div className="font-black text-[var(--he-accent)]">«{gw.word}»</div>
                              <p className="leading-relaxed opacity-90">{gw.meaning}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm opacity-75">
                          ألفاظ الحديث واضحة بيّنة، ويمكن مراجعة دلالاتها التفصيلية في قسم الشرح والفوائد أدناه.
                        </p>
                      )}
                    </section>

                    {/* ١١. الشرح والفوائد والأحكام المستنبطة */}
                    <section
                      className={`pt-6 border-t space-y-3 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[var(--he-accent)]">
                        ١١. الشرح والفوائد والأحكام المستنبطة
                      </div>
                      <div
                        className={`p-5 rounded-2xl border space-y-3 text-sm ${
                          isDark ? 'bg-[#111413] border-white/10' : 'bg-[#FBF8F1] border-[var(--he-border)]'
                        }`}
                      >
                        <p className="leading-[1.95]">{h.explanation}</p>
                        {h.benefits.length > 0 && (
                          <div className="pt-2 space-y-2">
                            <div className="text-xs font-black opacity-85">أبرز الفوائد والأحكام:</div>
                            <ul className="list-disc pr-5 space-y-1.5 text-xs sm:text-sm opacity-90 leading-relaxed">
                              {h.benefits.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </section>

                    {/* ١٢. طرق الحديث الأخرى والروايات واختلاف الألفاظ والمتابعات والشواهد */}
                    <section
                      className={`pt-6 border-t space-y-5 ${
                        isDark ? 'border-white/10' : 'border-[#EAE4D3]'
                      }`}
                    >
                      <div className="text-xs font-black text-[#593259] dark:text-[#D9B4D9]">
                        ١٢. طرق الحديث الأخرى والروايات واختلاف الألفاظ والمتابعات والشواهد
                      </div>

                      {/* Full Chains List */}
                      {h.chains.length > 0 ? (
                        <div className="space-y-3.5">
                          <div className="text-xs font-extrabold opacity-80">
                            الطرق والأسانيد الموثّقة ({h.chains.length}):
                          </div>
                          {h.chains.map((chain, idx) => {
                            const cBook = store.books[chain.bookId];
                            return (
                              <div
                                key={chain.id}
                                className={`w-full rounded-2xl border p-5 space-y-3 ${
                                  isDark
                                    ? 'bg-[#12161B] border-white/10'
                                    : 'bg-[#F4F7FA] border-[#DCE4EE]'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                                  <span className="text-[var(--he-accent)]">
                                    الطريق {idx + 1}: {cBook?.bookTitle || chain.bookId} (حديث {chain.hadithNumber})
                                  </span>
                                  <span className="opacity-75">{chain.kitabAndBab}</span>
                                </div>

                                <p
                                  className="leading-[2.1] font-semibold"
                                  style={{ fontSize: `${Math.round(15 * fontScale)}px` }}
                                >
                                  {chain.connectedText}
                                </p>

                                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                                  {chain.narratorIds.map((nid, nIdx) => {
                                    const nr = store.narrators[nid];
                                    return (
                                      <React.Fragment key={`${chain.id}-${nid}-${nIdx}`}>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedNarratorId(nid)}
                                          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                                            isDark
                                              ? 'bg-white/5 border-white/15 text-neutral-100 hover:bg-emerald-950/60'
                                              : 'bg-white border-[#D6CEB8] text-[#1C1B18] hover:border-[var(--he-primary)]'
                                          }`}
                                        >
                                          {nr?.shortName || nid}
                                        </button>
                                        {nIdx < chain.narratorIds.length - 1 && (
                                          <span className="text-[#855A24] dark:text-[var(--he-gold-soft)] font-bold">
                                            ←
                                          </span>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                </div>

                                <div className="text-xs opacity-80 pt-1">
                                  <strong>الحكم على هذا الإسناد: </strong>
                                  {chain.isnadRuling} ({chain.isnadRulingSource})
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div
                          className={`p-4 rounded-2xl border text-xs sm:text-sm font-bold ${
                            isDark
                              ? 'bg-[#12161B] border-white/10 text-neutral-300'
                              : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-700'
                          }`}
                        >
                          بيانات الإسناد التفصيلية غير متوفرة حالياً
                        </div>
                      )}

                      {/* Wording Differences */}
                      {h.wordingDifferences.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="text-xs font-extrabold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                            اختلاف ألفاظ الروايات:
                          </div>
                          {h.wordingDifferences.map((wd, idx) => (
                            <div
                              key={idx}
                              className={`p-4 rounded-2xl border space-y-1.5 text-xs sm:text-sm ${
                                isDark
                                  ? 'bg-[#111413] border-white/10'
                                  : 'bg-[#FBF8F1] border-[var(--he-border)]'
                              }`}
                            >
                              <div className="font-black text-[var(--he-accent)]">{wd.source}</div>
                              <div className="font-quran text-base sm:text-lg font-bold">
                                «{wd.wording}»
                              </div>
                              <p className="opacity-80 leading-relaxed">{wd.note}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Mutabaat & Shawahid */}
                      {h.mutabaatAndShawahid.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="text-xs font-extrabold text-[#593259] dark:text-[#D9B4D9]">
                            المتابعات والشواهد ({h.mutabaatAndShawahid.length}):
                          </div>
                          {h.mutabaatAndShawahid.map((ms) => (
                            <div
                              key={ms.id}
                              className={`p-4 rounded-2xl border space-y-1.5 text-xs sm:text-sm ${
                                isDark
                                  ? 'bg-[#111413] border-white/10'
                                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                              }`}
                            >
                              <div className="font-black">
                                {ms.kind === 'shahid'
                                  ? 'شاهد'
                                  : ms.kind === 'mutabaah-tammah'
                                  ? 'متابعة تامة'
                                  : 'متابعة قاصرة'}{' '}
                                — {ms.meetingPointLabel}
                              </div>
                              <div className="text-xs font-bold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                                {ms.companionName} · {ms.source} ({ms.hadithNumber})
                              </div>
                              <p className="leading-relaxed opacity-85">{ms.summary}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                </article>

                {/* Manual Bottom Navigation Bar: الحديث السابق | الحديث التالي (NEVER auto-advances) */}
                <nav
                  aria-label="التنقل بين الأحاديث"
                  className={`w-full rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                    isDark
                      ? 'bg-[var(--he-surface)] border-white/10 text-neutral-100'
                      : 'bg-white border-[var(--he-border)] text-stone-900 shadow-xs'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!prevHadith}
                    onClick={() =>
                      prevHadith &&
                      openHadithDetail(prevHadith.id, {
                        showIsnad: true,
                        fromPage: previousListPage
                      })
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
                      الحديث {(detailCurrentIndex + 1).toLocaleString('ar-EG')} من{' '}
                      {detailNavList.length.toLocaleString('ar-EG')}
                    </div>
                    <div className="text-[11px] font-semibold opacity-70 mt-0.5">
                      {primaryBook?.bookTitle || ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!nextHadith}
                    onClick={() =>
                      nextHadith &&
                      openHadithDetail(nextHadith.id, {
                        showIsnad: true,
                        fromPage: previousListPage
                      })
                    }
                    className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-black bg-[var(--he-primary)] text-white hover:bg-[var(--he-primary-dark)] flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>الحديث التالي</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </nav>
              </>
            );
          })()}
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. FULL-WIDTH SEARCH RESULTS PAGE (Section 6)                     */}
      {/* ================================================================= */}
      {page === 'search-results' && (
        <div className="w-full space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-4 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
              البحث في موسوعة الحديث النبوي الشريف
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeGlobalSearch(searchQuery, searchBookFilter);
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-55" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="اكتب نص الحديث أو جزءاً منه أو اسم الصحابي أو الراوي..."
                  className={`w-full min-h-[46px] pr-10 pl-3 py-2.5 rounded-xl border text-sm font-semibold outline-none ${
                    isDark
                      ? 'bg-[#101312] border-white/15 text-white focus:border-emerald-500'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900 focus:border-[var(--he-primary)] focus:bg-white'
                  }`}
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={searchBookFilter}
                  onChange={(e) => {
                    const nextBook = e.target.value;
                    setSearchBookFilter(nextBook);
                    if (searchQuery.trim().length >= 2) {
                      executeGlobalSearch(searchQuery, nextBook);
                    }
                  }}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold outline-none ${
                    isDark
                      ? 'bg-[#101312] border-white/15 text-white'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900'
                  }`}
                >
                  <option value="all">جميع المصنفات الحديثية</option>
                  {allBooksList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={liveSearchLoading}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--he-primary)] hover:bg-[var(--he-primary-dark)] text-white text-sm font-black cursor-pointer"
                >
                  بحث
                </button>
              </div>
            </form>

            <div
              className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                isDark
                  ? 'bg-[#101413] border-white/10 text-neutral-300'
                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] text-stone-700'
              }`}
            >
              <strong>ضابط علمي:</strong> لا يُصدر النظام أحكاماً غير موثّقة على الأحاديث، كما أن عدم ظهور نص في نتائج البحث لا يُعد دليلاً على وضعه أو كذبه، بل يعني أنه لم يُعثر عليه في المصادر المفهرسة حالياً.
            </div>
          </div>

          {liveSearchError && (
            <div
              className={`rounded-2xl border p-4 text-sm ${
                isDark
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                  : 'bg-[#FBF6EA] border-[#E4D3AE] text-[#5C3D12]'
              }`}
            >
              {liveSearchError}
            </div>
          )}

          {/* Curated Matches (Full Text + Ruling + Takhrij) */}
          {curatedSearchMatches.length > 0 && (
            <section className="space-y-4">
              <h3 className="text-base font-black text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                نتائج الأحاديث المشجّرة والمخرّجة ({curatedSearchMatches.length})
              </h3>
              {curatedSearchMatches.map((h) => {
                const bk = store.books[h.primaryBookId];
                const gradeBanner = HADITH_GRADE_BANNERS[h.grade];
                return (
                  <article
                    key={h.id}
                    className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${
                      isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-bold">
                        <span
                          className="px-2.5 py-1 rounded-lg font-extrabold"
                          style={{ backgroundColor: gradeBanner.barBg, color: gradeBanner.textOnBar }}
                        >
                          {h.gradeLabel}
                        </span>
                        <span>
                          {bk?.bookTitle || h.primaryBookId} · رقم {h.primaryHadithNumber}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openHadithDetail(h.id, { fromPage: 'search-results' })}
                        className="px-3.5 py-1.5 rounded-xl bg-[var(--he-primary)] text-white font-bold text-xs hover:bg-[var(--he-primary-dark)] cursor-pointer"
                      >
                        فتح صفحة الحديث
                      </button>
                    </div>
                    <p
                      className="font-quran leading-[2.1] font-bold"
                      style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
                    >
                      «{h.matn}»
                    </p>
                    <div className="text-xs opacity-80 leading-relaxed">
                      <strong>التخريج: </strong>
                      {h.takhrij.map((t) => `${t.bookTitle} (${t.hadithNumber})`).join(' · ')}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Live Open-Licensed Books Matches */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#1D3962] dark:text-[#9FC0EC]">
                نتائج البحث المباشر في دواوين السنة المفتوحة
                {liveSearchQueried ? ` لعبارة «${liveSearchQueried}»` : ''}
                {liveSearchResults.length > 0 ? ` (${liveSearchResults.length})` : ''}
              </h3>
            </div>

            {liveSearchLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2.5 opacity-80">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--he-accent)]" />
                <span className="text-sm font-bold">جارٍ البحث في دواوين الحديث الموثّقة...</span>
              </div>
            ) : liveSearchResults.length === 0 && curatedSearchMatches.length === 0 && liveSearchQueried ? (
              <div
                className={`rounded-3xl border p-10 text-center space-y-3 ${
                  isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
                }`}
              >
                <p className="text-sm sm:text-base font-bold">
                  لم يُعثر على مطابقة نصية مباشرة لعبارة «{liveSearchQueried}» في المصادر المفهرسة حالياً.
                </p>
                <p className="text-xs opacity-75">
                  تذكير علمي: عدم العثور على اللفظ في هذا الفهرس لا يعني أن الحديث موضوع؛ يمكنك تجربة البحث بكلمات أقصر أو استخدام «البحث الحديثي الذكي».
                </p>
                <button
                  type="button"
                  onClick={() => setPage('ai-search')}
                  className="px-5 py-2.5 rounded-xl bg-[var(--he-primary)] text-white text-xs sm:text-sm font-black cursor-pointer"
                >
                  فحص العبارة بالبحث الحديثي الذكي
                </button>
              </div>
            ) : (
              liveSearchResults.map((item, idx) => {
                const isSahihain = item.bookId === 'bukhari' || item.bookId === 'muslim';
                return (
                  <article
                    key={`${item.bookId}-${item.idInBook}-${idx}`}
                    className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${
                      isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-extrabold">
                        <span className="text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                          {item.bookTitleAr}
                        </span>
                        <span className="opacity-40">·</span>
                        <span className="tabular-nums">حديث رقم {item.idInBook}</span>
                        <span className="opacity-40">·</span>
                        <span className="opacity-80">{item.chapterTitleAr}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openBookReader(item.bookId, {
                            focusSearch: false,
                            initialHadithNumber: item.idInBook
                          })
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-[var(--he-primary)] text-white font-bold text-xs hover:bg-[var(--he-primary-dark)] cursor-pointer"
                      >
                        قراءة صفحة الحديث كاملة
                      </button>
                    </div>

                    {item.isnadText && (
                      <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                        {item.isnadText}
                      </p>
                    )}

                    <p
                      className="font-quran leading-[2.1] font-bold"
                      style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
                    >
                      {item.matnText || item.fullText}
                    </p>

                    <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
                      <span>
                        <strong>حكم العلماء: </strong>
                        {isSahihain
                          ? 'صحيح (من أصول الصحيحين)'
                          : 'يُراجع التحقيق والتخريج الموثّق (لا يصدر النظام حكماً غير موثّق)'}
                      </span>
                      <span>
                        التخريج: {item.bookTitleAr} ({item.idInBook})
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* 6. ISNAD TREE HUB (Section 2 & 4)                                 */}
      {/* ================================================================= */}
      {page === 'isnad-hub' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-2 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
              شجرة الإسناد وتفرّعات الطرق
            </h2>
            <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
              تُعرض كل شجرة إسناد عمودياً من الأعلى إلى الأسفل: من النبي محمد ﷺ ← الصحابي ← التابعي ← أتباع التابعين ← بقية الرواة ← المصنّف صاحب الكتاب، مع إمكانية التكبير والتحريك وإظهار أو إخفاء تفاصيل الرواة وتحميل المخطط PNG أو PDF.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publishedHadiths.map((h) => {
              const comp = store.narrators[h.companionId];
              const bk = store.books[h.primaryBookId];
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => openHadithDetail(h.id, { showIsnad: true, fromPage: 'isnad-hub' })}
                  className={`rounded-3xl border p-5 text-right space-y-3 cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-[var(--he-surface)] border-white/10 hover:border-emerald-700/60'
                      : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)] shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-[var(--he-accent)] dark:text-[var(--he-accent)] inline-flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4" />
                      <span>
                        {h.chains.length} {h.chains.length === 1 ? 'طريق مسجّل' : 'طرق متفرّعة'}
                      </span>
                    </span>
                    <span className="opacity-70">{bk?.shortCollectorName}</span>
                  </div>
                  <h3 className="text-base font-black leading-snug">{h.title}</h3>
                  <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">
                    {h.isnadConvergenceNote}
                  </p>
                  <div className="text-xs font-bold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                    الصحابي: {comp?.shortName || '—'} · عرض شجرة الإسناد ←
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 7. TAKHRIJ & CHAINS COLLECTION HUB (Section 2)                    */}
      {/* ================================================================= */}
      {page === 'takhrij-hub' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-4 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
                التخريج وجمع الطرق والمتابعات والشواهد
              </h2>
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                دراسة مخارج الحديث وتعدّد طرقه ومواضع الاتصال والانقطاع (المعلّق، المنقطع، المعضَل، المرسَل) في دواوين السنة.
              </p>
            </div>

            {/* Isnad Continuity Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {ISNAD_CONTINUITY_CARDS.map((card) => {
                const selected = continuityFilter === card.id;
                const count = publishedHadiths.filter((h) =>
                  h.chains.some((c) => c.continuityType === card.id)
                ).length;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setContinuityFilter(selected ? null : card.id)}
                    className={`rounded-2xl p-4 text-center border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--he-primary)] text-white border-[#063B32]'
                        : isDark
                        ? 'bg-[#101312] border-white/10 hover:border-emerald-700/60'
                        : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] hover:border-[var(--he-primary)]'
                    }`}
                  >
                    <div className="text-base font-black">{card.title}</div>
                    <div className="text-xs opacity-75 mt-1 tabular-nums">{count} نماذج</div>
                  </button>
                );
              })}
            </div>

            {continuityFilter && (
              <div
                className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1 ${
                  isDark ? 'bg-[#101413] border-white/10' : 'bg-[#EEF6F3] border-[#C7DFD7]'
                }`}
              >
                {(() => {
                  const info = ISNAD_CONTINUITY_CARDS.find((c) => c.id === continuityFilter);
                  if (!info) return null;
                  return (
                    <>
                      <div className="font-black text-[var(--he-accent)] dark:text-[var(--he-accent)]">
                        {info.title}: {info.definition}
                      </div>
                      <p className="opacity-85">{info.rulingSummary}</p>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {publishedHadiths
              .filter(
                (h) =>
                  !continuityFilter || h.chains.some((c) => c.continuityType === continuityFilter)
              )
              .map((h) => (
                <article
                  key={h.id}
                  className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${
                    isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base sm:text-lg font-black">{h.title}</h3>
                    <button
                      type="button"
                      onClick={() => openHadithDetail(h.id, { showIsnad: true, fromPage: 'takhrij-hub' })}
                      className="px-3.5 py-2 rounded-xl bg-[var(--he-primary)] text-white text-xs font-bold cursor-pointer"
                    >
                      عرض التخريج والشجرة
                    </button>
                  </div>
                  <div className="text-xs sm:text-sm leading-relaxed opacity-85">
                    <strong>المصادر المخرِّجة ({h.takhrij.length}): </strong>
                    {h.takhrij.map((t) => `${t.bookTitle} (${t.hadithNumber})`).join(' · ')}
                  </div>
                  <div className="text-xs opacity-75">
                    <strong>مدار الإسناد: </strong>
                    {h.isnadConvergenceNote}
                  </div>
                </article>
              ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 8. NARRATORS ENCYCLOPEDIA DIRECTORY (Preserved 100%)              */}
      {/* ================================================================= */}
      {page === 'narrators' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 sm:p-7 space-y-4 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--he-accent)] dark:text-[#F8F5EE]">
                موسوعة رواة الحديث ورجال الأسانيد (
                <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                  {formatCountLtr(realStats.totalNarrators)}
                </span>{' '}
                راوياً
                {realStats.narratorsWithFullBio !== null && (
                  <>
                    {' '}
                    ·{' '}
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                      {formatCountLtr(realStats.narratorsWithFullBio)}
                    </span>{' '}
                    بتراجم كاملة
                  </>
                )}
                )
              </h2>
              <p className="text-xs sm:text-sm opacity-75 mt-1">
                اضغط على أي راوٍ لفتح بطاقته الكاملة المتضمنة الطبقة والشيوخ والتلاميذ وأقوال علماء الجرح والتعديل ومصادر الترجمة
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-55" />
                <input
                  type="text"
                  value={narratorSearch}
                  onChange={(e) => setNarratorSearch(e.target.value)}
                  placeholder="ابحث باسم الراوي، الكنية، البلد، أو درجة التوثيق..."
                  className={`w-full min-h-[44px] pr-10 pl-3 py-2 rounded-xl border text-sm outline-none ${
                    isDark
                      ? 'bg-[#101312] border-white/15 text-white'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900'
                  }`}
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={narratorTabaqahFilter}
                  onChange={(e) =>
                    setNarratorTabaqahFilter(e.target.value as 'all' | NarratorTabaqah)
                  }
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold outline-none ${
                    isDark
                      ? 'bg-[#101312] border-white/15 text-white'
                      : 'bg-[var(--he-surface-alt)] border-[#DFD8C4] text-stone-900'
                  }`}
                >
                  <option value="all">جميع الطبقات</option>
                  <option value="sahabi">الصحابة الكرام</option>
                  <option value="tabii">التابعون</option>
                  <option value="atba-tabii">أتباع التابعين</option>
                  <option value="shaykh-musannif">شيوخ المصنّفين</option>
                  <option value="musannif">المصنّفون والحفّاظ</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'الكل (الرجال والنساء)' },
                    { id: 'male', label: 'الرواة الرجال' },
                    { id: 'female', label: 'الصحابيات والراويات النساء' }
                  ] as const
                ).map((gOpt) => (
                  <button
                    key={gOpt.id}
                    type="button"
                    onClick={() => setNarratorGenderFilter(gOpt.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors"
                    style={
                      narratorGenderFilter === gOpt.id
                        ? {
                            backgroundColor: activeThemeSpec.primary,
                            borderColor: activeThemeSpec.primary,
                            color: '#ffffff'
                          }
                        : {
                            backgroundColor: 'var(--he-surface-alt)',
                            borderColor: 'var(--he-border)'
                          }
                    }
                  >
                    {gOpt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFemaleNarratorId(null);
                  setPage('female-narrators');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-black border cursor-pointer"
                style={{
                  backgroundColor: isDark ? 'rgba(190, 24, 93, 0.16)' : '#FDF2F8',
                  borderColor: isDark ? '#F472B6' : '#DB2777',
                  color: isDark ? '#FBCFE8' : '#9D174D'
                }}
              >
                فتح القسم المستقل للصحابيات والراويات ←
              </button>
            </div>

            {isOnline && narratorDirServerReady && narratorDirTotal !== null && (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs opacity-75">
                <span>
                  المعروض: {narratorDirTotal.toLocaleString('ar-EG')} راوٍ مطابق
                  {narratorDirTotalPages > 1
                    ? ` · صفحة ${narratorDirPage.toLocaleString('ar-EG')} من ${narratorDirTotalPages.toLocaleString('ar-EG')}`
                    : ''}
                </span>
                {narratorDirLoading && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--he-accent)]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    جارٍ تحديث القائمة...
                  </span>
                )}
              </div>
            )}
          </div>

          {narratorDirLoading && narratorDirItems.length === 0 && isOnline ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm font-bold opacity-75">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--he-accent)]" />
              <span>جارٍ تحميل معجم الرواة الموسّع...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(isOnline && narratorDirServerReady ? narratorDirItems : filteredNarrators).map(
                (n) => {
                  const jt = classifyNarratorJarhTadil(n);
                  const jtMeta = jt.spec;
                  const count = getHadithsByNarrator(store, n.id).length;
                  const extraCounts = n as NarratorRecord & {
                    indexedHadithsCount?: number;
                  };
                  const indexedCount =
                    typeof extraCounts.indexedHadithsCount === 'number'
                      ? extraCounts.indexedHadithsCount
                      : isnadCoverageStatus?.narratorsSummary?.allNarratorHadithCounts?.[n.id]
                          ?.hadiths || 0;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => openNarratorFullBio(n.id, 'narrators')}
                      className={`rounded-2xl border p-4 sm:p-5 text-right space-y-2.5 cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-[var(--he-surface)] border-white/10 hover:border-emerald-700/60'
                          : 'bg-[var(--he-surface)] border-[var(--he-border)] hover:border-[var(--he-primary)] shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded-md border text-[10.5px] font-black"
                            style={{
                              backgroundColor: isDark ? jtMeta.bgDark : jtMeta.bgLight,
                              borderColor: isDark ? jtMeta.borderDark : jtMeta.borderLight,
                              color: isDark ? jtMeta.textDark : jtMeta.textLight
                            }}
                          >
                            {jtMeta.label}
                          </span>
                          {jt.isMudallis && (
                            <span
                              className="px-1.5 py-0.5 rounded-md border text-[10px] font-black"
                              style={{
                                backgroundColor: isDark ? '#2E1065' : '#F3E8FF',
                                borderColor: isDark ? '#C084FC' : '#7E22CE',
                                color: isDark ? '#E9D5FF' : '#581C87'
                              }}
                            >
                              مدلس
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {n.gender === 'female' && (
                            <span
                              className="text-[10px] font-black px-1.5 py-0.5 rounded-md border"
                              style={{
                                backgroundColor: isDark ? 'rgba(190, 24, 93, 0.18)' : '#FDF2F8',
                                borderColor: isDark ? '#F472B6' : '#DB2777',
                                color: isDark ? '#FBCFE8' : '#9D174D'
                              }}
                            >
                              {n.isMotherOfBelievers ? 'أم المؤمنين' : 'راوية'}
                            </span>
                          )}
                          {n.deathYear && <span className="opacity-70">ت {n.deathYear}</span>}
                        </div>
                      </div>
                      <div className="text-base font-black leading-snug">{n.shortName}</div>
                      <div className="text-xs opacity-75 line-clamp-1">
                        {n.tabaqahLabel} · {n.reliabilityGrade}
                      </div>
                      <div className="pt-1 flex items-center justify-between text-[11px] opacity-75">
                        <span className="truncate max-w-[55%]">{n.nisbahAndCity || '—'}</span>
                        <span className="font-bold text-[var(--he-accent)] dark:text-[var(--he-accent)] shrink-0">
                          {indexedCount > 0
                            ? `${indexedCount.toLocaleString('ar-EG')} حديث (مفهرس)`
                            : `${count} ${count === 1 ? 'حديث' : 'أحاديث'}`}
                        </span>
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          )}

          {isOnline && narratorDirServerReady && narratorDirTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={narratorDirPage <= 1 || narratorDirLoading}
                onClick={() => {
                  setNarratorDirPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--he-surface)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>
              <span className="text-xs font-extrabold opacity-80">
                صفحة {narratorDirPage.toLocaleString('ar-EG')} من{' '}
                {narratorDirTotalPages.toLocaleString('ar-EG')}
              </span>
              <button
                type="button"
                disabled={narratorDirPage >= narratorDirTotalPages || narratorDirLoading}
                onClick={() => {
                  setNarratorDirPage((p) => Math.min(narratorDirTotalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--he-surface)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 8A. FEMALE NARRATORS & SAHABIYAT DEDICATED SECTION                */}
      {/* ================================================================= */}
      {page === 'female-narrators' && (
        <FemaleNarratorsSection
          narrators={store.narrators}
          books={store.books}
          hadiths={publishedHadiths}
          narratorStatsMap={narratorStatsMap}
          coverageStatus={isnadCoverageStatus}
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          selectedNarratorId={selectedFemaleNarratorId}
          onSelectNarratorId={(nid) => {
            setSelectedFemaleNarratorId(nid);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCuratedHadith={(hadithId) =>
            openHadithDetail(hadithId, { showIsnad: true, fromPage: 'female-narrators' })
          }
          onOpenLiveBookHadith={(bookId, idInBook) =>
            openStandaloneHadith(bookId, idInBook, 'female-narrators')
          }
          onOpenAnyNarrator={(nid) => openNarratorFullBio(nid, 'female-narrators')}
          onBack={() => {
            setSelectedFemaleNarratorId(null);
            setPage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 8A2. REAL ISNAD COVERAGE & AUDIT DASHBOARD                        */}
      {/* ================================================================= */}
      {page === 'isnad-coverage' && (
        <IsnadCoverageDashboard
          status={isnadCoverageStatus}
          loading={loadingCoverage}
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          onRefreshStatus={fetchIsnadCoverageStatus}
          onStatusUpdated={(nextStatus) => setIsnadCoverageStatus(nextStatus)}
          onOpenBook={(bookId) => openBookReader(bookId)}
          onOpenFemaleNarrators={() => {
            setSelectedFemaleNarratorId(null);
            setPage('female-narrators');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenEncyclopediaGrade={(grade) => openEncyclopediaBrowser({ grade })}
          onBack={() => {
            setPage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 8A3. COMPREHENSIVE HADITH SUPPLEMENT & AUDIT DASHBOARD            */}
      {/* ================================================================= */}
      {page === 'supplement-audit' && (
        <HadithSupplementDashboard
          encyclopediaTheme={activeThemeSpec}
          theme={theme}
          onRefreshCoverage={fetchIsnadCoverageStatus}
          onSelectNarrator={(nid) => openNarratorFullBio(nid, 'supplement-audit')}
          onBrowseNarratorHadiths={(nid) => openEncyclopediaBrowser({ grade: 'all', narratorId: nid })}
          onOpenBookInBrowser={(bId) => openEncyclopediaBrowser({ grade: 'all', bookId: bId })}
          onBack={() => {
            setPage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ================================================================= */}
      {/* 8B. HADITH RULINGS, TERMINOLOGY & TAKHRIJ RANKS                   */}
      {/* ================================================================= */}
      {page === 'rulings-terminology' && (
        <HadithRulingsTerminologySection
          theme={theme}
          onBack={() => setPage('home')}
          onJumpToFilter={handleJumpFromRulingsFilter}
        />
      )}

      {/* ================================================================= */}
      {/* 9. HADITH SCIENCES & TERMINOLOGY (32 Terms Preserved 100%)        */}
      {/* ================================================================= */}
      {page === 'sciences' && <HadithSciencesTab theme={theme} fontScale={fontScale} />}

      {/* ================================================================= */}
      {/* 10. SMART AI HADITH SEARCH (Preserved 100%)                       */}
      {/* ================================================================= */}
      {page === 'ai-search' && (
        <HadithAiSearchTab
          theme={theme}
          language={language}
          fontScale={fontScale}
          isOnline={isOnline}
          initialQuery={aiSearchInitialQuery}
          onOpenBook={(bookId) => openBookReader(bookId)}
          onOpenLibraryBook={onOpenLibraryBook}
        />
      )}

      {/* ================================================================= */}
      {/* 11. ADMIN & DOCUMENTATION PANEL (100% Preserved CRUD + JSON)      */}
      {/* ================================================================= */}
      {page === 'admin' && (
        <div className="space-y-5">
          <div
            className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${
              isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)] shadow-xs'
            }`}
          >
            <div>
              <h2 className="text-lg sm:text-xl font-black">إدارة الموسوعة وتوثيق الأسانيد</h2>
              <p className="text-xs opacity-75 mt-1">
                إضافة أحاديث جديدة بأسانيدها، تسجيل رواة موحّدين، ومراجعة التصدير والاستيراد بصيغة JSON
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'hadiths', label: `الأحاديث المسجّلة (${store.hadiths.length})` },
                  { id: 'add-hadith', label: 'إضافة حديث وسند' },
                  { id: 'add-narrator', label: 'إضافة راوٍ موحّد' },
                  { id: 'import-export', label: 'تصدير / استيراد JSON' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminSubTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    adminSubTab === tab.id
                      ? 'bg-[var(--he-primary)] text-white'
                      : isDark
                      ? 'bg-white/5 text-neutral-300'
                      : 'bg-[var(--he-surface-alt)] text-stone-700 border border-[#DFD8C4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {adminMessage && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-emerald-950/40 border-emerald-600/35 text-emerald-200'
                    : 'bg-[#EEF6F3] border-[#C7DFD7] text-[var(--he-accent)]'
                }`}
              >
                {adminMessage}
              </div>
            )}
          </div>

          {adminSubTab === 'hadiths' && (
            <div className="space-y-2.5">
              {store.hadiths.map((h) => (
                <div
                  key={h.id}
                  className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 text-xs ${
                    isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-black text-sm">{h.title}</div>
                    <div className="opacity-75 mt-0.5">
                      {h.gradeLabel} · {h.chains.length} طرق ·{' '}
                      {h.status === 'published' ? 'منشور' : 'قيد المراجعة'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openHadithDetail(h.id, { fromPage: 'admin' })}
                      className="px-3 py-1.5 rounded-lg bg-[#1D3962] text-white font-bold cursor-pointer"
                    >
                      عرض
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleHadithStatus(h.id)}
                      className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                        isDark ? 'border-white/15' : 'border-[#DFD8C4]'
                      }`}
                    >
                      {h.status === 'published' ? 'إيقاف النشر' : 'اعتماد ونشر'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHadith(h.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="حذف الحديث"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminSubTab === 'add-hadith' && (
            <form
              onSubmit={handleCreateHadith}
              className={`rounded-3xl border p-5 sm:p-6 space-y-4 text-xs ${
                isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">عنوان الحديث</label>
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">شارة العزو (مثل: رواه البخاري)</label>
                  <input
                    value={newAttributionBadge}
                    onChange={(e) => setNewAttributionBadge(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">متن الحديث كاملاً</label>
                <textarea
                  rows={3}
                  value={newMatn}
                  onChange={(e) => setNewMatn(e.target.value)}
                  required
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">الصحابي الراوي</label>
                  <select
                    value={newCompanionId}
                    onChange={(e) => {
                      setNewCompanionId(e.target.value);
                      setNewChainNarratorIds(['prophet-muhammad', e.target.value]);
                    }}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    {sahabahList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">المصنّف الأصلي</label>
                  <select
                    value={newBookId}
                    onChange={(e) => setNewBookId(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    {allBooksList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bookTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">درجة الحديث</label>
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value as HadithGrade)}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    <option value="muttafaq">متفق عليه</option>
                    <option value="sahih">صحيح</option>
                    <option value="hasan">حسن</option>
                    <option value="daif">ضعيف</option>
                    <option value="mawdu">موضوع (للتحذير العلمي)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold mb-1">الموضوع</label>
                  <select
                    value={newTopicId}
                    onChange={(e) => setNewTopicId(e.target.value as HadithTopicId)}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    {HADITH_TOPICS.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">الكتاب والباب</label>
                  <input
                    value={newKitabAndBab}
                    onChange={(e) => setNewKitabAndBab(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">رقم الحديث</label>
                  <input
                    value={newHadithNumber}
                    onChange={(e) => setNewHadithNumber(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الجزء والصفحة</label>
                  <input
                    value={newVolumeAndPage}
                    onChange={(e) => setNewVolumeAndPage(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
              </div>

              <div
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                }`}
              >
                <div className="font-extrabold">بناء السند راوياً بعد راوٍ (من النبي ﷺ إلى المصنّف)</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {newChainNarratorIds.map((nid, idx) => (
                    <React.Fragment key={`${nid}-${idx}`}>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--he-primary)]/15 font-bold">
                        <span>{store.narrators[nid]?.shortName || nid}</span>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setNewChainNarratorIds((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                      {idx < newChainNarratorIds.length - 1 && <span>←</span>}
                    </React.Fragment>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={chainNarratorPicker}
                    onChange={(e) => setChainNarratorPicker(e.target.value)}
                    className={`flex-1 min-w-[200px] rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    {allNarratorsList
                      .filter((n) => n.id !== 'prophet-muhammad')
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.shortName} ({TABAQAH_STYLE_META[n.tabaqah].label})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newChainNarratorIds.includes(chainNarratorPicker)) {
                        setNewChainNarratorIds((prev) => [...prev, chainNarratorPicker]);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#1D3962] text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة راوٍ</span>
                  </button>
                  <select
                    value={newChainContinuity}
                    onChange={(e) => setNewChainContinuity(e.target.value as IsnadContinuityType)}
                    className={`rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    <option value="muttasil">متصل</option>
                    <option value="muallaq">معلّق</option>
                    <option value="munqati">منقطع</option>
                    <option value="mudal">معضَل</option>
                    <option value="mursal">مرسَل</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">حكم العلماء على هذا الإسناد</label>
                  <input
                    value={newChainRuling}
                    onChange={(e) => setNewChainRuling(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">المصدر الموثّق للحكم</label>
                  <input
                    value={newChainRulingSource}
                    onChange={(e) => setNewChainRulingSource(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">نص السند المتصل كما ورد في المصدر</label>
                <input
                  value={newChainConnectedText}
                  onChange={(e) => setNewChainConnectedText(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold mb-1">شرح الحديث</label>
                <textarea
                  rows={2}
                  value={newExplanation}
                  onChange={(e) => setNewExplanation(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as 'published' | 'pending-review')
                  }
                  className={`rounded-xl border px-3 py-2 font-bold ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                >
                  <option value="published">نشر مباشر بعد التوثيق</option>
                  <option value="pending-review">حفظ قيد المراجعة العلمية</option>
                </select>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[var(--he-primary)] text-white font-black cursor-pointer hover:bg-[var(--he-primary-dark)]"
                >
                  حفظ الحديث وربط السند
                </button>
              </div>
            </form>
          )}

          {adminSubTab === 'add-narrator' && (
            <form
              onSubmit={handleCreateNarrator}
              className={`rounded-3xl border p-5 sm:p-6 space-y-3.5 text-xs ${
                isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">الاسم الكامل للراوي</label>
                  <input
                    value={nrFullName}
                    onChange={(e) => setNrFullName(e.target.value)}
                    required
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الاسم المختصر</label>
                  <input
                    value={nrShortName}
                    onChange={(e) => setNrShortName(e.target.value)}
                    required
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الكنية واللقب</label>
                  <input
                    value={nrKunyah}
                    onChange={(e) => setNrKunyah(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">النسب والبلد</label>
                  <input
                    value={nrCity}
                    onChange={(e) => setNrCity(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">سنة الولادة</label>
                  <input
                    value={nrBirth}
                    onChange={(e) => setNrBirth(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">سنة الوفاة</label>
                  <input
                    value={nrDeath}
                    onChange={(e) => setNrDeath(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الطبقة</label>
                  <select
                    value={nrTabaqah}
                    onChange={(e) => setNrTabaqah(e.target.value as NarratorTabaqah)}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    <option value="sahabi">الصحابي</option>
                    <option value="tabii">التابعي</option>
                    <option value="atba-tabii">تابع التابعي</option>
                    <option value="shaykh-musannif">شيخ المصنّف</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">ربط بشيخه</label>
                  <select
                    value={nrTeacherId}
                    onChange={(e) => setNrTeacherId(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  >
                    <option value="">بدون ربط مباشر</option>
                    {allNarratorsList.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">درجة التوثيق أو التضعيف</label>
                  <input
                    value={nrReliability}
                    onChange={(e) => setNrReliability(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">عالم الجرح والتعديل</label>
                  <input
                    value={nrCritic}
                    onChange={(e) => setNrCritic(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">مصدر القول</label>
                  <input
                    value={nrCriticSource}
                    onChange={(e) => setNrCriticSource(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">نص قول عالم الجرح والتعديل</label>
                <input
                  value={nrCriticQuote}
                  onChange={(e) => setNrCriticQuote(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold mb-1">مصدر الترجمة المعتمد</label>
                <input
                  value={nrBioSource}
                  onChange={(e) => setNrBioSource(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[var(--he-primary)] text-white font-black cursor-pointer"
              >
                تسجيل الراوي في القاعدة الموحّدة
              </button>
            </form>
          )}

          {adminSubTab === 'import-export' && (
            <div
              className={`rounded-3xl border p-5 sm:p-6 space-y-4 text-xs ${
                isDark ? 'bg-[var(--he-surface)] border-white/10' : 'bg-[var(--he-surface)] border-[var(--he-border)]'
              }`}
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-4 py-2.5 rounded-xl bg-[var(--he-primary)] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير قاعدة البيانات (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reset = resetHadithEncyclopediaStore();
                    setStore(reset);
                    setAdminMessage('تمت استعادة النسخة الموثّقة الأساسية للموسوعة.');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-rose-500/40 text-rose-500 font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>استعادة البيانات الموثّقة</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="font-bold flex items-center gap-1.5">
                  <FileJson className="w-4 h-4 text-[#855A24]" />
                  <span>استيراد بيانات منظمة بصيغة JSON</span>
                </label>
                <textarea
                  rows={5}
                  value={jsonImportText}
                  onChange={(e) => setJsonImportText(e.target.value)}
                  placeholder='{"narrators": {...}, "hadiths": [...]}'
                  className={`w-full rounded-xl border p-3 font-mono text-[11px] ${
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-[#DFD8C4]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleImportJson}
                  className="px-4 py-2.5 rounded-xl bg-[#1D3962] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>دمج واستيراد البيانات</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* INTERACTIVE NARRATOR INFO PANEL (All 11 Fields + عرض جميع مروياته) */}
      {/* ================================================================= */}
      {selectedNarrator && (
        <div
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedNarratorId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-2xl max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl ${
              isDark
                ? 'bg-[var(--he-surface)] border-[var(--he-border)] text-neutral-100'
                : 'bg-[var(--he-surface)] border-[var(--he-border)] text-stone-900'
            }`}
          >
            {(() => {
              const style = TABAQAH_STYLE_META[selectedNarrator.tabaqah];
              const jtCls = classifyNarratorJarhTadil(selectedNarrator);
              const narratedHadiths = getHadithsByNarrator(store, selectedNarrator.id);
              const serverCounts =
                isnadCoverageStatus?.narratorsSummary?.allNarratorHadithCounts?.[
                  selectedNarrator.id
                ];
              const uniqueIndexedCount = serverCounts?.hadiths ?? narratedHadiths.length;
              const routesIndexedCount = serverCounts?.routes ?? narratedHadiths.length;
              const isFemale = selectedNarrator.gender === 'female';

              return (
                <>
                  <div className="bg-gradient-to-l from-[var(--he-primary)] to-[var(--he-primary-dark)] text-[#F8F5EE] p-5 border-b border-white/10 flex items-start justify-between gap-3 sticky top-0 z-10">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[var(--he-gold-soft)]">
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>{selectedNarrator.tabaqahLabel}</span>
                        {selectedNarrator.isMotherOfBelievers && (
                          <span className="px-2 py-0.5 rounded-md bg-pink-600/30 border border-pink-300/40 text-pink-100 text-[10px]">
                            أم المؤمنين رضي الله عنها
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-black leading-snug">
                        {selectedNarrator.fullName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-black border"
                          style={{
                            backgroundColor: isDark ? jtCls.spec.bgDark : jtCls.spec.bgLight,
                            borderColor: isDark ? jtCls.spec.borderDark : jtCls.spec.borderLight,
                            color: isDark ? jtCls.spec.textDark : jtCls.spec.textLight
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: jtCls.spec.solidHex }}
                          />
                          <span>{jtCls.spec.label}</span>
                        </span>
                        <span className="text-xs font-semibold opacity-90">
                          {selectedNarrator.reliabilityGrade}
                        </span>
                        {jtCls.isMudallis && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-700 text-white text-[10px] font-black">
                            وصف خاص: مدلس — يُنظر في صيغة روايته
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNarratorId(null)}
                      aria-label="إغلاق نافذة الراوي"
                      className="p-2 rounded-xl bg-black/20 hover:bg-black/35 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5 text-xs sm:text-sm">
                    {/* Prominent Primary Action Row: عرض جميع مروياته + صفحة الترجمة الكاملة */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {selectedNarrator.id !== 'prophet-muhammad' && (
                        <button
                          type="button"
                          onClick={() => {
                            const id = selectedNarrator.id;
                            setSelectedNarratorId(null);
                            openEncyclopediaBrowser({ grade: 'all', narratorId: id });
                          }}
                          className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
                          style={{ backgroundColor: activeThemeSpec.primary }}
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{isFemale ? 'عرض جميع مروياتها في الموسوعة' : 'عرض جميع مروياته في الموسوعة'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openNarratorFullBio(selectedNarrator.id)}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-95"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)',
                          color: 'var(--he-accent)'
                        }}
                      >
                        <span>صفحة الترجمة الكاملة (١٣ محوراً) ←</span>
                      </button>
                    </div>

                    {/* Structured Core Fields (1-5 + Counts separating Unique Hadiths vs Routes) */}
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <dt className="text-xs opacity-65 font-semibold mb-0.5">١. الاسم الكامل</dt>
                        <dd className="font-bold">{selectedNarrator.fullName}</dd>
                      </div>
                      <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <dt className="text-xs opacity-65 font-semibold mb-0.5">٢. الكنية واللقب والنسب</dt>
                        <dd className="font-bold">
                          {selectedNarrator.kunyahAndLaqab} · {selectedNarrator.nisbahAndCity}
                        </dd>
                      </div>
                      <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <dt className="text-xs opacity-65 font-semibold mb-0.5">٣. الطبقة</dt>
                        <dd className="font-bold" style={{ color: style.accentHex }}>
                          {selectedNarrator.tabaqahLabel}
                        </dd>
                      </div>
                      <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <dt className="text-xs opacity-65 font-semibold mb-0.5">٤. سنة الولادة والوفاة</dt>
                        <dd className="font-bold">
                          الولادة: {selectedNarrator.birthYear} · الوفاة: {selectedNarrator.deathYear}
                        </dd>
                      </div>
                      <div className={`p-3.5 rounded-xl border sm:col-span-2 flex flex-wrap items-center justify-between gap-2 ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <div>
                          <dt className="text-xs opacity-65 font-semibold mb-0.5">
                            إجمالي المرويات الموثّقة في الموسوعة (مع التفريق بين الأحاديث الفريدة والطرق)
                          </dt>
                          <dd className="font-extrabold text-[var(--he-accent)] tabular-nums">
                            {formatArabicHadithCount(uniqueIndexedCount)} فريداً ·{' '}
                            {formatArabicRouteCount(routesIndexedCount)} في الأسانيد
                          </dd>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const id = selectedNarrator.id;
                            setSelectedNarratorId(null);
                            setNarratorHadithsModalId(id);
                          }}
                          className="text-xs font-extrabold underline cursor-pointer text-[var(--he-accent)]"
                        >
                          تفصيل الأحاديث والطرق
                        </button>
                      </div>
                    </dl>

                    {/* Teachers & Students */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className={`p-4 rounded-xl border space-y-2 ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <h4 className="font-black">٥. الشيوخ (من روى عنهم)</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNarrator.teacherIds.map((tid) => (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => setSelectedNarratorId(tid)}
                              className="px-2.5 py-1 rounded-lg bg-[#855A24]/15 text-[#855A24] dark:text-[var(--he-gold-soft)] font-bold hover:underline cursor-pointer"
                            >
                              {store.narrators[tid]?.shortName || tid}
                            </button>
                          ))}
                        </div>
                        {selectedNarrator.documentedTeachers.length > 0 && (
                          <p className="opacity-75 leading-relaxed">
                            ومن {isFemale ? 'شيوخها' : 'شيوخه'} الموثّقين: {selectedNarrator.documentedTeachers.join('، ')}.
                          </p>
                        )}
                      </div>

                      <div className={`p-4 rounded-xl border space-y-2 ${isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'}`}>
                        <h4 className="font-black">٦. التلاميذ (من روى عنه)</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNarrator.studentIds.map((sid) => (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => setSelectedNarratorId(sid)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--he-primary)]/15 text-[var(--he-accent)] dark:text-[var(--he-accent)] font-bold hover:underline cursor-pointer"
                            >
                              {store.narrators[sid]?.shortName || sid}
                            </button>
                          ))}
                        </div>
                        {selectedNarrator.documentedStudents.length > 0 && (
                          <p className="opacity-75 leading-relaxed">
                            ومن {isFemale ? 'تلاميذها' : 'تلاميذه'} الموثّقين: {selectedNarrator.documentedStudents.join('، ')}.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Jarh wa Ta'dil & Scholar Quotes */}
                    <div className="space-y-2">
                      <h4 className="font-black text-sm">٧ و ٨. حكم الجرح والتعديل وأقوال أئمة النقد</h4>
                      {selectedNarrator.jarhWaTadil.map((j, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border space-y-1 text-xs sm:text-sm ${
                            isDark ? 'bg-black/25 border-white/10' : 'bg-[var(--he-surface-alt)] border-[var(--he-border)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-[#855A24] dark:text-[var(--he-gold-soft)]">
                              {j.scholar}
                            </span>
                            <span className="text-xs opacity-70">{j.source}</span>
                          </div>
                          <p className="leading-relaxed">{j.statement}</p>
                        </div>
                      ))}
                    </div>

                    <div className="text-xs sm:text-sm">
                      <h4 className="font-black mb-1">مصادر الترجمة والتوثيق</h4>
                      <p className="opacity-85 leading-relaxed">
                        {selectedNarrator.biographySources.join(' · ')}
                      </p>
                    </div>

                    {narratedHadiths.length > 0 && (
                      <div className="pt-3 border-t border-current/10 space-y-2">
                        <h4 className="font-black text-sm">
                          نماذج من الأحاديث المشجّرة ({formatArabicHadithCount(narratedHadiths.length)})
                        </h4>
                        <div className="space-y-2">
                          {narratedHadiths.slice(0, 6).map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => {
                                setSelectedNarratorId(null);
                                openHadithDetail(h.id, { showIsnad: true, fromPage: 'narrators' });
                              }}
                              className={`w-full p-3.5 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer text-xs sm:text-sm ${
                                isDark
                                  ? 'bg-black/25 border-white/10 hover:border-[var(--he-primary)]'
                                  : 'bg-[var(--he-surface-alt)] border-[var(--he-border)] hover:border-[var(--he-primary)]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-extrabold truncate">{h.title}</div>
                                <div className="text-xs opacity-70 mt-0.5">
                                  {h.attributionBadge} · {h.gradeLabel}
                                </div>
                              </div>
                              <ChevronLeft className="w-4 h-4 shrink-0 opacity-60" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* UNMATCHED NARRATOR INFO DRAWER (Clicked from any Isnad tree card)  */}
      {/* ================================================================= */}
      {unmatchedNarratorName && (
        <div
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setUnmatchedNarratorName(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-[var(--he-surface)] border-[var(--he-border)] text-neutral-100'
                : 'bg-[var(--he-surface)] border-[var(--he-border)] text-stone-900'
            }`}
          >
            <div className="bg-gradient-to-l from-[var(--he-primary)] to-[var(--he-primary-dark)] text-[#F8F5EE] p-5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-[var(--he-gold-soft)]">
                  راوٍ موثّق في نص السند
                </div>
                <h3 className="text-base sm:text-lg font-black">{unmatchedNarratorName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setUnmatchedNarratorName(null)}
                aria-label="إغلاق"
                className="p-2 rounded-xl bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs sm:text-sm leading-relaxed">
              <div className="flex items-center gap-2 font-black text-slate-600 dark:text-slate-300">
                <span className="w-3 h-3 rounded-sm bg-slate-500 shrink-0" />
                <span>الحالة: لم تُربط ترجمته التفصيلية بعد في معجم التراجم الموسّع</span>
              </div>
              <p className="opacity-85">
                التزاماً بالأمانة العلمية، يعرض النظام الاسم كما ورد في سند الحديث دون اختلاق ترجمة
                أو درجة جرح وتعديل غير موثّقة. يمكنك البحث مباشرة عن جميع الأحاديث التي ورد فيها اسم
                هذا الراوي في المصنفات العشرة.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const nm = unmatchedNarratorName;
                    setUnmatchedNarratorName(null);
                    openEncyclopediaBrowser({ grade: 'all', query: nm });
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: activeThemeSpec.primary }}
                >
                  عرض جميع الأحاديث التي ورد فيها «{unmatchedNarratorName}»
                </button>
                <button
                  type="button"
                  onClick={() => setUnmatchedNarratorName(null)}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--he-border)' }}
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ENCYCLOPEDIA 5-THEME SELECTOR & LIVE PREVIEW MODAL (سمات الموسوعة) */}
      {/* ================================================================= */}
      {themeModalOpen && (
        <div
          className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setThemeModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            {(() => {
              const previewSpec = getEffectiveHadithThemeSpec(
                previewThemeId,
                isDark,
                hadithCustomConfig
              );
              return (
                <>
                  <div
                    className="px-5 py-4 flex items-center justify-between gap-3 text-[#F8F5EE] sticky top-0 z-10"
                    style={{
                      background: `linear-gradient(to left, ${previewSpec.primary}, ${previewSpec.primaryDark})`
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <Palette className="w-5 h-5" style={{ color: previewSpec.goldSoft }} />
                      <div>
                        <h3 className="text-base font-black">سمات الموسوعة والتخصيص اليدوي</h3>
                        <p className="text-xs opacity-85" style={{ color: previewSpec.goldSoft }}>
                          ٥ سمات جاهزة إضافة إلى سمة التخصيص اليدوي بـ ١٦ عنصراً مستقلاً لشجرة الأسانيد والواجهة
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setThemeModalOpen(false)}
                      className="p-2 rounded-xl bg-black/25 hover:bg-black/40 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    {/* 5 Built-In Themes + 6th Manual Custom Theme Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {HADITH_ENCYCLOPEDIA_THEME_LIST.map((sp) => {
                        const isPicked = previewThemeId === sp.id;
                        const isCurrentActive = encyclopediaThemeId === sp.id;
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => setPreviewThemeId(sp.id)}
                            className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start justify-between gap-3 ${
                              isDark ? 'bg-black/20' : 'bg-white'
                            }`}
                            style={{
                              borderColor: isPicked
                                ? sp.primary
                                : isDark
                                ? 'rgba(255,255,255,0.1)'
                                : '#E5E0D4'
                            }}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-sm">{sp.nameAr}</span>
                                {isCurrentActive && (
                                  <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white"
                                    style={{ backgroundColor: sp.primary }}
                                  >
                                    الحالية
                                  </span>
                                )}
                              </div>
                              <p className="text-xs opacity-75 leading-relaxed">
                                {sp.subtitleAr}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 pt-0.5">
                              {sp.swatchColors.map((hex, idx) => (
                                <span
                                  key={idx}
                                  className="w-5 h-5 rounded-lg border border-black/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </button>
                        );
                      })}

                      {/* 6th Theme Card: التخصيص اليدوي */}
                      <button
                        type="button"
                        onClick={() => setPreviewThemeId('custom')}
                        className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start justify-between gap-3 ${
                          isDark ? 'bg-black/20' : 'bg-white'
                        }`}
                        style={{
                          borderColor:
                            previewThemeId === 'custom'
                              ? hadithCustomConfig.colors.buttonIconColor
                              : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : '#E5E0D4'
                        }}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm">التخصيص اليدوي</span>
                            {encyclopediaThemeId === 'custom' && (
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white"
                                style={{ backgroundColor: hadithCustomConfig.colors.buttonIconColor }}
                              >
                                الحالية
                              </span>
                            )}
                          </div>
                          <p className="text-xs opacity-75 leading-relaxed">
                            تحكم مستقل بـ ١٦ لوناً (الصحابي، التابعي، المصنّف، الخطوط، الأسهم، النصوص)
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          {[
                            hadithCustomConfig.colors.sahabiCardBg,
                            hadithCustomConfig.colors.tabiiCardBg,
                            hadithCustomConfig.colors.buttonIconColor
                          ].map((hex, idx) => (
                            <span
                              key={idx}
                              className="w-5 h-5 rounded-lg border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    </div>

                    {/* Full 16-Element Custom Theme Studio when 'custom' is picked */}
                    {previewThemeId === 'custom' ? (
                      <HadithCustomThemeStudio
                        isDark={isDark}
                        config={hadithCustomConfig}
                        onChangeLive={(nextCfg) => {
                          setHadithCustomConfig(nextCfg);
                          setEncyclopediaThemeId('custom');
                        }}
                        onSaveAndApply={(nextCfg) => {
                          setHadithCustomConfig(nextCfg);
                          saveHadithCustomConfig(isDark, nextCfg);
                          setEncyclopediaThemeId('custom');
                          saveHadithThemeId('custom');
                          setThemeModalOpen(false);
                        }}
                      />
                    ) : (
                      /* Live Preview Sandbox before Applying */
                      <div className="space-y-2">
                        <div className="text-xs font-black opacity-75">
                          معاينة فورية لسمة «{previewSpec.nameAr}» ({isDark ? 'الوضع الداكن' : 'الوضع الفاتح'}):
                        </div>
                        <div
                          className="rounded-2xl border p-4 space-y-3 transition-colors"
                          style={{
                            backgroundColor: isDark
                              ? previewSpec.pageBgDark
                              : previewSpec.pageBgLight,
                            borderColor: isDark ? previewSpec.borderDark : previewSpec.borderLight
                          }}
                        >
                          <div
                            className="rounded-xl px-4 py-3 text-[#F8F5EE] flex items-center justify-between"
                            style={{
                              background: `linear-gradient(to left, ${previewSpec.primary}, ${previewSpec.primaryDark})`
                            }}
                          >
                            <span className="text-xs sm:text-sm font-black">
                              موسوعة الحديث النبوي الشريف
                            </span>
                            <span
                              className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-black/25"
                              style={{ color: previewSpec.goldSoft }}
                            >
                              {previewSpec.nameAr}
                            </span>
                          </div>

                          <div className="grid grid-cols-4 gap-2">
                            {previewSpec.kpiCards.map((hex, i) => (
                              <div
                                key={i}
                                className="h-10 rounded-xl flex items-center justify-center text-[10px] font-black text-[#F8F5EE]"
                                style={{ backgroundColor: hex }}
                              >
                                {['الأحاديث', 'المصنفات', 'الصحيح', 'الرواة'][i]}
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <div
                              className="flex-1 h-9 rounded-xl border px-3 flex items-center text-[11px] opacity-70"
                              style={{
                                backgroundColor: isDark
                                  ? previewSpec.surfaceDark
                                  : previewSpec.surfaceLight,
                                borderColor: isDark
                                  ? previewSpec.borderDark
                                  : previewSpec.borderLight
                              }}
                            >
                              شريط البحث الحديثي...
                            </div>
                            <div
                              className="h-9 px-4 rounded-xl text-white text-xs font-black flex items-center"
                              style={{ backgroundColor: previewSpec.primary }}
                            >
                              بحث
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Confirm / Cancel Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10">
                      <button
                        type="button"
                        onClick={() => setThemeModalOpen(false)}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-neutral-200'
                            : 'bg-white border-stone-200 text-stone-700'
                        }`}
                      >
                        إغلاق
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (previewThemeId === 'custom') {
                            saveHadithCustomConfig(isDark, hadithCustomConfig);
                          }
                          setEncyclopediaThemeId(previewThemeId);
                          saveHadithThemeId(previewThemeId);
                          setThemeModalOpen(false);
                        }}
                        className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white flex items-center gap-2 cursor-pointer"
                        style={{ backgroundColor: previewSpec.primary }}
                      >
                        <Check className="w-4 h-4" />
                        <span>اعتماد «{previewSpec.nameAr}» وحفظها</span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* NARRATOR HADITHS & ROUTES MODAL (Real DB Counts + 3-Part Clarity) */}
      {/* ================================================================= */}
      {narratorHadithsModalId && effectiveNarrators[narratorHadithsModalId] && (
        <div
          className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setNarratorHadithsModalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--he-surface)',
              borderColor: 'var(--he-border)'
            }}
          >
            {(() => {
              const nr = effectiveNarrators[narratorHadithsModalId];
              const stats = narratorStatsMap[nr.id] || {
                distinctHadithCount: 0,
                totalChainCount: 0,
                asCompanionHadithCount: 0,
                hadiths: []
              };
              const activeHadithObj = selectedHadithId
                ? store.hadiths.find((x) => x.id === selectedHadithId) || null
                : null;
              const routesInCurrentHadith = activeHadithObj
                ? activeHadithObj.chains.filter((ch) => ch.narratorIds.includes(nr.id)).length
                : 0;

              return (
                <>
                  <div
                    className="px-5 py-4 flex items-start justify-between gap-3 text-[#F8F5EE] sticky top-0 z-10"
                    style={{
                      background: `linear-gradient(to left, ${activeThemeSpec.primary}, ${activeThemeSpec.primaryDark})`
                    }}
                  >
                    <div className="space-y-1">
                      <div
                        className="text-xs font-extrabold flex items-center gap-1.5"
                        style={{ color: activeThemeSpec.goldSoft }}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>الأحاديث والروايات المرتبطة بالراوي</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black">{nr.fullName}</h3>
                      <p className="text-xs opacity-85">{nr.tabaqahLabel}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setNarratorHadithsModalId(null);
                          setSelectedNarratorId(nr.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-black/25 hover:bg-black/40 text-xs font-bold cursor-pointer"
                        style={{ color: activeThemeSpec.goldSoft }}
                      >
                        ترجمة الراوي
                      </button>
                      <button
                        type="button"
                        onClick={() => setNarratorHadithsModalId(null)}
                        className="p-2 rounded-xl bg-black/25 hover:bg-black/40 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Clear 3-Metric Scholarly Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div
                        className="p-3.5 rounded-2xl border space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="text-[11px] font-bold opacity-75">
                          ١. في المخطط المعروض حالياً
                        </div>
                        <div className="text-base font-black" style={{ color: 'var(--he-accent)' }}>
                          {routesInCurrentHadith > 0 ? 'حديث واحد (1)' : 'عرض عام للموسوعة'}
                        </div>
                        <div className="text-[11px] opacity-75">
                          {routesInCurrentHadith > 0
                            ? `ورد في ${formatArabicRouteCount(routesInCurrentHadith)} ضمن هذا الحديث`
                            : 'لم يُفتح من حديث مفرد'}
                        </div>
                      </div>

                      <div
                        className="p-3.5 rounded-2xl border space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="text-[11px] font-bold opacity-75">
                          ٢. إجمالي الأحاديث المستقلة (المشجّرة)
                        </div>
                        <div className="text-base font-black" style={{ color: 'var(--he-accent)' }}>
                          {formatArabicHadithCount(stats.distinctHadithCount)}
                        </div>
                        <div className="text-[11px] opacity-75">
                          أحاديث مستقلة دون تكرار الطرق
                        </div>
                      </div>

                      <div
                        className="p-3.5 rounded-2xl border space-y-1"
                        style={{
                          backgroundColor: 'var(--he-surface-alt)',
                          borderColor: 'var(--he-border)'
                        }}
                      >
                        <div className="text-[11px] font-bold opacity-75">
                          ٣. مجموع الطرق والأسانيد الموثّقة
                        </div>
                        <div className="text-base font-black" style={{ color: activeThemeSpec.gold }}>
                          {formatArabicRouteCount(stats.totalChainCount)}
                        </div>
                        <div className="text-[11px] opacity-75">
                          {narratorLiveLoading
                            ? 'جارٍ فحص المصنفات المفتوحة...'
                            : narratorLiveTotal !== null
                            ? `+ ${narratorLiveTotal.toLocaleString('ar-EG')} موضع في المصنفات المفتوحة`
                            : 'تُحسب الطرق مستقلة عن عدد المتون'}
                        </div>
                      </div>
                    </div>

                    {/* Scholarly Clarification Note */}
                    <div
                      className="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed opacity-85"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <strong>ضابط علمي:</strong> يُفرَّق هنا بين <strong>الأحاديث المستقلة</strong> وبين <strong>الطرق والأسانيد المتعددة</strong> للحديث الواحد؛ فتعدد الأسانيد عن الراوي لنفس الحديث يُذكر في خانة «الطرق» ولا يُضاعف عدد الأحاديث المستقلة.
                    </div>

                    {/* Curated Multi-Chain Hadiths List */}
                    <div className="space-y-2.5">
                      <h4 className="text-sm font-black">
                        الأحاديث المشجّرة المرتبطة بالراوي ({stats.hadiths.length})
                      </h4>

                      {stats.hadiths.length === 0 ? (
                        <p className="text-xs opacity-75 py-2">
                          لا توجد أحاديث مشجّرة مرتبطة بهذا الراوي حالياً.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {stats.hadiths.map((h) => {
                            const primaryBk = store.books[h.primaryBookId];
                            const routesForThisNr = h.chains.filter((ch) =>
                              ch.narratorIds.includes(nr.id)
                            ).length;
                            return (
                              <div
                                key={h.id}
                                className="rounded-2xl border p-4 space-y-2.5"
                                style={{
                                  backgroundColor: 'var(--he-surface-alt)',
                                  borderColor: 'var(--he-border)'
                                }}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="font-black text-sm">{h.title}</div>
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                    <span className="px-2 py-0.5 rounded-lg bg-black/10 dark:bg-white/10">
                                      {primaryBk?.bookTitle.split('(')[0].trim() || h.primaryBookId} · رقم {h.primaryHadithNumber}
                                    </span>
                                    <span
                                      className="px-2 py-0.5 rounded-lg"
                                      style={{
                                        backgroundColor: `${activeThemeSpec.primary}18`,
                                        color: 'var(--he-accent)'
                                      }}
                                    >
                                      {formatArabicRouteCount(routesForThisNr)}
                                    </span>
                                  </div>
                                </div>

                                <p className="text-xs sm:text-sm font-quran leading-relaxed opacity-90 line-clamp-2">
                                  «{h.matn}»
                                </p>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNarratorHadithsModalId(null);
                                      openHadithDetail(h.id, {
                                        showIsnad: false,
                                        fromPage: page
                                      });
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer"
                                    style={{ backgroundColor: activeThemeSpec.primary }}
                                  >
                                    فتح الحديث كاملاً
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNarratorHadithsModalId(null);
                                      openHadithDetail(h.id, {
                                        showIsnad: true,
                                        fromPage: page
                                      });
                                    }}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                                      isDark
                                        ? 'bg-white/5 border-white/10 text-neutral-100 hover:bg-white/10'
                                        : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
                                    }`}
                                  >
                                    <GitBranch className="w-3.5 h-3.5" />
                                    <span>عرض السند وشجرة الإسناد</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Live Open-Licensed Library Appearances (across all 42,144 books) */}
                    {isOnline && (
                      <div className="space-y-2.5 pt-2 border-t border-current/10">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-black">
                            روايات الراوي في المصنفات المفتوحة (
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                              {formatCountLtr(realStats.totalHadiths)}
                            </span>{' '}
                            حديث)
                          </h4>
                          {narratorLiveTotal !== null && (
                            <span
                              className="text-xs font-extrabold tabular-nums"
                              style={{ color: 'var(--he-accent)' }}
                            >
                              إجمالي المواضع:{' '}
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="whitespace-nowrap">
                                {formatCountLtr(narratorLiveTotal)}
                              </span>
                            </span>
                          )}
                        </div>

                        {narratorLiveLoading ? (
                          <div className="py-6 flex items-center justify-center gap-2 text-xs font-bold opacity-75">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>جارٍ إحصاء روايات {nr.shortName} من جميع المصنفات...</span>
                          </div>
                        ) : narratorLiveItems.length > 0 ? (
                          <div className="space-y-2">
                            {narratorLiveItems.map((entry) => (
                              <div
                                key={`${entry.bookId}-${entry.idInBook}`}
                                className="rounded-xl border p-3.5 space-y-2"
                                style={{
                                  backgroundColor: 'var(--he-surface-alt)',
                                  borderColor: 'var(--he-border)'
                                }}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-black" style={{ color: 'var(--he-accent)' }}>
                                    {entry.bookTitleAr} · حديث رقم {entry.idInBook}
                                  </span>
                                  <span className="opacity-70">{entry.chapterTitleAr}</span>
                                </div>
                                <p className="text-xs leading-relaxed opacity-85 line-clamp-2">
                                  {entry.matnText || entry.fullText}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNarratorHadithsModalId(null);
                                    openBookReader(entry.bookId, {
                                      initialHadithNumber: entry.idInBook
                                    });
                                  }}
                                  className="px-3 py-1.5 rounded-lg text-[11px] font-black text-white cursor-pointer"
                                  style={{ backgroundColor: activeThemeSpec.primary }}
                                >
                                  فتح الحديث في المصنّف وعرض سنده
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs opacity-70">
                            لم تُعثر على روايات إضافية مطابقة لاسم «{nr.shortName}» بالصيغة المختصرة في الكتب المفتوحة.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
