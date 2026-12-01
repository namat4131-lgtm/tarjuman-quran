import type { NarratorRecord } from './hadithEncyclopediaTypes.ts';

/**
 * Canonical Women Narrators (الصحابيات والراويات من النساء عبر جميع طبقات الإسناد)
 * + Essential Classical Bridging Narrators in Sahihain & the Nine Books.
 *
 * Strictly grounded in classical Tarajim & Jarh wa Ta'dil works:
 * - الإصابة في تمييز الصحابة (ابن حجر العسقلاني)
 * - تهذيب الكمال (جمال الدين المزي)
 * - تقريب التهذيب (ابن حجر العسقلاني)
 * - سير أعلام النبلاء (شمس الدين الذهبي)
 * - الطبقات الكبرى (ابن سعد)
 */
export const FEMALE_AND_EXTENDED_NARRATORS: Record<string, NarratorRecord> = {
  // =========================================================================
  // 1. أمهات المؤمنين رضي الله عنهن (Mothers of the Believers)
  // =========================================================================
  'aishah-bint-abi-bakr': {
    id: 'aishah-bint-abi-bakr',
    fullName: 'أم المؤمنين عائشة بنت أبي بكر الصديق التيمية القرشية رضي الله عنها',
    shortName: 'أم المؤمنين عائشة',
    kunyahAndLaqab: 'أم عبد الله · الصديقة بنت الصديق · حميراء',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'نحو 9 ق.هـ',
    deathYear: '57 هـ (وقيل 58 هـ)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين (من المكثرين)',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: [
      'عائشة',
      'عائشة أم المؤمنين',
      'عائشة زوج النبي',
      'عائشة بنت أبي بكر',
      'أم المؤمنين عائشة',
      'عائشة الصديقة'
    ],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ', 'أبو بكر الصديق', 'عمر بن الخطاب', 'فاطمة بنت رسول الله ﷺ', 'سعد بن أبي وقاص'],
    studentIds: [
      'urwah-ibn-alzubayr',
      'alqasim-ibn-muhammad',
      'amrah-bint-abdalrahman',
      'safiyyah-bint-shaybah',
      'muadhah-al-adawiyyah',
      'aishah-bint-talhah',
      'al-aswad-ibn-yazid',
      'masruq-ibn-alajda',
      'abu-salamah-ibn-abd-alrahman'
    ],
    documentedStudents: [
      'عروة بن الزبير',
      'القاسم بن محمد بن أبي بكر',
      'عمرة بنت عبد الرحمن',
      'الأسود بن يزيد',
      'مسروق بن الأجدع',
      'صفية بنت شيبة',
      'عائشة بنت طلحة',
      'معاذة العدوية',
      'أبو سلمة بن عبد الرحمن'
    ],
    jarhWaTadil: [
      {
        scholar: 'أبو موسى الأشعري رضي الله عنه',
        statement: 'ما أشكل علينا أصحابَ رسول الله ﷺ حديثٌ قط فسألنا عائشة إلا وجدنا عندها منه علماً.',
        source: 'جامع الترمذي (3883)، وسير أعلام النبلاء (2/185)'
      },
      {
        scholar: 'الإمام الزهري',
        statement: 'لو جُمع علم عائشة إلى علم جميع أزواج النبي ﷺ وعلم جميع النساء لكان علم عائشة أفضل.',
        source: 'تهذيب الكمال (35/234)، والمستدرك للحاكم'
      },
      {
        scholar: 'الحافظ الذهبي',
        statement: 'أفقه نساء الأمة على الإطلاق، وأكثر النساء رواية لحديث رسول الله ﷺ (روي لها ألفان ومئتان وعشرة أحاديث).',
        source: 'سير أعلام النبلاء (2/135–139)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين (عدول بتعديل الله ورسوله)',
    biographySources: ['سير أعلام النبلاء (2/135)', 'تهذيب الكمال (35/227)', 'الإصابة في تمييز الصحابة (8/231)']
  },

  'hafsah-bint-umar': {
    id: 'hafsah-bint-umar',
    fullName: 'أم المؤمنين حفصة بنت عمر بن الخطاب العدوية القرشية رضي الله عنها',
    shortName: 'أم المؤمنين حفصة',
    kunyahAndLaqab: 'أم المؤمنين · حارسة المصحف الشريف',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'نحو 18 ق.هـ',
    deathYear: '45 هـ (وقيل 41 هـ)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['حفصة', 'حفصة بنت عمر', 'حفصة زوج النبي', 'حفصة أم المؤمنين', 'أم المؤمنين حفصة'],
    teacherIds: ['prophet-muhammad', 'umar-ibn-alkhattab'],
    documentedTeachers: ['النبي محمد ﷺ', 'عمر بن الخطاب رضي الله عنه'],
    studentIds: ['ibn-umar', 'safiyyah-bint-abi-ubayd', 'salim-ibn-abdullah'],
    documentedStudents: ['أخوها عبد الله بن عمر', 'حمزة بن عبد الله بن عمر', 'صفية بنت أبي عبيد', 'حارثة بن وهب', 'عبد الله بن صفوان'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'أم المؤمنين الصوّامة القوّامة، لها ستون حديثاً في الكتب الستة وغيرها، وأودعت عندها الصحف المجموعة للقرآن الكريم.',
        source: 'الإصابة في تمييز الصحابة (8/85)، وتقريب التهذيب'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['الإصابة (8/85)', 'تهذيب الكمال (35/153)', 'سير أعلام النبلاء (2/227)']
  },

  'umm-salamah': {
    id: 'umm-salamah',
    fullName: 'أم المؤمنين أم سلمة هند بنت أبي أمية بن المغيرة المخزومية رضي الله عنها',
    shortName: 'أم المؤمنين أم سلمة',
    kunyahAndLaqab: 'أم سلمة · هند بنت أبي أمية (زاد الركب)',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'نحو 24 ق.هـ',
    deathYear: '61 هـ (وقيل 62 هـ)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين (ثاني أكثر النساء رواية)',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['أم سلمة', 'أم سلمة زوج النبي', 'أم سلمة أم المؤمنين', 'هند بنت أبي أمية', 'أم المؤمنين أم سلمة'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ', 'أبو سلمة بن عبد الأسد', 'فاطمة بنت رسول الله ﷺ'],
    studentIds: [
      'zaynab-bint-abi-salamah',
      'saeed-ibn-almusayyib',
      'safiyyah-bint-shaybah',
      'fatimah-bint-almundhir',
      'safiyyah-bint-abi-ubayd',
      'abu-salamah-ibn-abd-alrahman'
    ],
    documentedStudents: [
      'ابنتها زينب بنت أبي سلمة',
      'عمر بن أبي سلمة',
      'سعيد بن المسيب',
      'سليمان بن يسار',
      'أبو سلمة بن عبد الرحمن',
      'صفية بنت شيبة',
      'الشعبي',
      'نافع مولى ابن عمر'
    ],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'من فقيهات الصحابة وأكثر أمهات المؤمنين رواية بعد عائشة، مسندها ثلاثمئة وثمانية وسبعون حديثاً، وآخر أمهات المؤمنين وفاة.',
        source: 'سير أعلام النبلاء (2/201–210)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['سير أعلام النبلاء (2/201)', 'تهذيب الكمال (35/317)', 'الإصابة (8/340)']
  },

  'maymunah-bint-alharith': {
    id: 'maymunah-bint-alharith',
    fullName: 'أم المؤمنين ميمونة بنت الحارث بن حزن الهلالية رضي الله عنها',
    shortName: 'أم المؤمنين ميمونة',
    kunyahAndLaqab: 'أم المؤمنين · خالة ابن عباس وخالد بن الوليد',
    nisbahAndCity: 'المكية ثم المدنية (توفيت بسرف)',
    birthYear: 'نحو 29 ق.هـ',
    deathYear: '51 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['ميمونة', 'ميمونة بنت الحارث', 'ميمونة زوج النبي', 'أم المؤمنين ميمونة'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ibn-abbas', 'kuraib-mawla-ibn-abbas', 'sulayman-ibn-yasar'],
    documentedStudents: ['عبد الله بن عباس', 'يزيد بن الأصم', 'كريب مولى ابن عباس', 'سليمان بن يسار', 'عبيد الله بن السباق', 'عطاء بن يسار'],
    jarhWaTadil: [
      {
        scholar: 'أم المؤمنين عائشة رضي الله عنها',
        statement: 'أما إنها كانت من أتقانا لله وأوصلنا للرحم.',
        source: 'المستدرك للحاكم، وسير أعلام النبلاء (2/238)'
      },
      {
        scholar: 'الحافظ الذهبي',
        statement: 'من سادات النساء، روت عن النبي ﷺ ستة وسبعين حديثاً، اتفق لها البخاري ومسلم على سبعة أحاديث.',
        source: 'سير أعلام النبلاء (2/238–245)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['سير أعلام النبلاء (2/238)', 'تهذيب الكمال (35/312)', 'الإصابة (8/324)']
  },

  'umm-habibah': {
    id: 'umm-habibah',
    fullName: 'أم المؤمنين أم حبيبة رملة بنت أبي سفيان صخر بن حرب الأموية رضي الله عنها',
    shortName: 'أم المؤمنين أم حبيبة',
    kunyahAndLaqab: 'أم حبيبة · رملة بنت أبي سفيان · رملة بنت صخر',
    nisbahAndCity: 'المكية — هاجرت إلى الحبشة ثم المدينة',
    birthYear: 'نحو 35 ق.هـ',
    deathYear: '44 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['أم حبيبة', 'رملة بنت أبي سفيان', 'رملة بنت صخر', 'رملة بنت صخر بن حرب', 'أم حبيبة بنت أبي سفيان', 'أم حبيبة زوج النبي', 'أم المؤمنين أم حبيبة'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['zaynab-bint-abi-salamah', 'urwah-ibn-alzubayr'],
    documentedStudents: ['ابنتها حبيبة بنت عبيد الله', 'أخوها معاوية بن أبي سفيان', 'زينب بنت أبي سلمة', 'أبو سفيان بن سعيد', 'عروة بن الزبير', 'أبو الجراح', 'شهر بن حوشب'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'من المهاجرات الأوليات إلى الحبشة، لها خمسة وستون حديثاً في دواوين السنة، منها أحاديث ثابتة في الصحيحين.',
        source: 'سير أعلام النبلاء (2/218–223)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['سير أعلام النبلاء (2/218)', 'تهذيب الكمال (35/176)', 'الإصابة (8/140)']
  },

  'zaynab-bint-jahsh': {
    id: 'zaynab-bint-jahsh',
    fullName: 'أم المؤمنين زينب بنت جحش بن رئاب الأسدية رضي الله عنها',
    shortName: 'أم المؤمنين زينب بنت جحش',
    kunyahAndLaqab: 'أم الحكم · أطول أزواج النبي ﷺ يداً بالصدقة',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'نحو 33 ق.هـ',
    deathYear: '20 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['زينب بنت جحش', 'أم المؤمنين زينب بنت جحش', 'زينب زوج النبي'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['zaynab-bint-abi-salamah'],
    documentedStudents: ['زينب بنت أبي سلمة', 'ابن أخيها محمد بن عبد الله بن جحش', 'كلثوم بنت المصطلق', 'أم حبيبة بنت أبي سفيان'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'أم المؤمنين، أول أزواج النبي ﷺ لحوقاً به، روت أحد عشر حديثاً منها حديث «ويل للعرب من شر قد اقترب» المتفق عليه.',
        source: 'الإصابة (8/154)، وتهذيب الكمال (35/188)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['الإصابة (8/154)', 'تهذيب الكمال (35/188)', 'سير أعلام النبلاء (2/211)']
  },

  'juwayriyah-bint-alharith': {
    id: 'juwayriyah-bint-alharith',
    fullName: 'أم المؤمنين جويرية بنت الحارث بن أبي ضرار الخزاعية المصطلقية رضي الله عنها',
    shortName: 'أم المؤمنين جويرية',
    kunyahAndLaqab: 'أم المؤمنين · أكثر النساء بركة على قومها',
    nisbahAndCity: 'المصطلقية ثم المدنية',
    birthYear: 'نحو 15 ق.هـ',
    deathYear: '56 هـ (وقيل 50 هـ)',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['جويرية', 'جويرية بنت الحارث', 'جويرية أم المؤمنين', 'أم المؤمنين جويرية'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ibn-abbas', 'kuraib-mawla-ibn-abbas'],
    documentedStudents: ['عبد الله بن عباس', 'عبيد بن السباق', 'كريب مولى ابن عباس', 'مجاهد بن جبر', 'أبو أيوب المراغي'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'أم المؤمنين، لها سبعة أحاديث في الصحاح والسنن، منها حديث «سبحان الله وبحمده عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته» في صحيح مسلم.',
        source: 'تهذيب الكمال (35/146)، وسير أعلام النبلاء (2/261)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['تهذيب الكمال (35/146)', 'سير أعلام النبلاء (2/261)', 'الإصابة (8/72)']
  },

  'safiyyah-bint-huyayy': {
    id: 'safiyyah-bint-huyayy',
    fullName: 'أم المؤمنين صفية بنت حيي بن أخطب النضرية رضي الله عنها',
    shortName: 'أم المؤمنين صفية بنت حيي',
    kunyahAndLaqab: 'أم المؤمنين · الصادقة الحليمة',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 10 ق.هـ',
    deathYear: '50 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — أم المؤمنين',
    gender: 'female',
    isMotherOfBelievers: true,
    aliases: ['صفية بنت حيي', 'صفية زوج النبي', 'صفية أم المؤمنين', 'أم المؤمنين صفية بنت حيي'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ali-ibn-alhusayn'],
    documentedStudents: ['علي بن الحسين زين العابدين', 'إسحاق بن عبد الله بن الحارث', 'كنانة مولاها', 'يزيد بن معتب'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'كانت شريفة عاقلة ذات حسب ودين وحلم ووقار، روت عشرة أحاديث منها حديث الاعتكاف المتفق عليه في الصحيحين.',
        source: 'سير أعلام النبلاء (2/231–237)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — أم المؤمنين',
    biographySources: ['سير أعلام النبلاء (2/231)', 'تهذيب الكمال (35/212)', 'الإصابة (8/210)']
  },

  // =========================================================================
  // 2. الصحابيات الجليلات (Companions — Women)
  // =========================================================================
  'fatimah-bint-muhammad': {
    id: 'fatimah-bint-muhammad',
    fullName: 'فاطمة الزهراء بنت رسول الله محمد ﷺ القرشية الهاشمية رضي الله عنها',
    shortName: 'فاطمة بنت رسول الله ﷺ',
    kunyahAndLaqab: 'أم أبيها · البتول · سيدة نساء أهل الجنة',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'نحو 18 ق.هـ',
    deathYear: '11 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — بضعة النبي ﷺ',
    gender: 'female',
    aliases: ['فاطمة بنت رسول الله', 'فاطمة بنت النبي', 'فاطمة الزهراء', 'فاطمة عليها السلام', 'فاطمة بنت محمد'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ali-ibn-abi-talib', 'aishah-bint-abi-bakr', 'umm-salamah', 'anas-ibn-malik'],
    documentedStudents: ['الحسن بن علي', 'الحسين بن علي', 'علي بن أبي طالب', 'أم المؤمنين عائشة', 'أم سلمة', 'أنس بن مالك', 'سلمى أم رافع'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'سيدة نساء العالمين، روت عن أبيها ﷺ ثمانية عشر حديثاً، منها حديث الإسرار إليها بوفاته ﷺ المتفق عليه في الصحيحين.',
        source: 'الإصابة (8/262)، وتهذيب الكمال (35/246)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — سيدة نساء أهل الجنة',
    biographySources: ['الإصابة (8/262)', 'تهذيب الكمال (35/246)', 'سير أعلام النبلاء (2/118)']
  },

  'asma-bint-abi-bakr': {
    id: 'asma-bint-abi-bakr',
    fullName: 'أسماء بنت أبي بكر الصديق التيمية القرشية رضي الله عنها',
    shortName: 'أسماء بنت أبي بكر',
    kunyahAndLaqab: 'ذات النطاقين · أم عبد الله',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: '27 ق.هـ',
    deathYear: '73 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة (من المهاجرات الأوليات)',
    gender: 'female',
    aliases: ['أسماء بنت أبي بكر', 'أسماء ذات النطاقين'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ', 'أبو بكر الصديق', 'الزبير بن العوام'],
    studentIds: ['urwah-ibn-alzubayr', 'fatimah-bint-almundhir', 'safiyyah-bint-shaybah', 'ibn-abbas'],
    documentedStudents: ['ابناها عبد الله وعروة ابنا الزبير', 'حفيدتها فاطمة بنت المنذر بن الزبير', 'صفية بنت شيبة', 'عبد الله بن عباس', 'ابن أبي مليكة', 'وهب بن كيسان'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'آخر المهاجرات وفاة، عاشت مئة سنة لم يسقط لها سن ولم يُنكر لها عقل، ولها ثمانية وخمسون حديثاً اتفق لها الشيخان على ثلاثة عشر حديثاً.',
        source: 'سير أعلام النبلاء (2/287–296)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من أوائل المهاجرات',
    biographySources: ['سير أعلام النبلاء (2/287)', 'تهذيب الكمال (35/124)', 'الإصابة (8/13)']
  },

  'asma-bint-umays': {
    id: 'asma-bint-umays',
    fullName: 'أسماء بنت عميس بن معد الخثعمية رضي الله عنها',
    shortName: 'أسماء بنت عميس',
    kunyahAndLaqab: 'صاحبة الهجرتين (الحبشة والمدينة)',
    nisbahAndCity: 'الخثعمية — هاجرت إلى الحبشة ثم المدينة',
    birthYear: 'قبل البعثة',
    deathYear: 'بعد 38 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — من المهاجرات الأوليات',
    gender: 'female',
    aliases: ['أسماء بنت عميس'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['umar-ibn-alkhattab', 'ibn-abbas', 'alqasim-ibn-muhammad', 'urwah-ibn-alzubayr'],
    documentedStudents: ['عمر بن الخطاب', 'أبو موسى الأشعري', 'عبد الله بن عباس', 'القاسم بن محمد', 'ابنها عبد الله بن جعفر', 'فاطمة بنت علي'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'أسلمت قديماً قبل دخول دار الأرقم وهاجرت إلى الحبشة مع جعفر بن أبي طالب، ولها ستون حديثاً في دواوين السنة.',
        source: 'الإصابة (8/15)، وتهذيب الكمال (35/128)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من السابقات المهاجرات',
    biographySources: ['الإصابة (8/15)', 'تهذيب الكمال (35/128)', 'سير أعلام النبلاء (2/282)']
  },

  'umm-atiyyah': {
    id: 'umm-atiyyah',
    fullName: 'أم عطية نسيبة بنت الحارث (وقيل بنت كعب) الأنصارية رضي الله عنها',
    shortName: 'أم عطية الأنصارية',
    kunyahAndLaqab: 'أم عطية الأنصارية · فقيهة النساء في الجنائز والأحكام',
    nisbahAndCity: 'المدنية ثم البصرية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 70 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — من فضليات الأنصار',
    gender: 'female',
    aliases: ['أم عطية', 'أم عطية الأنصارية', 'نسيبة بنت الحارث', 'نسيبة بنت كعب'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ', 'عمر بن الخطاب'],
    studentIds: ['hafsah-bint-sirin', 'muhammad-ibn-sirin', 'anas-ibn-malik'],
    documentedStudents: ['حفصة بنت سيرين', 'محمد بن سيرين', 'أنس بن مالك', 'أم شراحيل', 'عبد الملك بن عمير', 'إسماعيل بن عبد الرحمن'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'غزت مع رسول الله ﷺ سبع غزوات، وكانت تغسّل الموتى من النساء، لها أربعون حديثاً أخرج لها البخاري ومسلم وبقية الأئمة.',
        source: 'سير أعلام النبلاء (2/318)، وتهذيب الكمال (35/378)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — عمدة في أحكام النساء والجنائز',
    biographySources: ['سير أعلام النبلاء (2/318)', 'تهذيب الكمال (35/378)', 'الإصابة (8/445)']
  },

  'umm-sulaym': {
    id: 'umm-sulaym',
    fullName: 'أم سليم بنت ملحان بن خالد الأنصارية الخزرجية رضي الله عنها',
    shortName: 'أم سليم بنت ملحان',
    kunyahAndLaqab: 'الغميصاء · الرميصاء · والدة أنس بن مالك',
    nisbahAndCity: 'المدنية الأنصارية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 40 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — من فضليات الأنصار',
    gender: 'female',
    aliases: ['أم سليم', 'أم سليم بنت ملحان', 'الغميصاء', 'الرميصاء'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['anas-ibn-malik', 'ibn-abbas', 'zaynab-bint-abi-salamah'],
    documentedStudents: ['ابنها أنس بن مالك', 'عبد الله بن عباس', 'أبو سلمة بن عبد الرحمن', 'عمرو بن عاصم', 'زيد بن ثابت'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'من فاضلات نساء الأنصار وذوات الرأي والعقل، روت عن النبي ﷺ أربعة عشر حديثاً منها أحاديث في الصحيحين.',
        source: 'سير أعلام النبلاء (2/304)، والإصابة (8/404)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من فضليات الأنصار',
    biographySources: ['سير أعلام النبلاء (2/304)', 'الإصابة (8/404)', 'تهذيب الكمال (35/366)']
  },

  'al-rubayyi-bint-muawwidh': {
    id: 'al-rubayyi-bint-muawwidh',
    fullName: 'الربيع بنت معوذ بن عفراء الأنصارية النجارية رضي الله عنها',
    shortName: 'الربيع بنت معوذ',
    kunyahAndLaqab: 'الربيع بنت معوذ بن عفراء (من مبايعات الشجرة)',
    nisbahAndCity: 'المدنية الأنصارية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 75 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — من أهل بيعة الرضوان',
    gender: 'female',
    aliases: ['الربيع بنت معوذ', 'الربيع بنت معوذ بن عفراء'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['sulayman-ibn-yasar', 'abu-salamah-ibn-abd-alrahman'],
    documentedStudents: ['عائشة بنت أنس', 'أبو عبيدة بن محمد بن عمار', 'سليمان بن يسار', 'أبو سلمة بن عبد الرحمن', 'خالد بن ذكوان', 'عبد الله بن محمد بن عقيل'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'من المبايعات تحت الشجرة، غزت مع النبي ﷺ تسقي وتداوي الجرحى، ولها أحد وعشرون حديثاً أخرج لها الجماعة.',
        source: 'الإصابة (8/134)، وتهذيب الكمال (35/174)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من أهل بيعة الرضوان',
    biographySources: ['الإصابة (8/134)', 'تهذيب الكمال (35/174)', 'سير أعلام النبلاء (3/198)']
  },

  'asma-bint-yazid': {
    id: 'asma-bint-yazid',
    fullName: 'أسماء بنت يزيد بن السكن الأنصارية الأشهلية رضي الله عنها',
    shortName: 'أسماء بنت يزيد',
    kunyahAndLaqab: 'أم سلمة · أم عامر · خطيبة النساء',
    nisbahAndCity: 'المدنية ثم الشامية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 69 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — خطيبة النساء',
    gender: 'female',
    aliases: ['أسماء بنت يزيد', 'أسماء بنت يزيد بن السكن'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: [],
    documentedStudents: ['شهر بن حوشب', 'مهاجر بن أبي مسلم', 'محمود بن عمرو الأنصاري', 'أبو سفيان الحميري', 'مجاهد بن جبر'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'كانت من ذوات العقل والدين والفصاحة، شهدت اليرموك، ولها أحد وثمانون حديثاً في السنن والمسند والأدب المفرد.',
        source: 'سير أعلام النبلاء (2/296)، وتهذيب الكمال (35/130)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من فقيهات الأنصار',
    biographySources: ['سير أعلام النبلاء (2/296)', 'تهذيب الكمال (35/130)', 'الإصابة (8/19)']
  },

  'umm-hani': {
    id: 'umm-hani',
    fullName: 'أم هانئ فاختة بنت أبي طالب بن عبد المطلب الهاشمية القرشية رضي الله عنها',
    shortName: 'أم هانئ بنت أبي طالب',
    kunyahAndLaqab: 'أم هانئ · ابنة عم رسول الله ﷺ',
    nisbahAndCity: 'المكية',
    birthYear: 'قبل البعثة',
    deathYear: 'نحو 50 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['أم هانئ', 'أم هانئ بنت أبي طالب', 'فاختة بنت أبي طالب'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: [],
    documentedStudents: ['أبو مرة مولى أم هانئ', 'جعدة بن هبيرة', 'عبد الله بن عياش', 'الشعبي', 'عروة بن الزبير'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'أسلمت عام الفتح، لها ستة وأربعون حديثاً أخرج لها الجماعة، ومن أشهرها حديث صلاة الضحى يوم الفتح وإجارتها لحمويها.',
        source: 'تهذيب الكمال (35/391)، والإصابة (8/485)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['تهذيب الكمال (35/391)', 'الإصابة (8/485)', 'سير أعلام النبلاء (2/311)']
  },

  'umm-alfadl': {
    id: 'umm-alfadl',
    fullName: 'أم الفضل لبابة الكبرى بنت الحارث الهلالية رضي الله عنها',
    shortName: 'أم الفضل بنت الحارث',
    kunyahAndLaqab: 'أم الفضل · زوج العباس بن عبد المطلب ووالدة ابن عباس',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'قبل البعثة',
    deathYear: 'نحو 30 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — من أوائل المسلمات',
    gender: 'female',
    aliases: ['أم الفضل', 'أم الفضل بنت الحارث', 'لبابة بنت الحارث'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ibn-abbas', 'kuraib-mawla-ibn-abbas'],
    documentedStudents: ['ابناها عبد الله وتمام ابنا العباس', 'عمير مولى أم الفضل', 'كريب مولى ابن عباس', 'أنس بن مالك'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'قيل إنها أول امرأة أسلمت بعد خديجة، لها ثلاثون حديثاً أخرج لها البخاري ومسلم وأصحاب السنن.',
        source: 'الإصابة (8/302)، وتهذيب الكمال (35/383)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — من السابقات الأوليات',
    biographySources: ['الإصابة (8/302)', 'تهذيب الكمال (35/383)', 'سير أعلام النبلاء (2/314)']
  },

  'fatimah-bint-qays': {
    id: 'fatimah-bint-qays',
    fullName: 'فاطمة بنت قيس بن خالد القرشية الفهرية رضي الله عنها',
    shortName: 'فاطمة بنت قيس',
    kunyahAndLaqab: 'من المهاجرات الأوليات ذوات العقل والبيان',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 55 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['فاطمة بنت قيس'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['abu-salamah-ibn-abd-alrahman', 'al-aswad-ibn-yazid'],
    documentedStudents: ['الشعبي', 'أبو سلمة بن عبد الرحمن', 'أبو بكر بن أبي الجهم', 'عبيد الله بن عبد الله بن عتبة', 'تميم الداري'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'من المهاجرات الأوليات، لها أربعة وثلاثون حديثاً، منها حديث الجساسة في صحيح مسلم وأحاديث العدة والنفقة.',
        source: 'سير أعلام النبلاء (2/320)، وتهذيب الكمال (35/261)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['سير أعلام النبلاء (2/320)', 'تهذيب الكمال (35/261)', 'الإصابة (8/278)']
  },

  'umm-qays-bint-mihsan': {
    id: 'umm-qays-bint-mihsan',
    fullName: 'أم قيس بنت محصن بن حرثان الأسدية رضي الله عنها',
    shortName: 'أم قيس بنت محصن',
    kunyahAndLaqab: 'أخت عكاشة بن محصن · من المبايعات المهاجرات',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 50 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['أم قيس بنت محصن'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: [],
    documentedStudents: ['عبيد الله بن عبد الله بن عتبة', 'وابصة بن معبد', 'أبو عبيدة بن عبد الله', 'نافع مولى حمنة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'من المهاجرات الأوليات، لها أربعة وعشرون حديثاً في الصحيحين والسنن، منها حديث العود الهندي والغلام الذي لم يأكل الطعام.',
        source: 'تهذيب الكمال (35/387)، والإصابة (8/460)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['تهذيب الكمال (35/387)', 'الإصابة (8/460)']
  },

  'zaynab-bint-abi-salamah': {
    id: 'zaynab-bint-abi-salamah',
    fullName: 'زينب بنت أبي سلمة بن عبد الأسد المخزومية رضي الله عنها',
    shortName: 'زينب بنت أبي سلمة',
    kunyahAndLaqab: 'ربيبة رسول الله ﷺ · فقيهة نساء أهل المدينة',
    nisbahAndCity: 'ولدت بالحبشة ونشأت بالمدينة',
    birthYear: 'نحو 2 ق.هـ',
    deathYear: '73 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة — ربيبة النبي ﷺ',
    gender: 'female',
    aliases: ['زينب بنت أبي سلمة', 'زينب بنت أم سلمة'],
    teacherIds: ['prophet-muhammad', 'umm-salamah', 'aishah-bint-abi-bakr', 'umm-habibah', 'zaynab-bint-jahsh'],
    documentedTeachers: ['النبي محمد ﷺ', 'أمها أم المؤمنين أم سلمة', 'أم المؤمنين عائشة', 'أم حبيبة', 'زينب بنت جحش'],
    studentIds: ['urwah-ibn-alzubayr', 'ali-ibn-alhusayn'],
    documentedStudents: ['عروة بن الزبير', 'علي بن الحسين زين العابدين', 'أبو عبيدة بن عبد الله بن زمعة', 'حميد بن نافع', 'محمد بن عطاء'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن عبد البر',
        statement: 'كانت من أفقه نساء أهل زمانها، سمّاها النبي ﷺ زينب، ولها روايات ثابتة في الصحيحين والسنن عن أمهات المؤمنين.',
        source: 'الاستيعاب (4/1854)، وتهذيب الكمال (35/183)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة — فقيهة المدينة',
    biographySources: ['تهذيب الكمال (35/183)', 'الإصابة (8/157)', 'سير أعلام النبلاء (3/201)']
  },

  'umm-khalid-bint-khalid': {
    id: 'umm-khalid-bint-khalid',
    fullName: 'أم خالد أمة بنت خالد بن سعيد بن العاص الأموية رضي الله عنها',
    shortName: 'أم خالد بنت خالد',
    kunyahAndLaqab: 'أم خالد (المولودة بأرض الحبشة)',
    nisbahAndCity: 'ولدت بالحبشة ثم المدينة',
    birthYear: 'نحو 1 هـ',
    deathYear: 'نحو 90 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة (آخر من روت عن النبي ﷺ من النساء)',
    gender: 'female',
    aliases: ['أم خالد بنت خالد', 'أم خالد بنت خالد بن سعيد'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: [],
    documentedStudents: ['موسى بن عقبة', 'إسحاق بن سعيد بن عمرو بن سعيد بن العاص'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ألبسها النبي ﷺ خميصة سوداء وقال لها «سناه سناه»، وعمّرت حتى أدركها موسى بن عقبة، وأخرج لها البخاري.',
        source: 'الإصابة (8/383)، وتهذيب الكمال (35/358)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['الإصابة (8/383)', 'تهذيب الكمال (35/358)']
  },

  'khawlah-bint-hakim': {
    id: 'khawlah-bint-hakim',
    fullName: 'خولة بنت حكيم بن أمية السلمية رضي الله عنها',
    shortName: 'خولة بنت حكيم',
    kunyahAndLaqab: 'أم شريك · زوج عثمان بن مظعون',
    nisbahAndCity: 'المكية ثم المدنية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 40 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['خولة بنت حكيم', 'خولة بنت حكيم السلمية'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['saeed-ibn-almusayyib'],
    documentedStudents: ['سعد بن أبي وقاص', 'سعيد بن المسيب', 'بشر بن سعيد', 'عروة بن الزبير'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'من فاضلات الصحابيات، لها خمسة عشر حديثاً منها حديث «أعوذ بكلمات الله التامات من شر ما خلق» في صحيح مسلم.',
        source: 'تهذيب الكمال (35/162)، والإصابة (8/112)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['تهذيب الكمال (35/162)', 'الإصابة (8/112)']
  },

  'umm-aldarda-alkubra': {
    id: 'umm-aldarda-alkubra',
    fullName: 'أم الدرداء الكبرى خيرة بنت أبي حدرد الأسلمية رضي الله عنها',
    shortName: 'أم الدرداء الكبرى',
    kunyahAndLaqab: 'أم الدرداء الكبرى · زوج أبي الدرداء',
    nisbahAndCity: 'المدنية ثم الشامية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 30 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['أم الدرداء الكبرى', 'خيرة بنت أبي حدرد'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ', 'أبو الدرداء عويمر الأنصاري'],
    studentIds: [],
    documentedStudents: ['صفوان بن عبد الله بن صفوان', 'ميمون بن مهران', 'أهل الشام'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'صحابية فاضلة عاقلة، توفيت قبل أبي الدرداء في خلافة عثمان رضي الله عنه، وميّز العلماء بينها وبين أم الدرداء الصغرى التابعية.',
        source: 'الإصابة (8/391)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['الإصابة (8/391)', 'سير أعلام النبلاء (4/277)']
  },

  'umm-mabid-or-umm-bishr': {
    id: 'umm-mabid-or-umm-bishr',
    fullName: 'أسماء بنت سلامة (وأم مبشر الأنصارية) — أم مبشر بنت البراء بن معرور رضي الله عنها',
    shortName: 'أم مبشر الأنصارية',
    kunyahAndLaqab: 'أم مبشر بنت البراء بن معرور',
    nisbahAndCity: 'المدنية الأنصارية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 50 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['أم مبشر', 'أم مبشر الأنصارية'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: [],
    documentedStudents: ['جابر بن عبد الله', 'أبو الزبير المكي', 'أم الحصين'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'صحابية جليلة أخرج لها مسلم في صحيحه حديث النخل والغرس وحديث أصحاب الشجرة.',
        source: 'تهذيب الكمال (35/389)، والإصابة (8/471)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['تهذيب الكمال (35/389)', 'الإصابة (8/471)']
  },

  'barirah-mawlat-aishah': {
    id: 'barirah-mawlat-aishah',
    fullName: 'بريرة مولاة أم المؤمنين عائشة رضي الله عنها',
    shortName: 'بريرة مولاة عائشة',
    kunyahAndLaqab: 'بريرة الصحابية (ثبتت فيها ثلاث سنن عظيمة)',
    nisbahAndCity: 'المدنية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 60 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['بريرة'],
    teacherIds: ['prophet-muhammad', 'aishah-bint-abi-bakr'],
    documentedTeachers: ['النبي محمد ﷺ', 'أم المؤمنين عائشة'],
    studentIds: ['ibn-abbas'],
    documentedStudents: ['عبد الله بن عباس', 'عبد الملك بن مروان', 'أبو سلمة بن عبد الرحمن'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'صحابية مشهورة قصتها في الصحيحين في الولاء والصدقة والتخيير.',
        source: 'الإصابة (8/51)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['الإصابة (8/51)', 'تهذيب الكمال (35/135)']
  },

  'umm-sharikh-or-subayah': {
    id: 'umm-sharikh-or-subayah',
    fullName: 'سبيعة بنت الحارث الأسلمية رضي الله عنها',
    shortName: 'سبيعة الأسلمية',
    kunyahAndLaqab: 'سبيعة بنت الحارث الأسلمية',
    nisbahAndCity: 'المدنية',
    birthYear: 'قبل الهجرة',
    deathYear: 'نحو 55 هـ',
    tabaqah: 'sahabi',
    tabaqahLabel: 'صحابية جليلة',
    gender: 'female',
    aliases: ['سبيعة الأسلمية', 'سبيعة بنت الحارث'],
    teacherIds: ['prophet-muhammad'],
    documentedTeachers: ['النبي محمد ﷺ'],
    studentIds: ['ibn-umar', 'urwah-ibn-alzubayr'],
    documentedStudents: ['عبد الله بن عتبة بن مسعود', 'عبيد الله بن عبد الله', 'المسور بن مخرمة', 'عمرو بن عتبة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'صحابية مشهورة أخرج لها البخاري ومسلم وبقية الجماعة حديث عدة الحامل المتوفى عنها زوجها.',
        source: 'الإصابة (8/174)، وتهذيب الكمال (35/192)'
      }
    ],
    reliabilityGrade: 'صحابية جليلة',
    biographySources: ['الإصابة (8/174)', 'تهذيب الكمال (35/192)']
  },

  // =========================================================================
  // 3. التابعيات وأتباع التابعين والراويات الثقات في طبقات الإسناد (Tabi'iyat+)
  // =========================================================================
  'amrah-bint-abdalrahman': {
    id: 'amrah-bint-abdalrahman',
    fullName: 'عمرة بنت عبد الرحمن بن سعد بن زرارة الأنصارية النجارية',
    shortName: 'عمرة بنت عبد الرحمن',
    kunyahAndLaqab: 'فقيهة المدينة · أثبت الناس في عائشة رضي الله عنها',
    nisbahAndCity: 'المدنية الأنصارية',
    birthYear: 'نحو 29 هـ',
    deathYear: '98 هـ (وقيل 103 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية جليلة — من كبار فقهاء التابعين',
    gender: 'female',
    aliases: ['عمرة بنت عبد الرحمن', 'عمرة'],
    teacherIds: ['aishah-bint-abi-bakr', 'umm-salamah', 'hafsah-bint-umar'],
    documentedTeachers: ['أم المؤمنين عائشة (ربّتها في حجرها)', 'أم سلمة', 'رافع بن خديج', 'أم هشام بنت حارثة'],
    studentIds: ['yahya-ibn-said-alansari', 'ibn-shihab-alzuhri', 'sulayman-ibn-yasar'],
    documentedStudents: [
      'أبو بكر بن محمد بن عمرو بن حزم',
      'يحيى بن سعيد الأنصاري',
      'ابن شهاب الزهري',
      'عبد الله بن أبي بكر بن حزم',
      'عمرو بن دينار',
      'محمد بن عبد الرحمن (ابنها)'
    ],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد بن حنبل ويحيى بن معين',
        statement: 'ثقة حجة، من أثبت الناس في أم المؤمنين عائشة رضي الله عنها.',
        source: 'تهذيب الكمال (35/241)'
      },
      {
        scholar: 'عمر بن عبد العزيز رحمه الله',
        statement: 'كتب إلى أبي بكر بن حزم: انظر ما كان من حديث رسول الله ﷺ فاكتبه، وعليك بحديث عمرة بنت عبد الرحمن.',
        source: 'صحيح البخاري (معلقاً في كتاب العلم)، والطبقات الكبرى لابن سعد'
      },
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة مكثر عن عائشة، من الثالثة، أخرج لها الجماعة.',
        source: 'تقريب التهذيب (رقم 8646)'
      }
    ],
    reliabilityGrade: 'ثقة حجة — فقيهة المدينة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/241)', 'تقريب التهذيب (8646)', 'سير أعلام النبلاء (4/507)']
  },

  'hafsah-bint-sirin': {
    id: 'hafsah-bint-sirin',
    fullName: 'حفصة بنت سيرين الأنصارية البصرية (أخت محمد بن سيرين)',
    shortName: 'حفصة بنت سيرين',
    kunyahAndLaqab: 'أم الهذيل · الفقيهة العابدة القارئة',
    nisbahAndCity: 'البصرية',
    birthYear: '31 هـ',
    deathYear: '101 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة — من كبار فقيهات البصرة',
    gender: 'female',
    aliases: ['حفصة بنت سيرين', 'أم الهذيل'],
    teacherIds: ['umm-atiyyah', 'anas-ibn-malik'],
    documentedTeachers: ['أم عطية الأنصارية', 'أنس بن مالك', 'أبو العالية الرياحي', 'الربيع بنت معوذ', 'سلمان بن عامر'],
    studentIds: ['muhammad-ibn-sirin', 'ayyub-alsakhtiyani', 'qatadah-ibn-diamah'],
    documentedStudents: ['أخوها محمد بن سيرين', 'أيوب السختياني', 'قتادة بن دعامة', 'خالد الحذاء', 'عاصم الأحول', 'هشام بن حسان', 'ابن عون'],
    jarhWaTadil: [
      {
        scholar: 'إياس بن معاوية القاضي',
        statement: 'ما أدركت أحداً أفضّله على حفصة بنت سيرين (وقد حفظت القرآن وهي ابنة اثنتي عشرة سنة).',
        source: 'سير أعلام النبلاء (4/507)، وتهذيب الكمال (35/151)'
      },
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فقيهة من الثالثة، أخرج لها الجماعة (البخاري ومسلم وأصحاب السنن).',
        source: 'تقريب التهذيب (رقم 8568)'
      }
    ],
    reliabilityGrade: 'ثقة فقيهة عابدة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/151)', 'تقريب التهذيب (8568)', 'سير أعلام النبلاء (4/507)']
  },

  'safiyyah-bint-shaybah': {
    id: 'safiyyah-bint-shaybah',
    fullName: 'صفية بنت شيبة بن عثمان العبدري الحجبية المكية',
    shortName: 'صفية بنت شيبة',
    kunyahAndLaqab: 'صفية بنت شيبة الحجبية',
    nisbahAndCity: 'المكية',
    birthYear: 'في عهد النبي ﷺ (وقيل لها رؤية)',
    deathYear: 'نحو 90 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية جليلة (وقيل لها رؤية)',
    gender: 'female',
    aliases: ['صفية بنت شيبة'],
    teacherIds: ['aishah-bint-abi-bakr', 'umm-salamah', 'asma-bint-abi-bakr', 'umm-habibah'],
    documentedTeachers: ['أم المؤمنين عائشة', 'أم سلمة', 'أسماء بنت أبي بكر', 'أم حبيبة', 'حبيبة بنت أبي تجراة'],
    studentIds: ['ata-ibn-abi-rabah', 'ibn-jurayj', 'mansur-ibn-almutamir'],
    documentedStudents: ['ابنها منصور بن عبد الرحمن الحجبي', 'منصور بن صفية', 'عطاء بن أبي رباح', 'إبراهيم بن مهاجر', 'عبد الحميد بن جبير'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'قيل إن لها رؤية وأكثر روايتها عن عائشة وغيرها من أمهات المؤمنين، وهي ثقة مأمونة أخرج لها الجماعة.',
        source: 'تقريب التهذيب (رقم 8619)، وتهذيب الكمال (35/216)'
      }
    ],
    reliabilityGrade: 'ثقة مأمونة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/216)', 'تقريب التهذيب (8619)', 'الإصابة (8/214)']
  },

  'muadhah-al-adawiyyah': {
    id: 'muadhah-al-adawiyyah',
    fullName: 'معاذة بنت عبد الله العدوية البصرية (أم الصهباء)',
    shortName: 'معاذة العدوية',
    kunyahAndLaqab: 'أم الصهباء · العابدة الثقة',
    nisbahAndCity: 'البصرية',
    birthYear: 'نحو 20 هـ',
    deathYear: '83 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة عابدة',
    gender: 'female',
    aliases: ['معاذة العدوية', 'معاذة بنت عبد الله', 'معاذة'],
    teacherIds: ['aishah-bint-abi-bakr', 'ali-ibn-abi-talib'],
    documentedTeachers: ['أم المؤمنين عائشة', 'علي بن أبي طالب', 'هشام بن عامر'],
    studentIds: ['ayyub-alsakhtiyani'],
    documentedStudents: ['يزيد الرشك', 'عاصم الأحول', 'أيوب السختياني', 'إسحاق بن سويد', 'أبو قلابة الجرمي'],
    jarhWaTadil: [
      {
        scholar: 'الإمام يحيى بن معين',
        statement: 'ثقة حجة.',
        source: 'تهذيب الكمال (35/309)'
      },
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة عابدة من الثالثة، أخرج لها الجماعة.',
        source: 'تقريب التهذيب (رقم 8702)'
      }
    ],
    reliabilityGrade: 'ثقة حجة عابدة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/309)', 'تقريب التهذيب (8702)', 'سير أعلام النبلاء (4/508)']
  },

  'umm-aldarda-alsughra': {
    id: 'umm-aldarda-alsughra',
    fullName: 'أم الدرداء الصغرى هجيمة بنت حيي الأوصابية الحميرية الدمشقية',
    shortName: 'أم الدرداء الصغرى',
    kunyahAndLaqab: 'أم الدرداء الصغرى · فقيهة الشام',
    nisbahAndCity: 'الدمشقية الشامية',
    birthYear: 'نحو 15 هـ',
    deathYear: 'بعد 81 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية فقيهة ثقة',
    gender: 'female',
    aliases: ['أم الدرداء الصغرى', 'هجيمة بنت حيي', 'أم الدرداء'],
    teacherIds: ['aishah-bint-abi-bakr', 'abu-hurairah'],
    documentedTeachers: ['أبو الدرداء الأنصاري (زوجها)', 'سلمان الفارسي', 'كعب بن عاصم', 'أم المؤمنين عائشة', 'أبو هريرة'],
    studentIds: ['ibn-shihab-alzuhri'],
    documentedStudents: ['صفوان بن عبد الله', 'رجاء بن حيوة', 'مكحول الشامي', 'إبراهيم بن أبي عبلة', 'سالم بن أبي الجعد', 'زيد بن أسلم', 'عثمان بن حيان'],
    jarhWaTadil: [
      {
        scholar: 'الإمام البخاري',
        statement: 'استشهد بفقهها في صحيحه وقال: وكانت أم الدرداء تجلس في صلاتها جلسة الرجل وكانت فقيهة.',
        source: 'صحيح البخاري (كتاب الأذان)، وتهذيب الكمال (35/353)'
      },
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فقيهة من الثالثة، أخرج لها البخاري تعليقاً ومسلم والأربعة.',
        source: 'تقريب التهذيب (رقم 8758)'
      }
    ],
    reliabilityGrade: 'ثقة فقيهة إمامة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/353)', 'تقريب التهذيب (8758)', 'سير أعلام النبلاء (4/277)']
  },

  'fatimah-bint-almundhir': {
    id: 'fatimah-bint-almundhir',
    fullName: 'فاطمة بنت المنذر بن الزبير بن العوام الأسدية القرشية',
    shortName: 'فاطمة بنت المنذر',
    kunyahAndLaqab: 'زوج هشام بن عروة وحفيدة أسماء بنت أبي بكر',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 48 هـ',
    deathYear: 'نحو 120 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة — من وسطى التابعين',
    gender: 'female',
    aliases: ['فاطمة بنت المنذر', 'فاطمة بنت المنذر بن الزبير'],
    teacherIds: ['asma-bint-abi-bakr', 'umm-salamah'],
    documentedTeachers: ['جدتها أسماء بنت أبي بكر رضي الله عنها', 'أم المؤمنين أم سلمة', 'أم سلمة بنت يعقوب'],
    studentIds: ['hisham-ibn-urwah'],
    documentedStudents: ['زوجها هشام بن عروة بن الزبير (أكثر عنها في الصحيحين)', 'محمد بن سوقة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الخامسة، أخرج لها الجماعة، وروى عنها زوجها هشام بن عروة أحاديث كثيرة متفقاً عليها عن أسماء بنت أبي بكر.',
        source: 'تقريب التهذيب (رقم 8667)، وتهذيب الكمال (35/263)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج لها الجماعة في الصحيحين والسنن)',
    biographySources: ['تهذيب الكمال (35/263)', 'تقريب التهذيب (8667)', 'سير أعلام النبلاء (5/299)']
  },

  'aishah-bint-talhah': {
    id: 'aishah-bint-talhah',
    fullName: 'عائشة بنت طلحة بن عبيد الله التيمية القرشية',
    shortName: 'عائشة بنت طلحة',
    kunyahAndLaqab: 'بنت خالة أم المؤمنين عائشة رضي الله عنها',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 32 هـ',
    deathYear: 'نحو 101 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة',
    gender: 'female',
    aliases: ['عائشة بنت طلحة'],
    teacherIds: ['aishah-bint-abi-bakr'],
    documentedTeachers: ['خالتها أم المؤمنين عائشة بنت أبي بكر رضي الله عنها'],
    studentIds: ['mansur-ibn-almutamir'],
    documentedStudents: ['حبيب بن أبي عمرة', 'طلحة بن يحيى', 'معاوية بن إسحاق', 'منصور بن المعتمر', 'الفضيل بن عمرو'],
    jarhWaTadil: [
      {
        scholar: 'الإمام يحيى بن معين وأحمد العجلي',
        statement: 'ثقة مدنية.',
        source: 'تهذيب الكمال (35/236)'
      },
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة مشهورة من الثالثة، أخرج لها البخاري ومسلم والأربعة.',
        source: 'تقريب التهذيب (رقم 8635)'
      }
    ],
    reliabilityGrade: 'ثقة مشهورة (أخرج لها الجماعة)',
    biographySources: ['تهذيب الكمال (35/236)', 'تقريب التهذيب (8635)', 'سير أعلام النبلاء (4/369)']
  },

  'aishah-bint-sad': {
    id: 'aishah-bint-sad',
    fullName: 'عائشة بنت سعد بن أبي وقاص الزهرية القرشية',
    shortName: 'عائشة بنت سعد بن أبي وقاص',
    kunyahAndLaqab: 'عائشة بنت سعد (شيخة الإمام مالك)',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 35 هـ',
    deathYear: '117 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة (من شيوخ الإمام مالك)',
    gender: 'female',
    aliases: ['عائشة بنت سعد', 'عائشة بنت سعد بن أبي وقاص'],
    teacherIds: ['aishah-bint-abi-bakr'],
    documentedTeachers: ['والدها سعد بن أبي وقاص رضي الله عنه', 'ست من أزواج النبي ﷺ منهن أم المؤمنين عائشة وأم سلمة'],
    studentIds: ['malik-ibn-anas', 'ayyub-alsakhtiyani'],
    documentedStudents: ['الإمام مالك بن أنس', 'أيوب السختياني', 'الحكم بن عتيبة', 'الجعيد بن عبد الرحمن', 'مهاجر بن مسمار'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج لها البخاري وأبو داود والترمذي والنسائي والإمام مالك في الموطأ.',
        source: 'تقريب التهذيب (رقم 8634)، وتهذيب الكمال (35/235)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج لها البخاري ومالك والسنن)',
    biographySources: ['تهذيب الكمال (35/235)', 'تقريب التهذيب (8634)', 'سير أعلام النبلاء (4/368)']
  },

  'safiyyah-bint-abi-ubayd': {
    id: 'safiyyah-bint-abi-ubayd',
    fullName: 'صفية بنت أبي عبيد بن مسعود الثقفي (زوج عبد الله بن عمر)',
    shortName: 'صفية بنت أبي عبيد',
    kunyahAndLaqab: 'زوج عبد الله بن عمر رضي الله عنهما',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 14 هـ',
    deathYear: 'بعد 74 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة',
    gender: 'female',
    aliases: ['صفية بنت أبي عبيد'],
    teacherIds: ['hafsah-bint-umar', 'umm-salamah', 'aishah-bint-abi-bakr', 'ibn-umar'],
    documentedTeachers: ['أم المؤمنين حفصة', 'أم المؤمنين أم سلمة', 'أم المؤمنين عائشة', 'زوجها عبد الله بن عمر'],
    studentIds: ['salim-ibn-abdullah'],
    documentedStudents: ['نافع مولى ابن عمر', 'موسى بن عقبة', 'سالم بن عبد الله', 'عبد الله بن دينار'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج لها البخاري ومسلم وأبو داود والنسائي وابن ماجه ومالك في الموطأ.',
        source: 'تقريب التهذيب (رقم 8620)، وتهذيب الكمال (35/217)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج لها البخاري ومسلم والسنن)',
    biographySources: ['تهذيب الكمال (35/217)', 'تقريب التهذيب (8620)']
  },

  'fatimah-bint-alhusayn': {
    id: 'fatimah-bint-alhusayn',
    fullName: 'فاطمة بنت الحسين بن علي بن أبي طالب الهاشمية القرشية',
    shortName: 'فاطمة بنت الحسين',
    kunyahAndLaqab: 'العابدة الصدوق من أهل البيت',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 30 هـ',
    deathYear: 'نحو 110 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة',
    gender: 'female',
    aliases: ['فاطمة بنت الحسين'],
    teacherIds: ['aishah-bint-abi-bakr', 'asma-bint-abi-bakr'],
    documentedTeachers: ['والدها الحسين بن علي', 'أم المؤمنين عائشة', 'أسماء بنت عميس', 'عبد الله بن عباس', 'أبو سعيد الخدري'],
    studentIds: [],
    documentedStudents: ['ابناها عبد الله وإبراهيم ابنا الحسن المثنى', 'أبو المقدام هشام بن زياد', 'أبو حازم الأعرج', 'أم أبيها ابنتها'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج لها أصحاب السنن الأربعة والبخاري في الأدب المفرد.',
        source: 'تقريب التهذيب (رقم 8664)، وتهذيب الكمال (35/254)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج لها أصحاب السنن)',
    biographySources: ['تهذيب الكمال (35/254)', 'تقريب التهذيب (8664)', 'سير أعلام النبلاء (4/419)']
  },

  'sumayyah-albasriyyah': {
    id: 'sumayyah-albasriyyah',
    fullName: 'سمية البصرية (سمية مولاة قيس أو البصرية)',
    shortName: 'سمية البصرية',
    kunyahAndLaqab: 'سمية البصرية التابعية',
    nisbahAndCity: 'البصرية',
    birthYear: 'نحو 25 هـ',
    deathYear: 'نحو 95 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية من رواة صحيح مسلم',
    gender: 'female',
    aliases: ['سمية البصرية'],
    teacherIds: ['aishah-bint-abi-bakr'],
    documentedTeachers: ['أم المؤمنين عائشة رضي الله عنها'],
    studentIds: ['qatadah-ibn-diamah', 'shubah-ibn-alhajjaj'],
    documentedStudents: ['النضر بن شيبان', 'حميد الطويل', 'سعيد بن أبي عروبة', 'قتادة بن دعامة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'مقبولة (وثّقها ابن حبان)، أخرج لها مسلم في صحيحه وأبو داود والترمذي والنسائي.',
        source: 'تقريب التهذيب (رقم 8606)، وتهذيب الكمال (35/201)'
      }
    ],
    reliabilityGrade: 'ثقة / مقبولة (أخرج لها مسلم والسنن)',
    biographySources: ['تهذيب الكمال (35/201)', 'تقريب التهذيب (8606)']
  },

  'umm-kulthum-bint-abi-bakr': {
    id: 'umm-kulthum-bint-abi-bakr',
    fullName: 'أم كلثوم بنت أبي بكر الصديق التيمية القرشية',
    shortName: 'أم كلثوم بنت أبي بكر',
    kunyahAndLaqab: 'أخت أم المؤمنين عائشة رضي الله عنها',
    nisbahAndCity: 'المدنية (ولدت بعد وفاة أبي بكر الصديق)',
    birthYear: '13 هـ',
    deathYear: 'نحو 90 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة',
    gender: 'female',
    aliases: ['أم كلثوم بنت أبي بكر'],
    teacherIds: ['aishah-bint-abi-bakr'],
    documentedTeachers: ['أختها أم المؤمنين عائشة بنت أبي بكر رضي الله عنها'],
    studentIds: [],
    documentedStudents: ['المغيرة بن حكيم الصنعاني', 'طلحة بن عبد الله بن عثمان', 'موسى بن عقبة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'تابعية ثقة ولدت بعد وفاة أبيها الصديق، أخرج لها البخاري في الأدب المفرد والنسائي وابن ماجه.',
        source: 'تقريب التهذيب (رقم 8779)، وتهذيب الكمال (35/387)'
      }
    ],
    reliabilityGrade: 'ثقة',
    biographySources: ['تهذيب الكمال (35/387)', 'تقريب التهذيب (8779)']
  },

  'umm-alhasan-albasriyyah': {
    id: 'umm-alhasan-albasriyyah',
    fullName: 'خيرة أم الحسن البصري (مولاة أم سلمة)',
    shortName: 'خيرة أم الحسن البصري',
    kunyahAndLaqab: 'أم الحسن البصري',
    nisbahAndCity: 'المدنية ثم البصرية',
    birthYear: 'في عهد الخلفاء الراشدين',
    deathYear: 'نحو 85 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية فاضلة',
    gender: 'female',
    aliases: ['أم الحسن', 'خيرة أم الحسن'],
    teacherIds: ['umm-salamah', 'aishah-bint-abi-bakr'],
    documentedTeachers: ['أم المؤمنين أم سلمة', 'أم المؤمنين عائشة'],
    studentIds: [],
    documentedStudents: ['ابنها الحسن البصري', 'ثابت البناني', 'علي بن زيد بن جدعان'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'تابعية مقبولة من الثالثة، أخرج لها البخاري في الأدب المفرد والنسائي وابن ماجه.',
        source: 'تقريب التهذيب (رقم 8576)، وتهذيب الكمال (35/167)'
      }
    ],
    reliabilityGrade: 'صدوق / مقبولة',
    biographySources: ['تهذيب الكمال (35/167)', 'تقريب التهذيب (8576)']
  },

  'abdah-bint-abdalrahman': {
    id: 'abdah-bint-abdalrahman',
    fullName: 'عبدة بنت عبد الرحمن بن مصعب (وأم بكر بنت المسور بن مخرمة)',
    shortName: 'أم بكر بنت المسور',
    kunyahAndLaqab: 'أم بكر بنت المسور بن مخرمة الزهرية',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 45 هـ',
    deathYear: 'نحو 120 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من صغار التابعين وأتباع التابعين',
    gender: 'female',
    aliases: ['أم بكر بنت المسور'],
    teacherIds: ['aishah-bint-abi-bakr'],
    documentedTeachers: ['والدها المسور بن مخرمة رضي الله عنه', 'أم المؤمنين عائشة'],
    studentIds: ['ibn-shihab-alzuhri'],
    documentedStudents: ['ابنها عبد الله بن عبيد الله', 'عبد الله بن أبي بكر بن حزم', 'مسعود بن الحكم'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ المزي',
        statement: 'راوية مدنية موثّقة روت عن والدها المسور، أخرج لها البخاري في الأدب المفرد ومسلم وأصحاب السنن.',
        source: 'تهذيب الكمال (35/340)'
      }
    ],
    reliabilityGrade: 'ثقة / صدوق',
    biographySources: ['تهذيب الكمال (35/340)', 'تقريب التهذيب']
  },

  'zaynab-bint-kab': {
    id: 'zaynab-bint-kab',
    fullName: 'زينب بنت كعب بن عجرة الأنصارية (زوج أبي سعيد الخدري)',
    shortName: 'زينب بنت كعب بن عجرة',
    kunyahAndLaqab: 'زوج أبي سعيد الخدري رضي الله عنه',
    nisbahAndCity: 'المدنية',
    birthYear: 'نحو 20 هـ',
    deathYear: 'نحو 90 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعية ثقة',
    gender: 'female',
    aliases: ['زينب بنت كعب', 'زينب بنت كعب بن عجرة'],
    teacherIds: [],
    documentedTeachers: ['فريعة بنت مالك أخت أبي سعيد الخدري', 'زوجها أبو سعيد الخدري'],
    studentIds: [],
    documentedStudents: ['سعد بن إسحاق بن كعب بن عجرة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج لها الإمام مالك في الموطأ وأصحاب السنن الأربعة حديث سكنى المتوفى عنها زوجها.',
        source: 'تقريب التهذيب (رقم 8598)، وتهذيب الكمال (35/189)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج لها مالك والسنن الأربعة)',
    biographySources: ['تهذيب الكمال (35/189)', 'تقريب التهذيب (8598)']
  },

  'karimah-almarwaziyyah': {
    id: 'karimah-almarwaziyyah',
    fullName: 'كريمة بنت أحمد بن محمد المروزية المجاورة بمكة المكرمة',
    shortName: 'كريمة المروزية',
    kunyahAndLaqab: 'مسندة الحرم · راوية صحيح البخاري',
    nisbahAndCity: 'المروزية ثم المكية',
    birthYear: '365 هـ',
    deathYear: '463 هـ',
    tabaqah: 'musannif',
    tabaqahLabel: 'من مسندات الحديث الكبار — راوية صحيح البخاري',
    gender: 'female',
    aliases: ['كريمة المروزية', 'كريمة بنت أحمد المروزية'],
    teacherIds: [],
    documentedTeachers: ['أبو الهيثم الكشميهني (عن الفربري عن الإمام البخاري)', 'زاهر بن أحمد السرخسي'],
    studentIds: [],
    documentedStudents: ['الخطيب البغدادي', 'أبو الغنائم النرسي', 'أبو طالب الزينبي', 'أبو المظفر السمعاني'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ الذهبي',
        statement: 'الشيخة العالمة الفاضلة المسندة، كانت تفهم وتضبط وتقابل نسختها من صحيح البخاري بدقة بالغة، ولم تروِ شيئاً إلا عن أصلها.',
        source: 'سير أعلام النبلاء (18/233–235)'
      }
    ],
    reliabilityGrade: 'ثقة حجة ضابطة — من أعلام رواية صحيح البخاري',
    biographySources: ['سير أعلام النبلاء (18/233)', 'تاريخ بغداد للخطيب البغدادي']
  },

  // =========================================================================
  // 4. كبار التابعين وأتباع التابعين وشيوخ الصحيحين المرتبطين بأسانيد النساء والرجال
  // =========================================================================
  'urwah-ibn-alzubayr': {
    id: 'urwah-ibn-alzubayr',
    fullName: 'عروة بن الزبير بن العوام الأسدي القرشي',
    shortName: 'عروة بن الزبير',
    kunyahAndLaqab: 'أبو عبد الله · أحد الفقهاء السبعة وأعلم الناس بحديث عائشة',
    nisbahAndCity: 'المدني',
    birthYear: '23 هـ',
    deathYear: '94 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين — الفقهاء السبعة',
    gender: 'male',
    aliases: ['عروة', 'عروة بن الزبير'],
    teacherIds: ['aishah-bint-abi-bakr', 'asma-bint-abi-bakr', 'umm-salamah', 'zaynab-bint-abi-salamah', 'abu-hurairah'],
    documentedTeachers: ['خالته أم المؤمنين عائشة', 'أمه أسماء بنت أبي بكر', 'الزبير بن العوام', 'علي بن أبي طالب', 'أبو هريرة'],
    studentIds: ['hisham-ibn-urwah', 'ibn-shihab-alzuhri', 'yahya-ibn-said-alansari'],
    documentedStudents: ['ابنه هشام بن عروة', 'ابن شهاب الزهري', 'أبو الأسود يتيم عروة', 'يحيى بن سعيد الأنصاري'],
    jarhWaTadil: [
      {
        scholar: 'الإمام العجلي وابن سعد',
        statement: 'ثقة فقيه عالم كثير الحديث مأمون، أحد فقهاء المدينة السبعة.',
        source: 'تهذيب الكمال (20/11)، وتقريب التهذيب (رقم 4561)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه إمام ثبت (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (20/11)', 'تقريب التهذيب (4561)', 'سير أعلام النبلاء (4/421)']
  },

  'hisham-ibn-urwah': {
    id: 'hisham-ibn-urwah',
    fullName: 'هشام بن عروة بن الزبير بن العوام الأسدي القرشي',
    shortName: 'هشام بن عروة',
    kunyahAndLaqab: 'أبو المنذر · إمام أهل المدينة',
    nisbahAndCity: 'المدني ثم العراقي',
    birthYear: '61 هـ',
    deathYear: '146 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من أتباع التابعين (الطبقة الخامسة)',
    gender: 'male',
    aliases: ['هشام بن عروة'],
    teacherIds: ['urwah-ibn-alzubayr', 'fatimah-bint-almundhir'],
    documentedTeachers: ['أبوه عروة بن الزبير', 'زوجته فاطمة بنت المنذر بن الزبير', 'وهب بن كيسان', 'عبد الله بن الزبير'],
    studentIds: ['malik-ibn-anas', 'sufyan-althawri', 'sufyan-ibn-uyaynah', 'shubah-ibn-alhajjaj', 'hammad-ibn-zayd'],
    documentedStudents: ['مالك بن أنس', 'سفيان الثوري', 'سفيان بن عيينة', 'شعبة', 'الليث بن سعد', 'أبو أسامة', 'وكيع'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أبو حاتم الرازي',
        statement: 'ثقة إمام في الحديث.',
        source: 'الجرح والتعديل (9/64)، وتقريب التهذيب (رقم 7302)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه إمام (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (30/232)', 'تقريب التهذيب (7302)', 'سير أعلام النبلاء (6/34)']
  },

  'alqasim-ibn-muhammad': {
    id: 'alqasim-ibn-muhammad',
    fullName: 'القاسم بن محمد بن أبي بكر الصديق التيمي القرشي',
    shortName: 'القاسم بن محمد',
    kunyahAndLaqab: 'أبو محمد · أحد الفقهاء السبعة بالمدينة',
    nisbahAndCity: 'المدني',
    birthYear: '37 هـ',
    deathYear: '106 هـ (وقيل 107 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين — الفقهاء السبعة',
    gender: 'male',
    aliases: ['القاسم بن محمد', 'القاسم'],
    teacherIds: ['aishah-bint-abi-bakr', 'asma-bint-umays', 'ibn-umar', 'ibn-abbas'],
    documentedTeachers: ['عمته أم المؤمنين عائشة', 'أسماء بنت عميس', 'ابن عباس', 'ابن عمر', 'أبو هريرة'],
    studentIds: ['ibn-shihab-alzuhri', 'yahya-ibn-said-alansari', 'ayyub-alsakhtiyani', 'sad-ibn-ibrahim'],
    documentedStudents: ['ابنه عبد الرحمن بن القاسم', 'ابن شهاب الزهري', 'يحيى بن سعيد الأنصاري', 'أيوب السختياني', 'سعد بن إبراهيم', 'أفلح بن حميد'],
    jarhWaTadil: [
      {
        scholar: 'يحيى بن سعيد الأنصاري',
        statement: 'ما أدركنا بالمدينة أحداً نفضّله على القاسم بن محمد.',
        source: 'تهذيب الكمال (23/427)، وتقريب التهذيب (رقم 5480)'
      }
    ],
    reliabilityGrade: 'ثقة أحد الفقهاء القدوة (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (23/427)', 'تقريب التهذيب (5480)', 'سير أعلام النبلاء (5/53)']
  },

  'muhammad-ibn-sirin': {
    id: 'muhammad-ibn-sirin',
    fullName: 'أبو بكر محمد بن سيرين الأنصاري البصري',
    shortName: 'محمد بن سيرين',
    kunyahAndLaqab: 'أبو بكر · إمام أهل البصرة في الفقه والورع',
    nisbahAndCity: 'البصري',
    birthYear: '33 هـ',
    deathYear: '110 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين',
    gender: 'male',
    aliases: ['محمد بن سيرين', 'ابن سيرين'],
    teacherIds: ['abu-hurairah', 'anas-ibn-malik', 'umm-atiyyah', 'hafsah-bint-sirin', 'ibn-umar'],
    documentedTeachers: ['أبو هريرة', 'أنس بن مالك', 'أم عطية الأنصارية', 'أخته حفصة بنت سيرين', 'عبيدة السلماني', 'عمران بن حصين'],
    studentIds: ['ayyub-alsakhtiyani', 'qatadah-ibn-diamah', 'mansur-ibn-almutamir'],
    documentedStudents: ['أيوب السختياني', 'ابن عون', 'خالد الحذاء', 'هشام بن حسان', 'قتادة', 'سليمان التيمي'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة ثبت عابد كبير القدر كان لا يرى الرواية بالمعنى، من الثالثة.',
        source: 'تقريب التهذيب (رقم 5947)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت إمام (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (25/344)', 'تقريب التهذيب (5947)', 'سير أعلام النبلاء (4/606)']
  },

  'ayyub-alsakhtiyani': {
    id: 'ayyub-alsakhtiyani',
    fullName: 'أبو بكر أيوب بن أبي تميمة كيسان السختياني البصري',
    shortName: 'أيوب السختياني',
    kunyahAndLaqab: 'أبو بكر · سيد شباب أهل البصرة وفقيهها',
    nisbahAndCity: 'البصري',
    birthYear: '66 هـ',
    deathYear: '131 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من أئمة أتباع التابعين',
    gender: 'male',
    aliases: ['أيوب السختياني', 'أيوب بن أبي تميمة'],
    teacherIds: ['muhammad-ibn-sirin', 'hafsah-bint-sirin', 'alqasim-ibn-muhammad', 'muadhah-al-adawiyyah', 'aishah-bint-sad'],
    documentedTeachers: ['محمد بن سيرين', 'حفصة بنت سيرين', 'نافع مولى ابن عمر', 'أبو قلابة', 'عكرمة', 'الحسن البصري'],
    studentIds: ['hammad-ibn-zayd', 'ismail-ibn-ulayyah', 'sufyan-althawri', 'shubah-ibn-alhajjaj', 'malik-ibn-anas'],
    documentedStudents: ['حماد بن زيد', 'إسماعيل بن علية', 'سفيان الثوري', 'شعبة بن الحجاج', 'مالك بن أنس', 'عبد الوارث بن سعيد'],
    jarhWaTadil: [
      {
        scholar: 'شعبة بن الحجاج',
        statement: 'أيوب سيد الفقهاء.',
        source: 'تهذيب الكمال (3/457)، وتقريب التهذيب (رقم 610)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت حجة إمام (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (3/457)', 'تقريب التهذيب (610)', 'سير أعلام النبلاء (6/15)']
  },

  'saeed-ibn-almusayyib': {
    id: 'saeed-ibn-almusayyib',
    fullName: 'أبو محمد سعيد بن المسيب بن حزن المخزومي القرشي',
    shortName: 'سعيد بن المسيب',
    kunyahAndLaqab: 'سيد التابعين · فقيه الفقهاء',
    nisbahAndCity: 'المدني',
    birthYear: '15 هـ',
    deathYear: '94 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'سيد التابعين — أحد الفقهاء السبعة',
    gender: 'male',
    aliases: ['سعيد بن المسيب', 'ابن المسيب'],
    teacherIds: ['abu-hurairah', 'aishah-bint-abi-bakr', 'umm-salamah', 'khawlah-bint-hakim', 'umar-ibn-alkhattab'],
    documentedTeachers: ['أبو هريرة (صهره)', 'أم المؤمنين عائشة', 'أم سلمة', 'سعد بن أبي وقاص', 'زيد بن ثابت', 'عثمان بن عفان'],
    studentIds: ['ibn-shihab-alzuhri', 'qatadah-ibn-diamah', 'yahya-ibn-said-alansari'],
    documentedStudents: ['ابن شهاب الزهري', 'قتادة بن دعامة', 'يحيى بن سعيد الأنصاري', 'عمرو بن دينار', 'سعد بن إبراهيم'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد بن حنبل',
        statement: 'أفضل التابعين سعيد بن المسيب، ومرسلاته أصح المراسيل.',
        source: 'تهذيب الكمال (11/66)، وتقريب التهذيب (رقم 2396)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت فقيه جليل — سيد التابعين (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (11/66)', 'تقريب التهذيب (2396)', 'سير أعلام النبلاء (4/217)']
  },

  'al-aswad-ibn-yazid': {
    id: 'al-aswad-ibn-yazid',
    fullName: 'أبو عمرو الأسود بن يزيد بن قيس النخعي الكوفي',
    shortName: 'الأسود بن يزيد',
    kunyahAndLaqab: 'أبو عمرو · خال إبراهيم النخعي',
    nisbahAndCity: 'الكوفي',
    birthYear: 'مخضرم',
    deathYear: '75 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين المخضرمين',
    gender: 'male',
    aliases: ['الأسود بن يزيد', 'الأسود النخعي'],
    teacherIds: ['aishah-bint-abi-bakr', 'umar-ibn-alkhattab', 'ali-ibn-abi-talib', 'fatimah-bint-qays'],
    documentedTeachers: ['عبد الله بن مسعود', 'أم المؤمنين عائشة', 'أبو بكر الصديق', 'عمر بن الخطاب', 'معاذ بن جبل'],
    studentIds: [],
    documentedStudents: ['إبراهيم النخعي', 'أبو إسحاق السبيعي', 'الشعبي', 'عمارة بن عمير', 'ابنه عبد الرحمن بن الأسود'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'مخضرم ثقة مكثر فقيه عابد، من الثانية.',
        source: 'تقريب التهذيب (رقم 517)'
      }
    ],
    reliabilityGrade: 'ثقة مكثر فقيه (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (3/233)', 'تقريب التهذيب (517)']
  },

  'masruq-ibn-alajda': {
    id: 'masruq-ibn-alajda',
    fullName: 'أبو عائشة مسروق بن الأجدع بن مالك الهمداني الكوفي',
    shortName: 'مسروق بن الأجدع',
    kunyahAndLaqab: 'أبو عائشة · من كبار أصحاب ابن مسعود وعائشة',
    nisbahAndCity: 'الكوفي',
    birthYear: 'مخضرم',
    deathYear: '63 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين المخضرمين',
    gender: 'male',
    aliases: ['مسروق', 'مسروق بن الأجدع'],
    teacherIds: ['aishah-bint-abi-bakr', 'umar-ibn-alkhattab', 'ali-ibn-abi-talib'],
    documentedTeachers: ['عبد الله بن مسعود', 'أم المؤمنين عائشة', 'عمر بن الخطاب', 'علي بن أبي طالب', 'معاذ بن جبل'],
    studentIds: [],
    documentedStudents: ['الشعبي', 'إبراهيم النخعي', 'أبو وائل شقيق بن سلمة', 'أبو الضحى مسلم بن صبيح'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فقيه عابد مخضرم من الثانية، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 6604)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه عابد (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (27/451)', 'تقريب التهذيب (6604)']
  },

  'sulayman-ibn-yasar': {
    id: 'sulayman-ibn-yasar',
    fullName: 'أبو أيوب سليمان بن يسار الهلالي (مولى أم المؤمنين ميمونة)',
    shortName: 'سليمان بن يسار',
    kunyahAndLaqab: 'أبو أيوب · أحد الفقهاء السبعة بالمدينة',
    nisbahAndCity: 'المدني',
    birthYear: '34 هـ',
    deathYear: '107 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'من كبار التابعين — الفقهاء السبعة',
    gender: 'male',
    aliases: ['سليمان بن يسار'],
    teacherIds: ['maymunah-bint-alharith', 'aishah-bint-abi-bakr', 'umm-salamah', 'al-rubayyi-bint-muawwidh', 'abu-hurairah'],
    documentedTeachers: ['أم المؤمنين ميمونة', 'أم المؤمنين عائشة', 'أم سلمة', 'أبو هريرة', 'ابن عباس', 'ابن عمر'],
    studentIds: ['ibn-shihab-alzuhri', 'yahya-ibn-said-alansari'],
    documentedStudents: ['ابن شهاب الزهري', 'يحيى بن سعيد الأنصاري', 'أبو الزناد', 'نافع مولى ابن عمر', 'عمرو بن دينار'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فاضل أحد الفقهاء السبعة، من الثالثة.',
        source: 'تقريب التهذيب (رقم 2623)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه إمام (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (12/100)', 'تقريب التهذيب (2623)']
  },

  'kuraib-mawla-ibn-abbas': {
    id: 'kuraib-mawla-ibn-abbas',
    fullName: 'أبو رشدين كريب بن أبي مسلم الهاشمي مولى عبد الله بن عباس',
    shortName: 'كريب مولى ابن عباس',
    kunyahAndLaqab: 'أبو رشدين',
    nisbahAndCity: 'المدني',
    birthYear: 'نحو 20 هـ',
    deathYear: '98 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعي ثقة',
    gender: 'male',
    aliases: ['كريب', 'كريب مولى ابن عباس'],
    teacherIds: ['ibn-abbas', 'maymunah-bint-alharith', 'umm-alfadl', 'juwayriyah-bint-alharith', 'umm-salamah'],
    documentedTeachers: ['عبد الله بن عباس', 'أم المؤمنين ميمونة', 'أم الفضل بنت الحارث', 'جويرية بنت الحارث', 'أسامة بن زيد'],
    studentIds: ['ibn-shihab-alzuhri', 'salim-ibn-abi-aljad'],
    documentedStudents: ['موسى بن عقبة', 'سالم بن أبي الجعد', 'سلمة بن كهيل', 'محمد بن المنكدر', 'أبو النضر سالم'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 5624)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (24/222)', 'تقريب التهذيب (5624)']
  },

  'ibn-jurayj': {
    id: 'ibn-jurayj',
    fullName: 'أبو الوليد عبد الملك بن عبد العزيز بن جريج الأموي المكي',
    shortName: 'ابن جريج',
    kunyahAndLaqab: 'إمام أهل مكة وأول من صنّف فيها',
    nisbahAndCity: 'المكي',
    birthYear: '80 هـ',
    deathYear: '150 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من كبار أتباع التابعين',
    gender: 'male',
    aliases: ['ابن جريج', 'عبد الملك بن عبد العزيز بن جريج'],
    teacherIds: ['ata-ibn-abi-rabah', 'ibn-shihab-alzuhri', 'safiyyah-bint-shaybah'],
    documentedTeachers: ['عطاء بن أبي رباح (لازمه ثماني عشرة سنة)', 'نافع', 'عمرو بن دينار', 'الزهري'],
    studentIds: ['sufyan-ibn-uyaynah', 'yahya-ibn-said-alqattan'],
    documentedStudents: ['سفيان بن عيينة', 'يحيى بن سعيد القطان', 'عبد الرزاق الصنعاني', 'حجاج بن محمد الأعور', 'روح بن عبادة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فقيه فاضل وكان يدلس ويرسل، واحتج به البخاري ومسلم إذا صرّح بالسماع.',
        source: 'تقريب التهذيب (رقم 4193)'
      }
    ],
    reliabilityGrade: 'ثقة فقيه حافظ (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (18/338)', 'تقريب التهذيب (4193)']
  },

  'al-layth-ibn-sad': {
    id: 'al-layth-ibn-sad',
    fullName: 'أبو الحارث الليث بن سعد بن عبد الرحمن الفهمي المصري',
    shortName: 'الليث بن سعد',
    kunyahAndLaqab: 'إمام أهل مصر وفقيهها',
    nisbahAndCity: 'المصري',
    birthYear: '94 هـ',
    deathYear: '175 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من كبار أئمة أتباع التابعين',
    gender: 'male',
    aliases: ['الليث بن سعد', 'الليث'],
    teacherIds: ['ibn-shihab-alzuhri', 'yahya-ibn-said-alansari', 'hisham-ibn-urwah'],
    documentedTeachers: ['ابن شهاب الزهري', 'نافع', 'عطاء', 'يزيد بن أبي حبيب', 'بكير بن الأشج'],
    studentIds: ['qutaybah-ibn-said'],
    documentedStudents: ['قتيبة بن سعيد', 'عبد الله بن وهب', 'أبو صالح كاتب الليث', 'يحيى بن بكير', 'سعيد بن أبي مريم'],
    jarhWaTadil: [
      {
        scholar: 'الإمام الشافعي',
        statement: 'الليث أفقه من مالك إلا أن أصحابه لم يقوموا به.',
        source: 'سير أعلام النبلاء (8/156)، وتقريب التهذيب (رقم 5684)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت فقيه إمام مشهور (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (24/255)', 'تقريب التهذيب (5684)', 'سير أعلام النبلاء (8/136)']
  },

  'abu-bakr-ibn-abi-shaybah': {
    id: 'abu-bakr-ibn-abi-shaybah',
    fullName: 'الحافظ أبو بكر عبد الله بن محمد بن أبي شيبة العبسي الكوفي',
    shortName: 'أبو بكر بن أبي شيبة',
    kunyahAndLaqab: 'صاحب المصنّف · شيخ مسلم وابن ماجه',
    nisbahAndCity: 'الكوفي',
    birthYear: '159 هـ',
    deathYear: '235 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'شيخ المصنّفين (صاحب المصنّف)',
    gender: 'male',
    aliases: ['أبو بكر بن أبي شيبة', 'ابن أبي شيبة'],
    teacherIds: ['sufyan-ibn-uyaynah', 'ismail-ibn-ulayyah', 'alamash'],
    documentedTeachers: ['سفيان بن عيينة', 'وكيع بن الجراح', 'أبو أسامة', 'إسماعيل بن علية', 'عبد الله بن نمير'],
    studentIds: [],
    documentedStudents: ['الإمام مسلم (أكثر عنه جداً)', 'البخاري', 'أبو داود', 'ابن ماجه', 'أبو زرعة الرازي'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة حافظ صاحب تصانيف، من العاشرة.',
        source: 'تقريب التهذيب (رقم 3585)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ إمام (شيخ مسلم والبخاري)',
    biographySources: ['تهذيب الكمال (16/34)', 'تقريب التهذيب (3585)']
  },

  'ishaq-ibn-rahawayh': {
    id: 'ishaq-ibn-rahawayh',
    fullName: 'الإمام أبو يعقوب إسحاق بن إبراهيم بن مخلد الحنظلي المروزي (ابن راهويه)',
    shortName: 'إسحاق بن إبراهيم (ابن راهويه)',
    kunyahAndLaqab: 'أمير المؤمنين في الحديث · إمام خراسان',
    nisbahAndCity: 'المروزي ثم النيسابوري',
    birthYear: '161 هـ',
    deathYear: '238 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'شيخ المصنّفين (أحد أئمة الإسلام)',
    gender: 'male',
    aliases: ['إسحاق بن إبراهيم', 'إسحاق بن راهويه', 'إسحاق بن إبراهيم الحنظلي'],
    teacherIds: ['sufyan-ibn-uyaynah', 'ismail-ibn-ulayyah', 'yahya-ibn-said-alqattan'],
    documentedTeachers: ['سفيان بن عيينة', 'عبد الله بن المبارك', 'جرير بن عبد الحميد', 'وكيع', 'النضر بن شميل'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري', 'الإمام مسلم', 'أبو داود', 'الترمذي', 'النسائي', 'أحمد بن حنبل'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد بن حنبل',
        statement: 'لم يعبر الجسر إلى خراسان مثل إسحاق.',
        source: 'تهذيب الكمال (2/373)، وتقريب التهذيب (رقم 331)'
      }
    ],
    reliabilityGrade: 'ثقة حافظ مجتهد إمام (شيخ أصحاب الكتب الستة)',
    biographySources: ['تهذيب الكمال (2/373)', 'تقريب التهذيب (331)']
  },

  'yahya-ibn-yahya-altamimi': {
    id: 'yahya-ibn-yahya-altamimi',
    fullName: 'أبو زكريا يحيى بن يحيى بن بكر التميمي الحنظلي النيسابوري',
    shortName: 'يحيى بن يحيى التميمي',
    kunyahAndLaqab: 'شيخ خراسان وأكبر شيوخ الإمام مسلم',
    nisbahAndCity: 'النيسابوري',
    birthYear: '142 هـ',
    deathYear: '226 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'شيخ المصنّفين (شيخ البخاري ومسلم)',
    gender: 'male',
    aliases: ['يحيى بن يحيى', 'يحيى بن يحيى التميمي'],
    teacherIds: ['malik-ibn-anas', 'al-layth-ibn-sad', 'sufyan-ibn-uyaynah', 'hammad-ibn-zayd'],
    documentedTeachers: ['مالك بن أنس', 'الليث بن سعد', 'سفيان بن عيينة', 'حماد بن زيد', 'هشيم بن بشير'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري', 'الإمام مسلم', 'إسحاق بن راهويه', 'محمد بن يحيى الذهلي'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد بن حنبل',
        statement: 'ما أخرجت خراسان بعد ابن المبارك مثل يحيى بن يحيى.',
        source: 'تهذيب الكمال (32/32)، وتقريب التهذيب (رقم 7650)'
      }
    ],
    reliabilityGrade: 'ثقة ثبت إمام قدوة (شيخ البخاري ومسلم)',
    biographySources: ['تهذيب الكمال (32/32)', 'تقريب التهذيب (7650)']
  },

  'sad-ibn-ibrahim': {
    id: 'sad-ibn-ibrahim',
    fullName: 'سعد بن إبراهيم بن عبد الرحمن بن عوف الزهري المدني',
    shortName: 'سعد بن إبراهيم الزهري',
    kunyahAndLaqab: 'أبو إسحاق · قاضي المدينة',
    nisbahAndCity: 'المدني',
    birthYear: '55 هـ',
    deathYear: '125 هـ (وقيل 127 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'من صغار التابعين — قاضي المدينة',
    gender: 'male',
    aliases: ['سعد بن إبراهيم', 'سعد بن إبراهيم الزهري'],
    teacherIds: ['alqasim-ibn-muhammad', 'urwah-ibn-alzubayr', 'saeed-ibn-almusayyib'],
    documentedTeachers: ['القاسم بن محمد', 'عروة بن الزبير', 'سعيد بن المسيب', 'أبو سلمة بن عبد الرحمن'],
    studentIds: ['ibrahim-ibn-sad', 'shubah-ibn-alhajjaj', 'sufyan-althawri'],
    documentedStudents: ['ابنه إبراهيم بن سعد', 'شعبة', 'سفيان الثوري', 'سفيان بن عيينة'],
    jarhWaTadil: [
      {
        scholar: 'الإمام أحمد بن حنبل والعجلي',
        statement: 'ثقة فاضل عابد، من الخامسة، أخرج له الجماعة.',
        source: 'تهذيب الكمال (10/242)، وتقريب التهذيب (رقم 2219)'
      }
    ],
    reliabilityGrade: 'ثقة فاضل عابد (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (10/242)', 'تقريب التهذيب (2219)']
  },

  'ibrahim-ibn-sad': {
    id: 'ibrahim-ibn-sad',
    fullName: 'أبو إسحاق إبراهيم بن سعد بن إبراهيم بن عبد الرحمن بن عوف الزهري',
    shortName: 'إبراهيم بن سعد الزهري',
    kunyahAndLaqab: 'أبو إسحاق الزهري',
    nisbahAndCity: 'المدني ثم البغدادي',
    birthYear: '108 هـ',
    deathYear: '183 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من أتباع التابعين (الطبقة الثامنة)',
    gender: 'male',
    aliases: ['إبراهيم بن سعد', 'إبراهيم بن سعد الزهري'],
    teacherIds: ['sad-ibn-ibrahim', 'ibn-shihab-alzuhri'],
    documentedTeachers: ['أبوه سعد بن إبراهيم', 'ابن شهاب الزهري', 'صالح بن كيسان', 'هشام بن عروة'],
    studentIds: ['yaqub-ibn-ibrahim'],
    documentedStudents: ['ابنه يعقوب بن إبراهيم', 'أحمد بن حنبل', 'شعبة', 'الليث بن سعد'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة حجة، من الثامنة، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 177)'
      }
    ],
    reliabilityGrade: 'ثقة حجة (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (2/88)', 'تقريب التهذيب (177)']
  },

  'yaqub-ibn-ibrahim': {
    id: 'yaqub-ibn-ibrahim',
    fullName: 'أبو يوسف يعقوب بن إبراهيم بن سعد بن إبراهيم الزهري',
    shortName: 'يعقوب بن إبراهيم بن سعد',
    kunyahAndLaqab: 'أبو يوسف الزهري',
    nisbahAndCity: 'المدني ثم البغدادي',
    birthYear: 'نحو 136 هـ',
    deathYear: '208 هـ',
    tabaqah: 'shaykh-musannif',
    tabaqahLabel: 'شيخ المصنّفين (الطبقة التاسعة)',
    gender: 'male',
    aliases: ['يعقوب بن إبراهيم', 'يعقوب بن إبراهيم بن سعد'],
    teacherIds: ['ibrahim-ibn-sad', 'al-layth-ibn-sad'],
    documentedTeachers: ['أبوه إبراهيم بن سعد', 'الليث بن سعد', 'شعبة بن الحجاج'],
    studentIds: [],
    documentedStudents: ['الإمام البخاري', 'أحمد بن حنبل', 'يحيى بن معين', 'أبو خيثمة زهير بن حرب'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة فاضل من التاسعة، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 7811)'
      }
    ],
    reliabilityGrade: 'ثقة فاضل (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (32/306)', 'تقريب التهذيب (7811)']
  },

  'salim-ibn-abi-aljad': {
    id: 'salim-ibn-abi-aljad',
    fullName: 'سالم بن أبي الجعد الأشجعي الغطفاني الكوفي',
    shortName: 'سالم بن أبي الجعد',
    kunyahAndLaqab: 'ثقة أهل الكوفة',
    nisbahAndCity: 'الكوفي',
    birthYear: 'نحو 25 هـ',
    deathYear: '97 هـ (وقيل 100 هـ)',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعي ثقة',
    gender: 'male',
    aliases: ['سالم بن أبي الجعد'],
    teacherIds: ['kuraib-mawla-ibn-abbas', 'ibn-abbas', 'anas-ibn-malik'],
    documentedTeachers: ['كريب مولى ابن عباس', 'ابن عباس', 'جابر بن عبد الله', 'أنس بن مالك'],
    studentIds: ['alamash', 'mansur-ibn-almutamir'],
    documentedStudents: ['سليمان الأعمش', 'منصور بن المعتمر', 'قتادة', 'الحكم بن عتيبة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة وكان يرسل كثيراً، من الثالثة، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 2171)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (10/130)', 'تقريب التهذيب (2171)']
  },

  'anbasah-ibn-abi-sufyan': {
    id: 'anbasah-ibn-abi-sufyan',
    fullName: 'عنبسة بن أبي سفيان صخر بن حرب الأموي القرشي',
    shortName: 'عنبسة بن أبي سفيان',
    kunyahAndLaqab: 'أبو الوليد · أخو أم المؤمنين أم حبيبة',
    nisbahAndCity: 'المكي ثم الشامي',
    birthYear: 'في عهد النبي ﷺ',
    deathYear: 'نحو 50 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعي ثقة (أخو أم حبيبة)',
    gender: 'male',
    aliases: ['عنبسة بن أبي سفيان'],
    teacherIds: ['umm-habibah'],
    documentedTeachers: ['أخته أم المؤمنين أم حبيبة رضي الله عنها'],
    studentIds: ['amr-ibn-aws'],
    documentedStudents: ['عمرو بن أوس الثقفي', 'عطاء بن أبي رباح', 'يعلى بن أمية'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة، أخرج له مسلم وأبو داود والترمذي والنسائي وابن ماجه.',
        source: 'تقريب التهذيب (رقم 5224)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج له مسلم والأربعة)',
    biographySources: ['تهذيب الكمال (22/418)', 'تقريب التهذيب (5224)']
  },

  'amr-ibn-aws': {
    id: 'amr-ibn-aws',
    fullName: 'عمرو بن أوس بن أبي أوس الثقفي الطائفي',
    shortName: 'عمرو بن أوس الثقفي',
    kunyahAndLaqab: 'أبو عثمان الثقفي',
    nisbahAndCity: 'الطائفي',
    birthYear: 'نحو 20 هـ',
    deathYear: 'نحو 90 هـ',
    tabaqah: 'tabii',
    tabaqahLabel: 'تابعي ثقة',
    gender: 'male',
    aliases: ['عمرو بن أوس'],
    teacherIds: ['anbasah-ibn-abi-sufyan'],
    documentedTeachers: ['عنبسة بن أبي سفيان', 'عبد الله بن عمرو بن العاص'],
    studentIds: ['al-numan-ibn-salim'],
    documentedStudents: ['النعمان بن سالم', 'عمرو بن دينار', 'عطاء بن أبي رباح'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من الثالثة، أخرج له الجماعة.',
        source: 'تقريب التهذيب (رقم 5007)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج له الجماعة)',
    biographySources: ['تهذيب الكمال (21/547)', 'تقريب التهذيب (5007)']
  },

  'al-numan-ibn-salim': {
    id: 'al-numan-ibn-salim',
    fullName: 'النعمان بن سالم الطائفي',
    shortName: 'النعمان بن سالم',
    kunyahAndLaqab: 'الطائفي الثقة',
    nisbahAndCity: 'الطائفي',
    birthYear: 'نحو 55 هـ',
    deathYear: 'نحو 125 هـ',
    tabaqah: 'atba-tabii',
    tabaqahLabel: 'من صغار التابعين وأتباع التابعين',
    gender: 'male',
    aliases: ['النعمان بن سالم'],
    teacherIds: ['amr-ibn-aws'],
    documentedTeachers: ['عمرو بن أوس الثقفي', 'أوس بن أوس الثقفي'],
    studentIds: ['shubah-ibn-alhajjaj', 'sufyan-althawri'],
    documentedStudents: ['شعبة بن الحجاج', 'سفيان الثوري', 'حماد بن سلمة'],
    jarhWaTadil: [
      {
        scholar: 'الحافظ ابن حجر',
        statement: 'ثقة من السادسة، أخرج له مسلم والأربعة.',
        source: 'تقريب التهذيب (رقم 7164)'
      }
    ],
    reliabilityGrade: 'ثقة (أخرج له مسلم والأربعة)',
    biographySources: ['تهذيب الكمال (29/442)', 'تقريب التهذيب (7164)']
  }
};
