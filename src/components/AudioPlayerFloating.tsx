import React from 'react';
import { Play, Pause, X, Volume2, SkipForward, SkipBack, Loader2, RotateCcw, AlertCircle } from 'lucide-react';
import { Theme, Language } from '../types';
import { isRtlLanguage } from '../utils/i18n';
import { translateText } from '../utils/globalTranslator';

interface AudioPlayerFloatingProps {
  title: string;
  subtitle: string;
  isPlaying: boolean;
  isLoading?: boolean;
  error?: string | null;
  onTogglePlay: () => void;
  onRetry?: () => void;
  onClose: () => void;
  progress: number;
  duration: number;
  onSeek: (seconds: number) => void;
  onNext?: () => void;
  onPrev?: () => void;
  theme?: Theme;
  language?: Language;
}

export const AudioPlayerFloating: React.FC<AudioPlayerFloatingProps> = ({
  title,
  subtitle,
  isPlaying,
  isLoading = false,
  error = null,
  onTogglePlay,
  onRetry,
  onClose,
  progress,
  duration,
  onSeek,
  onNext,
  onPrev,
  theme = 'light',
  language = 'ar'
}) => {
  const isLight = theme === 'light';
  const isRtl = isRtlLanguage(language);

  const labels = {
    retry: language === 'en' ? 'Retry' : language === 'tr' ? 'Tekrar Dene' : language === 'ku' ? 'دووبارە هەوڵبدەرەوە' : 'إعادة المحاولة',
    loading:
      language === 'en'
        ? 'Preparing and loading audio recitation...'
        : language === 'tr'
        ? 'Ses kaydı hazırlanıyor ve yükleniyor...'
        : language === 'ku'
        ? 'تۆمارە دەنگییەکە ئامادە دەکرێت و باردەکرێت...'
        : 'جاري تجهيز وتحميل التسجيل الصوتي...',
    prev: language === 'en' ? 'Previous' : language === 'tr' ? 'Önceki' : language === 'ku' ? 'پێشوو' : 'السابق',
    next: language === 'en' ? 'Next' : language === 'tr' ? 'Sonraki' : language === 'ku' ? 'داهاتوو' : 'التالي',
    close: language === 'en' ? 'Close' : language === 'tr' ? 'Kapat' : language === 'ku' ? 'داخستن' : 'إغلاق',
  };

  const localizedTitle = translateText(title, language);
  const localizedSubtitle = translateText(subtitle, language);
  const localizedError = error ? translateText(error, language) : null;

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds) || seconds < 0) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-[max(1rem,env(safe-area-inset-left,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] max-w-lg mx-auto z-40 backdrop-blur-xl border rounded-2xl p-3 shadow-xl animate-slide-up ${
        isLight
          ? 'bg-[#faf7f0]/95 border-stone-300/80 shadow-stone-300/50 text-stone-900'
          : 'bg-[#181614]/95 border-white/10 shadow-black/60 text-stone-100'
      }`}
    >
      {/* Error Banner with Retry */}
      {localizedError && (
        <div
          className={`mb-2.5 p-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
            isLight
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
            <span className="truncate">{localizedError}</span>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold shrink-0 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{labels.retry}</span>
            </button>
          )}
        </div>
      )}

      {/* Progress Bar */}
      <div
        dir="ltr"
        data-preserve-dir="true"
        className={`relative w-full h-1.5 rounded-full mb-2.5 overflow-hidden cursor-pointer ${
          isLight ? 'bg-stone-200' : 'bg-white/10'
        }`}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          const ratio = Math.max(0, Math.min(1, clickX / rect.width));
          onSeek(ratio * (duration || 100));
        }}
      >
        <div
          className="h-full bg-amber-600 transition-all duration-150"
          style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        {/* Track Info */}
        <div className="flex items-center gap-3 overflow-hidden">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-amber-50 border-amber-200 text-emerald-700'
                : 'bg-amber-500/15 border-amber-500/30 text-emerald-400'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Volume2 className={`w-5 h-5 ${isPlaying ? 'animate-pulse' : ''}`} />
            )}
          </div>
          <div className="overflow-hidden">
            <h4 className={`text-sm font-bold truncate ${isLight ? 'text-stone-900' : 'text-stone-100'}`}>
              {localizedTitle}
            </h4>
            <p className={`text-xs truncate ${isLight ? 'text-stone-600' : 'text-stone-400'}`}>
              {isLoading ? labels.loading : localizedSubtitle}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onPrev && (
            <button
              onClick={onPrev}
              className={`p-1.5 rounded-full ${
                isLight ? 'text-stone-500 hover:text-stone-900' : 'text-neutral-400 hover:text-white'
              }`}
              title={labels.prev}
              aria-label={labels.prev}
            >
              {isRtl ? <SkipForward className="w-4 h-4" /> : <SkipBack className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={error && onRetry ? onRetry : onTogglePlay}
            className="w-10 h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className={`w-5 h-5 fill-current ${isRtl ? 'mr-0.5' : 'ml-0.5'}`} />
            )}
          </button>

          {onNext && (
            <button
              onClick={onNext}
              className={`p-1.5 rounded-full ${
                isLight ? 'text-stone-500 hover:text-stone-900' : 'text-neutral-400 hover:text-white'
              }`}
              title={labels.next}
              aria-label={labels.next}
            >
              {isRtl ? <SkipBack className="w-4 h-4" /> : <SkipForward className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={onClose}
            className={`p-1.5 rounded-full ms-1 cursor-pointer ${
              isLight ? 'text-stone-500 hover:text-stone-900' : 'text-neutral-400 hover:text-white'
            }`}
            title={labels.close}
            aria-label={labels.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Timestamp */}
      <div
        dir="ltr"
        data-preserve-dir="true"
        className={`flex justify-between items-center text-[10px] px-1 mt-1 font-mono tabular-nums ${
          isLight ? 'text-stone-500' : 'text-neutral-400'
        }`}
      >
        <span>{formatTime(progress)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
};
