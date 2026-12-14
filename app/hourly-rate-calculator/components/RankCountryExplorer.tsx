'use client';

import React, { useId, useMemo, useState } from 'react';
import countrySuitabilityData from '../config/country_suitability.json';
import styles from '../hourly-rate-calculator.module.css';
import { getExploreVerdict, getNumbeoInsights } from '../rankInsights';
import type { CountryMatch } from '../utils';
import FlagIcon from './FlagIcon';

const STATUS_BADGE_STYLE = 'bg-surface-glass border border-border-glass font-bold text-text-main';

interface RankCountryExplorerProps {
  displayHourlyRate: number;
  isEn: boolean;
}

function savingsText(value: number, isEn: boolean): string {
  if (value > 0) return isEn ? `Save ${value}%` : `省 ${value}%`;
  if (value < 0) return isEn ? `${Math.abs(value)}% Higher` : `高 ${Math.abs(value)}%`;
  return isEn ? 'Similar to TW' : '與台灣相近';
}

/** 全球 152 國購買力探索選單與目標國家體感評估（從 RankHeroBanner 拆出） */
export default function RankCountryExplorer({ displayHourlyRate, isEn }: RankCountryExplorerProps) {
  const [selectedExploreCountry, setSelectedExploreCountry] = useState<string>('Japan');
  const exploreCountryId = useId();
  const countryMatches = countrySuitabilityData.tiers as CountryMatch[];

  // 只在時薪或語系變動時重算 152 國
  const numbeoInsights = useMemo(
    () => getNumbeoInsights(displayHourlyRate, countryMatches, isEn),
    [displayHourlyRate, countryMatches, isEn]
  );

  if (numbeoInsights.evaluated.length === 0) return null;

  const exploreTarget =
    numbeoInsights.evaluated.find(
      (c) => c.country === selectedExploreCountry || c.name_zh === selectedExploreCountry
    ) ||
    numbeoInsights.evaluated.find((c) => c.country === 'Japan') ||
    numbeoInsights.evaluated[0];

  const { statusBadge, feelComment, comparisonVerdict } = getExploreVerdict(displayHourlyRate, exploreTarget, isEn);
  const locale = isEn ? 'en-US' : 'zh-TW';

  return (
    <div className="pt-3 border-t border-border-glass/50 space-y-3">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <label htmlFor={exploreCountryId} className="text-xs font-bold text-text-main flex items-center gap-1.5 shrink-0">
          <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span>{isEn ? 'Explore 152 Countries Purchasing Power:' : '探索全球 152 國時薪購買力與體感：'}</span>
        </label>
        {/* <option> 無法放圖片，國旗改顯示在下方卡片 */}
        <select
          id={exploreCountryId}
          value={exploreTarget.country}
          onChange={(e) => setSelectedExploreCountry(e.target.value)}
          className="w-full sm:w-auto max-w-full bg-select-bg border border-border-glass rounded-lg px-3 py-1.5 text-xs font-semibold text-text-main outline-none focus:border-[var(--theme-color)] transition-colors cursor-pointer truncate"
        >
          {numbeoInsights.evaluated
            .slice()
            .sort((a, b) => (isEn ? a.country.localeCompare(b.country) : a.name_zh.localeCompare(b.name_zh, 'zh-TW')))
            .map((c) => (
              <option key={c.country} value={c.country}>
                {isEn ? c.country : c.name_zh} ({c.country}) - PPP {c.multiplierStr}x
              </option>
            ))}
        </select>
      </div>

      <div className="p-4 rounded-xl bg-surface-glass-btn border border-border-glass space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border-glass/40 pb-3">
          <div className="flex items-center gap-3">
            <FlagIcon flag={exploreTarget.flag} height={28} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-text-main">{isEn ? exploreTarget.country : exploreTarget.name_zh}</span>
                <span className="text-xs text-text-sub font-mono">({exploreTarget.country})</span>
                <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE_STYLE}`}>
                  {statusBadge}
                </span>
              </div>
              <div className="text-xs text-text-sub font-mono mt-1">
                {isEn ? 'Matched Sphere: ' : '對應適配圈：'}<span className="font-bold text-text-main">{exploreTarget.suitabilityName}</span> 【{exploreTarget.suitabilityTag}】
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0 max-sm:w-full max-sm:pt-2">
            <span className="px-2.5 py-1 rounded-lg bg-surface-glass border border-border-glass text-text-main">
              {isEn ? 'Local Value: ' : '折算當地購買力：'}${exploreTarget.localEffectiveRate.toLocaleString(locale)} NTD/hr
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-surface-glass border border-border-glass text-text-main">
              {isEn ? 'Dining: ' : '外食：'}{savingsText(exploreTarget.restSavings, isEn)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-surface-glass border border-border-glass text-text-main">
              {isEn ? 'Rent: ' : '租金：'}{savingsText(exploreTarget.rentSavings, isEn)}
            </span>
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-surface-glass border border-border-glass/50 text-xs text-text-sub space-y-2">
          <div className="font-bold text-text-main text-sm flex items-center gap-1.5">
            <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{isEn ? `Living experience evaluation in ${exploreTarget.country} at $${displayHourlyRate}/hr:` : `以你目前時薪 $${displayHourlyRate}/hr 在${exploreTarget.name_zh}的生活體感評估：`}</span>
          </div>
          <p className="text-text-main font-medium leading-relaxed">{feelComment}</p>
          <div className={`p-2.5 rounded-md border border-border-glass bg-surface-glass text-xs font-semibold ${styles.themeAccentText}`}>
            {comparisonVerdict}
          </div>
        </div>
      </div>
    </div>
  );
}
