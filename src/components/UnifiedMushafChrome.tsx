import React, { useEffect, useState } from 'react';
import { ArrowRight, Mic, MicOff, Palette, Search } from 'lucide-react';

export interface UnifiedMushafChromeProps {
  isControlsVisible: boolean;
  juzLabel: string;
  surahNumber: number;
  surahName: string;
  hizbNumberLabel: string;
  hizbFullLabel: string;
  pageNumber: number;
  pageNumberLabel: string;
  isTarteelMode: boolean;
  supportsAudioAndTarteel: boolean;
  pageBoxRef: React.RefObject<HTMLDivElement | null>;
  onOpenJuz: () => void;
  onOpenSurah: () => void;
  onOpenHizb: () => void;
  onOpenReason: () => void;
  onOpenVirtue: () => void;
  onBackHome: () => void;
  onToggleTarteel: () => void;
  onOpenJump: () => void;
  onOpenTheme: () => void;
  onOpenSearch: () => void;
  /** When true (Riwayat & Shamarli), remove extra 8px side margin while keeping Safe Area insets. Madinah stays false. */
  tightPagePadding?: boolean;
  children: React.ReactNode;
}

/**
 * Unified, edition-agnostic Mushaf reader UI chrome shared across ALL Mushaf editions
 * (Madinah 604, Shamarli 522, the 7 King Fahd Complex Riwayat, and any future edition).
 *
 * - Reserves zero space when controls are hidden (full-bleed Quran reading).
 * - Renders calm, theme-harmonized Top and Bottom bars without covering any part of the Quran page.
 */
export const UnifiedMushafChrome: React.FC<UnifiedMushafChromeProps> = ({
  isControlsVisible,
  juzLabel,
  surahNumber,
  surahName,
  hizbNumberLabel,
  hizbFullLabel,
  pageNumber,
  pageNumberLabel,
  isTarteelMode,
  supportsAudioAndTarteel,
  pageBoxRef,
  onOpenJuz,
  onOpenSurah,
  onOpenHizb,
  onOpenReason,
  onOpenVirtue,
  onBackHome,
  onToggleTarteel,
  onOpenJump,
  onOpenTheme,
  onOpenSearch,
  tightPagePadding = false,
  children
}) => {
  // Brief 220ms synthetic-click guard when bars reveal so a single touch tap near top/bottom
  // edge never accidentally fires a newly-mounted bar button on the synthetic click event.
  const [isBarsInteractive, setIsBarsInteractive] = useState(false);

  useEffect(() => {
    if (!isControlsVisible) {
      setIsBarsInteractive(false);
      return;
    }
    const timer = setTimeout(() => setIsBarsInteractive(true), 220);
    return () => clearTimeout(timer);
  }, [isControlsVisible]);

  return (
    <>
      {/* TOP BAR (Single calm row, visible ONLY when controls are toggled ON) */}
      <div
        dir="rtl"
        data-testid="mushaf-top-bar"
        data-no-dom-translate="true"
        data-no-page-tap="true"
        aria-hidden={!isControlsVisible}
        className={`relative w-full z-25 shrink-0 transition-opacity duration-200 ease-out overflow-hidden ${
          isControlsVisible
            ? `max-h-[56px] opacity-100 visible ${isBarsInteractive ? '' : 'pointer-events-none'}`
            : 'max-h-0 opacity-0 pointer-events-none invisible'
        }`}
      >
        <div
          className="w-full max-w-[920px] mx-auto px-2 sm:px-5 py-1 min-h-[44px] border-b backdrop-blur-sm transition-colors flex items-center justify-between gap-1 sm:gap-1.5"
          style={{
            backgroundColor: 'var(--mushaf-bar-bg, rgba(244, 235, 215, 0.94))',
            borderColor: 'var(--mushaf-bar-border, #C5B58B)'
          }}
        >
          {/* Right: Current Juz */}
          <button
            type="button"
            data-testid="mushaf-top-juz-corner"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenJuz();
            }}
            title={`${juzLabel} — فهرس الأجزاء`}
            className="shrink-0 max-w-[42%] sm:max-w-[34%] inline-flex items-center px-0.5 sm:px-1 py-1 min-h-[36px] text-[13.5px] sm:text-[15.5px] font-bold transition-opacity hover:opacity-75 cursor-pointer select-none truncate"
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
              color: 'var(--mushaf-meta-text, #263628)'
            }}
          >
            <span className="truncate">{juzLabel}</span>
          </button>

          {/* Center: (س) + Surah Number & Name + (ف) with clean spacing preventing overlap */}
          <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2.5 px-1">
            <button
              type="button"
              data-testid="mushaf-bar-surahs-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                onOpenReason();
              }}
              aria-label={`سبب نزول سورة ${surahName}`}
              title={`سبب نزول سورة ${surahName}`}
              className="shrink-0 w-[26px] h-[26px] sm:w-[30px] sm:h-[30px] rounded-full border-[1.25px] flex items-center justify-center text-[11px] sm:text-[12.5px] font-extrabold leading-none transition-transform active:scale-95 cursor-pointer select-none"
              style={{
                fontFamily: "'Cairo', 'Tajawal', sans-serif",
                backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                borderColor: 'var(--mushaf-frame-green-inner, #4A7C59)',
                color: 'var(--mushaf-frame-green, #1E5236)'
              }}
            >
              س
            </button>

            <button
              type="button"
              data-testid="mushaf-top-surah-corner"
              tabIndex={isControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                onOpenSurah();
              }}
              title={`${surahNumber} ${surahName} — فهرس السور`}
              className="min-w-0 inline-flex items-center justify-center gap-1.5 px-1 py-1 min-h-[36px] text-[14px] sm:text-[16.5px] font-bold transition-opacity hover:opacity-75 cursor-pointer select-none truncate"
              style={{
                fontFamily: "'Amiri', 'Cairo', serif",
                color: 'var(--mushaf-meta-text, #263628)'
              }}
            >
              <span
                dir="ltr"
                data-no-dom-translate="true"
                className="font-extrabold tabular-nums shrink-0"
              >
                {surahNumber}
              </span>
              <span className="truncate">{surahName}</span>
            </button>

            <button
              type="button"
              data-testid="mushaf-bar-index-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                onOpenVirtue();
              }}
              aria-label={`فضل سورة ${surahName}`}
              title={`فضل سورة ${surahName}`}
              className="shrink-0 w-[26px] h-[26px] sm:w-[30px] sm:h-[30px] rounded-full border-[1.25px] flex items-center justify-center text-[11px] sm:text-[12.5px] font-extrabold leading-none transition-transform active:scale-95 cursor-pointer select-none"
              style={{
                fontFamily: "'Cairo', 'Tajawal', sans-serif",
                backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                borderColor: 'var(--mushaf-frame-green-inner, #4A7C59)',
                color: 'var(--mushaf-frame-green, #1E5236)'
              }}
            >
              ف
            </button>
          </div>

          {/* Left: Current Hizb */}
          <button
            type="button"
            data-testid="mushaf-hizb-badge"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenHizb();
            }}
            title={`${hizbFullLabel} — اضغط لاختيار الحزب`}
            aria-label={hizbFullLabel}
            className="shrink-0 inline-flex items-center gap-0.5 sm:gap-1 px-0.5 sm:px-1 py-1 min-h-[36px] text-[13.5px] sm:text-[15.5px] font-bold transition-opacity hover:opacity-75 cursor-pointer select-none whitespace-nowrap"
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
              fontVariantNumeric: 'tabular-nums lining-nums',
              color: 'var(--mushaf-meta-text, #263628)'
            }}
          >
            <span>الحزب</span>
            <span dir="ltr" data-no-dom-translate="true" className="font-extrabold tabular-nums">
              {hizbNumberLabel}
            </span>
          </button>
        </div>
      </div>

      {/* EDGE-TO-EDGE MUSHAF PAGE VIEWPORT (Aspect-preserved with safe left/right margins) */}
      <div
        ref={pageBoxRef}
        data-mushaf-page={pageNumber}
        data-mushaf-paper="true"
        style={{
          touchAction: 'pan-y',
          paddingLeft: tightPagePadding
            ? 'calc(var(--tj-safe-left, 0px) + 1.5mm)'
            : isControlsVisible ? 'max(8px, var(--tj-safe-left, 0px))' : 'max(calc(var(--tj-safe-left, 0px) + 1.5mm), calc(max(8px, var(--tj-safe-left, 0px)) - 0.25mm))',
          paddingRight: tightPagePadding
            ? 'calc(var(--tj-safe-right, 0px) + 1.5mm)'
            : isControlsVisible ? 'max(8px, var(--tj-safe-right, 0px))' : 'max(calc(var(--tj-safe-right, 0px) + 1.5mm), calc(max(8px, var(--tj-safe-right, 0px)) - 0.25mm))'
        }}
        className="box-border relative flex-1 min-h-0 w-full mx-auto py-0 flex items-center justify-center overflow-hidden select-none cursor-pointer"
      >
        {children}
      </div>

      {/* SLIM BOTTOM BAR (ONLY 4 controls: Home, Mic, Centered Page Number, Themes; NO arrows) */}
      <div
        dir="rtl"
        data-testid="mushaf-bottom-bar"
        data-no-page-tap="true"
        aria-hidden={!isControlsVisible}
        className={`relative w-full z-25 shrink-0 transition-opacity duration-200 ease-out overflow-hidden ${
          isControlsVisible
            ? `max-h-[62px] opacity-100 visible ${isBarsInteractive ? '' : 'pointer-events-none'}`
            : 'max-h-0 opacity-0 pointer-events-none invisible'
        }`}
      >
        <div
          className="w-full max-w-[920px] mx-auto border-t sm:border-x sm:rounded-t-2xl px-4 sm:px-6 pt-1.5 pb-[max(6px,var(--tj-safe-bottom))] grid grid-cols-[1fr_auto_1fr] items-center gap-2 backdrop-blur-sm transition-colors"
          style={{
            backgroundColor: 'var(--mushaf-bar-bg, rgba(244, 235, 215, 0.94))',
            borderColor: 'var(--mushaf-bar-border, #C5B58B)'
          }}
        >
          {/* Right Zone (1. Back to Main Menu + 2. Tarteel Microphone) */}
          <div className="justify-self-start flex items-center gap-2.5">
            <button
              type="button"
              data-testid="mushaf-back-home-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              onTouchEnd={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onBackHome();
              }}
              title="العودة إلى القائمة الرئيسية"
              aria-label="العودة إلى القائمة الرئيسية"
              className="w-[38px] h-[38px] rounded-full border-[1.25px] flex items-center justify-center transition-transform cursor-pointer select-none active:scale-95"
              style={{
                backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                color: 'var(--mushaf-meta-text, #263628)'
              }}
            >
              <ArrowRight className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              data-testid="tarteel-mic-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              aria-disabled={!supportsAudioAndTarteel}
              onClick={(e) => {
                e.stopPropagation();
                onToggleTarteel();
              }}
              title={
                !supportsAudioAndTarteel
                  ? 'التلاوة الصوتية غير متاحة لهذه الرواية بعد'
                  : isTarteelMode
                  ? 'إيقاف التلاوة'
                  : 'الميكروفون للتلاوة'
              }
              aria-label={isTarteelMode ? 'إيقاف التلاوة' : 'الميكروفون للتلاوة'}
              aria-pressed={isTarteelMode}
              className={`w-[38px] h-[38px] rounded-full border-[1.25px] flex items-center justify-center transition-transform cursor-pointer select-none active:scale-95 ${
                !supportsAudioAndTarteel
                  ? 'opacity-50'
                  : isTarteelMode
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-sm'
                  : ''
              }`}
              style={
                isTarteelMode && supportsAudioAndTarteel
                  ? undefined
                  : {
                      backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                      borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                      color: 'var(--mushaf-meta-text, #263628)'
                    }
              }
            >
              {isTarteelMode ? (
                <MicOff className="w-[17px] h-[17px]" />
              ) : (
                <Mic className="w-[17px] h-[17px]" />
              )}
            </button>
          </div>

          {/* Exact Center (3. Page Number) */}
          <button
            type="button"
            data-testid="mushaf-page-oval"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenJump();
            }}
            title="اضغط للانتقال إلى صفحة"
            aria-label={`صفحة ${pageNumberLabel}`}
            className="justify-self-center min-w-[48px] h-[38px] px-3.5 rounded-full border-[1.25px] flex items-center justify-center transition-transform cursor-pointer select-none active:scale-95"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-frame-green-inner, #4A7C59)',
              color: 'var(--mushaf-meta-text, #263628)'
            }}
          >
            <span
              dir="ltr"
              data-no-dom-translate="true"
              style={{
                fontFamily: "'Amiri', 'Cairo', serif",
                fontVariantNumeric: 'tabular-nums lining-nums',
                fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
              }}
              className="text-[14px] sm:text-[15px] font-extrabold leading-none tabular-nums"
            >
              {pageNumberLabel}
            </span>
          </button>

          {/* Left Zone (4. Search Button & 5. Themes Button) */}
          <div className="justify-self-end flex items-center gap-2">
            <button
              type="button"
              data-testid="mushaf-search-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                onOpenSearch();
              }}
              title="بحث عن آية"
              aria-label="بحث عن آية"
              className="w-[38px] h-[38px] rounded-full border-[1.25px] flex items-center justify-center transition-transform cursor-pointer select-none active:scale-95"
              style={{
                backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                color: 'var(--mushaf-meta-text, #263628)'
              }}
            >
              <Search className="w-[17px] h-[17px]" />
            </button>

            <button
              type="button"
              data-testid="mushaf-theme-btn"
              tabIndex={isControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                onOpenTheme();
              }}
              title="السمات"
              aria-label="السمات"
              className="w-[38px] h-[38px] rounded-full border-[1.25px] flex items-center justify-center transition-transform cursor-pointer select-none active:scale-95"
              style={{
                backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                color: 'var(--mushaf-meta-text, #263628)'
              }}
            >
              <Palette className="w-[17px] h-[17px]" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
