import { KidsEmbeddedQuestion } from './importedQuestionBank404';
import { KidsChapterGroup, KidsVerifiedQuestionRecord } from './kids200Questions';
import { RAW_KIDS_250_PART1, RawKids250Seed } from './kids250Part1';
import { RAW_KIDS_250_PART2 } from './kids250Part2';

export const RAW_KIDS_250_SEEDS: RawKids250Seed[] = [
  ...RAW_KIDS_250_PART1,
  ...RAW_KIDS_250_PART2
];

function buildKids250OptionsTuple(
  correct: string,
  distractors: [string, string, string],
  targetIndex: 0 | 1 | 2 | 3
): { options: [string, string, string, string]; answer: 0 | 1 | 2 | 3 } {
  const result: string[] = [];
  let dIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i === targetIndex) {
      result.push(correct);
    } else {
      result.push(distractors[dIdx++]);
    }
  }
  return {
    options: [result[0], result[1], result[2], result[3]],
    answer: targetIndex
  };
}

export const KIDS_250_NEW_QUESTIONS_DB: KidsVerifiedQuestionRecord[] = RAW_KIDS_250_SEEDS.map(
  (seed, index) => {
    const targetAnswerIndex = ((index * 3 + 2) % 4) as 0 | 1 | 2 | 3;
    const { options, answer } = buildKids250OptionsTuple(
      seed.correct,
      seed.distractors,
      targetAnswerIndex
    );

    return {
      id: seed.id,
      qid: seed.id,
      category: seed.cat,
      kidsCategoryGroup: seed.group,
      chapterNumber: seed.chapterNumber,
      chapterTitle: seed.chapterTitle,
      audience: 'kids',
      difficulty: seed.diff,
      level: seed.level,
      emoji: seed.emoji,
      text: seed.q,
      options,
      answer,
      correctAnswerText: seed.correct,
      explain: seed.explain,
      source: seed.source,
      status: 'approved',
      createdAt: '2026-11-17T10:00:00.000Z'
    };
  }
);

export const KIDS_250_EMBEDDED_QUESTIONS: Array<
  KidsEmbeddedQuestion & {
    diff: 'easy' | 'medium' | 'hard';
    correctAnswerText: string;
    group: KidsChapterGroup;
    chapterNumber: number;
    chapterTitle: string;
  }
> = KIDS_250_NEW_QUESTIONS_DB.map((rec) => ({
  id: rec.id,
  cat: rec.category,
  group: rec.kidsCategoryGroup,
  chapterNumber: rec.chapterNumber,
  chapterTitle: rec.chapterTitle,
  level: (rec.level as 'l1' | 'l2' | 'l3' | 'l4') || 'l2',
  diff: (rec.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
  emoji: rec.emoji || '📖',
  q: rec.text,
  options: rec.options,
  a: rec.answer,
  correctAnswerText: rec.correctAnswerText,
  explain: rec.explain,
  ref: rec.source
}));

export const KIDS_250_STATS_REPORT = {
  totalAdded: 250,
  byChapter: {
    aqeedah: 25,
    pillars: 25,
    quran: 25,
    prophets: 25,
    sirah: 25,
    akhlaq: 25,
    ibadat: 25,
    sahaba: 25,
    birr: 25,
    adhkar: 25
  }
};
