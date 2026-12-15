import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'Image & PDF Watermark Studio - Batch Text, Logo & EXIF Watermarks';

export default async function Image() {
  return createToolOgImage('watermark-studio', 'en');
}
