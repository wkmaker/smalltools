'use client';

import React, { useRef, useState } from 'react';
import { formatBytes } from '@/app/utils/formatBytes';
import type { WatermarkFileItem } from '../types';
import type { WatermarkTranslation } from '../translations';
import styles from '../watermark-studio.module.css';

interface FileQueueBarProps {
  t: WatermarkTranslation;
  files: WatermarkFileItem[];
  activeFileId: string | null;
  onSelectFile: (id: string) => void;
  onAddFiles: (fileList: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
  onBatchExportZip: () => void;
  onBatchShareZipPrv5: () => void;
  isProcessing: boolean;
  progress: { current: number; total: number } | null;
}

export default function FileQueueBar({
  t,
  files,
  activeFileId,
  onSelectFile,
  onAddFiles,
  onRemoveFile,
  onClearAll,
  onLoadSample,
  onBatchExportZip,
  onBatchShareZipPrv5,
  isProcessing,
  progress,
}: FileQueueBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  const statusLabel = (status: WatermarkFileItem['status']) => {
    switch (status) {
      case 'processing':
        return t.statusProcessing;
      case 'done':
        return t.statusDone;
      case 'error':
        return t.statusError;
      default:
        return t.statusReady;
    }
  };

  return (
    <div className={`${styles.panelCard} mb-5 space-y-3`}>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {files.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`${styles.dropzone} ${isDragOver ? styles.dropzoneActive : ''}`}
        >
          <svg
            className={`w-9 h-9 mx-auto mb-2 ${styles.accentText}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <div className="text-base font-semibold text-text-main">{t.dropTitle}</div>
          <div className="text-sm text-text-sub mt-1">{t.dropSubtitle}</div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
            <span className={styles.primaryBtn}>{t.dropButton}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLoadSample();
              }}
              className={styles.secondaryBtn}
            >
              {t.sampleBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text-main">{t.queueTitle}</span>
              <span className="text-xs font-mono text-text-sub">
                {t.queueCount.replace('{count}', String(files.length))}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => inputRef.current?.click()}
                className={`${styles.secondaryBtn} !py-1.5 !px-3 !text-xs`}
              >
                + {t.addMoreFiles}
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={onClearAll}
                className={`${styles.secondaryBtn} !py-1.5 !px-3 !text-xs`}
              >
                {t.clearAll}
              </button>
              {files.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={onBatchShareZipPrv5}
                    className={`${styles.prv5Btn} !py-1.5 !px-3 !text-xs`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>{t.prv5ShareZipBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={onBatchExportZip}
                    className={`${styles.primaryBtn} !py-1.5 !px-3.5 !text-xs`}
                  >
                    {isProcessing && progress
                      ? t.processingBtn
                          .replace('{current}', String(progress.current))
                          .replace('{total}', String(progress.total))
                      : t.batchZipBtn.replace('{count}', String(files.length))}
                  </button>
                </>
              )}
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className={styles.queueStrip}
          >
            {files.map((item) => {
              const isActive = item.id === activeFileId;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectFile(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFile(item.id);
                    }
                  }}
                  className={`${styles.queueItem} ${isActive ? styles.queueItemActive : ''}`}
                >
                  <img
                    src={item.previewUrl}
                    alt={item.fileName}
                    className="w-10 h-10 object-cover rounded-md shrink-0 bg-slate-500/20"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-text-main truncate">{item.fileName}</div>
                    <div className="text-xs text-text-sub truncate mt-0.5">
                      {item.kind === 'pdf'
                        ? `${t.kindPdf} · ${item.pageCount} ${t.pagesUnit}`
                        : `${t.kindImage} · ${formatBytes(item.fileSize)}`}
                    </div>
                    <div className={`text-xs font-medium mt-0.5 ${styles.accentText}`}>
                      {statusLabel(item.status)}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`${t.removeFileAria} ${item.fileName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(item.id);
                    }}
                    className="p-1 rounded-md text-text-sub hover:text-text-main shrink-0"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
