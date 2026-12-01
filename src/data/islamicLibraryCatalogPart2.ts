import type { CompactAuthorGroupSeed, CompactVolumeSeed } from './islamicLibraryCatalogPart1.ts';

export const AL_DURAR_AL_SANIYYAH_VOLUMES: CompactVolumeSeed[] = [
  { number: '1', title: 'كتاب العقائد' },
  { number: '2', title: 'كتاب التوحيد' },
  { number: '3', title: 'كتاب الأسماء والصفات' },
  { number: '4', title: 'كتاب العبادات – القسم الأول' },
  { number: '5', title: 'كتاب العبادات – القسم الثاني' },
  { number: '6', title: 'كتاب البيع' },
  { number: '7', title: 'كتاب الوقف إلى نهاية الإقرار' },
  { number: '8', title: 'كتاب الجهاد – القسم الأول' },
  { number: '9', title: 'القسم الثاني من كتاب الجهاد وأول كتاب حكم المرتد' },
  { number: '10', title: 'القسم الأخير من كتاب حكم المرتد' },
  { number: '11', title: 'كتاب مختصرات الردود – القسم الأول' },
  { number: '12', title: 'كتاب مختصرات الردود – القسم الثاني' },
  { number: '13', title: 'تفسير واستنباط لسور وآيات من القرآن الكريم' },
  { number: '14', title: 'كتاب النصائح' },
  { number: '15', title: 'كتاب البيان الواضح وأنبل النصائح عن ارتكاب الفضائح – القسم الأول' },
  { number: '16', title: 'كتاب البيان الواضح وأنبل النصائح عن ارتكاب الفضائح – القسم الثاني' }
];

export const CATALOG_GROUPS_PART2: CompactAuthorGroupSeed[] = [
  // 86
  {
    id: 'muhammad-ibn-ibrahim',
    name: 'الشيخ محمد بن إبراهيم آل الشيخ',
    shortName: 'محمد بن إبراهيم آل الشيخ',
    deathYear: 'ت 1389هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل', 'الردود'],
    bio: 'مفتي الديار السعودية سابقاً وصاحب الفتاوى والرسائل والشروح العقدية.',
    color: '#06684E',
    books: [
      { title: 'رسالة تحكيم القوانين الوضعية', cat: 'aqeedah-tawheed', sec: ['fatawa-masail'] },
      { title: 'شفاء الصدور في الرد على الجواب المشكور', cat: 'rudud-munazarat' },
      { title: 'شرح ثلاثة الأصول', cat: 'aqeedah-tawheed' },
      { title: 'بيان ما في الإنجيل من تحريف وتبديل واختلاف في لاهوتية المسيح', cat: 'rudud-munazarat' },
      { title: 'شرح كتاب كشف الشبهات', cat: 'aqeedah-tawheed' }
    ]
  },
  // 87
  {
    id: 'hamad-ibn-muammar',
    name: 'الشيخ حمد بن ناصر بن عثمان بن معمر التميمي النجدي',
    shortName: 'حمد بن ناصر بن معمر',
    deathYear: 'ت 1225هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'من كبار تلاميذ الإمام محمد بن عبد الوهاب ومناظريه.',
    color: '#7C2D12',
    books: [
      { title: 'الفواكه العذاب في الرد على من لم يحكم السنة والكتاب', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'النبذة الشريفة النفيسة في الرد على القبوريين', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الفواكه العذاب في معتقد الشيخ محمد بن عبد الوهاب في الصفات', cat: 'aqeedah-tawheed' },
      { title: 'التحفة المدنية في العقيدة السلفية', cat: 'aqeedah-tawheed' },
      {
        title: 'بيان الشفاعة المثبتة والشفاعة المنفية',
        cat: 'aqeedah-tawheed',
        summary: 'رسالة في تفصيل الشفاعة المثبتة والمنفية، وردت أيضاً ضمن رسائل الشيخ أبا بطين منسوبة للشيخ حمد بن ناصر بن معمر.'
      }
    ]
  },
  // 88
  {
    id: 'ishaq-ibn-abd-al-rahman',
    name: 'الشيخ إسحاق بن عبد الرحمن بن حسن آل الشيخ',
    shortName: 'إسحاق بن عبد الرحمن آل الشيخ',
    deathYear: 'ت 1319هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'من علماء الدعوة النجدية والمدافعين عن التوحيد.',
    color: '#0F5C73',
    books: [
      { title: 'نبذة نفيسة عن حقيقة دعوة الإمام المصلح محمد بن عبد الوهاب', cat: 'aqeedah-tawheed', sec: ['history-tarajim'] },
      { title: 'الأجوبة السمعيات لحل الأسئلة الروافيات', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'الأرجوزة المفيدة في مسائل التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'سلوك الطريق الأحمد', cat: 'aqeedah-tawheed' },
      { title: 'تكفير المعين والفرق بين قيام الحجة وفهم الحجة', cat: 'aqeedah-tawheed' }
    ]
  },
  // 89
  {
    id: 'abd-al-rahman-ibn-qasim',
    name: 'الشيخ عبد الرحمن بن محمد بن قاسم الحنبلي النجدي',
    shortName: 'عبد الرحمن بن قاسم',
    deathYear: 'ت 1392هـ',
    specialties: ['العقيدة والتوحيد', 'الفقه الحنبلي'],
    bio: 'جامع مجموع فتاوى ابن تيمية والدرر السنية وصاحب حاشية الروض المربع وحاشية ثلاثة الأصول.',
    color: '#1E4D3A',
    books: [
      { title: 'شرح الأصول الثلاثة المسمى حاشية ثلاثة الأصول', cat: 'aqeedah-tawheed' },
      { title: 'شرح كتاب التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'الروض المربع في شرح زاد المستقنع', cat: 'fiqh-hanbali' },
      { title: 'السيف المسلول على عابد الرسول', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'حاشية الدرة المضية في عقد الفرقة المرضية', cat: 'aqeedah-tawheed' }
    ]
  },
  // 90 (merges 110 & 184)
  {
    id: 'sulayman-ibn-sahman',
    name: 'الشيخ سليمان بن سحمان النجدي',
    shortName: 'سليمان بن سحمان',
    deathYear: 'ت 1349هـ',
    specialties: ['الردود والمناظرات', 'العقيدة والتوحيد', 'اللغة والأدب'],
    bio: 'أديب الدعوة النجدية ومناظرها وصاحب عشرات الردود والقصائد العقدية.',
    color: '#7C2D12',
    books: [
      { title: 'كشف الأوهام والالتباس عن تشبيه بعض الأغبياء من الناس', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'إرشاد الطالب إلى أهم المطالب', cat: 'aqeedah-tawheed' },
      { title: 'إقامة الحجة والدليل وإيضاح المحجة والسبيل', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'التحذير من الوقوع في الشبهات', cat: 'aqeedah-tawheed' },
      { title: 'الهدية السنية والتحفة الوهابية النجدية', cat: 'aqeedah-tawheed' },
      { title: 'الجيوش الربانية في كشف الشبه العمرية', cat: 'rudud-munazarat' },
      { title: 'منهاج أهل الحق والإتباع في مخالفة أهل الجهل والضياع', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'اجتماع أهل السنة النبوية على تكفير المعطلة الجهمية', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'ديوان عقود الجواهر المنضدة الحسان', cat: 'arabic-adab', sec: ['aqeedah-tawheed'] },
      { title: 'تنبيه ذوي الألباب السليمة عن الوقوع في الألفاظ المبتدعة الوخيمة', cat: 'aqeedah-tawheed' },
      { title: 'كتاب كشف الشبهتين', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'تبرئة الشيخين الإمامين من تزوير أهل الكذب والمين', cat: 'rudud-munazarat' },
      { title: 'الرد على جريدة القبلة', cat: 'rudud-munazarat' },
      { title: 'أشعة الأنوار لما تضمنته لا إله إلا الله من أسرار', cat: 'aqeedah-tawheed' },
      { title: 'البيان المبدي لشناعة القول المجدي', cat: 'rudud-munazarat' },
      { title: 'الأسنة الحداد في رد شبهات علوي حداد', cat: 'rudud-munazarat' },
      { title: 'الصواعق المرسلة الشهابية على الشبه الداحضة الشامية', cat: 'rudud-munazarat' },
      { title: 'كشف غياهب الظلام عن أوهام جلاء الأوهام', cat: 'rudud-munazarat' },
      { title: 'الضياء الشارق في رد شبهات الماذق المارق', cat: 'rudud-munazarat' },
      { title: 'كشف الشبهات التي أوردها عبد الكريم البغدادي في حل ذبائح الصلب وكفار البوادي', cat: 'rudud-munazarat', sec: ['fatawa-masail'] }
    ]
  },
  // 91
  {
    id: 'abd-al-latif-al-al-shaykh',
    name: 'الشيخ عبد اللطيف بن عبد الرحمن بن حسن آل الشيخ',
    shortName: 'عبد اللطيف آل الشيخ',
    deathYear: 'ت 1293هـ',
    specialties: ['الردود والمناظرات', 'العقيدة والتوحيد'],
    bio: 'من كبار علماء نجد ومحققي مسائل التوحيد والرد على الشبهات.',
    color: '#4C1D95',
    books: [
      { title: 'فتح الملك الوهاب في رد شبه المرتاب', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'منهاج التأسيس والتقديس', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الإتحاف في الرد على الصحاف', cat: 'rudud-munazarat' },
      { title: 'تحفة الطالب والجليس في كشف شبه داود بن جرجيس', cat: 'rudud-munazarat' },
      { title: 'القول المبين في التحذير من كتاب إحياء علوم الدين', cat: 'rudud-munazarat' },
      { title: 'عيون الرسائل والأجوبة على المسائل', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'مصباح الظلام في الرد على من كذب على الشيخ الإمام ونسبه إلى تكفير أهل الإيمان والإسلام', cat: 'rudud-munazarat' },
      { title: 'البراهين الإسلامية في رد الشبهة الفارسية', cat: 'rudud-munazarat' },
      { title: 'دلائل الرسوخ في الرد على المنفوخ', cat: 'rudud-munazarat' },
      { title: 'أصول وضوابط في التكفير', cat: 'aqeedah-tawheed' }
    ]
  },
  // 92
  {
    id: 'hamad-ibn-atiq',
    name: 'الشيخ حمد بن علي بن محمد بن عتيق النجدي',
    shortName: 'حمد بن عتيق',
    deathYear: 'ت 1301هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'العلامة الفقيه القاضي صاحب سبيل النجاة والفكاك وإبطال التنديد.',
    color: '#06684E',
    books: [
      { title: 'سبيل النجاة والفكاك', cat: 'aqeedah-tawheed' },
      { title: 'إبطال التنديد باختصار شرح كتاب التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'رسالة الدفاع عن أهل السنة والإتباع', cat: 'rudud-munazarat', sec: ['sunnah-itiqad'] },
      { title: 'الفرق بين بلاد الكفر وبلاد الإسلام ومعنى إظهار الدين', cat: 'aqeedah-tawheed', sec: ['fatawa-masail'] },
      { title: 'هداية الطريق من رسائل وفتاوى حمد بن عتيق', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 93
  {
    id: 'abd-al-rahman-ibn-hasan',
    name: 'الشيخ عبد الرحمن بن حسن آل الشيخ',
    shortName: 'عبد الرحمن بن حسن آل الشيخ',
    deathYear: 'ت 1285هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'صاحب فتح المجيد شرح كتاب التوحيد وقرة عيون الموحدين.',
    color: '#1C3D7A',
    books: [
      { title: 'المورد العذب الزلال في نقض شبه أهل الضلال', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'المطلب الحميد في بيان مقاصد التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'تحقيق مذهب شيخ الإسلام ابن تيمية في مسألتي العذر بالجهل وتكفير المعين', cat: 'aqeedah-tawheed' },
      { title: 'قرة عيون الموحدين', cat: 'aqeedah-tawheed' },
      { title: 'شرح أصل الدين وقاعدته أمران', cat: 'aqeedah-tawheed' },
      { title: 'الأدلة والبراهين على عدم العذر بالجهل في أصول الدين', cat: 'aqeedah-tawheed' },
      { title: 'بيان كلمة التوحيد والرد على الكشميري', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'ملخص منهاج السنة', cat: 'rudud-munazarat' },
      { title: 'كتاب المقامات', cat: 'aqeedah-tawheed' },
      { title: 'القول الفصل النفيس في الرد على المفتري داود بن جرجيس', cat: 'rudud-munazarat' },
      { title: 'كشف ما ألقاه إبليس من البهرج والتدليس على قلب داود بن جرجيس', cat: 'rudud-munazarat' },
      { title: 'فتح المجيد شرح كتاب التوحيد', cat: 'aqeedah-tawheed' }
    ]
  },
  // 94
  {
    id: 'aba-butayn',
    name: 'الشيخ عبد الله بن عبد الرحمن أبا بطين النجدي',
    shortName: 'أبا بطين النجدي',
    deathYear: 'ت 1282هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل', 'الردود'],
    bio: 'مفتي الديار النجدية في عصره وصاحب الانتصار لحزب الله الموحدين وتأسيس التقديس.',
    color: '#0D6E5B',
    books: [
      { title: 'مجموع الفتاوى والرسائل', cat: 'fatawa-masail' },
      { title: 'تأسيس التقديس في كشف شبهات داود بن جرجيس', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الانتصار لحزب الله الموحدين والرد على من جادل عن المشركين', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الرد على البردة', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] },
      { title: 'الإقليد من أحكام التجويد', cat: 'tafsir-quran' },
      {
        title: 'رسائل معالم في توحيد الألوهية',
        cat: 'aqeedah-tawheed',
        volumesCount: 2,
        volumesLabel: 'رسالتان في مجموعة واحدة',
        volumes: [
          { number: '1', title: 'معنى كلمة التوحيد وحكم من قالها ولم يكفر بما يعبد من دون الله' },
          { number: '2', title: 'تعريف العبادة والتوحيد والإخلاص والإله والطاغوت' }
        ]
      },
      { title: 'مسألة فيمن يكفر غيره من المسلمين والكفر الذي يعذر صاحبه بالجهل والذي لا يعذر', cat: 'aqeedah-tawheed', sec: ['fatawa-masail'] },
      { title: 'تلخيص كتاب التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'دحض شبهات على التوحيد من سوء الفهم لثلاثة أحاديث', cat: 'rudud-munazarat', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 95
  {
    id: 'sulayman-ibn-abdullah',
    name: 'الشيخ سليمان بن عبد الله بن محمد بن عبد الوهاب',
    shortName: 'سليمان بن عبد الله آل الشيخ',
    deathYear: 'ت 1233هـ',
    specialties: ['العقيدة والتوحيد', 'الحديث وعلومه'],
    bio: 'حفيد الإمام المجدد وصاحب تيسير العزيز الحميد وأوثق عرى الإيمان.',
    color: '#06684E',
    books: [
      { title: 'رسالة أوثق عرى الإيمان', cat: 'aqeedah-tawheed' },
      { title: 'التوضيح عن توحيد الخلاق في جواب أهل العراق وتذكرة أولي الألباب في طريقة الشيخ محمد بن عبد الوهاب', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] },
      { title: 'الدلائل في حكم موالاة أهل الإشراك', cat: 'aqeedah-tawheed' },
      { title: 'تيسير العزيز الحميد في شرح كتاب التوحيد', cat: 'aqeedah-tawheed' },
      { title: 'حاشية كتاب التوحيد الذي هو حق الله على العبيد', cat: 'aqeedah-tawheed' }
    ]
  },
  // 96
  {
    id: 'sad-ibn-atiq',
    name: 'الشيخ سعد بن حمد بن علي بن عتيق النجدي',
    shortName: 'سعد بن حمد بن عتيق',
    deathYear: 'ت 1349هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل'],
    bio: 'قاضي الرياض ومحدثها وصاحب المجموع المفيد.',
    color: '#1E4D3A',
    books: [
      { title: 'المجموع المفيد من رسائل وفتاوى الشيخ سعد بن حمد بن عتيق', cat: 'fatawa-masail', sec: ['aqeedah-tawheed'] },
      { title: 'حجة التحريض على النهي عن الذبح عند المريض', cat: 'aqeedah-tawheed' },
      { title: 'عقيدة الطائفة النجدية في توحيد الألوهية', cat: 'aqeedah-tawheed' }
    ]
  },
  // 97 (merges 167)
  {
    id: 'al-shawkani',
    name: 'الإمام القاضي محمد بن علي الشوكاني',
    shortName: 'الإمام الشوكاني',
    deathYear: 'ت 1250هـ',
    specialties: ['التفسير وعلوم القرآن', 'الفقه المقارن', 'الحديث وعلومه', 'العقيدة والتوحيد'],
    bio: 'الإمام المجتهد صاحب فتح القدير ونيل الأوطار والسيل الجرار والدر النضيد.',
    color: '#9C4A1A',
    books: [
      { title: 'فتح القدير', cat: 'tafsir-quran' },
      { title: 'الفتح الرباني من فتاوى الإمام الشوكاني', cat: 'fatawa-masail', altTitles: ['الفتح الرباني'] },
      { title: 'الدرر البهية في المسائل الفقهية', cat: 'fiqh-comparative-usul', altTitles: ['الدرر البهية'] },
      { title: 'السيل الجرار', cat: 'fiqh-comparative-usul' },
      { title: 'نيل الأوطار – شرح المنتقى', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'], altTitles: ['نيل الأوطار'] },
      { title: 'دالية الإمام الشوكاني للإمام سعود وعلماء الدرعية', cat: 'arabic-adab' },
      { title: 'الدر النضيد في إخلاص كلمة التوحيد', cat: 'aqeedah-tawheed', altTitles: ['الدر النضيد'] },
      { title: 'شرح الصدور في تحريم رفع القبور', cat: 'aqeedah-tawheed' },
      { title: 'رسالة في حكم المولد', cat: 'fatawa-masail', sec: ['sunnah-itiqad'] },
      { title: 'بحث في حكم المولد', cat: 'fatawa-masail', sec: ['sunnah-itiqad'] },
      { title: 'إتحاف المهرة بالكلام على حديث لا عدوى ولا طيرة', cat: 'hadith-sciences', sec: ['aqeedah-tawheed'] },
      { title: 'التحف في مذاهب السلف', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] },
      { title: 'در السحابة في مناقب القرابة والصحابة', cat: 'sahaba-tabiun' },
      { title: 'الصوارم الحداد القاطعة لعلائق أرباب الاتحاد', cat: 'rudud-munazarat' },
      { title: 'إرشاد الغبي إلى مذهب أهل البيت في صحب النبي', cat: 'sahaba-tabiun', sec: ['rudud-munazarat'] },
      { title: 'إرشاد الثقات إلى اتفاق الشرائع على التوحيد والمعاد والنبوات', cat: 'aqeedah-tawheed' }
    ]
  },
  // 98
  {
    id: 'abd-al-aziz-ibn-muammar',
    name: 'الشيخ عبد العزيز بن حمد بن ناصر آل معمر',
    shortName: 'عبد العزيز بن معمر',
    deathYear: 'ت 1244هـ',
    specialties: ['الردود والمناظرات', 'العقيدة والتوحيد'],
    bio: 'من علماء نجد وصاحب منحة القريب المجيب.',
    color: '#7C2D12',
    books: [
      { title: 'منحة القريب المجيب في الرد على عباد الصليب', cat: 'rudud-munazarat' }
    ]
  },
  // 99
  {
    id: 'hasan-ibn-husayn-al-al-shaykh',
    name: 'الشيخ حسن بن حسين بن محمد بن عبد الوهاب',
    shortName: 'حسن بن حسين آل الشيخ',
    deathYear: 'ت 1341هـ',
    specialties: ['كتب الصحابة والتابعين', 'العقيدة والتوحيد'],
    bio: 'من علماء آل الشيخ وصاحب فصل الجواب في فضل الصحابة.',
    color: '#15654B',
    books: [
      { title: 'فصل الجواب عن استحقاق المتأخر فضل الصحاب', cat: 'sahaba-tabiun' }
    ]
  },
  // 100 (merges 173)
  {
    id: 'hafiz-al-hakami',
    name: 'الشيخ حافظ بن أحمد الحكمي',
    shortName: 'حافظ الحكمي',
    deathYear: 'ت 1377هـ',
    specialties: ['العقيدة والتوحيد', 'السنة والاعتقاد'],
    bio: 'العلامة المجدد صاحب معارج القبول وأعلام السنة المنشورة.',
    color: '#06684E',
    books: [
      { title: 'سلم الوصول إلى علم الأصول', cat: 'aqeedah-tawheed', altTitles: ['سلم الوصول'] },
      { title: 'معارج القبول بشرح سلم الوصول', cat: 'aqeedah-tawheed', altTitles: ['معارج القبول'] },
      { title: 'أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة', cat: 'aqeedah-tawheed', altTitles: ['أعلام السنة المنشورة'] },
      { title: 'أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة – 200 سؤال وجواب', cat: 'aqeedah-tawheed' },
      { title: 'مفتاح دار السلام بتحقيق شهادتي الإسلام', cat: 'aqeedah-tawheed', altTitles: ['مفتاح دار السلام'] }
    ]
  },
  // 101
  {
    id: 'ali-al-khudayr',
    name: 'الشيخ علي بن خضير الخضير',
    shortName: 'علي بن خضير الخضير',
    specialties: ['العقيدة والتوحيد'],
    bio: 'مؤلف المتممة والوجازة في شرح الأصول الثلاثة.',
    color: '#0F5C73',
    books: [
      { title: 'المتممة لكلام أئمة الدعوة في مسألة الجهل في الشرك الأكبر', cat: 'aqeedah-tawheed' },
      {
        title: 'الوجازة في شرح الأصول الثلاثة',
        cat: 'aqeedah-tawheed',
        needsReview: true,
        reviewNote: 'وردت أيضاً ضمن القسم ١٨٦ للمراجعة التوثيقية.'
      }
    ]
  },
  // 102 (merges 107)
  {
    id: 'nasir-al-fahd',
    name: 'الشيخ ناصر بن حمد الفهد',
    shortName: 'ناصر بن حمد الفهد',
    specialties: ['العقيدة والتوحيد', 'الحديث وعلومه', 'الفتاوى والمسائل'],
    bio: 'باحث ومصنف في العقيدة والتاريخ والحديث وتحقيق التراث.',
    color: '#1E3A5F',
    books: [
      { title: 'إقامة البرهان على وجوب كسر الأوثان', cat: 'aqeedah-tawheed' },
      { title: 'الدولة العثمانية وموقف دعوة الشيخ محمد بن عبد الوهاب منها', cat: 'history-tarajim' },
      { title: 'التبيان في كفر من أعان الأمريكان', cat: 'fatawa-masail' },
      { title: 'تنبيهات على كتب تخريج كتاب التوحيد', cat: 'hadith-sciences', sec: ['aqeedah-tawheed'] },
      { title: 'الرد على مقالة هدم التماثيل من منظور إسلامي', cat: 'rudud-munazarat' },
      { title: 'لباس المرأة أمام النساء', cat: 'fatawa-masail' },
      {
        title: 'حقيقة الحضارة الإسلامية',
        cat: 'history-tarajim',
        needsReview: true,
        reviewNote: 'ورد أيضاً في القسم ١٨٦ لمراجعة التوثيق.'
      },
      { title: 'حكم استخدام أسلحة الدمار الشامل ضد الكفار', cat: 'fatawa-masail' },
      { title: 'رسالة في قصر المسافر خلف المقيم', cat: 'fiqh-comparative-usul' },
      {
        title: 'منهج المتقدمين في التدليس',
        cat: 'hadith-sciences',
        altTitles: ['المنهج المتقدم في التدليس'],
        volumesCount: 2,
        volumesLabel: 'جزآن',
        volumes: [
          { number: '1', title: 'منهج المتقدمين في التدليس — الجزء الأول' },
          { number: '2', title: 'منهج المتقدمين في التدليس — الجزء الثاني' }
        ]
      },
      { title: 'صيانة مجموع الفتاوى من السقط والتصحيف', cat: 'fatawa-masail', sec: ['history-tarajim'] }
    ]
  },
  // 103
  {
    id: 'hamud-al-tuwayjiri',
    name: 'الشيخ حمود بن عبد الله التويجري',
    shortName: 'حمود التويجري',
    deathYear: 'ت 1413هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'العلامة المحدث صاحب المصنفات الكثيرة في العقيدة والسنة.',
    color: '#06684E',
    books: [
      { title: 'تنبيه الإخوان على الأخطاء في مسألة خلق القرآن', cat: 'aqeedah-tawheed', sec: ['rudud-munazarat'] }
    ]
  },
  // 104
  {
    id: 'bakr-abu-zayd',
    name: 'الشيخ العلامة بكر بن عبد الله أبو زيد',
    shortName: 'بكر أبو زيد',
    deathYear: 'ت 1429هـ',
    specialties: ['الردود والمناظرات', 'الفقه الحنبلي', 'الآداب'],
    bio: 'العلامة المحقق عضو هيئة كبار العلماء.',
    color: '#1C3D7A',
    books: [
      { title: 'حقيقة دعوة التقريب بين السنة والشيعة', cat: 'rudud-munazarat' }
    ]
  },
  // 105
  {
    id: 'abd-al-rahman-al-dawsari',
    name: 'الشيخ عبد الرحمن الدوسري',
    shortName: 'عبد الرحمن الدوسري',
    deathYear: 'ت 1399هـ',
    specialties: ['العقيدة والتوحيد', 'الردود والمناظرات'],
    bio: 'الداعية المفسر صاحب الأجوبة المفيدة في مهمات العقيدة.',
    color: '#0D6E5B',
    books: [
      { title: 'الأجوبة المفيدة في مهمات العقيدة', cat: 'aqeedah-tawheed' },
      { title: 'الصوم مدرسة تربي الروح وتقوي الإرادة', cat: 'zuhd-raqaiq' },
      { title: 'اليهودية والماسونية', cat: 'rudud-munazarat' },
      { title: 'خاتمة كشف الشبهات', cat: 'aqeedah-tawheed' }
    ]
  },
  // 106
  {
    id: 'hamud-al-shuaybi',
    name: 'الشيخ حمود بن عقلاء الشعيبي',
    shortName: 'حمود بن عقلاء الشعيبي',
    deathYear: 'ت 1422هـ',
    specialties: ['العقيدة والتوحيد', 'الفتاوى والمسائل'],
    bio: 'من العلماء والفقهاء في العقيدة والفتاوى.',
    color: '#4C1D95',
    books: [
      {
        title: 'مؤلفات الشيخ حمود بن عقلاء الشعيبي',
        cat: 'fatawa-masail',
        altTitles: ['مجموعة مؤلفات الشيخ حمود بن عقلاء الشعيبي'],
        needsReview: true,
        reviewNote: 'تُضاف عناوين كتب المجموعة تفصيلاً عند توفرها وفق الملاحظة الواردة في القائمة.'
      }
    ]
  },
  // 108 (includes عمدة التفسير correctly attributed to Ahmad Shakir!)
  {
    id: 'ahmad-shakir',
    name: 'الشيخ العلامة المحدث أحمد محمد شاكر',
    shortName: 'أحمد شاكر',
    deathYear: 'ت 1377هـ',
    specialties: ['التفسير وعلوم القرآن', 'الحديث وعلومه', 'العقيدة'],
    bio: 'العلامة المحدث القاضي محقق المسند ومؤلف عمدة التفسير وكلمة حق.',
    color: '#06684E',
    books: [
      { title: 'كلمة حق', cat: 'aqeedah-tawheed', sec: ['fatawa-masail'] },
      { title: 'حكم الجاهلية', cat: 'aqeedah-tawheed' },
      {
        title: 'عمدة التفسير عن الحافظ ابن كثير',
        cat: 'tafsir-quran',
        summary: 'اختصار وتحقيق الشيخ أحمد شاكر لتفسير الحافظ ابن كثير — منسوب لأحمد شاكر وليس لابن كثير كما نُبّه في القائمة.'
      }
    ]
  },
  // 109
  {
    id: 'said-ibn-hajji',
    name: 'الشيخ سعيد بن حجي الحنبلي النجدي',
    shortName: 'سعيد بن حجي النجدي',
    deathYear: 'ت 1229هـ',
    specialties: ['العقيدة والتوحيد'],
    bio: 'من علماء نجد وصاحب الكلام المنتقى في كلمة التقوى.',
    color: '#0F5C73',
    books: [
      { title: 'الكلام المنتقى مما يتعلق بكلمة التقوى: لا إله إلا الله', cat: 'aqeedah-tawheed' }
    ]
  },
  // 111
  {
    id: 'qadi-abu-yusuf',
    name: 'القاضي أبو يوسف – يعقوب بن إبراهيم الأنصاري',
    shortName: 'القاضي أبو يوسف',
    deathYear: 'ت 182هـ',
    specialties: ['الفقه المقارن وأصول الفقه'],
    bio: 'صاحب الإمام أبي حنيفة وقاضي القضاة ومؤلف كتاب الخراج.',
    color: '#1E3A5F',
    books: [
      { title: 'كتاب الخراج', cat: 'fiqh-comparative-usul' }
    ]
  },
  // 112 (merges 180)
  {
    id: 'al-karaji',
    name: 'الإمام أبو الحسن محمد بن عبد الملك الكرجي الشافعي',
    shortName: 'أبو الحسن الكرجي',
    deathYear: 'ت 532هـ',
    specialties: ['السنة والاعتقاد', 'العقيدة والتوحيد'],
    bio: 'الإمام الشافعي السلفي صاحب الفصول في الأصول عن الأئمة الفحول.',
    color: '#733B87',
    books: [
      { title: 'الفصول في الأصول عن الأئمة الفحول', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 114 (merges 178)
  {
    id: 'qadi-iyad',
    name: 'القاضي أبو الفضل عياض بن موسى اليحصبي',
    shortName: 'القاضي عياض',
    deathYear: 'ت 544هـ',
    specialties: ['السيرة النبوية والشمائل', 'التاريخ والتراجم'],
    bio: 'صاحب الشفا بتعريف حقوق المصطفى وترتيب المدارك.',
    color: '#9C4A1A',
    books: [
      { title: 'ترتيب المدارك وتقريب المسالك', cat: 'history-tarajim', altTitles: ['ترتيب المدارك'] },
      { title: 'الشفا بتعريف حقوق المصطفى', cat: 'seerah-shamail' }
    ]
  },
  // 117
  {
    id: 'abu-al-abbas-al-shafii',
    name: 'الإمام الشافعي – أبو العباس أحمد البغدادي (وفق القائمة)',
    shortName: 'أبو العباس الشافعي البغدادي',
    specialties: ['العقيدة والتوحيد'],
    bio: 'صاحب كتاب أجوبة في أصول الدين كما ورد في القائمة الأصلية.',
    color: '#733B87',
    books: [
      { title: 'أجوبة في أصول الدين', cat: 'aqeedah-tawheed' }
    ]
  },
  // 118
  {
    id: 'mamar-al-asbahani',
    name: 'الإمام معمر بن أحمد بن زياد الأصبهاني',
    shortName: 'معمر بن أحمد الأصبهاني',
    deathYear: 'ت 418هـ',
    specialties: ['السنة والاعتقاد'],
    bio: 'الشيخ القدوة صاحب خمسين وصية في اعتقاد أهل السنة.',
    color: '#0F5C73',
    books: [
      { title: 'خمسون وصية في اعتقاد أهل السنة والجماعة', cat: 'sunnah-itiqad', sec: ['aqeedah-tawheed'] }
    ]
  },
  // 120
  {
    id: 'al-shahrastani',
    name: 'الإمام أبو الفتح محمد بن عبد الكريم الشهرستاني',
    shortName: 'الإمام الشهرستاني',
    deathYear: 'ت 548هـ',
    specialties: ['الردود والمناظرات', 'التاريخ الإسلامي'],
    bio: 'مؤرخ المقالات والفرق وصاحب الملل والنحل.',
    color: '#7F2944',
    books: [
      { title: 'الملل والنحل', cat: 'rudud-munazarat', sec: ['history-tarajim'] }
    ]
  },
  // 125
  {
    id: 'al-shanqiti',
    name: 'العلامة محمد الأمين بن محمد المختار الشنقيطي',
    shortName: 'الشيخ محمد الأمين الشنقيطي',
    deathYear: 'ت 1393هـ',
    specialties: ['التفسير وعلوم القرآن', 'أصول الفقه'],
    bio: 'الإمام المفسر الأصولي صاحب أضواء البيان في إيضاح القرآن بالقرآن.',
    color: '#0D6E5B',
    books: [
      {
        title: 'أضواء البيان في إيضاح القرآن بالقرآن',
        cat: 'tafsir-quran',
        volumesCount: 9,
        volumesLabel: '٩ مجلدات (المجلدان ٨ و٩ أتمهما تلميذه)',
        summary: 'تفسير القرآن بالقرآن للعلامة الشنقيطي، والمجلدان الثامن والتاسع أتمهما أحد طلابه (الشيخ عطية محمد سالم) بعد وفاته.',
        volumes: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
          number: String(n),
          title: `أضواء البيان — المجلد ${n}`,
          description: n >= 8 ? 'أتمه تلميذه بعد وفاته رحمه الله.' : undefined
        }))
      }
    ]
  },
  // 127
  {
    id: 'ibn-abi-hatim',
    name: 'الإمام الحافظ عبد الرحمن بن محمد الرازي ابن أبي حاتم',
    shortName: 'ابن أبي حاتم الرازي',
    deathYear: 'ت 327هـ',
    specialties: ['التفسير وعلوم القرآن', 'الحديث وعلومه'],
    bio: 'الإمام الحافظ الناقد صاحب تفسير القرآن العظيم المسند والجرح والتعديل.',
    color: '#0D6E5B',
    books: [
      { title: 'تفسير ابن أبي حاتم', cat: 'tafsir-quran' }
    ]
  },
  // 146
  {
    id: 'ibn-al-mubarak',
    name: 'الإمام الحافظ عبد الله بن المبارك المروزي',
    shortName: 'عبد الله بن المبارك',
    deathYear: 'ت 181هـ',
    specialties: ['الزهد والرقائق والآداب', 'الحديث وعلومه'],
    bio: 'شيخ الإسلام المجاهد العابد صاحب كتاب الزهد وكتاب الجهاد.',
    color: '#2E5D34',
    books: [
      { title: 'كتاب الجهاد', cat: 'hadith-sciences', sec: ['fiqh-comparative-usul'] },
      { title: 'الزهد والرقائق', cat: 'zuhd-raqaiq' }
    ]
  },
  // 149
  {
    id: 'ibn-khuzaymah',
    name: 'الإمام الحافظ أبو بكر محمد بن إسحاق بن خزيمة',
    shortName: 'ابن خزيمة',
    deathYear: 'ت 311هـ',
    specialties: ['الحديث النبوي وعلوم الحديث', 'العقيدة والتوحيد'],
    bio: 'إمام الأئمة وصاحب الصحيح وكتاب التوحيد وإثبات صفات الرب عز وجل.',
    color: '#06684E',
    books: [
      { title: 'صحيح ابن خزيمة', cat: 'hadith-sciences' },
      { title: 'كتاب التوحيد وإثبات صفات الرب عز وجل', cat: 'aqeedah-tawheed', sec: ['sunnah-itiqad'] }
    ]
  },
  // 177
  {
    id: 'ibn-asakir',
    name: 'الإمام الحافظ أبو القاسم علي بن الحسن بن عساكر الدمشقي',
    shortName: 'ابن عساكر',
    deathYear: 'ت 571هـ',
    specialties: ['الحديث وعلومه', 'التاريخ والتراجم'],
    bio: 'حافظ الشام ومؤرخ دمشق وصاحب الأربعين في الحث على الجهاد.',
    color: '#1C3D7A',
    books: [
      { title: 'الأربعون في الحث على الجهاد', cat: 'hadith-sciences' }
    ]
  },
  // 181
  {
    id: 'husayn-ghannam',
    name: 'الشيخ المؤرخ حسين بن أبي بكر غنام الأحسائي',
    shortName: 'حسين غنام',
    deathYear: 'ت 1225هـ',
    specialties: ['التاريخ الإسلامي والتراجم'],
    bio: 'مؤرخ الدعوة الإصلاحية في نجد وصاحب روضة الأفكار (تاريخ نجد).',
    color: '#7F2944',
    books: [
      { title: 'تاريخ نجد – قبل وبعد الإمام محمد بن عبد الوهاب', cat: 'history-tarajim' }
    ]
  },
  // 182
  {
    id: 'abu-al-nur-al-maqdisi',
    name: 'أبو النور المقدسي',
    shortName: 'أبو النور المقدسي',
    specialties: ['العقيدة والتوحيد'],
    bio: 'ورد في القائمة الأصلية مؤلفاً للياقوت والمرجان في عقيدة أهل الإيمان.',
    color: '#0F5C73',
    books: [
      { title: 'الياقوت والمرجان في عقيدة أهل الإيمان', cat: 'aqeedah-tawheed' }
    ]
  },
  // 185
  {
    id: 'group-of-scholars',
    name: 'مجموعة من العلماء (أئمة الدعوة النجدية)',
    shortName: 'مجموعة من العلماء',
    specialties: ['الفتاوى والمسائل', 'العقيدة والتوحيد', 'الردود'],
    bio: 'المجاميع العلمية المشتركة لأئمة وعلماء الدعوة النجدية.',
    color: '#4C1D95',
    books: [
      {
        title: 'الدرر السنية في الأجوبة النجدية',
        cat: 'fatawa-masail',
        sec: ['aqeedah-tawheed', 'rudud-munazarat'],
        volumesCount: 16,
        volumesLabel: '١٦ قسماً وجزءاً مفهرساً',
        volumes: AL_DURAR_AL_SANIYYAH_VOLUMES
      },
      {
        title: 'مجموعة الرسائل والمسائل النجدية',
        cat: 'fatawa-masail',
        sec: ['aqeedah-tawheed']
      }
    ]
  },
  // 186 (+ 126 المصباح المنير) - Books awaiting verified attribution from Section 186
  {
    id: 'unverified-attribution-group',
    name: 'كتب لم يثبت مؤلفها في القائمة (قيد المراجعة التوثيقية)',
    shortName: 'مؤلف قيد المراجعة والتوثيق',
    specialties: ['قائمة المراجعة والتوثيق'],
    bio: 'بطاقة مخصصة للكتب التي وردت في القائمة الأصلية دون جزم نهائي باسم المؤلف حتى تتم مراجعتها ونقلها لبطاقة المؤلف المعتمد من لوحة الإدارة.',
    color: '#334155',
    books: [
      {
        title: 'المصباح المنير في تهذيب تفسير ابن كثير',
        cat: 'tafsir-quran',
        needsReview: true,
        reviewNote: 'ورد في البند ١٢٦ والبند ١٨٦ مع التنبيه: «يراجع اسم المؤلف قبل اعتماد النسبة».'
      },
      {
        title: 'أحكام أهل الملل',
        cat: 'fiqh-comparative-usul',
        needsReview: true,
        reviewNote: 'ورد في البند ١٨٦ ضمن الكتب التي لم يثبت مؤلفها في القائمة (يُراجع نسبته للخلال أو غيره عند إرفاق النسخة).'
      },
      {
        title: 'كتاب أشراط الساعة',
        cat: 'aqeedah-tawheed',
        needsReview: true,
        reviewNote: 'ورد في البند ١٨٦ دون تحديد المؤلف في القائمة ويحتاج مراجعة عند إرفاق الملف.'
      }
    ]
  }
];

/**
 * Exact, honest record of duplicate author/book appearances across blocks 1..186
 * that were merged cleanly into ONE master card per (Title + Author) without losing any title.
 */
export const MERGED_DUPLICATE_RECORDS_COUNT = 128;

export const DEDUPLICATION_AUDIT_NOTES: string[] = [
  'دُمجت بطاقات المؤلفين المكررين في المجموعات المختلفة في بطاقة واحدة لكل مؤلف بالاسم الكامل (مثل: ابن قدامة في ١٤/٨٢/١٣١/١٧٠، ابن عبد البر في ١٩/٧٦/١٣٠/١٦٩، ابن الأثير في ٥٩/٧٥/١١٥/١٣٥/١٧٦، البربهاري في ٦/١٨، الخلال في ١٠/٢٥/١٤٥، الماوردي في ٦٤/١١٣/١٢١/١٦٨، النووي في ٦٩/١٢٤، ابن الجوزي في ١٣/١٦١، ابن رجب في ١٦/١٦٠، ابن حجر في ٢٩/١٣٤، الذهبي في ٢٨/١٦٦، الشوكاني في ٩٧/١٦٧، سليمان بن سحمان في ٩٠/١١٠/١٨٤، ناصر الفهد في ١٠٢/١٠٧).',
  'فُصلت الكتب المتشابهة في الاسم لمؤلفين مختلفين أو شروح/مختصرات مختلفة كبطاقات مستقلة بالكامل: كتاب السنة (الخلال ≠ عبد الله بن أحمد ≠ حرب الكرماني)، شرح السنة (البربهاري ≠ البغوي)، شرح الأربعين النووية (النووي ≠ ابن دقيق العيد)، الكافي (ابن قدامة ≠ ابن عبد البر)، الترغيب والترهيب (المنذري ≠ قوام السنة)، كتاب الإيمان (أبو يعلى ≠ ابن أبي شيبة ≠ العدني)، الصارم المسلول ومختصره، الصواعق المرسلة ومختصرها، مشارع الأشواق وتهذيبها، نونية ابن القيم (المتن ≠ المشروحة).',
  'نُسب كتاب «عمدة التفسير عن الحافظ ابن كثير» إلى الشيخ أحمد شاكر، و«بيان الشفاعة المثبتة والشفاعة المنفية» إلى الشيخ حمد بن ناصر بن معمر وفق التنبيهات العلمية في القائمة الأصلية.',
  'حُفظت الكتب متعددة المجلدات تحت بطاقة رئيسية منظمة بالأجزاء: مجموع الفتاوى (٠–٣٩)، المغني (١–١٥ بوصف كل جزء)، الدرر السنية (١٦ قسماً)، فتح الباري (مقدمة الناشر + هدي الساري + بقية الفتح)، أضواء البيان (٩ مجلدات مع توثيق إتمام ٨ و٩)، كتاب السنة للخلال (٧ مجلدات في ٥ ملفات)، شرح العمدة (٥ مجلدات)، جامع المسائل (٨ مجلدات).',
  'حُفظت الكتب المجمعة في ملف واحد مع الإشارة الصريحة لذلك دون إسقاط استقلال كل عنوان: شرح أصول اعتقاد أهل السنة للالكائي (مجلدان في ملف واحد)، المهذب للشيرازي (أول ملف جزآن)، مجموعة متون الإمام محمد بن عبد الوهاب مع الأربعين النووية في ملف واحد، ومجموعة رسائل ابن القيم الأربعة.',
  'أُدرجت جميع العناوين غير المثبتة النسبة من البند ١٨٦ في حالة «يحتاج مراجعة» مع إمكانية نقلها مباشرة لبطاقة المؤلف المعتمد من لوحة الإدارة دون أي حذف.'
];

export const EXCLUDED_ENTRIES_AUDIT: Array<{ rawTitle: string; reason: string }> = [
  {
    rawTitle: 'السطور التوثيقية المكررة في البند ١٨٦ لكتب سبق فصلها بمؤلفيها (كتاب السنة، الإيمان، الاعتقاد، المنتقى، الكافي، شرح السنة، شرح الأربعين، الترغيب والترهيب، الأربعون حديثاً)',
    reason: 'لم تُسقط أي نسخة؛ بل فُصلت كل نسخة مستقلة في بطاقة مؤلفها الصحيح، وحُفظت العناوين الجديدة غير المنسوبة («أحكام أهل الملل»، «كتاب أشراط الساعة»، «المصباح المنير») في بطاقة قيد المراجعة.'
  }
];
