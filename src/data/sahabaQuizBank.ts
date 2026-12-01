import type { ImportedQuestionRecord } from './importedQuestionBank404.ts';
import { SAHABA_SEED_DATA, type SahabaRecord } from './sahabaEncyclopediaData.ts';

const CORE_SAHABA_QUESTIONS: ImportedQuestionRecord[] = [
  {
    id: 'sah-core-001',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من أول من آمن بالنبي ﷺ من الرجال وأول الخلفاء الراشدين؟',
    options: ['أبو بكر الصديق رضي الله عنه', 'عمر بن الخطاب رضي الله عنه', 'عثمان بن عفان رضي الله عنه', 'خالد بن الوليد رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'أبو بكر الصديق رضي الله عنه',
    explain: 'أبو بكر الصديق عبد الله بن أبي قحافة هو أول من أسلم من الرجال ورفيق النبي ﷺ في الهجرة وأول الخلفاء الراشدين.',
    source: 'صحيح البخاري (كتاب فضائل الصحابة)'
  },
  {
    id: 'sah-core-002',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من أول من آمن بالنبي ﷺ من النساء وكانت أولى أمهات المؤمنين؟',
    options: ['خديجة بنت خويلد رضي الله عنها', 'عائشة بنت أبي بكر رضي الله عنها', 'حفصة بنت عمر رضي الله عنها', 'أم سلمة رضي الله عنها'],
    answer: 0,
    correctAnswerText: 'خديجة بنت خويلد رضي الله عنها',
    explain: 'السيدة خديجة بنت خويلد رضي الله عنها أول من آمن بالنبي ﷺ على الإطلاق وواسته بمالها ونفسها.',
    source: 'صحيح البخاري: ٣٨١٨ وصحيح مسلم: ٢٤٣٥'
  },
  {
    id: 'sah-core-003',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الصحابي الجليل الذي لُقّب بـ «سيف الله المسلول»؟',
    options: ['خالد بن الوليد رضي الله عنه', 'عمرو بن العاص رضي الله عنه', 'أبو عبيدة بن الجراح رضي الله عنه', 'سعد بن أبي وقاص رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'خالد بن الوليد رضي الله عنه',
    explain: 'لقّبه النبي ﷺ بسيف الله المسلول حين أنقذ جيش المسلمين ببراعة في غزوة مؤتة.',
    source: 'صحيح البخاري: ٤٢٦٢'
  },
  {
    id: 'sah-core-004',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الصحابي الذي لُقّب بـ «أمين هذه الأمة» كما ثبت في الصحيحين؟',
    options: ['أبو عبيدة عامر بن الجراح رضي الله عنه', 'سلمان الفارسي رضي الله عنه', 'طلحة بن عبيد الله رضي الله عنه', 'الزبير بن العوام رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'أبو عبيدة عامر بن الجراح رضي الله عنه',
    explain: 'قال النبي ﷺ: «لكل أمة أمين، وأمين هذه الأمة أبو عبيدة بن الجراح».',
    source: 'صحيح البخاري: ٣٧٤٤ وصحيح مسلم: ٢٤١٩'
  },
  {
    id: 'sah-core-005',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الصحابية الجليلة التي لُقّبت بـ «ذات النطاقين»؟',
    options: ['أسماء بنت أبي بكر رضي الله عنهما', 'عائشة بنت أبي بكر رضي الله عنهما', 'نسيبة بنت كعب رضي الله عنها', 'أم سليم رضي الله عنها'],
    answer: 0,
    correctAnswerText: 'أسماء بنت أبي بكر رضي الله عنهما',
    explain: 'شقّت أسماء بنت أبي بكر نطاقها نصفين لتربط به سفرة وسقاء النبي ﷺ وأبيها في الهجرة فسمّاها النبي ﷺ ذات النطاقين.',
    source: 'صحيح البخاري: ٣٩٠٥'
  },
  {
    id: 'sah-core-006',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الصحابي الذي لُقّب بـ «ذو النورين» لأنه تزوج ابنتين من بنات النبي ﷺ؟',
    options: ['عثمان بن عفان رضي الله عنه', 'علي بن أبي طالب رضي الله عنه', 'عبد الرحمن بن عوف رضي الله عنه', 'سعيد بن زيد رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'عثمان بن عفان رضي الله عنه',
    explain: 'تزوج عثمان بن عفان رقية بنت النبي ﷺ ثم بعد وفاتها تزوج أختها أم كلثوم رضي الله عنهما.',
    source: 'صحيح البخاري والإصابة في تمييز الصحابة'
  },
  {
    id: 'sah-core-007',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من أول مؤذن في الإسلام الذي صبر على التعذيب وهو يقول «أحدٌ أحد»؟',
    options: ['بلال بن رباح رضي الله عنه', 'عمار بن ياسر رضي الله عنه', 'خباب بن الأرت رضي الله عنه', 'صهيب الرومي رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'بلال بن رباح رضي الله عنه',
    explain: 'بلال بن رباح الحبشي هو مؤذن رسول الله ﷺ وأول من أذّن للصلاة في الإسلام.',
    source: 'صحيح البخاري وسير أعلام النبلاء'
  },
  {
    id: 'sah-core-008',
    category: 'seerah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من أكثر الصحابة رواية للحديث النبوي الشريف عن رسول الله ﷺ؟',
    options: ['أبو هريرة رضي الله عنه', 'أبو بكر الصديق رضي الله عنه', 'زيد بن حارثة رضي الله عنه', 'بلال بن رباح رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'أبو هريرة رضي الله عنه',
    explain: 'أكثر الصحابة رواية للحديث هو أبو هريرة عبد الرحمن بن صخر الدوسي رضي الله عنه (نحو ٥٣٧٤ حديثاً بالمكررات).',
    source: 'سير أعلام النبلاء والإصابة في تمييز الصحابة'
  },
  {
    id: 'sah-core-009',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من أكثر النساء وأمهات المؤمنين رواية للحديث النبوي الشريف؟',
    options: ['عائشة بنت أبي بكر رضي الله عنها', 'سودة بنت زمعة رضي الله عنها', 'جويرية بنت الحارث رضي الله عنها', 'صفية بنت حيي رضي الله عنها'],
    answer: 0,
    correctAnswerText: 'عائشة بنت أبي بكر رضي الله عنها',
    explain: 'روت أم المؤمنين عائشة رضي الله عنها نحو ٢٢١٠ أحاديث، وكانت من أفقه الصحابة وأعلمهم.',
    source: 'سير أعلام النبلاء والإصابة'
  },
  {
    id: 'sah-core-010',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من الصحابي الذي لُقّب بـ «حبر الأمة وترجمان القرآن»؟',
    options: ['عبد الله بن عباس رضي الله عنهما', 'عبد الله بن عمر رضي الله عنهما', 'جابر بن عبد الله رضي الله عنهما', 'أنس بن مالك رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'عبد الله بن عباس رضي الله عنهما',
    explain: 'دعا له النبي ﷺ قائلاً: «اللهم فقهه في الدين وعلمه التأويل»، فاشتهر بحبر الأمة وترجمان القرآن.',
    source: 'صحيح البخاري: ١٤٣ ومسند أحمد'
  },
  {
    id: 'sah-core-011',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من أول شهيدة في الإسلام صبرت على التعذيب في مكة؟',
    options: ['سمية بنت خياط رضي الله عنها', 'نسيبة بنت كعب رضي الله عنها', 'أسماء بنت عميس رضي الله عنها', 'أم حرام بنت ملحان رضي الله عنها'],
    answer: 0,
    correctAnswerText: 'سمية بنت خياط رضي الله عنها',
    explain: 'سمية أم عمار بن ياسر رضي الله عنهم هي أول شهيدة في الإسلام.',
    source: 'الطبقات الكبرى والإصابة في تمييز الصحابة'
  },
  {
    id: 'sah-core-012',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من الصحابي الذي أشار بحفر الخندق حول المدينة المنورة في غزوة الأحزاب؟',
    options: ['سلمان الفارسي رضي الله عنه', 'أبو ذر الغفاري رضي الله عنه', 'معاذ بن جبل رضي الله عنه', 'سعد بن معاذ رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'سلمان الفارسي رضي الله عنه',
    explain: 'أشار سلمان الفارسي رضي الله عنه بحفر الخندق فأعجب النبي ﷺ بالرأي وشارك بنفسه في الحفر.',
    source: 'سيرة ابن هشام وصحيح البخاري'
  },
  {
    id: 'sah-core-013',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من الصحابي الذي اهتزّ عرش الرحمن لموته كما ثبت في الصحيحين؟',
    options: ['سعد بن معاذ رضي الله عنه', 'سعد بن عبادة رضي الله عنه', 'أسيد بن حضير رضي الله عنه', 'أبو أيوب الأنصاري رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'سعد بن معاذ رضي الله عنه',
    explain: 'قال النبي ﷺ: «اهتزّ عرش الرحمن لموت سعد بن معاذ» وهو سيد الأوس من الأنصار.',
    source: 'صحيح البخاري: ٣٨٠٣ وصحيح مسلم: ٢٤٦٦'
  },
  {
    id: 'sah-core-014',
    category: 'seerah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'من الصحابي الذي كُلّف بجمع القرآن الكريم في عهد أبي بكر وعثمان رضي الله عنهما؟',
    options: ['زيد بن ثابت رضي الله عنه', 'أبو هريرة رضي الله عنه', 'بلال بن رباح رضي الله عنه', 'خالد بن الوليد رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'زيد بن ثابت رضي الله عنه',
    explain: 'اختاره أبو بكر ثم عثمان رضي الله عنهما لرئاسة لجنة جمع القرآن ونسخ المصاحف لإتقانه وحفظه وكتابته للوحي.',
    source: 'صحيح البخاري: ٤٩٨٦'
  },
  {
    id: 'sah-core-015',
    category: 'seerah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'من الصحابي الذي لُقّب بـ «صاحب سرّ رسول الله ﷺ»؟',
    options: ['حذيفة بن اليمان رضي الله عنه', 'أبو موسى الأشعري رضي الله عنه', 'عمران بن حصين رضي الله عنه', 'البراء بن عازب رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'حذيفة بن اليمان رضي الله عنه',
    explain: 'ائتمنه النبي ﷺ على أسماء المنافقين وأخبار الفتن، فكان يُعرف بصاحب سر رسول الله ﷺ.',
    source: 'صحيح البخاري: ٣٧٤٣ وسير أعلام النبلاء'
  },
  {
    id: 'sah-core-016',
    category: 'seerah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'من الصحابي الوحيد الذي ذُكر اسمه صريحاً في القرآن الكريم؟',
    options: ['زيد بن حارثة رضي الله عنه', 'أبو بكر الصديق رضي الله عنه', 'عثمان بن عفان رضي الله عنه', 'مصعب بن عمير رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'زيد بن حارثة رضي الله عنه',
    explain: 'ذُكر اسم زيد بن حارثة صريحاً في قوله تعالى: ﴿فَلَمَّا قَضَىٰ زَيْدٌ مِّنْهَا وَطَرًا﴾ في سورة الأحزاب.',
    source: 'سورة الأحزاب: ٣٧'
  },
  {
    id: 'sah-core-017',
    category: 'seerah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'من الصحابي الذي لُقّب بـ «حواريّ رسول الله ﷺ» في الحديث الصحيح؟',
    options: ['الزبير بن العوام رضي الله عنه', 'طلحة بن عبيد الله رضي الله عنه', 'سعيد بن زيد رضي الله عنه', 'سعد بن أبي وقاص رضي الله عنه'],
    answer: 0,
    correctAnswerText: 'الزبير بن العوام رضي الله عنه',
    explain: 'قال النبي ﷺ: «إن لكل نبي حوارياً، وحواريّ الزبير بن العوام».',
    source: 'صحيح البخاري: ٢٨٤٦ وصحيح مسلم: ٢٤١٥'
  },
  {
    id: 'sah-core-018',
    category: 'seerah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'من الصحابية الجليلة التي أقامت خيمة في المسجد النبوي لمداواة الجرحى والمرضى؟',
    options: ['رفيدة الأسلمية رضي الله عنها', 'الخنساء رضي الله عنها', 'أم هانئ رضي الله عنها', 'خولة بنت ثعلبة رضي الله عنها'],
    answer: 0,
    correctAnswerText: 'رفيدة الأسلمية رضي الله عنها',
    explain: 'كانت لرفيدة الأسلمية خيمة في المسجد النبوي تعالج فيها الجرحى، وفيها عولج سعد بن معاذ يوم الخندق.',
    source: 'الإصابة في تمييز الصحابة والأدب المفرد للبخاري'
  }
];

function buildSahabaQuestionsFromSeed(records: SahabaRecord[]): ImportedQuestionRecord[] {
  const generated: ImportedQuestionRecord[] = [];
  const seenTexts = new Set<string>(CORE_SAHABA_QUESTIONS.map((q) => q.text.trim()));

  // 1) Post-story verified question from every companion (110 questions!)
  records.forEach((rec, idx) => {
    const pq = rec.postStoryQuestion;
    if (!pq || !pq.question || seenTexts.has(pq.question.trim())) return;
    seenTexts.add(pq.question.trim());
    const diff: 'easy' | 'medium' | 'hard' =
      idx % 3 === 0 ? 'easy' : idx % 3 === 1 ? 'medium' : 'hard';
    generated.push({
      id: `sah-story-${rec.id}`,
      category: 'seerah',
      audience: 'both',
      level: diff === 'easy' ? 'l1' : diff === 'medium' ? 'l2' : 'l3',
      difficulty: diff,
      text: pq.question,
      options: [...pq.options],
      answer: pq.correctIndex,
      correctAnswerText: pq.options[pq.correctIndex] || pq.options[0],
      explain: pq.explanation,
      source: pq.source
    });
  });

  // 2) Authentic laqab (famous title) matching questions (~65 questions)
  const titledRecords = records.filter(
    (r) =>
      r.laqab &&
      r.laqab.length >= 4 &&
      !r.laqab.includes('غير معروف') &&
      !r.laqab.includes('لا يوجد')
  );

  titledRecords.forEach((rec, idx) => {
    const firstTitle = rec.laqab.split('،')[0].trim();
    if (!firstTitle || firstTitle.length < 4 || firstTitle.length > 52) return;
    const isFemale = rec.gender === 'female';
    const qText = isFemale
      ? `من الصحابية الجليلة التي عُرفت بلقب «${firstTitle}»؟`
      : `من الصحابي الجليل الذي عُرف بلقب «${firstTitle}»؟`;
    if (seenTexts.has(qText)) return;
    seenTexts.add(qText);

    const sameGenderPool = records.filter((other) => other.id !== rec.id && other.gender === rec.gender);
    const distractors: string[] = [];
    for (let step = 1; step <= sameGenderPool.length && distractors.length < 3; step++) {
      const candidate = sameGenderPool[(idx * 5 + step * 3) % sameGenderPool.length];
      if (candidate && !distractors.includes(candidate.shortName) && candidate.shortName !== rec.shortName) {
        distractors.push(candidate.shortName);
      }
    }
    if (distractors.length < 3) return;

    const correctPos = idx % 4;
    const options = [...distractors];
    options.splice(correctPos, 0, rec.shortName);

    const diff: 'easy' | 'medium' | 'hard' =
      rec.categories.includes('ten-promised') || rec.categories.includes('mothers-of-believers')
        ? 'easy'
        : idx % 2 === 0
        ? 'medium'
        : 'hard';

    generated.push({
      id: `sah-laqab-${rec.id}`,
      category: 'seerah',
      audience: 'both',
      level: diff === 'easy' ? 'l1' : diff === 'medium' ? 'l2' : 'l3',
      difficulty: diff,
      text: qText,
      options,
      answer: correctPos,
      correctAnswerText: rec.shortName,
      explain: `${rec.shortName}: ${rec.laqabReason}`,
      source: rec.sources[0] || 'الإصابة في تمييز الصحابة'
    });
  });

  // 3) Authentic Kunyah & Category classification questions (~45 questions)
  const kunyahPool = records.filter(
    (r) =>
      r.kunyah &&
      r.kunyah.length >= 4 &&
      !r.kunyah.includes('غير معروف') &&
      !r.shortName.includes(r.kunyah.split(' ')[0] + ' ' + (r.kunyah.split(' ')[1] || ''))
  );

  kunyahPool.slice(0, 45).forEach((rec, idx) => {
    const cleanKunyah = rec.kunyah.split('(')[0].split('،')[0].trim();
    if (!cleanKunyah || cleanKunyah.length < 4) return;
    const qText =
      rec.gender === 'female'
        ? `ما كنية الصحابية الجليلة ${rec.shortName} رضي الله عنها؟`
        : `ما كنية الصحابي الجليل ${rec.shortName} رضي الله عنه؟`;
    if (seenTexts.has(qText)) return;
    seenTexts.add(qText);

    const otherKunyahs = kunyahPool
      .filter((o) => o.id !== rec.id && o.gender === rec.gender)
      .map((o) => o.kunyah.split('(')[0].split('،')[0].trim())
      .filter((k) => k && k !== cleanKunyah);

    const uniqueDistractors: string[] = [];
    for (let step = 0; step < otherKunyahs.length && uniqueDistractors.length < 3; step++) {
      const k = otherKunyahs[(idx * 3 + step * 5) % otherKunyahs.length];
      if (k && !uniqueDistractors.includes(k)) uniqueDistractors.push(k);
    }
    if (uniqueDistractors.length < 3) return;

    const correctPos = (idx + 1) % 4;
    const options = [...uniqueDistractors];
    options.splice(correctPos, 0, cleanKunyah);

    generated.push({
      id: `sah-kunyah-${rec.id}`,
      category: 'seerah',
      audience: 'both',
      level: idx % 2 === 0 ? 'l2' : 'l3',
      difficulty: idx % 2 === 0 ? 'medium' : 'hard',
      text: qText,
      options,
      answer: correctPos,
      correctAnswerText: cleanKunyah,
      explain: `كنية ${rec.shortName} هي «${rec.kunyah}» كما ثبت في كتب التراجم.`,
      source: rec.sources[0] || 'سير أعلام النبلاء والإصابة'
    });
  });

  return [...CORE_SAHABA_QUESTIONS, ...generated];
}

export const SAHABA_QUIZ_QUESTIONS_DB: ImportedQuestionRecord[] =
  buildSahabaQuestionsFromSeed(SAHABA_SEED_DATA);
