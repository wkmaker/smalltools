import type {
  FilterState,
  HarDocumentRaw,
  HarEntryRaw,
  HarTimings,
  NormalizedTimings,
  ParsedHarArchive,
  ParsedHarEntry,
  ResourceType,
  StatusGroup,
} from '../types.ts';

export type HarParseErrorCode = 'INVALID_JSON' | 'INVALID_HAR_STRUCTURE' | 'EMPTY_ENTRIES';

export class HarParseError extends Error {
  readonly code: HarParseErrorCode;

  constructor(code: HarParseErrorCode, message: string) {
    super(message);
    this.name = 'HarParseError';
    this.code = code;
  }
}

function clampTiming(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return 0;
  return val;
}

/**
 * 依據 HAR 1.2 規格標準化各階段耗時：
 * 注意：HAR 1.2 中 `ssl` 時間包含在 `connect` 之內（當 connect > 0 且 ssl > 0 且 connect >= ssl 時），
 * 因此畫瀑布流時將純 TCP connect 拆為 `connect - ssl`，避免總寬度重複加總。
 */
export function normalizeTimings(timings?: HarTimings, fallbackTotal = 0): NormalizedTimings {
  const blocked = clampTiming(timings?.blocked);
  const dns = clampTiming(timings?.dns);
  const rawConnect = clampTiming(timings?.connect);
  const ssl = clampTiming(timings?.ssl);
  const connect = ssl > 0 && rawConnect >= ssl ? rawConnect - ssl : rawConnect;
  const send = clampTiming(timings?.send);
  const wait = clampTiming(timings?.wait);
  const receive = clampTiming(timings?.receive);

  const sum = blocked + dns + connect + ssl + send + wait + receive;
  const safeFallback = clampTiming(fallbackTotal);
  const total = sum > 0 ? sum : safeFallback;

  return {
    blocked,
    dns,
    connect,
    ssl,
    send,
    wait,
    receive,
    total,
  };
}

export function inferResourceType(entry: HarEntryRaw): ResourceType {
  const explicit = (entry._resourceType || '').toLowerCase().trim();
  if (explicit === 'xhr' || explicit === 'fetch') return 'xhr';
  if (explicit === 'document') return 'document';
  if (explicit === 'script') return 'script';
  if (explicit === 'stylesheet') return 'stylesheet';
  if (explicit === 'image') return 'image';
  if (explicit === 'font') return 'font';
  if (explicit === 'media') return 'media';

  const mime = (entry.response?.content?.mimeType || '').toLowerCase();
  if (mime.includes('json') || mime.includes('xml') && !mime.includes('html') && !mime.includes('svg')) {
    return 'xhr';
  }
  if (mime.includes('text/html') || mime.includes('application/xhtml')) return 'document';
  if (mime.includes('javascript') || mime.includes('ecmascript')) return 'script';
  if (mime.includes('text/css')) return 'stylesheet';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('font/') || mime.includes('woff') || mime.includes('ttf') || mime.includes('otf')) {
    return 'font';
  }
  if (mime.startsWith('audio/') || mime.startsWith('video/')) return 'media';

  const url = (entry.request?.url || '').toLowerCase().split('?')[0] || '';
  if (url.endsWith('.js') || url.endsWith('.mjs')) return 'script';
  if (url.endsWith('.css')) return 'stylesheet';
  if (/\.(png|jpe?g|gif|webp|avif|svg|ico|bmp)$/.test(url)) return 'image';
  if (/\.(woff2?|ttf|otf|eot)$/.test(url)) return 'font';
  if (/\.(mp4|webm|mp3|ogg|wav|m3u8)$/.test(url)) return 'media';
  if (url.endsWith('.html') || url.endsWith('.htm')) return 'document';

  const method = (entry.request?.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return 'xhr';

  return 'other';
}

/**
 * 正規化 HAR 中的 HTTP 協定版本字串（如 h3 / h3-29 / http/2+quic -> HTTP/3，h2 / HTTP/2.0 -> HTTP/2）
 */
export function normalizeHttpProtocol(rawProtocol: string): string {
  const cleaned = (rawProtocol || '').trim().toLowerCase();
  if (!cleaned) return 'Unknown';
  if (cleaned === 'h3' || cleaned.startsWith('h3-') || cleaned.includes('http/3') || cleaned.includes('quic')) {
    return 'HTTP/3';
  }
  if (cleaned === 'h2' || cleaned === 'h2c' || cleaned.startsWith('http/2') || cleaned.includes('spdy')) {
    return 'HTTP/2';
  }
  if (cleaned.startsWith('http/1.1')) return 'HTTP/1.1';
  if (cleaned.startsWith('http/1.0')) return 'HTTP/1.0';
  if (cleaned.startsWith('http/0.9')) return 'HTTP/0.9';
  return rawProtocol.trim().toUpperCase();
}

function parseUrlParts(rawUrl: string): {
  scheme: string;
  host: string;
  port: string;
  pathname: string;
  displayName: string;
} {
  try {
    const parsed = new URL(rawUrl);
    const scheme = parsed.protocol.replace(':', '').toLowerCase();
    const port =
      parsed.port ||
      (scheme === 'https' || scheme === 'wss'
        ? '443'
        : scheme === 'http' || scheme === 'ws'
        ? '80'
        : '');
    const pathname = parsed.pathname || '/';
    const segments = pathname.split('/').filter(Boolean);
    const lastSeg = segments[segments.length - 1] || pathname;
    const displayName = parsed.search ? `${lastSeg}${parsed.search}` : lastSeg;
    return {
      scheme,
      host: parsed.host || scheme,
      port,
      pathname,
      displayName: displayName || rawUrl,
    };
  } catch {
    return {
      scheme: '',
      host: '(invalid-url)',
      port: '',
      pathname: rawUrl,
      displayName: rawUrl || '(empty)',
    };
  }
}

function computeTransferSize(entry: HarEntryRaw): number {
  const resp = entry.response;
  if (!resp) return 0;
  if (typeof resp._transferSize === 'number' && Number.isFinite(resp._transferSize) && resp._transferSize >= 0) {
    return resp._transferSize;
  }
  const bodySize = typeof resp.bodySize === 'number' && resp.bodySize > 0 ? resp.bodySize : 0;
  const headersSize = typeof resp.headersSize === 'number' && resp.headersSize > 0 ? resp.headersSize : 0;
  if (bodySize > 0 || headersSize > 0) {
    return bodySize + headersSize;
  }
  const contentSize = resp.content?.size;
  return typeof contentSize === 'number' && contentSize > 0 ? contentSize : 0;
}

function computeContentSize(entry: HarEntryRaw): number {
  const contentSize = entry.response?.content?.size;
  if (typeof contentSize === 'number' && Number.isFinite(contentSize) && contentSize >= 0) {
    return contentSize;
  }
  const textLen = entry.response?.content?.text?.length;
  if (typeof textLen === 'number' && textLen > 0) return textLen;
  const bodySize = entry.response?.bodySize;
  return typeof bodySize === 'number' && bodySize > 0 ? bodySize : 0;
}

export function parseHarJsonString(rawText: string): ParsedHarArchive {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new HarParseError('INVALID_JSON', 'Invalid JSON format');
  }

  return parseHarDocument(parsed);
}

export function parseHarDocument(raw: unknown): ParsedHarArchive {
  if (!raw || typeof raw !== 'object' || !('log' in raw)) {
    throw new HarParseError('INVALID_HAR_STRUCTURE', 'Missing root "log" object');
  }

  const doc = raw as Partial<HarDocumentRaw>;
  const log = doc.log;
  if (!log || typeof log !== 'object' || !Array.isArray(log.entries)) {
    throw new HarParseError('INVALID_HAR_STRUCTURE', 'Missing "log.entries" array');
  }

  if (log.entries.length === 0) {
    throw new HarParseError('EMPTY_ENTRIES', 'HAR archive contains zero entries');
  }

  // 第一輪：找出最早請求時間作為時間軸基準 (t = 0)
  const timestamps: number[] = log.entries.map((entry) => {
    const t = Date.parse(entry?.startedDateTime || '');
    return Number.isFinite(t) ? t : 0;
  });

  const validTimestamps = timestamps.filter((t) => t > 0);
  const minTimestampMs = validTimestamps.length > 0 ? Math.min(...validTimestamps) : 0;

  let totalTransferBytes = 0;
  let totalContentBytes = 0;
  let errorCount = 0;
  let cachedCount = 0;
  let maxEndMs = 0;
  let totalDurationSum = 0;
  let totalTtfbSum = 0;
  const domainSet = new Set<string>();

  const entries: ParsedHarEntry[] = log.entries.map((entry, idx) => {
    const startedTimestampMs = timestamps[idx] || minTimestampMs;
    const startOffsetMs = Math.max(0, startedTimestampMs - minTimestampMs);
    const timings = normalizeTimings(entry.timings, entry.time);
    const durationMs = clampTiming(entry.time) > 0 ? clampTiming(entry.time) : timings.total;

    const url = String(entry.request?.url || '');
    const { scheme, host, port, pathname, displayName } = parseUrlParts(url);
    const rawProtocol = String(entry.response?.httpVersion || entry.request?.httpVersion || '');
    const httpProtocol = normalizeHttpProtocol(rawProtocol);
    const status = typeof entry.response?.status === 'number' ? entry.response.status : 0;
    const statusText = String(entry.response?.statusText || '');
    const transferSize = computeTransferSize(entry);
    const contentSize = computeContentSize(entry);

    const isFromCache =
      status === 304 ||
      (status >= 200 &&
        status < 300 &&
        transferSize === 0 &&
        contentSize > 0);
    const isError = status === 0 || status >= 400;

    totalTransferBytes += transferSize;
    totalContentBytes += contentSize;
    if (isError) errorCount++;
    if (isFromCache) cachedCount++;
    totalDurationSum += durationMs;
    totalTtfbSum += timings.wait;
    if (host && host !== '(invalid-url)') {
      domainSet.add(host);
    }

    const endMs = startOffsetMs + durationMs;
    if (endMs > maxEndMs) maxEndMs = endMs;

    return {
      id: `entry-${idx}`,
      index: idx + 1,
      method: String(entry.request?.method || 'GET').toUpperCase(),
      url,
      scheme,
      host,
      port,
      pathname,
      displayName,
      protocol: rawProtocol,
      httpProtocol,
      status,
      statusText,
      mimeType: String(entry.response?.content?.mimeType || ''),
      resourceType: inferResourceType(entry),
      startedDateTime: String(entry.startedDateTime || ''),
      startedTimestampMs,
      startOffsetMs,
      durationMs,
      timings,
      transferSize,
      contentSize,
      serverIPAddress: String(entry.serverIPAddress || ''),
      pageref: String(entry.pageref || ''),
      isFromCache,
      isError,
      requestHeaders: Array.isArray(entry.request?.headers) ? entry.request.headers : [],
      responseHeaders: Array.isArray(entry.response?.headers) ? entry.response.headers : [],
      queryString: Array.isArray(entry.request?.queryString) ? entry.request.queryString : [],
      requestCookies: Array.isArray(entry.request?.cookies) ? entry.request.cookies : [],
      responseCookies: Array.isArray(entry.response?.cookies) ? entry.response.cookies : [],
      postData: entry.request?.postData,
      content: entry.response?.content,
      rawIndex: idx,
    };
  });

  const firstPage = Array.isArray(log.pages) && log.pages.length > 0 ? log.pages[0] : undefined;
  const rawDcl = firstPage?.pageTimings?.onContentLoad;
  const rawLoad = firstPage?.pageTimings?.onLoad;
  const domContentLoadedMs =
    typeof rawDcl === 'number' && Number.isFinite(rawDcl) && rawDcl >= 0 ? rawDcl : null;
  const onLoadMs =
    typeof rawLoad === 'number' && Number.isFinite(rawLoad) && rawLoad >= 0 ? rawLoad : null;

  return {
    entries,
    summary: {
      creatorName: String(log.creator?.name || 'Unknown'),
      creatorVersion: String(log.creator?.version || ''),
      harVersion: String(log.version || '1.2'),
      totalRequests: entries.length,
      errorCount,
      cachedCount,
      totalTransferBytes,
      totalContentBytes,
      totalTimelineMs: maxEndMs,
      avgDurationMs: entries.length > 0 ? totalDurationSum / entries.length : 0,
      avgTtfbMs: entries.length > 0 ? totalTtfbSum / entries.length : 0,
      domContentLoadedMs,
      onLoadMs,
      uniqueDomains: Array.from(domainSet).sort(),
      pagesCount: Array.isArray(log.pages) ? log.pages.length : 0,
    },
    rawLogMeta: {
      version: String(log.version || '1.2'),
      creator: {
        name: String(log.creator?.name || 'Unknown'),
        version: String(log.creator?.version || ''),
      },
      browser: log.browser,
      pages: log.pages,
    },
  };
}

export function matchesStatusGroup(status: number, group: StatusGroup): boolean {
  if (group === 'all') return true;
  if (group === '2xx') return status >= 200 && status < 300;
  if (group === '3xx') return status >= 300 && status < 400;
  if (group === '4xx') return status >= 400 && status < 500;
  if (group === '5xx') return status >= 500 && status < 600;
  if (group === 'error') return status === 0 || status >= 400;
  return true;
}

export function filterAndSortEntries(
  entries: ParsedHarEntry[],
  filter: FilterState
): { entries: ParsedHarEntry[]; regexError: boolean } {
  const query = filter.search.trim();
  let regex: RegExp | null = null;
  let regexError = false;

  if (query && filter.useRegex) {
    try {
      regex = new RegExp(query, 'i');
    } catch {
      regexError = true;
    }
  }

  const lowerQuery = query.toLowerCase();

  const filtered = entries.filter((entry) => {
    if (filter.onlyErrors && !entry.isError) return false;
    if (!matchesStatusGroup(entry.status, filter.statusGroup)) return false;
    if (filter.resourceType !== 'all' && entry.resourceType !== filter.resourceType) return false;
    if (filter.domain && filter.domain !== 'all' && entry.host !== filter.domain) return false;

    if (query) {
      if (filter.useRegex) {
        if (regexError || !regex) return false;
        const matched =
          regex.test(entry.url) ||
          regex.test(entry.method) ||
          regex.test(String(entry.status)) ||
          regex.test(entry.mimeType);
        if (!matched) return false;
      } else {
        const matched =
          entry.url.toLowerCase().includes(lowerQuery) ||
          entry.method.toLowerCase().includes(lowerQuery) ||
          String(entry.status).includes(lowerQuery) ||
          entry.mimeType.toLowerCase().includes(lowerQuery);
        if (!matched) return false;
      }
    }

    return true;
  });

  const dir = filter.sortDirection === 'asc' ? 1 : -1;
  const sorted = [...filtered].sort((a, b) => {
    let diff = 0;
    switch (filter.sortField) {
      case 'time':
        diff = a.durationMs - b.durationMs;
        break;
      case 'size':
        diff = a.transferSize - b.transferSize;
        break;
      case 'status':
        diff = a.status - b.status;
        break;
      case 'ttfb':
        diff = a.timings.wait - b.timings.wait;
        break;
      case 'order':
      default:
        diff = a.index - b.index;
        break;
    }
    return diff !== 0 ? diff * dir : a.index - b.index;
  });

  return { entries: sorted, regexError };
}

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0 ms';
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
