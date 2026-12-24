import { KhatmaPlan } from '../types';

// The owner identity is established server-side by the claim flow only.
// No owner email or password is embedded in the client.
export const APPROVED_OWNER_EMAIL = '';
export const OWNER_DISPLAY_EMAIL = '';

export type UserRole = 'owner' | 'moderator' | 'user';

export interface UserProfileProgress {
  bookmarkedSurah: number;
  mushafLastPage: number;
  favoriteAdhkar: Record<string, boolean>;
  khatmaPlan?: KhatmaPlan;
  quizPlayerName: string;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  adhanSoundEnabled: boolean;
  fontScale: 'small' | 'medium' | 'large';
}

export interface StoredUserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  role: UserRole;
  ownerVerified: boolean;
  ownerToken?: string;
  disabled?: boolean;
  createdAt: string;
  updatedAt: string;
  profileData: UserProfileProgress;
}

export interface AuthUserSession {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  ownerVerified: boolean;
  ownerToken?: string;
  createdAt: string;
  profileData: UserProfileProgress;
}

interface PasswordResetTokenRecord {
  tokenHash: string;
  email: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  used: boolean;
}

const USERS_DB_STORAGE_KEY = 'nur_auth_users_db_v2';
const USERS_BACKUP_STORAGE_KEY = 'nur_auth_users_backup_v3';
const ACTIVE_SESSION_STORAGE_KEY = 'nur_auth_active_session_v2';
const RESET_TOKENS_STORAGE_KEY = 'nur_auth_reset_tokens_v2';

function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function isOwnerEmailAddress(_email?: string | null): boolean {
  return false;
}

export function isVerifiedAppOwner(user?: AuthUserSession | null): boolean {
  if (!user) return false;
  return (
    user.role === 'owner' &&
    user.ownerVerified === true &&
    Boolean(user.ownerToken) &&
    !String(user.ownerToken).startsWith('local-')
  );
}

function generateSalt(): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    window.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return 's-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function computePasswordHash(password: string, salt: string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto || !window.crypto.subtle) {
    throw new Error('Secure crypto is unavailable in this browser.');
  }
  const payload = `nur_v2_pepper::${salt}::${password}`;
  const data = new TextEncoder().encode(payload);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function readCurrentDeviceProfileData(fallbackName = ''): UserProfileProgress {
  let bookmarkedSurah = 1;
  let mushafLastPage = 24;
  let favoriteAdhkar: Record<string, boolean> = {};
  let khatmaPlan: KhatmaPlan | undefined;
  let quizPlayerName = fallbackName;
  let vibrationEnabled = true;
  let notificationsEnabled = true;
  let adhanSoundEnabled = true;
  let fontScale: 'small' | 'medium' | 'large' = 'medium';

  try {
    const bs = Number(localStorage.getItem('nur_bookmarked_surah'));
    if (bs >= 1 && bs <= 114) bookmarkedSurah = bs;

    const mp = Number(localStorage.getItem('nur_mushaf_last_page'));
    if (mp >= 1 && mp <= 604) mushafLastPage = mp;

    const favRaw = localStorage.getItem('nur_favorite_adhkar');
    if (favRaw) {
      const parsedFav = JSON.parse(favRaw);
      if (parsedFav && typeof parsedFav === 'object') favoriteAdhkar = parsedFav;
    }

    const khatmaRaw = localStorage.getItem('nur_khatma_plan_v2');
    if (khatmaRaw) {
      khatmaPlan = JSON.parse(khatmaRaw);
    }

    const qName = localStorage.getItem('nur-player-name');
    if (qName && qName.trim()) {
      quizPlayerName = qName.trim();
    }

    const vib = localStorage.getItem('nur_pref_vibration');
    if (vib !== null) vibrationEnabled = vib === 'true';

    const notif = localStorage.getItem('nur_pref_notifications');
    if (notif !== null) notificationsEnabled = notif === 'true';

    const adhan = localStorage.getItem('nur_pref_adhan_sound');
    if (adhan !== null) adhanSoundEnabled = adhan === 'true';

    const fs = localStorage.getItem('nur_pref_font_scale');
    if (fs === 'small' || fs === 'medium' || fs === 'large') fontScale = fs;
  } catch {
    // ignore storage read errors
  }

  return {
    bookmarkedSurah,
    mushafLastPage,
    favoriteAdhkar,
    khatmaPlan,
    quizPlayerName,
    vibrationEnabled,
    notificationsEnabled,
    adhanSoundEnabled,
    fontScale
  };
}

export function applyUserProfileDataToDevice(profile: UserProfileProgress, fullName: string): void {
  try {
    if (profile.bookmarkedSurah) {
      localStorage.setItem('nur_bookmarked_surah', String(profile.bookmarkedSurah));
    }
    if (profile.mushafLastPage) {
      localStorage.setItem('nur_mushaf_last_page', String(profile.mushafLastPage));
    }
    if (profile.favoriteAdhkar) {
      localStorage.setItem('nur_favorite_adhkar', JSON.stringify(profile.favoriteAdhkar));
    }
    if (profile.khatmaPlan) {
      localStorage.setItem('nur_khatma_plan_v2', JSON.stringify(profile.khatmaPlan));
    }
    const nameToUse = (profile.quizPlayerName || fullName || '').trim();
    if (nameToUse) {
      localStorage.setItem('nur-player-name', nameToUse);
    }
    localStorage.setItem('nur_pref_vibration', String(profile.vibrationEnabled ?? true));
    localStorage.setItem('nur_pref_notifications', String(profile.notificationsEnabled ?? true));
    localStorage.setItem('nur_pref_adhan_sound', String(profile.adhanSoundEnabled ?? true));
    localStorage.setItem('nur_pref_font_scale', profile.fontScale || 'medium');
  } catch {
    // ignore
  }
}

/**
 * Automatic Backup before any modification to the account system
 */
export function createFullAccountBackup(reason = 'auto-backup'): {
  timestamp: string;
  reason: string;
  accountsCount: number;
} {
  const nowIso = new Date().toISOString();
  try {
    const rawCurrent = localStorage.getItem(USERS_DB_STORAGE_KEY);
    const accounts = rawCurrent ? JSON.parse(rawCurrent) : [];
    const backupPayload = {
      timestamp: nowIso,
      reason,
      accountsCount: Array.isArray(accounts) ? accounts.length : 0,
      accounts: Array.isArray(accounts) ? accounts : [],
      activeSession: localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY),
      leaderboard: localStorage.getItem('nur_quiz_scores_v2')
    };
    localStorage.setItem(USERS_BACKUP_STORAGE_KEY, JSON.stringify(backupPayload));
    return {
      timestamp: nowIso,
      reason,
      accountsCount: backupPayload.accountsCount
    };
  } catch {
    return { timestamp: nowIso, reason, accountsCount: 0 };
  }
}

export function loadAllUsersAccounts(): StoredUserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_DB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((u: StoredUserAccount) => {
      const hasServerOwnerToken = u.role === 'owner' && Boolean(u.ownerToken) && !String(u.ownerToken).startsWith('local-');
      return {
        ...u,
        role: hasServerOwnerToken ? 'owner' : u.role === 'moderator' ? 'moderator' : 'user',
        ownerVerified: hasServerOwnerToken ? Boolean(u.ownerVerified) : false,
        ownerToken: hasServerOwnerToken ? u.ownerToken : undefined,
        disabled: Boolean(u.disabled)
      };
    });
  } catch {
    return [];
  }
}

function saveAllUsersAccounts(users: StoredUserAccount[], backupReason?: string): void {
  try {
    if (backupReason) {
      createFullAccountBackup(backupReason);
    }
    const sanitized = users.map((u) => {
      const hasServerOwnerToken = u.role === 'owner' && Boolean(u.ownerToken) && !String(u.ownerToken).startsWith('local-');
      return {
        ...u,
        role: (hasServerOwnerToken ? 'owner' : u.role === 'moderator' ? 'moderator' : 'user') as UserRole,
        ownerVerified: hasServerOwnerToken ? Boolean(u.ownerVerified) : false,
        ownerToken: hasServerOwnerToken ? u.ownerToken : undefined,
        disabled: Boolean(u.disabled)
      };
    });
    localStorage.setItem(USERS_DB_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore
  }
}

function toSession(account: StoredUserAccount): AuthUserSession {
  const hasServerOwnerToken = account.role === 'owner' && Boolean(account.ownerToken) && !String(account.ownerToken).startsWith('local-');
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: hasServerOwnerToken ? 'owner' : account.role === 'moderator' ? 'moderator' : 'user',
    ownerVerified: hasServerOwnerToken ? Boolean(account.ownerVerified) : false,
    ownerToken: hasServerOwnerToken ? account.ownerToken : undefined,
    createdAt: account.createdAt,
    profileData: account.profileData
  };
}

export function getActiveAuthSession(): AuthUserSession | null {
  try {
    // Ensure a pre-upgrade backup exists
    if (!localStorage.getItem(USERS_BACKUP_STORAGE_KEY)) {
      createFullAccountBackup('initial-pre-upgrade-backup');
    }

    const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUserSession;
    if (!parsed || !parsed.email) return null;

    const users = loadAllUsersAccounts();
    const fresh = users.find((u) => normalizeEmail(u.email) === normalizeEmail(parsed.email));
    if (fresh) {
      const mergedSession: AuthUserSession = {
        ...toSession(fresh),
        ownerVerified: Boolean(fresh.ownerVerified || parsed.ownerVerified),
        ownerToken: fresh.ownerToken || parsed.ownerToken
      };
      return mergedSession;
    }
    return parsed;
  } catch {
    return null;
  }
}

function setActiveAuthSession(session: AuthUserSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

export function syncAccountsToServerInBackground(): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    const session = getActiveAuthSession();
    if (!isVerifiedAppOwner(session)) return;
    const accounts = loadAllUsersAccounts().map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      createdAt: u.createdAt,
      profileData: u.profileData
    }));
    fetch('/api/auth/sync-accounts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + String(session?.ownerToken || '')
      },
      body: JSON.stringify({ accounts })
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export async function registerUserAccount(params: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  ownerSecurityKey?: string;
}): Promise<{ ok: boolean; message: string; user?: AuthUserSession }> {
  const cleanName = String(params.fullName || '').trim();
  const cleanEmail = normalizeEmail(params.email);
  const password = String(params.password || '');
  const confirmPassword = String(params.confirmPassword || '');

  if (cleanName.length < 2) {
    return { ok: false, message: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return { ok: false, message: 'يرجى إدخال بريد إلكتروني صحيح.' };
  }

  if (password.length < 6) {
    return { ok: false, message: 'كلمة المرور يجب أن تتكون من ٦ أحرف أو أرقام على الأقل.' };
  }

  if (password !== confirmPassword) {
    return { ok: false, message: 'كلمة المرور وتأكيد كلمة المرور غير متطابقتين.' };
  }

  const users = loadAllUsersAccounts();
  const existing = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (existing) {
    return {
      ok: false,
      message: 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول أو استعادة كلمة المرور.'
    };
  }

  const profileData = readCurrentDeviceProfileData(cleanName);

  // Try server registration first
  try {
    const resp = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: cleanName,
        email: cleanEmail,
        password,
        ownerSecurityKey: params.ownerSecurityKey,
        profileData
      })
    });
    const data = await resp.json();
    if (data && data.ok && data.user) {
      const salt = generateSalt();
      const hash = await computePasswordHash(password, salt);
      const stored: StoredUserAccount = {
        id: data.user.id,
        fullName: data.user.fullName,
        email: data.user.email,
        passwordSalt: salt,
        passwordHash: hash,
        role: data.user.role || 'user',
        ownerVerified: Boolean(data.user.ownerVerified),
        ownerToken: data.user.ownerToken,
        createdAt: data.user.createdAt,
        updatedAt: new Date().toISOString(),
        profileData
      };
      users.push(stored);
      saveAllUsersAccounts(users, 'register-user');
      const session = toSession(stored);
      setActiveAuthSession(session);
      applyUserProfileDataToDevice(profileData, cleanName);
      return { ok: true, message: data.message, user: session };
    }
  } catch {
    // Fallback to local registration below if offline
  }

  const salt = generateSalt();
  const passwordHash = await computePasswordHash(password, salt);
  const nowIso = new Date().toISOString();

  const newAccount: StoredUserAccount = {
    id: 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
    fullName: cleanName,
    email: cleanEmail,
    passwordSalt: salt,
    passwordHash,
    role: 'user',
    ownerVerified: false,
    ownerToken: undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
    profileData
  };

  users.push(newAccount);
  saveAllUsersAccounts(users, 'register-user');

  const session = toSession(newAccount);
  setActiveAuthSession(session);
  applyUserProfileDataToDevice(profileData, cleanName);

  return {
    ok: true,
    message: 'تم إنشاء حسابك بنجاح وتسجيل دخولك تلقائياً.',
    user: session
  };
}

export async function loginUserAccount(params: {
  email: string;
  password: string;
  ownerSecurityKey?: string;
}): Promise<{ ok: boolean; message: string; user?: AuthUserSession }> {
  const cleanEmail = normalizeEmail(params.email);
  const password = String(params.password || '');

  if (!cleanEmail || !password) {
    return { ok: false, message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' };
  }

  // Try server login first
  try {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password,
        ownerSecurityKey: params.ownerSecurityKey
      })
    });
    const data = await resp.json();
    if (data && data.ok && data.user) {
      const users = loadAllUsersAccounts();
      const salt = generateSalt();
      const hash = await computePasswordHash(password, salt);
      const idx = users.findIndex((u) => normalizeEmail(u.email) === cleanEmail);
      const mergedProfile: UserProfileProgress = {
        ...readCurrentDeviceProfileData(data.user.fullName),
        ...(idx >= 0 ? users[idx].profileData : {}),
        ...(data.user.profileData || {})
      };
      const accountRecord: StoredUserAccount = {
        id: data.user.id,
        fullName: data.user.fullName,
        email: data.user.email,
        passwordSalt: salt,
        passwordHash: hash,
        role: data.user.role || 'user',
        ownerVerified: Boolean(data.user.ownerVerified),
        ownerToken: data.user.ownerToken,
        createdAt: data.user.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        profileData: mergedProfile
      };
      if (idx >= 0) {
        users[idx] = accountRecord;
      } else {
        users.push(accountRecord);
      }
      saveAllUsersAccounts(users);
      const session = toSession(accountRecord);
      setActiveAuthSession(session);
      applyUserProfileDataToDevice(mergedProfile, accountRecord.fullName);
      return {
        ok: true,
        message: data.message,
        user: session
      };
    }
  } catch {
    // Fallback to local account database
  }

  const users = loadAllUsersAccounts();
  const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (!found) {
    return {
      ok: false,
      message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
    };
  }

  if (found.disabled) {
    return {
      ok: false,
      message: 'هذا الحساب معطّل حالياً من قِبل إدارة التطبيق.'
    };
  }

  const computedHash = await computePasswordHash(password, found.passwordSalt);
  if (computedHash !== found.passwordHash) {
    return {
      ok: false,
      message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
    };
  }


  const session = toSession(found);
  setActiveAuthSession(session);
  applyUserProfileDataToDevice(found.profileData, found.fullName);

  return {
    ok: true,
    message: `أهلاً بك مجدداً ${found.fullName}، تم تسجيل الدخول بنجاح.`,
    user: session
  };
}

/**
 * Dedicated Owner Login Verification (Server-verified Email + Password only)
 */
export async function verifyOwnerAccountIdentity(params: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; message: string; user?: AuthUserSession }> {
  const cleanEmail = normalizeEmail(params.email);
  const rawPassword = String(params.password || '');
  if (!cleanEmail || !rawPassword) {
    return { ok: false, message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' };
  }
  try {
    const resp = await fetch('/api/owner/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password: rawPassword })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok || !data.user?.ownerToken) {
      return { ok: false, message: data?.message || 'بيانات الدخول غير صحيحة.' };
    }
    const users = loadAllUsersAccounts();
    const salt = generateSalt();
    const hash = await computePasswordHash(rawPassword, salt);
    const ownerRecord: StoredUserAccount = {
      id: data.user.id,
      fullName: data.user.fullName,
      email: normalizeEmail(data.user.email),
      passwordSalt: salt,
      passwordHash: hash,
      role: 'owner',
      ownerVerified: true,
      ownerToken: data.user.ownerToken,
      createdAt: data.user.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      profileData: data.user.profileData || readCurrentDeviceProfileData('')
    };
    const others = users.filter((u) => normalizeEmail(u.email) !== ownerRecord.email);
    saveAllUsersAccounts([ownerRecord, ...others], 'owner-server-verified');
    const session = toSession(ownerRecord);
    setActiveAuthSession(session);
    return { ok: true, message: data.message || 'تم تسجيل دخول المالك بنجاح.', user: session };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم للتحقق من المالك.' };
  }
}

// Owner claim: secret phrase + email + phone, then the delivered code.
// The phrase and code are sent to the server only and never stored locally.
export async function startOwnerClaim(params: {
  phrase: string;
  email: string;
  phone: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  try {
    const resp = await fetch('/api/owner/claim/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phrase: String(params.phrase || ''),
        email: normalizeEmail(params.email),
        phone: String(params.phone || '').trim(),
        newPassword: String(params.newPassword || '')
      })
    });
    const data = await resp.json().catch(() => null);
    return { ok: Boolean(resp.ok && data?.ok), message: data?.message || 'تعذر بدء تثبيت المالك.' };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export async function confirmOwnerClaim(params: {
  email: string;
  code: string;
}): Promise<{ ok: boolean; message: string; user?: AuthUserSession }> {
  const cleanEmail = normalizeEmail(params.email);
  try {
    const resp = await fetch('/api/owner/claim/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, code: String(params.code || '').trim() })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok || !data.user?.ownerToken) {
      return { ok: false, message: data?.message || 'تعذر تثبيت المالك.' };
    }
    const users = loadAllUsersAccounts();
    const ownerRecord: StoredUserAccount = {
      id: data.user.id,
      fullName: data.user.fullName,
      email: normalizeEmail(data.user.email),
      passwordSalt: '',
      passwordHash: '',
      role: 'owner',
      ownerVerified: true,
      ownerToken: data.user.ownerToken,
      createdAt: data.user.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      profileData: data.user.profileData || readCurrentDeviceProfileData('')
    };
    const others = users.filter((u) => normalizeEmail(u.email) !== ownerRecord.email);
    saveAllUsersAccounts([ownerRecord, ...others], 'owner-claimed');
    const session = toSession(ownerRecord);
    setActiveAuthSession(session);
    return { ok: true, message: data.message || 'ثُبّت مالك التطبيق بنجاح.', user: session };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export async function requestOwnerPasswordResetLink(email: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return { ok: false, message: 'يرجى إدخال البريد الإلكتروني.' };
  try {
    const resp = await fetch('/api/owner/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail })
    });
    const data = await resp.json().catch(() => null);
    // The reset link is delivered to the owner email only; it is never
    // returned to the browser.
    return { ok: Boolean(resp.ok && data?.ok), message: data?.message || 'تعذر إرسال رابط الاستعادة.' };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export async function completeOwnerPasswordReset(params: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return completePasswordResetWithToken(params);
}

export function logoutUserAccount(): void {
  const active = getActiveAuthSession();
  if (active) {
    const users = loadAllUsersAccounts();
    const idx = users.findIndex((u) => u.id === active.id);
    if (idx >= 0) {
      users[idx] = {
        ...users[idx],
        updatedAt: new Date().toISOString(),
        profileData: readCurrentDeviceProfileData(users[idx].fullName)
      };
      saveAllUsersAccounts(users);
    }
  }
  setActiveAuthSession(null);
}

export function updateLoggedInUserProfile(
  patch: Partial<{ fullName: string; profileData: Partial<UserProfileProgress> }>
): AuthUserSession | null {
  const active = getActiveAuthSession();
  if (!active) return null;

  const users = loadAllUsersAccounts();
  const idx = users.findIndex((u) => u.id === active.id);
  if (idx < 0) return null;

  const updatedProfile: UserProfileProgress = {
    ...users[idx].profileData,
    ...readCurrentDeviceProfileData(users[idx].fullName),
    ...(patch.profileData || {})
  };

  const updatedAccount: StoredUserAccount = {
    ...users[idx],
    fullName: patch.fullName ? patch.fullName.trim() : users[idx].fullName,
    updatedAt: new Date().toISOString(),
    profileData: updatedProfile
  };

  users[idx] = updatedAccount;
  saveAllUsersAccounts(users);

  const nextSession = toSession(updatedAccount);
  setActiveAuthSession(nextSession);
  applyUserProfileDataToDevice(updatedProfile, updatedAccount.fullName);
  return nextSession;
}

// ============================================================================
export async function requestPasswordResetLink(email: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return { ok: false, message: 'يرجى إدخال البريد الإلكتروني.' };
  try {
    const resp = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail })
    });
    const data = await resp.json().catch(() => null);
    return { ok: Boolean(resp.ok && data?.ok), message: data?.message || 'تعذر إرسال رابط الاستعادة.' };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export async function validatePasswordResetToken(token: string): Promise<{ valid: boolean; message?: string }> {
  try {
    const resp = await fetch('/api/auth/verify-reset-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: String(token || '').trim() })
    });
    const data = await resp.json().catch(() => null);
    return { valid: Boolean(resp.ok && data?.valid), message: data?.message };
  } catch {
    return { valid: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export async function completePasswordResetWithToken(params: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  if (String(params.newPassword || '').length < 6) {
    return { ok: false, message: 'كلمة المرور الجديدة يجب أن تتكون من ٦ أحرف على الأقل.' };
  }
  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, message: 'كلمتا المرور غير متطابقتين.' };
  }
  try {
    const resp = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: String(params.token || '').trim(),
        newPassword: params.newPassword,
        confirmPassword: params.confirmPassword
      })
    });
    const data = await resp.json().catch(() => null);
    return { ok: Boolean(resp.ok && data?.ok), message: data?.message || 'تعذر تحديث كلمة المرور.' };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم.' };
  }
}

export function updateUserRoleAsOwner(params: {
  actorSession: AuthUserSession | null;
  targetEmail: string;
  newRole: 'moderator' | 'user';
  disabled?: boolean;
}): { ok: boolean; message: string } {
  if (!isVerifiedAppOwner(params.actorSession)) {
    return {
      ok: false,
      message: 'غير مصرح: هذه الصلاحية محصورة بمالك التطبيق الموثق (Namat4131@gmail.com) فقط.'
    };
  }

  const targetNorm = normalizeEmail(params.targetEmail);
  if (target.role === 'owner') {
    return {
      ok: false,
      message: 'حماية سيادية: لا يمكن تعديل صلاحيات مالك التطبيق (Namat4131@gmail.com) أو تعطيل حسابه.'
    };
  }

  const users = loadAllUsersAccounts();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === targetNorm);
  if (idx < 0) {
    return { ok: false, message: 'لم يتم العثور على الحساب المطلوب.' };
  }

  users[idx] = {
    ...users[idx],
    role: params.newRole,
    disabled: typeof params.disabled === 'boolean' ? params.disabled : users[idx].disabled,
    updatedAt: new Date().toISOString()
  };
  saveAllUsersAccounts(users, 'owner-update-user-role');

  return {
    ok: true,
    message: `تم تحديث صلاحيات الحساب (${params.targetEmail}) إلى (${
      params.newRole === 'moderator' ? 'مشرف' : 'مستخدم'
    }) بنجاح.`
  };
}

export function deleteUserAccountAsOwner(params: {
  actorSession: AuthUserSession | null;
  targetEmail: string;
}): { ok: boolean; message: string } {
  if (!isVerifiedAppOwner(params.actorSession)) {
    return {
      ok: false,
      message: 'غير مصرح: هذه الصلاحية محصورة بمالك التطبيق الموثق (Namat4131@gmail.com) فقط.'
    };
  }

  const targetNorm = normalizeEmail(params.targetEmail);
  if (target.role === 'owner') {
    return {
      ok: false,
      message: 'حماية سيادية: لا يمكن حذف حساب مالك التطبيق (Namat4131@gmail.com) تحت أي ظرف.'
    };
  }

  const users = loadAllUsersAccounts();
  const filtered = users.filter((u) => normalizeEmail(u.email) !== targetNorm);
  saveAllUsersAccounts(filtered, 'owner-delete-user');

  return {
    ok: true,
    message: `تم حذف الحساب (${params.targetEmail}) بعد حفظ نسخة احتياطية كاملة.`
  };
}
