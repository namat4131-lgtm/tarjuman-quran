import {
  LIBRARY_CATEGORIES,
  type LibraryAuditMetadata,
  type LibraryAuthorRecord,
  type LibraryBookRecord,
  type LibraryCategoryId,
  type LibraryVolumeItem,
  type BookFileStatus,
  isSameBookIdentity,
  matchesLibrarySearch,
  normalizeLibraryArabic,
  formatFileSizeArabic
} from './islamicLibraryTypes.ts';
import { CATALOG_GROUPS_PART1, type CompactAuthorGroupSeed } from './islamicLibraryCatalogPart1.ts';
import {
  CATALOG_GROUPS_PART2,
  DEDUPLICATION_AUDIT_NOTES,
  EXCLUDED_ENTRIES_AUDIT,
  MERGED_DUPLICATE_RECORDS_COUNT
} from './islamicLibraryCatalogPart2.ts';

export {
  LIBRARY_CATEGORIES,
  isSameBookIdentity,
  matchesLibrarySearch,
  normalizeLibraryArabic,
  formatFileSizeArabic
};
export type {
  LibraryAuditMetadata,
  LibraryAuthorRecord,
  LibraryBookRecord,
  LibraryCategoryId,
  LibraryVolumeItem,
  BookFileStatus
};

const ALL_AUTHOR_GROUPS: CompactAuthorGroupSeed[] = [
  ...CATALOG_GROUPS_PART1,
  ...CATALOG_GROUPS_PART2
];

function makeSlugId(authorId: string, index: number): string {
  return `book-${authorId}-${index + 1}`;
}

const PERMANENTLY_REMOVED_SEED_AUTHOR_IDS = new Set([
  'abu-hamzah-al-muhajir',
  'abd-al-rahman-al-dawsari',
  'ali-al-khudayr',
  'abu-al-nur-al-maqdisi'
]);

const PERMANENTLY_REMOVED_SEED_BOOK_IDS = new Set([
  'book-muhammad-ibn-abd-al-wahhab-5',
  'book-muhammad-ibn-abd-al-wahhab-13',
  'book-muhammad-ibn-abd-al-wahhab-27',
  'book-muhammad-ibn-abd-al-wahhab-28',
  'book-muhammad-ibn-abd-al-wahhab-30',
  'book-abd-al-rahman-al-dawsari-1',
  'book-abd-al-rahman-al-dawsari-2',
  'book-abd-al-rahman-al-dawsari-3',
  'book-abd-al-rahman-al-dawsari-4',
  'book-aba-butayn-3',
  'book-muhammad-ibn-nasr-al-marwazi-3',
  'book-hafiz-al-hakami-2',
  'book-al-tabari-4',
  'book-al-tabari-6',
  'book-yahya-ibn-main-1',
  'book-ibn-waddah-1',
  'book-al-shawkani-6',
  'book-unverified-attribution-group-2',
  'book-imam-al-bukhari-6',
  'book-al-karaji-1',
  'book-al-nawawi-1',
  'book-al-nawawi-5',
  'book-hamad-ibn-muammar-3',
  'book-hamad-ibn-muammar-5',
  'book-ishaq-ibn-abd-al-rahman-1',
  'book-abd-al-rahman-ibn-hasan-3',
  'book-aba-butayn-8',
  'book-sulayman-ibn-sahman-8',
  'book-unverified-attribution-group-1',
  'book-nasir-al-fahd-1',
  'book-nasir-al-fahd-3',
  'book-nasir-al-fahd-4',
  'book-nasir-al-fahd-5',
  'book-nasir-al-fahd-6',
  'book-nasir-al-fahd-7',
  'book-nasir-al-fahd-8',
  'book-nasir-al-fahd-9',
  'book-nasir-al-fahd-10',
  'book-nasir-al-fahd-11',
  'book-ali-al-khudayr-1',
  'book-ali-al-khudayr-2',
  'book-abu-al-nur-al-maqdisi-1',
  'book-sulayman-ibn-sahman-4'
]);

const MERGED_DUPLICATE_SEED_BOOK_IDS = new Set([
  'book-muhammad-ibn-abd-al-wahhab-1',
  'book-muhammad-ibn-abd-al-wahhab-3',
  'book-muhammad-ibn-abd-al-wahhab-6',
  'book-muhammad-ibn-abd-al-wahhab-7',
  'book-muhammad-ibn-abd-al-wahhab-14',
  'book-imam-ahmad-6',
  'book-ibn-al-jawzi-11',
  'book-ibn-abd-al-barr-6',
  'book-ibn-al-qayyim-3',
  'book-ibn-al-qayyim-8',
  'book-ibn-al-qayyim-11'
]);

function buildSeedData(): {
  authors: LibraryAuthorRecord[];
  books: LibraryBookRecord[];
  audit: LibraryAuditMetadata;
} {
  const authors: LibraryAuthorRecord[] = [];
  const books: LibraryBookRecord[] = [];

  for (const group of ALL_AUTHOR_GROUPS) {
    if (PERMANENTLY_REMOVED_SEED_AUTHOR_IDS.has(group.id)) {
      continue;
    }

    authors.push({
      id: group.id,
      name: group.name,
      shortName: group.shortName,
      deathYear: group.deathYear,
      specialties: group.specialties,
      bio: group.bio,
      cardColorHex: group.color
    });

    group.books.forEach((b, idx) => {
      const bookId = makeSlugId(group.id, idx);
      if (PERMANENTLY_REMOVED_SEED_BOOK_IDS.has(bookId) || MERGED_DUPLICATE_SEED_BOOK_IDS.has(bookId)) {
        return;
      }
      const status: BookFileStatus = b.needsReview ? 'needs-review' : 'awaiting-pdf';
      const volumes: LibraryVolumeItem[] =
        b.volumes && b.volumes.length > 0
          ? b.volumes.map((v, vIdx) => ({
              id: `${bookId}-v-${vIdx + 1}`,
              number: v.number,
              title: v.title,
              description: v.description,
              status
            }))
          : [
              {
                id: `${bookId}-v-1`,
                number: '1',
                title: `${b.title} (النسخة الرئيسية)`,
                status
              }
            ];

      const volumesCount = b.volumesCount || Math.max(1, volumes.length);
      const volumesCountLabel =
        b.volumesLabel ||
        (volumesCount === 1
          ? 'مجلد واحد'
          : volumesCount === 2
          ? 'مجلدان'
          : `${volumesCount} أجزاء / مجلدات`);

      books.push({
        id: bookId,
        title: b.title,
        alternativeTitles: b.altTitles || [],
        authorId: group.id,
        authorName: group.name,
        primaryCategory: b.cat,
        secondaryCategories: (b.sec || []).filter((c) => c !== b.cat),
        summary:
          b.summary ||
          `كتاب «${b.title}» من مؤلفات ${group.name}، مفهرس ضمن قسم المكتبة الإسلامية وجاهز لإرفاق ملف PDF وقراءته داخل التطبيق.`,
        volumesCount,
        volumesCountLabel,
        bundledFilesNote: b.bundledNote,
        volumes,
        pdfAttachments: [],
        status,
        needsReview: Boolean(b.needsReview),
        reviewNote: b.reviewNote,
        updatedAt: '2026-11-26T00:00:00.000Z'
      });
    });
  }

  const audit: LibraryAuditMetadata = {
    extractedTitlesCount: books.length + MERGED_DUPLICATE_RECORDS_COUNT,
    mergedDuplicatesCount: MERGED_DUPLICATE_RECORDS_COUNT,
    notAddedCount: 0,
    deduplicationNotes: [...DEDUPLICATION_AUDIT_NOTES],
    excludedEntries: [...EXCLUDED_ENTRIES_AUDIT],
    lastUpdatedAt: '2026-11-26T00:00:00.000Z'
  };

  return { authors, books, audit };
}

const BUILT = buildSeedData();

export const LIBRARY_AUTHORS_SEED: LibraryAuthorRecord[] = BUILT.authors;
export const LIBRARY_BOOKS_SEED: LibraryBookRecord[] = BUILT.books;
export const INITIAL_LIBRARY_AUDIT: LibraryAuditMetadata = BUILT.audit;
