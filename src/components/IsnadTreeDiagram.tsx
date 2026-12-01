import React, { useMemo, useRef, useState } from 'react';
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
  ChevronDown
} from 'lucide-react';
import {
  classifyNarratorJarhTadil,
  HadithBookRecord,
  HadithRecord,
  IsnadChainRecord,
  JARH_TADIL_COLOR_META,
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
}

interface UnifiedNode {
  key: string;
  kind: 'narrator' | 'book';
  id: string;
  label: string;
  subLabel: string;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cardTheme: ReferenceCardTheme;
  chainIds: string[];
  isConvergence: boolean;
  isBranchPoint: boolean;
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
  elbowY: number;
  color: string;
  chainIds: string[];
  isToCollector: boolean;
}

const ROUTE_EDGE_PALETTE = ['#D97706', '#0F9B8E', '#2563EB', '#9333EA', '#C2410C', '#059669'];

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

function getReferenceCardTheme(
  rec: NarratorRecord | undefined,
  colorMode: ColorSchemeMode
): ReferenceCardTheme {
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
      badge: 'راوٍ في السند'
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
      badge: 'مصدر الوحي ﷺ'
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
      badge: 'صحابي جليل'
    };
  }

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
      badge: m.label
    };
  }

  const jt = classifyNarratorJarhTadil(rec);
  const meta = jt.spec || JARH_TADIL_COLOR_META.majhul;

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
    isMudallis: jt.isMudallis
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
    badge: 'المصنّف صاحب الكتاب'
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

/**
 * Builds an SVG vertical-first orthogonal branching path with smooth rounded corners
 * so lines run vertically from cards, branch cleanly horizontally, and drop straight into children.
 */
function buildVerticalSteppedPath(
  fx: number,
  fy: number,
  tx: number,
  ty: number,
  elbowY: number
): string {
  const arrowTipStop = ty - 9;
  const dx = tx - fx;
  if (Math.abs(dx) < 2) {
    return `M ${fx} ${fy} L ${tx} ${arrowTipStop}`;
  }

  const r = Math.min(14, Math.abs(dx) / 2, Math.max(4, Math.abs(elbowY - fy) - 2), Math.max(4, Math.abs(arrowTipStop - elbowY) - 2));
  const dir = dx > 0 ? 1 : -1;

  return [
    `M ${fx} ${fy}`,
    `L ${fx} ${elbowY - r}`,
    `Q ${fx} ${elbowY} ${fx + dir * r} ${elbowY}`,
    `L ${tx - dir * r} ${elbowY}`,
    `Q ${tx} ${elbowY} ${tx} ${elbowY + r}`,
    `L ${tx} ${arrowTipStop}`
  ].join(' ');
}

function drawVerticalSteppedEdgeOnCanvas(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  tx: number,
  ty: number,
  elbowY: number,
  color: string,
  lineWidth: number
) {
  const arrowTipStop = ty - 9;
  const dx = tx - fx;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();

  if (Math.abs(dx) < 2) {
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, arrowTipStop);
  } else {
    const r = Math.min(14, Math.abs(dx) / 2, Math.max(4, Math.abs(elbowY - fy) - 2), Math.max(4, Math.abs(arrowTipStop - elbowY) - 2));
    const dir = dx > 0 ? 1 : -1;
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, elbowY - r);
    ctx.quadraticCurveTo(fx, elbowY, fx + dir * r, elbowY);
    ctx.lineTo(tx - dir * r, elbowY);
    ctx.quadraticCurveTo(tx, elbowY, tx, elbowY + r);
    ctx.lineTo(tx, arrowTipStop);
  }
  ctx.stroke();

  // Crisp downward arrowhead
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - 5.5, ty - 10);
  ctx.lineTo(tx + 5.5, ty - 10);
  ctx.closePath();
  ctx.fill();
}

function drawReferenceCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    title: string;
    subtitle: string;
    tagLine?: string;
    countBadge?: string;
    showDetails: boolean;
    theme: ReferenceCardTheme;
  }
) {
  const { x, y, w, h, title, subtitle, tagLine, countBadge, showDetails, theme } = opts;

  ctx.save();
  ctx.shadowColor = 'rgba(28, 25, 23, 0.08)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = theme.bgLight;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = theme.borderLight;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.titleLight;
  ctx.font = 'bold 15px "Cairo", "Tajawal", sans-serif';

  const titleY = showDetails ? y + 26 : y + (countBadge ? 25 : h / 2 + 5);
  ctx.fillText(title, x + w / 2, titleY, w - 20);

  if (showDetails) {
    ctx.fillStyle = theme.subLight;
    ctx.font = '600 11.5px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(subtitle, x + w / 2, titleY + 20, w - 20);

    if (tagLine) {
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 10.5px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(tagLine, x + w / 2, titleY + 37, w - 20);
    }
  }

  if (countBadge) {
    const badgeW = Math.min(w - 28, 146);
    const badgeH = 20;
    const bx = x + (w - badgeW) / 2;
    const by = y + h - badgeH - 8;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = theme.borderLight;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, badgeH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.titleLight;
    ctx.font = 'bold 10px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(countBadge, x + w / 2, by + 13.5, badgeW - 10);
  }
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
  const [zoom, setZoom] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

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

  // Build ONE unified hierarchical top-to-bottom DAG across ALL authentic routes (or primary route only when sub-routes hidden)
  const unifiedLayout = useMemo(() => {
    const allChains =
      hideSubRoutes && hadith.chains.length > 1 ? [hadith.chains[0]] : hadith.chains;
    const nodeChainIds = new Map<string, Set<string>>();
    const nodeFirstChainIdx = new Map<string, number>();
    const edgeMap = new Map<string, { fromKey: string; toKey: string; chainIds: Set<string> }>();
    const outgoing = new Map<string, Set<string>>();
    const incoming = new Map<string, Set<string>>();
    const bookHadithNumbers = new Map<string, string[]>();

    const registerNode = (key: string, chainId: string, chainIdx: number) => {
      if (!nodeChainIds.has(key)) nodeChainIds.set(key, new Set());
      nodeChainIds.get(key)!.add(chainId);
      if (!nodeFirstChainIdx.has(key)) nodeFirstChainIdx.set(key, chainIdx);
    };

    const registerEdge = (fromKey: string, toKey: string, chainId: string) => {
      if (fromKey === toKey) return;
      const eKey = `${fromKey}->${toKey}`;
      if (!edgeMap.has(eKey)) {
        edgeMap.set(eKey, { fromKey, toKey, chainIds: new Set() });
      }
      edgeMap.get(eKey)!.chainIds.add(chainId);
      if (!outgoing.has(fromKey)) outgoing.set(fromKey, new Set());
      outgoing.get(fromKey)!.add(toKey);
      if (!incoming.has(toKey)) incoming.set(toKey, new Set());
      incoming.get(toKey)!.add(fromKey);
    };

    allChains.forEach((chain, chainIdx) => {
      const ids = chain.narratorIds.length > 0 ? chain.narratorIds : ['prophet-muhammad'];
      const normalizedIds = ids[0] === 'prophet-muhammad' ? ids : ['prophet-muhammad', ...ids];

      for (let i = 0; i < normalizedIds.length; i++) {
        const nid = normalizedIds[i];
        const key = `n:${nid}`;
        registerNode(key, chain.id, chainIdx);
        if (i > 0) {
          registerEdge(`n:${normalizedIds[i - 1]}`, key, chain.id);
        }
      }

      const lastNarratorKey = `n:${normalizedIds[normalizedIds.length - 1]}`;
      const bookKey = `b:${chain.bookId}`;
      registerNode(bookKey, chain.id, chainIdx);
      registerEdge(lastNarratorKey, bookKey, chain.id);

      if (!bookHadithNumbers.has(bookKey)) bookHadithNumbers.set(bookKey, []);
      if (chain.hadithNumber && !bookHadithNumbers.get(bookKey)!.includes(chain.hadithNumber)) {
        bookHadithNumbers.get(bookKey)!.push(chain.hadithNumber);
      }
    });

    // Strict scholarly hierarchical level computation (Top-to-Bottom):
    // Row 0: Prophet Muhammad ﷺ
    // Row 1: ALL Companions (tabaqah === 'sahabi') side-by-side horizontally!
    // Row 2+: Topological longest-path depth from teachers -> students
    // Final Row: ALL Collectors (books) side-by-side at bottom!
    const rowOf = new Map<string, number>();
    const allKeys = Array.from(nodeChainIds.keys());

    for (const key of allKeys) {
      if (key === 'n:prophet-muhammad') {
        rowOf.set(key, 0);
      } else if (key.startsWith('n:')) {
        const nid = key.slice(2);
        const rec = narrators[nid];
        if (rec?.tabaqah === 'sahabi') {
          rowOf.set(key, 1);
        } else {
          rowOf.set(key, 2);
        }
      } else {
        rowOf.set(key, 2);
      }
    }

    // Relax narrator edges so every student sits strictly below their teacher (DAG longest path)
    const narratorEdges = Array.from(edgeMap.values()).filter((e) => e.toKey.startsWith('n:'));
    for (let iter = 0; iter < allKeys.length + 2; iter++) {
      let changed = false;
      for (const e of narratorEdges) {
        const toNid = e.toKey.slice(2);
        const toRec = narrators[toNid];
        // Never push a Sahabi below Row 1 (Companions stay together in Level 2!)
        if (toRec?.tabaqah === 'sahabi') continue;
        const fromRow = rowOf.get(e.fromKey) ?? 0;
        const curToRow = rowOf.get(e.toKey) ?? 2;
        if (fromRow + 1 > curToRow) {
          rowOf.set(e.toKey, fromRow + 1);
          changed = true;
        }
      }
      if (!changed) break;
    }

    let maxNarratorRow = 1;
    for (const key of allKeys) {
      if (key.startsWith('n:')) {
        const r = rowOf.get(key) ?? 1;
        if (r > maxNarratorRow) maxNarratorRow = r;
      }
    }

    const collectorRow = maxNarratorRow + 1;
    for (const key of allKeys) {
      if (key.startsWith('b:')) {
        rowOf.set(key, collectorRow);
      }
    }

    // Group keys by row
    const rowsMap = new Map<number, string[]>();
    for (const key of allKeys) {
      const r = rowOf.get(key) ?? 0;
      if (!rowsMap.has(r)) rowsMap.set(r, []);
      rowsMap.get(r)!.push(key);
    }

    const nodeWidth = 222;
    const nodeHeight = showNarratorDetails ? 108 : 74;
    const colGap = 28;
    const rowGap = 56;
    const padX = 36;
    const padY = 28;

    let maxCols = 1;
    rowsMap.forEach((arr) => {
      if (arr.length > maxCols) maxCols = arr.length;
    });

    const totalWidth = Math.max(
      420,
      padX * 2 + maxCols * nodeWidth + Math.max(0, maxCols - 1) * colGap
    );
    const totalLevels = collectorRow + 1;
    const totalHeight =
      padY * 2 + totalLevels * nodeHeight + Math.max(0, totalLevels - 1) * rowGap;

    // Order each row right-to-left using parent X barycenter (so routes stay aligned vertically under their Companions!)
    const nodePosX = new Map<string, number>();
    const nodes: UnifiedNode[] = [];
    const nodeByKey = new Map<string, UnifiedNode>();

    for (let r = 0; r <= collectorRow; r++) {
      const keys = rowsMap.get(r) || [];
      if (keys.length === 0) continue;

      keys.sort((a, b) => {
        const aParents = Array.from(incoming.get(a) || []);
        const bParents = Array.from(incoming.get(b) || []);
        const aAvgX =
          aParents.length > 0
            ? aParents.reduce((sum, p) => sum + (nodePosX.get(p) ?? totalWidth / 2), 0) /
              aParents.length
            : totalWidth / 2;
        const bAvgX =
          bParents.length > 0
            ? bParents.reduce((sum, p) => sum + (nodePosX.get(p) ?? totalWidth / 2), 0) /
              bParents.length
            : totalWidth / 2;

        if (Math.abs(aAvgX - bAvgX) > 4) {
          return aAvgX - bAvgX;
        }
        // RTL natural order: earlier route on the RIGHT (higher X)
        return (nodeFirstChainIdx.get(b) ?? 0) - (nodeFirstChainIdx.get(a) ?? 0);
      });

      const rowContentW = keys.length * nodeWidth + Math.max(0, keys.length - 1) * colGap;
      const startX = (totalWidth - rowContentW) / 2;
      const y = padY + r * (nodeHeight + rowGap);

      keys.forEach((key, colIdx) => {
        const x = startX + colIdx * (nodeWidth + colGap);
        nodePosX.set(key, x + nodeWidth / 2);

        const cIds = Array.from(nodeChainIds.get(key) || []);
        const inCount = incoming.get(key)?.size || 0;
        const outCount = outgoing.get(key)?.size || 0;

        if (key.startsWith('n:')) {
          const nid = key.slice(2);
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

          const node: UnifiedNode = {
            key,
            kind: 'narrator',
            id: nid,
            label: isProphet ? 'النبي محمد ﷺ' : rec?.shortName || nid,
            subLabel: isProphet ? 'مصدر الوحي ﷺ' : rec?.tabaqahLabel || cTheme.badge,
            row: r,
            x,
            y,
            width: nodeWidth,
            height: nodeHeight,
            cardTheme: cTheme,
            chainIds: cIds,
            isConvergence: inCount > 1,
            isBranchPoint: outCount > 1,
            distinctHadithCount: stats?.distinctHadithCount || 1,
            totalChainCount: stats?.totalChainCount || cIds.length,
            currentHadithRouteCount: cIds.length,
            isFemale: rec?.gender === 'female',
            isMotherOfBelievers: Boolean(rec?.isMotherOfBelievers)
          };
          nodes.push(node);
          nodeByKey.set(key, node);
        } else {
          const bid = key.slice(2);
          const book = books[bid];
          const nums = bookHadithNumbers.get(key) || [];
          const cTheme = applyCustomTreeCardTheme(
            getCollectorCardTheme(book),
            'collector',
            customThemeConfig
          );

          const node: UnifiedNode = {
            key,
            kind: 'book',
            id: bid,
            label: book?.shortCollectorName || bid,
            subLabel: book
              ? `${book.bookTitle.split('(')[0].trim()}${nums.length ? ` · ${nums.slice(0, 2).join('، ')}` : ''}`
              : nums.join('، '),
            row: r,
            x,
            y,
            width: nodeWidth,
            height: nodeHeight,
            cardTheme: cTheme,
            chainIds: cIds,
            isConvergence: inCount > 1,
            isBranchPoint: false,
            distinctHadithCount: 0,
            totalChainCount: cIds.length,
            currentHadithRouteCount: cIds.length
          };
          nodes.push(node);
          nodeByKey.set(key, node);
        }
      });
    }

    // Build vertical-first orthogonal edges with subtle elbow stagger to prevent overlapping horizontal lines
    const edges: UnifiedEdge[] = [];
    const edgesList = Array.from(edgeMap.entries());

    edgesList.forEach(([eKey, meta], edgeIdx) => {
      const fromNode = nodeByKey.get(meta.fromKey);
      const toNode = nodeByKey.get(meta.toKey);
      if (!fromNode || !toNode) return;

      const cIds = Array.from(meta.chainIds);
      const primaryRouteIdx = Math.max(
        0,
        allChains.findIndex((c) => c.id === cIds[0])
      );
      const isToCollector = toNode.kind === 'book';
      const edgeColor = customThemeConfig
        ? sanitizeHexColor(customThemeConfig.colors.edgeLineColor)
        : isToCollector
        ? toNode.cardTheme.accentHex
        : cIds.length > 1
        ? '#D97706'
        : ROUTE_EDGE_PALETTE[primaryRouteIdx % ROUTE_EDGE_PALETTE.length];

      const fromX = fromNode.x + fromNode.width / 2;
      const fromY = fromNode.y + fromNode.height;
      const toX = toNode.x + toNode.width / 2;
      const toY = toNode.y;

      const baseMidY = fromY + (toY - fromY) * 0.5;
      const stagger = ((edgeIdx % 3) - 1) * 5;
      const elbowY = Math.max(fromY + 14, Math.min(toY - 18, baseMidY + stagger));

      edges.push({
        key: eKey,
        fromKey: meta.fromKey,
        toKey: meta.toKey,
        fromX,
        fromY,
        toX,
        toY,
        elbowY,
        color: edgeColor,
        chainIds: cIds,
        isToCollector
      });
    });

    // Level labels for clean vertical hierarchy legend
    const rowCaptions: Array<{ row: number; y: number; label: string }> = [];
    for (let r = 0; r <= collectorRow; r++) {
      const y = padY + r * (nodeHeight + rowGap);
      let label = `المستوى ${r + 1}`;
      if (r === 0) label = 'المستوى ١ · النبي ﷺ';
      else if (r === 1) label = 'المستوى ٢ · الصحابة';
      else if (r === 2) label = 'المستوى ٣ · التابعون';
      else if (r === collectorRow) label = 'المستوى الأخير · المصنّفون';
      else if (r === 3) label = 'المستوى ٤ · أتباع التابعين / الرواة';
      else label = `المستوى ${r + 1} · الرواة`;
      rowCaptions.push({ row: r, y, label });
    }

    return {
      nodes,
      edges,
      totalWidth,
      totalHeight,
      rowCaptions,
      collectorRow
    };
  }, [hadith.chains, narrators, books, narratorStatsMap, colorMode, showNarratorDetails, hideSubRoutes, customThemeConfig]);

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

  const showNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(null), 3200);
  };

  /**
   * Exports the ENTIRE UNIFIED MULTI-PATH TREE (all routes together in ONE high-resolution 2x PNG)
   */
  const renderUnifiedTreeCanvas = (): HTMLCanvasElement | null => {
    const scale = 2;
    const headerH = 98;
    const footerH = 74;
    const w = Math.max(740, unifiedLayout.totalWidth + 48);
    const h = headerH + unifiedLayout.totalHeight + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);

    // Warm archival canvas
    ctx.fillStyle = '#FDFBF7';
    ctx.fillRect(0, 0, w, h);

    // Active Encyclopedia Theme Header
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, encyclopediaTheme.primary);
    grad.addColorStop(1, encyclopediaTheme.primaryDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, headerH);

    ctx.direction = 'rtl';
    ctx.fillStyle = '#F8F5EE';
    ctx.font = 'bold 21px "Cairo", "Tajawal", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`شجرة الإسناد الجامعة: ${hadith.title}`, w - 28, 38, w - 180);

    ctx.fillStyle = encyclopediaTheme.goldSoft;
    ctx.font = '600 13.5px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(
      `الصحابي: ${companion?.shortName || ''} · المصدر الأساسي: ${primaryBook?.bookTitle || ''} (${hadith.primaryHadithNumber})`,
      w - 28,
      68,
      w - 180
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = encyclopediaTheme.goldSoft;
    ctx.font = 'bold 14.5px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(formatArabicRouteCount(hadith.chains.length), 28, 54);

    const offsetX = (w - unifiedLayout.totalWidth) / 2;
    const offsetY = headerH;

    // 1. Draw all vertical-first stepped edges (ALL routes together)
    for (const edge of unifiedLayout.edges) {
      drawVerticalSteppedEdgeOnCanvas(
        ctx,
        edge.fromX + offsetX,
        edge.fromY + offsetY,
        edge.toX + offsetX,
        edge.toY + offsetY,
        edge.elbowY + offsetY,
        edge.color,
        edge.chainIds.length > 1 ? 2.8 : 2.2
      );
    }

    // 2. Draw all reference-styled rectangular cards with narrator name, tabaqah, convergence tag & real Hadith count
    for (const node of unifiedLayout.nodes) {
      let tagLine: string | undefined;
      if (node.kind === 'narrator' && node.id !== 'prophet-muhammad') {
        if (node.isConvergence && node.isBranchPoint) tagLine = 'مدار التقاء وتفرّع';
        else if (node.isConvergence) tagLine = 'نقطة التقاء الطرق';
        else if (node.isBranchPoint) tagLine = 'موضع تفرّع';
      } else if (node.kind === 'book' && node.isConvergence) {
        tagLine = 'موضع التقاء الطرق';
      }

      const countBadge =
        node.kind === 'narrator' && node.id !== 'prophet-muhammad'
          ? formatArabicHadithCount(node.distinctHadithCount)
          : undefined;

      drawReferenceCardOnCanvas(ctx, {
        x: node.x + offsetX,
        y: node.y + offsetY,
        w: node.width,
        h: node.height,
        title: node.label,
        subtitle: node.subLabel,
        tagLine,
        countBadge,
        showDetails: showNarratorDetails,
        theme: node.cardTheme
      });
    }

    // Footer
    ctx.strokeStyle = '#E7E0D3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(28, h - footerH);
    ctx.lineTo(w - 28, h - footerH);
    ctx.stroke();

    ctx.fillStyle = '#44403C';
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(
      `موسوعة الحديث النبوي الشريف — ${primaryBook?.bookTitle || ''} (${hadith.primaryHadithNumber}) · جميع الطرق الموثّقة (${hadith.chains.length})`,
      w / 2,
      h - 44
    );

    ctx.fillStyle = '#78716C';
    ctx.font = '600 11px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(
      'ملاحظة علمية: جميع التفرعات ونقاط الالتقاء مبنية على الأسانيد الموثّقة في المصادر، مع استقلال بيانات كل إسناد.',
      w / 2,
      h - 20
    );

    return canvas;
  };

  const handleExportPng = () => {
    setIsExporting(true);
    try {
      const canvas = renderUnifiedTreeCanvas();
      if (!canvas) return;
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `isnad-unified-${hadith.id}.png`;
      a.click();
      showNotice('تم حفظ الشجرة الجامعة لجميع الطرق بصيغة PNG عالية الدقة.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = () => {
    setIsExporting(true);
    try {
      const canvas = renderUnifiedTreeCanvas();
      const imgData = canvas ? canvas.toDataURL('image/png') : '';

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
  <div class="footer">موسوعة الحديث النبوي الشريف — جميع طرق الحديث في مخطط واحد عالي الدقة.</div>
</body>
</html>`;

      printHtmlViaHiddenIframe(htmlDoc);
      showNotice('تم فتح نافذة حفظ PDF / الطباعة للشجرة الجامعة بجودة عالية.');
    } finally {
      setIsExporting(false);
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

    return `شجرة إسناد حديث: ${hadith.title}\n«${hadith.matn}»\nالمصدر: ${primaryBook?.bookTitle || ''} (${hadith.primaryHadithNumber})\nالدرجة: ${hadith.gradeLabel}\n\nالطرق والأسانيد (من النبي ﷺ إلى المصنّفين):\n${chainLines}\n\nمن موسوعة الحديث النبوي — روح وريحان`;
  };

  const handleNativeShare = async () => {
    const text = buildShareSummaryText();
    try {
      const canvas = renderUnifiedTreeCanvas();
      if (canvas && typeof navigator !== 'undefined' && navigator.share) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          const file = new File([blob], `isnad-unified-${hadith.id}.png`, { type: 'image/png' });
          const navShare = navigator as Navigator & {
            canShare?: (data: ShareData) => boolean;
          };
          if (navShare.canShare && navShare.canShare({ files: [file] })) {
            await navigator.share({ title: `شجرة إسناد: ${hadith.title}`, text, files: [file] });
            return;
          }
        }
        await navigator.share({ title: `شجرة إسناد: ${hadith.title}`, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      showNotice('تم نسخ ملخص شجرة الإسناد إلى الحافظة.');
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showNotice('تم نسخ ملخص شجرة الإسناد إلى الحافظة.');
      } catch {
        // ignore
      }
    }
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
              title="عرض الشجرة كاملة داخل الشاشة"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>عرض الشجرة كاملة</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setFocusedChainId(null);
                setHideSubRoutes(false);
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
              <span>إعادة ترتيب الشجرة</span>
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

      {/* Export & Share Bar (Exports ALL routes together in one unified PNG or PDF) */}
      <div
        className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--he-surface)',
          borderColor: 'var(--he-border)'
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold opacity-75 ml-1">تصدير الشجرة الكاملة:</span>
          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            <Download className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.goldSoft }} />
            <span>تحميل PNG (جميع الطرق)</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer ${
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
            onClick={handleNativeShare}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-neutral-100 hover:bg-white/10'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>مشاركة</span>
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
          <span className="text-[11px] font-bold" style={{ color: 'var(--he-accent)' }}>
            {exportNotice}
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
          {/* Interactive Pannable / Zoomable Tree Viewport */}
          <div
            ref={scrollViewportRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
            className={`w-full max-h-[78vh] overflow-auto select-none cursor-grab active:cursor-grabbing ${
              isDark ? 'bg-[#101312]' : 'bg-[#FDFBF7]'
            }`}
          >
            <div
              className="mx-auto py-3 px-2"
              style={{
                width: `${Math.max(scaledW + 16, 320)}px`,
                minHeight: `${scaledH + 24}px`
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
                  {/* Subtle Level Guide Bands */}
                  {unifiedLayout.rowCaptions.map((cap) => (
                    <div
                      key={cap.row}
                      className="absolute right-2 pointer-events-none text-[10px] font-extrabold opacity-45"
                      style={{ top: `${cap.y - 16}px` }}
                    >
                      {cap.label}
                    </div>
                  ))}

                  {/* SVG Vertical-First Stepped Orthogonal Branching Edges (Clickable!) */}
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
                      const pathD = buildVerticalSteppedPath(
                        edge.fromX,
                        edge.fromY,
                        edge.toX,
                        edge.toY,
                        edge.elbowY
                      );
                      const strokeW = isHighlighted ? 3.5 : edge.chainIds.length > 1 ? 2.8 : 2.3;

                      return (
                        <g
                          key={edge.key}
                          className="cursor-pointer transition-opacity duration-200"
                          style={{ opacity: isDimmed ? 0.18 : 1 }}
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
                            points={`${edge.toX},${edge.toY} ${edge.toX - 5.5},${edge.toY - 10} ${edge.toX + 5.5},${edge.toY - 10}`}
                            fill={
                              customThemeConfig
                                ? sanitizeHexColor(customThemeConfig.colors.arrowColor)
                                : edge.color
                            }
                          />
                          {/* Transmission Particle («عن») placed cleanly ON the connecting line, never inside narrator cards */}
                          {edge.toY - edge.elbowY >= 24 && (
                            <g className="pointer-events-none">
                              <rect
                                x={edge.toX - 15}
                                y={Math.round(edge.elbowY + (edge.toY - edge.elbowY) * 0.42) - 9}
                                width={30}
                                height={17}
                                rx={8}
                                fill={isDark ? '#141716' : '#FFFFFF'}
                                stroke={edge.color}
                                strokeWidth={1.2}
                              />
                              <text
                                x={edge.toX}
                                y={Math.round(edge.elbowY + (edge.toY - edge.elbowY) * 0.42) + 3.5}
                                textAnchor="middle"
                                fontSize="10"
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

                  {/* Reference-Styled Rectangular Narrator & Collector Cards */}
                  {unifiedLayout.nodes.map((node) => {
                    const isDimmed =
                      focusedChainId !== null && !node.chainIds.includes(focusedChainId);
                    const isHighlighted =
                      focusedChainId !== null && node.chainIds.includes(focusedChainId);
                    const isProphet = node.kind === 'narrator' && node.id === 'prophet-muhammad';

                    let convergenceTag: string | null = null;
                    if (node.kind === 'narrator' && !isProphet) {
                      if (node.isConvergence && node.isBranchPoint) {
                        convergenceTag = 'مدار التقاء وتفرّع';
                      } else if (node.isConvergence) {
                        convergenceTag = 'نقطة التقاء';
                      } else if (node.isBranchPoint) {
                        convergenceTag = 'موضع تفرّع';
                      }
                    } else if (node.kind === 'book' && node.isConvergence) {
                      convergenceTag = 'موضع التقاء';
                    }

                    return (
                      <div
                        key={node.key}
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
                        className="absolute rounded-2xl border-2 px-3 py-2 flex flex-col items-center justify-between text-center transition-all duration-150 hover:scale-[1.02] cursor-pointer focus:outline-none focus-visible:ring-2"
                        style={{
                          left: `${node.x}px`,
                          top: `${node.y}px`,
                          width: `${node.width}px`,
                          height: `${node.height}px`,
                          opacity: isDimmed
                            ? 0.25
                            : customThemeConfig
                            ? customThemeConfig.cardOpacity / 100
                            : 1,
                          backgroundColor: isDark ? node.cardTheme.bgDark : node.cardTheme.bgLight,
                          borderColor: isDark
                            ? node.cardTheme.borderDark
                            : node.cardTheme.borderLight,
                          boxShadow: isHighlighted
                            ? `0 0 0 3px ${node.cardTheme.accentHex}44, 0 8px 18px rgba(0,0,0,0.14)`
                            : isDark
                            ? '0 4px 14px rgba(0, 0, 0, 0.35)'
                            : '0 4px 12px rgba(28, 25, 23, 0.06)'
                        }}
                        title={
                          node.kind === 'narrator'
                            ? isProphet
                              ? 'النبي محمد ﷺ — مصدر الوحي'
                              : `اضغط لفتح ترجمة ${node.label}`
                            : `فتح مصنّف ${node.label}`
                        }
                      >
                        {/* Top: Name + Female Tag + Tabaqah + Convergence Tag */}
                        <div className="w-full space-y-0.5 overflow-hidden">
                          <div className="flex items-center justify-center gap-1 max-w-full">
                            <span
                              className="font-black text-[14px] leading-snug truncate"
                              style={{
                                color: isDark ? node.cardTheme.titleDark : node.cardTheme.titleLight
                              }}
                            >
                              {node.label}
                            </span>
                            {node.isFemale && (
                              <span
                                className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-md border"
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

                          {showNarratorDetails && (
                            <div
                              className="text-[10.5px] font-bold leading-tight truncate flex items-center justify-center gap-1"
                              style={{
                                color: isDark ? node.cardTheme.subDark : node.cardTheme.subLight
                              }}
                            >
                              <span className="truncate">
                                {node.kind === 'narrator' && !isProphet
                                  ? `${node.cardTheme.badge} · ${node.subLabel}`
                                  : node.subLabel}
                              </span>
                              {node.cardTheme.isMudallis && (
                                <span
                                  className="shrink-0 text-[9px] font-black px-1 py-0.5 rounded border"
                                  style={{
                                    backgroundColor: isDark ? '#2E1065' : '#F3E8FF',
                                    borderColor: isDark ? '#C084FC' : '#7E22CE',
                                    color: isDark ? '#E9D5FF' : '#581C87'
                                  }}
                                  title="وصف عام بالتدليس — لا يُحكم به آلياً على الحديث وتُفحص صيغة الأداء في السند"
                                >
                                  تُفحص صيغته
                                </span>
                              )}
                            </div>
                          )}

                          {showNarratorDetails && convergenceTag && (
                            <div
                              className="text-[10px] font-black leading-tight"
                              style={{ color: isDark ? '#F5B94C' : '#B45309' }}
                            >
                              {convergenceTag}
                            </div>
                          )}
                        </div>

                        {/* Neat Compact Real Hadith Counter Badge inside Narrator Card */}
                        {node.kind === 'narrator' && !isProphet && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (dragStateRef.current.moved) return;
                              onSelectNarratorHadiths(node.id);
                            }}
                            className="mt-1 px-2.5 py-0.5 rounded-lg border text-[10.5px] font-extrabold leading-tight transition-colors hover:brightness-95 cursor-pointer flex items-center gap-1 max-w-full"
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
                            <BookOpen className="w-3 h-3 shrink-0 opacity-80" />
                            <span className="truncate">
                              {formatArabicHadithCount(node.distinctHadithCount)}
                            </span>
                            {node.totalChainCount > node.distinctHadithCount && (
                              <span className="opacity-70 text-[9.5px] shrink-0">
                                · {node.totalChainCount} طرق
                              </span>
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

          {/* 13-Tier Jarh wa Ta'dil Legend & Scientific Guardrail Note */}
          <div
            className="px-4 py-3 border-t space-y-2.5"
            style={{
              backgroundColor: 'var(--he-surface-alt)',
              borderColor: 'var(--he-border)'
            }}
          >
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold">
              <span className="opacity-80 font-black">دليل ألوان الجرح والتعديل (للرواة):</span>
              {(
                [
                  'sahabi',
                  'thiqah-thabt',
                  'thiqah',
                  'saduq-thabt',
                  'saduq',
                  'maqbul-mastur',
                  'layyin',
                  'daif',
                  'daif-jiddan',
                  'matruk',
                  'kadhdhab',
                  'majhul',
                  'mudallis'
                ] as const
              ).map((k) => {
                const m = JARH_TADIL_COLOR_META[k];
                return (
                  <span key={k} className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-sm border"
                      style={{
                        backgroundColor: isDark ? m.bgDark : m.bgLight,
                        borderColor: isDark ? m.borderDark : m.borderLight
                      }}
                    />
                    <span>{m.label}</span>
                  </span>
                );
              })}
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm border border-[#0F9B8E] bg-[#FDEFF3]" />
                <span>المصنّف</span>
              </span>
            </div>
            <div className="flex items-start gap-1.5 text-[11px] opacity-75 leading-relaxed">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: encyclopediaTheme.gold }} />
              <span>
                ألوان الرواة مخصصة لأحكام الجرح والتعديل ومصحوبة دائماً بالحكم المكتوب (وصفة «مدلس» باللون البنفسجي تُعرض كملاحظة مستقلة ولا تُساوى بالضعف أو الكذب). والعداد داخل كل بطاقة يعرض العدد الحقيقي للأحاديث المستقلة.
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
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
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

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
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
      item.roleKind === 'sahabi' || tab === 'sahabi' || idx === 1
        ? 'sahabi'
        : tab === 'tabii' || idx === 2
        ? 'tabii'
        : tab === 'atba-tabii' || idx === 3
        ? 'atba'
        : 'other';

    if (item.matchedNarrator) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme(item.matchedNarrator, 'reliability'),
        customKind,
        customThemeConfig
      );
    }
    if (item.roleKind === 'sahabi' || idx === 1) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme({ tabaqah: 'sahabi' } as NarratorRecord, 'reliability'),
        'sahabi',
        customThemeConfig
      );
    }
    if (idx === 2) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme({ tabaqah: 'tabii' } as NarratorRecord, 'tabaqah'),
        'tabii',
        customThemeConfig
      );
    }
    if (idx === 3) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme({ tabaqah: 'atba-tabii' } as NarratorRecord, 'tabaqah'),
        'atba',
        customThemeConfig
      );
    }
    if (idx >= total - 2) {
      return applyCustomTreeCardTheme(
        getReferenceCardTheme({ tabaqah: 'shaykh-musannif' } as NarratorRecord, 'tabaqah'),
        'other',
        customThemeConfig
      );
    }
    return applyCustomTreeCardTheme(
      {
        bgLight: '#F4EFFA',
        borderLight: '#7C3AED',
        titleLight: '#4C1D95',
        subLight: '#5B4B75',
        bgDark: '#231636',
        borderDark: '#A78BFA',
        titleDark: '#E9D5FF',
        subDark: '#C4B5FD',
        accentHex: '#7C3AED',
        badge: 'طبقة من رواة السند'
      },
      'other',
      customThemeConfig
    );
  };

  // Build ONE unified branching top-to-bottom DAG when allPaths.length > 1 (or single vertical chain when === 1)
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
      isConvergence: boolean;
      isBranchPoint: boolean;
    }

    interface LiveGraphEdge {
      key: string;
      fromKey: string;
      toKey: string;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      elbowY: number;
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

    const nodeData = new Map<
      string,
      {
        item: ParsedIsnadNodeItem;
        pathIndices: Set<number>;
        firstPathIdx: number;
        minDepth: number;
        maxPathLen: number;
      }
    >();
    const edgeData = new Map<string, { fromKey: string; toKey: string; pathIndices: Set<number> }>();
    const outgoing = new Map<string, Set<string>>();
    const incoming = new Map<string, Set<string>>();

    allPaths.forEach((pathNodes, pIdx) => {
      pathNodes.forEach((item, depth) => {
        const key = makeNodeKey(item);
        if (!nodeData.has(key)) {
          nodeData.set(key, {
            item,
            pathIndices: new Set([pIdx]),
            firstPathIdx: pIdx,
            minDepth: depth,
            maxPathLen: pathNodes.length
          });
        } else {
          const existing = nodeData.get(key)!;
          existing.pathIndices.add(pIdx);
          if (item.matchedNarrator && !existing.item.matchedNarrator) {
            existing.item = item;
          }
          if (depth < existing.minDepth) existing.minDepth = depth;
          if (pathNodes.length > existing.maxPathLen) existing.maxPathLen = pathNodes.length;
        }

        if (depth > 0) {
          const prevKey = makeNodeKey(pathNodes[depth - 1]);
          if (prevKey !== key) {
            const eKey = `${prevKey}->${key}`;
            if (!edgeData.has(eKey)) {
              edgeData.set(eKey, { fromKey: prevKey, toKey: key, pathIndices: new Set() });
            }
            edgeData.get(eKey)!.pathIndices.add(pIdx);
            if (!outgoing.has(prevKey)) outgoing.set(prevKey, new Set());
            outgoing.get(prevKey)!.add(key);
            if (!incoming.has(key)) incoming.set(key, new Set());
            incoming.get(key)!.add(prevKey);
          }
        }
      });
    });

    const rowOf = new Map<string, number>();
    const keysAll = Array.from(nodeData.keys());
    for (const key of keysAll) {
      const nd = nodeData.get(key)!;
      if (key === 'prophet') rowOf.set(key, 0);
      else if (nd.item.roleKind === 'sahabi' || nd.item.matchedNarrator?.tabaqah === 'sahabi') {
        rowOf.set(key, 1);
      } else if (nd.item.roleKind === 'collector') {
        rowOf.set(key, 2);
      } else {
        rowOf.set(key, Math.max(1, nd.minDepth));
      }
    }

    // DAG longest-path relaxation (excluding collector)
    const nonCollectorEdges = Array.from(edgeData.values()).filter(
      (e) => nodeData.get(e.toKey)?.item.roleKind !== 'collector'
    );
    for (let iter = 0; iter < keysAll.length + 2; iter++) {
      let changed = false;
      for (const e of nonCollectorEdges) {
        const toItem = nodeData.get(e.toKey)?.item;
        if (toItem?.roleKind === 'sahabi' || toItem?.matchedNarrator?.tabaqah === 'sahabi') {
          continue;
        }
        const fr = rowOf.get(e.fromKey) ?? 0;
        const tr = rowOf.get(e.toKey) ?? 1;
        if (fr + 1 > tr) {
          rowOf.set(e.toKey, fr + 1);
          changed = true;
        }
      }
      if (!changed) break;
    }

    let maxNonCollectorRow = 1;
    for (const key of keysAll) {
      if (nodeData.get(key)?.item.roleKind !== 'collector') {
        const r = rowOf.get(key) ?? 1;
        if (r > maxNonCollectorRow) maxNonCollectorRow = r;
      }
    }
    const collectorRow = maxNonCollectorRow + 1;
    for (const key of keysAll) {
      if (nodeData.get(key)?.item.roleKind === 'collector') {
        rowOf.set(key, collectorRow);
      }
    }

    const rowsMap = new Map<number, string[]>();
    for (const key of keysAll) {
      const r = rowOf.get(key) ?? 0;
      if (!rowsMap.has(r)) rowsMap.set(r, []);
      rowsMap.get(r)!.push(key);
    }

    let maxCols = 1;
    rowsMap.forEach((arr) => {
      if (arr.length > maxCols) maxCols = arr.length;
    });

    const isMultiCol = maxCols > 1;
    const nodeWidth = isMultiCol ? 228 : 340;
    const nodeHeight = showDetails ? 104 : 68;
    const colGap = 26;
    const rowGap = 52;
    const padX = 28;
    const padY = 24;

    const totalWidth = Math.max(
      396,
      padX * 2 + maxCols * nodeWidth + Math.max(0, maxCols - 1) * colGap
    );
    const totalLevels = collectorRow + 1;
    const totalHeight =
      padY * 2 + totalLevels * nodeHeight + Math.max(0, totalLevels - 1) * rowGap;

    const nodePosX = new Map<string, number>();
    const layoutNodes: LiveGraphNode[] = [];
    const nodeByKey = new Map<string, LiveGraphNode>();

    for (let r = 0; r <= collectorRow; r++) {
      const rKeys = rowsMap.get(r) || [];
      if (rKeys.length === 0) continue;

      rKeys.sort((a, b) => {
        const aP = Array.from(incoming.get(a) || []);
        const bP = Array.from(incoming.get(b) || []);
        const aAvg =
          aP.length > 0
            ? aP.reduce((s, p) => s + (nodePosX.get(p) ?? totalWidth / 2), 0) / aP.length
            : totalWidth / 2;
        const bAvg =
          bP.length > 0
            ? bP.reduce((s, p) => s + (nodePosX.get(p) ?? totalWidth / 2), 0) / bP.length
            : totalWidth / 2;
        if (Math.abs(aAvg - bAvg) > 4) return aAvg - bAvg;
        return (nodeData.get(b)?.firstPathIdx ?? 0) - (nodeData.get(a)?.firstPathIdx ?? 0);
      });

      const rowContentW = rKeys.length * nodeWidth + Math.max(0, rKeys.length - 1) * colGap;
      const startX = (totalWidth - rowContentW) / 2;
      const y = padY + r * (nodeHeight + rowGap);

      rKeys.forEach((key, colIdx) => {
        const x = startX + colIdx * (nodeWidth + colGap);
        nodePosX.set(key, x + nodeWidth / 2);
        const nd = nodeData.get(key)!;
        const cTheme = getNodeTheme(nd.item, r, totalLevels);
        const gNode: LiveGraphNode = {
          key,
          item: nd.item,
          row: r,
          x,
          y,
          width: nodeWidth,
          height: nodeHeight,
          cardTheme: cTheme,
          pathIndices: Array.from(nd.pathIndices),
          isConvergence: (incoming.get(key)?.size || 0) > 1,
          isBranchPoint: (outgoing.get(key)?.size || 0) > 1
        };
        layoutNodes.push(gNode);
        nodeByKey.set(key, gNode);
      });
    }

    const layoutEdges: LiveGraphEdge[] = [];
    Array.from(edgeData.entries()).forEach(([eKey, meta], idx) => {
      const fromNode = nodeByKey.get(meta.fromKey);
      const toNode = nodeByKey.get(meta.toKey);
      if (!fromNode || !toNode) return;
      const pIndices = Array.from(meta.pathIndices);
      const isToCollector = toNode.item.roleKind === 'collector';
      const color = isToCollector
        ? '#0F9B8E'
        : pIndices.length > 1
        ? '#D97706'
        : ROUTE_EDGE_PALETTE[pIndices[0] % ROUTE_EDGE_PALETTE.length];

      const fromX = fromNode.x + fromNode.width / 2;
      const fromY = fromNode.y + fromNode.height;
      const toX = toNode.x + toNode.width / 2;
      const toY = toNode.y;
      const baseMidY = fromY + (toY - fromY) * 0.5;
      const stagger = ((idx % 3) - 1) * 4;
      const elbowY = Math.max(fromY + 12, Math.min(toY - 16, baseMidY + stagger));

      const edgeAuditionKind = toNode.item.auditionKind;
      const edgeTransmissionLabel =
        toNode.item.transmissionLabel || (isToCollector ? 'عن' : 'عن');

      layoutEdges.push({
        key: eKey,
        fromKey: meta.fromKey,
        toKey: meta.toKey,
        fromX,
        fromY,
        toX,
        toY,
        elbowY,
        color: customThemeConfig
          ? sanitizeHexColor(customThemeConfig.colors.edgeLineColor)
          : edgeAuditionKind === 'explicit-sima' && !isToCollector
          ? '#059669'
          : color,
        pathIndices: pIndices,
        transmissionLabel: edgeTransmissionLabel,
        auditionKind: edgeAuditionKind
      });
    });

    return {
      nodes: layoutNodes,
      edges: layoutEdges,
      totalWidth,
      totalHeight,
      isMultiCol
    };
  }, [allPaths, showDetails, customThemeConfig]);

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

  const renderLiveCanvas = (): HTMLCanvasElement | null => {
    const scale = 2;
    const headerH = 92;
    const footerH = 68;
    const canvasW = Math.max(660, liveUnifiedLayout.totalWidth + 48);
    const totalH = headerH + liveUnifiedLayout.totalHeight + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW * scale;
    canvas.height = totalH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = '#FDFBF7';
    ctx.fillRect(0, 0, canvasW, totalH);

    const grad = ctx.createLinearGradient(0, 0, canvasW, 0);
    grad.addColorStop(0, encyclopediaTheme.primary);
    grad.addColorStop(1, encyclopediaTheme.primaryDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, headerH);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F8F5EE';
    ctx.font = 'bold 19px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(`شجرة الإسناد: ${bookTitleAr} (${hadithNumber})`, canvasW - 26, 36, canvasW - 52);

    ctx.fillStyle = encyclopediaTheme.goldSoft;
    ctx.font = '600 13px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(hadithTitle, canvasW - 26, 66, canvasW - 52);

    const offsetX = (canvasW - liveUnifiedLayout.totalWidth) / 2;
    const offsetY = headerH;

    for (const edge of liveUnifiedLayout.edges) {
      drawVerticalSteppedEdgeOnCanvas(
        ctx,
        edge.fromX + offsetX,
        edge.fromY + offsetY,
        edge.toX + offsetX,
        edge.toY + offsetY,
        edge.elbowY + offsetY,
        edge.color,
        edge.pathIndices.length > 1 ? 2.8 : 2.3
      );
    }

    for (const node of liveUnifiedLayout.nodes) {
      const stats = node.item.matchedNarrator
        ? narratorStatsMap[node.item.matchedNarrator.id]
        : undefined;
      let tagLine: string | undefined;
      if (node.item.roleKind !== 'prophet' && node.item.roleKind !== 'collector') {
        if (node.isConvergence && node.isBranchPoint) tagLine = 'مدار التقاء وتفرّع';
        else if (node.isConvergence) tagLine = 'نقطة التقاء الطرق';
        else if (node.isBranchPoint) tagLine = 'موضع تفرّع';
      }
      drawReferenceCardOnCanvas(ctx, {
        x: node.x + offsetX,
        y: node.y + offsetY,
        w: node.width,
        h: node.height,
        title: node.item.name,
        subtitle: node.item.subtitle,
        tagLine,
        countBadge: stats ? formatArabicHadithCount(stats.distinctHadithCount) : undefined,
        showDetails,
        theme: node.cardTheme
      });
    }

    ctx.strokeStyle = '#E7E0D3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(26, totalH - footerH);
    ctx.lineTo(canvasW - 26, totalH - footerH);
    ctx.stroke();

    ctx.fillStyle = '#44403C';
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(
      `موسوعة الحديث النبوي الشريف — ${bookTitleAr} (${hadithNumber}) · ${formatArabicRouteCount(allPaths.length)}`,
      canvasW / 2,
      totalH - 40
    );
    ctx.fillStyle = '#78716C';
    ctx.font = '600 11px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(
      'شجرة مستخلصة حرفياً من نص الإسناد الموثّق في المصدر دون إضافة أسماء افتراضية.',
      canvasW / 2,
      totalH - 18
    );

    return canvas;
  };

  const handleDownloadPng = () => {
    const canvas = renderLiveCanvas();
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `isnad-${hadithNumber}.png`;
    a.click();
    showToast('تم حفظ شجرة الإسناد بصيغة PNG عالية الدقة.');
  };

  const handleDownloadPdf = () => {
    const canvas = renderLiveCanvas();
    const imgData = canvas ? canvas.toDataURL('image/png') : '';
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
    showToast('تم فتح نافذة حفظ PDF / الطباعة بجودة عالية.');
  };

  const handleFitWidth = () => {
    const el = scrollRef.current;
    if (!el) return;
    const availW = Math.max(280, el.clientWidth - 24);
    const fit = Math.min(1.05, Math.max(0.55, Number((availW / liveUnifiedLayout.totalWidth).toFixed(2))));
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
            onClick={handleDownloadPng}
            className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: encyclopediaTheme.primary }}
          >
            <Download className="w-3.5 h-3.5" style={{ color: encyclopediaTheme.goldSoft }} />
            <span>تحميل PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer ${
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
            title="عرض الشجرة كاملة داخل الشاشة"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>عرض الشجرة كاملة</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setFocusedPathIdx(null);
              setHideSubRoutes(false);
              scrollRef.current?.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-200' : 'bg-white border-stone-200 text-stone-700'
            }`}
            title="إعادة ترتيب الشجرة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ترتيب الشجرة</span>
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
          className="px-4 py-2 text-xs font-bold border-b"
          style={{
            color: 'var(--he-accent)',
            borderColor: 'var(--he-border)'
          }}
        >
          {notice}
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
        className={`w-full max-h-[75vh] overflow-auto px-3 sm:px-6 py-5 select-none cursor-grab active:cursor-grabbing ${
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
            {/* Unified Branching SVG Stepped Connectors */}
            <svg
              width={liveUnifiedLayout.totalWidth}
              height={liveUnifiedLayout.totalHeight}
              className="absolute inset-0 pointer-events-none"
            >
              {liveUnifiedLayout.edges.map((edge) => {
                const isDimmed =
                  focusedPathIdx !== null && !edge.pathIndices.includes(focusedPathIdx);
                const d = buildVerticalSteppedPath(
                  edge.fromX,
                  edge.fromY,
                  edge.toX,
                  edge.toY,
                  edge.elbowY
                );
                return (
                  <g key={edge.key} style={{ opacity: isDimmed ? 0.18 : 0.95 }}>
                    <path
                      d={d}
                      fill="none"
                      stroke={edge.color}
                      strokeWidth={edge.pathIndices.length > 1 ? 2.8 : 2.3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={`${edge.toX},${edge.toY} ${edge.toX - 5.5},${edge.toY - 10} ${edge.toX + 5.5},${edge.toY - 10}`}
                      fill={
                        customThemeConfig
                          ? sanitizeHexColor(customThemeConfig.colors.arrowColor)
                          : edge.color
                      }
                    />
                    {/* Actual Transmission Formula («حدثني / أخبرنا / سمعت / عن») placed cleanly ON the connecting line */}
                    {edge.toY - edge.elbowY >= 24 && (() => {
                      const lbl = edge.transmissionLabel || 'عن';
                      const pillW = Math.max(30, Math.min(76, Math.round(lbl.length * 6.8 + 14)));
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
                            x={edge.toX - pillW / 2}
                            y={Math.round(edge.elbowY + (edge.toY - edge.elbowY) * 0.42) - 9}
                            width={pillW}
                            height={18}
                            rx={8}
                            fill={pillBg}
                            stroke={pillStroke}
                            strokeWidth={isExplicit ? 1.4 : 1.2}
                          />
                          <text
                            x={edge.toX}
                            y={Math.round(edge.elbowY + (edge.toY - edge.elbowY) * 0.42) + 3.5}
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

            {/* Unified Cards */}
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

              let convergenceTag: string | null = null;
              if (item.roleKind !== 'prophet' && item.roleKind !== 'collector') {
                if (node.isConvergence && node.isBranchPoint) convergenceTag = 'مدار التقاء وتفرّع';
                else if (node.isConvergence) convergenceTag = 'نقطة التقاء';
                else if (node.isBranchPoint) convergenceTag = 'موضع تفرّع';
              }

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
                  className={`absolute rounded-2xl border-2 px-3 py-2 flex flex-col items-center justify-between text-center transition-all duration-150 ${
                    isClickable ? 'hover:scale-[1.02] cursor-pointer' : 'cursor-default'
                  }`}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    opacity: isDimmed
                      ? 0.24
                      : customThemeConfig
                      ? Math.max(0.55, Math.min(1, customThemeConfig.cardOpacity / 100))
                      : 1,
                    backgroundColor: isDark ? cTheme.bgDark : cTheme.bgLight,
                    borderColor: isDark ? cTheme.borderDark : cTheme.borderLight,
                    boxShadow: isHighlighted
                      ? `0 0 0 3px ${cTheme.accentHex}44, 0 8px 18px rgba(0,0,0,0.14)`
                      : isDark
                      ? '0 4px 14px rgba(0, 0, 0, 0.35)'
                      : '0 4px 12px rgba(28, 25, 23, 0.06)'
                  }}
                >
                  <div className="w-full space-y-0.5 overflow-hidden">
                    <div className="flex items-center justify-center gap-1 max-w-full">
                      <span
                        className="font-black text-[14px] leading-snug truncate"
                        style={{ color: isDark ? cTheme.titleDark : cTheme.titleLight }}
                      >
                        {item.name}
                      </span>
                      {isFemale && (
                        <span
                          className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-md border"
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
                    </div>

                    {showDetails && (
                      <div
                        className="text-[10.5px] font-bold leading-tight flex items-center justify-center gap-1 truncate"
                        style={{ color: isDark ? cTheme.subDark : cTheme.subLight }}
                      >
                        <span className="truncate">
                          {item.matchedNarrator && item.roleKind !== 'prophet'
                            ? `${cTheme.badge} · ${item.subtitle}`
                            : item.subtitle}
                        </span>
                        {cTheme.isMudallis && (
                          <span
                            className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded border"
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
                            {item.auditionKind === 'explicit-sima'
                              ? 'صرّح بالسماع'
                              : 'عنعنة · دراسة اتصال'}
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

                    {showDetails && convergenceTag && (
                      <div
                        className="text-[10px] font-black leading-tight"
                        style={{ color: isDark ? '#F5B94C' : '#B45309' }}
                      >
                        {convergenceTag}
                      </div>
                    )}
                  </div>

                  {item.matchedNarrator && matchedStats && onSelectNarratorHadiths && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectNarratorHadiths(item.matchedNarrator!.id);
                      }}
                      className="mt-1 px-2.5 py-0.5 rounded-lg border text-[10px] font-extrabold flex items-center gap-1 cursor-pointer hover:brightness-95 max-w-full"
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
                      <BookOpen className="w-3 h-3 shrink-0 opacity-80" />
                      <span className="truncate">
                        {formatArabicHadithCount(matchedStats.distinctHadithCount)}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 6 Documented Color Legend Footer */}
      <div
        dir="rtl"
        className="px-4 sm:px-5 py-3 border-t flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]"
        style={{
          backgroundColor: 'var(--he-surface-alt)',
          borderColor: 'var(--he-border)'
        }}
      >
        <span className="font-black text-[var(--he-accent)]">دليل ألوان الجرح والتعديل:</span>
        {(
          [
            'thiqah-thabt',
            'thiqah',
            'saduq-thabt',
            'saduq',
            'maqbul-mastur',
            'layyin',
            'daif',
            'daif-jiddan',
            'matruk',
            'kadhdhab',
            'mudallis',
            'majhul'
          ] as const
        ).map((k) => {
          const m = JARH_TADIL_COLOR_META[k];
          return (
            <span key={k} className="inline-flex items-center gap-1.5 font-bold opacity-90">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: m.solidHex }}
                aria-hidden="true"
              />
              <span>{m.label}</span>
            </span>
          );
        })}
        <span className="text-[10.5px] opacity-75">
          · اضغط على أي بطاقة راوٍ (رجالاً ونساءً) لعرض ترجمته وحكمه ومروياته.
        </span>
      </div>
    </div>
  );
};
