import type { Language } from '../utils/i18n';

export type RiwayahEditionId =
  | 'hafs'
  | 'warsh'
  | 'qalun'
  | 'duri'
  | 'susi'
  | 'shubah'
  | 'bazzi';

export type MushafEditionId = 'madinah' | 'shamarli' | RiwayahEditionId;

export interface LocalizedEditionText {
  name: string;
  shortName: string;
  description: string;
}

export interface MushafEditionDefinition {
  id: MushafEditionId;
  kind: 'image' | 'riwayah';
  name: string;
  shortName: string;
  description: string;
  localizedNames: Record<Language, LocalizedEditionText>;
  minPage: number;
  maxPage: number;
  aspectWidth: number;
  aspectHeight: number;
  lastPageStorageKey: string;
  getImageUrl: (page: number) => string;
  jsonUrl?: string;
  fontUrl?: string;
  fontFamily?: string;
  expectedAyahCount?: number;
  supportsAudioAndTarteel: boolean;
}

export interface ShamarliHizbEntry {
  hizb: number;
  page: number;
  juz: number;
  surah: number;
}

const QURAN_FOUNDATION_MADANI_CDN_BASE = 'https://files.quran.app/hafs/madani/width_1024';
const SHAMARLI_RAW_PAGES_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli/main/pages';

export const RIWAYAT_DATA_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-riwayat/main/data/riwayat/';
export const RIWAYAT_FONTS_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-riwayat/main/fonts/riwayat/';

export const MUSHAF_EDITION_STORAGE_KEY = 'nur_mushaf_edition_v2';
export const LEGACY_MUSHAF_EDITION_STORAGE_KEY = 'mushafEdition';

/**
 * Start pages for Surahs 1..114 in the authentic 522-page Shamarli Mushaf (2..522).
 */
export const SHAMARLI_SURAH_START_PAGES: readonly number[] = [
  2, 3, 42, 64, 87, 105, 123, 144, 153, 169, 181, 193, 204, 210, 216, 221, 233, 243, 253, 260,
  268, 276, 284, 291, 300, 306, 315, 323, 332, 338, 343, 347, 349, 358, 364, 369, 374, 380, 385,
  392, 400, 405, 411, 417, 419, 422, 427, 430, 434, 437, 439, 442, 444, 447, 449, 452, 455, 459,
  462, 465, 468, 469, 470, 472, 474, 476, 478, 480, 482, 484, 486, 488, 490, 491, 493, 494, 496,
  498, 499, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 512, 513, 513, 514, 514,
  515, 515, 516, 517, 517, 518, 518, 519, 519, 519, 520, 520, 520, 521, 521, 522, 522, 522
];

/**
 * Start pages for Ajzaa 1..30 in the 522-page Shamarli Mushaf (2..522).
 */
export const SHAMARLI_JUZ_START_PAGES: readonly number[] = [
  2, 20, 36, 52, 68, 84, 99, 116, 132, 148, 164, 181, 199, 216, 233, 250, 268, 284, 302, 320,
  336, 353, 370, 388, 404, 423, 440, 459, 478, 498
];

/**
 * Verified Hizb 1..60 start pages in the authentic 522-page Shamarli Mushaf.
 */
export const SHAMARLI_HIZB_START_PAGES: readonly number[] = [
  2, 12, 20, 28, 36, 44, 52, 60, 68, 76, 84, 92, 99, 108, 116, 123, 132, 141, 148, 157,
  164, 172, 181, 189, 199, 207, 216, 225, 233, 242, 250, 260, 268, 276, 284, 293, 302, 310, 320, 328,
  336, 345, 353, 361, 370, 379, 388, 396, 404, 412, 423, 432, 440, 449, 459, 469, 478, 488, 498, 508
];

export function getShamarliSurahStartPage(surahNumber: number): number {
  const idx = Math.max(0, Math.min(SHAMARLI_SURAH_START_PAGES.length - 1, Math.floor(surahNumber) - 1));
  return SHAMARLI_SURAH_START_PAGES[idx] ?? 2;
}

export function getShamarliSurahNumberForPage(page: number): number {
  const safePage = Math.max(1, Math.min(522, Math.floor(page) || 2));
  const exactIndex = SHAMARLI_SURAH_START_PAGES.findIndex((startP) => startP === safePage);
  if (exactIndex !== -1) {
    return exactIndex + 1;
  }
  for (let i = SHAMARLI_SURAH_START_PAGES.length - 1; i >= 0; i--) {
    if (SHAMARLI_SURAH_START_PAGES[i] <= safePage) {
      return i + 1;
    }
  }
  return 1;
}

export function getShamarliJuzForPage(page: number): number {
  const safePage = Math.max(1, Math.min(522, Math.floor(page) || 2));
  for (let i = SHAMARLI_JUZ_START_PAGES.length - 1; i >= 0; i--) {
    if (SHAMARLI_JUZ_START_PAGES[i] <= safePage) {
      return i + 1;
    }
  }
  return 1;
}

/**
 * Exact 60 Hizbs mapped directly from SHAMARLI_HIZB_START_PAGES (no midpoint or approximation).
 */
export const SHAMARLI_60_HIZBS: readonly ShamarliHizbEntry[] = SHAMARLI_HIZB_START_PAGES.map(
  (page, idx) => {
    const hizb = idx + 1;
    return {
      hizb,
      page,
      juz: getShamarliJuzForPage(page),
      surah: getShamarliSurahNumberForPage(page)
    };
  }
);

export function getShamarliHizbForPage(page: number): ShamarliHizbEntry {
  const safePage = Math.max(1, Math.min(522, Math.floor(page) || 2));
  for (let i = SHAMARLI_60_HIZBS.length - 1; i >= 0; i--) {
    if (SHAMARLI_60_HIZBS[i].page <= safePage) {
      return SHAMARLI_60_HIZBS[i];
    }
  }
  return SHAMARLI_60_HIZBS[0];
}

function createRiwayahEdition(opts: {
  id: RiwayahEditionId;
  jsonFile: string;
  fontFile: string;
  fontFamily: string;
  ayahCount: number;
  supportsAudioAndTarteel: boolean;
  localizedNames: Record<Language, LocalizedEditionText>;
}): MushafEditionDefinition {
  return {
    id: opts.id,
    kind: 'riwayah',
    name: opts.localizedNames.ar.name,
    shortName: opts.localizedNames.ar.shortName,
    description: opts.localizedNames.ar.description,
    localizedNames: opts.localizedNames,
    minPage: 1,
    maxPage: 604,
    aspectWidth: 1024,
    aspectHeight: 1656,
    lastPageStorageKey: `nur_mushaf_last_page_${opts.id}`,
    getImageUrl: () => '',
    jsonUrl: `${RIWAYAT_DATA_BASE}${opts.jsonFile}`,
    fontUrl: `${RIWAYAT_FONTS_BASE}${opts.fontFile}`,
    fontFamily: opts.fontFamily,
    expectedAyahCount: opts.ayahCount,
    supportsAudioAndTarteel: opts.supportsAudioAndTarteel
  };
}

/**
 * Single extensible registry of supported Mushaf editions (Madinah 604 + Shamarli 522 + 7 King Fahd Complex Riwayat).
 * Adding another Mushaf edition in the future only requires appending to this array.
 */
export const MUSHAF_EDITIONS: readonly MushafEditionDefinition[] = [
  {
    id: 'madinah',
    kind: 'image',
    name: 'المدينة (العثماني) 604',
    shortName: 'المدينة (العثماني)',
    description: '٦٠٤ صفحة · مصحف المدينة النبوية',
    localizedNames: {
      ar: {
        name: 'المدينة (العثماني) 604',
        shortName: 'المدينة (العثماني)',
        description: '٦٠٤ صفحة · مصحف المدينة النبوية'
      },
      en: {
        name: 'Madinah (Uthmani) 604',
        shortName: 'Madinah (Uthmani)',
        description: '604 pages · Madinah Mushaf'
      },
      tr: {
        name: 'Medine (Osmani) 604',
        shortName: 'Medine (Osmani)',
        description: '604 sayfa · Medine Mushafı'
      },
      ku: {
        name: 'مەدینە (عوسمانی) 604',
        shortName: 'مەدینە (عوسمانی)',
        description: '٦٠٤ لاپەڕە · قورئانی مەدینە'
      }
    },
    minPage: 1,
    maxPage: 604,
    aspectWidth: 1024,
    aspectHeight: 1656,
    lastPageStorageKey: 'nur_mushaf_last_page',
    getImageUrl: (page: number) => {
      const safePage = Math.max(1, Math.min(604, Math.floor(page) || 1));
      return `${QURAN_FOUNDATION_MADANI_CDN_BASE}/page${String(safePage).padStart(3, '0')}.png`;
    },
    supportsAudioAndTarteel: true
  },
  {
    id: 'shamarli',
    kind: 'image',
    name: 'الشمرلي الأصلي 522',
    shortName: 'الشمرلي الأصلي',
    description: '٥٢٢ صفحة · طبعة الشمرلي (٢–٥٢٢)',
    localizedNames: {
      ar: {
        name: 'الشمرلي الأصلي 522',
        shortName: 'الشمرلي الأصلي',
        description: '٥٢٢ صفحة · طبعة الشمرلي (٢–٥٢٢)'
      },
      en: {
        name: 'Original Shamarli 522',
        shortName: 'Shamarli',
        description: '522 pages · Shamarli Edition (2–522)'
      },
      tr: {
        name: 'Orijinal Şemerli 522',
        shortName: 'Şemerli',
        description: '522 sayfa · Şemerli Baskısı (2–522)'
      },
      ku: {
        name: 'شەمەرلی ڕەسەن 522',
        shortName: 'شەمەرلی',
        description: '٥٢٢ لاپەڕە · چاپی شەمەرلی (٢–٥٢٢)'
      }
    },
    minPage: 2,
    maxPage: 522,
    aspectWidth: 1240,
    aspectHeight: 1754,
    lastPageStorageKey: 'nur_mushaf_last_page_shamarli',
    getImageUrl: (page: number) => {
      const safePage = Math.max(2, Math.min(522, Math.floor(page) || 2));
      return `${SHAMARLI_RAW_PAGES_BASE}/${String(safePage).padStart(3, '0')}.jpg`;
    },
    supportsAudioAndTarteel: true
  },
  createRiwayahEdition({
    id: 'hafs',
    jsonFile: 'hafs.json',
    fontFile: 'kfgqpc-hafs-v30.ttf',
    fontFamily: 'KFGQPCHafsRiwayahV30',
    ayahCount: 6236,
    supportsAudioAndTarteel: true,
    localizedNames: {
      ar: {
        name: 'حفص عن عاصم (نص المجمع)',
        shortName: 'حفص عن عاصم',
        description: '٦٠٤ صفحات · ٦٢٣٦ آية · مجمع الملك فهد'
      },
      en: {
        name: "Hafs 'an 'Asim (King Fahd Text)",
        shortName: "Hafs 'an 'Asim",
        description: '604 pages · 6236 ayahs · King Fahd Complex'
      },
      tr: {
        name: 'Hafs an Âsım (Kral Fehd Metni)',
        shortName: 'Hafs an Âsım',
        description: '604 sayfa · 6236 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'حەفس لە عاسمەوە (دەقی کۆمەڵگە)',
        shortName: 'حەفس لە عاسمەوە',
        description: '٦٠٤ لاپەڕە · ٦٢٣٦ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'warsh',
    jsonFile: 'warsh.json',
    fontFile: 'kfgqpc-warsh-v30.ttf',
    fontFamily: 'KFGQPCWarshRiwayahV30',
    ayahCount: 6214,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'ورش عن نافع',
        shortName: 'ورش عن نافع',
        description: '٦٠٤ صفحات · ٦٢١٤ آية · مجمع الملك فهد'
      },
      en: {
        name: "Warsh 'an Nafi'",
        shortName: "Warsh 'an Nafi'",
        description: '604 pages · 6214 ayahs · King Fahd Complex'
      },
      tr: {
        name: "Verş an Nâfi'",
        shortName: "Verş an Nâfi'",
        description: '604 sayfa · 6214 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'وەرش لە نافعەوە',
        shortName: 'وەرش لە نافعەوە',
        description: '٦٠٤ لاپەڕە · ٦٢١٤ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'qalun',
    jsonFile: 'qalun.json',
    fontFile: 'kfgqpc-qalun-v30.ttf',
    fontFamily: 'KFGQPCQalunRiwayahV30',
    ayahCount: 6214,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'قالون عن نافع',
        shortName: 'قالون عن نافع',
        description: '٦٠٤ صفحات · ٦٢١٤ آية · مجمع الملك فهد'
      },
      en: {
        name: "Qalun 'an Nafi'",
        shortName: "Qalun 'an Nafi'",
        description: '604 pages · 6214 ayahs · King Fahd Complex'
      },
      tr: {
        name: "Kâlûn an Nâfi'",
        shortName: "Kâlûn an Nâfi'",
        description: '604 sayfa · 6214 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'قالوون لە نافعەوە',
        shortName: 'قالوون لە نافعەوە',
        description: '٦٠٤ لاپەڕە · ٦٢١٤ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'duri',
    jsonFile: 'duri.json',
    fontFile: 'kfgqpc-duri-v20.ttf',
    fontFamily: 'KFGQPCDuriRiwayahV20',
    ayahCount: 6217,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'الدوري عن أبي عمرو',
        shortName: 'الدوري عن أبي عمرو',
        description: '٦٠٤ صفحات · ٦٢١٧ آية · مجمع الملك فهد'
      },
      en: {
        name: "Ad-Duri 'an Abi 'Amr",
        shortName: "Ad-Duri 'an Abi 'Amr",
        description: '604 pages · 6217 ayahs · King Fahd Complex'
      },
      tr: {
        name: 'Ed-Dûrî an Ebî Amr',
        shortName: 'Ed-Dûrî an Ebî Amr',
        description: '604 sayfa · 6217 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'دوری لە ئەبو عەمرەوە',
        shortName: 'دوری لە ئەبو عەمرەوە',
        description: '٦٠٤ لاپەڕە · ٦٢١٧ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'susi',
    jsonFile: 'susi.json',
    fontFile: 'kfgqpc-susi-v30.ttf',
    fontFamily: 'KFGQPCSusiRiwayahV30',
    ayahCount: 6218,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'السوسي عن أبي عمرو',
        shortName: 'السوسي عن أبي عمرو',
        description: '٦٠٤ صفحات · ٦٢١٨ آية · مجمع الملك فهد'
      },
      en: {
        name: "As-Susi 'an Abi 'Amr",
        shortName: "As-Susi 'an Abi 'Amr",
        description: '604 pages · 6218 ayahs · King Fahd Complex'
      },
      tr: {
        name: 'Es-Sûsî an Ebî Amr',
        shortName: 'Es-Sûsî an Ebî Amr',
        description: '604 sayfa · 6218 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'سوسی لە ئەبو عەمرەوە',
        shortName: 'سوسی لە ئەبو عەمرەوە',
        description: '٦٠٤ لاپەڕە · ٦٢١٨ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'shubah',
    jsonFile: 'shubah.json',
    fontFile: 'kfgqpc-shubah-v30.ttf',
    fontFamily: 'KFGQPCShubahRiwayahV30',
    ayahCount: 6236,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'شعبة عن عاصم',
        shortName: 'شعبة عن عاصم',
        description: '٦٠٤ صفحات · ٦٢٣٦ آية · مجمع الملك فهد'
      },
      en: {
        name: "Shu'bah 'an 'Asim",
        shortName: "Shu'bah 'an 'Asim",
        description: '604 pages · 6236 ayahs · King Fahd Complex'
      },
      tr: {
        name: "Şu'be an Âsım",
        shortName: "Şu'be an Âsım",
        description: '604 sayfa · 6236 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'شوعبە لە عاسمەوە',
        shortName: 'شوعبە لە عاسمەوە',
        description: '٦٠٤ لاپەڕە · ٦٢٣٦ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  }),
  createRiwayahEdition({
    id: 'bazzi',
    jsonFile: 'bazzi.json',
    fontFile: 'kfgqpc-bazzi-v30.ttf',
    fontFamily: 'KFGQPCBazziRiwayahV30',
    ayahCount: 6220,
    supportsAudioAndTarteel: false,
    localizedNames: {
      ar: {
        name: 'البزي عن ابن كثير',
        shortName: 'البزي عن ابن كثير',
        description: '٦٠٤ صفحات · ٦٢٢٠ آية · مجمع الملك فهد'
      },
      en: {
        name: 'Al-Bazzi \'an Ibn Kathir',
        shortName: 'Al-Bazzi',
        description: '604 pages · 6220 ayahs · King Fahd Complex'
      },
      tr: {
        name: 'El-Bezzî an İbn Kesîr',
        shortName: 'El-Bezzî',
        description: '604 sayfa · 6220 ayet · Kral Fehd Matbaası'
      },
      ku: {
        name: 'بەززی لە ئیبن کەسیرەوە',
        shortName: 'بەززی',
        description: '٦٠٤ لاپەڕە · ٦٢٢٠ ئایەت · کۆمەڵگەی مەلیک فەهد'
      }
    }
  })
];

export function isValidMushafEditionId(value: unknown): value is MushafEditionId {
  return MUSHAF_EDITIONS.some((ed) => ed.id === value);
}

export function isRiwayahEditionId(value: unknown): value is RiwayahEditionId {
  return MUSHAF_EDITIONS.some((ed) => ed.id === value && ed.kind === 'riwayah');
}

export function getMushafEdition(id: MushafEditionId): MushafEditionDefinition {
  return MUSHAF_EDITIONS.find((ed) => ed.id === id) || MUSHAF_EDITIONS[0];
}

export function getLocalizedMushafEditionMeta(
  edition: MushafEditionDefinition,
  language: Language
): LocalizedEditionText {
  return edition.localizedNames[language] || edition.localizedNames.ar;
}

export function loadSavedMushafEdition(): MushafEditionId {
  try {
    // Discard any legacy partial-font edition setting so previous values fall back to Madinah
    if (localStorage.getItem(LEGACY_MUSHAF_EDITION_STORAGE_KEY) !== null) {
      localStorage.removeItem(LEGACY_MUSHAF_EDITION_STORAGE_KEY);
    }
    const saved = localStorage.getItem(MUSHAF_EDITION_STORAGE_KEY);
    if (isValidMushafEditionId(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'madinah';
}

export function saveMushafEdition(id: MushafEditionId): void {
  try {
    localStorage.setItem(MUSHAF_EDITION_STORAGE_KEY, id);
    localStorage.removeItem(LEGACY_MUSHAF_EDITION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
