'use client';

import React, { useMemo, useRef, useState, useCallback } from 'react';
import styles from '../har-viewer.module.css';
import type { HarLang, ParsedHarEntry } from '../types';
import { TIMING_PHASE_COLORS } from '../constants';
import { TRANSLATIONS } from '../translations';
import { formatBytes } from '../../utils/formatBytes';
import { formatDurationMs } from '../engine/parser';

interface WaterfallTableProps {
  lang: HarLang;
  entries: ParsedHarEntry[];
  totalTimelineMs: number;
  selectedEntryId: string | null;
  onSelectEntry: (entry: ParsedHarEntry) => void;
}

const ROW_HEIGHT = 48;
const VIEWPORT_HEIGHT = 560;
const OVERSCAN = 15;
const VIRTUALIZE_THRESHOLD = 100;

function getStatusBadgeClass(status: number): string {
  if (status >= 200 && status < 300) return styles.status2xx;
  if (status >= 300 && status < 400) return styles.status3xx;
  if (status >= 400 && status < 500) return styles.status4xx;
  return styles.status5xx;
}

function WaterfallBar({
  entry,
  totalTimelineMs,
}: {
  entry: ParsedHarEntry;
  totalTimelineMs: number;
}) {
  const safeTotal = totalTimelineMs > 0 ? totalTimelineMs : Math.max(entry.durationMs, 1);
  const leftPct = Math.min(99, (entry.startOffsetMs / safeTotal) * 100);
  const widthPct = Math.max(0.8, Math.min(100 - leftPct, (entry.durationMs / safeTotal) * 100));

  const t = entry.timings;
  const phaseSum = t.total > 0 ? t.total : 1;
  const segments = [
    { key: 'blocked', val: t.blocked, color: TIMING_PHASE_COLORS.blocked },
    { key: 'dns', val: t.dns, color: TIMING_PHASE_COLORS.dns },
    { key: 'connect', val: t.connect, color: TIMING_PHASE_COLORS.connect },
    { key: 'ssl', val: t.ssl, color: TIMING_PHASE_COLORS.ssl },
    { key: 'send', val: t.send, color: TIMING_PHASE_COLORS.send },
    { key: 'wait', val: t.wait, color: TIMING_PHASE_COLORS.wait },
    { key: 'receive', val: t.receive, color: TIMING_PHASE_COLORS.receive },
  ].filter((seg) => seg.val > 0);

  return (
    <div className={styles.waterfallTrack} title={`${formatDurationMs(entry.durationMs)}`}>
      <div
        className="absolute top-0 bottom-0 flex overflow-hidden rounded-[3px]"
        style={{
          left: `${leftPct}%`,
          width: `${widthPct}%`,
          minWidth: '3px',
        }}
      >
        {segments.length > 0 ? (
          segments.map((seg) => (
            <span
              key={seg.key}
              style={{
                width: `${(seg.val / phaseSum) * 100}%`,
                backgroundColor: seg.color,
              }}
              className="h-full block"
            />
          ))
        ) : (
          <span
            style={{ backgroundColor: TIMING_PHASE_COLORS.wait }}
            className="w-full h-full block"
          />
        )}
      </div>
    </div>
  );
}

export default function WaterfallTable({
  lang,
  entries,
  totalTimelineMs,
  selectedEntryId,
  onSelectEntry,
}: WaterfallTableProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const shouldVirtualize = entries.length > VIRTUALIZE_THRESHOLD;

  const { visibleEntries, topSpacer, bottomSpacer } = useMemo(() => {
    if (!shouldVirtualize) {
      return { visibleEntries: entries, topSpacer: 0, bottomSpacer: 0 };
    }
    const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
    const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
    const endIdx = Math.min(entries.length, startIdx + visibleCount);

    return {
      visibleEntries: entries.slice(startIdx, endIdx),
      topSpacer: startIdx * ROW_HEIGHT,
      bottomSpacer: Math.max(0, (entries.length - endIdx) * ROW_HEIGHT),
    };
  }, [entries, scrollTop, shouldVirtualize]);

  if (entries.length === 0) {
    return (
      <div className={`${styles.panel} p-10 text-center text-sm text-text-sub`}>
        {t.filters.noMatches}
      </div>
    );
  }

  return (
    <div className={`${styles.panel} overflow-hidden`}>
      {/* 圖例與提示列 */}
      <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-text-sub">
        <span>{t.table.clickHint}</span>
        <div className="flex flex-wrap items-center gap-3">
          {(
            [
              ['blocked', t.timings.blocked, TIMING_PHASE_COLORS.blocked],
              ['dns', t.timings.dns, TIMING_PHASE_COLORS.dns],
              ['connect', t.timings.connect, TIMING_PHASE_COLORS.connect],
              ['ssl', t.timings.ssl, TIMING_PHASE_COLORS.ssl],
              ['wait', t.timings.wait, TIMING_PHASE_COLORS.wait],
              ['receive', t.timings.receive, TIMING_PHASE_COLORS.receive],
            ] as const
          ).map(([key, label, color]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block shrink-0"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 桌機與平板端：標準多欄虛擬滾動表格 */}
      <div
        ref={scrollContainerRef}
        onScroll={shouldVirtualize ? handleScroll : undefined}
        className="hidden sm:block w-full max-w-full overflow-x-auto overflow-y-auto"
        style={shouldVirtualize ? { maxHeight: `${VIEWPORT_HEIGHT}px` } : { maxHeight: '640px' }}
      >
        <table className="w-full border-collapse text-left table-fixed min-w-[780px]">
          <thead className={`${styles.tableHeader} sticky top-0 z-10 text-xs font-semibold`}>
            <tr>
              <th className="py-2.5 px-3 w-[48px]">{t.table.colIndex}</th>
              <th className="py-2.5 px-2 w-[72px]">{t.table.colMethod}</th>
              <th className="py-2.5 px-2 w-[78px]">{t.table.colStatus}</th>
              <th className="py-2.5 px-3 w-[32%]">{t.table.colName}</th>
              <th className="py-2.5 px-2 w-[88px]">{t.table.colType}</th>
              <th className="py-2.5 px-2 w-[88px] text-right">{t.table.colSize}</th>
              <th className="py-2.5 px-2 w-[82px] text-right">{t.table.colTime}</th>
              <th className="py-2.5 px-3">{t.table.colWaterfall}</th>
            </tr>
          </thead>
          <tbody className="text-xs sm:text-sm">
            {topSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={8} style={{ height: `${topSpacer}px`, padding: 0 }} />
              </tr>
            )}
            {visibleEntries.map((entry) => {
              const isSelected = entry.id === selectedEntryId;
              const rowClass = `${styles.tableRow} cursor-pointer ${
                isSelected
                  ? styles.tableRowSelected
                  : entry.isError
                  ? styles.tableRowError
                  : ''
              }`;

              return (
                <tr
                  key={entry.id}
                  onClick={() => onSelectEntry(entry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEntry(entry);
                    }
                  }}
                  tabIndex={0}
                  className={rowClass}
                  style={{ height: `${ROW_HEIGHT}px` }}
                >
                  <td className="px-3 font-mono text-xs text-text-sub">{entry.index}</td>
                  <td className="px-2 font-mono text-xs font-semibold text-text-main">
                    {entry.method}
                  </td>
                  <td className="px-2">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md font-mono text-xs font-semibold ${getStatusBadgeClass(
                        entry.status
                      )}`}
                    >
                      {entry.status || 'ERR'}
                    </span>
                  </td>
                  <td className="px-3 min-w-0">
                    <div className="truncate font-medium text-text-main text-xs sm:text-sm" title={entry.url}>
                      {entry.displayName}
                    </div>
                    <div className="truncate text-xs text-text-sub">{entry.host}</div>
                  </td>
                  <td className="px-2 text-xs text-text-sub truncate">
                    {t.resourceTypes[entry.resourceType]}
                  </td>
                  <td className="px-2 text-right font-mono text-xs text-text-main whitespace-nowrap">
                    {entry.isFromCache ? (
                      <span className="text-text-sub">{t.table.cachedBadge}</span>
                    ) : (
                      formatBytes(entry.transferSize)
                    )}
                  </td>
                  <td className="px-2 text-right font-mono text-xs text-text-main whitespace-nowrap">
                    {formatDurationMs(entry.durationMs)}
                  </td>
                  <td className="px-3">
                    <WaterfallBar entry={entry} totalTimelineMs={totalTimelineMs} />
                  </td>
                </tr>
              );
            })}
            {bottomSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={8} style={{ height: `${bottomSpacer}px`, padding: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 手機窄螢幕端：表格轉直式卡片清單 */}
      <div className="block sm:hidden p-3 space-y-2.5 max-h-[600px] overflow-y-auto">
        {entries.slice(0, 200).map((entry) => {
          const isSelected = entry.id === selectedEntryId;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectEntry(entry)}
              className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? styles.tableRowSelected
                  : entry.isError
                  ? styles.tableRowError
                  : styles.metricCard
              } border-white/10 space-y-2`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs text-text-sub">#{entry.index}</span>
                  <span className="font-mono text-xs font-bold text-text-main">{entry.method}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-xs font-semibold ${getStatusBadgeClass(
                      entry.status
                    )}`}
                  >
                    {entry.status || 'ERR'}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-text-main shrink-0">
                  {formatDurationMs(entry.durationMs)}
                </span>
              </div>

              <div className="min-w-0">
                <div className="text-sm font-medium text-text-main truncate">{entry.displayName}</div>
                <div className="text-xs text-text-sub truncate">{entry.host}</div>
              </div>

              <WaterfallBar entry={entry} totalTimelineMs={totalTimelineMs} />

              <div className="flex items-center justify-between text-xs text-text-sub">
                <span>{t.resourceTypes[entry.resourceType]}</span>
                <span className="font-mono">
                  {entry.isFromCache ? t.table.cachedBadge : formatBytes(entry.transferSize)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
