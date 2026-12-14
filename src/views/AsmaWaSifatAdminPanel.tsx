import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Plus,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  BookOpen,
  FileCheck2,
  Save,
  Trash2,
  Search
} from 'lucide-react';
import { Theme } from '../types';
import {
  ASMA_CARD_PALETTE,
  ASMA_PALETTE_CYCLE,
  AsmaEntry,
  HadithGradeOption,
  LicensingStatusOption,
  ScholarProfile,
  VERIFICATION_STATUS_META,
  VerificationStatus,
  normalizeAsmaArabic
} from '../data/asmaWaSifatTypes';
import { Language, getLanguageDir, isRtlLanguage } from '../utils/i18n';
import { ADMIN_PANEL_I18N, formatAsmaNumber } from '../utils/asmaI18n';

interface AsmaWaSifatAdminPanelProps {
  theme: Theme;
  language?: Language;
  allEntries: AsmaEntry[];
  scholars: ScholarProfile[];
  onSaveEntry: (entry: AsmaEntry) => void;
  onDeleteCustomEntry: (id: string) => void;
  onAddScholarQuote: (
    scholarId: string,
    payload: {
      topic: string;
      quoteText: string;
      bookTitle: string;
      citationDetails: string;
    }
  ) => void;
  onAddScholarBook: (
    scholarId: string,
    payload: {
      title: string;
      focus: string;
      editionInfo: string;
      licensingNote: string;
    }
  ) => void;
  onClose: () => void;
}

const SECTION_LABELS: Record<AsmaEntry['section'], string> = {
  names: 'أسماء الله الحسنى',
  dhatiyyah: 'الصفات الذاتية',
  filiyyah: 'الصفات الفعلية',
  khabariyyah: 'الصفات الخبرية',
  nafiy: 'ما نفاه الله عن نفسه',
  rules: 'قواعد وأصول الأسماء والصفات'
};

const HADITH_GRADES: HadithGradeOption[] = [
  'متفق عليه (رواه البخاري ومسلم)',
  'صحيح (رواه البخاري)',
  'صحيح (رواه مسلم)',
  'صحيح (رواه أصحاب السنن أو أحمد وصححه الألباني)',
  'لم يثبت دليل خاص من السنة واكتُفي بالقرآن',
  'قيد التحقق'
];

const LICENSING_OPTIONS: LicensingStatusOption[] = [
  'نص شرعي (قرآن وسنة) مع شرح تعليمي أصلي موجز',
  'نقل موجز موثق من كتاب تراثي محقق مع بيان المصدر',
  'بيانات الكتاب والمرجع فقط (بدون نسخ نص طويل)',
  'قيد التحقق من الترخيص'
];

export const AsmaWaSifatAdminPanel: React.FC<AsmaWaSifatAdminPanelProps> = ({
  theme,
  language = 'ar',
  allEntries,
  scholars,
  onSaveEntry,
  onDeleteCustomEntry,
  onAddScholarQuote,
  onAddScholarBook,
  onClose
}) => {
  const isDark = theme === 'dark';
  const isRtl = isRtlLanguage(language);
  const dir = getLanguageDir(language);
  const tAdmin = ADMIN_PANEL_I18N[language] || ADMIN_PANEL_I18N.ar;

  const [activeAdminTab, setActiveAdminTab] = useState<
    'entries' | 'editor' | 'scholar-contrib'
  >('entries');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [sectionFilter, setSectionFilter] = useState<'all' | AsmaEntry['section']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Entry editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formSection, setFormSection] = useState<AsmaEntry['section']>('names');
  const [formTitle, setFormTitle] = useState('');
  const [formCategoryLabel, setFormCategoryLabel] = useState('أسماء الرحمة واللطف والإحسان');
  const [formLinguistic, setFormLinguistic] = useState('');
  const [formShariah, setFormShariah] = useState('');
  const [formPerfection, setFormPerfection] = useState('');
  const [formIkhtilaf, setFormIkhtilaf] = useState('');
  const [formQuranText, setFormQuranText] = useState('');
  const [formQuranSurah, setFormQuranSurah] = useState('');
  const [formQuranAyah, setFormQuranAyah] = useState('');
  const [formSunnahText, setFormSunnahText] = useState('');
  const [formSunnahTakhrij, setFormSunnahTakhrij] = useState('');
  const [formSunnahGrade, setFormSunnahGrade] = useState<HadithGradeOption>(
    'لم يثبت دليل خاص من السنة واكتُفي بالقرآن'
  );
  const [formScholarName, setFormScholarName] = useState(scholars[0]?.shortName ?? 'ابن تيمية');
  const [formBookTitle, setFormBookTitle] = useState('');
  const [formBookEdition, setFormBookEdition] = useState('');
  const [formScholarType, setFormScholarType] = useState<
    'documented-quote' | 'educational-summary'
  >('educational-summary');
  const [formScholarText, setFormScholarText] = useState('');
  const [formBenefitsText, setFormBenefitsText] = useState('');
  const [formLicensingNote, setFormLicensingNote] = useState<LicensingStatusOption>(
    'نص شرعي (قرآن وسنة) مع شرح تعليمي أصلي موجز'
  );
  const [formHadithVerified, setFormHadithVerified] = useState(false);
  const [formCopyrightVerified, setFormCopyrightVerified] = useState(false);
  const [formStatus, setFormStatus] = useState<VerificationStatus>('draft');

  // Scholar quote / book contribution state
  const [selectedScholarId, setSelectedScholarId] = useState<string>(
    scholars[0]?.id ?? 'ibn-taymiyyah'
  );
  const [contribMode, setContribMode] = useState<'quote' | 'book'>('quote');
  const [quoteTopic, setQuoteTopic] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [quoteBook, setQuoteBook] = useState('');
  const [quoteCitation, setQuoteCitation] = useState('');
  const [bookTitleInput, setBookTitleInput] = useState('');
  const [bookFocusInput, setBookFocusInput] = useState('');
  const [bookEditionInput, setBookEditionInput] = useState('');
  const [bookLicenseInput, setBookLicenseInput] = useState(
    'كتاب تراثي محقق — نقول موجزة موثقة وبيانات مرجعية'
  );

  const statusCounts = useMemo(() => {
    const counts: Record<VerificationStatus, number> = {
      draft: 0,
      'scientific-review': 0,
      'copyright-review': 0,
      published: 0,
      incomplete: 0
    };
    allEntries.forEach((item) => {
      counts[item.status] += 1;
    });
    return counts;
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const norm = normalizeAsmaArabic(searchQuery);
    return allEntries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (sectionFilter !== 'all' && item.section !== sectionFilter) return false;
      if (!norm) return true;
      const hay = normalizeAsmaArabic(
        `${item.title} ${item.categoryLabel} ${item.shariahMeaning}`
      );
      return hay.includes(norm);
    });
  }, [allEntries, statusFilter, sectionFilter, searchQuery]);

  const resetEditor = () => {
    setEditingId(null);
    setFormSection('names');
    setFormTitle('');
    setFormCategoryLabel('أسماء الرحمة واللطف والإحسان');
    setFormLinguistic('');
    setFormShariah('');
    setFormPerfection('');
    setFormIkhtilaf('');
    setFormQuranText('');
    setFormQuranSurah('');
    setFormQuranAyah('');
    setFormSunnahText('');
    setFormSunnahTakhrij('');
    setFormSunnahGrade('لم يثبت دليل خاص من السنة واكتُفي بالقرآن');
    setFormScholarName(scholars[7]?.shortName ?? 'ابن تيمية');
    setFormBookTitle('');
    setFormBookEdition('');
    setFormScholarType('educational-summary');
    setFormScholarText('');
    setFormBenefitsText('');
    setFormLicensingNote('نص شرعي (قرآن وسنة) مع شرح تعليمي أصلي موجز');
    setFormHadithVerified(false);
    setFormCopyrightVerified(false);
    setFormStatus('draft');
  };

  const openEditorForEntry = (entry: AsmaEntry) => {
    setEditingId(entry.id);
    setFormSection(entry.section);
    setFormTitle(entry.title);
    setFormCategoryLabel(entry.categoryLabel);
    setFormLinguistic(entry.linguisticMeaning ?? '');
    setFormShariah(entry.shariahMeaning);
    setFormPerfection(entry.perfectionAttributes ?? entry.negationImpliesPerfection ?? '');
    setFormIkhtilaf(entry.scholarlyNoteOnIkhtilaf ?? '');
    setFormQuranText(entry.quranEvidence[0]?.text ?? '');
    setFormQuranSurah(entry.quranEvidence[0]?.surah ?? '');
    setFormQuranAyah(entry.quranEvidence[0]?.ayahNumber ?? '');
    setFormSunnahText(entry.sunnahEvidence?.[0]?.text ?? '');
    setFormSunnahTakhrij(entry.sunnahEvidence?.[0]?.takhrij ?? '');
    const existingGrade = entry.sunnahEvidence?.[0]?.grade;
    setFormSunnahGrade(
      HADITH_GRADES.includes(existingGrade as HadithGradeOption)
        ? (existingGrade as HadithGradeOption)
        : entry.sunnahEvidence && entry.sunnahEvidence.length > 0
        ? 'صحيح (رواه أصحاب السنن أو أحمد وصححه الألباني)'
        : 'لم يثبت دليل خاص من السنة واكتُفي بالقرآن'
    );
    setFormScholarName(entry.scholarExplanations[0]?.scholarName ?? 'ابن تيمية');
    setFormBookTitle(entry.scholarExplanations[0]?.bookTitle ?? entry.sources[0]?.bookTitle ?? '');
    setFormBookEdition(
      entry.scholarExplanations[0]?.referenceDetails ?? entry.sources[0]?.editionInfo ?? ''
    );
    setFormScholarType(entry.scholarExplanations[0]?.type ?? 'educational-summary');
    setFormScholarText(entry.scholarExplanations[0]?.text ?? '');
    setFormBenefitsText(entry.faithBenefits.join('\n'));
    setFormLicensingNote(
      LICENSING_OPTIONS.includes(entry.sources[0]?.licensingNote as LicensingStatusOption)
        ? (entry.sources[0]?.licensingNote as LicensingStatusOption)
        : 'نص شرعي (قرآن وسنة) مع شرح تعليمي أصلي موجز'
    );
    setFormHadithVerified(entry.hadithVerified);
    setFormCopyrightVerified(entry.copyrightVerified);
    setFormStatus(entry.status);
    setFeedbackBanner(null);
    setActiveAdminTab('editor');
  };

  const handleSaveEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackBanner(null);

    const trimmedTitle = formTitle.trim();
    const trimmedShariah = formShariah.trim();
    if (!trimmedTitle) {
      setFeedbackBanner({ type: 'error', text: 'يرجى إدخال اسم الله أو الصفة أو العنوان.' });
      return;
    }

    // 1. منع تكرار الأسماء والمواد في نفس القسم
    const normTitle = normalizeAsmaArabic(trimmedTitle);
    const duplicateTitle = allEntries.find(
      (item) =>
        item.id !== editingId &&
        item.section === formSection &&
        normalizeAsmaArabic(item.title) === normTitle
    );
    if (duplicateTitle) {
      setFeedbackBanner({
        type: 'error',
        text: `تنبيه منع التكرار: العنوان «${duplicateTitle.title}» موجود مسبقاً في قسم «${SECTION_LABELS[formSection]}». يرجى تعديل المادة القائمة بدلاً من تكرارها.`
      });
      return;
    }

    // 2. منع تكرار النقل العلمي حرفياً في نفس القسم
    const normQuote = normalizeAsmaArabic(formScholarText);
    if (normQuote.length >= 25) {
      const duplicateQuote = allEntries.find(
        (item) =>
          item.id !== editingId &&
          item.scholarExplanations.some((sc) => normalizeAsmaArabic(sc.text) === normQuote)
      );
      if (duplicateQuote) {
        setFeedbackBanner({
          type: 'error',
          text: `تنبيه منع التكرار: النص العلمي المدخل مكرر بالفعل في بطاقة «${duplicateQuote.title}».`
        });
        return;
      }
    }

    const hasQuran = formQuranText.trim().length > 0 && formQuranSurah.trim().length > 0;
    const hasSunnah = formSunnahText.trim().length > 0 && formSunnahTakhrij.trim().length > 0;

    // 3. التحقق الصارم قبل النشر: لا تُنشر مادة غير مكتملة أو غير موثقة
    if (formStatus === 'published') {
      const missingReasons: string[] = [];
      if (!trimmedShariah) missingReasons.push('المعنى الشرعي');
      if (!hasQuran && !hasSunnah)
        missingReasons.push('دليل ثابت واحد على الأقل من القرآن أو السنة الصحيحة');
      if (hasSunnah && formSunnahGrade === 'قيد التحقق')
        missingReasons.push('بيان درجة الحديث الصحيح بدلاً من «قيد التحقق»');
      if (!formBookTitle.trim() || !formScholarText.trim())
        missingReasons.push('شرح العلماء وتوثيق اسم الكتاب المصدر');
      if (!formHadithVerified) missingReasons.push('اعتماد مراجعة صحة الأدلة والأحاديث');
      if (!formCopyrightVerified || formLicensingNote === 'قيد التحقق من الترخيص')
        missingReasons.push('اعتماد مراجعة حقوق النشر والترخيص');

      if (missingReasons.length > 0) {
        setFeedbackBanner({
          type: 'error',
          text: `لا يمكن نشر المادة كـ«موثقة وجاهزة للنشر» قبل استكمال: ${missingReasons.join('، ')}. احفظها بحالة «قيد المراجعة العلمية» أو «غير مكتملة» حتى تكتمل.`
        });
        return;
      }
    }

    const existing = editingId ? allEntries.find((i) => i.id === editingId) : undefined;
    const benefitsList = formBenefitsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const newEntry: AsmaEntry = {
      id: editingId ?? `custom-asma-${Date.now()}`,
      section: formSection,
      title: trimmedTitle,
      subtitle: formCategoryLabel.trim() || SECTION_LABELS[formSection],
      categoryLabel: formCategoryLabel.trim() || SECTION_LABELS[formSection],
      cardColor:
        existing?.cardColor ??
        ASMA_PALETTE_CYCLE[allEntries.length % ASMA_PALETTE_CYCLE.length],
      linguisticMeaning: formLinguistic.trim() || undefined,
      shariahMeaning: trimmedShariah || 'قيد استكمال البيان الشرعي.',
      perfectionAttributes:
        formSection !== 'nafiy' ? formPerfection.trim() || undefined : undefined,
      negationImpliesPerfection:
        formSection === 'nafiy' ? formPerfection.trim() || undefined : undefined,
      scholarlyNoteOnIkhtilaf: formIkhtilaf.trim() || undefined,
      quranEvidence: hasQuran
        ? [
            {
              text: formQuranText.trim(),
              surah: formQuranSurah.trim(),
              ayahNumber: formQuranAyah.trim() || '—'
            }
          ]
        : [],
      sunnahEvidence: hasSunnah
        ? [
            {
              text: formSunnahText.trim(),
              takhrij: formSunnahTakhrij.trim(),
              grade: formSunnahGrade
            }
          ]
        : undefined,
      scholarExplanations: formScholarText.trim()
        ? [
            {
              scholarId: scholars.find((s) => s.shortName === formScholarName)?.id,
              scholarName: formScholarName.trim() || 'من أقوال أهل العلم',
              bookTitle: formBookTitle.trim() || 'مرجع قيد التوثيق',
              referenceDetails: formBookEdition.trim() || 'بيان الطبعة والموضع',
              type: formScholarType,
              text: formScholarText.trim()
            }
          ]
        : [],
      faithBenefits: benefitsList.length > 0 ? benefitsList : ['تعظيم الله تعالى والتعبد بمقتضى أسمائه وصفاته.'],
      sources: [
        {
          bookTitle: formBookTitle.trim() || 'مرجع قيد التوثيق',
          author: formScholarName.trim() || 'أهل العلم',
          editionInfo: formBookEdition.trim() || 'طبعة محققة',
          licensingNote: formLicensingNote
        }
      ],
      evidenceOrigin:
        hasQuran && hasSunnah
          ? 'quran-and-sunnah'
          : hasQuran
          ? 'quran-only'
          : 'sunnah-only',
      status: formStatus,
      hadithVerified: formHadithVerified,
      copyrightVerified: formCopyrightVerified,
      updatedAt: new Date().toLocaleDateString('ar-SA'),
      isCustom: existing ? existing.isCustom : true
    };

    onSaveEntry(newEntry);
    setFeedbackBanner({
      type: 'success',
      text:
        formStatus === 'published'
          ? `تم حفظ وتوثيق ونشر «${newEntry.title}» بنجاح في الموسوعة.`
          : `تم حفظ «${newEntry.title}» بحالة «${VERIFICATION_STATUS_META[formStatus].label}» (لا تظهر للعموم قبل اكتمال التوثيق والنشر).`
    });
    resetEditor();
    setActiveAdminTab('entries');
  };

  const handleScholarContribSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackBanner(null);
    const targetScholar = scholars.find((s) => s.id === selectedScholarId);
    if (!targetScholar) return;

    if (contribMode === 'quote') {
      if (!quoteTopic.trim() || !quoteText.trim() || !quoteBook.trim() || !quoteCitation.trim()) {
        setFeedbackBanner({
          type: 'error',
          text: 'يجب استكمال الموضوع، نص القول الموثق، اسم الكتاب، وموضع العزو (الجزء/الصفحة/الباب) لمنع النسبة غير الموثقة.'
        });
        return;
      }
      const normQ = normalizeAsmaArabic(quoteText);
      const isDup = targetScholar.documentedQuotes.some(
        (q) => normalizeAsmaArabic(q.quoteText) === normQ
      );
      if (isDup) {
        setFeedbackBanner({
          type: 'error',
          text: 'هذا النقل مسجّل مسبقاً في بطاقة العالم المختار؛ تم منع التكرار.'
        });
        return;
      }
      onAddScholarQuote(selectedScholarId, {
        topic: quoteTopic.trim(),
        quoteText: quoteText.trim(),
        bookTitle: quoteBook.trim(),
        citationDetails: quoteCitation.trim()
      });
      setQuoteTopic('');
      setQuoteText('');
      setQuoteBook('');
      setQuoteCitation('');
      setFeedbackBanner({
        type: 'success',
        text: `تمت إضافة النقل الموثق إلى بطاقة «${targetScholar.shortName}» بنجاح.`
      });
    } else {
      if (!bookTitleInput.trim() || !bookFocusInput.trim() || !bookEditionInput.trim()) {
        setFeedbackBanner({
          type: 'error',
          text: 'يرجى إدخال عنوان الكتاب وموضوعه وبيانات الطبعة والناشر.'
        });
        return;
      }
      const normB = normalizeAsmaArabic(bookTitleInput);
      const isDupBook = targetScholar.keyBooks.some(
        (b) => normalizeAsmaArabic(b.title) === normB
      );
      if (isDupBook) {
        setFeedbackBanner({
          type: 'error',
          text: 'هذا الكتاب مسجل مسبقاً في قائمة مؤلفات هذا العالم؛ تم منع التكرار.'
        });
        return;
      }
      onAddScholarBook(selectedScholarId, {
        title: bookTitleInput.trim(),
        focus: bookFocusInput.trim(),
        editionInfo: bookEditionInput.trim(),
        licensingNote: bookLicenseInput.trim()
      });
      setBookTitleInput('');
      setBookFocusInput('');
      setBookEditionInput('');
      setFeedbackBanner({
        type: 'success',
        text: `تمت إضافة الكتاب المرجعي إلى بطاقة «${targetScholar.shortName}» بنجاح.`
      });
    }
  };

  const surfaceCls = isDark
    ? 'bg-[#191714] border-white/10 text-stone-100'
    : 'bg-white border-stone-200 text-stone-900';

  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-emerald-500'
    : 'w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-700';

  return (
    <div className="space-y-5" dir={dir}>
      {/* Admin Header */}
      <div className={`rounded-3xl border p-5 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className={`p-2.5 rounded-xl border cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-200'
                  : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-800'
              }`}
              title={tAdmin.returnToEncyclopedia}
            >
              <ArrowRight className={`w-5 h-5 ${isRtl ? '' : 'rotate-180'}`} />
            </button>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold">
                {tAdmin.title}
              </h2>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                {tAdmin.desc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetEditor();
              setFeedbackBanner(null);
              setActiveAdminTab('editor');
            }}
            style={{ backgroundColor: ASMA_CARD_PALETTE.green }}
            className="px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold flex items-center gap-2 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tAdmin.addNew}</span>
          </button>
        </div>

        {/* Status Summary Strip (clean unboxed metrics) */}
        <div
          className={`mt-4 pt-4 border-t flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums ${
            isDark ? 'border-white/10 text-stone-300' : 'border-stone-200 text-stone-700'
          }`}
        >
          <span>
            {tAdmin.published}: <strong className="font-extrabold">{formatAsmaNumber(statusCounts.published, language)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tAdmin.draft}: <strong className="font-extrabold">{formatAsmaNumber(statusCounts.draft, language)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tAdmin.sciReview}:{' '}
            <strong className="font-extrabold">{formatAsmaNumber(statusCounts['scientific-review'], language)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tAdmin.copyReview}:{' '}
            <strong className="font-extrabold">{formatAsmaNumber(statusCounts['copyright-review'], language)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tAdmin.incomplete}: <strong className="font-extrabold">{formatAsmaNumber(statusCounts.incomplete, language)}</strong>
          </span>
        </div>

        {/* Segmented Admin Tabs */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            type="button"
            onClick={() => setActiveAdminTab('entries')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeAdminTab === 'entries'
                ? 'bg-[#1C3D7A] text-white'
                : isDark
                ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {tAdmin.tabEntries} ({formatAsmaNumber(allEntries.length, language)})
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('editor')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeAdminTab === 'editor'
                ? 'bg-[#06684E] text-white'
                : isDark
                ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {editingId
              ? (language === 'en' ? 'Edit Selected Entry' : language === 'tr' ? 'Seçili Maddeyi Düzenle' : language === 'ku' ? 'دەستکاریکردنی بابەتی دیاریکراو' : 'تعديل مادة محددة')
              : tAdmin.tabEditor}
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('scholar-contrib')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeAdminTab === 'scholar-contrib'
                ? 'bg-[#733B87] text-white'
                : isDark
                ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {tAdmin.tabScholars}
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`rounded-2xl border p-4 text-xs sm:text-sm font-bold flex items-start gap-2.5 ${
            feedbackBanner.type === 'success'
              ? isDark
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : isDark
              ? 'bg-rose-950/60 border-rose-700/60 text-rose-200'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {feedbackBanner.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedbackBanner.text}</span>
        </div>
      )}

      {/* TAB 1: ENTRIES LIST & STATUS MANAGEMENT */}
      {activeAdminTab === 'entries' && (
        <div className={`rounded-3xl border p-5 space-y-4 ${surfaceCls}`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3.5 top-3.5 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو الصفة أو المعنى..."
                className={`${inputCls} pr-10`}
              />
            </div>

            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as 'all' | AsmaEntry['section'])
              }
              className={inputCls}
            >
              <option value="all">جميع الأقسام</option>
              {(Object.keys(SECTION_LABELS) as AsmaEntry['section'][]).map((key) => (
                <option key={key} value={key}>
                  {SECTION_LABELS[key]}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | VerificationStatus)
              }
              className={inputCls}
            >
              <option value="all">جميع حالات المراجعة</option>
              {(Object.keys(VERIFICATION_STATUS_META) as VerificationStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {VERIFICATION_STATUS_META[st].label}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="divide-y divide-stone-200/70 dark:divide-white/10 max-h-[540px] overflow-y-auto">
            {filteredEntries.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-sm sm:text-base">{item.title}</h3>
                    <span
                      className={`text-xs ${
                        isDark ? 'text-stone-400' : 'text-stone-500'
                      }`}
                    >
                      · {SECTION_LABELS[item.section]}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-xs flex flex-wrap items-center gap-2 ${
                      isDark ? 'text-stone-400' : 'text-stone-600'
                    }`}
                  >
                    <span className="font-bold">
                      الحالة: {VERIFICATION_STATUS_META[item.status].label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      الأدلة والأحاديث: {item.hadithVerified ? 'مُتحقَّق منها' : 'تحتاج مراجعة'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      حقوق النشر: {item.copyrightVerified ? 'مُتحقَّق منها' : 'تحتاج مراجعة'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditorForEntry(item)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                      isDark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                        : 'border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-800'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>تعديل ومراجعة</span>
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCustomEntry(item.id);
                        setFeedbackBanner({
                          type: 'success',
                          text: `تم حذف المادة المضافة «${item.title}».`
                        });
                      }}
                      className="p-2 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="حذف المادة المضافة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {filteredEntries.length === 0 && (
              <div className="py-10 text-center text-sm opacity-70">
                لا توجد مواد مطابقة لمعايير البحث أو التصفية الحالية.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ADD / EDIT ENTRY FORM */}
      {activeAdminTab === 'editor' && (
        <form onSubmit={handleSaveEntrySubmit} className={`rounded-3xl border p-5 space-y-5 ${surfaceCls}`}>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-white/10">
            <h3 className="font-extrabold text-base">
              {editingId ? `تعديل وتدقيق: ${formTitle}` : 'إضافة اسم أو صفة أو قاعدة جديدة'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetEditor}
                className="text-xs font-bold underline cursor-pointer opacity-80 hover:opacity-100"
              >
                الانتقال لإضافة مادة جديدة
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">القسم العلمي</label>
              <select
                value={formSection}
                onChange={(e) => setFormSection(e.target.value as AsmaEntry['section'])}
                className={inputCls}
              >
                {(Object.keys(SECTION_LABELS) as AsmaEntry['section'][]).map((k) => (
                  <option key={k} value={k}>
                    {SECTION_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">اسم الله أو الصفة *</label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="مثال: الشكور أو صفة العلو..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">التصنيف الفرعي</label>
              <input
                type="text"
                value={formCategoryLabel}
                onChange={(e) => setFormCategoryLabel(e.target.value)}
                placeholder="مثال: أسماء الرحمة واللطف والإحسان"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">المعنى اللغوي (إن كان مناسباً)</label>
              <textarea
                rows={2}
                value={formLinguistic}
                onChange={(e) => setFormLinguistic(e.target.value)}
                placeholder="بيان أصل الكلمة في لغة العرب..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {formSection === 'nafiy'
                  ? 'كمال الضد الذي يتضمنه النفي'
                  : 'ما يتضمنه الاسم أو الصفة من صفات الكمال'}
              </label>
              <textarea
                rows={2}
                value={formPerfection}
                onChange={(e) => setFormPerfection(e.target.value)}
                placeholder="بيان صفة الكمال المقررة..."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">المعنى الشرعي كما قرره أهل العلم *</label>
            <textarea
              rows={3}
              value={formShariah}
              onChange={(e) => setFormShariah(e.target.value)}
              placeholder="المعنى الشرعي المنضبط وفق منهج أهل السنة والجماعة دون تمثيل أو تعطيل..."
              className={inputCls}
            />
          </div>

          {/* Quran & Sunnah Evidence */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="space-y-3">
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>الدليل من القرآن الكريم</span>
              </div>
              <textarea
                rows={2}
                value={formQuranText}
                onChange={(e) => setFormQuranText(e.target.value)}
                placeholder="نص الآية مضبوطاً بالرسم الصحيح..."
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={formQuranSurah}
                  onChange={(e) => setFormQuranSurah(e.target.value)}
                  placeholder="اسم السورة (مثال: سورة الحشر)"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={formQuranAyah}
                  onChange={(e) => setFormQuranAyah(e.target.value)}
                  placeholder="رقم الآية (مثال: ٢٣)"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>الدليل من السنة النبوية الصحيحة</span>
              </div>
              <textarea
                rows={2}
                value={formSunnahText}
                onChange={(e) => setFormSunnahText(e.target.value)}
                placeholder="نص الحديث الصحيح..."
                className={inputCls}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={formSunnahTakhrij}
                  onChange={(e) => setFormSunnahTakhrij(e.target.value)}
                  placeholder="التخريج (مثال: رواه مسلم ٢٦٧٧)"
                  className={inputCls}
                />
                <select
                  value={formSunnahGrade}
                  onChange={(e) => setFormSunnahGrade(e.target.value as HadithGradeOption)}
                  className={inputCls}
                >
                  {HADITH_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Scholar Commentary & Reference */}
          <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-extrabold">شرح العلماء المحققين وتوثيق المصدر</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={formScholarName}
                onChange={(e) => setFormScholarName(e.target.value)}
                className={inputCls}
              >
                {scholars.map((s) => (
                  <option key={s.id} value={s.shortName}>
                    {s.shortName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={formBookTitle}
                onChange={(e) => setFormBookTitle(e.target.value)}
                placeholder="اسم الكتاب المرجعي *"
                className={inputCls}
              />
              <input
                type="text"
                value={formBookEdition}
                onChange={(e) => setFormBookEdition(e.target.value)}
                placeholder="الجزء / الصفحة / الطبعة *"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={formScholarType}
                onChange={(e) =>
                  setFormScholarType(
                    e.target.value as 'documented-quote' | 'educational-summary'
                  )
                }
                className={inputCls}
              >
                <option value="educational-summary">شرح تعليمي موجز مستفاد من كلام العالم</option>
                <option value="documented-quote">نقل نصي موثق من كتاب العالم</option>
              </select>
              <select
                value={formLicensingNote}
                onChange={(e) => setFormLicensingNote(e.target.value as LicensingStatusOption)}
                className={inputCls}
              >
                {LICENSING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              value={formScholarText}
              onChange={(e) => setFormScholarText(e.target.value)}
              placeholder="نص الشرح أو النقل الموثق من كلام العالم..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                الفوائد الإيمانية والتربوية (سطر لكل فائدة)
              </label>
              <textarea
                rows={3}
                value={formBenefitsText}
                onChange={(e) => setFormBenefitsText(e.target.value)}
                placeholder="اكتب كل فائدة في سطر مستقل..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                بيان الخلاف المعتبر (اختياري — للأمانة العلمية)
              </label>
              <textarea
                rows={3}
                value={formIkhtilaf}
                onChange={(e) => setFormIkhtilaf(e.target.value)}
                placeholder="إن وجد خلاف معتبر بين أهل العلم فاذكره بأمانة هنا..."
                className={inputCls}
              />
            </div>
          </div>

          {/* Scientific & Copyright Verification Gates */}
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              isDark ? 'bg-black/25 border-white/10' : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
              <span>بوابة المراجعة العلمية وحقوق النشر وحالة المادة</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formHadithVerified}
                  onChange={(e) => setFormHadithVerified(e.target.checked)}
                  className="mt-1 accent-emerald-700"
                />
                <span>
                  أُقرّ بمراجعة صحة الآيات والأحاديث والتخريج، وخلوّ المادة من أي حديث ضعيف أو موضوع أو نسبة غير موثقة.
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formCopyrightVerified}
                  onChange={(e) => setFormCopyrightVerified(e.target.checked)}
                  className="mt-1 accent-emerald-700"
                />
                <span>
                  أُقرّ بمراجعة حقوق النشر والترخيص، وأن الشرح تعليمي أصلي موجز أو نقل موجز موثق المصدر دون نسخ محمي.
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-1">
              <div>
                <label className="block text-xs font-bold mb-1.5">حالة المادة</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as VerificationStatus)}
                  className={inputCls}
                >
                  {(Object.keys(VERIFICATION_STATUS_META) as VerificationStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {VERIFICATION_STATUS_META[st].label}
                      </option>
                    )
                  )}
                </select>
              </div>

              <button
                type="submit"
                style={{ backgroundColor: ASMA_CARD_PALETTE.green }}
                className="px-5 py-2.5 rounded-xl text-white text-sm font-extrabold flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: ADD SCHOLAR QUOTE OR BOOK REFERENCE */}
      {activeAdminTab === 'scholar-contrib' && (
        <form
          onSubmit={handleScholarContribSubmit}
          className={`rounded-3xl border p-5 space-y-4 ${surfaceCls}`}
        >
          <h3 className="font-extrabold text-base">
            إضافة نقول موثقة أو كتب ومصادر لبطاقات العلماء الـ ١٤
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1.5">اختر العالم</label>
              <select
                value={selectedScholarId}
                onChange={(e) => setSelectedScholarId(e.target.value)}
                className={inputCls}
              >
                {scholars.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.fullName} ({sc.deathHijri})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">نوع الإضافة</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setContribMode('quote')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                    contribMode === 'quote'
                      ? 'bg-[#733B87] text-white'
                      : isDark
                      ? 'bg-white/5 text-stone-300'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  نقل موثق من كتبه
                </button>
                <button
                  type="button"
                  onClick={() => setContribMode('book')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                    contribMode === 'book'
                      ? 'bg-[#1C3D7A] text-white'
                      : isDark
                      ? 'bg-white/5 text-stone-300'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  كتاب ومصدر علمي
                </button>
              </div>
            </div>
          </div>

          {contribMode === 'quote' ? (
            <div className="space-y-3">
              <input
                type="text"
                value={quoteTopic}
                onChange={(e) => setQuoteTopic(e.target.value)}
                placeholder="موضوع النقل (مثال: إثبات صفة العلو أو الكلام)..."
                className={inputCls}
              />
              <textarea
                rows={3}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="نص القول الموثق من كتاب العالم..."
                className={inputCls}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={quoteBook}
                  onChange={(e) => setQuoteBook(e.target.value)}
                  placeholder="اسم الكتاب المصدر *"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={quoteCitation}
                  onChange={(e) => setQuoteCitation(e.target.value)}
                  placeholder="الجزء والصفحة والطبعة *"
                  className={inputCls}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={bookTitleInput}
                onChange={(e) => setBookTitleInput(e.target.value)}
                placeholder="عنوان الكتاب في باب الأسماء والصفات *"
                className={inputCls}
              />
              <input
                type="text"
                value={bookFocusInput}
                onChange={(e) => setBookFocusInput(e.target.value)}
                placeholder="نبذة عن موضوع الكتاب وصلته بالأسماء والصفات *"
                className={inputCls}
              />
              <input
                type="text"
                value={bookEditionInput}
                onChange={(e) => setBookEditionInput(e.target.value)}
                placeholder="بيانات التحقيق والطبعة والناشر *"
                className={inputCls}
              />
              <input
                type="text"
                value={bookLicenseInput}
                onChange={(e) => setBookLicenseInput(e.target.value)}
                placeholder="حالة الترخيص وحقوق النشر"
                className={inputCls}
              />
            </div>
          )}

          <button
            type="submit"
            style={{ backgroundColor: ASMA_CARD_PALETTE.purple }}
            className="px-5 py-2.5 rounded-xl text-white text-sm font-extrabold flex items-center gap-2 hover:opacity-95 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>حفظ وتوثيق في بطاقة العالم</span>
          </button>
        </form>
      )}
    </div>
  );
};
