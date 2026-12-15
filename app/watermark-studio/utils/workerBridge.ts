import { resolveWatermarkText } from '../engine';
import type {
  ExportConfig,
  LogoWatermarkConfig,
  TextWatermarkConfig,
  WatermarkFileItem,
} from '../types';
import type { WorkerRequest, WorkerResponse } from '../workers/watermark.worker';
import {
  renderImageWithWatermarkMainThread,
  renderPdfWithWatermarkMainThread,
} from './watermarkRenderer';

interface PendingJob {
  resolve: (blob: Blob) => void;
  reject: (err: Error) => void;
  onProgress?: (current: number, total: number) => void;
}

let workerInstance: Worker | null = null;
let workerFailed = false;
let jobSeq = 0;
const pendingJobs = new Map<number, PendingJob>();

function supportsOffscreenWorker(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap !== 'undefined'
  );
}

function getOrCreateWorker(): Worker | null {
  if (workerFailed || !supportsOffscreenWorker()) return null;
  if (workerInstance) return workerInstance;

  try {
    const worker = new Worker(
      new URL('../workers/watermark.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      const job = pendingJobs.get(msg.id);
      if (!job) return;

      if (msg.type === 'progress') {
        job.onProgress?.(msg.current, msg.total);
      } else if (msg.type === 'result') {
        pendingJobs.delete(msg.id);
        job.resolve(msg.blob);
      } else if (msg.type === 'error') {
        pendingJobs.delete(msg.id);
        job.reject(new Error(msg.message));
      }
    };

    worker.onerror = () => {
      workerFailed = true;
      worker.terminate();
      workerInstance = null;
      pendingJobs.forEach((job) => job.reject(new Error('WORKER_CRASHED')));
      pendingJobs.clear();
    };

    workerInstance = worker;
    return worker;
  } catch {
    workerFailed = true;
    return null;
  }
}

/**
 * 卸載頁面時終止背景 Worker，徹底釋放獨立執行緒與快取資源
 */
export function terminateWatermarkWorker(): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  pendingJobs.forEach((job) => job.reject(new Error('WORKER_TERMINATED')));
  pendingJobs.clear();
}

function runWorkerJob(
  request: WorkerRequest,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> | null {
  const worker = getOrCreateWorker();
  if (!worker) return null;

  return new Promise<Blob>((resolve, reject) => {
    pendingJobs.set(request.id, { resolve, reject, onProgress });
    worker.postMessage(request);
  });
}

/**
 * 智慧分流：優先使用背景 Web Worker + OffscreenCanvas 匯出原解析度圖片，不支援時自動降級主執行緒
 */
export async function renderImageOffMainThread(
  file: Blob,
  fileItem: WatermarkFileItem,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoBlob: Blob | null,
  logoImg: HTMLImageElement | null,
  exportCfg: ExportConfig
): Promise<Blob> {
  const resolvedText = resolveWatermarkText(textCfg.text, {
    exif: fileItem.exif,
    fileName: fileItem.fileName,
  });

  const workerPromise = runWorkerJob({
    id: ++jobSeq,
    type: 'render-image',
    file,
    logoBlob: logoCfg.enabled ? logoBlob : null,
    textCfg,
    logoCfg,
    exportCfg,
    resolvedText,
  });

  if (workerPromise) {
    try {
      return await workerPromise;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg !== 'WORKER_CRASHED' && msg !== 'OFFSCREEN_CONTEXT_FAILED') {
        throw err;
      }
    }
  }

  return renderImageWithWatermarkMainThread(file, fileItem, textCfg, logoCfg, logoImg, exportCfg);
}

/**
 * 智慧分流：優先使用背景 Web Worker + OffscreenCanvas 疊加 PDF 浮水印，不支援時自動降級主執行緒
 */
export async function renderPdfOffMainThread(
  pdfFile: Blob,
  fileItem: WatermarkFileItem,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoBlob: Blob | null,
  logoImg: HTMLImageElement | null,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const resolvedText = resolveWatermarkText(textCfg.text, {
    exif: fileItem.exif,
    fileName: fileItem.fileName,
  });

  const workerPromise = runWorkerJob(
    {
      id: ++jobSeq,
      type: 'render-pdf',
      file: pdfFile,
      logoBlob: logoCfg.enabled ? logoBlob : null,
      textCfg,
      logoCfg,
      resolvedText,
    },
    onProgress
  );

  if (workerPromise) {
    try {
      return await workerPromise;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'PDF_PASSWORD_REQUIRED') {
        throw err;
      }
      if (msg !== 'WORKER_CRASHED' && msg !== 'OFFSCREEN_CONTEXT_FAILED') {
        throw err;
      }
    }
  }

  return renderPdfWithWatermarkMainThread(pdfFile, fileItem, textCfg, logoCfg, logoImg, onProgress);
}
