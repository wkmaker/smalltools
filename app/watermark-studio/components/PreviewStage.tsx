'use client';

import React, { useEffect, useRef, useState } from 'react';
import { resolveWatermarkText } from '../engine';
import { drawWatermarkLayers, loadHtmlImage } from '../utils/watermarkRenderer';
import type {
  LogoWatermarkConfig,
  PreviewBackdrop,
  TextWatermarkConfig,
  WatermarkFileItem,
} from '../types';
import type { WatermarkTranslation } from '../translations';
import type { Prv5ShareStatus } from '../usePrv5WatermarkSender';
import styles from '../watermark-studio.module.css';

interface PreviewStageProps {
  t: WatermarkTranslation;
  activeFile: WatermarkFileItem | null;
  previewImageUrl: string | null;
  pdfPageIndex: number;
  isRenderingPdfPage: boolean;
  onChangePdfPage: (nextIndex: number) => void;
  textCfg: TextWatermarkConfig;
  logoCfg: LogoWatermarkConfig;
  logoImg: HTMLImageElement | null;
  onDragOffset: (target: 'text' | 'logo', offsetXPct: number, offsetYPct: number) => void;
  onDownloadCurrent: () => void;
  onShareCurrentPrv5: () => void;
  prv5Status: Prv5ShareStatus;
  prv5Message: string | null;
  onFocusPrv5: () => void;
  onResetPrv5: () => void;
  onLoadSample: () => void;
  isProcessing: boolean;
}

export default function PreviewStage({
  t,
  activeFile,
  previewImageUrl,
  pdfPageIndex,
  isRenderingPdfPage,
  onChangePdfPage,
  textCfg,
  logoCfg,
  logoImg,
  onDragOffset,
  onDownloadCurrent,
  onShareCurrentPrv5,
  prv5Status,
  prv5Message,
  onFocusPrv5,
  onResetPrv5,
  onLoadSample,
  isProcessing,
}: PreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedBaseImgRef = useRef<{ url: string; img: HTMLImageElement } | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    target: 'text' | 'logo';
    startX: number;
    startY: number;
    baseOffsetX: number;
    baseOffsetY: number;
    rectW: number;
    rectH: number;
  } | null>(null);

  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('checker');
  const [zoomPct, setZoomPct] = useState<number | 'fit'>('fit');
  const [renderTick, setRenderTick] = useState(0);
  const [dragTargetPref, setDragTargetPref] = useState<'text' | 'logo'>('text');
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

  const canDragText = textCfg.enabled && textCfg.layout === 'single';
  const canDragLogo = Boolean(logoCfg.enabled && logoImg && logoCfg.layout === 'single');
  const canDragAny = Boolean(activeFile && (canDragText || canDragLogo));
  const resolvedDragTarget: 'text' | 'logo' =
    canDragText && canDragLogo ? dragTargetPref : canDragLogo ? 'logo' : 'text';

  // 載入當前預覽底圖
  useEffect(() => {
    if (!previewImageUrl) {
      loadedBaseImgRef.current = null;
      return;
    }
    let cancelled = false;
    loadHtmlImage(previewImageUrl)
      .then((img) => {
        if (!cancelled) {
          loadedBaseImgRef.current = { url: previewImageUrl, img };
          setRenderTick((n) => n + 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          loadedBaseImgRef.current = null;
        }
      });
    return () => {
      cancelled = true;
    };
  }, [previewImageUrl]);

  // 即時重繪預覽 Canvas（底圖 + 雙層浮水印）
  useEffect(() => {
    const canvas = canvasRef.current;
    const loaded = loadedBaseImgRef.current;
    if (!canvas || !loaded || !activeFile) return;

    const img = loaded.img;
    const naturalW = img.naturalWidth || 1200;
    const naturalH = img.naturalHeight || 800;

    // 預覽畫布限制最長邊 1600px 以保持 60fps 拖曳滑桿流暢，匯出時才使用完整原解析度
    const scale = Math.min(1, 1600 / Math.max(naturalW, naturalH));
    const drawW = Math.max(1, Math.round(naturalW * scale));
    const drawH = Math.max(1, Math.round(naturalH * scale));

    if (canvas.width !== drawW || canvas.height !== drawH) {
      canvas.width = drawW;
      canvas.height = drawH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, drawW, drawH);
    ctx.drawImage(img, 0, 0, drawW, drawH);

    const resolvedText = resolveWatermarkText(textCfg.text, {
      exif: activeFile.exif,
      fileName: activeFile.fileName,
    });

    drawWatermarkLayers(ctx, drawW, drawH, textCfg, logoCfg, logoImg, resolvedText);
  }, [activeFile, textCfg, logoCfg, logoImg, renderTick]);

  const backdropClass =
    backdrop === 'light'
      ? styles.backdropLight
      : backdrop === 'dark'
        ? styles.backdropDark
        : styles.backdropChecker;

  const zoomStep = (delta: number) => {
    setZoomPct((prev) => {
      const base = prev === 'fit' ? 100 : prev;
      return Math.max(50, Math.min(200, base + delta));
    });
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDragAny) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const baseCfg = resolvedDragTarget === 'logo' ? logoCfg : textCfg;
    dragStateRef.current = {
      pointerId: e.pointerId,
      target: resolvedDragTarget,
      startX: e.clientX,
      startY: e.clientY,
      baseOffsetX: baseCfg.offsetXPct,
      baseOffsetY: baseCfg.offsetYPct,
      rectW: rect.width,
      rectH: rect.height,
    };
    canvas.setPointerCapture(e.pointerId);
    setIsDraggingCanvas(true);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dxPct = ((e.clientX - drag.startX) / drag.rectW) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.rectH) * 100;
    const nextX = Math.max(-50, Math.min(50, Math.round(drag.baseOffsetX + dxPct)));
    const nextY = Math.max(-50, Math.min(50, Math.round(drag.baseOffsetY + dyPct)));
    onDragOffset(drag.target, nextX, nextY);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    setIsDraggingCanvas(false);
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className={`${styles.panelCard} space-y-4`}>
      {/* 舞台頂部工具列 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-text-main">{t.previewTitle}</span>
          {activeFile && (
            <span className="text-xs text-text-sub font-mono truncate max-w-[200px]">
              {activeFile.fileName} ({Math.round(activeFile.width)}×{Math.round(activeFile.height)})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 底色切換 */}
          <div className="flex items-center gap-1 text-xs" role="group" aria-label={t.backdropLabel}>
            {(['checker', 'light', 'dark'] as PreviewBackdrop[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBackdrop(b)}
                className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs ${
                  backdrop === b ? styles.presetBtnActive : ''
                }`}
              >
                {b === 'checker' ? t.backdropChecker : b === 'light' ? t.backdropLight : t.backdropDark}
              </button>
            ))}
          </div>

          {/* 縮放控制 */}
          {activeFile && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => zoomStep(-25)}
                className={`${styles.secondaryBtn} !py-1 !px-2 !text-xs`}
                aria-label={t.zoomOutAria}
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setZoomPct('fit')}
                className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs font-mono`}
              >
                {zoomPct === 'fit' ? t.zoomFit : `${zoomPct}%`}
              </button>
              <button
                type="button"
                onClick={() => zoomStep(25)}
                className={`${styles.secondaryBtn} !py-1 !px-2 !text-xs`}
                aria-label={t.zoomInAria}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 單點模式畫布直接拖曳提示列 */}
      {canDragAny && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border-glass text-xs text-text-sub">
          <span className="flex items-center gap-1.5">
            <svg className={`w-4 h-4 shrink-0 ${styles.accentText}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polyline points="5 9 2 12 5 15" />
              <polyline points="9 5 12 2 15 5" />
              <polyline points="15 19 12 22 9 19" />
              <polyline points="19 9 22 12 19 15" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <line x1="12" y1="2" x2="12" y2="22" />
            </svg>
            <span>{t.dragHint}</span>
          </span>
          {canDragText && canDragLogo && (
            <div className="flex items-center gap-1">
              <span className="text-text-sub mr-1">{t.dragTargetLabel}:</span>
              <button
                type="button"
                onClick={() => setDragTargetPref('text')}
                className={`${styles.secondaryBtn} !py-0.5 !px-2 !text-xs ${
                  resolvedDragTarget === 'text' ? styles.presetBtnActive : ''
                }`}
              >
                {t.tabText}
              </button>
              <button
                type="button"
                onClick={() => setDragTargetPref('logo')}
                className={`${styles.secondaryBtn} !py-0.5 !px-2 !text-xs ${
                  resolvedDragTarget === 'logo' ? styles.presetBtnActive : ''
                }`}
              >
                {t.tabLogo}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 預覽畫布視口 */}
      <div className={`${styles.previewViewport} ${backdropClass}`}>
        {!activeFile ? (
          <div className="text-center max-w-md py-10 px-4">
            <svg
              className={`w-12 h-12 mx-auto mb-3 opacity-80 ${styles.accentText}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
            </svg>
            <h3 className="text-base font-semibold text-text-main">{t.previewEmptyTitle}</h3>
            <p className="text-sm text-text-sub mt-1.5 leading-relaxed">{t.previewEmptyDesc}</p>
            <button type="button" onClick={onLoadSample} className={`${styles.primaryBtn} mt-4`}>
              {t.sampleBtn}
            </button>
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            {isRenderingPdfPage && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 rounded-lg z-10">
                <span className="text-sm font-medium text-white px-3 py-1.5 rounded-lg bg-slate-900/80">
                  {t.statusProcessing}
                </span>
              </div>
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className={`rounded-lg shadow-xl transition-all duration-150 ${
                canDragAny ? (isDraggingCanvas ? 'cursor-grabbing' : 'cursor-grab') : ''
              }`}
              style={{
                ...(zoomPct === 'fit'
                  ? { maxWidth: '100%', maxHeight: '60vh', width: 'auto', height: 'auto' }
                  : { width: `${zoomPct}%`, maxWidth: 'none', height: 'auto' }),
                touchAction: canDragAny ? 'none' : 'auto',
              }}
            />
          </div>
        )}
      </div>

      {/* 底部資訊列：PDF 換頁 + EXIF 資訊 + 下載目前檔案 */}
      {activeFile && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-sub min-w-0">
            {activeFile.kind === 'pdf' && activeFile.pageCount > 1 && (
              <div className="flex items-center gap-1.5 mr-2">
                <button
                  type="button"
                  disabled={pdfPageIndex <= 0 || isRenderingPdfPage}
                  onClick={() => onChangePdfPage(pdfPageIndex - 1)}
                  className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
                  aria-label={t.pdfPrevPageAria}
                >
                  ‹
                </button>
                <span className="font-mono text-text-main">
                  {t.pdfPageIndicator
                    .replace('{current}', String(pdfPageIndex + 1))
                    .replace('{total}', String(activeFile.pageCount))}
                </span>
                <button
                  type="button"
                  disabled={pdfPageIndex >= activeFile.pageCount - 1 || isRenderingPdfPage}
                  onClick={() => onChangePdfPage(pdfPageIndex + 1)}
                  className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
                  aria-label={t.pdfNextPageAria}
                >
                  ›
                </button>
              </div>
            )}

            {activeFile.kind === 'image' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-text-main">{t.exifDetectedLabel}:</span>
                {activeFile.exif && (activeFile.exif.camera || activeFile.exif.dateTime) ? (
                  <>
                    {activeFile.exif.camera && (
                      <span className={styles.varChip}>
                        {t.exifCameraTag}: {activeFile.exif.camera}
                      </span>
                    )}
                    {activeFile.exif.dateTime && (
                      <span className={styles.varChip}>
                        {t.exifDateTag}: {activeFile.exif.dateTime}
                      </span>
                    )}
                  </>
                ) : (
                  <span>{t.exifNoData}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isProcessing || prv5Status === 'waiting'}
              onClick={onShareCurrentPrv5}
              className={styles.prv5Btn}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{prv5Status === 'waiting' ? t.prv5SharingBtn : t.prv5ShareBtn}</span>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={onDownloadCurrent}
              className={styles.primaryBtn}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>{t.downloadCurrentBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* 就近顯示 PRV5 傳送狀態提示 */}
      {prv5Message && (
        <div
          role="status"
          aria-live="polite"
          className={`${styles.prv5Notice} ${
            prv5Status === 'blocked' || prv5Status === 'timeout' || prv5Status === 'closed' || prv5Status === 'failed'
              ? styles.prv5NoticeWarn
              : ''
          }`}
        >
          <span>{prv5Message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {(prv5Status === 'waiting' || prv5Status === 'sent') && (
              <button
                type="button"
                onClick={onFocusPrv5}
                className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
              >
                {t.prv5FocusBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onResetPrv5}
              aria-label="Close"
              className="p-1 text-current opacity-75 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
