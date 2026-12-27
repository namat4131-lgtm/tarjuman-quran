import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  ShieldCheck, 
  CircleDot, 
  Compass, 
  Clock, 
  Heart, 
  CheckCircle, 
  Headphones, 
  Baby, 
  Trophy, 
  Users, 
  Tv,
  ArrowLeft,
  ChevronLeft,
  Calendar,
  ArrowLeftRight,
  RotateCcw,
  ScrollText,
  Library,
  MapPin, Share2,
  Navigation
} from 'lucide-react';
import { IslamicArch } from '../components/IslamicIcons';
import { NightTimesCard } from '../components/NightTimesCard'; import { DesignStudioModal } from '../components/DesignStudioModal';
import { ViewType, Theme, Language } from '../types';
import { CityLocation } from '../data/geoDatabase';
import { getLocalizedCityName, getLocalizedCountryName } from '../utils/locationI18n';
import {
  detectHighAccuracyGpsLocation,
  formatGpsDisplayLabel
} from '../utils/geonamesService';
import { 
  calculatePrecisePrayerTimes, 
  PrayerCalculationSettings, 
  DEFAULT_PRAYER_SETTINGS 
} from './../data/prayerCalculation';
import { getCurrentHourlyVerse, HourlyVerseItem } from '../data/hourlyVersesData';
import { 
  getHijriDate, 
  getGregorianDate, 
  convertHijriToGregorian
} from '../data/prayerData';
import { TRANSLATIONS, OFFICIAL_APP_LOGO_URL, getLanguageDir, isRtlLanguage } from '../utils/i18n';
import {
  formatLocalizedGregorianDate,
  formatLocalizedHijriDate,
  formatLocalizedSurahLabel,
  localizeTimeString,
  localizeDurationString,
  WEEKDAYS_BY_LANG,
  GREGORIAN_MONTHS_BY_LANG,
  HIJRI_MONTHS_BY_LANG
} from '../utils/surahNamesI18n';

interface HomeViewProps {
  setCurrentView: (view: ViewType) => void;
  selectedCity: CityLocation | null;
  onSelectCity?: (city: CityLocation) => void;
  onOpenCitySelector: () => void;
  onPlaySurah?: (surahNumber: number) => void;
  theme: Theme;
  language: Language;
  prayerSettings?: PrayerCalculationSettings;
}

export const HomeView: React.FC<HomeViewProps> = ({
  setCurrentView,
  selectedCity,
  onSelectCity,
  onOpenCitySelector,
  theme,
  language,
  prayerSettings = DEFAULT_PRAYER_SETTINGS
}) => {
  const t = TRANSLATIONS[language];
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date()); const [isDesignStudioOpen, setIsDesignStudioOpen] = useState(false);
  const [hourlyVerse, setHourlyVerse] = useState<HourlyVerseItem>(() => getCurrentHourlyVerse(new Date()));
  const [homeGpsLoading, setHomeGpsLoading] = useState(false);
  const [homeGpsError, setHomeGpsError] = useState<string | null>(null);

  // Hijri & Gregorian side-by-side display & converter state
  const [primaryCalendar, setPrimaryCalendar] = useState<'hijri' | 'gregorian'>('hijri');
  const [isConverterOpen, setIsConverterOpen] = useState<boolean>(false);
  const [convertDirection, setConvertDirection] = useState<'g2h' | 'h2g'>('g2h');

  const todayHijri = getHijriDate(currentDate);
  const todayGregorian = getGregorianDate(currentDate);

  // Gregorian -> Hijri inputs
  const [gDay, setGDay] = useState<number>(() => new Date().getDate());
  const [gMonth, setGMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [gYear, setGYear] = useState<number>(() => new Date().getFullYear());

  // Hijri -> Gregorian inputs
  const [hDay, setHDay] = useState<number>(() => todayHijri.day);
  const [hMonth, setHMonth] = useState<number>(() => todayHijri.month);
  const [hYear, setHYear] = useState<number>(() => todayHijri.year);

  // Computed conversion result
  const convertedResult = React.useMemo(() => {
    const localizedHijriMonths = HIJRI_MONTHS_BY_LANG[language] || HIJRI_MONTHS_BY_LANG.ar;
    const localizedGregMonths = GREGORIAN_MONTHS_BY_LANG[language] || GREGORIAN_MONTHS_BY_LANG.ar;
    const localizedWeekdays = WEEKDAYS_BY_LANG[language] || WEEKDAYS_BY_LANG.ar;

    const formatH = (d: number, m: number, y: number) => {
      const mName = localizedHijriMonths[m - 1] || '';
      if (language === 'en') return `${d} ${mName} ${y} AH`;
      if (language === 'tr') return `${d} ${mName} ${y}`;
      if (language === 'ku') return `${d}ی ${mName}ی ${y} کۆچی`;
      return `${d} ${mName} ${y} هـ`;
    };
    const formatG = (d: number, m: number, y: number) => {
      const mName = localizedGregMonths[m - 1] || '';
      if (language === 'en') return `${mName} ${d}, ${y}`;
      if (language === 'tr') return `${d} ${mName} ${y}`;
      if (language === 'ku') return `${d}ی ${mName}ی ${y}`;
      return `${d} ${mName} ${y} م`;
    };

    if (convertDirection === 'g2h') {
      const safeYear = Math.max(1900, Math.min(2100, gYear || 2026));
      const safeMonth = Math.max(1, Math.min(12, gMonth || 1));
      const maxDaysInMonth = new Date(safeYear, safeMonth, 0).getDate();
      const safeDay = Math.max(1, Math.min(maxDaysInMonth, gDay || 1));
      const targetGDate = new Date(safeYear, safeMonth - 1, safeDay, 12, 0, 0);
      const resH = getHijriDate(targetGDate);
      return {
        weekday: localizedWeekdays[targetGDate.getDay()] || todayGregorian.weekdayName,
        hijriFormatted: formatH(resH.day, resH.month, resH.year),
        gregorianFormatted: formatG(safeDay, safeMonth, safeYear)
      };
    } else {
      const safeHYear = Math.max(1350, Math.min(1500, hYear || 1448));
      const safeHMonth = Math.max(1, Math.min(12, hMonth || 1));
      const safeHDay = Math.max(1, Math.min(30, hDay || 1));
      const targetGDate = convertHijriToGregorian(safeHDay, safeHMonth, safeHYear);
      return {
        weekday: localizedWeekdays[targetGDate.getDay()] || todayGregorian.weekdayName,
        hijriFormatted: formatH(safeHDay, safeHMonth, safeHYear),
        gregorianFormatted: formatG(targetGDate.getDate(), targetGDate.getMonth() + 1, targetGDate.getFullYear())
      };
    }
  }, [convertDirection, gDay, gMonth, gYear, hDay, hMonth, hYear, language, todayGregorian.weekdayName]);

  const handleResetConverterToToday = () => {
    const now = new Date();
    const hNow = getHijriDate(now);
    setGDay(now.getDate());
    setGMonth(now.getMonth() + 1);
    setGYear(now.getFullYear());
    setHDay(hNow.day);
    setHMonth(hNow.month);
    setHYear(hNow.year);
  };

  // Auto-refresh clock & hourly verse rotation synced to actual clock hour
  useEffect(() => {
    const syncToActualHour = () => {
      const now = new Date();
      setCurrentDate(now);
      setHourlyVerse(getCurrentHourlyVerse(now));
    };

    syncToActualHour();
    const interval = setInterval(syncToActualHour, 15000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncToActualHour();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  const prayerData = selectedCity
    ? calculatePrecisePrayerTimes(selectedCity, currentDate, prayerSettings)
    : null;
  const now = currentDate;
  const isMorning = now.getHours() >= 4 && now.getHours() < 12;
  const isEvening = now.getHours() >= 16 && now.getHours() < 22;

  const handleHomeGpsDetect = async () => {
    setHomeGpsLoading(true);
    setHomeGpsError(null);
    const result = await detectHighAccuracyGpsLocation(language);
    setHomeGpsLoading(false);
    if (!result.ok) {
      setHomeGpsError(result.errorMessage);
      return;
    }
    if (onSelectCity) onSelectCity(result.city);
  };

  const dir = getLanguageDir(language);
  const isRtl = isRtlLanguage(language);

  const quickFeatures = [
    {
      id: 'quran' as ViewType,
      title: t.quran,
      desc: t.quranDesc,
      icon: <BookOpen className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-amber-900/30 via-neutral-900 to-amber-950/20 border-amber-500/30',
      lightGradient: 'from-amber-50 to-orange-50/60 border-amber-200'
    },
    {
      id: 'hadith-encyclopedia' as ViewType,
      title: t.hadithEncyclopedia,
      desc: t.hadithEncyclopediaDesc,
      icon: <ScrollText className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-amber-900/35 via-[#1c1915] to-teal-950/25 border-amber-500/35',
      lightGradient: 'from-amber-50/90 to-teal-50/50 border-amber-300/80'
    },
    {
      id: 'islamic-library' as ViewType,
      title: t.islamicLibrary,
      desc: t.islamicLibraryDesc,
      icon: <Library className={`w-6 h-6 ${theme === 'dark' ? 'text-emerald-300' : 'text-emerald-700'}`} />,
      darkGradient: 'from-emerald-900/40 via-[#15201b] to-blue-950/30 border-emerald-500/35',
      lightGradient: 'from-emerald-50/90 to-teal-50/60 border-emerald-300/80'
    },
    {
      id: 'asma-sifat' as ViewType,
      testId: 'home-card-asma-sifat',
      title: language === 'en' ? 'Names & Attributes of Allah' : language === 'tr' ? 'Esmâ-i Hüsnâ ve Yüce Sıfatlar' : language === 'ku' ? 'ناوە جوانەکانی خودا و سیفەتە بەرزەکانی' : 'أسماء الله الحسنى وصفاته العُلى',
      desc: language === 'en' ? 'Scholarly cards encyclopedia following Ahlus Sunnah' : language === 'tr' ? 'Ehl-i Sünnet vel-Cemaat metoduna uygun kartlı ansiklopedi' : language === 'ku' ? 'ئینسایکڵۆپیدیای زانستی بە کارت لەسەر ڕێبازی ئەهلی سوننە' : 'موسوعة علمية بالبطاقات على منهج أهل السنة والجماعة',
      icon: <ScrollText className={`w-6 h-6 ${theme === 'dark' ? 'text-emerald-300' : 'text-[#06684E]'}`} />,
      darkGradient: 'from-[#131d1b] via-[#15201b] to-[#101816] border-emerald-500/30',
      lightGradient: 'from-[#f1f8f6] to-[#e7f3ef] border-emerald-300/80'
    },
    {
      id: 'adhkar' as ViewType,
      title: t.adhkar,
      desc: t.adhkarDesc,
      icon: <ShieldCheck className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    },
    {
      id: 'tasbih' as ViewType,
      title: t.tasbih,
      desc: t.tasbihDesc,
      icon: <CircleDot className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-400' : 'text-amber-700'}`} />,
      darkGradient: 'from-amber-950/30 via-neutral-900 to-orange-950/20 border-amber-500/30',
      lightGradient: 'from-amber-50 to-yellow-50/60 border-amber-200'
    },
    {
      id: 'feelings' as ViewType,
      title: t.feelings,
      desc: t.feelingsDesc,
      icon: <Heart className={`w-6 h-6 ${theme === 'dark' ? 'text-rose-400' : 'text-rose-600'}`} />,
      darkGradient: 'from-rose-950/25 via-neutral-900 to-stone-900 border-rose-500/25',
      lightGradient: 'from-[#fdfaf9] to-rose-50/50 border-rose-200/80'
    },
    {
      id: 'ruqyah' as ViewType,
      title: t.ruqyah,
      desc: t.ruqyahDesc,
      icon: <IslamicArch className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    },
    {
      id: 'khitma' as ViewType,
      title: t.khitma,
      desc: t.khitmaDesc,
      icon: <CheckCircle className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-400' : 'text-amber-700'}`} />,
      darkGradient: 'from-amber-950/30 via-neutral-900 to-yellow-950/20 border-amber-500/30',
      lightGradient: 'from-amber-50 to-yellow-50/60 border-amber-200'
    },
    {
      id: 'reciters' as ViewType,
      title: t.reciters,
      desc: t.recitersDesc,
      icon: <Headphones className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    },
    {
      id: 'qibla' as ViewType,
      title: t.qibla,
      desc: t.qiblaDesc,
      icon: <Compass className={`w-6 h-6 ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-700'}`} />,
      darkGradient: 'from-yellow-950/30 via-neutral-900 to-amber-950/20 border-yellow-500/30',
      lightGradient: 'from-yellow-50 to-amber-50/60 border-yellow-200'
    },
    {
      id: 'kids' as ViewType,
      title: t.kids,
      desc: t.kidsDesc,
      icon: <Baby className={`w-6 h-6 ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`} />,
      darkGradient: 'from-orange-950/30 via-neutral-900 to-amber-950/20 border-orange-500/30',
      lightGradient: 'from-orange-50 to-amber-50/60 border-orange-200'
    },
    {
      id: 'quiz' as ViewType,
      title: t.quiz,
      desc: t.quizDesc,
      icon: <Trophy className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    },
    {
      id: 'dhikr-group' as ViewType,
      title: t.dhikrGroup,
      desc: t.dhikrGroupDesc,
      icon: <Users className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    },
    {
      id: 'channels' as ViewType,
      title: t.varieties,
      desc: t.varietiesDesc,
      icon: <Tv className={`w-6 h-6 ${theme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} />,
      darkGradient: 'from-[#221e19] via-[#1b1916] to-[#161412] border-amber-500/25',
      lightGradient: 'from-[#fdfcf8] to-[#f4efe2] border-[#e2d6bc]'
    }
  ];

  const hijriDisplayStr = formatLocalizedHijriDate(currentDate, language);
  const gregorianDisplayStr = formatLocalizedGregorianDate(currentDate, language, { includeWeekday: false });
  const localizedWeekday = (WEEKDAYS_BY_LANG[language] || WEEKDAYS_BY_LANG.ar)[currentDate.getDay()];

  const localizePrayerName = (arName: string): string => {
    if (arName.includes('الفجر')) return t.fajr;
    if (arName.includes('الشروق')) return t.sunrise;
    if (arName.includes('الظهر')) return t.dhuhr;
    if (arName.includes('العصر')) return t.asr;
    if (arName.includes('المغرب')) return t.maghrib;
    if (arName.includes('العشاء')) return t.isha;
    return arName;
  };

  const localizedSurahLabel = formatLocalizedSurahLabel(hourlyVerse.surahName, language);
  const localizedSurahRef =
    language === 'en'
      ? `${localizedSurahLabel} — Verse ${hourlyVerse.verseNumber}`
      : language === 'tr'
      ? `${localizedSurahLabel} — ${hourlyVerse.verseNumber}. Ayet`
      : language === 'ku'
      ? `${localizedSurahLabel} — ئایەتی ${hourlyVerse.verseNumber}`
      : `${localizedSurahLabel} — الآية ${hourlyVerse.verseNumber}`;

  const localizedThemeBadge =
    language === 'en'
      ? hourlyVerse.themeEn
      : language === 'tr'
      ? hourlyVerse.themeTr
      : language === 'ku'
      ? hourlyVerse.themeKu
      : hourlyVerse.theme;

  const localizedExplanation =
    language === 'en'
      ? hourlyVerse.explanationEn
      : language === 'tr'
      ? hourlyVerse.explanationTr
      : language === 'ku'
      ? hourlyVerse.explanationKu
      : hourlyVerse.explanation;

  const localizedTafsirSource =
    language === 'en'
      ? hourlyVerse.tafsirSourceEn
      : language === 'tr'
      ? hourlyVerse.tafsirSourceTr
      : language === 'ku'
      ? hourlyVerse.tafsirSourceKu
      : hourlyVerse.tafsirSource;

  return (
    <div className="space-y-5 pb-28 pt-1" dir={dir}>
      
      {/* Top Greeting & Calendar Bar (Without old Bismillah / Ra'd phrases) */}
      <div className={`relative overflow-hidden rounded-3xl border p-5 sm:p-6 shadow-2xl transition-all duration-300 ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-[#201d18] via-[#191714] to-[#141311] border-amber-500/20'
          : 'bg-gradient-to-br from-[#fffdf7] via-[#faf4e6] to-[#f5eddb] border-amber-600/30'
      }`}>
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-amber-400/8 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
              theme === 'dark'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-amber-100 border-amber-400 text-amber-900'
            }`}>
              <img
                src={OFFICIAL_APP_LOGO_URL}
                alt={t.appName}
                className="w-4 h-4 rounded-sm object-contain bg-white p-0.5"
              />
              {isMorning ? t.morningGreeting : isEvening ? t.eveningGreeting : t.generalGreeting}
            </span>

            {/* Hijri & Gregorian Date Side-by-Side Pill + Swap & Converter Trigger */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs transition-all ${
                  theme === 'dark'
                    ? 'bg-black/45 border-amber-500/30 text-neutral-100'
                    : 'bg-white/90 border-amber-500/40 text-stone-900 shadow-xs'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-bold text-amber-400 dark:text-amber-300">
                  {localizedWeekday}
                </span>
                <span className="opacity-40">|</span>
                {/* Primary Date */}
                <button
                  type="button"
                  onClick={() => setPrimaryCalendar(prev => (prev === 'hijri' ? 'gregorian' : 'hijri'))}
                  className={`font-extrabold transition-colors cursor-pointer ${
                    theme === 'dark' ? 'text-amber-200 hover:text-amber-100' : 'text-amber-900 hover:text-amber-700'
                  }`}
                  title="اضغط للتبديل بين الهجري والميلادي"
                >
                  {primaryCalendar === 'hijri' ? hijriDisplayStr : gregorianDisplayStr}
                </button>

                {/* Swap Icon Button */}
                <button
                  type="button"
                  onClick={() => setPrimaryCalendar(prev => (prev === 'hijri' ? 'gregorian' : 'hijri'))}
                  className={`p-1 rounded-lg border transition-all active:scale-90 cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                      : 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                  }`}
                  title="تبديل عرض التاريخ الهجري والميلادي"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                </button>

                {/* Secondary Date Side-by-Side */}
                <button
                  type="button"
                  onClick={() => setPrimaryCalendar(prev => (prev === 'hijri' ? 'gregorian' : 'hijri'))}
                  className={`font-semibold transition-colors cursor-pointer ${
                    theme === 'dark' ? 'text-neutral-300 hover:text-amber-200' : 'text-stone-600 hover:text-amber-900'
                  }`}
                  title="اضغط للتبديل بين الهجري والميلادي"
                >
                  {primaryCalendar === 'hijri' ? gregorianDisplayStr : hijriDisplayStr}
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Hijri <-> Gregorian Date Converter Panel */}
          {isConverterOpen && (
            <div className={`mt-4 p-4 rounded-2xl border transition-all animate-fade-in ${
              theme === 'dark'
                ? 'bg-black/55 border-amber-500/30 text-neutral-100'
                : 'bg-white/95 border-amber-400/50 text-stone-900 shadow-md'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-black/10 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs sm:text-sm font-extrabold">
                    تحويل التاريخ بين الهجري والميلادي
                  </h4>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConvertDirection('g2h')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      convertDirection === 'g2h'
                        ? 'bg-amber-500 text-neutral-950 shadow-xs'
                        : theme === 'dark'
                        ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    من ميلادي إلى هجري
                  </button>
                  <button
                    type="button"
                    onClick={() => setConvertDirection('h2g')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      convertDirection === 'h2g'
                        ? 'bg-amber-500 text-neutral-950 shadow-xs'
                        : theme === 'dark'
                        ? 'bg-white/5 text-neutral-300 hover:bg-white/10'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    من هجري إلى ميلادي
                  </button>
                  <button
                    type="button"
                    onClick={handleResetConverterToToday}
                    className={`p-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-white/5 border-white/10 text-neutral-300 hover:text-amber-300'
                        : 'bg-stone-100 border-stone-200 text-stone-700 hover:text-amber-900'
                    }`}
                    title="تاريخ اليوم"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {convertDirection === 'g2h' ? (
                <div className="grid grid-cols-3 gap-2.5 mb-3">
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">اليوم (ميلادي)</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={gDay}
                      onChange={(e) => setGDay(parseInt(e.target.value, 10) || 1)}
                      className={`w-full rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold text-center focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">الشهر (ميلادي)</label>
                    <select
                      value={gMonth}
                      onChange={(e) => setGMonth(parseInt(e.target.value, 10))}
                      className={`w-full rounded-xl border px-2 py-1.5 text-xs sm:text-sm font-bold focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    >
                      {(GREGORIAN_MONTHS_BY_LANG[language] || GREGORIAN_MONTHS_BY_LANG.ar).map((mName, idx) => (
                        <option key={mName} value={idx + 1}>
                          {idx + 1} - {mName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">السنة (ميلادي)</label>
                    <input
                      type="number"
                      min={1900}
                      max={2100}
                      value={gYear}
                      onChange={(e) => setGYear(parseInt(e.target.value, 10) || 2026)}
                      className={`w-full rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold text-center focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 mb-3">
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">اليوم (هجري)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={hDay}
                      onChange={(e) => setHDay(parseInt(e.target.value, 10) || 1)}
                      className={`w-full rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold text-center focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">الشهر (هجري)</label>
                    <select
                      value={hMonth}
                      onChange={(e) => setHMonth(parseInt(e.target.value, 10))}
                      className={`w-full rounded-xl border px-2 py-1.5 text-xs sm:text-sm font-bold focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    >
                      {(HIJRI_MONTHS_BY_LANG[language] || HIJRI_MONTHS_BY_LANG.ar).map((mName, idx) => (
                        <option key={mName} value={idx + 1}>
                          {idx + 1} - {mName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] opacity-75 mb-1 font-medium">السنة (هجري)</label>
                    <input
                      type="number"
                      min={1350}
                      max={1500}
                      value={hYear}
                      onChange={(e) => setHYear(parseInt(e.target.value, 10) || 1448)}
                      className={`w-full rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold text-center focus:outline-none ${
                        theme === 'dark'
                          ? 'bg-neutral-900 border-white/15 text-white focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Result Bar */}
              <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                theme === 'dark'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}>
                <span className="font-semibold">
                  النتيجة الموافقة ({convertedResult.weekday}):
                </span>
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <span className={convertDirection === 'g2h' ? 'text-amber-400 dark:text-amber-300' : ''}>
                    {convertedResult.hijriFormatted}
                  </span>
                  <span className="opacity-40">•</span>
                  <span className={convertDirection === 'h2g' ? 'text-amber-400 dark:text-amber-300' : ''}>
                    {convertedResult.gregorianFormatted}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Adhkar Recommendation Banner */}
          <div className="mt-3.5 pt-3 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span className={`text-xs ${theme === 'dark' ? 'text-neutral-200' : 'text-stone-800'}`}>
                {language === 'en'
                  ? (isMorning ? 'Time for Morning Adhkar' : isEvening ? 'Time for Evening Adhkar' : 'Keep your tongue moist with the remembrance of Allah')
                  : language === 'tr'
                  ? (isMorning ? 'Sabah Zikirleri Vakti' : isEvening ? 'Akşam Zikirleri Vakti' : 'Dilinizi Allah’ın Zikriyle Meşgul Edin')
                  : language === 'ku'
                  ? (isMorning ? 'کاتی زیکرەکانی بەیانیانە' : isEvening ? 'کاتی زیکرەکانی ئێوارانە' : 'دەم و زمانت بە یادی خوا ئاوەدان بکەرەوە')
                  : (isMorning ? 'حان وقت أذكار الصباح المباركة' : isEvening ? 'حان وقت أذكار المساء وحفظ الليل' : 'حافظ على أذكار اليوم والليلة')}
              </span>
            </div>
            <button
              onClick={() => setCurrentView('adhkar')}
              className={`text-xs font-bold flex items-center gap-1 underline underline-offset-4 cursor-pointer ${
                theme === 'dark' ? 'text-amber-300 hover:text-amber-100' : 'text-amber-800 hover:text-amber-950'
              }`}
            >
              <span>{t.adhkar}</span>
              <ArrowLeft className={`w-3 h-3 ${!isRtl ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Next Prayer Card Widget + Compact Collapsible Night Times Bar OR Location Prompt */}
      {selectedCity && prayerData ? (
        <div className="space-y-2.5">
          <div
            onClick={() => setCurrentView('prayer')}
            className={`cursor-pointer group relative overflow-hidden rounded-3xl border p-5 transition-all duration-300 shadow-xl ${
              theme === 'dark'
                ? 'bg-neutral-900/80 hover:bg-neutral-900 border-amber-500/20'
                : 'bg-white hover:bg-amber-50/50 border-amber-900/15'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl border ${
                  theme === 'dark' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${theme === 'dark' ? 'text-neutral-200' : 'text-stone-900'}`}>
                    {t.nextPrayer}: <span className={`${theme === 'dark' ? 'text-amber-300 font-extrabold' : 'text-amber-800 font-black'}`}>{localizePrayerName(prayerData.nextPrayer)}</span>
                    <span className="font-mono text-xs opacity-75 ms-2">({localizeTimeString(prayerData.nextPrayerTime, language)})</span>
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-stone-500'}`}>
                    {t.timeRemainingPrefix}{localizeDurationString(prayerData.timeRemaining, language)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCitySelector();
                  }}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors flex items-center gap-1 cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-amber-500/10 text-amber-200 border-amber-500/30 hover:bg-amber-500/20'
                      : 'bg-amber-50 text-amber-900 border-amber-300/80 hover:bg-amber-100'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="font-bold max-w-[150px] sm:max-w-[200px] truncate">
                    {(() => {
                      if (selectedCity.selectionMethod === 'gps' || selectedCity.id.startsWith('gps-')) {
                        return formatGpsDisplayLabel(selectedCity, language);
                      }
                      const cName = getLocalizedCityName(selectedCity, language);
                      const coName = getLocalizedCountryName(selectedCity, language);
                      return coName ? `${cName} · ${coName}` : cName;
                    })()}
                  </span>
                </button>

                <span className={`text-xs px-2.5 py-1 rounded-full border transition-colors flex items-center gap-1 ${
                  theme === 'dark'
                    ? 'bg-white/5 text-amber-200 border-white/10 group-hover:border-amber-500/40'
                    : 'bg-stone-100 text-amber-950 border-stone-200 group-hover:border-amber-400'
                }`}>
                  <span>{t.prayer}</span>
                  <ChevronLeft className={`w-3.5 h-3.5 ${!isRtl ? 'rotate-180' : ''}`} />
                </span>
              </div>
            </div>

            {/* Mini Prayer Times Grid in 12-Hour Format (6 Daily Times: الفجر، الشروق، الظهر، العصر، المغرب، العشاء) */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 text-center pt-1">
              {[
                { name: t.fajr, arName: 'الفجر', time: prayerData.fajr, isSunrise: false },
                { name: t.sunrise || 'الشروق', arName: 'الشروق', time: prayerData.sunrise, isSunrise: true },
                { name: t.dhuhr, arName: 'الظهر', time: prayerData.dhuhr, isSunrise: false },
                { name: t.asr, arName: 'العصر', time: prayerData.asr, isSunrise: false },
                { name: t.maghrib, arName: 'المغرب', time: prayerData.maghrib, isSunrise: false },
                { name: t.isha, arName: 'العشاء', time: prayerData.isha, isSunrise: false },
              ].map((item) => {
                const isTarget = prayerData.nextPrayer === item.arName || prayerData.nextPrayer.includes(item.arName);
                return (
                  <div
                    key={item.arName}
                    className={`py-2 px-1 rounded-xl border transition-all ${
                      isTarget
                        ? theme === 'dark'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold shadow-md shadow-amber-500/10'
                          : 'bg-amber-100 border-amber-500 text-amber-950 font-black shadow-sm'
                        : item.isSunrise
                          ? theme === 'dark'
                            ? 'bg-amber-950/25 border-amber-500/25 text-amber-200/90'
                            : 'bg-amber-50/70 border-amber-300/70 text-amber-900'
                          : theme === 'dark'
                            ? 'bg-black/40 border-white/5 text-neutral-400'
                            : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    <div className="text-[11px] mb-0.5 flex items-center justify-center gap-1">
                      <span>{item.name}</span>
                    </div>
                    <div className="text-[11px] sm:text-xs font-bold tracking-tight font-mono">{localizeTimeString(item.time, language)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Full-Width Collapsible Night Times Bar directly beneath Prayer Times */}
          <NightTimesCard
            selectedCity={selectedCity}
            prayerSettings={prayerSettings}
            theme={theme}
            language={language}
            currentTime={currentDate}
            compact
          />
        </div>
      ) : (
        <div
          data-testid="home-location-prompt-card"
          className={`rounded-3xl border p-5 sm:p-6 shadow-lg space-y-3.5 ${
            theme === 'dark'
              ? 'bg-neutral-900/80 border-amber-500/25 text-neutral-100'
              : 'bg-white border-amber-900/15 text-stone-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className={`p-2.5 rounded-2xl border shrink-0 ${
              theme === 'dark'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}>
              <MapPin className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold">
                {language === 'en'
                  ? 'Select Your City for Prayer Times'
                  : language === 'tr'
                  ? 'Namaz Vakitleri İçin Şehrinizi Seçin'
                  : language === 'ku'
                  ? 'شارەکەت هەڵبژێرە بۆ کاتەکانی نوێژ'
                  : 'اختر مدينتك لعرض مواقيت الصلاة'}
              </h3>
              <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-neutral-400' : 'text-stone-600'}`}>
                {language === 'en'
                  ? 'No city has been selected yet. Use GPS or pick your city manually to calculate accurate prayer times, countdown, and night times for your location.'
                  : language === 'tr'
                  ? 'Henüz bir şehir seçilmedi. Konumunuza özel namaz vakitleri, geri sayım ve gece vakitleri için GPS kullanın veya şehrinizi manuel olarak seçin.'
                  : language === 'ku'
                  ? 'هێشتا هیچ شارێک هەڵنەبژێردراوە. GPS بەکاربهێنە یان شارەکەت بە دەستی هەڵبژێرە بۆ هەژمارکردنی وردی کاتەکانی نوێژ و کاتەکانی شەو.'
                  : 'لم يتم اختيار مدينة بعد. حدّد موقعك عبر GPS أو اختر مدينتك يدوياً لحساب مواقيت الصلاة والعد التنازلي وأوقات الليل بدقة لموقعك.'}
              </p>
            </div>
          </div>

          {homeGpsError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2 font-medium">
              {homeGpsError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="home-gps-btn"
              onClick={handleHomeGpsDetect}
              disabled={homeGpsLoading}
              className="flex-1 min-w-[160px] py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
            >
              <Navigation className={`w-4 h-4 ${homeGpsLoading ? 'animate-spin' : ''}`} />
              <span>
                {homeGpsLoading
                  ? language === 'en'
                    ? 'Detecting GPS...'
                    : language === 'tr'
                    ? 'GPS belirleniyor...'
                    : language === 'ku'
                    ? 'دیاریکردنی GPS...'
                    : 'جاري تحديد موقعك...'
                  : language === 'en'
                  ? 'Use my GPS location'
                  : language === 'tr'
                  ? 'GPS Konumumu Kullan'
                  : language === 'ku'
                  ? 'بەکارهێنانی شوێنەکەم (GPS)'
                  : 'استخدام موقعي GPS'}
              </span>
            </button>

            <button
              type="button"
              data-testid="home-choose-city-btn"
              onClick={onOpenCitySelector}
              className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
                theme === 'dark'
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-200'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-400 text-amber-950'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>
                {language === 'en'
                  ? 'Choose City Manually'
                  : language === 'tr'
                  ? 'Şehri Manuel Seç'
                  : language === 'ku'
                  ? 'هەڵبژاردنی شار بە دەستی'
                  : 'اختيار المدينة يدوياً'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Hourly Quran Ayah & Reflection («آية وتدبر (تتجدد كل ساعة)» — Pure Reading & Reflection without Audio) */}
      <div className={`relative rounded-3xl border p-5 sm:p-6 shadow-lg transition-colors ${
        theme === 'dark' ? 'bg-[#1b1916] border-amber-500/20' : 'bg-[#fdfcf8] border-amber-900/15'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 border-b border-black/5 dark:border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className={`text-xs sm:text-sm font-extrabold tracking-wide ${
              theme === 'dark' ? 'text-amber-300' : 'text-amber-900'
            }`}>
              {language === 'en'
                ? 'Verse & Reflection (Updated Hourly)'
                : language === 'tr'
                ? 'Ayet ve Tefekkür (Saatlik Yenilenir)'
                : language === 'ku'
                ? 'ئایەت و تێڕامان (هەموو کاتژمێرێک نوێ دەبێتەوە)'
                : 'آية وتدبر (تتجدد كل ساعة)'}
            </h3>
          </div>

          <span className={`text-[11px] px-2.5 py-0.5 rounded-full border font-bold ${
            theme === 'dark'
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}>
            {localizedThemeBadge}
          </span>
        </div>

        {/* Ayah Text in Clear, Large Uthmani Quranic Script (Strictly Preserved in Arabic Across All Languages) */}
        <blockquote className="text-center py-3 px-2">
          <p
            data-quran-preserve="true"
            dir="rtl"
            className={`font-quran text-xl sm:text-2xl md:text-3xl leading-[2.2] ${
              theme === 'dark' ? 'text-amber-100' : 'text-stone-900 font-bold'
            }`}
          >
            ﴿ {hourlyVerse.ayahText} ﴾
          </p>

          {/* Surah Name and Verse Number Below the Ayah */}
          <div className={`mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-extrabold ${
            theme === 'dark'
              ? 'bg-black/50 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
          }`}>
            <span>{localizedSurahRef}</span>
          </div>
        </blockquote>

        {/* Distinct Contemplation (Tadabbur) Area Below the Ayah */}
        <div className={`mt-4 p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed space-y-2 ${
          theme === 'dark'
            ? 'bg-black/40 border-amber-500/20 text-neutral-200'
            : 'bg-amber-50/70 border-amber-200/90 text-stone-800'
        }`}>
          <div>
            <span className={`font-extrabold ${theme === 'dark' ? 'text-amber-300' : 'text-amber-900'}`}>
              {t.reflectionPrefix}
            </span>
            <span>{localizedExplanation}</span>
          </div>
          <div className={`text-[11px] font-semibold pt-1 border-t ${
            theme === 'dark'
              ? 'border-white/10 text-amber-400/80'
              : 'border-amber-200/80 text-amber-800/80'
          }`}>
            {localizedTafsirSource}
          </div>
        </div>
      </div>

      <button type="button" onClick={() => setIsDesignStudioOpen(true)} aria-label="فتح مستودع التصميم لمشاركة الآية" className="mt-4 flex w-full items-center justify-center gap-3 rounded-3xl border-2 border-amber-300 bg-gradient-to-l from-emerald-600 via-emerald-700 to-emerald-900 px-6 py-4 text-lg font-black text-white shadow-[0_18px_45px_rgba(6,95,70,.45)] transition hover:brightness-110 active:scale-[.99]"><Share2 className="h-6 w-6 text-amber-200" /><span>مستودع التصميم — شارك الآية فيديو</span></button><DesignStudioModal isOpen={isDesignStudioOpen} onClose={() => setIsDesignStudioOpen(false)} />{/* Services Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className={`text-base font-extrabold flex items-center gap-2 ${
            theme === 'dark' ? 'text-neutral-100' : 'text-stone-900'
          }`}>
            <span className="w-1.5 h-4 bg-amber-500 rounded-full" />
            {t.servicesTitle}
          </h3>
          <span className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-stone-500'}`}>
            {t.allFeaturesTitle}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 relative z-10">
          {quickFeatures.map((feat) => (
            <button
              key={feat.id}
              type="button"
              data-testid={(feat as { testId?: string }).testId}
              onClick={() => setCurrentView(feat.id)}
              className={`relative z-10 pointer-events-auto p-4 rounded-2xl border hover:scale-[1.02] active:scale-95 transition-all ${isRtl ? 'text-right' : 'text-left'} group flex flex-col justify-between shadow-lg h-36 cursor-pointer ${
                theme === 'dark' 
                  ? `bg-gradient-to-br ${feat.darkGradient}`
                  : `bg-gradient-to-br ${feat.lightGradient} shadow-stone-200`
              }`}
            >
              <div className={`p-2.5 rounded-xl border w-fit group-hover:scale-110 transition-transform ${
                theme === 'dark' ? 'bg-black/40 border-white/5' : 'bg-white/80 border-stone-200 shadow-sm'
              }`}>
                {feat.icon}
              </div>
              <div>
                <h4 className={`text-sm font-bold transition-colors ${
                  theme === 'dark' 
                    ? 'text-neutral-100 group-hover:text-amber-200' 
                    : 'text-stone-900 group-hover:text-amber-800'
                }`}>
                  {feat.title}
                </h4>
                {feat.desc && (
                  <p className={`text-[11px] mt-1 line-clamp-2 leading-relaxed ${
                    theme === 'dark' ? 'text-neutral-400' : 'text-stone-600'
                  }`}>
                    {feat.desc}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};
