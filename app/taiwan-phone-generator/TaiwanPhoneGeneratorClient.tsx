'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ToolLayout from '@/app/components/ToolLayout';
import FaqSection from '@/app/components/FaqSection';
import { downloadBlob } from '@/app/utils/downloadBlob';
import styles from './taiwan-phone-generator.module.css';
import { TRANSLATIONS } from './translations';
import PhoneDetailPanel from './components/PhoneDetailPanel';
import AreaCodeTable from './components/AreaCodeTable';
import { SegmentedButtons, StatusBadge, carrierText as carrierLabel, errorText, regionText as regionLabel } from './components/display';
import {
  MOBILE_CARRIER_IDS,
  REGIONS,
  countAvailableBlocks,
  formatPhone,
  formatPhoneExport,
  generateBatchTaiwanPhones,
  parseBatchPhoneInput,
  validateMobilePrefix,
  validateTaiwanPhone,
  type CarrierId,
  type GenerateKind,
  type GeneratedPhoneRecord,
  type NumberSource,
  type PhoneExportLabels,
  type PhoneFormatOptions,
  type PhoneInfo,
  type PhoneSeparator,
  type RegionId,
} from './engine';

interface TaiwanPhoneGeneratorClientProps {
  lang?: 'zh-TW' | 'en';
}

interface GenSettings {
  kind: GenerateKind;
  source: NumberSource;
  carrier: CarrierId | 'all';
  prefix: string;
  regionId: RegionId | 'all';
  count: number;
}

const BATCH_COUNT_OPTIONS = [1, 5, 10, 20, 50] as const;

const DEFAULT_SETTINGS: GenSettings = {
  kind: 'mobile',
  source: 'allocated',
  carrier: 'all',
  prefix: '',
  regionId: 'all',
  count: 10,
};

const SAMPLE_VALIDATE_INPUT = [
  '0912-345-678', // 手機，國內格式
  '+886 2 2345 6789', // 市話，國際格式
  '(04)2220-1234', // 台中 8 碼
  '886-37-322150', // 苗栗 6 碼，無 + 的國碼
  '0904-123-456', // 未核配手機號段
  '+886 0912 345 678', // 帶國碼又保留 0 的常見誤寫
  '0800-080-123', // 免付費特殊號碼
  '02-1234-567', // 長度錯誤
  '+1 415 555 0100', // 非台灣國碼
].join('\n');

/**
 * 確定性偽隨機初始資料（確保 SSR 與 Client Hydration 一致，使用者操作後改用 CSPRNG）
 */
function createInitialRecords(): GeneratedPhoneRecord[] {
  let seed = 20261223;
  const deterministicRand = (max: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % max;
  };
  return generateBatchTaiwanPhones({ ...DEFAULT_SETTINGS, mobilePrefix: '', randomInt: deterministicRand });
}

function toGenerateOptions(settings: GenSettings) {
  return {
    kind: settings.kind,
    source: settings.source,
    carrier: settings.carrier,
    mobilePrefix: settings.prefix,
    regionId: settings.regionId,
    count: settings.count,
  };
}

export default function TaiwanPhoneGeneratorClient({ lang = 'zh-TW' }: TaiwanPhoneGeneratorClientProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<'generate' | 'validate'>('generate');
  const [settings, setSettings] = useState<GenSettings>(DEFAULT_SETTINGS);
  const [formatOptions, setFormatOptions] = useState<PhoneFormatOptions>({ countryCode: false, separator: 'dash' });

  const [records, setRecords] = useState<GeneratedPhoneRecord[]>(() => createInitialRecords());
  const [selectedGenIndex, setSelectedGenIndex] = useState<number>(0);

  const [validateInput, setValidateInput] = useState<string>('');
  const [selectedValIndex, setSelectedValIndex] = useState<number>(0);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prefixCheck = useMemo(() => validateMobilePrefix(settings.prefix), [settings.prefix]);
  const showMobileFilters = settings.kind !== 'landline';
  const showLandlineFilters = settings.kind !== 'mobile';

  const availability = useMemo(() => {
    if (!prefixCheck.valid) return null;
    const counts = countAvailableBlocks(toGenerateOptions(settings));
    return counts.mobile + counts.landline;
  }, [settings, prefixCheck.valid]);

  const validationResults = useMemo<PhoneInfo[]>(
    () => parseBatchPhoneInput(validateInput).map((token) => validateTaiwanPhone(token)),
    [validateInput],
  );

  const validationSummary = useMemo(() => {
    let mobile = 0;
    let landline = 0;
    let invalid = 0;
    for (const item of validationResults) {
      if (!item.valid) invalid += 1;
      else if (item.kind === 'mobile') mobile += 1;
      else landline += 1;
    }
    return { total: validationResults.length, mobile, landline, invalid };
  }, [validationResults]);

  const carrierText = (id: CarrierId | null) => carrierLabel(t, id);
  const regionText = (info: PhoneInfo) => regionLabel(t, info);

  const exportLabels: PhoneExportLabels = {
    csvHeader: t.csvHeader,
    kind: t.kindNames,
    region: t.regionNames,
    carrier: (id) => carrierText(id),
    allocation: t.allocationNames,
    nationwide: t.nationwideLabel,
  };

  const showToast = (message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2200);
  };

  const regenerate = (next: GenSettings, withToast = false) => {
    if (!validateMobilePrefix(next.prefix).valid) return;
    setRecords(generateBatchTaiwanPhones(toGenerateOptions(next)));
    setSelectedGenIndex(0);
    if (withToast) showToast(t.toastGenerated);
  };

  const updateSettings = (patch: Partial<GenSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    regenerate(next);
  };

  const handleCopyText = async (text: string, labelForToast: string, key?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (key) {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
      }
      showToast(labelForToast);
    } catch (error) {
      console.warn('[taiwan-phone-generator] clipboard write failed', error);
    }
  };

  const handleExport = (format: 'txt' | 'csv' | 'json') => {
    if (records.length === 0) return;
    const content = formatPhoneExport(records, format, formatOptions, exportLabels);
    const mimeMap = {
      txt: 'text/plain;charset=utf-8',
      csv: 'text/csv;charset=utf-8',
      json: 'application/json;charset=utf-8',
    };
    const bom = format === 'csv' ? '\uFEFF' : '';
    downloadBlob(new Blob([bom + content], { type: mimeMap[format] }), `taiwan-phone-test-${records.length}.${format}`);
    showToast(t.toastExported);
  };

  const handleLoadSample = () => {
    setValidateInput(SAMPLE_VALIDATE_INPUT);
    setSelectedValIndex(0);
    showToast(t.toastSampleLoaded);
  };

  const statusBadge = (status: PhoneInfo['allocation']) => <StatusBadge t={t} status={status} />;
  const getErrorText = (code: PhoneInfo['errorCode']) => errorText(t, code);

  const prefixErrorText =
    prefixCheck.errorCode === 'INVALID_CHARS'
      ? t.mobilePrefixErrorChars
      : prefixCheck.errorCode === 'NOT_MOBILE'
        ? t.mobilePrefixErrorNotMobile
        : t.mobilePrefixErrorTooLong;

  const activeGenRecord = records[selectedGenIndex] || records[0] || null;
  const activeValInfo = validationResults[selectedValIndex] || validationResults[0] || null;
  const inspected: PhoneInfo | null = activeTab === 'generate' ? (activeGenRecord?.info ?? null) : activeValInfo;

  const previewInfo = validateTaiwanPhone(settings.kind === 'landline' ? '0223456789' : '0912345678');

  const relatedLinks = [
    { href: isEn ? '/taiwan-id-generator/en/' : '/taiwan-id-generator/', label: t.relatedIdTool },
    { href: isEn ? '/taiwan-ubn-generator/en/' : '/taiwan-ubn-generator/', label: t.relatedUbnTool },
    { href: isEn ? '/credit-card-generator/en/' : '/credit-card-generator/', label: t.relatedCardTool },
  ];

  const recordRowHandlers = (idx: number, select: (i: number) => void) => ({
    onClick: () => select(idx),
    tabIndex: 0,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(idx);
      }
    },
  });

  return (
    <ToolLayout
      title={t.title}
      subtitle={t.subtitle}
      description={t.description}
      accentColor="#f472b6"
      accentGlow="rgba(244, 114, 182, 0.55)"
    >
      {/* 測試用途免責橫幅 */}
      <div className={styles.disclaimerBanner} role="note">
        <svg className={styles.disclaimerIcon} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <div className="min-w-0 flex-1">
          <div className={styles.disclaimerTitle}>{t.disclaimerTitle}</div>
          <p className="text-xs leading-relaxed opacity-90">{t.disclaimerBody}</p>
        </div>
      </div>

      {/* 頂部模式切換與相關工具 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className={styles.modeTabs} role="tablist" aria-label={t.title}>
          <button type="button" role="tab" aria-selected={activeTab === 'generate'} className={`${styles.modeTabBtn} ${activeTab === 'generate' ? styles.modeTabActive : ''}`} onClick={() => setActiveTab('generate')}>
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <line x1="11" y1="18" x2="13" y2="18" />
            </svg>
            {t.tabGenerate}
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'validate'} className={`${styles.modeTabBtn} ${activeTab === 'validate' ? styles.modeTabActive : ''}`} onClick={() => setActiveTab('validate')}>
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            {t.tabValidate}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium opacity-75">{t.relatedTestToolsTitle}:</span>
          {relatedLinks.map((link) => (
            <Link key={link.href} href={link.href} className={styles.relatedLink}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {activeTab === 'generate' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
          {/* 左側控制面板 */}
          <section className={`${styles.panel} lg:col-span-4 flex flex-col gap-5`}>
            <div>
              <span className="block text-sm font-semibold mb-2">{t.kindLabel}</span>
              <SegmentedButtons<GenerateKind>
                items={[
                  { id: 'mobile', label: t.kindMobile },
                  { id: 'landline', label: t.kindLandline },
                  { id: 'mixed', label: t.kindMixed },
                ]}
                current={settings.kind}
                onSelect={(kind) => updateSettings({ kind })}
                columns="grid-cols-3"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold mb-2.5">{t.sourceLabel}</span>
              <div className="flex flex-col gap-2">
                {(
                  [
                    { id: 'allocated', label: t.sourceAllocated, hint: t.sourceAllocatedHint },
                    { id: 'unallocated', label: t.sourceUnallocated, hint: t.sourceUnallocatedHint },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={settings.source === item.id}
                    className={`${styles.segmentBtn} ${settings.source === item.id ? styles.segmentBtnActive : ''}`}
                    onClick={() => updateSettings({ source: item.id })}
                  >
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-xs opacity-75 mt-0.5 leading-snug">{item.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {showMobileFilters && (
              <>
                <div>
                  <label htmlFor="phone-carrier-select" className="block text-sm font-semibold mb-1.5">
                    {t.carrierLabel}
                  </label>
                  <select
                    id="phone-carrier-select"
                    value={settings.source === 'unallocated' ? 'all' : settings.carrier}
                    disabled={settings.source === 'unallocated'}
                    onChange={(e) => updateSettings({ carrier: e.target.value as CarrierId | 'all' })}
                    className={styles.inputControl}
                  >
                    <option value="all">{t.carrierAll}</option>
                    {MOBILE_CARRIER_IDS.map((id) => (
                      <option key={id} value={id}>
                        {carrierText(id)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs opacity-75 mt-1.5 leading-relaxed">
                    {settings.source === 'unallocated' ? t.carrierDisabledHint : t.portNoticeShort}
                  </p>
                </div>

                <div>
                  <label htmlFor="phone-prefix-input" className="block text-sm font-semibold mb-1.5">
                    {t.mobilePrefixLabel}
                  </label>
                  <input
                    id="phone-prefix-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={settings.prefix}
                    onChange={(e) => updateSettings({ prefix: e.target.value })}
                    placeholder={t.mobilePrefixPlaceholder}
                    className={styles.inputControl}
                    aria-invalid={!prefixCheck.valid}
                    aria-describedby="phone-prefix-help"
                  />
                  {!prefixCheck.valid ? (
                    <p id="phone-prefix-help" className={`${styles.errorText} mt-1.5`} role="alert">
                      {prefixErrorText}
                    </p>
                  ) : (
                    <p id="phone-prefix-help" className="text-xs opacity-75 mt-1.5 leading-relaxed">
                      {t.mobilePrefixHint}
                    </p>
                  )}
                </div>
              </>
            )}

            {showLandlineFilters && (
              <div>
                <label htmlFor="phone-region-select" className="block text-sm font-semibold mb-1.5">
                  {t.regionLabel}
                </label>
                <select
                  id="phone-region-select"
                  value={settings.regionId}
                  onChange={(e) => updateSettings({ regionId: e.target.value as RegionId | 'all' })}
                  className={styles.inputControl}
                >
                  <option value="all">{t.regionAll}</option>
                  {REGIONS.map((region) => (
                    <option key={region.id} value={region.id}>
                      {`0${region.area} ${t.regionNames[region.id]}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <span className="block text-sm font-semibold">{t.formatLabel}</span>
              <label htmlFor="phone-country-code" className={styles.checkboxCard}>
                <input
                  id="phone-country-code"
                  type="checkbox"
                  checked={formatOptions.countryCode}
                  onChange={(e) => setFormatOptions((prev) => ({ ...prev, countryCode: e.target.checked }))}
                  className={styles.checkboxInput}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{t.countryCodeToggle}</div>
                  <div className="text-xs opacity-75 mt-0.5 leading-relaxed">{t.countryCodeHint}</div>
                </div>
              </label>
              <div>
                <span className="block text-xs font-semibold opacity-85 mb-1.5">{t.separatorLabel}</span>
                <SegmentedButtons<PhoneSeparator>
                  items={[
                    { id: 'dash', label: t.separatorDash },
                    { id: 'space', label: t.separatorSpace },
                    { id: 'none', label: t.separatorNone },
                  ]}
                  current={formatOptions.separator}
                  onSelect={(separator) => setFormatOptions((prev) => ({ ...prev, separator }))}
                  columns="grid-cols-3"
                />
              </div>
              <p className="text-xs opacity-85">
                {t.formatPreviewLabel}: <span className={`font-mono font-semibold ${styles.accentText}`}>{formatPhone(previewInfo, formatOptions)}</span>
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold mb-2">{t.batchCountLabel}</span>
              <SegmentedButtons<number>
                items={BATCH_COUNT_OPTIONS.map((count) => ({ id: count, label: String(count) }))}
                current={settings.count}
                onSelect={(count) => updateSettings({ count })}
                columns="grid-cols-5"
              />
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => regenerate(settings, true)}
              disabled={!prefixCheck.valid || availability === 0}
            >
              <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              {t.btnGenerate}
            </button>
          </section>

          {/* 右側結果區 */}
          <section className={`${styles.panel} lg:col-span-8 flex flex-col`}>
            {availability === 0 || records.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-center py-12 px-4">
                <p className={`${styles.errorText} max-w-md leading-relaxed`} role="alert">
                  {t.noBlocksError}
                </p>
              </div>
            ) : (
              <>
                {activeGenRecord && (
                  <div className={styles.heroNumberBox}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={styles.badgeNeutral}>{t.heroBadgeTestOnly}</span>
                        {activeGenRecord.info.kind && <span className={styles.badgeNeutral}>{t.kindNames[activeGenRecord.info.kind]}</span>}
                        {statusBadge(activeGenRecord.info.allocation)}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            const text = formatPhone(activeGenRecord.info, formatOptions);
                            handleCopyText(text, `${t.toastCopiedSingle}: ${text}`, activeGenRecord.national);
                          }}
                        >
                          {copiedKey === activeGenRecord.national ? t.btnCopied : t.btnCopy}
                        </button>
                        <button type="button" className={styles.secondaryBtn} onClick={() => regenerate(settings, true)}>
                          {t.btnRegenerate}
                        </button>
                      </div>
                    </div>
                    <div className={styles.heroNumberText}>{formatPhone(activeGenRecord.info, formatOptions)}</div>
                    <p className="text-xs opacity-75">{t.heroSelectHint}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <h2 className="text-base font-bold">
                    {t.listTitle}{' '}
                    <span className={`text-sm font-semibold ${styles.accentText}`}>
                      ({records.length} {t.listCountUnit})
                    </span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => handleCopyText(records.map((r) => formatPhone(r.info, formatOptions)).join('\n'), t.toastCopiedAll)}
                    >
                      {t.btnCopyAll}
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={() => handleExport('txt')}>
                      {t.btnExportTxt}
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={() => handleExport('csv')}>
                      {t.btnExportCsv}
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={() => handleExport('json')}>
                      {t.btnExportJson}
                    </button>
                  </div>
                </div>

                {/* 桌面版表格 */}
                <div className={`${styles.tableWrapper} hidden md:block`}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>{t.colIndex}</th>
                        <th>{t.colNumber}</th>
                        <th>{t.colKind}</th>
                        <th>{t.colRegion}</th>
                        <th>{t.colCarrier}</th>
                        <th>{t.colStatus}</th>
                        <th>{t.colAction}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((rec, idx) => {
                        const text = formatPhone(rec.info, formatOptions);
                        return (
                          <tr
                            key={rec.national}
                            className={`${styles.rowClickable} ${idx === selectedGenIndex ? styles.rowSelected : ''}`}
                            {...recordRowHandlers(idx, setSelectedGenIndex)}
                          >
                            <td className="opacity-70">{idx + 1}</td>
                            <td className="font-mono font-bold text-base whitespace-nowrap">{text}</td>
                            <td className="whitespace-nowrap">{rec.info.kind ? t.kindNames[rec.info.kind] : ''}</td>
                            <td className="text-xs">{regionText(rec.info)}</td>
                            <td className="text-xs">{carrierText(rec.info.carrier)}</td>
                            <td className="whitespace-nowrap">{statusBadge(rec.info.allocation)}</td>
                            <td className="whitespace-nowrap">
                              <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopyText(text, `${t.toastCopiedSingle}: ${text}`, rec.national);
                                }}
                              >
                                {copiedKey === rec.national ? t.btnCopied : t.btnCopy}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* 行動端直式卡片 */}
                <div className="flex flex-col gap-3 md:hidden">
                  {records.map((rec, idx) => {
                    const text = formatPhone(rec.info, formatOptions);
                    return (
                      <div
                        key={rec.national}
                        role="button"
                        className={`${styles.mobileCard} ${idx === selectedGenIndex ? styles.mobileCardSelected : ''}`}
                        {...recordRowHandlers(idx, setSelectedGenIndex)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono font-bold text-base break-all">{text}</span>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyText(text, `${t.toastCopiedSingle}: ${text}`, rec.national);
                            }}
                          >
                            {copiedKey === rec.national ? t.btnCopied : t.btnCopy}
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {statusBadge(rec.info.allocation)}
                          <span className="opacity-85">
                            {rec.info.kind === 'landline' ? regionText(rec.info) : carrierText(rec.info.carrier)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      ) : (
        /* ====== 驗證與批次檢查模式 ====== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
          <section className={`${styles.panel} lg:col-span-5 flex flex-col gap-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="phone-validate-textarea" className="text-base font-bold">
                {t.validateTitle}
              </label>
              <div className="flex items-center gap-2">
                <button type="button" className={styles.secondaryBtn} onClick={handleLoadSample}>
                  {t.btnLoadSample}
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    setValidateInput('');
                    setSelectedValIndex(0);
                  }}
                >
                  {t.btnClear}
                </button>
              </div>
            </div>
            <textarea
              id="phone-validate-textarea"
              rows={9}
              value={validateInput}
              onChange={(e) => {
                setValidateInput(e.target.value);
                setSelectedValIndex(0);
              }}
              placeholder={t.validatePlaceholder}
              className={`${styles.textareaControl} font-mono`}
            />
            <p className="text-xs opacity-75 leading-relaxed">{t.validateHint}</p>
            <div className="grid grid-cols-2 gap-3 mt-1">
              {(
                [
                  [t.validateSummaryTotal, validationSummary.total],
                  [t.validateSummaryMobile, validationSummary.mobile],
                  [t.validateSummaryLandline, validationSummary.landline],
                  [t.validateSummaryInvalid, validationSummary.invalid],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className={styles.summaryStatCard}>
                  <div className="text-xs opacity-75">{label}</div>
                  <div className="text-xl font-bold font-mono mt-0.5">{value}</div>
                </div>
              ))}
            </div>
          </section>

          <section className={`${styles.panel} lg:col-span-7 flex flex-col`}>
            {validationResults.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-center py-12 px-4">
                <p className="text-sm opacity-75 max-w-md leading-relaxed">{t.validateEmptyHint}</p>
              </div>
            ) : (
              <>
                <div className={`${styles.tableWrapper} hidden md:block`}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>{t.colIndex}</th>
                        <th>{t.colInput}</th>
                        <th>{t.colKind}</th>
                        <th>{t.colRegion}</th>
                        <th>{t.colCarrier}</th>
                        <th>{t.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validationResults.map((res, idx) => (
                        <tr
                          key={`${res.raw}-${idx}`}
                          className={`${styles.rowClickable} ${idx === selectedValIndex ? styles.rowSelected : ''}`}
                          {...recordRowHandlers(idx, setSelectedValIndex)}
                        >
                          <td className="opacity-70">{idx + 1}</td>
                          <td className="font-mono">
                            <div className="font-bold whitespace-nowrap">{res.valid ? formatPhone(res, formatOptions) : res.raw}</div>
                            {!res.valid && <div className={`${styles.errorText} font-sans mt-0.5`}>{getErrorText(res.errorCode)}</div>}
                          </td>
                          <td className="whitespace-nowrap">{res.kind && res.valid ? t.kindNames[res.kind] : t.carrierUnknown}</td>
                          <td className="text-xs">{res.valid ? regionText(res) : t.carrierUnknown}</td>
                          <td className="text-xs">{carrierText(res.carrier)}</td>
                          <td className="whitespace-nowrap">{statusBadge(res.allocation)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-3 md:hidden">
                  {validationResults.map((res, idx) => (
                    <div
                      key={`${res.raw}-${idx}`}
                      role="button"
                      className={`${styles.mobileCard} ${idx === selectedValIndex ? styles.mobileCardSelected : ''}`}
                      {...recordRowHandlers(idx, setSelectedValIndex)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono font-bold text-base break-all">{res.valid ? formatPhone(res, formatOptions) : res.raw}</span>
                        {statusBadge(res.allocation)}
                      </div>
                      {!res.valid && <div className={styles.errorText}>{getErrorText(res.errorCode)}</div>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {inspected && <PhoneDetailPanel t={t} info={inspected} formatOptions={formatOptions} />}

      <AreaCodeTable t={t} />

      <FaqSection title={t.faqTitle} subtitle={t.faqSubtitle} items={t.faqItems} />

      {toastMsg && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </ToolLayout>
  );
}
