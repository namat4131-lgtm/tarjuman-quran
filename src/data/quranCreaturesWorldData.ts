import { sanitizeIslamicText, sanitizeQuranText } from '../utils/arabicTextSanitizer';

export type QuranCreatureCategoryId =
  | 'animals'
  | 'insects'
  | 'plants'
  | 'human-body'
  | 'birds'
  | 'other-creations';

export type CreatureMotionKind =
  | 'walk-bob'
  | 'flutter'
  | 'crawl-wiggle'
  | 'sway'
  | 'heartbeat'
  | 'ripple-glow';

export interface QuranCreatureCategoryMeta {
  id: QuranCreatureCategoryId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentHex: string;
  softBgLight: string;
  softBgDark: string;
  stageTintLight: string;
  stageTintDark: string;
}

export interface QuranCreatureItem {
  id: string;
  categoryId: QuranCreatureCategoryId;
  name: string;
  /** Exact Arabic word/term as mentioned in the Quran */
  quranTerm: string;
  /** Key mapped to the bespoke faceless 3D-shaded vector artwork */
  artKey: string;
  /** Natural motion triggered on tap */
  motionKind: CreatureMotionKind;
  /** Verbatim full Quranic Ayah text from the Mushaf */
  quranVerse: string;
  /** Verified Surah name (without "سورة " prefix so formatting is uniform) */
  surahName: string;
  /** Verified Surah number (1..114) */
  surahNumber: number;
  /** Verified Ayah number within the Surah */
  ayahNumber: number;
  /** Very simple, warm, age-appropriate explanation for children */
  childExplanation: string;
  /** Short gentle reflection/takeaway for the child */
  wonderNote: string;
  /** Optional custom recitation audio URL override */
  customAudioUrl?: string;
  /** Optional interactive zone key for human body diagram */
  bodyZoneKey?: string;
}

export interface QuranCreatureReciter {
  id: string;
  name: string;
  folder: string;
}

export const QURAN_CREATURE_RECITERS: QuranCreatureReciter[] = [
  {
    id: 'minshawy',
    name: 'الشيخ محمد صديق المنشاوي',
    folder: 'Minshawy_Murattal_128kbps'
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    folder: 'Husary_128kbps'
  },
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    folder: 'Alafasy_128kbps'
  }
];

export function buildCreatureRecitationUrls(
  surahNumber: number,
  ayahNumber: number,
  preferredReciterId = 'minshawy',
  customAudioUrl?: string
): string[] {
  const s = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const a = String(Math.max(1, Math.floor(ayahNumber))).padStart(3, '0');
  const ordered = [
    ...QURAN_CREATURE_RECITERS.filter((r) => r.id === preferredReciterId),
    ...QURAN_CREATURE_RECITERS.filter((r) => r.id !== preferredReciterId)
  ];
  const urls = ordered.map((r) => `https://everyayah.com/data/${r.folder}/${s}${a}.mp3`);
  if (customAudioUrl && customAudioUrl.trim().length > 0) {
    return [customAudioUrl.trim(), ...urls];
  }
  return urls;
}

export const QURAN_CREATURE_CATEGORIES: QuranCreatureCategoryMeta[] = [
  {
    id: 'animals',
    order: 1,
    title: 'الحيوانات',
    shortTitle: 'الحيوانات',
    subtitle: 'حيوانات كريمة ذُكرت في آيات القرآن الكريم',
    accentHex: '#B4692D',
    softBgLight: '#FBF3EA',
    softBgDark: '#231C16',
    stageTintLight: '#F4E5D3',
    stageTintDark: '#2D241C'
  },
  {
    id: 'insects',
    order: 2,
    title: 'الحشرات',
    shortTitle: 'الحشرات',
    subtitle: 'مخلوقات دقيقة تدل على بديع صنع الله',
    accentHex: '#9A7418',
    softBgLight: '#FBF7E8',
    softBgDark: '#232014',
    stageTintLight: '#F3E9C9',
    stageTintDark: '#2E2A1A'
  },
  {
    id: 'plants',
    order: 3,
    title: 'النباتات والأشجار',
    shortTitle: 'النباتات',
    subtitle: 'أشجار وثمار مباركة أنبتها الله في الأرض',
    accentHex: '#2E6F5E',
    softBgLight: '#EDF6F2',
    softBgDark: '#16241F',
    stageTintLight: '#D8ECE3',
    stageTintDark: '#1E312A'
  },
  {
    id: 'human-body',
    order: 4,
    title: 'الإنسان وأعضاء الجسم',
    shortTitle: 'جسم الإنسان',
    subtitle: 'نعم الله في خلق الإنسان وأعضائه العجيبة',
    accentHex: '#35698B',
    softBgLight: '#EEF5FA',
    softBgDark: '#162129',
    stageTintLight: '#D9E9F4',
    stageTintDark: '#1E2D38'
  },
  {
    id: 'birds',
    order: 5,
    title: 'الطيور',
    shortTitle: 'الطيور',
    subtitle: 'طيور تحلّق في السماء بقدرة الله تعالى',
    accentHex: '#3D7A6E',
    softBgLight: '#EDF7F5',
    softBgDark: '#152422',
    stageTintLight: '#D7EDE8',
    stageTintDark: '#1D312E'
  },
  {
    id: 'other-creations',
    order: 6,
    title: 'مخلوقات أخرى في القرآن',
    shortTitle: 'مخلوقات أخرى',
    subtitle: 'آيات كونية ومخلوقات عظيمة في البر والبحر والسماء',
    accentHex: '#56648F',
    softBgLight: '#F1F3FA',
    softBgDark: '#191D29',
    stageTintLight: '#DFE4F4',
    stageTintDark: '#23283A'
  }
];

function createVerifiedItem(item: QuranCreatureItem): QuranCreatureItem {
  return {
    ...item,
    name: sanitizeIslamicText(item.name),
    quranTerm: sanitizeIslamicText(item.quranTerm),
    quranVerse: sanitizeQuranText(item.quranVerse),
    surahName: sanitizeIslamicText(item.surahName),
    childExplanation: sanitizeIslamicText(item.childExplanation),
    wonderNote: sanitizeIslamicText(item.wonderNote)
  };
}

const RAW_QURAN_CREATURES: QuranCreatureItem[] = [
  // ===========================================================================
  // 1. الحيوانات (10 verified Quranic animals)
  // ===========================================================================
  {
    id: 'animal-camel',
    categoryId: 'animals',
    name: 'الجمل',
    quranTerm: 'الْإِبِلِ',
    artKey: 'camel',
    motionKind: 'walk-bob',
    quranVerse: 'أَفَلَا يَنظُرُونَ إِلَى الْإِبِلِ كَيْفَ خُلِقَتْ',
    surahName: 'الغاشية',
    surahNumber: 88,
    ayahNumber: 17,
    childExplanation:
      'يدعونا الله تعالى للتأمل في خلق الجمل العجيب؛ فهو يصبر على حر الصحراء والعطش، ويمشي على الرمال بسهولة، وينفع الناس في سفرهم وحياتهم.',
    wonderNote: 'خُلق الجمل بسنام وخف عريض ليكون سفينة الصحراء الصبورة.'
  },
  {
    id: 'animal-cow',
    categoryId: 'animals',
    name: 'البقرة',
    quranTerm: 'بَقَرَةٌ',
    artKey: 'cow',
    motionKind: 'walk-bob',
    quranVerse:
      'قَالُوا ادْعُ لَنَا رَبَّكَ يُبَيِّن لَّنَا مَا لَوْنُهَا ۚ قَالَ إِنَّهُ يَقُولُ إِنَّهَا بَقَرَةٌ صَفْرَاءُ فَاقِعٌ لَّوْنُهَا تَسُرُّ النَّاظِرِينَ',
    surahName: 'البقرة',
    surahNumber: 2,
    ayahNumber: 69,
    childExplanation:
      'ذكر الله البقرة في أطول سورة في القرآن الكريم وسمّاها باسمها، وهي من النعم التي خلقها الله لنا لننتفع بحليبها الطيب ولحمها.',
    wonderNote: 'أطول سورة في القرآن الكريم تحمل اسم سورة البقرة.'
  },
  {
    id: 'animal-sheep',
    categoryId: 'animals',
    name: 'الغنم',
    quranTerm: 'غَنَمِي',
    artKey: 'sheep',
    motionKind: 'walk-bob',
    quranVerse:
      'قَالَ هِيَ عَصَايَ أَتَوَكَّأُ عَلَيْهَا وَأَهُشُّ بِهَا عَلَىٰ غَنَمِي وَلِيَ فِيهَا مَآرِبُ أُخْرَىٰ',
    surahName: 'طه',
    surahNumber: 20,
    ayahNumber: 18,
    childExplanation:
      'كان نبي الله موسى عليه السلام يرعى الغنم برفق ورحمة، والغنم حيوانات وديعة تعطينا الحليب والصوف والدفء.',
    wonderNote: 'رعاية الغنم علّمت الأنبياء الصبر والرفق والرحمة.'
  },
  {
    id: 'animal-elephant',
    categoryId: 'animals',
    name: 'الفيل',
    quranTerm: 'الْفِيلِ',
    artKey: 'elephant',
    motionKind: 'walk-bob',
    quranVerse: 'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ',
    surahName: 'الفيل',
    surahNumber: 105,
    ayahNumber: 1,
    childExplanation:
      'تذكر لنا سورة الفيل كيف حفظ الله بيته الحرام الكعبة المشرفة من الجيش الكبير الذي جاء بالفيل، لأن الله قوي يحمي بيته.',
    wonderNote: 'للفيل جسم ضخم وخرطوم طويل، وهو مخلوق عظيم يدل على قدرة الله.'
  },
  {
    id: 'animal-dog',
    categoryId: 'animals',
    name: 'الكلب',
    quranTerm: 'وَكَلْبُهُم',
    artKey: 'dog',
    motionKind: 'walk-bob',
    quranVerse:
      'وَتَحْسَبُهُمْ أَيْقَاظًا وَهُمْ رُقُودٌ ۚ وَنُقَلِّبُهُمْ ذَاتَ الْيَمِينِ وَذَاتَ الشِّمَالِ ۖ وَكَلْبُهُم بَاسِطٌ ذِرَاعَيْهِ بِالْوَصِيدِ ۚ لَوِ اطَّلَعْتَ عَلَيْهِمْ لَوَلَّيْتَ مِنْهُمْ فِرَارًا وَلَمُلِئْتَ مِنْهُمْ رُعْبًا',
    surahName: 'الكهف',
    surahNumber: 18,
    ayahNumber: 18,
    childExplanation:
      'كان مع الفتية المؤمنين في قصة أصحاب الكهف كلب وفيّ يجلس عند باب الكهف، فذكره الله في القرآن الكريم لصحبته لأهل الصلاح.',
    wonderNote: 'الوفاء ومصاحبة الأخيار خلق جميل يحبه الله.'
  },
  {
    id: 'animal-donkey',
    categoryId: 'animals',
    name: 'الحمار',
    quranTerm: 'الْحَمِيرِ',
    artKey: 'donkey',
    motionKind: 'walk-bob',
    quranVerse:
      'وَاقْصِدْ فِي مَشْيِكَ وَاغْضُضْ مِن صَوْتِكَ ۚ إِنَّ أَنكَرَ الْأَصْوَاتِ لَصَوْتُ الْحَمِيرِ',
    surahName: 'لقمان',
    surahNumber: 31,
    ayahNumber: 19,
    childExplanation:
      'نصح لقمان الحكيم ابنه بأن يمشي بأدب ويتكلم بصوت هادئ لطيف، وشبّه الصوت العالي المزعج بصوت الحمار؛ والحمار حيوان صبور يساعد الناس في حمل الأثقال.',
    wonderNote: 'الحديث بصوت هادئ ولطيف من أجمل أخلاق الطفل المسلم.'
  },
  {
    id: 'animal-horse',
    categoryId: 'animals',
    name: 'الخيل',
    quranTerm: 'وَالْخَيْلَ',
    artKey: 'horse',
    motionKind: 'walk-bob',
    quranVerse:
      'وَالْخَيْلَ وَالْبِغَالَ وَالْحَمِيرَ لِتَرْكَبُوهَا وَزِينَةً ۚ وَيَخْلُقُ مَا لَا تَعْلَمُونَ',
    surahName: 'النحل',
    surahNumber: 16,
    ayahNumber: 8,
    childExplanation:
      'خلق الله الخيل السريعة القوية ليركبها الناس في السفر ولتكون زينة جميلة في الأرض، وهي من نعم الله الكثيرة علينا.',
    wonderNote: 'الخيل حيوانات أصيلة وسريعة الجري جميلة المنظر.'
  },
  {
    id: 'animal-wolf',
    categoryId: 'animals',
    name: 'الذئب',
    quranTerm: 'الذِّئْبُ',
    artKey: 'wolf',
    motionKind: 'walk-bob',
    quranVerse:
      'قَالَ إِنِّي لَيَحْزُنُنِي أَن تَذْهَبُوا بِهِ وَأَخَافُ أَن يَأْكُلَهُ الذِّئْبُ وَأَنتُمْ عَنْهُ غَافِلُونَ',
    surahName: 'يوسف',
    surahNumber: 12,
    ayahNumber: 13,
    childExplanation:
      'ذُكر الذئب في قصة نبي الله يوسف عليه السلام حين خاف والده يعقوب عليه السلام عليه، وقد حفظ الله يوسف عليه السلام برعايته.',
    wonderNote: 'الذئب حيوان بري يعيش في الصحاري والجبال، والله يحفظ من يتوكل عليه.'
  },
  {
    id: 'animal-monkey',
    categoryId: 'animals',
    name: 'القرد',
    quranTerm: 'قِرَدَةً',
    artKey: 'monkey',
    motionKind: 'walk-bob',
    quranVerse:
      'وَلَقَدْ عَلِمْتُمُ الَّذِينَ اعْتَدَوْا مِنكُمْ فِي السَّبْتِ فَقُلْنَا لَهُمْ كُونُوا قِرَدَةً خَاسِئِينَ',
    surahName: 'البقرة',
    surahNumber: 2,
    ayahNumber: 65,
    childExplanation:
      'ذُكرت القردة في قصة القرية التي خالفت أمر الله، وهي تذكّرنا دائماً بأهمية طاعة الله والالتزام بأوامره.',
    wonderNote: 'طاعة الله والصدق في القول والعمل يجلبان الخير والبركة.'
  },
  {
    id: 'animal-lion',
    categoryId: 'animals',
    name: 'الأسد (القسورة)',
    quranTerm: 'قَسْوَرَةٍ',
    artKey: 'lion',
    motionKind: 'walk-bob',
    quranVerse: 'فَرَّتْ مِن قَسْوَرَةٍ',
    surahName: 'المدثر',
    surahNumber: 74,
    ayahNumber: 51,
    childExplanation:
      '«القسورة» من أسماء الأسد في اللغة العربية؛ وقد ذكره الله في القرآن الكريم للدلالة على قوته وهيبته بين الحيوانات.',
    wonderNote: 'كلمة «قسورة» في القرآن الكريم تعني الأسد القوي.'
  },

  // ===========================================================================
  // 2. الحشرات (8 verified Quranic insects)
  // ===========================================================================
  {
    id: 'insect-bee',
    categoryId: 'insects',
    name: 'النحل',
    quranTerm: 'النَّحْلِ',
    artKey: 'bee',
    motionKind: 'flutter',
    quranVerse:
      'وَأَوْحَىٰ رَبُّكَ إِلَى النَّحْلِ أَنِ اتَّخِذِي مِنَ الْجِبَالِ بُيُوتًا وَمِنَ الشَّجَرِ وَمِمَّا يَعْرِشُونَ',
    surahName: 'النحل',
    surahNumber: 16,
    ayahNumber: 68,
    childExplanation:
      'ألهم الله النحلة الصغيرة كيف تبني بيوتها السداسية المتقنة وتجمع رحيق الأزهار لتصنع لنا عسلاً لذيذاً فيه شفاء للناس.',
    wonderNote: 'تعمل النحلات بنظام وتعاون عجيب داخل الخلية.'
  },
  {
    id: 'insect-ant',
    categoryId: 'insects',
    name: 'النمل',
    quranTerm: 'النَّمْلِ',
    artKey: 'ant',
    motionKind: 'crawl-wiggle',
    quranVerse:
      'حَتَّىٰ إِذَا أَتَوْا عَلَىٰ وَادِ النَّمْلِ قَالَتْ نَمْلَةٌ يَا أَيُّهَا النَّمْلُ ادْخُلُوا مَسَاكِنَكُمْ لَا يَحْطِمَنَّكُمْ سُلَيْمَانُ وَجُنُودُهُ وَهُمْ لَا يَشْعُرُونَ',
    surahName: 'النمل',
    surahNumber: 27,
    ayahNumber: 18,
    childExplanation:
      'نادت نملة ذكية إخوتها النمل ليدخلوا بيوتهم حتى لا يدوسهم جيش نبي الله سليمان عليه السلام، فسمعها سليمان وتبسم وشكر الله.',
    wonderNote: 'النمل مخلوق نشيط ومنظم يحب التعاون ومساعدة غيره.'
  },
  {
    id: 'insect-spider',
    categoryId: 'insects',
    name: 'العنكبوت',
    quranTerm: 'الْعَنكَبُوتِ',
    artKey: 'spider',
    motionKind: 'crawl-wiggle',
    quranVerse:
      'مَثَلُ الَّذِينَ اتَّخَذُوا مِن دُونِ اللَّهِ أَوْلِيَاءَ كَمَثَلِ الْعَنكَبُوتِ اتَّخَذَتْ بَيْتًا ۖ وَإِنَّ أَوْهَنَ الْبُيُوتِ لَبَيْتُ الْعَنكَبُوتِ ۖ لَوْ كَانُوا يَعْلَمُونَ',
    surahName: 'العنكبوت',
    surahNumber: 29,
    ayahNumber: 41,
    childExplanation:
      'ينسج العنكبوت خيوطاً دقيقة وجميلة، لكن بيته ضعيف لا يحمي من المطر أو الريح، وتعلّمنا الآية أن القوة الحقيقية تكون بالتوكل على الله وحده.',
    wonderNote: 'سُمّيت سورة كاملة في القرآن الكريم باسم سورة العنكبوت.'
  },
  {
    id: 'insect-mosquito',
    categoryId: 'insects',
    name: 'البعوض',
    quranTerm: 'بَعُوضَةً',
    artKey: 'mosquito',
    motionKind: 'flutter',
    quranVerse:
      'إِنَّ اللَّهَ لَا يَسْتَحْيِي أَن يَضْرِبَ مَثَلًا مَّا بَعُوضَةً فَمَا فَوْقَهَا ۚ فَأَمَّا الَّذِينَ آمَنُوا فَيَعْلَمُونَ أَنَّهُ الْحَقُّ مِن رَّبِّهِمْ ۖ وَأَمَّا الَّذِينَ كَفَرُوا فَيَقُولُونَ مَاذَا أَرَادَ اللَّهُ بِهَٰذَا مَثَلًا ۘ يُضِلُّ بِهِ كَثِيرًا وَيَهْدِي بِهِ كَثِيرًا ۚ وَمَا يُضِلُّ بِهِ إِلَّا الْفَاسِقِينَ',
    surahName: 'البقرة',
    surahNumber: 2,
    ayahNumber: 26,
    childExplanation:
      'رغم أن البعوضة صغيرة جداً، فإن الله خلق لها أجنحة وأجهزة دقيقة تدهش العلماء، وتذكّرنا أن الله عظيم يخلق الصغير والكبير بإتقان.',
    wonderNote: 'كل مخلوق مهما صغر حجمه فيه دقة عجيبة تدل على الخالق.'
  },
  {
    id: 'insect-fly',
    categoryId: 'insects',
    name: 'الذباب',
    quranTerm: 'ذُبَابًا',
    artKey: 'fly',
    motionKind: 'flutter',
    quranVerse:
      'يَا أَيُّهَا النَّاسُ ضُرِبَ مَثَلٌ فَاسْتَمِعُوا لَهُ ۚ إِنَّ الَّذِينَ تَدْعُونَ مِن دُونِ اللَّهِ لَن يَخْلُقُوا ذُبَابًا وَلَوِ اجْتَمَعُوا لَهُ ۖ وَإِن يَسْلُبْهُمُ الذُّبَابُ شَيْئًا لَّا يَسْتَنقِذُوهُ مِنْهُ ۚ ضَعُفَ الطَّالِبُ وَالْمَطْلُوبُ',
    surahName: 'الحج',
    surahNumber: 22,
    ayahNumber: 73,
    childExplanation:
      'تبيّن لنا هذه الآية أن الله وحده هو الخالق؛ فلا يستطيع أحد غير الله أن يخلق حتى ذبابة صغيرة بكل ما فيها من أجنحة وحركة سريعة.',
    wonderNote: 'وحده الله القادر على خلق الحياة في أصغر المخلوقات.'
  },
  {
    id: 'insect-locust',
    categoryId: 'insects',
    name: 'الجراد',
    quranTerm: 'جَرَادٌ',
    artKey: 'locust',
    motionKind: 'flutter',
    quranVerse:
      'خُشَّعًا أَبْصَارُهُمْ يَخْرُجُونَ مِنَ الْأَجْدَاثِ كَأَنَّهُمْ جَرَادٌ مُّنتَشِرٌ',
    surahName: 'القمر',
    surahNumber: 54,
    ayahNumber: 7,
    childExplanation:
      'الجراد حشرة تطير وتقفز في أسراب كثيرة منتشرة في السماء، وقد ضرب الله بها مثلاً في القرآن لكثرة عددها وانتشارها.',
    wonderNote: 'للجراد أرجل خلفية طويلة تساعده على القفز مسافات كبيرة.'
  },
  {
    id: 'insect-louse',
    categoryId: 'insects',
    name: 'القُمَّل',
    quranTerm: 'وَالْقُمَّلَ',
    artKey: 'louse',
    motionKind: 'crawl-wiggle',
    quranVerse:
      'فَأَرْسَلْنَا عَلَيْهِمُ الطُّوفَانَ وَالْجَرَادَ وَالْقُمَّلَ وَالضَّفَادِعَ وَالدَّمَ آيَاتٍ مُّفَصَّلَاتٍ فَاسْتَكْبَرُوا وَكَانُوا قَوْمًا مُّجْرِمِينَ',
    surahName: 'الأعراف',
    surahNumber: 7,
    ayahNumber: 133,
    childExplanation:
      'القُمَّل حشرة صغيرة جداً أرسلها الله آية واضحة لقوم فرعون حين ظلموا وكذّبوا نبي الله موسى عليه السلام، ليعلم الجميع أن كل المخلوقات بأمر الله.',
    wonderNote: 'المخلوقات الصغيرة كلها جنود لله تخضع لأمره سبحانه.'
  },
  {
    id: 'insect-moth',
    categoryId: 'insects',
    name: 'الفراش',
    quranTerm: 'كَالْفَرَاشِ',
    artKey: 'moth',
    motionKind: 'flutter',
    quranVerse: 'يَوْمَ يَكُونُ النَّاسُ كَالْفَرَاشِ الْمَبْثُوثِ',
    surahName: 'القارعة',
    surahNumber: 101,
    ayahNumber: 4,
    childExplanation:
      'الفراش حشرة رقيقة ذات أجنحة جميلة تطير بخفة وتنتشر في كل مكان، وقد ذكرها الله في سورة القارعة بأسلوب واضح قريب من الأذهان.',
    wonderNote: 'أجنحة الفراش الرقيقة مرسومة بألوان وأشكال بديعة من صنع الله.'
  },

  // ===========================================================================
  // 3. النباتات والأشجار (9 verified Quranic plants & trees)
  // ===========================================================================
  {
    id: 'plant-palms',
    categoryId: 'plants',
    name: 'النخيل',
    quranTerm: 'نَّخِيلٍ',
    artKey: 'palm-grove',
    motionKind: 'sway',
    quranVerse:
      'فَأَنشَأْنَا لَكُم بِهِ جَنَّاتٍ مِّن نَّخِيلٍ وَأَعْنَابٍ لَّكُمْ فِيهَا فَوَاكِهُ كَثِيرَةٌ وَمِنْهَا تَأْكُلُونَ',
    surahName: 'المؤمنون',
    surahNumber: 23,
    ayahNumber: 19,
    childExplanation:
      'أنبت الله لنا بساتين جميلة من النخيل بماء المطر، فتعطينا الظل والثمار اللذيذة التي نتغذى عليها ونشكر الله على نعمه.',
    wonderNote: 'بساتين النخيل تُثمر التمر المغذي وتصمد أمام حر الصيف.'
  },
  {
    id: 'plant-olive',
    categoryId: 'plants',
    name: 'الزيتون',
    quranTerm: 'وَالزَّيْتُونَ',
    artKey: 'olive',
    motionKind: 'sway',
    quranVerse:
      'يُنبِتُ لَكُم بِهِ الزَّرْعَ وَالزَّيْتُونَ وَالنَّخِيلَ وَالْأَعْنَابَ وَمِن كُلِّ الثَّمَرَاتِ ۗ إِنَّ فِي ذَٰلِكَ لَآيَةً لِّقَوْمٍ يَتَفَكَّرُونَ',
    surahName: 'النحل',
    surahNumber: 16,
    ayahNumber: 11,
    childExplanation:
      'شجرة الزيتون شجرة مباركة خضراء طوال العام، تعطينا ثمار الزيتون وزيت الزيتون الصحي النافع للجسم.',
    wonderNote: 'شجرة الزيتون تعيش مئات السنين وتبقى أوراقها خضراء.'
  },
  {
    id: 'plant-fig',
    categoryId: 'plants',
    name: 'التين',
    quranTerm: 'وَالتِّينِ',
    artKey: 'fig',
    motionKind: 'sway',
    quranVerse: 'وَالتِّينِ وَالزَّيْتُونِ',
    surahName: 'التين',
    surahNumber: 95,
    ayahNumber: 1,
    childExplanation:
      'أقسم الله تعالى بالتين والزيتون في أول سورة التين، لبيان بركتهما وفائدتهما العظيمة للناس، والتين فاكهة حلوة ومفيدة جداً.',
    wonderNote: 'سُمّيت سورة قصيرة وجميلة في القرآن الكريم باسم سورة التين.'
  },
  {
    id: 'plant-grape',
    categoryId: 'plants',
    name: 'العنب',
    quranTerm: 'وَأَعْنَابًا',
    artKey: 'grape',
    motionKind: 'sway',
    quranVerse: 'وَحَدَائِقَ وَأَعْنَابًا',
    surahName: 'النبأ',
    surahNumber: 78,
    ayahNumber: 32,
    childExplanation:
      'العنب فاكهة لذيذة تنمو في عناقيد جميلة، ذكرها الله من نعم الدنيا ومن نعيم الجنة الذي أعده للمؤمنين الصالحين.',
    wonderNote: 'تنمو حبات العنب متجمعة معاً في عناقيد حلوة المذاق.'
  },
  {
    id: 'plant-pomegranate',
    categoryId: 'plants',
    name: 'الرمان',
    quranTerm: 'وَرُمَّانٌ',
    artKey: 'pomegranate',
    motionKind: 'sway',
    quranVerse: 'فِيهِمَا فَاكِهَةٌ وَنَخْلٌ وَرُمَّانٌ',
    surahName: 'الرحمن',
    surahNumber: 55,
    ayahNumber: 68,
    childExplanation:
      'الرمان ثمرة رائعة مليئة بالحبات الحمراء المرتبة بانتظام داخل قشرتها، وقد ذكره الله تعالى من فواكه الجنة في سورة الرحمن.',
    wonderNote: 'حبات الرمان مرصوصة داخل الثمرة بترتيب بديع يسبّح لله.'
  },
  {
    id: 'plant-date-palm',
    categoryId: 'plants',
    name: 'النخل',
    quranTerm: 'النَّخْلَةِ',
    artKey: 'date-palm',
    motionKind: 'sway',
    quranVerse: 'وَهُزِّي إِلَيْكِ بِجِذْعِ النَّخْلَةِ تُسَاقِطْ عَلَيْكِ رُطَبًا جَنِيًّا',
    surahName: 'مريم',
    surahNumber: 19,
    ayahNumber: 25,
    childExplanation:
      'أكرم الله السيدة مريم عليها السلام بشجرة النخل التي أسقطت لها رُطباً طازجاً لذيذاً، والنخلة شجرة عالية ومباركة تنفع الناس بكل أجزائها.',
    wonderNote: 'الرُطب والتمر من أطيب الثمار التي تعطينا الطاقة والنشاط.'
  },
  {
    id: 'plant-crops',
    categoryId: 'plants',
    name: 'الزرع',
    quranTerm: 'زَرْعًا',
    artKey: 'crops',
    motionKind: 'sway',
    quranVerse:
      'أَوَلَمْ يَرَوْا أَنَّا نَسُوقُ الْمَاءَ إِلَى الْأَرْضِ الْجُرُزِ فَنُخْرِجُ بِهِ زَرْعًا تَأْكُلُ مِنْهُ أَنْعَامُهُمْ وَأَنفُسُهُمْ ۖ أَفَلَا يُبْصِرُونَ',
    surahName: 'السجدة',
    surahNumber: 32,
    ayahNumber: 27,
    childExplanation:
      'يُنزل الله المطر على الأرض اليابسة فيُخرج منها الزرع الأخضر والسنابل، ليأكل منه الإنسان والحيوان ويشكروا الله على رزقه.',
    wonderNote: 'بذرة صغيرة وقطرات مطر تصبح بقدرة الله حقلاً أخضر مليئاً بالخير.'
  },
  {
    id: 'plant-gourd',
    categoryId: 'plants',
    name: 'اليقطين',
    quranTerm: 'يَقْطِينٍ',
    artKey: 'gourd',
    motionKind: 'sway',
    quranVerse: 'وَأَنبَتْنَا عَلَيْهِ شَجَرَةً مِّن يَقْطِينٍ',
    surahName: 'الصافات',
    surahNumber: 37,
    ayahNumber: 146,
    childExplanation:
      'عندما خرج نبي الله يونس عليه السلام من بطن الحوت متعباً، أنبت الله له شجرة اليقطين بأوراقها العريضة اللطيفة لتظلله وتحميه وتغذيه.',
    wonderNote: 'اليقطين (القرع) نبات ذو أوراق عريضة ناعمة وثمرة مغذية.'
  },
  {
    id: 'plant-sidr',
    categoryId: 'plants',
    name: 'السدر',
    quranTerm: 'سِدْرٍ',
    artKey: 'sidr',
    motionKind: 'sway',
    quranVerse: 'فِي سِدْرٍ مَّخْضُودٍ',
    surahName: 'الواقعة',
    surahNumber: 56,
    ayahNumber: 28,
    childExplanation:
      'شجرة السدر شجرة ظليلة طيبة تنمو في البلاد الدافئة، وقد ذكر الله سدر الجنة أنه ناعم بلا شوك وظله جميل ومريح.',
    wonderNote: 'لشجرة السدر أوراق خضراء جميلة وثمار صغيرة حلوة تُعرف بالنبق.'
  },

  // ===========================================================================
  // 4. الإنسان وأعضاء الجسم (11 verified Quranic human organs)
  // ===========================================================================
  {
    id: 'body-heart',
    categoryId: 'human-body',
    name: 'القلب',
    quranTerm: 'الْقُلُوبُ',
    artKey: 'heart',
    motionKind: 'heartbeat',
    bodyZoneKey: 'heart',
    quranVerse:
      'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    surahName: 'الرعد',
    surahNumber: 13,
    ayahNumber: 28,
    childExplanation:
      'خلق الله القلب في صدورنا لينبض بالحياة ليل نهار، وهو يرتاح ويهدأ ويفرح عندما نذكر الله تعالى ونحب الخير.',
    wonderNote: 'ذكر الله يجعل القلب مطمئناً سعيداً بعيداً عن الخوف.'
  },
  {
    id: 'body-eye',
    categoryId: 'human-body',
    name: 'العين',
    quranTerm: 'عَيْنَيْنِ',
    artKey: 'eye',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'eye',
    quranVerse: 'أَلَمْ نَجْعَل لَّهُ عَيْنَيْنِ',
    surahName: 'البلد',
    surahNumber: 90,
    ayahNumber: 8,
    childExplanation:
      'أنعم الله علينا بنعمة البصر والعينين لنرى جمال السماء والأرض، ونقرأ القرآن الكريم، ونتعرف على من نحبهم.',
    wonderNote: 'نشكر الله على نعمة البصر بأن ننظر إلى كل ما هو طيب ونافع.'
  },
  {
    id: 'body-ear',
    categoryId: 'human-body',
    name: 'الأذن',
    quranTerm: 'أُذُنٌ',
    artKey: 'ear',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'ear',
    quranVerse: 'لِنَجْعَلَهَا لَكُمْ تَذْكِرَةً وَتَعِيَهَا أُذُنٌ وَاعِيَةٌ',
    surahName: 'الحاقة',
    surahNumber: 69,
    ayahNumber: 12,
    childExplanation:
      'خلق الله الأذن لنسمع بها كلام الله الجميل ونصائح والدينا وأصوات الطبيعة من حولنا، ونفهم بها العلم النافع.',
    wonderNote: 'الأذن الواعية تسمع الخير وتفهمه وتعمل به.'
  },
  {
    id: 'body-tongue',
    categoryId: 'human-body',
    name: 'اللسان',
    quranTerm: 'وَلِسَانًا',
    artKey: 'tongue',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'tongue',
    quranVerse: 'وَلِسَانًا وَشَفَتَيْنِ',
    surahName: 'البلد',
    surahNumber: 90,
    ayahNumber: 9,
    childExplanation:
      'منحنا الله اللسان والشفتين لننطق بالكلام الطيب، ونتلو القرآن، ونقول الصدق، وندعو الله، ونشكر الناس.',
    wonderNote: 'الكلمة الطيبة التي ننطق بها بلساننا صدقة يحبها الله.'
  },
  {
    id: 'body-hand',
    categoryId: 'human-body',
    name: 'اليد',
    quranTerm: 'أَيْدِيهِمْ',
    artKey: 'hand',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'hand',
    quranVerse: 'لِيَأْكُلُوا مِن ثَمَرِهِ وَمَا عَمِلَتْهُ أَيْدِيهِمْ ۖ أَفَلَا يَشْكُرُونَ',
    surahName: 'يس',
    surahNumber: 36,
    ayahNumber: 35,
    childExplanation:
      'خلق الله لنا اليدين لنكتب بهما ونتعلم، ونساعد والدينا، ونأكل بيميننا، ونصنع الأشياء المفيدة.',
    wonderNote: 'اليد الكريمة تساعد الآخرين وتحافظ على النظافة والنظام.'
  },
  {
    id: 'body-face',
    categoryId: 'human-body',
    name: 'الوجه',
    quranTerm: 'وَجْهَهُ',
    artKey: 'face',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'face',
    quranVerse:
      'بَلَىٰ مَنْ أَسْلَمَ وَجْهَهُ لِلَّهِ وَهُوَ مُحْسِنٌ فَلَهُ أَجْرُهُ عِندَ رَبِّهِ وَلَا خَوْفٌ عَلَيْهِمْ وَلَا هُمْ يَحْزَنُونَ',
    surahName: 'البقرة',
    surahNumber: 2,
    ayahNumber: 112,
    childExplanation:
      'يُقصد بإسلام الوجه لله أن نتجه بقلوبنا وأعمالنا كلها لله وحده بإخلاص وإحسان، ونحافظ على وضوء الوجه ونظافته في كل صلاة.',
    wonderNote: 'غسل الوجه في الوضوء يجدد النشاط ويطهرنا للصلاة.'
  },
  {
    id: 'body-head',
    categoryId: 'human-body',
    name: 'الرأس',
    quranTerm: 'الرَّأْسُ',
    artKey: 'head',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'head',
    quranVerse:
      'قَالَ رَبِّ إِنِّي وَهَنَ الْعَظْمُ مِنِّي وَاشْتَعَلَ الرَّأْسُ شَيْبًا وَلَمْ أَكُن بِدُعَائِكَ رَبِّ شَقِيًّا',
    surahName: 'مريم',
    surahNumber: 19,
    ayahNumber: 4,
    childExplanation:
      'دعا نبي الله زكريا عليه السلام ربه بأدب وتواضع حين كبر في السن وابيضّ شعر رأسه؛ وفي الرأس يوجد العقل الذي نفكر ونتعلم به.',
    wonderNote: 'الله يحب أن ندعوه دائماً في صغرنا وكبرنا.'
  },
  {
    id: 'body-skin',
    categoryId: 'human-body',
    name: 'الجلد',
    quranTerm: 'جُلُودُهُمْ',
    artKey: 'skin',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'skin',
    quranVerse:
      'اللَّهُ نَزَّلَ أَحْسَنَ الْحَدِيثِ كِتَابًا مُّتَشَابِهًا مَّثَانِيَ تَقْشَعِرُّ مِنْهُ جُلُودُ الَّذِينَ يَخْشَوْنَ رَبَّهُمْ ثُمَّ تَلِينُ جُلُودُهُمْ وَقُلُوبُهُمْ إِلَىٰ ذِكْرِ اللَّهِ ۚ ذَٰلِكَ هُدَى اللَّهِ يَهْدِي بِهِ مَن يَشَاءُ ۚ وَمَن يُضْلِلِ اللَّهُ فَمَا لَهُ مِنْ هَادٍ',
    surahName: 'الزمر',
    surahNumber: 39,
    ayahNumber: 23,
    childExplanation:
      'الجلد غطاء لطيف يحمي جسمنا كله ويجعلنا نشعر بالدفء والبرودة، وعندما نسمع القرآن ترتاح قلوبنا وتهدأ جلودنا بذكر الله.',
    wonderNote: 'الجلد هو الدرع الطبيعي الذي يحفظ جسم الإنسان بقدرة الله.'
  },
  {
    id: 'body-fingers',
    categoryId: 'human-body',
    name: 'الأصابع',
    quranTerm: 'بَنَانَهُ',
    artKey: 'fingers',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'fingers',
    quranVerse: 'بَلَىٰ قَادِرِينَ عَلَىٰ أَن نُّسَوِّيَ بَنَانَهُ',
    surahName: 'القيامة',
    surahNumber: 75,
    ayahNumber: 4,
    childExplanation:
      '«البنان» هي أطراف الأصابع وبصماتها الدقيقة؛ وقد خلق الله لكل إنسان في العالم بصمة أصابع فريدة لا تتشابه مع أحد غيره.',
    wonderNote: 'لا يوجد شخصان في الدنيا لهما بصمة الأصابع نفسها!'
  },
  {
    id: 'body-forehead',
    categoryId: 'human-body',
    name: 'الجبهة',
    quranTerm: 'جِبَاهُهُمْ',
    artKey: 'forehead',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'forehead',
    quranVerse:
      'يَوْمَ يُحْمَىٰ عَلَيْهَا فِي نَارِ جَهَنَّمَ فَتُكْوَىٰ بِهَا جِبَاهُهُمْ وَجُنُوبُهُمْ وَظُهُورُهُمْ ۖ هَٰذَا مَا كَنَزْتُمْ لِأَنفُسِكُمْ فَذُوقُوا مَا كُنتُمْ تَكْنِزُونَ',
    surahName: 'التوبة',
    surahNumber: 9,
    ayahNumber: 35,
    childExplanation:
      'ذكرت الآية الجبهة لتحثّنا على الكرم ومساعدة المحتاجين وعدم البخل بالمال؛ والجبهة هي المكان الكريم الذي نضعه على الأرض في السجود لله تعالى.',
    wonderNote: 'أقرب ما يكون العبد من ربه وهو ساجد يضع جبهته لله.'
  },
  {
    id: 'body-chest',
    categoryId: 'human-body',
    name: 'الصدر',
    quranTerm: 'صَدْرَكَ',
    artKey: 'chest',
    motionKind: 'ripple-glow',
    bodyZoneKey: 'chest',
    quranVerse: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ',
    surahName: 'الشرح',
    surahNumber: 94,
    ayahNumber: 1,
    childExplanation:
      'يحمي الصدر القلب والرئتين، وعندما يشرح الله صدر الإنسان يملؤه بالسكينة والهدوء والرضا وحب الإيمان.',
    wonderNote: 'ندعو الله دائماً بدعاء موسى عليه السلام: رب اشرح لي صدري.'
  },

  // ===========================================================================
  // 5. الطيور (6 verified Quranic birds)
  // ===========================================================================
  {
    id: 'bird-hoopoe',
    categoryId: 'birds',
    name: 'الهدهد',
    quranTerm: 'الْهُدْهُدَ',
    artKey: 'hoopoe',
    motionKind: 'flutter',
    quranVerse: 'وَتَفَقَّدَ الطَّيْرَ فَقَالَ مَا لِيَ لَا أَرَى الْهُدْهُدَ أَمْ كَانَ مِنَ الْغَائِبِينَ',
    surahName: 'النمل',
    surahNumber: 27,
    ayahNumber: 20,
    childExplanation:
      'الهدهد طائر جميل له تاج من الريش على رأسه، كان ضمن جيش الطير مع نبي الله سليمان عليه السلام ونقل إليه خبراً مهماً بأمانة.',
    wonderNote: 'الأمانة ونقل الأخبار الصحيحة صفة جميلة نتعلمها من قصة الهدهد.'
  },
  {
    id: 'bird-crow',
    categoryId: 'birds',
    name: 'الغراب',
    quranTerm: 'غُرَابًا',
    artKey: 'crow',
    motionKind: 'flutter',
    quranVerse:
      'فَبَعَثَ اللَّهُ غُرَابًا يَبْحَثُ فِي الْأَرْضِ لِيُرِيَهُ كَيْفَ يُوَارِي سَوْءَةَ أَخِيهِ ۚ قَالَ يَا وَيْلَتَىٰ أَعَجَزْتُ أَنْ أَكُونَ مِثْلَ هَٰذَا الْغُرَابِ فَأُوَارِيَ سَوْءَةَ أَخِي ۖ فَأَصْبَحَ مِنَ النَّادِمِينَ',
    surahName: 'المائدة',
    surahNumber: 5,
    ayahNumber: 31,
    childExplanation:
      'الغراب طائر ذكي أرسله الله في قصة ابني آدم ليحفر في الأرض برفق ويعلّم الإنسان كيف يُكرم الميت بدفنه في التراب.',
    wonderNote: 'الغراب من أذكى الطيور التي خلقها الله تعالى.'
  },
  {
    id: 'bird-quail',
    categoryId: 'birds',
    name: 'السلوى',
    quranTerm: 'وَالسَّلْوَىٰ',
    artKey: 'quail',
    motionKind: 'flutter',
    quranVerse:
      'وَظَلَّلْنَا عَلَيْكُمُ الْغَمَامَ وَأَنزَلْنَا عَلَيْكُمُ الْمَنَّ وَالسَّلْوَىٰ ۖ كُلُوا مِن طَيِّبَاتِ مَا رَزَقْنَاكُمْ ۖ وَمَا ظَلَمُونَا وَلَٰكِن كَانُوا أَنفُسَهُمْ يَظْلِمُونَ',
    surahName: 'البقرة',
    surahNumber: 2,
    ayahNumber: 57,
    childExplanation:
      'السلوى طائر صغير طيب اللحم يشبه السمان، رزق الله به بني إسرائيل في الصحراء بفضله ورحمته.',
    wonderNote: 'الله هو الرزاق الذي يُطعم عباده ومخلوقاته في كل مكان.'
  },
  {
    id: 'bird-ababil',
    categoryId: 'birds',
    name: 'الطير الأبابيل',
    quranTerm: 'طَيْرًا أَبَابِيلَ',
    artKey: 'ababil',
    motionKind: 'flutter',
    quranVerse: 'وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ',
    surahName: 'الفيل',
    surahNumber: 105,
    ayahNumber: 3,
    childExplanation:
      'أرسل الله جماعات متتابعة من الطيور لحماية الكعبة المشرفة من أصحاب الفيل، فحفظ الله بيته الحرام بقدرته العظيمة.',
    wonderNote: '«أبابيل» تعني جماعات كثيرة من الطيور تأتي متتابعة في السماء.'
  },
  {
    id: 'bird-sky-birds',
    categoryId: 'birds',
    name: 'الطير في السماء',
    quranTerm: 'الطَّيْرِ',
    artKey: 'sky-bird',
    motionKind: 'flutter',
    quranVerse:
      'أَلَمْ يَرَوْا إِلَى الطَّيْرِ مُسَخَّرَاتٍ فِي جَوِّ السَّمَاءِ مَا يُمْسِكُهُنَّ إِلَّا اللَّهُ ۗ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يُؤْمِنُونَ',
    surahName: 'النحل',
    surahNumber: 16,
    ayahNumber: 79,
    childExplanation:
      'تطير الطيور في الهواء العالي دون أن تسقط، لأن الله خلق لها أجنحة خفيفة وقوانين طيران بديعة يحفظها بها في السماء.',
    wonderNote: 'كلما رأيت طيراً يطير في السماء تذكّر قدرة الله تعالى.'
  },
  {
    id: 'bird-saffat',
    categoryId: 'birds',
    name: 'الطير الصافّات',
    quranTerm: 'صَافَّاتٍ',
    artKey: 'soaring-bird',
    motionKind: 'flutter',
    quranVerse:
      'أَوَلَمْ يَرَوْا إِلَى الطَّيْرِ فَوْقَهُمْ صَافَّاتٍ وَيَقْبِضْنَ ۚ مَا يُمْسِكُهُنَّ إِلَّا الرَّحْمَٰنُ ۚ إِنَّهُ بِكُلِّ شَيْءٍ بَصِيرٌ',
    surahName: 'الملك',
    surahNumber: 67,
    ayahNumber: 19,
    childExplanation:
      'تبسط الطيور أجنحتها في السماء ثم تضمّها لتحلّق برشاقة، والله الرحمن هو الذي يمسكها في الهواء بلطفه وقدرته.',
    wonderNote: 'الطيور تسبّح الله تعالى وتطير في السماء بأمره.'
  },

  // ===========================================================================
  // 6. مخلوقات أخرى ذكرت في القرآن (8 verified Quranic creations)
  // ===========================================================================
  {
    id: 'other-whale',
    categoryId: 'other-creations',
    name: 'الحوت',
    quranTerm: 'الْحُوتُ',
    artKey: 'whale',
    motionKind: 'walk-bob',
    quranVerse: 'فَالْتَقَمَهُ الْحُوتُ وَهُوَ مُلِيمٌ',
    surahName: 'الصافات',
    surahNumber: 37,
    ayahNumber: 142,
    childExplanation:
      'ابتلع الحوت الكبير نبي الله يونس عليه السلام بأمر الله دون أن يؤذيه، فلما سبّح يونس ربه ودعاه أخرجه الله سالماً إلى الشاطئ.',
    wonderNote: 'التسبيح والدعاء ينجيان المؤمن من كل شدة بإذن الله.'
  },
  {
    id: 'other-frog',
    categoryId: 'other-creations',
    name: 'الضفادع',
    quranTerm: 'وَالضَّفَادِعَ',
    artKey: 'frog',
    motionKind: 'walk-bob',
    quranVerse:
      'فَأَرْسَلْنَا عَلَيْهِمُ الطُّوفَانَ وَالْجَرَادَ وَالْقُمَّلَ وَالضَّفَادِعَ وَالدَّمَ آيَاتٍ مُّفَصَّلَاتٍ فَاسْتَكْبَرُوا وَكَانُوا قَوْمًا مُّجْرِمِينَ',
    surahName: 'الأعراف',
    surahNumber: 7,
    ayahNumber: 133,
    childExplanation:
      'الضفدع مخلوق صغير يعيش قرب الماء وعلى اليابسة ويقفز بخفة، وقد ذكره الله ضمن الآيات التي أراها لقوم فرعون.',
    wonderNote: 'تستطيع الضفادع السباحة في الماء والقفز بمهارة على الأرض.'
  },
  {
    id: 'other-serpent',
    categoryId: 'other-creations',
    name: 'الثعبان',
    quranTerm: 'ثُعْبَانٌ',
    artKey: 'serpent',
    motionKind: 'crawl-wiggle',
    quranVerse: 'فَأَلْقَىٰ عَصَاهُ فَإِذَا هِيَ ثُعْبَانٌ مُّبِينٌ',
    surahName: 'الأعراف',
    surahNumber: 7,
    ayahNumber: 107,
    childExplanation:
      'من معجزات نبي الله موسى عليه السلام أن الله حوّل عصاه الخشبية إلى ثعبان حقيقي واضح ليعلم الناس أنه رسول من عند الله.',
    wonderNote: 'المعجزة أمر خارق يظهره الله على يد أنبيائه تأييداً للحق.'
  },
  {
    id: 'other-sun',
    categoryId: 'other-creations',
    name: 'الشمس',
    quranTerm: 'وَالشَّمْسُ',
    artKey: 'sun',
    motionKind: 'ripple-glow',
    quranVerse: 'وَالشَّمْسُ تَجْرِي لِمُسْتَقَرٍّ لَّهَا ۚ ذَٰلِكَ تَقْدِيرُ الْعَزِيزِ الْعَلِيمِ',
    surahName: 'يس',
    surahNumber: 36,
    ayahNumber: 38,
    childExplanation:
      'خلق الله الشمس لتنير لنا النهار وتعطينا الدفء وتساعد النباتات على النمو، وهي تتحرك بنظام دقيق لا يتغير أبداً.',
    wonderNote: 'كل صباح تشرق الشمس بنظام بديع من تقدير الله العليم.'
  },
  {
    id: 'other-moon',
    categoryId: 'other-creations',
    name: 'القمر',
    quranTerm: 'وَالْقَمَرَ',
    artKey: 'moon',
    motionKind: 'ripple-glow',
    quranVerse: 'وَالْقَمَرَ قَدَّرْنَاهُ مَنَازِلَ حَتَّىٰ عَادَ كَالْعُرْجُونِ الْقَدِيمِ',
    surahName: 'يس',
    surahNumber: 36,
    ayahNumber: 39,
    childExplanation:
      'ينير القمر سماء الليل بنور هادئ، ويتغير شكله خلال الشهر من هلال رفيع إلى بدر مكتمل، وبذلك نعرف الشهور الهجرية ورمضان والأعياد.',
    wonderNote: 'بمنازل القمر نعرف بداية شهر رمضان وموعد العيد.'
  },
  {
    id: 'other-mountains',
    categoryId: 'other-creations',
    name: 'الجبال',
    quranTerm: 'وَالْجِبَالَ',
    artKey: 'mountains',
    motionKind: 'ripple-glow',
    quranVerse: 'وَالْجِبَالَ أَوْتَادًا',
    surahName: 'النبأ',
    surahNumber: 78,
    ayahNumber: 7,
    childExplanation:
      'خلق الله الجبال الشامخة وثبّت بها الأرض كما تثبّت الأوتاد الخيمة، لتكون الأرض هادئة ومستقرة نعيش عليها بأمان.',
    wonderNote: 'للجبال جذور عميقة تحت الأرض تحفظ توازنها بقدرة الله.'
  },
  {
    id: 'other-sea',
    categoryId: 'other-creations',
    name: 'البحر',
    quranTerm: 'الْبَحْرَ',
    artKey: 'sea',
    motionKind: 'sway',
    quranVerse:
      'وَهُوَ الَّذِي سَخَّرَ الْبَحْرَ لِتَأْكُلُوا مِنْهُ لَحْمًا طَرِيًّا وَتَسْتَخْرِجُوا مِنْهُ حِلْيَةً تَلْبَسُونَهَا وَتَرَى الْفُلْكَ مَوَاخِرَ فِيهِ وَلِتَبْتَغُوا مِن فَضْلِهِ وَلَعَلَّكُمْ تَشْكُرُونَ',
    surahName: 'النحل',
    surahNumber: 16,
    ayahNumber: 14,
    childExplanation:
      'سخّر الله لنا البحر الواسع لنأكل منه السمك الطازج، ونستخرج منه اللؤلؤ والمرجان، وتسير فوقه السفن الكبيرة بسلام.',
    wonderNote: 'في أعماق البحر عالم جميل من المخلوقات التي تسبّح الله.'
  },
  {
    id: 'other-clouds',
    categoryId: 'other-creations',
    name: 'السحاب والمطر',
    quranTerm: 'الْمُعْصِرَاتِ',
    artKey: 'clouds-rain',
    motionKind: 'sway',
    quranVerse: 'وَأَنزَلْنَا مِنَ الْمُعْصِرَاتِ مَاءً ثَجَّاجًا',
    surahName: 'النبأ',
    surahNumber: 78,
    ayahNumber: 14,
    childExplanation:
      'يسوق الله السحب الممتلئة بالماء في السماء لينزل منها المطر الغزير، فيشرب الناس وتخضرّ الأرض وتنمو الأزهار والأشجار.',
    wonderNote: '«المعصرات» هي السحب التي تحمل المطر وتنزله رحمة للأرض.'
  }
];

export const INITIAL_QURAN_CREATURES: QuranCreatureItem[] = RAW_QURAN_CREATURES.map(
  createVerifiedItem
);

const STORAGE_KEY = 'tarjuman_quran_creatures_world_v1';

export function loadQuranCreatures(): QuranCreatureItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_QURAN_CREATURES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_QURAN_CREATURES;
    const customItems: QuranCreatureItem[] = [];
    const seenIds = new Set(INITIAL_QURAN_CREATURES.map((i) => i.id));
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry.id === 'string' &&
        !seenIds.has(entry.id) &&
        typeof entry.name === 'string' &&
        typeof entry.quranVerse === 'string' &&
        typeof entry.surahName === 'string' &&
        typeof entry.surahNumber === 'number' &&
        typeof entry.ayahNumber === 'number'
      ) {
        seenIds.add(entry.id);
        customItems.push(createVerifiedItem(entry as QuranCreatureItem));
      }
    }
    return [...INITIAL_QURAN_CREATURES, ...customItems];
  } catch {
    return INITIAL_QURAN_CREATURES;
  }
}

export function saveQuranCreatures(items: QuranCreatureItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues safely
  }
}
