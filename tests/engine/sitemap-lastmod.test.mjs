/**
 * sitemap lastmod 契約：每個站內工具都要登記實際內容修改日，且不得使用建置時間，
 * 否則每次部署全站都變「剛更新」，搜尋引擎會忽略 lastmod。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_TOOLS_META } from '../../app/config/tools-meta.ts';
import {
  HOME_UPDATED_AT,
  HOURLY_RATE_RANK_UPDATED_AT,
  PRIVACY_UPDATED_AT,
  TOOL_UPDATED_AT,
} from '../../app/config/page-updated-at.ts';

const isCalendarDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

test('站內工具與修改日登記表一一對應', () => {
  const hrefs = ALL_TOOLS_META.filter((tool) => !tool.isExternal).map((tool) => tool.href);
  assert.ok(hrefs.length > 0);
  assert.deepEqual(Object.keys(TOOL_UPDATED_AT).sort(), [...hrefs].sort());
});

test('修改日皆為有效的 YYYY-MM-DD', () => {
  const dates = { HOME_UPDATED_AT, PRIVACY_UPDATED_AT, HOURLY_RATE_RANK_UPDATED_AT, ...TOOL_UPDATED_AT };
  for (const [key, value] of Object.entries(dates)) assert.ok(isCalendarDate(value), `${key}: ${value}`);
});

test('sitemap.ts 不使用建置時間', () => {
  const source = readFileSync(new URL('../../app/sitemap.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /new Date\(|Date\.now\(/);
});
