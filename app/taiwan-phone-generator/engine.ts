/**
 * 台灣電話號碼產生器與驗證器 — 純函式核心引擎
 * 零 DOM / 瀏覽器 API 耦合（CSPRNG 優先採用 globalThis.crypto，支援注入自訂隨機源以利測試）
 *
 * 號碼規則依 NCC 開放資料（見 data/ncc-allocations.ts）：
 * - 手機：09 開頭共 10 碼，前 5 碼為核配區塊（09000–09899）。
 * - 市話：0 + 區域碼 + 局碼 + 用戶碼；用戶號碼（不含區域碼）長度 5–8 碼，依區域與局碼而定。
 * - 國際格式（E.164）：+886 加上去掉開頭 0 的國內號碼。
 *
 * 注意：台灣有號碼可攜（攜碼），核配業者只代表號段原始核配對象，不代表目前實際業者。
 */

import { LANDLINE_EXCHANGES, MOBILE_BLOCKS } from './data/ncc-allocations.ts';

export const COUNTRY_CODE = '886';

export type CarrierId = 'cht' | 'twm' | 'fet' | 'tstar' | 'aptg' | 'ncic' | 'tfn';

/** 資料檔單字元代碼 → 業者 */
const CARRIER_BY_CODE: Record<string, CarrierId> = {
  C: 'cht',
  T: 'twm',
  F: 'fet',
  S: 'tstar',
  A: 'aptg',
  N: 'ncic',
  G: 'tfn',
};

export const CARRIER_IDS: readonly CarrierId[] = ['cht', 'twm', 'fet', 'tstar', 'aptg', 'ncic', 'tfn'];

/** 已合併業者：原始核配業者 → 存續業者 */
export const CARRIER_MERGED_INTO: Partial<Record<CarrierId, CarrierId>> = {
  tstar: 'twm',
  aptg: 'fet',
};

/** 手機號段可篩選的原始核配業者 */
export const MOBILE_CARRIER_IDS: readonly CarrierId[] = ['cht', 'twm', 'fet', 'tstar', 'aptg'];

export type RegionId =
  | '02'
  | '03'
  | '037'
  | '04-8'
  | '04-7'
  | '049'
  | '05'
  | '06'
  | '07'
  | '08'
  | '082'
  | '0826'
  | '0836'
  | '089';

export interface RegionDef {
  id: RegionId;
  /** 不含字首 0 的區域碼 */
  area: string;
  /** 用戶號碼長度限定（僅區域碼內混用不同碼長時指定，例如 04 台中 8 碼／彰化 7 碼） */
  length?: number;
}

export const REGIONS: readonly RegionDef[] = [
  { id: '02', area: '2' },
  { id: '03', area: '3' },
  { id: '037', area: '37' },
  { id: '04-8', area: '4', length: 8 },
  { id: '04-7', area: '4', length: 7 },
  { id: '049', area: '49' },
  { id: '05', area: '5' },
  { id: '06', area: '6' },
  { id: '07', area: '7' },
  { id: '08', area: '8' },
  { id: '082', area: '82' },
  { id: '0826', area: '826' },
  { id: '0836', area: '836' },
  { id: '089', area: '89' },
];

export type PhoneKind = 'mobile' | 'landline';
export type GenerateKind = PhoneKind | 'mixed';
export type NumberSource = 'allocated' | 'unallocated';
export type AllocationStatus = 'allocated' | 'partially-recalled' | 'unallocated';
export type PhoneSeparator = 'dash' | 'space' | 'none';

export type PhoneValidationErrorCode =
  | 'EMPTY'
  | 'INVALID_CHARS'
  | 'FOREIGN_COUNTRY_CODE'
  | 'SPECIAL_SERVICE'
  | 'UNKNOWN_PREFIX'
  | 'INVALID_LENGTH';

export interface PhoneInfo {
  /** 原始輸入 */
  raw: string;
  /** 正規化後的國內號碼（0 開頭純數字）；無法解析時為清洗後字串 */
  normalized: string;
  valid: boolean;
  errorCode: PhoneValidationErrorCode | null;
  kind: PhoneKind | null;
  /** 市話區域碼（不含 0）；手機為 null */
  areaCode: string | null;
  regionId: RegionId | null;
  /** 手機 5 碼核配區塊或市話局碼 */
  blockPrefix: string | null;
  /** 市話用戶號碼（不含區域碼）；手機為去掉 0 後的 9 碼 */
  subscriber: string | null;
  /** 原始核配業者（未核配或無法判斷時為 null） */
  carrier: CarrierId | null;
  allocation: AllocationStatus | null;
  /** 是否為跨區共用的全區統一號碼局碼（例如 412、449） */
  nationwide: boolean;
  /** 輸入是否帶有國碼 */
  hadCountryCode: boolean;
}

export interface PhoneFormatOptions {
  countryCode: boolean;
  separator: PhoneSeparator;
}

export interface PhoneGenerateOptions {
  kind?: GenerateKind;
  source?: NumberSource;
  /** 手機原始核配業者篩選（僅 allocated 有效） */
  carrier?: CarrierId | 'all';
  /** 手機自訂前綴（需為 09 開頭，最多 5 碼） */
  mobilePrefix?: string;
  /** 市話地區篩選 */
  regionId?: RegionId | 'all';
  /** 產生筆數（夾緊於 1..50） */
  count?: number;
  /** 自訂隨機整數產生器 [0, max)，未傳則使用 CSPRNG */
  randomInt?: (max: number) => number;
}

export interface GeneratedPhoneRecord {
  national: string;
  info: PhoneInfo;
}

export interface MobilePrefixValidation {
  valid: boolean;
  normalized: string;
  errorCode: 'INVALID_CHARS' | 'NOT_MOBILE' | 'TOO_LONG' | null;
}

export const MAX_BATCH_COUNT = 50;
export const MOBILE_PREFIX_MAX_LENGTH = 5;

/* ------------------------------------------------------------------ */
/* 資料解析                                                            */
/* ------------------------------------------------------------------ */

interface ExchangeEntry {
  area: string;
  code: string;
  /** 用戶號碼長度（不含區域碼） */
  length: number;
  carrier: CarrierId;
  nationwide: boolean;
}

interface MobileBlock {
  prefix: string;
  carrier: CarrierId | null;
  recalled: boolean;
}

/** 出現在多少個區域以上的同碼長局碼視為全區統一號碼 */
const NATIONWIDE_MIN_AREAS = 5;

function parseMobileBlocks(): MobileBlock[] {
  return Array.from(MOBILE_BLOCKS, (ch, index) => {
    const prefix = String(9000 + index).padStart(5, '0');
    if (ch === '-') return { prefix, carrier: null, recalled: false };
    const carrier = CARRIER_BY_CODE[ch.toUpperCase()];
    if (!carrier) throw new Error(`Unknown carrier code "${ch}" in MOBILE_BLOCKS`);
    return { prefix, carrier, recalled: ch !== ch.toUpperCase() };
  });
}

function parseExchanges(): ExchangeEntry[] {
  const raw: Omit<ExchangeEntry, 'nationwide'>[] = [];
  for (const [area, groups] of Object.entries(LANDLINE_EXCHANGES)) {
    for (const group of groups) {
      const [key, codes] = group.split(':');
      const length = Number(key.slice(0, -1));
      const carrier = CARRIER_BY_CODE[key.slice(-1)];
      if (!carrier || !Number.isInteger(length)) {
        throw new Error(`Invalid landline group "${group}"`);
      }
      for (const code of codes.split(' ')) raw.push({ area, code, length, carrier });
    }
  }
  const areasPerCode = new Map<string, Set<string>>();
  for (const e of raw) {
    const key = `${e.length}|${e.code}`;
    if (!areasPerCode.has(key)) areasPerCode.set(key, new Set());
    areasPerCode.get(key)!.add(e.area);
  }
  return raw.map((e) => ({
    ...e,
    nationwide: (areasPerCode.get(`${e.length}|${e.code}`)?.size ?? 0) >= NATIONWIDE_MIN_AREAS,
  }));
}

const MOBILE: MobileBlock[] = parseMobileBlocks();
const EXCHANGES: ExchangeEntry[] = parseExchanges();

const EXCHANGES_BY_AREA = new Map<string, ExchangeEntry[]>();
for (const e of EXCHANGES) {
  if (!EXCHANGES_BY_AREA.has(e.area)) EXCHANGES_BY_AREA.set(e.area, []);
  EXCHANGES_BY_AREA.get(e.area)!.push(e);
}

/** 區域碼由長到短排序，解析時優先比對較長者（例如 0826 先於 082 先於 08） */
const AREA_CODES_DESC = [...new Set(REGIONS.map((r) => r.area))].sort((a, b) => b.length - a.length);

/** 一般市話（非全區統一號碼）在各區域允許的用戶號碼長度 */
const AREA_LENGTHS = new Map<string, Set<number>>();
for (const e of EXCHANGES) {
  if (e.nationwide) continue;
  if (!AREA_LENGTHS.has(e.area)) AREA_LENGTHS.set(e.area, new Set());
  AREA_LENGTHS.get(e.area)!.add(e.length);
}

/** 特殊服務號碼字首（不屬於一般手機或市話） */
const SPECIAL_SERVICE_PREFIXES = ['080', '070', '020'];

/** 用戶號碼長度 → 局碼長度（NCC 資料皆為 8→4、7→3、6→2、5→1） */
function exchangeCodeLength(subscriberLength: number): number {
  return subscriberLength - 4;
}

export function getRegion(id: RegionId): RegionDef | undefined {
  return REGIONS.find((r) => r.id === id);
}

function resolveRegion(area: string, length: number): RegionId | null {
  const inArea = REGIONS.filter((r) => r.area === area);
  const exact = inArea.find((r) => r.length === length);
  if (exact) return exact.id;
  const generic = inArea.find((r) => r.length === undefined);
  return (generic ?? inArea[0])?.id ?? null;
}

/** 區域碼 + 用戶碼的組合是否會與更長的區域碼衝突（例如 08 + 2xxxxxx 會被撥成 082） */
function collidesWithLongerArea(area: string, subscriber: string): boolean {
  const full = area + subscriber;
  return AREA_CODES_DESC.some((other) => other.length > area.length && other.startsWith(area) && full.startsWith(other));
}

/* ------------------------------------------------------------------ */
/* 隨機與正規化                                                        */
/* ------------------------------------------------------------------ */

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

function toHalfWidth(raw: string): string {
  return raw
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\uFF0B/g, '+')
    .replace(/[\uFF08]/g, '(')
    .replace(/[\uFF09]/g, ')')
    .replace(/[\uFF0D\u2010-\u2015\u2212]/g, '-');
}

interface NormalizedInput {
  national: string;
  hadCountryCode: boolean;
  errorCode: PhoneValidationErrorCode | null;
}

/**
 * 正規化輸入：全形轉半形、移除空白／連字號／括號／點，並把 +886、00886、886 國碼轉回 0 開頭的國內號碼
 */
export function normalizePhoneInput(raw: string): NormalizedInput {
  let s = toHalfWidth(raw).trim();
  // 「+886 (0)2 …」寫法：國碼後的 (0) 是國內字首，直接拿掉
  s = s.replace(/^(\+|00)?\s*886[\s-]*\(0\)/, '+886');
  s = s.replace(/[\s\-.()\u3000]+/g, '');

  if (!s) return { national: '', hadCountryCode: false, errorCode: 'EMPTY' };

  let hadCountryCode = false;
  let rest = s;
  if (rest.startsWith('+886')) {
    hadCountryCode = true;
    rest = rest.slice(4);
  } else if (rest.startsWith('00886')) {
    hadCountryCode = true;
    rest = rest.slice(5);
  } else if (rest.startsWith('+') || rest.startsWith('00')) {
    return { national: s, hadCountryCode: false, errorCode: /^\+?\d+$/.test(s) ? 'FOREIGN_COUNTRY_CODE' : 'INVALID_CHARS' };
  } else if (rest.startsWith('886') && /^886[1-9]\d{6,8}$/.test(rest)) {
    hadCountryCode = true;
    rest = rest.slice(3);
  }

  if (!/^\d+$/.test(rest)) {
    return { national: hadCountryCode ? `+886${rest}` : rest, hadCountryCode, errorCode: 'INVALID_CHARS' };
  }

  // 帶國碼時應去掉開頭的 0；常見誤寫「+886 0912…」一併容錯
  const national = hadCountryCode ? (rest.startsWith('0') ? rest : `0${rest}`) : rest;
  return { national, hadCountryCode, errorCode: null };
}

/* ------------------------------------------------------------------ */
/* 驗證                                                                */
/* ------------------------------------------------------------------ */

function emptyInfo(raw: string, normalized: string, errorCode: PhoneValidationErrorCode, hadCountryCode = false): PhoneInfo {
  return {
    raw,
    normalized,
    valid: false,
    errorCode,
    kind: null,
    areaCode: null,
    regionId: null,
    blockPrefix: null,
    subscriber: null,
    carrier: null,
    allocation: null,
    nationwide: false,
    hadCountryCode,
  };
}

function validateMobile(raw: string, national: string, hadCountryCode: boolean): PhoneInfo {
  if (national.length !== 10) return { ...emptyInfo(raw, national, 'INVALID_LENGTH', hadCountryCode), kind: 'mobile' };
  const prefix = national.slice(0, 5);
  const block = MOBILE[Number(prefix) - 9000];
  const allocation: AllocationStatus = !block?.carrier
    ? 'unallocated'
    : block.recalled
      ? 'partially-recalled'
      : 'allocated';
  return {
    raw,
    normalized: national,
    valid: true,
    errorCode: null,
    kind: 'mobile',
    areaCode: null,
    regionId: null,
    blockPrefix: prefix,
    subscriber: national.slice(1),
    carrier: block?.carrier ?? null,
    allocation,
    nationwide: false,
    hadCountryCode,
  };
}

function validateLandline(raw: string, national: string, hadCountryCode: boolean): PhoneInfo {
  const digits = national.slice(1);
  const candidates = AREA_CODES_DESC.filter((area) => digits.startsWith(area));
  if (candidates.length === 0) return emptyInfo(raw, national, 'UNKNOWN_PREFIX', hadCountryCode);

  const build = (area: string, subscriber: string, entry: ExchangeEntry | null): PhoneInfo => ({
    raw,
    normalized: national,
    valid: true,
    errorCode: null,
    kind: 'landline',
    areaCode: area,
    regionId: resolveRegion(area, subscriber.length),
    blockPrefix: entry ? entry.code : subscriber.slice(0, exchangeCodeLength(subscriber.length)),
    subscriber,
    carrier: entry?.carrier ?? null,
    allocation: entry ? 'allocated' : 'unallocated',
    nationwide: entry?.nationwide ?? false,
    hadCountryCode,
  });

  // 1) 已核配局碼：由長區域碼往短比對
  for (const area of candidates) {
    const subscriber = digits.slice(area.length);
    const entry = EXCHANGES_BY_AREA.get(area)?.find(
      (e) => e.length === subscriber.length && subscriber.startsWith(e.code),
    );
    if (entry) return build(area, subscriber, entry);
  }

  // 2) 格式正確但局碼未核配：碼長符合該區域、局碼首碼 2–9，且不會被撥成更長的區域碼
  for (const area of candidates) {
    const subscriber = digits.slice(area.length);
    if (
      AREA_LENGTHS.get(area)?.has(subscriber.length) &&
      /^[2-9]/.test(subscriber) &&
      !collidesWithLongerArea(area, subscriber)
    ) {
      return build(area, subscriber, null);
    }
  }

  return { ...emptyInfo(raw, national, 'INVALID_LENGTH', hadCountryCode), kind: 'landline', areaCode: candidates[0] };
}

/**
 * 驗證並解析單筆台灣電話號碼（手機或市話），支援國內與國際格式輸入
 */
export function validateTaiwanPhone(raw: string): PhoneInfo {
  const { national, hadCountryCode, errorCode } = normalizePhoneInput(raw);
  if (errorCode) return emptyInfo(raw, national, errorCode, hadCountryCode);
  if (!national.startsWith('0')) return emptyInfo(raw, national, 'UNKNOWN_PREFIX', hadCountryCode);
  if (national.startsWith('09')) return validateMobile(raw, national, hadCountryCode);
  if (SPECIAL_SERVICE_PREFIXES.some((p) => national.startsWith(p))) {
    return emptyInfo(raw, national, 'SPECIAL_SERVICE', hadCountryCode);
  }
  return validateLandline(raw, national, hadCountryCode);
}

/* ------------------------------------------------------------------ */
/* 格式化                                                              */
/* ------------------------------------------------------------------ */

const SEPARATOR_CHAR: Record<PhoneSeparator, string> = { dash: '-', space: ' ', none: '' };

/** 市話用戶號碼分組：8→4-4、7→3-4；6 碼與 5 碼（離島、苗栗、台東等）習慣不拆段 */
function splitSubscriber(subscriber: string): string[] {
  if (subscriber.length <= 6) return [subscriber];
  return [subscriber.slice(0, subscriber.length - 4), subscriber.slice(-4)];
}

/** E.164 國際格式（無分隔），例如 +886912345678 */
export function toE164(national: string): string {
  return `+${COUNTRY_CODE}${national.replace(/^0/, '')}`;
}

/**
 * 依「是否含國碼」與分隔符號格式化號碼；info 無效時原樣回傳 normalized
 */
export function formatPhone(info: PhoneInfo, options: PhoneFormatOptions): string {
  if (!info.valid || !info.kind) return info.normalized || info.raw;
  const sep = SEPARATOR_CHAR[options.separator];
  const national = info.normalized;

  let groups: string[];
  if (info.kind === 'mobile') {
    groups = options.countryCode
      ? [national.slice(1, 4), national.slice(4, 7), national.slice(7)]
      : [national.slice(0, 4), national.slice(4, 7), national.slice(7)];
  } else {
    const area = info.areaCode ?? '';
    groups = [options.countryCode ? area : `0${area}`, ...splitSubscriber(info.subscriber ?? '')];
  }

  if (options.countryCode) {
    // 不加分隔時輸出標準 E.164
    return sep ? [`+${COUNTRY_CODE}`, ...groups].join(sep) : toE164(national);
  }
  return groups.join(sep);
}

/* ------------------------------------------------------------------ */
/* 產生                                                                */
/* ------------------------------------------------------------------ */

/**
 * 驗證手機自訂前綴（允許空字串，或 09 開頭最多 5 碼）
 */
export function validateMobilePrefix(rawPrefix: string): MobilePrefixValidation {
  const normalized = toHalfWidth(rawPrefix).replace(/[\s-]+/g, '');
  if (!normalized) return { valid: true, normalized: '', errorCode: null };
  if (!/^\d+$/.test(normalized)) return { valid: false, normalized, errorCode: 'INVALID_CHARS' };
  if (normalized.length > MOBILE_PREFIX_MAX_LENGTH) return { valid: false, normalized, errorCode: 'TOO_LONG' };
  if (!('09'.startsWith(normalized) || normalized.startsWith('09'))) {
    return { valid: false, normalized, errorCode: 'NOT_MOBILE' };
  }
  return { valid: true, normalized, errorCode: null };
}

function mobilePool(options: PhoneGenerateOptions): MobileBlock[] {
  const source = options.source ?? 'allocated';
  const carrier = options.carrier ?? 'all';
  const prefixCheck = validateMobilePrefix(options.mobilePrefix ?? '');
  const prefix = prefixCheck.valid ? prefixCheck.normalized : '';
  return MOBILE.filter((b) => {
    if (prefix && !b.prefix.startsWith(prefix)) return false;
    if (source === 'unallocated') return b.carrier === null;
    if (!b.carrier) return false;
    return carrier === 'all' || b.carrier === carrier;
  });
}

interface LandlineSlot {
  area: string;
  code: string;
  length: number;
}

function regionsFor(regionId: RegionId | 'all' | undefined): RegionDef[] {
  if (!regionId || regionId === 'all') return [...REGIONS];
  const region = getRegion(regionId);
  return region ? [region] : [];
}

function regionLengths(region: RegionDef): number[] {
  const lengths = [...(AREA_LENGTHS.get(region.area) ?? [])];
  return region.length ? lengths.filter((l) => l === region.length) : lengths;
}

const unallocatedCache = new Map<RegionId, LandlineSlot[]>();

/** 區域內未核配、且不與任何已核配局碼或更長區域碼字首重疊的局碼 */
function unallocatedSlots(region: RegionDef): LandlineSlot[] {
  const cached = unallocatedCache.get(region.id);
  if (cached) return cached;
  const allocated = EXCHANGES_BY_AREA.get(region.area) ?? [];
  const slots: LandlineSlot[] = [];
  for (const length of regionLengths(region)) {
    const codeLength = exchangeCodeLength(length);
    const total = 10 ** codeLength;
    for (let n = 0; n < total; n += 1) {
      const code = String(n).padStart(codeLength, '0');
      if (!/^[2-9]/.test(code)) continue;
      if (allocated.some((e) => e.code.startsWith(code) || code.startsWith(e.code))) continue;
      if (collidesWithLongerArea(region.area, code)) continue;
      slots.push({ area: region.area, code, length });
    }
  }
  unallocatedCache.set(region.id, slots);
  return slots;
}

const allocatedCache = new Map<RegionId, LandlineSlot[]>();

/** 區域內已核配的一般局碼（排除全區統一號碼） */
function allocatedSlots(region: RegionDef): LandlineSlot[] {
  const cached = allocatedCache.get(region.id);
  if (cached) return cached;
  const lengths = regionLengths(region);
  const slots = (EXCHANGES_BY_AREA.get(region.area) ?? [])
    .filter((e) => !e.nationwide && lengths.includes(e.length))
    .map((e) => ({ area: e.area, code: e.code, length: e.length }));
  allocatedCache.set(region.id, slots);
  return slots;
}

interface RegionPool {
  /** 抽選權重：該區已核配局碼數，讓「全部地區」的分布貼近實際門號規模 */
  weight: number;
  slots: LandlineSlot[];
}

function landlinePools(options: PhoneGenerateOptions): RegionPool[] {
  const source = options.source ?? 'allocated';
  return regionsFor(options.regionId)
    .map((region) => ({
      weight: Math.max(1, allocatedSlots(region).length),
      slots: source === 'unallocated' ? unallocatedSlots(region) : allocatedSlots(region),
    }))
    .filter((pool) => pool.slots.length > 0);
}

function pickLandlineSlot(pools: RegionPool[], rand: (max: number) => number): LandlineSlot {
  const total = pools.reduce((acc, p) => acc + p.weight, 0);
  let ticket = rand(total);
  for (const pool of pools) {
    if (ticket < pool.weight) return pool.slots[rand(pool.slots.length)];
    ticket -= pool.weight;
  }
  const last = pools[pools.length - 1];
  return last.slots[rand(last.slots.length)];
}

export interface RegionSummary {
  id: RegionId;
  /** 含字首 0 的區碼，例如 02、0836 */
  areaCode: string;
  /** 用戶號碼長度（由長到短） */
  lengths: number[];
  /** 格式範例（國內號碼，使用該區第一個已核配局碼） */
  exampleNational: string;
}

/**
 * 區碼對照表資料：各地區的用戶號碼長度與格式範例
 */
export function getRegionSummaries(): RegionSummary[] {
  return REGIONS.map((region) => {
    const lengths = regionLengths(region).sort((a, b) => b - a);
    const slot = allocatedSlots(region)
      .filter((s) => s.length === lengths[0])
      .sort((a, b) => a.code.localeCompare(b.code))[0];
    const filler = '12345678'.slice(0, (slot?.length ?? 0) - (slot?.code.length ?? 0));
    return {
      id: region.id,
      areaCode: `0${region.area}`,
      lengths,
      exampleNational: slot ? `0${region.area}${slot.code}${filler}` : '',
    };
  });
}

function randomDigits(length: number, rand: (max: number) => number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += String(rand(10));
  return out;
}

/**
 * 依目前條件計算可用號段數量（UI 用來提示「沒有符合條件的號段」）
 */
export function countAvailableBlocks(options: PhoneGenerateOptions): { mobile: number; landline: number } {
  const kind = options.kind ?? 'mobile';
  return {
    mobile: kind === 'landline' ? 0 : mobilePool(options).length,
    landline: kind === 'mobile' ? 0 : landlinePools(options).reduce((acc, p) => acc + p.slots.length, 0),
  };
}

/**
 * 產生單筆號碼；條件下沒有任何可用號段時回傳 null
 */
export function generateSingleTaiwanPhone(options: PhoneGenerateOptions = {}): GeneratedPhoneRecord | null {
  const rand = options.randomInt ?? secureRandomInt;
  const kind = options.kind ?? 'mobile';
  const mobile = kind === 'landline' ? [] : mobilePool(options);
  const landline = kind === 'mobile' ? [] : landlinePools(options);

  let pick: PhoneKind;
  if (mobile.length && landline.length) pick = rand(2) === 0 ? 'mobile' : 'landline';
  else if (mobile.length) pick = 'mobile';
  else if (landline.length) pick = 'landline';
  else return null;

  let national: string;
  if (pick === 'mobile') {
    const block = mobile[rand(mobile.length)];
    national = block.prefix + randomDigits(5, rand);
  } else {
    const slot = pickLandlineSlot(landline, rand);
    national = `0${slot.area}${slot.code}${randomDigits(slot.length - slot.code.length, rand)}`;
  }
  return { national, info: validateTaiwanPhone(national) };
}

/**
 * 批次產生多筆號碼（自動盡量去重）；條件下沒有可用號段時回傳空陣列
 */
export function generateBatchTaiwanPhones(options: PhoneGenerateOptions = {}): GeneratedPhoneRecord[] {
  const count = Math.max(1, Math.min(MAX_BATCH_COUNT, Math.floor(options.count ?? 10)));
  const results: GeneratedPhoneRecord[] = [];
  const seen = new Set<string>();
  const maxAttempts = count * 12;

  for (let attempt = 0; attempt < maxAttempts && results.length < count; attempt += 1) {
    const item = generateSingleTaiwanPhone(options);
    if (!item) return [];
    if (!seen.has(item.national)) {
      seen.add(item.national);
      results.push(item);
    }
  }
  return results;
}

/* ------------------------------------------------------------------ */
/* 批次解析與匯出                                                      */
/* ------------------------------------------------------------------ */

/**
 * 解析多筆驗證文字：以換行、逗號、分號或 Tab 分隔（不以空白切分，保留「02 2345 6789」這類寫法）
 */
export function parseBatchPhoneInput(text: string): string[] {
  return text
    .split(/[\r\n,;\t\uFF0C\uFF1B]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
}

export interface PhoneExportLabels {
  /** CSV 表頭：號碼、國內格式、國際格式、類型、區碼、地區、原始核配業者、號段狀態 */
  csvHeader: readonly string[];
  kind: Record<PhoneKind, string>;
  region: Record<RegionId, string>;
  /** 顯示用業者名稱（含合併註記） */
  carrier: (id: CarrierId) => string;
  allocation: Record<AllocationStatus, string>;
  nationwide: string;
}

function domesticOf(info: PhoneInfo): string {
  return formatPhone(info, { countryCode: false, separator: 'dash' });
}

function regionTextOf(info: PhoneInfo, labels: PhoneExportLabels): string {
  if (info.kind !== 'landline') return '';
  if (info.nationwide) return labels.nationwide;
  return info.regionId ? labels.region[info.regionId] : '';
}

/**
 * 格式化匯出內容（TXT / CSV / JSON）；TXT 依目前顯示格式輸出
 */
export function formatPhoneExport(
  records: GeneratedPhoneRecord[],
  format: 'txt' | 'csv' | 'json',
  formatOptions: PhoneFormatOptions,
  labels: PhoneExportLabels,
): string {
  if (format === 'txt') {
    return records.map((r) => formatPhone(r.info, formatOptions)).join('\n');
  }

  if (format === 'json') {
    return JSON.stringify(
      records.map(({ national, info }) => ({
        number: formatPhone(info, formatOptions),
        national,
        e164: toE164(national),
        kind: info.kind,
        areaCode: info.areaCode ? `0${info.areaCode}` : null,
        region: regionTextOf(info, labels) || null,
        carrier: info.carrier,
        carrierName: info.carrier ? labels.carrier(info.carrier) : null,
        allocation: info.allocation,
        nationwide: info.nationwide,
      })),
      null,
      2,
    );
  }

  // 號碼欄以 ="…" 包住，避免 Excel 吃掉開頭的 0 或把 +886 當成數字
  const quote = (value: string) => `="${value}"`;
  const csvCell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  const rows = records.map(({ national, info }) =>
    [
      quote(formatPhone(info, formatOptions)),
      quote(domesticOf(info)),
      quote(toE164(national)),
      info.kind ? labels.kind[info.kind] : '',
      info.areaCode ? quote(`0${info.areaCode}`) : '',
      csvCell(regionTextOf(info, labels)),
      csvCell(info.carrier ? labels.carrier(info.carrier) : ''),
      info.allocation ? labels.allocation[info.allocation] : '',
    ].join(','),
  );
  return [labels.csvHeader.join(','), ...rows].join('\n');
}
