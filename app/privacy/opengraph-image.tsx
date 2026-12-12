import { createOgImage, ogImageExports } from '@/app/utils/og-generator';

export const { dynamic, size, contentType } = ogImageExports;
export const alt = '隱私權說明 - Smalltools 工具庫';

export default async function Image() {
  return createOgImage({
    title: '隱私權說明',
    subtitle: 'PRIVACY POLICY & ZERO-UPLOAD',
    description:
      '100% 純前端本機運算，所有檔案與敏感資料絕不上傳伺服器；\n公開透明的脫敏版流量統計與本機儲存說明。',
    category: '隱私保護',
    accentColor: '#059669',
    badgeList: ['100% 本機運算', '零檔案上傳', '開源透明'],
    lang: 'zh',
  });
}
