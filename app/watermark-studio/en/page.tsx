import type { Metadata } from 'next';
import WatermarkStudioClient from '../WatermarkStudioClient';
import { generateFaqSchema } from '@/app/utils/faqSchema';
import { TRANSLATIONS } from '../translations';

export const metadata: Metadata = {
  title: {
    absolute:
      'Image & PDF Watermark Studio - Free Online Batch Text, Logo & EXIF Watermark Tool | Online Toolbox',
  },
  description:
    'Free 100% client-side image and PDF watermark tool. Protect ID copies with tiled diagonal text, brand photos with dual text + logo layers, auto-insert EXIF dates & camera models, and batch export ZIP without uploading.',
  keywords:
    'watermark tool image watermark pdf watermark batch watermark id card protection logo watermark exif date stamp online free',
  alternates: {
    canonical: 'https://tools.cjkuo.net/watermark-studio/en/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/watermark-studio/',
      en: 'https://tools.cjkuo.net/watermark-studio/en/',
      'x-default': 'https://tools.cjkuo.net/watermark-studio/en/',
    },
  },
  openGraph: {
    title: 'Image & PDF Watermark Studio - Free Online Batch Text, Logo & EXIF Watermark Tool',
    description:
      '100% local in-browser image & PDF watermark tool supporting ID protection tiles, dual text + logo layers, EXIF variables, and batch ZIP export.',
    url: 'https://tools.cjkuo.net/watermark-studio/en/',
    siteName: 'Online Toolbox',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Image & PDF Watermark Studio - Free Online Batch Text, Logo & EXIF Watermark Tool',
    description:
      '100% local in-browser image & PDF watermark tool supporting ID protection tiles, dual text + logo layers, EXIF variables, and batch ZIP export.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Image & PDF Watermark Studio',
  url: 'https://tools.cjkuo.net/watermark-studio/en/',
  image: 'https://tools.cjkuo.net/watermark-studio/en/opengraph-image',
  description:
    'Client-side image and PDF watermark studio supporting ID copy protection, copyright branding, confidential stamps, EXIF auto-variables, dual text + logo layers, and batch ZIP export.',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS.en.faqItems);

export default function WatermarkStudioEnPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}
      <WatermarkStudioClient lang="en" />
    </>
  );
}
