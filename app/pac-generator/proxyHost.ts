/**
 * 代理伺服器位址正規化（無 UI 依賴）。
 * PAC 回傳值只接受「主機:埠」，誤填網址（如 http://proxy.corp.com/）會讓瀏覽器略過該代理。
 */

export interface ProxyHostPort {
  host: string;
  port?: number;
}

/**
 * 從使用者輸入或既有 PAC 取出主機與埠，去除協定、帳密、路徑；
 * 支援 "http://p.corp.com/:3128"（主機欄誤填網址後再接上埠號的產物）與 "[::1]:8080"
 */
export function parseProxyHostPort(input: string): ProxyHostPort {
  const s = input
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/*(?=\/)\//i, '')
    .replace(/^[^/@\s]*@/, '');
  const m = /^(\[[^\]\s]+\]|[^\s:/?#]+)(?::(\d+))?(?:[/?#][^\s:]*)?(?::(\d+))?$/.exec(s);
  if (!m) return { host: s.replace(/[/?#].*$/, '') };
  const port = m[2] ?? m[3];
  return port ? { host: m[1], port: parseInt(port, 10) } : { host: m[1] };
}

/**
 * 修正代理字串中誤帶協定或路徑的節點；其餘內容（含一般備援鏈）原樣保留
 */
export function normalizeProxyString(value: string): string {
  if (!value.includes('/')) return value;
  return value
    .split(';')
    .map((part) =>
      part.replace(/^(\s*(?:PROXY|HTTPS?|SOCKS[45]?)\s+)(\S+)(\s*)$/i, (_all, type: string, addr: string, tail: string) => {
        const { host, port } = parseProxyHostPort(addr);
        return `${type}${host}${port ? `:${port}` : ''}${tail}`;
      })
    )
    .join(';');
}
