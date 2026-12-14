'use client';

import React from 'react';
import Link from 'next/link';
import countrySuitabilityData from './config/country_suitability.json';
import styles from './hourly-rate-calculator.module.css';
import { Milestone, PercentileAnchor, CountryMatch, getSalaryForPR, calculatePiecewisePR, getTaiwanRank } from './utils';
import { TRANSLATIONS } from './translations';
import { getStarCount, type ShareSnapshot } from './shareContent';
import RankPurchasingPower from './components/RankPurchasingPower';
import RankTravelTiers from './components/RankTravelTiers';
import RankCountryExplorer from './components/RankCountryExplorer';

// ─── Props ────────────────────────────────────────────────────────────────────

export interface RankHeroBannerProps {
  heroMilestone: Milestone;
  mounted: boolean;
  taiwanAnchors: PercentileAnchor[];
  globalAnchors: PercentileAnchor[];
  realHourlyRate: number;
  annualIncome: number;
  taiwanPR: number;
  globalPR: number;
  nominalTaiwanPR: number | null;
  hoursPerMonth: number;
  workforce: number;
  milestones: Milestone[];
  minHourlyWage: number;
  queryParamsString: string;
  onShareText: (snapshot?: ShareSnapshot) => Promise<void>;
  onShareImage: (snapshot?: ShareSnapshot) => Promise<void>;
  isGeneratingImage: boolean;
  hasCustomParams?: boolean;
  lang?: 'zh-TW' | 'en';
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function RankHeroBanner({
  heroMilestone,
  taiwanAnchors,
  globalAnchors,
  realHourlyRate,
  annualIncome,
  taiwanPR,
  globalPR,
  nominalTaiwanPR,
  hoursPerMonth,
  workforce,
  milestones,
  minHourlyWage,
  queryParamsString,
  onShareText,
  onShareImage,
  isGeneratingImage,
  hasCustomParams = false,
  lang = 'zh-TW',
}: RankHeroBannerProps) {
  const isEn = lang === 'en';
  const t = TRANSLATIONS[lang];
  const locale = t.numberLocale;

  // ─── 預設顯示值（基於里程碑 PR）────────────────────────────────────────
  const defaultAnnualIncome = getSalaryForPR(heroMilestone.pr, taiwanAnchors);
  const defaultMonthlyIncome = Math.round(defaultAnnualIncome / 12);
  const defaultHourlyRate = Math.max(1, Math.round(defaultMonthlyIncome / hoursPerMonth));

  const isCustomMode = Boolean(hasCustomParams);

  const displayPR = isCustomMode ? Number(taiwanPR.toFixed(1)) : heroMilestone.pr;
  const displayHourlyRate = isCustomMode ? Math.round(realHourlyRate) : defaultHourlyRate;
  const displayAnnualIncome = isCustomMode ? Math.round(annualIncome) : defaultAnnualIncome;
  const displayMonthlyIncome = Math.round(displayAnnualIncome / 12);
  const displayMinuteValue = (displayHourlyRate / 60).toFixed(2);
  const displayWageMultiplier = (displayHourlyRate / minHourlyWage).toFixed(2);

  // ─── 全球 PR 顯示值 ───────────────────────────────────────────────────────
  const defaultGlobalPR = Math.min(
    Math.max(calculatePiecewisePR(defaultAnnualIncome, globalAnchors, true), 1.0),
    99.9
  ).toFixed(1);
  const displayGlobalPR = isCustomMode ? globalPR.toFixed(1) : defaultGlobalPR;
  const displayGlobalBeatenPeople = ((Number(displayGlobalPR) / 100) * 80).toFixed(1);
  const workforceText = t.formatWorkforce(workforce);
  const displayTaiwanRank = displayPR === 0
    ? `${workforce.toLocaleString(locale)}${t.zeroRankNote}`
    : getTaiwanRank(displayPR, workforce).toLocaleString(locale);

  // ─── 星等評級 ─────────────────────────────────────────────────────────────
  const starCount = getStarCount(displayPR);

  // ─── 下一個里程碑 ─────────────────────────────────────────────────────────
  const nextMilestone = milestones.find((m) => m.pr > displayPR) || null;
  const nextSalary = nextMilestone
    ? getSalaryForPR(nextMilestone.pr, taiwanAnchors)
    : displayAnnualIncome;
  const nextMonthlyIncome = Math.round(nextSalary / 12);
  const monthlyGap = Math.max(0, nextMonthlyIncome - displayMonthlyIncome);
  const rawHourlyGap = monthlyGap / hoursPerMonth;
  const hourlyGapDisplay =
    rawHourlyGap <= 0
      ? '0'
      : rawHourlyGap < 1
        ? rawHourlyGap.toFixed(2).replace(/\.?0+$/, '')
        : Math.round(rawHourlyGap).toString();

  // ─── 國家適配 ─────────────────────────────────────────────────────────────
  const countryMatches = countrySuitabilityData.tiers as CountryMatch[];
  const heroCountry =
    countryMatches.find(
      (c) => displayHourlyRate >= c.min_hourly_twd && displayHourlyRate < c.max_hourly_twd
    ) || countryMatches[countryMatches.length - 1];

  // ─── 分享：用 Rank 頁目前顯示的數值 ─────────────────────────────────────
  const shareSnapshot: ShareSnapshot = {
    pr: displayPR,
    milestone: heroMilestone,
    realHourlyRate: displayHourlyRate,
    nominalPR: isCustomMode ? nominalTaiwanPR : null,
    country: heroCountry,
  };

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <div className={`${styles.rankHeroBanner} mb-12 space-y-6`}>
      {/* 壹、 階級頭部與身份象徵 (Rank Identity & Header) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-glass pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-3 py-1 text-xs font-bold rounded-full ${styles.milestoneBadge} flex items-center gap-1`}>
            {displayPR === 0 && (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
            <span>{displayPR === 0 ? (isEn ? 'Hidden Easter Egg PR 0.0' : '隱藏彩蛋解鎖 PR 0.0') : (isEn ? `Taiwan Salary Rank PR ${displayPR}` : `全台薪資評定 PR ${displayPR}`)}</span>
          </span>
          <div className="flex items-center gap-0.5 px-2.5 py-1 rounded-md bg-surface-glass border border-border-glass">
            {Array.from({ length: 5 }).map((_, i) => (
              <svg
                key={i}
                className={`w-3.5 h-3.5 ${i < starCount ? 'text-amber-400 fill-amber-400' : 'text-slate-600 fill-slate-700/40'}`}
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-text-main tracking-tight">
            【{heroMilestone.label_en && isEn ? heroMilestone.label_en : heroMilestone.label}】
          </h1>
        </div>
      </div>

      {/* 階級性格金句與配對國家 */}
      <div className="p-4 rounded-xl bg-surface-glass border border-border-glass space-y-3">
        <div>
          <span className={`text-xs font-bold ${styles.themeAccentText} flex items-center gap-1 mb-1`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {isEn ? 'Persona Trait Quote' : '階級特質語錄'}
          </span>
          <p className="text-base text-text-main font-medium leading-relaxed italic">
            「{heroMilestone.desc_en && isEn ? heroMilestone.desc_en : heroMilestone.desc}」
          </p>
        </div>
      </div>

      {/* 貳、 核心財務與時薪數據看板 (Core Financial Metrics) */}
      <div>
        <h3 className="text-xs font-bold text-text-sub mb-3 flex items-center gap-1.5 uppercase tracking-wider">
          <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          {isEn ? 'Financial & Minute Value Metrics' : '核心財務與生命時間價值'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Est. Net Annual Income' : '推估實質年收益'}</span>
            <span className="text-sm font-extrabold text-text-main font-mono">${displayAnnualIncome.toLocaleString(isEn ? 'en-US' : 'zh-TW')}</span>
          </div>
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Est. Net Monthly Income' : '折算實質月收益'}</span>
            <span className="text-sm font-extrabold text-text-main font-mono">${displayMonthlyIncome.toLocaleString(isEn ? 'en-US' : 'zh-TW')}</span>
          </div>
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Est. Real Hourly Rate' : '預估實質時薪'}</span>
            <span className={`text-sm font-black font-mono ${styles.themeAccentText}`}>${displayHourlyRate} / hr</span>
          </div>
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Value per Minute' : '每分鐘生命價值'}</span>
            <span className="text-sm font-extrabold text-text-main font-mono">${displayMinuteValue} / {isEn ? 'min' : '分'}</span>
          </div>
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Minimum Wage Ratio' : '法定最低工薪倍數'}</span>
            <span className="text-sm font-extrabold text-text-main font-mono">{displayWageMultiplier}x {isEn ? '' : '倍'}</span>
          </div>
          <div className="p-3 rounded-xl bg-surface-glass border border-border-glass">
            <span className="text-xs text-text-sub block mb-0.5">{isEn ? 'Standard Monthly Hours' : '常態月工時'}</span>
            <span className="text-sm font-extrabold text-text-main font-mono">{hoursPerMonth} {isEn ? 'hrs' : '小時'}</span>
          </div>
        </div>
      </div>

      {/* 參、 排名與人口比較 Counter (Ranking & Demographics) */}
      <div>
        <h3 className="text-xs font-bold text-text-sub mb-3 flex items-center gap-1.5 uppercase tracking-wider">
          <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          {t.rankSectionTitle(workforceText)}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-glass border border-border-glass">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-text-sub inline-flex items-center gap-1">
                <svg className={`w-3.5 h-3.5 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {isEn ? 'Taiwan Worker Win Rate' : '全台受僱員工勝出率'}
              </span>
              <span className={`text-xs font-bold font-mono ${styles.themeAccentText}`}>PR {displayPR}</span>
            </div>
            <span className="text-sm font-bold text-text-main">
              {t.taiwanRankLine(workforceText)}{' '}
              <span className={`text-base font-black font-mono ${styles.themeAccentText}`}>{isEn ? '#' : ''}{displayTaiwanRank}</span>
              {t.taiwanRankUnit && ` ${t.taiwanRankUnit}`}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-glass border border-border-glass">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-text-sub inline-flex items-center gap-1">
                <svg className="w-3.5 h-3.5 text-text-sub" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 012 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2v1.5a2.5 2.5 0 002.5 2.5h.5a2 2 0 012 2v.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {isEn ? 'Global Population Win Rate' : '全球人口勝出率'}
              </span>
              <span className={`text-xs font-bold font-mono ${styles.globalPrText}`}>PR {displayGlobalPR}</span>
            </div>
            <span className="text-sm font-bold text-text-main">
              {isEn ? (
                <>Outperformed <span className={`text-base font-black font-mono ${styles.globalPrText}`}>{displayGlobalBeatenPeople}B</span> people</>
              ) : (
                <>超越全球約 <span className={`text-base font-black font-mono ${styles.globalPrText}`}>{displayGlobalBeatenPeople} 億</span> 人口</>
              )}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-glass border border-border-glass">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-text-sub inline-flex items-center gap-1">
                <svg className="w-3.5 h-3.5 text-text-sub" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h6m-6 0V11m0 0h6m-6 0v-4m6 4v10" />
                </svg>
                {isEn ? 'DGBAS Official Tier' : '主計總處分位落點'}
              </span>
              <span className="text-xs font-bold font-mono text-text-sub">D1~D9</span>
            </div>
            <span className="text-sm font-bold text-text-main">
              {isEn ? `Official Tier: 【PR ${heroMilestone.pr} Tier】` : `官方薪資層級：【PR ${heroMilestone.pr} 分位階層】`}
            </span>
          </div>
        </div>
      </div>

      {/* 肆、 趣味生活購買力自由度指標 */}
      <RankPurchasingPower displayHourlyRate={displayHourlyRate} isEn={isEn} />

      {/* 伍、 全球生活圈與移居生活品質評估 */}
      <div>
        <h3 className="text-xs font-bold text-text-sub mb-3 flex items-center gap-1.5 uppercase tracking-wider">
          <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 012 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2v1.5a2.5 2.5 0 002.5 2.5h.5a2 2 0 012 2v.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {isEn ? 'Global Lifestyle Compatibility' : '全球生活圈與移居品質適配'}
        </h3>
        <div className="p-4 rounded-xl bg-surface-glass border border-border-glass space-y-4">
          <RankTravelTiers displayHourlyRate={displayHourlyRate} lang={lang} />
          <RankCountryExplorer displayHourlyRate={displayHourlyRate} isEn={isEn} />
        </div>
      </div>

      {/* 陸、 遊戲化天梯升級攻略 (Next Rank Climbing Target) */}
      {nextMilestone && (
        <div>
          <h3 className="text-xs font-bold text-text-sub mb-3 flex items-center gap-1.5 uppercase tracking-wider">
            <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {isEn ? 'Next Rank Climbing Target' : '階級晉升天梯攻略'}
          </h3>
          <div className="p-4 rounded-xl bg-gradient-to-r from-[var(--theme-color)]/10 via-surface-glass to-surface-glass border border-[var(--theme-color)]/30 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-text-sub">{isEn ? 'Next Milestone Target:' : '下一個目標階級：'}</span>
                <span className="text-sm font-extrabold text-text-main">
                  【{nextMilestone.label_en && isEn ? nextMilestone.label_en : nextMilestone.label}】(PR {nextMilestone.pr})
                </span>
              </div>
              <p className="text-xs text-text-sub">
                {isEn ? (
                  <>Monthly gap to upgrade: <span className="font-bold text-text-main font-mono">+${monthlyGap.toLocaleString('en-US')} TWD</span> (or +<span className={`font-bold font-mono ${styles.themeAccentText}`}>+${hourlyGapDisplay}/hr</span>)</>
                ) : (
                  <>距晉升還需：實質月收益提升 <span className="font-bold text-text-main font-mono">+${monthlyGap.toLocaleString('zh-TW')} 元</span>（或實質時薪加 <span className={`font-bold font-mono ${styles.themeAccentText}`}>+${hourlyGapDisplay}/hr</span>）</>
                )}
              </p>
            </div>
            <span className={`text-xs font-bold px-3 py-1.5 rounded-lg ${styles.targetBadge} font-mono`}>
              {isEn ? `Target Monthly Income ~${Math.round(nextMonthlyIncome / 1000)}k` : `晉升目標實質月收益 ~${Math.round(nextMonthlyIncome / 1000)}k`}
            </span>
          </div>
        </div>
      )}

      {/* 柒、 互動行動呼籲與社群傳播 (Action & Social Sharing) */}
      <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border-glass">
        <Link
          href={`/hourly-rate-calculator/${isEn ? 'en/' : ''}?${queryParamsString}`}
          prefetch={false}
          className={`${styles.actionBtn} text-sm flex items-center gap-2`}
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2h6v2H7V4zm6 4H7v2h6V8zm-6 4h6v2H7v-2z" clipRule="evenodd" />
          </svg>
          {isEn ? 'Calculate My Hourly Rate & PR ➔' : '試算我的時薪與 PR ➔'}
        </Link>
        <button
          type="button"
          onClick={() => onShareImage(shareSnapshot)}
          disabled={isGeneratingImage}
          aria-busy={isGeneratingImage}
          className={styles.shareBtn}
        >
          <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {isGeneratingImage ? t.shareImageGenerating : t.shareImageBtn}
        </button>
        <button type="button" onClick={() => onShareText(shareSnapshot)} className={styles.shareBtn}>
          <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          {t.shareCardBtn}
        </button>
      </div>
    </div>
  );
}
