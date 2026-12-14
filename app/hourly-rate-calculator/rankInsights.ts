// app/hourly-rate-calculator/rankInsights.ts
// Rank 專屬頁的 152 國購買力計算與探索評語（純函式，從 RankHeroBanner 拆出以便測試與控制檔案長度）。
import numbeoCostOfLivingData from './config/global_cost_of_living.json';
import type { CountryMatch } from './utils';

// ─── 型別 ─────────────────────────────────────────────────────────────────────

export type NumbeoCountry = (typeof numbeoCostOfLivingData.countries)[number];

export interface EvaluatedCountry extends NumbeoCountry {
  multiplier: number;
  multiplierStr: string;
  restSavings: number;
  rentSavings: number;
  costDiffPercent: number;
  costDiffText: string;
  localEffectiveRate: number;
  suitabilityTag: string;
  suitabilityName: string;
  suitabilityDesc: string;
  lifestylePerk: string;
}

export interface NumbeoInsights {
  tierTitle: string;
  tierDesc: string;
  arbitrageTop3: EvaluatedCountry[];
  equivalentPicks: EvaluatedCountry[];
  evaluated: EvaluatedCountry[];
}

// ─── Module-Level Pure Function ───────────────────────────────────────────────
// 從 render scope 移出，防止每次 re-render 重新建立函式引用。
// 搭配 useMemo([displayHourlyRate]) 確保 152 國計算只在時薪變動時才重跑。

const HIGH_HAPPINESS_COUNTRIES = [
  'Japan', 'South Korea', 'Spain', 'Portugal',
  'Czech Republic', 'Croatia', 'Estonia', 'Italy', 'Greece',
];

export function getNumbeoInsights(rate: number, countryMatches: CountryMatch[], isEn = false): NumbeoInsights {
  const twBase = numbeoCostOfLivingData.base_indexes;
  const twCostPlusRent = twBase.cost_of_living_plus_rent_index;
  const twRest = twBase.restaurant_price_index;
  const twRent = twBase.rent_index;

  const evaluated: EvaluatedCountry[] = numbeoCostOfLivingData.countries.map((c) => {
    const multiplier = twCostPlusRent / c.cost_of_living_plus_rent_index;
    const restSavings = Math.round((1 - c.restaurant_price_index / twRest) * 100);
    const rentSavings = Math.round((1 - c.rent_index / twRent) * 100);
    const costDiffPercent = Math.round(
      (1 - c.cost_of_living_plus_rent_index / twCostPlusRent) * 100
    );
    const costDiffText = isEn
      ? (costDiffPercent > 0
          ? `${costDiffPercent}% cheaper than TW`
          : costDiffPercent < 0
            ? `${Math.abs(costDiffPercent)}% higher than TW`
            : 'Same cost as TW')
      : (costDiffPercent > 0
          ? `開銷比台灣便宜 ${costDiffPercent}%`
          : costDiffPercent < 0
            ? `開銷比台灣高 ${Math.abs(costDiffPercent)}%`
            : '開銷與台灣相當');
    const localEffectiveRate = Math.round(rate * multiplier);

    const matchedSuitability =
      countryMatches.find((cm) =>
        cm.countries.some((name) => name.includes(c.name_zh) || name.includes(c.country))
      ) ||
      countryMatches.find(
        (cm) => localEffectiveRate >= cm.min_hourly_twd && localEffectiveRate < cm.max_hourly_twd
      ) ||
      countryMatches[0];

    let lifestylePerk = '';
    if (costDiffPercent >= 40) {
      lifestylePerk = isEn ? 'Pool condo apartment + Dining & SPA freedom' : '泳池景觀公寓住到爽 + 外食SPA按摩自由';
    } else if (costDiffPercent >= 20) {
      lifestylePerk = isEn ? 'Modern elevator suite + Affordable dining' : '質感電梯大樓套房 + 外食手搖加蛋無負擔';
    } else if (costDiffPercent >= -10) {
      lifestylePerk = isEn ? 'Izakaya Yakiniku freedom + Urban culture experience' : '居酒屋燒肉自由 + 暢享高品質都會人文體驗';
    } else if (costDiffPercent >= -40) {
      lifestylePerk = isEn ? 'Exotic European lifestyle, budget planning needed' : '異國歐式風情體驗，外食租金開銷需稍微精算';
    } else {
      lifestylePerk = isEn ? 'Global top high-income tier, suits wealth allocation' : '全球頂尖高薪富豪圈，適合強大資產配置與精英身價';
    }

    return {
      ...c,
      multiplier,
      multiplierStr: multiplier.toFixed(2),
      restSavings,
      rentSavings,
      costDiffPercent,
      costDiffText,
      localEffectiveRate,
      suitabilityTag: isEn && matchedSuitability.tag_en ? matchedSuitability.tag_en : matchedSuitability.tag,
      suitabilityName: isEn && matchedSuitability.name_en ? matchedSuitability.name_en : matchedSuitability.name,
      suitabilityDesc: isEn && matchedSuitability.description_en ? matchedSuitability.description_en : matchedSuitability.description,
      lifestylePerk,
    };
  });

  const currentTier =
    countryMatches.find((cm) => rate >= cm.min_hourly_twd && rate < cm.max_hourly_twd) ||
    countryMatches[0];

  const currentTierName = isEn && currentTier.name_en ? currentTier.name_en : currentTier.name;
  const currentTierTag = isEn && currentTier.tag_en ? currentTier.tag_en : currentTier.tag;
  const tierTitle = isEn
    ? `【${currentTierTag}】Suits $${rate}/hr in ${currentTierName}`
    : `【${currentTier.tag}】適合時薪 $${rate}/hr 的${currentTier.name}`;
  const tierDesc = isEn && currentTier.description_en ? currentTier.description_en : currentTier.description;

  let candidateList = evaluated.filter((c) =>
    currentTier.countries.some((name) => name.includes(c.name_zh) || name.includes(c.country))
  );

  if (candidateList.length < 3) {
    const extraCandidates = evaluated
      .filter(
        (c) => c.country !== 'Taiwan' && !candidateList.some((item) => item.country === c.country)
      )
      .sort((a, b) => b.multiplier - a.multiplier);
    candidateList = [...candidateList, ...extraCandidates];
  }

  const arbitrageTop3 = candidateList
    .sort((a, b) => b.multiplier - a.multiplier)
    .slice(0, 3);

  const equivalentPicks = evaluated
    .filter(
      (c) =>
        HIGH_HAPPINESS_COUNTRIES.includes(c.country) &&
        !arbitrageTop3.some((a) => a.country === c.country)
    )
    .sort((a, b) => Math.abs(a.multiplier - 1.0) - Math.abs(b.multiplier - 1.0))
    .slice(0, 4);

  return { tierTitle, tierDesc, arbitrageTop3, equivalentPicks, evaluated };
}

export interface ExploreVerdict {
  statusBadge: string;
  feelComment: string;
  comparisonVerdict: string;
}

/** 依探索國家的購買力倍數，產生體感評語與目標時薪建議 */
export function getExploreVerdict(rate: number, target: EvaluatedCountry, isEn = false): ExploreVerdict {
  const mult = target.multiplier;
  const costDiff = target.costDiffPercent;
  const targetName = target.name_zh;
  const localRate = target.localEffectiveRate;
  const displayHourlyRate = rate;
  const exploreTarget = target;
  let statusBadge: string;
  let feelComment: string;
  let comparisonVerdict: string;

  if (displayHourlyRate <= 0) {
    statusBadge = isEn ? '0 TWD Free Tier! Universal Truth' : '0 元躺平！全球 152 國共通真理';
    feelComment = isEn
      ? `At $0/hr in ${exploreTarget.country}, regardless of local dining or rent prices, 0 multiplied by any factor remains 0! Consider finding a job!`
      : `以你目前的 $0/hr 時薪移居${targetName}，不管當地外食多便宜或房租多划算，因為基礎薪資是 0，乘以任何倍數都還是 0 元！強烈建議先去夢裡躺平或快去尋找工作！`;
    comparisonVerdict = isEn
      ? `[0 TWD Evaluation] Challenging anywhere! Staying home with free AC is ideal!`
      : `【0 元體驗評估】去哪裡都是極致挑戰！不如待在家裡吹免費冷氣，夢裡要啥有啥！`;
  } else if (mult >= 1.25) {
    statusBadge = isEn ? 'Purchasing Power Upgrade!' : '降維打擊！生活品質爽度倍增';
    feelComment = isEn
      ? `At $${displayHourlyRate}/hr in ${exploreTarget.country}, your purchasing power expands to ${exploreTarget.multiplierStr}x! Equivalent to $${localRate.toLocaleString('en-US')} NTD/hr locally.`
      : `以你目前 $${displayHourlyRate}/hr 的時薪移居${targetName}，購買力直接放大至 ${exploreTarget.multiplierStr}x 倍！相當於在當地享有 $${localRate.toLocaleString('zh-TW')} NTD/hr 的高可支配薪資。入住無邊際泳池公寓、外食美饌與 SPA 按摩完全不傷錢包！`;
    comparisonVerdict = isEn
      ? `[Power Upgrade] Living cost is ${costDiff}% lower than Taiwan, enabling rapid wealth accumulation.`
      : `【降維打擊】生活體驗評估：比在台灣生活輕鬆 ${costDiff}%，可用更低的生活負擔快速累積資產兼享度假生活！`;
  } else if (mult >= 0.85) {
    statusBadge = isEn ? 'Seamless Transition! Parallel Quality' : '無縫切換！與台灣生活品質對等';
    feelComment = isEn
      ? `At $${displayHourlyRate}/hr in ${exploreTarget.country}, purchasing power matches 1:1 with Taiwan. Enjoy local culture smoothly with equal effort.`
      : `以你目前 $${displayHourlyRate}/hr 的時薪移居${targetName}，購買力與台灣維持 1:1 高度相當！日常外食與居住開銷平穩，能用同樣的努力輕鬆體驗異國文化與高品質都會生活步調。`;
    comparisonVerdict = isEn
      ? `[Seamless Swap] Living expenses are close to Taiwan. Enjoy local quality without financial friction!`
      : `【無痛切換】生活體驗評估：開銷與台灣極為接近，能無痛切換生活圈，暢享當地文化與頂級環境品質！`;
  } else if (mult >= 0.60) {
    statusBadge = isEn ? 'Great Environment, Budget Planning Needed' : '環境極佳，外食租金需精算';
    const targetComfortableRate = Math.round(displayHourlyRate / mult);
    feelComment = isEn
      ? `At $${displayHourlyRate}/hr in ${exploreTarget.country}, enjoy high safety and cultural standards, though dining and rent are ${Math.abs(costDiff)}% higher than Taiwan.`
      : `以你目前 $${displayHourlyRate}/hr 的時薪移居${targetName}，能享受極高的治安與人文環境，但外食與租金比台灣高出 ${Math.abs(costDiff)}%，日常需適度分配預算。`;
    comparisonVerdict = isEn
      ? `[Target Guidance] To live comfortably in ${exploreTarget.country}, target hourly rate: $${targetComfortableRate.toLocaleString('en-US')} NTD/hr!`
      : `【建議試算】爽過建議：在${targetName}要過得十分寬裕，建議目標時薪拉升至 $${targetComfortableRate.toLocaleString('zh-TW')} NTD/hr！`;
  } else {
    statusBadge = isEn ? 'High Cost Metropolitan Area' : '高物價大都市，考驗預算能力';
    const targetComfortableRate = Math.round(displayHourlyRate / mult);
    feelComment = isEn
      ? `At $${displayHourlyRate}/hr in ${exploreTarget.country}, expenses are ${Math.abs(costDiff)}% higher than Taiwan. Budgeting is required.`
      : `以你目前 $${displayHourlyRate}/hr 的時薪移居${targetName}，外食與房租開銷比台灣高出 ${Math.abs(costDiff)}%！外食大餐與精華區房租壓力較大，需精打細算。`;
    comparisonVerdict = isEn
      ? `[Goal Guidance] Local expenses are high. Recommended target hourly rate: $${targetComfortableRate.toLocaleString('en-US')} NTD/hr (~${(1 / mult).toFixed(1)}x current)!`
      : `【目標指引】爽過建議：當地開銷高昂，若要在${targetName}無憂無慮爽過，目標時薪建議拉升至 $${targetComfortableRate.toLocaleString('zh-TW')} NTD/hr (約當前的 ${(1 / mult).toFixed(1)} 倍)！`;
  }

  return { statusBadge, feelComment, comparisonVerdict };
}
