'use client';

import React from 'react';
import styles from '../har-viewer.module.css';
import type { HarDiagnosticsReport, HarLang, ParsedHarEntry } from '../types';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';
import { formatDurationMs } from '../engine/parser';

interface DiagnosticsPanelProps {
  lang: HarLang;
  report: HarDiagnosticsReport;
  totalTransferBytes: number;
  totalRequests: number;
  onInspectEntry: (entry: ParsedHarEntry) => void;
  onFilterDomain: (domain: string) => void;
}

export default function DiagnosticsPanel({
  lang,
  report,
  totalTransferBytes,
  totalRequests,
  onInspectEntry,
  onFilterDomain,
}: DiagnosticsPanelProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];

  return (
    <div className="space-y-5">
      {/* 失敗請求 & 重複請求 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3 flex items-center justify-between gap-2">
            <span>{t.diagnostics.failedTitle}</span>
            <span
              className={`font-mono text-xs px-2.5 py-0.5 rounded-full ${
                report.failedEntries.length > 0 ? styles.status5xx : styles.status2xx
              }`}
            >
              {report.failedEntries.length}
            </span>
          </h3>

          {report.failedEntries.length === 0 ? (
            <p className={`text-sm ${styles.successText}`}>{t.diagnostics.noFailures}</p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {report.failedEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`${styles.metricCard} p-3 flex items-start justify-between gap-3`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-md font-mono text-xs font-semibold ${entry.status >= 500 || entry.status === 0 ? styles.status5xx : styles.status4xx}`}>
                        {entry.status || 'ERR'}
                      </span>
                      <span className="font-mono text-xs font-bold text-text-main">{entry.method}</span>
                      <span className="font-mono text-xs text-text-sub">{formatDurationMs(entry.durationMs)}</span>
                    </div>
                    <div className="text-xs text-text-main truncate" title={entry.url}>
                      {entry.url}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectEntry(entry)}
                    className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 cursor-pointer`}
                  >
                    {t.diagnostics.inspectAction}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3 flex items-center justify-between gap-2">
            <span>{t.diagnostics.duplicateTitle}</span>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-text-sub">
              {report.duplicateGroups.length}
            </span>
          </h3>

          {report.duplicateGroups.length === 0 ? (
            <p className="text-sm text-text-sub">{t.diagnostics.noDuplicates}</p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {report.duplicateGroups.map((group) => (
                <div key={group.key} className={`${styles.metricCard} p-3 space-y-1`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-xs font-semibold ${styles.warnText}`}>
                      {t.diagnostics.duplicateCount.replace('{count}', String(group.count))}
                    </span>
                    <span className="font-mono text-xs text-text-sub">
                      {formatBytes(group.totalTransferBytes)}
                    </span>
                  </div>
                  <div className="text-xs text-text-main truncate" title={group.url}>
                    <span className="font-mono font-bold mr-1.5">{group.method}</span>
                    {group.url}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 最慢請求 Top N & 最大傳輸 Top N */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3">{t.diagnostics.slowestTitle}</h3>
          <div className="space-y-2">
            {report.slowestEntries.map((entry) => (
              <div
                key={entry.id}
                className={`${styles.metricCard} p-3 flex items-center justify-between gap-3`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-medium text-text-main truncate" title={entry.url}>
                    {entry.displayName}
                  </div>
                  <div className="text-xs text-text-sub truncate">
                    {entry.host} · {t.timings.wait}: {formatDurationMs(entry.timings.wait)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-mono text-xs sm:text-sm font-bold ${styles.accentText}`}>
                    {formatDurationMs(entry.durationMs)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectEntry(entry)}
                    className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer`}
                  >
                    {t.diagnostics.inspectAction}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3">{t.diagnostics.largestTitle}</h3>
          <div className="space-y-2">
            {report.largestEntries.map((entry) => (
              <div
                key={entry.id}
                className={`${styles.metricCard} p-3 flex items-center justify-between gap-3`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-medium text-text-main truncate" title={entry.url}>
                    {entry.displayName}
                  </div>
                  <div className="text-xs text-text-sub truncate">
                    {entry.host} · {t.resourceTypes[entry.resourceType]}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs sm:text-sm font-bold text-text-main">
                    {formatBytes(entry.transferSize)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectEntry(entry)}
                    className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer`}
                  >
                    {t.diagnostics.inspectAction}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 資源類型 & 狀態碼分佈 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3">{t.diagnostics.resourceTitle}</h3>
          <div className="space-y-2.5">
            {report.resourceStats.map((stat) => {
              const pct =
                totalTransferBytes > 0
                  ? Math.round((stat.totalTransferBytes / totalTransferBytes) * 100)
                  : Math.round((stat.count / Math.max(totalRequests, 1)) * 100);
              return (
                <div key={stat.type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-text-main">
                      {t.resourceTypes[stat.type]} ({stat.count})
                    </span>
                    <span className="font-mono text-xs text-text-sub">
                      {formatBytes(stat.totalTransferBytes)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${styles.accentBar}`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3">{t.diagnostics.statusTitle}</h3>
          <div className="space-y-2.5">
            {report.statusDistribution.map((item) => {
              const pct = Math.round((item.count / Math.max(totalRequests, 1)) * 100);
              const badgeStyle =
                item.group === '2xx'
                  ? styles.status2xx
                  : item.group === '3xx'
                  ? styles.status3xx
                  : item.group === '4xx'
                  ? styles.status4xx
                  : styles.status5xx;
              return (
                <div key={item.group} className="flex items-center justify-between gap-3">
                  <span className={`px-2.5 py-0.5 rounded-md font-mono text-xs font-semibold ${badgeStyle}`}>
                    {item.group.toUpperCase()}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${styles.accentBar}`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-text-main w-20 text-right">
                    {item.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 網域流量與耗時統計 */}
      <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
        <h3 className="text-base font-bold text-text-main mb-3">{t.diagnostics.domainTitle}</h3>

        {/* 桌機版表格 */}
        <div className="hidden sm:block w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className={`${styles.tableHeader} text-xs`}>
              <tr>
                <th className="py-2.5 px-3">{t.diagnostics.domainColDomain}</th>
                <th className="py-2.5 px-3 text-right">{t.diagnostics.domainColCount}</th>
                <th className="py-2.5 px-3 text-right">{t.diagnostics.domainColErrors}</th>
                <th className="py-2.5 px-3 text-right">{t.diagnostics.domainColSize}</th>
                <th className="py-2.5 px-3 text-right">{t.diagnostics.domainColAvgTime}</th>
                <th className="py-2.5 px-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {report.domainStats.map((stat) => (
                <tr key={stat.domain} className={styles.tableRow}>
                  <td className="py-2.5 px-3 font-mono text-xs sm:text-sm text-text-main">
                    {stat.domain}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm">
                    {stat.count}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm">
                    <span className={stat.errorCount > 0 ? styles.errorText : 'text-text-sub'}>
                      {stat.errorCount}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm">
                    {formatBytes(stat.totalTransferBytes)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm">
                    {formatDurationMs(stat.avgTimeMs)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onFilterDomain(stat.domain)}
                      className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer`}
                    >
                      {t.diagnostics.filterDomainAction}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 手機版卡片 */}
        <div className="block sm:hidden space-y-2.5">
          {report.domainStats.map((stat) => (
            <div key={stat.domain} className={`${styles.metricCard} p-3 space-y-2`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-text-main truncate">
                  {stat.domain}
                </span>
                <button
                  type="button"
                  onClick={() => onFilterDomain(stat.domain)}
                  className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 cursor-pointer`}
                >
                  {t.diagnostics.filterDomainAction}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-text-sub">
                <div>
                  {t.diagnostics.domainColCount}: <span className="font-mono text-text-main">{stat.count}</span>
                </div>
                <div>
                  {t.diagnostics.domainColErrors}:{' '}
                  <span className={`font-mono ${stat.errorCount > 0 ? styles.errorText : 'text-text-main'}`}>
                    {stat.errorCount}
                  </span>
                </div>
                <div>
                  {t.diagnostics.domainColSize}:{' '}
                  <span className="font-mono text-text-main">{formatBytes(stat.totalTransferBytes)}</span>
                </div>
                <div>
                  {t.diagnostics.domainColAvgTime}:{' '}
                  <span className="font-mono text-text-main">{formatDurationMs(stat.avgTimeMs)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
