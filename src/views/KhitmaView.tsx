import React, { useState } from 'react';
import { 
  BookOpen, 
  Plus, 
  Minus, 
  RotateCcw,
  TrendingUp,
  Clock,
  Flame,
  Check
} from 'lucide-react';
import { IslamicOrnament, IslamicArch } from '../components/IslamicIcons';
import { ViewType, Theme } from '../types';
import { SURAHS_LIST } from '../data/quranData';

interface KhitmaViewProps {
  onOpenMushafPage?: (page: number) => void;
  setCurrentView?: (view: ViewType) => void;
  theme?: Theme;
}

interface DailyRecord {
  date: string;
  dayLabel: string;
  pagesRead: number;
}

export const KhitmaView: React.FC<KhitmaViewProps> = ({
  onOpenMushafPage,
  setCurrentView,
  theme = 'light'
}) => {
  const isLight = theme === 'light';
  const [currentPage, setCurrentPage] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('nur_khitma_page')) || 24;
    } catch {
      return 24;
    }
  });

  const [targetDays, setTargetDays] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('nur_khitma_days')) || 30;
    } catch {
      return 30;
    }
  });

  const [showDua, setShowDua] = useState<boolean>(false);
  const [activeChartTab, setActiveChartTab] = useState<'weekly' | 'juz' | 'stats'>('weekly');

  // Simulated / stored last 7 days history
  const [dailyHistory, setDailyHistory] = useState<DailyRecord[]>(() => {
    try {
      const saved = localStorage.getItem('nur_khitma_daily_history');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    // Default realistic 7 days progress
    return [
      { date: '2026-10-31', dayLabel: 'السبت', pagesRead: 18 },
      { date: '2026-11-01', dayLabel: 'الأحد', pagesRead: 22 },
      { date: '2026-11-02', dayLabel: 'الإثنين', pagesRead: 20 },
      { date: '2026-11-03', dayLabel: 'الثلاثاء', pagesRead: 25 },
      { date: '2026-11-04', dayLabel: 'الأربعاء', pagesRead: 19 },
      { date: '2026-11-05', dayLabel: 'الخميس', pagesRead: 24 },
      { date: '2026-11-06', dayLabel: 'اليوم', pagesRead: 20 }
    ];
  });

  const totalPages = 604;
  const currentJuz = Math.min(30, Math.floor((currentPage - 1) / 20) + 1);
  const progressPercent = Math.min(100, Math.round((currentPage / totalPages) * 100));
  const dailyTargetPages = Math.ceil(totalPages / targetDays);
  const remainingPages = Math.max(0, totalPages - currentPage);
  const estimatedDaysLeft = Math.ceil(remainingPages / (dailyTargetPages || 20));

  const handleUpdatePage = (newPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, newPage));
    const delta = clamped - currentPage;
    setCurrentPage(clamped);

    try {
      localStorage.setItem('nur_khitma_page', String(clamped));

      // Update today's record in history if increased
      if (delta > 0) {
        setDailyHistory(prev => {
          const updated = [...prev];
          const today = updated[updated.length - 1];
          if (today) {
            today.pagesRead = Math.max(0, today.pagesRead + delta);
          }
          localStorage.setItem('nur_khitma_daily_history', JSON.stringify(updated));
          return updated;
        });
      }
    } catch {
      // ignore
    }
  };

  const handleChangeDays = (days: number) => {
    setTargetDays(days);
    try {
      localStorage.setItem('nur_khitma_days', String(days));
    } catch {
      // ignore
    }
  };

  // 30 Juz details mapping
  const juzList = Array.from({ length: 30 }, (_, i) => {
    const juzNum = i + 1;
    const startPage = (juzNum - 1) * 20 + (juzNum <= 2 ? 1 : 2);
    const endPage = Math.min(604, juzNum * 20 + 2);
    const isCompleted = currentPage >= endPage;
    const isCurrent = currentPage >= startPage && currentPage < endPage;
    const surahAtJuz = SURAHS_LIST.find(s => s.juzStart === juzNum) || SURAHS_LIST[0];

    return {
      juzNum,
      startPage,
      endPage,
      isCompleted,
      isCurrent,
      surahName: surahAtJuz.name
    };
  });

  // Calculate SVG circular donut coordinates
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  // Max value for bar chart scaling
  const maxBarPages = Math.max(30, ...dailyHistory.map(d => d.pagesRead));

  const handleJumpToMushaf = (page: number) => {
    if (onOpenMushafPage) {
      onOpenMushafPage(page);
    } else if (setCurrentView) {
      setCurrentView('quran');
    }
  };

  return (
    <div className="space-y-6 pb-28 pt-2">
      
      {/* Top Banner with Donut Chart and Key Stats */}
      <div
        className={`p-6 rounded-3xl border shadow-2xl relative overflow-hidden ${
          isLight
            ? 'bg-gradient-to-br from-[#fffdf9] via-[#f9f3e7] to-[#f2e8d5] border-amber-300/80 shadow-stone-200/70'
            : 'bg-gradient-to-br from-[#18201c] via-[#141a17] to-[#111513] border-[#4d8464]/30'
        }`}
      >
        <div
          className={`absolute -top-16 -left-16 w-48 h-48 rounded-full blur-3xl pointer-events-none ${
            isLight ? 'bg-rose-400/15' : 'bg-rose-600/10'
          }`}
        />
        <div
          className={`absolute -bottom-16 -right-16 w-48 h-48 rounded-full blur-3xl pointer-events-none ${
            isLight ? 'bg-amber-400/20' : 'bg-amber-600/10'
          }`}
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          
          {/* Circular Progress Gauge */}
          <div className="relative flex items-center justify-center shrink-0">
            <svg className="w-40 h-40 transform -rotate-90">
              {/* Background Track */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                className={isLight ? 'stroke-stone-200' : 'stroke-neutral-800'}
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress Gradient Track */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke="url(#khitmaGradient)"
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="khitmaGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#b59657" />
                  <stop offset="50%" stopColor="#639e82" />
                  <stop offset="100%" stopColor="#3d7259" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner Gauge Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className={`text-3xl font-extrabold font-mono ${
                  isLight
                    ? 'text-stone-900'
                    : 'text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-300 to-rose-300'
                }`}
              >
                {progressPercent}%
              </span>
              <span className={`text-[11px] font-bold mt-0.5 ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                نسبة الإنجاز
              </span>
            </div>
          </div>

          {/* Khatmah Summary & Insights */}
          <div className="flex-1 text-center sm:text-right space-y-3">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${
                  isLight
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                <Flame className={`w-3.5 h-3.5 fill-current ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
                <span>متابعة الختمة الذكية</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium ${
                  isLight
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>متبقي {estimatedDaysLeft} يوماً تقريباً</span>
              </span>
            </div>

            <h2 className={`text-xl sm:text-2xl font-extrabold ${isLight ? 'text-stone-900' : 'text-neutral-100'}`}>
              قرأت <span className={`font-mono ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>{currentPage}</span> من أصل{' '}
              <span className={`font-mono ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>{totalPages}</span> صفحة
            </h2>

            <p className={`text-xs leading-relaxed max-w-md ${isLight ? 'text-stone-700' : 'text-neutral-300'}`}>
              أنت الآن في <span className={`font-bold ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>الجزء {currentJuz}</span>. خطتك تتطلب قراءة{' '}
              <span className={`font-bold font-mono ${isLight ? 'text-rose-700' : 'text-rose-300'}`}>{dailyTargetPages} صفحة</span> يومياً لإتمام الختمة في {targetDays} يوماً.
            </p>

            {/* Action button to open Medina Mushaf */}
            <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <button
                onClick={() => handleJumpToMushaf(currentPage)}
                className="px-4 py-2 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-transform active:scale-95"
              >
                <BookOpen className="w-4 h-4 fill-current" />
                <span>فتح المصحف عند ص {currentPage}</span>
              </button>

              <button
                onClick={() => handleUpdatePage(1)}
                className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-1 transition-colors ${
                  isLight
                    ? 'bg-white hover:bg-stone-100 text-stone-700 border-stone-300'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white border-white/5'
                }`}
                title="بدء ختمة جديدة"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Visual Analytics Tabs */}
      <div className={`flex items-center gap-2 border-b pb-2 ${isLight ? 'border-stone-200' : 'border-white/10'}`}>
        <button
          onClick={() => setActiveChartTab('weekly')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeChartTab === 'weekly'
              ? isLight
                ? 'bg-rose-50 border border-rose-300 text-rose-900 shadow-xs'
                : 'bg-rose-500/20 border border-rose-500/40 text-rose-200 shadow-sm'
              : isLight
              ? 'text-stone-600 hover:text-stone-900'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <TrendingUp className={`w-4 h-4 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
          <span>مخطط التقدم اليومي والأسبوعي</span>
        </button>

        <button
          onClick={() => setActiveChartTab('juz')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeChartTab === 'juz'
              ? isLight
                ? 'bg-amber-100/80 border border-amber-300 text-amber-900 shadow-xs'
                : 'bg-amber-500/20 border border-amber-500/40 text-amber-200 shadow-sm'
              : isLight
              ? 'text-stone-600 hover:text-stone-900'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <IslamicArch className={`w-4 h-4 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
          <span>خريطة الأجزاء الـ ٣٠</span>
        </button>
      </div>

      {/* Tab 1: Daily Reading Bar Chart */}
      {activeChartTab === 'weekly' && (
        <div
          className={`p-5 rounded-3xl border space-y-4 animate-fade-in shadow-xl ${
            isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-neutral-900/80 border-white/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-stone-900' : 'text-neutral-100'}`}>
                <span>معدل القراءة اليومي لآخر ٧ أيام</span>
              </h3>
              <p className={`text-[11px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>
                الخط المنقط يمثل الهدف اليومي المطلوب ({dailyTargetPages} صفحة/يوم)
              </p>
            </div>
            <div className="text-left text-xs font-mono">
              <span className={`block text-[10px] ${isLight ? 'text-stone-500' : 'text-neutral-400'}`}>مجموع أسبوعي</span>
              <span className={`font-bold ${isLight ? 'text-rose-700' : 'text-rose-300'}`}>
                {dailyHistory.reduce((acc, cur) => acc + cur.pagesRead, 0)} صفحة
              </span>
            </div>
          </div>

          {/* SVG Bar Chart with Target Threshold */}
          <div className="pt-6 pb-2">
            <div className="relative h-48 flex items-end justify-between gap-2 sm:gap-4 px-2">
              
              {/* Daily Target Goal Line */}
              <div 
                className="absolute left-0 right-0 border-b-2 border-dashed border-amber-500/60 z-10 flex items-center justify-end px-2 pointer-events-none"
                style={{ bottom: `${(dailyTargetPages / maxBarPages) * 100}%` }}
              >
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded border font-mono ${
                    isLight
                      ? 'text-amber-900 bg-amber-50 border-amber-300'
                      : 'text-amber-300 bg-neutral-950/80 border-amber-500/30'
                  }`}
                >
                  هدف اليوم: {dailyTargetPages} ص
                </span>
              </div>

              {/* Bars */}
              {dailyHistory.map((item, index) => {
                const heightPercent = Math.min(100, Math.round((item.pagesRead / maxBarPages) * 100));
                const isTargetMet = item.pagesRead >= dailyTargetPages;
                const isToday = index === dailyHistory.length - 1;

                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center h-full justify-end group">
                    {/* Tooltip on hover */}
                    <span
                      className={`text-[10px] font-mono font-bold mb-1 opacity-80 group-hover:opacity-100 transition-opacity ${
                        isLight ? 'text-stone-700' : 'text-neutral-300'
                      }`}
                    >
                      {item.pagesRead}
                    </span>

                    {/* Bar */}
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl overflow-hidden flex items-end justify-center relative p-0.5 transition-all group-hover:scale-105 ${
                        isLight ? 'bg-stone-100 border border-stone-200/70' : 'bg-neutral-800/80'
                      }`}
                    >
                      <div
                        className={`w-full rounded-t-lg transition-all duration-700 ${
                          isTargetMet
                            ? isToday
                              ? 'bg-gradient-to-t from-rose-600 via-amber-500 to-amber-300 shadow-md shadow-rose-500/20'
                              : 'bg-gradient-to-t from-emerald-600 to-teal-400'
                            : isLight
                            ? 'bg-gradient-to-t from-rose-400 to-rose-300'
                            : 'bg-gradient-to-t from-rose-900/60 to-rose-700/60'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>

                    {/* Day Label */}
                    <span
                      className={`text-[11px] mt-2 font-medium ${
                        isToday
                          ? isLight
                            ? 'text-rose-700 font-bold'
                            : 'text-rose-400 font-bold'
                          : isLight
                          ? 'text-stone-600'
                          : 'text-neutral-400'
                      }`}
                    >
                      {item.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Page Adjuster */}
          <div
            className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              isLight ? 'bg-stone-50 border-stone-200' : 'bg-black/40 border-white/5'
            }`}
          >
            <div className="text-xs">
              <span className={`font-bold block ${isLight ? 'text-stone-900' : 'text-neutral-200'}`}>
                سجل صفحات اليوم مباشرة:
              </span>
              <span className={`text-[11px] ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
                اضغط على الأزرار لتحديث موضع قراءتك
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleUpdatePage(currentPage - 1)}
                className={`w-9 h-9 rounded-xl flex items-center justify-center border active:scale-95 transition-transform ${
                  isLight
                    ? 'bg-white hover:bg-stone-100 text-stone-800 border-stone-300'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-white/10'
                }`}
                title="إنقاص صفحة"
              >
                <Minus className="w-4 h-4" />
              </button>

              <span className={`font-mono font-bold text-base px-2 ${isLight ? 'text-amber-800' : 'text-amber-200'}`}>
                ص {currentPage}
              </span>

              <button
                onClick={() => handleUpdatePage(currentPage + 1)}
                className="w-9 h-9 rounded-xl bg-[#3d7259] hover:bg-[#325c49] text-white font-bold flex items-center justify-center active:scale-95 transition-transform shadow-sm"
                title="إضافة صفحة"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>

              <button
                onClick={() => handleUpdatePage(currentPage + 5)}
                className={`px-2.5 py-1.5 rounded-xl text-xs border ${
                  isLight
                    ? 'bg-white hover:bg-stone-100 text-stone-700 border-stone-300 font-bold'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/5'
                }`}
              >
                +٥
              </button>

              <button
                onClick={() => handleUpdatePage(currentPage + 20)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                  isLight
                    ? 'bg-amber-100 hover:bg-amber-200/70 text-amber-900 border-amber-300'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30'
                }`}
              >
                +جزء (٢٠ص)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 30 Juz Visual Grid Map */}
      {activeChartTab === 'juz' && (
        <div
          className={`p-5 rounded-3xl border space-y-4 animate-fade-in shadow-xl ${
            isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-neutral-900/80 border-white/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-stone-900' : 'text-neutral-100'}`}>
              <IslamicArch className={`w-4 h-4 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
              <span>خريطة إنجاز الأجزاء الثلاثين</span>
            </h3>
            <span className={`text-xs ${isLight ? 'text-stone-600' : 'text-neutral-400'}`}>
              {juzList.filter(j => j.isCompleted).length} من ٣٠ جزء مكتمل
            </span>
          </div>

          <p className={`text-xs leading-relaxed ${isLight ? 'text-stone-600' : 'text-neutral-300'}`}>
            اضغط على أي جزء للانتقال المباشر إلى صفحته الأولى في المصحف الشريف:
          </p>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 pt-1">
            {juzList.map((j) => {
              return (
                <button
                  key={j.juzNum}
                  onClick={() => handleJumpToMushaf(j.startPage)}
                  className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between group relative overflow-hidden ${
                    j.isCompleted
                      ? isLight
                        ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100 text-emerald-900'
                        : 'bg-emerald-950/30 border-emerald-500/40 hover:bg-emerald-900/40 text-emerald-200'
                      : j.isCurrent
                      ? isLight
                        ? 'bg-gradient-to-br from-rose-50 via-amber-50 to-white border-rose-400 text-rose-900 shadow-md scale-[1.02]'
                        : 'bg-gradient-to-br from-rose-950/60 via-amber-950/40 to-neutral-900 border-rose-500/60 text-amber-200 shadow-md shadow-rose-900/20 scale-[1.02]'
                      : isLight
                      ? 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                      : 'bg-black/30 border-white/5 text-neutral-400 hover:bg-neutral-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-bold">{j.juzNum}</span>
                    {j.isCompleted ? (
                      <Check className={`w-3.5 h-3.5 stroke-[3] ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                    ) : j.isCurrent ? (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    ) : (
                      <span className={`text-[10px] ${isLight ? 'text-stone-400' : 'text-neutral-600'}`}>ص {j.startPage}</span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold truncate">الجزء {j.juzNum}</h4>
                    <p className="text-[9px] opacity-70 truncate">{j.surahName}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Plan Target Selector */}
      <div
        className={`p-5 rounded-3xl border space-y-3 ${
          isLight ? 'bg-white border-stone-200 shadow-xs' : 'bg-neutral-900/60 border-white/5'
        }`}
      >
        <h3 className={`text-xs font-bold ${isLight ? 'text-stone-800' : 'text-neutral-300'}`}>خطة الختمة الزمنية:</h3>
        
        <div className="grid grid-cols-3 gap-2">
          {[
            { days: 15, label: '١٥ يوماً', desc: 'جزآن يومياً' },
            { days: 30, label: '٣٠ يوماً', desc: 'جزء يومياً' },
            { days: 60, label: '٦٠ يوماً', desc: 'نصف جزء يومياً' }
          ].map((plan) => (
            <button
              key={plan.days}
              onClick={() => handleChangeDays(plan.days)}
              className={`p-3 rounded-2xl border text-center transition-all ${
                targetDays === plan.days
                  ? isLight
                    ? 'bg-rose-50 border-rose-400 text-rose-900 font-bold shadow-xs'
                    : 'bg-rose-500/20 border-rose-500 text-rose-200 font-bold shadow-sm'
                  : isLight
                  ? 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  : 'bg-black/30 border-white/5 text-neutral-400 hover:text-white'
              }`}
            >
              <div className="text-sm font-bold">{plan.label}</div>
              <div className={`text-[10px] mt-0.5 ${isLight ? 'text-stone-500' : 'text-neutral-500'}`}>{plan.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Dua Khatm Al Quran Box */}
      <div
        className={`p-5 rounded-3xl border space-y-3 ${
          isLight
            ? 'bg-gradient-to-br from-[#fffdf9] to-[#f7efe0] border-amber-300/80 shadow-xs'
            : 'bg-[#161b18] border-amber-500/20'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IslamicOrnament className={`w-5 h-5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <h3 className={`text-sm font-bold ${isLight ? 'text-stone-900' : 'text-amber-200'}`}>
              دعاء ختم القرآن الكريم
            </h3>
          </div>
          <button
            onClick={() => setShowDua(!showDua)}
            className={`text-xs font-bold px-3 py-1 rounded-xl border ${
              isLight
                ? 'text-rose-800 hover:text-rose-950 bg-rose-50 border-rose-200'
                : 'text-rose-300 hover:text-rose-100 bg-rose-500/10 border-rose-500/20'
            }`}
          >
            {showDua ? 'إخفاء الدعاء' : 'عرض الدعاء'}
          </button>
        </div>

        {showDua && (
          <div
            className={`p-4 rounded-2xl border animate-fade-in space-y-3 ${
              isLight ? 'bg-white border-amber-200' : 'bg-black/40 border-white/5'
            }`}
          >
            <p
              className={`font-quran text-base sm:text-lg leading-loose text-justify ${
                isLight ? 'text-stone-900' : 'text-amber-100'
              }`}
            >
              اللَّهُمَّ ارْحَمْنِي بِالقُرْآنِ وَاجْعَلْهُ لِي إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً. اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نَسِيتُ وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ وَارْزُقْنِي تِلاَوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ وَاجْعَلْهُ لِي حُجَّةً يَا رَبَّ العَالَمِينَ. اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ وَاجْعَلِ المَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};
