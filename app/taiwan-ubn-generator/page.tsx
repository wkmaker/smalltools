import type { Metadata } from 'next';
import TaiwanUbnGeneratorClient from './TaiwanUbnGeneratorClient';
import { TRANSLATIONS } from './translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: '台灣統一編號產生器與驗證器 - 支援 2023 財政部新制 mod 5 與舊制 mod 10 線上工具',
  description:
    '免費純前端台灣統一編號產生器與驗證器！完整支援 2023 財政部新制（mod 5）與舊制（mod 10）切換、專測新制邊界碼、第 7 碼為 7 例外規則、自訂前綴、批次匯出 TXT/CSV/JSON 與 8 碼加權檢查碼逐步拆解。',
  keywords:
    '統一編號產生器,台灣統一編號產生器,統編產生器,統編驗證器,統一編號驗證,2023統編新制,統編檢查碼,mod 5 統編,電子發票測試統編,Taiwan UBN generator',
  alternates: {
    canonical: 'https://tools.cjkuo.net/taiwan-ubn-generator/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/taiwan-ubn-generator/',
      en: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
      'x-default': 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
    },
  },
  openGraph: {
    title: '台灣統一編號產生器與驗證器 - 支援 2023 新制 mod 5 與舊制 mod 10',
    description:
      '純前端台灣營利事業統一編號產生與驗證工具，支援 2023 新制 mod 5 / 舊制 mod 10 切換、第 7 碼為 7 例外測試、批次匯出與 8 碼加權驗算拆解。',
    url: 'https://tools.cjkuo.net/taiwan-ubn-generator/',
  },
  twitter: {
    card: 'summary_large_image',
    title: '台灣統一編號產生器與驗證器 - 支援 2023 新制 mod 5 與舊制 mod 10',
    description:
      '純前端台灣營利事業統一編號產生與驗證工具，支援 2023 新制 mod 5 / 舊制 mod 10 切換、第 7 碼為 7 例外測試與 8 碼加權驗算拆解。',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: '台灣統一編號產生器與驗證器',
  url: 'https://tools.cjkuo.net/taiwan-ubn-generator/',
  image: 'https://tools.cjkuo.net/taiwan-ubn-generator/opengraph-image',
  description:
    '純前端台灣營利事業統一編號產生及驗證工具，支援 2023 財政部新制（mod 5）與舊制（mod 10）切換、自訂前綴、第 7 碼為 7 例外測試與 8 碼加權檢查碼拆解。',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS['zh-TW'].faqItems);

export default function TaiwanUbnGeneratorPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, faqJsonLd]) }}
      />
      <TaiwanUbnGeneratorClient lang="zh-TW" />
    </>
  );
}
