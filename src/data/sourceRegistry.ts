import type { Language } from '../utils/i18n';

export type SourceRegistryStatus =
  | 'active-local'
  | 'active-open-api'
  | 'registered-not-bundled';

export interface VerifiedSourceRegistryItem {
  id: string;
  nameAr: string;
  url: string;
  license: string;
  attributionAr: string;
  status: SourceRegistryStatus;
  statusLabelAr: string;
  scopeAr: string;
  noteAr?: string;
}

export interface LocalizedSourceRegistryItem {
  id: string;
  name: string;
  url: string;
  license: string;
  attribution: string;
  status: SourceRegistryStatus;
  statusLabel: string;
  scope: string;
  note?: string;
}

export const PERSONAL_FATWA_DISCLAIMER_AR =
  'تنبيه مهم: هذه معلومات علمية عامة موثّقة بالمصادر المتاحة، وليست فتوى شرعية لحالتك الخاصة؛ يُرجى الرجوع إلى عالم مؤهل أو جهة إفتاء موثوقة تطلع على تفاصيل حالتك.';

export const PERSONAL_FATWA_DISCLAIMER_BY_LANG: Record<Language, string> = {
  ar: PERSONAL_FATWA_DISCLAIMER_AR,
  en: 'Important Notice: This is general scholarly information grounded in available sources and is NOT a formal fatwa for your personal situation; please consult a qualified scholar or recognized fatwa authority who can review your specific case.',
  tr: 'Önemli Uyarı: Bu bilgiler mevcut kaynaklara dayanan genel ilmî malumattır ve kişisel durumunuz için şer’î bir fetva yerine geçmez; özel durumunuzu inceleyebilecek yetkin bir âlime veya güvenilir fetva merciine başvurunuz.',
  ku: 'ئاگاداری گرنگ: ئەمە زانیارییەکی زانستیی گشتییە و پشتی بە سەرچاوە بەردەستەکان بەستووە و فەتوای شەرعی نییە بۆ حاڵەتە تایبەتەکەت؛ تکایە بگەڕێوە بۆ زانایەکی شارەزا یان لایەنێکی فەتوای باوەڕپێکراو کە ئاگاداری وردەکارییەکانی حاڵەتەکەت بێت.',
};

export const NOT_FOUND_IN_APPROVED_SOURCES_AR =
  'لم أجد ذلك في المصادر المعتمدة المتاحة هنا.';

export const NOT_FOUND_IN_APPROVED_SOURCES_BY_LANG: Record<Language, string> = {
  ar: NOT_FOUND_IN_APPROVED_SOURCES_AR,
  en: 'This was not found in the verified sources available here.',
  tr: 'Bu bilgi burada mevcut doğrulanmış kaynaklarda bulunamadı.',
  ku: 'ئەمە لە سەرچاوە باوەڕپێکراوە بەردەستەکانی ئێرەدا نەدۆزرایەوە.',
};

export const TANZIL_ATTRIBUTION_AR =
  'نص القرآن الكريم من مشروع تنزيل (Tanzil.net) بموجب رخصة Creative Commons Attribution 3.0 (CC BY 3.0).';

export const TANZIL_ATTRIBUTION_BY_LANG: Record<Language, string> = {
  ar: TANZIL_ATTRIBUTION_AR,
  en: 'Noble Quran text from Tanzil Project (Tanzil.net) under Creative Commons Attribution 3.0 (CC BY 3.0).',
  tr: 'Kur’an-ı Kerim metni Tanzil Projesi’nden (Tanzil.net) Creative Commons Attribution 3.0 (CC BY 3.0) lisansıyla alınmıştır.',
  ku: 'دەقی قورئانی پیرۆز لە پرۆژەی تەنزیلەوە (Tanzil.net) بەپێی مۆڵەتی Creative Commons Attribution 3.0 (CC BY 3.0).',
};

export const SANADSET_ATTRIBUTION_AR =
  'مجموعة Sanadset لأسانيد ومتون الحديث (Mendeley Data / Data in Brief) بموجب رخصة Creative Commons Attribution 4.0 (CC BY 4.0).';

export function getPersonalFatwaDisclaimer(language: Language = 'ar'): string {
  return PERSONAL_FATWA_DISCLAIMER_BY_LANG[language] || PERSONAL_FATWA_DISCLAIMER_AR;
}

export function getNotFoundMessage(language: Language = 'ar'): string {
  return NOT_FOUND_IN_APPROVED_SOURCES_BY_LANG[language] || NOT_FOUND_IN_APPROVED_SOURCES_AR;
}

export function getTanzilAttribution(language: Language = 'ar'): string {
  return TANZIL_ATTRIBUTION_BY_LANG[language] || TANZIL_ATTRIBUTION_AR;
}

export const VERIFIED_SOURCE_REGISTRY: readonly VerifiedSourceRegistryItem[] = [
  {
    id: 'local-islamic-library',
    nameAr: 'المكتبة الإسلامية المحلية — تطبيق ترجمان القرآن (571 كتاباً)',
    url: '/?view=islamic-library',
    license: 'فهرس داخلي موثّق للتطبيق',
    attributionAr: 'فهرس المكتبة الإسلامية في تطبيق ترجمان القرآن (بعنوان الكتاب والمؤلف ورابط بطاقته).',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً (أولوية أولى)',
    scopeAr: '571 كتاباً إسلامياً بعناوينها ومؤلفيها وتصنيفاتها وملخصاتها وعناوينها البديلة وروابط بطاقاتها.'
  },
  {
    id: 'local-hadith-encyclopedia',
    nameAr: 'موسوعة الحديث النبوي المحلية (AhmedBaset/hadith-json)',
    url: 'https://github.com/AhmedBaset/hadith-json',
    license: 'رخصة مفتوحة المصدر (MIT / Open Source)',
    attributionAr: 'نصوص الأحاديث مفهرسة محلياً من مشروع AhmedBaset/hadith-json المفتوح المصدر مع ذكر الكتاب والرقم والدرجة المسجلة فقط.',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً (أولوية أولى)',
    scopeAr: 'مجموعات الحديث المفهرسة داخل التطبيق (الصحيحان، السنن، المسانيد، الأربعون النووية، رياض الصالحين وغيرها).'
  },
  {
    id: 'tanzil-quran',
    nameAr: 'مشروع تنزيل للقرآن الكريم (Tanzil Project)',
    url: 'https://tanzil.net',
    license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
    attributionAr: TANZIL_ATTRIBUTION_AR,
    status: 'active-open-api',
    statusLabelAr: 'مفعّل مع الإسناد الصريح',
    scopeAr: 'نص القرآن الكريم بالرسم العثماني والمبسط مع رقم السورة ورقم الآية ورابط الآية المباشر على Tanzil.'
  },
  {
    id: 'local-bayan-qa',
    nameAr: 'قاعدة مسائل البيان الموثّقة (ترجمان القرآن)',
    url: '/?view=channels',
    license: 'محتوى محلي مراجع داخل التطبيق',
    attributionAr: 'مسائل البيان الموثّقة المراجعة داخل تطبيق ترجمان القرآن.',
    status: 'active-local',
    statusLabelAr: 'مفعّل محلياً',
    scopeAr: 'مسائل عقدية وفقهية وحديثية وتفسيرية وأسرية مراجعة مسبقاً.'
  },
  {
    id: 'sanadset-cc-by',
    nameAr: 'مجموعة Sanadset لأسانيد ومتون الحديث',
    url: 'https://doi.org/10.17632/5t9639434n',
    license: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
    attributionAr: SANADSET_ATTRIBUTION_AR,
    status: 'registered-not-bundled',
    statusLabelAr: 'مسجّل الترخيص (غير مدمج محلياً بعد)',
    scopeAr: 'مجموعة بحثية مفتوحة الترخيص لأسانيد ومتون الحديث النبوي.',
    noteAr:
      'تم التحقق من رخصتها المفتوحة (CC BY 4.0)، ولكن حزمة البيانات الخام الكبيرة (>100MB على Mendeley Data) غير مدمجة محلياً حالياً، لذا لا تُنسب إليها أي نتائج أو درجات إلا بعد استيرادها فعلياً.'
  },
  {
    id: 'foundation-binothaimeen',
    nameAr: 'مؤسسة الشيخ محمد بن صالح العثيمين الخيرية (الدروس والفتاوى المجانية)',
    url: 'https://foundation.binothaimeen.net',
    license: 'روابط رسمية مجانية للتوجيه والإحالة المباشرة',
    attributionAr:
      'مؤسسة الشيخ محمد بن صالح العثيمين الخيرية — روابط رسمية مجانية للدروس والفتاوى المعتمدة دون نسخ محتوى أو متجر مدفوع.',
    status: 'active-open-api',
    statusLabelAr: 'رابط خارجي رسمي مجاني',
    scopeAr:
      'الدروس العلمية والفتاوى الصوتية والمفرغة المتاحة مجاناً عبر البوابة الرسمية لمؤسسة الشيخ رحمه الله.',
    noteAr:
      'روابط رسمية مجانية فقط دون أي روابط لمتجر مدفوع أو محتوى بمقابل، ودون كشط أو نسخ للمحتوى.'
  }
];

const LOCALIZED_SOURCE_REGISTRY_MAP: Record<Exclude<Language, 'ar'>, readonly LocalizedSourceRegistryItem[]> = {
  en: [
    {
      id: 'local-islamic-library',
      name: 'Local Islamic Library — Turjuman Al-Quran (571 Books)',
      url: '/?view=islamic-library',
      license: 'Verified Internal App Catalog',
      attribution: 'Islamic Library catalog inside Turjuman Al-Quran (book title, author, and in-app card link).',
      status: 'active-local',
      statusLabel: 'Active Locally (Top Priority)',
      scope: '571 classical and scholarly Islamic books with titles, authors, categories, summaries, aliases, and card links.',
    },
    {
      id: 'local-hadith-encyclopedia',
      name: 'Local Prophetic Hadith Encyclopedia (AhmedBaset/hadith-json)',
      url: 'https://github.com/AhmedBaset/hadith-json',
      license: 'Open Source License (MIT)',
      attribution: 'Hadith texts indexed locally from open-source AhmedBaset/hadith-json citing only recorded book, number, and grade.',
      status: 'active-local',
      statusLabel: 'Active Locally (Top Priority)',
      scope: 'Indexed Hadith collections in the app (Sahihayn, Sunan, Musnads, Forty Nawawi, Riyad as-Salihin, and more).',
    },
    {
      id: 'tanzil-quran',
      name: 'Tanzil Noble Quran Project',
      url: 'https://tanzil.net',
      license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
      attribution: TANZIL_ATTRIBUTION_BY_LANG.en,
      status: 'active-open-api',
      statusLabel: 'Active with Explicit Attribution',
      scope: 'Noble Quran text in Uthmani and simple scripts with Surah number, Ayah number, and direct Tanzil verse link.',
    },
    {
      id: 'local-bayan-qa',
      name: 'Verified Al-Bayan Q&A Bank (Turjuman Al-Quran)',
      url: '/?view=channels',
      license: 'Reviewed Local In-App Content',
      attribution: 'Pre-reviewed Al-Bayan scholarly topics inside Turjuman Al-Quran.',
      status: 'active-local',
      statusLabel: 'Active Locally',
      scope: 'Pre-reviewed creed, jurisprudence, Hadith, Tafsir, and family topics.',
    },
    {
      id: 'sanadset-cc-by',
      name: 'Sanadset Hadith Isnad & Matn Dataset',
      url: 'https://doi.org/10.17632/5t9639434n',
      license: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
      attribution: 'Sanadset Hadith Isnad and Matn dataset (Mendeley Data / Data in Brief) under CC BY 4.0.',
      status: 'registered-not-bundled',
      statusLabel: 'License Registered (Not Bundled Locally Yet)',
      scope: 'Open-licensed scholarly dataset of Prophetic Hadith chains and texts.',
      note: 'Its open license (CC BY 4.0) is verified, but the large raw dataset (>100MB on Mendeley Data) is not currently bundled locally, so no results or grades are attributed to it unless imported.',
    },
    {
      id: 'foundation-binothaimeen',
      name: 'Sheikh Ibn Uthaymeen Charity Foundation (Free Lessons & Fatwas)',
      url: 'https://foundation.binothaimeen.net',
      license: 'Official Free Outbound Reference Link',
      attribution:
        'Sheikh Muhammad ibn Salih al-Uthaymeen Charitable Foundation — direct official links to free authorized lessons and audio fatwas without store/paid content or scraping.',
      status: 'active-open-api',
      statusLabel: 'Official Free Outbound Link',
      scope: 'Scholarly lessons and recorded/transcribed fatwas available for free on the official foundation portal.',
      note: 'Direct official free link only without commercial store links or scraped content.',
    },
  ],
  tr: [
    {
      id: 'local-islamic-library',
      name: 'Yerel İslami Kütüphane — Tercümanü’l-Kur’an (571 Kitap)',
      url: '/?view=islamic-library',
      license: 'Doğrulanmış Dahili Uygulama Fihristi',
      attribution: 'Tercümanü’l-Kur’an İslami Kütüphane fihristi (kitap adı, müellif ve uygulama içi kart bağlantısı).',
      status: 'active-local',
      statusLabel: 'Yerel Olarak Etkin (Birinci Öncelik)',
      scope: 'Başlıkları, müellifleri, ilim dalları, özetleri ve kart bağlantılarıyla 571 İslami eser.',
    },
    {
      id: 'local-hadith-encyclopedia',
      name: 'Yerel Hadis Ansiklopedisi (AhmedBaset/hadith-json)',
      url: 'https://github.com/AhmedBaset/hadith-json',
      license: 'Açık Kaynak Lisansı (MIT)',
      attribution: 'Açık kaynak AhmedBaset/hadith-json projesinden yalnızca kayıtlı kitap, numara ve dereceyle yerel olarak indekslenmiştir.',
      status: 'active-local',
      statusLabel: 'Yerel Olarak Etkin (Birinci Öncelik)',
      scope: 'Uygulamada indekslenen hadis koleksiyonları (Sahîhayn, Sünenler, Müsnedler, Kırk Hadis, Riyâzü’s-Sâlihîn vb.).',
    },
    {
      id: 'tanzil-quran',
      name: 'Tanzil Kur’an-ı Kerim Projesi',
      url: 'https://tanzil.net',
      license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
      attribution: TANZIL_ATTRIBUTION_BY_LANG.tr,
      status: 'active-open-api',
      statusLabel: 'Açık Atıfla Etkin',
      scope: 'Osmani ve sade imla ile Kur’an-ı Kerim metni, sure/ayet numarası ve doğrudan Tanzil bağlantısı.',
    },
    {
      id: 'local-bayan-qa',
      name: 'Doğrulanmış El-Beyan Mesele Bankası (Tercümanü’l-Kur’an)',
      url: '/?view=channels',
      license: 'Gözden Geçirilmiş Yerel İçerik',
      attribution: 'Tercümanü’l-Kur’an içinde incelenmiş El-Beyan şer’î meseleleri.',
      status: 'active-local',
      statusLabel: 'Yerel Olarak Etkin',
      scope: 'Önceden incelenmiş akide, fıkıh, hadis, tefsir ve aile meseleleri.',
    },
    {
      id: 'sanadset-cc-by',
      name: 'Sanadset Hadis İsnad ve Metin Veri Kümesi',
      url: 'https://doi.org/10.17632/5t9639434n',
      license: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
      attribution: 'CC BY 4.0 lisanslı Sanadset Hadis isnad ve metin veri kümesi (Mendeley Data / Data in Brief).',
      status: 'registered-not-bundled',
      statusLabel: 'Lisansı Kayıtlı (Henüz Yerel Pakete Eklenmedi)',
      scope: 'Hadis isnad ve metinleri için açık lisanslı akademik veri kümesi.',
      note: 'Açık lisansı (CC BY 4.0) doğrulanmıştır; ancak büyük ham veri paketi (>100MB) şu anda yerel olarak dahil edilmediğinden, içe aktarılmadan hiçbir sonuç ona atfedilmez.',
    },
    {
      id: 'foundation-binothaimeen',
      name: 'Şeyh İbn Useymîn Hayır Vakfı (Ücretsiz Ders ve Fetvalar)',
      url: 'https://foundation.binothaimeen.net',
      license: 'Resmi Ücretsiz Doğrudan Bağlantı',
      attribution:
        'Şeyh Muhammed bin Sâlih el-Useymîn Vakfı — ücretli mağaza veya içerik kopyalama olmaksızın ücretsiz ders ve fetvalara resmi doğrudan bağlantı.',
      status: 'active-open-api',
      statusLabel: 'Resmi Ücretsiz Dış Bağlantı',
      scope: 'Vakfın resmi portalında ücretsiz sunulan ilmî dersler ve sesli/yazılı fetvalar.',
      note: 'Ticari mağaza bağlantısı veya içerik kopyalama olmaksızın sadece resmi ücretsiz dış bağlantı.',
    },
  ],
  ku: [
    {
      id: 'local-islamic-library',
      name: 'کتێبخانەی ئیسلامیی ناوخۆیی — تەرجومانی قورئان (٥٧١ کتێب)',
      url: '/?view=islamic-library',
      license: 'پێرستی ناوخۆیی باوەڕپێکراوی بەرنامە',
      attribution: 'پێرستی کتێبخانەی ئیسلامی لە بەرنامەی تەرجومانی قورئان (ناونیشانی کتێب، نووسەر و بەستەری کارتەکەی).',
      status: 'active-local',
      statusLabel: 'چالاکە لە ناوخۆدا (ئەولەویەتی یەکەم)',
      scope: '٥٧١ کتێبی ئیسلامی بە ناونیشان، نووسەر، پۆلێن، کورتە و بەستەری کارتەکانیانەوە.',
    },
    {
      id: 'local-hadith-encyclopedia',
      name: 'ئینسکلۆپیدیای فەرموودەی ناوخۆیی (AhmedBaset/hadith-json)',
      url: 'https://github.com/AhmedBaset/hadith-json',
      license: 'مۆڵەتی سەرچاوە کراوە (MIT)',
      attribution: 'دەقی فەرموودەکان بە شێوەی ناوخۆیی لە پرۆژەی کراوەی AhmedBaset/hadith-json پێرست کراون بە ئاماژەدان بە کتێب و ژمارە و پلەی تۆمارکراو.',
      status: 'active-local',
      statusLabel: 'چالاکە لە ناوخۆدا (ئەولەویەتی یەکەم)',
      scope: 'کۆمەڵە فەرموودە پێرستکراوەکانی ناو بەرنامەکە (سەحیحەین، سونەن، موسنەدەکان، چل فەرموودەی نەوەوی، ڕیازوسساڵیحین و هتد).',
    },
    {
      id: 'tanzil-quran',
      name: 'پرۆژەی تەنزیل بۆ قورئانی پیرۆز (Tanzil Project)',
      url: 'https://tanzil.net',
      license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
      attribution: TANZIL_ATTRIBUTION_BY_LANG.ku,
      status: 'active-open-api',
      statusLabel: 'چالاکە بە ئاماژەدانی ڕاشکاوەوە',
      scope: 'دەقی قورئانی پیرۆز بە ڕێنووسی عوسمانی و سادە لەگەڵ ژمارەی سوورەت و ئایەت و بەستەری ڕاستەوخۆی تەنزیل.',
    },
    {
      id: 'local-bayan-qa',
      name: 'بنکەی بابەتە باوەڕپێکراوەکانی بەیان (تەرجومانی قورئان)',
      url: '/?view=channels',
      license: 'ناوەڕۆکی ناوخۆیی پێداچووراوی بەرنامە',
      attribution: 'بابەتە شەرعییە پێداچووراوەکانی بەشی بەیان لەناو بەرنامەی تەرجومانی قورئاندا.',
      status: 'active-local',
      statusLabel: 'چالاکە لە ناوخۆدا',
      scope: 'بابەتە پێداچووراوەکانی عەقیدە، فیقه، فەرموودە، تەفسیر و خێزان.',
    },
    {
      id: 'sanadset-cc-by',
      name: 'کۆمەڵەی Sanadset بۆ سەنەد و مەتنی فەرموودە',
      url: 'https://doi.org/10.17632/5t9639434n',
      license: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
      attribution: 'کۆمەڵە داتای Sanadset بۆ سەنەد و مەتنی فەرموودە (Mendeley Data) بە مۆڵەتی CC BY 4.0.',
      status: 'registered-not-bundled',
      statusLabel: 'مۆڵەتی تۆمارکراوە (هێشتا تێکەڵ نەکراوە)',
      scope: 'کۆمەڵە داتایەکی زانستیی سەرچاوە کراوە بۆ سەنەد و مەتنی فەرموودە.',
      note: 'مۆڵەتە کراوەکەی (CC BY 4.0) پشتڕاستکراوەتەوە، بەڵام پاکێجە خامەکە (>100MB) لە ئێستادا لە ناوخۆدا تێکەڵ نەکراوە، بۆیە هیچ ئەنجامێک ناخرێتە پاڵی تا بە کرداری هاوردە نەکرێت.',
    },
    {
      id: 'foundation-binothaimeen',
      name: 'دەزگای خێرخوازیی شێخ ئیبن عوسەیمین (وانە و فەتوای بێبەرامبەر)',
      url: 'https://foundation.binothaimeen.net',
      license: 'بەستەری فەرمیی بێبەرامبەر بۆ ئاراستەکردن',
      attribution:
        'دەزگای خێرخوازیی شێخ موحەممەد بن ساڵح ئەلعوسەیمین — بەستەری فەرمیی بێبەرامبەر بۆ وانە و فەتواکان بەبێ فرۆشگای پارەدان یان لەبەرگرتنەوە.',
      status: 'active-open-api',
      statusLabel: 'بەستەری دەرەکیی فەرمیی بێبەرامبەر',
      scope: 'وانە زانستییەکان و فەتوا دەنگی و نووسراوەکان کە بە بێبەرامبەر لە ماڵپەڕی فەرمیی دەزگاکەدا بەردەستن.',
      note: 'تەنها بەستەری فەرمیی بێبەرامبەر بەبێ بەستەری فرۆشگا یان لەبەرگرتنەوەی ناوەڕۆک.',
    },
  ],
};

export function getLocalizedSourceRegistry(language: Language = 'ar'): LocalizedSourceRegistryItem[] {
  if (language === 'ar') {
    return VERIFIED_SOURCE_REGISTRY.map((src) => ({
      id: src.id,
      name: src.nameAr,
      url: src.url,
      license: src.license,
      attribution: src.attributionAr,
      status: src.status,
      statusLabel: src.statusLabelAr,
      scope: src.scopeAr,
      note: src.noteAr,
    }));
  }
  return [...LOCALIZED_SOURCE_REGISTRY_MAP[language]];
}

function normalizeForFatwaCheck(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

const PERSONAL_FATWA_PATTERNS: RegExp[] = [
  // Arabic personal fatwa patterns
  /(?:^|\s)(?:افتوني|افتني|اريد فتوي|فتوي في|استفتاء|ما فتوي)(?:\s|$)/,
  /(?:^|\s)(?:طلقت|طلقني|الطلاق|طلاقي|حلفت بالطلاق|علي الطلاق|يمين الطلاق|ظهار|خلع)(?:\s|$)/,
  /(?:^|\s)(?:هل يجوز لي|هل يحل لي|هل يحرم علي|هل علي اثم|هل علي كفاره|ما كفارتي|علي كفاره|هل اتم|هل يجب علي|ماذا افعل في حالتي|في حالتي)(?:\s|$)/,
  /(?:^|\s)(?:زوجي|زوجتي|طليقي|طليقتي|خطيبي|خطيبتي)\s+(?:قال|فعل|حلف|طلق|يمنع|يرفض|هجر|ترك|اخذ|ضرب)/,
  /(?:^|\s)(?:توفي|مات)\s+(?:ابي|امي|زوجي|اخي|جدي).*(?:ميراث|تركه|ورث|قسمه)/,
  /(?:^|\s)(?:انا|عندي|لدي|وقعت في|ابتليت ب|ارتكبت|فعلت|نسيت|افطرت|نذرت|حلفت)\s+.{2,}(?:ما حكم|هل يجوز|هل يصح|هل علي|ماذا افعل|هل يقبل|هل بطل)/,
  /(?:^|\s)(?:ما حكم)\s+.{1,45}(?:لي|علي|مع زوجي|مع زوجتي|في حالتي|ان فعلت|اذا فعلت|اذا نسيت|بعد ان)/,
  // English personal fatwa patterns
  /\b(?:give me a fatwa|fatwa for my|my divorce|i divorced|my husband divorced|my wife|kaffarah for me|is it haram for me|is it permissible for me|my inheritance|divide my father'?s estate)\b/i,
  // Turkish personal fatwa patterns
  /\b(?:fetva ver|benim durumumda|boşadım|boşandım|eşim boşadı|benim için caiz mi|keffaret gerekir mi|miras paylaşımımız)\b/i,
  // Kurdish Sorani personal fatwa patterns
  /(?:تەڵاق|تەڵاقم|هاوسەرەکەم|فەتوام|کەفارەتم|میراتی باوکم|بۆ من دروستە|تاوانبار دەبم)/,
];

/**
 * Deterministically detects personal fatwa / case-specific ruling questions across all 4 languages
 * so the app always displays the mandatory "not a fatwa" disclaimer and scholar referral.
 */
export function detectPersonalFatwaQuery(question: string): boolean {
  const norm = normalizeForFatwaCheck(question);
  if (!norm || norm.length < 4) return false;
  return PERSONAL_FATWA_PATTERNS.some((re) => re.test(norm));
}
