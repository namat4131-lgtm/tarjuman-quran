import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import {
  ANGEL_VERIFICATION_TIERS,
  AngelHadithEvidence,
  AngelQuranEvidence,
  AngelRecord,
  AngelVerificationTier
} from '../data/angelsEncyclopediaData';
import {
  SAHABA_CATEGORIES,
  SahabaCategoryId,
  SahabaRecord,
  normalizeSahabaSearchText
} from '../data/sahabaEncyclopediaTypes';
import { verifyOwnerAccountIdentity } from '../utils/authService';

interface KidsEncyclopediaAdminManagerProps {
  theme: 'dark' | 'light';
  ownerToken?: string;
  initialSection?: 'angels' | 'sahaba';
}

const SAMPLE_SAHABA_JSON = JSON.stringify(
  [
    {
      fullName: 'أبو دجانة سماك بن خرشة الساعدي الخزرجي الأنصاري',
      shortName: 'أبو دجانة الأنصاري',
      gender: 'male',
      categories: ['men', 'ansar', 'badr', 'famous-titles'],
      kunyah: 'أبو دجانة',
      laqab: 'صاحب العصابة الحمراء وسيف رسول الله ﷺ يوم أحد',
      laqabReason: 'أخذ سيف رسول الله ﷺ بحقه يوم أحد وقاتل به بشجاعة نادرة.',
      lineageAndTribe: 'من بني ساعدة من الخزرج من الأنصار.',
      birthYear: 'نحو ٣٠ قبل الهجرة',
      birthPlace: 'المدينة المنورة',
      islamStory: 'أسلم مع الأنصار مبكراً وشهد بدراً وأحداً وسائر المشاهد.',
      majorStances: 'ثبت حول النبي ﷺ يوم أحد يتلقى السهام بظهره، وشارك في حروب الردة حتى استشهد يوم اليمامة.',
      battlesAndParticipation: 'شهد بدراً وأحداً والخندق وخيبر وحنيناً واليمامة.',
      verifiedVirtues: 'أعطاه النبي ﷺ سيفه يوم أحد حين قال: من يأخذ هذا السيف بحقه؟',
      hadithCountNumber: 2,
      hadithCountNote: 'له خبره الشهير في صحيح مسلم وكتب السير.',
      teachersAndStudents: 'صحب النبي ﷺ وتعلم منه الشجاعة والثبات.',
      children: 'خالد وغيره كما ذكر أهل الأنساب.',
      deathPlace: 'اليمامة',
      deathYear: '١٢ هـ',
      deathYearOpinions: 'اتفق المؤرخون على استشهاده يوم اليمامة سنة ١٢ هـ.',
      sources: ['صحيح مسلم', 'الإصابة في تمييز الصحابة', 'سير أعلام النبلاء'],
      kidsStory: 'في يوم أحد رفع النبي ﷺ سيفاً وقال من يأخذه بحقه؟ فقام البطل الشجاع أبو دجانة وأخذه ووفّى بعهده في حماية النبي ﷺ والمسلمين.',
      highlightFact: 'كان رضي الله عنه من أشجع فرسان الأنصار في غزوة بدر وأحد واليمامة.'
    }
  ],
  null,
  2
);

const SAMPLE_SAHABA_CSV = `fullName,shortName,gender,categories,kunyah,laqab,lineageAndTribe,deathYear,deathPlace,sources,kidsStory
"أبو دجانة سماك بن خرشة الأنصاري","أبو دجانة الأنصاري","male","men|ansar|badr|famous-titles","أبو دجانة","صاحب العصابة الحمراء","من بني ساعدة من الخزرج","١٢ هـ","اليمامة","صحيح مسلم|الإصابة في تمييز الصحابة","بطل شجاع أخذ سيف رسول الله ﷺ بحقه يوم أحد ودافع عنه بثبات."`;

function readStoredOwnerToken(): string {
  try {
    const raw = localStorage.getItem('nur_auth_active_session_v2');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    if (parsed?.role === 'owner' && parsed?.ownerVerified && typeof parsed?.ownerToken === 'string') {
      return parsed.ownerToken;
    }
  } catch {
    // ignore
  }
  return '';
}

export const KidsEncyclopediaAdminManager: React.FC<KidsEncyclopediaAdminManagerProps> = ({
  theme,
  ownerToken: propOwnerToken,
  initialSection = 'angels'
}) => {
  const isLight = theme === 'light';
  const [section, setSection] = useState<'angels' | 'sahaba'>(initialSection);
  const [activeToken, setActiveToken] = useState<string>(
    () => propOwnerToken || readStoredOwnerToken()
  );

  // Inline Owner Login (if not already authenticated with owner token)
  const [loginEmail, setLoginEmail] = useState('namat4131@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Data state
  const [angels, setAngels] = useState<AngelRecord[]>([]);
  const [sahaba, setSahaba] = useState<SahabaRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [searchText, setSearchText] = useState('');

  // Delete confirmation modal
  const [pendingDelete, setPendingDelete] = useState<{
    type: 'angels' | 'sahaba';
    id: string;
    name: string;
  } | null>(null);

  // Angel Editor state
  const [editingAngel, setEditingAngel] = useState<Partial<AngelRecord> | null>(null);
  const [isNewAngel, setIsNewAngel] = useState(false);
  const [newQuranRow, setNewQuranRow] = useState<AngelQuranEvidence>({
    verseText: '',
    surahName: '',
    surahNumber: 2,
    ayahNumber: 1,
    ayahRangeLabel: '1',
    note: ''
  });
  const [newHadithRow, setNewHadithRow] = useState<AngelHadithEvidence>({
    hadithText: '',
    sourceBook: 'صحيح البخاري',
    hadithNumber: '',
    grade: 'صحيح',
    verificationTier: 'sahih-sunnah',
    scholarlyNote: ''
  });

  // Sahaba Editor state
  const [editingSahaba, setEditingSahaba] = useState<Partial<SahabaRecord> | null>(null);
  const [isNewSahaba, setIsNewSahaba] = useState(false);
  const [newSourceInput, setNewSourceInput] = useState('');

  // Batch Import & Duplicates state (Sahaba)
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importPayload, setImportPayload] = useState('');
  const [importAutoApprove, setImportAutoApprove] = useState(false);
  const [importAutoPublish, setImportAutoPublish] = useState(false);
  const [importReport, setImportReport] = useState<{
    importedCount: number;
    skippedDuplicates: Array<{ name: string; matchedWith: string; reason: string }>;
    invalidRows: number[];
    totalInDatabase: number;
  } | null>(null);
  const [duplicateList, setDuplicateList] = useState<
    Array<{ idA: string; nameA: string; idB: string; nameB: string; reason: string }> | null
  >(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (propOwnerToken) setActiveToken(propOwnerToken);
  }, [propOwnerToken]);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (activeToken) {
      h['Authorization'] = `Bearer ${activeToken}`;
      h['x-owner-token'] = activeToken;
    }
    return h;
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const headers = authHeaders();
      const [aRes, sRes] = await Promise.all([
        fetch('/api/kids-encyclopedia/angels?includeDrafts=true', { headers }),
        fetch('/api/kids-encyclopedia/sahaba?includeDrafts=true', { headers })
      ]);
      if (aRes.ok) {
        const aData = await aRes.json();
        setAngels(Array.isArray(aData.items) ? aData.items : []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setSahaba(Array.isArray(sData.items) ? sData.items : []);
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'تعذر تحميل البيانات من الخادم.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [activeToken]);

  const handleInlineOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const result = await verifyOwnerAccountIdentity({
        email: loginEmail.trim(),
        password: loginPassword
      });
      if (result.ok && result.user?.ownerToken) {
        setActiveToken(result.user.ownerToken);
        setLoginPassword('');
        setStatusMessage({ type: 'ok', text: 'تم التحقق من صلاحية المشرف بنجاح.' });
      } else {
        setLoginError(result.message || 'بيانات المالك غير صحيحة.');
      }
    } catch {
      setLoginError('حدث خطأ أثناء التحقق من الحساب.');
    } finally {
      setLoginBusy(false);
    }
  };

  // ==================== ANGEL MUTATIONS ====================
  const openCreateAngel = () => {
    setIsNewAngel(true);
    setEditingAngel({
      name: '',
      shortTitle: '',
      kind: 'angel-class',
      verificationTier: 'sahih-sunnah',
      accentHex: '#0284C7',
      emblemKey: 'mercy-light',
      role: '',
      specialty: '',
      rankAndStatus: '',
      verifiedAttributes: '',
      scholarlyClarification: '',
      quranEvidences: [],
      hadithEvidences: [],
      additionalBenefits: '',
      whoIs: '',
      whatWeLearn: '',
      highlightFact: '',
      published: true,
      reviewed: true
    });
  };

  const saveAngel = async () => {
    if (!editingAngel || !editingAngel.name?.trim()) {
      setStatusMessage({ type: 'err', text: 'يرجى إدخال اسم الملك أو الصنف.' });
      return;
    }
    try {
      const url = isNewAngel
        ? '/api/kids-encyclopedia/angels'
        : `/api/kids-encyclopedia/angels/${encodeURIComponent(editingAngel.id || '')}`;
      const res = await fetch(url, {
        method: isNewAngel ? 'POST' : 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(editingAngel)
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'فشل حفظ البيانات.' });
        return;
      }
      setEditingAngel(null);
      setStatusMessage({
        type: 'ok',
        text: isNewAngel ? 'تمت إضافة البطاقة إلى موسوعة الملائكة.' : 'تم تحديث بيانات الملك بنجاح.'
      });
      fetchAllData();
    } catch {
      setStatusMessage({ type: 'err', text: 'خطأ في الاتصال بالخادم.' });
    }
  };

  const toggleAngelPublish = async (angel: AngelRecord) => {
    const res = await fetch(`/api/kids-encyclopedia/angels/${encodeURIComponent(angel.id)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ published: !angel.published })
    });
    if (res.ok) {
      setStatusMessage({
        type: 'ok',
        text: !angel.published ? `تم نشر «${angel.shortTitle}».` : `تم إخفاء «${angel.shortTitle}».`
      });
      fetchAllData();
    } else {
      const d = await res.json().catch(() => ({}));
      setStatusMessage({ type: 'err', text: d.error || 'يلزم التحقق من صلاحية المالك.' });
    }
  };

  // ==================== SAHABA MUTATIONS ====================
  const openCreateSahaba = () => {
    setIsNewSahaba(true);
    setEditingSahaba({
      fullName: '',
      shortName: '',
      gender: 'male',
      categories: ['men'],
      kunyah: '',
      laqab: '',
      laqabReason: '',
      lineageAndTribe: '',
      birthYear: '',
      birthPlace: '',
      islamStory: '',
      majorStances: '',
      battlesAndParticipation: '',
      verifiedVirtues: '',
      hadithCountNumber: undefined,
      hadithCountNote: '',
      teachersAndStudents: '',
      children: '',
      deathPlace: '',
      deathYear: '',
      deathYearOpinions: '',
      sources: ['الإصابة في تمييز الصحابة'],
      kidsStory: '',
      topThreeMoments: ['', '', ''],
      lessonsLearned: [],
      highlightFact: '',
      approved: false,
      published: false
    });
  };

  const saveSahaba = async () => {
    if (!editingSahaba || !editingSahaba.fullName?.trim()) {
      setStatusMessage({ type: 'err', text: 'يرجى إدخال الاسم الكامل للصحابي أو الصحابية.' });
      return;
    }
    try {
      const url = isNewSahaba
        ? '/api/kids-encyclopedia/sahaba'
        : `/api/kids-encyclopedia/sahaba/${encodeURIComponent(editingSahaba.id || '')}`;
      const res = await fetch(url, {
        method: isNewSahaba ? 'POST' : 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(editingSahaba)
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'فشل حفظ الترجمة.' });
        return;
      }
      setEditingSahaba(null);
      setStatusMessage({
        type: 'ok',
        text: isNewSahaba
          ? 'تمت إضافة الترجمة الجديدة إلى قاعدة بيانات الصحابة.'
          : 'تم تحديث بيانات الترجمة بنجاح.'
      });
      fetchAllData();
    } catch {
      setStatusMessage({ type: 'err', text: 'خطأ في الاتصال بالخادم.' });
    }
  };

  const toggleSahabaApprovalPublish = async (rec: SahabaRecord, field: 'approved' | 'published') => {
    const patch =
      field === 'approved'
        ? { approved: !rec.approved, published: !rec.approved ? rec.published : false }
        : { published: !rec.published, approved: !rec.published ? true : rec.approved };

    const res = await fetch(`/api/kids-encyclopedia/sahaba/${encodeURIComponent(rec.id)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(patch)
    });
    if (res.ok) {
      setStatusMessage({ type: 'ok', text: `تم تحديث حالة «${rec.shortName}».` });
      fetchAllData();
    } else {
      const d = await res.json().catch(() => ({}));
      setStatusMessage({ type: 'err', text: d.error || 'يتطلب صلاحية المالك.' });
    }
  };

  const handleBatchImport = async () => {
    if (!importPayload.trim()) {
      setStatusMessage({ type: 'err', text: 'يرجى لصق بيانات JSON أو CSV أولاً.' });
      return;
    }
    setImportReport(null);
    const body =
      importFormat === 'csv'
        ? {
            format: 'csv',
            csvText: importPayload,
            autoApprove: importAutoApprove,
            autoPublish: importAutoPublish
          }
        : {
            format: 'json',
            jsonText: importPayload,
            autoApprove: importAutoApprove,
            autoPublish: importAutoPublish
          };

    const res = await fetch('/api/kids-encyclopedia/sahaba/import', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMessage({ type: 'err', text: data.error || 'فشل الاستيراد.' });
      return;
    }
    setImportReport(data);
    setStatusMessage({
      type: 'ok',
      text: `اكتمل الاستيراد: أُضيف ${data.importedCount} سجل جديد، وتُجاهِل ${data.skippedDuplicates.length} مكرر.`
    });
    fetchAllData();
  };

  const runDuplicateScan = async () => {
    const res = await fetch('/api/kids-encyclopedia/sahaba/duplicates', {
      headers: authHeaders()
    });
    if (!res.ok) {
      setStatusMessage({ type: 'err', text: 'يلزم التحقق من صلاحية المالك لفحص التكرار.' });
      return;
    }
    const data = await res.json();
    setDuplicateList(Array.isArray(data.duplicates) ? data.duplicates : []);
  };

  const confirmSupervisorDelete = async () => {
    if (!pendingDelete) return;
    const { type, id, name } = pendingDelete;
    const res = await fetch(`/api/kids-encyclopedia/${type}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    setPendingDelete(null);
    if (res.ok) {
      setStatusMessage({ type: 'ok', text: `تم حذف «${name}» نهائياً بتأكيد المشرف.` });
      fetchAllData();
    } else {
      const d = await res.json().catch(() => ({}));
      setStatusMessage({ type: 'err', text: d.error || 'تعذر الحذف.' });
    }
  };

  const filteredAngels = useMemo(() => {
    const q = normalizeSahabaSearchText(searchText);
    if (!q) return angels;
    return angels.filter((a) =>
      normalizeSahabaSearchText(`${a.name} ${a.shortTitle} ${a.role}`).includes(q)
    );
  }, [angels, searchText]);

  const filteredSahaba = useMemo(() => {
    const q = normalizeSahabaSearchText(searchText);
    if (!q) return sahaba;
    return sahaba.filter((s) =>
      normalizeSahabaSearchText(`${s.fullName} ${s.shortName} ${s.kunyah} ${s.laqab}`).includes(q)
    );
  }, [sahaba, searchText]);

  const cardBg = isLight
    ? 'bg-white border-[#E5DEC9] text-[#1D2922]'
    : 'bg-[#121F1B] border-white/10 text-[#F1F5F2]';
  const subtleBg = isLight
    ? 'bg-[#F5EFE2] border-[#E5DEC9]'
    : 'bg-[#172822] border-white/10';
  const mutedText = isLight ? 'text-[#5A675F]' : 'text-[#A2B6AC]';

  return (
    <div dir="rtl" className="space-y-5">
      {/* Header & Switcher */}
      <div className={`rounded-3xl p-5 border space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">
              لوحة إدارة موسوعتي الملائكة والصحابة والصحابيات
            </h2>
            <p className={`text-xs mt-1 ${mutedText}`}>
              إضافة وتعديل وحذف واعتماد المحتوى واستيراد دفعات CSV/JSON وكشف التكرار بحفظ دائم في قاعدة البيانات.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchAllData}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${subtleBg}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>

        {/* Section Switcher */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSection('angels');
              setSearchText('');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold border transition ${
              section === 'angels'
                ? 'bg-[#0284C7] text-white border-[#0284C7]'
                : subtleBg
            }`}
          >
            إدارة موسوعة الملائكة ({angels.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('sahaba');
              setSearchText('');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold border transition ${
              section === 'sahaba'
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : subtleBg
            }`}
          >
            إدارة موسوعة الصحابة والصحابيات ({sahaba.length})
          </button>
        </div>

        {/* Owner Auth Gate if no active token */}
        {!activeToken && (
          <form
            onSubmit={handleInlineOwnerLogin}
            className={`rounded-2xl p-4 border space-y-3 ${
              isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-950/30 border-amber-500/30'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Lock className="w-4 h-4 text-amber-600" />
              <span>تفعيل صلاحية المالك للتعديل والحفظ والاستيراد</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="بريد المالك"
                className={`px-3 py-2 rounded-xl border text-xs ${cardBg}`}
                required
              />
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="كلمة مرور المالك"
                className={`px-3 py-2 rounded-xl border text-xs ${cardBg}`}
                required
              />
              <button
                type="submit"
                disabled={loginBusy}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs"
              >
                {loginBusy ? 'جارٍ التحقق...' : 'تفعيل صلاحية التعديل'}
              </button>
            </div>
            {loginError && <div className="text-xs font-bold text-red-600">{loginError}</div>}
          </form>
        )}

        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-2 border ${
              statusMessage.type === 'ok'
                ? isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200'
                : isLight
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-red-950/40 border-red-500/30 text-red-200'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button type="button" onClick={() => setStatusMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ==================== SECTION 1: ANGELS CMS ==================== */}
      {section === 'angels' && (
        <div className="space-y-4">
          {/* Live Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'إجمالي الملائكة والأصناف', value: angels.length },
              { label: 'المنشور حالياً', value: angels.filter((a) => a.published).length },
              { label: 'ثبت بالقرآن الكريم', value: angels.filter((a) => a.verificationTier === 'quran').length },
              { label: 'تنبيهات علمية', value: angels.filter((a) => a.verificationTier === 'not-proven').length }
            ].map((st) => (
              <div key={st.label} className={`rounded-2xl p-4 border ${cardBg}`}>
                <div className={`text-xs font-bold ${mutedText}`}>{st.label}</div>
                <div className="text-2xl font-extrabold mt-1">{st.value}</div>
              </div>
            ))}
          </div>

          {/* Search & Add */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="بحث في بطاقات الملائكة..."
                className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-xs outline-none ${cardBg}`}
              />
            </div>
            <button
              type="button"
              onClick={openCreateAngel}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0284C7] text-white text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              إضافة ملك أو صنف جديد
            </button>
          </div>

          {/* Angel Add/Edit Form */}
          {editingAngel && (
            <div className={`rounded-3xl p-5 border space-y-4 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">
                  {isNewAngel ? 'إضافة ملك أو صنف جديد' : `تعديل: ${editingAngel.shortTitle || editingAngel.name}`}
                </h3>
                <button type="button" onClick={() => setEditingAngel(null)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 font-bold">
                  <span>الاسم الكامل للملك أو الصنف *</span>
                  <input
                    type="text"
                    value={editingAngel.name || ''}
                    onChange={(e) => setEditingAngel({ ...editingAngel, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>الاسم المختصر للبطاقة</span>
                  <input
                    type="text"
                    value={editingAngel.shortTitle || ''}
                    onChange={(e) =>
                      setEditingAngel({ ...editingAngel, shortTitle: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>درجة التوثيق العلمي</span>
                  <select
                    value={editingAngel.verificationTier || 'sahih-sunnah'}
                    onChange={(e) =>
                      setEditingAngel({
                        ...editingAngel,
                        verificationTier: e.target.value as AngelVerificationTier
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  >
                    {Object.values(ANGEL_VERIFICATION_TIERS).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 font-bold">
                  <span>التصنيف</span>
                  <select
                    value={editingAngel.kind || 'angel-class'}
                    onChange={(e) =>
                      setEditingAngel({
                        ...editingAngel,
                        kind: e.target.value as AngelRecord['kind']
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  >
                    <option value="named-angel">ملك مُسمّى</option>
                    <option value="angel-class">صنف من الملائكة</option>
                    <option value="scholarly-clarification">تحقيق وتنبيه علمي</option>
                  </select>
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>الوظيفة</span>
                  <textarea
                    rows={2}
                    value={editingAngel.role || ''}
                    onChange={(e) => setEditingAngel({ ...editingAngel, role: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>الاختصاص والمقام</span>
                  <textarea
                    rows={2}
                    value={editingAngel.specialty || ''}
                    onChange={(e) =>
                      setEditingAngel({ ...editingAngel, specialty: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>تنبيه علمي (اختياري)</span>
                  <textarea
                    rows={2}
                    value={editingAngel.scholarlyClarification || ''}
                    onChange={(e) =>
                      setEditingAngel({
                        ...editingAngel,
                        scholarlyClarification: e.target.value
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
              </div>

              {/* Add Quran Evidence inline */}
              <div className={`rounded-2xl p-4 border space-y-2.5 text-xs ${subtleBg}`}>
                <div className="font-extrabold">
                  الأدلة القرآنية ({editingAngel.quranEvidences?.length || 0})
                </div>
                {(editingAngel.quranEvidences || []).map((q, idx) => (
                  <div key={idx} className={`p-2.5 rounded-xl border flex justify-between gap-2 ${cardBg}`}>
                    <span>
                      ﴿{q.verseText.slice(0, 70)}...﴾ — {q.surahName}: {q.ayahRangeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingAngel({
                          ...editingAngel,
                          quranEvidences: (editingAngel.quranEvidences || []).filter((_, i) => i !== idx)
                        })
                      }
                      className="text-red-600 font-bold"
                    >
                      حذف
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder="نص الآية"
                    value={newQuranRow.verseText}
                    onChange={(e) => setNewQuranRow({ ...newQuranRow, verseText: e.target.value })}
                    className={`sm:col-span-2 px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <input
                    type="text"
                    placeholder="اسم السورة"
                    value={newQuranRow.surahName}
                    onChange={(e) => setNewQuranRow({ ...newQuranRow, surahName: e.target.value })}
                    className={`px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={1}
                      max={114}
                      placeholder="رقم السورة"
                      value={newQuranRow.surahNumber}
                      onChange={(e) =>
                        setNewQuranRow({ ...newQuranRow, surahNumber: Number(e.target.value) || 1 })
                      }
                      className={`w-1/2 px-2 py-1.5 rounded-lg border ${cardBg}`}
                    />
                    <input
                      type="number"
                      min={1}
                      max={286}
                      placeholder="الآية"
                      value={newQuranRow.ayahNumber}
                      onChange={(e) =>
                        setNewQuranRow({
                          ...newQuranRow,
                          ayahNumber: Number(e.target.value) || 1,
                          ayahRangeLabel: String(Number(e.target.value) || 1)
                        })
                      }
                      className={`w-1/2 px-2 py-1.5 rounded-lg border ${cardBg}`}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newQuranRow.verseText.trim() || !newQuranRow.surahName.trim()) return;
                    setEditingAngel({
                      ...editingAngel,
                      quranEvidences: [...(editingAngel.quranEvidences || []), { ...newQuranRow }]
                    });
                    setNewQuranRow({
                      verseText: '',
                      surahName: '',
                      surahNumber: 2,
                      ayahNumber: 1,
                      ayahRangeLabel: '1',
                      note: ''
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  + إضافة الدليل القرآني
                </button>
              </div>

              {/* Add Hadith Evidence inline */}
              <div className={`rounded-2xl p-4 border space-y-2.5 text-xs ${subtleBg}`}>
                <div className="font-extrabold">
                  الأدلة النبوية ({editingAngel.hadithEvidences?.length || 0})
                </div>
                {(editingAngel.hadithEvidences || []).map((h, idx) => (
                  <div key={idx} className={`p-2.5 rounded-xl border flex justify-between gap-2 ${cardBg}`}>
                    <span>
                      «{h.hadithText.slice(0, 70)}...» — {h.sourceBook} ({h.grade})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingAngel({
                          ...editingAngel,
                          hadithEvidences: (editingAngel.hadithEvidences || []).filter((_, i) => i !== idx)
                        })
                      }
                      className="text-red-600 font-bold"
                    >
                      حذف
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="نص الحديث"
                    value={newHadithRow.hadithText}
                    onChange={(e) => setNewHadithRow({ ...newHadithRow, hadithText: e.target.value })}
                    className={`sm:col-span-3 px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <input
                    type="text"
                    placeholder="المصدر (مثل: صحيح مسلم)"
                    value={newHadithRow.sourceBook}
                    onChange={(e) => setNewHadithRow({ ...newHadithRow, sourceBook: e.target.value })}
                    className={`px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <input
                    type="text"
                    placeholder="رقم الحديث"
                    value={newHadithRow.hadithNumber}
                    onChange={(e) =>
                      setNewHadithRow({ ...newHadithRow, hadithNumber: e.target.value })
                    }
                    className={`px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <input
                    type="text"
                    placeholder="درجة الحديث (صحيح / حسن / مختلف فيه)"
                    value={newHadithRow.grade}
                    onChange={(e) => setNewHadithRow({ ...newHadithRow, grade: e.target.value })}
                    className={`px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newHadithRow.hadithText.trim() || !newHadithRow.sourceBook.trim()) return;
                    setEditingAngel({
                      ...editingAngel,
                      hadithEvidences: [...(editingAngel.hadithEvidences || []), { ...newHadithRow }]
                    });
                    setNewHadithRow({
                      hadithText: '',
                      sourceBook: 'صحيح البخاري',
                      hadithNumber: '',
                      grade: 'صحيح',
                      verificationTier: 'sahih-sunnah',
                      scholarlyNote: ''
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold"
                >
                  + إضافة الدليل النبوي
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAngel(null)}
                  className={`px-4 py-2 rounded-xl border text-xs font-bold ${subtleBg}`}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={saveAngel}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-extrabold"
                >
                  <Save className="w-4 h-4" />
                  حفظ في قاعدة البيانات
                </button>
              </div>
            </div>
          )}

          {/* Angels Table */}
          <div className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse min-w-[640px]">
                <thead>
                  <tr className={`font-extrabold border-b ${subtleBg}`}>
                    <th className="px-4 py-3">الاسم</th>
                    <th className="px-4 py-3">التوثيق</th>
                    <th className="px-4 py-3">الأدلة</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {filteredAngels.map((a) => {
                    const tier = ANGEL_VERIFICATION_TIERS[a.verificationTier];
                    return (
                      <tr key={a.id}>
                        <td className="px-4 py-3 font-extrabold">{a.name}</td>
                        <td className="px-4 py-3 font-bold" style={{ color: tier.colorHex }}>
                          {tier.shortLabel}
                        </td>
                        <td className={`px-4 py-3 ${mutedText}`}>
                          {a.quranEvidences.length} قرآن · {a.hadithEvidences.length} حديث
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {a.published ? 'منشور' : 'مخفي'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewAngel(false);
                                setEditingAngel({ ...a });
                              }}
                              className={`p-1.5 rounded-lg border ${subtleBg}`}
                              title="تعديل"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleAngelPublish(a)}
                              className={`p-1.5 rounded-lg border ${subtleBg}`}
                              title={a.published ? 'إخفاء' : 'نشر'}
                            >
                              {a.published ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({ type: 'angels', id: a.id, name: a.shortTitle })
                              }
                              className="p-1.5 rounded-lg border border-red-300 text-red-600"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SECTION 2: SAHABA CMS ==================== */}
      {section === 'sahaba' && (
        <div className="space-y-4">
          {/* Live Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'إجمالي الصحابة والصحابيات', value: sahaba.length },
              {
                label: 'الصحابة الرجال',
                value: sahaba.filter((s) => s.gender === 'male').length
              },
              {
                label: 'الصحابيات النساء',
                value: sahaba.filter((s) => s.gender === 'female').length
              },
              {
                label: 'بانتظار الاعتماد / النشر',
                value: sahaba.filter((s) => !s.approved || !s.published).length
              }
            ].map((st) => (
              <div key={st.label} className={`rounded-2xl p-4 border ${cardBg}`}>
                <div className={`text-xs font-bold ${mutedText}`}>{st.label}</div>
                <div className="text-2xl font-extrabold mt-1">{st.value}</div>
              </div>
            ))}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="بحث بالاسم أو الكنية أو اللقب..."
                className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-xs outline-none ${cardBg}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openCreateSahaba}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-extrabold"
              >
                <Plus className="w-4 h-4" />
                إضافة صحابي / صحابية
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel((v) => !v);
                  setImportReport(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-extrabold ${cardBg}`}
              >
                <FileUp className="w-4 h-4" />
                استيراد CSV / JSON
              </button>
              <button
                type="button"
                onClick={runDuplicateScan}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-extrabold ${cardBg}`}
              >
                <ShieldCheck className="w-4 h-4" />
                كشف التكرار
              </button>
            </div>
          </div>

          {/* Duplicate Scan Results */}
          {duplicateList !== null && (
            <div className={`rounded-2xl p-4 border space-y-2 text-xs ${cardBg}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold">
                  نتيجة فحص التكرار: {duplicateList.length === 0 ? 'لا توجد سجلات مكررة' : `وُجد ${duplicateList.length} تشابه`}
                </span>
                <button type="button" onClick={() => setDuplicateList(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              {duplicateList.map((d, i) => (
                <div key={i} className={mutedText}>
                  • {d.nameA} ↔ {d.nameB} ({d.reason})
                </div>
              ))}
            </div>
          )}

          {/* CSV / JSON Batch Import Panel */}
          {showImportPanel && (
            <div className={`rounded-3xl p-5 border space-y-4 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">
                  استيراد دفعات جديدة من الصحابة (CSV أو JSON) دون حذف البيانات الحالية
                </h3>
                <button type="button" onClick={() => setShowImportPanel(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setImportFormat('json')}
                  className={`px-3.5 py-1.5 rounded-lg font-extrabold border ${
                    importFormat === 'json' ? 'bg-[#0F766E] text-white border-[#0F766E]' : subtleBg
                  }`}
                >
                  صيغة JSON
                </button>
                <button
                  type="button"
                  onClick={() => setImportFormat('csv')}
                  className={`px-3.5 py-1.5 rounded-lg font-extrabold border ${
                    importFormat === 'csv' ? 'bg-[#0F766E] text-white border-[#0F766E]' : subtleBg
                  }`}
                >
                  صيغة CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setImportPayload(
                      importFormat === 'csv' ? SAMPLE_SAHABA_CSV : SAMPLE_SAHABA_JSON
                    )
                  }
                  className={`px-3.5 py-1.5 rounded-lg font-bold border ${subtleBg}`}
                >
                  إدراج نموذج جاهز للتجربة
                </button>
              </div>

              <textarea
                rows={7}
                dir="ltr"
                value={importPayload}
                onChange={(e) => setImportPayload(e.target.value)}
                placeholder={
                  importFormat === 'csv'
                    ? 'fullName,shortName,gender,categories,kunyah,laqab...'
                    : '[{"fullName": "...", "shortName": "...", "gender": "male", ...}]'
                }
                className={`w-full p-3 rounded-xl border text-xs font-mono outline-none ${subtleBg}`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4 font-bold">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={importAutoApprove}
                      onChange={(e) => setImportAutoApprove(e.target.checked)}
                    />
                    اعتماد تلقائي (مراجعة المشرف)
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={importAutoPublish}
                      onChange={(e) => setImportAutoPublish(e.target.checked)}
                    />
                    نشر مباشر بعد الاستيراد
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleBatchImport}
                  className="px-5 py-2 rounded-xl bg-[#0F766E] text-white font-extrabold"
                >
                  تنفيذ الاستيراد وفحص التكرار
                </button>
              </div>

              {importReport && (
                <div className={`rounded-2xl p-4 border text-xs space-y-1.5 ${subtleBg}`}>
                  <div className="font-extrabold">
                    تم استيراد: {importReport.importedCount} · مكررات تم تجاهلها:{' '}
                    {importReport.skippedDuplicates.length} · صفوف غير صالحة:{' '}
                    {importReport.invalidRows.length} · الإجمالي الجديد:{' '}
                    {importReport.totalInDatabase}
                  </div>
                  {importReport.skippedDuplicates.length > 0 && (
                    <div className={mutedText}>
                      المكررات:{' '}
                      {importReport.skippedDuplicates
                        .map((d) => `${d.name} (${d.reason})`)
                        .join('، ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Sahaba Add/Edit Form */}
          {editingSahaba && (
            <div className={`rounded-3xl p-5 border space-y-4 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">
                  {isNewSahaba
                    ? 'إضافة ترجمة صحابي أو صحابية جديدة'
                    : `تعديل ترجمة: ${editingSahaba.shortName}`}
                </h3>
                <button type="button" onClick={() => setEditingSahaba(null)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 font-bold">
                  <span>الاسم الكامل *</span>
                  <input
                    type="text"
                    value={editingSahaba.fullName || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, fullName: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>الاسم المختصر المشهور *</span>
                  <input
                    type="text"
                    value={editingSahaba.shortName || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, shortName: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>الجنس</span>
                  <select
                    value={editingSahaba.gender || 'male'}
                    onChange={(e) =>
                      setEditingSahaba({
                        ...editingSahaba,
                        gender: e.target.value as 'male' | 'female'
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  >
                    <option value="male">صحابي (رجل)</option>
                    <option value="female">صحابية (امرأة)</option>
                  </select>
                </label>
                <label className="space-y-1 font-bold">
                  <span>الكنية</span>
                  <input
                    type="text"
                    value={editingSahaba.kunyah || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, kunyah: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>اللقب المشهور</span>
                  <input
                    type="text"
                    value={editingSahaba.laqab || ''}
                    onChange={(e) => setEditingSahaba({ ...editingSahaba, laqab: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>سنة الوفاة</span>
                  <input
                    type="text"
                    value={editingSahaba.deathYear || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, deathYear: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>النسب والقبيلة</span>
                  <input
                    type="text"
                    value={editingSahaba.lineageAndTribe || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, lineageAndTribe: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>قصة إسلامه ومواقفه</span>
                  <textarea
                    rows={2}
                    value={editingSahaba.islamStory || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, islamStory: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
                <label className="space-y-1 font-bold md:col-span-2">
                  <span>القصة التعليمية المبسطة للأطفال</span>
                  <textarea
                    rows={2}
                    value={editingSahaba.kidsStory || ''}
                    onChange={(e) =>
                      setEditingSahaba({ ...editingSahaba, kidsStory: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${subtleBg}`}
                  />
                </label>
              </div>

              {/* Multi-category assignment */}
              <div className={`rounded-2xl p-4 border space-y-2 text-xs ${subtleBg}`}>
                <div className="font-extrabold">التصنيفات المرتبطة بالترجمة (دون تكرار السجل)</div>
                <div className="flex flex-wrap gap-2">
                  {SAHABA_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
                    const cid = cat.id as Exclude<SahabaCategoryId, 'all'>;
                    const checked = (editingSahaba.categories || []).includes(cid);
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          const current = new Set(editingSahaba.categories || []);
                          if (current.has(cid)) current.delete(cid);
                          else current.add(cid);
                          setEditingSahaba({ ...editingSahaba, categories: Array.from(current) });
                        }}
                        className={`px-3 py-1.5 rounded-lg border font-bold ${
                          checked ? 'bg-[#0F766E] text-white border-[#0F766E]' : cardBg
                        }`}
                      >
                        {cat.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Reference Source */}
              <div className={`rounded-2xl p-4 border space-y-2 text-xs ${subtleBg}`}>
                <div className="font-extrabold">
                  المصادر والمراجع المعتمدة ({editingSahaba.sources?.length || 0})
                </div>
                <div className="flex flex-wrap gap-2">
                  {(editingSahaba.sources || []).map((src, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold ${cardBg}`}
                    >
                      {src}
                      <button
                        type="button"
                        onClick={() =>
                          setEditingSahaba({
                            ...editingSahaba,
                            sources: (editingSahaba.sources || []).filter((_, i) => i !== idx)
                          })
                        }
                        className="text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSourceInput}
                    onChange={(e) => setNewSourceInput(e.target.value)}
                    placeholder="أضف مصدراً (مثل: أسد الغابة أو صحيح مسلم)"
                    className={`flex-1 px-3 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSourceInput.trim()) return;
                      setEditingSahaba({
                        ...editingSahaba,
                        sources: [...(editingSahaba.sources || []), newSourceInput.trim()]
                      });
                      setNewSourceInput('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white font-bold"
                  >
                    + مصدر
                  </button>
                </div>
              </div>

              {/* Approval & Publish toggles */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 font-bold">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(editingSahaba.approved)}
                      onChange={(e) =>
                        setEditingSahaba({ ...editingSahaba, approved: e.target.checked })
                      }
                    />
                    معتمد من المشرف العلمي
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(editingSahaba.published)}
                      onChange={(e) =>
                        setEditingSahaba({ ...editingSahaba, published: e.target.checked })
                      }
                    />
                    منشور في الموسوعة
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSahaba(null)}
                    className={`px-4 py-2 rounded-xl border font-bold ${subtleBg}`}
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={saveSahaba}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F766E] text-white font-extrabold"
                  >
                    <Save className="w-4 h-4" />
                    حفظ الترجمة
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sahaba Table (first 40 filtered for smooth editing) */}
          <div className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse min-w-[680px]">
                <thead>
                  <tr className={`font-extrabold border-b ${subtleBg}`}>
                    <th className="px-4 py-3">الاسم</th>
                    <th className="px-4 py-3">الكنية واللقب</th>
                    <th className="px-4 py-3">الوفاة</th>
                    <th className="px-4 py-3">الاعتماد والنشر</th>
                    <th className="px-4 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {filteredSahaba.slice(0, 60).map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-extrabold">
                        <div>{s.shortName}</div>
                        <div className={`text-[11px] font-normal ${mutedText}`}>
                          {s.gender === 'female' ? 'صحابية' : 'صحابي'} · {s.sources.length} مصادر
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold">{s.kunyah}</div>
                        <div className={`text-[11px] ${mutedText}`}>{s.laqab}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-bold">{s.deathYear}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-bold">
                          <button
                            type="button"
                            onClick={() => toggleSahabaApprovalPublish(s, 'approved')}
                            className={`px-2 py-1 rounded-lg border text-[11px] ${
                              s.approved
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : subtleBg
                            }`}
                          >
                            {s.approved ? 'معتمد' : 'بانتظار الاعتماد'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSahabaApprovalPublish(s, 'published')}
                            className={`px-2 py-1 rounded-lg border text-[11px] ${
                              s.published ? 'bg-sky-600 text-white border-sky-600' : subtleBg
                            }`}
                          >
                            {s.published ? 'منشور' : 'مخفي'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewSahaba(false);
                              setEditingSahaba({ ...s });
                            }}
                            className={`p-1.5 rounded-lg border ${subtleBg}`}
                            title="تعديل"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({ type: 'sahaba', id: s.id, name: s.shortName })
                            }
                            className="p-1.5 rounded-lg border border-red-300 text-red-600"
                            title="حذف بعد تأكيد المشرف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredSahaba.length > 60 && (
              <div className={`px-4 py-3 text-xs font-bold border-t ${subtleBg} ${mutedText}`}>
                يُعرض أول ٦٠ سجل من أصل {filteredSahaba.length}؛ استخدم مربع البحث أعلاه للوصول السريع لأي ترجمة.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Supervisor Delete Confirmation Modal (No window.confirm!) */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`max-w-md w-full rounded-3xl p-6 border space-y-4 shadow-xl ${cardBg}`}>
            <div className="flex items-center gap-2.5 text-red-600">
              <ShieldAlert className="w-6 h-6" />
              <h3 className="text-lg font-extrabold">تأكيد الحذف من المشرف</h3>
            </div>
            <p className="text-sm leading-relaxed">
              هل تؤكد حذف سجل <strong>«{pendingDelete.name}»</strong> نهائياً من قاعدة البيانات؟ لا
              يمكن التراجع عن هذا الإجراء بعد التنفيذ.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold ${subtleBg}`}
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmSupervisorDelete}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold"
              >
                تأكيد الحذف النهائي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
