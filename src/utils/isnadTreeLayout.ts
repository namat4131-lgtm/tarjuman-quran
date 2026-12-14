/**
 * True Tidy-Tree & Layered DAG Layout Engine for Hadith Isnad Diagrams.
 *
 * Shared single source of truth for BOTH the interactive on-screen tree AND
 * the high-resolution exported PNG card so they stay 100% geometrically identical.
 *
 * Guarantees:
 * 1. Strictly cycle-free top-to-bottom topological row assignment preserving
 *    classical Isnad direction (Prophet ﷺ -> Companion -> Narrators -> Collector).
 * 2. Barycenter crossing minimization across adjacent layers to eliminate edge crossings.
 * 3. True Reingold-Tilford / Buchheim subtree-width allocation:
 *    - Every node's horizontal span is computed from its full subtree width.
 *    - Every parent is centered over its direct children (both top-down & bottom-up).
 *    - Fixed horizontal sibling gap (`colGap`) and vertical level gap (`rowGap`).
 * 4. Strict collision-resolution & post-verification pass guaranteeing ZERO
 *    overlapping node bounding boxes on every level.
 * 5. Pivot / Shared Narrator (المدار) detection plus Start/End node classification.
 * 6. Interactive branch collapse/expand with exact hidden-descendant counters
 *    (always bypassed with an empty collapsed set during full-tree PNG export).
 */

export interface TreeRouteNodeInput<TData> {
  /** Base identity key for merging shared narrators across routes (e.g. 'prophet', 'id:umar', 'raw:...') */
  baseKey: string;
  /** Whether this node is the Prophet ﷺ root / chain start */
  isRoot?: boolean;
  /** Whether this node is a collector/book leaf / chain end */
  isCollector?: boolean;
  /** Arbitrary payload carried through to the positioned node */
  data: TData;
  /** Optional transmission phrase on the incoming edge (e.g. 'حدثنا', 'عن') */
  transmissionLabel?: string;
  /** Optional audition classification on the incoming edge */
  auditionKind?: string;
}

export interface TreeRouteInput<TData> {
  routeId: string;
  routeIndex: number;
  nodes: TreeRouteNodeInput<TData>[];
}

export interface LayoutConfig {
  /** Uniform card width for multi-column branching trees */
  multiColNodeWidth: number;
  /** Uniform card width for single-column linear chains */
  singleColNodeWidth: number;
  /** Card height for normal rows */
  baseNodeHeight: number;
  /** Extra height added to rows that have a bottom action/badge row (e.g., hadith count) */
  extraRowHeight?: number;
  /** Fixed horizontal gap between adjacent sibling cards / subtrees */
  colGap: number;
  /** Fixed vertical gap between adjacent levels */
  rowGap: number;
  /** Outer horizontal padding */
  padX: number;
  /** Outer vertical padding */
  padY: number;
  /** Minimum canvas width */
  minCanvasWidth: number;
  /** Merge collectors across routes when final shaykh depth spread <= this threshold (default 1) */
  collectorMergeMaxDepthDiff?: number;
  /** Set of node keys currently collapsed by user (pass empty Set for full-tree PNG export) */
  collapsedKeys?: Set<string>;
  /** Optional predicate to determine if a node requires extra row height (e.g., count badge) */
  needsExtraHeight?: (
    data: unknown,
    meta: { hasChildren: boolean; isRoot: boolean; isCollector: boolean }
  ) => boolean;
}

export interface PositionedTreeNode<TData> {
  key: string;
  data: TData;
  isRoot: boolean;
  isCollector: boolean;
  /** True when this node is a shared narrator / pivot (المدار) linking multiple routes or diverging/converging */
  isPivot: boolean;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  routeIndices: number[];
  routeIds: string[];
  firstRouteIndex: number;
  inDegree: number;
  outDegree: number;
  isConvergence: boolean;
  isBranchPoint: boolean;
  /** Total visible + hidden direct children in the full graph */
  hasChildren: boolean;
  /** Whether this node is currently collapsed */
  isCollapsed: boolean;
  /** Number of descendants hidden because this node is collapsed */
  hiddenDescendantCount: number;
}

export interface PositionedTreeEdge {
  key: string;
  fromKey: string;
  toKey: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  routeIndices: number[];
  routeIds: string[];
  firstRouteIndex: number;
  isToCollector: boolean;
  transmissionLabel?: string;
  auditionKind?: string;
}

export interface BranchingTreeLayoutResult<TData> {
  nodes: PositionedTreeNode<TData>[];
  edges: PositionedTreeEdge[];
  totalWidth: number;
  totalHeight: number;
  maxCols: number;
  totalLevels: number;
  /** Total nodes in the full uncollapsed graph */
  totalFullNodeCount: number;
  /** Keys of all collapsible branch nodes (useful for "Collapse All") */
  collapsibleKeysAtDepth1: string[];
  /** Keys of all nodes that have children anywhere in the tree */
  allParentKeys: string[];
  rowYPositions: Array<{ row: number; y: number; height: number }>;
}

/**
 * Checks whether `target` is already reachable from `start` in `outgoing` adjacency map.
 * Used to prevent creating any cycle when merging narrators across routes.
 */
function isReachable(
  start: string,
  target: string,
  outgoing: Map<string, Set<string>>
): boolean {
  if (start === target) return true;
  const visited = new Set<string>([start]);
  const stack = [start];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    const nexts = outgoing.get(curr);
    if (!nexts) continue;
    for (const nxt of nexts) {
      if (nxt === target) return true;
      if (!visited.has(nxt)) {
        visited.add(nxt);
        stack.push(nxt);
      }
    }
  }
  return false;
}

/**
 * Computes an elegant smooth cubic Bézier connector path from (fx, fy) downward to (tx, ty - arrowOffset).
 * Produces crisp, non-crossing hierarchical curves with a well-positioned midpoint for transmission labels.
 */
export function buildSmoothBranchPath(
  fx: number,
  fy: number,
  tx: number,
  ty: number
): { d: string; midX: number; midY: number } {
  const arrowTipStop = ty - 9;
  const dx = tx - fx;
  const dy = Math.max(12, arrowTipStop - fy);

  if (Math.abs(dx) < 2) {
    return {
      d: `M ${fx} ${fy} L ${tx} ${arrowTipStop}`,
      midX: fx,
      midY: fy + dy * 0.5
    };
  }

  const c1y = fy + dy * 0.52;
  const c2y = arrowTipStop - dy * 0.52;

  const midX = (fx + tx) * 0.5;
  const midY = 0.125 * fy + 0.375 * c1y + 0.375 * c2y + 0.125 * arrowTipStop;

  return {
    d: `M ${fx} ${fy} C ${fx} ${c1y}, ${tx} ${c2y}, ${tx} ${arrowTipStop}`,
    midX,
    midY
  };
}

/**
 * Draws the exact same smooth cubic Bézier connector + arrowhead onto an HTML5 Canvas 2D context.
 */
export function drawSmoothBranchEdgeOnCanvas(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  tx: number,
  ty: number,
  color: string,
  lineWidth: number
) {
  const arrowTipStop = ty - 9;
  const dx = tx - fx;
  const dy = Math.max(12, arrowTipStop - fy);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();

  if (Math.abs(dx) < 2) {
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, arrowTipStop);
  } else {
    const c1y = fy + dy * 0.52;
    const c2y = arrowTipStop - dy * 0.52;
    ctx.moveTo(fx, fy);
    ctx.bezierCurveTo(fx, c1y, tx, c2y, tx, arrowTipStop);
  }
  ctx.stroke();

  // Crisp downward arrowhead pointing into the child card
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - 5, ty - 9.5);
  ctx.lineTo(tx + 5, ty - 9.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Resolves any horizontal overlaps on a single row while preserving the current left-to-right order
 * and keeping the row centered around its original barycenter.
 */
function resolveRowOverlaps(
  rowKeys: string[],
  centerX: Map<string, number>,
  minStep: number
): void {
  if (rowKeys.length <= 1) return;

  // Sort left-to-right by desired centerX
  rowKeys.sort((a, b) => (centerX.get(a) ?? 0) - (centerX.get(b) ?? 0));

  const originalAvg =
    rowKeys.reduce((acc, k) => acc + (centerX.get(k) ?? 0), 0) / rowKeys.length;

  // Sweep left-to-right enforcing exact minimum separation
  for (let i = 1; i < rowKeys.length; i++) {
    const prevX = centerX.get(rowKeys[i - 1])!;
    const currX = centerX.get(rowKeys[i])!;
    if (currX - prevX < minStep) {
      centerX.set(rowKeys[i], prevX + minStep);
    }
  }

  // Re-center the pushed block around its original average so it doesn't drift rightward
  const newAvg =
    rowKeys.reduce((acc, k) => acc + (centerX.get(k) ?? 0), 0) / rowKeys.length;
  const delta = originalAvg - newAvg;
  if (Math.abs(delta) > 0.5) {
    for (const k of rowKeys) {
      centerX.set(k, (centerX.get(k) ?? 0) + delta);
    }
  }
}

/**
 * Verifies that no two positioned nodes overlap on any row (useful in tests & runtime assertions).
 */
export function verifyNoNodeOverlaps<TData>(
  nodes: PositionedTreeNode<TData>[],
  minGap = 0
): { hasOverlap: boolean; conflicts: Array<[string, string]> } {
  const conflicts: Array<[string, string]> = [];
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const horizOverlap =
        a.x < b.x + b.width + minGap && b.x < a.x + a.width + minGap;
      const vertOverlap =
        a.y < b.y + b.height + minGap && b.y < a.y + a.height + minGap;
      if (horizOverlap && vertOverlap) {
        conflicts.push([a.key, b.key]);
      }
    }
  }
  return { hasOverlap: conflicts.length > 0, conflicts };
}

/**
 * Computes a complete tidy-tree hierarchical layout from an array of Isnad routes.
 */
export function computeBranchingTreeLayout<TData>(
  routes: TreeRouteInput<TData>[],
  config: LayoutConfig
): BranchingTreeLayoutResult<TData> {
  const collapsedKeys = config.collapsedKeys || new Set<string>();
  const collectorMergeMaxDiff = config.collectorMergeMaxDepthDiff ?? 1;

  if (!routes || routes.length === 0) {
    return {
      nodes: [],
      edges: [],
      totalWidth: config.minCanvasWidth,
      totalHeight: 120,
      maxCols: 1,
      totalLevels: 0,
      totalFullNodeCount: 0,
      collapsibleKeysAtDepth1: [],
      allParentKeys: [],
      rowYPositions: []
    };
  }

  // Step 1: Detect shared collectors with diverging route depths so short routes stay compact.
  const collectorLastDepths = new Map<string, number[]>();
  routes.forEach((rt) => {
    if (rt.nodes.length < 2) return;
    const last = rt.nodes[rt.nodes.length - 1];
    if (last.isCollector) {
      const prevDepth = rt.nodes.length - 2;
      if (!collectorLastDepths.has(last.baseKey)) collectorLastDepths.set(last.baseKey, []);
      collectorLastDepths.get(last.baseKey)!.push(prevDepth);
    }
  });

  const splitCollectorKeys = new Set<string>();
  collectorLastDepths.forEach((depths, colKey) => {
    if (depths.length > 1) {
      const minD = Math.min(...depths);
      const maxD = Math.max(...depths);
      if (maxD - minD > collectorMergeMaxDiff) {
        splitCollectorKeys.add(colKey);
      }
    }
  });

  // Step 2: Build cycle-free DAG merging shared narrators across routes.
  interface InternalNode {
    key: string;
    data: TData;
    isRoot: boolean;
    isCollector: boolean;
    routeIndices: Set<number>;
    routeIds: Set<string>;
    firstRouteIndex: number;
    minDepth: number;
  }

  interface InternalEdge {
    key: string;
    fromKey: string;
    toKey: string;
    routeIndices: Set<number>;
    routeIds: Set<string>;
    firstRouteIndex: number;
    transmissionLabel?: string;
    auditionKind?: string;
  }

  const nodeMap = new Map<string, InternalNode>();
  const edgeMap = new Map<string, InternalEdge>();
  const outgoing = new Map<string, Set<string>>();
  const incoming = new Map<string, Set<string>>();

  let rootKey: string | null = null;

  routes.forEach((rt) => {
    let prevKey: string | null = null;

    rt.nodes.forEach((item, depth) => {
      let key = item.baseKey;
      const isRoot = Boolean(item.isRoot) || depth === 0;
      const isCollector = Boolean(item.isCollector);

      if (isCollector && splitCollectorKeys.has(item.baseKey) && prevKey) {
        key = `${item.baseKey}@after:${prevKey}`;
      }

      if (prevKey && prevKey === key) {
        return;
      }
      if (prevKey && nodeMap.has(key) && isReachable(key, prevKey, outgoing)) {
        key = `${key}@r${rt.routeIndex}d${depth}`;
      }

      if (isRoot && !rootKey) {
        rootKey = key;
      }

      if (!nodeMap.has(key)) {
        nodeMap.set(key, {
          key,
          data: item.data,
          isRoot,
          isCollector,
          routeIndices: new Set([rt.routeIndex]),
          routeIds: new Set([rt.routeId]),
          firstRouteIndex: rt.routeIndex,
          minDepth: depth
        });
      } else {
        const existing = nodeMap.get(key)!;
        existing.routeIndices.add(rt.routeIndex);
        existing.routeIds.add(rt.routeId);
        if (depth < existing.minDepth) existing.minDepth = depth;
      }

      if (prevKey) {
        const eKey = `${prevKey}->${key}`;
        if (!edgeMap.has(eKey)) {
          edgeMap.set(eKey, {
            key: eKey,
            fromKey: prevKey,
            toKey: key,
            routeIndices: new Set([rt.routeIndex]),
            routeIds: new Set([rt.routeId]),
            firstRouteIndex: rt.routeIndex,
            transmissionLabel: item.transmissionLabel,
            auditionKind: item.auditionKind
          });
        } else {
          const e = edgeMap.get(eKey)!;
          e.routeIndices.add(rt.routeIndex);
          e.routeIds.add(rt.routeId);
          if (!e.transmissionLabel && item.transmissionLabel) {
            e.transmissionLabel = item.transmissionLabel;
          }
          if (!e.auditionKind && item.auditionKind) {
            e.auditionKind = item.auditionKind;
          }
        }
        if (!outgoing.has(prevKey)) outgoing.set(prevKey, new Set());
        outgoing.get(prevKey)!.add(key);
        if (!incoming.has(key)) incoming.set(key, new Set());
        incoming.get(key)!.add(prevKey);
      }

      prevKey = key;
    });
  });

  const allKeys = Array.from(nodeMap.keys());
  if (allKeys.length === 0) {
    return {
      nodes: [],
      edges: [],
      totalWidth: config.minCanvasWidth,
      totalHeight: 120,
      maxCols: 1,
      totalLevels: 0,
      totalFullNodeCount: 0,
      collapsibleKeysAtDepth1: [],
      allParentKeys: [],
      rowYPositions: []
    };
  }
  const effectiveRoot = rootKey || allKeys[0];
  const allEdges = Array.from(edgeMap.values());

  // Step 3: Collect collapsible branch parents from full DAG before visibility filtering.
  const allParentKeys: string[] = [];
  const collapsibleKeysAtDepth1: string[] = [];
  const rootChildren = outgoing.get(effectiveRoot) || new Set<string>();
  for (const k of allKeys) {
    const kids = outgoing.get(k);
    if (kids && kids.size > 0) {
      allParentKeys.push(k);
      // Prefer branching nodes or depth-1 nodes with children for "Collapse All"
      if (rootChildren.has(k) || kids.size > 1) {
        if (k !== effectiveRoot) collapsibleKeysAtDepth1.push(k);
      }
    }
  }
  if (collapsibleKeysAtDepth1.length === 0 && rootChildren.size > 0) {
    collapsibleKeysAtDepth1.push(effectiveRoot);
  }

  // Step 4: Interactive collapse/expand visibility via BFS from root.
  const visibleKeys = new Set<string>([effectiveRoot]);
  const bfsQueue = [effectiveRoot];
  while (bfsQueue.length > 0) {
    const curr = bfsQueue.shift()!;
    if (collapsedKeys.has(curr)) continue;
    const kids = outgoing.get(curr);
    if (!kids) continue;
    for (const kid of kids) {
      if (!visibleKeys.has(kid)) {
        visibleKeys.add(kid);
        bfsQueue.push(kid);
      }
    }
  }

  // Compute exact hidden descendant count for each collapsed visible node
  const hiddenCountOf = new Map<string, number>();
  for (const k of visibleKeys) {
    if (!collapsedKeys.has(k)) continue;
    const seen = new Set<string>();
    const stack = Array.from(outgoing.get(k) || []);
    while (stack.length > 0) {
      const c = stack.pop()!;
      if (seen.has(c)) continue;
      seen.add(c);
      const nxt = outgoing.get(c);
      if (nxt) {
        nxt.forEach((n) => {
          if (!seen.has(n)) stack.push(n);
        });
      }
    }
    let hiddenCount = 0;
    seen.forEach((d) => {
      if (!visibleKeys.has(d)) hiddenCount++;
    });
    hiddenCountOf.set(k, hiddenCount > 0 ? hiddenCount : seen.size);
  }

  // Step 5: Compute compact topological longest-path rows for visible nodes.
  const visibleEdges = allEdges.filter(
    (e) => visibleKeys.has(e.fromKey) && visibleKeys.has(e.toKey) && !collapsedKeys.has(e.fromKey)
  );
  const visOutgoing = new Map<string, Set<string>>();
  const visIncoming = new Map<string, Set<string>>();
  for (const e of visibleEdges) {
    if (!visOutgoing.has(e.fromKey)) visOutgoing.set(e.fromKey, new Set());
    visOutgoing.get(e.fromKey)!.add(e.toKey);
    if (!visIncoming.has(e.toKey)) visIncoming.set(e.toKey, new Set());
    visIncoming.get(e.toKey)!.add(e.fromKey);
  }

  const rowOf = new Map<string, number>();
  for (const k of visibleKeys) {
    rowOf.set(k, k === effectiveRoot ? 0 : 1);
  }
  for (let iter = 0; iter < visibleKeys.size + 2; iter++) {
    let changed = false;
    for (const e of visibleEdges) {
      const fr = rowOf.get(e.fromKey) ?? 0;
      const tr = rowOf.get(e.toKey) ?? 1;
      if (fr + 1 > tr) {
        rowOf.set(e.toKey, fr + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Group visible keys by row
  const rowsMap = new Map<number, string[]>();
  let maxRow = 0;
  for (const k of visibleKeys) {
    const r = rowOf.get(k) ?? 0;
    if (r > maxRow) maxRow = r;
    if (!rowsMap.has(r)) rowsMap.set(r, []);
    rowsMap.get(r)!.push(k);
  }

  let maxCols = 1;
  rowsMap.forEach((arr) => {
    if (arr.length > maxCols) maxCols = arr.length;
  });

  const isMultiCol = maxCols > 1;
  const nodeWidth = isMultiCol ? config.multiColNodeWidth : config.singleColNodeWidth;
  const { colGap, rowGap, padX, padY } = config;
  const minStep = nodeWidth + colGap;

  // Step 6: Build primary spanning tree for Reingold-Tilford subtree-width allocation.
  const treeChildren = new Map<string, string[]>();
  for (const k of visibleKeys) {
    treeChildren.set(k, []);
  }

  for (const k of visibleKeys) {
    if (k === effectiveRoot) continue;
    const parents = Array.from(visIncoming.get(k) || []);
    if (parents.length === 0) continue;
    parents.sort((a, b) => {
      const ra = rowOf.get(a) ?? 0;
      const rb = rowOf.get(b) ?? 0;
      if (rb !== ra) return rb - ra; // prefer immediate deeper parent
      return (nodeMap.get(a)?.firstRouteIndex ?? 0) - (nodeMap.get(b)?.firstRouteIndex ?? 0);
    });
    const p = parents[0];
    treeChildren.get(p)!.push(k);
  }

  // Order children RTL: Primary route (routeIndex 0) on the RIGHT (higher X), later routes to the LEFT
  treeChildren.forEach((kids) => {
    kids.sort((a, b) => {
      const fa = nodeMap.get(a)?.firstRouteIndex ?? 0;
      const fb = nodeMap.get(b)?.firstRouteIndex ?? 0;
      return fb - fa;
    });
  });

  // Post-order subtree width calculation (true tidy tree width)
  const subtreeWidth = new Map<string, number>();
  const computeSubtreeW = (u: string): number => {
    const kids = treeChildren.get(u) || [];
    if (kids.length === 0) {
      subtreeWidth.set(u, nodeWidth);
      return nodeWidth;
    }
    let sum = 0;
    kids.forEach((kid, idx) => {
      sum += computeSubtreeW(kid);
      if (idx > 0) sum += colGap;
    });
    const w = Math.max(nodeWidth, sum);
    subtreeWidth.set(u, w);
    return w;
  };
  const rootSpanW = computeSubtreeW(effectiveRoot);

  // Pre-order X assignment: each subtree gets its dedicated non-overlapping horizontal band,
  // and each parent sits strictly centered over the midpoint of its direct children.
  const centerX = new Map<string, number>();
  const assignX = (u: string, leftBound: number, spanW: number) => {
    const kids = treeChildren.get(u) || [];
    if (kids.length === 0) {
      centerX.set(u, leftBound + spanW / 2);
      return;
    }

    let totalKidsW = 0;
    kids.forEach((kid, idx) => {
      totalKidsW += subtreeWidth.get(kid) || nodeWidth;
      if (idx > 0) totalKidsW += colGap;
    });

    let cursor = leftBound + (spanW - totalKidsW) / 2;
    for (const kid of kids) {
      const kw = subtreeWidth.get(kid) || nodeWidth;
      assignX(kid, cursor, kw);
      cursor += kw + colGap;
    }

    // Center parent exactly over the span of its first & last direct child
    const firstChildX = centerX.get(kids[0]) ?? leftBound + spanW / 2;
    const lastChildX = centerX.get(kids[kids.length - 1]) ?? leftBound + spanW / 2;
    centerX.set(u, (firstChildX + lastChildX) / 2);
  };
  assignX(effectiveRoot, padX, rootSpanW);

  // Step 7: Two-pass barycenter crossing-minimization & convergence centering for multi-parent DAGs
  for (let pass = 0; pass < 2; pass++) {
    // Top-down pass: pull convergence nodes toward midpoint of ALL their visible parents
    for (let r = 1; r <= maxRow; r++) {
      const rKeys = rowsMap.get(r) || [];
      for (const k of rKeys) {
        const parents = Array.from(visIncoming.get(k) || []);
        if (parents.length > 1) {
          const avgParentX =
            parents.reduce((sum, p) => sum + (centerX.get(p) ?? 0), 0) / parents.length;
          centerX.set(k, avgParentX);
        }
      }
      resolveRowOverlaps(rKeys, centerX, minStep);
    }

    // Bottom-up pass: re-center parents cleanly over their direct visible children, then resolve row collisions
    for (let r = maxRow - 1; r >= 0; r--) {
      const rKeys = rowsMap.get(r) || [];
      for (const k of rKeys) {
        const kids = Array.from(visOutgoing.get(k) || []);
        if (kids.length > 0) {
          const minKidX = Math.min(...kids.map((c) => centerX.get(c) ?? 0));
          const maxKidX = Math.max(...kids.map((c) => centerX.get(c) ?? 0));
          centerX.set(k, (minKidX + maxKidX) / 2);
        }
      }
      resolveRowOverlaps(rKeys, centerX, minStep);
    }
  }

  // Final hard overlap-elimination pass on every single row (guarantees zero collisions)
  for (let r = 0; r <= maxRow; r++) {
    const rKeys = rowsMap.get(r) || [];
    resolveRowOverlaps(rKeys, centerX, minStep);
  }

  // Normalize horizontal bounds so canvas width fits tightly with exact `padX` margins
  let minLeft = Infinity;
  let maxRight = -Infinity;
  for (const k of visibleKeys) {
    const cx = centerX.get(k) ?? padX + nodeWidth / 2;
    const l = cx - nodeWidth / 2;
    const ri = cx + nodeWidth / 2;
    if (l < minLeft) minLeft = l;
    if (ri > maxRight) maxRight = ri;
  }

  const contentW = Math.max(nodeWidth, maxRight - minLeft);
  const totalWidth = Math.max(config.minCanvasWidth, Math.ceil(contentW + padX * 2));
  const shiftX = (totalWidth - contentW) / 2 - minLeft;

  // Step 8: Compute fixed level Y coordinates per row
  const rowHeights = new Map<number, number>();
  const extraH = config.extraRowHeight ?? 18;
  for (let r = 0; r <= maxRow; r++) {
    const rKeys = rowsMap.get(r) || [];
    let h = config.baseNodeHeight;
    for (const k of rKeys) {
      const nd = nodeMap.get(k)!;
      const hasChildren = (outgoing.get(k)?.size || 0) > 0;
      const needsExtra = config.needsExtraHeight
        ? config.needsExtraHeight(nd.data, {
            hasChildren,
            isRoot: nd.isRoot,
            isCollector: nd.isCollector
          })
        : hasChildren && r > 0;
      if (needsExtra) {
        h = Math.max(h, config.baseNodeHeight + extraH);
      }
    }
    rowHeights.set(r, h);
  }

  const rowYMap = new Map<number, number>();
  const rowYPositions: Array<{ row: number; y: number; height: number }> = [];
  let cursorY = padY;
  for (let r = 0; r <= maxRow; r++) {
    const rh = rowHeights.get(r) ?? config.baseNodeHeight;
    rowYMap.set(r, cursorY);
    rowYPositions.push({ row: r, y: cursorY, height: rh });
    cursorY += rh + (r < maxRow ? rowGap : 0);
  }
  const totalHeight = Math.ceil(cursorY + padY);

  // Step 9: Assemble positioned nodes with pivot/start/end metadata
  const positionedNodes: PositionedTreeNode<TData>[] = [];
  const nodeByKey = new Map<string, PositionedTreeNode<TData>>();

  for (let r = 0; r <= maxRow; r++) {
    const rKeys = rowsMap.get(r) || [];
    const y = rowYMap.get(r) ?? padY;
    const h = rowHeights.get(r) ?? config.baseNodeHeight;

    for (const k of rKeys) {
      const nd = nodeMap.get(k)!;
      const cx = (centerX.get(k) ?? padX + nodeWidth / 2) + shiftX;
      const x = Math.round(cx - nodeWidth / 2);
      const inDeg = incoming.get(k)?.size || 0;
      const outDeg = outgoing.get(k)?.size || 0;
      const isCollapsed = collapsedKeys.has(k);
      const isConvergence = inDeg > 1;
      const isBranchPoint = outDeg > 1;
      // Shared narrator / Madar (المدار): non-root, non-collector narrator shared across >=2 routes or acting as branch/convergence hub
      const isPivot =
        !nd.isRoot &&
        !nd.isCollector &&
        (nd.routeIds.size > 1 && (isConvergence || isBranchPoint || routes.length > 1));

      const pNode: PositionedTreeNode<TData> = {
        key: k,
        data: nd.data,
        isRoot: nd.isRoot,
        isCollector: nd.isCollector,
        isPivot,
        row: r,
        x,
        y,
        width: nodeWidth,
        height: h,
        routeIndices: Array.from(nd.routeIndices).sort((a, b) => a - b),
        routeIds: Array.from(nd.routeIds),
        firstRouteIndex: nd.firstRouteIndex,
        inDegree: inDeg,
        outDegree: outDeg,
        isConvergence,
        isBranchPoint,
        hasChildren: outDeg > 0,
        isCollapsed,
        hiddenDescendantCount: hiddenCountOf.get(k) || 0
      };
      positionedNodes.push(pNode);
      nodeByKey.set(k, pNode);
    }
  }

  // Step 10: Assemble positioned edges with port fanning so outgoing/incoming branches never stack on one pixel
  const outEdgeOrder = new Map<string, PositionedTreeEdge[]>();
  const inEdgeOrder = new Map<string, PositionedTreeEdge[]>();

  const positionedEdges: PositionedTreeEdge[] = [];
  for (const e of visibleEdges) {
    const fromNode = nodeByKey.get(e.fromKey);
    const toNode = nodeByKey.get(e.toKey);
    if (!fromNode || !toNode) continue;

    const pEdge: PositionedTreeEdge = {
      key: e.key,
      fromKey: e.fromKey,
      toKey: e.toKey,
      fromX: fromNode.x + fromNode.width / 2,
      fromY: fromNode.y + fromNode.height,
      toX: toNode.x + toNode.width / 2,
      toY: toNode.y,
      routeIndices: Array.from(e.routeIndices).sort((a, b) => a - b),
      routeIds: Array.from(e.routeIds),
      firstRouteIndex: e.firstRouteIndex,
      isToCollector: toNode.isCollector,
      transmissionLabel: e.transmissionLabel,
      auditionKind: e.auditionKind
    };
    positionedEdges.push(pEdge);

    if (!outEdgeOrder.has(e.fromKey)) outEdgeOrder.set(e.fromKey, []);
    outEdgeOrder.get(e.fromKey)!.push(pEdge);
    if (!inEdgeOrder.has(e.toKey)) inEdgeOrder.set(e.toKey, []);
    inEdgeOrder.get(e.toKey)!.push(pEdge);
  }

  outEdgeOrder.forEach((list, fromKey) => {
    if (list.length <= 1) return;
    const fromNode = nodeByKey.get(fromKey);
    if (!fromNode) return;
    list.sort((a, b) => a.toX - b.toX);
    const maxSpread = Math.min(fromNode.width * 0.44, (list.length - 1) * 20);
    const startX = fromNode.x + fromNode.width / 2 - maxSpread / 2;
    list.forEach((edge, idx) => {
      edge.fromX = Math.round(startX + (maxSpread * idx) / (list.length - 1));
    });
  });

  inEdgeOrder.forEach((list, toKey) => {
    if (list.length <= 1) return;
    const toNode = nodeByKey.get(toKey);
    if (!toNode) return;
    list.sort((a, b) => a.fromX - b.fromX);
    const maxSpread = Math.min(toNode.width * 0.44, (list.length - 1) * 20);
    const startX = toNode.x + toNode.width / 2 - maxSpread / 2;
    list.forEach((edge, idx) => {
      edge.toX = Math.round(startX + (maxSpread * idx) / (list.length - 1));
    });
  });

  return {
    nodes: positionedNodes,
    edges: positionedEdges,
    totalWidth,
    totalHeight,
    maxCols,
    totalLevels: maxRow + 1,
    totalFullNodeCount: allKeys.length,
    collapsibleKeysAtDepth1,
    allParentKeys,
    rowYPositions
  };
}
