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

export const APP_OFFICIAL_BRAND_NAME = 'تطبيق ترجمان القرآن';
export const APP_OFFICIAL_URL = 'https://turjumanquran-1448.ai.studio';
export const APP_OFFICIAL_STAMP = `— ${APP_OFFICIAL_BRAND_NAME}\n${APP_OFFICIAL_URL}`;

export function appendOfficialBrandStamp(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  if (clean.includes(APP_OFFICIAL_BRAND_NAME)) {
    return clean.includes(APP_OFFICIAL_URL) ? clean : `${clean}\n${APP_OFFICIAL_URL}`;
  }
  return `${clean}\n\n${APP_OFFICIAL_STAMP}`;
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

  lines.push('');
  lines.push(APP_OFFICIAL_STAMP);

  return lines.join('\n').trim();
}

export function formatDuaOrTextForShare(opts: {
  title?: string;
  body: string;
  reference?: string;
  benefit?: string;
}): string {
  const lines: string[] = [];
  if (opts.title?.trim()) lines.push(opts.title.trim());
  if (opts.body?.trim()) lines.push(opts.body.trim());
  if (opts.benefit?.trim()) lines.push(`الفضل: ${opts.benefit.trim()}`);
  if (opts.reference?.trim()) lines.push(`المصدر: ${opts.reference.trim()}`);
  lines.push('');
  lines.push(APP_OFFICIAL_STAMP);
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

export async function shareTextWithBrandFallback(opts: {
  title: string;
  text: string;
}): Promise<{ shared: boolean; copied: boolean; formatted: string }> {
  const formatted = appendOfficialBrandStamp(opts.text);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${opts.title} — ${APP_OFFICIAL_BRAND_NAME}`,
        text: formatted
      });
      return { shared: true, copied: false, formatted };
    } catch {
      // User dismissed or iframe blocked Web Share API -> graceful clipboard fallback
    }
  }

  const copyRes = await copyTextToClipboardSafe(formatted);
  return { shared: false, copied: copyRes.ok, formatted };
}

export async function copyHadithFormatted(
  payload: CopyHadithPayload
): Promise<{ ok: boolean; text: string; formatted: string }> {
  const formatted = formatHadithForCopy(payload);
  return copyTextToClipboardSafe(formatted);
}

/**
 * Draws the official Tarjuman Al-Quran geometric emblem / logo onto any Canvas share card
 */
export function drawTarjumanLogoEmblem(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
  strokeColor = '#FDE68A',
  fillColor = 'rgba(253, 230, 138, 0.14)'
) {
  ctx.save();
  ctx.translate(centerX, centerY);

  // Outer 8-point Islamic star (Rub el Hizb)
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.8, radius * 0.08);

  const side = radius * 1.38;
  ctx.beginPath();
  ctx.rect(-side / 2, -side / 2, side, side);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.beginPath();
  ctx.rect(-side / 2, -side / 2, side, side);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Inner circle + Quran open-book silhouette
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 83, 45, 0.85)';
  ctx.fill();
  ctx.stroke();

  // Simple crisp open book glyph
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.22);
  ctx.quadraticCurveTo(-radius * 0.2, radius * 0.08, -radius * 0.34, radius * 0.16);
  ctx.lineTo(-radius * 0.34, -radius * 0.18);
  ctx.quadraticCurveTo(-radius * 0.16, -radius * 0.24, 0, -radius * 0.1);
  ctx.quadraticCurveTo(radius * 0.16, -radius * 0.24, radius * 0.34, -radius * 0.18);
  ctx.lineTo(radius * 0.34, radius * 0.16);
  ctx.quadraticCurveTo(radius * 0.2, radius * 0.08, 0, radius * 0.22);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.6, radius * 0.07);
  ctx.stroke();

  ctx.restore();
}
