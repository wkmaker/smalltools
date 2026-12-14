import type { Metadata } from 'next';
import HarViewerClient from '../HarViewerClient';
import { TRANSLATIONS } from '../translations';
import { generateFaqSchema } from '@/app/utils/faqSchema';

export const metadata: Metadata = {
  title: {
    absolute:
      'HAR File Viewer & Analyzer - Free Online HTTP Archive Waterfall & Network Debugger | Online Toolbox',
  },
  description:
    'Free client-side HAR file viewer and network analyzer! Visualize multi-phase waterfall timelines, inspect headers & formatted JSON responses, diagnose slow or failed requests, and export cURL or filtered HARs.',
  keywords:
    'HAR viewer,HAR analyzer,HAR parser,HTTP Archive,waterfall timeline,network debugger,TTFB,cURL generator,DevTools HAR',
  alternates: {
    canonical: 'https://tools.cjkuo.net/har-viewer/en/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/har-viewer/',
      en: 'https://tools.cjkuo.net/har-viewer/en/',
      'x-default': 'https://tools.cjkuo.net/har-viewer/en/',
    },
  },
  openGraph: {
    title: 'HAR File Viewer & Analyzer - Free Online HTTP Archive Waterfall & Network Debugger',
    description:
      'Analyze HAR files 100% locally in your browser with waterfall timelines, JSON formatting, bottleneck diagnostics, and cURL export.',
    url: 'https://tools.cjkuo.net/har-viewer/en/',
    siteName: 'Online Toolbox',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HAR File Viewer & Analyzer - Free Online HTTP Archive Waterfall & Network Debugger',
    description:
      'Analyze HAR files 100% locally in your browser with waterfall timelines, JSON formatting, bottleneck diagnostics, and cURL export.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'HAR File Viewer & Analyzer',
  url: 'https://tools.cjkuo.net/har-viewer/en/',
  image: 'https://tools.cjkuo.net/har-viewer/en/opengraph-image',
  description:
    'Free client-side HAR file viewer and network analyzer featuring waterfall timelines, request inspection, and bottleneck diagnostics.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS.en.faqItems);

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function HarViewerEnPage() {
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
      <HarViewerClient lang="en" />
    </>
  );
}
