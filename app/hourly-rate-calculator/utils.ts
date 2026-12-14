// app/hourly-rate-calculator/utils.ts
// 共用型別定義、純函式與常數 — 供 HourlyRateCalculatorClient 與 RankHeroBanner 共同引用

import { D } from '../utils/decimal.ts';

/** 全台/全球 PR 排行的分位點錨定資料結構 */
export interface PercentileAnchor {
  pr: number;
  annual_salary?: number;
  annual_salary_twd?: number;
  label?: string;
}

/** 打工人 PR 里程碑資料結構 */
export interface Milestone {
  pr: number;
  id: string;
  slug: string;
  label: string;
  label_en?: string;
  desc: string;
  desc_en?: string;
}

/** 國家生活圈適配資料結構 */
export interface CountryMatch {
  id: string;
  name: string;
  name_en?: string;
  flag: string;
  countries: string[];
  countries_en?: string[];
  min_hourly_twd: number;
  max_hourly_twd: number;
  tag: string;
  tag_en?: string;
  description: string;
  description_en?: string;
  travel_difficulty?: string;
  local_avg_hourly_twd?: number;
  travel_badge?: string;
}

/**
 * 支援的統計年份清單（降冪排列，與 taiwan_statistics.json 鍵值對應）
 * 年份驗證與 <select> 選單共用此單一資料源，防止兩處各自 hardcoded 導致不同步。
 */
export const SUPPORTED_YEARS = [2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020] as const;
export type SupportedYear = (typeof SUPPORTED_YEARS)[number];
export const DEFAULT_YEAR: SupportedYear = 2027;

export type YearDataStatus = 'official' | 'estimated';

export interface TaiwanYearStatistic {
  year: number;
  data_status?: string;
  minimum_wage: { hourly: number; monthly: number };
  default_working_hours: { hours_per_month: number; hours_per_year: number };
  official_percentiles: PercentileAnchor[];
}

export interface YearComparisonRow {
  year: SupportedYear;
  dataStatus: YearDataStatus;
  minHourlyWage: number;
  minHourlyDelta: number | null;
  minHourlyDeltaPct: number | null;
  minMonthlyWage: number;
  minMonthlyDelta: number | null;
  medianAnnualSalary: number;
  medianDeltaPct: number | null;
  d1AnnualSalary: number;
  d9AnnualSalary: number;
  taiwanPR: number;
  prDiffFromSelected: number;
  vsMinWagePct: number;
  isLegal: boolean;
}

/**
 * 取得指定分位點（如 PR 10 / 50 / 90）的年薪數值
 */
export function getAnchorSalary(anchors: PercentileAnchor[], targetPr: number): number {
  const found = anchors.find((a) => a.pr === targetPr);
  return found?.annual_salary ?? 0;
}

/**
 * 建立 2020–2027 跨年度基準與個人真實時薪 PR 差距對照表。
 * 以使用者當前的真實時薪與年化淨收，同時對照歷年法定最低工資與全台薪資分位數，
 * 讓使用者直觀感受「同樣薪水放在不同年份」的 PR 位階與購買力差距。
 */
export function buildYearComparisonRows(params: {
  realHourlyRate: number;
  selectedYear: number;
  statisticsByYear: Record<string, TaiwanYearStatistic>;
}): YearComparisonRow[] {
  const { realHourlyRate, selectedYear, statisticsByYear } = params;
  const clampPR = (v: number) => Math.min(Math.max(v, 1.0), 99.9);

  const selectedStat =
    statisticsByYear[String(selectedYear)] ?? statisticsByYear[String(DEFAULT_YEAR)];
  const selectedAnnual = D(realHourlyRate)
    .times(selectedStat.default_working_hours.hours_per_year)
    .toNumber();
  const selectedPR =
    realHourlyRate <= 0
      ? 0.0
      : clampPR(calculatePiecewisePR(selectedAnnual, selectedStat.official_percentiles, false));

  return SUPPORTED_YEARS.map((year) => {
    const stat = statisticsByYear[String(year)];
    const prevStat = statisticsByYear[String(year - 1)];

    const minHourlyWage = stat.minimum_wage.hourly;
    const minMonthlyWage = stat.minimum_wage.monthly;
    const medianAnnualSalary = getAnchorSalary(stat.official_percentiles, 50);
    const d1AnnualSalary = getAnchorSalary(stat.official_percentiles, 10);
    const d9AnnualSalary = getAnchorSalary(stat.official_percentiles, 90);

    const minHourlyDelta = prevStat ? minHourlyWage - prevStat.minimum_wage.hourly : null;
    const minHourlyDeltaPct =
      prevStat && prevStat.minimum_wage.hourly > 0
        ? D(minHourlyWage)
            .minus(prevStat.minimum_wage.hourly)
            .div(prevStat.minimum_wage.hourly)
            .times(100)
            .toNumber()
        : null;
    const minMonthlyDelta = prevStat ? minMonthlyWage - prevStat.minimum_wage.monthly : null;

    const prevMedian = prevStat ? getAnchorSalary(prevStat.official_percentiles, 50) : 0;
    const medianDeltaPct =
      prevMedian > 0
        ? D(medianAnnualSalary).minus(prevMedian).div(prevMedian).times(100).toNumber()
        : null;

    const annualIncome = D(realHourlyRate)
      .times(stat.default_working_hours.hours_per_year)
      .toNumber();
    const taiwanPR =
      realHourlyRate <= 0
        ? 0.0
        : clampPR(calculatePiecewisePR(annualIncome, stat.official_percentiles, false));

    const prDiffFromSelected =
      realHourlyRate <= 0 ? 0 : D(taiwanPR).minus(selectedPR).toNumber();
    const vsMinWagePct =
      minHourlyWage > 0
        ? D(realHourlyRate).minus(minHourlyWage).div(minHourlyWage).times(100).toNumber()
        : 0;

    return {
      year,
      dataStatus: stat.data_status === 'official' ? 'official' : 'estimated',
      minHourlyWage,
      minHourlyDelta,
      minHourlyDeltaPct,
      minMonthlyWage,
      minMonthlyDelta,
      medianAnnualSalary,
      medianDeltaPct,
      d1AnnualSalary,
      d9AnnualSalary,
      taiwanPR,
      prDiffFromSelected,
      vsMinWagePct,
      isLegal: realHourlyRate >= minHourlyWage,
    };
  });
}

/**
 * 格式化 PR 值為 URL 安全的路徑代碼
 * @example formatPrCode(5)  → 'pr05'
 * @example formatPrCode(50) → 'pr50'
 */
export function formatPrCode(pr: number): string {
  return `pr${String(pr).padStart(2, '0')}`;
}

/**
 * 分段線性插值 — 計算年薪對應的百分位 PR 值
 * @param annualSalary 年薪（台幣或 USD）
 * @param anchors      分位點錨定陣列
 * @param isGlobal     若為全球模式，使用 annual_salary_twd 欄位
 */
export function calculatePiecewisePR(
  annualSalary: number,
  anchors: PercentileAnchor[],
  isGlobal = false
): number {
  if (!anchors || anchors.length === 0) return 1.0;

  const sorted = [...anchors].sort((a, b) => {
    const valA = isGlobal ? (a.annual_salary_twd || 0) : (a.annual_salary || 0);
    const valB = isGlobal ? (b.annual_salary_twd || 0) : (b.annual_salary || 0);
    return valA - valB;
  });

  const getSalary = (item: PercentileAnchor) =>
    isGlobal ? item.annual_salary_twd || 0 : item.annual_salary || 0;

  const minAnchor = sorted[0];
  const maxAnchor = sorted[sorted.length - 1];
  const minSal = getSalary(minAnchor);
  const maxSal = getSalary(maxAnchor);

  if (annualSalary <= minSal) {
    const ratio = minSal > 0 ? annualSalary / minSal : 0;
    return Math.max(1.0, ratio * minAnchor.pr);
  }

  if (annualSalary >= maxSal) {
    const excess = annualSalary - maxSal;
    const extraPR = Math.min(0.9, (excess / 1_000_000) * 0.3);
    return Math.min(99.9, maxAnchor.pr + extraPR);
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const p1 = sorted[i];
    const p2 = sorted[i + 1];
    const s1 = getSalary(p1);
    const s2 = getSalary(p2);
    if (annualSalary >= s1 && annualSalary <= s2) {
      const fraction = (annualSalary - s1) / (s2 - s1);
      return p1.pr + fraction * (p2.pr - p1.pr);
    }
  }

  return 50.0;
}

/**
 * 根據目標 PR 反推估算年薪（台灣分位點錨定）
 * @param targetPR 目標百分位
 * @param anchors  分位點錨定陣列（台灣）
 */
export function getSalaryForPR(targetPR: number, anchors: PercentileAnchor[]): number {
  if (!anchors || anchors.length === 0) return 568_000;

  const sorted = [...anchors].sort((a, b) => (a.annual_salary || 0) - (b.annual_salary || 0));

  if (targetPR <= sorted[0].pr) return sorted[0].annual_salary || 320_000;
  if (targetPR >= sorted[sorted.length - 1].pr) {
    return sorted[sorted.length - 1].annual_salary || 2_850_000;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const p1 = sorted[i];
    const p2 = sorted[i + 1];
    const s1 = p1.annual_salary || 0;
    const s2 = p2.annual_salary || 0;
    if (targetPR >= p1.pr && targetPR <= p2.pr) {
      const frac = (targetPR - p1.pr) / (p2.pr - p1.pr);
      return Math.round(s1 + frac * (s2 - s1));
    }
  }

  return 568_000;
}

/**
 * 根據使用者輸入的時薪與國家適配資料，計算旅遊難易度與當地薪資位階洞察
 */
export function getTravelAndLocalRankInsights(
  displayHourlyRate: number,
  match: CountryMatch
) {
  const travelDifficulty = match.travel_difficulty || '一般';
  const localAvgHourly = match.local_avg_hourly_twd || 100;

  // 計算使用者時薪相當於該區域/國家平均薪資的倍數
  const wageRatio = Number((displayHourlyRate / localAvgHourly).toFixed(1));

  // 估算當地位階 (Estimated Local Percentile / PR)
  let estimatedLocalPR: number;
  if (wageRatio <= 0.5) {
    estimatedLocalPR = Math.max(5, Math.round(wageRatio * 40));
  } else if (wageRatio <= 1.0) {
    estimatedLocalPR = Math.round(20 + (wageRatio - 0.5) * 60);
  } else if (wageRatio <= 2.0) {
    estimatedLocalPR = Math.min(92, Math.round(50 + (wageRatio - 1.0) * 35));
  } else if (wageRatio <= 4.0) {
    estimatedLocalPR = Math.min(98, Math.round(85 + (wageRatio - 2.0) * 6.5));
  } else {
    estimatedLocalPR = 99;
  }

  return {
    travelDifficulty,
    localAvgHourly,
    wageRatio,
    estimatedLocalPR,
  };
}

export interface TravelTier {
  difficulty: '簡單' | '一般' | '困難';
  title: string;
  badgeStyle: string;
  destinations: string[];
  description: string;
}

import countrySuitabilityData from './config/country_suitability.json' with { type: 'json' };

/**
 * 根據使用者時薪，動態劃分旅遊「簡單」、「一般」、「困難」三個地點與體驗說明
 * 數據讀取自 config/country_suitability.json，並支援多語言切換
 */
export function getTravelTiers(
  displayHourlyRate: number,
  lang: 'zh-TW' | 'en' = 'zh-TW'
): {
  easy: TravelTier;
  medium: TravelTier;
  hard: TravelTier;
} {
  const rules = countrySuitabilityData.travel_tier_rules;
  let ruleKey: 'zero_rate' | 'standard' | 'mid_tier' | 'top_tier' = 'standard';

  if (displayHourlyRate <= 0) {
    ruleKey = 'zero_rate';
  } else if (displayHourlyRate >= 1000) {
    ruleKey = 'top_tier';
  } else if (displayHourlyRate >= 450) {
    ruleKey = 'mid_tier';
  }

  const selectedRule = rules[ruleKey];

  if (lang === 'en') {
    const enRules = {
      zero_rate: {
        easy: {
          destinations: ['Cozy Living Room', 'Comfortable Bed', 'Nearby Park Walk'],
          description: '0 TWD expenses! Lying in bed dreaming is the ultimate high-CP luxury.',
        },
        medium: {
          destinations: ['Convenience Store AC', "Friend's Place (Free Water)"],
          description: 'Without spending a cent, enjoy free AC and local hospitality.',
        },
        hard: {
          destinations: ['Outside World', 'Anyplace Requiring Wallet'],
          description: 'Stepping outside and paying is hard level. Staying in bed is recommended!',
        },
      },
      standard: {
        easy: {
          destinations: ['Thailand (Chiang Mai/Bangkok)', 'Vietnam (Ho Chi Minh/Hanoi)', 'Indonesia (Bali)', 'Philippines (Cebu)'],
          description: 'Expenses 40~50% lower than Taiwan; enjoy Thai tea, dining out, and SPA massages without stress!',
        },
        medium: {
          destinations: ['Japan (Kansai/Fukuoka/Tokyo)', 'South Korea (Seoul/Busan)', 'Czechia (Prague)', 'Poland (Warsaw)'],
          description: 'Living costs close to Taiwan; enjoy Yakiniku izakayas and European ancient cities!',
        },
        hard: {
          destinations: ['Switzerland (Zurich/Geneva)', 'USA (New York/Silicon Valley)', 'UK (London)', 'Singapore (Central)'],
          description: 'Higher dining and housing costs; budget carefully.',
        },
      },
      mid_tier: {
        easy: {
          destinations: ['Thailand (Chiang Mai/Bangkok)', 'Vietnam (Ho Chi Minh)', 'Mexico (Mexico City)'],
          description: 'Stay in pool apartments, enjoy local dining and massages comfortably!',
        },
        medium: {
          destinations: ['Japan (Kansai/Fukuoka)', 'South Korea (Busan/Seoul)', 'Hungary (Budapest)'],
          description: 'Favorable Yen rate and romantic Eastern European ancient capitals.',
        },
        hard: {
          destinations: ['Germany (Berlin/Munich)', 'Sweden (Stockholm)', 'USA (New York/California)'],
          description: 'High price levels and rents; plan travel budget carefully.',
        },
      },
      top_tier: {
        easy: {
          destinations: ['Thailand (Bangkok First Class)', 'Vietnam (Luxury Beach Resort)', 'Malaysia (KL Prime District)'],
          description: 'Unbeatable purchasing power upgrade! Star hotels, infinity pools, and fine dining.',
        },
        medium: {
          destinations: ['Tokyo Downtown (Minato/Shinjuku)', 'Spain (Barcelona)', 'Italy (Rome/Milan)'],
          description: 'Traverse Japan, Korea, and Mediterranean coasts freely; enjoy rich coffee and European culture.',
        },
        hard: {
          destinations: ['Switzerland (Alps First Class)', 'USA (Silicon Valley / Manhattan Luxury)', 'Singapore Financial Hub'],
          description: 'Conquer high-cost paradises with high income, enjoying top prestige quality.',
        },
      },
    };

    const selectedEnRule = enRules[ruleKey];
    return {
      easy: {
        difficulty: '簡單',
        title: 'Easy (Low Stress)',
        badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
        destinations: selectedEnRule.easy.destinations,
        description: selectedEnRule.easy.description,
      },
      medium: {
        difficulty: '一般',
        title: 'Moderate (Budget Travel)',
        badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
        destinations: selectedEnRule.medium.destinations,
        description: selectedEnRule.medium.description,
      },
      hard: {
        difficulty: '困難',
        title: 'Challenging (Calculated Travel)',
        badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
        destinations: selectedEnRule.hard.destinations,
        description: selectedEnRule.hard.description,
      },
    };
  }

  return {
    easy: {
      difficulty: '簡單',
      title: '簡單 (輕鬆無壓力)',
      badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
      destinations: selectedRule.easy.destinations,
      description: selectedRule.easy.description,
    },
    medium: {
      difficulty: '一般',
      title: '一般 (小資愜意行)',
      badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
      destinations: selectedRule.medium.destinations,
      description: selectedRule.medium.description,
    },
    hard: {
      difficulty: '困難',
      title: '困難 (預算精算行)',
      badgeStyle: 'text-text-main bg-surface-glass border border-border-glass font-bold',
      destinations: selectedRule.hard.destinations,
      description: selectedRule.hard.description,
    },
  };
}

// ─── 真實生命時薪主計算 ────────────────────────────────────────────────────

export type CalcMode = 'monthly' | 'project';

export interface RealHourlyRateInput {
  calcMode: CalcMode;
  /** 月薪制：月薪 / 月工時 / 無酬加班時數 / 通勤時數 / 每月額外開銷 */
  monthlySalary: number;
  monthlyHours: number;
  overtimeHours: number;
  commuteHours: number;
  monthlyExpenses: number;
  /** 月薪制：年終與各項獎金（月數），與主計總處「全年總薪資」口徑對齊 */
  bonusMonths?: number;
  /** 專案制：專案報酬 / 投入工時 / 額外工時 / 專案開銷 */
  projectFee: number;
  projectHours: number;
  extraHours: number;
  projectExpenses: number;
  /** 年工時（用於年薪換算與 PR 對照） */
  hoursPerYear: number;
  taiwanAnchors: PercentileAnchor[];
  globalAnchors: PercentileAnchor[];
}

export interface RealHourlyRateResult {
  totalHours: number;
  netIncome: number;
  realHourlyRate: number;
  annualIncome: number;
  taiwanPR: number;
  globalPR: number;
  /** 名目年薪 = 月薪 ×（12 + 年終月數），與官方全年總薪資同口徑；專案制為 null */
  nominalAnnualIncome: number | null;
  /** 名目年薪對應的全台 PR；專案制為 null */
  nominalTaiwanPR: number | null;
}

/**
 * 真實時薪 = (實拿報酬 − 工作開銷) ÷ (契約工時 + 無酬加班 + 通勤時數)。
 * 金額（淨收入、時薪、年薪換算）一律走 BigNumber.js 定點數（鐵則 5、6）。
 */
export function calculateRealHourlyRate(input: RealHourlyRateInput): RealHourlyRateResult {
  const n = (v: number) => (Number.isFinite(v) ? v : 0);

  let totalHours: number;
  let netIncome: number;
  if (input.calcMode === 'monthly') {
    totalHours = D(n(input.monthlyHours)).plus(n(input.overtimeHours)).plus(n(input.commuteHours)).toNumber();
    // 年終攤回每月：月薪 + 月薪 × 年終月數 ÷ 12，讓真實時薪與官方「全年總薪資」同樣含獎金
    const bonus = sanitizeBonusMonths(n(input.bonusMonths ?? 0));
    const monthlyBonus = D(n(input.monthlySalary)).times(bonus).div(12);
    netIncome = D(n(input.monthlySalary)).plus(monthlyBonus).minus(n(input.monthlyExpenses)).toNumber();
  } else {
    totalHours = D(n(input.projectHours)).plus(n(input.extraHours)).toNumber();
    netIncome = D(n(input.projectFee)).minus(n(input.projectExpenses)).toNumber();
  }

  const realHourlyRate = totalHours > 0 ? Math.max(0, D(netIncome).div(totalHours).toNumber()) : 0;
  const annualIncome = D(realHourlyRate).times(n(input.hoursPerYear)).toNumber();

  const clampPR = (v: number) => Math.min(Math.max(v, 1.0), 99.9);
  const taiwanPR = realHourlyRate <= 0 ? 0.0 : clampPR(calculatePiecewisePR(annualIncome, input.taiwanAnchors, false));
  const globalPR = realHourlyRate <= 0 ? 0.0 : clampPR(calculatePiecewisePR(annualIncome, input.globalAnchors, true));

  let nominalAnnualIncome: number | null = null;
  let nominalTaiwanPR: number | null = null;
  if (input.calcMode === 'monthly') {
    const bonus = sanitizeBonusMonths(n(input.bonusMonths ?? 0));
    nominalAnnualIncome = D(n(input.monthlySalary)).times(D(12).plus(bonus)).toNumber();
    nominalTaiwanPR =
      nominalAnnualIncome <= 0 ? 0.0 : clampPR(calculatePiecewisePR(nominalAnnualIncome, input.taiwanAnchors, false));
  }

  return { totalHours, netIncome, realHourlyRate, annualIncome, taiwanPR, globalPR, nominalAnnualIncome, nominalTaiwanPR };
}

// ─── 年終月數、名次與國旗輔助 ──────────────────────────────────────────────

/** 未帶任何參數的新訪客預設年終月數（台灣常見 1～2 個月取中間值） */
export const DEFAULT_BONUS_MONTHS = 1.5;
export const MAX_BONUS_MONTHS = 24;

/** 年終月數清洗：非數字視為 0、夾在 0～24、四捨五入到小數一位 */
export function sanitizeBonusMonths(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(Math.min(num, MAX_BONUS_MONTHS) * 10) / 10;
}

/**
 * 依 PR 推算在全台受僱人口中的名次（PR 0 視為最後一名）。
 * @param workforce 受僱員工總人數（來自 taiwan_statistics.json）
 */
export function getTaiwanRank(pr: number, workforce: number): number {
  const clamped = Math.min(Math.max(Number.isFinite(pr) ? pr : 0, 0), 100);
  return Math.max(1, Math.round((1 - clamped / 100) * workforce));
}

/**
 * 把國旗 emoji（區域指示符號成對組成）轉成 ISO 3166-1 alpha-2 代碼陣列，
 * 讓資料檔沿用既有 emoji 欄位，畫面改渲染 SVG 國旗（Windows 不支援國旗 emoji）。
 * @example flagEmojiToCodes('\u{1F1F9}\u{1F1ED}') → ['TH']（泰國國旗）
 */
export function flagEmojiToCodes(flag: string): string[] {
  const base = 0x1f1e6;
  const points = Array.from(flag ?? '')
    .map((ch) => ch.codePointAt(0) ?? 0)
    .filter((cp) => cp >= base && cp <= base + 25);
  const codes: string[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) {
    codes.push(String.fromCharCode(points[i] - base + 65, points[i + 1] - base + 65));
  }
  return codes;
}

/**
 * 拆出字串開頭的國旗 emoji（資料檔的旅遊目的地寫成「國旗 + 地名」），
 * 回傳 ISO 代碼與去掉國旗後的文字，讓畫面改用 SVG 國旗。
 */
export function splitLeadingFlags(text: string): { codes: string[]; text: string } {
  const chars = Array.from(text ?? '');
  let i = 0;
  const flagChars: string[] = [];
  while (i < chars.length) {
    const cp = chars[i].codePointAt(0) ?? 0;
    if (cp >= 0x1f1e6 && cp <= 0x1f1ff) {
      flagChars.push(chars[i]);
      i += 1;
    } else if (chars[i] === ' ' && flagChars.length > 0 && i + 1 < chars.length && (chars[i + 1].codePointAt(0) ?? 0) >= 0x1f1e6 && (chars[i + 1].codePointAt(0) ?? 0) <= 0x1f1ff) {
      i += 1;
    } else {
      break;
    }
  }
  return { codes: flagEmojiToCodes(flagChars.join('')), text: chars.slice(i).join('').trimStart() };
}
