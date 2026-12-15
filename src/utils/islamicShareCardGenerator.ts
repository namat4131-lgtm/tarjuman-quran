/**
 * High-resolution Islamic Share Card Generator (HTML5 Canvas)
 * Renders an elegant RTL card branded with «تطبيق ترجمان القرآن» and the official app logo.
 */
import { OFFICIAL_APP_LOGO_URL } from './i18n';
import {
  APP_OFFICIAL_STAMP,
  drawTarjumanLogoEmblem
} from './copyHadithHelper';

function loadLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface ShareCardPayload {
  kind: 'sunnah' | 'bidah';
  number: number;
  categoryLabel: string;
  title: string;
  bodyText: string;
  evidenceText: string;
  sourceLine: string;
  gradeLabel: string;
  footerNote?: string;
}

function wrapRtlText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 4) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[،.؛:]$/, '')}…`;
  }
  return lines;
}

export async function generateIslamicShareCardBlob(
  payload: ShareCardPayload
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isSunnah = payload.kind === 'sunnah';

  // Background Archival Parchment / Refined Palette
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isSunnah) {
    bgGrad.addColorStop(0, '#FBF9F4');
    bgGrad.addColorStop(0.55, '#F5EFE2');
    bgGrad.addColorStop(1, '#EFE6D5');
  } else {
    bgGrad.addColorStop(0, '#FCF8F6');
    bgGrad.addColorStop(0.55, '#F6ECE7');
    bgGrad.addColorStop(1, '#EFE0D9');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const primaryAccent = isSunnah ? '#14532D' : '#881337';
  const secondaryAccent = isSunnah ? '#92612B' : '#9A3412';
  const subtleBorder = isSunnah ? 'rgba(20, 83, 45, 0.22)' : 'rgba(136, 19, 55, 0.22)';
  const panelFill = isSunnah ? 'rgba(255, 255, 255, 0.84)' : 'rgba(255, 255, 255, 0.86)';

  // Outer double archival frame
  ctx.strokeStyle = subtleBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, width - 84, height - 84);
  ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Header band
  ctx.fillStyle = primaryAccent;
  ctx.fillRect(56, 56, width - 112, 138);

  // Official App Logo inside header (RTL right side)
  const logoImg = await loadLogoImage(OFFICIAL_APP_LOGO_URL);
  const logoCenterX = width - 126;
  const logoCenterY = 125;
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, 34, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, logoCenterX - 34, logoCenterY - 34, 68, 68);
    ctx.restore();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, 34, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    drawTarjumanLogoEmblem(ctx, logoCenterX, logoCenterY, 30, '#FDE68A');
  }

  // Brand lockup inside header (RTL)
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 32px Cairo, Tajawal, sans-serif';
  ctx.fillText('تطبيق ترجمان القرآن', width - 178, 114);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 24px Cairo, Tajawal, sans-serif';
  ctx.fillText(
    isSunnah
      ? `موسوعة ١٠٠ سُنّة نبوية مهجورة · بطاقة رقم ${payload.number}`
      : `موسوعة ١٠٠ بدعة ومحذور شرعي · مسألة رقم ${payload.number}`,
    width - 178,
    160
  );

  // Left-side archival index number
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = '800 76px Cairo, sans-serif';
  ctx.fillText(String(payload.number).padStart(2, '0'), 96, 152);

  // Category & Grade line
  ctx.textAlign = 'right';
  ctx.fillStyle = secondaryAccent;
  ctx.font = '700 24px Cairo, Tajawal, sans-serif';
  ctx.fillText(`${payload.categoryLabel}  ·  ${payload.gradeLabel}`, width - 96, 258);

  // Main Title
  ctx.fillStyle = '#1C1917';
  ctx.font = '800 44px Cairo, Amiri, serif';
  const titleLines = wrapRtlText(ctx, payload.title, width - 192, 2);
  let cursorY = 326;
  for (const line of titleLines) {
    ctx.fillText(line, width - 96, cursorY);
    cursorY += 62;
  }

  // Hairline divider
  cursorY += 12;
  ctx.strokeStyle = subtleBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, cursorY);
  ctx.lineTo(width - 96, cursorY);
  ctx.stroke();

  // Primary Summary / Application Box
  cursorY += 48;
  ctx.fillStyle = '#292524';
  ctx.font = '600 28px Cairo, Tajawal, sans-serif';
  const bodyLines = wrapRtlText(ctx, payload.bodyText, width - 192, 5);
  for (const line of bodyLines) {
    ctx.fillText(line, width - 96, cursorY);
    cursorY += 46;
  }

  // Evidence / Hadith Box
  cursorY += 28;
  const boxTop = cursorY;
  const evidenceLines = wrapRtlText(ctx, payload.evidenceText, width - 248, 6);
  const boxHeight = Math.max(210, evidenceLines.length * 46 + 110);

  ctx.fillStyle = panelFill;
  ctx.fillRect(88, boxTop, width - 176, boxHeight);
  ctx.strokeStyle = subtleBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(88, boxTop, width - 176, boxHeight);

  ctx.fillStyle = primaryAccent;
  ctx.font = '700 23px Cairo, Tajawal, sans-serif';
  ctx.fillText(
    isSunnah ? 'الدليل النبوي الموثق:' : 'الدليل والتأصيل الشرعي:',
    width - 124,
    boxTop + 44
  );

  ctx.fillStyle = '#1C1917';
  ctx.font = '600 26px Amiri, Cairo, serif';
  let evY = boxTop + 92;
  for (const line of evidenceLines) {
    ctx.fillText(line, width - 124, evY);
    evY += 45;
  }

  // Source & Takhrij citation
  const citeY = Math.min(height - 175, boxTop + boxHeight + 52);
  ctx.fillStyle = '#57534E';
  ctx.font = '600 22px Cairo, Tajawal, sans-serif';
  const sourceLines = wrapRtlText(ctx, payload.sourceLine, width - 192, 2);
  let sY = citeY;
  for (const line of sourceLines) {
    ctx.fillText(line, width - 96, sY);
    sY += 36;
  }

  // Footer
  ctx.strokeStyle = subtleBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, height - 124);
  ctx.lineTo(width - 96, height - 124);
  ctx.stroke();

  ctx.fillStyle = primaryAccent;
  ctx.font = '700 22px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    payload.footerNote || 'تطبيق ترجمان القرآن — علم شرعي موثق من الكتاب والسنة',
    width - 96,
    height - 82
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = '#78716C';
  ctx.font = '600 20px Cairo, sans-serif';
  ctx.fillText('Tarjuman Al-Quran', 96, height - 82);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}

export function buildPlainShareText(payload: ShareCardPayload): string {
  const header =
    payload.kind === 'sunnah'
      ? `من موسوعة «١٠٠ سُنّة نبوية مهجورة» — تطبيق ترجمان القرآن`
      : `من موسوعة «١٠٠ بدعة ومحذور شرعي» — تطبيق ترجمان القرآن`;

  return [
    header,
    `#${payload.number} — ${payload.title}`,
    `التصنيف: ${payload.categoryLabel} (${payload.gradeLabel})`,
    '',
    payload.bodyText,
    '',
    payload.kind === 'sunnah' ? `الحديث النبوي:` : `الدليل الشرعي:`,
    payload.evidenceText,
    '',
    `المصدر: ${payload.sourceLine}`,
    '',
    APP_OFFICIAL_STAMP
  ].join('\n');
}
