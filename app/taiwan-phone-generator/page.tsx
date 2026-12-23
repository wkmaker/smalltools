import type { Metadata } from 'next';
import TaiwanPhoneGeneratorClient from './TaiwanPhoneGeneratorClient';
import { TRANSLATIONS } from './translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: '台灣電話號碼產生器與驗證器 - 手機與市話測試號碼、含或不含 +886 國碼',
  description:
    '免費純前端台灣電話號碼產生器與驗證器！依 NCC 號碼核配資料產生手機與市話測試號碼，可切換含或不含 +886 國碼、依原始核配業者或地區篩選、只用未核配號段的安全模式，並支援批次驗證與 TXT/CSV/JSON 匯出。',
  keywords:
    '台灣電話產生器,電話號碼產生器,手機號碼產生器,台灣手機號碼產生器,市話號碼產生器,電話號碼驗證,+886 格式,E.164,區碼對照表,測試資料,Taiwan phone number generator',
  alternates: {
    canonical: 'https://tools.cjkuo.net/taiwan-phone-generator/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/taiwan-phone-generator/',
      en: 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
      'x-default': 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
    },
  },
  openGraph: {
    title: '台灣電話號碼產生器與驗證器 - 手機與市話、含或不含 +886 國碼',
    description:
      '依 NCC 號碼核配資料產生台灣手機與市話測試號碼，支援 +886 國碼切換、業者與地區篩選、安全號段模式與批次驗證匯出。',
    url: 'https://tools.cjkuo.net/taiwan-phone-generator/',
  },
  twitter: {
    card: 'summary_large_image',
    title: '台灣電話號碼產生器與驗證器 - 手機與市話、含或不含 +886 國碼',
    description:
      '依 NCC 號碼核配資料產生台灣手機與市話測試號碼，支援 +886 國碼切換、業者與地區篩選、安全號段模式與批次驗證。',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: '台灣電話號碼產生器與驗證器',
  url: 'https://tools.cjkuo.net/taiwan-phone-generator/',
  image: 'https://tools.cjkuo.net/taiwan-phone-generator/opengraph-image',
  description:
    '純前端台灣手機與市話測試號碼產生及驗證工具，依 NCC 號碼核配資料，支援 +886 國碼切換、原始核配業者與地區篩選、安全號段模式與批次匯出。',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS['zh-TW'].faqItems);

export default function TaiwanPhoneGeneratorPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, faqJsonLd]) }}
      />
      <TaiwanPhoneGeneratorClient lang="zh-TW" />
    </>
  );
}
