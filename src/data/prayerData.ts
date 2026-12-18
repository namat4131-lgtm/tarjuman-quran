import type { CalculationMethodKey } from './prayerCalculation';

export interface CityLocation {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  timezone: number;
  nameEn?: string;
  countryEn?: string;
  continent?: string;
  continentEn?: string;
  governorate?: string;
  governorateEn?: string;
  admin2?: string;
  admin2En?: string;
  countryCode?: string;
  tzIana?: string;
  defaultMethod?: CalculationMethodKey;
  selectionMethod?: 'gps' | 'manual';
  nearestCityName?: string;
  nearestCityNameEn?: string;
  nearestDistanceKm?: number;
}

export const CITIES_LIST: CityLocation[] = [
  // العراق
  { id: 'baghdad', name: 'بغداد', country: 'العراق', lat: 33.3152, lng: 44.3661, timezone: 3 },
  { id: 'basra', name: 'البصرة', country: 'العراق', lat: 30.5081, lng: 47.7835, timezone: 3 },
  { id: 'mosul', name: 'الموصل', country: 'العراق', lat: 36.3400, lng: 43.1300, timezone: 3 },
  { id: 'erbil', name: 'أربيل', country: 'العراق', lat: 36.1911, lng: 44.0092, timezone: 3 },
  { id: 'najaf', name: 'النجف الأشرف', country: 'العراق', lat: 32.0000, lng: 44.3333, timezone: 3 },
  { id: 'karbala', name: 'كربلاء المقدسة', country: 'العراق', lat: 32.6160, lng: 44.0249, timezone: 3 },
  // السعودية
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262, timezone: 3 },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', lat: 24.5247, lng: 39.5692, timezone: 3 },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753, timezone: 3 },
  { id: 'jeddah', name: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925, timezone: 3 },
  // العالم العربي والإسلامي
  { id: 'cairo', name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, timezone: 2 },
  { id: 'jerusalem', name: 'القدس الشريف', country: 'فلسطين', lat: 31.7683, lng: 35.2137, timezone: 2 },
  { id: 'amman', name: 'عمّان', country: 'الأردن', lat: 31.9454, lng: 35.9284, timezone: 3 },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', lat: 33.5138, lng: 36.2765, timezone: 3 },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708, timezone: 4 },
  { id: 'doha', name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.5310, timezone: 3 },
  { id: 'kuwait', name: 'الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774, timezone: 3 },
  { id: 'manama', name: 'المنامة', country: 'البحرين', lat: 26.2285, lng: 50.5860, timezone: 3 },
  { id: 'muscat', name: 'مسقط', country: 'عُمان', lat: 23.5880, lng: 58.3829, timezone: 4 },
  { id: 'sanaa', name: 'صنعاء', country: 'اليمن', lat: 15.3694, lng: 44.1910, timezone: 3 },
  { id: 'khartoum', name: 'الخرطوم', country: 'السودان', lat: 15.5007, lng: 32.5599, timezone: 2 },
  { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', lat: 32.8872, lng: 13.1913, timezone: 2 },
  { id: 'tunis', name: 'تونس', country: 'تونس', lat: 36.8065, lng: 10.1815, timezone: 1 },
  { id: 'algiers', name: 'الجزائر', country: 'الجزائر', lat: 36.7538, lng: 3.0588, timezone: 1 },
  { id: 'rabat', name: 'الرباط', country: 'المغرب', lat: 34.0209, lng: -6.8416, timezone: 1 },
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784, timezone: 3 },
  { id: 'london', name: 'لندن', country: 'المملكة المتحدة', lat: 51.5074, lng: -0.1278, timezone: 0 },
  { id: 'paris', name: 'باريس', country: 'فرنسا', lat: 48.8566, lng: 2.3522, timezone: 1 }
];

export const KAABA_COORDS = { lat: 21.4225, lng: 39.8262 };

/**
 * Calculates Qibla direction (Great Circle Initial Bearing in degrees clockwise from True North [0, 360))
 */
export function calculateQiblaDirection(userLat: number, userLng: number): number {
  const phiK = (KAABA_COORDS.lat * Math.PI) / 180;
  const lambdaK = (KAABA_COORDS.lng * Math.PI) / 180;
  const phi = (userLat * Math.PI) / 180;
  const lambda = (userLng * Math.PI) / 180;

  const deltaLambda = lambdaK - lambda;
  const y = Math.sin(deltaLambda) * Math.cos(phiK);
  const x = Math.cos(phi) * Math.sin(phiK) - Math.sin(phi) * Math.cos(phiK) * Math.cos(deltaLambda);

  const bearingRad = Math.atan2(y, x);
  const bearingDeg = (bearingRad * 180) / Math.PI;
  const normalized = ((bearingDeg % 360) + 360) % 360;
  return Math.round(normalized * 100) / 100;
}

/**
 * Robust Astronomical Prayer Time Calculation
 */
export function calculatePrayerTimes(city: CityLocation, date: Date = new Date()) {
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 1000 / 60 / 60 / 24);
  const B = (2 * Math.PI * (dayOfYear - 81)) / 365;

  // Equation of time (minutes)
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // Solar declination (degrees)
  const declination = 23.45 * Math.sin(((dayOfYear - 81) * 360 / 365) * (Math.PI / 180));
  const declRad = (declination * Math.PI) / 180;
  const latRad = (city.lat * Math.PI) / 180;

  // Solar noon in hours (UTC)
  const noonUTC = 12 + (4 * (city.timezone * 15 - city.lng) - eot) / 60;

  // Helper to get hour angle for a given zenith angle
  const getHourAngle = (angle: number): number => {
    const angleRad = (angle * Math.PI) / 180;
    const cosHA = (Math.sin(angleRad) - Math.sin(latRad) * Math.sin(declRad)) / (Math.cos(latRad) * Math.cos(declRad));
    if (cosHA > 1) return 0;
    if (cosHA < -1) return Math.PI;
    return Math.acos(cosHA);
  };

  // Fajr: -18.5 deg
  const fajrHA = getHourAngle(-18.5);
  const fajrHours = noonUTC - (fajrHA * 180 / Math.PI) / 15;

  // Sunrise: -0.833 deg
  const sunriseHA = getHourAngle(-0.833);
  const sunriseHours = noonUTC - (sunriseHA * 180 / Math.PI) / 15;

  // Dhuhr: noon + slight buffer
  const dhuhrHours = noonUTC + (2 / 60);

  // Asr (Shafi/Hanbali/Maliki: shadow = 1)
  const asrZenith = Math.atan(1 + Math.tan(Math.abs(latRad - declRad)));
  const asrAngle = 90 - (asrZenith * 180) / Math.PI;
  const asrHA = getHourAngle(asrAngle);
  const asrHours = noonUTC + (asrHA * 180 / Math.PI) / 15;

  // Maghrib: sunset -0.833 deg
  const maghribHours = noonUTC + (sunriseHA * 180 / Math.PI) / 15;

  // Isha: -17.5 deg
  const ishaHA = getHourAngle(-17.5);
  const ishaHours = noonUTC + (ishaHA * 180 / Math.PI) / 15;

  // Format decimal hours to HH:MM format
  const formatTime = (decimalHours: number): string => {
    let normalized = decimalHours % 24;
    if (normalized < 0) normalized += 24;
    const h = Math.floor(normalized);
    const m = Math.floor((normalized - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const times = {
    fajr: formatTime(fajrHours),
    sunrise: formatTime(sunriseHours),
    dhuhr: formatTime(dhuhrHours),
    asr: formatTime(asrHours),
    maghrib: formatTime(maghribHours),
    isha: formatTime(ishaHours),
    qiyam: formatTime(fajrHours - 2.5) // Last third of night approx
  };

  // Determine next prayer and time remaining
  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const toMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  const prayerList = [
    { name: 'الفجر', time: times.fajr, mins: toMinutes(times.fajr) },
    { name: 'الشروق', time: times.sunrise, mins: toMinutes(times.sunrise) },
    { name: 'الظهر', time: times.dhuhr, mins: toMinutes(times.dhuhr) },
    { name: 'العصر', time: times.asr, mins: toMinutes(times.asr) },
    { name: 'المغرب', time: times.maghrib, mins: toMinutes(times.maghrib) },
    { name: 'العشاء', time: times.isha, mins: toMinutes(times.isha) }
  ];

  let nextP = prayerList.find(p => p.mins > currentMinutes);
  let diffMins = 0;

  if (nextP) {
    diffMins = nextP.mins - currentMinutes;
  } else {
    // Tomorrow's Fajr
    nextP = prayerList[0];
    diffMins = (24 * 60 - currentMinutes) + nextP.mins;
  }

  const remHours = Math.floor(diffMins / 60);
  const remMinutes = diffMins % 60;
  const timeRemaining = `${remHours > 0 ? `${remHours} ساعة و ` : ''}${remMinutes} دقيقة`;

  return {
    ...times,
    nextPrayer: nextP.name,
    timeRemaining
  };
}

/**
 * Hijri / Gregorian Date Utilities & Converter
 */
export const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
];

export const GREGORIAN_MONTHS_AR = [
  'يناير / كانون الثاني', 'فبراير / شباط', 'مارس / آذار', 'أبريل / نيسان',
  'مايو / أيار', 'يونيو / حزيران', 'يوليو / تموز', 'أغسطس / آب',
  'سبتمبر / أيلول', 'أكتوبر / تشرين الأول', 'نوفمبر / تشرين الثاني', 'ديسمبر / كانون الأول'
];

export const GREGORIAN_MONTHS_SHORT_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل',
  'مايو', 'يونيو', 'يوليو', 'أغسطس',
  'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

export const WEEKDAYS_AR = [
  'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'
];

export function getHijriDate(targetDate: Date = new Date()): { day: number; month: number; monthName: string; year: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
    const parts = formatter.formatToParts(targetDate);
    const day = parseInt(parts.find(p => p.type === 'day')?.value || '1', 10);
    const month = parseInt(parts.find(p => p.type === 'month')?.value || '1', 10);
    const yearStr = parts.find(p => p.type === 'year')?.value || '1448';
    const year = parseInt(yearStr.replace(/[^0-9]/g, ''), 10);

    const validMonth = isNaN(month) ? 1 : Math.max(1, Math.min(12, month));
    return {
      day: isNaN(day) ? 17 : day,
      month: validMonth,
      monthName: HIJRI_MONTHS_AR[validMonth - 1] || 'جمادى الأولى',
      year: isNaN(year) ? 1448 : year
    };
  } catch {
    return { day: 17, month: 5, monthName: 'جمادى الأولى', year: 1448 };
  }
}

export function getGregorianDate(targetDate: Date = new Date()): {
  day: number;
  month: number;
  monthName: string;
  monthShortName: string;
  year: number;
  weekdayName: string;
} {
  const day = targetDate.getDate();
  const month = targetDate.getMonth() + 1;
  const year = targetDate.getFullYear();
  const weekdayName = WEEKDAYS_AR[targetDate.getDay()] || '';
  return {
    day,
    month,
    monthName: GREGORIAN_MONTHS_AR[month - 1] || '',
    monthShortName: GREGORIAN_MONTHS_SHORT_AR[month - 1] || '',
    year,
    weekdayName
  };
}

/**
 * Convert Hijri (day, month 1..12, year) to Gregorian Date using Umm al-Qura / tabular approximation refined with Intl search
 */
export function convertHijriToGregorian(hDay: number, hMonth: number, hYear: number): Date {
  // Initial astronomical estimate
  const jd =
    Math.floor((11 * hYear + 3) / 30) +
    354 * hYear +
    30 * hMonth -
    Math.floor((hMonth - 1) / 2) +
    hDay +
    1948440 -
    385;

  let l = jd + 68569;
  const n = Math.floor((4 * l) / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const gDay = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const gMonth = j + 2 - 12 * l;
  const gYear = 100 * (n - 49) + i + l;

  const estimated = new Date(gYear, gMonth - 1, gDay, 12, 0, 0);

  // Refine +/- 3 days against getHijriDate (Umm al-Qura) for exact match
  for (let offset = -3; offset <= 3; offset++) {
    const candidate = new Date(estimated.getTime() + offset * 86400000);
    const check = getHijriDate(candidate);
    if (check.year === hYear && check.month === hMonth && check.day === hDay) {
      return candidate;
    }
  }

  return estimated;
}

