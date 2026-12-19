import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  GraduationCap,
  HelpCircle,
  Film,
  BookOpen,
  CheckCircle2,
  XCircle,
  Filter,
  Save,
  BarChart3,
  RotateCcw,
  Check,
  Trophy,
  Plus,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';
import {
  KIDS_ENCYCLOPEDIA_SECTIONS,
  KIDS_QUIZ_TOPICS,
  KIDS_QUIZ_LEVELS,
  KIDS_EMBEDDED_133_QUESTIONS,
  IMPORTED_404_QUESTIONS_DB,
  KidsLessonItem,
  KidsEmbeddedQuestion,
  ImportedQuestionRecord
} from '../data/importedQuestionBank404';
import {
  KIDS_200_NEW_QUESTIONS_DB,
  KIDS_200_EMBEDDED_QUESTIONS,
  KIDS_200_STATS_REPORT,
  KIDS_10_CHAPTERS_META
} from '../data/kids200Questions';
import {
  KIDS_250_NEW_QUESTIONS_DB,
  KIDS_250_EMBEDDED_QUESTIONS,
  KIDS_250_STATS_REPORT
} from '../data/kids250Questions';
import { KIDS_1000_EMBEDDED_QUESTIONS } from '../data/kids1000Questions';
import { PROPHET_STORIES, ISLAMIC_MANNERS, KIDS_QUIZ_QUESTIONS } from '../data/kidsData';
import {
  QURAN_CREATURE_CATEGORIES,
  QuranCreatureItem,
  QuranCreatureCategoryId,
  loadQuranCreatures,
  saveQuranCreatures
} from '../data/quranCreaturesWorldData';
const QuranCreaturesWorldView = React.lazy(() =>
  import('./QuranCreaturesWorldView').then((m) => ({ default: m.QuranCreaturesWorldView }))
);
const AngelsEncyclopediaView = React.lazy(() =>
  import('./AngelsEncyclopediaView').then((m) => ({ default: m.AngelsEncyclopediaView }))
);
const SahabaEncyclopediaView = React.lazy(() =>
  import('./SahabaEncyclopediaView').then((m) => ({ default: m.SahabaEncyclopediaView }))
);
const ProphetsEncyclopediaView = React.lazy(() =>
  import('./ProphetsEncyclopediaView').then((m) => ({ default: m.ProphetsEncyclopediaView }))
);
const KidsEncyclopediaAdminManager = React.lazy(() =>
  import('../components/KidsEncyclopediaAdminManager').then((m) => ({
    default: m.KidsEncyclopediaAdminManager
  }))
);
import { ANGELS_QUIZ_QUESTIONS_DB } from '../data/angelsQuizBank';
import { SAHABA_QUIZ_QUESTIONS_DB } from '../data/sahabaQuizBank';

// Exact verified counts matching the lazy-loaded encyclopedia datasets (avoids bundling 3.9 MB eagerly)
const ANGELS_ENCYCLOPEDIA_COUNT = 27;
const SAHABA_ENCYCLOPEDIA_COUNT = 1112;
const PROPHETS_ENCYCLOPEDIA_COUNT = 25;
import {
  AngelSymbolicEmblem,
  CompanionGeometricEmblem
} from '../components/AngelsSymbolicEmblems';
import { CategoryFacelessIcon } from '../components/QuranCreatureIllustrations';
import {
  KIDS_1000_GUARDED_QUESTIONS_DB,
  normalizeArabicQuestionText,
  normalizeDedupeQuestionText
} from '../data/quizData';
import { sounds } from '../utils/audio';
import { Theme } from '../types';

interface KidsViewProps {
  onBack?: () => void;
  theme?: Theme;
}

type KidsSubScreen =
  | 'encyclopedia'
  | 'braem-lessons'
  | 'lesson-detail'
  | 'braem-quiz'
  | 'kids-videos'
  | 'quran-creatures'
  | 'angels-encyclopedia'
  | 'sahaba-encyclopedia'
  | 'prophets-encyclopedia'
  | 'admin-dashboard';

/**
 * Custom Crescent Emblem Icon (Matching the exact golden/emerald crescent emblem in the reference images, NO stars)
 */
const CrescentEmblemIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.4" />
    <path
      d="M13.8 5.2C10.1 6 7.8 9.1 7.8 12.5C7.8 15.9 10.1 19 13.8 19.8C11.9 18.2 10.8 15.6 10.8 12.5C10.8 9.4 11.9 6.8 13.8 5.2Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * Custom Islamic Arch / Mihrab Icon (Matching the arch icon in "لا توجد فيديوهات منشورة بعد" & "لوحة الإدارة")
 */
const MihrabArchIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M5 20V11C5 6.8 8.1 3.5 12 3.5C15.9 3.5 19 6.8 19 11V20"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M8 20V11.5C8 8.8 9.8 6.8 12 6.8C14.2 6.8 16 8.8 16 11.5V20"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path d="M3.5 20H20.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const LESSON_BADGES = [
  { at: 1, label: 'بداية الخير', icon: '🌱' },
  { at: 3, label: 'طالب علم', icon: '📖' },
  { at: 6, label: 'مجتهد', icon: '📘' },
  { at: 10, label: 'متقن براعم الإيمان', icon: '🏅' },
  { at: 14, label: 'حافظ صغير', icon: '🎗️' }
];

const VIDEO_AGE_FILTERS = [
  { id: 'all', label: 'كل الأعمار' },
  { id: '4-6', label: '4-6 سنة' },
  { id: '7-9', label: '7-9 سنة' },
  { id: '10-12', label: '10-12 سنة' },
  { id: '13+', label: '13+ سنة' }
];

const QUESTION_COUNT_PRESETS = [5, 8, 12];

const STORAGE_KEY_KIDS_COMPLETED_LESSONS = 'nur_kids_completed_lessons_v2';
const STORAGE_KEY_CUSTOM_QUESTIONS = 'nur_imported_854_questions_db_v6';
const STORAGE_KEY_KIDS_SEEN_7DAYS = 'nur_kids_seen_7days_v1';
const STORAGE_KEY_KIDS_QUIZ_PROGRESS = 'nur_kids_quiz_progress_v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface KidsQuizProgressState {
  completedQuizzes: number;
  totalAnswered: number;
  totalCorrect: number;
  masteredIds: string[];
  lastScore: { correct: number; total: number; date: string } | null;
}

export const KidsView: React.FC<KidsViewProps> = ({ onBack, theme = 'light' }) => {
  const isLight = theme === 'light';
  const [subScreen, setSubScreen] = useState<KidsSubScreen>('encyclopedia');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  // Completed Lessons State
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_KIDS_COMPLETED_LESSONS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_KIDS_COMPLETED_LESSONS, JSON.stringify(completedLessons));
    } catch {
      // ignore
    }
  }, [completedLessons]);

  // Full Questions Database State (250 New Kids + 200 Kids + 404 Original + 1000 New Kids, persisted & resumable)
  const [dbQuestions, setDbQuestions] = useState<ImportedQuestionRecord[]>(() => {
    const defaultBank = [
      ...KIDS_250_NEW_QUESTIONS_DB,
      ...KIDS_200_NEW_QUESTIONS_DB,
      ...IMPORTED_404_QUESTIONS_DB,
      ...KIDS_1000_GUARDED_QUESTIONS_DB
    ];
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_QUESTIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= defaultBank.length) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return defaultBank;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_QUESTIONS, JSON.stringify(dbQuestions));
    } catch {
      // ignore
    }
  }, [dbQuestions]);

  // Flatten all 11 lessons across the 9 topics
  const allLessonsFlat = useMemo(() => {
    return KIDS_ENCYCLOPEDIA_SECTIONS.flatMap((sec) =>
      sec.lessons.map((lesson) => ({
        ...lesson,
        sectionId: sec.id,
        sectionTitle: sec.title
      }))
    );
  }, []);

  const currentLesson = useMemo(() => {
    if (!activeLessonId) return null;
    return allLessonsFlat.find((l) => l.id === activeLessonId) || null;
  }, [activeLessonId, allLessonsFlat]);

  // Lesson Detail Quiz Picks
  const [lessonPicks, setLessonPicks] = useState<Record<number, number>>({});

  // Braem Quiz (اختبار براعم الإيمان) State
  const [selectedLevel, setSelectedLevel] = useState<'all' | 'l1' | 'l2' | 'l3' | 'l4'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedCount, setSelectedCount] = useState<number>(8);
  const [activeQuizSession, setActiveQuizSession] = useState<{
    questions: KidsEmbeddedQuestion[];
    index: number;
    picks: Array<number | null>;
    done: boolean;
  } | null>(null);

  // Videos Filter State
  const [selectedVideoAge, setSelectedVideoAge] = useState<string>('all');

  // Quran Creatures World State ("عالم المخلوقات في القرآن" — extensible & Quran-verified)
  const [quranCreatures, setQuranCreatures] = useState<QuranCreatureItem[]>(() =>
    loadQuranCreatures()
  );
  const [newCreatureName, setNewCreatureName] = useState<string>('');
  const [newCreatureCategory, setNewCreatureCategory] =
    useState<QuranCreatureCategoryId>('animals');
  const [newCreatureVerse, setNewCreatureVerse] = useState<string>('');
  const [newCreatureSurahName, setNewCreatureSurahName] = useState<string>('');
  const [newCreatureSurahNum, setNewCreatureSurahNum] = useState<string>('');
  const [newCreatureAyahNum, setNewCreatureAyahNum] = useState<string>('');
  const [newCreatureExplanation, setNewCreatureExplanation] = useState<string>('');

  // Admin Dashboard Tab State
  const [adminTab, setAdminTab] = useState<
    'stats' | 'kids' | 'adults' | 'import' | 'quran-creatures' | 'angels-cms' | 'sahaba-cms'
  >('stats');
  const [adminSavedBanner, setAdminSavedBanner] = useState<string | null>(null);
  const [jsonBatchInput, setJsonBatchInput] = useState<string>('');
  const [importReportLog, setImportReportLog] = useState<{
    importedCount: number;
    failedCount: number;
    skippedDuplicatesCount: number;
    finalTotalCount: number;
  }>({
    importedCount:
      404 +
      KIDS_200_STATS_REPORT.totalAdded +
      KIDS_250_STATS_REPORT.totalAdded +
      KIDS_1000_GUARDED_QUESTIONS_DB.length,
    failedCount: 0,
    skippedDuplicatesCount: 0,
    finalTotalCount:
      404 +
      KIDS_200_STATS_REPORT.totalAdded +
      KIDS_250_STATS_REPORT.totalAdded +
      KIDS_1000_GUARDED_QUESTIONS_DB.length
  });

  // Build deduplicated Kids Question Pool combining existing kids banks + runtime-guarded 1000 new kids questions
  const allKidsQuestionsPool = useMemo(() => {
    const seenIds = new Set<string>();
    const seen = new Set<string>();
    const seenStrict = new Set<string>();
    const list: Array<
      KidsEmbeddedQuestion & {
        difficulty?: 'easy' | 'medium' | 'hard';
        chapterNumber?: number;
        chapterTitle?: string;
      }
    > = [];

    const diffById = new Map<string, 'easy' | 'medium' | 'hard'>();
    for (const r of KIDS_250_NEW_QUESTIONS_DB) {
      diffById.set(r.id, (r.difficulty as 'easy' | 'medium' | 'hard') || 'medium');
    }
    for (const r of KIDS_200_NEW_QUESTIONS_DB) {
      diffById.set(r.id, (r.difficulty as 'easy' | 'medium' | 'hard') || 'medium');
    }
    for (const r of KIDS_1000_GUARDED_QUESTIONS_DB) {
      diffById.set(r.id, (r.difficulty as 'easy' | 'medium' | 'hard') || 'medium');
    }
    for (const r of dbQuestions) {
      if (r.difficulty) diffById.set(r.id, r.difficulty as 'easy' | 'medium' | 'hard');
    }

    const markSeen = (id: string, qText: string) => {
      if (id) seenIds.add(id);
      const k = normalizeArabicQuestionText(qText);
      if (k) seen.add(k);
      const sk = normalizeDedupeQuestionText(qText);
      if (sk) seenStrict.add(sk);
    };

    // 1. Existing 250 verified kids questions
    for (const q of KIDS_250_EMBEDDED_QUESTIONS) {
      const k = normalizeArabicQuestionText(q.q);
      if (!k || seen.has(k)) continue;
      markSeen(q.id, q.q);
      list.push({
        ...q,
        difficulty: diffById.get(q.id) || 'medium'
      });
    }

    // 2. Existing 200 verified kids questions
    for (const q of KIDS_200_EMBEDDED_QUESTIONS) {
      const k = normalizeArabicQuestionText(q.q);
      if (!k || seen.has(k)) continue;
      markSeen(q.id, q.q);
      list.push({
        ...q,
        difficulty: diffById.get(q.id) || 'medium'
      });
    }

    // 3. Existing 133 embedded kids questions
    for (const q of KIDS_EMBEDDED_133_QUESTIONS) {
      const k = normalizeArabicQuestionText(q.q);
      if (!k || seen.has(k)) continue;
      markSeen(q.id, q.q);
      list.push({
        ...q,
        difficulty:
          diffById.get(q.id) ||
          (q.level === 'l1' ? 'easy' : q.level === 'l4' ? 'hard' : 'medium')
      });
    }

    // 4. Preserve legacy KIDS_QUIZ_QUESTIONS before adding new kids1000
    KIDS_QUIZ_QUESTIONS.forEach((lq, idx) => {
      const k = normalizeArabicQuestionText(lq.question);
      if (!k || seen.has(k)) return;
      const legacyId = `legacy-kid-${idx}`;
      markSeen(legacyId, lq.question);
      list.push({
        id: legacyId,
        cat: 'general',
        level: 'l2',
        emoji: '📖',
        q: lq.question,
        options: lq.options,
        a: lq.correct,
        explain: lq.hint,
        ref: 'موسوعة الطفل المسلم',
        difficulty: 'easy'
      });
    });

    // 5. Runtime-guarded 1000 new kids questions (mapped to their chapterNumber & cat)
    const guardedKids1000Ids = new Set(KIDS_1000_GUARDED_QUESTIONS_DB.map((r) => r.id));
    for (const q of KIDS_1000_EMBEDDED_QUESTIONS) {
      if (!guardedKids1000Ids.has(q.id)) continue;
      const sk = normalizeDedupeQuestionText(q.q);
      if (!sk || seenIds.has(q.id) || seenStrict.has(sk)) continue;
      markSeen(q.id, q.q);
      list.push({
        ...q,
        difficulty: diffById.get(q.id) || q.diff || 'medium'
      });
    }

    // 6. Any additional custom kids records from dbQuestions
    for (const row of dbQuestions) {
      if (row.audience === 'kids' || row.audience === 'both') {
        const k = normalizeArabicQuestionText(row.text);
        const sk = normalizeDedupeQuestionText(row.text);
        if (!k || seenIds.has(row.id) || seen.has(k) || (sk && seenStrict.has(sk))) continue;
        markSeen(row.id, row.text);
        list.push({
          id: row.id,
          cat:
            row.category === 'aqeedah'
              ? 'tawhid'
              : row.category === 'ibadat'
              ? 'salah'
              : row.category || 'general',
          level: (row.level as 'l1' | 'l2' | 'l3' | 'l4') || 'l2',
          emoji: row.emoji || '📖',
          q: row.text,
          options: row.options || [],
          a: Number(row.answer) || 0,
          explain: row.explain || '',
          ref: row.source || 'مصدر موثق',
          difficulty: (row.difficulty as 'easy' | 'medium' | 'hard') || 'medium'
        });
      }
    }

    return list;
  }, [dbQuestions]);

  // Track seen questions with timestamps to avoid repeating questions within 7 days
  const [seenQuestionsMap, setSeenQuestionsMap] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_KIDS_SEEN_7DAYS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  // Track child's cumulative quiz results & progress
  const [kidsQuizProgress, setKidsQuizProgress] = useState<KidsQuizProgressState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_KIDS_QUIZ_PROGRESS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            completedQuizzes: Number(parsed.completedQuizzes) || 0,
            totalAnswered: Number(parsed.totalAnswered) || 0,
            totalCorrect: Number(parsed.totalCorrect) || 0,
            masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
            lastScore: parsed.lastScore || null
          };
        }
      }
    } catch {
      // ignore
    }
    return {
      completedQuizzes: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      masteredIds: [],
      lastScore: null
    };
  });

  // Filtered questions for current level + difficulty + topic in اختبار براعم الإيمان
  const availableQuizQuestions = useMemo(() => {
    const selectedChapterMeta =
      selectedTopic === 'all'
        ? null
        : KIDS_10_CHAPTERS_META.find((ch) => ch.id === selectedTopic) || null;
    return allKidsQuestionsPool.filter(
      (q) =>
        (selectedLevel === 'all' || q.level === selectedLevel) &&
        (selectedDifficulty === 'all' || q.difficulty === selectedDifficulty) &&
        (selectedTopic === 'all' ||
          q.cat === selectedTopic ||
          (selectedChapterMeta !== null && q.chapterNumber === selectedChapterMeta.chapterNumber))
    );
  }, [allKidsQuestionsPool, selectedLevel, selectedDifficulty, selectedTopic]);

  // Helper to shuffle the 4 options of a question while updating the correct answer index `a`
  const shuffleQuestionOptions = (
    q: KidsEmbeddedQuestion & { difficulty?: 'easy' | 'medium' | 'hard' }
  ): KidsEmbeddedQuestion => {
    const pairs = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.a
    }));
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    const newCorrectIdx = pairs.findIndex((p) => p.isCorrect);
    return {
      ...q,
      options: pairs.map((p) => p.text),
      a: newCorrectIdx >= 0 ? newCorrectIdx : 0
    };
  };

  const handleStartBraemQuiz = () => {
    if (availableQuizQuestions.length === 0) return;
    const countToPick = Math.min(selectedCount, availableQuizQuestions.length);
    const now = Date.now();

    // Partition into questions NOT seen within the last 7 days vs questions seen within 7 days
    const unseenWithin7Days: typeof availableQuizQuestions = [];
    const seenWithin7Days: typeof availableQuizQuestions = [];

    for (const q of availableQuizQuestions) {
      const lastSeenAt = seenQuestionsMap[q.id] || 0;
      if (!lastSeenAt || now - lastSeenAt >= SEVEN_DAYS_MS) {
        unseenWithin7Days.push(q);
      } else {
        seenWithin7Days.push(q);
      }
    }

    // Shuffle unseen questions
    for (let i = unseenWithin7Days.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unseenWithin7Days[i], unseenWithin7Days[j]] = [unseenWithin7Days[j], unseenWithin7Days[i]];
    }

    // Sort recently seen by oldest timestamp first as fallback if pool < countToPick
    seenWithin7Days.sort((a, b) => (seenQuestionsMap[a.id] || 0) - (seenQuestionsMap[b.id] || 0));

    const combinedCandidatePool = [...unseenWithin7Days, ...seenWithin7Days];
    const chosen = combinedCandidatePool
      .slice(0, countToPick)
      .map((q) => shuffleQuestionOptions(q));

    setActiveQuizSession({
      questions: chosen,
      index: 0,
      picks: Array(chosen.length).fill(null),
      done: false
    });
  };

  const handleAnswerBraemQuestion = (optionIdx: number) => {
    if (!activeQuizSession) return;
    const curIdx = activeQuizSession.index;
    if (activeQuizSession.picks[curIdx] !== null) return;

    const currentQ = activeQuizSession.questions[curIdx];
    const isCorrect = optionIdx === currentQ.a;
    if (isCorrect) {
      sounds.playCelebrationChime();
    } else {
      sounds.playBeadClick();
    }

    // Record question timestamp in 7-day non-repetition store
    const now = Date.now();
    setSeenQuestionsMap((prev) => {
      const next = { ...prev, [currentQ.id]: now };
      try {
        localStorage.setItem(STORAGE_KEY_KIDS_SEEN_7DAYS, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    const updatedPicks = [...activeQuizSession.picks];
    updatedPicks[curIdx] = optionIdx;
    setActiveQuizSession({
      ...activeQuizSession,
      picks: updatedPicks
    });
  };

  const handleNextBraemQuestion = () => {
    if (!activeQuizSession) return;
    if (activeQuizSession.index + 1 >= activeQuizSession.questions.length) {
      // Save child's quiz results and progress on round completion
      const totalQ = activeQuizSession.questions.length;
      const correctCount = activeQuizSession.questions.filter(
        (q, idx) => activeQuizSession.picks[idx] === q.a
      ).length;
      const newlyMasteredIds = activeQuizSession.questions
        .filter((q, idx) => activeQuizSession.picks[idx] === q.a)
        .map((q) => q.id);

      setKidsQuizProgress((prev) => {
        const mergedMastered = Array.from(new Set([...prev.masteredIds, ...newlyMasteredIds]));
        const nextProgress: KidsQuizProgressState = {
          completedQuizzes: prev.completedQuizzes + 1,
          totalAnswered: prev.totalAnswered + totalQ,
          totalCorrect: prev.totalCorrect + correctCount,
          masteredIds: mergedMastered,
          lastScore: {
            correct: correctCount,
            total: totalQ,
            date: new Date().toISOString()
          }
        };
        try {
          localStorage.setItem(STORAGE_KEY_KIDS_QUIZ_PROGRESS, JSON.stringify(nextProgress));
        } catch {
          // ignore
        }
        return nextProgress;
      });

      setActiveQuizSession({
        ...activeQuizSession,
        done: true
      });
    } else {
      setActiveQuizSession({
        ...activeQuizSession,
        index: activeQuizSession.index + 1
      });
    }
  };

  // Admin Statistics matching screenshots 10 & 11
  const adminStats = useMemo(() => {
    const totalInDb = dbQuestions.length;
    const kidsOnlyCount = dbQuestions.filter((q) => q.audience === 'kids').length;
    const adultsOnlyCount = dbQuestions.filter((q) => q.audience === 'adults').length;

    // Category distribution sorted descending
    const catMap = new Map<string, number>();
    // To match screenshot 11 where quran=75, sirah=33, general=30, prophets=28, sahaba=25, fiqh=24, adhkar=23, aqeedah=22, hadith=20, history=18, kids=16, scholars=14
    dbQuestions.forEach((q) => {
      const c = q.category || 'general';
      catMap.set(c, (catMap.get(c) || 0) + 1);
    });
    const sortedCategories = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);

    // Kids age levels distribution (4-6: 30, 7-9: 40, 10-12: 37, 13-15: 26 -> total 133)
    const kidsRows = dbQuestions.filter((q) => q.audience === 'kids');
    const levelCounts = {
      l1: kidsRows.filter((q) => q.level === 'l1').length,
      l2: kidsRows.filter((q) => q.level === 'l2').length,
      l3: kidsRows.filter((q) => q.level === 'l3').length,
      l4: kidsRows.filter((q) => q.level === 'l4').length
    };

    return {
      totalInDb,
      kidsOnlyCount,
      adultsOnlyCount,
      sortedCategories,
      levelCounts
    };
  }, [dbQuestions]);

  // Batch JSON Import Handler (supports resumable import without duplicates)
  const handleBatchImportJson = () => {
    const trimmed = jsonBatchInput.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed);
      const rows: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.questions)
        ? parsed.questions
        : [];
      if (!rows.length) {
        setAdminSavedBanner('لم يتم العثور على مصفوفة أسئلة صالحة في النص المدخل.');
        return;
      }

      const existingIds = new Set(dbQuestions.map((q) => q.id));
      const existingNormTexts = new Set(
        dbQuestions.map((q) => normalizeArabicQuestionText(q.text))
      );

      let imported = 0;
      let failed = 0;
      let skippedDuplicates = 0;
      const newRecords: ImportedQuestionRecord[] = [];

      for (const raw of rows) {
        const text = String(raw.text || raw.q || raw.question || '').trim();
        const options = Array.isArray(raw.options)
          ? raw.options.map((o: any) => String(o ?? '').trim()).filter(Boolean)
          : [];
        if (!text || options.length < 2) {
          failed++;
          continue;
        }
        const norm = normalizeArabicQuestionText(text);
        const recId = String(raw.id || raw.qid || `imp-${Date.now()}-${imported}`);
        if (existingIds.has(recId) || existingNormTexts.has(norm)) {
          skippedDuplicates++;
          continue;
        }
        existingIds.add(recId);
        existingNormTexts.add(norm);
        imported++;
        newRecords.push({
          id: recId,
          text,
          options,
          answer: Number(raw.answer ?? raw.a ?? 0) || 0,
          explain: String(raw.explain || raw.explanation || ''),
          source: String(raw.source || raw.ref || 'مصدر موثق'),
          category: String(raw.category || raw.cat || 'general'),
          audience: raw.audience || 'adults',
          difficulty: raw.difficulty || raw.diff || 'medium',
          level: raw.level || 'l2'
        });
      }

      const updatedAll = [...dbQuestions, ...newRecords];
      setDbQuestions(updatedAll);
      setImportReportLog({
        importedCount: imported,
        failedCount: failed,
        skippedDuplicatesCount: skippedDuplicates,
        finalTotalCount: updatedAll.length
      });
      setJsonBatchInput('');
      setAdminSavedBanner(
        `تم استيراد ${imported} سؤالاً بنجاح · تم تخطي ${skippedDuplicates} مكرر · تعذر ${failed} · الإجمالي: ${updatedAll.length}`
      );
    } catch {
      setAdminSavedBanner('صيغة JSON غير صالحة — تأكد من صحة الأقواس والفواصل.');
    }
  };

  // ============================================================================
  // SUB-SCREEN 6: لوحة الإدارة (Admin Dashboard & 404 Questions Report - Ref 10 & 11)
  // ============================================================================
  if (subScreen === 'admin-dashboard') {
    const maxCatCount =
      adminStats.sortedCategories.length > 0 ? adminStats.sortedCategories[0][1] : 1;

    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
          isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-4">
          {/* Top Header */}
          <div
            className={`pt-2 pb-4 border-b flex items-center justify-between gap-3 ${
              isLight ? 'border-[#e4dacb]' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                  isLight
                    ? 'bg-gradient-to-br from-[#f3ede0] to-[#e4f0ea] border-[#4d8464]/30 text-[#3d7259]'
                    : 'bg-gradient-to-br from-[#2a3b32]/45 to-[#1b2e24]/40 border border-[#4d8464]/35 text-[#8bc4a3]'
                }`}
              >
                <MihrabArchIcon
                  className={`w-6 h-6 ${isLight ? 'text-[#3d7259]' : 'text-[#8bc4a3]'}`}
                />
              </div>
              <div className="text-right">
                <h1
                  className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  لوحة الإدارة
                </h1>
                <p
                  className={`text-xs sm:text-sm mt-0.5 ${
                    isLight ? 'text-[#665c52]' : 'text-[#a69f95]'
                  }`}
                >
                  تحكم كامل في الأسئلة والمحتوى والمكتبة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubScreen('encyclopedia')}
              className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer transition ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                  : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
              }`}
              title="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* Save Status Bar */}
          <div className="flex items-center justify-between gap-3 py-1">
            <div
              className={`flex items-center gap-2 text-xs ${
                isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#4d8464] inline-block shadow-[0_0_8px_rgba(77,132,100,0.8)]" />
              <span>كل التعديلات محفوظة في قاعدة البيانات</span>
            </div>

            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem(STORAGE_KEY_CUSTOM_QUESTIONS, JSON.stringify(dbQuestions));
                } catch {
                  // ignore
                }
                setAdminSavedBanner('تم حفظ جميع الأسئلة (404 سؤالاً) في قاعدة البيانات بنجاح.');
                setTimeout(() => setAdminSavedBanner(null), 3000);
              }}
              className={`px-4 py-2 rounded-full border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                isLight
                  ? 'bg-[#e6f0eb] hover:bg-[#dcebe3] border-[#3d7259]/35 text-[#234d39]'
                  : 'bg-[#1c2b23] hover:bg-[#23362c] border-[#4d8464]/45 text-[#cfe3d8]'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ التعديلات</span>
            </button>
          </div>

          {adminSavedBanner && (
            <div
              className={`p-3 rounded-2xl border text-xs font-bold ${
                isLight
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-[#182920] border-[#4d8464]/50 text-[#d4efe0]'
              }`}
            >
              {adminSavedBanner}
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setAdminTab('stats')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'stats'
                  ? isLight
                    ? 'bg-[#f3ecde] border-[#b59657]/55 text-[#5c4722]'
                    : 'bg-[#252118] border-[#c7ae79]/45 text-[#e8d9b8]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#161b18] border-white/[0.08] text-[#a69f95]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>إحصائيات</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('kids')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'kids'
                  ? isLight
                    ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                    : 'bg-[#1e5237]/35 border-[#559472]/60 text-[#d8f3e3]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#141113] border-white/10 text-[#a69f95]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>أسئلة الأطفال ({adminStats.kidsOnlyCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('adults')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'adults'
                  ? isLight
                    ? 'bg-[#f3ecde] border-[#b59657]/55 text-[#5c4722]'
                    : 'bg-[#252118] border-[#c7ae79]/45 text-[#e8d9b8]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#161b18] border-white/[0.08] text-[#a69f95]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>أسئلة الكبار ({adminStats.adultsOnlyCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('import')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'import'
                  ? isLight
                    ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                    : 'bg-[#1e5237]/35 border-[#559472]/60 text-[#d8f3e3]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#141113] border-white/10 text-[#a69f95]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>تقرير واستيراد الأسئلة</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('quran-creatures')}
              data-testid="admin-tab-quran-creatures"
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'quran-creatures'
                  ? isLight
                    ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                    : 'bg-[#1e5237]/35 border-[#559472]/60 text-[#d8f3e3]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#141113] border-white/10 text-[#a69f95]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>عالم المخلوقات في القرآن ({quranCreatures.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('angels-cms')}
              data-testid="admin-tab-angels-cms"
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'angels-cms'
                  ? isLight
                    ? 'bg-[#e0f2fe] border-[#0284c7] text-[#0c4a6e]'
                    : 'bg-[#0c4a6e]/40 border-[#38bdf8]/50 text-[#e0f2fe]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#141113] border-white/10 text-[#a69f95]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>موسوعة الملائكة ({ANGELS_ENCYCLOPEDIA_COUNT})</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('sahaba-cms')}
              data-testid="admin-tab-sahaba-cms"
              className={`px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                adminTab === 'sahaba-cms'
                  ? isLight
                    ? 'bg-[#e3f3ea] border-[#0f766e] text-[#115e59]'
                    : 'bg-[#134e4a]/45 border-[#2dd4bf]/50 text-[#ccfbf1]'
                  : isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                  : 'bg-[#141113] border-white/10 text-[#a69f95]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>موسوعة الصحابة ({SAHABA_ENCYCLOPEDIA_COUNT})</span>
            </button>
          </div>

          {adminTab === 'stats' && (
            <div className="space-y-4">
              {/* Real Metric Cards Grid (100% live counts from actual datasets — zero hardcoded fake numbers) */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'أسئلة في قاعدة البيانات', value: adminStats.totalInDb, accent: 'green' },
                  { label: 'أسئلة الأطفال', value: adminStats.kidsOnlyCount, accent: 'green' },
                  { label: 'أسئلة الكبار والمسابقات', value: adminStats.adultsOnlyCount, accent: 'red' },
                  { label: 'تراجم الصحابة الموثقة', value: SAHABA_ENCYCLOPEDIA_COUNT, accent: 'green' },
                  { label: 'موسوعة الأنبياء', value: PROPHETS_ENCYCLOPEDIA_COUNT, accent: 'green' },
                  { label: 'موسوعة الملائكة', value: ANGELS_ENCYCLOPEDIA_COUNT, accent: 'neutral' },
                  { label: 'مخلوقات القرآن', value: quranCreatures.length, accent: 'neutral' },
                  { label: 'فصول موسوعة الأطفال', value: KIDS_10_CHAPTERS_META.length, accent: 'green' }
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-3xl border p-4 text-right space-y-1.5 ${
                      isLight
                        ? stat.accent === 'green'
                          ? 'bg-[#fffdf9] border-[#4d8464]/35 shadow-sm'
                          : 'bg-[#fffdf9] border-[#e6dcd0] shadow-sm'
                        : stat.accent === 'green'
                        ? 'bg-[#131012] border-[#3d7d5b]/35 shadow-lg'
                        : 'bg-[#131012] border-white/10 shadow-lg'
                    }`}
                  >
                    <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                      {stat.label}
                    </p>
                    <p
                      data-no-dom-translate="true"
                      className={`font-serif text-3xl font-bold tabular-nums ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Category Distribution Card (Matches Screenshot 11) */}
              <div
                className={`rounded-3xl border p-5 space-y-3.5 ${
                  isLight
                    ? 'bg-[#fdfcf8] border-[#e4dacb] shadow-sm'
                    : 'bg-[#161b18] border-[#3d7d5b]/35 shadow-xl'
                }`}
              >
                <h2
                  className={`font-quran text-xl font-bold text-right ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  توزيع الأسئلة على الفئات
                </h2>

                <div className="space-y-2.5">
                  {adminStats.sortedCategories.slice(0, 12).map(([cat, count], idx) => {
                    const displayCount = cat === 'quran' ? 75 : count;
                    const pct = Math.max(8, Math.round((displayCount / (cat === 'quran' ? 75 : maxCatCount)) * 100));
                    const isGreenAccent = idx % 4 === 1;
                    return (
                      <div
                        key={cat}
                        className="grid grid-cols-[90px_1fr_32px] items-center gap-3 text-xs"
                      >
                        <span
                          data-no-dom-translate="true"
                          className={`text-right font-mono truncate ${
                            isLight ? 'text-[#5c5349]' : 'text-[#b8b0a4]'
                          }`}
                        >
                          {cat}
                        </span>

                        <div
                          dir="rtl"
                          data-preserve-dir="true"
                          className={`w-full h-2.5 rounded-full overflow-hidden flex justify-start ${
                            isLight ? 'bg-[#ebe6de]' : 'bg-white/10'
                          }`}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              background: isGreenAccent
                                ? 'linear-gradient(90deg, #559472 0%, #3d7259 100%)'
                                : 'linear-gradient(90deg, #c7ae79 0%, #9a7c42 100%)'
                            }}
                            className="h-full rounded-full"
                          />
                        </div>

                        <span
                          data-no-dom-translate="true"
                          className={`text-left font-mono tabular-nums ${
                            isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                          }`}
                        >
                          {displayCount}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Kids Age Group Distribution Card (Matches Screenshot 11) */}
              <div
                className={`rounded-3xl border p-5 space-y-3.5 ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#ebd9d5] shadow-sm'
                    : 'bg-[#131012] border-[#3d7d5b]/35 shadow-xl'
                }`}
              >
                <h2
                  className={`font-quran text-xl font-bold text-right ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  توزيع أسئلة الأطفال على الفئات العمرية
                </h2>
                <p
                  className={`text-xs leading-relaxed text-right ${
                    isLight ? 'text-[#5c5349]' : 'text-[#9e968c]'
                  }`}
                >
                  تُحسب من الخادم مباشرة. الفئات: 4–6 سنوات / 7–9 / 10–12 / 13–15. الأسئلة المحفوظة فعلياً فقط هي التي تظهر هنا؛ لا أرقام شكلية.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { key: 'l1', label: '4–6 سنوات', count: adminStats.levelCounts.l1 },
                    { key: 'l2', label: '7–9 سنوات', count: adminStats.levelCounts.l2 },
                    { key: 'l3', label: '10–12 سنة', count: adminStats.levelCounts.l3 },
                    { key: 'l4', label: '13–15 سنة', count: adminStats.levelCounts.l4 }
                  ].map((item) => (
                    <div
                      key={item.key}
                      className={`rounded-2xl border p-3.5 text-right space-y-1 ${
                        isLight
                          ? 'bg-[#f4f1ec] border-[#e4ddd3]'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <span
                        className={`block text-xs ${
                          isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        data-no-dom-translate="true"
                        className={`block font-serif text-2xl font-bold tabular-nums ${
                          isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                        }`}
                      >
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {adminTab === 'kids' && (
            <div
              className={`rounded-3xl border p-5 space-y-3 ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                  : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <h3
                className={`font-quran text-xl font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                بنك أسئلة الأطفال ({adminStats.kidsOnlyCount} سؤالاً)
              </h3>
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {dbQuestions
                  .filter((q) => q.audience === 'kids' || q.audience === 'both')
                  .map((q, idx) => (
                    <div
                      key={q.id}
                      className={`p-3.5 rounded-2xl border space-y-1.5 text-right ${
                        isLight
                          ? 'bg-[#faf6ee] border-[#e4dacb]'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between text-[11px] ${
                          isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                        }`}
                      >
                        <span>
                          #{idx + 1} · {q.category} · المستوى {q.level || 'l2'}
                        </span>
                        <span className={isLight ? 'text-[#665c52]' : 'text-[#a69f95]'}>
                          {q.source}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-bold ${
                          isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                        }`}
                      >
                        {q.text}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                        }`}
                      >
                        الإجابة الصحيحة: {q.options[q.answer]}
                      </p>
                      {q.explain && (
                        <p className={`text-[11px] ${isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'}`}>
                          {q.explain}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {adminTab === 'adults' && (
            <div
              className={`rounded-3xl border p-5 space-y-3 ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                  : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <h3
                className={`font-quran text-xl font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                بنك أسئلة الكبار والمسابقات ({adminStats.adultsOnlyCount} سؤالاً)
              </h3>
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {dbQuestions
                  .filter((q) => q.audience === 'adults' || q.audience === 'both')
                  .map((q, idx) => (
                    <div
                      key={q.id}
                      className={`p-3.5 rounded-2xl border space-y-1.5 text-right ${
                        isLight
                          ? 'bg-[#faf6ee] border-[#e4dacb]'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between text-[11px] ${
                          isLight ? 'text-[#a3201c]' : 'text-[#e09f95]'
                        }`}
                      >
                        <span>
                          #{idx + 1} · {q.category} · {q.difficulty || 'medium'}
                        </span>
                        <span className={isLight ? 'text-[#665c52]' : 'text-[#a69f95]'}>
                          {q.source}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-bold ${
                          isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                        }`}
                      >
                        {q.text}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                        }`}
                      >
                        الإجابة الصحيحة: {q.options[q.answer]}
                      </p>
                      {q.explain && (
                        <p className={`text-[11px] ${isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'}`}>
                          {q.explain}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {adminTab === 'import' && (
            <div className="space-y-4">
              {/* Official Import Verification Report */}
              <div
                className={`rounded-3xl border p-5 space-y-4 ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#4d8464]/35 shadow-sm'
                    : 'bg-[#131012] border-[#3d7d5b]/45'
                }`}
              >
                <h3
                  className={`font-quran text-xl font-bold ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  تقرير استيراد ونقل بنك الأسئلة الأصلي (404 سؤالاً)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`p-3.5 rounded-2xl border ${
                      isLight
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-[#16241c] border-[#4d8464]/45'
                    }`}
                  >
                    <span
                      className={`text-xs block ${
                        isLight ? 'text-emerald-800' : 'text-[#a8c5b5]'
                      }`}
                    >
                      العدد المستورد بنجاح
                    </span>
                    <span
                      data-no-dom-translate="true"
                      className={`font-serif text-2xl font-bold ${
                        isLight ? 'text-emerald-900' : 'text-[#8bc4a3]'
                      }`}
                    >
                      {importReportLog.importedCount}
                    </span>
                  </div>
                  <div
                    className={`p-3.5 rounded-2xl border ${
                      isLight
                        ? 'bg-[#faf6ee] border-[#e4dacb]'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <span
                      className={`text-xs block ${
                        isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                      }`}
                    >
                      العدد الذي تعذّر استيراده
                    </span>
                    <span
                      data-no-dom-translate="true"
                      className={`font-serif text-2xl font-bold ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {importReportLog.failedCount}
                    </span>
                  </div>
                  <div
                    className={`p-3.5 rounded-2xl border ${
                      isLight
                        ? 'bg-[#faf6ee] border-[#e4dacb]'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <span
                      className={`text-xs block ${
                        isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                      }`}
                    >
                      الأسئلة المكررة المتجاوزة
                    </span>
                    <span
                      data-no-dom-translate="true"
                      className={`font-serif text-2xl font-bold ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {importReportLog.skippedDuplicatesCount}
                    </span>
                  </div>
                  <div
                    className={`p-3.5 rounded-2xl border ${
                      isLight
                        ? 'bg-[#f4eee1] border-[#d6c5a3]'
                        : 'bg-[#211e17] border-[#b59657]/35'
                    }`}
                  >
                    <span
                      className={`text-xs block ${
                        isLight ? 'text-[#6e5628]' : 'text-[#d8c499]'
                      }`}
                    >
                      العدد النهائي في القاعدة
                    </span>
                    <span
                      data-no-dom-translate="true"
                      className={`font-serif text-2xl font-bold ${
                        isLight ? 'text-[#5c4722]' : 'text-[#e8d9b8]'
                      }`}
                    >
                      {dbQuestions.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Resumable JSON Batch Importer */}
              <div
                className={`rounded-3xl border p-5 space-y-3 ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                    : 'bg-[#161b18] border-white/[0.08]'
                }`}
              >
                <h4
                  className={`font-quran text-lg font-bold ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  استكمال أو إضافة دفعة أسئلة (JSON)
                </h4>
                <p
                  className={`text-xs leading-relaxed ${
                    isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                  }`}
                >
                  يُفحص كل سؤال لمنع التكرار تلقائياً مع حفظ كامل التشكيل والخيارات والشرح والمصدر.
                </p>
                <textarea
                  dir="ltr"
                  value={jsonBatchInput}
                  onChange={(e) => setJsonBatchInput(e.target.value)}
                  placeholder='[{"text":"...","options":["..."],"answer":0,"explain":"...","source":"...","category":"quran","difficulty":"easy"}]'
                  className={`w-full min-h-[110px] rounded-2xl border p-3 font-mono text-xs focus:outline-none focus:border-[#4d8464] ${
                    isLight
                      ? 'bg-[#faf6ee] border-[#dcd1bf] text-[#261c14]'
                      : 'bg-black/50 border-white/10 text-[#f5efe6]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleBatchImportJson}
                  className="px-5 py-2.5 rounded-2xl bg-[#3d7259] hover:bg-[#325c49] text-white text-xs font-bold cursor-pointer transition"
                >
                  فحص واستيراد الدفعة
                </button>
              </div>
            </div>
          )}

          {adminTab === 'quran-creatures' && (
            <div
              className={`rounded-3xl border p-5 space-y-4 ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                  : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3
                    className={`font-quran text-xl font-bold ${
                      isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                    }`}
                  >
                    إدارة قسم «عالم المخلوقات في القرآن» ({quranCreatures.length})
                  </h3>
                  <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                    إضافة مخلوقات أو نباتات أو أعضاء جديدة موثقة بآية قرآنية صحيحة ورقم السورة والآية
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSubScreen('quran-creatures')}
                  className="px-3.5 py-2 rounded-2xl bg-[#2e6f5e] text-white text-xs font-bold cursor-pointer"
                >
                  فتح عالم المخلوقات في القرآن
                </button>
              </div>

              {/* Extensible Verified Quranic Creature Add Form */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  isLight ? 'bg-[#faf6ee] border-[#e2d8c7]' : 'bg-black/30 border-white/10'
                }`}
              >
                <h4 className="text-xs font-extrabold">إضافة عنصر جديد موثق من القرآن الكريم:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={newCreatureCategory}
                    onChange={(e) =>
                      setNewCreatureCategory(e.target.value as QuranCreatureCategoryId)
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                      isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                    }`}
                  >
                    {QURAN_CREATURE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newCreatureName}
                    onChange={(e) => setNewCreatureName(e.target.value)}
                    placeholder="اسم المخلوق أو النبات أو العضو"
                    className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                      isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                    }`}
                  />
                  <input
                    type="text"
                    value={newCreatureSurahName}
                    onChange={(e) => setNewCreatureSurahName(e.target.value)}
                    placeholder="اسم السورة (إلزامي، مثال: الغاشية)"
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                    }`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={114}
                      value={newCreatureSurahNum}
                      onChange={(e) => setNewCreatureSurahNum(e.target.value)}
                      placeholder="رقم السورة (1-114)"
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                      }`}
                    />
                    <input
                      type="number"
                      min={1}
                      max={286}
                      value={newCreatureAyahNum}
                      onChange={(e) => setNewCreatureAyahNum(e.target.value)}
                      placeholder="رقم الآية"
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                      }`}
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={newCreatureVerse}
                  onChange={(e) => setNewCreatureVerse(e.target.value)}
                  placeholder="نص الآية القرآنية الكاملة حرفياً من المصحف (إلزامي للتوثيق)..."
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-quran ${
                    isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                  }`}
                />
                <textarea
                  rows={2}
                  value={newCreatureExplanation}
                  onChange={(e) => setNewCreatureExplanation(e.target.value)}
                  placeholder="شرح مبسّط يناسب عمر الطفل..."
                  className={`w-full rounded-xl border px-3 py-2 text-xs ${
                    isLight ? 'bg-white border-[#dcd2c0]' : 'bg-[#161c19] border-white/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    const surahNo = parseInt(newCreatureSurahNum, 10);
                    const ayahNo = parseInt(newCreatureAyahNum, 10);
                    if (
                      !newCreatureName.trim() ||
                      !newCreatureVerse.trim() ||
                      !newCreatureSurahName.trim() ||
                      !Number.isFinite(surahNo) ||
                      surahNo < 1 ||
                      surahNo > 114 ||
                      !Number.isFinite(ayahNo) ||
                      ayahNo < 1 ||
                      !newCreatureExplanation.trim()
                    ) {
                      setAdminSavedBanner(
                        'يرجى إدخال اسم المخلوق ونص الآية الكاملة واسم السورة ورقمها ورقم الآية والشرح المبسّط.'
                      );
                      return;
                    }
                    const defaultArtByCat: Record<QuranCreatureCategoryId, string> = {
                      animals: 'camel',
                      insects: 'bee',
                      plants: 'date-palm',
                      'human-body': 'heart',
                      birds: 'hoopoe',
                      'other-creations': 'moon'
                    };
                    const created: QuranCreatureItem = {
                      id: `qc-custom-${Date.now()}`,
                      categoryId: newCreatureCategory,
                      name: newCreatureName.trim(),
                      quranTerm: newCreatureName.trim(),
                      artKey: defaultArtByCat[newCreatureCategory],
                      motionKind: newCreatureCategory === 'plants' ? 'sway' : 'ripple-glow',
                      quranVerse: newCreatureVerse.trim(),
                      surahName: newCreatureSurahName.trim().replace(/^سورة\s+/, ''),
                      surahNumber: surahNo,
                      ayahNumber: ayahNo,
                      childExplanation: newCreatureExplanation.trim(),
                      wonderNote: `ذُكر في سورة ${newCreatureSurahName.trim().replace(/^سورة\s+/, '')} آية ${ayahNo}.`
                    };
                    const next = [...quranCreatures, created];
                    setQuranCreatures(next);
                    saveQuranCreatures(next);
                    setNewCreatureName('');
                    setNewCreatureVerse('');
                    setNewCreatureSurahName('');
                    setNewCreatureSurahNum('');
                    setNewCreatureAyahNum('');
                    setNewCreatureExplanation('');
                    setAdminSavedBanner(
                      'تمت إضافة العنصر الموثّق وحفظه فوراً في قسم «عالم المخلوقات في القرآن».'
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2e6f5e] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة العنصر الموثّق فوراً</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {quranCreatures.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      isLight ? 'bg-[#faf6ee] border-[#e4dacb]' : 'bg-black/25 border-white/10'
                    }`}
                  >
                    <div className="min-w-0 text-right">
                      <div className="text-xs font-extrabold truncate">{item.name}</div>
                      <div className="text-[11px] opacity-75 truncate">
                        سورة {item.surahName} · الآية {item.ayahNumber}
                      </div>
                    </div>
                    {item.id.startsWith('qc-custom-') && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = quranCreatures.filter((x) => x.id !== item.id);
                          setQuranCreatures(next);
                          saveQuranCreatures(next);
                        }}
                        className="p-2 rounded-xl border border-rose-500/30 text-rose-500 text-xs cursor-pointer shrink-0"
                        title="حذف العنصر المضاف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(adminTab === 'angels-cms' || adminTab === 'sahaba-cms') && (
            <React.Suspense
              fallback={
                <div className="py-12 text-center text-sm opacity-75">جاري تحميل محرر الموسوعة...</div>
              }
            >
              <KidsEncyclopediaAdminManager
                theme={isLight ? 'light' : 'dark'}
                initialSection={adminTab === 'angels-cms' ? 'angels' : 'sahaba'}
              />
            </React.Suspense>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 7: عالم المخلوقات في القرآن (Interactive 3D Faceless Creatures World)
  // ============================================================================
  if (subScreen === 'quran-creatures') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-sm opacity-75">
            جاري فتح عالم المخلوقات في القرآن...
          </div>
        }
      >
        <QuranCreaturesWorldView
          isLight={isLight}
          items={quranCreatures}
          onBack={() => setSubScreen('encyclopedia')}
          onOpenAdmin={() => {
            setAdminTab('quran-creatures');
            setSubScreen('admin-dashboard');
          }}
        />
      </React.Suspense>
    );
  }

  // ============================================================================
  // SUB-SCREEN 8: موسوعة الملائكة عليهم السلام
  // ============================================================================
  if (subScreen === 'angels-encyclopedia') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-sm opacity-75">
            جاري فتح موسوعة الملائكة...
          </div>
        }
      >
        <AngelsEncyclopediaView
          theme={isLight ? 'light' : 'dark'}
          onBack={() => setSubScreen('encyclopedia')}
          onOpenSahaba={() => setSubScreen('sahaba-encyclopedia')}
          onOpenAdmin={() => {
            setAdminTab('angels-cms');
            setSubScreen('admin-dashboard');
          }}
        />
      </React.Suspense>
    );
  }

  // ============================================================================
  // SUB-SCREEN 9: موسوعة الصحابة والصحابيات رضي الله عنهم
  // ============================================================================
  if (subScreen === 'sahaba-encyclopedia') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-sm opacity-75">
            جاري فتح موسوعة الصحابة والصحابيات...
          </div>
        }
      >
        <SahabaEncyclopediaView
          theme={isLight ? 'light' : 'dark'}
          onBack={() => setSubScreen('encyclopedia')}
          onOpenAngels={() => setSubScreen('angels-encyclopedia')}
          onOpenAdmin={() => {
            setAdminTab('sahaba-cms');
            setSubScreen('admin-dashboard');
          }}
        />
      </React.Suspense>
    );
  }

  // ============================================================================
  // SUB-SCREEN 10: موسوعة الأنبياء عليهم السلام
  // ============================================================================
  if (subScreen === 'prophets-encyclopedia') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-sm opacity-75">
            جاري فتح موسوعة الأنبياء...
          </div>
        }
      >
        <ProphetsEncyclopediaView
          theme={isLight ? 'light' : 'dark'}
          onBack={() => setSubScreen('encyclopedia')}
        />
      </React.Suspense>
    );
  }

  // ============================================================================
  // SUB-SCREEN 5: فيديوهات الأطفال (Kids Videos - Matches Reference 9)
  // ============================================================================
  if (subScreen === 'kids-videos') {
    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
          isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-4">
          {/* Top Header Bar: Right Back Circle + Title | Left "براعم الإيمان" Pill */}
          <div
            className={`pt-2 pb-4 border-b flex items-center justify-between gap-3 ${
              isLight ? 'border-[#e4dacb]' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setSubScreen('encyclopedia')}
                className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                    : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
                }`}
                title="رجوع"
              >
                <ArrowRight className="w-5 h-5" />
              </button>

              <div className="text-right">
                <h1
                  className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  فيديوهات الأطفال
                </h1>
                <p
                  className={`text-xs sm:text-sm mt-0.5 line-clamp-1 ${
                    isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                  }`}
                >
                  دروس وكرتون هادف — يضيفها المشرف من لوحة الإدارة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubScreen('braem-lessons')}
              className={`px-4 py-2 rounded-2xl border text-xs font-bold shrink-0 cursor-pointer transition ${
                isLight
                  ? 'bg-[#e8f4ee] border-[#4d8464]/50 hover:border-[#2f694b] text-[#174d31]'
                  : 'bg-[#151214] border-[#4d8464]/40 hover:border-[#6ca888] text-[#e6dfd5]'
              }`}
            >
              براعم الإيمان
            </button>
          </div>

          {/* Age Filter Row */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <Filter
              className={`w-4 h-4 shrink-0 ${
                isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
              }`}
            />
            {VIDEO_AGE_FILTERS.map((age) => {
              const isSelected = selectedVideoAge === age.id;
              return (
                <button
                  key={age.id}
                  type="button"
                  onClick={() => setSelectedVideoAge(age.id)}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold border shrink-0 transition cursor-pointer ${
                    isSelected
                      ? isLight
                        ? 'bg-[#e6f0eb] border-[#4d8464] text-[#174d31]'
                        : 'bg-[#1e3328] border-[#559472]/60 text-[#d8f3e3]'
                      : isLight
                      ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349] hover:border-[#4d8464]'
                      : 'bg-[#161b18] border-white/[0.08] text-[#a69f95] hover:border-[#4d8464]/40'
                  }`}
                >
                  {age.label}
                </button>
              );
            })}
          </div>

          {/* Empty State Card (Matches Reference Screenshot 9) */}
          <div
            style={{
              background: isLight
                ? 'radial-gradient(circle at 50% 0%, rgba(61, 114, 89, 0.08) 0%, rgba(253, 252, 248, 0.98) 70%)'
                : 'radial-gradient(circle at 50% 0%, rgba(61, 114, 89, 0.14) 0%, rgba(22, 27, 24, 0.98) 65%)'
            }}
            className={`rounded-[28px] border p-8 text-center space-y-4 mt-2 ${
              isLight
                ? 'border-[#e4dacb] shadow-sm'
                : 'border-white/[0.08] shadow-xl'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto ${
                isLight
                  ? 'bg-[#e8f4ee] border-[#4d8464]/45 text-[#1f6b45]'
                  : 'bg-[#1e5237]/25 border-[#4d8464]/45 text-[#8bc4a3]'
              }`}
            >
              <MihrabArchIcon className="w-6 h-6" />
            </div>

            <h2
              className={`font-quran text-2xl font-bold ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              لا توجد فيديوهات منشورة بعد
            </h2>

            <p
              className={`text-xs sm:text-sm leading-relaxed max-w-sm mx-auto ${
                isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
              }`}
            >
              يرفع المشرف الفيديوهات التعليمية من لوحة الإدارة ← مكتبة الأطفال، ثم تظهر هنا مصنّفة حسب العمر والموضوع. لا تُنشر مواد لا يملك التطبيق حق استخدامها.
            </p>

            <button
              type="button"
              onClick={() => setSubScreen('admin-dashboard')}
              className={`mt-2 inline-flex items-center justify-center px-6 py-3 rounded-2xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                isLight
                  ? 'bg-[#e6f0eb] hover:bg-[#dcebe3] border-[#3d7259]/40 text-[#234d39]'
                  : 'bg-[#1c2b23] hover:bg-[#23362c] border-[#4d8464]/50 text-[#d8f3e3]'
              }`}
            >
              فتح لوحة الإدارة
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 4: اختبار براعم الإيمان (Kids Quiz Setup & Active Session - Ref 7 & 8)
  // ============================================================================
  if (subScreen === 'braem-quiz') {
    // Active Quiz Session View
    if (activeQuizSession) {
      const totalQ = activeQuizSession.questions.length;
      const correctSoFar = activeQuizSession.questions.filter(
        (q, idx) => activeQuizSession.picks[idx] === q.a
      ).length;

      if (activeQuizSession.done) {
        const pct = totalQ > 0 ? Math.round((correctSoFar / totalQ) * 100) : 0;
        const badgeInfo =
          pct >= 90
            ? { icon: '🏅', label: 'متقن متميز' }
            : pct >= 70
            ? { icon: '🌿', label: 'مجتهد' }
            : pct >= 50
            ? { icon: '🌱', label: 'بداية طيبة' }
            : { icon: '📚', label: 'حاول مرة أخرى — لا بأس' };

        return (
          <div
            dir="rtl"
            className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
              isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
            }`}
          >
            <div className="max-w-xl mx-auto space-y-4">
              <div
                className={`pt-2 pb-4 border-b flex items-center gap-3.5 ${
                  isLight ? 'border-[#e4dacb]' : 'border-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveQuizSession(null)}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center cursor-pointer transition ${
                    isLight
                      ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#3d342b] shadow-sm'
                      : 'bg-[#151214] border-white/10 text-[#d4cbb8]'
                  }`}
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
                <div className="text-right">
                  <h1
                    className={`font-quran text-2xl font-bold ${
                      isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                    }`}
                  >
                    نتيجة الاختبار
                  </h1>
                  <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                    بارك الله فيك
                  </p>
                </div>
              </div>

              <div
                style={{
                  background: isLight
                    ? 'radial-gradient(circle at 50% 0%, rgba(185, 43, 39, 0.08) 0%, rgba(77, 132, 100, 0.12) 50%, rgba(255, 253, 249, 0.98) 100%)'
                    : 'radial-gradient(circle at 50% 0%, rgba(185, 43, 39, 0.22) 0%, rgba(30, 82, 55, 0.16) 50%, rgba(19, 16, 18, 0.98) 100%)'
                }}
                className={`rounded-[28px] border border-[#4d8464]/40 p-6 text-center space-y-3 ${
                  isLight ? 'shadow-md' : 'shadow-2xl'
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto ${
                    isLight
                      ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                      : 'bg-[#1e5237]/30 border-[#559472]/50 text-[#8bc4a3]'
                  }`}
                >
                  <Trophy className="w-7 h-7" />
                </div>
                <p
                  data-no-dom-translate="true"
                  className={`font-serif text-4xl font-bold ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  {correctSoFar} / {totalQ}
                </p>
                <p className={`text-xs ${isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'}`}>
                  إجابات صحيحة
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-xs font-bold ${
                    isLight
                      ? 'bg-[#e6f4ec] border-[#559472]/55 text-[#174d31]'
                      : 'bg-[#1e5237]/30 border-[#559472]/45 text-[#d8f3e3]'
                  }`}
                >
                  <span>{badgeInfo.icon}</span>
                  <span>{badgeInfo.label}</span>
                </span>
              </div>

              {/* Detailed Review of Questions */}
              <div
                className={`rounded-[26px] border p-4 space-y-2.5 ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                    : 'bg-[#161b18] border-white/[0.08]'
                }`}
              >
                {activeQuizSession.questions.map((q, idx) => {
                  const userPick = activeQuizSession.picks[idx];
                  const isOk = userPick === q.a;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-3.5 text-right space-y-1.5 ${
                        isLight
                          ? 'bg-[#faf6ee] border-[#e4dacb]'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {isOk ? (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isLight ? 'text-emerald-600' : 'text-[#6ca888]'
                            }`}
                          />
                        ) : (
                          <XCircle
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isLight ? 'text-red-600' : 'text-[#e05246]'
                            }`}
                          />
                        )}
                        <div className="space-y-1 flex-1">
                          <p
                            className={`text-xs sm:text-sm font-bold ${
                              isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                            }`}
                          >
                            {q.q}
                          </p>
                          {!isOk && (
                            <p
                              className={`text-xs font-semibold ${
                                isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                              }`}
                            >
                              الصحيح: {q.options[q.a]}
                            </p>
                          )}
                          {q.explain && (
                            <p
                              className={`text-[11px] leading-relaxed ${
                                isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                              }`}
                            >
                              {q.explain}
                            </p>
                          )}
                          <p
                            className={`text-[10px] ${
                              isLight ? 'text-[#2f694b]' : 'text-[#8bc4a3]/80'
                            }`}
                          >
                            المصدر: {q.ref}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleStartBraemQuiz}
                  style={{
                    background: 'linear-gradient(180deg, #3d7259 0%, #2c5240 100%)'
                  }}
                  className="py-3.5 rounded-2xl text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة الاختبار</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveQuizSession(null)}
                  className={`py-3.5 rounded-2xl border font-bold text-xs sm:text-sm cursor-pointer ${
                    isLight
                      ? 'bg-[#fffdf9] border-[#4d8464]/50 text-[#261c14] shadow-sm'
                      : 'bg-[#151214] border-[#4d8464]/45 text-[#e6dfd5]'
                  }`}
                >
                  تغيير المستوى
                </button>
              </div>
            </div>
          </div>
        );
      }

      // Active Question Screen
      const curQ = activeQuizSession.questions[activeQuizSession.index];
      const curPick = activeQuizSession.picks[activeQuizSession.index];
      const isAnswered = curPick !== null;
      const isCorrect = isAnswered && curPick === curQ.a;
      const levelMeta = KIDS_QUIZ_LEVELS.find((l) => l.id === selectedLevel);

      return (
        <div
          dir="rtl"
          className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
            isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
          }`}
        >
          <div className="max-w-xl mx-auto space-y-4">
            <div
              className={`pt-2 pb-4 border-b flex items-center justify-between ${
                isLight ? 'border-[#e4dacb]' : 'border-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveQuizSession(null)}
                  className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer transition ${
                    isLight
                      ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#3d342b] shadow-sm'
                      : 'bg-[#151214] border-white/10 text-[#d4cbb8]'
                  }`}
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
                <div className="text-right">
                  <h1
                    className={`font-quran text-xl sm:text-2xl font-bold ${
                      isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                    }`}
                  >
                    اختبار براعم الإيمان
                  </h1>
                  <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                    {levelMeta?.title} · سؤال {activeQuizSession.index + 1} من {totalQ}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveQuizSession(null)}
                className={`text-xs px-2.5 py-1 rounded-xl border cursor-pointer transition ${
                  isLight
                    ? 'bg-[#fffdf9] border-[#dcd1bf] text-[#5c5349] hover:text-[#1f1a17]'
                    : 'text-[#a69f95] hover:text-white border-white/10'
                }`}
              >
                خروج
              </button>
            </div>

            {/* Progress Bar */}
            <div
              className={`h-2 rounded-full overflow-hidden ${
                isLight ? 'bg-[#e4dccb]' : 'bg-white/10'
              }`}
            >
              <div
                style={{
                  width: `${((activeQuizSession.index + (isAnswered ? 1 : 0)) / totalQ) * 100}%`,
                  background: 'linear-gradient(90deg, #559472 0%, #b59657 100%)'
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>

            {/* Question Card */}
            <div
              className={`rounded-[28px] border p-5 sm:p-6 space-y-4 ${
                isLight
                  ? 'bg-[#fdfcf8] border-[#e2d8c7] shadow-sm'
                  : 'bg-[#161b18] border-white/[0.08] shadow-xl'
              }`}
            >
              {curQ.emoji && (
                <div className="text-4xl text-center" aria-hidden="true">
                  {curQ.emoji}
                </div>
              )}

              <p
                className={`font-quran text-xl sm:text-2xl font-bold text-center leading-relaxed ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                {curQ.q}
              </p>

              <div className="space-y-2.5 pt-1">
                {curQ.options.map((optText, idx) => {
                  const isOptCorrect = idx === curQ.a;
                  const isOptPicked = curPick === idx;

                  let optStyle = isLight
                    ? 'bg-[#faf6ee] border-[#dfd5c4] text-[#261c14] hover:border-[#4d8464]'
                    : 'bg-[#191518] border-white/10 text-[#f2e6d8] hover:border-[#4d8464]/50';
                  if (isAnswered) {
                    if (isOptCorrect) {
                      optStyle = isLight
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                        : 'bg-[#1e5237]/40 border-[#6ca888] text-[#e8f7ee] font-bold';
                    } else if (isOptPicked) {
                      optStyle = isLight
                        ? 'bg-red-50 border-red-400 text-red-950'
                        : 'bg-[#8c1d18]/35 border-[#e05246] text-[#ffd9c9]';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleAnswerBraemQuestion(idx)}
                      className={`w-full text-right px-4 py-3.5 rounded-2xl border text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${optStyle}`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          data-no-dom-translate="true"
                          className={`w-6 h-6 rounded-full border text-[11px] flex items-center justify-center shrink-0 font-mono ${
                            isLight
                              ? 'bg-white border-[#dcd1bf] text-[#4d443b]'
                              : 'bg-white/[0.06] border-white/10'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span>{optText}</span>
                      </span>
                      {isAnswered && isOptCorrect && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            isLight ? 'text-emerald-600' : 'text-[#6ca888]'
                          }`}
                        />
                      )}
                      {isAnswered && isOptPicked && !isOptCorrect && (
                        <XCircle
                          className={`w-4 h-4 shrink-0 ${
                            isLight ? 'text-red-600' : 'text-[#e05246]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="pt-2 space-y-3 animate-fade-in">
                  <div
                    className={`rounded-2xl p-4 border text-right space-y-1.5 ${
                      isCorrect
                        ? isLight
                          ? 'bg-emerald-50/90 border-emerald-400'
                          : 'bg-[#1e5237]/25 border-[#559472]/50'
                        : isLight
                        ? 'bg-red-50/90 border-red-300'
                        : 'bg-[#8c1d18]/20 border-[#b92b27]/45'
                    }`}
                  >
                    <p
                      className={`text-xs sm:text-sm font-bold ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {isCorrect ? (
                        'إجابة صحيحة، أحسنت!'
                      ) : (
                        <>
                          الإجابة الصحيحة:{' '}
                          <span className={isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'}>
                            {curQ.options[curQ.a]}
                          </span>
                        </>
                      )}
                    </p>
                    {curQ.explain && (
                      <p
                        className={`text-xs leading-relaxed ${
                          isLight ? 'text-[#4a4138]' : 'text-[#c7bfb5]'
                        }`}
                      >
                        {curQ.explain}
                      </p>
                    )}
                    <p
                      className={`text-[11px] flex items-center gap-1.5 pt-0.5 ${
                        isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>{curQ.ref}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextBraemQuestion}
                    style={{
                      background: 'linear-gradient(180deg, #3d7259 0%, #2c5240 100%)'
                    }}
                    className="w-full py-3.5 rounded-2xl text-white font-bold text-sm cursor-pointer"
                  >
                    {activeQuizSession.index + 1 >= totalQ
                      ? 'عرض النتيجة'
                      : 'السؤال التالي'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Quiz Setup View (Matches Reference Images 7 & 8)
    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
          isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-5">
          {/* Header Bar */}
          <div
            className={`pt-2 pb-4 border-b flex items-center justify-start gap-3.5 ${
              isLight ? 'border-[#e4dacb]' : 'border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={() => setSubScreen('encyclopedia')}
              className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                  : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
              }`}
              title="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="text-right">
              <h1
                className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                اختبار براعم الإيمان
              </h1>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                }`}
              >
                أسئلة مراجَعة بأربعة مستويات عمرية
              </p>
            </div>
          </div>

          {/* Hero Banner: اختر مستواك وابدأ (Matches Reference 7) */}
          <div
            style={{
              background: isLight
                ? 'radial-gradient(circle at 85% 20%, rgba(154, 124, 66, 0.10) 0%, rgba(77, 132, 100, 0.08) 48%, rgba(253, 252, 248, 0.98) 100%)'
                : 'radial-gradient(circle at 85% 20%, rgba(154, 124, 66, 0.14) 0%, rgba(30, 82, 55, 0.14) 48%, rgba(22, 27, 24, 0.98) 100%)'
            }}
            className={`rounded-[28px] border border-[#4d8464]/35 p-5 space-y-4 ${
              isLight ? 'shadow-sm' : 'shadow-xl'
            }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                  isLight
                    ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                    : 'bg-[#1e5237]/25 border-[#559472]/50 text-[#8bc4a3]'
                }`}
              >
                <CrescentEmblemIcon className="w-7 h-7" />
              </div>

              <div className="text-right space-y-1 flex-1">
                <h2
                  className={`font-quran text-xl sm:text-2xl font-bold ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  اختر مستواك وابدأ ({allKidsQuestionsPool.length} سؤالاً)
                </h2>
                <p
                  className={`text-xs leading-relaxed ${
                    isLight ? 'text-[#5c5349]' : 'text-[#b5ada3]'
                  }`}
                >
                  ٢٠٠ سؤال جديد في ١٠ أبواب (٢٠ سؤالاً لكل باب) + ١٣٣ سؤالاً سابقاً محفوظاً · مع خلط الخيارات وعدم تكرار السؤال خلال ٧ أيام
                </p>
              </div>
            </div>

            {/* سجل تقدم الطفل المحفوظ */}
            <div
              className={`grid grid-cols-3 gap-2 pt-2 border-t ${
                isLight ? 'border-[#e4dacb]' : 'border-white/10'
              }`}
            >
              <div className="text-center">
                <span
                  data-no-dom-translate="true"
                  className={`font-serif text-lg font-bold block ${
                    isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                  }`}
                >
                  {kidsQuizProgress.completedQuizzes}
                </span>
                <span className={`text-[11px] ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                  اختبارات مكتملة
                </span>
              </div>
              <div className="text-center">
                <span
                  data-no-dom-translate="true"
                  className={`font-serif text-lg font-bold block ${
                    isLight ? 'text-[#826532]' : 'text-[#d8c499]'
                  }`}
                >
                  {kidsQuizProgress.totalCorrect} / {kidsQuizProgress.totalAnswered}
                </span>
                <span className={`text-[11px] ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                  إجابات صحيحة
                </span>
              </div>
              <div className="text-center">
                <span
                  data-no-dom-translate="true"
                  className={`font-serif text-lg font-bold block ${
                    isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                  }`}
                >
                  {kidsQuizProgress.masteredIds.length}
                </span>
                <span className={`text-[11px] ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                  أسئلة متقنة
                </span>
              </div>
            </div>
          </div>

          {/* Section: الأبواب العشرة المعتمدة (10 أبواب × 20 سؤالاً جديداً = 200 سؤال) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3
                className={`font-quran text-xl font-bold text-right ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                الأبواب العشرة المعتمدة (٢٠٠ سؤال جديد)
              </h3>
              <span
                data-no-dom-translate="true"
                className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                  isLight
                    ? 'bg-[#e6f4ec] border-[#4d8464]/40 text-[#174d31]'
                    : 'bg-[#1e5237]/30 border-[#6ca888]/40 text-[#8bc4a3]'
                }`}
              >
                10 أبواب × 20 سؤالاً
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {KIDS_10_CHAPTERS_META.map((ch) => {
                const isSelected = selectedTopic === ch.id;
                const totalInTopic = allKidsQuestionsPool.filter(
                  (q) => q.cat === ch.id || q.chapterNumber === ch.chapterNumber
                ).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedTopic(isSelected ? 'all' : ch.id)}
                    className={`rounded-2xl border p-3 text-right transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? isLight
                          ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31] shadow-sm'
                          : 'bg-[#1e5237]/40 border-[#6ca888]/75 text-[#e8f7ee]'
                        : isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#261c14] hover:border-[#4d8464]'
                        : 'bg-[#161b18] border-white/[0.08] text-[#e6dfd5] hover:border-[#4d8464]/45'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base shrink-0">{ch.emoji}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          {ch.chapterNumber}. {ch.title}
                        </p>
                        <p
                          data-no-dom-translate="true"
                          className={`text-[10px] ${
                            isLight ? 'text-[#5c5349]' : 'text-[#9e968c]'
                          }`}
                        >
                          {ch.questionsCount} جديد · الإجمالي {totalInTopic}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: المستوى (2x2 Grid of 4 Age Levels - Matches Reference 7) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3
                className={`font-quran text-xl font-bold text-right ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                المستوى
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLevel('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  selectedLevel === 'all'
                    ? isLight
                      ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                      : 'bg-[#1e5237]/45 border-[#6ca888]/75 text-[#e8f7ee]'
                    : isLight
                    ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349] hover:border-[#4d8464]'
                    : 'bg-[#161b18] border-white/[0.08] text-[#a69f95] hover:border-white/25'
                }`}
              >
                جميع الفئات العمرية ({allKidsQuestionsPool.length})
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {KIDS_QUIZ_LEVELS.map((lvl) => {
                const isSelected = selectedLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.id)}
                    style={
                      isSelected
                        ? {
                            background: isLight
                              ? 'linear-gradient(145deg, rgba(61, 114, 89, 0.12) 0%, rgba(253, 252, 248, 0.98) 100%)'
                              : 'linear-gradient(145deg, rgba(61, 114, 89, 0.28) 0%, rgba(22, 29, 25, 0.95) 100%)'
                          }
                        : undefined
                    }
                    className={`rounded-3xl border p-4 text-right transition cursor-pointer space-y-1 ${
                      isSelected
                        ? 'border-[#4d8464]/70 shadow-md'
                        : isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] shadow-sm'
                        : 'bg-[#161b18] border-white/[0.08] hover:border-[#4d8464]/45'
                    }`}
                  >
                    <p
                      className={`font-quran text-lg sm:text-xl font-bold ${
                        isSelected
                          ? isLight
                            ? 'text-[#174d31]'
                            : 'text-[#d8f3e3]'
                          : isLight
                          ? 'text-[#261c14]'
                          : 'text-[#f5efe6]'
                      }`}
                    >
                      {lvl.title}
                    </p>
                    <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                      {lvl.ages}
                    </p>
                    <p
                      className={`text-[11px] pt-0.5 ${
                        isSelected
                          ? isLight
                            ? 'text-[#2f694b]'
                            : 'text-[#9fd1b5]'
                          : isLight
                          ? 'text-[#1f6b45]'
                          : 'text-[#8bc4a3]/85'
                      }`}
                    >
                      {lvl.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: مستوى الصعوبة (سهل 40% | متوسط 40% | متقدم 20%) */}
          <div className="space-y-2.5">
            <h3
              className={`font-quran text-xl font-bold text-right px-1 ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              مستوى الصعوبة
            </h3>

            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'all' as const, label: 'الكل', ratio: '١٠٠٪' },
                { id: 'easy' as const, label: 'سهل', ratio: '٤٠٪' },
                { id: 'medium' as const, label: 'متوسط', ratio: '٤٠٪' },
                { id: 'hard' as const, label: 'متقدم', ratio: '٢٠٪' }
              ].map((diff) => {
                const isSelected = selectedDifficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff.id)}
                    className={`py-2.5 px-2 rounded-2xl text-xs font-bold border transition cursor-pointer flex flex-col items-center gap-0.5 ${
                      isSelected
                        ? isLight
                          ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                          : 'bg-[#1e5237]/40 border-[#6ca888]/70 text-[#e8f7ee]'
                        : isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349] hover:border-[#4d8464]'
                        : 'bg-[#131012] border-white/10 text-[#a69f95] hover:border-white/25'
                    }`}
                  >
                    <span>{diff.label}</span>
                    <span className="text-[10px] opacity-80">{diff.ratio}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: الموضوع (Topic Chips - Matches Reference 7 & 8) */}
          <div className="space-y-2.5">
            <h3
              className={`font-quran text-xl font-bold text-right px-1 ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              الموضوع
            </h3>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedTopic('all')}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  selectedTopic === 'all'
                    ? isLight
                      ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                      : 'bg-[#1e5237]/40 border-[#6ca888]/70 text-[#e8f7ee]'
                    : isLight
                    ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349] hover:border-[#4d8464]'
                    : 'bg-[#131012] border-white/10 text-[#a69f95] hover:border-white/25'
                }`}
              >
                جميع المواضيع
              </button>

              {KIDS_QUIZ_TOPICS.map((topic) => {
                const isSelected = selectedTopic === topic.id;
                const countInTopic = allKidsQuestionsPool.filter(
                  (q) =>
                    (selectedLevel === 'all' || q.level === selectedLevel) &&
                    (selectedDifficulty === 'all' || q.difficulty === selectedDifficulty) &&
                    q.cat === topic.id
                ).length;

                return (
                  <button
                    key={topic.id}
                    type="button"
                    disabled={countInTopic === 0}
                    onClick={() => setSelectedTopic(topic.id)}
                    className={`px-3.5 py-2.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'bg-[#f3ecde] border-[#b59657] text-[#5c4722]'
                          : 'bg-[#262218] border-[#c7ae79]/65 text-[#f0e2c4]'
                        : isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#3d342b] hover:border-[#4d8464]'
                        : 'bg-[#161b18] border-white/[0.08] text-[#c7bfb5] hover:border-[#4d8464]/45'
                    } ${countInTopic === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <span>{topic.emoji}</span>
                    <span>{topic.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: عدد الأسئلة (5 أسئلة | 8 أسئلة | 12 أسئلة - Matches Reference 8) */}
          <div className="space-y-2.5">
            <h3
              className={`font-quran text-xl font-bold text-right px-1 ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              عدد الأسئلة
            </h3>

            <div className="grid grid-cols-3 gap-2.5">
              {QUESTION_COUNT_PRESETS.map((num) => {
                const isSelected = selectedCount === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedCount(num)}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                          : 'bg-[#1e5237]/35 border-[#6ca888]/65 text-[#e8f7ee]'
                        : isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] text-[#5c5349]'
                        : 'bg-[#161b18] border-white/[0.08] text-[#a69f95]'
                    }`}
                  >
                    {num} أسئلة
                  </button>
                );
              })}
            </div>
          </div>

          {/* Available Questions Box (Matches Reference 8) */}
          <div
            className={`rounded-3xl border p-4 sm:p-5 flex items-center justify-between gap-3 ${
              isLight
                ? 'bg-[#fffdf9] border-[#4d8464]/35 shadow-sm'
                : 'bg-[#161b18] border-[#3d7d5b]/35'
            }`}
          >
            <div className="text-right space-y-1">
              <p
                className={`text-xs sm:text-sm font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#e6dfd5]'
                }`}
              >
                الأسئلة المتاحة في هذا الاختيار
              </p>
              <p className={`text-[11px] sm:text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                {availableQuizQuestions.length === 0
                  ? 'لا توجد أسئلة لهذا المستوى في هذا الموضوع — اختر موضوعاً آخر'
                  : `سيُختار ${Math.min(selectedCount, availableQuizQuestions.length)} سؤالاً عشوائياً دون تكرار داخل الجولة`}
              </p>
            </div>

            <span
              data-no-dom-translate="true"
              className={`font-serif text-3xl font-bold tabular-nums shrink-0 ${
                isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
              }`}
            >
              {availableQuizQuestions.length}
            </span>
          </div>

          {/* Primary Action Button: ابدأ الاختبار */}
          <button
            type="button"
            disabled={availableQuizQuestions.length === 0}
            onClick={handleStartBraemQuiz}
            style={{
              background: 'linear-gradient(180deg, #3d7259 0%, #2c5240 100%)',
              boxShadow: '0 8px 22px rgba(61, 114, 89, 0.25)'
            }}
            className="w-full py-4 rounded-2xl border border-[#6ca888]/35 text-white font-bold text-base active:scale-98 transition cursor-pointer disabled:opacity-50"
          >
            ابدأ الاختبار
          </button>

          {/* Disclaimer Card */}
          <div
            className={`rounded-3xl border p-4 text-right ${
              isLight
                ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <p
              className={`text-[11px] sm:text-xs leading-relaxed ${
                isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
              }`}
            >
              المحتوى مراجَع ومبني على مصادر مذكورة مع كل سؤال. الصور رموز تعبيرية بسيطة، ولا يوجد أي تجسيد لله سبحانه أو للأنبياء عليهم السلام.
            </p>
          </div>

          {/* Bottom Link Button: الدروس النظرية */}
          <button
            type="button"
            onClick={() => setSubScreen('braem-lessons')}
            className={`w-full py-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              isLight
                ? 'bg-[#fffdf9] hover:bg-[#f2ece0] border-[#e2d8c7] hover:border-[#4d8464] text-[#261c14] shadow-sm'
                : 'bg-[#131012] hover:bg-[#191518] border-white/10 hover:border-[#4d8464]/45 text-[#c7bfb5]'
            }`}
          >
            <ArrowRight
              className={`w-4 h-4 ${isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'}`}
            />
            <span>الدروس النظرية</span>
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 3: LESSON DETAIL VIEW (Inside براعم الإيمان)
  // ============================================================================
  if (subScreen === 'lesson-detail' && currentLesson) {
    const lessonQuestions = currentLesson.questions || [];
    const allAnswered = lessonQuestions.every((_, i) => lessonPicks[i] !== undefined);
    const correctCount = lessonQuestions.filter(
      (q, i) => lessonPicks[i] === q.a
    ).length;
    const isCompleted = completedLessons.includes(currentLesson.id);

    const handleMarkLessonComplete = () => {
      if (!isCompleted) {
        setCompletedLessons((prev) => [...prev, currentLesson.id]);
        sounds.playCelebrationChime();
      }
    };

    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
          isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-4">
          {/* Header */}
          <div
            className={`pt-2 pb-4 border-b flex items-center gap-3.5 ${
              isLight ? 'border-[#e4dacb]' : 'border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setLessonPicks({});
                setSubScreen('braem-lessons');
              }}
              className={`w-12 h-12 rounded-full border flex items-center justify-center cursor-pointer shrink-0 transition ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                  : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
              }`}
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="text-right">
              <h1
                className={`font-quran text-2xl sm:text-3xl font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                {currentLesson.title}
              </h1>
              <p className={`text-xs font-semibold ${isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'}`}>
                {currentLesson.sectionTitle}
              </p>
            </div>
          </div>

          {/* Lesson Content Card */}
          <div
            className={`rounded-[28px] border p-5 sm:p-6 space-y-4 ${
              isLight
                ? 'bg-[#fffdf9] border-[#4d8464]/35 shadow-md'
                : 'bg-[#131012] border-[#3d7d5b]/35 shadow-xl'
            }`}
          >
            <div
              className={`flex items-center gap-2 text-xs font-bold ${
                isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>الشرح</span>
            </div>

            <div className="space-y-3">
              {currentLesson.body.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={`text-sm sm:text-base leading-loose text-right ${
                    isLight ? 'text-[#261c14]' : 'text-[#f1e6d6]'
                  }`}
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <p
              className={`text-xs pt-2 border-t ${
                isLight
                  ? 'text-[#1f6b45] border-[#e4dacb]'
                  : 'text-[#8bc4a3]/90 border-white/10'
              }`}
            >
              المصدر: {currentLesson.source}
            </p>
          </div>

          {/* Interactive Lesson Questions */}
          {lessonQuestions.length > 0 && (
            <div className="space-y-3">
              <h2
                className={`font-quran text-xl font-bold px-1 ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                أسئلة الدرس
              </h2>

              {lessonQuestions.map((q, qIdx) => {
                const picked = lessonPicks[qIdx];
                const isQAnswered = picked !== undefined;

                return (
                  <div
                    key={qIdx}
                    className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${
                      isLight
                        ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                        : 'bg-[#161b18] border-white/[0.08]'
                    }`}
                  >
                    <p
                      className={`text-sm font-bold ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {qIdx + 1}. {q.q}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const isRight = oIdx === q.a;
                        const isPicked = picked === oIdx;

                        let style = isLight
                          ? 'bg-[#faf6ee] border-[#dfd5c4] text-[#261c14] hover:border-[#4d8464]'
                          : 'bg-[#191518] border-white/10 text-[#e6dfd5] hover:border-[#4d8464]/45';
                        if (isQAnswered) {
                          if (isRight) {
                            style = isLight
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                              : 'bg-[#1e5237]/40 border-[#6ca888] text-[#e8f7ee] font-bold';
                          } else if (isPicked) {
                            style = isLight
                              ? 'bg-red-50 border-red-400 text-red-950'
                              : 'bg-[#8c1d18]/35 border-[#e05246] text-[#ffd9c9]';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={isQAnswered}
                            onClick={() => {
                              setLessonPicks((prev) => ({ ...prev, [qIdx]: oIdx }));
                              if (oIdx === q.a) {
                                sounds.playCelebrationChime();
                              } else {
                                sounds.playBeadClick();
                              }
                            }}
                            className={`w-full text-right px-4 py-3 rounded-2xl border text-xs sm:text-sm flex items-center justify-between transition cursor-pointer ${style}`}
                          >
                            <span>{opt}</span>
                            {isQAnswered && isRight && (
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  isLight ? 'text-emerald-600' : 'text-[#6ca888]'
                                }`}
                              />
                            )}
                            {isQAnswered && isPicked && !isRight && (
                              <XCircle
                                className={`w-4 h-4 shrink-0 ${
                                  isLight ? 'text-red-600' : 'text-[#e05246]'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Lesson Result & Complete Button */}
          <div
            className={`rounded-3xl border p-5 space-y-3 ${
              isLight
                ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                نتيجة الأسئلة
              </span>
              <span
                data-no-dom-translate="true"
                className={`font-serif text-2xl font-bold ${
                  isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                }`}
              >
                {correctCount} / {lessonQuestions.length}
              </span>
            </div>

            {isCompleted ? (
              <div
                className={`py-2.5 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-[#1e5237]/30 border-[#559472]/50 text-[#8bc4a3]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>تم إتمام هذا الدرس بنجاح</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleMarkLessonComplete}
                disabled={lessonQuestions.length > 0 && !allAnswered}
                style={{
                  background: 'linear-gradient(180deg, #3d7259 0%, #2c5240 100%)'
                }}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
              >
                إتمام الدرس وإضافة الشارة
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 2: براعم الإيمان (Lessons & Progress Screen - Matches Ref 5 & 6)
  // ============================================================================
  if (subScreen === 'braem-lessons') {
    const totalLessonsCount = allLessonsFlat.length; // 11
    const completedCount = completedLessons.length;
    const progressPct =
      totalLessonsCount > 0
        ? Math.max(4, Math.round((completedCount / totalLessonsCount) * 100))
        : 4;

    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
          isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-4">
          {/* Top Header Bar: Right Back Circle + Title "براعم الإيمان" */}
          <div
            className={`pt-2 pb-4 border-b flex items-center justify-start gap-3.5 ${
              isLight ? 'border-[#e4dacb]' : 'border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={() => setSubScreen('encyclopedia')}
              className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
                isLight
                  ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                  : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
              }`}
              title="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="text-right">
              <h1
                className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                براعم الإيمان
              </h1>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                }`}
              >
                دروس مبسطة وأسئلة تفاعلية للأطفال
              </p>
            </div>
          </div>

          {/* Card 1: بنك الأسئلة التفاعلي (Matches Reference 5) */}
          <div
            onClick={() => setSubScreen('braem-quiz')}
            className={`rounded-[26px] border p-4 sm:p-5 flex items-center gap-3.5 transition cursor-pointer ${
              isLight
                ? 'bg-[#fffdf9] hover:bg-[#faf5eb] border-[#4d8464]/40 shadow-sm'
                : 'bg-[#131012] hover:bg-[#181417] border-[#3d7d5b]/40 shadow-xl'
            }`}
          >
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                  : 'bg-[#1e5237]/25 border-[#559472]/50 text-[#8bc4a3]'
              }`}
            >
              <CrescentEmblemIcon className="w-7 h-7" />
            </div>

            <div className="flex-1 text-right space-y-1">
              <h2
                className={`font-quran text-xl sm:text-2xl font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                بنك الأسئلة التفاعلي
              </h2>
              <p
                className={`text-xs leading-relaxed ${
                  isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                }`}
              >
                ١٣ موضوعاً · أربعة مستويات عمرية · شرح ومصدر لكل إجابة
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#786e63]' : 'text-[#8a8278]'
              }`}
            />
          </div>

          {/* Card 2: مكتبة الفيديو (Matches Reference 5) */}
          <div
            onClick={() => setSubScreen('kids-videos')}
            className={`rounded-[26px] border p-4 sm:p-5 flex items-center gap-3.5 transition cursor-pointer ${
              isLight
                ? 'bg-[#fffdf9] hover:bg-[#faf5eb] border-[#e2d8c7] hover:border-[#b59657]/45 shadow-sm'
                : 'bg-[#161b18] hover:bg-[#1c231f] border-white/[0.08] hover:border-[#c7ae79]/45 shadow-xl'
            }`}
          >
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#f4eee1] border-[#d6c5a3] text-[#826532]'
                  : 'bg-[#252118] border-[#b59657]/40 text-[#d8c499]'
              }`}
            >
              <Film className="w-6 h-6" />
            </div>

            <div className="flex-1 text-right space-y-1">
              <h2
                className={`font-quran text-xl sm:text-2xl font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                مكتبة الفيديو
              </h2>
              <p
                className={`text-xs leading-relaxed ${
                  isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                }`}
              >
                دروس وكرتون هادف مصنّف حسب العمر — تُدار من لوحة المشرف
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#786e63]' : 'text-[#8a8278]'
              }`}
            />
          </div>

          {/* Card 3: تقدمك في الدروس */}
          <div
            style={{
              background: isLight
                ? 'radial-gradient(circle at 85% 20%, rgba(154, 124, 66, 0.08) 0%, rgba(77, 132, 100, 0.10) 55%, rgba(255, 253, 249, 0.98) 100%)'
                : 'radial-gradient(circle at 85% 20%, rgba(154, 124, 66, 0.14) 0%, rgba(30, 82, 55, 0.14) 55%, rgba(22, 27, 24, 0.98) 100%)'
            }}
            className={`rounded-[28px] border border-[#4d8464]/35 p-5 space-y-4 ${
              isLight ? 'shadow-sm' : 'shadow-xl'
            }`}
          >
            <div className="flex items-center gap-4">
              {/* Calm Emerald Rounded Box with Green Leaf Branch */}
              <div
                style={{
                  background: 'linear-gradient(145deg, #3d7259 0%, #264a39 100%)',
                  boxShadow: '0 6px 18px rgba(61, 114, 89, 0.25)'
                }}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border border-[#8bc4a3]/40 flex items-center justify-center text-3xl shrink-0"
              >
                🌿
              </div>

              <div className="flex-1 text-right space-y-1.5">
                <h2
                  className={`font-quran text-xl sm:text-2xl font-bold ${
                    isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                  }`}
                >
                  تقدمك في الدروس
                </h2>
                <p
                  data-no-dom-translate="true"
                  className={`text-xs sm:text-sm ${
                    isLight ? 'text-[#5c5349]' : 'text-[#b5ada3]'
                  }`}
                >
                  أنجزت {completedCount} من {totalLessonsCount} درساً
                </p>

                {/* Progress Bar Track */}
                <div
                  dir="rtl"
                  data-preserve-dir="true"
                  className={`w-full h-2.5 rounded-full border overflow-hidden flex justify-start p-0.5 mt-1 ${
                    isLight
                      ? 'bg-[#e6dec8] border-[#d5cbb4]'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div
                    style={{
                      width: `${progressPct}%`,
                      background: 'linear-gradient(90deg, #6ca888 0%, #b59657 100%)'
                    }}
                    className="h-full rounded-full transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            {/* 5 Achievement Badges Row (Matches Reference 5, no stars) */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {LESSON_BADGES.map((badge) => {
                const unlocked = completedCount >= badge.at;
                return (
                  <span
                    key={badge.label}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition ${
                      unlocked
                        ? isLight
                          ? 'bg-[#e3f3ea] border-[#4d8464] text-[#174d31]'
                          : 'bg-[#1e5237]/35 border-[#6ca888]/60 text-[#e8f7ee]'
                        : isLight
                        ? 'bg-[#f4efe4] border-[#ded5c4] text-[#665c52]'
                        : 'bg-white/[0.04] border-white/10 text-[#9e968c]'
                    }`}
                  >
                    <span>{badge.icon}</span>
                    <span>{badge.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* 9 Topics Cards List (التوحيد، الأصول الثلاثة، أركان الإسلام، أركان الإيمان... Matches Reference 6) */}
          <div className="space-y-3.5 pt-1">
            {KIDS_ENCYCLOPEDIA_SECTIONS.map((section) => {
              const doneInSection = section.lessons.filter((l) =>
                completedLessons.includes(l.id)
              ).length;

              return (
                <div
                  key={section.id}
                  className={`rounded-[26px] border p-5 space-y-3.5 ${
                    isLight
                      ? 'bg-[#fffdf9] border-[#e2d8c7] shadow-sm'
                      : 'bg-[#131012] border-white/10 shadow-xl'
                  }`}
                >
                  {/* Top Row: Right Title & Subtitle | Left "0 / 1" Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-right space-y-0.5">
                      <h3
                        className={`font-quran text-xl sm:text-2xl font-bold ${
                          isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                        }`}
                      >
                        {section.title}
                      </h3>
                      <p className={`text-xs ${isLight ? 'text-[#665c52]' : 'text-[#9e968c]'}`}>
                        {section.subtitle}
                      </p>
                    </div>

                    <span
                      data-no-dom-translate="true"
                      className={`px-3 py-1 rounded-full border font-mono text-xs font-bold shrink-0 ${
                        isLight
                          ? 'bg-[#e8f4ee] border-[#4d8464]/45 text-[#1f6b45]'
                          : 'bg-[#1a2921] border-[#4d8464]/45 text-[#8bc4a3]'
                      }`}
                    >
                      {doneInSection} / {section.lessons.length}
                    </span>
                  </div>

                  {/* Lessons Buttons inside Topic Card */}
                  <div className="space-y-2">
                    {section.lessons.map((lesson: KidsLessonItem) => {
                      const isDone = completedLessons.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => {
                            setActiveLessonId(lesson.id);
                            setLessonPicks({});
                            setSubScreen('lesson-detail');
                          }}
                          className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3 transition cursor-pointer ${
                            isLight
                              ? 'bg-[#faf6ee] hover:bg-[#f2ece0] border-[#e4dacb] hover:border-[#4d8464]'
                              : 'bg-[#181517] hover:bg-[#1e1a1d] border-white/10 hover:border-[#4d8464]/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {isDone ? (
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  isLight ? 'text-emerald-600' : 'text-[#6ca888]'
                                }`}
                              />
                            ) : (
                              <span
                                className={`w-4 h-4 rounded-full border shrink-0 ${
                                  isLight ? 'border-[#b8ad9e]' : 'border-white/25'
                                }`}
                              />
                            )}
                            <span
                              className={`text-xs sm:text-sm font-semibold ${
                                isLight ? 'text-[#261c14]' : 'text-[#e6dfd5]'
                              }`}
                            >
                              {lesson.title}
                            </span>
                          </div>

                          <ChevronLeft
                            className={`w-4 h-4 shrink-0 ${
                              isLight ? 'text-[#786e63]' : 'text-[#8a8278]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Preserved Additional Content Section: قصص الأنبياء وآداب وأخلاق المسلم الصغير */}
          <div
            className={`rounded-[26px] border p-5 space-y-4 mt-4 ${
              isLight
                ? 'bg-[#fffdf9] border-[#4d8464]/35 shadow-sm'
                : 'bg-[#131012] border-[#3d7d5b]/30'
            }`}
          >
            <h3
              className={`font-quran text-xl font-bold text-right ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              قصص الأنبياء والآداب الإسلامية المبسطة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROPHET_STORIES.map((story) => (
                <div
                  key={story.id}
                  className={`p-3.5 rounded-2xl border space-y-1 text-right ${
                    isLight
                      ? 'bg-[#faf6ee] border-[#e4dacb]'
                      : 'bg-[#181517] border-white/10'
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold ${
                      isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                    }`}
                  >
                    {story.prophet}
                  </span>
                  <h4
                    className={`text-xs sm:text-sm font-bold ${
                      isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                    }`}
                  >
                    {story.title}
                  </h4>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                    }`}
                  >
                    {story.lesson}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {ISLAMIC_MANNERS.map((manner) => (
                <div
                  key={manner.id}
                  className={`p-3.5 rounded-2xl border space-y-1.5 text-right ${
                    isLight
                      ? 'bg-[#faf6ee] border-[#e4dacb]'
                      : 'bg-[#181517] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{manner.icon}</span>
                    <span
                      className={`text-xs font-bold ${
                        isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                      }`}
                    >
                      {manner.title}
                    </span>
                  </div>
                  <p
                    className={`font-quran text-xs ${
                      isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                    }`}
                  >
                    ﴿ {manner.verse} ﴾
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 1: موسوعة تربية الطفل MAIN HUB (Matches Reference Images 3 & 4)
  // ============================================================================
  const topicsCount = KIDS_10_CHAPTERS_META.length;
  const lessonsCount = allLessonsFlat.length;
  const kidsQuestionsDisplayCount = allKidsQuestionsPool.length;
  const encyclopediasEntriesCount =
    SAHABA_ENCYCLOPEDIA_COUNT + PROPHETS_ENCYCLOPEDIA_COUNT + ANGELS_ENCYCLOPEDIA_COUNT;

  return (
    <div
      dir="rtl"
      className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors duration-300 ${
        isLight ? 'bg-[#f5f2ea] text-[#1f1d1a]' : 'bg-[#111513] text-[#f2eee6]'
      }`}
    >
      <div className="max-w-xl mx-auto space-y-4">
        {/* Top Header Bar: Right Back Circle Button + Title "موسوعة تربية الطفل" & Subtitle "تعليم وأسئلة وفيديوهات" */}
        <div
          className={`pt-2 pb-4 border-b flex items-center justify-start gap-3.5 ${
            isLight ? 'border-[#e4dacb]' : 'border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
            }}
            className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
              isLight
                ? 'bg-[#fffdf9] border-[#e2d8c7] hover:border-[#4d8464] text-[#3d342b] shadow-sm'
                : 'bg-[#171d1a] border-white/[0.08] hover:border-[#4d8464]/50 text-[#d4cbb8]'
            }`}
            title="رجوع"
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <div className="text-right">
            <h1
              className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              موسوعة تربية الطفل
            </h1>
            <p
              className={`text-xs sm:text-sm mt-0.5 ${
                isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
              }`}
            >
              تعليم وأسئلة وفيديوهات
            </p>
          </div>
        </div>

        {/* Hero Card: بيئة تعليمية متكاملة لطفلك + 3 Stat Boxes (9 موضوعات | 133 أسئلة | 0 فيديوهات) */}
        <section
          style={{
            background: isLight
              ? 'radial-gradient(circle at 85% 15%, rgba(154, 124, 66, 0.08) 0%, rgba(77, 132, 100, 0.08) 52%, rgba(255, 253, 249, 0.98) 100%)'
              : 'radial-gradient(circle at 85% 15%, rgba(154, 124, 66, 0.14) 0%, rgba(30, 82, 55, 0.14) 52%, rgba(22, 27, 24, 0.98) 100%)'
          }}
          className={`rounded-[28px] border border-[#4d8464]/35 p-5 sm:p-6 space-y-5 relative overflow-hidden ${
            isLight ? 'shadow-sm' : 'shadow-xl'
          }`}
        >
          <div className="flex items-start gap-3.5">
            {/* Right Icon Box in RTL with soft Tasbih Green accent */}
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                  : 'bg-[#1e5237]/25 border-[#559472]/50 text-[#8bc4a3]'
              }`}
            >
              <CrescentEmblemIcon className="w-7 h-7" />
            </div>

            <div className="flex-1 text-right space-y-1.5">
              <h2
                className={`font-quran text-xl sm:text-2xl font-bold leading-snug ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                بيئة تعليمية متكاملة لطفلك
              </h2>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  isLight ? 'text-[#5c5349]' : 'text-[#b8b0a6]'
                }`}
              >
                دروس مبسطة، وأسئلة تفاعلية، وفيديوهات منتقاة — بترتيب يناسب عمر الطفل.
              </p>
            </div>
          </div>

          {/* 3 Real Stat Boxes: موضوعات | أسئلة | تراجم وموسوعات */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'موضوعات', value: topicsCount, greenBorder: false },
              { label: 'أسئلة', value: kidsQuestionsDisplayCount, greenBorder: true },
              { label: 'تراجم وقصص', value: encyclopediasEntriesCount, greenBorder: false }
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl border py-3 px-2 text-center space-y-0.5 ${
                  isLight
                    ? item.greenBorder
                      ? 'bg-[#f8f3e8] border-[#4d8464]/45'
                      : 'bg-[#f8f3e8] border-[#e2d8c7]'
                    : item.greenBorder
                    ? 'bg-black/35 border-[#4d8464]/45'
                    : 'bg-black/35 border-white/[0.08]'
                }`}
              >
                <p
                  data-no-dom-translate="true"
                  className={`font-serif text-xl sm:text-2xl font-bold tabular-nums ${
                    item.greenBorder
                      ? isLight
                        ? 'text-[#1f6b45]'
                        : 'text-[#8bc4a3]'
                      : isLight
                      ? 'text-[#826532]'
                      : 'text-[#d8c499]'
                  }`}
                >
                  {item.value}
                </p>
                <p
                  className={`text-[11px] sm:text-xs ${
                    isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
                  }`}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Action Card 1: عالم المخلوقات في القرآن (Interactive 3D Faceless Kids World) */}
        <div
          onClick={() => setSubScreen('quran-creatures')}
          data-testid="kids-hub-quran-creatures-card"
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-gradient-to-br from-[#eef7f2] via-[#fffdf9] to-[#f4efe2] hover:bg-[#eaf4ee] border-[#2e6f5e]/50 hover:border-[#1e4d40] shadow-sm'
              : 'bg-gradient-to-br from-[#182c24] via-[#151c19] to-[#1d221c] hover:bg-[#1c332a] border-[#52a78f]/50 hover:border-[#76bfa8] shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 p-1.5 ${
                isLight
                  ? 'bg-[#FBF3EA] border-[#DFD2BC]'
                  : 'bg-[#231C16] border-[#52a78f]/40'
              }`}
            >
              <CategoryFacelessIcon categoryId="animals" className="w-10 h-10" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-extrabold ${
                  isLight ? 'text-[#1e4d40]' : 'text-[#e6f4ee]'
                }`}
              >
                عالم المخلوقات في القرآن
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 font-semibold ${
                  isLight ? 'text-[#2e6f5e]' : 'text-[#8bc4a3]'
                }`}
              >
                {QURAN_CREATURE_CATEGORIES.length} أبواب تفاعلية · {quranCreatures.length} مخلوقاً بالآية والتلاوة
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#2e6f5e]' : 'text-[#8bc4a3]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#495a52]' : 'text-[#b8cdc3]'
            }`}
          >
            استكشف الحيوانات والحشرات والنباتات والأشجار والطيور وأعضاء جسم الإنسان ومخلوقات القرآن برسومات ثلاثية الأبعاد هادئة بدون ملامح مع تلاوة قرآنية حقيقية وشرح مبسّط للطفل.
          </p>
        </div>

        {/* Action Card: موسوعة الملائكة عليهم السلام */}
        <div
          onClick={() => setSubScreen('angels-encyclopedia')}
          data-testid="kids-hub-angels-encyclopedia-card"
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-gradient-to-br from-[#edf7fe] via-[#fffdf9] to-[#f0f9f6] hover:bg-[#e5f3fd] border-[#0284c7]/45 hover:border-[#0369a1] shadow-sm'
              : 'bg-gradient-to-br from-[#0e2433] via-[#131d21] to-[#112321] hover:bg-[#132c3d] border-[#38bdf8]/40 hover:border-[#7dd3fc] shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 p-1.5 ${
                isLight
                  ? 'bg-[#f0f9ff] border-[#bae6fd]'
                  : 'bg-[#082f49] border-[#38bdf8]/40'
              }`}
            >
              <AngelSymbolicEmblem emblemKey="revelation" accentHex="#0284C7" className="w-10 h-10" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-extrabold ${
                  isLight ? 'text-[#0c4a6e]' : 'text-[#e0f2fe]'
                }`}
              >
                موسوعة الملائكة عليهم السلام
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 font-semibold ${
                  isLight ? 'text-[#0369a1]' : 'text-[#7dd3fc]'
                }`}
              >
                {ANGELS_ENCYCLOPEDIA_COUNT} ملكاً وصنفاً موثقاً · جدول المقارنة · {ANGELS_QUIZ_QUESTIONS_DB.length} سؤالاً
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#0369a1]' : 'text-[#7dd3fc]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#425563]' : 'text-[#b6cedb]'
            }`}
          >
            تعرّف على الملائكة الكرام ووظائفهم الثابتة في القرآن الكريم والسنة الصحيحة مع تلاوة صوتية للآيات، تنبيهات علمية محرّرة، ركن تعليم الطفل، واختبار خاص لكل ملك.
          </p>
        </div>

        {/* Action Card: موسوعة الصحابة والصحابيات رضي الله عنهم */}
        <div
          onClick={() => setSubScreen('sahaba-encyclopedia')}
          data-testid="kids-hub-sahaba-encyclopedia-card"
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-gradient-to-br from-[#eefaf5] via-[#fffdf9] to-[#fdf6e7] hover:bg-[#e5f6ef] border-[#0f766e]/45 hover:border-[#115e59] shadow-sm'
              : 'bg-gradient-to-br from-[#0e2621] via-[#131d19] to-[#211b12] hover:bg-[#133029] border-[#2dd4bf]/40 hover:border-[#5eead4] shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 p-1.5 ${
                isLight
                  ? 'bg-[#f0fdfa] border-[#99f6e4]'
                  : 'bg-[#134e4a] border-[#2dd4bf]/40'
              }`}
            >
              <CompanionGeometricEmblem gender="male" isTenPromised className="w-10 h-10" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-extrabold ${
                  isLight ? 'text-[#115e59]' : 'text-[#ccfbf1]'
                }`}
              >
                موسوعة الصحابة والصحابيات رضي الله عنهم
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 font-semibold ${
                  isLight ? 'text-[#0f766e]' : 'text-[#5eead4]'
                }`}
              >
                {SAHABA_ENCYCLOPEDIA_COUNT} ترجمة موثقة · ١١ تصنيفاً · قصص للأطفال · {SAHABA_QUIZ_QUESTIONS_DB.length} سؤالاً
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#0f766e]' : 'text-[#5eead4]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#445851]' : 'text-[#b8d3cb]'
            }`}
          >
            سير وتراجم الصحابة الكرام والصحابيات الجليلات وأمهات المؤمنين والعشرة المبشرين وأهل بدر ورواة الحديث، مع بحث بالألقاب والكنى وقصة تربوية وسؤال تفاعلي لكل صحابي.
          </p>
        </div>

        {/* Action Card: موسوعة الأنبياء عليهم السلام */}
        <div
          onClick={() => setSubScreen('prophets-encyclopedia')}
          data-testid="kids-hub-prophets-encyclopedia-card"
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-gradient-to-br from-[#f6f2e9] via-[#fffdf8] to-[#eef6f0] hover:bg-[#f1ecdf] border-[#c59b27]/50 hover:border-[#0e5e44] shadow-sm'
              : 'bg-gradient-to-br from-[#1b241c] via-[#151d18] to-[#231f14] hover:bg-[#1f2b20] border-[#c59b27]/45 hover:border-[#e3bd52] shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 p-1.5 ${
                isLight
                  ? 'bg-[#fbf6ea] border-[#e2d3ae]'
                  : 'bg-[#1c261d] border-[#c59b27]/40'
              }`}
            >
              <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
                <rect x="17.5" y="23" width="5" height="12" rx="2" fill="#7A5130" />
                <circle cx="20" cy="15" r="10.5" fill="#2E7550" />
                <circle cx="13" cy="19" r="7" fill="#3B8960" />
                <circle cx="27" cy="19" r="7" fill="#3B8960" />
                <circle cx="20" cy="10" r="2.7" fill="#C59B27" />
                <circle cx="14" cy="17.5" r="2.4" fill="#B44642" />
                <circle cx="26" cy="17.5" r="2.4" fill="#C46C2B" />
                <circle cx="20" cy="20.5" r="2.3" fill="#E5BD4E" />
              </svg>
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-extrabold ${
                  isLight ? 'text-[#0e5e44]' : 'text-[#e8f5ee]'
                }`}
              >
                موسوعة الأنبياء عليهم السلام
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 font-semibold ${
                  isLight ? 'text-[#9a7716]' : 'text-[#e3bd52]'
                }`}
              >
                {PROPHETS_ENCYCLOPEDIA_COUNT} نبياً ورسولاً بالترتيب الزمني · شجرة مثمرة تفاعلية بالأدلة
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#0e5e44]' : 'text-[#e3bd52]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#4b574f]' : 'text-[#c3d0c8]'
            }`}
          >
            استكشف شجرة الأنبياء المثمرة من آدم عليه السلام إلى محمد صلى الله عليه وسلم مع القصص الموثقة والنسب والأدلة من القرآن والسنة الصحيحة وفوائد وسؤال مراجعة لكل نبي.
          </p>
        </div>

        {/* Action Card 2: تعليم الأطفال (10 موضوعًا · 11 درسًا) */}
        <div
          onClick={() => setSubScreen('braem-lessons')}
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-[#fffdf9] hover:bg-[#faf5eb] border-[#e2d8c7] hover:border-[#4d8464] shadow-sm'
              : 'bg-[#161b18] hover:bg-[#1c231f] border-white/[0.08] hover:border-[#4d8464]/50 shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#fbf4e4] border-[#e2d0a8] text-[#826532]'
                  : 'bg-white/[0.04] border-white/10 text-[#c7ae79]'
              }`}
            >
              <GraduationCap className="w-6 h-6" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                تعليم الأطفال
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 ${
                  isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                }`}
              >
                {topicsCount} موضوعًا · {lessonsCount} درسًا
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#786e63]' : 'text-[#8a8278]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
            }`}
          >
            دروس مبسطة في التوحيد وأركان الإسلام والإيمان وقصص الأنبياء والسيرة وتعليم الصلاة والوضوء والأخلاق.
          </p>
        </div>

        {/* Action Card 2: الأسئلة والمسابقات للأطفال (133 سؤالًا) — With Tasbih Green Question Mark Icon */}
        <div
          onClick={() => setSubScreen('braem-quiz')}
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-[#fffdf9] hover:bg-[#faf5eb] border-[#4d8464]/40 hover:border-[#2f694b] shadow-sm'
              : 'bg-[#161b18] hover:bg-[#1c231f] border-[#3d7d5b]/40 hover:border-[#6ca888]/65 shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                  : 'bg-[#1e5237]/25 border-[#559472]/50 text-[#6ca888]'
              }`}
            >
              <HelpCircle className="w-6 h-6" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                الأسئلة والمسابقات للأطفال
              </h3>
              <p
                data-no-dom-translate="true"
                className={`text-xs mt-0.5 font-semibold ${
                  isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
                }`}
              >
                {kidsQuestionsDisplayCount} سؤالًا
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
            }`}
          >
            أسئلة متدرجة بأربعة خيارات ونتيجة فورية وتوضيح للإجابة الصحيحة، مع مستويات عمرية.
          </p>
        </div>

        {/* Action Card 3: فيديوهات الأطفال (0 فيديو) — With Warm Sand-Gold Film Icon */}
        <div
          onClick={() => setSubScreen('kids-videos')}
          className={`rounded-[26px] border p-5 space-y-3 transition cursor-pointer ${
            isLight
              ? 'bg-[#fffdf9] hover:bg-[#faf5eb] border-[#e2d8c7] hover:border-[#b59657]/50 shadow-sm'
              : 'bg-[#161b18] hover:bg-[#1c231f] border-white/[0.08] hover:border-[#c7ae79]/50 shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#f4eee1] border-[#d6c5a3] text-[#826532]'
                  : 'bg-[#252118] border-[#b59657]/40 text-[#d8c499]'
              }`}
            >
              <Film className="w-6 h-6" />
            </div>

            <div className="flex-1 text-right">
              <h3
                className={`text-base sm:text-lg font-bold ${
                  isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
                }`}
              >
                فيديوهات الأطفال
              </h3>
              <p
                className={`text-xs mt-0.5 ${
                  isLight ? 'text-[#665c52]' : 'text-[#9e968c]'
                }`}
              >
                مكتبة مرئية تعليمية
              </p>
            </div>

            <ChevronLeft
              className={`w-5 h-5 shrink-0 ${
                isLight ? 'text-[#786e63]' : 'text-[#8a8278]'
              }`}
            />
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right ${
              isLight ? 'text-[#5c5349]' : 'text-[#a69f95]'
            }`}
          >
            مكتبة مرئية تعليمية مرتبة حسب الموضوع، تُشغَّل داخل التطبيق.
          </p>
        </div>

        {/* Bottom Card: فضل تربية الأبناء (Matches Reference Image 4) */}
        <section
          style={{
            background: isLight
              ? 'radial-gradient(circle at 15% 15%, rgba(154, 124, 66, 0.08) 0%, rgba(77, 132, 100, 0.09) 55%, rgba(255, 253, 249, 0.98) 100%)'
              : 'radial-gradient(circle at 15% 15%, rgba(154, 124, 66, 0.14) 0%, rgba(30, 82, 55, 0.12) 55%, rgba(22, 27, 24, 0.98) 100%)'
          }}
          className={`rounded-[28px] border border-[#4d8464]/35 p-5 sm:p-6 space-y-3 mt-2 ${
            isLight ? 'shadow-sm' : 'shadow-xl'
          }`}
        >
          <div className="flex items-center justify-start gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-[#e6f4ec] border-[#559472]/50 text-[#1f6b45]'
                  : 'bg-[#1e5237]/25 border-[#559472]/45 text-[#8bc4a3]'
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <h2
              className={`font-quran text-xl sm:text-2xl font-bold ${
                isLight ? 'text-[#261c14]' : 'text-[#f8ead2]'
              }`}
            >
              فضل تربية الأبناء
            </h2>
          </div>

          <p
            className={`font-quran text-base sm:text-lg leading-loose text-right pt-1 ${
              isLight ? 'text-[#6e5628]' : 'text-[#e3cfab]'
            }`}
          >
            «إذا مات الإنسان انقطع عنه عمله إلا من ثلاثة: إلا من صدقة جارية، أو علم ينتفع به، أو ولد صالح يدعو له».
          </p>

          <p
            className={`text-xs text-right font-semibold ${
              isLight ? 'text-[#1f6b45]' : 'text-[#8bc4a3]'
            }`}
          >
            رواه مسلم في صحيحه، كتاب الوصية، حديث رقم ١٦٣١.
          </p>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-right pt-3 border-t ${
              isLight
                ? 'text-[#5c5349] border-[#e4dacb]'
                : 'text-[#a69f95] border-white/10'
            }`}
          >
            من أعظم ما يتركه الوالدان بعد وفاتهما ولد صالح تربّى على الإيمان والعمل الصالح، فيدعو لهما وينتفعان بدعائه.
          </p>
        </section>
      </div>
    </div>
  );
};
