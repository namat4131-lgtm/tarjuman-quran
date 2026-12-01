import type { LibraryCategoryId } from './islamicLibraryTypes.ts';

export interface CompactVolumeSeed {
  number: string;
  title: string;
  description?: string;
}

export interface CompactBookSeed {
  title: string;
  cat: LibraryCategoryId;
  sec?: LibraryCategoryId[];
  summary?: string;
  volumesCount?: number;
  volumesLabel?: string;
  bundledNote?: string;
  needsReview?: boolean;
  reviewNote?: string;
  altTitles?: string[];
  volumes?: CompactVolumeSeed[];
}

export interface CompactAuthorGroupSeed {
  id: string;
  name: string;
  shortName: string;
  deathYear?: string;
  specialties: string[];
  bio: string;
  color: string;
  books: CompactBookSeed[];
}

export const MAJMOO_AL_FATAWA_VOLUMES: CompactVolumeSeed[] = [
  { number: '0', title: 'المقدمة' },
  { number: '1', title: 'توحيد الألوهية' },
  { number: '2', title: 'توحيد الربوبية' },
  { number: '3', title: 'مجمل اعتقاد السلف' },
  { number: '4', title: 'مفصل الاعتقاد' },
  { number: '5', title: 'الأسماء والصفات الأول' },
  { number: '6', title: 'الأسماء والصفات الثاني' },
  { number: '7', title: 'الإيمان' },
  { number: '8', title: 'القدر' },
  { number: '9', title: 'المنطق' },
  { number: '10', title: 'علم السلوك' },
  { number: '11', title: 'التصوف' },
  { number: '12', title: 'القرآن كلام الله حقيقة' },
  { number: '13', title: 'مقدمة التفسير' },
  { number: '14', title: 'التفسير من الفاتحة إلى الأنعام' },
  { number: '15', title: 'التفسير من الأعراف إلى الأحزاب' },
  { number: '16', title: 'التفسير من الزمر إلى الكافرون' },
  { number: '17', title: 'التفسير من الكافرون إلى الإخلاص' },
  { number: '18', title: 'الحديث' },
  { number: '19', title: 'أصول الفقه الأول: اتباع' },
  { number: '20', title: 'أصول الفقه الثاني: التمذهب' },
  { number: '21', title: 'الفقه الأول: الطهارة' },
  { number: '22', title: 'الفقه الثاني: الصلاة' },
  { number: '23', title: 'الفقه الثالث: تابع الصلاة' },
  { number: '24', title: 'الفقه الرابع: تابع الصلاة – الجنائز' },
  { number: '25', title: 'الفقه الخامس: الزكاة والصوم' },
  { number: '26', title: 'الفقه السادس: الحج' },
  { number: '27', title: 'الفقه السابع: الزيارة' },
  { number: '28', title: 'الفقه الثامن: الجهاد' },
  { number: '29', title: 'الفقه التاسع: البيع' },
  { number: '30', title: 'الفقه العاشر: الصلح واللقطة' },
  { number: '31', title: 'الفقه الحادي عشر: الوقف والعتق' },
  { number: '32', title: 'الفقه الثاني عشر: النكاح' },
  { number: '33', title: 'الفقه الثالث عشر: الطلاق' },
  { number: '34', title: 'الفقه الرابع عشر: الظهار وحد قطاع الطريق' },
  { number: '35', title: 'الفقه الخامس عشر: قتال أهل البغي والإقرار' },
  { number: '36', title: 'الفهارس الأول' },
  { number: '37', title: 'الفهارس الثاني' },
  { number: '38', title: 'تابع الجزء الثالث' },
  { number: '39', title: 'تابع الجزء السادس والثلاثون' }
];

export const AL_MUGHNI_VOLUMES: CompactVolumeSeed[] = [
  { number: '1', title: 'الجزء الأول', description: 'المقدمة – الحيض.' },
  { number: '2', title: 'الجزء الثاني', description: 'المواقيت – الساعات التي نهي عن الصلاة فيها.' },
  { number: '3', title: 'الجزء الثالث', description: 'الإمامة – الجنائز.' },
  { number: '4', title: 'الجزء الرابع', description: 'الزكاة – الاعتكاف.' },
  { number: '5', title: 'الجزء الخامس', description: 'الحج.' },
  { number: '6', title: 'الجزء السادس', description: 'البيوع – الحج.' },
  { number: '7', title: 'الجزء السابع', description: 'الصلح – المساقاة.' },
  { number: '8', title: 'الجزء الثامن', description: 'الإجارات – الوصايا.' },
  { number: '9', title: 'الجزء التاسع', description: 'الفرائض – النكاح.' },
  { number: '10', title: 'الجزء العاشر', description: 'تابع النكاح – الرجعة.' },
  { number: '11', title: 'الجزء الحادي عشر', description: 'الإيلاء – الجراح.' },
  { number: '12', title: 'الجزء الثاني عشر', description: 'الديات – الأشربة.' },
  { number: '13', title: 'الجزء الثالث عشر', description: 'الجهاد – النذور.' },
  { number: '14', title: 'الجزء الرابع عشر', description: 'القضاء – عتق أمهات الأولاد.' },
  { number: '15', title: 'الجزء الخامس عشر', description: 'الفهارس.' }
];

export const CATALOG_GROUPS_PART1: CompactAuthorGroupSeed[] = [
  // 1
  {
    id: 'ibn-abi-yala',
    name: 'ابن أبي يعلى – أبو الحسين محمد بن محمد بن الحسين الفراء الحنبلي',
    shortName: 'ابن أبي يعلى الحنبلي',
    deathYear: 'ت 526هـ',
    specialties: ['التاريخ والتراجم', 'الفقه الحنبلي'],
    bio: 'مؤرخ الحنابلة وصاحب طبقات الحنابلة.',
    color: '#7F2944',
    books: [
      { title: 'طبقات الحنابلة', cat: 'history-tarajim', sec: ['fiqh-hanbali'] }
    ]
  },
  // 2
  {
    id: 'salih-ibn-ahmad',
    name: 'صالح بن أحمد بن حنبل',
    shortName: 'صالح بن أحمد بن حنبل',
    deathYear: 'ت 266هـ',
    specialties: ['التراجم', 'السنة والاعتقاد'],
    bio: 'أكبر أبناء الإمام أحمد بن حنبل وراوي سيرته ومسائله.',
    color: '#1E4D3A',
    books: [
      { title: 'سيرة الإمام أحمد بن حنبل', cat: 'history-tarajim', sec: ['sunnah-itiqad'] }
    ]
  },
  // 3
  {
    id: 'al-lalakai',
    name: 'الإمام اللالكائي – أبو القاسم هبة الله بن الحسن',
    shortName: 'الإمام اللالكائي',
    deathYear: 'ت 418هـ',
    specialties: ['السنة والاعتقاد', 'العقيدة والتوحيد'],
    bio: 'الحافظ الكبير ومصنف أوسع موسوعة مسندة في أصول اعتقاد أهل السنة.',
    color: '#0F5C73',
    books: [
      {
        title: 'شرح أصول اعتقاد أهل السنة والجماعة',
        cat: 'sunnah-itiqad',
        sec: ['aqeedah-tawheed'],
        volumesCount: 2,
        volumesLabel: 'مجلدان في ملف واحد',
        bundledNote: 'مجلدان في ملف واحد حسب القائمة الأصلية.',
        volumes: [
          { number: '1', title: 'المجلد الأول (ضمن ملف مدمج مع المجلد الثاني)' },
          { number: '2', title: 'المجلد الثاني (ضمن ملف مدمج مع المجلد الأول)' }
        ]
      }
    ]
  },
  // 4
  {
    id: 'ibn-al-nahhas',
    name: 'الإمام أحمد بن إبراهيم بن النحاس الدمشقي الدمياطي (ت 814هـ)',
    shortName: 'ابن النحاس الدمياطي',
    deathYear: 'ت 814هـ',
    specialties: ['الزهد والرقائق', 'الفقه المقارن'],
    bio: 'الفقيه المجاهد صاحب مشارع الأشواق وتنبيه الغافلين.',
    color: '#9C4A1A',
    books: [
      { title: 'مشارع الأشواق إلى مصارع العشاق ومثير الغرام إلى دار السلام', cat: 'fiqh-comparative-usul', sec: ['zuhd-raqaiq'] },
      { title: 'تهذيب مشارع الأشواق إلى مصارع العشاق ومثير الغرام إلى دار السلام', cat: 'fiqh-comparative-usul', sec: ['zuhd-raqaiq'] },
      { title: 'تنبيه الغافلين عن أعمال الجاهلين وتحذير السالكين من أفعال الهالكين', cat: 'zuhd-raqaiq' }
    ]
  },
  // 5
  {
    id: 'harb-al-kirmani',
    name: 'الإمام حرب بن إسماعيل الكرماني (ت 280هـ)',
    shortName: 'حرب الكرماني',
    deathYear: 'ت 280هـ',
    specialties: ['السنة والاعتقاد', 'الفقه الحنبلي'],
    bio: 'من كبار تلامذة الإمام أحمد بن حنبل وإسحاق بن راهويه.',
    color: '#06684E',
    books: [
      { title: 'كتاب السنة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 6 (also covers duplicate group 18)
  {
    id: 'al-barbahari',
    name: 'الإمام أبو محمد الحسن بن علي البربهاري (ت 329هـ)',
    shortName: 'الإمام البربهاري',
    deathYear: 'ت 329هـ',
    specialties: ['السنة والاعتقاد', 'الردود'],
    bio: 'شيخ الحنابلة في عصره وصاحب كتاب شرح السنة.',
    color: '#0F5C73',
    books: [
      { title: 'شرح السنة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 7
  {
    id: 'muhammad-ibn-abd-al-wahhab',
    name: 'الإمام محمد بن عبد الوهاب التميمي النجدي',
    shortName: 'الإمام محمد بن عبد الوهاب',
    deathYear: 'ت 1206هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل', 'الفقه الحنبلي'],
    bio: 'الإمام المجدد وصاحب كتاب التوحيد والأصول الثلاثة وكشف الشبهات.',
    color: '#06684E',
    books: [
      {
        title: 'الأصول الثلاثة',
        cat: 'aqeedah-tawheed',
        bundledNote: 'تُجمع مع شروط الصلاة والقواعد الأربع وكتاب التوحيد وكشف الشبهات والواجبات المتحتمات والأربعين النووية في ملف واحد حسب طلب المستخدم.'
      },
      {
        title: 'شروط الصلاة وأركانها وواجباتها',
        cat: 'fiqh-hanbali',
        bundledNote: 'مُدرجة أيضاً ضمن المجموعة المجمعة في ملف واحد مع الأصول الثلاثة والأربعين النووية.'
      },
      {
        title: 'القواعد الأربع',
        cat: 'aqeedah-tawheed',
        bundledNote: 'مُدرجة أيضاً ضمن المجموعة المجمعة في ملف واحد مع الأصول الثلاثة.'
      },
      {
        title: 'كتاب التوحيد',
        cat: 'aqeedah-tawheed',
        bundledNote: 'مُدرج أيضاً ضمن المجموعة المجمعة في ملف واحد مع الأصول الثلاثة.'
      },
      {
        title: 'كشف الشبهات',
        cat: 'aqeedah-tawheed',
        sec: ['rudud-munazarat'],
        bundledNote: 'مُدرج أيضاً ضمن المجموعة المجمعة في ملف واحد مع الأصول الثلاثة.'
      },
      {
        title: 'الواجبات المتحتمات المعرفة على كل مسلم ومسلمة',
        cat: 'aqeedah-tawheed',
        bundledNote: 'مُدرجة أيضاً ضمن المجموعة المجمعة في ملف واحد مع الأصول الثلاثة.'
      },
      {
        title: 'مجموعة متون التوحيد والأربعون النووية (ملف واحد مجمع)',
        cat: 'aqeedah-tawheed',
        sec: ['hadith-sciences'],
        summary: 'تجمع: الأصول الثلاثة، شروط الصلاة، القواعد الأربع، كتاب التوحيد، كشف الشبهات، الواجبات المتحتمات، والأربعون النووية للإمام النووي في ملف واحد حسب طلب المستخدم.',
        bundledNote: 'ملف واحد يضم الكتب السبعة المذكورة مع بقاء كل كتاب مستقلاً في الفهرس.'
      },
      { title: 'بعض فوائد صلح الحديبية', cat: 'seerah-shamail' },
      { title: 'مختصر زاد المعاد', cat: 'seerah-shamail', sec: ['fiqh-hanbali'] },
      { title: 'تفسير آيات من القرآن الكريم', cat: 'tafsir-quran' },
      { title: 'فتاوى ومسائل', cat: 'fatawa-masail' },
      { title: 'مسائل الجاهلية', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'مفيد المستفيد في كفر تارك التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'مجموعة رسائل في التوحيد والإيمان', cat: 'aqeedah-tawheed' },
      { title: 'رسالة في الرد على الرافضة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'مختصر الإنصاف والشرح الكبير', cat: 'fiqh-hanbali' },
      { title: 'أربع قواعد تدور الأحكام عليها، ويليها نبذة في اتباع النصوص مع احترام العلماء', cat: 'fiqh-comparative-usul' },
      { title: 'مبحث الاجتهاد والخلاف', cat: 'fiqh-comparative-usul' },
      { title: 'كتاب الطهارة', cat: 'fiqh-hanbali' },
      { title: 'آداب المشي إلى الصلاة', cat: 'fiqh-hanbali', sec: ['zuhd-raqaiq'] },
      { title: 'أحكام تمني الموت', cat: 'zuhd-raqaiq', sec: ['fiqh-hanbali'] },
      { title: 'دلائل التوحيد – خمسون سؤالاً وجواباً في العقيدة', cat: 'aqeedah-tawheed' },
      { title: 'هذه مسائل – من كلام شيخ الإسلام ابن تيمية', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'مختصر تفسير سورة الأنفال', cat: 'tafsir-quran' },
      { title: 'الرسائل الشخصية', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'كتاب الكبائر', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] },
      { title: 'مختصر السيرة النبوية', cat: 'seerah-shamail' },
      { title: 'الأصول الثلاثة والأصول الستة والقواعد الأربع', cat: 'aqeedah-tawheed' },
      { title: 'الخطب المنبرية', cat: 'zuhd-raqaiq' },
      {
        title: 'مجموعة كتب الفقه للإمام محمد بن عبد الوهاب',
        cat: 'fiqh-hanbali',
        needsReview: true,
        reviewNote: 'وردت في القسم ١٨٦ كمجموعة مستقلة وتحتاج ربط ملفاتها أو تفصيل محتوياتها.'
      }
    ]
  },
  // 8
  {
    id: 'imam-ahmad',
    name: 'الإمام أحمد بن حنبل الشيباني',
    shortName: 'الإمام أحمد بن حنبل',
    deathYear: 'ت 241هـ',
    specialties: ['الحديث وعلومه', 'السنة والاعتقاد', 'الفقه الحنبلي'],
    bio: 'إمام أهل السنة والجماعة وصاحب المسند والزهد وأصول السنة.',
    color: '#1E4D3A',
    books: [
      { title: 'الزهد', cat: 'zuhd-raqaiq' },
      { title: 'كتاب الأشربة', cat: 'fiqh-hanbali', sec: ['hadith-sciences'] },
      { title: 'سؤالات أبي داود', cat: 'fatawa-masail', sec: ['fiqh-hanbali'] },
      { title: 'فضائل الصحابة', cat: 'sahaba-tabiun' },
      { title: 'أصول السنة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'كتاب العقيدة', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] },
      { title: 'الرد على الجهمية والزنادقة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'المسند', cat: 'hadith-sciences' },
      {
        title: 'فقه الإمام أحمد بن حنبل – الزوائد',
        cat: 'fiqh-hanbali',
        altTitles: ['الزوائد – فقه إمام أهل السنة أحمد بن حنبل'],
        needsReview: true,
        reviewNote: 'ورد أيضاً في القسم ١٨٦ باسم «الزوائد – فقه إمام أهل السنة أحمد بن حنبل» للتثبت من الجامع والنسخة.'
      }
    ]
  },
  // 9
  {
    id: 'abdullah-ibn-ahmad',
    name: 'عبد الله بن الإمام أحمد بن حنبل',
    shortName: 'عبد الله بن أحمد بن حنبل',
    deathYear: 'ت 290هـ',
    specialties: ['السنة والاعتقاد', 'الحديث وعلومه', 'الصحابة والتابعون'],
    bio: 'الإمام الحافظ ابن الإمام أحمد وراوي المسند ومؤلف كتاب السنة.',
    color: '#0F5C73',
    books: [
      { title: 'كتاب السنة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'فضائل عثمان بن عفان رضي الله عنه', cat: 'sahaba-tabiun' }
    ]
  },
  // 10 (merges 25 & 145)
  {
    id: 'abu-bakr-al-khallal',
    name: 'الإمام أبو بكر أحمد بن محمد بن هارون الخلال',
    shortName: 'أبو بكر الخلال',
    deathYear: 'ت 311هـ',
    specialties: ['السنة والاعتقاد', 'الفقه الحنبلي'],
    bio: 'جامع علم الإمام أحمد وصاحب كتاب السنة والجامع.',
    color: '#1C3D7A',
    books: [
      {
        title: 'كتاب السنة',
        cat: 'sunnah-itiqad',
        sec: ['aqeedah-tawheed'],
        volumesCount: 7,
        volumesLabel: '٧ مجلدات في ٥ ملفات',
        bundledNote: 'سبعة مجلدات في خمسة ملفات حسب القائمة الأصلية.',
        volumes: [
          { number: '1', title: 'الملف الأول (المجلدان ١–٢)' },
          { number: '2', title: 'الملف الثاني (المجلد ٣)' },
          { number: '3', title: 'الملف الثالث (المجلد ٤)' },
          { number: '4', title: 'الملف الرابع (المجلد ٥)' },
          { number: '5', title: 'الملف الخامس (المجلدان ٦–٧)' }
        ]
      },
      { title: 'القراءة عند القبور', cat: 'fiqh-hanbali', sec: ['sunnah-itiqad'] },
      { title: 'الجامع', cat: 'fiqh-hanbali' },
      { title: 'الأمر بالمعروف والنهي عن المنكر', cat: 'zuhd-raqaiq', sec: ['fiqh-hanbali'] }
    ]
  },
  // 11
  {
    id: 'abu-yala-al-farra',
    name: 'الإمام القاضي أبو يعلى الفراء – محمد بن الحسين بن محمد بن خلف',
    shortName: 'القاضي أبو يعلى الفراء',
    deathYear: 'ت 458هـ',
    specialties: ['العقيدة والتوحيد', 'الفقه الحنبلي', 'الصحابة والتابعون'],
    bio: 'شيخ الحنابلة في بغداد وصاحب إبطال التأويلات وكتاب الاعتقاد.',
    color: '#4C1D95',
    books: [
      { title: 'تنزيه خال المؤمنين معاوية بن أبي سفيان رضي الله عنه من الظلم والفسق في مطالبته بدم أمير المؤمنين عثمان رضي الله عنه', cat: 'sahaba-tabiun' },
      { title: 'إبطال التأويلات لأخبار الصفات', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'الأمر بالمعروف والنهي عن المنكر', cat: 'zuhd-raqaiq' },
      { title: 'كتاب الإيمان', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] },
      { title: 'كتاب الاعتقاد', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'كتاب التوكل', cat: 'zuhd-raqaiq' }
    ]
  },
  // 12
  {
    id: 'ibn-al-banna',
    name: 'الإمام ابن البناء الحنبلي – الحسن بن أحمد بن عبد الله',
    shortName: 'ابن البناء الحنبلي',
    deathYear: 'ت 471هـ',
    specialties: ['السنة والاعتقاد', 'الردود والمناظرات'],
    bio: 'الإمام الفقيه الحنبلي صاحب المختار في أصول السنة والرد على المبتدعة.',
    color: '#0D6E5B',
    books: [
      { title: 'المختار في أصول السنة', cat: 'sunnah-itiqad' },
      { title: 'الأصول المجردة على ترتيب القصيدة المجودة', cat: 'aqeedah-tawheed' },
      { title: 'الرد على المبتدعة', cat: 'rudud-munazarat', sec: ['sunnah-itiqad'] }
    ]
  },
  // 13 (merges 161)
  {
    id: 'ibn-al-jawzi',
    name: 'الإمام ابن الجوزي – عبد الرحمن بن علي بن محمد أبو الفرج البغدادي',
    shortName: 'ابن الجوزي',
    deathYear: 'ت 597هـ',
    specialties: ['التفسير وعلوم القرآن', 'التاريخ والتراجم', 'الزهد والرقائق', 'اللغة والأدب'],
    bio: 'العلامة الحافظ الواعظ المؤرخ صاحب زاد المسير وصيد الخاطر وتلبيس إبليس والمنتظم.',
    color: '#9C4A1A',
    books: [
      {
        title: 'المذهب الأحمد في مذهب الإمام أحمد',
        cat: 'fiqh-hanbali',
        needsReview: true,
        reviewNote: 'ورد باسم ابن الجوزي في القائمة ومُدرج أيضاً في القسم ١٨٦ للمراجعة التوثيقية.'
      },
      { title: 'أخبار الظراف والمتماجنين', cat: 'arabic-adab' },
      { title: 'نواسخ القرآن', cat: 'tafsir-quran' },
      { title: 'تلبيس إبليس', cat: 'rudud-munazarat', sec: ['zuhd-raqaiq'] },
      { title: 'صيد الخاطر', cat: 'zuhd-raqaiq', sec: ['arabic-adab'] },
      { title: 'أخبار النساء', cat: 'arabic-adab', sec: ['history-tarajim'] },
      { title: 'بستان الواعظين ورياض السامعين', cat: 'zuhd-raqaiq' },
      { title: 'أخبار الأذكياء', cat: 'arabic-adab' },
      { title: 'أخبار الحمقى والمغفلين', cat: 'arabic-adab' },
      { title: 'بحر الدموع', cat: 'zuhd-raqaiq' },
      { title: 'زاد المسير في علم التفسير', cat: 'tafsir-quran' },
      { title: 'المنتظم في تاريخ الملوك والأمم', cat: 'history-tarajim' }
    ]
  },
  // 14 (merges 82, 131, 170)
  {
    id: 'ibn-qudamah',
    name: 'الإمام موفق الدين عبد الله بن أحمد بن قدامة المقدسي',
    shortName: 'ابن قدامة المقدسي',
    deathYear: 'ت 620هـ',
    specialties: ['الفقه الحنبلي', 'الفقه المقارن', 'العقيدة والتوحيد'],
    bio: 'شيخ المذهب الحنبلي وصاحب المغني والمقنع والكافي ولمعة الاعتقاد.',
    color: '#1E4D3A',
    books: [
      {
        title: 'المغني',
        cat: 'fiqh-hanbali',
        sec: ['fiqh-comparative-usul'],
        volumesCount: 15,
        volumesLabel: '١٥ جزءاً مفهرساً',
        volumes: AL_MUGHNI_VOLUMES
      },
      { title: 'المقنع في فقه الإمام أحمد بن حنبل', cat: 'fiqh-hanbali', altTitles: ['المقنع'] },
      { title: 'الكافي في الفقه', cat: 'fiqh-hanbali', altTitles: ['الكافي'] },
      { title: 'مختصر منهاج القاصدين', cat: 'zuhd-raqaiq' },
      { title: 'لمعة الاعتقاد', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] },
      { title: 'وصية ابن قدامة المقدسي', cat: 'zuhd-raqaiq', altTitles: ['وصية ابن قدامة'] }
    ]
  },
  // 15 (merges 175)
  {
    id: 'ibn-muflih',
    name: 'الإمام شمس الدين محمد بن مفلح المقدسي',
    shortName: 'ابن مفلح المقدسي',
    deathYear: 'ت 763هـ',
    specialties: ['الزهد والرقائق والآداب', 'الفقه الحنبلي'],
    bio: 'تلميذ ابن تيمية وصاحب الآداب الشرعية والفروع.',
    color: '#2E5D34',
    books: [
      { title: 'الآداب الشرعية', cat: 'zuhd-raqaiq', sec: ['fiqh-hanbali'] }
    ]
  },
  // 16 (merges 160)
  {
    id: 'ibn-rajab',
    name: 'الحافظ زين الدين عبد الرحمن بن أحمد بن رجب الحنبلي',
    shortName: 'ابن رجب الحنبلي',
    deathYear: 'ت 795هـ',
    specialties: ['الحديث وعلومه', 'الزهد والرقائق', 'الفقه الحنبلي'],
    bio: 'الحافظ الفقيه صاحب جامع العلوم والحكم ولطائف المعارف.',
    color: '#06684E',
    books: [
      { title: 'لطائف المعارف', cat: 'zuhd-raqaiq' },
      { title: 'جامع العلوم والحكم في شرح خمسين حديثاً من جوامع الكلم', cat: 'hadith-sciences', altTitles: ['جامع العلوم والحكم'] },
      { title: 'مجموع رسائل ابن رجب', cat: 'fatawa-masail', sec: ['zuhd-raqaiq'] },
      { title: 'أحكام الخواتيم وما يتعلق بها', cat: 'fiqh-hanbali', altTitles: ['أحكام الخواتيم'] },
      { title: 'فضل علم السلف على علم الخلف', cat: 'sunnah-itiqad', sec: ['zuhd-raqaiq'] }
    ]
  },
  // 17
  {
    id: 'al-saffarini',
    name: 'الإمام شمس الدين محمد بن أحمد بن سالم السفاريني الحنبلي',
    shortName: 'الإمام السفاريني',
    deathYear: 'ت 1188هـ',
    specialties: ['العقيدة والتوحيد', 'الآداب الشرعية'],
    bio: 'العلامة الحنبلي صاحب لوامع الأنوار وغذاء الألباب.',
    color: '#1C3D7A',
    books: [
      { title: 'العقيدة السفارينية', cat: 'aqeedah-tawheed' },
      { title: 'غذاء الألباب', cat: 'zuhd-raqaiq', sec: ['fiqh-hanbali'] },
      { title: 'الموجز في العقيدة الإسلامية', cat: 'aqeedah-tawheed' }
    ]
  },
  // 19 (merges 76, 130, 169)
  {
    id: 'ibn-abd-al-barr',
    name: 'الإمام الحافظ أبو عمر يوسف بن عبد الله بن عبد البر النمري القرطبي',
    shortName: 'ابن عبد البر',
    deathYear: 'ت 463هـ',
    specialties: ['الحديث وعلومه', 'الفقه المقارن', 'السيرة والتاريخ'],
    bio: 'حافظ المغرب وصاحب التمهيد وجامع بيان العلم وفضله.',
    color: '#1E3A5F',
    books: [
      { title: 'الدرر في اختصار المغازي والسير', cat: 'seerah-shamail' },
      { title: 'التمهيد – شرح موطأ مالك', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'], altTitles: ['التمهيد'] },
      { title: 'الكافي (في فقه أهل المدينة)', cat: 'fiqh-comparative-usul', altTitles: ['الكافي'] },
      { title: 'جامع بيان العلم وفضله', cat: 'hadith-sciences', sec: ['zuhd-raqaiq'] },
      { title: 'بهجة المجالس وأنس المجالس', cat: 'arabic-adab', sec: ['zuhd-raqaiq'] },
      {
        title: 'المنتقى (المنسوب في القائمة لابن عبد البر)',
        cat: 'hadith-sciences',
        needsReview: true,
        reviewNote: 'ورد في القسم ٧٦ تحت ابن عبد البر مع التنبيه: «يراجع المؤلف قبل تثبيت النسبة».'
      }
    ]
  },
  // 20 (merges 138)
  {
    id: 'ibn-battah',
    name: 'الإمام أبو عبد الله عبيد الله بن محمد بن بطة العكبري',
    shortName: 'ابن بطة العكبري',
    deathYear: 'ت 387هـ',
    specialties: ['السنة والاعتقاد', 'العقيدة والتوحيد'],
    bio: 'الإمام الحنبلي صاحب الإبانة الكبرى والصغرى.',
    color: '#0F5C73',
    books: [
      { title: 'الإبانة عن شريعة الفرقة الناجية ومجانبة الفرق المذمومة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 21 (merges 73, 137)
  {
    id: 'ibn-al-mundhir',
    name: 'الإمام الحافظ أبو بكر محمد بن إبراهيم بن المنذر النيسابوري',
    shortName: 'ابن المنذر',
    deathYear: 'ت 319هـ',
    specialties: ['الفقه المقارن وأصول الفقه'],
    bio: 'المجتهد الحافظ صاحب الإجماع والأوسط والإشراف.',
    color: '#1E3A5F',
    books: [
      { title: 'الإجماع', cat: 'fiqh-comparative-usul' }
    ]
  },
  // 22 (merges 23)
  {
    id: 'al-marrudhi',
    name: 'الإمام أبو بكر أحمد بن محمد المروذي (ت 275هـ)',
    shortName: 'أبو بكر المروذي',
    deathYear: 'ت 275هـ',
    specialties: ['الزهد والرقائق', 'السنة والاعتقاد', 'التراجم'],
    bio: 'أجلّ أصحاب الإمام أحمد بن حنبل وراوي الورع وأخبار الشيوخ.',
    color: '#2E5D34',
    books: [
      { title: 'الورع', cat: 'zuhd-raqaiq' },
      { title: 'الجمعة وفضلها', cat: 'hadith-sciences', sec: ['fiqh-hanbali'] },
      { title: 'كتاب أخبار الشيوخ وأخلاقهم', cat: 'history-tarajim', sec: ['zuhd-raqaiq'] }
    ]
  },
  // 24 (merges 34, 85, 159, 179)
  {
    id: 'muhammad-ibn-nasr-al-marwazi',
    name: 'الإمام أبو عبد الله محمد بن نصر المروزي (وأبو بكر المروزي وفق القائمة)',
    shortName: 'الإمام المروزي',
    deathYear: 'ت 294هـ',
    specialties: ['الحديث وعلومه', 'الفقه المقارن', 'الزهد والرقائق'],
    bio: 'الإمام المجتهد صاحب تعظيم قدر الصلاة ومختصر قيام الليل ورمضان والوتر.',
    color: '#0D6E5B',
    books: [
      { title: 'تعظيم قدر الصلاة', cat: 'aqeedah-tawheed', sec: ['fiqh-comparative-usul'] },
      { title: 'مختصر قيام الليل ورمضان والوتر', cat: 'fiqh-comparative-usul', sec: ['zuhd-raqaiq'] },
      {
        title: 'كتاب الصيام (المروزي)',
        cat: 'fiqh-comparative-usul',
        needsReview: true,
        reviewNote: 'ورد في القسم ٢٤ تحت أبي بكر المروزي مع التنبيه: «يُراجع ضبط نسبة المؤلف».'
      }
    ]
  },
  // 26 - Sheikh Al-Islam Ibn Taymiyyah (ALL 68 titles!)
  {
    id: 'ibn-taymiyyah',
    name: 'شيخ الإسلام ابن تيمية – أحمد بن عبد الحليم بن عبد السلام الحراني (ت 728هـ)',
    shortName: 'ابن تيمية',
    deathYear: 'ت 728هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل', 'الفقه الحنبلي', 'الردود والمناظرات'],
    bio: 'شيخ الإسلام تقي الدين أبو العباس أحمد بن عبد الحليم الحراني الدمشقي.',
    color: '#06684E',
    books: [
      {
        title: 'مجموع الفتاوى',
        cat: 'fatawa-masail',
        sec: ['aqeedah-tawheed', 'fiqh-hanbali', 'tafsir-quran'],
        volumesCount: 40,
        volumesLabel: '٣٩ جزءاً (٠ إلى ٣٩ وفق ترتيب القائمة)',
        volumes: MAJMOO_AL_FATAWA_VOLUMES
      },
      { title: 'الإيمان الأوسط', cat: 'aqeedah-tawheed' },
      { title: 'الاستقامة', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'درء تعارض العقل والنقل', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'العبودية', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'منهاج السنة النبوية في نقض كلام الشيعة والقدرية', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الفتوى الحموية الكبرى', cat: 'aqeedah-tawheed' },
      { title: 'جواب الاعتراضات المصرية على الفتيا الحموية', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'مختصر الصارم المسلول على شاتم الرسول ﷺ', cat: 'fiqh-comparative-usul', sec: ['aqeedah-tawheed'] },
      { title: 'المنهج القويم في اختصار اقتضاء الصراط المستقيم', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] },
      { title: 'رفع الملام عن الأئمة الأعلام', cat: 'fiqh-comparative-usul' },
      { title: 'السياسة الشرعية في إصلاح الراعي والرعية', cat: 'fiqh-comparative-usul' },
      { title: 'قاعدة جليلة في التوسل والوسيلة', cat: 'aqeedah-tawheed' },
      { title: 'العقيدة الواسطية', cat: 'aqeedah-tawheed' },
      { title: 'شرح العقيدة الأصفهانية', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      {
        title: 'شرح العمدة',
        cat: 'fiqh-hanbali',
        volumesCount: 5,
        volumesLabel: '٥ مجلدات',
        volumes: [1, 2, 3, 4, 5].map((n) => ({ number: String(n), title: `شرح العمدة — المجلد ${n}` }))
      },
      { title: 'رسالة شيخ الإسلام ابن تيمية للمجاهدين – الفتاوى 28/410', cat: 'fatawa-masail' },
      { title: 'الاختيارات الفقهية لشيخ الإسلام ابن تيمية', cat: 'fiqh-hanbali', sec: ['fiqh-comparative-usul'] },
      { title: 'الانتصار لأهل الأثر المطبوع باسم نقض المنطق', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الرد على السبكي في مسألة تعليق الطلاق', cat: 'rudud-munazarat', sec: ['fiqh-comparative-usul'] },
      { title: 'العقود الدرية في ذكر مناقب شيخ الإسلام ابن تيمية', cat: 'history-tarajim' },
      { title: 'الرد على الشاذلي في حزبيه وما صنف في آداب الطريق', cat: 'rudud-munazarat' },
      { title: 'تنبيه الرجل العاقل على تمويه الجدل الباطل', cat: 'rudud-munazarat' },
      { title: 'شفاء العليل في اختصار إبطال التحليل', cat: 'fiqh-comparative-usul' },
      {
        title: 'الجامع لسيرة شيخ الإسلام ابن تيمية خلال سبعة قرون',
        cat: 'history-tarajim',
        volumesCount: 2,
        volumesLabel: 'جزآن',
        volumes: [
          { number: '1', title: 'الجامع لسيرة شيخ الإسلام ابن تيمية خلال سبعة قرون – الجزء الأول' },
          { number: '2', title: 'الجامع لسيرة شيخ الإسلام ابن تيمية خلال سبعة قرون – الجزء الثاني' }
        ]
      },
      {
        title: 'جامع المسائل',
        cat: 'fatawa-masail',
        volumesCount: 8,
        volumesLabel: '٨ مجلدات',
        volumes: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ number: String(n), title: `جامع المسائل — المجلد ${n}` }))
      },
      { title: 'فتاوى النساء', cat: 'fatawa-masail' },
      { title: 'زيارة القبور والاستنجاد بالمقبور', cat: 'aqeedah-tawheed' },
      { title: 'الحجج النقلية والعقلية', cat: 'aqeedah-tawheed' },
      { title: 'الجواب الباهر في زوار المقابر', cat: 'aqeedah-tawheed' },
      { title: 'قاعدة في الانغماس في العدو وهل يجوز؟', cat: 'fatawa-masail' },
      { title: 'اقتضاء الصراط المستقيم لمخالفة أصحاب الجحيم', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'الصارم المسلول على شاتم الرسول', cat: 'fiqh-comparative-usul', sec: ['aqeedah-tawheed'] },
      { title: 'مواعظ شيخ الإسلام ابن تيمية', cat: 'zuhd-raqaiq' },
      { title: 'الجواب الصحيح لمن بدل دين المسيح', cat: 'rudud-munazarat' },
      { title: 'المجموعة العلية من كتب ورسائل وفتاوى شيخ الإسلام ابن تيمية', cat: 'fatawa-masail' },
      { title: 'مسألة في توحيد الفلاسفة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'مسألة المرابطة بالثغور أفضل أم المجاورة بمكة', cat: 'fatawa-masail' },
      { title: 'شرح حديث أبي بكر الصديق: اللهم إني ظلمت نفسي ظلماً كثيراً', cat: 'hadith-sciences', sec: ['zuhd-raqaiq'] },
      { title: 'الحسنة والسيئة', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'الأمر بالمعروف والنهي عن المنكر', cat: 'zuhd-raqaiq', sec: ['fiqh-comparative-usul'] },
      { title: 'الجواب الفاصل بتمييز الحق من الباطل', cat: 'rudud-munazarat' },
      { title: 'الفرقان بين الحق والبطلان', cat: 'aqeedah-tawheed' },
      { title: 'الحسبة', cat: 'fiqh-comparative-usul' },
      { title: 'قاعدة في الأموال السلطانية', cat: 'fiqh-comparative-usul' },
      { title: 'مسألة في المرشدة', cat: 'aqeedah-tawheed' },
      { title: 'النصيرية طغاة سورية', cat: 'fatawa-masail', sec: ['rudud-munazarat'] },
      { title: 'فتيا في الزيارة الشرعية والبدعية', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'بغية المرتاد في الرد على المتفلسفة والقرامطة والباطنية أهل الإلحاد', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'التحفة العراقية في الأعمال القلبية', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] },
      { title: 'الوصية الكبرى', cat: 'sunnah-itiqad', sec: ['zuhd-raqaiq'] },
      { title: 'الرسالة التدمرية', cat: 'aqeedah-tawheed' },
      { title: 'رسالة فيمن يزعمون أنهم يحضرون الجن بين أيديهم بالأقسام والآيات ويتصرفون بهم', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'شرح قول النبي ﷺ دعوة أخي ذي النون: لا إله إلا أنت سبحانك إني كنت من الظالمين', cat: 'tafsir-quran', sec: ['zuhd-raqaiq'] },
      { title: 'اللمعة في الأجوبة السبعة', cat: 'fatawa-masail' },
      { title: 'مسألة حدوث العالم', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'الاحتجاج بالقدر', cat: 'aqeedah-tawheed' },
      { title: 'قاعدة عظيمة في الفرق بين عبادات أهل الإسلام والإيمان وعبادات أهل الشرك والنفاق', cat: 'aqeedah-tawheed' },
      { title: 'قاعدة حسنة في الباقيات الصالحات', cat: 'zuhd-raqaiq' },
      { title: 'الرد على من قال بفناء الجنة والنار', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'جواب في الحلف بغير الله والصلاة إلى القبور ويليه فصل في الاستغاثة', cat: 'aqeedah-tawheed', sec: ['fatawa-masail'] },
      { title: 'الفتاوى العراقية', cat: 'fatawa-masail' },
      { title: 'رسالة في إهداء الثواب للنبي ﷺ ورسائل أخرى', cat: 'fatawa-masail' },
      { title: 'مسألة في الكنائس', cat: 'fatawa-masail' },
      { title: 'رسالة في عيد النصارى', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'رسالة في فضل أهل البيت وحقوقهم', cat: 'sahaba-tabiun', sec: ['aqeedah-tawheed'] },
      { title: 'الفرقان بين أولياء الرحمن وأولياء الشيطان', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'قاعدة في المحبة', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 27 - Ibn al-Qayyim (ALL 35 titles!)
  {
    id: 'ibn-al-qayyim',
    name: 'الإمام ابن قيم الجوزية – محمد بن أبي بكر بن أيوب الزرعي الدمشقي (ت 751هـ)',
    shortName: 'ابن القيم',
    deathYear: 'ت 751هـ',
    specialties: ['العقيدة والتوحيد', 'الفقه المقارن', 'الزهد والرقائق', 'الطب النبوي'],
    bio: 'العلامة المحقق شمس الدين أبو عبد الله محمد بن أبي بكر ابن قيم الجوزية.',
    color: '#1C3D7A',
    books: [
      { title: 'الكافية الشافية في الانتصار للفرقة الناجية – نونية ابن القيم (المتن)', cat: 'aqeedah-tawheed' },
      { title: 'الكافية الشافية في الانتصار للفرقة الناجية – نونية ابن القيم (المشروحة)', cat: 'aqeedah-tawheed' },
      { title: 'شرح الأسماء الحسنى', cat: 'aqeedah-tawheed' },
      { title: 'الطب النبوي', cat: 'prophetic-medicine', sec: ['seerah-shamail'] },
      {
        title: 'مجموعة رسائل ابن القيم',
        cat: 'fatawa-masail',
        sec: ['zuhd-raqaiq'],
        volumesCount: 4,
        volumesLabel: '٤ رسائل في مجموعة واحدة',
        bundledNote: 'تشمل: الرسالة التبوكية، رسالة ابن القيم إلى أحد إخوانه، إغاثة اللهفان في حكم طلاق الغضبان، وفتيا في صيغة الحمد.',
        volumes: [
          { number: '1', title: 'الرسالة التبوكية' },
          { number: '2', title: 'رسالة ابن القيم إلى أحد إخوانه' },
          { number: '3', title: 'إغاثة اللهفان في حكم طلاق الغضبان' },
          { number: '4', title: 'فتيا في صيغة الحمد' }
        ]
      },
      { title: 'شفاء العليل', cat: 'aqeedah-tawheed' },
      { title: 'أحكام أهل الذمة', cat: 'fiqh-comparative-usul' },
      { title: 'كتاب الروح', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'روضة المحبين ونزهة المشتاقين', cat: 'zuhd-raqaiq', sec: ['arabic-adab'] },
      { title: 'حادي الأرواح إلى بلاد الأفراح', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] },
      { title: 'الداء والدواء', cat: 'zuhd-raqaiq' },
      { title: 'تحفة المودود بأحكام المولود', cat: 'fiqh-comparative-usul' },
      { title: 'التبيان في أيمان القرآن', cat: 'tafsir-quran' },
      { title: 'عدة الصابرين وذخيرة الشاكرين', cat: 'zuhd-raqaiq' },
      { title: 'كتاب الصلاة', cat: 'fiqh-hanbali', sec: ['zuhd-raqaiq'] },
      { title: 'المنار المنيف في الصحيح والضعيف', cat: 'hadith-sciences' },
      { title: 'الطرق الحكمية في السياسة الشرعية', cat: 'fiqh-comparative-usul' },
      { title: 'الفوائد', cat: 'zuhd-raqaiq' },
      { title: 'طريق الهجرتين وباب السعادتين', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] },
      { title: 'الفروسية المحمدية', cat: 'fiqh-comparative-usul' },
      { title: 'هداية الحيارى في أجوبة اليهود والنصارى', cat: 'rudud-munazarat' },
      { title: 'اجتماع الجيوش الإسلامية على حرب المعطلة والجهمية', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'زاد المعاد في هدي خير العباد', cat: 'seerah-shamail', sec: ['fiqh-comparative-usul'] },
      { title: 'الصواعق المرسلة على الجهمية والمعطلة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'مدارج السالكين', cat: 'zuhd-raqaiq' },
      { title: 'إغاثة اللهفان من مصائد الشيطان', cat: 'zuhd-raqaiq', sec: ['aqeedah-tawheed'] },
      { title: 'مختصر الصواعق المرسلة على الجهمية والمعطلة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'بدائع الفوائد', cat: 'tafsir-quran', sec: ['arabic-adab'] },
      { title: 'جلاء الأفهام في فضل الصلاة والسلام على خير الأنام', cat: 'seerah-shamail', sec: ['hadith-sciences'] },
      { title: 'الوابل الصيب ورافع الكلم الطيب', cat: 'zuhd-raqaiq' },
      { title: 'رفع اليدين في الصلاة', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'] },
      { title: 'مفتاح دار السعادة ومنشور ولاية العلم والإرادة', cat: 'aqeedah-tawheed', sec: ['zuhd-raqaiq'] },
      { title: 'المغازي والترجمة النبوية', cat: 'seerah-shamail' },
      { title: 'أهوال القبور', cat: 'zuhd-raqaiq' },
      { title: 'الكلام على مسألة السماع', cat: 'fiqh-comparative-usul', sec: ['zuhd-raqaiq'] }
    ]
  },
  // 28 (merges 166)
  {
    id: 'al-dhahabi',
    name: 'الإمام الحافظ شمس الدين محمد بن أحمد بن عثمان الذهبي',
    shortName: 'الإمام الذهبي',
    deathYear: 'ت 748هـ',
    specialties: ['التاريخ الإسلامي والتراجم', 'العقيدة والتوحيد', 'الحديث وعلومه'],
    bio: 'مؤرخ الإسلام وحافظه صاحب سير أعلام النبلاء وتاريخ الإسلام والعلو.',
    color: '#7F2944',
    books: [
      { title: 'تاريخ الإسلام ووفيات المشاهير والأعلام', cat: 'history-tarajim', altTitles: ['تاريخ الإسلام'] },
      { title: 'العلو للعلي الغفار في إيضاح صحيح الأخبار وسقيمها', cat: 'aqeedah-tawheed', altTitles: ['العلو للعلي الغفار'] },
      { title: 'العبر في خبر من غبر', cat: 'history-tarajim' },
      { title: 'سير أعلام النبلاء', cat: 'history-tarajim' },
      { title: 'كتاب الكبائر', cat: 'zuhd-raqaiq', altTitles: ['الكبائر'] }
    ]
  },
  // 29 (merges 134)
  {
    id: 'ibn-hajar',
    name: 'الإمام الحافظ أحمد بن علي بن حجر العسقلاني',
    shortName: 'ابن حجر العسقلاني',
    deathYear: 'ت 852هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'التاريخ والتراجم'],
    bio: 'أمير المؤمنين في الحديث وصاحب فتح الباري وبلوغ المرام وتهذيب التهذيب.',
    color: '#1C3D7A',
    books: [
      {
        title: 'الخصال المكفرة للذنوب',
        cat: 'hadith-sciences',
        sec: ['zuhd-raqaiq'],
        needsReview: true,
        reviewNote: 'وردت في القائمة منسوبة إلى ابن حجر العسقلاني وتحت ابن الجوزي وتحتاج مراجعة توثيقية.'
      },
      { title: 'تحرير تقريب التهذيب', cat: 'hadith-sciences', sec: ['history-tarajim'] },
      { title: 'بلوغ المرام', cat: 'hadith-sciences' },
      { title: 'تهذيب التهذيب', cat: 'history-tarajim', sec: ['hadith-sciences'] },
      {
        title: 'فتح الباري بشرح صحيح البخاري',
        cat: 'hadith-sciences',
        volumesCount: 3,
        volumesLabel: '٣ أقسام رئيسية (مقدمة الناشر + هدي الساري + بقية الفتح)',
        volumes: [
          { number: '1', title: 'مقدمة الناشر' },
          { number: '2', title: 'هدي الساري (مقدمة فتح الباري)' },
          { number: '3', title: 'بقية كتاب فتح الباري بشرح صحيح البخاري' }
        ]
      }
    ]
  },
  // 30
  {
    id: 'ibn-kathir',
    name: 'الإمام الحافظ عماد الدين إسماعيل بن عمر بن كثير القرشي',
    shortName: 'ابن كثير',
    deathYear: 'ت 774هـ',
    specialties: ['التفسير وعلوم القرآن', 'التاريخ الإسلامي والتراجم', 'السيرة النبوية'],
    bio: 'الإمام المفسر المؤرخ صاحب تفسير القرآن العظيم والبداية والنهاية.',
    color: '#9C4A1A',
    books: [
      { title: 'تفسير القرآن العظيم', cat: 'tafsir-quran', altTitles: ['تفسير ابن كثير'] },
      { title: 'البداية والنهاية', cat: 'history-tarajim', sec: ['seerah-shamail'] }
    ]
  },
  // 31
  {
    id: 'al-tabari',
    name: 'الإمام أبو جعفر محمد بن جرير بن يزيد بن كثير الطبري',
    shortName: 'الإمام الطبري',
    deathYear: 'ت 310هـ',
    specialties: ['التفسير وعلوم القرآن', 'التاريخ الإسلامي', 'الحديث وعلومه'],
    bio: 'إمام المفسرين والمؤرخين وصاحب جامع البيان وتاريخ الرسل والملوك.',
    color: '#0D6E5B',
    books: [
      { title: 'تفسير الطبري', cat: 'tafsir-quran' },
      { title: 'مكارم الأخلاق', cat: 'zuhd-raqaiq' },
      { title: 'التبصير في معالم الدين', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] },
      { title: 'صريح السنة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'اختلاف الفقهاء', cat: 'fiqh-comparative-usul' },
      { title: 'تهذيب الآثار', cat: 'hadith-sciences' },
      { title: 'ذيل المذيل', cat: 'history-tarajim', sec: ['sahaba-tabiun'] },
      { title: 'تاريخ الطبري – تاريخ الرسل والملوك', cat: 'history-tarajim' }
    ]
  },
  // 32
  {
    id: 'al-ajurri',
    name: 'الإمام أبو بكر محمد بن الحسين الآجري البغدادي',
    shortName: 'الإمام الآجري',
    deathYear: 'ت 360هـ',
    specialties: ['السنة والاعتقاد', 'الزهد والرقائق والآداب'],
    bio: 'الإمام المحدث الفقيه صاحب كتاب الشريعة وأخلاق العلماء.',
    color: '#0F5C73',
    books: [
      { title: 'كتاب الشريعة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'كتاب الأربعين حديثاً', cat: 'hadith-sciences' },
      { title: 'فضل قيام الليل والتهجد', cat: 'zuhd-raqaiq' },
      { title: 'كتاب الغرباء', cat: 'zuhd-raqaiq', sec: ['sunnah-itiqad'] },
      { title: 'التصديق بالنظر إلى الله تعالى في الآخرة', cat: 'aqeedah-tawheed' },
      { title: 'تحريم النرد والشطرنج والملاهي', cat: 'fiqh-comparative-usul', sec: ['zuhd-raqaiq'] },
      { title: 'كتاب أخلاق العلماء', cat: 'zuhd-raqaiq' },
      { title: 'كتاب ذم اللواط', cat: 'zuhd-raqaiq' }
    ]
  },
  // 33
  {
    id: 'abu-said-al-darimi',
    name: 'الإمام الحافظ أبو سعيد عثمان بن سعيد الدارمي',
    shortName: 'أبو سعيد الدارمي',
    deathYear: 'ت 280هـ',
    specialties: ['الردود والمناظرات', 'السنة والاعتقاد'],
    bio: 'إمام أهل السنة في هراة وصاحب الرد على الجهمية والنقض على بشر المريسي.',
    color: '#7C2D12',
    books: [
      { title: 'الرد على الجهمية', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'نقض الإمام أبي سعيد عثمان بن سعيد على المريسي الجهمي العنيد فيما افترى على الله عز وجل من التوحيد', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 35 (merges 157)
  {
    id: 'imam-muslim',
    name: 'الإمام أبو الحسين مسلم بن الحجاج القشيري النيسابوري',
    shortName: 'الإمام مسلم',
    deathYear: 'ت 261هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'صاحب الصحيح المسند المختصر وكتاب التمييز في علل الحديث.',
    color: '#1C3D7A',
    books: [
      { title: 'صحيح مسلم', cat: 'hadith-sciences' },
      { title: 'التمييز', cat: 'hadith-sciences' }
    ]
  },
  // 36 (merges 156)
  {
    id: 'imam-al-bukhari',
    name: 'الإمام أبو عبد الله محمد بن إسماعيل البخاري',
    shortName: 'الإمام البخاري',
    deathYear: 'ت 256هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'السنة والاعتقاد', 'التراجم'],
    bio: 'أمير المؤمنين في الحديث وصاحب الجامع الصحيح والأدب المفرد والتاريخ الكبير.',
    color: '#06684E',
    books: [
      { title: 'صحيح البخاري', cat: 'hadith-sciences' },
      { title: 'التاريخ الكبير للإمام البخاري', cat: 'history-tarajim', sec: ['hadith-sciences'], altTitles: ['التاريخ الكبير'] },
      { title: 'الأدب المفرد', cat: 'zuhd-raqaiq', sec: ['hadith-sciences'] },
      { title: 'كتاب خلق أفعال العباد', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'], altTitles: ['خلق أفعال العباد'] }
    ]
  },
  // 37 (merges 150)
  {
    id: 'al-tabarani',
    name: 'الإمام الحافظ سليمان بن أحمد بن أيوب الطبراني',
    shortName: 'الإمام الطبراني',
    deathYear: 'ت 360هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'مسند الدنيا وصاحب المعاجم الثلاثة.',
    color: '#1C3D7A',
    books: [
      { title: 'المعجم الأوسط', cat: 'hadith-sciences' }
    ]
  },
  // 38
  {
    id: 'al-khattabi',
    name: 'الإمام أبو سليمان حمد بن محمد بن إبراهيم الخطابي البستي',
    shortName: 'الإمام الخطابي',
    deathYear: 'ت 388هـ',
    specialties: ['الزهد والرقائق', 'الحديث وعلومه'],
    bio: 'الإمام الفقيه المحدث صاحب معالم السنن والعزلة.',
    color: '#2E5D34',
    books: [
      { title: 'العزلة', cat: 'zuhd-raqaiq' }
    ]
  },
  // 39
  {
    id: 'ibn-abi-khaythamah',
    name: 'الإمام الحافظ أبو بكر أحمد بن زهير بن أبي خيثمة',
    shortName: 'ابن أبي خيثمة',
    deathYear: 'ت 279هـ',
    specialties: ['التاريخ الإسلامي والتراجم', 'الحديث وعلومه'],
    bio: 'الحافظ الثقة صاحب التاريخ الكبير.',
    color: '#7F2944',
    books: [
      { title: 'التاريخ الكبير المعروف بتاريخ ابن أبي خيثمة', cat: 'history-tarajim', sec: ['hadith-sciences'] }
    ]
  },
  // 40
  {
    id: 'al-firyabi',
    name: 'الإمام الحافظ أبو بكر جعفر بن محمد الفريابي',
    shortName: 'الإمام الفريابي',
    deathYear: 'ت 301هـ',
    specialties: ['الحديث وعلومه', 'الفقه المقارن'],
    bio: 'الحافظ المحدث صاحب كتاب الصيام والقدر.',
    color: '#0F5C73',
    books: [
      { title: 'كتاب الصيام', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'] }
    ]
  },
  // 41
  {
    id: 'al-qushayri-al-harrani',
    name: 'الإمام أبو علي محمد بن سعيد القشيري الحراني',
    shortName: 'القشيري الحراني',
    deathYear: 'ت 334هـ',
    specialties: ['التاريخ والتراجم', 'الصحابة والتابعون'],
    bio: 'الحافظ المؤرخ صاحب تاريخ الرقة.',
    color: '#7F2944',
    books: [
      { title: 'تاريخ الرقة ومن نزلها من أصحاب رسول الله ﷺ والتابعين والفقهاء والمحدثين', cat: 'history-tarajim', sec: ['sahaba-tabiun'] }
    ]
  },
  // 42
  {
    id: 'yahya-ibn-main',
    name: 'الإمام أبو زكريا يحيى بن معين البغدادي',
    shortName: 'يحيى بن معين',
    deathYear: 'ت 233هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'التاريخ والتراجم'],
    bio: 'إمام الجرح والتعديل في زمانه.',
    color: '#1C3D7A',
    books: [
      { title: 'تاريخ الإمام يحيى بن معين برواية هاشم بن مرثد الطبراني', cat: 'hadith-sciences', sec: ['history-tarajim'] }
    ]
  },
  // 43
  {
    id: 'qawam-al-sunnah',
    name: 'الإمام إسماعيل بن محمد بن الفضل التميمي الأصبهاني – قوام السنة',
    shortName: 'قوام السنة الأصبهاني',
    deathYear: 'ت 535هـ',
    specialties: ['السيرة والشمائل', 'الزهد والرقائق', 'السنة والاعتقاد'],
    bio: 'الحافظ المفسر صاحب دلائل النبوة والترغيب والترهيب والحجة في بيان المحجة.',
    color: '#9C4A1A',
    books: [
      { title: 'دلائل النبوة', cat: 'seerah-shamail' },
      { title: 'الترغيب والترهيب', cat: 'zuhd-raqaiq', sec: ['hadith-sciences'] }
    ]
  },
  // 44
  {
    id: 'ibn-wahb',
    name: 'الإمام عبد الله بن وهب بن مسلم القرشي المصري',
    shortName: 'عبد الله بن وهب',
    deathYear: 'ت 197هـ',
    specialties: ['السنة والاعتقاد', 'الحديث وعلومه'],
    bio: 'الحافظ الفقيه تلميذ الإمام مالك وصاحب الجامع والقدر.',
    color: '#06684E',
    books: [
      { title: 'القدر', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] }
    ]
  },
  // 45
  {
    id: 'al-adani',
    name: 'الإمام أبو عبد الله محمد بن يحيى بن أبي عمر العدني',
    shortName: 'أبو عبد الله العدني',
    deathYear: 'ت 243هـ',
    specialties: ['السنة والاعتقاد', 'الحديث وعلومه'],
    bio: 'المحدث الحافظ المجاور بمكة صاحب المسند وكتاب الإيمان.',
    color: '#0F5C73',
    books: [
      { title: 'الإيمان', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] }
    ]
  },
  // 46 (merges 128)
  {
    id: 'ibn-abi-al-dunya',
    name: 'الإمام الحافظ أبو بكر عبد الله بن محمد بن عبيد بن أبي الدنيا البغدادي',
    shortName: 'ابن أبي الدنيا',
    deathYear: 'ت 281هـ',
    specialties: ['الزهد والرقائق والآداب', 'التاريخ الإسلامي'],
    bio: 'إمام مصنفي الرقائق والآداب والأخبار المسندة.',
    color: '#2E5D34',
    books: [
      { title: 'موسوعة ابن أبي الدنيا', cat: 'zuhd-raqaiq' },
      { title: 'مقتل أمير المؤمنين علي بن أبي طالب', cat: 'history-tarajim', sec: ['sahaba-tabiun'] },
      { title: 'كتاب الورع', cat: 'zuhd-raqaiq' }
    ]
  },
  // 47 (merges 147)
  {
    id: 'ibn-abi-shaybah',
    name: 'الإمام الحافظ أبو بكر عبد الله بن محمد بن أبي شيبة',
    shortName: 'ابن أبي شيبة',
    deathYear: 'ت 235هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'السنة والاعتقاد'],
    bio: 'صاحب المصنف والمسند وكتاب الإيمان.',
    color: '#1C3D7A',
    books: [
      { title: 'مصنف ابن أبي شيبة', cat: 'hadith-sciences' },
      { title: 'كتاب الإيمان', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] }
    ]
  },
  // 48 (merges 148)
  {
    id: 'abd-al-razzaq',
    name: 'الإمام الحافظ أبو بكر عبد الرزاق بن همام الصنعاني',
    shortName: 'عبد الرزاق الصنعاني',
    deathYear: 'ت 211هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'محدث اليمن وصاحب المصنف والتفسير.',
    color: '#0D6E5B',
    books: [
      { title: 'مصنف عبد الرزاق', cat: 'hadith-sciences' }
    ]
  },
  // 49 (merges 151)
  {
    id: 'al-daraqutni',
    name: 'الإمام الحافظ أبو الحسن علي بن عمر الدارقطني',
    shortName: 'الإمام الدارقطني',
    deathYear: 'ت 385هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'حافظ العصر وإمام العلل وصاحب السنن.',
    color: '#1C3D7A',
    books: [
      { title: 'سنن الدارقطني', cat: 'hadith-sciences' }
    ]
  },
  // 50
  {
    id: 'imam-al-darimi',
    name: 'الإمام الحافظ أبو محمد عبد الله بن عبد الرحمن الدارمي السمرقندي',
    shortName: 'الإمام الدارمي',
    deathYear: 'ت 255هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'صاحب المسند المعروف بسنن الدارمي.',
    color: '#0F5C73',
    books: [
      { title: 'سنن الدارمي', cat: 'hadith-sciences' }
    ]
  },
  // 51 (merges 155)
  {
    id: 'al-tirmidhi',
    name: 'الإمام الحافظ أبو عيسى محمد بن عيسى الترمذي',
    shortName: 'الإمام الترمذي',
    deathYear: 'ت 279هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'السيرة والشمائل'],
    bio: 'صاحب الجامع الصحيح والشمائل المحمدية.',
    color: '#9C4A1A',
    books: [
      { title: 'جامع الترمذي', cat: 'hadith-sciences' },
      { title: 'الشمائل المحمدية', cat: 'seerah-shamail' }
    ]
  },
  // 52 (merges 153)
  {
    id: 'abu-dawud',
    name: 'الإمام الحافظ أبو داود سليمان بن الأشعث السجستاني',
    shortName: 'أبو داود السجستاني',
    deathYear: 'ت 275هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'صاحب السنن وأحد أئمة الكتب الستة.',
    color: '#1E3A5F',
    books: [
      { title: 'سنن أبي داود', cat: 'hadith-sciences' }
    ]
  },
  // 53 (merges 154)
  {
    id: 'ibn-majah',
    name: 'الإمام الحافظ أبو عبد الله محمد بن يزيد بن ماجه القزويني',
    shortName: 'ابن ماجه',
    deathYear: 'ت 273هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'صاحب السنن أحد الكتب الستة.',
    color: '#1C3D7A',
    books: [
      { title: 'سنن ابن ماجه', cat: 'hadith-sciences' }
    ]
  },
  // 54 (merges 152)
  {
    id: 'al-nasai',
    name: 'الإمام الحافظ أبو عبد الرحمن أحمد بن شعيب النسائي',
    shortName: 'الإمام النسائي',
    deathYear: 'ت 303هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'إمام أهل الحديث في عصره وصاحب السنن الكبرى والمجتبى.',
    color: '#06684E',
    books: [
      { title: 'السنن الكبرى للنسائي', cat: 'hadith-sciences', altTitles: ['السنن الكبرى'] }
    ]
  },
  // 55 (merges 136)
  {
    id: 'imam-malik',
    name: 'الإمام مالك بن أنس الأصبحي المدني',
    shortName: 'الإمام مالك بن أنس',
    deathYear: 'ت 179هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'الفقه المقارن'],
    bio: 'إمام دار الهجرة وصاحب الموطأ.',
    color: '#854D0E',
    books: [
      { title: 'موطأ مالك', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'] }
    ]
  },
  // 56 (merges 158)
  {
    id: 'al-humaydi',
    name: 'الإمام الحافظ أبو عبد الله محمد بن فتوح الحميدي',
    shortName: 'الإمام الحميدي',
    deathYear: 'ت 488هـ',
    specialties: ['الحديث النبوي وعلوم الحديث'],
    bio: 'الحافظ الأندلسي صاحب الجمع بين الصحيحين.',
    color: '#1C3D7A',
    books: [
      { title: 'الجمع بين الصحيحين البخاري ومسلم', cat: 'hadith-sciences', altTitles: ['الجمع بين الصحيحين'] }
    ]
  },
  // 57 (merges 132)
  {
    id: 'abd-al-ghani-al-maqdisi',
    name: 'الحافظ تقي الدين أبو محمد عبد الغني بن عبد الواحد المقدسي',
    shortName: 'عبد الغني المقدسي',
    deathYear: 'ت 600هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'التراجم'],
    bio: 'الحافظ الجليل صاحب عمدة الأحكام والكمال في أسماء الرجال.',
    color: '#1E4D3A',
    books: [
      { title: 'عمدة الأحكام', cat: 'hadith-sciences' },
      { title: 'محنة الإمام أحمد بن حنبل', cat: 'history-tarajim', sec: ['sunnah-itiqad'] }
    ]
  },
  // 58 (merges 129)
  {
    id: 'al-mundhiri',
    name: 'الإمام الحافظ زكي الدين عبد العظيم بن عبد القوي المنذري',
    shortName: 'الإمام المنذري',
    deathYear: 'ت 656هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'الزهد والرقائق'],
    bio: 'الحافظ المصري صاحب الترغيب والترهيب.',
    color: '#2E5D34',
    books: [
      { title: 'الترغيب والترهيب', cat: 'zuhd-raqaiq', sec: ['hadith-sciences'] }
    ]
  },
  // 59 (merges 75, 115, 135, 176)
  {
    id: 'ibn-al-athir',
    name: 'الإمام مجد الدين المبارك وعز الدين علي بن الأثير الجزري',
    shortName: 'ابن الأثير الجزري',
    deathYear: 'ت 606هـ / 630هـ',
    specialties: ['كتب الصحابة والتابعين', 'اللغة والأدب', 'الحديث وعلومه'],
    bio: 'عَلَما بيت ابن الأثير الجزري أصحاب أسد الغابة والنهاية في غريب الحديث.',
    color: '#5B4636',
    books: [
      { title: 'أسد الغابة في معرفة الصحابة', cat: 'sahaba-tabiun', altTitles: ['أسد الغابة'] },
      { title: 'النهاية في غريب الحديث والأثر', cat: 'arabic-adab', sec: ['hadith-sciences'] }
    ]
  },
  // 60 (merges 116)
  {
    id: 'al-khatib-al-baghdadi',
    name: 'الإمام الحافظ أبو بكر أحمد بن علي الخطيب البغدادي',
    shortName: 'الخطيب البغدادي',
    deathYear: 'ت 463هـ',
    specialties: ['الحديث وعلومه', 'التاريخ والتراجم', 'أصول الفقه'],
    bio: 'حافظ المشرق ومؤرخ بغداد وإمام علوم الحديث.',
    color: '#7F2944',
    books: [
      { title: 'شرف أصحاب الحديث', cat: 'hadith-sciences', sec: ['sunnah-itiqad'] },
      { title: 'الفقيه والمتفقه', cat: 'fiqh-comparative-usul' },
      { title: 'رحلة في طلب الحديث', cat: 'hadith-sciences' },
      { title: 'الجامع لأخلاق الراوي وآداب السامع', cat: 'hadith-sciences', sec: ['zuhd-raqaiq'] },
      { title: 'سلسلة تاريخ بغداد', cat: 'history-tarajim', altTitles: ['تاريخ بغداد'] }
    ]
  },
  // 61 (merges 143)
  {
    id: 'abu-nuaym',
    name: 'الإمام الحافظ أبو نعيم أحمد بن عبد الله الأصبهاني',
    shortName: 'أبو نعيم الأصبهاني',
    deathYear: 'ت 430هـ',
    specialties: ['التاريخ والتراجم', 'الزهد والرقائق', 'الطب النبوي'],
    bio: 'الحافظ الكبير صاحب حلية الأولياء ودلائل النبوة.',
    color: '#0E7490',
    books: [
      { title: 'حلية الأولياء وطبقات الأصفياء', cat: 'history-tarajim', sec: ['zuhd-raqaiq', 'sahaba-tabiun'] },
      {
        title: 'موسوعة الطب النبوي',
        cat: 'prophetic-medicine',
        needsReview: true,
        reviewNote: 'وردت في القائمة منسوبة لأبي نعيم الأصبهاني وتحتاج مراجعة توثيقية للنسبة.'
      }
    ]
  },
  // 62 (merges 144)
  {
    id: 'ibn-sad',
    name: 'الإمام محمد بن سعد الزهري البصري البغدادي',
    shortName: 'ابن سعد الزهري',
    deathYear: 'ت 230هـ',
    specialties: ['كتب الصحابة والتابعين', 'السيرة النبوية', 'التاريخ والتراجم'],
    bio: 'صاحب الطبقات الكبرى أجمع مصدر مبكر في السيرة والصحابة والتابعين.',
    color: '#15654B',
    books: [
      { title: 'الطبقات الكبرى', cat: 'sahaba-tabiun', sec: ['history-tarajim', 'seerah-shamail'] }
    ]
  },
  // 63
  {
    id: 'al-zuhri',
    name: 'الإمام محمد بن مسلم بن شهاب الزهري',
    shortName: 'ابن شهاب الزهري',
    deathYear: 'ت 124هـ',
    specialties: ['التفسير وعلوم القرآن', 'الحديث وعلومه'],
    bio: 'إمام التابعين في الحديث والسنة والتفسير.',
    color: '#0D6E5B',
    books: [
      { title: 'الناسخ والمنسوخ في القرآن الكريم', cat: 'tafsir-quran' }
    ]
  },
  // 64 (merges 113, 121, 168)
  {
    id: 'al-mawardi',
    name: 'الإمام أبو الحسن علي بن محمد الماوردي الشافعي',
    shortName: 'الإمام الماوردي',
    deathYear: 'ت 450هـ',
    specialties: ['التفسير وعلوم القرآن', 'الفقه الشافعي', 'الآداب'],
    bio: 'أقضى القضاة وصاحب الأحكام السلطانية وأدب الدين والدنيا والنكت والعيون.',
    color: '#733B87',
    books: [
      { title: 'أدب الدين والدنيا', cat: 'zuhd-raqaiq', sec: ['arabic-adab'] },
      { title: 'النكت والعيون – تفسير الماوردي', cat: 'tafsir-quran', altTitles: ['النكت والعيون'] },
      { title: 'الأحكام السلطانية', cat: 'fiqh-comparative-usul', sec: ['fiqh-shafii'] }
    ]
  },
  // 65 (merges 162)
  {
    id: 'al-suyuti',
    name: 'الإمام الحافظ جلال الدين عبد الرحمن بن أبي بكر السيوطي',
    shortName: 'الإمام السيوطي',
    deathYear: 'ت 911هـ',
    specialties: ['التفسير وعلوم القرآن', 'الحديث وعلومه', 'التراجم'],
    bio: 'الموسوعي المكثر صاحب الدر المنثور والإتقان وتدريب الراوي.',
    color: '#0D6E5B',
    books: [
      { title: 'الدر المنثور في التفسير المأثور', cat: 'tafsir-quran', altTitles: ['الدر المنثور'] },
      { title: 'العرف الوردي في أخبار المهدي', cat: 'hadith-sciences', sec: ['aqeedah-tawheed'] },
      { title: 'المنهاج السوي في ترجمة النووي', cat: 'history-tarajim' }
    ]
  },
  // 66 (merges 163)
  {
    id: 'al-qurtubi',
    name: 'الإمام المفسر أبو عبد الله محمد بن أحمد القرطبي',
    shortName: 'الإمام القرطبي',
    deathYear: 'ت 671هـ',
    specialties: ['التفسير وعلوم القرآن', 'الردود والمناظرات'],
    bio: 'صاحب الجامع لأحكام القرآن والإعلام بما في دين النصارى من الفساد والأوهام.',
    color: '#06684E',
    books: [
      { title: 'تفسير القرطبي – الجامع لأحكام القرآن والمبين لما تضمنه من السنة وآيات الفرقان', cat: 'tafsir-quran', altTitles: ['الجامع لأحكام القرآن'] },
      { title: 'الإعلام بما في دين النصارى من الفساد والأوهام', cat: 'rudud-munazarat' }
    ]
  },
  // 67 (merges 164)
  {
    id: 'al-baghawi',
    name: 'الإمام محيي السنة أبو محمد الحسين بن مسعود البغوي',
    shortName: 'الإمام البغوي',
    deathYear: 'ت 516هـ',
    specialties: ['التفسير وعلوم القرآن', 'الحديث النبوي وعلوم الحديث'],
    bio: 'محيي السنة صاحب معالم التنزيل وشرح السنة.',
    color: '#1C3D7A',
    books: [
      { title: 'تفسير البغوي', cat: 'tafsir-quran' },
      { title: 'شرح السنة', cat: 'hadith-sciences', sec: ['sunnah-itiqad'] }
    ]
  },
  // 68 (merges 165)
  {
    id: 'al-samani',
    name: 'الإمام أبو المظفر منصور بن محمد السمعاني',
    shortName: 'أبو المظفر السمعاني',
    deathYear: 'ت 489هـ',
    specialties: ['التفسير وعلوم القرآن', 'أصول الفقه'],
    bio: 'الإمام الفقيه المفسر صاحب تفسير السمعاني وقواطع الأدلة.',
    color: '#0D6E5B',
    books: [
      { title: 'تفسير السمعاني', cat: 'tafsir-quran' }
    ]
  },
  // 69 (merges 124)
  {
    id: 'al-nawawi',
    name: 'الإمام محيي الدين يحيى بن شرف النووي الشافعي',
    shortName: 'الإمام النووي',
    deathYear: 'ت 676هـ',
    specialties: ['الحديث وعلومه', 'الفقه الشافعي', 'الزهد والرقائق والآداب'],
    bio: 'محرر المذهب الشافعي وصاحب رياض الصالحين والأربعين وشرح مسلم والمجموع.',
    color: '#733B87',
    books: [
      {
        title: 'الأربعون النووية',
        cat: 'hadith-sciences',
        bundledNote: 'تُجمع أيضاً مع كتب الشيخ محمد بن عبد الوهاب في ملف واحد حسب طلب المستخدم.'
      },
      { title: 'شرح صحيح مسلم', cat: 'hadith-sciences' },
      { title: 'كتاب الأذكار', cat: 'zuhd-raqaiq', sec: ['hadith-sciences'] },
      { title: 'رياض الصالحين', cat: 'zuhd-raqaiq', sec: ['hadith-sciences'] },
      { title: 'شرح الأربعين النووية (للإمام النووي)', cat: 'hadith-sciences', altTitles: ['شرح الأربعين النووية'] },
      { title: 'شرح المهذب (المجموع)', cat: 'fiqh-shafii', altTitles: ['شرح المهذب'], volumesLabel: 'متعدد المجلدات' }
    ]
  },
  // 70 (merges 172)
  {
    id: 'ibn-daqiq-al-id',
    name: 'الإمام الحافظ تقي الدين محمد بن علي ابن دقيق العيد',
    shortName: 'ابن دقيق العيد',
    deathYear: 'ت 702هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'الفقه المقارن'],
    bio: 'المجتهد الحافظ صاحب شرح عمدة الأحكام وشرح الأربعين النووية.',
    color: '#1C3D7A',
    books: [
      { title: 'شرح الأربعين النووية (لابن دقيق العيد)', cat: 'hadith-sciences' },
      { title: 'شرح عمدة الأحكام', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'] }
    ]
  },
  // 71 (merges 139)
  {
    id: 'ibn-hibban',
    name: 'الإمام الحافظ أبو حاتم محمد بن حبان البستي',
    shortName: 'ابن حبان',
    deathYear: 'ت 354هـ',
    specialties: ['الزهد والرقائق والآداب', 'الحديث وعلومه'],
    bio: 'الحافظ المصنف صاحب الصحيح وروضة العقلاء.',
    color: '#2E5D34',
    books: [
      { title: 'روضة العقلاء ونزهة الفضلاء', cat: 'zuhd-raqaiq', sec: ['arabic-adab'] }
    ]
  },
  // 72 (merges 140)
  {
    id: 'ibn-waddah',
    name: 'الإمام الحافظ محمد بن وضاح القرطبي',
    shortName: 'ابن وضاح القرطبي',
    deathYear: 'ت 287هـ',
    specialties: ['السنة والاعتقاد', 'الردود والمناظرات'],
    bio: 'محدث الأندلس وصاحب كتاب البدع والنهي عنها.',
    color: '#0F5C73',
    books: [
      { title: 'البدع والنهي عنها', cat: 'sunnah-itiqad', sec: ['rudud-munazarat'] }
    ]
  },
  // 74 (merges 141)
  {
    id: 'al-shatibi',
    name: 'الإمام أبو إسحاق إبراهيم بن موسى الشاطبي الغرناطي',
    shortName: 'الإمام الشاطبي',
    deathYear: 'ت 790هـ',
    specialties: ['السنة والاعتقاد', 'أصول الفقه'],
    bio: 'إمام المقاصد وصاحب الاعتصام والموافقات.',
    color: '#1E3A5F',
    books: [
      { title: 'كتاب الاعتصام', cat: 'sunnah-itiqad', sec: ['fiqh-comparative-usul'], altTitles: ['الاعتصام'] }
    ]
  },
  // 77 (merges 142)
  {
    id: 'al-izz-ibn-abd-al-salam',
    name: 'الإمام سلطان العلماء عز الدين عبد العزيز بن عبد السلام السلمي',
    shortName: 'العز بن عبد السلام',
    deathYear: 'ت 660هـ',
    specialties: ['الفتاوى والمسائل', 'أصول الفقه', 'الفقه الشافعي'],
    bio: 'سلطان العلماء صاحب قواعد الأحكام ومقاصد الشريعة وكتاب الفتاوى.',
    color: '#4C1D95',
    books: [
      { title: 'كتاب الفتاوى', cat: 'fatawa-masail' },
      { title: 'مقاصد الشريعة', cat: 'fiqh-comparative-usul' }
    ]
  },
  // 78 (merges 123)
  {
    id: 'al-shirazi',
    name: 'الإمام أبو إسحاق إبراهيم بن علي الشيرازي الشافعي',
    shortName: 'الإمام الشيرازي',
    deathYear: 'ت 476هـ',
    specialties: ['الفقه الشافعي'],
    bio: 'شيخ الشافعية ببغداد وصاحب المهذب والتنبيه.',
    color: '#733B87',
    books: [
      {
        title: 'المهذب في فقه الإمام الشافعي',
        cat: 'fiqh-shafii',
        volumesCount: 2,
        volumesLabel: 'متعدد الأجزاء (أول ملف عبارة عن جزئين)',
        bundledNote: 'أول ملف عبارة عن جزئين حسب القائمة الأصلية.',
        volumes: [
          { number: '1-2', title: 'الملف الأول (الجزء الأول والثاني معاً)' }
        ]
      }
    ]
  },
  // 79 (merges 171)
  {
    id: 'al-khatib-al-shirbini',
    name: 'الإمام شمس الدين محمد بن أحمد الخطيب الشربيني الشافعي',
    shortName: 'الخطيب الشربيني',
    deathYear: 'ت 977هـ',
    specialties: ['الفقه الشافعي'],
    bio: 'الفقيه الشافعي المحقق صاحب مغني المحتاج والإقناع.',
    color: '#733B87',
    books: [
      { title: 'الإقناع في حل ألفاظ أبي شجاع', cat: 'fiqh-shafii' }
    ]
  },
  // 80 (merges 122)
  {
    id: 'abu-shuja',
    name: 'القاضي أبو شجاع أحمد بن الحسين الأصفهاني الشافعي',
    shortName: 'القاضي أبو شجاع',
    deathYear: 'ت 593هـ',
    specialties: ['الفقه الشافعي'],
    bio: 'صاحب متن غاية الاختصار أشهر متون الفقه الشافعي.',
    color: '#733B87',
    books: [
      { title: 'متن أبي شجاع في الفقه الشافعي', cat: 'fiqh-shafii' }
    ]
  },
  // 81 (merges 174)
  {
    id: 'taqi-al-din-al-hisni',
    name: 'الإمام تقي الدين أبو بكر بن محمد الحصني الدمشقي الشافعي',
    shortName: 'تقي الدين الدمشقي',
    deathYear: 'ت 829هـ',
    specialties: ['الفقه الشافعي'],
    bio: 'الفقيه الشافعي صاحب كفاية الأخيار في حل غاية الاختصار.',
    color: '#733B87',
    books: [
      { title: 'كفاية الأخيار في حل غاية الاختصار', cat: 'fiqh-shafii', altTitles: ['كفاية الأخيار'] }
    ]
  },
  // 83
  {
    id: 'majd-al-din-ibn-taymiyyah',
    name: 'الإمام مجد الدين أبو البركات عبد السلام بن عبد الله بن تيمية',
    shortName: 'مجد الدين ابن تيمية',
    deathYear: 'ت 652هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'الفقه الحنبلي'],
    bio: 'جد شيخ الإسلام ابن تيمية وصاحب المنتقى من أخبار المصطفى ﷺ.',
    color: '#1E4D3A',
    books: [
      { title: 'المنتقى', cat: 'hadith-sciences', sec: ['fiqh-hanbali'] }
    ]
  },
  // 84 (merges 133)
  {
    id: 'al-sanani',
    name: 'الإمام محمد بن إسماعيل الأمير الصنعاني',
    shortName: 'الإمام الصنعاني',
    deathYear: 'ت 1182هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'الفقه المقارن'],
    bio: 'العلامة المجتهد صاحب سبل السلام شرح بلوغ المرام.',
    color: '#1C3D7A',
    books: [
      { title: 'سبل السلام الموصلة إلى بلوغ المرام', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'], altTitles: ['سبل السلام'] }
    ]
  }
];
