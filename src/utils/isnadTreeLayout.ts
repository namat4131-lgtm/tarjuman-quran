/**
 * True Branching Hierarchical Tree / DAG Layout Engine for Hadith Isnad Diagrams.
 *
 * Guarantees:
 * 1. Strictly cycle-free top-to-bottom row assignment (never pulls later-depth narrators back to row 1).
 * 2. True horizontal branching: shared narrators merge into one node, while diverging routes
 *    receive dedicated horizontal subtree columns (Reingold-Tilford subtree-width allocation).
 * 3. Compact vertical spacing with zero blank multi-row vertical chutes:
 *    - When routes terminate at markedly different depths (>1 row apart), terminal collector leaves
 *      attach directly under each branch's final shaykh instead of stretching blank lines down.
 *    - Total height scales strictly with the longest visible route.
 * 4. Interactive branch collapse/expand via root-BFS reachability.
 */

export interface TreeRouteNodeInput<TData> {
  /** Base identity key for merging shared narrators across routes (e.g. 'prophet', 'id:umar', 'raw:...') */
  baseKey: string;
  /** Whether this node is the Prophet ﷺ root */
  isRoot?: boolean;
  /** Whether this node is a collector/book leaf */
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
  /** Card width for multi-column branching trees */
  multiColNodeWidth: number;
  /** Card width for single-column linear chains */
  singleColNodeWidth: number;
  /** Card height for normal rows */
  baseNodeHeight: number;
  /** Extra height added to rows that have a bottom action/badge row (e.g., hadith count or branch toggle) */
  extraRowHeight?: number;
  /** Horizontal gap between sibling columns */
  colGap: number;
  /** Vertical gap between adjacent levels */
  rowGap: number;
  /** Outer horizontal padding */
  padX: number;
  /** Outer vertical padding */
  padY: number;
  /** Minimum canvas width */
  minCanvasWidth: number;
  /** Merge collectors across routes when final shaykh depth spread <= this threshold (default 1) */
  collectorMergeMaxDepthDiff?: number;
  /** Set of node keys currently collapsed by user */
  collapsedKeys?: Set<string>;
  /** Optional predicate to determine if a node requires extra row height (e.g., count badge) */
  needsExtraHeight?: (data: unknown, meta: { hasChildren: boolean; isRoot: boolean; isCollector: boolean }) => boolean;
}

export interface PositionedTreeNode<TData> {
  key: string;
  data: TData;
  isRoot: boolean;
  isCollector: boolean;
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
 * Computes a smooth cubic Bézier connector path from (fx, fy) downward to (tx, ty - arrowOffset).
 * Produces clean, organic branching curves without overlapping orthogonal elbows.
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

  // Point at t = 0.5 on cubic Bézier M(fx,fy) C(fx,c1y) (tx,c2y) (tx,arrowTipStop)
  const midX = (fx + tx) * 0.5;
  const midY = 0.125 * fy + 0.375 * c1y + 0.375 * c2y + 0.125 * arrowTipStop;

  return {
    d: `M ${fx} ${fy} C ${fx} ${c1y}, ${tx} ${c2y}, ${tx} ${arrowTipStop}`,
    midX,
    midY
  };
}

/**
 * Draws the exact same smooth cubic Bézier connector onto an HTML5 Canvas 2D context for PNG/PDF exports.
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
}

/**
 * Computes a complete branching hierarchical layout from an array of routes.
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
      collapsibleKeysAtDepth1: [],
      allParentKeys: [],
      rowYPositions: []
    };
  }

  // Step 1: Check whether routes sharing the same collector baseKey terminate at very different depths.
  // If depth spread for a shared collector exceeds `collectorMergeMaxDiff`, we attach compact per-branch
  // collector leaves so short routes NEVER produce huge blank vertical chutes down to the bottom.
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

      // Split terminal collectors by their immediate parent shaykh when route depths diverge widely
      if (isCollector && splitCollectorKeys.has(item.baseKey) && prevKey) {
        key = `${item.baseKey}@after:${prevKey}`;
      }

      // Cycle prevention: if merging onto `key` would create a back-edge / cycle from `prevKey`,
      // create a depth-disambiguated node so EVERY edge stays strictly downward!
      if (prevKey && prevKey === key) {
        // Ignore accidental consecutive self-duplicate in raw parsed isnad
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
      collapsibleKeysAtDepth1: [],
      allParentKeys: [],
      rowYPositions: []
    };
  }
  const effectiveRoot = rootKey || allKeys[0];

  // Step 3: Strict topological longest-path row assignment (100% cycle-free, strictly top-to-bottom).
  const fullRowOf = new Map<string, number>();
  for (const k of allKeys) {
    fullRowOf.set(k, k === effectiveRoot ? 0 : Math.max(1, nodeMap.get(k)!.minDepth));
  }

  const allEdges = Array.from(edgeMap.values());
  for (let iter = 0; iter < allKeys.length + 2; iter++) {
    let changed = false;
    for (const e of allEdges) {
      const fr = fullRowOf.get(e.fromKey) ?? 0;
      const tr = fullRowOf.get(e.toKey) ?? 1;
      if (fr + 1 > tr) {
        fullRowOf.set(e.toKey, fr + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Collect collapsible parent keys from the full DAG (before visibility filtering)
  const allParentKeys: string[] = [];
  const collapsibleKeysAtDepth1: string[] = [];
  const rootChildren = outgoing.get(effectiveRoot) || new Set<string>();
  for (const k of allKeys) {
    const kids = outgoing.get(k);
    if (kids && kids.size > 0) {
      allParentKeys.push(k);
      if (rootChildren.has(k)) {
        collapsibleKeysAtDepth1.push(k);
      }
    }
  }
  // Fallback if direct root children don't have children (rare short chain): use root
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

  // Compute hidden descendant count for each collapsed visible node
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

  // Recompute compact rows for ONLY visible edges so collapsing deep branches shrinks the tree tightly!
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

  // Group visible keys by row to check if this is a multi-column branching tree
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

  const isMultiCol = maxCols > 1 || routes.length > 1;
  const nodeWidth = isMultiCol ? config.multiColNodeWidth : config.singleColNodeWidth;
  const { colGap, rowGap, padX, padY } = config;

  // Step 5: Build Primary Spanning Tree for True Subtree-Width Horizontal Allocation (Reingold-Tilford style)
  // Every non-root node selects its primary parent (deepest parent, breaking ties by earliest route).
  const treeChildren = new Map<string, string[]>();
  const primaryParent = new Map<string, string>();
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
      if (rb !== ra) return rb - ra; // prefer closer/deeper parent
      return (nodeMap.get(a)?.firstRouteIndex ?? 0) - (nodeMap.get(b)?.firstRouteIndex ?? 0);
    });
    const p = parents[0];
    primaryParent.set(k, p);
    treeChildren.get(p)!.push(k);
  }

  // Sort children in RTL order: Route 1 on the RIGHT (higher X), Route 2 to its LEFT, etc.
  treeChildren.forEach((kids) => {
    kids.sort((a, b) => {
      const fa = nodeMap.get(a)?.firstRouteIndex ?? 0;
      const fb = nodeMap.get(b)?.firstRouteIndex ?? 0;
      return fb - fa;
    });
  });

  // Post-order subtree width calculation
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

  // Pre-order X assignment: each branch gets its own dedicated horizontal column!
  const centerX = new Map<string, number>();
  const assignX = (u: string, leftBound: number, spanW: number) => {
    centerX.set(u, leftBound + spanW / 2);
    const kids = treeChildren.get(u) || [];
    if (kids.length === 0) return;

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
  };
  assignX(effectiveRoot, padX, rootSpanW);

  // Refinement pass for DAG convergence nodes (nodes with >1 visible parent):
  // Pull convergence nodes smoothly toward the midpoint of all their parents, then resolve any row overlaps.
  for (let r = 1; r <= maxRow; r++) {
    const rKeys = rowsMap.get(r) || [];
    for (const k of rKeys) {
      const parents = Array.from(visIncoming.get(k) || []);
      if (parents.length > 1) {
        const avgParentX =
          parents.reduce((sum, p) => sum + (centerX.get(p) ?? padX + rootSpanW / 2), 0) /
          parents.length;
        centerX.set(k, avgParentX);
      }
    }

    // Resolve any horizontal collisions on row `r` while preserving RTL ordering
    if (rKeys.length > 1) {
      rKeys.sort((a, b) => (centerX.get(a) ?? 0) - (centerX.get(b) ?? 0));
      const minStep = nodeWidth + colGap;
      for (let i = 1; i < rKeys.length; i++) {
        const prevX = centerX.get(rKeys[i - 1])!;
        const currX = centerX.get(rKeys[i])!;
        if (currX - prevX < minStep) {
          centerX.set(rKeys[i], prevX + minStep);
        }
      }
    }
  }

  // Re-center parents over their direct children on bottom-up pass when they have no siblings blocking
  for (let r = maxRow - 1; r >= 0; r--) {
    const rKeys = rowsMap.get(r) || [];
    if (rKeys.length === 1) {
      const k = rKeys[0];
      const kids = Array.from(visOutgoing.get(k) || []);
      if (kids.length > 0) {
        const minKidX = Math.min(...kids.map((c) => centerX.get(c) ?? 0));
        const maxKidX = Math.max(...kids.map((c) => centerX.get(c) ?? 0));
        centerX.set(k, (minKidX + maxKidX) / 2);
      }
    }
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

  // Step 6: Compute compact content-aware Y coordinates per row
  const rowHeights = new Map<number, number>();
  const extraH = config.extraRowHeight ?? 16;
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

  // Step 7: Assemble positioned nodes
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

      const pNode: PositionedTreeNode<TData> = {
        key: k,
        data: nd.data,
        isRoot: nd.isRoot,
        isCollector: nd.isCollector,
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
        isConvergence: inDeg > 1,
        isBranchPoint: outDeg > 1,
        hasChildren: outDeg > 0,
        isCollapsed,
        hiddenDescendantCount: hiddenCountOf.get(k) || 0
      };
      positionedNodes.push(pNode);
      nodeByKey.set(k, pNode);
    }
  }

  // Step 8: Assemble positioned edges with subtle port fanning so multiple outgoing/incoming edges stay crystal clear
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

  // Fan out outgoing ports gently across the bottom center of branching nodes
  outEdgeOrder.forEach((list, fromKey) => {
    if (list.length <= 1) return;
    const fromNode = nodeByKey.get(fromKey);
    if (!fromNode) return;
    list.sort((a, b) => a.toX - b.toX);
    const maxSpread = Math.min(fromNode.width * 0.42, (list.length - 1) * 18);
    const startX = fromNode.x + fromNode.width / 2 - maxSpread / 2;
    list.forEach((edge, idx) => {
      edge.fromX = Math.round(startX + (maxSpread * idx) / (list.length - 1));
    });
  });

  // Fan in incoming ports gently across the top center of convergence nodes
  inEdgeOrder.forEach((list, toKey) => {
    if (list.length <= 1) return;
    const toNode = nodeByKey.get(toKey);
    if (!toNode) return;
    list.sort((a, b) => a.fromX - b.fromX);
    const maxSpread = Math.min(toNode.width * 0.42, (list.length - 1) * 18);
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
    collapsibleKeysAtDepth1,
    allParentKeys,
    rowYPositions
  };
}
