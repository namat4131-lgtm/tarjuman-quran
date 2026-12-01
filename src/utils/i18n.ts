export type Language = 'ar' | 'en' | 'tr' | 'ku' | 'kmr';

export interface LanguageOptionMeta {
  code: Language;
  nativeLabel: string;
  arabicLabel: string;
  shortLabel: string;
  dir: 'rtl' | 'ltr';
  bcp47: string;
}

export const LANGUAGE_OPTIONS: LanguageOptionMeta[] = [
  { code: 'ar', nativeLabel: 'العربية', arabicLabel: 'العربية', shortLabel: 'العربية', dir: 'rtl', bcp47: 'ar' },
  { code: 'en', nativeLabel: 'English', arabicLabel: 'الإنجليزية', shortLabel: 'EN', dir: 'ltr', bcp47: 'en' },
  { code: 'tr', nativeLabel: 'Türkçe', arabicLabel: 'التركية', shortLabel: 'TR', dir: 'ltr', bcp47: 'tr' },
  { code: 'ku', nativeLabel: 'کوردی (سۆرانی)', arabicLabel: 'الكردية (السورانية)', shortLabel: 'سۆرانی', dir: 'rtl', bcp47: 'ckb' },
  { code: 'kmr', nativeLabel: 'Kurdî (Kurmancî)', arabicLabel: 'الكردية (الكرمانجية)', shortLabel: 'Kurmancî', dir: 'ltr', bcp47: 'kmr' }
];

export function isRtlLanguage(language: Language): boolean {
  return language === 'ar' || language === 'ku';
}

export function getLanguageDir(language: Language): 'rtl' | 'ltr' {
  return isRtlLanguage(language) ? 'rtl' : 'ltr';
}

export function normalizeStoredLanguage(raw: string | null | undefined): Language {
  if (raw === 'ar' || raw === 'en' || raw === 'tr' || raw === 'ku' || raw === 'kmr') {
    return raw;
  }
  return 'ar';
}

export interface Translations {
  appName: string;
  appSubtitle: string;
  tagline: string;
  home: string;
  quran: string;
  prayer: string;
  adhkar: string;
  tasbih: string;
  more: string;
  servicesTitle: string;
  qibla: string;
  qiblaDesc: string;
  feelings: string;
  feelingsDesc: string;
  ruqyah: string;
  ruqyahDesc: string;
  khitma: string;
  khitmaDesc: string;
  reciters: string;
  recitersDesc: string;
  kids: string;
  kidsDesc: string;
  quiz: string;
  quizDesc: string;
  dhikrGroup: string;
  dhikrGroupDesc: string;
  profile: string;
  profileDesc: string;
  myAccount: string;
  hadithEncyclopedia: string;
  hadithEncyclopediaDesc: string;
  islamicLibrary: string;
  islamicLibraryDesc: string;
  varieties: string;
  varietiesDesc: string;
  appOwner: string;
  appOwnerDesc: string;
  appOwnerActiveDesc: string;
  quranDesc: string;
  adhkarDesc: string;
  tasbihDesc: string;
  nextPrayer: string;
  timeRemainingPrefix: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  qiyam: string;
  ayahOfTheDay: string;
  reflectionPrefix: string;
  allFeaturesTitle: string;
  morningGreeting: string;
  eveningGreeting: string;
  generalGreeting: string;
  listen: string;
  selectCity: string;
  searchPlaceholder: string;
  lightMode: string;
  darkMode: string;
  loadingSection: string;
  dailyVerse: string;
  dailyVerseSource: string;
  translationUnavailableNotice: string;
  showOriginalArabic: string;
  hideOriginalArabic: string;
}

export const OFFICIAL_APP_LOGO_URL = '/assets/aistudio/1794141781611_777c68a5.jpg';

export const TRANSLATIONS: Record<Language, Translations> = {
  ar: {
    appName: 'ترجمان القرآن',
    appSubtitle: 'القرآن · الأذكار · المواقيت',
    tagline: 'ترجمان القرآن — رفيقك اليومي للقرآن والسنة والأذكار',
    home: 'الرئيسية',
    quran: 'القرآن',
    prayer: 'المواقيت',
    adhkar: 'الأذكار',
    tasbih: 'المسبحة',
    more: 'المزيد',
    servicesTitle: 'الأقسام والخدمات الإسلامية',
    qibla: 'اتجاه القبلة',
    qiblaDesc: 'محدد القبلة الرسمي من Google عبر Chrome Custom Tabs',
    feelings: 'ماذا تشعر الآن؟',
    feelingsDesc: '40 حالة قلبية وعلاجها بالقرآن والسنة',
    ruqyah: 'الرقية الشرعية',
    ruqyahDesc: 'آيات وأدعية نبوية موثقة للشفاء والسكينة',
    khitma: 'متابعة الختمة',
    khitmaDesc: 'خطة الختمة وتقدمك اليومي المحفوظ',
    reciters: 'مكتبة القراء',
    recitersDesc: 'كبار قراء العالم الإسلامي وتلاوات كاملة',
    kids: 'موسوعة الأطفال',
    kidsDesc: 'قصص الأنبياء، الملائكة، الصحابة، الآداب والمسابقات',
    quiz: 'المسابقات الدينية',
    quizDesc: 'أسئلة وتحديات ثقافية إسلامية تفاعلية',
    dhikrGroup: 'الذكر الجماعي',
    dhikrGroupDesc: 'حملات مليونية مشتركة للصلاة على النبي والاستغفار',
    profile: 'حسابي والإعدادات',
    profileDesc: 'العلامات المرجعية، المفضلة، وخيارات الخط واللغة',
    myAccount: 'حسابي',
    hadithEncyclopedia: 'موسوعة الحديث النبوي',
    hadithEncyclopediaDesc: 'شجرة الأسانيد والطرق، تراجم الرواة، والمصنفات والتخريج',
    islamicLibrary: 'المكتبة الإسلامية الشاملة',
    islamicLibraryDesc: '١٥ تخصصاً علمياً، بطاقات المؤلفين، وإرفاق وقراءة ملفات PDF',
    varieties: 'منوعات',
    varietiesDesc: 'القنوات، الزكاة، البيان، ١٠٠ سُنّة، ١٠٠ بدعة، وموسوعة الأسماء والصفات',
    appOwner: 'مالك التطبيق',
    appOwnerDesc: 'بوابة الدخول إلى لوحة الإدارة الشاملة لمالك التطبيق',
    appOwnerActiveDesc: 'لوحة الإدارة والتحكم الشاملة — جلسة المالك نشطة',
    quranDesc: 'قراءة بالرسم العثماني، التفسير والتلاوات',
    adhkarDesc: 'أذكار الصباح والمساء والنوم بمصادرها',
    tasbihDesc: 'عداد تسبيح ذكي بأصوات الخرز والاهتزاز',
    nextPrayer: 'الصلاة القادمة',
    timeRemainingPrefix: 'متبقي على الأذان: ',
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
    qiyam: 'قيام الليل',
    ayahOfTheDay: 'آية وتدبّر',
    reflectionPrefix: 'تدبّر الآية: ',
    allFeaturesTitle: 'كامل الميزات والأقسام',
    morningGreeting: 'صباح البركة والإيمان',
    eveningGreeting: 'مساء السكينة والطمأنينة',
    generalGreeting: 'طابت أوقاتكم بذكر الله',
    listen: 'استماع',
    selectCity: 'تغيير المدينة',
    searchPlaceholder: 'ابحث عن اسم السورة، أو دعاء...',
    lightMode: 'الوضع النهاري',
    darkMode: 'الوضع الليلي',
    loadingSection: 'جاري تحميل القسم...',
    dailyVerse: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾',
    dailyVerseSource: 'سورة آل عمران — الآية ٨',
    translationUnavailableNotice: 'الترجمة غير متوفرة حالياً',
    showOriginalArabic: 'عرض النص العربي الأصلي',
    hideOriginalArabic: 'إخفاء النص الأصلي'
  },
  en: {
    appName: 'Turjuman Al-Quran',
    appSubtitle: 'Quran · Adhkar · Prayers',
    tagline: 'Turjuman Al-Quran — Your Daily Companion for Quran, Sunnah & Adhkar',
    home: 'Home',
    quran: 'Quran',
    prayer: 'Prayers',
    adhkar: 'Adhkar',
    tasbih: 'Tasbeeh',
    more: 'More',
    servicesTitle: 'Islamic Features & Services',
    qibla: 'Qibla Direction',
    qiblaDesc: 'Official Google Qibla Finder via Chrome Custom Tabs',
    feelings: 'How are you feeling?',
    feelingsDesc: '40 heart states & spiritual remedies from Quran & Sunnah',
    ruqyah: 'Ruqyah Shariah',
    ruqyahDesc: 'Authentic healing verses and prophetic supplications',
    khitma: 'Khatmah Tracker',
    khitmaDesc: 'Track your daily Quran reading plan and progress',
    reciters: 'Reciters Library',
    recitersDesc: 'Renowned world reciters with crystal clear audio',
    kids: 'Kids Encyclopedia',
    kidsDesc: 'Prophets stories, Angels, Companions, manners & quizzes',
    quiz: 'Islamic Quiz',
    quizDesc: 'Test your Islamic knowledge and create battle rooms',
    dhikrGroup: 'Collective Dhikr',
    dhikrGroupDesc: 'Million-dhikr community campaigns & live counts',
    profile: 'Profile & Settings',
    profileDesc: 'Bookmarks, favorites, fonts, language & preferences',
    myAccount: 'My Account',
    hadithEncyclopedia: 'Hadith Encyclopedia',
    hadithEncyclopediaDesc: 'Interactive Isnad chains, narrators, Takhrij & collectors',
    islamicLibrary: 'Islamic Library',
    islamicLibraryDesc: '15 scholarly categories, author cards, volumes & PDF reader',
    varieties: 'Varieties',
    varietiesDesc: 'Channels, Zakat, Al-Bayan, 100 Sunnahs, 100 Bidahs & Asma wa Sifat',
    appOwner: 'App Owner',
    appOwnerDesc: 'Sign-in portal to the App Owner Admin Dashboard',
    appOwnerActiveDesc: 'Full Admin & Control Center — Owner session active',
    quranDesc: 'Uthmani script, audio recitations & Tafsir',
    adhkarDesc: 'Morning, evening & sleep prayers with authentic sources',
    tasbihDesc: 'Smart digital beads with haptics & sound',
    nextPrayer: 'Next Prayer',
    timeRemainingPrefix: 'Time to Adhan: ',
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
    qiyam: 'Qiyam (Night)',
    ayahOfTheDay: 'Ayah & Reflection',
    reflectionPrefix: 'Reflection: ',
    allFeaturesTitle: 'All Complete Features',
    morningGreeting: 'Blessed Morning',
    eveningGreeting: 'Peaceful Evening',
    generalGreeting: 'Blessed Times with Remembrance of Allah',
    listen: 'Listen',
    selectCity: 'Change City',
    searchPlaceholder: 'Search surah, verse, or dua...',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    loadingSection: 'Loading section...',
    dailyVerse: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾',
    dailyVerseSource: 'Surah Aal-e-Imran — Verse 8',
    translationUnavailableNotice: 'Translation not yet available for this scholarly text',
    showOriginalArabic: 'Show original Arabic text',
    hideOriginalArabic: 'Hide original text'
  },
  tr: {
    appName: 'Tercümanü’l-Kur’an',
    appSubtitle: 'Kur’an · Zikirler · Vakitler',
    tagline: 'Tercümanü’l-Kur’an — Kur’an, Sünnet ve Zikirler İçin Günlük Rehberiniz',
    home: 'Ana Sayfa',
    quran: 'Kur’an',
    prayer: 'Vakitler',
    adhkar: 'Zikirler',
    tasbih: 'Tesbih',
    more: 'Diğer',
    servicesTitle: 'İslami Bölümler ve Hizmetler',
    qibla: 'Kıble Yönü',
    qiblaDesc: 'Chrome Custom Tabs ile resmi Google Kıble Bulucu',
    feelings: 'Şu An Nasıl Hissediyorsun?',
    feelingsDesc: 'Kur’an ve Sünnetten 40 kalp hâli ve manevi reçetesi',
    ruqyah: 'Şer’i Rukye',
    ruqyahDesc: 'Şifa ve huzur için sahih ayetler ve nebevi dualar',
    khitma: 'Hatim Takibi',
    khitmaDesc: 'Günlük Kur’an hatim planınız ve kaydedilen ilerleme',
    reciters: 'Kariler Kütüphanesi',
    recitersDesc: 'İslam dünyasının seçkin hafızlarından tam tilavetler',
    kids: 'Çocuk Ansiklopedisi',
    kidsDesc: 'Peygamber kıssaları, Melekler, Sahabe, edep ve yarışmalar',
    quiz: 'Dini Yarışmalar',
    quizDesc: 'İslami bilgi soruları ve etkileşimli yarışma odaları',
    dhikrGroup: 'Toplu Zikir',
    dhikrGroupDesc: 'Salavat ve istiğfar için ortak milyonluk zikir halkaları',
    profile: 'Hesabım ve Ayarlar',
    profileDesc: 'Yer imleri, favoriler, yazı tipi ve dil seçenekleri',
    myAccount: 'Hesabım',
    hadithEncyclopedia: 'Hadis Ansiklopedisi',
    hadithEncyclopediaDesc: 'Etkileşimli isnad ağacı, raviler, tahric ve hadis kitapları',
    islamicLibrary: 'Kapsamlı İslami Kütüphane',
    islamicLibraryDesc: '15 ilim dalı, müellif kartları, ciltler ve PDF okuyucu',
    varieties: 'Çeşitli Bölümler',
    varietiesDesc: 'Kanallar, Zekât, El-Beyan, 100 Sünnet, 100 Bid’at ve Esma-i Hüsna',
    appOwner: 'Uygulama Sahibi',
    appOwnerDesc: 'Uygulama Sahibi Yönetim ve Kontrol Paneline giriş',
    appOwnerActiveDesc: 'Tam Yönetim ve Kontrol Merkezi — Yönetici oturumu açık',
    quranDesc: 'Osmani hatla okuma, tefsir ve sesli tilavetler',
    adhkarDesc: 'Sahih kaynaklarıyla sabah, akşam ve uyku zikirleri',
    tasbihDesc: 'Sesli ve titreşimli akıllı dijital tesbih sayacı',
    nextPrayer: 'Sonraki Namaz',
    timeRemainingPrefix: 'Ezana kalan süre: ',
    fajr: 'İmsak / Sabah',
    sunrise: 'Güneş',
    dhuhr: 'Öğle',
    asr: 'İkindi',
    maghrib: 'Akşam',
    isha: 'Yatsı',
    qiyam: 'Teheccüd',
    ayahOfTheDay: 'Günün Ayeti ve Tefekkür',
    reflectionPrefix: 'Ayet Tefekkürü: ',
    allFeaturesTitle: 'Tüm Bölüm ve Özellikler',
    morningGreeting: 'Bereketli ve Huzurlu Sabahlar',
    eveningGreeting: 'Huzurlu ve Sakin Akşamlar',
    generalGreeting: 'Allah’ın Zikriyle Bereketli Vakitler',
    listen: 'Dinle',
    selectCity: 'Şehir Değiştir',
    searchPlaceholder: 'Sure adı, ayet veya dua ara...',
    lightMode: 'Gündüz Modu',
    darkMode: 'Gece Modu',
    loadingSection: 'Bölüm yükleniyor...',
    dailyVerse: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾',
    dailyVerseSource: 'Âl-i İmrân Suresi — 8. Ayet',
    translationUnavailableNotice: 'Bu ilmî metnin Türkçe çevirisi henüz eklenmedi',
    showOriginalArabic: 'Orijinal Arapça metni göster',
    hideOriginalArabic: 'Orijinal metni gizle'
  },
  ku: {
    appName: 'تەرجومانی قورئان',
    appSubtitle: 'قورئان · زیکرەکان · کاتەکان',
    tagline: 'تەرجومانی قورئان — هاوڕێی ڕۆژانەت بۆ قورئان و سوننەت و زیکرەکان',
    home: 'دەستپێک',
    quran: 'قورئان',
    prayer: 'کاتەکان',
    adhkar: 'زیکرەکان',
    tasbih: 'تەسبیح',
    more: 'زیاتر',
    servicesTitle: 'بەش و خزمەتگوزارییە ئیسلامییەکان',
    qibla: 'ڕووگەی قیبلە',
    qiblaDesc: 'دیاریکردنی ڕووگەی فەرمی لە ڕێگەی Google Qibla Finder',
    feelings: 'ئێستا چ هەستێکت هەیە؟',
    feelingsDesc: '٤٠ حاڵەتی دڵ و چارەسەری بە قورئان و سوننەت',
    ruqyah: 'ڕوقیەی شەرعی',
    ruqyahDesc: 'ئایەت و نزا پێغەمبەرییەکان بۆ شیفا و پاراستن',
    khitma: 'بەدواداچوونی خەتم',
    khitmaDesc: 'پلانی خەتم و تۆمارکردنی ڕۆژانەی لاپەڕەکان',
    reciters: 'کتێبخانەی قورئانخوێنان',
    recitersDesc: 'دەنگی گەورە قورئانخوێنانی جیهانی ئیسلامی',
    kids: 'ئینسکلۆپیدیای منداڵان',
    kidsDesc: 'چیرۆکی پێغەمبەران، فریشتەکان، هاوەڵان، ئاداب و پێشبڕکێ',
    quiz: 'پێشبڕکێی ئاینی',
    quizDesc: 'پرسیار و وەڵامی ڕۆشنبیری ئیسلامی',
    dhikrGroup: 'زیکری بەکۆمەڵ',
    dhikrGroupDesc: 'کەمپینە ملیۆنییەکان بۆ سڵاوات و ئیستیغفار',
    profile: 'هەژمار و ڕێکخستن',
    profileDesc: 'نیشانەکان، دڵخوازەکان، فۆنت و ڕێکخستنەکان',
    myAccount: 'هەژمارەکەم',
    hadithEncyclopedia: 'ئینسکلۆپیدیای فەرموودە',
    hadithEncyclopediaDesc: 'درەختی سەنەد و ڕێگەکان، تراجمی ڕاوییەکان و کتێبەکان',
    islamicLibrary: 'کتێبخانەی ئیسلامی',
    islamicLibraryDesc: '١٥ بەشی زانستی، کارتی زانایان، بەرگەکان و خوێنەری PDF',
    varieties: 'جۆراوجۆرەکان',
    varietiesDesc: 'کەناڵەکان، زەکات، بەیان، ١٠٠ سوننەت، ١٠٠ بیدعە و ناو و سیفەتەکانی خودا',
    appOwner: 'خاوەنی بەرنامە',
    appOwnerDesc: 'دەروازەی چوونەژوورەوە بۆ داشبۆردی بەڕێوەبردنی خاوەنی بەرنامە',
    appOwnerActiveDesc: 'داشبۆردی بەڕێوەبردن و کۆنترۆڵی گشتی — دانیشتنی خاوەن چالاکە',
    quranDesc: 'قورئانی پیرۆز بە تەفسیر و دەنگی قورئانخوێنان',
    adhkarDesc: 'زیکرەکانی بەیانیان و ئێواران و خەوتن بە سەرچاوەوە',
    tasbihDesc: 'تەسبیحی ئەلیکترۆنی زیرەک بە دەنگ و لەرزین',
    nextPrayer: 'نوێژی داهاتوو',
    timeRemainingPrefix: 'ماوە بۆ بانگ: ',
    fajr: 'بەیانی',
    sunrise: 'خۆرهەڵات',
    dhuhr: 'نیوەڕۆ',
    asr: 'عەسر',
    maghrib: 'شێوان',
    isha: 'خەوتنان',
    qiyam: 'شەونوێژ',
    ayahOfTheDay: 'ئایەتی ڕۆژ و تێڕامان',
    reflectionPrefix: 'تێڕامان لە ئایەتەکە: ',
    allFeaturesTitle: 'تەواوی تایبەتمەندییەکان',
    morningGreeting: 'بەیانیتان پڕ لە بەرەکەت',
    eveningGreeting: 'ئێوارەتان پڕ لە ئارامی',
    generalGreeting: 'کاتێکی پیرۆز بە یادی خوا',
    listen: 'گوێگرتن',
    selectCity: 'گۆڕینی شار',
    searchPlaceholder: 'گەڕان بۆ ناوی سوورەت، یان نزا...',
    lightMode: 'دۆخی ڕۆژ',
    darkMode: 'دۆخی شەو',
    loadingSection: 'بەشەکە باردەکرێت...',
    dailyVerse: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾',
    dailyVerseSource: 'سوورەتی ئالی عیمران — ئایەتی ٨',
    translationUnavailableNotice: 'وەرگێڕانی ئەم دەقە زانستییە هێشتا بەردەست نییە',
    showOriginalArabic: 'پیشاندانی دەقی عەرەبی ڕەسەن',
    hideOriginalArabic: 'شاردنەوەی دەقی ڕەسەن'
  },
  kmr: {
    appName: 'Tercumanê Quranê',
    appSubtitle: 'Quran · Zikr · Demên Nimêjê',
    tagline: 'Tercumanê Quranê — Hevalê te yê rojane ji bo Quran, Sunnet û Zikran',
    home: 'Destpêk',
    quran: 'Quran',
    prayer: 'Demên Nimêjê',
    adhkar: 'Zikr',
    tasbih: 'Tesbîh',
    more: 'Zêdetir',
    servicesTitle: 'Beş û Xizmetên Îslamî',
    qibla: 'Hêla Qîbleyê',
    qiblaDesc: 'Dîtina Qîbleyê ya fermî bi Google Qibla Finder',
    feelings: 'Tu niha çawa hîs dikî?',
    feelingsDesc: '40 rewşên dil û dermanên wan ji Quran û Sunnetê',
    ruqyah: 'Ruqyeya Şerî',
    ruqyahDesc: 'Ayet û duayên pêxemberî yên sahîh ji bo şîfa û aramiyê',
    khitma: 'Şopandina Xetmê',
    khitmaDesc: 'Plana xetma Quranê û pêşveçûna te ya rojane',
    reciters: 'Pirtûkxaneya Xwendevanan',
    recitersDesc: 'Tîlawetên tevahî yên xwendevanên navdar ên cîhana Îslamî',
    kids: 'Ansîklopediya Zarokan',
    kidsDesc: 'Çîrokên pêxemberan, Milyaket, Sehabe, edeb û pêşbazî',
    quiz: 'Pêşbaziyên Olî',
    quizDesc: 'Pirsên zanîna Îslamî û odeyên pêşbaziyê yên çalak',
    dhikrGroup: 'Zikrê Bi Kom',
    dhikrGroupDesc: 'Kampanyayên hevpar ji bo selewat û îstîxfarê',
    profile: 'Hesab û Mîheng',
    profileDesc: 'Nîşan, bijare, tîp û mîhengên zimanî',
    myAccount: 'Hesabê Min',
    hadithEncyclopedia: 'Ansîklopediya Hedîsan',
    hadithEncyclopediaDesc: 'Dara senedan, rawî, texrîc û pirtûkên hedîsan',
    islamicLibrary: 'Pirtûkxaneya Îslamî',
    islamicLibraryDesc: '15 beşên zanistî, kartên zanyaran, berg û xwendevanê PDF',
    varieties: 'Curbecur',
    varietiesDesc: 'Kanal, Zekat, El-Beyan, 100 Sunnet, 100 Bid’et û Navên Xwedê',
    appOwner: 'Xwediyê Sepanê',
    appOwnerDesc: 'Deriyê têketinê ji bo panela rêveberiyê ya xwediyê sepanê',
    appOwnerActiveDesc: 'Navenda Kontrol û Rêveberiya Giştî — Rûniştina xwedî çalak e',
    quranDesc: 'Xwendin bi xêza Osmanî, tefsîr û tîlawetên dengî',
    adhkarDesc: 'Zikrên sibehê, êvarê û razanê bi çavkaniyên sahîh',
    tasbihDesc: 'Jimêrka tesbîhê ya jîr bi deng û lerzînê',
    nextPrayer: 'Nimêja Bê',
    timeRemainingPrefix: 'Dema mayî ji bo bangê: ',
    fajr: 'Fecr / Sibeh',
    sunrise: 'Hilatina Rojê',
    dhuhr: 'Nîvro',
    asr: 'Esr / Berêvar',
    maghrib: 'Mexrib / Êvar',
    isha: 'Eşa / Şev',
    qiyam: 'Nimêja Şevê',
    ayahOfTheDay: 'Ayeta Rojê û Raman',
    reflectionPrefix: 'Raman li ser ayetê: ',
    allFeaturesTitle: 'Hemû Beş û Taybetmendî',
    morningGreeting: 'Sibeha we bi xêr û bereket be',
    eveningGreeting: 'Êvara we bi aramî û hêminî be',
    generalGreeting: 'Demên we bi zikrê Xwedê xweş bin',
    listen: 'Guhdarî bike',
    selectCity: 'Bajar Biguherîne',
    searchPlaceholder: 'Li navê sûreyê, ayetê an duayê bigere...',
    lightMode: 'Moda Rojê',
    darkMode: 'Moda Şevê',
    loadingSection: 'Beş tê barkirin...',
    dailyVerse: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾',
    dailyVerseSource: 'Sûreya Al-î Îmran — Ayeta 8',
    translationUnavailableNotice: 'Wergera vê nivîsa zanistî hê ne berdest e',
    showOriginalArabic: 'Nivîsa Erebî ya resen nîşan bide',
    hideOriginalArabic: 'Nivîsa resen veşêre'
  }
};
