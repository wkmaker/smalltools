import type { Metadata } from 'next';
import HarViewerClient from './HarViewerClient';
import { TRANSLATIONS } from './translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: 'HAR 檔案解析與檢視器 - 免費線上 HTTP Archive 瀑布流與網路封包分析工具',
  description:
    '免費純前端 HAR 檔案解析與檢視器！支援多階段瀑布流時間軸、標頭與 JSON 回應美化、圖片安全預覽、慢請求與失敗封包診斷，以及一鍵複製 cURL 與匯出篩選後 HAR，100% 本機記憶體運算守護隱私。',
  keywords:
    'HAR解析,HAR檢視器,HAR Viewer,HAR Analyzer,HTTP Archive,瀑布流時間軸,網路封包分析,TTFB,cURL匯出,DevTools',
  alternates: {
    canonical: 'https://tools.cjkuo.net/har-viewer/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/har-viewer/',
      en: 'https://tools.cjkuo.net/har-viewer/en/',
      'x-default': 'https://tools.cjkuo.net/har-viewer/en/',
    },
  },
  openGraph: {
    title: 'HAR 檔案解析與檢視器 - 免費線上 HTTP Archive 瀑布流與網路封包分析工具',
    description:
      '純前端本機解析 HAR 封包！即時繪製瀑布流時間軸、檢視標頭與 JSON 回應、自動診斷效能瓶頸並支援複製 cURL。',
    url: 'https://tools.cjkuo.net/har-viewer/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HAR 檔案解析與檢視器 - 免費線上 HTTP Archive 瀑布流與網路封包分析工具',
    description:
      '純前端本機解析 HAR 封包！即時繪製瀑布流時間軸、檢視標頭與 JSON 回應、自動診斷效能瓶頸並支援複製 cURL。',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'HAR 檔案解析與檢視器',
  url: 'https://tools.cjkuo.net/har-viewer/',
  image: 'https://tools.cjkuo.net/har-viewer/opengraph-image',
  description:
    '免費純前端 HAR 檔案解析與檢視器，提供瀑布流時間軸、請求明細與效能瓶頸診斷，100% 瀏覽器本機運算。',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS['zh-TW'].faqItems);

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function HarViewerPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
        />
      )}
      <HarViewerClient lang="zh-TW" />
    </>
  );
}
