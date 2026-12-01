import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  Coins,
  Gem,
  Briefcase,
  TrendingUp,
  Sprout,
  RefreshCw,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calculator
} from 'lucide-react';
import { Theme } from '../types';
import {
  FiqhMadhhabId,
  ZakatCategoryId,
  CurrencyCode,
  FIQH_MADHHABS,
  ZAKAT_CATEGORIES,
  GOLD_NISAB_GRAMS_24K,
  SILVER_NISAB_GRAMS_PURE,
  CROPS_NISAB_KG,
  calculateCamelsZakat,
  calculateCattleZakat,
  calculateSheepZakat
} from '../data/zakatFiqhData';

interface ZakatCalculatorSectionProps {
  theme: Theme;
}

interface CurrencyMetalsData {
  symbol: string;
  nameAr: string;
  gold24: number;
  gold22: number;
  gold21: number;
  gold18: number;
  silver999: number;
}

const DEFAULT_CURRENCIES: Record<CurrencyCode, CurrencyMetalsData> = {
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
};

export const ZakatCalculatorSection: React.FC<ZakatCalculatorSectionProps> = ({
  theme
}) => {
  const isDark = theme === 'dark';

  // 1. Madhhab & Category Selection
  const [selectedMadhhab, setSelectedMadhhab] = useState<FiqhMadhhabId>('shafii');
  const [selectedCategory, setSelectedCategory] = useState<ZakatCategoryId>('cash');
  const [currency, setCurrency] = useState<CurrencyCode>('SAR');

  // 2. Gold & Silver Prices per Gram (with live fetch + manual override)
  const [gold24Price, setGold24Price] = useState<number>(
    DEFAULT_CURRENCIES.SAR.gold24
  );
  const [silverPrice, setSilverPrice] = useState<number>(
    DEFAULT_CURRENCIES.SAR.silver999
  );
  const [priceUpdatedAt, setPriceUpdatedAt] = useState<string>(() =>
    new Date().toLocaleString('ar-SA')
  );
  const [isRefreshingPrices, setIsRefreshingPrices] = useState<boolean>(false);
  const [nisabStandard, setNisabStandard] = useState<'gold' | 'silver'>('gold');

  // 3. Category 1: Cash & Savings Inputs
  const [cashOnHand, setCashOnHand] = useState<number>(45000);
  const [bankSavings, setBankSavings] = useState<number>(15000);
  const [goodReceivables, setGoodReceivables] = useState<number>(0);
  const [dueDebts, setDueDebts] = useState<number>(5000);

  // 4. Category 2: Gold & Silver Inputs
  const [gold24Grams, setGold24Grams] = useState<number>(50);
  const [gold22Grams, setGold22Grams] = useState<number>(0);
  const [gold21Grams, setGold21Grams] = useState<number>(60);
  const [gold18Grams, setGold18Grams] = useState<number>(0);
  const [womenJewelry21Grams, setWomenJewelry21Grams] = useState<number>(45);
  const [silverGrams, setSilverGrams] = useState<number>(200);

  // 5. Category 3: Trade Goods Inputs
  const [inventoryMarketValue, setInventoryMarketValue] = useState<number>(80000);
  const [businessCash, setBusinessCash] = useState<number>(20000);
  const [tradeReceivables, setTradeReceivables] = useState<number>(10000);
  const [tradePayables, setTradePayables] = useState<number>(15000);
  const [malikiTraderType, setMalikiTraderType] = useState<'mudir' | 'muhtakir'>(
    'mudir'
  );

  // 6. Category 4: Shares & Investments Inputs
  const [sharePurpose, setSharePurpose] = useState<'trading' | 'investment'>(
    'trading'
  );
  const [sharesMarketValue, setSharesMarketValue] = useState<number>(100000);
  const [annualDividendYield, setAnnualDividendYield] = useState<number>(12000);
  const [zakatableAssetsRatioPercent, setZakatableAssetsRatioPercent] =
    useState<number>(35);

  // 7. Category 5: Crops & Fruits Inputs
  const [cropWeightKg, setCropWeightKg] = useState<number>(800);
  const [cropPricePerKg, setCropPricePerKg] = useState<number>(12);
  const [irrigationType, setIrrigationType] = useState<
    'natural_10' | 'artificial_5' | 'mixed_7_5'
  >('natural_10');
  const [hanafiCropOpinion, setHanafiCropOpinion] = useState<
    'imam_abu_hanifa' | 'sahibayn'
  >('imam_abu_hanifa');

  // 8. Category 6: Livestock (An'am) Inputs
  const [livestockType, setLivestockType] = useState<
    'camels' | 'cattle' | 'sheep'
  >('sheep');
  const [livestockCount, setLivestockCount] = useState<number>(45);
  const [isGrazingSaimah, setIsGrazingSaimah] = useState<boolean>(true);

  const fetchLatestMetalsPrices = async (targetCurr: CurrencyCode = currency) => {
    setIsRefreshingPrices(true);
    try {
      const res = await fetch('/api/zakat/metals-prices');
      const data = await res.json();
      if (data && data.ok && data.currencies && data.currencies[targetCurr]) {
        const c = data.currencies[targetCurr] as CurrencyMetalsData;
        setGold24Price(c.gold24);
        setSilverPrice(c.silver999);
        setPriceUpdatedAt(
          new Date(data.updatedAt || Date.now()).toLocaleString('ar-SA')
        );
      } else {
        const fallback = DEFAULT_CURRENCIES[targetCurr];
        setGold24Price(fallback.gold24);
        setSilverPrice(fallback.silver999);
        setPriceUpdatedAt(new Date().toLocaleString('ar-SA'));
      }
    } catch {
      const fallback = DEFAULT_CURRENCIES[targetCurr];
      setGold24Price(fallback.gold24);
      setSilverPrice(fallback.silver999);
      setPriceUpdatedAt(new Date().toLocaleString('ar-SA'));
    } finally {
      setIsRefreshingPrices(false);
    }
  };

  useEffect(() => {
    fetchLatestMetalsPrices(currency);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency]);

  const currencySymbol = DEFAULT_CURRENCIES[currency].symbol;
  const goldNisabValue = Math.round(GOLD_NISAB_GRAMS_24K * gold24Price * 100) / 100;
  const silverNisabValue =
    Math.round(SILVER_NISAB_GRAMS_PURE * silverPrice * 100) / 100;
  const activeMonetaryNisab =
    nisabStandard === 'gold' ? goldNisabValue : silverNisabValue;

  const madhhabInfo = FIQH_MADHHABS[selectedMadhhab];
  const categoryInfo =
    ZAKAT_CATEGORIES.find((c) => c.id === selectedCategory) ||
    ZAKAT_CATEGORIES[0];

  // Comprehensive Fiqh-Accurate Calculation Engine across all 6 categories & 4 Madhhabs
  const calculationSummary = useMemo(() => {
    const steps: string[] = [];
    let isObligatory = false;
    let zakatAmountText = '';
    let madhhabDifferenceExplanation = '';

    // 1. CASH & SAVINGS
    if (selectedCategory === 'cash') {
      const grossCash =
        Math.max(0, cashOnHand) +
        Math.max(0, bankSavings) +
        Math.max(0, goodReceivables);
      const debt = Math.max(0, dueDebts);

      // In Shafi'i (New Opinion / Al-Azhar), debt does NOT prevent Zakat on present wealth
      const deductsDebt = selectedMadhhab !== 'shafii';
      const netZakatableCash = deductsDebt
        ? Math.max(0, grossCash - debt)
        : grossCash;

      steps.push(
        `إجمالي النقود والمدخرات والديون المرجوة: ${grossCash.toLocaleString()} ${currencySymbol}`
      );
      if (debt > 0) {
        if (deductsDebt) {
          steps.push(
            `خصم الديون الحالة الواجبة (${debt.toLocaleString()} ${currencySymbol}) وفق ${madhhabInfo.nameAr}: الصافي الزكوي = ${netZakatableCash.toLocaleString()} ${currencySymbol}`
          );
        } else {
          steps.push(
            `وفق الأظهر في الجديد عند الشافعية: الدين (${debt.toLocaleString()} ${currencySymbol}) لا يمنع وجوب الزكاة في المال الحاضر، فيُحسب الوعاء الكامل (${grossCash.toLocaleString()} ${currencySymbol})`
          );
        }
      }
      steps.push(
        `قيمة النصاب المعتمد (${nisabStandard === 'gold' ? 'نصاب الذهب ٨٥ جم عيار ٢٤' : 'نصاب الفضة ٥٩٥ جم'}): ${activeMonetaryNisab.toLocaleString()} ${currencySymbol}`
      );

      if (netZakatableCash >= activeMonetaryNisab && activeMonetaryNisab > 0) {
        isObligatory = true;
        const zakatDue = Math.round(netZakatableCash * 0.025 * 100) / 100;
        zakatAmountText = `${zakatDue.toLocaleString()} ${currencySymbol} (ربع العشر ٢.٥٪)`;
        steps.push(
          `بما أن الصافي (${netZakatableCash.toLocaleString()} ${currencySymbol}) بلغ النصاب وحال عليه الحول القمري، تجب فيه الزكاة بنسبة ٢.٥٪ = ${zakatDue.toLocaleString()} ${currencySymbol}.`
        );
      } else {
        isObligatory = false;
        zakatAmountText = `لا زكاة واجبة (لم يبلغ النصاب الشرعي البالغ ${activeMonetaryNisab.toLocaleString()} ${currencySymbol})`;
        steps.push(
          `الصافي الزكوي (${netZakatableCash.toLocaleString()} ${currencySymbol}) أقل من النصاب (${activeMonetaryNisab.toLocaleString()} ${currencySymbol}) فلا تجب فيه الزكاة.`
        );
      }

      madhhabDifferenceExplanation =
        selectedMadhhab === 'shafii'
          ? 'في المذهب الشافعي (القول الجديد الأظهر): الدَّين لا يمنع وجوب الزكاة في الأموال الحاضرة؛ لأن الزكاة تتعلق بعين المال والديون تتعلق بالذمة، خلافاً للجمهور (الحنفية والمالكية والحنابلة) الذين يخصمون الدين من النقود.'
          : `في ${madhhabInfo.nameAr}: يُخصم الدين المطالَب به من النقود والمدخرات قبل التحقق من بلوغ النصاب.`;
    }

    // 2. GOLD & SILVER
    else if (selectedCategory === 'gold_silver') {
      // Pure 24K equivalent of non-jewelry gold
      const nonJewelryPure24 =
        Math.max(0, gold24Grams) +
        Math.max(0, gold22Grams) * (22 / 24) +
        Math.max(0, gold21Grams) * (21 / 24) +
        Math.max(0, gold18Grams) * (18 / 24);

      // Women's permissible personal jewelry (21K converted to 24K)
      const jewelryPure24 = Math.max(0, womenJewelry21Grams) * (21 / 24);

      // Hanafi obligates Zakat on women's personal jewelry; Majority (Maliki, Shafi'i, Hanbali) exempts permissible personal jewelry
      const includeJewelry = selectedMadhhab === 'hanafi';
      const totalZakatableGold24 = includeJewelry
        ? nonJewelryPure24 + jewelryPure24
        : nonJewelryPure24;

      const pureSilver = Math.max(0, silverGrams);

      steps.push(
        `الذهب المدخر والسبائك (معادل عيار ٢٤ الصافي): ${nonJewelryPure24.toFixed(2)} جرام`
      );
      if (womenJewelry21Grams > 0) {
        if (includeJewelry) {
          steps.push(
            `حلي النساء الشخصي (${womenJewelry21Grams} جم عيار ٢١ = ${jewelryPure24.toFixed(2)} جم عيار ٢٤): يدخل في الوعاء الزكوي وجوباً على المذهب الحنفي.`
          );
        } else {
          steps.push(
            `حلي النساء المباح المعد للزينة (${womenJewelry21Grams} جم عيار ٢١): معفىً ولا تجب فيه الزكاة وفق ${madhhabInfo.nameAr} (مذهب الجمهور).`
          );
        }
      }

      // Combining Gold & Silver (ضم الذهب إلى الفضة لتكميل النصاب):
      // Hanafi & Maliki combine Gold and Silver to complete Nisab; Shafi'i & Hanbali (Sahih) do NOT combine them
      const combinesGoldAndSilver =
        selectedMadhhab === 'hanafi' || selectedMadhhab === 'maliki';

      const goldReachedIndependentNisab =
        totalZakatableGold24 >= GOLD_NISAB_GRAMS_24K;
      const silverReachedIndependentNisab =
        pureSilver >= SILVER_NISAB_GRAMS_PURE;

      const goldRatio = totalZakatableGold24 / GOLD_NISAB_GRAMS_24K;
      const silverRatio = pureSilver / SILVER_NISAB_GRAMS_PURE;
      const combinedReachedNisab =
        combinesGoldAndSilver && goldRatio + silverRatio >= 1;

      const goldValue = totalZakatableGold24 * gold24Price;
      const silverValue = pureSilver * silverPrice;

      let dueGoldGrams = 0;
      let dueSilverGrams = 0;
      let totalDueMoney = 0;

      if (goldReachedIndependentNisab) {
        dueGoldGrams = totalZakatableGold24 * 0.025;
        totalDueMoney += goldValue * 0.025;
      }
      if (silverReachedIndependentNisab) {
        dueSilverGrams = pureSilver * 0.025;
        totalDueMoney += silverValue * 0.025;
      }

      if (
        !goldReachedIndependentNisab &&
        !silverReachedIndependentNisab &&
        combinedReachedNisab
      ) {
        dueGoldGrams = totalZakatableGold24 * 0.025;
        dueSilverGrams = pureSilver * 0.025;
        totalDueMoney = (goldValue + silverValue) * 0.025;
        steps.push(
          `تم ضم الذهب (${totalZakatableGold24.toFixed(2)} جم) إلى الفضة (${pureSilver} جم) لتكميل النصاب وفق ${madhhabInfo.nameAr}.`
        );
      }

      if (dueGoldGrams > 0 || dueSilverGrams > 0) {
        isObligatory = true;
        const parts: string[] = [];
        if (dueGoldGrams > 0) {
          parts.push(`${dueGoldGrams.toFixed(2)} جم ذهب خالص`);
        }
        if (dueSilverGrams > 0) {
          parts.push(`${dueSilverGrams.toFixed(2)} جم فضة`);
        }
        zakatAmountText = `${Math.round(totalDueMoney * 100) / 100} ${currencySymbol} (أو عيناً: ${parts.join(' + ')})`;
        steps.push(
          `إجمالي قيمة الزكاة الواجبة (٢.٥٪ ربع العشر): ${(Math.round(totalDueMoney * 100) / 100).toLocaleString()} ${currencySymbol}`
        );
      } else {
        isObligatory = false;
        zakatAmountText =
          'لا زكاة واجبة (لم يبلغ الذهب ٨٥ جراماً عيار ٢٤ ولم تبلغ الفضة ٥٩٥ جراماً)';
        steps.push(
          `إجمالي الذهب الخاضع للزكاة (${totalZakatableGold24.toFixed(2)} جم) دون نصاب ٨٥ جم، والفضة (${pureSilver} جم) دون نصاب ٥٩٥ جم.`
        );
      }

      madhhabDifferenceExplanation =
        selectedMadhhab === 'hanafi'
          ? 'المذهب الحنفي يوجب الزكاة في حلي النساء مطلقاً إذا بلغ النصاب (٨٥ جم ذهب خالص)، ويضم الذهب إلى الفضة بالقيمة لتكميل النصاب.'
          : selectedMadhhab === 'maliki'
          ? 'المذهب المالكي لا يوجب الزكاة في حلي المرأة المباح المعد للاستعمال، ويضم الذهب إلى الفضة بالأجزاء لتكميل النصاب.'
          : `في ${madhhabInfo.nameAr}: لا زكاة في حلي المرأة المباح المعد للزينة، ولا يُضم الذهب إلى الفضة لتكميل النصاب لاختلاف الجنس.`;
    }

    // 3. TRADE GOODS (عروض التجارة)
    else if (selectedCategory === 'trade') {
      const grossTrade =
        Math.max(0, inventoryMarketValue) +
        Math.max(0, businessCash) +
        Math.max(0, tradeReceivables);
      const payables = Math.max(0, tradePayables);
      const deductsPayables = selectedMadhhab !== 'shafii';
      const netTradePool = deductsPayables
        ? Math.max(0, grossTrade - payables)
        : grossTrade;

      steps.push(
        `قيمة البضائع بسعر السوق يوم الحول + سيولة التجارة + الديون المرجوة = ${grossTrade.toLocaleString()} ${currencySymbol}`
      );
      if (payables > 0) {
        steps.push(
          deductsPayables
            ? `بعد خصم الالتزامات والديون التجارية (${payables.toLocaleString()} ${currencySymbol}): الوعاء الصافي = ${netTradePool.toLocaleString()} ${currencySymbol}`
            : `وفق الجديد عند الشافعية لا تُخصم الديون من المال الحاضر: الوعاء الزكوي = ${netTradePool.toLocaleString()} ${currencySymbol}`
        );
      }

      if (selectedMadhhab === 'maliki' && malikiTraderType === 'muhtakir') {
        steps.push(
          'تفصيل المذهب المالكي للتاجر المحتكر (المتربص بالسلعة ارتفاع السعر): لا يزكيها كل عام وإنما يزكيها لعام واحد عند بيعها وقبض ثمنها.'
        );
      }

      if (netTradePool >= activeMonetaryNisab && activeMonetaryNisab > 0) {
        isObligatory = true;
        const due = Math.round(netTradePool * 0.025 * 100) / 100;
        zakatAmountText =
          selectedMadhhab === 'maliki' && malikiTraderType === 'muhtakir'
            ? `${due.toLocaleString()} ${currencySymbol} (تُخرج عند البيع لعام واحد فقط على قول المالكية في المحتكر)`
            : `${due.toLocaleString()} ${currencySymbol} (ربع العشر ٢.٥٪ سنوياً)`;
        steps.push(
          `بلغ وعاء التجارة النصاب (${activeMonetaryNisab.toLocaleString()} ${currencySymbol})، والزكاة الواجبة ٢.٥٪ = ${due.toLocaleString()} ${currencySymbol}.`
        );
      } else {
        isObligatory = false;
        zakatAmountText = `لا زكاة واجبة (وعاء التجارة دون النصاب البالغ ${activeMonetaryNisab.toLocaleString()} ${currencySymbol})`;
      }

      madhhabDifferenceExplanation =
        selectedMadhhab === 'maliki'
          ? 'ينفرد المذهب المالكي بالتفريق بين «التاجر المدير» (الذي يبيع ويشتري باستمرار فيزكي كل عام ٢.٥٪) وبين «التاجر المحتكر» (الذي يشتري السلعة ويتربص بها السنين لبيعها، فيزكيها عند بيعها لعام واحد فقط).'
          : `في ${madhhabInfo.nameAr}: تقوّم عروض التجارة عند تمام كل حول قمري بسعر السوق الحالي وتخرج زكاتها ربع العشر (٢.٥٪) إذا بلغت النصاب.`;
    }

    // 4. SHARES & INVESTMENTS (الأسهم والاستثمارات)
    else if (selectedCategory === 'shares') {
      if (sharePurpose === 'trading') {
        const val = Math.max(0, sharesMarketValue);
        steps.push(
          `أسهم مضاربة ومتاجرة: تعامل معاملة عروض التجارة وتقوّم بالقيمة السوقية يوم تمام الحول (${val.toLocaleString()} ${currencySymbol}).`
        );
        if (val >= activeMonetaryNisab) {
          isObligatory = true;
          const due = Math.round(val * 0.025 * 100) / 100;
          zakatAmountText = `${due.toLocaleString()} ${currencySymbol} (٢.٥٪ من القيمة السوقية لأسهم المتاجرة)`;
          steps.push(
            `القيمة السوقية بلغت النصاب (${activeMonetaryNisab.toLocaleString()} ${currencySymbol})، فتجب فيها الزكاة بنسبة ٢.٥٪ = ${due.toLocaleString()} ${currencySymbol}.`
          );
        } else {
          isObligatory = false;
          zakatAmountText = `لا زكاة واجبة (القيمة السوقية للأسهم دون النصاب ${activeMonetaryNisab.toLocaleString()} ${currencySymbol})`;
        }
      } else {
        // Long-term investment shares
        const marketVal = Math.max(0, sharesMarketValue);
        const yieldVal = Math.max(0, annualDividendYield);
        const ratio = Math.min(100, Math.max(0, zakatableAssetsRatioPercent)) / 100;
        const zakatablePortion = marketVal * ratio + yieldVal;

        steps.push(
          `أسهم استثمار طويل الأجل (قصد الاحتفاظ والعائد السنوي): لا تزكى الأصول الثابتة للشركة، وإنما تزكى الموجودات الزكوية للشركة (${zakatableAssetsRatioPercent}٪ من القيمة = ${(marketVal * ratio).toLocaleString()} ${currencySymbol}) مضافاً إليها صافي الأرباح المدخرة (${yieldVal.toLocaleString()} ${currencySymbol}).`
        );
        steps.push(
          `إجمالي الوعاء الزكوي للأسهم الاستثمارية = ${zakatablePortion.toLocaleString()} ${currencySymbol}.`
        );

        if (zakatablePortion >= activeMonetaryNisab) {
          isObligatory = true;
          const due = Math.round(zakatablePortion * 0.025 * 100) / 100;
          zakatAmountText = `${due.toLocaleString()} ${currencySymbol} (٢.٥٪ على الوعاء الزكوي والعائد)`;
          steps.push(
            `بلغ الوعاء الزكوي النصاب، والزكاة الواجبة ٢.٥٪ = ${due.toLocaleString()} ${currencySymbol}.`
          );
        } else {
          isObligatory = false;
          zakatAmountText = `لا زكاة واجبة (الوعاء الزكوي للأسهم دون النصاب ${activeMonetaryNisab.toLocaleString()} ${currencySymbol})`;
        }
      }

      madhhabDifferenceExplanation =
        'أجمع الفقهاء المعاصرون ومجمع الفقه الإسلامي تخريجاً على أصول المذاهب الأربعة على أن أسهم المضاربة والمتاجرة تزكى زكاة عروض التجارة (٢.٥٪ من كامل قيمتها السوقية)، أما أسهم الاستثمار طويل الأجل في الشركات الصناعية والخدمية فتخرج الزكاة عن نصيب السهم من الموجودات الزكوية النقدية والتجارية وعن ريعها إذا حال عليه الحول.';
    }

    // 5. CROPS & FRUITS (زكاة الزروع والثمار)
    else if (selectedCategory === 'crops') {
      const weight = Math.max(0, cropWeightKg);
      const priceKg = Math.max(0, cropPricePerKg);
      const rate =
        irrigationType === 'natural_10'
          ? 0.1
          : irrigationType === 'artificial_5'
          ? 0.05
          : 0.075;
      const rateLabel =
        irrigationType === 'natural_10'
          ? '١٠٪ (العشر كاملاً - سقي بغير كلفة)'
          : irrigationType === 'artificial_5'
          ? '٥٪ (نصف العشر - سقي بكلفة وآلات)'
          : '٧.٥٪ (ثلاثة أرباع العشر - سقي مشترك مناصفة)';

      // In Hanafi (Imam Abu Hanifa's primary position), no 5-Awsuq Nisab is required!
      const requiresFiveAwsuqNisab =
        selectedMadhhab !== 'hanafi' || hanafiCropOpinion === 'sahibayn';

      steps.push(
        `الوزن الصافي للمحصول بعد التصفية والتجفيف: ${weight.toLocaleString()} كجم`
      );
      steps.push(`نسبة الزكاة حسب طريقة السقي: ${rateLabel}`);
      steps.push(
        'ملاحظة شرعية: زكاة الزروع والثمار تجب يوم الحصاد ولا يُشترط لها مرور الحول لقوله تعالى: ﴿وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ﴾.'
      );

      if (!requiresFiveAwsuqNisab && weight > 0) {
        isObligatory = true;
        const dueKg = Math.round(weight * rate * 100) / 100;
        const dueMoney = Math.round(dueKg * priceKg * 100) / 100;
        zakatAmountText = `${dueKg.toLocaleString()} كجم من المحصول (أو قيمتها نقداً: ${dueMoney.toLocaleString()} ${currencySymbol})`;
        steps.push(
          `وفق مذهب الإمام أبي حنيفة: تجب الزكاة في قليل الخارج من الأرض وكثيره دون اشتراط نصاب الخمسة أوسق (${CROPS_NISAB_KG} كجم).`
        );
      } else if (weight >= CROPS_NISAB_KG) {
        isObligatory = true;
        const dueKg = Math.round(weight * rate * 100) / 100;
        const dueMoney = Math.round(dueKg * priceKg * 100) / 100;
        zakatAmountText = `${dueKg.toLocaleString()} كجم من المحصول${
          selectedMadhhab === 'hanafi'
            ? ` (أو قيمتها: ${dueMoney.toLocaleString()} ${currencySymbol})`
            : ` (تُخرج من عين المحصول، وقيمتها التقديرية ${dueMoney.toLocaleString()} ${currencySymbol})`
        }`;
        steps.push(
          `بلغ المحصول نصاب الخمسة أوسق النبوي (${CROPS_NISAB_KG} كجم)، فتجب فيه الزكاة بمقدار ${dueKg.toLocaleString()} كجم.`
        );
      } else {
        isObligatory = false;
        zakatAmountText = `لا زكاة واجبة (المحصول ${weight} كجم أقل من نصاب الخمسة أوسق البالغ ${CROPS_NISAB_KG} كجم)`;
        steps.push(
          `بما أن الوزن (${weight} كجم) دون الخمسة أوسق (${CROPS_NISAB_KG} كجم)، فلا زكاة فيه وفق ${
            selectedMadhhab === 'hanafi'
              ? 'قول الصاحبين أبي يوسف ومحمد'
              : madhhabInfo.nameAr
          }.`
        );
      }

      madhhabDifferenceExplanation =
        selectedMadhhab === 'hanafi'
          ? 'ينفرد الإمام أبو حنيفة رحمه الله بوجوب العشر أو نصفه في قليل ما تخرجه الأرض وكثيره دون اشتراط نصاب الخمسة أوسق (٦٥٣ كجم) أخذاً بعموم حديث «فيما سقت السماء العشر»، بينما اشترط الصاحبان (أبو يوسف ومحمد) والجمهور بلوغ خمسة أوسق.'
          : `في ${madhhabInfo.nameAr}: يُشترط لوجوب زكاة الزروع والثمار بلوغ نصاب خمسة أوسق نبوية (وهو ما يعادل ٦٥٣ كجم تقريباً من الحب الصافي أو التمر الجاف).`;
    }

    // 6. LIVESTOCK (زكاة الأنعام: الإبل، البقر، الغنم)
    else {
      const res =
        livestockType === 'camels'
          ? calculateCamelsZakat(livestockCount, isGrazingSaimah, selectedMadhhab)
          : livestockType === 'cattle'
          ? calculateCattleZakat(livestockCount, isGrazingSaimah, selectedMadhhab)
          : calculateSheepZakat(livestockCount, isGrazingSaimah, selectedMadhhab);

      isObligatory = res.obligatory;
      zakatAmountText = res.dueDescriptionAr;
      steps.push(
        `نوع الأنعام: ${
          livestockType === 'camels'
            ? 'الإبل'
            : livestockType === 'cattle'
            ? 'البقر (والجاموس)'
            : 'الغنم (الضأن والمعز)'
        } — العدد المدخل: ${livestockCount} رأساً`
      );
      steps.push(
        `حالة الرعي: ${
          isGrazingSaimah
            ? 'سائمة (ترعى الكلأ المباح أكثر العام)'
            : 'معلوفة (يشتري لها صاحبها العلف)'
        }`
      );
      steps.push(res.tierExplanationAr);
      madhhabDifferenceExplanation = res.madhhabRulingNoteAr;
    }

    return {
      isObligatory,
      zakatAmountText,
      steps,
      madhhabDifferenceExplanation
    };
  }, [
    selectedCategory,
    selectedMadhhab,
    cashOnHand,
    bankSavings,
    goodReceivables,
    dueDebts,
    currencySymbol,
    madhhabInfo.nameAr,
    nisabStandard,
    activeMonetaryNisab,
    gold24Grams,
    gold22Grams,
    gold21Grams,
    gold18Grams,
    womenJewelry21Grams,
    silverGrams,
    gold24Price,
    silverPrice,
    inventoryMarketValue,
    businessCash,
    tradeReceivables,
    tradePayables,
    malikiTraderType,
    sharePurpose,
    sharesMarketValue,
    annualDividendYield,
    zakatableAssetsRatioPercent,
    cropWeightKg,
    cropPricePerKg,
    irrigationType,
    hanafiCropOpinion,
    livestockType,
    livestockCount,
    isGrazingSaimah
  ]);

  return (
    <div className="space-y-5 animate-fade-in" dir="rtl">
      {/* 1. Madhhab Selector Card (المذاهب الفقهية الأربعة) */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-lg ${
          isDark
            ? 'bg-[#1c1916] border-amber-500/25 text-neutral-100'
            : 'bg-[#fdfcf8] border-stone-300 text-stone-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-500" />
            <h2 className="text-base sm:text-lg font-extrabold">
              اختر المذهب الفقهي المعتمد للحساب
            </h2>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold">
            مراعاة الفروق الفقهية الحقيقية بين المذاهب
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(Object.keys(FIQH_MADHHABS) as FiqhMadhhabId[]).map((mId) => {
            const m = FIQH_MADHHABS[mId];
            const isSelected = selectedMadhhab === mId;
            return (
              <button
                key={mId}
                type="button"
                onClick={() => setSelectedMadhhab(mId)}
                data-testid={`madhhab-btn-${mId}`}
                className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer ${
                  isSelected
                    ? isDark
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md'
                      : 'bg-amber-100 border-amber-600 text-amber-950 font-extrabold shadow-sm'
                    : isDark
                    ? 'bg-black/30 border-white/10 text-neutral-300 hover:border-amber-500/30'
                    : 'bg-stone-100/80 border-stone-200 text-stone-700 hover:border-amber-400'
                }`}
              >
                <div className="font-extrabold text-sm">{m.nameAr}</div>
                <div className="text-[11px] opacity-75 mt-0.5 line-clamp-1">
                  {m.imamNameAr}
                </div>
              </button>
            );
          })}
        </div>

        <p
          className={`mt-3 text-xs leading-relaxed p-3 rounded-2xl border ${
            isDark
              ? 'bg-black/30 border-white/10 text-neutral-300'
              : 'bg-amber-50/60 border-amber-200 text-stone-700'
          }`}
        >
          <span className="font-extrabold text-amber-500">
            قواعد {madhhabInfo.nameAr}:{' '}
          </span>
          {madhhabInfo.summaryAr}
        </p>
      </div>

      {/* 2. Zakat Category Tabs (أنواع الزكاة الستة) */}
      <div
        className={`rounded-3xl border p-5 shadow-lg ${
          isDark
            ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
            : 'bg-[#fdfcf8] border-stone-300 text-stone-900'
        }`}
      >
        <h3 className="text-sm sm:text-base font-extrabold mb-3 flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-500" />
          <span>اختر نوع الزكاة المطلوب حسابها:</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'cash' as ZakatCategoryId, label: '١. النقود والمدخرات', icon: <Coins className="w-4 h-4" /> },
            { id: 'gold_silver' as ZakatCategoryId, label: '٢. الذهب والفضة', icon: <Gem className="w-4 h-4" /> },
            { id: 'trade' as ZakatCategoryId, label: '٣. عروض التجارة', icon: <Briefcase className="w-4 h-4" /> },
            { id: 'shares' as ZakatCategoryId, label: '٤. الأسهم والاستثمارات', icon: <TrendingUp className="w-4 h-4" /> },
            { id: 'crops' as ZakatCategoryId, label: '٥. الزروع والثمار', icon: <Sprout className="w-4 h-4" /> },
            { id: 'livestock' as ZakatCategoryId, label: '٦. الأنعام (إبل/بقر/غنم)', icon: <Scale className="w-4 h-4" /> }
          ].map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                data-testid={`zakat-cat-${cat.id}`}
                className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-600 text-white border-amber-500 shadow-md'
                    : isDark
                    ? 'bg-black/30 border-white/10 text-neutral-300 hover:bg-white/5'
                    : 'bg-stone-100 border-stone-200 text-stone-800 hover:bg-stone-200/70'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Gold & Silver Price Bar (Shown for Monetary/Gold/Trade/Shares Categories) */}
      {selectedCategory !== 'livestock' && (
        <div
          className={`rounded-3xl border p-4 sm:p-5 shadow-md ${
            isDark
              ? 'bg-[#181512] border-amber-500/20 text-neutral-200'
              : 'bg-white border-stone-200 text-stone-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
              <Gem className="w-4 h-4 text-amber-500" />
              <span>أسعار الذهب والفضة وحساب النصاب (مع إمكانية التعديل اليدوي):</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="opacity-75">آخر تحديث للسعر: {priceUpdatedAt}</span>
              <button
                type="button"
                onClick={() => fetchLatestMetalsPrices(currency)}
                className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isRefreshingPrices ? 'animate-spin' : ''}`}
                />
                <span>تحديث السعر</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold opacity-75 mb-1">
                العملة
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-stone-50 border-stone-300 text-stone-900'
                }`}
              >
                {(Object.keys(DEFAULT_CURRENCIES) as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>
                    {DEFAULT_CURRENCIES[c].nameAr} ({DEFAULT_CURRENCIES[c].symbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold opacity-75 mb-1">
                سعر جرام الذهب عيار ٢٤ ({currencySymbol})
              </label>
              <input
                type="number"
                min={0.1}
                step="0.1"
                value={gold24Price}
                onChange={(e) => setGold24Price(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-stone-50 border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold opacity-75 mb-1">
                سعر جرام الفضة الخالصة ({currencySymbol})
              </label>
              <input
                type="number"
                min={0.01}
                step="0.05"
                value={silverPrice}
                onChange={(e) => setSilverPrice(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-stone-50 border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold opacity-75 mb-1">
                معيار النصاب النقدي
              </label>
              <select
                value={nisabStandard}
                onChange={(e) =>
                  setNisabStandard(e.target.value as 'gold' | 'silver')
                }
                className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-stone-50 border-stone-300 text-stone-900'
                }`}
              >
                <option value="gold">
                  نصاب الذهب (٨٥ جم = {goldNisabValue.toLocaleString()} {currencySymbol})
                </option>
                <option value="silver">
                  نصاب الفضة (٥٩٥ جم = {silverNisabValue.toLocaleString()} {currencySymbol})
                </option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 4. Category-Specific Input Form */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-lg space-y-4 ${
          isDark
            ? 'bg-[#1c1916] border-amber-500/25 text-neutral-100'
            : 'bg-[#fdfcf8] border-stone-300 text-stone-900'
        }`}
      >
        <div>
          <h3 className="text-base font-extrabold text-amber-500">
            {categoryInfo.titleAr} — ({madhhabInfo.nameAr})
          </h3>
          <p className="text-xs opacity-75 mt-0.5">{categoryInfo.subtitleAr}</p>
        </div>

        {/* Inputs for CASH */}
        {selectedCategory === 'cash' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">
                النقود السائلة والمدخرات الشخصية ({currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={cashOnHand}
                onChange={(e) => setCashOnHand(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                الأرصدة والحسابات البنكية ({currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={bankSavings}
                onChange={(e) => setBankSavings(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                ديون لك عند الغير مرجوة السداد ({currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={goodReceivables}
                onChange={(e) =>
                  setGoodReceivables(parseFloat(e.target.value) || 0)
                }
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                الديون الحالة الواجبة عليك ({currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={dueDebts}
                onChange={(e) => setDueDebts(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
          </div>
        )}

        {/* Inputs for GOLD & SILVER */}
        {selectedCategory === 'gold_silver' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">
                ذهب سبائك/ادخار عيار ٢٤ (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={gold24Grams}
                onChange={(e) => setGold24Grams(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                ذهب مدخر عيار ٢٢ (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={gold22Grams}
                onChange={(e) => setGold22Grams(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                ذهب مدخر عيار ٢١ (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={gold21Grams}
                onChange={(e) => setGold21Grams(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                ذهب مدخر عيار ١٨ (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={gold18Grams}
                onChange={(e) => setGold18Grams(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 text-amber-400">
                حلي النساء المباح للزينة عيار ٢١ (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={womenJewelry21Grams}
                onChange={(e) =>
                  setWomenJewelry21Grams(parseFloat(e.target.value) || 0)
                }
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-amber-500/40 text-amber-200'
                    : 'bg-amber-50/50 border-amber-400 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                وزن الفضة الصافية (جرام)
              </label>
              <input
                type="number"
                min={0}
                value={silverGrams}
                onChange={(e) => setSilverGrams(parseFloat(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
          </div>
        )}

        {/* Inputs for TRADE GOODS */}
        {selectedCategory === 'trade' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">
                  قيمة البضائع المخزونة بسعر السوق الحالي ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={inventoryMarketValue}
                  onChange={(e) =>
                    setInventoryMarketValue(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  السيولة النقدية التابعة للتجارة ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={businessCash}
                  onChange={(e) =>
                    setBusinessCash(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  الديون التجارية المرجوة عند العملاء ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={tradeReceivables}
                  onChange={(e) =>
                    setTradeReceivables(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  الالتزامات والديون التجارية الحالة ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={tradePayables}
                  onChange={(e) =>
                    setTradePayables(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>
            </div>

            {selectedMadhhab === 'maliki' && (
              <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10">
                <label className="block text-xs font-extrabold mb-1.5 text-amber-400">
                  تفصيل المذهب المالكي في نوع التاجر:
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setMalikiTraderType('mudir')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      malikiTraderType === 'mudir'
                        ? 'bg-amber-500 text-black'
                        : 'bg-black/30 text-neutral-300'
                    }`}
                  >
                    تاجر مُدير (يبيع ويشتري باستمرار — يزكي كل سنة)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMalikiTraderType('muhtakir')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      malikiTraderType === 'muhtakir'
                        ? 'bg-amber-500 text-black'
                        : 'bg-black/30 text-neutral-300'
                    }`}
                  >
                    تاجر مُحتكر (يشتري للتربص — يزكي لعام واحد عند البيع)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inputs for SHARES & INVESTMENTS */}
        {selectedCategory === 'shares' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSharePurpose('trading')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  sharePurpose === 'trading'
                    ? 'bg-amber-600 text-white border-amber-500'
                    : isDark
                    ? 'bg-black/30 border-white/10 text-neutral-300'
                    : 'bg-stone-100 border-stone-300 text-stone-800'
                }`}
              >
                أسهم متاجرة ومضاربة (بيع وشراء)
              </button>
              <button
                type="button"
                onClick={() => setSharePurpose('investment')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  sharePurpose === 'investment'
                    ? 'bg-amber-600 text-white border-amber-500'
                    : isDark
                    ? 'bg-black/30 border-white/10 text-neutral-300'
                    : 'bg-stone-100 border-stone-300 text-stone-800'
                }`}
              >
                أسهم استثمار طويل الأجل (للعائد السنوي)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">
                  القيمة السوقية للأسهم ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={sharesMarketValue}
                  onChange={(e) =>
                    setSharesMarketValue(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>

              {sharePurpose === 'investment' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      نسبة الموجودات الزكوية في الشركة (٪)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={zakatableAssetsRatioPercent}
                      onChange={(e) =>
                        setZakatableAssetsRatioPercent(
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        isDark
                          ? 'bg-neutral-900 border-white/15 text-white'
                          : 'bg-white border-stone-300 text-stone-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      صافي الأرباح السنوية المدخرة ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={annualDividendYield}
                      onChange={(e) =>
                        setAnnualDividendYield(parseFloat(e.target.value) || 0)
                      }
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        isDark
                          ? 'bg-neutral-900 border-white/15 text-white'
                          : 'bg-white border-stone-300 text-stone-900'
                      }`}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Inputs for CROPS & FRUITS */}
        {selectedCategory === 'crops' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">
                  وزن المحصول الصافي بعد الجفاف (كجم)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cropWeightKg}
                  onChange={(e) =>
                    setCropWeightKg(parseFloat(e.target.value) || 0)
                  }
                  data-testid="crops-weight-input"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  طريقة السقي والري
                </label>
                <select
                  value={irrigationType}
                  onChange={(e) =>
                    setIrrigationType(
                      e.target.value as
                        | 'natural_10'
                        | 'artificial_5'
                        | 'mixed_7_5'
                    )
                  }
                  className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                >
                  <option value="natural_10">
                    سقي بماء المطر أو الأنهار بلا كلفة — العُشر (١٠٪)
                  </option>
                  <option value="artificial_5">
                    سقي بالآلات والمضخات وكلفة — نصف العُشر (٥٪)
                  </option>
                  <option value="mixed_7_5">
                    سقي مشترك مناصفة — ثلاثة أرباع العُشر (٧.٥٪)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  سعر الكيلوجرام التقديري ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={cropPricePerKg}
                  onChange={(e) =>
                    setCropPricePerKg(parseFloat(e.target.value) || 0)
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'bg-neutral-900 border-white/15 text-white'
                      : 'bg-white border-stone-300 text-stone-900'
                  }`}
                />
              </div>
            </div>

            {selectedMadhhab === 'hanafi' && (
              <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10">
                <label className="block text-xs font-extrabold mb-1.5 text-amber-400">
                  التفصيل الفقهي داخل المذهب الحنفي في نصاب الزروع:
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setHanafiCropOpinion('imam_abu_hanifa')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      hanafiCropOpinion === 'imam_abu_hanifa'
                        ? 'bg-amber-500 text-black'
                        : 'bg-black/30 text-neutral-300'
                    }`}
                  >
                    قول الإمام أبي حنيفة (تجب في قليل الخارج وكثيره بلا نصاب ٥ أوسق)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHanafiCropOpinion('sahibayn')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      hanafiCropOpinion === 'sahibayn'
                        ? 'bg-amber-500 text-black'
                        : 'bg-black/30 text-neutral-300'
                    }`}
                  >
                    قول الصاحبين أبي يوسف ومحمد (يُشترط نصاب ٥ أوسق = ٦٥٣ كجم)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inputs for LIVESTOCK (الأنعام) */}
        {selectedCategory === 'livestock' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">
                صنف الأنعام
              </label>
              <select
                value={livestockType}
                onChange={(e) =>
                  setLivestockType(
                    e.target.value as 'camels' | 'cattle' | 'sheep'
                  )
                }
                data-testid="livestock-type-select"
                className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              >
                <option value="camels">الإبل (النصاب يبدأ من ٥)</option>
                <option value="cattle">البقر والجاموس (النصاب يبدأ من ٣٠)</option>
                <option value="sheep">الغنم: الضأن والمعز (النصاب يبدأ من ٤٠)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                عدد الرؤوس المملوكة عند تمام الحول
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={livestockCount}
                onChange={(e) =>
                  setLivestockCount(parseInt(e.target.value, 10) || 0)
                }
                data-testid="livestock-count-input"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                نوع الرعي والعلف خلال الحول
              </label>
              <select
                value={isGrazingSaimah ? 'saimah' : 'malufah'}
                onChange={(e) =>
                  setIsGrazingSaimah(e.target.value === 'saimah')
                }
                className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  isDark
                    ? 'bg-neutral-900 border-white/15 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              >
                <option value="saimah">
                  سائمة (ترعى الكلأ المباح أكثر العام)
                </option>
                <option value="malufah">
                  معلوفة (يُشترى لها العلف أكثر العام)
                </option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 5. Calculation Result & Step-by-Step Fiqh Explanation */}
      <div
        data-testid="zakat-result-box"
        className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-4 ${
          calculationSummary.isObligatory
            ? isDark
              ? 'bg-gradient-to-br from-[#231e15] via-[#1b1814] to-[#141311] border-amber-500/45'
              : 'bg-gradient-to-br from-[#fffdf6] to-[#f7efda] border-amber-500'
            : isDark
            ? 'bg-[#1c1916] border-white/15'
            : 'bg-white border-stone-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-500/20">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`w-5 h-5 ${
                calculationSummary.isObligatory
                  ? 'text-emerald-500'
                  : 'text-amber-500'
              }`}
            />
            <h3 className="text-base sm:text-lg font-extrabold">
              نتيجة حساب الزكاة وفق {madhhabInfo.nameAr}
            </h3>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
              calculationSummary.isObligatory
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-stone-500/20 border-stone-500/30 text-stone-400'
            }`}
          >
            {calculationSummary.isObligatory
              ? 'تجب فيها الزكاة'
              : 'لا تجب فيها الزكاة حالياً'}
          </span>
        </div>

        {/* Highlighted Zakat Amount */}
        <div
          className={`p-4 rounded-2xl border text-center ${
            isDark
              ? 'bg-black/40 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="text-xs opacity-80 mb-1 font-bold">
            المقدار الواجب إخراجه شرعاً:
          </div>
          <div
            data-testid="zakat-due-value"
            className="text-lg sm:text-2xl font-extrabold"
          >
            {calculationSummary.zakatAmountText}
          </div>
        </div>

        {/* Step-by-Step Breakdown */}
        <div className="space-y-2">
          <h4 className="text-xs sm:text-sm font-extrabold text-amber-500 flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            <span>خطوات وطريقة الحساب التفصيلية:</span>
          </h4>
          <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed list-disc list-inside">
            {calculationSummary.steps.map((step, i) => (
              <li key={i} className="opacity-90">
                {step}
              </li>
            ))}
          </ul>
        </div>

        {/* Madhhab Fiqh Ruling & Difference Box */}
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed ${
            isDark
              ? 'bg-amber-950/20 border-amber-500/30 text-amber-100'
              : 'bg-amber-50/70 border-amber-300 text-stone-800'
          }`}
        >
          <div className="font-extrabold text-amber-500 mb-1">
            التأصيل الفقهي والفرق بين المذاهب الأربعة في هذه المسألة:
          </div>
          <p>{calculationSummary.madhhabDifferenceExplanation}</p>
        </div>

        {/* Authentic Evidence & References */}
        <div
          className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
            isDark
              ? 'bg-black/30 border-white/10 text-neutral-300'
              : 'bg-stone-50 border-stone-200 text-stone-700'
          }`}
        >
          <div className="flex items-center gap-1.5 font-extrabold text-amber-500">
            <BookOpen className="w-4 h-4" />
            <span>الأدلة الشرعية والمصادر الفقهية المعتمدة:</span>
          </div>
          <ul className="list-disc list-inside space-y-1">
            {categoryInfo.quranSunnahEvidenceAr.map((ev, idx) => (
              <li key={idx}>{ev}</li>
            ))}
          </ul>
          <div className="pt-1.5 border-t border-white/10 text-[11px] opacity-85">
            <span className="font-bold">مراجع {madhhabInfo.nameAr}: </span>
            {madhhabInfo.primaryReferencesAr.join(' • ')}
          </div>
        </div>

        {/* Scholarly Disclaimer */}
        <div
          className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs ${
            isDark
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <span className="font-extrabold">تنبيه شرعي مهم: </span>
            هذه الحاسبة مبنية على القواعد الكلية المعتمدة في المذاهب الفقهية الأربعة، غير أن النوازل المالية المعاصرة والشركات المختلطة والديون المتشابكة والمسائل الخاصة تحتاج إلى{' '}
            <span className="font-extrabold underline">
              سؤال أهل العلم واللجان الشرعية المختصة
            </span>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default ZakatCalculatorSection;
