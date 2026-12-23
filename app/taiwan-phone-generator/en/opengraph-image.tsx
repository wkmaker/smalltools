import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'Taiwan Phone Number Generator - TAIWAN PHONE NUMBER GENERATOR & VALIDATOR';

export default async function Image() {
  return createToolOgImage('taiwan-phone-generator', 'en');
}
