import type { HarDocumentRaw, HarLang, ResourceType } from './types';

export const MAX_HAR_FILE_BYTES = 150 * 1024 * 1024; // 150 MB 安全上限
export const MAX_BODY_PREVIEW_CHARS = 150_000; // 回應內容預覽安全截斷上限

export const RESOURCE_TYPES: ResourceType[] = [
  'xhr',
  'document',
  'script',
  'stylesheet',
  'image',
  'font',
  'media',
  'other',
];

export const TIMING_PHASE_COLORS = {
  blocked: '#94a3b8',
  dns: '#14b8a6',
  connect: '#f59e0b',
  ssl: '#a855f7',
  send: '#3b82f6',
  wait: '#10b981',
  receive: '#38bdf8',
} as const;

export const SAFE_PREVIEW_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/bmp',
  'image/x-icon',
]);

// 1x1 透明天藍 PNG 像素 (用於示範封包圖片預覽)
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAKklEQVR4nGP4z8BAEmIY1TCqYVTDCNSwdetWUsJgw4YNxJgyqmFUwyAEAAD4mQMVq5gV1AAAAABJRU5ErkJggg==';

export function generateSampleHar(lang: HarLang): HarDocumentRaw {
  const isEn = lang === 'en';
  const baseTime = new Date('2026-10-15T08:30:00.000Z').getTime();
  const iso = (offsetMs: number) => new Date(baseTime + offsetMs).toISOString();

  const pageTitle = isEn
    ? 'ShopFlow Checkout Dashboard'
    : 'ShopFlow 結帳儀表板';

  const productListJson = JSON.stringify(
    {
      status: 'ok',
      currency: isEn ? 'USD' : 'TWD',
      items: isEn
        ? [
            { sku: 'KB-900', name: 'Mechanical Keyboard Pro', price: 149, stock: 18 },
            { sku: 'MS-420', name: 'Ergonomic Wireless Mouse', price: 79, stock: 42 },
          ]
        : [
            { sku: 'KB-900', name: '極致無線機械鍵盤', price: 3290, stock: 18 },
            { sku: 'MS-420', name: '人體工學靜音滑鼠', price: 1580, stock: 42 },
          ],
    },
    null,
    2
  );

  const checkoutPayloadJson = JSON.stringify({
    orderId: 'ORD-20261015-0891',
    couponCode: isEn ? 'WELCOME10' : 'AUTUMN2026',
    shippingMethod: isEn ? 'express' : 'home_delivery',
  });

  const checkoutErrorJson = JSON.stringify(
    {
      error: 'PAYMENT_GATEWAY_TIMEOUT',
      message: isEn
        ? 'Upstream payment service did not respond within 1500ms.'
        : '上游金流服務逾時（超過 1500ms 未回應），請稍後重試。',
      traceId: 'req_9f38b2c1a40e',
    },
    null,
    2
  );

  const profileJson = JSON.stringify(
    {
      userId: 'u_10482',
      displayName: isEn ? 'Alex Chen' : '陳小明',
      tier: isEn ? 'Gold Member' : '黃金會員',
    },
    null,
    2
  );

  return {
    log: {
      version: '1.2',
      creator: { name: 'Chrome DevTools', version: '132.0.0' },
      browser: { name: 'Google Chrome', version: '132.0.0' },
      pages: [
        {
          startedDateTime: iso(0),
          id: 'page_1',
          title: pageTitle,
          pageTimings: {
            onContentLoad: 482,
            onLoad: 1620,
          },
        },
      ],
      entries: [
        {
          pageref: 'page_1',
          startedDateTime: iso(0),
          time: 142.4,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'document',
          request: {
            method: 'GET',
            url: 'https://shop.example.com/checkout?lang=' + (isEn ? 'en' : 'zh-TW'),
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: ':method', value: 'GET' },
              { name: 'Accept', value: 'text/html,application/xhtml+xml' },
              { name: 'User-Agent', value: 'Mozilla/5.0 Chrome/132.0.0.0' },
            ],
            queryString: [{ name: 'lang', value: isEn ? 'en' : 'zh-TW' }],
            cookies: [{ name: 'theme', value: 'dark' }],
            headersSize: 312,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'text/html; charset=utf-8' },
              { name: 'Cache-Control', value: 'no-cache' },
              { name: 'Content-Encoding', value: 'br' },
            ],
            cookies: [{ name: 'ab_bucket', value: 'B', path: '/', secure: true }],
            content: {
              size: 14820,
              mimeType: 'text/html; charset=utf-8',
              text: `<!doctype html><html><head><title>${pageTitle}</title></head><body><main id="app"></main></body></html>`,
            },
            headersSize: 410,
            bodySize: 4920,
            _transferSize: 5330,
          },
          timings: {
            blocked: 4.2,
            dns: 18.5,
            connect: 34.0,
            ssl: 21.0,
            send: 0.7,
            wait: 68.4,
            receive: 16.6,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(118),
          time: 96.8,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'stylesheet',
          request: {
            method: 'GET',
            url: 'https://cdn.example.com/assets/checkout.v4.css',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Accept', value: 'text/css,*/*;q=0.1' }],
            queryString: [],
            cookies: [],
            headersSize: 180,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'text/css; charset=utf-8' },
              { name: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
            ],
            cookies: [],
            content: {
              size: 38400,
              mimeType: 'text/css',
              text: ':root{--brand:#0284c7}.checkout-card{display:grid;gap:1rem}',
            },
            headersSize: 290,
            bodySize: 9850,
            _transferSize: 10140,
          },
          timings: {
            blocked: 2.1,
            dns: 12.0,
            connect: 22.4,
            ssl: 14.2,
            send: 0.3,
            wait: 38.0,
            receive: 22.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(125),
          time: 238.5,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'script',
          request: {
            method: 'GET',
            url: 'https://cdn.example.com/assets/app.bundle.js',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Accept', value: '*/*' }],
            queryString: [],
            cookies: [],
            headersSize: 192,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'application/javascript; charset=utf-8' },
              { name: 'Cache-Control', value: 'public, max-age=31536000' },
            ],
            cookies: [],
            content: {
              size: 412600,
              mimeType: 'application/javascript',
              text: '// ShopFlow checkout bundle v4.2.1\nexport function initCheckout(){return true;}',
            },
            headersSize: 310,
            bodySize: 128400,
            _transferSize: 128710,
          },
          timings: {
            blocked: 3.5,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.5,
            wait: 84.5,
            receive: 150.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(210),
          time: 42.0,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'image',
          request: {
            method: 'GET',
            url: 'https://cdn.example.com/images/brand-badge.png',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Accept', value: 'image/avif,image/webp,image/png,*/*' }],
            queryString: [],
            cookies: [],
            headersSize: 168,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'image/png' },
              { name: 'Cache-Control', value: 'public, max-age=86400' },
            ],
            cookies: [],
            content: {
              size: 162,
              mimeType: 'image/png',
              encoding: 'base64',
              text: SAMPLE_PNG_BASE64,
            },
            headersSize: 240,
            bodySize: 162,
            _transferSize: 402,
          },
          timings: {
            blocked: 1.0,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.2,
            wait: 28.8,
            receive: 12.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(260),
          time: 12.4,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'font',
          request: {
            method: 'GET',
            url: 'https://cdn.example.com/fonts/inter-var.woff2',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Accept', value: '*/*' }],
            queryString: [],
            cookies: [],
            headersSize: 150,
            bodySize: 0,
          },
          response: {
            status: 304,
            statusText: 'Not Modified',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'font/woff2' },
              { name: 'ETag', value: '"woff2-9a81f2"' },
            ],
            cookies: [],
            content: {
              size: 98400,
              mimeType: 'font/woff2',
            },
            headersSize: 185,
            bodySize: 0,
            _transferSize: 185,
          },
          timings: {
            blocked: 1.2,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.2,
            wait: 9.8,
            receive: 1.2,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(370),
          time: 188.2,
          serverIPAddress: '35.201.114.22',
          _resourceType: 'xhr',
          request: {
            method: 'GET',
            url: 'https://api.example.com/v2/cart/items?includeStock=true&region=TW',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Accept', value: 'application/json' },
              { name: 'X-Client-Version', value: '4.2.1' },
            ],
            queryString: [
              { name: 'includeStock', value: 'true' },
              { name: 'region', value: 'TW' },
            ],
            cookies: [{ name: 'cart_id', value: 'crt_84910' }],
            headersSize: 280,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'application/json; charset=utf-8' },
              { name: 'X-Request-Id', value: 'req_11a084e' },
            ],
            cookies: [],
            content: {
              size: productListJson.length,
              mimeType: 'application/json; charset=utf-8',
              text: productListJson,
            },
            headersSize: 260,
            bodySize: productListJson.length,
            _transferSize: 260 + productListJson.length,
          },
          timings: {
            blocked: 2.0,
            dns: 14.2,
            connect: 28.0,
            ssl: 16.5,
            send: 0.6,
            wait: 132.4,
            receive: 11.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(395),
          time: 114.6,
          serverIPAddress: '35.201.114.22',
          _resourceType: 'fetch',
          request: {
            method: 'GET',
            url: 'https://api.example.com/v2/user/profile',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Accept', value: 'application/json' },
              { name: 'X-Client-Version', value: '4.2.1' },
            ],
            queryString: [],
            cookies: [],
            headersSize: 240,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
            cookies: [],
            content: {
              size: profileJson.length,
              mimeType: 'application/json',
              text: profileJson,
            },
            headersSize: 210,
            bodySize: profileJson.length,
            _transferSize: 210 + profileJson.length,
          },
          timings: {
            blocked: 1.6,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.4,
            wait: 105.6,
            receive: 7.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(540),
          time: 118.2,
          serverIPAddress: '35.201.114.22',
          _resourceType: 'fetch',
          request: {
            method: 'GET',
            url: 'https://api.example.com/v2/user/profile',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Accept', value: 'application/json' },
              { name: 'X-Client-Version', value: '4.2.1' },
            ],
            queryString: [],
            cookies: [],
            headersSize: 240,
            bodySize: 0,
          },
          response: {
            status: 200,
            statusText: 'OK',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
            cookies: [],
            content: {
              size: profileJson.length,
              mimeType: 'application/json',
              text: profileJson,
            },
            headersSize: 210,
            bodySize: profileJson.length,
            _transferSize: 210 + profileJson.length,
          },
          timings: {
            blocked: 1.2,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.4,
            wait: 109.6,
            receive: 7.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(690),
          time: 1584.5,
          serverIPAddress: '35.201.114.88',
          _resourceType: 'xhr',
          request: {
            method: 'POST',
            url: 'https://pay.example.com/v1/checkout/authorize',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'application/json' },
              { name: 'Accept', value: 'application/json' },
              { name: 'X-Idempotency-Key', value: 'idem_88201944' },
            ],
            queryString: [],
            cookies: [],
            postData: {
              mimeType: 'application/json',
              text: checkoutPayloadJson,
            },
            headersSize: 320,
            bodySize: checkoutPayloadJson.length,
          },
          response: {
            status: 504,
            statusText: 'Gateway Timeout',
            httpVersion: 'HTTP/2.0',
            headers: [
              { name: 'Content-Type', value: 'application/json; charset=utf-8' },
              { name: 'X-Trace-Id', value: 'req_9f38b2c1a40e' },
            ],
            cookies: [],
            content: {
              size: checkoutErrorJson.length,
              mimeType: 'application/json',
              text: checkoutErrorJson,
            },
            headersSize: 280,
            bodySize: checkoutErrorJson.length,
            _transferSize: 280 + checkoutErrorJson.length,
          },
          timings: {
            blocked: 3.1,
            dns: 19.4,
            connect: 42.0,
            ssl: 24.0,
            send: 1.0,
            wait: 1512.0,
            receive: 7.0,
          },
        },
        {
          pageref: 'page_1',
          startedDateTime: iso(840),
          time: 64.2,
          serverIPAddress: '104.21.48.112',
          _resourceType: 'image',
          request: {
            method: 'GET',
            url: 'https://cdn.example.com/images/missing-promo-banner.webp',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Accept', value: 'image/webp,*/*' }],
            queryString: [],
            cookies: [],
            headersSize: 174,
            bodySize: 0,
          },
          response: {
            status: 404,
            statusText: 'Not Found',
            httpVersion: 'HTTP/2.0',
            headers: [{ name: 'Content-Type', value: 'text/plain; charset=utf-8' }],
            cookies: [],
            content: {
              size: 14,
              mimeType: 'text/plain',
              text: '404 Not Found',
            },
            headersSize: 195,
            bodySize: 14,
            _transferSize: 209,
          },
          timings: {
            blocked: 1.2,
            dns: -1,
            connect: -1,
            ssl: -1,
            send: 0.2,
            wait: 59.8,
            receive: 3.0,
          },
        },
      ],
    },
  };
}
