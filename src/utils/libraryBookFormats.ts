import JSZip from 'jszip';

export type BookFileFormat = 'pdf' | 'epub' | 'images' | 'unsupported';

export interface FormatInspectionResult {
  format: BookFileFormat;
  extension: string;
  mime: string;
  isHtml: boolean;
  unsupportedReasonAr?: string;
}

export interface EpubBookPage {
  pageNumber: number;
  chapterTitle: string;
  paragraphs: Array<{ kind: 'heading' | 'paragraph'; text: string }>;
}

export interface ImageBookPage {
  pageNumber: number;
  label: string;
  objectUrl: string;
}

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'cbz']);
const UNSUPPORTED_DESCRIPTIONS: Record<string, string> = {
  djvu: 'ملف بصيغة DjVu غير مدعوم مباشرة في متصفحات الويب.',
  doc: 'مستند Word قديم (.doc) غير مدعوم للعرض ككتاب إلكتروني.',
  docx: 'مستند Word (.docx) غير مدعوم حالياً في قارئ الكتب.',
  mobi: 'صيغة Kindle (.mobi) مغلقة وغير مدعومة مباشرة؛ يُنصح بصيغة PDF أو EPUB.',
  azw3: 'صيغة Kindle (.azw3) محمية وغير مدعومة مباشرة.',
  rar: 'أرشيف مضغوط (.rar) غير مدعوم للفتح المباشر داخل القارئ.',
  html: 'الرابط يُرجع صفحة ويب (HTML) بدلاً من ملف كتاب فعلي.',
  htm: 'الرابط يُرجع صفحة ويب (HTML) بدلاً من ملف كتاب فعلي.'
};

export function extractFileExtension(nameOrUrl: string): string {
  const clean = (nameOrUrl || '').split('?')[0].split('#')[0].trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot === -1 || lastDot === clean.length - 1) return '';
  return clean.slice(lastDot + 1);
}

export function detectBookFormatByName(nameOrUrl: string): FormatInspectionResult {
  const ext = extractFileExtension(nameOrUrl);
  if (ext === 'pdf') {
    return { format: 'pdf', extension: 'pdf', mime: 'application/pdf', isHtml: false };
  }
  if (ext === 'epub') {
    return { format: 'epub', extension: 'epub', mime: 'application/epub+zip', isHtml: false };
  }
  if (IMAGE_EXTENSIONS.has(ext)) {
    return {
      format: 'images',
      extension: ext,
      mime: ext === 'cbz' ? 'application/zip' : `image/${ext === 'jpg' ? 'jpeg' : ext}`,
      isHtml: false
    };
  }
  return {
    format: 'unsupported',
    extension: ext || 'unknown',
    mime: 'application/octet-stream',
    isHtml: ext === 'html' || ext === 'htm',
    unsupportedReasonAr:
      UNSUPPORTED_DESCRIPTIONS[ext] ||
      `صيغة الملف (${ext ? `.${ext}` : 'غير معروفة'}) غير مدعومة حالياً في قارئ الكتب؛ الصيغ المدعومة هي: PDF وEPUB والصور المجمعة.`
  };
}

export function inspectBookBytes(bytes: Uint8Array, nameOrUrl: string): FormatInspectionResult {
  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 128)))
    .trimStart()
    .toLowerCase();

  if (
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<head') ||
    headText.startsWith('<body')
  ) {
    return {
      format: 'unsupported',
      extension: 'html',
      mime: 'text/html',
      isHtml: true,
      unsupportedReasonAr: 'أرجع مصدر الملف صفحة ويب (HTML) بدلاً من ملف الكتاب الفعلي.'
    };
  }

  if (bytes.length >= 5 && headText.startsWith('%pdf-')) {
    return { format: 'pdf', extension: 'pdf', mime: 'application/pdf', isHtml: false };
  }

  // ZIP signature (EPUB or CBZ image archive)
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const ext = extractFileExtension(nameOrUrl);
    if (ext === 'epub') {
      return { format: 'epub', extension: 'epub', mime: 'application/epub+zip', isHtml: false };
    }
    if (ext === 'cbz' || ext === 'zip') {
      return { format: 'images', extension: ext, mime: 'application/zip', isHtml: false };
    }
    return {
      format: 'unsupported',
      extension: ext || 'zip',
      mime: 'application/zip',
      isHtml: false,
      unsupportedReasonAr: 'ملف مضغوط (.zip) ليس بصيغة EPUB أو ألبوم صور CBZ مدعوم.'
    };
  }

  // JPEG / PNG / WEBP / GIF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { format: 'images', extension: 'jpg', mime: 'image/jpeg', isHtml: false };
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { format: 'images', extension: 'png', mime: 'image/png', isHtml: false };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { format: 'images', extension: 'webp', mime: 'image/webp', isHtml: false };
  }
  if (bytes.length >= 6 && headText.startsWith('gif8')) {
    return { format: 'images', extension: 'gif', mime: 'image/gif', isHtml: false };
  }

  const byName = detectBookFormatByName(nameOrUrl);
  if (byName.format === 'pdf') {
    return {
      format: 'unsupported',
      extension: 'pdf',
      mime: 'application/octet-stream',
      isHtml: false,
      unsupportedReasonAr: 'الملف تالف أو لا يبدأ بترويسة PDF صالحة (%PDF-).'
    };
  }
  return byName;
}

export function formatLabelArabic(format: BookFileFormat): string {
  switch (format) {
    case 'pdf':
      return 'PDF';
    case 'epub':
      return 'EPUB';
    case 'images':
      return 'صور متتابعة';
    default:
      return 'صيغة غير مدعومة';
  }
}

function resolveZipRelativePath(baseDir: string, href: string): string {
  const cleanHref = decodeURIComponent(href.split('#')[0].split('?')[0]);
  if (!baseDir) return cleanHref.replace(/^\/+/, '');
  const parts = `${baseDir}/${cleanHref}`.split('/');
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}

/**
 * Safely parses an EPUB archive into paginated structured React text blocks
 * (no raw innerHTML injection) ready for smooth book-style page flipping.
 */
export async function parseEpubToPages(
  data: ArrayBuffer | Uint8Array,
  charsPerPage = 1350
): Promise<EpubBookPage[]> {
  const zip = await JSZip.loadAsync(data);
  const parser = new DOMParser();

  let opfPath = '';
  const containerFile = zip.file('META-INF/container.xml');
  if (containerFile) {
    const containerXml = await containerFile.async('string');
    const containerDoc = parser.parseFromString(containerXml, 'application/xml');
    const rootfile = containerDoc.querySelector('rootfile');
    opfPath = rootfile?.getAttribute('full-path') || '';
  }

  const spineHrefs: string[] = [];
  const baseDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';

  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath)!.async('string');
    const opfDoc = parser.parseFromString(opfXml, 'application/xml');
    const manifestMap = new Map<string, string>();
    opfDoc.querySelectorAll('manifest > item').forEach((item) => {
      const id = item.getAttribute('id');
      const href = item.getAttribute('href');
      if (id && href) manifestMap.set(id, href);
    });
    opfDoc.querySelectorAll('spine > itemref').forEach((ref) => {
      const idref = ref.getAttribute('idref');
      const href = idref ? manifestMap.get(idref) : undefined;
      if (href) spineHrefs.push(resolveZipRelativePath(baseDir, href));
    });
  }

  if (spineHrefs.length === 0) {
    zip.forEach((relativePath, file) => {
      if (!file.dir && /\.(xhtml|html|htm)$/i.test(relativePath)) {
        spineHrefs.push(relativePath);
      }
    });
    spineHrefs.sort();
  }

  const pages: EpubBookPage[] = [];
  for (let i = 0; i < spineHrefs.length; i++) {
    const entry = zip.file(spineHrefs[i]);
    if (!entry) continue;
    const htmlStr = await entry.async('string');
    const doc = parser.parseFromString(htmlStr, 'text/html');
    doc.querySelectorAll('script, style, nav, svg').forEach((el) => el.remove());

    const headingEl = doc.querySelector('h1, h2, h3, title');
    const chapterTitle = (headingEl?.textContent || `الفصل ${i + 1}`).replace(/\s+/g, ' ').trim();

    const blocks: Array<{ kind: 'heading' | 'paragraph'; text: string }> = [];
    const elements = doc.body?.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, div');
    const seen = new Set<string>();

    if (elements && elements.length > 0) {
      elements.forEach((el) => {
        // Skip wrapper divs containing block children
        if (el.tagName === 'DIV' && el.querySelector('p, h1, h2, h3, h4, div, blockquote, li')) {
          return;
        }
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!text || text.length < 2 || seen.has(text)) return;
        seen.add(text);
        const isHeading = /^H[1-4]$/.test(el.tagName);
        blocks.push({ kind: isHeading ? 'heading' : 'paragraph', text });
      });
    } else {
      const fallbackText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
      if (fallbackText) blocks.push({ kind: 'paragraph', text: fallbackText });
    }

    if (blocks.length === 0) continue;

    let currentBlocks: Array<{ kind: 'heading' | 'paragraph'; text: string }> = [];
    let currentChars = 0;

    for (const block of blocks) {
      if (currentBlocks.length > 0 && currentChars + block.text.length > charsPerPage) {
        pages.push({
          pageNumber: pages.length + 1,
          chapterTitle,
          paragraphs: currentBlocks
        });
        currentBlocks = [];
        currentChars = 0;
      }
      currentBlocks.push(block);
      currentChars += block.text.length;
    }

    if (currentBlocks.length > 0) {
      pages.push({
        pageNumber: pages.length + 1,
        chapterTitle,
        paragraphs: currentBlocks
      });
    }
  }

  if (pages.length === 0) {
    throw new Error('لم يُعثر على محتوى مقروء داخل ملف EPUB.');
  }
  return pages;
}

/**
 * Loads either a single image or a CBZ/ZIP image bundle into sequential book pages.
 */
export async function parseImageSeriesToPages(
  blob: Blob,
  nameOrUrl: string
): Promise<ImageBookPage[]> {
  const bytes = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  const isZip =
    bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

  if (!isZip) {
    return [
      {
        pageNumber: 1,
        label: nameOrUrl || 'صفحة ١',
        objectUrl: URL.createObjectURL(blob)
      }
    ];
  }

  const zip = await JSZip.loadAsync(blob);
  const imageEntries: Array<{ path: string; file: JSZip.JSZipObject }> = [];
  zip.forEach((relPath, file) => {
    if (!file.dir && /\.(png|jpe?g|webp|gif)$/i.test(relPath) && !relPath.startsWith('__MACOSX/')) {
      imageEntries.push({ path: relPath, file });
    }
  });
  imageEntries.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));

  if (imageEntries.length === 0) {
    throw new Error('لا يحتوي أرشيف الصور على صفحات مصوّرة صالحة.');
  }

  const pages: ImageBookPage[] = [];
  for (let i = 0; i < imageEntries.length; i++) {
    const imgBlob = await imageEntries[i].file.async('blob');
    pages.push({
      pageNumber: i + 1,
      label: `صفحة ${i + 1}`,
      objectUrl: URL.createObjectURL(imgBlob)
    });
  }
  return pages;
}
