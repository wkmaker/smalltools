import type {
  DomainNetworkStat,
  DomainStat,
  DuplicateRequestGroup,
  HarDiagnosticsReport,
  ParsedHarEntry,
  PortStat,
  ProtocolStat,
  ResourceType,
  ResourceTypeStat,
  StatusDistribution,
} from '../types.ts';
import { RESOURCE_TYPES } from '../constants.ts';

export function buildDiagnosticsReport(entries: ParsedHarEntry[], topN = 10): HarDiagnosticsReport {
  const slowestEntries = [...entries]
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, topN);

  const largestEntries = [...entries]
    .sort((a, b) => b.transferSize - a.transferSize)
    .slice(0, topN);

  const failedEntries = entries.filter((e) => e.isError);

  // 重複請求偵測 (依 Method + 完整 URL 分組)
  const dupMap = new Map<string, DuplicateRequestGroup>();
  for (const entry of entries) {
    const key = `${entry.method} ${entry.url}`;
    const existing = dupMap.get(key);
    if (existing) {
      existing.count += 1;
      existing.totalTransferBytes += entry.transferSize;
      existing.entryIds.push(entry.id);
    } else {
      dupMap.set(key, {
        key,
        method: entry.method,
        url: entry.url,
        count: 1,
        totalTransferBytes: entry.transferSize,
        entryIds: [entry.id],
      });
    }
  }
  const duplicateGroups = Array.from(dupMap.values())
    .filter((g) => g.count > 1)
    .sort((a, b) => b.count - a.count || b.totalTransferBytes - a.totalTransferBytes);

  // 網域統計
  const domainMap = new Map<string, DomainStat>();
  for (const entry of entries) {
    const key = entry.host || '(unknown)';
    const existing = domainMap.get(key);
    if (existing) {
      existing.count += 1;
      if (entry.isError) existing.errorCount += 1;
      existing.totalTransferBytes += entry.transferSize;
      existing.totalContentBytes += entry.contentSize;
      existing.totalTimeMs += entry.durationMs;
    } else {
      domainMap.set(key, {
        domain: key,
        count: 1,
        errorCount: entry.isError ? 1 : 0,
        totalTransferBytes: entry.transferSize,
        totalContentBytes: entry.contentSize,
        totalTimeMs: entry.durationMs,
        avgTimeMs: entry.durationMs,
      });
    }
  }
  const domainStats = Array.from(domainMap.values())
    .map((stat) => ({
      ...stat,
      avgTimeMs: stat.count > 0 ? stat.totalTimeMs / stat.count : 0,
    }))
    .sort((a, b) => b.totalTransferBytes - a.totalTransferBytes || b.count - a.count);

  // 資源類型分佈
  const resMap = new Map<ResourceType, ResourceTypeStat>();
  for (const type of RESOURCE_TYPES) {
    resMap.set(type, {
      type,
      count: 0,
      totalTransferBytes: 0,
      totalContentBytes: 0,
      totalTimeMs: 0,
    });
  }
  for (const entry of entries) {
    const stat = resMap.get(entry.resourceType);
    if (stat) {
      stat.count += 1;
      stat.totalTransferBytes += entry.transferSize;
      stat.totalContentBytes += entry.contentSize;
      stat.totalTimeMs += entry.durationMs;
    }
  }
  const resourceStats = Array.from(resMap.values())
    .filter((s) => s.count > 0)
    .sort((a, b) => b.totalTransferBytes - a.totalTransferBytes || b.count - a.count);

  // 狀態碼群組分佈
  const statusCounts = {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0,
    error: 0,
  };
  let cachedCount = 0;

  for (const entry of entries) {
    if (entry.isFromCache) cachedCount += 1;
    if (entry.status >= 200 && entry.status < 300) statusCounts['2xx'] += 1;
    else if (entry.status >= 300 && entry.status < 400) statusCounts['3xx'] += 1;
    else if (entry.status >= 400 && entry.status < 500) statusCounts['4xx'] += 1;
    else if (entry.status >= 500 && entry.status < 600) statusCounts['5xx'] += 1;
    else statusCounts.error += 1;
  }

  const rawStatusDistribution: StatusDistribution[] = [
    { group: '2xx', count: statusCounts['2xx'] },
    { group: '3xx', count: statusCounts['3xx'] },
    { group: '4xx', count: statusCounts['4xx'] },
    { group: '5xx', count: statusCounts['5xx'] },
    { group: 'error', count: statusCounts.error },
  ];
  const statusDistribution = rawStatusDistribution.filter((s) => s.count > 0);

  const cacheHitRatio = entries.length > 0 ? (cachedCount / entries.length) * 100 : 0;

  // 網域 × Port × 協定 × Server IP 深度網路連線分析
  interface EndpointAccumulator {
    domain: string;
    schemes: Set<string>;
    ports: Set<string>;
    protocolCounts: Map<string, number>;
    serverIps: Set<string>;
    count: number;
    errorCount: number;
    totalTransferBytes: number;
  }

  const endpointMap = new Map<string, EndpointAccumulator>();
  const protocolMap = new Map<string, ProtocolStat>();
  const portMap = new Map<
    string,
    { port: string; schemes: Set<string>; count: number; domains: Set<string> }
  >();
  let insecureHttpCount = 0;

  for (const entry of entries) {
    // 使用不含埠號的 hostname 作為網域歸戶鍵，讓同一網域的 80/443/8443 合併顯示
    let hostname = entry.host || '(unknown)';
    try {
      const parsedUrl = new URL(entry.url);
      if (parsedUrl.hostname) hostname = parsedUrl.hostname;
    } catch {
      // 保留原 host
    }

    const scheme = entry.scheme || 'unknown';
    const port = entry.port || '-';
    const proto = entry.httpProtocol || 'Unknown';

    if (scheme === 'http' || scheme === 'ws') {
      insecureHttpCount += 1;
    }

    // 網域歸戶
    let ep = endpointMap.get(hostname);
    if (!ep) {
      ep = {
        domain: hostname,
        schemes: new Set<string>(),
        ports: new Set<string>(),
        protocolCounts: new Map<string, number>(),
        serverIps: new Set<string>(),
        count: 0,
        errorCount: 0,
        totalTransferBytes: 0,
      };
      endpointMap.set(hostname, ep);
    }
    ep.count += 1;
    if (entry.isError) ep.errorCount += 1;
    ep.totalTransferBytes += entry.transferSize;
    if (entry.scheme) ep.schemes.add(entry.scheme);
    if (entry.port) ep.ports.add(entry.port);
    ep.protocolCounts.set(proto, (ep.protocolCounts.get(proto) || 0) + 1);
    if (entry.serverIPAddress) ep.serverIps.add(entry.serverIPAddress);

    // 協定分佈
    const existingProto = protocolMap.get(proto);
    if (existingProto) {
      existingProto.count += 1;
      existingProto.totalTransferBytes += entry.transferSize;
    } else {
      protocolMap.set(proto, {
        protocol: proto,
        count: 1,
        totalTransferBytes: entry.transferSize,
      });
    }

    // Port 分佈
    const existingPort = portMap.get(port);
    if (existingPort) {
      existingPort.count += 1;
      if (entry.scheme) existingPort.schemes.add(entry.scheme);
      existingPort.domains.add(hostname);
    } else {
      portMap.set(port, {
        port,
        schemes: new Set(entry.scheme ? [entry.scheme] : []),
        count: 1,
        domains: new Set([hostname]),
      });
    }
  }

  const networkEndpoints: DomainNetworkStat[] = Array.from(endpointMap.values())
    .map((ep) => {
      const schemes = Array.from(ep.schemes).sort();
      const ports = Array.from(ep.ports).sort((a, b) => Number(a) - Number(b));
      const protocols = Array.from(ep.protocolCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      const serverIps = Array.from(ep.serverIps).sort();

      return {
        domain: ep.domain,
        schemes,
        ports,
        protocols,
        serverIps,
        count: ep.count,
        errorCount: ep.errorCount,
        totalTransferBytes: ep.totalTransferBytes,
        hasInsecureHttp: schemes.includes('http') || schemes.includes('ws'),
        hasNonStandardPort: ports.some((p) => p !== '80' && p !== '443'),
      };
    })
    .sort((a, b) => b.count - a.count || b.totalTransferBytes - a.totalTransferBytes);

  const protocolDistribution: ProtocolStat[] = Array.from(protocolMap.values()).sort(
    (a, b) => b.count - a.count || b.totalTransferBytes - a.totalTransferBytes
  );

  const portDistribution: PortStat[] = Array.from(portMap.values())
    .map((item) => ({
      port: item.port,
      schemes: Array.from(item.schemes).sort(),
      count: item.count,
      domainsCount: item.domains.size,
      isNonStandard: item.port !== '80' && item.port !== '443' && item.port !== '-',
    }))
    .sort((a, b) => b.count - a.count || Number(a.port) - Number(b.port));

  return {
    slowestEntries,
    largestEntries,
    failedEntries,
    duplicateGroups,
    domainStats,
    resourceStats,
    statusDistribution,
    cacheHitRatio,
    networkEndpoints,
    protocolDistribution,
    portDistribution,
    insecureHttpCount,
  };
}
