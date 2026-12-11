'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ToolLayout from '@/app/components/ToolLayout';
import FaqSection from '@/app/components/FaqSection';
import styles from './taiwan-ubn-generator.module.css';
import { TRANSLATIONS } from './translations';
import {
  formatUbnExport,
  generateBatchTaiwanUbns,
  parseBatchUbnInput,
  validateTaiwanUbn,
  validateUbnPrefix,
  type GeneratedUbnRecord,
  type UbnRuleCompatibility,
  type UbnRuleMode,
  type UbnValidationErrorCode,
  type UbnValidationResult,
} from './engine';

interface TaiwanUbnGeneratorClientProps {
  lang?: 'zh-TW' | 'en';
}

const BATCH_COUNT_OPTIONS = [1, 5, 10, 20, 50] as const;

const SAMPLE_VALIDATE_INPUT = [
  '04595257', // 新舊制皆合法 (sum=40)
  '04595252', // 僅 2023 新制合法 (sum=35)
  '10458574', // 第 7 碼為 7 例外，新舊制皆合法 (29 -> 20)
  '10458579', // 第 7 碼為 7 例外，僅 2023 新制合法 (34 -> 25)
  '12345678', // 檢查碼無效
].join('\n');

/**
 * 確定性偽隨機初始資料（確保 SSR 與 Client Hydration 100% 一致，使用者點擊產生時改用 CSPRNG）
 */
function createInitialRecords(): GeneratedUbnRecord[] {
  let seed = 20261212;
  const deterministicRand = (max: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % max;
  };
  return generateBatchTaiwanUbns({
    mode: 'any',
    count: 10,
    randomInt: deterministicRand,
  });
}

export default function TaiwanUbnGeneratorClient({ lang = 'zh-TW' }: TaiwanUbnGeneratorClientProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<'generate' | 'validate'>('generate');
  const [ruleMode, setRuleMode] = useState<UbnRuleMode>('any');
  const [prefixInput, setPrefixInput] = useState<string>('');
  const [forceSeventhSeven, setForceSeventhSeven] = useState<boolean>(false);
  const [batchCount, setBatchCount] = useState<number>(10);

  const [records, setRecords] = useState<GeneratedUbnRecord[]>(() => createInitialRecords());
  const [selectedGenIndex, setSelectedGenIndex] = useState<number>(0);

  const [validateInput, setValidateInput] = useState<string>('');
  const [selectedValIndex, setSelectedValIndex] = useState<number>(0);

  const [copiedUbn, setCopiedUbn] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prefixCheck = useMemo(() => validateUbnPrefix(prefixInput), [prefixInput]);

  const validationResults = useMemo<UbnValidationResult[]>(() => {
    const tokens = parseBatchUbnInput(validateInput);
    return tokens.map((token) => validateTaiwanUbn(token));
  }, [validateInput]);

  const validationSummary = useMemo(() => {
    let both = 0;
    let newOnly = 0;
    let invalid = 0;
    for (const item of validationResults) {
      if (item.compatibility === 'both') both += 1;
      else if (item.compatibility === 'new-only') newOnly += 1;
      else invalid += 1;
    }
    return { total: validationResults.length, both, newOnly, invalid };
  }, [validationResults]);

  const showToast = (message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2200);
  };

  const regenerateWith = (
    nextMode: UbnRuleMode,
    nextCount: number,
    nextPrefixRaw: string,
    nextForceSeventhSeven: boolean,
    withToast = false,
  ) => {
    const check = validateUbnPrefix(nextPrefixRaw);
    if (!check.valid) return;
    const next = generateBatchTaiwanUbns({
      mode: nextMode,
      count: nextCount,
      prefix: check.normalized,
      forceSeventhSeven: nextForceSeventhSeven,
    });
    setRecords(next);
    setSelectedGenIndex(0);
    if (withToast) showToast(t.toastGenerated);
  };

  const handleGenerate = () => {
    regenerateWith(ruleMode, batchCount, prefixInput, forceSeventhSeven, true);
  };

  const handleCopyText = async (text: string, labelForToast: string, singleKey?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (singleKey) {
        setCopiedUbn(singleKey);
        setTimeout(() => setCopiedUbn((prev) => (prev === singleKey ? null : prev)), 1600);
      }
      showToast(labelForToast);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExport = (format: 'txt' | 'csv' | 'json') => {
    if (records.length === 0) return;
    const content = formatUbnExport(records, format, lang);
    const mimeMap = {
      txt: 'text/plain;charset=utf-8',
      csv: 'text/csv;charset=utf-8',
      json: 'application/json;charset=utf-8',
    };
    const bom = format === 'csv' ? '\uFEFF' : '';
    const blob = new Blob([bom + content], { type: mimeMap[format] });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `taiwan-ubn-test-${records.length}.${format}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast(t.toastExported);
  };

  const handleLoadSample = () => {
    setValidateInput(SAMPLE_VALIDATE_INPUT);
    setSelectedValIndex(0);
    showToast(t.toastSampleLoaded);
  };

  const getCompatBadge = (compatibility: UbnRuleCompatibility) => {
    if (compatibility === 'both') {
      return <span className={styles.badgeValid}>{t.compatBoth}</span>;
    }
    if (compatibility === 'new-only') {
      return <span className={styles.badgeNewOnly}>{t.compatNewOnly}</span>;
    }
    return <span className={styles.badgeInvalid}>{t.compatInvalid}</span>;
  };

  const getErrorText = (code: UbnValidationErrorCode | null) => {
    switch (code) {
      case 'EMPTY':
        return t.errEmpty;
      case 'INVALID_LENGTH':
        return t.errInvalidLength;
      case 'INVALID_CHARS':
        return t.errInvalidChars;
      case 'CHECKSUM_MISMATCH':
        return t.errChecksumMismatch;
      default:
        return '';
    }
  };

  const activeGenRecord = records[selectedGenIndex] || records[0] || null;
  const activeValRecord = validationResults[selectedValIndex] || validationResults[0] || null;
  const inspectedValidation: UbnValidationResult | null =
    activeTab === 'generate' ? (activeGenRecord ? activeGenRecord.validation : null) : activeValRecord;

  const idToolHref = isEn ? '/taiwan-id-generator/en/' : '/taiwan-id-generator/';
  const cardToolHref = isEn ? '/credit-card-generator/en/' : '/credit-card-generator/';

  return (
    <ToolLayout
      title={t.title}
      subtitle={t.subtitle}
      description={t.description}
      accentColor="#38bdf8"
      accentGlow="rgba(56, 189, 248, 0.55)"
    >
      {/* 測試用途免責橫幅 */}
      <div className={styles.disclaimerBanner} role="note">
        <svg
          className={styles.disclaimerIcon}
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <div className="min-w-0 flex-1">
          <div className={styles.disclaimerTitle}>{t.disclaimerTitle}</div>
          <p className="text-xs leading-relaxed opacity-90">{t.disclaimerBody}</p>
        </div>
      </div>

      {/* 頂部模式切換 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className={styles.modeTabs} role="tablist" aria-label={t.title}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'generate'}
            className={`${styles.modeTabBtn} ${activeTab === 'generate' ? styles.modeTabActive : ''}`}
            onClick={() => setActiveTab('generate')}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M7 9h10M7 13h6" />
            </svg>
            {t.tabGenerate}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'validate'}
            className={`${styles.modeTabBtn} ${activeTab === 'validate' ? styles.modeTabActive : ''}`}
            onClick={() => setActiveTab('validate')}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            {t.tabValidate}
          </button>
        </div>

        {/* 台灣開發測試資料三件套快捷導流 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium opacity-75">{t.relatedTestToolsTitle}:</span>
          <Link href={idToolHref} className={styles.relatedLink}>
            {t.relatedIdTool}
          </Link>
          <Link href={cardToolHref} className={styles.relatedLink}>
            {t.relatedCardTool}
          </Link>
        </div>
      </div>

      {activeTab === 'generate' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
          {/* 左側控制面板 */}
          <section className={`${styles.panel} lg:col-span-4 flex flex-col gap-5`}>
            {/* 規則模式 */}
            <div>
              <span className="block text-sm font-semibold mb-2.5">{t.ruleModeLabel}</span>
              <div className="flex flex-col gap-2">
                {(
                  [
                    { id: 'any', label: t.ruleModeAny, hint: t.ruleModeAnyHint },
                    { id: 'legacy', label: t.ruleModeLegacy, hint: t.ruleModeLegacyHint },
                    { id: 'new-only', label: t.ruleModeNewOnly, hint: t.ruleModeNewOnlyHint },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`${styles.segmentBtn} ${ruleMode === item.id ? styles.segmentBtnActive : ''}`}
                    onClick={() => {
                      setRuleMode(item.id);
                      regenerateWith(item.id, batchCount, prefixInput, forceSeventhSeven);
                    }}
                  >
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-xs opacity-75 mt-0.5 leading-snug">{item.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 自訂前綴 */}
            <div>
              <label htmlFor="ubn-prefix-input" className="block text-sm font-semibold mb-1.5">
                {t.prefixLabel}
              </label>
              <input
                id="ubn-prefix-input"
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={prefixInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setPrefixInput(val);
                  regenerateWith(ruleMode, batchCount, val, forceSeventhSeven);
                }}
                placeholder={t.prefixPlaceholder}
                className={styles.inputControl}
                aria-invalid={!prefixCheck.valid}
              />
              {!prefixCheck.valid ? (
                <p className={`${styles.errorText} mt-1.5`} role="alert">
                  {prefixCheck.errorCode === 'INVALID_CHARS' ? t.prefixErrorChars : t.prefixErrorLength}
                </p>
              ) : (
                <p className="text-xs opacity-75 mt-1.5 leading-relaxed">{t.prefixHint}</p>
              )}
            </div>

            {/* 強制第 7 碼為 7 */}
            <label htmlFor="ubn-seventh-seven" className={styles.checkboxCard}>
              <input
                id="ubn-seventh-seven"
                type="checkbox"
                checked={forceSeventhSeven}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setForceSeventhSeven(checked);
                  regenerateWith(ruleMode, batchCount, prefixInput, checked);
                }}
                className={styles.checkboxInput}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{t.seventhSevenToggle}</div>
                <div className="text-xs opacity-75 mt-0.5 leading-relaxed">{t.seventhSevenHint}</div>
              </div>
            </label>

            {/* 產生筆數 */}
            <div>
              <span className="block text-sm font-semibold mb-2">{t.batchCountLabel}</span>
              <div className="grid grid-cols-5 gap-2">
                {BATCH_COUNT_OPTIONS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={`${styles.countBtn} ${batchCount === count ? styles.countBtnActive : ''}`}
                    onClick={() => {
                      setBatchCount(count);
                      regenerateWith(ruleMode, count, prefixInput, forceSeventhSeven);
                    }}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleGenerate}
              disabled={!prefixCheck.valid}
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
            {/* 焦點統編卡 */}
            {activeGenRecord && (
              <div className={styles.heroUbnBox}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={styles.badgeNeutral}>{t.heroBadgeTestOnly}</span>
                    {getCompatBadge(activeGenRecord.validation.compatibility)}
                    {activeGenRecord.validation.usedSeventhSevenException && (
                      <span className={styles.badgeNewOnly}>{t.seventhSevenExceptionTag}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() =>
                        handleCopyText(
                          activeGenRecord.ubn,
                          `${t.toastCopiedSingle}: ${activeGenRecord.ubn}`,
                          activeGenRecord.ubn,
                        )
                      }
                    >
                      {copiedUbn === activeGenRecord.ubn ? t.btnCopied : t.btnCopy}
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={handleGenerate}>
                      {t.btnRegenerate}
                    </button>
                  </div>
                </div>
                <div className={styles.heroUbnText}>{activeGenRecord.ubn}</div>
                <p className="text-xs opacity-75">{t.heroSelectHint}</p>
              </div>
            )}

            {/* 清單工具列 */}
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
                  onClick={() =>
                    handleCopyText(records.map((r) => r.ubn).join('\n'), t.toastCopiedAll)
                  }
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
                    <th>{t.colUbn}</th>
                    <th>{t.colCompatibility}</th>
                    <th>{t.colNewRule}</th>
                    <th>{t.colLegacyRule}</th>
                    <th>{t.colSeventhSeven}</th>
                    <th>{t.colAction}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec, idx) => {
                    const isSelected = idx === selectedGenIndex;
                    return (
                      <tr
                        key={`${rec.ubn}-${idx}`}
                        className={`${styles.rowClickable} ${isSelected ? styles.rowSelected : ''}`}
                        onClick={() => setSelectedGenIndex(idx)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedGenIndex(idx);
                          }
                        }}
                      >
                        <td className="opacity-70">{idx + 1}</td>
                        <td className="font-mono font-bold text-base tracking-wider">{rec.ubn}</td>
                        <td>{getCompatBadge(rec.validation.compatibility)}</td>
                        <td>
                          <span className={rec.validation.validNewRule ? styles.badgeValid : styles.badgeInvalid}>
                            {rec.validation.validNewRule ? t.rulePass : t.ruleFail}
                          </span>
                        </td>
                        <td>
                          <span className={rec.validation.validLegacyRule ? styles.badgeValid : styles.badgeNeutral}>
                            {rec.validation.validLegacyRule ? t.rulePass : t.ruleFail}
                          </span>
                        </td>
                        <td>
                          <span className={rec.validation.hasSeventhSeven ? styles.badgeNewOnly : styles.badgeNeutral}>
                            {rec.validation.hasSeventhSeven ? t.seventhSevenYes : t.seventhSevenNo}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyText(rec.ubn, `${t.toastCopiedSingle}: ${rec.ubn}`, rec.ubn);
                            }}
                          >
                            {copiedUbn === rec.ubn ? t.btnCopied : t.btnCopy}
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
                const isSelected = idx === selectedGenIndex;
                return (
                  <div
                    key={`${rec.ubn}-${idx}`}
                    className={`${styles.mobileCard} ${isSelected ? styles.mobileCardSelected : ''}`}
                    onClick={() => setSelectedGenIndex(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedGenIndex(idx);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-lg tracking-wider">{rec.ubn}</span>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyText(rec.ubn, `${t.toastCopiedSingle}: ${rec.ubn}`, rec.ubn);
                        }}
                      >
                        {copiedUbn === rec.ubn ? t.btnCopied : t.btnCopy}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {getCompatBadge(rec.validation.compatibility)}
                      {rec.validation.hasSeventhSeven && (
                        <span className={styles.badgeNeutral}>{t.colSeventhSeven}: {t.seventhSevenYes}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* ====== 驗證與批次檢查模式 ====== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
          <section className={`${styles.panel} lg:col-span-5 flex flex-col gap-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ubn-validate-textarea" className="text-base font-bold">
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
              id="ubn-validate-textarea"
              rows={8}
              value={validateInput}
              onChange={(e) => {
                setValidateInput(e.target.value);
                setSelectedValIndex(0);
              }}
              placeholder={t.validatePlaceholder}
              className={`${styles.textareaControl} font-mono`}
            />
            <p className="text-xs opacity-75 leading-relaxed">{t.validateHint}</p>

            {/* 統計摘要 */}
            <div className="grid grid-cols-2 gap-3 mt-1">
              <div className={styles.summaryStatCard}>
                <div className="text-xs opacity-75">{t.validateSummaryTotal}</div>
                <div className="text-xl font-bold font-mono mt-0.5">{validationSummary.total}</div>
              </div>
              <div className={styles.summaryStatCard}>
                <div className="text-xs opacity-75">{t.validateSummaryBoth}</div>
                <div className="text-xl font-bold font-mono mt-0.5">{validationSummary.both}</div>
              </div>
              <div className={styles.summaryStatCard}>
                <div className="text-xs opacity-75">{t.validateSummaryNewOnly}</div>
                <div className="text-xl font-bold font-mono mt-0.5">{validationSummary.newOnly}</div>
              </div>
              <div className={styles.summaryStatCard}>
                <div className="text-xs opacity-75">{t.validateSummaryInvalid}</div>
                <div className="text-xl font-bold font-mono mt-0.5">{validationSummary.invalid}</div>
              </div>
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
                        <th>{t.colUbn}</th>
                        <th>{t.colCompatibility}</th>
                        <th>{t.colNewRule}</th>
                        <th>{t.colLegacyRule}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validationResults.map((res, idx) => {
                        const isSelected = idx === selectedValIndex;
                        return (
                          <tr
                            key={`${res.raw}-${idx}`}
                            className={`${styles.rowClickable} ${isSelected ? styles.rowSelected : ''}`}
                            onClick={() => setSelectedValIndex(idx)}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedValIndex(idx);
                              }
                            }}
                          >
                            <td className="opacity-70">{idx + 1}</td>
                            <td className="font-mono font-bold text-base">
                              <div>{res.normalized || res.raw}</div>
                              {!res.valid && (
                                <div className={`${styles.errorText} font-sans font-normal mt-0.5`}>
                                  {getErrorText(res.errorCode)}
                                </div>
                              )}
                            </td>
                            <td>{getCompatBadge(res.compatibility)}</td>
                            <td>
                              <span className={res.validNewRule ? styles.badgeValid : styles.badgeInvalid}>
                                {res.validNewRule ? t.rulePass : t.ruleFail}
                              </span>
                            </td>
                            <td>
                              <span className={res.validLegacyRule ? styles.badgeValid : styles.badgeNeutral}>
                                {res.validLegacyRule ? t.rulePass : t.ruleFail}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 md:hidden">
                  {validationResults.map((res, idx) => {
                    const isSelected = idx === selectedValIndex;
                    return (
                      <div
                        key={`${res.raw}-${idx}`}
                        className={`${styles.mobileCard} ${isSelected ? styles.mobileCardSelected : ''}`}
                        onClick={() => setSelectedValIndex(idx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedValIndex(idx);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-base">{res.normalized || res.raw}</span>
                          {getCompatBadge(res.compatibility)}
                        </div>
                        {!res.valid && <div className={styles.errorText}>{getErrorText(res.errorCode)}</div>}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* 8 碼加權檢查碼逐步驗算明細 */}
      {inspectedValidation && (
        <section className={`${styles.panel} mt-6 w-full`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold">
                {t.breakdownTitle}
                {inspectedValidation.normalized && (
                  <span className={`ml-2 font-mono ${styles.accentText}`}>
                    {inspectedValidation.normalized}
                  </span>
                )}
              </h2>
              <p className="text-xs opacity-75 mt-1">{t.breakdownSubtitle}</p>
            </div>
            {getCompatBadge(inspectedValidation.compatibility)}
          </div>

          {inspectedValidation.breakdown.length === 8 ? (
            <>
              <div className="overflow-x-auto pb-2">
                <div className={styles.weightGrid}>
                  {inspectedValidation.breakdown.map((step) => (
                    <div
                      key={step.position}
                      className={`${styles.weightCell} ${step.isSeventhSeven ? styles.weightCellHighlight : ''}`}
                    >
                      <span className="text-xs opacity-65">
                        {t.breakdownPosPrefix}
                        {step.position}
                      </span>
                      <span className={`text-lg font-bold ${styles.accentText}`}>{step.digit}</span>
                      <span className="text-xs opacity-75">
                        × {step.weight} = {step.product}
                      </span>
                      <span className="text-xs font-semibold">
                        {step.tens > 0 ? `${step.tens}+${step.ones}=${step.digitSum}` : `${step.digitSum}`}
                      </span>
                      {step.isSeventhSeven && <span className="text-xs font-semibold opacity-85">10 / 1</span>}
                    </div>
                  ))}
                </div>
              </div>

              {inspectedValidation.hasSeventhSeven && (
                <p className="text-xs opacity-85 mt-3 leading-relaxed">{t.breakdownSeventhNote}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                <div className={styles.summaryStatCard}>
                  <div className="text-xs opacity-75">{t.breakdownSumPrimary}</div>
                  <div className="text-lg font-bold font-mono mt-0.5">{inspectedValidation.sumPrimary}</div>
                </div>
                {inspectedValidation.sumAlt !== null && (
                  <div className={styles.summaryStatCard}>
                    <div className="text-xs opacity-75">{t.breakdownSumAlt}</div>
                    <div className="text-lg font-bold font-mono mt-0.5">{inspectedValidation.sumAlt}</div>
                  </div>
                )}
                <div className={styles.summaryStatCard}>
                  <div className="text-xs opacity-75">{t.breakdownMod5Label}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-lg font-bold font-mono">
                      {inspectedValidation.sumPrimary % 5}
                      {inspectedValidation.sumAlt !== null ? ` / ${inspectedValidation.sumAlt % 5}` : ''}
                    </span>
                    <span className={inspectedValidation.validNewRule ? styles.badgeValid : styles.badgeInvalid}>
                      {inspectedValidation.validNewRule ? t.rulePass : t.ruleFail}
                    </span>
                  </div>
                </div>
                <div className={styles.summaryStatCard}>
                  <div className="text-xs opacity-75">{t.breakdownMod10Label}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-lg font-bold font-mono">
                      {inspectedValidation.sumPrimary % 10}
                      {inspectedValidation.sumAlt !== null ? ` / ${inspectedValidation.sumAlt % 10}` : ''}
                    </span>
                    <span className={inspectedValidation.validLegacyRule ? styles.badgeValid : styles.badgeNeutral}>
                      {inspectedValidation.validLegacyRule ? t.rulePass : t.ruleFail}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm opacity-75">{t.breakdownEmptyHint}</p>
          )}
        </section>
      )}

      {/* FAQ 手風琴 */}
      <FaqSection title={t.faqTitle} subtitle={t.faqSubtitle} items={t.faqItems} />

      {/* Toast */}
      {toastMsg && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </ToolLayout>
  );
}
