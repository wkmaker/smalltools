import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = '台灣統一編號產生器 - TAIWAN UBN GENERATOR & VALIDATOR';

export default async function Image() {
  return createToolOgImage('taiwan-ubn-generator', 'zh');
}
