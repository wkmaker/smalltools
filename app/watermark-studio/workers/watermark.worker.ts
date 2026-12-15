/// <reference lib="webworker" />

import { drawWatermarkLayersCore, type LogoDrawable } from '../utils/drawWatermarkCore';
import type { ExportConfig, LogoWatermarkConfig, TextWatermarkConfig } from '../types';

export type WorkerRequest =
  | {
      id: number;
      type: 'render-image';
      file: Blob;
      logoBlob: Blob | null;
      textCfg: TextWatermarkConfig;
      logoCfg: LogoWatermarkConfig;
      exportCfg: ExportConfig;
      resolvedText: string;
    }
  | {
      id: number;
      type: 'render-pdf';
      file: Blob;
      logoBlob: Blob | null;
      textCfg: TextWatermarkConfig;
      logoCfg: LogoWatermarkConfig;
      resolvedText: string;
    };

export type WorkerResponse =
  | { id: number; type: 'progress'; current: number; total: number }
  | { id: number; type: 'result'; blob: Blob }
  | { id: number; type: 'error'; message: string };

let pdfLibPromise: Promise<typeof import('pdf-lib')> | null = null;
function loadPdfLibInWorker() {
  if (!pdfLibPromise) {
    pdfLibPromise = import('pdf-lib');
  }
  return pdfLibPromise;
}

async function handleRenderImage(req: Extract<WorkerRequest, { type: 'render-image' }>): Promise<Blob> {
  const bitmap = await createImageBitmap(req.file);
  let logoBitmap: ImageBitmap | null = null;
  let canvas: OffscreenCanvas | null = null;

  try {
    if (req.logoCfg.enabled && req.logoBlob) {
      logoBitmap = await createImageBitmap(req.logoBlob);
    }

    const width = bitmap.width;
    const height = bitmap.height;
    canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('OFFSCREEN_CONTEXT_FAILED');

    if (req.exportCfg.imageFormat === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const logoDrawable: LogoDrawable | null = logoBitmap
      ? { source: logoBitmap, width: logoBitmap.width, height: logoBitmap.height }
      : null;

    drawWatermarkLayersCore(
      ctx,
      width,
      height,
      req.textCfg,
      req.logoCfg,
      logoDrawable,
      req.resolvedText
    );

    const mime =
      req.exportCfg.imageFormat === 'jpeg'
        ? 'image/jpeg'
        : req.exportCfg.imageFormat === 'webp'
          ? 'image/webp'
          : 'image/png';

    return await canvas.convertToBlob({
      type: mime,
      quality: req.exportCfg.imageFormat === 'png' ? undefined : req.exportCfg.quality,
    });
  } finally {
    // 主動釋放 GPU / ImageBitmap 與 OffscreenCanvas 緩衝區，避免批次處理記憶體累積
    bitmap.close();
    if (logoBitmap) logoBitmap.close();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

async function handleRenderPdf(
  req: Extract<WorkerRequest, { type: 'render-pdf' }>,
  postProgress: (current: number, total: number) => void
): Promise<Blob> {
  const PDFLib = await loadPdfLibInWorker();
  const pdfBuffer = await req.file.arrayBuffer();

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

  let logoBitmap: ImageBitmap | null = null;
  try {
    if (req.logoCfg.enabled && req.logoBlob) {
      logoBitmap = await createImageBitmap(req.logoBlob);
    }

    const logoDrawable: LogoDrawable | null = logoBitmap
      ? { source: logoBitmap, width: logoBitmap.width, height: logoBitmap.height }
      : null;

    const pages = pdfDoc.getPages();
    const total = pages.length;
    const overlayCache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>();

    for (let i = 0; i < total; i++) {
      postProgress(i + 1, total);

      const page = pages[i];
      const { width, height } = page.getSize();
      const sizeKey = `${Math.round(width)}x${Math.round(height)}`;

      let embeddedOverlay = overlayCache.get(sizeKey);
      if (!embeddedOverlay) {
        const renderScale = Math.min(2.2, 2000 / Math.max(width, height));
        const overlayCanvas = new OffscreenCanvas(
          Math.max(64, Math.round(width * renderScale)),
          Math.max(64, Math.round(height * renderScale))
        );
        try {
          const ctx = overlayCanvas.getContext('2d');
          if (!ctx) throw new Error('OFFSCREEN_CONTEXT_FAILED');

          drawWatermarkLayersCore(
            ctx,
            overlayCanvas.width,
            overlayCanvas.height,
            req.textCfg,
            req.logoCfg,
            logoDrawable,
            req.resolvedText
          );

          const pngBlob = await overlayCanvas.convertToBlob({ type: 'image/png' });
          const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
          embeddedOverlay = await pdfDoc.embedPng(pngBytes);
          overlayCache.set(sizeKey, embeddedOverlay);
        } finally {
          overlayCanvas.width = 0;
          overlayCanvas.height = 0;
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
  } finally {
    if (logoBitmap) logoBitmap.close();
  }
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    let blob: Blob;
    if (req.type === 'render-image') {
      blob = await handleRenderImage(req);
    } else {
      blob = await handleRenderPdf(req, (current, total) => {
        const msg: WorkerResponse = { id: req.id, type: 'progress', current, total };
        self.postMessage(msg);
      });
    }
    const res: WorkerResponse = { id: req.id, type: 'result', blob };
    self.postMessage(res);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'WORKER_RENDER_FAILED';
    const res: WorkerResponse = { id: req.id, type: 'error', message };
    self.postMessage(res);
  }
};
