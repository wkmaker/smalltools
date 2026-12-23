import type { Metadata } from 'next';
import TaiwanPhoneGeneratorClient from '../TaiwanPhoneGeneratorClient';
import { TRANSLATIONS } from '../translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: {
    absolute: 'Taiwan Phone Number Generator & Validator - Mobile & Landline, +886 Format | Online Toolbox',
  },
  description:
    'Free client-side Taiwan phone number generator and validator. Create mobile and landline test numbers from official NCC allocation data, with or without the +886 country code, carrier and region filters, an unallocated-only safe mode, batch validation, and TXT/CSV/JSON export.',
  keywords:
    'Taiwan phone number generator,Taiwan mobile number generator,Taiwan landline number,+886 phone format,Taiwan phone validator,E.164 Taiwan,Taiwan area codes,QA test data Taiwan',
  alternates: {
    canonical: 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/taiwan-phone-generator/',
      en: 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
      'x-default': 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
    },
  },
  openGraph: {
    title: 'Taiwan Phone Number Generator & Validator - Mobile & Landline, +886 Format',
    description:
      'Generate and validate Taiwan mobile and landline test numbers from NCC allocation data, with +886 formatting, carrier and region filters, and a safe unallocated mode.',
    url: 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
    siteName: 'Online Toolbox',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Taiwan Phone Number Generator & Validator - Mobile & Landline, +886 Format',
    description:
      'Generate and validate Taiwan mobile and landline test numbers from NCC allocation data, with +886 formatting, carrier and region filters, and a safe unallocated mode.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Taiwan Phone Number Generator & Validator',
  url: 'https://tools.cjkuo.net/taiwan-phone-generator/en/',
  image: 'https://tools.cjkuo.net/taiwan-phone-generator/en/opengraph-image',
  description:
    'Pure client-side generator and validator for Taiwan mobile and landline numbers based on NCC allocation data, with +886 formatting, carrier and region filters, and a safe unallocated mode.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS.en.faqItems);

export default function TaiwanPhoneGeneratorEnPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, faqJsonLd]) }}
      />
      <TaiwanPhoneGeneratorClient lang="en" />
    </>
  );
}
