import type { ImportedQuestionRecord } from './importedQuestionBank404.ts';
import { ANGELS_SEED_DATA, ANGELS_RANKS_AND_VIRTUES } from './angelsEncyclopediaData.ts';

/**
 * Handcrafted core graded questions covering all required foundational questions
 * plus strict verification discipline (never basing answers on unverified claims).
 */
const CORE_ANGELS_QUESTIONS: ImportedQuestionRecord[] = [
  {
    id: 'ang-core-001',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'ممّ خلق الله تعالى الملائكة عليهم السلام كما ثبت في الحديث الصحيح؟',
    options: ['من نور', 'من طين', 'من نار', 'من ماء'],
    answer: 0,
    correctAnswerText: 'من نور',
    explain: 'قال النبي ﷺ: «خُلِقَتِ الْمَلَائِكَةُ مِنْ نُورٍ، وَخُلِقَ الْجَانُّ مِنْ مَارِجٍ مِنْ نَارٍ، وَخُلِقَ آدَمُ مِمَّا وُصِفَ لَكُمْ».',
    source: 'صحيح مسلم: ٢٩٩٦'
  },
  {
    id: 'ang-core-002',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'هل يعلم الملائكة الغيب من تلقاء أنفسهم؟',
    options: ['لا يعلمون الغيب إلا ما علّمهم الله تعالى', 'نعم يعلمون كل الغيب', 'يعلمون الغيب في الليل فقط', 'يعلمون الغيب بدون إذن الله'],
    answer: 0,
    correctAnswerText: 'لا يعلمون الغيب إلا ما علّمهم الله تعالى',
    explain: 'قال الملائكة في القرآن: ﴿سُبْحَانَكَ لَا عِلْمَ لَنَا إِلَّا مَا عَلَّمْتَنَا إِنَّكَ أَنتَ الْعَلِيمُ الْحَكِيمُ﴾.',
    source: 'سورة البقرة: ٣٢'
  },
  {
    id: 'ang-core-003',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الملك الموكل بالوحي إلى الأنبياء والرسل؟',
    options: ['جبريل عليه السلام', 'مالك عليه السلام', 'ملك الموت', 'ملك الجبال'],
    answer: 0,
    correctAnswerText: 'جبريل عليه السلام',
    explain: 'جبريل عليه السلام هو أمين الوحي الذي نزل بالقرآن على قلب النبي ﷺ بإذن الله.',
    source: 'سورة البقرة: ٩٧'
  },
  {
    id: 'ang-core-004',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'ما اسم الملك الذي ورد في القرآن الكريم خازناً للنار؟',
    options: ['مالك عليه السلام', 'جبريل عليه السلام', 'ميكائيل عليه السلام', 'هاروت عليه السلام'],
    answer: 0,
    correctAnswerText: 'مالك عليه السلام',
    explain: 'قال الله تعالى: ﴿وَنَادَوْا يَا مَالِكُ لِيَقْضِ عَلَيْنَا رَبُّكَ قَالَ إِنَّكُم مَّاكِثُونَ﴾.',
    source: 'سورة الزخرف: ٧٧'
  },
  {
    id: 'ang-core-005',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من الملك الذي يقبض الأرواح بأمر الله تعالى؟',
    options: ['ملك الموت', 'جبريل عليه السلام', 'مالك عليه السلام', 'ملك الجبال'],
    answer: 0,
    correctAnswerText: 'ملك الموت',
    explain: 'سماه الله في القرآن «ملك الموت» في سورة السجدة (١١)، ولم يثبت اسم عزرائيل في نص صحيح.',
    source: 'سورة السجدة: ١١'
  },
  {
    id: 'ang-core-006',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'ما وظيفة الكرام الكاتبين المذكورين في سورة الانفطار؟',
    options: ['كتابة أقوال الإنسان وأعماله بدقة وأمانة', 'إنزال المطر', 'حمل العرش', 'النفخ في الصور'],
    answer: 0,
    correctAnswerText: 'كتابة أقوال الإنسان وأعماله بدقة وأمانة',
    explain: 'قال تعالى: ﴿وَإِنَّ عَلَيْكُمْ لَحَافِظِينَ * كِرَامًا كَاتِبِينَ * يَعْلَمُونَ مَا تَفْعَلُونَ﴾.',
    source: 'سورة الانفطار: ١٠-١٢'
  },
  {
    id: 'ang-core-007',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'كم جناحاً رأى النبي ﷺ لجبريل عليه السلام على صورته التي خُلق عليها في الحديث الصحيح؟',
    options: ['ستمائة جناح', 'جناحان فقط', 'أربعة أجنحة', 'مائة جناح'],
    answer: 0,
    correctAnswerText: 'ستمائة جناح',
    explain: 'ثبت في صحيح البخاري (٣٢٣٢) ومسلم (١٧٤) عن ابن مسعود أن النبي ﷺ رأى جبريل وله ستمائة جناح.',
    source: 'صحيح البخاري: ٣٢٣٢ ومسلم: ١٧٤'
  },
  {
    id: 'ang-core-008',
    category: 'aqeedah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'كيف ورد وصف الملك الموكل بالنفخ في الصور في حديث سنن الترمذي (٢٤٣١) الصحيح، وأين ثبت اسم إسرافيل؟',
    options: [
      'وُصف في الترمذي بـ«صاحب القرن»، وثبت اسم «إسرافيل» في صحيح مسلم (٧٧٠)',
      'ورد اسم إسرافيل في سورة الفاتحة',
      'لم يرد ذكر النفخ في الصور في القرآن',
      'لم يرد اسم إسرافيل في أي كتاب حديث صحيح'
    ],
    answer: 0,
    correctAnswerText: 'وُصف في الترمذي بـ«صاحب القرن»، وثبت اسم «إسرافيل» في صحيح مسلم (٧٧٠)',
    explain: 'الحديث الصحيح في الترمذي (٢٤٣١) وصفه بـ«صاحب القرن»، وثبت اسم إسرافيل في دعاء الاستفتاح بصحيح مسلم (٧٧٠)، ونقل العلماء الإجماع على أنه صاحب الصور.',
    source: 'صحيح مسلم: ٧٧٠ وسنن الترمذي: ٢٤٣١'
  },
  {
    id: 'ang-core-009',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'ما حكم الإيمان بالملائكة في الإسلام؟',
    options: ['ركن من أركان الإيمان الستة', 'سنة مستحبة فقط', 'أمر اختياري', 'خاص بالعلماء فقط'],
    answer: 0,
    correctAnswerText: 'ركن من أركان الإيمان الستة',
    explain: 'الإيمان بالملائكة هو الركن الثاني من أركان الإيمان الستة بنص القرآن وحديث جبريل في صحيح مسلم (٨).',
    source: 'سورة البقرة: ٢٨٥ وصحيح مسلم: ٨'
  },
  {
    id: 'ang-core-010',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'هل يعصي الملائكة الله تعالى أو يتعبون من عبادته؟',
    options: ['لا يعصون الله ما أمرهم ولا يستكبرون ولا يستحسرون', 'يعصون أحياناً', 'يتعبون في الليل', 'ينامون كل يوم'],
    answer: 0,
    correctAnswerText: 'لا يعصون الله ما أمرهم ولا يستكبرون ولا يستحسرون',
    explain: 'قال الله تعالى: ﴿لَا يَعْصُونَ اللَّهَ مَا أَمَرَهُمْ وَيَفْعَلُونَ مَا يُؤْمَرُونَ﴾ وقال: ﴿يُسَبِّحُونَ اللَّيْلَ وَالنَّهَارَ لَا يَفْتُرُونَ﴾.',
    source: 'التحريم: ٦ والأنبياء: ٢٠'
  },
  {
    id: 'ang-core-011',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'ما السورة التي افتُتحت بذكر أجنحة الملائكة مثنى وثلاث ورباع؟',
    options: ['سورة فاطر', 'سورة الفاتحة', 'سورة قريش', 'سورة الإخلاص'],
    answer: 0,
    correctAnswerText: 'سورة فاطر',
    explain: 'قال تعالى في الآية الأولى من سورة فاطر: ﴿جَاعِلِ الْمَلَائِكَةِ رُسُلًا أُولِي أَجْنِحَةٍ مَّثْنَىٰ وَثُلَاثَ وَرُبَاعَ﴾.',
    source: 'سورة فاطر: ١'
  },
  {
    id: 'ang-core-012',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'كم عدد الملائكة الذين يدخلون البيت المعمور في السماء السابعة كل يوم ثم لا يعودون إليه؟',
    options: ['سبعون ألف ملك', 'مائة ملك', 'ألف ملك', 'عشرة ملائكة'],
    answer: 0,
    correctAnswerText: 'سبعون ألف ملك',
    explain: 'ثبت في حديث الإسراء والمعراج بصحيح البخاري (٣٢٠٧) ومسلم (١٦٢) أنه يدخله كل يوم سبعون ألف ملك ثم لا يعودون إليه أبداً.',
    source: 'صحيح البخاري: ٣٢٠٧ ومسلم: ١٦٢'
  },
  {
    id: 'ang-core-013',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'هل يأكل الملائكة أو يشربون؟',
    options: ['لا يأكلون ولا يشربون', 'يأكلون الخبز فقط', 'يشربون الماء كل صباح', 'يأكلون التمر فقط'],
    answer: 0,
    correctAnswerText: 'لا يأكلون ولا يشربون',
    explain: 'لما قدّم إبراهيم عليه السلام العجل الحنيذ لضيوفه من الملائكة لم تصل أيديهم إليه، قال تعالى: ﴿فَلَمَّا رَأَىٰ أَيْدِيَهُمْ لَا تَصِلُ إِلَيْهِ نَكِرَهُمْ﴾.',
    source: 'سورة هود: ٧٠'
  },
  {
    id: 'ang-core-014',
    category: 'aqeedah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'ما حكم اختراع ترتيب عددي لمقامات جميع الملائكة دون دليل شرعي؟',
    options: [
      'لا يجوز؛ لأن عالم الملائكة غيب يُتوقف فيه عند ما ثبت بالقرآن والسنة الصحيحة',
      'يجوز بالتخمين',
      'واجب على كل طالب',
      'مستحب في القصص'
    ],
    answer: 0,
    correctAnswerText: 'لا يجوز؛ لأن عالم الملائكة غيب يُتوقف فيه عند ما ثبت بالقرآن والسنة الصحيحة',
    explain: 'نثبت ما ثبت من فضل جبريل وحملة العرش وكبار الملائكة ولا نرتب الباقين عدداً دون نص.',
    source: 'أصول العقيدة عند أهل السنة'
  },
  {
    id: 'ang-core-015',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'ما موقفنا من تسمية ملك الموت بـ«عزرائيل» وخازن الجنة بـ«رضوان»؟',
    options: [
      'لم يثبت الاسمان في القرآن ولا في حديث صحيح فلا نجزم بهما',
      'كلاهما مذكور في سورة البقرة',
      'كلاهما في صحيح البخاري',
      'يجب الجزم بهما'
    ],
    answer: 0,
    correctAnswerText: 'لم يثبت الاسمان في القرآن ولا في حديث صحيح فلا نجزم بهما',
    explain: 'الثابت بالقرآن هو «ملك الموت» (السجدة: ١١) و«خزنة الجنة» (الزمر: ٧٣)، أما الاسمان فلم يصح بهما دليل مرفوع.',
    source: 'السجدة: ١١ والزمر: ٧٣'
  },
  {
    id: 'ang-core-016',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'ما الموقف الشرعي الصحيح من تصوير الملائكة على هيئة بشر أو أجنحة بشرية في الرسوم؟',
    options: [
      'لا يجوز تصويرهم؛ لأنهم عالم غيبي مكرم نكتفي فيه بالوصف الشرعي والرموز التعليمية المجردة',
      'يجوز رسمهم بوجوه بشرية',
      'مستحب في الكتب',
      'لا بأس به للأطفال'
    ],
    answer: 0,
    correctAnswerText: 'لا يجوز تصويرهم؛ لأنهم عالم غيبي مكرم نكتفي فيه بالوصف الشرعي والرموز التعليمية المجردة',
    explain: 'تعظيماً لملائكة الله والتزاماً بالآداب الشرعية، لا نرسمهم بوجوه أو أجساد بل نستخدم رموزاً مجردة للوظائف.',
    source: 'آداب العقيدة الإسلامية'
  },
  {
    id: 'ang-core-017',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'ما الصفة التي وصف الله بها الملائكة في سورة الأنبياء آية ٢٦؟',
    options: ['بل عباد مكرمون', 'شركاء في الملك', 'يعلمون الغيب', 'يأكلون الطعام'],
    answer: 0,
    correctAnswerText: 'بل عباد مكرمون',
    explain: 'قال تعالى: ﴿بَلْ عِبَادٌ مُّكْرَمُونَ * لَا يَسْبِقُونَهُ بِالْقَوْلِ وَهُم بِأَمْرِهِ يَعْمَلُونَ﴾.',
    source: 'سورة الأنبياء: ٢٦-٢٧'
  },
  {
    id: 'ang-core-018',
    category: 'aqeedah',
    audience: 'both',
    level: 'l1',
    difficulty: 'easy',
    text: 'من هم الملائكة الذين يحفظون الإنسان من بين يديه ومن خلفه بأمر الله؟',
    options: ['المعقّبات', 'الزبانية', 'هاروت وماروت', 'منكر ونكير'],
    answer: 0,
    correctAnswerText: 'المعقّبات',
    explain: 'قال تعالى في سورة الرعد (١١): ﴿لَهُ مُعَقِّبَاتٌ مِّن بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِ يَحْفَظُونَهُ مِنْ أَمْرِ اللَّهِ﴾.',
    source: 'سورة الرعد: ١١'
  },
  {
    id: 'ang-core-019',
    category: 'aqeedah',
    audience: 'both',
    level: 'l2',
    difficulty: 'medium',
    text: 'أي صحابي جليل استحت منه ملائكة الرحمن بشهادة النبي ﷺ؟',
    options: ['عثمان بن عفان رضي الله عنه', 'أبو جهل', 'أمية بن خلف', 'الوليد بن المغيرة'],
    answer: 0,
    correctAnswerText: 'عثمان بن عفان رضي الله عنه',
    explain: 'قال ﷺ في صحيح مسلم (٢٤٠١): «ألا أستحي من رجل تستحي منه الملائكة».',
    source: 'صحيح مسلم: ٢٤٠١'
  },
  {
    id: 'ang-core-020',
    category: 'aqeedah',
    audience: 'both',
    level: 'l3',
    difficulty: 'hard',
    text: 'ما أول ليلة أُنزِل فيها القرآن الكريم بواسطة جبريل عليه السلام؟',
    options: ['ليلة القدر في شهر رمضان', 'ليلة عيد الأضحى', 'ليلة عاشوراء', 'ليلة النصف من شعبان'],
    answer: 0,
    correctAnswerText: 'ليلة القدر في شهر رمضان',
    explain: 'قال تعالى: ﴿إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ﴾ وتتنزل الملائكة والروح (جبريل) فيها بإذن ربهم.',
    source: 'سورة القدر: ١-٤'
  }
];

function buildStructuredAngelQuestions(): ImportedQuestionRecord[] {
  const generated: ImportedQuestionRecord[] = [...CORE_ANGELS_QUESTIONS];
  let seq = 21;

  // 1. Add all 5 verified miniQuiz questions from each of the 27 Angels (= 135 verified questions)
  for (const angel of ANGELS_SEED_DATA) {
    angel.miniQuiz.forEach((mq, idx) => {
      const diff: 'easy' | 'medium' | 'hard' =
        idx < 2 ? 'easy' : idx < 4 ? 'medium' : 'hard';
      const lvl = diff === 'easy' ? 'l1' : diff === 'medium' ? 'l2' : 'l3';
      generated.push({
        id: `ang-db-${String(seq++).padStart(3, '0')}`,
        category: 'aqeedah',
        audience: 'both',
        level: lvl,
        difficulty: diff,
        text: mq.question,
        options: mq.options,
        answer: mq.correctIndex,
        correctAnswerText: mq.options[mq.correctIndex],
        explain: mq.explanation,
        source: mq.source
      });
    });
  }

  // 2. Add verified Quranic-Surah / Evidence matching questions across angels that have Quranic evidences (= ~27 questions)
  const quranAngels = ANGELS_SEED_DATA.filter((a) => a.quranEvidences.length > 0);
  const allSurahChoices = Array.from(
    new Set(quranAngels.map((a) => `سورة ${a.quranEvidences[0].surahName}`))
  );

  for (let i = 0; i < quranAngels.length; i++) {
    const a = quranAngels[i];
    const ev = a.quranEvidences[0];
    const correctLabel = `سورة ${ev.surahName}`;
    const distractors = allSurahChoices
      .filter((s) => s !== correctLabel)
      .slice((i * 2) % Math.max(1, allSurahChoices.length - 3), (i * 2) % Math.max(1, allSurahChoices.length - 3) + 3);
    if (distractors.length < 3) continue;
    const opts = [correctLabel, distractors[0], distractors[1], distractors[2]];
    const shift = i % 4;
    const rotated = opts.map((_, k) => opts[(k + 4 - shift) % 4]);
    const correctIdx = rotated.indexOf(correctLabel);

    generated.push({
      id: `ang-ev-${String(seq++).padStart(3, '0')}`,
      category: 'quran',
      audience: 'both',
      level: 'l2',
      difficulty: 'medium',
      text: `في أي سورة ورد هذا الدليل القرآني المرتبط بـ«${a.name}»: ${ev.verseText.slice(0, 72)}${ev.verseText.length > 72 ? '...' : ''}؟`,
      options: rotated,
      answer: correctIdx,
      correctAnswerText: correctLabel,
      explain: `ورد هذا الدليل القرآني في ${ev.ayahRangeLabel}.`,
      source: ev.ayahRangeLabel
    });
  }

  // 3. Add verified Role-to-Angel matching questions (= 27 questions)
  const rolePool = ANGELS_SEED_DATA.filter((a) => a.kind !== 'scholarly-clarification');
  for (let i = 0; i < rolePool.length; i++) {
    const target = rolePool[i];
    const others = rolePool
      .filter((x) => x.id !== target.id)
      .slice((i * 3) % (rolePool.length - 3), (i * 3) % (rolePool.length - 3) + 3);
    if (others.length < 3) continue;
    const opts = [target.name, others[0].name, others[1].name, others[2].name];
    const shift = (i + 1) % 4;
    const rotated = opts.map((_, k) => opts[(k + 4 - shift) % 4]);
    const correctIdx = rotated.indexOf(target.name);

    generated.push({
      id: `ang-role-${String(seq++).padStart(3, '0')}`,
      category: 'aqeedah',
      audience: 'both',
      level: i % 2 === 0 ? 'l1' : 'l2',
      difficulty: i % 2 === 0 ? 'easy' : 'medium',
      text: `من الملك أو الصنف من الملائكة الذي تتعلق به هذه المهمة الثابتة: «${target.shortTitle}»؟`,
      options: rotated,
      answer: correctIdx,
      correctAnswerText: target.name,
      explain: `${target.name}: ${target.role}`,
      source: target.comparisonSource
    });
  }

  // 4. Add verified Principles & Ranks questions (= 8 questions)
  for (let i = 0; i < ANGELS_RANKS_AND_VIRTUES.length; i++) {
    const p = ANGELS_RANKS_AND_VIRTUES[i];
    const wrong = ANGELS_RANKS_AND_VIRTUES.filter((x) => x.id !== p.id).slice(0, 3);
    const opts = [p.title, wrong[0].title, wrong[1].title, wrong[2].title];
    const shift = i % 4;
    const rotated = opts.map((_, k) => opts[(k + 4 - shift) % 4]);
    const correctIdx = rotated.indexOf(p.title);

    generated.push({
      id: `ang-rank-${String(seq++).padStart(3, '0')}`,
      category: 'aqeedah',
      audience: 'both',
      level: 'l3',
      difficulty: 'hard',
      text: `ما الحقيقة الإيمانية التي يدل عليها هذا الدليل: ${p.evidenceText.slice(0, 80)}${p.evidenceText.length > 80 ? '...' : ''}؟`,
      options: rotated,
      answer: correctIdx,
      correctAnswerText: p.title,
      explain: p.summary,
      source: p.evidenceSource
    });
  }

  return generated;
}

/**
 * 210+ verified, source-backed Angels Encyclopedia questions (Easy / Medium / Hard)
 */
export const ANGELS_QUIZ_QUESTIONS_DB: ImportedQuestionRecord[] =
  buildStructuredAngelQuestions();
