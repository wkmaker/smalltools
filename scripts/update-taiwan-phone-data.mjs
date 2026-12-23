/**
 * 從 NCC 政府開放資料下載電話號碼核配現況，產生台灣電話產生器使用的資料檔。
 *
 * 來源（政府資料開放授權條款第 1 版）：
 * - 行動通信網路業務用戶號碼核配現況 https://data.gov.tw/dataset/7171
 * - 市內交換機局碼核配現況         https://data.gov.tw/dataset/7166
 *
 * NCC 資料更新後執行：node scripts/update-taiwan-phone-data.mjs
 * 產出：app/taiwan-phone-generator/data/ncc-allocations.ts（請勿手改）
 * tests/engine/taiwan-phone-generator.test.mjs 會檢查資料檔的結構與筆數。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, 'app', 'taiwan-phone-generator', 'data', 'ncc-allocations.ts');

const DATASETS = {
  mobile: { id: 7171, title: '行動通信網路業務用戶號碼核配現況' },
  landline: { id: 7166, title: '市內交換機局碼核配現況' },
};

/** 業者全名 → 單字元代碼（與 engine.ts 的 CARRIERS 對應） */
const CARRIER_CODES = {
  中華電信: 'C',
  台灣大哥大: 'T',
  遠傳電信: 'F',
  台灣之星: 'S',
  亞太電信: 'A',
  新世紀資通: 'N',
  台灣固網: 'G',
};

const FETCH_TIMEOUT_MS = 30_000;
const MAX_BYTES = 5 * 1024 * 1024;

async function fetchText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`下載失敗 ${res.status}：${url}`);
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error(`回應超過 ${MAX_BYTES} bytes：${url}`);
  return text.replace(/^\uFEFF/, '');
}

async function resolveDataset(id) {
  const meta = JSON.parse(await fetchText(`https://data.gov.tw/api/v2/rest/dataset/${id}`));
  const result = meta?.result;
  const url = result?.distribution?.find((d) => d.resourceFormat === 'CSV')?.resourceDownloadUrl;
  if (!url) throw new Error(`資料集 ${id} 找不到 CSV 下載網址`);
  return { url, modified: String(result.modifiedDate ?? '').slice(0, 10) };
}

/** 簡易 CSV 解析（NCC 檔案每欄皆以雙引號包住、欄內無換行） */
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return lines.map((line) => {
    const cells = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          quoted = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ',') {
        cells.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur);
    return cells.map((c) => c.trim());
  });
}

function carrierCode(rawName, context) {
  const name = rawName.replace(/（註）$/, '');
  const code = CARRIER_CODES[name];
  if (!code) throw new Error(`未知業者「${rawName}」（${context}），請先在 CARRIER_CODES 與 engine.ts 補上`);
  return code;
}

function buildMobile(rows) {
  const [, ...body] = rows;
  const blocks = new Array(900).fill('-');
  let count = 0;
  for (const [prefix, length, , carrier] of body) {
    if (!/^09\d{3}$/.test(prefix)) continue; // 跳過「註：…」說明列
    if (length !== '10') throw new Error(`行動號碼 ${prefix} 碼長不是 10：${length}`);
    const index = Number(prefix) - 9000;
    if (index < 0 || index >= 900) throw new Error(`行動號碼字首超出 09000–09899：${prefix}`);
    count += 1;
    if (!carrier) continue;
    const code = carrierCode(carrier, prefix);
    // 小寫代表「區塊內部分號碼業經 NCC 收回」
    blocks[index] = carrier.endsWith('（註）') ? code.toLowerCase() : code;
  }
  if (count !== 900) throw new Error(`行動號碼字首應為 900 筆，實得 ${count}`);
  return blocks.join('');
}

function buildLandline(rows) {
  const [, ...body] = rows;
  /** area → `${len}${carrier}` → codes[] */
  const grouped = new Map();
  let count = 0;
  for (const [area, code, length, carrier] of body) {
    if (!/^\d{1,3}$/.test(area) || !/^\d{1,4}$/.test(code) || !/^[5-8]$/.test(length)) {
      throw new Error(`市話資料格式不符：${[area, code, length, carrier].join(',')}`);
    }
    const key = `${length}${carrierCode(carrier, `${area}-${code}`)}`;
    if (!grouped.has(area)) grouped.set(area, new Map());
    const byKey = grouped.get(area);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(code);
    count += 1;
  }
  const out = {};
  for (const area of [...grouped.keys()].sort((a, b) => a.localeCompare(b))) {
    out[area] = [...grouped.get(area).entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, codes]) => `${key}:${codes.sort().join(' ')}`);
  }
  return { out, count };
}

const mobileSrc = await resolveDataset(DATASETS.mobile.id);
const landlineSrc = await resolveDataset(DATASETS.landline.id);
const mobile = buildMobile(parseCsv(await fetchText(mobileSrc.url)));
const landline = buildLandline(parseCsv(await fetchText(landlineSrc.url)));

const landlineLines = Object.entries(landline.out)
  .map(([area, groups]) => `  '${area}': [\n${groups.map((g) => `    '${g}',`).join('\n')}\n  ],`)
  .join('\n');

const content = `/**
 * NCC 電話號碼核配現況（由 scripts/update-taiwan-phone-data.mjs 自動產生，請勿手改）
 *
 * 資料來源：國家通訊傳播委員會，政府資料開放平臺（政府資料開放授權條款第 1 版）
 * - ${DATASETS.mobile.title} https://data.gov.tw/dataset/${DATASETS.mobile.id}（資料更新 ${mobileSrc.modified}）
 * - ${DATASETS.landline.title} https://data.gov.tw/dataset/${DATASETS.landline.id}（資料更新 ${landlineSrc.modified}）
 */

export const NCC_MOBILE_UPDATED = '${mobileSrc.modified}';
export const NCC_LANDLINE_UPDATED = '${landlineSrc.modified}';

/**
 * 行動號碼 5 碼字首 09000–09899 的原始核配業者，第 i 個字元對應字首 09000 + i。
 * '-' 未核配；大寫為業者代碼；小寫代表該區塊內部分號碼已由 NCC 收回。
 */
export const MOBILE_BLOCKS =
${mobile.match(/.{1,100}/g).map((chunk) => `  '${chunk}'`).join(' +\n')};

/** 市話局碼總筆數（供測試比對） */
export const LANDLINE_EXCHANGE_COUNT = ${landline.count};

/**
 * 市話局碼：鍵為不含字首 0 的區域碼；每筆字串為「用戶號碼碼長 + 業者代碼:局碼 局碼 …」。
 */
export const LANDLINE_EXCHANGES: Record<string, readonly string[]> = {
${landlineLines}
};
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, content, 'utf8');
console.log(`已寫入 ${path.relative(root, outFile)}：行動字首 900 筆、市話局碼 ${landline.count} 筆`);
