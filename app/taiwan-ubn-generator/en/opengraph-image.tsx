import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'Taiwan UBN Generator - TAIWAN UBN GENERATOR & VALIDATOR';

export default async function Image() {
  return createToolOgImage('taiwan-ubn-generator', 'en');
}
