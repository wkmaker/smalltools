import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = '台灣電話號碼產生器 - TAIWAN PHONE NUMBER GENERATOR & VALIDATOR';

export default async function Image() {
  return createToolOgImage('taiwan-phone-generator', 'zh');
}
