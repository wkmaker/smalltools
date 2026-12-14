'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import ToolLayout from '@/app/components/ToolLayout';
import FaqSection from '@/app/components/FaqSection';
import { useIsMounted } from '@/app/utils/useIsMounted';
import taiwanStatsData from './config/taiwan_statistics.json';
import globalStatsData from './config/global_statistics.json';
import milestoneData from './config/percentile_milestones.json';
import countrySuitabilityData from './config/country_suitability.json';
import styles from './hourly-rate-calculator.module.css';
import RankHeroBanner from './RankHeroBanner';
import HourlyRateInputPanel from './components/HourlyRateInputPanel';
import HourlyRateResultPanel from './components/HourlyRateResultPanel';
import HourlyRateYearComparison from './components/HourlyRateYearComparison';
import HourlyRateDataSources from './components/HourlyRateDataSources';
import {
  Milestone,
  CountryMatch,
  SUPPORTED_YEARS,
  DEFAULT_YEAR,
  DEFAULT_BONUS_MONTHS,
  calculateRealHourlyRate,
  buildYearComparisonRows,
  getSalaryForPR,
  sanitizeBonusMonths,
} from './utils';
import { TRANSLATIONS, FAQ_DATA } from './translations';
import { buildShareContent, type ShareSnapshot } from './shareContent';
import { renderShareCard, shareOrDownloadImage } from './shareCardImage';
import { loadSavedInputs, saveInputs } from './inputStorage';

/** 最新一個官方統計年度（推估年度的提示文字用） */
const LATEST_OFFICIAL_YEAR = Math.max(
  ...SUPPORTED_YEARS.filter(
    (y) => taiwanStatsData.statistics[String(y) as keyof typeof taiwanStatsData.statistics].data_status === 'official'
  )
);
const DEFAULT_MONTHLY_HOURS =
  taiwanStatsData.statistics[String(DEFAULT_YEAR) as keyof typeof taiwanStatsData.statistics].default_working_hours
    .hours_per_month;

interface HourlyRateCalculatorClientProps {
  initialSlug?: string;
  initialPr?: number;
  lang?: 'zh-TW' | 'en';
}

export default function HourlyRateCalculatorClient({ initialSlug, initialPr, lang = 'zh-TW' }: HourlyRateCalculatorClientProps) {
  const isEn = lang === 'en';
  const t = TRANSLATIONS[lang];
  // ─── 主題色初始化 ─────────────────────────────────────────────────────────
  const mounted = useIsMounted();

  useEffect(() => {
    document.documentElement.style.setProperty('--theme-color', '#00f5a0');
    document.documentElement.style.setProperty('--accent-glow', 'rgba(0, 245, 160, 0.6)');
  }, []);

  // 用 ref 追蹤 toast timer ID，在 unmount 時清除防止記憶體洩漏
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── States ───────────────────────────────────────────────────────────────
  const [selectedYear, setSelectedYear] = useState<number>(DEFAULT_YEAR);
  const [calcMode, setCalcMode] = useState<'monthly' | 'project'>('monthly');

  // Monthly State
  const [monthlySalary, setMonthlySalary] = useState<number | ''>(50000);
  const [monthlyHours, setMonthlyHours] = useState<number | ''>(DEFAULT_MONTHLY_HOURS);
  const [overtimeHours, setOvertimeHours] = useState<number | ''>(0);
  const [commuteHours, setCommuteHours] = useState<number | ''>(11);
  const [monthlyExpenses, setMonthlyExpenses] = useState<number | ''>(1200);
  const [bonusMonths, setBonusMonths] = useState<number | ''>(DEFAULT_BONUS_MONTHS);

  // Project State
  const [projectFee, setProjectFee] = useState<number | ''>(60000);
  const [projectHours, setProjectHours] = useState<number | ''>(100);
  const [extraHours, setExtraHours] = useState<number | ''>(20);
  const [projectExpenses, setProjectExpenses] = useState<number | ''>(3000);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  // 記錄是否完成 URL Hydration 讀取
  const isHydratedRef = useRef(false);
  const [hasCustomParams, setHasCustomParams] = useState(false);

  // ─── Hydrate from URL query parameters ───────────────────────────────────
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const qYear = searchParams.get('year');
    const qMode = searchParams.get('mode');
    const qSalary = searchParams.get('salary');
    const qWorkHours = searchParams.get('workHours');
    const qOvertime = searchParams.get('overtime');
    const qCommute = searchParams.get('commute');
    const qExpenses = searchParams.get('expenses');
    const qPr = searchParams.get('pr');
    const qRate = searchParams.get('rate');
    const qBonus = searchParams.get('bonus');

    const hasUrlInputs = qSalary !== null || qWorkHours !== null || qPr !== null || qRate !== null;
    if (hasUrlInputs) {
      setHasCustomParams(true);
    }

    // 年終月數：網址有帶就用；舊版分享連結沒有 bonus 參數時視為 0，讓連結重現當時的數字
    if (qBonus !== null) {
      setBonusMonths(sanitizeBonusMonths(qBonus));
    } else if (hasUrlInputs) {
      setBonusMonths(0);
    }

    // 主計算器頁沒有網址參數時，還原上次輸入（Rank 頁維持里程碑預設值）
    const isRankPage = Boolean(initialSlug) || initialPr !== undefined;
    if (!hasUrlInputs && !isRankPage) {
      const saved = loadSavedInputs();
      if (saved) {
        if (saved.year !== undefined) setSelectedYear(saved.year);
        if (saved.mode) setCalcMode(saved.mode);
        if (saved.monthlySalary !== undefined) setMonthlySalary(saved.monthlySalary);
        if (saved.monthlyHours !== undefined) setMonthlyHours(saved.monthlyHours);
        if (saved.overtimeHours !== undefined) setOvertimeHours(saved.overtimeHours);
        if (saved.commuteHours !== undefined) setCommuteHours(saved.commuteHours);
        if (saved.monthlyExpenses !== undefined) setMonthlyExpenses(saved.monthlyExpenses);
        if (saved.bonusMonths !== undefined) setBonusMonths(saved.bonusMonths);
        if (saved.projectFee !== undefined) setProjectFee(saved.projectFee);
        if (saved.projectHours !== undefined) setProjectHours(saved.projectHours);
        if (saved.extraHours !== undefined) setExtraHours(saved.extraHours);
        if (saved.projectExpenses !== undefined) setProjectExpenses(saved.projectExpenses);
      }
    }

    if (qYear && (SUPPORTED_YEARS as readonly number[]).includes(Number(qYear))) {
      setSelectedYear(parseInt(qYear, 10));
    }
    if (qMode === 'monthly' || qMode === 'project') {
      setCalcMode(qMode as 'monthly' | 'project');
    }

    const currentMode = qMode === 'project' ? 'project' : 'monthly';

    if (qSalary !== null && !isNaN(Number(qSalary))) {
      if (currentMode === 'project') {
        setProjectFee(Number(qSalary));
      } else {
        setMonthlySalary(Number(qSalary));
      }
    } else if (initialSlug || initialPr !== undefined) {
      const matchedInit = milestoneData.find(
        (m) => m.id === initialSlug || m.slug === initialSlug || m.pr === initialPr
      );
      if (matchedInit) {
        const currentYearStat = taiwanStatsData.statistics[String(DEFAULT_YEAR) as keyof typeof taiwanStatsData.statistics];
        const estAnnual = getSalaryForPR(matchedInit.pr, currentYearStat.official_percentiles);
        // 分位數年薪已含年終，平均攤成 12 個月時年終月數要歸零，避免重複計算
        setMonthlySalary(Math.round(estAnnual / 12));
        setBonusMonths(0);
      }
    }
    if (qWorkHours !== null && !isNaN(Number(qWorkHours))) {
      if (currentMode === 'project') {
        setProjectHours(Number(qWorkHours));
      } else {
        setMonthlyHours(Number(qWorkHours));
      }
    }
    if (qOvertime !== null && !isNaN(Number(qOvertime))) {
      setOvertimeHours(Number(qOvertime));
    }
    if (qCommute !== null && !isNaN(Number(qCommute))) {
      setCommuteHours(Number(qCommute));
    }
    if (qExpenses !== null && !isNaN(Number(qExpenses))) {
      if (currentMode === 'project') {
        setProjectExpenses(Number(qExpenses));
      } else {
        setMonthlyExpenses(Number(qExpenses));
      }
    }

    // 延遲一微微秒設定 hydration 標記，確保 React 完成首次 state 更新渲染後才允許 replaceState
    setTimeout(() => {
      isHydratedRef.current = true;
    }, 50);
  }, [initialSlug, initialPr]);

  // ─── 靜態資料衍生值 ───────────────────────────────────────────────────────
  const yearKey = String(selectedYear) as keyof typeof taiwanStatsData.statistics;
  const currentTaiwanStat =
    taiwanStatsData.statistics[yearKey] ||
    taiwanStatsData.statistics[String(DEFAULT_YEAR) as keyof typeof taiwanStatsData.statistics];
  const minHourlyWage = currentTaiwanStat.minimum_wage.hourly;
  const milestones: Milestone[] = milestoneData;
  const taiwanAnchors = currentTaiwanStat.official_percentiles;
  const globalAnchors = globalStatsData.official_percentiles;
  const countryMatches: CountryMatch[] = countrySuitabilityData.tiers;

  // 真實時薪主計算（純函數引擎，見 ./utils.ts）；useMemo 僅為避免每次 render 重跑
  const {
    totalHours,
    netIncome,
    realHourlyRate,
    annualIncome,
    taiwanPR,
    globalPR,
    nominalAnnualIncome,
    nominalTaiwanPR,
  } = useMemo(
    () =>
      calculateRealHourlyRate({
        calcMode,
        monthlySalary: monthlySalary === '' ? 0 : monthlySalary,
        monthlyHours: monthlyHours === '' ? 0 : monthlyHours,
        overtimeHours: overtimeHours === '' ? 0 : overtimeHours,
        commuteHours: commuteHours === '' ? 0 : commuteHours,
        monthlyExpenses: monthlyExpenses === '' ? 0 : monthlyExpenses,
        bonusMonths: bonusMonths === '' ? 0 : bonusMonths,
        projectFee: projectFee === '' ? 0 : projectFee,
        projectHours: projectHours === '' ? 0 : projectHours,
        extraHours: extraHours === '' ? 0 : extraHours,
        projectExpenses: projectExpenses === '' ? 0 : projectExpenses,
        hoursPerYear: currentTaiwanStat.default_working_hours.hours_per_year,
        taiwanAnchors,
        globalAnchors,
      }),
    [
      calcMode, monthlySalary, monthlyHours, overtimeHours, commuteHours, monthlyExpenses, bonusMonths,
      projectFee, projectHours, extraHours, projectExpenses,
      currentTaiwanStat, taiwanAnchors, globalAnchors,
    ],
  );
  const isEstimatedYear = currentTaiwanStat.data_status !== 'official';
  const workforce = taiwanStatsData.workforce_population;

  // ─── 跨年度對照表資料 ─────────────────────────────────────────────────────
  const yearComparisonRows = useMemo(
    () =>
      buildYearComparisonRows({
        realHourlyRate,
        selectedYear,
        statisticsByYear: taiwanStatsData.statistics,
      }),
    [realHourlyRate, selectedYear],
  );

  // ─── 合法性判斷 ───────────────────────────────────────────────────────────
  const isLegal = realHourlyRate >= minHourlyWage;
  const diffPercent = minHourlyWage > 0
    ? Math.abs(((realHourlyRate - minHourlyWage) / minHourlyWage) * 100)
    : 0;

  // ─── 已達成的最高 PR 里程碑 ───────────────────────────────────────────────
  let matchedMilestone = milestones[0];
  if (realHourlyRate <= 0) {
    matchedMilestone = milestones.find((m) => m.pr === 0) || milestones[0];
  } else {
    for (const m of milestones) {
      if (m.pr <= taiwanPR && m.pr > 0) {
        matchedMilestone = m;
      } else if (m.pr > taiwanPR) {
        break;
      }
    }
  }

  // ─── Hero Milestone（Rank 靜態頁面）────────────────────────────────────
  const heroMilestone = (initialSlug || initialPr !== undefined)
    ? milestones.find((m) => m.id === initialSlug || m.slug === initialSlug || m.pr === initialPr)
    : null;

  // ─── 最適移居國家 ─────────────────────────────────────────────────────────
  let matchedCountry = countryMatches.find(
    (c) => realHourlyRate >= c.min_hourly_twd && realHourlyRate < c.max_hourly_twd
  );
  if (!matchedCountry) {
    matchedCountry = countryMatches[countryMatches.length - 1];
  }

  // queryParamsString 改為 useMemo，消除重複計算
  const queryParamsString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('year', String(selectedYear));
    params.set('mode', calcMode);
    params.set('pr', taiwanPR.toFixed(1));
    params.set('gpr', globalPR.toFixed(1));
    params.set('rate', Math.round(realHourlyRate).toString());

    if (calcMode === 'monthly') {
      if (monthlySalary !== '') params.set('salary', String(monthlySalary));
      if (monthlyHours !== '') params.set('workHours', String(monthlyHours));
      if (overtimeHours !== '') params.set('overtime', String(overtimeHours));
      if (commuteHours !== '') params.set('commute', String(commuteHours));
      if (monthlyExpenses !== '') params.set('expenses', String(monthlyExpenses));
      params.set('bonus', String(bonusMonths === '' ? 0 : bonusMonths));
    } else {
      if (projectFee !== '') params.set('salary', String(projectFee));
      if (projectHours !== '') params.set('workHours', String(projectHours));
      if (extraHours !== '') params.set('extra', String(extraHours));
      if (projectExpenses !== '') params.set('expenses', String(projectExpenses));
    }

    return params.toString();
  }, [
    selectedYear, calcMode,
    monthlySalary, monthlyHours, overtimeHours, commuteHours, monthlyExpenses, bonusMonths,
    projectFee, projectHours, extraHours, projectExpenses,
    taiwanPR, globalPR, realHourlyRate,
  ]);

  // URL sync 使用 isHydratedRef.current，防止初始載入時誤蓋 URL
  useEffect(() => {
    if (!isHydratedRef.current) return;
    window.history.replaceState(null, '', `${window.location.pathname}?${queryParamsString}`);
  }, [queryParamsString]);

  // 主計算器頁的輸入存進 localStorage，下次打開自動還原（Rank 頁不存，避免蓋掉使用者自己的數字）
  const isRankPage = Boolean(initialSlug) || initialPr !== undefined;
  useEffect(() => {
    if (!isHydratedRef.current || isRankPage) return;
    saveInputs({
      year: selectedYear,
      mode: calcMode,
      monthlySalary, monthlyHours, overtimeHours, commuteHours, monthlyExpenses, bonusMonths,
      projectFee, projectHours, extraHours, projectExpenses,
    });
  }, [
    isRankPage, selectedYear, calcMode,
    monthlySalary, monthlyHours, overtimeHours, commuteHours, monthlyExpenses, bonusMonths,
    projectFee, projectHours, extraHours, projectExpenses,
  ]);

  // 計算器表單僅在非 Rank 頁面展示（Rank 卡片頁保持乾淨純淨，點擊下方「試算我的時薪與 PR」即可跳轉試算）
  const shouldShowCalculator = !heroMilestone;

  // ─── 分享處理器 ───────────────────────────────────────────────────────────
  // 預設分享內容取自主計算器目前的結果；Rank 頁會傳入自己顯示中的數值
  const defaultSnapshot: ShareSnapshot = {
    pr: taiwanPR,
    milestone: matchedMilestone,
    realHourlyRate,
    nominalPR: nominalTaiwanPR,
    country: matchedCountry,
  };

  const getShareContent = (snapshot?: ShareSnapshot) =>
    buildShareContent(snapshot ?? defaultSnapshot, {
      t,
      isEn,
      workforce,
      year: selectedYear,
      isEstimated: isEstimatedYear,
      origin: window.location.origin,
      queryParamsString,
    });

  const handleShare = async (snapshot?: ShareSnapshot) => {
    const content = getShareContent(snapshot);

    // 行動裝置使用原生 Share Sheet，桌機直接複製剪貼簿
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile && navigator.share) {
      try {
        await navigator.share({ title: content.title, text: content.text, url: content.url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.warn('[hourly-rate] 系統分享失敗，改為複製文字', err);
      }
    }

    try {
      await navigator.clipboard.writeText(content.text);
      showToast(t.toastCopied);
    } catch (err) {
      console.warn('[hourly-rate] 複製分享文字失敗', err);
      showToast(t.toastCopyFailed);
    }
  };

  const handleShareImage = async (snapshot?: ShareSnapshot) => {
    if (isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const content = getShareContent(snapshot);
      const blob = await renderShareCard(content.card);
      const result = await shareOrDownloadImage(blob, content.filename, content.title);
      if (result === 'downloaded') showToast(t.toastImageSaved);
    } catch (err) {
      console.error('[hourly-rate] 產生限動圖失敗', err);
      showToast(t.toastImageFailed);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <ToolLayout
      title={t.pageTitle}
      subtitle="REAL HOURLY RATE CALCULATOR"
      description={t.pageDescription}
      accentColor="#00f5a0"
      accentGlow="rgba(0, 245, 160, 0.6)"
      backHref={heroMilestone ? `/hourly-rate-calculator/${t.urlLangPrefix}?${queryParamsString}` : undefined}
      backText={heroMilestone ? t.backToCalculator : undefined}
      backTitle={heroMilestone ? t.backToCalculatorHome : undefined}
    >
      <div className={styles.container}>
        {/* Rank 專屬頁 Hero Banner */}
        {heroMilestone && (
          <RankHeroBanner
            heroMilestone={heroMilestone}
            mounted={mounted}
            taiwanAnchors={taiwanAnchors}
            globalAnchors={globalAnchors}
            realHourlyRate={realHourlyRate}
            annualIncome={annualIncome}
            taiwanPR={taiwanPR}
            globalPR={globalPR}
            nominalTaiwanPR={nominalTaiwanPR}
            hoursPerMonth={currentTaiwanStat.default_working_hours.hours_per_month}
            workforce={workforce}
            milestones={milestones}
            minHourlyWage={minHourlyWage}
            queryParamsString={queryParamsString}
            onShareText={handleShare}
            onShareImage={handleShareImage}
            isGeneratingImage={isGeneratingImage}
            hasCustomParams={hasCustomParams}
            lang={lang}
          />
        )}

        {/* Header Intro Banner (僅在主計算器頁面顯示) */}
        {!heroMilestone && (
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-text-main mb-3 tracking-tight">
              {isEn ? (
                <>Unveil Your Real Hourly Rate & Unlock <span className={styles.themeAccentText}>Global Spheres & PR Ranking</span></>
              ) : (
                <>揭開實質時薪的面紗，解鎖 <span className={styles.themeAccentText}>全球生活圈與 PR 排行</span></>
              )}
            </h1>
            <p className="text-base text-text-sub max-w-2xl mx-auto">
              {t.heroSubtitle}
            </p>
          </div>
        )}

        {/* Main Grid: Left Controls, Right Results */}
        {shouldShowCalculator && (
          <div id="calculator-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
            <HourlyRateInputPanel
              t={t}
              selectedYear={selectedYear}
              onSelectedYearChange={setSelectedYear}
              calcMode={calcMode}
              onCalcModeChange={setCalcMode}
              monthlySalary={monthlySalary}
              onMonthlySalaryChange={setMonthlySalary}
              monthlyHours={monthlyHours}
              onMonthlyHoursChange={setMonthlyHours}
              overtimeHours={overtimeHours}
              onOvertimeHoursChange={setOvertimeHours}
              commuteHours={commuteHours}
              onCommuteHoursChange={setCommuteHours}
              monthlyExpenses={monthlyExpenses}
              onMonthlyExpensesChange={setMonthlyExpenses}
              bonusMonths={bonusMonths}
              onBonusMonthsChange={setBonusMonths}
              projectFee={projectFee}
              onProjectFeeChange={setProjectFee}
              projectHours={projectHours}
              onProjectHoursChange={setProjectHours}
              extraHours={extraHours}
              onExtraHoursChange={setExtraHours}
              projectExpenses={projectExpenses}
              onProjectExpensesChange={setProjectExpenses}
            />

            <HourlyRateResultPanel
              t={t}
              isEn={isEn}
              realHourlyRate={realHourlyRate}
              totalHours={totalHours}
              netIncome={netIncome}
              isLegal={isLegal}
              diffPercent={diffPercent}
              taiwanPR={taiwanPR}
              globalPR={globalPR}
              nominalTaiwanPR={nominalTaiwanPR}
              nominalAnnualIncome={nominalAnnualIncome}
              selectedYear={selectedYear}
              isEstimatedYear={isEstimatedYear}
              latestOfficialYear={LATEST_OFFICIAL_YEAR}
              taiwanAnchors={taiwanAnchors}
              matchedCountry={matchedCountry}
              matchedMilestone={matchedMilestone}
              queryParamsString={queryParamsString}
              onShare={() => handleShare()}
              onShareImage={() => handleShareImage()}
              isGeneratingImage={isGeneratingImage}
            />
          </div>
        )}

        {/* 歷年基準與跨年度 PR 差距對照表 */}
        {shouldShowCalculator && (
          <HourlyRateYearComparison
            t={t}
            rows={yearComparisonRows}
            selectedYear={selectedYear}
            realHourlyRate={realHourlyRate}
            onSelectYear={setSelectedYear}
          />
        )}

        {/* 參考數據來源 */}
        <HourlyRateDataSources t={t} isEn={isEn} />
      </div>

      {/* 常見問題 FAQ 區塊 */}
      <div className="mt-8">
        <FaqSection
          title={FAQ_DATA[lang].title}
          subtitle={FAQ_DATA[lang].subtitle}
          items={FAQ_DATA[lang].items}
          accentColor="#00f5a0"
        />
      </div>

      {/* Toast Notification */}
      {mounted && toastMessage && createPortal(
        <div className={styles.toast}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" className="flex-shrink-0">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
          </svg>
          <span>{toastMessage}</span>
        </div>,
        document.body
      )}
    </ToolLayout>
  );
}
