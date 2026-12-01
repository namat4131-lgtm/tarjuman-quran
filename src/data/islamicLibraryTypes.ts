export type LibraryCategoryId =
  | 'aqeedah-tawheed'
  | 'hadith-sciences'
  | 'sunnah-itiqad'
  | 'fiqh-hanbali'
  | 'fiqh-shafii'
  | 'fiqh-comparative-usul'
  | 'tafsir-quran'
  | 'seerah-shamail'
  | 'history-tarajim'
  | 'sahaba-tabiun'
  | 'zuhd-raqaiq'
  | 'rudud-munazarat'
  | 'fatawa-masail'
  | 'arabic-adab'
  | 'prophetic-medicine';

export interface LibraryCategoryMeta {
  id: LibraryCategoryId;
  order: number;
  label: string;
  shortLabel: string;
  description: string;
  cardBgHex: string;
  accentHex: string;
}

export const LIBRARY_CATEGORIES: LibraryCategoryMeta[] = [
  {
    id: 'aqeedah-tawheed',
    order: 1,
    label: 'العقيدة والتوحيد',
    shortLabel: 'العقيدة والتوحيد',
    description: 'كتب التوحيد والأسماء والصفات وأصول الإيمان وكتب أئمة الدعوة والعقيدة.',
    cardBgHex: '#06684E',
    accentHex: '#059669'
  },
  {
    id: 'hadith-sciences',
    order: 2,
    label: 'الحديث النبوي وعلوم الحديث',
    shortLabel: 'الحديث وعلومه',
    description: 'الصحاح والسنن والمصنفات والمسانيد والشروح ومصطلح الحديث وعلله.',
    cardBgHex: '#1C3D7A',
    accentHex: '#2563EB'
  },
  {
    id: 'sunnah-itiqad',
    order: 3,
    label: 'السنة والاعتقاد',
    shortLabel: 'السنة والاعتقاد',
    description: 'مصنفات السنة المسندة والاعتقاد السلفي والآثار ولزوم الجماعة.',
    cardBgHex: '#0F5C73',
    accentHex: '#0284C7'
  },
  {
    id: 'fiqh-hanbali',
    order: 4,
    label: 'الفقه الحنبلي',
    shortLabel: 'الفقه الحنبلي',
    description: 'المغني والمقنع والكافي والروض المربع وكتب الفقه الحنبلي المعتمد.',
    cardBgHex: '#1E4D3A',
    accentHex: '#16A34A'
  },
  {
    id: 'fiqh-shafii',
    order: 5,
    label: 'الفقه الشافعي',
    shortLabel: 'الفقه الشافعي',
    description: 'المهذب وشرحه المجموع ومتن أبي شجاع والإقناع وكفاية الأخيار.',
    cardBgHex: '#733B87',
    accentHex: '#9333EA'
  },
  {
    id: 'fiqh-comparative-usul',
    order: 6,
    label: 'الفقه المقارن وأصول الفقه',
    shortLabel: 'الفقه المقارن والأصول',
    description: 'الفقه المقارن والإجماع وأصول الفقه ومقاصد الشريعة والسياسة الشرعية.',
    cardBgHex: '#1E3A5F',
    accentHex: '#0369A1'
  },
  {
    id: 'tafsir-quran',
    order: 7,
    label: 'التفسير وعلوم القرآن',
    shortLabel: 'التفسير وعلوم القرآن',
    description: 'التفاسير المأثورة والمحررة وأضواء البيان وعلوم القرآن ونواسخه.',
    cardBgHex: '#0D6E5B',
    accentHex: '#0D9488'
  },
  {
    id: 'seerah-shamail',
    order: 8,
    label: 'السيرة النبوية والشمائل',
    shortLabel: 'السيرة والشمائل',
    description: 'السيرة النبوية الشريفة والمغازي ودلائل النبوة والشمائل المحمدية.',
    cardBgHex: '#9C4A1A',
    accentHex: '#D97706'
  },
  {
    id: 'history-tarajim',
    order: 9,
    label: 'التاريخ الإسلامي والتراجم',
    shortLabel: 'التاريخ والتراجم',
    description: 'تاريخ الإسلام والطبري والبداية والنهاية وسير أعلام النبلاء والطبقات.',
    cardBgHex: '#7F2944',
    accentHex: '#BE123C'
  },
  {
    id: 'sahaba-tabiun',
    order: 10,
    label: 'كتب الصحابة والتابعين',
    shortLabel: 'الصحابة والتابعون',
    description: 'فضائل الصحابة وأسد الغابة وتراجم الصحابة والتابعين رضوان الله عليهم.',
    cardBgHex: '#15654B',
    accentHex: '#10B981'
  },
  {
    id: 'zuhd-raqaiq',
    order: 11,
    label: 'الزهد والرقائق والآداب',
    shortLabel: 'الزهد والرقائق والآداب',
    description: 'كتب الزهد والورع والآداب الشرعية والأذكار وأعمال القلوب والمواعظ.',
    cardBgHex: '#2E5D34',
    accentHex: '#15803D'
  },
  {
    id: 'rudud-munazarat',
    order: 12,
    label: 'الردود والمناظرات',
    shortLabel: 'الردود والمناظرات',
    description: 'كتب الرد على أهل البدع والملل والنحل وكشف الشبهات والمناظرات العلمية.',
    cardBgHex: '#7C2D12',
    accentHex: '#EA580C'
  },
  {
    id: 'fatawa-masail',
    order: 13,
    label: 'الفتاوى والمسائل',
    shortLabel: 'الفتاوى والمسائل',
    description: 'مجموع الفتاوى والدرر السنية وجامع المسائل ومجاميع فتاوى العلماء.',
    cardBgHex: '#4C1D95',
    accentHex: '#7C3AED'
  },
  {
    id: 'arabic-adab',
    order: 14,
    label: 'اللغة والأدب',
    shortLabel: 'اللغة والأدب',
    description: 'غريب الحديث واللغة والأدب والأخبار والشعر والديوان واللطائف الأدبية.',
    cardBgHex: '#5B4636',
    accentHex: '#92400E'
  },
  {
    id: 'prophetic-medicine',
    order: 15,
    label: 'الطب النبوي',
    shortLabel: 'الطب النبوي',
    description: 'الطب النبوي لابن القيم وموسوعات التداوي والهدي النبوي في الصحة.',
    cardBgHex: '#0E7490',
    accentHex: '#0891B2'
  }
];

export type BookFileStatus =
  | 'pdf-attached'
  | 'awaiting-pdf'
  | 'needs-review'
  | 'upload-failed';

export interface LibraryAuthorRecord {
  id: string;
  name: string;
  shortName: string;
  deathYear?: string;
  specialties: string[];
  bio: string;
  cardColorHex: string;
}

export interface LibraryPdfAttachment {
  id: string;
  fileName: string;
  originalName: string;
  fileSizeBytes: number;
  pdfUrl: string;
  volumeNumber?: string;
  volumeTitle?: string;
  uploadedAt: string;
}

export interface LibraryVolumeItem {
  id: string;
  number: string;
  title: string;
  description?: string;
  pdfAttachmentId?: string;
  pdfUrl?: string;
  pdfFileName?: string;
  fileSizeBytes?: number;
  status: BookFileStatus;
}

export interface LibraryBookRecord {
  id: string;
  title: string;
  alternativeTitles: string[];
  authorId: string;
  authorName: string;
  primaryCategory: LibraryCategoryId;
  secondaryCategories: LibraryCategoryId[];
  summary: string;
  volumesCount: number;
  volumesCountLabel: string;
  partNumber?: string;
  bundledFilesNote?: string;
  volumes: LibraryVolumeItem[];
  pdfAttachments: LibraryPdfAttachment[];
  status: BookFileStatus;
  lastUploadError?: string;
  needsReview?: boolean;
  reviewNote?: string;
  externalUrl?: string;
  externalSourceName?: string;
  deleted?: boolean;
  deletedAt?: string;
  mergedFromIds?: string[];
  updatedAt?: string;
}

export interface LibraryAuditMetadata {
  extractedTitlesCount: number;
  mergedDuplicatesCount: number;
  notAddedCount: number;
  deduplicationNotes: string[];
  excludedEntries: Array<{
    rawTitle: string;
    reason: string;
  }>;
  lastUpdatedAt: string;
}

export interface LibraryReportSnapshot {
  extractedTitlesCount: number;
  authorsCount: number;
  addedBooksCount: number;
  mergedDuplicatesCount: number;
  notAddedCount: number;
  booksWithPdfCount: number;
  booksAwaitingPdfCount: number;
  needsReviewCount: number;
  uploadFailedCount: number;
  deletedBooksCount: number;
  totalVolumesCount: number;
  totalPdfFilesCount: number;
  deduplicationNotes: string[];
  excludedEntries: Array<{ rawTitle: string; reason: string }>;
}

export function normalizeLibraryArabic(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function isSameBookIdentity(
  candidate: { title: string; authorName: string; authorId?: string },
  existing: LibraryBookRecord
): boolean {
  const cTitle = normalizeLibraryArabic(candidate.title);
  const cAuthor = normalizeLibraryArabic(candidate.authorName);
  const eTitle = normalizeLibraryArabic(existing.title);
  const eAuthor = normalizeLibraryArabic(existing.authorName);

  if (!cTitle || !eTitle) return false;
  const sameAuthor =
    (candidate.authorId && existing.authorId && candidate.authorId === existing.authorId) ||
    (cAuthor && eAuthor && (cAuthor === eAuthor || cAuthor.includes(eAuthor) || eAuthor.includes(cAuthor)));
  if (!sameAuthor) return false;

  if (cTitle === eTitle) return true;
  return existing.alternativeTitles.some((alt) => normalizeLibraryArabic(alt) === cTitle);
}

export function matchesLibrarySearch(
  book: LibraryBookRecord,
  rawQuery: string,
  categoryMap?: Map<LibraryCategoryId, LibraryCategoryMeta>
): boolean {
  const q = normalizeLibraryArabic(rawQuery);
  if (!q) return true;
  const catNames = [book.primaryCategory, ...book.secondaryCategories]
    .map((cid) => categoryMap?.get(cid)?.label || '')
    .join(' ');
  const volumeTitles = book.volumes.map((v) => `${v.number} ${v.title} ${v.description || ''}`).join(' ');
  const haystack = normalizeLibraryArabic(
    [
      book.title,
      book.alternativeTitles.join(' '),
      book.authorName,
      catNames,
      book.summary,
      book.bundledFilesNote || '',
      book.reviewNote || '',
      volumeTitles
    ].join(' ')
  );
  const tokens = q.split(' ').filter(Boolean);
  return tokens.every((tok) => haystack.includes(tok));
}

export function formatFileSizeArabic(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 بايت';
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}
