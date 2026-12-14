import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  ArrowRight,
  Compass,
  MapPin,
  Navigation,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  SlidersHorizontal
} from 'lucide-react';
import {
  CityLocation,
  buildGpsCityLocation,
  normalizeToMainCity
} from '../data/geoDatabase';
import { Theme } from '../types';
import { Language } from '../utils/i18n';
import { getLocalizedCityName, getLocalizedCountryName } from '../utils/locationI18n';

export interface QiblaViewProps {
  selectedCity?: CityLocation | null;
  onSelectCity?: (city: CityLocation) => void;
  onOpenCitySelector?: () => void;
  onBack?: () => void;
  theme?: Theme;
  language?: Language;
}

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;
const ALIGNMENT_THRESHOLD_DEG = 5;

/**
 * Exact spherical trigonometry bearing (0..360° clockwise from True North)
 * and Haversine distance (km) from any point on Earth to the Kaaba.
 */
export function calculateExactQibla(
  userLat: number,
  userLng: number
): { bearing: number; distanceKm: number } {
  const phiK = (KAABA_LAT * Math.PI) / 180;
  const lambdaK = (KAABA_LNG * Math.PI) / 180;
  const phi = (userLat * Math.PI) / 180;
  const lambda = (userLng * Math.PI) / 180;

  const deltaLambda = lambdaK - lambda;
  const y = Math.sin(deltaLambda) * Math.cos(phiK);
  const x =
    Math.cos(phi) * Math.sin(phiK) -
    Math.sin(phi) * Math.cos(phiK) * Math.cos(deltaLambda);

  const bearingRad = Math.atan2(y, x);
  const bearingDeg = ((bearingRad * 180) / Math.PI + 360) % 360;

  const R = 6371;
  const dLat = phiK - phi;
  const dLng = lambdaK - lambda;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(phi) * Math.cos(phiK) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  return {
    bearing: Math.round(bearingDeg * 10) / 10,
    distanceKm
  };
}

/**
 * Core Qibla arrow calculation:
 * arrowAngle = (qiblaBearing - deviceHeading + 360) % 360
 * signedDelta in [-180, +180]:
 *   0°     => directly ahead
 *  +90°    => 90° to the right
 *  -90°    => 90° to the left
 *  ±180°   => directly behind the user
 */
export function computeQiblaArrowAngles(
  qiblaBearing: number,
  deviceHeading: number
): { arrowAngle: number; signedDelta: number } {
  const arrowAngle = (((qiblaBearing - deviceHeading) % 360) + 360) % 360;
  const signedDelta = ((arrowAngle + 540) % 360) - 180;
  return { arrowAngle, signedDelta };
}

/**
 * Shortest angular difference (target - current) in [-180, +180]
 */
function shortestAngleDelta(target: number, current: number): number {
  return (((target - current) % 360) + 540) % 360 - 180;
}

/**
 * Current screen rotation angle (0, 90, 180, 270) for portrait/landscape compensation
 */
function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' ? legacy : 0;
}

/**
 * Extract true magnetic/compass heading (0..360° clockwise from North)
 * using magnetometer + accelerometer tilt compensation + screen rotation angle.
 */
function extractDeviceCompassHeading(event: DeviceOrientationEvent): number | null {
  const screenAngle = getScreenOrientationAngle();

  // 1. iOS Safari native true magnetic compass heading (already tilt-compensated)
  const webkitHeading = (
    event as DeviceOrientationEvent & { webkitCompassHeading?: number }
  ).webkitCompassHeading;
  if (typeof webkitHeading === 'number' && Number.isFinite(webkitHeading)) {
    return (((webkitHeading + screenAngle) % 360) + 360) % 360;
  }

  // 2. Android / W3C deviceorientationabsolute (or absolute === true)
  if (typeof event.alpha !== 'number' || !Number.isFinite(event.alpha)) {
    return null;
  }

  const alpha = event.alpha;
  const beta = typeof event.beta === 'number' && Number.isFinite(event.beta) ? event.beta : 0;
  const gamma = typeof event.gamma === 'number' && Number.isFinite(event.gamma) ? event.gamma : 0;

  let heading: number;

  if (Math.abs(beta) > 45) {
    // Phone held upright/tilted: project back-facing camera axis [0, 0, -1] onto Earth horizontal plane
    const a = (alpha * Math.PI) / 180;
    const b = (beta * Math.PI) / 180;
    const g = (gamma * Math.PI) / 180;

    const cA = Math.cos(a);
    const sA = Math.sin(a);
    const sB = Math.sin(b);
    const cG = Math.cos(g);
    const sG = Math.sin(g);

    const east = -cA * sG - sA * sB * cG;
    const north = -sA * sG + cA * sB * cG;
    heading = ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360;
  } else {
    // Phone held flat / slightly angled: project top-of-phone axis [0, 1, 0] onto Earth horizontal plane
    heading = (360 - alpha) % 360;
  }

  return (((heading + screenAngle) % 360) + 360) % 360;
}

function getCardinalArabic(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'شمال';
  if (normalized < 67.5) return 'شمال شرق';
  if (normalized < 112.5) return 'شرق';
  if (normalized < 157.5) return 'جنوب شرق';
  if (normalized < 202.5) return 'جنوب';
  if (normalized < 247.5) return 'جنوب غرب';
  if (normalized < 292.5) return 'غرب';
  return 'شمال غرب';
}

export const QiblaView: React.FC<QiblaViewProps> = ({
  selectedCity,
  onSelectCity,
  onOpenCitySelector,
  onBack,
  theme = 'light',
  language = 'ar'
}) => {
  const isDark = theme === 'dark';
  const activeCity = useMemo(
    () => (selectedCity ? normalizeToMainCity(selectedCity) : null),
    [selectedCity]
  );
  const localizedCityName = activeCity ? getLocalizedCityName(activeCity, language) : '';
  const localizedCountryName = activeCity ? getLocalizedCountryName(activeCity, language) : '';

  // Geographic coordinates (strictly from chosen city or user-triggered GPS — never hardcoded Baghdad)
  const [coords, setCoords] = useState<{ lat: number; lng: number; source: 'city' | 'gps' } | null>(
    activeCity
      ? {
          lat: activeCity.lat,
          lng: activeCity.lng,
          source: activeCity.selectionMethod === 'gps' || activeCity.id.startsWith('gps-') ? 'gps' : 'city'
        }
      : null
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);

  // Sync coordinates when user chooses a different main city from the modal
  useEffect(() => {
    if (activeCity) {
      setCoords({
        lat: activeCity.lat,
        lng: activeCity.lng,
        source: activeCity.selectionMethod === 'gps' || activeCity.id.startsWith('gps-') ? 'gps' : 'city'
      });
    } else {
      setCoords(null);
    }
  }, [activeCity?.id, activeCity?.lat, activeCity?.lng, activeCity?.selectionMethod]);

  // Exact Qibla geographic bearing & distance (0,0 placeholder only unused when coords is null)
  const qiblaData = useMemo(
    () => (coords ? calculateExactQibla(coords.lat, coords.lng) : { bearing: 0, distanceKm: 0 }),
    [coords]
  );

  // Live sensor state vs interactive 360° test state
  const [mode, setMode] = useState<'sensor' | 'test'>('sensor');
  const [sensorPermissionState, setSensorPermissionState] = useState<
    'idle' | 'needs-permission' | 'active' | 'denied' | 'unavailable'
  >('idle');
  const [hasLiveSensorEvent, setHasLiveSensorEvent] = useState(false);
  const [sensorTiltWarning, setSensorTiltWarning] = useState(false);

  // Heading in degrees [0, 360)
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  // Test mode heading & 360° auto-sweep toggle
  const [testHeading, setTestHeading] = useState<number>(0);
  const [isAutoSweeping, setIsAutoSweeping] = useState<boolean>(false);

  // Continuous unwrapped angles so 359° -> 0° rotates smoothly without backward jump
  const [unwrappedDialAngle, setUnwrappedDialAngle] = useState<number>(0);
  const [unwrappedArrowAngle, setUnwrappedArrowAngle] = useState<number>(qiblaData.bearing);

  const smoothSinRef = useRef<number>(0);
  const smoothCosRef = useRef<number>(1);
  const hasInitialHeadingRef = useRef<boolean>(false);
  const rawHeadingRef = useRef<number>(0);
  const hasAbsoluteSensorRef = useRef<boolean>(false);
  const prevAlignedRef = useRef<boolean>(false);

  const effectiveHeading = mode === 'sensor' ? deviceHeading : testHeading;

  // Compute real-time relative Qibla arrow angle: arrowAngle = qiblaBearing - deviceHeading
  const { arrowAngle, signedDelta } = useMemo(
    () => computeQiblaArrowAngles(qiblaData.bearing, effectiveHeading),
    [qiblaData.bearing, effectiveHeading]
  );

  const isAligned = Math.abs(signedDelta) <= ALIGNMENT_THRESHOLD_DEG;
  const isBehind = Math.abs(signedDelta) >= 135;

  // Update continuous unwrapped rotation values whenever heading or Qibla bearing changes
  useEffect(() => {
    const targetDial = ((-effectiveHeading % 360) + 360) % 360;
    const targetArrow = arrowAngle;

    setUnwrappedDialAngle((prev) => prev + shortestAngleDelta(targetDial, prev));
    setUnwrappedArrowAngle((prev) => prev + shortestAngleDelta(targetArrow, prev));
  }, [effectiveHeading, arrowAngle]);

  // Subtle haptic confirmation when user rotates directly onto Qibla alignment
  useEffect(() => {
    if (isAligned && !prevAlignedRef.current) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(35);
        } catch {
          // ignore vibration restrictions
        }
      }
    }
    prevAlignedRef.current = isAligned;
  }, [isAligned]);

  // Attach continuous device orientation listeners (Magnetometer + Accelerometer fusion)
  const attachSensorListeners = useCallback(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorPermissionState('unavailable');
      return () => {};
    }

    let rafPending = false;
    let latestAlphaHeading: number | null = null;
    let latestTiltExtreme = false;

    const flushHeadingFrame = () => {
      rafPending = false;
      if (latestAlphaHeading === null) return;

      const rad = (latestAlphaHeading * Math.PI) / 180;
      const sinVal = Math.sin(rad);
      const cosVal = Math.cos(rad);

      // Circular exponential low-pass filter (smooths magnetic jitter while staying responsive)
      const smoothingFactor = 0.24;
      if (!hasInitialHeadingRef.current) {
        smoothSinRef.current = sinVal;
        smoothCosRef.current = cosVal;
        hasInitialHeadingRef.current = true;
      } else {
        smoothSinRef.current += smoothingFactor * (sinVal - smoothSinRef.current);
        smoothCosRef.current += smoothingFactor * (cosVal - smoothCosRef.current);
      }

      const filteredDeg =
        ((Math.atan2(smoothSinRef.current, smoothCosRef.current) * 180) / Math.PI + 360) % 360;
      const roundedDeg = Math.round(filteredDeg * 10) / 10;

      rawHeadingRef.current = roundedDeg;
      setDeviceHeading(roundedDeg);
      setHasLiveSensorEvent(true);
      setSensorPermissionState('active');
      setSensorTiltWarning(latestTiltExtreme);
    };

    const handleOrientationEvent = (event: DeviceOrientationEvent, isAbsoluteEvent: boolean) => {
      if (isAbsoluteEvent) {
        hasAbsoluteSensorRef.current = true;
      } else if (
        hasAbsoluteSensorRef.current &&
        typeof (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
          .webkitCompassHeading !== 'number'
      ) {
        // Ignore relative fallback events once absolute magnetometer stream is active
        return;
      }

      const heading = extractDeviceCompassHeading(event);
      if (heading === null) return;

      const betaAbs = Math.abs(event.beta ?? 0);
      const gammaAbs = Math.abs(event.gamma ?? 0);
      latestTiltExtreme = betaAbs > 75 || gammaAbs > 65;
      latestAlphaHeading = heading;

      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(flushHeadingFrame);
      }
    };

    const onAbsolute = (e: Event) =>
      handleOrientationEvent(e as DeviceOrientationEvent, true);
    const onStandard = (e: Event) =>
      handleOrientationEvent(e as DeviceOrientationEvent, Boolean((e as DeviceOrientationEvent).absolute));

    window.addEventListener('deviceorientationabsolute', onAbsolute, true);
    window.addEventListener('deviceorientation', onStandard, true);

    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
      window.removeEventListener('deviceorientation', onStandard, true);
    };
  }, []);

  // Initialize sensors on mount (detecting iOS 13+ permission requirement cleanly)
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorPermissionState('unavailable');
      return;
    }

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      setSensorPermissionState('needs-permission');
      return;
    }

    const detach = attachSensorListeners();

    // If no real hardware compass event arrives within 2s (e.g. desktop browser), show clear prompt
    const checkTimer = window.setTimeout(() => {
      if (!hasInitialHeadingRef.current) {
        setSensorPermissionState((prev) => (prev === 'active' ? prev : 'unavailable'));
      }
    }, 2200);

    return () => {
      window.clearTimeout(checkTimer);
      detach();
    };
  }, [attachSensorListeners]);

  // Explicit iOS 13+ sensor permission request on user tap
  const handleRequestSensorPermission = async () => {
    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const result = await DOE.requestPermission();
        if (result === 'granted') {
          setSensorPermissionState('active');
          setMode('sensor');
          attachSensorListeners();
        } else {
          setSensorPermissionState('denied');
        }
      } catch {
        setSensorPermissionState('denied');
      }
    } else {
      setMode('sensor');
      attachSensorListeners();
    }
  };

  // Continuous 360° rotation test loop for verifying 90° / 180° / 270° / 360° behavior
  useEffect(() => {
    if (mode !== 'test' || !isAutoSweeping) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setTestHeading((prev) => (prev + dt * 60) % 360); // 60°/sec smooth continuous 360° rotation
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [mode, isAutoSweeping]);

  // GPS precision location update (requested strictly on click)
  const handleRefreshGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatusMsg(
        language === 'en'
          ? 'GPS is not available in this browser. Please select your city manually.'
          : language === 'tr'
          ? 'Bu tarayıcıda GPS kullanılamıyor. Lütfen şehrinizi manuel olarak seçin.'
          : language === 'ku'
          ? 'GPS لەم وێبگەڕەدا بەردەست نییە. تکایە شارەکەت بە دەستی هەڵبژێرە.'
          : 'خدمة GPS غير متوفرة في هذا المتصفح. يرجى اختيار مدينتك يدوياً.'
      );
      return;
    }

    setGpsLoading(true);
    setGpsStatusMsg(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const tz = -new Date().getTimezoneOffset() / 60;
        const gpsCity = buildGpsCityLocation(lat, lng, tz);

        setCoords({ lat: gpsCity.lat, lng: gpsCity.lng, source: 'gps' });
        const displayName = getLocalizedCityName(gpsCity, language);
        setGpsStatusMsg(
          language === 'en'
            ? `Location updated via GPS — ${displayName}`
            : language === 'tr'
            ? `Konum GPS ile güncellendi — ${displayName}`
            : language === 'ku'
            ? `شوێن بە GPS نوێکرایەوە — ${displayName}`
            : `تم تحديث الموقع بدقة GPS — ${displayName}`
        );

        if (onSelectCity) {
          onSelectCity(gpsCity);
        }
      },
      (err) => {
        setGpsLoading(false);
        const isDenied = err && err.code === 1;
        setGpsStatusMsg(
          isDenied
            ? language === 'en'
              ? 'Location permission was denied. Please choose your city manually.'
              : language === 'tr'
              ? 'Konum izni reddedildi. Lütfen şehrinizi manuel olarak seçin.'
              : language === 'ku'
              ? 'مۆڵەتی شوێن ڕەتکرایەوە. تکایە شارەکەت بە دەستی هەڵبژێرە.'
              : 'تم رفض إذن الموقع الجغرافي. يرجى اختيار مدينتك يدوياً.'
            : language === 'en'
            ? 'Could not determine GPS location. Please choose your city manually.'
            : language === 'tr'
            ? 'GPS konumu belirlenemedi. Lütfen şehrinizi manuel olarak seçin.'
            : language === 'ku'
            ? 'نەتوانرا شوێنی GPS دیاری بکرێت. تکایە شارەکەت بە دەستی هەڵبژێرە.'
            : 'تعذر تحديد GPS. يرجى اختيار مدينتك يدوياً.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Directional guidance copy based on live signedDelta
  const guidance = useMemo(() => {
    const absDelta = Math.round(Math.abs(signedDelta));
    if (isAligned) {
      return {
        headline: 'أنت باتجاه القبلة مباشرة',
        subline: 'اتجاه هاتفك يطابق زاوية الكعبة المشرفة بدقة',
        tone: 'aligned' as const
      };
    }
    if (isBehind) {
      return {
        headline: 'القبلة خلفك — استدر للخلف',
        subline: `السهم يشير للخلف بزاوية ${Math.round(arrowAngle)}° — أدر جسمك والهاتف للاتجاه المعاكس`,
        tone: 'behind' as const
      };
    }
    if (signedDelta > 0) {
      return {
        headline: `التفت يميناً بمقدار ${absDelta}°`,
        subline: 'أدر الهاتف نحو اليمين حتى يتطابق سهم الكعبة مع المؤشر العلوي',
        tone: 'turn' as const
      };
    }
    return {
      headline: `التفت يساراً بمقدار ${absDelta}°`,
      subline: 'أدر الهاتف نحو اليسار حتى يتطابق سهم الكعبة مع المؤشر العلوي',
      tone: 'turn' as const
    };
  }, [isAligned, isBehind, signedDelta, arrowAngle]);

  // Precomputed 72 dial ticks (every 5°) for SVG compass rose
  const dialTicks = useMemo(() => {
    return Array.from({ length: 72 }, (_, idx) => {
      const deg = idx * 5;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 30 === 0;
      return { deg, isCardinal, isMajor };
    });
  }, []);

  if (!coords) {
    return (
      <div className="pb-28 pt-2 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className={`min-h-[44px] px-4 py-2 rounded-2xl border font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-[#1e1c19] hover:bg-[#27241f] border-white/10 text-neutral-100'
                : 'bg-white hover:bg-stone-100 border-stone-300 text-stone-900'
            }`}
          >
            <ArrowRight className="w-4 h-4 text-amber-500" />
            <span>رجوع</span>
          </button>
        </div>

        <div
          className={`rounded-3xl border p-6 sm:p-8 text-center space-y-5 shadow-xl ${
            isDark
              ? 'bg-[#1a1815] border-amber-500/25 text-neutral-100'
              : 'bg-white border-amber-300/80 text-stone-900'
          }`}
        >
          <div className="w-14 h-14 mx-auto rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-lg sm:text-xl font-extrabold">
              {language === 'en'
                ? 'Select Your Location for Qibla Direction'
                : language === 'tr'
                ? 'Kıble Yönü İçin Konumunuzu Seçin'
                : language === 'ku'
                ? 'شوێنەکەت هەڵبژێرە بۆ ئاراستەی قیبلە'
                : 'اختر موقعك لتحديد اتجاه القبلة'}
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
              {language === 'en'
                ? 'Use GPS or select your city manually to calculate the exact Qibla bearing from your real location.'
                : language === 'tr'
                ? 'Gerçek konumunuzdan kesin kıble açısını hesaplamak için GPS kullanın veya şehrinizi manuel olarak seçin.'
                : language === 'ku'
                ? 'GPS بەکاربهێنە یان شارەکەت بە دەستی هەڵبژێرە بۆ هەژمارکردنی گۆشەی وردی قیبلە لە شوێنی ڕاستەقینەتەوە.'
                : 'استخدم GPS أو اختر مدينتك يدوياً لحساب زاوية القبلة بدقة من موقعك الحقيقي.'}
            </p>
          </div>
          {gpsStatusMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-2xl px-4 py-2 max-w-md mx-auto font-medium">
              {gpsStatusMsg}
            </p>
          )}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            <button
              type="button"
              onClick={handleRefreshGPS}
              disabled={gpsLoading}
              className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Navigation className={`w-4 h-4 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>
                {language === 'en'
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
              onClick={onOpenCitySelector}
              className={`w-full sm:flex-1 py-3 px-4 rounded-2xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer ${
                isDark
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
      </div>
    );
  }

  return (
    <div dir="rtl" lang="ar" className="pb-28 pt-1 space-y-5">
      {/* Compact Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="رجوع"
          className={`min-h-[44px] px-4 py-2 rounded-2xl border font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
            isDark
              ? 'bg-[#1e1c19] hover:bg-[#27241f] border-white/10 text-neutral-100'
              : 'bg-white hover:bg-stone-100 border-stone-300 text-stone-900'
          }`}
        >
          <ArrowRight className="w-4 h-4 text-amber-500" />
          <span>رجوع</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
            بوصلة القبلة التفاعلية
          </h1>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-center gap-1.5">
            <span>{localizedCityName}</span>
            <span aria-hidden="true">·</span>
            <span>{localizedCountryName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {language === 'en'
                ? `${qiblaData.distanceKm} km to Kaaba`
                : language === 'tr'
                ? `Kâbe'ye ${qiblaData.distanceKm} km`
                : language === 'ku'
                ? `${qiblaData.distanceKm} کم بۆ کەعبە`
                : `${qiblaData.distanceKm} كم إلى الكعبة`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCitySelector}
          className={`min-h-[44px] px-3.5 py-2 rounded-2xl border font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isDark
              ? 'bg-[#1e1c19] hover:bg-[#27241f] border-amber-500/30 text-amber-300'
              : 'bg-white hover:bg-amber-50 border-amber-400/50 text-amber-900'
          }`}
        >
          <MapPin className="w-4 h-4 text-amber-500" />
          <span className="hidden sm:inline">تغيير المدينة</span>
          <span className="sm:hidden">{localizedCityName}</span>
        </button>
      </div>

      {/* Mode Switcher: Live Phone Sensors vs 360° Interactive Verification */}
      <div
        className={`flex items-center gap-1.5 p-1 rounded-2xl border ${
          isDark
            ? 'bg-[#1a1815] border-white/10'
            : 'bg-stone-200/70 border-stone-300/80'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setIsAutoSweeping(false);
            setMode('sensor');
          }}
          className={`flex-1 min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'sensor'
              ? 'bg-amber-600 text-white shadow-xs'
              : isDark
              ? 'text-neutral-300 hover:bg-white/5'
              : 'text-stone-700 hover:bg-white/60'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>حساسات الهاتف (مباشر)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTestHeading(Math.round(effectiveHeading));
            setMode('test');
          }}
          className={`flex-1 min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'test'
              ? 'bg-amber-600 text-white shadow-xs'
              : isDark
              ? 'text-neutral-300 hover:bg-white/5'
              : 'text-stone-700 hover:bg-white/60'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>اختبار الدوران 360°</span>
        </button>
      </div>

      {/* Main Responsive Layout: Compass Instrument + Guidance & Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Center Focal Anchor: Live Rotating Compass Instrument */}
        <div
          className={`lg:col-span-7 rounded-3xl border p-5 sm:p-7 flex flex-col items-center space-y-5 transition-colors ${
            isAligned
              ? isDark
                ? 'bg-[#171d19] border-emerald-500/50'
                : 'bg-[#f2faf5] border-emerald-500/60'
              : isDark
              ? 'bg-[#1a1815] border-white/10'
              : 'bg-[#fdfcf8] border-stone-300/80'
          }`}
        >
          {/* Live Alignment Status Header */}
          <div className="text-center space-y-1 max-w-md">
            <div
              className={`inline-flex items-center gap-2 text-base sm:text-xl font-extrabold transition-colors ${
                guidance.tone === 'aligned'
                  ? 'text-emerald-500'
                  : guidance.tone === 'behind'
                  ? 'text-rose-500 dark:text-rose-400'
                  : isDark
                  ? 'text-amber-300'
                  : 'text-amber-900'
              }`}
            >
              {guidance.tone === 'aligned' && <CheckCircle2 className="w-5 h-5 shrink-0" />}
              <span>{guidance.headline}</span>
            </div>
            <p
              className={`text-xs leading-relaxed ${
                isDark ? 'text-neutral-400' : 'text-stone-600'
              }`}
            >
              {guidance.subline}
            </p>
          </div>

          {/* Precision Rotating Compass Dial + Dynamic Qibla Arrow */}
          <div className="relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] select-none flex items-center justify-center">
            {/* Fixed Top Phone-Heading Index Triangle (Lubber Line) */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none">
              <div
                className={`w-0 h-0 border-l-[9px] border-r-[9px] border-t-[14px] border-l-transparent border-r-transparent transition-colors ${
                  isAligned ? 'border-t-emerald-500' : 'border-t-amber-500'
                }`}
              />
              <span
                className={`text-[10px] font-bold mt-0.5 ${
                  isAligned
                    ? 'text-emerald-500'
                    : isDark
                    ? 'text-amber-300/90'
                    : 'text-amber-800'
                }`}
              >
                أمام الهاتف
              </span>
            </div>

            {/* Outer Alignment Halo Ring */}
            <div
              className={`absolute inset-2 rounded-full border-2 transition-colors duration-200 ${
                isAligned
                  ? 'border-emerald-500 shadow-[0_0_32px_rgba(79,140,112,0.35)]'
                  : isDark
                  ? 'border-amber-500/25'
                  : 'border-stone-300'
              }`}
            />

            {/* LAYER 1: Rotating Compass Rose (rotates by -deviceHeading so North stays at real Magnetic North) */}
            <div
              className="absolute inset-4 will-change-transform"
              style={{
                transform: `rotate(${unwrappedDialAngle}deg)`
              }}
            >
              <svg
                viewBox="0 0 320 320"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                {/* Dial Face */}
                <circle
                  cx="160"
                  cy="160"
                  r="152"
                  fill={isDark ? '#141311' : '#f8f5ec'}
                  stroke={isDark ? 'rgba(217,200,161,0.22)' : 'rgba(125,98,51,0.28)'}
                  strokeWidth="1.5"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="116"
                  fill="none"
                  stroke={isDark ? 'rgba(217,200,161,0.12)' : 'rgba(125,98,51,0.14)'}
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />

                {/* 72 Degree Ticks */}
                {dialTicks.map(({ deg, isCardinal, isMajor }) => {
                  const innerR = isCardinal ? 131 : isMajor ? 136 : 142;
                  const outerR = 149;
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const x1 = 160 + innerR * Math.cos(rad);
                  const y1 = 160 + innerR * Math.sin(rad);
                  const x2 = 160 + outerR * Math.cos(rad);
                  const y2 = 160 + outerR * Math.sin(rad);

                  return (
                    <line
                      key={deg}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={
                        deg === 0
                          ? '#c45b4f'
                          : isCardinal
                          ? isDark
                            ? '#d9c8a1'
                            : '#654f2a'
                          : isMajor
                          ? isDark
                            ? 'rgba(217,200,161,0.55)'
                            : 'rgba(101,79,42,0.55)'
                          : isDark
                          ? 'rgba(217,200,161,0.22)'
                          : 'rgba(101,79,42,0.25)'
                      }
                      strokeWidth={isCardinal ? 2.4 : isMajor ? 1.5 : 0.9}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Cardinal Labels (N / E / S / W) */}
                <text
                  x="160"
                  y="46"
                  textAnchor="middle"
                  fill="#c45b4f"
                  fontSize="16"
                  fontWeight="800"
                >
                  ش
                </text>
                <text
                  x="275"
                  y="165"
                  textAnchor="middle"
                  fill={isDark ? '#d9c8a1' : '#524024'}
                  fontSize="14"
                  fontWeight="700"
                >
                  ق
                </text>
                <text
                  x="160"
                  y="286"
                  textAnchor="middle"
                  fill={isDark ? '#d9c8a1' : '#524024'}
                  fontSize="14"
                  fontWeight="700"
                >
                  ج
                </text>
                <text
                  x="45"
                  y="165"
                  textAnchor="middle"
                  fill={isDark ? '#d9c8a1' : '#524024'}
                  fontSize="14"
                  fontWeight="700"
                >
                  غ
                </text>

                {/* Geographic Qibla Marker on the Outer Ring (fixed at qiblaBearing on the dial) */}
                <g transform={`rotate(${qiblaData.bearing} 160 160)`}>
                  <circle
                    cx="160"
                    cy="11"
                    r="6"
                    fill={isAligned ? '#4f8c70' : '#b59657'}
                  />
                </g>
              </svg>
            </div>

            {/* LAYER 2: Dynamic Interactive Qibla Arrow
                Rotated strictly by arrowAngle = qiblaBearing - deviceHeading (unwrapped continuous deg).
                Never static CSS — moves in real time with every degree of phone rotation,
                including pointing backward (180° downward) when Qibla is behind the user! */}
            <div
              className="absolute inset-4 z-20 pointer-events-none will-change-transform"
              style={{
                transform: `rotate(${unwrappedArrowAngle}deg)`
              }}
            >
              <svg viewBox="0 0 320 320" className="w-full h-full overflow-visible">
                {/* Arrow Shaft pointing strictly from center to Kaaba direction */}
                <line
                  x1="160"
                  y1="196"
                  x2="160"
                  y2="56"
                  stroke={isAligned ? '#4f8c70' : '#c7ae79'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />

                {/* Rear Counterweight Tail (makes forward vs backward 180° unmistakable) */}
                <circle
                  cx="160"
                  cy="202"
                  r="5.5"
                  fill={isDark ? '#2d2a26' : '#d2c9b8'}
                  stroke={isAligned ? '#4f8c70' : '#b59657'}
                  strokeWidth="2"
                />

                {/* Sharp Directional Arrowhead */}
                <polygon
                  points="160,32 146,66 160,57 174,66"
                  fill={isAligned ? '#4f8c70' : '#b59657'}
                />

                {/* Stylized Kaaba Emblem Mounted on the Arrowhead */}
                <g transform="translate(148, 72)">
                  <rect
                    x="0"
                    y="0"
                    width="24"
                    height="24"
                    rx="4"
                    fill="#181614"
                    stroke={isAligned ? '#72a88e' : '#d9c8a1'}
                    strokeWidth="1.8"
                  />
                  {/* Golden Kiswah Band */}
                  <rect x="1" y="6" width="22" height="3.2" fill="#d9c8a1" />
                  {/* Golden Door */}
                  <rect x="9.5" y="12.5" width="5" height="9" rx="0.8" fill="#c7ae79" />
                </g>

                {/* Center Pivot Cap */}
                <circle
                  cx="160"
                  cy="160"
                  r="11"
                  fill={isDark ? '#1e1c19' : '#fdfcf8'}
                  stroke={isAligned ? '#4f8c70' : '#b59657'}
                  strokeWidth="3"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="4"
                  fill={isAligned ? '#4f8c70' : '#b59657'}
                />
              </svg>
            </div>

            {/* Bottom Back-of-Phone Label */}
            <div
              className={`absolute -bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-bold pointer-events-none ${
                isBehind
                  ? 'text-rose-500 dark:text-rose-400'
                  : isDark
                  ? 'text-neutral-500'
                  : 'text-stone-500'
              }`}
            >
              خلف الهاتف (180°)
            </div>
          </div>

          {/* Sensor Permission / Hardware Feedback Strip */}
          {mode === 'sensor' && sensorPermissionState === 'needs-permission' && (
            <button
              type="button"
              onClick={handleRequestSensorPermission}
              className="w-full max-w-sm min-h-[48px] px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <Compass className="w-5 h-5" />
              <span>تفعيل حساسات البوصلة الآن</span>
            </button>
          )}

          {mode === 'sensor' && sensorPermissionState === 'denied' && (
            <div
              className={`w-full p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                isDark
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>
                تم رفض إذن حساسات الاتجاه. يرجى السماح بصلاحية الحركة والاتجاه من إعدادات المتصفح، أو استخدام تبويب «اختبار الدوران 360°».
              </span>
            </div>
          )}

          {mode === 'sensor' &&
            sensorPermissionState === 'unavailable' &&
            !hasLiveSensorEvent && (
              <div
                className={`w-full p-3.5 rounded-2xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-white/[0.03] border-white/10 text-neutral-300'
                    : 'bg-stone-100 border-stone-200 text-stone-700'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-bold">لم تُرصد قراءة من حساس المغناطيسية على هذا الجهاز</p>
                  <p className="text-[11px] opacity-80">
                    على الهاتف ستتحرك البوصلة تلقائياً مع دورانك. على الحاسوب يمكنك تجربة الدوران 90° و180° و270° و360° مباشرة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('test')}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  تجربة الدوران 360°
                </button>
              </div>
            )}

          {mode === 'sensor' && sensorTiltWarning && hasLiveSensorEvent && (
            <p className="text-[11px] text-amber-500 font-medium text-center">
              لأدق قراءة مغناطيسية، أمسك الهاتف بشكل مستوٍ وموازٍ للأرض وبعيداً عن المعادن.
            </p>
          )}
        </div>

        {/* Right Column: Live Numeric Readouts, GPS Controls & 360° Verification Panel */}
        <div className="lg:col-span-5 space-y-4">
          {/* Live Mathematical Telemetry Readout (Tabular Numerals) */}
          <div
            className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${
              isDark
                ? 'bg-[#1a1815] border-white/10'
                : 'bg-[#fdfcf8] border-stone-300/80'
            }`}
          >
            <h2 className="text-xs font-extrabold text-amber-600 dark:text-amber-300">
              قراءات البوصلة الحية
            </h2>

            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div
                className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-black/30 border-white/5' : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                  زاوية القبلة الجغرافية
                </div>
                <div className="text-lg sm:text-xl font-extrabold mt-0.5">
                  {qiblaData.bearing.toFixed(1)}°
                </div>
                <div className="font-sans text-[10px] text-neutral-500">
                  {getCardinalArabic(qiblaData.bearing)}
                </div>
              </div>

              <div
                className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-black/30 border-white/5' : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                  اتجاه الهاتف الحالي
                </div>
                <div className="text-lg sm:text-xl font-extrabold mt-0.5">
                  {effectiveHeading.toFixed(1)}°
                </div>
                <div className="font-sans text-[10px] text-neutral-500">
                  {getCardinalArabic(effectiveHeading)}
                </div>
              </div>

              <div
                className={`p-3 rounded-2xl border col-span-2 flex items-center justify-between ${
                  isAligned
                    ? isDark
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : 'bg-emerald-50 border-emerald-300'
                    : isDark
                    ? 'bg-black/30 border-white/5'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div>
                  <div className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                    زاوية السهم النسبية (القبلة − اتجاه الهاتف)
                  </div>
                  <div
                    className={`text-lg sm:text-xl font-extrabold mt-0.5 ${
                      isAligned ? 'text-emerald-500' : ''
                    }`}
                  >
                    {arrowAngle.toFixed(1)}°
                  </div>
                </div>
                <div className="text-left font-sans text-xs font-bold">
                  {isAligned
                    ? 'مطابق للقبلة'
                    : isBehind
                    ? 'باتجاه الخلف'
                    : signedDelta > 0
                    ? `يمين +${Math.round(signedDelta)}°`
                    : `يسار ${Math.round(signedDelta)}°`}
                </div>
              </div>
            </div>

            {/* GPS Update & City Selector Row */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleRefreshGPS}
                disabled={gpsLoading}
                className={`flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'
                }`}
              >
                <Navigation className={`w-4 h-4 ${gpsLoading ? 'animate-spin' : ''}`} />
                <span>{gpsLoading ? 'جاري التحديد...' : 'تحديث موقعي عبر GPS'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenCitySelector}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-200'
                    : 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-800'
                }`}
              >
                <MapPin className="w-4 h-4 text-amber-500" />
                <span>{localizedCityName}</span>
              </button>
            </div>

            {gpsStatusMsg && (
              <p className="text-[11px] text-emerald-500 font-medium">{gpsStatusMsg}</p>
            )}
          </div>

          {/* Interactive 90° / 180° / 270° / 360° Rotation Verification Panel */}
          <div
            className={`rounded-3xl border p-4 sm:p-5 space-y-3.5 ${
              isDark
                ? 'bg-[#1a1815] border-white/10'
                : 'bg-[#fdfcf8] border-stone-300/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                <RotateCw className="w-4 h-4" />
                <span>اختبار حركة السهم بدوران 90° / 180° / 270° / 360°</span>
              </h2>
              {mode === 'test' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoSweeping(false);
                    setMode('sensor');
                  }}
                  className="text-[11px] font-bold text-emerald-500 hover:underline cursor-pointer whitespace-nowrap"
                >
                  العودة للحساسات
                </button>
              )}
            </div>

            {/* Quick Angle Preset Buttons */}
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2 font-mono tabular-nums text-xs">
              {[
                { label: '0° شمال', deg: 0 },
                { label: '90° شرق', deg: 90 },
                { label: '180° جنوب', deg: 180 },
                { label: '270° غرب', deg: 270 },
                { label: '360° دورة', deg: 360 },
                { label: 'مواجهة القبلة', deg: qiblaData.bearing }
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setIsAutoSweeping(false);
                    setMode('test');
                    setTestHeading(preset.deg % 360);
                  }}
                  className={`min-h-[40px] px-2.5 py-2 rounded-xl border font-sans font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'test' &&
                    Math.abs(shortestAngleDelta(testHeading, preset.deg % 360)) < 1
                      ? 'bg-amber-600 border-amber-500 text-white'
                      : isDark
                      ? 'bg-black/30 hover:bg-white/10 border-white/10 text-neutral-200'
                      : 'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-800'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Continuous 0°–360° Phone Heading Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-neutral-400' : 'text-stone-600'}>
                  تدوير افتراضي للهاتف (0° إلى 360°)
                </span>
                <span className="font-mono tabular-nums font-bold text-amber-500">
                  {Math.round(effectiveHeading)}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={Math.round(effectiveHeading)}
                onChange={(e) => {
                  setIsAutoSweeping(false);
                  setMode('test');
                  setTestHeading(Number(e.target.value) % 360);
                }}
                aria-label="تدوير افتراضي لاتجاه الهاتف بالدرجات"
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {/* Auto 360° Sweep Verification Button */}
            <button
              type="button"
              onClick={() => {
                setMode('test');
                setIsAutoSweeping((prev) => !prev);
              }}
              className={`w-full min-h-[42px] px-4 py-2 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isAutoSweeping
                  ? 'bg-rose-600/20 border-rose-500/40 text-rose-400'
                  : isDark
                  ? 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-200'
                  : 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-800'
              }`}
            >
              {isAutoSweeping ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>إيقاف الدوران المستمر</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>تشغيل اختبار دورة كاملة 360° مستمرة</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QiblaView;
