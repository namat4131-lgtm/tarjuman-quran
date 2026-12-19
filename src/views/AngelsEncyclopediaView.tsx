import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  HelpCircle,
  Info,
  Layers,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Square,
  Table as TableIcon,
  Users,
  Volume2,
  XCircle
} from 'lucide-react';
import {
  ANGELS_RANKS_AND_VIRTUES,
  ANGELS_SEED_DATA,
  ANGEL_VERIFICATION_TIERS,
  AngelRecord,
  AngelVerificationTier
} from '../data/angelsEncyclopediaData';
import { ANGELS_QUIZ_QUESTIONS_DB } from '../data/angelsQuizBank';
import { AngelSymbolicEmblem } from '../components/AngelsSymbolicEmblems';
import {
  QURAN_CREATURE_RECITERS,
  buildCreatureRecitationUrls
} from '../data/quranCreaturesWorldData';
import { normalizeSahabaSearchText } from '../data/sahabaEncyclopediaTypes';
import { ImportedQuestionRecord } from '../data/importedQuestionBank404';

interface AngelsEncyclopediaViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
  onOpenSahaba: () => void;
  onOpenAdmin?: () => void;
}

type AngelsMainTab = 'cards' | 'comparison' | 'ranks' | 'quiz';

export const AngelsEncyclopediaView: React.FC<AngelsEncyclopediaViewProps> = ({
  theme,
  onBack,
  onOpenSahaba,
  onOpenAdmin
}) => {
  const isLight = theme === 'light';
  const [angels, setAngels] = useState<AngelRecord[]>(() =>
    ANGELS_SEED_DATA.filter((a) => a.published).sort((a, b) => a.order - b.order)
  );
  const [activeTab, setActiveTab] = useState<AngelsMainTab>('cards');
  const [selectedAngelId, setSelectedAngelId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | AngelVerificationTier>('all');

  // Audio playback for Quranic evidences (reusing authenticated EveryAyah URLs)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedReciterId, setSelectedReciterId] = useState<string>(QURAN_CREATURE_RECITERS[0].id);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Per-angel 5-question mini-quiz state
  const [miniQuizAnswers, setMiniQuizAnswers] = useState<Record<number, number>>({});

  // Full 200+ Quiz Bank state
  const [quizDifficulty, setQuizDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [quizSessionQuestions, setQuizSessionQuestions] = useState<ImportedQuestionRecord[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChosen, setQuizChosen] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Fetch live persisted data from backend
  useEffect(() => {
    let cancelled = false;
    fetch('/api/kids-encyclopedia/angels')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.items) && data.items.length > 0) {
          setAngels(data.items);
        }
      })
      .catch(() => {
        // Keep instant seed fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Stop audio on unmount or profile switch
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopRecitation = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingAudioKey(null);
  };

  const playQuranAyah = (key: string, surahNumber: number, ayahNumber: number) => {
    setAudioError(null);
    if (playingAudioKey === key) {
      stopRecitation();
      return;
    }
    stopRecitation();

    const urls = buildCreatureRecitationUrls(surahNumber, ayahNumber, selectedReciterId);
    let attempt = 0;

    const tryNext = () => {
      if (attempt >= urls.length) {
        setPlayingAudioKey(null);
        setAudioError('تعذر تحميل التلاوة الصوتية حالياً، تحقق من اتصال الإنترنت وحاول مجدداً.');
        return;
      }
      const audio = new Audio(urls[attempt]);
      audioRef.current = audio;
      setPlayingAudioKey(key);
      audio.onended = () => {
        setPlayingAudioKey(null);
      };
      audio.onerror = () => {
        attempt += 1;
        tryNext();
      };
      audio.play().catch(() => {
        attempt += 1;
        tryNext();
      });
    };

    tryNext();
  };

  const selectedAngel = useMemo(
    () => angels.find((a) => a.id === selectedAngelId) || null,
    [angels, selectedAngelId]
  );

  const filteredAngels = useMemo(() => {
    const q = normalizeSahabaSearchText(searchQuery);
    return angels.filter((a) => {
      if (tierFilter !== 'all' && a.verificationTier !== tierFilter) return false;
      if (!q) return true;
      const hay = normalizeSahabaSearchText(
        [a.name, a.shortTitle, a.role, a.specialty, a.comparisonSource, a.whoIs].join(' ')
      );
      return hay.includes(q);
    });
  }, [angels, searchQuery, tierFilter]);

  const tierStats = useMemo(
    () => ({
      all: angels.length,
      quran: angels.filter((a) => a.verificationTier === 'quran').length,
      'sahih-sunnah': angels.filter((a) => a.verificationTier === 'sahih-sunnah').length,
      'disputed-hadith': angels.filter((a) => a.verificationTier === 'disputed-hadith').length,
      'not-proven': angels.filter((a) => a.verificationTier === 'not-proven').length
    }),
    [angels]
  );

  const startQuizRound = (diff: 'all' | 'easy' | 'medium' | 'hard' = quizDifficulty) => {
    const pool =
      diff === 'all'
        ? ANGELS_QUIZ_QUESTIONS_DB
        : ANGELS_QUIZ_QUESTIONS_DB.filter((q) => q.difficulty === diff);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 12);
    setQuizSessionQuestions(shuffled);
    setQuizIndex(0);
    setQuizChosen(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  useEffect(() => {
    if (activeTab === 'quiz' && quizSessionQuestions.length === 0) {
      startQuizRound('all');
    }
  }, [activeTab]);

  const openAngelProfile = (angelId: string) => {
    stopRecitation();
    setMiniQuizAnswers({});
    setSelectedAngelId(angelId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Surface tokens
  const pageBg = isLight
    ? 'bg-[#F8F4EA] text-[#1D2922]'
    : 'bg-[#0C1411] text-[#F1F5F2]';
  const cardBg = isLight
    ? 'bg-white border-[#E5DEC9]'
    : 'bg-[#121F1B] border-white/10';
  const subtleBg = isLight
    ? 'bg-[#F3EDE0] border-[#E5DEC9]'
    : 'bg-[#172822] border-white/10';
  const mutedText = isLight ? 'text-[#5A675F]' : 'text-[#A2B6AC]';

  // ==================== INDEPENDENT ANGEL PROFILE VIEW ====================
  if (selectedAngel) {
    const tierMeta = ANGEL_VERIFICATION_TIERS[selectedAngel.verificationTier];
    const currentIdx = angels.findIndex((a) => a.id === selectedAngel.id);
    const prevAngel = currentIdx > 0 ? angels[currentIdx - 1] : null;
    const nextAngel = currentIdx >= 0 && currentIdx < angels.length - 1 ? angels[currentIdx + 1] : null;

    const answeredCount = Object.keys(miniQuizAnswers).length;
    const correctCount = selectedAngel.miniQuiz.reduce((acc, q, idx) => {
      return acc + (miniQuizAnswers[idx] === q.correctIndex ? 1 : 0);
    }, 0);

    return (
      <div dir="rtl" className={`min-h-screen pb-16 ${pageBg}`}>
        <div className="max-w-5xl mx-auto px-4 pt-5 space-y-6">
          {/* Top Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                stopRecitation();
                setSelectedAngelId(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition ${cardBg} hover:opacity-90`}
            >
              <ArrowRight className="w-4 h-4" />
              العودة إلى موسوعة الملائكة
            </button>

            <div className="flex items-center gap-2">
              {prevAngel && (
                <button
                  type="button"
                  onClick={() => openAngelProfile(prevAngel.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${cardBg}`}
                >
                  <ChevronRight className="w-4 h-4" />
                  {prevAngel.shortTitle}
                </button>
              )}
              {nextAngel && (
                <button
                  type="button"
                  onClick={() => openAngelProfile(nextAngel.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${cardBg}`}
                >
                  {nextAngel.shortTitle}
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Profile Hero Banner */}
          <div
            className="rounded-3xl p-6 md:p-8 border shadow-sm"
            style={{
              backgroundColor: isLight ? selectedAngel.softBgLight : selectedAngel.softBgDark,
              borderColor: `${selectedAngel.accentHex}44`
            }}
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <div
                className="shrink-0 w-24 h-24 rounded-2xl flex items-center justify-center border shadow-sm"
                style={{
                  backgroundColor: isLight ? '#FFFFFF' : 'rgba(12, 20, 17, 0.72)',
                  borderColor: `${selectedAngel.accentHex}55`
                }}
              >
                <AngelSymbolicEmblem
                  emblemKey={selectedAngel.emblemKey}
                  accentHex={selectedAngel.accentHex}
                  className="w-16 h-16"
                />
              </div>

              <div className="flex-1 space-y-2.5">
                <div className={`text-xs font-bold flex flex-wrap items-center gap-2 ${mutedText}`}>
                  <span style={{ color: tierMeta.colorHex }}>{tierMeta.label}</span>
                  <span>·</span>
                  <span>بطاقة رقم {selectedAngel.order}</span>
                  <span>·</span>
                  <span>
                    {selectedAngel.kind === 'named-angel'
                      ? 'ملك مُسمّى'
                      : selectedAngel.kind === 'scholarly-clarification'
                      ? 'تحقيق علمي وتنبيه'
                      : 'صنف من الملائكة'}
                  </span>
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">
                  {selectedAngel.name}
                </h1>
                <p className={`text-sm md:text-base leading-relaxed ${mutedText}`}>
                  {selectedAngel.role}
                </p>
              </div>
            </div>
          </div>

          {/* Scholarly Clarification Banner (when applicable) */}
          {selectedAngel.scholarlyClarification && (
            <div
              className={`rounded-2xl p-5 border flex items-start gap-3.5 ${
                selectedAngel.verificationTier === 'not-proven'
                  ? isLight
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-red-950/35 border-red-500/30 text-red-100'
                  : isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-amber-950/35 border-amber-500/30 text-amber-100'
              }`}
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="font-extrabold text-sm md:text-base">
                  بيان وتنبيه علمي محرّر
                </h2>
                <p className="text-sm leading-relaxed">{selectedAngel.scholarlyClarification}</p>
              </div>
            </div>
          )}

          {/* 8-Row Structured Profile Table */}
          <section className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className={`px-6 py-4 border-b flex items-center gap-2.5 ${subtleBg}`}>
              <TableIcon className="w-5 h-5" style={{ color: selectedAngel.accentHex }} />
              <h2 className="text-lg font-extrabold">بطاقة التعريف العلمية الموثقة</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  <tr>
                    <th className={`w-44 md:w-52 px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الاسم أو الصنف
                    </th>
                    <td className="px-5 py-3.5 text-sm md:text-base font-bold">
                      {selectedAngel.name}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الوظيفة
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">{selectedAngel.role}</td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الاختصاص
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.specialty}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      المقام والمكانة
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.rankAndStatus}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الصفات الثابتة
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.verifiedAttributes}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الدليل القرآني
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.quranEvidences.length > 0 ? (
                        <div className="space-y-2">
                          {selectedAngel.quranEvidences.map((q, i) => (
                            <div key={i} className="space-y-1">
                              <p className="font-quran text-base md:text-lg leading-loose">
                                ﴿{q.verseText}﴾
                              </p>
                              <div className={`text-xs font-bold flex flex-wrap items-center gap-2 ${mutedText}`}>
                                <span>
                                  سورة {q.surahName} · الآية {q.ayahRangeLabel}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    playQuranAyah(`tbl-q-${i}`, q.surahNumber, q.ayahNumber)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-white transition"
                                  style={{ backgroundColor: selectedAngel.accentHex }}
                                >
                                  {playingAudioKey === `tbl-q-${i}` ? (
                                    <>
                                      <Square className="w-3 h-3" /> إيقاف التلاوة
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3.5 h-3.5" /> استمع للآية
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className={mutedText}>
                          لم يرد تصريح مباشر بهذا الاسم بعينه في القرآن الكريم، وتُراجع أدلة السنة أدناه.
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      الدليل النبوي
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.hadithEvidences.length > 0 ? (
                        <ul className="space-y-2">
                          {selectedAngel.hadithEvidences.map((h, i) => (
                            <li key={i}>
                              <span className="font-bold">«{h.hadithText}»</span>
                              <div className={`text-xs mt-0.5 ${mutedText}`}>
                                {h.sourceBook} · رقم {h.hadithNumber} · {h.grade}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className={mutedText}>ثبت بالآيات القرآنية الصريحة المذكورة أعلاه.</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th className={`px-5 py-3.5 text-sm font-extrabold align-top ${subtleBg}`}>
                      معلومات إضافية
                    </th>
                    <td className="px-5 py-3.5 text-sm leading-relaxed">
                      {selectedAngel.additionalBenefits}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Distinct Quranic Evidences Section with Audio Reciter Selector */}
          {selectedAngel.quranEvidences.length > 0 && (
            <section className={`rounded-3xl border p-6 space-y-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-lg font-extrabold">الأدلة من القرآن الكريم (مع الاستماع)</h2>
                </div>
                <div className="flex items-center gap-2">
                  <label className={`text-xs font-bold ${mutedText}`}>القارئ:</label>
                  <select
                    value={selectedReciterId}
                    onChange={(e) => {
                      stopRecitation();
                      setSelectedReciterId(e.target.value);
                    }}
                    className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none ${subtleBg}`}
                  >
                    {QURAN_CREATURE_RECITERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {audioError && (
                <div className="text-xs font-bold text-red-600 dark:text-red-400">{audioError}</div>
              )}

              <div className="grid gap-4">
                {selectedAngel.quranEvidences.map((q, idx) => {
                  const audioKey = `card-q-${idx}`;
                  const isPlaying = playingAudioKey === audioKey;
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl p-5 border space-y-3 ${
                        isLight
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-emerald-950/25 border-emerald-500/25'
                      }`}
                    >
                      <p className="font-quran text-xl md:text-2xl leading-loose text-right">
                        ﴿{q.verseText}﴾
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className={`text-xs font-bold ${mutedText}`}>
                          سورة {q.surahName} · الآية {q.ayahRangeLabel}
                          {q.note ? ` · ${q.note}` : ''}
                        </div>
                        <button
                          type="button"
                          onClick={() => playQuranAyah(audioKey, q.surahNumber, q.ayahNumber)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 transition"
                        >
                          {isPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5" /> إيقاف التلاوة
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-4 h-4" /> استمع إلى الدليل القرآني
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Distinct Hadith Evidences Section */}
          {selectedAngel.hadithEvidences.length > 0 && (
            <section className={`rounded-3xl border p-6 space-y-4 ${cardBg}`}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-600" />
                <h2 className="text-lg font-extrabold">الأدلة من السنة النبوية الشريفة</h2>
              </div>
              <div className="grid gap-4">
                {selectedAngel.hadithEvidences.map((h, idx) => {
                  const hTier = ANGEL_VERIFICATION_TIERS[h.verificationTier];
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl p-5 border space-y-2.5 ${
                        isLight
                          ? 'bg-sky-50/60 border-sky-200'
                          : 'bg-sky-950/25 border-sky-500/25'
                      }`}
                    >
                      <p className="text-sm md:text-base font-bold leading-relaxed">
                        «{h.hadithText}»
                      </p>
                      <div className={`text-xs font-bold flex flex-wrap items-center gap-2 ${mutedText}`}>
                        <span>المصدر: {h.sourceBook}</span>
                        <span>·</span>
                        <span>الرقم: {h.hadithNumber}</span>
                        <span>·</span>
                        <span style={{ color: hTier.colorHex }}>الحكم: {h.grade}</span>
                      </div>
                      {h.scholarlyNote && (
                        <p className={`text-xs leading-relaxed pt-1 ${mutedText}`}>
                          فائدة علمية: {h.scholarlyNote}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Kids Learning Corner */}
          <section className={`rounded-3xl border p-6 space-y-5 ${cardBg}`}>
            <div className="flex items-center gap-2.5">
              <Compass className="w-5 h-5" style={{ color: selectedAngel.accentHex }} />
              <h2 className="text-lg font-extrabold">ركن تعليم الطفل المبسّط</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`rounded-2xl p-4 border space-y-1.5 ${subtleBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: selectedAngel.accentHex }}>
                  من هو / ما هذا الصنف؟
                </h3>
                <p className="text-sm leading-relaxed">{selectedAngel.whoIs}</p>
              </div>
              <div className={`rounded-2xl p-4 border space-y-1.5 ${subtleBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: selectedAngel.accentHex }}>
                  ما وظيفته؟
                </h3>
                <p className="text-sm leading-relaxed">{selectedAngel.role}</p>
              </div>
              <div className={`rounded-2xl p-4 border space-y-1.5 ${subtleBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: selectedAngel.accentHex }}>
                  ماذا نتعلم منه؟
                </h3>
                <p className="text-sm leading-relaxed">{selectedAngel.whatWeLearn}</p>
              </div>
              <div className={`rounded-2xl p-4 border space-y-1.5 ${subtleBg}`}>
                <h3 className="text-sm font-extrabold" style={{ color: selectedAngel.accentHex }}>
                  معلومة مميزة للطفل
                </h3>
                <p className="text-sm leading-relaxed">{selectedAngel.highlightFact}</p>
              </div>
            </div>

            {/* Q&A Pairs */}
            {selectedAngel.qaPairs.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" style={{ color: selectedAngel.accentHex }} />
                  سؤال وجواب سريع
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedAngel.qaPairs.map((qa, i) => (
                    <div key={i} className={`rounded-2xl p-4 border space-y-1.5 ${subtleBg}`}>
                      <div className="text-sm font-extrabold">{qa.question}</div>
                      <p className={`text-xs md:text-sm leading-relaxed ${mutedText}`}>
                        {qa.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Dedicated 5-Question Mini-Quiz per Angel */}
          {selectedAngel.miniQuiz.length > 0 && (
            <section className={`rounded-3xl border p-6 space-y-5 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <BadgeCheck className="w-5 h-5" style={{ color: selectedAngel.accentHex }} />
                  <h2 className="text-lg font-extrabold">
                    اختبار قصير خاص بـ {selectedAngel.shortTitle} ({selectedAngel.miniQuiz.length} أسئلة)
                  </h2>
                </div>
                {answeredCount > 0 && (
                  <div className="flex items-center gap-3 text-xs font-extrabold">
                    <span>
                      النتيجة: {correctCount} / {selectedAngel.miniQuiz.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMiniQuizAnswers({})}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border ${subtleBg}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> إعادة المحاولة
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {selectedAngel.miniQuiz.map((q, qIdx) => {
                  const chosen = miniQuizAnswers[qIdx];
                  const isAnswered = chosen !== undefined;
                  return (
                    <div key={qIdx} className={`rounded-2xl p-4 border space-y-3 ${subtleBg}`}>
                      <div className="text-sm md:text-base font-extrabold">
                        {qIdx + 1}. {q.question}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = oIdx === q.correctIndex;
                          const isSelected = chosen === oIdx;
                          let btnClass = isLight
                            ? 'bg-white border-[#DDD5C2] hover:border-[#0F766E]'
                            : 'bg-[#101C18] border-white/15 hover:border-emerald-400';
                          if (isAnswered) {
                            if (isCorrect) {
                              btnClass = isLight
                                ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                                : 'bg-emerald-900/50 border-emerald-400 text-emerald-100';
                            } else if (isSelected) {
                              btnClass = isLight
                                ? 'bg-red-100 border-red-400 text-red-950'
                                : 'bg-red-900/40 border-red-400 text-red-100';
                            }
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={isAnswered}
                              onClick={() =>
                                setMiniQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={`text-right px-4 py-2.5 rounded-xl border text-sm font-bold transition flex items-center justify-between gap-2 ${btnClass}`}
                            >
                              <span>{opt}</span>
                              {isAnswered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                              {isAnswered && isSelected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {isAnswered && (
                        <div className={`text-xs leading-relaxed pt-1 ${mutedText}`}>
                          <span className="font-bold">التوضيح: </span>
                          {q.explanation} — <span className="font-bold">المصدر: {q.source}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // ==================== MAIN ANGELS ENCYCLOPEDIA HUB ====================
  return (
    <div dir="rtl" className={`min-h-screen pb-16 ${pageBg}`}>
      <div className="max-w-6xl mx-auto px-4 pt-5 space-y-6">
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition ${cardBg}`}
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى موسوعة الأطفال
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSahaba}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-extrabold text-white bg-[#0F766E] hover:bg-[#0D655E] transition"
            >
              <Users className="w-4 h-4" />
              موسوعة الصحابة والصحابيات
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${cardBg}`}
              >
                <Settings className="w-4 h-4" />
                إدارة المحتوى
              </button>
            )}
          </div>
        </div>

        {/* Hero Header */}
        <header
          className={`rounded-3xl p-6 md:p-8 border ${
            isLight
              ? 'bg-gradient-to-br from-[#EDF7F6] via-[#FFFDF7] to-[#EFF6FF] border-[#D9E7E5]'
              : 'bg-gradient-to-br from-[#0F2422] via-[#111D19] to-[#0E1B2B] border-white/10'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className={`text-xs font-bold ${mutedText}`}>
                موسوعة الأطفال · قسم العقيدة الموثّق · {angels.length} ملكاً وصنفاً · {ANGELS_QUIZ_QUESTIONS_DB.length} سؤالاً تفاعلياً
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
                موسوعة الملائكة عليهم السلام
              </h1>
              <p className={`text-sm md:text-base leading-relaxed ${mutedText}`}>
                دليل تعليمي ملون ومحبب للأطفال والناشئة للتعرف على الملائكة الكرام ووظائفهم الثابتة في القرآن الكريم والسنة النبوية الصحيحة، مع فصل واضح بين النص القرآني والحديث الصحيح والتنبيهات العلمية.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-3">
              <div
                className={`w-20 h-20 rounded-2xl border flex items-center justify-center ${cardBg}`}
              >
                <AngelSymbolicEmblem emblemKey="revelation" accentHex="#0EA5E9" className="w-14 h-14" />
              </div>
              <div
                className={`w-20 h-20 rounded-2xl border flex items-center justify-center ${cardBg}`}
              >
                <AngelSymbolicEmblem emblemKey="throne-bearers" accentHex="#059669" className="w-14 h-14" />
              </div>
            </div>
          </div>

          {/* Main Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { id: 'cards' as const, label: `بطاقات الملائكة (${angels.length})`, icon: Layers },
              { id: 'comparison' as const, label: 'جدول المقارنة الشامل', icon: TableIcon },
              { id: 'ranks' as const, label: 'مقامات الملائكة وفضائلهم', icon: Scale },
              {
                id: 'quiz' as const,
                label: `الاختبارات (${ANGELS_QUIZ_QUESTIONS_DB.length} سؤال)`,
                icon: BadgeCheck
              }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold border transition ${
                    active
                      ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                      : `${cardBg} hover:opacity-90`
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* TAB 1: CARDS GRID */}
        {activeTab === 'cards' && (
          <div className="space-y-5">
            {/* Search & Tier Filter */}
            <div className={`rounded-2xl p-4 border space-y-3 ${cardBg}`}>
              <div className="relative">
                <Search className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم الملك أو وظيفته (مثل: جبريل، الوحي، حملة العرش، عزرائيل، رضوان)..."
                  className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-sm outline-none ${subtleBg}`}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `الكل (${tierStats.all})`, hex: '#0F766E' },
                    { id: 'quran', label: `ثبت بالقرآن (${tierStats.quran})`, hex: '#059669' },
                    {
                      id: 'sahih-sunnah',
                      label: `ثبت بالسنة الصحيحة (${tierStats['sahih-sunnah']})`,
                      hex: '#0284C7'
                    },
                    {
                      id: 'disputed-hadith',
                      label: `مختلف في ثبوته (${tierStats['disputed-hadith']})`,
                      hex: '#D97706'
                    },
                    {
                      id: 'not-proven',
                      label: `تنبيه علمي (${tierStats['not-proven']})`,
                      hex: '#DC2626'
                    }
                  ] as const
                ).map((item) => {
                  const active = tierFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTierFilter(item.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                        active ? 'text-white' : subtleBg
                      }`}
                      style={
                        active ? { backgroundColor: item.hex, borderColor: item.hex } : undefined
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAngels.map((angel) => {
                const tier = ANGEL_VERIFICATION_TIERS[angel.verificationTier];
                return (
                  <button
                    key={angel.id}
                    type="button"
                    onClick={() => openAngelProfile(angel.id)}
                    className={`group text-right rounded-3xl p-5 border transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between gap-4 ${cardBg}`}
                    style={{
                      borderColor: `${angel.accentHex}3A`
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border"
                          style={{
                            backgroundColor: isLight ? angel.softBgLight : angel.softBgDark,
                            borderColor: `${angel.accentHex}44`
                          }}
                        >
                          <AngelSymbolicEmblem
                            emblemKey={angel.emblemKey}
                            accentHex={angel.accentHex}
                            className="w-10 h-10"
                          />
                        </div>
                        <div className="text-left text-[11px] font-extrabold" style={{ color: tier.colorHex }}>
                          {tier.shortLabel}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-lg font-extrabold leading-snug">{angel.name}</h3>
                        <p className={`text-xs md:text-sm leading-relaxed line-clamp-2 ${mutedText}`}>
                          {angel.role}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-bold">
                      <span className={mutedText}>{angel.comparisonSource}</span>
                      <span
                        className="inline-flex items-center gap-1 font-extrabold"
                        style={{ color: angel.accentHex }}
                      >
                        اقرأ البطاقة
                        <ChevronLeft className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredAngels.length === 0 && (
              <div className={`rounded-2xl p-8 text-center border ${cardBg}`}>
                <p className="font-bold">لم يتم العثور على نتائج مطابقة لبحثك.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COMPREHENSIVE COMPARISON TABLE */}
        {activeTab === 'comparison' && (
          <section className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-3 ${subtleBg}`}>
              <div>
                <h2 className="text-lg font-extrabold">جدول المقارنة الشامل للملائكة عليهم السلام</h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  اضغط على أي صف لفتح البطاقة الكاملة والدليل القرآني والنبوي واختبار الملك.
                </p>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="تصفية الجدول..."
                className={`px-3.5 py-2 rounded-xl border text-xs outline-none ${cardBg}`}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[760px]">
                <thead>
                  <tr className={`text-xs font-extrabold border-b ${subtleBg}`}>
                    <th className="px-4 py-3.5">الملك أو الصنف</th>
                    <th className="px-4 py-3.5">الوظيفة</th>
                    <th className="px-4 py-3.5">الدليل</th>
                    <th className="px-4 py-3.5">المصدر</th>
                    <th className="px-4 py-3.5">درجة التوثيق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10 text-sm">
                  {filteredAngels.map((angel) => {
                    const tier = ANGEL_VERIFICATION_TIERS[angel.verificationTier];
                    return (
                      <tr
                        key={angel.id}
                        onClick={() => openAngelProfile(angel.id)}
                        className="cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
                      >
                        <td className="px-4 py-3.5 font-extrabold whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <AngelSymbolicEmblem
                              emblemKey={angel.emblemKey}
                              accentHex={angel.accentHex}
                              className="w-7 h-7 shrink-0"
                            />
                            <span>{angel.shortTitle}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 leading-relaxed max-w-xs">{angel.role}</td>
                        <td className={`px-4 py-3.5 text-xs leading-relaxed ${mutedText}`}>
                          {angel.comparisonEvidence}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-bold whitespace-nowrap">
                          {angel.comparisonSource}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-extrabold whitespace-nowrap">
                          <span style={{ color: tier.colorHex }}>{tier.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: RANKS & VIRTUES CHAPTER */}
        {activeTab === 'ranks' && (
          <section className="space-y-5">
            <div className={`rounded-3xl p-6 border space-y-2 ${cardBg}`}>
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-sky-600" />
                <h2 className="text-xl font-extrabold">مقامات الملائكة وفضائلهم في ضوء الكتاب والسنة</h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                للملائكة عليهم السلام مقامات ومنازل معلومة عند الله تعالى، نؤمن بما ورد به النص الصريح منها دون اختراع ترتيب رقمي لم يأتِ به دليل صحيح.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ANGELS_RANKS_AND_VIRTUES.map((principle) => (
                <div key={principle.id} className={`rounded-3xl p-5 border space-y-3 ${cardBg}`}>
                  <h3 className="text-base md:text-lg font-extrabold" style={{ color: principle.accentHex }}>
                    {principle.title}
                  </h3>
                  <p className="text-sm leading-relaxed">{principle.summary}</p>
                  <div className={`rounded-2xl p-4 border space-y-2 ${subtleBg}`}>
                    <p className="text-sm font-bold leading-relaxed">{principle.evidenceText}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${mutedText}`}>
                        المصدر: {principle.evidenceSource}
                      </span>
                      {principle.surahNumber && principle.ayahNumber && (
                        <button
                          type="button"
                          onClick={() =>
                            playQuranAyah(
                              `rank-${principle.id}`,
                              principle.surahNumber!,
                              principle.ayahNumber!
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold text-white"
                          style={{ backgroundColor: principle.accentHex }}
                        >
                          {playingAudioKey === `rank-${principle.id}` ? (
                            <>
                              <Square className="w-3 h-3" /> إيقاف
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" /> استمع
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: FULL 200+ ANGELS QUIZ BANK */}
        {activeTab === 'quiz' && (
          <section className={`rounded-3xl p-6 border space-y-5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">
                  بنك اختبارات الملائكة ({ANGELS_QUIZ_QUESTIONS_DB.length} سؤالاً موثقاً)
                </h2>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  جميع الأسئلة مبنية على القرآن الكريم والسنة الصحيحة فقط، ومرتبطة أيضاً ببنك المسابقات الدينية الرئيسي.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'كل المستويات' },
                    { id: 'easy', label: 'سهل' },
                    { id: 'medium', label: 'متوسط' },
                    { id: 'hard', label: 'متقدم' }
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setQuizDifficulty(d.id);
                      startQuizRound(d.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                      quizDifficulty === d.id
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : subtleBg
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {quizFinished ? (
              <div className={`rounded-2xl p-8 text-center border space-y-4 ${subtleBg}`}>
                <BadgeCheck className="w-12 h-12 mx-auto text-emerald-600" />
                <h3 className="text-2xl font-extrabold">أحسنت! أتممت الجولة بنجاح</h3>
                <p className="text-base font-bold">
                  نتيجتك: {quizScore} من {quizSessionQuestions.length} إجابة صحيحة
                </p>
                <button
                  type="button"
                  onClick={() => startQuizRound(quizDifficulty)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0284C7] text-white font-extrabold text-sm hover:opacity-95"
                >
                  <RotateCcw className="w-4 h-4" />
                  جولة جديدة بأسئلة متنوعة
                </button>
              </div>
            ) : (
              quizSessionQuestions[quizIndex] && (
                <div className="space-y-4">
                  <div className={`flex items-center justify-between text-xs font-extrabold ${mutedText}`}>
                    <span>
                      السؤال {quizIndex + 1} من {quizSessionQuestions.length}
                    </span>
                    <span>النقاط: {quizScore}</span>
                  </div>

                  <div className={`rounded-2xl p-5 border space-y-4 ${subtleBg}`}>
                    <h3 className="text-base md:text-lg font-extrabold leading-relaxed">
                      {quizSessionQuestions[quizIndex].text}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {quizSessionQuestions[quizIndex].options.map((opt, idx) => {
                        const q = quizSessionQuestions[quizIndex];
                        const answered = quizChosen !== null;
                        const isCorrect = idx === q.answer;
                        const isSelected = quizChosen === idx;

                        let cls = isLight
                          ? 'bg-white border-[#DDD5C2] hover:border-[#0284C7]'
                          : 'bg-[#101C18] border-white/15 hover:border-sky-400';
                        if (answered) {
                          if (isCorrect) {
                            cls = isLight
                              ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                              : 'bg-emerald-900/50 border-emerald-400 text-emerald-100';
                          } else if (isSelected) {
                            cls = isLight
                              ? 'bg-red-100 border-red-400 text-red-950'
                              : 'bg-red-900/40 border-red-400 text-red-100';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              setQuizChosen(idx);
                              if (idx === q.answer) setQuizScore((s) => s + 1);
                            }}
                            className={`text-right px-4 py-3 rounded-xl border text-sm font-bold transition flex items-center justify-between gap-2 ${cls}`}
                          >
                            <span>{opt}</span>
                            {answered && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {answered && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizChosen !== null && (
                      <div className="pt-2 space-y-3">
                        <div className={`text-xs md:text-sm leading-relaxed ${mutedText}`}>
                          <span className="font-extrabold">الفائدة العلمية: </span>
                          {quizSessionQuestions[quizIndex].explain} ·{' '}
                          <span className="font-extrabold">
                            المصدر: {quizSessionQuestions[quizIndex].source}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (quizIndex + 1 >= quizSessionQuestions.length) {
                              setQuizFinished(true);
                            } else {
                              setQuizIndex((i) => i + 1);
                              setQuizChosen(null);
                            }
                          }}
                          className="px-5 py-2.5 rounded-xl bg-[#0284C7] text-white text-sm font-extrabold hover:opacity-95"
                        >
                          {quizIndex + 1 >= quizSessionQuestions.length
                            ? 'عرض النتيجة النهائية'
                            : 'السؤال التالي'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </section>
        )}
      </div>
    </div>
  );
};
