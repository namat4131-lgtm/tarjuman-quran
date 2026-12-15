import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface TanzilAyahRecord {
  globalNumber: number;
  surah: number;
  ayah: number;
  text: string; // Verbatim text from data/quran-tanzil-uthmani-1.1.txt
}

export interface PageAyahOutput {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surahNumber: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  byLine?: Record<number, string>;
}

export interface PageMetadataEntry {
  page: number;
  first: string;
  last: string;
  verses: Array<{
    surah: number;
    ayah: number;
    verseKey: string;
    juz: number;
    hizbQuarter: number;
    lines: number[];
  }>;
}

const SURAH_NAMES_AR: Record<number, string> = {
  1: 'الفاتحة', 2: 'البقرة', 3: 'آل عمران', 4: 'النساء', 5: 'المائدة', 6: 'الأنعام', 7: 'الأعراف',
  8: 'الأنفال', 9: 'التوبة', 10: 'يونس', 11: 'هود', 12: 'يوسف', 13: 'الرعد', 14: 'إبراهيم',
  15: 'الحجر', 16: 'النحل', 17: 'الإسراء', 18: 'الكهف', 19: 'مريم', 20: 'طه', 21: 'الأنبياء',
  22: 'الحج', 23: 'المؤمنون', 24: 'النور', 25: 'الفرقان', 26: 'الشعراء', 27: 'النمل', 28: 'القصص',
  29: 'العنكبوت', 30: 'الروم', 31: 'لقمان', 32: 'السجدة', 33: 'الأحزاب', 34: 'سبأ', 35: 'فاطر',
  36: 'يس', 37: 'الصافات', 38: 'ص', 39: 'الزمر', 40: 'غافر', 41: 'فصلت', 42: 'الشورى',
  43: 'الزخرف', 44: 'الدخان', 45: 'الجاثية', 46: 'الأحقاف', 47: 'محمد', 48: 'الفتح', 49: 'الحجرات',
  50: 'ق', 51: 'الذاريات', 52: 'الطور', 53: 'النجم', 54: 'القمر', 55: 'الرحمن', 56: 'الواقعة',
  57: 'الحديد', 58: 'المجادلة', 59: 'الحشر', 60: 'الممتحنة', 61: 'الصف', 62: 'الجمعة', 63: 'المنافقون',
  64: 'التغابن', 65: 'الطلاق', 66: 'التحريم', 67: 'الملك', 68: 'القلم', 69: 'الحاقة', 70: 'المعارج',
  71: 'نوح', 72: 'الجن', 73: 'المزمل', 74: 'المدثر', 75: 'القيامة', 76: 'الإنسان', 77: 'المرسلات',
  78: 'النبأ', 79: 'النازعات', 80: 'عبس', 81: 'التكوير', 82: 'الانفطار', 83: 'المطففين', 84: 'الانشقاق',
  85: 'البروج', 86: 'الطارق', 87: 'الأعلى', 88: 'الغاشية', 89: 'الفجر', 90: 'البلد', 91: 'الشمس',
  92: 'الليل', 93: 'الضحى', 94: 'الشرح', 95: 'التين', 96: 'العلق', 97: 'القدر', 98: 'البينة',
  99: 'الزلزلة', 100: 'العاديات', 101: 'القارعة', 102: 'التكاثر', 103: 'العصر', 104: 'الهمزة',
  105: 'الفيل', 106: 'قريش', 107: 'الماعون', 108: 'الكوثر', 109: 'الكافرون', 110: 'النصر',
  111: 'المسد', 112: 'الإخلاص', 113: 'الفلق', 114: 'الناس'
};

const SURAH_NAMES_EN: Record<number, string> = {
  1: 'Al-Fatiha', 2: 'Al-Baqarah', 3: 'Ali Imran', 4: 'An-Nisa', 5: 'Al-Maidah', 6: 'Al-Anam',
  7: 'Al-Araf', 8: 'Al-Anfal', 9: 'At-Tawba', 10: 'Yunus', 11: 'Hud', 12: 'Yusuf', 13: 'Ar-Rad',
  14: 'Ibrahim', 15: 'Al-Hijr', 16: 'An-Nahl', 17: 'Al-Isra', 18: 'Al-Kahf', 19: 'Maryam',
  20: 'Taha', 21: 'Al-Anbiya', 22: 'Al-Hajj', 23: 'Al-Muminun', 24: 'An-Nur', 25: 'Al-Furqan',
  26: 'Ash-Shuara', 27: 'An-Naml', 28: 'Al-Qasas', 29: 'Al-Ankabut', 30: 'Ar-Rum', 31: 'Luqman',
  32: 'As-Sajda', 33: 'Al-Ahzab', 34: 'Saba', 35: 'Fatir', 36: 'Ya-Sin', 37: 'As-Saffat',
  38: 'Sad', 39: 'Az-Zumar', 40: 'Ghafir', 41: 'Fussilat', 42: 'Ash-Shura', 43: 'Az-Zukhruf',
  44: 'Ad-Dukhan', 45: 'Al-Jathiyah', 46: 'Al-Ahqaf', 47: 'Muhammad', 48: 'Al-Fath',
  49: 'Al-Hujurat', 50: 'Qaf', 51: 'Adh-Dhariyat', 52: 'At-Tur', 53: 'An-Najm', 54: 'Al-Qamar',
  55: 'Ar-Rahman', 56: 'Al-Waqiah', 57: 'Al-Hadid', 58: 'Al-Mujadila', 59: 'Al-Hashr',
  60: 'Al-Mumtahanah', 61: 'As-Saff', 62: 'Al-Jumuah', 63: 'Al-Munafiqun', 64: 'At-Taghabun',
  65: 'At-Talaq', 66: 'At-Tahrim', 67: 'Al-Mulk', 68: 'Al-Qalam', 69: 'Al-Haqqah', 70: 'Al-Maarij',
  71: 'Nuh', 72: 'Al-Jinn', 73: 'Al-Muzzammil', 74: 'Al-Muddaththir', 75: 'Al-Qiyamah',
  76: 'Al-Insan', 77: 'Al-Mursalat', 78: 'An-Naba', 79: 'An-Naziat', 80: 'Abasa', 81: 'At-Takwir',
  82: 'Al-Infitar', 83: 'Al-Mutaffifin', 84: 'Al-Inshiqaq', 85: 'Al-Buruj', 86: 'At-Tariq',
  87: 'Al-Ala', 88: 'Al-Ghashiyah', 89: 'Al-Fajr', 90: 'Al-Balad', 91: 'Ash-Shams', 92: 'Al-Layl',
  93: 'Ad-Duha', 94: 'Ash-Sharh', 95: 'At-Tin', 96: 'Al-Alaq', 97: 'Al-Qadr', 98: 'Al-Bayyinah',
  99: 'Az-Zalzalah', 100: 'Al-Adiyat', 101: 'Al-Qariah', 102: 'At-Takathur', 103: 'Al-Asr',
  104: 'Al-Humazah', 105: 'Al-Fil', 106: 'Quraysh', 107: 'Al-Maun', 108: 'Al-Kawthar',
  109: 'Al-Kafirun', 110: 'An-Nasr', 111: 'Al-Masad', 112: 'Al-Ikhlas', 113: 'Al-Falaq', 114: 'An-Nas'
};

class TanzilQuranEngine {
  private ayahsByKey = new Map<string, TanzilAyahRecord>();
  private ayahsByGlobalNum: TanzilAyahRecord[] = [];
  private ayahsBySurah = new Map<number, TanzilAyahRecord[]>();
  private pagesMetadata: PageMetadataEntry[] = [];
  private pagesMetadataMap = new Map<number, PageMetadataEntry>();
  private versePageMap = new Map<string, number>();

  public fileSha256 = '';
  public fileSizeBytes = 0;
  public totalAyahs = 0;
  public totalSurahs = 0;
  public isInitialized = false;

  constructor() {
    this.init();
  }

  private init(): void {
    const filePath = path.resolve(process.cwd(), 'data/quran-tanzil-uthmani-1.1.txt');
    if (!fs.existsSync(filePath)) {
      console.error(`[TanzilEngine] Missing Tanzil file at: ${filePath}`);
      return;
    }

    const buffer = fs.readFileSync(filePath);
    this.fileSizeBytes = buffer.length;
    this.fileSha256 = crypto.createHash('sha256').update(buffer).digest('hex');

    const content = buffer.toString('utf8');
    const lines = content.split(/\r?\n/);

    let globalIndex = 0;
    const surahSet = new Set<number>();

    for (const rawLine of lines) {
      if (!/^[0-9]+\|[0-9]+\|/.test(rawLine)) {
        continue;
      }
      globalIndex++;
      const firstPipe = rawLine.indexOf('|');
      const secondPipe = rawLine.indexOf('|', firstPipe + 1);
      const surah = Number(rawLine.slice(0, firstPipe));
      const ayah = Number(rawLine.slice(firstPipe + 1, secondPipe));
      // STRICTLY VERBATIM text — do not normalize, strip, or alter diacritics/waqf/sajda
      const text = rawLine.slice(secondPipe + 1);

      const record: TanzilAyahRecord = {
        globalNumber: globalIndex,
        surah,
        ayah,
        text
      };

      this.ayahsByKey.set(`${surah}:${ayah}`, record);
      this.ayahsByGlobalNum.push(record);
      surahSet.add(surah);

      if (!this.ayahsBySurah.has(surah)) {
        this.ayahsBySurah.set(surah, []);
      }
      this.ayahsBySurah.get(surah)!.push(record);
    }

    this.totalAyahs = this.ayahsByGlobalNum.length;
    this.totalSurahs = surahSet.size;

    // Load pages metadata
    const metaPath = path.resolve(process.cwd(), 'data/quran-pages-metadata.json');
    if (fs.existsSync(metaPath)) {
      try {
        const rawMeta = fs.readFileSync(metaPath, 'utf8');
        this.pagesMetadata = JSON.parse(rawMeta);
        for (const p of this.pagesMetadata) {
          this.pagesMetadataMap.set(p.page, p);
          for (const v of p.verses || []) {
            this.versePageMap.set(v.verseKey, p.page);
          }
        }
      } catch (err) {
        console.error('[TanzilEngine] Error loading pages metadata:', err);
      }
    }

    this.isInitialized = true;
    console.log(
      `[TanzilEngine] Initialized: ${this.totalAyahs} ayahs across ${this.totalSurahs} surahs, ` +
        `file size=${this.fileSizeBytes} bytes, SHA-256=${this.fileSha256}`
    );
  }

  public getAyah(surah: number, ayah: number): TanzilAyahRecord | null {
    return this.ayahsByKey.get(`${surah}:${ayah}`) || null;
  }

  public getSurahAyahs(surah: number): Array<{ numberInSurah: number; text: string }> {
    const list = this.ayahsBySurah.get(surah) || [];
    return list.map((a) => ({
      numberInSurah: a.ayah,
      text: a.text
    }));
  }

  public getPageAyahs(page: number): PageAyahOutput[] {
    const meta = this.pagesMetadataMap.get(page);
    if (!meta || !meta.verses || meta.verses.length === 0) {
      return [];
    }

    return meta.verses.map((v) => {
      const rec = this.ayahsByKey.get(v.verseKey);
      const text = rec ? rec.text : '';
      const globalNumber = rec ? rec.globalNumber : (page - 1) * 10 + v.ayah;
      return {
        number: globalNumber,
        numberInSurah: v.ayah,
        text,
        juz: v.juz,
        hizbQuarter: v.hizbQuarter,
        surahNumber: v.surah,
        surah: {
          number: v.surah,
          name: SURAH_NAMES_AR[v.surah] || `سورة ${v.surah}`,
          englishName: SURAH_NAMES_EN[v.surah] || `Surah ${v.surah}`
        }
      };
    });
  }

  public getVerificationData() {
    const fiveVersesKeys = ['12:39', '12:41', '2:181', '8:6', '13:37'];
    const fiveVerses: Record<string, string> = {};
    for (const k of fiveVersesKeys) {
      const rec = this.ayahsByKey.get(k);
      fiveVerses[k] = rec ? rec.text : '';
    }

    const samplePages = [1, 57, 187, 293, 604];
    const samplePagesData: Record<
      number,
      { firstVerseKey: string; firstVerseText: string; lastVerseKey: string; lastVerseText: string; count: number }
    > = {};

    for (const p of samplePages) {
      const pAyahs = this.getPageAyahs(p);
      if (pAyahs.length > 0) {
        const first = pAyahs[0];
        const last = pAyahs[pAyahs.length - 1];
        samplePagesData[p] = {
          firstVerseKey: `${first.surahNumber}:${first.numberInSurah}`,
          firstVerseText: first.text,
          lastVerseKey: `${last.surahNumber}:${last.numberInSurah}`,
          lastVerseText: last.text,
          count: pAyahs.length
        };
      }
    }

    return {
      totalAyahs: this.totalAyahs,
      totalSurahs: this.totalSurahs,
      fileSizeBytes: this.fileSizeBytes,
      fileSha256: this.fileSha256,
      expectedSha256: '7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326',
      sha256Match: this.fileSha256 === '7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326',
      fiveVerses,
      samplePages: samplePagesData,
      attribution: {
        title: 'Tanzil Project — Uthmani text, Version 1.1',
        license: 'Creative Commons Attribution 3.0 (CC BY 3.0)',
        url: 'https://tanzil.net',
        docFile: 'data/quran-tanzil-ATTRIBUTION.md'
      }
    };
  }

  public searchTanzilAyahs(query: string, limit = 20) {
    const q = query.trim();
    if (!q) return [];
    const results: Array<{
      surahNumber: number;
      surahName: string;
      surahNameAr: string;
      ayahNumber: number;
      page: number;
      juz: number;
      textUthmani: string;
    }> = [];

    // Strip tashkeel & normalize ONLY for matching user search input; returned text remains 100% verbatim
    const normalizeCore = (s: string, daggerToAlif: boolean) =>
      (daggerToAlif ? s.replace(/\u0670/g, 'ا') : s.replace(/\u0670/g, ''))
        .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g, '')
        .replace(/ء(?=[ٱأإآا])/g, '')
        .replace(/[ٱأإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim();

    const cleanQNoDagger = normalizeCore(q, false);
    const cleanQDaggerAlif = normalizeCore(q, true);
    const qTokens = cleanQNoDagger.split(' ').filter((t) => t.length >= 2);
    if (!cleanQNoDagger) return [];

    const metaPageJuz = new Map<string, number>();
    for (const p of this.pagesMetadata) {
      for (const v of p.verses || []) {
        metaPageJuz.set(v.verseKey, v.juz);
      }
    }

    for (const rec of this.ayahsByGlobalNum) {
      const cleanAyahStrip = normalizeCore(rec.text, false);
      const cleanAyahAlif = normalizeCore(rec.text, true);
      const isDirectMatch =
        cleanAyahAlif.includes(cleanQDaggerAlif) ||
        cleanAyahStrip.includes(cleanQNoDagger) ||
        cleanAyahAlif.includes(cleanQNoDagger);
      const isTokenMatch =
        !isDirectMatch &&
        qTokens.length > 1 &&
        qTokens.every((tok) => cleanAyahAlif.includes(tok) || cleanAyahStrip.includes(tok));

      if (isDirectMatch || isTokenMatch) {
        const key = `${rec.surah}:${rec.ayah}`;
        const sName = SURAH_NAMES_AR[rec.surah] || `سورة ${rec.surah}`;
        results.push({
          surahNumber: rec.surah,
          surahName: sName,
          surahNameAr: sName,
          ayahNumber: rec.ayah,
          page: this.versePageMap.get(key) || 1,
          juz: metaPageJuz.get(key) || 1,
          textUthmani: rec.text
        });
        if (results.length >= limit) break;
      }
    }
    return results;
  }
}

export const tanzilQuranEngine = new TanzilQuranEngine();
