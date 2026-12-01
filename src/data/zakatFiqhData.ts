export type FiqhMadhhabId = 'hanafi' | 'maliki' | 'shafii' | 'hanbali';

export type ZakatCategoryId =
  | 'cash'
  | 'gold_silver'
  | 'trade'
  | 'shares'
  | 'crops'
  | 'livestock';

export type CurrencyCode = 'SAR' | 'USD' | 'EGP' | 'IQD';

export interface MadhhabMetadata {
  id: FiqhMadhhabId;
  nameAr: string;
  imamNameAr: string;
  summaryAr: string;
  primaryReferencesAr: string[];
}

export const FIQH_MADHHABS: Record<FiqhMadhhabId, MadhhabMetadata> = {
  hanafi: {
    id: 'hanafi',
    nameAr: 'المذهب الحنفي',
    imamNameAr: 'الإمام أبو حنيفة النعمان رحمه الله (٨٠ - ١٥٠ هـ)',
    summaryAr:
      'يوجب الزكاة في حلي النساء مطلقاً إذا بلغ النصاب، ويوجب العشر في قليل الخارج من الأرض وكثيره دون اشتراط نصاب الخمسة أوسق عند الإمام، ويخصم الديون المطالَب بها من الأموال الزكوية.',
    primaryReferencesAr: [
      'بدائع الصنائع في ترتيب الشرائع للكاساني',
      'الهداية في شرح بداية المبتدي للمرغيناني',
      'رد المحتار على الدر المختار لابن عابدين'
    ]
  },
  maliki: {
    id: 'maliki',
    nameAr: 'المذهب المالكي',
    imamNameAr: 'الإمام مالك بن أنس رحمه الله (٩٣ - ١٧٩ هـ)',
    summaryAr:
      'لا يوجب الزكاة في الحلي المباح المعد للزينة، ويضم الذهب إلى الفضة لتكميل النصاب، ويفصل في التجارة بين التاجر المدير والمحتكر، ويوجب الزكاة في الأنعام السائمة والمعلوفة على السواء.',
    primaryReferencesAr: [
      'المدونة الكبرى للإمام مالك رواية سحنون',
      'الشرح الكبير للدردير وحاشية الدسوقي',
      'بداية المجتهد ونهاية المقتصد لابن رشد'
    ]
  },
  shafii: {
    id: 'shafii',
    nameAr: 'المذهب الشافعي',
    imamNameAr: 'الإمام محمد بن إدريس الشافعي رحمه الله (١٥٠ - ٢٠٤ هـ)',
    summaryAr:
      'لا يوجب الزكاة في الحلي المباح، ولا يضم الذهب إلى الفضة لتكميل النصاب لاختلاف الجنس، وفي الجديد الأظهر أن الدين لا يمنع وجوب الزكاة في المال الحاضر، ويشترط السوم في الأنعام ونصاب ٥ أوسق في المقتات المدخر.',
    primaryReferencesAr: [
      'الأم للإمام الشافعي',
      'المجموع شرح المهذب للإمام النووي',
      'مغني المحتاج إلى معرفة معاني ألفاظ المنهاج للخطيب الشربيني'
    ]
  },
  hanbali: {
    id: 'hanbali',
    nameAr: 'المذهب الحنبلي',
    imamNameAr: 'الإمام أحمد بن حنبل رحمه الله (١٦٤ - ٢٤١ هـ)',
    summaryAr:
      'لا يوجب الزكاة في الحلي المباح المعد للاستعمال، ويخصم الدين من المال الزكوي، ويشترط نصاب ٥ أوسق (٦٥٣ كجم) في كل مكيل مدخر من الحبوب والثمار، ويشترط السوم أكثر الحول في الأنعام.',
    primaryReferencesAr: [
      'المغني لابن قدامة المقدسي',
      'كشاف القناع عن متن الإقناع للبهوتي',
      'الإنصاف في معرفة الراجح من الخلاف للمرداوي'
    ]
  }
};

export interface ZakatCategoryMeta {
  id: ZakatCategoryId;
  titleAr: string;
  subtitleAr: string;
  quranSunnahEvidenceAr: string[];
}

export const ZAKAT_CATEGORIES: ZakatCategoryMeta[] = [
  {
    id: 'cash',
    titleAr: 'زكاة النقود والمدخرات',
    subtitleAr: 'الأوراق النقدية، الحسابات البنكية، الودائع، والديون المرجوة الأداء',
    quranSunnahEvidenceAr: [
      'قال الله تعالى: ﴿خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِمْ بِهَا﴾ [التوبة: ١٠٣].',
      'حديث ابن عمر وعلي رضي الله عنهم مرفوعاً: «هاتوا ربع العشور، من كل أربعين درهماً درهم، وليس عليكم شيء حتى تتم مائتي درهم» (رواه أبو داود والترمذي).'
    ]
  },
  {
    id: 'gold_silver',
    titleAr: 'زكاة الذهب والفضة',
    subtitleAr: 'السبائك، العملات الذهبية والفضية، وحلي النساء حسب تفصيل المذاهب',
    quranSunnahEvidenceAr: [
      'قال الله تعالى: ﴿وَالَّذِينَ يَكْنِزُونَ الذَّهَبَ وَالْفِضَّةَ وَلَا يُنْفِقُونَهَا فِي سَبِيلِ اللَّهِ فَبَشِّرْهُمْ بِعَذَابٍ أَلِيمٍ﴾ [التوبة: ٣٤].',
      'حديث علي رضي الله عنه عن النبي ﷺ: «وليس عليك شيء - يعني في الذهب - حتى يكون لك عشرون ديناراً، فإذا كانت لك عشرون ديناراً وحال عليها الحول ففيها نصف دينار» (رواه أبو داود وصححه الألباني).'
    ]
  },
  {
    id: 'trade',
    titleAr: 'زكاة عروض التجارة',
    subtitleAr: 'البضائع والسلع والمنتجات المعدة للبيع والتكسب التجاري',
    quranSunnahEvidenceAr: [
      'قال الله تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا أَنْفِقُوا مِنْ طَيِّبَاتِ مَا كَسَبْتُمْ﴾ [البقرة: ٢٦٧]، قال مجاهد وأهل العلم: نزلت في التجارة.',
      'حديث سمرة بن جندب رضي الله عنه قال: «أما بعد، فإن رسول الله ﷺ كان يأمرنا أن نخرج الصدقة من الذي نعد للبيع» (رواه أبو داود).'
    ]
  },
  {
    id: 'shares',
    titleAr: 'زكاة الأسهم والاستثمارات',
    subtitleAr: 'أسهم المضاربة والمتاجرة، وأسهم الاستثمار طويل الأجل والعوائد',
    quranSunnahEvidenceAr: [
      'عموم قوله تعالى: ﴿وَفِي أَمْوَالِهِمْ حَقٌّ لِلسَّائِلِ وَالْمَحْرُومِ﴾ [الذاريات: ١٩].',
      'قرار مجمع الفقه الإسلامي الدولي رقم 28 (4/3) بتفصيل حكم أسهم المتاجرة (تزكى زكاة عروض التجارة ٢.٥٪ من القيمة السوقية) وأسهم الاحتفاظ للاستثمار والريع.'
    ]
  },
  {
    id: 'crops',
    titleAr: 'زكاة الزروع والثمار',
    subtitleAr: 'الحبوب والتمور والزبيب والمحاصيل الزراعية حسب نوع السقي',
    quranSunnahEvidenceAr: [
      'قال الله تعالى: ﴿كُلُوا مِنْ ثَمَرِهِ إِذَا أَثْمَرَ وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ﴾ [الأنعام: ١٤١].',
      'حديث ابن عمر رضي الله عنهما عن النبي ﷺ قال: «فيما سقت السماء والعيون أو كان عثرياً العشر، وما سُقي بالنضح نصف العشر» (صحيح البخاري).',
      'حديث أبي سعيد الخدري رضي الله عنه: «ليس فيما دون خمسة أوسق صدقة» (متفق عليه).'
    ]
  },
  {
    id: 'livestock',
    titleAr: 'زكاة الأنعام (الإبل، البقر، الغنم)',
    subtitleAr: 'الأنصبة الشرعية المقررة في الإبل والبقر والغنم وفق الفريضتين النبوية والفقهية',
    quranSunnahEvidenceAr: [
      'حديث أنس بن مالك رضي الله عنه في كتاب الصدقة الذي كتبه أبو بكر الصديق رضي الله عنه: «هذه فريضة الصدقة التي فرض رسول الله ﷺ على المسلمين...» (صحيح البخاري).',
      'حديث معاذ بن جبل رضي الله عنه حين بعثه النبي ﷺ إلى اليمن: «أمرني أن آخذ من كل ثلاثين بقرة تبيعاً أو تبيعة، ومن كل أربعين مسنة» (رواه الترمذي وأبو داود).'
    ]
  }
];

export const GOLD_NISAB_GRAMS_24K = 85;
export const SILVER_NISAB_GRAMS_PURE = 595;
export const CROPS_NISAB_KG = 653; // 5 Awsuq (~653 kg)

export interface LivestockZakatResult {
  obligatory: boolean;
  dueDescriptionAr: string;
  tierExplanationAr: string;
  madhhabRulingNoteAr: string;
}

/**
 * Computes Zakat on Camels (الإبل) according to the 4 Madhhabs & Prophetic Sunnah
 */
export function calculateCamelsZakat(
  count: number,
  isGrazingSaimah: boolean,
  madhhab: FiqhMadhhabId
): LivestockZakatResult {
  const safeCount = Math.max(0, Math.floor(count));

  if (!isGrazingSaimah && madhhab !== 'maliki') {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (لأنها معلوفة وليست سائمة)',
      tierExplanationAr: `العدد المدخل (${safeCount}) من الإبل معلوف، ويشترط ${FIQH_MADHHABS[madhhab].nameAr} أن تكون الأنعام سائمة (ترعى الكلأ المباح أكثر الحول) إلا إن أُعدّت للتجارة فتزكى زكاة عروض التجارة.`,
      madhhabRulingNoteAr:
        'ذهب الجمهور (الحنفية والشافعية والحنابلة) إلى اشتراط السَّوم في زكاة الأنعام، بينما أوجب المالكية الزكاة في السائمة والمعلوفة على السواء.'
    };
  }

  if (safeCount < 5) {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (دون النصاب الشرعي وهو ٥ من الإبل)',
      tierExplanationAr: `العدد (${safeCount}) أقل من نصاب الإبل (٥ ذود). باتفاق المذاهب الأربعة لا زكاة فيما دون خمس من الإبل.`,
      madhhabRulingNoteAr: 'نصاب الإبل المتفق عليه بين الفقهاء يبدأ من ٥ من الإبل.'
    };
  }

  let due = '';
  let tier = '';

  if (safeCount <= 9) {
    due = 'شاة واحدة (جذعة ضأن أو ثنية معز)';
    tier = 'من ٥ إلى ٩ من الإبل: شاة واحدة.';
  } else if (safeCount <= 14) {
    due = 'شاتان';
    tier = 'من ١٠ إلى ١٤ من الإبل: شاتان.';
  } else if (safeCount <= 19) {
    due = '٣ شياه';
    tier = 'من ١٥ إلى ١٩ من الإبل: ثلاث شياه.';
  } else if (safeCount <= 24) {
    due = '٤ شياه';
    tier = 'من ٢٠ إلى ٢٤ من الإبل: أربع شياه.';
  } else if (safeCount <= 35) {
    due = 'بنت مخاض (أنثى إبل أتمت سنة ودخلت في الثانية)';
    tier = 'من ٢٥ إلى ٣٥ من الإبل: بنت مخاض واحدة.';
  } else if (safeCount <= 45) {
    due = 'بنت لبون (أنثى إبل أتمت سنتين ودخلت في الثالثة)';
    tier = 'من ٣٦ إلى ٤٥ من الإبل: بنت لبون واحدة.';
  } else if (safeCount <= 60) {
    due = 'حِقَّة (أنثى إبل أتمت ثلاث سنين ودخلت في الرابعة)';
    tier = 'من ٤٦ إلى ٦٠ من الإبل: حِقَّة واحدة.';
  } else if (safeCount <= 75) {
    due = 'جَذَعة (أنثى إبل أتمت أربع سنين ودخلت في الخامسة)';
    tier = 'من ٦١ إلى ٧٥ من الإبل: جَذَعة واحدة.';
  } else if (safeCount <= 90) {
    due = 'بنتا لبون (اثنتان من بنات اللبون)';
    tier = 'من ٧٦ إلى ٩٠ من الإبل: بنتا لبون.';
  } else if (safeCount <= 120) {
    due = 'حِقَّتان (اثنتان من الحِقاق)';
    tier = 'من ٩١ إلى ١٢٠ من الإبل: حِقَّتان.';
  } else if (madhhab === 'hanafi' && safeCount <= 144) {
    // Hanafi specific ruling for 121-144 camels: restarts sheep + 2 Hiqqahs
    const extra = safeCount - 120;
    const extraSheep = Math.floor(extra / 5);
    due =
      extraSheep > 0
        ? `حِقَّتان و ${extraSheep} ${extraSheep === 1 ? 'شاة' : 'شياه'} (على المذهب الحنفي)`
        : 'حِقَّتان (على المذهب الحنفي)';
    tier =
      'في المذهب الحنفي: إذا زادت الإبل على ١٢٠ استؤنفت الفريضة شاة في كل خمس مع الحِقَّتين إلى ١٤٥ فيكون فيها حِقَّتان وبنت مخاض.';
  } else {
    // Majority (Maliki, Shafi'i, Hanbali) & >144: in every 40 Bint Labun, in every 50 Hiqqah
    let bestH = 0;
    let bestB = 0;
    let bestRemainder = safeCount;
    for (let h = Math.floor(safeCount / 50); h >= 0; h--) {
      const remAfterH = safeCount - h * 50;
      const b = Math.floor(remAfterH / 40);
      const rem = remAfterH - b * 40;
      if (rem < bestRemainder) {
        bestRemainder = rem;
        bestH = h;
        bestB = b;
        if (rem === 0) break;
      }
    }
    const parts: string[] = [];
    if (bestH > 0) {
      parts.push(
        bestH === 1
          ? 'حِقَّة واحدة'
          : bestH === 2
          ? 'حِقَّتان'
          : `${bestH} حِقاق`
      );
    }
    if (bestB > 0) {
      parts.push(
        bestB === 1
          ? 'بنت لبون واحدة'
          : bestB === 2
          ? 'بنتا لبون'
          : `${bestB} بنات لبون`
      );
    }
    due = parts.join(' و ') || '٣ بنات لبون';
    tier =
      'ما زاد على ١٢٠ من الإبل: في كل ٤٠ بنت لبون، وفي كل ٥٠ حِقَّة (حديث كتاب الصدقة في صحيح البخاري).';
  }

  return {
    obligatory: true,
    dueDescriptionAr: due,
    tierExplanationAr: tier,
    madhhabRulingNoteAr:
      madhhab === 'maliki'
        ? 'المذهب المالكي يوجب الزكاة في الإبل السائمة والمعلوفة على السواء إذا بلغت النصاب وحال عليها الحول.'
        : `وفق ${FIQH_MADHHABS[madhhab].nameAr}: تجب الزكاة في الإبل السائمة التي بلغت النصاب (${safeCount} رأساً) وحال عليها الحول.`
  };
}

/**
 * Computes Zakat on Cattle / Cows (البقر) according to the 4 Madhhabs
 */
export function calculateCattleZakat(
  count: number,
  isGrazingSaimah: boolean,
  madhhab: FiqhMadhhabId
): LivestockZakatResult {
  const safeCount = Math.max(0, Math.floor(count));

  if (!isGrazingSaimah && madhhab !== 'maliki') {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (لأنها معلوفة وليست سائمة)',
      tierExplanationAr: `العدد (${safeCount}) من البقر معلوف، ويشترط ${FIQH_MADHHABS[madhhab].nameAr} السَّوم أكثر الحول.`,
      madhhabRulingNoteAr:
        'الجمهور يشترطون السوم في البقر، بينما يوجب المالكية الزكاة في البقر السائم والمعلوف.'
    };
  }

  if (safeCount < 30) {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (دون نصاب البقر وهو ٣٠ رأساً)',
      tierExplanationAr: `العدد (${safeCount}) أقل من نصاب البقر المحدد شرعاً بـ ٣٠ بقرة.`,
      madhhabRulingNoteAr: 'نصاب البقر المتفق عليه في المذاهب الأربعة يبدأ من ٣٠ رأساً (ويشمل البقر والجاموس).'
    };
  }

  if (safeCount <= 39) {
    return {
      obligatory: true,
      dueDescriptionAr: 'تبيع أو تبيعة (عجل أتم سنة ودخل في الثانية)',
      tierExplanationAr: 'من ٣٠ إلى ٣٩ من البقر: تبيع واحد أو تبيعة.',
      madhhabRulingNoteAr: 'حديث معاذ بن جبل رضي الله عنه: «أمرني أن آخذ من كل ثلاثين بقرة تبيعاً أو تبيعة».'
    };
  }

  if (safeCount <= 59) {
    return {
      obligatory: true,
      dueDescriptionAr: 'مُسِنَّة واحدة (بقرة أتمت سنتين ودخلت في الثالثة)',
      tierExplanationAr: 'من ٤٠ إلى ٥٩ من البقر: مسنة واحدة.',
      madhhabRulingNoteAr:
        madhhab === 'hanafi' && safeCount > 40
          ? 'في قول عند الإمام أبي حنيفة يُحسَب ما زاد على الأربعين إلى الستين بحسابه، والمفتى به عند الصاحبين والجمهور أن ما بين الأربعين والتسعة والخمسين عفو لا شيء فيه سوى مسنة واحدة.'
          : 'ما بين الأربعين إلى تسع وخمسين وقص لا زكاة فيه زائدة على المسنة الواحدة.'
    };
  }

  // 60 and above: in every 30 Tabi', in every 40 Musinnah
  let bestM = 0;
  let bestT = 0;
  let bestRem = safeCount;
  for (let m = Math.floor(safeCount / 40); m >= 0; m--) {
    const remM = safeCount - m * 40;
    const t = Math.floor(remM / 30);
    const rem = remM - t * 30;
    if (rem < bestRem) {
      bestRem = rem;
      bestM = m;
      bestT = t;
      if (rem === 0) break;
    }
  }

  const parts: string[] = [];
  if (bestT > 0) {
    parts.push(
      bestT === 1 ? 'تبيع واحد' : bestT === 2 ? 'تبيعان' : `${bestT} أتبعة`
    );
  }
  if (bestM > 0) {
    parts.push(
      bestM === 1 ? 'مُسِنَّة واحدة' : bestM === 2 ? 'مُسِنَّتان' : `${bestM} مسنات`
    );
  }

  return {
    obligatory: true,
    dueDescriptionAr: parts.join(' و ') || 'تبيعان',
    tierExplanationAr: 'من ٦٠ فأكثر من البقر: في كل ٣٠ تبيع، وفي كل ٤٠ مسنة.',
    madhhabRulingNoteAr: `تم حساب فريضة البقر للعدد (${safeCount}) وفق قاعدة: في كل ثلاثين تبيع وفي كل أربعين مسنة.`
  };
}

/**
 * Computes Zakat on Sheep & Goats (الغنم: الضأن والمعز) according to the 4 Madhhabs
 */
export function calculateSheepZakat(
  count: number,
  isGrazingSaimah: boolean,
  madhhab: FiqhMadhhabId
): LivestockZakatResult {
  const safeCount = Math.max(0, Math.floor(count));

  if (!isGrazingSaimah && madhhab !== 'maliki') {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (لأنها معلوفة وليست سائمة)',
      tierExplanationAr: `العدد (${safeCount}) من الغنم معلوف، ويشترط ${FIQH_MADHHABS[madhhab].nameAr} السَّوم أكثر العام.`,
      madhhabRulingNoteAr:
        'الجمهور يشترطون السوم في الغنم، بينما يوجب المالكية الزكاة في الغنم السائمة والمعلوفة.'
    };
  }

  if (safeCount < 40) {
    return {
      obligatory: false,
      dueDescriptionAr: 'لا زكاة فيها (دون نصاب الغنم وهو ٤٠ شاة)',
      tierExplanationAr: `العدد (${safeCount}) أقل من نصاب الغنم المقدر شرعاً بـ ٤٠ شاة.`,
      madhhabRulingNoteAr: 'إجماع الفقهاء على أنه ليس فيما دون أربعين من الغنم صدقة.'
    };
  }

  if (safeCount <= 120) {
    return {
      obligatory: true,
      dueDescriptionAr: 'شاة واحدة (جذعة ضأن أتمت سنة أو ثنية معز)',
      tierExplanationAr: 'من ٤٠ إلى ١٢٠ من الغنم: شاة واحدة.',
      madhhabRulingNoteAr: 'لقوله ﷺ في كتاب الصدقة: «وفي صدقة الغنم في سائمتها إذا كانت أربعين إلى عشرين ومائة شاة».'
    };
  }

  if (safeCount <= 200) {
    return {
      obligatory: true,
      dueDescriptionAr: 'شاتان',
      tierExplanationAr: 'من ١٢١ إلى ٢٠٠ من الغنم: شاتان.',
      madhhabRulingNoteAr: 'لقوله ﷺ: «فإذا زادت على عشرين ومائة إلى مائتين شاتان».'
    };
  }

  if (safeCount <= 399) {
    return {
      obligatory: true,
      dueDescriptionAr: '٣ شياه',
      tierExplanationAr: 'من ٢٠١ إلى ٣٩٩ من الغنم: ثلاث شياه.',
      madhhabRulingNoteAr: 'لقوله ﷺ: «فإذا زادت على مائتين إلى ثلاثمائة ففيها ثلاث شياه، فإذا زادت على ثلاثمائة ففي كل مائة شاة».'
    };
  }

  const hundreds = Math.floor(safeCount / 100);
  return {
    obligatory: true,
    dueDescriptionAr: `${hundreds} شياه (شاة عن كل مائة)`,
    tierExplanationAr: `من ٤٠٠ فأكثر من الغنم: في كل مائة شاة (${safeCount} رأساً = ${hundreds} شياه).`,
    madhhabRulingNoteAr: 'باتفاق المذاهب الأربعة: إذا بلغت الغنم أربعمائة ففيها أربع شياه، ثم في كل مائة شاة.'
  };
}
