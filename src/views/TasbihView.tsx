import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  RotateCcw,
  RefreshCw,
  Pause,
  Play,
  Vibrate,
  Target,
  Check,
  Plus,
  Minus,
  Volume2,
  VolumeX
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface DailyLogEntry {
  date: string;
  count: number;
}

const DHIKR_ROWS: string[][] = [
  ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله'],
  ['أستغفر الله', 'الصلاة على النبي ﷺ'],
  ['لا حول ولا قوة إلا بالله']
];

const TARGET_PRESETS = [33, 100, 1000];

const DEFAULT_PREVIOUS_DAYS: DailyLogEntry[] = [
  { date: '2026-11-04', count: 4 },
  { date: '2026-10-31', count: 3 },
  { date: '2026-10-30', count: 21 }
];

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TasbihView: React.FC = () => {
  const [selectedDhikr, setSelectedDhikr] = useState<string>(() => {
    try {
      return localStorage.getItem('nur_tasbih_selected_dhikr') || 'سبحان الله';
    } catch {
      return 'سبحان الله';
    }
  });

  const [count, setCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('nur_tasbih_session_count');
      const parsed = saved !== null ? parseInt(saved, 10) : 0;
      return !isNaN(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const [target, setTarget] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('nur_tasbih_target'));
      return !isNaN(saved) && saved > 0 ? saved : 33;
    } catch {
      return 33;
    }
  });

  const [isPaused, setIsPaused] = useState<boolean>(false);

  const [isVibrationEnabled, setIsVibrationEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('nur_tasbih_vibration');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('nur_tasbih_sound');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [customTargetInput, setCustomTargetInput] = useState<string>('');
  const [customDhikrList, setCustomDhikrList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nur_tasbih_custom_dhikrs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [customDhikrInput, setCustomDhikrInput] = useState<string>('');
  const [isAddingCustomDhikr, setIsAddingCustomDhikr] = useState<boolean>(false);

  // Smooth visual feedback state on each tap
  const [isTapVisualActive, setIsTapVisualActive] = useState<boolean>(false);
  const tapTimeoutRef = useRef<number | null>(null);
  const lastTapTimestampRef = useRef<number>(0);

  const todayKey = useMemo(() => getTodayDateString(), []);

  const [dailyHistory, setDailyHistory] = useState<DailyLogEntry[]>(() => {
    try {
      const savedHistory = localStorage.getItem('nur_tasbih_daily_history_v1');
      const savedToday = Number(localStorage.getItem('nur_tasbih_today')) || 0;
      if (savedHistory) {
        const parsed: DailyLogEntry[] = JSON.parse(savedHistory);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasToday = parsed.some((item) => item.date === getTodayDateString());
          if (!hasToday) {
            return [{ date: getTodayDateString(), count: savedToday }, ...parsed].slice(0, 7);
          }
          return parsed.slice(0, 7);
        }
      }
      return [
        { date: getTodayDateString(), count: savedToday },
        ...DEFAULT_PREVIOUS_DAYS
      ];
    } catch {
      return [
        { date: getTodayDateString(), count: 0 },
        ...DEFAULT_PREVIOUS_DAYS
      ];
    }
  });

  const totalToday = useMemo(() => {
    const todayEntry = dailyHistory.find((d) => d.date === todayKey);
    return todayEntry ? todayEntry.count : 0;
  }, [dailyHistory, todayKey]);

  // Clean up visual pulse timer on unmount
  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current !== null) {
        window.clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  // Persist state changes
  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_selected_dhikr', selectedDhikr);
    } catch {
      // ignore
    }
  }, [selectedDhikr]);

  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_session_count', String(count));
    } catch {
      // ignore
    }
  }, [count]);

  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_target', String(target));
    } catch {
      // ignore
    }
  }, [target]);

  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_vibration', JSON.stringify(isVibrationEnabled));
    } catch {
      // ignore
    }
  }, [isVibrationEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_sound', JSON.stringify(isSoundEnabled));
    } catch {
      // ignore
    }
  }, [isSoundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('nur_tasbih_daily_history_v1', JSON.stringify(dailyHistory));
      const todayEntry = dailyHistory.find((d) => d.date === todayKey);
      if (todayEntry) {
        localStorage.setItem('nur_tasbih_today', String(todayEntry.count));
      }
    } catch {
      // ignore
    }
  }, [dailyHistory, todayKey]);

  const pointerHandledRef = useRef<boolean>(false);

  // Core increment function: instant, functional state update, synchronous storage persistence, anti-double-event guard
  const incrementTasbih = useCallback(() => {
    if (isPaused) return;

    const now = performance.now();
    // Short 180ms anti-bounce cooldown to prevent accidental double-registration from a single touch
    // while keeping normal and fast human tapping responsive and smooth
    if (now - lastTapTimestampRef.current < 180) {
      return;
    }
    lastTapTimestampRef.current = now;

    // Trigger soft visual pulse feedback
    setIsTapVisualActive(true);
    if (tapTimeoutRef.current !== null) {
      window.clearTimeout(tapTimeoutRef.current);
    }
    tapTimeoutRef.current = window.setTimeout(() => {
      setIsTapVisualActive(false);
    }, 140);

    setCount((prevCount) => {
      const nextCount = prevCount + 1;
      try {
        localStorage.setItem('nur_tasbih_session_count', String(nextCount));
      } catch {
        // ignore
      }

      // Milestone feedback
      if (target > 0 && nextCount > 0 && nextCount % target === 0) {
        if (isVibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate([40, 60, 80]);
          } catch {
            // ignore
          }
        }
        if (isSoundEnabled) {
          sounds.playCelebrationChime();
        }
      } else {
        if (isVibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(22);
          } catch {
            // ignore
          }
        }
        if (isSoundEnabled) {
          sounds.playBeadClick();
        }
      }

      return nextCount;
    });

    setDailyHistory((prev) => {
      const exists = prev.some((entry) => entry.date === todayKey);
      const updated = exists
        ? prev.map((entry) =>
            entry.date === todayKey ? { ...entry, count: entry.count + 1 } : entry
          )
        : [{ date: todayKey, count: 1 }, ...prev].slice(0, 7);

      try {
        localStorage.setItem('nur_tasbih_daily_history_v1', JSON.stringify(updated));
        const todayEntry = updated.find((d) => d.date === todayKey);
        if (todayEntry) {
          localStorage.setItem('nur_tasbih_today', String(todayEntry.count));
        }
      } catch {
        // ignore
      }
      return updated;
    });
  }, [isPaused, target, isVibrationEnabled, isSoundEnabled, todayKey]);

  // Pointer down handler for zero-latency mobile touch & desktop mouse click (1 press = 1 count)
  const handleSpherePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerHandledRef.current = true;
    incrementTasbih();
  };

  // Click handler: ignores synthetic click after pointerdown so a single press never counts twice;
  // only triggers for keyboard activation (Enter / Space where e.detail === 0)
  const handleSphereClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    if (e.detail === 0) {
      incrementTasbih();
    }
  };

  // Reset current counter to 0 immediately
  const handleReset = () => {
    setCount(0);
    try {
      localStorage.setItem('nur_tasbih_session_count', '0');
    } catch {
      // ignore
    }
  };

  // Restart session (unpauses and resets counter to 0)
  const handleRestartSession = () => {
    setIsPaused(false);
    setCount(0);
    try {
      localStorage.setItem('nur_tasbih_session_count', '0');
    } catch {
      // ignore
    }
  };

  const handleSetCustomTarget = () => {
    const parsed = parseInt(customTargetInput.trim(), 10);
    if (!isNaN(parsed) && parsed > 0) {
      setTarget(parsed);
      setCustomTargetInput('');
    }
  };

  const handleStepTarget = (delta: number) => {
    setTarget((prev) => Math.max(1, prev + delta));
  };

  const handleAddCustomDhikr = () => {
    const trimmed = customDhikrInput.trim();
    if (!trimmed) return;
    const updated = Array.from(new Set([...customDhikrList, trimmed]));
    setCustomDhikrList(updated);
    setSelectedDhikr(trimmed);
    setCustomDhikrInput('');
    setIsAddingCustomDhikr(false);
    try {
      localStorage.setItem('nur_tasbih_custom_dhikrs', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const visibleHistory = useMemo(() => {
    return dailyHistory.slice(0, 7);
  }, [dailyHistory]);

  const maxHistoryCount = useMemo(() => {
    const maxVal = visibleHistory.reduce((acc, item) => Math.max(acc, item.count), 0);
    return Math.max(maxVal, 1);
  }, [visibleHistory]);

  const isTargetMilestone = target > 0 && count > 0 && count % target === 0;

  return (
    <div
      dir="rtl"
      className="min-h-screen -mx-4 px-4 pt-2 pb-28 bg-[#f7f4ed] dark:bg-[#080a09] text-[#24211c] dark:text-[#f5f2ea] transition-colors duration-300"
    >
      <div className="max-w-xl mx-auto space-y-6">
        {/* Top Title Header */}
        <div className="pt-2 pb-4 border-b border-[#e5dfd2] dark:border-white/10 flex items-start justify-between gap-3">
          <div className="text-right space-y-1">
            <h1 className="font-quran text-3xl sm:text-4xl font-bold text-[#1f1d19] dark:text-[#f8f5ed] tracking-tight">
              المسبحة الإلكترونية
            </h1>
            <p className="text-xs sm:text-sm text-[#6e685f] dark:text-[#d6d0c4] font-medium">
              سبّح واحتسب — يُحفظ العدّ تلقائيًّا
            </p>
          </div>

          {/* Subtle Audio, Restart & Custom Dhikr Quick Controls in Soft Ivory/Pearl White */}
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsSoundEnabled(!isSoundEnabled)}
              className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                isSoundEnabled
                  ? 'bg-[#f4f1ea] dark:bg-[#f5f2ea]/15 border-[#cfc8b8] dark:border-[#f5f2ea]/40 text-[#26231e] dark:text-[#f8f5ed] shadow-xs'
                  : 'bg-[#ebe6dc] dark:bg-white/5 border-[#dcd5c7] dark:border-white/10 text-[#7a746b] dark:text-neutral-500'
              }`}
              title={isSoundEnabled ? 'كتم صوت المسبحة' : 'تفعيل صوت المسبحة'}
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleRestartSession}
              className="min-h-[40px] px-2.5 rounded-xl border bg-[#f4f1ea] dark:bg-[#f5f2ea]/10 border-[#d6cfc0] dark:border-[#f5f2ea]/25 text-[#2b2823] dark:text-[#f5f2ea] hover:border-[#b8b0a0] active:scale-95 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
              title="إعادة البدء وتصفير العداد"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#4a453d] dark:text-[#ece7dc]" />
              <span>إعادة البدء</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddingCustomDhikr(!isAddingCustomDhikr)}
              className="min-h-[40px] px-3 rounded-xl border bg-[#f4f1ea] dark:bg-[#f5f2ea]/10 border-[#d6cfc0] dark:border-[#f5f2ea]/25 text-[#2b2823] dark:text-[#f5f2ea] hover:border-[#b8b0a0] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
              title="إضافة ذكر مخصص"
            >
              <Plus className="w-3.5 h-3.5 text-[#4a453d] dark:text-[#ece7dc]" />
              <span>ذكر مخصص</span>
            </button>
          </div>
        </div>

        {/* Optional Custom Dhikr Input Drawer */}
        {isAddingCustomDhikr && (
          <div className="p-3.5 rounded-2xl bg-[#f3efe6] dark:bg-[#141715] border border-[#d6cfc0] dark:border-[#f5f2ea]/25 flex items-center gap-2 animate-fade-in">
            <input
              type="text"
              placeholder="اكتب صيغة الذكر المخصص..."
              value={customDhikrInput}
              onChange={(e) => setCustomDhikrInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddCustomDhikr();
              }}
              className="flex-1 bg-white dark:bg-black/50 border border-[#dcd5c7] dark:border-white/15 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-[#26231e] dark:text-[#f8f5ed] focus:outline-none focus:border-[#d6cfc0]"
            />
            <button
              type="button"
              onClick={handleAddCustomDhikr}
              className="px-4 py-2 rounded-xl bg-[#f5f2ea] text-[#181a18] hover:bg-[#e8e3d7] font-bold text-xs transition-colors shadow-xs cursor-pointer"
            >
              حفظ
            </button>
          </div>
        )}

        {/* Dhikr Presets Rows (Soft Pearl/Ivory White Active & Inactive States) */}
        <div className="space-y-2.5 pt-1">
          {DHIKR_ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              {row.map((dhikr) => {
                const isSelected = selectedDhikr === dhikr;
                return (
                  <button
                    key={dhikr}
                    type="button"
                    onClick={() => {
                      setSelectedDhikr(dhikr);
                    }}
                    className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-2xl border text-sm sm:text-base font-bold transition-all duration-150 active:scale-95 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#fbf9f4] to-[#eae4d7] text-[#17211b] border-[#d8d0c0] shadow-[0_4px_14px_rgba(245,242,234,0.18)]'
                        : 'bg-[#eeeae0] dark:bg-[#141816] border-[#ded8ca] dark:border-white/12 text-[#45413b] dark:text-[#dbd5c9] hover:border-[#c8c0b0] dark:hover:border-white/30'
                    }`}
                  >
                    {dhikr}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Render any user-added custom dhikrs */}
          {customDhikrList.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {customDhikrList.map((dhikr) => {
                const isSelected = selectedDhikr === dhikr;
                return (
                  <button
                    key={dhikr}
                    type="button"
                    onClick={() => {
                      setSelectedDhikr(dhikr);
                    }}
                    className={`min-h-[42px] px-4 py-1.5 rounded-2xl border text-sm font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#fbf9f4] to-[#eae4d7] text-[#17211b] border-[#d8d0c0] shadow-xs'
                        : 'bg-[#eeeae0] dark:bg-[#141816] border-[#ded8ca] dark:border-white/12 text-[#45413b] dark:text-[#dbd5c9]'
                    }`}
                  >
                    {dhikr}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Main 3D Luxury Green Sphere Tasbih Counter (Without the White Bead Ring) */}
        <div className="flex flex-col items-center justify-center py-4 relative">
          {/* Outer Emerald Ambient Aura */}
          <div
            className="relative flex items-center justify-center rounded-full p-3.5"
            style={{
              background:
                'radial-gradient(circle, rgba(61, 125, 91, 0.22) 0%, rgba(30, 82, 55, 0.14) 54%, rgba(0, 0, 0, 0) 76%)'
            }}
          >
            {/* Full-Surface Interactive Tasbih Button */}
            <button
              type="button"
              onPointerDown={handleSpherePointerDown}
              onClick={handleSphereClick}
              disabled={isPaused}
              aria-label="اضغط للتسبيح"
              style={{
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
                background:
                  'radial-gradient(circle at 50% 32%, #6ca888 0%, #3d7d5b 28%, #1e5237 56%, #0f301f 82%, #071a10 100%)',
                boxShadow: isTapVisualActive
                  ? '0 14px 44px rgba(15, 65, 40, 0.42), 0 0 42px rgba(61, 125, 91, 0.34), inset 0 3px 18px rgba(250, 248, 242, 0.50), inset 0 -14px 28px rgba(4, 16, 10, 0.82)'
                  : '0 18px 50px rgba(12, 52, 32, 0.34), 0 0 32px rgba(61, 125, 91, 0.16), inset 0 3px 14px rgba(250, 247, 240, 0.34), inset 0 -14px 28px rgba(4, 16, 10, 0.80)'
              }}
              className={`relative w-76 h-76 sm:w-84 sm:h-84 rounded-full flex flex-col items-center justify-center select-none transition-transform duration-100 focus:outline-none border-2 border-[#6ca888]/35 ${
                isPaused
                  ? 'opacity-85 cursor-not-allowed'
                  : isTapVisualActive
                  ? 'scale-[0.972] cursor-pointer'
                  : 'hover:border-[#6ca888]/60 cursor-pointer'
              }`}
            >
              {/* Subtle Inner Concentric Ring */}
              <div
                className={`pointer-events-none absolute inset-3.5 rounded-full border transition-all duration-150 ${
                  isTapVisualActive
                    ? 'border-[#6ca888]/65 bg-[#6ca888]/[0.06] scale-[1.01]'
                    : 'border-white/15 bg-transparent scale-100'
                }`}
              />

              {/* Main Counter Number */}
              <span
                data-no-dom-translate="true"
                style={{
                  textShadow:
                    '0 3px 14px rgba(0, 0, 0, 0.45), 0 1px 2px rgba(0, 0, 0, 0.35)'
                }}
                className="pointer-events-none font-serif text-6xl sm:text-7xl font-bold tabular-nums tracking-tight text-[#fbf9f4] leading-none mt-2 select-none"
              >
                {count}
              </span>

              {/* Subtle Pearl-White Ornamental Divider Line inside Sphere */}
              <div className="pointer-events-none w-16 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#f3efe6]/60 to-transparent mt-4" />

              {/* Active Dhikr Phrase inside Sphere in Soft Ivory White */}
              <span
                style={{
                  textShadow: '0 2px 6px rgba(0, 0, 0, 0.55)'
                }}
                className="pointer-events-none mt-3 text-base sm:text-lg font-extrabold text-[#f7f3e8] px-8 text-center line-clamp-1 select-none"
              >
                {selectedDhikr}
              </span>

              {/* Bottom Target & Action Prompt inside Sphere in Soft Pearl White */}
              <span
                style={{
                  textShadow: '0 1px 4px rgba(0, 0, 0, 0.65)'
                }}
                className="pointer-events-none mt-4 text-xs sm:text-sm font-medium text-[#ebe6da] tracking-wide px-6 text-center select-none"
              >
                {isPaused
                  ? `الهدف ${target} · العدّ متوقف مؤقتاً`
                  : isTargetMilestone
                  ? `ما شاء الله! أتممت ${count} تسبيحة · واصل التسبيح`
                  : `الهدف ${target} · اضغط للتسبيح`}
              </span>
            </button>
          </div>
        </div>

        {/* Three Action Controls Row: تصفير | إيقاف مؤقت | اهتزاز in Soft Ivory/Pearl White */}
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          {/* Right Button in RTL: تصفير */}
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[48px] px-3 py-2.5 rounded-2xl border bg-[#f3efe6] dark:bg-[#151917] border-[#dcd5c6] dark:border-[#f5f2ea]/20 text-[#2b2823] dark:text-[#f5f2ea] hover:border-[#bfb6a4] dark:hover:border-[#f5f2ea]/45 active:scale-95 transition-all flex items-center justify-center gap-2 font-bold text-sm shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#4a453d] dark:text-[#e8e2d5]" />
            <span>تصفير</span>
          </button>

          {/* Middle Button: إيقاف مؤقت / استئناف */}
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className={`min-h-[48px] px-3 py-2.5 rounded-2xl border active:scale-95 transition-all flex items-center justify-center gap-2 font-bold text-sm shadow-xs cursor-pointer ${
              isPaused
                ? 'bg-gradient-to-b from-[#fbf9f4] to-[#e8e2d4] text-[#18201b] border-[#d6cfc0]'
                : 'bg-[#f3efe6] dark:bg-[#151917] border-[#dcd5c6] dark:border-[#f5f2ea]/20 text-[#2b2823] dark:text-[#f5f2ea] hover:border-[#bfb6a4] dark:hover:border-[#f5f2ea]/45'
            }`}
          >
            {isPaused ? (
              <>
                <Play className="w-4 h-4 fill-current text-[#1c2821]" />
                <span>استئناف</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4 text-[#4a453d] dark:text-[#e8e2d5]" />
                <span>إيقاف مؤقت</span>
              </>
            )}
          </button>

          {/* Left Button in RTL: اهتزاز */}
          <button
            type="button"
            onClick={() => setIsVibrationEnabled((prev) => !prev)}
            className={`min-h-[48px] px-3 py-2.5 rounded-2xl border active:scale-95 transition-all flex items-center justify-center gap-2 font-bold text-sm shadow-xs cursor-pointer ${
              isVibrationEnabled
                ? 'bg-gradient-to-b from-[#faf8f2] to-[#e9e3d5] text-[#18201b] border-[#d5cdbd] shadow-xs'
                : 'bg-[#eeeae0] dark:bg-[#121513] border-[#dcd5c6] dark:border-white/10 text-[#787268] dark:text-neutral-400'
            }`}
          >
            <Vibrate className="w-4 h-4 text-[#2b2823]" />
            <span>اهتزاز</span>
          </button>
        </div>

        {/* Session Goal Card: هدف الجلسة with Soft Pearl/Ivory White Details */}
        <div className="rounded-3xl bg-[#fcfaf5] dark:bg-[#111412] border border-[#e6dfd1] dark:border-white/12 p-5 shadow-xs space-y-4">
          {/* Card Header */}
          <div className="flex items-center justify-start gap-2">
            <Target className="w-5 h-5 text-[#4a453d] dark:text-[#f0ebe0]" />
            <h2 className="text-base font-bold text-[#2b2823] dark:text-[#f5f2ea]">
              هدف الجلسة
            </h2>
          </div>

          {/* Preset Targets Row + Stepper Control */}
          <div className="grid grid-cols-4 gap-2.5">
            {TARGET_PRESETS.map((preset) => {
              const isSelected = target === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTarget(preset)}
                  data-no-dom-translate="true"
                  className={`min-h-[46px] rounded-2xl border font-mono text-sm sm:text-base font-bold tabular-nums transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#fbf9f4] to-[#e8e2d4] border-[#cfc7b6] text-[#18201b] shadow-xs'
                      : 'bg-[#f1ede5] dark:bg-[#171b19] border-[#dfd9cc] dark:border-white/12 text-[#45413b] dark:text-[#ded8cc] hover:border-[#c5bdb0]'
                  }`}
                >
                  {preset}
                </button>
              );
            })}

            {/* Stepper Control (- target +) */}
            <div className="min-h-[46px] rounded-2xl border bg-[#f1ede5] dark:bg-[#171b19] border-[#dfd9cc] dark:border-white/12 flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => handleStepTarget(-1)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#45413b] dark:text-[#f0ebe0] hover:bg-black/5 dark:hover:bg-white/10 active:scale-90 transition cursor-pointer"
                aria-label="إنقاص الهدف"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                data-no-dom-translate="true"
                className="font-mono text-sm sm:text-base font-bold tabular-nums text-[#26231e] dark:text-[#f8f5ed]"
              >
                {target}
              </span>
              <button
                type="button"
                onClick={() => handleStepTarget(1)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#45413b] dark:text-[#f0ebe0] hover:bg-black/5 dark:hover:bg-white/10 active:scale-90 transition cursor-pointer"
                aria-label="زيادة الهدف"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Custom Goal Input + Pearl-White Set Button (تعيين) */}
          <div className="flex items-center gap-2.5">
            <input
              type="number"
              min="1"
              placeholder="هدف مخصص"
              value={customTargetInput}
              onChange={(e) => setCustomTargetInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSetCustomTarget();
              }}
              className="flex-1 min-h-[48px] rounded-2xl bg-[#f1ede5] dark:bg-[#171b19] border border-[#dfd9cc] dark:border-white/15 px-4 text-right text-sm sm:text-base text-[#26231e] dark:text-[#f8f5ed] placeholder-[#8c857b] dark:placeholder-[#9e988e] focus:outline-none focus:border-[#d6cfc0]"
            />

            <button
              type="button"
              onClick={handleSetCustomTarget}
              className="min-h-[48px] px-5 rounded-2xl border bg-gradient-to-b from-[#fbf9f4] to-[#e7e1d3] border-[#cfc7b6] text-[#18201b] hover:from-[#ffffff] hover:to-[#eee8da] active:scale-95 transition-all font-bold text-sm sm:text-base flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>تعيين</span>
            </button>
          </div>

          {/* Motivational Note */}
          <p className="text-xs text-[#787268] dark:text-[#bdb7ac] text-right pt-0.5">
            الهدف للتحفيز فقط — العدّ لا يتوقف عند رقم معيّن.
          </p>
        </div>

        {/* Daily Counts Log Card: سجل الأعداد اليومية with Soft Pearl/Ivory Progress Bars */}
        <div className="rounded-3xl bg-[#fcfaf5] dark:bg-[#111412] border border-[#e6dfd1] dark:border-white/12 p-5 shadow-xs space-y-4">
          {/* Card Header */}
          <div className="flex items-center justify-between">
            <h2 className="font-quran text-xl sm:text-2xl font-bold text-[#22201c] dark:text-[#f8f5ed]">
              سجل الأعداد اليومية
            </h2>
            <span className="text-xs sm:text-sm text-[#787268] dark:text-[#c7c1b6] font-medium">
              آخر ٧ أيام
            </span>
          </div>

          {/* Today's Total Box */}
          <div className="rounded-2xl bg-[#efece4] dark:bg-[#181c1a] border border-[#dad3c5] dark:border-white/12 p-4 text-right space-y-1">
            <span className="block text-xs sm:text-sm font-medium text-[#5c5953] dark:text-[#d6d0c4]">
              مجموع اليوم
            </span>
            <span
              data-no-dom-translate="true"
              className="block font-serif text-2xl sm:text-3xl font-bold tabular-nums text-[#1f2421] dark:text-[#fbf9f4]"
            >
              {totalToday}
            </span>
          </div>

          {/* Last 7 Days Horizontal Bar Rows */}
          <div className="space-y-3 pt-1">
            {visibleHistory.map((entry) => {
              const widthPercent =
                entry.count > 0
                  ? Math.max(12, Math.min(100, Math.round((entry.count / maxHistoryCount) * 100)))
                  : 0;

              return (
                <div
                  key={entry.date}
                  className="grid grid-cols-[92px_1fr_36px] items-center gap-3 text-xs sm:text-sm"
                >
                  {/* Right in RTL: Date YYYY-MM-DD */}
                  <span
                    dir="ltr"
                    data-no-dom-translate="true"
                    className="font-mono text-xs sm:text-sm tabular-nums text-[#5c5851] dark:text-[#d8d2c5] text-right"
                  >
                    {entry.date}
                  </span>

                  {/* Middle: Progress Bar Track in Soft Pearl/Ivory White Gradient */}
                  <div
                    dir="rtl"
                    data-preserve-dir="true"
                    className="w-full h-3.5 rounded-full bg-[#e8e3d8] dark:bg-white/10 overflow-hidden flex justify-start"
                  >
                    {entry.count > 0 && (
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#dfd8c8] via-[#efeae0] to-[#fbf9f4] shadow-[0_0_8px_rgba(248,245,237,0.35)] transition-all duration-300"
                        style={{ width: `${widthPercent}%` }}
                      />
                    )}
                  </div>

                  {/* Left in RTL: Count */}
                  <span
                    data-no-dom-translate="true"
                    className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#2b2823] dark:text-[#f5f2ea] text-left"
                  >
                    {entry.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
