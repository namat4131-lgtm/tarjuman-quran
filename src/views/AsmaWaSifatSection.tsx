import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowRight,
  Search,
  Copy,
  Check,
  Bookmark,
  BookOpen,
  Settings2,
  X,
  FileText,
  Scale,
  Users,
  ShieldCheck
} from 'lucide-react';
import { Theme } from '../types';
import {
  ASMA_CARD_PALETTE,
  AsmaEntry,
  AsmaSectionId,
  MAIN_SECTION_CARDS,
  ScholarProfile,
  ShubhahEntry,
  normalizeAsmaArabic
} from '../data/asmaWaSifatTypes';
import {
  ALLAH_NAMES_GROUP_LABELS,
  ASMA_ALLAH_NAMES_DATA
} from '../data/asmaWaSifatNames';
import {
  ASMA_DHATIYYAH_DATA,
  ASMA_FILIYYAH_DATA,
  ASMA_KHABARIYYAH_DATA,
  ASMA_NAFIY_DATA
} from '../data/asmaWaSifatAttributes';
import {
  ASMA_RULES_DATA,
  ASMA_SHUBUHAT_DATA,
  SCHOLARS_14_DATA
} from '../data/asmaWaSifatScholars';
import { AsmaWaSifatAdminPanel } from './AsmaWaSifatAdminPanel';
import { Language, getLanguageDir, isRtlLanguage } from '../utils/i18n';
import {
  ASMA_I18N,
  SECTION_LOCALIZATION,
  formatAsmaNumber
} from '../utils/asmaI18n';

interface AsmaWaSifatSectionProps {
  theme: Theme;
  language?: Language;
}

const FAVORITES_STORAGE_KEY = 'tarjuman_asma_sifat_favorites_v1';
const CUSTOM_ENTRIES_STORAGE_KEY = 'tarjuman_asma_sifat_entries_overrides_v1';
const CUSTOM_SCHOLARS_STORAGE_KEY = 'tarjuman_asma_sifat_scholars_overrides_v1';

// زخرفة هندسية إسلامية خفيفة خالية تماماً من أي أشكال نجمية
const SubtleGeometricArch: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 120 120"
    className="pointer-events-none select-none absolute -left-4 -bottom-4 w-28 h-28 opacity-[0.09] text-white"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M20 110 V52 C20 26 42 12 60 12 C78 12 100 26 100 52 V110" />
    <path d="M34 110 V56 C34 36 48 25 60 25 C72 25 86 36 86 56 V110" />
    <circle cx="60" cy="56" r="14" />
  </svg>
);

export const AsmaWaSifatSection: React.FC<AsmaWaSifatSectionProps> = ({
  theme,
  language = 'ar'
}) => {
  const isDark = theme === 'dark';
  const isRtl = isRtlLanguage(language);
  const dir = getLanguageDir(language);
  const t = ASMA_I18N[language] || ASMA_I18N.ar;

  // Navigation state
  const [activeSection, setActiveSection] = useState<AsmaSectionId | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [selectedScholarId, setSelectedScholarId] = useState<string | null>(null);
  const [selectedShubhahId, setSelectedShubhahId] = useState<string | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showSourcesDrawer, setShowSourcesDrawer] = useState(false);

  // Search & Sub-filters
  const [globalSearch, setGlobalSearch] = useState('');
  const [sectionSearch, setSectionSearch] = useState('');
  const [namesGroupFilter, setNamesGroupFilter] = useState('الكل');
  const [ithbatOriginFilter, setIthbatOriginFilter] = useState<
    'all' | 'quran-and-sunnah' | 'quran-only' | 'sunnah-only'
  >('all');
  const [ithbatClassFilter, setIthbatClassFilter] = useState<
    'all' | 'dhatiyyah' | 'filiyyah' | 'khabariyyah'
  >('all');

  // Toast copy feedback
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  // Persistent Favorites
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Persistent Admin Entry Overrides & Additions
  const [entryOverrides, setEntryOverrides] = useState<Record<string, AsmaEntry>>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_ENTRIES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Persistent Scholar Additions (quotes & books)
  const [scholarExtras, setScholarExtras] = useState<
    Record<
      string,
      {
        quotes: ScholarProfile['documentedQuotes'];
        books: ScholarProfile['keyBooks'];
      }
    >
  >(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SCHOLARS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_ENTRIES_STORAGE_KEY, JSON.stringify(entryOverrides));
    } catch {
      // ignore storage quota errors
    }
  }, [entryOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SCHOLARS_STORAGE_KEY, JSON.stringify(scholarExtras));
    } catch {
      // ignore storage quota errors
    }
  }, [scholarExtras]);

  // Base static entries combined with supervisor edits/additions
  const allEntries = useMemo<AsmaEntry[]>(() => {
    const base: AsmaEntry[] = [
      ...ASMA_ALLAH_NAMES_DATA,
      ...ASMA_DHATIYYAH_DATA,
      ...ASMA_FILIYYAH_DATA,
      ...ASMA_KHABARIYYAH_DATA,
      ...ASMA_NAFIY_DATA,
      ...ASMA_RULES_DATA
    ];
    const map = new Map<string, AsmaEntry>();
    base.forEach((item) => map.set(item.id, item));
    Object.values(entryOverrides).forEach((override) => {
      map.set(override.id, override);
    });
    return Array.from(map.values());
  }, [entryOverrides]);

  // Published entries only (strict gate: never display incomplete/unverified items publicly)
  const publishedEntries = useMemo(
    () =>
      allEntries.filter(
        (item) => item.status === 'published' && item.hadithVerified && item.copyrightVerified
      ),
    [allEntries]
  );

  // Merged 14 Scholars with admin additions
  const scholarsList = useMemo<ScholarProfile[]>(() => {
    return SCHOLARS_14_DATA.map((sc) => {
      const extra = scholarExtras[sc.id];
      if (!extra) return sc;
      return {
        ...sc,
        keyBooks: [...sc.keyBooks, ...extra.books],
        documentedQuotes: [...sc.documentedQuotes, ...extra.quotes]
      };
    });
  }, [scholarExtras]);

  const publishedShubuhat = useMemo(
    () =>
      ASMA_SHUBUHAT_DATA.filter(
        (s) => s.status === 'published' && s.hadithVerified && s.copyrightVerified
      ),
    []
  );

  // Dynamic section counts for the 9 Main Cards
  const sectionCounts = useMemo<Record<AsmaSectionId, number>>(() => {
    const names = publishedEntries.filter((e) => e.section === 'names').length;
    const dhat = publishedEntries.filter((e) => e.section === 'dhatiyyah').length;
    const fil = publishedEntries.filter((e) => e.section === 'filiyyah').length;
    const khab = publishedEntries.filter((e) => e.section === 'khabariyyah').length;
    const nafiy = publishedEntries.filter((e) => e.section === 'nafiy').length;
    const rules = publishedEntries.filter((e) => e.section === 'rules').length;
    return {
      names,
      dhatiyyah: dhat,
      filiyyah: fil,
      khabariyyah: khab,
      ithbat: dhat + fil + khab,
      nafiy,
      rules,
      scholars: scholarsList.length,
      shubuhat: publishedShubuhat.length
    };
  }, [publishedEntries, scholarsList.length, publishedShubuhat.length]);

  const triggerCopied = (label: string) => {
    setCopiedNotice(label);
    window.setTimeout(() => {
      setCopiedNotice((prev) => (prev === label ? null : prev));
    }, 2400);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      triggerCopied(label);
    } catch {
      triggerCopied('تعذر النسخ التلقائي — يمكنك التحديد والنسخ يدوياً');
    }
  };

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveEntry = (entry: AsmaEntry) => {
    setEntryOverrides((prev) => ({ ...prev, [entry.id]: entry }));
  };

  const handleDeleteCustomEntry = (id: string) => {
    setEntryOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddScholarQuote = (
    scholarId: string,
    payload: {
      topic: string;
      quoteText: string;
      bookTitle: string;
      citationDetails: string;
    }
  ) => {
    setScholarExtras((prev) => {
      const current = prev[scholarId] ?? { quotes: [], books: [] };
      return {
        ...prev,
        [scholarId]: {
          ...current,
          quotes: [
            ...current.quotes,
            {
              id: `custom-q-${Date.now()}`,
              ...payload
            }
          ]
        }
      };
    });
  };

  const handleAddScholarBook = (
    scholarId: string,
    payload: {
      title: string;
      focus: string;
      editionInfo: string;
      licensingNote: string;
    }
  ) => {
    setScholarExtras((prev) => {
      const current = prev[scholarId] ?? { quotes: [], books: [] };
      return {
        ...prev,
        [scholarId]: {
          ...current,
          books: [...current.books, payload]
        }
      };
    });
  };

  // Global search results on main view
  const globalSearchResults = useMemo(() => {
    const norm = normalizeAsmaArabic(globalSearch);
    if (!norm) return null;
    const matchedEntries = publishedEntries.filter((e) => {
      const hay = normalizeAsmaArabic(
        `${e.title} ${e.categoryLabel} ${e.shariahMeaning} ${e.linguisticMeaning ?? ''} ${e.quranEvidence.map((q) => q.text).join(' ')} ${e.scholarExplanations.map((s) => `${s.scholarName} ${s.text}`).join(' ')}`
      );
      return hay.includes(norm);
    });
    const matchedScholars = scholarsList.filter((sc) => {
      const hay = normalizeAsmaArabic(
        `${sc.fullName} ${sc.shortName} ${sc.fields} ${sc.keyBooks.map((b) => b.title).join(' ')} ${sc.documentedQuotes.map((q) => q.quoteText).join(' ')}`
      );
      return hay.includes(norm);
    });
    const matchedShubuhat = publishedShubuhat.filter((sh) => {
      const hay = normalizeAsmaArabic(
        `${sh.title} ${sh.shubhahStatement} ${sh.scholarlyResponse}`
      );
      return hay.includes(norm);
    });
    return { matchedEntries, matchedScholars, matchedShubuhat };
  }, [globalSearch, publishedEntries, scholarsList, publishedShubuhat]);

  const selectedEntry = useMemo(
    () => publishedEntries.find((e) => e.id === selectedEntryId) ?? null,
    [publishedEntries, selectedEntryId]
  );

  const selectedScholar = useMemo(
    () => scholarsList.find((s) => s.id === selectedScholarId) ?? null,
    [scholarsList, selectedScholarId]
  );

  const selectedShubhah = useMemo(
    () => publishedShubuhat.find((s) => s.id === selectedShubhahId) ?? null,
    [publishedShubuhat, selectedShubhahId]
  );

  // Entries for current active section
  const activeSectionEntries = useMemo(() => {
    if (!activeSection || activeSection === 'scholars' || activeSection === 'shubuhat') {
      return [];
    }
    let list: AsmaEntry[] = [];
    if (activeSection === 'ithbat') {
      list = publishedEntries.filter(
        (e) =>
          e.section === 'dhatiyyah' ||
          e.section === 'filiyyah' ||
          e.section === 'khabariyyah'
      );
      if (ithbatOriginFilter !== 'all') {
        list = list.filter((e) => e.evidenceOrigin === ithbatOriginFilter);
      }
      if (ithbatClassFilter !== 'all') {
        list = list.filter((e) => e.section === ithbatClassFilter);
      }
    } else {
      list = publishedEntries.filter((e) => e.section === activeSection);
    }

    if (activeSection === 'names' && namesGroupFilter !== 'الكل') {
      list = list.filter((e) => e.categoryLabel === namesGroupFilter);
    }

    if (showFavoritesOnly) {
      list = list.filter((e) => favoriteIds.includes(e.id));
    }

    const norm = normalizeAsmaArabic(sectionSearch);
    if (norm) {
      list = list.filter((e) =>
        normalizeAsmaArabic(
          `${e.title} ${e.categoryLabel} ${e.shariahMeaning} ${e.quranEvidence.map((q) => q.text).join(' ')}`
        ).includes(norm)
      );
    }
    return list;
  }, [
    activeSection,
    publishedEntries,
    ithbatOriginFilter,
    ithbatClassFilter,
    namesGroupFilter,
    showFavoritesOnly,
    favoriteIds,
    sectionSearch
  ]);

  const panelSurface = isDark
    ? 'bg-[#191714] border-white/10 text-stone-100'
    : 'bg-white border-stone-200 text-stone-900';

  const subtleSurface = isDark
    ? 'bg-[#211e1a] border-white/10 text-stone-200'
    : 'bg-[#f8f6f1] border-stone-200/90 text-stone-800';

  // =========================================================================
  // 1. لوحة إدارة المحتوى للمشرف
  // =========================================================================
  if (showAdminPanel) {
    return (
      <AsmaWaSifatAdminPanel
        theme={theme}
        language={language}
        allEntries={allEntries}
        scholars={scholarsList}
        onSaveEntry={handleSaveEntry}
        onDeleteCustomEntry={handleDeleteCustomEntry}
        onAddScholarQuote={handleAddScholarQuote}
        onAddScholarBook={handleAddScholarBook}
        onClose={() => setShowAdminPanel(false)}
      />
    );
  }

  // =========================================================================
  // 2. صفحة تفاصيل الاسم أو الصفة أو القاعدة (بالترتيب الثماني المطلوب)
  // =========================================================================
  if (selectedEntry) {
    const isFav = favoriteIds.includes(selectedEntry.id);
    const fullCopyText = [
      `【 ${selectedEntry.title} 】`,
      selectedEntry.linguisticMeaning
        ? `المعنى اللغوي: ${selectedEntry.linguisticMeaning}`
        : '',
      `المعنى الشرعي: ${selectedEntry.shariahMeaning}`,
      selectedEntry.perfectionAttributes
        ? `ما يتضمنه من صفات الكمال: ${selectedEntry.perfectionAttributes}`
        : '',
      selectedEntry.negationImpliesPerfection
        ? `كمال الضد المتضمَّن في النفي: ${selectedEntry.negationImpliesPerfection}`
        : '',
      selectedEntry.quranEvidence.length > 0
        ? `الدليل من القرآن الكريم:\n${selectedEntry.quranEvidence
            .map((q) => `${q.text} [${q.surah}: ${q.ayahNumber}]`)
            .join('\n')}`
        : '',
      selectedEntry.sunnahEvidence && selectedEntry.sunnahEvidence.length > 0
        ? `الدليل من السنة النبوية الصحيحة:\n${selectedEntry.sunnahEvidence
            .map((s) => `${s.text} (${s.takhrij} — ${s.grade})`)
            .join('\n')}`
        : '',
      `شرح العلماء المحققين:\n${selectedEntry.scholarExplanations
        .map((c) => `- ${c.scholarName} (${c.bookTitle}): ${c.text}`)
        .join('\n')}`,
      `الفوائد الإيمانية والتربوية:\n${selectedEntry.faithBenefits
        .map((b) => `- ${b}`)
        .join('\n')}`
    ]
      .filter(Boolean)
      .join('\n\n');

    const evidenceCopyText = [
      `أدلة «${selectedEntry.title}»:`,
      ...selectedEntry.quranEvidence.map((q) => `${q.text} [${q.surah}: ${q.ayahNumber}]`),
      ...(selectedEntry.sunnahEvidence ?? []).map(
        (s) => `${s.text} [${s.takhrij} — ${s.grade}]`
      )
    ].join('\n');

    return (
      <div className="space-y-4" dir={dir}>
        {/* Colored Header Card */}
        <div
          style={{ backgroundColor: selectedEntry.cardColor }}
          className="relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white shadow-sm"
        >
          <SubtleGeometricArch />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-white/80 font-medium">
                {selectedEntry.categoryLabel} · {language === 'en' ? 'Ahl us-Sunnah methodology' : language === 'tr' ? 'Ehl-i Sünnet metoduna uygun' : language === 'ku' ? 'بەپێی ڕێبازی ئەهلی سوننە' : 'موثقة وفق منهج أهل السنة والجماعة'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1.5 leading-snug">
                {selectedEntry.title}
              </h2>
              {selectedEntry.subtitle &&
                selectedEntry.subtitle !== selectedEntry.categoryLabel && (
                  <p className="text-xs sm:text-sm text-white/85 mt-1.5 max-w-2xl leading-relaxed">
                    {selectedEntry.subtitle}
                  </p>
                )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedEntryId(null);
                setShowSourcesDrawer(false);
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
              <span>{t.backToList}</span>
            </button>
          </div>
        </div>

        {/* 5 Explicit Action Buttons */}
        <div className={`rounded-2xl border p-3 flex flex-wrap items-center gap-2 ${panelSurface}`}>
          <button
            type="button"
            onClick={() => copyToClipboard(fullCopyText, t.copyFullSuccess)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-800'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.copyText}</span>
          </button>

          <button
            type="button"
            onClick={() => copyToClipboard(evidenceCopyText, t.copyEvidenceSuccess)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t.copyEvidence}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSourcesDrawer((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              showSourcesDrawer
                ? 'bg-[#1C3D7A] text-white border-[#1C3D7A]'
                : isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.sourcesDoc}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(selectedEntry.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              isFav
                ? 'bg-[#06684E] text-white border-[#06684E]'
                : isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-800'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
            <span>{isFav ? t.inFavorites : t.addToFavorites}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedEntryId(null);
              setShowSourcesDrawer(false);
            }}
            className={`ms-auto px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              isDark
                ? 'border-white/15 hover:bg-white/10 text-stone-300'
                : 'border-stone-300 hover:bg-stone-100 text-stone-700'
            }`}
          >
            <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? '' : 'rotate-180'}`} />
            <span>{t.backToList}</span>
          </button>
        </div>

        {copiedNotice && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs font-bold flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{copiedNotice}</span>
          </div>
        )}

        {/* Collapsible Source & Licensing Verification Drawer */}
        {showSourcesDrawer && (
          <div className={`rounded-2xl border p-4 space-y-2.5 ${subtleSurface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">توثيق المصادر والطبعات وحقوق النشر</h3>
              <button
                type="button"
                onClick={() => setShowSourcesDrawer(false)}
                className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {selectedEntry.sources.map((src, i) => (
              <div
                key={i}
                className="text-xs leading-relaxed pt-2 border-t border-stone-200/70 dark:border-white/10"
              >
                <div className="font-extrabold">
                  {src.bookTitle} — {src.author}
                </div>
                <div className="opacity-80 mt-0.5">بيانات المرجع والطبعة: {src.editionInfo}</div>
                <div className="opacity-75 mt-0.5">حالة الحقوق والترخيص: {src.licensingNote}</div>
              </div>
            ))}
          </div>
        )}

        {/* Structured 8-Step Scholarly Content Body */}
        <div className={`rounded-3xl border p-5 sm:p-6 space-y-6 ${panelSurface}`}>
          {/* 1 & 2. المعنى اللغوي */}
          {selectedEntry.linguisticMeaning && (
            <section className="space-y-1.5">
              <h3 className="text-sm font-extrabold opacity-75">المعنى اللغوي</h3>
              <p className="text-sm sm:text-base leading-loose">
                {selectedEntry.linguisticMeaning}
              </p>
            </section>
          )}

          {/* 3. المعنى الشرعي كما قرره أهل العلم */}
          <section className="space-y-2 pt-4 border-t border-stone-200/70 dark:border-white/10 first:border-t-0 first:pt-0">
            <h3 className="text-sm font-extrabold opacity-75">
              المعنى الشرعي كما قرره أهل العلم
            </h3>
            <p className="text-sm sm:text-base leading-loose">{selectedEntry.shariahMeaning}</p>

            {selectedEntry.perfectionAttributes && (
              <div className={`mt-3 rounded-2xl border p-4 text-sm leading-relaxed ${subtleSurface}`}>
                <span className="font-extrabold">ما يتضمنه من صفات الكمال: </span>
                <span>{selectedEntry.perfectionAttributes}</span>
              </div>
            )}

            {selectedEntry.negationImpliesPerfection && (
              <div className={`mt-3 rounded-2xl border p-4 text-sm leading-relaxed ${subtleSurface}`}>
                <span className="font-extrabold">إثبات كمال الضد المتضمَّن في النفي: </span>
                <span>{selectedEntry.negationImpliesPerfection}</span>
              </div>
            )}

            {selectedEntry.scholarlyNoteOnIkhtilaf && (
              <div
                className={`mt-3 rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${
                  isDark
                    ? 'bg-amber-950/30 border-amber-700/40 text-amber-100'
                    : 'bg-amber-50 border-amber-300/80 text-amber-950'
                }`}
              >
                {selectedEntry.scholarlyNoteOnIkhtilaf}
              </div>
            )}
          </section>

          {/* 4. الدليل من القرآن الكريم */}
          {selectedEntry.quranEvidence.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
              <h3 className="text-sm font-extrabold opacity-75">
                الدليل من القرآن الكريم (نص شرعي)
              </h3>
              <div className="space-y-3">
                {selectedEntry.quranEvidence.map((q, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-4 sm:p-5 ${subtleSurface}`}
                  >
                    <p className="text-lg sm:text-xl font-bold leading-loose text-right">
                      {q.text}
                    </p>
                    <div className="text-xs mt-2 opacity-75 font-semibold">
                      {q.surah} · آية {q.ayahNumber}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. الدليل من السنة النبوية الصحيحة */}
          {selectedEntry.sunnahEvidence && selectedEntry.sunnahEvidence.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
              <h3 className="text-sm font-extrabold opacity-75">
                الدليل من السنة النبوية (نص شرعي ثابت)
              </h3>
              <div className="space-y-3">
                {selectedEntry.sunnahEvidence.map((s, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-4 sm:p-5 ${subtleSurface}`}
                  >
                    <p className="text-sm sm:text-base font-semibold leading-loose">
                      {s.text}
                    </p>
                    <div className="text-xs mt-2.5 opacity-80 flex flex-wrap gap-2">
                      <span>التخريج: {s.takhrij}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold">الدرجة: {s.grade}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. شرح العلماء المحققين */}
          {selectedEntry.scholarExplanations.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
              <h3 className="text-sm font-extrabold opacity-75">شرح العلماء المحققين</h3>
              <div className="space-y-3">
                {selectedEntry.scholarExplanations.map((sc, idx) => (
                  <div key={idx} className={`rounded-2xl border p-4 sm:p-5 ${subtleSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="font-extrabold text-sm">
                        {sc.scholarName}
                        <span className="font-normal opacity-75"> · {sc.bookTitle}</span>
                      </div>
                      <span className="text-xs opacity-75">
                        {sc.type === 'documented-quote'
                          ? 'نقل نصي موثق'
                          : 'شرح تعليمي موجز مستفاد من كلام العالم'}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base leading-loose">{sc.text}</p>
                    <div className="text-xs opacity-70 mt-2">الموضع والمرجع: {sc.referenceDetails}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 7. الفوائد الإيمانية والتربوية */}
          {selectedEntry.faithBenefits.length > 0 && (
            <section className="space-y-2.5 pt-4 border-t border-stone-200/70 dark:border-white/10">
              <h3 className="text-sm font-extrabold opacity-75">
                الفوائد الإيمانية والتربوية وآثار الإيمان في حياة المسلم
              </h3>
              <ul className="space-y-2 pr-5 list-disc text-sm sm:text-base leading-relaxed">
                {selectedEntry.faithBenefits.map((benefit, idx) => (
                  <li key={idx}>{benefit}</li>
                ))}
              </ul>
            </section>
          )}

          {/* 8. المراجع والمصادر الأصلية */}
          <section className="space-y-2.5 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">المراجع والمصادر الأصلية</h3>
            <div className="space-y-2">
              {selectedEntry.sources.map((src, idx) => (
                <div key={idx} className="text-xs sm:text-sm leading-relaxed">
                  <span className="font-extrabold">{src.bookTitle}</span>
                  <span> — {src.author}</span>
                  <span className="opacity-75"> · {src.editionInfo}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. صفحة بطاقة العالم المستقلة (بدون صورة شخصية — مؤلفاته ونقوله الموثقة)
  // =========================================================================
  if (selectedScholar) {
    return (
      <div className="space-y-4" dir={dir}>
        <div
          style={{ backgroundColor: selectedScholar.cardColor }}
          className="relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white shadow-sm"
        >
          <SubtleGeometricArch />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-white/80">
                {language === 'en' ? `Ahl us-Sunnah Imams · ${formatAsmaNumber(selectedScholar.deathHijri, 'en')}` : language === 'tr' ? `Ehl-i Sünnet İmamları · ${formatAsmaNumber(selectedScholar.deathHijri, 'tr')}` : language === 'ku' ? `پێشەوایانی ئەهلی سوننە · ${selectedScholar.deathHijri}` : `أئمة وعلماء أهل السنة والجماعة · ${selectedScholar.deathHijri}`}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                {selectedScholar.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-1.5">
                {selectedScholar.fields}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedScholarId(null)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
              <span>{t.backToScholars}</span>
            </button>
          </div>
        </div>

        <div className={`rounded-3xl border p-5 sm:p-6 space-y-6 ${panelSurface}`}>
          <section className="space-y-2">
            <h3 className="text-sm font-extrabold opacity-75">
              منهجه العلمي في باب الأسماء والصفات
            </h3>
            <p className="text-sm sm:text-base leading-loose">
              {selectedScholar.methodologySummary}
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">
              مؤلفاته ذات الصلة بباب الأسماء والصفات ({selectedScholar.keyBooks.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedScholar.keyBooks.map((book, idx) => (
                <div key={idx} className={`rounded-2xl border p-4 space-y-1.5 ${subtleSurface}`}>
                  <div className="font-extrabold text-sm sm:text-base">{book.title}</div>
                  <p className="text-xs sm:text-sm opacity-85 leading-relaxed">{book.focus}</p>
                  <div className="text-xs opacity-70 pt-1">
                    الطبعة والناشر: {book.editionInfo}
                  </div>
                  <div className="text-[11px] opacity-65">التوثيق: {book.licensingNote}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">
              النقول الموثقة من كتبه ({selectedScholar.documentedQuotes.length})
            </h3>
            <div className="space-y-3">
              {selectedScholar.documentedQuotes.map((q) => (
                <div key={q.id} className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 ${subtleSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-extrabold text-sm">{q.topic}</h4>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          `${selectedScholar.shortName} — ${q.topic}:\n«${q.quoteText}»\nالمصدر: ${q.bookTitle} (${q.citationDetails})`,
                          'تم نسخ القول الموثق مع مصدره'
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer ${
                        isDark
                          ? 'border-white/15 bg-white/5 hover:bg-white/10'
                          : 'border-stone-300 bg-white hover:bg-stone-100'
                      }`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ القول</span>
                    </button>
                  </div>
                  <p className="text-sm sm:text-base leading-loose font-medium">
                    «{q.quoteText}»
                  </p>
                  <div className="text-xs opacity-75">
                    المصدر: <strong>{q.bookTitle}</strong> · {q.citationDetails}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {copiedNotice && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs font-bold flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{copiedNotice}</span>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4. صفحة الرد العلمي على الشبهة
  // =========================================================================
  if (selectedShubhah) {
    const isFav = favoriteIds.includes(selectedShubhah.id);
    const fullShubhahCopy = [
      selectedShubhah.title,
      `صياغة الشبهة: ${selectedShubhah.shubhahStatement}`,
      `الأدلة من القرآن:\n${selectedShubhah.quranRefutation
        .map((q) => `${q.text} [${q.surah}: ${q.ayahNumber}]`)
        .join('\n')}`,
      `الجواب العلمي المحرر:\n${selectedShubhah.scholarlyResponse}`
    ].join('\n\n');

    return (
      <div className="space-y-4" dir={dir}>
        <div
          style={{ backgroundColor: selectedShubhah.cardColor }}
          className="relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white shadow-sm"
        >
          <SubtleGeometricArch />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-white/80">
                {language === 'en' ? `Scholarly Refutation · ${selectedShubhah.categoryLabel}` : language === 'tr' ? `Şüphelere İlmî Reddiye · ${selectedShubhah.categoryLabel}` : language === 'ku' ? `وەڵامی زانستی بۆ گومانەکان · ${selectedShubhah.categoryLabel}` : `الرد العلمي الرصين على الشبهات · ${selectedShubhah.categoryLabel}`}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-1.5 leading-snug">
                {selectedShubhah.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedShubhahId(null)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
              <span>{t.backToShubuhat}</span>
            </button>
          </div>
        </div>

        <div className={`rounded-2xl border p-3 flex flex-wrap items-center gap-2 ${panelSurface}`}>
          <button
            type="button"
            onClick={() => copyToClipboard(fullShubhahCopy, 'تم نسخ الجواب العلمي بنجاح')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
              isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>نسخ الجواب</span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(selectedShubhah.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
              isFav
                ? 'bg-[#06684E] text-white border-[#06684E]'
                : isDark
                ? 'border-white/15 bg-white/5 hover:bg-white/10'
                : 'border-stone-200 bg-stone-100 hover:bg-stone-200'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
            <span>{isFav ? 'محفوظ في المفضلة' : 'إضافة إلى المفضلة'}</span>
          </button>
        </div>

        {copiedNotice && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs font-bold flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{copiedNotice}</span>
          </div>
        )}

        <div className={`rounded-3xl border p-5 sm:p-6 space-y-6 ${panelSurface}`}>
          <section className="space-y-2">
            <h3 className="text-sm font-extrabold opacity-75">عرض الشبهة أو المسألة بوضوح</h3>
            <p className={`rounded-2xl border p-4 text-sm sm:text-base leading-loose ${subtleSurface}`}>
              {selectedShubhah.shubhahStatement}
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">الأدلة من الكتاب والسنة</h3>
            <div className="space-y-3">
              {selectedShubhah.quranRefutation.map((q, idx) => (
                <div key={idx} className={`rounded-2xl border p-4 ${subtleSurface}`}>
                  <p className="text-base sm:text-lg font-bold leading-loose">{q.text}</p>
                  <div className="text-xs opacity-75 mt-1.5">
                    {q.surah} · آية {q.ayahNumber}
                  </div>
                </div>
              ))}
              {selectedShubhah.sunnahRefutation?.map((s, idx) => (
                <div key={idx} className={`rounded-2xl border p-4 ${subtleSurface}`}>
                  <p className="text-sm sm:text-base font-semibold leading-loose">{s.text}</p>
                  <div className="text-xs opacity-75 mt-1.5">
                    {s.takhrij} · {s.grade}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">
              الجواب العلمي المحرر (وفق منهج أهل السنة والجماعة)
            </h3>
            <p className="text-sm sm:text-base leading-loose">
              {selectedShubhah.scholarlyResponse}
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">نقول وشروح العلماء المحققين</h3>
            {selectedShubhah.scholarQuotes.map((sc, idx) => (
              <div key={idx} className={`rounded-2xl border p-4 ${subtleSurface}`}>
                <div className="text-sm font-extrabold mb-1">
                  {sc.scholarName} · <span className="font-normal opacity-80">{sc.bookTitle}</span>
                </div>
                <p className="text-sm leading-loose">{sc.text}</p>
                <div className="text-xs opacity-70 mt-1.5">{sc.referenceDetails}</div>
              </div>
            ))}
          </section>

          <section className="space-y-2 pt-4 border-t border-stone-200/70 dark:border-white/10">
            <h3 className="text-sm font-extrabold opacity-75">الخلاصة العلمية</h3>
            <ul className="list-disc pr-5 space-y-1.5 text-sm leading-relaxed">
              {selectedShubhah.keyTakeaways.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. الصفحات الداخلية لكل بطاقة من البطاقات الرئيسية الـ 9
  // =========================================================================
  if (activeSection) {
    const sectionMeta = MAIN_SECTION_CARDS.find((c) => c.id === activeSection)!;

    return (
      <div className="space-y-4" dir={dir}>
        {/* Section Banner */}
        <div
          style={{ backgroundColor: sectionMeta.cardColor }}
          className="relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white shadow-sm"
        >
          <SubtleGeometricArch />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-white/80">
                {t.heroTitle} · {language === 'en' ? `Section ${formatAsmaNumber(sectionMeta.numberLabel, 'en')}` : language === 'tr' ? `${formatAsmaNumber(sectionMeta.numberLabel, 'tr')}. Bölüm` : language === 'ku' ? `بەشی ${sectionMeta.numberLabel}` : `القسم ${sectionMeta.numberLabel}`}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                {SECTION_LOCALIZATION[sectionMeta.id]?.[language]?.title || sectionMeta.title}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-1.5 max-w-2xl leading-relaxed">
                {SECTION_LOCALIZATION[sectionMeta.id]?.[language]?.shortDesc || sectionMeta.shortDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveSection(null);
                setSectionSearch('');
                setShowFavoritesOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
              <span>{t.backToOverview}</span>
            </button>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <div className={`rounded-2xl border p-4 space-y-3 ${panelSurface}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute right-3.5 top-3.5 opacity-50" />
              <input
                type="text"
                value={sectionSearch}
                onChange={(e) => setSectionSearch(e.target.value)}
                placeholder={`ابحث داخل ${sectionMeta.title}...`}
                className={`w-full rounded-xl border pr-10 pl-3.5 py-2.5 text-sm focus:outline-none ${
                  isDark
                    ? 'border-white/15 bg-black/35 text-stone-100 placeholder:text-stone-500 focus:border-emerald-500'
                    : 'border-stone-300 bg-stone-50 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
                }`}
              />
            </div>

            {activeSection !== 'scholars' && (
              <button
                type="button"
                onClick={() => setShowFavoritesOnly((v) => !v)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  showFavoritesOnly
                    ? 'bg-[#06684E] text-white border-[#06684E]'
                    : isDark
                    ? 'border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
                    : 'border-stone-300 bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-current' : ''}`} />
                <span>المفضلة</span>
              </button>
            )}
          </div>

          {/* Names Group Filter */}
          {activeSection === 'names' && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ALLAH_NAMES_GROUP_LABELS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setNamesGroupFilter(grp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    namesGroupFilter === grp
                      ? 'bg-[#06684E] text-white'
                      : isDark
                      ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          )}

          {/* Section 5: صفات الإثبات classification filters */}
          {activeSection === 'ithbat' && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'جميع مصادر الأدلة'],
                    ['quran-and-sunnah', 'ثابت بالقرآن والسنة معاً'],
                    ['quran-only', 'ثابت بالقرآن الكريم'],
                    ['sunnah-only', 'ثابت بالسنة الصحيحة']
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIthbatOriginFilter(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      ithbatOriginFilter === key
                        ? 'bg-[#0F5C73] text-white'
                        : isDark
                        ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'كل أنواع صفات الإثبات'],
                    ['dhatiyyah', 'الصفات الذاتية'],
                    ['filiyyah', 'الصفات الفعلية'],
                    ['khabariyyah', 'الصفات الخبرية']
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIthbatClassFilter(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      ithbatClassFilter === key
                        ? 'bg-[#1C3D7A] text-white'
                        : isDark
                        ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SECTION 8: 14 SCHOLARS CARDS (EXACT REFERENCE IMAGE STYLE!) */}
        {activeSection === 'scholars' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {scholarsList
              .filter((sc) => {
                const norm = normalizeAsmaArabic(sectionSearch);
                if (!norm) return true;
                return normalizeAsmaArabic(
                  `${sc.fullName} ${sc.shortName} ${sc.fields} ${sc.keyBooks.map((b) => b.title).join(' ')}`
                ).includes(norm);
              })
              .map((scholar) => (
                <button
                  key={scholar.id}
                  type="button"
                  onClick={() => setSelectedScholarId(scholar.id)}
                  style={{ backgroundColor: scholar.cardColor }}
                  className="group relative overflow-hidden rounded-[24px] p-6 text-right text-white min-h-[168px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer shadow-sm"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <h3 className="text-2xl font-extrabold leading-snug">
                      {scholar.shortName}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-2">
                      {scholar.fields}
                    </p>
                    <p className="text-[11px] text-white/70 mt-1">
                      {scholar.deathHijri} · {scholar.keyBooks.length} مؤلفات ·{' '}
                      {scholar.documentedQuotes.length} نقول موثقة
                    </p>
                  </div>
                  <div className="relative z-10 pt-4 text-xs sm:text-sm font-bold text-white/95">
                    عرض المؤلفات والمعلومات ←
                  </div>
                </button>
              ))}
          </div>
        )}

        {/* SECTION 9: SHUBUHAT CARDS */}
        {activeSection === 'shubuhat' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {publishedShubuhat
              .filter((sh) => {
                if (showFavoritesOnly && !favoriteIds.includes(sh.id)) return false;
                const norm = normalizeAsmaArabic(sectionSearch);
                if (!norm) return true;
                return normalizeAsmaArabic(
                  `${sh.title} ${sh.shubhahStatement} ${sh.scholarlyResponse}`
                ).includes(norm);
              })
              .map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setSelectedShubhahId(sh.id)}
                  style={{ backgroundColor: sh.cardColor }}
                  className="group relative overflow-hidden rounded-[24px] p-6 text-right text-white min-h-[172px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer shadow-sm"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <div className="text-[11px] text-white/75 mb-1">{sh.categoryLabel}</div>
                    <h3 className="text-lg sm:text-xl font-extrabold leading-snug">
                      {sh.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-2 line-clamp-2 leading-relaxed">
                      {sh.shubhahStatement}
                    </p>
                  </div>
                  <div className="relative z-10 pt-4 text-xs sm:text-sm font-bold text-white/95">
                    عرض المعلومات ←
                  </div>
                </button>
              ))}
          </div>
        )}

        {/* SECTIONS 1, 2, 3, 4, 5, 6, 7: COLORED RECTANGULAR CARDS */}
        {activeSection !== 'scholars' && activeSection !== 'shubuhat' && (
          <>
            <div
              className={`grid gap-4 ${
                activeSection === 'names'
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {activeSectionEntries.map((entry) => {
                const isFav = favoriteIds.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setSelectedEntryId(entry.id);
                      setShowSourcesDrawer(false);
                    }}
                    style={{ backgroundColor: entry.cardColor }}
                    className={`group relative overflow-hidden rounded-[24px] p-5 text-right text-white flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer shadow-sm ${
                      activeSection === 'names' ? 'min-h-[156px]' : 'min-h-[176px]'
                    }`}
                  >
                    <SubtleGeometricArch />
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          className={`font-extrabold leading-snug ${
                            activeSection === 'names'
                              ? 'text-xl sm:text-2xl'
                              : 'text-lg sm:text-xl'
                          }`}
                        >
                          {entry.title}
                        </h3>
                        {isFav && (
                          <Bookmark className="w-4 h-4 fill-white text-white shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-white/85 mt-2 line-clamp-2 leading-relaxed">
                        {activeSection === 'names'
                          ? entry.shariahMeaning
                          : entry.subtitle || entry.shariahMeaning}
                      </p>
                    </div>
                    <div className="relative z-10 pt-3.5 text-xs sm:text-sm font-bold text-white/95">
                      عرض المعلومات ←
                    </div>
                  </button>
                );
              })}
            </div>

            {activeSectionEntries.length === 0 && (
              <div className={`rounded-3xl border p-10 text-center text-sm opacity-75 ${panelSurface}`}>
                لا توجد بطاقات مطابقة لمعايير البحث أو التصفية الحالية.
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. الواجهة الرئيسية للموسوعة — البطاقات التسع الملونة + البحث الشامل
  // =========================================================================
  return (
    <div className="space-y-5" dir={dir}>
      {/* Main Hero & Creed Identity Header */}
      <div className={`rounded-3xl border p-5 sm:p-6 ${panelSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {t.heroTitle}
            </h2>
            <p className={`text-sm sm:text-base font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
              {t.heroAyah}
            </p>
            <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              {t.heroDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdminPanel(true)}
              data-testid="asma-open-admin"
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-2 cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                  : 'border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-800'
              }`}
            >
              <Settings2 className="w-4 h-4" />
              <span>{t.adminBtn}</span>
            </button>
          </div>
        </div>

        {/* Clean Unboxed Quantitative Metrics Strip */}
        <div
          className={`mt-4 pt-4 border-t flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums ${
            isDark ? 'border-white/10 text-stone-300' : 'border-stone-200 text-stone-600'
          }`}
        >
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(sectionCounts.names, language)}</strong>{' '}
            {t.metricNames}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(sectionCounts.ithbat, language)}</strong>{' '}
            {t.metricIthbat}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(sectionCounts.nafiy, language)}</strong>{' '}
            {t.metricNafiy}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(sectionCounts.rules, language)}</strong>{' '}
            {t.metricRules}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(sectionCounts.scholars, language)}</strong>{' '}
            {t.metricScholars}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold">{formatAsmaNumber(favoriteIds.length, language)}</strong>{' '}
            {t.metricFavorites}
          </span>
        </div>

        {/* Global Instant Search */}
        <div className="relative mt-4">
          <Search className={`w-4 h-4 absolute top-3.5 opacity-50 ${isRtl ? 'right-3.5' : 'left-3.5'}`} />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={`w-full rounded-2xl border py-3 text-sm focus:outline-none ${
              isRtl ? 'pr-10 pl-10' : 'pl-10 pr-10'
            } ${
              isDark
                ? 'border-white/15 bg-black/35 text-stone-100 placeholder:text-stone-500 focus:border-emerald-500'
                : 'border-stone-300 bg-stone-50 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
            }`}
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              className={`absolute top-3 p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer ${
                isRtl ? 'left-3' : 'right-3'
              }`}
              title={language === 'en' ? 'Clear search' : language === 'tr' ? 'Aramayı temizle' : language === 'ku' ? 'سڕینەوەی گەڕان' : 'مسح البحث'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Global Search Live Results */}
      {globalSearchResults ? (
        <div className="space-y-4">
          <div className="text-xs font-bold opacity-80">
            {t.searchSummaryPrefix}{' '}
            {formatAsmaNumber(globalSearchResults.matchedEntries.length, language)} {t.searchSummaryEntries} ·{' '}
            {formatAsmaNumber(globalSearchResults.matchedScholars.length, language)} {t.searchSummaryScholars} ·{' '}
            {formatAsmaNumber(globalSearchResults.matchedShubuhat.length, language)} {t.searchSummaryShubuhat}
          </div>

          {globalSearchResults.matchedEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {globalSearchResults.matchedEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedEntryId(entry.id)}
                  style={{ backgroundColor: entry.cardColor }}
                  className="relative overflow-hidden rounded-[24px] p-5 text-start text-white min-h-[152px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <div className="text-[11px] text-white/75">{entry.categoryLabel}</div>
                    <h3 className="text-xl font-extrabold mt-1">{entry.title}</h3>
                    <p className="text-xs text-white/85 mt-1.5 line-clamp-2">
                      {entry.shariahMeaning}
                    </p>
                  </div>
                  <div className="relative z-10 pt-3 text-xs font-bold">{t.viewDetails}</div>
                </button>
              ))}
            </div>
          )}

          {globalSearchResults.matchedScholars.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {globalSearchResults.matchedScholars.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScholarId(sc.id)}
                  style={{ backgroundColor: sc.cardColor }}
                  className="relative overflow-hidden rounded-[24px] p-5 text-start text-white min-h-[152px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <div className="text-[11px] text-white/75">
                      {language === 'en' ? `Sunnah Imams · ${formatAsmaNumber(sc.deathHijri, 'en')}` : language === 'tr' ? `Sünnet İmamları · ${formatAsmaNumber(sc.deathHijri, 'tr')}` : language === 'ku' ? `پێشەوایانی سوننەت · ${sc.deathHijri}` : `أئمة أهل السنة · ${sc.deathHijri}`}
                    </div>
                    <h3 className="text-xl font-extrabold mt-1">{sc.shortName}</h3>
                    <p className="text-xs text-white/85 mt-1.5">{sc.fields}</p>
                  </div>
                  <div className="relative z-10 pt-3 text-xs font-bold">{t.viewWorks}</div>
                </button>
              ))}
            </div>
          )}

          {globalSearchResults.matchedShubuhat.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {globalSearchResults.matchedShubuhat.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setSelectedShubhahId(sh.id)}
                  style={{ backgroundColor: sh.cardColor }}
                  className="relative overflow-hidden rounded-[24px] p-5 text-start text-white min-h-[152px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <div className="text-[11px] text-white/75">
                      {language === 'en' ? 'Refutation of Doubts' : language === 'tr' ? 'Şüphelere Cevap' : language === 'ku' ? 'وەڵامی گومانەکان' : 'الرد على الشبهات'}
                    </div>
                    <h3 className="text-lg font-extrabold mt-1">{sh.title}</h3>
                  </div>
                  <div className="relative z-10 pt-3 text-xs font-bold">{t.viewDetails}</div>
                </button>
              ))}
            </div>
          )}

          {globalSearchResults.matchedEntries.length === 0 &&
            globalSearchResults.matchedScholars.length === 0 &&
            globalSearchResults.matchedShubuhat.length === 0 && (
              <div className={`rounded-3xl border p-10 text-center text-sm opacity-75 ${panelSurface}`}>
                {t.noResultsFound}
              </div>
            )}
        </div>
      ) : (
        <>
          {/* THE 9 MAIN RECTANGULAR COLORED CARDS (MATCHING REFERENCE IMAGE) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MAIN_SECTION_CARDS.map((card) => {
              const localizedCard = SECTION_LOCALIZATION[card.id]?.[language] || {
                title: card.title,
                shortDesc: card.shortDesc
              };
              const sectionNumberText =
                language === 'en'
                  ? `Section ${formatAsmaNumber(card.numberLabel, 'en')}`
                  : language === 'tr'
                  ? `${formatAsmaNumber(card.numberLabel, 'tr')}. Bölüm`
                  : language === 'ku'
                  ? `بەشی ${card.numberLabel}`
                  : `القسم ${card.numberLabel}`;

              const countFormatted = formatAsmaNumber(sectionCounts[card.id], language);
              const countLabel =
                language === 'en'
                  ? card.id === 'scholars'
                    ? 'scholars'
                    : card.id === 'names'
                    ? 'names'
                    : card.id === 'rules'
                    ? 'principles'
                    : card.id === 'shubuhat'
                    ? 'matters'
                    : 'entries'
                  : language === 'tr'
                  ? card.id === 'scholars'
                    ? 'âlim'
                    : card.id === 'names'
                    ? 'isim'
                    : card.id === 'rules'
                    ? 'kaide'
                    : card.id === 'shubuhat'
                    ? 'mesele'
                    : 'madde'
                  : language === 'ku'
                  ? card.id === 'scholars'
                    ? 'زانا'
                    : card.id === 'names'
                    ? 'ناو'
                    : card.id === 'rules'
                    ? 'ڕێسا'
                    : card.id === 'shubuhat'
                    ? 'بابەت'
                    : 'بابەت'
                  : card.id === 'scholars'
                  ? 'عالماً'
                  : card.id === 'names'
                  ? 'اسماً'
                  : card.id === 'rules'
                  ? 'قواعد'
                  : card.id === 'shubuhat'
                  ? 'مسائل'
                  : 'مادة';

              return (
                <button
                  key={card.id}
                  type="button"
                  data-testid={`asma-main-card-${card.id}`}
                  onClick={() => {
                    setActiveSection(card.id);
                    setSectionSearch('');
                  }}
                  style={{ backgroundColor: card.cardColor }}
                  className="group relative overflow-hidden rounded-[24px] p-6 text-start text-white min-h-[188px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer shadow-sm"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between text-xs text-white/75 mb-1.5">
                      <span>{sectionNumberText}</span>
                      <span className="tabular-nums font-bold">
                        {countFormatted} {countLabel}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold leading-snug">
                      {localizedCard.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-2 leading-relaxed line-clamp-2">
                      {localizedCard.shortDesc}
                    </p>
                  </div>

                  <div className="relative z-10 pt-4 text-sm font-bold text-white/95">
                    {t.viewDetails}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Highlighted Quick Preview of the 14 Scholars (Reference Image Card Row) */}
          <div className={`rounded-3xl border p-5 space-y-4 ${panelSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold">
                    {t.scholarsPreviewTitle}
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                    {t.scholarsPreviewDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('scholars')}
                className="text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
              >
                {t.viewAll14Scholars}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {scholarsList.slice(7, 11).map((scholar) => (
                <button
                  key={scholar.id}
                  type="button"
                  onClick={() => setSelectedScholarId(scholar.id)}
                  style={{ backgroundColor: scholar.cardColor }}
                  className="relative overflow-hidden rounded-[22px] p-5 text-start text-white min-h-[146px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer shadow-sm"
                >
                  <SubtleGeometricArch />
                  <div className="relative z-10">
                    <h4 className="text-lg sm:text-xl font-extrabold leading-snug">
                      {scholar.shortName}
                    </h4>
                    <p className="text-[11px] sm:text-xs text-white/85 mt-1.5 line-clamp-1">
                      {scholar.fields}
                    </p>
                  </div>
                  <div className="relative z-10 pt-3 text-xs font-bold text-white/95">
                    {t.viewWorks}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Doctrinal & Copyright Charter Footer */}
          <div
            className={`rounded-3xl border p-4 sm:p-5 flex flex-wrap items-start gap-3 text-xs leading-relaxed ${subtleSurface}`}
          >
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>الضوابط العلمية وحقوق المصادر:</span>
            </div>
            <p className="opacity-85">
              جميع الأسماء والصفات المذكورة في هذه الموسوعة مبنية على النصوص الثابتة في القرآن الكريم والسنة الصحيحة، مع التمييز التام بين النص الشرعي والنقل الموثق والشرح التعليمي الموجز، وتوثيق المصادر والطبعات والالتزام الكامل بحقوق النشر وعدم نشر أي مادة غير مكتملة أو غير محققة.
            </p>
            <div className="flex items-center gap-2 opacity-75">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>منهج أهل السنة والجماعة: إثبات بلا تمثيل، وتنزيه بلا تعطيل.</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
