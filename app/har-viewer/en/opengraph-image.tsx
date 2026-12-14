import { createToolOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'HAR File Viewer & Analyzer - HTTP ARCHIVE WATERFALL & NETWORK ANALYZER';

export default async function Image() {
  return createToolOgImage('har-viewer', 'en');
}
