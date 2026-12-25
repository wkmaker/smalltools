/**
 * 備援代理鏈還原與匯入合併（無 UI 依賴）。
 */
import type { ProxyNode, RoutingRule } from './types.ts';
import { formatProxyString } from './engine.ts';
import { parseProxyNodeFromString } from './importer.ts';
import { normalizeProxyString } from './proxyHost.ts';

/**
 * 將以自訂字串保存的備援鏈（如 "PROXY a:80; PROXY b:80; DIRECT"）還原成可編輯的 CHAIN 節點：
 * 各順位對應到代理池中的既有節點，池中沒有的順位補建新節點。
 * 無法無損還原的順位（如未寫埠號）保留原字串，確保輸出不變。
 */
export function expandProxyChains(proxies: ProxyNode[]): ProxyNode[] {
  const result = [...proxies];
  const idByString = new Map<string, string>();
  for (const p of proxies) {
    const formatted = formatProxyString(p, proxies);
    if (!formatted.includes(';') && !idByString.has(formatted)) idByString.set(formatted, p.id);
  }
  const usedIds = new Set(proxies.map((p) => p.id));
  let index = proxies.length;

  const resolveHop = (hop: string): string => {
    if (hop.toUpperCase() === 'DIRECT') return 'DIRECT';
    const existing = idByString.get(hop);
    if (existing) return existing;
    const node = parseProxyNodeFromString(hop, index);
    if (!node || formatProxyString(node) !== hop) return hop;
    while (usedIds.has(node.id)) node.id = `${node.id}_h`;
    index++;
    usedIds.add(node.id);
    idByString.set(hop, node.id);
    result.push(node);
    return node.id;
  };

  proxies.forEach((p, i) => {
    if (p.type === 'CHAIN' || p.type === 'DIRECT' || !p.customString?.includes(';')) return;
    const hops = normalizeProxyString(p.customString)
      .split(';')
      .map((s) => s.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
    if (hops.length === 0) return;
    result[i] = {
      id: p.id,
      name: p.name,
      type: 'CHAIN',
      host: 'cluster',
      port: 8080,
      chainHops: hops.map(resolveHop),
      isConcatFormat: true,
    };
  });
  return result;
}

/**
 * 追加匯入：輸出相同的節點沿用既有節點，並將匯入的規則與備援鏈順位改指向保留下來的節點
 */
export function mergeImportedConfig(
  existing: ProxyNode[],
  imported: { proxies: ProxyNode[]; rules: RoutingRule[] }
): { proxies: ProxyNode[]; rules: RoutingRule[] } {
  const idByString = new Map(existing.map((p) => [formatProxyString(p, existing), p.id]));
  const idMap = new Map<string, string>();
  const added: ProxyNode[] = [];
  for (const p of imported.proxies) {
    const key = formatProxyString(p, imported.proxies);
    const keptId = idByString.get(key);
    if (keptId) {
      idMap.set(p.id, keptId);
    } else {
      idByString.set(key, p.id);
      added.push(p);
    }
  }
  const remap = (id: string) => idMap.get(id) ?? id;
  return {
    proxies: [
      ...existing,
      ...added.map((p) => (p.chainHops ? { ...p, chainHops: p.chainHops.map(remap) } : p)),
    ],
    rules: imported.rules.map((r) => ({ ...r, targetProxy: remap(r.targetProxy) })),
  };
}
