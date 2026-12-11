import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  Upload,
  GitMerge,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Search,
  CheckCircle2,
  X,
  Lock,
  Layers,
  ListPlus,
  UserPlus,
  RefreshCw,
  ArrowRightLeft
} from 'lucide-react';
import {
  LIBRARY_CATEGORIES,
  LibraryAuthorRecord,
  LibraryBookRecord,
  LibraryCategoryId,
  LibraryReportSnapshot,
  BookFileStatus,
  matchesLibrarySearch,
  formatFileSizeArabic
} from '../data/islamicLibraryTypes';
import { verifyOwnerAccountIdentity } from '../utils/authService';
import { uploadLibraryPdfResumable } from '../utils/libraryPdfUpload';
import { AddLibraryBookModal } from './AddLibraryBookModal';
import { apiUrl } from '../utils/apiBase';

interface IslamicLibraryAdminPanelProps {
  theme: 'dark' | 'light';
  ownerToken?: string;
  onOwnerTokenAcquired?: (token: string) => void;
  onDataChanged?: () => void;
}

type AdminSectionTab =
  | 'manage'
  | 'awaiting-pdf'
  | 'add-author'
  | 'bulk-import'
  | 'merge'
  | 'review'
  | 'deleted';

const CATEGORY_MAP = new Map(LIBRARY_CATEGORIES.map((c) => [c.id, c]));

const AUTHOR_COLOR_CHOICES = [
  '#06684E',
  '#1C3D7A',
  '#9C4A1A',
  '#733B87',
  '#0F5C73',
  '#7F2944',
  '#2E5D34',
  '#5B4636',
  '#1E3A5F',
  '#4C1D95'
];

export const IslamicLibraryAdminPanel: React.FC<IslamicLibraryAdminPanelProps> = ({
  theme,
  ownerToken: propOwnerToken,
  onOwnerTokenAcquired,
  onDataChanged
}) => {
  const isLight = theme === 'light';
  const [activeToken, setActiveToken] = useState<string | undefined>(propOwnerToken);

  // Owner auth form
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin state
  const [adminTab, setAdminTab] = useState<AdminSectionTab>('manage');
  const [books, setBooks] = useState<LibraryBookRecord[]>([]);
  const [authors, setAuthors] = useState<LibraryAuthorRecord[]>([]);
  const [report, setReport] = useState<LibraryReportSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookFileStatus>('all');
  const [showAddBookModal, setShowAddBookModal] = useState(false);

  // Add Author form
  const [newAuthorFullName, setNewAuthorFullName] = useState('');
  const [newAuthorDeathYear, setNewAuthorDeathYear] = useState('');
  const [newAuthorSpecialties, setNewAuthorSpecialties] = useState('العقيدة والتوحيد');
  const [newAuthorBio, setNewAuthorBio] = useState('');
  const [newAuthorColor, setNewAuthorColor] = useState('#06684E');

  // Edit / Transfer Book Modal
  const [editingBook, setEditingBook] = useState<LibraryBookRecord | null>(null);
  const [editForm, setEditForm] = useState<{
    title: string;
    authorId: string;
    newAuthorName: string;
    primaryCategory: LibraryCategoryId;
    secondaryCategories: LibraryCategoryId[];
    summary: string;
    volumesCount: number;
    volumesCountLabel: string;
    status: BookFileStatus;
    needsReview: boolean;
    reviewNote: string;
  } | null>(null);

  // Add Volume Modal
  const [volumeTargetBook, setVolumeTargetBook] = useState<LibraryBookRecord | null>(null);
  const [volNumber, setVolNumber] = useState('');
  const [volTitle, setVolTitle] = useState('');
  const [volDesc, setVolDesc] = useState('');

  // Resumable Multi-PDF Upload & Manage Modal
  const [pdfTargetBook, setPdfTargetBook] = useState<LibraryBookRecord | null>(null);
  const [pdfTargetVolumeId, setPdfTargetVolumeId] = useState('');
  const [pdfReplaceId, setPdfReplaceId] = useState<string | undefined>(undefined);
  const [pdfUploadProgress, setPdfUploadProgress] = useState<number>(0);
  const [pdfUploadStage, setPdfUploadStage] = useState<string>('');
  const [pdfUploading, setPdfUploading] = useState(false);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);

  // Soft-Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<LibraryBookRecord | null>(null);

  // Merge Tool
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeSourceId, setMergeSourceId] = useState('');

  // Bulk Importer
  const [importFormat, setImportFormat] = useState<'txt' | 'csv' | 'json'>('txt');
  const [importContent, setImportContent] = useState('');
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    if (propOwnerToken) setActiveToken(propOwnerToken);
  }, [propOwnerToken]);

  const fetchAdminCatalog = useCallback(async () => {
    if (!activeToken) return;
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/library/catalog?includeDeleted=true'), {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) throw new Error('تعذر تحميل بيانات الإدارة.');
      const data = await res.json();
      setBooks(Array.isArray(data.books) ? data.books : []);
      setAuthors(Array.isArray(data.authors) ? data.authors : []);
      setReport(data.report || null);
      // Keep pdfTargetBook fresh if open
      setPdfTargetBook((prev) =>
        prev ? (data.books as LibraryBookRecord[]).find((b) => b.id === prev.id) || null : null
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل سجل المكتبة.'
      });
    } finally {
      setLoading(false);
    }
  }, [activeToken]);

  useEffect(() => {
    if (activeToken) fetchAdminCatalog();
  }, [activeToken, fetchAdminCatalog]);

  const handleOwnerSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await verifyOwnerAccountIdentity({
        email: ownerEmail.trim(),
        password: ownerPassword
      });
      if (!result.ok || !result.user?.ownerToken) {
        setAuthError(result.message || 'تعذر التحقق من صلاحية المالك.');
      } else {
        setActiveToken(result.user.ownerToken);
        onOwnerTokenAcquired?.(result.user.ownerToken);
        setOwnerPassword('');
      }
    } catch {
      setAuthError('حدث خطأ في الاتصال بالخادم أثناء التحقق.');
    } finally {
      setAuthLoading(false);
    }
  };

  const notifyChanged = () => {
    fetchAdminCatalog();
    onDataChanged?.();
  };

  const activeBooks = useMemo(() => books.filter((b) => !b.deleted), [books]);
  const deletedBooks = useMemo(() => books.filter((b) => b.deleted), [books]);
  const awaitingPdfBooks = useMemo(
    () =>
      activeBooks.filter(
        (b) => !b.pdfAttachments?.length && !b.volumes.some((v) => Boolean(v.pdfUrl))
      ),
    [activeBooks]
  );
  const reviewBooks = useMemo(
    () => activeBooks.filter((b) => Boolean(b.needsReview)),
    [activeBooks]
  );

  const displayedManageBooks = useMemo(() => {
    const base = adminTab === 'awaiting-pdf' ? awaitingPdfBooks : activeBooks;
    return base.filter((b) => {
      if (adminTab === 'manage' && statusFilter !== 'all') {
        if (statusFilter === 'needs-review') {
          if (!b.needsReview) return false;
        } else {
          const effStatus =
            (b.pdfAttachments?.length || 0) > 0 || b.volumes.some((v) => Boolean(v.pdfUrl))
              ? 'pdf-attached'
              : b.status === 'upload-failed'
              ? 'upload-failed'
              : 'awaiting-pdf';
          if (effStatus !== statusFilter) return false;
        }
      }
      if (searchQuery.trim() && !matchesLibrarySearch(b, searchQuery, CATEGORY_MAP)) {
        return false;
      }
      return true;
    });
  }, [activeBooks, awaitingPdfBooks, adminTab, statusFilter, searchQuery]);

  const openEditModal = (book: LibraryBookRecord) => {
    setEditingBook(book);
    setEditForm({
      title: book.title,
      authorId: book.authorId,
      newAuthorName: '',
      primaryCategory: book.primaryCategory,
      secondaryCategories: [...book.secondaryCategories],
      summary: book.summary,
      volumesCount: book.volumesCount || Math.max(1, book.volumes.length),
      volumesCountLabel: book.volumesCountLabel,
      status: book.status,
      needsReview: Boolean(book.needsReview),
      reviewNote: book.reviewNote || ''
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken || !editingBook || !editForm) return;
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        title: editForm.title.trim(),
        primaryCategory: editForm.primaryCategory,
        secondaryCategories: editForm.secondaryCategories.filter(
          (c) => c !== editForm.primaryCategory
        ),
        summary: editForm.summary.trim(),
        volumesCount: editForm.volumesCount,
        volumesCountLabel: editForm.volumesCountLabel.trim(),
        status: editForm.status,
        needsReview: editForm.needsReview,
        reviewNote: editForm.reviewNote.trim()
      };
      if (editForm.newAuthorName.trim()) {
        payload.authorName = editForm.newAuthorName.trim();
      } else {
        payload.authorId = editForm.authorId;
      }

      const res = await fetch(apiUrl(`/api/library/books/${encodeURIComponent(editingBook.id)}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر حفظ التعديلات.' });
        return;
      }
      setFeedback({ type: 'success', text: `تم تحديث بطاقة «${data.book.title}» بنجاح.` });
      setEditingBook(null);
      setEditForm(null);
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'فشل حفظ التعديلات على الخادم.' });
    }
  };

  const handleCreateAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken) return;
    setFeedback(null);
    try {
      const res = await fetch(apiUrl('/api/library/authors'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({
          name: newAuthorFullName.trim(),
          shortName: newAuthorFullName.trim(),
          deathYear: newAuthorDeathYear.trim() || undefined,
          specialties: newAuthorSpecialties
            .split(/[•،,]/)
            .map((s) => s.trim())
            .filter(Boolean),
          bio: newAuthorBio.trim() || undefined,
          cardColorHex: newAuthorColor
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر إضافة المؤلف.' });
        return;
      }
      setFeedback({ type: 'success', text: `تمت إضافة بطاقة المؤلف «${data.author.name}» بنجاح.` });
      setNewAuthorFullName('');
      setNewAuthorDeathYear('');
      setNewAuthorBio('');
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'فشل الاتصال بالخادم أثناء إضافة المؤلف.' });
    }
  };

  const handleAddVolume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken || !volumeTargetBook) return;
    try {
      const res = await fetch(
        apiUrl(`/api/library/books/${encodeURIComponent(volumeTargetBook.id)}/volumes`),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`
          },
          body: JSON.stringify({
            number: volNumber.trim() || String(volumeTargetBook.volumes.length + 1),
            title: volTitle.trim(),
            description: volDesc.trim() || undefined
          })
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر إضافة الجزء.' });
        return;
      }
      setFeedback({ type: 'success', text: `تمت إضافة الجزء «${data.volume.title}».` });
      setVolumeTargetBook(null);
      setVolNumber('');
      setVolTitle('');
      setVolDesc('');
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' });
    }
  };

  const handleMultiPdfSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const pickedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (!pickedFiles.length || !pdfTargetBook || !activeToken) return;

    setPdfUploading(true);
    setFeedback(null);
    let uploadedCount = 0;

    for (let idx = 0; idx < pickedFiles.length; idx++) {
      const file = pickedFiles[idx];
      setPdfUploadProgress(1);
      setPdfUploadStage(`جاري رفع (${idx + 1}/${pickedFiles.length}): ${file.name}`);
      try {
        await uploadLibraryPdfResumable({
          file,
          bookId: pdfTargetBook.id,
          ownerToken: activeToken,
          volumeId: pdfTargetVolumeId || undefined,
          replacePdfId: idx === 0 ? pdfReplaceId : undefined,
          onProgress: (ev) => {
            setPdfUploadProgress(ev.percent);
            if (ev.stage === 'resuming') {
              setPdfUploadStage(`استكمال الرفع من حيث توقف (${ev.percent}%) — ${file.name}`);
            } else if (ev.stage === 'assembling') {
              setPdfUploadStage(`حفظ الملف في التخزين الدائم (${ev.percent}%) — ${file.name}`);
            } else {
              setPdfUploadStage(`جاري رفع ${file.name} — ${ev.percent}%`);
            }
          }
        });
        uploadedCount += 1;
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'فشل رفع ملف PDF.'
        });
      }
    }

    setPdfUploading(false);
    setPdfReplaceId(undefined);
    setPdfUploadProgress(0);
    setPdfUploadStage('');
    if (uploadedCount > 0) {
      setFeedback({
        type: 'success',
        text: `تم حفظ ${uploadedCount} ملف PDF في التخزين الدائم لكتاب «${pdfTargetBook.title}».`
      });
    }
    notifyChanged();
  };

  const handleDeleteAttachedPdf = async (bookId: string, pdfId: string) => {
    if (!activeToken) return;
    try {
      const res = await fetch(
        apiUrl(`/api/library/books/${encodeURIComponent(bookId)}/pdfs/${encodeURIComponent(pdfId)}`),
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${activeToken}` }
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر حذف الملف.' });
        return;
      }
      setFeedback({ type: 'success', text: 'تم حذف ملف PDF من التخزين الدائم.' });
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'فشل حذف الملف.' });
    }
  };

  const handleConfirmSoftDelete = async () => {
    if (!activeToken || !deleteTarget) return;
    try {
      const res = await fetch(apiUrl(`/api/library/books/${encodeURIComponent(deleteTarget.id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) throw new Error();
      setFeedback({
        type: 'success',
        text: `تم نقل «${deleteTarget.title}» إلى سلة المحذوفات مع إمكانية الاستعادة.`
      });
      setDeleteTarget(null);
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'تعذر حذف الكتاب.' });
    }
  };

  const handleRestoreBook = async (book: LibraryBookRecord) => {
    if (!activeToken) return;
    try {
      const res = await fetch(apiUrl(`/api/library/books/${encodeURIComponent(book.id)}/restore`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) throw new Error();
      setFeedback({ type: 'success', text: `تمت استعادة «${book.title}» بنجاح.` });
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'تعذر استعادة الكتاب.' });
    }
  };

  const handleMergeBooks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken || !mergeTargetId || !mergeSourceId) return;
    try {
      const res = await fetch(apiUrl('/api/library/books/merge'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ targetId: mergeTargetId, sourceId: mergeSourceId })
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر الدمج.' });
        return;
      }
      setFeedback({ type: 'success', text: `تم دمج السجلين في «${data.mergedBook.title}».` });
      setMergeSourceId('');
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'حدث خطأ أثناء الدمج.' });
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken || !importContent.trim()) return;
    setImportLoading(true);
    try {
      const res = await fetch(apiUrl('/api/library/import'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ format: importFormat, content: importContent })
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'تعذر الاستيراد.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `تم استيراد ${data.importedCount} كتاباً جديداً ودمج ${data.duplicateSkippedCount} تكراراً.`
      });
      setImportContent('');
      notifyChanged();
    } catch {
      setFeedback({ type: 'error', text: 'فشل الاستيراد.' });
    } finally {
      setImportLoading(false);
    }
  };

  const statusMeta = (status: BookFileStatus) => {
    switch (status) {
      case 'pdf-attached':
        return { label: 'PDF مرفق', cls: 'bg-emerald-600/20 text-emerald-500' };
      case 'needs-review':
        return { label: 'يحتاج مراجعة', cls: 'bg-amber-600/20 text-amber-500' };
      case 'upload-failed':
        return { label: 'فشل الرفع', cls: 'bg-rose-600/20 text-rose-500' };
      default:
        return { label: 'بانتظار إرفاق PDF', cls: 'bg-blue-600/15 text-blue-500' };
    }
  };

  const cardSurface = isLight
    ? 'bg-white border-stone-200 text-stone-900'
    : 'bg-[#171c19] border-white/10 text-neutral-100';
  const inputSurface = isLight
    ? 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
    : 'bg-[#101412] border-white/15 text-neutral-100 placeholder:text-neutral-500 focus:border-emerald-500';

  if (!activeToken) {
    return (
      <div className={`rounded-3xl border p-6 sm:p-8 max-w-lg mx-auto space-y-5 ${cardSurface}`} dir="rtl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/15 text-emerald-500 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold">التحقق من صلاحية إدارة المكتبة</h3>
            <p className="text-xs opacity-75">
              إضافة الكتب والمؤلفين، رفع واستبدال وحذف ملفات PDF، ونقل الكتب محمية بحساب المالك المعتمد.
            </p>
          </div>
        </div>
        <form onSubmit={handleOwnerSignIn} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">البريد الإلكتروني للمالك</label>
            <input
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="أدخل بريد المالك المعتمد"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">كلمة المرور</label>
            <input
              type="password"
              required
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
            />
          </div>
          {authError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs p-3 font-semibold">
              {authError}
            </div>
          )}
          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm"
          >
            {authLoading ? 'جاري التحقق...' : 'فتح لوحة إدارة المكتبة الإسلامية'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header + Prominent Add Book Button */}
      <div className={`rounded-3xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardSurface}`}>
        <div>
          <h3 className="text-lg font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            لوحة إدارة المكتبة الإسلامية الشاملة
          </h3>
          <p className="text-xs opacity-75 mt-1">
            إضافة الكتب والمؤلفين، رفع ملفات PDF متعددة بالرفع المتدرج، تغيير التصنيف، نقل الكتاب لمؤلف آخر، ومتابعة الكتب التي تنتظر إرفاق PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddBookModal(true)}
          className="px-5 py-2.5 rounded-2xl bg-[#06684E] hover:bg-emerald-700 text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-md"
        >
          <Plus className="w-4 h-4" />
          إضافة كتاب
        </button>
      </div>

      {/* Live Status Counters */}
      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className={`rounded-2xl border p-3.5 text-center ${cardSurface}`}>
            <div className="text-xl font-extrabold text-emerald-500">{report.booksWithPdfCount}</div>
            <div className="text-[11px] font-bold opacity-80">PDF مرفق</div>
          </div>
          <div className={`rounded-2xl border p-3.5 text-center ${cardSurface}`}>
            <div className="text-xl font-extrabold text-blue-500">{report.booksAwaitingPdfCount}</div>
            <div className="text-[11px] font-bold opacity-80">بانتظار إرفاق PDF</div>
          </div>
          <div className={`rounded-2xl border p-3.5 text-center ${cardSurface}`}>
            <div className="text-xl font-extrabold text-amber-500">{report.needsReviewCount}</div>
            <div className="text-[11px] font-bold opacity-80">يحتاج مراجعة</div>
          </div>
          <div className={`rounded-2xl border p-3.5 text-center ${cardSurface}`}>
            <div className="text-xl font-extrabold text-rose-500">{report.uploadFailedCount}</div>
            <div className="text-[11px] font-bold opacity-80">فشل الرفع</div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-500'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'manage' as AdminSectionTab, label: `جميع الكتب (${activeBooks.length})`, icon: <BookOpen className="w-4 h-4" /> },
          { id: 'awaiting-pdf' as AdminSectionTab, label: `بانتظار إرفاق PDF (${awaitingPdfBooks.length})`, icon: <Upload className="w-4 h-4" /> },
          { id: 'add-author' as AdminSectionTab, label: 'إضافة مؤلف جديد', icon: <UserPlus className="w-4 h-4" /> },
          { id: 'review' as AdminSectionTab, label: `يحتاج مراجعة / فشل الرفع (${reviewBooks.length})`, icon: <AlertTriangle className="w-4 h-4" /> },
          { id: 'merge' as AdminSectionTab, label: 'دمج سجلين', icon: <GitMerge className="w-4 h-4" /> },
          { id: 'bulk-import' as AdminSectionTab, label: 'استيراد قائمة', icon: <ListPlus className="w-4 h-4" /> },
          { id: 'deleted' as AdminSectionTab, label: `المحذوفات (${deletedBooks.length})`, icon: <RotateCcw className="w-4 h-4" /> }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAdminTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
              adminTab === tab.id
                ? 'bg-[#06684E] text-white border-[#06684E]'
                : isLight
                ? 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                : 'bg-[#171c19] border-white/10 text-neutral-300 hover:bg-white/5'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* MANAGE ALL OR AWAITING PDF */}
      {(adminTab === 'manage' || adminTab === 'awaiting-pdf') && (
        <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الكتاب أو المؤلف أو التصنيف..."
                className={`w-full rounded-xl border pr-10 pl-4 py-2.5 text-sm outline-none ${inputSurface}`}
              />
            </div>
            {adminTab === 'manage' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | BookFileStatus)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${inputSurface}`}
              >
                <option value="all">كل الحالات</option>
                <option value="pdf-attached">PDF مرفق</option>
                <option value="awaiting-pdf">بانتظار إرفاق PDF</option>
                <option value="needs-review">يحتاج مراجعة</option>
                <option value="upload-failed">فشل الرفع</option>
              </select>
            )}
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm opacity-70">جاري تحديث القائمة...</div>
          ) : (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pl-1">
              {displayedManageBooks.map((book) => {
                const cat = CATEGORY_MAP.get(book.primaryCategory);
                const st = statusMeta(book.status);
                return (
                  <div
                    key={book.id}
                    className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isLight ? 'bg-stone-50/70 border-stone-200' : 'bg-[#111513] border-white/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-sm">{book.title}</h4>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg text-white"
                          style={{ backgroundColor: cat?.cardBgHex || '#06684E' }}
                        >
                          {cat?.shortLabel}
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${st.cls}`}>
                          {st.label}
                        </span>
                        {book.pdfAttachments?.length > 0 && (
                          <span className="text-[11px] opacity-75 font-bold">
                            ({book.pdfAttachments.length} ملف PDF)
                          </span>
                        )}
                      </div>
                      <p className="text-xs opacity-75">
                        المؤلف: {book.authorName} · {book.volumesCountLabel}
                      </p>
                      {book.lastUploadError && (
                        <p className="text-xs text-rose-500 font-bold">{book.lastUploadError}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPdfTargetBook(book);
                          setPdfTargetVolumeId('');
                          setPdfReplaceId(undefined);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600/15 text-emerald-500 hover:bg-emerald-600/25 flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        إرفاق / إدارة PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(book)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600/15 text-blue-500 hover:bg-blue-600/25 flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        تعديل / نقل مؤلف
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVolumeTargetBook(book);
                          setVolNumber(String(book.volumes.length + 1));
                          setVolTitle(`${book.title} — الجزء ${book.volumes.length + 1}`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-purple-600/15 text-purple-500 hover:bg-purple-600/25 flex items-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        إضافة جزء
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(book)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600/15 text-rose-500 hover:bg-rose-600/25 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADD NEW AUTHOR */}
      {adminTab === 'add-author' && (
        <form onSubmit={handleCreateAuthor} className={`rounded-3xl border p-6 space-y-4 ${cardSurface}`}>
          <h4 className="font-extrabold text-base flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-500" />
            إضافة بطاقة مؤلف جديد
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">اسم المؤلف كاملاً *</label>
              <input
                type="text"
                required
                value={newAuthorFullName}
                onChange={(e) => setNewAuthorFullName(e.target.value)}
                placeholder="مثال: الإمام أبو بكر محمد بن إسحاق بن خزيمة"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">سنة الوفاة (اختياري)</label>
              <input
                type="text"
                value={newAuthorDeathYear}
                onChange={(e) => setNewAuthorDeathYear(e.target.value)}
                placeholder="مثال: ت 311هـ"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">التخصصات (افصل بفاصلة)</label>
              <input
                type="text"
                value={newAuthorSpecialties}
                onChange={(e) => setNewAuthorSpecialties(e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">لون بطاقة المؤلف</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {AUTHOR_COLOR_CHOICES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewAuthorColor(hex)}
                    className={`w-8 h-8 rounded-xl border-2 transition ${
                      newAuthorColor === hex ? 'border-white scale-110 ring-2 ring-emerald-500' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`اختيار اللون ${hex}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">نبذة مختصرة عن المؤلف</label>
            <textarea
              rows={2}
              value={newAuthorBio}
              onChange={(e) => setNewAuthorBio(e.target.value)}
              className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${inputSurface}`}
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white font-bold text-sm"
          >
            حفظ وإضافة المؤلف
          </button>
        </form>
      )}

      {/* REVIEW & FAILED UPLOADS */}
      {adminTab === 'review' && (
        <div className={`rounded-3xl border p-5 space-y-3 ${cardSurface}`}>
          <h4 className="font-extrabold text-base">الكتب التي تحتاج مراجعة أو فشل رفع ملفها</h4>
          {reviewBooks.length === 0 ? (
            <p className="text-sm opacity-70 py-6 text-center">لا توجد كتب معلقة حالياً.</p>
          ) : (
            <div className="space-y-2.5">
              {reviewBooks.map((book) => (
                <div
                  key={book.id}
                  className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                    isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-amber-950/20 border-amber-500/30'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="font-extrabold text-sm">{book.title}</div>
                    <div className="text-xs opacity-80">المؤلف الحالي: {book.authorName}</div>
                    {book.reviewNote && <div className="text-xs text-amber-600 dark:text-amber-400">{book.reviewNote}</div>}
                    {book.lastUploadError && <div className="text-xs text-rose-500 font-bold">{book.lastUploadError}</div>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(book)}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                    >
                      مراجعة / نقل مؤلف
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfTargetBook(book)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold"
                    >
                      إرفاق / إعادة رفع PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MERGE TWO BOOKS */}
      {adminTab === 'merge' && (
        <form onSubmit={handleMergeBooks} className={`rounded-3xl border p-6 space-y-4 ${cardSurface}`}>
          <h4 className="font-extrabold text-base">دمج سجلين متطابقين في بطاقة واحدة</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">الكتاب الرئيسي (الباقي)</label>
              <select
                required
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              >
                <option value="">— اختر الكتاب الرئيسي —</option>
                {activeBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} — {b.authorName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الكتاب المكرر (المُدمج)</label>
              <select
                required
                value={mergeSourceId}
                onChange={(e) => setMergeSourceId(e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              >
                <option value="">— اختر السجل المكرر —</option>
                {activeBooks
                  .filter((b) => b.id !== mergeTargetId)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} — {b.authorName}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={!mergeTargetId || !mergeSourceId}
            className="px-6 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-600 text-white font-bold text-sm disabled:opacity-50"
          >
            تنفيذ الدمج
          </button>
        </form>
      )}

      {/* BULK IMPORT */}
      {adminTab === 'bulk-import' && (
        <form onSubmit={handleBulkImport} className={`rounded-3xl border p-6 space-y-4 ${cardSurface}`}>
          <h4 className="font-extrabold text-base">استيراد دفعة كتب إضافية (TXT / CSV / JSON)</h4>
          <div className="flex gap-2">
            {(['txt', 'csv', 'json'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setImportFormat(fmt)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                  importFormat === fmt
                    ? 'bg-[#06684E] text-white border-[#06684E]'
                    : 'border-current/15'
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <textarea
            rows={7}
            required
            value={importContent}
            onChange={(e) => setImportContent(e.target.value)}
            placeholder="اسم الكتاب - اسم المؤلف (سطر لكل كتاب)"
            className={`w-full rounded-xl border p-3.5 text-sm outline-none ${inputSurface}`}
          />
          <button
            type="submit"
            disabled={importLoading}
            className="px-6 py-2.5 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white font-bold text-sm"
          >
            {importLoading ? 'جاري الاستيراد...' : 'استيراد القائمة'}
          </button>
        </form>
      )}

      {/* DELETED & RESTORE */}
      {adminTab === 'deleted' && (
        <div className={`rounded-3xl border p-5 space-y-3 ${cardSurface}`}>
          <h4 className="font-extrabold text-base">سلة المحذوفات واستعادة الكتب</h4>
          {deletedBooks.length === 0 ? (
            <p className="text-sm opacity-70 py-6 text-center">لا توجد كتب محذوفة.</p>
          ) : (
            deletedBooks.map((book) => (
              <div
                key={book.id}
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  isLight ? 'bg-rose-50/50 border-rose-200' : 'bg-rose-950/20 border-rose-500/30'
                }`}
              >
                <div>
                  <div className="font-extrabold text-sm">{book.title}</div>
                  <div className="text-xs opacity-75">{book.authorName}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRestoreBook(book)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  استعادة
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* MODAL: ADD BOOK WITH MULTI-PDF */}
      {showAddBookModal && (
        <AddLibraryBookModal
          theme={theme}
          authors={authors}
          ownerToken={activeToken}
          onOwnerTokenAcquired={(tok) => {
            setActiveToken(tok);
            onOwnerTokenAcquired?.(tok);
          }}
          onClose={() => setShowAddBookModal(false)}
          onSaved={() => notifyChanged()}
        />
      )}

      {/* MODAL: EDIT BOOK / CHANGE CATEGORY / TRANSFER AUTHOR */}
      {editingBook && editForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className={`w-full max-w-2xl rounded-3xl border p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-500" />
                تعديل بيانات الكتاب أو نقله لمؤلف آخر
              </h4>
              <button
                type="button"
                onClick={() => {
                  setEditingBook(null);
                  setEditForm(null);
                }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">اسم الكتاب</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">نقل الكتاب إلى مؤلف مسجل</label>
                <select
                  value={editForm.authorId}
                  onChange={(e) => setEditForm({ ...editForm, authorId: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                >
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">أو اكتب اسم مؤلف جديد لنقله إليه</label>
                <input
                  type="text"
                  value={editForm.newAuthorName}
                  onChange={(e) => setEditForm({ ...editForm, newAuthorName: e.target.value })}
                  placeholder="اتركه فارغاً للإبقاء على المختار يميناً"
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">تغيير التصنيف العلمي</label>
                <select
                  value={editForm.primaryCategory}
                  onChange={(e) =>
                    setEditForm({ ...editForm, primaryCategory: e.target.value as LibraryCategoryId })
                  }
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                >
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.order}. {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">الحالة</label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value as BookFileStatus })
                  }
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                >
                  <option value="pdf-attached">PDF مرفق</option>
                  <option value="awaiting-pdf">بانتظار إرفاق PDF</option>
                  <option value="needs-review">يحتاج مراجعة</option>
                  <option value="upload-failed">فشل الرفع</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">عدد المجلدات</label>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={editForm.volumesCount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, volumesCount: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">وصف المجلدات</label>
                <input
                  type="text"
                  value={editForm.volumesCountLabel}
                  onChange={(e) => setEditForm({ ...editForm, volumesCountLabel: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">وصف الكتاب</label>
              <textarea
                rows={2}
                value={editForm.summary}
                onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.needsReview}
                onChange={(e) => setEditForm({ ...editForm, needsReview: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              يحتاج مراجعة علمية أو توثيقية
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingBook(null);
                  setEditForm(null);
                }}
                className="px-4 py-2 rounded-xl border border-current/20 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#06684E] text-white text-xs font-bold"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: MULTI-PDF ATTACH / REPLACE / DELETE (RESUMABLE CHUNKED) */}
      {pdfTargetBook && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-xl rounded-3xl border p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-base flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-500" />
                إدارة وإرفاق ملفات PDF — {pdfTargetBook.title}
              </h4>
              <button
                type="button"
                disabled={pdfUploading}
                onClick={() => setPdfTargetBook(null)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Existing Permanent PDFs */}
            {pdfTargetBook.pdfAttachments?.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-extrabold">
                  الملفات المحفوظة في التخزين الدائم ({pdfTargetBook.pdfAttachments.length}):
                </div>
                {pdfTargetBook.pdfAttachments.map((att) => (
                  <div
                    key={att.id}
                    className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                      isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101412] border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{att.originalName}</div>
                      <div className="text-[11px] opacity-70">
                        الحجم: {formatFileSizeArabic(att.fileSizeBytes)}
                        {att.volumeTitle ? ` • ${att.volumeTitle}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={pdfUploading}
                        onClick={() => {
                          setPdfReplaceId(att.id);
                          pdfFileInputRef.current?.click();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-500 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        استبدال
                      </button>
                      <button
                        type="button"
                        disabled={pdfUploading}
                        onClick={() => handleDeleteAttachedPdf(pdfTargetBook.id, att.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600/15 text-rose-500 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Target Volume Picker */}
            <div>
              <label className="block text-xs font-bold mb-1">ربط ملف PDF المرفوع بـ:</label>
              <select
                value={pdfTargetVolumeId}
                onChange={(e) => setPdfTargetVolumeId(e.target.value)}
                disabled={pdfUploading}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
              >
                <option value="">الكتاب كاملاً (أو نسخة إضافية للكتاب)</option>
                {pdfTargetBook.volumes.map((v) => (
                  <option key={v.id} value={v.id}>
                    الجزء {v.number}: {v.title}
                  </option>
                ))}
              </select>
            </div>

            <input
              ref={pdfFileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple={!pdfReplaceId}
              disabled={pdfUploading}
              onChange={handleMultiPdfSelected}
              className="hidden"
            />

            <button
              type="button"
              disabled={pdfUploading}
              onClick={() => {
                setPdfReplaceId(undefined);
                pdfFileInputRef.current?.click();
              }}
              className="w-full rounded-2xl border-2 border-dashed border-emerald-500/40 p-6 text-center hover:bg-emerald-500/5 transition"
            >
              <Upload className="w-7 h-7 mx-auto mb-2 text-emerald-500" />
              <div className="text-sm font-extrabold">
                {pdfUploading
                  ? pdfUploadStage
                  : 'اضغط لاختيار ملف أو عدة ملفات PDF من الهاتف (التنزيلات / المستندات)'}
              </div>
              <div className="text-xs opacity-70 mt-1">
                رفع متدرج يدعم استكمال الرفع عند انقطاع الإنترنت — حفظ دائم حتى ١٥٠ ميجابايت
              </div>
            </button>

            {pdfUploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span>نسبة تقدم الرفع</span>
                  <span className="text-emerald-500">{pdfUploadProgress}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-current/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-200"
                    style={{ width: `${pdfUploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD VOLUME */}
      {volumeTargetBook && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddVolume}
            className={`w-full max-w-lg rounded-3xl border p-5 space-y-4 ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base">إضافة جزء إلى «{volumeTargetBook.title}»</h4>
              <button type="button" onClick={() => setVolumeTargetBook(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">رقم الجزء</label>
                <input
                  type="text"
                  required
                  value={volNumber}
                  onChange={(e) => setVolNumber(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold mb-1">عنوان الجزء *</label>
                <input
                  type="text"
                  required
                  value={volTitle}
                  onChange={(e) => setVolTitle(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">وصف محتوى الجزء</label>
              <input
                type="text"
                value={volDesc}
                onChange={(e) => setVolDesc(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputSurface}`}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVolumeTargetBook(null)}
                className="px-4 py-2 rounded-xl border border-current/20 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold"
              >
                إضافة الجزء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: SOFT DELETE CONFIRMATION */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
            <h4 className="font-extrabold text-base text-rose-500 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              تأكيد حذف الكتاب
            </h4>
            <p className="text-sm opacity-85 leading-relaxed">
              هل تريد نقل «{deleteTarget.title}» إلى سلة المحذوفات؟ يمكنك استعادته لاحقاً من تبويب المحذوفات.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-current/20 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmSoftDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
