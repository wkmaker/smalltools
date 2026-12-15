import type { Metadata } from 'next';
import WatermarkStudioClient from './WatermarkStudioClient';
import { generateFaqSchema } from '@/app/utils/faqSchema';
import { TRANSLATIONS } from './translations';

export const metadata: Metadata = {
  title: '圖片與 PDF 浮水印大師 - 免費線上證件防盜用斜紋、Logo 疊加與 EXIF 批次浮水印',
  description:
    '免費純前端圖片與 PDF 雙層浮水印工具！支援證件防盜用滿版斜紋、作品版權、機密文件印記與 EXIF 拍攝日期相機型號自動帶入，可同時疊加文字與 Logo 並批次打包 ZIP 下載，100% 本機運算不上傳。',
  keywords:
    '浮水印 圖片浮水印 PDF浮水印 證件浮水印 身分證浮水印 防盜用浮水印 批次浮水印 EXIF浮水印 線上加浮水印 watermark studio',
  alternates: {
    canonical: 'https://tools.cjkuo.net/watermark-studio/',
    languages: {
      'zh-TW': 'https://tools.cjkuo.net/watermark-studio/',
      en: 'https://tools.cjkuo.net/watermark-studio/en/',
      'x-default': 'https://tools.cjkuo.net/watermark-studio/en/',
    },
  },
  openGraph: {
    title: '圖片與 PDF 浮水印大師 - 免費線上證件防盜用斜紋、Logo 疊加與 EXIF 批次浮水印',
    description:
      '100% 純前端圖片與 PDF 雙層浮水印工具，支援證件防盜用滿版斜紋、文字＋Logo 雙層疊加、EXIF 拍攝資訊自動帶入與批次 ZIP 下載。',
    url: 'https://tools.cjkuo.net/watermark-studio/',
  },
  twitter: {
    card: 'summary_large_image',
    title: '圖片與 PDF 浮水印大師 - 免費線上證件防盜用斜紋、Logo 疊加與 EXIF 批次浮水印',
    description:
      '100% 純前端圖片與 PDF 雙層浮水印工具，支援證件防盜用滿版斜紋、文字＋Logo 雙層疊加、EXIF 拍攝資訊自動帶入與批次 ZIP 下載。',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: '圖片與 PDF 浮水印大師',
  url: 'https://tools.cjkuo.net/watermark-studio/',
  image: 'https://tools.cjkuo.net/watermark-studio/opengraph-image',
  description:
    '純前端圖片與 PDF 雙層浮水印工具，支援證件防盜用滿版斜紋、作品版權、機密文件印記、EXIF 自動帶入與多檔批次 ZIP 下載。',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'All',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
};

const faqJsonLd = generateFaqSchema(TRANSLATIONS['zh-TW'].faqItems);

export default function WatermarkStudioPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}
      <WatermarkStudioClient lang="zh-TW" />
    </>
  );
}
