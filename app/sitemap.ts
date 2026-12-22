import type { MetadataRoute } from 'next';
import { ALL_TOOLS_META } from './config/tools-meta';
import {
  HOME_UPDATED_AT,
  HOURLY_RATE_RANK_UPDATED_AT,
  PRIVACY_UPDATED_AT,
  TOOL_UPDATED_AT,
} from './config/page-updated-at';
import milestoneData from './hourly-rate-calculator/config/percentile_milestones.json';

export const dynamic = 'force-static';

const BASE_URL = 'https://tools.cjkuo.net';

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: HOME_UPDATED_AT, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${BASE_URL}/en/`, lastModified: HOME_UPDATED_AT, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${BASE_URL}/privacy/`, lastModified: PRIVACY_UPDATED_AT, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/privacy/en/`, lastModified: PRIVACY_UPDATED_AT, changeFrequency: 'yearly', priority: 0.3 },
  ];

  // 工具頁一律由中央註冊表 app/config/tools-meta.ts 推導，新增工具無需再改本檔（跳過外部合作服務卡片）。
  for (const tool of ALL_TOOLS_META) {
    if (tool.isExternal) continue;
    entries.push(
      { url: `${BASE_URL}${tool.href}`, lastModified: TOOL_UPDATED_AT[tool.href], changeFrequency: 'monthly', priority: 0.8 },
      { url: `${BASE_URL}${tool.hrefEn}`, lastModified: TOOL_UPDATED_AT[tool.href], changeFrequency: 'monthly', priority: 0.8 },
    );
  }

  // 時薪計算機百分位里程碑排行頁（雙語）
  for (const m of milestoneData) {
    const prCode = `pr${m.pr < 10 ? '0' + m.pr : m.pr}`;
    entries.push(
      {
        url: `${BASE_URL}/hourly-rate-calculator/rank/${prCode}/`,
        lastModified: HOURLY_RATE_RANK_UPDATED_AT,
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${BASE_URL}/hourly-rate-calculator/en/rank/${prCode}/`,
        lastModified: HOURLY_RATE_RANK_UPDATED_AT,
        changeFrequency: 'monthly',
        priority: 0.6,
      },
    );
  }

  return entries;
}
