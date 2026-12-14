import type { Language } from './i18n';

/**
 * Localized Reciters, Countries, Riwayahs, and Styles helper.
 * Preserves original Arabic reciter names in data records while displaying
 * romanized / localized names cleanly in UI lists for English, Turkish, and Sorani Kurdish.
 */

const COUNTRY_I18N: Record<string, { en: string; tr: string; ku: string }> = {
  'السعودية': { en: 'Saudi Arabia', tr: 'Suudi Arabistan', ku: 'سعوودیە' },
  'المملكة العربية السعودية': { en: 'Saudi Arabia', tr: 'Suudi Arabistan', ku: 'سعوودیە' },
  'مصر': { en: 'Egypt', tr: 'Mısır', ku: 'میسر' },
  'الكويت': { en: 'Kuwait', tr: 'Kuveyt', ku: 'کوێت' },
  'الإمارات': { en: 'UAE', tr: 'BAE', ku: 'ئیمارات' },
  'قطر': { en: 'Qatar', tr: 'Katar', ku: 'قەتەر' },
  'البحرين': { en: 'Bahrain', tr: 'Bahreyn', ku: 'بەحرەین' },
  'سلطنة عمان': { en: 'Oman', tr: 'Umman', ku: 'عومان' },
  'اليمن': { en: 'Yemen', tr: 'Yemen', ku: 'یەمەن' },
  'سوريا': { en: 'Syria', tr: 'Suriye', ku: 'سووریا' },
  'لبنان': { en: 'Lebanon', tr: 'Lübnan', ku: 'لوبنان' },
  'الأردن': { en: 'Jordan', tr: 'Ürdün', ku: 'ئوردن' },
  'فلسطين': { en: 'Palestine', tr: 'Filistin', ku: 'فەلەستین' },
  'العراق': { en: 'Iraq', tr: 'Irak', ku: 'عێراق' },
  'السودان': { en: 'Sudan', tr: 'Sudan', ku: 'سوودان' },
  'ليبيا': { en: 'Libya', tr: 'Libya', ku: 'لیبیا' },
  'المغرب': { en: 'Morocco', tr: 'Fas', ku: 'مەغریب' },
  'الجزائر': { en: 'Algeria', tr: 'Cezayir', ku: 'جەزائیر' },
  'تونس': { en: 'Tunisia', tr: 'Tunus', ku: 'توونس' },
  'الصومال': { en: 'Somalia', tr: 'Somali', ku: 'سۆماڵ' },
  'نيجيريا': { en: 'Nigeria', tr: 'Nijerya', ku: 'نایجیریا' },
  'ماليزيا': { en: 'Malaysia', tr: 'Malezya', ku: 'مالیزیا' },
  'تركيا': { en: 'Turkey', tr: 'Türkiye', ku: 'تورکیا' },
  'باكستان': { en: 'Pakistan', tr: 'Pakistan', ku: 'پاکستان' },
  'غير محدد': { en: 'International', tr: 'Uluslararası', ku: 'نێودەوڵەتی' }
};

const RIWAYAH_I18N: Record<string, { en: string; tr: string; ku: string }> = {
  'حفص عن عاصم': { en: "Hafs 'an 'Asim", tr: 'Hafs an Âsım', ku: 'حەفس لە عاسمەوە' },
  'شعبة عن عاصم': { en: "Shu'bah 'an 'Asim", tr: 'Şu’be an Âsım', ku: 'شوعبە لە عاسمەوە' },
  'ورش عن نافع': { en: "Warsh 'an Nafi'", tr: 'Verş an Nâfi', ku: 'وەڕش لە نافعەوە' },
  'قالون عن نافع': { en: "Qalun 'an Nafi'", tr: 'Kâlûn an Nâfi', ku: 'قالوون لە نافعەوە' },
  'البزي عن ابن كثير': { en: "Al-Bazzi 'an Ibn Kathir", tr: 'Bezzî an İbn Kesîr', ku: 'بەززی لە ئیبن کەسیرەوە' },
  'قنبل عن ابن كثير': { en: "Qunbul 'an Ibn Kathir", tr: 'Kunbül an İbn Kesîr', ku: 'قونبول لە ئیبن کەسیرەوە' },
  'البزي وقنبل عن ابن كثير': { en: "Al-Bazzi & Qunbul 'an Ibn Kathir", tr: 'Bezzî ve Kunbül an İbn Kesîr', ku: 'بەززی و قونبول لە ئیبن کەسیرەوە' },
  'الدوري عن أبي عمرو': { en: "Ad-Duri 'an Abi 'Amr", tr: 'Dûrî an Ebû Amr', ku: 'دووری لە ئەبوو عەمرەوە' },
  'السوسي عن أبي عمرو': { en: "As-Susi 'an Abi 'Amr", tr: 'Sûsî an Ebû Amr', ku: 'سووسی لە ئەبوو عەمرەوە' },
  'هشام عن ابن عامر': { en: "Hisham 'an Ibn 'Amir", tr: 'Hişâm an İbn Âmir', ku: 'هیشام لە ئیبن عامرەوە' },
  'ابن ذكوان عن ابن عامر': { en: "Ibn Dhakwan 'an Ibn 'Amir", tr: 'İbn Zekvân an İbn Âmir', ku: 'ئیبن زەکوان لە ئیبن عامرەوە' },
  'خلف عن حمزة': { en: "Khalaf 'an Hamzah", tr: 'Halef an Hamza', ku: 'خەلەف لە حەمزەوە' },
  'خلاد عن حمزة': { en: "Khallad 'an Hamzah", tr: 'Hallâd an Hamza', ku: 'خەللاد لە حەمزەوە' },
  'الدوري عن الكسائي': { en: "Ad-Duri 'an Al-Kisa'i", tr: 'Dûrî an Kisâî', ku: 'دووری لە کیسائییەوە' },
  'أبو الحارث عن الكسائي': { en: "Abu Al-Harith 'an Al-Kisa'i", tr: 'Ebü’l-Hâris an Kisâî', ku: 'ئەبولحاریس لە کیسائییەوە' },
  'ابن وردان عن أبي جعفر': { en: "Ibn Wardan 'an Abi Ja'far", tr: 'İbn Verdân an Ebû Ca‘fer', ku: 'ئیبن وەردان لە ئەبوو جەعفەرەوە' },
  'ابن جماز عن أبي جعفر': { en: "Ibn Jammaz 'an Abi Ja'far", tr: 'İbn Cemmâz an Ebû Ca‘fer', ku: 'ئیبن جەمماز لە ئەبوو جەعفەرەوە' },
  'رويس عن يعقوب': { en: "Ruways 'an Ya'qub", tr: 'Ruveys an Ya‘kûb', ku: 'ڕووەیس لە یەعقووبەوە' },
  'روح عن يعقوب': { en: "Rawh 'an Ya'qub", tr: 'Ravh an Ya‘kûb', ku: 'ڕەوح لە یەعقووبەوە' },
  'رويس وروح عن يعقوب': { en: "Ruways & Rawh 'an Ya'qub", tr: 'Ruveys ve Ravh an Ya‘kûb', ku: 'ڕووەیس و ڕەوح لە یەعقووبەوە' },
  'إسحاق عن خلف العاشر': { en: "Ishaq 'an Khalaf al-'Ashir", tr: 'İshâk an Halefü’l-Âşir', ku: 'ئیسحاق لە خەلەفی دەیەمەوە' },
  'إدريس عن خلف العاشر': { en: "Idris 'an Khalaf al-'Ashir", tr: 'İdrîs an Halefü’l-Âşir', ku: 'ئیدریس لە خەلەفی دەیەمەوە' },
  'المصحف المعلم': { en: 'Teaching Mushaf (Muallim)', tr: 'Talim / Öğretici Mushaf', ku: 'موسحەفی فێرکاری' },
  'حفص عن عاصم - المصحف المجود': { en: "Hafs 'an 'Asim — Mujawwad", tr: 'Hafs an Âsım — Mücevved', ku: 'حەفس لە عاسمەوە — موجەووەد' }
};

const STYLE_I18N: Record<string, { en: string; tr: string; ku: string }> = {
  'مرتل': { en: 'Murattal', tr: 'Mürattel', ku: 'مورتەل' },
  'مجود': { en: 'Mujawwad', tr: 'Mücevved', ku: 'موجەووەد' },
  'معلم': { en: 'Muallim (Teaching)', tr: 'Talim (Öğretici)', ku: 'فێرکاری' }
};

/** Curated spellings for famous reciters across EN / TR / KU */
const FAMOUS_RECITERS_I18N: Record<string, { en: string; tr: string; ku: string }> = {
  'مشاري العفاسي': { en: 'Mishary Alafasy', tr: 'Mişari el-Afasi', ku: 'میشاری عەفاسی' },
  'مشاري راشد العفاسي': { en: 'Mishary Rashid Alafasy', tr: 'Mişari Raşid el-Afasi', ku: 'میشاری ڕاشد عەفاسی' },
  'مشاري بن راشد العفاسي': { en: 'Mishary bin Rashid Alafasy', tr: 'Mişari bin Raşid el-Afasi', ku: 'میشاری کوڕی ڕاشد عەفاسی' },
  'عبد الباسط عبد الصمد': { en: 'Abdul Basit Abdus Samad', tr: 'Abdülbasit Abdüssamed', ku: 'عەبدولباست عەبدولسەمەد' },
  'عبدالباسط عبدالصمد': { en: 'Abdul Basit Abdus Samad', tr: 'Abdülbasit Abdüssamed', ku: 'عەبدولباست عەبدولسەمەد' },
  'محمود خليل الحصري': { en: 'Mahmoud Khalil Al-Husary', tr: 'Mahmud Halil el-Husari', ku: 'مەحموود خەلیل ئەلحوسەری' },
  'محمد صديق المنشاوي': { en: 'Muhammad Siddiq Al-Minshawi', tr: 'Muhammed Sıddık el-Minşavi', ku: 'موحەممەد سدیق ئەلمینشاوی' },
  'ماهر المعيقلي': { en: 'Maher Al-Muaiqly', tr: 'Mahir el-Muaykili', ku: 'ماهیر ئەلموعەیقلی' },
  'عبد الرحمن السديس': { en: 'Abdur-Rahman As-Sudais', tr: 'Abdurrahman es-Sudeys', ku: 'عەبدولڕەحمان ئەلسودەیس' },
  'عبدالرحمن السديس': { en: 'Abdur-Rahman As-Sudais', tr: 'Abdurrahman es-Sudeys', ku: 'عەبدولڕەحمان ئەلسودەیس' },
  'سعود الشريم': { en: 'Saud Al-Shuraim', tr: 'Suud eş-Şureym', ku: 'سعوود ئەلشورەیم' },
  'سعد الغامدي': { en: 'Saad Al-Ghamdi', tr: 'Saad el-Gamidi', ku: 'سەعد ئەلغامدی' },
  'ياسر الدوسري': { en: 'Yasser Al-Dosari', tr: 'Yasir ed-Devseri', ku: 'یاسر ئەلدۆسەری' },
  'ناصر القطامي': { en: 'Nasser Al-Qatami', tr: 'Nasır el-Katami', ku: 'ناسر ئەلقەتامی' },
  'أبو بكر الشاطري': { en: 'Abu Bakr Al-Shatri', tr: 'Ebu Bekir eş-Şatıri', ku: 'ئەبووبەکر ئەلشاتری' },
  'شيخ أبو بكر الشاطري': { en: 'Sheikh Abu Bakr Al-Shatri', tr: 'Şeyh Ebu Bekir eş-Şatıri', ku: 'شێخ ئەبووبەکر ئەلشاتری' },
  'علي الحذيفي': { en: 'Ali Al-Hudhaifi', tr: 'Ali el-Huzeyfi', ku: 'عەلی ئەلحوزەیفی' },
  'أحمد بن علي العجمي': { en: 'Ahmad bin Ali Al-Ajmi', tr: 'Ahmed bin Ali el-Acemi', ku: 'ئەحمەد کوڕی عەلی ئەلعەجەمی' },
  'أحمد العجمي': { en: 'Ahmad Al-Ajmi', tr: 'Ahmed el-Acemi', ku: 'ئەحمەد ئەلعەجەمی' },
  'فارس عباد': { en: 'Fares Abbad', tr: 'Faris Abbad', ku: 'فارس عەبباد' },
  'إدريس أبكر': { en: 'Idris Abkar', tr: 'İdris Ebker', ku: 'ئیدریس ئەبکەر' },
  'خالد الجليل': { en: 'Khalid Al-Jalil', tr: 'Halid el-Celil', ku: 'خالید ئەلجەلیل' },
  'إسلام صبحي': { en: 'Islam Sobhi', tr: 'İslam Subhi', ku: 'ئیسلام سوبحی' },
  'هزاع البلوشي': { en: 'Hazza Al-Balushi', tr: 'Hezza el-Beluşi', ku: 'هەززاع ئەلبەلووشی' },
  'محمد أيوب': { en: 'Muhammad Ayyub', tr: 'Muhammed Eyyub', ku: 'موحەممەد ئەیووب' },
  'علي جابر': { en: 'Ali Jaber', tr: 'Ali Cabir', ku: 'عەلی جابر' },
  'محمد جبريل': { en: 'Muhammad Jibril', tr: 'Muhammed Cibril', ku: 'موحەممەد جوبریل' },
  'مصطفى إسماعيل': { en: 'Mustafa Ismail', tr: 'Mustafa İsmail', ku: 'موستەفا ئیسماعیل' },
  'محمد رفعت': { en: 'Muhammad Rifat', tr: 'Muhammed Rıfat', ku: 'موحەممەد ڕیفعەت' },
  'محمود علي البنا': { en: 'Mahmoud Ali Al-Banna', tr: 'Mahmud Ali el-Benna', ku: 'مەحموود عەلی ئەلبەننا' },
  'بندر بليلة': { en: 'Bandar Baleela', tr: 'Bender Belile', ku: 'بەندەر بەلیلە' },
  'عبد الله عواد الجهني': { en: 'Abdullah Awad Al-Juhany', tr: 'Abdullah Avvad el-Cuheni', ku: 'عەبدوڵڵا عەواد ئەلجوهەنی' },
  'عبدالله عواد الجهني': { en: 'Abdullah Awad Al-Juhany', tr: 'Abdullah Avvad el-Cuheni', ku: 'عەبدوڵڵا عەواد ئەلجوهەنی' },
  'خليفة الطنيجي': { en: 'Khalifa Al-Tunaiji', tr: 'Halife et-Tuneyci', ku: 'خەلیفە ئەلتونەیجی' },
  'محمد الطبلاوي': { en: 'Muhammad Al-Tablawi', tr: 'Muhammed et-Tablavi', ku: 'موحەممەد ئەلتەبلاوی' },
  'أحمد الحواشي': { en: 'Ahmad Al-Hawashi', tr: 'Ahmed el-Hevaşi', ku: 'ئەحمەد ئەلحەواشی' },
  'أحمد الحذيفي': { en: 'Ahmad Al-Hudhaifi', tr: 'Ahmed el-Huzeyfi', ku: 'ئەحمەد ئەلحوزەیفی' },
  'رعد محمد الكردي': { en: 'Raad Muhammad Al-Kurdi', tr: 'Raad Muhammed el-Kürdi', ku: 'ڕەعد موحەممەد ئەلکوردی' },
  'بيشوا قادر الكردي': { en: 'Peshawa Qadir Al-Kurdi', tr: 'Peşeva Kadir el-Kürdi', ku: 'پێشەوا قادر ئەلکوردی' }
};

/** Common Arabic name word transliteration table for accurate fallback across all 245 reciters */
const ARABIC_NAME_WORD_LATIN: Record<string, string> = {
  'محمد': 'Muhammad',
  'أحمد': 'Ahmad',
  'احمد': 'Ahmad',
  'عبد': 'Abdul',
  'عبدالله': 'Abdullah',
  'عبدالرحمن': 'Abdur-Rahman',
  'عبدالباسط': 'Abdul Basit',
  'عبدالعزيز': 'Abdul Aziz',
  'عبدالكريم': 'Abdul Karim',
  'عبدالولي': 'Abdul Wali',
  'عبدالرشيد': 'Abdul Rashid',
  'عبدالمحسن': 'Abdul Muhsin',
  'عبدالهادي': 'Abdul Hadi',
  'عبدالحميد': 'Abdul Hamid',
  'عبدالودود': 'Abdul Wadud',
  'عبدالمجيد': 'Abdul Majid',
  'عبدالباري': 'Abdul Bari',
  'عبدالغني': 'Abdul Ghani',
  'إبراهيم': 'Ibrahim',
  'ابراهيم': 'Ibrahim',
  'إسماعيل': 'Ismail',
  'اسماعيل': 'Ismail',
  'يوسف': 'Yusuf',
  'خالد': 'Khalid',
  'سعد': 'Saad',
  'سعود': 'Saud',
  'علي': 'Ali',
  'عمر': 'Umar',
  'عثمان': 'Uthman',
  'أبو': 'Abu',
  'ابو': 'Abu',
  'بن': 'bin',
  'ابن': 'Ibn',
  'الشيخ': 'Sheikh',
  'شيخ': 'Sheikh',
  'محمود': 'Mahmoud',
  'مصطفى': 'Mustafa',
  'ياسر': 'Yasser',
  'ناصر': 'Nasser',
  'ماهر': 'Maher',
  'مشاري': 'Mishary',
  'صلاح': 'Salah',
  'سلمان': 'Salman',
  'سليمان': 'Sulaiman',
  'طارق': 'Tariq',
  'توفيق': 'Tawfiq',
  'وليد': 'Waleed',
  'هاني': 'Hani',
  'عادل': 'Adel',
  'حسن': 'Hassan',
  'حسين': 'Hussein',
  'بندر': 'Bandar',
  'إدريس': 'Idris',
  'ادريس': 'Idris',
  'فارس': 'Fares',
  'فيصل': 'Faisal',
  'بكر': 'Bakr',
  'راشد': 'Rashid',
  'رشيد': 'Rashid',
  'سعيد': 'Saeed',
  'سامي': 'Sami',
  'جمال': 'Jamal',
  'ماجد': 'Majed',
  'نبيل': 'Nabil',
  'منصور': 'Mansour',
  'موسى': 'Musa',
  'عيسى': 'Isa',
  'يحيى': 'Yahya',
  'زكريا': 'Zakaria',
  'داود': 'Dawud',
  'أيمن': 'Ayman',
  'ايمن': 'Ayman',
  'حسام': 'Hussam',
  'عماد': 'Imad',
  'فهد': 'Fahad',
  'حمد': 'Hamad',
  'حامد': 'Hamid',
  'كريم': 'Karim',
  'كامل': 'Kamel',
  'خليفة': 'Khalifa',
  'لافي': 'Lafi',
  'معيض': 'Muaidh',
  'مفتاح': 'Miftah',
  'وديع': 'Wadi',
  'هيثم': 'Haitham',
  'هزاع': 'Hazza',
  'نورين': 'Noreen',
  'صديق': 'Siddiq',
  'خليل': 'Khalil',
  'العفاسي': 'Al-Afasy',
  'السديس': 'As-Sudais',
  'الشريم': 'Al-Shuraim',
  'الغامدي': 'Al-Ghamdi',
  'الحصري': 'Al-Husary',
  'المنشاوي': 'Al-Minshawi',
  'المعيقلي': 'Al-Muaiqly',
  'الدوسري': 'Al-Dosari',
  'القطامي': 'Al-Qatami',
  'الشاطري': 'Al-Shatri',
  'الحذيفي': 'Al-Hudhaifi',
  'العجمي': 'Al-Ajmi',
  'الجهني': 'Al-Juhany',
  'القحطاني': 'Al-Qahtani',
  'العنزي': 'Al-Anazi',
  'العتيبي': 'Al-Otaibi',
  'الشمري': 'Al-Shammari',
  'الشهري': 'Al-Shahri',
  'الزهراني': 'Al-Zahrani',
  'المالكي': 'Al-Maliki',
  'الحربي': 'Al-Harbi',
  'المطيري': 'Al-Mutairi',
  'الدغريري': 'Al-Daghriri',
  'اللحيدان': 'Al-Luhaidan',
  'الكردي': 'Al-Kurdi',
  'المصري': 'Al-Masri',
  'اليمني': 'Al-Yamani',
  'المغربي': 'Al-Maghribi',
  'السوداني': 'Al-Sudani',
  'الجزائري': 'Al-Jazairi',
  'الليبي': 'Al-Libi',
  'التركي': 'Al-Turki',
  'الشامي': 'Al-Shami',
  'الأخضر': 'Al-Akhdar',
  'القاسم': 'Al-Qasim',
  'الرفاعي': 'Al-Rifai',
  'البنا': 'Al-Banna',
  'الطبلاوي': 'Al-Tablawi',
  'الطنيجي': 'Al-Tunaiji',
  'الكوشي': 'Al-Koushi',
  'العيون': 'Al-Uyoun',
  'العباد': 'Al-Abbad',
  'الأحمد': 'Al-Ahmad',
  'التركستاني': 'Al-Turkistani',
  'البلوشي': 'Al-Balushi',
  'العسيري': 'Al-Asiri'
};

const ARABIC_CHAR_TO_LATIN: Record<string, string> = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ٱ': 'a',
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h',
  'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z',
  'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't',
  'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
  'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h',
  'ة': 'ah', 'و': 'w', 'ؤ': 'u', 'ي': 'y', 'ى': 'a',
  'ئ': 'i', 'ء': ''
};

function titleCaseSlug(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLowerCase();
      if (lower === 'al' || lower === 'el') return 'Al';
      if (lower === 'bin' || lower === 'ibn') return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ')
    .replace(/\bAl\s+/g, 'Al-');
}

function transliterateArabicNameToLatin(arabicName: string): string {
  const cleaned = arabicName
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .trim();
  const words = cleaned.split(/\s+/);
  const out = words.map((w) => {
    if (ARABIC_NAME_WORD_LATIN[w]) return ARABIC_NAME_WORD_LATIN[w];
    let prefix = '';
    let rest = w;
    if (w.startsWith('ال') && w.length > 3) {
      prefix = 'Al-';
      rest = w.slice(2);
    }
    let latin = '';
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      latin += ARABIC_CHAR_TO_LATIN[ch] ?? ch;
    }
    if (!latin) return w;
    const cap = latin.charAt(0).toUpperCase() + latin.slice(1);
    return prefix ? `${prefix}${cap}` : cap;
  });
  return out.join(' ');
}

function adaptArabicNameToSorani(arabicName: string): string {
  return arabicName
    .replace(/ك/g, 'ک')
    .replace(/ى/g, 'ی')
    .replace(/ي/g, 'ی')
    .replace(/ة\b/g, 'ە')
    .replace(/أحمد/g, 'ئەحمەد')
    .replace(/إبراهيم/g, 'ئیبراهیم')
    .replace(/إسماعيل/g, 'ئیسماعیل')
    .replace(/إدريس/g, 'ئیدریس')
    .replace(/محمد/g, 'موحەممەد')
    .replace(/عبد\s*الله|عبدالله/g, 'عەبدوڵڵا')
    .replace(/عبد\s*الرحمن|عبدالرحمن/g, 'عەبدولڕەحمان');
}

/**
 * Extracts a clean romanized reciter name from an Mp3Quran CDN URL if present,
 * e.g. "https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/" -> "Ahmad Hawashi".
 */
function extractNameFromServerUrl(serverUrl?: string): string | null {
  if (!serverUrl) return null;
  const m = serverUrl.match(/\/audio\/([a-z0-9][a-z0-9_-]{2,})\//i);
  if (!m) return null;
  const slug = m[1];
  if (/^\d+$/.test(slug)) return null;
  return titleCaseSlug(slug);
}

/**
 * Localizes/romanizes a reciter's display name for the UI while preserving the original
 * Arabic name untouched in the underlying catalog records.
 */
export function getLocalizedReciterName(
  arabicName: string,
  language: Language,
  serverUrl?: string
): string {
  if (!arabicName || language === 'ar') return arabicName;
  const trimmed = arabicName.trim();

  // Check if name has parenthesized riwayah suffix e.g. "مشاري العفاسي (حفص عن عاصم)"
  const parenMatch = trimmed.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const baseName = getLocalizedReciterName(parenMatch[1].trim(), language, serverUrl);
    const riwayah = getLocalizedRiwayahName(parenMatch[2].trim(), language);
    return `${baseName} (${riwayah})`;
  }

  const curated = FAMOUS_RECITERS_I18N[trimmed];
  if (curated) {
    return curated[language];
  }

  if (language === 'ku') {
    return adaptArabicNameToSorani(trimmed);
  }

  const fromUrl = extractNameFromServerUrl(serverUrl);
  if (fromUrl) {
    return fromUrl;
  }

  return transliterateArabicNameToLatin(trimmed);
}

export function getLocalizedReciterCountry(countryAr: string, language: Language): string {
  if (!countryAr || language === 'ar') return countryAr;
  const hit = COUNTRY_I18N[countryAr.trim()];
  return hit ? hit[language] : countryAr;
}

export function getLocalizedRiwayahName(riwayahAr: string, language: Language): string {
  if (!riwayahAr || language === 'ar') return riwayahAr;
  const trimmed = riwayahAr.trim();
  if (RIWAYAH_I18N[trimmed]) return RIWAYAH_I18N[trimmed][language];

  // Handle compound "حفص عن عاصم - مرتل"
  const parts = trimmed.split(/\s*[-–—]\s*/);
  if (parts.length === 2) {
    const p1 = RIWAYAH_I18N[parts[0].trim()]?.[language] || parts[0].trim();
    const p2 = STYLE_I18N[parts[1].trim()]?.[language] || RIWAYAH_I18N[parts[1].trim()]?.[language] || parts[1].trim();
    return `${p1} — ${p2}`;
  }

  return STYLE_I18N[trimmed]?.[language] || trimmed;
}

export function getLocalizedRecitationStyle(styleAr: string, language: Language): string {
  if (!styleAr || language === 'ar') return styleAr;
  return STYLE_I18N[styleAr.trim()]?.[language] || styleAr;
}

export function getLocalizedReciterStatus(
  hasCompleteMushaf: boolean,
  maxSurahCount: number,
  language: Language
): string {
  if (language === 'en') {
    return hasCompleteMushaf ? 'Complete Mushaf (114 Surahs)' : `${maxSurahCount} Surahs available`;
  }
  if (language === 'tr') {
    return hasCompleteMushaf ? 'Tam Mushaf (114 Sure)' : `${maxSurahCount} Sure mevcut`;
  }
  if (language === 'ku') {
    return hasCompleteMushaf ? 'موسحەفی تەواو (١١٤ سوورەت)' : `${maxSurahCount} سوورەت بەردەستە`;
  }
  return hasCompleteMushaf ? 'مصحف كامل (114 سورة)' : `${maxSurahCount} سورة متوفرة`;
}
