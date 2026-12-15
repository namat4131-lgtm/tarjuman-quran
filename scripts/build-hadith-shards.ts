import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  browseAllNarrators,
  browseEncyclopediaHadiths,
  getIsnadCoverageStatus
} from '../src/server/hadithIsnadEngine';
import { getEngineBookSourcesMeta } from '../src/server/hadithRoutes';
import type { HadithSectionFilterKey } from '../src/data/hadithEncyclopediaTypes';

const ISNAD_DIR = path.resolve(process.cwd(), 'data', 'hadith-isnad');
const SHARDS_DIR = path.join(ISNAD_DIR, 'shards');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeJson(filePath: string, data: unknown) {
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

function writeJsonGz(filePath: string, data: unknown) {
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(data), 'utf8'), { level: 9 });
  fs.writeFileSync(filePath, gz);
}

async function main() {
  const t0 = performance.now();
  ensureDir(SHARDS_DIR);

  const sources = getEngineBookSourcesMeta();
  console.log(`[Shards] Building derived shards for ${sources.length} books...`);

  // 1. Precomputed full & compact status snapshots
  const fullStatus = getIsnadCoverageStatus(sources);
  writeJsonGz(path.join(SHARDS_DIR, 'status-full.json.gz'), fullStatus);

  const compactStatus = {
    ...fullStatus,
    narratorsSummary: {
      ...fullStatus.narratorsSummary,
      allNarratorHadithCounts: {}
    }
  };
  writeJson(path.join(SHARDS_DIR, 'status-compact.json'), compactStatus);
  console.log(
    `[Shards] status-compact.json (${(
      fs.statSync(path.join(SHARDS_DIR, 'status-compact.json')).size / 1024
    ).toFixed(1)} KB), status-full.json.gz (${(
      fs.statSync(path.join(SHARDS_DIR, 'status-full.json.gz')).size / 1024
    ).toFixed(1)} KB)`
  );

  // 2. Precomputed page-1 default browse responses for every grade/attribute tab
  const grades: HadithSectionFilterKey[] = [
    'all',
    'sahih',
    'hasan',
    'daif',
    'daif-jiddan',
    'mawdu',
    'unverified',
    'mauquf',
    'maqtu',
    'malul',
    'munkar',
    'shadh',
    'disputed'
  ];
  for (const grade of grades) {
    const resp = browseEncyclopediaHadiths({
      grade,
      bookId: 'all',
      q: '',
      companion: '',
      narratorId: 'all',
      narratorGrade: 'all',
      defect: 'all',
      isnadStatus: 'all',
      femaleOnly: false,
      page: 1,
      limit: 20
    });
    writeJson(path.join(SHARDS_DIR, `browse-page1-${grade}.json`), resp);
  }
  console.log(`[Shards] Wrote ${grades.length} browse-page1-*.json shards`);

  // 3. Precomputed narrators page-1 default response
  const narratorsP1 = browseAllNarrators({
    q: '',
    tabaqah: 'all',
    gender: 'all',
    page: 1,
    limit: 36
  });
  writeJson(path.join(SHARDS_DIR, 'narrators-page1.json'), narratorsP1);
  console.log(
    `[Shards] narrators-page1.json (${(
      fs.statSync(path.join(SHARDS_DIR, 'narrators-page1.json')).size / 1024
    ).toFixed(1)} KB)`
  );

  // 4. Split or recompress per-book index shards (avoids storing duplicate monolithic encyclopedia-index.json.gz)
  const indexGzPath = path.join(ISNAD_DIR, 'encyclopedia-index.json.gz');
  let totalBookEntries = 0;
  let booksCount = 0;

  if (fs.existsSync(indexGzPath)) {
    const rawEntries = JSON.parse(zlib.gunzipSync(fs.readFileSync(indexGzPath)).toString('utf8')) as Array<{
      b?: string;
    }>;
    const byBook = new Map<string, unknown[]>();
    for (const entry of rawEntries) {
      const bid = String(entry.b || 'unknown');
      let list = byBook.get(bid);
      if (!list) {
        list = [];
        byBook.set(bid, list);
      }
      list.push(entry);
    }
    for (const [bookId, list] of byBook.entries()) {
      if (!/^[a-z0-9-]+$/i.test(bookId)) continue;
      writeJsonGz(path.join(SHARDS_DIR, `book-index-${bookId}.json.gz`), list);
      totalBookEntries += list.length;
    }
    booksCount = byBook.size;
  } else {
    const shardFiles = fs
      .readdirSync(SHARDS_DIR)
      .filter((f) => /^book-index-[a-z0-9-]+\.json\.gz$/i.test(f));
    for (const f of shardFiles) {
      const full = path.join(SHARDS_DIR, f);
      const list = JSON.parse(zlib.gunzipSync(fs.readFileSync(full)).toString('utf8')) as unknown[];
      writeJsonGz(full, list);
      totalBookEntries += Array.isArray(list) ? list.length : 0;
      booksCount++;
    }
  }

  // Manifest with integrity counts
  writeJson(path.join(SHARDS_DIR, 'manifest.json'), {
    generatedAt: new Date().toISOString(),
    totalHadiths: totalBookEntries,
    booksCount,
    grades
  });

  console.log(
    `[Shards] Split ${totalBookEntries} entries into ${booksCount} per-book shards in ${Math.round(
      performance.now() - t0
    )} ms`
  );
}

main().catch((err) => {
  console.error('[Shards] Failed:', err);
  process.exit(1);
});
