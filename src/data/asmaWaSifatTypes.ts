// ============================================================================
// موسوعة أسماء الله الحسنى وصفاته العُلى — الأنواع والضوابط العلمية ولوحة الألوان
// وفق منهج أهل السنة والجماعة — تطبيق ترجمان القرآن
// ============================================================================

export type AsmaSectionId =
  | 'names'
  | 'dhatiyyah'
  | 'filiyyah'
  | 'khabariyyah'
  | 'ithbat'
  | 'nafiy'
  | 'rules'
  | 'scholars'
  | 'shubuhat';

export type VerificationStatus =
  | 'draft'
  | 'scientific-review'
  | 'copyright-review'
  | 'published'
  | 'incomplete';

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; shortLabel: string; description: string }
> = {
  draft: {
    label: 'قيد الإعداد',
    shortLabel: 'قيد الإعداد',
    description: 'المادة في مرحلة التحرير الأولي ولم تُعرض على المراجعة العلمية بعد.'
  },
  'scientific-review': {
    label: 'قيد المراجعة العلمية',
    shortLabel: 'مراجعة علمية',
    description: 'يُراجع حالياً ثبوت الدليل وصحة التخريج ومطابقة الشرح لمنهج أهل السنة.'
  },
  'copyright-review': {
    label: 'قيد مراجعة حقوق النشر',
    shortLabel: 'مراجعة الحقوق',
    description: 'يُتحقق من توثيق الطبعة والناشر وخلو النص من النسخ المحمي بحقوق نشر.'
  },
  published: {
    label: 'موثقة وجاهزة للنشر',
    shortLabel: 'موثقة ومنشورة',
    description: 'استوفت شروط التحقق العلمي وتوثيق المصادر وحقوق النشر، وظاهرة للقرّاء.'
  },
  incomplete: {
    label: 'غير مكتملة',
    shortLabel: 'غير مكتملة',
    description: 'تنقصها أدلة أو مراجع أو بيانات توثيق أساسية ولا تُنشر حتى تكتمل.'
  }
};

export type HadithGradeOption =
  | 'متفق عليه (رواه البخاري ومسلم)'
  | 'صحيح (رواه البخاري)'
  | 'صحيح (رواه مسلم)'
  | 'صحيح (رواه أصحاب السنن أو أحمد وصححه الألباني)'
  | 'لم يثبت دليل خاص من السنة واكتُفي بالقرآن'
  | 'قيد التحقق';

export type LicensingStatusOption =
  | 'نص شرعي (قرآن وسنة) مع شرح تعليمي أصلي موجز'
  | 'نقل موجز موثق من كتاب تراثي محقق مع بيان المصدر'
  | 'بيانات الكتاب والمرجع فقط (بدون نسخ نص طويل)'
  | 'قيد التحقق من الترخيص';

export interface QuranEvidence {
  text: string;
  surah: string;
  ayahNumber: string;
}

export interface SunnahEvidence {
  text: string;
  takhrij: string;
  grade: string;
}

export interface ScholarCommentaryItem {
  scholarId?: string;
  scholarName: string;
  bookTitle: string;
  referenceDetails: string;
  type: 'documented-quote' | 'educational-summary';
  text: string;
}

export interface SourceReference {
  bookTitle: string;
  author: string;
  editionInfo: string;
  licensingNote: string;
  referenceUrl?: string;
}

export interface AsmaEntry {
  id: string;
  section: Exclude<AsmaSectionId, 'ithbat' | 'scholars' | 'shubuhat'>;
  title: string;
  subtitle?: string;
  categoryLabel: string;
  cardColor: string;
  linguisticMeaning?: string;
  shariahMeaning: string;
  perfectionAttributes?: string;
  negationImpliesPerfection?: string;
  scholarlyNoteOnIkhtilaf?: string;
  quranEvidence: QuranEvidence[];
  sunnahEvidence?: SunnahEvidence[];
  scholarExplanations: ScholarCommentaryItem[];
  faithBenefits: string[];
  sources: SourceReference[];
  evidenceOrigin?: 'quran-and-sunnah' | 'quran-only' | 'sunnah-only';
  status: VerificationStatus;
  hadithVerified: boolean;
  copyrightVerified: boolean;
  updatedAt?: string;
  isCustom?: boolean;
}

export interface ScholarBookRef {
  title: string;
  focus: string;
  editionInfo: string;
  licensingNote: string;
}

export interface ScholarQuoteItem {
  id: string;
  topic: string;
  quoteText: string;
  bookTitle: string;
  citationDetails: string;
  note?: string;
}

export interface ScholarProfile {
  id: string;
  fullName: string;
  shortName: string;
  deathHijri: string;
  fields: string;
  cardColor: string;
  methodologySummary: string;
  keyBooks: ScholarBookRef[];
  documentedQuotes: ScholarQuoteItem[];
  status: VerificationStatus;
}

export interface ShubhahEntry {
  id: string;
  title: string;
  categoryLabel: string;
  cardColor: string;
  shubhahStatement: string;
  quranRefutation: QuranEvidence[];
  sunnahRefutation?: SunnahEvidence[];
  scholarlyResponse: string;
  scholarQuotes: ScholarCommentaryItem[];
  keyTakeaways: string[];
  sources: SourceReference[];
  status: VerificationStatus;
  hadithVerified: boolean;
  copyrightVerified: boolean;
  isCustom?: boolean;
}

export interface MainSectionCardConfig {
  id: AsmaSectionId;
  numberLabel: string;
  title: string;
  shortDesc: string;
  cardColor: string;
  ctaLabel: string;
}

// لوحة الألوان السبعة الرسمية المستلهمة من النموذج المرجعي (تباين عالٍ مع النص الأبيض)
export const ASMA_CARD_PALETTE = {
  green: '#06684E',     // أخضر زمردي داكن
  blue: '#1C3D7A',      // أزرق كحلي ملكي
  purple: '#733B87',    // بنفسجي ملكي
  brown: '#9C4A1A',     // بني عنبري دافئ
  turquoise: '#0F5C73', // فيروزي عميق
  red: '#7F2944',       // أحمر قاني عنابي
  olive: '#435A2D'      // زيتي داكن
} as const;

export const ASMA_PALETTE_CYCLE: string[] = [
  ASMA_CARD_PALETTE.green,
  ASMA_CARD_PALETTE.blue,
  ASMA_CARD_PALETTE.brown,
  ASMA_CARD_PALETTE.purple,
  ASMA_CARD_PALETTE.turquoise,
  ASMA_CARD_PALETTE.red,
  ASMA_CARD_PALETTE.olive
];

export const MAIN_SECTION_CARDS: MainSectionCardConfig[] = [
  {
    id: 'names',
    numberLabel: '١',
    title: 'أسماء الله الحسنى',
    shortDesc: 'الأسماء الثابتة في القرآن والسنة الصحيحة، معانيها وأدلتها وشروح الأئمة وآثارها الإيمانية',
    cardColor: ASMA_CARD_PALETTE.green,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'dhatiyyah',
    numberLabel: '٢',
    title: 'الصفات الذاتية',
    shortDesc: 'الصفات الثابتة لله تعالى التي لا تنفك عن ذاته كالعلم والقدرة والسمع والبصر والعلو والحياة',
    cardColor: ASMA_CARD_PALETTE.blue,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'filiyyah',
    numberLabel: '٣',
    title: 'الصفات الفعلية',
    shortDesc: 'الصفات المتعلقة بمشيئة الله وحكمته كالاستواء والكلام والنزول والمجيء والرحمة والمحبة',
    cardColor: ASMA_CARD_PALETTE.brown,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'khabariyyah',
    numberLabel: '٤',
    title: 'الصفات الخبرية',
    shortDesc: 'الصفات الثابتة بالخبر الصادق كالوجه واليدين والعينين وفق منهج الإثبات بلا تمثيل',
    cardColor: ASMA_CARD_PALETTE.purple,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'ithbat',
    numberLabel: '٥',
    title: 'صفات الإثبات',
    shortDesc: 'جمع شامل لما أثبته الله لنفسه في كتابه وما أثبته له رسوله ﷺ مصنّفاً حسب الدليل',
    cardColor: ASMA_CARD_PALETTE.turquoise,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'nafiy',
    numberLabel: '٦',
    title: 'ما نفاه الله عن نفسه',
    shortDesc: 'تنزيه الله تعالى عن كل نقص مع بيان أن كل نفي في باب الصفات يتضمن إثبات كمال الضد',
    cardColor: ASMA_CARD_PALETTE.red,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'rules',
    numberLabel: '٧',
    title: 'قواعد وأصول الأسماء والصفات',
    shortDesc: 'الضوابط الذهبية لمنهج أهل السنة والجماعة: التوقيف والتنزيه وبلا تحريف ولا تكييف',
    cardColor: ASMA_CARD_PALETTE.olive,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'scholars',
    numberLabel: '٨',
    title: 'أقوال أئمة أهل السنة والجماعة',
    shortDesc: 'بطاقات ١٤ إماماً وعالماً محققاً، مؤلفاتهم في الأسماء والصفات والنقول الموثقة من كتبهم',
    cardColor: ASMA_CARD_PALETTE.blue,
    ctaLabel: 'عرض المعلومات ←'
  },
  {
    id: 'shubuhat',
    numberLabel: '٩',
    title: 'الرد على الشبهات',
    shortDesc: 'أجوبة علمية رصينة من الكتاب والسنة وكلام المحققين على أبرز الشبهات في باب الصفات',
    cardColor: ASMA_CARD_PALETTE.red,
    ctaLabel: 'عرض المعلومات ←'
  }
];

/**
 * توحيد النص العربي للبحث الدقيق ومنع التكرار
 */
export function normalizeAsmaArabic(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
