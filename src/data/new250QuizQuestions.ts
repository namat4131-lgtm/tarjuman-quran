import { ImportedQuestionRecord } from './importedQuestionBank404';
import { RAW_QUIZ_250_PART1, RawQuiz250Seed } from './new250QuizPart1';
import { RAW_QUIZ_250_PART2 } from './new250QuizPart2';

export interface Quiz250QuestionRecord extends ImportedQuestionRecord {
  correctAnswerText: string;
  topicName: string;
}

const ALL_250_QUIZ_SEEDS: RawQuiz250Seed[] = [
  ...RAW_QUIZ_250_PART1,
  ...RAW_QUIZ_250_PART2
];

function buildQuiz250Record(seed: RawQuiz250Seed, idx: number): Quiz250QuestionRecord {
  const answerIdx = (idx + Math.floor(idx / 4)) % 4;
  const options: string[] = [];
  let dPtr = 0;

  for (let pos = 0; pos < 4; pos++) {
    if (pos === answerIdx) {
      options.push(seed.correctOption);
    } else {
      options.push(seed.distractors[dPtr++]);
    }
  }

  return {
    id: seed.id,
    qid: seed.id,
    category: seed.category,
    topicName: seed.topicName,
    difficulty: seed.difficulty,
    audience: 'adults',
    text: seed.text,
    options,
    answer: answerIdx,
    correctAnswerText: seed.correctOption,
    explain: seed.explain,
    source: seed.source,
    status: 'approved',
    createdAt: '2026-11-17T15:00:00.000Z'
  };
}

export const NEW_250_QUIZ_QUESTIONS_DB: Quiz250QuestionRecord[] =
  ALL_250_QUIZ_SEEDS.map((seed, idx) => buildQuiz250Record(seed, idx));
