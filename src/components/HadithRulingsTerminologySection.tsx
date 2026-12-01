import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Filter,
  Info,
  Layers,
  Scale,
  ShieldCheck
} from 'lucide-react';
import { Theme } from '../types';
import {
  HADITH_GRADE_COLOR_SYSTEM,
  HadithGradeColorKey
} from '../data/hadithEncyclopediaTypes';
import {
  HADITH_ACCEPTANCE_RANKS,
  TAKHRIJ_RANKS,
  WEAK_HADITH_TYPES
} from '../data/hadithRulingsData';
import { IslamicOrnament } from './IslamicIcons';

interface HadithRulingsTerminologySectionProps {
  theme: Theme;
  onBack: () => void;
  onJumpToFilter: (filterTarget: string) => void;
}

type RulingsSubTab = 'acceptance' | 'weak-types' | 'takhrij-ranks';

export const HadithRulingsTerminologySection: React.FC<HadithRulingsTerminologySectionProps> = ({
  theme,
  onBack,
  onJumpToFilter
}) => {
  const isDark = theme === 'dark';
  const [subTab, setSubTab] = useState<RulingsSubTab>('acceptance');

  const colorOrder: HadithGradeColorKey[] = [
    'sahih',
    'hasan',
    'disputed',
    'daif',
    'malul',
    'mawdu'
  ];

  return (
    <div className="space-y-6 pb-8" dir="rtl">
      {/* Header Banner */}
      <div
        className="rounded-3xl border p-5 sm:p-7 space-y-4"
        style={{
          backgroundColor: 'var(--he-surface)',
          borderColor: 'var(--he-border)'
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--he-surface-alt)',
              borderColor: 'var(--he-border)',
              color: 'var(--text-primary)'
            }}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى رئيسية الموسوعة</span>
          </button>

          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border"
            style={{
              backgroundColor: 'var(--primary-soft)',
              borderColor: 'var(--border-color)',
              color: 'var(--primary-color)'
            }}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>دليل مصطلح الحديث وأحكامه الموثّق</span>
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <IslamicOrnament className="w-6 h-6 text-[var(--primary-color)] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-black leading-snug">
              أحكام الحديث ومصطلحه
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed opacity-85 max-w-3xl">
            عرض علمي منهجي لمراتب الحديث النبوي من حيث الصحة والقبول، وأنواع الحديث الضعيف والمعلول
            والموضوع والفرق الدقيق بينها، ومراتب التخريج والرواية في المصنفات، وفق أصول المحدثين
            وكتب المصطلح المعتمدة.
          </p>
        </div>

        {/* 6-Color Grading Legend (Color + Explicit Text Label) */}
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{
            backgroundColor: 'var(--he-surface-alt)',
            borderColor: 'var(--he-border)'
          }}
        >
          <div className="flex items-center gap-2 text-xs font-black">
            <ShieldCheck className="w-4 h-4 text-[var(--primary-color)]" />
            <span>نظام التمييز اللوني المعتمد لأحكام الأحاديث (اللون مقترن دوماً بالعبارة الصريحة):</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {colorOrder.map((key) => {
              const spec = HADITH_GRADE_COLOR_SYSTEM[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onJumpToFilter(key)}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border text-right transition-transform hover:scale-[1.01] cursor-pointer"
                  style={{
                    backgroundColor: isDark ? spec.bgDark : spec.bgLight,
                    borderColor: isDark ? spec.borderDark : spec.borderLight
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 mt-0.5 ring-2 ring-white/40"
                    style={{ backgroundColor: spec.solidHex }}
                  />
                  <div className="min-w-0">
                    <div
                      className="text-xs font-black leading-snug"
                      style={{ color: isDark ? spec.textDark : spec.textLight }}
                    >
                      {spec.label}
                    </div>
                    <div
                      className="text-[11px] opacity-85 leading-snug mt-0.5"
                      style={{ color: isDark ? spec.textDark : spec.textLight }}
                    >
                      {spec.meaning}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Core Pillars Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {[
            {
              id: 'acceptance' as RulingsSubTab,
              title: '١. مراتب الصحة والقبول',
              sub: 'صحيح لذاته · لغيره · حسن · ضعيف',
              icon: <CheckCircle2 className="w-4 h-4" />
            },
            {
              id: 'weak-types' as RulingsSubTab,
              title: '٢. أنواع الضعيف والمعلول',
              sub: '١١ مصطلحاً مع الفروق الدقيقة',
              icon: <AlertTriangle className="w-4 h-4" />
            },
            {
              id: 'takhrij-ranks' as RulingsSubTab,
              title: '٣. مراتب التخريج والرواية',
              sub: 'متفق عليه · البخاري · مسلم · السنن',
              icon: <Layers className="w-4 h-4" />
            }
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className="p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-2.5"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--primary-color)',
                        borderColor: 'var(--primary-color)',
                        color: '#ffffff'
                      }
                    : {
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)',
                        color: 'var(--text-primary)'
                      }
                }
              >
                <div className="mt-0.5 shrink-0">{tab.icon}</div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black leading-snug">{tab.title}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'opacity-90' : 'opacity-70'}`}>
                    {tab.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: مراتب الحديث من حيث الصحة والقبول */}
      {subTab === 'acceptance' && (
        <div className="space-y-3.5">
          {HADITH_ACCEPTANCE_RANKS.map((rank) => {
            const spec = HADITH_GRADE_COLOR_SYSTEM[rank.colorKey];
            return (
              <div
                key={rank.id}
                className="rounded-2xl border p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--he-surface)',
                  borderColor: 'var(--he-border)',
                  borderRightWidth: '5px',
                  borderRightColor: spec.solidHex
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black text-white shrink-0"
                      style={{ backgroundColor: spec.solidHex }}
                    >
                      {rank.order}
                    </span>
                    <h3 className="text-base sm:text-lg font-black">{rank.title}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border"
                      style={{
                        backgroundColor: isDark ? spec.bgDark : spec.bgLight,
                        borderColor: isDark ? spec.borderDark : spec.borderLight,
                        color: isDark ? spec.textDark : spec.textLight
                      }}
                    >
                      {spec.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToFilter(rank.filterGradeKey)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)',
                        color: 'var(--primary-color)'
                      }}
                    >
                      <Filter className="w-3 h-3" />
                      <span>عرض الأحاديث</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed font-semibold">{rank.definition}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div
                    className="rounded-xl p-3 border text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)'
                    }}
                  >
                    <strong className="block mb-1 opacity-85">الضابط والشروط:</strong>
                    <span className="opacity-85">{rank.conditions}</span>
                  </div>
                  <div
                    className="rounded-xl p-3 border text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--he-surface-alt)',
                      borderColor: 'var(--he-border)'
                    }}
                  >
                    <strong className="block mb-1 opacity-85">الحكم والعمل:</strong>
                    <span className="opacity-85">{rank.ruling}</span>
                  </div>
                </div>

                <div className="text-[11px] opacity-70 flex items-center gap-1.5 pt-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>المصدر العلمي: {rank.source}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: أنواع الحديث الضعيف وأحكامه (11 نوعاً) */}
      {subTab === 'weak-types' && (
        <div className="space-y-4">
          {/* Crucial Scholarly Note: Non-Mutually Exclusive */}
          <div
            className="rounded-2xl border p-4 flex items-start gap-3"
            style={{
              backgroundColor: isDark
                ? HADITH_GRADE_COLOR_SYSTEM.disputed.bgDark
                : HADITH_GRADE_COLOR_SYSTEM.disputed.bgLight,
              borderColor: isDark
                ? HADITH_GRADE_COLOR_SYSTEM.disputed.borderDark
                : HADITH_GRADE_COLOR_SYSTEM.disputed.borderLight,
              color: isDark
                ? HADITH_GRADE_COLOR_SYSTEM.disputed.textDark
                : HADITH_GRADE_COLOR_SYSTEM.disputed.textLight
            }}
          >
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed space-y-1">
              <strong className="block font-black">
                تنبيه منهجي مهم: هذه الأنواع ليست أقساماً متقابلة حصرية!
              </strong>
              <p>
                فقد يجتمع في الحديث الواحد أكثر من وصف (كأن يكون مرسلاً ومعلولاً، أو منقطعاً وفي
                سنده راوٍ متروك)؛ لأن بعض هذه المصطلحات يتصل <strong>بالسقط في السند</strong>{' '}
                (المرسل، المنقطع، المعضل، المعلق)، وبعضها يتصل <strong>بالطعن في الراوي</strong>{' '}
                (المنكر، المتروك، الموضوع)، وبعضها يتصل <strong>بعلل السند أو المتن</strong>{' '}
                (المعلول، الشاذ، المقلوب، المضطرب).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {WEAK_HADITH_TYPES.map((item, idx) => {
              const spec = HADITH_GRADE_COLOR_SYSTEM[item.colorKey];
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border p-4 sm:p-5 space-y-3 flex flex-col justify-between"
                  style={{
                    backgroundColor: 'var(--he-surface)',
                    borderColor: 'var(--he-border)',
                    borderTopWidth: '4px',
                    borderTopColor: spec.solidHex
                  }}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-black">
                        {idx + 1}. {item.title}
                      </h3>
                      <span
                        className="px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold border"
                        style={{
                          backgroundColor: isDark ? spec.bgDark : spec.bgLight,
                          borderColor: isDark ? spec.borderDark : spec.borderLight,
                          color: isDark ? spec.textDark : spec.textLight
                        }}
                      >
                        {item.basis}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed font-semibold">
                      {item.definition}
                    </p>

                    <div
                      className="rounded-xl p-3 border text-xs leading-relaxed space-y-1.5"
                      style={{
                        backgroundColor: 'var(--he-surface-alt)',
                        borderColor: 'var(--he-border)'
                      }}
                    >
                      <div>
                        <strong>الفرق والضابط الدقيق:</strong>{' '}
                        <span className="opacity-85">{item.differenceNote}</span>
                      </div>
                      <div>
                        <strong>الحكم العلمي:</strong>{' '}
                        <span className="opacity-85">{item.ruling}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="opacity-70">{item.source}</span>
                    {item.filterKey && (
                      <button
                        type="button"
                        onClick={() => onJumpToFilter(item.filterKey!)}
                        className="inline-flex items-center gap-1 font-extrabold cursor-pointer hover:underline"
                        style={{ color: spec.solidHex }}
                      >
                        <Filter className="w-3 h-3" />
                        <span>تصفية</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: مراتب التخريج والرواية في المصنفات */}
      {subTab === 'takhrij-ranks' && (
        <div className="space-y-3.5">
          {TAKHRIJ_RANKS.map((rank) => (
            <div
              key={rank.id}
              className="rounded-2xl border p-5 space-y-3"
              style={{
                backgroundColor: 'var(--he-surface)',
                borderColor: 'var(--he-border)',
                borderRightWidth: '5px',
                borderRightColor: rank.colorHex
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black text-white shrink-0"
                    style={{ backgroundColor: rank.colorHex }}
                  >
                    {rank.order}
                  </span>
                  <h3 className="text-base sm:text-lg font-black">{rank.title}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToFilter(rank.filterKey)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--he-surface-alt)',
                    borderColor: 'var(--he-border)',
                    color: 'var(--primary-color)'
                  }}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>تصفية أحاديث هذه المرتبة</span>
                </button>
              </div>

              <p className="text-xs sm:text-sm leading-relaxed opacity-90">{rank.explanation}</p>

              {rank.synonymsNote && (
                <div
                  className="rounded-xl p-3 border text-xs leading-relaxed flex items-start gap-2"
                  style={{
                    backgroundColor: isDark
                      ? HADITH_GRADE_COLOR_SYSTEM.sahih.bgDark
                      : HADITH_GRADE_COLOR_SYSTEM.sahih.bgLight,
                    borderColor: isDark
                      ? HADITH_GRADE_COLOR_SYSTEM.sahih.borderDark
                      : HADITH_GRADE_COLOR_SYSTEM.sahih.borderLight,
                    color: isDark
                      ? HADITH_GRADE_COLOR_SYSTEM.sahih.textDark
                      : HADITH_GRADE_COLOR_SYSTEM.sahih.textLight
                  }}
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{rank.synonymsNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
