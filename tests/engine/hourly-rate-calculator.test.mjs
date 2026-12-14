import test from 'node:test';
import assert from 'node:assert/strict';
import taiwanStatsData from '../../app/hourly-rate-calculator/config/taiwan_statistics.json' with { type: 'json' };
import {
  SUPPORTED_YEARS,
  DEFAULT_YEAR,
  calculateRealHourlyRate,
  calculatePiecewisePR,
  buildYearComparisonRows,
  getAnchorSalary,
} from '../../app/hourly-rate-calculator/utils.ts';

const anchors = [
  { pr: 1, annual_salary: 300000, annual_salary_twd: 300000 },
  { pr: 25, annual_salary: 500000, annual_salary_twd: 500000 },
  { pr: 50, annual_salary: 720000, annual_salary_twd: 720000 },
  { pr: 75, annual_salary: 1_000_000, annual_salary_twd: 1_000_000 },
  { pr: 99, annual_salary: 3_000_000, annual_salary_twd: 3_000_000 },
];

const monthlyBase = {
  calcMode: 'monthly',
  monthlySalary: 40000,
  monthlyHours: 176,
  overtimeHours: 20,
  commuteHours: 22,
  monthlyExpenses: 3000,
  projectFee: 0, projectHours: 0, extraHours: 0, projectExpenses: 0,
  hoursPerYear: 2000,
  taiwanAnchors: anchors,
  globalAnchors: anchors,
};

test('月薪制：真實時薪 = (月薪 − 開銷) ÷ (工時 + 加班 + 通勤)', () => {
  const r = calculateRealHourlyRate(monthlyBase);
  assert.equal(r.totalHours, 176 + 20 + 22); // 218
  assert.equal(r.netIncome, 37000);
  assert.ok(Math.abs(r.realHourlyRate - 37000 / 218) < 1e-9);
  assert.ok(Math.abs(r.annualIncome - (37000 / 218) * 2000) < 1e-6);
});

test('專案制：真實時薪 = (報酬 − 開銷) ÷ (投入工時 + 額外工時)', () => {
  const r = calculateRealHourlyRate({
    ...monthlyBase, calcMode: 'project',
    projectFee: 120000, projectHours: 80, extraHours: 20, projectExpenses: 5000,
  });
  assert.equal(r.totalHours, 100);
  assert.equal(r.netIncome, 115000);
  assert.equal(r.realHourlyRate, 1150);
});

test('工時為 0 或淨收入為負：時薪不為負、PR 歸零', () => {
  const zero = calculateRealHourlyRate({ ...monthlyBase, monthlyHours: 0, overtimeHours: 0, commuteHours: 0 });
  assert.equal(zero.realHourlyRate, 0);
  assert.equal(zero.taiwanPR, 0);

  const neg = calculateRealHourlyRate({ ...monthlyBase, monthlySalary: 1000, monthlyExpenses: 9000 });
  assert.equal(neg.realHourlyRate, 0);
  assert.equal(neg.globalPR, 0);
});

test('PR 介於 1.0 ~ 99.9 之間並隨年薪單調不減', () => {
  let prev = -1;
  for (const monthlySalary of [22000, 30000, 45000, 70000, 120000, 400000]) {
    const r = calculateRealHourlyRate({ ...monthlyBase, monthlySalary });
    assert.ok(r.taiwanPR >= 1.0 && r.taiwanPR <= 99.9);
    assert.ok(r.taiwanPR >= prev, `PR 應隨薪資單調不減：${monthlySalary}`);
    prev = r.taiwanPR;
  }
});

test('與浮點基準交叉驗證（時薪 / 年薪 / PR）', () => {
  const ref = (i) => {
    let totalHours, netIncome;
    if (i.calcMode === 'monthly') {
      totalHours = i.monthlyHours + i.overtimeHours + i.commuteHours;
      netIncome = i.monthlySalary - i.monthlyExpenses;
    } else {
      totalHours = i.projectHours + i.extraHours;
      netIncome = i.projectFee - i.projectExpenses;
    }
    const realHourlyRate = totalHours > 0 ? Math.max(0, netIncome / totalHours) : 0;
    const annualIncome = realHourlyRate * i.hoursPerYear;
    const clamp = v => Math.min(Math.max(v, 1.0), 99.9);
    const taiwanPR = realHourlyRate <= 0 ? 0 : clamp(calculatePiecewisePR(annualIncome, i.taiwanAnchors, false));
    const globalPR = realHourlyRate <= 0 ? 0 : clamp(calculatePiecewisePR(annualIncome, i.globalAnchors, true));
    return { totalHours, netIncome, realHourlyRate, annualIncome, taiwanPR, globalPR };
  };

  for (const monthlySalary of [21009, 33333, 47850, 91234])
    for (const monthlyHours of [150, 176, 184])
      for (const overtimeHours of [0, 13, 45])
        for (const commuteHours of [0, 11.5, 30])
          for (const monthlyExpenses of [0, 2500, 12000]) {
            const i = { ...monthlyBase, monthlySalary, monthlyHours, overtimeHours, commuteHours, monthlyExpenses };
            const a = ref(i), b = calculateRealHourlyRate(i);
            assert.ok(Math.abs(a.totalHours - b.totalHours) < 1e-9, `totalHours ${JSON.stringify(i)}`);
            assert.ok(Math.abs(a.netIncome - b.netIncome) < 1e-9, `netIncome ${JSON.stringify(i)}`);
            assert.ok(Math.abs(a.realHourlyRate - b.realHourlyRate) < 1e-6, `rate ${JSON.stringify(i)}`);
            assert.ok(Math.abs(a.annualIncome - b.annualIncome) < 1e-3, `annual ${JSON.stringify(i)}`);
            assert.ok(Math.abs(a.taiwanPR - b.taiwanPR) < 1e-9, `twPR ${JSON.stringify(i)}`);
          }
});

test('歷年數據完整性：涵蓋 2020–2027、2027 法定最低工資 205/30900、2025 官方中位數 56.6 萬', () => {
  assert.equal(DEFAULT_YEAR, 2027);
  assert.deepEqual([...SUPPORTED_YEARS], [2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020]);

  for (const year of SUPPORTED_YEARS) {
    const stat = taiwanStatsData.statistics[String(year)];
    assert.ok(stat, `缺少 ${year} 年統計資料`);
    assert.ok(stat.minimum_wage.hourly > 0);
    assert.ok(stat.minimum_wage.monthly > 0);
    assert.ok(getAnchorSalary(stat.official_percentiles, 50) > 0);
  }

  assert.equal(taiwanStatsData.statistics['2027'].minimum_wage.hourly, 205);
  assert.equal(taiwanStatsData.statistics['2027'].minimum_wage.monthly, 30900);
  assert.equal(taiwanStatsData.statistics['2025'].data_status, 'official');
  assert.equal(getAnchorSalary(taiwanStatsData.statistics['2025'].official_percentiles, 50), 566000);
  assert.equal(getAnchorSalary(taiwanStatsData.statistics['2025'].official_percentiles, 10), 343000);
});

test('buildYearComparisonRows：同樣真實時薪在不同年份的 PR 差距與最低時薪調幅精確計算', () => {
  const rows = buildYearComparisonRows({
    realHourlyRate: 280,
    selectedYear: 2027,
    statisticsByYear: taiwanStatsData.statistics,
  });

  assert.equal(rows.length, SUPPORTED_YEARS.length);
  const row2027 = rows.find((r) => r.year === 2027);
  const row2026 = rows.find((r) => r.year === 2026);
  const row2020 = rows.find((r) => r.year === 2020);

  assert.ok(row2027 && row2026 && row2020);
  assert.equal(row2027.minHourlyDelta, 9); // 205 - 196
  assert.equal(row2027.minMonthlyDelta, 1400); // 30900 - 29500
  assert.equal(row2027.prDiffFromSelected, 0);
  assert.equal(row2020.minHourlyDelta, null); // 起始年無前一年
  // 同樣的 280/hr 放到 2020 年，PR 應明顯高於 2027 年
  assert.ok(row2020.taiwanPR > row2027.taiwanPR);
  assert.ok(row2020.prDiffFromSelected > 0);
});

test('官方分位數對齊主計總處表 3、表 4（全體受僱員工）：114 年十分位數與歷年 Q1', () => {
  // 主計總處 2026-11-30 發布之 114 年全年總薪資統計，單位萬元
  const official114 = [34.3, 39.5, 44.9, 50.3, 56.6, 64.8, 77.7, 99.2, 137.4];
  const hist114 = taiwanStatsData.official_historical_dgbas.find((r) => r.roc_year === 114);
  assert.deepEqual(
    ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'].map((k) => hist114[k]),
    official114
  );
  const anchors2025 = taiwanStatsData.statistics['2025'].official_percentiles;
  official114.forEach((v, i) => {
    assert.equal(getAnchorSalary(anchors2025, (i + 1) * 10), Math.round(v * 10000), `2025 D${i + 1}`);
  });

  // P25 採官方第 1 四分位數，不用 D2、D3 內插
  const officialQ1 = { 2020: 36.0, 2021: 36.7, 2022: 37.5, 2023: 38.8, 2024: 40.6, 2025: 41.9 };
  for (const [year, q1] of Object.entries(officialQ1)) {
    assert.equal(getAnchorSalary(taiwanStatsData.statistics[year].official_percentiles, 25), Math.round(q1 * 10000), `${year} P25`);
  }

  // 每一年的分位數必須隨 PR 單調遞增
  for (const year of SUPPORTED_YEARS) {
    const salaries = taiwanStatsData.statistics[String(year)].official_percentiles.map((a) => a.annual_salary);
    assert.deepEqual(salaries, [...salaries].sort((a, b) => a - b), `${year} 分位數未遞增`);
  }
});

// ─── v1.42.0：年終月數、名目 PR、名次、國旗、儲存與分享內容 ─────────────────
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeBonusMonths,
  getTaiwanRank,
  flagEmojiToCodes,
  DEFAULT_BONUS_MONTHS,
} from '../../app/hourly-rate-calculator/utils.ts';
import { parseSavedInputs } from '../../app/hourly-rate-calculator/inputStorage.ts';
import { wrapText } from '../../app/hourly-rate-calculator/shareCardImage.ts';
import { buildShareContent, getStarCount } from '../../app/hourly-rate-calculator/shareContent.ts';
import { TRANSLATIONS } from '../../app/hourly-rate-calculator/translations.ts';
import milestones from '../../app/hourly-rate-calculator/config/percentile_milestones.json' with { type: 'json' };
import countrySuitability from '../../app/hourly-rate-calculator/config/country_suitability.json' with { type: 'json' };
import costOfLiving from '../../app/hourly-rate-calculator/config/global_cost_of_living.json' with { type: 'json' };

const anchors2027 = taiwanStatsData.statistics['2027'].official_percentiles;
const baseMonthly = {
  calcMode: 'monthly',
  monthlySalary: 50000,
  monthlyHours: 174,
  overtimeHours: 0,
  commuteHours: 0,
  monthlyExpenses: 0,
  projectFee: 0,
  projectHours: 0,
  extraHours: 0,
  projectExpenses: 0,
  hoursPerYear: 2086,
  taiwanAnchors: anchors2027,
  globalAnchors: [],
};

test('年終月數：攤回每月並算出與官方同口徑的名目年薪 PR', () => {
  const r = calculateRealHourlyRate({ ...baseMonthly, bonusMonths: 1.5 });
  assert.equal(r.netIncome, 56250); // 50,000 + 50,000 × 1.5 ÷ 12
  assert.equal(r.nominalAnnualIncome, 675000); // 50,000 × 13.5
  assert.equal(r.nominalTaiwanPR, calculatePiecewisePR(675000, anchors2027, false));

  // 未帶 bonusMonths（舊呼叫端）等同 0 個月，結果與改版前一致
  const legacy = calculateRealHourlyRate(baseMonthly);
  assert.equal(legacy.netIncome, 50000);
  assert.equal(legacy.nominalAnnualIncome, 600000);

  // 有通勤與加班時，真實時薪 PR 應低於名目 PR
  const commuter = calculateRealHourlyRate({ ...baseMonthly, bonusMonths: 1.5, commuteHours: 44, overtimeHours: 22 });
  assert.ok(commuter.taiwanPR < commuter.nominalTaiwanPR);

  // 專案制沒有名目年薪
  const project = calculateRealHourlyRate({ ...baseMonthly, calcMode: 'project', projectFee: 60000, projectHours: 100 });
  assert.equal(project.nominalAnnualIncome, null);
  assert.equal(project.nominalTaiwanPR, null);
});

test('sanitizeBonusMonths：非數字歸零、夾在 0～24、四捨五入到一位小數', () => {
  assert.equal(DEFAULT_BONUS_MONTHS, 1.5);
  assert.equal(sanitizeBonusMonths('abc'), 0);
  assert.equal(sanitizeBonusMonths(-2), 0);
  assert.equal(sanitizeBonusMonths(Number.NaN), 0);
  assert.equal(sanitizeBonusMonths('2.25'), 2.3);
  assert.equal(sanitizeBonusMonths(99), 24);
});

test('受僱人數改由統計檔提供，名次依 PR 推算', () => {
  assert.equal(taiwanStatsData.workforce_population, 8523000);
  assert.equal(getTaiwanRank(50, 8523000), 4261500);
  assert.equal(getTaiwanRank(0, 8523000), 8523000);
  assert.equal(getTaiwanRank(100, 8523000), 1);
  assert.equal(getTaiwanRank(Number.NaN, 100), 100);
});

test('國旗 emoji 轉 ISO 代碼，且資料檔用到的每面國旗都已複製到 public/flags', () => {
  assert.deepEqual(flagEmojiToCodes('\u{1F1F9}\u{1F1ED} \u{1F1EE}\u{1F1E9}'), ['TH', 'ID']);
  assert.deepEqual(flagEmojiToCodes(''), []);

  // 掃資料檔所有字串值（flag 欄位與旅遊目的地開頭的國旗）
  const strings = [];
  const collect = (v) => {
    if (typeof v === 'string') strings.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  collect(countrySuitability);
  collect(costOfLiving);
  const codes = new Set(['TW', ...strings.flatMap(flagEmojiToCodes)]);
  assert.ok(codes.size > 100);
  const flagDir = path.resolve(import.meta.dirname, '../../public/flags');
  for (const code of codes) {
    assert.ok(fs.existsSync(path.join(flagDir, `${code}.svg`)), `缺少 public/flags/${code}.svg，請執行 node scripts/copy-flags.mjs`);
  }
});

test('parseSavedInputs：壞掉的 JSON 回 null，欄位逐一清洗', () => {
  assert.equal(parseSavedInputs(null), null);
  assert.equal(parseSavedInputs('{not json'), null);
  const parsed = parseSavedInputs(
    JSON.stringify({ year: 1999, mode: 'hack', monthlySalary: 52000.6, monthlyHours: -5, commuteHours: '', bonusMonths: 30 })
  );
  assert.deepEqual(parsed, { monthlySalary: 52001, commuteHours: '', bonusMonths: 24 });
  assert.deepEqual(parseSavedInputs(JSON.stringify({ year: 2025, mode: 'project' })), { year: 2025, mode: 'project' });
});

test('wrapText：中文逐字斷行、英文單字不拆、超過行數以刪節號收尾', () => {
  const measure = (s) => s.length * 10;
  assert.deepEqual(wrapText('一二三四五六七', 30, measure), ['一二三', '四五六', '七']);
  assert.deepEqual(wrapText('hello world', 60, measure), ['hello', 'world']);
  const clipped = wrapText('一二三四五六七八九', 30, measure, 2);
  assert.equal(clipped.length, 2);
  assert.ok(clipped[1].endsWith('…'));
  assert.ok(measure(clipped[1]) <= 30);
});

test('buildShareContent：文案走翻譯檔、帶受僱人數與名目 PR、不含原生 emoji', () => {
  const milestone = milestones.find((m) => m.pr === 50);
  const country = countrySuitability.tiers[2];
  const ctx = {
    t: TRANSLATIONS['zh-TW'],
    isEn: false,
    workforce: 8523000,
    year: 2027,
    isEstimated: true,
    origin: 'https://tools.cjkuo.net',
    queryParamsString: 'year=2027',
  };
  const zh = buildShareContent({ pr: 52.3, milestone, realHourlyRate: 300, nominalPR: 58.1, country }, ctx);
  assert.match(zh.text, /852 萬受僱員工中約第 4,065,471 名/);
  assert.match(zh.text, /名目年薪 PR：58\.1/);
  assert.equal(zh.url, 'https://tools.cjkuo.net/hourly-rate-calculator/rank/pr50/?year=2027');
  assert.equal(zh.filename, 'hourly-rate-pr50.png');
  assert.ok(!/\p{Extended_Pictographic}/u.test(zh.text.replace(/[★➔]/g, '')), '分享文字不應含原生 emoji');
  assert.equal(zh.card.rows.length, 4);

  const en = buildShareContent(
    { pr: 52.3, milestone, realHourlyRate: 300, nominalPR: null, country },
    { ...ctx, t: TRANSLATIONS.en, isEn: true }
  );
  assert.match(en.text, /of 8\.5M employees/);
  assert.ok(!en.text.includes('Nominal pay PR'));
  assert.equal(en.card.rows.length, 3);
  assert.match(en.url, /\/hourly-rate-calculator\/en\/rank\/pr50\//);
});

test('getStarCount：PR 0 無星、85 以上 5 星', () => {
  assert.equal(getStarCount(0), 0);
  assert.equal(getStarCount(19.9), 1);
  assert.equal(getStarCount(50), 3);
  assert.equal(getStarCount(85), 5);
});

test('splitLeadingFlags：拆出目的地開頭的國旗，其他文字保留', async () => {
  const { splitLeadingFlags } = await import('../../app/hourly-rate-calculator/utils.ts');
  assert.deepEqual(splitLeadingFlags('\u{1F1EF}\u{1F1F5} 日本 (東京)'), { codes: ['JP'], text: '日本 (東京)' });
  assert.deepEqual(splitLeadingFlags('\u{1F1F9}\u{1F1ED} \u{1F1FB}\u{1F1F3} 東南亞'), { codes: ['TH', 'VN'], text: '東南亞' });
  assert.deepEqual(splitLeadingFlags('溫馨自家客廳'), { codes: [], text: '溫馨自家客廳' });
});
