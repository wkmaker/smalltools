import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = '圖片與 PDF 浮水印大師 - 證件防盜用、版權與 EXIF 批次浮水印';

export default async function Image() {
  return createToolOgImage('watermark-studio', 'zh');
}
