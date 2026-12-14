/**
 * High-Resolution Branded PNG Card Exporter & Web Share Utility for Hadith Isnad Trees.
 *
 * Uses the exact same tidy-tree layout model (`isnadTreeLayout.ts`) as the interactive screen view,
 * always rendering the FULL uncollapsed tree (every node and route) into a crisp 2x PNG card
 * (logical width 1240–1600px, dynamic height) with the permanent «ترجمان القرآن» footer stamp.
 */

import { OFFICIAL_APP_LOGO_URL } from './i18n';
import { buildSmoothBranchPath, drawSmoothBranchEdgeOnCanvas } from './isnadTreeLayout';

export const APP_BRAND_NAME_AR = 'ترجمان القرآن';
export const APP_BRAND_TAGLINE_AR = 'القرآن · الأذكار · المواقيت';
export const APP_BRAND_DOMAIN = 'turjumanquran-1448.ai.studio';

export interface ExportTreeNode {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle: string;
  deathYear?: string;
  jarhLabel: string;
  jarhSolidHex: string;
  isMudallis?: boolean;
  isRoot: boolean;
  isCollector: boolean;
  isPivot: boolean;
  isConvergence: boolean;
  isBranchPoint: boolean;
  isFemale?: boolean;
  femaleLabel?: string;
  countBadge?: string;
  accentHex: string;
}

export interface ExportTreeEdge {
  key: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  isShared: boolean;
  transmissionLabel?: string;
  isExplicitSima?: boolean;
}

export interface ExportIsnadCardInput {
  /** Header subtitle — hadith title or chapter */
  hadithTitle: string;
  /** Book title (e.g. صحيح البخاري) */
  bookTitle: string;
  /** Hadith number in book */
  hadithNumber?: string;
  /** Companion narrator name if known */
  companionName?: string;
  /** Hadith authenticity grade if available */
  gradeLabel?: string;
  /** Route count label (e.g. "4 طرق موثّقة") */
  routeCountLabel?: string;
  /** Short matn text to excerpt cleanly in header */
  matnText?: string;
  /** Whether to show narrator details (death year / tabaqah) */
  showDetails: boolean;
  /** Full uncollapsed layout dimensions & elements from `computeBranchingTreeLayout` */
  layoutWidth: number;
  layoutHeight: number;
  nodes: ExportTreeNode[];
  edges: ExportTreeEdge[];
  /** Suggested slug for filename `isnad-<slug>.png` */
  fileSlug: string;
}

export interface ExportCardRenderResult {
  canvas: HTMLCanvasElement;
  logicalWidth: number;
  logicalHeight: number;
  physicalWidth: number;
  physicalHeight: number;
  treeScale: number;
  footerTopY: number;
  logoLoaded: boolean;
}

export type ShareOrDownloadOutcome =
  | { status: 'shared'; filename: string }
  | { status: 'downloaded'; filename: string }
  | { status: 'fallback-downloaded'; filename: string }
  | { status: 'error'; message: string };

const FONT_FAMILY = '"Cairo", "Tajawal", "Noto Sans Arabic", system-ui, sans-serif';
const LATIN_FONT_FAMILY = '"Noto Sans", "Segoe UI", system-ui, sans-serif';

/**
 * Waits for web fonts (`Cairo` / `Tajawal` / `Noto Sans Arabic`) to be fully loaded
 * so Arabic shaping and text measurement on Canvas are crisp and accurate.
 */
async function ensureArabicCanvasFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.allSettled([
      document.fonts.load('700 16px Cairo'),
      document.fonts.load('600 14px Cairo'),
      document.fonts.load('700 22px Cairo'),
      document.fonts.load('600 15px "Noto Sans Arabic"')
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed gracefully with system Arabic fallback fonts
  }
}

/**
 * Loads the official local app logo (`/assets/aistudio/...`) safely via same-origin Blob URL
 * so the HTMLCanvasElement is NEVER tainted by cross-origin restrictions.
 */
async function loadSameOriginLogoImage(): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;

  const tryDirectImage = (url: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  try {
    const resp = await fetch(OFFICIAL_APP_LOGO_URL, { credentials: 'same-origin' });
    if (resp.ok) {
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = await tryDirectImage(objUrl);
      URL.revokeObjectURL(objUrl);
      if (img) return img;
    }
  } catch {
    // Fallback to direct same-origin Image load
  }

  return tryDirectImage(OFFICIAL_APP_LOGO_URL);
}

/**
 * Wraps Arabic text cleanly by words into at most `maxLines` lines within `maxWidth` pixels.
 * Appends `…` only when exceeding `maxLines`.
 */
export function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (ctx.measureText(clean).width <= maxWidth) return [clean];

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines) {
          // Append ellipsis neatly to the final line
          let last = lines[maxLines - 1];
          while (last.length > 2 && ctx.measureText(`${last}…`).width > maxWidth) {
            const parts = last.split(' ');
            if (parts.length > 1) {
              parts.pop();
              last = parts.join(' ');
            } else {
              last = last.slice(0, -1);
            }
          }
          lines[maxLines - 1] = `${last}…`;
          return lines;
        }
        current = word;
      } else {
        // Single very long token
        let clipped = word;
        while (clipped.length > 2 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(`${clipped}…`);
        if (lines.length === maxLines) return lines;
        current = '';
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Sanitizes a descriptive filename `isnad-<slug>.png`.
 */
export function buildIsnadPngFilename(fileSlug: string): string {
  const cleaned = (fileSlug || 'hadith')
    .toLowerCase()
    .replace(/[^\w\u0600-\u06FF-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return `isnad-${cleaned || 'hadith'}.png`;
}

/**
 * Draws subtle Islamic geometric corner diamond ornaments onto the outer card frame.
 */
function drawCornerOrnaments(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  const drawDiamond = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawDiamond(x, y, 5.5);
  drawDiamond(x + w, y, 5.5);
  drawDiamond(x, y + h, 5.5);
  drawDiamond(x + w, y + h, 5.5);
}

/**
 * Draws one uniform-width dark-emerald/gold-harmonized node card onto the export Canvas.
 * Supports 2-line wrapped narrator name (no awkward clipping), death year, Jarh grade badge,
 * and distinct Start (Prophet ﷺ), End (Collector), and Pivot (المدار) styling.
 */
function drawBrandedTreeNode(
  ctx: CanvasRenderingContext2D,
  node: ExportTreeNode,
  showDetails: boolean
) {
  const { x, y, width: w, height: h } = node;
  const radius = 14;

  // Card palette anchored to Turjuman Al-Quran dark emerald + gold identity
  let bgTop = '#0F261E';
  let bgBottom = '#0A1A14';
  let borderColor = 'rgba(212, 175, 55, 0.45)';
  let borderWidth = 1.6;
  let titleColor = '#F8F4E8';
  let subColor = '#B6D0C4';

  if (node.isRoot) {
    bgTop = '#2D200A';
    bgBottom = '#1C1305';
    borderColor = '#E6B84C';
    borderWidth = 2.4;
    titleColor = '#FFF3CC';
    subColor = '#E5C67A';
  } else if (node.isCollector) {
    bgTop = '#0D3028';
    bgBottom = '#071E19';
    borderColor = '#34D399';
    borderWidth = 2.2;
    titleColor = '#ECFDF5';
    subColor = '#8EE4C3';
  } else if (node.isPivot) {
    bgTop = '#221E0E';
    bgBottom = '#15140A';
    borderColor = '#E5B243';
    borderWidth = 2.2;
    titleColor = '#FDF2CE';
    subColor = '#DEC78A';
  }

  // Soft shadow + gradient fill
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 5;

  const cardGrad = ctx.createLinearGradient(x, y, x, y + h);
  cardGrad.addColorStop(0, bgTop);
  cardGrad.addColorStop(1, bgBottom);
  ctx.fillStyle = cardGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.restore();

  // Outer highlight ring for Pivot / Start / End
  if (node.isPivot || node.isRoot || node.isCollector) {
    ctx.save();
    ctx.strokeStyle = node.isCollector
      ? 'rgba(52, 211, 153, 0.28)'
      : 'rgba(230, 184, 76, 0.30)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.stroke();
    ctx.restore();
  }

  // Crisp main border
  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();

  // Top role accent ribbon (thin crisp top edge highlight inside card)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, radius - 1);
  ctx.clip();
  ctx.fillStyle = node.isRoot
    ? '#E6B84C'
    : node.isCollector
    ? '#10B981'
    : node.isPivot
    ? '#D99B26'
    : node.jarhSolidHex;
  ctx.fillRect(x, y, w, 3.5);
  ctx.restore();

  ctx.save();
  ctx.direction = 'rtl';

  // Top metadata row: Role / Pivot marker (right) + Jarh wa Ta'dil grade badge (left)
  const topRowY = y + 19;

  // Jarh grade badge on the LEFT
  const jarhText = node.isMudallis ? `${node.jarhLabel} · مدلس` : node.jarhLabel;
  ctx.font = `700 9.5px ${FONT_FAMILY}`;
  const badgeTextW = Math.min(ctx.measureText(jarhText).width, w * 0.48);
  const badgeW = badgeTextW + 18;
  const badgeH = 17;
  const badgeX = x + 9;
  const badgeY = topRowY - 11;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.strokeStyle = `${node.jarhSolidHex}99`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = node.jarhSolidHex;
  ctx.beginPath();
  ctx.arc(badgeX + badgeW - 6.5, badgeY + badgeH / 2, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F3F4F6';
  ctx.font = `700 9.5px ${FONT_FAMILY}`;
  ctx.fillText(jarhText, badgeX + badgeW - 12, badgeY + 12, badgeW - 15);

  // Right-side role/pivot label if special node
  let roleTag = '';
  if (node.isRoot) roleTag = 'بداية السند';
  else if (node.isCollector) roleTag = 'المصنّف';
  else if (node.isPivot) {
    roleTag =
      node.isConvergence && node.isBranchPoint
        ? 'مدار الالتقاء والتفرّع'
        : node.isBranchPoint
        ? 'مدار التفرّع'
        : 'راوٍ مشترك';
  } else if (node.isFemale && node.femaleLabel) {
    roleTag = node.femaleLabel;
  }

  if (roleTag) {
    ctx.textAlign = 'right';
    ctx.fillStyle = node.isCollector ? '#6EE7B7' : '#F3CA6B';
    ctx.font = `700 9.5px ${FONT_FAMILY}`;
    ctx.fillText(roleTag, x + w - 10, badgeY + 12, Math.max(48, w - badgeW - 24));
  }

  // Narrator Name — cleanly wrapped up to 2 lines WITHOUT clipping!
  const nameMaxW = w - 20;
  let nameFontSize = 14;
  ctx.font = `800 ${nameFontSize}px ${FONT_FAMILY}`;
  let nameLines = wrapArabicLines(ctx, node.title, nameMaxW, 2);
  if (nameLines.length === 2 && nameLines[1].endsWith('…')) {
    nameFontSize = 12.5;
    ctx.font = `800 ${nameFontSize}px ${FONT_FAMILY}`;
    nameLines = wrapArabicLines(ctx, node.title, nameMaxW, 2);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  const lineHeight = nameFontSize + 4;
  const nameStartY = nameLines.length === 1 ? y + 46 : y + 40;
  nameLines.forEach((line, idx) => {
    ctx.fillText(line, x + w / 2, nameStartY + idx * lineHeight, nameMaxW);
  });

  // Subtitle: Tabaqah + Death Year (if available)
  if (showDetails) {
    const parts: string[] = [];
    if (node.subtitle) parts.push(node.subtitle);
    if (node.deathYear && !node.subtitle.includes(node.deathYear)) {
      parts.push(`ت ${node.deathYear}`);
    }
    const detailLine = parts.join(' · ');
    if (detailLine) {
      const subY = nameLines.length === 1 ? y + 65 : y + 73;
      ctx.fillStyle = subColor;
      ctx.font = `600 10.5px ${FONT_FAMILY}`;
      ctx.fillText(detailLine, x + w / 2, Math.min(subY, y + h - 10), w - 18);
    }
  }

  ctx.restore();
}

/**
 * Renders the COMPLETE branded Isnad Tree card onto a high-resolution (2x) HTMLCanvasElement.
 * Guarantees:
 * - Waits for web fonts (`document.fonts.ready`).
 * - Loads same-origin app logo without CORS taint.
 * - Logical width 1240–1600px, dynamic height, scale 2x.
 * - Full tree fits with zero clipping & zero overlap.
 * - Permanent bottom brand stamp («ترجمان القرآن» + logo + tagline + domain) NEVER clipped.
 */
export async function renderBrandedIsnadCardCanvas(
  input: ExportIsnadCardInput
): Promise<ExportCardRenderResult | null> {
  if (typeof document === 'undefined') return null;

  await ensureArabicCanvasFontsReady();
  const logoImg = await loadSameOriginLogoImage();

  // Compute logical card width between 1240px and 1600px
  const outerMarginX = 64;
  const desiredCardW = Math.max(1240, Math.min(1600, Math.ceil(input.layoutWidth + outerMarginX * 2)));
  const availableTreeW = desiredCardW - outerMarginX * 2;

  // Measure header lines (including optional matn excerpt) using a scratch context
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) return null;

  scratch.direction = 'rtl';
  scratch.font = `800 26px ${FONT_FAMILY}`;
  const titleLines = wrapArabicLines(scratch, input.hadithTitle, desiredCardW - 140, 2);

  const cleanMatn = (input.matnText || '').replace(/\s+/g, ' ').trim();
  let matnLines: string[] = [];
  if (cleanMatn.length > 6) {
    const excerptSrc = cleanMatn.length > 185 ? `${cleanMatn.slice(0, 182)}…` : cleanMatn;
    scratch.font = `600 15.5px ${FONT_FAMILY}`;
    matnLines = wrapArabicLines(scratch, `«${excerptSrc}»`, desiredCardW - 168, 2);
  }

  // Header height adapts cleanly to title lines + optional matn box
  const headerTopPad = 44;
  const headerKickerH = 26;
  const headerTitleH = Math.max(1, titleLines.length) * 34;
  const headerMetaH = 30;
  const matnBoxH = matnLines.length > 0 ? matnLines.length * 24 + 26 : 0;
  const headerH = headerTopPad + headerKickerH + headerTitleH + headerMetaH + matnBoxH + (matnBoxH > 0 ? 28 : 20);

  // Permanent Footer Stamp height (NEVER clipped or shrunk!)
  const footerH = 124;
  const treePadTop = 26;
  const treePadBottom = 30;

  // Compute tree scale so the ENTIRE tree fits horizontally inside `availableTreeW`
  // and safely fits under browser physical canvas height limits (max 14000px @ 2x -> 7000px logical)
  let treeScale = 1;
  if (input.layoutWidth > availableTreeW) {
    treeScale = Math.max(0.58, availableTreeW / input.layoutWidth);
  }

  const maxLogicalHeight = 6800;
  const maxTreeScaledH = Math.max(400, maxLogicalHeight - headerH - footerH - treePadTop - treePadBottom);
  if (input.layoutHeight * treeScale > maxTreeScaledH) {
    treeScale = Math.max(0.45, maxTreeScaledH / input.layoutHeight);
  }

  // If width still exceeds card after min scale, widen up to 1600px
  const scaledTreeW = input.layoutWidth * treeScale;
  const scaledTreeH = input.layoutHeight * treeScale;
  const cardW = Math.max(desiredCardW, Math.min(1600, Math.ceil(scaledTreeW + outerMarginX * 2)));
  if (scaledTreeW > cardW - outerMarginX * 2) {
    treeScale = (cardW - outerMarginX * 2) / input.layoutWidth;
  }

  const finalTreeW = input.layoutWidth * treeScale;
  const finalTreeH = input.layoutHeight * treeScale;
  const cardH = Math.ceil(headerH + treePadTop + finalTreeH + treePadBottom + footerH);
  const footerTopY = cardH - footerH;

  // High-resolution 2x scale (2480–3200px wide PNG!)
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cardW * dpr);
  canvas.height = Math.round(cardH * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  // ---------------------------------------------------------------------------
  // 1. BACKGROUND & ORNAMENTAL APP FRAME (Dark / Gold / Emerald Identity)
  // ---------------------------------------------------------------------------
  const bgGrad = ctx.createLinearGradient(0, 0, 0, cardH);
  bgGrad.addColorStop(0, '#061510');
  bgGrad.addColorStop(0.45, '#0A1E17');
  bgGrad.addColorStop(1, '#05110D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cardW, cardH);

  // Subtle top radial gold illumination behind header
  const glowGrad = ctx.createRadialGradient(cardW / 2, 70, 20, cardW / 2, 120, cardW * 0.55);
  glowGrad.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
  glowGrad.addColorStop(0.55, 'rgba(16, 120, 88, 0.08)');
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, cardW, Math.min(cardH, 520));

  // Double hairline gold frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.62)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(16, 16, cardW - 32, cardH - 32, 22);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(24, 24, cardW - 48, cardH - 48, 16);
  ctx.stroke();

  drawCornerOrnaments(ctx, 24, 24, cardW - 48, cardH - 48, '#D4AF37');

  // ---------------------------------------------------------------------------
  // 2. HEADER ZONE (Title, Source, Grade, Matn Excerpt)
  // ---------------------------------------------------------------------------
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // Ornamental gold top kicker: «شجرة إسناد الحديث»
  const kickerY = headerTopPad + 14;
  ctx.fillStyle = '#E5C168';
  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.fillText('شجرة إسناد الحديث الشريف', cardW / 2, kickerY);

  // Subtle ornamental side lines flanking the kicker
  const kickerW = ctx.measureText('شجرة إسناد الحديث الشريف').width;
  const lineHalfGap = kickerW / 2 + 18;
  const lineLen = Math.min(140, cardW * 0.16);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cardW / 2 - lineHalfGap, kickerY - 5);
  ctx.lineTo(cardW / 2 - lineHalfGap - lineLen, kickerY - 5);
  ctx.moveTo(cardW / 2 + lineHalfGap, kickerY - 5);
  ctx.lineTo(cardW / 2 + lineHalfGap + lineLen, kickerY - 5);
  ctx.stroke();

  // Main Hadith Title
  ctx.fillStyle = '#FAF5E8';
  ctx.font = `800 25px ${FONT_FAMILY}`;
  let curY = kickerY + 34;
  titleLines.forEach((line) => {
    ctx.fillText(line, cardW / 2, curY, cardW - 120);
    curY += 34;
  });

  // Clean unboxed source metadata line (Book · Number · Grade · Routes)
  const metaParts: string[] = [];
  if (input.bookTitle) {
    metaParts.push(
      input.hadithNumber ? `${input.bookTitle} (${input.hadithNumber})` : input.bookTitle
    );
  }
  if (input.companionName) metaParts.push(`الصحابي: ${input.companionName}`);
  if (input.gradeLabel) metaParts.push(`الدرجة: ${input.gradeLabel}`);
  if (input.routeCountLabel) metaParts.push(input.routeCountLabel);

  ctx.fillStyle = '#B8D4C7';
  ctx.font = `600 14px ${FONT_FAMILY}`;
  ctx.fillText(metaParts.join('   ·   '), cardW / 2, curY + 4, cardW - 110);
  curY += headerMetaH;

  // Short Matn excerpt box (if available)
  if (matnLines.length > 0) {
    const boxW = Math.min(cardW - 128, 1140);
    const boxX = (cardW - boxW) / 2;
    const boxY = curY + 4;

    ctx.fillStyle = 'rgba(212, 175, 55, 0.07)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, matnBoxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F2E7CA';
    ctx.font = `600 15.5px ${FONT_FAMILY}`;
    matnLines.forEach((line, idx) => {
      ctx.fillText(line, cardW / 2, boxY + 25 + idx * 24, boxW - 36);
    });
  }

  // Subtle divider separating Header from Tree Stage
  const headerDividerY = headerH - 4;
  const hDivGrad = ctx.createLinearGradient(60, 0, cardW - 60, 0);
  hDivGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
  hDivGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.45)');
  hDivGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
  ctx.strokeStyle = hDivGrad;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(60, headerDividerY);
  ctx.lineTo(cardW - 60, headerDividerY);
  ctx.stroke();
  ctx.restore();

  // ---------------------------------------------------------------------------
  // 3. CENTER TREE ZONE (EXACT Shared Tidy-Tree Geometry, 100% Uncollapsed)
  // ---------------------------------------------------------------------------
  const treeOffsetX = (cardW - finalTreeW) / 2;
  const treeOffsetY = headerH + treePadTop;

  ctx.save();
  ctx.translate(treeOffsetX, treeOffsetY);
  ctx.scale(treeScale, treeScale);

  // 3A. Draw all smooth cubic Bézier edges + arrowheads + transmission formula pills
  for (const edge of input.edges) {
    drawSmoothBranchEdgeOnCanvas(
      ctx,
      edge.fromX,
      edge.fromY,
      edge.toX,
      edge.toY,
      edge.color,
      edge.isShared ? 2.8 : 2.2
    );

    // Transmission formula badge («حدثنا / عن») centered at curve midpoint
    if (edge.toY - edge.fromY >= 28) {
      const { midX, midY } = buildSmoothBranchPath(edge.fromX, edge.fromY, edge.toX, edge.toY);
      const lbl = edge.transmissionLabel || 'عن';
      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `700 10px ${FONT_FAMILY}`;
      const pillW = Math.max(28, Math.min(76, ctx.measureText(lbl).width + 16));
      const pillH = 18;

      ctx.fillStyle = edge.isExplicitSima ? '#063B2C' : '#0B1C16';
      ctx.strokeStyle = edge.isExplicitSima ? '#34D399' : edge.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(midX - pillW / 2, midY - pillH / 2, pillW, pillH, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = edge.isExplicitSima ? '#A7F3D0' : '#F3E8C8';
      ctx.fillText(lbl, midX, midY + 3.8, pillW - 8);
      ctx.restore();
    }
  }

  // 3B. Draw all uniform-width narrator & collector cards
  for (const node of input.nodes) {
    drawBrandedTreeNode(ctx, node, input.showDetails);
  }

  ctx.restore();

  // ---------------------------------------------------------------------------
  // 4. PERMANENT BOTTOM BRAND STAMP FOOTER (ALWAYS VISIBLE, NEVER CLIPPED)
  // ---------------------------------------------------------------------------
  ctx.save();

  // Subtle elevated emerald-obsidian footer strip inside inner border
  const footerBandX = 28;
  const footerBandW = cardW - 56;
  const footerBandH = footerH - 28;
  const footerBandY = footerTopY + 4;

  const footGrad = ctx.createLinearGradient(footerBandX, footerBandY, footerBandX + footerBandW, footerBandY);
  footGrad.addColorStop(0, 'rgba(13, 46, 36, 0.72)');
  footGrad.addColorStop(0.5, 'rgba(10, 32, 24, 0.88)');
  footGrad.addColorStop(1, 'rgba(13, 46, 36, 0.72)');
  ctx.fillStyle = footGrad;
  ctx.beginPath();
  ctx.roundRect(footerBandX, footerBandY, footerBandW, footerBandH, 14);
  ctx.fill();

  // Elegant gold top separator rule with central diamond
  const sepGrad = ctx.createLinearGradient(footerBandX + 20, 0, footerBandX + footerBandW - 20, 0);
  sepGrad.addColorStop(0, 'rgba(212, 175, 55, 0.15)');
  sepGrad.addColorStop(0.5, 'rgba(229, 193, 104, 0.85)');
  sepGrad.addColorStop(1, 'rgba(212, 175, 55, 0.15)');
  ctx.strokeStyle = sepGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(footerBandX + 18, footerBandY);
  ctx.lineTo(footerBandX + footerBandW - 18, footerBandY);
  ctx.stroke();

  // Central ornamental gold diamond on divider
  ctx.fillStyle = '#E5C168';
  ctx.beginPath();
  ctx.moveTo(cardW / 2, footerBandY - 5);
  ctx.lineTo(cardW / 2 + 5, footerBandY);
  ctx.lineTo(cardW / 2, footerBandY + 5);
  ctx.lineTo(cardW / 2 - 5, footerBandY);
  ctx.closePath();
  ctx.fill();

  // Right side (RTL anchor): Official App Logo + «ترجمان القرآن» + «القرآن · الأذكار · المواقيت»
  const logoSize = 62;
  const logoX = footerBandX + footerBandW - 28 - logoSize;
  const logoY = footerBandY + (footerBandH - logoSize) / 2;

  // Gold-framed rounded logo emblem container
  ctx.fillStyle = '#FDFCF8';
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(logoX, logoY, logoSize, logoSize, 14);
  ctx.fill();
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(logoX + 3, logoY + 3, logoSize - 6, logoSize - 6, 11);
    ctx.clip();
    ctx.drawImage(logoImg, logoX + 3, logoY + 3, logoSize - 6, logoSize - 6);
    ctx.restore();
  } else {
    // Minimal monogram fallback ONLY if image failed to load
    ctx.fillStyle = '#0B4434';
    ctx.font = `800 24px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText('ت', logoX + logoSize / 2, logoY + logoSize / 2 + 9);
  }

  // Brand title & subtitle next to logo (to the left of the logo in RTL)
  const brandTextRightX = logoX - 18;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F7DF9C';
  ctx.font = `800 25px ${FONT_FAMILY}`;
  ctx.fillText(APP_BRAND_NAME_AR, brandTextRightX, footerBandY + footerBandH / 2 - 2);

  ctx.fillStyle = '#B8D4C7';
  ctx.font = `600 14.5px ${FONT_FAMILY}`;
  ctx.fillText(APP_BRAND_TAGLINE_AR, brandTextRightX, footerBandY + footerBandH / 2 + 24);

  // Left side (LTR domain stamp): turjumanquran-1448.ai.studio
  const domainX = footerBandX + 30;
  const domainMidY = footerBandY + footerBandH / 2;

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.font = `700 16px ${LATIN_FONT_FAMILY}`;
  const domainTextW = ctx.measureText(APP_BRAND_DOMAIN).width;
  const domainBoxW = domainTextW + 30;
  const domainBoxH = 38;

  ctx.fillStyle = 'rgba(212, 175, 55, 0.11)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(domainX, domainMidY - domainBoxH / 2, domainBoxW, domainBoxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2D68A';
  ctx.fillText(APP_BRAND_DOMAIN, domainX + 15, domainMidY + 5.5);

  ctx.restore();

  return {
    canvas,
    logicalWidth: cardW,
    logicalHeight: cardH,
    physicalWidth: canvas.width,
    physicalHeight: canvas.height,
    treeScale,
    footerTopY,
    logoLoaded: Boolean(logoImg)
  };
}

/**
 * Triggers a clean browser PNG download from a Blob without opening popups.
 */
function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Generates the branded high-resolution PNG card and either shares it via Web Share API
 * (with automatic PNG download fallback when unsupported or denied) or downloads it directly.
 */
export async function shareOrDownloadIsnadCard(
  input: ExportIsnadCardInput,
  mode: 'share' | 'download',
  shareTitle: string,
  shareText: string
): Promise<ShareOrDownloadOutcome> {
  try {
    const rendered = await renderBrandedIsnadCardCanvas(input);
    if (!rendered) {
      return { status: 'error', message: 'تعذّر إنشاء صورة شجرة الإسناد حالياً.' };
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      rendered.canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
    );
    if (!blob) {
      return { status: 'error', message: 'تعذّر تحويل مخطط الإسناد إلى ملف PNG.' };
    }

    const filename = buildIsnadPngFilename(input.fileSlug);

    if (mode === 'download') {
      triggerBlobDownload(blob, filename);
      return { status: 'downloaded', filename };
    }

    // Mode === 'share': attempt Web Share API with files first
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const file = new File([blob], filename, { type: 'image/png' });
      const navWithCanShare = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (typeof navWithCanShare.canShare === 'function' && navWithCanShare.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [file]
          });
          return { status: 'shared', filename };
        } catch {
          // User denied / browser blocked share in iframe / platform error -> automatic PNG download fallback
          triggerBlobDownload(blob, filename);
          return { status: 'fallback-downloaded', filename };
        }
      }
    }

    // Web Share with files not supported on this browser -> automatic PNG download fallback
    triggerBlobDownload(blob, filename);
    return { status: 'fallback-downloaded', filename };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء توليد الصورة.'
    };
  }
}
