export type SourceRegistryStatus =
  | 'active-local'
  | 'active-open-api'
  | 'registered-not-bundled';

export interface VerifiedSourceRegistryItem {
  id: string;
  nameAr: string;
  url: string;
  license: string;
  attributionAr: string;
  status: SourceRegistryStatus;
  statusLabelAr: string;
  scopeAr: string;
  noteAr?: string;
}

export const PERSONAL_FATWA_DISCLAIMER_AR =
  'تنبيه مهم: هذه معلومات علمية عامة موثّقة بالمصادر المتاحة، وليست فتوى شرعية لحالتك الخاصة؛ يُرجى الرجوع إلى عالم مؤهل أو جهة إفتاء موثوقة تطلع على تفاصيل حالتك.';

export const NOT_FOUND_IN_APPROVED_SOURCES_AR =
  'لم أجد ذلك في المصادر المعتمدة المتاحة هنا.';

export const TANZIL_ATTRIBUTION_AR =
  'نص القرآن الكريم من مشروع تنزيل (Tanzil.net) بموجب رخصة Creative Commons Attribution 3.0 (CC BY 3.0).';

export const SANADSET_ATTRIBUTION_AR =
  'مجموعة Sanadset لأسانيد ومتون الحديث (Mendeley Data / Data in Brief) بموجب رخصة Creative Commons Attribution 4.0 (CC BY 4.0).';

export const VERIFIED_SOURCE_REGISTRY: readonly VerifiedSourceRegistryItem[] = [
  {
    id: 'local-islamic-library',
    nameAr: 'المكتبة الإسلامية المحلية — تطبيق ترجمان القرآن (571 كتاباً)',
    url: '/?view=islamic-library',
    license: 'فهرس داخلي موثّق للتطبيق',
    attributionAr: 'فهرس المكتبة الإسلامية في تطبيق ترجمان القرآن (بعنوان الكتاب والمؤلف ورابط بطاقته).',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً (أولوية أولى)',
    scopeAr: '571 كتاباً إسلامياً بعناوينها ومؤلفيها وتصنيفاتها وملخصاتها وعناوينها البديلة وروابط بطاقاتها.'
  },
  {
    id: 'local-hadith-encyclopedia',
    nameAr: 'موسوعة الحديث النبوي المحلية (AhmedBaset/hadith-json)',
    url: 'https://github.com/AhmedBaset/hadith-json',
    license: 'رخصة مفتوحة المصدر (MIT / Open Source)',
    attributionAr: 'نصوص الأحاديث مفهرسة محلياً من مشروع AhmedBaset/hadith-json المفتوح المصدر مع ذكر الكتاب والرقم والدرجة المسجلة فقط.',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً (أولوية أولى)',
    scopeAr: 'مجموعات الحديث المفهرسة داخل التطبيق (الصحيحان، السنن، المسانيد، الأربعون النووية، رياض الصالحين وغيرها).'
  },
  {
    id: 'tanzil-quran',
    nameAr: 'مشروع تنزيل للقرآن الكريم (Tanzil Project)',
    url: 'https://tanzil.net',
    license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
    attributionAr: TANZIL_ATTRIBUTION_AR,
    status: 'active-open-api',
    statusLabelAr: 'مفعّل مع الإسناد الصريح',
    scopeAr: 'نص القرآن الكريم بالرسم العثماني والمبسط مع رقم السورة ورقم الآية ورابط الآية المباشر على Tanzil.'
  },
  {
    id: 'local-bayan-qa',
    nameAr: 'قاعدة مسائل البيان الموثّقة (ترجمان القرآن)',
    url: '/?view=channels',
    license: 'محتوى محلي مراجع داخل التطبيق',
    attributionAr: 'مسائل البيان الموثّقة المراجعة داخل تطبيق ترجمان القرآن.',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً',
    scopeAr: 'مسائل عقدية وفقهية وحديثية وتفسيرية وأسرية مراجعة مسبقاً.'
  },
  {
    id: 'sanadset-cc-by',
    nameAr: 'مجموعة Sanadset لأسانيد ومتون الحديث',
    url: 'https://doi.org/10.17632/5t9639434n',
    license: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
    attributionAr: SANADSET_ATTRIBUTION_AR,
    status: 'registered-not-bundled',
    statusLabelAr: 'مسجّل الترخيص (غير مدمج محلياً بعد)',
    scopeAr: 'مجموعة بحثية مفتوحة الترخيص لأسانيد ومتون الحديث النبوي.',
    noteAr:
      'تم التحقق من رخصتها المفتوحة (CC BY 4.0)، ولكن حزمة البيانات الخام الكبيرة (>100MB على Mendeley Data) غير مدمجة محلياً حالياً، لذا لا تُنسب إليها أي نتائج أو درجات إلا بعد استيرادها فعلياً.'
  }
];

function normalizeForFatwaCheck(input: string): string {
  return String(input || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

const PERSONAL_FATWA_PATTERNS: RegExp[] = [
  /(?:^|\s)(?:افتوني|افتني|اريد فتوي|فتوي في|استفتاء|ما فتوي)(?:\s|$)/,
  /(?:^|\s)(?:طلقت|طلقني|الطلاق|طلاقي|حلفت بالطلاق|علي الطلاق|يمين الطلاق|ظهار|خلع)(?:\s|$)/,
  /(?:^|\s)(?:هل يجوز لي|هل يحل لي|هل يحرم علي|هل علي اثم|هل علي كفاره|ما كفارتي|علي كفاره|هل اتم|هل يجب علي|ماذا افعل في حالتي|في حالتي)(?:\s|$)/,
  /(?:^|\s)(?:زوجي|زوجتي|طليقي|طليقتي|خطيبي|خطيبتي)\s+(?:قال|فعل|حلف|طلق|يمنع|يرفض|هجر|ترك|اخذ|ضرب)/,
  /(?:^|\s)(?:توفي|مات)\s+(?:ابي|امي|زوجي|اخي|جدي).*(?:ميراث|تركه|ورث|قسمه)/,
  /(?:^|\s)(?:انا|عندي|لدي|وقعت في|ابتليت ب|ارتكبت|فعلت|نسيت|افطرت|نذرت|حلفت)\s+.{2,}(?:ما حكم|هل يجوز|هل يصح|هل علي|ماذا افعل|هل يقبل|هل بطل)/,
  /(?:^|\s)(?:ما حكم)\s+.{1,45}(?:لي|علي|مع زوجي|مع زوجتي|في حالتي|ان فعلت|اذا فعلت|اذا نسيت|بعد ان)/
];

/**
 * Deterministically detects personal fatwa / case-specific ruling questions
 * so the app always displays the mandatory "not a fatwa" disclaimer and scholar referral.
 */
export function detectPersonalFatwaQuery(question: string): boolean {
  const norm = normalizeForFatwaCheck(question);
  if (!norm || norm.length < 4) return false;
  return PERSONAL_FATWA_PATTERNS.some((re) => re.test(norm));
}
