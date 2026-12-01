import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Trophy,
  Clock,
  RotateCcw,
  Users,
  CheckCircle2,
  XCircle,
  Copy,
  BookOpen,
  SlidersHorizontal,
  Plus,
  Play,
  Crown,
  ShieldAlert,
  ArrowRight,
  ChevronLeft,
  Lock,
  Globe,
  Share2,
  LogOut,
  ShieldCheck
} from 'lucide-react';
import {
  QUIZ_CATEGORIES_META,
  ALL_DATABASE_QUESTIONS,
  buildDeduplicatedQuizQuestions,
  buildSmartRoundForUser,
  getOrCreateUserId,
  inspectUserRepetitionStats,
  recordQuestionsShownToUser,
  recordUserAnswerResult,
  clearUserSeenForCategory,
  getShuffledOptionsForSession,
  getCategoryTitle,
  getDifficultyTitle,
  loadLeaderboardEntries,
  upsertLeaderboardScore,
  getCurrentWeekKey,
  getCurrentMonthKey,
  getRankTitle,
  areQuestionsSemanticallySimilar,
  mapImportedRecordToQuizQuestion
} from '../data/quizData';
import { IMPORTED_404_QUESTIONS_DB, ImportedQuestionRecord } from '../data/importedQuestionBank404';
import { NEW_100_QUESTIONS_DB } from '../data/new100Questions';
import { NEW_200_QUESTIONS_DB } from '../data/new200Questions';
import { SMART_200_QUIZ_QUESTIONS_DB } from '../data/smart200QuizQuestions';
import { QuizQuestion, Theme } from '../types';
import { sounds } from '../utils/audio';

interface QuizViewProps {
  theme?: Theme;
  onBack?: () => void;
}

interface CustomRoom {
  id: string;
  code: string;
  name: string;
  hostId: string;
  hostName: string;
  category: string;
  difficulty: string;
  count: number;
  seconds: number;
  maxPlayers: number;
  isPrivate: boolean;
  password?: string;
  status: 'lobby' | 'playing' | 'finished' | 'closed';
  questions: QuizQuestion[];
  index: number;
  questionStartedAt: string | null;
  players: Array<{ playerKey: string; name: string; points: number; correct: number }>;
  answers: Record<string, { choiceId: string; correct: boolean; at: number }>;
  createdAt: string;
}

const CUSTOM_QUESTIONS_STORAGE_KEY = 'nur_quiz_custom_questions_v2';
const ROOMS_STORAGE_KEY = 'nur_quiz_rooms_v2';
const ROOM_CHARS = 'ACDEFGHJKLMNPQRTUVWXY34679';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return code;
}

/**
 * Trims only leading and trailing whitespace while preserving internal spaces
 * (e.g. "  أبو عبد الله  " -> "أبو عبد الله").
 */
function trimOuterSpaces(input: string | null | undefined): string {
  return String(input ?? '').replace(/^\s+|\s+$/g, '');
}

export const QuizView: React.FC<QuizViewProps> = ({ theme = 'dark', onBack }) => {
  const isLight = theme === 'light';

  // Player Name & Independent User ID with direct DOM refs for guaranteed sync
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('nur-player-name') || '';
    } catch {
      return '';
    }
  });

  const mainNameInputRef = useRef<HTMLInputElement | null>(null);
  const modalNameInputRef = useRef<HTMLInputElement | null>(null);
  const roomNameInputRef = useRef<HTMLInputElement | null>(null);

  const handlePlayerNameChange = (val: string) => {
    setPlayerName(val);
    try {
      localStorage.setItem('nur-player-name', trimOuterSpaces(val));
    } catch {
      // ignore
    }
  };

  /**
   * Resolves the current player name reliably from React state, live DOM input refs,
   * or localStorage, trimming only leading and trailing spaces.
   */
  const resolveEnteredPlayerName = (fallbackRoomName?: string): string => {
    const candidates = [
      playerName,
      modalNameInputRef.current?.value,
      mainNameInputRef.current?.value,
      (() => {
        try {
          return localStorage.getItem('nur-player-name');
        } catch {
          return '';
        }
      })(),
      fallbackRoomName,
      roomNameInputRef.current?.value
    ];

    for (const c of candidates) {
      const trimmed = trimOuterSpaces(c);
      if (trimmed.length > 0) {
        return trimmed;
      }
    }
    return '';
  };

  const userId = useMemo(() => getOrCreateUserId(trimOuterSpaces(playerName)), [playerName]);

  // Custom Admin Questions persisted in localStorage
  const [customAdminRecords, setCustomAdminRecords] = useState<ImportedQuestionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_QUESTIONS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Active deduplicated question pool (includes 404 imported + 100 new verified + 8 legacy + custom)
  const activeQuestionPool = useMemo(
    () => buildDeduplicatedQuizQuestions(customAdminRecords),
    [customAdminRecords]
  );

  // Main Mode Tabs: 'group' | 'solo' | 'admin'
  const [activeTab, setActiveTab] = useState<'group' | 'solo' | 'admin'>('solo');

  // Solo Setup State
  const [soloCategory, setSoloCategory] = useState<string>('all');
  const [soloDifficulty, setSoloDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [soloCount, setSoloCount] = useState<number>(10);
  const [soloError, setSoloError] = useState<string>('');
  const [exhaustionAlert, setExhaustionAlert] = useState<{
    open: boolean;
    availableCount: number;
    blockedCount: number;
    poolCount: number;
    suggestedCategories: Array<{ id: string; title: string; availableCount: number }>;
  } | null>(null);

  // Active Solo Session State
  const [soloSession, setSoloSession] = useState<{
    questions: QuizQuestion[];
    index: number;
    score: number;
    correct: number;
    pickedOptionId: string | null;
    timeLeft: number;
    done: boolean;
    sessionId: string;
    blocked: number;
  } | null>(null);

  // Repetition Inspector State (computed lazily when needed)
  const [repRevision, setRepRevision] = useState<number>(0);
  const repStats = useMemo(
    () =>
      activeTab === 'admin'
        ? inspectUserRepetitionStats(userId, activeQuestionPool)
        : {
            totalPool: activeQuestionPool.length,
            blockedNow: 0,
            available: activeQuestionPool.length,
            expired: 0,
            recent: [],
            readOk: true
          },
    [activeTab, userId, activeQuestionPool, repRevision]
  );

  // Live preview of available questions for the current Solo filter
  const soloFilterStats = useMemo(
    () =>
      buildSmartRoundForUser({
        userId,
        allQuestions: activeQuestionPool,
        category: soloCategory,
        difficulty: soloDifficulty,
        requestedCount: soloCount
      }),
    [userId, activeQuestionPool, soloCategory, soloDifficulty, soloCount, repRevision]
  );

  // Leaderboard State
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'all' | 'week' | 'month'>('all');
  const [leaderboardRows, setLeaderboardRows] = useState(() => loadLeaderboardEntries());

  const rankedLeaderboard = useMemo(() => {
    const wk = getCurrentWeekKey();
    const mk = getCurrentMonthKey();

    return leaderboardRows
      .map((row) => {
        const pts =
          leaderboardPeriod === 'week'
            ? row.weekKey === wk
              ? row.weekPoints
              : 0
            : leaderboardPeriod === 'month'
            ? row.monthKey === mk
              ? row.monthPoints
              : 0
            : row.total;
        return { ...row, points: pts };
      })
      .filter((r) => r.points > 0)
      .sort(
        (a, b) =>
          b.points - a.points ||
          String(a.updatedAt || '').localeCompare(String(b.updatedAt || ''))
      )
      .map((r, idx) => ({
        ...r,
        rank: idx + 1,
        title: getRankTitle(idx + 1)
      }));
  }, [leaderboardRows, leaderboardPeriod]);

  const currentUserRankRow = useMemo(() => {
    const cleanCurrentName = trimOuterSpaces(playerName);
    const byId = rankedLeaderboard.find((r) => r.userId === userId);
    if (byId) return byId;
    if (cleanCurrentName) {
      return rankedLeaderboard.find((r) => trimOuterSpaces(r.name) === cleanCurrentName);
    }
    return rankedLeaderboard[0];
  }, [rankedLeaderboard, userId, playerName]);

  // Solo Timer Effect
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!soloSession || soloSession.done || soloSession.pickedOptionId !== null) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setSoloSession((prev) => {
        if (!prev || prev.done || prev.pickedOptionId !== null) return prev;
        if (prev.timeLeft <= 1) {
          sounds.playBeadClick();
          if (prev.index + 1 >= prev.questions.length) {
            return { ...prev, timeLeft: 0, done: true };
          }
          return {
            ...prev,
            index: prev.index + 1,
            pickedOptionId: null,
            timeLeft: 15
          };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [soloSession]);

  // Save Solo Score when round finishes
  const scoredSessionRef = useRef<string | null>(null);
  useEffect(() => {
    if (!soloSession || !soloSession.done) return;
    if (scoredSessionRef.current === soloSession.sessionId) return;
    scoredSessionRef.current = soloSession.sessionId;

    const cleanName = resolveEnteredPlayerName() || 'لاعب';
    const updated = upsertLeaderboardScore({
      userId,
      name: cleanName,
      points: soloSession.score,
      correct: soloSession.correct,
      total: soloSession.questions.length,
      sessionId: soloSession.sessionId,
      source: 'solo'
    });
    setLeaderboardRows(updated);
    setRepRevision((r) => r + 1);
  }, [soloSession, userId, playerName]);

  // Start Solo Round
  const handleStartSoloRound = (overrideCategory?: string, allowPartial?: boolean) => {
    const targetCat = overrideCategory ?? soloCategory;
    if (overrideCategory) {
      setSoloCategory(overrideCategory);
    }
    setSoloError('');
    setExhaustionAlert(null);

    const selection = buildSmartRoundForUser({
      userId,
      allQuestions: activeQuestionPool,
      category: targetCat,
      difficulty: soloDifficulty,
      requestedCount: soloCount
    });

    if (selection.status === 'empty_filter') {
      setSoloError('لا توجد أسئلة في هذا التصنيف بهذا المستوى. اختر تصنيفًا أو مستوى آخر.');
      return;
    }

    if (
      selection.status === 'exhausted' ||
      (!allowPartial &&
        selection.availableCount < Math.min(soloCount, selection.poolCount) &&
        selection.availableCount === 0)
    ) {
      setExhaustionAlert({
        open: true,
        availableCount: selection.availableCount,
        blockedCount: selection.blockedCount,
        poolCount: selection.poolCount,
        suggestedCategories: selection.suggestedCategories
      });
      return;
    }

    if (!allowPartial && selection.availableCount < soloCount && selection.blockedCount > 0) {
      setExhaustionAlert({
        open: true,
        availableCount: selection.availableCount,
        blockedCount: selection.blockedCount,
        poolCount: selection.poolCount,
        suggestedCategories: selection.suggestedCategories
      });
      return;
    }

    const sessionId = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    recordQuestionsShownToUser(userId, selection.questions, sessionId, 'solo');
    setRepRevision((r) => r + 1);

    setSoloSession({
      questions: selection.questions,
      index: 0,
      score: 0,
      correct: 0,
      pickedOptionId: null,
      timeLeft: 15,
      done: false,
      sessionId,
      blocked: selection.blockedCount
    });
  };

  const handlePickSoloOption = (optionId: string, isCorrect: boolean, qid: string) => {
    if (!soloSession || soloSession.pickedOptionId !== null) return;
    if (isCorrect) {
      sounds.playCelebrationChime();
    } else {
      sounds.playBeadClick();
    }
    recordUserAnswerResult(userId, qid, isCorrect);
    setSoloSession((prev) => {
      if (!prev || prev.pickedOptionId !== null) return prev;
      return {
        ...prev,
        pickedOptionId: optionId,
        score: prev.score + (isCorrect ? 100 : 0),
        correct: prev.correct + (isCorrect ? 1 : 0)
      };
    });
    setRepRevision((r) => r + 1);
  };

  const handleNextSoloQuestion = () => {
    setSoloSession((prev) => {
      if (!prev) return null;
      if (prev.index + 1 >= prev.questions.length) {
        return { ...prev, done: true };
      }
      return {
        ...prev,
        index: prev.index + 1,
        pickedOptionId: null,
        timeLeft: 15
      };
    });
  };

  // ============================================================================
  // Group Rooms State & Handlers
  // ============================================================================
  const [rooms, setRooms] = useState<CustomRoom[]>(() => {
    try {
      const raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveRooms = (next: CustomRoom[]) => {
    setRooms(next);
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(next.slice(0, 30)));
    } catch {
      // ignore
    }
  };

  const [createRoomModalOpen, setCreateRoomModalOpen] = useState(false);
  const [roomForm, setRoomForm] = useState({
    name: '',
    category: 'all',
    difficulty: 'medium',
    count: 10,
    seconds: 15,
    maxPlayers: 8,
    isPrivate: false,
    password: ''
  });
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinPasswordInput] = useState('');
  const [roomError, setRoomError] = useState('');
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [roomTimeLeft, setRoomTimeLeft] = useState<number>(15);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.code === activeRoomCode) || null,
    [rooms, activeRoomCode]
  );

  // Room Question Countdown
  useEffect(() => {
    if (!activeRoom || activeRoom.status !== 'playing') return;
    setRoomTimeLeft(activeRoom.seconds || 15);

    const interval = setInterval(() => {
      setRoomTimeLeft((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeRoom?.code, activeRoom?.status, activeRoom?.index, activeRoom?.seconds]);

  const handleCreateRoom = () => {
    setRoomError('');

    // Resolve player name from state, live DOM input refs, localStorage, or room name fallback
    const cleanName = resolveEnteredPlayerName(roomForm.name);
    if (!cleanName) {
      setRoomError('اكتب اسمك أولًا في خانة الاسم.');
      return;
    }

    // Sync resolved name back to state and localStorage so it stays consistent everywhere
    if (trimOuterSpaces(playerName) !== cleanName) {
      handlePlayerNameChange(cleanName);
    }

    const cleanPassword = trimOuterSpaces(roomForm.password);
    if (roomForm.isPrivate && cleanPassword.length < 4) {
      setRoomError('كلمة مرور الغرفة الخاصة يجب أن تكون ٤ أحرف على الأقل.');
      return;
    }

    const effectiveUserId = getOrCreateUserId(cleanName);

    const selection = buildSmartRoundForUser({
      userId: effectiveUserId,
      allQuestions: activeQuestionPool,
      category: roomForm.category,
      difficulty: roomForm.difficulty,
      requestedCount: roomForm.count
    });

    const roomQuestions =
      selection.questions.length >= 3
        ? selection.questions
        : activeQuestionPool
            .filter(
              (q) =>
                (roomForm.category === 'all' || q.category === roomForm.category) &&
                (roomForm.difficulty === 'all' || (q.difficulty || 'medium') === roomForm.difficulty)
            )
            .slice(0, roomForm.count);

    if (roomQuestions.length < 3) {
      setRoomError(
        'الأسئلة المتاحة في هذه الفئة/الصعوبة أقل من ثلاثة. اختر فئة أخرى أو مستوى صعوبة آخر.'
      );
      return;
    }

    const cleanRoomTitle =
      trimOuterSpaces(roomForm.name || roomNameInputRef.current?.value) ||
      `غرفة ${cleanName}`;

    const code = generateRoomCode();
    const newRoom: CustomRoom = {
      id: code,
      code,
      name: cleanRoomTitle,
      hostId: effectiveUserId,
      hostName: cleanName,
      category: roomForm.category,
      difficulty: roomForm.difficulty,
      count: roomQuestions.length,
      seconds: roomForm.seconds,
      maxPlayers: roomForm.maxPlayers,
      isPrivate: roomForm.isPrivate,
      password: cleanPassword,
      status: 'lobby',
      questions: roomQuestions,
      index: 0,
      questionStartedAt: null,
      players: [{ playerKey: effectiveUserId, name: cleanName, points: 0, correct: 0 }],
      answers: {},
      createdAt: new Date().toISOString()
    };

    saveRooms([newRoom, ...rooms]);
    setCreateRoomModalOpen(false);
    setActiveRoomCode(code);
  };

  const handleJoinRoomByCode = (codeToJoin: string) => {
    setRoomError('');
    const cleanName = resolveEnteredPlayerName();
    if (!cleanName) {
      setRoomError('اكتب اسمك أولًا في خانة الاسم.');
      return;
    }
    if (trimOuterSpaces(playerName) !== cleanName) {
      handlePlayerNameChange(cleanName);
    }

    const cleanCode = trimOuterSpaces(codeToJoin).toUpperCase();
    if (cleanCode.length !== 6) {
      setRoomError('رمز الغرفة مكوّن من ستة أحرف وأرقام.');
      return;
    }
    const target = rooms.find((r) => r.code === cleanCode);
    if (!target) {
      setRoomError('لم يتم العثور على غرفة بهذا الرمز. تأكد من الرمز أو أنشئ غرفة جديدة.');
      return;
    }
    if (
      target.isPrivate &&
      target.password &&
      target.password !== trimOuterSpaces(joinPasswordInput)
    ) {
      setRoomError('هذه الغرفة خاصة — أدخل كلمة المرور الصحيحة.');
      return;
    }

    const effectiveUserId = getOrCreateUserId(cleanName);
    const exists = target.players.some((p) => p.playerKey === effectiveUserId);
    if (!exists) {
      const updatedRoom: CustomRoom = {
        ...target,
        players: [
          ...target.players,
          { playerKey: effectiveUserId, name: cleanName, points: 0, correct: 0 }
        ]
      };
      saveRooms(rooms.map((r) => (r.code === cleanCode ? updatedRoom : r)));
    }
    setActiveRoomCode(cleanCode);
  };

  const handleStartRoomMatch = () => {
    if (!activeRoom) return;
    recordQuestionsShownToUser(userId, activeRoom.questions, `room-${activeRoom.code}`, 'room');
    setRepRevision((r) => r + 1);
    const updated: CustomRoom = {
      ...activeRoom,
      status: 'playing',
      index: 0,
      questionStartedAt: new Date().toISOString()
    };
    saveRooms(rooms.map((r) => (r.code === activeRoom.code ? updated : r)));
  };

  const handleAnswerInRoom = (optionId: string, isCorrect: boolean, qid: string) => {
    if (!activeRoom || activeRoom.status !== 'playing') return;
    const ansKey = `${activeRoom.index}:${userId}`;
    if (activeRoom.answers[ansKey]) return;

    if (isCorrect) {
      sounds.playCelebrationChime();
    } else {
      sounds.playBeadClick();
    }

    recordUserAnswerResult(userId, qid, isCorrect);
    setRepRevision((r) => r + 1);

    const updatedPlayers = activeRoom.players.map((p) =>
      p.playerKey === userId
        ? {
            ...p,
            points: p.points + (isCorrect ? 100 : 0),
            correct: p.correct + (isCorrect ? 1 : 0)
          }
        : p
    );

    const updated: CustomRoom = {
      ...activeRoom,
      players: updatedPlayers,
      answers: {
        ...activeRoom.answers,
        [ansKey]: { choiceId: optionId, correct: isCorrect, at: Date.now() }
      }
    };
    saveRooms(rooms.map((r) => (r.code === activeRoom.code ? updated : r)));
  };

  const handleNextRoomQuestion = () => {
    if (!activeRoom) return;
    if (activeRoom.index + 1 >= activeRoom.questions.length) {
      const me = activeRoom.players.find((p) => p.playerKey === userId) || activeRoom.players[0];
      if (me) {
        const nextLb = upsertLeaderboardScore({
          userId,
          name: me.name || resolveEnteredPlayerName() || 'لاعب',
          points: me.points,
          correct: me.correct,
          total: activeRoom.questions.length,
          sessionId: `room-${activeRoom.code}`,
          source: 'room'
        });
        setLeaderboardRows(nextLb);
      }
      const updated: CustomRoom = { ...activeRoom, status: 'finished' };
      saveRooms(rooms.map((r) => (r.code === activeRoom.code ? updated : r)));
    } else {
      const updated: CustomRoom = {
        ...activeRoom,
        index: activeRoom.index + 1,
        questionStartedAt: new Date().toISOString()
      };
      saveRooms(rooms.map((r) => (r.code === activeRoom.code ? updated : r)));
    }
  };

  // ============================================================================
  // Question Management (Admin Tab) State & Handlers
  // ============================================================================
  const [newQForm, setNewQForm] = useState({
    cat: 'general',
    diff: 'medium' as 'easy' | 'medium' | 'hard',
    q: '',
    options: ['', '', '', ''],
    a: 0,
    explain: '',
    ref: ''
  });
  const [adminMessage, setAdminMessage] = useState<{ text: string; isError?: boolean } | null>(
    null
  );
  const [adminFilterMode, setAdminFilterMode] = useState<
    'smart_200' | 'new_200' | 'new_100' | 'all_admin'
  >('smart_200');
  const [visibleAdminCount, setVisibleAdminCount] = useState<number>(40);

  const adminAddedQuestionsList = useMemo(() => {
    const originalAdmin151 = IMPORTED_404_QUESTIONS_DB.filter(
      (q) => q.audience === 'adults' || q.audience === 'quiz'
    ).slice(0, 151);

    if (adminFilterMode === 'smart_200') {
      return [...customAdminRecords, ...SMART_200_QUIZ_QUESTIONS_DB];
    }
    if (adminFilterMode === 'new_200') {
      return [...customAdminRecords, ...NEW_200_QUESTIONS_DB];
    }
    if (adminFilterMode === 'new_100') {
      return [...customAdminRecords, ...NEW_100_QUESTIONS_DB];
    }
    return [
      ...customAdminRecords,
      ...SMART_200_QUIZ_QUESTIONS_DB,
      ...NEW_200_QUESTIONS_DB,
      ...NEW_100_QUESTIONS_DB,
      ...originalAdmin151
    ];
  }, [customAdminRecords, adminFilterMode]);

  const handleSaveCustomQuestion = () => {
    if (!trimOuterSpaces(newQForm.q) || newQForm.options.some((o) => !trimOuterSpaces(o))) {
      setAdminMessage({ text: 'اكمل نص السؤال والخيارات الأربعة.', isError: true });
      return;
    }

    const candidateRecord: ImportedQuestionRecord = {
      id: `custom-${Date.now()}`,
      qid: `custom-${Date.now()}`,
      category: newQForm.cat,
      difficulty: newQForm.diff,
      audience: 'adults',
      text: trimOuterSpaces(newQForm.q),
      options: newQForm.options.map((o) => trimOuterSpaces(o)),
      answer: newQForm.a,
      explain: trimOuterSpaces(newQForm.explain) || 'إجابة موثقة من المشرف.',
      source: trimOuterSpaces(newQForm.ref) || 'إضافة المشرف',
      status: 'approved',
      createdAt: new Date().toISOString()
    };

    const candidateMapped = mapImportedRecordToQuizQuestion(candidateRecord);
    const duplicateFound = activeQuestionPool.find((existing) =>
      areQuestionsSemanticallySimilar(existing, candidateMapped)
    );

    if (duplicateFound) {
      setAdminMessage({
        text: `تنبيه منع التكرار: هذا السؤال موجود مسبقاً أو مطابق بالمعنى للسؤال: «${duplicateFound.question}»`,
        isError: true
      });
      return;
    }

    const updatedCustom = [candidateRecord, ...customAdminRecords];
    setCustomAdminRecords(updatedCustom);
    try {
      localStorage.setItem(CUSTOM_QUESTIONS_STORAGE_KEY, JSON.stringify(updatedCustom));
    } catch {
      // ignore
    }

    setAdminMessage({
      text: 'أُضيف السؤال بنجاح إلى بنك الأسئلة بعد اجتياز فحص عدم التكرار، وتم ضمّه إلى التحدي الفردي والمسابقات.'
    });
    setNewQForm({
      cat: newQForm.cat,
      diff: newQForm.diff,
      q: '',
      options: ['', '', '', ''],
      a: 0,
      explain: '',
      ref: ''
    });
    setRepRevision((r) => r + 1);
  };

  const currentSoloQ =
    soloSession && !soloSession.done ? soloSession.questions[soloSession.index] : null;
  const currentSoloOptions = useMemo(() => {
    if (!currentSoloQ || !soloSession) return [];
    return getShuffledOptionsForSession(currentSoloQ, soloSession.sessionId);
  }, [currentSoloQ, soloSession?.sessionId]);

  const publicWaitingRooms = useMemo(
    () => rooms.filter((r) => !r.isPrivate && r.status === 'lobby'),
    [rooms]
  );

  // ============================================================================
  // Theme-Aware Design Tokens (Light vs Dark Mode)
  // ============================================================================
  const cardSurface = isLight
    ? 'bg-[#fdfcf8] border-[#e2d8c7] shadow-sm text-stone-900'
    : 'bg-[#161b18] border-white/[0.08] shadow-xl text-[#f2eee6]';

  const subCardSurface = isLight
    ? 'bg-[#f8f5ed] border-stone-200/80 text-stone-800'
    : 'bg-white/[0.03] border-white/[0.08] text-[#f2eee6]';

  const inputSurface = isLight
    ? 'bg-[#faf8f2] border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-600'
    : 'bg-white/[0.04] border-white/[0.08] text-[#f2eee6] placeholder:text-white/35 focus:border-[#559472]/60';

  const selectSurface = isLight
    ? 'bg-[#faf8f2] border-stone-300 text-stone-900 focus:border-emerald-600'
    : 'bg-[#1a201d] border-white/[0.08] text-[#f2eee6] focus:border-[#559472]/50';

  const headingText = isLight ? 'text-stone-900' : 'text-[#f8ead2]';
  const sectionTitleText = isLight ? 'text-stone-900' : 'text-[#f4e6d3]';
  const mutedText = isLight ? 'text-stone-500' : 'text-white/45';
  const subtleText = isLight ? 'text-stone-600' : 'text-white/55';
  const accentGreenText = isLight ? 'text-emerald-700' : 'text-[#6ca888]';
  const accentGoldText = isLight ? 'text-amber-800' : 'text-[#d4b483]';

  return (
    <div
      className={`min-h-screen pb-28 pt-2 px-1 transition-colors duration-300 ${
        isLight ? 'bg-transparent text-stone-900' : 'bg-transparent text-[#f2e6d8]'
      }`}
      dir="rtl"
    >
      {/* Top Page Header */}
      <div
        className={`flex items-center justify-between gap-3 pb-4 mb-4 border-b ${
          isLight ? 'border-amber-900/15' : 'border-white/[0.08]'
        }`}
      >
        {onBack && (
          <button
            type="button"
            onClick={() => {
              if (soloSession) {
                setSoloSession(null);
              } else if (activeRoomCode) {
                setActiveRoomCode(null);
              } else {
                onBack();
              }
            }}
            aria-label="رجوع"
            className={`w-11 h-11 rounded-full border flex items-center justify-center transition cursor-pointer shrink-0 ${
              isLight
                ? 'bg-white hover:bg-emerald-50 border-stone-300 text-amber-900 shadow-xs'
                : 'bg-white/[0.04] hover:bg-[#1e5237]/25 border-[#559472]/35 text-[#d4b483]'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        )}

        <div className="flex-1 text-right">
          <h1 className={`font-display text-2xl sm:text-[26px] font-bold leading-tight ${headingText}`}>
            المسابقات الدينية
          </h1>
          <p className={`text-[12px] mt-0.5 ${mutedText}`}>
            أسئلة موثّقة بمرجع وشرح لكل إجابة
          </p>
        </div>
      </div>

      {/* =====================================================================
          1. ACTIVE GROUP ROOM VIEW (Lobby / Playing / Finished)
         ===================================================================== */}
      {activeRoom ? (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveRoomCode(null)}
              className={`text-[11.5px] flex items-center gap-1 cursor-pointer ${
                isLight ? 'text-stone-600 hover:text-stone-900' : 'text-white/50 hover:text-white'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج من الغرفة</span>
            </button>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <span className={`text-[10.5px] ${mutedText}`}>
                {getCategoryTitle(activeRoom.category)} · {getDifficultyTitle(activeRoom.difficulty)}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeRoom.code);
                  setCopiedType('code');
                  setTimeout(() => setCopiedType(null), 1800);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-[#1e5237]/30 border-[#559472]/45 text-[#d8f3e5]'
                }`}
              >
                <Copy className={`w-3 h-3 ${accentGreenText}`} />
                <span data-no-dom-translate="true" className="tracking-wider font-mono">
                  {activeRoom.code}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  setCopiedType('link');
                  setTimeout(() => setCopiedType(null), 1800);
                }}
                aria-label="نسخ رابط الدعوة"
                className={`p-1.5 rounded-full border cursor-pointer ${
                  isLight
                    ? 'bg-white border-stone-300 text-amber-800'
                    : 'bg-white/[0.04] border-white/10 text-[#d4b483]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {copiedType && (
            <p className={`text-[11px] text-center font-semibold ${accentGreenText}`}>
              {copiedType === 'code' ? 'تم نسخ رمز الغرفة بنجاح' : 'تم نسخ رابط الدعوة'}
            </p>
          )}

          {activeRoom.status === 'lobby' && (
            <div className="space-y-3">
              <div
                className={`rounded-[24px] border p-6 text-center relative overflow-hidden ${cardSurface}`}
              >
                <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 h-48 bg-[#3d7259]/10 blur-3xl rounded-full pointer-events-none" />
                <p className={`relative text-[11px] ${mutedText}`}>غرفة المسابقة</p>
                <p className={`relative font-display text-lg mt-1 font-bold ${headingText}`}>
                  {activeRoom.name}
                </p>
                <p
                  data-no-dom-translate="true"
                  className={`relative font-mono text-3xl sm:text-4xl tracking-[0.28em] mt-2 font-bold ${accentGoldText}`}
                >
                  {activeRoom.code}
                </p>
                <p className={`relative text-[11.5px] mt-2 ${subtleText}`}>
                  شارك الرمز مع أصدقائك لينضموا، أو ابدأ الجولة الآن.
                </p>
                <div className={`relative flex items-center justify-center gap-3 mt-3 text-[11px] ${mutedText}`}>
                  <span className="flex items-center gap-1">
                    <Clock className={`w-3 h-3 ${accentGreenText}`} />
                    {activeRoom.seconds} ثانية/سؤال
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className={`w-3 h-3 ${accentGreenText}`} />
                    {activeRoom.players.length}/{activeRoom.maxPlayers}
                  </span>
                  <span>{activeRoom.questions.length} أسئلة</span>
                </div>
              </div>

              <div className={`rounded-[22px] border p-4 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2.5">
                  <Users className={`w-4 h-4 ${accentGreenText}`} />
                  <p className={`text-sm font-bold ${headingText}`}>
                    اللاعبون ({activeRoom.players.length})
                  </p>
                </div>
                <div className="space-y-1.5">
                  {activeRoom.players.map((p) => (
                    <div
                      key={p.playerKey}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] border ${
                        p.playerKey === userId || p.playerKey === activeRoom.hostId
                          ? isLight
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold'
                            : 'bg-[#1e5237]/25 border-[#559472]/40 text-white/90'
                          : subCardSurface
                      }`}
                    >
                      <span>{p.name}</span>
                      {p.playerKey === activeRoom.hostId && (
                        <span className={`text-[10.5px] flex items-center gap-1 font-bold ${accentGoldText}`}>
                          <Crown className="w-3 h-3" /> المضيف
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleStartRoomMatch}
                  className="mt-4 w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>ابدأ المسابقة الآن</span>
                </button>
                <p className={`text-[10.5px] mt-2 text-center ${mutedText}`}>
                  تُستبعد تلقائياً الأسئلة التي عُرضت خلال آخر ٧ أيام لضمان عدم التكرار.
                </p>
              </div>
            </div>
          )}

          {activeRoom.status === 'playing' && activeRoom.questions[activeRoom.index] && (() => {
            const rq = activeRoom.questions[activeRoom.index];
            const rOptions = getShuffledOptionsForSession(
              rq,
              `${activeRoom.code}:${activeRoom.index}`
            );
            const myAnswer = activeRoom.answers[`${activeRoom.index}:${userId}`];
            const isAnswered = !!myAnswer || roomTimeLeft <= 0;

            return (
              <div className="space-y-3">
                <div className={`flex items-center justify-between text-xs ${subtleText}`}>
                  <span>
                    سؤال {activeRoom.index + 1} من {activeRoom.questions.length}
                  </span>
                  <span
                    className={`flex items-center gap-1 font-mono font-bold ${
                      roomTimeLeft <= 5 ? 'text-[#ef5350]' : accentGreenText
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span data-no-dom-translate="true">
                      {roomTimeLeft <= 0 ? 'انتهى الوقت' : `${roomTimeLeft}s`}
                    </span>
                  </span>
                </div>

                <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-stone-200' : 'bg-white/10'}`}>
                  <div
                    className="h-full bg-gradient-to-r from-[#b59657] to-[#559472] transition-all duration-300"
                    style={{
                      width: `${((activeRoom.index + 1) / activeRoom.questions.length) * 100}%`
                    }}
                  />
                </div>

                <div className={`rounded-[24px] border p-5 space-y-4 ${cardSurface}`}>
                  <p className={`text-[11px] font-semibold ${accentGreenText}`}>
                    {getCategoryTitle(rq.category)} · {getDifficultyTitle(rq.difficulty)}
                  </p>
                  <p className={`font-display text-lg sm:text-xl leading-relaxed font-bold ${headingText}`}>
                    {rq.question}
                  </p>

                  <div className="space-y-2">
                    {rOptions.map((opt) => {
                      const pickedThis = myAnswer?.choiceId === opt.id;
                      let cls = isLight
                        ? 'bg-stone-50 hover:bg-amber-50/70 border-stone-200 text-stone-900'
                        : 'bg-white/[0.04] hover:bg-white/[0.07] border-white/10 text-[#f2e6d8]';

                      if (isAnswered) {
                        if (opt.correct) {
                          cls = isLight
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                            : 'bg-[#1e5237]/40 border-[#6ca888] text-[#d8f3e5] font-bold';
                        } else if (pickedThis) {
                          cls = isLight
                            ? 'bg-rose-50 border-rose-400 text-rose-950'
                            : 'bg-[#c62828]/25 border-[#ef5350] text-[#ffd0c7]';
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleAnswerInRoom(opt.id, opt.correct, rq.id)}
                          className={`w-full text-right px-4 py-3 rounded-xl border text-[13.5px] flex items-center justify-between gap-2 transition cursor-pointer ${cls}`}
                        >
                          <span>{opt.text}</span>
                          {isAnswered && opt.correct && (
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${accentGreenText}`} />
                          )}
                          {isAnswered && pickedThis && !opt.correct && (
                            <XCircle className="w-4 h-4 text-[#ef5350] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`pt-3 border-t space-y-2 ${
                        isLight ? 'border-stone-200' : 'border-white/10'
                      }`}
                    >
                      {rq.explanation && (
                        <p className={`text-[12px] leading-relaxed ${subtleText}`}>
                          {rq.explanation}
                        </p>
                      )}
                      {rq.source && (
                        <p className={`text-[11.5px] flex items-center gap-1.5 font-semibold ${accentGreenText}`}>
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>المرجع: {rq.source}</span>
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleNextRoomQuestion}
                        className="mt-2 w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold cursor-pointer"
                      >
                        {activeRoom.index + 1 >= activeRoom.questions.length
                          ? 'عرض النتيجة النهائية للغرفة'
                          : 'السؤال التالي'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {activeRoom.status === 'finished' && (
            <div className={`rounded-[24px] border p-6 text-center space-y-4 ${cardSurface}`}>
              <div
                className={`w-16 h-16 mx-auto rounded-full border flex items-center justify-center text-3xl ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-400'
                    : 'bg-[#1e5237]/30 border-[#6ca888]/50'
                }`}
              >
                🏆
              </div>
              <h2 className={`font-display text-2xl font-bold ${headingText}`}>
                انتهت منافسة الغرفة
              </h2>
              <div className="space-y-2 text-right">
                {[...activeRoom.players]
                  .sort((a, b) => b.points - a.points)
                  .map((p, idx) => (
                    <div
                      key={p.playerKey}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-xl border ${subCardSurface}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full border text-xs font-bold flex items-center justify-center ${
                            isLight
                              ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                              : 'bg-[#1e5237]/40 border-[#6ca888]/40 text-[#d8f3e5]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className={`text-sm font-bold ${headingText}`}>{p.name}</span>
                        <span className={`text-[11px] ${mutedText}`}>
                          ({p.correct} إجابة صحيحة)
                        </span>
                      </div>
                      <span className={`font-mono font-bold ${accentGoldText}`}>
                        {p.points} نقطة
                      </span>
                    </div>
                  ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveRoomCode(null)}
                className="w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold cursor-pointer"
              >
                العودة إلى المسابقات
              </button>
            </div>
          )}
        </div>
      ) : soloSession ? (
        /* =====================================================================
           2. ACTIVE SOLO ROUND VIEW (Playing / Completed)
           ===================================================================== */
        <div className="max-w-2xl mx-auto">
          {!soloSession.done && currentSoloQ ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => setSoloSession(null)}
                  className={`text-[11.5px] flex items-center gap-1 cursor-pointer ${
                    isLight ? 'text-stone-600 hover:text-stone-900' : 'text-white/45 hover:text-white'
                  }`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>خروج</span>
                </button>

                <div className={`flex items-center gap-3 text-[11.5px] ${subtleText}`}>
                  <span className="tabular-nums">
                    سؤال {soloSession.index + 1} / {soloSession.questions.length}
                  </span>
                  <span
                    className={`flex items-center gap-1 font-mono font-bold ${
                      soloSession.timeLeft <= 5 ? 'text-[#ef5350]' : accentGoldText
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span data-no-dom-translate="true">{soloSession.timeLeft}s</span>
                  </span>
                  <span className={`font-bold tabular-nums ${accentGreenText}`}>
                    {soloSession.score} نقطة
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div
                className={`h-1.5 rounded-full overflow-hidden mb-3.5 ${
                  isLight ? 'bg-stone-200' : 'bg-white/10'
                }`}
              >
                <div
                  className="h-full bg-gradient-to-r from-[#b59657] via-[#6ca888] to-[#3d7259] transition-all duration-300"
                  style={{
                    width: `${
                      ((soloSession.index + 1) / soloSession.questions.length) * 100
                    }%`
                  }}
                />
              </div>

              {/* Question Card */}
              <div className={`rounded-[24px] border p-5 ${cardSurface}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className={`text-[11.5px] font-semibold ${accentGreenText}`}>
                    {getCategoryTitle(currentSoloQ.category)} ·{' '}
                    {getDifficultyTitle(currentSoloQ.difficulty)}
                  </p>
                  <span className={`text-[10.5px] ${mutedText}`}>
                    ممنوع التكرار · جولة محمية
                  </span>
                </div>

                <p className={`font-display text-xl leading-relaxed mb-5 font-bold ${headingText}`}>
                  {currentSoloQ.question}
                </p>

                <div className="space-y-2.5">
                  {currentSoloOptions.map((opt) => {
                    const isAnswered = soloSession.pickedOptionId !== null;
                    const isPicked = soloSession.pickedOptionId === opt.id;

                    let optionStyle = isLight
                      ? 'bg-stone-50 hover:bg-amber-50/70 border-stone-200 text-stone-900'
                      : 'bg-white/[0.04] hover:bg-white/[0.07] border-white/10 text-[#f2e6d8]';

                    if (isAnswered) {
                      if (opt.correct) {
                        optionStyle = isLight
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold shadow-xs'
                          : 'bg-[#1e5237]/40 border-[#6ca888] text-[#d8f3e5] font-bold shadow-[0_0_15px_rgba(108,168,136,0.15)]';
                      } else if (isPicked) {
                        optionStyle = isLight
                          ? 'bg-rose-50 border-rose-400 text-rose-950 font-semibold'
                          : 'bg-[#c62828]/25 border-[#ef5350] text-[#ffd0c7]';
                      } else {
                        optionStyle = isLight
                          ? 'bg-stone-100/60 border-stone-200 text-stone-400'
                          : 'bg-white/[0.02] border-white/[0.06] text-white/45';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isAnswered}
                        onClick={() =>
                          handlePickSoloOption(opt.id, opt.correct, currentSoloQ.id)
                        }
                        className={`w-full text-right px-4 py-3.5 rounded-xl border text-[13.5px] flex items-center justify-between gap-2 transition cursor-pointer ${optionStyle}`}
                      >
                        <span>{opt.text}</span>
                        {isAnswered && opt.correct && (
                          <CheckCircle2 className={`w-4 h-4 shrink-0 ${accentGreenText}`} />
                        )}
                        {isAnswered && isPicked && !opt.correct && (
                          <XCircle className="w-4 h-4 text-[#ef5350] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {soloSession.pickedOptionId !== null && (
                  <div
                    className={`mt-4 pt-4 border-t animate-fade-in ${
                      isLight ? 'border-stone-200' : 'border-white/10'
                    }`}
                  >
                    {currentSoloQ.explanation && (
                      <p className={`text-[12.5px] leading-relaxed mb-2 ${subtleText}`}>
                        {currentSoloQ.explanation}
                      </p>
                    )}
                    <p
                      className={`text-[11.5px] leading-relaxed flex items-start gap-1.5 font-semibold ${accentGreenText}`}
                    >
                      <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>المرجع: {currentSoloQ.source || 'مصدر شرعي موثق'}</span>
                    </p>

                    <button
                      type="button"
                      onClick={handleNextSoloQuestion}
                      className="mt-3.5 w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold transition cursor-pointer"
                    >
                      {soloSession.index + 1 >= soloSession.questions.length
                        ? 'عرض النتيجة'
                        : 'السؤال التالي'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Solo Round Finished Card */
            <div className={`max-w-md mx-auto rounded-[24px] border p-6 text-center ${cardSurface}`}>
              <div
                className={`w-16 h-16 mx-auto rounded-full border flex items-center justify-center text-3xl mb-4 ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-400'
                    : 'bg-[#1e5237]/30 border-[#6ca888]/50'
                }`}
              >
                🏅
              </div>
              <p className={`font-display text-2xl font-bold ${headingText}`}>
                انتهت السلسلة
              </p>
              <p
                data-no-dom-translate="true"
                className={`text-3xl font-bold mt-2 tabular-nums font-mono ${accentGoldText}`}
              >
                {soloSession.score}
              </p>
              <p className={`text-[12px] mt-1 ${mutedText}`}>
                {soloSession.correct} إجابة صحيحة من {soloSession.questions.length}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className={`rounded-xl border py-2.5 ${subCardSurface}`}>
                  <p
                    data-no-dom-translate="true"
                    className={`text-base font-bold tabular-nums ${accentGreenText}`}
                  >
                    {soloSession.correct}
                  </p>
                  <p className={`text-[10.5px] ${mutedText}`}>صحيحة</p>
                </div>
                <div className={`rounded-xl border py-2.5 ${subCardSurface}`}>
                  <p
                    data-no-dom-translate="true"
                    className={`text-base font-bold tabular-nums ${
                      isLight ? 'text-rose-600' : 'text-[#ffd0c7]'
                    }`}
                  >
                    {soloSession.questions.length - soloSession.correct}
                  </p>
                  <p className={`text-[10.5px] ${mutedText}`}>خاطئة</p>
                </div>
                <div className={`rounded-xl border py-2.5 ${subCardSurface}`}>
                  <p
                    data-no-dom-translate="true"
                    className={`text-base font-bold tabular-nums ${accentGoldText}`}
                  >
                    {Math.round(
                      (soloSession.correct / Math.max(1, soloSession.questions.length)) *
                        100
                    )}
                    %
                  </p>
                  <p className={`text-[10.5px] ${mutedText}`}>النسبة</p>
                </div>
              </div>

              <div className="flex flex-col gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setSoloSession(null);
                    setTimeout(() => handleStartSoloRound(), 0);
                  }}
                  className="w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة المحاولة بأسئلة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSoloSession(null);
                    setActiveTab('solo');
                  }}
                  className={`w-full py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    isLight
                      ? 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-800'
                      : 'bg-white/[0.06] hover:bg-white/[0.1] border-white/10 text-white/75'
                  }`}
                >
                  <span>العودة إلى التصنيفات</span>
                </button>
              </div>

              <p className={`text-[10.5px] mt-3 leading-relaxed ${mutedText}`}>
                لن يُعاد أي سؤال من هذه الجولة إليك قبل مرور ٧ أيام.
              </p>
            </div>
          )}
        </div>
      ) : (
        /* =====================================================================
           3. MAIN QUIZ LOBBY (Player Name + 3 Mode Tabs + Leaderboard)
           ===================================================================== */
        <div className="space-y-4">
          {/* Player Name Input Card */}
          <div className={`rounded-[22px] border p-4 ${cardSurface}`}>
            <label className={`block text-[11.5px] text-right font-medium ${mutedText}`}>
              اسمك في المسابقة
            </label>
            <input
              ref={mainNameInputRef}
              type="text"
              value={playerName}
              onChange={(e) => handlePlayerNameChange(e.target.value)}
              onInput={(e) =>
                handlePlayerNameChange((e.target as HTMLInputElement).value)
              }
              placeholder="مثال: أبو عبد الله"
              className={`mt-1.5 w-full border rounded-xl px-3.5 py-3 text-sm focus:outline-none transition ${inputSurface}`}
            />
          </div>

          {/* 3 Main Mode Tabs: غرفة جماعية | تحدٍّ فردي | إدارة الأسئلة */}
          <div className="flex gap-2">
            {[
              { id: 'group' as const, label: 'غرفة جماعية', icon: Users },
              { id: 'solo' as const, label: 'تحدٍّ فردي', icon: Trophy },
              { id: 'admin' as const, label: 'إدارة الأسئلة', icon: SlidersHorizontal }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-2.5 rounded-xl text-[12px] font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isActive
                      ? isLight
                        ? 'bg-[#3d7259] border-[#325c49] text-white shadow-xs'
                        : 'bg-[#1e382b] border-[#559472]/55 text-[#d8f3e5]'
                      : isLight
                      ? 'bg-[#fdfcf8] border-stone-200 text-stone-700 hover:bg-stone-100 hover:border-stone-300'
                      : 'bg-[#161b18] border-white/[0.08] text-white/60 hover:text-white/85 hover:border-[#559472]/35'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* =================================================================
              TAB A: تحدٍّ فردي (Solo Challenge Setup)
             ================================================================= */}
          {activeTab === 'solo' && (
            <div className={`rounded-[24px] border p-5 space-y-4 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className={`w-4 h-4 ${accentGoldText}`} />
                  <h2 className={`font-display text-lg font-bold ${sectionTitleText}`}>
                    تحدٍّ فردي
                  </h2>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-[#1e5237]/25 border-[#559472]/35 text-[#6ca888]'
                  }`}
                >
                  بنك الأسئلة: {ALL_DATABASE_QUESTIONS.length} سؤالاً
                </span>
              </div>

              {/* الفئة */}
              <div>
                <p className={`text-[11.5px] mb-2 font-medium ${mutedText}`}>الفئة</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUIZ_CATEGORIES_META.map((cat) => {
                    const isSelected = soloCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSoloCategory(cat.id);
                          setExhaustionAlert(null);
                          setSoloError('');
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition cursor-pointer ${
                          isSelected
                            ? cat.id === 'all'
                              ? isLight
                                ? 'bg-amber-100 border-amber-500 text-amber-950 font-bold'
                                : 'bg-[#d4b483]/20 border-[#d4b483]/55 text-[#f3e3c3]'
                              : isLight
                              ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                              : 'bg-[#1e5237]/35 border-[#6ca888]/60 text-[#d8f3e5]'
                            : isLight
                            ? 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200/70'
                            : 'bg-white/[0.03] border-white/10 text-white/55 hover:text-white/80'
                        }`}
                      >
                        {cat.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* الصعوبة */}
              <div>
                <p className={`text-[11.5px] mb-2 font-medium ${mutedText}`}>الصعوبة</p>
                <div className="flex gap-2">
                  {[
                    { id: 'all' as const, title: 'الكل' },
                    { id: 'easy' as const, title: 'سهل' },
                    { id: 'medium' as const, title: 'متوسط' },
                    { id: 'hard' as const, title: 'صعب' }
                  ].map((d) => {
                    const isSelected = soloDifficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setSoloDifficulty(d.id);
                          setExhaustionAlert(null);
                          setSoloError('');
                        }}
                        className={`flex-1 py-2 rounded-xl text-[11.5px] font-bold border transition cursor-pointer ${
                          isSelected
                            ? isLight
                              ? 'bg-amber-100 border-amber-500 text-amber-950'
                              : 'bg-[#d4b483]/20 border-[#d4b483]/55 text-[#f3e3c3]'
                            : isLight
                            ? 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200/70'
                            : 'bg-white/[0.03] border-white/10 text-white/55 hover:text-white/80'
                        }`}
                      >
                        {d.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* عدد الأسئلة */}
              <div>
                <p className={`text-[11.5px] mb-2 font-medium ${mutedText}`}>عدد الأسئلة</p>
                <div className="flex gap-2">
                  {[10, 20, 50].map((cnt) => {
                    const isSelected = soloCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setSoloCount(cnt)}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          isSelected
                            ? isLight
                              ? 'bg-[#3d7259] border-[#325c49] text-white'
                              : 'bg-[#1e382b] border-[#559472]/60 text-[#d8f3e5]'
                            : isLight
                            ? 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200/70'
                            : 'bg-white/[0.03] border-white/10 text-white/55 hover:text-white/80'
                        }`}
                      >
                        {cnt} سؤالًا
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Info Text */}
              <div className="space-y-1">
                <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                  الأسئلة في هذا الاختيار: {soloFilterStats.poolCount} سؤالًا — وتُستبعد
                  تلقائيًا كل الأسئلة التي عُرضت لك خلال آخر ٧ أيام (١٦٨ ساعة).
                </p>
                {soloFilterStats.blockedCount > 0 && (
                  <p className={`text-[11px] leading-relaxed font-semibold ${accentGreenText}`}>
                    المتاح لك الآن دون تكرار: {soloFilterStats.availableCount} من{' '}
                    {soloFilterStats.poolCount} — مستبعدة بسبب العرض السابق:{' '}
                    {soloFilterStats.blockedCount}
                  </p>
                )}
              </div>

              {/* Smart Exhaustion / Category Transition Alert */}
              {exhaustionAlert && exhaustionAlert.open && (
                <div
                  className={`rounded-2xl border p-4 space-y-3 animate-fade-in ${
                    isLight
                      ? 'bg-amber-50 border-amber-300 text-stone-900'
                      : 'bg-[#1a1315] border-[#559472]/45 text-[#f2e6d8]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${accentGoldText}`} />
                    <div className="text-[12px] leading-relaxed">
                      {exhaustionAlert.availableCount === 0 ? (
                        <p>
                          لقد أتممت جميع الأسئلة المتاحة في هذا التصنيف ({exhaustionAlert.poolCount}{' '}
                          سؤالاً) خلال الجولات السابقة! منعاً لتكرار الأسئلة لك، اختر
                          انتقالاً إلى تصنيف آخر أو افتح دورة جديدة.
                        </p>
                      ) : (
                        <p>
                          تبقّى لك في هذا الاختيار{' '}
                          <strong className={accentGreenText}>
                            {exhaustionAlert.availableCount} أسئلة جديدة فقط
                          </strong>{' '}
                          لم تعرض لك من قبل (استُبعد {exhaustionAlert.blockedCount} سؤالاً
                          من الجولات السابقة).
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {exhaustionAlert.availableCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleStartSoloRound(undefined, true)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          isLight
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-[#1e5237]/45 border-[#6ca888]/60 text-[#d8f3e5]'
                        }`}
                      >
                        ابدأ بالأسئلة المتبقية ({exhaustionAlert.availableCount} فقط دون تكرار)
                      </button>
                    )}

                    {exhaustionAlert.suggestedCategories.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleStartSoloRound(sc.id, false)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          isLight
                            ? 'bg-white hover:bg-stone-100 border-stone-300 text-stone-800'
                            : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/15 text-[#f3e3c3]'
                        }`}
                      >
                        انتقل إلى: {sc.title} ({sc.availableCount} متاح)
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        clearUserSeenForCategory(userId, soloCategory);
                        setRepRevision((r) => r + 1);
                        setExhaustionAlert(null);
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        isLight
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-[#252118] border-[#c7ae79]/40 text-[#e8d9b8]'
                      }`}
                    >
                      تصفير سجل هذا القسم وبدء دورة جديدة
                    </button>
                  </div>
                </div>
              )}

              {soloError && (
                <p
                  className={`text-xs leading-relaxed font-semibold ${
                    isLight ? 'text-rose-700' : 'text-[#ffd0c7]'
                  }`}
                >
                  {soloError}
                </p>
              )}

              {/* Start Solo Button */}
              <button
                type="button"
                onClick={() => handleStartSoloRound()}
                className={`w-full py-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  isLight
                    ? 'bg-emerald-700 hover:bg-emerald-800 border-emerald-800 text-white shadow-sm'
                    : 'bg-white/[0.07] hover:bg-[#1e5237]/30 border-[#559472]/35 text-white'
                }`}
              >
                <Play className={`w-4 h-4 ${isLight ? 'text-emerald-100' : 'text-[#6ca888]'}`} />
                <span>ابدأ السلسلة</span>
              </button>
            </div>
          )}

          {/* =================================================================
              TAB B: غرفة جماعية (Group Rooms)
             ================================================================= */}
          {activeTab === 'group' && (
            <div className="space-y-4">
              <div className={`rounded-[24px] border p-5 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Users className={`w-4 h-4 ${accentGreenText}`} />
                  <h2 className={`font-display text-lg font-bold ${sectionTitleText}`}>
                    غرفة جماعية
                  </h2>
                </div>

                <p className={`text-[11.5px] leading-relaxed mb-4 ${subtleText}`}>
                  اضبط الغرفة (الفئة، الصعوبة، عدد الأسئلة، مدة الإجابة، عدد اللاعبين) ثم
                  شارك رمز الدعوة. الأسئلة تظهر للجميع في الوقت نفسه، والإجابات الصحيحة
                  تُرتَّب حسب وقت وصولها إلى قاعدة البيانات.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setRoomError('');
                    setCreateRoomModalOpen(true);
                  }}
                  className="w-full py-3.5 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إنشاء غرفة جديدة</span>
                </button>

                <div className={`h-px my-4 ${isLight ? 'bg-stone-200' : 'bg-white/10'}`} />

                <p className={`text-[11.5px] mb-2 font-medium ${mutedText}`}>أو انضم برمز الدعوة</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) =>
                      setJoinCodeInput(e.target.value.toUpperCase().slice(0, 6))
                    }
                    placeholder="الرمز (٦ خانات)"
                    className={`flex-1 border rounded-xl px-3 py-3 text-sm text-center tracking-[0.2em] placeholder:tracking-normal focus:outline-none ${inputSurface}`}
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinRoomByCode(joinCodeInput)}
                    className={`px-5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      isLight
                        ? 'bg-amber-100 hover:bg-amber-200 border-amber-400 text-amber-950'
                        : 'bg-[#d4b483]/15 hover:bg-[#d4b483]/25 border-[#d4b483]/35 text-[#f3e3c3]'
                    }`}
                  >
                    انضمام
                  </button>
                </div>

                {roomError && (
                  <p
                    className={`text-[11.5px] mt-2.5 leading-relaxed font-semibold ${
                      isLight ? 'text-rose-700' : 'text-[#ffd0c7]'
                    }`}
                  >
                    {roomError}
                  </p>
                )}
              </div>

              {/* الغرف العامة المتاحة */}
              <div className={`rounded-[24px] border p-5 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Globe className={`w-4 h-4 ${accentGreenText}`} />
                  <h2 className={`font-display text-lg font-bold ${sectionTitleText}`}>
                    الغرف العامة المتاحة
                  </h2>
                </div>

                {publicWaitingRooms.length === 0 ? (
                  <p className={`text-[11.5px] leading-relaxed ${mutedText}`}>
                    لا توجد غرف عامة تنتظر لاعبين الآن. أنشئ غرفة عامة ليظهر اسمك هنا.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[260px] overflow-y-auto no-scrollbar">
                    {publicWaitingRooms.map((rm) => (
                      <div
                        key={rm.code}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${subCardSurface}`}
                      >
                        <div className="min-w-0">
                          <p className={`text-[13px] font-bold truncate ${headingText}`}>
                            {rm.name}
                          </p>
                          <p className={`text-[10.5px] ${mutedText}`}>
                            {getCategoryTitle(rm.category)} · {getDifficultyTitle(rm.difficulty)} ·{' '}
                            {rm.questions.length} أسئلة · رمز {rm.code}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJoinRoomByCode(rm.code)}
                          className={`shrink-0 px-3.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            isLight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-[#1e5237]/35 border-[#6ca888]/50 text-[#d8f3e5]'
                          }`}
                        >
                          انضم
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =================================================================
              TAB C: إدارة الأسئلة (Admin Question Management & 7-Day Tracker)
             ================================================================= */}
          {activeTab === 'admin' && (
            <div className="space-y-4">
              {/* Card 1: إضافة سؤال */}
              <div className={`rounded-[24px] border p-5 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2.5">
                  <SlidersHorizontal className={`w-4 h-4 ${accentGoldText}`} />
                  <h2 className={`font-display text-lg font-bold ${sectionTitleText}`}>
                    إضافة سؤال
                  </h2>
                </div>

                <p className={`text-[11.5px] leading-relaxed mb-3.5 ${mutedText}`}>
                  الأسئلة المضافة تُحفظ في قاعدة البيانات وتُعلَّم «بانتظار مراجعة»، وتُضمّ
                  إلى الاختبارات والتحدي الفردي. راجع أي مسألة عقدية أو فقهية قبل
                  اعتمادها.
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <select
                    value={newQForm.cat}
                    onChange={(e) => setNewQForm({ ...newQForm, cat: e.target.value })}
                    className={`border rounded-xl px-3 py-2.5 text-[12.5px] focus:outline-none ${selectSurface}`}
                  >
                    {QUIZ_CATEGORIES_META.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={newQForm.diff}
                    onChange={(e) =>
                      setNewQForm({
                        ...newQForm,
                        diff: e.target.value as 'easy' | 'medium' | 'hard'
                      })
                    }
                    className={`border rounded-xl px-3 py-2.5 text-[12.5px] focus:outline-none ${selectSurface}`}
                  >
                    <option value="easy">سهل</option>
                    <option value="medium">متوسط</option>
                    <option value="hard">صعب</option>
                  </select>
                </div>

                <textarea
                  value={newQForm.q}
                  onChange={(e) => setNewQForm({ ...newQForm, q: e.target.value })}
                  placeholder="نص السؤال"
                  rows={2}
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none mb-2.5 ${inputSurface}`}
                />

                {newQForm.options.map((optVal, idx) => {
                  const isCorrectIdx = newQForm.a === idx;
                  return (
                    <div key={idx} className="flex items-center gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setNewQForm({ ...newQForm, a: idx })}
                        aria-label={`الإجابة الصحيحة ${idx + 1}`}
                        className={`w-8 h-8 shrink-0 rounded-full border text-xs font-bold transition cursor-pointer ${
                          isCorrectIdx
                            ? isLight
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-[#1e5237]/50 border-[#6ca888] text-[#d8f3e5]'
                            : isLight
                            ? 'bg-stone-100 border-stone-300 text-stone-600'
                            : 'bg-white/[0.04] border-white/10 text-white/45'
                        }`}
                      >
                        {idx + 1}
                      </button>
                      <input
                        type="text"
                        value={optVal}
                        onChange={(e) => {
                          const nextOpts = [...newQForm.options];
                          nextOpts[idx] = e.target.value;
                          setNewQForm({ ...newQForm, options: nextOpts });
                        }}
                        placeholder={`الخيار ${idx + 1}`}
                        className={`flex-1 border rounded-xl px-3.5 py-2.5 text-[13px] focus:outline-none ${inputSurface}`}
                      />
                    </div>
                  );
                })}

                <p className={`text-[10.5px] mb-2.5 ${mutedText}`}>
                  اضغط رقم الخيار لتحديد الإجابة الصحيحة.
                </p>

                <input
                  type="text"
                  value={newQForm.explain}
                  onChange={(e) => setNewQForm({ ...newQForm, explain: e.target.value })}
                  placeholder="شرح مختصر للإجابة"
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-[13px] focus:outline-none mb-2.5 ${inputSurface}`}
                />

                <input
                  type="text"
                  value={newQForm.ref}
                  onChange={(e) => setNewQForm({ ...newQForm, ref: e.target.value })}
                  placeholder="المصدر والمرجع"
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-[13px] focus:outline-none mb-3.5 ${inputSurface}`}
                />

                {adminMessage && (
                  <p
                    className={`text-[11.5px] mb-3 leading-relaxed font-semibold ${
                      adminMessage.isError
                        ? isLight
                          ? 'text-rose-700'
                          : 'text-[#ffd0c7]'
                        : accentGreenText
                    }`}
                  >
                    {adminMessage.text}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSaveCustomQuestion}
                  className="w-full py-3.5 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold transition cursor-pointer"
                >
                  حفظ السؤال
                </button>
              </div>

              {/* Card 2: الأسئلة المضافة من الإدارة */}
              <div className={`rounded-[24px] border p-4 ${cardSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className={`text-[12px] font-semibold ${subtleText}`}>
                    الأسئلة المضافة من الإدارة: {adminAddedQuestionsList.length}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFilterMode('smart_200');
                        setVisibleAdminCount(40);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        adminFilterMode === 'smart_200'
                          ? isLight
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                            : 'bg-[#1e5237]/40 border-[#6ca888]/60 text-[#d8f3e5]'
                          : isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-600'
                          : 'bg-white/[0.03] border-white/10 text-white/45'
                      }`}
                    >
                      الـ ٢٠٠ الذكية الجديدة ({SMART_200_QUIZ_QUESTIONS_DB.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFilterMode('new_200');
                        setVisibleAdminCount(40);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        adminFilterMode === 'new_200'
                          ? isLight
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                            : 'bg-[#1e5237]/40 border-[#6ca888]/60 text-[#d8f3e5]'
                          : isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-600'
                          : 'bg-white/[0.03] border-white/10 text-white/45'
                      }`}
                    >
                      الـ ٢٠٠ المنهجية ({NEW_200_QUESTIONS_DB.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFilterMode('new_100');
                        setVisibleAdminCount(40);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        adminFilterMode === 'new_100'
                          ? isLight
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                            : 'bg-[#1e5237]/40 border-[#6ca888]/60 text-[#d8f3e5]'
                          : isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-600'
                          : 'bg-white/[0.03] border-white/10 text-white/45'
                      }`}
                    >
                      الـ ١٠٠ السابقة ({NEW_100_QUESTIONS_DB.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFilterMode('all_admin');
                        setVisibleAdminCount(40);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        adminFilterMode === 'all_admin'
                          ? isLight
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                            : 'bg-[#1e5237]/40 border-[#6ca888]/60 text-[#d8f3e5]'
                          : isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-600'
                          : 'bg-white/[0.03] border-white/10 text-white/45'
                      }`}
                    >
                      كل المضافة ({151 + NEW_100_QUESTIONS_DB.length + NEW_200_QUESTIONS_DB.length + SMART_200_QUIZ_QUESTIONS_DB.length + customAdminRecords.length})
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-[280px] overflow-y-auto no-scrollbar">
                  {adminAddedQuestionsList.slice(0, visibleAdminCount).map((item) => (
                    <div
                      key={item.id}
                      className={`px-3.5 py-2.5 rounded-xl border text-[12.5px] ${subCardSurface}`}
                    >
                      <div className="flex items-start gap-2">
                        <ChevronLeft className={`w-3.5 h-3.5 mt-1 shrink-0 ${mutedText}`} />
                        <div className="flex-1 min-w-0">
                          <p className="leading-relaxed font-medium">{item.text}</p>
                          <p className={`text-[10.5px] mt-0.5 ${mutedText}`}>
                            {getCategoryTitle(item.category)} ·{' '}
                            {getDifficultyTitle(item.difficulty)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {visibleAdminCount < adminAddedQuestionsList.length && (
                    <button
                      type="button"
                      onClick={() => setVisibleAdminCount((c) => c + 50)}
                      className={`w-full py-2 rounded-xl border text-xs font-bold cursor-pointer ${subCardSurface}`}
                    >
                      عرض المزيد ({adminAddedQuestionsList.length - visibleAdminCount} متبقية)
                    </button>
                  )}
                </div>
              </div>

              {/* Card 3: منع تكرار الأسئلة (٧ أيام) */}
              <div className={`rounded-[24px] border p-4 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className={`w-4 h-4 ${accentGoldText}`} />
                  <h3 className={`text-[13.5px] font-bold ${headingText}`}>
                    منع تكرار الأسئلة (٧ أيام)
                  </h3>
                </div>

                <p className={`text-[11.5px] leading-relaxed mb-3 ${mutedText}`}>
                  كل سؤال يظهر لك يُسجَّل في قاعدة البيانات، ولا يُعاد قبل مرور 168 ساعة —
                  ويشمل ذلك نفس الحساب على أي جهاز.
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <div className={`rounded-xl border px-3.5 py-2.5 ${subCardSurface}`}>
                    <p className={`text-[10.5px] ${mutedText}`}>إجمالي البنك</p>
                    <p
                      data-no-dom-translate="true"
                      className={`text-base font-bold tabular-nums font-mono mt-0.5 ${headingText}`}
                    >
                      {repStats.totalPool}
                    </p>
                  </div>

                  <div className={`rounded-xl border px-3.5 py-2.5 ${subCardSurface}`}>
                    <p className={`text-[10.5px] ${mutedText}`}>مستبعدة الآن</p>
                    <p
                      data-no-dom-translate="true"
                      className={`text-base font-bold tabular-nums font-mono mt-0.5 ${
                        isLight ? 'text-rose-700' : 'text-[#ffd0c7]'
                      }`}
                    >
                      {repStats.blockedNow}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border px-3.5 py-2.5 ${
                      isLight
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-white/[0.03] border-[#559472]/35'
                    }`}
                  >
                    <p className={`text-[10.5px] ${mutedText}`}>متاحة لك</p>
                    <p
                      data-no-dom-translate="true"
                      className={`text-base font-bold tabular-nums font-mono mt-0.5 ${accentGreenText}`}
                    >
                      {repStats.available}
                    </p>
                  </div>

                  <div className={`rounded-xl border px-3.5 py-2.5 ${subCardSurface}`}>
                    <p className={`text-[10.5px] ${mutedText}`}>انتهت مدة منعها</p>
                    <p
                      data-no-dom-translate="true"
                      className={`text-base font-bold tabular-nums font-mono mt-0.5 ${accentGoldText}`}
                    >
                      {repStats.expired}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setRepRevision((r) => r + 1)}
                  className={`w-full py-2.5 rounded-xl border text-[12px] font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    isLight
                      ? 'bg-amber-100 hover:bg-amber-200 border-amber-400 text-amber-950'
                      : 'bg-[#d4b483]/15 hover:bg-[#d4b483]/25 border-[#d4b483]/35 text-[#f3e3c3]'
                  }`}
                >
                  <ShieldAlert className={`w-4 h-4 ${accentGoldText}`} />
                  <span>فحص سجل التكرار</span>
                </button>

                {repStats.recent.length > 0 && (
                  <div className="mt-3.5">
                    <p className={`text-[11px] mb-2 ${mutedText}`}>آخر ما عُرض لك:</p>
                    <div className="space-y-1.5 max-h-[210px] overflow-y-auto no-scrollbar">
                      {repStats.recent.map((u) => (
                        <div
                          key={`${u.qid}-${u.shownAt}`}
                          className={`px-3 py-2 rounded-xl border ${subCardSurface}`}
                        >
                          <p className="text-[11.5px] leading-snug line-clamp-2 font-medium">
                            {u.text}
                          </p>
                          <p
                            data-no-dom-translate="true"
                            className={`text-[10px] mt-1 tabular-nums ${mutedText}`}
                          >
                            {String(u.shownAt || '')
                              .slice(0, 16)
                              .replace('T', ' ')}
                            {u.answered
                              ? u.correct
                                ? ' · صحيحة'
                                : ' · خاطئة'
                              : ' · بلا إجابة'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className={`text-[10.5px] mt-3 leading-relaxed ${mutedText}`}>
                  لا يمكن تجاوز قاعدة السبعة أيام لتعبئة مسابقة: عند نفاد الأسئلة الجديدة
                  تُعرض رسالة بذلك.
                </p>
              </div>

              {/* Card 4: تقرير توثيق إضافة الـ 200 سؤال جديد وفحص عدم التكرار */}
              <div
                className={`rounded-[24px] border p-4 space-y-2.5 ${
                  isLight
                    ? 'bg-emerald-50/60 border-emerald-300 text-stone-900'
                    : 'bg-[#161b18] border-[#559472]/35 text-[#f2eee6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className={`w-4 h-4 ${accentGreenText}`} />
                    <h3 className={`text-[13px] font-bold ${headingText}`}>
                      تقرير فحص وإضافة الـ ٢٠٠ سؤال ديني على منهج أهل السنة والجماعة
                    </h3>
                  </div>
                  <span className={`text-[10.5px] font-bold ${accentGreenText}`}>
                    ٠ تكرار حرفي أو معنوي
                  </span>
                </div>
                <p className={`text-[11px] leading-relaxed ${subtleText}`}>
                  تم فحص بنك الأسئلة بالكامل ({IMPORTED_404_QUESTIONS_DB.length + NEW_100_QUESTIONS_DB.length} سؤالاً
                  سابقاً) وإضافة {NEW_200_QUESTIONS_DB.length} سؤالاً شرعياً جديداً موثقاً بالآيات
                  والأحاديث الصحيحة وشرح الإجابة ليصبح إجمالي السجلات في قاعدة البيانات{' '}
                  <strong className={headingText}>
                    {ALL_DATABASE_QUESTIONS.length} سؤالاً
                  </strong>{' '}
                  ({activeQuestionPool.length} مفهوماً فريداً نشطاً في الجولات بعد دمج
                  المتشابهات).
                </p>
              </div>
            </div>
          )}

          {/* Note above Leaderboard */}
          <p className={`text-[11px] leading-relaxed pt-1 px-1 ${mutedText}`}>
            كل سؤال مرفق بمرجعه الشرعي وشرحه. النقاط للتنافس المعرفي فقط، وليست رهانًا
            ماليًا ولا قابلة للتحويل إلى مال.
          </p>

          {/* =================================================================
              لوحة المتصدرين (Leaderboard Card)
             ================================================================= */}
          <section className={`rounded-[24px] border p-4 ${cardSurface}`}>
            <div className="flex items-center gap-2 mb-3">
              <Trophy className={`w-4 h-4 ${accentGoldText}`} />
              <h2 className={`font-display text-lg font-bold ${sectionTitleText}`}>
                🏆 لوحة المتصدرين
              </h2>
            </div>

            <div className="flex gap-1.5 mb-3">
              {[
                { id: 'all' as const, label: 'الترتيب العام' },
                { id: 'week' as const, label: 'هذا الأسبوع' },
                { id: 'month' as const, label: 'هذا الشهر' }
              ].map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setLeaderboardPeriod(period.id)}
                  className={`flex-1 py-2 rounded-xl text-[11.5px] font-bold border transition cursor-pointer ${
                    leaderboardPeriod === period.id
                      ? isLight
                        ? 'bg-[#3d7259] border-[#325c49] text-white'
                        : 'bg-[#1e382b] border-[#559472]/55 text-[#d8f3e5]'
                      : isLight
                      ? 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200/70'
                      : 'bg-white/[0.03] border-white/10 text-white/50 hover:text-white/75'
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {rankedLeaderboard.slice(0, 30).map((row) => {
                const cleanCurrentName = trimOuterSpaces(playerName);
                const isMe =
                  row.userId === userId ||
                  (cleanCurrentName && trimOuterSpaces(row.name) === cleanCurrentName) ||
                  (!cleanCurrentName && row.rank === 1);
                const firstChar = (row.name || '؟').trim().charAt(0);

                return (
                  <div
                    key={row.id}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border ${
                      isMe
                        ? isLight
                          ? 'bg-amber-50 border-amber-400'
                          : 'bg-[#d4b483]/10 border-[#d4b483]/40'
                        : subCardSurface
                    }`}
                  >
                    <span
                      className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold tabular-nums border ${
                        row.rank === 1
                          ? isLight
                            ? 'bg-amber-200 text-amber-950 border-amber-500'
                            : 'bg-[#d4b483]/20 text-[#ffe9b8] border-[#d4b483]/50'
                          : row.rank <= 3
                          ? isLight
                            ? 'bg-stone-200 text-stone-800 border-stone-300'
                            : 'bg-white/10 text-white/80 border-white/20'
                          : isLight
                          ? 'bg-stone-100 text-stone-600 border-stone-200'
                          : 'bg-white/[0.04] text-white/50 border-white/10'
                      }`}
                    >
                      {row.rank === 1 ? <Crown className="w-3.5 h-3.5" /> : row.rank}
                    </span>

                    <span
                      className={`w-8 h-8 shrink-0 rounded-full border flex items-center justify-center text-xs font-bold ${
                        isLight
                          ? 'bg-[#e6f0eb] border-[#4d8464]/40 text-[#1f6b45]'
                          : 'bg-[#1c2b23] border-[#559472]/35 text-[#8bc4a3]'
                      }`}
                    >
                      {firstChar}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className={`text-[13px] font-bold truncate ${headingText}`}>
                        {row.name}
                        {isMe && (
                          <span className={`text-[10.5px] font-normal ${accentGoldText}`}>
                            {' '}
                            · أنت
                          </span>
                        )}
                      </p>
                      <p className={`text-[10.5px] truncate ${mutedText}`}>
                        {row.title} · {row.correct} إجابة صحيحة
                      </p>
                    </div>

                    <span
                      data-no-dom-translate="true"
                      className={`text-[13.5px] font-bold tabular-nums font-mono shrink-0 ${accentGoldText}`}
                    >
                      {row.points}
                    </span>
                  </div>
                );
              })}
            </div>

            {currentUserRankRow && (
              <p className={`text-[11px] mt-3 leading-relaxed ${mutedText}`}>
                ترتيبك الحالي: {currentUserRankRow.rank} من {rankedLeaderboard.length} —{' '}
                {currentUserRankRow.title} · {currentUserRankRow.points} نقطة.
              </p>
            )}

            <p className={`text-[10.5px] mt-2 leading-relaxed ${mutedText}`}>
              الترتيب تنازلي بالنقاط، وعند التساوي يتقدم من سجّل نقاطه أولًا. لا تُحتسب
              النقاط مرتين، ولا يستطيع المستخدم تعديل نقاطه من الواجهة.
            </p>
          </section>
        </div>
      )}

      {/* =====================================================================
          CREATE GROUP ROOM MODAL
         ===================================================================== */}
      {createRoomModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[24px] border p-5 space-y-3.5 shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <h3 className={`font-display text-lg font-bold ${headingText}`}>
                إعداد غرفة جديدة
              </h3>
              <button
                type="button"
                onClick={() => setCreateRoomModalOpen(false)}
                className={`text-xs cursor-pointer ${
                  isLight ? 'text-stone-600 hover:text-stone-900' : 'text-white/50 hover:text-white'
                }`}
              >
                إغلاق
              </button>
            </div>

            {/* Synced Player Name inside the Modal so the user can enter/verify it directly here */}
            <div>
              <label className={`text-[11px] font-medium ${mutedText}`}>
                اسمك في المسابقة (المنشئ)
              </label>
              <input
                ref={modalNameInputRef}
                type="text"
                value={playerName}
                onChange={(e) => {
                  handlePlayerNameChange(e.target.value);
                  if (roomError) setRoomError('');
                }}
                onInput={(e) => {
                  handlePlayerNameChange((e.target as HTMLInputElement).value);
                  if (roomError) setRoomError('');
                }}
                placeholder="مثال: أبو عبد الله"
                className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`text-[11px] font-medium ${mutedText}`}>اسم الغرفة (اختياري)</label>
              <input
                ref={roomNameInputRef}
                type="text"
                value={roomForm.name}
                onChange={(e) => {
                  setRoomForm({ ...roomForm, name: e.target.value });
                  if (roomError) setRoomError('');
                }}
                placeholder="مثال: مجلس العلم"
                className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`text-[11px] font-medium ${mutedText}`}>فئة الأسئلة</label>
              <select
                value={roomForm.category}
                onChange={(e) => setRoomForm({ ...roomForm, category: e.target.value })}
                className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${selectSurface}`}
              >
                {QUIZ_CATEGORIES_META.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`text-[11px] font-medium ${mutedText}`}>الصعوبة</label>
                <select
                  value={roomForm.difficulty}
                  onChange={(e) => setRoomForm({ ...roomForm, difficulty: e.target.value })}
                  className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${selectSurface}`}
                >
                  <option value="all">الكل</option>
                  <option value="easy">سهل</option>
                  <option value="medium">متوسط</option>
                  <option value="hard">صعب</option>
                </select>
              </div>

              <div>
                <label className={`text-[11px] font-medium ${mutedText}`}>عدد الأسئلة</label>
                <select
                  value={roomForm.count}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, count: Number(e.target.value) })
                  }
                  className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${selectSurface}`}
                >
                  {[5, 10, 15, 20].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`text-[11px] font-medium ${mutedText}`}>مدة السؤال</label>
                <select
                  value={roomForm.seconds}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, seconds: Number(e.target.value) })
                  }
                  className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${selectSurface}`}
                >
                  {[10, 15, 20, 30].map((s) => (
                    <option key={s} value={s}>
                      {s} ثانية
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`text-[11px] font-medium ${mutedText}`}>حد اللاعبين</label>
                <select
                  value={roomForm.maxPlayers}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, maxPlayers: Number(e.target.value) })
                  }
                  className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${selectSurface}`}
                >
                  {[2, 4, 6, 8, 12, 20].map((mp) => (
                    <option key={mp} value={mp}>
                      {mp} لاعبين
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${subCardSurface}`}>
              <button
                type="button"
                onClick={() =>
                  setRoomForm({ ...roomForm, isPrivate: !roomForm.isPrivate })
                }
                className="w-full flex items-center justify-between cursor-pointer"
              >
                <span className="text-[12.5px] font-medium flex items-center gap-2">
                  {roomForm.isPrivate ? (
                    <Lock className={`w-3.5 h-3.5 ${accentGoldText}`} />
                  ) : (
                    <Globe className={`w-3.5 h-3.5 ${accentGreenText}`} />
                  )}
                  {roomForm.isPrivate
                    ? 'غرفة خاصة (تحتاج كلمة مرور)'
                    : 'غرفة عامة (تظهر في القائمة)'}
                </span>
                <span
                  className={`w-11 h-6 rounded-full relative transition ${
                    roomForm.isPrivate
                      ? 'bg-[#3d7259]'
                      : isLight
                      ? 'bg-stone-300'
                      : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      roomForm.isPrivate ? 'right-1' : 'right-6'
                    }`}
                  />
                </span>
              </button>

              {roomForm.isPrivate && (
                <input
                  type="password"
                  value={roomForm.password}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, password: e.target.value })
                  }
                  placeholder="كلمة المرور (٤ أحرف على الأقل)"
                  className={`mt-2.5 w-full border rounded-xl px-3 py-2 text-sm ${inputSurface}`}
                />
              )}
            </div>

            {roomError && (
              <p
                className={`text-xs leading-relaxed font-semibold ${
                  isLight ? 'text-rose-700' : 'text-[#ffd0c7]'
                }`}
              >
                {roomError}
              </p>
            )}

            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>إنشاء الغرفة والحصول على الرمز</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
