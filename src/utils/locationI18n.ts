import { Language } from './i18n';

export interface LocalizableCityLike {
  id?: string;
  name: string;
  nameEn?: string;
  country?: string;
  countryEn?: string;
  governorate?: string;
  governorateEn?: string;
}

/**
 * Full 4-language lookup for countries in geoDatabase.ts & prayerData.ts
 * Keyed by Arabic country name (and also matched by countryEn lowercased).
 */
const COUNTRY_NAMES_MAP: Record<string, { en: string; tr: string; ku: string }> = {
  'العراق': { en: 'Iraq', tr: 'Irak', ku: 'عێراق' },
  'المملكة العربية السعودية': { en: 'Saudi Arabia', tr: 'Suudi Arabistan', ku: 'سعوودیا' },
  'السعودية': { en: 'Saudi Arabia', tr: 'Suudi Arabistan', ku: 'سعوودیا' },
  'الإمارات العربية المتحدة': { en: 'United Arab Emirates', tr: 'Birleşik Arap Emirlikleri', ku: 'ئیمارات' },
  'الإمارات': { en: 'United Arab Emirates', tr: 'Birleşik Arap Emirlikleri', ku: 'ئیمارات' },
  'الكويت': { en: 'Kuwait', tr: 'Kuveyt', ku: 'کوەیت' },
  'قطر': { en: 'Qatar', tr: 'Katar', ku: 'قەتەر' },
  'البحرين': { en: 'Bahrain', tr: 'Bahreyn', ku: 'بەحرەین' },
  'سلطنة عُمان': { en: 'Oman', tr: 'Umman', ku: 'عومان' },
  'عُمان': { en: 'Oman', tr: 'Umman', ku: 'عومان' },
  'عمان': { en: 'Oman', tr: 'Umman', ku: 'عومان' },
  'اليمن': { en: 'Yemen', tr: 'Yemen', ku: 'یەمەن' },
  'الأردن': { en: 'Jordan', tr: 'Ürdün', ku: 'ئوردن' },
  'فلسطين': { en: 'Palestine', tr: 'Filistin', ku: 'فەلەستین' },
  'سوريا': { en: 'Syria', tr: 'Suriye', ku: 'سووریا' },
  'لبنان': { en: 'Lebanon', tr: 'Lübnan', ku: 'لوبنان' },
  'تركيا': { en: 'Turkey', tr: 'Türkiye', ku: 'تورکیا' },
  'ماليزيا': { en: 'Malaysia', tr: 'Malezya', ku: 'مالیزیا' },
  'إندونيسيا': { en: 'Indonesia', tr: 'Endonezya', ku: 'ئیندۆنیزیا' },
  'باكستان': { en: 'Pakistan', tr: 'Pakistan', ku: 'پاکستان' },
  'مصر': { en: 'Egypt', tr: 'Mısır', ku: 'میسر' },
  'ليبيا': { en: 'Libya', tr: 'Libya', ku: 'لیبیا' },
  'تونس': { en: 'Tunisia', tr: 'Tunus', ku: 'توونس' },
  'الجزائر': { en: 'Algeria', tr: 'Cezayir', ku: 'جەزائیر' },
  'المغرب': { en: 'Morocco', tr: 'Fas', ku: 'مەغریب' },
  'السودان': { en: 'Sudan', tr: 'Sudan', ku: 'سوودان' },
  'موريتانيا': { en: 'Mauritania', tr: 'Moritanya', ku: 'مۆریتانیا' },
  'الصومال': { en: 'Somalia', tr: 'Somali', ku: 'سۆماڵ' },
  'جيبوتي': { en: 'Djibouti', tr: 'Cibuti', ku: 'جیبووتی' },
  'جزر القمر': { en: 'Comoros', tr: 'Komorlar', ku: 'دوورگەکانی قەمەر' },
  'المملكة المتحدة': { en: 'United Kingdom', tr: 'Birleşik Krallık', ku: 'بەریتانیا' },
  'فرنسا': { en: 'France', tr: 'Fransa', ku: 'فەڕەنسا' },
  'ألمانيا': { en: 'Germany', tr: 'Almanya', ku: 'ئەڵمانیا' },
  'الولايات المتحدة الأمريكية': { en: 'United States', tr: 'Amerika Birleşik Devletleri', ku: 'ئەمریکا' },
  'كندا': { en: 'Canada', tr: 'Kanada', ku: 'کەنەدا' },
  'أستراليا': { en: 'Australia', tr: 'Avustralya', ku: 'ئوسترالیا' }
};

/**
 * Curated 4-language lookup for major cities & governorates (EN / TR / Sorani Kurdish).
 * Keyed by Arabic city name (cleaned of parentheticals when needed).
 */
const CITY_NAMES_MAP: Record<string, { en: string; tr: string; ku: string }> = {
  // Iraq (All 18 governorates & major cities)
  'بغداد': { en: 'Baghdad', tr: 'Bağdat', ku: 'بەغدا' },
  'البصرة': { en: 'Basra', tr: 'Basra', ku: 'بەسرە' },
  'الموصل': { en: 'Mosul', tr: 'Musul', ku: 'مووسڵ' },
  'نينوى': { en: 'Nineveh', tr: 'Ninova', ku: 'نەینەوا' },
  'أربيل': { en: 'Erbil', tr: 'Erbil', ku: 'هەولێر' },
  'السليمانية': { en: 'Sulaymaniyah', tr: 'Süleymaniye', ku: 'سلێمانی' },
  'دهوك': { en: 'Duhok', tr: 'Duhok', ku: 'دهۆک' },
  'كركوك': { en: 'Kirkuk', tr: 'Kerkük', ku: 'کەرکووک' },
  'النجف': { en: 'Najaf', tr: 'Necef', ku: 'نەجەف' },
  'النجف الأشرف': { en: 'Najaf', tr: 'Necef', ku: 'نەجەف' },
  'كربلاء': { en: 'Karbala', tr: 'Kerbela', ku: 'کەربەلا' },
  'كربلاء المقدسة': { en: 'Karbala', tr: 'Kerbela', ku: 'کەربەلا' },
  'الرمادي': { en: 'Ramadi', tr: 'Ramadi', ku: 'ڕەمادی' },
  'الأنبار': { en: 'Al-Anbar', tr: 'Enbar', ku: 'ئەنبار' },
  'الفلوجة': { en: 'Fallujah', tr: 'Felluce', ku: 'فەلووجە' },
  'الحلة': { en: 'Hillah', tr: 'Hille', ku: 'حیللە' },
  'بابل': { en: 'Babylon', tr: 'Babil', ku: 'بابل' },
  'تكريت': { en: 'Tikrit', tr: 'Tikrit', ku: 'تکریت' },
  'صلاح الدين': { en: 'Saladin', tr: 'Selahaddin', ku: 'سەلاحەدین' },
  'بعقوبة': { en: 'Baqubah', tr: 'Bakuba', ku: 'بەعقووبە' },
  'ديالى': { en: 'Diyala', tr: 'Diyala', ku: 'دیالە' },
  'الكوت': { en: 'Kut', tr: 'Kut', ku: 'کووت' },
  'واسط': { en: 'Wasit', tr: 'Vasıt', ku: 'واست' },
  'العمارة': { en: 'Amarah', tr: 'Amara', ku: 'عەمارە' },
  'ميسان': { en: 'Maysan', tr: 'Meysan', ku: 'مەیسان' },
  'الناصرية': { en: 'Nasiriyah', tr: 'Nasıriye', ku: 'ناسرییە' },
  'ذي قار': { en: 'Dhi Qar', tr: 'Zikar', ku: 'زیقار' },
  'السماوة': { en: 'Samawah', tr: 'Semave', ku: 'سەماوە' },
  'المثنى': { en: 'Muthanna', tr: 'Müsenna', ku: 'موسەننا' },
  'الديوانية': { en: 'Diwaniyah', tr: 'Divaniye', ku: 'دیوانییە' },
  'القادسية': { en: 'Al-Qadisiyyah', tr: 'Kadisiye', ku: 'قادسییە' },
  'حلبجة': { en: 'Halabja', tr: 'Halepçe', ku: 'هەڵەبجە' },
  'زاخو': { en: 'Zakho', tr: 'Zaho', ku: 'زاخۆ' },
  'سوران': { en: 'Soran', tr: 'Soran', ku: 'سۆران' },
  'كويه': { en: 'Koya', tr: 'Koysancak', ku: 'کۆیە' },
  'خانقين': { en: 'Khanaqin', tr: 'Hanekin', ku: 'خانەقین' },
  'سنجار': { en: 'Sinjar', tr: 'Sincar', ku: 'شنگال' },
  'تلعفر': { en: 'Tal Afar', tr: 'Telafer', ku: 'تەلەعفەر' },
  'سامراء': { en: 'Samarra', tr: 'Samarra', ku: 'سامەڕا' },

  // Saudi Arabia & Gulf
  'مكة المكرمة': { en: 'Makkah', tr: 'Mekke', ku: 'مەککەی پیرۆز' },
  'المدينة المنورة': { en: 'Madinah', tr: 'Medine', ku: 'مەدینەی منەوەرە' },
  'الرياض': { en: 'Riyadh', tr: 'Riyad', ku: 'ڕیاز' },
  'جدة': { en: 'Jeddah', tr: 'Cidde', ku: 'جەددە' },
  'الدمام': { en: 'Dammam', tr: 'Dammam', ku: 'دەمام' },
  'الطائف': { en: 'Taif', tr: 'Taif', ku: 'تایف' },
  'الخبر': { en: 'Al-Khobar', tr: 'El-Huber', ku: 'خوبەر' },
  'أبها': { en: 'Abha', tr: 'Ebha', ku: 'ئەبها' },
  'تبوك': { en: 'Tabuk', tr: 'Tebük', ku: 'تەبووک' },
  'بريدة': { en: 'Buraidah', tr: 'Büreyde', ku: 'بورەیدە' },
  'دبي': { en: 'Dubai', tr: 'Dubai', ku: 'دوبەی' },
  'أبوظبي': { en: 'Abu Dhabi', tr: 'Abu Dabi', ku: 'ئەبووزەبی' },
  'الشارقة': { en: 'Sharjah', tr: 'Şarika', ku: 'شاریقە' },
  'الدوحة': { en: 'Doha', tr: 'Doha', ku: 'دەوحە' },
  'الكويت': { en: 'Kuwait City', tr: 'Kuveyt', ku: 'کوەیت' },
  'مدينة الكويت': { en: 'Kuwait City', tr: 'Kuveyt', ku: 'شاری کوەیت' },
  'المنامة': { en: 'Manama', tr: 'Manama', ku: 'مەنامە' },
  'مسقط': { en: 'Muscat', tr: 'Maskat', ku: 'مەسقەت' },
  'صنعاء': { en: 'Sanaa', tr: 'Sana', ku: 'سەنعا' },
  'عدن': { en: 'Aden', tr: 'Aden', ku: 'عەدەن' },

  // Levant & Egypt & North Africa
  'القاهرة': { en: 'Cairo', tr: 'Kahire', ku: 'قاهیرە' },
  'الإسكندرية': { en: 'Alexandria', tr: 'İskenderiye', ku: 'ئەسکەندەرییە' },
  'الجيزة': { en: 'Giza', tr: 'Gize', ku: 'جیزە' },
  'القدس الشريف': { en: 'Jerusalem', tr: 'Kudüs', ku: 'قودس' },
  'القدس': { en: 'Jerusalem', tr: 'Kudüs', ku: 'قودس' },
  'غزة': { en: 'Gaza', tr: 'Gazze', ku: 'غەززە' },
  'رام الله': { en: 'Ramallah', tr: 'Ramallah', ku: 'ڕامەڵڵا' },
  'عمّان': { en: 'Amman', tr: 'Amman', ku: 'عەممان' },
  'عمان': { en: 'Amman', tr: 'Amman', ku: 'عەممان' },
  'إربد': { en: 'Irbid', tr: 'İrbid', ku: 'ئیربد' },
  'دمشق': { en: 'Damascus', tr: 'Şam', ku: 'دیمەشق' },
  'حلب': { en: 'Aleppo', tr: 'Halep', ku: 'حەلەب' },
  'حمص': { en: 'Homs', tr: 'Humus', ku: 'حومس' },
  'بيروت': { en: 'Beirut', tr: 'Beyrut', ku: 'بەیرووت' },
  'طرابلس': { en: 'Tripoli', tr: 'Trablus', ku: 'تەرابلوس' },
  'الخرطوم': { en: 'Khartoum', tr: 'Hartum', ku: 'خەرتووم' },
  'تونس': { en: 'Tunis', tr: 'Tunus', ku: 'توونس' },
  'الجزائر': { en: 'Algiers', tr: 'Cezayir', ku: 'جەزائیر' },
  'الرباط': { en: 'Rabat', tr: 'Rabat', ku: 'ڕەبات' },
  'الدار البيضاء': { en: 'Casablanca', tr: 'Kazablanka', ku: 'کازابلانکا' },
  'مراكش': { en: 'Marrakesh', tr: 'Marakeş', ku: 'مەڕاکیش' },
  'فاس': { en: 'Fez', tr: 'Fes', ku: 'فاس' },
  'نواكشوط': { en: 'Nouakchott', tr: 'Nuakşot', ku: 'نواکشۆت' },
  'مقديشو': { en: 'Mogadishu', tr: 'Mogadişu', ku: 'مۆگادیشۆ' },

  // Turkey & World
  'إسطنبول': { en: 'Istanbul', tr: 'İstanbul', ku: 'ئیستانبوڵ' },
  'أنقرة': { en: 'Ankara', tr: 'Ankara', ku: 'ئەنقەرە' },
  'إزمير': { en: 'Izmir', tr: 'İzmir', ku: 'ئیزمیر' },
  'بورصة': { en: 'Bursa', tr: 'Bursa', ku: 'بورسا' },
  'قونية': { en: 'Konya', tr: 'Konya', ku: 'قۆنیە' },
  'غازي عنتاب': { en: 'Gaziantep', tr: 'Gaziantep', ku: 'غازی عەنتاب' },
  'ديار بكر': { en: 'Diyarbakir', tr: 'Diyarbakır', ku: 'ئامەد' },
  'لندن': { en: 'London', tr: 'Londra', ku: 'لەندەن' },
  'باريس': { en: 'Paris', tr: 'Paris', ku: 'پاریس' },
  'برلين': { en: 'Berlin', tr: 'Berlin', ku: 'بەرلین' },
  'نيويورك': { en: 'New York', tr: 'New York', ku: 'نیویۆرک' },
  'تورونتو': { en: 'Toronto', tr: 'Toronto', ku: 'تۆرۆنتۆ' },
  'سيدني': { en: 'Sydney', tr: 'Sidney', ku: 'سیدنی' },
  'كوالالمبور': { en: 'Kuala Lumpur', tr: 'Kuala Lumpur', ku: 'کوالالامپور' },
  'جاكرتا': { en: 'Jakarta', tr: 'Cakarta', ku: 'جاکارتا' },
  'إسلام آباد': { en: 'Islamabad', tr: 'İslamabad', ku: 'ئیسلام ئاباد' },
  'كراتشي': { en: 'Karachi', tr: 'Karaçi', ku: 'کەراچی' },
  'لاهور': { en: 'Lahore', tr: 'Lahor', ku: 'لاهۆر' }
};

function adaptArabicPlaceToSorani(text: string): string {
  return text
    .replace(/ك/g, 'ک')
    .replace(/ي/g, 'ی')
    .replace(/ة\b/g, 'ە');
}

/**
 * Returns the localized display name of a city in the active UI language (`ar` | `en` | `tr` | `ku`).
 */
export function getLocalizedCityName(city: LocalizableCityLike, language: Language): string {
  if (!city) return '';
  const trimmedName = city.name.trim();
  if (trimmedName === 'موقعي الحالي (GPS)' || city.nameEn === 'My Location (GPS)') {
    if (language === 'en') return 'My Location (GPS)';
    if (language === 'tr') return 'Mevcut Konumum (GPS)';
    if (language === 'ku') return 'شوێنی ئێستام (GPS)';
    return 'موقعي الحالي (GPS)';
  }
  if (language === 'ar') return city.name;

  const cleanAr = city.name.replace(/\s*\(المركز\)\s*/g, '').trim();
  const mapped = CITY_NAMES_MAP[trimmedName] || CITY_NAMES_MAP[cleanAr];
  if (mapped) {
    return mapped[language];
  }

  if (language === 'en') {
    return (city.nameEn || cleanAr).replace(/\s*\(Center\)\s*/gi, '').trim();
  }

  if (language === 'tr') {
    return (city.nameEn || cleanAr).replace(/\s*\(Center\)\s*/gi, '').trim();
  }

  // Sorani Kurdish fallback for secondary towns: adapt Arabic script letters cleanly
  return adaptArabicPlaceToSorani(cleanAr);
}

/**
 * Returns the localized display name of a country in the active UI language (`ar` | `en` | `tr` | `ku`).
 */
export function getLocalizedCountryName(city: LocalizableCityLike, language: Language): string {
  if (!city) return '';
  const countryAr = (city.country || '').trim();
  if (language === 'ar') return countryAr;

  const mapped = COUNTRY_NAMES_MAP[countryAr];
  if (mapped) return mapped[language];

  if (language === 'en' || language === 'tr') {
    return (city.countryEn || countryAr).trim();
  }

  return adaptArabicPlaceToSorani(countryAr);
}

/**
 * Returns the localized governorate / administrative region name.
 */
export function getLocalizedGovernorateName(city: LocalizableCityLike, language: Language): string {
  if (!city) return '';
  const govAr = (city.governorate || '').trim();
  if (!govAr || language === 'ar') return govAr;

  const mapped = CITY_NAMES_MAP[govAr];
  if (mapped) return mapped[language];

  if (language === 'en' || language === 'tr') {
    return (city.governorateEn || govAr).trim();
  }

  return adaptArabicPlaceToSorani(govAr);
}
