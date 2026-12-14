'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ToolLayout from '../components/ToolLayout';
import FaqSection from '../components/FaqSection';
import styles from './har-viewer.module.css';
import type {
  FilterState,
  HarDocumentRaw,
  HarLang,
  ParsedHarArchive,
  ParsedHarEntry,
} from './types';
import { MAX_HAR_FILE_BYTES, generateSampleHar } from './constants';
import { TRANSLATIONS } from './translations';
import {
  HarParseError,
  filterAndSortEntries,
  parseHarDocument,
  parseHarJsonString,
} from './engine/parser';
import { buildDiagnosticsReport } from './engine/diagnostics';
import { buildFilteredHarDocument } from './engine/exporters';
import { downloadBlob } from '../utils/downloadBlob';
import DropzoneSection from './components/DropzoneSection';
import OverviewDashboard from './components/OverviewDashboard';
import FilterToolbar from './components/FilterToolbar';
import WaterfallTable from './components/WaterfallTable';
import DiagnosticsPanel from './components/DiagnosticsPanel';
import NetworkProtocolPanel from './components/NetworkProtocolPanel';
import EntryDetailDrawer from './components/EntryDetailDrawer';
import {
  ActivityIcon,
  AlertTriangleIcon,
  GlobeNetworkIcon,
  UploadIcon,
  WaterfallIcon,
} from './components/Icons';

const DEFAULT_FILTER: FilterState = {
  search: '',
  useRegex: false,
  statusGroup: 'all',
  resourceType: 'all',
  domain: 'all',
  onlyErrors: false,
  sortField: 'order',
  sortDirection: 'asc',
};

export default function HarViewerClient({ lang = 'zh-TW' }: { lang?: HarLang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];

  // 主題色注入
  useEffect(() => {
    document.documentElement.style.setProperty('--theme-color', '#38bdf8');
    document.documentElement.style.setProperty('--accent-glow', 'rgba(56, 189, 248, 0.55)');
  }, []);

  // 原始檔案改放 Ref，避免大物件被 React State 重複拷貝
  const rawDocumentRef = useRef<HarDocumentRaw | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [archive, setArchive] = useState<ParsedHarArchive | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'waterfall' | 'diagnostics' | 'network'>('waterfall');
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [selectedEntry, setSelectedEntry] = useState<ParsedHarEntry | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isGlobalDragging, setIsGlobalDragging] = useState<boolean>(false);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleFileSelected = useCallback(
    (file: File) => {
      setErrorMessage(null);
      if (file.size > MAX_HAR_FILE_BYTES) {
        setErrorMessage(t.errors.fileTooLarge);
        return;
      }

      setIsLoading(true);
      const reader = new FileReader();

      reader.onload = () => {
        try {
          const text = typeof reader.result === 'string' ? reader.result : '';
          const parsedArchive = parseHarJsonString(text);
          rawDocumentRef.current = JSON.parse(text) as HarDocumentRaw;
          setArchive(parsedArchive);
          setFileName(file.name);
          setFileSizeBytes(file.size);
          setFilter(DEFAULT_FILTER);
          setSelectedEntry(null);
          setActiveTab('waterfall');
          showToast(
            t.toast.fileLoaded
              .replace('{name}', file.name)
              .replace('{count}', String(parsedArchive.entries.length))
          );
        } catch (err) {
          if (err instanceof HarParseError) {
            if (err.code === 'INVALID_JSON') setErrorMessage(t.errors.invalidJson);
            else if (err.code === 'EMPTY_ENTRIES') setErrorMessage(t.errors.emptyEntries);
            else setErrorMessage(t.errors.invalidStructure);
          } else {
            setErrorMessage(t.errors.invalidJson);
          }
        } finally {
          setIsLoading(false);
        }
      };

      reader.onerror = () => {
        setErrorMessage(t.errors.readFailed);
        setIsLoading(false);
      };

      reader.onabort = () => {
        setErrorMessage(t.errors.readAborted);
        setIsLoading(false);
      };

      reader.readAsText(file, 'utf-8');
    },
    [showToast, t]
  );

  // 全域拖曳上傳感應（遵守 no-duplicate-drop-handling，先檢查 e.defaultPrevented）
  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragCounter += 1;
      setIsGlobalDragging(true);
    };

    const handleDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    };

    const handleDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setIsGlobalDragging(false);
    };

    const handleDrop = (e: DragEvent) => {
      dragCounter = 0;
      setIsGlobalDragging(false);
      if (e.defaultPrevented) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        e.preventDefault();
        handleFileSelected(file);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleFileSelected]);

  const handleLoadSample = useCallback(() => {
    setErrorMessage(null);
    const sampleDoc = generateSampleHar(lang);
    const serialized = JSON.stringify(sampleDoc);
    const parsedArchive = parseHarDocument(sampleDoc);

    rawDocumentRef.current = sampleDoc;
    setArchive(parsedArchive);
    setFileName(lang === 'en' ? 'sample-checkout-session.har' : 'sample-checkout-tw.har');
    setFileSizeBytes(new Blob([serialized]).size);
    setFilter(DEFAULT_FILTER);
    setSelectedEntry(null);
    setActiveTab('waterfall');
    showToast(t.toast.sampleLoaded);
  }, [lang, showToast, t.toast.sampleLoaded]);

  const handleClear = useCallback(() => {
    rawDocumentRef.current = null;
    setArchive(null);
    setFileName('');
    setFileSizeBytes(0);
    setErrorMessage(null);
    setSelectedEntry(null);
    setFilter(DEFAULT_FILTER);
  }, []);

  const filteredResult = useMemo(() => {
    if (!archive) return { entries: [], regexError: false };
    return filterAndSortEntries(archive.entries, filter);
  }, [archive, filter]);

  const diagnosticsReport = useMemo(() => {
    if (!archive) return null;
    return buildDiagnosticsReport(archive.entries, 10);
  }, [archive]);

  const handleExportFiltered = useCallback(() => {
    if (!archive || !rawDocumentRef.current || filteredResult.entries.length === 0) return;
    const exportedDoc = buildFilteredHarDocument(
      rawDocumentRef.current,
      archive,
      filteredResult.entries
    );
    const blob = new Blob([JSON.stringify(exportedDoc, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const baseName = fileName.replace(/\.har$/i, '') || 'archive';
    downloadBlob(blob, `${baseName}-filtered.har`);
    showToast(
      t.toast.exportedHar.replace('{count}', String(filteredResult.entries.length))
    );
  }, [archive, fileName, filteredResult.entries, showToast, t.toast.exportedHar]);

  const handleFilterDomainFromDiagnostics = useCallback((domain: string) => {
    setFilter((prev) => ({ ...prev, domain }));
    setActiveTab('waterfall');
  }, []);

  const handleFilterHostFromNetwork = useCallback(
    (hostname: string) => {
      const exactMatch = archive?.summary.uniqueDomains.includes(hostname);
      if (exactMatch) {
        setFilter((prev) => ({ ...prev, domain: hostname, search: '' }));
      } else {
        setFilter((prev) => ({ ...prev, domain: 'all', search: hostname, useRegex: false }));
      }
      setActiveTab('waterfall');
    },
    [archive]
  );

  return (
    <ToolLayout
      title={t.title}
      subtitle={t.subtitle}
      description={t.description}
      accentColor="#38bdf8"
      accentGlow="rgba(56, 189, 248, 0.55)"
    >
      <div className="w-full space-y-5">
        {/* 錯誤警示 */}
        {errorMessage && (
          <div
            role="alert"
            className={`p-4 rounded-xl flex items-start gap-3 text-sm ${styles.status5xx}`}
          >
            <AlertTriangleIcon size={18} className="shrink-0 mt-0.5" />
            <span className="flex-1">{errorMessage}</span>
          </div>
        )}

        {/* 上傳與檔案列 */}
        <DropzoneSection
          lang={lang}
          hasArchive={Boolean(archive)}
          fileName={fileName}
          fileSizeBytes={fileSizeBytes}
          isLoading={isLoading}
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
        />

        {/* 解析結果主區域 */}
        {archive && diagnosticsReport && (
          <div className="space-y-5">
            <OverviewDashboard lang={lang} summary={archive.summary} />

            {/* 主分頁切換 */}
            <div className={`${styles.tabBar} inline-flex flex-wrap p-1 rounded-xl gap-1`}>
              <button
                type="button"
                onClick={() => setActiveTab('waterfall')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border ${
                  activeTab === 'waterfall'
                    ? styles.tabButtonActive
                    : `${styles.tabButton} border-transparent`
                }`}
              >
                <WaterfallIcon size={16} />
                <span>{t.tabs.waterfall}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('network')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border ${
                  activeTab === 'network'
                    ? styles.tabButtonActive
                    : `${styles.tabButton} border-transparent`
                }`}
              >
                <GlobeNetworkIcon size={16} />
                <span>{t.tabs.network}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('diagnostics')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border ${
                  activeTab === 'diagnostics'
                    ? styles.tabButtonActive
                    : `${styles.tabButton} border-transparent`
                }`}
              >
                <ActivityIcon size={16} />
                <span>{t.tabs.diagnostics}</span>
              </button>
            </div>

            {activeTab === 'waterfall' ? (
              <div className="space-y-4">
                <FilterToolbar
                  lang={lang}
                  filter={filter}
                  domains={archive.summary.uniqueDomains}
                  totalCount={archive.summary.totalRequests}
                  shownCount={filteredResult.entries.length}
                  regexError={filteredResult.regexError}
                  onChange={setFilter}
                  onReset={() => setFilter(DEFAULT_FILTER)}
                  onExportFiltered={handleExportFiltered}
                />

                <WaterfallTable
                  lang={lang}
                  entries={filteredResult.entries}
                  totalTimelineMs={archive.summary.totalTimelineMs}
                  selectedEntryId={selectedEntry?.id ?? null}
                  onSelectEntry={setSelectedEntry}
                />
              </div>
            ) : activeTab === 'network' ? (
              <NetworkProtocolPanel
                lang={lang}
                report={diagnosticsReport}
                totalRequests={archive.summary.totalRequests}
                onFilterHost={handleFilterHostFromNetwork}
              />
            ) : (
              <DiagnosticsPanel
                lang={lang}
                report={diagnosticsReport}
                totalTransferBytes={archive.summary.totalTransferBytes}
                totalRequests={archive.summary.totalRequests}
                onInspectEntry={setSelectedEntry}
                onFilterDomain={handleFilterDomainFromDiagnostics}
              />
            )}
          </div>
        )}
      </div>

      {/* 常見問題 */}
      <FaqSection
        title={t.faqTitle}
        subtitle={t.faqSubtitle}
        items={t.faqItems}
        accentColor="#38bdf8"
      />

      {/* 請求明細抽屜 */}
      <EntryDetailDrawer
        lang={lang}
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onNotify={showToast}
      />

      {/* 全域拖曳上傳遮罩 */}
      {isGlobalDragging && (
        <div className={`${styles.dragOverlay} fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-6`}>
          <div className={`${styles.dropzone} ${styles.dropzoneActive} p-10 text-center max-w-md w-full`}>
            <div className={`w-14 h-14 mx-auto mb-3 rounded-2xl ${styles.accentSurface} flex items-center justify-center`}>
              <UploadIcon size={28} />
            </div>
            <div className="text-lg font-bold text-text-main mb-1">
              {t.dropzone.dragOverlayTitle}
            </div>
            <div className="text-sm text-text-sub">{t.dropzone.dragOverlaySubtitle}</div>
          </div>
        </div>
      )}

      {/* Toast 提示 */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`${styles.toast} fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xl`}
        >
          {toastMessage}
        </div>
      )}
    </ToolLayout>
  );
}
