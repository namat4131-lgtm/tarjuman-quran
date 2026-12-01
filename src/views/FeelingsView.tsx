import React, { useState, useMemo } from 'react';
import { 
  Search, 
  BookOpen, 
  Copy, 
  Check, 
  Lightbulb, 
  ArrowRight, 
  Share2,
  X,
  HeartHandshake
} from 'lucide-react';
import { IslamicArch } from '../components/IslamicIcons';
import { FEELINGS_DATA, UNIFIED_FEELING_ICON_URL } from '../data/feelingsData';
import { FeelingCategory } from '../types';

interface FeelingsViewProps {
  onBack?: () => void;
}

export const FeelingsView: React.FC<FeelingsViewProps> = ({ onBack }) => {
  const [selectedFeeling, setSelectedFeeling] = useState<FeelingCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isShareCopied, setIsShareCopied] = useState(false);

  // Filter 40 heart states based on search query
  const filteredFeelings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FEELINGS_DATA;
    return FEELINGS_DATA.filter(f => 
      f.title.toLowerCase().includes(q) ||
      (f.subtitle && f.subtitle.toLowerCase().includes(q)) ||
      (f.description && f.description.toLowerCase().includes(q)) ||
      f.quranVerse.ayahText.includes(q)
    );
  }, [searchQuery]);

  const handleCopyDua = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSharePrescription = (f: FeelingCategory) => {
    const textToShare = `🌿 ماذا تشعر الآن؟ — «${f.title}» (${f.subtitle || ''})\n\n` +
      `📖 الآية الشافية: ﴿ ${f.quranVerse.ayahText} ﴾ [${f.quranVerse.surah} - آية ${f.quranVerse.verseNumber}]\n` +
      `💡 تدبّر: ${f.quranVerse.explanation}\n\n` +
      `🕊️ من هدي النبي ﷺ: «${f.hadith.text}» (${f.hadith.narrator})\n\n` +
      `🤲 الدعاء المستحب:\n"${f.dua.text}"`;

    if (navigator.share) {
      navigator.share({
        title: f.title,
        text: textToShare,
      }).catch(() => {
        navigator.clipboard.writeText(textToShare);
        setIsShareCopied(true);
        setTimeout(() => setIsShareCopied(false), 2000);
      });
    } else {
      navigator.clipboard.writeText(textToShare);
      setIsShareCopied(true);
      setTimeout(() => setIsShareCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4 pb-28 pt-1" dir="rtl">
      
      {/* Detail Modal / Full Prescription View */}
      {selectedFeeling ? (
        <div className="space-y-4 animate-fade-in">
          
          {/* Top Prescription Navigation Bar */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/90 dark:bg-neutral-900/90 border border-neutral-200/80 dark:border-neutral-800 shadow-sm backdrop-blur-sm sticky top-2 z-20">
            <button
              onClick={() => setSelectedFeeling(null)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-neutral-700 dark:text-neutral-200 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            >
              <div className="w-8 h-8 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800">
                <ArrowRight className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
              </div>
              <span>العودة إلى الحالات الـ ٤٠</span>
            </button>

            <button
              onClick={() => handleSharePrescription(selectedFeeling)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40 hover:bg-rose-100 transition-colors"
            >
              {isShareCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{isShareCopied ? 'تم نسخ الوصفة' : 'مشاركة الوصفة'}</span>
            </button>
          </div>

          {/* Prescription Main Header Banner */}
          <div className="p-5 sm:p-6 rounded-3xl bg-[#fdfcf8] dark:bg-[#161b18] border border-rose-200/80 dark:border-rose-900/40 shadow-sm flex items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100/70 dark:bg-rose-950/50 text-[#a85244] dark:text-rose-300 text-[11px] font-bold mb-1.5">
                <span>الوصفة الإيمانية المهدئة</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
                {selectedFeeling.title}
              </h2>
              {selectedFeeling.subtitle && (
                <p className="text-sm text-neutral-600 dark:text-neutral-300 font-medium mt-0.5">
                  «{selectedFeeling.subtitle}»
                </p>
              )}
            </div>

            {/* الأيقونة الموحدة للحالات الأربعين مع الحفاظ على ألوانها ونسب أبعادها الأصلية */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden bg-[#f3f3f1] border border-teal-800/15 dark:border-teal-500/25 flex items-center justify-center shrink-0 shadow-sm p-1">
              <img
                src={selectedFeeling.iconUrl || UNIFIED_FEELING_ICON_URL}
                alt={selectedFeeling.title}
                className="w-full h-full object-contain"
                loading="lazy"
              />
            </div>
          </div>

          {/* Quranic Ayah Box */}
          <div className="p-6 rounded-3xl bg-[#faf6ee] dark:bg-[#181e1b] border border-amber-500/30 dark:border-amber-600/25 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300 font-bold border-b border-amber-900/10 dark:border-amber-400/10 pb-3">
              <span className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>الآية القرآنية الشافية</span>
              </span>
              <span className="bg-amber-100/80 dark:bg-amber-950/50 px-2.5 py-0.5 rounded-lg border border-amber-300/40 dark:border-amber-700/40">
                {selectedFeeling.quranVerse.surah} · آية {selectedFeeling.quranVerse.verseNumber}
              </span>
            </div>

            <blockquote className="py-2 text-center">
              <p
                data-quran-preserve="true"
                dir="rtl"
                className="font-quran text-xl sm:text-2xl text-amber-950 dark:text-amber-100 leading-loose"
              >
                ﴿ {selectedFeeling.quranVerse.ayahText} ﴾
              </p>
            </blockquote>

            <div className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed bg-white/70 dark:bg-black/40 p-3.5 rounded-2xl border border-amber-900/10 dark:border-white/5">
              <span className="font-bold text-amber-800 dark:text-amber-300">تدبّر الآية: </span>
              {selectedFeeling.quranVerse.explanation}
            </div>
          </div>

          {/* Prophetic Hadith Box */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-white/5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-bold border-b border-emerald-900/10 dark:border-emerald-400/10 pb-2">
              <span>من هدي النبي ﷺ</span>
              <span className="text-neutral-500 dark:text-neutral-400 font-normal">{selectedFeeling.hadith.narrator}</span>
            </div>

            <p className="font-quran text-base sm:text-lg text-neutral-900 dark:text-neutral-100 leading-relaxed py-1">
              «{selectedFeeling.hadith.text}»
            </p>
          </div>

          {/* Prophetic Dua Box */}
          <div className="p-5 sm:p-6 rounded-3xl bg-[#fdfcf8] dark:bg-gradient-to-br dark:from-[#181e1b] dark:via-[#161b18] dark:to-[#131815] border border-rose-200/80 dark:border-rose-500/20 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <IslamicArch className="w-4 h-4" />
                <span>الدعاء المستحب</span>
              </span>

              <button
                onClick={() => handleCopyDua(selectedFeeling.dua.text)}
                className="flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-white/10 transition-colors"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'تم النسخ' : 'نسخ الدعاء'}</span>
              </button>
            </div>

            <p className="font-quran text-lg sm:text-xl text-neutral-900 dark:text-amber-100 leading-loose bg-[#fbf8f2] dark:bg-black/30 p-4 rounded-2xl border border-neutral-200/60 dark:border-white/5">
              {selectedFeeling.dua.text}
            </p>

            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              المصدر: {selectedFeeling.dua.source}
            </p>
          </div>

          {/* Practical Spiritual Steps */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-white/5 space-y-3 shadow-sm">
            <h4 className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>خطوات عملية مهدئة لقلبك الآن:</span>
            </h4>

            <div className="space-y-2.5">
              {selectedFeeling.spiritualSteps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 font-bold font-mono text-[11px] mt-0.5">
                    {idx + 1}
                  </span>
                  <p>{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Back Button */}
          <div className="pt-2 text-center">
            <button
              onClick={() => setSelectedFeeling(null)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-neutral-900 dark:bg-neutral-800 text-white hover:bg-neutral-800 font-bold text-sm shadow-md transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>اختيار حالة قلبية أخرى من الـ ٤٠</span>
            </button>
          </div>

        </div>
      ) : (
        /* The 40 Heart States List (Matching User Reference Screenshots Exactly) */
        <div className="space-y-3.5">
          
          {/* Header Row: Title & Subtitle + Back Button */}
          <div className="flex items-center justify-between pt-1 pb-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100 tracking-tight">
                ماذا تشعر الآن؟
              </h1>
            </div>

            {onBack && (
              <button
                onClick={onBack}
                aria-label="الرجوع"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-center text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 shadow-sm transition-all active:scale-95"
              >
                <ArrowRight className="w-5 h-5 text-amber-800 dark:text-amber-200" />
              </button>
            )}
          </div>

          {/* Search Bar for Rapid Access */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مشاعرك الآن (مثل: ذنب، يأس، خوف، رزق، أمل...)"
              className="w-full pl-9 pr-11 py-3 text-xs sm:text-sm rounded-2xl bg-white dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-rose-400/30 focus:border-rose-400 shadow-sm transition-all"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Search Result Counter (if searching) */}
          {searchQuery && (
            <div className="text-xs text-neutral-500 dark:text-neutral-400 px-1 flex items-center justify-between">
              <span>نتائج البحث: {filteredFeelings.length} حالة</span>
              <button onClick={() => setSearchQuery('')} className="text-rose-600 hover:underline">
                عرض كل الـ ٤٠ حالة
              </button>
            </div>
          )}

          {/* List of 40 Cards matching Screenshots */}
          <div className="space-y-2.5">
            {filteredFeelings.map((feeling) => (
              <div
                key={feeling.id}
                onClick={() => setSelectedFeeling(feeling)}
                className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-neutral-900/90 border border-neutral-200/80 dark:border-neutral-800 hover:border-rose-200 dark:hover:border-rose-900/50 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/50 shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-4 group active:scale-[0.99]"
              >
                {/* Title & Subtitle Catchphrase on the Right (in RTL) */}
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-neutral-800 dark:text-neutral-100 group-hover:text-rose-700 dark:group-hover:text-rose-300 transition-colors leading-snug">
                    {feeling.title}
                  </h3>
                  {feeling.subtitle && (
                    <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 font-normal">
                      {feeling.subtitle}
                    </p>
                  )}
                </div>

                {/* الأيقونة الموحدة لجميع الحالات الأربعين مع الحفاظ على ألوان الصورة ونسب أبعادها الأصلية */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden bg-[#f3f3f1] border border-teal-800/15 dark:border-teal-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-sm p-1">
                  <img
                    src={feeling.iconUrl || UNIFIED_FEELING_ICON_URL}
                    alt={feeling.title}
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                </div>
              </div>
            ))}

            {filteredFeelings.length === 0 && (
              <div className="text-center py-12 space-y-3 bg-white dark:bg-neutral-900/50 rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-800 p-6">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  لم نجد حالة قلبية مطابقة لكلمة البحث «{searchQuery}»
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-900/40"
                >
                  الرجوع وعرض كل الحالات الـ ٤٠
                </button>
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
};
