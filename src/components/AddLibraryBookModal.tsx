import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileText,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  BookPlus,
  Lock
} from 'lucide-react';
import {
  LIBRARY_CATEGORIES,
  LibraryAuthorRecord,
  LibraryBookRecord,
  LibraryCategoryId,
  formatFileSizeArabic
} from '../data/islamicLibraryTypes';
import { uploadLibraryPdfResumable } from '../utils/libraryPdfUpload';
import { verifyOwnerAccountIdentity } from '../utils/authService';
import { apiUrl } from '../utils/apiBase';

interface AddLibraryBookModalProps {
  theme: 'dark' | 'light';
  authors: LibraryAuthorRecord[];
  ownerToken?: string;
  onOwnerTokenAcquired?: (token: string) => void;
  onClose: () => void;
  onSaved: (book: LibraryBookRecord) => void;
}

interface QueuedPdfFile {
  localId: string;
  file: File;
  progress: number;
  status: 'queued' | 'uploading' | 'done' | 'failed';
  error?: string;
}

export const AddLibraryBookModal: React.FC<AddLibraryBookModalProps> = ({
  theme,
  authors,
  ownerToken,
  onOwnerTokenAcquired,
  onClose,
  onSaved
}) => {
  const isLight = theme === 'light';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetLocalId, setReplaceTargetLocalId] = useState<string | null>(null);

  const [sessionToken, setSessionToken] = useState<string | undefined>(ownerToken);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // 8 required form fields
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<LibraryCategoryId>('aqeedah-tawheed');
  const [summary, setSummary] = useState('');
  const [volumesCount, setVolumesCount] = useState('1');
  const [partNumber, setPartNumber] = useState('');
  const [queuedFiles, setQueuedFiles] = useState<QueuedPdfFile[]>([]);

  const [saving, setSaving] = useState(false);
  const [createdBook, setCreatedBook] = useState<LibraryBookRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const handleVerifyOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await verifyOwnerAccountIdentity({
        email: ownerEmail.trim(),
        password: ownerPassword
      });
      if (!res.ok || !res.user?.ownerToken) {
        setAuthError(res.message || 'تعذر التحقق من صلاحية المالك.');
      } else {
        setSessionToken(res.user.ownerToken);
        onOwnerTokenAcquired?.(res.user.ownerToken);
        setOwnerPassword('');
      }
    } catch {
      setAuthError('حدث خطأ أثناء التحقق من الحساب.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const additions: QueuedPdfFile[] = picked.map((file, idx) => ({
      localId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      progress: 0,
      status: 'queued'
    }));
    setQueuedFiles((prev) => [...prev, ...additions]);
    e.target.value = '';
  };

  const handleReplacePickedFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replaceTargetLocalId) return;
    setQueuedFiles((prev) =>
      prev.map((q) =>
        q.localId === replaceTargetLocalId
          ? { ...q, file, progress: 0, status: 'queued', error: undefined }
          : q
      )
    );
    setReplaceTargetLocalId(null);
    e.target.value = '';
  };

  const handleRemoveQueuedFile = (localId: string) => {
    setQueuedFiles((prev) => prev.filter((q) => q.localId !== localId));
  };

  const uploadQueuedFilesForBook = async (book: LibraryBookRecord, token: string) => {
    let latestBook = book;
    let allSucceeded = true;

    for (let i = 0; i < queuedFiles.length; i++) {
      const item = queuedFiles[i];
      if (item.status === 'done') continue;

      setQueuedFiles((prev) =>
        prev.map((q) =>
          q.localId === item.localId ? { ...q, status: 'uploading', error: undefined } : q
        )
      );

      // If multiple volumes exist, match file i to volume i
      const targetVolId =
        latestBook.volumes.length > 1 && latestBook.volumes[i]
          ? latestBook.volumes[i].id
          : latestBook.volumes[0]?.id;

      try {
        const uploaded = await uploadLibraryPdfResumable({
          file: item.file,
          bookId: latestBook.id,
          ownerToken: token,
          volumeId: targetVolId,
          onProgress: (ev) => {
            setQueuedFiles((prev) =>
              prev.map((q) => (q.localId === item.localId ? { ...q, progress: ev.percent } : q))
            );
          }
        });
        latestBook = uploaded.book;
        setQueuedFiles((prev) =>
          prev.map((q) =>
            q.localId === item.localId ? { ...q, progress: 100, status: 'done' } : q
          )
        );
      } catch (err) {
        allSucceeded = false;
        const msg = err instanceof Error ? err.message : 'فشل رفع الملف.';
        setQueuedFiles((prev) =>
          prev.map((q) =>
            q.localId === item.localId ? { ...q, status: 'failed', error: msg } : q
          )
        );
      }
    }

    return { latestBook, allSucceeded };
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setFormError(null);
    setSuccessNote(null);
    setSaving(true);

    try {
      let targetBook = createdBook;
      if (!targetBook) {
        const res = await fetch(apiUrl('/api/library/books'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`
          },
          body: JSON.stringify({
            title: title.trim(),
            authorName: authorName.trim(),
            primaryCategory,
            summary: summary.trim(),
            volumesCount: Math.max(1, Number(volumesCount) || 1),
            partNumber: partNumber.trim() || undefined
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setFormError(data.error || 'تعذر حفظ الكتاب في قاعدة البيانات.');
          setSaving(false);
          return;
        }
        targetBook = data.book as LibraryBookRecord;
        setCreatedBook(targetBook);
      }

      if (queuedFiles.length > 0) {
        const { latestBook, allSucceeded } = await uploadQueuedFilesForBook(
          targetBook,
          sessionToken
        );
        setCreatedBook(latestBook);
        if (allSucceeded) {
          setSuccessNote('تم حفظ الكتاب ورفع جميع ملفات PDF في التخزين الدائم بنجاح.');
          onSaved(latestBook);
          setTimeout(() => onClose(), 800);
        } else {
          setFormError(
            'حُفظ الكتاب، لكن تعذر رفع بعض الملفات. اضغط «حفظ الكتاب» مرة أخرى لاستكمال الرفع من حيث توقف.'
          );
          onSaved(latestBook);
        }
      } else {
        setSuccessNote('تم حفظ الكتاب في قاعدة البيانات (الحالة: بانتظار إرفاق PDF).');
        onSaved(targetBook);
        setTimeout(() => onClose(), 700);
      }
    } catch {
      setFormError('حدث خطأ في الاتصال بالخادم أثناء الحفظ.');
    } finally {
      setSaving(false);
    }
  };

  const cardSurface = isLight
    ? 'bg-white border-stone-200 text-stone-900'
    : 'bg-[#161c18] border-white/15 text-neutral-100';
  const inputSurface = isLight
    ? 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-emerald-700'
    : 'bg-[#101412] border-white/15 text-neutral-100 placeholder:text-neutral-500 focus:border-emerald-500';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      dir="rtl"
    >
      <div className={`w-full max-w-2xl rounded-3xl border p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto ${cardSurface}`}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2">
            <BookPlus className="w-5 h-5 text-emerald-500" />
            إضافة كتاب وإرفاق ملفات PDF
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-current/10"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!sessionToken ? (
          <form onSubmit={handleVerifyOwner} className="space-y-4 py-2">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                سجّل الدخول بحساب المالك المعتمد لحفظ الكتب ورفع ملفات PDF في التخزين الدائم للمكتبة.
              </span>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="أدخل بريد المالك"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">كلمة المرور</label>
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
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500 font-bold">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white font-extrabold text-sm"
            >
              {authLoading ? 'جاري التحقق...' : 'المتابعة لإضافة الكتاب'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSaveBook} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 1. اسم الكتاب */}
              <div>
                <label className="block text-xs font-bold mb-1">١. اسم الكتاب *</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(createdBook)}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: كتاب التوحيد"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
                />
              </div>

              {/* 2. اسم المؤلف */}
              <div>
                <label className="block text-xs font-bold mb-1">٢. اسم المؤلف *</label>
                <input
                  type="text"
                  list="library-authors-datalist"
                  disabled={Boolean(createdBook)}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="اختر مؤلفاً أو اكتب اسم مؤلف جديد"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
                />
                <datalist id="library-authors-datalist">
                  {authors.map((a) => (
                    <option key={a.id} value={a.name} />
                  ))}
                </datalist>
              </div>

              {/* 3. التصنيف العلمي */}
              <div>
                <label className="block text-xs font-bold mb-1">٣. التصنيف العلمي *</label>
                <select
                  disabled={Boolean(createdBook)}
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value as LibraryCategoryId)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputSurface}`}
                >
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.order}. {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 5 & 6. عدد المجلدات + رقم الجزء */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold mb-1">٥. عدد المجلدات</label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    disabled={Boolean(createdBook)}
                    value={volumesCount}
                    onChange={(e) => setVolumesCount(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">٦. رقم الجزء (إن وجد)</label>
                  <input
                    type="text"
                    disabled={Boolean(createdBook)}
                    value={partNumber}
                    onChange={(e) => setPartNumber(e.target.value)}
                    placeholder="مثال: 1"
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${inputSurface}`}
                  />
                </div>
              </div>
            </div>

            {/* 4. وصف مختصر اختياري */}
            <div>
              <label className="block text-xs font-bold mb-1">٤. وصف مختصر اختياري</label>
              <textarea
                rows={2}
                disabled={Boolean(createdBook)}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="نبذة مختصرة عن الكتاب أو طبعته أو تحقيقه..."
                className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${inputSurface}`}
              />
            </div>

            {/* 7. زر إرفاق ملف PDF — Android / Mobile File Picker + Multi-PDF */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold">
                  ٧. إرفاق ملف PDF (يمكن اختيار أكثر من ملف من التنزيلات أو المستندات على الهاتف)
                </label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  إرفاق ملف PDF
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handlePickFiles}
                className="hidden"
              />
              <input
                ref={replaceInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleReplacePickedFile}
                className="hidden"
              />

              {queuedFiles.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-2xl border-2 border-dashed border-emerald-500/35 p-5 text-center hover:bg-emerald-500/5 transition"
                >
                  <Upload className="w-6 h-6 mx-auto mb-1.5 text-emerald-500" />
                  <div className="text-xs font-bold">
                    اضغط لاختيار ملف أو عدة ملفات PDF من ذاكرة الهاتف (التنزيلات / المستندات)
                  </div>
                  <div className="text-[11px] opacity-70 mt-1">
                    يدعم الرفع المتدرج واستكمال الرفع تلقائياً عند انقطاع الإنترنت حتى ١٥٠ ميجابايت للملف
                  </div>
                </button>
              ) : (
                <div className="space-y-2">
                  {queuedFiles.map((qf) => (
                    <div
                      key={qf.localId}
                      className={`rounded-2xl border p-3 space-y-2 ${
                        isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#101412] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{qf.file.name}</div>
                            <div className="text-[11px] opacity-70">
                              الحجم: {formatFileSizeArabic(qf.file.size)}
                              {qf.status === 'uploading' && ` • جاري الرفع: ${qf.progress}%`}
                              {qf.status === 'done' && ' • تم الحفظ في التخزين الدائم'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {qf.status !== 'done' && !saving && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setReplaceTargetLocalId(qf.localId);
                                  replaceInputRef.current?.click();
                                }}
                                className="px-2 py-1 rounded-lg bg-blue-600/15 text-blue-500 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <RefreshCw className="w-3 h-3" />
                                استبدال
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveQueuedFile(qf.localId)}
                                className="p-1.5 rounded-lg bg-rose-600/15 text-rose-500"
                                aria-label="حذف الملف"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {qf.status === 'done' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          )}
                        </div>
                      </div>

                      {(qf.status === 'uploading' || qf.status === 'done') && (
                        <div className="w-full h-2 rounded-full bg-current/10 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-200"
                            style={{ width: `${qf.progress}%` }}
                          />
                        </div>
                      )}

                      {qf.error && (
                        <div className="text-[11px] text-rose-500 font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {qf.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500 font-bold">
                {formError}
              </div>
            )}
            {successNote && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-500 font-bold">
                {successNote}
              </div>
            )}

            {/* 8. زر حفظ الكتاب */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-current/20 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#06684E] hover:bg-emerald-700 text-white text-sm font-extrabold disabled:opacity-50"
              >
                {saving ? 'جاري حفظ الكتاب ورفع الملفات...' : 'حفظ الكتاب'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
