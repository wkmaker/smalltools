export type WatermarkLang = 'zh-TW' | 'en';

export type WatermarkLayoutMode = 'tile' | 'mesh' | 'single';

export type PositionAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type WatermarkPresetId = 'id-card' | 'copyright' | 'confidential' | 'exif-stamp';

export type ExportImageFormat = 'png' | 'jpeg' | 'webp';

export type PreviewBackdrop = 'checker' | 'light' | 'dark';

export interface ExifMetadata {
  /** 拍攝日期 YYYY-MM-DD */
  date?: string;
  /** 拍攝日期時間 YYYY-MM-DD HH:mm */
  dateTime?: string;
  /** 相機廠牌 */
  make?: string;
  /** 相機型號 */
  model?: string;
  /** 合併清理後的相機名稱 */
  camera?: string;
}

export interface TextWatermarkConfig {
  enabled: boolean;
  text: string;
  layout: WatermarkLayoutMode;
  /** 字體大小，以畫布短邊的百分比表示（1.5 ~ 16） */
  fontSizePct: number;
  fontWeight: '400' | '600' | '700' | '800';
  fontFamily: 'sans' | 'serif' | 'mono';
  color: string;
  /** 不透明度 0.05 ~ 1 */
  opacity: number;
  /** 旋轉角度 -180 ~ 180 */
  rotation: number;
  /** 文字描邊/柔和陰影增強可讀性 */
  strokeEnabled: boolean;
  strokeColor: string;
  /** 滿版平鋪與網狀格參數 */
  gapXPct: number;
  gapYPct: number;
  staggered: boolean;
  /** 網狀格線強度（0.1 ~ 0.9，僅網狀格模式生效） */
  meshLineOpacity: number;
  /** 強化防去浮水印模式（確定性微擾動＋雙重反差＋細斜防偽底紋） */
  enhancedMode: boolean;
  /** 單點定位參數 */
  anchor: PositionAnchor;
  /** 手動微調偏移（相對於畫布寬高的百分比，-40 ~ 40） */
  offsetXPct: number;
  offsetYPct: number;
}

export interface LogoWatermarkConfig {
  enabled: boolean;
  /** Logo 圖片 DataURL（未上傳時為 null） */
  dataUrl: string | null;
  fileName: string | null;
  layout: WatermarkLayoutMode;
  /** Logo 寬度，以畫布短邊的百分比表示（5 ~ 60） */
  scalePct: number;
  /** 不透明度 0.05 ~ 1 */
  opacity: number;
  /** 旋轉角度 -180 ~ 180 */
  rotation: number;
  /** 滿版平鋪參數 */
  gapXPct: number;
  gapYPct: number;
  staggered: boolean;
  /** 單點定位參數 */
  anchor: PositionAnchor;
  offsetXPct: number;
  offsetYPct: number;
}

export interface ExportConfig {
  imageFormat: ExportImageFormat;
  /** JPEG / WebP 品質 0.5 ~ 1 */
  quality: number;
  /** 檔名後綴，例如 _watermarked */
  filenameSuffix: string;
}

export type QueueItemStatus = 'ready' | 'processing' | 'done' | 'error';

export interface WatermarkFileItem {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  kind: 'image' | 'pdf';
  /** 圖片寬高（px）或 PDF 第一頁寬高（pt） */
  width: number;
  height: number;
  /** PDF 頁數（圖片為 1） */
  pageCount: number;
  /** 預覽縮圖 ObjectURL / DataURL */
  previewUrl: string;
  exif: ExifMetadata | null;
  status: QueueItemStatus;
  errorMsg?: string;
  outputSize?: number;
}

export interface Point2D {
  x: number;
  y: number;
}
