'use client';

import React, { useState, useId } from 'react';
import Link from 'next/link';
import styles from '../har-viewer.module.css';
import type { HarLang } from '../types';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';
import {
  UploadIcon,
  SparkleIcon,
  ShieldLockIcon,
  TrashIcon,
  ExternalArrowIcon,
} from './Icons';

interface DropzoneSectionProps {
  lang: HarLang;
  hasArchive: boolean;
  fileName: string;
  fileSizeBytes: number;
  isLoading: boolean;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onClear: () => void;
}

export default function DropzoneSection({
  lang,
  hasArchive,
  fileName,
  fileSizeBytes,
  isLoading,
  onFileSelected,
  onLoadSample,
  onClear,
}: DropzoneSectionProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const fileInputId = useId();
  const [isDragOver, setIsDragOver] = useState(false);

  const cleanerHref = lang === 'en' ? '/har-cleaner/en/' : '/har-cleaner/';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  // 不攔截冒泡：HarViewerClient 的 window 監聽要收到 dragleave / drop 才能關閉全螢幕提示，重複載入由 defaultPrevented 防止
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  if (hasArchive) {
    return (
      <div className="space-y-3">
        <div
          className={`${styles.panel} p-4 flex flex-wrap items-center justify-between gap-3`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2.5 rounded-xl ${styles.accentSurface} shrink-0`}>
              <UploadIcon size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-text-main truncate">{fileName}</div>
              <div className="text-xs text-text-sub flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{formatBytes(fileSizeBytes)}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldLockIcon size={13} className={styles.successText} />
                  {t.dropzone.privacyBadge}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              id={fileInputId}
              type="file"
              accept=".har,.json,application/json"
              className="sr-only"
              onChange={handleFileChange}
              disabled={isLoading}
            />
            <label
              htmlFor={fileInputId}
              className={`${styles.secondaryButton} cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium`}
            >
              <UploadIcon size={15} />
              <span>{t.dropzone.replaceFile}</span>
            </label>
            <button
              type="button"
              onClick={onClear}
              className={`${styles.secondaryButton} inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium cursor-pointer`}
            >
              <TrashIcon size={15} />
              <span>{t.dropzone.clearFile}</span>
            </button>
          </div>
        </div>

        <div className={`${styles.cleanerBanner} rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm`}>
          <div className="flex items-center gap-2 text-text-main min-w-0">
            <ShieldLockIcon size={16} className={`${styles.accentText} shrink-0`} />
            <span>{t.dropzone.cleanerPrompt}</span>
          </div>
          <Link
            href={cleanerHref}
            className={`${styles.accentText} font-semibold inline-flex items-center gap-1 hover:underline shrink-0`}
          >
            <span>{t.dropzone.cleanerLinkText}</span>
            <ExternalArrowIcon size={14} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className={`${styles.dropzone} ${isDragOver ? styles.dropzoneActive : ''} p-8 sm:p-12 text-center`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          id={fileInputId}
          type="file"
          accept=".har,.json,application/json"
          className="sr-only"
          onChange={handleFileChange}
          disabled={isLoading}
        />

        <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl ${styles.accentSurface} flex items-center justify-center`}>
          <UploadIcon size={28} />
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-text-main mb-2">
          {t.dropzone.title}
        </h2>
        <p className="text-sm text-text-sub mb-6 max-w-2xl mx-auto">
          {t.dropzone.subtitle}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <label
            htmlFor={fileInputId}
            className={`${styles.primaryButton} cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold`}
          >
            <UploadIcon size={17} />
            <span>{t.dropzone.selectButton}</span>
          </label>
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoading}
            className={`${styles.secondaryButton} inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer`}
          >
            <SparkleIcon size={16} />
            <span>{t.dropzone.loadSample}</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-text-sub px-3 py-1.5 rounded-full bg-black/10">
          <ShieldLockIcon size={14} className={styles.successText} />
          <span>{t.dropzone.privacyBadge}</span>
        </div>
      </div>

      <div className={`${styles.cleanerBanner} rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm`}>
        <div className="flex items-center gap-2 text-text-main min-w-0">
          <ShieldLockIcon size={16} className={`${styles.accentText} shrink-0`} />
          <span>{t.dropzone.cleanerPrompt}</span>
        </div>
        <Link
          href={cleanerHref}
          className={`${styles.accentText} font-semibold inline-flex items-center gap-1 hover:underline shrink-0`}
        >
          <span>{t.dropzone.cleanerLinkText}</span>
          <ExternalArrowIcon size={14} />
        </Link>
      </div>
    </div>
  );
}
