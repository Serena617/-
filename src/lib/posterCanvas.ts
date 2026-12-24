import { KnowledgeDiffItem } from '@/types';
import { STATUS_META } from './format';

export interface PosterPayload {
  studentName: string;
  grade: string;
  subject: string;
  lessonNumber: number;
  lessonDate: string;
  lessonHours: number;
  reportText: string;
  knowledgeChanges: KnowledgeDiffItem[];
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  text.split('\n').forEach((para) => {
    if (!para.trim()) {
      lines.push('');
      return;
    }
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  });
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 在浏览器端通过 Canvas 生成 2x 高清家长反馈单 PNG DataURL
 */
export function renderReportPosterDataUrl(payload: PosterPayload): string {
  const width = 390;
  const dpr = 2;
  const cardX = 16;
  const cardW = width - 32;
  const innerW = cardW - 40;

  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) throw new Error('浏览器不支持 Canvas 渲染');

  tempCtx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  const bodyLines = wrapLines(tempCtx, payload.reportText || '', innerW);
  const changes = (payload.knowledgeChanges || []).slice(0, 5);

  const headerH = 132;
  const changesH = changes.length > 0 ? 48 + changes.length * 30 + 14 : 0;
  const bodyH = 44 + bodyLines.length * 23 + 22;
  const footerH = 54;
  const totalH = Math.max(460, 20 + headerH + changesH + bodyH + footerH + 20);

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = totalH * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // 背景
  ctx.fillStyle = '#F2F4F8';
  ctx.fillRect(0, 0, width, totalH);

  // 主卡片
  const cardY = 18;
  const cardH = totalH - 36;
  roundRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E5E9F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 顶部渐变头
  roundRect(ctx, cardX, cardY, cardW, headerH, 16);
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  grad.addColorStop(0, '#3B5BDB');
  grad.addColorStop(1, '#5C7CFA');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.fillRect(cardX, cardY + headerH - 16, cardW, 16);

  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = '12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('课后学情反馈单 · 1对1 专属成长档案', cardX + 20, cardY + 34);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 21px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(`${payload.studentName} · ${payload.grade}${payload.subject}`, cardX + 20, cardY + 68);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(
    `第 ${payload.lessonNumber} 次课  |  ${payload.lessonHours} 课时  |  ${payload.lessonDate}`,
    cardX + 20,
    cardY + 102
  );

  let y = cardY + headerH + 22;

  if (changes.length > 0) {
    ctx.fillStyle = '#5B6472';
    ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('本节知识点跟踪', cardX + 20, y);
    y += 14;

    changes.forEach((c) => {
      roundRect(ctx, cardX + 20, y, cardW - 40, 24, 6);
      ctx.fillStyle =
        c.next_status === 'weak'
          ? '#FDF2F2'
          : c.next_status === 'consolidating'
            ? '#FEF9EC'
            : '#EEF8F2';
      ctx.fill();

      ctx.fillStyle =
        c.next_status === 'weak'
          ? '#C94A4A'
          : c.next_status === 'consolidating'
            ? '#B57614'
            : '#2B7A54';
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(STATUS_META[c.next_status].label, cardX + 28, y + 16);

      ctx.fillStyle = '#1F2937';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      const label = c.topic.length > 18 ? `${c.topic.slice(0, 18)}…` : c.topic;
      ctx.fillText(label, cardX + 76, y + 16);
      y += 30;
    });
    y += 10;
  }

  ctx.strokeStyle = '#EEF1F5';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 20, y);
  ctx.lineTo(cardX + cardW - 20, y);
  ctx.stroke();
  y += 22;

  ctx.fillStyle = '#5B6472';
  ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('老师课后反馈', cardX + 20, y);
  y += 22;

  ctx.fillStyle = '#2B3445';
  ctx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  bodyLines.forEach((line) => {
    if (line) ctx.fillText(line, cardX + 20, y);
    y += 23;
  });

  ctx.fillStyle = '#9AA3B2';
  ctx.font = '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('持续记录每一次进步 · 专属 1对1 学情成长档案', cardX + 20, cardY + cardH - 20);

  return canvas.toDataURL('image/png');
}
