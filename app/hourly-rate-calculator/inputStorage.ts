// app/hourly-rate-calculator/inputStorage.ts
// 記住使用者上次在主計算器輸入的數字（只存在本機 localStorage，不上傳）。
import { safeLocalStorage } from '../utils/storage.ts';
import { SUPPORTED_YEARS, sanitizeBonusMonths } from './utils.ts';

export const INPUT_STORAGE_KEY = 'hourly-rate-calculator:inputs:v1';

type NumericField = number | '';

export interface SavedInputs {
  year?: number;
  mode?: 'monthly' | 'project';
  monthlySalary?: NumericField;
  monthlyHours?: NumericField;
  overtimeHours?: NumericField;
  commuteHours?: NumericField;
  monthlyExpenses?: NumericField;
  bonusMonths?: NumericField;
  projectFee?: NumericField;
  projectHours?: NumericField;
  extraHours?: NumericField;
  projectExpenses?: NumericField;
}

const NUMERIC_FIELDS = [
  'monthlySalary',
  'monthlyHours',
  'overtimeHours',
  'commuteHours',
  'monthlyExpenses',
  'projectFee',
  'projectHours',
  'extraHours',
  'projectExpenses',
] as const;

/** 金額、時數上限：避免舊資料或被竄改的值讓畫面爆掉 */
const MAX_NUMERIC = 100_000_000;

function sanitizeNumeric(value: unknown): NumericField | undefined {
  if (value === '') return '';
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined;
  return Math.min(Math.round(value), MAX_NUMERIC);
}

/** 解析並清洗儲存內容；格式不符的欄位直接丟掉，不讓整份失效 */
export function parseSavedInputs(raw: string | null): SavedInputs | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.warn('[hourly-rate] 上次輸入的儲存格式錯誤，已略過', err);
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const src = data as Record<string, unknown>;
  const result: SavedInputs = {};

  if (typeof src.year === 'number' && (SUPPORTED_YEARS as readonly number[]).includes(src.year)) {
    result.year = src.year;
  }
  if (src.mode === 'monthly' || src.mode === 'project') {
    result.mode = src.mode;
  }
  for (const key of NUMERIC_FIELDS) {
    const value = sanitizeNumeric(src[key]);
    if (value !== undefined) result[key] = value;
  }
  if (src.bonusMonths === '') {
    result.bonusMonths = '';
  } else if (typeof src.bonusMonths === 'number') {
    result.bonusMonths = sanitizeBonusMonths(src.bonusMonths);
  }
  return result;
}

export function loadSavedInputs(): SavedInputs | null {
  return parseSavedInputs(safeLocalStorage.getItem(INPUT_STORAGE_KEY));
}

export function saveInputs(inputs: SavedInputs): void {
  safeLocalStorage.setItem(INPUT_STORAGE_KEY, JSON.stringify(inputs));
}
