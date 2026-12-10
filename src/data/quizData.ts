import { QuizQuestion } from '../types';
import {
  IMPORTED_404_QUESTIONS_DB,
  ImportedQuestionRecord
} from './importedQuestionBank404';
import { NEW_100_QUESTIONS_DB } from './new100Questions';
import { NEW_200_QUESTIONS_DB } from './new200Questions';
import { SMART_200_QUIZ_QUESTIONS_DB } from './smart200QuizQuestions';
import { KIDS_200_NEW_QUESTIONS_DB } from './kids200Questions';
import { NEW_250_QUIZ_QUESTIONS_DB } from './new250QuizQuestions';
import { KIDS_250_NEW_QUESTIONS_DB } from './kids250Questions';
import { KIDS_1000_NEW_QUESTIONS_DB } from './kids1000Questions';
import { ANGELS_QUIZ_QUESTIONS_DB } from './angelsQuizBank';
import { SAHABA_QUIZ_QUESTIONS_DB } from './sahabaQuizBank';
import { KIDS_EMBEDDED_133_QUESTIONS } from './importedQuestionBank404';
import { KIDS_QUIZ_QUESTIONS } from './kidsData';

// Pre-existing 8 questions in the application (preserved without deletion)
export const LEGACY_INITIAL_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-1',
    category: 'quran',
    question: 'كم عدد سور القرآن الكريم؟',
    options: ['١١٠ سور', '١١٤ سورة', '١٢٠ سورة', '٩٩ سورة'],
    correctIndex: 1,
    explanation: 'يتكون القرآن الكريم من ١١٤ سورة مباركة تبدأ بالفاتحة وتختم بالناس.',
    source: 'المصحف الشريف',
    difficulty: 'easy',
    audience: 'both'
  },
  {
    id: 'q-2',
    category: 'quran',
    question: 'ما هي السورة الوحيدة في القرآن الكريم التي لا تبدأ بالبسملة؟',
    options: ['سورة الأنفال', 'سورة التوبة', 'سورة يونس', 'سورة النمل'],
    correctIndex: 1,
    explanation: 'سورة التوبة (براءة) نزلت بالسيف ونبذ العهود للمشركين فلم تبدأ بالبسملة لأن البسملة أمان ورحمة.',
    source: 'علوم القرآن الكريم',
    difficulty: 'easy',
    audience: 'both'
  },
  {
    id: 'q-3',
    category: 'quran',
    question: 'ما هي السورة التي تحتوي على بسملتين؟',
    options: ['سورة النحل', 'سورة النمل', 'سورة القصص', 'سورة النور'],
    correctIndex: 1,
    explanation: 'سورة النمل في بدايتها، وفي الآية ۳۰: «إِنَّهُ مِن سُلَيْمَانَ وَإِنَّهُ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ».',
    source: 'سورة النمل: ٣٠',
    difficulty: 'medium',
    audience: 'both'
  },
  {
    id: 'q-4',
    category: 'sirah',
    question: 'في أي عام هجري كانت غزوة بدر الكبرى؟',
    options: ['السنة الأولى للهجرة', 'السنة الثانية للهجرة', 'السنة الثالثة للهجرة', 'السنة الخامسة للهجرة'],
    correctIndex: 1,
    explanation: 'وقعت غزوة بدر الكبرى في السابع عشر من رمضان في السنة الثانية من الهجرة النبوية المباركة.',
    source: 'السيرة النبوية لابن هشام',
    difficulty: 'easy',
    audience: 'both'
  },
  {
    id: 'q-5',
    category: 'sahaba',
    question: 'من هو الصحابي الذي تستحي منه ملائكة الرحمن؟',
    options: ['عمر بن الخطاب رضي الله عنه', 'عثمان بن عفان رضي الله عنه', 'علي بن أبي طالب رضي الله عنه', 'أبو بكر الصديق رضي الله عنه'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ عن عثمان بن عفان رضي الله عنه: «ألا أستحي من رجل تستحي منه الملائكة».',
    source: 'صحيح مسلم',
    difficulty: 'easy',
    audience: 'both'
  },
  {
    id: 'q-6',
    category: 'prophets',
    question: 'من هو النبي الذي سمي بـ «كليم الله»؟',
    options: ['إبراهيم عليه السلام', 'موسى عليه السلام', 'عيسى عليه السلام', 'داود عليه السلام'],
    correctIndex: 1,
    explanation: 'قال الله تعالى: «وَكَلَّمَ اللَّهُ مُوسَىٰ تَكْلِيمًا» [النساء: ١٦٤].',
    source: 'سورة النساء: ١٦٤',
    difficulty: 'easy',
    audience: 'both'
  },
  {
    id: 'q-7',
    category: 'fiqh',
    question: 'ما هو الركن الأعظم في مناسك الحج؟',
    options: ['طواف الإفاضة', 'السعي بين الصفا والمروة', 'الوقوف بعرفة', 'رمي الجمرات'],
    correctIndex: 2,
    explanation: 'قال النبي صلى الله عليه وسلم: «الحج عرفة» فمن فاته الوقوف بعرفة فاته الحج.',
    source: 'سنن الترمذي والنسائي',
    difficulty: 'medium',
    audience: 'adults'
  },
  {
    id: 'q-8',
    category: 'quran',
    question: 'ما هي أطول آية في كتاب الله تعالى؟',
    options: ['آية الكرسي', 'آية الدين في سورة البقرة', 'آية الوضوء في سورة المائدة', 'آية الميراث في سورة النساء'],
    correctIndex: 1,
    explanation: 'آية الدين (البقرة: ۲۸۲) هي أطول آية في القرآن الكريم وتختص بأحكام كتابة وتوثيق الديون.',
    source: 'سورة البقرة: ٢٨٢',
    difficulty: 'easy',
    audience: 'both'
  }
];

/**
 * Runtime text normalizer for duplicate guard:
 * removes Arabic tashkeel & punctuation and unifies أإآٱ->ا, ة->ه, ى->ي
 */
export function normalizeDedupeQuestionText(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const PRE_EXISTING_DATABASE_QUESTIONS: ImportedQuestionRecord[] = [
  ...ANGELS_QUIZ_QUESTIONS_DB,
  ...SAHABA_QUIZ_QUESTIONS_DB,
  ...NEW_250_QUIZ_QUESTIONS_DB,
  ...KIDS_250_NEW_QUESTIONS_DB,
  ...SMART_200_QUIZ_QUESTIONS_DB,
  ...NEW_200_QUESTIONS_DB,
  ...KIDS_200_NEW_QUESTIONS_DB,
  ...NEW_100_QUESTIONS_DB,
  ...IMPORTED_404_QUESTIONS_DB
];

function filterKids1000WithRuntimeGuard(): {
  accepted: typeof KIDS_1000_NEW_QUESTIONS_DB;
  skippedCount: number;
} {
  const existingIds = new Set<string>();
  const existingNormTexts = new Set<string>();

  const registerExisting = (id: string, text: string) => {
    if (id) existingIds.add(id);
    const norm = normalizeDedupeQuestionText(text);
    if (norm) existingNormTexts.add(norm);
  };

  for (const r of PRE_EXISTING_DATABASE_QUESTIONS) {
    registerExisting(r.id, r.text);
  }
  for (const q of LEGACY_INITIAL_QUIZ_QUESTIONS) {
    registerExisting(q.id, q.question);
  }
  for (const q of KIDS_EMBEDDED_133_QUESTIONS) {
    registerExisting(q.id, q.q);
  }
  KIDS_QUIZ_QUESTIONS.forEach((q, idx) => {
    registerExisting(`legacy-kid-${idx}`, q.question);
  });

  const accepted: typeof KIDS_1000_NEW_QUESTIONS_DB = [];
  let skippedCount = 0;

  for (const rec of KIDS_1000_NEW_QUESTIONS_DB) {
    const norm = normalizeDedupeQuestionText(rec.text);
    if (!norm || existingIds.has(rec.id) || existingNormTexts.has(norm)) {
      skippedCount++;
      continue;
    }
    existingIds.add(rec.id);
    existingNormTexts.add(norm);
    accepted.push(rec);
  }

  return { accepted, skippedCount };
}

export const KIDS_1000_RUNTIME_GUARD_RESULT = filterKids1000WithRuntimeGuard();
export const KIDS_1000_GUARDED_QUESTIONS_DB = KIDS_1000_RUNTIME_GUARD_RESULT.accepted;

/**
 * Full Combined Database Records (Existing banks + Runtime-guarded Kids 1000)
 */
export const ALL_DATABASE_QUESTIONS: ImportedQuestionRecord[] = [
  ...PRE_EXISTING_DATABASE_QUESTIONS,
  ...KIDS_1000_GUARDED_QUESTIONS_DB
];

export function normalizeArabicQuestionText(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const ARABIC_STOP_WORDS = new Set([
  'ما', 'ماذا', 'من', 'هو', 'هي', 'هم', 'في', 'الي', 'إلى', 'علي', 'على', 'عن',
  'الذي', 'التي', 'الذين', 'اللتان', 'كم', 'عدد', 'اسم', 'اي', 'أي', 'اين', 'أين',
  'متي', 'متى', 'كيف', 'هل', 'بماذا', 'لماذا', 'لمن', 'سوره', 'سورة', 'السوره',
  'السورة', 'صحابي', 'الصحابي', 'نبي', 'النبي', 'رسول', 'الرسول', 'رضي', 'الله',
  'عنه', 'عنها', 'عنهما', 'عنهم', 'عليه', 'عليهم', 'السلام', 'تعالي', 'تعالى',
  'سبحانه', 'وتعالي', 'عام', 'سنه', 'سنة', 'هجريه', 'هجرية', 'للهجره', 'للهجرة',
  'كانت', 'وقعت', 'حدثت', 'قال', 'صلي', 'صلى', 'وسلم', 'تسمي', 'تسمى', 'تعرف',
  'باسم', 'تعتبر', 'تعد', 'تعدل', 'القران', 'الكريم', 'المصحف', 'الشريف',
  'المباركه', 'النبويه', 'الاسلام', 'المسلمين', 'المسلم', 'كتاب', 'صحيح', 'حديث',
  'الحديث', 'انه', 'انها', 'بان', 'بأن', 'هذا', 'هذه', 'تلك', 'ذلك', 'اول', 'أول',
  'عند', 'بين', 'اهل', 'سنه', 'جماعه', 'علم', 'علماء', 'فرق', 'حكم', 'مراد', 'معني',
  'مذهب', 'عقيده', 'منهج', 'ثبت', 'ورد', 'قوله', 'غزوه'
]);

export function extractStemTokens(input: string): Set<string> {
  const norm = normalizeArabicQuestionText(input);
  const words = norm
    .split(' ')
    .map((w) => w.replace(/^ال/, ''))
    .filter((w) => w.length >= 2 && !ARABIC_STOP_WORDS.has(w));
  return new Set(words);
}

export function computeTokenJaccard(textA: string, textB: string): number {
  const tokensA = extractStemTokens(textA);
  const tokensB = extractStemTokens(textB);
  if (!tokensA.size || !tokensB.size) return 0;
  let intersection = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) intersection += 1;
  });
  return intersection / (tokensA.size + tokensB.size - intersection);
}

export function computeTokenOverlap(textA: string, textB: string): number {
  const tokensA = extractStemTokens(textA);
  const tokensB = extractStemTokens(textB);
  const minSize = Math.min(tokensA.size, tokensB.size);
  if (minSize < 4) return 0;
  let intersection = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) intersection += 1;
  });
  return intersection / minSize;
}

/**
 * Normalizes a correct answer option so variations like
 * "سورة البقرة" vs "البقرة", "٣٠ جزءًا" vs "30", "موسى عليه السلام" vs "موسى"
 * map to the same canonical answer key.
 */
export function normalizeAnswerKey(ans: string): string {
  return normalizeArabicQuestionText(ans)
    .replace(/\b(سوره|الصحابي|النبي|الامام|الخليفه|معركه|غزوه|رضي|الله|عنه|عنها|عنهما|عليه|السلام|رحمه|صلوات|صلاه|ركعات|ركعه|اجزاء|جزءا|سورا|سوره|ايات|ايه|سنه|سنوات|للهجره)\b/g, ' ')
    .replace(/\bثلاثون\b/g, '30')
    .replace(/\bخمسه\b/g, '5')
    .replace(/\bخمس\b/g, '5')
    .replace(/\bسته\b/g, '6')
    .replace(/\bست\b/g, '6')
    .replace(/\bاربعه\b/g, '4')
    .replace(/\bاربع\b/g, '4')
    .replace(/\bثلاثه\b/g, '3')
    .replace(/\bثلاث\b/g, '3')
    .replace(/\bركعتان\b/g, '2')
    .replace(/\bالسنه الثانيه\b/g, '2')
    .replace(/\bالثانيه\b/g, '2')
    .replace(/\bالسنه الخامسه\b/g, '5')
    .replace(/\bالخامسه\b/g, '5')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates a semantic concept fingerprint for a question + its answer
 * so paraphrased questions asking the exact same religious fact share a conceptKey.
 */
export function computeQuestionConceptKey(qText: string, correctOption: string): string {
  const normQ = normalizeArabicQuestionText(qText);
  const normAns = normalizeAnswerKey(correctOption);

  // Explicit canonical concept rules for known paraphrased pairs in the 404 bank
  if (/اطول/.test(normQ) && /بقره/.test(normAns)) return 'concept:longest-surah-baqarah';
  if (/اطول/.test(normQ) && /دين/.test(normAns)) return 'concept:longest-ayah-dayn';
  if ((/اعظم ايه/.test(normQ) || /255/.test(normQ)) && /كرسي/.test(normAns)) return 'concept:ayas-kursi-255';
  if (/ثلث/.test(normQ) && /اخلاص/.test(normAns)) return 'concept:ikhlas-third-quran';
  if ((/ام القران/.test(normQ) || /ام الكتاب/.test(normQ)) && /فاتحه/.test(normAns)) return 'concept:fatiha-umm-alkitab';
  if (/لا تبدا بالبسمله/.test(normQ) && /توبه/.test(normAns)) return 'concept:tawbah-no-basmalah';
  if (/عدد سور/.test(normQ) && /114/.test(normAns)) return 'concept:quran-114-surahs';
  if (/عدد اجزاء/.test(normQ)) return 'concept:quran-30-juz';
  if (/بدر/.test(normQ) && (/سنه/.test(normQ) || /عام/.test(normQ))) return 'concept:badr-year-2';
  if (/خندق/.test(normQ) && (/سنه/.test(normQ) || /عام/.test(normQ))) return 'concept:khandaq-year-5';
  if (/اول مسجد/.test(normQ) && /قباء/.test(normAns)) return 'concept:first-mosque-quba';
  if (/سيف الله/.test(normQ) && /خالد/.test(normAns)) return 'concept:khalid-sayfullah';
  if (/جمع القران/.test(normQ) && /بكر/.test(normAns)) return 'concept:abubakr-first-mushaf';
  if ((/كلمه الله/.test(normQ) || /كليم الله/.test(normQ)) && /موسي/.test(normAns)) return 'concept:musa-kalimullah';
  if ((/ابتلي بالمرض/.test(normQ) || /صبر علي مرضه/.test(normQ)) && /ايوب/.test(normAns)) return 'concept:ayyub-patience';
  if ((/اول الانبياء/.test(normQ) || /ابو البشر/.test(normQ) || /اول ما خلق الله من البشر/.test(normQ)) && /ادم/.test(normAns)) return 'concept:adam-first-prophet';
  if ((/تتجه/.test(normQ) || /يتجه/.test(normQ) || /نتجه/.test(normQ) || /قبله/.test(normQ)) && /كعبه/.test(normAns)) return 'concept:qibla-kaaba';
  if (/افضل/.test(normQ) && /عرفه/.test(normQ)) return 'concept:arafah-best-dua';
  if (/كرب/.test(normQ) && /هم/.test(normQ)) return 'concept:distress-dua';
  if (/اشهر الحرم/.test(normQ) && /4/.test(normAns)) return 'concept:four-sacred-months';
  if (/نلقي في النار/.test(normQ) || (/نار/.test(normQ) && /ابراهيم/.test(normAns))) return 'concept:ibrahim-fire';
  if (/سفينه/.test(normQ) && /نوح/.test(normAns)) return 'concept:nuh-ark';
  if (/في اي شهر/.test(normQ) && /رمضان/.test(normAns)) return 'concept:fasting-month-ramadan';
  if (/الكتاب/.test(normQ) && /انزله/.test(normQ) && /محمد/.test(normQ)) return 'concept:quran-revealed-muhammad';

  const stemArr = Array.from(extractStemTokens(qText)).sort();
  return `concept:${normAns || 'ans'}:${stemArr.slice(0, 4).join('-')}`;
}

/**
 * Determines whether two questions are identical or semantically too similar
 * to appear in the same round or consecutively.
 */
export function areQuestionsSemanticallySimilar(qA: QuizQuestion, qB: QuizQuestion): boolean {
  if (!qA || !qB) return false;
  if (qA.id === qB.id) return true;

  const normA = normalizeArabicQuestionText(qA.question);
  const normB = normalizeArabicQuestionText(qB.question);
  if (normA === normB) return true;

  const ansA = normalizeAnswerKey(qA.options[qA.correctIndex] || '');
  const ansB = normalizeAnswerKey(qB.options[qB.correctIndex] || '');

  const conceptA = computeQuestionConceptKey(qA.question, qA.options[qA.correctIndex] || '');
  const conceptB = computeQuestionConceptKey(qB.question, qB.options[qB.correctIndex] || '');
  if (conceptA === conceptB) return true;

  const jaccard = computeTokenJaccard(qA.question, qB.question);
  const overlap = computeTokenOverlap(qA.question, qB.question);

  // High textual similarity regardless of answer
  if (jaccard >= 0.52 || overlap >= 0.75) return true;

  // Same normalized answer + moderate question similarity -> same underlying fact
  if (ansA && ansB && ansA === ansB && ansA.length >= 2) {
    if (jaccard >= 0.22 || overlap >= 0.38) return true;
    if (qA.category === qB.category) return true;
  }

  return false;
}

export function mapImportedRecordToQuizQuestion(
  rec: ImportedQuestionRecord & { correctAnswerText?: string }
): QuizQuestion {
  const category =
    rec.category === 'tawhid' || rec.category === 'iman' || rec.category === 'asmaa' || rec.category === 'usul'
      ? 'aqeedah'
      : rec.category === 'salah' || rec.category === 'islam' || rec.category === 'ibadat'
      ? 'fiqh'
      : rec.category === 'akhlaq'
      ? 'general'
      : rec.category || 'general';

  const opts = Array.isArray(rec.options) ? rec.options : [];
  const cIdx = typeof rec.answer === 'number' ? rec.answer : 0;

  return {
    id: rec.id,
    category,
    question: rec.text,
    options: opts,
    correctIndex: cIdx,
    correctAnswerText: rec.correctAnswerText || opts[cIdx] || '',
    explanation: rec.explain || '',
    source: rec.source || 'مصدر موثق',
    difficulty: (rec.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
    audience: (rec.audience as 'kids' | 'adults' | 'both' | 'quiz') || 'adults',
    level: rec.level as 'l1' | 'l2' | 'l3' | 'l4' | undefined
  };
}

const DEDUP_CACHE_STORAGE_KEY = 'nur_quiz_dedup_cache_v7';
let cachedBaseDeduplicatedPool: QuizQuestion[] | null = null;
let cachedLastCustomHash = '';
let cachedFullPoolWithCustom: QuizQuestion[] | null = null;

function computeFastPoolDeduplication(allRaw: QuizQuestion[]): QuizQuestion[] {
  const result: QuizQuestion[] = [];
  const seenIds = new Set<string>();
  const seenNormText = new Set<string>();
  const seenConcepts = new Set<string>();
  const byCategoryAndAnswer = new Map<string, QuizQuestion[]>();

  for (const q of allRaw) {
    if (!q.question || !Array.isArray(q.options) || q.options.length < 2) continue;
    if (seenIds.has(q.id)) continue;

    const normText = normalizeArabicQuestionText(q.question);
    if (!normText || seenNormText.has(normText)) continue;

    const correctOpt = q.correctAnswerText || q.options[q.correctIndex] || '';
    const conceptKey = computeQuestionConceptKey(q.question, correctOpt);
    if (seenConcepts.has(conceptKey)) continue;

    const normAns = normalizeAnswerKey(correctOpt);
    const catAnsKey = normAns && normAns.length >= 2 ? `${q.category}:${normAns}` : '';
    if (catAnsKey) {
      const bucket = byCategoryAndAnswer.get(catAnsKey);
      if (
        bucket &&
        bucket.some(
          (existing) =>
            computeTokenJaccard(existing.question, q.question) >= 0.45 ||
            computeTokenOverlap(existing.question, q.question) >= 0.68
        )
      ) {
        continue;
      }
    }

    seenIds.add(q.id);
    seenNormText.add(normText);
    seenConcepts.add(conceptKey);
    if (catAnsKey) {
      const bucket = byCategoryAndAnswer.get(catAnsKey) || [];
      bucket.push(q);
      byCategoryAndAnswer.set(catAnsKey, bucket);
    }
    result.push(q);
  }

  return result;
}

function getBaseDeduplicatedPool(): QuizQuestion[] {
  if (cachedBaseDeduplicatedPool) {
    return cachedBaseDeduplicatedPool;
  }

  // Try restoring from localStorage cache first for instant (< 2ms) startup
  if (typeof window !== 'undefined') {
    try {
      const rawCache = localStorage.getItem(DEDUP_CACHE_STORAGE_KEY);
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (Array.isArray(parsed) && parsed.length >= 2200) {
          cachedBaseDeduplicatedPool = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore storage read error
    }
  }

  const baseRaw: QuizQuestion[] = [
    ...NEW_250_QUIZ_QUESTIONS_DB.map(mapImportedRecordToQuizQuestion),
    ...KIDS_250_NEW_QUESTIONS_DB.map((q) => ({
      ...mapImportedRecordToQuizQuestion(q),
      category: 'kids',
      audience: 'kids' as const
    })),
    ...SMART_200_QUIZ_QUESTIONS_DB.map(mapImportedRecordToQuizQuestion),
    ...NEW_200_QUESTIONS_DB.map(mapImportedRecordToQuizQuestion),
    ...KIDS_200_NEW_QUESTIONS_DB.map((q) => ({
      ...mapImportedRecordToQuizQuestion(q),
      category: 'kids',
      audience: 'kids' as const
    })),
    ...NEW_100_QUESTIONS_DB.map(mapImportedRecordToQuizQuestion),
    ...IMPORTED_404_QUESTIONS_DB.map(mapImportedRecordToQuizQuestion),
    ...LEGACY_INITIAL_QUIZ_QUESTIONS
  ];

  const existingPool = computeFastPoolDeduplication(baseRaw);

  // Append runtime-guarded Kids 1000 questions without dropping any existing question
  const seenIds = new Set<string>(existingPool.map((q) => q.id));
  const seenNorm = new Set<string>(
    existingPool.map((q) => normalizeDedupeQuestionText(q.question)).filter(Boolean)
  );
  const appendedKids1000: QuizQuestion[] = [];
  for (const rec of KIDS_1000_GUARDED_QUESTIONS_DB) {
    const mapped: QuizQuestion = {
      ...mapImportedRecordToQuizQuestion(rec),
      category: 'kids',
      audience: 'kids' as const
    };
    const norm = normalizeDedupeQuestionText(mapped.question);
    if (!norm || seenIds.has(mapped.id) || seenNorm.has(norm)) continue;
    seenIds.add(mapped.id);
    seenNorm.add(norm);
    appendedKids1000.push(mapped);
  }

  cachedBaseDeduplicatedPool = [...existingPool, ...appendedKids1000];

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DEDUP_CACHE_STORAGE_KEY, JSON.stringify(cachedBaseDeduplicatedPool));
    } catch {
      // ignore quota error
    }
  }

  return cachedBaseDeduplicatedPool;
}

/**
 * Builds or retrieves from cache the active, semantically deduplicated quiz question pool.
 */
export function buildDeduplicatedQuizQuestions(customRecords: ImportedQuestionRecord[] = []): QuizQuestion[] {
  const basePool = getBaseDeduplicatedPool();
  if (!customRecords || customRecords.length === 0) {
    return basePool;
  }

  const customHash = customRecords.map((r) => r.id).join('|');
  if (cachedFullPoolWithCustom && cachedLastCustomHash === customHash) {
    return cachedFullPoolWithCustom;
  }

  const combined = computeFastPoolDeduplication([
    ...customRecords.map(mapImportedRecordToQuizQuestion),
    ...basePool
  ]);
  cachedLastCustomHash = customHash;
  cachedFullPoolWithCustom = combined;
  return combined;
}

let lazyQuizQuestionsCache: QuizQuestion[] | null = null;
export function getPreloadedQuizQuestions(): QuizQuestion[] {
  if (!lazyQuizQuestionsCache) {
    lazyQuizQuestionsCache = buildDeduplicatedQuizQuestions();
  }
  return lazyQuizQuestionsCache;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = getPreloadedQuizQuestions();

/**
 * Smart Background Preloader: warms up the deduplicated question bank and user caches
 * during idle browser time so clicking "المسابقات الدينية" opens instantaneously.
 */
export function preloadQuizEngineInBackground(): void {
  if (typeof window === 'undefined') return;
  const runWarmup = () => {
    try {
      const pool = getBaseDeduplicatedPool();
      const uid = getOrCreateUserId();
      inspectUserRepetitionStats(uid, pool);
    } catch {
      // ignore background warmup errors
    }
  };
  if ('requestIdleCallback' in window) {
    (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(
      runWarmup
    );
  } else {
    setTimeout(runWarmup, 120);
  }
}

/**
 * Categories matching the exact reference UI screenshots (`Vo` in reference app)
 */
export const QUIZ_CATEGORIES_META: Array<{ id: string; title: string }> = [
  { id: 'all', title: 'جميع الفئات' },
  { id: 'aqeedah', title: 'العقيدة والتوحيد' },
  { id: 'sirah', title: 'السيرة النبوية' },
  { id: 'prophets', title: 'الأنبياء والرسل' },
  { id: 'sahaba', title: 'الصحابة والتابعون' },
  { id: 'quran', title: 'القرآن وعلومه' },
  { id: 'hadith', title: 'الحديث النبوي وعلومه' },
  { id: 'fiqh', title: 'الفقه والعبادات' },
  { id: 'ghayb', title: 'الملائكة واليوم الآخر وعالم الغيب' },
  { id: 'history', title: 'التاريخ الإسلامي' },
  { id: 'scholars', title: 'العلماء والمحدثون' },
  { id: 'adhkar', title: 'الأذكار والأدعية' },
  { id: 'general', title: 'معلومات إسلامية عامة' },
  { id: 'kids', title: 'مسابقات الأطفال' }
];

export function getCategoryTitle(catId: string): string {
  const found = QUIZ_CATEGORIES_META.find((c) => c.id === catId);
  return found ? found.title : 'معلومات إسلامية عامة';
}

export function getDifficultyTitle(diff?: string): string {
  if (diff === 'easy') return 'سهل';
  if (diff === 'hard') return 'صعب';
  return 'متوسط';
}

// ============================================================================
// Per-User Anti-Repetition & Seen History Engine (7 Days / 168 Hours + Round Lock)
// ============================================================================

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000; // 168 hours

export interface SeenQuestionEntry {
  qid: string;
  text: string;
  normText: string;
  conceptKey: string;
  cat: string;
  sessionId: string;
  source: 'solo' | 'room';
  shownAt: string;
  roundNumber: number;
  answered: boolean;
  correct: boolean | null;
}

export function getOrCreateUserId(playerName?: string): string {
  try {
    let deviceId = localStorage.getItem('nur-device-id');
    if (!deviceId) {
      deviceId = 'd-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('nur-device-id', deviceId);
    }
    const cleanName = String(playerName || localStorage.getItem('nur-player-name') || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
    // Independent sequence per user profile on the device
    return cleanName ? `${deviceId}_${cleanName}` : deviceId;
  } catch {
    return 'd-guest';
  }
}

function getSeenStorageKey(userId: string): string {
  return `nur_quiz_seen_v2_${userId}`;
}

export function loadUserSeenEntries(userId: string): SeenQuestionEntry[] {
  try {
    const raw = localStorage.getItem(getSeenStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserSeenEntries(userId: string, entries: SeenQuestionEntry[]): void {
  try {
    localStorage.setItem(getSeenStorageKey(userId), JSON.stringify(entries.slice(-3000)));
  } catch {
    // ignore storage quota errors
  }
}

export function clearUserSeenForCategory(userId: string, categoryId: string): void {
  const entries = loadUserSeenEntries(userId);
  const filtered =
    categoryId === 'all'
      ? []
      : entries.filter((e) => e.cat !== categoryId);
  saveUserSeenEntries(userId, filtered);
}

interface SeenFastIndex {
  qids: Set<string>;
  normTexts: Set<string>;
  concepts: Set<string>;
  entries: SeenQuestionEntry[];
}

function buildSeenFastIndex(activeSeen: SeenQuestionEntry[]): SeenFastIndex {
  const qids = new Set<string>();
  const normTexts = new Set<string>();
  const concepts = new Set<string>();
  for (const s of activeSeen) {
    if (s.qid) qids.add(s.qid);
    if (s.normText) normTexts.add(s.normText);
    if (s.conceptKey) concepts.add(s.conceptKey);
  }
  return { qids, normTexts, concepts, entries: activeSeen };
}

function isQuestionBlockedWithIndex(q: QuizQuestion, idx: SeenFastIndex): boolean {
  if (idx.entries.length === 0) return false;
  if (idx.qids.has(q.id)) return true;
  const normQ = normalizeArabicQuestionText(q.question);
  if (idx.normTexts.has(normQ)) return true;
  const conceptQ = computeQuestionConceptKey(
    q.question,
    q.correctAnswerText || q.options[q.correctIndex] || ''
  );
  if (idx.concepts.has(conceptQ)) return true;
  return false;
}

export function isQuestionBlockedForUser(
  q: QuizQuestion,
  activeSeen: SeenQuestionEntry[]
): boolean {
  if (!activeSeen || activeSeen.length === 0) return false;
  const normQ = normalizeArabicQuestionText(q.question);
  const conceptQ = computeQuestionConceptKey(
    q.question,
    q.correctAnswerText || q.options[q.correctIndex] || ''
  );

  for (const seen of activeSeen) {
    if (seen.qid === q.id) return true;
    if (seen.normText && seen.normText === normQ) return true;
    if (seen.conceptKey && seen.conceptKey === conceptQ) return true;
  }
  return false;
}

export interface UserRepetitionStats {
  totalPool: number;
  blockedNow: number;
  available: number;
  expired: number;
  recent: SeenQuestionEntry[];
  readOk: boolean;
}

export function inspectUserRepetitionStats(
  userId: string,
  allQuestions: QuizQuestion[]
): UserRepetitionStats {
  const allEntries = loadUserSeenEntries(userId);
  const cutoff = Date.now() - SEVEN_DAYS_MS;

  const activeEntries: SeenQuestionEntry[] = [];
  let expiredCount = 0;

  for (const e of allEntries) {
    const ts = new Date(e.shownAt).getTime();
    if (Number.isFinite(ts) && ts >= cutoff) {
      activeEntries.push(e);
    } else {
      expiredCount += 1;
    }
  }

  let blockedQuestionsCount = 0;
  if (activeEntries.length > 0) {
    const fastIdx = buildSeenFastIndex(activeEntries);
    for (const q of allQuestions) {
      if (isQuestionBlockedWithIndex(q, fastIdx)) {
        blockedQuestionsCount += 1;
      }
    }
  }

  const recent = [...activeEntries]
    .sort((a, b) => String(b.shownAt).localeCompare(String(a.shownAt)))
    .slice(0, 15);

  return {
    totalPool: allQuestions.length,
    blockedNow: blockedQuestionsCount,
    available: Math.max(0, allQuestions.length - blockedQuestionsCount),
    expired: expiredCount,
    recent,
    readOk: true
  };
}

export function recordQuestionsShownToUser(
  userId: string,
  questions: QuizQuestion[],
  sessionId: string,
  source: 'solo' | 'room' = 'solo'
): void {
  const entries = loadUserSeenEntries(userId);
  const nowIso = new Date().toISOString();
  const nextRoundNumber =
    entries.reduce((max, item) => Math.max(max, item.roundNumber || 0), 0) + 1;

  const mapById = new Map<string, SeenQuestionEntry>();
  for (const e of entries) {
    mapById.set(e.qid, e);
  }

  for (const q of questions) {
    mapById.set(q.id, {
      qid: q.id,
      text: q.question,
      normText: normalizeArabicQuestionText(q.question),
      conceptKey: computeQuestionConceptKey(q.question, q.options[q.correctIndex] || ''),
      cat: q.category,
      sessionId,
      source,
      shownAt: nowIso,
      roundNumber: nextRoundNumber,
      answered: false,
      correct: null
    });
  }

  saveUserSeenEntries(userId, Array.from(mapById.values()));
}

export function recordUserAnswerResult(
  userId: string,
  qid: string,
  isCorrect: boolean
): void {
  const entries = loadUserSeenEntries(userId);
  const updated = entries.map((e) =>
    e.qid === qid
      ? { ...e, answered: true, correct: isCorrect }
      : e
  );
  saveUserSeenEntries(userId, updated);
}

/**
 * Structured non-repeating shuffle with category & concept interleaving:
 * 1. Performs Fisher-Yates shuffle.
 * 2. Re-orders items greedily so no two consecutive questions share the same
 *    category (when multiple categories exist), same correct answer, or high similarity.
 * 3. Ensures the very first question of the new round is never identical or similar
 *    to the last question shown to this user.
 */
export function structuredSmartShuffle(
  candidates: QuizQuestion[],
  count: number,
  lastSeenQuestionText?: string
): QuizQuestion[] {
  if (candidates.length === 0 || count <= 0) return [];

  // Step 1: Unbiased Fisher-Yates shuffle
  const pool = [...candidates];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Step 2: Greedy non-similar & category-diverse selection
  const selected: QuizQuestion[] = [];
  const targetCount = Math.min(count, pool.length);

  while (selected.length < targetCount && pool.length > 0) {
    const prevQ = selected.length > 0 ? selected[selected.length - 1] : null;

    // Find best next candidate that:
    // - Is NOT semantically similar to ANY already selected question in this round
    // - Does NOT share category or answer with prevQ (if possible)
    let chosenIdx = -1;

    for (let i = 0; i < pool.length; i++) {
      const cand = pool[i];

      // Strict check: never allow semantic duplicate of any question already in this round
      const collidesWithRound = selected.some((s) => areQuestionsSemanticallySimilar(s, cand));
      if (collidesWithRound) {
        pool.splice(i, 1);
        i--;
        continue;
      }

      // First question check against last question of previous round
      if (
        selected.length === 0 &&
        lastSeenQuestionText &&
        computeTokenJaccard(cand.question, lastSeenQuestionText) >= 0.45 &&
        pool.length > 1
      ) {
        continue;
      }

      // Prefer different category and different answer than immediate previous question
      if (prevQ) {
        const sameCat = cand.category === prevQ.category;
        const sameAns =
          normalizeAnswerKey(cand.options[cand.correctIndex] || '') ===
          normalizeAnswerKey(prevQ.options[prevQ.correctIndex] || '');
        if (!sameCat && !sameAns) {
          chosenIdx = i;
          break;
        }
      } else {
        chosenIdx = i;
        break;
      }
    }

    // Fallback if all remaining questions are in the same category (e.g. single-category filter)
    if (chosenIdx === -1 && pool.length > 0) {
      chosenIdx = 0;
    }

    if (chosenIdx !== -1) {
      const [picked] = pool.splice(chosenIdx, 1);
      selected.push(picked);
    } else {
      break;
    }
  }

  return selected;
}

export interface SmartRoundSelectionResult {
  status: 'ready' | 'exhausted' | 'empty_filter';
  questions: QuizQuestion[];
  poolCount: number;
  availableCount: number;
  blockedCount: number;
  suggestedCategories: Array<{ id: string; title: string; availableCount: number }>;
}

export function buildSmartRoundForUser(params: {
  userId: string;
  allQuestions: QuizQuestion[];
  category: string;
  difficulty: string;
  requestedCount: number;
}): SmartRoundSelectionResult {
  const { userId, allQuestions, category, difficulty, requestedCount } = params;

  const filterQuestion = (q: QuizQuestion, catId: string, diffId: string) => {
    const catMatch =
      catId === 'all'
        ? q.category !== 'kids' // Matches reference app: general solo pool focuses on adult/general unless kids selected, or includes all if needed
        : catId === 'kids'
        ? q.category === 'kids' || q.audience === 'kids'
        : q.category === catId;
    const diffMatch = diffId === 'all' || (q.difficulty || 'medium') === diffId;
    return catMatch && diffMatch;
  };

  let matchingPool = allQuestions.filter((q) => filterQuestion(q, category, difficulty));
  if (category === 'all' && matchingPool.length === 0) {
    matchingPool = allQuestions;
  }

  const allEntries = loadUserSeenEntries(userId);
  const cutoff = Date.now() - SEVEN_DAYS_MS;
  const activeSeen = allEntries.filter((e) => {
    const ts = new Date(e.shownAt).getTime();
    return Number.isFinite(ts) && ts >= cutoff;
  });

  const lastSeenEntry =
    activeSeen.length > 0
      ? [...activeSeen].sort((a, b) => String(b.shownAt).localeCompare(String(a.shownAt)))[0]
      : undefined;

  const fastSeenIdx = buildSeenFastIndex(activeSeen);
  const availablePool =
    activeSeen.length === 0
      ? matchingPool
      : matchingPool.filter((q) => !isQuestionBlockedWithIndex(q, fastSeenIdx));
  const blockedCount = matchingPool.length - availablePool.length;

  // Compute suggested categories that still have unseen questions
  const suggestedCategories = QUIZ_CATEGORIES_META.filter((c) => c.id !== 'all' && c.id !== category)
    .map((c) => {
      const catPool = allQuestions.filter((q) => filterQuestion(q, c.id, difficulty));
      const catUnseen =
        activeSeen.length === 0
          ? catPool
          : catPool.filter((q) => !isQuestionBlockedWithIndex(q, fastSeenIdx));
      return {
        id: c.id,
        title: c.title,
        availableCount: catUnseen.length
      };
    })
    .filter((c) => c.availableCount > 0)
    .sort((a, b) => b.availableCount - a.availableCount)
    .slice(0, 4);

  if (matchingPool.length === 0) {
    return {
      status: 'empty_filter',
      questions: [],
      poolCount: 0,
      availableCount: 0,
      blockedCount: 0,
      suggestedCategories
    };
  }

  if (availablePool.length === 0) {
    return {
      status: 'exhausted',
      questions: [],
      poolCount: matchingPool.length,
      availableCount: 0,
      blockedCount,
      suggestedCategories
    };
  }

  const roundQuestions = structuredSmartShuffle(
    availablePool,
    Math.min(requestedCount, availablePool.length),
    lastSeenEntry?.text
  );

  return {
    status: 'ready',
    questions: roundQuestions,
    poolCount: matchingPool.length,
    availableCount: availablePool.length,
    blockedCount,
    suggestedCategories
  };
}

/**
 * Deterministic per-session option shuffling (`Ms(xe, sessionId)` in reference app)
 * so options are varied per session and the correct answer is never revealed before user selection.
 */
export interface ShuffledQuizOption {
  id: string;
  originalIndex: number;
  text: string;
  correct: boolean;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getShuffledOptionsForSession(
  q: QuizQuestion,
  sessionId: string
): ShuffledQuizOption[] {
  const items: ShuffledQuizOption[] = q.options.map((text, idx) => ({
    id: `opt-${idx}`,
    originalIndex: idx,
    text,
    correct: idx === q.correctIndex
  }));

  let seed = hashSeed(`${q.id}:${sessionId}`);
  for (let i = items.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// ============================================================================
// Leaderboard & User Score Persistence (Preserving Existing Records)
// ============================================================================

export interface LeaderboardEntry {
  id: string;
  userId: string;
  name: string;
  total: number;
  games: number;
  correct: number;
  answered: number;
  weekKey: string;
  weekPoints: number;
  monthKey: string;
  monthPoints: number;
  lastSource: 'solo' | 'room';
  updatedAt: string;
}

const LEADERBOARD_STORAGE_KEY = 'nur_quiz_scores_v2';

export function getCurrentWeekKey(d = new Date()): string {
  const copy = new Date(d);
  const day = copy.getDay();
  copy.setDate(copy.getDate() - day);
  const m = String(copy.getMonth() + 1).padStart(2, '0');
  const dt = String(copy.getDate()).padStart(2, '0');
  return `${copy.getFullYear()}-${m}-${dt}`;
}

export function getCurrentMonthKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
}

export function getRankTitle(rank: number): string {
  if (rank === 1) return 'البطل';
  if (rank === 2) return 'المتألق';
  if (rank === 3) return 'المتميز';
  if (rank >= 4 && rank <= 10) return 'النخبة';
  return 'المشاركون';
}

// Initial preserved leaderboard records from the reference database
const INITIAL_PRESERVED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'u-d4acbb34-c7d6-4cfe-ad03-785fc68757eb',
    userId: 'd4acbb34-c7d6-4cfe-ad03-785fc68757eb',
    name: 'علي',
    total: 3800,
    games: 2,
    correct: 38,
    answered: 54,
    weekKey: getCurrentWeekKey(),
    weekPoints: 3800,
    monthKey: getCurrentMonthKey(),
    monthPoints: 3800,
    lastSource: 'room',
    updatedAt: '2026-11-04T15:59:06.328095+00:00'
  },
  {
    id: 'u-d-wrwworxz',
    userId: 'd-wrwworxz',
    name: 'علي2',
    total: 200,
    games: 1,
    correct: 2,
    answered: 4,
    weekKey: getCurrentWeekKey(),
    weekPoints: 200,
    monthKey: getCurrentMonthKey(),
    monthPoints: 200,
    lastSource: 'room',
    updatedAt: '2026-11-04T15:59:06.186625+00:00'
  }
];

export function loadLeaderboardEntries(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(INITIAL_PRESERVED_LEADERBOARD));
      return INITIAL_PRESERVED_LEADERBOARD;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_PRESERVED_LEADERBOARD;
    }
    return parsed;
  } catch {
    return INITIAL_PRESERVED_LEADERBOARD;
  }
}

export function upsertLeaderboardScore(params: {
  userId: string;
  name: string;
  points: number;
  correct: number;
  total: number;
  sessionId: string;
  source?: 'solo' | 'room';
}): LeaderboardEntry[] {
  const { userId, name, points, correct, total, sessionId, source = 'solo' } = params;
  const sessionLockKey = `nur_scored_session_${sessionId}`;
  try {
    if (localStorage.getItem(sessionLockKey)) {
      return loadLeaderboardEntries();
    }
    localStorage.setItem(sessionLockKey, '1');
  } catch {
    // ignore
  }

  const entries = loadLeaderboardEntries();
  const weekKey = getCurrentWeekKey();
  const monthKey = getCurrentMonthKey();
  const nowIso = new Date().toISOString();
  const cleanPoints = Math.max(0, Math.round(points));

  const idx = entries.findIndex((e) => e.userId === userId);
  if (idx >= 0) {
    const prev = entries[idx];
    const sameWeek = prev.weekKey === weekKey;
    const sameMonth = prev.monthKey === monthKey;
    entries[idx] = {
      ...prev,
      name: name.trim() || prev.name || 'لاعب',
      total: prev.total + cleanPoints,
      games: prev.games + 1,
      correct: prev.correct + Math.max(0, correct),
      answered: prev.answered + Math.max(0, total),
      weekKey,
      weekPoints: (sameWeek ? prev.weekPoints : 0) + cleanPoints,
      monthKey,
      monthPoints: (sameMonth ? prev.monthPoints : 0) + cleanPoints,
      lastSource: source,
      updatedAt: nowIso
    };
  } else {
    entries.push({
      id: `u-${userId}`,
      userId,
      name: name.trim() || 'لاعب',
      total: cleanPoints,
      games: 1,
      correct: Math.max(0, correct),
      answered: Math.max(0, total),
      weekKey,
      weekPoints: cleanPoints,
      monthKey,
      monthPoints: cleanPoints,
      lastSource: source,
      updatedAt: nowIso
    });
  }

  try {
    localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
  return entries;
}
