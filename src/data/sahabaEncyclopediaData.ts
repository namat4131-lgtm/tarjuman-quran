import type { SahabaRecord } from './sahabaEncyclopediaTypes.ts';
import { SAHABA_BATCH_1 } from './sahabaEncyclopediaBatch1.ts';
import { SAHABA_BATCH_2 } from './sahabaEncyclopediaBatch2.ts';
import { SAHABA_BATCH_3 } from './sahabaEncyclopediaBatch3.ts';
import { SAHABA_BATCH_4 } from './sahabaEncyclopediaBatch4.ts';

export * from './sahabaEncyclopediaTypes.ts';

const MERGED_RAW: SahabaRecord[] = [
  ...SAHABA_BATCH_1,
  ...SAHABA_BATCH_2,
  ...SAHABA_BATCH_3,
  ...SAHABA_BATCH_4
];

const seenIds = new Set<string>();
export const SAHABA_SEED_DATA: SahabaRecord[] = MERGED_RAW.filter((item) => {
  if (!item.id || seenIds.has(item.id)) return false;
  seenIds.add(item.id);
  return true;
});
