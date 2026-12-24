import React, { useState, useEffect, useMemo } from 'react';
import {
  Crown,
  ShieldCheck,
  Lock,
  Users,
  Database,
  Bell,
  Trophy,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Download,
  Trash2,
  Plus,
  Search,
  Eye,
  EyeOff,
  ArrowRight,
  Layers,
  Activity,
  Mail,
  KeyRound,
  Tv,
  ShieldAlert,
  Globe
} from 'lucide-react';
import { Theme, ViewType, QuizQuestion, Language } from '../types';
import {
  AuthUserSession,
  StoredUserAccount,
  isVerifiedAppOwner,
  verifyOwnerAccountIdentity,
  startOwnerClaim,
  confirmOwnerClaim,
  requestOwnerPasswordResetLink,
  completeOwnerPasswordReset,
  loadAllUsersAccounts,
  updateUserRoleAsOwner,
  deleteUserAccountAsOwner,
  createFullAccountBackup,
  logoutUserAccount
} from '../utils/authService';
import {
  ALL_DATABASE_QUESTIONS,
  QUIZ_CATEGORIES_META,
  buildDeduplicatedQuizQuestions
} from '../data/quizData';
import { SMART_200_QUIZ_QUESTIONS_DB } from '../data/smart200QuizQuestions';
import { KIDS_200_NEW_QUESTIONS_DB } from '../data/kids200Questions';
import { ADHKAR_CATEGORIES } from '../data/adhkarData';
import { ImportedQuestionRecord } from '../data/importedQuestionBank404';
import { SURAHS_LIST } from '../data/quranData';
import {
  LiveChannelConfig,
  loadChannelsConfig,
  saveChannelsConfig,
  resetChannelsConfig
} from '../data/channelsConfig';
import {
  SurahScholarlyRecord,
  ScholarlyEntryType,
  ScholarlyScope,
  ScholarlyApprovalStatus,
  loadAllSurahScholarlyRecords,
  saveAllSurahScholarlyRecords
} from '../data/surahVirtuesAndReasonsDb';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import { OWNER_I18N, formatOwnerNumber } from '../utils/ownerI18n';

interface OwnerViewProps {
  theme?: Theme;
  language?: Language;
  authUser: AuthUserSession | null;
  onAuthUserChange: (session: AuthUserSession | null) => void;
  setCurrentView: (view: ViewType) => void;
}

const OwnerSunnah100Manager = React.lazy(() =>
  import('./Sunnah100Section').then((m) => ({ default: m.Sunnah100Section }))
);
const OwnerBidah100Manager = React.lazy(() =>
  import('./Bidah100Section').then((m) => ({ default: m.Bidah100Section }))
);
const OwnerHadithEncyclopediaManager = React.lazy(() =>
  import('./HadithEncyclopediaView').then((m) => ({ default: m.HadithEncyclopediaView }))
);
const OwnerKidsEncyclopediasManager = React.lazy(() =>
  import('../components/KidsEncyclopediaAdminManager').then((m) => ({
    default: m.KidsEncyclopediaAdminManager
  }))
);
const OwnerIslamicLibraryManager = React.lazy(() =>
  import('../components/IslamicLibraryAdminPanel').then((m) => ({
    default: m.IslamicLibraryAdminPanel
  }))
);
const OwnerTranslationAdminManager = React.lazy(() =>
  import('./TranslationAdminPanel').then((m) => ({
    default: m.TranslationAdminPanel
  }))
);

type OwnerTab =
  | 'overview'
  | 'sections'
  | 'questions'
  | 'hadith-encyclopedia'
  | 'islamic-library'
  | 'kids-encyclopedias'
  | 'sunnah-bidah'
  | 'translations'
  | 'competitions'
  | 'users'
  | 'broadcasts'
  | 'database';

type OwnerAuthSubMode = 'login' | 'forgot-request' | 'forgot-reset';

interface AppSectionConfig {
  id: ViewType;
  title: string;
  subtitle: string;
  enabled: boolean;
  featured: boolean;
}

interface BroadcastNotificationItem {
  id: string;
  title: string;
  body: string;
  type: 'update' | 'announcement' | 'reminder';
  createdAt: string;
  active: boolean;
}

interface BackupSnapshotLog {
  id: string;
  reason: string;
  accountsCount: number;
  createdAt: string;
}

const DEFAULT_SECTIONS_CONFIG: AppSectionConfig[] = [
  { id: 'home', title: 'الرئيسية', subtitle: 'البوابة الرئيسية والتاريخ الهجري والميلادي', enabled: true, featured: true },
  { id: 'quran', title: 'القرآن الكريم', subtitle: 'المصحف الشريف وتصفح السور والآيات', enabled: true, featured: true },
  { id: 'prayer', title: 'مواقيت الصلاة', subtitle: 'المواقيت الدقيقة والأذان والتنبيهات', enabled: true, featured: true },
  { id: 'adhkar', title: 'الأذكار والأدعية', subtitle: 'حصن المسلم وأذكار الصباح والمساء والنوم', enabled: true, featured: true },
  { id: 'tasbih', title: 'المسبحة الإلكترونية', subtitle: 'عداد التسبيح الذكي وحفظ الأوراد', enabled: true, featured: true },
  { id: 'quiz', title: 'المسابقات الدينية', subtitle: 'المسابقات العامة والغرف الجماعية و٢٠٠ سؤال ذكي جديد', enabled: true, featured: true },
  { id: 'kids', title: 'موسوعة تربية وتعليم الطفل', subtitle: 'تعليم الأطفال و٢٠٠ سؤال منهجي جديد لبراعم الإيمان', enabled: true, featured: true },
  { id: 'dhikr-group', title: 'الذكر الجماعي', subtitle: 'حملات التسبيح والاستغفار الجماعية', enabled: true, featured: true },
  { id: 'channels', title: 'قنوات الحرمين المباشرة', subtitle: 'قناة القرآن الكريم من مكة وقناة السنة النبوية من المدينة', enabled: true, featured: true },
  { id: 'reciters', title: 'القراء والتلاوات', subtitle: 'تلاوات خاشعة لكبار قراء العالم الإسلامي', enabled: true, featured: false },
  { id: 'ruqyah', title: 'الرقية الشرعية', subtitle: 'الرقية الشرعية من الكتاب والسنة الصحيحة', enabled: true, featured: false },
  { id: 'khitma', title: 'الختمة القرآنية', subtitle: 'متابعة الورد اليومي وختم القرآن الكريم', enabled: true, featured: false },
  { id: 'feelings', title: 'واحة المشاعر', subtitle: 'آيات وأدعية نبوية لكل شعور وحال', enabled: true, featured: false },
  { id: 'qibla', title: 'اتجاه القبلة', subtitle: 'بوصلة القبلة الدقيقة نحو الكعبة المشرفة', enabled: true, featured: false }
];

const OWNER_SECTIONS_STORAGE_KEY = 'nur_owner_sections_config_v1';
const OWNER_BROADCASTS_STORAGE_KEY = 'nur_owner_broadcasts_v1';
const OWNER_CUSTOM_ADHKAR_STORAGE_KEY = 'nur_owner_custom_adhkar_v1';
const OWNER_BACKUP_HISTORY_KEY = 'nur_owner_backup_history_v1';

function toQuizQuestionView(rec: ImportedQuestionRecord): QuizQuestion {
  return {
    id: rec.id,
    category: rec.category,
    difficulty: rec.difficulty,
    question: rec.text,
    options: rec.options,
    correctIndex: rec.answer,
    correctAnswerText:
      typeof rec.correctAnswerText === 'string'
        ? rec.correctAnswerText
        : rec.options[rec.answer],
    explanation: rec.explain,
    source: rec.source
  };
}

export const OwnerView: React.FC<OwnerViewProps> = ({
  theme = 'light',
  language = 'ar',
  authUser,
  onAuthUserChange,
  setCurrentView
}) => {
  const isLight = theme === 'light';
  const isRtl = isRtlLanguage(language);
  const dir = getLanguageDir(language);
  const t = OWNER_I18N[language] || OWNER_I18N.ar;


  // Owner Login & Password Recovery State (Always starts empty, never pre-fills or exposes owner email)
  const [authSubMode, setAuthSubMode] = useState<OwnerAuthSubMode>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('owner_reset_token=')) {
      return 'forgot-reset';
    }
    return 'login';
  });
  const [ownerEmailInput, setOwnerEmailInput] = useState('');
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  // Owner claim state: secret phrase reveals email + phone fields, then code.
  const [claimPhraseInput, setClaimPhraseInput] = useState('');
  const [claimEmailInput, setClaimEmailInput] = useState('');
  const [claimPhoneInput, setClaimPhoneInput] = useState('');
  const [claimPasswordInput, setClaimPasswordInput] = useState('');
  const [claimCodeInput, setClaimCodeInput] = useState('');
  const [claimCodeSent, setClaimCodeSent] = useState(false);
  const [claimStatus, setClaimStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isClaimLoading, setIsClaimLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Forgot Password State
  const [recoveryEmailInput, setRecoveryEmailInput] = useState('');
  const [recoveryToken, setRecoveryToken] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('owner_reset_token') || '';
    }
    return '';
  });
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isRecoveryLoading, setIsRecoveryLoading] = useState(false);

  const isOwnerVerified = isVerifiedAppOwner(authUser);

  // Active Owner Dashboard Tab
  const [activeTab, setActiveTab] = useState<OwnerTab>('overview');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 1. Users & Permissions State
  const [usersList, setUsersList] = useState<StoredUserAccount[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // 2. App Sections State
  const [sectionsConfig, setSectionsConfig] = useState<AppSectionConfig[]>(() => {
    try {
      const raw = localStorage.getItem(OWNER_SECTIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SECTIONS_CONFIG;
  });

  // 3. Questions & Adhkar Management State
  const [questionFilter, setQuestionFilter] = useState<'all' | 'smart200' | 'kids200' | 'custom'>('all');
  const [questionSearch, setQuestionSearch] = useState('');
  const [customQuestions, setCustomQuestions] = useState<ImportedQuestionRecord[]>(() => {
    try {
      const raw = localStorage.getItem('nur_owner_custom_questions_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [newQText, setNewQText] = useState('');
  const [newQCategory, setNewQCategory] = useState('aqeedah');
  const [newQDifficulty, setNewQDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [newQOptions, setNewQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [newQAnswerIndex, setNewQAnswerIndex] = useState<number>(0);
  const [newQSource, setNewQSource] = useState('');
  const [newQExplain, setNewQExplain] = useState('');

  const [customAdhkarList, setCustomAdhkarList] = useState<
    Array<{ id: string; category: string; text: string; count: number; reference: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(OWNER_CUSTOM_ADHKAR_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [newDhikrText, setNewDhikrText] = useState('');
  const [newDhikrCount, setNewDhikrCount] = useState(33);

  // 4. Broadcasts State
  const [broadcasts, setBroadcasts] = useState<BroadcastNotificationItem[]>(() => {
    try {
      const raw = localStorage.getItem(OWNER_BROADCASTS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      {
        id: 'b-initial-1',
        title: 'تحديث موسوعة المسابقات وتعليم الأطفال',
        body: 'تمت إضافة ٢٠٠ سؤال ذكي جديد للمسابقات العامة و٢٠٠ سؤال منهجي جديد لقسم تعليم الأطفال مع تحسين فوري لسرعة الاستجابة.',
        type: 'update',
        createdAt: new Date().toISOString(),
        active: true
      }
    ];
  });
  const [newBroadcastTitle, setNewBroadcastTitle] = useState('');
  const [newBroadcastBody, setNewBroadcastBody] = useState('');
  const [newBroadcastType, setNewBroadcastType] = useState<'update' | 'announcement' | 'reminder'>('update');

  // 5. Database & Backups State
  const [localBackups, setLocalBackups] = useState<BackupSnapshotLog[]>(() => {
    try {
      const raw = localStorage.getItem(OWNER_BACKUP_HISTORY_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [serverStats, setServerStats] = useState<{
    totalUsers: number;
    totalBackups: number;
    updatedAt: string;
  } | null>(null);

  // 6. Live Channels Config State (Makkah Quran TV & Madinah Sunnah TV)
  const [liveChannels, setLiveChannels] = useState<LiveChannelConfig[]>(() =>
    loadChannelsConfig()
  );

  const handleUpdateLiveChannelField = <K extends keyof LiveChannelConfig>(
    channelId: LiveChannelConfig['id'],
    field: K,
    value: LiveChannelConfig[K]
  ) => {
    setLiveChannels((prev) =>
      prev.map((ch) => (ch.id === channelId ? { ...ch, [field]: value } : ch))
    );
  };

  const handleSaveLiveChannels = () => {
    saveChannelsConfig(liveChannels);
    setLiveChannels(loadChannelsConfig());
    showToast('success', 'تم حفظ وتحديث روابط البث المباشر للقنوات بنجاح دون الحاجة لتحديث التطبيق.');
  };

  const handleResetLiveChannels = () => {
    const defaults = resetChannelsConfig();
    setLiveChannels(defaults);
    showToast('success', 'تمت استعادة الروابط الرسمية الافتراضية لقناتي القرآن الكريم والسنة النبوية.');
  };

  // 7. Surah Virtues (ف) & Reasons for Revelation (س) Supervisor Review State
  const [scholarlyRecords, setScholarlyRecords] = useState<SurahScholarlyRecord[]>(() =>
    loadAllSurahScholarlyRecords()
  );
  const [filterSurahNum, setFilterSurahNum] = useState<number>(0); // 0 = all
  const [newRecSurah, setNewRecSurah] = useState<number>(1);
  const [newRecType, setNewRecType] = useState<ScholarlyEntryType>('virtue');
  const [newRecScope, setNewRecScope] = useState<ScholarlyScope>('full-surah');
  const [newRecScopeLabel, setNewRecScopeLabel] = useState<string>('فضل السورة كاملة');
  const [newRecText, setNewRecText] = useState<string>('');
  const [newRecNarrator, setNewRecNarrator] = useState<string>('');
  const [newRecBook, setNewRecBook] = useState<string>('صحيح البخاري');
  const [newRecNumber, setNewRecNumber] = useState<string>('');
  const [newRecGrade, setNewRecGrade] = useState<SurahScholarlyRecord['grade']>('صحيح');
  const [newRecScholar, setNewRecScholar] = useState<string>('');
  const [newRecVerifyRef, setNewRecVerifyRef] = useState<string>('');

  const handleToggleScholarlyStatus = (
    id: string,
    nextStatus: ScholarlyApprovalStatus
  ) => {
    const updated = scholarlyRecords.map((r) =>
      r.id === id ? { ...r, status: nextStatus, updatedAt: new Date().toISOString() } : r
    );
    setScholarlyRecords(updated);
    saveAllSurahScholarlyRecords(updated);
    showToast(
      'success',
      nextStatus === 'approved'
        ? 'تم اعتماد المعلومة ونشرها للمستخدمين في شريط السورة.'
        : 'تم تعليق عرض المعلومة عن المستخدمين للمراجعة العلمية.'
    );
  };

  const handleAddScholarlyRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newRecText.trim() ||
      !newRecNarrator.trim() ||
      !newRecBook.trim() ||
      !newRecNumber.trim() ||
      !newRecScholar.trim()
    ) {
      showToast('error', 'يرجى استيفاء جميع حقول التوثيق العلمي (النص، الصحابي، الكتاب، الرقم، وحكم العالم).');
      return;
    }
    const created: SurahScholarlyRecord = {
      id: `custom-${newRecType}-s${newRecSurah}-${Date.now()}`,
      surahNumber: newRecSurah,
      type: newRecType,
      scope: newRecScope,
      ayatScopeLabel:
        newRecScopeLabel.trim() ||
        (newRecScope === 'full-surah' ? 'السورة كاملة' : 'خاص بآيات محددة'),
      narrationText: newRecText.trim(),
      companionNarrator: newRecNarrator.trim(),
      sourceBook: newRecBook.trim(),
      hadithOrPageNumber: newRecNumber.trim(),
      grade: newRecGrade,
      gradingScholarAndRef: newRecScholar.trim(),
      verificationReference: newRecVerifyRef.trim() || `${newRecBook.trim()} (${newRecNumber.trim()})`,
      status: 'approved',
      updatedAt: new Date().toISOString()
    };
    const updated = [created, ...scholarlyRecords];
    setScholarlyRecords(updated);
    saveAllSurahScholarlyRecords(updated);
    setNewRecText('');
    setNewRecNarrator('');
    setNewRecNumber('');
    setNewRecScholar('');
    setNewRecVerifyRef('');
    showToast('success', 'تمت إضافة المعلومة الموثقة واعتمادها بنجاح.');
  };

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Load owner data when verified
  useEffect(() => {
    if (!isOwnerVerified) return;
    setUsersList(loadAllUsersAccounts());

    if (authUser?.ownerToken) {
      fetch('/api/owner/overview', {
        headers: {
          'x-owner-email': authUser.email,
          'x-owner-token': authUser.ownerToken
        }
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.stats) {
            setServerStats(data.stats);
          }
        })
        .catch(() => {
          // fallback to local stats
        });
    }
  }, [isOwnerVerified, authUser]);

  const deduplicatedPool = useMemo(() => {
    return buildDeduplicatedQuizQuestions(customQuestions);
  }, [customQuestions]);

  const filteredQuestions = useMemo(() => {
    let sourceList: QuizQuestion[] = deduplicatedPool;
    if (questionFilter === 'smart200') {
      sourceList = SMART_200_QUIZ_QUESTIONS_DB.map(toQuizQuestionView);
    } else if (questionFilter === 'kids200') {
      sourceList = KIDS_200_NEW_QUESTIONS_DB.map(toQuizQuestionView);
    } else if (questionFilter === 'custom') {
      sourceList = customQuestions.map(toQuizQuestionView);
    }

    const q = questionSearch.trim().toLowerCase();
    if (!q) return sourceList;
    return sourceList.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.toLowerCase().includes(q))
    );
  }, [deduplicatedPool, questionFilter, questionSearch, customQuestions]);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [usersList, userSearchQuery]);

  // Handle Owner Login Submit (Email + Password only, verified by server)
  const handleVerifyOwnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifySuccess(null);
    setIsVerifying(true);

    try {
      const result = await verifyOwnerAccountIdentity({
        email: ownerEmailInput,
        password: ownerPasswordInput
      });

      if (!result.ok || !result.user) {
        setVerifyError(result.message && language === 'ar' ? result.message : t.invalidCredentialsError);
      } else {
        setVerifySuccess(t.loginSuccessMessage);
        onAuthUserChange(result.user);
        setOwnerEmailInput('');
        setOwnerPasswordInput('');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleStartOwnerClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimStatus(null);
    setIsClaimLoading(true);
    try {
      const res = await startOwnerClaim({
        phrase: claimPhraseInput,
        email: claimEmailInput,
        phone: claimPhoneInput,
        newPassword: claimPasswordInput
      });
      setClaimStatus({ type: res.ok ? 'success' : 'error', text: res.message });
      if (res.ok) setClaimCodeSent(true);
    } finally {
      setIsClaimLoading(false);
    }
  };

  const handleConfirmOwnerClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimStatus(null);
    setIsClaimLoading(true);
    try {
      const res = await confirmOwnerClaim({ email: claimEmailInput, code: claimCodeInput });
      if (!res.ok || !res.user) {
        setClaimStatus({ type: 'error', text: res.message });
      } else {
        setClaimPhraseInput('');
        setClaimCodeInput('');
        onAuthUserChange(res.user);
      }
    } finally {
      setIsClaimLoading(false);
    }
  };

  // Handle Owner Forgot Password Request
  const handleRequestOwnerReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryStatus(null);
    setIsRecoveryLoading(true);

    try {
      const res = await requestOwnerPasswordResetLink(recoveryEmailInput);
      if (!res.ok) {
        setRecoveryStatus({ type: 'error', text: res.message });
      } else {
        setRecoveryStatus({
          type: 'success',
          text: res.message
        });
        // Reset link arrives by email only; nothing secret is shown here.
      }
    } finally {
      setIsRecoveryLoading(false);
    }
  };

  // Handle Owner Password Reset Completion
  const handleCompleteOwnerReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryStatus(null);
    setIsRecoveryLoading(true);

    try {
      const res = await completeOwnerPasswordReset({
        token: recoveryToken,
        newPassword: newResetPassword,
        confirmPassword: confirmResetPassword
      });

      if (!res.ok) {
        setRecoveryStatus({ type: 'error', text: res.message });
      } else {
        setRecoveryStatus({ type: 'success', text: res.message });
        setNewResetPassword('');
        setConfirmResetPassword('');
        setRecoveryEmailInput('');
            if (typeof window !== 'undefined' && window.location.search.includes('owner_reset_token=')) {
          window.history.replaceState({}, '', window.location.pathname);
        }
        window.setTimeout(() => {
          setAuthSubMode('login');
          setRecoveryStatus(null);
          setVerifySuccess(t.passwordUpdatedSuccessMessage);
        }, 1400);
      }
    } finally {
      setIsRecoveryLoading(false);
    }
  };

  // Toggle Section Status
  const handleToggleSection = (sectionId: ViewType, field: 'enabled' | 'featured') => {
    const updated = sectionsConfig.map((sec) =>
      sec.id === sectionId ? { ...sec, [field]: !sec[field] } : sec
    );
    setSectionsConfig(updated);
    try {
      localStorage.setItem(OWNER_SECTIONS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    showToast('success', 'تم تحديث إعدادات قسم التطبيق وحفظها فوراً.');
  };

  // Add Custom Question by Owner
  const handleAddOwnerQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim() || newQOptions.some((o) => !o.trim())) {
      showToast('error', 'يرجى كتابة نص السؤال وجميع الخيارات الأربعة.');
      return;
    }

    const createdRecord: ImportedQuestionRecord = {
      id: `owner-q-${Date.now()}`,
      qid: `owner-q-${Date.now()}`,
      category: newQCategory,
      audience: 'adults',
      difficulty: newQDifficulty,
      text: newQText.trim(),
      options: newQOptions.map((o) => o.trim()),
      answer: newQAnswerIndex,
      correctAnswerText: newQOptions[newQAnswerIndex].trim(),
      source: newQSource.trim() || 'الكتاب والسنة الصحيحة - بإشراف مالك التطبيق',
      explain: newQExplain.trim() || 'سؤال مضاف ومعتمد من لوحة مالك التطبيق.',
      status: 'approved',
      createdAt: new Date().toISOString()
    };

    const nextCustom = [createdRecord, ...customQuestions];
    setCustomQuestions(nextCustom);
    try {
      localStorage.setItem('nur_owner_custom_questions_v2', JSON.stringify(nextCustom));
      localStorage.removeItem('nur_quiz_dedup_cache_v5');
    } catch {
      // ignore
    }

    setNewQText('');
    setNewQOptions(['', '', '', '']);
    setNewQSource('');
    setNewQExplain('');
    showToast('success', 'تمت إضافة السؤال الجديد وحفظه في قاعدة البيانات بنجاح.');
  };

  const handleDeleteCustomQuestion = (id: string) => {
    const nextCustom = customQuestions.filter((q) => q.id !== id);
    setCustomQuestions(nextCustom);
    try {
      localStorage.setItem('nur_owner_custom_questions_v2', JSON.stringify(nextCustom));
      localStorage.removeItem('nur_quiz_dedup_cache_v5');
    } catch {
      // ignore
    }
    showToast('success', 'تم حذف السؤال المخصص من قاعدة البيانات.');
  };

  // Add Custom Dhikr by Owner
  const handleAddOwnerDhikr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDhikrText.trim()) {
      showToast('error', 'يرجى إدخال نص الذكر أو الدعاء.');
      return;
    }
    const item = {
      id: `owner-dhikr-${Date.now()}`,
      category: 'أذكار عامة',
      text: newDhikrText.trim(),
      count: Math.max(1, Number(newDhikrCount) || 33),
      reference: 'صحيح الأذكار النبوية'
    };
    const updated = [item, ...customAdhkarList];
    setCustomAdhkarList(updated);
    try {
      localStorage.setItem(OWNER_CUSTOM_ADHKAR_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    setNewDhikrText('');
    showToast('success', 'تمت إضافة الذكر الجديد إلى قاعدة بيانات الأذكار.');
  };

  // Manage User Role & Status
  const handleRoleChange = (targetEmail: string, newRole: 'moderator' | 'user') => {
    const res = updateUserRoleAsOwner({
      actorSession: authUser,
      targetEmail,
      newRole
    });
    if (!res.ok) {
      showToast('error', res.message || 'تعذر تحديث صلاحية المستخدم.');
      return;
    }
    setUsersList(loadAllUsersAccounts());
    showToast('success', res.message || 'تم تحديث رتبة وصلاحية المستخدم.');
  };

  const handleToggleUserActive = (
    targetEmail: string,
    currentRole: 'owner' | 'moderator' | 'user',
    currentDisabled?: boolean
  ) => {
    if (currentRole === 'owner') {
      showToast('error', 'لا يمكن تعطيل حساب مالك التطبيق.');
      return;
    }
    const res = updateUserRoleAsOwner({
      actorSession: authUser,
      targetEmail,
      newRole: currentRole,
      disabled: !currentDisabled
    });
    if (!res.ok) {
      showToast('error', res.message || 'تعذر تغيير حالة الحساب.');
      return;
    }
    setUsersList(loadAllUsersAccounts());
    showToast('success', res.message || 'تم تحديث حالة الحساب.');
  };

  const handleDeleteUser = (targetEmail: string) => {
    const res = deleteUserAccountAsOwner({
      actorSession: authUser,
      targetEmail
    });
    if (!res.ok) {
      showToast('error', res.message || 'تعذر حذف الحساب.');
      return;
    }
    setUsersList(loadAllUsersAccounts());
    showToast('success', res.message || 'تم حذف الحساب مع حفظ نسخة احتياطية مسبقة.');
  };

  // Broadcast Notifications
  const handleAddBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBroadcastTitle.trim() || !newBroadcastBody.trim()) {
      showToast('error', 'يرجى إدخال عنوان ونص الإشعار أو رسالة التحديث.');
      return;
    }
    const item: BroadcastNotificationItem = {
      id: `bc-${Date.now()}`,
      title: newBroadcastTitle.trim(),
      body: newBroadcastBody.trim(),
      type: newBroadcastType,
      createdAt: new Date().toISOString(),
      active: true
    };
    const updated = [item, ...broadcasts];
    setBroadcasts(updated);
    try {
      localStorage.setItem(OWNER_BROADCASTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    setNewBroadcastTitle('');
    setNewBroadcastBody('');
    showToast('success', 'تم نشر رسالة التحديث والإشعار العام لجميع مستخدمي التطبيق.');
  };

  // Backup & Export
  const handleCreateManualBackup = async () => {
    const snap = createFullAccountBackup('owner_manual_snapshot');
    const entry: BackupSnapshotLog = {
      id: `bk-${Date.now()}`,
      reason: snap.reason,
      accountsCount: snap.accountsCount,
      createdAt: snap.timestamp
    };
    const nextLogs = [entry, ...localBackups].slice(0, 25);
    setLocalBackups(nextLogs);
    try {
      localStorage.setItem(OWNER_BACKUP_HISTORY_KEY, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }

    if (authUser?.ownerToken) {
      try {
        await fetch('/api/owner/backup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-owner-email': authUser.email,
            'x-owner-token': authUser.ownerToken
          }
        });
      } catch {
        // ignore
      }
    }
    showToast('success', t.instantBackupSuccessMessage);
  };

  const handleDownloadFullDatabaseJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sectionsConfig,
      usersCount: usersList.length,
      users: usersList,
      questionsSummary: {
        totalDeduplicated: deduplicatedPool.length,
        smart200Count: SMART_200_QUIZ_QUESTIONS_DB.length,
        kids200Count: KIDS_200_NEW_QUESTIONS_DB.length,
        customCount: customQuestions.length
      },
      customQuestions,
      customAdhkarList,
      broadcasts
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `turjuman-al-quran-owner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('success', 'تم تصدير وتحميل ملف قاعدة البيانات الكامل (JSON) بنجاح.');
  };

  // Reset Competition Seen History
  const handleResetQuizSeenHistory = () => {
    try {
      localStorage.removeItem('nur_quiz_seen_tracker_v2');
      showToast('success', 'تم تصفير سجل الأسئلة التي ظهرت سابقاً وإعادة تنشيط بنك الأسئلة.');
    } catch {
      // ignore
    }
  };

  const handleOwnerLogout = () => {
    logoutUserAccount();
    onAuthUserChange(null);
    setOwnerEmailInput('');
    setOwnerPasswordInput('');
    setAuthSubMode('login');
  };

  // ============================================================================
  // RENDER 1: OWNER LOGIN & PASSWORD RECOVERY GATE (IF NOT VERIFIED)
  // Strictly:
  // - Empty email field (no pre-filled email, no email displayed anywhere in UI)
  // - Empty password field below it
  // - Clear "نسيت كلمة المرور؟" link directly below password field
  // - NO sovereign security key field or mention anywhere
  // - Submit button titled "تسجيل دخول المالك"
  // ============================================================================
  if (!isOwnerVerified) {
    return (
      <div className="pb-28 pt-2 max-w-xl mx-auto" dir={dir}>
        <div
          className={`rounded-3xl border p-6 sm:p-8 shadow-xl transition-all ${
            isLight
              ? 'bg-[#fdfcf8] border-amber-300/70 text-stone-900 shadow-amber-900/5'
              : 'bg-[#161b18] border-amber-500/25 text-neutral-100 shadow-black/40'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/25 to-emerald-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 shadow-inner">
                <Crown className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold font-serif">
                  {authSubMode === 'login' ? t.loginTitle : t.recoveryRequestTitle}
                </h1>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                  {authSubMode === 'login'
                    ? t.loginSubtitle
                    : t.recoveryRequestSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (authSubMode !== 'login') {
                  setAuthSubMode('login');
                  setRecoveryStatus(null);
                } else {
                  setCurrentView('home');
                }
              }}
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isLight
                  ? 'border-stone-200 hover:bg-stone-100 text-stone-700'
                  : 'border-white/10 hover:bg-white/5 text-neutral-300'
              }`}
              title={t.backTooltip}
            >
              <ArrowRight className={`w-5 h-5 ${isRtl ? '' : 'rotate-180'}`} />
            </button>
          </div>

          {/* SUB-MODE A: OWNER LOGIN FORM */}
          {authSubMode === 'login' && (
            <>
              {verifyError && (
                <div
                  className={`mb-5 rounded-2xl border p-3.5 text-xs flex items-start gap-2.5 ${
                    isLight
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-red-500/40 bg-red-500/10 text-red-300'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{verifyError}</span>
                </div>
              )}

              {verifySuccess && (
                <div
                  className={`mb-5 rounded-2xl border p-3.5 text-xs flex items-start gap-2.5 ${
                    isLight
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{verifySuccess}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOwnerSubmit} className="space-y-4" autoComplete="off">
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-85">
                    {t.emailLabel}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    required
                    autoComplete="off"
                    value={ownerEmailInput}
                    onChange={(e) => setOwnerEmailInput(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none transition-colors ${
                      isLight
                        ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                        : 'bg-black/40 border-white/15 text-white focus:border-amber-400'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-85">
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      autoComplete="new-password"
                      value={ownerPasswordInput}
                      onChange={(e) => setOwnerPasswordInput(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className={`w-full rounded-xl border px-4 py-3 ${isRtl ? 'pl-11 pr-4' : 'pr-11 pl-4'} text-sm focus:outline-none transition-colors ${
                        isLight
                          ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                          : 'bg-black/40 border-white/15 text-white focus:border-amber-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`absolute ${isRtl ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-neutral-400 hover:text-amber-500 cursor-pointer`}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Directly below password field: clear "Forgot Password?" link */}
                  <div className="mt-2.5 flex justify-start">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyError(null);
                        setVerifySuccess(null);
                        setRecoveryStatus(null);
                        setRecoveryEmailInput('');
                        setAuthSubMode('forgot-request');
                      }}
                      className={`text-xs font-bold underline underline-offset-4 transition-colors cursor-pointer ${
                        isLight
                          ? 'text-amber-800 hover:text-amber-950'
                          : 'text-amber-400 hover:text-amber-300'
                      }`}
                    >
                      {t.forgotPasswordLink}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full py-3.5 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isVerifying ? t.verifyingButton : t.loginButton}</span>
                </button>
              </form>

              {/* Owner claim: secret phrase, then email + phone, then code */}
              <div className="mt-8 border-t border-amber-500/25 pt-6">
                <p className={`text-xs font-bold mb-3 ${isLight ? 'text-stone-700' : 'text-neutral-300'}`}>
                  تثبيت المالك أول مرة
                </p>
                {claimStatus && (
                  <div className={`mb-4 rounded-2xl border p-3.5 text-xs ${claimStatus.type === 'success' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800'}`}>
                    {claimStatus.text}
                  </div>
                )}
                {!claimCodeSent ? (
                  <form onSubmit={handleStartOwnerClaim} className="space-y-3" autoComplete="off">
                    <input
                      type="password"
                      dir="ltr"
                      autoComplete="off"
                      value={claimPhraseInput}
                      onChange={(e) => setClaimPhraseInput(e.target.value)}
                      placeholder="الكلمة المشفرة"
                      className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none ${isLight ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600' : 'bg-black/40 border-white/15 text-white focus:border-amber-400'}`}
                    />
                    {claimPhraseInput.length > 0 && (
                      <>
                        <input
                          type="email"
                          dir="ltr"
                          required
                          autoComplete="off"
                          value={claimEmailInput}
                          onChange={(e) => setClaimEmailInput(e.target.value)}
                          placeholder="الإيميل الشخصي"
                          className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none ${isLight ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600' : 'bg-black/40 border-white/15 text-white focus:border-amber-400'}`}
                        />
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          autoComplete="off"
                          value={claimPhoneInput}
                          onChange={(e) => setClaimPhoneInput(e.target.value)}
                          placeholder="رقم الهاتف"
                          className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none ${isLight ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600' : 'bg-black/40 border-white/15 text-white focus:border-amber-400'}`}
                        />
                        <input
                          type="password"
                          dir="ltr"
                          required
                          autoComplete="new-password"
                          value={claimPasswordInput}
                          onChange={(e) => setClaimPasswordInput(e.target.value)}
                          placeholder="كلمة مرور جديدة للمالك"
                          className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none ${isLight ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600' : 'bg-black/40 border-white/15 text-white focus:border-amber-400'}`}
                        />
                        <button
                          type="submit"
                          disabled={isClaimLoading}
                          className="w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-sm cursor-pointer"
                        >
                          إرسال كود الموافقة
                        </button>
                      </>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handleConfirmOwnerClaim} className="space-y-3" autoComplete="off">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      required
                      autoComplete="one-time-code"
                      value={claimCodeInput}
                      onChange={(e) => setClaimCodeInput(e.target.value)}
                      placeholder="كود الموافقة"
                      className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none ${isLight ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600' : 'bg-black/40 border-white/15 text-white focus:border-amber-400'}`}
                    />
                    <button
                      type="submit"
                      disabled={isClaimLoading}
                      className="w-full py-3 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-sm cursor-pointer"
                    >
                      تثبيت المالك
                    </button>
                  </form>
                )}
              </div>

            </>
          )}

          {/* SUB-MODE B: FORGOT PASSWORD — STEP 1 (VERIFY EMAIL OWNERSHIP & SEND RESET LINK) */}
          {authSubMode === 'forgot-request' && (
            <div className="space-y-4">
              <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
                {t.recoveryRequestDesc}
              </p>

              {recoveryStatus && (
                <div
                  className={`rounded-2xl border p-3.5 text-xs flex items-start gap-2.5 ${
                    recoveryStatus.type === 'success'
                      ? isLight
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : isLight
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-red-500/40 bg-red-500/10 text-red-300'
                  }`}
                >
                  {recoveryStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  )}
                  <span>{recoveryStatus.text}</span>
                </div>
              )}

              <form onSubmit={handleRequestOwnerReset} className="space-y-4" autoComplete="off">
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-85">
                    {t.recoveryEmailLabel}
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      dir="ltr"
                      required
                      autoComplete="off"
                      value={recoveryEmailInput}
                      onChange={(e) => setRecoveryEmailInput(e.target.value)}
                      placeholder={t.recoveryEmailPlaceholder}
                      className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none transition-colors ${
                        isLight
                          ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                          : 'bg-black/40 border-white/15 text-white focus:border-amber-400'
                      }`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isRecoveryLoading}
                  className="w-full py-3.5 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>
                    {isRecoveryLoading
                      ? t.sendingRecoveryButton
                      : t.sendRecoveryButton}
                  </span>
                </button>
              </form>


              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthSubMode('login');
                    setRecoveryStatus(null);
                  }}
                  className={`text-xs font-bold underline underline-offset-4 cursor-pointer ${
                    isLight ? 'text-stone-600 hover:text-stone-900' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {t.backToLoginLink}
                </button>
              </div>
            </div>
          )}

          {/* SUB-MODE C: FORGOT PASSWORD — STEP 2 (COMPLETE RESET WITH VERIFIED TOKEN) */}
          {authSubMode === 'forgot-reset' && (
            <div className="space-y-4">
              <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
                {t.recoveryResetDesc}
              </p>

              {recoveryStatus && (
                <div
                  className={`rounded-2xl border p-3.5 text-xs flex items-start gap-2.5 ${
                    recoveryStatus.type === 'success'
                      ? isLight
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : isLight
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-red-500/40 bg-red-500/10 text-red-300'
                  }`}
                >
                  {recoveryStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  )}
                  <span>{recoveryStatus.text}</span>
                </div>
              )}

              <form onSubmit={handleCompleteOwnerReset} className="space-y-4" autoComplete="off">
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-85">
                    {t.newPasswordLabel}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    required
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    placeholder={t.newPasswordPlaceholder}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none transition-colors ${
                      isLight
                        ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                        : 'bg-black/40 border-white/15 text-white focus:border-amber-400'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-85">
                    {t.confirmPasswordLabel}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    required
                    value={confirmResetPassword}
                    onChange={(e) => setConfirmResetPassword(e.target.value)}
                    placeholder={t.confirmPasswordPlaceholder}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none transition-colors ${
                      isLight
                        ? 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                        : 'bg-black/40 border-white/15 text-white focus:border-amber-400'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isRecoveryLoading}
                  className="w-full py-3.5 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isRecoveryLoading ? t.savingNewPasswordButton : t.saveNewPasswordButton}
                  </span>
                </button>
              </form>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthSubMode('login');
                    setRecoveryStatus(null);
                  }}
                  className={`text-xs font-bold underline underline-offset-4 cursor-pointer ${
                    isLight ? 'text-stone-600 hover:text-stone-900' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {t.backToLoginLink}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER 2: VERIFIED OWNER FULL CONTROL DASHBOARD (100% CONTROL)
  // ============================================================================
  const ownerTabs: Array<{ id: OwnerTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t.tabOverview, icon: <Activity className="w-4 h-4" /> },
    { id: 'sections', label: t.tabSections, icon: <Layers className="w-4 h-4" /> },
    { id: 'questions', label: t.tabQuestions, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'hadith-encyclopedia', label: t.tabHadith, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'islamic-library', label: t.tabLibrary, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'kids-encyclopedias', label: t.tabKids, icon: <Users className="w-4 h-4" /> },
    { id: 'sunnah-bidah', label: t.tabSunnahBidah, icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'translations', label: t.tabTranslations, icon: <Globe className="w-4 h-4" /> },
    { id: 'competitions', label: t.tabCompetitions, icon: <Trophy className="w-4 h-4" /> },
    { id: 'users', label: t.tabUsers, icon: <Users className="w-4 h-4" /> },
    { id: 'broadcasts', label: t.tabBroadcasts, icon: <Bell className="w-4 h-4" /> },
    { id: 'database', label: t.tabDatabase, icon: <Database className="w-4 h-4" /> }
  ];

  return (
    <div className="pb-28 pt-2 space-y-5" dir={dir}>
      {/* Top Banner */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 relative overflow-hidden ${
          isLight
            ? 'bg-gradient-to-l from-amber-50/70 via-[#fdfcf8] to-emerald-50/70 border-amber-300/70 text-stone-900'
            : 'bg-gradient-to-l from-[#1a221d] via-[#151b18] to-[#121915] border-amber-500/25 text-neutral-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 shadow-lg">
              <Crown className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {t.bannerBadge}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif mt-1">
                {t.bannerTitle}
              </h1>
              <p className="text-xs opacity-75 mt-0.5">
                {t.bannerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateManualBackup}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.instantBackupButton}</span>
            </button>
            <button
              type="button"
              onClick={handleOwnerLogout}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isLight
                  ? 'border-stone-300 bg-white hover:bg-stone-100 text-stone-800'
                  : 'border-white/15 bg-white/5 hover:bg-white/10 text-neutral-200'
              }`}
            >
              {t.logoutButton}
            </button>
          </div>
        </div>
      </div>

      {/* Status Toast Banner */}
      {statusBanner && (
        <div
          className={`rounded-2xl border p-4 text-xs font-bold flex items-center justify-between ${
            statusBanner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-red-500/15 border-red-500/40 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {ownerTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap flex items-center gap-2 border transition-all cursor-pointer ${
                active
                  ? 'bg-[#3d7259] text-white border-[#4f8c70] shadow-sm'
                  : isLight
                  ? 'bg-[#fdfcf8] border-stone-200 text-stone-700 hover:bg-stone-100'
                  : 'bg-[#161b18] border-white/[0.08] text-neutral-300 hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TAB 1: OVERVIEW & STATISTICS
      ===================================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div
              className={`rounded-2xl border p-4 ${
                isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] opacity-70 mb-1">{t.cardTotalQuestionsTitle}</div>
              <div className="text-2xl font-bold text-amber-500 font-mono">
                {formatOwnerNumber(ALL_DATABASE_QUESTIONS.length + customQuestions.length, language)}
              </div>
              <div className="text-[11px] text-emerald-500 mt-1">
                {t.cardTotalQuestionsSub(formatOwnerNumber(deduplicatedPool.length, language))}
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] opacity-70 mb-1">{t.cardSmartQuestionsTitle}</div>
              <div className="text-2xl font-bold text-emerald-500 font-mono">
                {formatOwnerNumber(SMART_200_QUIZ_QUESTIONS_DB.length, language)}
              </div>
              <div className="text-[11px] opacity-75 mt-1">
                {t.cardSmartQuestionsSub}
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] opacity-70 mb-1">{t.cardKidsQuestionsTitle}</div>
              <div className="text-2xl font-bold text-amber-500 font-mono">
                {formatOwnerNumber(KIDS_200_NEW_QUESTIONS_DB.length, language)}
              </div>
              <div className="text-[11px] opacity-75 mt-1">
                {t.cardKidsQuestionsSub}
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] opacity-70 mb-1">{t.cardAccountsTitle}</div>
              <div className="text-2xl font-bold text-emerald-500 font-mono">
                {formatOwnerNumber(serverStats?.totalUsers ?? usersList.length, language)}
              </div>
              <div className="text-[11px] opacity-75 mt-1">
                {t.cardAccountsSub(formatOwnerNumber(serverStats?.totalBackups ?? localBackups.length, language))}
              </div>
            </div>
          </div>

          {/* Hierarchy & Security Guarantee Card */}
          <div
            className={`rounded-3xl border p-5 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <h3 className="text-base font-bold mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <span>{t.hierarchyTitle}</span>
            </h3>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                <div className="font-bold text-amber-500 mb-1">{t.hierarchyItem1Title}</div>
                <p className="opacity-85 leading-relaxed">
                  {t.hierarchyItem1Desc}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                <div className="font-bold text-emerald-500 mb-1">{t.hierarchyItem2Title}</div>
                <p className="opacity-85 leading-relaxed">
                  {t.hierarchyItem2Desc}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <div className="font-bold mb-1">{t.hierarchyItem3Title}</div>
                <p className="opacity-85 leading-relaxed">
                  {t.hierarchyItem3Desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: APP SECTIONS MANAGEMENT
      ===================================================================== */}
      {activeTab === 'sections' && (
        <div
          className={`rounded-3xl border p-5 space-y-4 ${
            isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">إدارة جميع أقسام تطبيق «ترجمان القرآن»</h3>
              <p className="text-xs opacity-70">
                يمكنك فتح أي قسم مباشرة أو التحكم في تفعيله وإبرازه في الواجهة الرئيسية.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {sectionsConfig.map((sec) => (
              <div
                key={sec.id}
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/30 border-white/10'
                }`}
              >
                <div>
                  <div className="font-bold text-sm flex items-center gap-2">
                    <span>{sec.title}</span>
                    {sec.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-500 border border-amber-500/30">
                        مميز
                      </span>
                    )}
                  </div>
                  <p className="text-xs opacity-70 mt-0.5">{sec.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSection(sec.id, 'featured')}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                      sec.featured
                        ? 'bg-amber-500/20 text-amber-500 border-amber-500/40'
                        : 'bg-white/5 text-neutral-400 border-white/10'
                    }`}
                  >
                    {sec.featured ? 'مميز ✓' : 'إبراز'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView(sec.id)}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600/25 text-emerald-500 border border-emerald-500/35 hover:bg-emerald-600/35 cursor-pointer"
                  >
                    فتح القسم
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Live Channels URLs Management Panel */}
          <div
            className={`mt-6 pt-5 border-t space-y-4 ${
              isLight ? 'border-stone-200' : 'border-white/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                  <Tv className="w-5 h-5 text-amber-500" />
                  <span>إدارة روابط القنوات المباشرة (مكة المكرمة والمدينة المنورة)</span>
                </h4>
                <p className="text-xs opacity-75 mt-1">
                  حدّث روابط مشغل YouTube الرسمي المضمّن، أو روابط البث المباشر (HLS .m3u8)، أو روابط البث الصوتي المستقل في أي وقت دون تحديث التطبيق.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetLiveChannels}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    isLight
                      ? 'bg-stone-100 border-stone-300 text-stone-800 hover:bg-stone-200'
                      : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                  }`}
                >
                  استعادة الافتراضي
                </button>
                <button
                  type="button"
                  onClick={handleSaveLiveChannels}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold cursor-pointer shadow-sm"
                >
                  حفظ روابط القنوات
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {liveChannels.map((ch) => (
                <div
                  key={ch.id}
                  className={`rounded-2xl border p-4 space-y-3 text-xs ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/35 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/10 dark:border-white/10">
                    <span className="font-extrabold text-sm text-amber-500">
                      {ch.titleAr}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentView('channels')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold cursor-pointer"
                    >
                      معاينة القناة
                    </button>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      رابط YouTube الرسمي (Embed أو Watch URL — يُضبط تلقائياً بدون تشغيل تلقائي):
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={ch.youtubeEmbedUrl}
                      onChange={(e) =>
                        handleUpdateLiveChannelField(ch.id, 'youtubeEmbedUrl', e.target.value)
                      }
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] ${
                        isLight
                          ? 'bg-white border-stone-300 text-stone-900'
                          : 'bg-neutral-900 border-white/15 text-neutral-100'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      رابط YouTube الاحتياطي (Backup Embed URL):
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={ch.backupYoutubeEmbedUrl}
                      onChange={(e) =>
                        handleUpdateLiveChannelField(ch.id, 'backupYoutubeEmbedUrl', e.target.value)
                      }
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] ${
                        isLight
                          ? 'bg-white border-stone-300 text-stone-900'
                          : 'bg-neutral-900 border-white/15 text-neutral-100'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      رابط البث المباشر الرسمي للهيئة (HLS .m3u8):
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={ch.hlsStreamUrl}
                      onChange={(e) =>
                        handleUpdateLiveChannelField(ch.id, 'hlsStreamUrl', e.target.value)
                      }
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] ${
                        isLight
                          ? 'bg-white border-stone-300 text-stone-900'
                          : 'bg-neutral-900 border-white/15 text-neutral-100'
                      }`}
                    />
                  </div>

                  <div className="pt-1">
                    <label className="flex items-center gap-2 font-bold cursor-pointer mb-1.5">
                      <input
                        type="checkbox"
                        checked={ch.hasIndependentAudio}
                        onChange={(e) =>
                          handleUpdateLiveChannelField(
                            ch.id,
                            'hasIndependentAudio',
                            e.target.checked
                          )
                        }
                        className="rounded border-amber-500 text-amber-600 focus:ring-amber-500"
                      />
                      <span>يتوفر مصدر بث صوتي مستقل (إذاعة مباشرة بدون فيديو)</span>
                    </label>
                    {ch.hasIndependentAudio && (
                      <input
                        type="url"
                        dir="ltr"
                        placeholder="https://stream.radiojar.com/..."
                        value={ch.audioStreamUrl}
                        onChange={(e) =>
                          handleUpdateLiveChannelField(ch.id, 'audioStreamUrl', e.target.value)
                        }
                        className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] ${
                          isLight
                            ? 'bg-white border-stone-300 text-stone-900'
                            : 'bg-neutral-900 border-white/15 text-neutral-100'
                        }`}
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      الرابط الرسمي الخارجي للقناة:
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={ch.officialExternalUrl}
                      onChange={(e) =>
                        handleUpdateLiveChannelField(ch.id, 'officialExternalUrl', e.target.value)
                      }
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-[11px] ${
                        isLight
                          ? 'bg-white border-stone-300 text-stone-900'
                          : 'bg-neutral-900 border-white/15 text-neutral-100'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Supervisor Review & Approval Panel for Surah Virtues (ف) and Reasons for Revelation (س) */}
          <div
            className={`mt-6 pt-5 border-t space-y-4 ${
              isLight ? 'border-stone-200' : 'border-white/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-500" />
                  <span>إدارة واعتماد قاعدة بيانات فضائل السور (ف) وأسباب النزول (س) — 114 سورة</span>
                </h4>
                <p className="text-xs opacity-75 mt-1">
                  لا يظهر للمستخدمين في دائرتي (ف) و(س) داخل المصحف إلا الروايات المعتمدة (Approved) الموثقة بالصحابي والمصدر ورقم الحديث وحكم العالم.
                </p>
              </div>

              <select
                value={filterSurahNum}
                onChange={(e) => setFilterSurahNum(Number(e.target.value))}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  isLight
                    ? 'bg-stone-50 border-stone-300 text-stone-900'
                    : 'bg-neutral-900 border-white/15 text-neutral-100'
                }`}
              >
                <option value={0}>جميع السور الموثقة ({scholarlyRecords.length} رواية)</option>
                {SURAHS_LIST.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. سورة {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Add New Verified Record Form */}
            <form
              onSubmit={handleAddScholarlyRecord}
              className={`rounded-2xl border p-4 space-y-3 text-xs ${
                isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/35 border-white/10'
              }`}
            >
              <div className="font-extrabold text-amber-500">
                إضافة رواية موثقة جديدة للمراجعة والاعتماد
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">السورة</label>
                  <select
                    value={newRecSurah}
                    onChange={(e) => setNewRecSurah(Number(e.target.value))}
                    className={`w-full rounded-xl border px-2.5 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    {SURAHS_LIST.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">النوع</label>
                  <select
                    value={newRecType}
                    onChange={(e) => setNewRecType(e.target.value as ScholarlyEntryType)}
                    className={`w-full rounded-xl border px-2.5 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    <option value="virtue">(ف) فضل السورة</option>
                    <option value="reason">(س) سبب النزول</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">النطاق</label>
                  <select
                    value={newRecScope}
                    onChange={(e) => setNewRecScope(e.target.value as ScholarlyScope)}
                    className={`w-full rounded-xl border px-2.5 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    <option value="full-surah">السورة كاملة</option>
                    <option value="specific-ayat">آيات محددة منها</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">الدرجة الحديثية</label>
                  <select
                    value={newRecGrade}
                    onChange={(e) =>
                      setNewRecGrade(e.target.value as SurahScholarlyRecord['grade'])
                    }
                    className={`w-full rounded-xl border px-2.5 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  >
                    <option value="متفق عليه (صحيح)">متفق عليه (صحيح)</option>
                    <option value="صحيح">صحيح</option>
                    <option value="حسن صحيح">حسن صحيح</option>
                    <option value="حسن">حسن</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">بيان النطاق (مثال: الآية 255)</label>
                  <input
                    type="text"
                    value={newRecScopeLabel}
                    onChange={(e) => setNewRecScopeLabel(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الصحابي الراوي</label>
                  <input
                    type="text"
                    placeholder="مثال: أبو هريرة رضي الله عنه"
                    value={newRecNarrator}
                    onChange={(e) => setNewRecNarrator(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">المصدر الأصلي (الكتاب)</label>
                  <input
                    type="text"
                    placeholder="مثال: صحيح مسلم"
                    value={newRecBook}
                    onChange={(e) => setNewRecBook(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">رقم الحديث أو الجزء والصفحة</label>
                  <input
                    type="text"
                    placeholder="مثال: حديث رقم 780"
                    value={newRecNumber}
                    onChange={(e) => setNewRecNumber(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">العالم المصحح/المحسن ومرجعه</label>
                  <input
                    type="text"
                    placeholder="مثال: الإمام مسلم في صحيحه (1/539)"
                    value={newRecScholar}
                    onChange={(e) => setNewRecScholar(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">مرجع التحقق العلمي</label>
                  <input
                    type="text"
                    placeholder="مثال: صحيح مسلم — كتاب صلاة المسافرين، رقم 780"
                    value={newRecVerifyRef}
                    onChange={(e) => setNewRecVerifyRef(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 ${
                      isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">نص الحديث أو رواية سبب النزول كاملاً</label>
                <textarea
                  rows={2}
                  value={newRecText}
                  onChange={(e) => setNewRecText(e.target.value)}
                  placeholder="أدخل النص الموثق كاملاً..."
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isLight ? 'bg-white border-stone-300' : 'bg-neutral-900 border-white/15'
                  }`}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold cursor-pointer"
                >
                  إضافة واعتماد الرواية الموثقة
                </button>
              </div>
            </form>

            {/* List of Records with Approve / Suspend Controls */}
            <div className="max-h-96 overflow-y-auto space-y-2.5 pr-1">
              {scholarlyRecords
                .filter((r) => filterSurahNum === 0 || r.surahNumber === filterSurahNum)
                .map((rec) => {
                  const sMeta = SURAHS_LIST.find((s) => s.number === rec.surahNumber);
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-2xl border p-3.5 text-xs space-y-2 ${
                        isLight ? 'bg-white border-stone-200' : 'bg-black/30 border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-extrabold">
                          <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            سورة {sMeta?.name || rec.surahNumber}
                          </span>
                          <span>
                            {rec.type === 'virtue' ? '(ف) فضل السورة' : '(س) سبب النزول'} ·{' '}
                            {rec.ayatScopeLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-lg font-bold ${
                              rec.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {rec.status === 'approved' ? 'معتمد ومنشور ✓' : 'معلّق (غير معروض)'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleScholarlyStatus(
                                rec.id,
                                rec.status === 'approved' ? 'pending' : 'approved'
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                              rec.status === 'approved'
                                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            }`}
                          >
                            {rec.status === 'approved' ? 'إلغاء الاعتماد' : 'اعتماد ونشر'}
                          </button>
                        </div>
                      </div>

                      <p className="font-quran text-sm leading-relaxed opacity-90">
                        {rec.narrationText}
                      </p>

                      <div className="text-[11px] opacity-75 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>الراوي: {rec.companionNarrator}</span>
                        <span>•</span>
                        <span>
                          المصدر: {rec.sourceBook} ({rec.hadithOrPageNumber})
                        </span>
                        <span>•</span>
                        <span>الدرجة: {rec.grade} ({rec.gradingScholarAndRef})</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: QUESTIONS & ADHKAR MANAGEMENT
      ===================================================================== */}
      {activeTab === 'questions' && (
        <div className="space-y-5">
          {/* Add New Question Form */}
          <div
            className={`rounded-3xl border p-5 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <h3 className="text-base font-bold mb-3 flex items-center gap-2">
              <Plus className="w-5 h-5 text-amber-500" />
              <span>إضافة سؤال جديد إلى قاعدة البيانات</span>
            </h3>
            <form onSubmit={handleAddOwnerQuestion} className="space-y-3 text-xs">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">نص السؤال</label>
                  <input
                    type="text"
                    value={newQText}
                    onChange={(e) => setNewQText(e.target.value)}
                    placeholder="اكتب السؤال الديني بوضوح..."
                    className={`w-full rounded-xl border px-3.5 py-2.5 ${
                      isLight
                        ? 'bg-stone-50 border-stone-300 text-stone-900'
                        : 'bg-black/40 border-white/15 text-white'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold mb-1">التصنيف</label>
                    <select
                      value={newQCategory}
                      onChange={(e) => setNewQCategory(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2.5 ${
                        isLight
                          ? 'bg-stone-50 border-stone-300 text-stone-900'
                          : 'bg-black/40 border-white/15 text-white'
                      }`}
                    >
                      {QUIZ_CATEGORIES_META.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">الصعوبة</label>
                    <select
                      value={newQDifficulty}
                      onChange={(e) =>
                        setNewQDifficulty(e.target.value as 'easy' | 'medium' | 'hard')
                      }
                      className={`w-full rounded-xl border px-2.5 py-2.5 ${
                        isLight
                          ? 'bg-stone-50 border-stone-300 text-stone-900'
                          : 'bg-black/40 border-white/15 text-white'
                      }`}
                    >
                      <option value="easy">سهل</option>
                      <option value="medium">متوسط</option>
                      <option value="hard">متقدم</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctAnswerIdx"
                      checked={newQAnswerIndex === idx}
                      onChange={() => setNewQAnswerIndex(idx)}
                      className="accent-emerald-500"
                    />
                    <input
                      type="text"
                      value={newQOptions[idx]}
                      onChange={(e) => {
                        const copy: [string, string, string, string] = [...newQOptions] as [
                          string,
                          string,
                          string,
                          string
                        ];
                        copy[idx] = e.target.value;
                        setNewQOptions(copy);
                      }}
                      placeholder={`الخيار ${idx + 1} ${
                        newQAnswerIndex === idx ? '(الإجابة الصحيحة)' : ''
                      }`}
                      className={`w-full rounded-xl border px-3 py-2 ${
                        newQAnswerIndex === idx
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : isLight
                          ? 'bg-stone-50 border-stone-300'
                          : 'bg-black/40 border-white/15'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newQSource}
                  onChange={(e) => setNewQSource(e.target.value)}
                  placeholder="المرجع أو الدليل الشرعي (مثال: صحيح البخاري)"
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isLight
                      ? 'bg-stone-50 border-stone-300'
                      : 'bg-black/40 border-white/15'
                  }`}
                />
                <input
                  type="text"
                  value={newQExplain}
                  onChange={(e) => setNewQExplain(e.target.value)}
                  placeholder="الشرح التعليمي المختصر..."
                  className={`w-full rounded-xl border px-3 py-2 ${
                    isLight
                      ? 'bg-stone-50 border-stone-300'
                      : 'bg-black/40 border-white/15'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold hover:bg-amber-400 transition-all cursor-pointer"
              >
                حفظ السؤال في قاعدة البيانات
              </button>
            </form>
          </div>

          {/* Browse & Inspect Questions Bank */}
          <div
            className={`rounded-3xl border p-5 space-y-4 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setQuestionFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    questionFilter === 'all'
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  كل الأسئلة ({deduplicatedPool.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionFilter('smart200')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    questionFilter === 'smart200'
                      ? 'bg-emerald-500 text-black border-emerald-400'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  ٢٠٠ سؤال المسابقات الجديدة ({SMART_200_QUIZ_QUESTIONS_DB.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionFilter('kids200')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    questionFilter === 'kids200'
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  ٢٠٠ سؤال تعليم الأطفال الجديدة ({KIDS_200_NEW_QUESTIONS_DB.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionFilter('custom')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    questionFilter === 'custom'
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  أسئلة المالك المخصصة ({customQuestions.length})
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={questionSearch}
                  onChange={(e) => setQuestionSearch(e.target.value)}
                  placeholder="ابحث في بنك الأسئلة..."
                  className={`w-full rounded-xl border pr-9 pl-3 py-2 text-xs ${
                    isLight
                      ? 'bg-stone-50 border-stone-300'
                      : 'bg-black/40 border-white/15'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredQuestions.slice(0, 40).map((q) => (
                <div
                  key={q.id}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/30 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm">{q.question}</div>
                    {q.id.startsWith('owner-q-') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomQuestion(q.id)}
                        className="text-red-400 hover:text-red-300 p-1"
                        title="حذف السؤال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-2">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          idx === q.correctIndex
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-500 font-bold'
                            : 'border-white/10 opacity-75'
                        }`}
                      >
                        {idx + 1}. {opt}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-65 mt-2">
                    <span>المرجع: {q.source}</span>
                    <span>
                      التصنيف: {q.category} | الصعوبة: {q.difficulty}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Custom Dhikr */}
          <div
            className={`rounded-3xl border p-5 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <h3 className="text-base font-bold mb-2">
              إدارة الأذكار والأدعية ({ADHKAR_CATEGORIES.length} قسماً + {customAdhkarList.length} ذكر مخصص)
            </h3>
            <form onSubmit={handleAddOwnerDhikr} className="grid sm:grid-cols-4 gap-2.5 text-xs">
              <input
                type="text"
                value={newDhikrText}
                onChange={(e) => setNewDhikrText(e.target.value)}
                placeholder="نص الذكر أو الدعاء النبوي..."
                className={`sm:col-span-2 rounded-xl border px-3 py-2 ${
                  isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                }`}
              />
              <input
                type="number"
                value={newDhikrCount}
                onChange={(e) => setNewDhikrCount(Number(e.target.value))}
                placeholder="التكرار"
                className={`rounded-xl border px-3 py-2 ${
                  isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                }`}
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 text-white font-bold px-4 py-2 hover:bg-emerald-500 cursor-pointer"
              >
                إضافة الذكر
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: COMPETITIONS, ROOMS & COLLECTIVE DHIKR
      ===================================================================== */}
      {activeTab === 'competitions' && (
        <div
          className={`rounded-3xl border p-5 space-y-4 ${
            isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
          }`}
        >
          <h3 className="text-base font-bold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>إدارة المسابقات الدينية والغرف الجماعية والذكر الجماعي</span>
          </h3>

          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-2">
              <div className="font-bold text-sm text-amber-500">محرك المسابقات الفوري</div>
              <p className="opacity-75 leading-relaxed">
                يعمل بالتحميل المسبق الذكي (Preloading) والتخزين المؤقت (Caching) لمنع أي تأخير عند الدخول.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCurrentView('quiz')}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 text-black font-bold cursor-pointer"
                >
                  فتح المسابقات
                </button>
                <button
                  type="button"
                  onClick={handleResetQuizSeenHistory}
                  className="px-3 py-1.5 rounded-xl border border-white/15 hover:bg-white/10 cursor-pointer"
                >
                  إعادة تنشيط الأسئلة
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-2">
              <div className="font-bold text-sm text-emerald-500">موسوعة تعليم الأطفال</div>
              <p className="opacity-75 leading-relaxed">
                تضم ٢٠٠ سؤال منهجي جديد على منهج أهل السنة والجماعة موزعة على ٧ مجالات و٣ مستويات صعوبة.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('kids')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-black font-bold cursor-pointer"
              >
                فتح قسم تعليم الأطفال
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-2">
              <div className="font-bold text-sm text-amber-400">حملات الذكر الجماعي</div>
              <p className="opacity-75 leading-relaxed">
                إدارة حملات المليون استغفار والصلاة على النبي ﷺ والتسبيح الجماعي المشترك.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('dhikr-group')}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold cursor-pointer"
              >
                فتح الذكر الجماعي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: USERS & PERMISSIONS MANAGEMENT
      ===================================================================== */}
      {activeTab === 'users' && (
        <div
          className={`rounded-3xl border p-5 space-y-4 ${
            isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-500" />
                <span>إدارة المستخدمين وتحديد الصلاحيات ({usersList.length})</span>
              </h3>
              <p className="text-xs opacity-70">
                تفعيل أو إيقاف الحسابات، ترقية المشرفين، وحماية حساب المالك من أي تعديل.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو الرتبة..."
                className={`w-full rounded-xl border pr-9 pl-3 py-2 text-xs ${
                  isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                }`}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredUsers.map((u) => {
              const isOwnerRow = u.role === 'owner';
              return (
                <div
                  key={u.id}
                  className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                    isOwnerRow
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : isLight
                      ? 'bg-stone-50 border-stone-200'
                      : 'bg-black/30 border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm">{u.fullName}</span>
                      {!isOwnerRow && (
                        <span className="text-xs font-mono opacity-75" dir="ltr">
                          {u.email}
                        </span>
                      )}
                      {isOwnerRow ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
                          مالك التطبيق
                        </span>
                      ) : u.role === 'moderator' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          مشرف (Moderator)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-white/10">
                          مستخدم (User)
                        </span>
                      )}
                      {u.disabled && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-500/20 text-red-400">
                          موقوف مؤقتاً
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] opacity-65 mt-1">
                      تاريخ الانضمام: {new Date(u.createdAt).toLocaleDateString('ar-SA')} | آخر صفحة بالمصحف:{' '}
                      {u.profileData?.mushafLastPage || 24}
                    </div>
                  </div>

                  {isOwnerRow ? (
                    <div className="text-xs text-amber-500 font-bold flex items-center gap-1.5">
                      <Lock className="w-4 h-4" />
                      <span>حساب المالك الأعلى (غير قابل للتعديل أو الإيقاف)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          handleRoleChange(
                            u.email,
                            u.role === 'moderator' ? 'user' : 'moderator'
                          )
                        }
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border border-amber-500/35 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                      >
                        {u.role === 'moderator' ? 'إلغاء الإشراف' : 'ترقية لمشرف'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u.email, u.role, u.disabled)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          u.disabled
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {u.disabled ? 'تفعيل الحساب' : 'إيقاف الحساب'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u.email)}
                        className="p-1.5 rounded-xl border border-red-500/35 bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                        title="حذف الحساب"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: BROADCAST NOTIFICATIONS & GENERAL SETTINGS
      ===================================================================== */}
      {activeTab === 'broadcasts' && (
        <div className="space-y-5">
          <div
            className={`rounded-3xl border p-5 space-y-4 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <h3 className="text-base font-bold flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              <span>إرسال إشعار عام أو رسالة تحديث للمستخدمين</span>
            </h3>

            <form onSubmit={handleAddBroadcast} className="space-y-3 text-xs">
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newBroadcastTitle}
                  onChange={(e) => setNewBroadcastTitle(e.target.value)}
                  placeholder="عنوان الإشعار أو التحديث..."
                  className={`sm:col-span-2 rounded-xl border px-3.5 py-2.5 ${
                    isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                  }`}
                />
                <select
                  value={newBroadcastType}
                  onChange={(e) =>
                    setNewBroadcastType(
                      e.target.value as 'update' | 'announcement' | 'reminder'
                    )
                  }
                  className={`rounded-xl border px-3 py-2.5 ${
                    isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                  }`}
                >
                  <option value="update">تحديث جديد في التطبيق</option>
                  <option value="announcement">إعلان إداري من المالك</option>
                  <option value="reminder">تذكير إيماني عام</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={newBroadcastBody}
                onChange={(e) => setNewBroadcastBody(e.target.value)}
                placeholder="محتوى الرسالة أو التحديث..."
                className={`w-full rounded-xl border px-3.5 py-2.5 ${
                  isLight ? 'bg-stone-50 border-stone-300' : 'bg-black/40 border-white/15'
                }`}
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold hover:bg-amber-400 cursor-pointer"
              >
                نشر الإشعار لجميع المستخدمين
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {broadcasts.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-amber-500">{b.title}</div>
                    <p className="opacity-85 mt-1">{b.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = broadcasts.filter((x) => x.id !== b.id);
                      setBroadcasts(next);
                      localStorage.setItem(OWNER_BROADCASTS_STORAGE_KEY, JSON.stringify(next));
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: DATABASE & AUTOMATIC BACKUPS
      ===================================================================== */}
      {activeTab === 'database' && (
        <div
          className={`rounded-3xl border p-5 space-y-4 ${
            isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-500" />
                <span>إدارة قاعدة البيانات والنسخ الاحتياطي التلقائي</span>
              </h3>
              <p className="text-xs opacity-70">
                جميع الحسابات والأسئلة والأذكار والنقاط محفوظة مع نسخ احتياطي تلقائي قبل أي تعديل.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCreateManualBackup}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-black hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إنشاء نسخة احتياطية الآن</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFullDatabaseJson}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تحميل قاعدة البيانات (JSON)</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold opacity-80">
              سجل النسخ الاحتياطية المحفوظة ({localBackups.length})
            </div>
            {localBackups.length === 0 ? (
              <div className="text-xs opacity-60 py-4">
                لا توجد نسخ احتياطية يدوية مسجلة بعد. اضغط «إنشاء نسخة احتياطية الآن» لحفظ لقطة فورية.
              </div>
            ) : (
              localBackups.slice(0, 10).map((bk: BackupSnapshotLog) => (
                <div
                  key={bk.id}
                  className="rounded-2xl border border-white/10 bg-black/25 p-3 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-mono font-bold text-amber-500">{bk.id}</span>
                    <span className="mx-2 opacity-50">|</span>
                    <span>السبب: {bk.reason}</span>
                  </div>
                  <div className="opacity-70">
                    {bk.accountsCount} حساب —{' '}
                    {new Date(bk.createdAt).toLocaleTimeString('ar-SA')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {activeTab === 'hadith-encyclopedia' && (
        <React.Suspense
          fallback={<div className="p-6 text-center text-xs">جاري تحميل لوحة إدارة موسوعة الحديث...</div>}
        >
          <OwnerHadithEncyclopediaManager theme={theme} initialTab="admin" />
        </React.Suspense>
      )}
      {activeTab === 'islamic-library' && (
        <React.Suspense
          fallback={<div className="p-6 text-center text-xs">جاري تحميل لوحة إدارة المكتبة الإسلامية...</div>}
        >
          <OwnerIslamicLibraryManager
            theme={isLight ? 'light' : 'dark'}
            ownerToken={authUser?.ownerToken}
          />
        </React.Suspense>
      )}
      {activeTab === 'kids-encyclopedias' && (
        <React.Suspense
          fallback={<div className="p-6 text-center text-xs">جاري تحميل لوحة إدارة موسوعتي الملائكة والصحابة...</div>}
        >
          <OwnerKidsEncyclopediasManager
            theme={isLight ? 'light' : 'dark'}
            ownerToken={authUser?.ownerToken}
          />
        </React.Suspense>
      )}
      {activeTab === 'sunnah-bidah' && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl border p-5 space-y-2 ${
              isLight ? 'bg-[#fdfcf8] border-stone-200' : 'bg-[#161b18] border-white/[0.08]'
            }`}
          >
            <h3 className="text-base font-extrabold">
              إدارة ومراجعة موسوعتَي «100 سُنّة نبوية مهجورة» و«100 بدعة ومحذور شرعي»
            </h3>
            <p className="text-xs opacity-75 leading-relaxed">
              يمكنك من تبويب «الإدارة والمراجعة» داخل كل موسوعة أدناه إضافة أو تعديل أو حذف المسائل والسنن ومراجعة مصادرها وتخريجها قبل اعتماد النشر.
            </p>
          </div>
          <React.Suspense fallback={<div className="p-6 text-center text-xs">جاري تحميل وحدة الإدارة...</div>}>
            <OwnerSunnah100Manager theme={theme} />
            <OwnerBidah100Manager theme={theme} />
          </React.Suspense>
        </div>
      )}
      {activeTab === 'translations' && (
        <React.Suspense
          fallback={<div className="p-6 text-center text-xs">جاري تحميل نظام إدارة الترجمات واللغات...</div>}
        >
          <OwnerTranslationAdminManager theme={theme} activeLanguage={language} />
        </React.Suspense>
      )}
    </div>
  );
};
