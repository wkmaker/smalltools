/**
 * 各頁內容最後實質修改日（YYYY-MM-DD），供 sitemap 的 lastModified 使用。
 *
 * - 只在搜尋引擎看得到的內容（文案、標題、Metadata、FAQ、結構化資料）有實質變動時更新，純樣式或邏輯修正不必改。
 * - 不可改用建置時間：每次部署全站都變成「剛更新」，搜尋引擎會忽略這個欄位。
 * - 初始值取自各頁目錄最後一次 commit 的日期。
 */
export const HOME_UPDATED_AT = '2026-12-12';
export const PRIVACY_UPDATED_AT = '2026-12-12';
export const HOURLY_RATE_RANK_UPDATED_AT = '2026-12-15';

/** 工具頁（鍵為 tools-meta 的 href，中英文頁共用同一日期） */
export const TOOL_UPDATED_AT: Record<string, string> = {
  '/compound-interest/': '2026-12-12',
  '/personal-loan/': '2026-12-23',
  '/car-loan/': '2026-12-12',
  '/mortgage-loan/': '2026-12-12',
  '/pledge-calculator/': '2026-12-15',
  '/futures-calculator/': '2026-12-15',
  '/my-salary-calculator/': '2026-12-12',
  '/hourly-rate-calculator/': '2026-12-15',
  '/resignation-calculator/': '2026-12-12',
  '/pregnancy-calculator/': '2026-12-23',
  '/contraction-timer/': '2026-12-15',
  '/kick-counter/': '2026-12-15',
  '/base64/': '2026-12-12',
  '/url/': '2026-12-12',
  '/json/': '2026-12-12',
  '/epoch/': '2026-12-12',
  '/taiwan-id-generator/': '2026-12-12',
  '/credit-card-generator/': '2026-12-12',
  '/taiwan-ubn-generator/': '2026-12-12',
  '/taiwan-phone-generator/': '2026-12-23',
  '/password/': '2026-12-12',
  '/ssl-converter/': '2026-12-15',
  '/cert-generator/': '2026-12-15',
  '/har-cleaner/': '2026-12-12',
  '/checksum-verifier/': '2026-12-15',
  '/dns-dig/': '2026-12-12',
  '/ip-detector/': '2026-12-12',
  '/https-dns-generator/': '2026-12-12',
  '/ip-calculator/': '2026-12-12',
  '/pac-generator/': '2026-12-12',
  '/pac-tester/': '2026-12-12',
  '/har-viewer/': '2026-12-14',
  '/og-generator/': '2026-12-12',
  '/image-processor/': '2026-12-12',
  '/watermark-studio/': '2026-12-15',
  '/pdf-processor/': '2026-12-12',
  '/pdf-compressor/': '2026-12-12',
  '/diff-checker/': '2026-12-12',
  '/text-utility/': '2026-12-12',
  '/qr-generator/': '2026-12-15',
  '/time/': '2026-12-12',
  '/lucky-wheel/': '2026-12-23',
  '/liars-dice/': '2026-12-12',
  '/calendar-split/': '2026-12-12',
  '/screen-capture/': '2026-12-12',
};
