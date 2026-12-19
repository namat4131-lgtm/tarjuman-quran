import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ImagePlus, Mic, Palette, Search, Share2, Sparkles, X } from 'lucide-react';
import { SURAHS_LIST } from '../data/quranData';
import { RECITERS_LIST } from '../data/recitersData';
import { AyahImageCardModal } from './AyahImageCardModal';
import { getApprovedVideoThemeOptions } from '../utils/ayahVideoGenerator'; import { OFFICIAL_APP_LOGO_URL } from '../utils/i18n';
const SHAMARLI_FONT_FAMILY = "'Shamarli','Amiri Quran','Scheherazade New',serif"; interface Ayah { numberInSurah: number; text: string; [key: string]: any; }



interface DesignStudioModalProps { isOpen: boolean; onClose: () => void; onToast?: (message: string) => void; }
interface SearchHit { surahNumber: number; surahName: string; ayahNumber: number; text: string; }
const normalize = (s: string) => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').trim();

export const DesignStudioModal: React.FC<DesignStudioModalProps> = ({ isOpen, onClose, onToast }) => {
  const themeOptions = useMemo(() => (getApprovedVideoThemeOptions() as any).options as any[], []);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [surahNumber, setSurahNumber] = useState(2);
  const [fromAyah, setFromAyah] = useState(255);
  const [toAyah, setToAyah] = useState(255);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [reciterId, setReciterId] = useState(RECITERS_LIST[0]?.id || '');
  const [themeId, setThemeId] = useState<string>(themeOptions[0]?.id || 'emerald');
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const surah = SURAHS_LIST.find((s) => s.number === surahNumber) || SURAHS_LIST[0];
  const reciter = RECITERS_LIST.find((r) => r.id === reciterId) || RECITERS_LIST[0];
  const selectedAyahs = useMemo(() => ayahs.filter((a) => a.numberInSurah >= fromAyah && a.numberInSurah <= toAyah), [ayahs, fromAyah, toAyah]);
  const previewText = selectedAyahs.map((a) => `${a.text} ﴿${a.numberInSurah}﴾`).join(' ');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingAyahs(true);
    fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`).then((r) => r.json()).then((json: any) => { if (!cancelled) setAyahs(json?.data?.ayahs || []); }).catch(() => { if (!cancelled) setAyahs([]); }).finally(() => { if (!cancelled) setLoadingAyahs(false); });
    return () => { cancelled = true; };
  }, [isOpen, surahNumber]);

  useEffect(() => () => { if (customUrl) URL.revokeObjectURL(customUrl); }, [customUrl]);
  if (!isOpen) return null;

  const pickSurah = (num: number) => { const s = SURAHS_LIST.find((x) => x.number === num); setSurahNumber(num); setFromAyah(1); setToAyah(Math.min(3, s?.numberOfAyahs || 1)); setHits([]); };
  const runSearch = async () => {
    const q = query.trim(); if (!q) return;
    setSearching(true); setSearchError('');
    const local = SURAHS_LIST.filter((s) => normalize(s.name).includes(normalize(q))).slice(0, 5).map((s) => ({ surahNumber: s.number, surahName: s.name, ayahNumber: 1, text: `سورة ${s.name} — ${s.numberOfAyahs} آية` }));
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/quran-uthmani`);
      const json = await res.json();
      const matches = (json?.data?.matches || []).slice(0, 20).map((m: any) => ({ surahNumber: m.surah.number, surahName: m.surah.name, ayahNumber: m.numberInSurah, text: m.text }));
      setHits([...local, ...matches]);
      if (!local.length && !matches.length) setSearchError('لا توجد نتائج مطابقة، جرّب كلمة من الآية أو اسم سورة.');
    } catch { setHits(local); if (!local.length) setSearchError('تعذّر البحث الآن، تحقق من الاتصال ثم حاول مجدداً.'); }
    setSearching(false);
  };
  const pickHit = (h: SearchHit) => { setSurahNumber(h.surahNumber); setFromAyah(h.ayahNumber); setToAyah(h.ayahNumber); setHits([]); setQuery(''); };
  const onFile = (file?: File | null) => { if (!file) return; if (!file.type.startsWith('image/')) { onToast?.('اختر ملف صورة ليكون سمة للتصميم'); return; } setCustomUrl(URL.createObjectURL(file)); setCustomName(file.name); onToast?.('تم اختيار سمة من ملفاتك'); };

  return (
    <div dir="rtl" className="fixed inset-0 z-[120] overflow-y-auto bg-[#04150e]/95 backdrop-blur-sm" role="dialog" aria-label="مستودع التصميم">
      <div className="mx-auto min-h-full w-full max-w-3xl px-4 py-5 pb-24">
        <header className="sticky top-0 z-10 -mx-4 border-b border-amber-300/25 bg-[#06231a]/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={OFFICIAL_APP_LOGO_URL} alt="شعار تطبيق ترجمان القرآن" className="h-12 w-12 rounded-2xl border border-amber-300/50 object-cover" />
              <div><h2 className="text-xl font-black text-amber-100">مستودع التصميم</h2><p className="text-xs font-bold text-emerald-100/70">تصميم احترافي للآية، فيديو مسموع قابل للمشاركة على التواصل الاجتماعي</p></div>
            </div>
            <button onClick={onClose} aria-label="إغلاق مستودع التصميم" className="rounded-full border border-amber-300/40 bg-white/5 p-2 text-amber-100"><X className="h-5 w-5" /></button>
          </div>
        </header>

        <section className="mt-5 rounded-3xl border border-amber-300/25 bg-white/[0.04] p-4 shadow-2xl">
          <h3 className="mb-3 flex items-center gap-2 font-black text-amber-100"><Search className="h-5 w-5 text-amber-300" /> بحث عن الآية</h3>
          <div className="flex gap-2">
            <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') runSearch(); }} placeholder="اكتب كلمة من الآية أو اسم السورة…" className="min-w-0 flex-1 rounded-2xl border border-emerald-200/20 bg-[#0a2e21] px-4 py-3 font-bold text-white outline-none placeholder:text-emerald-100/40 focus:border-amber-300" />
            <button onClick={runSearch} disabled={searching} className="rounded-2xl border border-amber-300 bg-emerald-700 px-5 font-black text-white disabled:opacity-50">{searching ? 'جارٍ…' : 'بحث'}</button>
          </div>
          {searchError && <p className="mt-2 text-sm font-bold text-amber-200">{searchError}</p>}
          {hits.length > 0 && <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">{hits.map((h, i) => (
            <button key={`${h.surahNumber}-${h.ayahNumber}-${i}`} onClick={() => pickHit(h)} className="w-full rounded-2xl border border-emerald-200/15 bg-[#0a2e21] p-3 text-right hover:border-amber-300/60">
              <span className="text-xs font-black text-amber-300">{h.surahName} ﴿{h.ayahNumber}﴾</span>
              <span className="mt-1 block text-lg leading-9 text-emerald-50" style={{ fontFamily: SHAMARLI_FONT_FAMILY }}>{h.text}</span>
            </button>))}</div>}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <label className="col-span-3 text-xs font-black text-emerald-100/70 sm:col-span-1">السورة<select value={surahNumber} onChange={(e) => pickSurah(Number(e.target.value))} className="mt-1 w-full rounded-2xl border border-emerald-200/20 bg-[#0a2e21] px-3 py-3 font-black text-white">{SURAHS_LIST.map((s) => <option key={s.number} value={s.number}>{s.number}. {s.name}</option>)}</select></label>
            <label className="text-xs font-black text-emerald-100/70">من الآية رقم<select value={fromAyah} onChange={(e) => { const v = Number(e.target.value); setFromAyah(v); if (v > toAyah) setToAyah(v); }} className="mt-1 w-full rounded-2xl border border-emerald-200/20 bg-[#0a2e21] px-3 py-3 font-black text-white">{Array.from({ length: surah.numberOfAyahs }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <label className="text-xs font-black text-emerald-100/70">إلى الآية رقم<select value={toAyah} onChange={(e) => setToAyah(Math.max(fromAyah, Number(e.target.value)))} className="mt-1 w-full rounded-2xl border border-emerald-200/20 bg-[#0a2e21] px-3 py-3 font-black text-white">{Array.from({ length: surah.numberOfAyahs }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          </div>
        </section>

        <section className="relative mt-5 overflow-hidden rounded-[2rem] border-2 border-amber-300/60 bg-gradient-to-b from-[#0b3d2a] via-[#06231a] to-[#03130d] p-6 text-center shadow-[0_25px_70px_rgba(0,0,0,.55)]" style={customUrl ? { backgroundImage: `linear-gradient(rgba(4,26,18,.72),rgba(4,26,18,.86)),url(${customUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
          <div className="pointer-events-none absolute inset-3 rounded-[1.7rem] border border-amber-200/25" />
          <p className="relative text-sm font-black tracking-wide text-amber-200">سورة {surah.name} ﴿{fromAyah}{toAyah > fromAyah ? `–${toAyah}` : ''}﴾</p>
          <div className="relative mx-auto my-4 h-px w-40 bg-gradient-to-l from-transparent via-amber-300 to-transparent" />
          <p className="relative min-h-32 text-3xl font-bold leading-[2.2] text-[#fff7dd] drop-shadow-[0_2px_12px_rgba(0,0,0,.65)] sm:text-4xl" style={{ fontFamily: SHAMARLI_FONT_FAMILY }}>{loadingAyahs ? 'جارٍ تحميل الآيات…' : (previewText || 'اختر آية لعرضها هنا بخط الشمرلي')}</p>
          <div className="relative mt-6 flex items-center justify-center gap-2 border-t border-amber-200/20 pt-4">
            <img src={OFFICIAL_APP_LOGO_URL} alt="" className="h-9 w-9 rounded-full border border-amber-300/60 object-cover" />
            <span className="font-black text-amber-100">تطبيق ترجمان القرآن</span>
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-amber-300/25 bg-white/[0.04] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-black text-amber-100"><Palette className="h-5 w-5 text-amber-300" /> سمة جاهزة</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{themeOptions.map((t: any) => (
            <button key={t.id} onClick={() => { setThemeId(t.id); setCustomUrl(null); setCustomName(''); }} className={`rounded-2xl border-2 p-2 text-xs font-black text-white ${themeId === t.id && !customUrl ? 'border-amber-300 ring-2 ring-amber-300/30' : 'border-white/10'}`} style={{ background: `linear-gradient(135deg, ${t.swatches?.[0] || '#065f46'}, ${t.swatches?.[1] || '#b45309'})` || 'linear-gradient(135deg,#065f46,#b45309)' }}><span className="block rounded-xl bg-black/35 px-1 py-2">{t.shortName || t.name || t.id}</span></button>))}</div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <button onClick={() => fileRef.current?.click()} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300/60 bg-[#0a2e21] px-4 py-3 font-black text-amber-100"><ImagePlus className="h-5 w-5" /> اختيار سمة من الملفات{customName ? ` — ${customName}` : ''}</button>
          {customUrl && <button onClick={() => { setCustomUrl(null); setCustomName(''); }} className="mt-2 w-full text-sm font-bold text-emerald-100/70">إزالة سمة الملفات والعودة للسمة الجاهزة</button>}
        </section>

        <section className="mt-5 rounded-3xl border border-amber-300/25 bg-white/[0.04] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-black text-amber-100"><Mic className="h-5 w-5 text-amber-300" /> اختيار قارئ للآية</h3>
          <select value={reciterId} onChange={(e) => setReciterId(e.target.value)} className="w-full rounded-2xl border border-emerald-200/20 bg-[#0a2e21] px-4 py-3 font-black text-white">{RECITERS_LIST.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
          <p className="mt-3 flex items-start gap-2 text-sm font-bold leading-6 text-emerald-100/75"><Sparkles className="mt-1 h-4 w-4 shrink-0 text-amber-300" /> يُولَّد الفيديو عمودياً بجودة ممتازة 1080×1920 للتواصل الاجتماعي، وتكون الكلمة المنطوقة ساطعة والتي لم تُنطق بعد خافتة، مع ختم «تطبيق ترجمان القرآن» وشعاره.</p>
        </section>

        <button onClick={() => setShowGenerator(true)} disabled={!selectedAyahs.length} className="mt-5 flex w-full items-center justify-center gap-2 rounded-3xl border-2 border-amber-300 bg-gradient-to-l from-emerald-600 to-emerald-800 px-6 py-4 text-lg font-black text-white shadow-2xl disabled:opacity-50"><Share2 className="h-6 w-6" /> توليد الفيديو ومشاركته</button>
        <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs font-bold text-emerald-100/60"><BookOpen className="h-4 w-4" /> {surah.name} من {fromAyah} إلى {toAyah} بصوت {reciter?.name}</p>
      </div>
      {showGenerator && reciter && (
        <AyahImageCardModal isOpen={showGenerator} onClose={() => setShowGenerator(false)} surahNumber={surahNumber} surahName={surah.name} ayahNumber={fromAyah} endAyahNumber={toAyah} ayahText={selectedAyahs[0]?.text || ''} ayahsList={ayahs} selectedReciter={reciter} initialReciterFolder={reciter.everyAyahFolder} initialThemeId={themeId} customBackgroundUrl={customUrl} studioTitle="مستودع التصميم — فيديو الآية" onToast={onToast} />
      )}
    </div>
  );
};
