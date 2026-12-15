import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type {
  IndexedHadithIsnadRecord,
  IndexedScholarRuling,
  PrimaryHadithGrade
} from '../src/data/hadithEncyclopediaTypes.ts';

interface PatchScholarRuling {
  scholar: string;
  rulingAr: string;
  rawGrade?: string;
  source: string;
}

interface PatchRecord {
  bookId: string;
  idInBook: number;
  applyOnlyIfPrimaryGrade?: string;
  primaryGrade: PrimaryHadithGrade;
  primaryGradeLabelAr: string;
  scholarRulings: PatchScholarRuling[];
  gradeReasonAr: string;
  _albaniMatch?: {
    rawGrade?: string;
    grade?: string;
  };
}

interface PatchFile {
  generated?: string;
  method?: string;
  count: number;
  records: PatchRecord[];
}

interface PersistedBookFile {
  bookId: string;
  bookTitleAr: string;
  isSahihain: boolean;
  totalHadiths: number;
  processedCount: number;
  completeCount: number;
  incompleteCount: number;
  insufficientCount: number;
  totalRoutes: number;
  femaleLinkedHadiths: number;
  completedBook: boolean;
  lastUpdatedAt: string;
  recordsByIdInBook: Record<string, IndexedHadithIsnadRecord>;
}

const VALID_GRADES = new Set<PrimaryHadithGrade>([
  'sahih',
  'hasan',
  'daif',
  'daif-jiddan',
  'mawdu'
]);

const PATCH_PATH = path.resolve(process.cwd(), 'data', 'patch-grade-round3.json');
const ISNAD_DIR = path.resolve(process.cwd(), 'data', 'hadith-isnad');

function readGzJson<T>(filePath: string): T {
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(filePath)).toString('utf8')) as T;
}

function writeGzJsonAtomic(filePath: string, data: unknown): void {
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(data), 'utf8'), { level: 1 });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, gz);
  fs.renameSync(tmp, filePath);
}

function main() {
  if (!fs.existsSync(PATCH_PATH)) {
    throw new Error(`Patch file not found: ${PATCH_PATH}`);
  }

  const patch = JSON.parse(fs.readFileSync(PATCH_PATH, 'utf8')) as PatchFile;
  if (!Array.isArray(patch.records) || patch.records.length !== patch.count) {
    throw new Error(
      `Patch count mismatch: declared=${patch.count}, actual=${patch.records?.length}`
    );
  }

  const seenKeys = new Set<string>();
  const byBook = new Map<string, PatchRecord[]>();

  for (const rec of patch.records) {
    const key = `${rec.bookId}:${rec.idInBook}`;
    if (seenKeys.has(key)) {
      throw new Error(`Duplicate patch entry: ${key}`);
    }
    seenKeys.add(key);

    if (!VALID_GRADES.has(rec.primaryGrade)) {
      throw new Error(`Invalid primaryGrade for ${key}: ${rec.primaryGrade}`);
    }
    if (rec.applyOnlyIfPrimaryGrade && rec.applyOnlyIfPrimaryGrade !== 'unverified') {
      throw new Error(`Unexpected applyOnlyIfPrimaryGrade for ${key}: ${rec.applyOnlyIfPrimaryGrade}`);
    }
    if (!Array.isArray(rec.scholarRulings) || rec.scholarRulings.length === 0) {
      throw new Error(`Missing scholarRulings for ${key}`);
    }

    const list = byBook.get(rec.bookId) || [];
    list.push(rec);
    byBook.set(rec.bookId, list);
  }

  let totalApplied = 0;
  let totalSkippedAlreadyGraded = 0;
  let totalMissing = 0;

  for (const [bookId, records] of byBook.entries()) {
    const filePath = path.join(ISNAD_DIR, `book-${bookId}.json.gz`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Book file missing: ${filePath}`);
    }

    const bookData = readGzJson<PersistedBookFile>(filePath);
    let applied = 0;
    const skippedAlreadyGraded: Array<{ idInBook: number; existingGrade: string }> = [];
    const missing: number[] = [];

    for (const pr of records) {
      const idKey = String(pr.idInBook);
      const existing = bookData.recordsByIdInBook[idKey];
      if (!existing) {
        missing.push(pr.idInBook);
        totalMissing++;
        continue;
      }

      const currentGrade = existing.primaryGrade || 'unverified';
      if (currentGrade !== 'unverified') {
        skippedAlreadyGraded.push({ idInBook: pr.idInBook, existingGrade: currentGrade });
        totalSkippedAlreadyGraded++;
        continue;
      }

      const rulings: IndexedScholarRuling[] = pr.scholarRulings.map((sr) => ({
        scholar: sr.scholar,
        rulingAr: sr.rulingAr,
        rawGrade:
          sr.rawGrade ||
          (sr.scholar.includes('الألباني') && pr._albaniMatch?.rawGrade
            ? pr._albaniMatch.rawGrade
            : pr.primaryGrade),
        source: sr.source
      }));

      bookData.recordsByIdInBook[idKey] = {
        ...existing,
        primaryGrade: pr.primaryGrade,
        primaryGradeLabelAr: pr.primaryGradeLabelAr,
        scholarRulings: rulings,
        gradeReasonAr: pr.gradeReasonAr
      };
      applied++;
      totalApplied++;
    }

    bookData.lastUpdatedAt = new Date().toISOString();
    writeGzJsonAtomic(filePath, bookData);

    console.log(
      JSON.stringify({
        bookId,
        patchEntries: records.length,
        applied,
        skippedAlreadyGraded,
        missing
      })
    );
  }

  console.log(
    JSON.stringify({
      patchTotal: patch.records.length,
      totalApplied,
      totalSkippedAlreadyGraded,
      totalMissing
    })
  );

  if (totalMissing > 0) {
    throw new Error(`Blocked: ${totalMissing} patch entries did not match any record.`);
  }
}

main();
