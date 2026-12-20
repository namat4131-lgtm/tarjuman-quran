import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  BookOpen,
  CheckCircle2,
  Bookmark,
  Share2,
  Download,
  Bell,
  BellOff,
  ArrowRight,
  Copy,
  Check,
  Clock,
  Scale,
  Settings2,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  ClipboardCheck,
  X
} from 'lucide-react';
import { Theme } from '../types';
import {
  SunnahCategoryId,
  SunnahHadithGrade,
  SunnahItem,
  SunnahUserState,
  SUNNAH_CATEGORIES,
  normalizeArabicSearch,
  sanitizeSunnahItem
} from '../data/sunnahBidahTypes';
import {
  loadSunnahItems,
  saveSunnahItems,
  resetSunnahItems,
  loadSunnahUserState,
  saveSunnahUserState,
  getSuggestedDailySunnah
} from '../data/sunnah100Data';
import {
  generateIslamicShareCardBlob,
  buildPlainShareText,
  ShareCardPayload
} from '../utils/islamicShareCardGenerator';

interface Sunnah100SectionProps {
  theme: Theme;
  onSwitchToBidah?: () => void;
}

type SunnahSubTab = 'browse' | 'applied-log' | 'favorites' | 'admin';

const EMPTY_FORM: Omit<SunnahItem, 'id' | 'number'> = {
  category: 'wake-sleep',
  title: '',
  shortDescription: '',
  explanation: '',
  howToApply: '',
  hadithText: '',
  companion: '',
  source: '',
  bookAndChapter: '',
  hadithNumber: '',
  grade: 'صحيح',
  takhrij: '',
  practiceStatus: 'سُنّة قلّ العمل بها',
  timingAlert: '',
  scholarlyDifference: '',
  status: 'pending'
};

export const Sunnah100Section: React.FC<Sunnah100SectionProps> = ({
  theme,
  onSwitchToBidah
}) => {
  const isDark = theme === 'dark';

  const [items, setItems] = useState<SunnahItem[]>(() => loadSunnahItems());
  const [userState, setUserState] = useState<SunnahUserState>(() =>
    loadSunnahUserState()
  );

  const [activeTab, setActiveTab] = useState<SunnahSubTab>('browse');
  const [selectedCategory, setSelectedCategory] = useState<
    SunnahCategoryId | 'all'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSunnahId, setSelectedSunnahId] = useState<string | null>(null);

  // Share modal state
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [shareTarget, setShareTarget] = useState<SunnahItem | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Admin editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState<Omit<SunnahItem, 'id' | 'number'>>(
    EMPTY_FORM
  );
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [adminFilter, setAdminFilter] = useState<'all' | 'published' | 'pending'>(
    'all'
  );

  useEffect(() => {
    saveSunnahUserState(userState);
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

  const selectedSunnah = useMemo(
    () => items.find((i) => i.id === selectedSunnahId) || null,
    [items, selectedSunnahId]
  );

  const dailySunnah = useMemo(
    () => getSuggestedDailySunnah(items, userState.dailySunnahId),
    [items, userState.dailySunnahId]
  );

  const categoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of SUNNAH_CATEGORIES) map[c.id] = c.label;
    return map;
  }, []);

  const readCount = useMemo(
    () =>
      publishedItems.filter((i) => userState.readIds.includes(i.id)).length,
    [publishedItems, userState.readIds]
  );

  const appliedCount = useMemo(
    () =>
      publishedItems.filter((i) => Boolean(userState.appliedLog[i.id])).length,
    [publishedItems, userState.appliedLog]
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
    } else if (activeTab === 'applied-log') {
      list = list.filter((i) => Boolean(userState.appliedLog[i.id]));
    }

    if (selectedCategory !== 'all') {
      list = list.filter((i) => i.category === selectedCategory);
    }

    if (!q) return list;

    return list.filter((i) => {
      const catLabel = categoryMap[i.category] || '';
      const haystack = normalizeArabicSearch(
        `${i.number} ${i.title} ${i.shortDescription} ${i.explanation} ${i.hadithText} ${i.companion} ${i.source} ${catLabel}`
      );
      return haystack.includes(q);
    });
  }, [
    publishedItems,
    activeTab,
    selectedCategory,
    searchQuery,
    userState.favoriteIds,
    userState.appliedLog,
    categoryMap
  ]);

  const handleOpenSunnah = (item: SunnahItem) => {
    setSelectedSunnahId(item.id);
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

  const handleApplySunnah = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nowStr = new Date().toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    setUserState((prev) => {
      const existing = prev.appliedLog[id];
      const nextCount = existing ? existing.count + 1 : 1;
      return {
        ...prev,
        readIds: prev.readIds.includes(id) ? prev.readIds : [...prev.readIds, id],
        appliedLog: {
          ...prev.appliedLog,
          [id]: {
            sunnahId: id,
            count: nextCount,
            lastAppliedAt: nowStr
          }
        }
      };
    });
  };

  const handleRemoveApplied = (id: string) => {
    setUserState((prev) => {
      const next = { ...prev.appliedLog };
      delete next[id];
      return { ...prev, appliedLog: next };
    });
  };

  const handlePinDailySunnah = (id: string) => {
    setUserState((prev) => ({
      ...prev,
      dailySunnahId: prev.dailySunnahId === id ? null : id,
      dailyReminderEnabled: true
    }));
  };

  const buildSharePayload = (item: SunnahItem): ShareCardPayload => ({
    kind: 'sunnah',
    number: item.number,
    categoryLabel: categoryMap[item.category] || 'سنن نبوية',
    title: item.title,
    bodyText: item.howToApply || item.shortDescription,
    evidenceText: `«${item.hadithText}» — رواه ${item.companion}`,
    sourceLine: `${item.source} · ${item.hadithNumber} · ${item.grade}`,
    gradeLabel: item.grade,
    footerNote: 'تطبيق ترجمان القرآن — موسوعة ١٠٠ سُنّة نبوية مهجورة'
  });

  const handleOpenShareCard = async (item: SunnahItem, e?: React.MouseEvent) => {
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

  const handleCopyShareText = async (item: SunnahItem) => {
    const text = buildPlainShareText(buildSharePayload(item));
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadCard = () => {
    if (!sharePreviewUrl || !shareTarget) return;
    const link = document.createElement('a');
    link.href = sharePreviewUrl;
    link.download = `tarjuman-al-quran-sunnah-${shareTarget.number}.png`;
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
            `sunnah-${shareTarget.number}.png`,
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
    if (!adminForm.title.trim() || !adminForm.hadithText.trim() || !adminForm.source.trim()) {
      setAdminNotice('يرجى إدخال اسم السُنّة ونص الحديث والمصدر الأصلي قبل الحفظ.');
      return;
    }

    if (editingId) {
      const updated = items.map((item) =>
        item.id === editingId
          ? sanitizeSunnahItem({
              ...item,
              ...adminForm,
              timingAlert: adminForm.timingAlert?.trim() || undefined,
              scholarlyDifference: adminForm.scholarlyDifference?.trim() || undefined
            })
          : item
      );
      setItems(updated);
      saveSunnahItems(updated);
      setEditingId(null);
      setAdminForm(EMPTY_FORM);
      setAdminNotice('تم تحديث السُنّة وحفظها في قاعدة البيانات المحلية بنجاح.');
    } else {
      const nextNum = items.reduce((max, i) => Math.max(max, i.number), 0) + 1;
      const newItem = sanitizeSunnahItem({
        ...adminForm,
        id: `sunnah-custom-${Date.now()}`,
        number: nextNum,
        timingAlert: adminForm.timingAlert?.trim() || undefined,
        scholarlyDifference: adminForm.scholarlyDifference?.trim() || undefined
      });
      const updated = [...items, newItem];
      setItems(updated);
      saveSunnahItems(updated);
      setAdminForm(EMPTY_FORM);
      setAdminNotice(
        newItem.status === 'pending'
          ? 'تمت إضافة السُنّة في قائمة المراجعة لتوثيق مصدرها قبل النشر.'
          : 'تمت إضافة السُنّة ونشرها مباشرة.'
      );
    }
  };

  const handleApproveSunnah = (id: string) => {
    const updated = items.map((i) =>
      i.id === id ? { ...i, status: 'published' as const } : i
    );
    setItems(updated);
    saveSunnahItems(updated);
    setAdminNotice('تمت مراجعة المصدر واعتماد السُنّة للنشر.');
  };

  const handleDeleteSunnah = (id: string) => {
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    saveSunnahItems(updated);
    if (selectedSunnahId === id) setSelectedSunnahId(null);
    setAdminNotice('تم حذف السُنّة المحددة.');
  };

  const handleStartEdit = (item: SunnahItem) => {
    setEditingId(item.id);
    setAdminForm({
      category: item.category,
      title: item.title,
      shortDescription: item.shortDescription,
      explanation: item.explanation,
      howToApply: item.howToApply,
      hadithText: item.hadithText,
      companion: item.companion,
      source: item.source,
      bookAndChapter: item.bookAndChapter,
      hadithNumber: item.hadithNumber,
      grade: item.grade,
      takhrij: item.takhrij,
      practiceStatus: item.practiceStatus || 'سُنّة قلّ العمل بها',
      timingAlert: item.timingAlert || '',
      scholarlyDifference: item.scholarlyDifference || '',
      status: item.status
    });
    setActiveTab('admin');
  };

  const handleResetDefaults = () => {
    const restored = resetSunnahItems();
    setItems(restored);
    setEditingId(null);
    setAdminForm(EMPTY_FORM);
    setAdminNotice('تمت استعادة السنن المائة الأصلية الموثقة بالكامل.');
  };

  const surfaceCard = isDark
    ? 'bg-[#1b1916] border-white/10 text-stone-100'
    : 'bg-[#fdfcf8] border-stone-200 text-stone-900';
  const mutedText = isDark ? 'text-stone-400' : 'text-stone-600';
  const emeraldAccentText = isDark ? 'text-emerald-400' : 'text-emerald-800';
  const readPct = publishedItems.length
    ? Math.round((readCount / publishedItems.length) * 100)
    : 0;

  /* ==========================================================================
   * DETAIL VIEW FOR A SINGLE SUNNAH
   * ========================================================================== */
  if (selectedSunnah) {
    const isFav = userState.favoriteIds.includes(selectedSunnah.id);
    const appliedEntry = userState.appliedLog[selectedSunnah.id];
    const isPinnedDaily = userState.dailySunnahId === selectedSunnah.id;
    const currentIndex = publishedItems.findIndex(
      (i) => i.id === selectedSunnah.id
    );
    const prevItem = currentIndex > 0 ? publishedItems[currentIndex - 1] : null;
    const nextItem =
      currentIndex >= 0 && currentIndex < publishedItems.length - 1
        ? publishedItems[currentIndex + 1]
        : null;

    return (
      <div className="space-y-5" dir="rtl">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedSunnahId(null)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-100'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى قائمة ١٠٠ سُنّة</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleFavorite(selectedSunnah.id)}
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
              onClick={() => handlePinDailySunnah(selectedSunnah.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isPinnedDaily
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : isDark
                  ? 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>
                {isPinnedDaily ? 'سُنّتك اليومية المحددة' : 'تحديد كسُنّة يومية'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenShareCard(selectedSunnah)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة بطاقة السُنّة</span>
            </button>
          </div>
        </div>

        {/* Main Archival Document Sheet */}
        <article className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${surfaceCard}`}>
          {/* Unboxed Metadata Kicker */}
          <div className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${mutedText}`}>
            <span className={`font-extrabold tabular-nums ${emeraldAccentText}`}>
              سُنّة رقم {selectedSunnah.number}
            </span>
            <span aria-hidden="true">·</span>
            <span>{categoryMap[selectedSunnah.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedSunnah.grade}</span>
            {selectedSunnah.practiceStatus && (
              <>
                <span aria-hidden="true">·</span>
                <span>{selectedSunnah.practiceStatus}</span>
              </>
            )}
          </div>

          {/* Title & Lead */}
          <div className="space-y-2 pb-5 border-b border-stone-200/80 dark:border-white/10">
            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-balance">
              {selectedSunnah.title}
            </h2>
            <p className={`text-sm sm:text-base leading-relaxed max-w-3xl ${mutedText}`}>
              {selectedSunnah.shortDescription}
            </p>
          </div>

          {/* Practical Action CTA: «طبّقت هذه السُنّة» */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
              appliedEntry
                ? isDark
                  ? 'bg-emerald-950/30 border-emerald-500/35'
                  : 'bg-emerald-50/80 border-emerald-200'
                : isDark
                ? 'bg-black/25 border-white/10'
                : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="space-y-1">
              <div className="text-sm font-extrabold flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    appliedEntry ? 'text-emerald-600 dark:text-emerald-400' : mutedText
                  }`}
                />
                <span>
                  {appliedEntry
                    ? `أحسنت — طبّقت هذه السُنّة (${appliedEntry.count} مرة · آخر تطبيق: ${appliedEntry.lastAppliedAt})`
                    : 'اجعل هذه السُنّة جزءاً من يومك'}
                </span>
              </div>
              <p className={`text-xs ${mutedText}`}>
                سجّل تطبيقك العملي لتتابع إحياءك للسنن النبوية في سجل التطبيق الخاص بك.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleApplySunnah(selectedSunnah.id)}
                className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>
                  {appliedEntry ? 'طبّقتها مرة أخرى' : 'طبّقت هذه السُنّة'}
                </span>
              </button>
              {appliedEntry && (
                <button
                  type="button"
                  onClick={() => handleRemoveApplied(selectedSunnah.id)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'border-white/15 text-stone-300 hover:bg-white/5'
                      : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  إزالة من السجل
                </button>
              )}
            </div>
          </div>

          {/* Timing Alert (if bound to a specific time or condition) */}
          {selectedSunnah.timingAlert && (
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                isDark
                  ? 'bg-amber-950/25 border-amber-500/30 text-amber-200'
                  : 'bg-amber-50/70 border-amber-200 text-amber-950'
              }`}
            >
              <Clock className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="text-xs sm:text-sm leading-relaxed">
                <span className="font-extrabold">تنبيه الوقت والحالة: </span>
                <span>{selectedSunnah.timingAlert}</span>
              </div>
            </div>
          )}

          {/* Explanation & Practical Application */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            <section className="space-y-2">
              <h3 className={`text-sm font-extrabold ${emeraldAccentText}`}>
                الشرح المبسّط لمعنى السُنّة
              </h3>
              <p className="text-sm sm:text-[15px] leading-8">
                {selectedSunnah.explanation}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className={`text-sm font-extrabold ${emeraldAccentText}`}>
                كيفية تطبيقها عملياً
              </h3>
              <p className="text-sm sm:text-[15px] leading-8">
                {selectedSunnah.howToApply}
              </p>
            </section>
          </div>

          {/* Prophetic Hadith Quotation */}
          <section
            className={`p-5 sm:p-6 rounded-2xl border space-y-3 ${
              isDark
                ? 'bg-[#141210] border-white/10'
                : 'bg-[#f7f4ec] border-stone-200'
            }`}
          >
            <div className={`text-xs font-bold ${emeraldAccentText}`}>
              الحديث النبوي الشريف الدال عليها
            </div>
            <blockquote className="text-base sm:text-lg font-bold leading-loose font-serif">
              «{selectedSunnah.hadithText}»
            </blockquote>
            <div className={`text-xs font-semibold ${mutedText}`}>
              الراوي الصحابي: {selectedSunnah.companion}
            </div>
          </section>

          {/* Scholarly Documentation Table (Definition List) */}
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold">التوثيق الحديثي والتخريج</h3>
            <dl className="divide-y divide-stone-200/80 dark:divide-white/10 border-t border-b border-stone-200/80 dark:border-white/10 text-xs sm:text-sm">
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>الصحابي الراوي</dt>
                <dd className="sm:col-span-2 font-semibold">{selectedSunnah.companion}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>المصدر الأصلي</dt>
                <dd className="sm:col-span-2 font-semibold">{selectedSunnah.source}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>الكتاب والباب</dt>
                <dd className="sm:col-span-2">{selectedSunnah.bookAndChapter}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>رقم الحديث</dt>
                <dd className="sm:col-span-2 tabular-nums font-semibold">
                  {selectedSunnah.hadithNumber}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>درجة الصحة</dt>
                <dd className={`sm:col-span-2 font-extrabold ${emeraldAccentText}`}>
                  {selectedSunnah.grade}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className={`font-bold ${mutedText}`}>تخريج الحديث</dt>
                <dd className="sm:col-span-2 leading-relaxed">{selectedSunnah.takhrij}</dd>
              </div>
            </dl>
          </section>

          {/* Scholarly Difference (if applicable) */}
          {selectedSunnah.scholarlyDifference && (
            <section
              className={`p-4 sm:p-5 rounded-2xl border space-y-1.5 ${
                isDark
                  ? 'bg-white/[0.03] border-white/10'
                  : 'bg-stone-50 border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>تنبيه فقهي حول اختلاف العلماء المعتبر</span>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
                {selectedSunnah.scholarlyDifference}
              </p>
            </section>
          )}

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-stone-200/80 dark:border-white/10">
            <button
              type="button"
              disabled={!prevItem}
              onClick={() => prevItem && handleOpenSunnah(prevItem)}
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
              onClick={() => nextItem && handleOpenSunnah(nextItem)}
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

        {/* Share Modal */}
        {shareTarget && (
          <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div
              className={`w-full max-w-lg rounded-3xl border p-5 space-y-4 max-h-[92vh] overflow-y-auto ${surfaceCard}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">
                  مشاركة بطاقة السُنّة — ترجمان القرآن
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
                  جاري تجهيز بطاقة السُنّة بتصميم ترجمان القرآن...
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
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
   * MAIN LISTING, PROGRESS, DAILY REMINDER & ADMIN VIEW
   * ========================================================================== */
  return (
    <div className="space-y-5" dir="rtl">
      {/* Archival Section Header & Reading Progress */}
      <section className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${surfaceCard}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className={`text-xs font-bold ${emeraldAccentText}`}>
              موسوعة السُنّة النبوية العملية · {publishedItems.length} سُنّة موثقة بالأدلة الصحيحة
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance">
              100 سُنّة نبوية مهجورة
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              سنن نبوية ثابتة في الصحيحين والسنن قلّ العمل بها أو يُستحب إحياؤها في اليوم والليلة، موزعة على اثني عشر باباً مع التخريج والتطبيق العملي وبيان الخلاف المعتبر.
            </p>
          </div>

          {onSwitchToBidah && (
            <button
              type="button"
              onClick={onSwitchToBidah}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDark
                  ? 'border-rose-500/35 text-rose-300 hover:bg-rose-950/30'
                  : 'border-rose-300 text-rose-900 hover:bg-rose-50'
              }`}
            >
              الانتقال إلى «100 بدعة ومحذور شرعي»
            </button>
          )}
        </div>

        {/* Reading & Application Progress Strip */}
        <div className="space-y-2.5 pt-4 border-t border-stone-200/80 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <span className={emeraldAccentText}>
                المقروءة: {readCount} / {publishedItems.length} ({readPct}%)
              </span>
              <span aria-hidden="true" className={mutedText}>·</span>
              <span>المطبّقة عملياً: {appliedCount} سُنّة</span>
              <span aria-hidden="true" className={mutedText}>·</span>
              <span>المفضلة: {userState.favoriteIds.length}</span>
            </div>
            <span className={`text-[11px] ${mutedText}`}>
              12 باباً موضوعياً · تخريج موثق
            </span>
          </div>
          <div
            className={`h-2 rounded-full overflow-hidden ${
              isDark ? 'bg-white/10' : 'bg-stone-200'
            }`}
          >
            <div
              className="h-full bg-emerald-700 dark:bg-emerald-500 transition-all duration-300"
              style={{ width: `${readPct}%` }}
            />
          </div>
        </div>

        {/* Daily Sunnah Reminder Card */}
        {dailySunnah && (
          <div
            className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              isDark
                ? 'bg-[#141a16] border-emerald-500/25'
                : 'bg-[#f4f8f5] border-emerald-200/90'
            }`}
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {userState.dailyReminderEnabled ? (
                  <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : (
                  <BellOff className="w-4 h-4 opacity-60 shrink-0" />
                )}
                <span className={emeraldAccentText}>
                  سُنّة اليوم للتذكير ({userState.dailySunnahId ? 'محددة بواسطتك' : 'تتجدد يومياً'})
                </span>
                <span className={`tabular-nums ${mutedText}`}>
                  · رقم {dailySunnah.number}
                </span>
              </div>
              <div className="text-sm font-extrabold truncate">
                {dailySunnah.title}
              </div>
              <p className={`text-xs line-clamp-1 ${mutedText}`}>
                {dailySunnah.shortDescription}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenSunnah(dailySunnah)}
                className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                قراءة وتطبيق
              </button>
              <button
                type="button"
                onClick={() =>
                  setUserState((prev) => ({
                    ...prev,
                    dailyReminderEnabled: !prev.dailyReminderEnabled
                  }))
                }
                className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'border-white/15 text-stone-300 hover:bg-white/5'
                    : 'border-stone-300 text-stone-700 hover:bg-white'
                }`}
              >
                {userState.dailyReminderEnabled ? 'إيقاف التذكير' : 'تفعيل التذكير'}
              </button>
            </div>
          </div>
        )}

        {/* Sub-Navigation Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl ${
              isDark ? 'bg-black/35' : 'bg-stone-100'
            }`}
          >
            {(
              [
                { id: 'browse', label: 'تصفح ١٠٠ سُنّة' },
                { id: 'applied-log', label: `سجل التطبيق (${appliedCount})` },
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
              ] as Array<{ id: SunnahSubTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs'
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
                placeholder="ابحث باسم السُنّة أو الباب أو الصحابي..."
                className={`w-full pr-10 pl-3 py-2 rounded-xl border text-xs sm:text-sm outline-none transition-colors ${
                  isDark
                    ? 'bg-black/30 border-white/10 text-stone-100 placeholder:text-stone-500 focus:border-emerald-500/50'
                    : 'bg-white border-stone-200 text-stone-900 placeholder:text-stone-400 focus:border-emerald-600'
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
                  <Settings2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <span>
                    {editingId
                      ? 'تعديل سُنّة ومراجعة توثيقها'
                      : 'إضافة سُنّة نبوية جديدة ومراجعة مصدرها'}
                  </span>
                </h3>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  تُحفظ السُنن الجديدة في قائمة المراجعة افتراضياً للتحقق من صحة الحديث وتخريجه قبل النشر.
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
                <span>استعادة ١٠٠ سُنّة الأصلية</span>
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
              <div className="space-y-1">
                <label className="text-xs font-bold">اسم السُنّة *</label>
                <input
                  type="text"
                  required
                  value={adminForm.title}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">التصنيف (الباب)</label>
                <select
                  value={adminForm.category}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      category: e.target.value as SunnahCategoryId
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-[#12100e] border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  {SUNNAH_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold">وصف مختصر</label>
                <input
                  type="text"
                  value={adminForm.shortDescription}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      shortDescription: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">الشرح المبسط</label>
                <textarea
                  rows={2}
                  value={adminForm.explanation}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, explanation: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">كيفية التطبيق العملي</label>
                <textarea
                  rows={2}
                  value={adminForm.howToApply}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, howToApply: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold">نص الحديث النبوي *</label>
                <textarea
                  rows={2}
                  required
                  value={adminForm.hadithText}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, hadithText: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">اسم الصحابي الراوي</label>
                <input
                  type="text"
                  value={adminForm.companion}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, companion: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">المصدر الأصلي *</label>
                <input
                  type="text"
                  required
                  value={adminForm.source}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, source: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">الكتاب والباب</label>
                <input
                  type="text"
                  value={adminForm.bookAndChapter}
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      bookAndChapter: e.target.value
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">رقم الحديث ودرجة الصحة</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="رقم الحديث"
                    value={adminForm.hadithNumber}
                    onChange={(e) =>
                      setAdminForm((p) => ({
                        ...p,
                        hadithNumber: e.target.value
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                      isDark
                        ? 'bg-black/30 border-white/10'
                        : 'bg-white border-stone-300'
                    }`}
                  />
                  <select
                    value={adminForm.grade}
                    onChange={(e) =>
                      setAdminForm((p) => ({
                        ...p,
                        grade: e.target.value as SunnahHadithGrade
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                      isDark
                        ? 'bg-[#12100e] border-white/10'
                        : 'bg-white border-stone-300'
                    }`}
                  >
                    <option value="متفق عليه">متفق عليه</option>
                    <option value="صحيح">صحيح</option>
                    <option value="حسن صحيح">حسن صحيح</option>
                    <option value="حسن">حسن</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold">تخريج الحديث</label>
                <input
                  type="text"
                  value={adminForm.takhrij}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, takhrij: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">تنبيه وقت أو حالة (اختياري)</label>
                <input
                  type="text"
                  value={adminForm.timingAlert || ''}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, timingAlert: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-black/30 border-white/10'
                      : 'bg-white border-stone-300'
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
                    isDark
                      ? 'bg-[#12100e] border-white/10'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  <option value="pending">قيد المراجعة (تدقيق المصدر أولاً)</option>
                  <option value="published">معتمدة ومنشورة</option>
                </select>
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingId ? 'حفظ التعديلات' : 'حفظ السُنّة'}</span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setAdminForm(EMPTY_FORM);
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
                سجل السنن للإدارة والمراجعة ({items.length})
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                {(['all', 'pending', 'published'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAdminFilter(st)}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      adminFilter === st
                        ? 'bg-emerald-800 text-white'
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
                        {categoryMap[item.category]} · {item.source} · {item.grade} ·{' '}
                        {item.status === 'published' ? 'منشورة' : 'قيد المراجعة'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleApproveSunnah(item.id)}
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
                        onClick={() => handleDeleteSunnah(item.id)}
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
          {/* 12 Thematic Category Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : isDark
                  ? 'bg-[#1b1916] border-white/10 text-stone-300 hover:border-emerald-500/40'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-emerald-600'
              }`}
            >
              جميع الأبواب ({publishedItems.length})
            </button>
            {SUNNAH_CATEGORIES.map((cat) => {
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
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : isDark
                      ? 'bg-[#1b1916] border-white/10 text-stone-300 hover:border-emerald-500/40'
                      : 'bg-white border-stone-200 text-stone-700 hover:border-emerald-600'
                  }`}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Results Grid (Numbered Cards 1 to 100) */}
          {filteredItems.length === 0 ? (
            <div className={`rounded-3xl border p-10 text-center space-y-2 ${surfaceCard}`}>
              <BookOpen className="w-8 h-8 mx-auto opacity-40" />
              <div className="text-sm font-extrabold">
                لا توجد سنن مطابقة للبحث أو التصفية الحالية
              </div>
              <p className={`text-xs ${mutedText}`}>
                {activeTab === 'applied-log'
                  ? 'اضغط على «طبّقت هذه السُنّة» داخل أي بطاقة لتبدأ بناء سجل تطبيقك العملي.'
                  : activeTab === 'favorites'
                  ? 'يمكنك حفظ أي سُنّة في المفضلة للرجوع السريع إليها.'
                  : 'جرّب تغيير كلمات البحث أو عرض جميع الأبواب.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredItems.map((item) => {
                const isRead = userState.readIds.includes(item.id);
                const isFav = userState.favoriteIds.includes(item.id);
                const applied = userState.appliedLog[item.id];

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenSunnah(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenSunnah(item);
                      }
                    }}
                    className={`rounded-2xl border p-4 sm:p-5 text-right transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      isDark
                        ? 'bg-[#1b1916] border-white/10 hover:border-emerald-500/40'
                        : 'bg-[#fdfcf8] border-stone-200 hover:border-emerald-600/50'
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Quiet Top Metadata Row (Zero-Pill Discipline) */}
                      <div className="flex items-center justify-between gap-2">
                        <div className={`flex items-center gap-1.5 text-[11px] font-bold ${mutedText}`}>
                          <span className={`tabular-nums text-xs font-extrabold ${emeraldAccentText}`}>
                            {String(item.number).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{categoryMap[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.grade}</span>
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
                            aria-label="مشاركة السُنّة"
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
                        {item.shortDescription}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-200/70 dark:border-white/8 text-[11px]">
                      <span className={`truncate ${mutedText}`}>
                        {item.source} · {item.companion}
                      </span>

                      <div className="flex items-center gap-2 shrink-0 font-bold">
                        {applied ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            مطبّقة ({applied.count})
                          </span>
                        ) : isRead ? (
                          <span className={mutedText}>مقروءة</span>
                        ) : null}
                        <span className={emeraldAccentText}>التفاصيل</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Share Card Modal (from Listing) */}
      {shareTarget && (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-3xl border p-5 space-y-4 max-h-[92vh] overflow-y-auto ${surfaceCard}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                مشاركة بطاقة السُنّة — ترجمان القرآن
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
                جاري تجهيز بطاقة السُنّة بتصميم ترجمان القرآن...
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
                className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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

export default Sunnah100Section;
