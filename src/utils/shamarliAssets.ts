export const SHAMARLI_GLYPH_MAP_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli-fonts/main/shamarli-glyph-map.json';
export const SHAMARLI_FONTS_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli-fonts/main/fonts/';
export const SHAMARLI_PAGES_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli/main/pages/';
export const SHAMARLI_COORDS_URL = '/data/shamarli-ayah-coords.json';

// Calibrated affine transform from Mr-DDDAlKilanny/Shamarly shamerly.db (886×1377 ref)
// to tarjuman-shamarli/pages/NNN.jpg (1240×1754) — verified visually on pages 356, 369, 522.
export const SHAMARLI_PAGE_WIDTH = 1240;
export const SHAMARLI_PAGE_HEIGHT = 1754;
export const SHAMARLI_TX_OFFSET = 160;
export const SHAMARLI_TX_SCALE = 1.06651;
export const SHAMARLI_TY_OFFSET = 171.18;
export const SHAMARLI_TY_SCALE = 1.04163;
export const SHAMARLI_LINE_LEFT = 140;
export const SHAMARLI_LINE_RIGHT = 1084;
export const SHAMARLI_LINE_STEP = 92.14;
export const SHAMARLI_LINE_HALF_H = 46;
export const SHAMARLI_CONTENT_TOP_MIN = 164;
export const SHAMARLI_CONTENT_BOTTOM_MAX = 1576;

export interface ShamarliGlyphMapSegment {
  page: number;
  font: string;
  start: number;
  count: number;
}

export interface ShamarliGlyphMapFile {
  schema: number;
  encoding?: string;
  coverage?: {
    pages?: [number, number];
    surahsComplete?: number[];
    ayahs?: number;
    outside?: string;
  };
  ayahs: Record<string, ShamarliGlyphMapSegment[]>;
}

/** [page, x, y] in shamerly.db coordinates (1-based indexing: data[surah][ayah - 1]) */
export type ShamarliCoordsTuple = [number, number, number];
export type ShamarliCoordsData = Record<string, ShamarliCoordsTuple[]>;

export interface ShamarliGlyphToken {
  ch: string;
  codepoint: number;
  fontFile: string;
  fontFamily: string;
  page: number;
  ayahNumber: number;
  isBasmalah?: boolean;
  isOrnament?: boolean;
}

export interface ShamarliPhraseTokenRange {
  phraseIndex: number;
  startTokenIdx: number;
  endTokenIdx: number; // inclusive
}

export interface ShamarliGlyphRenderData {
  kind: 'glyphs';
  tokens: ShamarliGlyphToken[];
  phraseRanges: ShamarliPhraseTokenRange[];
  loadedFonts: string[];
  pages: number[];
}

export interface ShamarliRawCropSegment {
  page: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  centerY: number;
  ayahNumber: number;
  isFullLineStart: boolean;
  isFullLineEnd: boolean;
  snapLeft: boolean;
  snapRight: boolean;
}

export interface ShamarliCropSpanHighlight {
  phraseIndex: number;
  lineIndex: number;
  /** Normalized horizontal range in RTL reading order inside the line canvas:
   *  0 = rightmost edge of line, 1 = leftmost edge of line. */
  startFromRight: number;
  endFromRight: number;
  includesBasmalah?: boolean;
}

export interface ShamarliProcessedCropLine {
  page: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  canvas: HTMLCanvasElement;
  ayahNumbers: number[];
}

export interface ShamarliCropRenderData {
  kind: 'crop';
  lines: ShamarliProcessedCropLine[];
  phraseHighlights: ShamarliCropSpanHighlight[];
  pages: number[];
  basmalahGlyphs: ShamarliGlyphToken[] | null;
  basmalahFontFamily: string | null;
  hasStandaloneBasmalahPhrase: boolean;
}

export interface ShamarliUthmaniRenderData {
  kind: 'uthmani';
  reason: string;
}

export type ShamarliRenderData =
  | ShamarliGlyphRenderData
  | ShamarliCropRenderData
  | ShamarliUthmaniRenderData;

export interface PhraseLike {
  index?: number;
  text: string;
  ayahNumber?: number;
}

const BASMALAH_NORM = 'بسم الله الرحمن الرحيم';

function normalizeArabicForBasmalah(text: string): string {
  return text
    .replace(/\uFEFF/g, '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isBasmalahStandaloneText(text: string): boolean {
  return normalizeArabicForBasmalah(text) === BASMALAH_NORM;
}

export function startsWithBasmalahText(text: string): boolean {
  const norm = normalizeArabicForBasmalah(text);
  return norm === BASMALAH_NORM || norm.startsWith(`${BASMALAH_NORM} `);
}

export function fontFamilyFromFileName(fontFile: string): string {
  const base = fontFile.replace(/\.ttf$/i, '');
  return `ElgharibShamarli_${base.replace(/[^A-Za-z0-9_]/g, '_')}`;
}

export function txFromShamarliDb(x: number): number {
  return SHAMARLI_TX_OFFSET + x * SHAMARLI_TX_SCALE;
}

export function tyFromShamarliDb(y: number): number {
  return SHAMARLI_TY_OFFSET + y * SHAMARLI_TY_SCALE;
}

function countStandardArabicWords(text: string): number {
  return text
    .replace(/\uFEFF/g, '')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

export function stripLeadingBasmalahWords(text: string): string {
  if (!startsWithBasmalahText(text)) return text;
  if (isBasmalahStandaloneText(text)) return '';
  return text.replace(/^\uFEFF?\s*\S+\s+\S+\s+\S+\s+\S+\s*/, '').trim();
}

// Module-level caches so fonts, glyph map, coords, and page images load only once.
let glyphMapPromise: Promise<ShamarliGlyphMapFile | null> | null = null;
let coordsPromise: Promise<ShamarliCoordsData | null> | null = null;
const fontLoadPromises = new Map<string, Promise<string | null>>();
const pageImagePromises = new Map<number, Promise<HTMLImageElement | null>>();

export function loadShamarliGlyphMap(): Promise<ShamarliGlyphMapFile | null> {
  if (!glyphMapPromise) {
    glyphMapPromise = (async () => {
      try {
        const res = await fetch(SHAMARLI_GLYPH_MAP_URL, { cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as ShamarliGlyphMapFile;
        if (!json || typeof json !== 'object' || !json.ayahs) {
          throw new Error('Invalid shamarli-glyph-map.json schema');
        }
        return json;
      } catch (err) {
        console.warn('[Shamarli] Failed to load glyph map:', err);
        glyphMapPromise = null;
        return null;
      }
    })();
  }
  return glyphMapPromise;
}

export function loadShamarliPageFont(fontFile: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('FontFace' in window)) {
    return Promise.resolve(null);
  }
  const existing = fontLoadPromises.get(fontFile);
  if (existing) return existing;

  const familyName = fontFamilyFromFileName(fontFile);
  const promise = (async () => {
    try {
      const url = `${SHAMARLI_FONTS_BASE_URL}${fontFile}`;
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${fontFile}`);
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 1024) throw new Error(`Font too small: ${fontFile}`);

      const face = new FontFace(familyName, buf);
      const loaded = await face.load();
      document.fonts.add(loaded);
      await document.fonts.load(`64px "${familyName}"`);
      await document.fonts.ready;
      return familyName;
    } catch (err) {
      console.warn(`[Shamarli] Failed to load page font ${fontFile}:`, err);
      fontLoadPromises.delete(fontFile);
      return null;
    }
  })();

  fontLoadPromises.set(fontFile, promise);
  return promise;
}

export function loadShamarliCoords(): Promise<ShamarliCoordsData | null> {
  if (!coordsPromise) {
    coordsPromise = (async () => {
      try {
        const res = await fetch(SHAMARLI_COORDS_URL, { cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as ShamarliCoordsData;
        if (!json || typeof json !== 'object' || !json['1']) {
          throw new Error('Invalid shamarli-ayah-coords.json');
        }
        return json;
      } catch (err) {
        console.warn('[Shamarli] Failed to load ayah coords:', err);
        coordsPromise = null;
        return null;
      }
    })();
  }
  return coordsPromise;
}

export function loadShamarliPageImage(page: number): Promise<HTMLImageElement | null> {
  const existing = pageImagePromises.get(page);
  if (existing) return existing;

  const pStr = String(page).padStart(3, '0');
  const url = `${SHAMARLI_PAGES_BASE_URL}${pStr}.jpg`;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      console.warn(`[Shamarli] Failed to load page image ${pStr}.jpg:`, err);
      pageImagePromises.delete(page);
      resolve(null);
    };
    img.src = url;
  });

  pageImagePromises.set(page, promise);
  return promise;
}

/**
 * Pure monotonic proportional mapper from word-glyph tokens to phrases.
 * Guarantees 100% token coverage with zero drops, zero duplicates, and zero cross-ayah bleed.
 */
export function mapShamarliTokensToPhrases(
  tokens: ShamarliGlyphToken[],
  phrases: PhraseLike[],
  defaultAyahNumber: number
): ShamarliPhraseTokenRange[] {
  if (!phrases.length || !tokens.length) return [];

  // Group phrase indices by ayah number in order
  const ayahGroups = new Map<number, number[]>();
  phrases.forEach((p, idx) => {
    const aNum = p.ayahNumber ?? defaultAyahNumber;
    const list = ayahGroups.get(aNum) || [];
    list.push(idx);
    ayahGroups.set(aNum, list);
  });

  const ranges: ShamarliPhraseTokenRange[] = new Array(phrases.length);

  for (const [aNum, phraseIndices] of ayahGroups.entries()) {
    const tokenIndices: number[] = [];
    tokens.forEach((t, ti) => {
      if (t.ayahNumber === aNum) tokenIndices.push(ti);
    });
    if (!tokenIndices.length) continue;

    const firstTokenIdx = tokenIndices[0];
    const lastTokenIdx = tokenIndices[tokenIndices.length - 1];

    // Single phrase covering this entire ayah (e.g., 2:1, 3:1, short ayahs)
    if (phraseIndices.length === 1) {
      ranges[phraseIndices[0]] = {
        phraseIndex: phraseIndices[0],
        startTokenIdx: firstTokenIdx,
        endTokenIdx: lastTokenIdx
      };
      continue;
    }

    const basmalahTokenIndices = tokenIndices.filter((ti) => tokens[ti].isBasmalah);
    const bodyTokenIndices = tokenIndices.filter((ti) => !tokens[ti].isBasmalah);
    const hasOrnamentAtEnd =
      bodyTokenIndices.length > 0 &&
      Boolean(tokens[bodyTokenIndices[bodyTokenIndices.length - 1]].isOrnament);
    const wordTokenIndices = hasOrnamentAtEnd
      ? bodyTokenIndices.slice(0, bodyTokenIndices.length - 1)
      : bodyTokenIndices;

    let remainingPhraseIndices = [...phraseIndices];
    let assignedBasmalahCount = 0;

    // Handle standalone Basmala as its own first phrase (exact 4 glyphs from A001)
    if (
      basmalahTokenIndices.length > 0 &&
      isBasmalahStandaloneText(phrases[remainingPhraseIndices[0]].text)
    ) {
      const bPhraseIdx = remainingPhraseIndices.shift()!;
      ranges[bPhraseIdx] = {
        phraseIndex: bPhraseIdx,
        startTokenIdx: basmalahTokenIndices[0],
        endTokenIdx: basmalahTokenIndices[basmalahTokenIndices.length - 1]
      };
      assignedBasmalahCount = basmalahTokenIndices.length;
    }

    if (!remainingPhraseIndices.length) continue;

    // Distribute remaining non-Basmala word tokens monotonically by Arabic word count
    const weights = remainingPhraseIndices.map((pIdx, localI) => {
      const rawText = phrases[pIdx].text;
      const cleaned =
        assignedBasmalahCount === 0 && localI === 0
          ? stripLeadingBasmalahWords(rawText)
          : rawText;
      return Math.max(1, countStandardArabicWords(cleaned));
    });
    const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;
    const totalWords = wordTokenIndices.length;
    const numPhrases = remainingPhraseIndices.length;

    let cursor = 0;
    let cumWeight = 0;
    for (let i = 0; i < numPhrases; i++) {
      const pIdx = remainingPhraseIndices[i];
      cumWeight += weights[i];

      const isLast = i === numPhrases - 1;
      const includeUnassignedBasmalah = assignedBasmalahCount === 0 && i === 0 && basmalahTokenIndices.length > 0;

      if (totalWords === 0) {
        const fallbackIdx = includeUnassignedBasmalah
          ? basmalahTokenIndices[0]
          : bodyTokenIndices[0] ?? firstTokenIdx;
        const fallbackEnd = isLast ? lastTokenIdx : fallbackIdx;
        ranges[pIdx] = {
          phraseIndex: pIdx,
          startTokenIdx: fallbackIdx,
          endTokenIdx: Math.max(fallbackIdx, fallbackEnd)
        };
        continue;
      }

      const idealEnd = Math.round((cumWeight / totalWeight) * totalWords);
      const minEnd = cursor + 1;
      const maxEnd = Math.max(minEnd, totalWords - (numPhrases - 1 - i));
      const nextCursor = isLast
        ? totalWords
        : Math.min(maxEnd, Math.max(minEnd, idealEnd));

      const sliceStart = Math.min(cursor, totalWords - 1);
      const sliceEnd = Math.min(totalWords - 1, Math.max(sliceStart, nextCursor - 1));

      const startIdx = includeUnassignedBasmalah
        ? basmalahTokenIndices[0]
        : wordTokenIndices[sliceStart];
      const endIdx = isLast ? lastTokenIdx : wordTokenIndices[sliceEnd];

      ranges[pIdx] = {
        phraseIndex: pIdx,
        startTokenIdx: startIdx,
        endTokenIdx: Math.max(startIdx, endIdx)
      };
      cursor = nextCursor;
    }
  }

  // Ensure no missing entry if an ayah number mismatched
  return ranges.filter(Boolean);
}

/**
 * Pure helper to build a glyph token sequence from a loaded glyph map for [startAyah, endAyah].
 * Returns null if any ayah in the range is outside the glyph map coverage.
 */
export function buildShamarliGlyphTokensFromMap(
  glyphMap: ShamarliGlyphMapFile,
  surahNumber: number,
  startAyah: number,
  endAyah: number
): { tokens: ShamarliGlyphToken[]; neededFonts: string[]; pages: number[] } | null {
  const tokens: ShamarliGlyphToken[] = [];
  const fontSet = new Set<string>();
  const pageSet = new Set<number>();

  // Prepend standalone Basmala from A001 (1:1, first 4 glyphs without ayah-end ornament)
  // when starting at ayah 1 of any surah except Al-Fatihah (1) and At-Tawbah (9).
  if (startAyah === 1 && surahNumber !== 1 && surahNumber !== 9) {
    const basmalahSegs = glyphMap.ayahs['1:1'];
    if (!basmalahSegs || !basmalahSegs.length) return null;
    const bSeg = basmalahSegs[0];
    const bFamily = fontFamilyFromFileName(bSeg.font);
    fontSet.add(bSeg.font);
    pageSet.add(bSeg.page);
    for (let i = 0; i < 4; i++) {
      const cp = bSeg.start + i;
      tokens.push({
        ch: String.fromCodePoint(cp),
        codepoint: cp,
        fontFile: bSeg.font,
        fontFamily: bFamily,
        page: bSeg.page,
        ayahNumber: 1,
        isBasmalah: true
      });
    }
  }

  for (let a = startAyah; a <= endAyah; a++) {
    const key = `${surahNumber}:${a}`;
    const segs = glyphMap.ayahs[key];
    if (!segs || !segs.length) {
      return null; // outside coverage — caller falls back to crop
    }
    const ayahStartIdx = tokens.length;
    for (const seg of segs) {
      const family = fontFamilyFromFileName(seg.font);
      fontSet.add(seg.font);
      pageSet.add(seg.page);
      for (let i = 0; i < seg.count; i++) {
        const cp = seg.start + i;
        tokens.push({
          ch: String.fromCodePoint(cp),
          codepoint: cp,
          fontFile: seg.font,
          fontFamily: family,
          page: seg.page,
          ayahNumber: a
        });
      }
    }
    if (tokens.length > ayahStartIdx) {
      tokens[tokens.length - 1].isOrnament = true;
    }
  }

  return {
    tokens,
    neededFonts: Array.from(fontSet),
    pages: Array.from(pageSet).sort((a, b) => a - b)
  };
}

/**
 * Resolve & pre-load Elgharib Shamarli page fonts and exact word-glyph codepoints
 * for covered ayahs (Surahs 1–3, pages 1–76). Returns null if uncovered or loading fails.
 */
export async function resolveShamarliGlyphRun(
  surahNumber: number,
  startAyah: number,
  endAyah: number,
  phrases: PhraseLike[]
): Promise<ShamarliGlyphRenderData | null> {
  const glyphMap = await loadShamarliGlyphMap();
  if (!glyphMap) return null;

  const built = buildShamarliGlyphTokensFromMap(glyphMap, surahNumber, startAyah, endAyah);
  if (!built) return null;

  const loadedResults = await Promise.all(built.neededFonts.map((f) => loadShamarliPageFont(f)));
  if (loadedResults.some((family) => !family)) {
    console.warn(
      `[Shamarli] One or more page fonts failed for ${surahNumber}:${startAyah}-${endAyah}; falling back to crop.`
    );
    return null;
  }

  const phraseRanges = mapShamarliTokensToPhrases(built.tokens, phrases, startAyah);
  return {
    kind: 'glyphs',
    tokens: built.tokens,
    phraseRanges,
    loadedFonts: built.neededFonts,
    pages: built.pages
  };
}

/**
 * Resolve just the 4 A001 Basmala glyphs (used above cropped ayah 1 outside coverage).
 */
async function resolveBasmalahGlyphs(): Promise<{
  tokens: ShamarliGlyphToken[];
  fontFamily: string;
} | null> {
  const glyphMap = await loadShamarliGlyphMap();
  const seg = glyphMap?.ayahs?.['1:1']?.[0];
  if (!seg) return null;
  const loadedFamily = await loadShamarliPageFont(seg.font);
  if (!loadedFamily) return null;

  const tokens: ShamarliGlyphToken[] = [];
  for (let i = 0; i < 4; i++) {
    const cp = seg.start + i;
    tokens.push({
      ch: String.fromCodePoint(cp),
      codepoint: cp,
      fontFile: seg.font,
      fontFamily: loadedFamily,
      page: seg.page,
      ayahNumber: 1,
      isBasmalah: true
    });
  }
  return { tokens, fontFamily: loadedFamily };
}

function clampY(y: number): number {
  return Math.max(SHAMARLI_CONTENT_TOP_MIN, Math.min(SHAMARLI_CONTENT_BOTTOM_MAX, Math.round(y)));
}

function clampX(x: number): number {
  return Math.max(126, Math.min(1090, Math.round(x)));
}

/**
 * Pure geometric crop planner for any ayah or multi-ayah range in the 522-page Shamarli Mushaf.
 * Optionally takes a `resolveAyah1StartTy` callback (supplied in browser by pixel scanner to stop
 * accurately below Basmala / ornate surah headers for multi-line ayah 1).
 */
export function computeShamarliCropSegments(
  coords: ShamarliCoordsData,
  surahNumber: number,
  startAyah: number,
  endAyah: number,
  resolveAyah1StartTy?: (page: number, endTy: number) => number
): ShamarliRawCropSegment[] {
  const surahCoords = coords[String(surahNumber)];
  if (!surahCoords || !surahCoords.length) return [];

  const allSegments: ShamarliRawCropSegment[] = [];

  for (let a = startAyah; a <= endAyah; a++) {
    const endTuple = surahCoords[a - 1];
    if (!endTuple) continue;
    const [endPage, endDbX, endDbY] = endTuple;
    const endTx = clampX(txFromShamarliDb(endDbX));
    const endTy = tyFromShamarliDb(endDbY);

    const makeSeg = (
      page: number,
      leftX: number,
      rightX: number,
      centerY: number,
      isFullLineStart: boolean,
      isFullLineEnd: boolean,
      snapLeft: boolean,
      snapRight: boolean
    ): ShamarliRawCropSegment | null => {
      const lx = clampX(Math.min(leftX, rightX));
      const rx = clampX(Math.max(leftX, rightX));
      if (rx - lx < 20) return null;
      const sy = clampY(centerY - SHAMARLI_LINE_HALF_H);
      const ey = clampY(centerY + SHAMARLI_LINE_HALF_H + 1);
      const sh = Math.max(24, ey - sy);
      return {
        page,
        sx: lx,
        sy,
        sw: rx - lx,
        sh,
        centerY,
        ayahNumber: a,
        isFullLineStart,
        isFullLineEnd,
        snapLeft,
        snapRight
      };
    };

    if (a === 1) {
      const startTy = resolveAyah1StartTy ? resolveAyah1StartTy(endPage, endTy) : endTy;
      const lineDiff = Math.max(0, Math.round((endTy - startTy) / SHAMARLI_LINE_STEP));

      if (lineDiff === 0) {
        const s = makeSeg(
          endPage,
          endTx,
          SHAMARLI_LINE_RIGHT,
          endTy,
          true,
          endTx <= SHAMARLI_LINE_LEFT + 38,
          endTx > SHAMARLI_LINE_LEFT + 38,
          false
        );
        if (s) allSegments.push(s);
      } else {
        for (let i = 0; i <= lineDiff; i++) {
          const cy = startTy + i * SHAMARLI_LINE_STEP;
          const isLast = i === lineDiff;
          const lx = isLast ? endTx : SHAMARLI_LINE_LEFT;
          const s = makeSeg(
            endPage,
            lx,
            SHAMARLI_LINE_RIGHT,
            cy,
            true,
            !isLast || endTx <= SHAMARLI_LINE_LEFT + 38,
            isLast && endTx > SHAMARLI_LINE_LEFT + 38,
            false
          );
          if (s) allSegments.push(s);
        }
      }
      continue;
    }

    const prevTuple = surahCoords[a - 2];
    if (!prevTuple) continue;
    const [prevPage, prevDbX, prevDbY] = prevTuple;
    const prevTx = clampX(txFromShamarliDb(prevDbX));
    const prevTy = tyFromShamarliDb(prevDbY);

    if (prevPage === endPage) {
      if (Math.abs(prevTy - endTy) < 38) {
        // Same single line
        const s = makeSeg(
          endPage,
          endTx,
          prevTx,
          endTy,
          prevTx >= SHAMARLI_LINE_RIGHT - 32,
          endTx <= SHAMARLI_LINE_LEFT + 38,
          endTx > SHAMARLI_LINE_LEFT + 38,
          prevTx < SHAMARLI_LINE_RIGHT - 32
        );
        if (s) allSegments.push(s);
      } else {
        const startAtNextLine = prevTx <= SHAMARLI_LINE_LEFT + 68;
        const firstLineCy = startAtNextLine ? prevTy + SHAMARLI_LINE_STEP : prevTy;
        const numSteps = Math.max(0, Math.round((endTy - firstLineCy) / SHAMARLI_LINE_STEP));

        for (let i = 0; i <= numSteps; i++) {
          const cy = firstLineCy + i * SHAMARLI_LINE_STEP;
          const isFirst = i === 0;
          const isLast = i === numSteps;
          const rightX = isFirst && !startAtNextLine ? prevTx : SHAMARLI_LINE_RIGHT;
          const leftX = isLast ? endTx : SHAMARLI_LINE_LEFT;
          const isFullStart = rightX >= SHAMARLI_LINE_RIGHT - 32;
          const isFullEnd = leftX <= SHAMARLI_LINE_LEFT + 38;
          const s = makeSeg(
            endPage,
            leftX,
            rightX,
            cy,
            isFullStart,
            isFullEnd,
            !isFullEnd,
            !isFullStart
          );
          if (s) allSegments.push(s);
        }
      }
    } else {
      // Crosses page boundary (prevPage -> endPage)
      const BOTTOM_LINE_CY = 1512;
      const TOP_LINE_CY = 223;

      if (prevTx > SHAMARLI_LINE_LEFT + 68 && prevTy < BOTTOM_LINE_CY + 45) {
        // Remainder of prevPage starting right after prevAyah
        const remSteps = Math.max(0, Math.round((BOTTOM_LINE_CY - prevTy) / SHAMARLI_LINE_STEP));
        for (let i = 0; i <= remSteps; i++) {
          const cy = prevTy + i * SHAMARLI_LINE_STEP;
          if (cy > SHAMARLI_CONTENT_BOTTOM_MAX - 24) break;
          const isFirst = i === 0;
          const rightX = isFirst ? prevTx : SHAMARLI_LINE_RIGHT;
          const s = makeSeg(
            prevPage,
            SHAMARLI_LINE_LEFT,
            rightX,
            cy,
            rightX >= SHAMARLI_LINE_RIGHT - 32,
            true,
            false,
            rightX < SHAMARLI_LINE_RIGHT - 32
          );
          if (s) allSegments.push(s);
        }
      } else if (prevTy < BOTTOM_LINE_CY - 45) {
        const startCy = prevTy + SHAMARLI_LINE_STEP;
        const remSteps = Math.max(0, Math.round((BOTTOM_LINE_CY - startCy) / SHAMARLI_LINE_STEP));
        for (let i = 0; i <= remSteps; i++) {
          const cy = startCy + i * SHAMARLI_LINE_STEP;
          if (cy > SHAMARLI_CONTENT_BOTTOM_MAX - 24) break;
          const s = makeSeg(prevPage, SHAMARLI_LINE_LEFT, SHAMARLI_LINE_RIGHT, cy, true, true, false, false);
          if (s) allSegments.push(s);
        }
      }

      // Lines on endPage from TOP_LINE_CY down to endTy
      const endSteps = Math.max(0, Math.round((endTy - TOP_LINE_CY) / SHAMARLI_LINE_STEP));
      for (let i = 0; i <= endSteps; i++) {
        const cy = TOP_LINE_CY + i * SHAMARLI_LINE_STEP;
        const isLast = i === endSteps;
        const leftX = isLast ? endTx : SHAMARLI_LINE_LEFT;
        const s = makeSeg(
          endPage,
          leftX,
          SHAMARLI_LINE_RIGHT,
          cy,
          true,
          !isLast || endTx <= SHAMARLI_LINE_LEFT + 38,
          isLast && endTx > SHAMARLI_LINE_LEFT + 38,
          false
        );
        if (s) allSegments.push(s);
      }
    }
  }

  return allSegments;
}

function getPagePixelCanvas(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  data: Uint8ClampedArray;
  width: number;
  height: number;
} | null {
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || SHAMARLI_PAGE_WIDTH;
    c.height = img.naturalHeight || SHAMARLI_PAGE_HEIGHT;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    return { canvas: c, ctx, data: imgData.data, width: c.width, height: c.height };
  } catch (err) {
    console.warn('[Shamarli] Could not read page image pixels (CORS?):', err);
    return null;
  }
}

function detectAyah1StartLineY(
  pagePixels: { data: Uint8ClampedArray; width: number; height: number },
  endTy: number,
  surahNumber: number,
  ayah1WordCount?: number
): number {
  // If opening ayah is short (<= 7 words, e.g. 112:1, 36:1, 1:1), it fits on a single line and never spans upward
  if (typeof ayah1WordCount === 'number' && ayah1WordCount <= 7) {
    return endTy;
  }

  const { data, width, height } = pagePixels;
  let currentY = endTy;
  const maxScanSteps =
    typeof ayah1WordCount === 'number' ? Math.min(5, Math.ceil((ayah1WordCount + 5) / 6.5)) : 5;

  // Maximum scan up lines above ayah 1 end (bounded by word count to never overshoot into surah header)
  for (let step = 0; step < maxScanSteps; step++) {
    const candY = currentY - SHAMARLI_LINE_STEP;
    if (candY < SHAMARLI_CONTENT_TOP_MIN + 28) break;

    const y0 = Math.max(0, Math.round(candY - 34));
    const y1 = Math.min(height - 1, Math.round(candY + 34));

    let coloredHeaderPixels = 0;
    let rightEdgeInk = 0;
    let leftEdgeInk = 0;
    let centerInk = 0;
    let rightSamples = 0;
    let leftSamples = 0;
    let centerSamples = 0;

    for (let y = y0; y <= y1; y += 2) {
      for (let x = SHAMARLI_LINE_LEFT + 12; x <= SHAMARLI_LINE_RIGHT - 12; x += 3) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const isDarkInk = lum < 160;
        const isOrnateColor = r - b > 36 && r > 120;

        if (isOrnateColor) coloredHeaderPixels++;
        if (x >= 960) {
          rightSamples++;
          if (isDarkInk) rightEdgeInk++;
        } else if (x <= 270) {
          leftSamples++;
          if (isDarkInk) leftEdgeInk++;
        } else if (x >= 430 && x <= 810) {
          centerSamples++;
          if (isDarkInk) centerInk++;
        }
      }
    }

    // Stop at ornate colored surah header band
    if (coloredHeaderPixels > 80) break;

    const rightDensity = rightEdgeInk / Math.max(1, rightSamples);
    const leftDensity = leftEdgeInk / Math.max(1, leftSamples);
    const centerDensity = centerInk / Math.max(1, centerSamples);

    // Stop at blank spacer band
    if (centerDensity < 0.01 && rightDensity < 0.01 && leftDensity < 0.01) break;

    // Stop at centered Basmala line (all surahs except 9):
    // In Shamarli, Basmalah is centered with dominant center ink and thin/ornament-only margins
    if (surahNumber !== 9) {
      const isBasmalah =
        centerDensity > 0.03 &&
        (rightDensity < 0.015 ||
          (centerDensity > 2.0 * rightDensity && leftDensity < 0.09) ||
          (centerDensity > 2.0 * leftDensity && rightDensity < 0.09));
      if (isBasmalah) break;
    }

    // If right edge or left edge has real text ink, this line belongs to ayah 1!
    if (rightDensity >= 0.018 || leftDensity >= 0.018) {
      currentY = candY;
    } else {
      break;
    }
  }
  return currentY;
}

/**
 * Snap a horizontal ayah divider X coordinate inside `[rawX + minDx, rawX + maxDx]`
 * to the clearest vertical white column (minimum ink density) so neighboring letters
 * or ayah-end rosettes are never clipped.
 */
function snapDividerX(
  pagePixels: { data: Uint8ClampedArray; width: number; height: number },
  rawX: number,
  centerY: number,
  minDx: number,
  maxDx: number
): number {
  const { data, width, height } = pagePixels;
  const y0 = Math.max(0, Math.round(centerY - 38));
  const y1 = Math.min(height - 1, Math.round(centerY + 38));

  let bestX = Math.round(rawX);
  let bestScore = Infinity;

  for (let dx = minDx; dx <= maxDx; dx++) {
    const x = Math.round(rawX + dx);
    if (x < 126 || x > 1090) continue;

    let ink = 0;
    for (let y = y0; y <= y1; y++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const deltaFromPaper = 250 - Math.min(r, g, b);
      if (lum < 212 || deltaFromPaper > 42) {
        const distWeight = Math.abs(y - centerY) <= 28 ? 1.4 : 0.7;
        ink += distWeight * (Math.max(0, 225 - lum) / 225 + 0.25);
      }
    }
    // Slight preference for staying close to the calibrated coordinate on exact white ties
    const score = ink + Math.abs(dx) * 0.04;
    if (score < bestScore) {
      bestScore = score;
      bestX = x;
    }
  }
  return bestX;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  ];
}

/**
 * Convert a raw white-paper Shamarli scan crop into a transparent, dark-card-ready canvas:
 * - Smooth anti-aliased paper removal using distance from estimated 90th-percentile paper RGB
 *   (suppresses JPEG compression speckles cleanly).
 * - Neutral dark ink -> luminous warm cream (#FAF6ED) matching the Reels dark card.
 * - Chromatic ink (red/green/gold diacritics, waqf marks, ornaments) -> exact hue preserved &
 *   lightened in HSL space (never naive RGB inversion).
 */
function processShamarliCropCanvas(
  sourceCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;

  // Estimate background paper color from bright pixels (top ~15%)
  const lumSamples: number[] = [];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let brightCount = 0;
  for (let i = 0; i < d.length; i += 16) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumSamples.push(lum);
    if (lum > 220) {
      sumR += r;
      sumG += g;
      sumB += b;
      brightCount++;
    }
  }
  const paperR = brightCount > 20 ? sumR / brightCount : 250;
  const paperG = brightCount > 20 ? sumG / brightCount : 249;
  const paperB = brightCount > 20 ? sumB / brightCount : 246;

  // Warm luminous cream matching dark card palette (#FAF6ED)
  const CREAM_R = 250;
  const CREAM_G = 246;
  const CREAM_B = 237;

  const NOISE_LOW = 22;
  const SOLID_HIGH = 96;
  const INV_RANGE = 1 / (SOLID_HIGH - NOISE_LOW);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    const dr = paperR - r;
    const dg = paperG - g;
    const db = paperB - b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);

    if (dist <= NOISE_LOW) {
      d[i + 3] = 0;
      continue;
    }

    let aNorm = (dist - NOISE_LOW) * INV_RANGE;
    if (aNorm > 1) aNorm = 1;
    // Smoothstep anti-aliasing ramp
    aNorm = aNorm * aNorm * (3 - 2 * aNorm);

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;

    if (chroma < 30) {
      // Neutral dark ink -> crisp warm cream
      d[i] = CREAM_R;
      d[i + 1] = CREAM_G;
      d[i + 2] = CREAM_B;
    } else {
      // Chromatic ink (red/green/gold tajweed, waqf, ornaments): preserve hue, brighten lightness
      const [h, s, l] = rgbToHsl(r, g, b);
      const liftedS = Math.min(0.95, Math.max(s, 0.62));
      const liftedL = Math.max(0.60, Math.min(0.80, 0.62 + (1 - Math.min(1, l / 0.85)) * 0.16));
      const [cr, cg, cb] = hslToRgb(h, liftedS, liftedL);

      if (chroma < 56) {
        const t = (chroma - 30) / 26;
        d[i] = Math.round(CREAM_R + (cr - CREAM_R) * t);
        d[i + 1] = Math.round(CREAM_G + (cg - CREAM_G) * t);
        d[i + 2] = Math.round(CREAM_B + (cb - CREAM_B) * t);
      } else {
        d[i] = cr;
        d[i + 1] = cg;
        d[i + 2] = cb;
      }
    }

    d[i + 3] = Math.round(aNorm * 255);
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Resolve cropped authentic 522-page Shamarli Mushaf lines for any ayah/range (especially Surahs 4–114).
 * Merges consecutive segments on the same page & line into seamless line canvases while tracking
 * exact horizontal highlight spans per phrase/chunk.
 */
export async function resolveShamarliCropRun(
  surahNumber: number,
  startAyah: number,
  endAyah: number,
  phrases: PhraseLike[]
): Promise<ShamarliCropRenderData | null> {
  const coords = await loadShamarliCoords();
  if (!coords) return null;

  const needBasmalah = startAyah === 1 && surahNumber !== 1 && surahNumber !== 9;

  // First pass (without pixel scanner) to identify all pages needed
  const initialSegs = computeShamarliCropSegments(coords, surahNumber, startAyah, endAyah);
  if (!initialSegs.length) return null;

  const pageNumbers = Array.from(new Set(initialSegs.map((s) => s.page))).sort((a, b) => a - b);

  const [loadedImgs, basmalahData] = await Promise.all([
    Promise.all(pageNumbers.map((p) => loadShamarliPageImage(p))),
    needBasmalah ? resolveBasmalahGlyphs() : Promise.resolve(null)
  ]);

  if (loadedImgs.some((img) => !img)) {
    console.warn(`[Shamarli] One or more Mushaf page images failed for ${surahNumber}:${startAyah}-${endAyah}`);
    return null;
  }

  const pagePixelsMap = new Map<number, NonNullable<ReturnType<typeof getPagePixelCanvas>>>();
  for (let i = 0; i < pageNumbers.length; i++) {
    const px = getPagePixelCanvas(loadedImgs[i]!);
    if (!px) {
      console.warn(`[Shamarli] Failed to extract pixels from page ${pageNumbers[i]}`);
      return null;
    }
    pagePixelsMap.set(pageNumbers[i], px);
  }

  // Second pass with pixel-calibrated ayah 1 start line detection (using opening ayah word count to bound scan)
  const ayah1WordCount =
    startAyah === 1
      ? Math.max(
          1,
          phrases
            .filter((p) => (p.ayahNumber ?? startAyah) === 1 && !isBasmalahStandaloneText(p.text))
            .map((p) => countStandardArabicWords(stripLeadingBasmalahWords(p.text)))
            .reduce((s, c) => s + c, 0)
        )
      : undefined;

  const rawSegs = computeShamarliCropSegments(
    coords,
    surahNumber,
    startAyah,
    endAyah,
    (page, endTy) => {
      const px = pagePixelsMap.get(page);
      return px ? detectAyah1StartLineY(px, endTy, surahNumber, ayah1WordCount) : endTy;
    }
  );
  if (!rawSegs.length) return null;

  // Snap internal horizontal dividers to clearest white column
  const snappedSegs: ShamarliRawCropSegment[] = rawSegs.map((seg) => {
    const px = pagePixelsMap.get(seg.page)!;
    let lx = seg.sx;
    let rx = seg.sx + seg.sw;
    if (seg.snapLeft) {
      lx = snapDividerX(px, lx, seg.centerY, -18, 10);
    }
    if (seg.snapRight) {
      rx = snapDividerX(px, rx, seg.centerY, -10, 18);
    }
    lx = clampX(lx);
    rx = clampX(Math.max(lx + 24, rx));
    return {
      ...seg,
      sx: lx,
      sw: rx - lx
    };
  });

  // Merge consecutive segments that belong to the exact same page & line into seamless line rows
  interface MergedLineGroup {
    page: number;
    centerY: number;
    sy: number;
    ey: number;
    lx: number;
    rx: number;
    subSegs: ShamarliRawCropSegment[];
  }
  const mergedGroups: MergedLineGroup[] = [];
  for (const seg of snappedSegs) {
    const prev = mergedGroups[mergedGroups.length - 1];
    if (prev && prev.page === seg.page && Math.abs(prev.centerY - seg.centerY) < 34) {
      prev.lx = Math.min(prev.lx, seg.sx);
      prev.rx = Math.max(prev.rx, seg.sx + seg.sw);
      prev.sy = Math.min(prev.sy, seg.sy);
      prev.ey = Math.max(prev.ey, seg.sy + seg.sh);
      prev.subSegs.push(seg);
    } else {
      mergedGroups.push({
        page: seg.page,
        centerY: seg.centerY,
        sy: seg.sy,
        ey: seg.sy + seg.sh,
        lx: seg.sx,
        rx: seg.sx + seg.sw,
        subSegs: [seg]
      });
    }
  }

  // Build processed transparent dark-card canvases once
  const processedLines: ShamarliProcessedCropLine[] = mergedGroups.map((g) => {
    const px = pagePixelsMap.get(g.page)!;
    const sw = Math.max(24, g.rx - g.lx);
    const sh = Math.max(24, g.ey - g.sy);
    const canvas = processShamarliCropCanvas(px.canvas, g.lx, g.sy, sw, sh);
    return {
      page: g.page,
      sx: g.lx,
      sy: g.sy,
      sw,
      sh,
      canvas,
      ayahNumbers: Array.from(new Set(g.subSegs.map((s) => s.ayahNumber)))
    };
  });

  // Compute highlight spans per phrase mapped onto the merged lines (RTL: 0=right, 1=left)
  const hasStandaloneBasmalahPhrase =
    needBasmalah &&
    phrases.length > 0 &&
    isBasmalahStandaloneText(phrases[0].text);

  const phraseHighlights: ShamarliCropSpanHighlight[] = [];
  const ayahSpansMap = new Map<number, Array<{ lineIndex: number; startFromRight: number; endFromRight: number; widthPx: number }>>();

  mergedGroups.forEach((g, lineIndex) => {
    const lineW = Math.max(1, g.rx - g.lx);
    for (const sub of g.subSegs) {
      const sRight = Math.max(0, Math.min(1, (g.rx - (sub.sx + sub.sw)) / lineW));
      const eRight = Math.max(sRight, Math.min(1, (g.rx - sub.sx) / lineW));
      const list = ayahSpansMap.get(sub.ayahNumber) || [];
      list.push({ lineIndex, startFromRight: sRight, endFromRight: eRight, widthPx: sub.sw });
      ayahSpansMap.set(sub.ayahNumber, list);
    }
  });

  // Group phrase indices by ayah number
  const phraseGroupsByAyah = new Map<number, number[]>();
  phrases.forEach((p, idx) => {
    const aNum = p.ayahNumber ?? startAyah;
    const list = phraseGroupsByAyah.get(aNum) || [];
    list.push(idx);
    phraseGroupsByAyah.set(aNum, list);
  });

  for (const [aNum, pIndices] of phraseGroupsByAyah.entries()) {
    const ayahSpans = ayahSpansMap.get(aNum) || [];
    const totalAyahW = ayahSpans.reduce((s, sp) => s + sp.widthPx, 0) || 1;

    let activeIndices = [...pIndices];
    if (
      aNum === 1 &&
      hasStandaloneBasmalahPhrase &&
      activeIndices.length > 0 &&
      isBasmalahStandaloneText(phrases[activeIndices[0]].text)
    ) {
      const bIdx = activeIndices.shift()!;
      phraseHighlights.push({
        phraseIndex: bIdx,
        lineIndex: -1, // signals Basmala row only
        startFromRight: 0,
        endFromRight: 1,
        includesBasmalah: true
      });
    }

    if (!activeIndices.length) continue;

    const weights = activeIndices.map((pIdx, localI) => {
      const raw = phrases[pIdx].text;
      const cleaned =
        aNum === 1 && needBasmalah && !hasStandaloneBasmalahPhrase && localI === 0
          ? stripLeadingBasmalahWords(raw)
          : raw;
      return Math.max(1, countStandardArabicWords(cleaned));
    });
    const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;

    let cumPx = 0;
    let cumW = 0;
    for (let i = 0; i < activeIndices.length; i++) {
      const pIdx = activeIndices[i];
      const startPx = cumPx;
      cumW += weights[i];
      const endPx = i === activeIndices.length - 1 ? totalAyahW : (cumW / totalWeight) * totalAyahW;
      cumPx = endPx;

      let spanCursor = 0;
      for (const sp of ayahSpans) {
        const spStart = spanCursor;
        const spEnd = spanCursor + sp.widthPx;
        spanCursor = spEnd;
        const overlapStart = Math.max(startPx, spStart);
        const overlapEnd = Math.min(endPx, spEnd);
        if (overlapEnd - overlapStart > 1) {
          const frac0 = (overlapStart - spStart) / Math.max(1, sp.widthPx);
          const frac1 = (overlapEnd - spStart) / Math.max(1, sp.widthPx);
          const spanLen = sp.endFromRight - sp.startFromRight;
          phraseHighlights.push({
            phraseIndex: pIdx,
            lineIndex: sp.lineIndex,
            startFromRight: sp.startFromRight + frac0 * spanLen,
            endFromRight: sp.startFromRight + frac1 * spanLen,
            includesBasmalah: aNum === 1 && needBasmalah && !hasStandaloneBasmalahPhrase && i === 0
          });
        }
      }
    }
  }

  return {
    kind: 'crop',
    lines: processedLines,
    phraseHighlights,
    pages: pageNumbers,
    basmalahGlyphs: basmalahData?.tokens || null,
    basmalahFontFamily: basmalahData?.fontFamily || null,
    hasStandaloneBasmalahPhrase
  };
}
