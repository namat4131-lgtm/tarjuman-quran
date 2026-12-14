import { CityLocation } from './geoDatabase';

export type CalculationMethodKey = 
  | 'IraqSunni'
  | 'UmmAlQura' 
  | 'Egypt' 
  | 'MWL' 
  | 'Karachi' 
  | 'ISNA' 
  | 'Kuwait'
  | 'Turkey';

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
  method: 'Egypt',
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

export const CALCULATION_METHODS: Record<CalculationMethodKey, {
  name: string;
  nameEn: string;
  fajrAngle: number;
  ishaAngle: number;
  ishaIntervalMinutes?: number;
}> = {
  IraqSunni: {
    name: 'ديوان الوقف السني العراقي',
    nameEn: 'Iraqi Sunni Endowment Diwan',
    fajrAngle: 18.0,
    ishaAngle: 18.0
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
}

/**
 * Returns a new Date object representing the calendar date in the target city's timezone
 */
export function getCityCalendarDate(date: Date = new Date(), tzOffsetHours: number = 3): Date {
  const utcMillis = date.getTime() + date.getTimezoneOffset() * 60000;
  return new Date(utcMillis + tzOffsetHours * 3600000);
}


/**
 * Converts decimal hours (0.0 to 24.0) into strictly formatted 12-hour Arabic string:
 * e.g. 4.58 -> "04:35 ص", 15.7 -> "03:42 م"
 */
export function formatTo12HourArabic(decimalHours: number): string {
  let normalized = decimalHours % 24;
  if (normalized < 0) normalized += 24;
  
  const totalMinutes = Math.round(normalized * 60);
  let hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;

  const isPM = hours >= 12;
  const period = isPM ? 'م' : 'ص';

  let displayHours = hours % 12;
  if (displayHours === 0) displayHours = 12;

  const hh = String(displayHours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');

  return `${hh}:${mm} ${period}`;
}

/**
 * Formats a JavaScript Date object into 12-hour Arabic string (e.g. "04:35 ص")
 */
export function formatDateTo12HourArabic(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const isPM = hours >= 12;
  const period = isPM ? 'م' : 'ص';

  let displayHours = hours % 12;
  if (displayHours === 0) displayHours = 12;

  const hh = String(displayHours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');

  return `${hh}:${mm} ${period}`;
}

/**
 * Astronomical High-Precision Prayer Times Calculation
 */
export function calculatePrecisePrayerTimes(
  city: CityLocation,
  date: Date = new Date(),
  customSettings?: Partial<PrayerCalculationSettings>
): CalculatedPrayerTimes {
  const settings: PrayerCalculationSettings = {
    ...DEFAULT_PRAYER_SETTINGS,
    method: city.defaultMethod || DEFAULT_PRAYER_SETTINGS.method,
    ...(customSettings || {})
  };

  const methodConfig = CALCULATION_METHODS[settings.method] || CALCULATION_METHODS.Egypt;

  // Day of year
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const B = (2 * Math.PI * (dayOfYear - 81)) / 365;

  // Equation of Time (EoT) in minutes
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // Solar declination in degrees & radians
  const declination = 23.45 * Math.sin(((dayOfYear - 81) * 360 / 365) * (Math.PI / 180));
  const declRad = (declination * Math.PI) / 180;
  const latRad = (city.lat * Math.PI) / 180;

  // Timezone offset
  // If timezone is passed from city, use it; otherwise compute from local date
  const tzOffset = city.timezone !== undefined ? city.timezone : -date.getTimezoneOffset() / 60;

  // Solar noon in local hours
  // solarNoon = 12 + tz - (lng / 15) - (eot / 60)
  const noonHours = 12 + tzOffset - (city.lng / 15) - (eot / 60);

  // Hour angle helper for a given solar altitude angle (alpha)
  const getHourAngle = (altitudeAngle: number): number => {
    const altRad = (altitudeAngle * Math.PI) / 180;
    const cosHA = (Math.sin(altRad) - Math.sin(latRad) * Math.sin(declRad)) / (Math.cos(latRad) * Math.cos(declRad));
    
    // Check extreme latitudes / polar conditions
    if (cosHA > 1) return 0;
    if (cosHA < -1) return Math.PI;
    return Math.acos(cosHA);
  };

  // 1. Sunrise & Sunset (geometric zenith -0.833° accounting for atmospheric refraction & solar radius)
  const sunHA = getHourAngle(-0.833);
  const sunriseHours = noonHours - (sunHA * 180 / Math.PI) / 15;
  const sunsetHours = noonHours + (sunHA * 180 / Math.PI) / 15;

  // 2. Fajr calculation
  const fajrHA = getHourAngle(-methodConfig.fajrAngle);
  let fajrHours = noonHours - (fajrHA * 180 / Math.PI) / 15;

  // 3. Dhuhr calculation (noon + 1.5 minute precaution)
  const dhuhrHours = noonHours + (1.5 / 60);

  // 4. Asr calculation (Shafi/Maliki/Hanbali: factor=1; Hanafi: factor=2)
  const shadowFactor = settings.asrMethod === 'Hanafi' ? 2 : 1;
  const asrZenith = Math.atan(shadowFactor + Math.tan(Math.abs(latRad - declRad)));
  const asrAltitude = 90 - (asrZenith * 180) / Math.PI;
  const asrHA = getHourAngle(asrAltitude);
  const asrHours = noonHours + (asrHA * 180 / Math.PI) / 15;

  // 5. Maghrib calculation (Sunni consensus: immediately upon full solar disk sunset)
  const maghribHours = sunsetHours;

  // 6. Isha calculation
  let ishaHours: number;
  if (methodConfig.ishaIntervalMinutes) {
    // Umm Al-Qura: fixed minutes after Maghrib (typically 90 min)
    ishaHours = maghribHours + (methodConfig.ishaIntervalMinutes / 60);
  } else {
    const ishaHA = getHourAngle(-methodConfig.ishaAngle);
    ishaHours = noonHours + (ishaHA * 180 / Math.PI) / 15;
  }

  // 7. Night length & High latitude adjustment check
  const nightLength = (fajrHours + 24) - sunsetHours;
  if (fajrHA === 0 || isNaN(fajrHours) || isNaN(ishaHours)) {
    // High latitude adjustment fallback
    if (settings.highLatRule === 'SeventhOfTheNight') {
      fajrHours = sunriseHours - (nightLength / 7);
      ishaHours = sunsetHours + (nightLength / 7);
    } else {
      // Middle of Night or AngleBased
      fajrHours = sunriseHours - (nightLength / 2);
      ishaHours = sunsetHours + (nightLength / 2);
    }
  }

  // 8. Qiyam (Tahajjud - Last third of the night)
  const qiyamHours = fajrHours - (nightLength / 3);

  // Apply manual offsets (in minutes)
  const applyOffset = (h: number, offsetMins: number) => h + (offsetMins / 60);

  const finalFajr = applyOffset(fajrHours, settings.manualOffsets.fajr);
  const finalSunrise = applyOffset(sunriseHours, settings.manualOffsets.sunrise);
  const finalDhuhr = applyOffset(dhuhrHours, settings.manualOffsets.dhuhr);
  const finalAsr = applyOffset(asrHours, settings.manualOffsets.asr);
  const finalMaghrib = applyOffset(maghribHours, settings.manualOffsets.maghrib);
  const finalIsha = applyOffset(ishaHours, settings.manualOffsets.isha);
  const finalQiyam = qiyamHours;

  // Helper to convert decimal hours to Date
  const toDate = (h: number): Date => {
    let norm = h % 24;
    if (norm < 0) norm += 24;
    const d = new Date(date);
    const totalMins = Math.round(norm * 60);
    d.setHours(Math.floor(totalMins / 60), totalMins % 60, 0, 0);
    return d;
  };

  const rawTimes = {
    fajr: toDate(finalFajr),
    sunrise: toDate(finalSunrise),
    dhuhr: toDate(finalDhuhr),
    asr: toDate(finalAsr),
    maghrib: toDate(finalMaghrib),
    isha: toDate(finalIsha)
  };

  // Determine next prayer and time remaining
  const now = date.getTime();
  const prayerQueue = [
    { name: 'الفجر', date: rawTimes.fajr },
    { name: 'الشروق', date: rawTimes.sunrise },
    { name: 'الظهر', date: rawTimes.dhuhr },
    { name: 'العصر', date: rawTimes.asr },
    { name: 'المغرب', date: rawTimes.maghrib },
    { name: 'العشاء', date: rawTimes.isha }
  ];

  let nextP = prayerQueue.find(p => p.date.getTime() > now);
  let diffSec = 0;

  if (nextP) {
    diffSec = Math.floor((nextP.date.getTime() - now) / 1000);
  } else {
    // Tomorrow's Fajr
    const tomorrowFajr = new Date(rawTimes.fajr);
    tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
    nextP = { name: 'الفجر', date: tomorrowFajr };
    diffSec = Math.floor((tomorrowFajr.getTime() - now) / 1000);
  }

  const remHours = Math.floor(diffSec / 3600);
  const remMinutes = Math.floor((diffSec % 3600) / 60);
  
  let timeRemainingStr = '';
  if (remHours > 0) {
    timeRemainingStr = `${remHours} ساعة و ${remMinutes} دقيقة`;
  } else {
    timeRemainingStr = `${remMinutes} دقيقة`;
  }

  const cityDate = getCityCalendarDate(date, city.timezone);
  const cityCurrentTime = formatDateTo12HourArabic(cityDate);

  return {
    fajr: formatTo12HourArabic(finalFajr),
    sunrise: formatTo12HourArabic(finalSunrise),
    dhuhr: formatTo12HourArabic(finalDhuhr),
    asr: formatTo12HourArabic(finalAsr),
    maghrib: formatTo12HourArabic(finalMaghrib),
    isha: formatTo12HourArabic(finalIsha),
    qiyam: formatTo12HourArabic(finalQiyam),
    rawTimes,
    nextPrayer: nextP.name,
    nextPrayerTime: formatDateTo12HourArabic(nextP.date),
    timeRemaining: timeRemainingStr,
    timeRemainingSeconds: diffSec,
    cityCurrentTime,
    timezoneOffset: city.timezone
  };
}

/**
 * Calculates Qibla direction angle from True North clockwise using Great Circle Initial Bearing
 */
export function calculatePreciseQibla(userLat: number, userLng: number): { bearing: number; distanceKm: number } {
  const KAABA_LAT = 21.4225;
  const KAABA_LNG = 39.8262;

  const phiK = (KAABA_LAT * Math.PI) / 180;
  const lambdaK = (KAABA_LNG * Math.PI) / 180;
  const phi = (userLat * Math.PI) / 180;
  const lambda = (userLng * Math.PI) / 180;

  const deltaLambda = lambdaK - lambda;
  const y = Math.sin(deltaLambda) * Math.cos(phiK);
  const x = Math.cos(phi) * Math.sin(phiK) - Math.sin(phi) * Math.cos(phiK) * Math.cos(deltaLambda);

  const bearingRad = Math.atan2(y, x);
  const bearingDeg = (bearingRad * 180) / Math.PI;
  const qibla = ((bearingDeg % 360) + 360) % 360;

  // Haversine distance
  const R = 6371; // Earth radius in km
  const dLat = phiK - phi;
  const dLng = lambdaK - lambda;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(phi) * Math.cos(phiK) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c * 10) / 10;

  return {
    bearing: Math.round(qibla * 100) / 100,
    distanceKm
  };
}
