import type { HarDocumentRaw, ParsedHarArchive, ParsedHarEntry } from '../types.ts';
import { MAX_BODY_PREVIEW_CHARS, SAFE_PREVIEW_IMAGE_MIMES } from '../constants.ts';

/**
 * POSIX shell 單引號安全跳脫（將 `'` 轉為 `'\''`）
 */
export function escapeShellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

/**
 * 依據單筆 ParsedHarEntry 產生標準 cURL 指令
 * 自動排除 HTTP/2 偽標頭 (`:method`, `:path` 等) 與 `content-length`
 */
export function generateCurlCommand(entry: ParsedHarEntry): string {
  const parts: string[] = [`curl ${escapeShellSingleQuote(entry.url)}`];

  if (entry.method && entry.method !== 'GET') {
    parts.push(`-X ${escapeShellSingleQuote(entry.method)}`);
  }

  for (const header of entry.requestHeaders) {
    const name = (header.name || '').trim();
    if (!name || name.startsWith(':')) continue;
    if (name.toLowerCase() === 'content-length') continue;
    parts.push(`-H ${escapeShellSingleQuote(`${name}: ${header.value ?? ''}`)}`);
  }

  if (entry.postData?.text) {
    parts.push(`--data-raw ${escapeShellSingleQuote(entry.postData.text)}`);
  } else if (entry.postData?.params && entry.postData.params.length > 0) {
    const encoded = entry.postData.params
      .map((p) => `${encodeURIComponent(p.name)}=${encodeURIComponent(p.value ?? '')}`)
      .join('&');
    parts.push(`--data-raw ${escapeShellSingleQuote(encoded)}`);
  }

  return parts.join(' \\\n  ');
}

/**
 * 將篩選後的請求重新封裝為符合 HAR 1.2 規格的 JSON 物件
 */
export function buildFilteredHarDocument(
  rawDocument: HarDocumentRaw,
  archive: ParsedHarArchive,
  filteredEntries: ParsedHarEntry[]
): HarDocumentRaw {
  const selectedRawEntries = filteredEntries
    .map((e) => rawDocument.log.entries[e.rawIndex])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return {
    log: {
      version: archive.rawLogMeta.version || '1.2',
      creator: {
        name: archive.rawLogMeta.creator.name || 'Smalltools HAR Viewer',
        version: archive.rawLogMeta.creator.version || '1.0',
      },
      ...(archive.rawLogMeta.browser ? { browser: archive.rawLogMeta.browser } : {}),
      ...(archive.rawLogMeta.pages ? { pages: archive.rawLogMeta.pages } : {}),
      entries: selectedRawEntries,
    },
  };
}

export interface FormattedBodyPreview {
  text: string;
  isJson: boolean;
  isTruncated: boolean;
  totalLength: number;
  imageDataUri: string | null;
}

/**
 * 安全格式化 Request/Response Body，支援 JSON 美化、大文本安全截斷、以及白名單圖片預覽（排除 SVG 避免 XSS）
 */
export function formatBodyForPreview(
  text?: string,
  mimeType = '',
  encoding?: string
): FormattedBodyPreview {
  if (!text) {
    return {
      text: '',
      isJson: false,
      isTruncated: false,
      totalLength: 0,
      imageDataUri: null,
    };
  }

  const cleanMime = mimeType.split(';')[0].trim().toLowerCase();

  // 安全圖片預覽（嚴格白名單，排除 image/svg+xml）
  if (encoding === 'base64' && SAFE_PREVIEW_IMAGE_MIMES.has(cleanMime)) {
    return {
      text: text.length > MAX_BODY_PREVIEW_CHARS ? text.slice(0, MAX_BODY_PREVIEW_CHARS) : text,
      isJson: false,
      isTruncated: text.length > MAX_BODY_PREVIEW_CHARS,
      totalLength: text.length,
      imageDataUri: `data:${cleanMime};base64,${text}`,
    };
  }

  const totalLength = text.length;
  const isTruncated = totalLength > MAX_BODY_PREVIEW_CHARS;
  const snippet = isTruncated ? text.slice(0, MAX_BODY_PREVIEW_CHARS) : text;

  // 若為 JSON 且未截斷，嘗試美化縮排
  if (!isTruncated && (cleanMime.includes('json') || snippet.trim().startsWith('{') || snippet.trim().startsWith('['))) {
    try {
      const parsed = JSON.parse(snippet);
      return {
        text: JSON.stringify(parsed, null, 2),
        isJson: true,
        isTruncated: false,
        totalLength,
        imageDataUri: null,
      };
    } catch {
      // 非合法 JSON 則照原文顯示
    }
  }

  return {
    text: snippet,
    isJson: false,
    isTruncated,
    totalLength,
    imageDataUri: null,
  };
}
