import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShieldAlert,
  Bookmark,
  Share2,
  Download,
  ArrowRight,
  Copy,
  Check,
  Scale,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Settings2,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  X
} from 'lucide-react';
import { Theme } from '../types';
import {
  BidahCategoryId,
  BidahClassification,
  BidahItem,
  BidahUserState,
  BIDAH_CATEGORIES,
  normalizeArabicSearch,
  sanitizeBidahItem
} from '../data/sunnahBidahTypes';
import {
  loadBidahItems,
  saveBidahItems,
  resetBidahItems,
  loadBidahUserState,
  saveBidahUserState
} from '../data/bidah100Data';
import {
  generateIslamicShareCardBlob,
  buildPlainShareText,
  ShareCardPayload
} from '../utils/islamicShareCardGenerator';

interface Bidah100SectionProps {
  theme: Theme;
  onSwitchToSunnah?: () => void;
}

type BidahSubTab = 'browse' | 'read-log' | 'favorites' | 'admin';

const CLASSIFICATIONS: BidahClassification[] = [
  'بدعة حقيقية',
  'بدعة إضافية',
  'حديث موضوع أو لا أصل له',
  'محذور شرعي ومخالفة',
  'مسألة خلافية معتبرة'
];

interface AdminBidahForm {
  category: BidahCategoryId;
  classification: BidahClassification;
  title: string;
  practiceDescription: string;
  warningReason: string;
  evidenceText: string;
  hadithWithTakhrij: string;
  hadithGrade: string;
  scholarName: string;
  scholarQuote: string;
  scholarSource: string;
  reasoning: string;
  lawfulAlternative: string;
  scholarlyNuance: string;
  status: 'published' | 'pending';
}

const EMPTY_BIDAH_FORM: AdminBidahForm = {
  category: 'aqeedah',
  classification: 'بدعة إضافية',
  title: '',
  practiceDescription: '',
  warningReason: '',
  evidenceText: '',
  hadithWithTakhrij: '',
  hadithGrade: '',
  scholarName: '',
  scholarQuote: '',
  scholarSource: '',
  reasoning: '',
  lawfulAlternative: '',
  scholarlyNuance: '',
  status: 'pending'
};

export const Bidah100Section: React.FC<Bidah100SectionProps> = ({
  theme,
  onSwitchToSunnah
}) => {
  const isDark = theme === 'dark';

  const [items, setItems] = useState<BidahItem[]>(() => loadBidahItems());
  const [userState, setUserState] = useState<BidahUserState>(() =>
    loadBidahUserState()
  );

  const [activeTab, setActiveTab] = useState<BidahSubTab>('browse');
  const [selectedCategory, setSelectedCategory] = useState<
    BidahCategoryId | 'all'
  >('all');
  const [selectedClassification, setSelectedClassification] = useState<
    BidahClassification | 'all'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBidahId, setSelectedBidahId] = useState<string | null>(null);
  const [sourcesDrawerOpen, setSourcesDrawerOpen] = useState(true);

  // Share card state
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [shareTarget, setShareTarget] = useState<BidahItem | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Admin editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState<AdminBidahForm>(EMPTY_BIDAH_FORM);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [adminFilter, setAdminFilter] = useState<'all' | 'published' | 'pending'>(
    'all'
  );

  useEffect(() => {
    saveBidahUserState(userState);
  }, [userState]);

  useEffect(() => {
    return () => {
      if (sharePreviewUrl) URL.revokeObjectURL(sharePreviewUrl);
    };
  }, [sharePreviewUrl]);

  const publishedItems = useMemo(
    () =>
      items
        .filter((i) => i.status === 'published')
        .sort((a, b) => a.number - b.number),
    [items]
  );

  const selectedBidah = useMemo(
    () => items.find((i) => i.id === selectedBidahId) || null,
    [items, selectedBidahId]
  );

  const categoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of BIDAH_CATEGORIES) map[c.id] = c.label;
    return map;
  }, []);

  const readCount = useMemo(
    () =>
      publishedItems.filter((i) => userState.readIds.includes(i.id)).length,
    [publishedItems, userState.readIds]
  );

  const pendingCount = useMemo(
    () => items.filter((i) => i.status === 'pending').length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = normalizeArabicSearch(searchQuery);
    let list = publishedItems;

    if (activeTab === 'favorites') {
      list = list.filter((i) => userState.favoriteIds.includes(i.id));
    } else if (activeTab === 'read-log') {
      list = list.filter((i) => userState.readIds.includes(i.id));
    }

    if (selectedCategory !== 'all') {
      list = list.filter((i) => i.category === selectedCategory);
    }

    if (selectedClassification !== 'all') {
      list = list.filter((i) => i.classification === selectedClassification);
    }

    if (!q) return list;

    return list.filter((i) => {
      const catLabel = categoryMap[i.category] || '';
      const scholarsText = i.scholarQuotes
        .map((s) => `${s.scholar} ${s.source}`)
        .join(' ');
      const haystack = normalizeArabicSearch(
        `${i.number} ${i.title} ${i.classification} ${i.practiceDescription} ${i.warningReason} ${i.evidenceText} ${i.hadithWithTakhrij} ${i.lawfulAlternative} ${catLabel} ${scholarsText}`
      );
      return haystack.includes(q);
    });
  }, [
    publishedItems,
    activeTab,
    selectedCategory,
    selectedClassification,
    searchQuery,
    userState.favoriteIds,
    userState.readIds,
    categoryMap
  ]);

  const handleOpenBidah = (item: BidahItem) => {
    setSelectedBidahId(item.id);
    setSourcesDrawerOpen(true);
    if (!userState.readIds.includes(item.id)) {
      setUserState((prev) => ({
        ...prev,
        readIds: [...prev.readIds, item.id]
      }));
    }
  };

  const handleToggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setUserState((prev) => {
      const exists = prev.favoriteIds.includes(id);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((x) => x !== id)
          : [...prev.favoriteIds, id]
      };
    });
  };

  const buildSharePayload = (item: BidahItem): ShareCardPayload => ({
    kind: 'bidah',
    number: item.number,
    categoryLabel: categoryMap[item.category] || 'بيان شرعي',
    title: item.title,
    bodyText: `${item.warningReason}\nالبديل المشروع: ${item.lawfulAlternative}`,
    evidenceText: item.evidenceText,
    sourceLine: `${item.hadithGrade} · ${
      item.scholarQuotes[0]
        ? `${item.scholarQuotes[0].scholar} (${item.scholarQuotes[0].source})`
        : 'موسوعة ترجمان القرآن'
    }`,
    gradeLabel: item.classification,
    footerNote: 'تطبيق ترجمان القرآن — موسوعة ١٠٠ بدعة ومحذور شرعي'
  });

  const handleOpenShareCard = async (item: BidahItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setShareTarget(item);
    setIsGeneratingCard(true);
    if (sharePreviewUrl) {
      URL.revokeObjectURL(sharePreviewUrl);
      setSharePreviewUrl(null);
    }
    try {
      const blob = await generateIslamicShareCardBlob(buildSharePayload(item));
      if (blob) {
        setShareBlob(blob);
        setSharePreviewUrl(URL.createObjectURL(blob));
      }
    } finally {
      setIsGeneratingCard(false);
    }
  };

  const handleCopyShareText = async (item: BidahItem) => {
    const text = buildPlainShareText(buildSharePayload(item));
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadCard = () => {
    if (!sharePreviewUrl || !shareTarget) return;
    const link = document.createElement('a');
    link.href = sharePreviewUrl;
    link.download = `tarjuman-al-quran-bidah-${shareTarget.number}.png`;
    link.click();
  };

  const handleNativeShare = async () => {
    if (!shareTarget) return;
    const text = buildPlainShareText(buildSharePayload(shareTarget));
    if (navigator.share) {
      try {
        if (shareBlob && navigator.canShare) {
          const file = new File(
            [shareBlob],
            `bidah-${shareTarget.number}.png`,
            { type: 'image/png' }
          );
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: shareTarget.title,
              text,
              files: [file]
            });
            return;
          }
        }
        await navigator.share({ title: shareTarget.title, text });
      } catch {
        // user cancelled
      }
    } else {
      await handleCopyShareText(shareTarget);
    }
  };

  // Admin handlers
  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !adminForm.title.trim() ||
      !adminForm.warningReason.trim() ||
      !adminForm.evidenceText.trim()
    ) {
      setAdminNotice('يرجى إدخال عنوان المسألة وسبب التحذير والدليل الشرعي.');
      return;
    }

    const quoteList =
      adminForm.scholarName.trim() && adminForm.scholarQuote.trim()
        ? [
            {
              scholar: adminForm.scholarName.trim(),
              quote: adminForm.scholarQuote.trim(),
              source: adminForm.scholarSource.trim() || 'مصدر موثق'
            }
          ]
        : [];

    if (editingId) {
      const updated = items.map((item) =>
        item.id === editingId
          ? sanitizeBidahItem({
              ...item,
              category: adminForm.category,
              classification: adminForm.classification,
              title: adminForm.title,
              practiceDescription: adminForm.practiceDescription,
              warningReason: adminForm.warningReason,
              evidenceText: adminForm.evidenceText,
              hadithWithTakhrij: adminForm.hadithWithTakhrij,
              hadithGrade: adminForm.hadithGrade,
              scholarQuotes: quoteList.length > 0 ? quoteList : item.scholarQuotes,
              reasoning: adminForm.reasoning,
              lawfulAlternative: adminForm.lawfulAlternative,
              scholarlyNuance: adminForm.scholarlyNuance.trim() || undefined,
              status: adminForm.status
            })
          : item
      );
      setItems(updated);
      saveBidahItems(updated);
      setEditingId(null);
      setAdminForm(EMPTY_BIDAH_FORM);
      setAdminNotice('تم تحديث المسألة العلمية وحفظها بنجاح.');
    } else {
      const nextNum = items.reduce((max, i) => Math.max(max, i.number), 0) + 1;
      const newItem = sanitizeBidahItem({
        id: `bidah-custom-${Date.now()}`,
        number: nextNum,
        category: adminForm.category,
        classification: adminForm.classification,
        title: adminForm.title,
        practiceDescription: adminForm.practiceDescription,
        warningReason: adminForm.warningReason,
        evidenceText: adminForm.evidenceText,
        hadithWithTakhrij: adminForm.hadithWithTakhrij,
        hadithGrade: adminForm.hadithGrade || 'موثق بالمصدر',
        scholarQuotes: quoteList,
        reasoning: adminForm.reasoning,
        lawfulAlternative: adminForm.lawfulAlternative,
        scholarlyNuance: adminForm.scholarlyNuance.trim() || undefined,
        status: adminForm.status
      });
      const updated = [...items, newItem];
      setItems(updated);
      saveBidahItems(updated);
      setAdminForm(EMPTY_BIDAH_FORM);
      setAdminNotice(
        newItem.status === 'pending'
          ? 'تمت إضافة المسألة إلى قائمة المراجعة العلمية قبل النشر.'
          : 'تمت إضافة المسألة ونشرها.'
      );
    }
  };

  const handleApproveBidah = (id: string) => {
    const updated = items.map((i) =>
      i.id === id ? { ...i, status: 'published' as const } : i
    );
    setItems(updated);
    saveBidahItems(updated);
    setAdminNotice('تم اعتماد المسألة ونشرها بعد المراجعة العلمية.');
  };

  const handleDeleteBidah = (id: string) => {
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    saveBidahItems(updated);
    if (selectedBidahId === id) setSelectedBidahId(null);
    setAdminNotice('تم حذف المسألة المحددة.');
  };

  const handleStartEdit = (item: BidahItem) => {
    setEditingId(item.id);
    const firstQuote = item.scholarQuotes[0];
    setAdminForm({
      category: item.category,
      classification: item.classification,
      title: item.title,
      practiceDescription: item.practiceDescription,
      warningReason: item.warningReason,
      evidenceText: item.evidenceText,
      hadithWithTakhrij: item.hadithWithTakhrij,
      hadithGrade: item.hadithGrade,
      scholarName: firstQuote?.scholar || '',
      scholarQuote: firstQuote?.quote || '',
      scholarSource: firstQuote?.source || '',
      reasoning: item.reasoning,
      lawfulAlternative: item.lawfulAlternative,
      scholarlyNuance: item.scholarlyNuance || '',
      status: item.status
    });
    setActiveTab('admin');
  };

  const handleResetDefaults = () => {
    const restored = resetBidahItems();
    setItems(restored);
    setEditingId(null);
    setAdminForm(EMPTY_BIDAH_FORM);
    setAdminNotice('تمت استعادة المسائل المائة الأصلية الموثقة بالكامل.');
  };

  const surfaceCard = isDark
    ? 'bg-[#1b1916] border-white/10 text-stone-100'
    : 'bg-[#fdfcf8] border-stone-200 text-stone-900';
  const mutedText = isDark ? 'text-stone-400' : 'text-stone-600';
  const cautionAccentText = isDark ? 'text-rose-400' : 'text-rose-900';
  const readPct = publishedItems.length
    ? Math.round((readCount / publishedItems.length) * 100)
    : 0;

  const getClassificationTextTone = (cls: BidahClassification) => {
    if (cls === 'مسألة خلافية معتبرة') {
      return isDark ? 'text-amber-300' : 'text-amber-800';
    }
    if (cls === 'حديث موضوع أو لا أصل له') {
      return isDark ? 'text-orange-300' : 'text-orange-800';
    }
    return cautionAccentText;
  };

  /* ==========================================================================
   * DETAIL VIEW FOR A SINGLE BIDAH / CAUTION ISSUE
   * ========================================================================== */
  if (selectedBidah) {
    const isFav = userState.favoriteIds.includes(selectedBidah.id);
    const currentIndex = publishedItems.findIndex(
      (i) => i.id === selectedBidah.id
    );
    const prevItem = currentIndex > 0 ? publishedItems[currentIndex - 1] : null;
    const nextItem =
      currentIndex >= 0 && currentIndex < publishedItems.length - 1
        ? publishedItems[currentIndex + 1]
        : null;

    return (
      <div className="space-y-5" dir="rtl">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedBidahId(null)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-100'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى موسوعة ١٠٠ بدعة ومحذور</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleFavorite(selectedBidah.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFav
                  ? 'bg-amber-600 text-white border-amber-600'
                  : isDark
                  ? 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'في المفضلة' : 'حفظ بالمفضلة'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenShareCard(selectedBidah)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة البطاقة العلمية</span>
            </button>
          </div>
        </div>

        {/* Main Archival Sheet */}
        <article className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${surfaceCard}`}>
          {/* Unboxed Metadata Line */}
          <div className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${mutedText}`}>
            <span className={`font-extrabold tabular-nums ${cautionAccentText}`}>
              مسألة رقم {selectedBidah.number}
            </span>
            <span aria-hidden="true">·</span>
            <span>{categoryMap[selectedBidah.category]}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-extrabold ${getClassificationTextTone(selectedBidah.classification)}`}>
              {selectedBidah.classification}
            </span>
          </div>

          {/* Issue Title */}
          <div className="space-y-2 pb-5 border-b border-stone-200/80 dark:border-white/10">
            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-balance">
              {selectedBidah.title}
            </h2>
          </div>

          {/* Practice Description & Warning Reason */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="space-y-2">
              <h3 className={`text-sm font-extrabold ${cautionAccentText}`}>
                وصف الممارسة
              </h3>
              <p className="text-sm sm:text-[15px] leading-8">
                {selectedBidah.practiceDescription}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className={`text-sm font-extrabold ${cautionAccentText}`}>
                سبب التحذير والبيان الشرعي
              </h3>
              <p className="text-sm sm:text-[15px] leading-8">
                {selectedBidah.warningReason}
              </p>
            </section>
          </div>

          {/* Evidence & Reasoning */}
          <section
            className={`p-5 sm:p-6 rounded-2xl border space-y-3 ${
              isDark
                ? 'bg-[#141210] border-white/10'
                : 'bg-[#f8f3f1] border-stone-200'
            }`}
          >
            <div className={`text-xs font-extrabold ${cautionAccentText}`}>
              الدليل من القرآن أو السنة
            </div>
            <p className="text-base sm:text-lg font-bold leading-loose font-serif">
              {selectedBidah.evidenceText}
            </p>
            <div className="pt-3 border-t border-stone-200/80 dark:border-white/10 space-y-1">
              <div className={`text-xs font-bold ${mutedText}`}>وجه الاستدلال:</div>
              <p className="text-xs sm:text-sm leading-relaxed">
                {selectedBidah.reasoning}
              </p>
            </div>
          </section>

          {/* Expandable Sources, Takhrij & Scholar Quotes Accordion */}
          <section
            className={`rounded-2xl border overflow-hidden ${
              isDark ? 'border-white/10 bg-black/20' : 'border-stone-200 bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => setSourcesDrawerOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <BookOpen className="w-4 h-4 text-rose-800 dark:text-rose-400" />
                <span>المصادر والتخريج وأقوال العلماء المعتبرين</span>
              </div>
              {sourcesDrawerOpen ? (
                <ChevronUp className="w-4 h-4 opacity-70" />
              ) : (
                <ChevronDown className="w-4 h-4 opacity-70" />
              )}
            </button>

            {sourcesDrawerOpen && (
              <div className="px-5 pb-5 pt-2 space-y-4 border-t border-stone-200/80 dark:border-white/10">
                <div className="space-y-1.5">
                  <div className={`text-xs font-bold ${mutedText}`}>
                    الحديث مع التخريج وبيان درجته
                  </div>
                  <p className="text-xs sm:text-sm leading-7">
                    {selectedBidah.hadithWithTakhrij}
                  </p>
                  <div className={`text-xs font-extrabold ${cautionAccentText}`}>
                    درجة الحديث / الأثر: {selectedBidah.hadithGrade}
                  </div>
                </div>

                {selectedBidah.scholarQuotes.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-stone-200/80 dark:border-white/10">
                    <div className={`text-xs font-bold ${mutedText}`}>
                      أقوال العلماء المعتبرين بمصادرها
                    </div>
                    <div className="space-y-3">
                      {selectedBidah.scholarQuotes.map((sq, idx) => (
                        <div
                          key={idx}
                          className={`p-4 rounded-xl border space-y-1.5 ${
                            isDark
                              ? 'bg-white/[0.02] border-white/10'
                              : 'bg-stone-50 border-stone-200/80'
                          }`}
                        >
                          <div className="text-xs sm:text-sm font-extrabold">
                            {sq.scholar}
                          </div>
                          <p className="text-xs sm:text-sm leading-7">
                            «{sq.quote}»
                          </p>
                          <div className={`text-[11px] font-semibold ${mutedText}`}>
                            المصدر: {sq.source}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Lawful Alternative & Correction */}
          <section
            className={`p-5 rounded-2xl border space-y-2 ${
              isDark
                ? 'bg-emerald-950/25 border-emerald-500/30'
                : 'bg-emerald-50/75 border-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>التصحيح الشرعي والبديل المشروع</span>
            </div>
            <p className="text-xs sm:text-sm leading-7">
              {selectedBidah.lawfulAlternative}
            </p>
          </section>

          {/* Fair Scholarly Nuance / Valid Juristic Disagreement */}
          {selectedBidah.scholarlyNuance && (
            <section
              className={`p-4 sm:p-5 rounded-2xl border space-y-1.5 ${
                isDark
                  ? 'bg-amber-950/25 border-amber-500/30'
                  : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-300">
                <Scale className="w-4 h-4 shrink-0" />
                <span>الضابط العلمي وبيان الخلاف المعتبر بإنصاف</span>
              </div>
              <p className="text-xs sm:text-sm leading-7">
                {selectedBidah.scholarlyNuance}
              </p>
            </section>
          )}

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-stone-200/80 dark:border-white/10">
            <button
              type="button"
              disabled={!prevItem}
              onClick={() => prevItem && handleOpenBidah(prevItem)}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'border-white/10 hover:bg-white/5'
                  : 'border-stone-200 hover:bg-stone-100'
              }`}
            >
              {prevItem ? `السابقة (#${prevItem.number})` : 'بداية الموسوعة'}
            </button>
            <button
              type="button"
              disabled={!nextItem}
              onClick={() => nextItem && handleOpenBidah(nextItem)}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'border-white/10 hover:bg-white/5'
                  : 'border-stone-200 hover:bg-stone-100'
              }`}
            >
              {nextItem ? `التالية (#${nextItem.number})` : 'نهاية الموسوعة'}
            </button>
          </div>
        </article>

        {/* Share Card Modal */}
        {shareTarget && (
          <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div
              className={`w-full max-w-lg rounded-3xl border p-5 space-y-4 max-h-[92vh] overflow-y-auto ${surfaceCard}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">
                  مشاركة بطاقة البيان الشرعي — ترجمان القرآن
                </h3>
                <button
                  type="button"
                  onClick={() => setShareTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isGeneratingCard ? (
                <div className="py-12 text-center text-xs font-bold opacity-75">
                  جاري تجهيز البطاقة بتصميم ترجمان القرآن...
                </div>
              ) : sharePreviewUrl ? (
                <img
                  src={sharePreviewUrl}
                  alt={shareTarget.title}
                  className="w-full rounded-2xl border border-stone-200 dark:border-white/10"
                />
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4" />
                  <span>مشاركة البطاقة</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={!sharePreviewUrl}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                    isDark
                      ? 'border-white/15 hover:bg-white/5'
                      : 'border-stone-300 hover:bg-stone-100'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>حفظ كصورة</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyShareText(shareTarget)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isDark
                      ? 'border-white/15 hover:bg-white/5'
                      : 'border-stone-300 hover:bg-stone-100'
                  }`}
                >
                  {copiedId === shareTarget.id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-500" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>نسخ النص</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==========================================================================
   * MAIN LISTING, FILTERS, PROGRESS & ADMIN PANEL
   * ========================================================================== */
  return (
    <div className="space-y-5" dir="rtl">
      {/* Editorial Header & Methodological Preamble */}
      <section className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${surfaceCard}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className={`text-xs font-bold ${cautionAccentText}`}>
              موسوعة التأصيل والتصحيح الشرعي · {publishedItems.length} مسألة موثقة بالكتاب والسنة وأقوال الأئمة
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance">
              100 بدعة ومحذور شرعي
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              موسوعة علمية منصفة تُفرّق بدقة بين البدعة الحقيقية والبدعة الإضافية والمعصية ومسائل الخلاف الفقهي المعتبر، وتعرض الدليل وأقوال العلماء بمصادرها مع بيان البديل المشروع دون طعن في المذاهب.
            </p>
          </div>

          {onSwitchToSunnah && (
            <button
              type="button"
              onClick={onSwitchToSunnah}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDark
                  ? 'border-emerald-500/35 text-emerald-300 hover:bg-emerald-950/30'
                  : 'border-emerald-300 text-emerald-900 hover:bg-emerald-50'
              }`}
            >
              الانتقال إلى «100 سُنّة نبوية مهجورة»
            </button>
          )}
        </div>

        {/* Reading Log Progress */}
        <div className="space-y-2.5 pt-4 border-t border-stone-200/80 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <span className={cautionAccentText}>
                سجل القراءة: {readCount} / {publishedItems.length} ({readPct}%)
              </span>
              <span aria-hidden="true" className={mutedText}>·</span>
              <span>المفضلة: {userState.favoriteIds.length}</span>
            </div>
            <span className={`text-[11px] ${mutedText}`}>
              10 أبواب موضوعية · 5 تصنيفات تأصيلية دقيقة
            </span>
          </div>
          <div
            className={`h-2 rounded-full overflow-hidden ${
              isDark ? 'bg-white/10' : 'bg-stone-200'
            }`}
          >
            <div
              className="h-full bg-rose-800 dark:bg-rose-500 transition-all duration-300"
              style={{ width: `${readPct}%` }}
            />
          </div>
        </div>

        {/* Sub-Tabs & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl ${
              isDark ? 'bg-black/35' : 'bg-stone-100'
            }`}
          >
            {(
              [
                { id: 'browse', label: 'تصفح ١٠٠ مسألة' },
                { id: 'read-log', label: `سجل القراءة (${readCount})` },
                {
                  id: 'favorites',
                  label: `المفضلة (${userState.favoriteIds.length})`
                },
                {
                  id: 'admin',
                  label:
                    pendingCount > 0
                      ? `الإدارة والمراجعة (${pendingCount})`
                      : 'الإدارة والمراجعة'
                }
              ] as Array<{ id: BidahSubTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-rose-900 text-white shadow-xs'
                    : isDark
                    ? 'text-stone-300 hover:text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'admin' && (
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم المسألة أو الحديث أو العالم..."
                className={`w-full pr-10 pl-3 py-2 rounded-xl border text-xs sm:text-sm outline-none transition-colors ${
                  isDark
                    ? 'bg-black/30 border-white/10 text-stone-100 placeholder:text-stone-500 focus:border-rose-500/50'
                    : 'bg-white border-stone-200 text-stone-900 placeholder:text-stone-400 focus:border-rose-700'
                }`}
              />
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
       * ADMIN & CONTENT REVIEW PANEL
       * ==================================================================== */}
      {activeTab === 'admin' ? (
        <div className="space-y-5">
          <section className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-rose-800 dark:text-rose-400" />
                  <span>
                    {editingId
                      ? 'تعديل مسألة علمية ومراجعة أدلتها'
                      : 'إضافة مسألة جديدة إلى قائمة المراجعة العلمية'}
                  </span>
                </h3>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  يلتزم المحرر بالتصنيف الدقيق (بدعة حقيقية / إضافية / حديث موضوع / محذور شرعي / مسألة خلافية معتبرة) وذكر المصدر والبديل المشروع.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetDefaults}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'border-white/15 text-stone-300 hover:bg-white/5'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة ١٠٠ مسألة الأصلية</span>
              </button>
            </div>

            {adminNotice && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {adminNotice}
              </div>
            )}

            <form onSubmit={handleAdminSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold">اسم البدعة أو المحذور *</label>
                <input
                  type="text"
                  required
                  value={adminForm.title}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">الباب الموضوعي</label>
                <select
                  value={adminForm.category}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      category: e.target.value as BidahCategoryId
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-[#12100e] border-white/10' : 'bg-white border-stone-300'
                  }`}
                >
                  {BIDAH_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">التصنيف التأصيلي الدقيق</label>
                <select
                  value={adminForm.classification}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      classification: e.target.value as BidahClassification
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-[#12100e] border-white/10' : 'bg-white border-stone-300'
                  }`}
                >
                  {CLASSIFICATIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">وصف الممارسة</label>
                <textarea
                  rows={2}
                  value={adminForm.practiceDescription}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      practiceDescription: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">سبب التحذير *</label>
                <textarea
                  rows={2}
                  required
                  value={adminForm.warningReason}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, warningReason: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">الدليل من القرآن أو السنة *</label>
                <textarea
                  rows={2}
                  required
                  value={adminForm.evidenceText}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, evidenceText: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">الحديث مع التخريج ودرجة صحته</label>
                <textarea
                  rows={2}
                  value={adminForm.hadithWithTakhrij}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      hadithWithTakhrij: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">درجة الحديث</label>
                <input
                  type="text"
                  value={adminForm.hadithGrade}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, hadithGrade: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">اسم العالم المعتبر ومصدر قوله</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="اسم العالم"
                    value={adminForm.scholarName}
                    onChange={(e) =>
                      setAdminForm((p) => ({ ...p, scholarName: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                      isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                    }`}
                  />
                  <input
                    type="text"
                    placeholder="المصدر والكتاب"
                    value={adminForm.scholarSource}
                    onChange={(e) =>
                      setAdminForm((p) => ({ ...p, scholarSource: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                      isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold">نص قول العالم</label>
                <input
                  type="text"
                  value={adminForm.scholarQuote}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, scholarQuote: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">توضيح وجه الاستدلال</label>
                <input
                  type="text"
                  value={adminForm.reasoning}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, reasoning: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">التصحيح الشرعي والبديل المشروع</label>
                <input
                  type="text"
                  value={adminForm.lawfulAlternative}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      lawfulAlternative: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">بيان الخلاف المعتبر (إن وجد)</label>
                <input
                  type="text"
                  value={adminForm.scholarlyNuance}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      scholarlyNuance: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-black/30 border-white/10' : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">حالة النشر والمراجعة</label>
                <select
                  value={adminForm.status}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      status: e.target.value as 'published' | 'pending'
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark ? 'bg-[#12100e] border-white/10' : 'bg-white border-stone-300'
                  }`}
                >
                  <option value="pending">قيد المراجعة العلمية قبل النشر</option>
                  <option value="published">معتمدة ومنشورة</option>
                </select>
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingId ? 'حفظ التعديلات' : 'حفظ المسألة'}</span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setAdminForm(EMPTY_BIDAH_FORM);
                    }}
                    className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      isDark ? 'border-white/15' : 'border-stone-300'
                    }`}
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Admin List & Review Queue */}
          <section className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold">
                سجل المسائل للإدارة والمراجعة ({items.length})
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                {(['all', 'pending', 'published'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAdminFilter(st)}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      adminFilter === st
                        ? 'bg-rose-900 text-white'
                        : isDark
                        ? 'bg-white/5 text-stone-300'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {st === 'all'
                      ? 'الكل'
                      : st === 'pending'
                      ? `قيد المراجعة (${pendingCount})`
                      : 'المنشورة'}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-stone-200/80 dark:divide-white/10 max-h-[420px] overflow-y-auto">
              {items
                .filter((i) => adminFilter === 'all' || i.status === adminFilter)
                .map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold truncate">
                        <span className="tabular-nums opacity-60 ml-1.5">
                          #{item.number}
                        </span>
                        {item.title}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {categoryMap[item.category]} · {item.classification} ·{' '}
                        {item.status === 'published' ? 'منشورة' : 'قيد المراجعة'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleApproveBidah(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          اعتماد ونشر
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          isDark ? 'border-white/10 hover:bg-white/5' : 'border-stone-200 hover:bg-stone-100'
                        }`}
                        title="تعديل"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBidah(item.id)}
                        className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* 10 Thematic Categories Filter Strip */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-rose-900 text-white border-rose-900'
                    : isDark
                    ? 'bg-[#1b1916] border-white/10 text-stone-300 hover:border-rose-500/40'
                    : 'bg-white border-stone-200 text-stone-700 hover:border-rose-700'
                }`}
              >
                جميع الأبواب ({publishedItems.length})
              </button>
              {BIDAH_CATEGORIES.map((cat) => {
                const count = publishedItems.filter(
                  (i) => i.category === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedCategory === cat.id
                        ? 'bg-rose-900 text-white border-rose-900'
                        : isDark
                        ? 'bg-[#1b1916] border-white/10 text-stone-300 hover:border-rose-500/40'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-rose-700'
                    }`}
                  >
                    {cat.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {/* Scientific Classification Filter Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedClassification('all')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedClassification === 'all'
                    ? isDark
                      ? 'bg-white/15 text-white'
                      : 'bg-stone-800 text-white'
                    : isDark
                    ? 'bg-white/5 text-stone-400 hover:text-stone-200'
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                }`}
              >
                كل التصنيفات التأصيلية
              </button>
              {CLASSIFICATIONS.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setSelectedClassification(cls)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedClassification === cls
                      ? isDark
                        ? 'bg-white/15 text-white'
                        : 'bg-stone-800 text-white'
                      : isDark
                      ? 'bg-white/5 text-stone-400 hover:text-stone-200'
                      : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {/* Numbered Cards Grid (1 to 100) */}
          {filteredItems.length === 0 ? (
            <div className={`rounded-3xl border p-10 text-center space-y-2 ${surfaceCard}`}>
              <ShieldAlert className="w-8 h-8 mx-auto opacity-40" />
              <div className="text-sm font-extrabold">
                لا توجد مسائل مطابقة للبحث أو التصفية الحالية
              </div>
              <p className={`text-xs ${mutedText}`}>
                جرّب مسح نص البحث أو إظهار جميع الأبواب والتصنيفات التأصيلية.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredItems.map((item) => {
                const isRead = userState.readIds.includes(item.id);
                const isFav = userState.favoriteIds.includes(item.id);

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenBidah(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenBidah(item);
                      }
                    }}
                    className={`rounded-2xl border p-4 sm:p-5 text-right transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      isDark
                        ? 'bg-[#1b1916] border-white/10 hover:border-rose-500/40'
                        : 'bg-[#fdfcf8] border-stone-200 hover:border-rose-700/50'
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Unboxed Top Metadata */}
                      <div className="flex items-center justify-between gap-2">
                        <div className={`flex flex-wrap items-center gap-1.5 text-[11px] font-bold ${mutedText}`}>
                          <span className={`tabular-nums text-xs font-extrabold ${cautionAccentText}`}>
                            {String(item.number).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{categoryMap[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className={getClassificationTextTone(item.classification)}>
                            {item.classification}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleToggleFavorite(item.id, e)}
                            aria-label="حفظ في المفضلة"
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isFav
                                ? 'text-amber-500'
                                : 'opacity-50 hover:opacity-100'
                            }`}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleOpenShareCard(item, e)}
                            aria-label="مشاركة المسألة"
                            className="p-1.5 rounded-lg opacity-55 hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-sm sm:text-base font-extrabold leading-snug">
                        {item.title}
                      </h3>
                      <p className={`text-xs leading-relaxed line-clamp-2 ${mutedText}`}>
                        {item.warningReason}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-200/70 dark:border-white/8 text-[11px]">
                      <span className={`truncate ${mutedText}`}>
                        البديل: {item.lawfulAlternative}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 font-bold">
                        {isRead && <span className={mutedText}>مقروءة</span>}
                        <span className={cautionAccentText}>الأدلة والتأصيل</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Share Card Modal */}
      {shareTarget && (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-3xl border p-5 space-y-4 max-h-[92vh] overflow-y-auto ${surfaceCard}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                مشاركة بطاقة البيان الشرعي — ترجمان القرآن
              </h3>
              <button
                type="button"
                onClick={() => setShareTarget(null)}
                className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isGeneratingCard ? (
              <div className="py-12 text-center text-xs font-bold opacity-75">
                جاري تجهيز البطاقة بتصميم ترجمان القرآن...
              </div>
            ) : sharePreviewUrl ? (
              <img
                src={sharePreviewUrl}
                alt={shareTarget.title}
                className="w-full rounded-2xl border border-stone-200 dark:border-white/10"
              />
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleNativeShare}
                className="flex-1 px-4 py-2.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة البطاقة</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCard}
                disabled={!sharePreviewUrl}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                  isDark
                    ? 'border-white/15 hover:bg-white/5'
                    : 'border-stone-300 hover:bg-stone-100'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>حفظ كصورة</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyShareText(shareTarget)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'border-white/15 hover:bg-white/5'
                    : 'border-stone-300 hover:bg-stone-100'
                }`}
              >
                {copiedId === shareTarget.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>نسخ النص</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bidah100Section;
