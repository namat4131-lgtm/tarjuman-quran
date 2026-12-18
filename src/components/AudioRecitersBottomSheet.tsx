import React, { useState } from 'react';
import { 
  X, 
  Search, 
  Volume2, 
  Pause, 
  Play, 
  Check, 
  Layers
} from 'lucide-react';
import { RECITERS_LIST, isSurahAvailableForReciter, reciterSupportsAyahByAyah } from '../data/recitersData';
import { Reciter } from '../types';
import { toArabicDigits } from '../views/MushafView';

interface AudioRecitersBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentSurahNumber: number;
  currentSurahName: string;
  currentAyahNumber?: number;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenQiraatModal: () => void;
  activeRiwayahName: string;
}

export const AudioRecitersBottomSheet: React.FC<AudioRecitersBottomSheetProps> = ({
  isOpen,
  onClose,
  currentSurahNumber,
  currentSurahName,
  currentAyahNumber,
  selectedReciter,
  onSelectReciter,
  isPlaying,
  onTogglePlay,
  onOpenQiraatModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'all' | 'مرتل' | 'مجود' | 'معلم'>('all');

  if (!isOpen) return null;

  // Filter reciters
  const filteredReciters = RECITERS_LIST.filter(r => {
    const matchesSearch = 
      r.name.includes(searchQuery) || 
      (r.riwayahName && r.riwayahName.includes(searchQuery)) ||
      r.country.includes(searchQuery);
    const matchesStyle = selectedStyle === 'all' || r.style === selectedStyle;
    return matchesSearch && matchesStyle;
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-[#fffdf9] dark:bg-[#181316]/95 text-stone-900 dark:text-stone-100 border-t-2 border-x border-amber-400/60 dark:border-amber-500/40 rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-5 pb-[max(env(safe-area-inset-bottom,0px),18px)] shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5 animate-slide-up backdrop-blur-xl"
      >
        {/* Drag Handle */}
        <div className="w-12 h-1.5 bg-stone-300 dark:bg-neutral-700 rounded-full mx-auto -mt-1 mb-1" />

        {/* Header & Close */}
        <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-white/10">
          <div>
            <h3 className="font-extrabold text-[17px] sm:text-[19px] text-stone-900 dark:text-amber-200">
              اختر القارئ
            </h3>
            <p className="text-[13px] text-stone-600 dark:text-neutral-400 mt-0.5">
              سورة {currentSurahName} {currentAyahNumber ? `· الآية ${toArabicDigits(currentAyahNumber)}` : ''} · تلاوات مسجلة نقية
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-500 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Playing Strip */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-amber-50 dark:from-amber-500/15 dark:via-neutral-900 dark:to-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-3">
            <button
              onClick={onTogglePlay}
              className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 text-neutral-950 flex items-center justify-center shadow-lg transition-transform active:scale-95 shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <div className="text-right">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-amber-800 dark:text-amber-200">القارئ الحالي:</span>
                <span className="text-[13.5px] font-extrabold text-stone-900 dark:text-white">{selectedReciter.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30">
                  {selectedReciter.style}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-neutral-400 mt-0.5">
                {selectedReciter.riwayahName || 'رواية حفص عن عاصم'} · {reciterSupportsAyahByAyah(selectedReciter) ? 'تلاوة آية بآية' : 'تلاوة السورة كاملة'}
              </p>
            </div>
          </div>

          {/* Qira'at Tree Button */}
          <button
            onClick={onOpenQiraatModal}
            className="px-3 py-1.5 rounded-xl bg-amber-100/80 dark:bg-white/10 hover:bg-amber-200/80 dark:hover:bg-white/15 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
            title="تغيير الرواية القرآنية"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">القراءات والروايات</span>
            <span className="sm:hidden">الروايات</span>
          </button>
        </div>

        {/* Search & Style Filter Bar */}
        <div className="space-y-2.5">
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث عن قارئ أو رواية (مثل: عبد الباسط، العفاسي، ورش...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-3 py-3 rounded-2xl bg-white dark:bg-black/50 border border-stone-300 dark:border-white/10 text-stone-900 dark:text-neutral-200 text-sm focus:outline-none focus:border-emerald-600 placeholder:text-stone-400 dark:placeholder:text-neutral-500 shadow-2xs"
            />
            <Search className="w-4 h-4 text-stone-400 dark:text-neutral-400 absolute right-3.5 top-3.5" />
          </div>

          {/* Style Filter Chips */}
          <div className="flex items-center justify-between text-xs overflow-x-auto pb-1">
            <div className="flex items-center gap-2">
              {(['all', 'مرتل', 'مجود', 'معلم'] as const).map((style) => (
                <button
                  key={style}
                  onClick={() => setSelectedStyle(style)}
                  className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors shrink-0 cursor-pointer ${
                    selectedStyle === style
                      ? 'bg-[#3d7259] text-white shadow-xs'
                      : 'bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300'
                  }`}
                >
                  {style === 'all' ? 'جميع الأساليب' : style}
                </button>
              ))}
            </div>

            <span className="text-[11px] text-stone-500 dark:text-neutral-400 font-mono shrink-0 mr-2">
              ({filteredReciters.length} قارئ)
            </span>
          </div>
        </div>

        {/* Reciters Scrollable List with Visible Scrollbar (Expanded to fill max vertical space) */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-2 max-h-[58dvh] custom-scrollbar">
          {filteredReciters.map((reciter) => {
            const isSelected = selectedReciter.id === reciter.id;
            const hasCurrentSurah = isSurahAvailableForReciter(reciter, currentSurahNumber);
            const supportsAyah = reciterSupportsAyahByAyah(reciter);

            return (
              <div
                key={reciter.id}
                onClick={() => {
                  onSelectReciter(reciter);
                }}
                className={`cursor-pointer p-4 rounded-2xl border transition-all flex items-center justify-between gap-3.5 group ${
                  isSelected
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500 text-stone-900 dark:text-emerald-100 shadow-sm scale-[1.005]'
                    : !hasCurrentSurah
                    ? 'bg-stone-50/70 dark:bg-black/20 border-stone-200/70 dark:border-white/5 text-stone-500 dark:text-neutral-500'
                    : 'bg-white dark:bg-black/35 border-stone-200 dark:border-white/5 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 hover:bg-emerald-50/30 dark:hover:bg-white/5 text-stone-800 dark:text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Reciter Avatar / Initials */}
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 border ${
                    isSelected
                      ? 'bg-[#3d7259] text-white border-emerald-600 shadow-sm'
                      : 'bg-stone-100 dark:bg-white/5 text-stone-800 dark:text-amber-300 border-stone-200 dark:border-white/10 group-hover:border-emerald-500'
                  }`}>
                    {reciter.name.split(' ')[0][0]}
                  </div>

                  <div className="text-right min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition-colors truncate">
                        {reciter.name}
                      </h4>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-lg font-mono ${
                        reciter.style === 'مجود' 
                          ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30'
                          : reciter.style === 'معلم'
                          ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30'
                          : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/25'
                      }`}>
                        {reciter.style}
                      </span>
                      {!hasCurrentSurah && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold">
                          السورة غير مسجلة
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 dark:text-neutral-400 mt-1 flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{reciter.riwayahName || 'حفص عن عاصم'}</span>
                      <span>·</span>
                      <span>{reciter.country}</span>
                      <span>·</span>
                      <span className={supportsAyah ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'opacity-75'}>
                        {supportsAyah ? 'تلاوة آية بآية' : 'تلاوة السورة كاملة'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Right Side: Checkmark & Enriched Action Button */}
                <div className="flex items-center gap-2.5 shrink-0">
                  {isSelected ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono hidden sm:inline">
                        مختار
                      </span>
                      <span className="w-8 h-8 rounded-full bg-[#3d7259] dark:bg-emerald-500 text-white flex items-center justify-center shadow-md">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </span>
                    </div>
                  ) : (
                    <button className="px-4 py-2 rounded-xl text-xs font-extrabold bg-stone-100 dark:bg-white/5 hover:bg-[#3d7259] hover:text-white text-stone-800 dark:text-neutral-200 transition-colors border border-stone-200 dark:border-white/10 shadow-2xs">
                      {hasCurrentSurah ? 'اختر وتلاوة' : 'غير متوفر'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-stone-200 dark:border-white/10 flex items-center justify-between text-[11px] text-stone-600 dark:text-neutral-400">
          <span>تلاوات مسجلة متقنة للقرآن الكريم</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-stone-200 dark:bg-white/10 hover:bg-stone-300 dark:hover:bg-white/15 text-stone-900 dark:text-white font-bold text-xs"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
};
