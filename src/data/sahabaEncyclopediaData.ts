import type { SahabaRecord } from './sahabaEncyclopediaTypes.ts';
import { SAHABA_BATCH_1 } from './sahabaEncyclopediaBatch1.ts';
import { SAHABA_BATCH_2 } from './sahabaEncyclopediaBatch2.ts';
import { SAHABA_BATCH_3 } from './sahabaEncyclopediaBatch3.ts';
import { SAHABA_BATCH_4 } from './sahabaEncyclopediaBatch4.ts';
import { SAHABA_BATCH_5 } from './sahabaEncyclopediaBatch5.ts';

export * from './sahabaEncyclopediaTypes.ts';

function normalizeSahabaGuardName(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

const EXISTING_RAW: SahabaRecord[] = [
  ...SAHABA_BATCH_1,
  ...SAHABA_BATCH_2,
  ...SAHABA_BATCH_3,
  ...SAHABA_BATCH_4
];

const seenIds = new Set<string>();
const seenNames = new Set<string>();
const mergedSeed: SahabaRecord[] = [];

// 1. Preserve all pre-existing biographies untouched
for (const item of EXISTING_RAW) {
  if (!item.id || seenIds.has(item.id)) continue;
  seenIds.add(item.id);
  const fn = normalizeSahabaGuardName(item.fullName);
  const sn = normalizeSahabaGuardName(item.shortName);
  if (fn) seenNames.add(fn);
  if (sn) seenNames.add(sn);
  mergedSeed.push(item);
}

// 2. Append SAHABA_BATCH_5 through duplicate guard (id + normalized fullName/shortName)
let batch5SkippedCount = 0;
let batch5AddedCount = 0;
for (const item of SAHABA_BATCH_5) {
  const fn = normalizeSahabaGuardName(item.fullName);
  const sn = normalizeSahabaGuardName(item.shortName);
  if (
    !item.id ||
    seenIds.has(item.id) ||
    (fn && seenNames.has(fn)) ||
    (sn && seenNames.has(sn))
  ) {
    batch5SkippedCount++;
    continue;
  }
  seenIds.add(item.id);
  if (fn) seenNames.add(fn);
  if (sn) seenNames.add(sn);
  mergedSeed.push(item);
  batch5AddedCount++;
}

export const SAHABA_BATCH_5_MERGE_STATS = {
  addedCount: batch5AddedCount,
  skippedCount: batch5SkippedCount
};

export const SAHABA_SEED_DATA: SahabaRecord[] = mergedSeed;
