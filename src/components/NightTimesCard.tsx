import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { IslamicCrescent } from './IslamicIcons';
import { CityLocation } from '../data/geoDatabase';
import {
  calculatePrecisePrayerTimes,
  formatDateTo12HourArabic,
  PrayerCalculationSettings,
  DEFAULT_PRAYER_SETTINGS
} from '../data/prayerCalculation';
import { Theme, Language } from '../types';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import { localizeTimeString } from '../utils/surahNamesI18n';

interface NightTimesCardProps {
  selectedCity: CityLocation;
  prayerSettings?: PrayerCalculationSettings;
  theme?: Theme;
  language?: Language;
  currentTime?: Date;
  compact?: boolean;
  className?: string;
}

export const NightTimesCard: React.FC<NightTimesCardProps> = ({
  selectedCity,
  prayerSettings = DEFAULT_PRAYER_SETTINGS,
  theme = 'light',
  language = 'ar',
  currentTime,
  compact = false,
  className = ''
}) => {
  const isLight = theme === 'light';
  const dir = getLanguageDir(language);
  const isRtl = isRtlLanguage(language);
  const [isOpen, setIsOpen] = useState(false);
  const [internalMinuteKey, setInternalMinuteKey] = useState(() =>
    Math.floor(Date.now() / 60000)
  );

  // Ensure countdown updates every minute even if parent doesn't tick every second
  useEffect(() => {
    const syncMinute = () => setInternalMinuteKey(Math.floor(Date.now() / 60000));
    const timer = setInterval(syncMinute, 15000);
    return () => clearInterval(timer);
  }, []);

  const currentMinuteKey = currentTime
    ? Math.floor(currentTime.getTime() / 60000)
    : internalMinuteKey;

  const nightTimesData = useMemo(() => {
    const nowDate = new Date(currentMinuteKey * 60000);
    const nowMs = nowDate.getTime();
    const todayCalc = calculatePrecisePrayerTimes(selectedCity, nowDate, prayerSettings);
    const todayFajrMs = todayCalc.rawTimes.fajr.getTime();
    const todayMaghribMs = todayCalc.rawTimes.maghrib.getTime();

    let nightStartMs: number;
    let nightEndMs: number;
    let isDaytimeUpcomingNight = false;

    if (nowMs < todayFajrMs) {
      // After midnight and before today's Fajr: ongoing night started at yesterday's Maghrib
      const yesterdayDate = new Date(nowDate);
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterdayCalc = calculatePrecisePrayerTimes(
        selectedCity,
        yesterdayDate,
        prayerSettings
      );
      nightStartMs = yesterdayCalc.rawTimes.maghrib.getTime();
      nightEndMs = todayFajrMs;
    } else {
      // At or after today's Fajr: tonight's Maghrib -> tomorrow's Fajr
      const tomorrowDate = new Date(nowDate);
      tomorrowDate.setDate(tomorrowDate.getDate() + 1);
      const tomorrowCalc = calculatePrecisePrayerTimes(
        selectedCity,
        tomorrowDate,
        prayerSettings
      );
      nightStartMs = todayMaghribMs;
      nightEndMs = tomorrowCalc.rawTimes.fajr.getTime();
      isDaytimeUpcomingNight = nowMs < todayMaghribMs;
    }

    if (nightEndMs <= nightStartMs) {
      nightEndMs += 24 * 60 * 60 * 1000;
    }

    const durationMs = nightEndMs - nightStartMs;
    const roundToMinute = (ms: number) => new Date(Math.round(ms / 60000) * 60000);

    const nightStartDate = new Date(nightStartMs);
    const firstThirdEndDate = roundToMinute(nightStartMs + durationMs / 3);
    const midnightDate = roundToMinute(nightStartMs + durationMs / 2);
    const lastThirdStartDate = roundToMinute(nightStartMs + (durationMs * 2) / 3);
    const nightEndDate = new Date(nightEndMs);

    const lastThirdStartMs = lastThirdStartDate.getTime();
    const isInsideLastThird = nowMs >= lastThirdStartMs && nowMs < nightEndMs;

    let countdownText: string;
    if (isInsideLastThird) {
      countdownText =
        language === 'en'
          ? 'You are now in the Last Third of the Night'
          : language === 'tr'
          ? 'Şu an gecenin son üçte birindesiniz'
          : language === 'ku'
          ? 'ئێستا لە سێیەکی کۆتایی شەودایت'
          : 'أنت الآن في الثلث الأخير من الليل';
    } else {
      const diffMins = Math.max(0, Math.ceil((lastThirdStartMs - nowMs) / 60000));
      const remHours = Math.floor(diffMins / 60);
      const remMins = diffMins % 60;
      if (language === 'en') {
        countdownText = isDaytimeUpcomingNight
          ? `Until Last Third (tonight): ${remHours}h ${remMins}m`
          : `Until Last Third: ${remHours}h ${remMins}m`;
      } else if (language === 'tr') {
        countdownText = isDaytimeUpcomingNight
          ? `Son Üçte Bire (bu gece): ${remHours} sa ${remMins} dk`
          : `Son Üçte Bire kalan: ${remHours} sa ${remMins} dk`;
      } else if (language === 'ku') {
        countdownText = isDaytimeUpcomingNight
          ? `ماوە بۆ سێیەکی کۆتایی (ئەمشەو): ${remHours} کاتژمێر و ${remMins} خولەک`
          : `ماوە بۆ سێیەکی کۆتایی: ${remHours} کاتژمێر و ${remMins} خولەک`;
      } else {
        countdownText = isDaytimeUpcomingNight
          ? `بقي على الثلث الأخير (الليلة القادمة): ${remHours} ساعة و${remMins} دقيقة`
          : `بقي على الثلث الأخير: ${remHours} ساعة و${remMins} دقيقة`;
      }
    }

    const tz = todayCalc.tzIana;
    return {
      nightStart: localizeTimeString(formatDateTo12HourArabic(nightStartDate, tz), language),
      firstThirdEnd: localizeTimeString(formatDateTo12HourArabic(firstThirdEndDate, tz), language),
      midnight: localizeTimeString(formatDateTo12HourArabic(midnightDate, tz), language),
      lastThirdStart: localizeTimeString(formatDateTo12HourArabic(lastThirdStartDate, tz), language),
      nightEnd: localizeTimeString(formatDateTo12HourArabic(nightEndDate, tz), language),
      isInsideLastThird,
      countdownText
    };
  }, [currentMinuteKey, selectedCity, prayerSettings, language]);

  const labels = useMemo(() => {
    if (language === 'en') {
      return {
        title: 'Night Times',
        lastThirdBadge: 'Last Third',
        nightStart: 'Beginning of Night (Maghrib)',
        firstThirdEnd: 'End of First Third',
        midnight: 'Islamic Midnight',
        lastThirdStart: 'Start of Last Third',
        nightEnd: 'End of Night (Fajr)',
        hadith:
          'The Messenger of Allah ﷺ said: “Our Lord, Blessed and Exalted, descends every night to the lowest heaven when the last third of the night remains, saying: Who calls upon Me that I may answer him? Who asks of Me that I may give him? Who seeks My forgiveness that I may forgive him?” — Agreed Upon (Bukhari & Muslim).'
      };
    }
    if (language === 'tr') {
      return {
        title: 'Gece Vakitleri',
        lastThirdBadge: 'Son Üçte Bir',
        nightStart: 'Gecenin Başlangıcı (Akşam)',
        firstThirdEnd: 'İlk Üçte Birin Sonu',
        midnight: 'Şer’i Gece Yarısı',
        lastThirdStart: 'Son Üçte Birin Başlangıcı',
        nightEnd: 'Gecenin Sonu (İmsak)',
        hadith:
          'Resûlullah ﷺ şöyle buyurdu: “Rabbimiz Tebâreke ve Teâlâ her gece, gecenin son üçte biri kaldığında dünya semasına iner ve: Bana dua eden yok mu ki duasına icabet edeyim? Benden isteyen yok mu ki ona vereyim? Benden bağışlanma dileyen yok mu ki onu bağışlayayım? buyurur.” — Müttefekun Aleyh (Buhârî ve Müslim).'
      };
    }
    if (language === 'ku') {
      return {
        title: 'کاتەکانی شەو',
        lastThirdBadge: 'سێیەکی کۆتایی',
        nightStart: 'سەرەتای شەو (مەغریب)',
        firstThirdEnd: 'کۆتایی سێیەکی یەکەم',
        midnight: 'نیوەشەوی شەرعی',
        lastThirdStart: 'سەرەتای سێیەکی کۆتایی',
        nightEnd: 'کۆتایی شەو (بەیانی)',
        hadith:
          'پێغەمبەری خودا ﷺ فەرموویەتی: «پەروەردگارمان هەموو شەوێک کاتێک سێیەکی کۆتایی شەو دەمێنێتەوە دادەبەزێتە ئاسمانی دنیا و دەفەرموێت: کێ نزای لێ دەکات تا وەڵامی بدەمەوە؟ کێ داوام لێ دەکات تا پێی ببەخشم؟ کێ داوای لێخۆشبوونم لێ دەکات تا لێی خۆش ببم؟» — موتتەفەقون عەلەیه.'
      };
    }
    return {
      title: 'أوقات الليل',
      lastThirdBadge: 'الثلث الأخير',
      nightStart: 'بداية الليل (المغرب)',
      firstThirdEnd: 'نهاية الثلث الأول',
      midnight: 'منتصف الليل الشرعي',
      lastThirdStart: 'بداية الثلث الأخير',
      nightEnd: 'نهاية الليل (الفجر)',
      hadith:
        'قال رسول الله ﷺ: «ينزل ربنا تبارك وتعالى كل ليلة إلى السماء الدنيا حين يبقى ثلث الليل الآخر، يقول: من يدعوني فأستجيب له، من يسألني فأعطيه، من يستغفرني فأغفر له» — متفق عليه.'
    };
  }, [language]);

  return (
    <div
      dir={dir}
      data-testid="night-times-card"
      className={`w-full rounded-2xl border overflow-hidden transition-all ${
        isLight
          ? 'bg-white border-amber-900/15 text-stone-800 shadow-xs'
          : 'bg-neutral-900/75 border-amber-500/20 text-neutral-200'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        data-testid="night-times-toggle"
        className={`w-full flex items-center justify-between gap-2 ${isRtl ? 'text-right' : 'text-left'} cursor-pointer transition-colors ${
          compact ? 'px-4 py-2.5' : 'p-3.5'
        } ${isLight ? 'hover:bg-amber-50/50' : 'hover:bg-white/5'}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`${compact ? 'p-1.5 rounded-lg' : 'p-2 rounded-xl'} border shrink-0 ${
              isLight
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            <IslamicCrescent className="w-4 h-4" />
          </div>
          <span
            className={`${compact ? 'text-xs sm:text-sm' : 'text-sm'} font-bold shrink-0 ${
              isLight ? 'text-stone-900' : 'text-neutral-100'
            }`}
          >
            {labels.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-lg border font-mono ${
              isLight
                ? 'bg-amber-50 border-amber-300/80 text-amber-900'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {labels.lastThirdBadge}: {nightTimesData.lastThirdStart}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-300 ${
              isOpen ? 'rotate-180' : ''
            } ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}
          />
        </div>
      </button>

      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div
            className={`px-3.5 pb-4 pt-2 border-t space-y-2 ${
              isLight ? 'border-stone-200/80' : 'border-white/10'
            }`}
          >
            {[
              { label: labels.nightStart, time: nightTimesData.nightStart, highlight: false },
              { label: labels.firstThirdEnd, time: nightTimesData.firstThirdEnd, highlight: false },
              { label: labels.midnight, time: nightTimesData.midnight, highlight: false },
              { label: labels.lastThirdStart, time: nightTimesData.lastThirdStart, highlight: true },
              { label: labels.nightEnd, time: nightTimesData.nightEnd, highlight: false }
            ].map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors ${
                  row.highlight
                    ? isLight
                      ? 'bg-gradient-to-r from-amber-100/90 via-amber-50 to-white border-amber-400 text-amber-950 font-extrabold shadow-xs'
                      : 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-amber-950/20 border-amber-400/50 text-amber-200 font-extrabold'
                    : isLight
                    ? 'bg-stone-50/80 border-stone-200/70 text-stone-700'
                    : 'bg-black/25 border-white/5 text-neutral-300'
                }`}
              >
                <span className={row.highlight ? 'text-sm font-extrabold' : 'text-xs font-semibold'}>
                  {row.label}
                </span>
                <span
                  className={`font-mono tracking-tight ${
                    row.highlight
                      ? isLight
                        ? 'text-base font-extrabold text-amber-900'
                        : 'text-base font-extrabold text-amber-300'
                      : isLight
                      ? 'text-sm font-bold text-stone-800'
                      : 'text-sm font-bold text-amber-200/90'
                  }`}
                >
                  {row.time}
                </span>
              </div>
            ))}

            {/* Live Minute Countdown */}
            <div
              data-testid="night-times-countdown"
              className={`mt-2.5 px-3 py-2.5 rounded-xl border text-center text-xs font-bold ${
                nightTimesData.isInsideLastThird
                  ? isLight
                    ? 'bg-amber-100 border-amber-400 text-amber-950'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : isLight
                  ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                  : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
              }`}
            >
              {nightTimesData.countdownText}
            </div>

            {/* Hadith of Descent */}
            <p
              className={`pt-1.5 text-[11px] leading-relaxed ${isRtl ? 'text-right' : 'text-left'} ${
                isLight ? 'text-stone-600' : 'text-neutral-400'
              }`}
            >
              {labels.hadith}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
