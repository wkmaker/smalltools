import { loadPdfScripts } from '@/app/utils/pdfHelper';
import { resolveWatermarkText } from '../engine';
import { drawWatermarkLayersCore, type LogoDrawable } from './drawWatermarkCore';
import type {
  ExportConfig,
  LogoWatermarkConfig,
  TextWatermarkConfig,
  WatermarkFileItem,
} from '../types';

/**
 * 載入圖片元素（對稱監聽 onload / onerror 防掛起）
 */
export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
    img.src = src;
  });
}

/**
 * 主執行緒 Canvas 雙層浮水印繪製（即時預覽與不支援 OffscreenCanvas 時的降級路徑）
 */
export function drawWatermarkLayers(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoImg: HTMLImageElement | null,
  resolvedText: string
): void {
  const logoDrawable: LogoDrawable | null =
    logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0
      ? { source: logoImg, width: logoImg.naturalWidth, height: logoImg.naturalHeight }
      : null;

  drawWatermarkLayersCore(
    ctx,
    canvasWidth,
    canvasHeight,
    textCfg,
    logoCfg,
    logoDrawable,
    resolvedText
  );
}

/**
 * 將 SVG 或圖片元素光柵化為透明 PNG Blob（確保傳入 Worker 的 createImageBitmap 100% 相容）
 */
export async function rasterizeImageToPngBlob(img: HTMLImageElement): Promise<Blob | null> {
  const w = Math.min(2048, img.naturalWidth || 512);
  const h = Math.min(2048, img.naturalHeight || 512);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * 主執行緒降級路徑：以原始解析度為圖片加上雙層浮水印並匯出 Blob（附嚴格 Canvas 記憶體回收）
 */
export async function renderImageWithWatermarkMainThread(
  file: Blob,
  fileItem: WatermarkFileItem,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoImg: HTMLImageElement | null,
  exportCfg: ExportConfig
): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');

  try {
    const img = await loadHtmlImage(objectUrl);
    const width = img.naturalWidth || fileItem.width || 1200;
    const height = img.naturalHeight || fileItem.height || 800;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_CONTEXT_FAILED');

    if (exportCfg.imageFormat === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(img, 0, 0, width, height);

    const resolvedText = resolveWatermarkText(textCfg.text, {
      exif: fileItem.exif,
      fileName: fileItem.fileName,
    });
    drawWatermarkLayers(ctx, width, height, textCfg, logoCfg, logoImg, resolvedText);

    const mime =
      exportCfg.imageFormat === 'jpeg'
        ? 'image/jpeg'
        : exportCfg.imageFormat === 'webp'
          ? 'image/webp'
          : 'image/png';

    const outBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => resolve(b),
        mime,
        exportCfg.imageFormat === 'png' ? undefined : exportCfg.quality
      );
    });

    if (!outBlob) throw new Error('IMAGE_EXPORT_FAILED');
    return outBlob;
  } finally {
    URL.revokeObjectURL(objectUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * 使用 PDF.js 取得 PDF 總頁數並渲染指定頁碼高清晰度預覽圖（按需讀取 File，渲染後主動釋放 Canvas）
 */
export async function renderPdfPagePreview(
  pdfFile: Blob,
  pageIndex: number = 0,
  maxDimension: number = 1400
): Promise<{ dataUrl: string; width: number; height: number; pageCount: number }> {
  const { pdfjsLib } = await loadPdfScripts();
  const pdfBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: pdfBuffer });

  let pdfDoc: Awaited<typeof loadingTask.promise>;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err: unknown) {
    const e = err as { name?: string; message?: string };
    const msg = String(e?.message || err || '');
    if (e?.name === 'PasswordException' || /password|encrypted/i.test(msg)) {
      throw new Error('PDF_PASSWORD_REQUIRED');
    }
    throw err;
  }

  const canvas = document.createElement('canvas');
  try {
    const pageCount = pdfDoc.numPages;
    const safeIndex = Math.max(0, Math.min(pageCount - 1, pageIndex));
    const page = await pdfDoc.getPage(safeIndex + 1);
    const unscaled = page.getViewport({ scale: 1.0 });

    const scale = Math.max(1.2, Math.min(2.6, maxDimension / Math.max(unscaled.width, unscaled.height)));
    const viewport = page.getViewport({ scale });

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_CONTEXT_FAILED');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: ctx,
      viewport,
      annotationMode: pdfjsLib.AnnotationMode.ENABLE,
    }).promise;

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
      width: unscaled.width,
      height: unscaled.height,
      pageCount,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    const disposable = pdfDoc as unknown as { destroy?: () => Promise<void>; cleanup?: () => Promise<void> };
    await (disposable.destroy ? disposable.destroy() : disposable.cleanup?.())?.catch(() => {});
  }
}

/**
 * 主執行緒降級路徑：將透明浮水印疊層 PNG 疊加至 PDF 每一頁（附嚴格 Canvas 記憶體回收）
 */
export async function renderPdfWithWatermarkMainThread(
  pdfFile: Blob,
  fileItem: WatermarkFileItem,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoImg: HTMLImageElement | null,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const { PDFLib } = await loadPdfScripts();
  const pdfBuffer = await pdfFile.arrayBuffer();

  let pdfDoc: Awaited<ReturnType<typeof PDFLib.PDFDocument.load>>;
  try {
    pdfDoc = await PDFLib.PDFDocument.load(pdfBuffer);
  } catch (err: unknown) {
    const e = err as { message?: string };
    if (/encrypted|password/i.test(String(e?.message || err || ''))) {
      throw new Error('PDF_PASSWORD_REQUIRED');
    }
    throw err;
  }

  const pages = pdfDoc.getPages();
  const total = pages.length;
  const resolvedText = resolveWatermarkText(textCfg.text, {
    exif: fileItem.exif,
    fileName: fileItem.fileName,
  });

  const overlayCache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>();

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    await new Promise((r) => setTimeout(r, 0));

    const page = pages[i];
    const { width, height } = page.getSize();
    const sizeKey = `${Math.round(width)}x${Math.round(height)}`;

    let embeddedOverlay = overlayCache.get(sizeKey);
    if (!embeddedOverlay) {
      const renderScale = Math.min(2.2, 2000 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(64, Math.round(width * renderScale));
      canvas.height = Math.max(64, Math.round(height * renderScale));
      try {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('CANVAS_CONTEXT_FAILED');

        drawWatermarkLayers(ctx, canvas.width, canvas.height, textCfg, logoCfg, logoImg, resolvedText);

        const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!pngBlob) throw new Error('WATERMARK_LAYER_FAILED');
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        embeddedOverlay = await pdfDoc.embedPng(pngBytes);
        overlayCache.set(sizeKey, embeddedOverlay);
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }

    page.drawImage(embeddedOverlay, {
      x: 0,
      y: 0,
      width,
      height,
    });
  }

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  return new Blob([new Uint8Array(savedBytes)], { type: 'application/pdf' });
}
