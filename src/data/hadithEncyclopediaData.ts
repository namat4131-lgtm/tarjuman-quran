import {
  HadithBookRecord,
  HadithEncyclopediaStore,
  HadithRecord,
  NarratorRecord
} from './hadithEncyclopediaTypes';
import { INITIAL_HADITH_BOOKS, INITIAL_NARRATORS } from './hadithNarratorsAndBooks';
import { FEMALE_NARRATED_CURATED_HADITHS } from './hadithFemaleHadiths';
import { applyNarratorScholarlyEnrichments } from './hadithNarratorJarhEnrichment';
import { sanitizeIslamicText } from '../utils/arabicTextSanitizer';

export const HADITH_ENCYCLOPEDIA_STORAGE_KEY = 'tarjuman_hadith_encyclopedia_v1';
export const HADITH_FAVORITES_STORAGE_KEY = 'tarjuman_hadith_favorites_v1';

export function normalizeHadithArabicSearch(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const INITIAL_HADITHS: HadithRecord[] = [
  // 1. من كذب عليّ متعمداً — مطابق للصورة المرفقة (طرق علي بن أبي طالب)
  {
    id: 'hadith-man-kadhaba',
    title: 'التحذير الشديد من الكذب على النبي ﷺ',
    matn: 'لَا تَكْذِبُوا عَلَيَّ، فَإِنَّهُ مَنْ كَذَبَ عَلَيَّ فَلْيَلِجِ النَّارَ. وفي رواية: مَنْ كَذَبَ عَلَيَّ مُتَعَمِّداً فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ.',
    companionId: 'ali-ibn-abi-talib',
    topicId: 'ilm-riwayah',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب العلم — باب إثم من كذب على النبي ﷺ',
    primaryHadithNumber: '106',
    primaryVolumeAndPage: 'ج 1، ص 33 (طبعة السلطانية)',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه (متواتر)',
    gradeSummary:
      'حديث متواتر لفظاً ومعنى، أخرجه البخاري ومسلم من حديث علي بن أبي طالب رضي الله عنه، ورواه عنه أكثر من سبعين صحابياً كما قرر الحافظ ابن الصلاح والنووي وابن حجر، وأفرد الإمام الطبراني طرقه في مصنف مستقل.',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي',
        scope: 'hadith',
        ruling: 'متواتر من أعلى درجات الصحيح؛ رواه نحو مائتي صحابي بحسب ما ذكره بعض الحفاظ.',
        source: 'شرح صحيح مسلم (1/68)'
      },
      {
        scholar: 'الحافظ ابن حجر العسقلاني',
        scope: 'hadith',
        ruling: 'مثال المتواتر اللفظي الذي لا يُمارى في صحته وتواتره، وقد جمع الطبراني طرقه عن علي وغيره.',
        source: 'فتح الباري (1/202) ونزهة النظر'
      },
      {
        scholar: 'الإمام الطبراني',
        scope: 'isnad',
        ruling: 'ساق طرق علي بن أبي طالب الثلاثة: طريق ربعي بن حراش، وطريق ثعلبة بن يزيد، وطريق أبي عبد الرحمن السلمي.',
        source: 'طرق حديث من كذب عليّ متعمداً (ص 45-58)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب العلم — باب إثم من كذب على النبي ﷺ',
        hadithNumber: '106',
        volumeAndPage: 'ج 1، ص 33',
        companionName: 'علي بن أبي طالب رضي الله عنه'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'المقدمة — باب تغليظ الكذب على رسول الله ﷺ',
        hadithNumber: '1',
        volumeAndPage: 'ج 1، ص 9',
        companionName: 'علي بن أبي طالب رضي الله عنه'
      },
      {
        bookId: 'tabarani',
        bookTitle: 'طرق حديث من كذب عليّ متعمداً للطبراني',
        kitabAndBab: 'مسند علي بن أبي طالب رضي الله عنه (٣ طرق)',
        hadithNumber: '1 - 3',
        volumeAndPage: 'ص 45 - 58',
        companionName: 'علي بن أبي طالب رضي الله عنه',
        notes: 'تفرّع عن علي إلى ثلاثة من كبار التابعين بالكوفة: ربعي بن حراش، ثعلبة بن يزيد، وأبي عبد الرحمن السلمي.'
      },
      {
        bookId: 'ahmad',
        bookTitle: 'مسند الإمام أحمد',
        kitabAndBab: 'مسند علي بن أبي طالب',
        hadithNumber: '584، 1075',
        volumeAndPage: 'ج 2، ص 42 (الرسالة)',
        companionName: 'علي بن أبي طالب رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-kadhaba-ribi',
        label: 'الطريق الأول (الأصح): طريق ربعي بن حراش عن علي — صحيح البخاري ومسلم',
        bookId: 'bukhari',
        hadithNumber: '106',
        kitabAndBab: 'كتاب العلم — باب إثم من كذب على النبي ﷺ',
        volumeAndPage: 'ج 1، ص 33',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ali-ibn-abi-talib',
          'ribi-ibn-hirash',
          'mansur-ibn-almutamir',
          'shubah-ibn-alhajjaj',
          'adam-ibn-abi-iyas'
        ],
        connectedText:
          'حدثنا علي بن الجعد / آدم بن أبي إياس قال: أخبرنا شعبة عن منصور بن المعتمر عن ربعي بن حراش عن علي رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'لَا تَكْذِبُوا عَلَيَّ، فَإِنَّهُ مَنْ كَذَبَ عَلَيَّ فَلْيَلِجِ النَّارَ.',
        isnadRuling: 'إسناد صحيح متصل من أعلى درجات الأسانيد الكوفية، رجاله أئمة ثقات أثبات.',
        isnadRulingSource: 'صحيح البخاري (106) وصحيح مسلم (1)'
      },
      {
        id: 'chain-kadhaba-thalabah',
        label: 'الطريق الثاني: طريق ثعلبة بن يزيد عن علي — طرق الطبراني ومسند أحمد',
        bookId: 'tabarani',
        hadithNumber: '2',
        kitabAndBab: 'طرق علي بن أبي طالب — حديث ثعلبة بن يزيد',
        volumeAndPage: 'ص 51',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ali-ibn-abi-talib',
          'thalabah-ibn-yazid',
          'salamah-ibn-kuhayl',
          'shubah-ibn-alhajjaj',
          'ghundar',
          'muhammad-ibn-almuthanna'
        ],
        connectedText:
          'عن محمد بن المثنى قال حدثنا محمد بن جعفر غندر قال حدثنا شعبة عن سلمة بن كهيل عن ثعلبة بن يزيد عن علي بن أبي طالب عن النبي ﷺ.',
        wordingInSource: 'مَنْ كَذَبَ عَلَيَّ مُتَعَمِّداً فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ.',
        isnadRuling: 'إسناد حسن في الشواهد والمتابعات؛ ثعلبة بن يزيد وثّقه ابن معين والنسائي وتكلّم فيه البخاري، ويتقوّى بمتابعة ربعي.',
        isnadRulingSource: 'طرق حديث من كذب عليّ للطبراني وتحقيق مسند أحمد'
      },
      {
        id: 'chain-kadhaba-sulami',
        label: 'الطريق الثالث: طريق أبي عبد الرحمن السلمي عن علي — طرق الطبراني',
        bookId: 'tabarani',
        hadithNumber: '3',
        kitabAndBab: 'طرق علي بن أبي طالب — حديث أبي عبد الرحمن السلمي',
        volumeAndPage: 'ص 55',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ali-ibn-abi-talib',
          'abu-abd-alrahman-alsulami',
          'alqamah-ibn-marthad',
          'sufyan-althawri',
          'waki-ibn-aljarrah'
        ],
        connectedText:
          'عن وكيع بن الجراح عن سفيان الثوري عن علقمة بن مرثد عن أبي عبد الرحمن السلمي عن علي رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'لَا تَكْذِبُوا عَلَيَّ، فَإِنَّهُ مَنْ يَكْذِبْ عَلَيَّ يَلِجِ النَّارَ.',
        isnadRuling: 'إسناد صحيح متصل؛ رجاله كلهم ثقات أثبات من أئمة الكوفة.',
        isnadRulingSource: 'طرق حديث من كذب عليّ متعمداً للطبراني'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-kadhaba-1',
        kind: 'mutabaah-tammah',
        companionName: 'علي بن أبي طالب رضي الله عنه',
        meetingPointNarratorId: 'mansur-ibn-almutamir',
        meetingPointLabel: 'الالتقاء عند منصور بن المعتمر (متابعة سفيان الثوري لشعبة)',
        source: 'صحيح مسلم (1) ومسند أحمد',
        hadithNumber: '1',
        summary: 'تابع سفيان الثوري شعبة بن الحجاج في الرواية عن منصور بن المعتمر عن ربعي بن حراش عن علي.'
      },
      {
        id: 'shahid-kadhaba-1',
        kind: 'shahid',
        companionName: 'أبو هريرة وأنس بن مالك والزبير بن العوام رضي الله عنهم',
        meetingPointLabel: 'شواهد متواترة عن أكثر من سبعين صحابياً',
        source: 'صحيح البخاري (107، 108، 110) وصحيح مسلم (2، 3)',
        hadithNumber: '107 - 110',
        summary: 'ثبت الحديث بلفظ «من كذب عليّ متعمداً فليتبوأ مقعده من النار» عن أنس وأبي هريرة والزبير وسلمة بن الأكوع والمغيرة بن شعبة.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح البخاري (106) من طريق ربعي عن علي',
        wording: 'فَلْيَلِجِ النَّارَ',
        note: 'الولوج: الدخول، وهو بصيغة الأمر بمعنى الخبر والوعيد الشديد.'
      },
      {
        source: 'صحيح البخاري (108، 110) عن أنس وأبي هريرة وطرق الطبراني',
        wording: 'مَنْ كَذَبَ عَلَيَّ مُتَعَمِّداً فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ',
        note: 'أضاف قيد «متعمداً» ليُخرج المخطئ غير المتعمد، و«فليتبوأ» أي ليتخذ لنفسه منزلاً ومقعداً.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الحافظ الدارقطني وابن حجر',
        issue: 'أصل حديث علي محفوظ من طريق ربعي بن حراش وأبي عبد الرحمن السلمي؛ أما رواية ثعلبة بن يزيد فمقبولة في المتابعات لتقوّيها بالطرق المحفوظة.',
        source: 'فتح الباري (1/201)'
      }
    ],
    isnadConvergenceNote:
      'يتفرع حديث علي بن أبي طالب رضي الله عنه مباشرة من طبقة التابعين إلى ثلاثة طرق مشهورة بالكوفة: ربعي بن حراش، وثعلبة بن يزيد، وأبي عبد الرحمن السلمي، ثم تجتمع طرقهم عند أئمة الكوفة شعبة بن الحجاج وسفيان الثوري.',
    explanation:
      'أصل عظيم في صيانة الشريعة وحفظ السنة النبوية؛ يحرّم فيه النبي ﷺ نسبة أي قول أو فعل إليه كذباً وعمداً، لأن الكذب عليه ﷺ ليس كالكذب على غيره من البشر، بل هو تشريع باطل وافتراء على الوحي.',
    benefits: [
      'وجوب التثبت من صحة الأحاديث قبل روايتها أو نشرها بين الناس.',
      'أهمية علم الإسناد والجرح والتعديل في حماية السنة النبوية من الدخيل والموضوع.',
      'الكذب المتعمد على النبي ﷺ من أكبر الكبائر الموجبة للوعيد الشديد.'
    ],
    status: 'published'
  },

  // 2. إنما الأعمال بالنيات — أشهر مثال للتفرد ثم الاستفاضة
  {
    id: 'hadith-innama-alaamal',
    title: 'إنما الأعمال بالنيات — ميزان القبول والإخلاص',
    matn: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى دُنْيَا يُصِيبُهَا، أَوْ إِلَى امْرَأَةٍ يَنْكِحُهَا، فَهِجْرَتُهُ إِلَى مَا هَاجَرَ إِلَيْهِ.',
    companionId: 'umar-ibn-alkhattab',
    topicId: 'niyyah-ikhlas',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب بدء الوحي — باب كيف كان بدء الوحي (أول حديث في الصحيح)',
    primaryHadithNumber: '1',
    primaryVolumeAndPage: 'ج 1، ص 6',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه (غريب في أوله مشهور في آخره)',
    gradeSummary:
      'أصح حديث في باب النية والإخلاص؛ تلقّته الأمة بالقبول وافتتح به البخاري صحيحه. تفرّد به في الطبقات الثلاث الأولى عمر ثم علقمة ثم محمد بن إبراهيم ثم يحيى بن سعيد الأنصاري، ثم انتشر عن يحيى فرواه عنه أكثر من مائتي إمام.',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام الشافعي وأحمد بن حنبل',
        scope: 'hadith',
        ruling: 'هذا الحديث ثلث العلم، ويدخل في سبعين باباً من الفقه.',
        source: 'فتح الباري لابن حجر (1/11)'
      },
      {
        scholar: 'الحافظ ابن رجب الحنبلي',
        scope: 'isnad',
        ruling: 'ليس لهذا الحديث إسناد صحيح متصل إلا من طريق يحيى بن سعيد الأنصاري عن محمد بن إبراهيم التيمي عن علقمة عن عمر.',
        source: 'جامع العلوم والحكم (1/63)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب بدء الوحي (وكرّره في 7 مواضع)',
        hadithNumber: '1، 54، 2529، 3898، 5070، 6689، 6953',
        volumeAndPage: 'ج 1، ص 6',
        companionName: 'عمر بن الخطاب رضي الله عنه'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإمارة — باب قوله ﷺ: إنما الأعمال بالنية',
        hadithNumber: '1907',
        volumeAndPage: 'ج 3، ص 1515',
        companionName: 'عمر بن الخطاب رضي الله عنه'
      },
      {
        bookId: 'abu-dawud',
        bookTitle: 'سنن أبي داود',
        kitabAndBab: 'كتاب الطلاق — باب فيما عني به الطلاق والنيات',
        hadithNumber: '2201',
        volumeAndPage: 'ج 2، ص 262',
        companionName: 'عمر بن الخطاب رضي الله عنه'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب فضائل الجهاد — باب ما جاء فيمن يقاتل رياءً وللدنيا',
        hadithNumber: '1647',
        volumeAndPage: 'ج 4، ص 179',
        companionName: 'عمر بن الخطاب رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-aamal-humaydi',
        label: 'طريق الحميدي عن سفيان بن عيينة — فاتحة صحيح البخاري (رقم 1)',
        bookId: 'bukhari',
        hadithNumber: '1',
        kitabAndBab: 'كتاب بدء الوحي',
        volumeAndPage: 'ج 1، ص 6',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'umar-ibn-alkhattab',
          'alqamah-ibn-waqqas',
          'muhammad-ibn-ibrahim-altaymi',
          'yahya-ibn-said-alansari',
          'sufyan-ibn-uyaynah',
          'alhumaydi'
        ],
        connectedText:
          'حدثنا الحميدي عبد الله بن الزبير قال: حدثنا سفيان بن عيينة قال: حدثنا يحيى بن سعيد الأنصاري قال: أخبرني محمد بن إبراهيم التيمي أنه سمع علقمة بن وقاص الليثي يقول: سمعت عمر بن الخطاب على المنبر قال: سمعت رسول الله ﷺ يقول.',
        wordingInSource: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى...',
        isnadRuling: 'إسناد في غاية الصحة، صرّح فيه جميع الرواة بالسماع والتحديث.',
        isnadRulingSource: 'صحيح البخاري (1) وفتح الباري (1/9)'
      },
      {
        id: 'chain-aamal-malik',
        label: 'طريق القعنبي عن الإمام مالك — صحيح البخاري (رقم 5070)',
        bookId: 'bukhari',
        hadithNumber: '5070',
        kitabAndBab: 'كتاب النكاح — باب من هاجر أو عمل خيراً لتزويج امرأة',
        volumeAndPage: 'ج 7، ص 4',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'umar-ibn-alkhattab',
          'alqamah-ibn-waqqas',
          'muhammad-ibn-ibrahim-altaymi',
          'yahya-ibn-said-alansari',
          'malik-ibn-anas',
          'alqanabi'
        ],
        connectedText:
          'حدثنا عبد الله بن مسلمة القعنبي عن مالك بن أنس عن يحيى بن سعيد الأنصاري عن محمد بن إبراهيم عن علقمة بن وقاص عن عمر بن الخطاب رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'الْأَعْمَالُ بِالنِّيَّةِ، وَلِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ فَهِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ...',
        isnadRuling: 'إسناد صحيح مدني رفيع، من أصح الأسانيد عن يحيى بن سعيد.',
        isnadRulingSource: 'صحيح البخاري (5070)'
      },
      {
        id: 'chain-aamal-hammad',
        label: 'طريق سليمان بن حرب عن حماد بن زيد — صحيح البخاري (رقم 3898)',
        bookId: 'bukhari',
        hadithNumber: '3898',
        kitabAndBab: 'كتاب مناقب الأنصار — باب هجرة النبي ﷺ وأصحابه إلى المدينة',
        volumeAndPage: 'ج 5، ص 56',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'umar-ibn-alkhattab',
          'alqamah-ibn-waqqas',
          'muhammad-ibn-ibrahim-altaymi',
          'yahya-ibn-said-alansari',
          'hammad-ibn-zayd',
          'sulayman-ibn-harb'
        ],
        connectedText:
          'حدثنا سليمان بن حرب قال: حدثنا حماد بن زيد عن يحيى بن سعيد عن محمد بن إبراهيم عن علقمة بن وقاص قال: سمعت عمر رضي الله عنه.',
        wordingInSource: 'الْأَعْمَالُ بِالنِّيَّةِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى...',
        isnadRuling: 'إسناد صحيح بصري متصل إلى يحيى بن سعيد الأنصاري.',
        isnadRulingSource: 'صحيح البخاري (3898)'
      },
      {
        id: 'chain-aamal-thawri',
        label: 'طريق قبيصة عن سفيان الثوري — صحيح البخاري ومسلم (1907)',
        bookId: 'muslim',
        hadithNumber: '1907',
        kitabAndBab: 'كتاب الإمارة — باب قوله ﷺ: إنما الأعمال بالنية',
        volumeAndPage: 'ج 3، ص 1515',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'umar-ibn-alkhattab',
          'alqamah-ibn-waqqas',
          'muhammad-ibn-ibrahim-altaymi',
          'yahya-ibn-said-alansari',
          'sufyan-althawri',
          'qabisah-ibn-uqbah'
        ],
        connectedText:
          'حدثنا قبيصة بن عقبة عن سفيان الثوري عن يحيى بن سعيد الأنصاري عن محمد بن إبراهيم عن علقمة بن وقاص عن عمر رضي الله عنه.',
        wordingInSource: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّةِ، وَإِنَّمَا لِامْرِئٍ مَا نَوَى...',
        isnadRuling: 'إسناد صحيح متصل؛ سفيان الثوري أمير المؤمنين في الحديث.',
        isnadRulingSource: 'صحيح مسلم (1907)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-aamal-1',
        kind: 'mutabaah-tammah',
        companionName: 'عمر بن الخطاب رضي الله عنه',
        meetingPointNarratorId: 'yahya-ibn-said-alansari',
        meetingPointLabel: 'مدار الحديث على يحيى بن سعيد الأنصاري وتفرّعه إلى مئات الثقات',
        source: 'البخاري ومسلم وأبو داود والترمذي والنسائي وابن ماجه',
        hadithNumber: '1 / 1907',
        summary: 'تابع مالك بن أنس وحماد بن زيد وسفيان الثوري وشعبة والليث بن سعد سفيانَ بن عيينة في الرواية عن يحيى بن سعيد.'
      }
    ],
    wordingDifferences: [
      {
        source: 'رواية الحميدي عن ابن عيينة (البخاري 1)',
        wording: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ (بالجمع)',
        note: 'اختصر فيه جملة «فمن كانت هجرته إلى الله ورسوله» وذكرها في سائر الروايات.'
      },
      {
        source: 'رواية القعنبي عن مالك ومسلم (1907)',
        wording: 'الْأَعْمَالُ بِالنِّيَّةِ (بالإفراد)',
        note: 'أثبتت الشطر الأول كاملاً: «فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله».'
      }
    ],
    ilalNotes: [
      {
        critic: 'أبو عيسى الترمذي والدارقطني',
        issue: 'تفرد به علقمة عن عمر ومحمد بن إبراهيم عن علقمة ويحيى عن محمد بن إبراهيم، ومع كونه فرداً في أوله فقد صحّ لتوثيق أئمة السند وتلقّي الأمة له بالقبول، ولا يصح ما رُوي فيه من طرق أخرى عن غير عمر.',
        source: 'العلل للدارقطني (2/132) وجامع العلوم والحكم'
      }
    ],
    isnadConvergenceNote:
      'يمثل هذا الحديث أعظم مثال عملي في علم المصطلح على «الحديث الفرد الغريب في طبقاته الأولى ثم المستفيض المتشعب بعد المدار»؛ إذ يسير خطاً واحداً من النبي ﷺ ← عمر ← علقمة ← محمد بن إبراهيم ← يحيى بن سعيد الأنصاري، ثم ينفجر عند يحيى بن سعيد إلى عشرات الطرق عبر مالك والثوري وابن عيينة وحماد بن زيد.',
    explanation:
      'قاعدة كبرى من قواعد الإسلام: صلاح الأعمال وقبولها وثوابها عند الله مرتبط بصلاح النية وإخلاص القصد، وبها تتميز العبادات عن العادات، ويُرفع العمل الدنيوي المباح إلى طاعة مأجورة.',
    benefits: [
      'الإخلاص شرط أساسي لقبول كل عبادة مع المتابعة للنبي ﷺ.',
      'تنوع المقاصد يغيّر حكم العمل وثوابه وإن اتحدت صورته الظاهرة.',
      'ينبغي للمؤمن تجديد نيته في العلم والدعوة وسائر شؤون حياته.'
    ],
    status: 'published'
  },

  // 3. الحياء من الإيمان — مطابق للصورة الثالثة (متفق عليه — شريط برتقالي)
  {
    id: 'hadith-haya-iman',
    title: 'الحياء من الإيمان وشعبة من شعبه',
    matn: 'الْحَيَاءُ مِنَ الْإِيمَانِ. وفي رواية: الْإِيمَانُ بِضْعٌ وَسِتُّونَ شُعْبَةً، وَالْحَيَاءُ شُعْبَةٌ مِنَ الْإِيمَانِ.',
    companionId: 'ibn-umar',
    topicId: 'iman-aqidah',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب الإيمان — باب الحياء من الإيمان',
    primaryHadithNumber: '24',
    primaryVolumeAndPage: 'ج 1، ص 14',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه',
    gradeSummary:
      'أخرجه البخاري ومسلم من حديث عبد الله بن عمر رضي الله عنهما بلفظ «الحياء من الإيمان»، ومن حديث أبي هريرة رضي الله عنه بلفظ «والحياء شعبة من الإيمان».',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام البخاري ومسلم',
        scope: 'hadith',
        ruling: 'متفق على صحته من حديث ابن عمر ومن حديث أبي هريرة رضي الله عنهم.',
        source: 'صحيح البخاري (9، 24) وصحيح مسلم (35، 36)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الإيمان — باب الحياء من الإيمان',
        hadithNumber: '24',
        volumeAndPage: 'ج 1، ص 14',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإيمان — باب بيان عدد شعب الإيمان وكون الحياء منها',
        hadithNumber: '36',
        volumeAndPage: 'ج 1، ص 63',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'malik',
        bookTitle: 'موطأ الإمام مالك',
        kitabAndBab: 'كتاب حسن الخلق — باب ما جاء في الحياء',
        hadithNumber: '1664',
        volumeAndPage: 'ج 2، ص 905',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الإيمان — باب أمور الإيمان',
        hadithNumber: '9',
        volumeAndPage: 'ج 1، ص 11',
        companionName: 'أبو هريرة رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-haya-malik',
        label: 'طريق الإمام مالك عن الزهري عن سالم عن ابن عمر — صحيح البخاري (24)',
        bookId: 'bukhari',
        hadithNumber: '24',
        kitabAndBab: 'كتاب الإيمان — باب الحياء من الإيمان',
        volumeAndPage: 'ج 1، ص 14',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'salim-ibn-abdullah',
          'ibn-shihab-alzuhri',
          'malik-ibn-anas',
          'alqanabi'
        ],
        connectedText:
          'حدثنا عبد الله بن مسلمة القعنبي قال: أخبرنا مالك عن ابن شهاب الزهري عن سالم بن عبد الله عن أبيه أن رسول الله ﷺ مرّ على رجل من الأنصار وهو يعظ أخاه في الحياء، فقال رسول الله ﷺ: «دعه فإن الحياء من الإيمان».',
        wordingInSource: 'دَعْهُ فَإِنَّ الْحَيَاءَ مِنَ الْإِيمَانِ.',
        isnadRuling: 'سلسلة مدنية ذهبية من أصح الأسانيد: مالك عن الزهري عن سالم عن ابن عمر.',
        isnadRulingSource: 'صحيح البخاري (24) وموطأ مالك'
      },
      {
        id: 'chain-haya-uyaynah',
        label: 'طريق سفيان بن عيينة عن الزهري عن سالم عن ابن عمر — صحيح مسلم (36)',
        bookId: 'muslim',
        hadithNumber: '36',
        kitabAndBab: 'كتاب الإيمان — باب كون الحياء من الإيمان',
        volumeAndPage: 'ج 1، ص 63',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'salim-ibn-abdullah',
          'ibn-shihab-alzuhri',
          'sufyan-ibn-uyaynah',
          'qutaybah-ibn-said'
        ],
        connectedText:
          'حدثنا قتيبة بن سعيد عن سفيان بن عيينة عن الزهري عن سالم عن أبيه عن النبي ﷺ.',
        wordingInSource: 'فَإِنَّ الْحَيَاءَ مِنَ الْإِيمَانِ.',
        isnadRuling: 'إسناد صحيح متصل يتابع فيه ابن عيينة الإمامَ مالكاً عن الزهري.',
        isnadRulingSource: 'صحيح مسلم (36)'
      },
      {
        id: 'chain-haya-abuhurairah',
        label: 'شاهد أبي هريرة — طريق عبد الله بن دينار عن أبي صالح — صحيح البخاري (9)',
        bookId: 'bukhari',
        hadithNumber: '9',
        kitabAndBab: 'كتاب الإيمان — باب أمور الإيمان',
        volumeAndPage: 'ج 1، ص 11',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'abu-hurairah',
          'abu-salih-alsamman',
          'abdullah-ibn-dinar',
          'sulayman-ibn-bilal',
          'abu-amir-alaqadi',
          'abdullah-ibn-muhammad-almusnadi'
        ],
        connectedText:
          'حدثنا عبد الله بن محمد المسندي قال: حدثنا أبو عامر العقدي قال: حدثنا سليمان بن بلال عن عبد الله بن دينار عن أبي صالح عن أبي هريرة عن النبي ﷺ.',
        wordingInSource: 'الْإِيمَانُ بِضْعٌ وَسِتُّونَ شُعْبَةً، وَالْحَيَاءُ شُعْبَةٌ مِنَ الْإِيمَانِ.',
        isnadRuling: 'إسناد صحيح متصل على شرط الشيخين.',
        isnadRulingSource: 'صحيح البخاري (9)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-haya-1',
        kind: 'mutabaah-tammah',
        companionName: 'عبد الله بن عمر رضي الله عنهما',
        meetingPointNarratorId: 'ibn-shihab-alzuhri',
        meetingPointLabel: 'الالتقاء عند ابن شهاب الزهري (مالك وابن عيينة)',
        source: 'صحيح البخاري (24) وصحيح مسلم (36)',
        hadithNumber: '24 / 36',
        summary: 'توافق الإمام مالك وسفيان بن عيينة على روايته عن الزهري عن سالم عن ابن عمر.'
      },
      {
        id: 'shahid-haya-1',
        kind: 'shahid',
        companionName: 'أبو هريرة رضي الله عنه',
        meetingPointLabel: 'شاهد بلفظ «والحياء شعبة من الإيمان»',
        source: 'صحيح البخاري (9) وصحيح مسلم (35)',
        hadithNumber: '9 / 35',
        summary: 'يشهد لحديث ابن عمر ويبيّن أن الإيمان شعب متعددة يتفاوت أهلها فيها.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح البخاري (9) من طريق أبي هريرة',
        wording: 'بِضْعٌ وَسِتُّونَ شُعْبَةً',
        note: 'وجاء في صحيح مسلم (35) من طريق سهيل بن أبي صالح: «بضع وسبعون أو بضع وستون شعبة».'
      }
    ],
    ilalNotes: [],
    isnadConvergenceNote:
      'يجتمع حديث ابن عمر عند الإمام ابن شهاب الزهري، ثم يتفرع منه إلى الإمام مالك في الموطأ والبخاري وإلى سفيان بن عيينة في مسلم؛ ويعضده شاهد أبي هريرة بسنده المدني المتصل.',
    explanation:
      'الحياء خُلق كريم يبعث على ترك القبيح ويمنع من التقصير في حق ذي الحق، وهو وإن كان غريزة في بعض الناس فإنه يصير بالاكتساب ومراقبة الله من أعظم شعب الإيمان.',
    benefits: [
      'الحياء المحمود لا يأتي إلا بخير ولا يُعارض السؤال عن أمر الدين.',
      'الإيمان يزيد وينقص ويشمل أعمال القلوب والألسنة والجوارح.',
      'الرفق في النصح وتصحيح المفاهيم كما وجّه النبي ﷺ الرجل الأنصاري.'
    ],
    status: 'published'
  },

  // 4. كن في الدنيا كأنك غريب — مطابق للصورة الثالثة (رواه البخاري — شريط تركوازي)
  {
    id: 'hadith-kun-fi-aldunya',
    title: 'كن في الدنيا كأنك غريب أو عابر سبيل',
    matn: 'أَخَذَ رَسُولُ اللَّهِ ﷺ بِمَنْكِبِي فَقَالَ: «كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ». وَكَانَ ابْنُ عُمَرَ يَقُولُ: إِذَا أَمْسَيْتَ فَلَا تَنْتَظِرِ الصَّبَاحَ، وَإِذَا أَصْبَحْتَ فَلَا تَنْتَظِرِ الْمَسَاءَ، وَخُذْ مِنْ صِحَّتِكَ لِمَرَضِكَ، وَمِنْ حَيَاتِكَ لِمَوْتِكَ.',
    companionId: 'ibn-umar',
    topicId: 'zuhd-raqaiq',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب الرقاق — باب قول النبي ﷺ: كن في الدنيا كأنك غريب أو عابر سبيل',
    primaryHadithNumber: '6416',
    primaryVolumeAndPage: 'ج 8، ص 89',
    grade: 'sahih',
    gradeLabel: 'صحيح — انفرد به البخاري عن مسلم',
    gradeSummary:
      'حديث صحيح جليل أخرجه الإمام البخاري في صحيحه من طريق الأعمش عن مجاهد عن ابن عمر، وتابعه ليث بن أبي سليم عند الترمذي وأحمد.',
    attributionBadge: 'رواه البخاري',
    scholarlyRulings: [
      {
        scholar: 'الإمام البخاري',
        scope: 'hadith',
        ruling: 'أخرجه في الصحيح في كتاب الرقاق (رقم 6416) ولم يخرجه مسلم.',
        source: 'صحيح البخاري (6416)'
      },
      {
        scholar: 'الإمام النووي وابن رجب',
        scope: 'hadith',
        ruling: 'حديث صحيح هو أصل عظيم في قصر الأمل والزهد في الدنيا والتهيؤ للآخرة.',
        source: 'الأربعون النووية (حديث 40) وجامع العلوم والحكم'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الرقاق — باب كن في الدنيا كأنك غريب',
        hadithNumber: '6416',
        volumeAndPage: 'ج 8، ص 89',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب الزهد — باب ما جاء في قصر الأمل',
        hadithNumber: '2333',
        volumeAndPage: 'ج 4، ص 567',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'ibn-majah',
        bookTitle: 'سنن ابن ماجه',
        kitabAndBab: 'كتاب الزهد — باب مثل الدنيا',
        hadithNumber: '4114',
        volumeAndPage: 'ج 2، ص 1378',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'ahmad',
        bookTitle: 'مسند الإمام أحمد',
        kitabAndBab: 'مسند عبد الله بن عمر',
        hadithNumber: '4764، 6190',
        volumeAndPage: 'ج 8، ص 427 (الرسالة)',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      }
    ],
    chains: [
      {
        id: 'chain-dunya-bukhari',
        label: 'طريق الأعمش عن مجاهد عن ابن عمر — صحيح البخاري (6416)',
        bookId: 'bukhari',
        hadithNumber: '6416',
        kitabAndBab: 'كتاب الرقاق',
        volumeAndPage: 'ج 8، ص 89',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'mujahid-ibn-jabr',
          'alamash',
          'muhammad-ibn-abd-alrahman-altufawi',
          'ali-ibn-almadini'
        ],
        connectedText:
          'حدثنا علي بن عبد الله المديني قال: حدثنا محمد بن عبد الرحمن أبو المنذر الطفاوي عن سليمان الأعمش قال: حدثني مجاهد عن عبد الله بن عمر رضي الله عنهما.',
        wordingInSource: 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ.',
        isnadRuling: 'إسناد صحيح؛ صرّح فيه الأعمش بالتحديث عن مجاهد فأُمن التدليس، وتوبع الطفاوي.',
        isnadRulingSource: 'فتح الباري لابن حجر (11/233)'
      },
      {
        id: 'chain-dunya-layth',
        label: 'متابعة ليث بن أبي سليم عن مجاهد — جامع الترمذي (2333)',
        bookId: 'tirmidhi',
        hadithNumber: '2333',
        kitabAndBab: 'كتاب الزهد',
        volumeAndPage: 'ج 4، ص 567',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'mujahid-ibn-jabr',
          'layth-ibn-abi-sulaym',
          'sufyan-althawri',
          'waki-ibn-aljarrah'
        ],
        connectedText:
          'عن وكيع بن الجراح عن سفيان الثوري عن ليث بن أبي سليم عن مجاهد عن ابن عمر رضي الله عنهما.',
        wordingInSource: 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ، وَعُدَّ نَفْسَكَ فِي أَهْلِ الْقُبُورِ.',
        isnadRuling: 'إسناد يصلح للمتابعة؛ ليث بن أبي سليم صدوق اختلط أخيراً لكن تابعه الأعمش وهو أثبت منه.',
        isnadRulingSource: 'جامع الترمذي (2333) وفتح الباري (11/234)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-dunya-1',
        kind: 'mutabaah-tammah',
        companionName: 'عبد الله بن عمر رضي الله عنهما',
        meetingPointNarratorId: 'mujahid-ibn-jabr',
        meetingPointLabel: 'الالتقاء عند مجاهد بن جبر (الأعمش وليث بن أبي سليم)',
        source: 'جامع الترمذي (2333) ومسند أحمد',
        hadithNumber: '2333',
        summary: 'تابع ليث بن أبي سليم سليمانَ الأعمش عن مجاهد، وزاد «وعدّ نفسك في أهل القبور».'
      }
    ],
    wordingDifferences: [
      {
        source: 'رواية البخاري (6416) من طريق الأعمش',
        wording: 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ',
        note: 'أعقبها بوصية ابن عمر المشهورة في اغتنام الصحة والحياة.'
      },
      {
        source: 'رواية الترمذي (2333) من طريق ليث عن مجاهد',
        wording: 'وَعُدَّ نَفْسَكَ فِي أَهْلِ الْقُبُورِ',
        note: 'زيادة تفرد بها ليث بن أبي سليم عن مجاهد.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الحافظ ابن حجر العسقلاني',
        issue: 'أخرج البخاري هذا الحديث من طريق الطفاوي عن الأعمش، مع أن الطفاوي فيه كلام يسير، وذلك لمتابعة غيره له وتصريح الأعمش بالسماع من مجاهد.',
        source: 'فتح الباري (11/233)'
      }
    ],
    isnadConvergenceNote:
      'يدور الحديث على الإمام التابعي المفسر مجاهد بن جبر عن ابن عمر، ومنه تفرّع طريق الأعمش (في صحيح البخاري) وطريق ليث بن أبي سليم (في الترمذي وأحمد).',
    explanation:
      'توجيه نبوي بديع يربّي المسلم على عدم الاغترار بالدنيا والركون إليها؛ فالمؤمن فيها كالمسافر الذي يأخذ من الزاد ما يبلّغه وطنه الحقيقي وهو الجنة، دون أن يُضيّع عمره في التسويف وطول الأمل.',
    benefits: [
      'أخذ النبي ﷺ بمنكب ابن عمر أسلوب تربوي نبوي لجلب الانتباه وإظهار الحنان.',
      'المبادرة إلى الأعمال الصالحة في وقت الصحة والفراغ قبل حلول العوائق.',
      'قصر الأمل يورث نشاطاً في العبادة وتركاً للتسويف.'
    ],
    status: 'published'
  },

  // 5. الطهور شطر الإيمان — مطابق للصورة الثالثة (رواه مسلم — شريط وردي/أرجواني)
  {
    id: 'hadith-tuhur-shatr',
    title: 'الطهور شطر الإيمان والحمد لله تملأ الميزان',
    matn: 'الطُّهُورُ شَطْرُ الْإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ، وَسُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ تَمْلَآَنِ — أَوْ تَمْلَأُ — مَا بَيْنَ السَّمَاوَاتِ وَالْأَرْضِ، وَالصَّلَاةُ نُورٌ، وَالصَّدَقَةُ بُرْهَانٌ، وَالصَّبْرُ ضِيَاءٌ، وَالْقُرْآنُ حُجَّةٌ لَكَ أَوْ عَلَيْكَ، كُلُّ النَّاسِ يَغْدُو، فَبَائِعٌ نَفْسَهُ فَمُعْتِقُهَا أَوْ مُوبِقُهَا.',
    companionId: 'abu-malik-alashari',
    topicId: 'iman-aqidah',
    primaryBookId: 'muslim',
    primaryKitabAndBab: 'كتاب الطهارة — باب فضل الوضوء',
    primaryHadithNumber: '223',
    primaryVolumeAndPage: 'ج 1، ص 203',
    grade: 'sahih',
    gradeLabel: 'صحيح — انفرد به مسلم عن البخاري',
    gradeSummary:
      'حديث صحيح عظيم من جوامع الكلم؛ انفرد بإخراجه الإمام مسلم في صحيحه عن البخاري، وصحّحه الترمذي وابن حبان والدارمي وأحمد.',
    attributionBadge: 'رواه مسلم',
    scholarlyRulings: [
      {
        scholar: 'الإمام مسلم بن الحجاج',
        scope: 'hadith',
        ruling: 'حديث صحيح متصل أخرجه في صدر كتاب الطهارة (رقم 223).',
        source: 'صحيح مسلم (223)'
      },
      {
        scholar: 'الإمام الترمذي',
        scope: 'hadith',
        ruling: 'حديث حسن صحيح.',
        source: 'جامع الترمذي (3517)'
      }
    ],
    takhrij: [
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الطهارة — باب فضل الوضوء',
        hadithNumber: '223',
        volumeAndPage: 'ج 1، ص 203',
        companionName: 'أبو مالك الأشعري رضي الله عنه'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب الدعوات — باب في فضل التسبيح والتحميد',
        hadithNumber: '3517',
        volumeAndPage: 'ج 5، ص 535',
        companionName: 'أبو مالك الأشعري رضي الله عنه'
      },
      {
        bookId: 'darimi',
        bookTitle: 'سنن الدارمي',
        kitabAndBab: 'كتاب الطهارة — باب في فضل الوضوء',
        hadithNumber: '653',
        volumeAndPage: 'ج 1، ص 527',
        companionName: 'أبو مالك الأشعري رضي الله عنه'
      },
      {
        bookId: 'ahmad',
        bookTitle: 'مسند الإمام أحمد',
        kitabAndBab: 'مسند أبي مالك الأشعري',
        hadithNumber: '22902',
        volumeAndPage: 'ج 37، ص 530 (الرسالة)',
        companionName: 'أبو مالك الأشعري رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-tuhur-muslim',
        label: 'طريق أبان بن يزيد عن يحيى بن أبي كثير — صحيح مسلم (223)',
        bookId: 'muslim',
        hadithNumber: '223',
        kitabAndBab: 'كتاب الطهارة — باب فضل الوضوء',
        volumeAndPage: 'ج 1، ص 203',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'abu-malik-alashari',
          'abu-sallam-alhabashi',
          'zayd-ibn-sallam',
          'yahya-ibn-abi-kathir',
          'aban-ibn-yazid',
          'habban-ibn-hilal',
          'ishaq-ibn-mansur'
        ],
        connectedText:
          'حدثنا إسحاق بن منصور الكوسج قال: حدثنا حبان بن هلال قال: حدثنا أبان بن يزيد العطار قال: حدثنا يحيى بن أبي كثير أن زيد بن سلام حدثه أن أبا سلام حدثه عن أبي مالك الأشعري قال: قال رسول الله ﷺ.',
        wordingInSource: 'الطُّهُورُ شَطْرُ الْإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ...',
        isnadRuling: 'إسناد صحيح شامي يمامي متصل، رجاله ثقات احتج بهم مسلم.',
        isnadRulingSource: 'صحيح مسلم (223) وشرح النووي (3/100)'
      },
      {
        id: 'chain-tuhur-awzai',
        label: 'متابعة الإمام الأوزاعي عن يحيى بن أبي كثير — سنن الدارمي والبيهقي',
        bookId: 'darimi',
        hadithNumber: '653',
        kitabAndBab: 'كتاب الطهارة — باب فضل الوضوء',
        volumeAndPage: 'ج 1، ص 527',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'abu-malik-alashari',
          'abu-sallam-alhabashi',
          'zayd-ibn-sallam',
          'yahya-ibn-abi-kathir',
          'alawzai',
          'alwalid-ibn-muslim'
        ],
        connectedText:
          'عن الوليد بن مسلم عن الأوزاعي عن يحيى بن أبي كثير عن زيد بن سلام عن جده أبي سلام عن أبي مالك الأشعري عن النبي ﷺ.',
        wordingInSource: 'الطُّهُورُ شَطْرُ الْإِيمَانِ...',
        isnadRuling: 'إسناد صحيح متصل يتابع فيه الإمام الأوزاعي أبانَ بن يزيد العطار.',
        isnadRulingSource: 'سنن الدارمي (653)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-tuhur-1',
        kind: 'mutabaah-tammah',
        companionName: 'أبو مالك الأشعري رضي الله عنه',
        meetingPointNarratorId: 'yahya-ibn-abi-kathir',
        meetingPointLabel: 'الالتقاء عند يحيى بن أبي كثير (أبان بن يزيد والإمام الأوزاعي)',
        source: 'صحيح مسلم (223) وسنن الدارمي (653)',
        hadithNumber: '223 / 653',
        summary: 'تابع الإمام الأوزاعي ومعاوية بن سلام أبانَ بن يزيد العطار في الرواية عن يحيى بن أبي كثير.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح مسلم (223)',
        wording: 'تَمْلَآَنِ — أَوْ تَمْلَأُ — مَا بَيْنَ السَّمَاوَاتِ وَالْأَرْضِ',
        note: 'الشك «أو تملأ» من بعض الرواة تحرّياً للدقة اللفظية في الأداء.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الحافظ الدارقطني والنووي',
        issue: 'تساءل بعض النقاد عن سماع أبي سلام ممطور من أبي مالك الأشعري، وأجاب الحافظ ابن حجر والنووي بأن أبا سلام أدرك كبار الصحابة وتلقّى الإمام مسلم هذا الإسناد بالقبول لتعدد متابعاته عن يحيى بن أبي كثير.',
        source: 'التلخيص الحبير وشرح النووي على مسلم (3/100)'
      }
    ],
    isnadConvergenceNote:
      'يسير الإسناد شامياً من أبي مالك الأشعري ← أبي سلام الحبشي ← حفيده زيد بن سلام ← يحيى بن أبي كثير، وعند يحيى بن أبي كثير تتفرع الرواية إلى أبان بن يزيد (طريق مسلم) والأوزاعي (طريق الدارمي).',
    explanation:
      'يجمع الحديث أصول التزكية والعبادة: الطهارة الظاهرة والباطنة، وعِظَم أجر الذكر والتحميد والتسبيح، ومكانة الصلاة والصدقة والصبر والقرآن، ثم يختم بحقيقة سعي الإنسان في كل يوم بين عتق نفسه بطاعة الله أو إهلاكها بمعصيته.',
    benefits: [
      'الطهارة (بضم الطاء: الفعل وهو الوضوء، وقيل طهارة القلب والجوارح) نصف الإيمان لأن الإيمان تخلية وتحلية.',
      'الصدقة برهان صادق على إيمان صاحبها لتقديمه محبة الله على محبة المال.',
      'القرآن إما حجة لصاحبه إن عمل به، أو حجة عليه إن أعرض عن أوامره.'
    ],
    status: 'published'
  },

  // 6. بني الإسلام على خمس — متفق عليه
  {
    id: 'hadith-buniya-alislam',
    title: 'بني الإسلام على خمس — أركان الإسلام العظام',
    matn: 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ: شَهَادَةِ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَنَّ مُحَمَّداً رَسُولُ اللَّهِ، وَإِقَامِ الصَّلَاةِ، وَإِيتَاءِ الزَّكَاةِ، وَالْحَجِّ، وَصَوْمِ رَمَضَانَ.',
    companionId: 'ibn-umar',
    topicId: 'iman-aqidah',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب الإيمان — باب دعاؤكم إيمانكم',
    primaryHadithNumber: '8',
    primaryVolumeAndPage: 'ج 1، ص 11',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه',
    gradeSummary:
      'حديث عظيم متفق على صحته بين الشيخين البخاري ومسلم من حديث عبد الله بن عمر رضي الله عنهما من طريقين مشهورين: عكرمة بن خالد وواقد بن محمد.',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام البخاري ومسلم',
        scope: 'hadith',
        ruling: 'متفق عليه في صدور كتاب الإيمان، وهو أصل جامع لأركان الإسلام الظاهرة.',
        source: 'صحيح البخاري (8) وصحيح مسلم (16)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الإيمان — باب دعاؤكم إيمانكم',
        hadithNumber: '8',
        volumeAndPage: 'ج 1، ص 11',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإيمان — باب بيان أركان الإسلام ودعائمه العظام',
        hadithNumber: '16',
        volumeAndPage: 'ج 1، ص 45',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب الإيمان — باب ما جاء بني الإسلام على خمس',
        hadithNumber: '2609',
        volumeAndPage: 'ج 5، ص 5',
        companionName: 'عبد الله بن عمر رضي الله عنهما'
      }
    ],
    chains: [
      {
        id: 'chain-buniya-ikrimah',
        label: 'طريق عكرمة بن خالد عن ابن عمر — صحيح البخاري (8)',
        bookId: 'bukhari',
        hadithNumber: '8',
        kitabAndBab: 'كتاب الإيمان',
        volumeAndPage: 'ج 1، ص 11',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'ikrimah-ibn-khalid',
          'hanzalah-ibn-abi-sufyan',
          'ubaydullah-ibn-musa'
        ],
        connectedText:
          'حدثنا عبيد الله بن موسى قال: أخبرنا حنظلة بن أبي سفيان عن عكرمة بن خالد عن ابن عمر رضي الله عنهما قال: قال رسول الله ﷺ.',
        wordingInSource: 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ... وَالْحَجِّ، وَصَوْمِ رَمَضَانَ.',
        isnadRuling: 'إسناد صحيح عالٍ (خماسي عند البخاري)، رجاله ثقات أثبات.',
        isnadRulingSource: 'صحيح البخاري (8)'
      },
      {
        id: 'chain-buniya-waqid',
        label: 'طريق واقد بن محمد عن أبيه عن ابن عمر — صحيح مسلم (16)',
        bookId: 'muslim',
        hadithNumber: '16',
        kitabAndBab: 'كتاب الإيمان — باب أركان الإسلام',
        volumeAndPage: 'ج 1، ص 45',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-umar',
          'waqid-ibn-muhammad',
          'shubah-ibn-alhajjaj',
          'ghundar',
          'muhammad-ibn-almuthanna'
        ],
        connectedText:
          'حدثنا محمد بن المثنى قال: حدثنا محمد بن جعفر غندر قال: حدثنا شعبة عن واقد بن محمد عن أبيه عن ابن عمر رضي الله عنهما عن النبي ﷺ.',
        wordingInSource: 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ: عَلَى أَنْ يُوَحَّدَ اللَّهُ، وَإِقَامِ الصَّلَاةِ، وَإِيتَاءِ الزَّكَاةِ، وَصِيَامِ رَمَضَانَ، وَالْحَجِّ.',
        isnadRuling: 'إسناد صحيح متصل أخرجه مسلم في صحيحه.',
        isnadRulingSource: 'صحيح مسلم (16)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-buniya-1',
        kind: 'mutabaah-qasirah',
        companionName: 'عبد الله بن عمر رضي الله عنهما',
        meetingPointNarratorId: 'ibn-umar',
        meetingPointLabel: 'تفرّع عن ابن عمر من طريقين: عكرمة بن خالد وآل زيد (واقد بن محمد)',
        source: 'صحيح البخاري (8) وصحيح مسلم (16)',
        hadithNumber: '8 / 16',
        summary: 'في رواية مسلم سأل رجل ابن عمر: الحج وصيام رمضان؟ فقال ابن عمر: لا، صيام رمضان والحج، هكذا سمعته من رسول الله ﷺ.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح البخاري (8) من طريق عكرمة بن خالد',
        wording: 'وَالْحَجِّ وَصَوْمِ رَمَضَانَ (تقديم الحج)',
        note: 'والواو لمطلق الجمع لا تقتضي الترتيب.'
      },
      {
        source: 'صحيح مسلم (16) من طريق واقد بن محمد',
        wording: 'وَصِيَامِ رَمَضَانَ وَالْحَجِّ (تقديم الصيام)',
        note: 'وهو موافق لتصريح ابن عمر في تلك الرواية، وكلاهما صحيح لوقوع القصة أو الرواية بالمعنى.'
      }
    ],
    ilalNotes: [],
    isnadConvergenceNote:
      'يتشعّب هذا الحديث مباشرة من عبد الله بن عمر إلى طريقين مستقلين: طريق مكي (عكرمة بن خالد ← حنظلة بن أبي سفيان) عند البخاري، وطريق مدني بصري (واقد بن محمد ← شعبة ← غندر) عند مسلم.',
    explanation:
      'شبّه النبي ﷺ الإسلام بالبنيان المحكم الذي يقوم على خمس دعائم عظمى، أصلها وأساسها التوحيد والشهادتان، وتليها أمهات العبادات البدنية والمالية.',
    benefits: [
      'العناية بأركان الإسلام الخمسة علماً وعملاً وتربيةً.',
      'دقة الصحابة كابن عمر في ضبط الألفاظ والتثبت عند الأداء.',
      'ترابط العقيدة بالعبادات العملية في بناء شخصية المسلم.'
    ],
    status: 'published'
  },

  // 7. لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه — متفق عليه
  {
    id: 'hadith-yuhibbu-liakhihi',
    title: 'لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه',
    matn: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ.',
    companionId: 'anas-ibn-malik',
    topicId: 'akhlaq-adab',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب الإيمان — باب من الإيمان أن يحب لأخيه ما يحب لنفسه',
    primaryHadithNumber: '13',
    primaryVolumeAndPage: 'ج 1، ص 12',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه',
    gradeSummary:
      'حديث متفق على صحته أخرجه البخاري ومسلم والترمذي والنسائي وابن ماجه وأحمد من حديث أنس بن مالك رضي الله عنه من طريق قتادة بن دعامة.',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي وابن حجر',
        scope: 'hadith',
        ruling: 'متفق على صحته؛ والمراد بنفي الإيمان فيه نفي كماله الواجب لا أصل الإيمان.',
        source: 'شرح صحيح مسلم (2/16) وفتح الباري (1/57)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الإيمان — باب من الإيمان أن يحب لأخيه ما يحب لنفسه',
        hadithNumber: '13',
        volumeAndPage: 'ج 1، ص 12',
        companionName: 'أنس بن مالك رضي الله عنه'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإيمان — باب الدليل على أن من خصال الإيمان أن يحب لأخيه المسلم ما يحب لنفسه من الخير',
        hadithNumber: '45',
        volumeAndPage: 'ج 1، ص 67',
        companionName: 'أنس بن مالك رضي الله عنه'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب صفة القيامة',
        hadithNumber: '2515',
        volumeAndPage: 'ج 4، ص 667',
        companionName: 'أنس بن مالك رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-akhi-shubah',
        label: 'طريق شعبة عن قتادة عن أنس — صحيح البخاري (13)',
        bookId: 'bukhari',
        hadithNumber: '13',
        kitabAndBab: 'كتاب الإيمان',
        volumeAndPage: 'ج 1، ص 12',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'anas-ibn-malik',
          'qatadah-ibn-diamah',
          'shubah-ibn-alhajjaj',
          'musaddad-ibn-musarhad'
        ],
        connectedText:
          'حدثنا مسدد بن مسرهد قال: حدثنا يحيى بن سعيد القطان عن شعبة عن قتادة عن أنس بن مالك رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ.',
        isnadRuling: 'إسناد صحيح بصري متصل؛ وشعبة لا يروي عن قتادة إلا ما سمعه قتادة من شيخه.',
        isnadRulingSource: 'صحيح البخاري (13) وفتح الباري (1/56)'
      },
      {
        id: 'chain-akhi-husayn',
        label: 'طريق حسين المعلم عن قتادة عن أنس — صحيح مسلم (45)',
        bookId: 'muslim',
        hadithNumber: '45',
        kitabAndBab: 'كتاب الإيمان',
        volumeAndPage: 'ج 1، ص 67',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'anas-ibn-malik',
          'qatadah-ibn-diamah',
          'husayn-almualim',
          'yahya-ibn-said-alqattan',
          'muhammad-ibn-almuthanna'
        ],
        connectedText:
          'حدثنا محمد بن المثنى قال: حدثنا يحيى بن سعيد القطان عن حسين المعلم عن قتادة عن أنس بن مالك رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ — أَوْ قَالَ: لِجَارِهِ — مَا يُحِبُّ لِنَفْسِهِ.',
        isnadRuling: 'إسناد صحيح متصل يتابع فيه حسين المعلم شعبةَ عن قتادة.',
        isnadRulingSource: 'صحيح مسلم (45)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-akhi-1',
        kind: 'mutabaah-tammah',
        companionName: 'أنس بن مالك رضي الله عنه',
        meetingPointNarratorId: 'qatadah-ibn-diamah',
        meetingPointLabel: 'الالتقاء عند قتادة بن دعامة (شعبة وحسين المعلم)',
        source: 'صحيح البخاري (13) وصحيح مسلم (45)',
        hadithNumber: '13 / 45',
        summary: 'كلاهما رواه عن قتادة عن أنس، وتابعهم يحيى بن سعيد القطان عن الشيخين معاً.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح مسلم (45) من طريق حسين المعلم',
        wording: 'لِأَخِيهِ — أَوْ قَالَ: لِجَارِهِ',
        note: 'شك من الراوي في اللفظ، وقد جزم شعبة بلفظ «لأخيه».'
      }
    ],
    ilalNotes: [],
    isnadConvergenceNote:
      'مدار الحديث بالبصرة على قتادة بن دعامة عن أنس بن مالك، ثم تفرّع عنه إلى شعبة بن الحجاج (في البخاري) وحسين المعلم (في مسلم) واجتمع الطريقان عند يحيى بن سعيد القطان.',
    explanation:
      'يجعل النبي ﷺ سلامة الصدر ومحبة الخير للناس من أصدق علامات كمال الإيمان؛ فلا يكتمل إيمان العبد وهو يحسد غيره أو يتمنى زوال النعمة عنه.',
    benefits: [
      'تطهير القلب من الحسد والغل والأنانية.',
      'محبة الخير للآخرين تشمل الخير الديني والدنيوي المباح.',
      'الالتزام بهذا الحديث يُصلح العلاقات الأسرية والاجتماعية.'
    ],
    status: 'published'
  },

  // 8. لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده — متفق عليه
  {
    id: 'hadith-ahabba-ilayhi',
    title: 'محبة النبي ﷺ مقدّمة على محبة الوالد والولد والناس أجمعين',
    matn: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى أَكُونَ أَحَبَّ إِلَيْهِ مِنْ وَالِدِهِ وَوَلَدِهِ وَالنَّاسِ أَجْمَعِينَ.',
    companionId: 'anas-ibn-malik',
    topicId: 'iman-aqidah',
    primaryBookId: 'bukhari',
    primaryKitabAndBab: 'كتاب الإيمان — باب حب الرسول ﷺ من الإيمان',
    primaryHadithNumber: '15',
    primaryVolumeAndPage: 'ج 1، ص 12',
    grade: 'muttafaq',
    gradeLabel: 'متفق عليه',
    gradeSummary:
      'حديث متفق عليه بين البخاري ومسلم من حديث أنس بن مالك رضي الله عنه عن عبد العزيز بن صهيب عن إسماعيل بن علية، كما رواه قتادة عن أنس.',
    attributionBadge: 'متفق عليه',
    scholarlyRulings: [
      {
        scholar: 'الإمام البخاري ومسلم',
        scope: 'hadith',
        ruling: 'صحيح متفق عليه من طريق عبد العزيز بن صهيب وقتادة كلاهما عن أنس.',
        source: 'صحيح البخاري (15) وصحيح مسلم (44)'
      }
    ],
    takhrij: [
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري',
        kitabAndBab: 'كتاب الإيمان — باب حب الرسول ﷺ من الإيمان',
        hadithNumber: '15',
        volumeAndPage: 'ج 1، ص 12',
        companionName: 'أنس بن مالك رضي الله عنه'
      },
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإيمان — باب وجوب محبة رسول الله ﷺ أكثر من الأهل والولد والوالد والناس أجمعين',
        hadithNumber: '44',
        volumeAndPage: 'ج 1، ص 67',
        companionName: 'أنس بن مالك رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-mahabbah-bukhari',
        label: 'طريق عبد العزيز بن صهيب ← إسماعيل بن علية ← علي بن المديني — صحيح البخاري (15)',
        bookId: 'bukhari',
        hadithNumber: '15',
        kitabAndBab: 'كتاب الإيمان',
        volumeAndPage: 'ج 1، ص 12',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'anas-ibn-malik',
          'abd-alaziz-ibn-suhayb',
          'ismail-ibn-ulayyah',
          'ali-ibn-almadini'
        ],
        connectedText:
          'حدثنا يعقوب بن إبراهيم / علي بن المديني قال: حدثنا إسماعيل بن علية قال: حدثنا عبد العزيز بن صهيب عن أنس بن مالك عن النبي ﷺ.',
        wordingInSource: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى أَكُونَ أَحَبَّ إِلَيْهِ مِنْ وَالِدِهِ وَوَلَدِهِ وَالنَّاسِ أَجْمَعِينَ.',
        isnadRuling: 'إسناد صحيح متصل رجاله أئمة ثقات.',
        isnadRulingSource: 'صحيح البخاري (15)'
      },
      {
        id: 'chain-mahabbah-muslim',
        label: 'طريق إسماعيل بن علية ← زهير بن حرب — صحيح مسلم (44)',
        bookId: 'muslim',
        hadithNumber: '44',
        kitabAndBab: 'كتاب الإيمان',
        volumeAndPage: 'ج 1، ص 67',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'anas-ibn-malik',
          'abd-alaziz-ibn-suhayb',
          'ismail-ibn-ulayyah',
          'zuhayr-ibn-harb'
        ],
        connectedText:
          'حدثنا زهير بن حرب قال: حدثنا إسماعيل بن علية عن عبد العزيز بن صهيب عن أنس قال: قال رسول الله ﷺ.',
        wordingInSource: 'لَا يُؤْمِنُ عَبْدٌ حَتَّى أَكُونَ أَحَبَّ إِلَيْهِ مِنْ أَهْلِهِ وَمَالِهِ وَالنَّاسِ أَجْمَعِينَ.',
        isnadRuling: 'إسناد صحيح متصل أخرجه مسلم في صحيحه.',
        isnadRulingSource: 'صحيح مسلم (44)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'mut-mahabbah-1',
        kind: 'mutabaah-qasirah',
        companionName: 'أنس بن مالك رضي الله عنه',
        meetingPointNarratorId: 'anas-ibn-malik',
        meetingPointLabel: 'متابعة قتادة عن أنس لعبد العزيز بن صهيب',
        source: 'صحيح البخاري (15) وصحيح مسلم (44)',
        hadithNumber: '15 / 44',
        summary: 'أخرج البخاري عقب طريق ابن علية طريقَ آدم بن أبي إياس عن شعبة عن قتادة عن أنس.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح البخاري (15)',
        wording: 'مِنْ وَالِدِهِ وَوَلَدِهِ وَالنَّاسِ أَجْمَعِينَ',
        note: 'نصّ على الوالد والولد لكونهما أعظم محبوبات الطبع.'
      },
      {
        source: 'صحيح مسلم (44)',
        wording: 'مِنْ أَهْلِهِ وَمَالِهِ وَالنَّاسِ أَجْمَعِينَ',
        note: 'زيادة ذكر الأهل والمال توضح شمول المحبة الإيمانية.'
      }
    ],
    ilalNotes: [],
    isnadConvergenceNote:
      'يروي الحديث عن أنس بن مالك تلميذان جليلان: عبد العزيز بن صهيب (وعنه إسماعيل بن علية ثم علي بن المديني وزهير بن حرب)، وقتادة بن دعامة (وعنه شعبة بن الحجاج).',
    explanation:
      'المحبة الواجبة لرسول الله ﷺ هي المحبة الإيمانية التعظيمية التي تُثمر اتباع سنته وتقديم أمره على هوى النفس ومراد الخلق.',
    benefits: [
      'أصدق علامة لمحبة النبي ﷺ هي طاعته وإحياء سنته والدفاع عن هديه.',
      'تقديم محبته ﷺ على كل محبوب من أصول كمال الإيمان.'
    ],
    status: 'published'
  },

  // 9. الدين النصيحة — رواه مسلم
  {
    id: 'hadith-aldin-alnasihah',
    title: 'الدين النصيحة — قوام المعاملة والصدق',
    matn: 'الدِّينُ النَّصِيحَةُ. قُلْنَا: لِمَنْ؟ قَالَ: «لِلَّهِ، وَلِكِتَابِهِ، وَلِرَسُولِهِ، وَلِأَئِمَّةِ الْمُسْلِمِينَ، وَعَامَّتِهِمْ».',
    companionId: 'tamim-aldari',
    topicId: 'akhlaq-adab',
    primaryBookId: 'muslim',
    primaryKitabAndBab: 'كتاب الإيمان — باب بيان أن الدين النصيحة',
    primaryHadithNumber: '55',
    primaryVolumeAndPage: 'ج 1، ص 74',
    grade: 'sahih',
    gradeLabel: 'صحيح — رواه مسلم وعلّقه البخاري',
    gradeSummary:
      'أخرجه الإمام مسلم موصولاً من حديث تميم الداري رضي الله عنه، وعلّقه الإمام البخاري في كتاب الإيمان بصيغة الجزم، وله شواهد عن أبي هريرة وابن عباس.',
    attributionBadge: 'رواه مسلم',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي',
        scope: 'hadith',
        ruling: 'هذا حديث عظيم الشأن وعليه مدار الإسلام؛ أخرجه مسلم وعلّقه البخاري في ترجمة الباب.',
        source: 'شرح صحيح مسلم (2/37)'
      },
      {
        scholar: 'الحافظ ابن حجر العسقلاني',
        scope: 'isnad',
        ruling: 'علّقه البخاري في كتاب الإيمان لأن سهيل بن أبي صالح لم يكن على شرطه في الأصول، ووصله مسلم من طريق سفيان بن عيينة عن سهيل بإسناد صحيح.',
        source: 'فتح الباري (1/137)'
      }
    ],
    takhrij: [
      {
        bookId: 'muslim',
        bookTitle: 'صحيح مسلم',
        kitabAndBab: 'كتاب الإيمان — باب بيان أن الدين النصيحة',
        hadithNumber: '55',
        volumeAndPage: 'ج 1، ص 74',
        companionName: 'تميم الداري رضي الله عنه'
      },
      {
        bookId: 'bukhari',
        bookTitle: 'صحيح البخاري (معلّقاً)',
        kitabAndBab: 'كتاب الإيمان — باب قول النبي ﷺ: الدين النصيحة',
        hadithNumber: 'ترجمة الباب (قبل 57)',
        volumeAndPage: 'ج 1، ص 20',
        companionName: 'تميم الداري رضي الله عنه',
        notes: 'مثال مشهور للمعلّق المجزوم به في صحيح البخاري والموصول في صحيح مسلم.'
      },
      {
        bookId: 'abu-dawud',
        bookTitle: 'سنن أبي داود',
        kitabAndBab: 'كتاب الأدب — باب في النصيحة',
        hadithNumber: '4944',
        volumeAndPage: 'ج 4، ص 286',
        companionName: 'تميم الداري رضي الله عنه'
      },
      {
        bookId: 'nasai',
        bookTitle: 'سنن النسائي',
        kitabAndBab: 'كتاب البيعة — باب النصيحة للإمام',
        hadithNumber: '4197',
        volumeAndPage: 'ج 7، ص 156',
        companionName: 'تميم الداري رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-nasihah-muslim',
        label: 'الطريق الموصول: طريق سهيل بن أبي صالح عن عطاء بن يزيد — صحيح مسلم (55)',
        bookId: 'muslim',
        hadithNumber: '55',
        kitabAndBab: 'كتاب الإيمان — باب الدين النصيحة',
        volumeAndPage: 'ج 1، ص 74',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'tamim-aldari',
          'ata-ibn-yazid',
          'suhayl-ibn-abi-salih',
          'sufyan-ibn-uyaynah',
          'muhammad-ibn-abbad'
        ],
        connectedText:
          'حدثنا محمد بن عباد المكي قال: حدثنا سفيان بن عيينة قال: قلت لسهيل إن عمراً حدثنا عن القعقاع عن أبيك، قال سهيل: سمعته من الذي سمعه منه أبي؛ كان صديقاً له بالشام (عطاء بن يزيد الليثي) عن تميم الداري عن النبي ﷺ.',
        wordingInSource: 'الدِّينُ النَّصِيحَةُ. قُلْنَا: لِمَنْ؟ قَالَ: لِلَّهِ وَلِكِتَابِهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ الْمُسْلِمِينَ وَعَامَّتِهِمْ.',
        isnadRuling: 'إسناد صحيح متصل صرّح فيه سهيل بالتحديث وبكيفية سماعه من عطاء بن يزيد.',
        isnadRulingSource: 'صحيح مسلم (55)'
      },
      {
        id: 'chain-nasihah-bukhari-muallaq',
        label: 'مثال «المعلّق» في صحيح البخاري (حُذف مبدأ الإسناد بصيغة الجزم)',
        bookId: 'bukhari',
        hadithNumber: 'باب 42 (قبل 57)',
        kitabAndBab: 'كتاب الإيمان — باب قول النبي ﷺ: الدين النصيحة',
        volumeAndPage: 'ج 1، ص 20',
        continuityType: 'muallaq',
        narratorIds: ['prophet-muhammad', 'tamim-aldari'],
        connectedText:
          'أورده البخاري في ترجمة الباب معلّقاً بصيغة الجزم: «باب قول النبي ﷺ: الدين النصيحة لله ولرسوله ولأئمة المسلمين وعامتهم»، ثم وصله مسلم وأبو داود والنسائي.',
        wordingInSource: 'الدِّينُ النَّصِيحَةُ لِلَّهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ الْمُسْلِمِينَ وَعَامَّتِهِمْ.',
        isnadRuling: 'معلّق مجزوم به في صحيح البخاري، وهو صحيح موصول عند مسلم وأصحاب السنن.',
        isnadRulingSource: 'تغليق التعليق لابن حجر (2/42)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-nasihah-1',
        kind: 'shahid',
        companionName: 'أبو هريرة رضي الله عنه',
        meetingPointLabel: 'شاهد عن أبي هريرة عند الترمذي وأحمد',
        source: 'جامع الترمذي (1926)',
        hadithNumber: '1926',
        summary: 'جاء بلفظ «إن الدين النصيحة» ثلاثاً من حديث أبي هريرة رضي الله عنه.'
      }
    ],
    wordingDifferences: [
      {
        source: 'صحيح مسلم (55)',
        wording: 'لِلَّهِ وَلِكِتَابِهِ وَلِرَسُولِهِ',
        note: 'أثبتت ذكر الكتاب العزيز صراحةً مع الله ورسوله.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الإمام مسلم والحافظ ابن حجر',
        issue: 'أظهر سفيان بن عيينة تحرّيه الدقيق حين سأل سهيلاً عن الواسطة، فأخبره سهيل أنه سمعه مباشرة من عطاء بن يزيد الليثي عن تميم الداري دون واسطة أبيه.',
        source: 'صحيح مسلم (55) وفتح الباري (1/137)'
      }
    ],
    isnadConvergenceNote:
      'يدور الحديث على عطاء بن يزيد الليثي عن تميم الداري، ومنه إلى سهيل بن أبي صالح ثم سفيان بن عيينة، وهو في الوقت نفسه أنموذج تعليمي مهم لبيان الفرق بين «الموصول» في مسلم و«المعلّق المجزوم به» في ترجمة البخاري.',
    explanation:
      'النصيحة كلمة جامعة تعني إرادة الخير للمنصوح له وإخلاص المعاملة وتصفيتها من الغش؛ فهي تشمل توحيد الله، وتعظيم كتابه، واتباع رسوله، وإعانة ولاة الأمر بالحق، والرفق بعامة الناس وإرشادهم.',
    benefits: [
      'الدين ليس طقوساً معزولة بل صدقٌ وإخلاص ونصح للمجتمع كله.',
      'أمانة المحدثين في التثبت من السماع المباشر بين الراوي وشيخه.',
      'معرفة معنى «المعلّق» في صحيح البخاري وكيفية وصله في الكتب الأخرى.'
    ],
    status: 'published'
  },

  // 10. من حسن إسلام المرء تركه ما لا يعنيه — حسن + مثال المرسل (الترمذي والموطأ)
  {
    id: 'hadith-husn-islam',
    title: 'من حسن إسلام المرء تركه ما لا يعنيه',
    matn: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ.',
    companionId: 'abu-hurairah',
    topicId: 'akhlaq-adab',
    primaryBookId: 'tirmidhi',
    primaryKitabAndBab: 'كتاب الزهد — باب فيمن تكلم بكلمة ليضحك بها الناس',
    primaryHadithNumber: '2317',
    primaryVolumeAndPage: 'ج 4، ص 558',
    grade: 'hasan',
    gradeLabel: 'حسن — وتعدّدت طرقه الموصولة والمرسلة',
    gradeSummary:
      'أصل جامع في الأدب وتهذيب النفس؛ أخرجه الترمذي وابن ماجه موصولاً عن أبي هريرة، وأخرجه الإمام مالك في الموطأ مرسلاً عن علي بن الحسين (زين العابدين)، وله شواهد عن الحسين بن علي وأنس بن مالك.',
    attributionBadge: 'رواه الترمذي ومالك',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي',
        scope: 'hadith',
        ruling: 'حديث حسن، رواه الترمذي وغيره هكذا، وهو أحد الأربعة التي يدور عليها الإسلام.',
        source: 'الأربعون النووية (حديث 12)'
      },
      {
        scholar: 'الإمام أحمد وابن عبد البر وابن رجب',
        scope: 'isnad',
        ruling: 'المحفوظ عند أئمة العلل فيه طريق الزهري عن علي بن الحسين مرسلاً (كما في موطأ مالك)، وأما طريق قرة عن الزهري عن أبي سلمة عن أبي هريرة فمختلف في وصله وإرساله، ويتقوى المعنى بتعدد الطرق.',
        source: 'جامع العلوم والحكم (1/286) والتمهيد لابن عبد البر'
      }
    ],
    takhrij: [
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'كتاب الزهد — باب من حسن إسلام المرء',
        hadithNumber: '2317، 2318',
        volumeAndPage: 'ج 4، ص 558',
        companionName: 'أبو هريرة رضي الله عنه (ومرسل علي بن الحسين)'
      },
      {
        bookId: 'malik',
        bookTitle: 'موطأ الإمام مالك',
        kitabAndBab: 'كتاب حسن الخلق — باب ما جاء في حسن الخلق',
        hadithNumber: '1673',
        volumeAndPage: 'ج 2، ص 903',
        companionName: 'مرسل علي بن الحسين (زين العابدين)',
        notes: 'أصح طريق إلى الزهري عند أئمة العلل وهو مرسل.'
      },
      {
        bookId: 'ibn-majah',
        bookTitle: 'سنن ابن ماجه',
        kitabAndBab: 'كتاب الفتن — باب كف اللسان في الفتنة',
        hadithNumber: '3976',
        volumeAndPage: 'ج 2، ص 1315',
        companionName: 'أبو هريرة رضي الله عنه'
      }
    ],
    chains: [
      {
        id: 'chain-husn-mursal-malik',
        label: 'الطريق المرسَل (الأقوى عند أئمة العلل): مالك عن الزهري عن علي بن الحسين — الموطأ (1673)',
        bookId: 'malik',
        hadithNumber: '1673',
        kitabAndBab: 'كتاب حسن الخلق',
        volumeAndPage: 'ج 2، ص 903',
        continuityType: 'mursal',
        narratorIds: [
          'prophet-muhammad',
          'ali-ibn-alhusayn',
          'ibn-shihab-alzuhri',
          'malik-ibn-anas',
          'yahya-ibn-yahya-allaythi'
        ],
        connectedText:
          'حدثني يحيى بن يحيى الليثي عن مالك بن أنس عن ابن شهاب الزهري عن علي بن الحسين بن علي بن أبي طالب أن رسول الله ﷺ قال (مرسلاً، إذ علي بن الحسين تابعي لم يدرك النبي ﷺ).',
        wordingInSource: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ.',
        isnadRuling: 'إسناد صحيح مرسل؛ رجّح الترمذي والدارقطني وأحمد إرساله على وصله.',
        isnadRulingSource: 'جامع الترمذي (2318) وعلل الدارقطني'
      },
      {
        id: 'chain-husn-abuhurairah',
        label: 'الطريق الموصول: قرة بن عبد الرحمن عن الزهري عن أبي سلمة عن أبي هريرة — الترمذي (2317)',
        bookId: 'tirmidhi',
        hadithNumber: '2317',
        kitabAndBab: 'كتاب الزهد',
        volumeAndPage: 'ج 4، ص 558',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'abu-hurairah',
          'abu-salamah-ibn-abd-alrahman',
          'ibn-shihab-alzuhri',
          'qurrah-ibn-abd-alrahman',
          'alawzai',
          'alwalid-ibn-muslim',
          'abdul-rahman-ibn-ibrahim'
        ],
        connectedText:
          'عن الأوزاعي عن قرة بن عبد الرحمن عن الزهري عن أبي سلمة بن عبد الرحمن عن أبي هريرة رضي الله عنه عن النبي ﷺ.',
        wordingInSource: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ.',
        isnadRuling: 'إسناد غريب مختلف فيه؛ قرة بن عبد الرحمن فيه لين عند بعض النقاد وخالف مالكاً الذي أرسله عن الزهري.',
        isnadRulingSource: 'جامع الترمذي (2317) وجامع العلوم والحكم (1/286)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-husn-1',
        kind: 'shahid',
        companionName: 'الحسين بن علي رضي الله عنهما',
        meetingPointLabel: 'شاهد موصول في مسند أحمد والمعجم الكبير للطبراني',
        source: 'مسند الإمام أحمد (1737)',
        hadithNumber: '1737',
        summary: 'يروى عن الحسين بن علي مرفوعاً مما يقوّي مرسل ابنه علي بن الحسين ويجبر الحديث إلى درجة الحسن.'
      }
    ],
    wordingDifferences: [
      {
        source: 'موطأ مالك والترمذي',
        wording: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ',
        note: 'اتفقت الألفاظ في سائر الطرق المرسلة والموصولة على هذا النص الموجز المحكم.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الإمام الترمذي وأبو حاتم الرازي والدارقطني',
        issue: 'مثال تطبيقي نفيس لاختلاف الوصل والإرسال عند المدار (ابن شهاب الزهري): رواه مالك — وهو أثبت الناس في الزهري — عن الزهري عن علي بن الحسين مرسلاً، بينما وصله قرة بن عبد الرحمن عن الزهري عن أبي سلمة عن أبي هريرة.',
        source: 'علل الحديث لابن أبي حاتم وجامع الترمذي (2318)'
      }
    ],
    isnadConvergenceNote:
      'مدار الحديث على الإمام ابن شهاب الزهري، وقد اختلف أصحابه عليه: فرواه الإمام مالك عنه عن علي بن الحسين (مرسلاً)، ووصله قرة بن عبد الرحمن عنه عن أبي سلمة عن أبي هريرة؛ ومن هنا يظهر بدقة عمل أئمة العلل في الموازنة بين الرواة.',
    explanation:
      'إذا حسن إسلام العبد اشتغل بمعالي الأمور النافعة في دينه ودنياه، وكفّ لسانه وجوارحه عن الفضول وتتبع شؤون الناس وما لا فائدة فيه.',
    benefits: [
      'حفظ الوقت واللسان والقلب من التشتت فيما لا ينفع.',
      'معيار «ما يعنيك» هو الشرع والمصلحة المعتبرة لا مجرد الهوى.',
      'فهم عملي لمعنى «المرسَل» وكيفية دراسة اختلاف الوصل والإرسال عند الزهري.'
    ],
    status: 'published'
  },

  // 11. لا ضرر ولا ضرار — حسن بمجموع طرقه (مثال المرسل والمنقطع وتعدد الطرق)
  {
    id: 'hadith-la-darar',
    title: 'لا ضرر ولا ضرار — القاعدة الفقهية الكبرى',
    matn: 'لَا ضَرَرَ وَلَا ضِرَارَ.',
    companionId: 'ubadah-ibn-alsamit',
    topicId: 'fiqh-qawaid',
    primaryBookId: 'ibn-majah',
    primaryKitabAndBab: 'كتاب الأحكام — باب من بنى في حقه ما يضر بجاره',
    primaryHadithNumber: '2340',
    primaryVolumeAndPage: 'ج 2، ص 784',
    grade: 'hasan',
    gradeLabel: 'حسن بمجموع طرقه وشواهده',
    gradeSummary:
      'قاعدة فقهية كلية من القواعد الخمس الكبرى؛ لكل طريق من طرقه المفردة مقال (بين إرسال وانقطاع وكلام في بعض الرواة)، لكنه يرتقي إلى الحسن بل الصحيح لغيره بمجموع طرقه وتلقّي الفقهاء له بالقبول كما قرّر النووي وابن الصلاح وابن رجب.',
    attributionBadge: 'رواه ابن ماجه ومالك والدارقطني',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي وابن الصلاح',
        scope: 'hadith',
        ruling: 'حديث حسن، له طرق يقوي بعضها بعضاً، وتلقّاه العلماء والفقهاء بالقبول والعمل.',
        source: 'الأربعون النووية (حديث 32) وجامع العلوم والحكم'
      },
      {
        scholar: 'الإمام الدارقطني وابن رجب',
        scope: 'isnad',
        ruling: 'أسانيده المفردة لا يخلو واحد منها من إرسال أو انقطاع أو لين، غير أن تعدد مخارجها عن عبادة وابن عباس وأبي سعيد وعمرو بن يحيى يثبت له أصلاً قوياً.',
        source: 'سنن الدارقطني وجامع العلوم والحكم (2/207)'
      }
    ],
    takhrij: [
      {
        bookId: 'ibn-majah',
        bookTitle: 'سنن ابن ماجه',
        kitabAndBab: 'كتاب الأحكام — باب من بنى في حقه ما يضر بجاره',
        hadithNumber: '2340، 2341',
        volumeAndPage: 'ج 2، ص 784',
        companionName: 'عبادة بن الصامت وعبد الله بن عباس رضي الله عنهما'
      },
      {
        bookId: 'malik',
        bookTitle: 'موطأ الإمام مالك',
        kitabAndBab: 'كتاب الأقضية — باب القضاء في المرفق',
        hadithNumber: '1429',
        volumeAndPage: 'ج 2، ص 745',
        companionName: 'مرسل يحيى بن عمارة المازني'
      },
      {
        bookId: 'daraqutni',
        bookTitle: 'سنن الدارقطني',
        kitabAndBab: 'كتاب البيوع',
        hadithNumber: '3079',
        volumeAndPage: 'ج 4، ص 50',
        companionName: 'أبو سعيد الخدري وابن عباس رضي الله عنهم'
      },
      {
        bookId: 'bayhaqi',
        bookTitle: 'السنن الكبرى للبيهقي',
        kitabAndBab: 'كتاب الصلح — باب لا ضرر ولا ضرار',
        hadithNumber: '11384',
        volumeAndPage: 'ج 6، ص 69',
        companionName: 'ابن عباس وأبو سعيد رضي الله عنهم'
      }
    ],
    chains: [
      {
        id: 'chain-darar-ubadah',
        label: 'طريق عبادة بن الصامت (مثال «المنقطع» لعدم لقاء إسحاق بجده) — ابن ماجه (2340)',
        bookId: 'ibn-majah',
        hadithNumber: '2340',
        kitabAndBab: 'كتاب الأحكام',
        volumeAndPage: 'ج 2، ص 784',
        continuityType: 'munqati',
        narratorIds: [
          'prophet-muhammad',
          'ubadah-ibn-alsamit',
          'ishaq-ibn-yahya',
          'abd-alaziz-aldarawardi',
          'qutaybah-ibn-said'
        ],
        connectedText:
          'عن قتيبة بن سعيد عن عبد العزيز الدراوردي عن إسحاق بن يحيى بن الوليد عن عبادة بن الصامت أن رسول الله ﷺ قضى أن لا ضرر ولا ضرار.',
        wordingInSource: 'قَضَى أَنْ لَا ضَرَرَ وَلَا ضِرَارَ.',
        isnadRuling: 'إسناد منقطع؛ لأن إسحاق بن يحيى لم يدرك جده عبادة بن الصامت، فيكون بينهما واسطة ساقطة.',
        isnadRulingSource: 'جامع العلوم والحكم (2/207) وإرواء الغليل (896)'
      },
      {
        id: 'chain-darar-malik-mursal',
        label: 'طريق الإمام مالك (مثال «المرسَل») — الموطأ (1429)',
        bookId: 'malik',
        hadithNumber: '1429',
        kitabAndBab: 'كتاب الأقضية',
        volumeAndPage: 'ج 2، ص 745',
        continuityType: 'mursal',
        narratorIds: [
          'prophet-muhammad',
          'yahya-ibn-umarah',
          'amr-ibn-yahya-almazini',
          'malik-ibn-anas',
          'yahya-ibn-yahya-allaythi'
        ],
        connectedText:
          'عن يحيى بن يحيى الليثي عن مالك عن عمرو بن يحيى المازني عن أبيه (يحيى بن عمارة) أن رسول الله ﷺ قال: لا ضرر ولا ضرار.',
        wordingInSource: 'لَا ضَرَرَ وَلَا ضِرَارَ.',
        isnadRuling: 'إسناد رجاله ثقات لكنه مرسل؛ لأن يحيى بن عمارة تابعي لم يصحب النبي ﷺ.',
        isnadRulingSource: 'التمهيد لابن عبد البر (20/158)'
      },
      {
        id: 'chain-darar-ibnabbas',
        label: 'طريق ابن عباس (عكرمة ← جابر الجعفي) — ابن ماجه (2341) وأحمد',
        bookId: 'ibn-majah',
        hadithNumber: '2341',
        kitabAndBab: 'كتاب الأحكام',
        volumeAndPage: 'ج 2، ص 784',
        continuityType: 'muttasil',
        narratorIds: [
          'prophet-muhammad',
          'ibn-abbas',
          'ikrimah-mawla-ibn-abbas',
          'jabir-aljufi',
          'sufyan-althawri',
          'waki-ibn-aljarrah'
        ],
        connectedText:
          'عن وكيع عن سفيان الثوري عن جابر الجعفي عن عكرمة عن ابن عباس قال: قال رسول الله ﷺ: لا ضرر ولا ضرار.',
        wordingInSource: 'لَا ضَرَرَ وَلَا ضِرَارَ.',
        isnadRuling: 'في إسناده جابر الجعفي وهو ضعيف، لكن يُستشهد به في مجموع الطرق مع طريق عطاء عن ابن عباس عند البيهقي والدارقطني.',
        isnadRulingSource: 'سنن الدارقطني وجامع العلوم والحكم'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-darar-1',
        kind: 'shahid',
        companionName: 'أبو سعيد الخدري رضي الله عنه',
        meetingPointLabel: 'شاهد في سنن الدارقطني والمستدرك والبيهقي',
        source: 'سنن الدارقطني (3079) والسنن الكبرى للبيهقي (11384)',
        hadithNumber: '3079',
        summary: 'صحّح الحاكم طريق أبي سعيد الخدري وتابعه شواهد عبادة وابن عباس ومرسل مالك.'
      }
    ],
    wordingDifferences: [
      {
        source: 'سنن ابن ماجه (2340)',
        wording: 'قَضَى أَنْ لَا ضَرَرَ وَلَا ضِرَارَ',
        note: 'بصيغة القضاء النبوي الملزم في المعاملات والجوار.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الحافظ ابن رجب والعلائي',
        issue: 'يبين هذا الحديث قاعدة مهمة في علم الحديث: قد يكون كل إسناد بمفرده ضعيفاً لانقطاع أو إرسال، ثم يرتقي الحديث بمجموع طرقه المتعددة المخارج إلى درجة الحسن لغيره ما لم يشتد ضعفها.',
        source: 'جامع العلوم والحكم (2/207)'
      }
    ],
    isnadConvergenceNote:
      'تتفرق طرق هذا الحديث على عدة مخارج مستقلة (عبادة بن الصامت، ابن عباس، مرسل يحيى بن عمارة في الموطأ، وأبي سعيد الخدري)، وهو أنموذج علمي حي للتمييز بين «الحكم على الإسناد المنفرد» و«الحكم على الحديث بمجموع طرقه».',
    explanation:
      'قاعدة شرعية عامة تحرّم إلحاق الأذى بالنفس أو بالغير ابتداءً (الضرر)، وتحرّم مقابلة الضرر بضرر مثله على وجه التشفي والانتقام بغير حق (الضرار).',
    benefits: [
      'أصل القاعدة الفقهية الكبرى: «الضرر يُزال».',
      'حماية حقوق الجوار والبيئة والأسواق والمعاملات المالية من الإضرار.',
      'تطبيق علمي واضح للفرق بين المنقطع والمرسل والحسن لغيره.'
    ],
    status: 'published'
  },

  // 12. اطلبوا العلم ولو بالصين — ضعيف جداً / منكر (توثيق قسم الأحاديث الضعيفة بدقة علمية)
  {
    id: 'hadith-utlubu-alilm',
    title: 'دراسة نقدية لحديث: «اطلبوا العلم ولو بالصين»',
    matn: 'اطْلُبُوا الْعِلْمَ وَلَوْ بِالصِّينِ، فَإِنَّ طَلَبَ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ.',
    companionId: 'anas-ibn-malik',
    topicId: 'ilm-riwayah',
    primaryBookId: 'bayhaqi',
    primaryKitabAndBab: 'شعب الإيمان — باب في طلب العلم (مع بيان ضعفه)',
    primaryHadithNumber: '1663',
    primaryVolumeAndPage: 'ج 2، ص 253',
    grade: 'daif',
    gradeLabel: 'ضعيف جداً (مشهور على الألسنة ولا يصح إسناده)',
    gradeSummary:
      'مثَل علمي مهم في قسم الأحاديث الضعيفة: اشتُهر على ألسنة الناس لكن أئمة الحديث — كالبيهقي وابن حبان والعقيلي والذهبي وابن الجوزي — بيّنوا أن إسناده ضعيف جداً لا يصح نسبته إلى النبي ﷺ بلفظ «ولو بالصين»، بينما يصح شطره الثاني «طلب العلم فريضة على كل مسلم» من طرق أخرى.',
    attributionBadge: 'ضعيف — شعب الإيمان للبيهقي',
    scholarlyRulings: [
      {
        scholar: 'الإمام البيهقي',
        scope: 'hadith',
        ruling: 'هذا حديث متنه مشهور وأسانيده ضعيفة.',
        source: 'شعب الإيمان (2/253) والمدخل إلى السنن الكبرى'
      },
      {
        scholar: 'الإمام ابن حبان والعقيلي',
        scope: 'isnad',
        ruling: 'باطل لا أصل له بهذا الإسناد؛ مداره على أبي عاتكة طريف بن سلمان وهو منكر الحديث ذاهب الحديث.',
        source: 'المجروحين لابن حبان والضعفاء الكبير للعقيلي'
      },
      {
        scholar: 'الحافظ الذهبي وابن الجوزي',
        scope: 'hadith',
        ruling: 'أورده ابن الجوزي في الموضوعات، وتعقّبه بعض الحفاظ كالمزي والذهبي بأنه ضعيف واهٍ جداً لا يثبت مرفوعاً.',
        source: 'الموضوعات لابن الجوزي (1/215) وميزان الاعتدال للذهبي'
      }
    ],
    takhrij: [
      {
        bookId: 'bayhaqi',
        bookTitle: 'شعب الإيمان للبيهقي',
        kitabAndBab: 'باب في طلب العلم',
        hadithNumber: '1663',
        volumeAndPage: 'ج 2، ص 253',
        companionName: 'أنس بن مالك رضي الله عنه',
        notes: 'عقّب عليه البيهقي مباشرة بقوله: «متنه مشهور وأسانيده ضعيفة».'
      }
    ],
    chains: [
      {
        id: 'chain-sin-bayhaqi',
        label: 'طريق أبي عاتكة طريف بن سلمان ← الحسن بن عطية — شعب الإيمان للبيهقي (1663)',
        bookId: 'bayhaqi',
        hadithNumber: '1663',
        kitabAndBab: 'شعب الإيمان — باب في طلب العلم',
        volumeAndPage: 'ج 2، ص 253',
        continuityType: 'munqati',
        narratorIds: [
          'prophet-muhammad',
          'anas-ibn-malik',
          'abu-atikah-tarif',
          'alhasan-ibn-atiyyah',
          'ahmad-ibn-abdullah-aljuybari'
        ],
        connectedText:
          'من طريق الحسن بن عطية عن أبي عاتكة طريف بن سلمان عن أنس بن مالك مرفوعاً، وفي بعض طرقه أحمد بن عبد الله الجويباري وهو كذاب وضّاع.',
        wordingInSource: 'اطْلُبُوا الْعِلْمَ وَلَوْ بِالصِّينِ...',
        isnadRuling: 'إسناد ضعيف جداً بل ساقط: فيه أبو عاتكة طريف بن سلمان (منكر الحديث عند البخاري)، وفي طريق آخر أحمد الجويباري (وضّاع متروك).',
        isnadRulingSource: 'التاريخ الكبير للبخاري وميزان الاعتدال للذهبي'
      },
      {
        id: 'chain-sin-mudal-example',
        label: 'مثال «المعضَل» (إسقاط راويين فأكثر على التوالي عند التداول بلا إسناد)',
        bookId: 'bayhaqi',
        hadithNumber: '1663 (تعليقاً)',
        kitabAndBab: 'بيان خطورة الإعضال في الأسانيد الواهية',
        volumeAndPage: 'ج 2، ص 254',
        continuityType: 'mudal',
        narratorIds: ['prophet-muhammad', 'alhasan-ibn-atiyyah'],
        connectedText:
          'مثال توضيحي للإعضال: حين يُروى الخبر بسقوط طبقتين متتاليتين (الصحابي والتابعي) من السند فلا يُعرف حال الساقطين؛ وهو أشد ضعفاً من المنقطع.',
        wordingInSource: 'اطْلُبُوا الْعِلْمَ وَلَوْ بِالصِّينِ.',
        isnadRuling: 'إسناد معضل ضعيف جداً لا يُحتج به.',
        isnadRulingSource: 'علوم الحديث لابن الصلاح ونزهة النظر لابن حجر'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-ilm-sahih',
        kind: 'shahid',
        companionName: 'أبو هريرة رضي الله عنه (البديل الصحيح في فضل الرحلة للعلم)',
        meetingPointLabel: 'بديل صحيح متفق عليه/مسلم في فضل السعي لطلب العلم',
        source: 'صحيح مسلم (2699)',
        hadithNumber: '2699',
        summary: 'يغني عنه قوله ﷺ في صحيح مسلم: «وَمَنْ سَلَكَ طَرِيقاً يَلْتَمِسُ فِيهِ عِلْماً سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقاً إِلَى الْجَنَّةِ».'
      }
    ],
    wordingDifferences: [
      {
        source: 'التمييز بين شطري الحديث',
        wording: '«طلب العلم فريضة على كل مسلم» (ثابت حسن بطرقه عند ابن ماجه 224) ≠ «ولو بالصين» (ضعيف جداً)',
        note: 'الواجب على الباحث التفريق بين الجزء الثابت في السنة والزيادة الضعيفة التي لا تثبت.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الإمام البخاري وأبو حاتم الرازي والذهبي',
        issue: 'علة الإسناد الأساسية هي تفرد أبي عاتكة طريف بن سلمان وهو منكر الحديث، وزاد بعض الوضّاعين كأحمد بن عبد الله الجويباري في تركيبه؛ فلا يجوز الجزم بنسبته إلى النبي ﷺ.',
        source: 'الجرح والتعديل لابن أبي حاتم وميزان الاعتدال'
      }
    ],
    isnadConvergenceNote:
      'نموذج تطبيقي لعمل المحدثين في نقد الرجال والعلل: يبين كيف يكشف فحص الإسناد وجود راوٍ منكر الحديث (أبو عاتكة) أو وضّاع (الجويباري)، وكيف نفرّق بين «شهرة الحديث على الألسنة» و«ثبوته بالإسناد الصحيح».',
    explanation:
      'حثّ الإسلام على طلب العلم والرحلة في تحصيله ثابت بالقرآن والأحاديث الصحيحة المستفيضة، لكن لا يجوز نسبة لفظ «اطلبوا العلم ولو بالصين» جازماً إلى النبي ﷺ لشدة ضعف إسناده، ويُكتفى بالأحاديث الصحيحة كحديث «من سلك طريقاً يلتمس فيه علماً».',
    benefits: [
      'الشهرة على ألسنة الناس لا تعني صحة الحديث ما لم يثبت إسناده.',
      'أهمية مراجعة أقوال أئمة الجرح والتعديل في رجال الإسناد قبل الاحتجاج بالخبر.',
      'السنة الصحيحة غنية بأصح النصوص في فضل العلم والرحلة في طلبه.'
    ],
    status: 'published'
  },

  // 13. حب الوطن من الإيمان — موضوع / لا أصل له (للتحذير العلمي الموثّق)
  {
    id: 'hadith-hubb-alwatan-mawdu',
    title: 'التحذير العلمي من عبارة «حُبّ الوطن من الإيمان» المنسوبة للنبي ﷺ',
    matn: '«حُبُّ الْوَطَنِ مِنَ الْإِيمَانِ» — (تنبيه علمي: هذا اللفظ موضوع لا يصح نسبته إلى النبي ﷺ، وإن كان معناه الفطري في محبة الأهل والديار مباحاً).',
    companionId: 'anas-ibn-malik',
    topicId: 'ilm-riwayah',
    primaryBookId: 'bayhaqi',
    primaryKitabAndBab: 'بيان الأحاديث المشتهرة التي لا أصل لها مرفوعاً',
    primaryHadithNumber: 'انظر: المقاصد الحسنة (386)',
    primaryVolumeAndPage: 'المقاصد الحسنة للسخاوي ص 297',
    grade: 'mawdu',
    gradeLabel: 'موضوع — لا يصح نسبته إلى النبي ﷺ',
    gradeSummary:
      'نصّ أئمة الحديث ونقّاد الأحاديث المشتهرة كالإمام الصغاني والحافظ السخاوي والشيخ الألباني على أن هذه العبارة موضوعة ولا أصل لها بإسناد يصح عن النبي ﷺ، وإنما تُذكر هنا للتحذير العلمي والتمييز بين الثابت والموضوع.',
    attributionBadge: 'موضوع — للتحذير العلمي',
    scholarlyRulings: [
      {
        scholar: 'الإمام الحسن بن محمد الصغاني',
        scope: 'hadith',
        ruling: 'حكم عليه بأنه موضوع ولا أصل له مرفوعاً إلى النبي ﷺ.',
        source: 'الموضوعات للصغاني (ص 53)'
      },
      {
        scholar: 'الحافظ شمس الدين السخاوي',
        scope: 'hadith',
        ruling: 'لم أقف عليه مرفوعاً، ومعناه صحيح في الجملة من حيث الجبلة الفطرية لكن لا يُنسب حديثاً للنبي ﷺ.',
        source: 'المقاصد الحسنة في بيان كثير من الأحاديث المشتهرة على الألسنة (رقم 386)'
      },
      {
        scholar: 'الشيخ محمد ناصر الدين الألباني',
        scope: 'hadith',
        ruling: 'موضوع، أورده في سلسلة الأحاديث الضعيفة والموضوعة تحذيراً من نسبته إلى النبي ﷺ.',
        source: 'سلسلة الأحاديث الضعيفة والموضوعة (رقم 36)'
      }
    ],
    takhrij: [
      {
        bookId: 'bayhaqi',
        bookTitle: 'المقاصد الحسنة للسخاوي وكشف الخفاء للعجلوني',
        kitabAndBab: 'حرف الحاء — الأحاديث المشتهرة التي لا أصل لها',
        hadithNumber: '386 (السخاوي)',
        volumeAndPage: 'ص 297',
        companionName: 'لا يثبت له صحابي ولا إسناد متصل',
        notes: 'تُذكر هذه العبارة في كتب الموضوعات والأحاديث المشتهرة للتحذير من عزوها إلى النبي ﷺ.'
      }
    ],
    chains: [
      {
        id: 'chain-hubb-alwatan-no-isnad',
        label: 'تنبيه إسنادي: لا يثبت له إسناد متصل إلى النبي ﷺ',
        bookId: 'bayhaqi',
        hadithNumber: 'بلا إسناد ثابت',
        kitabAndBab: 'كتب الموضوعات والمشتهرة',
        volumeAndPage: 'المقاصد الحسنة (386)',
        continuityType: 'mudal',
        narratorIds: ['prophet-muhammad', 'alhasan-ibn-atiyyah'],
        connectedText:
          'لا يوجد لهذا اللفظ إسناد صحيح ولا حسن ولا حتى ضعيف معتبر إلى النبي ﷺ؛ وقد جزم الصغاني والألباني بوضعه، وقال السخاوي: لم أقف عليه.',
        wordingInSource: 'حُبُّ الْوَطَنِ مِنَ الْإِيمَانِ (منسوب بلا إسناد).',
        isnadRuling: 'لا أصل له بإسناد معتبر — محكوم عليه بالوضع عند نقاد الموضوعات.',
        isnadRulingSource: 'الموضوعات للصغاني والمقاصد الحسنة للسخاوي'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-hubb-alwatan-sahih',
        kind: 'shahid',
        companionName: 'أنس بن مالك وعبد الله بن عباس رضي الله عنهم (البديل الصحيح في الحنين للوطن)',
        meetingPointLabel: 'البديل الصحيح في صحيح البخاري في محبة النبي ﷺ للمدينة ومكة',
        source: 'صحيح البخاري (1886)',
        hadithNumber: '1886',
        summary: 'في الصحيح أن النبي ﷺ كان إذا قدم من سفر فنظر إلى جدرات المدينة أوضع راحلته من حبها، وقال عن مكة: «ما أطيبك من بلد وأحبك إلي».'
      }
    ],
    wordingDifferences: [
      {
        source: 'الفرق بين المعنى اللغوي ونسبته للحديث',
        wording: 'المعنى الفطري في محبة الوطن مشروع، لكن نسبته بلفظ «من الإيمان» حديثاً نبوياً لا تجوز.',
        note: 'القاعدة عند المحدثين أن صحة المعنى في ذاته لا تسوّغ نسبة اللفظ إلى النبي ﷺ دون إسناد.'
      }
    ],
    ilalNotes: [
      {
        critic: 'الصغاني والسخاوي والعجلوني',
        issue: 'عبارة مشتهرة على ألسنة الناس والأدباء دون وجود إسناد مسند إلى النبي ﷺ في دواوين السنة المعتمدة.',
        source: 'المقاصد الحسنة (386)'
      }
    ],
    isnadConvergenceNote:
      'يُعرض هذا المثال في قسم «الأحاديث الموضوعة» بياناً لمنهج المحدثين في التفريق بين المقولات المشتهرة ذات المعنى الصحيح وبين الحديث النبوي الثابت بالإسناد.',
    explanation:
      'محبة الإنسان لبلده وحنينه إلى دياره أمر فطري مشروع دلّت عليه السيرة النبوية الصحيحة، غير أن عبارة «حب الوطن من الإيمان» لم تثبت حديثاً عن النبي ﷺ، فلا يجوز روايتها عنه إلا على سبيل البيان والتحذير.',
    benefits: [
      'صحة المعنى في ذاته لا تبيح نسبته إلى رسول الله ﷺ بلا دليل.',
      'الرجوع إلى كتب الأحاديث المشتهرة والموضوعات يصون اللسان عن الكذب غير المقصود على النبي ﷺ.',
      'وجود البدائل النبوية الصحيحة في البخاري ومسلم يغني تماماً عن الألفاظ التي لا أصل لها.'
    ],
    status: 'published'
  },

  // 14. اختلاف أمتي رحمة — لا أصل له / موضوع مرفوعاً (للتحذير العلمي الموثّق)
  {
    id: 'hadith-ikhtilaf-ummati-mawdu',
    title: 'التحذير العلمي من خبر «اختلاف أمتي رحمة» المنسوب مرفوعاً',
    matn: '«اخْتِلَافُ أُمَّتِي رَحْمَةٌ» — (تنبيه علمي: لم يقف له أئمة الحديث على إسناد صحيح ولا ضعيف ولا موضوع متصل مرفوعاً إلى النبي ﷺ).',
    companionId: 'ibn-umar',
    topicId: 'ilm-riwayah',
    primaryBookId: 'bayhaqi',
    primaryKitabAndBab: 'بيان ما لا أصل له من الأخبار المشتهرة',
    primaryHadithNumber: 'انظر: الأسرار المرفوعة (101)',
    primaryVolumeAndPage: 'الأسرار المرفوعة لملا علي القاري ص 109',
    grade: 'mawdu',
    gradeLabel: 'لا أصل له مرفوعاً — للتحذير العلمي',
    gradeSummary:
      'قال الإمام تاج الدين السبكي: «ليس بمعروف عند المحدثين، ولم أقف له على سند صحيح ولا ضعيف ولا موضوع»، وأقره الحافظ العراقي والسيوطي والمناوي والألباني؛ فلا يصح عزوه إلى النبي ﷺ.',
    attributionBadge: 'لا أصل له — للتحذير العلمي',
    scholarlyRulings: [
      {
        scholar: 'الإمام تاج الدين السبكي',
        scope: 'hadith',
        ruling: 'ليس بمعروف عند المحدثين، ولم أقف له على سند صحيح ولا ضعيف ولا موضوع.',
        source: 'طبقات الشافعية الكبرى وفيض القدير للمناوي (1/210)'
      },
      {
        scholar: 'الإمام السيوطي وملا علي القاري',
        scope: 'hadith',
        ruling: 'نقل السيوطي كلام السبكي وأقره، وأورده ملا علي القاري في الأسرار المرفوعة في الأخبار الموضوعة.',
        source: 'الجامع الصغير والأسرار المرفوعة (رقم 101)'
      },
      {
        scholar: 'الشيخ محمد ناصر الدين الألباني',
        scope: 'hadith',
        ruling: 'لا أصل له؛ وقد جهد المحدثون في الوقوف له على سند فلم يجدوا.',
        source: 'سلسلة الأحاديث الضعيفة والموضوعة (رقم 57)'
      }
    ],
    takhrij: [
      {
        bookId: 'bayhaqi',
        bookTitle: 'الأسرار المرفوعة وفيض القدير والمقاصد الحسنة',
        kitabAndBab: 'الأخبار المشتهرة التي لا إسناد لها مرفوعاً',
        hadithNumber: '57 (الضعيفة) / 101 (الأسرار)',
        volumeAndPage: 'فيض القدير ج 1، ص 210',
        companionName: 'لا يثبت له صحابي مرفوعاً',
        notes: 'ذُكر عن عمر بن عبد العزيز كلام مقارب في سعة اجتهاد الصحابة، وليس حديثاً نبوياً.'
      }
    ],
    chains: [
      {
        id: 'chain-ikhtilaf-no-isnad',
        label: 'تنبيه إسنادي: لم يقف له الحفاظ على إسناد مرفوع',
        bookId: 'bayhaqi',
        hadithNumber: 'بلا إسناد مرفوع',
        kitabAndBab: 'كتب العلل والموضوعات',
        volumeAndPage: 'فيض القدير (1/210)',
        continuityType: 'mudal',
        narratorIds: ['prophet-muhammad', 'alhasan-ibn-atiyyah'],
        connectedText:
          'أجمع الحفاظ المتأخرون كالسبكي والعراقي والسخاوي والسيوطي على أنه لا يوجد لهذا النص إسناد مرفوع متصل إلى النبي ﷺ في أي ديوان من دواوين السنة.',
        wordingInSource: 'اخْتِلَافُ أُمَّتِي رَحْمَةٌ (مشهور بلا إسناد مرفوع).',
        isnadRuling: 'لا أصل له مرفوعاً إلى النبي ﷺ بتاتاً.',
        isnadRulingSource: 'طبقات السبكي وفيض القدير والضعيفة (57)'
      }
    ],
    mutabaatAndShawahid: [
      {
        id: 'shahid-ikhtilaf-quran',
        kind: 'shahid',
        companionName: 'النصوص الشرعية المحكمة في الاجتماع وذم التفرق',
        meetingPointLabel: 'توجيه القرآن والسنة الصحيحة في ذم التفرق المذموم',
        source: 'سورة هود (118-119) وصحيح البخاري (2410)',
        hadithNumber: '2410',
        summary: 'في الصحيحين النهي عن الاختلاف المفضي للتنازع: «لا تختلفوا فإن من كان قبلكم اختلفوا فهلكوا»، أما اختلاف الفروع الاجتهادية المعتبرة فله ضوابطه العلمية.'
      }
    ],
    wordingDifferences: [
      {
        source: 'الأثر المروي عن عمر بن عبد العزيز',
        wording: '«ما يسرني أن أصحاب محمد ﷺ لم يختلفوا...»',
        note: 'هذا أثر عن التابعي الجليل عمر بن عبد العزيز في مسائل الاجتهاد وليس حديثاً مرفوعاً للنبي ﷺ.'
      }
    ],
    ilalNotes: [
      {
        critic: 'تاج الدين السبكي والحافظ العراقي',
        issue: 'مثال مشهور على تداول جملة في كتب الفقه والأدب ونسبتها خطأً إلى الحديث النبوي دون وجود إسناد لها في كتب السنة.',
        source: 'فيض القدير (1/210)'
      }
    ],
    isnadConvergenceNote:
      'يوضح هذا النموذج في قسم «الأحاديث الموضوعة» ضرورة التحقق من وجود الإسناد قبل نسبة أي مقولة مشهورة إلى النبي ﷺ، عملاً بحديث «من كذب علي متعمداً».',
    explanation:
      'الاختلاف في أصول الدين والتفرق المذموم ليس رحمة، وإنما الرحمة في الاجتماع على الحق وسعة الفقه المنضبط بالدليل؛ ولا يجوز عزو عبارة «اختلاف أمتي رحمة» إلى النبي ﷺ لعدم ثبوت إسناد لها.',
    benefits: [
      'التمييز الدقيق بين الحديث النبوي المرفوع وبين آثار السلف والمقولات الفقهية.',
      'التثبت العلمي يحفظ قدسية السنة النبوية من دخول ما ليس منها.'
    ],
    status: 'published'
  },

  // 15. نموذج موثّق للحديث «المختلف في حكمه» بين التحسين والتضعيف (🟡 أصفر)
  {
    id: 'hadith-la-wudu-disputed',
    title: 'التسمية عند الوضوء — نموذج الحديث المختلف في حكمه',
    matn: 'لَا وُضُوءَ لِمَنْ لَمْ يَذْكُرِ اسْمَ اللَّهِ تَعَالَى عَلَيْهِ.',
    companionId: 'abu-hurairah',
    topicId: 'fiqh-qawaid',
    primaryBookId: 'abu-dawud',
    primaryKitabAndBab: 'كتاب الطهارة — باب في التسمية على الوضوء',
    primaryHadithNumber: '101',
    primaryVolumeAndPage: 'ج 1، ص 25 (طبعة محمد محيي الدين)',
    grade: 'daif',
    gradeLabel: 'فيه خلاف بين أهل العلم (بين التحسين لغيره والتضعيف)',
    gradeSubLabel: 'فيه خلاف في الحكم (بين الحسن لغيره والضعيف)',
    gradeColorKey: 'disputed',
    takhrijRank: 'sunan-other',
    gradeSummary:
      'من أشهر الأمثلة العلمية على اختلاف الحفاظ في الحكم على الحديث: ضعّف الإمام أحمد بن حنبل أسانيده المفردة وأعلّ البخاري طريق أبي هريرة بالانقطاع، بينما حسّنه جمع من الحفاظ كابن كثير وابن حجر العسقلاني وابن الصلاح بمجموع طرقه وشواهده عن عدة صحابة.',
    weaknessOrIlalReason:
      'في طريق أبي هريرة انقطاع بين يعقوب بن سلمة الليثي وأبيه وبين أبيه وأبي هريرة كما نصّ الإمام البخاري، وفي طريق سعيد بن زيد كلام في رباح بن عبد الرحمن؛ غير أن تعدد الطرق عن أبي هريرة وسعيد بن زيد وأبي سعيد الخدري جعل جمعاً من الحفاظ يرتقون به إلى «حسن لغيره».',
    attributionBadge: 'أخرجه أصحاب السنن (مختلف فيه)',
    scholarlyRulings: [
      {
        scholar: 'الإمام أحمد بن حنبل',
        scope: 'hadith',
        ruling: 'قال: لا أعلم في هذا الباب حديثاً له إسناد جيد (يعني أن كل طريق منفرد لا يخلو من مقال).',
        source: 'سنن الترمذي عقب حديث (25)، التلخيص الحبير (1/140)'
      },
      {
        scholar: 'الإمام البخاري',
        scope: 'isnad',
        ruling: 'أعلّ طريق أبي هريرة بالانقطاع، وقال عن طريق سعيد بن زيد: هو أحسن شيء في هذا الباب.',
        source: 'التاريخ الكبير، علل الترمذي الكبير'
      },
      {
        scholar: 'الحافظ ابن حجر العسقلاني',
        scope: 'hadith',
        ruling: 'الظاهر أن مجموع الأحاديث يُحدث قوةً تدل على أن له أصلاً، فيرتقي إلى الحسن لغيره.',
        source: 'التلخيص الحبير (1/142)'
      },
      {
        scholar: 'الحافظ ابن كثير',
        scope: 'hadith',
        ruling: 'حديث حسن أو صحيح بمجموع طرقه وشواهده.',
        source: 'إرشاد الفقيه (1/43)'
      }
    ],
    takhrij: [
      {
        bookId: 'abu-dawud',
        bookTitle: 'سنن أبي داود',
        kitabAndBab: 'كتاب الطهارة — باب التسمية على الوضوء',
        hadithNumber: '101',
        volumeAndPage: 'ج 1، ص 25',
        companionName: 'أبو هريرة رضي الله عنه'
      },
      {
        bookId: 'tirmidhi',
        bookTitle: 'جامع الترمذي',
        kitabAndBab: 'أبواب الطهارة — باب ما جاء في التسمية عند الوضوء',
        hadithNumber: '25',
        volumeAndPage: 'ج 1، ص 38',
        companionName: 'سعيد بن زيد رضي الله عنه'
      },
      {
        bookId: 'ibn-majah',
        bookTitle: 'سنن ابن ماجه',
        kitabAndBab: 'كتاب الطهارة — باب ما جاء في التسمية عند الوضوء',
        hadithNumber: '397',
        volumeAndPage: 'ج 1، ص 140',
        companionName: 'سعيد بن زيد وأبو هريرة رضي الله عنهما'
      }
    ],
    chains: [],
    mutabaatAndShawahid: [
      {
        id: 'sh-la-wudu-said',
        kind: 'shahid',
        companionName: 'سعيد بن زيد رضي الله عنه',
        meetingPointLabel: 'شاهد من حديث سعيد بن زيد',
        source: 'سنن الترمذي (25) وسنن ابن ماجه (397)',
        hadithNumber: '25',
        summary: 'قال الإمام البخاري: حديث سعيد بن زيد أحسن شيء في هذا الباب.'
      },
      {
        id: 'sh-la-wudu-abu-said',
        kind: 'shahid',
        companionName: 'أبو سعيد الخدري رضي الله عنه',
        meetingPointLabel: 'شاهد من حديث أبي سعيد الخدري',
        source: 'سنن ابن ماجه (397) ومسند أحمد',
        hadithNumber: '397',
        summary: 'شاهد يقوّي أصل الباب عند جمع من الحفاظ والمحققين.'
      }
    ],
    wordingDifferences: [],
    ilalNotes: [
      {
        critic: 'الإمام البخاري',
        issue: 'قال عن طريق أبي هريرة: «لا يُعرف ليعقوب بن سلمة سماع من أبيه، ولا لأبيه سماع من أبي هريرة» (علة الانقطاع في السند).',
        source: 'سنن الترمذي (25) وتهذيب الكمال'
      },
      {
        critic: 'الإمام الدارقطني',
        issue: 'جمع طرقه وبيّن أن لكل طريق منفرد مقالاً، مع وجود الشواهد المتعددة في الباب.',
        source: 'العلل الواردة في الأحاديث النبوية'
      }
    ],
    isnadConvergenceNote:
      'يُبرز هذا الحديث نموذجاً دقيقاً للخلاف العلمي المعتبر بين الحفاظ؛ حيث يُعرض قول المضعّفين والمعلّين جنباً إلى جنب مع قول المحسّنين بمجموع الطرق دون بتر أو تعصب.',
    gharibWords: [
      {
        word: 'لَا وُضُوءَ',
        meaning: 'اختلف الفقهاء هل النفي للكمال (استحباب التسمية عند الجمهور) أم للصحة (وجوبها مع الذكر عند الحنابلة).',
        source: 'شرح سنن أبي داود، المغني لابن قدامة'
      }
    ],
    explanation:
      'التسمية في أول الوضوء مشروعة مأمور بها، واختلف العلماء في درجة الحديث بين من ضعّف مفرداته ومن حسّنه بمجموع طرقه، وانبنى على ذلك الخلاف الفقهي بين استحباب التسمية ووجوبها مع الذكر.',
    benefits: [
      'معرفة منهج المحدثين في التفريق بين ضعف الطريق المفرد وتقوية الحديث بمجموع الشواهد.',
      'احترام الخلاف العلمي المعتبر المبني على أصول الحديث والفقه.'
    ],
    status: 'published'
  },

  // 16. نموذج موثّق للحديث «المعلول» عند الحفاظ (🔴 أحمر)
  {
    id: 'hadith-arbaeen-malul',
    title: 'حديث حفظ أربعين حديثاً — نموذج الحديث المعلول من جميع طرقه',
    matn: 'مَنْ حَفِظَ عَلَى أُمَّتِي أَرْبَعِينَ حَدِيثاً مِنْ أَمْرِ دِينِهَا بَعَثَهُ اللَّهُ يَوْمَ الْقِيَامَةِ فِي زُمْرَةِ الْفُقَهَاءِ وَالْعُلَمَاءِ.',
    companionId: 'ibn-abbas',
    topicId: 'ilm-riwayah',
    primaryBookId: 'bayhaqi',
    primaryKitabAndBab: 'شعب الإيمان — باب في نشر العلم وحفظ الحديث (مع بيان تضعيفه وإعلاله)',
    primaryHadithNumber: '1726',
    primaryVolumeAndPage: 'ج 3، ص 239 (طبعة الرشد)',
    grade: 'daif',
    gradeLabel: 'معلول وضعيف من جميع طرقه باتفاق الحفاظ',
    gradeSubLabel: 'معلول (ضعيف من جميع طرقه)',
    gradeColorKey: 'malul',
    takhrijRank: 'sunan-other',
    gradeSummary:
      'نقل الإمام النووي في مقدمة «الأربعين النووية» اتفاق الحفاظ على ضعفه وإن كثرت طرقه؛ لأن جميع أسانيده معلولة بعلل قادحة كالانقطاع والرواية عن متروكين أو ضعفاء جداً أو مجهولين.',
    weaknessOrIlalReason:
      'جميع طرقه عن علي وابن مسعود ومعاذ وأبي الدرداء وابن عمر وابن عباس وأنس وأبي هريرة معلولة: فبعضها فيه متروكون أو كذابون، وبعضها فيه انقطاع ظاهر، فلا يصح منها طريق ولا ينجبر مجموعها كما قرر البيهقي وابن الجوزي والنووي وابن حجر.',
    attributionBadge: 'معلول وضعيف (اتفق الحفاظ على ضعفه)',
    scholarlyRulings: [
      {
        scholar: 'الإمام النووي',
        scope: 'hadith',
        ruling: 'اتفق الحفاظ على أنه حديث ضعيف وإن كثرت طرقه.',
        source: 'مقدمة الأربعين النووية'
      },
      {
        scholar: 'الإمام البيهقي',
        scope: 'isnad',
        ruling: 'هذا متن مشهور فيما بين الناس وليس له إسناد صحيح.',
        source: 'شعب الإيمان (3/240)'
      },
      {
        scholar: 'الإمام ابن الجوزي',
        scope: 'hadith',
        ruling: 'أورده في العلل المتناهية وبيّن علل طرقه جميعاً وعدم ثبوت شيء منها.',
        source: 'العلل المتناهية في الأحاديث الواهية (1/122)'
      }
    ],
    takhrij: [
      {
        bookId: 'bayhaqi',
        bookTitle: 'شعب الإيمان للبيهقي',
        kitabAndBab: 'باب في طلب العلم ونشره',
        hadithNumber: '1726',
        volumeAndPage: 'ج 3، ص 239',
        companionName: 'رُوي من طرق معلولة عن عدة صحابة (منهم ابن عباس وأبو الدرداء)'
      }
    ],
    chains: [],
    mutabaatAndShawahid: [],
    wordingDifferences: [],
    ilalNotes: [
      {
        critic: 'الإمام النووي والإمام البيهقي',
        issue: 'أبلغ مثال علمي على أن مجرد «كثرة الطرق» لا تكفي لتصحيح الحديث إذا كانت كل طريق معلولة بعلة قادحة أو براوٍ شديد الضعف أو متروك.',
        source: 'مقدمة الأربعين النووية، شعب الإيمان'
      }
    ],
    isnadConvergenceNote:
      'مثال علمي مهم في علم العلل: لا تُجبر الطرق شديدة الضعف أو المعلولة بمتروكين بعضها بعضاً، ويُغني عنه في فضل حفظ الحديث وتبليغه الحديث الصحيح: «نضّر الله امرأً سمع مقالتي فوعاها فأدّاها كما سمعها».',
    gharibWords: [
      {
        word: 'زُمْرَةِ الْفُقَهَاءِ',
        meaning: 'جماعتهم وصنفهم يوم القيامة.',
        source: 'لسان العرب'
      }
    ],
    explanation:
      'رغم اشتهار هذا اللفظ، فقد نصّ أئمة الحديث (كالبيهقي والنووي وابن الجوزي) على ضعفه وإعلال جميع طرقه؛ وأما فضل حفظ السنة وتبليغها فثابت بأحاديث صحيحة مغنية مثل حديث «نضّر الله امرأً سمع منا حديثاً فبلغه كما سمعه».',
    benefits: [
      'القاعدة الذهبية في علم العلل: ليست كل كثرة في الطرق توجب التحسين إذا اشتد ضعفها.',
      'الاكتفاء بالأحاديث الصحيحة الثابتة في فضائل العلم وحفظ السنة عن الأحاديث المعلولة والضعيفة.'
    ],
    status: 'published'
  },
  ...FEMALE_NARRATED_CURATED_HADITHS
];

const HADITH_SCHOLARLY_ENRICHMENTS: Record<
  string,
  Pick<
    HadithRecord,
    'gradeSubLabel' | 'gradeColorKey' | 'takhrijRank' | 'weaknessOrIlalReason' | 'gharibWords'
  >
> = {
  'hadith-man-kadhaba': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه · متواتر)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'فَلْيَلِجِ النَّارَ', meaning: 'فليدخل النار؛ والولوج: الدخول.', source: 'النهاية في غريب الحديث لابن الأثير' },
      { word: 'فَلْيَتَبَوَّأْ مَقْعَدَهُ', meaning: 'فليتخذ لنفسه منزلاً ومكاناً مستقراً فيها.', source: 'فتح الباري لابن حجر (1/201)' }
    ]
  },
  'hadith-innama-alaamal': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'بِالنِّيَّاتِ', meaning: 'جمع نية، وهي القصد وعزم القلب على فعل الشيء تقرباً إلى الله.', source: 'فتح الباري (1/13)' },
      { word: 'يُصِيبُهَا', meaning: 'يدركها وينالها ويظفر بها.', source: 'شرح صحيح مسلم للنووي' }
    ]
  },
  'hadith-haya-iman': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'بِضْعٌ', meaning: 'العدد من الثلاث إلى التسع، وقيل إلى العشر.', source: 'النهاية لابن الأثير' },
      { word: 'شُعْبَةٌ', meaning: 'قطعة وخصلة وطائفة من الشيء.', source: 'شرح النووي على مسلم (2/5)' }
    ]
  },
  'hadith-kun-fi-aldunya': {
    gradeSubLabel: 'صحيح لذاته (انفرد به البخاري)',
    gradeColorKey: 'sahih',
    takhrijRank: 'bukhari-only',
    gharibWords: [
      { word: 'عَابِرُ سَبِيلٍ', meaning: 'مارّ طريقٍ مسافرٌ لا يقيم في غير وطنه.', source: 'فتح الباري (11/233)' }
    ]
  },
  'hadith-tuhur-shatr': {
    gradeSubLabel: 'صحيح لذاته (انفرد به مسلم)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muslim-only',
    gharibWords: [
      { word: 'الطُّهُورُ', meaning: 'التطهر بالماء (الوضوء والغسل) وتنزيه الباطن عن الأدناس.', source: 'شرح النووي على مسلم (3/100)' },
      { word: 'شَطْرُ الْإِيمَانِ', meaning: 'نصفه؛ لأن الإيمان يجمع التخلية والتحلية أو الصلاة والطهارة.', source: 'جامع العلوم والحكم لابن رجب' },
      { word: 'بُرْهَانٌ', meaning: 'دليل قاطع وحجة واضحة على صدق إيمان صاحبها.', source: 'النهاية لابن الأثير' }
    ]
  },
  'hadith-buniya-alislam': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ', meaning: 'أُسِّس وأُقيم على خمس دعائم وأركان عظام.', source: 'فتح الباري (1/49)' }
    ]
  },
  'hadith-yuhibbu-liakhihi': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'لَا يُؤْمِنُ أَحَدُكُمْ', meaning: 'أي لا يكمل إيمانه الكمال الواجب حتى يحب لأخيه الخير كمحبته لنفسه.', source: 'فتح الباري (1/57)' }
    ]
  },
  'hadith-ahabba-ilayhi': {
    gradeSubLabel: 'صحيح لذاته (متفق عليه)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muttafaq',
    gharibWords: [
      { word: 'أَجْمَعِينَ', meaning: 'توكيد يفيد شمول كل البشر دون استثناء.', source: 'فتح الباري (1/59)' }
    ]
  },
  'hadith-aldin-alnasihah': {
    gradeSubLabel: 'صحيح لذاته (انفرد به مسلم)',
    gradeColorKey: 'sahih',
    takhrijRank: 'muslim-only',
    gharibWords: [
      { word: 'النَّصِيحَةُ', meaning: 'إرادة الخير للمنصوح له وإخلاص العمل من الغش.', source: 'النهاية لابن الأثير، شرح النووي (2/37)' },
      { word: 'أَئِمَّةِ الْمُسْلِمِينَ', meaning: 'ولاة أمورهم وعلماؤهم.', source: 'جامع العلوم والحكم' }
    ]
  },
  'hadith-husn-islam': {
    gradeSubLabel: 'حسن لذاته (أخرجه الترمذي ومالك)',
    gradeColorKey: 'hasan',
    takhrijRank: 'sunan-other',
    gharibWords: [
      { word: 'مَا لَا يَعْنِيهِ', meaning: 'ما لا تتعلق به حاجته الدينية أو الدنيوية المعتبرة ولا يعنيه شأنه.', source: 'جامع العلوم والحكم لابن رجب' }
    ]
  },
  'hadith-la-darar': {
    gradeSubLabel: 'حسن لغيره (بمجموع طرقه وشواهده)',
    gradeColorKey: 'hasan',
    takhrijRank: 'sunan-other',
    gharibWords: [
      { word: 'ضَرَرَ وَلَا ضِرَارَ', meaning: 'الضرر: إلحاق الأذى ابتداءً، والضرار: مقابلة الضرر بالضرر أو التضييق المتعمد.', source: 'جامع العلوم والحكم، النهاية لابن الأثير' }
    ]
  },
  'hadith-utlubu-alilm': {
    gradeSubLabel: 'ضعيف جداً (بل حكم بعض الحفاظ ببطلانه)',
    gradeColorKey: 'daif',
    takhrijRank: 'sunan-other',
    weaknessOrIlalReason:
      'تفرد به أبو عاتكة طريف بن سليمان عن أنس، وهو ضعيف جداً منكر الحديث كما نصّ البخاري وأبو حاتم والعقيلي وابن حبان.',
    gharibWords: [
      { word: 'فَرِيضَةٌ', meaning: 'المقصود بطلب العلم المفروض في الحديث الصحيح: تعلم ما لا يقوم الدين إلا به من التوحيد والعبادات.', source: 'جامع بيان العلم وفضله لابن عبد البر' }
    ]
  },
  'hadith-hubb-alwatan-mawdu': {
    gradeSubLabel: 'موضوع (مكذوب لا أصل له)',
    gradeColorKey: 'mawdu',
    takhrijRank: 'sunan-other',
    weaknessOrIlalReason:
      'لا يُعرف له إسناد في شيء من دواوين السنة المعتمدة، ونصّ الصغاني والسخاوي والألباني على أنه موضوع لا يصح نسبته للنبي ﷺ.',
    gharibWords: []
  },
  'hadith-ikhtilaf-ummati-mawdu': {
    gradeSubLabel: 'موضوع / لا أصل له مرفوعاً',
    gradeColorKey: 'mawdu',
    takhrijRank: 'sunan-other',
    weaknessOrIlalReason:
      'قال تاج الدين السبكي والحافظ العراقي: لم أقف له على إسناد صحيح ولا ضعيف ولا موضوع، وإنما هو مقولة متداولة لا تصح نسبتها للنبي ﷺ.',
    gharibWords: []
  }
};

function sanitizeHadithRecord(h: HadithRecord): HadithRecord {
  const enrich = HADITH_SCHOLARLY_ENRICHMENTS[h.id];
  return {
    ...h,
    gradeSubLabel: h.gradeSubLabel || enrich?.gradeSubLabel,
    gradeColorKey: h.gradeColorKey || enrich?.gradeColorKey,
    takhrijRank: h.takhrijRank || enrich?.takhrijRank,
    weaknessOrIlalReason: h.weaknessOrIlalReason || enrich?.weaknessOrIlalReason,
    gharibWords:
      h.gharibWords && h.gharibWords.length > 0 ? h.gharibWords : enrich?.gharibWords,
    title: sanitizeIslamicText(h.title),
    matn: sanitizeIslamicText(h.matn),
    primaryKitabAndBab: sanitizeIslamicText(h.primaryKitabAndBab),
    gradeLabel: sanitizeIslamicText(h.gradeLabel),
    gradeSummary: sanitizeIslamicText(h.gradeSummary),
    attributionBadge: sanitizeIslamicText(h.attributionBadge),
    isnadConvergenceNote: sanitizeIslamicText(h.isnadConvergenceNote),
    explanation: sanitizeIslamicText(h.explanation),
    benefits: h.benefits.map((b) => sanitizeIslamicText(b))
  };
}

export function getInitialHadithStore(): HadithEncyclopediaStore {
  return {
    narrators: applyNarratorScholarlyEnrichments({ ...INITIAL_NARRATORS }),
    books: { ...INITIAL_HADITH_BOOKS },
    hadiths: INITIAL_HADITHS.map(sanitizeHadithRecord)
  };
}

export function loadHadithEncyclopediaStore(): HadithEncyclopediaStore {
  const base = getInitialHadithStore();
  if (typeof window === 'undefined') return base;
  try {
    const raw = localStorage.getItem(HADITH_ENCYCLOPEDIA_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<HadithEncyclopediaStore>;
    const mergedNarrators: Record<string, NarratorRecord> = {
      ...base.narrators
    };
    if (parsed.narrators && typeof parsed.narrators === 'object') {
      for (const [nKey, savedN] of Object.entries(parsed.narrators)) {
        const canonical = base.narrators[nKey];
        mergedNarrators[nKey] = canonical
          ? {
              ...savedN,
              gender: savedN.gender || canonical.gender,
              isMotherOfBelievers:
                savedN.isMotherOfBelievers !== undefined
                  ? savedN.isMotherOfBelievers
                  : canonical.isMotherOfBelievers,
              aliases:
                savedN.aliases && savedN.aliases.length > 0 ? savedN.aliases : canonical.aliases,
              tadlisInfo: savedN.tadlisInfo || canonical.tadlisInfo,
              ikhtilatInfo: savedN.ikhtilatInfo || canonical.ikhtilatInfo,
              jarhWaTadil:
                savedN.jarhWaTadil && savedN.jarhWaTadil.length >= canonical.jarhWaTadil.length
                  ? savedN.jarhWaTadil
                  : canonical.jarhWaTadil,
              biographySources:
                savedN.biographySources &&
                savedN.biographySources.length >= canonical.biographySources.length
                  ? savedN.biographySources
                  : canonical.biographySources
            }
          : savedN;
      }
    }
    const mergedBooks: Record<string, HadithBookRecord> = {
      ...base.books
    };
    if (parsed.books && typeof parsed.books === 'object') {
      for (const [bKey, savedBook] of Object.entries(parsed.books)) {
        const canonical = base.books[bKey];
        mergedBooks[bKey] = canonical
          ? {
              ...savedBook,
              category: canonical.category,
              estimatedHadithCount: canonical.estimatedHadithCount,
              standardEdition: canonical.standardEdition,
              openApiSlug: canonical.openApiSlug,
              approxSizeMb: canonical.approxSizeMb,
              licenseInfo: canonical.licenseInfo,
              dataSourceName: canonical.dataSourceName,
              availability: canonical.availability
            }
          : savedBook;
      }
    }
    const baseById = new Map(base.hadiths.map((bh) => [bh.id, bh]));
    const parsedHadiths =
      Array.isArray(parsed.hadiths) && parsed.hadiths.length > 0
        ? parsed.hadiths.map((savedH) => {
            const canonical = baseById.get(savedH.id);
            const merged = canonical
              ? {
                  ...savedH,
                  gradeSubLabel: savedH.gradeSubLabel || canonical.gradeSubLabel,
                  gradeColorKey: savedH.gradeColorKey || canonical.gradeColorKey,
                  takhrijRank: savedH.takhrijRank || canonical.takhrijRank,
                  weaknessOrIlalReason:
                    savedH.weaknessOrIlalReason || canonical.weaknessOrIlalReason,
                  gharibWords:
                    savedH.gharibWords && savedH.gharibWords.length > 0
                      ? savedH.gharibWords
                      : canonical.gharibWords
                }
              : savedH;
            return sanitizeHadithRecord(merged);
          })
        : base.hadiths;

    // Preserve all user-added/modified hadiths while seamlessly appending any newly added canonical records
    const existingIds = new Set(parsedHadiths.map((h) => h.id));
    const missingCanonical = base.hadiths.filter((h) => !existingIds.has(h.id));
    const storedHadiths = [...parsedHadiths, ...missingCanonical];

    return {
      narrators: mergedNarrators,
      books: mergedBooks,
      hadiths: storedHadiths
    };
  } catch {
    return base;
  }
}

export function saveHadithEncyclopediaStore(store: HadithEncyclopediaStore): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HADITH_ENCYCLOPEDIA_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function resetHadithEncyclopediaStore(): HadithEncyclopediaStore {
  const base = getInitialHadithStore();
  saveHadithEncyclopediaStore(base);
  return base;
}

export function loadHadithFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HADITH_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveHadithFavorites(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HADITH_FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function getHadithsByNarrator(
  store: HadithEncyclopediaStore,
  narratorId: string
): HadithRecord[] {
  return store.hadiths.filter(
    (h) =>
      h.companionId === narratorId ||
      h.chains.some((c) => c.narratorIds.includes(narratorId))
  );
}

export function getHadithsByBook(
  store: HadithEncyclopediaStore,
  bookId: string
): HadithRecord[] {
  return store.hadiths.filter(
    (h) =>
      h.primaryBookId === bookId ||
      h.takhrij.some((t) => t.bookId === bookId) ||
      h.chains.some((c) => c.bookId === bookId)
  );
}

export interface BranchTreeLevel {
  depth: number;
  narratorIds: string[];
}

/**
 * Computes a clean deduplicated layer-by-layer Isnad convergence & branching view
 * (similar to the classical Tabarani branching diagram: Prophet ﷺ -> Companion -> branching Tabi'in -> ...).
 */
export function buildHadithBranchLayers(hadith: HadithRecord): BranchTreeLevel[] {
  const maxLen = Math.max(0, ...hadith.chains.map((c) => c.narratorIds.length));
  const layers: BranchTreeLevel[] = [];
  for (let depth = 0; depth < maxLen; depth++) {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const chain of hadith.chains) {
      const nid = chain.narratorIds[depth];
      if (nid && !seen.has(nid)) {
        seen.add(nid);
        ids.push(nid);
      }
    }
    if (ids.length > 0) {
      layers.push({ depth, narratorIds: ids });
    }
  }
  return layers;
}
