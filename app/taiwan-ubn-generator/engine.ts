/**
 * 台灣營利事業統一編號（UBN）產生器與驗證器 — 純函式核心引擎
 * 零 DOM / 瀏覽器 API 耦合（CSPRNG 優先採用 globalThis.crypto，支援注入自訂隨機源以利測試）
 *
 * 官方檢核規範（財政部 2023 年 4 月修訂版）：
 * 1. 固定 8 碼純數字，邏輯乘數為 [1, 2, 1, 2, 1, 2, 4, 1]。
 * 2. 每位數字與對應乘數相乘，乘積若為二位數則十位與個位相加（乘積之和）。
 * 3. 加總 8 個乘積之和得 sum：
 *    - 2023 新制（現行）：sum 可被 5 整除即合法；若第 7 碼為 7（7×4=28 → 2+8=10 可再拆為 1+0=1），
 *      則 (sum - 9) 可被 5 整除亦屬合法。
 *    - 舊制相容（2023/4 前）：同上條件但除數為 10。
 */

export const UBN_WEIGHTS = [1, 2, 1, 2, 1, 2, 4, 1] as const;

export type UbnRuleMode = 'any' | 'legacy' | 'new-only';

export type UbnRuleCompatibility = 'both' | 'new-only' | 'invalid';

export type UbnValidationErrorCode =
  | 'EMPTY'
  | 'INVALID_LENGTH'
  | 'INVALID_CHARS'
  | 'CHECKSUM_MISMATCH';

export interface UbnBreakdownStep {
  /** 位置索引 (1..8) */
  position: number;
  /** 該位數字 (0..9) */
  digit: number;
  /** 邏輯乘數 */
  weight: number;
  /** 原始乘積 digit * weight */
  product: number;
  /** 乘積十位數 */
  tens: number;
  /** 乘積個位數 */
  ones: number;
  /** 乘積之和 (tens + ones)；若第 7 碼為 7 則為 10（例外時可取 1） */
  digitSum: number;
  /** 是否為第 7 碼等於 7 之例外位置 */
  isSeventhSeven: boolean;
}

export interface UbnValidationResult {
  /** 原始輸入 */
  raw: string;
  /** 經全形轉半形與去空白／連字號後之正規化字串 */
  normalized: string;
  /** 在現行 2023 新制（mod 5）下是否合法 */
  valid: boolean;
  /** 在 2023 新制（mod 5）下是否合法 */
  validNewRule: boolean;
  /** 在舊制（mod 10）下是否合法 */
  validLegacyRule: boolean;
  /** 規則相容分類：新舊皆合法 / 僅 2023 新制合法 / 無效 */
  compatibility: UbnRuleCompatibility;
  /** 若無效時之錯誤碼 */
  errorCode: UbnValidationErrorCode | null;
  /** 是否觸發第 7 碼為 7 之例外規則（且實際依賴例外才通過） */
  usedSeventhSevenException: boolean;
  /** 第 7 碼是否為 7 */
  hasSeventhSeven: boolean;
  /** 基準加權總和（第 7 碼為 7 時以 10 計） */
  sumPrimary: number;
  /** 第 7 碼為 7 時之替代總和（sumPrimary - 9，即 10 改取 1）；其餘情況為 null */
  sumAlt: number | null;
  /** 逐位加權驗算明細（僅格式正確時有 8 筆） */
  breakdown: UbnBreakdownStep[];
}

export interface UbnGenerateOptions {
  /** 規則模式：any (全部 2023 新制合法)、legacy (僅舊制 mod 10)、new-only (僅新制合法、舊制拒絕) */
  mode?: UbnRuleMode;
  /** 產生筆數（夾緊於 1..50） */
  count?: number;
  /** 自訂前綴（0..6 碼純數字，會自動正規化） */
  prefix?: string;
  /** 是否強制第 7 碼為 7（測試例外規則） */
  forceSeventhSeven?: boolean;
  /** 自訂隨機整數產生器 [0, max)，未傳則使用 CSPRNG */
  randomInt?: (max: number) => number;
}

export interface GeneratedUbnRecord {
  ubn: string;
  validation: UbnValidationResult;
}

export interface UbnPrefixValidation {
  valid: boolean;
  normalized: string;
  errorCode: 'INVALID_CHARS' | 'TOO_LONG' | null;
}

/**
 * 密碼學安全隨機整數 [0, max)（拒絕取樣消除模數偏差）
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError('max must be a positive integer');
  }
  if (max === 1) return 0;

  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let value = 0;
    do {
      cryptoObj.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % max;
  }

  return Math.floor(Math.random() * max);
}

/**
 * 正規化輸入字串：全形數字轉半形、移除空白與連字號
 */
export function normalizeUbnInput(raw: string): string {
  return raw
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s-]+/g, '');
}

/**
 * 驗證自訂前綴（允許 0..6 碼純數字）
 */
export function validateUbnPrefix(rawPrefix: string): UbnPrefixValidation {
  const normalized = normalizeUbnInput(rawPrefix);
  if (normalized.length === 0) {
    return { valid: true, normalized: '', errorCode: null };
  }
  if (!/^\d+$/.test(normalized)) {
    return { valid: false, normalized, errorCode: 'INVALID_CHARS' };
  }
  if (normalized.length > 6) {
    return { valid: false, normalized, errorCode: 'TOO_LONG' };
  }
  return { valid: true, normalized, errorCode: null };
}

/**
 * 驗證單筆台灣營利事業統一編號並回傳 8 碼加權驗算明細
 */
export function validateTaiwanUbn(raw: string): UbnValidationResult {
  const normalized = normalizeUbnInput(raw);

  if (!normalized) {
    return {
      raw,
      normalized,
      valid: false,
      validNewRule: false,
      validLegacyRule: false,
      compatibility: 'invalid',
      errorCode: 'EMPTY',
      usedSeventhSevenException: false,
      hasSeventhSeven: false,
      sumPrimary: 0,
      sumAlt: null,
      breakdown: [],
    };
  }

  if (!/^\d+$/.test(normalized)) {
    return {
      raw,
      normalized,
      valid: false,
      validNewRule: false,
      validLegacyRule: false,
      compatibility: 'invalid',
      errorCode: 'INVALID_CHARS',
      usedSeventhSevenException: false,
      hasSeventhSeven: false,
      sumPrimary: 0,
      sumAlt: null,
      breakdown: [],
    };
  }

  if (normalized.length !== 8) {
    return {
      raw,
      normalized,
      valid: false,
      validNewRule: false,
      validLegacyRule: false,
      compatibility: 'invalid',
      errorCode: 'INVALID_LENGTH',
      usedSeventhSevenException: false,
      hasSeventhSeven: false,
      sumPrimary: 0,
      sumAlt: null,
      breakdown: [],
    };
  }

  const digits = Array.from(normalized, (ch) => Number(ch));
  const breakdown: UbnBreakdownStep[] = digits.map((digit, index) => {
    const weight = UBN_WEIGHTS[index];
    const product = digit * weight;
    const tens = Math.floor(product / 10);
    const ones = product % 10;
    const digitSum = tens + ones;
    const isSeventhSeven = index === 6 && digit === 7;
    return {
      position: index + 1,
      digit,
      weight,
      product,
      tens,
      ones,
      digitSum,
      isSeventhSeven,
    };
  });

  const sumPrimary = breakdown.reduce((acc, step) => acc + step.digitSum, 0);
  const hasSeventhSeven = digits[6] === 7;
  const sumAlt = hasSeventhSeven ? sumPrimary - 9 : null;

  const primaryPassNew = sumPrimary % 5 === 0;
  const altPassNew = sumAlt !== null && sumAlt % 5 === 0;
  const validNewRule = primaryPassNew || altPassNew;

  const primaryPassLegacy = sumPrimary % 10 === 0;
  const altPassLegacy = sumAlt !== null && sumAlt % 10 === 0;
  const validLegacyRule = primaryPassLegacy || altPassLegacy;

  const compatibility: UbnRuleCompatibility = validLegacyRule
    ? 'both'
    : validNewRule
      ? 'new-only'
      : 'invalid';

  const usedSeventhSevenException = hasSeventhSeven && !primaryPassNew && altPassNew;

  return {
    raw,
    normalized,
    valid: validNewRule,
    validNewRule,
    validLegacyRule,
    compatibility,
    errorCode: validNewRule ? null : 'CHECKSUM_MISMATCH',
    usedSeventhSevenException,
    hasSeventhSeven,
    sumPrimary,
    sumAlt,
    breakdown,
  };
}

/**
 * 計算前 7 碼對應的合法第 8 碼候選集合（依規則模式篩選）
 */
function getValidEighthDigits(firstSeven: number[], mode: UbnRuleMode): number[] {
  const candidates: number[] = [];
  for (let last = 0; last <= 9; last += 1) {
    const ubn = `${firstSeven.join('')}${last}`;
    const res = validateTaiwanUbn(ubn);
    if (mode === 'any' && res.validNewRule) {
      candidates.push(last);
    } else if (mode === 'legacy' && res.validLegacyRule) {
      candidates.push(last);
    } else if (mode === 'new-only' && res.compatibility === 'new-only') {
      candidates.push(last);
    }
  }
  return candidates;
}

/**
 * 產生單筆合法測試統一編號
 */
export function generateSingleTaiwanUbn(options: UbnGenerateOptions = {}): GeneratedUbnRecord {
  const mode: UbnRuleMode = options.mode ?? 'any';
  const rand = options.randomInt ?? secureRandomInt;
  const prefixCheck = validateUbnPrefix(options.prefix ?? '');
  const prefixDigits = prefixCheck.valid
    ? Array.from(prefixCheck.normalized, (ch) => Number(ch))
    : [];

  // 最多重試 64 次（理論上每組前 7 碼在 any/legacy/new-only 均有 1~4 個合法第 8 碼，一次即成功）
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const firstSeven: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      if (i < prefixDigits.length) {
        firstSeven.push(prefixDigits[i]);
      } else if (i === 6 && options.forceSeventhSeven) {
        firstSeven.push(7);
      } else {
        firstSeven.push(rand(10));
      }
    }

    const validLastDigits = getValidEighthDigits(firstSeven, mode);
    if (validLastDigits.length > 0) {
      const eighth = validLastDigits[rand(validLastDigits.length)];
      const ubn = `${firstSeven.join('')}${eighth}`;
      const validation = validateTaiwanUbn(ubn);
      return { ubn, validation };
    }
  }

  // 安全保底：使用確定可解的前綴
  const fallback = mode === 'new-only' ? '04595252' : '04595257';
  return { ubn: fallback, validation: validateTaiwanUbn(fallback) };
}

/**
 * 批次產生多筆測試統一編號（自動盡量去重）
 */
export function generateBatchTaiwanUbns(options: UbnGenerateOptions = {}): GeneratedUbnRecord[] {
  const count = Math.max(1, Math.min(50, Math.floor(options.count ?? 10)));
  const results: GeneratedUbnRecord[] = [];
  const seen = new Set<string>();
  const maxAttempts = count * 12;

  for (let attempt = 0; attempt < maxAttempts && results.length < count; attempt += 1) {
    const item = generateSingleTaiwanUbn(options);
    if (!seen.has(item.ubn)) {
      seen.add(item.ubn);
      results.push(item);
    }
  }

  // 若因極端前綴空間過小而無法完全去重，補滿至要求筆數
  while (results.length < count) {
    results.push(generateSingleTaiwanUbn(options));
  }

  return results;
}

/**
 * 解析多筆驗證文字（支援換行、逗號、分號、Tab 或空白分隔）
 */
export function parseBatchUbnInput(text: string): string[] {
  return text
    .split(/[\r\n,;\t\s]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
}

/**
 * 格式化匯出內容（TXT / CSV / JSON）
 */
export function formatUbnExport(
  records: GeneratedUbnRecord[],
  format: 'txt' | 'csv' | 'json',
  lang: 'zh-TW' | 'en' = 'zh-TW',
): string {
  if (format === 'txt') {
    return records.map((r) => r.ubn).join('\n');
  }

  if (format === 'json') {
    return JSON.stringify(
      records.map((r) => ({
        ubn: r.ubn,
        validNewRule: r.validation.validNewRule,
        validLegacyRule: r.validation.validLegacyRule,
        compatibility: r.validation.compatibility,
        hasSeventhSeven: r.validation.hasSeventhSeven,
        sumPrimary: r.validation.sumPrimary,
        sumAlt: r.validation.sumAlt,
      })),
      null,
      2,
    );
  }

  const header =
    lang === 'en'
      ? 'UBN,Compatibility,NewRule(mod5),LegacyRule(mod10),SeventhDigitIs7,Sum'
      : '統一編號,規則相容性,2023新制(mod5),舊制相容(mod10),第7碼為7,加權總和';

  const compatLabel = (c: UbnRuleCompatibility) => {
    if (lang === 'en') {
      return c === 'both' ? 'New & Legacy' : c === 'new-only' ? '2023 New Rule Only' : 'Invalid';
    }
    return c === 'both' ? '新舊制皆合法' : c === 'new-only' ? '僅 2023 新制合法' : '無效';
  };

  const rows = records.map((r) => {
    const v = r.validation;
    const sumStr = v.sumAlt !== null ? `${v.sumPrimary}/${v.sumAlt}` : String(v.sumPrimary);
    return [
      `="${r.ubn}"`,
      compatLabel(v.compatibility),
      v.validNewRule ? 'TRUE' : 'FALSE',
      v.validLegacyRule ? 'TRUE' : 'FALSE',
      v.hasSeventhSeven ? 'TRUE' : 'FALSE',
      sumStr,
    ].join(',');
  });

  return [header, ...rows].join('\n');
}
