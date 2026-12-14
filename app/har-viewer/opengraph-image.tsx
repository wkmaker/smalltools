import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'HAR 檔案解析與檢視器 - HTTP ARCHIVE WATERFALL & NETWORK ANALYZER';

export default async function Image() {
  return createToolOgImage('har-viewer', 'zh');
}
