import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  MapPin,
  Navigation,
  Check,
  Compass,
  Sliders,
  RotateCcw
} from 'lucide-react';
import {
  MAIN_CITIES_LIST,
  CityLocation,
  normalizeToMainCity
} from '../data/geoDatabase';
import {
  PrayerCalculationSettings,
  CALCULATION_METHODS,
  CalculationMethodKey
} from '../data/prayerCalculation';
import {
  GeoNamesIndex,
  detectHighAccuracyGpsLocation,
  formatCitySubPath,
  formatGpsDisplayLabel,
  getDefaultMethodForCountryCode,
  inferCountryCodeFromCity,
  loadGeoNamesDatabase,
  normalizeArabicForGeoSearch,
  searchGeoNamesCities
} from '../utils/geonamesService';
import { Language } from '../types';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import {
  getLocalizedCityName,
  getLocalizedCountryName,
  getLocalizedGovernorateName
} from '../utils/locationI18n';

interface CascadingLocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCity: CityLocation | null;
  onSelectCity: (city: CityLocation) => void;
  settings: PrayerCalculationSettings;
  onUpdateSettings: (settings: PrayerCalculationSettings) => void;
  theme?: 'dark' | 'light';
  language?: Language;
}

function normalizeArabicSearch(text: string): string {
  return normalizeArabicForGeoSearch(text);
}

export const CascadingLocationPickerModal: React.FC<CascadingLocationPickerModalProps> = ({
  isOpen,
  onClose,
  selectedCity,
  onSelectCity,
  settings,
  onUpdateSettings,
  theme = 'light',
  language = 'ar'
}) => {
  const isDark = theme === 'dark';
  const dir = getLanguageDir(language);
  const isRtl = isRtlLanguage(language);
  const [activeTab, setActiveTab] = useState<'cities' | 'methods'>('cities');
  const [searchQuery, setSearchQuery] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [localSettings, setLocalSettings] = useState<PrayerCalculationSettings>(settings);
  const [geoDb, setGeoDb] = useState<GeoNamesIndex | null>(null);
  const [geoDbLoading, setGeoDbLoading] = useState(false);

  const normalizedSelectedCity = useMemo(
    () => (selectedCity ? normalizeToMainCity(selectedCity) : null),
    [selectedCity]
  );

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  // Reset the compact picker when it opens; loading search data must not clear input.
  useEffect(() => {
    if (!isOpen) return;
    setGpsError(null);
    setSearchQuery('');
    setActiveTab('cities');
  }, [isOpen]);

  // Lazy-load local GeoNames cities5000 when the picker opens.
  useEffect(() => {
    if (!isOpen || geoDb) return;
    let cancelled = false;
    setGeoDbLoading(true);
    void loadGeoNamesDatabase()
      .then((db) => {
        if (!cancelled && db) setGeoDb(db);
      })
      .finally(() => {
        if (!cancelled) setGeoDbLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, geoDb]);

  // Keep the compact city card empty until the user explicitly searches.
  const visibleCities = useMemo(() => {
    const rawQuery = searchQuery.trim();
    if (!rawQuery) return [];
    if (geoDb) {
      const gnResults = searchGeoNamesCities(geoDb, rawQuery, 60);
      if (gnResults.length > 0) return gnResults;
    }
    const q = normalizeArabicSearch(rawQuery);
    return MAIN_CITIES_LIST.filter((city) => {
      const nameNorm = normalizeArabicSearch(city.name);
      const nameEnNorm = city.nameEn.toLowerCase();
      const localNameNorm = normalizeArabicSearch(getLocalizedCityName(city, language));
      const govNorm = normalizeArabicSearch(city.governorate);
      const countryNorm = normalizeArabicSearch(city.country);
      const countryEnNorm = city.countryEn.toLowerCase();
      const localCountryNorm = normalizeArabicSearch(getLocalizedCountryName(city, language));
      return (
        nameNorm.includes(q) ||
        nameEnNorm.includes(q) ||
        localNameNorm.includes(q) ||
        govNorm.includes(q) ||
        countryNorm.includes(q) ||
        countryEnNorm.includes(q) ||
        localCountryNorm.includes(q)
      );
    })
      .sort((a, b) => {
        const aExact =
          normalizeArabicSearch(getLocalizedCityName(a, language)).startsWith(q) ||
          normalizeArabicSearch(a.name).startsWith(q)
            ? 0
            : 1;
        const bExact =
          normalizeArabicSearch(getLocalizedCityName(b, language)).startsWith(q) ||
          normalizeArabicSearch(b.name).startsWith(q)
            ? 0
            : 1;
        return aExact - bExact;
      })
      .slice(0, 60);
  }, [searchQuery, language, geoDb]);

  // High-accuracy GPS Auto-detect — NO IP geolocation ever
  const handleGPSDetect = async () => {
    setGpsLoading(true);
    setGpsError(null);
    const res = await detectHighAccuracyGpsLocation(language);
    setGpsLoading(false);
    if (res.ok) {
      onSelectCity(res.city);
      onClose();
    } else {
      setGpsError(res.errorMessage);
    }
  };

  const handleChooseCity = (city: CityLocation) => {
    const cc = inferCountryCodeFromCity(city);
    const enriched: CityLocation = {
      ...normalizeToMainCity(city),
      countryCode: cc || city.countryCode,
      defaultMethod: cc ? getDefaultMethodForCountryCode(cc) : city.defaultMethod,
      selectionMethod: 'manual'
    };
    // Let parent App.tsx auto-apply the country's default calculation method when city/country changes
    onSelectCity(enriched);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`box-border border rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl flex flex-col max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-24px)] ${
          isDark
            ? 'bg-[#181614] border-white/10 text-neutral-100'
            : 'bg-[#faf7f0] border-stone-300/80 text-stone-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-black/10 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
                اختيار المدينة والموقع الجغرافي
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                اختر المدينة أو المحافظة الرئيسية فقط — يشمل تلقائياً جميع مناطقها
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-neutral-500 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two Clean Tabs: Cities | Calculation Methods */}
        <div className="flex items-center gap-1.5 p-1 my-3 bg-stone-200/60 dark:bg-black/30 rounded-2xl border border-black/5 dark:border-white/5 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('cities')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'cities'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>اختيار المدينة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('methods')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'methods'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>طرق الحساب</span>
          </button>
        </div>

        {/* Tab 1: Simple Main-City Selector */}
        {activeTab === 'cities' && (
          <div className="flex flex-col min-h-0 space-y-3">
            {/* Instant Global City Search (GeoNames cities5000 + Arabic normalization) */}
            <div className="relative shrink-0 space-y-1">
              <div className="relative">
                <input
                  type="text"
                  placeholder="ابحث عن مدينة، قضاء، محافظة أو دولة (مثل: الرمادي، عمّان، القاهرة...)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className={`w-full pr-10 pl-9 py-3 rounded-2xl border text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/40 ${
                    isDark
                      ? 'bg-black/50 border-neutral-800 text-neutral-100 placeholder-neutral-500'
                      : 'bg-white border-neutral-300 text-stone-900 placeholder-stone-400'
                  }`}
                />
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="مسح البحث"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {geoDbLoading && searchQuery.trim().length > 0 && (
                <p className="text-[10px] text-amber-600 dark:text-amber-400 px-2">
                  جاري تحميل قاعدة المدن العالمية (GeoNames) للبحث الموسّع...
                </p>
              )}
            </div>

            {/* One-tap GPS Auto-Detection */}
            <button
              type="button"
              data-testid="modal-gps-detect-btn"
              onClick={handleGPSDetect}
              disabled={gpsLoading}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-500/20 transition-all active:scale-[0.99] shrink-0 cursor-pointer"
            >
              <Navigation className={`w-4 h-4 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>
                {gpsLoading
                  ? language === 'en'
                    ? 'Detecting your GPS location...'
                    : language === 'tr'
                    ? 'GPS konumunuz belirleniyor...'
                    : language === 'ku'
                    ? 'شوێنی GPS دیاری دەکرێت...'
                    : 'جاري تحديد موقعك عبر GPS...'
                  : language === 'en'
                  ? 'Use my GPS location'
                  : language === 'tr'
                  ? 'GPS Konumumu Kullan'
                  : language === 'ku'
                  ? 'بەکارهێنانی شوێنەکەم (GPS)'
                  : 'استخدام موقعي GPS'}
              </span>
            </button>
            {gpsError && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 text-center font-medium shrink-0 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                {gpsError}
              </p>
            )}

            {/* Main Cities List */}
            {searchQuery.trim() && (
            <div className="max-h-[34dvh] min-h-0 overflow-y-auto custom-scrollbar space-y-1.5 pl-1">
              {visibleCities.length > 0 ? (
                visibleCities.map((city) => {
                  const isGeoNamesRow = city.id.startsWith('gn-');
                  const isActive = Boolean(
                    normalizedSelectedCity &&
                      (normalizedSelectedCity.id === city.id ||
                        (normalizedSelectedCity.name === city.name &&
                          normalizedSelectedCity.country === city.country))
                  );
                  const localizedCity = isGeoNamesRow
                    ? language === 'en'
                      ? city.nameEn
                      : city.name
                    : getLocalizedCityName(city, language);
                  const localizedCountry = isGeoNamesRow
                    ? language === 'en'
                      ? city.countryEn
                      : city.country
                    : getLocalizedCountryName(city, language);
                  const localizedGov = isGeoNamesRow
                    ? language === 'en'
                      ? city.governorateEn
                      : city.governorate
                    : getLocalizedGovernorateName(city, language);
                  const subtitle = isGeoNamesRow
                    ? formatCitySubPath(city, language) || localizedCountry
                    : localizedGov && localizedGov !== localizedCity
                    ? `${localizedGov}، ${localizedCountry}`
                    : localizedCountry;

                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleChooseCity(city)}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3 rounded-2xl flex items-center justify-between border transition-all cursor-pointer ${
                        isActive
                          ? isDark
                            ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                            : 'bg-amber-100/80 border-amber-500 text-amber-950'
                          : isDark
                          ? 'bg-neutral-900/40 hover:bg-neutral-900 border-white/5 text-neutral-200'
                          : 'bg-white hover:bg-amber-50/40 border-stone-200 text-stone-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">
                          {localizedCity}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 truncate ${
                            isDark ? 'text-neutral-400' : 'text-stone-500'
                          }`}
                        >
                          {subtitle}
                          {city.tzIana ? ` · ${city.tzIana}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                            <Check className="w-4 h-4" />
                            <span>مختارة</span>
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-medium ${
                              isDark ? 'text-neutral-400' : 'text-stone-500'
                            }`}
                          >
                            اختيار
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div
                  className={`text-center py-10 text-xs ${
                    isDark ? 'text-neutral-400' : 'text-stone-500'
                  }`}
                >
                  {language === 'en'
                    ? `No city found matching "${searchQuery}". Try typing the main city or province name.`
                    : language === 'tr'
                    ? `"${searchQuery}" ile eşleşen şehir bulunamadı. Ana şehir veya il adını yazmayı deneyin.`
                    : language === 'ku'
                    ? `هیچ شارێک بە ناوی «${searchQuery}» نەدۆزرایەوە. ناوی شاری سەرەکی یان پارێزگا بنووسە.`
                    : `لم نعثر على مدينة باسم «${searchQuery}». جرّب كتابة اسم المدينة الرئيسية أو المحافظة.`}
                </div>
              )}
            </div>
            )}

            <div
              className={`rounded-2xl border px-3.5 py-3 text-xs font-bold flex items-center gap-2 ${
                isDark
                  ? 'bg-black/35 border-white/10 text-neutral-200'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="truncate">
                {normalizedSelectedCity
                  ? formatGpsDisplayLabel(normalizedSelectedCity, language)
                  : language === 'en'
                  ? 'No city selected'
                  : language === 'tr'
                  ? 'Şehir seçilmedi'
                  : language === 'ku'
                  ? 'شارێک هەڵنەبژێردراوە'
                  : 'لم تُحدَّد مدينة بعد'}
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Calculation Methods & Juristic Settings */}
        {activeTab === 'methods' && (
          <div className="space-y-4 overflow-y-auto pr-1 flex-1 py-1 text-xs">
            {/* Calculation Method */}
            <div className="space-y-1.5">
              <label className="font-bold text-amber-700 dark:text-amber-300">
                طريقة الحساب الفلكية المعتمدة:
              </label>
              <select
                value={localSettings.method}
                onChange={(e) =>
                  setLocalSettings((prev) => ({
                    ...prev,
                    method: e.target.value as CalculationMethodKey
                  }))
                }
                className={`w-full px-3 py-2.5 rounded-2xl border font-bold text-xs ${
                  isDark
                    ? 'bg-black/60 border-neutral-800 text-neutral-100'
                    : 'bg-white border-neutral-300 text-stone-900'
                }`}
              >
                {Object.entries(CALCULATION_METHODS).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.name} ({config.nameEn})
                  </option>
                ))}
              </select>
            </div>

            {/* Asr Juristic Method */}
            <div className="space-y-1.5">
              <label className="font-bold text-amber-700 dark:text-amber-300">
                مذهب حساب وقت صلاة العصر:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings((prev) => ({ ...prev, asrMethod: 'Standard' }))
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    localSettings.asrMethod === 'Standard'
                      ? 'bg-amber-600 text-white font-bold border-amber-500'
                      : isDark
                      ? 'bg-black/30 border-white/5 text-neutral-400'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  <div className="font-bold">الجمهور (شافعي / مالكي / حنبلي)</div>
                  <div className="text-[10px] opacity-80 mt-0.5">ظل الشيء مثله</div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings((prev) => ({ ...prev, asrMethod: 'Hanafi' }))
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    localSettings.asrMethod === 'Hanafi'
                      ? 'bg-amber-600 text-white font-bold border-amber-500'
                      : isDark
                      ? 'bg-black/30 border-white/5 text-neutral-400'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  <div className="font-bold">المذهب الحنفي</div>
                  <div className="text-[10px] opacity-80 mt-0.5">ظل الشيء مثليه</div>
                </button>
              </div>
            </div>

            {/* Manual Minute Adjustments */}
            <div
              className={`space-y-2 pt-2 border-t ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <label className="font-bold text-amber-700 dark:text-amber-300">
                  تعديل يدوي بالدقائق (+ أو -):
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings((prev) => ({
                      ...prev,
                      manualOffsets: {
                        fajr: 0,
                        sunrise: 0,
                        dhuhr: 0,
                        asr: 0,
                        maghrib: 0,
                        isha: 0
                      }
                    }))
                  }
                  className={`text-[11px] hover:underline flex items-center gap-1 font-bold cursor-pointer ${
                    isDark ? 'text-amber-400' : 'text-amber-800'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>إعادة ضبط للأصفار</span>
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map(
                  (prayer) => {
                    const names: Record<string, string> = {
                      fajr: 'الفجر',
                      sunrise: 'الشروق',
                      dhuhr: 'الظهر',
                      asr: 'العصر',
                      maghrib: 'المغرب',
                      isha: 'العشاء'
                    };
                    return (
                      <div
                        key={prayer}
                        className={`p-2 rounded-xl border space-y-1 ${
                          isDark
                            ? 'bg-black/40 border-white/5'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div
                          className={`text-[10px] ${
                            isDark ? 'text-neutral-400' : 'text-stone-600'
                          }`}
                        >
                          {names[prayer]}
                        </div>
                        <input
                          type="number"
                          value={localSettings.manualOffsets[prayer]}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            setLocalSettings((prev) => ({
                              ...prev,
                              manualOffsets: { ...prev.manualOffsets, [prayer]: val }
                            }));
                          }}
                          className={`w-full text-center py-1 rounded-lg border font-mono text-xs font-bold ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-amber-300'
                              : 'bg-stone-50 border-stone-200 text-amber-900'
                          }`}
                        />
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onUpdateSettings(localSettings);
                onClose();
              }}
              className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-[0.99] mt-3 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>حفظ الإعدادات وطريقة الحساب</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
