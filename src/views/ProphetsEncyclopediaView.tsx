import React, { useState, useEffect } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff } from 'lucide-react';
import {
  PROPHETS_SEED_DATA,
  ProphetEvidenceField,
  ProphetRecord
} from '../data/prophetsEncyclopediaData';

interface ProphetsEncyclopediaViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
}

interface FruitNodePosition {
  order: number;
  xPercent: number;
  yPercent: number;
  tier: number;
}

/**
 * 25 fruit positions arranged chronologically from bottom to top,
 * reading right-to-left on each tier (1: آدم at lower-right -> 25: محمد ﷺ crowning the top).
 * Coordinates map directly onto the SVG tree viewBox (0..400 x 0..1360).
 */
const FRUIT_POSITIONS: FruitNodePosition[] = [
  // Tier 1 (Bottom): 1 آدم, 2 إدريس, 3 نوح
  { order: 1, xPercent: 80, yPercent: 80.5, tier: 1 },
  { order: 2, xPercent: 50, yPercent: 80.5, tier: 1 },
  { order: 3, xPercent: 20, yPercent: 80.5, tier: 1 },
  // Tier 2: 4 هود, 5 صالح, 6 إبراهيم
  { order: 4, xPercent: 82, yPercent: 71.0, tier: 2 },
  { order: 5, xPercent: 50, yPercent: 71.0, tier: 2 },
  { order: 6, xPercent: 18, yPercent: 71.0, tier: 2 },
  // Tier 3: 7 لوط, 8 إسماعيل, 9 إسحاق
  { order: 7, xPercent: 80, yPercent: 61.5, tier: 3 },
  { order: 8, xPercent: 50, yPercent: 61.5, tier: 3 },
  { order: 9, xPercent: 20, yPercent: 61.5, tier: 3 },
  // Tier 4: 10 يعقوب, 11 يوسف, 12 أيوب
  { order: 10, xPercent: 82, yPercent: 52.0, tier: 4 },
  { order: 11, xPercent: 50, yPercent: 52.0, tier: 4 },
  { order: 12, xPercent: 18, yPercent: 52.0, tier: 4 },
  // Tier 5: 13 شعيب, 14 موسى, 15 هارون
  { order: 13, xPercent: 80, yPercent: 42.5, tier: 5 },
  { order: 14, xPercent: 50, yPercent: 42.5, tier: 5 },
  { order: 15, xPercent: 20, yPercent: 42.5, tier: 5 },
  // Tier 6: 16 ذو الكفل, 17 داود, 18 سليمان
  { order: 16, xPercent: 82, yPercent: 33.0, tier: 6 },
  { order: 17, xPercent: 50, yPercent: 33.0, tier: 6 },
  { order: 18, xPercent: 18, yPercent: 33.0, tier: 6 },
  // Tier 7: 19 إلياس, 20 اليسع, 21 يونس
  { order: 19, xPercent: 80, yPercent: 23.5, tier: 7 },
  { order: 20, xPercent: 50, yPercent: 23.5, tier: 7 },
  { order: 21, xPercent: 20, yPercent: 23.5, tier: 7 },
  // Tier 8: 22 زكريا, 23 يحيى, 24 عيسى
  { order: 22, xPercent: 78, yPercent: 14.2, tier: 8 },
  { order: 23, xPercent: 50, yPercent: 14.2, tier: 8 },
  { order: 24, xPercent: 22, yPercent: 14.2, tier: 8 },
  // Tier 9 (Crown apex): 25 محمد ﷺ
  { order: 25, xPercent: 50, yPercent: 5.4, tier: 9 }
];

interface FruitPalette {
  bg: string;
  border: string;
  text: string;
  orderText: string;
  highlight: string;
}

const CALM_FRUIT_PALETTES: FruitPalette[] = [
  // Calm crimson / pomegranate red
  {
    bg: '#B44642',
    border: '#8E322F',
    text: '#FFFDF8',
    orderText: 'rgba(255,253,248,0.82)',
    highlight: 'rgba(255,255,255,0.22)'
  },
  // Warm apricot orange
  {
    bg: '#C46C2B',
    border: '#9C511B',
    text: '#FFFDF8',
    orderText: 'rgba(255,253,248,0.82)',
    highlight: 'rgba(255,255,255,0.22)'
  },
  // Warm golden yellow (dark ink for high WCAG contrast)
  {
    bg: '#E5BD4E',
    border: '#C59B27',
    text: '#231A10',
    orderText: 'rgba(35,26,16,0.72)',
    highlight: 'rgba(255,255,255,0.34)'
  },
  // Calm fig / plum purple
  {
    bg: '#724E8C',
    border: '#57386E',
    text: '#FFFDF8',
    orderText: 'rgba(255,253,248,0.82)',
    highlight: 'rgba(255,255,255,0.2)'
  }
];

const CROWN_GOLD_PALETTE: FruitPalette = {
  bg: '#C59B27',
  border: '#8F6D11',
  text: '#FFFDF8',
  orderText: 'rgba(255,253,248,0.88)',
  highlight: 'rgba(255,255,255,0.28)'
};

const DETAIL_SECTIONS: Array<{
  field: ProphetEvidenceField;
  title: string;
}> = [
  { field: 'story', title: 'قصته' },
  { field: 'lineage', title: 'نسبه' },
  { field: 'sentTo', title: 'أين بُعث ولمن' },
  { field: 'believers', title: 'من آمن به' },
  { field: 'disbelievers', title: 'من كفر به' },
  { field: 'companions', title: 'أصحابه' },
  { field: 'wives', title: 'زوجاته' },
  { field: 'siblings', title: 'إخوانه وأخواته' },
  { field: 'relatives', title: 'أقرباؤه' }
];

function getProphetDisplayTitle(prophet: ProphetRecord): string {
  if (prophet.id === 'prophet-muhammad') {
    return `${prophet.name} صلى الله عليه وسلم`;
  }
  return `${prophet.name} عليه السلام`;
}

function getFruitPalette(order: number): FruitPalette {
  if (order === 25) return CROWN_GOLD_PALETTE;
  return CALM_FRUIT_PALETTES[(order - 1) % CALM_FRUIT_PALETTES.length];
}

export const ProphetsEncyclopediaView: React.FC<ProphetsEncyclopediaViewProps> = ({
  theme,
  onBack
}) => {
  const isLight = theme === 'light';
  const [selectedProphet, setSelectedProphet] = useState<ProphetRecord | null>(null);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const sortedProphets = React.useMemo(
    () => [...PROPHETS_SEED_DATA].sort((a, b) => a.order - b.order),
    []
  );

  useEffect(() => {
    setShowAnswer(false);
    if (selectedProphet && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedProphet]);

  // ============================================================================
  // DETAIL SCREEN FOR SELECTED PROPHET
  // ============================================================================
  if (selectedProphet) {
    const prophetTitle = getProphetDisplayTitle(selectedProphet);

    return (
      <div
        dir="rtl"
        data-testid="prophet-detail-screen"
        className={`min-h-screen -mx-4 px-4 pt-2 pb-28 transition-colors duration-200 ${
          isLight ? 'bg-[#F6F2E9] text-[#1E241F]' : 'bg-[#111613] text-[#EFEAE0]'
        }`}
      >
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSelectedProphet(null)}
              data-testid="prophet-back-to-tree-btn"
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B27] ${
                isLight
                  ? 'bg-[#FFFDF8] border-[#DFD5C0] text-[#0E5E44] hover:border-[#0E5E44]'
                  : 'bg-[#18211C] border-white/12 text-[#8CD2B4] hover:border-[#8CD2B4]'
              }`}
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى الشجرة</span>
            </button>

            <span
              className={`text-xs font-semibold tabular-nums ${
                isLight ? 'text-[#6A5F4D]' : 'text-[#A89E8E]'
              }`}
            >
              النبي {selectedProphet.order} من {sortedProphets.length}
            </span>
          </div>

          {/* Prophet Header */}
          <header
            className={`rounded-2xl border p-5 sm:p-6 space-y-2 ${
              isLight
                ? 'bg-[#FFFDF8] border-[#E3D9C4]'
                : 'bg-[#17201B] border-white/10'
            }`}
          >
            <div
              className={`text-xs font-bold flex items-center gap-2 ${
                isLight ? 'text-[#9A7716]' : 'text-[#E3BD52]'
              }`}
            >
              <span>موسوعة الأنبياء عليهم السلام</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">الترتيب الزمني {selectedProphet.order}</span>
            </div>

            <h1
              data-testid="prophet-detail-title"
              className={`font-quran text-2xl sm:text-3xl font-extrabold leading-snug ${
                isLight ? 'text-[#0E5E44]' : 'text-[#8CD2B4]'
              }`}
            >
              {prophetTitle}
            </h1>
          </header>

          {/* 9 Ordered Informational Sections with Matching Evidence */}
          <div className="space-y-4">
            {DETAIL_SECTIONS.map((section) => {
              const rawValue = selectedProphet[section.field];
              const isUnproven = rawValue.trim().startsWith('لم يثبت بدليل صحيح');
              const matchingEvidence = selectedProphet.evidence.filter(
                (ev) => ev.field === section.field
              );
              const paragraphs = rawValue
                .split('\n')
                .map((p) => p.trim())
                .filter(Boolean);

              return (
                <section
                  key={section.field}
                  data-testid={`prophet-section-${section.field}`}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    isLight
                      ? 'bg-[#FFFDF8] border-[#E3D9C4]'
                      : 'bg-[#17201B] border-white/10'
                  }`}
                >
                  <h2
                    className={`font-quran text-lg sm:text-xl font-extrabold ${
                      isLight ? 'text-[#0E5E44]' : 'text-[#8CD2B4]'
                    }`}
                  >
                    {section.title}
                  </h2>

                  <div
                    className={`space-y-2 text-sm sm:text-base leading-relaxed ${
                      isUnproven
                        ? isLight
                          ? 'text-[#6D6252]'
                          : 'text-[#B2A99A]'
                        : isLight
                        ? 'text-[#282E29]'
                        : 'text-[#EAE4D8]'
                    }`}
                  >
                    {paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  {matchingEvidence.length > 0 && (
                    <div className="pt-2 space-y-2 border-t border-current/10">
                      {matchingEvidence.map((ev, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl border px-3.5 py-2.5 space-y-1 ${
                            isLight
                              ? 'bg-[#F8F3E6] border-[#E7DCC4]'
                              : 'bg-[#121915] border-white/[0.08]'
                          }`}
                        >
                          <p
                            className={`text-xs sm:text-[13px] leading-relaxed ${
                              isLight ? 'text-[#3D443E]' : 'text-[#D3CCBF]'
                            }`}
                          >
                            {ev.text}
                          </p>
                          <p
                            className={`text-[11px] sm:text-xs font-bold ${
                              isLight ? 'text-[#9A7716]' : 'text-[#E3BD52]'
                            }`}
                          >
                            المصدر: {ev.source}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            {/* Section 10: فوائد من قصته (lessons) */}
            <section
              data-testid="prophet-section-lessons"
              className={`rounded-2xl border p-5 space-y-3 ${
                isLight
                  ? 'bg-[#FFFDF8] border-[#E3D9C4]'
                  : 'bg-[#17201B] border-white/10'
              }`}
            >
              <h2
                className={`font-quran text-lg sm:text-xl font-extrabold ${
                  isLight ? 'text-[#0E5E44]' : 'text-[#8CD2B4]'
                }`}
              >
                فوائد من قصته
              </h2>

              <ol className="space-y-2.5">
                {selectedProphet.lessons.map((lesson, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 text-sm sm:text-base leading-relaxed ${
                      isLight ? 'text-[#282E29]' : 'text-[#EAE4D8]'
                    }`}
                  >
                    <span
                      className={`tabular-nums font-extrabold shrink-0 ${
                        isLight ? 'text-[#C59B27]' : 'text-[#E3BD52]'
                      }`}
                    >
                      {idx + 1}.
                    </span>
                    <span>{lesson}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Section 11: سؤال للمراجعة (kidsQuestion) */}
            <section
              data-testid="prophet-section-kids-question"
              className={`rounded-2xl border p-5 space-y-4 ${
                isLight
                  ? 'bg-[#FBF7EC] border-[#DFCFA7]'
                  : 'bg-[#1B2219] border-[#C59B27]/30'
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen
                  className={`w-5 h-5 shrink-0 ${
                    isLight ? 'text-[#C59B27]' : 'text-[#E3BD52]'
                  }`}
                />
                <h2
                  className={`font-quran text-lg sm:text-xl font-extrabold ${
                    isLight ? 'text-[#0E5E44]' : 'text-[#8CD2B4]'
                  }`}
                >
                  سؤال للمراجعة
                </h2>
              </div>

              <p
                className={`text-sm sm:text-base font-bold leading-relaxed ${
                  isLight ? 'text-[#1E241F]' : 'text-[#F3EEE4]'
                }`}
              >
                {selectedProphet.kidsQuestion.q}
              </p>

              <div>
                <button
                  type="button"
                  onClick={() => setShowAnswer((prev) => !prev)}
                  data-testid="prophet-toggle-answer-btn"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0E5E44] hover:bg-[#0A4A35] text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B27]"
                >
                  {showAnswer ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span>إخفاء الجواب</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      <span>أظهر الجواب</span>
                    </>
                  )}
                </button>
              </div>

              {showAnswer && (
                <div
                  data-testid="prophet-kids-answer"
                  className={`rounded-xl border p-4 text-sm sm:text-base font-semibold leading-relaxed ${
                    isLight
                      ? 'bg-[#EEF7F2] border-[#B7DBC8] text-[#114834]'
                      : 'bg-[#132920] border-[#3E8568]/45 text-[#CFF1DF]'
                  }`}
                >
                  {selectedProphet.kidsQuestion.a}
                </div>
              )}
            </section>
          </div>

          {/* Bottom Back Button */}
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setSelectedProphet(null)}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0E5E44] hover:bg-[#0A4A35] text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى شجرة الأنبياء</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN SCREEN: FRUITING TREE (الشجرة المثمرة بـ 25 ثمرة)
  // ============================================================================
  const tierYs = [80.5, 71.0, 61.5, 52.0, 42.5, 33.0, 23.5, 14.2];
  const svgHeight = 1360;

  return (
    <div
      dir="rtl"
      data-testid="prophets-encyclopedia-tree-screen"
      className={`min-h-screen -mx-4 px-3 sm:px-5 pt-2 pb-28 transition-colors duration-200 ${
        isLight ? 'bg-[#F6F2E9] text-[#1E241F]' : 'bg-[#111613] text-[#EFEAE0]'
      }`}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onBack}
            data-testid="prophets-back-to-kids-btn"
            className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B27] ${
              isLight
                ? 'bg-[#FFFDF8] border-[#DFD5C0] text-[#0E5E44] hover:border-[#0E5E44]'
                : 'bg-[#18211C] border-white/12 text-[#8CD2B4] hover:border-[#8CD2B4]'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>موسوعة الأطفال</span>
          </button>

          <span
            className={`text-xs font-semibold tabular-nums ${
              isLight ? 'text-[#6A5F4D]' : 'text-[#A89E8E]'
            }`}
          >
            25 نبياً ورسولاً
          </span>
        </div>

        {/* Clean Title Header */}
        <header className="text-center space-y-1.5 px-2">
          <h1
            className={`font-quran text-2xl sm:text-3xl font-extrabold ${
              isLight ? 'text-[#0E5E44]' : 'text-[#8CD2B4]'
            }`}
          >
            موسوعة الأنبياء عليهم السلام
          </h1>
          <p
            className={`text-xs sm:text-sm leading-relaxed max-w-lg mx-auto ${
              isLight ? 'text-[#5A5347]' : 'text-[#B5AEA2]'
            }`}
          >
            شجرة الأنبياء المثمرة بالترتيب الزمني من آدم عليه السلام في أسفل الشجرة إلى خاتم
            الأنبياء محمد صلى الله عليه وسلم في قمتها — اضغط على أي ثمرة لقراءة القصة والأدلة.
          </p>
        </header>

        {/* Interactive Fruiting Tree Canvas (Vertically Scrollable, Touch-Safe >= 68px Fruits) */}
        <div
          className={`relative mx-auto w-full max-w-[440px] sm:max-w-[520px] rounded-3xl border overflow-hidden ${
            isLight
              ? 'bg-[#FAF6EC] border-[#E4DAC3]'
              : 'bg-[#151D18] border-white/10'
          }`}
        >
          {/* Tree Container with Fixed Vertical Height so Every Tier Has Generous Touch Spacing */}
          <div className="relative w-full h-[1320px] sm:h-[1380px]">
            {/* Pure Botanical SVG Tree: Brown Trunk, Branching Boughs, Calm Green Foliage (Zero Human Figures) */}
            <svg
              viewBox={`0 0 400 ${svgHeight}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            >
              <defs>
                <linearGradient id="prophetsTrunkGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={isLight ? '#6B4423' : '#5A391E'} />
                  <stop offset="48%" stopColor={isLight ? '#8A5B32' : '#734B28'} />
                  <stop offset="100%" stopColor={isLight ? '#5C381B' : '#4A2D16'} />
                </linearGradient>
                <linearGradient id="prophetsGroundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isLight ? '#7FA674' : '#254230'} />
                  <stop offset="100%" stopColor={isLight ? '#5C8755' : '#192F22'} />
                </linearGradient>
              </defs>

              {/* Soft Green Foliage Canopy Silhouette Behind All 9 Fruit Tiers */}
              <g opacity={isLight ? 0.92 : 0.72}>
                {/* Upper crown foliage */}
                <ellipse cx="200" cy="110" rx="118" ry="86" fill={isLight ? '#3B8259' : '#1F4B34'} />
                <ellipse cx="115" cy="195" rx="95" ry="74" fill={isLight ? '#2F724D' : '#1A402C'} />
                <ellipse cx="285" cy="195" rx="95" ry="74" fill={isLight ? '#2F724D' : '#1A402C'} />

                {/* Mid-upper canopy puffs */}
                <ellipse cx="200" cy="275" rx="145" ry="92" fill={isLight ? '#489368' : '#25563C'} />
                <ellipse cx="88" cy="340" rx="88" ry="82" fill={isLight ? '#2D6F4B' : '#183C29'} />
                <ellipse cx="312" cy="340" rx="88" ry="82" fill={isLight ? '#2D6F4B' : '#183C29'} />
                <ellipse cx="200" cy="450" rx="164" ry="105" fill={isLight ? '#3B8259' : '#1F4B34'} />

                {/* Mid-lower canopy puffs */}
                <ellipse cx="82" cy="560" rx="92" ry="90" fill={isLight ? '#2F724D' : '#1A402C'} />
                <ellipse cx="318" cy="560" rx="92" ry="90" fill={isLight ? '#2F724D' : '#1A402C'} />
                <ellipse cx="200" cy="665" rx="166" ry="112" fill={isLight ? '#458E64' : '#235239'} />

                {/* Lower wide canopy puffs */}
                <ellipse cx="84" cy="790" rx="94" ry="92" fill={isLight ? '#2D6F4B' : '#183C29'} />
                <ellipse cx="316" cy="790" rx="94" ry="92" fill={isLight ? '#2D6F4B' : '#183C29'} />
                <ellipse cx="200" cy="895" rx="168" ry="110" fill={isLight ? '#3A8058' : '#1E4932'} />

                {/* Bottom canopy skirt */}
                <ellipse cx="95" cy="1030" rx="96" ry="82" fill={isLight ? '#2E704C' : '#193E2B'} />
                <ellipse cx="305" cy="1030" rx="96" ry="82" fill={isLight ? '#2E704C' : '#193E2B'} />
                <ellipse cx="200" cy="1075" rx="152" ry="88" fill={isLight ? '#438B62' : '#224F37'} />
              </g>

              {/* Soft Ground Meadow Mound at Base of Trunk */}
              <path
                d="M 0 1300 Q 200 1235 400 1300 L 400 1360 L 0 1360 Z"
                fill="url(#prophetsGroundGrad)"
              />

              {/* Sturdy Main Brown Trunk Rising from Ground Up to Crown */}
              <path
                d="M 156 1320 Q 178 1225 182 1120 L 188 155 Q 200 95 200 74 Q 200 95 212 155 L 218 1120 Q 222 1225 244 1320 Q 200 1308 156 1320 Z"
                fill="url(#prophetsTrunkGrad)"
              />

              {/* Subtle Bark Grain Highlights */}
              <path
                d="M 193 1280 L 195 1130 M 206 1265 L 204 1150"
                stroke={isLight ? '#A67547' : '#855A33'}
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.45"
              />

              {/* Branching Brown Boughs Reaching Every Left & Right Fruit Tier */}
              {tierYs.map((yPct, idx) => {
                const y = (yPct / 100) * svgHeight;
                const trunkStartY = y + 34;
                const strokeW = Math.max(7, 13 - idx * 0.7);
                const leftX = idx % 2 === 1 ? 72 : 80;
                const rightX = idx % 2 === 1 ? 328 : 320;
                const branchColor = isLight ? '#734A27' : '#5E3C1F';
                const leafFill = isLight ? '#5EA87A' : '#326E4D';
                return (
                  <g key={yPct}>
                    {/* Right curved bough */}
                    <path
                      d={`M 204 ${trunkStartY} Q 258 ${y + 24} ${rightX} ${y}`}
                      stroke={branchColor}
                      strokeWidth={strokeW}
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Left curved bough */}
                    <path
                      d={`M 196 ${trunkStartY} Q 142 ${y + 24} ${leftX} ${y}`}
                      stroke={branchColor}
                      strokeWidth={strokeW}
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Small botanical leaf accents along branches */}
                    <ellipse
                      cx={256}
                      cy={y + 26}
                      rx="14"
                      ry="7"
                      transform={`rotate(-22 256 ${y + 26})`}
                      fill={leafFill}
                      opacity="0.85"
                    />
                    <ellipse
                      cx={144}
                      cy={y + 26}
                      rx="14"
                      ry="7"
                      transform={`rotate(22 144 ${y + 26})`}
                      fill={leafFill}
                      opacity="0.85"
                    />
                  </g>
                );
              })}

              {/* Small Golden Decorative Halo Behind Crown Fruit #25 (Muhammad ﷺ) */}
              <circle
                cx="200"
                cy={(5.4 / 100) * svgHeight}
                r="46"
                fill="none"
                stroke="#C59B27"
                strokeWidth="2.5"
                strokeDasharray="5 5"
                opacity="0.65"
              />
            </svg>

            {/* 25 Interactive Fruit Buttons Positioned Directly on Branches */}
            {sortedProphets.map((prophet) => {
              const pos = FRUIT_POSITIONS.find((p) => p.order === prophet.order);
              if (!pos) return null;
              const palette = getFruitPalette(prophet.order);
              const isCrown = prophet.order === 25;
              const labelText = isCrown ? `${prophet.name} ﷺ` : prophet.name;

              return (
                <button
                  key={prophet.id}
                  type="button"
                  onClick={() => setSelectedProphet(prophet)}
                  data-testid={`prophet-fruit-${prophet.id}`}
                  aria-label={`${getProphetDisplayTitle(prophet)} — الترتيب ${prophet.order}`}
                  style={{
                    left: `${pos.xPercent}%`,
                    top: `${pos.yPercent}%`,
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: palette.text
                  }}
                  className={`absolute rounded-full border-2 flex flex-col items-center justify-center text-center shadow-md cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27] ${
                    isCrown
                      ? 'w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] ring-2 ring-[#C59B27]/60'
                      : 'w-[68px] h-[68px] sm:w-[76px] sm:h-[76px]'
                  }`}
                >
                  {/* Tiny Fruit Stem & Green Leaf at Top */}
                  <svg
                    viewBox="0 0 28 14"
                    aria-hidden="true"
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-6 h-3 pointer-events-none"
                  >
                    <path
                      d="M 14 13 Q 14 6 12 2"
                      stroke="#5C3A1E"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M 14 9 Q 21 3 26 7 Q 20 12 14 9 Z"
                      fill="#4B9A69"
                    />
                  </svg>

                  {/* Soft Gloss Highlight Inside Fruit */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: palette.highlight }}
                    className="pointer-events-none absolute top-2 right-3 w-3.5 h-2 rounded-full rotate-[-25deg]"
                  />

                  <span
                    style={{ color: palette.orderText }}
                    className="text-[10px] font-bold leading-none tabular-nums mb-0.5"
                  >
                    {prophet.order}
                  </span>
                  <span
                    className={`font-bold leading-tight px-1 ${
                      prophet.name.length >= 7
                        ? 'text-[11px] sm:text-xs'
                        : 'text-xs sm:text-sm'
                    }`}
                  >
                    {labelText}
                  </span>
                </button>
              );
            })}

            {/* Bottom Trunk Chronological Guide Label */}
            <div className="absolute bottom-3 inset-x-4 text-center pointer-events-none">
              <span className="inline-block px-3 py-1 rounded-lg bg-black/30 text-[#FFFDF8] text-[11px] font-bold">
                بداية التسلسل الزمني ↑ من آدم (1) إلى محمد ﷺ (25)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
