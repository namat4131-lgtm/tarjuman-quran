import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  MapPin, 
  Compass, 
  VolumeX, 
  Bell, 
  Calendar, 
  Sun,
  Sunset,
  Moon,
  ChevronDown,
  Sliders,
  Settings2,
  Navigation
} from 'lucide-react';
import { NightTimesCard } from '../components/NightTimesCard';
import { CityLocation, buildGpsCityLocation } from '../data/geoDatabase';
import { 
  calculatePrecisePrayerTimes, 
  getCityCalendarDate,
  PrayerCalculationSettings, 
  DEFAULT_PRAYER_SETTINGS,
  CALCULATION_METHODS
} from '../data/prayerCalculation';
import { ViewType, Theme, Language } from '../types';
import { getLanguageDir, isRtlLanguage, TRANSLATIONS } from '../utils/i18n';
import {
  formatLocalizedHijriDate,
  localizeTimeString,
  localizeDurationString
} from '../utils/surahNamesI18n';
import { getLocalizedCityName, getLocalizedCountryName } from '../utils/locationI18n';

interface PrayerTimesViewProps {
  selectedCity: CityLocation | null;
  onSelectCity: (city: CityLocation) => void;
  setCurrentView: (view: ViewType) => void;
  onOpenCitySelector?: () => void;
  prayerSettings?: PrayerCalculationSettings;
  theme?: Theme;
  language?: Language;
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({
  selectedCity,
  onSelectCity,
  setCurrentView,
  onOpenCitySelector,
  prayerSettings = DEFAULT_PRAYER_SETTINGS,
  theme = 'light',
  language = 'ar'
}) => {
  const isLight = theme === 'light';
  const dir = getLanguageDir(language);
  const isRtl = isRtlLanguage(language);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isAdhanEnabled, setIsAdhanEnabled] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleDirectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        language === 'en'
          ? 'Location services (GPS) are not supported in this browser. Please choose your city manually.'
          : language === 'tr'
          ? 'Bu tarayıcıda GPS desteklenmiyor. Lütfen şehrinizi manuel olarak seçin.'
          : language === 'ku'
          ? 'لەم وێبگەڕەدا GPS پشتگیری ناکرێت. تکایە شارەکەت بە دەستی هەڵبژێرە.'
          : 'خاصية تحديد الموقع (GPS) غير مدعومة في هذا المتصفح. يرجى اختيار مدينتك يدوياً.'
      );
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const tz = -new Date().getTimezoneOffset() / 60;
        onSelectCity(buildGpsCityLocation(pos.coords.latitude, pos.coords.longitude, tz));
      },
      (err) => {
        setGpsLoading(false);
        const isDenied = err && err.code === 1;
        setGpsError(
          isDenied
            ? language === 'en'
              ? 'Location permission was denied. Please choose your city manually.'
              : language === 'tr'
              ? 'Konum izni reddedildi. Lütfen şehrinizi manuel olarak seçin.'
              : language === 'ku'
              ? 'مۆڵەتی شوێن ڕەتکرایەوە. تکایە شارەکەت بە دەستی هەڵبژێرە.'
              : 'تم رفض إذن الموقع الجغرافي. يرجى اختيار مدينتك يدوياً.'
            : language === 'en'
            ? 'Could not determine your GPS location. Please choose your city manually.'
            : language === 'tr'
            ? 'GPS konumunuz belirlenemedi. Lütfen şehrinizi manuel olarak seçin.'
            : language === 'ku'
            ? 'نەتوانرا شوێنی GPS دیاری بکرێت. تکایە شارەکەت بە دەستی هەڵبژێرە.'
            : 'تعذر تحديد موقعك عبر GPS. يرجى اختيار مدينتك يدوياً.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  if (!selectedCity) {
    return (
      <div className="space-y-4 pb-28 pt-2" dir={dir} data-testid="prayer-location-prompt">
        <div
          className={`rounded-3xl border p-6 sm:p-8 text-center space-y-5 shadow-xl ${
            isLight
              ? 'bg-gradient-to-br from-[#fffdf9] via-[#f8f3e6] to-[#f1e8d4] border-amber-300/80 text-stone-900'
              : 'bg-gradient-to-br from-[#18201c] via-[#141a17] to-[#111513] border-amber-500/25 text-neutral-100'
          }`}
        >
          <div
            className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center ${
              isLight
                ? 'bg-amber-100 border-amber-300 text-amber-800'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            <MapPin className="w-7 h-7" />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {language === 'en'
                ? 'Choose Your Location'
                : language === 'tr'
                ? 'Konumunuzu Seçin'
                : language === 'ku'
                ? 'شوێنەکەت هەڵبژێرە'
                : 'اختر موقعك لعرض مواقيت الصلاة'}
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
              {language === 'en'
                ? 'Prayer times, countdowns, and night times are calculated accurately from your selected city or GPS coordinates. Please select your location to continue.'
                : language === 'tr'
                ? 'Namaz vakitleri, geri sayımlar ve gece vakitleri seçtiğiniz şehir veya GPS koordinatlarınıza göre hassas biçimde hesaplanır. Devam etmek için konumunuzu seçin.'
                : language === 'ku'
                ? 'کاتەکانی نوێژ و کاتژمێری ماوە و کاتەکانی شەو بە وردی بەپێی شاری هەڵبژێردراو یان GPS هەژمار دەکرێن. تکایە شوێنەکەت هەڵبژێرە.'
                : 'تُحسب مواقيت الصلاة والعد التنازلي وأوقات الليل بدقة من إحداثيات مدينتك المختارة أو موقعك عبر GPS. يرجى اختيار موقعك للمتابعة.'}
            </p>
          </div>

          {gpsError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-2xl px-4 py-2.5 max-w-md mx-auto font-medium">
              {gpsError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-1">
            <button
              type="button"
              data-testid="prayer-gps-btn"
              onClick={handleDirectGps}
              disabled={gpsLoading}
              className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
            >
              <Navigation className={`w-4 h-4 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>
                {gpsLoading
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
              data-testid="prayer-choose-city-btn"
              onClick={onOpenCitySelector}
              className={`w-full sm:flex-1 py-3 px-4 rounded-2xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
                isLight
                  ? 'bg-white hover:bg-amber-50 border-amber-400 text-amber-950'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-200'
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
      </div>
    );
  }

  const prayerData = calculatePrecisePrayerTimes(selectedCity, currentTime, prayerSettings);
  const cityCalendarDate = getCityCalendarDate(currentTime, prayerData.timezoneOffset);
  const hijriFormatted = formatLocalizedHijriDate(cityCalendarDate, language);
  const effectiveMethodKey =
    prayerSettings.hasCustomMethod && prayerSettings.method
      ? prayerSettings.method
      : selectedCity.defaultMethod || prayerSettings.method || DEFAULT_PRAYER_SETTINGS.method;
  const currentMethodConfig = CALCULATION_METHODS[effectiveMethodKey] || CALCULATION_METHODS.MWL;
  const t = TRANSLATIONS[language];
  const localizedCityName = getLocalizedCityName(selectedCity, language);
  const localizedCountryName = getLocalizedCountryName(selectedCity, language);
  const isGpsSelected = selectedCity.selectionMethod === 'gps' || selectedCity.id.startsWith('gps-');

  const localizePrayerName = (arName: string): string => {
    if (arName.includes('الفجر')) return t.fajr;
    if (arName.includes('الشروق')) return t.sunrise;
    if (arName.includes('الظهر')) return t.dhuhr;
    if (arName.includes('العصر')) return t.asr;
    if (arName.includes('المغرب')) return t.maghrib;
    if (arName.includes('العشاء')) return t.isha;
    return arName;
  };

  const isNextSunrise = prayerData.nextPrayer === 'الشروق';

  const prayerList = [
    {
      order: 1,
      name: 'الفجر',
      time: prayerData.fajr,
      isObligatory: true,
      badge: 'صلاة مفروضة',
      icon: <Moon className={`w-5 h-5 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />,
      desc: 'صلاة الصبح وقرآن الفجر المشهود'
    },
    {
      order: 2,
      name: 'الشروق',
      time: prayerData.sunrise,
      isObligatory: false,
      badge: 'وقت شروق الشمس — ليس صلاة مفروضة',
      icon: <Sun className={`w-5 h-5 ${isLight ? 'text-amber-600' : 'text-amber-300'}`} />,
      desc: 'بزوغ الشمس وانتهاء وقت صلاة الفجر'
    },
    {
      order: 3,
      name: 'الظهر',
      time: prayerData.dhuhr,
      isObligatory: true,
      badge: 'صلاة مفروضة',
      icon: <Sun className={`w-5 h-5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />,
      desc: 'زوال الشمس عن كبد السماء'
    },
    {
      order: 4,
      name: 'العصر',
      time: prayerData.asr,
      isObligatory: true,
      badge: 'صلاة مفروضة',
      icon: <Sun className={`w-5 h-5 ${isLight ? 'text-orange-600' : 'text-orange-400'}`} />,
      desc:
        language === 'en'
          ? `The Middle Prayer (${prayerSettings.asrMethod === 'Hanafi' ? 'Hanafi School' : 'Majority School'})`
          : language === 'tr'
          ? `Orta Namaz (${prayerSettings.asrMethod === 'Hanafi' ? 'Hanefi Mezhebi' : 'Cumhur Mezhebi'})`
          : language === 'ku'
          ? `نوێژی ناوەڕاست (${prayerSettings.asrMethod === 'Hanafi' ? 'مەزهەبی حەنەفی' : 'مەزهەبی زۆرینە'})`
          : `الصلاة الوسطى (${prayerSettings.asrMethod === 'Hanafi' ? 'المذهب الحنفي' : 'مذهب الجمهور'})`
    },
    {
      order: 5,
      name: 'المغرب',
      time: prayerData.maghrib,
      isObligatory: true,
      badge: 'صلاة مفروضة',
      icon: <Sunset className={`w-5 h-5 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />,
      desc: 'غروب الشمس وإفطار الصائمين'
    },
    {
      order: 6,
      name: 'العشاء',
      time: prayerData.isha,
      isObligatory: true,
      badge: 'صلاة مفروضة',
      icon: <Moon className={`w-5 h-5 ${isLight ? 'text-indigo-700' : 'text-indigo-400'}`} />,
      desc: 'غياب الشفق الأحمر وبداية الليل'
    }
  ];

  return (
    <div className="space-y-4 pb-28 pt-1" dir={dir}>
      
      {/* Top Banner Card */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-5 sm:p-6 shadow-2xl text-center ${
          isLight
            ? 'bg-gradient-to-br from-[#fffdf9] via-[#f8f3e6] to-[#f1e8d4] border-amber-300/80 shadow-stone-200/70'
            : 'bg-gradient-to-br from-[#18201c] via-[#141a17] to-[#111513] border-amber-500/20'
        }`}
      >
        <div
          className={`absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl pointer-events-none ${
            isLight ? 'bg-amber-400/20' : 'bg-amber-500/10'
          }`}
        />
        
        {/* City and Hijri Info */}
        <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
          <button
            onClick={onOpenCitySelector}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm active:scale-95 ${
              isLight
                ? 'bg-white hover:bg-amber-50/70 border-amber-300 text-stone-800'
                : 'bg-white/5 hover:bg-white/10 border-amber-500/30 text-amber-200'
            }`}
          >
            <MapPin className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span>
              {localizedCountryName ? `${localizedCityName} · ${localizedCountryName}` : localizedCityName}
            </span>
            {isGpsSelected && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono">
                GPS
              </span>
            )}
            <ChevronDown className={`w-3.5 h-3.5 ${isLight ? 'text-stone-500' : 'text-neutral-400'}`} />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenCitySelector}
              className={`p-2 rounded-xl border transition-colors ${
                isLight
                  ? 'bg-white hover:bg-stone-100 border-stone-200 text-stone-700 hover:text-amber-800'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-amber-300'
              }`}
              title="اختيار المدينة وطرق الحساب"
            >
              <Sliders className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsAdhanEnabled(!isAdhanEnabled)}
              className={`p-2 rounded-xl border transition-all ${
                isAdhanEnabled 
                  ? isLight
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : isLight
                  ? 'bg-white text-stone-400 border-stone-200'
                  : 'bg-white/5 text-neutral-400 border-white/5'
              }`}
              title="تفعيل تنبيهات الأذان"
            >
              {isAdhanEnabled ? <Bell className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Next Prayer Highlight with Strict 12-Hour Format */}
        <div className="py-2 relative z-10">
          <p className={`text-xs font-bold mb-1 ${isLight ? 'text-amber-800' : 'text-amber-300/80'}`}>
            {isNextSunrise ? 'الموعد القادم:' : 'الصلاة القادمة:'}{' '}
            <span className={`font-mono ${isLight ? 'text-stone-900' : 'text-white'}`}>({localizeTimeString(prayerData.nextPrayerTime, language)})</span>
          </p>
          <h2
            className={`text-3xl sm:text-4xl font-extrabold ${
              isLight
                ? 'text-stone-900'
                : 'text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-white'
            }`}
          >
            {isNextSunrise
              ? language === 'en'
                ? 'Sunrise Time'
                : language === 'tr'
                ? 'Güneş Doğuşu'
                : language === 'ku'
                ? 'کاتی خۆرهەڵاتن'
                : 'وقت الشروق'
              : language === 'en'
              ? `${localizePrayerName(prayerData.nextPrayer)} Prayer`
              : language === 'tr'
              ? `${localizePrayerName(prayerData.nextPrayer)} Namazı`
              : language === 'ku'
              ? `نوێژی ${localizePrayerName(prayerData.nextPrayer)}`
              : `صلاة ${prayerData.nextPrayer}`}
          </h2>
          <div
            className={`inline-block mt-3 px-4 py-1.5 rounded-full border text-xs font-bold ${
              isLight
                ? 'bg-amber-100/90 border-amber-300 text-amber-900'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {isNextSunrise
              ? language === 'en'
                ? `Time until Sunrise: ${localizeDurationString(prayerData.timeRemaining, language)}`
                : language === 'tr'
                ? `Güneş doğuşuna kalan: ${localizeDurationString(prayerData.timeRemaining, language)}`
                : language === 'ku'
                ? `ماوە بۆ خۆرهەڵاتن: ${localizeDurationString(prayerData.timeRemaining, language)}`
                : `متبقي على الشروق: ${localizeDurationString(prayerData.timeRemaining, language)}`
              : language === 'en'
              ? `Time until Adhan: ${localizeDurationString(prayerData.timeRemaining, language)}`
              : language === 'tr'
              ? `Ezana kalan: ${localizeDurationString(prayerData.timeRemaining, language)}`
              : language === 'ku'
              ? `ماوە بۆ بانگ: ${localizeDurationString(prayerData.timeRemaining, language)}`
              : `متبقي على الأذان: ${localizeDurationString(prayerData.timeRemaining, language)}`}
          </div>
        </div>

        {/* Current Time and Hijri */}
        <div
          className={`mt-5 pt-3.5 border-t flex items-center justify-between text-xs relative z-10 ${
            isLight ? 'border-amber-200/80 text-stone-600' : 'border-white/10 text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono">
            <Clock className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span>
              {language === 'en'
                ? `Current Time: ${localizeTimeString(prayerData.cityCurrentTime, language)}`
                : language === 'tr'
                ? `Şu Anki Saat: ${localizeTimeString(prayerData.cityCurrentTime, language)}`
                : language === 'ku'
                ? `کاتی ئێستا: ${localizeTimeString(prayerData.cityCurrentTime, language)}`
                : `الوقت الآن: ${localizeTimeString(prayerData.cityCurrentTime, language)}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span>{hijriFormatted}</span>
          </div>
        </div>
      </div>

      {/* Method & Coordinates Badge */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border text-xs ${
          isLight
            ? 'bg-white border-stone-200 text-stone-600 shadow-xs'
            : 'bg-black/40 border-white/5 text-neutral-400'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <Settings2 className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
          <span className={`font-bold ${isLight ? 'text-stone-900' : 'text-neutral-200'}`}>
            {language === 'en' ? currentMethodConfig.nameEn : currentMethodConfig.name}
          </span>
        </div>
        <div className={`font-mono text-[11px] ${isLight ? 'text-amber-800 font-semibold' : 'text-amber-300/80'}`}>
          {Math.abs(selectedCity.lat).toFixed(4)}°{selectedCity.lat >= 0 ? 'N' : 'S'},{' '}
          {Math.abs(selectedCity.lng).toFixed(4)}°{selectedCity.lng >= 0 ? 'E' : 'W'} (UTC
          {prayerData.timezoneOffset >= 0 ? '+' : ''}
          {prayerData.timezoneOffset})
        </div>
      </div>

      {/* Quick Navigation to Qibla via Chrome Custom Tabs */}
      <button
        type="button"
        onClick={() => setCurrentView('qibla')}
        className={`w-full ${isRtl ? 'text-right' : 'text-left'} relative z-10 pointer-events-auto cursor-pointer flex items-center justify-between p-4 rounded-2xl border transition-all shadow-sm active:scale-[0.99] ${
          isLight
            ? 'bg-white hover:bg-amber-50/40 border-stone-200 hover:border-amber-400'
            : 'bg-neutral-900/70 hover:bg-neutral-900 border-white/5 hover:border-amber-500/30'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border ${
              isLight
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h4 className={`text-sm font-bold ${isLight ? 'text-stone-900' : 'text-neutral-100'}`}>تحديد اتجاه القبلة (Google Qibla Finder)</h4>
            <p className={`text-xs ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              فتح محدد القبلة الرسمي من Google مباشرة عبر Chrome Custom Tabs
            </p>
          </div>
        </div>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
            isLight
              ? 'text-amber-900 bg-amber-100/80 border-amber-300'
              : 'text-amber-300 bg-amber-500/10 border-amber-500/20'
          }`}
        >
          فتح القبلة
        </span>
      </button>

      {/* Daily Prayer Schedule (6 Ordered Times: الفجر، الشروق، الظهر، العصر، المغرب، العشاء) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className={`text-sm font-bold ${isLight ? 'text-stone-900' : 'text-neutral-200'}`}>
            {language === 'en'
              ? `Daily Prayer Schedule — ${localizedCityName}`
              : language === 'tr'
              ? `${localizedCityName} Günlük Namaz Vakitleri`
              : language === 'ku'
              ? `خشتەی کاتەکانی نوێژی ڕۆژانە بە کاتی ${localizedCityName}`
              : `جدول مواقيت الصلاة اليومية بتوقيت ${localizedCityName}`}
          </h3>
          <span className={`text-[11px] font-medium ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>
            معتمدة وفق توقيت أهل السنة والجماعة
          </span>
        </div>

        {prayerList.map((p) => {
          const isTarget = prayerData.nextPrayer === p.name;
          const isSunriseRow = !p.isObligatory;
          return (
            <div
              key={p.name}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                isTarget
                  ? isLight
                    ? 'bg-gradient-to-r from-amber-100/90 via-amber-50 to-white border-amber-400 text-stone-900 font-bold shadow-md shadow-amber-200/60'
                    : 'bg-gradient-to-r from-amber-500/20 via-neutral-900 to-amber-950/20 border-amber-400/50 text-amber-200 font-bold shadow-md shadow-amber-500/10'
                  : isSunriseRow
                  ? isLight
                    ? 'bg-amber-50/60 border-amber-200 text-stone-800'
                    : 'bg-gradient-to-r from-amber-950/25 via-neutral-900/50 to-stone-900/50 border-amber-500/25 text-amber-100/90'
                  : isLight
                  ? 'bg-white border-stone-200 text-stone-800 shadow-xs'
                  : 'bg-neutral-900/60 border-white/5 text-neutral-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-xl border ${
                    isTarget
                      ? isLight
                        ? 'bg-amber-200/70 border-amber-400 text-amber-900'
                        : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : isSunriseRow
                      ? isLight
                        ? 'bg-amber-100 border-amber-300 text-amber-800'
                        : 'bg-amber-500/10 border-amber-400/30 text-amber-300'
                      : isLight
                      ? 'bg-stone-100 border-stone-200 text-stone-700'
                      : 'bg-black/40 border-white/5 text-neutral-400'
                  }`}
                >
                  {p.icon}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className={`text-sm font-bold ${isLight ? 'text-stone-900' : 'text-neutral-100'}`}>{p.name}</h4>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold ${
                        isSunriseRow
                          ? isLight
                            ? 'bg-amber-100 border-amber-300 text-amber-900'
                            : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                          : isLight
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      }`}
                    >
                      {p.badge}
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>{p.desc}</p>
                </div>
              </div>

              {/* Localized Prayer Time */}
              <div
                className={`${isRtl ? 'text-left' : 'text-right'} font-mono font-bold text-base sm:text-lg tracking-tight ${
                  isLight ? 'text-amber-900' : 'text-amber-200'
                }`}
              >
                {localizeTimeString(p.time, language)}
              </div>
            </div>
          );
        })}

        {/* Collapsible Night Times Card (أوقات الليل) */}
        <NightTimesCard
          selectedCity={selectedCity}
          prayerSettings={prayerSettings}
          theme={theme}
          language={language}
          currentTime={currentTime}
          className="mt-3"
        />
      </div>

    </div>
  );
};
