import type { Metadata } from 'next';
import TaiwanUbnGeneratorClient from '../TaiwanUbnGeneratorClient';
import { TRANSLATIONS } from '../translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: {
    absolute:
      'Taiwan UBN (Tax ID) Generator & Validator - 2023 Mod-5 & Legacy Mod-10 | Online Toolbox',
  },
  description:
    'Free client-side Taiwan Unified Business Number (UBN / GUI Tax ID) generator and validator. Supports the 2023 Ministry of Finance mod-5 rule, legacy mod-10 mode, new-rule-only QA edge testing, 7th-digit-7 exception, and TXT/CSV/JSON batch export.',
  keywords:
    'Taiwan UBN generator,Taiwan tax ID generator,Taiwan Unified Business Number validator,Taiwan GUI number checksum,2023 mod 5 UBN rule,QA test data Taiwan',
  alternates: {
    canonical: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/taiwan-ubn-generator/',
      en: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
      'x-default': 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
    },
  },
  openGraph: {
    title: 'Taiwan UBN (Tax ID) Generator & Validator - 2023 Mod-5 & Legacy Mod-10',
    description:
      'Pure client-side Taiwan Unified Business Number generator & validator with 2023 mod-5 rule support, batch export, and 8-digit checksum breakdown.',
    url: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
    siteName: 'Online Toolbox',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Taiwan UBN (Tax ID) Generator & Validator - 2023 Mod-5 & Legacy Mod-10',
    description:
      'Pure client-side Taiwan Unified Business Number generator & validator with 2023 mod-5 rule support, batch export, and 8-digit checksum breakdown.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Taiwan UBN (Tax ID) Generator & Validator',
  url: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/',
  image: 'https://tools.cjkuo.net/taiwan-ubn-generator/en/opengraph-image',
  description:
    'Pure client-side generator and validator for 8-digit Taiwan Unified Business Numbers (UBN / Tax ID) supporting both the 2023 mod-5 standard and legacy mod-10 compatibility.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS.en.faqItems);

export default function TaiwanUbnGeneratorEnPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, faqJsonLd]) }}
      />
      <TaiwanUbnGeneratorClient lang="en" />
    </>
  );
}
