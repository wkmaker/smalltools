// app/hourly-rate-calculator/shareCardImage.ts
// IG / Threads 限動用的結果卡片（1080×1920 PNG），完全在瀏覽器用 canvas 繪製，不上傳任何資料。
// 版面計算（斷行）是純函式，可單元測試；繪圖與分享只在瀏覽器執行。
import { downloadBlob } from '../utils/downloadBlob.ts';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

const FONT_STACK = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif';
const ACCENT = '#00f5a0';
const TEXT_MAIN = '#f8fafc';
const TEXT_SUB = '#94a3b8';

export interface ShareCardData {
  brand: string;
  basis: string;
  prCaption: string;
  pr: string;
  label: string;
  desc: string;
  rows: { label: string; value: string }[];
  footer: string;
  url: string;
}

/**
 * 依可用寬度把文字切成多行：中日韓字元逐字斷，英數單字整個保留。
 * 超過 maxLines 時最後一行以「…」收尾。
 */
export function wrapText(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
  maxLines = Infinity
): string[] {
  const tokens = text.match(/[A-Za-z0-9$.,%'’"!?:;()\-/+]+|\s+|./gu) ?? [];
  const lines: string[] = [];
  let current = '';

  for (const token of tokens) {
    const candidate = current + token;
    if (measure(candidate) <= maxWidth || current === '') {
      current = candidate;
      continue;
    }
    lines.push(current.trimEnd());
    current = token.trimStart();
  }
  if (current.trim() !== '') lines.push(current.trimEnd());

  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 0 && measure(`${last}…`) > maxWidth) {
    last = last.slice(0, -1);
  }
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 在瀏覽器繪製限動卡片並輸出 PNG Blob */
export async function renderShareCard(data: ShareCardData): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('瀏覽器不支援 canvas 2D');

  const font = (size: number, weight = 400) => `${weight} ${size}px ${FONT_STACK}`;
  const pad = 96;
  const contentWidth = STORY_WIDTH - pad * 2;

  // 背景
  const bg = ctx.createLinearGradient(0, 0, STORY_WIDTH, STORY_HEIGHT);
  bg.addColorStop(0, '#0b1220');
  bg.addColorStop(1, '#0d2b26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  ctx.fillStyle = 'rgba(0, 245, 160, 0.08)';
  ctx.beginPath();
  ctx.arc(STORY_WIDTH - 120, 260, 360, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // 品牌與基準
  ctx.fillStyle = ACCENT;
  ctx.font = font(40, 700);
  ctx.fillText(data.brand, pad, 170);
  ctx.fillStyle = TEXT_SUB;
  ctx.font = font(34);
  ctx.fillText(data.basis, pad, 224);

  // PR 主視覺
  ctx.fillStyle = TEXT_SUB;
  ctx.font = font(48, 700);
  ctx.fillText(data.prCaption, pad, 360);
  ctx.fillStyle = ACCENT;
  ctx.font = font(210, 900);
  ctx.fillText(`PR ${data.pr}`, pad - 8, 560);

  // 稱號（最多 2 行）與語錄（最多 3 行）
  ctx.fillStyle = TEXT_MAIN;
  ctx.font = font(72, 900);
  let y = 690;
  for (const line of wrapText(`【${data.label}】`, contentWidth, (s) => ctx.measureText(s).width, 2)) {
    ctx.fillText(line, pad, y);
    y += 92;
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.font = font(40);
  y += 6;
  for (const line of wrapText(`「${data.desc}」`, contentWidth, (s) => ctx.measureText(s).width, 3)) {
    ctx.fillText(line, pad, y);
    y += 58;
  }

  // 數據列：放在語錄下方，且一定在頁尾之上（最多 4 列）
  const footerTop = STORY_HEIGHT - 250;
  const rowHeight = 116;
  const rows = data.rows.slice(0, 4);
  const boxHeight = rowHeight * rows.length + 32;
  const boxTop = Math.min(Math.max(y + 20, 1000), footerTop - 40 - boxHeight);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  roundRect(ctx, pad - 24, boxTop, contentWidth + 48, boxHeight, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 245, 160, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  rows.forEach((row, i) => {
    const rowY = boxTop + 24 + i * rowHeight;
    ctx.fillStyle = TEXT_SUB;
    ctx.font = font(32);
    ctx.fillText(row.label, pad + 12, rowY + 36);
    ctx.fillStyle = TEXT_MAIN;
    ctx.font = font(48, 800);
    const [value] = wrapText(row.value, contentWidth - 24, (s) => ctx.measureText(s).width, 1);
    ctx.fillText(value, pad + 12, rowY + 92);
  });

  // 頁尾
  ctx.fillStyle = TEXT_MAIN;
  ctx.font = font(44, 700);
  ctx.fillText(data.footer, pad, footerTop + 70);
  ctx.fillStyle = ACCENT;
  ctx.font = font(38, 700);
  ctx.fillText(data.url, pad, footerTop + 130);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas 轉 PNG 失敗'))), 'image/png');
  });
}

/**
 * 手機支援檔案分享時開系統分享選單（可直接選 IG），否則下載圖片。
 * @returns 'shared'：已開分享選單、'downloaded'：已下載、'cancelled'：使用者取消
 */
export async function shareOrDownloadImage(
  blob: Blob,
  filename: string,
  title: string
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] });

  if (canShareFiles) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      console.warn('[hourly-rate] 系統分享失敗，改為下載圖片', err);
    }
  }

  downloadBlob(blob, filename);
  return 'downloaded';
}
