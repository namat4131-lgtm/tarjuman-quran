import type { Language } from './i18n';

export interface SurahLocalizedEntry {
  number: number;
  ar: string;
  en: string;
  tr: string;
  ku: string;
}

/**
 * Authentic, scholarly 114 Surah names in all 4 supported languages:
 * - ar: Standard Arabic
 * - en: Authentic English transliteration
 * - tr: Official Turkish (Diyanet) spelling
 * - ku: Authentic Kurdish (Sorani) spelling
 */
export const SURAH_NAMES_I18N: readonly SurahLocalizedEntry[] = [
  { number: 1, ar: 'الفاتحة', en: 'Al-Fatihah', tr: 'Fâtiha', ku: 'فاتیحە' },
  { number: 2, ar: 'البقرة', en: 'Al-Baqarah', tr: 'Bakara', ku: 'بەقەرە' },
  { number: 3, ar: 'آل عمران', en: 'Aal-i-Imran', tr: 'Âl-i İmrân', ku: 'ئالی عیمران' },
  { number: 4, ar: 'النساء', en: 'An-Nisa', tr: 'Nisâ', ku: 'نیسا' },
  { number: 5, ar: 'المائدة', en: "Al-Ma'idah", tr: 'Mâide', ku: 'مائیدە' },
  { number: 6, ar: 'الأنعام', en: "Al-An'am", tr: "En'âm", ku: 'ئەنعام' },
  { number: 7, ar: 'الأعراف', en: "Al-A'raf", tr: "A'râf", ku: 'ئەعراف' },
  { number: 8, ar: 'الأنفال', en: 'Al-Anfal', tr: 'Enfâl', ku: 'ئەنفال' },
  { number: 9, ar: 'التوبة', en: 'At-Tawbah', tr: 'Tevbe', ku: 'تەوبە' },
  { number: 10, ar: 'يونس', en: 'Yunus', tr: 'Yûnus', ku: 'یونس' },
  { number: 11, ar: 'هود', en: 'Hud', tr: 'Hûd', ku: 'هوود' },
  { number: 12, ar: 'يوسف', en: 'Yusuf', tr: 'Yûsuf', ku: 'یووسف' },
  { number: 13, ar: 'الرعد', en: "Ar-Ra'd", tr: "Ra'd", ku: 'ڕەعد' },
  { number: 14, ar: 'إبراهيم', en: 'Ibrahim', tr: 'İbrâhîm', ku: 'ئیبراهیم' },
  { number: 15, ar: 'الحجر', en: 'Al-Hijr', tr: 'Hicr', ku: 'حیجر' },
  { number: 16, ar: 'النحل', en: 'An-Nahl', tr: 'Nahl', ku: 'نەحل' },
  { number: 17, ar: 'الإسراء', en: 'Al-Isra', tr: 'İsrâ', ku: 'ئیسرا' },
  { number: 18, ar: 'الكهف', en: 'Al-Kahf', tr: 'Kehf', ku: 'کەهف' },
  { number: 19, ar: 'مريم', en: 'Maryam', tr: 'Meryem', ku: 'مەریەم' },
  { number: 20, ar: 'طه', en: 'Ta-Ha', tr: 'Tâhâ', ku: 'تاها' },
  { number: 21, ar: 'الأنبياء', en: 'Al-Anbiya', tr: 'Enbiyâ', ku: 'ئەنبیا' },
  { number: 22, ar: 'الحج', en: 'Al-Hajj', tr: 'Hac', ku: 'حەج' },
  { number: 23, ar: 'المؤمنون', en: "Al-Mu'minun", tr: "Mü'minûn", ku: 'موئمینوون' },
  { number: 24, ar: 'النور', en: 'An-Nur', tr: 'Nûr', ku: 'نوور' },
  { number: 25, ar: 'الفرقان', en: 'Al-Furqan', tr: 'Furkân', ku: 'فورقان' },
  { number: 26, ar: 'الشعراء', en: "Ash-Shu'ara", tr: 'Şuarâ', ku: 'شوعەرا' },
  { number: 27, ar: 'النمل', en: 'An-Naml', tr: 'Neml', ku: 'نەمل' },
  { number: 28, ar: 'القصص', en: 'Al-Qasas', tr: 'Kasas', ku: 'قەسەس' },
  { number: 29, ar: 'العنكبوت', en: 'Al-Ankabut', tr: 'Ankebût', ku: 'عەنکەبووت' },
  { number: 30, ar: 'الروم', en: 'Ar-Rum', tr: 'Rûm', ku: 'ڕووم' },
  { number: 31, ar: 'لقمان', en: 'Luqman', tr: 'Lokmân', ku: 'لوقمان' },
  { number: 32, ar: 'السجدة', en: 'As-Sajdah', tr: 'Secde', ku: 'سەجدە' },
  { number: 33, ar: 'الأحزاب', en: 'Al-Ahzab', tr: 'Ahzâb', ku: 'ئەحزاب' },
  { number: 34, ar: 'سبأ', en: 'Saba', tr: 'Sebe', ku: 'سەبەئ' },
  { number: 35, ar: 'فاطر', en: 'Fatir', tr: 'Fâtır', ku: 'فاتر' },
  { number: 36, ar: 'يس', en: 'Ya-Sin', tr: 'Yâsîn', ku: 'یاسین' },
  { number: 37, ar: 'الصافات', en: 'As-Saffat', tr: 'Sâffât', ku: 'ساففات' },
  { number: 38, ar: 'ص', en: 'Sad', tr: 'Sâd', ku: 'ساد' },
  { number: 39, ar: 'الزمر', en: 'Az-Zumar', tr: 'Zümer', ku: 'زومەر' },
  { number: 40, ar: 'غافر', en: 'Ghafir', tr: "Mü'min (Gâfir)", ku: 'غافر' },
  { number: 41, ar: 'فصلت', en: 'Fussilat', tr: 'Fussilet', ku: 'فوسسیلەت' },
  { number: 42, ar: 'الشورى', en: 'Ash-Shura', tr: 'Şûrâ', ku: 'شوورا' },
  { number: 43, ar: 'الزخرف', en: 'Az-Zukhruf', tr: 'Zuhruf', ku: 'زوخروف' },
  { number: 44, ar: 'الدخان', en: 'Ad-Dukhan', tr: 'Duhân', ku: 'دوخان' },
  { number: 45, ar: 'الجاثية', en: 'Al-Jathiyah', tr: 'Câsiye', ku: 'جاسیە' },
  { number: 46, ar: 'الأحقاف', en: 'Al-Ahqaf', tr: 'Ahkâf', ku: 'ئەحقاف' },
  { number: 47, ar: 'محمد', en: 'Muhammad', tr: 'Muhammed', ku: 'موحەممەد' },
  { number: 48, ar: 'الفتح', en: 'Al-Fath', tr: 'Fetih', ku: 'فەتح' },
  { number: 49, ar: 'الحجرات', en: 'Al-Hujurat', tr: 'Hucurât', ku: 'حوجورات' },
  { number: 50, ar: 'ق', en: 'Qaf', tr: 'Kâf', ku: 'قاف' },
  { number: 51, ar: 'الذاريات', en: 'Adh-Dhariyat', tr: 'Zâriyât', ku: 'زاریات' },
  { number: 52, ar: 'الطور', en: 'At-Tur', tr: 'Tûr', ku: 'توور' },
  { number: 53, ar: 'النجم', en: 'An-Najm', tr: 'Necm', ku: 'نەجم' },
  { number: 54, ar: 'القمر', en: 'Al-Qamar', tr: 'Kamer', ku: 'قەمەر' },
  { number: 55, ar: 'الرحمن', en: 'Ar-Rahman', tr: 'Rahmân', ku: 'ڕەحمان' },
  { number: 56, ar: 'الواقعة', en: "Al-Waqi'ah", tr: 'Vâkıa', ku: 'واقیعە' },
  { number: 57, ar: 'الحديد', en: 'Al-Hadid', tr: 'Hadîd', ku: 'حەدید' },
  { number: 58, ar: 'المجادلة', en: 'Al-Mujadila', tr: 'Mücâdele', ku: 'موجادەلە' },
  { number: 59, ar: 'الحشر', en: 'Al-Hashr', tr: 'Haşr', ku: 'حەشر' },
  { number: 60, ar: 'الممتحنة', en: 'Al-Mumtahanah', tr: 'Mümtehine', ku: 'مومتەحینە' },
  { number: 61, ar: 'الصف', en: 'As-Saf', tr: 'Saf', ku: 'سەفف' },
  { number: 62, ar: 'الجمعة', en: "Al-Jumu'ah", tr: 'Cuma', ku: 'جوموعە' },
  { number: 63, ar: 'المنافقون', en: 'Al-Munafiqun', tr: 'Münâfikûn', ku: 'مونافیقوون' },
  { number: 64, ar: 'التغابن', en: 'At-Taghabun', tr: 'Tegâbün', ku: 'تەغابون' },
  { number: 65, ar: 'الطلاق', en: 'At-Talaq', tr: 'Talâk', ku: 'تەلاق' },
  { number: 66, ar: 'التحريم', en: 'At-Tahrim', tr: 'Tahrîm', ku: 'تەحریم' },
  { number: 67, ar: 'الملك', en: 'Al-Mulk', tr: 'Mülk', ku: 'مولک' },
  { number: 68, ar: 'القلم', en: 'Al-Qalam', tr: 'Kalem', ku: 'قەلەم' },
  { number: 69, ar: 'الحاقة', en: 'Al-Haqqah', tr: 'Hâkka', ku: 'حاققە' },
  { number: 70, ar: 'المعارج', en: "Al-Ma'arij", tr: 'Meâric', ku: 'مەعاریج' },
  { number: 71, ar: 'نوح', en: 'Nuh', tr: 'Nûh', ku: 'نووح' },
  { number: 72, ar: 'الجن', en: 'Al-Jinn', tr: 'Cin', ku: 'جین' },
  { number: 73, ar: 'المزمل', en: 'Al-Muzzammil', tr: 'Müzzemmil', ku: 'موززەمیل' },
  { number: 74, ar: 'المدثر', en: 'Al-Muddaththir', tr: 'Müddessir', ku: 'موددەسسیر' },
  { number: 75, ar: 'القيامة', en: 'Al-Qiyamah', tr: 'Kıyâmet', ku: 'قیامەت' },
  { number: 76, ar: 'الإنسان', en: 'Al-Insan', tr: 'İnsân', ku: 'ئینسان' },
  { number: 77, ar: 'المرسلات', en: 'Al-Mursalat', tr: 'Mürselât', ku: 'مورسەلات' },
  { number: 78, ar: 'النبأ', en: 'An-Naba', tr: 'Nebe', ku: 'نەبەئ' },
  { number: 79, ar: 'النازعات', en: "An-Nazi'at", tr: 'Nâziât', ku: 'نازیعات' },
  { number: 80, ar: 'عبس', en: 'Abasa', tr: 'Abese', ku: 'عەبەسە' },
  { number: 81, ar: 'التكوير', en: 'At-Takwir', tr: 'Tekvîr', ku: 'تەکویر' },
  { number: 82, ar: 'الانفطار', en: 'Al-Infitar', tr: 'İnfitâr', ku: 'ئینفیتار' },
  { number: 83, ar: 'المطففين', en: 'Al-Mutaffifin', tr: 'Mutaffifîn', ku: 'موتەففیفین' },
  { number: 84, ar: 'الانشقاق', en: 'Al-Inshiqaq', tr: 'İnşikâk', ku: 'ئینشیقاق' },
  { number: 85, ar: 'البروج', en: 'Al-Buruj', tr: 'Burûc', ku: 'بورووج' },
  { number: 86, ar: 'الطارق', en: 'At-Tariq', tr: 'Târık', ku: 'تاریق' },
  { number: 87, ar: 'الأعلى', en: "Al-A'la", tr: "A'lâ", ku: 'ئەعلا' },
  { number: 88, ar: 'الغاشية', en: 'Al-Ghashiyah', tr: 'Gâşiye', ku: 'غاشیە' },
  { number: 89, ar: 'الفجر', en: 'Al-Fajr', tr: 'Fecr', ku: 'فەجر' },
  { number: 90, ar: 'البلد', en: 'Al-Balad', tr: 'Beled', ku: 'بەلەد' },
  { number: 91, ar: 'الشمس', en: 'Ash-Shams', tr: 'Şems', ku: 'شەمس' },
  { number: 92, ar: 'الليل', en: 'Al-Layl', tr: 'Leyl', ku: 'لەیل' },
  { number: 93, ar: 'الضحى', en: 'Ad-Duha', tr: 'Duhâ', ku: 'زوحا' },
  { number: 94, ar: 'الشرح', en: 'Ash-Sharh', tr: 'İnşirâh', ku: 'شەرح' },
  { number: 95, ar: 'التين', en: 'At-Tin', tr: 'Tîn', ku: 'تین' },
  { number: 96, ar: 'العلق', en: 'Al-Alaq', tr: 'Alak', ku: 'عەلەق' },
  { number: 97, ar: 'القدر', en: 'Al-Qadr', tr: 'Kadir', ku: 'قەدر' },
  { number: 98, ar: 'البينة', en: 'Al-Bayyinah', tr: 'Beyyine', ku: 'بەیینە' },
  { number: 99, ar: 'الزلزلة', en: 'Az-Zalzalah', tr: 'Zilzâl', ku: 'زەلزەلە' },
  { number: 100, ar: 'العاديات', en: 'Al-Adiyat', tr: 'Âdiyât', ku: 'عادیات' },
  { number: 101, ar: 'القارعة', en: "Al-Qari'ah", tr: 'Kâria', ku: 'قاریعە' },
  { number: 102, ar: 'التكاثر', en: 'At-Takathur', tr: 'Tekâsür', ku: 'تەکاسور' },
  { number: 103, ar: 'العصر', en: 'Al-Asr', tr: 'Asr', ku: 'عەسر' },
  { number: 104, ar: 'الهمزة', en: 'Al-Humazah', tr: 'Hümeze', ku: 'هومەزە' },
  { number: 105, ar: 'الفيل', en: 'Al-Fil', tr: 'Fîl', ku: 'فیل' },
  { number: 106, ar: 'قريش', en: 'Quraysh', tr: 'Kureyş', ku: 'قورەیش' },
  { number: 107, ar: 'الماعون', en: "Al-Ma'un", tr: 'Mâûn', ku: 'ماعوون' },
  { number: 108, ar: 'الكوثر', en: 'Al-Kawthar', tr: 'Kevser', ku: 'کەوسەر' },
  { number: 109, ar: 'الكافرون', en: 'Al-Kafirun', tr: 'Kâfirûn', ku: 'کافیرون' },
  { number: 110, ar: 'النصر', en: 'An-Nasr', tr: 'Nasr', ku: 'نەسر' },
  { number: 111, ar: 'المسد', en: 'Al-Masad', tr: 'Tebbet', ku: 'مەسەد' },
  { number: 112, ar: 'الإخلاص', en: 'Al-Ikhlas', tr: 'İhlâs', ku: 'ئیخلاس' },
  { number: 113, ar: 'الفلق', en: 'Al-Falaq', tr: 'Felak', ku: 'فەلەق' },
  { number: 114, ar: 'الناس', en: 'An-Nas', tr: 'Nâs', ku: 'ناس' },
];

const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

function normalizeSurahKey(raw: string): string {
  return raw
    .trim()
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/^(?:سورة|سوره)\s+/, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

const SURAH_BY_NUMBER = new Map<number, SurahLocalizedEntry>();
const SURAH_BY_AR_KEY = new Map<string, SurahLocalizedEntry>();

for (const entry of SURAH_NAMES_I18N) {
  SURAH_BY_NUMBER.set(entry.number, entry);
  SURAH_BY_AR_KEY.set(normalizeSurahKey(entry.ar), entry);
}

// Common Arabic spelling aliases for certain surahs
const SURAH_ALIASES: Record<string, number> = {
  'الانشراح': 94,
  'الم نشرح': 94,
  'تبت': 111,
  'اللهب': 111,
  'المومن': 40,
  'براءة': 9,
  'براءه': 9,
  'الدهر': 76,
  'بني اسرائيل': 17,
  'بني اسراييل': 17,
  'ال قريش': 106,
  'سورة ياسين': 36,
  'ياسين': 36,
};

for (const [alias, num] of Object.entries(SURAH_ALIASES)) {
  const found = SURAH_BY_NUMBER.get(num);
  if (found) {
    SURAH_BY_AR_KEY.set(normalizeSurahKey(alias), found);
  }
}

export function findSurahEntry(surahNumberOrName: number | string): SurahLocalizedEntry | undefined {
  if (typeof surahNumberOrName === 'number') {
    return SURAH_BY_NUMBER.get(surahNumberOrName);
  }
  const trimmed = surahNumberOrName.trim();
  if (!trimmed) return undefined;
  const asNum = Number(trimmed);
  if (Number.isInteger(asNum) && asNum >= 1 && asNum <= 114) {
    return SURAH_BY_NUMBER.get(asNum);
  }
  const normalized = normalizeSurahKey(trimmed);
  return SURAH_BY_AR_KEY.get(normalized);
}

/**
 * Returns the localized Surah name WITHOUT the word "Surah" / "سورة".
 * e.g. (2, 'en') -> "Al-Baqarah", (2, 'tr') -> "Bakara", (2, 'ku') -> "بەقەرە", (2, 'ar') -> "البقرة"
 */
export function getLocalizedSurahName(
  surahNumberOrName: number | string,
  language: Language
): string {
  const entry = findSurahEntry(surahNumberOrName);
  if (!entry) {
    return typeof surahNumberOrName === 'string' ? surahNumberOrName : String(surahNumberOrName);
  }
  return entry[language] || entry.ar;
}

/**
 * Returns the localized Surah title WITH the word "Surah" in natural grammar for each language:
 * - ar: "سورة البقرة"
 * - en: "Surah Al-Baqarah"
 * - tr: "Bakara Suresi"
 * - ku: "سوورەتی بەقەرە"
 */
export function formatLocalizedSurahLabel(
  surahNumberOrName: number | string,
  language: Language
): string {
  const name = getLocalizedSurahName(surahNumberOrName, language);
  if (language === 'ar') return `سورة ${name}`;
  if (language === 'en') return `Surah ${name}`;
  if (language === 'tr') return `${name} Suresi`;
  if (language === 'ku') return `سوورەتی ${name}`;
  return `سورة ${name}`;
}

/* ============================================================================
 * Localized Digits, Numbers, and Calendar (Gregorian + Hijri) Helpers
 * ============================================================================ */

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

const LATIN_TO_ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toLatinDigits(value: string | number): string {
  return String(value).replace(/[٠-٩۰-۹]/g, (d) => ARABIC_INDIC_MAP[d] ?? d);
}

export function toArabicIndicDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => LATIN_TO_ARABIC_INDIC[Number(d)] ?? d);
}

/**
 * Formats digits appropriately per language:
 * - en, tr: Latin digits (0-9)
 * - ar, ku: Standard Latin/Arabic digits matching UI conventions (preserves clean readability)
 * Specifically ensures Arabic-Indic digits are always normalized to Latin 0-9 in English and Turkish.
 */
export function formatLocalizedDigits(value: string | number, language: Language): string {
  if (language === 'en' || language === 'tr') {
    return toLatinDigits(value);
  }
  return String(value);
}

export function formatLocalizedNumber(n: number, language: Language): string {
  const localeCandidates =
    language === 'en' ? ['en-US'] :
    language === 'tr' ? ['tr-TR'] :
    language === 'ku' ? ['ckb', 'ar-IQ'] :
    ['ar-EG'];
  for (const locale of localeCandidates) {
    try {
      const formatted = new Intl.NumberFormat(locale).format(n);
      return language === 'en' || language === 'tr' ? toLatinDigits(formatted) : formatted;
    } catch {
      // try next fallback locale
    }
  }
  return String(n);
}

export const WEEKDAYS_BY_LANG: Record<Language, readonly string[]> = {
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  ku: ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'],
};

export const GREGORIAN_MONTHS_BY_LANG: Record<Language, readonly string[]> = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  ku: ['کانوونی دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران', 'تەمموز', 'ئاب', 'ئەیلوول', 'تشرینی یەکەم', 'تشرینی دووەم', 'کانوونی یەکەم'],
};

export const HIJRI_MONTHS_BY_LANG: Record<Language, readonly string[]> = {
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
  en: ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'],
  tr: ['Muharrem', 'Safer', 'Rebîülevvel', 'Rebîülâhir', 'Cemâziyelevvel', 'Cemâziyelâhir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'],
  ku: ['موحەڕڕەم', 'سەفەر', 'ڕەبیعولئەووەل', 'ڕەبیعولئاخیر', 'جومادەلئولا', 'جومادەلئاخیر', 'ڕەجەب', 'شەعبان', 'ڕەمەزان', 'شەووەل', 'زولقەعدە', 'زولحیججە'],
};

/**
 * Localizes Arabic 12-hour formatted time strings such as "04:35 ص" or "06:15 م".
 */
export function localizeTimeString(timeStr: string, language: Language): string {
  if (!timeStr) return timeStr;
  if (language === 'ar') return timeStr;
  const clean = toLatinDigits(timeStr).trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(ص|م|AM|PM)?$/i);
  if (!match) {
    if (language === 'en') return clean.replace(/\s*ص\b/g, ' AM').replace(/\s*م\b/g, ' PM');
    if (language === 'tr') return clean.replace(/\s*ص\b/g, ' ÖÖ').replace(/\s*م\b/g, ' ÖS');
    if (language === 'ku') return clean.replace(/\s*ص\b/g, ' پ.ن').replace(/\s*م\b/g, ' د.ن');
    return clean;
  }
  const h12 = Number(match[1]);
  const mm = match[2];
  const ss = match[3] ? `:${match[3]}` : '';
  const period = (match[4] || '').toUpperCase();
  const isPM = period === 'م' || period === 'PM';
  const isAM = period === 'ص' || period === 'AM';

  if (language === 'tr') {
    let h24 = h12;
    if (isPM && h12 < 12) h24 = h12 + 12;
    if (isAM && h12 === 12) h24 = 0;
    return `${String(h24).padStart(2, '0')}:${mm}${ss}`;
  }
  if (language === 'en') {
    const suffix = isPM ? ' PM' : isAM ? ' AM' : '';
    return `${String(h12).padStart(2, '0')}:${mm}${ss}${suffix}`;
  }
  if (language === 'ku') {
    const suffix = isPM ? ' د.ن' : isAM ? ' پ.ن' : '';
    return `${String(h12).padStart(2, '0')}:${mm}${ss}${suffix}`;
  }
  return timeStr;
}

/**
 * Localizes Arabic prayer countdown strings like "02 ساعة و 15 دقيقة" or "3 ساعات و 10 دقائق".
 */
export function localizeDurationString(durationStr: string, language: Language): string {
  if (!durationStr || language === 'ar') return durationStr;
  const latin = toLatinDigits(durationStr).trim();
  const hmMatch = latin.match(/^(\d+)\s*(?:ساعة|ساعات|س)\s*و\s*(\d+)\s*(?:دقيقة|دقائق|د)$/);
  if (hmMatch) {
    const h = Number(hmMatch[1]);
    const m = Number(hmMatch[2]);
    if (language === 'en') {
      const hUnit = h === 1 ? 'hr' : 'hrs';
      const mUnit = m === 1 ? 'min' : 'mins';
      return `${h} ${hUnit} ${m} ${mUnit}`;
    }
    if (language === 'tr') return `${h} sa ${m} dk`;
    if (language === 'ku') return `${h} کاتژمێر و ${m} خولەک`;
  }
  const mOnly = latin.match(/^(\d+)\s*(?:دقيقة|دقائق|د)$/);
  if (mOnly) {
    const m = Number(mOnly[1]);
    if (language === 'en') return `${m} ${m === 1 ? 'min' : 'mins'}`;
    if (language === 'tr') return `${m} dk`;
    if (language === 'ku') return `${m} خولەک`;
  }
  return latin;
}

/**
 * Formats Gregorian date cleanly and accurately in all 4 languages,
 * including Kurdish Sorani where browsers often lack full Intl locale data.
 */
export function formatLocalizedGregorianDate(
  date: Date,
  language: Language,
  options?: { includeWeekday?: boolean; short?: boolean }
): string {
  const day = date.getDate();
  const monthIdx = date.getMonth();
  const year = date.getFullYear();
  const weekday = WEEKDAYS_BY_LANG[language][date.getDay()];
  const month = GREGORIAN_MONTHS_BY_LANG[language][monthIdx];
  const includeWeekday = options?.includeWeekday ?? true;

  if (language === 'en') {
    return includeWeekday ? `${weekday}, ${month} ${day}, ${year}` : `${month} ${day}, ${year}`;
  }
  if (language === 'tr') {
    return includeWeekday ? `${day} ${month} ${year} ${weekday}` : `${day} ${month} ${year}`;
  }
  if (language === 'ku') {
    return includeWeekday ? `${weekday}، ${day}ی ${month}ی ${year}` : `${day}ی ${month}ی ${year}`;
  }
  return includeWeekday ? `${weekday}، ${day} ${month} ${year}` : `${day} ${month} ${year}`;
}

/**
 * Computes Hijri calendar parts using Intl Islamic Umm al-Qura calendar
 * and formats them naturally in all 4 languages.
 */
export function formatLocalizedHijriDate(
  date: Date,
  language: Language,
  options?: { includeWeekday?: boolean; dayAdjustment?: number }
): string {
  const adjusted = options?.dayAdjustment
    ? new Date(date.getTime() + options.dayAdjustment * 86400000)
    : date;
  const includeWeekday = options?.includeWeekday ?? false;
  const weekday = WEEKDAYS_BY_LANG[language][adjusted.getDay()];

  let hDay = 1;
  let hMonth = 1;
  let hYear = 1446;

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adjusted);

    const dPart = parts.find((p) => p.type === 'day')?.value;
    const mPart = parts.find((p) => p.type === 'month')?.value;
    const yPart = parts.find((p) => p.type === 'year')?.value;
    if (dPart && mPart && yPart) {
      hDay = Number(toLatinDigits(dPart)) || 1;
      hMonth = Math.min(12, Math.max(1, Number(toLatinDigits(mPart)) || 1));
      hYear = Number(toLatinDigits(yPart)) || 1446;
    }
  } catch {
    // Fallback to standard islamic calendar
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      }).formatToParts(adjusted);
      hDay = Number(toLatinDigits(parts.find((p) => p.type === 'day')?.value || '1')) || 1;
      hMonth = Math.min(12, Math.max(1, Number(toLatinDigits(parts.find((p) => p.type === 'month')?.value || '1')) || 1));
      hYear = Number(toLatinDigits(parts.find((p) => p.type === 'year')?.value || '1446')) || 1446;
    } catch {
      // keep safe defaults
    }
  }

  const monthName = HIJRI_MONTHS_BY_LANG[language][hMonth - 1] || HIJRI_MONTHS_BY_LANG[language][0];

  if (language === 'en') {
    const base = `${hDay} ${monthName} ${hYear} AH`;
    return includeWeekday ? `${weekday}, ${base}` : base;
  }
  if (language === 'tr') {
    const base = `${hDay} ${monthName} ${hYear}`;
    return includeWeekday ? `${base} ${weekday}` : base;
  }
  if (language === 'ku') {
    const base = `${hDay}ی ${monthName}ی ${hYear} کۆچی`;
    return includeWeekday ? `${weekday}، ${base}` : base;
  }
  const base = `${hDay} ${monthName} ${hYear} هـ`;
  return includeWeekday ? `${weekday}، ${base}` : base;
}
