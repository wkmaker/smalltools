import type { Metadata } from 'next';
import PrivacyClient from '../PrivacyClient';

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy | Online Toolbox' },
  description:
    'Privacy Policy for Smalltools (tools.cjkuo.net): 100% client-side local processing, minimal anonymized GA4 page-path analytics, local storage usage, and open-source transparency.',
  alternates: {
    canonical: 'https://tools.cjkuo.net/privacy/en/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/privacy/',
      en: 'https://tools.cjkuo.net/privacy/en/',
      'x-default': 'https://tools.cjkuo.net/privacy/',
    },
  },
  openGraph: {
    title: 'Privacy Policy | Smalltools',
    description:
      'Privacy Policy for Smalltools (tools.cjkuo.net): 100% client-side local processing, minimal anonymized GA4 page-path analytics, and local storage usage.',
    url: 'https://tools.cjkuo.net/privacy/en/',
    siteName: 'Online Toolbox',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | Smalltools',
    description:
      'Privacy Policy for Smalltools (tools.cjkuo.net): 100% client-side local processing and open-source transparency.',
  },
};

export default function PrivacyEnPage() {
  return <PrivacyClient lang="en" />;
}
