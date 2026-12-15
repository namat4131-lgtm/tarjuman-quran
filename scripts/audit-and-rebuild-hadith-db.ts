import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  getEnrichedNarratorsMap,
  isGhostNarratorToken,
  sanitizePersistedRecordMonotonic
} from '../src/server/hadithIsnadEngine';
import { getEngineBookSourcesMeta } from '../src/server/hadithRoutes';
import type {
  HadithAttributeTag,
  IndexedHadithIsnadRecord,
  PrimaryHadithGrade
} from '../src/data/hadithEncyclopediaTypes';

const ISNAD_DIR = path.resolve(process.cwd(), 'data', 'hadith-isnad');

function readGzJson<T>(filePath: string): T {
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(filePath)).toString('utf8')) as T;
}

function writeGzJson(filePath: string, data: unknown) {
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(data), 'utf8'), { level: 9 });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, gz);
  fs.renameSync(tmp, filePath);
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

const KINSHIP_GHOST_RE = /^(?:أبيه|ابيه|أبيها|ابيها|جده|جدها|أمه|امه|أمها|امها|عمه|عمها|عمته|خاله|خالته|أخيه|اخيه)$/u;

function countNodesStats(records: IndexedHadithIsnadRecord[]) {
  let totalNodes = 0;
  let linkedNodes = 0;
  let unknownNodes = 0;
  let ghostNodes = 0;
  let saalNodes = 0;
  let kinshipResolvedNodes = 0;
  let unresolvedRefNodes = 0;
  let ambiguousNodes = 0;

  for (const r of records) {
    for (const rt of r.routes || []) {
      for (const nd of rt.nodes || []) {
        if (nd.roleKind === 'prophet' || nd.roleKind === 'collector') continue;
        totalNodes++;
        const clean = (nd.name || '').replace(/[\u064B-\u065F\u0670]/g, '').trim();
        if (clean === 'سأل' || clean === 'سال' || /^سأل\b|^سأله\b|^سألت\b/.test(clean)) {
          saalNodes++;
        }
        if (isGhostNarratorToken(clean) || KINSHIP_GHOST_RE.test(clean)) {
          ghostNodes++;
        }
        if (nd.matchedNarratorId) {
          linkedNodes++;
          if (nd.resolutionStatus === 'kinship-resolved') kinshipResolvedNodes++;
        } else if (nd.resolutionStatus === 'unresolved-reference') {
          unresolvedRefNodes++;
        } else if (nd.resolutionStatus === 'ambiguous') {
          ambiguousNodes++;
        } else {
          unknownNodes++;
        }
      }
    }
  }
  return {
    totalNodes,
    linkedNodes,
    unknownNodes,
    ghostNodes,
    saalNodes,
    kinshipResolvedNodes,
    unresolvedRefNodes,
    ambiguousNodes
  };
}

async function main() {
  const t0 = performance.now();
  const sources = getEngineBookSourcesMeta();
  const sourceById = new Map(sources.map((s) => [s.bookId, s]));
  const narratorsMap = getEnrichedNarratorsMap();
  const allCanonical = Object.values(narratorsMap).filter((n) => n.id !== 'prophet-muhammad');

  const femaleCanonical = allCanonical.filter((n) => n.gender === 'female');
  const femaleSahabiyat = femaleCanonical.filter((n) => n.tabaqah === 'sahabi');

  // Narrator biography completeness stats
  let narratorsWithFullBio = 0;
  let narratorsWithJarh = 0;
  let narratorsWithDeathYear = 0;
  let narratorsWithSources = 0;
  for (const n of allCanonical) {
    const hasJarh = Array.isArray(n.jarhWaTadil) && n.jarhWaTadil.length > 0;
    const hasDeath = Boolean(n.deathYear && !n.deathYear.includes('لم تتوفر'));
    const hasSrc = Array.isArray(n.biographySources) && n.biographySources.length > 0;
    if (hasJarh) narratorsWithJarh++;
    if (hasDeath) narratorsWithDeathYear++;
    if (hasSrc) narratorsWithSources++;
    if (hasJarh && hasSrc && n.fullName && n.tabaqahLabel) narratorsWithFullBio++;
  }

  const beforeNodes = {
    totalNodes: 0,
    linkedNodes: 0,
    unknownNodes: 0,
    ghostNodes: 0,
    saalNodes: 0
  };
  const afterNodes = {
    totalNodes: 0,
    linkedNodes: 0,
    unknownNodes: 0,
    ghostNodes: 0,
    saalNodes: 0,
    kinshipResolvedNodes: 0,
    unresolvedRefNodes: 0,
    ambiguousNodes: 0
  };

  const primaryGrades: Record<PrimaryHadithGrade, number> = {
    sahih: 0,
    hasan: 0,
    daif: 0,
    'daif-jiddan': 0,
    mawdu: 0,
    unverified: 0
  };

  const attributes: Record<HadithAttributeTag, number> = {
    munkar: 0,
    shadh: 0,
    malul: 0,
    disputed: 0,
    mursal: 0,
    mauquf: 0,
    maqtu: 0,
    muallaq: 0,
    mutawatir: 0,
    'agreed-upon': 0
  };

  const reconciliation = {
    totalUniqueRecords: 0,
    gradedMarfu: 0,
    ungradedMarfu: 0,
    mauquf: 0,
    maqtu: 0,
    undetermined: 0,
    isBalanced: false
  };

  let completeIsnadCount = 0;
  let incompleteIsnadCount = 0;
  let insufficientDataCount = 0;
  let totalVerifiedRoutes = 0;

  let totalSahihHadiths = 0;
  let completeSahihCount = 0;
  let incompleteSahihCount = 0;
  let insufficientSahihCount = 0;
  let totalSahihRoutes = 0;

  const summaryBooks: Record<string, any> = {};
  const compactIndexEntries: any[] = [];

  for (const src of sources) {
    const filePath = path.join(ISNAD_DIR, `book-${src.bookId}.json.gz`);
    if (!fs.existsSync(filePath)) continue;

    const bookData = readGzJson<PersistedBookFile>(filePath);
    const oldRecords = Object.values(bookData.recordsByIdInBook || {});
    const bStats = countNodesStats(oldRecords);
    beforeNodes.totalNodes += bStats.totalNodes;
    beforeNodes.linkedNodes += bStats.linkedNodes;
    beforeNodes.unknownNodes += bStats.unknownNodes;
    beforeNodes.ghostNodes += bStats.ghostNodes;
    beforeNodes.saalNodes += bStats.saalNodes;

    let bookComplete = 0;
    let bookIncomplete = 0;
    let bookInsufficient = 0;
    let bookRoutes = 0;
    let bookFemale = 0;
    let bookGraded = 0;
    let bookUngraded = 0;
    const bookGradeCounts: Record<PrimaryHadithGrade, number> = {
      sahih: 0,
      hasan: 0,
      daif: 0,
      'daif-jiddan': 0,
      mawdu: 0,
      unverified: 0
    };
    const bookAttrRecon = {
      gradedMarfu: 0,
      ungradedMarfu: 0,
      mauquf: 0,
      maqtu: 0,
      undetermined: 0
    };

    const newRecordsMap: Record<string, IndexedHadithIsnadRecord> = {};
    const newRecordsList: IndexedHadithIsnadRecord[] = [];

    for (const [k, rec] of Object.entries(bookData.recordsByIdInBook || {})) {
      const refined = sanitizePersistedRecordMonotonic(rec, src);
      newRecordsMap[k] = refined;
      newRecordsList.push(refined);

      if (refined.status === 'complete') bookComplete++;
      else if (refined.status === 'incomplete') bookIncomplete++;
      else bookInsufficient++;

      bookRoutes += refined.routesCount || 0;
      if (refined.hasFemaleNarrator) bookFemale++;

      const pg: PrimaryHadithGrade = refined.primaryGrade || 'unverified';
      bookGradeCounts[pg] = (bookGradeCounts[pg] || 0) + 1;
      primaryGrades[pg] = (primaryGrades[pg] || 0) + 1;

      const isGraded = pg !== 'unverified';
      if (isGraded) bookGraded++;
      else bookUngraded++;

      for (const a of refined.attributes || []) {
        if (a in attributes) {
          attributes[a] += 1;
        }
      }

      // Strictly mutually exclusive reconciliation bucket (sum === totalUniqueRecords)
      reconciliation.totalUniqueRecords++;
      const ak = refined.attributionKind || 'undetermined';
      if (ak === 'mauquf') {
        reconciliation.mauquf++;
        bookAttrRecon.mauquf++;
      } else if (ak === 'maqtu') {
        reconciliation.maqtu++;
        bookAttrRecon.maqtu++;
      } else if (ak === 'marfu') {
        if (isGraded) {
          reconciliation.gradedMarfu++;
          bookAttrRecon.gradedMarfu++;
        } else {
          reconciliation.ungradedMarfu++;
          bookAttrRecon.ungradedMarfu++;
        }
      } else {
        reconciliation.undetermined++;
        bookAttrRecon.undetermined++;
      }

      // Build compact encyclopedia index entry
      compactIndexEntries.push({
        b: refined.bookId,
        bt: src.bookTitleAr,
        n: refined.idInBook,
        c: refined.chapterId || 0,
        g: pg,
        gl: refined.primaryGradeLabelAr || '',
        st: refined.status,
        rc: refined.routesCount || 0,
        ex: refined.excerpt || '',
        ct: refined.chapterTitleAr || '',
        ...(refined.companionNameAr ? { cm: refined.companionNameAr } : {}),
        ...(refined.companionId ? { ci: refined.companionId } : {}),
        mn: refined.matchedNarratorIds || [],
        a: refined.attributes || [],
        ...(refined.hasFemaleNarrator ? { f: 1 } : {}),
        ...(refined.hasDisagreement ? { d: 1 } : {}),
        ...(refined.scholarRulings?.[0]?.scholar
          ? { ss: `${refined.scholarRulings[0].scholar}: ${refined.scholarRulings[0].rulingAr}` }
          : {}),
        ...(refined.attributionKind ? { ak: refined.attributionKind } : {})
      });
    }

    const aStats = countNodesStats(newRecordsList);
    afterNodes.totalNodes += aStats.totalNodes;
    afterNodes.linkedNodes += aStats.linkedNodes;
    afterNodes.unknownNodes += aStats.unknownNodes;
    afterNodes.ghostNodes += aStats.ghostNodes;
    afterNodes.saalNodes += aStats.saalNodes;
    afterNodes.kinshipResolvedNodes += aStats.kinshipResolvedNodes;
    afterNodes.unresolvedRefNodes += aStats.unresolvedRefNodes;
    afterNodes.ambiguousNodes += aStats.ambiguousNodes;

    bookData.recordsByIdInBook = newRecordsMap;
    bookData.completeCount = bookComplete;
    bookData.incompleteCount = bookIncomplete;
    bookData.insufficientCount = bookInsufficient;
    bookData.totalRoutes = bookRoutes;
    bookData.femaleLinkedHadiths = bookFemale;
    bookData.lastUpdatedAt = new Date().toISOString();
    writeGzJson(filePath, bookData);

    completeIsnadCount += bookComplete;
    incompleteIsnadCount += bookIncomplete;
    insufficientDataCount += bookInsufficient;
    totalVerifiedRoutes += bookRoutes;

    if (src.bookId === 'bukhari' || src.bookId === 'muslim') {
      totalSahihHadiths += newRecordsList.length;
      completeSahihCount += bookComplete;
      incompleteSahihCount += bookIncomplete;
      insufficientSahihCount += bookInsufficient;
      totalSahihRoutes += bookRoutes;
    }

    summaryBooks[src.bookId] = {
      total: newRecordsList.length,
      graded: bookGraded,
      ungraded: bookUngraded,
      grades: bookGradeCounts,
      attribution: bookAttrRecon
    };

    console.log(
      `[Audit] ${src.bookId.padEnd(18)} total=${newRecordsList.length} | graded=${bookGraded} ungraded=${bookUngraded} | ghosts:${bStats.ghostNodes}->${aStats.ghostNodes} | unknown:${bStats.unknownNodes}->${aStats.unknownNodes} | mauquf=${bookAttrRecon.mauquf} maqtu=${bookAttrRecon.maqtu}`
    );
  }

  reconciliation.isBalanced =
    reconciliation.gradedMarfu +
      reconciliation.ungradedMarfu +
      reconciliation.mauquf +
      reconciliation.maqtu +
      reconciliation.undetermined ===
    reconciliation.totalUniqueRecords;

  const totalHadiths = reconciliation.totalUniqueRecords;
  const totalGraded = totalHadiths - primaryGrades.unverified;
  const round2 = (num: number, den: number) =>
    den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0;

  const updatedSummary = {
    ok: true,
    updatedAt: new Date().toISOString(),
    verificationRound: 3,
    overall: {
      totalHadithsInDatabase: totalHadiths,
      processedHadiths: totalHadiths,
      completeIsnadCount,
      incompleteIsnadCount,
      insufficientDataCount,
      totalVerifiedRoutes,
      completionPercent: round2(completeIsnadCount, totalHadiths),
      auditedPercent: 100,
      allScanned: true,
      gradedHadiths: totalGraded,
      ungradedHadiths: primaryGrades.unverified,
      gradedPercent: round2(totalGraded, totalHadiths)
    },
    sahihScope: {
      totalSahihHadiths,
      processedSahihHadiths: totalSahihHadiths,
      completeSahihCount,
      incompleteSahihCount,
      insufficientSahihCount,
      totalSahihRoutes,
      completionPercent: round2(completeSahihCount, totalSahihHadiths),
      auditedPercent: 100,
      allSahihScanned: true
    },
    gradeBreakdown: {
      primaryGrades,
      attributes,
      totalUniqueHadiths: totalHadiths
    },
    attributionReconciliation: reconciliation,
    books: summaryBooks,
    narratorsSummary: {
      totalCanonicalNarrators: allCanonical.length,
      narratorsWithFullBio,
      maleNarratorsCount: allCanonical.length - femaleCanonical.length,
      femaleNarratorsCount: femaleCanonical.length,
      femaleSahabiyatCount: femaleSahabiyat.length,
      femaleTabiiyatAndLaterCount: femaleCanonical.length - femaleSahabiyat.length,
      linkedNodes: afterNodes.linkedNodes
    }
  };

  fs.writeFileSync(
    path.join(ISNAD_DIR, 'summary.json'),
    JSON.stringify(updatedSummary, null, 2),
    'utf8'
  );
  const shardsDir = path.join(ISNAD_DIR, 'shards');
  if (!fs.existsSync(shardsDir)) fs.mkdirSync(shardsDir, { recursive: true });
  const byBookEntries = new Map<string, any[]>();
  for (const entry of compactIndexEntries) {
    const bid = String(entry.b || 'unknown');
    let list = byBookEntries.get(bid);
    if (!list) {
      list = [];
      byBookEntries.set(bid, list);
    }
    list.push(entry);
  }
  for (const [bookId, list] of byBookEntries.entries()) {
    if (!/^[a-z0-9-]+$/i.test(bookId)) continue;
    writeGzJson(path.join(shardsDir, `book-index-${bookId}.json.gz`), list);
  }

  const report = {
    elapsedSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    totalHadiths,
    totalGraded,
    totalUngraded: primaryGrades.unverified,
    primaryGrades,
    attributes,
    reconciliation,
    beforeNodes,
    afterNodes,
    narrators: {
      totalCanonicalNarrators: allCanonical.length,
      narratorsWithFullBio,
      narratorsWithJarh,
      narratorsWithDeathYear,
      narratorsWithSources
    },
    books: summaryBooks
  };

  fs.writeFileSync(
    path.join(ISNAD_DIR, 'audit-round3-report.json'),
    JSON.stringify(report, null, 2),
    'utf8'
  );

  console.log('\n=== AUDIT ROUND 3 COMPLETE ===');
  console.log(JSON.stringify({
    elapsedSec: report.elapsedSec,
    totalHadiths: report.totalHadiths,
    totalGraded: report.totalGraded,
    totalUngraded: report.totalUngraded,
    reconciliation: report.reconciliation,
    beforeNodes: report.beforeNodes,
    afterNodes: report.afterNodes,
    narrators: report.narrators
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
