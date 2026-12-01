import {
  classifyNarratorJarhTadil,
  type IndexedIsnadRoute,
  type NarratorRecord,
  type PerNarrationTadlisItem,
  type TransmissionAuditionKind
} from '../data/hadithEncyclopediaTypes.ts';

const EXPLICIT_SIMA_RE =
  /^(?:و)?(?:حدثني|حدثنا|أخبرني|اخبرني|أخبرنا|اخبرنا|سمعت|سمع|أنه سمع|انه سمع|أنها سمعت|انها سمعت|أنبأنا|انبانا|أنبأني|انباني|ثنا|نا|أرنا|قال حدثنا|قال حدثني|قال أخبرنا|قال أخبرني|قال سمعت)$/u;

const ANANAH_RE = /^(?:و)?(?:عن|أن|ان|أنه|انه|أنها|انها|قال|قالت)$/u;

/**
 * Classifies a classical Arabic transmission formula (صيغة الأداء) into:
 * - explicit-sima (تصريح بالسماع: حدثني، حدثنا، أخبرني، أخبرنا، سمعت، أنبأنا)
 * - ananah (عنعنة أو صيغة محتملة: عن، أن، قال)
 * - unspecified
 */
export function classifyTransmissionFormula(rawPhrase?: string): {
  label: string;
  kind: TransmissionAuditionKind;
} {
  const cleaned = (rawPhrase || '')
    .replace(/[\u200E\u200F\u202A-\u202E\u061C\uFEFF]/g, ' ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return { label: 'عن', kind: 'unspecified' };
  }

  const normalized = cleaned
    .replace(/^و(?=حدث|أخبر|اخبر|أنبأ|انبأ|عن|سمع)/u, '')
    .replace(/إ|أ|آ/g, 'ا')
    .trim();

  if (EXPLICIT_SIMA_RE.test(cleaned) || EXPLICIT_SIMA_RE.test(normalized)) {
    const displayLabel = cleaned.replace(/^و(?=حدث|أخبر|أنبأ|سمع)/u, '');
    return { label: displayLabel, kind: 'explicit-sima' };
  }

  if (ANANAH_RE.test(cleaned) || ANANAH_RE.test(normalized)) {
    const displayLabel = cleaned.replace(/^وعن$/u, 'عن');
    return { label: displayLabel, kind: 'ananah' };
  }

  if (/(?:حدثن|أخبرن|اخبرن|سمعت|سمع|أنبأن|انبان)/u.test(cleaned)) {
    return { label: cleaned, kind: 'explicit-sima' };
  }

  if (/(?:^|\s)(?:عن|أن|ان)(?:\s|$)/u.test(cleaned)) {
    return { label: 'عن', kind: 'ananah' };
  }

  return { label: cleaned, kind: 'unspecified' };
}

/**
 * Extracts transmission phrase directly from an authentic Arabic Isnad string
 * for a given narrator name (works for both live parsed routes & curated chains).
 * Specifically inspects the formula FOLLOWING the narrator's name (the way that narrator
 * reports from their own teacher: e.g. «عن الزهري أخبرني عروة» -> الزهري صرّح بالسماع بأخبرني!).
 */
export function detectNarratorTransmissionFromRawIsnad(
  rawIsnad: string,
  narratorNamesToCheck: string[]
): { label: string; kind: TransmissionAuditionKind } {
  if (!rawIsnad || narratorNamesToCheck.length === 0) {
    return { label: 'عن', kind: 'unspecified' };
  }

  const stripped = rawIsnad
    .replace(/[\u200E\u200F\u202A-\u202E\u061C\uFEFF]/g, ' ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/[،,:؛."«»()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const normText = stripped
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  for (const candidate of narratorNamesToCheck) {
    const normCand = candidate
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
    if (normCand.length < 3) continue;

    const idx = normText.indexOf(normCand);
    if (idx === -1) continue;

    // Look immediately AFTER the narrator's name in classical bottom-up Isnad order
    // e.g. "حدثنا سفيان عن الزهري قال أخبرني عروة" -> after "الزهري" comes "قال أخبرني" (explicit audition!)
    const afterSlice = stripped.slice(idx + normCand.length, idx + normCand.length + 55).trim();
    const formulaMatch = afterSlice.match(
      /^(?:قال\s+|قالت\s+|أنه\s+|انه\s+)?(حدثني|حدثنا|أخبرني|اخبرني|أخبرنا|اخبرنا|سمعت|سمع|أنبأنا|انبانا|أنبأني|انباني|ثنا|نا|وعن|عن|أن|ان)(?=\s|$)/u
    );
    if (formulaMatch && formulaMatch[1]) {
      return classifyTransmissionFormula(formulaMatch[1]);
    }
  }

  return { label: 'عن', kind: 'unspecified' };
}

/**
 * Performs strictly per-narration Tadlis analysis across ALL mudallis narrators in ANY Hadith chain.
 * Rules enforced:
 * 1. Never turns a narrator's general Tadlis attribute into a blanket ruling on all their Hadiths.
 * 2. Inspects the actual transmission phrase (حدثني/أخبرني/سمعت vs عن) in THIS specific chain.
 * 3. Confirms audition when explicit; emits a calm continuity-study notice (never auto-munqati') when mu'an'an.
 * 4. Includes differing Jarh wa Ta'dil scholar quotes + Ibn Hajar Tadlis rank with documented sources.
 * 5. NEVER alters or downgrades the Hadith's grade automatically.
 */
export function analyzePerNarrationTadlis(opts: {
  bookId: string;
  routes: IndexedIsnadRoute[];
  narrators: Record<string, NarratorRecord>;
  rawIsnadFallback?: string;
}): PerNarrationTadlisItem[] {
  const { bookId, routes, narrators, rawIsnadFallback } = opts;
  const inSahihayn = bookId === 'bukhari' || bookId === 'muslim' || bookId === 'sahih-bukhari' || bookId === 'sahih-muslim';
  const findings: PerNarrationTadlisItem[] = [];
  const seenKey = new Set<string>();

  routes.forEach((route, routeIdx) => {
    const rawSeg = route.rawSegment || rawIsnadFallback || '';
    route.nodes.forEach((node) => {
      if (!node.matchedNarratorId) return;
      const rec = narrators[node.matchedNarratorId];
      if (!rec) return;

      const jt = classifyNarratorJarhTadil(rec);
      if (!jt.isMudallis) return;

      const dedupKey = `${routeIdx}:${rec.id}`;
      if (seenKey.has(dedupKey)) return;
      seenKey.add(dedupKey);

      // Determine the narrator's transmission formula from their teacher in THIS specific chain
      let phrase = node.transmissionLabel || '';
      let kind: TransmissionAuditionKind = node.auditionKind || 'unspecified';

      if (!phrase || kind === 'unspecified') {
        const detected = detectNarratorTransmissionFromRawIsnad(rawSeg, [
          node.name,
          rec.shortName,
          rec.fullName,
          ...rec.shortName.split(' ').filter((w) => w.length >= 4)
        ]);
        if (detected.kind !== 'unspecified') {
          phrase = detected.label;
          kind = detected.kind;
        } else if (node.transmissionLabel) {
          const classified = classifyTransmissionFormula(node.transmissionLabel);
          phrase = classified.label;
          kind = classified.kind;
        } else {
          phrase = 'عن';
          kind = 'ananah';
        }
      }

      const rankLabel =
        rec.tadlisInfo?.rankLabel ||
        'وُصف بالتدليس عند بعض النقاد — يُنظر في صيغة أدائه في كل رواية على حدة';
      const typeDesc =
        rec.tadlisInfo?.typeDescription ||
        'يُفرّق أئمة الحديث بين صفة الراوي العامة وبين صيغة أدائه في الرواية المعينة، ولا تُردّ روايته تلقائياً بمجرد وصفه بالتدليس.';
      const tadlisSource =
        rec.tadlisInfo?.source ||
        'تعريف أهل التقديس بمراتب الموصوفين بالتدليس لابن حجر العسقلاني';

      const isExplicit = kind === 'explicit-sima';
      let verdictSummaryAr: string;
      let isWarningNotice = false;

      if (isExplicit) {
        verdictSummaryAr = `ثبت تصريح «${rec.shortName}» بالسماع في هذا السند بصيغة «${phrase}»، وبذلك تنتفي شبهة التدليس في هذه الرواية الخاصة.`;
        isWarningNotice = false;
      } else if (inSahihayn) {
        verdictSummaryAr = `وردت رواية «${rec.shortName}» في هذا السند بصيغة «${phrase}» (عنعنة)، غير أن الحديث من أصول الصحيحين اللذين يتحرّى فيهما الشيخان ثبوت السماع واتصال الإسناد؛ ويُعرض هذا البيان لدراسة الاتصال علمياً دون الحكم بانقطاع الحديث أو تضعيفه.`;
        isWarningNotice = false;
      } else {
        verdictSummaryAr = `تنبيه لدراسة الاتصال: وردت رواية «${rec.shortName}» في هذا السند بصيغة «${phrase}» (عنعنة غير مصرحة بالسماع). لا يُحكم بانقطاع الحديث أو تضعيفه تلقائياً، وإنما يُرجع إلى الطرق والمتابعات للتحقق من تصريحه بالسماع ومرتبته في التدليس وأقوال أئمة النقد.`;
        isWarningNotice = true;
      }

      findings.push({
        narratorId: rec.id,
        narratorName: rec.shortName,
        routeIndex: routeIdx,
        transmissionPhrase: phrase,
        auditionKind: kind,
        tadlisRankLabel: rankLabel,
        tadlisTypeDescription: typeDesc,
        tadlisSource,
        scholarOpinions: rec.jarhWaTadil || [],
        inSahihayn,
        verdictSummaryAr,
        isWarningNotice
      });
    });
  });

  return findings;
}
