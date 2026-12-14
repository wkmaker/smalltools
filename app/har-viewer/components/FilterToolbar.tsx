'use client';

import React, { useId } from 'react';
import styles from '../har-viewer.module.css';
import type {
  FilterState,
  HarLang,
  ResourceType,
  SortField,
  StatusGroup,
} from '../types';
import { RESOURCE_TYPES } from '../constants';
import { TRANSLATIONS } from '../translations';
import { DownloadIcon, SearchIcon } from './Icons';

interface FilterToolbarProps {
  lang: HarLang;
  filter: FilterState;
  domains: string[];
  totalCount: number;
  shownCount: number;
  regexError: boolean;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onExportFiltered: () => void;
}

export default function FilterToolbar({
  lang,
  filter,
  domains,
  totalCount,
  shownCount,
  regexError,
  onChange,
  onReset,
  onExportFiltered,
}: FilterToolbarProps) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS['zh-TW'];

  const searchId = useId();
  const statusId = useId();
  const typeId = useId();
  const domainId = useId();
  const sortId = useId();

  const update = (patch: Partial<FilterState>) => {
    onChange({ ...filter, ...patch });
  };

  return (
    <div className={`${styles.panel} p-4 space-y-3`}>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {/* 搜尋列 */}
        <div className="md:col-span-4 min-w-0">
          <label htmlFor={searchId} className="block text-sm font-medium text-text-sub mb-1">
            {t.filters.searchLabel}
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <SearchIcon
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-sub pointer-events-none"
              />
              <input
                id={searchId}
                type="text"
                value={filter.search}
                onChange={(e) => update({ search: e.target.value })}
                placeholder={t.filters.searchPlaceholder}
                className={`${styles.inputControl} w-full rounded-xl pl-9 pr-3 py-2 text-sm`}
              />
            </div>
            <button
              type="button"
              onClick={() => update({ useRegex: !filter.useRegex })}
              aria-pressed={filter.useRegex}
              className={`px-3 py-2 rounded-xl text-sm font-mono font-semibold cursor-pointer shrink-0 border transition-colors ${
                filter.useRegex
                  ? styles.tabButtonActive
                  : styles.secondaryButton
              }`}
              title={t.filters.regexToggle}
            >
              .*
            </button>
          </div>
          {regexError && (
            <p className={`text-xs mt-1 ${styles.errorText}`}>{t.errors.invalidRegex}</p>
          )}
        </div>

        {/* 狀態碼篩選 */}
        <div className="md:col-span-2 min-w-0">
          <label htmlFor={statusId} className="block text-sm font-medium text-text-sub mb-1">
            {t.filters.statusLabel}
          </label>
          <select
            id={statusId}
            value={filter.statusGroup}
            onChange={(e) => update({ statusGroup: e.target.value as StatusGroup })}
            className={`${styles.inputControl} bg-select-bg w-full rounded-xl px-3 py-2 text-sm`}
          >
            <option value="all" className="bg-select-bg">{t.filters.statusAll}</option>
            <option value="2xx" className="bg-select-bg">{t.filters.status2xx}</option>
            <option value="3xx" className="bg-select-bg">{t.filters.status3xx}</option>
            <option value="4xx" className="bg-select-bg">{t.filters.status4xx}</option>
            <option value="5xx" className="bg-select-bg">{t.filters.status5xx}</option>
            <option value="error" className="bg-select-bg">{t.filters.statusError}</option>
          </select>
        </div>

        {/* 資源類型篩選 */}
        <div className="md:col-span-2 min-w-0">
          <label htmlFor={typeId} className="block text-sm font-medium text-text-sub mb-1">
            {t.filters.typeLabel}
          </label>
          <select
            id={typeId}
            value={filter.resourceType}
            onChange={(e) => update({ resourceType: e.target.value as 'all' | ResourceType })}
            className={`${styles.inputControl} bg-select-bg w-full rounded-xl px-3 py-2 text-sm`}
          >
            <option value="all" className="bg-select-bg">{t.filters.typeAll}</option>
            {RESOURCE_TYPES.map((rt) => (
              <option key={rt} value={rt} className="bg-select-bg">
                {t.resourceTypes[rt]}
              </option>
            ))}
          </select>
        </div>

        {/* 網域篩選 */}
        <div className="md:col-span-2 min-w-0">
          <label htmlFor={domainId} className="block text-sm font-medium text-text-sub mb-1">
            {t.filters.domainLabel}
          </label>
          <select
            id={domainId}
            value={filter.domain}
            onChange={(e) => update({ domain: e.target.value })}
            className={`${styles.inputControl} bg-select-bg w-full rounded-xl px-3 py-2 text-sm`}
          >
            <option value="all" className="bg-select-bg">{t.filters.domainAll}</option>
            {domains.map((domain) => (
              <option key={domain} value={domain} className="bg-select-bg">
                {domain}
              </option>
            ))}
          </select>
        </div>

        {/* 排序 */}
        <div className="md:col-span-2 min-w-0">
          <label htmlFor={sortId} className="block text-sm font-medium text-text-sub mb-1">
            {t.filters.sortLabel}
          </label>
          <div className="flex items-center gap-1.5">
            <select
              id={sortId}
              value={filter.sortField}
              onChange={(e) => update({ sortField: e.target.value as SortField })}
              className={`${styles.inputControl} bg-select-bg flex-1 min-w-0 rounded-xl px-2.5 py-2 text-sm`}
            >
              <option value="order" className="bg-select-bg">{t.filters.sortOrder}</option>
              <option value="time" className="bg-select-bg">{t.filters.sortTime}</option>
              <option value="ttfb" className="bg-select-bg">{t.filters.sortTtfb}</option>
              <option value="size" className="bg-select-bg">{t.filters.sortSize}</option>
              <option value="status" className="bg-select-bg">{t.filters.sortStatus}</option>
            </select>
            <button
              type="button"
              onClick={() =>
                update({ sortDirection: filter.sortDirection === 'asc' ? 'desc' : 'asc' })
              }
              className={`${styles.secondaryButton} px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0`}
            >
              {filter.sortDirection === 'asc' ? t.filters.sortAsc : t.filters.sortDesc}
            </button>
          </div>
        </div>
      </div>

      {/* 底部列：統計筆數、快捷按鈕、匯出 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
        <div className="text-xs sm:text-sm text-text-sub font-medium">
          {t.filters.showingCount
            .replace('{shown}', String(shownCount))
            .replace('{total}', String(totalCount))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className={`${styles.secondaryButton} px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer`}
          >
            {t.filters.resetFilters}
          </button>
          <button
            type="button"
            onClick={onExportFiltered}
            disabled={shownCount === 0}
            className={`${styles.primaryButton} inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <DownloadIcon size={14} />
            <span>{t.filters.exportFiltered}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
