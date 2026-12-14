import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseHarJsonString,
  parseHarDocument,
  normalizeTimings,
  normalizeHttpProtocol,
  inferResourceType,
  filterAndSortEntries,
  formatDurationMs,
  HarParseError,
} from '../../app/har-viewer/engine/parser.ts';
import { buildDiagnosticsReport } from '../../app/har-viewer/engine/diagnostics.ts';
import {
  escapeShellSingleQuote,
  generateCurlCommand,
  buildFilteredHarDocument,
  formatBodyForPreview,
} from '../../app/har-viewer/engine/exporters.ts';
import { generateSampleHar } from '../../app/har-viewer/constants.ts';

test('parseHarJsonString 遇到無效 JSON 或缺少 log.entries 時應拋出對應 HarParseError', () => {
  assert.throws(
    () => parseHarJsonString('{ invalid json'),
    (err) => err instanceof HarParseError && err.code === 'INVALID_JSON'
  );

  assert.throws(
    () => parseHarDocument({ foo: 'bar' }),
    (err) => err instanceof HarParseError && err.code === 'INVALID_HAR_STRUCTURE'
  );

  assert.throws(
    () => parseHarDocument({ log: { entries: [] } }),
    (err) => err instanceof HarParseError && err.code === 'EMPTY_ENTRIES'
  );
});

test('normalizeTimings 應正確處理 HAR 1.2 的負值與 ssl 包含於 connect 的拆分', () => {
  const result = normalizeTimings({
    blocked: -1,
    dns: 15,
    connect: 50,
    ssl: 30,
    send: 2,
    wait: 100,
    receive: 20,
  });

  assert.equal(result.blocked, 0);
  assert.equal(result.dns, 15);
  assert.equal(result.connect, 20); // 50 - 30
  assert.equal(result.ssl, 30);
  assert.equal(result.send, 2);
  assert.equal(result.wait, 100);
  assert.equal(result.receive, 20);
  assert.equal(result.total, 187);
});

test('inferResourceType 應能依 _resourceType、MIME 與副檔名推斷資源類型', () => {
  assert.equal(
    inferResourceType({
      startedDateTime: '',
      time: 10,
      _resourceType: 'fetch',
      request: { method: 'GET', url: 'https://api.test/v1/items' },
      response: { status: 200 },
    }),
    'xhr'
  );

  assert.equal(
    inferResourceType({
      startedDateTime: '',
      time: 10,
      request: { method: 'GET', url: 'https://cdn.test/logo.webp' },
      response: { status: 200, content: { size: 100, mimeType: 'image/webp' } },
    }),
    'image'
  );

  assert.equal(
    inferResourceType({
      startedDateTime: '',
      time: 10,
      request: { method: 'GET', url: 'https://cdn.test/bundle.js?v=1' },
      response: { status: 200 },
    }),
    'script'
  );
});

test('parseHarDocument 解析雙語示範 HAR 應產出正確的總覽統計與時間軸基準', () => {
  const zhSample = generateSampleHar('zh-TW');
  const archive = parseHarDocument(zhSample);

  assert.equal(archive.entries.length, 10);
  assert.equal(archive.summary.totalRequests, 10);
  assert.equal(archive.summary.errorCount, 2); // 504 + 404
  assert.equal(archive.summary.cachedCount, 1); // 304 font
  assert.equal(archive.entries[0].startOffsetMs, 0);
  assert.equal(archive.summary.domContentLoadedMs, 482);
  assert.equal(archive.summary.onLoadMs, 1620);
  assert.ok(archive.summary.uniqueDomains.includes('api.example.com'));
  assert.ok(archive.summary.totalTimelineMs > 1500);
});

test('filterAndSortEntries 應支援狀態碼、類型、網域、關鍵字、正則與多欄位排序', () => {
  const archive = parseHarDocument(generateSampleHar('en'));

  const onlyErrors = filterAndSortEntries(archive.entries, {
    search: '',
    useRegex: false,
    statusGroup: 'all',
    resourceType: 'all',
    domain: 'all',
    onlyErrors: true,
    sortField: 'order',
    sortDirection: 'asc',
  });
  assert.equal(onlyErrors.entries.length, 2);
  assert.equal(onlyErrors.regexError, false);

  const bySlowest = filterAndSortEntries(archive.entries, {
    search: '',
    useRegex: false,
    statusGroup: 'all',
    resourceType: 'all',
    domain: 'all',
    onlyErrors: false,
    sortField: 'time',
    sortDirection: 'desc',
  });
  assert.equal(bySlowest.entries[0].status, 504);

  const invalidRegex = filterAndSortEntries(archive.entries, {
    search: '[unclosed',
    useRegex: true,
    statusGroup: 'all',
    resourceType: 'all',
    domain: 'all',
    onlyErrors: false,
    sortField: 'order',
    sortDirection: 'asc',
  });
  assert.equal(invalidRegex.regexError, true);
  assert.equal(invalidRegex.entries.length, 0);
});

test('buildDiagnosticsReport 應正確識別最慢、最大、失敗與重複請求及網域彙總', () => {
  const archive = parseHarDocument(generateSampleHar('zh-TW'));
  const report = buildDiagnosticsReport(archive.entries, 5);

  assert.equal(report.slowestEntries.length, 5);
  assert.equal(report.slowestEntries[0].status, 504);
  assert.equal(report.largestEntries[0].displayName, 'app.bundle.js');
  assert.equal(report.failedEntries.length, 2);
  assert.equal(report.duplicateGroups.length, 1);
  assert.equal(report.duplicateGroups[0].count, 2);
  assert.ok(report.duplicateGroups[0].url.includes('/v2/user/profile'));
  assert.ok(report.domainStats.length >= 3);
  assert.ok(report.cacheHitRatio > 0);
});

test('generateCurlCommand 應排除 HTTP/2 偽標頭並安全跳脫單引號與 POST payload', () => {
  assert.equal(escapeShellSingleQuote("a'b"), "'a'\\''b'");

  const archive = parseHarDocument(generateSampleHar('zh-TW'));
  const postEntry = archive.entries.find((e) => e.method === 'POST');
  assert.ok(postEntry);

  const curl = generateCurlCommand(postEntry);
  assert.ok(curl.startsWith("curl 'https://pay.example.com:8443/v1/checkout/authorize'"));
  assert.ok(curl.includes("-X 'POST'"));
  assert.ok(curl.includes("--data-raw '"));
  assert.ok(!curl.includes(':method'));
});

test('buildFilteredHarDocument 應只保留篩選後的原始 entry 並維持合法 HAR 結構', () => {
  const raw = generateSampleHar('zh-TW');
  const archive = parseHarDocument(raw);
  const failed = archive.entries.filter((e) => e.isError);

  const exported = buildFilteredHarDocument(raw, archive, failed);
  assert.equal(exported.log.version, '1.2');
  assert.equal(exported.log.entries.length, 2);
  assert.equal(exported.log.entries[0].response.status, 504);
});

test('formatBodyForPreview 應美化 JSON、安全截斷巨量文本並拒絕 SVG 圖片預覽防 XSS', () => {
  const jsonRes = formatBodyForPreview('{"a":1,"b":"ok"}', 'application/json');
  assert.equal(jsonRes.isJson, true);
  assert.ok(jsonRes.text.includes('\n'));

  const pngRes = formatBodyForPreview('AAAA', 'image/png', 'base64');
  assert.equal(pngRes.imageDataUri, 'data:image/png;base64,AAAA');

  const svgRes = formatBodyForPreview('PHN2Zz48L3N2Zz4=', 'image/svg+xml', 'base64');
  assert.equal(svgRes.imageDataUri, null);

  assert.equal(formatDurationMs(0), '0 ms');
  assert.equal(formatDurationMs(450), '450 ms');
  assert.equal(formatDurationMs(1580), '1.58 s');
});

test('normalizeHttpProtocol 與網路端點分析應正確拆解網域、埠號、協定版本與明文 HTTP 警示', () => {
  assert.equal(normalizeHttpProtocol('h3-29'), 'HTTP/3');
  assert.equal(normalizeHttpProtocol('http/2+quic/43'), 'HTTP/3');
  assert.equal(normalizeHttpProtocol('HTTP/2.0'), 'HTTP/2');
  assert.equal(normalizeHttpProtocol('h2'), 'HTTP/2');
  assert.equal(normalizeHttpProtocol('http/1.1'), 'HTTP/1.1');
  assert.equal(normalizeHttpProtocol(''), 'Unknown');

  const archive = parseHarDocument(generateSampleHar('zh-TW'));
  const report = buildDiagnosticsReport(archive.entries, 5);

  // 示範封包包含 HTTP/2, HTTP/3, HTTP/1.1 三種協定
  const protos = report.protocolDistribution.map((p) => p.protocol);
  assert.ok(protos.includes('HTTP/2'));
  assert.ok(protos.includes('HTTP/3'));
  assert.ok(protos.includes('HTTP/1.1'));

  // 示範封包包含 443, 8443, 80 三種埠號
  const ports = report.portDistribution.map((p) => p.port);
  assert.ok(ports.includes('443'));
  assert.ok(ports.includes('8443'));
  assert.ok(ports.includes('80'));

  // 驗證明文 HTTP 與非標準埠偵測
  assert.equal(report.insecureHttpCount, 1);
  const payEndpoint = report.networkEndpoints.find((ep) => ep.domain === 'pay.example.com');
  assert.ok(payEndpoint);
  assert.equal(payEndpoint.hasNonStandardPort, true);
  assert.deepEqual(payEndpoint.ports, ['8443']);

  const cdnEndpoint = report.networkEndpoints.find((ep) => ep.domain === 'cdn.example.com');
  assert.ok(cdnEndpoint);
  assert.equal(cdnEndpoint.hasInsecureHttp, true);
  assert.ok(cdnEndpoint.ports.includes('80'));
  assert.ok(cdnEndpoint.ports.includes('443'));
});
