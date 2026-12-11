import type { LibraryBookRecord, LibraryPdfAttachment } from '../data/islamicLibraryTypes';
import { apiUrl } from './apiBase';

export interface PdfUploadProgressEvent {
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
  uploadedChunks: number;
  totalChunks: number;
  stage: 'validating' | 'initializing' | 'uploading' | 'resuming' | 'assembling' | 'done';
}

const DEFAULT_CHUNK_SIZE = 512 * 1024; // 512 KB per chunk — ideal for mobile & resumable uploads
const MAX_CHUNK_RETRIES = 4;

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('تعذر قراءة بيانات الملف من الجهاز.'));
    reader.readAsDataURL(blob);
  });
}

export async function validateLocalPdfHeader(file: File): Promise<boolean> {
  if (!file || file.size < 32) return false;
  try {
    const headBlob = file.slice(0, 5);
    const text = await headBlob.text();
    return text === '%PDF-';
  } catch {
    return false;
  }
}

export async function uploadLibraryPdfResumable(params: {
  file: File;
  bookId: string;
  ownerToken: string;
  volumeId?: string;
  replacePdfId?: string;
  onProgress?: (ev: PdfUploadProgressEvent) => void;
}): Promise<{ book: LibraryBookRecord; attachment: LibraryPdfAttachment }> {
  const { file, bookId, ownerToken, volumeId, replacePdfId, onProgress } = params;

  onProgress?.({
    percent: 1,
    uploadedBytes: 0,
    totalBytes: file.size,
    uploadedChunks: 0,
    totalChunks: Math.max(1, Math.ceil(file.size / DEFAULT_CHUNK_SIZE)),
    stage: 'validating'
  });

  if (file.size > 150 * 1024 * 1024) {
    throw new Error('حجم الملف يتجاوز الحد الأقصى المسموح (١٥٠ ميجابايت).');
  }

  const validHeader = await validateLocalPdfHeader(file);
  if (!validHeader) {
    throw new Error('الملف المختار ليس ملف PDF صالحاً (يرجى اختيار ملف بامتداد .pdf سليم).');
  }

  const chunkSize = DEFAULT_CHUNK_SIZE;
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));

  onProgress?.({
    percent: 3,
    uploadedBytes: 0,
    totalBytes: file.size,
    uploadedChunks: 0,
    totalChunks,
    stage: 'initializing'
  });

  const initRes = await fetch(apiUrl('/api/library/uploads/init'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ownerToken}`
    },
    body: JSON.stringify({
      bookId,
      originalName: file.name || 'book.pdf',
      fileSizeBytes: file.size,
      totalChunks,
      chunkSize,
      volumeId,
      replacePdfId
    })
  });

  const initData = await initRes.json().catch(() => ({}));
  if (!initRes.ok) {
    throw new Error(initData.error || 'تعذر تهيئة جلسة رفع ملف PDF.');
  }

  const uploadId: string = initData.uploadId;
  const alreadyUploaded = new Set<number>(
    Array.isArray(initData.uploadedChunks) ? initData.uploadedChunks : []
  );

  let completedChunks = alreadyUploaded.size;
  const isResuming = completedChunks > 0;

  if (isResuming) {
    onProgress?.({
      percent: Math.min(95, Math.round((completedChunks / totalChunks) * 92) + 3),
      uploadedBytes: Math.min(file.size, completedChunks * chunkSize),
      totalBytes: file.size,
      uploadedChunks: completedChunks,
      totalChunks,
      stage: 'resuming'
    });
  }

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    if (alreadyUploaded.has(chunkIndex)) continue;

    const start = chunkIndex * chunkSize;
    const end = Math.min(file.size, start + chunkSize);
    const slice = file.slice(start, end);
    const base64Data = await blobToBase64(slice);

    let lastErr: Error | null = null;
    for (let attempt = 1; attempt <= MAX_CHUNK_RETRIES; attempt++) {
      try {
        const chunkRes = await fetch(
          apiUrl(`/api/library/uploads/${encodeURIComponent(uploadId)}/chunk`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${ownerToken}`
            },
            body: JSON.stringify({ chunkIndex, base64Data })
          }
        );
        const chunkJson = await chunkRes.json().catch(() => ({}));
        if (!chunkRes.ok) {
          // Do not retry 4xx validation/auth errors
          if (chunkRes.status >= 400 && chunkRes.status < 500) {
            throw new Error(chunkJson.error || 'رفض الخادم الجزء المرفوع.');
          }
          throw new Error(chunkJson.error || 'خطأ مؤقت أثناء إرسال الجزء.');
        }
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error('انقطع الاتصال أثناء الرفع.');
        if (attempt < MAX_CHUNK_RETRIES) {
          await new Promise((r) => setTimeout(r, attempt * 900));
        }
      }
    }

    if (lastErr) {
      // Mark upload failure honestly on the book so user can resume/retry later
      await fetch(apiUrl(`/api/library/books/${encodeURIComponent(bookId)}/upload-failed`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`
        },
        body: JSON.stringify({
          reason: `توقف الرفع عند الجزء ${chunkIndex + 1} من ${totalChunks}: ${lastErr.message}`
        })
      }).catch(() => {});
      throw new Error(
        `انقطع الرفع عند ${Math.round((completedChunks / totalChunks) * 100)}% — أعد اختيار نفس الملف لاستكمال الرفع من حيث توقف.`
      );
    }

    completedChunks += 1;
    onProgress?.({
      percent: Math.min(95, Math.round((completedChunks / totalChunks) * 92) + 3),
      uploadedBytes: Math.min(file.size, completedChunks * chunkSize),
      totalBytes: file.size,
      uploadedChunks: completedChunks,
      totalChunks,
      stage: 'uploading'
    });
  }

  onProgress?.({
    percent: 97,
    uploadedBytes: file.size,
    totalBytes: file.size,
    uploadedChunks: totalChunks,
    totalChunks,
    stage: 'assembling'
  });

  const completeRes = await fetch(
    apiUrl(`/api/library/uploads/${encodeURIComponent(uploadId)}/complete`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      }
    }
  );
  const completeData = await completeRes.json().catch(() => ({}));
  if (!completeRes.ok) {
    throw new Error(completeData.error || 'تعذر حفظ ملف PDF النهائي في التخزين الدائم.');
  }

  onProgress?.({
    percent: 100,
    uploadedBytes: file.size,
    totalBytes: file.size,
    uploadedChunks: totalChunks,
    totalChunks,
    stage: 'done'
  });

  return {
    book: completeData.book as LibraryBookRecord,
    attachment: completeData.attachment as LibraryPdfAttachment
  };
}
