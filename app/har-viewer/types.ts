export type HarLang = 'zh-TW' | 'en';

export interface HarNameValue {
  name: string;
  value: string;
  comment?: string;
}

export interface HarCookie {
  name: string;
  value: string;
  path?: string;
  domain?: string;
  expires?: string;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: string;
  comment?: string;
}

export interface HarPostParam {
  name: string;
  value?: string;
  fileName?: string;
  contentType?: string;
  comment?: string;
}

export interface HarPostData {
  mimeType: string;
  text?: string;
  params?: HarPostParam[];
  comment?: string;
}

export interface HarContent {
  size: number;
  compression?: number;
  mimeType?: string;
  text?: string;
  encoding?: string;
  comment?: string;
}

export interface HarTimings {
  blocked?: number;
  dns?: number;
  connect?: number;
  ssl?: number;
  send?: number;
  wait?: number;
  receive?: number;
  comment?: string;
}

export interface HarPageTimings {
  onContentLoad?: number;
  onLoad?: number;
  comment?: string;
}

export interface HarPage {
  startedDateTime: string;
  id: string;
  title: string;
  pageTimings?: HarPageTimings;
  comment?: string;
}

export interface HarRequest {
  method: string;
  url: string;
  httpVersion?: string;
  cookies?: HarCookie[];
  headers?: HarNameValue[];
  queryString?: HarNameValue[];
  postData?: HarPostData;
  headersSize?: number;
  bodySize?: number;
}

export interface HarResponse {
  status: number;
  statusText?: string;
  httpVersion?: string;
  cookies?: HarCookie[];
  headers?: HarNameValue[];
  content?: HarContent;
  redirectURL?: string;
  headersSize?: number;
  bodySize?: number;
  _transferSize?: number;
}

export interface HarEntryRaw {
  pageref?: string;
  startedDateTime: string;
  time: number;
  request: HarRequest;
  response: HarResponse;
  cache?: Record<string, unknown>;
  timings?: HarTimings;
  serverIPAddress?: string;
  connection?: string;
  _resourceType?: string;
  _priority?: string;
  _initiator?: unknown;
  [key: string]: unknown;
}

export interface HarLogRaw {
  version?: string;
  creator?: { name?: string; version?: string };
  browser?: { name?: string; version?: string };
  pages?: HarPage[];
  entries: HarEntryRaw[];
  comment?: string;
}

export interface HarDocumentRaw {
  log: HarLogRaw;
}

export type ResourceType =
  | 'xhr'
  | 'document'
  | 'script'
  | 'stylesheet'
  | 'image'
  | 'font'
  | 'media'
  | 'other';

export type StatusGroup = 'all' | '2xx' | '3xx' | '4xx' | '5xx' | 'error';

export type SortField = 'order' | 'time' | 'size' | 'status' | 'ttfb';
export type SortDirection = 'asc' | 'desc';

export interface NormalizedTimings {
  blocked: number;
  dns: number;
  connect: number;
  ssl: number;
  send: number;
  wait: number;
  receive: number;
  total: number;
}

export interface ParsedHarEntry {
  id: string;
  index: number;
  method: string;
  url: string;
  scheme: string;
  host: string;
  port: string;
  pathname: string;
  displayName: string;
  protocol: string;
  httpProtocol: string;
  status: number;
  statusText: string;
  mimeType: string;
  resourceType: ResourceType;
  startedDateTime: string;
  startedTimestampMs: number;
  startOffsetMs: number;
  durationMs: number;
  timings: NormalizedTimings;
  transferSize: number;
  contentSize: number;
  serverIPAddress: string;
  pageref: string;
  isFromCache: boolean;
  isError: boolean;
  requestHeaders: HarNameValue[];
  responseHeaders: HarNameValue[];
  queryString: HarNameValue[];
  requestCookies: HarCookie[];
  responseCookies: HarCookie[];
  postData?: HarPostData;
  content?: HarContent;
  rawIndex: number;
}

export interface HarSummaryStats {
  creatorName: string;
  creatorVersion: string;
  harVersion: string;
  totalRequests: number;
  errorCount: number;
  cachedCount: number;
  totalTransferBytes: number;
  totalContentBytes: number;
  totalTimelineMs: number;
  avgDurationMs: number;
  avgTtfbMs: number;
  domContentLoadedMs: number | null;
  onLoadMs: number | null;
  uniqueDomains: string[];
  pagesCount: number;
}

export interface ParsedHarArchive {
  entries: ParsedHarEntry[];
  summary: HarSummaryStats;
  rawLogMeta: {
    version: string;
    creator: { name: string; version: string };
    browser?: { name?: string; version?: string };
    pages?: HarPage[];
  };
}

export interface FilterState {
  search: string;
  useRegex: boolean;
  statusGroup: StatusGroup;
  resourceType: 'all' | ResourceType;
  domain: string;
  onlyErrors: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
}

export interface DomainStat {
  domain: string;
  count: number;
  errorCount: number;
  totalTransferBytes: number;
  totalContentBytes: number;
  totalTimeMs: number;
  avgTimeMs: number;
}

export interface ResourceTypeStat {
  type: ResourceType;
  count: number;
  totalTransferBytes: number;
  totalContentBytes: number;
  totalTimeMs: number;
}

export interface StatusDistribution {
  group: Exclude<StatusGroup, 'all'>;
  count: number;
}

export interface DuplicateRequestGroup {
  key: string;
  method: string;
  url: string;
  count: number;
  totalTransferBytes: number;
  entryIds: string[];
}

export interface DomainNetworkStat {
  domain: string;
  schemes: string[];
  ports: string[];
  protocols: { name: string; count: number }[];
  serverIps: string[];
  count: number;
  errorCount: number;
  totalTransferBytes: number;
  hasInsecureHttp: boolean;
  hasNonStandardPort: boolean;
}

export interface ProtocolStat {
  protocol: string;
  count: number;
  totalTransferBytes: number;
}

export interface PortStat {
  port: string;
  schemes: string[];
  count: number;
  domainsCount: number;
  isNonStandard: boolean;
}

export interface HarDiagnosticsReport {
  slowestEntries: ParsedHarEntry[];
  largestEntries: ParsedHarEntry[];
  failedEntries: ParsedHarEntry[];
  duplicateGroups: DuplicateRequestGroup[];
  domainStats: DomainStat[];
  resourceStats: ResourceTypeStat[];
  statusDistribution: StatusDistribution[];
  cacheHitRatio: number;
  networkEndpoints: DomainNetworkStat[];
  protocolDistribution: ProtocolStat[];
  portDistribution: PortStat[];
  insecureHttpCount: number;
}
