import { sanitizeIslamicText } from '../utils/arabicTextSanitizer';

/* ============================================================================
 * 1. TYPES FOR «100 سُنّة نبوية مهجورة»
 * ============================================================================ */

export type SunnahCategoryId =
  | 'wake-sleep'
  | 'purification'
  | 'prayer'
  | 'adhan-mosque'
  | 'food-drink'
  | 'dress-adornment'
  | 'greeting-meeting'
  | 'dealing-people'
  | 'travel'
  | 'friday-eid'
  | 'dhikr-dua'
  | 'home-daily';

export type SunnahHadithGrade =
  | 'متفق عليه'
  | 'صحيح'
  | 'حسن صحيح'
  | 'حسن';

export type SunnahPracticeStatus =
  | 'سُنّة قلّ العمل بها'
  | 'سُنّة ثابتة يُستحب إحياؤها'
  | 'سُنّة مؤكدة';

export interface SunnahItem {
  id: string;
  number: number;
  category: SunnahCategoryId;
  title: string;
  shortDescription: string;
  explanation: string;
  howToApply: string;
  hadithText: string;
  companion: string;
  source: string;
  bookAndChapter: string;
  hadithNumber: string;
  grade: SunnahHadithGrade;
  takhrij: string;
  practiceStatus?: SunnahPracticeStatus;
  timingAlert?: string;
  scholarlyDifference?: string;
  status: 'published' | 'pending';
}

export interface SunnahCategoryMeta {
  id: SunnahCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const SUNNAH_CATEGORIES: SunnahCategoryMeta[] = [
  {
    id: 'wake-sleep',
    label: 'سنن الاستيقاظ والنوم',
    shortLabel: 'الاستيقاظ والنوم',
    description: 'الهدي النبوي عند أخذ المضجع وعند الانتباه من النوم'
  },
  {
    id: 'purification',
    label: 'سنن الطهارة والوضوء',
    shortLabel: 'الطهارة والوضوء',
    description: 'آداب وسنن الوضوء والسواك والاغتسال والفطرة'
  },
  {
    id: 'prayer',
    label: 'سنن الصلاة',
    shortLabel: 'الصلاة',
    description: 'السنن القولية والفعلية في الفرائض والنوافل'
  },
  {
    id: 'adhan-mosque',
    label: 'سنن الأذان والمسجد',
    shortLabel: 'الأذان والمسجد',
    description: 'إجابة المؤذن وآداب المشي إلى المساجد ودخولها'
  },
  {
    id: 'food-drink',
    label: 'سنن الطعام والشراب',
    shortLabel: 'الطعام والشراب',
    description: 'الهدي النبوي قبل الطعام وأثناءه وبعده وعند الشرب'
  },
  {
    id: 'dress-adornment',
    label: 'سنن اللباس والزينة',
    shortLabel: 'اللباس والزينة',
    description: 'آداب لبس الثياب والنعل والتطيب والزينة المشروعة'
  },
  {
    id: 'greeting-meeting',
    label: 'سنن السلام واللقاء',
    shortLabel: 'السلام واللقاء',
    description: 'إفشاء السلام والمصافحة والاستئذان وآداب المجالس'
  },
  {
    id: 'dealing-people',
    label: 'سنن التعامل مع الناس',
    shortLabel: 'التعامل مع الناس',
    description: 'عيادة المريض والتبسم وتشميت العاطس وإكرام الضيف'
  },
  {
    id: 'travel',
    label: 'سنن السفر',
    shortLabel: 'السفر',
    description: 'توديع المسافر وأذكار الركوب والقدوم من السفر'
  },
  {
    id: 'friday-eid',
    label: 'سنن الجمعة والأعياد',
    shortLabel: 'الجمعة والأعياد',
    description: 'الغسل والتبكير وسنن يوم الجمعة والعيدين'
  },
  {
    id: 'dhikr-dua',
    label: 'سنن الذكر والدعاء',
    shortLabel: 'الذكر والدعاء',
    description: 'الأذكار المقيدة بأحوال وتقلبات اليوم والليلة'
  },
  {
    id: 'home-daily',
    label: 'سنن البيوت والحياة اليومية',
    shortLabel: 'البيوت والحياة اليومية',
    description: 'هدي النبي ﷺ داخل البيت ومع الأهل وفي أحوال الجو والليل'
  }
];

export interface SunnahAppliedLogEntry {
  sunnahId: string;
  count: number;
  lastAppliedAt: string;
}

export interface SunnahUserState {
  readIds: string[];
  favoriteIds: string[];
  appliedLog: Record<string, SunnahAppliedLogEntry>;
  dailySunnahId: string | null;
  dailyReminderEnabled: boolean;
}

/* ============================================================================
 * 2. TYPES FOR «100 بدعة ومحذور شرعي»
 * ============================================================================ */

export type BidahCategoryId =
  | 'aqeedah'
  | 'ibadat'
  | 'prayer'
  | 'adhkar-dua'
  | 'occasions'
  | 'funerals-graves'
  | 'ghuluw-righteous'
  | 'fabricated-hadiths'
  | 'unfounded-specs'
  | 'unfounded-practices';

export type BidahClassification =
  | 'بدعة حقيقية'
  | 'بدعة إضافية'
  | 'حديث موضوع أو لا أصل له'
  | 'محذور شرعي ومخالفة'
  | 'مسألة خلافية معتبرة';

export interface ScholarQuote {
  scholar: string;
  quote: string;
  source: string;
}

export interface BidahItem {
  id: string;
  number: number;
  category: BidahCategoryId;
  classification: BidahClassification;
  title: string;
  practiceDescription: string;
  warningReason: string;
  evidenceText: string;
  hadithWithTakhrij: string;
  hadithGrade: string;
  scholarQuotes: ScholarQuote[];
  reasoning: string;
  lawfulAlternative: string;
  scholarlyNuance?: string;
  status: 'published' | 'pending';
}

export interface BidahCategoryMeta {
  id: BidahCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const BIDAH_CATEGORIES: BidahCategoryMeta[] = [
  {
    id: 'aqeedah',
    label: 'البدع والمحاذير المتعلقة بالعقيدة',
    shortLabel: 'العقيدة',
    description: 'ما يخالف التوحيد والتوكل والقدر من الاعتقادات المحدثة'
  },
  {
    id: 'ibadat',
    label: 'البدع المتعلقة بالعبادات',
    shortLabel: 'العبادات',
    description: 'محدثات الطهارة والصيام والزكاة والحج والعمرة'
  },
  {
    id: 'prayer',
    label: 'البدع المتعلقة بالصلاة',
    shortLabel: 'الصلاة',
    description: 'صلوات محدثة أو هيئات غير ثابتة في الصلاة والجمعة'
  },
  {
    id: 'adhkar-dua',
    label: 'البدع المتعلقة بالأذكار والأدعية',
    shortLabel: 'الأذكار والأدعية',
    description: 'التزام صيغ أو هيئات محدثة في الذكر والدعاء'
  },
  {
    id: 'occasions',
    label: 'البدع المتعلقة بالمناسبات الدينية',
    shortLabel: 'المناسبات الدينية',
    description: 'محدثات المواسم والشهور والليالي وبيان ما فيها من خلاف'
  },
  {
    id: 'funerals-graves',
    label: 'المحدثات المتعلقة بالجنائز والقبور',
    shortLabel: 'الجنائز والقبور',
    description: 'ما أُحدث عند الاحتضار والدفن والتعزية وزيارة القبور'
  },
  {
    id: 'ghuluw-righteous',
    label: 'الغلو في الصالحين',
    shortLabel: 'الغلو في الصالحين',
    description: 'مجاوزة الحد المشروع في تعظيم الصالحين والأضرحة'
  },
  {
    id: 'fabricated-hadiths',
    label: 'الأحاديث الموضوعة والمكذوبة على النبي ﷺ',
    shortLabel: 'أحاديث موضوعة',
    description: 'نصوص شائعة على الألسنة حكم الحفاظ بوضعها أو بطلانها'
  },
  {
    id: 'unfounded-specs',
    label: 'تخصيص أوقات أو أعداد أو هيئات دون دليل',
    shortLabel: 'التخصيص بلا دليل',
    description: 'تقييد العبادات المطلقة بأوقات أو أعداد لم يرد بها نص'
  },
  {
    id: 'unfounded-practices',
    label: 'ممارسات تُنسب إلى الدين دون مستند شرعي',
    shortLabel: 'ممارسات بلا مستند',
    description: 'عادات وخرافات وممارسات شعبية نُسبت خطأً إلى الشريعة'
  }
];

export interface BidahUserState {
  readIds: string[];
  favoriteIds: string[];
}

/* ============================================================================
 * 3. SANITIZATION HELPERS
 * ============================================================================ */

export function sanitizeSunnahItem(item: SunnahItem): SunnahItem {
  return {
    ...item,
    title: sanitizeIslamicText(item.title),
    shortDescription: sanitizeIslamicText(item.shortDescription),
    explanation: sanitizeIslamicText(item.explanation),
    howToApply: sanitizeIslamicText(item.howToApply),
    hadithText: sanitizeIslamicText(item.hadithText),
    companion: sanitizeIslamicText(item.companion),
    source: sanitizeIslamicText(item.source),
    bookAndChapter: sanitizeIslamicText(item.bookAndChapter),
    hadithNumber: sanitizeIslamicText(item.hadithNumber),
    takhrij: sanitizeIslamicText(item.takhrij),
    timingAlert: item.timingAlert ? sanitizeIslamicText(item.timingAlert) : undefined,
    scholarlyDifference: item.scholarlyDifference
      ? sanitizeIslamicText(item.scholarlyDifference)
      : undefined
  };
}

export function sanitizeBidahItem(item: BidahItem): BidahItem {
  return {
    ...item,
    title: sanitizeIslamicText(item.title),
    practiceDescription: sanitizeIslamicText(item.practiceDescription),
    warningReason: sanitizeIslamicText(item.warningReason),
    evidenceText: sanitizeIslamicText(item.evidenceText),
    hadithWithTakhrij: sanitizeIslamicText(item.hadithWithTakhrij),
    hadithGrade: sanitizeIslamicText(item.hadithGrade),
    scholarQuotes: item.scholarQuotes.map((q) => ({
      scholar: sanitizeIslamicText(q.scholar),
      quote: sanitizeIslamicText(q.quote),
      source: sanitizeIslamicText(q.source)
    })),
    reasoning: sanitizeIslamicText(item.reasoning),
    lawfulAlternative: sanitizeIslamicText(item.lawfulAlternative),
    scholarlyNuance: item.scholarlyNuance
      ? sanitizeIslamicText(item.scholarlyNuance)
      : undefined
  };
}

export function normalizeArabicSearch(text: string): string {
  return (text || '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}
