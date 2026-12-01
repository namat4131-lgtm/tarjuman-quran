/**
 * Clean, complete Hadith clipboard formatting & safe copy helper with fallback.
 * Never copies UI buttons or design elements — ONLY authentic Hadith text and scholarly metadata.
 */

export interface CopyHadithPayload {
  text?: string;
  matnText?: string;
  isnadText?: string;
  companionName?: string;
  companionNameAr?: string;
  bookTitleAr: string;
  hadithNumber: string | number;
  chapterTitleAr?: string;
  gradeLabel?: string;
  gradeLabelAr?: string;
}

export function formatHadithForCopy(payload: CopyHadithPayload): string {
  const lines: string[] = [];
  const matn = (payload.matnText || payload.text || '').replace(/\s+/g, ' ').trim();
  const isnad = (payload.isnadText || '').replace(/\s+/g, ' ').trim();
  const companion = (payload.companionName || payload.companionNameAr || '').trim();
  const grade = (payload.gradeLabel || payload.gradeLabelAr || '').trim();

  if (isnad && matn && !matn.startsWith(isnad.slice(0, 24))) {
    lines.push(`${isnad} ${matn}`);
  } else if (matn) {
    lines.push(matn);
  } else if (isnad) {
    lines.push(isnad);
  }

  lines.push('');

  if (companion) {
    lines.push(`الراوي: ${companion}`);
  }

  const numStr = String(payload.hadithNumber ?? '').trim();
  const sourceLine = numStr
    ? `المصدر: ${payload.bookTitleAr} — حديث رقم (${numStr})`
    : `المصدر: ${payload.bookTitleAr}`;
  lines.push(sourceLine);

  if (payload.chapterTitleAr && payload.chapterTitleAr.trim()) {
    lines.push(`الباب: ${payload.chapterTitleAr.trim()}`);
  }

  if (grade && !grade.includes('لم يتحدد')) {
    lines.push(`درجة الحديث: ${grade}`);
  }

  return lines.join('\n').trim();
}

export async function copyTextToClipboardSafe(
  text: string
): Promise<{ ok: boolean; text: string; formatted: string }> {
  if (!text) return { ok: false, text: '', formatted: '' };

  // 1. Modern Clipboard API
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, text, formatted: text };
    } catch {
      // Fall through to execCommand fallback
    }
  }

  // 2. Legacy textarea fallback (works in many sandboxed iframes where navigator.clipboard is restricted)
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(ta);
      if (succeeded) {
        return { ok: true, text, formatted: text };
      }
    } catch {
      // Fall through to manual copy modal/panel
    }
  }

  return { ok: false, text, formatted: text };
}

export async function copyHadithFormatted(
  payload: CopyHadithPayload
): Promise<{ ok: boolean; text: string; formatted: string }> {
  const formatted = formatHadithForCopy(payload);
  return copyTextToClipboardSafe(formatted);
}
