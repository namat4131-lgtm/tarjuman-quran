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
  Settings2
} from 'lucide-react';
import { IslamicCrescent } from '../components/IslamicIcons';
import { CityLocation } from '../data/geoDatabase';
import { 
  calculatePrecisePrayerTimes, 
  formatDateTo12HourArabic, 
  PrayerCalculationSettings, 
  DEFAULT_PRAYER_SETTINGS,
  CALCULATION_METHODS
} from '../data/prayerCalculation';
import { getHijriDate } from '../data/prayerData';
import { ViewType, Theme } from '../types';

interface PrayerTimesViewProps {
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  setCurrentView: (view: ViewType) => void;
  onOpenCitySelector?: () => void;
  prayerSettings?: PrayerCalculationSettings;
  theme?: Theme;
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({
  selectedCity,
  setCurrentView,
  onOpenCitySelector,
  prayerSettings = DEFAULT_PRAYER_SETTINGS,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isAdhanEnabled, setIsAdhanEnabled] = useState(true);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const prayerData = calculatePrecisePrayerTimes(selectedCity, currentTime, prayerSettings);
  const hijri = getHijriDate();
  const currentMethodConfig = CALCULATION_METHODS[prayerSettings.method] || CALCULATION_METHODS.Egypt;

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
      desc: `الصلاة الوسطى (${prayerSettings.asrMethod === 'Hanafi' ? 'المذهب الحنفي' : 'مذهب الجمهور'})`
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
    <div className="space-y-4 pb-28 pt-1" dir="rtl">
      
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
              {selectedCity.name} · {selectedCity.country}
            </span>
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
            <span className={`font-mono ${isLight ? 'text-stone-900' : 'text-white'}`}>({prayerData.nextPrayerTime})</span>
          </p>
          <h2
            className={`text-3xl sm:text-4xl font-extrabold ${
              isLight
                ? 'text-stone-900'
                : 'text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-white'
            }`}
          >
            {isNextSunrise ? 'وقت الشروق' : `صلاة ${prayerData.nextPrayer}`}
          </h2>
          <div
            className={`inline-block mt-3 px-4 py-1.5 rounded-full border text-xs font-bold ${
              isLight
                ? 'bg-amber-100/90 border-amber-300 text-amber-900'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {isNextSunrise ? `متبقي على الشروق: ${prayerData.timeRemaining}` : `متبقي على الأذان: ${prayerData.timeRemaining}`}
          </div>
        </div>

        {/* Current Time and Hijri in Strict 12-Hour Format */}
        <div
          className={`mt-5 pt-3.5 border-t flex items-center justify-between text-xs relative z-10 ${
            isLight ? 'border-amber-200/80 text-stone-600' : 'border-white/10 text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono">
            <Clock className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span>الوقت الآن: {formatDateTo12HourArabic(currentTime)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span>{hijri.day} {hijri.monthName} {hijri.year} هـ</span>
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
          <span className={`font-bold ${isLight ? 'text-stone-900' : 'text-neutral-200'}`}>{currentMethodConfig.name}</span>
        </div>
        <div className={`font-mono text-[11px] ${isLight ? 'text-amber-800 font-semibold' : 'text-amber-300/80'}`}>
          {selectedCity.lat.toFixed(4)}°N, {selectedCity.lng.toFixed(4)}°E (UTC+{selectedCity.timezone})
        </div>
      </div>

      {/* Quick Navigation to Qibla via Chrome Custom Tabs */}
      <button
        type="button"
        onClick={() => setCurrentView('qibla')}
        className={`w-full text-right relative z-10 pointer-events-auto cursor-pointer flex items-center justify-between p-4 rounded-2xl border transition-all shadow-sm active:scale-[0.99] ${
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
            جدول مواقيت الصلاة اليومية بتوقيت {selectedCity.name}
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

              {/* 12-Hour format (e.g. 04:35 ص, 12:15 م) */}
              <div
                className={`text-left font-mono font-bold text-base sm:text-lg tracking-tight ${
                  isLight ? 'text-amber-900' : 'text-amber-200'
                }`}
              >
                {p.time}
              </div>
            </div>
          );
        })}

        {/* Sunnah Qiyam Al-Layl Note */}
        <div
          className={`mt-3 flex items-center justify-between p-3 rounded-2xl border text-xs ${
            isLight
              ? 'bg-emerald-50/90 border-emerald-200 text-stone-800'
              : 'bg-emerald-950/20 border-emerald-500/20 text-neutral-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`p-1.5 rounded-lg border ${
                isLight
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              }`}
            >
              <IslamicCrescent className="w-4 h-4" />
            </div>
            <div>
              <span className={`font-bold ${isLight ? 'text-emerald-900' : 'text-emerald-200'}`}>
                قيام الليل (الثلث الأخير):{' '}
              </span>
              <span className={isLight ? 'text-stone-600' : 'text-neutral-400'}>
                نافلة مستحبة وساعة استجابة الدعاء
              </span>
            </div>
          </div>
          <span className={`font-mono font-bold text-sm ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
            {prayerData.qiyam}
          </span>
        </div>
      </div>

    </div>
  );
};
