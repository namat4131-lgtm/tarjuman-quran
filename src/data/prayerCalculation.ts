import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule as AdhanHighLatRule,
  Madhab,
  PrayerTimes,
  Qibla
} from 'adhan';
import { CityLocation } from './geoDatabase';
import {
  getDefaultMethodForCountryCode,
  getTimezoneOffsetHoursForIana,
  haversineDistanceKm,
  inferCountryCodeFromCity
} from '../utils/geonamesService';

export type CalculationMethodKey =
  | 'IraqSunni'
  | 'Jordan'
  | 'UmmAlQura'
  | 'Egypt'
  | 'MWL'
  | 'Karachi'
  | 'ISNA'
  | 'Kuwait'
  | 'Turkey'
  | 'Dubai'
  | 'Qatar'
  | 'Singapore';

export type AsrJuristicMethod = 'Standard' | 'Hanafi';

export type HighLatitudeRule = 'MiddleOfTheNight' | 'SeventhOfTheNight' | 'AngleBased';

export interface PrayerCalculationSettings {
  method: CalculationMethodKey;
  asrMethod: AsrJuristicMethod;
  highLatRule: HighLatitudeRule;
  manualOffsets: {
    fajr: number;
    sunrise: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
  };
  hasCustomMethod?: boolean;
}

export const DEFAULT_PRAYER_SETTINGS: PrayerCalculationSettings = {
  method: 'MWL',
  asrMethod: 'Standard',
  highLatRule: 'AngleBased',
  manualOffsets: {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0
  }
};

export const CALCULATION_METHODS: Record<
  CalculationMethodKey,
  {
    name: string;
    nameEn: string;
    fajrAngle: number;
    ishaAngle: number;
    ishaIntervalMinutes?: number;
    maghribOffsetMinutes?: number;
    notes?: string;
  }
> = {
  IraqSunni: {
    name: 'ديوان الوقف السني العراقي',
    nameEn: 'Iraqi Sunni Endowment Diwan',
    fajrAngle: 18.0,
    ishaAngle: 18.0
  },
  Jordan: {
    name: 'وزارة الأوقاف الأردنية',
    nameEn: 'Jordan Ministry of Awqaf',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
    maghribOffsetMinutes: 5,
    notes: 'معلمات مخصصة (Fajr 18°، Isha 18°، المغرب +5 دقائق احتياط) وفق المعتمد في وزارة الأوقاف الأردنية'
  },
  UmmAlQura: {
    name: 'أم القرى (مكة المكرمة)',
    nameEn: 'Umm Al-Qura (Makkah)',
    fajrAngle: 18.5,
    ishaAngle: 0,
    ishaIntervalMinutes: 90
  },
  Egypt: {
    name: 'الهيئة المصرية العامة للمساحة',
    nameEn: 'Egyptian General Authority of Survey',
    fajrAngle: 19.5,
    ishaAngle: 17.5
  },
  MWL: {
    name: 'رابطة العالم الإسلامي',
    nameEn: 'Muslim World League',
    fajrAngle: 18.0,
    ishaAngle: 17.0
  },
  Karachi: {
    name: 'جامعة العلوم الإسلامية بكراتشي',
    nameEn: 'University of Islamic Sciences, Karachi',
    fajrAngle: 18.0,
    ishaAngle: 18.0
  },
  ISNA: {
    name: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    nameEn: 'Islamic Society of North America (ISNA)',
    fajrAngle: 15.0,
    ishaAngle: 15.0
  },
  Kuwait: {
    name: 'وزارة الأوقاف والشؤون الإسلامية بالكويت',
    nameEn: 'Kuwait Ministry of Awqaf',
    fajrAngle: 18.0,
    ishaAngle: 17.5
  },
  Turkey: {
    name: 'رئاسة الشؤون الدينية التركية',
    nameEn: 'Diyanet İşleri Başkanlığı (Turkey)',
    fajrAngle: 18.0,
    ishaAngle: 17.0
  },
  Dubai: {
    name: 'دائرة الشؤون الإسلامية والعمل الخيري بدبي',
    nameEn: 'Dubai Islamic Affairs (UAE)',
    fajrAngle: 18.2,
    ishaAngle: 18.2
  },
  Qatar: {
    name: 'وزارة الأوقاف والشؤون الإسلامية بقطر',
    nameEn: 'Qatar Ministry of Awqaf',
    fajrAngle: 18.0,
    ishaAngle: 0,
    ishaIntervalMinutes: 90
  },
  Singapore: {
    name: 'المجلس الإسلامي السنغافوري (MUIS)',
    nameEn: 'Majlis Ugama Islam Singapura (Singapore)',
    fajrAngle: 20.0,
    ishaAngle: 18.0
  }
};

export interface CalculatedPrayerTimes {
  fajr: string;       // e.g. "04:35 ص"
  sunrise: string;    // e.g. "06:02 ص"
  dhuhr: string;      // e.g. "12:15 م"
  asr: string;        // e.g. "03:42 م"
  maghrib: string;    // e.g. "06:18 م"
  isha: string;       // e.g. "07:45 م"
  qiyam: string;      // e.g. "02:10 ص"
  rawTimes: {
    fajr: Date;
    sunrise: Date;
    dhuhr: Date;
    asr: Date;
    maghrib: Date;
    isha: Date;
  };
  nextPrayer: string;
  nextPrayerTime: string;
  timeRemaining: string;
  timeRemainingSeconds: number;
  cityCurrentTime: string;
  timezoneOffset: number;
  tzIana?: string;
  methodKey: CalculationMethodKey;
}

const LEGACY_CC_IANA: Record<string, string> = {
  IQ: 'Asia/Baghdad',
  SA: 'Asia/Riyadh',
  EG: 'Africa/Cairo',
  JO: 'Asia/Amman',
  AE: 'Asia/Dubai',
  KW: 'Asia/Kuwait',
  QA: 'Asia/Qatar',
  BH: 'Asia/Bahrain',
  OM: 'Asia/Muscat',
  YE: 'Asia/Aden',
  SY: 'Asia/Damascus',
  LB: 'Asia/Beirut',
  PS: 'Asia/Jerusalem',
  TR: 'Europe/Istanbul',
  GB: 'Europe/London',
  FR: 'Europe/Paris',
  DE: 'Europe/Berlin',
  US: 'America/New_York',
  CA: 'America/Toronto',
  AU: 'Australia/Sydney',
  MA: 'Africa/Casablanca',
  DZ: 'Africa/Algiers',
  TN: 'Africa/Tunis',
  LY: 'Africa/Tripoli',
  SD: 'Africa/Khartoum'
};

export function resolveCityIanaTimezone(city: Partial<CityLocation>): string | undefined {
  if (city.tzIana) return city.tzIana;
  const cc = inferCountryCodeFromCity(city);
  if (cc && LEGACY_CC_IANA[cc]) return LEGACY_CC_IANA[cc];
  return undefined;
}

function getCalendarPartsInZone(
  date: Date,
  tzIana?: string,
  fallbackOffsetHours = 3
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  if (tzIana) {
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tzIana,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      });
      const parts = fmt.formatToParts(date);
      const m: Record<string, number> = {};
      for (const p of parts) {
        if (p.type !== 'literal') m[p.type] = Number(p.value);
      }
      return {
        year: m.year,
        month: m.month,
        day: m.day,
        hour: m.hour % 24,
        minute: m.minute,
        second: m.second
      };
    } catch {
      // fall through to fixed offset
    }
  }
  const shifted = new Date(date.getTime() + fallbackOffsetHours * 3_600_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds()
  };
}

/**
 * Returns a Date representing the wall-clock calendar date in the target city's timezone.
 * Accepts either a numeric UTC offset or an IANA timezone string.
 */
export function getCityCalendarDate(
  date: Date = new Date(),
  tzOffsetOrIana: number | string = 3
): Date {
  const tzIana = typeof tzOffsetOrIana === 'string' ? tzOffsetOrIana : undefined;
  const fallbackOffset = typeof tzOffsetOrIana === 'number' ? tzOffsetOrIana : 3;
  const p = getCalendarPartsInZone(date, tzIana, fallbackOffset);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/**
 * Converts decimal hours (0.0 to 24.0) into strictly formatted 12-hour Arabic string.
 */
export function formatTo12HourArabic(decimalHours: number): string {
  let normalized = decimalHours % 24;
  if (normalized < 0) normalized += 24;

  const totalMinutes = Math.round(normalized * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;

  const period = hours >= 12 ? 'م' : 'ص';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Formats a JavaScript Date object into 12-hour Arabic string (in local or target IANA timezone).
 */
export function formatDateTo12HourArabic(date: Date, tzIana?: string): string {
  if (tzIana) {
    try {
      const p = getCalendarPartsInZone(date, tzIana);
      const period = p.hour >= 12 ? 'م' : 'ص';
      const displayHours = p.hour % 12 === 0 ? 12 : p.hour % 12;
      return `${String(displayHours).padStart(2, '0')}:${String(p.minute).padStart(2, '0')} ${period}`;
    } catch {
      // fall through
    }
  }
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours >= 12 ? 'م' : 'ص';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
}

function buildAdhanParameters(settings: PrayerCalculationSettings): CalculationParameters {
  let params: CalculationParameters;

  switch (settings.method) {
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egypt':
      params = CalculationMethod.Egyptian();
      break;
    case 'MWL':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'ISNA':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Jordan':
      // Jordan Ministry of Awqaf parameters (not a built-in Adhan preset):
      // Fajr 18.0°, Isha 18.0°, Maghrib +5 min precaution (matches Aladhan method 23).
      params = CalculationMethod.Other();
      params.fajrAngle = 18.0;
      params.ishaAngle = 18.0;
      params.methodAdjustments.maghrib = 5;
      break;
    case 'IraqSunni':
      params = CalculationMethod.Other();
      params.fajrAngle = 18.0;
      params.ishaAngle = 18.0;
      break;
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }

  params.madhab = settings.asrMethod === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  if (settings.highLatRule === 'SeventhOfTheNight') {
    params.highLatitudeRule = AdhanHighLatRule.SeventhOfTheNight;
  } else if (settings.highLatRule === 'MiddleOfTheNight') {
    params.highLatitudeRule = AdhanHighLatRule.MiddleOfTheNight;
  } else {
    params.highLatitudeRule = AdhanHighLatRule.TwilightAngle;
  }

  params.adjustments = {
    fajr: settings.manualOffsets?.fajr || 0,
    sunrise: settings.manualOffsets?.sunrise || 0,
    dhuhr: settings.manualOffsets?.dhuhr || 0,
    asr: settings.manualOffsets?.asr || 0,
    maghrib: settings.manualOffsets?.maghrib || 0,
    isha: settings.manualOffsets?.isha || 0
  };

  return params;
}

/**
 * Local Offline Astronomical Prayer Times Calculation powered by Adhan JS (`adhan`)
 * strictly using the selected city's coordinates and IANA timezone (never the device's timezone).
 */
export function calculatePrecisePrayerTimes(
  city: CityLocation,
  date: Date = new Date(),
  customSettings?: Partial<PrayerCalculationSettings>
): CalculatedPrayerTimes {
  const cc = inferCountryCodeFromCity(city);
  const countryDefaultMethod = cc
    ? getDefaultMethodForCountryCode(cc)
    : city.defaultMethod || DEFAULT_PRAYER_SETTINGS.method;

  const settings: PrayerCalculationSettings = {
    ...DEFAULT_PRAYER_SETTINGS,
    ...(customSettings || {}),
    method:
      customSettings?.hasCustomMethod && customSettings.method
        ? customSettings.method
        : countryDefaultMethod
  };

  const tzIana = resolveCityIanaTimezone(city);
  const tzOffset = tzIana
    ? getTimezoneOffsetHoursForIana(tzIana, date)
    : city.timezone !== undefined
    ? city.timezone
    : 3;

  // Determine the exact calendar date in the target city's timezone (never the user's device zone!)
  const cityParts = getCalendarPartsInZone(date, tzIana, tzOffset);
  const cityDayDate = new Date(Date.UTC(cityParts.year, cityParts.month - 1, cityParts.day, 12, 0, 0));

  const coords = new Coordinates(city.lat, city.lng);
  const params = buildAdhanParameters(settings);

  const pt = new PrayerTimes(coords, cityDayDate, params);

  // Format every prayer time strictly in the selected city's IANA timezone (or fixed offset fallback)
  const formatInstant = (instant: Date): string => {
    if (tzIana) {
      return formatDateTo12HourArabic(instant, tzIana);
    }
    const p = getCalendarPartsInZone(instant, undefined, tzOffset);
    const period = p.hour >= 12 ? 'م' : 'ص';
    const displayHours = p.hour % 12 === 0 ? 12 : p.hour % 12;
    return `${String(displayHours).padStart(2, '0')}:${String(p.minute).padStart(2, '0')} ${period}`;
  };

  const rawTimes = {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha
  };

  // Compute tomorrow's Fajr for accurate Qiyam (last third of night) and post-Isha countdown
  const tomorrowDayDate = new Date(Date.UTC(cityParts.year, cityParts.month - 1, cityParts.day + 1, 12, 0, 0));
  const tomorrowPt = new PrayerTimes(coords, tomorrowDayDate, params);

  const nightDurationMs = Math.max(0, tomorrowPt.fajr.getTime() - pt.maghrib.getTime());
  const qiyamInstant = new Date(pt.maghrib.getTime() + (nightDurationMs * 2) / 3);

  const nowMs = date.getTime();
  const prayerQueue = [
    { name: 'الفجر', date: rawTimes.fajr },
    { name: 'الشروق', date: rawTimes.sunrise },
    { name: 'الظهر', date: rawTimes.dhuhr },
    { name: 'العصر', date: rawTimes.asr },
    { name: 'المغرب', date: rawTimes.maghrib },
    { name: 'العشاء', date: rawTimes.isha }
  ];

  let nextP = prayerQueue.find((p) => p.date.getTime() > nowMs);
  if (!nextP) {
    nextP = { name: 'الفجر', date: tomorrowPt.fajr };
  }

  const diffSec = Math.max(0, Math.floor((nextP.date.getTime() - nowMs) / 1000));
  const remHours = Math.floor(diffSec / 3600);
  const remMinutes = Math.floor((diffSec % 3600) / 60);
  const timeRemainingStr =
    remHours > 0 ? `${remHours} ساعة و ${remMinutes} دقيقة` : `${remMinutes} دقيقة`;

  const cityCurrentTime = formatInstant(date);

  return {
    fajr: formatInstant(rawTimes.fajr),
    sunrise: formatInstant(rawTimes.sunrise),
    dhuhr: formatInstant(rawTimes.dhuhr),
    asr: formatInstant(rawTimes.asr),
    maghrib: formatInstant(rawTimes.maghrib),
    isha: formatInstant(rawTimes.isha),
    qiyam: formatInstant(qiyamInstant),
    rawTimes,
    nextPrayer: nextP.name,
    nextPrayerTime: formatInstant(nextP.date),
    timeRemaining: timeRemainingStr,
    timeRemainingSeconds: diffSec,
    cityCurrentTime,
    timezoneOffset: tzOffset,
    tzIana,
    methodKey: settings.method
  };
}

/**
 * Calculates Qibla direction angle clockwise from True North using Adhan JS (`Qibla`)
 * plus spherical Haversine distance to the Kaaba.
 */
export function calculatePreciseQibla(
  userLat: number,
  userLng: number
): { bearing: number; distanceKm: number } {
  const KAABA_LAT = 21.422487;
  const KAABA_LNG = 39.826206;

  const qiblaDeg = Qibla(new Coordinates(userLat, userLng));
  const normalized = ((qiblaDeg % 360) + 360) % 360;
  const distanceKm = Math.round(haversineDistanceKm(userLat, userLng, KAABA_LAT, KAABA_LNG) * 10) / 10;

  return {
    bearing: Math.round(normalized * 100) / 100,
    distanceKm
  };
}
