import type {
  ExifMetadata,
  ExportImageFormat,
  LogoWatermarkConfig,
  Point2D,
  PositionAnchor,
  TextWatermarkConfig,
  WatermarkLang,
  WatermarkPresetId,
} from './types';

/**
 * 格式化日期物件為 YYYY-MM-DD 與 YYYY-MM-DD HH:mm
 */
export function formatDateParts(date: Date): { date: string; dateTime: string } {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return {
    date: `${y}-${m}-${d}`,
    dateTime: `${y}-${m}-${d} ${hh}:${mm}`,
  };
}

/**
 * 將 EXIF 標準時間字串 "YYYY:MM:DD HH:MM:SS" 轉為可讀日期與日期時間
 */
export function parseExifDateString(raw: string): { date: string; dateTime: string } | null {
  const cleaned = raw.trim().replace(/\0+$/g, '');
  const match = /^(\d{4}):(\d{2}):(\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(cleaned);
  if (!match) return null;
  const [, year, month, day, hour = '00', minute = '00'] = match;
  if (year === '0000' || month === '00' || day === '00') return null;
  return {
    date: `${year}-${month}-${day}`,
    dateTime: `${year}-${month}-${day} ${hour}:${minute}`,
  };
}

/**
 * 清理並合併相機 Make / Model，避免出現 "NIKON CORPORATION NIKON Z 6" 這類重複前綴
 */
export function formatCameraName(make?: string, model?: string): string | undefined {
  const cleanMake = (make || '').replace(/\0/g, '').trim();
  const cleanModel = (model || '').replace(/\0/g, '').trim();
  if (!cleanMake && !cleanModel) return undefined;
  if (!cleanMake) return cleanModel;
  if (!cleanModel) return cleanMake;

  const firstWordOfMake = cleanMake.split(/\s+/)[0].toLowerCase();
  if (cleanModel.toLowerCase().startsWith(firstWordOfMake)) {
    return cleanModel;
  }
  return `${cleanMake} ${cleanModel}`;
}

function readAsciiString(view: DataView, offset: number, length: number): string {
  const maxEnd = Math.min(view.byteLength, offset + length);
  let out = '';
  for (let i = offset; i < maxEnd; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readIfdStringValue(
  view: DataView,
  entryOffset: number,
  tiffStart: number,
  littleEndian: boolean
): string | null {
  if (entryOffset + 12 > view.byteLength) return null;
  const type = view.getUint16(entryOffset + 2, littleEndian);
  const count = view.getUint32(entryOffset + 4, littleEndian);
  if (type !== 2 || count === 0) return null; // Type 2 = ASCII

  if (count <= 4) {
    return readAsciiString(view, entryOffset + 8, count);
  }
  const valueOffset = view.getUint32(entryOffset + 8, littleEndian);
  const absOffset = tiffStart + valueOffset;
  if (absOffset < 0 || absOffset >= view.byteLength) return null;
  return readAsciiString(view, absOffset, count);
}

/**
 * 純前端零依賴 JPEG APP1 EXIF 解析器
 * 精準提取拍攝日期時間 (DateTimeOriginal / DateTimeDigitized / DateTime) 與相機 Make / Model
 */
export function parseJpegExif(buffer: ArrayBuffer): ExifMetadata | null {
  if (!buffer || buffer.byteLength < 12) return null;
  const view = new DataView(buffer);

  // 檢查 JPEG SOI 標頭 0xFFD8
  if (view.getUint16(0, false) !== 0xffd8) return null;

  let offset = 2;
  const maxLen = view.byteLength;

  while (offset + 4 <= maxLen) {
    if (view.getUint8(offset) !== 0xff) break;
    // 跳過連續 padding 0xFF
    while (offset < maxLen && view.getUint8(offset) === 0xff) {
      offset++;
    }
    if (offset >= maxLen) break;

    const marker = view.getUint8(offset);
    offset++;

    // SOS (0xDA) 或 EOI (0xD9) 表示進入影像資料或結尾，無需再往下掃描
    if (marker === 0xda || marker === 0xd9) break;
    // 無長度的獨立標記 RST0~RST7 / TEM
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;

    if (offset + 2 > maxLen) break;
    const segmentLength = view.getUint16(offset, false);
    if (segmentLength < 2 || offset + segmentLength > maxLen) break;

    // APP1 (0xE1)
    if (marker === 0xe1 && segmentLength >= 16) {
      const exifHeader = readAsciiString(view, offset + 2, 6);
      if (exifHeader === 'Exif') {
        const tiffStart = offset + 8;
        if (tiffStart + 8 > maxLen) return null;

        const byteOrder = view.getUint16(tiffStart, false);
        const littleEndian = byteOrder === 0x4949;
        if (!littleEndian && byteOrder !== 0x4d4d) return null;
        if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) return null;

        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
        const ifd0Start = tiffStart + firstIfdOffset;
        if (ifd0Start + 2 > maxLen) return null;

        let make: string | undefined;
        let model: string | undefined;
        let dateTimeFallback: string | undefined;
        let exifIfdPointer: number | null = null;

        const ifd0Entries = view.getUint16(ifd0Start, littleEndian);
        for (let i = 0; i < ifd0Entries; i++) {
          const entryOffset = ifd0Start + 2 + i * 12;
          if (entryOffset + 12 > maxLen) break;
          const tag = view.getUint16(entryOffset, littleEndian);
          if (tag === 0x010f) {
            make = readIfdStringValue(view, entryOffset, tiffStart, littleEndian) || undefined;
          } else if (tag === 0x0110) {
            model = readIfdStringValue(view, entryOffset, tiffStart, littleEndian) || undefined;
          } else if (tag === 0x0132) {
            dateTimeFallback = readIfdStringValue(view, entryOffset, tiffStart, littleEndian) || undefined;
          } else if (tag === 0x8769) {
            exifIfdPointer = view.getUint32(entryOffset + 8, littleEndian);
          }
        }

        let dateTimeOriginal: string | undefined;
        let dateTimeDigitized: string | undefined;

        if (exifIfdPointer !== null) {
          const exifIfdStart = tiffStart + exifIfdPointer;
          if (exifIfdStart + 2 <= maxLen) {
            const exifEntries = view.getUint16(exifIfdStart, littleEndian);
            for (let i = 0; i < exifEntries; i++) {
              const entryOffset = exifIfdStart + 2 + i * 12;
              if (entryOffset + 12 > maxLen) break;
              const tag = view.getUint16(entryOffset, littleEndian);
              if (tag === 0x9003) {
                dateTimeOriginal = readIfdStringValue(view, entryOffset, tiffStart, littleEndian) || undefined;
              } else if (tag === 0x9004) {
                dateTimeDigitized = readIfdStringValue(view, entryOffset, tiffStart, littleEndian) || undefined;
              }
            }
          }
        }

        const rawDate = dateTimeOriginal || dateTimeDigitized || dateTimeFallback;
        const parsedDate = rawDate ? parseExifDateString(rawDate) : null;
        const camera = formatCameraName(make, model);

        if (!parsedDate && !camera) return null;
        return {
          date: parsedDate?.date,
          dateTime: parsedDate?.dateTime,
          make,
          model,
          camera,
        };
      }
    }

    offset += segmentLength;
  }

  return null;
}

/**
 * 去除副檔名，取得純檔名
 */
export function stripExtension(fileName: string): string {
  const cleaned = fileName.trim();
  const lastDot = cleaned.lastIndexOf('.');
  if (lastDot <= 0) return cleaned || 'file';
  return cleaned.slice(0, lastDot);
}

/**
 * 智慧變數範本替換引擎
 * 支援 {date}、{datetime}、{today}、{camera}、{filename}
 * 當 {camera} 不存在時，會自動清理緊鄰的孤立分隔符號（如 " · " 或 " | "）
 */
export function resolveWatermarkText(
  template: string,
  options: {
    exif?: ExifMetadata | null;
    fileName?: string;
    now?: Date;
  }
): string {
  if (!template) return '';
  const nowParts = formatDateParts(options.now ?? new Date());
  const dateVal = options.exif?.date || nowParts.date;
  const dateTimeVal = options.exif?.dateTime || nowParts.dateTime;
  const cameraVal = options.exif?.camera || '';
  const baseName = options.fileName ? stripExtension(options.fileName) : '';

  let result = template
    .replace(/\{date\}/gi, dateVal)
    .replace(/\{datetime\}/gi, dateTimeVal)
    .replace(/\{today\}/gi, nowParts.date)
    .replace(/\{filename\}/gi, baseName);

  if (cameraVal) {
    result = result.replace(/\{camera\}/gi, cameraVal);
  } else {
    // 若無相機資訊，連同緊鄰的分隔符號一起移除，避免殘留 " · 2026-12-15"
    result = result
      .replace(/\{camera\}\s*[·|/\-—]\s*/gi, '')
      .replace(/\s*[·|/\-—]\s*\{camera\}/gi, '')
      .replace(/\{camera\}/gi, '');
  }

  return result
    .split('\n')
    .map((line) => line.replace(/\s{2,}/g, ' ').trim())
    .join('\n')
    .trim();
}

/**
 * 計算九宮格單點浮水印的中心座標（含安全留白與使用者偏移微調）
 */
export function computeAnchorPosition(
  canvasWidth: number,
  canvasHeight: number,
  itemWidth: number,
  itemHeight: number,
  anchor: PositionAnchor,
  offsetXPct: number = 0,
  offsetYPct: number = 0
): Point2D {
  const safePadX = Math.max(24, canvasWidth * 0.04);
  const safePadY = Math.max(24, canvasHeight * 0.04);

  const halfW = itemWidth / 2;
  const halfH = itemHeight / 2;

  let x = canvasWidth / 2;
  let y = canvasHeight / 2;

  if (anchor.endsWith('left')) {
    x = safePadX + halfW;
  } else if (anchor.endsWith('right')) {
    x = canvasWidth - safePadX - halfW;
  }

  if (anchor.startsWith('top')) {
    y = safePadY + halfH;
  } else if (anchor.startsWith('bottom')) {
    y = canvasHeight - safePadY - halfH;
  }

  x += (canvasWidth * offsetXPct) / 100;
  y += (canvasHeight * offsetYPct) / 100;

  return { x, y };
}

/**
 * 計算滿版平鋪網格所有中心座標（以對角線涵蓋範圍防旋轉露白角，並支援交錯磚牆排列）
 */
export function computeTilePositions(
  canvasWidth: number,
  canvasHeight: number,
  stepX: number,
  stepY: number,
  staggered: boolean
): Point2D[] {
  const safeStepX = Math.max(32, stepX);
  const safeStepY = Math.max(32, stepY);

  const diag = Math.hypot(canvasWidth, canvasHeight);
  const halfSpan = diag * 0.72;
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  const cols = Math.min(40, Math.ceil((halfSpan * 2) / safeStepX) + 2);
  const rows = Math.min(40, Math.ceil((halfSpan * 2) / safeStepY) + 2);

  const startCol = -Math.floor(cols / 2);
  const endCol = Math.ceil(cols / 2);
  const startRow = -Math.floor(rows / 2);
  const endRow = Math.ceil(rows / 2);

  const points: Point2D[] = [];
  for (let r = startRow; r <= endRow; r++) {
    const rowShift = staggered && Math.abs(r) % 2 === 1 ? safeStepX * 0.5 : 0;
    for (let c = startCol; c <= endCol; c++) {
      points.push({
        x: centerX + c * safeStepX + rowShift,
        y: centerY + r * safeStepY,
      });
    }
  }
  return points;
}

/**
 * 取得四大使用情境的雙語預設組態
 */
export function getPresetConfigs(
  presetId: WatermarkPresetId,
  lang: WatermarkLang
): { text: TextWatermarkConfig; logoPatch?: Partial<LogoWatermarkConfig> } {
  const isEn = lang === 'en';

  switch (presetId) {
    case 'id-card':
      return {
        text: {
          enabled: true,
          text: isEn
            ? 'FOR VERIFICATION ONLY · INVALID FOR OTHER USE · {today}'
            : '僅供 ＿＿＿ 申辦使用，他用無效 · {today}',
          layout: 'tile',
          fontSizePct: 3.4,
          fontWeight: '700',
          fontFamily: 'sans',
          color: '#dc2626',
          opacity: 0.34,
          rotation: -30,
          strokeEnabled: true,
          strokeColor: '#ffffff',
          gapXPct: 14,
          gapYPct: 14,
          staggered: true,
          meshLineOpacity: 0.42,
          enhancedMode: false,
          anchor: 'center',
          offsetXPct: 0,
          offsetYPct: 0,
        },
      };

    case 'copyright':
      return {
        text: {
          enabled: true,
          text: isEn ? 'Copyright Your Name · {date}' : '作品版權所有 · {date}',
          layout: 'single',
          fontSizePct: 3.8,
          fontWeight: '600',
          fontFamily: 'sans',
          color: '#ffffff',
          opacity: 0.82,
          rotation: 0,
          strokeEnabled: true,
          strokeColor: '#0f172a',
          gapXPct: 18,
          gapYPct: 18,
          staggered: true,
          meshLineOpacity: 0.35,
          enhancedMode: false,
          anchor: 'bottom-right',
          offsetXPct: 0,
          offsetYPct: 0,
        },
      };

    case 'confidential':
      return {
        text: {
          enabled: true,
          text: isEn ? 'CONFIDENTIAL · INTERNAL USE ONLY' : '機密文件 CONFIDENTIAL · 禁止外流',
          layout: 'tile',
          fontSizePct: 4.5,
          fontWeight: '800',
          fontFamily: 'sans',
          color: '#b91c1c',
          opacity: 0.24,
          rotation: -35,
          strokeEnabled: false,
          strokeColor: '#ffffff',
          gapXPct: 18,
          gapYPct: 20,
          staggered: true,
          meshLineOpacity: 0.4,
          enhancedMode: false,
          anchor: 'center',
          offsetXPct: 0,
          offsetYPct: 0,
        },
      };

    case 'exif-stamp':
      return {
        text: {
          enabled: true,
          text: isEn ? 'SHOT ON {camera} · {datetime}' : '{camera} · 拍攝於 {datetime}',
          layout: 'single',
          fontSizePct: 3.2,
          fontWeight: '600',
          fontFamily: 'mono',
          color: '#ffffff',
          opacity: 0.9,
          rotation: 0,
          strokeEnabled: true,
          strokeColor: '#0f172a',
          gapXPct: 18,
          gapYPct: 18,
          staggered: false,
          meshLineOpacity: 0.35,
          enhancedMode: false,
          anchor: 'bottom-left',
          offsetXPct: 0,
          offsetYPct: 0,
        },
      };
  }
}

export function getDefaultLogoConfig(): LogoWatermarkConfig {
  return {
    enabled: false,
    dataUrl: null,
    fileName: null,
    layout: 'single',
    scalePct: 16,
    opacity: 0.82,
    rotation: 0,
    gapXPct: 20,
    gapYPct: 20,
    staggered: true,
    anchor: 'bottom-right',
    offsetXPct: 0,
    offsetYPct: 0,
  };
}

/**
 * 依據原始檔名、檔案類型與匯出格式產生安全輸出檔名
 */
export function buildOutputFilename(
  originalName: string,
  kind: 'image' | 'pdf',
  imageFormat: ExportImageFormat,
  suffix: string = '_watermarked'
): string {
  const base = stripExtension(originalName).replace(/[<>:"/\\|?*]/g, '_');
  const safeSuffix = suffix.replace(/[<>:"/\\|?*]/g, '');
  const ext = kind === 'pdf' ? 'pdf' : imageFormat === 'jpeg' ? 'jpg' : imageFormat;
  return `${base}${safeSuffix}.${ext}`;
}

/**
 * 批次打包 ZIP 時防重名去重
 */
export function deduplicateFilenames(names: string[]): string[] {
  const used = new Map<string, number>();
  return names.map((raw) => {
    const key = raw.toLowerCase();
    const count = used.get(key) ?? 0;
    used.set(key, count + 1);
    if (count === 0) return raw;

    const lastDot = raw.lastIndexOf('.');
    if (lastDot <= 0) return `${raw} (${count + 1})`;
    return `${raw.slice(0, lastDot)} (${count + 1})${raw.slice(lastDot)}`;
  });
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * 確定性偽隨機數產生器（輸入索引與鹽值，穩定回傳 [0, 1)）
 * 用於強化防去浮水印模式的節點微擾動，確保即時預覽與原解析度匯出 100% 一致不跳動
 */
export function seededUnit(index: number, salt: number = 1337): number {
  let h = Math.imul(index ^ salt, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = h ^ (h >>> 13);
  return (h >>> 0) / 4294967296;
}

