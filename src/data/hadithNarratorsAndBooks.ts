import type { HadithBookRecord, NarratorRecord } from './hadithEncyclopediaTypes.ts';
import { FEMALE_AND_EXTENDED_NARRATORS } from './hadithFemaleNarrators.ts';
import { SUPPLEMENT_NARRATORS } from './hadithSupplementNarrators.ts';

/**
 * Canonical Hadith Collectors & Classical Collections (20 major works: الكتب التسعة + 11 مصادر إضافية).
 * Strictly documented historical data from classical Tarajim & Manahij al-Muhaddithin,
 * with explicit open-license provenance and academic edition documentation.
 */
export const INITIAL_HADITH_BOOKS: Record<string, HadithBookRecord> = {
  bukhari: {
    id: 'bukhari',
    collectorName: 'الإمام أبو عبد الله محمد بن إسماعيل البخاري',
    shortCollectorName: 'الإمام البخاري',
    bookTitle: 'صحيح البخاري (الجامع المسند الصحيح المختصر)',
    deathYear: '256 هـ',
    biography:
      'إمام المحدثين وأمير المؤمنين في الحديث، وُلد ببخارى سنة 194 هـ، رحل في طلب الحديث إلى مكة والمدينة والشام ومصر والعراق وخراسان، وصنّف أصح كتاب بعد كتاب الله تعالى.',
    famousTeachers: [
      'عبد الله بن الزبير الحميدي',
      'علي بن عبد الله المديني',
      'أحمد بن حنبل',
      'يحيى بن معين',
      'إسحاق بن راهويه',
      'عبد الله بن مسلمة القعنبي',
      'آدم بن أبي إياس'
    ],
    famousStudents: [
      'مسلم بن الحجاج النيسابوري',
      'أبو عيسى الترمذي',
      'محمد بن يوسف الفربري',
      'إبراهيم بن معقل النسفي',
      'أبو زرعة الرازي'
    ],
    majorWorks: [
      'الجامع الصحيح (صحيح البخاري)',
      'الأدب المفرد',
      'التاريخ الكبير',
      'التاريخ الأوسط',
      'خلق أفعال العباد'
    ],
    methodology:
      'اشترط أعلى درجات الاتصال وثبوت اللقي بين الراوي وشيخه مع العدالة والضبط التام، وبوّب كتابه على أبواب الفقه والعقيدة والسير والتفسير، واستنبط الفقه في تراجم أبوابه.',
    accentHex: '#00B8B0',
    category: 'nine-books',
    estimatedHadithCount: 7563,
    standardEdition: 'الطبعة السلطانية بترقيم محمد فؤاد عبد الباقي',
    openApiSlug: 'bukhari',
    approxSizeMb: 2.6,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مراجعة وتوثيق مفتوح المصدر)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  muslim: {
    id: 'muslim',
    collectorName: 'الإمام أبو الحسين مسلم بن الحجاج القشيري النيسابوري',
    shortCollectorName: 'الإمام مسلم',
    bookTitle: 'صحيح مسلم (المسند الصحيح المختصر)',
    deathYear: '261 هـ',
    biography:
      'أحد أئمة الحفاظ، وُلد بنيسابور سنة 204 هـ (وقيل 206 هـ)، تتلمذ على الإمام البخاري وأحمد بن حنبل وإسحاق بن راهويه، وألّف صحيحه في خمس عشرة سنة فجمع فيه طرق الحديث في موضع واحد.',
    famousTeachers: [
      'يحيى بن يحيى التميمي',
      'قتيبة بن سعيد',
      'إسحاق بن راهويه',
      'أحمد بن حنبل',
      'أبو بكر بن أبي شيبة',
      'محمد بن المثنى'
    ],
    famousStudents: [
      'أبو عيسى الترمذي',
      'ابن خزيمة',
      'أبو عوانة الإسفراييني',
      'إبراهيم بن محمد بن سفيان',
      'أبو حاتم الرازي'
    ],
    majorWorks: [
      'المسند الصحيح (صحيح مسلم)',
      'التمييز',
      'الكنى والأسماء',
      'المنفردات والوحدان',
      'الطبقات'
    ],
    methodology:
      'يجمع طرق الحديث وألفاظه المتعددة في موضع واحد مرتبةً من الأعلى إسناداً إلى المتابعات، ويميّز بدقة بين صيغ الأداء «حدثنا» و«أخبرنا»، ويكتفي بالمعاصرة مع إمكان اللقي في غير المدلس.',
    accentHex: '#E02E7B',
    category: 'nine-books',
    estimatedHadithCount: 7453,
    standardEdition: 'طبعة محمد فؤاد عبد الباقي (المسلسلة والمصنفة على الكتب)',
    openApiSlug: 'muslim',
    approxSizeMb: 2.1,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  'abu-dawud': {
    id: 'abu-dawud',
    collectorName: 'الإمام أبو داود سليمان بن الأشعث السجستاني',
    shortCollectorName: 'الإمام أبو داود',
    bookTitle: 'سنن أبي داود',
    deathYear: '275 هـ',
    biography:
      'إمام أهل الحديث في زمانه وصاحب السنن المشهورة، وُلد بسجستان سنة 202 هـ، لزم الإمام أحمد بن حنبل وعرض عليه كتابه فاستحسنه.',
    famousTeachers: [
      'أحمد بن حنبل',
      'سليمان بن حرب',
      'عبد الله بن مسلمة القعنبي',
      'مسدد بن مسرهد',
      'قتيبة بن سعيد'
    ],
    famousStudents: [
      'أبو عيسى الترمذي',
      'أبو عبد الرحمن النسائي',
      'أبو بكر بن أبي داود',
      'أبو علي اللؤلؤي',
      'أبو عوانة'
    ],
    majorWorks: ['السنن', 'المراسيل', 'مسائل الإمام أحمد', 'القدر', 'الناسخ والمنسوخ'],
    methodology:
      'خصص كتابه لأحاديث الأحكام الفقهية، وجمع فيه الصحيح وما يشبهه ويقاربه، وبين في رسالته لأهل مكة أنه ينبّه على ما فيه وهن شديد وما سكت عنه فهو صالح.',
    accentHex: '#0B74F5',
    category: 'nine-books',
    estimatedHadithCount: 5274,
    standardEdition: 'ترقيم محمد محيي الدين عبد الحميد / العالمية',
    openApiSlug: 'abu-dawud',
    approxSizeMb: 1.6,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  tirmidhi: {
    id: 'tirmidhi',
    collectorName: 'الإمام أبو عيسى محمد بن عيسى الترمذي',
    shortCollectorName: 'الإمام الترمذي',
    bookTitle: 'جامع الترمذي (سنن الترمذي)',
    deathYear: '279 هـ',
    biography:
      'حافظ إمام، وُلد بترمذ سنة 209 هـ، أخذ علم الحديث والعلل عن الإمام البخاري وناظره، وتميّز كتابه ببيان درجات الأحاديث وذكر مذاهب الفقهاء في الأبواب.',
    famousTeachers: [
      'محمد بن إسماعيل البخاري',
      'قتيبة بن سعيد',
      'إسحاق بن راهويه',
      'محمود بن غيلان',
      'هناد بن السري'
    ],
    famousStudents: [
      'أبو العباس المحبوبي',
      'الهيثم بن كليب الشاشي',
      'مكحول بن الفضل النسفي',
      'أبو بكر أحمد بن إسماعيل السمرقندي'
    ],
    majorWorks: ['الجامع الكبير (سنن الترمذي)', 'الشمائل المحمدية', 'العلل الكبير', 'العلل الصغير'],
    methodology:
      'يذكر عقب كل حديث حكمه عليه (صحيح، حسن صحيح، حسن غريب، غريب) مع الإشارة إلى من روى في الباب من الصحابة، ومذاهب الفقهاء من الصحابة والتابعين والأئمة.',
    accentHex: '#0BA846',
    category: 'nine-books',
    estimatedHadithCount: 3956,
    standardEdition: 'تحقيق أحمد شاكر ومحمد فؤاد عبد الباقي',
    openApiSlug: 'tirmidhi',
    approxSizeMb: 1.4,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  nasai: {
    id: 'nasai',
    collectorName: 'الإمام أبو عبد الرحمن أحمد بن شعيب النسائي',
    shortCollectorName: 'الإمام النسائي',
    bookTitle: 'سنن النسائي (المجتبى)',
    deathYear: '303 هـ',
    biography:
      'الحافظ الناقد إمام الجرح والتعديل، وُلد بنسا سنة 215 هـ، سكن مصر ثم الشام، وتميّز بدقة شديدة في تتبع علل الأسانيد واختلاف الرواة.',
    famousTeachers: ['قتيبة بن سعيد', 'إسحاق بن راهويه', 'هشام بن عمار', 'أبو داود السجستاني'],
    famousStudents: ['أبو بكر بن السني', 'أبو القاسم الطبراني', 'أبو جعفر الطحاوي', 'أبو علي النيسابوري'],
    majorWorks: ['السنن الكبرى', 'المجتبى (السنن الصغرى)', 'عمل اليوم والليلة', 'الضعفاء والمتروكون'],
    methodology:
      'انتقى «المجتبى» من «السنن الكبرى» بانتقاء دقيق للرجال، ويعتني بإبراز اختلاف الطرق والعلل الخفية بين الرواة في الباب الواحد.',
    accentHex: '#1888A8',
    category: 'nine-books',
    estimatedHadithCount: 5758,
    standardEdition: 'تحقيق عبد الفتاح أبو غدة (ترقيم العالمية)',
    openApiSlug: 'nasai',
    approxSizeMb: 1.3,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  'ibn-majah': {
    id: 'ibn-majah',
    collectorName: 'الإمام أبو عبد الله محمد بن يزيد بن ماجه القزويني',
    shortCollectorName: 'الإمام ابن ماجه',
    bookTitle: 'سنن ابن ماجه',
    deathYear: '273 هـ',
    biography:
      'الحافظ المفسّر المؤرخ، وُلد بقزوين سنة 209 هـ، رحل إلى العراق ومصر والشام والحجاز، وألّف السنن التي عدّها كثير من المتأخرين سادس الكتب الستة لحسن ترتيبها وكثرة زوائدها.',
    famousTeachers: ['أبو بكر بن أبي شيبة', 'محمد بن عبد الله بن نمير', 'هشام بن عمار', 'علي بن محمد الطنافسي'],
    famousStudents: ['أبو الحسن القطان', 'سليمان بن يزيد القزويني', 'محمد بن عيسى الأبهري'],
    majorWorks: ['السنن', 'التفسير', 'التاريخ'],
    methodology:
      'حسن الترتيب والتبويب قليل التكرار، يجمع الصحيح والحسن وبعض الضعيف الذي يحتاج إلى دراسة إسناده والتمييز بين ما وافق فيه الخمسة وما انفرد به في الزوائد.',
    accentHex: '#8A56B8',
    category: 'nine-books',
    estimatedHadithCount: 4341,
    standardEdition: 'تحقيق محمد فؤاد عبد الباقي',
    openApiSlug: 'ibn-majah',
    approxSizeMb: 1.1,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  malik: {
    id: 'malik',
    collectorName: 'الإمام مالك بن أنس الأصبحي إمام دار الهجرة',
    shortCollectorName: 'الإمام مالك',
    bookTitle: 'موطأ الإمام مالك',
    deathYear: '179 هـ',
    biography:
      'إمام دار الهجرة وأحد الأئمة الأربعة، وُلد بالمدينة المنورة سنة 93 هـ، اشتهر بأصح الأسانيد (مالك عن نافع عن ابن عمر) وبانتقاء الرجال الثقات وتوقير حديث رسول الله ﷺ.',
    famousTeachers: ['نافع مولى ابن عمر', 'محمد بن مسلم الزهري', 'يحيى بن سعيد الأنصاري', 'عبد الله بن دينار', 'زيد بن أسلم'],
    famousStudents: ['عبد الله بن مسلمة القعنبي', 'يحيى بن يحيى الليثي', 'محمد بن إدريس الشافعي', 'عبد الرحمن بن مهدي', 'عبد الله بن وهب'],
    majorWorks: ['الموطأ', 'رسالة في القدر'],
    methodology:
      'يجمع الأحاديث المسندة المرفوعة، وبعض المراسيل والبلاغات، وآثار الصحابة والتابعين وعمل أهل المدينة، مرتبةً على أبواب الفقه.',
    accentHex: '#C2781A',
    category: 'nine-books',
    estimatedHadithCount: 1985,
    standardEdition: 'رواية يحيى بن يحيى الليثي (ترقيم محمد فؤاد عبد الباقي)',
    openApiSlug: 'malik',
    approxSizeMb: 0.7,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  ahmad: {
    id: 'ahmad',
    collectorName: 'الإمام أبو عبد الله أحمد بن محمد بن حنبل الشيباني',
    shortCollectorName: 'الإمام أحمد بن حنبل',
    bookTitle: 'مسند الإمام أحمد',
    deathYear: '241 هـ',
    biography:
      'إمام أهل السنة والجماعة، وُلد ببغداد سنة 164 هـ، حفظ ألف ألف حديث وجمع في المسند قرابة سبعة وعشرين ألف حديث مرتبة على مسانيد الصحابة.',
    famousTeachers: ['سفيان بن عيينة', 'يحيى بن سعيد القطان', 'عبد الرحمن بن مهدي', 'عبد الرزاق الصنعاني', 'وكيع بن الجراح', 'محمد بن إدريس الشافعي'],
    famousStudents: ['ابنه عبد الله بن أحمد', 'البخاري', 'مسلم', 'أبو داود', 'أبو زرعة الرازي'],
    majorWorks: ['المسند', 'العلل ومعرفة الرجال', 'الزهد', 'الأشربة', 'فضائل الصحابة'],
    methodology:
      'يرتّب الأحاديث بحسب الصحابي الراوي (مسند العشرة المبشرين، ثم المكثرين، ثم المكيين والمدنيين والكوفيين...)، ويشتمل على الصحيح والحسن والضعيف مما يُحتج به أو يُستشهد به.',
    accentHex: '#2E6F5E',
    category: 'nine-books',
    estimatedHadithCount: 27647,
    standardEdition: 'المسانيد المتاحة في الطبعة الرقمية مفتوحة الترخيص (مسند العشرة والمكثرين)',
    openApiSlug: 'ahmad',
    approxSizeMb: 0.5,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (الإصدار المتاح من المسند)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  darimi: {
    id: 'darimi',
    collectorName: 'الإمام أبو محمد عبد الله بن عبد الرحمن الدارمي السمرقندي',
    shortCollectorName: 'الإمام الدارمي',
    bookTitle: 'سنن الدارمي (مسند الدارمي)',
    deathYear: '255 هـ',
    biography:
      'الحافظ الإمام شيخ سمرقند، وُلد سنة 181 هـ، أثنى عليه الإمام أحمد وابن معين، وروى عنه مسلم وأبو داود والترمذي.',
    famousTeachers: ['يزيد بن هارون', 'جعفر بن عون', 'أبو عاصم النبيل', 'مروان بن محمد الطاطري'],
    famousStudents: ['الإمام مسلم', 'أبو داود', 'الترمذي', 'عبد بن حميد'],
    majorWorks: ['السنن (المسند)', 'التفسير', 'الجامع'],
    methodology:
      'سنن عالية الإسناد قليلة الضعفاء مقارنة بغيرها، تبتدئ بمقدمة نفيسة في السيرة وآداب العلم واتباع السنة ثم أبواب الفقه.',
    accentHex: '#4E7A66',
    category: 'nine-books',
    estimatedHadithCount: 3406,
    standardEdition: 'تحقيق حسين سليم أسد / طبعة دار المغني',
    openApiSlug: 'darimi',
    approxSizeMb: 0.5,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  'aladab-almufrad': {
    id: 'aladab-almufrad',
    collectorName: 'الإمام أبو عبد الله محمد بن إسماعيل البخاري',
    shortCollectorName: 'الإمام البخاري (الأدب المفرد)',
    bookTitle: 'الأدب المفرد',
    deathYear: '256 هـ',
    biography:
      'أحد أشهر مصنفات الإمام البخاري المفردة في الأخلاق والآداب الإسلامية وبر الوالدين وصلة الرحم وحسن الجوار، ويشتمل على المرفوع وآثار الصحابة والتابعين.',
    famousTeachers: ['أحمد بن حنبل', 'علي بن المديني', 'يحيى بن معين', 'عبد الله بن مسلمة القعنبي'],
    famousStudents: ['مسلم بن الحجاج', 'أبو عيسى الترمذي', 'أبو زرعة الرازي'],
    majorWorks: ['الأدب المفرد', 'الجامع الصحيح', 'التاريخ الكبير'],
    methodology:
      'أفرد الإمام البخاري فيه أحاديث الآداب والأخلاق بإسناده، وهو دون شرط الجامع الصحيح؛ إذ يشتمل على الصحيح والحسن وبعض الضعيف والآثار الموقوفة.',
    accentHex: '#0D9488',
    category: 'additional-sources',
    estimatedHadithCount: 1322,
    standardEdition: 'تحقيق محمد فؤاد عبد الباقي',
    openApiSlug: 'aladab-almufrad',
    approxSizeMb: 0.4,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  shamail: {
    id: 'shamail',
    collectorName: 'الإمام أبو عيسى محمد بن عيسى الترمذي',
    shortCollectorName: 'الإمام الترمذي (الشمائل)',
    bookTitle: 'الشمائل المحمدية',
    deathYear: '279 هـ',
    biography:
      'مصنّف فريد للإمام الترمذي في صفات النبي ﷺ الخَلقية والخُلقية وهديه ومعيشته وعبادته وأخلاقه، مسنداً بالروايات إلى الصحابة الكرام رضي الله عنهم.',
    famousTeachers: ['البخاري', 'قتيبة بن سعيد', 'إسحاق بن راهويه', 'محمود بن غيلان'],
    famousStudents: ['أبو العباس المحبوبي', 'الهيثم بن كليب الشاشي'],
    majorWorks: ['الشمائل المحمدية', 'الجامع الكبير (سنن الترمذي)', 'العلل'],
    methodology:
      'جمع فيه أصح وأشهر الروايات المسندة في شمائل النبي ﷺ في ستة وخمسين باباً، ويُراجَع فيه حكم كل إسناد بحسب تحقيقه العلمي.',
    accentHex: '#0F766E',
    category: 'additional-sources',
    estimatedHadithCount: 402,
    standardEdition: 'تحقيق عزت عبيد الدعاس / مراجعة الألباني (مختصر الشمائل)',
    openApiSlug: 'shamail',
    approxSizeMb: 0.2,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  bulugh: {
    id: 'bulugh',
    collectorName: 'الحافظ أبو الفضل أحمد بن علي بن حجر العسقلاني',
    shortCollectorName: 'الحافظ ابن حجر العسقلاني',
    bookTitle: 'بلوغ المرام من أدلة الأحكام',
    deathYear: '852 هـ',
    biography:
      'أمير المؤمنين في الحديث وخاتمة الحفاظ، جمع في «بلوغ المرام» أصول أحاديث الأحكام الفقهية مختصرةً محررةً مع بيان مخرج كل حديث ودرجته عند أئمة النقد.',
    famousTeachers: ['زين الدين العراقي', 'نور الدين الهيثمي', 'سراج الدين البلقيني'],
    famousStudents: ['شمس الدين السخاوي', 'زكريا الأنصاري', 'ابن قطلوبغا'],
    majorWorks: ['فتح الباري', 'بلوغ المرام', 'تقريب التهذيب', 'الإصابة في تمييز الصحابة', 'طبقات المدلسين'],
    methodology:
      'يذكر الصحابي راوي الحديث ولفظه المحرر ويعزوه بدقة إلى الصحيحين والسنن والمسانيد مع نصه على درجة الحديث صحةً وحسناً وضعفاً وعلّةً.',
    accentHex: '#1D4ED8',
    category: 'additional-sources',
    estimatedHadithCount: 1767,
    standardEdition: 'تحقيق سمير الزهيري / عبد الله البسام',
    openApiSlug: 'bulugh',
    approxSizeMb: 0.5,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  riyad: {
    id: 'riyad',
    collectorName: 'الإمام محيي الدين أبو زكريا يحيى بن شرف النووي',
    shortCollectorName: 'الإمام النووي',
    bookTitle: 'رياض الصالحين',
    deathYear: '676 هـ',
    biography:
      'الفقيه المحدث الزاهد شيخ الإسلام، جمع في «رياض الصالحين» منتقى الأحاديث الصحيحة والحسنة في الأخلاق والآداب والرقائق والعبادات، ملتزماً فيه النقل من الدواوين المعتمدة.',
    famousTeachers: ['كمال الدين إسحاق المغربي', 'أبو إبراهيم إسحاق بن أحمد', 'أبو الفرج عبد الرحمن بن قدامة'],
    famousStudents: ['علاء الدين ابن العطار', 'جمال الدين المزي', 'ابن أبي الفتح'],
    majorWorks: ['رياض الصالحين', 'الأربعون النووية', 'شرح صحيح مسلم', 'التقريب والتيسير', 'المجموع'],
    methodology:
      'التزم ألا يذكر فيه إلا حديثاً صحيحاً أو حسناً من الكتب المشهورة كالصحيحين والسنن الأربع، مع العزو الصريح لكل حديث وحكمه في ذيله.',
    accentHex: '#047857',
    category: 'additional-sources',
    estimatedHadithCount: 1896,
    standardEdition: 'تحقيق شعيب الأرنؤوط / ماهر الفحل',
    openApiSlug: 'riyad',
    approxSizeMb: 0.6,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  nawawi40: {
    id: 'nawawi40',
    collectorName: 'الإمام محيي الدين أبو زكريا يحيى بن شرف النووي',
    shortCollectorName: 'الإمام النووي',
    bookTitle: 'الأربعون النووية',
    deathYear: '676 هـ',
    biography:
      'متن حديثي جامع اشتمل على اثنين وأربعين حديثاً من جوامع كلم النبي ﷺ وقواعد الإسلام الكبرى، تلقّته الأمة بالقبول والحفظ والشرح.',
    famousTeachers: ['كمال الدين المغربي', 'أبو الفرج ابن قدامة'],
    famousStudents: ['علاء الدين ابن العطار', 'جمال الدين المزي'],
    majorWorks: ['الأربعون النووية', 'رياض الصالحين', 'شرح صحيح مسلم'],
    methodology:
      'انتقى فيه الإمام النووي الأحاديث الجامعة التي يدور عليها الدين مع التزام الصحيح والحسن وبيان مخرج كل حديث.',
    accentHex: '#065F46',
    category: 'additional-sources',
    estimatedHadithCount: 42,
    standardEdition: 'متن الأربعين النووية المحقق (42 حديثاً)',
    openApiSlug: 'nawawi40',
    approxSizeMb: 0.1,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  qudsi40: {
    id: 'qudsi40',
    collectorName: 'منتقى الأحاديث القدسية الصحيحة من الصحيحين والسنن',
    shortCollectorName: 'منتقى الأحاديث القدسية',
    bookTitle: 'الأربعون القدسية',
    deathYear: 'منتقى حديثي موثّق',
    biography:
      'مجموعة منتقاة من أربعين حديثاً قدسياً ثابتاً مروياً عن النبي ﷺ فيما يرويه عن ربه تبارك وتعالى من الصحيحين والسنن.',
    famousTeachers: ['مصادر الصحيحين والسنن الأربع'],
    famousStudents: ['طلاب العلم والباحثون'],
    majorWorks: ['الأربعون القدسية'],
    methodology:
      'تقتصر على الأحاديث القدسية المخرّجة في الصحيحين والسنن مع ذكر الصحابي الراوي والمصدر.',
    accentHex: '#6D28D9',
    category: 'additional-sources',
    estimatedHadithCount: 40,
    standardEdition: 'مجموعة الأربعين القدسية المحققة (40 حديثاً)',
    openApiSlug: 'qudsi40',
    approxSizeMb: 0.1,
    licenseInfo: 'رخصة مفتوحة MIT — مشروع AhmedBaset/hadith-json (مصدر مفتوح الترخيص)',
    dataSourceName: 'AhmedBaset / hadith-json (MIT)',
    availability: 'live-full-api'
  },
  'ibn-khuzaymah': {
    id: 'ibn-khuzaymah',
    collectorName: 'الإمام أبو بكر محمد بن إسحاق بن خزيمة النيسابوري',
    shortCollectorName: 'الإمام ابن خزيمة',
    bookTitle: 'صحيح ابن خزيمة (مختصر المختصر من المسند الصحيح)',
    deathYear: '311 هـ',
    biography:
      'إمام الأئمة وحافظ نيسابور، وُلد سنة 223 هـ، تتلمذ على البخاري ومسلم والمزني، واشتهر بتحريه الدقيق في شرط الصحة وتبويبه الفقهي المتقن.',
    famousTeachers: ['إسحاق بن راهويه', 'محمد بن إسماعيل البخاري', 'مسلم بن الحجاج', 'يونس بن عبد الأعلى'],
    famousStudents: ['أبو حاتم بن حبان', 'أبو علي النيسابوري', 'أبو بكر الإسماعيلي', 'حفيده أبو طاهر'],
    majorWorks: ['الصحيح (الموجود منه نحو ربع الكتاب)', 'كتاب التوحيد وإثبات صفات الرب'],
    methodology:
      'يشترط العدالة والضبط واتصال السند، ويتوقف أحياناً في بعض الأسانيد بقوله «إن صح الخبر»، وقد قدّمه السيوطي على صحيح ابن حبان لشدة تحريه.',
    accentHex: '#0284C7',
    category: 'additional-sources',
    estimatedHadithCount: 2851,
    standardEdition: 'تحقيق د. محمد مصطفى الأعظمي (المطبوع الموجود من الكتاب)',
    openApiSlug: 'ibn-khuzaymah',
    approxSizeMb: 7.8,
    licenseInfo: 'بيانات هذه الكتب من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  'ibn-hibban': {
    id: 'ibn-hibban',
    collectorName: 'الإمام أبو حاتم محمد بن حبان البستي التميمي',
    shortCollectorName: 'الإمام ابن حبان',
    bookTitle: 'صحيح ابن حبان (التقاسيم والأنواع — بترتيب ابن بلبان: الإحسان)',
    deathYear: '354 هـ',
    biography:
      'الحافظ العلامة الفقيه صاحب التصانيف الكثيرة في الحديث والرجال والعلل، وُلد ببست من سجستان، ورحل إلى العراق والشام ومصر والحجاز.',
    famousTeachers: ['أبو يعلى الموصلي', 'ابن خزيمة', 'أبو عبد الرحمن النسائي', 'الحسن بن سفيان'],
    famousStudents: ['الحاكم النيسابوري', 'ابن منده', 'أبو الحسن الدارقطني'],
    majorWorks: ['التقاسيم والأنواع (صحيح ابن حبان)', 'الثقات', 'المجروحين', 'مشاهير علماء الأمصار'],
    methodology:
      'ابتكر ترتيباً على خمسة أقسام (الأوامر والنواهي والإخبار والإباحات وأفعال النبي ﷺ)، ثم رتّبه الأمير علاء الدين بن بلبان على الأبواب الفقهية في «الإحسان». ويُعرف بتساهله النسبي في توثيق المجاهيل فيُراجع حكمه.',
    accentHex: '#0369A1',
    category: 'additional-sources',
    estimatedHadithCount: 7635,
    standardEdition: 'الإحسان في تقريب صحيح ابن حبان — تحقيق شعيب الأرنؤوط',
    openApiSlug: 'ibn-hibban',
    approxSizeMb: 21.3,
    licenseInfo: 'بيانات هذه الكتب من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  hakim: {
    id: 'hakim',
    collectorName: 'الإمام أبو عبد الله محمد بن عبد الله الحاكم النيسابوري',
    shortCollectorName: 'الإمام الحاكم',
    bookTitle: 'المستدرك على الصحيحين',
    deathYear: '405 هـ',
    biography:
      'الحافظ الكبير إمام أهل الحديث بخراسان (المعروف بابن البيّع)، وُلد سنة 321 هـ، صنّف في علوم الحديث والرجال والتاريخ، واستدرك على الصحيحين أحاديث رأى أنها على شرطهما أو شرط أحدهما.',
    famousTeachers: ['أبو علي النيسابوري', 'ابن حبان', 'الدارقطني', 'أبو العباس الأصم'],
    famousStudents: ['الإمام البيهقي', 'أبو ذر الهروي', 'أبو يعلى الخليلي'],
    majorWorks: ['المستدرك على الصحيحين', 'معرفة علوم الحديث', 'تاريخ نيسابور', 'المدخل إلى الإكليل'],
    methodology:
      'جمع فيه ما رآه صحيحاً على شرط البخاري ومسلم أو أحدهما أو صحيح الإسناد، غير أن النقاد نبّهوا إلى تساهله في التصحيح، لذا يُقرن غالباً بتعقيبات الحافظ الذهبي في «التلخيص».',
    accentHex: '#7C3AED',
    category: 'additional-sources',
    estimatedHadithCount: 8231,
    standardEdition: 'تحقيق مصطفى عبد القادر عطا (مع تلخيص الذهبي)',
    openApiSlug: 'hakim',
    approxSizeMb: 21.9,
    licenseInfo: 'بيانات هذه الكتب من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  daraqutni: {
    id: 'daraqutni',
    collectorName: 'الإمام أبو الحسن علي بن عمر الدارقطني البغدادي',
    shortCollectorName: 'الإمام الدارقطني',
    bookTitle: 'سنن الدارقطني',
    deathYear: '385 هـ',
    biography:
      'أمير المؤمنين في علل الحديث ورجاله في عصره، وُلد ببغداد سنة 306 هـ، يُرجع إليه في تتبع الأسانيد الخفية وبيان الوصل والإرسال والوقف والرفع.',
    famousTeachers: ['أبو القاسم البغوي', 'ابن أبي داود', 'أبو بكر النيسابوري', 'القاضي المحاملي'],
    famousStudents: ['الحاكم النيسابوري', 'أبو نعيم الأصبهاني', 'أبو الطيب الطبري', 'البرقاني'],
    majorWorks: ['السنن', 'العلل الواردة في الأحاديث النبوية', 'الإلزامات والتتبع', 'الضعفاء والمتروكون'],
    methodology:
      'يهتم بأحاديث الأحكام المختلف في أسانيدها وعللها، ويورد الطرق المتعارضة ثم يرجّح الصواب منها بنقد حديثي دقيق.',
    accentHex: '#B84A5E',
    category: 'additional-sources',
    estimatedHadithCount: 4229,
    standardEdition: 'سنن الدارقطني — تحقيق شعيب الأرنؤوط وآخرين (Sanadset 650K)',
    openApiSlug: 'daraqutni',
    approxSizeMb: 0.9,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  bayhaqi: {
    id: 'bayhaqi',
    collectorName: 'الإمام أبو بكر أحمد بن الحسين البيهقي',
    shortCollectorName: 'الإمام البيهقي',
    bookTitle: 'السنن الكبرى للبيهقي',
    deathYear: '458 هـ',
    biography:
      'الحافظ الفقيه المحدّث، وُلد بخسروجرد من نواحي بيهق سنة 384 هـ، صنّف دواوين الإسلام الجامعة للأحاديث والآثار المخرّجة بالأسانيد مع بيان عللها ودرجاتها.',
    famousTeachers: ['أبو عبد الله الحاكم النيسابوري', 'أبو طاهر الزيادي', 'أبو عبد الرحمن السلمي'],
    famousStudents: ['أبو عبد الله الفراوي', 'زاهر الشحامي', 'إسماعيل بن أحمد البيهقي'],
    majorWorks: ['السنن الكبرى', 'شعب الإيمان', 'دلائل النبوة', 'معرفة السنن والآثار', 'الأسماء والصفات'],
    methodology:
      'يجمع أدلة الأبواب من السنة وآثار الصحابة بأسانيده، ويكثر من بيان حال الرواة وضعف الأسانيد والمتابعات والشواهد في تعقيباته.',
    accentHex: '#35698B',
    category: 'additional-sources',
    estimatedHadithCount: 19916,
    standardEdition: 'السنن الكبرى للبيهقي فقط (Sanadset 650K)',
    openApiSlug: 'bayhaqi',
    approxSizeMb: 5.1,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  'abd-al-razzaq': {
    id: 'abd-al-razzaq',
    collectorName: 'الحافظ أبو بكر عبد الرزاق بن همام الصنعاني',
    shortCollectorName: 'عبد الرزاق الصنعاني',
    bookTitle: 'مصنف عبد الرزاق',
    deathYear: '211 هـ',
    biography:
      'محدّث اليمن الشهير، وُلد بصنعاء سنة 126 هـ، رحل إليه أئمة الدنيا كأحمد بن حنبل ويحيى بن معين وإسحاق بن راهويه للأخذ عنه وعن كتبه.',
    famousTeachers: ['معمر بن راشد', 'ابن جريج', 'سفيان الثوري', 'مالك بن أنس'],
    famousStudents: ['أحمد بن حنبل', 'إسحاق بن راهويه', 'يحيى بن معين', 'علي بن المديني'],
    majorWorks: ['المصنف في الحديث والآثار', 'تفسير القرآن', 'الأمالي'],
    methodology:
      'مصنّف مبكّر مرتّب على الأبواب الفقهية يجمع المرفوع والموقوف والمقطوع، وتُعد روايته من كتبه القديمة قبل تغيّره بأخرةٍ هي المعتمد.',
    accentHex: '#6E7A3B',
    category: 'additional-sources',
    estimatedHadithCount: 18733,
    standardEdition: 'تحقيق حبيب الرحمن الأعظمي (Sanadset 650K)',
    openApiSlug: 'abd-al-razzaq',
    approxSizeMb: 2.1,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  'ibn-abi-shaybah': {
    id: 'ibn-abi-shaybah',
    collectorName: 'الحافظ أبو بكر عبد الله بن محمد بن أبي شيبة العبسي',
    shortCollectorName: 'ابن أبي شيبة',
    bookTitle: 'مصنف ابن أبي شيبة',
    deathYear: '235 هـ',
    biography:
      'الحافظ الكبير صاحب المصنف والمسند، وُلد سنة 159 هـ بالكوفة، وهو من كبار شيوخ مسلم وأبي داود وابن ماجه.',
    famousTeachers: ['سفيان بن عيينة', 'وكيع بن الجراح', 'عبد الله بن المبارك', 'شريك بن عبد الله', 'جرير بن عبد الحميد'],
    famousStudents: ['الإمام مسلم', 'أبو داود', 'ابن ماجه', 'بقي بن مخلد', 'أبو زرعة الرازي'],
    majorWorks: ['المصنف في الأحاديث والآثار', 'المسند', 'الأدب', 'الإيمان'],
    methodology:
      'موسوعة ضخمة للأحاديث المرفوعة وآثار الصحابة والتابعين مبوّبة على الفقه والفضائل والفتن والأدب بإسناده المتصل.',
    accentHex: '#8C6239',
    category: 'additional-sources',
    estimatedHadithCount: 37224,
    standardEdition: 'تحقيق محمد عوامة / كمال الحوت (Sanadset 650K)',
    openApiSlug: 'ibn-abi-shaybah',
    approxSizeMb: 4.1,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  'abu-yala': {
    id: 'abu-yala',
    collectorName: 'الحافظ أبو يعلى أحمد بن علي بن المثنى التميمي الموصلي',
    shortCollectorName: 'أبو يعلى الموصلي',
    bookTitle: 'مسند أبي يعلى الموصلي',
    deathYear: '307 هـ',
    biography:
      'محدّث الموصل ومسندها، وُلد سنة 210 هـ، عُرف بعلو إسناده وصدقه وإتقانه، وأكثر ابن حبان والضياء المقدسي من الرواية عنه.',
    famousTeachers: ['أبو بكر بن أبي شيبة', 'يحيى بن معين', 'علي بن الجعد', 'أبو خيثمة زهير بن حرب'],
    famousStudents: ['ابن حبان', 'أبو بكر الإسماعيلي', 'الطبراني', 'ابن عدي'],
    majorWorks: ['المسند الكبير', 'المسند الصغير', 'معجم الشيوخ', 'المفاريد'],
    methodology:
      'مسند مرتّب على أسماء الصحابة، يتميز بعلو الأسانيد وبأنه من المصادر الرئيسة لزوائد المسانيد على الكتب الستة.',
    accentHex: '#0F766E',
    category: 'additional-sources',
    estimatedHadithCount: 7493,
    standardEdition: 'تحقيق حسين سليم أسد (Sanadset 650K)',
    openApiSlug: 'abu-yala',
    approxSizeMb: 1.3,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  bazzar: {
    id: 'bazzar',
    collectorName: 'الحافظ أبو بكر أحمد بن عمرو بن عبد الخالق البزار البصري',
    shortCollectorName: 'الإمام البزار',
    bookTitle: 'مسند البزار (البحر الزخار)',
    deathYear: '292 هـ',
    biography:
      'الحافظ الناقد المعلّل، وُلد بالبصرة نحو سنة 210 هـ، رحل إلى العراق ومصر والشام، واشتهر مسنده «البحر الزخار» بالتعليل وبيان التفرد والانقطاع.',
    famousTeachers: ['محمد بن المثنى', 'بندار محمد بن بشار', 'عمرو بن علي الفلاس', 'يوسف بن موسى القطان'],
    famousStudents: ['الطبراني', 'أبو الشيخ الأصبهاني', 'عبد الله بن الحسن النحاس'],
    majorWorks: ['البحر الزخار (المسند المعلّل)'],
    methodology:
      'مسند معلّل فريد؛ لا يكتفي بسرد الأحاديث بل يعقّب عليها غالباً ببيان هل تفرد بها الراوي أم توبع، وما فيها من علة أو اختلاف، مع حفظه من حفظه أحياناً فينبّه المحققون على أوهامه اليسيرة.',
    accentHex: '#B45309',
    category: 'additional-sources',
    estimatedHadithCount: 3315,
    standardEdition: 'المتوفر جزئياً بالمصدر — 3,315 حديثاً (Sanadset 650K)',
    openApiSlug: 'bazzar',
    approxSizeMb: 0.6,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  },
  tabarani: {
    id: 'tabarani',
    collectorName: 'الحافظ أبو القاسم سليمان بن أحمد الطبراني',
    shortCollectorName: 'الإمام الطبراني',
    bookTitle: 'المعجم الكبير للطبراني',
    deathYear: '360 هـ',
    biography:
      'مسند الدنيا والحافظ المكثر، وُلد بعكا سنة 260 هـ وعُمّر مئة عام، رحل إلى الأمصار وجمع أوسع معاجم الحديث والطرق المفردة كجزء «طرق حديث من كذب عليّ متعمداً».',
    famousTeachers: ['أبو عبد الرحمن النسائي', 'أبو زرعة الدمشقي', 'بكر بن سهل الدمياطي', 'هاشم بن مرثد الطبراني'],
    famousStudents: ['أبو نعيم الأصبهاني', 'ابن منده', 'أبو الحسين بن فاذشاه'],
    majorWorks: ['المعجم الكبير', 'المعجم الأوسط', 'المعجم الصغير', 'طرق حديث من كذب عليّ متعمداً', 'الدعاء'],
    methodology:
      'يرتب المعاجم على أسماء الصحابة (في الكبير) أو شيوخه (في الأوسط والصغير)، ويجمع الطرق والمتابعات والغرائب مع التنبيه أحياناً على التفرد.',
    accentHex: '#F2820A',
    category: 'additional-sources',
    estimatedHadithCount: 21220,
    standardEdition: 'المعجم الكبير للطبراني فقط — تحقيق حمدي السلفي (Sanadset 650K)',
    openApiSlug: 'tabarani',
    approxSizeMb: 3.9,
    licenseInfo: 'بيانات من Sanadset 650K — Mendeley Data (CC BY 4.0)',
    dataSourceName: 'Sanadset 650K — Mendeley Data (CC BY 4.0)',
    availability: 'live-full-api'
  }
};

/**
 * Canonical Deduplicated Narrators (Ruwat) Database.
 * Every narrator appears ONCE here and is referenced by ID across all Hadiths & chains.
 * Where birth year is not established in classical Rijal books, we explicitly state: «لم تتوفر بيانات موثقة».
 */
export const INITIAL_NARRATORS: Record<string, NarratorRecord> = {
  'prophet-muhammad': {
    id: 'prophet-muhammad',
    fullName: 'رسول الله محمد بن عبد الله ﷺ',
    shortName: 'النبي ﷺ',
    kunyahAndLaqab: 'أبو القاسم، خاتم النبيين وسيد المرسلين ﷺ',
    nisbahAndCity: 'القرشي الهاشمي، مكة المكرمة ثم المدينة المنورة',
    birthYear: 'عام الفيل (نحو 53 ق.هـ)',
    deathYear: '11 هـ',
    tabaqah: 'prophet',
    tabaqahLabel: 'مصدر الوحي والتشريع ﷺ',
    teacherIds: [],
    documentedTeachers: ['الوحي الإلهي عن طريق جبريل عليه السلام'],
    studentIds: [
      'umar-ibn-alkhattab',
      'ali-ibn-abi-talib',
      'abu-hurairah',
      'ibn-umar',
      'anas-ibn-malik',
      'abu-malik-alashari',
      'tamim-aldari',
      'ibn-abbas',
      'ubadah-ibn-alsamit'
    ],
    documentedStudents: ['جميع الصحابة الكرام رضي الله عنهم'],
    jarhWaTadil: [
      {
        scholar: 'إجماع الأمة',
        statement: 'المعصوم ﷺ في التبليغ عن الله تعالى: ﴿وَمَا يَنطِقُ عَنِ الْهَوَىٰ ۝ إِنْ هُوَ إِلَّا وَحْيٌ يُوحَىٰ﴾.',
        source: 'القرآن الكريم (سورة النجم: 3-4)'
      }
    ],
    reliabilityGrade: 'رسول الله المعصوم ﷺ',
    biographySources: ['السيرة النبوية لابن هشام', 'الشمائل المحمدية للترمذي', 'زاد المعاد لابن القيم']
  },

  // ============================= SAHABAH (الصحابة) =============================
  'umar-ibn-alkhattab': {
    id: 'umar-ibn-alkhattab',
    fullName: 'عمر بن الخطاب بن نفيل القرشي العدوي رضي الله عنه',
    shortName: 'عمر بن الخطاب',
    kunyahAndLaqab: 'أبو حفص، الفاروق، أمير المؤمنين',
    nisbahAndCity: 'القرشي العدوي، المكي ثم المدني',
    birthYear: 'نحو 40 ق.هـ',
    deathYear: '23 هـ (شهيداً بالمدينة)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — كبار الصحابة',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ', 'أبو بكر الصديق'],
    studentIds: ['alqamah-ibn-waqqas'],
    documentedStudents: ['عبد الله بن عمر', 'عثمان بن عفان', 'علي بن أبي طالب', 'علقمة بن وقاص الليثي', 'سعيد بن المسيب'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'أمير المؤمنين، ثاني الخلفاء الراشدين، شهير الفضائل والمناقب.',
        source: 'تقريب التهذيب (رقم 4913)'
      }
    ],
    reliabilityGrade: 'صحابي جليل (الصحابة كلهم عدول)',
    biographySources: ['الإصابة في تمييز الصحابة لابن حجر', 'سير أعلام النبلاء للذهبي', 'تهذيب الكمال للمزي']
  },

  'ali-ibn-abi-talib': {
    id: 'ali-ibn-abi-talib',
    fullName: 'علي بن أبي طالب بن عبد المطلب القرشي الهاشمي رضي الله عنه',
    shortName: 'علي بن أبي طالب',
    kunyahAndLaqab: 'أبو الحسن، أبو تراب، أمير المؤمنين',
    nisbahAndCity: 'القرشي الهاشمي، المكي ثم المدني ثم الكوفي',
    birthYear: 'نحو 23 ق.هـ',
    deathYear: '40 هـ (شهيداً بالكوفة)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — كبار الصحابة',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ'],
    studentIds: ['ribi-ibn-hirash', 'thalabah-ibn-yazid', 'abu-abd-alrahman-alsulami'],
    documentedStudents: ['الحسن والحسين', 'محمد بن الحنفية', 'ربعي بن حراش', 'ثعلبة بن يزيد', 'أبو عبد الرحمن السلمي', 'عبد الله بن عباس'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'أحد العشرة المشهود لهم بالجنة، رابع الخلفاء الراشدين، وأعلم الصحابة بالقضاء.',
        source: 'تقريب التهذيب (رقم 4739)'
      }
    ],
    reliabilityGrade: 'صحابي جليل (الصحابة كلهم عدول)',
    biographySources: ['الإصابة لابن حجر', 'أسد الغابة لابن الأثير', 'سير أعلام النبلاء للذهبي']
  },

  'abu-hurairah': {
    id: 'abu-hurairah',
    fullName: 'عبد الرحمن بن صخر الدوسي رضي الله عنه',
    shortName: 'أبو هريرة',
    kunyahAndLaqab: 'أبو هريرة، حافظ الأمة',
    nisbahAndCity: 'الدوسي اليماني ثم المدني',
    birthYear: 'نحو 21 ق.هـ',
    deathYear: '57 هـ (وقيل 58 أو 59 هـ)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — الصحابة المكثرون',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ', 'أبو بكر', 'عمر', 'أبي بن كعب'],
    studentIds: ['abu-salih-alsamman', 'abu-salamah-ibn-abd-alrahman'],
    documentedStudents: ['أبو صالح السمان', 'أبو سلمة بن عبد الرحمن', 'سعيد بن المسيب', 'الأعرج', 'همام بن منبه'],
    jarhWaTadil: [
      {
        scholar: 'الإمام البخاري',
        statement: 'روى عنه نحو ثمانمائة رجل أو أكثر من أهل العلم، وكان أحفظ من روى الحديث في عصره.',
        source: 'تهذيب التهذيب لابن حجر (12/265)'
      }
    ],
    reliabilityGrade: 'صحابي جليل (أكثر الصحابة رواية)',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (2/578)', 'تقريب التهذيب']
  },

  'ibn-umar': {
    id: 'ibn-umar',
    fullName: 'عبد الله بن عمر بن الخطاب القرشي العدوي رضي الله عنهما',
    shortName: 'عبد الله بن عمر',
    kunyahAndLaqab: 'أبو عبد الرحمن',
    nisbahAndCity: 'القرشي العدوي، المكي ثم المدني',
    birthYear: 'نحو 10 ق.هـ',
    deathYear: '73 هـ (بمكة)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — صغار الصحابة المكثرين',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ', 'أبوه عمر بن الخطاب', 'أبو بكر الصديق', 'عائشة'],
    studentIds: ['salim-ibn-abdullah', 'mujahid-ibn-jabr', 'ikrimah-ibn-khalid', 'waqid-ibn-muhammad'],
    documentedStudents: ['سالم بن عبد الله', 'نافع مولاه', 'مجاهد بن جبر', 'عكرمة بن خالد', 'واقد بن محمد'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'أحد المكثرين من الصحابة، ومن أشدهم تحرياً واتباعاً للسنة.',
        source: 'تقريب التهذيب (رقم 3488)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (3/203)', 'تهذيب الكمال']
  },

  'anas-ibn-malik': {
    id: 'anas-ibn-malik',
    fullName: 'أنس بن مالك بن النضر الأنصاري الخزرجي رضي الله عنه',
    shortName: 'أنس بن مالك',
    kunyahAndLaqab: 'أبو حمزة، خادم رسول الله ﷺ',
    nisbahAndCity: 'الأنصاري المدني ثم البصري',
    birthYear: '10 ق.هـ',
    deathYear: '93 هـ (بالبصرة)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — الصحابة المكثرون',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ (خدمه عشر سنين)', 'أبو بكر', 'عمر', 'أبي بن كعب'],
    studentIds: ['qatadah-ibn-diamah', 'abd-alaziz-ibn-suhayb', 'abu-atikah-tarif'],
    documentedStudents: ['قتادة بن دعامة', 'ثابت البناني', 'عبد العزيز بن صهيب', 'الزهري', 'حميد الطويل'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'خادم رسول الله ﷺ وأحد المكثرين من الصحابة، آخر من مات من الصحابة بالبصرة.',
        source: 'تقريب التهذيب (رقم 565)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (3/395)', 'تهذيب الكمال']
  },

  'abu-malik-alashari': {
    id: 'abu-malik-alashari',
    fullName: 'أبو مالك الأشعري رضي الله عنه (قيل اسمه الحارث بن الحارث أو كعب بن عاصم)',
    shortName: 'أبو مالك الأشعري',
    kunyahAndLaqab: 'أبو مالك',
    nisbahAndCity: 'الأشعري اليماني ثم الشامي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '18 هـ (في طاعون عمواس)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — الصحابة',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ'],
    studentIds: ['abu-sallam-alhabashi'],
    documentedStudents: ['أبو سلام الحبشي', 'عبد الرحمن بن غنم'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صحابي مشهور، نزل الشام ومات في طاعون عمواس.',
        source: 'تقريب التهذيب (رقم 8348)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'تهذيب الكمال للمزي', 'تقريب التهذيب']
  },

  'tamim-aldari': {
    id: 'tamim-aldari',
    fullName: 'تميم بن أوس بن خارجة الداري اللخمي رضي الله عنه',
    shortName: 'تميم الداري',
    kunyahAndLaqab: 'أبو رقية',
    nisbahAndCity: 'الداري الفلسطيني ثم المدني ثم الشامي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '40 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — الصحابة',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ'],
    studentIds: ['ata-ibn-yazid'],
    documentedStudents: ['عطاء بن يزيد الليثي', 'ابن عباس', 'أنس بن مالك', 'سليم بن عامر'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صحابي شهير، أسلم سنة تسع وكان عابداً تالياً للقرآن.',
        source: 'تقريب التهذيب (رقم 798)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (2/442)']
  },

  'ibn-abbas': {
    id: 'ibn-abbas',
    fullName: 'عبد الله بن عباس بن عبد المطلب القرشي الهاشمي رضي الله عنهما',
    shortName: 'عبد الله بن عباس',
    kunyahAndLaqab: 'أبو العباس، حبر الأمة وترجمان القرآن',
    nisbahAndCity: 'القرشي الهاشمي، المكي ثم الطائفي',
    birthYear: '3 ق.هـ',
    deathYear: '68 هـ (بالطائف)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — صغار الصحابة المكثرين',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ', 'عمر بن الخطاب', 'علي بن أبي طالب', 'زيد بن ثابت'],
    studentIds: ['ata-ibn-abi-rabah', 'ikrimah-mawla-ibn-abbas'],
    documentedStudents: ['عطاء بن أبي رباح', 'مجاهد بن جبر', 'سعيد بن جبير', 'عكرمة مولاه', 'طاووس'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ابن عم رسول الله ﷺ، البحر الحبر، دعا له النبي ﷺ بالفقه في الدين وتأويل القرآن.',
        source: 'تقريب التهذيب (رقم 3417)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (3/331)']
  },

  'ubadah-ibn-alsamit': {
    id: 'ubadah-ibn-alsamit',
    fullName: 'عبادة بن الصامت بن قيس الأنصاري الخزرجي رضي الله عنه',
    shortName: 'عبادة بن الصامت',
    kunyahAndLaqab: 'أبو الوليد',
    nisbahAndCity: 'الأنصاري المدني ثم الشامي (فلسطين)',
    birthYear: 'نحو 38 ق.هـ',
    deathYear: '34 هـ (بالرملة أو بيت المقدس)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'الطبقة الأولى — كبار الصحابة البدريين',
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي ﷺ'],
    studentIds: ['ishaq-ibn-yahya'],
    documentedStudents: ['الوليد بن عبادة', 'أبو إدريس الخولاني', 'جنادة بن أبي أمية', 'محمود بن الربيع'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صحابي بدري عقبي نقيب، أحد الفقهاء القراء.',
        source: 'تقريب التهذيب (رقم 3133)'
      }
    ],
    reliabilityGrade: 'صحابي جليل',
    biographySources: ['الإصابة لابن حجر', 'سير أعلام النبلاء للذهبي (2/5)']
  },

  // ============================= TABI'IN (التابعون) =============================
  'alqamah-ibn-waqqas': {
    id: 'alqamah-ibn-waqqas',
    fullName: 'علقمة بن وقاص بن محصن الليثي العتواري',
    shortName: 'علقمة بن وقاص',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الليثي المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'توفي في خلافة عبد الملك بن مروان (نحو 80 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثانية — كبار التابعين',
    teacherIds: ['umar-ibn-alkhattab'],
    documentedTeachers: ['عمر بن الخطاب', 'عائشة أم المؤمنين', 'بلال بن الحارث المزني'],
    studentIds: ['muhammad-ibn-ibrahim-altaymi'],
    documentedStudents: ['محمد بن إبراهيم التيمي', 'الزهري', 'عمرو بن يحيى المازني', 'ابناه عمرو وعبد الله'],
    jarhWaTadil: [
      {
        scholar: 'العجلي وابن حجر',
        statement: 'مدني تابعي ثقة ثبت.',
        source: 'تقريب التهذيب (رقم 4684)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['تهذيب الكمال للمزي (20/308)', 'تقريب التهذيب لابن حجر']
  },

  'ribi-ibn-hirash': {
    id: 'ribi-ibn-hirash',
    fullName: 'ربعي بن حراش بن جحش العبسي الكوفي',
    shortName: 'ربعي بن حراش',
    kunyahAndLaqab: 'أبو مريم',
    nisbahAndCity: 'العبسي الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '101 هـ (وقيل 104 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثانية — كبار التابعين',
    teacherIds: ['ali-ibn-abi-talib'],
    documentedTeachers: ['علي بن أبي طالب', 'عمر بن الخطاب', 'حذيفة بن اليمان', 'أبو مسعود البدري'],
    studentIds: ['mansur-ibn-almutamir'],
    documentedStudents: ['منصور بن المعتمر', 'عبد الملك بن عمير', 'الحسن البصري', 'حصين بن عبد الرحمن'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل والعجلي',
        statement: 'ثقة عابد فاضل، قيل لم يكذب كذبة قط.',
        source: 'تهذيب التهذيب (3/236) وتقريب التهذيب (رقم 1909)'
      }
    ],
    reliabilityGrade: 'ثقة عابد مخضرم',
    biographySources: ['تهذيب الكمال (9/176)', 'سير أعلام النبلاء (4/359)', 'تقريب التهذيب']
  },

  'thalabah-ibn-yazid': {
    id: 'thalabah-ibn-yazid',
    fullName: 'ثعلبة بن يزيد الحماني الكوفي',
    shortName: 'ثعلبة بن يزيد',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الحماني الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — الوسطى من التابعين',
    teacherIds: ['ali-ibn-abi-talib'],
    documentedTeachers: ['علي بن أبي طالب'],
    studentIds: ['salamah-ibn-kuhayl'],
    documentedStudents: ['سلمة بن كهيل', 'حبيب بن أبي ثابت'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي',
        statement: 'وثّقه ابن معين والنسائي؛ وتكلّم فيه البخاري فقال: فيه نظر، وقال ابن حجر: صدوق له أوهام.',
        source: 'تقريب التهذيب (رقم 847) وميزان الاعتدال للذهبي'
      }
    ],
    reliabilityGrade: 'صدوق مختلف فيه (وثّقه ابن معين والنسائي)',
    biographySources: ['تهذيب الكمال (4/404)', 'تقريب التهذيب لابن حجر']
  },

  'abu-abd-alrahman-alsulami': {
    id: 'abu-abd-alrahman-alsulami',
    fullName: 'عبد الله بن حبيب بن ربيعة السلمي الكوفي المقرئ',
    shortName: 'أبو عبد الرحمن السلمي',
    kunyahAndLaqab: 'أبو عبد الرحمن، مقرئ الكوفة',
    nisbahAndCity: 'السلمي الكوفي',
    birthYear: 'وُلد في حياة النبي ﷺ',
    deathYear: '74 هـ (وقيل 73 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثانية — كبار التابعين',
    teacherIds: ['ali-ibn-abi-talib'],
    documentedTeachers: ['علي بن أبي طالب', 'عثمان بن عفان', 'عبد الله بن مسعود', 'زيد بن ثابت'],
    studentIds: ['alqamah-ibn-marthad'],
    documentedStudents: ['عاصم بن أبي النجود', 'علقمة بن مرثد', 'إبراهيم النخعي', 'سعد بن عبيدة'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة ثبت، أقرأ الناس القرآن بالكوفة أربعين سنة.',
        source: 'تقريب التهذيب (رقم 3282)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت مقرئ',
    biographySources: ['سير أعلام النبلاء (4/267)', 'تهذيب الكمال', 'تقريب التهذيب']
  },

  'abu-salih-alsamman': {
    id: 'abu-salih-alsamman',
    fullName: 'ذكوان السمان الزيات المدني',
    shortName: 'أبو صالح السمان',
    kunyahAndLaqab: 'أبو صالح السمان',
    nisbahAndCity: 'المدني مولى جويرية الغطفانية',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '101 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — الوسطى من التابعين',
    teacherIds: ['abu-hurairah'],
    documentedTeachers: ['أبو هريرة', 'أبو سعيد الخدري', 'عائشة', 'ابن عباس'],
    studentIds: ['abdullah-ibn-dinar', 'suhayl-ibn-abi-salih'],
    documentedStudents: ['الأعمش', 'سهيل بن أبي صالح (ابنه)', 'عبد الله بن دينار', 'الزهري'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل وابن حجر',
        statement: 'ثقة ثبت، قال أحمد: ثقة ثقة، من أوثق الناس في أبي هريرة.',
        source: 'تهذيب التهذيب (3/219) وتقريب التهذيب (رقم 1842)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['تهذيب الكمال (8/513)', 'سير أعلام النبلاء (5/36)', 'تقريب التهذيب']
  },

  'abu-salamah-ibn-abd-alrahman': {
    id: 'abu-salamah-ibn-abd-alrahman',
    fullName: 'أبو سلمة بن عبد الرحمن بن عوف القرشي الزهري',
    shortName: 'أبو سلمة بن عبد الرحمن',
    kunyahAndLaqab: 'أبو سلمة',
    nisbahAndCity: 'القرشي الزهري المدني',
    birthYear: '22 هـ',
    deathYear: '94 هـ (وقيل 104 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — فقهاء التابعين بالمدينة',
    teacherIds: ['abu-hurairah'],
    documentedTeachers: ['أبو هريرة', 'عائشة', 'أنس بن مالك', 'ابن عمر'],
    studentIds: ['ibn-shihab-alzuhri'],
    documentedStudents: ['ابن شهاب الزهري', 'يحيى بن أبي كثير', 'سعد بن إبراهيم'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة مكثر فقيه، أحد أئمة التابعين بالمدينة.',
        source: 'تقريب التهذيب (رقم 8130)'
      }
    ],
    reliabilityGrade: 'ثقة مكثر',
    biographySources: ['سير أعلام النبلاء (4/287)', 'تهذيب الكمال (33/370)']
  },

  'salim-ibn-abdullah': {
    id: 'salim-ibn-abdullah',
    fullName: 'سالم بن عبد الله بن عمر بن الخطاب القرشي العدوي',
    shortName: 'سالم بن عبد الله',
    kunyahAndLaqab: 'أبو عمر أو أبو عبد الله',
    nisbahAndCity: 'القرشي العدوي المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '106 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — فقهاء المدينة السبعة',
    teacherIds: ['ibn-umar'],
    documentedTeachers: ['أبوه عبد الله بن عمر', 'أبو هريرة', 'عائشة', 'رافع بن خديج'],
    studentIds: ['ibn-shihab-alzuhri'],
    documentedStudents: ['ابن شهاب الزهري', 'نافع', 'عمرو بن دينار', 'موسى بن عقبة'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد وابن حجر',
        statement: 'أحد الفقهاء السبعة، ثبت عابد فاضل، أصح الناس حديثاً عن ابن عمر.',
        source: 'تقريب التهذيب (رقم 2177)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت فقيه',
    biographySources: ['سير أعلام النبلاء (4/457)', 'تهذيب الكمال (10/141)']
  },

  'mujahid-ibn-jabr': {
    id: 'mujahid-ibn-jabr',
    fullName: 'مجاهد بن جبر المكي المخزومي',
    shortName: 'مجاهد بن جبر',
    kunyahAndLaqab: 'أبو الحجاج، إمام التفسير',
    nisbahAndCity: 'المكي مولى بني مخزوم',
    birthYear: '21 هـ',
    deathYear: '104 هـ (وهو ساجد بمكة)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — الوسطى من التابعين',
    teacherIds: ['ibn-umar', 'ibn-abbas'],
    documentedTeachers: ['ابن عباس', 'ابن عمر', 'أبو هريرة', 'عائشة'],
    studentIds: ['alamash', 'layth-ibn-abi-sulaym'],
    documentedStudents: ['سليمان الأعمش', 'أيوب السختياني', 'ابن أبي نجيح', 'ليث بن أبي سليم'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة إمام في التفسير وفي العلم.',
        source: 'تقريب التهذيب (رقم 6489)'
      }
    ],
    reliabilityGrade: 'ثقة إمام',
    biographySources: ['سير أعلام النبلاء (4/449)', 'تهذيب الكمال (27/228)']
  },

  'ikrimah-ibn-khalid': {
    id: 'ikrimah-ibn-khalid',
    fullName: 'عكرمة بن خالد بن العاص بن هشام المخزومي',
    shortName: 'عكرمة بن خالد',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'القرشي المخزومي المكي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'نحو 115 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الرابعة — التابعون',
    teacherIds: ['ibn-umar'],
    documentedTeachers: ['عبد الله بن عمر', 'عبد الله بن عباس', 'أبو هريرة'],
    studentIds: ['hanzalah-ibn-abi-sufyan'],
    documentedStudents: ['حنظلة بن أبي سفيان', 'ابن جريج', 'أيوب السختياني', 'عمرو بن دينار'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 4674)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (20/258)', 'تقريب التهذيب']
  },

  'waqid-ibn-muhammad': {
    id: 'waqid-ibn-muhammad',
    fullName: 'واقد بن محمد بن زيد بن عبد الله بن عمر العدوي',
    shortName: 'واقد بن محمد',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'القرشي العدوي المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة السادسة (روى عن أبيه عن ابن عمر)',
    teacherIds: ['ibn-umar'],
    documentedTeachers: ['أبوه محمد بن زيد عن جده عبد الله بن عمر', 'سعيد بن مرجانة'],
    studentIds: ['shubah-ibn-alhajjaj'],
    documentedStudents: ['شعبة بن الحجاج', 'سفيان الثوري', 'حماد بن سلمة'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 7404)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (30/410)', 'تقريب التهذيب']
  },

  'qatadah-ibn-diamah': {
    id: 'qatadah-ibn-diamah',
    fullName: 'قتادة بن دعامة بن قتادة السدوسي البصري',
    shortName: 'قتادة بن دعامة',
    kunyahAndLaqab: 'أبو الخطاب، الحافظ',
    nisbahAndCity: 'السدوسي البصري',
    birthYear: '61 هـ',
    deathYear: '117 هـ (وقيل 118 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الرابعة — التابعون',
    teacherIds: ['anas-ibn-malik'],
    documentedTeachers: ['أنس بن مالك', 'سعيد بن المسيب', 'الحسن البصري', 'أبو العالية'],
    studentIds: ['shubah-ibn-alhajjaj', 'husayn-almualim'],
    documentedStudents: ['شعبة بن الحجاج', 'سعيد بن أبي عروبة', 'حسين المعلم', 'معمر بن راشد', 'همام بن يحيى'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة ثبت، قال أحمد: كان أحفظ أهل البصرة (ويُعتنى بتصريحه بالسماع لرميه بالتدليس).',
        source: 'تقريب التهذيب (رقم 5518)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت حافظ',
    biographySources: ['سير أعلام النبلاء (5/269)', 'تهذيب الكمال (23/498)']
  },

  'abd-alaziz-ibn-suhayb': {
    id: 'abd-alaziz-ibn-suhayb',
    fullName: 'عبد العزيز بن صهيب البناني البصري',
    shortName: 'عبد العزيز بن صهيب',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'البناني البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '130 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الخامسة — صغار التابعين',
    teacherIds: ['anas-ibn-malik'],
    documentedTeachers: ['أنس بن مالك', 'أبو نضرة العبدي'],
    studentIds: ['ismail-ibn-ulayyah'],
    documentedStudents: ['شعبة بن الحجاج', 'إسماعيل بن علية', 'عبد الوارث بن سعيد', 'حماد بن سلمة'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 4101)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (18/143)', 'تقريب التهذيب']
  },

  'abu-sallam-alhabashi': {
    id: 'abu-sallam-alhabashi',
    fullName: 'ممطور الأسود الحبشي الدمشقي',
    shortName: 'أبو سلام الحبشي',
    kunyahAndLaqab: 'أبو سلام الممطور',
    nisbahAndCity: 'الحبشي الشامي الدمشقي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'توفي في خلافة عمر بن عبد العزيز أو بعدها بقليل',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — الوسطى من التابعين',
    teacherIds: ['abu-malik-alashari'],
    documentedTeachers: ['أبو مالك الأشعري', 'ثوبان مولى رسول الله ﷺ', 'أبو أمامة الباهلي'],
    studentIds: ['zayd-ibn-sallam'],
    documentedStudents: ['حفيده زيد بن سلام', 'يحيى بن أبي كثير', 'مكحول الشامي'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والعجلي وابن حجر',
        statement: 'ثقة، وربما أرسل عن بعض الصحابة.',
        source: 'تقريب التهذيب (رقم 6882)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (28/457)', 'تقريب التهذيب']
  },

  'ata-ibn-yazid': {
    id: 'ata-ibn-yazid',
    fullName: 'عطاء بن يزيد الليثي الجندعي المدني ثم الشامي',
    shortName: 'عطاء بن يزيد الليثي',
    kunyahAndLaqab: 'أبو محمد',
    nisbahAndCity: 'الليثي المدني ثم الدمشقي',
    birthYear: '25 هـ',
    deathYear: '105 هـ (وقيل 107 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — التابعون',
    teacherIds: ['tamim-aldari'],
    documentedTeachers: ['تميم الداري', 'أبو أيوب الأنصاري', 'أبو هريرة', 'أبو سعيد الخدري'],
    studentIds: ['suhayl-ibn-abi-salih'],
    documentedStudents: ['سهيل بن أبي صالح', 'ابن شهاب الزهري', 'إسماعيل بن عبيد الله'],
    jarhWaTadil: [
      {
        scholar: 'أبو زرعة والنسائي وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 4602)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (20/119)', 'تقريب التهذيب']
  },

  'ali-ibn-alhusayn': {
    id: 'ali-ibn-alhusayn',
    fullName: 'علي بن الحسين بن علي بن أبي طالب الهاشمي',
    shortName: 'علي بن الحسين (زين العابدين)',
    kunyahAndLaqab: 'أبو الحسن، زين العابدين',
    nisbahAndCity: 'القرشي الهاشمي المدني',
    birthYear: '38 هـ',
    deathYear: '94 هـ (وقيل 93 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — أئمة التابعين',
    teacherIds: [],
    documentedTeachers: ['أبوه الحسين بن علي', 'ابن عباس', 'عائشة', 'أبو هريرة'],
    studentIds: ['ibn-shihab-alzuhri'],
    documentedStudents: ['ابنه محمد الباقر', 'ابن شهاب الزهري', 'أبو الزناد'],
    jarhWaTadil: [
      {
        scholar: 'ابن شهاب الزهري وابن حجر',
        statement: 'ثقة ثبت عابد فقيه فاضل مشهور، ما رأيت قرشياً أفضل منه.',
        source: 'تقريب التهذيب (رقم 4715)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت عابد إمام',
    biographySources: ['سير أعلام النبلاء (4/386)', 'تهذيب الكمال (20/382)']
  },

  'yahya-ibn-umarah': {
    id: 'yahya-ibn-umarah',
    fullName: 'يحيى بن عمارة بن أبي حسن المازني الأنصاري',
    shortName: 'يحيى بن عمارة المازني',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الأنصاري المازني المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — التابعون',
    teacherIds: [],
    documentedTeachers: ['عبد الله بن زيد بن عاصم', 'أبو سعيد الخدري'],
    studentIds: ['amr-ibn-yahya-almazini'],
    documentedStudents: ['ابنه عمرو بن يحيى المازني', 'سعيد بن أبي هلال'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 7594)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (31/466)', 'تقريب التهذيب']
  },

  'ata-ibn-abi-rabah': {
    id: 'ata-ibn-abi-rabah',
    fullName: 'عطاء بن أبي رباح أسلم القرشي المكي',
    shortName: 'عطاء بن أبي رباح',
    kunyahAndLaqab: 'أبو محمد، مفتي مكة',
    nisbahAndCity: 'المكي',
    birthYear: '27 هـ',
    deathYear: '114 هـ (وقيل 115 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — أئمة التابعين',
    teacherIds: ['ibn-abbas'],
    documentedTeachers: ['ابن عباس', 'عائشة', 'أبو هريرة', 'جابر بن عبد الله'],
    studentIds: ['alawzai'],
    documentedStudents: ['ابن جريج', 'الأوزاعي', 'عمرو بن دينار', 'أبو حنيفة'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة فقيه فاضل لكنه كثير الإرسال.',
        source: 'تقريب التهذيب (رقم 4591)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه إمام',
    biographySources: ['سير أعلام النبلاء (5/78)', 'تهذيب الكمال (20/69)']
  },

  'ikrimah-mawla-ibn-abbas': {
    id: 'ikrimah-mawla-ibn-abbas',
    fullName: 'عكرمة البربري المدني مولى ابن عباس',
    shortName: 'عكرمة مولى ابن عباس',
    kunyahAndLaqab: 'أبو عبد الله',
    nisbahAndCity: 'المدني ثم المكي',
    birthYear: '25 هـ',
    deathYear: '105 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الثالثة — التابعون',
    teacherIds: ['ibn-abbas'],
    documentedTeachers: ['عبد الله بن عباس', 'أبو هريرة', 'عائشة', 'ابن عمر'],
    studentIds: ['jabir-aljufi'],
    documentedStudents: ['أيوب السختياني', 'عمرو بن دينار', 'عاصم الأحول', 'سماك بن حرب'],
    jarhWaTadil: [
      {
        scholar: 'البخاري وابن حجر',
        statement: 'ثقة ثبت عالم بالتفسير، احتج به البخاري في صحيحه.',
        source: 'تقريب التهذيب (رقم 4673)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (5/12)', 'تهذيب الكمال (20/264)']
  },

  'abu-atikah-tarif': {
    id: 'abu-atikah-tarif',
    fullName: 'طريف بن سلمان (أو سليمان) الكوفي المعروف بأبي عاتكة',
    shortName: 'أبو عاتكة طريف بن سلمان',
    kunyahAndLaqab: 'أبو عاتكة',
    nisbahAndCity: 'البصري / الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة السادسة — الضعفاء في الرواية عن أنس',
    teacherIds: ['anas-ibn-malik'],
    documentedTeachers: ['أنس بن مالك (لم يثبت سماعه الصحيح في هذا الحديث)'],
    studentIds: ['alhasan-ibn-atiyyah'],
    documentedStudents: ['الحسن بن عطية القرشي', 'أبو إسماعيل المؤدب'],
    jarhWaTadil: [
      {
        scholar: 'الإمام البخاري',
        statement: 'منكر الحديث.',
        source: 'التاريخ الكبير (4/361) والضعفاء الصغير'
      },
      {
        scholar: 'أبو حاتم الرازي والنسائي',
        statement: 'ذاهب الحديث، ليس بثقة.',
        source: 'الجرح والتعديل لابن أبي حاتم (4/495) وميزان الاعتدال'
      }
    ],
    reliabilityGrade: 'ضعيف جداً — منكر الحديث',
    biographySources: ['التاريخ الكبير للبخاري', 'ميزان الاعتدال للذهبي (2/335)', 'لسان الميزان لابن حجر']
  },

  // ============================= ATBA' AL-TABI'IN (أتباع التابعين) =============================
  'muhammad-ibn-ibrahim-altaymi': {
    id: 'muhammad-ibn-ibrahim-altaymi',
    fullName: 'محمد بن إبراهيم بن الحارث التيمي القرشي',
    shortName: 'محمد بن إبراهيم التيمي',
    kunyahAndLaqab: 'أبو عبد الله',
    nisbahAndCity: 'القرشي التيمي المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '120 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'الطبقة الرابعة — التابعون',
    teacherIds: ['alqamah-ibn-waqqas'],
    documentedTeachers: ['علقمة بن وقاص الليثي', 'أبو سلمة بن عبد الرحمن', 'أنس بن مالك'],
    studentIds: ['yahya-ibn-said-alansari'],
    documentedStudents: ['يحيى بن سعيد الأنصاري', 'الأوزاعي', 'يزيد بن عبد الله بن الهاد'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة له أفراد (من أشهرها حديث الأعمال بالنيات).',
        source: 'تقريب التهذيب (رقم 5690)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (24/303)', 'سير أعلام النبلاء (5/294)']
  },

  'yahya-ibn-said-alansari': {
    id: 'yahya-ibn-said-alansari',
    fullName: 'يحيى بن سعيد بن قيس الأنصاري النجاري المدني',
    shortName: 'يحيى بن سعيد الأنصاري',
    kunyahAndLaqab: 'أبو سعيد، قاضي المدينة',
    nisbahAndCity: 'الأنصاري المدني',
    birthYear: 'نحو 68 هـ',
    deathYear: '143 هـ (وقيل 144 هـ بالهاشمية)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة — مدار حديث الأعمال بالنيات',
    teacherIds: ['muhammad-ibn-ibrahim-altaymi'],
    documentedTeachers: ['محمد بن إبراهيم التيمي', 'أنس بن مالك', 'سعيد بن المسيب', 'القاسم بن محمد'],
    studentIds: ['sufyan-althawri', 'sufyan-ibn-uyaynah', 'malik-ibn-anas', 'hammad-ibn-zayd'],
    documentedStudents: ['مالك بن أنس', 'سفيان الثوري', 'سفيان بن عيينة', 'شعبة', 'حماد بن زيد', 'الليث بن سعد'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل وابن حجر',
        statement: 'ثقة ثبت، قال أحمد: أثبت الناس.',
        source: 'تقريب التهذيب (رقم 7557)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت إمام',
    biographySources: ['سير أعلام النبلاء (5/468)', 'تهذيب الكمال (31/346)']
  },

  'mansur-ibn-almutamir': {
    id: 'mansur-ibn-almutamir',
    fullName: 'منصور بن المعتمر بن عبد الله السلمي الكوفي',
    shortName: 'منصور بن المعتمر',
    kunyahAndLaqab: 'أبو عتاب',
    nisbahAndCity: 'السلمي الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '132 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة — صغار التابعين',
    teacherIds: ['ribi-ibn-hirash'],
    documentedTeachers: ['ربعي بن حراش', 'إبراهيم النخعي', 'أبو وائل شقيق بن سلمة', 'مجاهد'],
    studentIds: ['shubah-ibn-alhajjaj', 'sufyan-althawri'],
    documentedStudents: ['شعبة بن الحجاج', 'سفيان الثوري', 'جرير بن عبد الحميد', 'زائدة بن قدامة'],
    jarhWaTadil: [
      {
        scholar: 'عبد الرحمن بن مهدي وابن حجر',
        statement: 'ثقة ثبت، قال ابن مهدي: منصور أثبت أهل الكوفة وكان لا يدلس.',
        source: 'تقريب التهذيب (رقم 6905)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (5/402)', 'تهذيب الكمال (28/546)']
  },

  'salamah-ibn-kuhayl': {
    id: 'salamah-ibn-kuhayl',
    fullName: 'سلمة بن كهيل بن حصين الحضرمي الكوفي',
    shortName: 'سلمة بن كهيل',
    kunyahAndLaqab: 'أبو يحيى',
    nisbahAndCity: 'الحضرمي الكوفي',
    birthYear: '47 هـ',
    deathYear: '121 هـ (وقيل 122 هـ)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الرابعة — التابعون',
    teacherIds: ['thalabah-ibn-yazid'],
    documentedTeachers: ['ثعلبة بن يزيد', 'جندب بن عبد الله البجلي', 'أبو جحيفة', 'عطاء بن أبي رباح'],
    studentIds: ['shubah-ibn-alhajjaj', 'sufyan-althawri'],
    documentedStudents: ['شعبة بن الحجاج', 'سفيان الثوري', 'مسعر بن كدام'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والعجلي وابن حجر',
        statement: 'ثقة متقن.',
        source: 'تقريب التهذيب (رقم 2494)'
      }
    ],
    reliabilityGrade: 'ثقة متقن',
    biographySources: ['سير أعلام النبلاء (5/298)', 'تهذيب الكمال (11/312)']
  },

  'alqamah-ibn-marthad': {
    id: 'alqamah-ibn-marthad',
    fullName: 'علقمة بن مرثد الحضرمي الكوفي',
    shortName: 'علقمة بن مرثد',
    kunyahAndLaqab: 'أبو الحارث',
    nisbahAndCity: 'الحضرمي الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '120 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة',
    teacherIds: ['abu-abd-alrahman-alsulami'],
    documentedTeachers: ['أبو عبد الرحمن السلمي', 'سليمان بن بريدة', 'طارق بن شهاب'],
    studentIds: ['sufyan-althawri', 'shubah-ibn-alhajjaj'],
    documentedStudents: ['شعبة بن الحجاج', 'سفيان الثوري', 'مسعر بن كدام'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وأبو حاتم وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 4682)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (20/304)', 'تقريب التهذيب']
  },

  'abdullah-ibn-dinar': {
    id: 'abdullah-ibn-dinar',
    fullName: 'عبد الله بن دينار العدوي المدني مولى ابن عمر',
    shortName: 'عبد الله بن دينار',
    kunyahAndLaqab: 'أبو عبد الرحمن',
    nisbahAndCity: 'المدني مولى عبد الله بن عمر',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '127 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الرابعة — التابعون',
    teacherIds: ['abu-salih-alsamman', 'ibn-umar'],
    documentedTeachers: ['عبد الله بن عمر', 'أبو صالح السمان', 'أنس بن مالك', 'سليمان بن يسار'],
    studentIds: ['sulayman-ibn-bilal', 'malik-ibn-anas'],
    documentedStudents: ['مالك بن أنس', 'سليمان بن بلال', 'شعبة', 'سفيان الثوري', 'سفيان بن عيينة'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم والنسائي وابن حجر',
        statement: 'ثقة ثبت.',
        source: 'تقريب التهذيب (رقم 3309)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (5/253)', 'تهذيب الكمال (14/467)']
  },

  'ibn-shihab-alzuhri': {
    id: 'ibn-shihab-alzuhri',
    fullName: 'محمد بن مسلم بن عبيد الله بن شهاب الزهري',
    shortName: 'ابن شهاب الزهري',
    kunyahAndLaqab: 'أبو بكر، الإمام الحافظ',
    nisbahAndCity: 'القرشي الزهري المدني ثم الشامي',
    birthYear: '58 هـ',
    deathYear: '124 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الرابعة — رأس تدوين السنة',
    teacherIds: ['salim-ibn-abdullah', 'abu-salamah-ibn-abd-alrahman', 'ali-ibn-alhusayn'],
    documentedTeachers: ['سالم بن عبد الله بن عمر', 'سعيد بن المسيب', 'عروة بن الزبير', 'علي بن الحسين', 'أنس بن مالك'],
    studentIds: ['malik-ibn-anas', 'sufyan-ibn-uyaynah', 'qurrah-ibn-abd-alrahman'],
    documentedStudents: ['مالك بن أنس', 'سفيان بن عيينة', 'معمر بن راشد', 'يونس بن يزيد', 'عقيل بن خالد'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'الفقيه الحافظ المتفق على جلالته وإتقانه.',
        source: 'تقريب التهذيب (رقم 6296)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه حافظ إمام',
    biographySources: ['سير أعلام النبلاء (5/326)', 'تهذيب الكمال (26/419)']
  },

  'alamash': {
    id: 'alamash',
    fullName: 'سليمان بن مهران الأسدي الكاهلي الكوفي',
    shortName: 'سليمان الأعمش',
    kunyahAndLaqab: 'أبو محمد، الأعمش',
    nisbahAndCity: 'الأسدي الكوفي',
    birthYear: '61 هـ',
    deathYear: '148 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة — الحفاظ',
    teacherIds: ['mujahid-ibn-jabr', 'abu-salih-alsamman'],
    documentedTeachers: ['مجاهد بن جبر', 'أبو صالح السمان', 'إبراهيم النخعي', 'أبو وائل'],
    studentIds: ['muhammad-ibn-abd-alrahman-altufawi', 'sufyan-althawri'],
    documentedStudents: ['سفيان الثوري', 'شعبة', 'وكيع بن الجراح', 'محمد بن عبد الرحمن الطفاوي'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة حافظ عارف بالقراءات ورع، لكنه يدلس.',
        source: 'تقريب التهذيب (رقم 2615)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ إمام',
    biographySources: ['سير أعلام النبلاء (6/226)', 'تهذيب الكمال (12/76)']
  },

  'layth-ibn-abi-sulaym': {
    id: 'layth-ibn-abi-sulaym',
    fullName: 'ليث بن أبي سليم القرشي الكوفي',
    shortName: 'ليث بن أبي سليم',
    kunyahAndLaqab: 'أبو بكر',
    nisbahAndCity: 'الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '143 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السادسة',
    teacherIds: ['mujahid-ibn-jabr'],
    documentedTeachers: ['مجاهد بن جبر', 'عطاء بن أبي رباح', 'طاووس'],
    studentIds: ['sufyan-althawri'],
    documentedStudents: ['سفيان الثوري', 'شعبة', 'حماد بن سلمة'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صدوق اختلط أخيراً ولم يتميز حديثه فترك.',
        source: 'تقريب التهذيب (رقم 5685)'
      }
    ],
    reliabilityGrade: 'صدوق اختلط بأخرة (ضعّفه الجمهور)',
    biographySources: ['تهذيب الكمال (24/279)', 'تقريب التهذيب']
  },

  'hanzalah-ibn-abi-sufyan': {
    id: 'hanzalah-ibn-abi-sufyan',
    fullName: 'حنظلة بن أبي سفيان بن عبد الرحمن الجمحي المكي',
    shortName: 'حنظلة بن أبي سفيان',
    kunyahAndLaqab: 'أبو عبد الرحمن',
    nisbahAndCity: 'القرشي الجمحي المكي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '151 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة — كبار أتباع التابعين',
    teacherIds: ['ikrimah-ibn-khalid'],
    documentedTeachers: ['عكرمة بن خالد المخزومي', 'سالم بن عبد الله', 'طاووس', 'نافع'],
    studentIds: ['ubaydullah-ibn-musa'],
    documentedStudents: ['عبيد الله بن موسى', 'عبد الله بن المبارك', 'يحيى بن سعيد القطان', 'وكيع'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة حجة.',
        source: 'تقريب التهذيب (رقم 1559)'
      }
    ],
    reliabilityGrade: 'ثقة حجة',
    biographySources: ['سير أعلام النبلاء (6/340)', 'تهذيب الكمال (7/436)']
  },

  'zayd-ibn-sallam': {
    id: 'zayd-ibn-sallam',
    fullName: 'زيد بن سلام بن أبي سلام الحبشي الدمشقي',
    shortName: 'زيد بن سلام',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الشامي الدمشقي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السادسة',
    teacherIds: ['abu-sallam-alhabashi'],
    documentedTeachers: ['جده أبو سلام الحبشي', 'عبد الله بن فروخ'],
    studentIds: ['yahya-ibn-abi-kathir'],
    documentedStudents: ['أخوه معاوية بن سلام', 'يحيى بن أبي كثير'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين وأبو داود وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 2131)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (10/64)', 'تقريب التهذيب']
  },

  'yahya-ibn-abi-kathir': {
    id: 'yahya-ibn-abi-kathir',
    fullName: 'يحيى بن أبي كثير صالح بن المتوكل الطائي اليمامي',
    shortName: 'يحيى بن أبي كثير',
    kunyahAndLaqab: 'أبو نصر',
    nisbahAndCity: 'اليمامي البصري الأصل',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '129 هـ (وقيل 132 هـ)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة',
    teacherIds: ['zayd-ibn-sallam'],
    documentedTeachers: ['زيد بن سلام', 'أبو سلمة بن عبد الرحمن', 'أبو سلام الحبشي', 'أنس بن مالك'],
    studentIds: ['aban-ibn-yazid', 'alawzai'],
    documentedStudents: ['أبان بن يزيد العطار', 'هشام الدستوائي', 'الأوزاعي', 'حرب بن شداد'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة ثبت، لكنه يدلس ويرسل.',
        source: 'تقريب التهذيب (رقم 7606)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (6/27)', 'تهذيب الكمال (31/504)']
  },

  'suhayl-ibn-abi-salih': {
    id: 'suhayl-ibn-abi-salih',
    fullName: 'سهيل بن أبي صالح ذكوان السمان المدني',
    shortName: 'سهيل بن أبي صالح',
    kunyahAndLaqab: 'أبو يزيد',
    nisbahAndCity: 'المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '138 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السادسة',
    teacherIds: ['ata-ibn-yazid', 'abu-salih-alsamman'],
    documentedTeachers: ['عطاء بن يزيد الليثي', 'أبوه أبو صالح السمان', 'صفوان بن أبي سليم'],
    studentIds: ['sufyan-ibn-uyaynah'],
    documentedStudents: ['سفيان بن عيينة', 'شعبة', 'مالك بن أنس', 'جرير بن عبد الحميد'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صدوق تغيّر حفظه بأخرة، روى له مسلم مقروناً وفي الأصول.',
        source: 'تقريب التهذيب (رقم 2678)'
      }
    ],
    reliabilityGrade: 'صدوق (أخرج له مسلم في الأصول)',
    biographySources: ['سير أعلام النبلاء (5/458)', 'تهذيب الكمال (12/223)']
  },

  'amr-ibn-yahya-almazini': {
    id: 'amr-ibn-yahya-almazini',
    fullName: 'عمرو بن يحيى بن عمارة المازني الأنصاري',
    shortName: 'عمرو بن يحيى المازني',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الأنصاري المازني المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'نحو 140 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السادسة',
    teacherIds: ['yahya-ibn-umarah'],
    documentedTeachers: ['أبوه يحيى بن عمارة', 'عباد بن تميم'],
    studentIds: ['malik-ibn-anas'],
    documentedStudents: ['مالك بن أنس', 'سفيان الثوري', 'سفيان بن عيينة', 'وهيب بن خالد'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 5134)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (22/282)', 'تقريب التهذيب']
  },

  'ishaq-ibn-yahya': {
    id: 'ishaq-ibn-yahya',
    fullName: 'إسحاق بن يحيى بن الوليد بن عبادة بن الصامت',
    shortName: 'إسحاق بن يحيى الأنصاري',
    kunyahAndLaqab: 'لم تتوفر بيانات موثقة',
    nisbahAndCity: 'الأنصاري المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة (يرسل عن جده عبادة)',
    teacherIds: ['ubadah-ibn-alsamit'],
    documentedTeachers: ['روى عن جده عبادة بن الصامت إرسالاً ولم يدركه'],
    studentIds: ['abd-alaziz-aldarawardi'],
    documentedStudents: ['عبد العزيز الدراوردي', 'مالك (في غير هذا الحديث)'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'مقبول، وروايته عن جده عبادة بن الصامت منقطعة لعدم إدراكه.',
        source: 'تقريب التهذيب (رقم 388)'
      }
    ],
    reliabilityGrade: 'مقبول (في إسناده عن عبادة انقطاع)',
    biographySources: ['تهذيب الكمال (2/488)', 'تقريب التهذيب']
  },

  'jabir-aljufi': {
    id: 'jabir-aljufi',
    fullName: 'جابر بن يزيد بن الحارث الجعفي الكوفي',
    shortName: 'جابر الجعفي',
    kunyahAndLaqab: 'أبو عبد الله',
    nisbahAndCity: 'الجعفي الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '128 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الخامسة',
    teacherIds: ['ikrimah-mawla-ibn-abbas'],
    documentedTeachers: ['عكرمة مولى ابن عباس', 'الشعبي', 'أبو جعفر الباقر'],
    studentIds: ['sufyan-althawri'],
    documentedStudents: ['شعبة', 'سفيان الثوري', 'شريك'],
    jarhWaTadil: [
      {
        scholar: 'يحيى بن معين والنسائي وابن حجر',
        statement: 'ضعيف رافضي، قال النسائي: متروك الحديث.',
        source: 'تقريب التهذيب (رقم 883)'
      }
    ],
    reliabilityGrade: 'ضعيف (تكلم فيه الجمهور)',
    biographySources: ['تهذيب الكمال (4/465)', 'ميزان الاعتدال', 'تقريب التهذيب']
  },

  'alawzai': {
    id: 'alawzai',
    fullName: 'عبد الرحمن بن عمرو بن يحمد الأوزاعي إمام أهل الشام',
    shortName: 'الإمام الأوزاعي',
    kunyahAndLaqab: 'أبو عمرو، إمام أهل الشام',
    nisbahAndCity: 'الأوزاعي الدمشقي ثم البيروتي',
    birthYear: '88 هـ',
    deathYear: '157 هـ (ببيروت)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة — أئمة أتباع التابعين',
    teacherIds: ['ata-ibn-abi-rabah', 'yahya-ibn-abi-kathir'],
    documentedTeachers: ['عطاء بن أبي رباح', 'يحيى بن أبي كثير', 'ابن شهاب الزهري', 'مكحول'],
    studentIds: ['alwalid-ibn-muslim'],
    documentedStudents: ['الوليد بن مسلم', 'عبد الله بن المبارك', 'عيسى بن يونس', 'بشر بن بكر'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة جليل، إمام أهل الشام في الفقه والحديث.',
        source: 'تقريب التهذيب (رقم 3953)'
      }
    ],
    reliabilityGrade: 'ثقة جليل إمام',
    biographySources: ['سير أعلام النبلاء (7/107)', 'تهذيب الكمال (17/307)']
  },

  'alhasan-ibn-atiyyah': {
    id: 'alhasan-ibn-atiyyah',
    fullName: 'الحسن بن عطية القرشي الكوفي',
    shortName: 'الحسن بن عطية',
    kunyahAndLaqab: 'أبو علي',
    nisbahAndCity: 'الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'نحو 200 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة التاسعة',
    teacherIds: ['abu-atikah-tarif'],
    documentedTeachers: ['أبو عاتكة طريف بن سلمان', 'إسرائيل بن يونس'],
    studentIds: ['ahmad-ibn-abdullah-aljuybari'],
    documentedStudents: ['أحمد بن عبد الله الجويباري', 'يعقوب بن إسحاق'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم الرازي والذهبي',
        statement: 'ضعيف الحديث، والآفة في هذا الحديث منه ومن شيخه أبي عاتكة.',
        source: 'الجرح والتعديل (3/26) وميزان الاعتدال (1/504)'
      }
    ],
    reliabilityGrade: 'ضعيف الحديث',
    biographySources: ['الجرح والتعديل لابن أبي حاتم', 'ميزان الاعتدال للذهبي', 'الكامل لابن عدي']
  },

  // ============================= GREAT IMAMS / SHAYKHS OF COLLECTORS =============================
  'sufyan-althawri': {
    id: 'sufyan-althawri',
    fullName: 'سفيان بن سعيد بن مسروق الثوري الكوفي',
    shortName: 'سفيان الثوري',
    kunyahAndLaqab: 'أبو عبد الله، أمير المؤمنين في الحديث',
    nisbahAndCity: 'الثوري الكوفي',
    birthYear: '97 هـ',
    deathYear: '161 هـ (بالبصرة)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة — كبار الأئمة الحفاظ',
    teacherIds: ['yahya-ibn-said-alansari', 'mansur-ibn-almutamir', 'salamah-ibn-kuhayl', 'alqamah-ibn-marthad', 'alamash', 'layth-ibn-abi-sulaym', 'jabir-aljufi'],
    documentedTeachers: ['يحيى بن سعيد الأنصاري', 'منصور بن المعتمر', 'الأعمش', 'عمرو بن دينار'],
    studentIds: ['alhumaydi', 'waki-ibn-aljarrah', 'qabisah-ibn-uqbah'],
    documentedStudents: ['عبد الله بن المبارك', 'وكيع بن الجراح', 'يحيى بن سعيد القطان', 'عبد الرحمن بن مهدي', 'أبو نعيم الفضل بن دكين'],
    jarhWaTadil: [
      {
        scholar: 'شعبة وابن معين وابن حجر',
        statement: 'ثقة حافظ فقيه عابد إمام حجة، قال شعبة: سفيان أمير المؤمنين في الحديث.',
        source: 'تقريب التهذيب (رقم 2445)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ إمام حجة',
    biographySources: ['سير أعلام النبلاء (7/229)', 'تهذيب الكمال (11/154)']
  },

  'sufyan-ibn-uyaynah': {
    id: 'sufyan-ibn-uyaynah',
    fullName: 'سفيان بن عيينة بن أبي عمران الهلالي المكي',
    shortName: 'سفيان بن عيينة',
    kunyahAndLaqab: 'أبو محمد، محدث الحرم',
    nisbahAndCity: 'الكوفي ثم المكي',
    birthYear: '107 هـ',
    deathYear: '198 هـ (بمكة)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الثامنة — كبار الأئمة الحفاظ',
    teacherIds: ['yahya-ibn-said-alansari', 'ibn-shihab-alzuhri', 'suhayl-ibn-abi-salih'],
    documentedTeachers: ['الزهري', 'عمرو بن دينار', 'يحيى بن سعيد الأنصاري', 'سهيل بن أبي صالح'],
    studentIds: ['alhumaydi', 'qutaybah-ibn-said', 'muhammad-ibn-abbad'],
    documentedStudents: ['الإمام الشافعي', 'الإمام أحمد', 'الحميدي', 'علي بن المديني', 'قتيبة بن سعيد', 'أبو بكر بن أبي شيبة'],
    jarhWaTadil: [
      {
        scholar: 'الإمام الشافعي وابن حجر',
        statement: 'ثقة حافظ فقيه إمام حجة، قال الشافعي: لولا مالك وسفيان لذهب علم الحجاز.',
        source: 'تقريب التهذيب (رقم 2451)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ فقيه إمام حجة',
    biographySources: ['سير أعلام النبلاء (8/454)', 'تهذيب الكمال (11/177)']
  },

  'malik-ibn-anas': {
    id: 'malik-ibn-anas',
    fullName: 'مالك بن أنس بن مالك الأصبحي المدني',
    shortName: 'الإمام مالك بن أنس',
    kunyahAndLaqab: 'أبو عبد الله، إمام دار الهجرة',
    nisbahAndCity: 'الأصبحي المدني',
    birthYear: '93 هـ',
    deathYear: '179 هـ (بالمدينة المنورة)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة — إمام دار الهجرة',
    teacherIds: ['yahya-ibn-said-alansari', 'ibn-shihab-alzuhri', 'abdullah-ibn-dinar', 'amr-ibn-yahya-almazini'],
    documentedTeachers: ['نافع مولى ابن عمر', 'ابن شهاب الزهري', 'يحيى بن سعيد الأنصاري', 'عبد الله بن دينار', 'عمرو بن يحيى المازني'],
    studentIds: ['alqanabi', 'yahya-ibn-yahya-allaythi'],
    documentedStudents: ['عبد الله بن مسلمة القعنبي', 'يحيى بن يحيى الليثي', 'الشافعي', 'ابن وهب', 'عبد الرحمن بن مهدي'],
    jarhWaTadil: [
      {
        scholar: 'الإمام البخاري وابن حجر',
        statement: 'رأس المتقنين وكبير المتثبتين، وأصح الأسانيد مالك عن نافع عن ابن عمر.',
        source: 'تقريب التهذيب (رقم 6425)'
      }
    ],
    reliabilityGrade: 'ثقة إمام حجة متقن',
    biographySources: ['سير أعلام النبلاء (8/48)', 'تهذيب الكمال (27/91)']
  },

  'shubah-ibn-alhajjaj': {
    id: 'shubah-ibn-alhajjaj',
    fullName: 'شعبة بن الحجاج بن الورد العتكي الواسطي ثم البصري',
    shortName: 'شعبة بن الحجاج',
    kunyahAndLaqab: 'أبو بسطام، أمير المؤمنين في الحديث',
    nisbahAndCity: 'العتكي البصري',
    birthYear: '82 هـ',
    deathYear: '160 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة — أول من فتّش عن الرجال بالعراق',
    teacherIds: ['mansur-ibn-almutamir', 'qatadah-ibn-diamah', 'waqid-ibn-muhammad', 'salamah-ibn-kuhayl', 'alqamah-ibn-marthad'],
    documentedTeachers: ['قتادة بن دعامة', 'منصور بن المعتمر', 'واقد بن محمد', 'الحكم بن عتيبة', 'عمرو بن مرة'],
    studentIds: ['adam-ibn-abi-iyas', 'ghundar', 'musaddad-ibn-musarhad'],
    documentedStudents: ['محمد بن جعفر غندر', 'آدم بن أبي إياس', 'يحيى القطان', 'عبد الرحمن بن مهدي', 'مسدد بن مسرهد'],
    jarhWaTadil: [
      {
        scholar: 'سفيان الثوري وابن حجر',
        statement: 'ثقة حافظ متقن، قال الثوري: شعبة أمير المؤمنين في الحديث.',
        source: 'تقريب التهذيب (رقم 2790)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ متقن إمام',
    biographySources: ['سير أعلام النبلاء (7/202)', 'تهذيب الكمال (12/479)']
  },

  'hammad-ibn-zayd': {
    id: 'hammad-ibn-zayd',
    fullName: 'حماد بن زيد بن درهم الأزدي الجهضمي البصري',
    shortName: 'حماد بن زيد',
    kunyahAndLaqab: 'أبو إسماعيل',
    nisbahAndCity: 'الأزدي البصري',
    birthYear: '98 هـ',
    deathYear: '179 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الثامنة — كبار الحفاظ',
    teacherIds: ['yahya-ibn-said-alansari'],
    documentedTeachers: ['أيوب السختياني', 'يحيى بن سعيد الأنصاري', 'ثابت البناني', 'عمرو بن دينار'],
    studentIds: ['sulayman-ibn-harb'],
    documentedStudents: ['سليمان بن حرب', 'مسدد بن مسرهد', 'عبد الرحمن بن مهدي', 'عارم أبو النعمان'],
    jarhWaTadil: [
      {
        scholar: 'ابن مهدي وابن حجر',
        statement: 'ثقة ثبت فقيه، قيل إنه كان يحفظ حديثه بلا كتاب.',
        source: 'تقريب التهذيب (رقم 1495)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت إمام',
    biographySources: ['سير أعلام النبلاء (7/457)', 'تهذيب الكمال (7/239)']
  },

  'sulayman-ibn-bilal': {
    id: 'sulayman-ibn-bilal',
    fullName: 'سليمان بن بلال التيمي المدني',
    shortName: 'سليمان بن بلال',
    kunyahAndLaqab: 'أبو محمد (وقيل أبو أيوب)',
    nisbahAndCity: 'المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '172 هـ (وقيل 177 هـ)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الثامنة',
    teacherIds: ['abdullah-ibn-dinar'],
    documentedTeachers: ['عبد الله بن دينار', 'يحيى بن سعيد الأنصاري', 'زيد بن أسلم', 'ربيعة الرأي'],
    studentIds: ['abu-amir-alaqadi'],
    documentedStudents: ['أبو عامر العقدي', 'إسماعيل بن أبي أويس', 'عبد الله بن مسلمة القعنبي', 'خالد بن مخلد'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 2540)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['سير أعلام النبلاء (7/425)', 'تهذيب الكمال (11/373)']
  },

  'husayn-almualim': {
    id: 'husayn-almualim',
    fullName: 'حسين بن ذكوان العوذي البصري المكتب المعلم',
    shortName: 'حسين المعلم',
    kunyahAndLaqab: 'أبو علي، المعلم',
    nisbahAndCity: 'البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '145 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة',
    teacherIds: ['qatadah-ibn-diamah'],
    documentedTeachers: ['قتادة بن دعامة', 'عبد الله بن بريدة', 'يحيى بن أبي كثير'],
    studentIds: ['yahya-ibn-said-alqattan'],
    documentedStudents: ['يحيى بن سعيد القطان', 'يزيد بن زريع', 'بشر بن المفضل'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة ربما وهم، أخرج له الشيخان.',
        source: 'تقريب التهذيب (رقم 1317)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (6/364)', 'تقريب التهذيب']
  },

  'ismail-ibn-ulayyah': {
    id: 'ismail-ibn-ulayyah',
    fullName: 'إسماعيل بن إبراهيم بن مقسم الأسدي المعروف بابن علية',
    shortName: 'إسماعيل بن علية',
    kunyahAndLaqab: 'أبو بشر، ابن علية',
    nisbahAndCity: 'البصري ثم البغدادي',
    birthYear: '110 هـ',
    deathYear: '193 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة الثامنة — كبار الحفاظ',
    teacherIds: ['abd-alaziz-ibn-suhayb'],
    documentedTeachers: ['عبد العزيز بن صهيب', 'أيوب السختياني', 'يونس بن عبيد', 'حميد الطويل'],
    studentIds: ['ali-ibn-almadini', 'zuhayr-ibn-harb'],
    documentedStudents: ['الإمام أحمد', 'علي بن المديني', 'زهير بن حرب', 'أبو بكر بن أبي شيبة'],
    jarhWaTadil: [
      {
        scholar: 'يحيى بن معين وابن حجر',
        statement: 'ثقة حافظ، قال ابن معين: ما أخطأ ابن علية في حديث قط.',
        source: 'تقريب التهذيب (رقم 423)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ ثبت',
    biographySources: ['سير أعلام النبلاء (9/107)', 'تهذيب الكمال (3/23)']
  },

  'aban-ibn-yazid': {
    id: 'aban-ibn-yazid',
    fullName: 'أبان بن يزيد العطار البصري',
    shortName: 'أبان بن يزيد العطار',
    kunyahAndLaqab: 'أبو يزيد',
    nisbahAndCity: 'البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'نحو 165 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة',
    teacherIds: ['yahya-ibn-abi-kathir'],
    documentedTeachers: ['يحيى بن أبي كثير', 'قتادة بن دعامة', 'عاصم بن أبي النجود'],
    studentIds: ['habban-ibn-hilal'],
    documentedStudents: ['حبان بن هلال', 'عفان بن مسلم', 'موسى بن إسماعيل التبوذكي'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة له أفراد، قال أحمد: كان ثبتاً في كل المشايخ.',
        source: 'تقريب التهذيب (رقم 146)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['تهذيب الكمال (2/25)', 'تقريب التهذيب']
  },

  'qurrah-ibn-abd-alrahman': {
    id: 'qurrah-ibn-abd-alrahman',
    fullName: 'قرة بن عبد الرحمن بن حيوئيل المعافري المصري',
    shortName: 'قرة بن عبد الرحمن',
    kunyahAndLaqab: 'أبو محمد',
    nisbahAndCity: 'المعافري المصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '147 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة السابعة',
    teacherIds: ['ibn-shihab-alzuhri'],
    documentedTeachers: ['ابن شهاب الزهري', 'يزيد بن أبي حبيب'],
    studentIds: ['alawzai'],
    documentedStudents: ['الأوزاعي', 'الليث بن سعد', 'ابن وهب'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'صدوق له مناكير، وضعّفه أحمد وابن معين في روايته عن الزهري.',
        source: 'تقريب التهذيب (رقم 5539)'
      }
    ],
    reliabilityGrade: 'صدوق له مناكير (تُكلِّم في روايته عن الزهري)',
    biographySources: ['تهذيب الكمال (23/582)', 'تقريب التهذيب']
  },

  'abd-alaziz-aldarawardi': {
    id: 'abd-alaziz-aldarawardi',
    fullName: 'عبد العزيز بن محمد بن عبيد الدراوردي المدني',
    shortName: 'عبد العزيز الدراوردي',
    kunyahAndLaqab: 'أبو محمد، الدراوردي',
    nisbahAndCity: 'الجهني المدني',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '186 هـ (وقيل 187 هـ)',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الثامنة',
    teacherIds: ['ishaq-ibn-yahya'],
    documentedTeachers: ['إسحاق بن يحيى بن الوليد', 'سهيل بن أبي صالح', 'زيد بن أسلم'],
    studentIds: ['qutaybah-ibn-said', 'abdul-rahman-ibn-ibrahim'],
    documentedStudents: ['قتيبة بن سعيد', 'أبو مصعب الزهري', 'عبد الرحمن بن إبراهيم دحيم'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صدوق كان يحدّث من كتب غيره فيخطئ.',
        source: 'تقريب التهذيب (رقم 4118)'
      }
    ],
    reliabilityGrade: 'صدوق له أوهام',
    biographySources: ['سير أعلام النبلاء (8/366)', 'تهذيب الكمال (18/187)']
  },

  // ============================= SHAYKHS OF COLLECTORS (شيوخ المصنفين) =============================
  'alhumaydi': {
    id: 'alhumaydi',
    fullName: 'أبو بكر عبد الله بن الزبير بن عيسى القرشي الحميدي',
    shortName: 'أبو بكر عبد الله بن الزبير الحميدي',
    kunyahAndLaqab: 'أبو بكر، شيخ الحرم وصاحب المسند',
    nisbahAndCity: 'القرشي الأسدي المكي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '219 هـ (بمكة)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري',
    aliases: ['الحميدي', 'الحميدي عبد الله بن الزبير', 'عبد الله بن الزبير الحميدي', 'أبو بكر الحميدي'],
    teacherIds: ['sufyan-ibn-uyaynah', 'sufyan-althawri'],
    documentedTeachers: ['سفيان بن عيينة (أثبت الناس فيه)', 'الفضيل بن عياض', 'الوليد بن مسلم'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري (افتتح صحيحه به)', 'أبو زرعة الرازي', 'أبو حاتم الرازي', 'الذهلي'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل وابن حجر',
        statement: 'ثقة حافظ فقيه، قال أحمد: الحميدي عندنا إمام.',
        source: 'تقريب التهذيب (رقم 3328)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ فقيه إمام',
    biographySources: ['سير أعلام النبلاء (10/616)', 'تهذيب الكمال (14/512)']
  },

  'alqanabi': {
    id: 'alqanabi',
    fullName: 'عبد الله بن مسلمة بن قعنب القعنبي الحارثي',
    shortName: 'عبد الله بن مسلمة القعنبي',
    kunyahAndLaqab: 'أبو عبد الرحمن، القعنبي',
    nisbahAndCity: 'المدني ثم البصري ثم المكي',
    birthYear: 'نحو 131 هـ',
    deathYear: '221 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري ومسلم وأبي داود',
    teacherIds: ['malik-ibn-anas'],
    documentedTeachers: ['الإمام مالك بن أنس (أثبت الناس في الموطأ)', 'شعبة', 'سليمان بن بلال'],
    studentIds: [],
    documentedStudents: ['البخاري', 'مسلم', 'أبو داود', 'أبو زرعة', 'أبو حاتم'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم وابن حجر',
        statement: 'ثقة عابد فاضل، أثبت الناس في موطأ مالك.',
        source: 'تقريب التهذيب (رقم 3609)'
      }
    ],
    reliabilityGrade: 'ثقة عابد ثبت',
    biographySources: ['سير أعلام النبلاء (10/257)', 'تهذيب الكمال (16/135)']
  },

  'qutaybah-ibn-said': {
    id: 'qutaybah-ibn-said',
    fullName: 'قتيبة بن سعيد بن جميل بن طريف الثقفي البغلاني',
    shortName: 'قتيبة بن سعيد',
    kunyahAndLaqab: 'أبو رجاء',
    nisbahAndCity: 'البلخي البغلاني',
    birthYear: '149 هـ',
    deathYear: '240 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ الجماعة إلا ابن ماجه',
    teacherIds: ['sufyan-ibn-uyaynah', 'malik-ibn-anas', 'abd-alaziz-aldarawardi'],
    documentedTeachers: ['مالك بن أنس', 'الليث بن سعد', 'سفيان بن عيينة', 'حماد بن زيد', 'الدراوردي'],
    studentIds: [],
    documentedStudents: ['البخاري', 'مسلم', 'أبو داود', 'الترمذي', 'النسائي', 'أحمد بن حنبل'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة ثبت صدوق مأمون.',
        source: 'تقريب التهذيب (رقم 5521)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (11/13)', 'تهذيب الكمال (23/523)']
  },

  'sulayman-ibn-harb': {
    id: 'sulayman-ibn-harb',
    fullName: 'سليمان بن حرب بن بجيل الأزدي الواشحي البصري',
    shortName: 'سليمان بن حرب',
    kunyahAndLaqab: 'أبو أيوب، قاضي مكة',
    nisbahAndCity: 'الأزدي البصري',
    birthYear: '140 هـ',
    deathYear: '224 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري وأبي داود',
    teacherIds: ['hammad-ibn-zayd'],
    documentedTeachers: ['حماد بن زيد', 'شعبة بن الحجاج', 'حماد بن سلمة'],
    studentIds: [],
    documentedStudents: ['البخاري', 'أبو داود', 'الدارمي', 'أحمد بن حنبل'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم وابن حجر',
        statement: 'ثقة إمام حافظ، قيل إنه أحد أركان الحديث بالبصرة.',
        source: 'تقريب التهذيب (رقم 2553)'
      }
    ],
    reliabilityGrade: 'ثقة إمام حافظ',
    biographySources: ['سير أعلام النبلاء (10/330)', 'تهذيب الكمال (11/385)']
  },

  'adam-ibn-abi-iyas': {
    id: 'adam-ibn-abi-iyas',
    fullName: 'آدم بن أبي إياس عبد الرحمن بن محمد الخراساني العسقلاني',
    shortName: 'آدم بن أبي إياس',
    kunyahAndLaqab: 'أبو الحسن',
    nisbahAndCity: 'الخراساني ثم العسقلاني',
    birthYear: '132 هـ',
    deathYear: '220 هـ (بعسقلان)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة — شيوخ البخاري',
    teacherIds: ['shubah-ibn-alhajjaj'],
    documentedTeachers: ['شعبة بن الحجاج', 'ابن أبي ذئب', 'الليث بن سعد', 'ورقاء'],
    studentIds: [],
    documentedStudents: ['البخاري', 'أبو حاتم الرازي', 'الدارمي'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم والنسائي وابن حجر',
        statement: 'ثقة عابد، من أثبت الناس في شعبة.',
        source: 'تقريب التهذيب (رقم 131)'
      }
    ],
    reliabilityGrade: 'ثقة عابد',
    biographySources: ['سير أعلام النبلاء (10/335)', 'تهذيب الكمال (2/299)']
  },

  'ghundar': {
    id: 'ghundar',
    fullName: 'محمد بن جعفر الهذلي البصري المعروف بغندر',
    shortName: 'محمد بن جعفر غندر',
    kunyahAndLaqab: 'أبو عبد الله، غندر',
    nisbahAndCity: 'الهذلي البصري',
    birthYear: 'نحو 110 هـ',
    deathYear: '193 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة — أثبت الناس في شعبة',
    teacherIds: ['shubah-ibn-alhajjaj'],
    documentedTeachers: ['شعبة بن الحجاج (لازمه عشرين سنة)', 'ابن جريج', 'سعيد بن أبي عروبة'],
    studentIds: ['muhammad-ibn-almuthanna'],
    documentedStudents: ['أحمد بن حنبل', 'محمد بن المثنى', 'محمد بن بشار بندار', 'علي بن المديني'],
    jarhWaTadil: [
      {
        scholar: 'ابن مهدي وابن حجر',
        statement: 'ثقة صحيح الكتاب إلا أن فيه غفلة، أصح الناس كتاباً عن شعبة.',
        source: 'تقريب التهذيب (رقم 5782)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت في شعبة',
    biographySources: ['سير أعلام النبلاء (9/98)', 'تهذيب الكمال (24/557)']
  },

  'muhammad-ibn-almuthanna': {
    id: 'muhammad-ibn-almuthanna',
    fullName: 'محمد بن المثنى بن عبيد العنزي البصري الزمن',
    shortName: 'محمد بن المثنى',
    kunyahAndLaqab: 'أبو موسى، الزمن',
    nisbahAndCity: 'العنزي البصري',
    birthYear: '167 هـ',
    deathYear: '252 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ أصحاب الكتب الستة',
    teacherIds: ['ghundar', 'yahya-ibn-said-alqattan'],
    documentedTeachers: ['محمد بن جعفر غندر', 'يحيى بن سعيد القطان', 'عبد الرحمن بن مهدي', 'سفيان بن عيينة'],
    studentIds: [],
    documentedStudents: ['البخاري', 'مسلم', 'أبو داود', 'الترمذي', 'النسائي', 'ابن ماجه'],
    jarhWaTadil: [
      {
        scholar: 'النسائي والخطيب وابن حجر',
        statement: 'ثقة ثبت، روى عنه أصحاب الكتب الستة كلهم.',
        source: 'تقريب التهذيب (رقم 6250)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (12/123)', 'تهذيب الكمال (26/359)']
  },

  'abu-amir-alaqadi': {
    id: 'abu-amir-alaqadi',
    fullName: 'عبد الملك بن عمرو القيسي البصري المعروف بأبي عامر العقدي',
    shortName: 'أبو عامر العقدي',
    kunyahAndLaqab: 'أبو عامر العقدي',
    nisbahAndCity: 'القيسي البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '204 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة',
    teacherIds: ['sulayman-ibn-bilal'],
    documentedTeachers: ['سليمان بن بلال', 'شعبة', 'مالك بن أنس', 'سفيان الثوري'],
    studentIds: ['abdullah-ibn-muhammad-almusnadi'],
    documentedStudents: ['عبد الله بن محمد المسندي', 'أحمد بن حنبل', 'إسحاق بن راهويه', 'محمد بن المثنى'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة.',
        source: 'تقريب التهذيب (رقم 4208)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['سير أعلام النبلاء (9/293)', 'تهذيب الكمال (18/360)']
  },

  'abdullah-ibn-muhammad-almusnadi': {
    id: 'abdullah-ibn-muhammad-almusnadi',
    fullName: 'عبد الله بن محمد بن عبد الله الجعفي البخاري المسندي',
    shortName: 'عبد الله بن محمد المسندي',
    kunyahAndLaqab: 'أبو جعفر، المسندي',
    nisbahAndCity: 'الجعفي البخاري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '229 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري',
    teacherIds: ['abu-amir-alaqadi'],
    documentedTeachers: ['أبو عامر العقدي', 'سفيان بن عيينة', 'عبد الرزاق الصنعاني'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري', 'أبو زرعة الرازي', 'الذهلي'],
    jarhWaTadil: [
      {
        scholar: 'أبو حاتم وابن حجر',
        statement: 'ثقة حافظ، لُقّب بالمسندي لعنايته بالمسند وترك المرسل.',
        source: 'تقريب التهذيب (رقم 3566)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ',
    biographySources: ['سير أعلام النبلاء (10/658)', 'تهذيب الكمال (15/508)']
  },

  'muhammad-ibn-abd-alrahman-altufawi': {
    id: 'muhammad-ibn-abd-alrahman-altufawi',
    fullName: 'محمد بن عبد الرحمن الطفاوي البصري',
    shortName: 'محمد بن عبد الرحمن الطفاوي',
    kunyahAndLaqab: 'أبو المنذر',
    nisbahAndCity: 'الطفاوي البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'نحو 185 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'الطبقة الثامنة',
    teacherIds: ['alamash'],
    documentedTeachers: ['سليمان الأعمش', 'هشام بن عروة', 'أيوب السختياني'],
    studentIds: ['ali-ibn-almadini'],
    documentedStudents: ['علي بن المديني', 'مسدد بن مسرهد', 'عمرو بن علي الفلاس'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين وابن حجر',
        statement: 'صدوق يهم، روى له البخاري حديث «كن في الدنيا كأنك غريب».',
        source: 'تقريب التهذيب (رقم 6090)'
      }
    ],
    reliabilityGrade: 'صدوق (أخرج له البخاري)',
    biographySources: ['تهذيب الكمال (25/637)', 'تقريب التهذيب']
  },

  'ali-ibn-almadini': {
    id: 'ali-ibn-almadini',
    fullName: 'علي بن عبد الله بن جعفر السعدي المعروف بابن المديني',
    shortName: 'علي بن المديني',
    kunyahAndLaqab: 'أبو الحسن، إمام العلل',
    nisbahAndCity: 'السعدي البصري',
    birthYear: '161 هـ',
    deathYear: '234 هـ (بسامراء)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيخ البخاري وإمام العلل',
    teacherIds: ['muhammad-ibn-abd-alrahman-altufawi', 'ismail-ibn-ulayyah'],
    documentedTeachers: ['سفيان بن عيينة', 'يحيى القطان', 'إسماعيل بن علية', 'محمد بن عبد الرحمن الطفاوي'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري (قال: ما استصغرت نفسي عند أحد إلا عند علي بن المديني)', 'أبو داود', 'الذهلي'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة ثبت إمام أعلم أهل عصره بالحديث وعلله.',
        source: 'تقريب التهذيب (رقم 4755)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت إمام في العلل',
    biographySources: ['سير أعلام النبلاء (11/41)', 'تهذيب الكمال (21/5)']
  },

  'habban-ibn-hilal': {
    id: 'habban-ibn-hilal',
    fullName: 'حبان بن هلال الباهلي البصري',
    shortName: 'حبان بن هلال',
    kunyahAndLaqab: 'أبو حبيب',
    nisbahAndCity: 'الباهلي البصري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '216 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة',
    teacherIds: ['aban-ibn-yazid'],
    documentedTeachers: ['أبان بن يزيد العطار', 'شعبة بن الحجاج', 'همام بن يحيى', 'حماد بن سلمة'],
    studentIds: ['ishaq-ibn-mansur'],
    documentedStudents: ['إسحاق بن منصور الكوسج', 'الدارمي', 'أبو خيثمة زهير بن حرب'],
    jarhWaTadil: [
      {
        scholar: 'أحمد وابن معين وابن حجر',
        statement: 'ثقة ثبت، قال أحمد: إليه المنتهى في التثبت بالبصرة.',
        source: 'تقريب التهذيب (رقم 1085)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (10/297)', 'تهذيب الكمال (5/334)']
  },

  'ishaq-ibn-mansur': {
    id: 'ishaq-ibn-mansur',
    fullName: 'إسحاق بن منصور بن بهرام الكوسج المروزي',
    shortName: 'إسحاق بن منصور الكوسج',
    kunyahAndLaqab: 'أبو يعقوب، الكوسج',
    nisbahAndCity: 'المروزي ثم النيسابوري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '251 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة الحادية عشرة — شيوخ البخاري ومسلم والترمذي',
    teacherIds: ['habban-ibn-hilal'],
    documentedTeachers: ['حبان بن هلال', 'أحمد بن حنبل', 'إسحاق بن راهويه', 'عبد الرزاق'],
    studentIds: [],
    documentedStudents: ['البخاري', 'مسلم', 'الترمذي', 'النسائي', 'ابن ماجه'],
    jarhWaTadil: [
      {
        scholar: 'مسلم والنسائي وابن حجر',
        statement: 'ثقة ثبت، قال مسلم: ثقة مأمون.',
        source: 'تقريب التهذيب (رقم 382)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت مأمون',
    biographySources: ['سير أعلام النبلاء (12/258)', 'تهذيب الكمال (2/472)']
  },

  'ubaydullah-ibn-musa': {
    id: 'ubaydullah-ibn-musa',
    fullName: 'عبيد الله بن موسى بن أبي المختار العبسي الكوفي',
    shortName: 'عبيد الله بن موسى',
    kunyahAndLaqab: 'أبو محمد',
    nisbahAndCity: 'العبسي الكوفي',
    birthYear: 'نحو 128 هـ',
    deathYear: '213 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة — شيوخ البخاري',
    teacherIds: ['hanzalah-ibn-abi-sufyan'],
    documentedTeachers: ['حنظلة بن أبي سفيان', 'سفيان الثوري', 'الأعمش', 'إسرائيل بن يونس'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري', 'أحمد بن حنبل', 'يحيى بن معين', 'الدارمي'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين وابن حجر',
        statement: 'ثقة كان يتشيع، احتج به الشيخان.',
        source: 'تقريب التهذيب (رقم 4342)'
      }
    ],
    reliabilityGrade: 'ثقة (احتج به الشيخان)',
    biographySources: ['سير أعلام النبلاء (9/553)', 'تهذيب الكمال (19/164)']
  },

  'muhammad-ibn-abbad': {
    id: 'muhammad-ibn-abbad',
    fullName: 'محمد بن عباد بن الزبرقان المكي',
    shortName: 'محمد بن عباد المكي',
    kunyahAndLaqab: 'أبو عبد الله',
    nisbahAndCity: 'المكي ثم البغدادي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '234 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ مسلم',
    teacherIds: ['sufyan-ibn-uyaynah'],
    documentedTeachers: ['سفيان بن عيينة', 'حاتم بن إسماعيل', 'عبد العزيز الدراوردي'],
    studentIds: [],
    documentedStudents: ['الإمام مسلم', 'أبو زرعة الرازي', 'أبو حاتم الرازي'],
    jarhWaTadil: [
      {
        scholar: 'النسائي وأبو حاتم وابن حجر',
        statement: 'ثقة صدوق.',
        source: 'تقريب التهذيب (رقم 6035)'
      }
    ],
    reliabilityGrade: 'ثقة صدوق',
    biographySources: ['تهذيب الكمال (25/439)', 'تقريب التهذيب']
  },

  'musaddad-ibn-musarhad': {
    id: 'musaddad-ibn-musarhad',
    fullName: 'مسدد بن مسرهد بن مسربل الأسدي البصري',
    shortName: 'مسدد بن مسرهد',
    kunyahAndLaqab: 'أبو الحسن، أول من صنّف المسند بالبصرة',
    nisbahAndCity: 'الأسدي البصري',
    birthYear: 'نحو 150 هـ',
    deathYear: '228 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري وأبي داود',
    teacherIds: ['shubah-ibn-alhajjaj', 'yahya-ibn-said-alqattan'],
    documentedTeachers: ['يحيى بن سعيد القطان', 'حماد بن زيد', 'شعبة', 'أبو عوانة'],
    studentIds: [],
    documentedStudents: ['البخاري', 'أبو داود', 'أبو زرعة', 'أبو حاتم'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة حافظ، قال يحيى بن معين: صدوق.',
        source: 'تقريب التهذيب (رقم 6599)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ',
    biographySources: ['سير أعلام النبلاء (10/591)', 'تهذيب الكمال (27/443)']
  },

  'yahya-ibn-said-alqattan': {
    id: 'yahya-ibn-said-alqattan',
    fullName: 'يحيى بن سعيد بن فروخ القطان التميمي البصري',
    shortName: 'يحيى بن سعيد القطان',
    kunyahAndLaqab: 'أبو سعيد، إمام الجرح والتعديل',
    nisbahAndCity: 'التميمي البصري',
    birthYear: '120 هـ',
    deathYear: '198 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة — إمام النقاد',
    teacherIds: ['husayn-almualim', 'shubah-ibn-alhajjaj'],
    documentedTeachers: ['شعبة بن الحجاج', 'حسين المعلم', 'سفيان الثوري', 'مالك بن أنس'],
    studentIds: ['musaddad-ibn-musarhad', 'muhammad-ibn-almuthanna'],
    documentedStudents: ['أحمد بن حنبل', 'علي بن المديني', 'يحيى بن معين', 'مسدد', 'محمد بن المثنى'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل وابن حجر',
        statement: 'ثقة متقن حافظ إمام قدوة، قال أحمد: ما رأيت بعيني مثل يحيى بن سعيد.',
        source: 'تقريب التهذيب (رقم 7556)'
      }
    ],
    reliabilityGrade: 'ثقة متقن حافظ إمام',
    biographySources: ['سير أعلام النبلاء (9/175)', 'تهذيب الكمال (31/329)']
  },

  'zuhayr-ibn-harb': {
    id: 'zuhayr-ibn-harb',
    fullName: 'زهير بن حرب بن شداد النسائي ثم البغدادي',
    shortName: 'أبو خيثمة زهير بن حرب',
    kunyahAndLaqab: 'أبو خيثمة',
    nisbahAndCity: 'النسائي ثم البغدادي',
    birthYear: '160 هـ',
    deathYear: '234 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري ومسلم',
    teacherIds: ['ismail-ibn-ulayyah'],
    documentedTeachers: ['سفيان بن عيينة', 'إسماعيل بن علية', 'وكيع', 'يحيى القطان'],
    studentIds: [],
    documentedStudents: ['البخاري', 'مسلم (أكثر عنه جداً)', 'أبو داود', 'ابنه أحمد بن أبي خيثمة'],
    jarhWaTadil: [
      {
        scholar: 'ابن معين والنسائي وابن حجر',
        statement: 'ثقة ثبت.',
        source: 'تقريب التهذيب (رقم 2046)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت',
    biographySources: ['سير أعلام النبلاء (11/489)', 'تهذيب الكمال (9/401)']
  },

  'waki-ibn-aljarrah': {
    id: 'waki-ibn-aljarrah',
    fullName: 'وكيع بن الجراح بن مليح الرؤاسي الكوفي',
    shortName: 'وكيع بن الجراح',
    kunyahAndLaqab: 'أبو سفيان، الحافظ العابد',
    nisbahAndCity: 'الرؤاسي الكوفي',
    birthYear: '129 هـ',
    deathYear: '197 هـ (بفيد راجعاً من الحج)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة التاسعة — شيوخ الإمام أحمد وابن أبي شيبة',
    teacherIds: ['sufyan-althawri', 'alamash'],
    documentedTeachers: ['سفيان الثوري', 'الأعمش', 'شعبة', 'هشام بن عروة'],
    studentIds: [],
    documentedStudents: ['أحمد بن حنبل', 'أبو بكر بن أبي شيبة', 'إسحاق بن راهويه', 'يحيى بن معين'],
    jarhWaTadil: [
      {
        scholar: 'أحمد بن حنبل وابن حجر',
        statement: 'ثقة حافظ عابد، ما رأيت أحداً أوعى للعلم منه ولا أحفظ.',
        source: 'تقريب التهذيب (رقم 7414)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ عابد إمام',
    biographySources: ['سير أعلام النبلاء (9/140)', 'تهذيب الكمال (30/462)']
  },

  'qabisah-ibn-uqbah': {
    id: 'qabisah-ibn-uqbah',
    fullName: 'قبيصة بن عقبة بن محمد السوائي الكوفي',
    shortName: 'قبيصة بن عقبة',
    kunyahAndLaqab: 'أبو عامر',
    nisbahAndCity: 'السوائي الكوفي',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: '215 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري',
    teacherIds: ['sufyan-althawri'],
    documentedTeachers: ['سفيان الثوري', 'مسعر بن كدام', 'مالك بن مغول'],
    studentIds: [],
    documentedStudents: ['البخاري', 'أحمد بن حنبل', 'محمد بن يحيى الذهلي', 'أبو زرعة'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'صدوق ربما خالف في حديث سفيان.',
        source: 'تقريب التهذيب (رقم 5514)'
      }
    ],
    reliabilityGrade: 'صدوق (أخرج له البخاري)',
    biographySources: ['سير أعلام النبلاء (10/133)', 'تهذيب الكمال (23/483)']
  },

  'yahya-ibn-yahya-allaythi': {
    id: 'yahya-ibn-yahya-allaythi',
    fullName: 'يحيى بن يحيى بن كثير الليثي الأندلسي القرطبي',
    shortName: 'يحيى بن يحيى الليثي',
    kunyahAndLaqab: 'أبو محمد، راوي الموطأ الأشهر',
    nisbahAndCity: 'المصمودي الأندلسي القرطبي',
    birthYear: '152 هـ',
    deathYear: '234 هـ (بقرطبة)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — رواة الموطأ',
    teacherIds: ['malik-ibn-anas'],
    documentedTeachers: ['الإمام مالك بن أنس', 'الليث بن سعد', 'سفيان بن عيينة', 'ابن وهب'],
    studentIds: [],
    documentedStudents: ['بقي بن مخلد', 'محمد بن وضاح', 'عبيد الله بن يحيى'],
    jarhWaTadil: [
      {
        scholar: 'الذهبي وابن عبد البر',
        statement: 'الإمام الفقيه عاقل الأندلس، وروايته للموطأ هي الأشهر المتداولة.',
        source: 'سير أعلام النبلاء (10/519)'
      }
    ],
    reliabilityGrade: 'ثقة إمام فقيه',
    biographySources: ['سير أعلام النبلاء (10/519)', 'ترتيب المدارك للقاضي عياض']
  },

  'alwalid-ibn-muslim': {
    id: 'alwalid-ibn-muslim',
    fullName: 'الوليد بن مسلم القرشي الدمشقي',
    shortName: 'الوليد بن مسلم',
    kunyahAndLaqab: 'أبو العباس، عالم أهل الشام',
    nisbahAndCity: 'القرشي الدمشقي',
    birthYear: '119 هـ',
    deathYear: '195 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة الثامنة',
    teacherIds: ['alawzai'],
    documentedTeachers: ['الأوزاعي', 'مالك بن أنس', 'سفيان الثوري', 'سعيد بن عبد العزيز'],
    studentIds: ['abdul-rahman-ibn-ibrahim'],
    documentedStudents: ['أحمد بن حنبل', 'إسحاق بن راهويه', 'دحيم عبد الرحمن بن إبراهيم', 'هشام بن عمار'],
    jarhWaTadil: [
      {
        scholar: 'ابن حجر العسقلاني',
        statement: 'ثقة لكنه كثير التدليس والتسوية.',
        source: 'تقريب التهذيب (رقم 7456)'
      }
    ],
    reliabilityGrade: 'ثقة (يُشترط تصريحه بالسماع لتدليس التسوية)',
    biographySources: ['سير أعلام النبلاء (9/211)', 'تهذيب الكمال (31/86)']
  },

  'abdul-rahman-ibn-ibrahim': {
    id: 'abdul-rahman-ibn-ibrahim',
    fullName: 'عبد الرحمن بن إبراهيم بن عمرو القرشي الدمشقي المعروف بدحيم',
    shortName: 'دحيم عبد الرحمن بن إبراهيم',
    kunyahAndLaqab: 'أبو سعيد، دحيم، قاضي فلسطين',
    nisbahAndCity: 'الدمشقي',
    birthYear: '170 هـ',
    deathYear: '245 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة العاشرة — شيوخ البخاري وأبي داود وابن ماجه',
    teacherIds: ['alwalid-ibn-muslim', 'abd-alaziz-aldarawardi'],
    documentedTeachers: ['الوليد بن مسلم', 'سفيان بن عيينة', 'وكيع', 'الدراوردي'],
    studentIds: [],
    documentedStudents: ['البخاري', 'أبو داود', 'النسائي', 'ابن ماجه', 'أبو زرعة الدمشقي'],
    jarhWaTadil: [
      {
        scholar: 'النسائي وأبو حاتم وابن حجر',
        statement: 'ثقة حافظ متقن.',
        source: 'تقريب التهذيب (رقم 3791)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ متقن',
    biographySources: ['سير أعلام النبلاء (11/515)', 'تهذيب الكمال (16/494)']
  },

  'ahmad-ibn-abdullah-aljuybari': {
    id: 'ahmad-ibn-abdullah-aljuybari',
    fullName: 'أحمد بن عبد الله بن خالد الجويباري الشيباني',
    shortName: 'أحمد بن عبد الله الجويباري',
    kunyahAndLaqab: 'أبو علي، الجويباري',
    nisbahAndCity: 'الهروي ثم النيسابوري',
    birthYear: 'لم تتوفر بيانات موثقة',
    deathYear: 'لم تتوفر بيانات موثقة (توفي بعد 240 هـ)',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'الطبقة الحادية عشرة — الضعفاء المتروكون',
    teacherIds: ['alhasan-ibn-atiyyah'],
    documentedTeachers: ['الحسن بن عطية القرشي'],
    studentIds: [],
    documentedStudents: ['أبو بكر بن أبي عاصم (في بعض الروايات المعلولة)'],
    jarhWaTadil: [
      {
        scholar: 'ابن حبان والدارقطني والذهبي',
        statement: 'كذّاب دجّال يضع الحديث، قال ابن عدي: كان يضع الحديث لابن كرّام.',
        source: 'ميزان الاعتدال للذهبي (1/106) ولسان الميزان'
      }
    ],
    reliabilityGrade: 'متروك متهم بالوضع',
    biographySources: ['المجروحين لابن حبان', 'ميزان الاعتدال للذهبي (1/106)', 'لسان الميزان لابن حجر']
  },
  ...FEMALE_AND_EXTENDED_NARRATORS,
  ...SUPPLEMENT_NARRATORS
};
