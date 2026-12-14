import type {
  DomainStat,
  DuplicateRequestGroup,
  HarDiagnosticsReport,
  ParsedHarEntry,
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

  return {
    slowestEntries,
    largestEntries,
    failedEntries,
    duplicateGroups,
    domainStats,
    resourceStats,
    statusDistribution,
    cacheHitRatio,
  };
}
