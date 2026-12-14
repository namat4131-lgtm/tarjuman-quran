import { Language, getLanguageDir, isRtlLanguage } from './i18n';
import { AsmaSectionId } from '../data/asmaWaSifatTypes';

export function formatAsmaNumber(num: number | string, lang: Language): string {
  const s = String(num);
  if (lang === 'en' || lang === 'tr') {
    return s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  }
  return s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[parseInt(d, 10)]);
}

export interface AsmaTranslations {
  heroTitle: string;
  heroAyah: string;
  heroDesc: string;
  adminBtn: string;
  metricNames: string;
  metricIthbat: string;
  metricNafiy: string;
  metricRules: string;
  metricScholars: string;
  metricFavorites: string;
  searchPlaceholder: string;
  searchSummaryPrefix: string;
  searchSummaryEntries: string;
  searchSummaryScholars: string;
  searchSummaryShubuhat: string;
  noResultsFound: string;
  backToList: string;
  backToOverview: string;
  backToScholars: string;
  backToShubuhat: string;
  copyText: string;
  copyFullSuccess: string;
  copyEvidence: string;
  copyEvidenceSuccess: string;
  inFavorites: string;
  addToFavorites: string;
  viewDetails: string;
  viewWorks: string;
  scholarsPreviewTitle: string;
  scholarsPreviewDesc: string;
  viewAll14Scholars: string;
  sectionPrefix: string;
  sourcesDoc: string;
  filterAll: string;
  onlyFavorites: string;
}

export const ASMA_I18N: Record<Language, AsmaTranslations> = {
  ar: {
    heroTitle: 'موسوعة أسماء الله الحسنى وصفاته العُلى',
    heroAyah: '﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾',
    heroDesc: 'موسوعة علمية موثقة وفق منهج أهل السنة والجماعة: إثبات ما أثبته الله لنفسه أو أثبته له رسوله ﷺ، وتنزيه الله عما نفاه عن نفسه، من غير تحريف ولا تعطيل، ومن غير تكييف ولا تمثيل.',
    adminBtn: 'لوحة إدارة المحتوى',
    metricNames: 'اسماً ثابتاً',
    metricIthbat: 'صفة إثبات موثقة',
    metricNafiy: 'أصل تنزيه ونفي',
    metricRules: 'قواعد أصولية',
    metricScholars: 'عالماً وإماماً محققاً',
    metricFavorites: 'في المفضلة',
    searchPlaceholder: 'ابحث في أسماء الله، الصفات، القواعد، الشبهات، أو أقوال العلماء الـ ١٤...',
    searchSummaryPrefix: 'نتائج البحث الشامل:',
    searchSummaryEntries: 'اسم وصفة وقاعدة',
    searchSummaryScholars: 'عالم',
    searchSummaryShubuhat: 'رد على شبهة',
    noResultsFound: 'لم يتم العثور على نتائج مطابقة لعبارة البحث.',
    backToList: 'الرجوع إلى القائمة',
    backToOverview: 'العودة للرئيسية',
    backToScholars: 'الرجوع إلى قائمة العلماء',
    backToShubuhat: 'الرجوع إلى الشبهات',
    copyText: 'نسخ النص',
    copyFullSuccess: 'تم نسخ النص الكامل بنجاح',
    copyEvidence: 'نسخ الأدلة',
    copyEvidenceSuccess: 'تم نسخ الأدلة الشرعية بنجاح',
    inFavorites: 'في المفضلة',
    addToFavorites: 'إضافة للمفضلة',
    viewDetails: 'عرض المعلومات ←',
    viewWorks: 'عرض المؤلفات ←',
    scholarsPreviewTitle: 'العلماء المعتمدون في الشرح والنقل (١٤ إماماً وعالماً)',
    scholarsPreviewDesc: 'اضغط على بطاقة أي عالم لعرض مؤلفاته في باب الأسماء والصفات والنقول الموثقة من كتبه',
    viewAll14Scholars: 'عرض جميع العلماء الـ ١٤ ←',
    sectionPrefix: 'القسم',
    sourcesDoc: 'توثيق المراجع والمصادر',
    filterAll: 'الكل',
    onlyFavorites: 'المفضلة فقط'
  },
  en: {
    heroTitle: 'Encyclopedia of the Names & Attributes of Allah',
    heroAyah: '﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾',
    heroDesc: 'Documented scholarly encyclopedia following the methodology of Ahl us-Sunnah wal-Jama\'ah: affirming what Allah affirmed for Himself or what His Messenger ﷺ affirmed for Him, and exalting Allah above all deficiency, without distortion, denial, inquiry into modality, or resemblance.',
    adminBtn: 'Content Admin Panel',
    metricNames: 'affirmed names',
    metricIthbat: 'documented attributes',
    metricNafiy: 'negated principles (tanzih)',
    metricRules: 'foundational principles',
    metricScholars: 'verified classical imams',
    metricFavorites: 'in favorites',
    searchPlaceholder: 'Search Allah\'s names, attributes, principles, refutations, or scholars...',
    searchSummaryPrefix: 'Comprehensive Search Results:',
    searchSummaryEntries: 'names, attributes & principles',
    searchSummaryScholars: 'scholars',
    searchSummaryShubuhat: 'refutations',
    noResultsFound: 'No results found matching your search term.',
    backToList: 'Back to List',
    backToOverview: 'Back to Overview',
    backToScholars: 'Back to Scholars List',
    backToShubuhat: 'Back to Refutations',
    copyText: 'Copy Text',
    copyFullSuccess: 'Full text copied successfully',
    copyEvidence: 'Copy Evidence',
    copyEvidenceSuccess: 'Scriptural evidence copied successfully',
    inFavorites: 'In Favorites',
    addToFavorites: 'Add to Favorites',
    viewDetails: 'View Details →',
    viewWorks: 'View Works →',
    scholarsPreviewTitle: 'Authoritative Scholars in Explanation & Transmission (14 Imams & Scholars)',
    scholarsPreviewDesc: 'Select any scholar to view their seminal works and documented quotes on Names & Attributes',
    viewAll14Scholars: 'View all 14 scholars →',
    sectionPrefix: 'Section',
    sourcesDoc: 'References & Citations',
    filterAll: 'All',
    onlyFavorites: 'Favorites Only'
  },
  tr: {
    heroTitle: 'Esmâ-i Hüsnâ ve Yüce Sıfatlar Ansiklopedisi',
    heroAyah: '﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾',
    heroDesc: 'Ehl-i Sünnet vel-Cemaat metoduna göre belgelenmiş ilmî ansiklopedi: Allah’ın kendisi için veya Resûlü’nün ﷺ O’nun için ispat ettiğini tahrifsiz ve ta’tilsiz, tekyifsiz ve temsilsiz ispat etmek; nefyettiğini tenzih etmek.',
    adminBtn: 'İçerik Yönetim Paneli',
    metricNames: 'sabit isim',
    metricIthbat: 'belgeli sübûtî sıfat',
    metricNafiy: 'tenzih ve menfî esas',
    metricRules: 'temel usul kaidesi',
    metricScholars: 'muhakkik âlim ve imam',
    metricFavorites: 'favorilerde',
    searchPlaceholder: 'Allah\'ın isimleri, sıfatları, kaideleri, şüpheleri veya âlimlerde ara...',
    searchSummaryPrefix: 'Kapsamlı Arama Sonuçları:',
    searchSummaryEntries: 'isim, sıfat ve kaide',
    searchSummaryScholars: 'âlim',
    searchSummaryShubuhat: 'şüphe cevabı',
    noResultsFound: 'Arama ifadenizle eşleşen sonuç bulunamadı.',
    backToList: 'Listeye Geri Dön',
    backToOverview: 'Genel Bakışa Dön',
    backToScholars: 'Âlimler Listesine Dön',
    backToShubuhat: 'Şüphelere Geri Dön',
    copyText: 'Metni Kopyala',
    copyFullSuccess: 'Tam metin başarıyla kopyalandı',
    copyEvidence: 'Delilleri Kopyala',
    copyEvidenceSuccess: 'Şer’î deliller başarıyla kopyalandı',
    inFavorites: 'Favorilerde',
    addToFavorites: 'Favorilere Ekle',
    viewDetails: 'Detayları Gör →',
    viewWorks: 'Eserleri Gör →',
    scholarsPreviewTitle: 'Şerh ve Nakilde İtimat Edilen Âlimler (14 İmam ve Âlim)',
    scholarsPreviewDesc: 'Esmâ ve Sıfat konusundaki eserlerini ve kitaplarından nakilleri görmek için bir âlim seçin',
    viewAll14Scholars: '14 âlimin tümünü gör →',
    sectionPrefix: 'Bölüm',
    sourcesDoc: 'Kaynaklar ve Atıflar',
    filterAll: 'Tümü',
    onlyFavorites: 'Yalnızca Favoriler'
  },
  ku: {
    heroTitle: 'ئینسکلۆپیدیای ناوە جوانەکانی خودا و سیفەتە بەرزەکانی',
    heroAyah: '﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾',
    heroDesc: 'ئینسکلۆپیدیایەکی زانستیی بەڵگەدار لەسەر ڕێبازی ئەهلی سوننە و جەماعەت: سەلماندنی ئەوەی خودا بۆ خۆی یان پێغەمبەرەکەی ﷺ بۆی سەلماندووە، و بێبەری کردنی خودا لەوەی لە خۆی دوورخستۆتەوە، بەبێ شێواندن، لەکارخستن، چۆنیەتی دیاریکردن یان چواندن.',
    adminBtn: 'داشبۆردی بەڕێوەبردنی ناوەڕۆک',
    metricNames: 'ناوی چەسپاو',
    metricIthbat: 'سیفەتی سەلمێنراوی بەڵگەدار',
    metricNafiy: 'ئەسڵی تەنزیهـ و نەفی',
    metricRules: 'ڕێسای بنچینەیی',
    metricScholars: 'زانایان و پێشەوایانی لێکۆڵەر',
    metricFavorites: 'لە دڵخوازەکان',
    searchPlaceholder: 'گەڕان لە ناوەکانی خودا، سیفەتەکان، ڕێساکان، گومانەکان، یان وتەی زانایان...',
    searchSummaryPrefix: 'ئەنجامەکانی گەڕانی گشتی:',
    searchSummaryEntries: 'ناو، سیفەت و ڕێسا',
    searchSummaryScholars: 'زانا',
    searchSummaryShubuhat: 'وەڵامی گومان',
    noResultsFound: 'هیچ ئەنجامێک نەدۆزرایەوە کە هاوتای گەڕانەکەت بێت.',
    backToList: 'گەڕانەوە بۆ لیست',
    backToOverview: 'گەڕانەوە بۆ سەرەتا',
    backToScholars: 'گەڕانەوە بۆ لیستی زانایان',
    backToShubuhat: 'گەڕانەوە بۆ گومانەکان',
    copyText: 'کۆپیکردنی دەق',
    copyFullSuccess: 'دەقی تەواو بە سەرکەوتوویی کۆپیکرا',
    copyEvidence: 'کۆپیکردنی بەڵگەکان',
    copyEvidenceSuccess: 'بەڵگە شەرعییەکان بە سەرکەوتوویی کۆپیکران',
    inFavorites: 'لە دڵخوازەکان',
    addToFavorites: 'زیادکردن بۆ دڵخوازەکان',
    viewDetails: 'بینینی زانیاری ←',
    viewWorks: 'بینینی بەرهەمەکان ←',
    scholarsPreviewTitle: 'زانایانی باوەڕپێکراو لە شیکردنەوە و گێڕانەوە (١٤ پێشەوا و زانا)',
    scholarsPreviewDesc: 'کلیک لە کارتی هەر زانایەک بکە بۆ بینینی دانراوەکانی لەسەر ناو و سیفەتەکان و وتە بەڵگەدارەکانی',
    viewAll14Scholars: 'بینینی هەموو ١٤ زاناکە ←',
    sectionPrefix: 'بەشی',
    sourcesDoc: 'سەرچاوە و بەڵگەنامەکان',
    filterAll: 'هەموو',
    onlyFavorites: 'تەنها دڵخوازەکان'
  }
};

export const SECTION_LOCALIZATION: Record<
  AsmaSectionId,
  Record<Language, { title: string; shortDesc: string }>
> = {
  names: {
    ar: {
      title: 'أسماء الله الحسنى',
      shortDesc: 'الأسماء الثابتة في القرآن والسنة الصحيحة، معانيها وأدلتها وشروح الأئمة وآثارها الإيمانية'
    },
    en: {
      title: 'Names of Allah (Al-Asma Al-Husna)',
      shortDesc: 'Affirmed names established in Quran and authentic Sunnah, meanings, proofs, explanations, and spiritual impacts'
    },
    tr: {
      title: 'Esmâ-i Hüsnâ (Allah’ın Güzel İsimleri)',
      shortDesc: 'Kur’an ve sahih Sünnette sabit isimler, anlamları, delilleri, âlimlerin şerhleri ve imânî tesirleri'
    },
    ku: {
      title: 'ناوە جوانەکانی خودا (ئەسماولحوسنا)',
      shortDesc: 'ناوە چەسپاوەکان لە قورئان و سوننەتی ڕاست، واتا، بەڵگەکان، شیکردنەوەی پێشەوایان و کاریگەرییە ئیمانییەکانیان'
    }
  },
  dhatiyyah: {
    ar: {
      title: 'الصفات الذاتية',
      shortDesc: 'الصفات الثابتة لله تعالى التي لا تنفك عن ذاته كالعلم والقدرة والسمع والبصر والعلو والحياة'
    },
    en: {
      title: 'Intrinsic Attributes (Sifat Dhatiyyah)',
      shortDesc: 'Everlasting attributes inseparable from Allah’s Divine Essence such as Knowledge, Power, Hearing, Sight, and Life'
    },
    tr: {
      title: 'Zâtî Sıfatlar',
      shortDesc: 'Allah Teâlâ’nın zâtından ayrılmayan İlim, Kudret, Sem’, Basar, Ulüvv ve Hayat gibi subûtî sıfatlar'
    },
    ku: {
      title: 'سیفەتە زاتییەکان',
      shortDesc: 'ئەو سیفەتانەی لە زاتی پیرۆزی خودا جیا نابنەوە وەک زانست، دەسەڵات، بیستن، بینین و ژیان'
    }
  },
  filiyyah: {
    ar: {
      title: 'الصفات الفعلية',
      shortDesc: 'الصفات المتعلقة بمشيئة الله وحكمته كالاستواء والكلام والنزول والمجيء والرحمة والمحبة'
    },
    en: {
      title: 'Action Attributes (Sifat Filiyyah)',
      shortDesc: 'Attributes tied to Allah’s Will and Wisdom, such as Ascending (Istiwa), Speech, Descent, Mercy, and Love'
    },
    tr: {
      title: 'Fiilî Sıfatlar',
      shortDesc: 'Allah’ın irade ve hikmetine bağlı İstivâ, Kelâm, Nüzûl, Rahmet ve Muhabbet gibi sıfatlar'
    },
    ku: {
      title: 'سیفەتە کردارییەکان',
      shortDesc: 'ئەو سیفەتانەی پەیوەستن بە ویست و دانایی خوداوە وەک ئیستیوا، قسەکردن، بەزەیی و خۆشەویستی'
    }
  },
  khabariyyah: {
    ar: {
      title: 'الصفات الخبرية',
      shortDesc: 'الصفات الثابتة بالخبر الصادق كالوجه واليدين والعينين وفق منهج الإثبات بلا تمثيل'
    },
    en: {
      title: 'Reported Attributes (Sifat Khabariyyah)',
      shortDesc: 'Attributes established via authentic revelation (Face, Hands) affirmed without resemblance or modality'
    },
    tr: {
      title: 'Haberî Sıfatlar',
      shortDesc: 'Vahiy ile sabit olan Veçh, Yedeyn gibi sıfatlar, teşbihsiz ve temsilsiz ispat esasına göre'
    },
    ku: {
      title: 'سیفەتە هەواڵییەکان',
      shortDesc: 'ئەو سیفەتانەی بە بەڵگەی دەقی ڕاست چەسپاون وەک دەموچاو و دەستەکان، بەبێ چواندن یان شێواندن'
    }
  },
  ithbat: {
    ar: {
      title: 'صفات الإثبات',
      shortDesc: 'جمع شامل لما أثبته الله لنفسه في كتابه وما أثبته له رسوله ﷺ مصنّفاً حسب الدليل'
    },
    en: {
      title: 'Affirmative Attributes',
      shortDesc: 'Comprehensive compendium of attributes affirmed in the Quran and authentic prophetic Sunnah'
    },
    tr: {
      title: 'Sübûtî / İspat Sıfatları',
      shortDesc: 'Allah’ın kendisi ve Resûlü’nün ﷺ O’nun için ispat ettiği sıfatların delillerine göre derlenmesi'
    },
    ku: {
      title: 'سیفەتە سەلمێنراوەکان',
      shortDesc: 'کۆکراوەی گشتگیری ئەوەی خودا بۆ خۆی و پێغەمبەرەکەی ﷺ بۆی سەلماندووە بەپێی بەڵگەکان'
    }
  },
  nafiy: {
    ar: {
      title: 'ما نفاه الله عن نفسه',
      shortDesc: 'تنزيه الله تعالى عن كل نقص مع بيان أن كل نفي في باب الصفات يتضمن إثبات كمال الضد'
    },
    en: {
      title: 'Negated Defects (Tanzih)',
      shortDesc: 'Exalting Allah above deficiency, affirming that every negation implies the perfection of its opposite'
    },
    tr: {
      title: 'Allah’ın Nefyettiği Kusurlar (Tenzih)',
      shortDesc: 'Allah’ın her türlü noksanlıktan tenzihi; her nefiy kemâl zıddının ispatını içerir'
    },
    ku: {
      title: 'ئەوەی خودا لە خۆی نەفیکردووە (تەنزیهـ)',
      shortDesc: 'پاكڕاگرتنی خودا لە هەموو کەمکوڕییەک، چونکە هەر نەفییەک سەلماندنی تەواوی پێچەوانەکەیەتی'
    }
  },
  rules: {
    ar: {
      title: 'قواعد وأصول الأسماء والصفات',
      shortDesc: 'الضوابط الذهبية لمنهج أهل السنة والجماعة: التوقيف والتنزيه وبلا تحريف ولا تكييف'
    },
    en: {
      title: 'Foundational Principles of Creed',
      shortDesc: 'Golden axioms of Ahl us-Sunnah: textual grounding, transcendence, without distortion or modal inquiry'
    },
    tr: {
      title: 'Esmâ ve Sıfat Kaideleri',
      shortDesc: 'Ehl-i Sünnet’in altın kuralları: Tevkîf, tenzih, tahrifsiz ve tekyifsiz teslimiyet'
    },
    ku: {
      title: 'ڕێسا و بنەماکانی ناو و سیفەتەکان',
      shortDesc: 'ڕێسا زێڕینەکانی ڕێبازی ئەهلی سوننە: تەوقیف و تەنزیهـ، بەبێ دەستکاری و چۆنیەتی دانان'
    }
  },
  scholars: {
    ar: {
      title: 'أقوال أئمة أهل السنة والجماعة',
      shortDesc: 'بطاقات ١٤ إماماً وعالماً محققاً، مؤلفاتهم في الأسماء والصفات والنقول الموثقة من كتبهم'
    },
    en: {
      title: 'Teachings of Verified Sunnah Imams',
      shortDesc: 'Profiles of 14 authoritative classical imams, their seminal works and documented quotes'
    },
    tr: {
      title: 'Ehl-i Sünnet İmamlarının Beyanları',
      shortDesc: '14 muhakkik imamın kartları, Esmâ ve Sıfat üzerine eserleri ve kitaplarından nakiller'
    },
    ku: {
      title: 'وتەی پێشەوایانی ئەهلی سوننە و جەماعەت',
      shortDesc: 'کارتی ١٤ پێشەوا و زانای لێکۆڵەر، بەرهەمەکانیان و وتە بەڵگەدارەکانیان لە کتێبەکانیانەوە'
    }
  },
  shubuhat: {
    ar: {
      title: 'الرد على الشبهات',
      shortDesc: 'أجوبة علمية رصينة من الكتاب والسنة وكلام المحققين على أبرز الشبهات في باب الصفات'
    },
    en: {
      title: 'Refutation of Doubts & Misconceptions',
      shortDesc: 'Rigorous scholarly answers from Quran, Sunnah, and verified classical imams to common misconceptions'
    },
    tr: {
      title: 'Şüphelere İlmi Cevaplar',
      shortDesc: 'Sıfatlar babında öne sürülen şüphelere Kitap, Sünnet ve muhakkik âlimlerin sözleriyle ilmî cevaplar'
    },
    ku: {
      title: 'وەڵامدانەوەی گومانەکان',
      shortDesc: 'وەڵامی زانستیی بەهێز لە قورئان و سوننەت و وتەی لێکۆڵەران بۆ دیارترین گومانەکان'
    }
  }
};

export const ADMIN_PANEL_I18N = {
  ar: {
    title: 'لوحة إدارة وتوثيق محتوى الموسوعة',
    desc: 'إضافة وتعديل الأسماء والصفات والأدلة ونقول العلماء · مراجعة صحة الأحاديث وحقوق النشر · منع التكرار',
    addNew: 'إضافة اسم أو صفة جديدة',
    published: 'موثقة وجاهزة للنشر',
    draft: 'قيد الإعداد',
    sciReview: 'قيد المراجعة العلمية',
    copyReview: 'قيد مراجعة حقوق النشر',
    incomplete: 'غير مكتملة',
    tabEntries: 'سجل المواد وحالات التوثيق',
    tabEditor: 'محرر وتوثيق مادة جديدة',
    tabScholars: 'إدارة نقول ومؤلفات العلماء (١٤)',
    returnToEncyclopedia: 'العودة إلى الموسوعة'
  },
  en: {
    title: 'Encyclopedia Content Management & Documentation',
    desc: 'Add and edit names, attributes, proofs, and scholar quotes · Verify Hadith authenticity and copyright · Prevent duplicates',
    addNew: 'Add New Name or Attribute',
    published: 'Documented & Published',
    draft: 'Draft',
    sciReview: 'Scientific Review',
    copyReview: 'Copyright Review',
    incomplete: 'Incomplete',
    tabEntries: 'Entries Registry & Status',
    tabEditor: 'Entry Editor & Verifier',
    tabScholars: 'Scholars Quotes & Works (14)',
    returnToEncyclopedia: 'Return to Encyclopedia'
  },
  tr: {
    title: 'Ansiklopedi İçerik Yönetimi ve Belgelendirme',
    desc: 'İsim, sıfat, delil ve âlim nakilleri ekleme ve düzenleme · Hadis sıhhati ve telif hakları denetimi · Tekrarı önleme',
    addNew: 'Yeni İsim veya Sıfat Ekle',
    published: 'Belgelenmiş ve Yayında',
    draft: 'Taslak',
    sciReview: 'İlmî İnceleme',
    copyReview: 'Telif Hakkı İncelemesi',
    incomplete: 'Eksik',
    tabEntries: 'Kayıtlar ve Durum Sicili',
    tabEditor: 'Yeni Madde Editörü',
    tabScholars: 'Âlim Nakilleri ve Eserleri (14)',
    returnToEncyclopedia: 'Ansiklopediye Geri Dön'
  },
  ku: {
    title: 'داشبۆردی بەڕێوەبردن و بەڵگەنامەکردنی ئینسکلۆپیدیا',
    desc: 'زیادکردن و دەستکاریکردنی ناو و سیفەتەکان و وتەی زانایان · پشتڕاستکردنەوەی فەرموودەکان و مافی لەبەرگرتنەوە',
    addNew: 'زیادکردنی ناو یان سیفەتی نوێ',
    published: 'بەڵگەدار و بڵاوکراوە',
    draft: 'لە ئامادەکردندا',
    sciReview: 'لە پێداچوونەوەی زانستی',
    copyReview: 'لە پێداچوونەوەی مافی چاپ',
    incomplete: 'تەواونەکراو',
    tabEntries: 'تۆماری بابەتەکان و دۆخیان',
    tabEditor: 'دەستکاریکەری بابەتی نوێ',
    tabScholars: 'بەڕێوەبردنی وتە و کتێبی زانایان (١٤)',
    returnToEncyclopedia: 'گەڕانەوە بۆ ئینسکلۆپیدیا'
  }
};
