/**
 * 把真實時薪計算器用到的國旗 SVG 從 country-flag-icons 複製到 public/flags/。
 *
 * 國旗 emoji 在 Windows 只會顯示成兩個英文字母，所以畫面改用靜態 SVG。
 * 只複製資料檔實際用到的代碼（加上台灣），不把整包 260 多面國旗打進網站。
 * 資料檔新增國家後執行：node scripts/copy-flags.mjs
 * tests/engine/hourly-rate-calculator.test.mjs 會檢查每面用到的國旗都已複製。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configDir = path.join(root, 'app', 'hourly-rate-calculator', 'config');
const sourceDir = path.join(root, 'node_modules', 'country-flag-icons', '3x2');
const targetDir = path.join(root, 'public', 'flags');

const REGIONAL_BASE = 0x1f1e6;

function codesFromFlag(flag) {
  const points = Array.from(flag)
    .map((ch) => ch.codePointAt(0))
    .filter((cp) => cp >= REGIONAL_BASE && cp <= REGIONAL_BASE + 25);
  const codes = [];
  for (let i = 0; i + 1 < points.length; i += 2) {
    codes.push(String.fromCharCode(points[i] - REGIONAL_BASE + 65, points[i + 1] - REGIONAL_BASE + 65));
  }
  return codes;
}

const codes = new Set(['TW']);
for (const file of ['global_cost_of_living.json', 'country_suitability.json']) {
  // 掃整個檔案的字串值：flag 欄位與旅遊目的地開頭都有國旗
  const raw = fs.readFileSync(path.join(configDir, file), 'utf-8');
  for (const match of raw.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
    codesFromFlag(match[1]).forEach((code) => codes.add(code));
  }
}

if (!fs.existsSync(sourceDir)) {
  console.error('找不到 country-flag-icons，請先執行 npm install');
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
const missing = [];
for (const code of [...codes].sort()) {
  const src = path.join(sourceDir, `${code}.svg`);
  if (!fs.existsSync(src)) {
    missing.push(code);
    continue;
  }
  fs.copyFileSync(src, path.join(targetDir, `${code}.svg`));
}

console.log(`已複製 ${codes.size - missing.length} 面國旗到 public/flags/`);
if (missing.length > 0) {
  console.error(`country-flag-icons 沒有這些代碼：${missing.join(', ')}`);
  process.exit(1);
}
