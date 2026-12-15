export type NarratorTabaqah =
  | 'prophet'
  | 'sahabi'
  | 'tabii'
  | 'atba-tabii'
  | 'shaykh-musannif'
  | 'musannif';

export type HadithGrade = 'muttafaq' | 'sahih' | 'hasan' | 'daif' | 'mawdu';

/**
 * 6-Color Semantic Hadith Grading System (Immutable Hex Colors — NEVER depends on UI theme)
 * Always paired with explicit Arabic text label (never color alone).
 */
export type HadithGradeColorKey =
  | 'sahih'
  | 'hasan'
  | 'disputed'
  | 'daif'
  | 'malul'
  | 'mawdu';

export type TakhrijRankId =
  | 'muttafaq'
  | 'bukhari-only'
  | 'muslim-only'
  | 'bukhari'
  | 'muslim'
  | 'sunan-other';

export type IsnadContinuityType =
  | 'muttasil'
  | 'muallaq'
  | 'munqati'
  | 'mudal'
  | 'mursal';

export type HadithTopicId =
  | 'iman-aqidah'
  | 'niyyah-ikhlas'
  | 'akhlaq-adab'
  | 'ilm-riwayah'
  | 'fiqh-qawaid'
  | 'zuhd-raqaiq';

export interface JarhWaTadilQuote {
  scholar: string;
  statement: string;
  source: string;
}

/**
 * Single canonical record per narrator (strictly deduplicated across all chains & Hadiths).
 */
export interface NarratorRecord {
  id: string;
  fullName: string;
  shortName: string;
  kunyahAndLaqab: string;
  nisbahAndCity: string;
  birthYear: string;
  deathYear: string;
  tabaqah: NarratorTabaqah;
  tabaqahLabel: string;
  /** Biological/biographical gender for dedicated Women Narrators directory & Isnad distinction */
  gender?: 'male' | 'female';
  /** True for Mothers of the Believers (أمهات المؤمنين رضي الله عنهن) */
  isMotherOfBelievers?: boolean;
  /** Strict verified classical Arabic aliases used for exact non-speculative Isnad linking */
  aliases?: string[];
  /** Canonical IDs of teachers inside the relational graph */
  teacherIds: string[];
  /** Additional documented classical teachers outside current graph nodes */
  documentedTeachers: string[];
  /** Canonical IDs of students inside the relational graph */
  studentIds: string[];
  /** Additional documented classical students outside current graph nodes */
  documentedStudents: string[];
  jarhWaTadil: JarhWaTadilQuote[];
  reliabilityGrade: string;
  biographySources: string[];
  /** Documented Tadlis (تدليس) details from طبقات المدلسين لابن حجر — NEVER equated with weakness/lying */
  tadlisInfo?: {
    isMudallis: boolean;
    rankLabel?: string;
    typeDescription?: string;
    source?: string;
  };
  /** Documented Ikhtilat (اختلاط) details & narration before/after */
  ikhtilatInfo?: {
    hasIkhtilat: boolean;
    dateOrEra?: string;
    beforeIkhtilatNote?: string;
    afterIkhtilatNote?: string;
    source?: string;
  };
}

export type PrimaryHadithGrade =
  | 'sahih'
  | 'hasan'
  | 'daif'
  | 'daif-jiddan'
  | 'mawdu'
  | 'unverified';

export type HadithAttributeTag =
  | 'munkar'
  | 'shadh'
  | 'malul'
  | 'disputed'
  | 'mursal'
  | 'mauquf'
  | 'maqtu'
  | 'muallaq'
  | 'mutawatir'
  | 'agreed-upon';

export type HadithAttributionKind = 'marfu' | 'mauquf' | 'maqtu' | 'undetermined';

export type HadithSectionFilterKey =
  | 'all'
  | 'sahih'
  | 'hasan'
  | 'daif'
  | 'daif-jiddan'
  | 'munkar'
  | 'shadh'
  | 'malul'
  | 'mawdu'
  | 'mauquf'
  | 'maqtu'
  | 'unverified'
  | 'disputed';

export interface IndexedScholarRuling {
  scholar: string;
  rulingAr: string;
  rawGrade: string;
  source: string;
}

export type IsnadVerificationStatus = 'complete' | 'incomplete' | 'insufficient';

export type TransmissionAuditionKind = 'explicit-sima' | 'ananah' | 'unspecified';

export interface PerNarrationTadlisItem {
  narratorId: string;
  narratorName: string;
  routeIndex: number;
  /** Actual transmission wording used by this narrator in THIS specific chain (e.g. حدثني، أخبرنا، سمعت، عن) */
  transmissionPhrase: string;
  auditionKind: TransmissionAuditionKind;
  tadlisRankLabel: string;
  tadlisTypeDescription: string;
  tadlisSource: string;
  scholarOpinions: JarhWaTadilQuote[];
  inSahihayn: boolean;
  /** Chain-specific scholarly ruling notice — NEVER automatically downgrades Hadith grade */
  verdictSummaryAr: string;
  isWarningNotice: boolean;
}

export interface SupplementNarratorAuditRow {
  narratorId: string;
  shortName: string;
  fullName: string;
  gender: 'male' | 'female';
  tabaqah: NarratorTabaqah;
  tabaqahLabel: string;
  isMotherOfBelievers?: boolean;
  isMudallis?: boolean;
  preExistingCount: number;
  currentIndexedCount: number;
  addedCount: number;
  sahihCount: number;
  hasanCount: number;
  routesCount: number;
  reviewStatus: 'complete-initial' | 'partial-needs-more-sources' | 'needs-external-sources';
  pendingNoteAr: string;
}

export interface SupplementReviewQueueItem {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterTitleAr?: string;
  companionNameAr?: string;
  excerpt: string; excerptTruncated?: boolean;
  detectedGrade?: PrimaryHadithGrade;
  detectedGradeLabelAr: string;
  reasonAr: string;
}

export interface SupplementBookBatchSummary {
  bookId: string;
  bookTitleAr: string;
  scannedTotal: number;
  addedSahih: number;
  addedHasan: number;
  linkedParallelRoutes: number;
  sentToReviewQueue: number;
  completedAt: string;
}

export interface SupplementAuditReport {
  ok: boolean;
  updatedAt: string;
  reviewedNarratorsCount: number;
  maleNarratorsCount: number;
  femaleNarratorsCount: number;
  preExistingHadithsCount: number;
  currentTotalHadithsCount: number;
  addedSahihCount: number;
  addedHasanCount: number;
  newRoutesLinkedCount: number;
  needsVerificationCount: number;
  bookBatches: SupplementBookBatchSummary[];
  incompleteReviewNarrators: Array<{
    narratorId: string;
    shortName: string;
    gender: 'male' | 'female';
    tabaqahLabel: string;
    currentIndexedCount: number;
    reasonAr: string;
  }>;
  narratorAuditRows: SupplementNarratorAuditRow[];
  reviewQueueSample: SupplementReviewQueueItem[];
  honestScopeNoteAr: string;
}

export interface IndexedIsnadNode {
  name: string;
  roleKind: 'prophet' | 'sahabi' | 'narrator' | 'collector';
  subtitle: string;
  matchedNarratorId?: string;
  gender?: 'male' | 'female';
  tabaqah?: NarratorTabaqah;
  transmissionLabel?: string;
  auditionKind?: TransmissionAuditionKind;
  resolutionStatus?: 'verified' | 'kinship-resolved' | 'unresolved-reference' | 'ambiguous' | 'unknown';
  resolutionNoteAr?: string;
  candidateNarratorIds?: string[];
}

export interface IndexedIsnadRoute {
  routeHash: string;
  label: string;
  rawSegment: string;
  nodes: IndexedIsnadNode[];
}

export interface IndexedHadithIsnadRecord {
  bookId: string;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  status: IsnadVerificationStatus;
  routesCount: number;
  routes: IndexedIsnadRoute[];
  matchedNarratorIds: string[];
  femaleNarratorIds: string[];
  hasFemaleNarrator: boolean;
  excerpt: string; excerptTruncated?: boolean;
  unavailableMessage?: string;
  /** Real documented primary Hadith grade (1 per unique Hadith — zero double counting) */
  primaryGrade?: PrimaryHadithGrade;
  primaryGradeLabelAr?: string;
  /** Independent scholarly descriptions/defects (منكر، شاذ، معلول، مختلف فيه، مرسل، موقوف...) */
  attributes?: HadithAttributeTag[];
  /** All documented scholarly rulings attributed to their scholars & sources */
  scholarRulings?: IndexedScholarRuling[];
  /** Documented scholarly reason explaining the ruling */
  gradeReasonAr?: string;
  /** Extracted companion narrator name if present */
  companionNameAr?: string;
  companionId?: string;
  hasDisagreement?: boolean;
  /** Per-narration Tadlis audition inspection (NEVER auto-downgrades Hadith grade) */
  tadlisFindings?: PerNarrationTadlisItem[];
  /** Explicit Hadith attribution classification (مرفوع / موقوف / مقطوع / غير محسوم) */
  attributionKind?: HadithAttributionKind;
  /** Documented speaker to whom a Mauquf/Maqtu narration is attributed */
  attributedSpeakerAr?: string;
  /** Documentary basis for the attribution classification */
  attributionEvidenceAr?: string;
}

export interface BookIsnadProgressSummary {
  bookId: string;
  bookTitleAr: string;
  isSahihain: boolean;
  totalHadiths: number;
  processedCount: number;
  completeCount: number;
  incompleteCount: number;
  insufficientCount: number;
  totalRoutes: number;
  femaleLinkedHadiths: number;
  completedBook: boolean;
  lastUpdatedAt: string | null;
  gradeCounts?: Record<PrimaryHadithGrade, number>;
}

export interface EncyclopediaGradeBreakdown {
  /** Sum of primary grades === totalUniqueHadiths (ZERO double counting!) */
  primaryGrades: Record<PrimaryHadithGrade, number>;
  /** Independent overlapping scholarly descriptions/defects */
  attributes: Record<HadithAttributeTag, number>;
  totalUniqueHadiths: number;
}

export interface IsnadCoverageStatusResponse {
  ok: boolean;
  updatedAt: string;
  verificationRound?: number;
  overall: {
    totalHadithsInDatabase: number;
    processedHadiths: number;
    completeIsnadCount: number;
    incompleteIsnadCount: number;
    insufficientDataCount: number;
    totalVerifiedRoutes: number;
    completionPercent: number;
    auditedPercent: number;
    allScanned: boolean;
    gradedHadiths?: number;
    ungradedHadiths?: number;
    gradedPercent?: number;
  };
  sahihScope: {
    totalSahihHadiths: number;
    processedSahihHadiths: number;
    completeSahihCount: number;
    incompleteSahihCount: number;
    insufficientSahihCount: number;
    totalSahihRoutes: number;
    completionPercent: number;
    auditedPercent: number;
    allSahihScanned: boolean;
  };
  gradeBreakdown?: EncyclopediaGradeBreakdown;
  /** Strictly mutually exclusive reconciliation table (sum === totalHadithsInDatabase, zero double-counting) */
  attributionReconciliation?: {
    totalUniqueRecords: number;
    gradedMarfu: number;
    ungradedMarfu: number;
    mauquf: number;
    maqtu: number;
    undetermined: number;
    /** Explicit verification flag: gradedMarfu + ungradedMarfu + mauquf + maqtu + undetermined === totalUniqueRecords */
    isBalanced: boolean;
  };
  narratorsSummary: {
    totalCanonicalNarrators: number;
    narratorsWithFullBio?: number;
    maleNarratorsCount: number;
    femaleNarratorsCount: number;
    femaleSahabiyatCount: number;
    femaleTabiiyatAndLaterCount: number;
    linkedNodes?: number;
    femaleNarratorHadithCounts: Record<string, { hadiths: number; routes: number }>;
    allNarratorHadithCounts: Record<string, { hadiths: number; routes: number }>;
  };
  books: BookIsnadProgressSummary[];
}

export interface EncyclopediaBrowseItem {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  primaryGrade: PrimaryHadithGrade;
  primaryGradeLabelAr: string;
  attributes: HadithAttributeTag[];
  attributionKind?: HadithAttributionKind;
  attributedSpeakerAr?: string;
  attributionEvidenceAr?: string;
  hasDisagreement: boolean;
  companionNameAr?: string;
  companionId?: string;
  status: IsnadVerificationStatus;
  routesCount: number;
  excerpt: string; excerptTruncated?: boolean;
  hasFemaleNarrator: boolean;
  scholarSummary?: string;
  matchedNarratorNames?: string[];
}

export interface EncyclopediaMatchedNarratorChip {
  id: string;
  shortName: string;
  fullName: string;
  tabaqahLabel: string;
  gender?: 'male' | 'female';
  hadithCount: number;
}

export interface EncyclopediaBrowseResponse {
  ok: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: EncyclopediaBrowseItem[];
  matchedNarrators?: EncyclopediaMatchedNarratorChip[];
  appliedFilters: Record<string, string>;
}

export interface StandaloneHadithDetailResponse {
  ok: boolean;
  bookId: string;
  bookTitleAr: string;
  authorAr: string;
  edition: string;
  sourceLicense: string;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  fullText: string;
  isnadText: string;
  matnText: string;
  record: IndexedHadithIsnadRecord;
  matchedNarrators?: Record<string, NarratorRecord>;
  parallelNarrations: Array<{
    bookId: string;
    bookTitleAr: string;
    idInBook: number;
    chapterTitleAr: string;
    primaryGrade: PrimaryHadithGrade;
    primaryGradeLabelAr: string;
    companionNameAr?: string;
    excerpt: string; excerptTruncated?: boolean;
  }>;
}

export type HadithBookCategory = 'nine-books' | 'additional-sources';

export type HadithBookAvailability = 'live-full-api' | 'curated-takhrij-only';

export type NarratorReliabilityStatus =
  | 'prophet'
  | 'sahabi'
  | 'thiqah'
  | 'saduq'
  | 'mukhtalaf'
  | 'daif'
  | 'matruk';

export interface HadithBookRecord {
  id: string;
  collectorName: string;
  shortCollectorName: string;
  bookTitle: string;
  deathYear: string;
  biography: string;
  famousTeachers: string[];
  famousStudents: string[];
  majorWorks: string[];
  methodology: string;
  /** Vibrant accent hex harmonious with classical color-coded reading */
  accentHex: string;
  /** Categorization between الكتب التسعة and مصادر حديثية إضافية */
  category?: HadithBookCategory;
  /** Approximate documented count of hadiths/entries in the classical edition */
  estimatedHadithCount?: number;
  /** Academic edition used for numbering consistency */
  standardEdition?: string;
  /** Slug on open-licensed backend library API when full text is available */
  openApiSlug?: string;
  /** Approximate offline JSON size in MB (shown before optional user download) */
  approxSizeMb?: number;
  /** Open license / legal provenance statement */
  licenseInfo?: string;
  /** Data source attribution */
  dataSourceName?: string;
  /** Availability status */
  availability?: HadithBookAvailability;
}

export interface LiveChapterSummary {
  id: number;
  bookId: string;
  titleAr: string;
  titleEn?: string;
  hadithCount: number;
}

export interface LiveHadithEntry {
  id: number;
  idInBook: number;
  chapterId: number;
  chapterTitleAr: string;
  bookId: string;
  bookTitleAr: string;
  fullText: string;
  isnadText: string;
  matnText: string;
  edition: string;
  sourceLicense: string;
  sourceName: string;
}

export interface LiveCatalogBookStats {
  bookId: string;
  bookTitleAr: string;
  authorAr: string;
  category: HadithBookCategory;
  edition: string;
  approxSizeMb: number;
  sourceName: string;
  sourceLicense: string;
  actualHadithCount: number;
  actualChapterCount: number;
  cachedInServer: boolean;
  lastSyncAt: string | null;
}

export interface LiveCatalogResponse {
  ok: boolean;
  serverTime: string;
  openBooksCount: number;
  totalOpenHadiths: number;
  totalSahihainHadiths: number;
  books: LiveCatalogBookStats[];
  indexedSummary?: {
    totalUniqueHadiths: number;
    gradedHadiths?: number;
    ungradedHadiths?: number;
    gradedPercent?: number;
    completeIsnadCount: number;
    totalVerifiedRoutes: number;
    totalCanonicalNarrators: number;
    narratorsWithFullBio?: number;
    maleNarratorsCount?: number;
    femaleNarratorsCount?: number;
    femaleSahabiyatCount?: number;
    femaleTabiiyatAndLaterCount?: number;
    updatedAt: string;
    gradeBreakdown: IsnadCoverageStatusResponse['gradeBreakdown'];
  };
}

export type AiHadithVerdictStatus =
  | 'صحيح'
  | 'حسن'
  | 'ضعيف'
  | 'ضعيف جداً'
  | 'موضوع'
  | 'مكذوب'
  | 'لم يُعثر عليه في المصادر المفهرسة'
  | 'مختلف في صحته'
  | 'لا تتوفر معلومات كافية للحكم على الحديث';

export interface AiHadithSearchResult {
  query: string;
  foundInIndexedSources: boolean;
  verdictStatus: AiHadithVerdictStatus;
  presenceSummary: string;
  booksCited: Array<{
    bookName: string;
    hadithNumber: string;
    chapterOrBab?: string;
    note?: string;
  }>;
  chainsSummary: string;
  gradeExplanation: string;
  scholarsRulings: Array<{
    scholar: string;
    ruling: string;
    source: string;
  }>;
  wordingDifferences: string;
  shawahidAndMutabaat: string;
  cautionNote: string;
  directLibraryMatches: Array<{
    bookId: string;
    bookTitleAr: string;
    idInBook: number;
    chapterTitleAr: string;
    excerpt: string; excerptTruncated?: boolean;
    gradeLabel?: string;
  }>;
  libraryBookMatches?: Array<{
    id: string;
    title: string;
    authorName: string;
    categoryLabelAr: string;
    summary: string;
    pdfCount: number;
    volumesCount: number;
    cardPath: string;
    apiPath: string;
  }>;
  quranMatches?: Array<{
    surahNumber: number;
    surahNameAr: string;
    ayahNumber: number;
    textUthmani: string;
    url: string;
    attribution: string;
  }>;
  suggestions?: string[];
  provider: string;
  analyzedAt: string;
}

export const NARRATOR_RELIABILITY_META: Record<
  NarratorReliabilityStatus,
  {
    label: string;
    shortDesc: string;
    bgLight: string;
    borderLight: string;
    textLight: string;
    bgDark: string;
    borderDark: string;
    textDark: string;
    dotHex: string;
  }
> = {
  prophet: {
    label: 'النبي ﷺ',
    shortDesc: 'مصدر الوحي والتشريع ﷺ',
    bgLight: '#FFF3DA',
    borderLight: '#F2820A',
    textLight: '#6B3400',
    bgDark: '#36230B',
    borderDark: '#F29A2E',
    textDark: '#FFE4B8',
    dotHex: '#F2820A'
  },
  sahabi: {
    label: 'صحابي جليل',
    shortDesc: 'عدول بتعديل الله ورسوله',
    bgLight: '#FEF9E7',
    borderLight: '#D9910F',
    textLight: '#5C3A05',
    bgDark: '#2E230D',
    borderDark: '#E5A93B',
    textDark: '#FCE8BF',
    dotHex: '#D9910F'
  },
  thiqah: {
    label: 'ثقة / ثبت / إمام حافظ',
    shortDesc: 'أعلى مراتب التعديل والضبط',
    bgLight: '#E8FAEE',
    borderLight: '#0BA846',
    textLight: '#0B4D24',
    bgDark: '#102C1B',
    borderDark: '#22C55E',
    textDark: '#C8F7D8',
    dotHex: '#0BA846'
  },
  saduq: {
    label: 'صدوق / حسن الحديث',
    shortDesc: 'عدل خفيف الضبط أو لا بأس به',
    bgLight: '#EAF3FF',
    borderLight: '#0B74F5',
    textLight: '#0A3B7A',
    bgDark: '#10233D',
    borderDark: '#3B8FF7',
    textDark: '#CFE3FF',
    dotHex: '#0B74F5'
  },
  mukhtalaf: {
    label: 'مختلف فيه / فيه لين يسير',
    shortDesc: 'تباينت فيه أقوال النقاد أو تغيّر حفظه',
    bgLight: '#FFF5EB',
    borderLight: '#EA580C',
    textLight: '#7C2D12',
    bgDark: '#331A0D',
    borderDark: '#FB923C',
    textDark: '#FED7AA',
    dotHex: '#EA580C'
  },
  daif: {
    label: 'ضعيف',
    shortDesc: 'ضعّفه نقاد الحديث في ضبطه أو إرساله',
    bgLight: '#FEF2F2',
    borderLight: '#DC2626',
    textLight: '#7F1D1D',
    bgDark: '#331115',
    borderDark: '#F87171',
    textDark: '#FECACA',
    dotHex: '#DC2626'
  },
  matruk: {
    label: 'متروك / متهم',
    shortDesc: 'تركه الأئمة لشدة ضعفه أو تهمته',
    bgLight: '#F3E8FF',
    borderLight: '#7E22CE',
    textLight: '#4C1D95',
    bgDark: '#271238',
    borderDark: '#C084FC',
    textDark: '#E9D5FF',
    dotHex: '#7E22CE'
  }
};

export function classifyNarratorReliability(narrator?: NarratorRecord): NarratorReliabilityStatus {
  if (!narrator) return 'mukhtalaf';
  if (narrator.tabaqah === 'prophet') return 'prophet';
  if (narrator.tabaqah === 'sahabi') return 'sahabi';
  const grade = (narrator.reliabilityGrade || '').trim();
  if (/(متروك|وضاع|كذاب|متهم)/.test(grade)) return 'matruk';
  if (/(ضعيف|منكر الحديث|واه)/.test(grade)) return 'daif';
  if (/(مختلف|لين|يهم|تغير|يدلس|فيه مقال)/.test(grade)) return 'mukhtalaf';
  if (/(صدوق|لا بأس|حسن الحديث)/.test(grade) && !/(ثقة ثبت|ثقة حافظ|ثقة إمام)/.test(grade)) {
    return 'saduq';
  }
  return 'thiqah';
}

/**
 * Complete 13-Tier Classical Jarh wa Ta'dil Color System (Requirement 5 & 6)
 * Strictly decoupled from Hadith Grade — ALWAYS rendered with explicit written Arabic judgment.
 */
export type JarhTadilGradeKey =
  | 'prophet'
  | 'sahabi'
  | 'thiqah-thabt'
  | 'thiqah'
  | 'saduq-thabt'
  | 'saduq'
  | 'maqbul-mastur'
  | 'layyin'
  | 'daif'
  | 'daif-jiddan'
  | 'matruk'
  | 'muttaham'
  | 'kadhdhab'
  | 'mudallis'
  | 'majhul';

export interface JarhTadilColorSpec {
  key: JarhTadilGradeKey;
  group: 'foundation' | 'tawthiq' | 'itibar' | 'jarh-shadid' | 'special';
  label: string;
  shortDesc: string;
  solidHex: string;
  bgLight: string;
  borderLight: string;
  textLight: string;
  bgDark: string;
  borderDark: string;
  textDark: string;
}

export const JARH_TADIL_COLOR_META: Record<JarhTadilGradeKey, JarhTadilColorSpec> = {
  prophet: {
    key: 'prophet',
    group: 'foundation',
    label: 'النبي محمد ﷺ',
    shortDesc: 'مصدر الوحي والتشريع ﷺ',
    solidHex: '#D97706',
    bgLight: '#FFF4DE',
    borderLight: '#D97706',
    textLight: '#6B3400',
    bgDark: '#33220B',
    borderDark: '#F59E0B',
    textDark: '#FFE8BF'
  },
  sahabi: {
    key: 'sahabi',
    group: 'foundation',
    label: 'صحابي / صحابية',
    shortDesc: 'الصحابة كلهم عدول بتعديل الله ورسوله',
    solidHex: '#B45309',
    bgLight: '#FEF9E7',
    borderLight: '#C98A00',
    textLight: '#5C3A05',
    bgDark: '#2E230D',
    borderDark: '#E5A93B',
    textDark: '#FCE8BF'
  },
  'thiqah-thabt': {
    key: 'thiqah-thabt',
    group: 'tawthiq',
    label: 'ثقة ثبت / ثقة ثقة',
    shortDesc: 'أخضر داكن — أعلى مراتب التعديل والضبط والإتقان',
    solidHex: '#065F46',
    bgLight: '#DCFCE7',
    borderLight: '#065F46',
    textLight: '#064E3B',
    bgDark: '#0A291F',
    borderDark: '#10B981',
    textDark: '#A7F3D0'
  },
  thiqah: {
    key: 'thiqah',
    group: 'tawthiq',
    label: 'ثقة',
    shortDesc: 'أخضر — عدل تام الضبط محتجّ بحديثه',
    solidHex: '#15803D',
    bgLight: '#E8FAEE',
    borderLight: '#15803D',
    textLight: '#14532D',
    bgDark: '#0F2B1A',
    borderDark: '#22C55E',
    textDark: '#BBF7D0'
  },
  'saduq-thabt': {
    key: 'saduq-thabt',
    group: 'tawthiq',
    label: 'صدوق ثبت / له ضبط مقبول',
    shortDesc: 'أخضر فاتح — صدوق متقن أو صدوق حسن الضبط',
    solidHex: '#4D9E3F',
    bgLight: '#EFFAE9',
    borderLight: '#4D9E3F',
    textLight: '#285E20',
    bgDark: '#162C13',
    borderDark: '#65C454',
    textDark: '#D3F9CC'
  },
  saduq: {
    key: 'saduq',
    group: 'tawthiq',
    label: 'صدوق / لا بأس به',
    shortDesc: 'أزرق — صدوق أو لا بأس به بحسب نص الناقد ومرتبته',
    solidHex: '#2563EB',
    bgLight: '#EFF6FF',
    borderLight: '#2563EB',
    textLight: '#1E3A8A',
    bgDark: '#102140',
    borderDark: '#60A5FA',
    textDark: '#DBEAFE'
  },
  'maqbul-mastur': {
    key: 'maqbul-mastur',
    group: 'itibar',
    label: 'مقبول / مستور',
    shortDesc: 'أزرق سماوي — يُقبل عند المتابعة ويُتوقّف فيه عند التفرد',
    solidHex: '#0284C7',
    bgLight: '#E0F2FE',
    borderLight: '#0284C7',
    textLight: '#0C4A6E',
    bgDark: '#0C2A3E',
    borderDark: '#38BDF8',
    textDark: '#BAE6FD'
  },
  layyin: {
    key: 'layyin',
    group: 'itibar',
    label: 'لين الحديث / سيئ الحفظ',
    shortDesc: 'أصفر — في ضبطه لين أو اختلاط أو أوهام يُعتبر بحديثه',
    solidHex: '#CA8A04',
    bgLight: '#FEF9C3',
    borderLight: '#CA8A04',
    textLight: '#713F12',
    bgDark: '#2D2408',
    borderDark: '#EAB308',
    textDark: '#FEF08A'
  },
  daif: {
    key: 'daif',
    group: 'itibar',
    label: 'ضعيف',
    shortDesc: 'برتقالي — ضعّفه نقاد الحديث في ضبطه أو إسناده',
    solidHex: '#EA580C',
    bgLight: '#FFEDD5',
    borderLight: '#EA580C',
    textLight: '#7C2D12',
    bgDark: '#381808',
    borderDark: '#FB923C',
    textDark: '#FED7AA'
  },
  'daif-jiddan': {
    key: 'daif-jiddan',
    group: 'jarh-shadid',
    label: 'ضعيف جداً',
    shortDesc: 'أحمر — اشتدّ ضعفه أو فحش غلطه أو اشتهر بالنكارة',
    solidHex: '#EF4444',
    bgLight: '#FEE2E2',
    borderLight: '#EF4444',
    textLight: '#991B1B',
    bgDark: '#351215',
    borderDark: '#F87171',
    textDark: '#FECACA'
  },
  matruk: {
    key: 'matruk',
    group: 'jarh-shadid',
    label: 'متروك الحديث',
    shortDesc: 'أحمر قانٍ — تركه أئمة النقد ولا يُحتجّ به ولا يُستشهد بروايته',
    solidHex: '#DC2626',
    bgLight: '#FEE2E2',
    borderLight: '#B91C1C',
    textLight: '#7F1D1D',
    bgDark: '#3B0F14',
    borderDark: '#EF4444',
    textDark: '#FCA5A5'
  },
  muttaham: {
    key: 'muttaham',
    group: 'jarh-shadid',
    label: 'متهم بالكذب',
    shortDesc: 'أحمر داكن — اتهمه أئمة الجرح والتعديل بالكذب أو الوضع',
    solidHex: '#991B1B',
    bgLight: '#FCE7EA',
    borderLight: '#991B1B',
    textLight: '#6B0F1A',
    bgDark: '#2E0A10',
    borderDark: '#DC2626',
    textDark: '#FDA4AF'
  },
  kadhdhab: {
    key: 'kadhdhab',
    group: 'jarh-shadid',
    label: 'كذاب / وضاع',
    shortDesc: 'أحمر داكن — ثبت عليه الكذب والوضع في أقوال نقاد الحديث',
    solidHex: '#7F1D1D',
    bgLight: '#FBE4EC',
    borderLight: '#7F1D1D',
    textLight: '#4C0519',
    bgDark: '#280713',
    borderDark: '#BE123C',
    textDark: '#FECDD3'
  },
  mudallis: {
    key: 'mudallis',
    group: 'special',
    label: 'مدلس (وصف خاص)',
    shortDesc: 'بنفسجي — قد يكون ثقة لكن يُنظر في صيغة روايته (العنعنة والتصريح بالسماع) ومرتبته في التدليس',
    solidHex: '#7E22CE',
    bgLight: '#F3E8FF',
    borderLight: '#7E22CE',
    textLight: '#581C87',
    bgDark: '#251038',
    borderDark: '#C084FC',
    textDark: '#E9D5FF'
  },
  majhul: {
    key: 'majhul',
    group: 'special',
    label: 'مجهول الحال / غير موثق بعد',
    shortDesc: 'رمادي — مجهول الحال أو لم تتوفر معلومات توثيق كافية في قاعدة البيانات',
    solidHex: '#64748B',
    bgLight: '#F1F5F9',
    borderLight: '#64748B',
    textLight: '#334155',
    bgDark: '#1E242B',
    borderDark: '#94A3B8',
    textDark: '#CBD5E1'
  }
};

/**
 * Classifies a narrator into the exact 13-tier Jarh wa Ta'dil taxonomy based on documented scholar text.
 * Crucially separates `isMudallis` (special purple indicator) so a Thiqah Mudallis keeps their Thiqah grade
 * while ALSO surfacing their documented Tadlis rank & note without equating them with weak/liar narrators!
 */
export function classifyNarratorJarhTadil(narrator?: NarratorRecord): {
  primaryKey: JarhTadilGradeKey;
  spec: JarhTadilColorSpec;
  isMudallis: boolean;
  mudallisRank?: string;
} {
  if (!narrator) {
    return {
      primaryKey: 'majhul',
      spec: JARH_TADIL_COLOR_META.majhul,
      isMudallis: false
    };
  }
  if (narrator.tabaqah === 'prophet') {
    return { primaryKey: 'prophet', spec: JARH_TADIL_COLOR_META.prophet, isMudallis: false };
  }
  if (narrator.tabaqah === 'sahabi') {
    return { primaryKey: 'sahabi', spec: JARH_TADIL_COLOR_META.sahabi, isMudallis: false };
  }

  const grade = (narrator.reliabilityGrade || '').trim();
  const isMudallis = Boolean(
    narrator.tadlisInfo?.isMudallis || /(مدلس|يدلس|تدليس)/.test(grade)
  );
  const mudallisRank = narrator.tadlisInfo?.rankLabel;

  let primaryKey: JarhTadilGradeKey = 'majhul';

  if (/(كذاب|وضاع|يضع الحديث)/.test(grade)) {
    primaryKey = 'kadhdhab';
  } else if (/(متهم بالكذب|متهم بالوضع)/.test(grade)) {
    primaryKey = 'muttaham';
  } else if (/(متروك)/.test(grade)) {
    primaryKey = 'matruk';
  } else if (/(ضعيف جداً|ضعيف جدا|واهٍ بمرة|ساقط)/.test(grade)) {
    primaryKey = 'daif-jiddan';
  } else if (/(ضعيف الحديث|ضعيف)/.test(grade) && !/(ثقة|صدوق)/.test(grade)) {
    primaryKey = 'daif';
  } else if (/(لين الحديث|سيئ الحفظ|اختلط|له مناكير|له أوهام|مختلف فيه)/.test(grade) && !/ثقة ثبت/.test(grade)) {
    primaryKey = 'layyin';
  } else if (/(مقبول|مستور)/.test(grade)) {
    primaryKey = 'maqbul-mastur';
  } else if (/(ثقة ثبت|ثقة ثقة|ثقة متقن|ثقة حجة|ثقة حافظ|ثقة إمام|أمير المؤمنين في الحديث)/.test(grade)) {
    primaryKey = 'thiqah-thabt';
  } else if (/ثقة صدوق|صدوق ثبت|صدوق متقن/.test(grade)) {
    primaryKey = 'saduq-thabt';
  } else if (/ثقة/.test(grade)) {
    primaryKey = 'thiqah';
  } else if (/(صدوق|لا بأس به|حسن الحديث)/.test(grade)) {
    primaryKey = 'saduq';
  } else if (isMudallis) {
    primaryKey = 'mudallis';
  } else {
    primaryKey = 'majhul';
  }

  return {
    primaryKey,
    spec: JARH_TADIL_COLOR_META[primaryKey],
    isMudallis,
    mudallisRank
  };
}

export const PRIMARY_HADITH_GRADE_META: Record<
  PrimaryHadithGrade,
  {
    key: PrimaryHadithGrade;
    label: string;
    shortDesc: string;
    solidHex: string;
    bgLight: string;
    borderLight: string;
    textLight: string;
    bgDark: string;
    borderDark: string;
    textDark: string;
  }
> = {
  sahih: {
    key: 'sahih',
    label: 'الأحاديث الصحيحة',
    shortDesc: 'صحيح لذاته أو لغيره أو في أصول الصحيحين',
    solidHex: '#15803D',
    bgLight: '#E8F7EE',
    borderLight: '#15803D',
    textLight: '#14532D',
    bgDark: '#0F2B1A',
    borderDark: '#22C55E',
    textDark: '#BBF7D0'
  },
  hasan: {
    key: 'hasan',
    label: 'الأحاديث الحسنة',
    shortDesc: 'حسن لذاته أو حسن لغيره أو حسن الإسناد',
    solidHex: '#0D9488',
    bgLight: '#E6FAF8',
    borderLight: '#0D9488',
    textLight: '#115E59',
    bgDark: '#0D2B2A',
    borderDark: '#2DD4BF',
    textDark: '#99F6E4'
  },
  daif: {
    key: 'daif',
    label: 'الأحاديث الضعيفة',
    shortDesc: 'ضعيف السند أو المتن بحسب أحكام المحققين',
    solidHex: '#D97706',
    bgLight: '#FFF5E6',
    borderLight: '#D97706',
    textLight: '#78350F',
    bgDark: '#2E1C09',
    borderDark: '#F59E0B',
    textDark: '#FDE68A'
  },
  'daif-jiddan': {
    key: 'daif-jiddan',
    label: 'الأحاديث الضعيفة جداً',
    shortDesc: 'شديد الضعف ولا ينجبر بالمتابعات اليسيرة',
    solidHex: '#DC2626',
    bgLight: '#FEECEC',
    borderLight: '#DC2626',
    textLight: '#991B1B',
    bgDark: '#331113',
    borderDark: '#F87171',
    textDark: '#FECACA'
  },
  mawdu: {
    key: 'mawdu',
    label: 'الأحاديث الموضوعة والمكذوبة',
    shortDesc: 'نصّ أهل العلم على وضعه أو بطلانه — للتحذير منه فقط',
    solidHex: '#881337',
    bgLight: '#FBE8EE',
    borderLight: '#881337',
    textLight: '#6B0F2B',
    bgDark: '#300B18',
    borderDark: '#E11D48',
    textDark: '#FECDD3'
  },
  unverified: {
    key: 'unverified',
    label: 'غير المُدرَّجة (لم يتحدد حكمها)',
    shortDesc: 'سجلات حقيقية لم تتوفر لها أحكام محققة مرتبطة في المصادر بعد',
    solidHex: '#64748B',
    bgLight: '#F1F5F9',
    borderLight: '#64748B',
    textLight: '#334155',
    bgDark: '#1E242B',
    borderDark: '#94A3B8',
    textDark: '#CBD5E1'
  }
};

export const HADITH_ATTRIBUTE_META: Record<
  HadithAttributeTag,
  {
    key: HadithAttributeTag;
    label: string;
    shortDesc: string;
    solidHex: string;
  }
> = {
  munkar: {
    key: 'munkar',
    label: 'منكر',
    shortDesc: 'ما رواه الضعيف مخالفاً للثقات أو تفرد به من لا يُحتمل تفرده',
    solidHex: '#B91C1C'
  },
  shadh: {
    key: 'shadh',
    label: 'شاذ',
    shortDesc: 'ما رواه المقبول مخالفاً لمن هو أوثق منه أو أكثر عدداً',
    solidHex: '#C2410C'
  },
  malul: {
    key: 'malul',
    label: 'معلول',
    shortDesc: 'حديث اطّلع فيه أئمة العلل على علة خفية قادحة في الإسناد أو المتن',
    solidHex: '#9333EA'
  },
  disputed: {
    key: 'disputed',
    label: 'فيه خلاف بين العلماء',
    shortDesc: 'تباينت فيه أحكام أهل العلم بين التصحيح والتحسين والتضعيف',
    solidHex: '#B48208'
  },
  mursal: {
    key: 'mursal',
    label: 'مرسل',
    shortDesc: 'أضافه التابعي إلى النبي ﷺ دون ذكر الصحابي',
    solidHex: '#0F766E'
  },
  mauquf: {
    key: 'mauquf',
    label: 'موقوف',
    shortDesc: 'موقوف على الصحابي قولاً أو فعلاً',
    solidHex: '#1D4ED8'
  },
  maqtu: {
    key: 'maqtu',
    label: 'مقطوع',
    shortDesc: 'منسوب إلى التابعي أو من دونه',
    solidHex: '#475569'
  },
  muallaq: {
    key: 'muallaq',
    label: 'معلّق',
    shortDesc: 'حُذف من مبدأ إسناده راوٍ فأكثر',
    solidHex: '#0369A1'
  },
  mutawatir: {
    key: 'mutawatir',
    label: 'متواتر',
    shortDesc: 'رواه جمع غفير تحيل العادة تواطؤهم على الكذب',
    solidHex: '#065F46'
  },
  'agreed-upon': {
    key: 'agreed-upon',
    label: 'متفق عليه',
    shortDesc: 'أخرجه البخاري ومسلم في الصحيحين',
    solidHex: '#047857'
  }
};


export interface IsnadChainRecord {
  id: string;
  label: string;
  bookId: string;
  hadithNumber: string;
  kitabAndBab: string;
  volumeAndPage: string;
  continuityType: IsnadContinuityType;
  /** Ordered narrator IDs starting from 'prophet-muhammad' -> Companion -> ... -> Collector's Shaykh */
  narratorIds: string[];
  /** Explicit transmission verbs corresponding to the links from collector back to Prophet ﷺ (optional display text) */
  connectedText: string;
  /** Specific wording in this narration */
  wordingInSource: string;
  /** Ruling strictly on THIS specific Isnad (distinct from overall Hadith ruling) */
  isnadRuling: string;
  isnadRulingSource: string;
}

export interface ScholarlyRulingRecord {
  scholar: string;
  scope: 'hadith' | 'isnad';
  ruling: string;
  source: string;
}

export interface TakhrijEntry {
  bookId: string;
  bookTitle: string;
  kitabAndBab: string;
  hadithNumber: string;
  volumeAndPage: string;
  companionName: string;
  notes?: string;
}

export interface MutabaahOrShahidRecord {
  id: string;
  kind: 'mutabaah-tammah' | 'mutabaah-qasirah' | 'shahid';
  companionName: string;
  meetingPointNarratorId?: string;
  meetingPointLabel: string;
  source: string;
  hadithNumber: string;
  summary: string;
  wordingExcerpt?: string;
}

export interface WordingDifferenceRecord {
  source: string;
  wording: string;
  note: string;
}

export interface IlalNoteRecord {
  critic: string;
  issue: string;
  source: string;
}

export interface GharibWordRecord {
  word: string;
  meaning: string;
  source?: string;
}

export interface HadithRecord {
  id: string;
  title: string;
  matn: string;
  companionId: string;
  topicId: HadithTopicId;
  primaryBookId: string;
  primaryKitabAndBab: string;
  primaryHadithNumber: string;
  primaryVolumeAndPage: string;
  grade: HadithGrade;
  gradeLabel: string;
  /** Explicit scholarly sub-classification e.g. «صحيح لذاته» / «حسن لغيره» / «معلول» / «فيه خلاف في الحكم» */
  gradeSubLabel?: string;
  /** Explicit 6-color semantic grade key */
  gradeColorKey?: HadithGradeColorKey;
  /** Unified Takhrij rank across classical compilations */
  takhrijRank?: TakhrijRankId;
  gradeSummary: string;
  /** Explicit cause of weakness or hidden defect (العلة / سبب الضعف أو الوضع) */
  weaknessOrIlalReason?: string;
  /** Explicit badge text like «متفق عليه» / «انفرد به البخاري» / «انفرد به مسلم» / «رواه الترمذي» */
  attributionBadge: string;
  scholarlyRulings: ScholarlyRulingRecord[];
  takhrij: TakhrijEntry[];
  chains: IsnadChainRecord[];
  mutabaatAndShawahid: MutabaahOrShahidRecord[];
  wordingDifferences: WordingDifferenceRecord[];
  ilalNotes: IlalNoteRecord[];
  isnadConvergenceNote: string;
  /** Classical Gharib al-Hadith vocabulary explanations */
  gharibWords?: GharibWordRecord[];
  explanation: string;
  benefits: string[];
  status: 'published' | 'pending-review';
}

export interface HadithEncyclopediaStore {
  narrators: Record<string, NarratorRecord>;
  books: Record<string, HadithBookRecord>;
  hadiths: HadithRecord[];
}

export const HADITH_TOPICS: Array<{
  id: HadithTopicId;
  label: string;
  accentHex: string;
}> = [
  { id: 'iman-aqidah', label: 'الإيمان والعقيدة', accentHex: '#0BA846' },
  { id: 'niyyah-ikhlas', label: 'النية والإخلاص', accentHex: '#F2820A' },
  { id: 'akhlaq-adab', label: 'الأخلاق والآداب', accentHex: '#00A8A0' },
  { id: 'ilm-riwayah', label: 'العلم والرواية', accentHex: '#0B74F5' },
  { id: 'fiqh-qawaid', label: 'الفقه والقواعد', accentHex: '#D62E7A' },
  { id: 'zuhd-raqaiq', label: 'الزهد والرقائق', accentHex: '#7A56B8' }
];

export const TABAQAH_STYLE_META: Record<
  NarratorTabaqah,
  {
    label: string;
    bgLight: string;
    borderLight: string;
    textLight: string;
    bgDark: string;
    borderDark: string;
    textDark: string;
    accentHex: string;
  }
> = {
  prophet: {
    label: 'النبي ﷺ',
    bgLight: '#FFF3DA',
    borderLight: '#F2820A',
    textLight: '#6B3400',
    bgDark: '#36230B',
    borderDark: '#F29A2E',
    textDark: '#FFE4B8',
    accentHex: '#F2820A'
  },
  sahabi: {
    label: 'الصحابي',
    bgLight: '#FFF6E5',
    borderLight: '#E09B2D',
    textLight: '#5C3A05',
    bgDark: '#2E220E',
    borderDark: '#E0A13B',
    textDark: '#FBE5BC',
    accentHex: '#E09B2D'
  },
  tabii: {
    label: 'التابعي',
    bgLight: '#E8FAEE',
    borderLight: '#0BA846',
    textLight: '#0B4D24',
    bgDark: '#102C1B',
    borderDark: '#22C55E',
    textDark: '#C8F7D8',
    accentHex: '#0BA846'
  },
  'atba-tabii': {
    label: 'تابع التابعي',
    bgLight: '#EAF3FF',
    borderLight: '#0B74F5',
    textLight: '#0A3B7A',
    bgDark: '#10233D',
    borderDark: '#3B8FF7',
    textDark: '#CFE3FF',
    accentHex: '#0B74F5'
  },
  'shaykh-musannif': {
    label: 'شيخ المصنِّف',
    bgLight: '#E6FAFA',
    borderLight: '#00B2A9',
    textLight: '#084D4A',
    bgDark: '#0D2C2B',
    borderDark: '#1CD1C7',
    textDark: '#C6F8F5',
    accentHex: '#00B2A9'
  },
  musannif: {
    label: 'صاحب المصنَّف',
    bgLight: '#FDECF4',
    borderLight: '#E02E7B',
    textLight: '#6E113B',
    bgDark: '#341324',
    borderDark: '#F24D94',
    textDark: '#FFD2E6',
    accentHex: '#E02E7B'
  }
};

export const ISNAD_CONTINUITY_CARDS: Array<{
  id: IsnadContinuityType;
  title: string;
  bgHex: string;
  definition: string;
  rulingSummary: string;
}> = [
  {
    id: 'muallaq',
    title: 'المعلّق',
    bgHex: '#0B74F5',
    definition: 'ما حُذف من مبدأ إسناده راوٍ فأكثر على التوالي، ولو إلى آخر الإسناد.',
    rulingSummary: 'الأصل فيه الانقطاع، ويُستثنى معلقات الصحيحين المجزوم بها فتُدرس أسانيدها الموصولة.'
  },
  {
    id: 'munqati',
    title: 'المنقطع',
    bgHex: '#F23054',
    definition: 'ما لم يتصل إسناده على أي وجه كان الانقطاع، بسقوط راوٍ في أثناء السند.',
    rulingSummary: 'من أنواع الضعيف لفقد شرط اتصال السند وجهالة حال الساقط.'
  },
  {
    id: 'mudal',
    title: 'المعضَل',
    bgHex: '#F2820A',
    definition: 'ما سقط من إسناده اثنان فأكثر على التوالي في أي موضع من السند.',
    rulingSummary: 'أشد ضعفاً من المنقطع لكثرة السقط المتوالي في طبقتين فأكثر.'
  },
  {
    id: 'mursal',
    title: 'المرسَل',
    bgHex: '#0BA846',
    definition: 'ما أضافه التابعي مباشرة إلى النبي ﷺ دون ذكر الواسطة بينهما.',
    rulingSummary: 'يُقوّى إذا اعتضد بمسندٍ صحيح أو مرسلٍ آخر من مخرجٍ مختلف أو قول صحابي.'
  }
];

export const HADITH_GRADE_BANNERS: Record<
  HadithGrade,
  {
    label: string;
    barBg: string;
    badgeBg: string;
    badgeText: string;
    textOnBar: string;
  }
> = {
  muttafaq: {
    label: 'متفق عليه',
    barBg: '#08584A',
    badgeBg: '#063B32',
    badgeText: '#E9D2A2',
    textOnBar: '#FFFFFF'
  },
  sahih: {
    label: 'صحيح',
    barBg: '#0D6E5D',
    badgeBg: '#063B32',
    badgeText: '#D7F3EA',
    textOnBar: '#FFFFFF'
  },
  hasan: {
    label: 'حسن',
    barBg: '#1D3962',
    badgeBg: '#112442',
    badgeText: '#DCE8F8',
    textOnBar: '#FFFFFF'
  },
  daif: {
    label: 'ضعيف',
    barBg: '#855A24',
    badgeBg: '#5A3B14',
    badgeText: '#F6E5C3',
    textOnBar: '#FFFFFF'
  },
  mawdu: {
    label: 'موضوع (للتحذير)',
    barBg: '#881337',
    badgeBg: '#5A0D25',
    badgeText: '#FAD4DF',
    textOnBar: '#FFFFFF'
  }
};

export interface HadithGradeColorSpec {
  key: HadithGradeColorKey;
  label: string;
  meaning: string;
  solidHex: string;
  bgLight: string;
  borderLight: string;
  textLight: string;
  bgDark: string;
  borderDark: string;
  textDark: string;
}

/**
 * 6-Color Grading Badge Specification:
 * 1. Green (#15803D): Sahih
 * 2. Light Green (#4D9E3F): Hasan
 * 3. Yellow (#B48208): Needs clarification / Scholarly disagreement
 * 4. Orange (#D9630A): Daif (Weak)
 * 5. Red (#DC2626): Ma'lul / Munkar / Severely Weak
 * 6. Dark Red (#881337): Mawdu' / Fabricated
 */
export const HADITH_GRADE_COLOR_SYSTEM: Record<HadithGradeColorKey, HadithGradeColorSpec> = {
  sahih: {
    key: 'sahih',
    label: 'حديث صحيح',
    meaning: 'صحيح لذاته أو صحيح لغيره أو متفق عليه',
    solidHex: '#15803D',
    bgLight: '#E8F7EE',
    borderLight: '#15803D',
    textLight: '#14532D',
    bgDark: '#0F2B1A',
    borderDark: '#22C55E',
    textDark: '#BBF7D0'
  },
  hasan: {
    key: 'hasan',
    label: 'حديث حسن',
    meaning: 'حسن لذاته أو حسن لغيره',
    solidHex: '#4D9E3F',
    bgLight: '#EEF9EA',
    borderLight: '#4D9E3F',
    textLight: '#285E20',
    bgDark: '#162C13',
    borderDark: '#65C454',
    textDark: '#D3F9CC'
  },
  disputed: {
    key: 'disputed',
    label: 'فيه خلاف في الحكم',
    meaning: 'حديث يحتاج إلى بيان أو اختلف فيه أهل العلم بين التصحيح والتضعيف أو الإعلال',
    solidHex: '#B48208',
    bgLight: '#FEF9E3',
    borderLight: '#B48208',
    textLight: '#714E03',
    bgDark: '#2F2307',
    borderDark: '#EAB308',
    textDark: '#FEF08A'
  },
  daif: {
    key: 'daif',
    label: 'حديث ضعيف',
    meaning: 'ضعيف السند ولا يُنسب جزماً إلى النبي ﷺ',
    solidHex: '#D9630A',
    bgLight: '#FFF2E6',
    borderLight: '#D9630A',
    textLight: '#8C3B04',
    bgDark: '#301A08',
    borderDark: '#F97316',
    textDark: '#FED7AA'
  },
  malul: {
    key: 'malul',
    label: 'معلول / منكر / شديد الضعف',
    meaning: 'حديث معلول بعلة قادحة أو منكر أو شديد الضعف',
    solidHex: '#DC2626',
    bgLight: '#FEECEC',
    borderLight: '#DC2626',
    textLight: '#8F1515',
    bgDark: '#331111',
    borderDark: '#EF4444',
    textDark: '#FECACA'
  },
  mawdu: {
    key: 'mawdu',
    label: 'موضوع / مكذوب',
    meaning: 'موضوع مكذوب على النبي ﷺ — يُذكر للتحذير منه وبيان بطلانه فقط',
    solidHex: '#881337',
    bgLight: '#FBE8EE',
    borderLight: '#881337',
    textLight: '#6B0F2B',
    bgDark: '#300B18',
    borderDark: '#BE123C',
    textDark: '#FECDD3'
  }
};

export function resolveHadithGradeBadge(hadith: HadithRecord): {
  spec: HadithGradeColorSpec;
  explicitLabel: string;
} {
  let colorKey: HadithGradeColorKey = hadith.gradeColorKey || 'sahih';
  if (!hadith.gradeColorKey) {
    if (hadith.grade === 'muttafaq' || hadith.grade === 'sahih') colorKey = 'sahih';
    else if (hadith.grade === 'hasan') colorKey = 'hasan';
    else if (hadith.grade === 'mawdu') colorKey = 'mawdu';
    else if (hadith.grade === 'daif') {
      const combined = `${hadith.gradeLabel} ${hadith.gradeSubLabel || ''} ${hadith.gradeSummary}`;
      if (/(معلول|منكر|شديد الضعف|علة قادحة|معلّ)/.test(combined)) {
        colorKey = 'malul';
      } else if (/(خلاف|مختلف فيه|اختلف)/.test(combined)) {
        colorKey = 'disputed';
      } else {
        colorKey = 'daif';
      }
    }
  }

  const spec = HADITH_GRADE_COLOR_SYSTEM[colorKey];
  const explicitLabel = hadith.gradeSubLabel || hadith.gradeLabel || spec.label;
  return { spec, explicitLabel };
}

export function resolveHadithTakhrijRank(hadith: HadithRecord): {
  id: TakhrijRankId;
  label: string;
} {
  if (hadith.takhrijRank) {
    const map: Record<TakhrijRankId, string> = {
      muttafaq: 'متفق عليه (أخرجه البخاري ومسلم)',
      'bukhari-only': 'انفرد به البخاري',
      'muslim-only': 'انفرد به مسلم',
      bukhari: 'أخرجه البخاري',
      muslim: 'أخرجه مسلم',
      'sunan-other': 'أخرجه أصحاب السنن وبقية المصنفات'
    };
    return { id: hadith.takhrijRank, label: map[hadith.takhrijRank] };
  }

  const bookIds = new Set([
    hadith.primaryBookId,
    ...hadith.takhrij.map((t) => t.bookId),
    ...hadith.chains.map((c) => c.bookId)
  ]);
  const hasBukhari = bookIds.has('bukhari') || bookIds.has('sahih-bukhari');
  const hasMuslim = bookIds.has('muslim') || bookIds.has('sahih-muslim');
  const badge = hadith.attributionBadge || '';

  if (
    hadith.grade === 'muttafaq' ||
    (hasBukhari && hasMuslim) ||
    /(متفق عليه|أخرجه الشيخان|رواه البخاري ومسلم|أخرجه البخاري ومسلم)/.test(badge)
  ) {
    return { id: 'muttafaq', label: 'متفق عليه (أخرجه البخاري ومسلم)' };
  }
  if (/انفرد به البخاري/.test(badge) || (hasBukhari && !hasMuslim)) {
    return { id: 'bukhari-only', label: 'انفرد به البخاري' };
  }
  if (/انفرد به مسلم/.test(badge) || (hasMuslim && !hasBukhari)) {
    return { id: 'muslim-only', label: 'انفرد به مسلم' };
  }
  return { id: 'sunan-other', label: 'أخرجه أصحاب السنن وبقية المصنفات' };
}

