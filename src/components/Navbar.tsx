import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  Compass,
  Volume2,
  ChevronDown,
  Check,
  Palette,
} from 'lucide-react';
import { IslamicSkyCrescent, IslamicSkySun } from './IslamicIcons';
import { CityLocation } from '../data/geoDatabase';
import { ViewType, Theme, Language } from '../types';
import { TRANSLATIONS, OFFICIAL_APP_LOGO_URL, LANGUAGE_OPTIONS, isRtlLanguage } from '../utils/i18n';
import { getLocalizedCityName } from '../utils/locationI18n';

interface NavbarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  selectedCity: CityLocation | null;
  onOpenCitySelector: () => void;
  isPlayingAudio: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenThemesModal?: () => void;
  language: Language;
  onSelectLanguage: (lang: Language) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  selectedCity,
  onOpenCitySelector,
  isPlayingAudio,
  theme = 'light',
  onToggleTheme,
  onOpenThemesModal,
  language,
  onSelectLanguage,
}) => {
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];
  const isDark = theme === 'dark';

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj =
    LANGUAGE_OPTIONS.find((l) => l.code === language) || LANGUAGE_OPTIONS[0];
  const isRtl = isRtlLanguage(language);

  return (
    <header
      className="sticky top-0 z-40 backdrop-blur-xl border-b transition-colors duration-300 shadow-2xs pt-[env(safe-area-inset-top,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
      style={{
        backgroundColor: 'var(--nav-bg)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Brand & Official App Logo */}
        <div
          onClick={() => setCurrentView('home')}
          className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group transition-transform active:scale-95 min-w-0"
        >
          <div
            className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-2xl border overflow-hidden flex items-center justify-center shadow-sm transition-colors bg-[#fdfcf8] p-0.5 shrink-0"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <img
              src={OFFICIAL_APP_LOGO_URL}
              alt={t.appName}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className="text-sm sm:text-base font-extrabold leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.appName || 'ترجمان القرآن'}
            </span>
            <span
              className="text-[10px] font-medium hidden sm:inline truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.appSubtitle || 'القرآن · الأذكار · المواقيت'}
            </span>
          </div>
        </div>

        {/* Quick action buttons, Sky Icon, Day/Night Toggle, Themes & Language */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Audio Playing Indicator */}
          {isPlayingAudio && (
            <button
              type="button"
              onClick={() => setCurrentView('reciters')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs animate-pulse cursor-pointer"
              style={{
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'var(--border-color)',
                color: 'var(--primary-color)',
              }}
              title="تلاوة قيد التشغيل"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline font-bold">{t.listen}</span>
            </button>
          )}

          {/* Sky Icon («أيقونة السماء») + Clear Day/Night Toggle Control */}
          <div
            className="flex items-center rounded-xl border p-0.5 transition-colors"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            {/* Clickable Sky Icon: Sun in Day, Islamic Crescent in Night */}
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'أيقونة السماء: ليل — اضغط للوضع النهاري' : 'أيقونة السماء: نهار — اضغط للوضع الليلي'}
              aria-label={isDark ? 'هلال الليل — التبديل للوضع النهاري' : 'شمس النهار — التبديل للوضع الليلي'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary-color)',
              }}
            >
              {isDark ? (
                <IslamicSkyCrescent className="w-4 h-4" />
              ) : (
                <IslamicSkySun className="w-4 h-4" />
              )}
            </button>

            {/* Clear Day / Night Toggle Button beside Sky Icon */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-2 sm:px-2.5 h-7 sm:h-8 rounded-lg text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--text-primary)' }}
              title={isDark ? t.lightMode : t.darkMode}
            >
              {isDark
                ? language === 'en'
                  ? 'Dark'
                  : language === 'tr'
                  ? 'Gece'
                  : language === 'ku'
                  ? 'شەو'
                  : 'ليلي'
                : language === 'en'
                ? 'Light'
                : language === 'tr'
                ? 'Gündüz'
                : language === 'ku'
                ? 'ڕۆژ'
                : 'نهاري'}
            </button>
          </div>

          {/* Quick Color Themes Button («السمات والألوان») */}
          {onOpenThemesModal && (
            <button
              type="button"
              onClick={onOpenThemesModal}
              className="p-2 rounded-xl border transition-all duration-200 cursor-pointer active:scale-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--primary-color)',
              }}
              title="السمات والألوان"
              aria-label="فتح السمات والألوان"
            >
              <Palette className="w-4 h-4" />
            </button>
          )}

          {/* Language Dropdown */}
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-2xs cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
              title="اختر اللغة"
            >
              <span>{currentLangObj.shortLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isLangDropdownOpen ? 'rotate-180' : ''
                }`}
                style={{ color: isLangDropdownOpen ? 'var(--primary-color)' : 'var(--text-secondary)' }}
              />
            </button>

            {isLangDropdownOpen && (
              <div
                data-no-dom-translate="true"
                className={`absolute top-full mt-1.5 ${
                  !isRtl ? 'right-0' : 'left-0'
                } w-48 rounded-2xl border shadow-xl overflow-hidden py-1 z-50 animate-fade-in`}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                {LANGUAGE_OPTIONS.map((lang) => {
                  const isSelected = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        onSelectLanguage(lang.code);
                        setIsLangDropdownOpen(false);
                      }}
                      dir={lang.dir}
                      className={`w-full ${lang.dir === 'rtl' ? 'text-right' : 'text-left'} px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--primary-soft)',
                              color: 'var(--primary-color)',
                              fontWeight: 700,
                            }
                          : { color: 'var(--text-primary)' }
                      }
                    >
                      <span className="truncate">{lang.nativeLabel}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[9px] uppercase opacity-60 font-mono">
                          {lang.dir}
                        </span>
                        {isSelected && (
                          <Check
                            className="w-3.5 h-3.5 stroke-[3]"
                            style={{ color: 'var(--primary-color)' }}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Direct 1-Tap Qibla Button */}
          <button
            type="button"
            onClick={() => setCurrentView('qibla')}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-2xs cursor-pointer"
            style={
              currentView === 'qibla'
                ? {
                    backgroundColor: 'var(--primary-soft)',
                    borderColor: 'var(--primary-color)',
                    color: 'var(--primary-color)',
                  }
                : {
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }
            }
            title="فتح بوصلة القبلة مباشرة"
          >
            <Compass className="w-3.5 h-3.5" style={{ color: 'var(--primary-color)' }} />
            <span>{t.qibla || 'القبلة'}</span>
          </button>

          {/* Location button */}
          <button
            type="button"
            data-testid="navbar-city-btn"
            onClick={onOpenCitySelector}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs transition-all shadow-2xs cursor-pointer"
            style={{
              backgroundColor: selectedCity ? 'var(--bg-card)' : 'var(--primary-soft)',
              borderColor: selectedCity ? 'var(--border-color)' : 'var(--primary-color)',
              color: selectedCity ? 'var(--text-primary)' : 'var(--primary-color)',
            }}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--primary-color)' }} />
            <span className="font-medium max-w-[92px] sm:max-w-none truncate">
              {selectedCity
                ? getLocalizedCityName(selectedCity, language)
                : language === 'en'
                ? 'Select City'
                : language === 'tr'
                ? 'Şehir Seç'
                : language === 'ku'
                ? 'شار هەڵبژێرە'
                : 'اختر المدينة'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
