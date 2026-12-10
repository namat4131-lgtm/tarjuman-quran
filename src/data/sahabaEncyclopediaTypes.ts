export type SahabaCategoryId =
  | 'all'
  | 'men'
  | 'women'
  | 'mothers-of-believers'
  | 'ten-promised'
  | 'badr'
  | 'muhajirun'
  | 'ansar'
  | 'hadith-narrators'
  | 'famous-titles'
  | 'young-companions';

export interface SahabaCategoryMeta {
  id: SahabaCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
}

export const SAHABA_CATEGORIES: SahabaCategoryMeta[] = [
  { id: 'all', label: 'جميع الصحابة والصحابيات', shortLabel: 'الجميع', description: 'كافة التراجم الموثقة للصحابة والصحابيات رضي الله عنهم.', accentHex: '#0F766E' },
  { id: 'men', label: 'الصحابة الرجال', shortLabel: 'الرجال', description: 'تراجم الصحابة الكرام من المهاجرين والأنصار وسائر القبائل.', accentHex: '#0369A1' },
  { id: 'women', label: 'الصحابيات النساء', shortLabel: 'الصحابيات', description: 'تراجم الصحابيات الجليلات والراويات والمجاهدات.', accentHex: '#9333EA' },
  { id: 'mothers-of-believers', label: 'أمهات المؤمنين', shortLabel: 'أمهات المؤمنين', description: 'أزواج النبي محمد ﷺ الطاهرات رضي الله عنهن.', accentHex: '#A21CAF' },
  { id: 'ten-promised', label: 'العشرة المبشرون بالجنة', shortLabel: 'العشرة المبشرون', description: 'العشرة الذين بشّرهم النبي ﷺ بالجنة في حديث واحد صحيح.', accentHex: '#B45309' },
  { id: 'badr', label: 'أهل بدر', shortLabel: 'أهل بدر', description: 'الصحابة الكرام الذين شهدوا غزوة بدر الكبرى في السنة الثانية للهجرة.', accentHex: '#15803D' },
  { id: 'muhajirun', label: 'المهاجرون', shortLabel: 'المهاجرون', description: 'من هاجروا في سبيل الله من مكة وغيرها إلى الحبشة والمدينة المنورة.', accentHex: '#0E7490' },
  { id: 'ansar', label: 'الأنصار', shortLabel: 'الأنصار', description: 'أهل المدينة المنورة من الأوس والخزرج الذين آووا ونصروا رسول الله ﷺ.', accentHex: '#059669' },
  { id: 'hadith-narrators', label: 'رواة الحديث من الصحابة', shortLabel: 'رواة الحديث', description: 'الصحابة والصحابيات الذين حفظوا السنة النبوية ورووها للأمة.', accentHex: '#4338CA' },
  { id: 'famous-titles', label: 'الصحابة المشهورون بألقابهم', shortLabel: 'المشهورون بألقابهم', description: 'أصحاب الألقاب النبوية والتاريخية الثابتة كالصديق والفاروق وسيف الله المسلول.', accentHex: '#C2410C' },
  { id: 'young-companions', label: 'صغار الصحابة', shortLabel: 'صغار الصحابة', description: 'الصحابة الذين نشؤوا في حجر النبوة وحفظوا العلم والدين في صغرهم.', accentHex: '#0284C7' }
];

export interface SahabaPostStoryQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  source: string;
}

export interface SahabaRecord {
  id: string;
  fullName: string;
  shortName: string;
  gender: 'male' | 'female';
  categories: Exclude<SahabaCategoryId, 'all'>[];
  kunyah: string;
  laqab: string;
  laqabReason: string;
  lineageAndTribe: string;
  birthYear: string;
  birthPlace: string;
  islamStory: string;
  majorStances: string;
  battlesAndParticipation: string;
  verifiedVirtues: string;
  hadithCountNumber?: number | null;
  hadithCountNote: string;
  teachersAndStudents: string;
  children: string;
  deathPlace: string;
  deathYear: string;
  deathYearOpinions: string;
  sources: string[];
  kidsStory: string;
  topThreeMoments: [string, string, string];
  lessonsLearned: string[];
  highlightFact: string;
  postStoryQuestion: SahabaPostStoryQuestion;
  approved: boolean;
  published: boolean;
  updatedAt?: string;
}

export function normalizeSahabaSearchText(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/رضي الله عنه[ما]?|رضي الله عنها|رضي الله عنهم/g, ' ')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function matchesSahabaQuery(item: SahabaRecord, rawQuery: string): boolean {
  const q = normalizeSahabaSearchText(rawQuery);
  if (!q) return true;
  const hay = normalizeSahabaSearchText(
    [
      item.fullName,
      item.shortName,
      item.kunyah,
      item.laqab,
      item.laqabReason,
      item.lineageAndTribe,
      item.deathYear,
      item.deathYearOpinions,
      item.deathPlace
    ].join(' ')
  );
  const tokens = q.split(' ').filter(Boolean);
  return tokens.every((tok) => hay.includes(tok));
}

export interface DuplicateCompanionMatch {
  existingId: string;
  existingName: string;
  reason: string;
}

export function detectDuplicateCompanion(
  candidate: Partial<SahabaRecord>,
  existingList: SahabaRecord[],
  ignoreId?: string
): DuplicateCompanionMatch | null {
  const cFull = normalizeSahabaSearchText(candidate.fullName || '');
  const cShort = normalizeSahabaSearchText(candidate.shortName || '');
  const cLaqab = normalizeSahabaSearchText(candidate.laqab || '');

  for (const ex of existingList) {
    if (ignoreId && ex.id === ignoreId) continue;
    const eFull = normalizeSahabaSearchText(ex.fullName);
    const eShort = normalizeSahabaSearchText(ex.shortName);
    const eLaqab = normalizeSahabaSearchText(ex.laqab);

    if (cFull && cFull === eFull) {
      return { existingId: ex.id, existingName: ex.shortName, reason: 'تطابق الاسم الكامل' };
    }
    if (cShort && cShort.length >= 4 && (cShort === eShort || cShort === eFull)) {
      return { existingId: ex.id, existingName: ex.shortName, reason: 'تطابق الاسم المختصر' };
    }
    if (
      cLaqab &&
      cLaqab.length >= 6 &&
      eLaqab &&
      cLaqab !== 'غير معروف بلقب خاص' &&
      cLaqab !== 'لا يوجد لقب خاص ثابت' &&
      cLaqab === eLaqab
    ) {
      return {
        existingId: ex.id,
        existingName: ex.shortName,
        reason: `تطابق اللقب المشهور (${ex.laqab})`
      };
    }
  }
  return null;
}

export const CLASSICAL_SAHABA_REFERENCES = [
  { title: 'الإصابة في تمييز الصحابة', author: 'الحافظ أحمد بن علي بن حجر العسقلاني (ت ٨٥٢ هـ)', note: 'أوسع وأدق معجم محقّق لتراجم الصحابة والصحابيات وتمييز من ثبتت صحبته.' },
  { title: 'الاستيعاب في معرفة الأصحاب', author: 'الإمام يوسف بن عبد البر القرطبي (ت ٤٦٣ هـ)', note: 'من أقدم وأوثق المصادر الجامعة لأخبار الصحابة وأنسابهم ومواقفهم.' },
  { title: 'أسد الغابة في معرفة الصحابة', author: 'الإمام عز الدين ابن الأثير الجزري (ت ٦٣٠ هـ)', note: 'جمع بين كتب المتقدمين في الصحابة واستدرك عليها تراجم كثيرة.' },
  { title: 'الطبقات الكبرى', author: 'الإمام محمد بن سعد البصري (ت ٢٣٠ هـ)', note: 'مرجع أساسي في السيرة وطبقات المهاجرين والأنصار وأمهات المؤمنين والصحابيات.' },
  { title: 'سير أعلام النبلاء', author: 'الإمام شمس الدين الذهبي (ت ٧٤٨ هـ)', note: 'مصدر محرر في التراجم وبيان عدد المرويات وأقوال الوفاة والمناقب الصحيحة.' },
  { title: 'صحيح البخاري وصحيح مسلم وكتب السنن', author: 'أئمة الحديث النبوي الشريف', note: 'العمدة في إثبات الفضائل والمناقب والغزوات والأحاديث المرفوعة.' }
];
