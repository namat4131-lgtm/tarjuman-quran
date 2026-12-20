import React, { useState, useEffect } from 'react';
import {
  User,
  Bookmark,
  Heart,
  Bell,
  Volume2,
  Info,
  Check,
  Share2,
  BookOpen,
  Settings,
  LogIn,
  LogOut,
  Mail,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  MapPin,
  Globe,
  Trophy,
  Copy,
  ExternalLink,
  ArrowRight,
  Edit3
} from 'lucide-react';
import { IslamicCrescent, IslamicSkyCrescent, IslamicSkySun } from '../components/IslamicIcons';
import { AppThemeSelector } from '../components/AppThemeSelector';
import { AppColorThemeId } from '../data/appThemes';
import { SURAHS_LIST } from '../data/quranData';
import { ALL_ADHKAR } from '../data/adhkarData';
import { OFFICIAL_APP_LOGO_URL, LANGUAGE_OPTIONS } from '../utils/i18n';
import { ViewType, Theme, Language } from '../types';
import { CityLocation } from '../data/geoDatabase';
import { getLocalizedCityName, getLocalizedCountryName } from '../utils/locationI18n';
import { formatLocalizedUnitCount } from '../utils/pluralI18n';
import { formatLocalizedNumber, formatLocalizedSurahLabel } from '../utils/surahNamesI18n';
import {
  AuthUserSession,
  registerUserAccount,
  loginUserAccount,
  logoutUserAccount,
  requestPasswordResetLink,
  validatePasswordResetToken,
  completePasswordResetWithToken,
  updateLoggedInUserProfile,
  readCurrentDeviceProfileData
} from '../utils/authService';
import { loadLeaderboardEntries, getOrCreateUserId } from '../data/quizData';

interface ProfileViewProps {
  initialSection?: 'profile' | 'settings' | 'auth' | 'about';
  setCurrentView: (view: ViewType) => void;
  theme?: Theme;
  onToggleTheme?: () => void;
  appColorTheme?: AppColorThemeId;
  previewColorTheme?: AppColorThemeId | null;
  onPreviewColorTheme?: (id: AppColorThemeId | null) => void;
  onApplyColorTheme?: (id: AppColorThemeId) => void;
  language?: Language;
  onSelectLanguage?: (lang: Language) => void;
  selectedCity?: CityLocation | null;
  onOpenCitySelector?: () => void;
  authUser: AuthUserSession | null;
  onAuthUserChange: (user: AuthUserSession | null) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  initialSection = 'profile',
  setCurrentView,
  theme = 'light',
  onToggleTheme,
  appColorTheme = 'gold',
  previewColorTheme = null,
  onPreviewColorTheme,
  onApplyColorTheme,
  language = 'ar',
  onSelectLanguage,
  selectedCity,
  onOpenCitySelector,
  authUser,
  onAuthUserChange
}) => {
  const isLight = theme === 'light';

  // Active sub-section tab ordered strictly as:
  // 1. حسابي ('profile')
  // 2. الإعدادات ('settings')
  // 3. تسجيل الدخول / إنشاء حساب ('auth')
  // 4. عن التطبيق ('about')
  const [activeSection, setActiveSection] = useState<'profile' | 'settings' | 'auth' | 'about'>(
    initialSection
  );

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  // Auth sub-view: 'login' | 'register' | 'forgot' | 'reset'
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');

  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [generatedResetUrl, setGeneratedResetUrl] = useState<string | null>(null);
  const [generatedResetToken, setGeneratedResetToken] = useState<string | null>(null);
  const [copiedResetLink, setCopiedResetLink] = useState(false);

  const [resetTokenInput, setResetTokenInput] = useState('');
  const [resetEmailTarget, setResetEmailTarget] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [authFeedback, setAuthFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Edit profile name state
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedFullName, setEditedFullName] = useState('');
  const [profileSaveMsg, setProfileSaveMsg] = useState<string | null>(null);

  // Settings preferences state
  const initialPrefs = readCurrentDeviceProfileData(authUser?.fullName || '');
  const [isVibrationEnabled, setIsVibrationEnabled] = useState<boolean>(
    authUser?.profileData.vibrationEnabled ?? initialPrefs.vibrationEnabled
  );
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState<boolean>(
    authUser?.profileData.notificationsEnabled ?? initialPrefs.notificationsEnabled
  );
  const [isAdhanSoundEnabled, setIsAdhanSoundEnabled] = useState<boolean>(
    authUser?.profileData.adhanSoundEnabled ?? initialPrefs.adhanSoundEnabled
  );
  const [fontScale, setFontScale] = useState<'small' | 'medium' | 'large'>(
    authUser?.profileData.fontScale ?? initialPrefs.fontScale
  );
  const [isCopiedShare, setIsCopiedShare] = useState(false);

  // Check URL for ?reset_token=... on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('reset_token');
    const emailParam = params.get('email') || '';
    if (tokenParam) {
      const check = validatePasswordResetToken(tokenParam, emailParam || undefined);
      setActiveSection('auth');
      setAuthMode('reset');
      setResetTokenInput(tokenParam);
      setResetEmailTarget(check.email || emailParam);
      if (!check.valid) {
        setAuthFeedback({
          type: 'error',
          text: check.message || 'رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية.'
        });
      } else {
        setAuthFeedback({
          type: 'success',
          text: `تم التحقق من رابط الاستعادة للحساب (${check.email}). يرجى إدخال كلمة المرور الجديدة أدناه.`
        });
      }
    }
  }, []);

  // Sync local preferences with logged-in user
  const handleUpdatePreference = (patch: {
    vibrationEnabled?: boolean;
    notificationsEnabled?: boolean;
    adhanSoundEnabled?: boolean;
    fontScale?: 'small' | 'medium' | 'large';
  }) => {
    const nextVib = patch.vibrationEnabled ?? isVibrationEnabled;
    const nextNotif = patch.notificationsEnabled ?? isNotificationsEnabled;
    const nextAdhan = patch.adhanSoundEnabled ?? isAdhanSoundEnabled;
    const nextFont = patch.fontScale ?? fontScale;

    setIsVibrationEnabled(nextVib);
    setIsNotificationsEnabled(nextNotif);
    setIsAdhanSoundEnabled(nextAdhan);
    setFontScale(nextFont);

    try {
      localStorage.setItem('nur_pref_vibration', String(nextVib));
      localStorage.setItem('nur_pref_notifications', String(nextNotif));
      localStorage.setItem('nur_pref_adhan_sound', String(nextAdhan));
      localStorage.setItem('nur_pref_font_scale', nextFont);
    } catch {
      // ignore
    }

    if (authUser) {
      const updated = updateLoggedInUserProfile({
        profileData: {
          vibrationEnabled: nextVib,
          notificationsEnabled: nextNotif,
          adhanSoundEnabled: nextAdhan,
          fontScale: nextFont
        }
      });
      if (updated) onAuthUserChange(updated);
    }
  };

  // Read current user's bookmarks, khatma, favorites, and quiz points
  const bookmarkedSurahNum = (() => {
    try {
      return (
        authUser?.profileData.bookmarkedSurah ||
        Number(localStorage.getItem('nur_bookmarked_surah')) ||
        1
      );
    } catch {
      return 1;
    }
  })();

  const mushafLastPage = (() => {
    try {
      return (
        authUser?.profileData.mushafLastPage ||
        Number(localStorage.getItem('nur_mushaf_last_page')) ||
        24
      );
    } catch {
      return 24;
    }
  })();

  const bookmarkedSurah = SURAHS_LIST.find((s) => s.number === bookmarkedSurahNum);

  const favoriteAdhkarMap: Record<string, boolean> = (() => {
    try {
      if (authUser?.profileData.favoriteAdhkar) {
        return authUser.profileData.favoriteAdhkar;
      }
      const s = localStorage.getItem('nur_favorite_adhkar');
      return s ? JSON.parse(s) : {};
    } catch {
      return {};
    }
  })();

  const favoriteAdhkarList = ALL_ADHKAR.filter((d) => favoriteAdhkarMap[d.id]);

  const userQuizStats = (() => {
    try {
      const entries = loadLeaderboardEntries();
      const playerName =
        authUser?.profileData.quizPlayerName ||
        authUser?.fullName ||
        localStorage.getItem('nur-player-name') ||
        '';
      const uid = getOrCreateUserId(playerName);
      const found = entries.find(
        (e) =>
          e.userId === uid ||
          (playerName && e.name.trim().toLowerCase() === playerName.trim().toLowerCase())
      );
      return found || null;
    } catch {
      return null;
    }
  })();

  // ============================================================================
  // Handlers for Login, Register, Forgot Password, Reset Password, Logout
  // ============================================================================

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setIsSubmittingAuth(true);
    try {
      const res = await loginUserAccount({
        email: loginEmail,
        password: loginPassword
      });
      if (!res.ok || !res.user) {
        setAuthFeedback({ type: 'error', text: res.message });
      } else {
        onAuthUserChange(res.user);
        setAuthFeedback({ type: 'success', text: res.message });
        setLoginPassword('');
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setIsSubmittingAuth(true);
    try {
      const res = await registerUserAccount({
        fullName: regFullName,
        email: regEmail,
        password: regPassword,
        confirmPassword: regConfirmPassword
      });
      if (!res.ok || !res.user) {
        setAuthFeedback({ type: 'error', text: res.message });
      } else {
        onAuthUserChange(res.user);
        setAuthFeedback({ type: 'success', text: res.message });
        setRegPassword('');
        setRegConfirmPassword('');
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setGeneratedResetUrl(null);
    setGeneratedResetToken(null);

    const res = requestPasswordResetLink(forgotEmail);
    if (!res.ok) {
      setAuthFeedback({ type: 'error', text: res.message });
      return;
    }

    setGeneratedResetUrl(res.resetUrl || null);
    setGeneratedResetToken(res.resetToken || null);
    setResetTokenInput(res.resetToken || '');
    setResetEmailTarget(forgotEmail.trim());
    setAuthFeedback({
      type: 'success',
      text: res.message
    });
  };

  const handleOpenResetLinkNow = () => {
    if (!generatedResetToken) return;
    setResetTokenInput(generatedResetToken);
    setAuthMode('reset');
    setAuthFeedback({
      type: 'success',
      text: `الرابط صالح ومفعّل للحساب (${forgotEmail.trim()}). أدخل كلمة المرور الجديدة الآن.`
    });
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setIsSubmittingAuth(true);
    try {
      const res = await completePasswordResetWithToken({
        token: resetTokenInput,
        newPassword: newResetPassword,
        confirmPassword: confirmResetPassword
      });
      if (!res.ok) {
        setAuthFeedback({ type: 'error', text: res.message });
      } else {
        setAuthFeedback({ type: 'success', text: res.message });
        setLoginEmail(resetEmailTarget || forgotEmail);
        setNewResetPassword('');
        setConfirmResetPassword('');
        // Clean URL query params if present
        if (typeof window !== 'undefined' && window.location.search.includes('reset_token')) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        setAuthMode('login');
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLogout = () => {
    logoutUserAccount();
    onAuthUserChange(null);
    setAuthFeedback({
      type: 'success',
      text: 'تم تسجيل الخروج من حسابك بنجاح مع الحفاظ على جميع بياناتك المحفوظة.'
    });
  };

  const handleSaveEditedName = () => {
    const clean = editedFullName.trim();
    if (clean.length < 2) return;
    const updated = updateLoggedInUserProfile({
      fullName: clean,
      profileData: { quizPlayerName: clean }
    });
    if (updated) {
      onAuthUserChange(updated);
      setIsEditingName(false);
      setProfileSaveMsg('تم تحديث الاسم وحفظه في الحساب بنجاح.');
      setTimeout(() => setProfileSaveMsg(null), 3000);
    }
  };

  const handleShareApp = () => {
    if (typeof window !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: 'تطبيق ترجمان القرآن — القرآن الكريم والأذكار ومواقيت الصلاة',
          text: 'تطبيق ترجمان القرآن الشامل للقرآن الكريم، الأذكار، المسابقات الدينية، ومواقيت الصلاة.',
          url: window.location.href
        })
        .catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setIsCopiedShare(true);
      setTimeout(() => setIsCopiedShare(false), 2000);
    }
  };

  // ============================================================================
  // Theme-Aware Design Tokens
  // ============================================================================
  const cardSurface = isLight
    ? 'bg-[#fdfcf8] border-amber-900/15 shadow-sm text-stone-900'
    : 'bg-[#161b18] border-amber-500/20 shadow-xl text-neutral-100';

  const subCardSurface = isLight
    ? 'bg-stone-50 border-stone-200 text-stone-800'
    : 'bg-black/40 border-white/10 text-neutral-200';

  const inputSurface = isLight
    ? 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-600'
    : 'bg-white/[0.04] border-white/15 text-neutral-100 placeholder:text-neutral-500 focus:border-emerald-500';

  const headingText = isLight ? 'text-stone-900' : 'text-amber-100';
  const mutedText = isLight ? 'text-stone-500' : 'text-neutral-400';
  const accentEmerald = isLight ? 'text-emerald-700' : 'text-emerald-400';
  const accentAmber = isLight ? 'text-amber-800' : 'text-amber-300';

  // Ordered strictly per user instructions:
  // 1. حسابي
  // 2. الإعدادات
  // 3. تسجيل الدخول / إنشاء حساب
  // 4. عن التطبيق (آخر عنصر تماماً)
  const orderedTabs: Array<{
    id: 'profile' | 'settings' | 'auth' | 'about';
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'profile', label: 'حسابي', icon: <User className="w-4 h-4" /> },
    { id: 'settings', label: 'الإعدادات', icon: <Settings className="w-4 h-4" /> },
    {
      id: 'auth',
      label: 'تسجيل الدخول / إنشاء حساب',
      icon: <LogIn className="w-4 h-4" />
    },
    { id: 'about', label: 'عن التطبيق', icon: <Info className="w-4 h-4" /> }
  ];

  return (
    <div className="space-y-5 pb-28 pt-2" dir="rtl">
      {/* Top Ordered Navigation Bar (1. حسابي | 2. الإعدادات | 3. تسجيل الدخول / إنشاء حساب | 4. عن التطبيق) */}
      <div className={`p-2 rounded-2xl border ${cardSurface}`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {orderedTabs.map((tab, index) => {
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSection(tab.id);
                  setCurrentView(tab.id);
                  setAuthFeedback(null);
                }}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  isActive
                    ? isLight
                      ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                      : 'bg-gradient-to-r from-emerald-800/80 to-emerald-700/80 text-emerald-100 border-emerald-500/50 shadow-md'
                    : isLight
                    ? 'bg-stone-50 hover:bg-amber-50 text-stone-700 border-stone-200'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] text-neutral-300 border-white/5'
                }`}
              >
                <span className="opacity-80 text-[10px]">{index + 1}.</span>
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          SECTION 1: حسابي (MY ACCOUNT)
         ===================================================================== */}
      {activeSection === 'profile' && (
        <div className="space-y-4">
          {/* Account Header Card */}
          <div className={`p-6 rounded-3xl border ${cardSurface}`}>
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-right">
              <div className="w-20 h-20 rounded-2xl bg-white p-1 border-2 border-emerald-500/50 flex items-center justify-center shrink-0 shadow-lg overflow-hidden">
                <img
                  src={OFFICIAL_APP_LOGO_URL}
                  alt="شعار ترجمان القرآن"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex-1 space-y-1.5 min-w-0">
                {authUser ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>حساب موثّق ومتصل</span>
                    </div>

                    {isEditingName ? (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          value={editedFullName}
                          onChange={(e) => setEditedFullName(e.target.value)}
                          placeholder="الاسم الكامل"
                          className={`px-3 py-1.5 rounded-xl border text-sm font-bold ${inputSurface}`}
                        />
                        <button
                          type="button"
                          onClick={handleSaveEditedName}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingName(false)}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${subCardSurface}`}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <h2 className={`text-xl font-bold truncate ${headingText}`}>
                          {authUser.fullName}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setEditedFullName(authUser.fullName);
                            setIsEditingName(true);
                          }}
                          title="تعديل الاسم"
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${subCardSurface}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <p className={`text-xs font-mono ${mutedText}`}>{authUser.email}</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      تاريخ انضمام الحساب:{' '}
                      {new Date(authUser.createdAt).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </>
                ) : (
                  <>
                    <span
                      className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${subCardSurface}`}
                    >
                      وضع الزائر (جميع الأقسام العامة متاحة)
                    </span>
                    <h2 className={`text-lg font-bold ${headingText}`}>
                      أهلاً بك في حسابي — ترجمان القرآن
                    </h2>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>
                      يمكنك استخدام جميع أقسام التطبيق بحرية، أو تسجيل الدخول لحفظ علاماتك المرجعية
                      وختمتك ونقاطك في قاعدة بيانات حسابك الشخصي.
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
                {authUser ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('auth');
                      setCurrentView('auth');
                      setAuthMode('login');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-md transition cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>تسجيل الدخول / إنشاء حساب</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShareApp}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    isLight
                      ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  }`}
                >
                  {isCopiedShare ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  <span>{isCopiedShare ? 'تم نسخ الرابط' : 'مشاركة التطبيق'}</span>
                </button>
              </div>
            </div>

            {profileSaveMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
                {profileSaveMsg}
              </div>
            )}
          </div>

          {/* Account Progress Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              onClick={() => setCurrentView('quran-mushaf')}
              className={`p-4 rounded-2xl border cursor-pointer transition hover:scale-[1.01] ${cardSurface}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-bold ${accentAmber}`}>آخر صفحة في المصحف</span>
                <BookOpen className={`w-4 h-4 ${accentAmber}`} />
              </div>
              <p className={`text-xl font-bold font-mono ${headingText}`}>صفحة {mushafLastPage}</p>
              <p className={`text-[11px] mt-1 ${mutedText}`}>اضغط لمتابعة تلاوة الورد اليومي</p>
            </div>

            <div
              onClick={() => setCurrentView('adhkar')}
              className={`p-4 rounded-2xl border cursor-pointer transition hover:scale-[1.01] ${cardSurface}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-rose-500">الأذكار المفضلة</span>
                <Heart className="w-4 h-4 text-rose-500 fill-current" />
              </div>
              <p className={`text-xl font-bold font-mono ${headingText}`}>
                {favoriteAdhkarList.length} ذكر
              </p>
              <p className={`text-[11px] mt-1 ${mutedText}`}>محفوظة في حصن المسلم الخاص بك</p>
            </div>

            <div
              onClick={() => setCurrentView('quiz')}
              className={`p-4 rounded-2xl border cursor-pointer transition hover:scale-[1.01] ${cardSurface}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-bold ${accentEmerald}`}>نقاط المسابقات الدينية</span>
                <Trophy className={`w-4 h-4 ${accentEmerald}`} />
              </div>
              <p className={`text-xl font-bold font-mono ${headingText}`}>
                {language === 'en'
                  ? `${userQuizStats ? userQuizStats.total : 0} pts`
                  : language === 'tr'
                  ? `${userQuizStats ? userQuizStats.total : 0} Puan`
                  : language === 'ku'
                  ? `${formatLocalizedNumber(userQuizStats ? userQuizStats.total : 0, language)} خاڵ`
                  : userQuizStats
                  ? `${userQuizStats.total} نقطة`
                  : '٠ نقطة'}
              </p>
              <p className={`text-[11px] mt-1 ${mutedText}`}>
                {userQuizStats
                  ? language === 'en'
                    ? `${userQuizStats.correct} correct answers across ${userQuizStats.games} rounds`
                    : language === 'tr'
                    ? `${userQuizStats.games} turda ${userQuizStats.correct} doğru cevap`
                    : language === 'ku'
                    ? `${formatLocalizedNumber(userQuizStats.correct, language)} وەڵامی دروست لە ${formatLocalizedNumber(userQuizStats.games, language)} گەڕدا`
                    : `${userQuizStats.correct} إجابة صحيحة في ${userQuizStats.games} جولات`
                  : 'ابدأ جولة جديدة في المسابقات الدينية'}
              </p>
            </div>
          </div>

          {/* Bookmarked Surah Card */}
          <div className={`p-5 rounded-3xl border space-y-3 ${cardSurface}`}>
            <div className={`flex items-center gap-2 text-xs font-bold ${accentAmber}`}>
              <Bookmark className="w-4 h-4 fill-current" />
              <span>العلامة المرجعية في المصحف</span>
            </div>

            {bookmarkedSurah ? (
              <div
                onClick={() => setCurrentView('quran')}
                className={`cursor-pointer flex items-center justify-between p-3.5 rounded-2xl border transition-all group ${subCardSurface}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold text-xs">
                    {formatLocalizedNumber(bookmarkedSurah.number, language)}
                  </div>
                  <div>
                    <h4 className={`font-bold text-sm ${headingText}`}>
                      {formatLocalizedSurahLabel(bookmarkedSurah.name, language)}
                    </h4>
                    <p className={`text-xs ${mutedText}`}>
                      {language === 'en'
                        ? `Juz ${bookmarkedSurah.juzStart} · ${formatLocalizedUnitCount(bookmarkedSurah.numberOfAyahs, 'ayah', language)}`
                        : language === 'tr'
                        ? `${bookmarkedSurah.juzStart}. Cüz · ${formatLocalizedUnitCount(bookmarkedSurah.numberOfAyahs, 'ayah', language)}`
                        : language === 'ku'
                        ? `جوزئی ${formatLocalizedNumber(bookmarkedSurah.juzStart, language)} · ${formatLocalizedUnitCount(bookmarkedSurah.numberOfAyahs, 'ayah', language)}`
                        : `الجزء ${bookmarkedSurah.juzStart} · ${bookmarkedSurah.numberOfAyahs} آية`}
                    </p>
                  </div>
                </div>

                <span className="text-xs text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                  متابعة القراءة
                </span>
              </div>
            ) : (
              <p className={`text-xs ${mutedText}`}>لا توجد علامة محفوظة بعد.</p>
            )}
          </div>

          {/* Favorites List */}
          <div className={`p-5 rounded-3xl border space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-500">
                <Heart className="w-4 h-4 fill-current" />
                <span>الأذكار المفضلة ({favoriteAdhkarList.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('adhkar')}
                className={`text-xs font-bold cursor-pointer ${accentAmber}`}
              >
                تصفح كل الأذكار
              </button>
            </div>

            {favoriteAdhkarList.length > 0 ? (
              <div className="space-y-2">
                {favoriteAdhkarList.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border text-xs ${subCardSurface}`}
                  >
                    <p className={`font-quran text-sm leading-relaxed mb-1 ${headingText}`}>
                      {item.text}
                    </p>
                    <span className={`text-[10px] font-bold ${accentEmerald}`}>
                      {item.source}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`text-xs py-2 ${mutedText}`}>
                يمكنك الضغط على أيقونة القلب في أي ذكر من حصن المسلم لحفظه هنا في المفضلة.
              </p>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 2: الإعدادات (SETTINGS)
         ===================================================================== */}
      {activeSection === 'settings' && (
        <div className="space-y-4">
          <div className={`p-5 rounded-3xl border space-y-4 ${cardSurface}`}>
            <div className="flex items-center gap-2 border-b pb-3 border-black/10 dark:border-white/10">
              <Settings className={`w-5 h-5 ${accentAmber}`} />
              <div>
                <h2 className={`text-base font-bold ${headingText}`}>إعدادات التطبيق</h2>
                <p className={`text-xs ${mutedText}`}>
                  تُحفظ الإعدادات تلقائياً في جهازك وفي حسابك عند تسجيل الدخول
                </p>
              </div>
            </div>

            {/* Theme Toggle + Sky Icon */}
            <div className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border ${subCardSurface}`}>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="w-10 h-10 rounded-xl border flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--primary-soft)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--primary-color)',
                  }}
                  title={isLight ? 'أيقونة الشمس — التبديل للوضع الليلي' : 'أيقونة الهلال — التبديل للوضع النهاري'}
                >
                  {isLight ? (
                    <IslamicSkySun className="w-5 h-5" />
                  ) : (
                    <IslamicSkyCrescent className="w-5 h-5" />
                  )}
                </button>
                <div>
                  <h4 className={`text-sm font-bold ${headingText}`}>المظهر العام (النهاري / الليلي)</h4>
                  <p className={`text-xs ${mutedText}`}>
                    الوضع الحالي: {isLight ? 'الوضع النهاري الكريمي الهادئ' : 'الوضع الليلي الداكن المريح'}
                  </p>
                </div>
              </div>
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="px-4 py-2 rounded-xl text-white text-xs font-bold transition cursor-pointer"
                  style={{ backgroundColor: 'var(--primary-color)' }}
                >
                  تبديل إلى {isLight ? 'الليلي' : 'النهاري'}
                </button>
              )}
            </div>

            {/* Unified 5-Theme Color System («السمات والألوان») */}
            {onToggleTheme && onPreviewColorTheme && onApplyColorTheme && (
              <div className="pt-1">
                <AppThemeSelector
                  mode={theme}
                  onToggleMode={onToggleTheme}
                  appliedTheme={appColorTheme}
                  previewTheme={previewColorTheme}
                  onPreviewTheme={onPreviewColorTheme}
                  onApplyTheme={onApplyColorTheme}
                  userId={authUser?.id}
                />
              </div>
            )}

            {/* Language Selection */}
            <div className={`p-4 rounded-2xl border space-y-2.5 ${subCardSurface}`}>
              <div className="flex items-center gap-2">
                <Globe className={`w-4 h-4 ${accentEmerald}`} />
                <h4 className={`text-sm font-bold ${headingText}`}>لغة الواجهة</h4>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" data-no-dom-translate="true">
                {LANGUAGE_OPTIONS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => onSelectLanguage && onSelectLanguage(l.code)}
                    dir={l.dir}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-between gap-1.5 ${
                      language === l.code
                        ? 'bg-emerald-700 text-white border-emerald-600'
                        : isLight
                        ? 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                        : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{l.nativeLabel}</span>
                    <span className="text-[9px] uppercase opacity-70 font-mono shrink-0">{l.dir}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* City & Prayer Calculation */}
            {onOpenCitySelector && (
              <div className={`flex items-center justify-between p-4 rounded-2xl border ${subCardSurface}`}>
                <div className="flex items-center gap-3">
                  <MapPin className={`w-5 h-5 ${accentAmber}`} />
                  <div>
                    <h4 className={`text-sm font-bold ${headingText}`}>المدينة ومواقيت الصلاة</h4>
                    <p className={`text-xs ${mutedText}`}>
                      {selectedCity
                        ? (() => {
                            const cName = getLocalizedCityName(selectedCity, language);
                            const coName = getLocalizedCountryName(selectedCity, language);
                            const fullLabel = coName ? `${cName} (${coName})` : cName;
                            if (language === 'en') return `Current City: ${fullLabel}`;
                            if (language === 'tr') return `Mevcut Şehir: ${fullLabel}`;
                            if (language === 'ku') return `شاری ئێستا: ${fullLabel}`;
                            return `المدينة الحالية: ${fullLabel}`;
                          })()
                        : language === 'en'
                        ? 'No city selected yet'
                        : language === 'tr'
                        ? 'Henüz şehir seçilmedi'
                        : language === 'ku'
                        ? 'هێشتا شار هەڵنەبژێردراوە'
                        : 'لم يتم تحديد المدينة بعد'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenCitySelector}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    isLight
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  }`}
                >
                  {selectedCity
                    ? language === 'en'
                      ? 'Change City'
                      : language === 'tr'
                      ? 'Şehri Değiştir'
                      : language === 'ku'
                      ? 'گۆڕینی شار'
                      : 'تغيير المدينة'
                    : language === 'en'
                    ? 'Select City'
                    : language === 'tr'
                    ? 'Şehir Seç'
                    : language === 'ku'
                    ? 'شار هەڵبژێرە'
                    : 'اختيار المدينة'}
                </button>
              </div>
            )}

            {/* Vibration & Notifications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  handleUpdatePreference({ vibrationEnabled: !isVibrationEnabled })
                }
                className={`flex items-center justify-between p-4 rounded-2xl border text-right cursor-pointer ${subCardSurface}`}
              >
                <div className="flex items-center gap-2.5">
                  <Volume2 className={`w-4 h-4 ${accentEmerald}`} />
                  <div>
                    <p className={`text-xs font-bold ${headingText}`}>الاهتزاز في المسبحة والأذكار</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      {isVibrationEnabled ? 'مفعّل' : 'متوقف'}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    isVibrationEnabled
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : 'bg-neutral-500/20 text-neutral-400'
                  }`}
                >
                  {isVibrationEnabled ? 'مفعّل' : 'معطّل'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleUpdatePreference({ notificationsEnabled: !isNotificationsEnabled })
                }
                className={`flex items-center justify-between p-4 rounded-2xl border text-right cursor-pointer ${subCardSurface}`}
              >
                <div className="flex items-center gap-2.5">
                  <Bell className={`w-4 h-4 ${accentAmber}`} />
                  <div>
                    <p className={`text-xs font-bold ${headingText}`}>تنبيهات الأذكار والورد اليومي</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      {isNotificationsEnabled ? 'مفعّلة' : 'متوقفة'}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    isNotificationsEnabled
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : 'bg-neutral-500/20 text-neutral-400'
                  }`}
                >
                  {isNotificationsEnabled ? 'مفعّل' : 'معطّل'}
                </span>
              </button>
            </div>

            {/* Font Scale */}
            <div className={`p-4 rounded-2xl border space-y-2.5 ${subCardSurface}`}>
              <h4 className={`text-sm font-bold ${headingText}`}>حجم خط الأذكار والنصوص</h4>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'small' as const, label: 'صغير' },
                  { id: 'medium' as const, label: 'متوسط (افتراضي)' },
                  { id: 'large' as const, label: 'كبير' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleUpdatePreference({ fontScale: f.id })}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      fontScale === f.id
                        ? 'bg-emerald-700 text-white border-emerald-600'
                        : isLight
                        ? 'bg-white text-stone-700 border-stone-200'
                        : 'bg-white/5 text-neutral-300 border-white/10'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {/* Privacy Policy (سياسة الخصوصية — Google Play Store Transparency) */}
            <div
              id="privacy-policy-section"
              data-testid="privacy-policy-section"
              className={`p-5 rounded-2xl border space-y-3 text-right ${subCardSurface}`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className={`text-sm font-bold ${headingText}`}>سياسة الخصوصية</h4>
                  <p className={`text-[11px] ${mutedText}`}>
                    تطبيق «ترجمان القرآن» — التزام واضح وشفاف بخصوصية المستخدم
                  </p>
                </div>
              </div>

              <div className={`space-y-2 text-xs leading-relaxed ${mutedText}`}>
                <p>
                  <strong className={headingText}>1. الاستخدام دون حساب:</strong> جميع الأقسام
                  الأساسية في التطبيق (المصحف الكريم، مواقيت الصلاة، الأذكار، موسوعة الحديث، المكتبة
                  الإسلامية، وموسوعة الأطفال) تعمل بالكامل دون الحاجة إلى تسجيل الدخول. إنشاء الحساب
                  اختياري تماماً ويُستخدم فقط لمزامنة تقدمك وإعداداتك عبر أجهزتك.
                </p>
                <p>
                  <strong className={headingText}>2. الموقع الجغرافي:</strong> يُستخدم اختيار المدينة
                  أو الموقع الجغرافي حصراً لحساب مواقيت الصلاة الدقيقة واتجاه القبلة، ولا يُستخدم لأي
                  تتبع إعلاني ولا يُشارك مع أي طرف ثالث.
                </p>
                <p>
                  <strong className={headingText}>3. التخزين المحلي على جهازك:</strong> تُحفظ
                  تفضيلات القراءة، متابعة الختمة، الأذكار، المفضلة، والكتب المحفوظة للقراءة دون
                  إنترنت محلياً داخل جهازك لخدمتك مباشرة.
                </p>
                <p>
                  <strong className={headingText}>4. عدم البيع أو الإعلانات:</strong> تطبيق «ترجمان
                  القرآن» مجاني وخالٍ تماماً من الإعلانات التجارية؛ لا نبيع بيانات المستخدمين أبداً
                  ولا نشاركها مع أي شبكات إعلانية أو جهات تسويقية.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 3: تسجيل الدخول / إنشاء حساب (AUTHENTICATION)
         ===================================================================== */}
      {activeSection === 'auth' && (
        <div className="max-w-lg mx-auto space-y-4">
          {/* Active Session Banner if user is already logged in */}
          {authUser && (
            <div className={`p-5 rounded-3xl border space-y-3 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className={`text-sm font-bold ${headingText}`}>
                      أنت مسجل الدخول حالياً باسم: {authUser.fullName}
                    </h3>
                    <p className={`text-xs font-mono ${mutedText}`}>{authUser.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
                >
                  تسجيل الخروج
                </button>
              </div>
              <p className={`text-xs ${mutedText}`}>
                بياناتك محفوظة ومرتبطة بحسابك، وستبقى مسجلاً للدخول حتى بعد إغلاق التطبيق وإعادة
                فتحه. يمكنك الانتقال إلى صفحة «حسابي» أو تسجيل الخروج للدخول بحساب آخر.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('profile');
                  setCurrentView('profile');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                الانتقال إلى صفحة حسابي
              </button>
            </div>
          )}

          {/* Auth Card */}
          <div className={`p-6 rounded-3xl border space-y-5 ${cardSurface}`}>
            {/* Brand Header */}
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-white p-1 border-2 border-emerald-500/40 flex items-center justify-center mx-auto shadow-md overflow-hidden">
                <img
                  src={OFFICIAL_APP_LOGO_URL}
                  alt="شعار ترجمان القرآن"
                  className="w-full h-full object-contain"
                />
              </div>
              <h2 className={`text-xl font-bold ${headingText}`}>
                {authMode === 'login' && 'تسجيل الدخول إلى حسابك'}
                {authMode === 'register' && 'إنشاء حساب جديد'}
                {authMode === 'forgot' && 'استعادة كلمة المرور'}
                {authMode === 'reset' && 'تعيين كلمة مرور جديدة'}
              </h2>
              <p className={`text-xs ${mutedText}`}>
                {authMode === 'login' &&
                  'سجّل دخولك بالبريد الإلكتروني وكلمة المرور لحفظ ختمتك وأذكارك ونقاطك'}
                {authMode === 'register' &&
                  'أنشئ حساباً آمناً في ترجمان القرآن مع الحفاظ التام على جميع بياناتك الحالية'}
                {authMode === 'forgot' &&
                  'أدخل بريدك الإلكتروني المسجل لإرسال رابط إعادة تعيين كلمة المرور'}
                {authMode === 'reset' &&
                  'أدخل كلمة المرور الجديدة وتأكيدها لحفظها في حسابك'}
              </p>
            </div>

            {/* Mode Switcher Tabs (Login / Register) */}
            {(authMode === 'login' || authMode === 'register') && (
              <div className={`grid grid-cols-2 gap-2 p-1.5 rounded-2xl border ${subCardSurface}`}>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthFeedback(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : `${mutedText} hover:${headingText}`
                  }`}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthFeedback(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : `${mutedText} hover:${headingText}`
                  }`}
                >
                  إنشاء حساب جديد
                </button>
              </div>
            )}

            {/* Status / Error / Success Alert */}
            {authFeedback && (
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs leading-relaxed font-semibold ${
                  authFeedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                {authFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                )}
                <div className="flex-1">{authFeedback.text}</div>
              </div>
            )}

            {/* 1. LOGIN FORM */}
            {authMode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    البريد الإلكتروني (Email)
                  </label>
                  <div className="relative">
                    <Mail
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm text-right focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className={`block text-xs font-bold ${headingText}`}>
                      كلمة المرور (Password)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(loginEmail);
                        setAuthMode('forgot');
                        setAuthFeedback(null);
                      }}
                      className={`text-xs font-bold hover:underline cursor-pointer ${accentEmerald}`}
                    >
                      نسيت كلمة المرور؟
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="أدخل كلمة المرور"
                      className={`w-full pr-10 pl-10 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className={`absolute left-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${mutedText}`}
                      aria-label="إظهار أو إخفاء كلمة المرور"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmittingAuth ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}</span>
                </button>

                <div className="pt-2 border-t border-black/10 dark:border-white/10 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthFeedback(null);
                    }}
                    className={`text-xs font-bold hover:underline cursor-pointer ${accentAmber}`}
                  >
                    ليس لديك حساب؟ إنشاء حساب جديد
                  </button>
                </div>
              </form>
            )}

            {/* 2. REGISTER FORM */}
            {authMode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    ١. الاسم الكامل
                  </label>
                  <div className="relative">
                    <User
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type="text"
                      required
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="مثال: عبد الله محمد"
                      className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    ٢. البريد الإلكتروني
                  </label>
                  <div className="relative">
                    <Mail
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm text-right focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    ٣. كلمة المرور (٦ أحرف على الأقل)
                  </label>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="أدخل كلمة مرور قوية"
                      className={`w-full pr-10 pl-10 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className={`absolute left-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${mutedText}`}
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    ٤. تأكيد كلمة المرور
                  </label>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="أعد كتابة كلمة المرور للتأكيد"
                      className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmittingAuth ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب'}</span>
                </button>

                <div className="pt-2 border-t border-black/10 dark:border-white/10 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthFeedback(null);
                    }}
                    className={`text-xs font-bold hover:underline cursor-pointer ${accentAmber}`}
                  >
                    لديك حساب بالفعل؟ تسجيل الدخول
                  </button>
                </div>
              </form>
            )}

            {/* 3. FORGOT PASSWORD FORM */}
            {authMode === 'forgot' && (
              <div className="space-y-4">
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className={`block text-xs font-bold ${headingText}`}>
                      البريد الإلكتروني المسجل
                    </label>
                    <div className="relative">
                      <Mail
                        className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                      />
                      <input
                        type="email"
                        required
                        dir="ltr"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="name@example.com"
                        className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm text-right focus:outline-none ${inputSurface}`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>إرسال رابط إعادة تعيين كلمة المرور</span>
                  </button>
                </form>

                {/* Generated Working Reset Link Card */}
                {generatedResetUrl && (
                  <div className={`p-4 rounded-2xl border space-y-3 ${subCardSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${accentEmerald}`}>
                        رابط استعادة كلمة المرور الفعّال:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(generatedResetUrl);
                            setCopiedResetLink(true);
                            setTimeout(() => setCopiedResetLink(false), 2000);
                          }
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${cardSurface}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedResetLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
                      </button>
                    </div>

                    <p
                      dir="ltr"
                      className={`text-[11px] font-mono break-all p-2.5 rounded-xl border ${cardSurface}`}
                    >
                      {generatedResetUrl}
                    </p>

                    <button
                      type="button"
                      onClick={handleOpenResetLinkNow}
                      className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>فتح رابط إعادة تعيين كلمة المرور الآن</span>
                    </button>
                  </div>
                )}

                <div className="pt-2 border-t border-black/10 dark:border-white/10 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthFeedback(null);
                    }}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold hover:underline cursor-pointer ${accentAmber}`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>العودة إلى صفحة تسجيل الدخول</span>
                  </button>
                </div>
              </div>
            )}

            {/* 4. RESET PASSWORD FORM (Via Reset Link) */}
            {authMode === 'reset' && (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    كلمة المرور الجديدة (٦ أحرف على الأقل)
                  </label>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newResetPassword}
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      placeholder="أدخل كلمة المرور الجديدة"
                      className={`w-full pr-10 pl-10 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className={`absolute left-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${mutedText}`}
                    >
                      {showResetPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${headingText}`}>
                    تأكيد كلمة المرور الجديدة
                  </label>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmResetPassword}
                      onChange={(e) => setConfirmResetPassword(e.target.value)}
                      placeholder="أعد كتابة كلمة المرور الجديدة"
                      className={`w-full pr-10 pl-3.5 py-3 rounded-xl border text-sm focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>حفظ كلمة المرور الجديدة</span>
                </button>

                <div className="pt-2 border-t border-black/10 dark:border-white/10 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthFeedback(null);
                    }}
                    className={`text-xs font-bold hover:underline cursor-pointer ${accentAmber}`}
                  >
                    العودة إلى تسجيل الدخول
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 4: عن التطبيق (ABOUT THE APP — LAST ITEM)
         ===================================================================== */}
      {activeSection === 'about' && (
        <div className={`p-6 rounded-3xl border space-y-4 text-center ${cardSurface}`}>
          <div className="w-20 h-20 rounded-2xl bg-white p-1 border-2 border-amber-400/50 flex items-center justify-center mx-auto shadow-lg overflow-hidden">
            <img
              src={OFFICIAL_APP_LOGO_URL}
              alt="شعار ترجمان القرآن"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            <IslamicCrescent className="w-3.5 h-3.5" />
            <span>عن تطبيق ترجمان القرآن</span>
          </div>

          <h2 className={`text-xl font-bold ${headingText}`}>
            ترجمان القرآن — رفيقك اليومي للقرآن والسنة والأذكار
          </h2>

          <p className={`text-sm leading-relaxed max-w-2xl mx-auto ${mutedText}`}>
            صدقة جارية وتطبيق إسلامي شامل مبني لخدمة كتاب الله عز وجل وسنة رسوله ﷺ على منهج أهل
            السنة والجماعة وفهم السلف الصالح، خالٍ تماماً من الإعلانات التجارية ومتاح مجاناً لكافة
            المسلمين حول العالم.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-right pt-2">
            <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
              <h4 className={`text-xs font-bold mb-1 ${accentAmber}`}>القرآن الكريم والمصحف</h4>
              <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                مصحف المدينة النبوية، التفسير الميسر، متابعة الختمة، وتلاوات كبار قراء العالم
                الإسلامي.
              </p>
            </div>

            <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
              <h4 className={`text-xs font-bold mb-1 ${accentEmerald}`}>
                الأذكار والرقية والذكر الجماعي
              </h4>
              <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                أذكار الصباح والمساء والنوم من حصن المسلم، الرقية الشرعية، وحملات الذكر الجماعي
                المليونية.
              </p>
            </div>

            <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
              <h4 className={`text-xs font-bold mb-1 ${accentAmber}`}>
                المسابقات وموسوعة الأسرة
              </h4>
              <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                بنك أسئلة علمي موثق بالأدلة على منهج أهل السنة والجماعة مع غرف جماعية وموسوعة تربية
                الطفل.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <span className={mutedText}>الإصدار 3.0.0 · جميع الحقوق محفوظة لوجه الله تعالى</span>
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="underline font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer"
              >
                سياسة الخصوصية
              </button>
            </div>
            <button
              type="button"
              onClick={handleShareApp}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border font-bold cursor-pointer ${
                isLight
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isCopiedShare ? 'تم نسخ الرابط' : 'مشاركة التطبيق للأجر والثواب'}</span>
            </button>
          </div>

          <p
            data-testid="about-quran-attribution"
            className={`pt-2 border-t border-black/5 dark:border-white/5 text-[11px] leading-relaxed ${mutedText}`}
          >
            النص والخط: مجمع الملك فهد لطباعة المصحف الشريف عبر{' '}
            <a
              href="https://github.com/quran-ws/quran-text"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80"
            >
              quran-text by quran-ws — https://github.com/quran-ws/quran-text
            </a>{' '}
            — CC BY 4.0
          </p>

          <p
            data-testid="about-mushaf-images-attribution"
            className={`pt-2 border-t border-black/5 dark:border-white/5 text-[11px] leading-relaxed ${mutedText}`}
          >
            صور صفحات المصحف:{' '}
            <a
              href="https://quran.foundation"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80"
            >
              Quran Foundation
            </a>
          </p>

          <div
            data-testid="about-sources-list" className="pt-2 border-t border-black/5 dark:border-white/5 text-[11px] leading-relaxed"><strong>المصادر المستخدمة في التطبيق:</strong><ul className="list-disc pr-5 space-y-1 mt-1"><li>نص القرآن وصفحات المصحف والخط العثماني: Quran Foundation / Quran.com وquran-ws/quran-text (CC BY 4.0) ومجمع الملك فهد لطباعة المصحف الشريف (KFGQPC) حيث ينطبق.</li><li>مصاحف الروايات السبع (حفص، ورش، قالون، الدوري، السوسي، شعبة، البزي) نصاً وخطاً: مجمع الملك فهد لطباعة المصحف الشريف — qurancomplex.gov.sa/fonts. الخطوط مرخصة من المجمع للاستعمال والنسخ والتوزيع مجاناً دون بيع أو تعديل، وتُستعمل كما هي.</li><li>مصحف الشمرلي الأصلي: بخط محمد سعد إبراهيم الشهير بحداد V.4 11-3-2023 — «هذا المصحف مجاني ويجوز نسخه وتداوله على أن يعامل بكل احترام و لا يجوز استخدامه في الأغراض التجارية».</li><li>خطوط صفحات الشمرلي في بطاقة مشاركة الآية (الفاتحة والبقرة وآل عمران): برمجة أحمد الغريب — رسم الخطاط محمد سعد إبراهيم الحداد (elgharibshamarly.site / t.me/ElgharibFile / am9li9.com)، وتُحمّل دون أي تعديل وفق رخصته الشخصية/الخيرية/التطوعية فقط (دون بيع أو تعديل أو استخدام تجاري)، بينما تُستكمل آيات ما بعد آل عمران بالاقتصاص من صفحات المصحف الشمرلي الأصلي.</li><li><strong>ترجمات معاني القرآن الكريم في مستودع التصميم (10 لغات كاملة من <a href="https://quranenc.com/en/home" target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">QuranEnc.com</a>):</strong> هذه الترجمات صادرة عن موسوعة القرآن الكريم العالمية (<code dir="ltr">QuranEnc.com</code>) ومترجميها وناشريها أدناه وليست منسوبة إلى مجمع الملك فهد. استُوردت بنصّها الأصلي دون أي تعديل أو إضافة أو حذف (6,236 آية لكل لغة) وتُستضاف حزماً مستقلة في <code dir="ltr">public/translations/</code> للتنزيل عند الطلب والحفظ في <code dir="ltr">IndexedDB</code> مع إمكانية الحذف، وذلك بموجب <a href="https://quranenc.com/en/home" target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">شروط وسياسات QuranEnc.com</a> (التي تجيز التنزيل وإعادة النشر بشرط عدم التعديل أو الإضافة أو الحذف، والإشارة للناشر والمصدر ورقم الإصدار، وإبلاغ المصدر بأي ملحوظة، والتحديث لأحدث إصدار، ومنع الإعلانات غير اللائقة): الإنجليزية <code dir="ltr">english_rwwad v1.0.22</code> (مركز رواد الترجمة، 09/12/2026)، الإسبانية <code dir="ltr">spanish_garcia v1.0.2</code> (محمد عيسى غارسيا، 26/02/2026)، الفرنسية <code dir="ltr">french_rashid v1.0.3</code> (رشيد معاش، 21/06/2026)، الروسية <code dir="ltr">russian_rwwad v1.0.1</code> (مركز رواد الترجمة، 29/03/2026)، الصينية <code dir="ltr">chinese_suliman v1.0.8</code> (محمد مكين / مراجعة محمد سليمان، 09/10/2025)، الإندونيسية <code dir="ltr">indonesian_affairs v1.0.1</code> (وزارة الشؤون الدينية الإندونيسية، 23/06/2025)، الأردية <code dir="ltr">urdu_junagarhi v1.1.3</code> (محمد إبراهيم جوناكري، 13/08/2025)، التركية <code dir="ltr">turkish_rwwad v1.0.4</code> (مركز رواد الترجمة، 28/09/2025)، الكردية السورانية <code dir="ltr">kurdish_bamoki v1.1.1</code> (محمد صالح باموكي، 16/02/2023)، السويدية <code dir="ltr">swedish_rwwad v1.0.2</code> (مركز رواد الترجمة، 28/06/2026).</li><li>الصوت والقراء والتوقيتات: MP3Quran وEveryAyah وQuran.com، والتسجيلات تُبث من خوادم مصادرها دون تغيير.</li><li>الحديث والكتب والمكتبة: Sunnah.com ومجموعات الكتب والمخطوطات والمصادر المذكورة في صفحات كل كتاب/قسم، وتبقى الحقوق لأصحابها ومحققيها وناشريها.</li><li>الأذكار والرقية والأدعية: حصن المسلم والمصادر الشرعية المذكورة داخل الأقسام.</li><li>مواقيت الصلاة والقبلة والتقويم والموقع: حساب فلكي محلي بمكتبة Adhan JS، وبيانات المدن العالمية الدقيقة من <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">GeoNames cities5000</a> بموجب رخصة المشاع الإبداعي <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">CC BY 4.0</a>، وواجهات الموقع/الخرائط المعروضة في التطبيق (منها OpenStreetMap/Google Maps عند استخدامها)، وتبقى البيانات لأصحابها.</li><li>أسماء الله والأنبياء والصحابة والموسوعات: المصادر والكتب المذكورة داخل كل موسوعة/بطاقة.</li><li>الخطوط والأيقونات والمكتبات البرمجية: خطوط KFGQPC/Amiri وغيرها ومكتبات مفتوحة المصدر وفق تراخيصها (React وVite وغيرهما)، وتفاصيل الإسناد في ملف ATTRIBUTION.md بالمشروع.</li></ul></div><p data-testid="about-reciters-audio-attribution"
            className={`pt-2 border-t border-black/5 dark:border-white/5 text-[11px] leading-relaxed ${mutedText}`}
          >
            المصدر الصوتي وفهرس القراء:{' '}
            <a
              href="https://www.mp3quran.net/ar"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80"
            >
              MP3 Quran — https://www.mp3quran.net/ar
            </a>{' '}
            و{' '}
            <a
              href="https://everyayah.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80"
            >
              EveryAyah
            </a>{' '}
            — التسجيلات تُبث مباشرة من خوادم المصادر دون تغيير.
          </p>
        </div>
      )}
    </div>
  );
};
