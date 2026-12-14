import { ogImageExports } from '@/app/utils/og-generator';
import { createRankOgImage, rankStaticParams } from '../../../rankOgImage';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'Taiwan Worker PR Rating Card - Real Hourly Rate Calculator';

export async function generateStaticParams() {
  return rankStaticParams();
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return createRankOgImage(slug, 'en');
}
