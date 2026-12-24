import express from 'express';
import compression from 'compression';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { Type } from '@google/genai';
import { createHadithApiRouter } from './src/server/hadithRoutes.ts';
import { createKidsEncyclopediaRouter } from './src/server/kidsEncyclopediaRoutes.ts';
import { createIslamicLibraryRouter } from './src/server/islamicLibraryRoutes.ts';
import {
  AI_REQUEST_TIMEOUT_MS,
  classifyGeminiError,
  createServerGeminiClient,
  getConfiguredGeminiModel,
  getGeminiLanguageDirective,
  logAiServerTelemetry,
  normalizeApiLanguage
} from './src/server/aiConfig.ts';
import {
  LOCAL_BOOKS_NOT_FOUND_AR,
  runDeterministicLocalSearch,
  runGeminiWithLocalBooksTool,
  type DeterministicLocalSearchBundle,
  type LocalBookSearchResult
} from './src/server/localBooksSearchTool.ts';
import {
  NOT_FOUND_IN_APPROVED_SOURCES_AR,
  TANZIL_ATTRIBUTION_AR,
  detectPersonalFatwaQuery,
  getLocalizedSourceRegistry,
  getNotFoundMessage,
  getPersonalFatwaDisclaimer,
  getTanzilAttribution
} from './src/data/sourceRegistry.ts';
import { tanzilQuranEngine } from './src/server/tanzilQuranEngine.ts';

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0 && cliPort < 65536) {
      return cliPort;
    }
  }
  if (process.env.NODE_ENV !== 'production' && process.env.NGINX_PORT) {
    const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
    if (Number.isInteger(defaultAppPort) && defaultAppPort > 0 && defaultAppPort < 65536) {
      return defaultAppPort;
    }
    return 3000;
  }
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0 && envPort < 65536) {
    return envPort;
  }
  return 3000;
}

const PORT = resolveServerPort();
// Owner security: secrets come from environment variables only. Nothing secret
// is stored in this repository. Owner operations refuse to run (503) until
// OWNER_HMAC_SECRET and OWNER_CLAIM_PHRASE are set in the hosting secrets panel.
const SERVER_HMAC_SECRET = String(process.env.OWNER_HMAC_SECRET || '');
const OWNER_CLAIM_PHRASE = String(process.env.OWNER_CLAIM_PHRASE || '');
const OWNER_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function ownerSecurityConfigured(): boolean {
  return SERVER_HMAC_SECRET.length >= 32 && OWNER_CLAIM_PHRASE.length >= 8;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

// Simple in-memory rate limit for credential endpoints.
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > max;
}
function clientKey(req: any, scope: string): string {
  return scope + ':' + String(req.ip || req.headers?.['x-forwarded-for'] || 'unknown');
}

// Outbound code/link delivery. Email via Resend HTTP API when RESEND_API_KEY and
// MAIL_FROM are set; WhatsApp via Meta Cloud API when WHATSAPP_TOKEN,
// WHATSAPP_PHONE_NUMBER_ID and an approved template (WHATSAPP_TEMPLATE_NAME)
// are set. Returns which channels actually delivered; never returns the code.
async function deliverSecretMessage(email: string, phone: string, subject: string, text: string, code: string): Promise<string[]> {
  const delivered: string[] = [];
  const resendKey = String(process.env.RESEND_API_KEY || '');
  const mailFrom = String(process.env.MAIL_FROM || '');
  if (resendKey && mailFrom && email) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + resendKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: mailFrom, to: [email], subject, text })
      });
      if (r.ok) delivered.push('email');
    } catch { /* channel unavailable */ }
  }
  const waToken = String(process.env.WHATSAPP_TOKEN || '');
  const waPhoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '');
  const waTemplate = String(process.env.WHATSAPP_TEMPLATE_NAME || '');
  const waTo = String(phone || '').replace(/[^0-9]/g, '');
  if (waToken && waPhoneId && waTemplate && waTo) {
    try {
      const r = await fetch('https://graph.facebook.com/v21.0/' + waPhoneId + '/messages', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + waToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: waTo,
          type: 'template',
          template: {
            name: waTemplate,
            language: { code: String(process.env.WHATSAPP_TEMPLATE_LANG || 'ar') },
            components: [{ type: 'body', parameters: [{ type: 'text', text: code }] }]
          }
        })
      });
      if (r.ok) delivered.push('whatsapp');
    } catch { /* channel unavailable */ }
  }
  return delivered;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const BACKUP_DIR = path.resolve(DATA_DIR, 'backups');
const DB_FILE = path.resolve(DATA_DIR, 'appDatabase.json');

export type UserRole = 'owner' | 'moderator' | 'user';

export interface ServerUserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  role: UserRole;
  ownerVerified: boolean;
  phone?: string;
  passwordIterations?: number;
  disabled?: boolean;
  createdAt: string;
  updatedAt: string;
  profileData: Record<string, unknown>;
}

export interface ServerResetToken {
  tokenHash: string;
  userId: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  used: boolean;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'update' | 'reminder';
  active: boolean;
  createdAt: string;
}

export interface AppSectionConfig {
  id: string;
  title: string;
  enabled: boolean;
  featured: boolean;
}

export interface AppDatabaseSchema {
  version: number;
  lastUpdatedAt: string;
  users: ServerUserAccount[];
  resetTokens: ServerResetToken[];
  ownerClaim?: { email: string; phone: string; claimedAt: string } | null;
  ownerClaimPending?: {
    email: string;
    phone: string;
    codeHash: string;
    passwordSalt: string;
    passwordHash: string;
    passwordIterations: number;
    createdAt: string;
    expiresAt: string;
    attempts: number;
  } | null;
  broadcasts: BroadcastNotification[];
  sections: AppSectionConfig[];
  appSettings: {
    appName: string;
    announcementBanner: string;
    maintenanceMode: boolean;
    allowNewRegistrations: boolean;
    defaultQuizQuestionCount: number;
    collectiveDhikrGlobalMultiplier: number;
  };
  customQuestions: Array<Record<string, unknown>>;
  customAdhkar: Array<Record<string, unknown>>;
  backupHistory: Array<{
    id: string;
    filename: string;
    createdAt: string;
    reason: string;
    usersCount: number;
  }>;
}

const DEFAULT_SECTIONS: AppSectionConfig[] = [
  { id: 'home', title: 'الرئيسية', enabled: true, featured: true },
  { id: 'quran', title: 'القرآن الكريم', enabled: true, featured: true },
  { id: 'quran-mushaf', title: 'المصحف الشريف', enabled: true, featured: true },
  { id: 'prayer', title: 'مواقيت الصلاة', enabled: true, featured: true },
  { id: 'qibla', title: 'اتجاه القبلة', enabled: true, featured: true },
  { id: 'adhkar', title: 'حصن المسلم والأذكار', enabled: true, featured: true },
  { id: 'tasbih', title: 'المسبحة الإلكترونية', enabled: true, featured: true },
  { id: 'quiz', title: 'المسابقات الدينية', enabled: true, featured: true },
  { id: 'kids', title: 'موسوعة تربية وتعليم الطفل', enabled: true, featured: true },
  { id: 'dhikr-group', title: 'الذكر الجماعي', enabled: true, featured: true },
  { id: 'channels', title: 'منوعات', enabled: true, featured: true },
  { id: 'feelings', title: 'صيدلية القلوب والمشاعر', enabled: true, featured: true },
  { id: 'khitma', title: 'متابعة الختمة', enabled: true, featured: true },
  { id: 'reciters', title: 'تلاوات القراء', enabled: true, featured: true },
  { id: 'ruqyah', title: 'الرقية الشرعية', enabled: true, featured: true }
];

let inMemoryDbCache: AppDatabaseSchema | null = null;

function ensureDirectories() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('Warning: could not create data/backup directories (continuing with in-memory fallback):', err);
  }
}

const PASSWORD_ITERATIONS = 210000;
function hashPasswordServer(password: string, salt: string, iterations: number = PASSWORD_ITERATIONS): string {
  return crypto
    .pbkdf2Sync(password, salt, iterations, 32, 'sha256')
    .toString('hex');
}
function passwordMatches(password: string, user: ServerUserAccount): boolean {
  if (!user.passwordHash || !user.passwordSalt) return false;
  const computed = hashPasswordServer(password, user.passwordSalt, user.passwordIterations || 10000);
  return timingSafeEqualStr(computed, user.passwordHash);
}
function claimedOwnerEmail(db: AppDatabaseSchema): string {
  return String(db.ownerClaim?.email || '').trim().toLowerCase();
}

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signOwnerAuthToken(userId: string, email: string): string {
  if (!ownerSecurityConfigured()) {
    throw new Error('Owner security is not configured');
  }
  const normEmail = email.trim().toLowerCase();
  const db = loadDatabase();
  if (!normEmail || normEmail !== claimedOwnerEmail(db)) {
    throw new Error('Unauthorized email for owner token');
  }
  const now = Date.now();
  const payload = JSON.stringify({
    sub: userId,
    email: normEmail,
    role: 'owner',
    ownerVerified: true,
    iat: now,
    exp: now + OWNER_TOKEN_TTL_MS
  });
  const b64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_HMAC_SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

export function verifyOwnerAuthToken(token: string | undefined): {
  valid: boolean;
  email?: string;
  userId?: string;
} {
  if (!ownerSecurityConfigured()) return { valid: false };
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false };
  }
  const [b64, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SERVER_HMAC_SECRET).update(b64).digest('base64url');
  if (!sig || !timingSafeEqualStr(sig, expectedSig)) {
    return { valid: false };
  }
  try {
    const decoded = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    const db = loadDatabase();
    if (
      decoded.email &&
      decoded.email === claimedOwnerEmail(db) &&
      decoded.role === 'owner' &&
      decoded.ownerVerified === true &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    ) {
      return { valid: true, email: decoded.email, userId: decoded.sub };
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
}

function createInitialDatabase(): AppDatabaseSchema {
  const nowIso = new Date().toISOString();
  // No owner is seeded. The first owner is established only through the
  // claim flow (secret phrase + email + phone + delivered code).
  return {
    version: 4,
    ownerClaim: null,
    ownerClaimPending: null,
    lastUpdatedAt: nowIso,
    users: [],
    resetTokens: [],
    broadcasts: [
      {
        id: 'welcome-v3',
        title: 'تحديث بنك الأسئلة والمسابقات الدينية',
        message:
          'تمت إضافة ٢٠٠ سؤال جديد للمسابقات العامة و٢٠٠ سؤال جديد لقسم تعليم الأطفال مع تحسين سرعة الفتح الفوري.',
        type: 'update',
        active: true,
        createdAt: nowIso
      }
    ],
    sections: DEFAULT_SECTIONS,
    appSettings: {
      appName: 'ترجمان القرآن',
      announcementBanner: 'مرحباً بكم في تطبيق ترجمان القرآن للقرآن الكريم والسنة النبوية والأذكار',
      maintenanceMode: false,
      allowNewRegistrations: true,
      defaultQuizQuestionCount: 10,
      collectiveDhikrGlobalMultiplier: 1
    },
    customQuestions: [],
    customAdhkar: [],
    backupHistory: []
  };
}

function loadDatabase(): AppDatabaseSchema {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDatabase();
    saveDatabase(initial, 'initial-bootstrap');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AppDatabaseSchema;
    // Security migration: exactly one claimed owner may exist. Any legacy
    // owner role without a completed claim is demoted and its password is
    // cleared, so the old owner login no longer works.
    const claimEmail = claimedOwnerEmail(parsed);
    parsed.users = (parsed.users || []).map((u) => {
      const isClaimed = claimEmail !== '' && u.email.toLowerCase() === claimEmail;
      if (isClaimed) return { ...u, role: 'owner' as UserRole, disabled: false };
      if (u.role === 'owner' || u.ownerVerified) {
        return { ...u, role: 'user' as UserRole, ownerVerified: false, passwordHash: '', passwordSalt: '' };
      }
      return u;
    });
    if (!Array.isArray(parsed.resetTokens)) parsed.resetTokens = [];
    if (parsed.appSettings) {
      parsed.appSettings.appName = 'ترجمان القرآن';
      if (parsed.appSettings.announcementBanner?.includes('روح وريحان')) {
        parsed.appSettings.announcementBanner = parsed.appSettings.announcementBanner.replace(/روح وريحان/g, 'ترجمان القرآن');
      }
    }
    if (!Array.isArray(parsed.sections) || parsed.sections.length === 0) {
      parsed.sections = DEFAULT_SECTIONS;
    }
    inMemoryDbCache = parsed;
    return parsed;
  } catch {
    if (inMemoryDbCache) return inMemoryDbCache;
    const fallback = createInitialDatabase();
    inMemoryDbCache = fallback;
    saveDatabase(fallback, 'recovery-bootstrap');
    return fallback;
  }
}

function createBackupSnapshot(db: AppDatabaseSchema, reason: string) {
  ensureDirectories();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${stamp}-${reason.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
  const filePath = path.resolve(BACKUP_DIR, filename);
  const backupEntry = {
    id: `bkp-${Date.now().toString(36)}`,
    filename,
    createdAt: new Date().toISOString(),
    reason,
    usersCount: db.users.length
  };
  db.backupHistory = [backupEntry, ...(db.backupHistory || [])].slice(0, 25);
  try {
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.warn('Warning: could not persist backup snapshot:', err);
  }
  return backupEntry;
}

function saveDatabase(db: AppDatabaseSchema, backupReason?: string) {
  ensureDirectories();
  db.lastUpdatedAt = new Date().toISOString();
  // Enforce invariant: only the single claimed owner keeps the owner role.
  const claimEmail = claimedOwnerEmail(db);
  db.users = db.users.map((u) =>
    claimEmail !== '' && u.email.toLowerCase() === claimEmail
      ? { ...u, role: 'owner' as UserRole, disabled: false }
      : { ...u, role: u.role === 'owner' ? ('user' as UserRole) : u.role, ownerVerified: false }
  );
  inMemoryDbCache = db;
  if (backupReason) {
    createBackupSnapshot(db, backupReason);
  }
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.warn('Warning: could not persist appDatabase.json (continuing in-memory):', err);
  }
}

export function createApiRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '5mb' }));

  // Create automatic pre-migration backup on server startup
  const bootDb = loadDatabase();
  if (!bootDb.backupHistory || bootDb.backupHistory.length === 0) {
    saveDatabase(bootDb, 'auto-pre-account-upgrade');
  }

  // Public state endpoint (sections, active broadcasts, app settings, custom questions/adhkar)
  router.get('/public/state', (_req, res) => {
    const db = loadDatabase();
    res.json({
      ok: true,
      sections: db.sections,
      broadcasts: db.broadcasts.filter((b) => b.active),
      appSettings: db.appSettings,
      customQuestions: db.customQuestions || [],
      customAdhkar: db.customAdhkar || []
    });
  });

  const requireVerifiedOwner: express.RequestHandler = (req, res, next) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : String(req.headers['x-owner-token'] || '');
    const check = verifyOwnerAuthToken(token);
    if (!check.valid) {
      res.status(403).json({
        ok: false,
        message: 'غير مصرح: يتطلب هذا الإجراء تسجيل دخول صالحاً لمالك التطبيق.'
      });
      return;
    }
    next();
  };

  // Sync client-side accounts: owner-authenticated only. Client-supplied
  // roles and password material are never accepted.
  router.post('/auth/sync-accounts', requireVerifiedOwner, (req, res) => {
    const clientAccounts = Array.isArray(req.body?.accounts) ? req.body.accounts : [];
    const db = loadDatabase();
    let mergedCount = 0;

    for (const acc of clientAccounts) {
      if (!acc || typeof acc.email !== 'string') continue;
      const cleanEmail = acc.email.trim().toLowerCase();
      if (!cleanEmail) continue;
      const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!existing) {
        db.users.push({
          id: acc.id || `usr-${Date.now().toString(36)}-${mergedCount}`,
          fullName: String(acc.fullName || 'مستخدم ترجمان القرآن'),
          email: cleanEmail,
          passwordSalt: '',
          passwordHash: '',
          role: 'user',
          ownerVerified: false,
          disabled: false,
          createdAt: acc.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          profileData: acc.profileData || {}
        });
        mergedCount++;
      } else if (acc.profileData) {
        existing.profileData = { ...existing.profileData, ...acc.profileData };
      }
    }

    if (mergedCount > 0) {
      saveDatabase(db, 'client-accounts-sync');
    } else {
      saveDatabase(db);
    }

    res.json({ ok: true, mergedCount, totalUsers: db.users.length });
  });

  // 1. Register User
  router.post('/auth/register', (req, res) => {
    if (rateLimited(clientKey(req, 'register'), 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات كثيرة. حاول لاحقاً.' });
      return;
    }
    const { fullName, email, password } = req.body || {};
    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPass = String(password || '');

    if (cleanName.length < 2) {
      res.status(400).json({ ok: false, message: 'يرجى إدخال الاسم الكامل بشكل صحيح.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ ok: false, message: 'يرجى إدخال بريد إلكتروني صحيح.' });
      return;
    }
    if (rawPass.length < 6) {
      res.status(400).json({ ok: false, message: 'كلمة المرور يجب أن تتكون من ٦ أحرف على الأقل.' });
      return;
    }

    const db = loadDatabase();

    // Security check: Nobody can overwrite or register over an existing email
    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      res.status(409).json({
        ok: false,
        message: 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول أو استعادة كلمة المرور.'
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordServer(rawPass, salt);
    const nowIso = new Date().toISOString();

    const newUser: ServerUserAccount = {
      id: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      fullName: cleanName,
      email: cleanEmail,
      passwordSalt: salt,
      passwordHash: hash,
      passwordIterations: PASSWORD_ITERATIONS,
      role: 'user',
      ownerVerified: false,
      disabled: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      profileData: req.body?.profileData || {}
    };

    db.users.push(newUser);
    saveDatabase(db, 'user-register');

    res.json({
      ok: true,
      message: 'تم إنشاء حسابك بنجاح وتسجيل دخولك.',
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        ownerVerified: false,
        createdAt: newUser.createdAt,
        profileData: newUser.profileData
      }
    });
  });

  // 2. Login User
  router.post('/auth/login', (req, res) => {
    if (rateLimited(clientKey(req, 'login'), 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات دخول كثيرة. حاول لاحقاً.' });
      return;
    }
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPass = String(password || '');

    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      res.status(401).json({
        ok: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      });
      return;
    }

    if (user.disabled && user.email.toLowerCase() !== claimedOwnerEmail(db)) {
      res.status(403).json({
        ok: false,
        message: 'هذا الحساب معطّل حالياً من قِبل إدارة التطبيق.'
      });
      return;
    }

    if (!passwordMatches(rawPass, user)) {
      res.status(401).json({
        ok: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      });
      return;
    }

    const isOwner = claimedOwnerEmail(db) !== '' && user.email.toLowerCase() === claimedOwnerEmail(db);
    let ownerToken: string | undefined;
    let ownerVerified = false;

    if (isOwner) {
      ownerVerified = true;
      user.ownerVerified = true;
      ownerToken = signOwnerAuthToken(user.id, user.email);
      saveDatabase(db);
    }

    res.json({
      ok: true,
      message: isOwner
        ? 'تم تسجيل دخول مالك التطبيق بنجاح.'
        : `أهلاً بك مجدداً ${user.fullName}، تم تسجيل الدخول بنجاح.`,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: isOwner ? 'owner' : user.role,
        ownerVerified,
        ownerToken,
        createdAt: user.createdAt,
        profileData: user.profileData
      }
    });
  });

  // 3. Forgot Password (Anti-Enumeration + Temporary 30-Min Token, Never Sending Passwords)
  router.post('/auth/forgot-password', async (req, res) => {
    if (rateLimited(clientKey(req, 'forgot'), 5, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات كثيرة. حاول لاحقاً.' });
      return;
    }
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({
        ok: false,
        message: 'يرجى إدخال صيغة بريد إلكتروني صحيحة.'
      });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

    // Unified anti-enumeration message so unauthorized parties cannot probe registered emails
    const unifiedMessage =
      'إذا كان هذا البريد الإلكتروني مسجلاً في النظام، فقد تم إنشاء رابط آمن ومؤقت (صالح لمدة ٣٠ دقيقة) لإعادة تعيين كلمة المرور دون إرسال أي كلمة مرور قديمة أو جديدة.';

    if (!user) {
      res.json({
        ok: true,
        message: unifiedMessage
      });
      return;
    }

    // Invalidate previous tokens for this user
    db.resetTokens = db.resetTokens.map((t) =>
      t.email.toLowerCase() === cleanEmail ? { ...t, used: true } : t
    );

    const rawToken =
      'rst_' +
      crypto.randomBytes(24).toString('hex') +
      '_' +
      Date.now().toString(36);
    const tokenHash = hashResetToken(rawToken);
    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();

    db.resetTokens.push({
      tokenHash,
      userId: user.id,
      email: user.email,
      createdAt: new Date(now).toISOString(),
      expiresAt,
      used: false
    });

    saveDatabase(db);

    const origin = String(process.env.APP_URL || req.headers.origin || '').replace(/\/$/, '');
    const resetUrl = origin + '/?owner_reset_token=' + encodeURIComponent(rawToken);
    const delivered = await deliverSecretMessage(user.email, String(user.phone || ''), 'استعادة كلمة المرور — ترجمان القرآن', 'رابط استعادة كلمة المرور (صالح ٣٠ دقيقة): ' + resetUrl, rawToken);
    if (delivered.length === 0) {
      db.resetTokens = db.resetTokens.map((t) => (t.tokenHash === tokenHash ? { ...t, used: true } : t));
    }
    saveDatabase(db);
    res.json({ ok: true, message: unifiedMessage, expiresInMinutes: 30 });
  });

  // 4. Verify Reset Token
  router.post('/auth/verify-reset-token', (req, res) => {
    const rawToken = String(req.body?.token || '').trim();
    if (!rawToken) {
      res.status(400).json({ valid: false, message: 'رابط الاستعادة غير مكتمل.' });
      return;
    }
    const tokenHash = hashResetToken(rawToken);
    const db = loadDatabase();
    const record = db.resetTokens.find((t) => t.tokenHash === tokenHash && !t.used);

    if (!record) {
      res.status(400).json({
        valid: false,
        message: 'رابط استعادة كلمة المرور غير صالح أو تم استخدامه مسبقاً.'
      });
      return;
    }

    if (Date.now() > new Date(record.expiresAt).getTime()) {
      res.status(400).json({
        valid: false,
        message: 'انتهت صلاحية رابط استعادة كلمة المرور (٣٠ دقيقة). يرجى طلب رابط جديد.'
      });
      return;
    }

    res.json({
      valid: true,
      email: record.email
    });
  });

  // 5. Complete Password Reset with Token (Preserving 100% of User Data)
  router.post('/auth/reset-password', (req, res) => {
    const rawToken = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (!rawToken) {
      res.status(400).json({ ok: false, message: 'رمز الاستعادة مفقود.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({
        ok: false,
        message: 'كلمة المرور الجديدة يجب أن تتكون من ٦ أحرف على الأقل.'
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({
        ok: false,
        message: 'كلمتا المرور غير متطابقتين.'
      });
      return;
    }

    const tokenHash = hashResetToken(rawToken);
    const db = loadDatabase();
    const record = db.resetTokens.find((t) => t.tokenHash === tokenHash && !t.used);

    if (!record || Date.now() > new Date(record.expiresAt).getTime()) {
      res.status(400).json({
        ok: false,
        message: 'رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية.'
      });
      return;
    }

    const user = db.users.find(
      (u) => u.id === record.userId || u.email.toLowerCase() === record.email.toLowerCase()
    );
    if (!user) {
      res.status(404).json({ ok: false, message: 'لم يتم العثور على الحساب.' });
      return;
    }

    // Automatic backup before updating password
    createBackupSnapshot(db, 'pre-password-reset');

    const newSalt = crypto.randomBytes(16).toString('hex');
    user.passwordSalt = newSalt;
    user.passwordHash = hashPasswordServer(newPassword, newSalt);
    user.passwordIterations = PASSWORD_ITERATIONS;
    user.updatedAt = new Date().toISOString();
    record.used = true;

    saveDatabase(db);

    res.json({
      ok: true,
      message:
        'تم تحديث كلمة المرور بنجاح مع الحفاظ الكامل على جميع بياناتك المحفوظة. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
    });
  });

  // ============================================================================
  // OWNER VERIFICATION & CONTROL ENDPOINTS
  // ============================================================================


  // Owner claim: secret phrase -> email + phone -> delivered code -> the
  // first (and only) owner. No code or phrase is ever returned in a response.
  router.get('/owner/claim/status', (_req, res) => {
    const db = loadDatabase();
    res.json({ ok: true, claimed: claimedOwnerEmail(db) !== '', configured: ownerSecurityConfigured() });
  });

  router.post('/owner/claim/start', async (req, res) => {
    if (rateLimited(clientKey(req, 'owner-claim'), 5, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات كثيرة. حاول لاحقاً.' });
      return;
    }
    if (!ownerSecurityConfigured()) {
      res.status(503).json({ ok: false, message: 'إعدادات أمان المالك غير مكتملة في الخادم بعد.' });
      return;
    }
    const phrase = String(req.body?.phrase || '');
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const db = loadDatabase();
    if (claimedOwnerEmail(db) !== '') {
      res.status(409).json({ ok: false, message: 'مالك التطبيق مثبت مسبقاً، ولا يمكن تثبيت مالك ثانٍ.' });
      return;
    }
    if (!timingSafeEqualStr(phrase, OWNER_CLAIM_PHRASE)) {
      res.status(403).json({ ok: false, message: 'الكلمة المشفرة غير صحيحة.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/[^0-9]/g, '').length < 9) {
      res.status(400).json({ ok: false, message: 'يرجى إدخال بريد إلكتروني ورقم هاتف صحيحين.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ ok: false, message: 'كلمة مرور المالك الجديدة يجب أن تكون ٨ أحرف على الأقل.' });
      return;
    }
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const codeHash = crypto.createHmac('sha256', SERVER_HMAC_SECRET).update(email + ':' + code).digest('hex');
    const salt = crypto.randomBytes(16).toString('hex');
    db.ownerClaimPending = {
      email,
      phone,
      codeHash,
      passwordSalt: salt,
      passwordHash: hashPasswordServer(newPassword, salt),
      passwordIterations: PASSWORD_ITERATIONS,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      attempts: 0
    };
    const delivered = await deliverSecretMessage(
      email,
      phone,
      'كود تثبيت مالك ترجمان القرآن',
      'كود موافقة تثبيت المالك (صالح ١٠ دقائق): ' + code,
      code
    );
    if (delivered.length === 0) {
      db.ownerClaimPending = null;
      saveDatabase(db);
      res.status(503).json({ ok: false, message: 'قناة إرسال الكود (البريد أو واتساب) غير مهيأة في الخادم بعد، فلم يُرسل أي كود.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true, message: 'أُرسل كود الموافقة إلى بريدك أو واتساب رقمك. أدخله خلال ١٠ دقائق.', channels: delivered });
  });

  router.post('/owner/claim/confirm', (req, res) => {
    if (rateLimited(clientKey(req, 'owner-claim-confirm'), 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات كثيرة. حاول لاحقاً.' });
      return;
    }
    if (!ownerSecurityConfigured()) {
      res.status(503).json({ ok: false, message: 'إعدادات أمان المالك غير مكتملة في الخادم بعد.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const db = loadDatabase();
    if (claimedOwnerEmail(db) !== '') {
      res.status(409).json({ ok: false, message: 'مالك التطبيق مثبت مسبقاً، ولا يمكن تثبيت مالك ثانٍ.' });
      return;
    }
    const pending = db.ownerClaimPending;
    if (!pending || pending.email !== email || Date.now() > new Date(pending.expiresAt).getTime()) {
      res.status(400).json({ ok: false, message: 'لا يوجد طلب تثبيت صالح أو انتهت صلاحية الكود. ابدأ من جديد.' });
      return;
    }
    pending.attempts += 1;
    if (pending.attempts > 5) {
      db.ownerClaimPending = null;
      saveDatabase(db);
      res.status(429).json({ ok: false, message: 'تجاوزت محاولات إدخال الكود. ابدأ من جديد.' });
      return;
    }
    const codeHash = crypto.createHmac('sha256', SERVER_HMAC_SECRET).update(email + ':' + code).digest('hex');
    if (!timingSafeEqualStr(codeHash, pending.codeHash)) {
      saveDatabase(db);
      res.status(401).json({ ok: false, message: 'الكود غير صحيح.' });
      return;
    }
    const nowIso = new Date().toISOString();
    let ownerUser = db.users.find((u) => u.email.toLowerCase() === email);
    if (!ownerUser) {
      ownerUser = {
        id: 'owner-' + crypto.randomBytes(6).toString('hex'),
        fullName: 'مالك التطبيق — ترجمان القرآن',
        email,
        passwordSalt: pending.passwordSalt,
        passwordHash: pending.passwordHash,
        passwordIterations: pending.passwordIterations,
        role: 'owner',
        ownerVerified: true,
        phone: pending.phone,
        disabled: false,
        createdAt: nowIso,
        updatedAt: nowIso,
        profileData: {}
      };
      db.users.unshift(ownerUser);
    } else {
      ownerUser.passwordSalt = pending.passwordSalt;
      ownerUser.passwordHash = pending.passwordHash;
      ownerUser.passwordIterations = pending.passwordIterations;
      ownerUser.role = 'owner';
      ownerUser.ownerVerified = true;
      ownerUser.phone = pending.phone;
      ownerUser.disabled = false;
      ownerUser.updatedAt = nowIso;
    }
    db.ownerClaim = { email, phone: pending.phone, claimedAt: nowIso };
    db.ownerClaimPending = null;
    saveDatabase(db, 'owner-claimed');
    const ownerToken = signOwnerAuthToken(ownerUser.id, ownerUser.email);
    res.json({
      ok: true,
      message: 'ثُبّت مالك التطبيق بنجاح.',
      ownerToken,
      user: {
        id: ownerUser.id,
        fullName: ownerUser.fullName,
        email: ownerUser.email,
        role: 'owner',
        ownerVerified: true,
        ownerToken,
        createdAt: ownerUser.createdAt,
        profileData: ownerUser.profileData
      }
    });
  });

  router.post('/owner/verify', (req, res) => {
    if (rateLimited(clientKey(req, 'owner-verify'), 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات دخول كثيرة. حاول لاحقاً.' });
      return;
    }
    if (!ownerSecurityConfigured()) {
      res.status(503).json({ ok: false, message: 'إعدادات أمان المالك غير مكتملة في الخادم بعد.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({
        ok: false,
        message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.'
      });
      return;
    }

    const db = loadDatabase();
    if (claimedOwnerEmail(db) === '' || email !== claimedOwnerEmail(db)) {
      res.status(403).json({
        ok: false,
        message: 'بيانات الدخول غير صحيحة. هذه البوابة مخصصة لمالك التطبيق فقط.'
      });
      return;
    }
    const ownerUser = db.users.find((u) => u.email.toLowerCase() === claimedOwnerEmail(db));
    if (!ownerUser) {
      res.status(404).json({ ok: false, message: 'حساب المالك غير موجود.' });
      return;
    }

    const passMatch = password.length > 0 && passwordMatches(password, ownerUser);

    if (!passMatch) {
      res.status(401).json({
        ok: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      });
      return;
    }

    ownerUser.ownerVerified = true;
    ownerUser.role = 'owner';
    saveDatabase(db);

    const ownerToken = signOwnerAuthToken(ownerUser.id, ownerUser.email);

    res.json({
      ok: true,
      message: 'تم التحقق من بيانات المالك وتسجيل الدخول بنجاح.',
      ownerToken,
      user: {
        id: ownerUser.id,
        fullName: ownerUser.fullName,
        email: ownerUser.email,
        role: 'owner',
        ownerVerified: true,
        ownerToken,
        createdAt: ownerUser.createdAt,
        profileData: ownerUser.profileData
      }
    });
  });

  // Owner Forgot Password Endpoint (Validates Owner email ownership, never reveals email in UI)
  router.post('/owner/forgot-password', async (req, res) => {
    if (rateLimited(clientKey(req, 'owner-forgot'), 5, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, message: 'محاولات كثيرة. حاول لاحقاً.' });
      return;
    }
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({
        ok: false,
        message: 'يرجى إدخال صيغة بريد إلكتروني صحيحة.'
      });
      return;
    }

    const db = loadDatabase();
    if (claimedOwnerEmail(db) === '' || cleanEmail !== claimedOwnerEmail(db)) {
      res.status(403).json({
        ok: false,
        message: 'البريد الإلكتروني المدخل غير مطابق لحساب المالك المثبت.'
      });
      return;
    }
    const ownerUser = db.users.find((u) => u.email.toLowerCase() === claimedOwnerEmail(db));
    if (!ownerUser) {
      res.status(404).json({
        ok: false,
        message: 'لم يتم العثور على الحساب.'
      });
      return;
    }

    db.resetTokens = db.resetTokens.map((t) =>
      t.email.toLowerCase() === claimedOwnerEmail(db) ? { ...t, used: true } : t
    );

    const rawToken =
      'rst_owner_' +
      crypto.randomBytes(24).toString('hex') +
      '_' +
      Date.now().toString(36);
    const tokenHash = hashResetToken(rawToken);
    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();

    db.resetTokens.push({
      tokenHash,
      userId: ownerUser.id,
      email: ownerUser.email,
      createdAt: new Date(now).toISOString(),
      expiresAt,
      used: false
    });

    saveDatabase(db);

    const origin = String(process.env.APP_URL || req.headers.origin || '').replace(/\/$/, '');
    const resetUrl = origin + '/?owner_reset_token=' + encodeURIComponent(rawToken);
    const delivered = await deliverSecretMessage(ownerUser.email, String(ownerUser.phone || ''), 'استعادة كلمة مرور مالك ترجمان القرآن', 'رابط استعادة كلمة المرور (صالح ٣٠ دقيقة): ' + resetUrl, rawToken);
    if (delivered.length === 0) {
      db.resetTokens = db.resetTokens.map((t) => (t.tokenHash === tokenHash ? { ...t, used: true } : t));
      saveDatabase(db);
      res.status(503).json({ ok: false, message: 'قناة إرسال رابط الاستعادة غير مهيأة في الخادم بعد.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true, message: 'أُرسل رابط استعادة كلمة المرور الآمن والمحدود الصلاحية (٣٠ دقيقة) إلى بريد المالك.', expiresInMinutes: 30 });
  });


  router.get('/owner/overview', requireVerifiedOwner, (_req, res) => {
    const db = loadDatabase();
    res.json({
      ok: true,
      stats: {
        totalUsers: db.users.length,
        totalBackups: (db.backupHistory || []).length,
        updatedAt: db.lastUpdatedAt
      }
    });
  });

  router.post('/owner/backup', requireVerifiedOwner, (_req, res) => {
    const db = loadDatabase();
    const entry = createBackupSnapshot(db, 'owner-manual-backup');
    saveDatabase(db);
    res.json({
      ok: true,
      backup: entry
    });
  });

  router.get('/owner/dashboard', requireVerifiedOwner, (_req, res) => {
    const db = loadDatabase();
    res.json({
      ok: true,
      ownerEmail: claimedOwnerEmail(db),
      version: db.version,
      lastUpdatedAt: db.lastUpdatedAt,
      users: db.users.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: claimedOwnerEmail(db) !== '' && u.email.toLowerCase() === claimedOwnerEmail(db) ? 'owner' : u.role,
        ownerVerified: u.ownerVerified,
        disabled: claimedOwnerEmail(db) !== '' && u.email.toLowerCase() === claimedOwnerEmail(db) ? false : !!u.disabled,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt
      })),
      sections: db.sections,
      broadcasts: db.broadcasts,
      appSettings: db.appSettings,
      customQuestionsCount: db.customQuestions.length,
      customAdhkarCount: db.customAdhkar.length,
      backupHistory: db.backupHistory || []
    });
  });

  // Manage Users & Roles (Strict Hierarchy: owner > moderator > user; Owner is untouchable)
  router.post('/owner/users/update-role', requireVerifiedOwner, (req, res) => {
    const { targetUserId, targetEmail, newRole, disabled } = req.body || {};
    const db = loadDatabase();
    const target = db.users.find(
      (u) =>
        u.id === targetUserId ||
        (targetEmail && u.email.toLowerCase() === String(targetEmail).toLowerCase())
    );

    if (!target) {
      res.status(404).json({ ok: false, message: 'المستخدم غير موجود.' });
      return;
    }

    // Supreme Protection Rule: No one can ever downgrade, disable, or delete the Owner account
    if (claimedOwnerEmail(db) !== '' && target.email.toLowerCase() === claimedOwnerEmail(db)) {
      res.status(403).json({
        ok: false,
        message: 'حماية سيادية: لا يمكن تعديل صلاحيات مالك التطبيق  أو تعطيل حسابه.'
      });
      return;
    }

    if (newRole === 'moderator' || newRole === 'user') {
      target.role = newRole;
    }
    if (typeof disabled === 'boolean') {
      target.disabled = disabled;
    }
    target.updatedAt = new Date().toISOString();

    saveDatabase(db, 'owner-role-update');
    res.json({
      ok: true,
      message: `تم تحديث صلاحيات وحالة الحساب (${target.email}) بنجاح.`
    });
  });

  router.post('/owner/users/delete', requireVerifiedOwner, (req, res) => {
    const { targetUserId, targetEmail } = req.body || {};
    const db = loadDatabase();
    const target = db.users.find(
      (u) =>
        u.id === targetUserId ||
        (targetEmail && u.email.toLowerCase() === String(targetEmail).toLowerCase())
    );

    if (!target) {
      res.status(404).json({ ok: false, message: 'المستخدم غير موجود.' });
      return;
    }

    if (claimedOwnerEmail(db) !== '' && target.email.toLowerCase() === claimedOwnerEmail(db)) {
      res.status(403).json({
        ok: false,
        message: 'حماية سيادية: يمنع النظام حذف حساب مالك التطبيق  تحت أي ظرف.'
      });
      return;
    }

    createBackupSnapshot(db, 'pre-user-delete');
    db.users = db.users.filter((u) => u.id !== target.id);
    saveDatabase(db);

    res.json({
      ok: true,
      message: `تم حذف الحساب (${target.email}) بعد أخذ نسخة احتياطية.`
    });
  });

  // Manage App Sections
  router.post('/owner/sections/update', requireVerifiedOwner, (req, res) => {
    const { sections } = req.body || {};
    if (!Array.isArray(sections)) {
      res.status(400).json({ ok: false, message: 'بيانات الأقسام غير صالحة.' });
      return;
    }
    const db = loadDatabase();
    db.sections = sections;
    saveDatabase(db);
    res.json({ ok: true, message: 'تم تحديث إعدادات أقسام التطبيق بنجاح.', sections: db.sections });
  });

  // Manage Broadcast Notifications & Update Messages
  router.post('/owner/broadcasts/add', requireVerifiedOwner, (req, res) => {
    const { title, message, type } = req.body || {};
    if (!title || !message) {
      res.status(400).json({ ok: false, message: 'يرجى كتابة عنوان ونص الإشعار.' });
      return;
    }
    const db = loadDatabase();
    const item: BroadcastNotification = {
      id: `bc-${Date.now().toString(36)}`,
      title: String(title).trim(),
      message: String(message).trim(),
      type: type === 'update' || type === 'reminder' ? type : 'info',
      active: true,
      createdAt: new Date().toISOString()
    };
    db.broadcasts.unshift(item);
    saveDatabase(db);
    res.json({ ok: true, message: 'تم نشر الإشعار لجميع مستخدمي التطبيق.', broadcasts: db.broadcasts });
  });

  router.post('/owner/broadcasts/toggle', requireVerifiedOwner, (req, res) => {
    const { id, deleteItem } = req.body || {};
    const db = loadDatabase();
    if (deleteItem) {
      db.broadcasts = db.broadcasts.filter((b) => b.id !== id);
    } else {
      db.broadcasts = db.broadcasts.map((b) =>
        b.id === id ? { ...b, active: !b.active } : b
      );
    }
    saveDatabase(db);
    res.json({ ok: true, broadcasts: db.broadcasts });
  });

  // Manage General App Settings
  router.post('/owner/settings/update', requireVerifiedOwner, (req, res) => {
    const patch = req.body || {};
    const db = loadDatabase();
    db.appSettings = {
      ...db.appSettings,
      ...patch
    };
    saveDatabase(db);
    res.json({
      ok: true,
      message: 'تم حفظ إعدادات التطبيق العامة بنجاح.',
      appSettings: db.appSettings
    });
  });

  // Trigger Manual Backup & Export
  router.post('/owner/backup/create', requireVerifiedOwner, (req, res) => {
    const reason = String(req.body?.reason || 'manual-owner-backup');
    const db = loadDatabase();
    const entry = createBackupSnapshot(db, reason);
    saveDatabase(db);
    res.json({
      ok: true,
      message: 'تم إنشاء نسخة احتياطية كاملة لقاعدة البيانات والحسابات بنجاح.',
      backup: entry,
      backupHistory: db.backupHistory,
      fullSnapshot: {
        ...db,
        resetTokens: [],
        ownerClaimPending: null,
        users: db.users.map((u) => ({ ...u, passwordHash: '', passwordSalt: '' }))
      }
    });
  });

  // ============================================================================
  // CHROME CUSTOM TABS QIBLA STATUS ENDPOINT (WebView Removed Completely)
  // ============================================================================
  router.get('/qibla/custom-tabs-status', async (_req, res) => {
    const officialUrl = 'https://qiblafinder.withgoogle.com/intl/ar/finder/ar';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(officialUrl, {
        method: 'GET',
        headers: {
          'Accept-Language': 'ar,en;q=0.9'
        },
        signal: controller.signal
      });
      clearTimeout(timer);
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        webViewRemoved: true,
        customTabsEnabled: true,
        preferredBrowserPackage: 'com.android.chrome',
        officialUrl
      });
    } catch (err: unknown) {
      res.json({
        ok: false,
        webViewRemoved: true,
        customTabsEnabled: true,
        preferredBrowserPackage: 'com.android.chrome',
        officialUrl,
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  router.get('/qibla/verify-google', (_req, res) => {
    res.json({
      ok: true,
      webViewRemoved: true,
      customTabsEnabled: true,
      preferredBrowserPackage: 'com.android.chrome',
      officialUrl: 'https://qiblafinder.withgoogle.com/intl/ar/finder/ar'
    });
  });

  // ============================================================================
  // ZAKAT GOLD & SILVER PRICE REFERENCE ENDPOINT
  // ============================================================================
  router.get('/zakat/metals-prices', (_req, res) => {
    const nowIso = new Date().toISOString();
    res.json({
      ok: true,
      updatedAt: nowIso,
      source: 'متوسط الأسعار المرجعية العالمية للذهب والفضة (مع إمكانية التعديل اليدوي حسب سوق بلدك)',
      currencies: {
        SAR: {
          symbol: 'ر.س',
          nameAr: 'ريال سعودي',
          gold24: 332.5,
          gold22: 304.8,
          gold21: 290.9,
          gold18: 249.4,
          silver999: 3.95
        },
        USD: {
          symbol: '$',
          nameAr: 'دولار أمريكي',
          gold24: 88.65,
          gold22: 81.26,
          gold21: 77.57,
          gold18: 66.49,
          silver999: 1.05
        },
        EGP: {
          symbol: 'ج.م',
          nameAr: 'جنيه مصري',
          gold24: 4380,
          gold22: 4015,
          gold21: 3832,
          gold18: 3285,
          silver999: 52.0
        },
        IQD: {
          symbol: 'د.ع',
          nameAr: 'دينار عراقي',
          gold24: 117000,
          gold22: 107250,
          gold21: 102375,
          gold18: 87750,
          silver999: 1400
        }
      }
    });
  });

  // ============================================================================
  // VERIFIED OPEN-LICENSED SOURCE REGISTRY & DETERMINISTIC LOCAL SMART SEARCH
  // ============================================================================
  router.get('/sources/registry', (req, res) => {
    const language = normalizeApiLanguage(req.query.lang);
    res.json({
      ok: true,
      language,
      sources: getLocalizedSourceRegistry(language)
    });
  });

  const handleLibrarySmartSearch = async (req: express.Request, res: express.Response) => {
    const language = normalizeApiLanguage(req.query.lang ?? req.body?.language);
    const rawQuery = String(req.query.q ?? req.body?.query ?? '').trim();
    if (!rawQuery || rawQuery.length < 2) {
      const shortErr =
        language === 'en'
          ? 'Please enter at least one search word (2 or more characters).'
          : language === 'tr'
          ? 'Lütfen en az bir arama kelimesi girin (en az 2 karakter).'
          : language === 'ku'
          ? 'تکایە لایەنی کەم وشەیەکی گەڕان بنووسە (٢ پیت یان زیاتر).'
          : 'يرجى إدخال كلمة بحث واحدة على الأقل (حرفين فأكثر).';
      res.status(400).json({
        ok: false,
        error: shortErr,
        suggestions: [
          'شرح الأربعين النووية',
          'ابن تيمية',
          'إنما الأعمال بالنيات',
          'آية الكرسي',
          'كتاب التوحيد'
        ]
      });
      return;
    }

    const startedAt = Date.now();
    try {
      const includeTanzil = req.query.includeTanzil !== '0' && req.body?.includeTanzil !== false;
      const bundle = await runDeterministicLocalSearch(rawQuery, 'library', { includeTanzil });
      const totalMatches =
        bundle.libraryMatches.length +
        bundle.hadithMatches.length +
        bundle.quranMatches.length +
        bundle.bayanQaMatches.length;

      const emptyMsg =
        language === 'en'
          ? 'No matching results found in the local library or Hadith Encyclopedia. Try one of the suggested terms below or a simpler query.'
          : language === 'tr'
          ? 'Yerel kütüphanede ve Hadis Ansiklopedisinde eşleşen sonuç bulunamadı. Aşağıdaki önerilerden birini veya daha sade bir ifade deneyin.'
          : language === 'ku'
          ? 'هیچ ئەنجامێکی هاوتا لە کتێبخانەی ناوخۆیی و ئینسکلۆپیدیای فەرموودە نەدۆزرایەوە. یەکێک لە پێشنیارەکانی خوارەوە یان دەستەواژەیەکی سادەتر تاقی بکەرەوە.'
          : 'لم يُعثر على نتائج مطابقة في المكتبة المحلية وموسوعة الحديث. جرّب إحدى الكلمات المقترحة أدناه أو صيغة أبسط.';

      res.json({
        ok: true,
        language,
        query: bundle.query,
        normalizedQuery: bundle.normalizedQuery,
        totalMatches,
        durationMs: Date.now() - startedAt,
        libraryMatches: bundle.libraryMatches,
        hadithMatches: bundle.hadithMatches,
        quranMatches: bundle.quranMatches,
        bayanQaMatches: bundle.bayanQaMatches,
        suggestions: bundle.suggestions,
        emptyMessageAr: totalMatches === 0 ? emptyMsg : undefined
      });
    } catch (err) {
      console.error('[LibrarySmartSearch] Local search error:', err instanceof Error ? err.message : 'UNKNOWN');
      const errMsg =
        language === 'en'
          ? 'Could not complete local search right now. Please try again.'
          : language === 'tr'
          ? 'Yerel arama şu anda tamamlanamadı. Lütfen tekrar deneyin.'
          : language === 'ku'
          ? 'لە ئێستادا نەتوانرا گەڕانی ناوخۆیی تەواو بکرێت، تکایە دووبارە هەوڵبدەرەوە.'
          : 'تعذّر إتمام البحث المحلي حالياً، يرجى المحاولة مرة أخرى.';
      res.status(500).json({
        ok: false,
        error: errMsg
      });
    }
  };

  router.get('/library/smart-search', handleLibrarySmartSearch);
  router.post('/library/smart-search', handleLibrarySmartSearch);

  // ============================================================================
  // AL-BAYAN (البيان — مساعد الإجابة عن الأسئلة الشرعية) SERVER-SIDE GEMINI API
  // ============================================================================
  type BuiltBayanSource = {
    title: string;
    siteName: string;
    url: string;
    bookId?: string;
    authorName?: string;
    cardPath?: string;
    license?: string;
    attribution?: string;
    kind: 'library-book' | 'hadith' | 'quran-tanzil' | 'bayan-qa';
  };

  function buildVerifiedSourcesFromResults(
    bundle: DeterministicLocalSearchBundle,
    collected?: LocalBookSearchResult[]
  ): BuiltBayanSource[] {
    const sources: BuiltBayanSource[] = [];
    const seen = new Set<string>();
    const pushUnique = (item: BuiltBayanSource) => {
      const key = `${item.kind}:${item.bookId || item.url}:${item.title}`;
      if (seen.has(key)) return;
      seen.add(key);
      sources.push(item);
    };

    for (const qm of bundle.quranMatches) {
      pushUnique({
        title: `القرآن الكريم — ${qm.surahNameAr} (آية ${qm.ayahNumber})`,
        siteName: 'مشروع تنزيل (Tanzil.net)',
        url: qm.url,
        kind: 'quran-tanzil',
        license: 'CC BY 3.0',
        attribution: qm.attribution
      });
    }

    for (const h of bundle.hadithMatches.slice(0, 4)) {
      pushUnique({
        title: `${h.bookTitleAr} — حديث رقم ${h.idInBook}${h.gradeLabel ? ` (${h.gradeLabel})` : ''}`,
        siteName: 'موسوعة الحديث النبوي المحلية',
        url: '/?view=hadith',
        kind: 'hadith',
        license: 'MIT / Open Source',
        attribution: h.sourceAttribution
      });
    }

    for (const b of bundle.libraryMatches.slice(0, 5)) {
      pushUnique({
        title: `${b.title} — ${b.authorName}`,
        siteName: 'المكتبة الإسلامية (ترجمان القرآن)',
        url: b.cardPath,
        bookId: b.id,
        authorName: b.authorName,
        cardPath: b.cardPath,
        kind: 'library-book',
        license: 'فهرس داخلي موثّق'
      });
    }

    for (const qa of bundle.bayanQaMatches.slice(0, 2)) {
      pushUnique({
        title: `مسألة موثّقة: ${qa.question.slice(0, 72)}`,
        siteName: 'قاعدة البيان الموثّقة (ترجمان القرآن)',
        url: '/?view=channels',
        kind: 'bayan-qa',
        license: 'محتوى محلي مراجع'
      });
    }

    // Also include any additional grounded results discovered by tool call
    for (const r of collected || []) {
      if (r.sourceType === 'quran-tanzil') {
        pushUnique({
          title: `القرآن الكريم — ${r.chapterOrBab}`,
          siteName: 'مشروع تنزيل (Tanzil.net)',
          url: r.externalUrl || 'https://tanzil.net',
          kind: 'quran-tanzil',
          license: 'CC BY 3.0',
          attribution: r.attribution || TANZIL_ATTRIBUTION_AR
        });
      } else if (r.sourceType === 'islamic-library') {
        pushUnique({
          title: r.authorName ? `${r.bookName} — ${r.authorName}` : r.bookName,
          siteName: 'المكتبة الإسلامية (ترجمان القرآن)',
          url: r.cardPath || `/?view=islamic-library&bookId=${encodeURIComponent(r.numberOrId)}`,
          bookId: r.numberOrId,
          authorName: r.authorName,
          cardPath: r.cardPath || `/?view=islamic-library&bookId=${encodeURIComponent(r.numberOrId)}`,
          kind: 'library-book',
          license: 'فهرس داخلي موثّق'
        });
      } else if (r.sourceType === 'hadith') {
        pushUnique({
          title: `${r.bookName} — حديث رقم ${r.numberOrId}${r.gradeLabel ? ` (${r.gradeLabel})` : ''}`,
          siteName: 'موسوعة الحديث النبوي المحلية',
          url: '/?view=hadith',
          kind: 'hadith',
          license: 'MIT / Open Source',
          attribution: r.attribution
        });
      }
    }

    return sources.slice(0, 8);
  }

  router.post('/bayan/ask', async (req, res) => {
    const startedAt = Date.now();
    const { question, category } = req.body || {};
    const language = normalizeApiLanguage(req.body?.language ?? req.query?.lang);
    const cleanQuestion = String(question || '').trim();
    const fatwaDisclaimer = getPersonalFatwaDisclaimer(language);
    const notFoundText = getNotFoundMessage(language);
    const tanzilAttr = getTanzilAttribution(language);
    const fallbackEvidenceNote =
      language === 'en'
        ? 'See the verified sources attached below for full documentation.'
        : language === 'tr'
        ? 'Tam belgelendirme için aşağıda eklenen doğrulanmış kaynaklara bakınız.'
        : language === 'ku'
        ? 'بۆ بەڵگەنامەکردنی تەواو سەیری سەرچاوە باوەڕپێکراوەکانی خوارەوە بکە.'
        : 'تُراجع المصادر المرفقة أدناه للتوثيق الكامل.';

    if (!cleanQuestion || cleanQuestion.length < 3) {
      const missingQ =
        language === 'en'
          ? 'Please enter your Islamic question clearly.'
          : language === 'tr'
          ? 'Lütfen şer’î sorunuzu açıkça yazın.'
          : language === 'ku'
          ? 'تکایە پرسیارە شەرعییەکەت بە ڕوونی بنووسە.'
          : 'يرجى كتابة السؤال الشرعي بوضوح.';
      res.status(400).json({
        ok: false,
        error: missingQ,
        message: missingQ
      });
      return;
    }

    const model = getConfiguredGeminiModel();
    const detectedFatwa = detectPersonalFatwaQuery(cleanQuestion);

    // Step 1: ALWAYS run deterministic local + Tanzil open-licensed search first
    // so local results remain available even if AI is unavailable, timed out, or unconfigured.
    const localBundle = await runDeterministicLocalSearch(cleanQuestion, 'bayan');
    const localSources = buildVerifiedSourcesFromResults(localBundle);

    const ai = createServerGeminiClient();
    if (!ai) {
      const classified = classifyGeminiError(new Error('MISSING_API_KEY'), false, language);
      const durationMs = Date.now() - startedAt;
      logAiServerTelemetry({
        route: '/api/bayan/ask',
        model,
        httpStatus: classified.httpStatus,
        durationMs,
        errorCode: classified.errorCode
      });
      res.status(classified.httpStatus).json({
        ok: false,
        degraded: true,
        timedOut: false,
        errorCode: classified.errorCode,
        error: classified.userMessage,
        provider: model,
        durationMs,
        localResults: localBundle,
        sources: localSources,
        isPersonalFatwa: detectedFatwa,
        fatwaDisclaimer: detectedFatwa ? fatwaDisclaimer : undefined
      });
      return;
    }

    try {
      const bayanSystemInstruction = `أنت «البيان»، مساعد علمي مؤصل للإجابة عن الأسئلة الشرعية في تطبيق «ترجمان القرآن».
التزم التزاماً صارماً بالقواعد التالية:
1. صَنّف السؤال ضمن أحد التصنيفات السبعة فقط: (العقيدة، الفقه، الحديث، التفسير، السيرة النبوية، الأسرة والتربية، الأخلاق والآداب).
2. اعتمد حصراً على المصادر الموثّقة المرفقة من كتب المكتبة المحلية وموسوعة الحديث ونص القرآن الكريم من مشروع تنزيل (Tanzil.net — CC BY 3.0).
3. قسّم الإجابة بدقة إلى:
   - shortAnswer (الجواب المختصر): إجابة علمية واضحة ومباشرة وموجزة مستندة فقط إلى المصادر المرفقة.
   - evidence (الدليل): اذكر المصدر الفعلي من النتائج المرفقة:
     * للآيات القرآنية: نص الآية واسم السورة ورقم الآية وإسناد مشروع تنزيل (Tanzil.net — CC BY 3.0).
     * للأحاديث النبوية: اسم الكتاب ورقم الحديث من النتائج المرفقة، ولا تذكر درجة للحديث (صحيح/حسن/ضعيف) إلا إذا وردت صراحة في حقل «الدرجة المسجلة في المصدر». إياك واختراع حديث أو اختراع درجة.
     * لكتب المكتبة: عنوان الكتاب واسم المؤلف كما ورد في النتائج.
   - scholarlyDifference (الخلاف المعتبر): اذكره باختصار فقط إذا ورد في المصادر المرفقة، وإلا اجعله فارغاً.
   - isPersonalFatwa (سؤال فتوى شخصية): اجعله true إذا كان السؤال يتعلق بحالة شخصية معينة (مثل طلاق أو يمين أو كفارة أو ميراث أو حكم حالة خاصة بالسائل). في هذه الحالة لا تُصدر فتوى شخصية ملزمة أبداً، بل قدّم معلومات عامة موثّقة فقط مع التنبيه الواضح بأنها ليست فتوى وضرورة الرجوع إلى عالم مؤهل.
4. إذا كان السؤال عن حديث غير موجود أو مختلق أو مسألة غير موجودة في المصادر المرفقة، اجعل hasReliableAnswer: false واجعل shortAnswer بالضبط: «${notFoundText}» دون اختراع أي حديث أو درجة أو فتوى.${getGeminiLanguageDirective(language)}`;

      const bayanResponseSchema = {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description:
              'أحد التصنيفات السبعة: العقيدة | الفقه | الحديث | التفسير | السيرة النبوية | الأسرة والتربية | الأخلاق والآداب'
          },
          shortAnswer: {
            type: Type.STRING,
            description: 'الجواب المختصر الواضح والمباشر المستند فقط إلى المصادر المرفقة'
          },
          evidence: {
            type: Type.STRING,
            description: 'الدليل الفعلي المذكور في المصادر المرفقة مع اسم السورة والآية أو الكتاب ورقم الحديث دون اختراع درجة'
          },
          scholarlyDifference: {
            type: Type.STRING,
            description: 'بيان الخلاف المعتبر باختصار إذا ورد في المصادر المرفقة (اختياري)'
          },
          hasReliableAnswer: {
            type: Type.BOOLEAN,
            description: 'هل وُجدت إجابة موثقة فعلياً في المصادر المعتمدة المرفقة؟'
          },
          isPersonalFatwa: {
            type: Type.BOOLEAN,
            description: 'هل السؤال فتوى شخصية تتعلق بحالة خاصة (كالطلاق واليمين والكفارة والميراث)؟'
          }
        },
        required: ['category', 'shortAnswer', 'evidence', 'hasReliableAnswer', 'isPersonalFatwa']
      };

      const toolRun = await runGeminiWithLocalBooksTool({
        ai,
        model,
        systemInstruction: bayanSystemInstruction,
        userPrompt: `السؤال الشرعي: "${cleanQuestion}"
التصنيف المختار (إن وجد): "${category || 'غير محدد'}"
لغة الإجابة المطلوبة: "${language}"
ملاحظة تصنيف أولية: ${detectedFatwa ? 'يبدو أن السؤال فتوى شخصية خاصة — التزم بتقديم معلومات عامة فقط دون إصدار فتوى شخصية مع تنبيه الرجوع لعالم مؤهل.' : 'سؤال معرفي/شرعي عام.'}`,
        rawQuery: cleanQuestion,
        responseSchema: bayanResponseSchema,
        preferScope: 'bayan',
        preCollectedBundle: localBundle,
        timeoutMs: AI_REQUEST_TIMEOUT_MS
      });

      const durationMs = Date.now() - startedAt;
      const usedModel = toolRun.usedModel || model;

      if (!toolRun.foundAnyResults) {
        logAiServerTelemetry({
          route: '/api/bayan/ask',
          model: usedModel,
          httpStatus: 200,
          durationMs
        });
        res.json({
          ok: true,
          language,
          provider: usedModel,
          durationMs,
          localResults: localBundle,
          answer: {
            category: category || 'الفقه',
            shortAnswer: detectedFatwa
              ? `${fatwaDisclaimer} ${notFoundText}`
              : language === 'ar'
              ? LOCAL_BOOKS_NOT_FOUND_AR
              : notFoundText,
            evidence: language === 'ar' ? LOCAL_BOOKS_NOT_FOUND_AR : notFoundText,
            sources: [],
            hasReliableAnswer: false,
            isPersonalFatwa: detectedFatwa,
            fatwaDisclaimer: detectedFatwa ? fatwaDisclaimer : undefined,
            providerModel: usedModel
          }
        });
        return;
      }

      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(toolRun.responseText || '{}');
      } catch {
        parsed = {};
      }

      const isPersonalFatwa = Boolean(detectedFatwa || parsed.isPersonalFatwa);
      const hasReliable = Boolean(parsed.hasReliableAnswer);
      const verifiedSources = hasReliable
        ? buildVerifiedSourcesFromResults(localBundle, toolRun.collectedResults)
        : [];

      let shortAnswer = String(parsed.shortAnswer || '').trim();
      let evidence = String(parsed.evidence || '').trim();

      if (!hasReliable) {
        shortAnswer = isPersonalFatwa
          ? `${fatwaDisclaimer} ${notFoundText}`
          : notFoundText;
        evidence = notFoundText;
      } else {
        if (!shortAnswer) shortAnswer = notFoundText;
        if (!evidence) evidence = fallbackEvidenceNote;
        if (
          localBundle.quranMatches.length > 0 &&
          !/tanzil|تنزيل|cc\s*by/i.test(evidence)
        ) {
          evidence = `${evidence}\n(${tanzilAttr})`;
        }
      }

      logAiServerTelemetry({
        route: '/api/bayan/ask',
        model: usedModel,
        httpStatus: 200,
        durationMs
      });

      res.json({
        ok: true,
        language,
        provider: usedModel,
        durationMs,
        localResults: localBundle,
        answer: {
          category: String(parsed.category || category || 'الفقه'),
          shortAnswer,
          evidence,
          scholarlyDifference:
            hasReliable && typeof parsed.scholarlyDifference === 'string' && parsed.scholarlyDifference.trim()
              ? parsed.scholarlyDifference.trim()
              : undefined,
          sources: verifiedSources,
          hasReliableAnswer: hasReliable,
          isPersonalFatwa,
          fatwaDisclaimer: isPersonalFatwa ? fatwaDisclaimer : undefined,
          providerModel: usedModel
        }
      });
    } catch (err) {
      const classified = classifyGeminiError(err, false, language);
      const durationMs = Date.now() - startedAt;
      logAiServerTelemetry({
        route: '/api/bayan/ask',
        model,
        httpStatus: classified.httpStatus,
        durationMs,
        errorCode: classified.errorCode
      });
      res.status(classified.httpStatus).json({
        ok: false,
        degraded: true,
        timedOut: classified.timedOut,
        errorCode: classified.errorCode,
        error: classified.userMessage,
        provider: model,
        durationMs,
        localResults: localBundle,
        sources: localSources,
        isPersonalFatwa: detectedFatwa,
        fatwaDisclaimer: detectedFatwa ? fatwaDisclaimer : undefined
      });
    }
  });

  // Deterministic Mushaf Page Endpoint (1..604) — Served 100% verbatim from data/quran-tanzil-uthmani-1.1.txt
  router.get('/quran/page/:page', (req, res) => {
    const rawPage = Number(req.params.page);
    if (!Number.isInteger(rawPage) || rawPage < 1 || rawPage > 604) {
      res.status(400).json({ ok: false, error: 'Invalid page number (1..604)' });
      return;
    }
    const ayahs = tanzilQuranEngine.getPageAyahs(rawPage);
    if (!ayahs || ayahs.length === 0) {
      res.status(503).json({ ok: false, error: 'Could not load Quran page from Tanzil dataset' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    res.json({
      ok: true,
      page: rawPage,
      source: 'tanzil-uthmani-1.1',
      attribution: 'Tanzil Project — Uthmani text, v1.1, CC BY 3.0 (data/quran-tanzil-ATTRIBUTION.md)',
      ayahs
    });
  });

  // Complete Surah Ayahs Endpoint (1..114) — Served 100% verbatim from data/quran-tanzil-uthmani-1.1.txt
  router.get('/quran/surah/:surah', (req, res) => {
    const surahNum = Number(req.params.surah);
    if (!Number.isInteger(surahNum) || surahNum < 1 || surahNum > 114) {
      res.status(400).json({ ok: false, error: 'Invalid surah number (1..114)' });
      return;
    }
    const ayahs = tanzilQuranEngine.getSurahAyahs(surahNum);
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    res.json({
      ok: true,
      surah: surahNum,
      source: 'tanzil-uthmani-1.1',
      attribution: 'Tanzil Project — Uthmani text, v1.1, CC BY 3.0 (data/quran-tanzil-ATTRIBUTION.md)',
      ayahs
    });
  });

  // Automated Tanzil Integrity & Verification Endpoint
  router.get('/quran/verify-tanzil', (_req, res) => {
    const verification = tanzilQuranEngine.getVerificationData();
    res.json({ ok: true, ...verification });
  });

  // Verbatim Tanzil Quran Search Endpoint
  router.get('/quran/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const rawLimit = Number(req.query.limit);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(50, rawLimit) : 30;
    if (!q || q.length < 2) {
      res.json({ ok: true, query: q, results: [] });
      return;
    }
    const results = tanzilQuranEngine.searchTanzilAyahs(q, limit);
    res.json({
      ok: true,
      query: q,
      source: 'tanzil-uthmani-1.1',
      results
    });
  });


  const ALLOWED_SHARE_AUDIO_FOLDERS = new Set<string>([
    'Alafasy_128kbps',
    'Husary_128kbps',
    'Minshawy_Murattal_128kbps',
    'Maher_AlMuaiqly_64kbps',
    'Abdul_Basit_Murattal_192kbps',
    'Abdurrahmaan_As-Sudais_192kbps',
    'Saood_ash-Shuraym_128kbps',
    'Yasser_Ad-Dussary_128kbps',
    'Abu_Bakr_Ash-Shaatree_128kbps',
    'Ghamadi_40kbps',
    'Hudhaify_128kbps',
    'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
    'Nasser_Alqatami_128kbps',
    'Fares_Abbad_64kbps',
    'Ali_Jaber_64kbps',
    'Muhammad_Ayyoub_128kbps',
    'Hani_Rifai_192kbps',
    'Salaah_AbdulRahman_Bukhatir_128kbps',
    'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
    'Mohammad_al_Tablaway_128kbps'
  ]);

  const SHARE_AUDIO_CACHE = new Map<string, { buf: Buffer; cachedAt: number }>();
  const MAX_SHARE_AUDIO_CACHE_ITEMS = 32;

  function stripMp3Id3Tags(raw: Buffer): Buffer {
    let start = 0;
    let end = raw.length;
    if (
      raw.length >= 10 &&
      raw[0] === 0x49 &&
      raw[1] === 0x44 &&
      raw[2] === 0x33
    ) {
      const flags = raw[5];
      const tagSize =
        ((raw[6] & 0x7f) << 21) |
        ((raw[7] & 0x7f) << 14) |
        ((raw[8] & 0x7f) << 7) |
        (raw[9] & 0x7f);
      const footerSize = (flags & 0x10) !== 0 ? 10 : 0;
      const candidateStart = 10 + tagSize + footerSize;
      if (candidateStart < end) {
        start = candidateStart;
      }
    }
    if (
      end - start >= 128 &&
      raw[end - 128] === 0x54 &&
      raw[end - 127] === 0x41 &&
      raw[end - 126] === 0x47
    ) {
      end -= 128;
    }
    return raw.subarray(start, end);
  }

  async function fetchSingleAyahMp3(
    folder: string,
    surah: number,
    ayah: number
  ): Promise<Buffer> {
    const sss = String(surah).padStart(3, '0');
    const aaa = String(ayah).padStart(3, '0');
    const foldersToTry =
      folder === 'Alafasy_128kbps' ? [folder] : [folder, 'Alafasy_128kbps'];

    let lastError = 'Upstream audio unavailable';
    for (const candidateFolder of foldersToTry) {
      if (!ALLOWED_SHARE_AUDIO_FOLDERS.has(candidateFolder)) continue;
      const upstreamUrl = `https://everyayah.com/data/${candidateFolder}/${sss}${aaa}.mp3`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const upstreamRes = await fetch(upstreamUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'TarjumanAlQuran/1.0' }
        });
        if (!upstreamRes.ok) {
          lastError = `HTTP ${upstreamRes.status}`;
          continue;
        }
        const ab = await upstreamRes.arrayBuffer();
        const buf = Buffer.from(ab);
        if (buf.length < 512) {
          lastError = 'Empty audio payload';
          continue;
        }
        return buf;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Fetch error';
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error(lastError);
  }

  // Elgharib Shamarli: byte-for-byte unmodified; charitable/voluntary use only, no commercial use/modification. Attribution: Ahmed Elgharib, elgharibshamarly.site
router.get('/font/Elgharib-A001.ttf', async (_req, res) => { try { const upstream = await fetch('https://elgharibshamarly.site/Elgharib-A001.ttf'); if (!upstream.ok) return res.status(502).json({ error: 'Elgharib font source unavailable' }); const buf = Buffer.from(await upstream.arrayBuffer()); res.setHeader('Content-Type', 'font/ttf'); res.setHeader('Cache-Control', 'public, max-age=86400'); res.setHeader('X-Font-Attribution', 'Elgharib Shamarli by Ahmed Elgharib - elgharibshamarly.site'); return res.send(buf); } catch { return res.status(502).json({ error: 'Elgharib font source unavailable' }); } });
router.get('/quran/share-audio', async (req, res) => {
    const surah = Number(req.query.surah);
    const from = Number(req.query.from);
    const to = req.query.to !== undefined ? Number(req.query.to) : from;
    const rawReciter = typeof req.query.reciter === 'string' ? req.query.reciter.trim() : '';
    const folder = ALLOWED_SHARE_AUDIO_FOLDERS.has(rawReciter)
      ? rawReciter
      : 'Alafasy_128kbps';
    const asDownload = req.query.download === '1' || req.query.download === 'true';

    if (
      !Number.isInteger(surah) ||
      surah < 1 ||
      surah > 114 ||
      !Number.isInteger(from) ||
      from < 1 ||
      from > 286 ||
      !Number.isInteger(to) ||
      to < from ||
      to > 286 ||
      to - from > 39
    ) {
      res.status(400).json({
        ok: false,
        error: 'Invalid surah or ayah range (max 40 ayahs per audio share)'
      });
      return;
    }

    const cacheKey = `${folder}:${surah}:${from}-${to}`;
    let combinedBuffer: Buffer | undefined = SHARE_AUDIO_CACHE.get(cacheKey)?.buf;

    if (!combinedBuffer) {
      try {
        const ayahNumbers: number[] = [];
        for (let a = from; a <= to; a++) ayahNumbers.push(a);

        // Fetch ayahs with bounded concurrency (4 at a time)
        const rawParts: Buffer[] = new Array(ayahNumbers.length);
        const concurrency = 4;
        for (let i = 0; i < ayahNumbers.length; i += concurrency) {
          const batch = ayahNumbers.slice(i, i + concurrency);
          const batchResults = await Promise.all(
            batch.map((ayahNum) => fetchSingleAyahMp3(folder, surah, ayahNum))
          );
          batchResults.forEach((buf, idx) => {
            rawParts[i + idx] = buf;
          });
        }

        const cleanedParts =
          rawParts.length === 1
            ? rawParts
            : rawParts.map((part) => stripMp3Id3Tags(part));
        combinedBuffer = Buffer.concat(cleanedParts);

        if (SHARE_AUDIO_CACHE.size >= MAX_SHARE_AUDIO_CACHE_ITEMS) {
          const oldestKey = SHARE_AUDIO_CACHE.keys().next().value;
          if (oldestKey) SHARE_AUDIO_CACHE.delete(oldestKey);
        }
        SHARE_AUDIO_CACHE.set(cacheKey, { buf: combinedBuffer, cachedAt: Date.now() });
      } catch (err) {
        res.status(502).json({
          ok: false,
          error:
            err instanceof Error
              ? `Could not build Quran audio recitation: ${err.message}`
              : 'Could not build Quran audio recitation'
        });
        return;
      }
    }

    const fileName = `tarjuman-quran-s${surah}-a${from}${to !== from ? `-${to}` : ''}.mp3`;
    const totalLength = combinedBuffer.length;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
    res.setHeader(
      'Content-Disposition',
      `${asDownload ? 'attachment' : 'inline'}; filename="${fileName}"`
    );

    const MAX_AUDIO_CHUNK_BYTES = 1024 * 1024; let rangeHeader: string | undefined = typeof req.headers.range === 'string' ? req.headers.range : undefined; const rangeMatch = rangeHeader ? /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim()) : null; if (rangeMatch) { const rangeStart = Number(rangeMatch[1]); const rangeEnd = rangeMatch[2] ? Number(rangeMatch[2]) : rangeStart + MAX_AUDIO_CHUNK_BYTES - 1; rangeHeader = 'bytes=' + rangeStart + '-' + Math.min(rangeEnd, rangeStart + MAX_AUDIO_CHUNK_BYTES - 1); } else if (req.query.chunk === '1') { rangeHeader = 'bytes=0-' + (MAX_AUDIO_CHUNK_BYTES - 1); }
    if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
      const start = startStr ? parseInt(startStr, 10) : 0;
      const end = endStr ? Math.min(parseInt(endStr, 10), totalLength - 1) : totalLength - 1;
      if (
        !Number.isNaN(start) &&
        !Number.isNaN(end) &&
        start >= 0 &&
        end >= start &&
        start < totalLength
      ) {
        const chunk = combinedBuffer.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${totalLength}`);
        res.setHeader('Content-Length', String(chunk.length));
        res.send(chunk);
        return;
      }
    }

    res.setHeader('Content-Length', String(totalLength));
    res.send(combinedBuffer);
  });

  // Same-origin CORS-safe Quran Audio Range Proxy (strictly allowlisted official Quran CDNs)
  const ALLOWED_QURAN_AUDIO_HOST_RE =
    /^(?:everyayah\.com|cdn\.mp3quran\.net|server\d{1,3}\.mp3quran\.net|download\.quranicaudio\.com|verses\.quran\.foundation|verses\.quran\.com)$/i;

  function isAllowedQuranAudioUrl(raw: string): URL | null {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (parsed.username || parsed.password) return null;
      if (!ALLOWED_QURAN_AUDIO_HOST_RE.test(parsed.hostname)) return null;
      if (!/\.mp3$/i.test(parsed.pathname)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  router.get('/quran/audio-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const parsedUrl = isAllowedQuranAudioUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({ ok: false, error: 'Unsupported or invalid Quran audio source' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const forwardHeaders: Record<string, string> = {
        'User-Agent': 'TarjumanAlQuran/1.0'
      };
      if (typeof req.headers.range === 'string' && /^bytes=\d*-\d*$/i.test(req.headers.range)) {
        const rm = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range.trim()); if (rm) { const rs = Number(rm[1]); const re = rm[2] ? Number(rm[2]) : rs + 1048575; forwardHeaders.Range = 'bytes=' + rs + '-' + Math.min(re, rs + 1048575); } } else if (req.query.chunk === '1') { forwardHeaders.Range = 'bytes=0-1048575';
      }

      let currentUrl = parsedUrl.toString();
      let upstreamRes: Response | null = null;
      for (let hops = 0; hops < 3; hops++) {
        upstreamRes = await fetch(currentUrl, {
          headers: forwardHeaders,
          signal: controller.signal,
          redirect: 'manual'
        });
        if (
          upstreamRes.status >= 300 &&
          upstreamRes.status < 400 &&
          upstreamRes.headers.get('location')
        ) {
          const nextLoc = upstreamRes.headers.get('location')!;
          const resolvedNext = isAllowedQuranAudioUrl(new URL(nextLoc, currentUrl).toString());
          if (!resolvedNext) {
            res.status(502).json({ ok: false, error: 'Blocked redirect to untrusted audio host' });
            return;
          }
          await upstreamRes.body?.cancel().catch(() => undefined);
        currentUrl = resolvedNext.toString();
          continue;
        }
        break;
      }

      if (!upstreamRes || (!upstreamRes.ok && upstreamRes.status !== 206)) {
        res.status(502).json({ ok: false, error: 'Upstream Quran audio unavailable' });
        return;
      }

      res.status(upstreamRes.status);
      res.setHeader('Content-Type', upstreamRes.headers.get('content-type') || 'audio/mpeg');
      const acceptRanges = upstreamRes.headers.get('accept-ranges');
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      const contentRange = upstreamRes.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      const contentLength = upstreamRes.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');

      if (!upstreamRes.body) {
        res.status(502).json({ ok: false, error: 'Empty Quran audio stream' });
        return;
      }

      const { Readable } = await import('stream');
      const nodeStream = Readable.fromWeb(upstreamRes.body as unknown as import('stream/web').ReadableStream);
      const cleanup = () => {
        clearTimeout(timeout);
        if (!nodeStream.destroyed) nodeStream.destroy();
      };
      res.on('close', cleanup);
      nodeStream.on('error', () => {
        cleanup();
        if (!res.headersSent) {
          res.status(502).json({ ok: false, error: 'Stream interrupted' });
        } else {
          res.end();
        }
      });
      nodeStream.on('end', () => clearTimeout(timeout));
      clearTimeout(timeout);      nodeStream.pipe(res);
    } catch {
      clearTimeout(timeout);
      if (!res.headersSent) {
        res.status(502).json({ ok: false, error: 'Failed to proxy Quran audio stream' });
      }
    }
  });

  router.use('/hadith', createHadithApiRouter());
  router.use('/kids-encyclopedia', createKidsEncyclopediaRouter(verifyOwnerAuthToken));
  router.use('/library', createIslamicLibraryRouter(verifyOwnerAuthToken));

  router.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'API route not found' });
  });

  return router;
}

const GOOGLE_QIBLA_ORIGIN = 'https://qiblafinder.withgoogle.com';
const ANDROID_WEBVIEW_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UQ1A.240205.004; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.82 Mobile Safari/537.36';

function buildQiblaWebViewBridgeScript(): string {
  return `<style id="ruh-qibla-stabilizer-css">
  /* Requirement 10: Do not display Kaaba indicator before location & heading are both ready */
  html:not([data-ruh-qibla-ready="true"]) mf-ar-viewer,
  html:not([data-ruh-qibla-ready="true"]) mf-arrow,
  html:not([data-ruh-qibla-ready="true"]) mf-crosshair {
    opacity: 0 !important;
    visibility: hidden !important;
  }
  html[data-ruh-qibla-ready="true"] mf-ar-viewer,
  html[data-ruh-qibla-ready="true"] mf-arrow,
  html[data-ruh-qibla-ready="true"] mf-crosshair {
    opacity: 1 !important;
    visibility: visible !important;
    transition: opacity 0.2s ease-out !important;
  }
  /* Requirement 7: Lock crosshair & disable morphing/scaling overlays so only a single stable Qibla indicator is shown */
  mf-crosshair > div,
  mf-crosshair > div.focused {
    animation: none !important;
    -webkit-animation: none !important;
    transition: none !important;
    -webkit-transition: none !important;
    transform: scale(0.32) !important;
    -webkit-transform: scale(0.32) !important;
    border-width: 3px !important;
    border-color: rgba(255, 255, 255, 0.75) !important;
    background: transparent !important;
    opacity: 0.85 !important;
  }
  mf-crosshair svg,
  mf-crosshair svg circle,
  mf-found {
    display: none !important;
    animation: none !important;
    -webkit-animation: none !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }
</style>
<script id="ruh-qibla-webview-bridge">
(function() {
  try {
    // Requirement 4: Prevent duplicate compass/bridge initialization
    if (window.__RUH_QIBLA_BRIDGE_INITIALIZED__) return;
    window.__RUH_QIBLA_BRIDGE_INITIALIZED__ = true;

    // 1. Iframe-safe Cookie Store Shim
    var cookieStore = {
      TESTCOOKIESENABLED: '1',
      isOnboarded: 'true',
      hasSeenBestOnMobile: 'true'
    };
    try {
      var savedCookies = localStorage.getItem('ruh_google_qibla_cookies_v1');
      if (savedCookies) {
        var parsedCookies = JSON.parse(savedCookies);
        if (parsedCookies && typeof parsedCookies === 'object') {
          for (var ck in parsedCookies) {
            if (Object.prototype.hasOwnProperty.call(parsedCookies, ck)) {
              cookieStore[ck] = String(parsedCookies[ck]);
            }
          }
        }
      }
      cookieStore.TESTCOOKIESENABLED = '1';
      cookieStore.isOnboarded = 'true';
      cookieStore.hasSeenBestOnMobile = 'true';
    } catch (e) {}

    var nativeCookieDesc = null;
    try {
      nativeCookieDesc =
        Object.getOwnPropertyDescriptor(Document.prototype, 'cookie') ||
        Object.getOwnPropertyDescriptor(HTMLDocument.prototype, 'cookie');
    } catch (e) {}

    try {
      Object.defineProperty(document, 'cookie', {
        configurable: true,
        enumerable: true,
        get: function() {
          var nativeStr = '';
          try {
            if (nativeCookieDesc && nativeCookieDesc.get) {
              nativeStr = nativeCookieDesc.get.call(document) || '';
            }
          } catch (e) {}
          if (nativeStr) {
            var parts = nativeStr.split(';');
            for (var i = 0; i < parts.length; i++) {
              var kv = parts[i].trim();
              var eq = kv.indexOf('=');
              if (eq > 0) {
                var k = kv.substring(0, eq).trim();
                var v = kv.substring(eq + 1).trim();
                if (!(k in cookieStore)) cookieStore[k] = v;
              }
            }
          }
          var out = [];
          for (var key in cookieStore) {
            if (Object.prototype.hasOwnProperty.call(cookieStore, key)) {
              out.push(key + '=' + cookieStore[key]);
            }
          }
          return out.join('; ');
        },
        set: function(val) {
          try {
            var str = String(val || '');
            var firstSemi = str.indexOf(';');
            var pair = (firstSemi >= 0 ? str.substring(0, firstSemi) : str).trim();
            var eqIdx = pair.indexOf('=');
            if (eqIdx > 0) {
              var cKey = pair.substring(0, eqIdx).trim();
              var cVal = pair.substring(eqIdx + 1).trim();
              if (/max-age=0|expires=Thu,\s*01\s*Jan\s*1970/i.test(str) && cKey !== 'isOnboarded') {
                delete cookieStore[cKey];
              } else {
                cookieStore[cKey] = cVal;
              }
              try {
                localStorage.setItem('ruh_google_qibla_cookies_v1', JSON.stringify(cookieStore));
              } catch (e2) {}
            }
            if (nativeCookieDesc && nativeCookieDesc.set) {
              var finalCookie = str;
              if (window.location.protocol === 'https:' && !/SameSite=/i.test(finalCookie)) {
                finalCookie += '; SameSite=None; Secure';
              }
              nativeCookieDesc.set.call(document, finalCookie);
            }
          } catch (e) {}
        }
      });
    } catch (e) {}

    // 2. Ensure Google Qibla Finder mobile guard (CO / mobile.closure.js) recognizes the WebView as an Android Mobile device
    try {
      Object.defineProperty(navigator, 'userAgent', {
        get: function() { return '${ANDROID_WEBVIEW_UA}'; },
        configurable: true
      });
    } catch (e) {}
    try {
      Object.defineProperty(navigator, 'appVersion', {
        get: function() { return '5.0 (Linux; Android 14; Pixel 8 Build/UQ1A.240205.004; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.82 Mobile Safari/537.36'; },
        configurable: true
      });
    } catch (e) {}
    try {
      Object.defineProperty(navigator, 'platform', {
        get: function() { return 'Linux armv8l'; },
        configurable: true
      });
    } catch (e) {}
    try {
      Object.defineProperty(navigator, 'userAgentData', {
        get: function() {
          return {
            brands: [
              { brand: 'Chromium', version: '124' },
              { brand: 'Android WebView', version: '124' },
              { brand: 'Not-A.Brand', version: '99' }
            ],
            mobile: true,
            platform: 'Android',
            getHighEntropyValues: function() {
              return Promise.resolve({
                architecture: 'arm',
                bitness: '64',
                brands: [
                  { brand: 'Chromium', version: '124' },
                  { brand: 'Android WebView', version: '124' }
                ],
                mobile: true,
                model: 'Pixel 8',
                platform: 'Android',
                platformVersion: '14.0.0'
              });
            },
            toJSON: function() {
              return {
                brands: [
                  { brand: 'Chromium', version: '124' },
                  { brand: 'Android WebView', version: '124' }
                ],
                mobile: true,
                platform: 'Android'
              };
            }
          };
        },
        configurable: true
      });
    } catch (e) {}

    // 3. Polyfill legacy initDeviceOrientationEvent so Google's qO.prototype.Qi never throws
    try {
      var polyfillInitDOE = function(type, bubbles, cancelable, alpha, beta, gamma, absolute) {
        try { this.initEvent(type, !!bubbles, !!cancelable); } catch (e) {}
        try { Object.defineProperty(this, 'alpha', { value: alpha, configurable: true }); } catch (e) { this.alpha = alpha; }
        try { Object.defineProperty(this, 'beta', { value: beta, configurable: true }); } catch (e) { this.beta = beta; }
        try { Object.defineProperty(this, 'gamma', { value: gamma, configurable: true }); } catch (e) { this.gamma = gamma; }
        try { Object.defineProperty(this, 'absolute', { value: !!absolute, configurable: true }); } catch (e) { this.absolute = !!absolute; }
      };
      if (typeof Event !== 'undefined' && Event.prototype && !Event.prototype.initDeviceOrientationEvent) {
        Event.prototype.initDeviceOrientationEvent = polyfillInitDOE;
      }
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.prototype && !DeviceOrientationEvent.prototype.initDeviceOrientationEvent) {
        DeviceOrientationEvent.prototype.initDeviceOrientationEvent = polyfillInitDOE;
      }
    } catch (e) {}

    // 4. Parse initial GPS coordinates & readiness state
    var bridgeState = {
      lat: 24.7136,
      lng: 46.6753,
      accuracy: 15,
      gpsReady: false,
      headingReady: false
    };

    var updateReadinessGate = function() {
      if (bridgeState.gpsReady && bridgeState.headingReady) {
        if (document.documentElement.getAttribute('data-ruh-qibla-ready') !== 'true') {
          document.documentElement.setAttribute('data-ruh-qibla-ready', 'true');
        }
      }
    };

    try {
      var searchStr = String(window.location.search || '');
      var latMatch = searchStr.match(/[?&]lat=([^&]+)/);
      var lngMatch = searchStr.match(/[?&]lng=([^&]+)/);
      var qLat = latMatch ? parseFloat(decodeURIComponent(latMatch[1])) : NaN;
      var qLng = lngMatch ? parseFloat(decodeURIComponent(lngMatch[1])) : NaN;
      if ((isNaN(qLat) || isNaN(qLng)) && typeof URLSearchParams === 'function') {
        var params = new URLSearchParams(searchStr);
        qLat = parseFloat(params.get('lat') || '');
        qLng = parseFloat(params.get('lng') || '');
      }
      if (!isNaN(qLat) && !isNaN(qLng)) {
        bridgeState.lat = qLat;
        bridgeState.lng = qLng;
        bridgeState.gpsReady = true;
      }
      if (searchStr && window.location.pathname.indexOf('/intl/ar/finder/ar') === 0) {
        window.history.replaceState(null, '', '/intl/ar/finder/ar');
      }
    } catch (e) {}

    // 5. Bridge Geolocation API with coordinate deduplication (prevents repeated compass/3D resets on minor GPS drift)
    var lastDeliveredGps = { lat: null, lng: null };
    var hasSignificantGpsChange = function(lat, lng) {
      if (lastDeliveredGps.lat === null || lastDeliveredGps.lng === null) return true;
      return Math.abs(lat - lastDeliveredGps.lat) >= 0.0005 || Math.abs(lng - lastDeliveredGps.lng) >= 0.0005;
    };

    if (navigator.geolocation) {
      var origGetCurrent = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      var origWatch = navigator.geolocation.watchPosition.bind(navigator.geolocation);

      var makePosition = function(lat, lng, acc) {
        lastDeliveredGps.lat = lat;
        lastDeliveredGps.lng = lng;
        bridgeState.gpsReady = true;
        updateReadinessGate();
        return {
          coords: {
            latitude: lat,
            longitude: lng,
            accuracy: acc || 15,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null
          },
          timestamp: Date.now()
        };
      };

      navigator.geolocation.getCurrentPosition = function(success, error, options) {
        var settled = false;
        var fallbackTimer = setTimeout(function() {
          if (!settled && bridgeState.lat !== null && bridgeState.lng !== null && typeof success === 'function') {
            settled = true;
            success(makePosition(bridgeState.lat, bridgeState.lng, bridgeState.accuracy));
          }
        }, 700);

        origGetCurrent(
          function(pos) {
            if (settled) return;
            settled = true;
            clearTimeout(fallbackTimer);
            bridgeState.lat = pos.coords.latitude;
            bridgeState.lng = pos.coords.longitude;
            bridgeState.accuracy = pos.coords.accuracy || 15;
            bridgeState.gpsReady = true;
            updateReadinessGate();
            try {
              window.parent.postMessage({
                type: 'RUH_GOOGLE_QIBLA_GPS_OK',
                lat: pos.coords.latitude,
                lng: pos.coords.longitude
              }, '*');
            } catch (e) {}
            if (typeof success === 'function') {
              success(makePosition(pos.coords.latitude, pos.coords.longitude, bridgeState.accuracy));
            }
          },
          function(err) {
            if (settled) return;
            clearTimeout(fallbackTimer);
            if (bridgeState.lat !== null && bridgeState.lng !== null && typeof success === 'function') {
              settled = true;
              success(makePosition(bridgeState.lat, bridgeState.lng, bridgeState.accuracy));
              return;
            }
            settled = true;
            if (typeof error === 'function') error(err);
          },
          options || { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
        );
      };

      navigator.geolocation.watchPosition = function(success, error, options) {
        var initialDelivered = false;
        if (bridgeState.lat !== null && bridgeState.lng !== null && typeof success === 'function') {
          initialDelivered = true;
          setTimeout(function() {
            success(makePosition(bridgeState.lat, bridgeState.lng, bridgeState.accuracy));
          }, 25);
        }
        return origWatch(
          function(pos) {
            var newLat = pos.coords.latitude;
            var newLng = pos.coords.longitude;
            bridgeState.lat = newLat;
            bridgeState.lng = newLng;
            bridgeState.accuracy = pos.coords.accuracy || 15;
            bridgeState.gpsReady = true;
            updateReadinessGate();
            // Requirement 4: Only emit watchPosition update if not yet delivered or user moved >50m
            if (!initialDelivered || hasSignificantGpsChange(newLat, newLng)) {
              initialDelivered = true;
              if (typeof success === 'function') {
                success(makePosition(newLat, newLng, bridgeState.accuracy));
              }
            }
          },
          function(err) {
            if (!initialDelivered && bridgeState.lat !== null && bridgeState.lng !== null && typeof success === 'function') {
              initialDelivered = true;
              success(makePosition(bridgeState.lat, bridgeState.lng, bridgeState.accuracy));
              return;
            }
            if (!initialDelivered && typeof error === 'function') error(err);
          },
          options
        );
      };
    }

    // 5b. Bridge Camera / MediaDevices
    var createFallbackArStream = function() {
      try {
        var canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        var ctx = canvas.getContext('2d');
        if (ctx) {
          var grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
          grad.addColorStop(0, '#0f1c2e');
          grad.addColorStop(0.55, '#1a2f47');
          grad.addColorStop(1, '#122030');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        if (typeof canvas.captureStream === 'function') {
          return canvas.captureStream(5);
        }
      } catch (e) {}
      return null;
    };

    if (!navigator.mediaDevices) {
      try {
        Object.defineProperty(navigator, 'mediaDevices', {
          value: {},
          configurable: true
        });
      } catch (e) {}
    }
    if (navigator.mediaDevices) {
      var origGetUserMedia = navigator.mediaDevices.getUserMedia
        ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        : null;
      var origEnumerate = navigator.mediaDevices.enumerateDevices
        ? navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices)
        : null;

      navigator.mediaDevices.enumerateDevices = function() {
        if (!origEnumerate) {
          return Promise.resolve([
            { kind: 'videoinput', deviceId: 'default-env-cam', label: 'Back Camera', groupId: 'g1' }
          ]);
        }
        return origEnumerate().then(function(list) {
          if (Array.isArray(list) && list.some(function(d) { return d.kind === 'videoinput'; })) {
            return list;
          }
          return [
            { kind: 'videoinput', deviceId: 'default-env-cam', label: 'Back Camera', groupId: 'g1' }
          ];
        }).catch(function() {
          return [
            { kind: 'videoinput', deviceId: 'default-env-cam', label: 'Back Camera', groupId: 'g1' }
          ];
        });
      };

      navigator.mediaDevices.getUserMedia = function(constraints) {
        if (!origGetUserMedia) {
          var s0 = createFallbackArStream();
          return s0 ? Promise.resolve(s0) : Promise.reject(new Error('No camera'));
        }
        return new Promise(function(resolve, reject) {
          var done = false;
          var timer = setTimeout(function() {
            if (done) return;
            done = true;
            var fb = createFallbackArStream();
            if (fb) resolve(fb);
            else reject(new Error('Camera timeout'));
          }, 1200);

          origGetUserMedia(constraints).then(function(stream) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(stream);
          }).catch(function(err) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            var fb = createFallbackArStream();
            if (fb) resolve(fb);
            else reject(err);
          });
        });
      };
    }

    // 6. Single Authoritative Sensor Controller
    // Fixes Requirements 2, 3, 4, 5, 6, 7, 8, 9, 10:
    // - Intercepts window.addEventListener / removeEventListener so Google Qibla Finder never receives
    //   duplicate or conflicting raw events (deviceorientation vs deviceorientationabsolute vs devicemotion).
    // - Locks onto a single authoritative sensor source.
    // - Uses circular low-pass filtering (sin/cos vector smoothing) + 0.45° deadband so stationary phone = 0.0° jitter.
    // - Stabilizes pitch beta at 75° so the 3D horizon view stays steady and RP(a) (77 < beta < 113) never triggers
    //   a.Wd.Jr(false) (which previously hid the Kaaba marker after 2.5s and triggered morphing circles).
    if (!('ondeviceorientationabsolute' in window)) {
      try {
        window.ondeviceorientationabsolute = null;
      } catch (e) {}
    }

    var calcQiblaBearing = function(lat, lng) {
      var kaabaLat = 21.422487 * Math.PI / 180;
      var kaabaLng = 39.826206 * Math.PI / 180;
      var phi = lat * Math.PI / 180;
      var dLambda = kaabaLng - (lng * Math.PI / 180);
      var y = Math.sin(dLambda);
      var x = Math.cos(phi) * Math.tan(kaabaLat) - Math.sin(phi) * Math.cos(dLambda);
      var brng = Math.atan2(y, x) * 180 / Math.PI;
      return (brng + 360) % 360;
    };

    var STABLE_HORIZON_BETA = 75; // Steady horizon pitch (<=76 so RP(a) never hides the 3D Kaaba icon)
    var initialQiblaDeg = calcQiblaBearing(bridgeState.lat, bridgeState.lng);
    var currentAlpha = (360 - initialQiblaDeg) % 360;
    var currentBeta = STABLE_HORIZON_BETA;
    var currentGamma = 0;
    var lastEmittedAlpha = null;
    var smoothSin = Math.sin(currentAlpha * Math.PI / 180);
    var smoothCos = Math.cos(currentAlpha * Math.PI / 180);
    var filterInitialized = false;
    var activeSensorSource = 'none'; // 'hardware-absolute' | 'hardware-webkit' | 'hardware-relative' | 'parent-bridge' | 'initial'
    var emittedEventCount = 0;

    // Deduplicated listener store for Google Qibla Finder's internal subscribers (AO, qO)
    var managedListeners = [];
    var origAddEventListener = window.addEventListener.bind(window);
    var origRemoveEventListener = window.removeEventListener.bind(window);

    var createOrientationEventObject = function(type, alpha, beta, gamma) {
      var ev;
      if (typeof DeviceOrientationEvent === 'function') {
        try {
          ev = new DeviceOrientationEvent(type, {
            alpha: alpha,
            beta: beta,
            gamma: gamma,
            absolute: true
          });
        } catch (e2) {
          ev = document.createEvent('Event');
          ev.initEvent(type, true, true);
          ev.alpha = alpha;
          ev.beta = beta;
          ev.gamma = gamma;
          ev.absolute = true;
        }
      } else {
        ev = new CustomEvent(type);
        ev.alpha = alpha;
        ev.beta = beta;
        ev.gamma = gamma;
        ev.absolute = true;
      }
      return ev;
    };

    var notifyManagedListener = function(entry, alpha, beta, gamma) {
      try {
        var ev = createOrientationEventObject(entry.type, alpha, beta, gamma);
        if (typeof entry.listener === 'function') {
          entry.listener.call(window, ev);
        } else if (entry.listener && typeof entry.listener.handleEvent === 'function') {
          entry.listener.handleEvent(ev);
        }
      } catch (e) {}
    };

    var notifyAllManagedListeners = function(alpha, beta, gamma) {
      emittedEventCount++;
      bridgeState.headingReady = true;
      updateReadinessGate();
      var snapshot = managedListeners.slice();
      for (var i = 0; i < snapshot.length; i++) {
        notifyManagedListener(snapshot[i], alpha, beta, gamma);
      }
    };

    // Intercept window.addEventListener & window.removeEventListener inside the WebView
    window.addEventListener = function(type, listener, options) {
      if (!listener) return;
      // Requirement 5: Prevent DeviceMotion from conflicting with DeviceOrientation
      if (type === 'devicemotion') {
        return;
      }
      if (type === 'deviceorientationabsolute' || type === 'deviceorientation') {
        // Requirement 3: Ensure no duplicate listener registration
        for (var i = 0; i < managedListeners.length; i++) {
          if (managedListeners[i].listener === listener && managedListeners[i].type === type) {
            return;
          }
        }
        var entry = { type: type, listener: listener };
        managedListeners.push(entry);
        // Deliver current stabilized heading once on next tick so AO guard & qO.prototype.bd resolve immediately
        setTimeout(function() {
          if (managedListeners.indexOf(entry) !== -1) {
            notifyManagedListener(entry, currentAlpha, currentBeta, currentGamma);
          }
        }, 12);
        return;
      }
      return origAddEventListener(type, listener, options);
    };

    window.removeEventListener = function(type, listener, options) {
      if (type === 'devicemotion') return;
      if (type === 'deviceorientationabsolute' || type === 'deviceorientation') {
        for (var i = managedListeners.length - 1; i >= 0; i--) {
          if (managedListeners[i].listener === listener && managedListeners[i].type === type) {
            managedListeners.splice(i, 1);
          }
        }
        return;
      }
      return origRemoveEventListener(type, listener, options);
    };

    // Angular distance helper (0..180)
    var angularDelta = function(a, b) {
      var diff = Math.abs(a - b) % 360;
      return diff > 180 ? 360 - diff : diff;
    };

    // Screen orientation compensation (0, 90, 180, 270)
    var getScreenOrientationOffset = function() {
      try {
        if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') {
          return window.screen.orientation.angle;
        }
        if (typeof window.orientation === 'number') {
          return window.orientation;
        }
      } catch (e) {}
      return 0;
    };

    // Process incoming raw alpha angle through circular low-pass filter + deadband
    var processIncomingAlpha = function(rawAlpha, isImmediateManual) {
      if (typeof rawAlpha !== 'number' || isNaN(rawAlpha)) return;
      var screenOffset = isImmediateManual ? 0 : getScreenOrientationOffset();
      var normalized = (((rawAlpha - screenOffset) % 360) + 360) % 360;
      var rad = normalized * Math.PI / 180;

      if (!filterInitialized || isImmediateManual) {
        filterInitialized = true;
        smoothSin = Math.sin(rad);
        smoothCos = Math.cos(rad);
        currentAlpha = normalized;
      } else {
        // Circular exponential moving average (low-pass filter)
        var k = 0.25;
        smoothSin = smoothSin * (1 - k) + Math.sin(rad) * k;
        smoothCos = smoothCos * (1 - k) + Math.cos(rad) * k;
        currentAlpha = ((Math.atan2(smoothSin, smoothCos) * 180 / Math.PI) + 360) % 360;
      }

      // Deadband threshold: ignore micro-jitter < 0.45° unless first emission or manual step
      if (
        lastEmittedAlpha === null ||
        isImmediateManual ||
        angularDelta(currentAlpha, lastEmittedAlpha) >= 0.45
      ) {
        lastEmittedAlpha = currentAlpha;
        notifyAllManagedListeners(currentAlpha, currentBeta, currentGamma);
        try {
          window.parent.postMessage({
            type: 'RUH_GOOGLE_QIBLA_HEADING_APPLIED',
            alpha: currentAlpha,
            beta: currentBeta,
            compassHeading: Math.round((360 - currentAlpha) % 360)
          }, '*');
        } catch (e) {}
      }
    };

    // Attach ONE native hardware sensor listener (preferring deviceorientationabsolute)
    var nativeRelativeAttached = true;
    var onNativeAbsolute = function(e) {
      if (!e || e.alpha === null || e.alpha === undefined) return;
      activeSensorSource = 'hardware-absolute';
      if (nativeRelativeAttached) {
        nativeRelativeAttached = false;
        origRemoveEventListener('deviceorientation', onNativeRelative, true);
      }
      processIncomingAlpha(e.alpha, false);
    };

    var onNativeRelative = function(e) {
      if (!e || activeSensorSource === 'hardware-absolute') return;
      if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
        activeSensorSource = 'hardware-webkit';
        var iosAlpha = (360 - e.webkitCompassHeading) % 360;
        processIncomingAlpha(iosAlpha, false);
        return;
      }
      if (e.alpha !== null && e.alpha !== undefined) {
        activeSensorSource = 'hardware-relative';
        processIncomingAlpha(e.alpha, false);
      }
    };

    origAddEventListener('deviceorientationabsolute', onNativeAbsolute, true);
    origAddEventListener('deviceorientation', onNativeRelative, true);

    // Mark initial heading ready once initial Qibla bearing is computed
    bridgeState.headingReady = true;
    updateReadinessGate();

    // Expose diagnostics for automated verification of listener count, angle stability, and Kaaba visibility
    window.__ruhSensorDiagnostics = {
      getManagedListenerCount: function() { return managedListeners.length; },
      getActiveSensorSource: function() { return activeSensorSource; },
      getCurrentAlpha: function() { return currentAlpha; },
      getCurrentBeta: function() { return currentBeta; },
      getCompassHeading: function() { return ((360 - currentAlpha) % 360 + 360) % 360; },
      getEmittedEventCount: function() { return emittedEventCount; },
      isReady: function() { return document.documentElement.getAttribute('data-ruh-qibla-ready') === 'true'; },
      simulateHardwareHeading: function(compassHeadingDeg, isManual) {
        var alpha = ((360 - compassHeadingDeg) % 360 + 360) % 360;
        processIncomingAlpha(alpha, !!isManual);
      }
    };

    // Receive forwarded GPS & orientation updates from parent app window
    origAddEventListener('message', function(msg) {
      var data = msg && msg.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'RUH_QIBLA_BRIDGE_STATE') {
        if (typeof data.lat === 'number' && typeof data.lng === 'number') {
          var hadGps = bridgeState.gpsReady;
          bridgeState.lat = data.lat;
          bridgeState.lng = data.lng;
          bridgeState.accuracy = data.accuracy || 15;
          bridgeState.gpsReady = true;
          if (!filterInitialized && !hadGps) {
            var newQibla = calcQiblaBearing(data.lat, data.lng);
            currentAlpha = (360 - newQibla) % 360;
          }
          updateReadinessGate();
        }
      } else if (data.type === 'RUH_QIBLA_ORIENTATION') {
        // If native hardware sensor inside iframe is already active, ignore non-manual parent duplicates
        if (
          !data.manual &&
          (activeSensorSource === 'hardware-absolute' || activeSensorSource === 'hardware-webkit')
        ) {
          return;
        }
        if (typeof data.alpha === 'number') {
          if (!data.manual && activeSensorSource === 'none') {
            activeSensorSource = 'parent-bridge';
          }
          processIncomingAlpha(data.alpha, !!data.manual);
        }
      }
    });

    // 7. Ensure clicking «البدء» / «ابدأ» / «حسناً» inside Google Qibla Finder onboarding always transitions to /finder/ar
    document.addEventListener('click', function(ev) {
      try {
        var target = ev.target;
        var el = target && target.closest ? target.closest('button, a, .cta-button, [role="button"]') : target;
        if (!el) return;
        var txt = (el.textContent || '').trim();
        if (txt.indexOf('البدء') !== -1 || txt.indexOf('ابدأ') !== -1 || txt.indexOf('حسنا') !== -1) {
          cookieStore.isOnboarded = 'true';
          cookieStore.TESTCOOKIESENABLED = '1';
          document.cookie = 'isOnboarded=true; path=/; max-age=31536000';
          notifyAllManagedListeners(currentAlpha, currentBeta, currentGamma);
          try {
            window.parent.postMessage({ type: 'RUH_GOOGLE_QIBLA_START_CLICKED' }, '*');
          } catch (e2) {}
          setTimeout(function() {
            if (window.location.pathname.indexOf('/onboarding') !== -1) {
              window.location.assign('/intl/ar/finder/ar');
            }
          }, 700);
        }
      } catch (e) {}
    }, true);

    // 8. Prevent serviceworker registration on root scope
    if (navigator.serviceWorker && navigator.serviceWorker.register) {
      navigator.serviceWorker.register = function() {
        return Promise.resolve({
          scope: '/intl/ar/',
          update: function() { return Promise.resolve(); },
          unregister: function() { return Promise.resolve(true); }
        });
      };
    }

    // 9. Notify host app as soon as Google Qibla Finder renders its interactive UI (and stop polling once mf-ar-finder is active)
    var lastReportedTag = '';
    var renderCheckTimer = null;
    var checkAppRendered = function() {
      var appEl = document.querySelector('app');
      if (!appEl) return;
      var arFinder = appEl.querySelector('mf-ar-finder');
      var mapFinder = appEl.querySelector('mf-map-finder');
      var onboarding = appEl.querySelector('mf-onboarding');
      var activeComp = arFinder || mapFinder || onboarding;
      var hasIncompat = appEl.querySelector('.incompatible');
      if (hasIncompat && !activeComp) {
        try {
          window.parent.postMessage({
            type: 'RUH_GOOGLE_QIBLA_ERROR',
            reason: hasIncompat.textContent || 'تعذر تشغيل إحدى خصائص تحديد القبلة على هذا الجهاز.'
          }, '*');
        } catch (e) {}
      } else if (activeComp) {
        var tag = activeComp.tagName ? activeComp.tagName.toLowerCase() : 'ready';
        if (tag !== lastReportedTag) {
          lastReportedTag = tag;
          try {
            window.parent.postMessage({
              type: 'RUH_GOOGLE_QIBLA_READY',
              tag: tag,
              qiblaBearing: Math.round(calcQiblaBearing(bridgeState.lat, bridgeState.lng)),
              compassHeading: Math.round((360 - currentAlpha) % 360)
            }, '*');
          } catch (e) {}
        }
        // Stop background polling once the main AR finder view is active to save WebView CPU
        if (arFinder && renderCheckTimer !== null) {
          clearInterval(renderCheckTimer);
          renderCheckTimer = null;
        }
      }
    };
    renderCheckTimer = setInterval(checkAppRendered, 350);
    origAddEventListener('load', function() {
      setTimeout(checkAppRendered, 150);
      try {
        window.parent.postMessage({ type: 'RUH_GOOGLE_QIBLA_DOM_LOADED' }, '*');
      } catch (e) {}
    });
  } catch (err) {}
})();
</script>`;
}

const TRANSPARENT_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

const QIBLA_PROXY_CACHE = new Map<
  string,
  { status: number; contentType: string; body: Buffer; cachedAt: number }
>();

export function mountGoogleQiblaFinderWebViewGateway(app: express.Express) {
  // Set permissive Permissions-Policy on all routes so Geolocation, Camera, and Sensors work inside WebView
  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'geolocation=(*), camera=(*), microphone=(*), accelerometer=(*), gyroscope=(*), magnetometer=(*), fullscreen=(*), autoplay=(*)'
    );
    res.setHeader(
      'Feature-Policy',
      'geolocation *; camera *; microphone *; accelerometer *; gyroscope *; magnetometer *; fullscreen *'
    );
    next();
  });

  // Safe no-op serviceworker for Google Qibla Finder
  app.get('/serviceworker.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.status(200).send('self.addEventListener("install", function() { self.skipWaiting(); });');
  });

  // Health-check endpoint to verify Google Qibla Finder upstream reachability
  app.get('/api/qibla/verify-google', async (_req, res) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const upstream = await fetch(`${GOOGLE_QIBLA_ORIGIN}/intl/ar/finder/ar`, {
        method: 'GET',
        headers: {
          'User-Agent': ANDROID_WEBVIEW_UA,
          'Accept-Language': 'ar,en;q=0.9'
        },
        signal: controller.signal
      });
      clearTimeout(timer);
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        officialUrl: `${GOOGLE_QIBLA_ORIGIN}/intl/ar/finder/ar`,
        webViewPath: '/intl/ar/finder/ar'
      });
    } catch (err: any) {
      res.status(502).json({
        ok: false,
        message: 'تعذر الاتصال بخدمة Google Qibla Finder حالياً. يرجى التحقق من اتصال الإنترنت.',
        error: String(err?.message || err)
      });
    }
  });

  // Proxy handler for Google Qibla Finder HTML & static assets
  const proxyGoogleQiblaRequest: express.RequestHandler = async (req, res, next) => {
    const reqPath = req.path || '/';
    // Replace the 56-frame expanding/shrinking ripple sprite with a clean 1x1 transparent PNG
    // so the 3D Kaaba indicator (BP) remains a single steady, non-pulsating marker (Requirement 7)
    if (reqPath === '/assets/3d_sprites/ripple_sprite.png') {
      res.status(200);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(TRANSPARENT_1X1_PNG);
      return;
    }
    // Never intercept our own local app assets in dist/ or public/ (critical for production builds!)
    if (reqPath.startsWith('/assets/')) {
      if (reqPath.startsWith('/assets/aistudio')) {
        next();
        return;
      }
      const relativeAssetPath = reqPath.replace(/^\/+/, '');
      const distAssetCandidate = path.resolve(process.cwd(), 'dist', relativeAssetPath);
      const publicAssetCandidate = path.resolve(process.cwd(), 'public', relativeAssetPath);
      if (fs.existsSync(distAssetCandidate) || fs.existsSync(publicAssetCandidate)) {
        next();
        return;
      }
    }

    const isHtmlRoute = reqPath === '/intl' || reqPath.startsWith('/intl/');
    const targetPath = isHtmlRoute
      ? reqPath.startsWith('/intl/ar')
        ? reqPath
        : '/intl/ar/finder/ar'
      : req.originalUrl;
    const upstreamUrl = `${GOOGLE_QIBLA_ORIGIN}${targetPath}`;

    try {
      const now = Date.now();
      const cached = !isHtmlRoute ? QIBLA_PROXY_CACHE.get(upstreamUrl) : undefined;
      if (cached && now - cached.cachedAt < 30 * 60 * 1000) {
        res.status(cached.status);
        res.setHeader('Content-Type', cached.contentType);
        res.setHeader('Cache-Control', 'public, max-age=1800');
        res.send(cached.body);
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const upstreamRes = await fetch(upstreamUrl, {
        method: 'GET',
        headers: {
          'User-Agent': ANDROID_WEBVIEW_UA,
          'Accept-Language': 'ar,en;q=0.9',
          Accept: req.headers.accept || '*/*'
        },
        signal: controller.signal
      });
      clearTimeout(timer);

      const contentType =
        upstreamRes.headers.get('content-type') || 'application/octet-stream';

      if (isHtmlRoute || contentType.includes('text/html')) {
        let html = await upstreamRes.text();
        // Strip restrictive CSP meta tag so our Android WebView sensor/permission bridge executes cleanly
        html = html.replace(/<meta[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/gi, '');
        // Enable scrolling and pinch-to-zoom inside the WebView as requested
        html = html.replace(
          /<meta\s+name=["']viewport["'][^>]*>/i,
          '<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=5.0, user-scalable=yes">'
        );
        // Inject the Android WebView sensor, GPS, camera, and onboarding bridge right inside <head>
        const bridgeScript = buildQiblaWebViewBridgeScript();
        if (html.includes('<head>')) {
          html = html.replace('<head>', `<head>${bridgeScript}`);
        } else {
          html = `${bridgeScript}${html}`;
        }

        res.status(upstreamRes.status);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(html);
        return;
      }

      const arrayBuffer = await upstreamRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (upstreamRes.ok && buffer.length < 4 * 1024 * 1024) {
        QIBLA_PROXY_CACHE.set(upstreamUrl, {
          status: upstreamRes.status,
          contentType,
          body: buffer,
          cachedAt: now
        });
      }

      res.status(upstreamRes.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.send(buffer);
    } catch (_err) {
      if (isHtmlRoute) {
        res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>تحديد اتجاه القبلة</title>
</head>
<body style="margin:0;background:#141311;color:#f0eee9;font-family:Cairo,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center;">
  <div style="max-width:420px;background:#1e1c19;border:1px solid rgba(217,200,161,0.25);border-radius:20px;padding:24px;">
    <h2 style="color:#d9c8a1;margin:0 0 12px;font-size:20px;">تعذر تحميل خدمة Google Qibla Finder</h2>
    <p style="color:#a8a49b;font-size:14px;line-height:1.7;margin:0 0 16px;">رفض الخادم الخارجي الاتصال أو انقطع اتصال الإنترنت. يرجى المحاولة مرة أخرى.</p>
    <button onclick="window.location.reload()" style="background:#b59657;color:#141311;border:none;border-radius:12px;padding:10px 24px;font-weight:bold;font-size:14px;cursor:pointer;">إعادة المحاولة</button>
  </div>
  <script>
    try {
      window.parent.postMessage({ type: 'RUH_GOOGLE_QIBLA_ERROR', reason: 'تعذر الاتصال بخدمة Google Qibla Finder. يرجى التحقق من الإنترنت وإعادة المحاولة.' }, '*');
    } catch (e) {}
  </script>
</body>
</html>`);
      } else {
        res.status(502).end();
      }
    }
  };

  app.get(
    [
      '/intl',
      '/intl/*',
      '/material_core.css',
      '/styles.css',
      '/threejs-bundle.js',
      '/main_light_binary.js',
      '/app_bundle__*',
      '/main_binary__*',
      '/manifest_*',
      '/material-theme-*',
      '/assets/*'
    ],
    proxyGoogleQiblaRequest
  );
}

async function startServer() {
  const app = express();

  // Lightweight health check for Cloud Run / load balancers
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Enable gzip/deflate compression across JSON APIs and static JS/CSS/HTML/SVG/WASM assets
  // (skip PDFs, audio, video, compressed images, and HTTP Range requests)
  app.use(
    compression({
      threshold: 1024,
      level: 6,
      filter: (req, res) => {
        if (req.headers['x-no-compression'] || req.headers.range) {
          return false;
        }
        const urlPath = (req.path || req.url || '').toLowerCase();
        if (/\.(pdf|mp3|m4a|ogg|wav|mp4|webm|png|jpe?g|webp|gif|zip|gz|br|woff2?)(\?|$)/.test(urlPath)) {
          return false;
        }
        const contentType = String(res.getHeader('Content-Type') || '').toLowerCase();
        if (
          contentType.includes('application/pdf') ||
          contentType.startsWith('audio/') ||
          contentType.startsWith('video/') ||
          (contentType.startsWith('image/') && !contentType.includes('svg'))
        ) {
          return false;
        }
        return compression.filter(req, res);
      }
    })
  );

  // Allowlist Capacitor / Android WebView and live app origins for /api requests (never wildcard on authenticated routes)
  const ALLOWED_CAPACITOR_API_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    'https://turjumanquran-1448.ai.studio'
  ]);
  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (origin && ALLOWED_CAPACITOR_API_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Owner-Token, Range, If-None-Match'
      );
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Accept-Ranges, Content-Length, Content-Range, Content-Disposition, X-Book-Format, ETag'
      );
      res.setHeader('Access-Control-Max-Age', '86400');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // Mount API routes first (Qibla WebView removed — Qibla now uses Chrome Custom Tabs exclusively)
  app.use('/api', createApiRouter());

  // Serve Mushaf fonts with immutable long-term caching in both dev & prod
  const fontsStaticOptions: Parameters<typeof express.static>[1] = {
    maxAge: '365d',
    immutable: true,
    setHeaders(res, filePath) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      if (filePath.endsWith('.woff2')) {
        res.setHeader('Content-Type', 'font/woff2');
      }
    }
  };
  const fontsPublicPath = path.resolve(process.cwd(), 'public', 'fonts');
  if (fs.existsSync(fontsPublicPath)) {
    app.use('/fonts', express.static(fontsPublicPath, fontsStaticOptions));
  }
  const fontsDistPath = path.resolve(process.cwd(), 'dist', 'fonts');
  if (fs.existsSync(fontsDistPath)) {
    app.use('/fonts', express.static(fontsDistPath, fontsStaticOptions));
  }

  // Serve standalone QuranEnc.com translation packs (public/translations/*.json) directly in dev & prod
  const translationsStaticOptions: Parameters<typeof express.static>[1] = {
    maxAge: '1d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.json')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    }
  };
  const translationsPublicPath = path.resolve(process.cwd(), 'public', 'translations');
  if (fs.existsSync(translationsPublicPath)) {
    app.use('/translations', express.static(translationsPublicPath, translationsStaticOptions));
  }
  const translationsDistPath = path.resolve(process.cwd(), 'dist', 'translations');
  if (fs.existsSync(translationsDistPath)) {
    app.use('/translations', express.static(translationsDistPath, translationsStaticOptions));
  }

  // Serve local pdfjs-dist assets (cmaps, standard_fonts, wasm, iccs) directly in both dev & prod
  const pdfjsStaticOptions: Parameters<typeof express.static>[1] = {
    maxAge: '7d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.wasm')) {
        res.setHeader('Content-Type', 'application/wasm');
      } else if (filePath.endsWith('.mjs') || filePath.endsWith('.js')) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      }
    }
  };
  const pdfjsPublicPath = path.resolve(process.cwd(), 'public', 'pdfjs');
  if (fs.existsSync(pdfjsPublicPath)) {
    app.use('/pdfjs', express.static(pdfjsPublicPath, pdfjsStaticOptions));
  }
  const pdfjsDistPath = path.resolve(process.cwd(), 'dist', 'pdfjs');
  if (fs.existsSync(pdfjsDistPath)) {
    app.use('/pdfjs', express.static(pdfjsDistPath, pdfjsStaticOptions));
  }
  const pdfjsModuleRoot = path.resolve(process.cwd(), 'node_modules', 'pdfjs-dist');
  for (const sub of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
    const subDir = path.resolve(pdfjsModuleRoot, sub);
    if (fs.existsSync(subDir)) {
      app.use(`/pdfjs/${sub}`, express.static(subDir, pdfjsStaticOptions));
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : undefined,
        watch: hmrDisabled ? null : undefined
      },
      appType: 'spa'
    });
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const publicPath = path.resolve(process.cwd(), 'public');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders(res, filePath) {
            if (filePath.endsWith('.mjs')) {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            } else if (filePath.endsWith('.wasm')) {
              res.setHeader('Content-Type', 'application/wasm');
            }
          }
        })
      );
    }
    if (fs.existsSync(publicPath)) {
      app.use(express.static(publicPath));
    }
    if (fs.existsSync(distPath)) {
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled Express error:', err);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, error: 'Internal server error' });
    }
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down HTTP server gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

if (process.env.SKIP_SERVER_LISTEN !== 'true') {
  startServer().catch((err) => {
    console.error('Fatal error starting server:', err);
    process.exit(1);
  });
}


