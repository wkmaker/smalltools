'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ToolLayout from '@/app/components/ToolLayout';
import FaqSection from '@/app/components/FaqSection';
import { downloadBlob } from '@/app/utils/downloadBlob';
import { createSimpleZip } from '@/app/image-processor/utils/zipBuilder';
import {
  buildOutputFilename,
  deduplicateFilenames,
  getDefaultLogoConfig,
  getPresetConfigs,
  parseJpegExif,
} from './engine';
import {
  loadHtmlImage,
  rasterizeImageToPngBlob,
  renderPdfPagePreview,
} from './utils/watermarkRenderer';
import {
  renderImageOffMainThread,
  renderPdfOffMainThread,
  terminateWatermarkWorker,
} from './utils/workerBridge';
import { TRANSLATIONS } from './translations';
import type {
  ExportConfig,
  LogoWatermarkConfig,
  TextWatermarkConfig,
  WatermarkFileItem,
  WatermarkLang,
  WatermarkPresetId,
} from './types';
import FileQueueBar from './components/FileQueueBar';
import ControlPanel from './components/ControlPanel';
import PreviewStage from './components/PreviewStage';
import { usePrv5WatermarkSender } from './usePrv5WatermarkSender';
import styles from './watermark-studio.module.css';

interface WatermarkStudioClientProps {
  lang?: WatermarkLang;
}

const ACCENT_COLOR = '#38bdf8';
const ACCENT_GLOW = 'rgba(56, 189, 248, 0.6)';

function isSupportedFile(file: File): 'image' | 'pdf' | null {
  const name = file.name.toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return 'image';
  }
  return null;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 透過 Canvas 動態繪製範例圖（模擬文件與亮暗區塊，無外部圖片依賴）
 */
async function createSampleImageBlob(lang: WatermarkLang): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_CONTEXT_FAILED');

  // 柔和紙張底色
  const bg = ctx.createLinearGradient(0, 0, 1280, 840);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 840);

  // 卡片主體
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.beginPath();
  ctx.roundRect(96, 84, 1088, 672, 28);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // 頂部深色標題條（方便檢驗亮色/暗色浮水印對比）
  const headerGrad = ctx.createLinearGradient(96, 84, 1184, 200);
  headerGrad.addColorStop(0, '#0f172a');
  headerGrad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(96, 84, 1088, 136, [28, 28, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Noto Sans TC", system-ui, sans-serif';
  ctx.fillText(
    lang === 'en' ? 'SAMPLE DOCUMENT · IDENTITY PREVIEW' : '範例文件預覽 · 浮水印效果測試卡',
    144,
    162
  );

  // 模擬大頭照區塊
  const photoGrad = ctx.createLinearGradient(144, 268, 384, 560);
  photoGrad.addColorStop(0, '#38bdf8');
  photoGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = photoGrad;
  ctx.beginPath();
  ctx.roundRect(144, 268, 240, 300, 16);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(264, 378, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(192, 444, 144, 92, [48, 48, 12, 12]);
  ctx.fill();

  // 模擬資料欄位線條
  ctx.fillStyle = '#334155';
  ctx.font = '600 26px "Noto Sans TC", system-ui, sans-serif';
  const rows =
    lang === 'en'
      ? [
          'HOLDER NAME: ALEX CHEN',
          'DOCUMENT NO: ST-2026-009482',
          'ISSUE DATE: 2026-01-15',
          'PURPOSE: WATERMARK CONTRAST TEST',
        ]
      : [
          '姓名：王小明（範例預覽）',
          '證件編號：ST-2026-009482',
          '核發日期：2026-01-15',
          '備註：此為純前端浮水印對比測試用模擬圖',
        ];
  rows.forEach((line, idx) => {
    ctx.fillText(line, 430, 316 + idx * 68);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(430, 334 + idx * 68, 680, 2);
    ctx.fillStyle = '#334155';
  });

  // 底部深色測試條
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(144, 616, 992, 86, 14);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('DARK REGION CONTRAST CHECK · SMALLTOOLS WATERMARK STUDIO', 180, 666);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('SAMPLE_CREATE_FAILED');
  return blob;
}

export default function WatermarkStudioClient({ lang = 'zh-TW' }: WatermarkStudioClientProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];

  // 注入主題色
  useEffect(() => {
    document.documentElement.style.setProperty('--theme-color', ACCENT_COLOR);
    document.documentElement.style.setProperty('--accent-glow', ACCENT_GLOW);
  }, []);

  // 檔案 Handle 外部參考池：僅保留輕量 File 參照，不預先常駐 ArrayBuffer（大幅降低尖峰 RAM）
  const filesRef = useRef<Map<string, File>>(new Map());
  const logoBlobRef = useRef<Blob | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pdfRenderSeqRef = useRef(0);

  const [files, setFiles] = useState<WatermarkFileItem[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [pdfPageIndex, setPdfPageIndex] = useState(0);
  const [pdfPagePreviewUrl, setPdfPagePreviewUrl] = useState<string | null>(null);
  const [isRenderingPdfPage, setIsRenderingPdfPage] = useState(false);

  const [activePreset, setActivePreset] = useState<WatermarkPresetId | null>('id-card');
  const [textCfg, setTextCfg] = useState<TextWatermarkConfig>(() => getPresetConfigs('id-card', lang).text);
  const [logoCfg, setLogoCfg] = useState<LogoWatermarkConfig>(() => getDefaultLogoConfig());
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [exportCfg, setExportCfg] = useState<ExportConfig>({
    imageFormat: 'png',
    quality: 0.92,
    filenameSuffix: '_watermarked',
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const { status: prv5Status, sendWithProducer: sendToPrv5, focusPrv5, resetPrv5 } = usePrv5WatermarkSender();

  const showToast = useCallback((message: string, isError = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, isError });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  // 卸載時清理計時器、ObjectURL、檔案參照池並終止背景 Worker
  useEffect(() => {
    const urls = objectUrlsRef.current;
    const fileMap = filesRef.current;
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      fileMap.clear();
      logoBlobRef.current = null;
      terminateWatermarkWorker();
    };
  }, []);

  // 當任一參數變更時，將已完成的檔案狀態重置為 ready（避免匯出舊參數結果）
  const invalidateQueueStatus = useCallback(() => {
    setFiles((prev) =>
      prev.some((f) => f.status === 'done' || f.status === 'error')
        ? prev.map((f) => (f.status === 'done' || f.status === 'error' ? { ...f, status: 'ready', errorMsg: undefined } : f))
        : prev
    );
  }, []);

  const handleChangeTextCfg = useCallback(
    (patch: Partial<TextWatermarkConfig>) => {
      setActivePreset(null);
      setTextCfg((prev) => ({ ...prev, ...patch }));
      invalidateQueueStatus();
    },
    [invalidateQueueStatus]
  );

  const handleChangeLogoCfg = useCallback(
    (patch: Partial<LogoWatermarkConfig>) => {
      setLogoCfg((prev) => ({ ...prev, ...patch }));
      invalidateQueueStatus();
    },
    [invalidateQueueStatus]
  );

  const handleDragOffset = useCallback(
    (target: 'text' | 'logo', offsetXPct: number, offsetYPct: number) => {
      if (target === 'logo') {
        setLogoCfg((prev) => ({ ...prev, offsetXPct, offsetYPct }));
      } else {
        setTextCfg((prev) => ({ ...prev, offsetXPct, offsetYPct }));
      }
      invalidateQueueStatus();
    },
    [invalidateQueueStatus]
  );

  const handleChangeExportCfg = useCallback(
    (patch: Partial<ExportConfig>) => {
      setExportCfg((prev) => ({ ...prev, ...patch }));
      invalidateQueueStatus();
    },
    [invalidateQueueStatus]
  );

  const handleApplyPreset = useCallback(
    (presetId: WatermarkPresetId) => {
      const preset = getPresetConfigs(presetId, lang);
      setActivePreset(presetId);
      setTextCfg(preset.text);
      invalidateQueueStatus();
      showToast(t.toastPresetApplied.replace('{name}', t.presets[presetId].label));
    },
    [invalidateQueueStatus, lang, showToast, t]
  );

  // 上傳 Logo 圖片
  const handleUploadLogo = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        if (!dataUrl) {
          showToast(t.errLogoInvalid, true);
          return;
        }
        try {
          const img = await loadHtmlImage(dataUrl);
          // SVG 在部分瀏覽器 Worker 的 createImageBitmap 不支援，預先光柵化為透明 PNG Blob
          const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
          logoBlobRef.current = isSvg ? await rasterizeImageToPngBlob(img) : file;
          setLogoImg(img);
          setLogoCfg((prev) => ({
            ...prev,
            enabled: true,
            dataUrl,
            fileName: file.name,
          }));
          invalidateQueueStatus();
          showToast(t.toastLogoLoaded);
        } catch {
          showToast(t.errLogoInvalid, true);
        }
      };
      reader.onerror = () => showToast(t.errLogoInvalid, true);
      reader.onabort = () => showToast(t.errLogoInvalid, true);
      reader.readAsDataURL(file);
    },
    [invalidateQueueStatus, showToast, t]
  );

  const handleRemoveLogo = useCallback(() => {
    logoBlobRef.current = null;
    setLogoImg(null);
    setLogoCfg((prev) => ({
      ...prev,
      enabled: false,
      dataUrl: null,
      fileName: null,
    }));
    invalidateQueueStatus();
  }, [invalidateQueueStatus]);

  // 加入圖片或 PDF 至佇列（整批單次 setFiles 提交）
  const handleAddFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const batch: WatermarkFileItem[] = [];
      let skipped = 0;
      let encryptedPdf = 0;

      for (const file of incoming) {
        const kind = isSupportedFile(file);
        if (!kind) {
          skipped++;
          continue;
        }

        try {
          const id = generateId();

          if (kind === 'image') {
            // 僅切片讀取前 128 KB 解析 JPEG EXIF 標頭，不將整張高解析原圖讀入 RAM
            let exif = null;
            if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
              const headBuffer = await file.slice(0, 131072).arrayBuffer();
              exif = parseJpegExif(headBuffer);
            }
            const blobUrl = URL.createObjectURL(file);
            objectUrlsRef.current.add(blobUrl);
            const img = await loadHtmlImage(blobUrl);

            filesRef.current.set(id, file);
            batch.push({
              id,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type || 'image/png',
              kind: 'image',
              width: img.naturalWidth || 1200,
              height: img.naturalHeight || 800,
              pageCount: 1,
              previewUrl: blobUrl,
              exif,
              status: 'ready',
            });
          } else {
            const preview = await renderPdfPagePreview(file, 0, 1400);
            filesRef.current.set(id, file);
            batch.push({
              id,
              fileName: file.name,
              fileSize: file.size,
              mimeType: 'application/pdf',
              kind: 'pdf',
              width: preview.width,
              height: preview.height,
              pageCount: preview.pageCount,
              previewUrl: preview.dataUrl,
              exif: null,
              status: 'ready',
            });
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : '';
          if (msg === 'PDF_PASSWORD_REQUIRED') {
            encryptedPdf++;
          } else {
            skipped++;
          }
        }
      }

      if (batch.length > 0) {
        setFiles((prev) => [...prev, ...batch]);
        setActiveFileId((prev) => prev ?? batch[0].id);
        setPdfPageIndex(0);
        setPdfPagePreviewUrl(null);
        showToast(t.toastFilesAdded.replace('{count}', String(batch.length)));
      }
      if (encryptedPdf > 0) {
        showToast(t.errPdfEncrypted, true);
      } else if (skipped > 0 && batch.length === 0) {
        showToast(t.errUnsupportedFile, true);
      }
    },
    [showToast, t]
  );

  // 載入範例圖片
  const handleLoadSample = useCallback(async () => {
    try {
      const blob = await createSampleImageBlob(lang);
      const sampleName = lang === 'en' ? 'sample-document.png' : '範例文件預覽.png';
      const file = new File([blob], sampleName, { type: 'image/png' });
      await handleAddFiles([file]);
      showToast(t.toastSampleLoaded);
    } catch {
      showToast(t.errProcessFailed.replace('{reason}', 'Canvas'), true);
    }
  }, [handleAddFiles, lang, showToast, t]);

  // 全域拖曳感應（嚴守 e.defaultPrevented 防重複加入）
  useEffect(() => {
    let dragCounter = 0;

    const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types?.includes('Files'));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounter++;
      setIsGlobalDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setIsGlobalDragging(false);
    };

    const onDrop = (e: DragEvent) => {
      dragCounter = 0;
      setIsGlobalDragging(false);
      if (e.defaultPrevented) return;
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        handleAddFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleAddFiles]);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || files[0] || null,
    [files, activeFileId]
  );

  // 切換佇列中選取檔案
  const handleSelectFile = useCallback((id: string) => {
    setActiveFileId(id);
    setPdfPageIndex(0);
    setPdfPagePreviewUrl(null);
  }, []);

  // PDF 頁碼切換渲染
  const handleChangePdfPage = useCallback(
    async (nextIndex: number) => {
      if (!activeFile || activeFile.kind !== 'pdf') return;
      const pdfFile = filesRef.current.get(activeFile.id);
      if (!pdfFile) return;

      const seq = ++pdfRenderSeqRef.current;
      setPdfPageIndex(nextIndex);
      if (nextIndex === 0) {
        setPdfPagePreviewUrl(null);
        return;
      }

      setIsRenderingPdfPage(true);
      try {
        const res = await renderPdfPagePreview(pdfFile, nextIndex, 1400);
        if (pdfRenderSeqRef.current === seq) {
          setPdfPagePreviewUrl(res.dataUrl);
        }
      } catch {
        if (pdfRenderSeqRef.current === seq) {
          showToast(t.errProcessFailed.replace('{reason}', 'PDF'), true);
        }
      } finally {
        if (pdfRenderSeqRef.current === seq) {
          setIsRenderingPdfPage(false);
        }
      }
    },
    [activeFile, showToast, t]
  );

  const handleRemoveFile = useCallback((id: string) => {
    filesRef.current.delete(id);
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }
      const next = prev.filter((f) => f.id !== id);
      setActiveFileId((curr) => (curr === id ? next[0]?.id ?? null : curr));
      return next;
    });
    setPdfPageIndex(0);
    setPdfPagePreviewUrl(null);
  }, []);

  const handleClearAll = useCallback(() => {
    filesRef.current.clear();
    objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    objectUrlsRef.current.clear();
    setFiles([]);
    setActiveFileId(null);
    setPdfPageIndex(0);
    setPdfPagePreviewUrl(null);
    showToast(t.toastCleared);
  }, [showToast, t]);

  const hasActiveLayer =
    (textCfg.enabled && textCfg.text.trim().length > 0) || Boolean(logoCfg.enabled && logoImg);

  // 取得檔案 Blob（優先取 filesRef，若在開發模式 HMR 後 ref 被重置則嘗試從 previewUrl 救回）
  const resolveSourceBlob = useCallback(async (item: WatermarkFileItem): Promise<Blob | null> => {
    const cached = filesRef.current.get(item.id);
    if (cached) return cached;
    if (item.kind === 'image' && item.previewUrl) {
      try {
        const res = await fetch(item.previewUrl);
        if (res.ok) return await res.blob();
      } catch {
        // ignore
      }
    }
    return null;
  }, []);

  // 下載目前預覽中的單一檔案（透過背景 Web Worker + OffscreenCanvas 執行）
  const handleDownloadCurrent = useCallback(async () => {
    if (!activeFile) return;
    if (!hasActiveLayer) {
      showToast(t.errNoLayerEnabled, true);
      return;
    }
    const sourceFile = await resolveSourceBlob(activeFile);
    if (!sourceFile) {
      showToast(t.errProcessFailed.replace('{reason}', 'FILE_EXPIRED'), true);
      return;
    }

    setIsProcessing(true);
    setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, status: 'processing' } : f)));

    try {
      const outBlob =
        activeFile.kind === 'pdf'
          ? await renderPdfOffMainThread(sourceFile, activeFile, textCfg, logoCfg, logoBlobRef.current, logoImg)
          : await renderImageOffMainThread(
              sourceFile,
              activeFile,
              textCfg,
              logoCfg,
              logoBlobRef.current,
              logoImg,
              exportCfg
            );

      const outName = buildOutputFilename(
        activeFile.fileName,
        activeFile.kind,
        exportCfg.imageFormat,
        exportCfg.filenameSuffix
      );
      downloadBlob(outBlob, outName);

      setFiles((prev) =>
        prev.map((f) =>
          f.id === activeFile.id ? { ...f, status: 'done', outputSize: outBlob.size } : f
        )
      );
      showToast(t.toastSingleDownloaded.replace('{name}', outName));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown';
      setFiles((prev) =>
        prev.map((f) => (f.id === activeFile.id ? { ...f, status: 'error', errorMsg: msg } : f))
      );
      showToast(
        msg === 'PDF_PASSWORD_REQUIRED'
          ? t.errPdfEncrypted
          : t.errProcessFailed.replace('{reason}', msg),
        true
      );
    } finally {
      setIsProcessing(false);
    }
  }, [activeFile, exportCfg, hasActiveLayer, logoCfg, logoImg, resolveSourceBlob, showToast, t, textCfg]);

  // 批次套用所有檔案並打包 ZIP 下載（背景 Worker 逐檔處理、用完即釋放 Bitmap/Canvas）
  const handleBatchExportZip = useCallback(async () => {
    if (files.length === 0) return;
    if (!hasActiveLayer) {
      showToast(t.errNoLayerEnabled, true);
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: files.length });

    const rawNames = files.map((f) =>
      buildOutputFilename(f.fileName, f.kind, exportCfg.imageFormat, exportCfg.filenameSuffix)
    );
    const uniqueNames = deduplicateFilenames(rawNames);
    const zipEntries: { name: string; data: Uint8Array }[] = [];
    const statusMap = new Map<string, { status: 'done' | 'error'; outputSize?: number; errorMsg?: string }>();

    for (let i = 0; i < files.length; i++) {
      const item = files[i];
      setProgress({ current: i + 1, total: files.length });
      const sourceFile = filesRef.current.get(item.id);
      if (!sourceFile) {
        statusMap.set(item.id, { status: 'error', errorMsg: 'MISSING_FILE' });
        continue;
      }

      try {
        const outBlob =
          item.kind === 'pdf'
            ? await renderPdfOffMainThread(sourceFile, item, textCfg, logoCfg, logoBlobRef.current, logoImg)
            : await renderImageOffMainThread(
                sourceFile,
                item,
                textCfg,
                logoCfg,
                logoBlobRef.current,
                logoImg,
                exportCfg
              );

        const bytes = new Uint8Array(await outBlob.arrayBuffer());
        zipEntries.push({ name: uniqueNames[i], data: bytes });
        statusMap.set(item.id, { status: 'done', outputSize: outBlob.size });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown';
        statusMap.set(item.id, { status: 'error', errorMsg: msg });
      }
    }

    setFiles((prev) =>
      prev.map((f) => {
        const res = statusMap.get(f.id);
        return res ? { ...f, ...res } : f;
      })
    );

    if (zipEntries.length > 0) {
      const zipBlob = createSimpleZip(zipEntries);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(zipBlob, `watermarked-files-${stamp}.zip`);
      showToast(t.toastZipDownloaded.replace('{count}', String(zipEntries.length)));
    } else {
      showToast(t.errProcessFailed.replace('{reason}', '0 files exported'), true);
    }

    setIsProcessing(false);
    setProgress(null);
  }, [exportCfg, files, hasActiveLayer, logoCfg, logoImg, showToast, t, textCfg]);

  // 單檔一鍵私密分享至 PRV5（同步開頁防攔截 + 背景 Worker 平行渲染）
  const handleShareCurrentPrv5 = useCallback(() => {
    if (!activeFile) return;
    if (!hasActiveLayer) {
      showToast(t.errNoLayerEnabled, true);
      return;
    }

    void sendToPrv5(async () => {
      setIsProcessing(true);
      setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, status: 'processing' } : f)));
      try {
        const sourceFile = await resolveSourceBlob(activeFile);
        if (!sourceFile) {
          showToast(t.errProcessFailed.replace('{reason}', 'FILE_EXPIRED'), true);
          return null;
        }
        const outBlob =
          activeFile.kind === 'pdf'
            ? await renderPdfOffMainThread(sourceFile, activeFile, textCfg, logoCfg, logoBlobRef.current, logoImg)
            : await renderImageOffMainThread(
                sourceFile,
                activeFile,
                textCfg,
                logoCfg,
                logoBlobRef.current,
                logoImg,
                exportCfg
              );
        const outName = buildOutputFilename(
          activeFile.fileName,
          activeFile.kind,
          exportCfg.imageFormat,
          exportCfg.filenameSuffix
        );
        setFiles((prev) =>
          prev.map((f) => (f.id === activeFile.id ? { ...f, status: 'done', outputSize: outBlob.size } : f))
        );
        return new File([outBlob], outName, { type: outBlob.type || 'application/octet-stream' });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown';
        setFiles((prev) =>
          prev.map((f) => (f.id === activeFile.id ? { ...f, status: 'error', errorMsg: msg } : f))
        );
        showToast(
          msg === 'PDF_PASSWORD_REQUIRED'
            ? t.errPdfEncrypted
            : t.errProcessFailed.replace('{reason}', msg),
          true
        );
        return null;
      } finally {
        setIsProcessing(false);
      }
    });
  }, [activeFile, exportCfg, hasActiveLayer, logoCfg, logoImg, resolveSourceBlob, sendToPrv5, showToast, t, textCfg]);

  // 批次打包 ZIP 一鍵私密分享至 PRV5
  const handleBatchShareZipPrv5 = useCallback(() => {
    if (files.length === 0) return;
    if (!hasActiveLayer) {
      showToast(t.errNoLayerEnabled, true);
      return;
    }

    void sendToPrv5(async () => {
      setIsProcessing(true);
      setProgress({ current: 0, total: files.length });

      const rawNames = files.map((f) =>
        buildOutputFilename(f.fileName, f.kind, exportCfg.imageFormat, exportCfg.filenameSuffix)
      );
      const uniqueNames = deduplicateFilenames(rawNames);
      const zipEntries: { name: string; data: Uint8Array }[] = [];
      const statusMap = new Map<string, { status: 'done' | 'error'; outputSize?: number; errorMsg?: string }>();

      try {
        for (let i = 0; i < files.length; i++) {
          const item = files[i];
          setProgress({ current: i + 1, total: files.length });
          const sourceFile = filesRef.current.get(item.id);
          if (!sourceFile) {
            statusMap.set(item.id, { status: 'error', errorMsg: 'MISSING_FILE' });
            continue;
          }
          try {
            const outBlob =
              item.kind === 'pdf'
                ? await renderPdfOffMainThread(sourceFile, item, textCfg, logoCfg, logoBlobRef.current, logoImg)
                : await renderImageOffMainThread(
                    sourceFile,
                    item,
                    textCfg,
                    logoCfg,
                    logoBlobRef.current,
                    logoImg,
                    exportCfg
                  );
            const bytes = new Uint8Array(await outBlob.arrayBuffer());
            zipEntries.push({ name: uniqueNames[i], data: bytes });
            statusMap.set(item.id, { status: 'done', outputSize: outBlob.size });
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unknown';
            statusMap.set(item.id, { status: 'error', errorMsg: msg });
          }
        }

        setFiles((prev) =>
          prev.map((f) => {
            const res = statusMap.get(f.id);
            return res ? { ...f, ...res } : f;
          })
        );

        if (zipEntries.length === 0) return null;
        const zipBlob = createSimpleZip(zipEntries);
        const stamp = new Date().toISOString().slice(0, 10);
        return new File([zipBlob], `watermarked-files-${stamp}.zip`, { type: 'application/zip' });
      } finally {
        setIsProcessing(false);
        setProgress(null);
      }
    });
  }, [exportCfg, files, hasActiveLayer, logoCfg, logoImg, sendToPrv5, showToast, t, textCfg]);

  const prv5NoticeMessage = useMemo(() => {
    switch (prv5Status) {
      case 'waiting':
        return t.prv5Waiting;
      case 'sent':
        return t.prv5Sent;
      case 'blocked':
        return t.prv5Blocked;
      case 'timeout':
        return t.prv5Timeout;
      case 'closed':
        return t.prv5Closed;
      case 'failed':
        return t.prv5Failed;
      default:
        return null;
    }
  }, [prv5Status, t]);

  const currentPreviewUrl =
    activeFile?.kind === 'pdf' && pdfPageIndex > 0 && pdfPagePreviewUrl
      ? pdfPagePreviewUrl
      : activeFile?.previewUrl ?? null;

  return (
    <ToolLayout
      title={t.title}
      subtitle={t.subtitle}
      description={t.description}
      accentColor={ACCENT_COLOR}
      accentGlow={ACCENT_GLOW}
    >
      {/* 全域拖曳感應 Overlay */}
      {isGlobalDragging && (
        <div className={styles.globalDropOverlay} aria-hidden="true">
          <div className={styles.globalDropBox}>
            <div className="text-lg font-bold text-text-main">{t.dropOverlayTitle}</div>
            <div className="text-sm text-text-sub mt-1.5">{t.dropOverlaySubtitle}</div>
          </div>
        </div>
      )}

      {/* 隱私零上傳保障橫幅 */}
      <div className={styles.privacyBanner}>
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        <span>{t.privacyBadge}</span>
      </div>

      {/* PRV5 跨視窗傳送狀態提示列 */}
      {prv5NoticeMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`${styles.prv5Notice} mb-4 ${
            prv5Status === 'blocked' || prv5Status === 'timeout' || prv5Status === 'closed' || prv5Status === 'failed'
              ? styles.prv5NoticeWarn
              : ''
          }`}
        >
          <span>{prv5NoticeMessage}</span>
          <div className="flex items-center gap-2 shrink-0">
            {(prv5Status === 'waiting' || prv5Status === 'sent') && (
              <button
                type="button"
                onClick={focusPrv5}
                className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
              >
                {t.prv5FocusBtn}
              </button>
            )}
            <button
              type="button"
              onClick={resetPrv5}
              aria-label="Close"
              className="p-1 text-current opacity-75 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 持續性檔案上傳與批次佇列列 */}
      <FileQueueBar
        t={t}
        files={files}
        activeFileId={activeFile?.id ?? null}
        onSelectFile={handleSelectFile}
        onAddFiles={handleAddFiles}
        onRemoveFile={handleRemoveFile}
        onClearAll={handleClearAll}
        onLoadSample={handleLoadSample}
        onBatchExportZip={handleBatchExportZip}
        onBatchShareZipPrv5={handleBatchShareZipPrv5}
        isProcessing={isProcessing}
        progress={progress}
      />

      {/* 主體雙欄：左側浮水印控制面板、右側即時預覽舞台 */}
      <div className={styles.studioGrid}>
        <ControlPanel
          t={t}
          activePreset={activePreset}
          onApplyPreset={handleApplyPreset}
          textCfg={textCfg}
          onChangeTextCfg={handleChangeTextCfg}
          logoCfg={logoCfg}
          onChangeLogoCfg={handleChangeLogoCfg}
          onUploadLogo={handleUploadLogo}
          onRemoveLogo={handleRemoveLogo}
          exportCfg={exportCfg}
          onChangeExportCfg={handleChangeExportCfg}
        />

        <PreviewStage
          t={t}
          activeFile={activeFile}
          previewImageUrl={currentPreviewUrl}
          pdfPageIndex={pdfPageIndex}
          isRenderingPdfPage={isRenderingPdfPage}
          onChangePdfPage={handleChangePdfPage}
          textCfg={textCfg}
          logoCfg={logoCfg}
          logoImg={logoImg}
          onDragOffset={handleDragOffset}
          onDownloadCurrent={handleDownloadCurrent}
          onShareCurrentPrv5={handleShareCurrentPrv5}
          prv5Status={prv5Status}
          prv5Message={prv5NoticeMessage}
          onFocusPrv5={focusPrv5}
          onResetPrv5={resetPrv5}
          onLoadSample={handleLoadSample}
          isProcessing={isProcessing}
        />
      </div>

      {/* FAQ 手風琴區塊（置於雙欄 Grid 之外全寬延伸） */}
      <FaqSection
        title={t.faqTitle}
        subtitle={t.faqSubtitle}
        items={t.faqItems}
        accentColor={ACCENT_COLOR}
      />

      {/* Toast 提示 */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`${styles.toast} ${toast.isError ? styles.toastError : ''}`}
        >
          {toast.message}
        </div>
      )}
    </ToolLayout>
  );
}
