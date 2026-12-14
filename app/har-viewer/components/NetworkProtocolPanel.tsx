'use client';

import React from 'react';
import styles from '../har-viewer.module.css';
import type { HarDiagnosticsReport, HarLang } from '../types';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';

interface NetworkProtocolPanelProps {
  lang: HarLang;
  report: HarDiagnosticsReport;
  totalRequests: number;
  onFilterHost: (hostname: string) => void;
}

function getProtocolBadgeClass(proto: string): string {
  if (proto === 'HTTP/3') return styles.status2xx;
  if (proto === 'HTTP/2') return styles.status3xx;
  if (proto === 'HTTP/1.1' || proto === 'HTTP/1.0') return styles.status4xx;
  return styles.methodBadge;
}

export default function NetworkProtocolPanel({
  lang,
  report,
  totalRequests,
  onFilterHost,
}: NetworkProtocolPanelProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const primaryProtocol = report.protocolDistribution[0]?.protocol || '—';

  return (
    <div className="space-y-5">
      {/* 頂部網路協定摘要卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${styles.metricCard} p-4 min-w-0`}>
          <div className="text-sm font-semibold text-text-sub mb-1 truncate">
            {t.network.summaryDomains}
          </div>
          <div className={`text-2xl font-bold font-mono ${styles.accentText}`}>
            {report.networkEndpoints.length}
          </div>
        </div>

        <div className={`${styles.metricCard} p-4 min-w-0`}>
          <div className="text-sm font-semibold text-text-sub mb-1 truncate">
            {t.network.summaryPorts}
          </div>
          <div className="text-2xl font-bold font-mono text-text-main">
            {report.portDistribution.length}
          </div>
          <div className="text-xs text-text-sub font-mono mt-1 truncate">
            {report.portDistribution.map((p) => `:${p.port}`).join('  ')}
          </div>
        </div>

        <div className={`${styles.metricCard} p-4 min-w-0`}>
          <div className="text-sm font-semibold text-text-sub mb-1 truncate">
            {t.network.summaryPrimaryProto}
          </div>
          <div className="text-2xl font-bold font-mono text-text-main truncate">
            {primaryProtocol}
          </div>
        </div>

        <div className={`${styles.metricCard} p-4 min-w-0`}>
          <div className="text-sm font-semibold text-text-sub mb-1 truncate">
            {t.network.summarySecurity}
          </div>
          <div className="mt-1.5">
            {report.insecureHttpCount > 0 ? (
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${styles.status4xx}`}>
                {t.network.insecureHttpBadge.replace('{count}', String(report.insecureHttpCount))}
              </span>
            ) : (
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${styles.status2xx}`}>
                {t.network.allHttpsBadge}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 雙欄分佈：HTTP 協定分佈 & Port 埠號分佈 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
          <h3 className="text-base font-bold text-text-main mb-3">
            {t.network.protocolDistTitle}
          </h3>
          <div className="space-y-3">
            {report.protocolDistribution.map((item) => {
              const pct = Math.round((item.count / Math.max(totalRequests, 1)) * 100);
              return (
                <div key={item.protocol} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono text-xs font-semibold ${getProtocolBadgeClass(
                          item.protocol
                        )}`}
                      >
                        {item.protocol}
                      </span>
                      <span className="text-text-sub font-mono text-xs">
                        {formatBytes(item.totalTransferBytes)}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-text-main font-semibold">
                      {item.count} ({pct}%)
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
          <h3 className="text-base font-bold text-text-main mb-3">
            {t.network.portDistTitle}
          </h3>
          <div className="space-y-3">
            {report.portDistribution.map((item) => {
              const pct = Math.round((item.count / Math.max(totalRequests, 1)) * 100);
              return (
                <div key={item.port} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold ${item.isNonStandard ? styles.status4xx : styles.methodBadge}`}>
                        :{item.port}
                      </span>
                      {item.schemes.map((sc) => (
                        <span
                          key={sc}
                          className={`px-1.5 py-0.5 rounded font-mono text-xs uppercase ${
                            sc === 'http' || sc === 'ws' ? styles.status4xx : styles.status2xx
                          }`}
                        >
                          {sc}
                        </span>
                      ))}
                      <span className="text-xs text-text-sub">
                        {t.network.domainsCountLabel.replace('{count}', String(item.domainsCount))}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-text-main font-semibold shrink-0">
                      {item.count} ({pct}%)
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
      </div>

      {/* 網域 × Port × 協定 × Server IP 總表 */}
      <section className={`${styles.panel} p-4 sm:p-5 min-w-0`}>
        <h3 className="text-base font-bold text-text-main mb-3">{t.network.tableTitle}</h3>

        {/* 桌機版表格 */}
        <div className="hidden sm:block w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[760px]">
            <thead className={`${styles.tableHeader} text-xs`}>
              <tr>
                <th className="py-2.5 px-3">{t.network.colDomain}</th>
                <th className="py-2.5 px-3">{t.network.colSchemes}</th>
                <th className="py-2.5 px-3">{t.network.colPorts}</th>
                <th className="py-2.5 px-3">{t.network.colProtocols}</th>
                <th className="py-2.5 px-3">{t.network.colServerIps}</th>
                <th className="py-2.5 px-3 text-right">{t.network.colRequests}</th>
                <th className="py-2.5 px-3 text-right">{t.network.colTransfer}</th>
                <th className="py-2.5 px-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {report.networkEndpoints.map((ep) => (
                <tr key={ep.domain} className={styles.tableRow}>
                  <td className="py-2.5 px-3 min-w-0">
                    <div className="font-mono text-xs sm:text-sm font-semibold text-text-main break-all">
                      {ep.domain}
                    </div>
                    {(ep.hasInsecureHttp || ep.hasNonStandardPort) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {ep.hasInsecureHttp && (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${styles.status4xx}`}>
                            {t.network.insecureBadge}
                          </span>
                        )}
                        {ep.hasNonStandardPort && (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${styles.status3xx}`}>
                            {t.network.nonStandardPortBadge}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {ep.schemes.map((sc) => (
                        <span
                          key={sc}
                          className={`px-2 py-0.5 rounded font-mono text-xs font-semibold uppercase ${
                            sc === 'http' || sc === 'ws' ? styles.status4xx : styles.status2xx
                          }`}
                        >
                          {sc}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {ep.ports.map((port) => {
                        const isCustom = port !== '80' && port !== '443';
                        return (
                          <span
                            key={port}
                            className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                              isCustom ? styles.status4xx : styles.methodBadge
                            }`}
                          >
                            :{port}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {ep.protocols.map((p) => (
                        <span
                          key={p.name}
                          className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${getProtocolBadgeClass(
                            p.name
                          )}`}
                        >
                          {p.name} ({p.count})
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-text-sub">
                    {ep.serverIps.length > 0 ? ep.serverIps.join(', ') : t.network.noServerIp}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm whitespace-nowrap">
                    <span className="text-text-main">{ep.count}</span>
                    {ep.errorCount > 0 && (
                      <span className={`ml-1 ${styles.errorText}`}>/ {ep.errorCount}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm whitespace-nowrap">
                    {formatBytes(ep.totalTransferBytes)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onFilterHost(ep.domain)}
                      className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap`}
                    >
                      {t.network.filterAction}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 手機版直式卡片 */}
        <div className="block sm:hidden space-y-2.5">
          {report.networkEndpoints.map((ep) => (
            <div key={ep.domain} className={`${styles.metricCard} p-3 space-y-2.5`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-text-main break-all">
                    {ep.domain}
                  </div>
                  {(ep.hasInsecureHttp || ep.hasNonStandardPort) && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ep.hasInsecureHttp && (
                        <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${styles.status4xx}`}>
                          {t.network.insecureBadge}
                        </span>
                      )}
                      {ep.hasNonStandardPort && (
                        <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${styles.status3xx}`}>
                          {t.network.nonStandardPortBadge}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onFilterHost(ep.domain)}
                  className={`${styles.secondaryButton} px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 cursor-pointer`}
                >
                  {t.network.filterAction}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {ep.schemes.map((sc) => (
                  <span
                    key={sc}
                    className={`px-2 py-0.5 rounded font-mono text-xs font-semibold uppercase ${
                      sc === 'http' || sc === 'ws' ? styles.status4xx : styles.status2xx
                    }`}
                  >
                    {sc}
                  </span>
                ))}
                {ep.ports.map((port) => (
                  <span
                    key={port}
                    className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                      port !== '80' && port !== '443' ? styles.status4xx : styles.methodBadge
                    }`}
                  >
                    :{port}
                  </span>
                ))}
                {ep.protocols.map((p) => (
                  <span
                    key={p.name}
                    className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${getProtocolBadgeClass(
                      p.name
                    )}`}
                  >
                    {p.name} ({p.count})
                  </span>
                ))}
              </div>

              <div className="text-xs text-text-sub space-y-1">
                <div>
                  {t.network.colServerIps}:{' '}
                  <span className="font-mono text-text-main">
                    {ep.serverIps.length > 0 ? ep.serverIps.join(', ') : t.network.noServerIp}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>
                    {t.network.colRequests}:{' '}
                    <span className="font-mono text-text-main">{ep.count}</span>
                    {ep.errorCount > 0 && (
                      <span className={`ml-1 font-mono ${styles.errorText}`}>/ {ep.errorCount}</span>
                    )}
                  </span>
                  <span className="font-mono text-text-main">
                    {formatBytes(ep.totalTransferBytes)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
