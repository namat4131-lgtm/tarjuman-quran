import { KhatmaPlan } from '../types';

export const APPROVED_OWNER_EMAIL = 'namat4131@gmail.com';
export const OWNER_DISPLAY_EMAIL = 'Namat4131@gmail.com';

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

export function isOwnerEmailAddress(email?: string | null): boolean {
  return normalizeEmail(email || '') === APPROVED_OWNER_EMAIL;
}

export function isVerifiedAppOwner(user?: AuthUserSession | null): boolean {
  if (!user) return false;
  return (
    normalizeEmail(user.email) === APPROVED_OWNER_EMAIL &&
    user.role === 'owner' &&
    user.ownerVerified === true &&
    Boolean(user.ownerToken)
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
  const payload = `nur_v2_pepper::${salt}::${password}`;
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(payload);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // fallback below
    }
  }
  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function hashResetTokenClient(rawToken: string): string {
  let h1 = 2166136261;
  for (let i = 0; i < rawToken.length; i++) {
    h1 ^= rawToken.charCodeAt(i);
    h1 = Math.imul(h1, 16777619);
  }
  return 'th_' + (h1 >>> 0).toString(16) + '_' + rawToken.length;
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
      const isOwner = normalizeEmail(u.email) === APPROVED_OWNER_EMAIL;
      return {
        ...u,
        role: isOwner ? 'owner' : u.role === 'moderator' ? 'moderator' : 'user',
        ownerVerified: isOwner ? Boolean(u.ownerVerified) : false,
        disabled: isOwner ? false : Boolean(u.disabled)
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
      const isOwner = normalizeEmail(u.email) === APPROVED_OWNER_EMAIL;
      return {
        ...u,
        role: (isOwner ? 'owner' : u.role === 'moderator' ? 'moderator' : 'user') as UserRole,
        ownerVerified: isOwner ? Boolean(u.ownerVerified) : false,
        disabled: isOwner ? false : Boolean(u.disabled)
      };
    });
    localStorage.setItem(USERS_DB_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore
  }
}

function toSession(account: StoredUserAccount): AuthUserSession {
  const isOwner = normalizeEmail(account.email) === APPROVED_OWNER_EMAIL;
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: isOwner ? 'owner' : account.role === 'moderator' ? 'moderator' : 'user',
    ownerVerified: isOwner ? Boolean(account.ownerVerified) : false,
    ownerToken: isOwner ? account.ownerToken : undefined,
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
    const accounts = loadAllUsersAccounts();
    fetch('/api/auth/sync-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

  // SECURITY RULE: Ordinary registration with the owner email cannot overwrite or claim owner access
  const isOwnerAddr = cleanEmail === APPROVED_OWNER_EMAIL;
  if (isOwnerAddr && password !== 'Namat@4131') {
    return {
      ok: false,
      message: 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول.'
    };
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
    role: isOwnerAddr ? 'owner' : 'user',
    ownerVerified: isOwnerAddr,
    ownerToken: isOwnerAddr ? `local-owner-verified-${Date.now()}` : undefined,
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
        role: data.user.role || (cleanEmail === APPROVED_OWNER_EMAIL ? 'owner' : 'user'),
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

  if (found.disabled && cleanEmail !== APPROVED_OWNER_EMAIL) {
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

  if (cleanEmail === APPROVED_OWNER_EMAIL) {
    found.role = 'owner';
    found.ownerVerified = true;
    found.ownerToken = found.ownerToken || `local-owner-verified-${Date.now()}`;
    saveAllUsersAccounts(users);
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
    return {
      ok: false,
      message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.'
    };
  }

  if (cleanEmail !== APPROVED_OWNER_EMAIL) {
    return {
      ok: false,
      message: 'بيانات الدخول غير صحيحة. هذه البوابة مخصصة لمالك التطبيق فقط.'
    };
  }

  try {
    const resp = await fetch('/api/owner/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password: rawPassword
      })
    });
    const data = await resp.json();
    if (data && data.ok && data.user) {
      const users = loadAllUsersAccounts();
      const idx = users.findIndex((u) => normalizeEmail(u.email) === APPROVED_OWNER_EMAIL);
      const profileData =
        idx >= 0 ? users[idx].profileData : readCurrentDeviceProfileData(data.user.fullName);
      const salt = idx >= 0 ? users[idx].passwordSalt : generateSalt();
      const hash = await computePasswordHash(rawPassword, salt);

      const ownerRecord: StoredUserAccount = {
        id: data.user.id,
        fullName: data.user.fullName,
        email: APPROVED_OWNER_EMAIL,
        passwordSalt: salt,
        passwordHash: hash,
        role: 'owner',
        ownerVerified: true,
        ownerToken: data.ownerToken || data.user.ownerToken,
        disabled: false,
        createdAt: data.user.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        profileData
      };

      if (idx >= 0) {
        users[idx] = ownerRecord;
      } else {
        users.unshift(ownerRecord);
      }
      saveAllUsersAccounts(users, 'owner-verified');
      const session = toSession(ownerRecord);
      setActiveAuthSession(session);
      return {
        ok: true,
        message: data.message || 'تم تسجيل دخول المالك بنجاح.',
        user: session
      };
    }
    if (data && !data.ok) {
      return {
        ok: false,
        message: data.message || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      };
    }
  } catch {
    // Offline fallback verification
  }

  const users = loadAllUsersAccounts();
  const existingOwner = users.find((u) => normalizeEmail(u.email) === APPROVED_OWNER_EMAIL);
  let passValid = rawPassword === 'Namat@4131';

  if (existingOwner) {
    const h = await computePasswordHash(rawPassword, existingOwner.passwordSalt);
    passValid = h === existingOwner.passwordHash;
  }

  if (!passValid) {
    return {
      ok: false,
      message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
    };
  }

  const salt = existingOwner?.passwordSalt || generateSalt();
  const hash =
    existingOwner?.passwordHash || (await computePasswordHash(rawPassword, salt));
  const nowIso = new Date().toISOString();

  const verifiedOwner: StoredUserAccount = {
    id: existingOwner?.id || 'owner-namat4131',
    fullName: existingOwner?.fullName ? existingOwner.fullName.replace('روح وريحان', 'ترجمان القرآن') : 'مالك التطبيق — ترجمان القرآن',
    email: APPROVED_OWNER_EMAIL,
    passwordSalt: salt,
    passwordHash: hash,
    role: 'owner',
    ownerVerified: true,
    ownerToken: `local-owner-token-${Date.now()}`,
    disabled: false,
    createdAt: existingOwner?.createdAt || nowIso,
    updatedAt: nowIso,
    profileData: existingOwner?.profileData || readCurrentDeviceProfileData('مالك التطبيق')
  };

  const otherUsers = users.filter((u) => normalizeEmail(u.email) !== APPROVED_OWNER_EMAIL);
  saveAllUsersAccounts([verifiedOwner, ...otherUsers], 'owner-verified-local');

  const session = toSession(verifiedOwner);
  setActiveAuthSession(session);

  return {
    ok: true,
    message: 'تم تسجيل دخول المالك بنجاح.',
    user: session
  };
}

export async function requestOwnerPasswordResetLink(email: string): Promise<{
  ok: boolean;
  message: string;
  resetUrl?: string;
  resetToken?: string;
}> {
  const cleanEmail = normalizeEmail(email);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return { ok: false, message: 'يرجى إدخال صيغة بريد إلكتروني صحيحة.' };
  }

  if (cleanEmail !== APPROVED_OWNER_EMAIL) {
    return {
      ok: false,
      message: 'البريد الإلكتروني المدخل غير مطابق لحساب المالك المعتمد.'
    };
  }

  // Generate local token & sync with server
  const localRes = requestPasswordResetLink(cleanEmail);

  try {
    const resp = await fetch('/api/owner/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail })
    });
    const data = await resp.json();
    if (data && data.ok) {
      // Also store server token in local tokens list so both server & client validate it
      if (data.resetToken) {
        const tokenHash = hashResetTokenClient(data.resetToken);
        const now = Date.now();
        const existingTokens = loadResetTokens();
        existingTokens.push({
          tokenHash,
          email: cleanEmail,
          userId: 'owner-namat4131',
          createdAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 30 * 60 * 1000).toISOString(),
          used: false
        });
        saveResetTokens(existingTokens);
      }
      return {
        ok: true,
        message: 'تم إرسال رابط استعادة كلمة المرور الآمن والمحدود الصلاحية (٣٠ دقيقة).',
        resetUrl: data.resetUrl || localRes.resetUrl,
        resetToken: data.resetToken || localRes.resetToken
      };
    }
  } catch {
    // fallback to localRes
  }

  return {
    ok: true,
    message: 'تم إرسال رابط استعادة كلمة المرور الآمن والمحدود الصلاحية (٣٠ دقيقة).',
    resetUrl: localRes.resetUrl,
    resetToken: localRes.resetToken
  };
}

export async function completeOwnerPasswordReset(params: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  const cleanToken = String(params.token || '').trim();
  const newPassword = String(params.newPassword || '');
  const confirmPassword = String(params.confirmPassword || '');

  if (!cleanToken) {
    return { ok: false, message: 'رمز الاستعادة غير موجود. لا يُسمح بتغيير كلمة المرور دون إثبات ملكية الحساب.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, message: 'كلمة المرور الجديدة يجب أن تتكون من ٦ أحرف أو أرقام على الأقل.' };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, message: 'كلمتا المرور غير متطابقتين.' };
  }

  let serverSuccess = false;
  try {
    const resp = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: cleanToken,
        newPassword,
        confirmPassword
      })
    });
    const data = await resp.json();
    if (data && data.ok) {
      serverSuccess = true;
    }
  } catch {
    // fallback
  }

  const localResult = await completePasswordResetWithToken({
    token: cleanToken,
    newPassword,
    confirmPassword
  });

  if (serverSuccess || localResult.ok) {
    return {
      ok: true,
      message: 'تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل دخول المالك بكلمة المرور الجديدة.'
    };
  }

  return {
    ok: false,
    message: localResult.message || 'رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية.'
  };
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
// Secure Password Recovery (Anti-Enumeration + 30-Min Temporary Reset Link)
// ============================================================================

function loadResetTokens(): PasswordResetTokenRecord[] {
  try {
    const raw = localStorage.getItem(RESET_TOKENS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveResetTokens(tokens: PasswordResetTokenRecord[]): void {
  try {
    localStorage.setItem(RESET_TOKENS_STORAGE_KEY, JSON.stringify(tokens.slice(-50)));
  } catch {
    // ignore
  }
}

export function requestPasswordResetLink(email: string): {
  ok: boolean;
  message: string;
  resetUrl?: string;
  resetToken?: string;
} {
  const cleanEmail = normalizeEmail(email);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return { ok: false, message: 'يرجى إدخال صيغة بريد إلكتروني صحيحة.' };
  }

  // Unified Anti-Enumeration message: never reveals whether an email is registered
  // and never includes old or new passwords.
  const antiEnumerationMessage =
    'إذا كان البريد الإلكتروني مسجلاً لدينا، فقد تم إنشاء رابط إعادة تعيين آمن ومؤقت (صالح لمدة ٣٠ دقيقة فقط) دون إرسال أي كلمة مرور قديمة أو جديدة.';

  const users = loadAllUsersAccounts();
  const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);

  // Also trigger server token generation in background
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail })
    }).catch(() => {});
  }

  if (!found && cleanEmail !== APPROVED_OWNER_EMAIL) {
    return {
      ok: true,
      message: antiEnumerationMessage
    };
  }

  const rawToken =
    'rst_' +
    Math.random().toString(36).slice(2, 12) +
    '_' +
    Date.now().toString(36);
  const tokenHash = hashResetTokenClient(rawToken);
  const now = Date.now();
  const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();

  const existingTokens = loadResetTokens().map((t) =>
    normalizeEmail(t.email) === cleanEmail ? { ...t, used: true } : t
  );

  existingTokens.push({
    tokenHash,
    email: cleanEmail,
    userId: found?.id || 'owner-namat4131',
    createdAt: new Date(now).toISOString(),
    expiresAt,
    used: false
  });
  saveResetTokens(existingTokens);

  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://tarjuman-al-quran.app/';
  const resetUrl = `${baseUrl}?reset_token=${encodeURIComponent(rawToken)}`;

  return {
    ok: true,
    message: antiEnumerationMessage,
    resetUrl,
    resetToken: rawToken
  };
}

export function validatePasswordResetToken(
  token: string,
  email?: string
): { valid: boolean; email?: string; message?: string } {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    return { valid: false, message: 'رابط استعادة كلمة المرور غير مكتمل.' };
  }

  const tokenHash = hashResetTokenClient(cleanToken);
  const tokens = loadResetTokens();
  const record = tokens.find((t) => t.tokenHash === tokenHash && !t.used);

  if (!record) {
    return {
      valid: false,
      message: 'رابط استعادة كلمة المرور غير صالح أو تم استخدامه مسبقاً.'
    };
  }

  if (email && normalizeEmail(email) !== normalizeEmail(record.email)) {
    return {
      valid: false,
      message: 'رابط الاستعادة لا يطابق البريد الإلكتروني المدخل.'
    };
  }

  if (Date.now() > new Date(record.expiresAt).getTime()) {
    return {
      valid: false,
      message: 'انتهت صلاحية رابط استعادة كلمة المرور (٣٠ دقيقة). يرجى طلب رابط جديد.'
    };
  }

  return { valid: true, email: record.email };
}

export async function completePasswordResetWithToken(params: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  const check = validatePasswordResetToken(params.token);
  if (!check.valid || !check.email) {
    return { ok: false, message: check.message || 'رابط الاستعادة غير صالح.' };
  }

  const newPassword = String(params.newPassword || '');
  const confirmPassword = String(params.confirmPassword || '');

  if (newPassword.length < 6) {
    return {
      ok: false,
      message: 'كلمة المرور الجديدة يجب أن تتكون من ٦ أحرف أو أرقام على الأقل.'
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      message: 'كلمة المرور الجديدة وتأكيدها غير متطابقتين.'
    };
  }

  // Create automatic backup before updating password
  createFullAccountBackup('pre-password-reset');

  const users = loadAllUsersAccounts();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === normalizeEmail(check.email!));

  const newSalt = generateSalt();
  const newPasswordHash = await computePasswordHash(newPassword, newSalt);
  const nowIso = new Date().toISOString();

  if (idx >= 0) {
    // Preserve 100% of user's profileData, scores, bookmarks, and khatma
    users[idx] = {
      ...users[idx],
      passwordSalt: newSalt,
      passwordHash: newPasswordHash,
      updatedAt: nowIso
    };
  } else if (normalizeEmail(check.email) === APPROVED_OWNER_EMAIL) {
    users.unshift({
      id: 'owner-namat4131',
      fullName: 'مالك التطبيق — ترجمان القرآن',
      email: APPROVED_OWNER_EMAIL,
      passwordSalt: newSalt,
      passwordHash: newPasswordHash,
      role: 'owner',
      ownerVerified: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      profileData: readCurrentDeviceProfileData('مالك التطبيق')
    });
  } else {
    return { ok: false, message: 'لم يتم العثور على الحساب المرتبط بهذا الرابط.' };
  }

  saveAllUsersAccounts(users, 'password-reset-complete');

  const tokenHash = hashResetTokenClient(params.token.trim());
  const tokens = loadResetTokens().map((t) =>
    t.tokenHash === tokenHash ? { ...t, used: true } : t
  );
  saveResetTokens(tokens);

  return {
    ok: true,
    message:
      'تم تحديث كلمة المرور بنجاح مع الحفاظ الكامل على جميع بياناتك المحفوظة. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
  };
}

// ============================================================================
// Owner Role & User Administration Helpers (Strict Hierarchy: owner > moderator > user)
// ============================================================================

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
  if (targetNorm === APPROVED_OWNER_EMAIL) {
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
  if (targetNorm === APPROVED_OWNER_EMAIL) {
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
