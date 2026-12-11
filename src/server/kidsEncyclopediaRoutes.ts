import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  ANGELS_SEED_DATA,
  type AngelRecord,
  type AngelVerificationTier
} from '../data/angelsEncyclopediaData.ts';
import {
  SAHABA_SEED_DATA,
  type SahabaCategoryId,
  type SahabaRecord,
  SAHABA_CATEGORIES,
  detectDuplicateCompanion,
  matchesSahabaQuery,
  normalizeSahabaSearchText
} from '../data/sahabaEncyclopediaData.ts';
import { ANGELS_QUIZ_QUESTIONS_DB } from '../data/angelsQuizBank.ts';
import { SAHABA_QUIZ_QUESTIONS_DB } from '../data/sahabaQuizBank.ts';
import {
  fetchRepoJson,
  getRemoteCacheFilePath,
  getWritableDataDir,
  resolveExistingDataFileSync
} from './remoteDataStore.ts';

export type OwnerTokenVerifier = (token: string | undefined) => {
  valid: boolean;
  email?: string;
  userId?: string;
};

interface PersistedCollection<T> {
  version: number;
  updatedAt: string;
  deletedIds: string[];
  items: T[];
}

const DATA_ROOT = path.resolve(process.cwd(), 'data');
const ANGELS_DB_FILE = path.join(DATA_ROOT, 'angelsEncyclopedia.json');
const SAHABA_DB_FILE = path.join(DATA_ROOT, 'sahabaEncyclopedia.json');

const ALLOWED_ANGEL_TIERS = new Set<AngelVerificationTier>([
  'quran',
  'sahih-sunnah',
  'disputed-hadith',
  'not-proven'
]);

const ALLOWED_ANGEL_KINDS = new Set(['named-angel', 'angel-class', 'scholarly-clarification']);

const ALLOWED_SAHABA_CATS = new Set<Exclude<SahabaCategoryId, 'all'>>(
  SAHABA_CATEGORIES.filter((c) => c.id !== 'all').map(
    (c) => c.id as Exclude<SahabaCategoryId, 'all'>
  )
);

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_ROOT)) {
      fs.mkdirSync(DATA_ROOT, { recursive: true });
    }
  } catch {
    // Production deployment may have read-only workspace; fallback to /tmp
  }
}

let cachedAngelsDb: PersistedCollection<AngelRecord> | null = null;
let cachedSahabaDb: PersistedCollection<SahabaRecord> | null = null;
let sahabaLoadPromise: Promise<PersistedCollection<SahabaRecord>> | null = null;
let angelsLoadPromise: Promise<PersistedCollection<AngelRecord>> | null = null;

function atomicWriteJson(filePath: string, data: unknown) {
  const serialized = JSON.stringify(data, null, 2);
  let targetPath: string;
  if (process.env.FORCE_REMOTE_DATA === '1') {
    targetPath = path.resolve(getWritableDataDir(), path.basename(filePath));
  } else {
    try {
      ensureDataDir();
      const resolved = path.resolve(filePath);
      if (!resolved.startsWith(DATA_ROOT + path.sep)) {
        throw new Error('Invalid storage target path');
      }
      targetPath = resolved;
    } catch {
      targetPath = path.resolve(getWritableDataDir(), path.basename(filePath));
    }
  }

  try {
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } catch {
    const fallbackTarget = path.resolve(getWritableDataDir(), path.basename(filePath));
    const tmpPath = `${fallbackTarget}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, fallbackTarget);
  }

  if (path.basename(filePath) === path.basename(ANGELS_DB_FILE)) {
    cachedAngelsDb = data as PersistedCollection<AngelRecord>;
  } else if (path.basename(filePath) === path.basename(SAHABA_DB_FILE)) {
    cachedSahabaDb = data as PersistedCollection<SahabaRecord>;
  }
}

function mergeSeedIntoCollection<T extends { id: string }>(
  existing: PersistedCollection<T>,
  seedItems: T[]
): boolean {
  const existingMap = new Map(existing.items.map((item) => [item.id, item]));
  const deletedSet = new Set(existing.deletedIds);
  let mutated = false;
  for (const seed of seedItems) {
    if (!existingMap.has(seed.id) && !deletedSet.has(seed.id)) {
      existing.items.push({ ...seed });
      existingMap.set(seed.id, seed);
      mutated = true;
    }
  }
  return mutated;
}

function loadOrSeedCollection<T extends { id: string }>(
  filePath: string,
  seedItems: T[]
): PersistedCollection<T> {
  const relPath = `data/${path.basename(filePath)}`;
  const existingPath = resolveExistingDataFileSync(relPath);
  let existing: PersistedCollection<T> | null = null;
  if (existingPath && fs.existsSync(existingPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(existingPath, 'utf8'));
      if (parsed && Array.isArray(parsed.items)) {
        existing = {
          version: Number(parsed.version) || 1,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
          deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds.map(String) : [],
          items: parsed.items as T[]
        };
      }
    } catch {
      existing = null;
    }
  }

  if (!existing) {
    const fresh: PersistedCollection<T> = {
      version: 1,
      updatedAt: new Date().toISOString(),
      deletedIds: [],
      items: seedItems.map((item) => ({ ...item }))
    };
    atomicWriteJson(filePath, fresh);
    return fresh;
  }

  const mutated = mergeSeedIntoCollection(existing, seedItems);
  if (mutated) {
    existing.updatedAt = new Date().toISOString();
    atomicWriteJson(filePath, existing);
  }
  return existing;
}

async function ensureAngelsCollectionLoaded(): Promise<PersistedCollection<AngelRecord>> {
  if (cachedAngelsDb) return cachedAngelsDb;
  const localPath = resolveExistingDataFileSync('data/angelsEncyclopedia.json');
  if (localPath) {
    cachedAngelsDb = loadOrSeedCollection<AngelRecord>(ANGELS_DB_FILE, ANGELS_SEED_DATA);
    return cachedAngelsDb;
  }
  if (angelsLoadPromise) return angelsLoadPromise;

  angelsLoadPromise = (async () => {
    const remote = await fetchRepoJson<PersistedCollection<AngelRecord>>('data/angelsEncyclopedia.json', 20_000);
    if (remote && Array.isArray(remote.items)) {
      const col: PersistedCollection<AngelRecord> = {
        version: Number(remote.version) || 1,
        updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : new Date().toISOString(),
        deletedIds: Array.isArray(remote.deletedIds) ? remote.deletedIds.map(String) : [],
        items: remote.items
      };
      mergeSeedIntoCollection(col, ANGELS_SEED_DATA);
      cachedAngelsDb = col;
      return col;
    }
    cachedAngelsDb = {
      version: 1,
      updatedAt: new Date().toISOString(),
      deletedIds: [],
      items: ANGELS_SEED_DATA.map((item) => ({ ...item }))
    };
    return cachedAngelsDb;
  })();

  try {
    return await angelsLoadPromise;
  } finally {
    angelsLoadPromise = null;
  }
}

async function ensureSahabaCollectionLoaded(): Promise<PersistedCollection<SahabaRecord>> {
  if (cachedSahabaDb) return cachedSahabaDb;
  const localPath = resolveExistingDataFileSync('data/sahabaEncyclopedia.json');
  if (localPath && localPath === path.resolve(SAHABA_DB_FILE)) {
    cachedSahabaDb = loadOrSeedCollection<SahabaRecord>(SAHABA_DB_FILE, SAHABA_SEED_DATA);
    return cachedSahabaDb;
  }
  if (sahabaLoadPromise) return sahabaLoadPromise;

  sahabaLoadPromise = (async () => {
    const resolvedCachePath = getRemoteCacheFilePath('data/sahabaEncyclopedia.resolved.json');
    if (fs.existsSync(resolvedCachePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(resolvedCachePath, 'utf8')) as PersistedCollection<SahabaRecord>;
        if (parsed && Array.isArray(parsed.items) && parsed.items.length >= 500) {
          mergeSeedIntoCollection(parsed, SAHABA_SEED_DATA);
          cachedSahabaDb = parsed;
          return parsed;
        }
      } catch {
        // re-fetch
      }
    }

    const remote = await fetchRepoJson<PersistedCollection<SahabaRecord>>('data/sahabaEncyclopedia.json', 25_000);
    const col: PersistedCollection<SahabaRecord> =
      remote && Array.isArray(remote.items)
        ? {
            version: Number(remote.version) || 1,
            updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : new Date().toISOString(),
            deletedIds: Array.isArray(remote.deletedIds) ? remote.deletedIds.map(String) : [],
            items: remote.items
          }
        : {
            version: 1,
            updatedAt: new Date().toISOString(),
            deletedIds: [],
            items: SAHABA_SEED_DATA.map((item) => ({ ...item }))
          };

    if (col.items.length < 500) {
      const additions = await fetchRepoJson<{ items?: SahabaRecord[] }>('sahabaAdditions1000.json', 25_000);
      if (additions && Array.isArray(additions.items)) {
        mergeSeedIntoCollection(col, additions.items);
      }
    }
    mergeSeedIntoCollection(col, SAHABA_SEED_DATA);

    try {
      const dir = path.dirname(resolvedCachePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${resolvedCachePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(col), 'utf8');
      fs.renameSync(tmpPath, resolvedCachePath);
    } catch {
      // non-fatal
    }

    cachedSahabaDb = col;
    return col;
  })();

  try {
    return await sahabaLoadPromise;
  } finally {
    sahabaLoadPromise = null;
  }
}

function cleanStr(val: unknown, maxLen = 2000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function slugifyId(prefix: string, raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9\u0621-\u064a]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${prefix}-${base || 'entry'}-${Date.now().toString(36)}`;
}

function extractOwnerToken(req: express.Request): string | undefined {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const headerToken = req.headers['x-owner-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  return undefined;
}

function parseCsvRows(csvText: string): Record<string, string>[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (current.trim().length > 0) lines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) lines.push(current);
  if (lines.length < 2) return [];

  const splitRow = (line: string): string[] => {
    const cols: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === ',' && !quoted) {
        cols.push(cell.trim());
        cell = '';
      } else {
        cell += ch;
      }
    }
    cols.push(cell.trim());
    return cols;
  };

  const headers = splitRow(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const out: Record<string, string>[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = splitRow(lines[r]);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? '';
    });
    out.push(obj);
  }
  return out;
}

function sanitizeSahabaPayload(
  raw: Record<string, unknown>,
  existing?: SahabaRecord
): SahabaRecord | null {
  const fullName = cleanStr(raw.fullName ?? existing?.fullName, 240);
  const shortName = cleanStr(raw.shortName ?? existing?.shortName ?? fullName, 140);
  if (!fullName || fullName.length < 3) return null;

  const gender: 'male' | 'female' =
    raw.gender === 'female' || raw.gender === 'أنثى' || raw.gender === 'نساء'
      ? 'female'
      : raw.gender === 'male' || raw.gender === 'ذكر' || raw.gender === 'رجال'
      ? 'male'
      : existing?.gender ?? 'male';

  let rawCategories: unknown[] = [];
  if (Array.isArray(raw.categories)) {
    rawCategories = raw.categories;
  } else if (typeof raw.categories === 'string' && raw.categories.trim()) {
    rawCategories = raw.categories.split(/[|;,،]/).map((s) => s.trim());
  } else if (existing?.categories) {
    rawCategories = existing.categories;
  }

  const categorySet = new Set<Exclude<SahabaCategoryId, 'all'>>();
  categorySet.add(gender === 'female' ? 'women' : 'men');
  for (const c of rawCategories) {
    const token = String(c).trim() as Exclude<SahabaCategoryId, 'all'>;
    if (ALLOWED_SAHABA_CATS.has(token)) {
      categorySet.add(token);
    }
  }

  const parseStringArray = (val: unknown, fallback: string[]): string[] => {
    if (Array.isArray(val)) {
      const cleaned = val.map((v) => cleanStr(v, 400)).filter(Boolean);
      return cleaned.length > 0 ? cleaned.slice(0, 20) : fallback;
    }
    if (typeof val === 'string' && val.trim()) {
      const cleaned = val
        .split(/[|;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      return cleaned.length > 0 ? cleaned.slice(0, 20) : fallback;
    }
    return fallback;
  };

  const sources = parseStringArray(
    raw.sources,
    existing?.sources ?? ['الإصابة في تمييز الصحابة', 'سير أعلام النبلاء']
  );
  const lessonsLearned = parseStringArray(
    raw.lessonsLearned,
    existing?.lessonsLearned ?? ['حب الله ورسوله ﷺ', 'الصدق والأمانة', 'خدمة الإسلام والمسلمين']
  );

  const momentsArr = parseStringArray(
    raw.topThreeMoments,
    existing?.topThreeMoments ?? [
      'الدخول في الإسلام والثبات عليه',
      'المشاركة في خدمة الدين والمجتمع النبوي',
      'التمسك بالأخلاق الكريمة والاقتداء بالنبي ﷺ'
    ]
  );
  const topThreeMoments: [string, string, string] = [
    momentsArr[0] || 'الدخول في الإسلام والثبات عليه',
    momentsArr[1] || 'خدمة الإسلام والمسلمين',
    momentsArr[2] || 'الاقتداء بأخلاق النبي ﷺ'
  ];

  const rawPq = (raw.postStoryQuestion as Record<string, unknown> | undefined) || undefined;
  const pqOptionsRaw = Array.isArray(rawPq?.options)
    ? rawPq!.options.map((o) => cleanStr(o, 220)).filter(Boolean)
    : existing?.postStoryQuestion.options ?? [
        shortName,
        'أبو بكر الصديق',
        'سلمان الفارسي',
        'بلال بن رباح'
      ];
  const pqOptions: [string, string, string, string] = [
    pqOptionsRaw[0] || shortName,
    pqOptionsRaw[1] || 'أبو بكر الصديق',
    pqOptionsRaw[2] || 'سلمان الفارسي',
    pqOptionsRaw[3] || 'بلال بن رباح'
  ];

  const hadithCountRaw =
    raw.hadithCountNumber !== undefined && raw.hadithCountNumber !== ''
      ? Number(raw.hadithCountNumber)
      : existing?.hadithCountNumber;
  const hadithCountNumber =
    typeof hadithCountRaw === 'number' && Number.isFinite(hadithCountRaw) && hadithCountRaw >= 0
      ? Math.min(20000, Math.round(hadithCountRaw))
      : undefined;

  return {
    id: existing?.id || cleanStr(raw.id, 80) || slugifyId('sahaba', shortName),
    fullName,
    shortName,
    gender,
    categories: Array.from(categorySet),
    kunyah: cleanStr(raw.kunyah ?? existing?.kunyah ?? 'غير مشهورة', 140) || 'غير مشهورة',
    laqab: cleanStr(raw.laqab ?? existing?.laqab ?? 'غير معروف بلقب خاص', 200) || 'غير معروف بلقب خاص',
    laqabReason: cleanStr(raw.laqabReason ?? existing?.laqabReason ?? 'تُراجع المصادر الموثقة لتفاصيل اللقب.', 600),
    lineageAndTribe: cleanStr(raw.lineageAndTribe ?? existing?.lineageAndTribe ?? 'من صحابة رسول الله ﷺ.', 400),
    birthYear: cleanStr(raw.birthYear ?? existing?.birthYear ?? 'غير محدد بدقة في المصادر', 120),
    birthPlace: cleanStr(raw.birthPlace ?? existing?.birthPlace ?? 'الجزيرة العربية', 120),
    islamStory: cleanStr(raw.islamStory ?? existing?.islamStory ?? 'أسلم وصحب النبي ﷺ وشارك في نصرة الدين.', 1500),
    majorStances: cleanStr(raw.majorStances ?? existing?.majorStances ?? 'عرف بالثبات والصدق وخدمة الإسلام.', 1500),
    battlesAndParticipation: cleanStr(
      raw.battlesAndParticipation ?? existing?.battlesAndParticipation ?? 'شارك في نصرة الإسلام في العهد النبوي.',
      1200
    ),
    verifiedVirtues: cleanStr(
      raw.verifiedVirtues ?? existing?.verifiedVirtues ?? 'نال شرف صحبة رسول الله ﷺ ورضي الله عن الصحابة أجمعين.',
      1500
    ),
    hadithCountNumber,
    hadithCountNote: cleanStr(
      raw.hadithCountNote ??
        existing?.hadithCountNote ??
        'يختلف إحصاء المرويات بين كتب الحديث باختلاف عدّ المكررات والأسانيد والمتون.',
      600
    ),
    teachersAndStudents: cleanStr(
      raw.teachersAndStudents ?? existing?.teachersAndStudents ?? 'تلقى عن النبي ﷺ وروى عنه جمع من الصحابة والتابعين.',
      600
    ),
    children: cleanStr(raw.children ?? existing?.children ?? 'مذكورون في كتب التراجم والأنساب.', 400),
    deathPlace: cleanStr(raw.deathPlace ?? existing?.deathPlace ?? 'غير محدد بدقة', 140),
    deathYear: cleanStr(raw.deathYear ?? existing?.deathYear ?? 'غير محدد بدقة', 120),
    deathYearOpinions: cleanStr(
      raw.deathYearOpinions ?? existing?.deathYearOpinions ?? 'تُراجع أقوال المؤرخين في الإصابة وسير أعلام النبلاء.',
      600
    ),
    sources,
    kidsStory: cleanStr(
      raw.kidsStory ?? existing?.kidsStory ?? `${shortName} من صحابة النبي ﷺ الكرام الذين نتعلم منهم حب الله والصدق والشجاعة.`,
      1500
    ),
    topThreeMoments,
    lessonsLearned,
    highlightFact: cleanStr(
      raw.highlightFact ?? existing?.highlightFact ?? `كان ${shortName} مثالاً جميلاً في الإيمان وحسن الخلق.`,
      400
    ),
    postStoryQuestion: {
      question: cleanStr(
        rawPq?.question ?? existing?.postStoryQuestion.question ?? `بماذا اشتهر ${shortName}؟`,
        320
      ),
      options: pqOptions,
      correctIndex: Math.min(3, Math.max(0, Number(rawPq?.correctIndex ?? existing?.postStoryQuestion.correctIndex ?? 0) || 0)),
      explanation: cleanStr(
        rawPq?.explanation ?? existing?.postStoryQuestion.explanation ?? 'ثبت ذلك في كتب السيرة وتراجم الصحابة الموثقة.',
        500
      ),
      source: cleanStr(rawPq?.source ?? existing?.postStoryQuestion.source ?? sources[0] ?? 'الإصابة في تمييز الصحابة', 200)
    },
    approved: typeof raw.approved === 'boolean' ? raw.approved : existing?.approved ?? false,
    published: typeof raw.published === 'boolean' ? raw.published : existing?.published ?? false,
    updatedAt: new Date().toISOString()
  };
}

function sanitizeAngelPayload(
  raw: Record<string, unknown>,
  existing?: AngelRecord,
  nextOrder = 28
): AngelRecord | null {
  const name = cleanStr(raw.name ?? existing?.name, 200);
  if (!name || name.length < 2) return null;

  const tierCandidate = cleanStr(raw.verificationTier ?? existing?.verificationTier, 40) as AngelVerificationTier;
  const verificationTier: AngelVerificationTier = ALLOWED_ANGEL_TIERS.has(tierCandidate)
    ? tierCandidate
    : 'sahih-sunnah';

  const kindCandidate = cleanStr(raw.kind ?? existing?.kind, 40);
  const kind = (ALLOWED_ANGEL_KINDS.has(kindCandidate)
    ? kindCandidate
    : 'angel-class') as AngelRecord['kind'];

  const accentHex = /^#[0-9a-fA-F]{6}$/.test(String(raw.accentHex || ''))
    ? String(raw.accentHex)
    : existing?.accentHex || '#0284C7';

  const quranEvidences = Array.isArray(raw.quranEvidences)
    ? raw.quranEvidences
        .slice(0, 12)
        .map((q: any) => ({
          verseText: cleanStr(q?.verseText, 1200),
          surahName: cleanStr(q?.surahName, 80),
          surahNumber: Math.min(114, Math.max(1, Number(q?.surahNumber) || 1)),
          ayahNumber: Math.min(286, Math.max(1, Number(q?.ayahNumber) || 1)),
          ayahRangeLabel: cleanStr(q?.ayahRangeLabel, 60) || String(Number(q?.ayahNumber) || 1),
          note: cleanStr(q?.note, 500) || undefined
        }))
        .filter((q) => q.verseText && q.surahName)
    : existing?.quranEvidences ?? [];

  const hadithEvidences = Array.isArray(raw.hadithEvidences)
    ? raw.hadithEvidences
        .slice(0, 12)
        .map((h: any) => {
          const hTier = ALLOWED_ANGEL_TIERS.has(h?.verificationTier)
            ? (h.verificationTier as AngelVerificationTier)
            : verificationTier;
          return {
            hadithText: cleanStr(h?.hadithText, 1500),
            sourceBook: cleanStr(h?.sourceBook, 140),
            hadithNumber: cleanStr(h?.hadithNumber, 60),
            grade: cleanStr(h?.grade, 120),
            verificationTier: hTier,
            scholarlyNote: cleanStr(h?.scholarlyNote, 600) || undefined
          };
        })
        .filter((h) => h.hadithText && h.sourceBook)
    : existing?.hadithEvidences ?? [];

  const qaPairs = Array.isArray(raw.qaPairs)
    ? raw.qaPairs
        .slice(0, 10)
        .map((p: any) => ({
          question: cleanStr(p?.question, 300),
          answer: cleanStr(p?.answer, 600)
        }))
        .filter((p) => p.question && p.answer)
    : existing?.qaPairs ?? [];

  const miniQuiz = Array.isArray(raw.miniQuiz)
    ? raw.miniQuiz
        .slice(0, 10)
        .map((mq: any) => ({
          question: cleanStr(mq?.question, 320),
          options: [
            cleanStr(mq?.options?.[0], 200) || 'الخيار الأول',
            cleanStr(mq?.options?.[1], 200) || 'الخيار الثاني',
            cleanStr(mq?.options?.[2], 200) || 'الخيار الثالث',
            cleanStr(mq?.options?.[3], 200) || 'الخيار الرابع'
          ] as [string, string, string, string],
          correctIndex: Math.min(3, Math.max(0, Number(mq?.correctIndex) || 0)),
          explanation: cleanStr(mq?.explanation, 500),
          source: cleanStr(mq?.source, 160)
        }))
        .filter((mq) => mq.question)
    : existing?.miniQuiz ?? [];

  return {
    id: existing?.id || cleanStr(raw.id, 80) || slugifyId('angel', name),
    order: Number(raw.order ?? existing?.order ?? nextOrder) || nextOrder,
    name,
    shortTitle: cleanStr(raw.shortTitle ?? existing?.shortTitle ?? name, 120) || name,
    kind,
    verificationTier,
    accentHex,
    softBgLight: cleanStr(raw.softBgLight ?? existing?.softBgLight ?? '#F0F9FF', 40),
    softBgDark: cleanStr(raw.softBgDark ?? existing?.softBgDark ?? '#082F49', 40),
    emblemKey: (cleanStr(raw.emblemKey ?? existing?.emblemKey ?? 'light-radiance', 40) as AngelRecord['emblemKey']) || 'light-radiance',
    role: cleanStr(raw.role ?? existing?.role ?? 'وظيفة ثابتة بأمر الله تعالى.', 500),
    specialty: cleanStr(raw.specialty ?? existing?.specialty ?? 'طاعة الله وتنفيذ أمره.', 500),
    rankAndStatus: cleanStr(raw.rankAndStatus ?? existing?.rankAndStatus ?? 'عباد مكرمون لا يعصون الله ما أمرهم.', 500),
    verifiedAttributes: cleanStr(raw.verifiedAttributes ?? existing?.verifiedAttributes ?? 'مخلوقون من نور، يسبحون الله ولا يفترون.', 600),
    scholarlyClarification: cleanStr(raw.scholarlyClarification ?? existing?.scholarlyClarification ?? '', 1000) || undefined,
    quranEvidences,
    hadithEvidences,
    additionalBenefits: cleanStr(raw.additionalBenefits ?? existing?.additionalBenefits ?? 'الإيمان بالملائكة ركن من أركان الإيمان الستة.', 1000),
    comparisonEvidence: cleanStr(
      raw.comparisonEvidence ?? existing?.comparisonEvidence ?? quranEvidences[0]?.surahName ?? hadithEvidences[0]?.sourceBook ?? 'النص الشرعي الموثق',
      300
    ),
    comparisonSource: cleanStr(
      raw.comparisonSource ?? existing?.comparisonSource ?? (quranEvidences[0] ? `${quranEvidences[0].surahName}: ${quranEvidences[0].ayahRangeLabel}` : hadithEvidences[0]?.sourceBook || 'القرآن والسنة'),
      200
    ),
    whoIs: cleanStr(raw.whoIs ?? existing?.whoIs ?? `${name} من ملائكة الله المكرمين.`, 600),
    whatWeLearn: cleanStr(raw.whatWeLearn ?? existing?.whatWeLearn ?? 'نتعلم الطاعة والانضباط ومحبة الله تعالى.', 600),
    highlightFact: cleanStr(raw.highlightFact ?? existing?.highlightFact ?? 'الملائكة خلق عظيم من نور لا يعصون الله أبداً.', 400),
    qaPairs,
    miniQuiz,
    published: typeof raw.published === 'boolean' ? raw.published : existing?.published ?? true,
    reviewed: typeof raw.reviewed === 'boolean' ? raw.reviewed : existing?.reviewed ?? true,
    updatedAt: new Date().toISOString()
  };
}

export function createKidsEncyclopediaRouter(verifyOwnerAuthToken: OwnerTokenVerifier): express.Router {
  const router = express.Router();

  // Warm-initialize ONLY when local data/ files already exist (in production, fetch on demand from GitHub)
  if (resolveExistingDataFileSync('data/angelsEncyclopedia.json') === path.resolve(ANGELS_DB_FILE)) {
    cachedAngelsDb = loadOrSeedCollection<AngelRecord>(ANGELS_DB_FILE, ANGELS_SEED_DATA);
  }
  if (resolveExistingDataFileSync('data/sahabaEncyclopedia.json') === path.resolve(SAHABA_DB_FILE)) {
    cachedSahabaDb = loadOrSeedCollection<SahabaRecord>(SAHABA_DB_FILE, SAHABA_SEED_DATA);
  }

  const requireOwner = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = extractOwnerToken(req);
    const check = verifyOwnerAuthToken(token);
    if (!check.valid) {
      return res.status(401).json({
        error: 'يتطلب هذا الإجراء صلاحية المالك أو المشرف المعتمد.'
      });
    }
    return next();
  };

  // ==================== STATS ====================
  router.get('/stats', async (req, res) => {
    const [angelsDb, sahabaDb] = await Promise.all([
      ensureAngelsCollectionLoaded(),
      ensureSahabaCollectionLoaded()
    ]);
    const includeDrafts = req.query.includeDrafts === 'true' && verifyOwnerAuthToken(extractOwnerToken(req)).valid;

    const angelsVisible = includeDrafts ? angelsDb.items : angelsDb.items.filter((a) => a.published);
    const sahabaVisible = includeDrafts
      ? sahabaDb.items
      : sahabaDb.items.filter((s) => s.published && s.approved);

    const sahabaCategoryCounts: Record<string, number> = { all: sahabaVisible.length };
    for (const cat of SAHABA_CATEGORIES) {
      if (cat.id === 'all') continue;
      const cid = cat.id as Exclude<SahabaCategoryId, 'all'>;
      sahabaCategoryCounts[cid] = sahabaVisible.filter((s) => s.categories.includes(cid)).length;
    }

    const angelTierCounts: Record<string, number> = {
      quran: angelsVisible.filter((a) => a.verificationTier === 'quran').length,
      'sahih-sunnah': angelsVisible.filter((a) => a.verificationTier === 'sahih-sunnah').length,
      'disputed-hadith': angelsVisible.filter((a) => a.verificationTier === 'disputed-hadith').length,
      'not-proven': angelsVisible.filter((a) => a.verificationTier === 'not-proven').length
    };

    res.setHeader('Cache-Control', includeDrafts ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');
    res.json({
      angels: {
        total: angelsVisible.length,
        published: angelsDb.items.filter((a) => a.published).length,
        drafts: angelsDb.items.filter((a) => !a.published).length,
        tierCounts: angelTierCounts,
        quizCount: ANGELS_QUIZ_QUESTIONS_DB.length
      },
      sahaba: {
        total: sahabaVisible.length,
        published: sahabaDb.items.filter((s) => s.published && s.approved).length,
        pendingReview: sahabaDb.items.filter((s) => !s.approved || !s.published).length,
        categoryCounts: sahabaCategoryCounts,
        quizCount: SAHABA_QUIZ_QUESTIONS_DB.length
      }
    });
  });

  // ==================== ANGELS ROUTES ====================
  router.get('/angels', async (req, res) => {
    const db = await ensureAngelsCollectionLoaded();
    const includeDrafts = req.query.includeDrafts === 'true' && verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const tier = typeof req.query.tier === 'string' ? req.query.tier : '';
    const search = typeof req.query.search === 'string' ? normalizeSahabaSearchText(req.query.search) : '';

    let items = includeDrafts ? [...db.items] : db.items.filter((a) => a.published);
    if (tier && ALLOWED_ANGEL_TIERS.has(tier as AngelVerificationTier)) {
      items = items.filter((a) => a.verificationTier === tier);
    }
    if (search) {
      items = items.filter((a) => {
        const hay = normalizeSahabaSearchText(
          [a.name, a.shortTitle, a.role, a.specialty, a.comparisonSource, a.whoIs].join(' ')
        );
        return hay.includes(search);
      });
    }
    items.sort((a, b) => (a.order || 999) - (b.order || 999));

    res.setHeader('Cache-Control', includeDrafts ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');
    res.json({ total: items.length, items });
  });

  router.get('/angels/:id', async (req, res) => {
    const db = await ensureAngelsCollectionLoaded();
    const includeDrafts = verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const found = db.items.find((a) => a.id === req.params.id && (includeDrafts || a.published));
    if (!found) return res.status(404).json({ error: 'لم يتم العثور على البطاقة المطلوبة.' });
    res.setHeader('Cache-Control', includeDrafts ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');
    return res.json({ item: found });
  });

  router.post('/angels', requireOwner, async (req, res) => {
    const db = await ensureAngelsCollectionLoaded();
    const created = sanitizeAngelPayload(req.body || {}, undefined, db.items.length + 1);
    if (!created) {
      return res.status(400).json({ error: 'يرجى إدخال اسم صحيح للملك أو الصنف.' });
    }
    if (db.items.some((a) => a.id === created.id)) {
      created.id = `${created.id}-${Date.now().toString(36)}`;
    }
    db.items.push(created);
    db.deletedIds = db.deletedIds.filter((id) => id !== created.id);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(ANGELS_DB_FILE, db);
    return res.status(201).json({ item: created, total: db.items.length });
  });

  router.put('/angels/:id', requireOwner, async (req, res) => {
    const db = await ensureAngelsCollectionLoaded();
    const idx = db.items.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'البطاقة غير موجودة.' });
    const updated = sanitizeAngelPayload(req.body || {}, db.items[idx], db.items[idx].order);
    if (!updated) return res.status(400).json({ error: 'بيانات التعديل غير صالحة.' });
    db.items[idx] = updated;
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(ANGELS_DB_FILE, db);
    return res.json({ item: updated });
  });

  router.delete('/angels/:id', requireOwner, async (req, res) => {
    const db = await ensureAngelsCollectionLoaded();
    const idx = db.items.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'البطاقة غير موجودة.' });
    const [removed] = db.items.splice(idx, 1);
    if (!db.deletedIds.includes(removed.id)) db.deletedIds.push(removed.id);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(ANGELS_DB_FILE, db);
    return res.json({ deletedId: removed.id, total: db.items.length });
  });

  // ==================== SAHABA ROUTES ====================
  router.get('/sahaba/duplicates', requireOwner, async (_req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const duplicates: Array<{ idA: string; nameA: string; idB: string; nameB: string; reason: string }> = [];
    for (let i = 0; i < db.items.length; i++) {
      const candidate = db.items[i];
      const match = detectDuplicateCompanion(candidate, db.items.slice(i + 1), candidate.id);
      if (match) {
        duplicates.push({
          idA: candidate.id,
          nameA: candidate.shortName,
          idB: match.existingId,
          nameB: match.existingName,
          reason: match.reason
        });
      }
    }
    res.json({ count: duplicates.length, duplicates });
  });

  router.get('/sahaba', async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const includeDrafts = req.query.includeDrafts === 'true' && verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const narratorsOnly = req.query.narratorsOnly === 'true';

    let items = includeDrafts
      ? [...db.items]
      : db.items.filter((s) => s.published && s.approved);

    if (category && category !== 'all' && ALLOWED_SAHABA_CATS.has(category as Exclude<SahabaCategoryId, 'all'>)) {
      items = items.filter((s) => s.categories.includes(category as Exclude<SahabaCategoryId, 'all'>));
    }
    if (narratorsOnly) {
      items = items.filter((s) => s.categories.includes('hadith-narrators') || (s.hadithCountNumber || 0) > 0);
    }
    if (search.trim()) {
      items = items.filter((s) => matchesSahabaQuery(s, search));
    }

    res.setHeader('Cache-Control', includeDrafts ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');
    res.json({ total: items.length, items });
  });

  router.get('/sahaba/:id', async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const includeDrafts = verifyOwnerAuthToken(extractOwnerToken(req)).valid;
    const found = db.items.find(
      (s) => s.id === req.params.id && (includeDrafts || (s.published && s.approved))
    );
    if (!found) return res.status(404).json({ error: 'لم يتم العثور على ترجمة الصحابي المطلوبة.' });
    res.setHeader('Cache-Control', includeDrafts ? 'private, max-age=15' : 'public, max-age=300, stale-while-revalidate=3600');
    return res.json({ item: found });
  });

  router.post('/sahaba', requireOwner, async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const created = sanitizeSahabaPayload(req.body || {});
    if (!created) {
      return res.status(400).json({ error: 'يرجى إدخال الاسم الكامل للصحابي أو الصحابية.' });
    }
    const allowDuplicate = req.body?.forceCreate === true;
    const dup = detectDuplicateCompanion(created, db.items);
    if (dup && !allowDuplicate) {
      return res.status(409).json({
        error: `يوجد سجل مطابق بالفعل: ${dup.existingName} (${dup.reason}).`,
        duplicate: dup
      });
    }
    if (db.items.some((s) => s.id === created.id)) {
      created.id = `${created.id}-${Date.now().toString(36)}`;
    }
    db.items.push(created);
    db.deletedIds = db.deletedIds.filter((id) => id !== created.id);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(SAHABA_DB_FILE, db);
    return res.status(201).json({ item: created, total: db.items.length });
  });

  router.put('/sahaba/:id', requireOwner, async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const idx = db.items.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'السجل غير موجود.' });
    const updated = sanitizeSahabaPayload(req.body || {}, db.items[idx]);
    if (!updated) return res.status(400).json({ error: 'بيانات التحديث غير صالحة.' });
    db.items[idx] = updated;
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(SAHABA_DB_FILE, db);
    return res.json({ item: updated });
  });

  router.delete('/sahaba/:id', requireOwner, async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const idx = db.items.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'السجل غير موجود.' });
    const [removed] = db.items.splice(idx, 1);
    if (!db.deletedIds.includes(removed.id)) db.deletedIds.push(removed.id);
    db.updatedAt = new Date().toISOString();
    atomicWriteJson(SAHABA_DB_FILE, db);
    return res.json({ deletedId: removed.id, total: db.items.length });
  });

  router.post('/sahaba/import', requireOwner, async (req, res) => {
    const db = await ensureSahabaCollectionLoaded();
    const format = req.body?.format === 'csv' ? 'csv' : 'json';
    const autoApprove = req.body?.autoApprove === true;
    const autoPublish = req.body?.autoPublish === true;

    let rawRecords: Record<string, unknown>[] = [];
    if (format === 'csv') {
      const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
      if (!csvText.trim()) {
        return res.status(400).json({ error: 'محتوى CSV فارغ.' });
      }
      rawRecords = parseCsvRows(csvText);
    } else {
      if (Array.isArray(req.body?.records)) {
        rawRecords = req.body.records;
      } else if (typeof req.body?.jsonText === 'string') {
        try {
          const parsed = JSON.parse(req.body.jsonText);
          rawRecords = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
        } catch {
          return res.status(400).json({ error: 'صيغة JSON غير صالحة.' });
        }
      }
    }

    if (!rawRecords.length) {
      return res.status(400).json({ error: 'لم يتم العثور على سجلات صالحة للاستيراد.' });
    }
    if (rawRecords.length > 500) {
      return res.status(400).json({ error: 'الحد الأقصى للاستيراد في الدفعة الواحدة هو ٥٠٠ سجل.' });
    }

    const imported: string[] = [];
    const skippedDuplicates: Array<{ name: string; matchedWith: string; reason: string }> = [];
    const invalidRows: number[] = [];

    rawRecords.forEach((row, index) => {
      const candidate = sanitizeSahabaPayload({
        ...row,
        approved: typeof row.approved === 'boolean' ? row.approved : autoApprove,
        published: typeof row.published === 'boolean' ? row.published : autoPublish
      });
      if (!candidate) {
        invalidRows.push(index + 1);
        return;
      }
      const dup = detectDuplicateCompanion(candidate, db.items);
      if (dup) {
        skippedDuplicates.push({
          name: candidate.shortName,
          matchedWith: dup.existingName,
          reason: dup.reason
        });
        return;
      }
      if (db.items.some((s) => s.id === candidate.id)) {
        candidate.id = `${candidate.id}-${index}`;
      }
      db.items.push(candidate);
      imported.push(candidate.shortName);
    });

    if (imported.length > 0) {
      db.updatedAt = new Date().toISOString();
      atomicWriteJson(SAHABA_DB_FILE, db);
    }

    return res.json({
      importedCount: imported.length,
      importedNames: imported.slice(0, 30),
      skippedDuplicates,
      invalidRows,
      totalInDatabase: db.items.length
    });
  });

  return router;
}
