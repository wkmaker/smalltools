'use client';

import React from 'react';
import styles from '../hourly-rate-calculator.module.css';
import type { YearComparisonRow } from '../utils';
import type { TRANSLATIONS } from '../translations';

type HourlyRateTranslations = (typeof TRANSLATIONS)['zh-TW'];

export interface HourlyRateYearComparisonProps {
  t: HourlyRateTranslations;
  rows: YearComparisonRow[];
  selectedYear: number;
  realHourlyRate: number;
  onSelectYear: (year: number) => void;
}

export default function HourlyRateYearComparison({
  t,
  rows,
  selectedYear,
  realHourlyRate,
  onSelectYear,
}: HourlyRateYearComparisonProps) {
  if (rows.length === 0) return null;

  const newestRow = rows[0];
  const oldestRow = rows[rows.length - 1];
  const prGap = Math.abs(oldestRow.taiwanPR - newestRow.taiwanPR);

  const renderPrDiffBadge = (row: YearComparisonRow) => {
    if (row.year === selectedYear) {
      return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${styles.targetBadge}`}>
          {t.yearPrSame}
        </span>
      );
    }
    if (realHourlyRate <= 0) {
      return <span className="text-xs text-text-sub font-mono">—</span>;
    }
    const diffAbs = Math.abs(row.prDiffFromSelected).toFixed(1);
    if (row.prDiffFromSelected > 0.05) {
      return (
        <span className={`text-xs font-bold font-mono ${styles.deltaPositiveText}`}>
          {t.yearPrHigher(diffAbs)}
        </span>
      );
    }
    if (row.prDiffFromSelected < -0.05) {
      return (
        <span className={`text-xs font-bold font-mono ${styles.deltaNegativeText}`}>
          {t.yearPrLower(diffAbs)}
        </span>
      );
    }
    return <span className="text-xs text-text-sub font-mono">±0.0</span>;
  };

  return (
    <section className={`mt-8 p-6 ${styles.calcCard} w-full min-w-0`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border-glass pb-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-text-main flex items-center gap-2">
            <svg className={`w-5 h-5 flex-shrink-0 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{t.yearComparisonTitle}</span>
          </h3>
          <p className="text-xs sm:text-sm text-text-sub mt-1 leading-relaxed">
            {t.yearComparisonSubtitle}
          </p>
        </div>
      </div>

      {/* Insight Summary Banner */}
      <div className={`p-3.5 mb-5 ${styles.yearSummaryBox} flex items-start gap-2.5`}>
        <svg className={`w-4 h-4 mt-0.5 flex-shrink-0 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xs sm:text-sm text-text-main leading-relaxed">
          {realHourlyRate > 0
            ? t.yearComparisonInsight(
                Math.round(realHourlyRate).toLocaleString(t.numberLocale),
                oldestRow.year,
                oldestRow.taiwanPR.toFixed(1),
                newestRow.year,
                newestRow.taiwanPR.toFixed(1),
                `${prGap.toFixed(1)} PR`
              )
            : t.yearComparisonZeroHint}
        </p>
      </div>

      {/* Desktop / Tablet Multi-Column Table */}
      <div className="hidden sm:block w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-glass text-xs font-semibold text-text-sub">
              <th className="py-2.5 px-3">{t.yearColYear}</th>
              <th className="py-2.5 px-3 text-right">{t.yearColMinHourly}</th>
              <th className="py-2.5 px-3 text-right">{t.yearColMinMonthly}</th>
              <th className="py-2.5 px-3 text-right">{t.yearColMedian}</th>
              <th className="py-2.5 px-3 text-right">{t.yearColVsMin}</th>
              <th className="py-2.5 px-3 text-right">{t.yearColPr}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-glass text-sm">
            {rows.map((row) => {
              const isSelected = row.year === selectedYear;
              return (
                <tr
                  key={row.year}
                  onClick={() => onSelectYear(row.year)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectYear(row.year);
                    }
                  }}
                  tabIndex={0}
                  aria-selected={isSelected}
                  className={`${styles.yearTableRow} ${isSelected ? styles.yearTableRowActive : ''}`}
                >
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono font-bold ${isSelected ? styles.themeAccentText : 'text-text-main'}`}>
                        {row.year}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          row.dataStatus === 'official' ? styles.statusOfficialBadge : styles.statusEstimatedBadge
                        }`}
                      >
                        {row.dataStatus === 'official' ? t.yearStatusOfficial : t.yearStatusEstimated}
                      </span>
                      {isSelected && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${styles.targetBadge}`}>
                          {t.yearBadgeCurrent}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                    <span className="font-bold text-text-main">${row.minHourlyWage}</span>
                    {row.minHourlyDelta !== null && row.minHourlyDelta > 0 && (
                      <span className="ml-1.5 text-xs text-text-sub">
                        (+${row.minHourlyDelta})
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-mono text-text-main whitespace-nowrap">
                    ${row.minMonthlyWage.toLocaleString(t.numberLocale)}
                  </td>

                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                    <span className="font-semibold text-text-main">
                      {t.formatWanSalary(row.medianAnnualSalary)}
                    </span>
                    {row.medianDeltaPct !== null && (
                      <span className="ml-1.5 text-xs text-text-sub">
                        (+{row.medianDeltaPct.toFixed(1)}%)
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                    {realHourlyRate > 0 ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                          row.isLegal ? styles.passBadge : styles.failBadge
                        }`}
                      >
                        {row.isLegal
                          ? t.yearAboveMinShort(Math.abs(row.vsMinWagePct).toFixed(1))
                          : t.yearBelowMinShort(Math.abs(row.vsMinWagePct).toFixed(1))}
                      </span>
                    ) : (
                      <span className="text-xs text-text-sub">—</span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <span className={`font-mono font-extrabold ${isSelected ? styles.themeAccentText : 'text-text-main'}`}>
                        PR {row.taiwanPR.toFixed(1)}
                      </span>
                      {renderPrDiffBadge(row)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Vertical Card List (< sm) */}
      <div className="block sm:hidden space-y-2.5">
        {rows.map((row) => {
          const isSelected = row.year === selectedYear;
          return (
            <button
              key={row.year}
              type="button"
              onClick={() => onSelectYear(row.year)}
              className={`w-full text-left p-3.5 ${styles.yearMobileCard} ${
                isSelected ? styles.yearMobileCardActive : ''
              }`}
            >
              {/* Top Row: Year + Badges + PR */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-base font-mono font-extrabold ${isSelected ? styles.themeAccentText : 'text-text-main'}`}>
                    {row.year}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      row.dataStatus === 'official' ? styles.statusOfficialBadge : styles.statusEstimatedBadge
                    }`}
                  >
                    {row.dataStatus === 'official' ? t.yearStatusOfficial : t.yearStatusEstimated}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-mono font-extrabold ${isSelected ? styles.themeAccentText : 'text-text-main'}`}>
                    PR {row.taiwanPR.toFixed(1)}
                  </span>
                  {renderPrDiffBadge(row)}
                </div>
              </div>

              {/* Bottom Grid: Benchmarks */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-glass text-xs">
                <div className="min-w-0">
                  <span className="text-text-sub block truncate">{t.yearSummaryMinHourly}</span>
                  <span className="font-mono font-bold text-text-main">
                    ${row.minHourlyWage}
                    {row.minHourlyDelta !== null && row.minHourlyDelta > 0 ? ` (+${row.minHourlyDelta})` : ''}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-text-sub block truncate">{t.yearColMedian}</span>
                  <span className="font-mono font-bold text-text-main">
                    {t.formatWanSalary(row.medianAnnualSalary)}
                  </span>
                </div>
                <div className="min-w-0 text-right">
                  <span className="text-text-sub block truncate">{t.yearColVsMin}</span>
                  {realHourlyRate > 0 ? (
                    <span className={`font-mono font-bold ${row.isLegal ? styles.deltaPositiveText : styles.deltaNegativeText}`}>
                      {row.isLegal
                        ? t.yearAboveMinShort(Math.abs(row.vsMinWagePct).toFixed(1))
                        : t.yearBelowMinShort(Math.abs(row.vsMinWagePct).toFixed(1))}
                    </span>
                  ) : (
                    <span className="font-mono text-text-sub">—</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
