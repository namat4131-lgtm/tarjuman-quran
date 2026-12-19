import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, Play, Square, Volume2 } from 'lucide-react';
import {
  calculatePrecisePrayerTimes,
  PrayerCalculationSettings,
} from '../data/prayerCalculation';
import { CityLocation } from '../data/geoDatabase';

/**
 * أذان «ترجمان القرآن» وتنبيهات الصلاة.
 * الأصوات والخيارات منقولة من أذان «روح وريحان» (نفس ملفات الصوت وأسماء
 * المؤذنين وأنماط كل صلاة والتنبيه المسبق)، بهوية ترجمان وواجهته.
 * الافتراضي: غير مفعّل، ولا يُطلب إذن الإشعارات إلا باختيار المستخدم.
 */

const ADHAN_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan/main/public/audio/adhan/';
const SETTINGS_KEY = 'tarjuman_adhan_settings_v1';
const SETTINGS_EVENT = 'tarjuman-adhan-settings-changed';
const FIRED_EVENT = 'tarjuman-adhan-fired';

export type AdhanPrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type AdhanPrayerMode = 'adhan' | 'notify' | 'silent';

export interface TarjumanAdhanSettings {
  masterEnabled: boolean;
  voiceId: string;
  fajrVoiceId: string; // 'same' أو أحد أصوات الأذان
  volume: number; // 0..100
  preReminderMinutes: number; // 0 أو 5 أو 10 أو 15
  vibrationEnabled: boolean;
  modes: Record<AdhanPrayerKey, AdhanPrayerMode>;
}

export const ADHAN_PRAYERS: { key: AdhanPrayerKey; name: string; allowAdhan: boolean }[] = [
  { key: 'fajr', name: 'الفجر', allowAdhan: true },
  { key: 'sunrise', name: 'الشروق', allowAdhan: false },
  { key: 'dhuhr', name: 'الظهر', allowAdhan: true },
  { key: 'asr', name: 'العصر', allowAdhan: true },
  { key: 'maghrib', name: 'المغرب', allowAdhan: true },
  { key: 'isha', name: 'العشاء', allowAdhan: true },
];

export interface AdhanVoice {
  id: string;
  name: string;
  countryGroup: string;
  fileName: string;
  isFajrDedicated?: boolean;
}

// نفس أصوات أذان «روح وريحان» وملفاتها
const voice = (
  id: string,
  name: string,
  countryGroup: string,
  fileName: string,
  isFajrDedicated?: boolean
): AdhanVoice => ({ id, name, countryGroup, fileName, isFajrDedicated });

export const ADHAN_VOICES: AdhanVoice[] = [
  voice('iraq-baghdad', 'أذان بغداد', 'العراق', 'iraq-baghdad.mp3'),
  voice('iraq-karbala', 'أذان كربلاء', 'العراق', 'iraq-karbala.mp3'),
  voice('iraq-najaf', 'أذان النجف', 'العراق', 'iraq-najaf.mp3'),
  voice('iraq-fajr', 'أذان فجر عراقي', 'العراق', 'iraq-fajr.mp3', true),
  voice('saudi-makkah', 'أذان مكة المكرمة', 'السعودية', 'saudi-makkah.mp3'),
  voice('saudi-madinah', 'أذان المدينة المنورة', 'السعودية', 'saudi-madinah.mp3'),
  voice('saudi-mishary', 'مشاري راشد العفاسي', 'السعودية', 'saudi-mishary.mp3'),
  voice('saudi-nasser', 'ناصر القطامي', 'السعودية', 'saudi-nasser.mp3'),
  voice('egypt-cairo', 'أذان القاهرة', 'مصر', 'egypt-cairo.mp3'),
  voice('egypt-cairo-fajr', 'أذان فجر القاهرة', 'مصر', 'egypt-cairo-fajr.mp3', true),
  voice('egypt-alexandria', 'أذان الإسكندرية', 'مصر', 'egypt-alexandria.mp3'),
  voice('turkey-istanbul', 'أذان إسطنبول', 'تركيا', 'turkey-istanbul.mp3'),
  voice('palestine-aqsa', 'أذان المسجد الأقصى', 'فلسطين', 'palestine-aqsa.mp3'),
  voice('kuwait', 'أذان الكويت', 'الكويت', 'kuwait.mp3'),
];

export const DEFAULT_ADHAN_SETTINGS: TarjumanAdhanSettings = {
  masterEnabled: false,
  voiceId: 'saudi-madinah',
  fajrVoiceId: 'same',
  volume: 90,
  preReminderMinutes: 0,
  vibrationEnabled: true,
  modes: {
    fajr: 'adhan',
    sunrise: 'silent',
    dhuhr: 'adhan',
    asr: 'adhan',
    maghrib: 'adhan',
    isha: 'adhan',
  },
};

export function loadAdhanSettings(): TarjumanAdhanSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_ADHAN_SETTINGS, modes: { ...DEFAULT_ADHAN_SETTINGS.modes } };
    const parsed = JSON.parse(raw) as Partial<TarjumanAdhanSettings>;
    return {
      ...DEFAULT_ADHAN_SETTINGS,
      ...parsed,
      modes: { ...DEFAULT_ADHAN_SETTINGS.modes, ...(parsed.modes || {}) },
    };
  } catch {
    return { ...DEFAULT_ADHAN_SETTINGS, modes: { ...DEFAULT_ADHAN_SETTINGS.modes } };
  }
}

export function saveAdhanSettings(settings: TarjumanAdhanSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // تجاهل أخطاء التخزين
  }
  window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: settings }));
}

let currentAudio: HTMLAudioElement | null = null;

export function stopAdhan() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

export function playAdhanVoice(voiceId: string, volume: number): Promise<void> {
  const item = ADHAN_VOICES.find((v) => v.id === voiceId) || ADHAN_VOICES[5];
  stopAdhan();
  const audio = new Audio(ADHAN_BASE_URL + item.fileName);
  audio.volume = Math.min(1, Math.max(0, volume / 100));
  currentAudio = audio;
  audio.onended = () => {
    if (currentAudio === audio) currentAudio = null;
  };
  return audio.play();
}

export async function ensureNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function showPrayerNotification(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    new Notification(title, { body, tag: 'tarjuman-prayer', dir: 'rtl', lang: 'ar', icon: '/favicon.ico', badge: '/favicon.ico' });
    return true;
  } catch {
    return false;
  }
}

export interface AdhanTrigger {
  key: AdhanPrayerKey;
  prayerName: string;
  at: Date;
  mode: AdhanPrayerMode;
  kind: 'adhan' | 'pre';
  preMinutes?: number;
}

export function buildAdhanSchedule(
  city: CityLocation | null,
  prayerSettings: PrayerCalculationSettings,
  settings: TarjumanAdhanSettings,
  now: Date = new Date()
): AdhanTrigger[] {
  if (!settings.masterEnabled || !city) return [];
  const triggers: AdhanTrigger[] = [];
  for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    let rawTimes;
    try {
      rawTimes = calculatePrecisePrayerTimes(city, date, prayerSettings).rawTimes;
    } catch {
      continue;
    }
    for (const prayer of ADHAN_PRAYERS) {
      const mode = settings.modes[prayer.key];
      if (mode === 'silent') continue;
      const at = rawTimes[prayer.key];
      if (!at || isNaN(at.getTime())) continue;
      if (at.getTime() > now.getTime()) {
        triggers.push({ key: prayer.key, prayerName: prayer.name, at, mode, kind: 'adhan' });
      }
      if (settings.preReminderMinutes > 0) {
        const preAt = new Date(at.getTime() - settings.preReminderMinutes * 60000);
        if (preAt.getTime() > now.getTime()) {
          triggers.push({
            key: prayer.key,
            prayerName: prayer.name,
            at: preAt,
            mode: 'notify',
            kind: 'pre',
            preMinutes: settings.preReminderMinutes,
          });
        }
      }
    }
  }
  return triggers.sort((a, b) => a.at.getTime() - b.at.getTime());
}

function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('ar', { hour: 'numeric', minute: '2-digit' }).format(date);
}

function fireTrigger(trigger: AdhanTrigger, settings: TarjumanAdhanSettings, cityName: string) {
  const isPre = trigger.kind === 'pre';
  const title = isPre
    ? `ترجمان القرآن — اقترب وقت ${trigger.prayerName}`
    : `ترجمان القرآن — حان وقت صلاة ${trigger.prayerName}`;
  const body = isPre
    ? `بعد ${trigger.preMinutes} دقائق${cityName ? ` — ${cityName}` : ''}`
    : `${formatTime(trigger.at)}${cityName ? ` — ${cityName}` : ''}`;
  showPrayerNotification(title, body);
  if (settings.vibrationEnabled && 'vibrate' in navigator) {
    try {
      navigator.vibrate([300, 150, 300]);
    } catch {
      // تجاهل
    }
  }
  if (!isPre && trigger.mode === 'adhan') {
    const voiceId =
      trigger.key === 'fajr' && settings.fajrVoiceId !== 'same'
        ? settings.fajrVoiceId
        : settings.voiceId;
    playAdhanVoice(voiceId, settings.volume).catch(() => {
      // قد يمنع المتصفح التشغيل التلقائي قبل أي تفاعل من المستخدم
    });
  }
  window.dispatchEvent(
    new CustomEvent(FIRED_EVENT, {
      detail: { prayerName: trigger.prayerName, mode: trigger.mode, kind: trigger.kind, title, body },
    })
  );
}

interface RuntimeProps {
  city: CityLocation | null;
  prayerSettings: PrayerCalculationSettings;
}

/** مشغّل الجدولة على مستوى التطبيق كله + شريط إعلان عند دخول الوقت */
export const AdhanRuntime: React.FC<RuntimeProps> = ({ city, prayerSettings }) => {
  const [settings, setSettings] = useState<TarjumanAdhanSettings>(() => loadAdhanSettings());
  const [tick, setTick] = useState(0);
  const [banner, setBanner] = useState<{ title: string; body: string } | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const onSettings = (event: Event) => {
      const detail = (event as CustomEvent<TarjumanAdhanSettings>).detail;
      setSettings(detail || loadAdhanSettings());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === SETTINGS_KEY) setSettings(loadAdhanSettings());
    };
    const onFired = (event: Event) => {
      const detail = (event as CustomEvent<{ title: string; body: string }>).detail;
      if (detail) setBanner({ title: detail.title, body: detail.body });
    };
    window.addEventListener(SETTINGS_EVENT, onSettings);
    window.addEventListener('storage', onStorage);
    window.addEventListener(FIRED_EVENT, onFired);
    const interval = window.setInterval(() => setTick((t) => t + 1), 30 * 60 * 1000);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, onSettings);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(FIRED_EVENT, onFired);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (!settings.masterEnabled || !city) return;
    const cityName = city.nameAr || '';
    const schedule = buildAdhanSchedule(city, prayerSettings, settings);
    const now = Date.now();
    for (const trigger of schedule) {
      const delay = trigger.at.getTime() - now;
      if (delay <= 0 || delay > 36 * 60 * 60 * 1000) continue;
      const id = window.setTimeout(() => {
        fireTrigger(trigger, loadAdhanSettings(), cityName);
        setTick((t) => t + 1);
      }, delay);
      timersRef.current.push(id);
    }
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [settings, city, prayerSettings, tick]);

  if (!banner) return null;
  return (
    <div dir="rtl" className="fixed inset-x-3 bottom-24 z-[120] mx-auto max-w-md rounded-3xl border border-amber-300/60 bg-emerald-950/95 p-4 text-white shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold">{banner.title}</p>
          <p className="mt-1 text-sm text-emerald-100/90">{banner.body}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopAdhan();
            setBanner(null);
          }}
          className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-emerald-950"
        >
          إيقاف
        </button>
      </div>
    </div>
  );
};

/** بطاقة إعدادات الأذان والتنبيهات في شاشة المواقيت */
export const AdhanSettingsCard: React.FC<RuntimeProps> = ({ city, prayerSettings }) => {
  const [settings, setSettings] = useState<TarjumanAdhanSettings>(() => loadAdhanSettings());
  const [permission, setPermission] = useState<string>(
    'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [playing, setPlaying] = useState(false);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    const onSettings = (event: Event) => {
      const detail = (event as CustomEvent<TarjumanAdhanSettings>).detail;
      if (detail) setSettings(detail);
    };
    window.addEventListener(SETTINGS_EVENT, onSettings);
    return () => window.removeEventListener(SETTINGS_EVENT, onSettings);
  }, []);

  const update = (next: TarjumanAdhanSettings) => {
    setSettings(next);
    saveAdhanSettings(next);
  };

  const toggleMaster = async () => {
    if (!settings.masterEnabled) {
      // لا يُطلب إذن الإشعارات إلا هنا، بعد اختيار المستخدم بنفسه
      const result = await ensureNotificationPermission();
      setPermission(result);
      update({ ...settings, masterEnabled: true });
    } else {
      stopAdhan();
      setPlaying(false);
      update({ ...settings, masterEnabled: false });
    }
  };

  const schedule = useMemo(
    () => buildAdhanSchedule(city, prayerSettings, settings).slice(0, 8),
    [city, prayerSettings, settings]
  );

  const testNotification = async () => {
    const result = await ensureNotificationPermission();
    setPermission(result);
    const cityName = city?.nameAr || '';
    const shown = showPrayerNotification(
      'ترجمان القرآن — تنبيه تجريبي',
      `التنبيهات تعمل${cityName ? ` — ${cityName}` : ''} — ${formatTime(new Date())}`
    );
    window.dispatchEvent(
      new CustomEvent(FIRED_EVENT, {
        detail: {
          prayerName: 'تجريبي',
          mode: 'notify',
          kind: 'pre',
          title: 'ترجمان القرآن — تنبيه تجريبي',
          body: shown ? 'وصل الإشعار إلى جهازك' : 'ظهر التنبيه داخل التطبيق فقط',
        },
      })
    );
    setTestResult(
      shown
        ? 'تم إرسال إشعار تجريبي إلى جهازك الآن.'
        : result === 'denied'
          ? 'إذن الإشعارات مرفوض في المتصفح؛ فعّله من إعدادات الموقع ثم أعد التجربة. ظهر التنبيه داخل التطبيق فقط.'
          : 'ظهر التنبيه داخل التطبيق؛ إشعار الجهاز غير متاح في هذه البيئة.'
    );
  };

  const testAdhan = async () => {
    try {
      await playAdhanVoice(settings.voiceId, settings.volume);
      setPlaying(true);
      setTestResult('يُشغَّل الأذان الآن بصوت المؤذن المختار.');
    } catch {
      setPlaying(false);
      setTestResult('تعذّر تشغيل الصوت؛ تحقق من الاتصال ثم أعد المحاولة.');
    }
  };

  return (
    <section dir="rtl" className="rounded-[2rem] border border-emerald-600/25 bg-white/85 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700 text-white">
            {settings.masterEnabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </span>
          <div>
            <h3 className="text-lg font-bold text-emerald-950">الأذان وتنبيهات الصلاة</h3>
            <p className="text-xs text-slate-600">
              باختيارك فقط — لا يعمل شيء ولا يُطلب إذن قبل أن تفعّله بنفسك
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.masterEnabled}
          aria-label="تفعيل الأذان والتنبيهات"
          onClick={toggleMaster}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${settings.masterEnabled ? 'bg-emerald-600' : 'bg-slate-300'}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${settings.masterEnabled ? 'right-7' : 'right-1'}`} />
        </button>
      </div>

      <p className="mt-3 text-xs leading-6 text-slate-600">
        حالة إذن الإشعارات: {permission === 'granted' ? 'مسموح' : permission === 'denied' ? 'مرفوض من المتصفح — فعّله من إعدادات الموقع' : permission === 'unsupported' ? 'غير مدعوم في هذا المتصفح' : 'لم يُطلب بعد'}.
        يعمل الأذان والتنبيه عند كل وقت تختاره ما دام التطبيق مفتوحاً أو في الخلفية؛ وإذا أُغلق التطبيق تماماً فقد لا يصل التنبيه في نسخة الويب.
      </p>

      <div className="mt-4 space-y-2">
        {ADHAN_PRAYERS.map((prayer) => (
          <div key={prayer.key} className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/80 px-3 py-2">
            <span className="font-semibold text-emerald-950">{prayer.name}</span>
            <select
              aria-label={`وضع تنبيه ${prayer.name}`}
              value={settings.modes[prayer.key]}
              onChange={(event) =>
                update({
                  ...settings,
                  modes: { ...settings.modes, [prayer.key]: event.target.value as AdhanPrayerMode },
                })
              }
              className="rounded-xl border border-emerald-200 bg-white px-2 py-1.5 text-sm"
            >
              {prayer.allowAdhan && <option value="adhan">أذان كامل</option>}
              <option value="notify">تنبيه فقط</option>
              <option value="silent">صامت</option>
            </select>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-emerald-950">
          صوت المؤذن
          <select
            value={settings.voiceId}
            onChange={(event) => update({ ...settings, voiceId: event.target.value })}
            className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-2 py-2 text-sm font-normal"
          >
            {ADHAN_VOICES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.countryGroup}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-emerald-950">
          صوت أذان الفجر
          <select
            value={settings.fajrVoiceId}
            onChange={(event) => update({ ...settings, fajrVoiceId: event.target.value })}
            className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-2 py-2 text-sm font-normal"
          >
            <option value="same">نفس صوت المؤذن</option>
            {ADHAN_VOICES.filter((item) => item.isFajrDedicated).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.countryGroup}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-emerald-950">
          تنبيه قبل الوقت
          <select
            value={settings.preReminderMinutes}
            onChange={(event) => update({ ...settings, preReminderMinutes: Number(event.target.value) })}
            className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-2 py-2 text-sm font-normal"
          >
            <option value={0}>بدون تنبيه مسبق</option>
            <option value={5}>قبل 5 دقائق</option>
            <option value={10}>قبل 10 دقائق</option>
            <option value={15}>قبل 15 دقيقة</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-emerald-950">
          <span className="flex items-center gap-2">
            <Volume2 className="h-4 w-4" /> مستوى الصوت {settings.volume}%
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.volume}
            onChange={(event) => update({ ...settings, volume: Number(event.target.value) })}
            className="mt-2 w-full accent-emerald-700"
          />
        </label>
      </div>

      <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={settings.vibrationEnabled}
          onChange={(event) => update({ ...settings, vibrationEnabled: event.target.checked })}
          className="h-4 w-4 accent-emerald-700"
        />
        اهتزاز الهاتف مع التنبيه
      </label>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={testAdhan} className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
          <Play className="h-4 w-4" /> تجربة الأذان
        </button>
        {playing && (
          <button
            type="button"
            onClick={() => {
              stopAdhan();
              setPlaying(false);
            }}
            className="flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-emerald-950"
          >
            <Square className="h-4 w-4" /> إيقاف الأذان
          </button>
        )}
        <button type="button" onClick={testNotification} className="flex items-center gap-2 rounded-full border border-emerald-700 px-4 py-2 text-sm font-bold text-emerald-800">
          <Bell className="h-4 w-4" /> إرسال تنبيه تجريبي الآن
        </button>
      </div>
      {testResult && <p className="mt-2 text-xs leading-6 text-slate-600">{testResult}</p>}

      <div className="mt-4 rounded-2xl bg-slate-50 p-3">
        <p className="text-sm font-bold text-emerald-950">التنبيهات المجدولة القادمة{city?.nameAr ? ` — ${city.nameAr}` : ''}</p>
        {!settings.masterEnabled ? (
          <p className="mt-1 text-xs text-slate-600">غير مفعّلة حالياً؛ فعّل المفتاح أعلاه لجدولتها.</p>
        ) : schedule.length === 0 ? (
          <p className="mt-1 text-xs text-slate-600">لا تنبيهات قادمة — كل الأوقات صامتة أو لم تُختر مدينة بعد.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {schedule.map((trigger, index) => (
              <li key={`${trigger.key}-${trigger.kind}-${index}`} className="flex items-center justify-between">
                <span>
                  {trigger.kind === 'pre' ? `تنبيه قبل ${trigger.prayerName} بـ${trigger.preMinutes} دقائق` : trigger.prayerName}
                </span>
                <span className="font-semibold">
                  {formatTime(trigger.at)} — {trigger.mode === 'adhan' ? 'أذان' : 'تنبيه'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
