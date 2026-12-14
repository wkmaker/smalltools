import React from 'react';
import styles from '../hourly-rate-calculator.module.css';
import { getTravelTiers, splitLeadingFlags } from '../utils';
import FlagIcon from './FlagIcon';

interface RankTravelTiersProps {
  displayHourlyRate: number;
  lang: 'zh-TW' | 'en';
}

const TIER_ICONS = {
  easy: { path: 'M5 13l4 4L19 7', accent: true },
  medium: { path: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', accent: false },
  hard: { path: 'M13 10V3L4 14h7v7l9-11h-7z', accent: false },
} as const;

const TIER_BADGES = {
  easy: { zh: '簡單', en: 'Easy' },
  medium: { zh: '一般', en: 'Moderate' },
  hard: { zh: '困難', en: 'Challenging' },
} as const;

/** 旅遊去哪裡玩：依時薪推薦簡單 / 一般 / 困難三種目的地（從 RankHeroBanner 拆出） */
export default function RankTravelTiers({ displayHourlyRate, lang }: RankTravelTiersProps) {
  const isEn = lang === 'en';
  const travelTiers = getTravelTiers(displayHourlyRate, lang);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-glass pb-3">
        <div className="text-xs font-bold text-text-main flex items-center gap-1.5">
          <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          <span>{isEn ? 'Travel Destinations (By Difficulty)' : '旅遊去哪裡玩 (難易度地點推薦)'}</span>
        </div>
        <span className="text-xs text-text-sub font-mono">
          {isEn ? 'Hourly Rate: ' : '折算時薪：'}<span className={`font-bold ${styles.themeAccentText}`}>${displayHourlyRate} NTD/hr</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(['easy', 'medium', 'hard'] as const).map((key) => {
          const tier = travelTiers[key];
          const icon = TIER_ICONS[key];
          return (
            <div key={key} className="p-3.5 rounded-xl bg-surface-glass border border-border-glass flex flex-col justify-between space-y-2">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-extrabold text-text-main flex items-center gap-1">
                    <svg
                      className={`w-3.5 h-3.5 ${icon.accent ? styles.themeAccentText : 'text-text-sub'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon.path} />
                    </svg>
                    <span>{tier.title}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold border bg-surface-glass text-text-main border-border-glass">
                    {isEn ? TIER_BADGES[key].en : TIER_BADGES[key].zh}
                  </span>
                </div>
                <p className="text-xs text-text-sub leading-relaxed mb-2">{tier.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border-glass/40">
                {tier.destinations.map((dst) => {
                  const { codes, text } = splitLeadingFlags(dst);
                  return (
                    <span key={dst} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-surface-glass-btn border border-border-glass text-xs font-semibold text-text-main">
                      <FlagIcon codes={codes} height={12} />
                      {text}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
