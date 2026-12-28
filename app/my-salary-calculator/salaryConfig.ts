// app/my-salary-calculator/salaryConfig.ts
// 直接載入 2024, 2025, 2026, 2027 官方原始 JSON 設定檔 (包含完整投保級距表與扣繳稅額表)

import { D, BigNumber } from '../utils/decimal.ts';
import raw2027 from './config/2027.json' with { type: 'json' };
import raw2026 from './config/2026.json' with { type: 'json' };
import raw2025 from './config/2025.json' with { type: 'json' };
import raw2024 from './config/2024.json' with { type: 'json' };
import rawTaxTables from './config/taxTables.json' with { type: 'json' };

const TAX_TABLES: Record<number, number[][]> = {
  2024: (rawTaxTables as Record<string, number[][]>)['2024'],
  2025: (rawTaxTables as Record<string, number[][]>)['2024'], // 2024 與 2025 扣繳稅額表 100% 相同共用
  2026: (rawTaxTables as Record<string, number[][]>)['2026'],
  2027: (rawTaxTables as Record<string, number[][]>)['2026'], // 財政部 116 年度稅額表與 115 年度逐格相同
};

export interface Bracket {
  min: number;
  max: number;
  insured: number;
}

export interface InsuranceConfig {
  rate: number;
  employee_ratio: number;
  employer_ratio: number;
  employer_average_dependents?: number;
  brackets: Bracket[];
}

export interface PensionConfig {
  employer_rate: number;
  brackets: Bracket[];
}

export interface YearConfigJSON {
  year: number;
  labor_insurance: InsuranceConfig;
  health_insurance: InsuranceConfig;
  labor_pension: PensionConfig;
  withholding_tax_table?: Array<number[]>;
}

export const YEAR_CONFIGS_JSON: Record<number, YearConfigJSON> = {
  2027: raw2027 as YearConfigJSON,
  2026: raw2026 as YearConfigJSON,
  2025: raw2025 as YearConfigJSON,
  2024: raw2024 as YearConfigJSON,
};

export const SUPPORTED_YEARS: number[] = Object.keys(YEAR_CONFIGS_JSON)
  .map(Number)
  .sort((a, b) => b - a);

// 查投保級距金額 (完全依照舊版 script.js 邏輯)
export function findInsuredAmount(salary: number, brackets: Bracket[]): number {
  if (!brackets || brackets.length === 0) return 0;
  const val = Math.max(0, salary || 0);
  const match = brackets.find(b => val >= b.min && val <= b.max);
  if (match) return match.insured;
  return brackets[brackets.length - 1].insured;
}

// 115、116 年度稅率級距：[全年應稅所得下限, 稅率, 累進差額]（兩年度相同）
const TAX_BRACKETS_2026: ReadonlyArray<readonly [number, string, number]> = [
  [5190000, '0.4', 949100],
  [2770000, '0.3', 430100],
  [1380000, '0.2', 153100],
  [610000, '0.12', 42700],
  [0, '0.05', 0],
];

/** 月薪超過稅額表上限（50 萬）時，依財政部稅額表說明（三）的公式計算每月應扣繳稅額 */
function calculateTaxBeyondTable(salary: number, dependents: number): number {
  // 本人免稅額 101,000 + 有配偶者標準扣除額 272,000 + 薪資所得特別扣除額 227,000
  const taxable = D(salary).times(12).minus(600000).minus(D(dependents).times(101000));
  const bracket = TAX_BRACKETS_2026.find(([floor]) => taxable.gt(floor));
  if (!bracket) return 0;
  return taxable
    .times(bracket[1])
    .minus(bracket[2])
    .div(12)
    .integerValue(BigNumber.ROUND_DOWN)
    .toNumber();
}

// 薪資所得稅矩陣查表估算函數 (對照財政部薪資所得扣繳稅額表)
export function lookupMatrixTax(salary: number, dependents: number, year: number): number {
  if (year >= 2026) return calculateTaxBeyondTable(salary, dependents);

  const base = year === 2024 ? 86001 : 88501;

  // 扣除扶養親屬免稅額，每人每月約 8,400 元
  const shift = dependents * 8400;
  const S = salary - shift;

  if (S < base) return 0;

  const diff = S - base;

  if (diff <= 10500) {
    const k = Math.floor(diff / 500);
    return 2020 + Math.floor(k / 2) * 50 + (k % 2 === 1 ? 30 : 0);
  } else if (diff <= 75000) {
    const k = Math.floor((diff - 10500) / 500);
    const startTax = year === 2024 ? 2460 : 2510;
    return startTax + k * 60;
  } else if (diff <= 190000) {
    const k = Math.floor((diff - 75000) / 500);
    const startTax = year === 2024 ? 10140 : 10240;
    return startTax + k * 100;
  } else {
    const k = Math.floor((diff - 190000) / 500);
    const startTax = year === 2024 ? 32840 : 33090;
    return startTax + k * 150;
  }
}

// 根據 JSON 設定檔或緊湊扣繳稅額表計算所得稅
export function calculateTaxFromConfig(
  taxSalary: number,
  taxDependents: number,
  config: YearConfigJSON,
  year: number
): number {
  if (config.withholding_tax_table && config.withholding_tax_table.length > 0) {
    if (taxSalary < 80001) return 0;
    const rowIndex = Math.floor((taxSalary - 80001) / 500);
    const row = config.withholding_tax_table[rowIndex];
    if (row && taxSalary >= row[0] && taxSalary <= row[1]) {
      const depIndex = Math.min(11, Math.max(0, taxDependents));
      return row[2 + depIndex];
    } else if (taxSalary > 500000) {
      return lookupMatrixTax(taxSalary, taxDependents, year);
    }
  }

  const taxTable = TAX_TABLES[year] || TAX_TABLES[2027];
  if (taxTable) {
    if (taxSalary < 80001) {
      return 0;
    }
    const rowIndex = Math.floor((taxSalary - 80001) / 500);
    const row = taxTable[rowIndex];
    if (row) {
      const depIndex = Math.min(11, Math.max(0, taxDependents));
      return row[depIndex];
    }
    return lookupMatrixTax(taxSalary, taxDependents, year);
  }

  return lookupMatrixTax(taxSalary, taxDependents, year);
}
