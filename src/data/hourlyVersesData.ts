import { sanitizeQuranText, sanitizeIslamicText } from '../utils/arabicTextSanitizer';

export interface HourlyVerseItem {
  id: string;
  surahNumber: number;
  surahName: string;
  surahNameKu: string;
  surahNameEn: string;
  surahNameTr: string;
  verseNumber: number;
  ayahText: string; // يبقى باللغة العربية بالرسم العثماني في جميع اللغات
  explanation: string; // تدبّر الآية (عربي)
  explanationKu: string; // تێڕامان لە ئایەتەکە (کوردی)
  explanationEn: string; // Reflection (English)
  explanationTr: string; // Ayet Tefekkürü (Türkçe)
  tafsirSource: string; // المصدر الموثوق (تفسير السعدي / تفسير ابن كثير)
  tafsirSourceKu: string;
  tafsirSourceEn: string;
  tafsirSourceTr: string;
  theme: string;
  themeKu: string;
  themeEn: string;
  themeTr: string;
}

/**
 * 24 آية قرآنية مختارة بعناية بنصها القرآني الكامل الصحيح دون نقص أو تغيير،
 * مع تدبّر مستند إلى تفسير السعدي وتفسير ابن كثير، تتجدد تلقائياً كل ساعة كاملة حسب الساعة الفعلية.
 */
export const HOURLY_VERSES_COLLECTION: HourlyVerseItem[] = [
  {
    id: 'v1',
    surahNumber: 2,
    surahName: 'البقرة',
    surahNameKu: 'بەقەرە',
    surahNameEn: 'Al-Baqarah',
    surahNameTr: 'Bakara',
    verseNumber: 255,
    ayahText:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    explanation:
      'آية الكرسي أعظم آية في كتاب الله تعالى؛ لاشتمالها على التوحيد الخالص وعظمة صفات الله العليا، فإنه سبحانه الحي كامل الحياة، القيوم الذي قام بنفسه وقام به كل موجود في السماوات والأرض حفظاً وتدبيراً.',
    explanationKu:
      'ئایەتی کورسی گەورەترین ئایەتە لە کتێبی خوای گەورەدا؛ چونکە یەکتاپەرستیی پەتی و گەورەیی سیفەتە بەرزەکانی خوای لەخۆگرتووە، زاتێکی زیندووی تەواوە و ڕاگری هەموو بوونەوەرە لە ئاسمانەکان و زەویدا بە پاراستن و کارگێڕی.',
    explanationEn:
      'Ayat al-Kursi is the greatest verse in the Book of Allah, encompassing pure monotheism and the supreme attributes of Allah—the Ever-Living, the Sustainer by Whom all creation in the heavens and earth subsists and is preserved.',
    explanationTr:
      'Âyetü’l-Kürsî, Allah’ın kitabındaki en yüce ayettir; hâlis tevhidi ve Allah’ın yüce sıfatlarını kapsar. O, kemal sıfatlarıyla diri olan Hayy ve göklerdeki ile yerdeki her şeyi koruyup yöneten Kayyûm’dur.',
    tafsirSource: 'مستفاد من تفسير السعدي وتفسير ابن كثير',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی و تەفسیری ئیبن کەسیر',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di & Tafsir Ibn Kathir',
    tafsirSourceTr: 'Sa‘dî ve İbn Kesîr tefsirlerinden derlenmiştir',
    theme: 'التوحيد وعظمة القيوم',
    themeKu: 'یەکتاپەرستی و گەورەیی قەییووم',
    themeEn: 'Monotheism & Majesty of the Sustainer',
    themeTr: 'Tevhid ve Kayyûm’un Azametli Yüceliği'
  },
  {
    id: 'v2',
    surahNumber: 2,
    surahName: 'البقرة',
    surahNameKu: 'بەقەرە',
    surahNameEn: 'Al-Baqarah',
    surahNameTr: 'Bakara',
    verseNumber: 152,
    ayahText: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    explanation:
      'أمر الله عباده بذكره بالقلب واللسان والجوارح، ووعدهم على ذلك بأعظم جزاء وهو أن يذكرهم سبحانه في الملأ الأعلى، وقرن الذكر بالشكر لأن بالشكر تدوم النعم وتزداد.',
    explanationKu:
      'خوای گەورە فەرمانی بە بەندەکانی کردووە بە یادکردنی بە دڵ و زمان و کردەوە، و بەڵێنی گەورەترین پاداشتی پێداون کە ئەویش یادکردنیانە لەلای خۆی، و زیکریشی بەستووەتەوە بە شوکرانەبژێرییەوە چونکە بە شوکر نیعمەتەکان دەمێننەوە و زیاد دەکەن.',
    explanationEn:
      'Allah commands His servants to remember Him with heart, tongue, and deeds, promising the greatest reward: that He remembers them in the Highest Assembly, pairing remembrance with gratitude by which blessings endure and increase.',
    explanationTr:
      'Allah kullarına kalp, dil ve azalarla kendisini zikretmelerini emretmiş; karşılığında en büyük mükâfat olan yüce katında onları anmayı vaat etmiş, nimetlerin devamı ve artışı için zikri şükürle birleştirmiştir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'فضل الذكر والشكر',
    themeKu: 'فەزڵی زیکر و شوکرانەبژێری',
    themeEn: 'Virtue of Remembrance & Gratitude',
    themeTr: 'Zikir ve Şükrün Fazileti'
  },
  {
    id: 'v3',
    surahNumber: 2,
    surahName: 'البقرة',
    surahNameKu: 'بەقەرە',
    surahNameEn: 'Al-Baqarah',
    surahNameTr: 'Bakara',
    verseNumber: 186,
    ayahText:
      'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا لِي وَلْيُؤْمِنُوا بِي لَعَلَّهُمْ يَرْشُدُونَ',
    explanation:
      'بيان لقرب الله سبحانه من عباده بعلمه وسمعه وإجابته؛ فلم يقل «فقل إني قريب» بل قال «فإني قريب» إشعاراً بكمال قربه من الداعي بلا واسطة، ووعداً صادقاً بإجابة من دعاه بإخلاص واستجاب لأمره.',
    explanationKu:
      'ڕوونکردنەوەی نزیکیی خوای گەورەیە لە بەندەکانی بە زانست و بیستن و وەڵامدانەوەی؛ بێ هیچ نێوەندێک لە نێوان بەندە و پەروەردگاردا، و بەڵێنێکی ڕاستە بۆ وەڵامدانەوەی ئەو کەسەی بە دڵسۆزی لێی دەپاڕێتەوە و گوێڕایەڵی فەرمانەکانی دەبێت.',
    explanationEn:
      'An affirmation of Allah’s nearness to His servants in His knowledge, hearing, and response without any intermediary, promising to answer those who call upon Him sincerely and respond to His commands in faith.',
    explanationTr:
      'Allah’ın ilmi, işitmesi ve icabetiyle kullarına hiçbir aracı olmaksızın ne kadar yakın olduğunu bildirir; kendisine ihlasla dua edip emirlerine uyanların duasını kabul edeceğine dair kesin vaadidir.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'قرب الله وإجابة الدعاء',
    themeKu: 'نزیکیی خوا و گیرابوونی نزا',
    themeEn: 'Nearness of Allah & Answered Prayer',
    themeTr: 'Allah’ın Yakınlığı ve Duanın Kabulü'
  },
  {
    id: 'v4',
    surahNumber: 3,
    surahName: 'آل عمران',
    surahNameKu: 'ئالی عیمران',
    surahNameEn: 'Aal-e-Imran',
    surahNameTr: 'Âl-i İmrân',
    verseNumber: 8,
    ayahText:
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    explanation:
      'دعاء الراسخين في العلم الذين عرفوا افتقارهم الدائم إلى تثبيت الله؛ يسألون ربهم ألا يميل قلوبهم عن الحق بعد إذ هداهم إليه، وأن يفيض عليهم من رحمته الواسعة التي يثبتون بها على الإيمان.',
    explanationKu:
      'نزای زانا جێگیرەکانە کە هەمیشە هەست بە پێویستیی خۆیان بۆ جێگیرکردنی خوا دەکەن؛ داوا لە پەروەردگاریان دەکەن دڵیان لەسەر هەق لانەدات دوای ئەوەی ڕێنمایی کردوون، و ڕەحمەتی فراوانی خۆی بەسەریاندا بڕژێنێت.',
    explanationEn:
      'The supplication of those firmly rooted in knowledge who recognize their constant need for Allah’s steadfastness, asking Him not to let their hearts deviate after guidance and to bestow mercy from Himself.',
    explanationTr:
      'Allah’ın sebat vermesine daima muhtaç olduklarını bilen ilimde derinleşmiş müminlerin duasıdır; hidayetten sonra kalplerinin haktan sapmamasını ve katından geniş rahmet bahşetmesini dilerler.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'الثبات على الهداية',
    themeKu: 'جێگیربوون لەسەر هیدایەت',
    themeEn: 'Steadfastness upon Guidance',
    themeTr: 'Hidayet Üzere Sebat'
  },
  {
    id: 'v5',
    surahNumber: 3,
    surahName: 'آل عمران',
    surahNameKu: 'ئالی عیمران',
    surahNameEn: 'Aal-e-Imran',
    surahNameTr: 'Âl-i İmrân',
    verseNumber: 139,
    ayahText: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    explanation:
      'تسلية وتثبيت للمؤمنين؛ فنهاهم الله عن الوهن في الأبدان والعزائم وعن الحزن في القلوب على ما مضى، وبشّرهم بأن لهم العلوّ الحقيقي بالحجة والنصر والعاقبة الحميدة ما داموا متمسكين بالإيمان.',
    explanationKu:
      'دڵنەوایی و جێگیرکردنە بۆ ئیمانداران؛ خوا ڕێگری لێ کردوون لە لاوازبوونی ورە و خەمخواردن لەسەر ڕابردوو، و مژدەی پێداون کە سەربەرزی و سەرکەوتنی کۆتایی بۆ ئەوانە مادام دەستیان بە ئیمانەوە گرتبێت.',
    explanationEn:
      'Consolation and strengthening for the believers: Allah forbids them from weakening in resolve or grieving over the past, assuring them of ultimate elevation and good outcome so long as they hold fast to faith.',
    explanationTr:
      'Müminlere teselli ve sebat çağrısıdır: Allah onları azimlerinde gevşemekten ve geçmişe üzülmekten sakındırmış; imana sımsıkı sarıldıkları sürece gerçek üstünlük ve güzel akıbetin kendilerinin olacağını müjdelemiştir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'اليقين وعزة الإيمان',
    themeKu: 'دڵنیایی و سەربەرزیی ئیمان',
    themeEn: 'Certainty & Honor of Faith',
    themeTr: 'Yakîn ve İmanın İzzeti'
  },
  {
    id: 'v6',
    surahNumber: 9,
    surahName: 'التوبة',
    surahNameKu: 'تەوبە',
    surahNameEn: 'At-Tawbah',
    surahNameTr: 'Tevbe',
    verseNumber: 129,
    ayahText:
      'فَإِن تَوَلَّوْا فَقُلْ حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    explanation:
      'بيان أن من اعتمد على الله وحده وفوّض أمره إليه كفاه الله كل ما أهمّه من أمر دينه ودنياه، فلا يضره إعراض المعرضين؛ لأن توكله على رب العرش العظيم الذي خضع لعظمته كل شيء.',
    explanationKu:
      'ڕوونکردنەوەی ئەوەیە هەر کەسێک پشت بە خوای تاک و تەنها ببەستێت و کاروباری خۆی پێ بسپێرێت، خوا بەسیەتی بۆ هەموو گرنگییەکانی دین و دونیای، چونکە پشتی بە پەروەردگاری عەرشی مەزن بەستووە.',
    explanationEn:
      'Whoever relies solely upon Allah and entrusts all affairs to Him, Allah suffices them in every worldly and spiritual concern, for their trust is in the Lord of the Mighty Throne.',
    explanationTr:
      'Yalnızca Allah’a güvenip işini O’na havale eden kimseye Allah’ın din ve dünya işlerinin tamamında kâfi geleceğini bildirir; çünkü onun tevekkülü yüce Arş’ın Rabbinedir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'التوكل والكفاية',
    themeKu: 'پشتبەستن بە خوا و بەسەندەیی',
    themeEn: 'Reliance & Divine Sufficiency',
    themeTr: 'Tevekkül ve Allah’ın Yetmesi'
  },
  {
    id: 'v7',
    surahNumber: 12,
    surahName: 'يوسف',
    surahNameKu: 'یووسف',
    surahNameEn: 'Yusuf',
    surahNameTr: 'Yûsuf',
    verseNumber: 86,
    ayahText:
      'قَالَ إِنَّمَا أَشْكُو بَثِّي وَحُزْنِي إِلَى اللَّهِ وَأَعْلَمُ مِنَ اللَّهِ مَا لَا تَعْلَمُونَ',
    explanation:
      'الشكوى إلى الله عز وجل لا تنافي الصبر الجميل، بل هي عين العبودية والتضرع؛ فالمؤمن يرفع همّه الكامل وحزنه إلى ربه وحده مع حسن ظنه بالله ويقينه بلطفه وفرجه القريب.',
    explanationKu:
      'سکاڵاکردن بۆ لای خوای گەورە دژی ئارامگرتنی جوان نییە، بەڵکو جەوهەری بەندایەتی و پاڕانەوەیە؛ ئیماندار خەم و پەژارەی تەنها بۆ لای پەروەردگاری بەرز دەکاتەوە لەگەڵ گومانی باش بە میهرەبانی و دەرووی نزیکی خوا.',
    explanationEn:
      'Complaining of one’s grief to Allah alone does not contradict beautiful patience; rather, it is the essence of servitude and trust in Allah’s mercy and near relief.',
    explanationTr:
      'Kederi yalnızca Allah’a arz etmek güzel sabra aykırı değildir; bilakis kulluğun ve tazarruun özüdür. Mümin, hüsn-i zan ve yakın ferahlık yakîniyle hüznünü sadece Rabbine açar.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'الصبر الجميل وحسن الظن بالله',
    themeKu: 'ئارامگرتنی جوان و گومانی باش بە خوا',
    themeEn: 'Beautiful Patience & Good Expectation of Allah',
    themeTr: 'Güzel Sabır ve Allah’a Hüsn-i Zan'
  },
  {
    id: 'v8',
    surahNumber: 18,
    surahName: 'الكهف',
    surahNameKu: 'کەهف',
    surahNameEn: 'Al-Kahf',
    surahNameTr: 'Kehf',
    verseNumber: 10,
    ayahText:
      'إِذْ أَوَى الْفِتْيَةُ إِلَى الْكَهْفِ فَقَالُوا رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    explanation:
      'جمع فتية الكهف بين الأخذ بالأسباب المشروعة والتضرع إلى الله بطلب الرحمة والتوفيق والرشاد؛ فمن سأل الله الرشد في أمره يسّر الله له أسباب الخير وهداه لأصوب الطرق.',
    explanationKu:
      'گەنجانی ئەشکەوتەکە هەوڵدان و پەنابردنە بەر خوایان کۆکردەوە بە داواکردنی ڕەحمەت و سەرکەوتن و ڕێنمایی؛ هەر کەسێک داوای ڕێگەی ڕاست لە خوا بکات، خوا هۆکارەکانی چاکەی بۆ ئاسان دەکات.',
    explanationEn:
      'The youths of the Cave combined taking lawful means with humble supplication to Allah for mercy and right guidance; whoever asks Allah for rectitude in their affairs, Allah facilitates the paths of goodness for them.',
    explanationTr:
      'Ashâb-ı Kehf gençleri, meşru sebeplere sarılmakla rahmet ve doğruluk (rüşd) için Allah’a yalvarmayı birleştirdiler; Allah’tan işinde doğruluk dileyene Allah hayır yollarını kolaylaştırır.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'طلب الرحمة والرشاد',
    themeKu: 'داواکردنی ڕەحمەت و سەرفرازی',
    themeEn: 'Seeking Mercy & Right Guidance',
    themeTr: 'Rahmet ve Rüşd Talebi'
  },
  {
    id: 'v9',
    surahNumber: 14,
    surahName: 'إبراهيم',
    surahNameKu: 'ئیبراهیم',
    surahNameEn: 'Ibrahim',
    surahNameTr: 'İbrâhîm',
    verseNumber: 7,
    ayahText:
      'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
    explanation:
      'وعد إلهي مؤكد بأن من شكر نعم الله بقلبه اعترافاً، وبلسانه ثناءً، وبجوارحه طاعةً، حفظ الله عليه نعمته وزاده من فضله في الدنيا والآخرة.',
    explanationKu:
      'بەڵێنێکی خوایی جەختلێکراوەیە کە هەر کەسێک شوکری نیعمەتەکانی خوا بکات بە دڵ و زمان و کردەوە، خوا نیعمەتەکانی بۆ دەپارێزێت و لە فەزڵی خۆی بۆی زیاد دەکات لە دونیا و دواڕۆژدا.',
    explanationEn:
      'A solemn divine promise that whoever gives thanks for Allah’s blessings with heart, tongue, and obedient deeds, Allah preserves those blessings and increases them from His bounty.',
    explanationTr:
      'Kalbiyle itiraf, diliyle hamd ve azalarıyla itaat ederek Allah’ın nimetlerine şükreden kimsenin nimetini koruyup dünya ve ahirette artıracağına dair kesin ilahi vaattir.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'الشكر سبب الزيادة والبركة',
    themeKu: 'شوکر هۆکاری زیادبوون و بەرەکەتە',
    themeEn: 'Gratitude Brings Increase & Blessing',
    themeTr: 'Şükür Bereket ve Artış Sebebidir'
  },
  {
    id: 'v10',
    surahNumber: 20,
    surahName: 'طه',
    surahNameKu: 'تاها',
    surahNameEn: 'Ta-Ha',
    surahNameTr: 'Tâhâ',
    verseNumber: 46,
    ayahText: 'قَالَ لَا تَخَافَا ۖ إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَىٰ',
    explanation:
      'معية الله الخاصة لأوليائه تشتمل على الحفظ والنصر والتأييد؛ فإذا علم العبد أن ربه يسمع كلامه ويرى مكانه وحاله، زال عن قلبه كل خوف وحلت محله السكينة.',
    explanationKu:
      'هاوەڵێتیی تایبەتی خوا بۆ دۆستانی، پاراستن و سەرخستن و پشتگیری دەگرێتەوە؛ کاتێک بەندە دەزانێت پەروەردگاری گوێی لە قسەیەتی و حاڵی دەبینێت، هەموو ترسێک لە دڵیدا نامێنێت و ئارامی جێگەی دەگرێتەوە.',
    explanationEn:
      'Allah’s special companionship for His devoted servants encompasses protection, victory, and support; knowing that one’s Lord hears and sees every state removes fear and fills the heart with tranquility.',
    explanationTr:
      'Allah’ın salih kullarına olan hususi beraberliği koruma, yardım ve desteği kapsar; kul, Rabbinin sözünü işittiğini ve hâlini gördüğünü bildiğinde kalbindeki korku gider, yerini sekinet alır.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'معية الله وحفظه',
    themeKu: 'هاوەڵێتی و پاراستنی خوا',
    themeEn: 'Allah’s Companionship & Protection',
    themeTr: 'Allah’ın Beraberliği ve Koruması'
  },
  {
    id: 'v11',
    surahNumber: 21,
    surahName: 'الأنبياء',
    surahNameKu: 'ئەنبیا',
    surahNameEn: 'Al-Anbiya',
    surahNameTr: 'Enbiyâ',
    verseNumber: 87,
    ayahText:
      'وَذَا النُّونِ إِذ ذَّهَبَ مُغَاضِبًا فَظَنَّ أَن لَّن نَّقْدِرَ عَلَيْهِ فَنَادَىٰ فِي الظُّلُمَاتِ أَن لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    explanation:
      'تضمنت هذه الدعوة المباركة كمال التوحيد، وتنزيه الله عن كل نقص، والاعتراف بالذنب والتقصير؛ ولذلك كانت سبباً لرفع الكرب ونجاة المؤمنين في كل زمان كما قال تعالى بعدها: ﴿وَكَذَٰلِكَ نُنجِي الْمُؤْمِنِينَ﴾.',
    explanationKu:
      'ئەم نزا پیرۆزە تەواوی یەکتاپەرستی و بەپاکڕاگرتنی خوا و داننان بە هەڵە و کەمتەرخەمی لەخۆگرتووە؛ بۆیە بووە هۆکاری لادانی تەنگانە و ڕزگاربوونی ئیمانداران لە هەموو سەردەمێکدا.',
    explanationEn:
      'This blessed supplication combines pure monotheism, glorifying Allah above all imperfection, and humble admission of shortcoming—making it a timeless means of relief and deliverance for believers.',
    explanationTr:
      'Bu mübarek dua; kâmil tevhidi, Allah’ı her türlü noksandan tenzihi ve kusuru itirafı bir araya getirir. Bu yüzden her devirde müminlerin sıkıntıdan kurtuluş vesilesi olmuştur.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'تفريج الكروب بالتوحيد والاستغفار',
    themeKu: 'لادانی خەم و تەنگانە بە یەکتاپەرستی',
    themeEn: 'Relief of Distress Through Monotheism',
    themeTr: 'Tevhid ve İstiğfarla Sıkıntıdan Kurtuluş'
  },
  {
    id: 'v12',
    surahNumber: 16,
    surahName: 'النحل',
    surahNameKu: 'نەحل',
    surahNameEn: 'An-Nahl',
    surahNameTr: 'Nahl',
    verseNumber: 97,
    ayahText:
      'مَنْ عَمِلَ صَالِحًا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً ۖ وَلَنَجْزِيَنَّهُمْ أَجْرَهُم بِأَحْسَنِ مَا كَانُوا يَعْمَلُونَ',
    explanation:
      'الجمع بين الإيمان الصحيح والعمل الصالح يثمر الحياة الطيبة في الدنيا بطمأنينة القلب والرضا بقضاء الله والقناعة بالرزق الحلال، ثم الجزاء الأوفى في الآخرة بأحسن الأعمال.',
    explanationKu:
      'کۆکردنەوەی ئیمانی ڕاست و کردەوەی چاکە دەبێتە مایەی ژیانی خۆش لە دونیادا بە ئارامیی دڵ و ڕازیبوون بە قەدەری خوا و ڕۆزیی حەڵاڵ، پاشان پاداشتی تەواو لە دواڕۆژدا.',
    explanationEn:
      'Combining sincere faith with righteous deeds yields a good life in this world—through serenity of heart, contentment with Allah’s decree, and lawful provision—followed by the noblest reward in the Hereafter.',
    explanationTr:
      'Sahih iman ile salih ameli birleştirmek; dünyada kalp huzuru, kadere rıza ve helal rızıkla kanaat içinde güzel bir hayat, ahirette ise yaptıklarının en güzeliyle eksiksiz mükâfat kazandırır.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'الحياة الطيبة بالإيمان والعمل الصالح',
    themeKu: 'ژیانی خۆش بە ئیمان و کردەوەی چاکە',
    themeEn: 'The Good Life Through Faith & Righteous Deeds',
    themeTr: 'İman ve Salih Amelle Güzel Hayat'
  },
  {
    id: 'v13',
    surahNumber: 25,
    surahName: 'الفرقان',
    surahNameKu: 'فورقان',
    surahNameEn: 'Al-Furqan',
    surahNameTr: 'Furkân',
    verseNumber: 74,
    ayahText:
      'وَالَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    explanation:
      'من صفات عباد الرحمن علوّ همتهم في الدعاء؛ يسألون الله صلاح أزواجهم وذرياتهم بطاعة الله حتى تقرّ بهم أعينهم في الدنيا والآخرة، ويسألونه أن يجعلهم قدوةً صالحةً يُقتدى بهم في الخير.',
    explanationKu:
      'لە سیفەتەکانی بەندەکانی ڕەحمان بەرزیی هیوایانە لە نزادا؛ داوای چاکبوونی هاوسەر و نەوەکانیان دەکەن لەسەر گوێڕایەڵیی خوا تا چاویان پێیان ڕوون بێتەوە، و داوا دەکەن ببنە پێشەنگی چاکە.',
    explanationEn:
      'Among the qualities of the servants of the Most Merciful is their lofty aspiration in supplication: asking Allah to bless their spouses and offspring with righteousness that brings coolness to their eyes, and to make them role models for the pious.',
    explanationTr:
      'Rahmân’ın kullarının özelliklerinden biri dualarındaki yüksek himmettir: eşlerinin ve nesillerinin itaatle salih olmasını ve kendilerini hayırda takva sahiplerine önder kılmasını niyaz ederler.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'صلاح الأهل والذرية',
    themeKu: 'چاکبوونی خێزان و نەوەکان',
    themeEn: 'Righteousness of Family & Offspring',
    themeTr: 'Aile ve Neslin Salâhı'
  },
  {
    id: 'v14',
    surahNumber: 39,
    surahName: 'الزمر',
    surahNameKu: 'زومەر',
    surahNameEn: 'Az-Zumar',
    surahNameTr: 'Zümer',
    verseNumber: 53,
    ayahText:
      'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
    explanation:
      'نداء رحيم من الله لعباده المذنبين ينهاهم فيه عن اليأس والقنوط من رحمته، ويبشرهم بأن باب التوبة مفتوح وأن الله يغفر الذنوب جميعاً لمن تاب إليه وأناب مهما عظمت ذنوبه.',
    explanationKu:
      'بانگەوازێکی میهرەبانانەیە لەلایەن خوای گەورەوە بۆ بەندە تاوانبارەکانی کە ڕێگرییان لێ دەکات لە بێهیوابوون لە ڕەحمەتی خۆی، و مژدەیان پێ دەدات کە خوا لە هەموو گوناهەکان خۆش دەبێت بۆ ئەو کەسەی بە دڵسۆزی تۆبە دەکات.',
    explanationEn:
      'A merciful call from Allah forbidding His servants from despairing of His mercy, glad-tidings that the door of repentance is open and that Allah forgives all sins for whoever sincerely turns back to Him.',
    explanationTr:
      'Allah’tan günahkâr kullarına merhamet dolu bir çağrıdır: rahmetinden ümit kesmemelerini emreder ve tövbe edip kendisine dönenlerin bütün günahlarını bağışlayacağını müjdeler.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'سعة الرحمة وباب التوبة',
    themeKu: 'فراوانیی ڕەحمەت و دەرگای تۆبە',
    themeEn: 'Vastness of Mercy & Door of Repentance',
    themeTr: 'Rahmetin Genişliği ve Tövbe Kapısı'
  },
  {
    id: 'v15',
    surahNumber: 40,
    surahName: 'غافر',
    surahNameKu: 'غافر',
    surahNameEn: 'Ghafir',
    surahNameTr: "Mü'min (Gâfir)",
    verseNumber: 60,
    ayahText:
      'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ ۚ إِنَّ الَّذِينَ يَسْتَكْبِرُونَ عَنْ عِبَادَتِي سَيَدْخُلُونَ جَهَنَّمَ دَاخِرِينَ',
    explanation:
      'من كرم الله ولطفه أنه أمر عباده بدعائه وتكفل لهم بالإجابة؛ فالدعاء هو لبّ العبادة، وتركه استكبار وحرمان من فضل الله الواسع.',
    explanationKu:
      'لە بەخشندەیی و میهرەبانیی خوایە کە فەرمانی بە بەندەکانی کردووە لێی بپاڕێنەوە و بەڵێنی وەڵامدانەوەی پێداون؛ چونکە نزا جەوهەری پەرستنە و وازهێنان لێی بێبەشبوونە لە فەزڵی فراوانی خوا.',
    explanationEn:
      'Out of Allah’s generosity and kindness, He commands His servants to call upon Him and guarantees them a response; supplication is the essence of worship.',
    explanationTr:
      'Allah’ın kerem ve lütfundandır ki kullarına dua etmeyi emretmiş ve icabet etmeyi üstlenmiştir; dua ibadetin özüdür, onu terk etmek ise kibir ve büyük lütuftan mahrumiyettir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'فضل الدعاء والعبودية',
    themeKu: 'فەزڵی نزا و بەندایەتی',
    themeEn: 'Virtue of Supplication & Servitude',
    themeTr: 'Dua ve Kulluğun Fazileti'
  },
  {
    id: 'v16',
    surahNumber: 65,
    surahName: 'الطلاق',
    surahNameKu: 'تەلاق',
    surahNameEn: 'At-Talaq',
    surahNameTr: 'Talâk',
    verseNumber: 3,
    ayahText:
      'وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ ۚ قَدْ جَعَلَ اللَّهُ لِكُلِّ شَيْءٍ قَدْرًا',
    explanation:
      'من اتقى الله وتوكل عليه ساق الله إليه الرزق والفرج من وجوه لا تخطر بباله، وكفاه جميع ما يهمّه، وجعل لكل شدة ورخاء وقتاً مقدراً بحكمته البالغة.',
    explanationKu:
      'هەر کەسێک تەقوای خوا بکات و پشتی پێ ببەستێت، خوا ڕۆزی و دەرووی بۆ دەهێنێت لە شوێنێکەوە کە بە خەیاڵیدا نەهاتووە، و بۆ هەر تەنگانە و خۆشییەکیش کاتێکی دیاریکراوی داناوە بە حیکمەتی خۆی.',
    explanationEn:
      'Whoever fears Allah and relies upon Him, Allah provides for them from sources they could never imagine, suffices them in all matters, and has appointed a precise measure and time for everything by His wisdom.',
    explanationTr:
      'Kim Allah’tan sakınır ve O’na tevekkül ederse Allah ona ummadığı yerden rızık ve ferahlık verir, tüm dertlerine kâfi gelir ve hikmetiyle her zorluk ile genişlik için bir ölçü belirlemiştir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'التقوى والتوكل ومقادير الأمور',
    themeKu: 'تەقوا و پشتبەستن بە خوا',
    themeEn: 'Piety, Reliance & Divine Decree',
    themeTr: 'Takva, Tevekkül ve İlahi Ölçü'
  },
  {
    id: 'v17',
    surahNumber: 29,
    surahName: 'العنكبوت',
    surahNameKu: 'عەنکەبووت',
    surahNameEn: 'Al-Ankabut',
    surahNameTr: 'Ankebût',
    verseNumber: 69,
    ayahText:
      'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ اللَّهَ لَمَعَ الْمُحْسِنِينَ',
    explanation:
      'وعد صادق من الله لمن جاهد نفسه على طاعة الله وطلب العلم والعمل بالحق مخلصاً لوجهه، بأن يهديه الله سبل الخير الموصلة إلى رضوانه ويعينه بمعيته الخاصة.',
    explanationKu:
      'بەڵێنێکی ڕاستە لەلایەن خوای گەورەوە بۆ ئەو کەسەی لە پێناو خوادا تێدەکۆشێت و دەروونی خۆی لەسەر گوێڕایەڵی ڕادەهێنێت، کە خوا ڕێگەکانی چاکەی نیشان دەدات و بە هاوەڵێتیی تایبەتی خۆی یارمەتیی دەدات.',
    explanationEn:
      'A true promise from Allah that whoever strives sincerely in His cause—in obedience, seeking knowledge, and acting upon truth—Allah will surely guide them to the pathways of His pleasure and support them.',
    explanationTr:
      'Allah rızası için nefsiyle mücahede eden, ilim öğrenip hakla amel eden kimseleri rızasına ulaştıran hayır yollarına ileteceğine ve ihsan sahiplerinin yanında olacağına dair sadık vaattir.',
    tafsirSource: 'مستفاد من تفسير السعدي وتفسير ابن كثير',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی و تەفسیری ئیبن کەسیر',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di & Tafsir Ibn Kathir',
    tafsirSourceTr: 'Sa‘dî ve İbn Kesîr tefsirlerinden derlenmiştir',
    theme: 'المجاهدة في الطاعة والهداية',
    themeKu: 'تێکۆشان لە گوێڕایەڵی و هیدایەتدا',
    themeEn: 'Striving in Obedience & Guidance',
    themeTr: 'İtaatte Mücahede ve Hidayet'
  },
  {
    id: 'v18',
    surahNumber: 94,
    surahName: 'الشرح',
    surahNameKu: 'شەرح',
    surahNameEn: 'Ash-Sharh',
    surahNameTr: 'İnşirâh',
    verseNumber: 5,
    ayahText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    explanation:
      'بشارة عظيمة بأن كل شدة وضيق يقترن معها التيسير والفرج من الله تعالى؛ فإذا اشتد الكرب وضاقت المسالك، فاعلم أن فرج الله ولطفه حاضر قريب.',
    explanationKu:
      'مژدەیەکی مەزنە کە لەگەڵ هەر سەختی و تەنگانەیەکدا ئاسانکاری و دەروو لەلایەن خوای گەورەوە هەیە؛ کاتێک ناڕەحەتی توند دەبێت، بزانە کە دەروو و میهرەبانیی خوا نزیکە.',
    explanationEn:
      'Tremendous glad tidings that alongside every hardship comes ease and relief from Allah Almighty; whenever distress tightens, know that Allah’s gentleness and opening are near.',
    explanationTr:
      'Her zorluk ve darlıkla birlikte Allah’tan bir kolaylık ve ferahlığın geleceğine dair büyük müjdedir; sıkıntı arttığında bil ki Allah’ın lütfu ve kurtuluşu pek yakındır.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'اقتران اليسر بالعسر',
    themeKu: 'هاوەڵبوونی ئاسانی لەگەڵ تەنگانەدا',
    themeEn: 'Ease Accompanying Hardship',
    themeTr: 'Zorlukla Birlikte Gelen Kolaylık'
  },
  {
    id: 'v19',
    surahNumber: 2,
    surahName: 'البقرة',
    surahNameKu: 'بەقەرە',
    surahNameEn: 'Al-Baqarah',
    surahNameTr: 'Bakara',
    verseNumber: 286,
    ayahText:
      'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    explanation:
      'خاتمة سورة البقرة من كنوز العرش؛ تبيّن سماحة الشريعة الإسلامية ورفع الحرج عن الأمة، وتعلّم المؤمنين أعظم الأدعية بطلب العفو والمغفرة والرحمة والنصرة، وقد قال الله عقب كل دعوة منها: «قد فعلت».',
    explanationKu:
      'کۆتایی سوورەتی بەقەرە لە گەنجینەکانی عەرشە؛ ئاسانیی شەریعەتی ئیسلامی ڕوون دەکاتەوە و فێری گەورەترین نزامان دەکات بۆ داواکردنی لێبووردن و لێخۆشبوون و ڕەحمەت و سەرخستن، کە خوای گەورە فەرموویەتی وەڵامم داوەتەوە.',
    explanationEn:
      'The closing verse of Surah Al-Baqarah highlights the ease and mercy of Islamic law—never burdening a soul beyond its capacity—and teaches comprehensive supplications for pardon, forgiveness, mercy, and victory.',
    explanationTr:
      'Bakara suresinin sonu Arş’ın hazinelerindendir; İslam şeriatının kolaylığını ve kimseye gücünün üstünde yük yüklenmediğini gösterir, müminlere af, mağfiret, rahmet ve yardım duasını öğretir.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'سماحة الشرع وطلب العفو والرحمة',
    themeKu: 'ئاسانیی شەریعەت و داوای لێبووردن',
    themeEn: 'Divine Mercy & Supplication for Pardon',
    themeTr: 'Dinin Kolaylığı ve Af Niyazı'
  },
  {
    id: 'v20',
    surahNumber: 35,
    surahName: 'فاطر',
    surahNameKu: 'فاتر',
    surahNameEn: 'Fatir',
    surahNameTr: 'Fâtır',
    verseNumber: 2,
    ayahText:
      'مَّا يَفْتَحِ اللَّهُ لِلنَّاسِ مِن رَّحْمَةٍ فَلَا مُمْسِكَ لَهَا ۖ وَمَا يُمْسِكْ فَلَا مُرْسِلَ لَهُ مِن بَعْدِهِ ۚ وَهُوَ الْعَزِيزُ الْحَكِيمُ',
    explanation:
      'تفرد الله سبحانه بالعطاء والمنع؛ فخزائن الرحمة والرزق والعافية والهداية بيده وحده، وهذا يوجب على العبد تعلق القلب بالله وحده دون سواه رغبةً ورهبةً.',
    explanationKu:
      'تاک و تەنهایی خوای گەورەیە لە بەخشین و گرتنەوەدا؛ گەنجینەکانی ڕەحمەت و ڕۆزی و لەشساغی و هیدایەت تەنها بەدەست ئەوە، ئەمەش وا دەکات دڵی بەندە تەنها پەیوەست بێت بە خوای گەورەوە.',
    explanationEn:
      'Allah alone controls all giving and withholding; the treasures of mercy, provision, health, and guidance are in His Hand alone, binding the believer’s heart exclusively to Him in hope and reverence.',
    explanationTr:
      'Vermek ve alıkoymak yalnızca Allah’a mahsustur; rahmet, rızık, afiyet ve hidayet hazineleri sadece O’nun elindedir. Bu da kulun kalbini yalnızca Allah’a bağlamasını gerektirir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'تعلق القلب بالله وحده',
    themeKu: 'پەیوەستبوونی دڵ تەنها بە خواوە',
    themeEn: 'Attaching the Heart Solely to Allah',
    themeTr: 'Kalbin Yalnızca Allah’a Bağlanması'
  },
  {
    id: 'v21',
    surahNumber: 57,
    surahName: 'الحديد',
    surahNameKu: 'حەدید',
    surahNameEn: 'Al-Hadid',
    surahNameTr: 'Hadîd',
    verseNumber: 16,
    ayahText:
      'أَلَمْ يَأْنِ لِلَّذِينَ آمَنُوا أَن تَخْشَعَ قُلُوبُهُمْ لِذِكْرِ اللَّهِ وَمَا نَزَلَ مِنَ الْحَقِّ وَلَا يَكُونُوا كَالَّذِينَ أُوتُوا الْكِتَابَ مِن قَبْلُ فَطَالَ عَلَيْهِمُ الْأَمَدُ فَقَسَتْ قُلُوبُهُمْ ۖ وَكَثِيرٌ مِّنْهُمْ فَاسِقُونَ',
    explanation:
      'عتاب لطيف واستنهاض للهمم المؤمنة لكي تلين القلوب وتخشع عند سماع القرآن الكريم والمواعظ الإلهية، وتحذر من طول الغفلة التي تورث قسوة القلب.',
    explanationKu:
      'بانگەوازێکی نەرم و بەئاگاهێنانەوەیە بۆ ئیمانداران تا دڵیان نەرم و ملکەچ بێت لە کاتی بیستنی قورئانی پیرۆز و ئامۆژگارییە خواییەکان، و خۆیان بپارێزن لە بێئاگایی درێژخایەن کە دڵڕەقی دەهێنێت.',
    explanationEn:
      'A gentle awakening call for believers to humble and soften their hearts at the remembrance of Allah and the revelation of truth, guarding against prolonged heedlessness that hardens the heart.',
    explanationTr:
      'Kur’an-ı Kerim ve ilahi öğütler işitildiğinde kalplerin yumuşayıp huşu duyması ve kalp katılığına yol açan uzun gafletten sakınılması için müminlere şefkatli bir uyandırıştır.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'خشوع القلب للقرآن',
    themeKu: 'ملکەچبوونی دڵ بۆ قورئان',
    themeEn: 'Humility of the Heart Before the Quran',
    themeTr: 'Kalbin Kur’an Karşısında Huşusu'
  },
  {
    id: 'v22',
    surahNumber: 59,
    surahName: 'الحشر',
    surahNameKu: 'حەشر',
    surahNameEn: 'Al-Hashr',
    surahNameTr: 'Haşr',
    verseNumber: 22,
    ayahText:
      'هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ ۖ عَالِمُ الْغَيْبِ وَالشَّهَادَةِ ۖ هُوَ الرَّحْمَٰنُ الرَّحِيمُ',
    explanation:
      'إفراد الله بالإلهية والعبودية، وإحاطة علمه سبحانه بما غاب عن الخلق وما شاهدوه، وشمول رحمته الواسعة لكل مخلوق في الدنيا وللمؤمنين في الآخرة.',
    explanationKu:
      'بەتاکڕاگرتنی خوای گەورە لە پەرستندا، و دەورەدانی زانستەکەی بە هەموو نهێنی و ئاشکرایەک، و فراوانیی ڕەحمەتەکەی بۆ هەموو دروستکراوێک لە دونیادا و بۆ ئیمانداران لە دواڕۆژدا.',
    explanationEn:
      'Affirming Allah’s exclusive divinity, His all-encompassing knowledge of the unseen and the witnessed, and His vast mercy that embraces all creation.',
    explanationTr:
      'İlahlık ve kullukta Allah’ı birlemeyi, gizli ve açık her şeyi kuşatan ilmini ve dünyada tüm mahlûkatı, ahirette müminleri kapsayan engin rahmetini beyan eder.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'معرفة الله بأسمائه الحسنى',
    themeKu: 'ناسینی خوا بە ناوە جوانەکانی',
    themeEn: 'Knowing Allah Through His Beautiful Names',
    themeTr: 'Allah’ı Esmâ-i Hüsnâ ile Tanımak'
  },
  {
    id: 'v23',
    surahNumber: 67,
    surahName: 'الملك',
    surahNameKu: 'مولک',
    surahNameEn: 'Al-Mulk',
    surahNameTr: 'Mülk',
    verseNumber: 14,
    ayahText: 'أَلَا يَعْلَمُ مَنْ خَلَقَ وَهُوَ اللَّطِيفُ الْخَبِيرُ',
    explanation:
      'الخالق سبحانه أعلم بخلقه وما يصلحهم، وهو اللطيف الذي يدرك الدقائق والسرائر ويسوق الخير لعباده من طرق خفية لطيفة، الخبير ببواطن الأمور وظواهرها.',
    explanationKu:
      'بەدیهێنەری پاک و بێگەرد زاناترینە بە دروستکراوەکانی و بەوەی چییان بۆ چاکە، و زاتێکی لەتیف و بەئاگایە کە لە ڕێگەی شاراوە و میهرەبانانەوە چاکە دەگەیەنێت بە بەندەکانی.',
    explanationEn:
      'The Creator knows best His creation and what benefits them; He is the Subtle (Al-Latif) Who brings goodness to His servants through gentle unseen ways, and the All-Aware (Al-Khabir) of all inner and outer matters.',
    explanationTr:
      'Yaratan, yarattıklarını ve onlar için neyin hayırlı olduğunu en iyi bilendir; O, en ince sırları bilen ve kullarına gizli lütuf yollarıyla hayır ulaştıran Latîf ve her şeyden haberdar Habîr’dir.',
    tafsirSource: 'مستفاد من تفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Al-Sa’di',
    tafsirSourceTr: 'Sa‘dî tefsirinden derlenmiştir',
    theme: 'علم الله ولطفه بالعباد',
    themeKu: 'زانست و میهرەبانیی خوا بە بەندەکان',
    themeEn: 'Allah’s Knowledge & Subtle Kindness',
    themeTr: 'Allah’ın İlmi ve Kullarına Lütfu'
  },
  {
    id: 'v24',
    surahNumber: 50,
    surahName: 'ق',
    surahNameKu: 'قاف',
    surahNameEn: 'Qaf',
    surahNameTr: 'Kâf',
    verseNumber: 16,
    ayahText:
      'وَلَقَدْ خَلَقْنَا الْإِنسَانَ وَنَعْلَمُ مَا تُوَسْوِسُ بِهِ نَفْسُهُ ۖ وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ',
    explanation:
      'تذكير بإحاطة علم الله سبحانه بالإنسان وخواطر قلبه وحديث نفسه، مما يثمر في قلب المؤمن مراقبة الله في السر والعلن وإصلاح السرائر.',
    explanationKu:
      'بیرخستنەوەی دەورەدانی زانستی خوای گەورەیە بە مرۆڤ و خەیاڵ و قسەی ناو دڵی، ئەمەش لە دڵی ئیمانداردا چاودێریکردنی خوا لە نهێنی و ئاشکرادا و پاککردنەوەی ناخ بەرهەم دەهێنێت.',
    explanationEn:
      'A reminder of Allah’s complete knowledge of the human being and the innermost whispers of the soul, inspiring mindfulness of Allah in private and public and purifying one’s heart.',
    explanationTr:
      'Allah’ın insanı ve kalbinden geçen en gizli vesveseleri bile kuşatan ilmini hatırlatır; bu bilinç, müminin kalbinde gizli ve açıkta murakabe ve iç dünyasını arındırma şuurunu doğurur.',
    tafsirSource: 'مستفاد من تفسير ابن كثير وتفسير السعدي',
    tafsirSourceKu: 'وەرگیراو لە تەفسیری ئیبن کەسیر و تەفسیری سەعدی',
    tafsirSourceEn: 'Based on Tafsir Ibn Kathir & Tafsir Al-Sa’di',
    tafsirSourceTr: 'İbn Kesîr ve Sa‘dî tefsirlerinden derlenmiştir',
    theme: 'مراقبة الله وإصلاح السرائر',
    themeKu: 'چاودێریی خوا و پاککردنەوەی دڵ',
    themeEn: 'Mindfulness of Allah & Purifying the Heart',
    themeTr: 'Murakabe ve Kalbi Arındırma'
  }
];

/**
 * Returns the active Ayah for the current actual clock hour automatically.
 */
export function getCurrentHourlyVerse(date: Date = new Date()): HourlyVerseItem {
  const epochHour = Math.floor(date.getTime() / (1000 * 60 * 60));
  const index = Math.abs(epochHour) % HOURLY_VERSES_COLLECTION.length;
  const item = HOURLY_VERSES_COLLECTION[index];
  return {
    ...item,
    ayahText: sanitizeQuranText(item.ayahText),
    explanation: sanitizeIslamicText(item.explanation),
    explanationKu: sanitizeIslamicText(item.explanationKu),
    explanationEn: sanitizeIslamicText(item.explanationEn),
    explanationTr: sanitizeIslamicText(item.explanationTr)
  };
}
