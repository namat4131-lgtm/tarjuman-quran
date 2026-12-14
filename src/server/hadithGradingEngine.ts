import type {
  HadithAttributeTag,
  IndexedScholarRuling,
  IsnadVerificationStatus,
  PrimaryHadithGrade
} from '../data/hadithEncyclopediaTypes.ts';

/**
 * Strict hardcoded allowlist of MIT / open-licensed scholar grading catalogs (fawazahmed0/hadith-api).
 * ZERO user-supplied URLs -> prevents SSRF completely.
 */
const GRADED_BOOK_URLS: Record<string, string> = {
  'abu-dawud': 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud.min.json',
  tirmidhi: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi.min.json',
  nasai: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nasai.min.json',
  'ibn-majah': 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-ibnmajah.min.json',
  malik: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-malik.min.json'
};

interface RawExternalGrade {
  name?: string;
  grade?: string;
}

interface RawExternalBook {
  hadiths?: Array<{
    hadithnumber?: number | string;
    arabicnumber?: number | string;
    grades?: RawExternalGrade[];
  }>;
}

const SCHOLAR_ARABIC_MAP: Record<string, { nameAr: string; sourcePrefix: string }> = {
  'Al-Albani': {
    nameAr: 'الشيخ محمد ناصر الدين الألباني',
    sourcePrefix: 'تحقيق وتخريج الألباني'
  },
  'Shuaib Al Arnaut': {
    nameAr: 'الشيخ شعيب الأرناؤوط',
    sourcePrefix: 'تحقيق دار الرسالة (شعيب الأرناؤوط)'
  },
  'Ahmad Muhammad Shakir': {
    nameAr: 'العلامة أحمد محمد شاكر',
    sourcePrefix: 'تحقيق جامع الترمذي لأحمد شاكر'
  },
  'Bashar Awad Maarouf': {
    nameAr: 'الدكتور بشار عواد معروف',
    sourcePrefix: 'تحقيق الجامع الكبير لبشار عواد'
  },
  'Muhammad Muhyi Al-Din Abdul Hamid': {
    nameAr: 'الشيخ محمد محيي الدين عبد الحميد',
    sourcePrefix: 'تحقيق سنن أبي داود لعبد الحميد'
  },
  'Abu Ghuddah': {
    nameAr: 'الشيخ عبد الفتاح أبو غدة',
    sourcePrefix: 'تحقيق سنن النسائي لأبي غدة'
  },
  'Muhammad Fouad Abd al-Baqi': {
    nameAr: 'الأستاذ محمد فؤاد عبد الباقي',
    sourcePrefix: 'تحقيق سنن ابن ماجه لعبد الباقي'
  },
  'Salim al-Hilali': {
    nameAr: 'الشيخ سليم الهلالي',
    sourcePrefix: 'تحقيق موطأ الإمام مالك'
  },
  'Zubair Ali Zai': {
    nameAr: 'الشيخ حافظ زبير علي زئي',
    sourcePrefix: 'تخريج الكتب الستة — دار السلام'
  }
};

const gradeMapCache = new Map<string, Map<number, RawExternalGrade[]>>();

export async function loadBookGradesMap(
  bookId: string
): Promise<Map<number, RawExternalGrade[]>> {
  const existing = gradeMapCache.get(bookId);
  if (existing) return existing;

  const url = GRADED_BOOK_URLS[bookId];
  const empty = new Map<number, RawExternalGrade[]>();
  if (!url) {
    gradeMapCache.set(bookId, empty);
    return empty;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TarjumanAlQuran-HadithEncyclopedia/2.0'
      }
    });
    if (!resp.ok) {
      return empty;
    }
    const raw = (await resp.json()) as RawExternalBook;
    const map = new Map<number, RawExternalGrade[]>();
    for (const h of raw.hadiths || []) {
      const grades = Array.isArray(h.grades)
        ? h.grades.filter((g) => g && g.grade && g.grade.trim() !== '-' && g.grade.trim().length > 0)
        : [];
      if (grades.length === 0) continue;
      const num1 = Math.floor(Number(h.hadithnumber));
      const num2 = Math.floor(Number(h.arabicnumber));
      if (Number.isFinite(num1) && num1 > 0 && !map.has(num1)) {
        map.set(num1, grades);
      }
      if (Number.isFinite(num2) && num2 > 0 && !map.has(num2)) {
        map.set(num2, grades);
      }
    }
    gradeMapCache.set(bookId, map);
    return map;
  } catch {
    return empty;
  } finally {
    clearTimeout(timer);
  }
}

function translateGradeToArabic(rawGrade: string): string {
  const g = rawGrade.trim();
  const low = g.toLowerCase();

  if (low.includes('mawdu') || low.includes('batil') || low.includes('fabricated')) {
    return 'موضوع / باطل';
  }
  if (low.includes('very daif') || low.includes('daif jiddan')) {
    return low.includes('isnaad') ? 'ضعيف جداً الإسناد' : 'ضعيف جداً';
  }
  if (low.includes('munkar') && low.includes('daif')) return 'ضعيف منكر';
  if (low.includes('munkar')) return 'منكر';
  if (low.includes('shadh')) return 'شاذ';
  if (low.includes('agreed upon') || low.includes('bukhari and muslim')) {
    return 'صحيح — متفق عليه (أخرجه البخاري ومسلم)';
  }
  if (low.includes('sahih bukhari')) return 'صحيح — على شرط البخاري أو أخرجه البخاري';
  if (low.includes('sahih muslim')) return 'صحيح — على شرط مسلم أو أخرجه مسلم';
  if (low.includes('sahih mutawatir')) return 'صحيح متواتر';
  if (low.includes('sahih lighairihi')) return 'صحيح لغيره';
  if (low.includes('hasan sahih')) return 'حسن صحيح';
  if (low.includes('mauquf sahih') || low.includes('sahih muquf') || low.includes('sahih isnaad mauquf')) {
    return 'صحيح موقوف';
  }
  if (low.includes('maqtu sahih') || low.includes('sahih maqtu') || low.includes('sahih isnaad maqtu')) {
    return 'صحيح مقطوع';
  }
  if (low.includes('isnaad sahih') || low.includes('sahih isnaad')) return 'إسناده صحيح';
  if (low.includes('hasan lighairihi')) return 'حسن لغيره';
  if (low.includes('isnaad hasan') || low.includes('hasan isnaad')) return 'إسناده حسن';
  if (low.includes('mauquf hasan')) return 'حسن موقوف';
  if (low.includes('maqtu hasan')) return 'حسن مقطوع';
  if (low.includes('daif isnaad') || low.includes('sanad daif')) return 'إسناده ضعيف';
  if (low.includes('mauquf daif') || low.includes('daif muquf')) return 'ضعيف موقوف';
  if (low.includes('maqtu daif') || low.includes('daif maqtu')) return 'ضعيف مقطوع';
  if (low.includes('sahih')) return 'صحيح';
  if (low.includes('hasan')) return 'حسن';
  if (low.includes('daif')) return 'ضعيف';
  if (low.includes('maqtu')) return 'مقطوع';
  if (low.includes('mauquf')) return 'موقوف';
  return g;
}

function classifySingleRawGrade(rawGrade: string): {
  bucket: PrimaryHadithGrade | null;
  tags: HadithAttributeTag[];
} {
  const low = rawGrade.trim().toLowerCase();
  const tags: HadithAttributeTag[] = [];

  if (low.includes('munkar')) tags.push('munkar');
  if (low.includes('shadh')) tags.push('shadh');
  if (low.includes('mursal')) tags.push('mursal');
  if (low.includes('mauquf') || low.includes('muquf')) tags.push('mauquf');
  if (low.includes('maqtu')) tags.push('maqtu');
  if (low.includes('mutawatir')) tags.push('mutawatir');
  if (low.includes('agreed upon') || low.includes('bukhari and muslim')) {
    tags.push('agreed-upon');
  }

  // Strict scholarly separation: NEVER map weak or Ma'lul to Mawdu'!
  if (low.includes('mawdu') || low.includes('batil') || low.includes('fabricated')) {
    return { bucket: 'mawdu', tags };
  }
  if (low.includes('very daif') || low.includes('daif jiddan')) {
    return { bucket: 'daif-jiddan', tags };
  }
  if (low.includes('munkar')) {
    return { bucket: 'daif', tags };
  }
  if (low.includes('shadh')) {
    return { bucket: 'daif', tags };
  }
  if (low.includes('daif')) {
    return { bucket: 'daif', tags };
  }
  if (low.includes('hasan sahih')) {
    return { bucket: 'sahih', tags };
  }
  if (low.includes('sahih')) {
    return { bucket: 'sahih', tags };
  }
  if (low.includes('hasan')) {
    return { bucket: 'hasan', tags };
  }
  return { bucket: null, tags };
}

function stripTashkilSimple(input: string): string {
  return (input || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts Imam al-Tirmidhi's authentic verbatim ruling embedded inside Jami' al-Tirmidhi text
 * (e.g., "قال أبو عيسى: هذا حديث حسن صحيح" / "وفي إسناده مقال" / "معلول" / "اضطرب فيه" / "المرسل أصح").
 */
function extractTirmidhiEmbeddedRuling(
  fullText: string,
  idInBook: number
): {
  ruling?: IndexedScholarRuling;
  bucket: PrimaryHadithGrade | null;
  tags: HadithAttributeTag[];
} {
  const plain = stripTashkilSimple(fullText);
  const idx = plain.lastIndexOf('قال ابو عيسي');
  const idxAlt = idx >= 0 ? idx : plain.lastIndexOf('قال أبو عيسى');
  if (idxAlt < 0) {
    return { bucket: null, tags: [] };
  }

  const tail = plain.slice(idxAlt).slice(0, 320).trim();
  const tags: HadithAttributeTag[] = [];
  let bucket: PrimaryHadithGrade | null = null;

  if (/(منكر الحديث|حديث منكر|منكر)/.test(tail)) tags.push('munkar');
  if (/(شاذ|خالفه الثقات|خالف فيه)/.test(tail)) tags.push('shadh');
  if (
    /(معلول|اعله|عله|اضطرب|مضطرب|المرسل اصح|الموقوف اصح|الوقف اصح|ليس بمحفوظ|وهم فيه|اخطا فيه|لا يصح اسناده|ليس اسناده بذاك|ليس اسناده بقائم|ليس بمتصل|منقطع)/.test(
      tail
    )
  ) {
    tags.push('malul');
  }
  if (/(مرسل|ارسل)/.test(tail)) tags.push('mursal');
  if (/(موقوف|الوقف)/.test(tail)) tags.push('mauquf');

  if (/(حسن صحيح|حديث صحيح|اسناده صحيح)/.test(tail)) {
    bucket = 'sahih';
  } else if (/(حديث حسن|حسن غريب|اسناده حسن)/.test(tail)) {
    bucket = 'hasan';
  } else if (/(ضعيف جدا|واه|متروك|منكر الحديث)/.test(tail)) {
    bucket = 'daif-jiddan';
  } else if (/(ضعيف|ليس بالقوي|ليس بذاك|ليس اسناده بقائم|لا يصح|فيه مقال|ليس بمتصل|غريب لا نعرفه)/.test(tail)) {
    bucket = 'daif';
  }

  return {
    ruling: {
      scholar: 'الإمام أبو عيسى الترمذي',
      rulingAr: tail,
      rawGrade: tail.slice(0, 110),
      source: `جامع الترمذي — نص حكم المصنّف عقب حديث (${idInBook})`
    },
    bucket,
    tags
  };
}

export interface ComputedHadithGrading {
  primaryGrade: PrimaryHadithGrade;
  primaryGradeLabelAr: string;
  attributes: HadithAttributeTag[];
  scholarRulings: IndexedScholarRuling[];
  gradeReasonAr: string;
  hasDisagreement: boolean;
}

const PRIMARY_LABELS: Record<PrimaryHadithGrade, string> = {
  sahih: 'صحيح',
  hasan: 'حسن',
  daif: 'ضعيف',
  'daif-jiddan': 'ضعيف جداً',
  mawdu: 'موضوع / مكذوب',
  unverified: 'لم يتحدد حكمه بعد'
};

/**
 * Computes a strict, scientifically honest, scholar-attributed Hadith classification
 * without fabricating verdicts, conflating weak with fabricated, or hiding scholarly disagreement.
 */
export function computeDocumentedHadithGrading(opts: {
  bookId: string;
  bookTitleAr: string;
  idInBook: number;
  fullText: string;
  isnadStatus: IsnadVerificationStatus;
  externalGrades?: RawExternalGrade[];
}): ComputedHadithGrading {
  const { bookId, bookTitleAr, idInBook, fullText, isnadStatus, externalGrades } = opts;
  const attrSet = new Set<HadithAttributeTag>();
  const scholarRulings: IndexedScholarRuling[] = [];

  // 1. Sahih al-Bukhari & Sahih Muslim (authentic consensus on musnad roots; Mu'allaq honestly noted)
  if (bookId === 'bukhari' || bookId === 'muslim') {
    const plain = stripTashkilSimple(fullText);
    const isLikelyMuallaq =
      isnadStatus !== 'complete' ||
      (bookId === 'bukhari' &&
        /^(?:وقال|قال|ويذكر عن|وروي عن|تابعه|وزاد)/.test(plain) &&
        !/(?:حدثنا|حدثني|أخبرنا|اخبرنا|أخبرني)/.test(plain.slice(0, 80)));

    if (isLikelyMuallaq) {
      attrSet.add('muallaq');
    }

    const imamName = bookId === 'bukhari' ? 'الإمام البخاري' : 'الإمام مسلم بن الحجاج';
    scholarRulings.push({
      scholar: imamName,
      rulingAr: isLikelyMuallaq
        ? `معلّق أو أثر وارد في ${bookTitleAr} — يُراجع وصله في تغليق التعليق وفتح الباري`
        : `صحيح — من أصول ${bookTitleAr} المسندة التي تلقّتها الأمة بالقبول`,
      rawGrade: isLikelyMuallaq ? 'Muallaq in Sahih' : 'Sahih',
      source: `${bookTitleAr} — حديث رقم (${idInBook})`
    });

    return {
      primaryGrade: 'sahih',
      primaryGradeLabelAr: isLikelyMuallaq
        ? `صحيح (${bookTitleAr} · معلّق / أثر)`
        : `صحيح (${bookTitleAr})`,
      attributes: Array.from(attrSet),
      scholarRulings,
      gradeReasonAr: isLikelyMuallaq
        ? `ورد هذا الموضع بصيغة التعليق أو المتابعة في ${bookTitleAr}، وقد اعتنى الحافظ ابن حجر في «تغليق التعليق» ببيان أسانيده الموصولة.`
        : `أخرجه ${imamName} في صحيحه المسند الذي أجمعت الأمة على صحة أصوله المسندة وتلقتها بالقبول.`,
      hasDisagreement: false
    };
  }

  // 2. Books with authentic external multi-scholar verdicts + Imam al-Tirmidhi verbatim rulings
  const buckets: PrimaryHadithGrade[] = [];

  if (externalGrades && externalGrades.length > 0) {
    for (const eg of externalGrades) {
      const rawName = (eg.name || '').trim();
      const rawGrade = (eg.grade || '').trim();
      if (!rawGrade || rawGrade === '-') continue;
      const meta = SCHOLAR_ARABIC_MAP[rawName] || {
        nameAr: rawName || 'محقق معتمد',
        sourcePrefix: `تحقيق ${bookTitleAr}`
      };
      const rulingAr = translateGradeToArabic(rawGrade);
      scholarRulings.push({
        scholar: meta.nameAr,
        rulingAr,
        rawGrade,
        source: `${meta.sourcePrefix} — ${bookTitleAr} (${idInBook})`
      });

      const parsed = classifySingleRawGrade(rawGrade);
      if (parsed.bucket) buckets.push(parsed.bucket);
      for (const tg of parsed.tags) attrSet.add(tg);
    }
  }

  if (bookId === 'tirmidhi') {
    const tirm = extractTirmidhiEmbeddedRuling(fullText, idInBook);
    if (tirm.ruling) {
      scholarRulings.unshift(tirm.ruling);
    }
    if (tirm.bucket && buckets.length === 0) {
      buckets.push(tirm.bucket);
    }
    for (const tg of tirm.tags) attrSet.add(tg);
  }

  // 2b. Classical books with explicit authorial Takhrij & grading inside the Arabic text
  // (Bulugh al-Maram by Ibn Hajar, Riyad al-Salihin & Nawawi 40 by Imam al-Nawawi, Qudsi 40, Shamail)
  if (
    bookId === 'bulugh' ||
    bookId === 'riyad' ||
    bookId === 'nawawi40' ||
    bookId === 'qudsi40' ||
    bookId === 'shamail'
  ) {
    const plain = stripTashkilSimple(fullText);
    const tail = plain.slice(Math.max(0, plain.length - 360));
    const authorLabel =
      bookId === 'bulugh'
        ? 'الحافظ ابن حجر العسقلاني'
        : bookId === 'riyad' || bookId === 'nawawi40'
        ? 'الإمام يحيى بن شرف النووي'
        : bookId === 'shamail'
        ? 'الإمام أبو عيسى الترمذي'
        : 'مخرّج الأربعين القدسية';

    const hasAgreedUpon = /(?:متفق عليه|أخرجه البخاري ومسلم|اخراجه البخاري ومسلم|رواه البخاري ومسلم|أخرجاه|اخرجاه|رواه الشيخان)/.test(tail);
    const hasBukhariOrMuslim =
      /(?:رواه البخاري|أخرجه البخاري|اخرجه البخاري|رواه مسلم|أخرجه مسلم|اخرجه مسلم|في الصحيح|على شرط الشيخين|على شرط البخاري|على شرط مسلم)/.test(
        tail
      );
    const hasExplicitSahih =
      /(?:إسناده صحيح|اسناده صحيح|حديث صحيح|صححه|صحيح الإسناد|صحيح الاسناد|حسن صحيح|وصححه|سنده صحيح)/.test(tail);
    const hasExplicitHasan =
      /(?:حديث حسن|إسناده حسن|اسناده حسن|حسنه|وحسنه|سنده حسن|حسن غريب|حسن لغيره|بإسناد حسن|باسناد حسن|إسناده جيد|اسناده جيد|رجاله ثقات)/.test(
        tail
      );
    const hasExplicitWeak =
      /(?:ضعيف|إسناده ضعيف|اسناده ضعيف|ضعفه|وضعفه|فيه ضعف|واه|متروك|منكر|معلول|أعله|اعله|شاذ|مضطرب|في سنده مقال|فيه مقال|لا يصح|منقطع|معضل|مرسل)/.test(
        tail
      );
    const hasExplicitMawdu = /(?:موضوع|مكذوب|لا أصل له|لا اصل له|باطل)/.test(tail);

    if (hasAgreedUpon) attrSet.add('agreed-upon');
    if (/(?:منكر)/.test(tail)) attrSet.add('munkar');
    if (/(?:شاذ)/.test(tail)) attrSet.add('shadh');
    if (/(?:معلول|أعله|اعله|اضطرب|مضطرب|وهم)/.test(tail)) attrSet.add('malul');
    if (/(?:مرسل)/.test(tail)) attrSet.add('mursal');
    if (/(?:موقوف)/.test(tail)) attrSet.add('mauquf');

    let embeddedBucket: PrimaryHadithGrade | null = null;
    let embeddedSummary = '';

    if (hasExplicitMawdu) {
      embeddedBucket = 'mawdu';
      embeddedSummary = 'نصّ المخرّج في ذيل الحديث على بطلانه أو وضعه';
    } else if (hasExplicitWeak && !hasAgreedUpon && !hasBukhariOrMuslim && !hasExplicitSahih) {
      embeddedBucket = /(?:ضعيف جدا|واه|متروك)/.test(tail) ? 'daif-jiddan' : 'daif';
      embeddedSummary = 'نبّه المصنّف في ذيل الحديث على ضعف أو علة في إسناده';
    } else if (hasAgreedUpon) {
      embeddedBucket = 'sahih';
      embeddedSummary = 'متفق عليه (أخرجه البخاري ومسلم في صحيحيهما)';
    } else if (hasBukhariOrMuslim) {
      embeddedBucket = 'sahih';
      embeddedSummary = 'صحيح — أخرجه أحد الشيخين (البخاري أو مسلم)';
    } else if (hasExplicitSahih && !hasExplicitWeak) {
      embeddedBucket = 'sahih';
      embeddedSummary = 'صحيح — نصّ المخرّج على تصحيحه أو صحة إسناده';
    } else if (hasExplicitHasan && !hasExplicitWeak) {
      embeddedBucket = 'hasan';
      embeddedSummary = 'حسن — نصّ المخرّج على تحسينه أو حسن إسناده';
    } else if (hasExplicitWeak && (hasExplicitSahih || hasExplicitHasan)) {
      // Scholarly disagreement explicitly stated inside Bulugh al-Maram (e.g., صححه ابن خزيمة وأعله أبو حاتم)
      attrSet.add('disputed');
      embeddedBucket = hasExplicitSahih ? 'sahih' : 'hasan';
      embeddedSummary = 'تباينت أقوال الأئمة في ذيل الحديث بين التصحيح/التحسين والإعلال — يُراجع التفصيل';
      buckets.push('daif');
    } else if (bookId === 'shamail') {
      const tirmShamail = extractTirmidhiEmbeddedRuling(fullText, idInBook);
      if (tirmShamail.bucket) {
        embeddedBucket = tirmShamail.bucket;
        embeddedSummary = tirmShamail.ruling?.rulingAr || 'نص حكم الإمام الترمذي في الشمائل';
      }
    }

    if (embeddedBucket) {
      buckets.push(embeddedBucket);
      scholarRulings.unshift({
        scholar: authorLabel,
        rulingAr: embeddedSummary,
        rawGrade: embeddedBucket,
        source: `${bookTitleAr} — حديث رقم (${idInBook})`
      });
    }
  }

  // Detect authentic scholarly Ilal (معلول) when one critic authenticates the Matn/Hadith while another flags Isnad defect (Mursal/Shadh/Daif Isnaad)
  if (
    attrSet.has('shadh') ||
    (attrSet.has('mursal') && buckets.includes('daif')) ||
    (scholarRulings.some((r) => /إسناده ضعيف/.test(r.rulingAr)) &&
      scholarRulings.some((r) => /صحيح|حسن/.test(r.rulingAr)))
  ) {
    attrSet.add('malul');
  }

  // 3. No documented grading found -> HONEST unverified status
  if (buckets.length === 0) {
    return {
      primaryGrade: 'unverified',
      primaryGradeLabelAr: PRIMARY_LABELS.unverified,
      attributes: Array.from(attrSet),
      scholarRulings,
      gradeReasonAr:
        'لم يتوفر حكم حديثي محقّق ومربوط آلياً لهذا السجل في المصادر المرتبطة حالياً؛ يُراجع في كتب التخريج والعلل المعتمدة دون إصدار حكم غير موثّق.',
      hasDisagreement: false
    };
  }

  // Determine whether scholars disagree across acceptance vs rejection
  const hasAccepted = buckets.some((b) => b === 'sahih' || b === 'hasan');
  const hasRejected = buckets.some(
    (b) => b === 'daif' || b === 'daif-jiddan' || b === 'mawdu'
  );
  const hasDisagreement = new Set(buckets.filter((b) => b !== 'unverified')).size > 1;
  if (hasDisagreement) {
    attrSet.add('disputed');
  }

  // Majority vote among documented scholars (with strict precedence for explicit Mawdu' consensus)
  const counts: Record<PrimaryHadithGrade, number> = {
    sahih: 0,
    hasan: 0,
    daif: 0,
    'daif-jiddan': 0,
    mawdu: 0,
    unverified: 0
  };
  for (const b of buckets) counts[b] += 1;

  let primaryGrade: PrimaryHadithGrade = 'unverified';
  if (counts.mawdu > 0 && counts.mawdu >= Math.ceil(buckets.length / 2)) {
    primaryGrade = 'mawdu';
  } else if (counts['daif-jiddan'] > 0 && counts['daif-jiddan'] >= Math.ceil(buckets.length / 2)) {
    primaryGrade = 'daif-jiddan';
  } else {
    const order: PrimaryHadithGrade[] = ['mawdu', 'daif-jiddan', 'daif', 'hasan', 'sahih']; // conservative tie-break: never upgrade on a tie
    let best: PrimaryHadithGrade = buckets[0];
    let bestScore = -1;
    for (const candidate of order) {
      if (counts[candidate] > bestScore) {
        bestScore = counts[candidate];
        best = candidate;
      }
    }
    primaryGrade = best;
  }

  const attributes = Array.from(attrSet);
  const attrLabelsAr: string[] = [];
  if (attrSet.has('munkar')) attrLabelsAr.push('منكر');
  if (attrSet.has('shadh')) attrLabelsAr.push('شاذ');
  if (attrSet.has('malul')) attrLabelsAr.push('معلول');
  if (attrSet.has('disputed')) attrLabelsAr.push('فيه خلاف بين أهل العلم');
  if (attrSet.has('mursal')) attrLabelsAr.push('مرسل');
  if (attrSet.has('mauquf')) attrLabelsAr.push('موقوف');
  if (attrSet.has('maqtu')) attrLabelsAr.push('مقطوع');

  const baseLabel = PRIMARY_LABELS[primaryGrade];
  const primaryGradeLabelAr =
    attrLabelsAr.length > 0 ? `${baseLabel} (${attrLabelsAr.slice(0, 2).join(' · ')})` : baseLabel;

  // Build concise, factual, scholar-attributed grade reason
  const rulingSnippets = scholarRulings
    .slice(0, 4)
    .map((r) => `${r.scholar}: «${r.rulingAr.slice(0, 80)}»`)
    .join('؛ ');

  let gradeReasonAr = '';
  if (primaryGrade === 'mawdu') {
    gradeReasonAr = `حكم المحققون بوضعه أو بطلانه ولا تجوز نسبته إلى النبي ﷺ إلا على سبيل التحذير — أقوال المحققين: ${rulingSnippets}.`;
  } else if (hasDisagreement) {
    gradeReasonAr = `تباينت أحكام المحققين في هذا الحديث بين القبول والتضعيف؛ والأصل العلمي عرض الأقوال منسوبة لأصحابها: ${rulingSnippets}.`;
  } else if (primaryGrade === 'sahih') {
    gradeReasonAr = `ثبت تصحيحه لدى المحققين الموثّقين في ${bookTitleAr}: ${rulingSnippets}.`;
  } else if (primaryGrade === 'hasan') {
    gradeReasonAr = `حسّنه المحققون الموثّقون لاجتماع شروط الحسن أو تقوّيه بالشواهد والمتابعات: ${rulingSnippets}.`;
  } else if (primaryGrade === 'daif-jiddan') {
    gradeReasonAr = `نصّ المحققون على شدة ضعفه (ولا يُعدّ موضوعاً لمجرد شدة الضعف دون نص على الوضع): ${rulingSnippets}.`;
  } else {
    gradeReasonAr = `ضعّفه المحققون لخلل في السند أو حال بعض رواته أو علةٍ مؤثرة (ولا يُحكم بوضعه لمجرد الضعف): ${rulingSnippets}.`;
  }

  return {
    primaryGrade,
    primaryGradeLabelAr,
    attributes,
    scholarRulings,
    gradeReasonAr,
    hasDisagreement
  };
}
