import { createOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = 'Privacy Policy - Smalltools';

export default async function Image() {
  return createOgImage({
    title: 'Privacy Policy',
    subtitle: 'CLIENT-SIDE & ZERO-UPLOAD',
    description:
      '100% client-side local processing — your files and sensitive data never leave your browser.\nTransparent anonymized analytics and local storage disclosure.',
    category: 'Privacy First',
    accentColor: '#059669',
    badgeList: ['100% Client-Side', 'Zero Upload', 'Open Source'],
    lang: 'en',
  });
}
