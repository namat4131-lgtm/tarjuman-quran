import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Copy,
  Check,
  GitBranch,
  AlignRight,
  BookOpen,
  FileText,
  Share2,
  Send,
  MessageCircle,
  Palette,
  Info,
  Eye,
  EyeOff,
  UserCheck,
  Maximize2,
  X,
  Layers,
  ChevronUp,
  ChevronDown,
  Plus,
  Minus,
  Loader2
} from 'lucide-react';
import {
  classifyNarratorJarhTadil,
  HadithBookRecord,
  HadithRecord,
  IsnadChainRecord,
  JARH_TADIL_COLOR_META,
  JarhTadilGradeKey,
  NarratorRecord,
  TABAQAH_STYLE_META,
  TransmissionAuditionKind
} from '../data/hadithEncyclopediaTypes';
import {
  formatArabicHadithCount,
  formatArabicRouteCount,
  HADITH_ENCYCLOPEDIA_THEMES,
  HadithEncyclopediaCustomConfig,
  HadithEncyclopediaThemeSpec,
  NarratorHadithStats
} from '../data/hadithEncyclopediaThemes';
import { sanitizeHexColor } from '../data/appThemes';
import {
  buildSmoothBranchPath,
  computeBranchingTreeLayout,
  TreeRouteInput
} from '../utils/isnadTreeLayout';
import {
  ExportIsnadCardInput,
  ExportTreeEdge,
  ExportTreeNode,
  renderBrandedIsnadCardCanvas,
  shareOrDownloadIsnadCard
} from '../utils/isnadImageExporter';
import { Theme } from '../types';

export interface IsnadTreeDiagramProps {
  hadith: HadithRecord;
  narrators: Record<string, NarratorRecord>;
  books: Record<string, HadithBookRecord>;
  narratorStatsMap: Record<string, NarratorHadithStats>;
  encyclopediaTheme?: HadithEncyclopediaThemeSpec;
  customThemeConfig?: HadithEncyclopediaCustomConfig | null;
  theme: Theme;
  onSelectNarrator: (narratorId: string) => void;
  onSelectNarratorHadiths: (narratorId: string) => void;
  onSelectBook: (bookId: string) => void;
}

export interface ParsedIsnadNodeItem {
  name: string;
  roleKind: 'prophet' | 'sahabi' | 'narrator' | 'collector';
  subtitle: string;
  matchedNarrator?: NarratorRecord;
  gender?: 'male' | 'female';
  transmissionLabel?: string;
  auditionKind?: TransmissionAuditionKind;
}

export interface LiveParsedIsnadDiagramProps {
  hadithTitle: string;
  matnText: string;
  isnadText: string;
  bookTitleAr: string;
  collectorName: string;
  hadithNumber: string;
  nodes: ParsedIsnadNodeItem[];
  /** Optional additional documented routes detected from classical «ح» (تحويل الإسناد) markers */
  extraPaths?: ParsedIsnadNodeItem[][];
  narratorStatsMap?: Record<string, NarratorHadithStats>;
  encyclopediaTheme?: HadithEncyclopediaThemeSpec;
  customThemeConfig?: HadithEncyclopediaCustomConfig | null;
  theme: Theme;
  onSelectNarrator: (narratorId: string) => void;
  onSelectNarratorHadiths?: (narratorId: string) => void;
  onUnmatchedNarratorClick?: (name: string) => void;
}

type TreeViewMode = 'unified-tree' | 'connected-text';
type ColorSchemeMode = 'reliability' | 'tabaqah';

interface ReferenceCardTheme {
  bgLight: string;
  borderLight: string;
  titleLight: string;
  subLight: string;
  bgDark: string;
  borderDark: string;
  titleDark: string;
  subDark: string;
  accentHex: string;
  badge: string;
  isMudallis?: boolean;
  jarhLabel: string;
  jarhSolidHex: string;
  jarhBgLight: string;
  jarhBgDark: string;
  jarhBorderLight: string;
  jarhBorderDark: string;
  jarhTextLight: string;
  jarhTextDark: string;
  jarhFullDesc?: string;
}

interface UnifiedNode {
  key: string;
  kind: 'narrator' | 'book';
  id: string;
  label: string;
  subLabel: string;
  deathYear?: string;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cardTheme: ReferenceCardTheme;
  chainIds: string[];
  isRoot: boolean;
  isCollector: boolean;
  isPivot: boolean;
  isConvergence: boolean;
  isBranchPoint: boolean;
  hasChildren: boolean;
  isCollapsed: boolean;
  hiddenDescendantCount: number;
  distinctHadithCount: number;
  totalChainCount: number;
  currentHadithRouteCount: number;
  isFemale?: boolean;
  isMotherOfBelievers?: boolean;
}

interface UnifiedEdge {
  key: string;
  fromKey: string;
  toKey: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  chainIds: string[];
  isToCollector: boolean;
}

const ROUTE_EDGE_PALETTE = ['#D97706', '#0F9B8E', '#2563EB', '#9333EA', '#C2410C', '#059669'];

function formatDeathYearChip(deathYear?: string): string | null {
  if (!deathYear) return null;
  const cleaned = deathYear.trim();
  if (!cleaned) return null;
  if (/^ت[\s\u0640]/.test(cleaned) || cleaned.startsWith('توفي')) return cleaned;
  return `ت ${cleaned}`;
}

const CONTINUITY_LABELS: Record<
  IsnadChainRecord['continuityType'],
  { label: string; color: string }
> = {
  muttasil: { label: 'إسناد متصل', color: '#129E4B' },
  muallaq: { label: 'معلّق', color: '#1A6FD8' },
  munqati: { label: 'منقطع', color: '#DC2626' },
  mudal: { label: 'معضَل', color: '#D97706' },
  mursal: { label: 'مرسَل', color: '#0F9B8E' }
};

function getCompactJarhBadgeLabel(
  key: JarhTadilGradeKey,
  isFemale?: boolean,
  hasRecord?: boolean
): string {
  switch (key) {
    case 'prophet':
      return 'مصدر الوحي ﷺ';
    case 'sahabi':
      return isFemale ? 'صحابية' : 'صحابي';
    case 'thiqah-thabt':
      return 'ثقة ثبت';
    case 'thiqah':
      return 'ثقة';
    case 'saduq-thabt':
      return 'صدوق ثبت';
    case 'saduq':
      return 'صدوق';
    case 'maqbul-mastur':
      return 'مقبول / مستور';
    case 'layyin':
      return 'لين الحديث';
    case 'daif':
      return 'ضعيف';
    case 'daif-jiddan':
      return 'ضعيف جداً';
    case 'matruk':
      return 'متروك';
    case 'muttaham':
      return 'متهم بالكذب';
    case 'kadhdhab':
      return 'كذاب / وضاع';
    case 'mudallis':
      return 'مدلس';
    case 'majhul':
    default:
      return hasRecord ? 'مجهول الحال' : 'غير موثق بعد';
  }
}

function buildJarhThemeFields(
  key: JarhTadilGradeKey,
  isFemale?: boolean,
  hasRecord?: boolean
): Pick<
  ReferenceCardTheme,
  | 'jarhLabel'
  | 'jarhSolidHex'
  | 'jarhBgLight'
  | 'jarhBgDark'
  | 'jarhBorderLight'
  | 'jarhBorderDark'
  | 'jarhTextLight'
  | 'jarhTextDark'
  | 'jarhFullDesc'
> {
  const meta = JARH_TADIL_COLOR_META[key] || JARH_TADIL_COLOR_META.majhul;
  return {
    jarhLabel: getCompactJarhBadgeLabel(key, isFemale, hasRecord),
    jarhSolidHex: meta.solidHex,
    jarhBgLight: meta.bgLight,
    jarhBgDark: meta.bgDark,
    jarhBorderLight: meta.borderLight,
    jarhBorderDark: meta.borderDark,
    jarhTextLight: meta.textLight,
    jarhTextDark: meta.textDark,
    jarhFullDesc: `${meta.label} — ${meta.shortDesc}`
  };
}

function getReferenceCardTheme(
  rec: NarratorRecord | undefined,
  colorMode: ColorSchemeMode,
  isFemaleOverride?: boolean
): ReferenceCardTheme {
  const isFemale = Boolean(rec?.gender === 'female' || isFemaleOverride);
  const hasRecord = Boolean(rec?.id);

  if (!rec) {
    return {
      bgLight: '#F8F7F4',
      borderLight: '#A8A29E',
      titleLight: '#292524',
      subLight: '#57534E',
      bgDark: '#1E201F',
      borderDark: '#78716C',
      titleDark: '#F5F5F4',
      subDark: '#A8A29E',
      accentHex: '#78716C',
      badge: 'راوٍ في السند',
      ...buildJarhThemeFields('majhul', isFemale, false)
    };
  }

  if (rec.tabaqah === 'prophet') {
    return {
      bgLight: '#FFF4DE',
      borderLight: '#D97706',
      titleLight: '#6B3400',
      subLight: '#7A5424',
      bgDark: '#33220B',
      borderDark: '#E59824',
      titleDark: '#FFE8BF',
      subDark: '#E6C68C',
      accentHex: '#D97706',
      badge: 'مصدر الوحي ﷺ',
      ...buildJarhThemeFields('prophet')
    };
  }

  if (rec.tabaqah === 'sahabi') {
    return {
      bgLight: '#FFF9E6',
      borderLight: '#C98A00',
      titleLight: '#5C3900',
      subLight: '#6B5C42',
      bgDark: '#2C210A',
      borderDark: '#D99B16',
      titleDark: '#FDE8B6',
      subDark: '#D6C39A',
      accentHex: '#C98A00',
      badge: isFemale ? 'صحابية جليلة' : 'صحابي جليل',
      ...buildJarhThemeFields('sahabi', isFemale, true)
    };
  }

  const jt = classifyNarratorJarhTadil(rec);
  const meta = jt.spec || JARH_TADIL_COLOR_META.majhul;
  const jarhFields = buildJarhThemeFields(jt.primaryKey, isFemale, hasRecord);

  if (colorMode === 'tabaqah') {
    const m = TABAQAH_STYLE_META[rec.tabaqah] || TABAQAH_STYLE_META['atba-tabii'];
    return {
      bgLight: m.bgLight,
      borderLight: m.borderLight,
      titleLight: m.textLight,
      subLight: '#57534E',
      bgDark: m.bgDark,
      borderDark: m.borderDark,
      titleDark: m.textDark,
      subDark: '#CBD5E1',
      accentHex: m.accentHex,
      badge: m.label,
      isMudallis: jt.isMudallis,
      ...jarhFields
    };
  }

  return {
    bgLight: meta.bgLight,
    borderLight: meta.borderLight,
    titleLight: meta.textLight,
    subLight: '#4B5563',
    bgDark: meta.bgDark,
    borderDark: meta.borderDark,
    titleDark: meta.textDark,
    subDark: '#CBD5E1',
    accentHex: meta.solidHex,
    badge: meta.label,
    isMudallis: jt.isMudallis,
    ...jarhFields
  };
}

function getCollectorCardTheme(book?: HadithBookRecord): ReferenceCardTheme {
  const accent = book?.accentHex || '#0F9B8E';
  return {
    bgLight: '#FDEFF3',
    borderLight: accent,
    titleLight: '#6F1237',
    subLight: '#574B4F',
    bgDark: '#2E1420',
    borderDark: accent,
    titleDark: '#FFD5E5',
    subDark: '#CCA8B6',
    accentHex: accent,
    badge: 'المصنّف صاحب الكتاب',
    jarhLabel: 'المصنّف',
    jarhSolidHex: accent,
    jarhBgLight: '#FFF1F2',
    jarhBgDark: '#3B1526',
    jarhBorderLight: accent,
    jarhBorderDark: accent,
    jarhTextLight: '#6F1237',
    jarhTextDark: '#FFD5E5',
    jarhFullDesc: 'المصنّف صاحب الكتاب الحديثي'
  };
}

function applyCustomTreeCardTheme(
  base: ReferenceCardTheme,
  kind: 'prophet' | 'sahabi' | 'tabii' | 'atba' | 'other' | 'collector',
  customCfg?: HadithEncyclopediaCustomConfig | null
): ReferenceCardTheme {
  if (!customCfg || kind === 'prophet') return base;
  const c = customCfg.colors;
  const bgMap: Record<'sahabi' | 'tabii' | 'atba' | 'other' | 'collector', string> = {
    sahabi: sanitizeHexColor(c.sahabiCardBg),
    tabii: sanitizeHexColor(c.tabiiCardBg),
    atba: sanitizeHexColor(c.atbaCardBg),
    other: sanitizeHexColor(c.otherNarratorCardBg),
    collector: sanitizeHexColor(c.collectorCardBg)
  };
  const bg = bgMap[kind];
  const border = sanitizeHexColor(c.cardBorder);
  const title = sanitizeHexColor(c.narratorNameColor);
  const sub = sanitizeHexColor(c.subHeadingColor);
  const accent = sanitizeHexColor(c.edgeLineColor);
  return {
    ...base,
    bgLight: bg,
    bgDark: bg,
    borderLight: border,
    borderDark: border,
    titleLight: title,
    titleDark: title,
    subLight: sub,
    subDark: sub,
    accentHex: accent
  };
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printHtmlViaHiddenIframe(htmlDoc: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(htmlDoc);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1200);
      }
    }, 350);
  }
}

// =============================================================================
// 1. UNIFIED MULTI-PATH TOP-TO-BOTTOM LAYERED ISNAD TREE DIAGRAM
// =============================================================================
export const IsnadTreeDiagram: React.FC<IsnadTreeDiagramProps> = ({
  hadith,
  narrators,
  books,
  narratorStatsMap,
  encyclopediaTheme = HADITH_ENCYCLOPEDIA_THEMES.emerald,
  customThemeConfig = null,
  theme,
  onSelectNarrator,
  onSelectNarratorHadiths,
  onSelectBook
}) => {
  const isDark = theme === 'dark';
  const [viewMode, setViewMode] = useState<TreeViewMode>('unified-tree');
  const [colorMode, setColorMode] = useState<ColorSchemeMode>('tabaqah');
  const [showNarratorDetails, setShowNarratorDetails] = useState<boolean>(true);
  const [hideSubRoutes, setHideSubRoutes] = useState<boolean>(false);
  /** Optional route focus highlight — keeps ALL routes visible in the single unified tree while illuminating the chosen route & showing its full Isnad details */
  const [focusedChainId, setFocusedChainId] = useState<string | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(() => new Set());
  const [zoom, setZoom] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportBusyMode, setExportBusyMode] = useState<'share' | 'download' | 'pdf' | null>(null);
  const [exportNotice, setExportNotice] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  const isExporting = exportBusyMode !== null;

  useEffect(() => {
    setCollapsedKeys(new Set());
    setFocusedChainId(null);
  }, [hadith.id]);

  const toggleCollapseNode = (nodeKey: string) => {
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(nodeKey)) next.delete(nodeKey);
      else next.add(nodeKey);
      return next;
    });
  };

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false
  });

  const companion = narrators[hadith.companionId];
  const primaryBook = books[hadith.primaryBookId];

  const focusedChain = useMemo(
    () => (focusedChainId ? hadith.chains.find((c) => c.id === focusedChainId) || null : null),
    [focusedChainId, hadith.chains]
  );

  // Build ONE true branching top-to-bottom tree/DAG across ALL authentic routes
  const unifiedLayout = useMemo(() => {
    const allChains =
      hideSubRoutes && hadith.chains.length > 1 ? [hadith.chains[0]] : hadith.chains;

    const bookHadithNumbers = new Map<string, string[]>();
    allChains.forEach((chain) => {
      const bookKey = `b:${chain.bookId}`;
      if (!bookHadithNumbers.has(bookKey)) bookHadithNumbers.set(bookKey, []);
      if (chain.hadithNumber && !bookHadithNumbers.get(bookKey)!.includes(chain.hadithNumber)) {
        bookHadithNumbers.get(bookKey)!.push(chain.hadithNumber);
      }
    });

    interface CuratedPayload {
      kind: 'narrator' | 'book';
      id: string;
    }

    const routes: TreeRouteInput<CuratedPayload>[] = allChains.map((chain, chainIdx) => {
      const ids = chain.narratorIds.length > 0 ? chain.narratorIds : ['prophet-muhammad'];
      const normalizedIds = ids[0] === 'prophet-muhammad' ? ids : ['prophet-muhammad', ...ids];
      return {
        routeId: chain.id,
        routeIndex: chainIdx,
        nodes: [
          ...normalizedIds.map((nid, i) => ({
            baseKey: `n:${nid}`,
            isRoot: i === 0 || nid === 'prophet-muhammad',
            isCollector: false,
            data: { kind: 'narrator' as const, id: nid }
          })),
          {
            baseKey: `b:${chain.bookId}`,
            isRoot: false,
            isCollector: true,
            data: { kind: 'book' as const, id: chain.bookId }
          }
        ]
      };
    });

    const layout = computeBranchingTreeLayout<CuratedPayload>(routes, {
      multiColNodeWidth: 256,
      singleColNodeWidth: 320,
      baseNodeHeight: showNarratorDetails ? 90 : 66,
      extraRowHeight: 22,
      colGap: 22,
      rowGap: 42,
      padX: 28,
      padY: 24,
      minCanvasWidth: 340,
      collectorMergeMaxDepthDiff: 1,
      collapsedKeys,
      needsExtraHeight: (_data, meta) => !meta.isRoot && !meta.isCollector
    });

    const nodes: UnifiedNode[] = layout.nodes.map((pn) => {
      if (pn.data.kind === 'narrator') {
        const nid = pn.data.id;
        const rec = narrators[nid];
        const isProphet = nid === 'prophet-muhammad';
        const baseCardTheme = getReferenceCardTheme(
          rec || (isProphet ? ({ tabaqah: 'prophet' } as NarratorRecord) : undefined),
          colorMode
        );
        const customKind = isProphet
          ? 'prophet'
          : rec?.tabaqah === 'sahabi'
          ? 'sahabi'
          : rec?.tabaqah === 'tabii'
          ? 'tabii'
          : rec?.tabaqah === 'atba-tabii'
          ? 'atba'
          : 'other';
        const cTheme = applyCustomTreeCardTheme(baseCardTheme, customKind, customThemeConfig);
        const stats = narratorStatsMap[nid];

        return {
          key: pn.key,
          kind: 'narrator',
          id: nid,
          label: isProphet ? 'النبي محمد ﷺ' : rec?.shortName || nid,
          subLabel: isProphet ? 'مصدر الوحي ﷺ' : rec?.tabaqahLabel || cTheme.badge,
          deathYear: isProphet ? undefined : rec?.deathYear,
          row: pn.row,
          x: pn.x,
          y: pn.y,
          width: pn.width,
          height: pn.height,
          cardTheme: cTheme,
          chainIds: pn.routeIds,
          isRoot: pn.isRoot || isProphet,
          isCollector: false,
          isPivot: pn.isPivot && !isProphet,
          isConvergence: pn.isConvergence,
          isBranchPoint: pn.isBranchPoint,
          hasChildren: pn.hasChildren,
          isCollapsed: pn.isCollapsed,
          hiddenDescendantCount: pn.hiddenDescendantCount,
          distinctHadithCount: stats?.distinctHadithCount || 1,
          totalChainCount: stats?.totalChainCount || pn.routeIds.length,
          currentHadithRouteCount: pn.routeIds.length,
          isFemale: rec?.gender === 'female',
          isMotherOfBelievers: Boolean(rec?.isMotherOfBelievers)
        };
      }

      const bid = pn.data.id;
      const book = books[bid];
      const nums = bookHadithNumbers.get(`b:${bid}`) || [];
      const cTheme = applyCustomTreeCardTheme(
        getCollectorCardTheme(book),
        'collector',
        customThemeConfig
      );

      return {
        key: pn.key,
        kind: 'book',
        id: bid,
        label: book?.shortCollectorName || bid,
        subLabel: book
          ? `${book.bookTitle.split('(')[0].trim()}${nums.length ? ` · ${nums.slice(0, 2).join('، ')}` : ''}`
          : nums.join('، '),
        row: pn.row,
        x: pn.x,
        y: pn.y,
        width: pn.width,
        height: pn.height,
        cardTheme: cTheme,
        chainIds: pn.routeIds,
        isRoot: false,
        isCollector: true,
        isPivot: false,
        isConvergence: pn.isConvergence,
        isBranchPoint: false,
        hasChildren: false,
        isCollapsed: false,
        hiddenDescendantCount: 0,
        distinctHadithCount: 0,
        totalChainCount: pn.routeIds.length,
        currentHadithRouteCount: pn.routeIds.length
      };
    });

    const nodeByKey = new Map(nodes.map((n) => [n.key, n]));

    const edges: UnifiedEdge[] = layout.edges.map((pe) => {
      const toNode = nodeByKey.get(pe.toKey);
      const primaryRouteIdx = pe.firstRouteIndex;
      const edgeColor = customThemeConfig
        ? sanitizeHexColor(customThemeConfig.colors.edgeLineColor)
        : pe.isToCollector && toNode
        ? toNode.cardTheme.accentHex
        : pe.routeIds.length > 1
        ? '#D97706'
        : ROUTE_EDGE_PALETTE[primaryRouteIdx % ROUTE_EDGE_PALETTE.length];

      return {
        key: pe.key,
        fromKey: pe.fromKey,
        toKey: pe.toKey,
        fromX: pe.fromX,
        fromY: pe.fromY,
        toX: pe.toX,
        toY: pe.toY,
        color: edgeColor,
        chainIds: pe.routeIds,
        isToCollector: pe.isToCollector
      };
    });

    return {
      nodes,
      edges,
      totalWidth: layout.totalWidth,
      totalHeight: layout.totalHeight,
      collapsibleKeysAtDepth1: layout.collapsibleKeysAtDepth1,
      totalLevels: layout.totalLevels
    };
  }, [
    hadith.chains,
    narrators,
    books,
    narratorStatsMap,
    colorMode,
    showNarratorDetails,
    hideSubRoutes,
    customThemeConfig,
    collapsedKeys
  ]);

  // Center the root horizontally when the tree is wider than the viewport
  useEffect(() => {
    const el = scrollViewportRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = Math.max(0, Math.round((el.scrollWidth - el.clientWidth) / 2));
    }
  }, [unifiedLayout.totalWidth, hadith.id, zoom]);

  // Fit-to-width helper for mobile & tablet screens
  const handleFitToScreen = () => {
    const el = scrollViewportRef.current;
    if (!el) return;
    const availW = Math.max(280, el.clientWidth - 24);
    const fitZoom = Math.min(1.05, Math.max(0.52, Number((availW / unifiedLayout.totalWidth).toFixed(2))));
    setZoom(fitZoom);
  };

  // Dual-axis pan via mouse drag (supports both horizontal & vertical movement when zoomed or wide)
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;
    const el = scrollViewportRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !scrollViewportRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragStateRef.current.moved = true;
    scrollViewportRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx * 1.15;
    scrollViewportRef.current.scrollTop = dragStateRef.current.scrollTop - dy * 1.15;
  };

  const stopDragging = () => {
    dragStateRef.current.active = false;
  };

  const handleCopyText = (text: string, id: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const showNotice = (text: string, kind: 'success' | 'error' = 'success') => {
    setExportNotice({ text, kind });
    setTimeout(() => setExportNotice(null), 4200);
  };

  /**
   * Builds the FULL uncollapsed export payload from the exact same tidy-tree layout engine
   * so exported PNGs always include EVERY route and EVERY node regardless of on-screen zoom or collapse state.
   */
  const buildFullExportInput = (): ExportIsnadCardInput => {
    const allChains = hadith.chains;
    const bookHadithNumbers = new Map<string, string[]>();
    allChains.forEach((chain) => {
      const bookKey = `b:${chain.bookId}`;
      if (!bookHadithNumbers.has(bookKey)) bookHadithNumbers.set(bookKey, []);
      if (chain.hadithNumber && !bookHadithNumbers.get(bookKey)!.includes(chain.hadithNumber)) {
        bookHadithNumbers.get(bookKey)!.push(chain.hadithNumber);
      }
    });

    interface CuratedPayload {
      kind: 'narrator' | 'book';
      id: string;
    }

    const routes: TreeRouteInput<CuratedPayload>[] = allChains.map((chain, chainIdx) => {
      const ids = chain.narratorIds.length > 0 ? chain.narratorIds : ['prophet-muhammad'];
      const normalizedIds = ids[0] === 'prophet-muhammad' ? ids : ['prophet-muhammad', ...ids];
      return {
        routeId: chain.id,
        routeIndex: chainIdx,
        nodes: [
          ...normalizedIds.map((nid, i) => ({
            baseKey: `n:${nid}`,
            isRoot: i === 0 || nid === 'prophet-muhammad',
            isCollector: false,
            data: { kind: 'narrator' as const, id: nid }
          })),
          {
            baseKey: `b:${chain.bookId}`,
            isRoot: false,
            isCollector: true,
            data: { kind: 'book' as const, id: chain.bookId }
          }
        ]
      };
    });

    const fullLayout = computeBranchingTreeLayout<CuratedPayload>(routes, {
      multiColNodeWidth: 256,
      singleColNodeWidth: 320,
      baseNodeHeight: 90,
      extraRowHeight: 22,
      colGap: 22,
      rowGap: 42,
      padX: 28,
      padY: 24,
      minCanvasWidth: 360,
      collectorMergeMaxDepthDiff: 1,
      collapsedKeys: new Set<string>(),
      needsExtraHeight: (_data, meta) => !meta.isRoot && !meta.isCollector
    });

    const exportNodes: ExportTreeNode[] = fullLayout.nodes.map((pn) => {
      if (pn.data.kind === 'narrator') {
        const nid = pn.data.id;
        const rec = narrators[nid];
        const isProphet = nid === 'prophet-muhammad';
        const cTheme = getReferenceCardTheme(
          rec || (isProphet ? ({ tabaqah: 'prophet' } as NarratorRecord) : undefined),
          colorMode
        );
        const stats = narratorStatsMap[nid];
        const isFemale = rec?.gender === 'female';
        const femaleLabel = isFemale
          ? rec?.isMotherOfBelievers
            ? 'أم المؤمنين'
            : cTheme.badge.includes('صحابي')
            ? 'صحابية'
            : 'راوية'
          : undefined;
        return {
          key: pn.key,
          x: pn.x,
          y: pn.y,
          width: pn.width,
          height: pn.height,
          title: isProphet ? 'النبي محمد ﷺ' : rec?.shortName || nid,
          subtitle: isProphet ? 'مصدر الوحي ﷺ' : rec?.tabaqahLabel || cTheme.badge,
          deathYear: isProphet ? undefined : rec?.deathYear,
          jarhLabel: cTheme.jarhLabel,
          jarhSolidHex: cTheme.jarhSolidHex,
          isMudallis: cTheme.isMudallis,
          isRoot: pn.isRoot || isProphet,
          isCollector: false,
          isPivot: pn.isPivot && !isProphet,
          isConvergence: pn.isConvergence,
          isBranchPoint: pn.isBranchPoint,
          isFemale,
          femaleLabel,
          countBadge: !isProphet ? formatArabicHadithCount(stats?.distinctHadithCount || 1) : undefined,
          accentHex: cTheme.accentHex
        };
      }

      const bid = pn.data.id;
      const book = books[bid];
      const nums = bookHadithNumbers.get(`b:${bid}`) || [];
      const cTheme = getCollectorCardTheme(book);
      return {
        key: pn.key,
        x: pn.x,
        y: pn.y,
        width: pn.width,
        height: pn.height,
        title: book?.shortCollectorName || bid,
        subtitle: book
          ? `${book.bookTitle.split('(')[0].trim()}${nums.length ? ` · ${nums.slice(0, 2).join('، ')}` : ''}`
          : nums.join('، '),
        jarhLabel: 'المصنّف',
        jarhSolidHex: cTheme.accentHex,
        isRoot: false,
        isCollector: true,
        isPivot: false,
        isConvergence: pn.isConvergence,
        isBranchPoint: false,
        accentHex: cTheme.accentHex
      };
    });

    const nodeMap = new Map(exportNodes.map((n) => [n.key, n]));
    const exportEdges: ExportTreeEdge[] = fullLayout.edges.map((pe) => {
      const toNode = nodeMap.get(pe.toKey);
      const edgeColor =
        pe.isToCollector && toNode
          ? toNode.accentHex
          : pe.routeIds.length > 1
          ? '#D99B26'
          : ROUTE_EDGE_PALETTE[pe.firstRouteIndex % ROUTE_EDGE_PALETTE.length];
      return {
        key: pe.key,
        fromX: pe.fromX,
        fromY: pe.fromY,
        toX: pe.toX,
        toY: pe.toY,
        color: edgeColor,
        isShared: pe.routeIds.length > 1,
        transmissionLabel: 'عن'
      };
    });

    return {
      hadithTitle: hadith.title,
      bookTitle: primaryBook?.bookTitle || '',
      hadithNumber: hadith.primaryHadithNumber,
      companionName: companion?.shortName,
      gradeLabel: hadith.gradeLabel,
      routeCountLabel: formatArabicRouteCount(hadith.chains.length),
      matnText: hadith.matn,
      showDetails: true,
      layoutWidth: fullLayout.totalWidth,
      layoutHeight: fullLayout.totalHeight,
      nodes: exportNodes,
      edges: exportEdges,
      fileSlug: hadith.id || hadith.title,
      isDark
    };
  };

  const handleShareOrDownloadPng = async (mode: 'share' | 'download') => {
    if (exportBusyMode !== null) return;
    setExportBusyMode(mode);
    setExportNotice(null);
    try {
      const input = buildFullExportInput();
      const outcome = await shareOrDownloadIsnadCard(
        input,
        mode,
        `شجرة إسناد الحديث الشريف — ${hadith.title}`,
        `شجرة إسناد حديث: ${hadith.title} (${primaryBook?.bookTitle || ''} ${hadith.primaryHadithNumber || ''}) — ترجمان القرآن`
      );
      if (outcome.status === 'shared') {
        showNotice('تمت مشاركة بطاقة شجرة الإسناد بنجاح.', 'success');
      } else if (outcome.status === 'downloaded') {
        showNotice('تم تنزيل بطاقة شجرة الإسناد بصيغة PNG عالية الدقة.', 'success');
      } else if (outcome.status === 'cancelled') {
        showNotice('أُلغيت المشاركة.', 'error');
      } else if (outcome.status === 'unsupported') {
        showNotice(
          outcome.message || 'المشاركة المباشرة بالملفات غير متاحة على هذا المتصفح.',
          'error'
        );
      } else {
        showNotice(outcome.message || 'تعذّر إنشاء صورة شجرة الإسناد حالياً.', 'error');
      }
    } catch {
      showNotice('تعذّر إنشاء صورة شجرة الإسناد حالياً.', 'error');
    } finally {
      setExportBusyMode(null);
    }
  };

  const handleExportPdf = async () => {
    if (exportBusyMode !== null) return;
    setExportBusyMode('pdf');
    try {
      const rendered = await renderBrandedIsnadCardCanvas(buildFullExportInput());
      const imgData = rendered ? rendered.canvas.toDataURL('image/png') : '';

      const chainsHtml = hadith.chains
        .map((ch, idx) => {
          const bk = books[ch.bookId];
          return `<div class="chain-box">
            <div class="chain-head">المسار ${idx + 1}: ${escapeHtml(bk?.bookTitle || ch.bookId)} (حديث ${escapeHtml(ch.hadithNumber)})</div>
            <p class="chain-text">${escapeHtml(ch.connectedText)}</p>
            <div class="chain-ruling">الحكم على هذا الإسناد: ${escapeHtml(ch.isnadRuling)} (${escapeHtml(ch.isnadRulingSource)})</div>
          </div>`;
        })
        .join('');

      const htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>شجرة الإسناد الجامعة - ${escapeHtml(hadith.title)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: "Cairo", "Tajawal", "Amiri", Arial, sans-serif; color: #1c1917; background: #ffffff; margin: 0; direction: rtl; }
  .header { border-bottom: 2px solid ${encyclopediaTheme.primary}; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { font-size: 18px; margin: 0 0 6px; color: ${encyclopediaTheme.primaryDark}; }
  .meta { font-size: 12px; color: #57534e; }
  .matn { background: #fbf8f1; border: 1px solid #d9c9a3; border-radius: 10px; padding: 12px 14px; font-size: 14.5px; line-height: 1.9; margin-bottom: 14px; font-weight: bold; }
  .tree-wrap { text-align: center; margin-bottom: 14px; }
  .tree-img { max-width: 100%; height: auto; border: 1px solid #e7e5e4; border-radius: 12px; }
  .chain-box { border: 1px solid #e7e5e4; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; page-break-inside: avoid; }
  .chain-head { font-size: 12px; font-weight: bold; color: ${encyclopediaTheme.primary}; margin-bottom: 4px; }
  .chain-text { font-size: 12px; line-height: 1.8; margin: 0 0 4px; }
  .chain-ruling { font-size: 11px; color: #44403c; }
  .footer { margin-top: 14px; font-size: 10px; color: #78716c; text-align: center; border-top: 1px solid #e7e5e4; padding-top: 8px; }
</style>
</head>
<body>
  <div class="header">
    <h1>شجرة الإسناد الجامعة: ${escapeHtml(hadith.title)}</h1>
    <div class="meta">الصحابي: ${escapeHtml(companion?.fullName || '')} | المصدر الأساسي: ${escapeHtml(primaryBook?.bookTitle || '')} (حديث ${escapeHtml(hadith.primaryHadithNumber)}) | الدرجة: ${escapeHtml(hadith.gradeLabel)}</div>
  </div>
  <div class="matn">«${escapeHtml(hadith.matn)}»</div>
  ${imgData ? `<div class="tree-wrap"><img class="tree-img" src="${imgData}" alt="شجرة الإسناد الجامعة" /></div>` : ''}
  ${chainsHtml}
  <div class="footer">ترجمان القرآن — موسوعة الحديث النبوي الشريف · turjumanquran-1448.ai.studio</div>
</body>
</html>`;

      printHtmlViaHiddenIframe(htmlDoc);
      showNotice('تم فتح نافذة حفظ PDF / الطباعة للشجرة الجامعة بجودة عالية.', 'success');
    } finally {
      setExportBusyMode(null);
    }
  };

  const buildShareSummaryText = () => {
    const chainLines = hadith.chains
      .slice(0, 4)
      .map((ch, idx) => {
        const bk = books[ch.bookId]?.shortCollectorName || ch.bookId;
        const seq = [
          ...ch.narratorIds.map((nid) =>
            nid === 'prophet-muhammad' ? 'النبي محمد ﷺ' : narrators[nid]?.shortName || nid
          ),
          bk
        ].join(' ↓ ');
        return `• المسار ${idx + 1} (${bk} - ${ch.hadithNumber}):\n${seq}`;
      })
      .join('\n\n');

    return `شجرة إسناد حديث: ${hadith.title}\n«${hadith.matn}»\nالمصدر: ${primaryBook?.bookTitle || ''} (${hadith.primaryHadithNumber})\nالدرجة: ${hadith.gradeLabel}\n\nالطرق والأسانيد (من النبي ﷺ إلى المصنّفين):\n${chainLines}\n\nمن موسوعة الحديث النبوي — ترجمان القرآن\nturjumanquran-1448.ai.studio`;
  };

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(buildShareSummaryText())}`,
    [hadith, narrators, books]
  );

  const telegramHref = useMemo(() => {
    const text = buildShareSummaryText();
    const url = typeof window !== 'undefined' ? window.location.href : '';
    return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  }, [hadith, narrators, books]);

  const scaledW = Math.round(unifiedLayout.totalWidth * zoom);
  const scaledH = Math.round(unifiedLayout.totalHeight * zoom);

  if (!hadith.chains || hadith.chains.length === 0) {
    return (
      <div
        className="rounded-2xl border p-6 text-center space-y-2"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
        dir="rtl"
      >
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl mx-auto opacity-80" style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary-color)' }}>
          <GitBranch className="w-5 h-5" />
        </div>
        <p className="text-sm sm:text-base font-black">
          بيانات الإسناد غير متوفرة في المصادر المرتبطة حالياً
        </p>
        <p className="text-xs opacity-75 max-w-md mx-auto leading-relaxed">
          لا تُضاف أسماء رواة أو أسانيد افتراضية في الموسوعة حفاظاً على الأمانة العلمية؛ وتُعرض
          الشجرة التفاعلية فور توثيق السند الكامل من مصادره الأصلية.
        </p>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-colors"
      style={{
        backgroundColor: 'var(--he-surface)',
        borderColor: 'var(--he-border)'
      }}
      dir="rtl"
    >
      {/* Active Theme Header */}
      <div
        className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[#F8F5EE]"
        style={{
          background: `linear-gradient(to left, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0"
            style={{ color: encyclopediaTheme.goldSoft }}
          >
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-black leading-snug">
              شجرة الإسناد الجامعة — {companion?.shortName || 'طرق الحديث'}
            </h4>
            <p className="text-[11px] sm:text-xs font-medium opacity-90 mt-0.5" style={{ color: encyclopediaTheme.goldSoft }}>
              مخطط عمودي واحد يجمع جميع الطرق ونقاط الالتقاء من النبي ﷺ حتى المصنّفين · اضغط على الراوي للترجمة أو على العداد لأحاديثه أو على المسار لعرض سنده
            </p>
          </div>
        </div>
        <div
          className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-black/25 tabular-nums"
          style={{ color: encyclopediaTheme.goldSoft }}
        >
          {formatArabicRouteCount(hadith.chains.length)} في مخطط واحد
        </div>
      </div>

      {/* Controls Bar */}
      <div
        className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
      >
        {/* View Mode Switcher (Strictly Unified Vertical Tree OR Connected Text) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('unified-tree')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'unified-tree'
                ? 'text-white'
                : isDark
                ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
            style={
              viewMode === 'unified-tree'
                ? { backgroundColor: encyclopediaTheme.primary }
                : undefined
            }
          >
            <Layers className="w-3.5 h-3.5" />
            <span>الشجرة العمودية الجامعة</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('connected-text')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'connected-text'
                ? 'text-white'
                : isDark
                ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
            style={
              viewMode === 'connected-text'
                ? { backgroundColor: encyclopediaTheme.primaryDark }
                : undefined
            }
          >
            <AlignRight className="w-3.5 h-3.5" />
            <span>النص المتصل</span>
          </button>
        </div>

        {/* Display, Zoom & Fit Controls */}
        {viewMode === 'unified-tree' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowNarratorDetails((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1.5 ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {showNarratorDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showNarratorDetails ? 'إخفاء الطبقات' : 'إظهار الطبقات'}</span>
            </button>

            <button
              type="button"
              onClick={() => setColorMode((m) => (m === 'reliability' ? 'tabaqah' : 'reliability'))}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1.5 ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{colorMode === 'reliability' ? 'تلوين: حال الراوي' : 'تلوين: الطبقة'}</span>
            </button>

            {hadith.chains.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setHideSubRoutes((v) => !v);
                  setFocusedChainId(null);
                }}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>{hideSubRoutes ? 'إظهار جميع الطرق' : 'إخفاء الطرق الفرعية'}</span>
              </button>
            )}

            {unifiedLayout.collapsibleKeysAtDepth1.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (collapsedKeys.size > 0) {
                    setCollapsedKeys(new Set());
                  } else {
                    setCollapsedKeys(new Set(unifiedLayout.collapsibleKeysAtDepth1));
                  }
                }}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
                title={collapsedKeys.size > 0 ? 'توسيع جميع الفروع المطوية' : 'طيّ الفروع الفرعية'}
              >
                {collapsedKeys.size > 0 ? (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>توسيع الكل</span>
                  </>
                ) : (
                  <>
                    <Minus className="w-3.5 h-3.5" />
                    <span>طيّ الكل</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (scrollViewportRef.current) {
                  const availW = Math.max(300, scrollViewportRef.current.clientWidth - 40);
                  const availH = Math.max(260, scrollViewportRef.current.clientHeight - 36);
                  const fitW = availW / unifiedLayout.totalWidth;
                  const fitH = availH / unifiedLayout.totalHeight;
                  const fit = Math.max(0.45, Math.min(1, Number(Math.min(fitW, fitH).toFixed(2))));
                  setZoom(fit);
                  scrollViewportRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
                } else {
                  handleFitToScreen();
                }
              }}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
              title="ملاءمة العرض"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>ملاءمة العرض</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setFocusedChainId(null);
                setHideSubRoutes(false);
                setCollapsedKeys(new Set());
                if (scrollViewportRef.current) {
                  scrollViewportRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
                }
              }}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
              title="إعادة ترتيب الشجرة وضبط التمركز والحجم"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
              title="تصغير المخطط"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono tabular-nums px-1 opacity-75">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                isDark
                  ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
              title="تكبير المخطط"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Branded Card Share & Download Bar (Always exports FULL uncollapsed 2x PNG with Turjuman Al-Quran footer stamp) */}
      <div
        className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--he-surface)',
          borderColor: 'var(--he-border)'
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="isnad-share-image-btn"
            onClick={() => handleShareOrDownloadPng('share')}
            disabled={isExporting}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white hover:opacity-95 disabled:opacity-60 transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`,
              border: `1px solid ${encyclopediaTheme.gold}88`
            }}
          >
            {exportBusyMode === 'share' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: encyclopediaTheme.goldSoft }} />
            ) : (
              <Share2 className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.goldSoft }} />
            )}
            <span>{exportBusyMode === 'share' ? 'جارٍ تجهيز صورة الشجرة...' : 'مشاركة الشجرة كصورة'}</span>
          </button>

          <button
            type="button"
            data-testid="isnad-download-image-btn"
            onClick={() => handleShareOrDownloadPng('download')}
            disabled={isExporting}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border disabled:opacity-60 transition-all flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-amber-500/12 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
                : 'bg-amber-50 border-amber-400/70 text-amber-950 hover:bg-amber-100/80'
            }`}
          >
            {exportBusyMode === 'download' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exportBusyMode === 'download' ? 'جارٍ تجهيز صورة الشجرة...' : 'تنزيل الصورة'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border disabled:opacity-60 flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-neutral-100 hover:bg-white/10'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.gold }} />
            <span>تصدير PDF</span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#128C7E]/15 text-[#0B6B60] dark:text-[#6EE7B7] hover:bg-[#128C7E]/25 flex items-center gap-1"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>واتساب</span>
          </a>

          <a
            href={telegramHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#0088CC]/15 text-[#006AA3] dark:text-[#7DD3FC] hover:bg-[#0088CC]/25 flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" />
            <span>تيليجرام</span>
          </a>
        </div>

        {exportNotice && (
          <span
            role="status"
            data-testid="isnad-export-notice"
            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
              exportNotice.kind === 'error'
                ? 'bg-rose-500/10 border-rose-500/35 text-rose-600 dark:text-rose-300'
                : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {exportNotice.text}
          </span>
        )}
      </div>

      {/* Route Highlight & Inspector Strip (Highlight any route INSIDE the unified tree — never splits tree!) */}
      {hadith.chains.length > 0 && (
        <div
          className="px-4 py-2.5 border-b flex items-center gap-2 overflow-x-auto"
          style={{
            backgroundColor: 'var(--he-surface-alt)',
            borderColor: 'var(--he-border)'
          }}
        >
          <span className="text-[11px] font-extrabold opacity-75 whitespace-nowrap">
            استعراض المسارات:
          </span>
          <button
            type="button"
            onClick={() => setFocusedChainId(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
              focusedChainId === null
                ? 'text-white'
                : isDark
                ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
            style={
              focusedChainId === null
                ? { backgroundColor: encyclopediaTheme.primary }
                : undefined
            }
          >
            كل المسارات ({hadith.chains.length})
          </button>

          {hadith.chains.map((ch, idx) => {
            const bk = books[ch.bookId];
            const routeColor = ROUTE_EDGE_PALETTE[idx % ROUTE_EDGE_PALETTE.length];
            const isSelected = focusedChainId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setFocusedChainId(isSelected ? null : ch.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all flex items-center gap-1.5 border ${
                  isSelected
                    ? 'text-white border-transparent'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
                style={isSelected ? { backgroundColor: routeColor } : undefined}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? '#FFFFFF' : routeColor }}
                />
                <span>
                  المسار {idx + 1}: {bk?.shortCollectorName || ch.bookId} ({ch.hadithNumber})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: SINGLE UNIFIED TOP-TO-BOTTOM MULTI-PATH LAYERED TREE      */}
      {/* ================================================================= */}
      {viewMode === 'unified-tree' && (
        <div className="relative">
          {/* Interactive Pannable / Zoomable Tree Viewport (dir=ltr for reliable cross-browser pan/scroll; cards keep native dir=rtl) */}
          <div
            ref={scrollViewportRef}
            dir="ltr"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
            className={`w-full max-h-[78vh] overflow-auto select-none cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y ${
              isDark ? 'bg-[#101312]' : 'bg-[#FDFBF7]'
            }`}
          >
            <div
              className="mx-auto py-2 px-2"
              style={{
                width: `${Math.max(scaledW + 16, 320)}px`,
                minHeight: `${scaledH + 20}px`
              }}
            >
              <div
                className="relative mx-auto"
                style={{
                  width: `${scaledW}px`,
                  height: `${scaledH}px`
                }}
              >
                <div
                  className="absolute top-0 left-0 origin-top-left"
                  style={{
                    width: `${unifiedLayout.totalWidth}px`,
                    height: `${unifiedLayout.totalHeight}px`,
                    transform: `scale(${zoom})`
                  }}
                >
                  {/* SVG Smooth Curved Branching Edges (Clickable!) */}
                  <svg
                    width={unifiedLayout.totalWidth}
                    height={unifiedLayout.totalHeight}
                    className="absolute inset-0 overflow-visible"
                  >
                    {unifiedLayout.edges.map((edge) => {
                      const isDimmed =
                        focusedChainId !== null && !edge.chainIds.includes(focusedChainId);
                      const isHighlighted =
                        focusedChainId !== null && edge.chainIds.includes(focusedChainId);
                      const { d: pathD, midX, midY } = buildSmoothBranchPath(
                        edge.fromX,
                        edge.fromY,
                        edge.toX,
                        edge.toY
                      );
                      const strokeW = isHighlighted ? 3.4 : edge.chainIds.length > 1 ? 2.6 : 2.1;

                      return (
                        <g
                          key={edge.key}
                          className="cursor-pointer transition-opacity duration-200"
                          style={{ opacity: isDimmed ? 0.16 : 0.95 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (dragStateRef.current.moved) return;
                            const targetCid = edge.chainIds[0];
                            setFocusedChainId((prev) => (prev === targetCid ? null : targetCid));
                          }}
                        >
                          {/* Invisible generous hit area so tapping any branch path inspects that chain */}
                          <path d={pathD} fill="none" stroke="transparent" strokeWidth={18} />
                          <path
                            d={pathD}
                            fill="none"
                            stroke={edge.color}
                            strokeWidth={strokeW}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {/* Crisp Downward Arrowhead */}
                          <polygon
                            points={`${edge.toX},${edge.toY} ${edge.toX - 5},${edge.toY - 9.5} ${edge.toX + 5},${edge.toY - 9.5}`}
                            fill={
                              customThemeConfig
                                ? sanitizeHexColor(customThemeConfig.colors.arrowColor)
                                : edge.color
                            }
                          />
                          {/* Compact Transmission Particle («عن») placed cleanly at the curve midpoint */}
                          {edge.toY - edge.fromY >= 30 && (
                            <g className="pointer-events-none">
                              <rect
                                x={midX - 13}
                                y={midY - 8}
                                width={26}
                                height={16}
                                rx={7}
                                fill={isDark ? '#141716' : '#FFFFFF'}
                                stroke={edge.color}
                                strokeWidth={1.1}
                              />
                              <text
                                x={midX}
                                y={midY + 3.5}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="800"
                                fill={edge.color}
                              >
                                عن
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Compact Content-Fitted Narrator & Collector Cards */}
                  {unifiedLayout.nodes.map((node) => {
                    const isDimmed =
                      focusedChainId !== null && !node.chainIds.includes(focusedChainId);
                    const isHighlighted =
                      focusedChainId !== null && node.chainIds.includes(focusedChainId);
                    const isProphet = node.isRoot || (node.kind === 'narrator' && node.id === 'prophet-muhammad');
                    const isCollector = node.isCollector || node.kind === 'book';
                    const isPivot = node.isPivot && !isProphet && !isCollector;
                    const deathChip = formatDeathYearChip(node.deathYear);

                    let roleBadgeText: string | null = null;
                    if (isProphet) {
                      roleBadgeText = 'بداية السند';
                    } else if (isCollector) {
                      roleBadgeText = 'نهاية السند · المصنّف';
                    } else if (isPivot) {
                      roleBadgeText =
                        node.isConvergence && node.isBranchPoint
                          ? 'مدار الإسناد'
                          : 'راوٍ مشترك';
                    } else if (node.isBranchPoint) {
                      roleBadgeText = 'تفرّع';
                    }

                    const cardBorderColor = isProphet
                      ? '#E5A93C'
                      : isPivot
                      ? isDark
                        ? '#F5B94C'
                        : '#D97706'
                      : isDark
                      ? node.cardTheme.borderDark
                      : node.cardTheme.borderLight;

                    const cardBoxShadow = isHighlighted
                      ? `0 0 0 3px ${node.cardTheme.accentHex}55, 0 8px 18px rgba(0,0,0,0.18)`
                      : isProphet
                      ? '0 0 0 2.5px rgba(229,169,60,0.35), 0 6px 16px rgba(217,119,6,0.2)'
                      : isPivot
                      ? isDark
                        ? '0 0 0 2px rgba(245,185,76,0.28), 0 5px 14px rgba(0,0,0,0.4)'
                        : '0 0 0 2px rgba(217,119,6,0.22), 0 4px 12px rgba(180,83,9,0.12)'
                      : isDark
                      ? '0 3px 10px rgba(0, 0, 0, 0.35)'
                      : '0 3px 8px rgba(28, 25, 23, 0.06)';

                    return (
                      <div
                        key={node.key}
                        dir="rtl"
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (dragStateRef.current.moved) return;
                          if (node.kind === 'narrator') {
                            onSelectNarrator(node.id);
                          } else {
                            onSelectBook(node.id);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (node.kind === 'narrator') onSelectNarrator(node.id);
                            else onSelectBook(node.id);
                          }
                        }}
                        className="absolute rounded-2xl border-2 px-2.5 py-2 flex flex-col items-stretch justify-between text-right transition-all duration-150 hover:scale-[1.015] cursor-pointer focus:outline-none focus-visible:ring-2"
                        style={{
                          left: `${node.x}px`,
                          top: `${node.y}px`,
                          width: `${node.width}px`,
                          height: `${node.height}px`,
                          opacity: isDimmed
                            ? 0.22
                            : customThemeConfig
                            ? customThemeConfig.cardOpacity / 100
                            : 1,
                          backgroundColor: isDark ? node.cardTheme.bgDark : node.cardTheme.bgLight,
                          borderColor: cardBorderColor,
                          boxShadow: cardBoxShadow
                        }}
                        title={
                          node.kind === 'narrator'
                            ? isProphet
                              ? 'النبي محمد ﷺ — مصدر الوحي'
                              : `اضغط لفتح ترجمة ${node.label} — ${node.cardTheme.jarhFullDesc || node.cardTheme.jarhLabel}`
                            : `فتح مصنّف ${node.label}`
                        }
                      >
                        {/* Top: 2-line wrapped narrator name on right + Jarh/Role pill on left */}
                        <div className="w-full space-y-1 overflow-hidden">
                          <div className="flex items-start justify-between gap-1.5 w-full">
                            <div className="min-w-0 flex-1">
                              <span
                                data-arabic-exempt="true"
                                className="font-black text-[13px] leading-[1.32] line-clamp-2 block"
                                style={{
                                  color: isDark ? node.cardTheme.titleDark : node.cardTheme.titleLight
                                }}
                              >
                                {node.label}
                              </span>
                            </div>

                            <div className="flex flex-col items-end gap-0.5 shrink-0">
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-black leading-none whitespace-nowrap"
                                style={{
                                  backgroundColor: isDark
                                    ? node.cardTheme.jarhBgDark
                                    : node.cardTheme.jarhBgLight,
                                  borderColor: isDark
                                    ? node.cardTheme.jarhBorderDark
                                    : node.cardTheme.jarhBorderLight,
                                  color: isDark
                                    ? node.cardTheme.jarhTextDark
                                    : node.cardTheme.jarhTextLight
                                }}
                                title={node.cardTheme.jarhFullDesc || node.cardTheme.jarhLabel}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: node.cardTheme.jarhSolidHex }}
                                  aria-hidden="true"
                                />
                                <span>{node.cardTheme.jarhLabel}</span>
                              </span>
                              {node.cardTheme.isMudallis && (
                                <span
                                  className="inline-flex items-center gap-1 px-1 py-0.5 rounded-md border text-[8.5px] font-black leading-none whitespace-nowrap"
                                  style={{
                                    backgroundColor: isDark ? '#2E1065' : '#F3E8FF',
                                    borderColor: isDark ? '#C084FC' : '#7E22CE',
                                    color: isDark ? '#E9D5FF' : '#581C87'
                                  }}
                                  title="وصف عام بالتدليس — لا يُحكم به آلياً على الحديث وتُفحص صيغة الأداء في السند"
                                >
                                  <span>مدلس</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {showNarratorDetails && (
                            <div
                              className="text-[10.5px] font-semibold leading-tight flex flex-wrap items-center gap-x-1.5 gap-y-0.5 truncate"
                              style={{
                                color: isDark ? node.cardTheme.subDark : node.cardTheme.subLight
                              }}
                            >
                              <span className="truncate">{node.subLabel}</span>
                              {deathChip && (
                                <span
                                  data-arabic-exempt="true"
                                  className="shrink-0 font-bold opacity-90"
                                >
                                  · {deathChip}
                                </span>
                              )}
                              {roleBadgeText && (
                                <span
                                  className="shrink-0 inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-md"
                                  style={{
                                    backgroundColor: isPivot || isProphet
                                      ? isDark
                                        ? 'rgba(245,185,76,0.18)'
                                        : 'rgba(217,119,6,0.12)'
                                      : isDark
                                      ? 'rgba(15,155,142,0.18)'
                                      : 'rgba(15,155,142,0.1)',
                                    color: isPivot || isProphet
                                      ? isDark
                                        ? '#FCD34D'
                                        : '#92400E'
                                      : isDark
                                      ? '#5EEAD4'
                                      : '#0F766E'
                                  }}
                                >
                                  {isPivot && <GitBranch className="w-2.5 h-2.5" />}
                                  <span>{roleBadgeText}</span>
                                </span>
                              )}
                              {node.isFemale && (
                                <span
                                  className="shrink-0 text-[8.5px] font-black px-1 py-0.5 rounded border"
                                  style={{
                                    backgroundColor: isDark ? 'rgba(190, 24, 93, 0.25)' : '#FDF2F8',
                                    borderColor: isDark ? '#F472B6' : '#DB2777',
                                    color: isDark ? '#FBCFE8' : '#9D174D'
                                  }}
                                >
                                  {node.isMotherOfBelievers
                                    ? 'أم المؤمنين'
                                    : node.cardTheme.badge.includes('صحابي')
                                    ? 'صحابية'
                                    : 'راوية'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Compact Real Hadith Counter Badge inside Narrator Card */}
                        {node.kind === 'narrator' && !isProphet && (
                          <div className="flex justify-center pt-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (dragStateRef.current.moved) return;
                                onSelectNarratorHadiths(node.id);
                              }}
                              className="px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold leading-tight transition-colors hover:brightness-95 cursor-pointer flex items-center gap-1 max-w-full"
                              style={{
                                backgroundColor: isDark
                                  ? 'rgba(0, 0, 0, 0.32)'
                                  : 'rgba(255, 255, 255, 0.78)',
                                borderColor: isDark
                                  ? `${node.cardTheme.borderDark}66`
                                  : `${node.cardTheme.borderLight}66`,
                                color: isDark ? node.cardTheme.titleDark : node.cardTheme.titleLight
                              }}
                              title={`اضغط لعرض جميع الأحاديث المرتبطة بـ ${node.label} (${formatArabicHadithCount(node.distinctHadithCount)} · ${formatArabicRouteCount(node.totalChainCount)})`}
                            >
                              <BookOpen className="w-2.5 h-2.5 shrink-0 opacity-80" />
                              <span className="truncate">
                                {formatArabicHadithCount(node.distinctHadithCount)}
                              </span>
                              {node.totalChainCount > node.distinctHadithCount && (
                                <span className="opacity-70 text-[9px] shrink-0">
                                  · {node.totalChainCount} طرق
                                </span>
                              )}
                            </button>
                          </div>
                        )}

                        {/* Interactive Branch Collapse/Expand Toggle Pill at Bottom Edge */}
                        {node.hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCollapseNode(node.key);
                            }}
                            className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-10 h-5 px-2 rounded-full border text-[9.5px] font-black flex items-center gap-0.5 shadow-sm cursor-pointer transition-transform hover:scale-105 whitespace-nowrap"
                            style={
                              node.isCollapsed
                                ? {
                                    backgroundColor: encyclopediaTheme.primary,
                                    borderColor: encyclopediaTheme.gold,
                                    color: '#FFFFFF'
                                  }
                                : {
                                    backgroundColor: isDark ? '#1A1E1C' : '#FFFFFF',
                                    borderColor: isDark
                                      ? node.cardTheme.borderDark
                                      : node.cardTheme.borderLight,
                                    color: isDark
                                      ? node.cardTheme.titleDark
                                      : node.cardTheme.titleLight
                                  }
                            }
                            title={
                              node.isCollapsed
                                ? `فتح الفرع (${node.hiddenDescendantCount} مطوي)`
                                : 'طيّ هذا الفرع'
                            }
                          >
                            {node.isCollapsed ? (
                              <>
                                <Plus className="w-2.5 h-2.5" />
                                <span>فتح ({node.hiddenDescendantCount})</span>
                              </>
                            ) : (
                              <Minus className="w-2.5 h-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Focused Route Full-Isnad Inspector Drawer (Opens when user clicks any path/route!) */}
          {focusedChain && (
            <div
              className="px-4 sm:px-6 py-4 border-t space-y-3"
              style={{
                backgroundColor: 'var(--he-surface-alt)',
                borderColor: 'var(--he-border)'
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        ROUTE_EDGE_PALETTE[
                          Math.max(0, hadith.chains.findIndex((c) => c.id === focusedChain.id)) %
                            ROUTE_EDGE_PALETTE.length
                        ]
                    }}
                  />
                  <h5 className="text-xs sm:text-sm font-black" style={{ color: 'var(--he-accent)' }}>
                    استعراض السند الكامل للمسار المختار:{' '}
                    {books[focusedChain.bookId]?.bookTitle || focusedChain.bookId} (حديث{' '}
                    {focusedChain.hadithNumber})
                  </h5>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyText(focusedChain.connectedText, focusedChain.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-200'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}
                  >
                    {copiedId === focusedChain.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ السند</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusedChainId(null)}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-200'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}
                    title="إلغاء تحديد المسار"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="text-xs opacity-80">
                <strong>الكتاب والباب:</strong> {focusedChain.kitabAndBab} ·{' '}
                <strong>الجزء والصفحة:</strong> {focusedChain.volumeAndPage} ·{' '}
                <span
                  className="font-extrabold"
                  style={{ color: CONTINUITY_LABELS[focusedChain.continuityType].color }}
                >
                  {CONTINUITY_LABELS[focusedChain.continuityType].label}
                </span>
              </div>

              <div
                className="rounded-xl border p-3.5 text-xs sm:text-sm leading-[1.95] font-semibold"
                style={{
                  backgroundColor: 'var(--he-surface)',
                  borderColor: 'var(--he-border)'
                }}
              >
                {focusedChain.connectedText}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold opacity-75">تسلسل رواة المسار (من الأعلى للأسفل):</span>
                {focusedChain.narratorIds.map((nid, idx) => (
                  <React.Fragment key={`${focusedChain.id}-seq-${nid}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onSelectNarrator(nid)}
                      className={`px-2 py-0.5 rounded-lg font-bold border cursor-pointer hover:underline ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-neutral-100'
                          : 'bg-white border-stone-200 text-stone-800'
                      }`}
                    >
                      {nid === 'prophet-muhammad' ? 'النبي محمد ﷺ' : narrators[nid]?.shortName || nid}
                    </button>
                    {idx < focusedChain.narratorIds.length - 1 && (
                      <span className="opacity-60">←</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="text-xs leading-relaxed">
                <strong style={{ color: encyclopediaTheme.gold }}>الحكم على هذا الإسناد:</strong>{' '}
                {focusedChain.isnadRuling}{' '}
                <span className="opacity-70">({focusedChain.isnadRulingSource})</span>
              </div>
            </div>
          )}

          {/* Concise Scientific Note — Jarh wa Ta'dil colors & grades are shown directly beside each narrator */}
          <div
            className="px-4 py-2.5 border-t"
            style={{
              backgroundColor: 'var(--he-surface-alt)',
              borderColor: 'var(--he-border)'
            }}
          >
            <div className="flex items-start gap-1.5 text-[11px] opacity-80 leading-relaxed">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: encyclopediaTheme.gold }} />
              <span>
                صفة كل راوٍ ولون حكمه في الجرح والتعديل معروضة مباشرة أمام اسمه داخل الشجرة (وصفة «مدلس» باللون البنفسجي تُعرض كملاحظة مستقلة تُفحص معها صيغة الأداء ولا تُساوى بالضعف أو الكذب). والعداد داخل كل بطاقة يعرض العدد الحقيقي للأحاديث المستقلة.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: CONNECTED CLASSICAL ISNAD TEXT                            */}
      {/* ================================================================= */}
      {viewMode === 'connected-text' && (
        <div className="p-4 sm:p-6 space-y-4">
          {hadith.chains.map((ch, idx) => {
            const bk = books[ch.bookId];
            const cont = CONTINUITY_LABELS[ch.continuityType];
            return (
              <div
                key={ch.id}
                className="rounded-2xl border p-4 sm:p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--he-surface-alt)',
                  borderColor: 'var(--he-border)'
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4" style={{ color: 'var(--he-accent)' }} />
                    <span className="font-black text-sm">
                      المسار {idx + 1}: {bk?.bookTitle || ch.bookId} (حديث {ch.hadithNumber})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg"
                      style={{ backgroundColor: `${cont.color}18`, color: cont.color }}
                    >
                      {cont.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(ch.connectedText, ch.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-neutral-200'
                          : 'bg-white border-stone-200 text-stone-700'
                      }`}
                    >
                      {copiedId === ch.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ الإسناد</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-base font-semibold leading-[2]">
                  {ch.connectedText}
                </p>

                <div className="text-xs opacity-80 leading-relaxed pt-2 border-t border-current/10">
                  <strong>الحكم على هذا الإسناد:</strong> {ch.isnadRuling} ({ch.isnadRulingSource})
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// 2. LIVE OPEN-BOOK PARSED VERTICAL ISNAD DIAGRAM (For all 42,144 Live Hadiths)
// =============================================================================
export const LiveParsedIsnadDiagram: React.FC<LiveParsedIsnadDiagramProps> = ({
  hadithTitle,
  matnText,
  isnadText,
  bookTitleAr,
  collectorName,
  hadithNumber,
  nodes,
  extraPaths = [],
  narratorStatsMap = {},
  encyclopediaTheme = HADITH_ENCYCLOPEDIA_THEMES.emerald,
  customThemeConfig = null,
  theme,
  onSelectNarrator,
  onSelectNarratorHadiths,
  onUnmatchedNarratorClick
}) => {
  const isDark = theme === 'dark';
  const [zoom, setZoom] = useState(1);
  const [showDetails, setShowDetails] = useState(true);
  const [hideSubRoutes, setHideSubRoutes] = useState(false);
  /** null = show ALL routes highlighted together in one unified branching tree; number = highlight one route while keeping the full tree visible */
  const [focusedPathIdx, setFocusedPathIdx] = useState<number | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(() => new Set());
  const [liveExportBusyMode, setLiveExportBusyMode] = useState<'share' | 'download' | 'pdf' | null>(null);
  const [notice, setNotice] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isLiveExporting = liveExportBusyMode !== null;

  useEffect(() => {
    setCollapsedKeys(new Set());
    setFocusedPathIdx(null);
  }, [bookTitleAr, hadithNumber]);

  const toggleCollapseNode = (nodeKey: string) => {
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(nodeKey)) next.delete(nodeKey);
      else next.add(nodeKey);
      return next;
    });
  };
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false
  });

  const fullAllPaths = useMemo(
    () => (extraPaths.length > 0 ? [nodes, ...extraPaths] : [nodes]),
    [nodes, extraPaths]
  );

  const allPaths = useMemo(
    () => (hideSubRoutes && fullAllPaths.length > 1 ? [fullAllPaths[0]] : fullAllPaths),
    [fullAllPaths, hideSubRoutes]
  );

  const showToast = (text: string, kind: 'success' | 'error' = 'success') => {
    setNotice({ text, kind });
    setTimeout(() => setNotice(null), 4200);
  };

  /**
   * Multi-color layered styling by Tabaqah / depth:
   * Prophet ﷺ (Gold-Orange) -> Sahabi/Sahabiyah (Warm Amber) -> Tabi'i/Tabi'iyah (Emerald Green) ->
   * Atba' al-Tabi'in (Sky Royal Blue) -> Shaykhs (Teal) -> Collector (Burgundy/Rose).
   */
  const getNodeTheme = (
    item: ParsedIsnadNodeItem,
    idx: number,
    total: number
  ): ReferenceCardTheme => {
    if (item.roleKind === 'prophet') {
      return getReferenceCardTheme({ tabaqah: 'prophet' } as NarratorRecord, 'tabaqah');
    }
    if (item.roleKind === 'collector') {
      return applyCustomTreeCardTheme(getCollectorCardTheme(undefined), 'collector', customThemeConfig);
    }
    const tab = item.matchedNarrator?.tabaqah;
    const customKind: 'sahabi' | 'tabii' | 'atba' | 'other' =
      (item.roleKind === 'sahabi' || tab === 'sahabi') && idx <= 1
        ? 'sahabi'
        : tab === 'tabii' || idx === 2
        ? 'tabii'
        : tab === 'atba-tabii' || idx === 3
        ? 'atba'
        : 'other';

    const isFemale = item.matchedNarrator?.gender === 'female' || item.gender === 'female';

    if (item.matchedNarrator) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme(item.matchedNarrator, 'tabaqah', isFemale),
        customKind,
        customThemeConfig
      );
    }
    // Only style as Sahabi when explicitly identified as Sahabi — never fabricate tabaqah/identity for unmatched narrators
    if (item.roleKind === 'sahabi' && idx <= 1) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme({ tabaqah: 'sahabi' } as NarratorRecord, 'tabaqah', isFemale),
        'sahabi',
        customThemeConfig
      );
    }
    return applyCustomTreeCardTheme(
      {
        bgLight: '#F6F4EF',
        borderLight: '#8B7E6A',
        titleLight: '#2E261E',
        subLight: '#5F5548',
        bgDark: '#1F1C18',
        borderDark: '#8B7E6A',
        titleDark: '#F3EDE2',
        subDark: '#C2B7A6',
        accentHex: '#8B7E6A',
        badge: 'راوٍ في السند',
        ...buildJarhThemeFields('majhul', isFemale, false)
      },
      'other',
      customThemeConfig
    );
  };

  const resolveLiveNodeDisplayName = (item: ParsedIsnadNodeItem): string => {
    if (item.roleKind === 'prophet' || item.roleKind === 'collector') return item.name;
    const matchedShort = item.matchedNarrator?.shortName?.trim();
    if (!matchedShort) return item.name;
    const raw = (item.name || '').trim();
    const norm = raw
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
    const KINSHIP_TOKENS = new Set([
      'ابي',
      'ابيه',
      'ابيها',
      'امه',
      'امها',
      'اخيه',
      'اخي',
      'جده',
      'جدي',
      'عمه',
      'عمي',
      'خاله',
      'ابنه',
      'ابنته',
      'زوجته',
      'مولاه',
      'مولاها'
    ]);
    if (KINSHIP_TOKENS.has(norm)) {
      return matchedShort;
    }
    if (norm.split(' ').length === 1 && matchedShort.length > raw.length) {
      return matchedShort;
    }
    return item.name;
  };

  // Build ONE true branching top-to-bottom tree/DAG across ALL routes using Reingold-Tilford subtree columns
  const liveUnifiedLayout = useMemo(() => {
    if (!allPaths.length || !allPaths[0] || allPaths[0].length < 3) return null;

    interface LiveGraphNode {
      key: string;
      item: ParsedIsnadNodeItem;
      row: number;
      x: number;
      y: number;
      width: number;
      height: number;
      cardTheme: ReferenceCardTheme;
      pathIndices: number[];
      isRoot: boolean;
      isCollector: boolean;
      isPivot: boolean;
      isConvergence: boolean;
      isBranchPoint: boolean;
      hasChildren: boolean;
      isCollapsed: boolean;
      hiddenDescendantCount: number;
    }

    interface LiveGraphEdge {
      key: string;
      fromKey: string;
      toKey: string;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      color: string;
      pathIndices: number[];
      transmissionLabel: string;
      auditionKind?: TransmissionAuditionKind;
    }

    const normKeyPart = (s: string) =>
      s
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim();

    const makeNodeKey = (item: ParsedIsnadNodeItem) => {
      if (item.roleKind === 'prophet') return 'prophet';
      if (item.roleKind === 'collector') return `collector:${normKeyPart(item.name)}`;
      if (item.matchedNarrator) return `id:${item.matchedNarrator.id}`;
      return `raw:${normKeyPart(item.name)}`;
    };

    const routes: TreeRouteInput<ParsedIsnadNodeItem>[] = allPaths.map((pathNodes, pIdx) => ({
      routeId: String(pIdx),
      routeIndex: pIdx,
      nodes: pathNodes.map((item, depth) => ({
        baseKey: makeNodeKey(item),
        isRoot: item.roleKind === 'prophet' || depth === 0,
        isCollector: item.roleKind === 'collector',
        data: item,
        transmissionLabel: item.transmissionLabel,
        auditionKind: item.auditionKind
      }))
    }));

    const isLongChain = allPaths.some((p) => p.length >= 14);
    const layout = computeBranchingTreeLayout<ParsedIsnadNodeItem>(routes, {
      multiColNodeWidth: isLongChain ? 238 : 256,
      singleColNodeWidth: isLongChain ? 296 : 320,
      baseNodeHeight: isLongChain ? (showDetails ? 84 : 62) : showDetails ? 90 : 66,
      extraRowHeight: isLongChain ? 18 : 22,
      colGap: isLongChain ? 18 : 22,
      rowGap: isLongChain ? 32 : 42,
      padX: isLongChain ? 20 : 28,
      padY: isLongChain ? 18 : 24,
      minCanvasWidth: 340,
      collectorMergeMaxDepthDiff: 2,
      collapsedKeys,
      needsExtraHeight: (data) => {
        const it = data as ParsedIsnadNodeItem;
        return Boolean(it.matchedNarrator && narratorStatsMap[it.matchedNarrator.id] && onSelectNarratorHadiths);
      }
    });

    const layoutNodes: LiveGraphNode[] = layout.nodes.map((pn) => {
      const cTheme = getNodeTheme(pn.data, pn.row, layout.totalLevels);
      const isRootNode = pn.isRoot || pn.data.roleKind === 'prophet';
      const isCollectorNode = pn.isCollector || pn.data.roleKind === 'collector';
      return {
        key: pn.key,
        item: pn.data,
        row: pn.row,
        x: pn.x,
        y: pn.y,
        width: pn.width,
        height: pn.height,
        cardTheme: cTheme,
        pathIndices: pn.routeIndices,
        isRoot: isRootNode,
        isCollector: isCollectorNode,
        isPivot: pn.isPivot && !isRootNode && !isCollectorNode,
        isConvergence: pn.isConvergence,
        isBranchPoint: pn.isBranchPoint,
        hasChildren: pn.hasChildren,
        isCollapsed: pn.isCollapsed,
        hiddenDescendantCount: pn.hiddenDescendantCount
      };
    });

    const nodeByKey = new Map(layoutNodes.map((n) => [n.key, n]));

    const layoutEdges: LiveGraphEdge[] = layout.edges.map((pe) => {
      const toNode = nodeByKey.get(pe.toKey);
      const isToCollector = pe.isToCollector;
      const baseColor = isToCollector
        ? '#0F9B8E'
        : pe.routeIndices.length > 1
        ? '#D97706'
        : ROUTE_EDGE_PALETTE[pe.firstRouteIndex % ROUTE_EDGE_PALETTE.length];

      const edgeAuditionKind = (pe.auditionKind || toNode?.item.auditionKind) as
        | TransmissionAuditionKind
        | undefined;
      const edgeTransmissionLabel =
        pe.transmissionLabel || toNode?.item.transmissionLabel || 'عن';

      return {
        key: pe.key,
        fromKey: pe.fromKey,
        toKey: pe.toKey,
        fromX: pe.fromX,
        fromY: pe.fromY,
        toX: pe.toX,
        toY: pe.toY,
        color: customThemeConfig
          ? sanitizeHexColor(customThemeConfig.colors.edgeLineColor)
          : edgeAuditionKind === 'explicit-sima' && !isToCollector
          ? '#059669'
          : baseColor,
        pathIndices: pe.routeIndices,
        transmissionLabel: edgeTransmissionLabel,
        auditionKind: edgeAuditionKind
      };
    });

    return {
      nodes: layoutNodes,
      edges: layoutEdges,
      totalWidth: layout.totalWidth,
      totalHeight: layout.totalHeight,
      isMultiCol: layout.maxCols > 1,
      collapsibleKeysAtDepth1: layout.collapsibleKeysAtDepth1
    };
  }, [allPaths, showDetails, customThemeConfig, collapsedKeys, narratorStatsMap, onSelectNarratorHadiths]);

  // Center the root horizontally inside the scroll container when tree is wider than viewport
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !liveUnifiedLayout) return;
    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = Math.max(0, Math.round((el.scrollWidth - el.clientWidth) / 2));
    }
  }, [liveUnifiedLayout?.totalWidth, bookTitleAr, hadithNumber, zoom]);

  if (!nodes || nodes.length < 3 || !liveUnifiedLayout) {
    return (
      <div
        className="rounded-2xl border p-6 text-center space-y-2"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
        dir="rtl"
      >
        <p className="text-sm sm:text-base font-black">
          بيانات الإسناد غير متوفرة في المصادر المرتبطة حالياً
        </p>
      </div>
    );
  }

  const buildLiveFullExportInput = (): ExportIsnadCardInput => {
    const normKeyPart = (s: string) =>
      s
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim();

    const makeNodeKey = (item: ParsedIsnadNodeItem) => {
      if (item.roleKind === 'prophet') return 'prophet';
      if (item.roleKind === 'collector') return `collector:${normKeyPart(item.name)}`;
      if (item.matchedNarrator) return `id:${item.matchedNarrator.id}`;
      return `raw:${normKeyPart(item.name)}`;
    };

    const routes: TreeRouteInput<ParsedIsnadNodeItem>[] = fullAllPaths.map((pathNodes, pIdx) => ({
      routeId: String(pIdx),
      routeIndex: pIdx,
      nodes: pathNodes.map((item, depth) => ({
        baseKey: makeNodeKey(item),
        isRoot: item.roleKind === 'prophet' || depth === 0,
        isCollector: item.roleKind === 'collector',
        data: item,
        transmissionLabel: item.transmissionLabel,
        auditionKind: item.auditionKind
      }))
    }));

    const isLongChain = fullAllPaths.some((p) => p.length >= 14);
    const fullLayout = computeBranchingTreeLayout<ParsedIsnadNodeItem>(routes, {
      multiColNodeWidth: isLongChain ? 238 : 256,
      singleColNodeWidth: isLongChain ? 296 : 320,
      baseNodeHeight: isLongChain ? 84 : 90,
      extraRowHeight: isLongChain ? 18 : 22,
      colGap: isLongChain ? 18 : 22,
      rowGap: isLongChain ? 32 : 42,
      padX: isLongChain ? 20 : 28,
      padY: isLongChain ? 18 : 24,
      minCanvasWidth: 360,
      collectorMergeMaxDepthDiff: 2,
      collapsedKeys: new Set<string>(),
      needsExtraHeight: (data) => {
        const it = data as ParsedIsnadNodeItem;
        return Boolean(it.matchedNarrator && narratorStatsMap[it.matchedNarrator.id]);
      }
    });

    const exportNodes: ExportTreeNode[] = fullLayout.nodes.map((pn) => {
      const item = pn.data;
      const cTheme = getNodeTheme(item, pn.row, fullLayout.totalLevels);
      const stats = item.matchedNarrator ? narratorStatsMap[item.matchedNarrator.id] : undefined;
      const isRootNode = pn.isRoot || item.roleKind === 'prophet';
      const isCollectorNode = pn.isCollector || item.roleKind === 'collector';
      const isFemale = item.matchedNarrator?.gender === 'female' || item.gender === 'female';
      const femaleLabel = isFemale
        ? item.matchedNarrator?.isMotherOfBelievers
          ? 'أم المؤمنين'
          : item.roleKind === 'sahabi'
          ? 'صحابية'
          : 'راوية'
        : undefined;
      return {
        key: pn.key,
        x: pn.x,
        y: pn.y,
        width: pn.width,
        height: pn.height,
        title: resolveLiveNodeDisplayName(item),
        subtitle: item.subtitle,
        deathYear: item.matchedNarrator?.deathYear,
        jarhLabel: cTheme.jarhLabel,
        jarhSolidHex: cTheme.jarhSolidHex,
        isMudallis: cTheme.isMudallis,
        isRoot: isRootNode,
        isCollector: isCollectorNode,
        isPivot: pn.isPivot && !isRootNode && !isCollectorNode,
        isConvergence: pn.isConvergence,
        isBranchPoint: pn.isBranchPoint,
        isFemale,
        femaleLabel,
        countBadge: stats ? formatArabicHadithCount(stats.distinctHadithCount) : undefined,
        accentHex: cTheme.accentHex
      };
    });

    const nodeItemByKey = new Map(fullLayout.nodes.map((n) => [n.key, n.data]));
    const exportEdges: ExportTreeEdge[] = fullLayout.edges.map((pe) => {
      const toItem = nodeItemByKey.get(pe.toKey);
      const isExplicit = (pe.auditionKind || toItem?.auditionKind) === 'explicit-sima';
      const baseColor = pe.isToCollector
        ? '#0F9B8E'
        : pe.routeIndices.length > 1
        ? '#D99B26'
        : ROUTE_EDGE_PALETTE[pe.firstRouteIndex % ROUTE_EDGE_PALETTE.length];
      return {
        key: pe.key,
        fromX: pe.fromX,
        fromY: pe.fromY,
        toX: pe.toX,
        toY: pe.toY,
        color: isExplicit && !pe.isToCollector ? '#10B981' : baseColor,
        isShared: pe.routeIndices.length > 1,
        transmissionLabel: pe.transmissionLabel || toItem?.transmissionLabel || 'عن',
        isExplicitSima: isExplicit
      };
    });

    return {
      hadithTitle: hadithTitle || `${bookTitleAr} (${hadithNumber})`,
      bookTitle: bookTitleAr,
      hadithNumber,
      routeCountLabel: formatArabicRouteCount(fullAllPaths.length),
      matnText,
      showDetails: true,
      layoutWidth: fullLayout.totalWidth,
      layoutHeight: fullLayout.totalHeight,
      nodes: exportNodes,
      edges: exportEdges,
      fileSlug: `${bookTitleAr}-${hadithNumber}`
    };
  };

  const handleLiveShareOrDownloadPng = async (mode: 'share' | 'download') => {
    if (liveExportBusyMode !== null) return;
    setLiveExportBusyMode(mode);
    setNotice(null);
    try {
      const input = buildLiveFullExportInput();
      const outcome = await shareOrDownloadIsnadCard(
        input,
        mode,
        `شجرة إسناد الحديث الشريف — ${bookTitleAr} (${hadithNumber})`,
        `شجرة إسناد حديث: ${bookTitleAr} (${hadithNumber}) — ترجمان القرآن`
      );
      if (outcome.status === 'shared') {
        showToast('تمت مشاركة بطاقة شجرة الإسناد بنجاح.', 'success');
      } else if (outcome.status === 'downloaded') {
        showToast('تم تنزيل بطاقة شجرة الإسناد بصيغة PNG عالية الدقة.', 'success');
      } else if (outcome.status === 'cancelled') {
        showToast('أُلغيت المشاركة.', 'error');
      } else if (outcome.status === 'unsupported') {
        showToast(
          outcome.message || 'المشاركة المباشرة بالملفات غير متاحة على هذا المتصفح.',
          'error'
        );
      } else {
        showToast(outcome.message || 'تعذّر إنشاء صورة شجرة الإسناد حالياً.', 'error');
      }
    } catch {
      showToast('تعذّر إنشاء صورة شجرة الإسناد حالياً.', 'error');
    } finally {
      setLiveExportBusyMode(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (liveExportBusyMode !== null) return;
    setLiveExportBusyMode('pdf');
    try {
      const rendered = await renderBrandedIsnadCardCanvas(buildLiveFullExportInput());
      const imgData = rendered ? rendered.canvas.toDataURL('image/png') : '';
      const htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>شجرة الإسناد - ${escapeHtml(bookTitleAr)} (${escapeHtml(hadithNumber)})</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: "Cairo", "Tajawal", Arial, sans-serif; direction: rtl; color: #1c1917; margin: 0; }
  h1 { font-size: 18px; color: ${encyclopediaTheme.primaryDark}; margin: 0 0 6px; }
  .meta { font-size: 12px; color: #57534e; margin-bottom: 12px; }
  .matn { background: #fbf8f1; border: 1px solid #d9c9a3; border-radius: 10px; padding: 12px; font-size: 14px; line-height: 1.9; font-weight: bold; margin-bottom: 12px; }
  .isnad { background: #f4f7fa; border: 1px solid #dce4ee; border-radius: 10px; padding: 10px 12px; font-size: 12px; line-height: 1.85; margin-bottom: 14px; }
  .img-wrap { text-align: center; }
  img { max-width: 100%; height: auto; border: 1px solid #e7e5e4; border-radius: 12px; }
</style>
</head>
<body>
  <h1>${escapeHtml(bookTitleAr)} — حديث رقم ${escapeHtml(hadithNumber)}</h1>
  <div class="meta">${escapeHtml(collectorName)} · ${escapeHtml(hadithTitle)}</div>
  <div class="matn">${escapeHtml(matnText)}</div>
  <div class="isnad"><strong>نص الإسناد:</strong> ${escapeHtml(isnadText)}</div>
  ${imgData ? `<div class="img-wrap"><img src="${imgData}" alt="شجرة الإسناد" /></div>` : ''}
</body>
</html>`;
      printHtmlViaHiddenIframe(htmlDoc);
      showToast('تم فتح نافذة حفظ PDF / الطباعة بجودة عالية.', 'success');
    } finally {
      setLiveExportBusyMode(null);
    }
  };

  const handleFitWidth = () => {
    const el = scrollRef.current;
    if (!el) return;
    const availW = Math.max(280, el.clientWidth - 24);
    // Keep zoom >= 0.78 on long chains so Arabic narrator names stay legible on mobile screens
    const fit = Math.min(1.05, Math.max(0.78, Number((availW / liveUnifiedLayout.totalWidth).toFixed(2))));
    setZoom(fit);
  };

  const scaledW = Math.round(liveUnifiedLayout.totalWidth * zoom);
  const scaledH = Math.round(liveUnifiedLayout.totalHeight * zoom);

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{
        backgroundColor: 'var(--he-surface)',
        borderColor: 'var(--he-border)'
      }}
      dir="rtl"
    >
      <div
        className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="live-isnad-share-image-btn"
            onClick={() => handleLiveShareOrDownloadPng('share')}
            disabled={isLiveExporting}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white hover:opacity-95 disabled:opacity-60 shadow-sm flex items-center gap-1.5 cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${encyclopediaTheme.primary}, ${encyclopediaTheme.primaryDark})`,
              border: `1px solid ${encyclopediaTheme.gold}88`
            }}
          >
            {liveExportBusyMode === 'share' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: encyclopediaTheme.goldSoft }} />
            ) : (
              <Share2 className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.goldSoft }} />
            )}
            <span>{liveExportBusyMode === 'share' ? 'جارٍ تجهيز صورة الشجرة...' : 'مشاركة الشجرة كصورة'}</span>
          </button>

          <button
            type="button"
            data-testid="live-isnad-download-image-btn"
            onClick={() => handleLiveShareOrDownloadPng('download')}
            disabled={isLiveExporting}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold border disabled:opacity-60 flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-amber-500/12 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
                : 'bg-amber-50 border-amber-400/70 text-amber-950 hover:bg-amber-100/80'
            }`}
          >
            {liveExportBusyMode === 'download' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{liveExportBusyMode === 'download' ? 'جارٍ تجهيز صورة الشجرة...' : 'تنزيل الصورة'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isLiveExporting}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border disabled:opacity-60 flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-neutral-100 hover:bg-white/10'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.gold }} />
            <span>تصدير PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-neutral-200'
                : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            {showDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showDetails ? 'إخفاء التفاصيل' : 'إظهار التفاصيل'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {fullAllPaths.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setHideSubRoutes((v) => !v);
                setFocusedPathIdx(null);
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>{hideSubRoutes ? 'إظهار جميع الطرق' : 'إخفاء الطرق الفرعية'}</span>
            </button>
          )}
          {liveUnifiedLayout.collapsibleKeysAtDepth1.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (collapsedKeys.size > 0) {
                  setCollapsedKeys(new Set());
                } else {
                  setCollapsedKeys(new Set(liveUnifiedLayout.collapsibleKeysAtDepth1));
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
              }`}
              title={collapsedKeys.size > 0 ? 'توسيع جميع الفروع' : 'طيّ جميع الفروع'}
            >
              {collapsedKeys.size > 0 ? (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>توسيع الكل</span>
                </>
              ) : (
                <>
                  <Minus className="w-3.5 h-3.5" />
                  <span>طيّ الكل</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (scrollRef.current && liveUnifiedLayout) {
                const availW = Math.max(280, scrollRef.current.clientWidth - 36);
                const availH = Math.max(240, scrollRef.current.clientHeight - 32);
                const fit = Math.max(
                  0.45,
                  Math.min(1, Number(Math.min(availW / liveUnifiedLayout.totalWidth, availH / liveUnifiedLayout.totalHeight).toFixed(2)))
                );
                setZoom(fit);
                scrollRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
              } else {
                handleFitWidth();
              }
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="ملاءمة العرض"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>ملاءمة العرض</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setFocusedPathIdx(null);
              setHideSubRoutes(false);
              setCollapsedKeys(new Set());
              scrollRef.current?.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="إعادة ضبط الشجرة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط</span>
          </button>
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollBy({ top: -180, behavior: 'smooth' })}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="تحريك للأعلى"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollBy({ top: 180, behavior: 'smooth' })}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="تحريك للأسفل"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="تصغير"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono tabular-nums px-1 opacity-75">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="تكبير"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          data-testid="live-isnad-export-notice"
          className={`px-4 py-2 text-xs font-bold border-b ${
            notice.kind === 'error'
              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30'
              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
          }`}
        >
          {notice.text}
        </div>
      )}

      {allPaths.length > 1 && (
        <div
          className="px-4 py-2.5 border-b flex flex-wrap items-center gap-2 text-xs"
          style={{
            backgroundColor: 'var(--he-surface-alt)',
            borderColor: 'var(--he-border)'
          }}
        >
          <span className="font-extrabold opacity-80">
            شجرة جامعة متفرعة ({formatArabicRouteCount(allPaths.length)}):
          </span>
          <button
            type="button"
            onClick={() => setFocusedPathIdx(null)}
            className="px-2.5 py-1 rounded-lg font-bold border cursor-pointer transition-colors"
            style={
              focusedPathIdx === null
                ? {
                    backgroundColor: 'var(--primary-color)',
                    borderColor: 'var(--primary-color)',
                    color: '#ffffff'
                  }
                : {
                    backgroundColor: 'var(--he-surface)',
                    borderColor: 'var(--he-border)',
                    color: 'var(--text-primary)'
                  }
            }
          >
            جميع الطرق معاً
          </button>
          {allPaths.map((_, pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => setFocusedPathIdx(focusedPathIdx === pIdx ? null : pIdx)}
              className="px-2.5 py-1 rounded-lg font-bold border cursor-pointer transition-colors flex items-center gap-1.5"
              style={
                focusedPathIdx === pIdx
                  ? {
                      backgroundColor: ROUTE_EDGE_PALETTE[pIdx % ROUTE_EDGE_PALETTE.length],
                      borderColor: ROUTE_EDGE_PALETTE[pIdx % ROUTE_EDGE_PALETTE.length],
                      color: '#ffffff'
                    }
                  : {
                      backgroundColor: 'var(--he-surface)',
                      borderColor: 'var(--he-border)',
                      color: 'var(--text-primary)'
                    }
              }
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor:
                    focusedPathIdx === pIdx
                      ? '#ffffff'
                      : ROUTE_EDGE_PALETTE[pIdx % ROUTE_EDGE_PALETTE.length]
                }}
              />
              <span>الطريق {pIdx + 1}</span>
            </button>
          ))}
        </div>
      )}

      <div
        ref={scrollRef}
        dir="ltr"
        onMouseDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button')) return;
          if (!scrollRef.current) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            scrollLeft: scrollRef.current.scrollLeft,
            scrollTop: scrollRef.current.scrollTop,
            moved: false
          };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active || !scrollRef.current) return;
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
          scrollRef.current.scrollLeft = dragRef.current.scrollLeft - dx * 1.15;
          scrollRef.current.scrollTop = dragRef.current.scrollTop - dy * 1.15;
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
        className={`w-full max-h-[76vh] overflow-auto px-2 sm:px-4 py-3 select-none cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y ${
          isDark ? 'bg-[#101312]' : 'bg-[#FDFBF7]'
        }`}
        style={
          customThemeConfig
            ? { backgroundColor: sanitizeHexColor(customThemeConfig.colors.pageBg) }
            : undefined
        }
      >
        <div
          className="mx-auto relative"
          style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        >
          <div
            style={{
              width: `${liveUnifiedLayout.totalWidth}px`,
              height: `${liveUnifiedLayout.totalHeight}px`,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              position: 'relative'
            }}
            dir="ltr"
          >
            {/* Unified Branching Smooth Curved SVG Connectors */}
            <svg
              width={liveUnifiedLayout.totalWidth}
              height={liveUnifiedLayout.totalHeight}
              className="absolute inset-0 pointer-events-none overflow-visible"
            >
              {liveUnifiedLayout.edges.map((edge) => {
                const isDimmed =
                  focusedPathIdx !== null && !edge.pathIndices.includes(focusedPathIdx);
                const { d, midX, midY } = buildSmoothBranchPath(
                  edge.fromX,
                  edge.fromY,
                  edge.toX,
                  edge.toY
                );
                return (
                  <g key={edge.key} style={{ opacity: isDimmed ? 0.16 : 0.95 }}>
                    <path
                      d={d}
                      fill="none"
                      stroke={edge.color}
                      strokeWidth={edge.pathIndices.length > 1 ? 2.6 : 2.1}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={`${edge.toX},${edge.toY} ${edge.toX - 5},${edge.toY - 9.5} ${edge.toX + 5},${edge.toY - 9.5}`}
                      fill={
                        customThemeConfig
                          ? sanitizeHexColor(customThemeConfig.colors.arrowColor)
                          : edge.color
                      }
                    />
                    {/* Transmission Formula («حدثني / أخبرنا / سمعت / عن») cleanly placed at curve midpoint */}
                    {edge.toY - edge.fromY >= 30 && (() => {
                      const lbl = edge.transmissionLabel || 'عن';
                      const pillW = Math.max(26, Math.min(70, Math.round(lbl.length * 6.2 + 12)));
                      const isExplicit = edge.auditionKind === 'explicit-sima';
                      const pillBg = isExplicit
                        ? isDark
                          ? '#064E3B'
                          : '#ECFDF5'
                        : isDark
                        ? '#141716'
                        : '#FFFFFF';
                      const pillStroke = isExplicit ? '#059669' : edge.color;
                      const pillText = isExplicit
                        ? isDark
                          ? '#A7F3D0'
                          : '#065F46'
                        : edge.color;
                      return (
                        <g className="pointer-events-none">
                          <rect
                            x={midX - pillW / 2}
                            y={midY - 8}
                            width={pillW}
                            height={16}
                            rx={7}
                            fill={pillBg}
                            stroke={pillStroke}
                            strokeWidth={isExplicit ? 1.3 : 1.1}
                          />
                          <text
                            x={midX}
                            y={midY + 3.5}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="800"
                            fill={pillText}
                          >
                            {lbl}
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}
            </svg>

            {/* Compact Content-Fitted Unified Cards */}
            {liveUnifiedLayout.nodes.map((node) => {
              const item = node.item;
              const cTheme = node.cardTheme;
              const matchedStats = item.matchedNarrator
                ? narratorStatsMap[item.matchedNarrator.id]
                : undefined;
              const isFemale =
                item.matchedNarrator?.gender === 'female' || item.gender === 'female';
              const isMother = Boolean(item.matchedNarrator?.isMotherOfBelievers);
              const isDimmed =
                focusedPathIdx !== null && !node.pathIndices.includes(focusedPathIdx);
              const isHighlighted =
                focusedPathIdx !== null && node.pathIndices.includes(focusedPathIdx);
              const isClickable =
                item.roleKind === 'prophet' ||
                Boolean(item.matchedNarrator) ||
                (item.roleKind !== 'collector' && Boolean(onUnmatchedNarratorClick));

              const isRootNode = node.isRoot || item.roleKind === 'prophet';
              const isCollectorNode = node.isCollector || item.roleKind === 'collector';
              const isPivotNode = node.isPivot && !isRootNode && !isCollectorNode;
              const deathChip = formatDeathYearChip(item.matchedNarrator?.deathYear);

              let roleBadgeText: string | null = null;
              if (isRootNode) {
                roleBadgeText = 'بداية السند';
              } else if (isCollectorNode) {
                roleBadgeText = 'نهاية السند · المصنّف';
              } else if (isPivotNode) {
                roleBadgeText =
                  node.isConvergence && node.isBranchPoint ? 'مدار الإسناد' : 'راوٍ مشترك';
              } else if (node.isBranchPoint) {
                roleBadgeText = 'تفرّع';
              }

              const displayName = resolveLiveNodeDisplayName(item);
              const rawWordingNote =
                displayName !== item.name ? ` (ورد في السند: ${item.name})` : '';

              const liveBorderColor = isRootNode
                ? '#E5A93C'
                : isPivotNode
                ? isDark
                  ? '#F5B94C'
                  : '#D97706'
                : isDark
                ? cTheme.borderDark
                : cTheme.borderLight;

              const liveBoxShadow = isHighlighted
                ? `0 0 0 3px ${cTheme.accentHex}55, 0 8px 18px rgba(0,0,0,0.18)`
                : isRootNode
                ? '0 0 0 2.5px rgba(229,169,60,0.35), 0 6px 16px rgba(217,119,6,0.2)'
                : isPivotNode
                ? isDark
                  ? '0 0 0 2px rgba(245,185,76,0.28), 0 5px 14px rgba(0,0,0,0.4)'
                  : '0 0 0 2px rgba(217,119,6,0.22), 0 4px 12px rgba(180,83,9,0.12)'
                : isDark
                ? '0 3px 10px rgba(0, 0, 0, 0.35)'
                : '0 3px 8px rgba(28, 25, 23, 0.06)';

              return (
                <div
                  key={node.key}
                  dir="rtl"
                  role={isClickable ? 'button' : undefined}
                  tabIndex={isClickable ? 0 : undefined}
                  onClick={() => {
                    if (dragRef.current.moved || !isClickable) return;
                    if (item.roleKind === 'prophet') {
                      onSelectNarrator('prophet-muhammad');
                    } else if (item.matchedNarrator) {
                      onSelectNarrator(item.matchedNarrator.id);
                    } else if (onUnmatchedNarratorClick && item.roleKind !== 'collector') {
                      onUnmatchedNarratorClick(item.name);
                    }
                  }}
                  className={`absolute rounded-2xl border-2 px-2.5 py-2 flex flex-col items-stretch justify-between text-right transition-all duration-150 ${
                    isClickable ? 'hover:scale-[1.015] cursor-pointer' : 'cursor-default'
                  }`}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    opacity: isDimmed
                      ? 0.22
                      : customThemeConfig
                      ? Math.max(0.55, Math.min(1, customThemeConfig.cardOpacity / 100))
                      : 1,
                    backgroundColor: isDark ? cTheme.bgDark : cTheme.bgLight,
                    borderColor: liveBorderColor,
                    boxShadow: liveBoxShadow
                  }}
                  title={`${displayName}${rawWordingNote} — ${cTheme.jarhFullDesc || cTheme.jarhLabel}${item.subtitle ? ` · ${item.subtitle}` : ''}`}
                >
                  <div className="w-full space-y-1 overflow-hidden">
                    <div className="flex items-start justify-between gap-1.5 w-full">
                      <div className="min-w-0 flex-1">
                        <span
                          data-arabic-exempt="true"
                          className="font-black text-[13px] leading-[1.32] line-clamp-2 block"
                          style={{ color: isDark ? cTheme.titleDark : cTheme.titleLight }}
                        >
                          {displayName}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-0.5 shrink-0">
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-black leading-none whitespace-nowrap"
                          style={{
                            backgroundColor: isDark ? cTheme.jarhBgDark : cTheme.jarhBgLight,
                            borderColor: isDark ? cTheme.jarhBorderDark : cTheme.jarhBorderLight,
                            color: isDark ? cTheme.jarhTextDark : cTheme.jarhTextLight
                          }}
                          title={cTheme.jarhFullDesc || cTheme.jarhLabel}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: cTheme.jarhSolidHex }}
                            aria-hidden="true"
                          />
                          <span>{cTheme.jarhLabel}</span>
                        </span>
                        {cTheme.isMudallis && (
                          <span
                            className="inline-flex items-center gap-1 px-1 py-0.5 rounded-md border text-[8.5px] font-black leading-none whitespace-nowrap"
                            style={{
                              backgroundColor: isDark ? '#2E1065' : '#F3E8FF',
                              borderColor: isDark ? '#C084FC' : '#7E22CE',
                              color: isDark ? '#E9D5FF' : '#581C87'
                            }}
                            title="وصف عام بالتدليس — تُفحص صيغة الأداء في هذا السند ولا يُحكم بالانقطاع آلياً"
                          >
                            <span>مدلس</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {showDetails && (
                      <div
                        className="text-[10.5px] font-semibold leading-tight flex flex-wrap items-center gap-x-1.5 gap-y-0.5 truncate"
                        style={{ color: isDark ? cTheme.subDark : cTheme.subLight }}
                      >
                        <span className="truncate">{item.subtitle}</span>
                        {deathChip && (
                          <span data-arabic-exempt="true" className="shrink-0 font-bold opacity-90">
                            · {deathChip}
                          </span>
                        )}
                        {roleBadgeText && (
                          <span
                            className="shrink-0 inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-md"
                            style={{
                              backgroundColor:
                                isPivotNode || isRootNode
                                  ? isDark
                                    ? 'rgba(245,185,76,0.18)'
                                    : 'rgba(217,119,6,0.12)'
                                  : isDark
                                  ? 'rgba(15,155,142,0.18)'
                                  : 'rgba(15,155,142,0.1)',
                              color:
                                isPivotNode || isRootNode
                                  ? isDark
                                    ? '#FCD34D'
                                    : '#92400E'
                                  : isDark
                                  ? '#5EEAD4'
                                  : '#0F766E'
                            }}
                          >
                            {isPivotNode && <GitBranch className="w-2.5 h-2.5" />}
                            <span>{roleBadgeText}</span>
                          </span>
                        )}
                        {isFemale && (
                          <span
                            className="shrink-0 text-[8.5px] font-black px-1 py-0.5 rounded border"
                            style={{
                              backgroundColor: isDark ? 'rgba(190, 24, 93, 0.25)' : '#FDF2F8',
                              borderColor: isDark ? '#F472B6' : '#DB2777',
                              color: isDark ? '#FBCFE8' : '#9D174D'
                            }}
                          >
                            {isMother
                              ? 'أم المؤمنين'
                              : item.roleKind === 'sahabi'
                              ? 'صحابية'
                              : 'راوية'}
                          </span>
                        )}
                        {cTheme.isMudallis && (
                          <span
                            className="shrink-0 text-[8.5px] font-black px-1 py-0.5 rounded border"
                            style={
                              item.auditionKind === 'explicit-sima'
                                ? {
                                    backgroundColor: isDark ? '#064E3B' : '#ECFDF5',
                                    borderColor: isDark ? '#34D399' : '#059669',
                                    color: isDark ? '#A7F3D0' : '#065F46'
                                  }
                                : {
                                    backgroundColor: isDark ? '#2E1065' : '#F3E8FF',
                                    borderColor: isDark ? '#C084FC' : '#7E22CE',
                                    color: isDark ? '#E9D5FF' : '#581C87'
                                  }
                            }
                            title={
                              item.auditionKind === 'explicit-sima'
                                ? `ثبت التصريح بالسماع في هذا السند (${item.transmissionLabel || 'حدثنا'})`
                                : `وردت العنعنة (${item.transmissionLabel || 'عن'}) — تنبيه لدراسة الاتصال دون الحكم بالانقطاع آلياً`
                            }
                          >
                            {item.auditionKind === 'explicit-sima' ? 'صرّح' : 'عنعنة'}
                          </span>
                        )}
                        {item.matchedNarrator && item.roleKind !== 'prophet' && (
                          <UserCheck
                            className="w-3 h-3 shrink-0"
                            style={{ color: 'var(--he-accent)' }}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {item.matchedNarrator && matchedStats && onSelectNarratorHadiths && (
                    <div className="flex justify-center pt-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectNarratorHadiths(item.matchedNarrator!.id);
                        }}
                        className="px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold flex items-center gap-1 cursor-pointer hover:brightness-95 max-w-full"
                        style={{
                          backgroundColor: isDark
                            ? 'rgba(0, 0, 0, 0.3)'
                            : 'rgba(255, 255, 255, 0.78)',
                          borderColor: isDark
                            ? `${cTheme.borderDark}66`
                            : `${cTheme.borderLight}66`,
                          color: isDark ? cTheme.titleDark : cTheme.titleLight
                        }}
                      >
                        <BookOpen className="w-2.5 h-2.5 shrink-0 opacity-80" />
                        <span className="truncate">
                          {formatArabicHadithCount(matchedStats.distinctHadithCount)}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Interactive Branch Collapse/Expand Toggle Pill at Bottom Edge */}
                  {node.hasChildren && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCollapseNode(node.key);
                      }}
                      className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-10 h-5 px-2 rounded-full border text-[9.5px] font-black flex items-center gap-0.5 shadow-sm cursor-pointer transition-transform hover:scale-105 whitespace-nowrap"
                      style={
                        node.isCollapsed
                          ? {
                              backgroundColor: encyclopediaTheme.primary,
                              borderColor: encyclopediaTheme.gold,
                              color: '#FFFFFF'
                            }
                          : {
                              backgroundColor: isDark ? '#1A1E1C' : '#FFFFFF',
                              borderColor: isDark ? cTheme.borderDark : cTheme.borderLight,
                              color: isDark ? cTheme.titleDark : cTheme.titleLight
                            }
                      }
                      title={
                        node.isCollapsed
                          ? `فتح الفرع (${node.hiddenDescendantCount} مطوي)`
                          : 'طيّ هذا الفرع'
                      }
                    >
                      {node.isCollapsed ? (
                        <>
                          <Plus className="w-2.5 h-2.5" />
                          <span>فتح ({node.hiddenDescendantCount})</span>
                        </>
                      ) : (
                        <Minus className="w-2.5 h-2.5" />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Concise Note — Jarh wa Ta'dil color & grade appear directly beside each narrator */}
      <div
        dir="rtl"
        className="px-4 sm:px-5 py-2.5 border-t flex items-center gap-2 text-[11px] opacity-80"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
      >
        <Info className="w-3.5 h-3.5 shrink-0" style={{ color: encyclopediaTheme.gold }} />
        <span>
          صفة الجرح والتعديل ولونها معروضة مباشرة أمام كل راوٍ داخل شجرة الإسناد · اضغط على أي بطاقة راوٍ (رجالاً ونساءً) لعرض ترجمته وحكمه ومروياته.
        </span>
      </div>
    </div>
  );
};
