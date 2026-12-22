/**
 * 工具頁靜態輸出守衛：主元件掛載前不得整頁回傳 null，
 * 否則 next export 產出的 HTML 沒有標題、說明與 FAQ，搜尋引擎只看得到空頁。
 * 只有依賴 localStorage 等瀏覽器狀態的操作區可以等掛載後再顯示。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const appDir = fileURLToPath(new URL('../../app/', import.meta.url));

test('工具主元件掛載前不得整頁回傳 null', () => {
  const clients = readdirSync(appDir, { recursive: true }).filter((file) => file.endsWith('Client.tsx'));
  assert.ok(clients.length > 30, `只掃到 ${clients.length} 個主元件，請檢查路徑`);
  const offenders = clients.filter((file) =>
    /if\s*\(\s*!\s*(isMounted|mounted|isClient|hydrated)\s*\)\s*\{?\s*return\s+null/.test(
      readFileSync(path.join(appDir, file), 'utf8')
    )
  );
  assert.deepEqual(offenders, []);
});
