import {
  CityLocation,
  MAIN_CITIES_LIST,
  buildGpsCityLocation
} from '../data/geoDatabase';
import type { CalculationMethodKey } from '../data/prayerCalculation';
import type { Language } from '../types';
import { saveLocationPermissionStatus } from './userPreferences';

export const GEONAMES_DATA_URL = '/data/geonames-cities5000.json';

interface GeoNamesCompactFile {
  v: number;
  source: string;
  license: string;
  cc: Record<string, [string, string]>; // CC -> [ar, en]
  tz: string[];
  a1: Record<string, [string, string]>; // CC.admin1 -> [ar, en]
  a2: Record<string, [string, string]>; // CC.admin1.admin2 -> [ar, en]
  /** [gid, nameEn, nameAr, lat, lng, cc, a1Key, a2Key, tzIdx, pop] */
  c: Array<[number, string, string, number, number, string, string, string, number, number]>;
}

export interface GeoNamesIndex {
  raw: GeoNamesCompactFile;
  totalCities: number;
  searchCityArNorm: string[];
  searchCityEnNorm: string[];
  searchFullNorm: string[];
}

const EUROPE_COUNTRY_CODES = new Set<string>([
  'GB', 'FR', 'DE', 'NL', 'BE', 'ES', 'IT', 'SE', 'NO', 'DK', 'FI', 'AT', 'CH',
  'IE', 'PT', 'PL', 'CZ', 'HU', 'RO', 'BG', 'GR', 'HR', 'RS', 'BA', 'AL', 'XK',
  'MK', 'ME', 'SI', 'SK', 'UA', 'RU', 'BY', 'LT', 'LV', 'EE', 'IS', 'LU', 'MT',
  'CY', 'MD', 'GE', 'AM', 'AZ', 'MC', 'AD', 'LI', 'SM', 'VA', 'GI'
]);

const LEGACY_COUNTRY_TO_CC: Record<string, string> = {
  iraq: 'IQ',
  'saudi arabia': 'SA',
  egypt: 'EG',
  jordan: 'JO',
  kuwait: 'KW',
  turkey: 'TR',
  'united arab emirates': 'AE',
  qatar: 'QA',
  bahrain: 'BH',
  oman: 'OM',
  yemen: 'YE',
  syria: 'SY',
  lebanon: 'LB',
  palestine: 'PS',
  morocco: 'MA',
  algeria: 'DZ',
  tunisia: 'TN',
  libya: 'LY',
  sudan: 'SD',
  mauritania: 'MR',
  somalia: 'SO',
  'united kingdom': 'GB',
  france: 'FR',
  germany: 'DE',
  'united states': 'US',
  canada: 'CA',
  australia: 'AU',
  pakistan: 'PK',
  india: 'IN',
  bangladesh: 'BD',
  indonesia: 'ID',
  malaysia: 'MY'
};

export function inferCountryCodeFromCity(city: Partial<CityLocation>): string {
  if (city.countryCode && city.countryCode.length === 2) {
    return city.countryCode.toUpperCase();
  }
  const cEn = (city.countryEn || '').trim().toLowerCase();
  return LEGACY_COUNTRY_TO_CC[cEn] || '';
}

/**
 * Default astronomical calculation method per ISO-3166 alpha-2 country code:
 * - SA: UmmAlQura
 * - EG: Egypt (Egyptian General Authority of Survey)
 * - JO: Jordan (Ministry of Awqaf Jordan: 18°/18° + Maghrib +5 min precaution)
 * - IQ: IraqSunni (Iraqi Sunni Endowment Diwan: 18°/18°)
 * - KW: Kuwait
 * - TR: Turkey (Diyanet)
 * - US / CA: ISNA (NorthAmerica)
 * - PK / IN / BD / AF: Karachi
 * - Europe & all other countries: MuslimWorldLeague (MWL)
 */
export function getDefaultMethodForCountryCode(cc?: string): CalculationMethodKey {
  const code = (cc || '').trim().toUpperCase();
  if (code === 'SA') return 'UmmAlQura';
  if (code === 'EG') return 'Egypt';
  if (code === 'JO') return 'Jordan';
  if (code === 'IQ') return 'IraqSunni';
  if (code === 'KW') return 'Kuwait';
  if (code === 'TR') return 'Turkey';
  if (code === 'AE') return 'Dubai';
  if (code === 'QA') return 'Qatar';
  if (code === 'SG') return 'Singapore';
  if (code === 'US' || code === 'CA') return 'ISNA';
  if (code === 'PK' || code === 'IN' || code === 'BD' || code === 'AF') return 'Karachi';
  if (EUROPE_COUNTRY_CODES.has(code)) return 'MWL';
  return 'MWL';
}

export function normalizeArabicForGeoSearch(text: string): string {
  return (text || '')
    .replace(/[\u200E\u200F\u202A-\u202E\uFEFF]/g, '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBidi(text: string): string {
  return (text || '').replace(/[\u200E\u200F\u202A-\u202E\uFEFF]/g, '').trim();
}

/**
 * Exact spherical Haversine distance in kilometers between two WGS84 points.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) *
      Math.cos(lat2 * toRad) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Compute exact UTC offset in hours (including DST) for an IANA timezone at a given instant.
 */
export function getTimezoneOffsetHoursForIana(
  tzIana: string,
  date: Date = new Date()
): number {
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
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const asUtcMs = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      map.hour % 24,
      map.minute,
      map.second
    );
    const diffHours = (asUtcMs - date.getTime()) / 3_600_000;
    return Math.round(diffHours * 4) / 4; // quarter-hour precision (e.g. +5.5, +5.75)
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}

export function formatCityFullPath(
  city: CityLocation,
  language: Language = 'ar'
): string {
  const isEn = language === 'en';
  const name = isEn ? city.nameEn || city.name : city.name || city.nameEn;
  const admin2 = isEn ? city.admin2En || city.admin2 : city.admin2 || city.admin2En;
  const admin1 = isEn ? city.governorateEn || city.governorate : city.governorate || city.governorateEn;
  const country = isEn ? city.countryEn || city.country : city.country || city.countryEn;

  const parts: string[] = [];
  const pushUnique = (val?: string) => {
    const clean = cleanBidi(val || '');
    if (!clean) return;
    const norm = normalizeArabicForGeoSearch(clean);
    if (!parts.some((p) => normalizeArabicForGeoSearch(p) === norm)) {
      parts.push(clean);
    }
  };

  pushUnique(name);
  pushUnique(admin2);
  pushUnique(admin1);
  pushUnique(country);
  return parts.join(isEn ? ', ' : '، ');
}

export function formatCitySubPath(
  city: CityLocation,
  language: Language = 'ar'
): string {
  const isEn = language === 'en';
  const nameNorm = normalizeArabicForGeoSearch(isEn ? city.nameEn : city.name);
  const admin2 = isEn ? city.admin2En || city.admin2 : city.admin2 || city.admin2En;
  const admin1 = isEn ? city.governorateEn || city.governorate : city.governorate || city.governorateEn;
  const country = isEn ? city.countryEn || city.country : city.country || city.countryEn;

  const parts: string[] = [];
  const pushUnique = (val?: string) => {
    const clean = cleanBidi(val || '');
    if (!clean) return;
    const norm = normalizeArabicForGeoSearch(clean);
    if (norm === nameNorm) return;
    if (!parts.some((p) => normalizeArabicForGeoSearch(p) === norm)) {
      parts.push(clean);
    }
  };

  pushUnique(admin2);
  pushUnique(admin1);
  pushUnique(country);
  return parts.join(isEn ? ', ' : '، ');
}

function hydrateGeoNamesRow(
  db: GeoNamesIndex,
  row: GeoNamesCompactFile['c'][number]
): CityLocation {
  const [gid, nameEnRaw, nameArRaw, lat, lng, cc, a1Key, a2Key, tzIdx] = row;
  const ccPair = db.raw.cc[cc] || ['', cc];
  const a1Pair = a1Key ? db.raw.a1[a1Key] : undefined;
  const a2Pair = a2Key ? db.raw.a2[a2Key] : undefined;
  const tzIana = db.raw.tz[tzIdx] || 'UTC';
  const tzOffset = getTimezoneOffsetHoursForIana(tzIana);

  const nameEn = cleanBidi(nameEnRaw);
  const nameAr = cleanBidi(nameArRaw) || nameEn;
  const countryEn = cleanBidi(ccPair[1]);
  const countryAr = cleanBidi(ccPair[0]) || countryEn;
  const govEn = a1Pair ? cleanBidi(a1Pair[1]) : '';
  const govAr = a1Pair ? cleanBidi(a1Pair[0]) || govEn : '';
  const a2En = a2Pair ? cleanBidi(a2Pair[1]) : '';
  const a2Ar = a2Pair ? cleanBidi(a2Pair[0]) || a2En : '';

  return {
    id: `gn-${gid}`,
    name: nameAr,
    nameEn,
    country: countryAr,
    countryEn,
    countryCode: cc,
    continent: '',
    continentEn: '',
    governorate: govAr,
    governorateEn: govEn,
    admin2: a2Ar || undefined,
    admin2En: a2En || undefined,
    tzIana,
    lat,
    lng,
    timezone: tzOffset,
    defaultMethod: getDefaultMethodForCountryCode(cc),
    selectionMethod: 'manual'
  };
}

let cachedIndexPromise: Promise<GeoNamesIndex | null> | null = null;
let cachedIndexSync: GeoNamesIndex | null = null;

export function getCachedGeoNamesIndex(): GeoNamesIndex | null {
  return cachedIndexSync;
}

export function buildGeoNamesIndex(raw: GeoNamesCompactFile): GeoNamesIndex {
  const n = raw.c.length;
  const searchCityArNorm = new Array<string>(n);
  const searchCityEnNorm = new Array<string>(n);
  const searchFullNorm = new Array<string>(n);

  for (let i = 0; i < n; i++) {
    const row = raw.c[i];
    const nameEn = row[1];
    const nameAr = row[2];
    const cc = row[5];
    const a1Key = row[6];
    const a2Key = row[7];
    const ccPair = raw.cc[cc];
    const a1Pair = a1Key ? raw.a1[a1Key] : undefined;
    const a2Pair = a2Key ? raw.a2[a2Key] : undefined;

    const cArNorm = normalizeArabicForGeoSearch(nameAr);
    const cEnNorm = normalizeArabicForGeoSearch(nameEn);
    searchCityArNorm[i] = cArNorm;
    searchCityEnNorm[i] = cEnNorm;
    searchFullNorm[i] = [
      cArNorm,
      cEnNorm,
      a2Pair ? normalizeArabicForGeoSearch(a2Pair[0]) : '',
      a2Pair ? normalizeArabicForGeoSearch(a2Pair[1]) : '',
      a1Pair ? normalizeArabicForGeoSearch(a1Pair[0]) : '',
      a1Pair ? normalizeArabicForGeoSearch(a1Pair[1]) : '',
      ccPair ? normalizeArabicForGeoSearch(ccPair[0]) : '',
      ccPair ? normalizeArabicForGeoSearch(ccPair[1]) : '',
      cc.toLowerCase()
    ]
      .filter(Boolean)
      .join(' ');
  }

  return {
    raw,
    totalCities: n,
    searchCityArNorm,
    searchCityEnNorm,
    searchFullNorm
  };
}

/**
 * Lazy-load & cache the local GeoNames cities5000 dataset (/data/geonames-cities5000.json).
 */
export function loadGeoNamesDatabase(): Promise<GeoNamesIndex | null> {
  if (cachedIndexSync) return Promise.resolve(cachedIndexSync);
  if (!cachedIndexPromise) {
    cachedIndexPromise = (async () => {
      try {
        let raw: GeoNamesCompactFile;
        if (typeof window === 'undefined') {
          try {
            const fs = await import('fs');
            const path = await import('path');
            const absPath = path.resolve(process.cwd(), 'public' + GEONAMES_DATA_URL);
            raw = JSON.parse(fs.readFileSync(absPath, 'utf8'));
          } catch {
            const res = await fetch(GEONAMES_DATA_URL, { cache: 'force-cache' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            raw = (await res.json()) as GeoNamesCompactFile;
          }
        } else {
          const res = await fetch(GEONAMES_DATA_URL, { cache: 'force-cache' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          raw = (await res.json()) as GeoNamesCompactFile;
        }
        if (!raw || !Array.isArray(raw.c) || !raw.c.length) {
          throw new Error('Invalid GeoNames dataset format');
        }
        const idx = buildGeoNamesIndex(raw);
        cachedIndexSync = idx;
        return idx;
      } catch (err) {
        console.warn('[GeoNames] Failed to load local cities5000 database:', err);
        cachedIndexPromise = null;
        return null;
      }
    })();
  }
  return cachedIndexPromise;
}

/**
 * Search the entire local GeoNames cities5000 index across Arabic & original names
 * of city, district (admin2), governorate/province (admin1), and country.
 */
export function searchGeoNamesCities(
  db: GeoNamesIndex,
  rawQuery: string,
  limit = 60
): CityLocation[] {
  const qNorm = normalizeArabicForGeoSearch(rawQuery);
  if (!qNorm) return [];
  const terms = qNorm.split(' ').filter(Boolean);
  if (!terms.length) return [];

  const matches: Array<{ idx: number; score: number }> = [];
  const n = db.totalCities;
  const rows = db.raw.c;

  for (let i = 0; i < n; i++) {
    const full = db.searchFullNorm[i];
    let allMatch = true;
    for (let t = 0; t < terms.length; t++) {
      if (!full.includes(terms[t])) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;

    const cAr = db.searchCityArNorm[i];
    const cEn = db.searchCityEnNorm[i];
    const pop = rows[i][9] || 0;

    let score = 0;
    if (cAr === qNorm || cEn === qNorm) score = 1000;
    else if (cAr.startsWith(qNorm) || cEn.startsWith(qNorm)) score = 700;
    else if (cAr.includes(qNorm) || cEn.includes(qNorm)) score = 400;
    else score = 100;

    // Tie-break by population (log scale) so major cities rank first
    score += Math.min(80, Math.log10(Math.max(10, pop)) * 11);
    matches.push({ idx: i, score });
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit).map((m) => hydrateGeoNamesRow(db, rows[m.idx]));
}

/**
 * Find the nearest city in GeoNames cities5000 using exact spherical Haversine distance.
 */
export function findNearestGeoNamesCity(
  db: GeoNamesIndex,
  lat: number,
  lng: number
): { city: CityLocation; distanceKm: number } {
  const rows = db.raw.c;
  let bestIdx = 0;
  let bestDist = Infinity;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const d = haversineDistanceKm(lat, lng, r[3], r[4]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }

  return {
    city: hydrateGeoNamesRow(db, rows[bestIdx]),
    distanceKm: Math.round(bestDist * 10) / 10
  };
}

/**
 * Build a transparent, accurate GPS CityLocation keeping actual GPS coordinates
 * for astronomical precision while taking IANA timezone, country code, default method,
 * and human-readable path from the nearest city in GeoNames cities5000.
 */
export function buildExactGpsCityLocation(
  lat: number,
  lng: number,
  db?: GeoNamesIndex | null
): CityLocation {
  if (db) {
    const { city: nearest, distanceKm } = findNearestGeoNamesCity(db, lat, lng);
    const fullPathAr = formatCityFullPath(nearest, 'ar');
    const fullPathEn = formatCityFullPath(nearest, 'en');
    return {
      ...nearest,
      id: `gps-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      lat,
      lng,
      timezone: getTimezoneOffsetHoursForIana(nearest.tzIana || 'UTC'),
      selectionMethod: 'gps',
      nearestCityName: fullPathAr,
      nearestCityNameEn: fullPathEn,
      nearestDistanceKm: distanceKm
    };
  }

  // Fallback if local GeoNames JSON failed to load — uses bundled MAIN_CITIES_LIST Haversine
  let nearestLegacy = MAIN_CITIES_LIST[0];
  let bestDist = Infinity;
  for (const c of MAIN_CITIES_LIST) {
    const d = haversineDistanceKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      nearestLegacy = c;
    }
  }
  const baseGps = buildGpsCityLocation(lat, lng, nearestLegacy?.timezone);
  const cc = inferCountryCodeFromCity(baseGps);
  const distanceKm = Math.round(bestDist * 10) / 10;
  return {
    ...baseGps,
    countryCode: cc || undefined,
    defaultMethod: getDefaultMethodForCountryCode(cc),
    nearestCityName: formatCityFullPath(baseGps, 'ar'),
    nearestCityNameEn: formatCityFullPath(baseGps, 'en'),
    nearestDistanceKm: distanceKm,
    selectionMethod: 'gps'
  };
}

export function formatGpsDisplayLabel(
  city: CityLocation,
  language: Language = 'ar'
): string {
  const isGps = city.selectionMethod === 'gps' || city.id.startsWith('gps-');
  if (!isGps) {
    return formatCityFullPath(city, language);
  }
  const nearestLabel =
    language === 'en'
      ? city.nearestCityNameEn || formatCityFullPath(city, 'en')
      : city.nearestCityName || formatCityFullPath(city, 'ar');
  const distText =
    typeof city.nearestDistanceKm === 'number'
      ? language === 'en'
        ? ` (${city.nearestDistanceKm} km)`
        : ` (${city.nearestDistanceKm} كم)`
      : '';
  if (language === 'en') {
    return `Your exact location — nearest city: ${nearestLabel}${distText}`;
  }
  if (language === 'tr') {
    return `Tam konumunuz — en yakın şehir: ${nearestLabel}${distText}`;
  }
  if (language === 'ku') {
    return `شوێنی وردی تۆ — نزیکترین شار: ${nearestLabel}${distText}`;
  }
  return `موقعك الدقيق — أقرب مدينة: ${nearestLabel}${distText}`;
}

export function getGpsErrorMessage(
  code: number | 'unsupported' | 'unknown',
  language: Language = 'ar'
): string {
  if (code === 'unsupported') {
    if (language === 'en') {
      return 'Location services (GPS) are not supported in this browser. Please select your city manually.';
    }
    if (language === 'tr') {
      return 'Bu tarayıcıda GPS konum servisi desteklenmiyor. Lütfen şehrinizi manuel olarak seçin.';
    }
    if (language === 'ku') {
      return 'خزمەتگوزاری شوێن (GPS) لەم وێبگەڕەدا پشتگیری ناکرێت. تکایە شارەکەت بە دەستی هەڵبژێرە.';
    }
    return 'خاصية تحديد الموقع (GPS) غير مدعومة في هذا المتصفح. يرجى اختيار مدينتك يدوياً من القائمة.';
  }
  if (code === 1) {
    if (language === 'en') {
      return 'Location permission was denied. Please enable location permission in browser settings or choose your city manually.';
    }
    if (language === 'tr') {
      return 'Konum izni reddedildi. Lütfen tarayıcı ayarlarından izin verin veya şehrinizi manuel seçin.';
    }
    if (language === 'ku') {
      return 'مۆڵەتی شوێن ڕەتکرایەوە. تکایە لە ڕێکخستنەکانی وێبگەڕ ڕێگەی پێبدە یان شارەکەت بە دەستی هەڵبژێرە.';
    }
    return 'تم رفض إذن الموقع الجغرافي. يمكنك السماح بالوصول للموقع من إعدادات المتصفح أو اختيار مدينتك يدوياً.';
  }
  if (code === 2) {
    if (language === 'en') {
      return 'Your location is currently unavailable (weak GPS signal). Please try again or choose your city manually.';
    }
    if (language === 'tr') {
      return 'Konumunuz şu anda alınamıyor (zayıf GPS sinyali). Tekrar deneyin veya şehrinizi manuel seçin.';
    }
    if (language === 'ku') {
      return 'ئێستا شوێنەکەت بەردەست نییە (سیگناڵی GPS لاوازە). تکایە دووبارە هەوڵبدەرەوە یان شارەکەت بە دەستی هەڵبژێرە.';
    }
    return 'الموقع غير متوفر حالياً (قد تكون إشارة GPS ضعيفة أو خدمة الموقع متوقفة). يرجى المحاولة مجدداً أو اختيار مدينتك يدوياً.';
  }
  if (code === 3) {
    if (language === 'en') {
      return 'Location request timed out. Please try again outdoors or choose your city manually.';
    }
    if (language === 'tr') {
      return 'Konum isteği zaman aşımına uğradı. Lütfen tekrar deneyin veya şehrinizi manuel seçin.';
    }
    if (language === 'ku') {
      return 'کاتی داواکاری شوێن تەواو بوو. تکایە دووبارە هەوڵبدەرەوە یان شارەکەت بە دەستی هەڵبژێرە.';
    }
    return 'انتهت مهلة تحديد الموقع عبر GPS. يرجى المحاولة مرة أخرى أو اختيار مدينتك يدوياً.';
  }
  if (language === 'en') {
    return 'Could not determine your GPS location. Please choose your city manually.';
  }
  return 'تعذر تحديد موقعك عبر GPS. يرجى اختيار مدينتك يدوياً من القائمة.';
}

/**
 * Request high-accuracy GPS directly from the device (NO IP geolocation ever).
 */
export function detectHighAccuracyGpsLocation(
  language: Language = 'ar'
): Promise<{ ok: true; city: CityLocation } | { ok: false; errorMessage: string; code: number | 'unsupported' }> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({
      ok: false,
      code: 'unsupported',
      errorMessage: getGpsErrorMessage('unsupported', language)
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        saveLocationPermissionStatus('granted');
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const db = await loadGeoNamesDatabase();
        const gpsCity = buildExactGpsCityLocation(lat, lng, db);
        resolve({ ok: true, city: gpsCity });
      },
      (err) => {
        const code = err && typeof err.code === 'number' ? err.code : 0;
        if (code === 1) {
          saveLocationPermissionStatus('denied');
        }
        resolve({
          ok: false,
          code,
          errorMessage: getGpsErrorMessage(code, language)
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }
    );
  });
}
