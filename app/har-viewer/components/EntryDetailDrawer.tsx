'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '../har-viewer.module.css';
import type { HarLang, ParsedHarEntry } from '../types';
import { MAX_BODY_PREVIEW_CHARS, TIMING_PHASE_COLORS } from '../constants';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';
import { downloadBlob } from '../../utils/downloadBlob';
import { formatDurationMs } from '../engine/parser';
import { formatBodyForPreview, generateCurlCommand } from '../engine/exporters';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  TerminalIcon,
} from './Icons';

interface EntryDetailDrawerProps {
  lang: HarLang;
  entry: ParsedHarEntry | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type DetailTab = 'general' | 'headers' | 'params' | 'payload' | 'response';

function KeyValueList({
  items,
  emptyText,
  copyLabel,
  copiedLabel,
  onCopyValue,
}: {
  items: { name: string; value: string }[];
  emptyText: string;
  copyLabel: string;
  copiedLabel: string;
  onCopyValue: (val: string) => void;
}) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (items.length === 0) {
    return <p className="text-sm text-text-sub py-2">{emptyText}</p>;
  }

  return (
    <div className="divide-y divide-white/10 rounded-xl border border-white/10 overflow-hidden">
      {items.map((item, idx) => (
        <div
          key={`${item.name}-${idx}`}
          className="px-3 py-2 flex items-start justify-between gap-3 text-xs sm:text-sm"
        >
          <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-[minmax(140px,34%)_1fr] gap-1 sm:gap-3">
            <span className="font-mono font-semibold text-text-sub break-all">{item.name}</span>
            <span className="font-mono text-text-main break-all">{item.value}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onCopyValue(item.value);
              setCopiedIdx(idx);
              setTimeout(() => setCopiedIdx((prev) => (prev === idx ? null : prev)), 1800);
            }}
            className={`${styles.secondaryButton} px-2 py-1 rounded-md text-xs shrink-0 cursor-pointer inline-flex items-center gap-1`}
          >
            {copiedIdx === idx ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            <span>{copiedIdx === idx ? copiedLabel : copyLabel}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

export default function EntryDetailDrawer({
  lang,
  entry,
  onClose,
  onNotify,
}: EntryDetailDrawerProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!entry) return;
    setActiveTab('general');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [entry, onClose]);

  const payloadPreview = useMemo(() => {
    if (!entry?.postData?.text) return null;
    return formatBodyForPreview(entry.postData.text, entry.postData.mimeType || '');
  }, [entry]);

  const responsePreview = useMemo(() => {
    if (!entry?.content?.text) return null;
    return formatBodyForPreview(
      entry.content.text,
      entry.content.mimeType || entry.mimeType || '',
      entry.content.encoding
    );
  }, [entry]);

  if (!mounted || !entry) return null;

  const copyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(message);
    } catch {
      onNotify(message);
    }
  };

  const handleDownloadResponse = () => {
    if (!entry.content?.text) return;
    const mime = entry.content.mimeType || 'text/plain;charset=utf-8';
    const blob = new Blob([entry.content.text], { type: mime });
    const safeName = (entry.displayName.split('?')[0] || `response-${entry.index}`).replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    );
    downloadBlob(blob, safeName || `response-${entry.index}.txt`);
  };

  const timingRows = [
    { key: 'blocked', label: t.timings.blocked, val: entry.timings.blocked, color: TIMING_PHASE_COLORS.blocked },
    { key: 'dns', label: t.timings.dns, val: entry.timings.dns, color: TIMING_PHASE_COLORS.dns },
    { key: 'connect', label: t.timings.connect, val: entry.timings.connect, color: TIMING_PHASE_COLORS.connect },
    { key: 'ssl', label: t.timings.ssl, val: entry.timings.ssl, color: TIMING_PHASE_COLORS.ssl },
    { key: 'send', label: t.timings.send, val: entry.timings.send, color: TIMING_PHASE_COLORS.send },
    { key: 'wait', label: t.timings.wait, val: entry.timings.wait, color: TIMING_PHASE_COLORS.wait },
    { key: 'receive', label: t.timings.receive, val: entry.timings.receive, color: TIMING_PHASE_COLORS.receive },
  ];

  const maxTiming = Math.max(entry.timings.total, 1);

  return createPortal(
    <div
      className={`${styles.drawerBackdrop} fixed inset-0 z-50 flex justify-end`}
      role="dialog"
      aria-modal="true"
      aria-label={t.detail.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`${styles.drawerPanel} w-full max-w-3xl h-full flex flex-col shadow-2xl`}>
        {/* 頂部標題與快捷操作 */}
        <div className="p-4 sm:p-5 border-b border-white/10 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${styles.methodBadge}`}>
                  {entry.method}
                </span>
                <span
                  className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                    entry.status >= 500 || entry.status === 0
                      ? styles.status5xx
                      : entry.status >= 400
                      ? styles.status4xx
                      : entry.status >= 300
                      ? styles.status3xx
                      : styles.status2xx
                  }`}
                >
                  {entry.status} {entry.statusText}
                </span>
                <span className="font-mono text-xs text-text-sub">
                  {formatDurationMs(entry.durationMs)}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-text-main break-all">
                {entry.url}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.detail.close}
              className={`${styles.secondaryButton} p-2 rounded-xl cursor-pointer shrink-0`}
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(entry.url, t.toast.urlCopied)}
              className={`${styles.secondaryButton} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer`}
            >
              <CopyIcon size={14} />
              <span>{t.detail.copyUrl}</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(generateCurlCommand(entry), t.toast.curlCopied)}
              className={`${styles.primaryButton} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer`}
            >
              <TerminalIcon size={14} />
              <span>{t.detail.copyCurl}</span>
            </button>
            {entry.content?.text && (
              <button
                type="button"
                onClick={handleDownloadResponse}
                className={`${styles.secondaryButton} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer`}
              >
                <DownloadIcon size={14} />
                <span>{t.detail.downloadBody}</span>
              </button>
            )}
          </div>

          {/* 子頁籤 */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(
              [
                ['general', t.detail.tabGeneral],
                ['headers', `${t.detail.tabHeaders} (${entry.requestHeaders.length + entry.responseHeaders.length})`],
                ['params', `${t.detail.tabParams} (${entry.queryString.length + entry.requestCookies.length + entry.responseCookies.length})`],
                ['payload', t.detail.tabPayload],
                ['response', t.detail.tabResponse],
              ] as [DetailTab, string][]
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer border ${
                  activeTab === tabKey
                    ? styles.tabButtonActive
                    : `${styles.tabButton} border-transparent`
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 內容捲動區 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {activeTab === 'general' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalProtocol}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5">
                    {entry.protocol || '—'}
                  </div>
                </div>
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalServerIp}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5">
                    {entry.serverIPAddress || '—'}
                  </div>
                </div>
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalMime}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5 break-all">
                    {entry.mimeType || '—'}
                  </div>
                </div>
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalStartTime}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5">
                    {entry.startedDateTime || '—'}
                  </div>
                </div>
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalTransfer}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5">
                    {formatBytes(entry.transferSize)}
                  </div>
                </div>
                <div className={`${styles.metricCard} p-3`}>
                  <div className="text-xs text-text-sub">{t.detail.generalContentSize}</div>
                  <div className="font-mono font-semibold text-text-main mt-0.5">
                    {formatBytes(entry.contentSize)}
                  </div>
                </div>
              </div>

              <div className={`${styles.metricCard} p-4 space-y-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-text-main">{t.detail.timingBreakdownTitle}</h3>
                  <span className="font-mono text-xs text-text-sub">
                    {t.timings.startOffset}: +{formatDurationMs(entry.startOffsetMs)}
                  </span>
                </div>
                <div className="space-y-2">
                  {timingRows.map((row) => (
                    <div key={row.key} className="grid grid-cols-[110px_1fr_76px] items-center gap-3 text-xs">
                      <span className="text-text-sub">{row.label}</span>
                      <div className="h-2.5 rounded bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded"
                          style={{
                            width: `${row.val > 0 ? Math.max(2, (row.val / maxTiming) * 100) : 0}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                      <span className="font-mono text-right text-text-main">
                        {formatDurationMs(row.val)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'headers' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-text-main mb-2">
                  {t.detail.requestHeadersTitle} ({entry.requestHeaders.length})
                </h3>
                <KeyValueList
                  items={entry.requestHeaders}
                  emptyText={t.detail.noHeaders}
                  copyLabel={t.detail.copyItem}
                  copiedLabel={t.detail.copied}
                  onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-main mb-2">
                  {t.detail.responseHeadersTitle} ({entry.responseHeaders.length})
                </h3>
                <KeyValueList
                  items={entry.responseHeaders}
                  emptyText={t.detail.noHeaders}
                  copyLabel={t.detail.copyItem}
                  copiedLabel={t.detail.copied}
                  onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                />
              </div>
            </div>
          )}

          {activeTab === 'params' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-text-main mb-2">
                  {t.detail.queryParamsTitle} ({entry.queryString.length})
                </h3>
                <KeyValueList
                  items={entry.queryString}
                  emptyText={t.detail.noParams}
                  copyLabel={t.detail.copyItem}
                  copiedLabel={t.detail.copied}
                  onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-main mb-2">
                  {t.detail.requestCookiesTitle} ({entry.requestCookies.length})
                </h3>
                <KeyValueList
                  items={entry.requestCookies.map((c) => ({ name: c.name, value: c.value }))}
                  emptyText={t.detail.noCookies}
                  copyLabel={t.detail.copyItem}
                  copiedLabel={t.detail.copied}
                  onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-main mb-2">
                  {t.detail.responseCookiesTitle} ({entry.responseCookies.length})
                </h3>
                <KeyValueList
                  items={entry.responseCookies.map((c) => ({ name: c.name, value: c.value }))}
                  emptyText={t.detail.noCookies}
                  copyLabel={t.detail.copyItem}
                  copiedLabel={t.detail.copied}
                  onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                />
              </div>
            </div>
          )}

          {activeTab === 'payload' && (
            <div className="space-y-4">
              {!entry.postData ? (
                <p className="text-sm text-text-sub">{t.detail.noPayload}</p>
              ) : (
                <>
                  {entry.postData.params && entry.postData.params.length > 0 && (
                    <KeyValueList
                      items={entry.postData.params.map((p) => ({
                        name: p.name,
                        value: p.value || p.fileName || '',
                      }))}
                      emptyText={t.detail.noPayload}
                      copyLabel={t.detail.copyItem}
                      copiedLabel={t.detail.copied}
                      onCopyValue={(val) => copyText(val, t.toast.valueCopied)}
                    />
                  )}
                  {payloadPreview && (
                    <div className="space-y-2">
                      {payloadPreview.isJson && (
                        <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${styles.status2xx}`}>
                          {t.detail.jsonFormattedBadge}
                        </span>
                      )}
                      <pre className={`${styles.codeBlock} p-4 rounded-xl text-xs sm:text-sm font-mono overflow-x-auto whitespace-pre-wrap break-all`}>
                        {payloadPreview.text}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'response' && (
            <div className="space-y-4">
              {!responsePreview ? (
                <p className="text-sm text-text-sub">{t.detail.noResponseBody}</p>
              ) : (
                <>
                  {responsePreview.imageDataUri && (
                    <div className={`${styles.metricCard} p-4 space-y-2`}>
                      <div className="text-xs font-semibold text-text-sub">
                        {t.detail.imagePreviewTitle}
                      </div>
                      <div className="p-3 rounded-lg bg-black/20 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={responsePreview.imageDataUri}
                          alt={entry.displayName}
                          className="max-h-64 max-w-full object-contain rounded"
                        />
                      </div>
                    </div>
                  )}

                  {responsePreview.isJson && (
                    <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${styles.status2xx}`}>
                      {t.detail.jsonFormattedBadge}
                    </span>
                  )}

                  {responsePreview.isTruncated && (
                    <div className={`p-3 rounded-xl text-xs sm:text-sm ${styles.status4xx}`}>
                      {t.detail.truncatedNotice.replace(
                        '{limit}',
                        MAX_BODY_PREVIEW_CHARS.toLocaleString()
                      )}
                    </div>
                  )}

                  <pre className={`${styles.codeBlock} p-4 rounded-xl text-xs sm:text-sm font-mono overflow-x-auto whitespace-pre-wrap break-all max-h-[480px]`}>
                    {responsePreview.text}
                  </pre>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
