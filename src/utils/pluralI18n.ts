import { Language } from './i18n';
import { formatLocalizedNumber } from './surahNamesI18n';

export type CountUnitKey =
  | 'book'
  | 'work'
  | 'volume'
  | 'page'
  | 'author'
  | 'pdfFile'
  | 'hadith'
  | 'route'
  | 'topic'
  | 'source'
  | 'surah'
  | 'ayah'
  | 'narrator'
  | 'hiddenNode'
  | 'category';

/**
 * Proper grammatical count + unit formatting across Arabic, English, Turkish, and Sorani Kurdish.
 * - English: strict singular/plural (1 Book vs 167 Books, 1 Volume vs 4 Volumes).
 * - Turkish: Latin digits + clean singular noun after numerals (167 Kitap, 4 Cilt).
 * - Sorani Kurdish: Kurdish/Eastern numerals + natural Sorani noun (١٦٧ کتێب، ٤ بەرگ).
 * - Arabic: accurate Arabic count agreement (كتاب واحد / كتابان / 3 كتب / 167 كتاباً).
 */
export function formatLocalizedUnitCount(
  count: number,
  unit: CountUnitKey,
  language: Language
): string {
  const n = Math.max(0, Math.round(Number(count) || 0));
  const numStr = formatLocalizedNumber(n, language);

  if (language === 'en') {
    const enUnits: Record<CountUnitKey, [string, string]> = {
      book: ['Book', 'Books'],
      work: ['Work', 'Works'],
      volume: ['Volume', 'Volumes'],
      page: ['Page', 'Pages'],
      author: ['Author', 'Authors'],
      pdfFile: ['PDF file', 'PDF files'],
      hadith: ['Hadith', 'Hadiths'],
      route: ['Route', 'Routes'],
      topic: ['Topic', 'Topics'],
      source: ['Source', 'Sources'],
      surah: ['Surah', 'Surahs'],
      ayah: ['Verse', 'Verses'],
      narrator: ['Narrator', 'Narrators'],
      hiddenNode: ['hidden', 'hidden'],
      category: ['Category', 'Categories']
    };
    const [sing, plur] = enUnits[unit];
    return `${numStr} ${n === 1 ? sing : plur}`;
  }

  if (language === 'tr') {
    const trUnits: Record<CountUnitKey, string> = {
      book: 'Kitap',
      work: 'Eser',
      volume: 'Cilt',
      page: 'Sayfa',
      author: 'Müellif',
      pdfFile: 'PDF dosyası',
      hadith: 'Hadis',
      route: 'Tarîk',
      topic: 'Mesele',
      source: 'Kaynak',
      surah: 'Sure',
      ayah: 'Ayet',
      narrator: 'Râvi',
      hiddenNode: 'gizli',
      category: 'Kategori'
    };
    return `${numStr} ${trUnits[unit]}`;
  }

  if (language === 'ku') {
    const kuUnits: Record<CountUnitKey, string> = {
      book: 'کتێب',
      work: 'بەرهەم',
      volume: 'بەرگ',
      page: 'لاپەڕە',
      author: 'نووسەر',
      pdfFile: 'فایلی PDF',
      hadith: 'فەرموودە',
      route: 'ڕێچکە',
      topic: 'بابەت',
      source: 'سەرچاوە',
      surah: 'سوورەت',
      ayah: 'ئایەت',
      narrator: 'گێڕەرەوە',
      hiddenNode: 'شاردراوە',
      category: 'بەش'
    };
    return `${numStr} ${kuUnits[unit]}`;
  }

  // Arabic grammatical agreement
  const arForms: Record<CountUnitKey, { one: string; two: string; few: string; many: string }> = {
    book: { one: 'كتاب واحد', two: 'كتابان', few: 'كتب', many: 'كتاباً' },
    work: { one: 'مؤلف واحد', two: 'مؤلفان', few: 'مؤلفات', many: 'مؤلفاً' },
    volume: { one: 'مجلد واحد', two: 'مجلدان', few: 'مجلدات', many: 'مجلداً' },
    page: { one: 'صفحة واحدة', two: 'صفحتان', few: 'صفحات', many: 'صفحة' },
    author: { one: 'مؤلف واحد', two: 'مؤلفان', few: 'مؤلفين', many: 'مؤلفاً' },
    pdfFile: { one: 'ملف PDF واحد', two: 'ملفا PDF', few: 'ملفات PDF', many: 'ملف PDF' },
    hadith: { one: 'حديث واحد', two: 'حديثان', few: 'أحاديث', many: 'حديثاً' },
    route: { one: 'طريق واحد', two: 'طريقان', few: 'طرق', many: 'طريقاً' },
    topic: { one: 'مسألة واحدة', two: 'مسألتان', few: 'مسائل', many: 'مسألة' },
    source: { one: 'مصدر واحد', two: 'مصدران', few: 'مصادر', many: 'مصدر' },
    surah: { one: 'سورة واحدة', two: 'سورتان', few: 'سور', many: 'سورة' },
    ayah: { one: 'آية واحدة', two: 'آيتان', few: 'آيات', many: 'آية' },
    narrator: { one: 'راوٍ واحد', two: 'راويان', few: 'رواة', many: 'راوياً' },
    hiddenNode: { one: '١ مطوي', two: '٢ مطويان', few: 'مطوي', many: 'مطوي' },
    category: { one: 'تخصص واحد', two: 'تخصصان', few: 'تخصصات', many: 'تخصصاً' }
  };
  const f = arForms[unit];
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  if (n >= 3 && n <= 10) return `${n} ${f.few}`;
  return `${n} ${f.many}`;
}
