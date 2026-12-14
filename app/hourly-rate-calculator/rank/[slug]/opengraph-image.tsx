import { ogImageExports } from '@/app/utils/og-generator';
import { createRankOgImage, rankStaticParams } from '../../rankOgImage';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = '全台打工人 PR 評定卡片 - 真實時薪計算器';

export async function generateStaticParams() {
  return rankStaticParams();
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return createRankOgImage(slug, 'zh');
}
