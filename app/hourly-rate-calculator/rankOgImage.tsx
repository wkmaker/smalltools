// app/hourly-rate-calculator/rankOgImage.tsx
// 每個 PR 等級專屬的 OG 預覽圖（建置時靜態產生），貼到 LINE / FB / Threads 會顯示該等級的稱號與語錄。
import { createToolOgImage } from '@/app/utils/og-generator';
import milestoneData from './config/percentile_milestones.json';
import { formatPrCode } from './utils';

export function findMilestoneBySlug(slug: string) {
  const s = slug.toLowerCase();
  return milestoneData.find(
    (m) => m.id.toLowerCase() === s || m.slug.toLowerCase() === s || formatPrCode(m.pr) === s || `pr${m.pr}` === s
  );
}

export function rankStaticParams() {
  return milestoneData.map((m) => ({ slug: formatPrCode(m.pr) }));
}

/** Rank 專屬頁 OG 圖的公開路徑（與 opengraph-image.tsx 的檔案位置一致） */
export function rankOgImagePath(slug: string, lang: 'zh' | 'en'): string {
  return `/hourly-rate-calculator/${lang === 'en' ? 'en/' : ''}rank/${slug}/opengraph-image`;
}

export async function createRankOgImage(slug: string, lang: 'zh' | 'en') {
  const matched = findMilestoneBySlug(slug);
  if (!matched) return createToolOgImage('hourly-rate-calculator', lang);

  const isEn = lang === 'en';
  const label = isEn ? matched.label_en || matched.label : matched.label;
  const desc = isEn ? matched.desc_en || matched.desc : matched.desc;

  return createToolOgImage('hourly-rate-calculator', lang, {
    title: `PR ${matched.pr}｜${label}`,
    subtitle: isEn ? 'Taiwan Worker PR Rating Card' : '全台打工人 PR 評定卡片',
    description: desc,
    badgeList: isEn ? ['Real Hourly Rate', 'Taiwan Salary PR', 'Free Calculator'] : ['真實時薪', '全台薪資 PR', '免費試算'],
  });
}
