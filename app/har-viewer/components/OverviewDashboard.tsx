'use client';

import React from 'react';
import styles from '../har-viewer.module.css';
import type { HarLang, HarSummaryStats } from '../types';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';
import { formatDurationMs } from '../engine/parser';

interface OverviewDashboardProps {
  lang: HarLang;
  summary: HarSummaryStats;
}

export default function OverviewDashboard({ lang, summary }: OverviewDashboardProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.totalRequests}
        </div>
        <div className={`text-2xl font-bold font-mono ${styles.accentText} truncate`}>
          {summary.totalRequests.toLocaleString()}
        </div>
        <div className="text-xs text-text-sub mt-1 truncate">
          {t.overview.domainsLabel}: {summary.uniqueDomains.length}
        </div>
      </div>

      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.transferSize}
        </div>
        <div className="text-2xl font-bold font-mono text-text-main truncate">
          {formatBytes(summary.totalTransferBytes)}
        </div>
        <div className="text-xs text-text-sub mt-1 truncate">
          {t.overview.contentSizeLabel.replace('{size}', formatBytes(summary.totalContentBytes))}
        </div>
      </div>

      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.totalDuration}
        </div>
        <div className="text-2xl font-bold font-mono text-text-main truncate">
          {formatDurationMs(summary.totalTimelineMs)}
        </div>
        <div className="text-xs text-text-sub mt-1 truncate">
          {summary.creatorName} {summary.creatorVersion}
        </div>
      </div>

      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.avgTtfb}
        </div>
        <div className="text-2xl font-bold font-mono text-text-main truncate">
          {formatDurationMs(summary.avgTtfbMs)}
        </div>
        <div className="text-xs text-text-sub mt-1 truncate">
          HAR v{summary.harVersion}
        </div>
      </div>

      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.failedRequests}
        </div>
        <div
          className={`text-2xl font-bold font-mono truncate ${
            summary.errorCount > 0 ? styles.errorText : styles.successText
          }`}
        >
          {summary.errorCount}
        </div>
        <div className="text-xs text-text-sub mt-1 truncate">
          {t.overview.cachedRequests}: {summary.cachedCount}
        </div>
      </div>

      <div className={`${styles.metricCard} p-4 min-w-0`}>
        <div className="text-sm font-semibold text-text-sub mb-1 truncate">
          {t.overview.pageEvents}
        </div>
        <div className="text-sm font-mono text-text-main space-y-0.5 mt-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-sub truncate">{t.overview.dclLabel}</span>
            <span className="font-semibold">
              {summary.domContentLoadedMs !== null ? formatDurationMs(summary.domContentLoadedMs) : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-sub truncate">{t.overview.loadLabel}</span>
            <span className="font-semibold">
              {summary.onLoadMs !== null ? formatDurationMs(summary.onLoadMs) : '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
