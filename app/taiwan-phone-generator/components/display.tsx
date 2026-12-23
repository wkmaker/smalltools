/**
 * 台灣電話產生器 — 顯示層共用輔助（文案組字、徽章、分段按鈕）
 */
import React from 'react';
import styles from '../taiwan-phone-generator.module.css';
import type { PhoneTranslation } from '../translations';
import {
  CARRIER_MERGED_INTO,
  type AllocationStatus,
  type CarrierId,
  type PhoneInfo,
  type PhoneValidationErrorCode,
} from '../engine';

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/** 業者顯示名稱；已合併業者附註存續業者 */
export function carrierText(t: PhoneTranslation, id: CarrierId | null): string {
  if (!id) return t.carrierUnknown;
  const target = CARRIER_MERGED_INTO[id];
  return target
    ? interpolate(t.carrierMergedTemplate, { name: t.carrierNames[id], target: t.carrierNames[target] })
    : t.carrierNames[id];
}

export function regionText(t: PhoneTranslation, info: PhoneInfo): string {
  if (info.kind !== 'landline') return t.carrierUnknown;
  if (info.nationwide) return `0${info.areaCode} ${t.nationwideLabel}`;
  return info.regionId ? t.regionNames[info.regionId] : t.carrierUnknown;
}

export function errorText(t: PhoneTranslation, code: PhoneValidationErrorCode | null): string {
  switch (code) {
    case 'EMPTY':
      return t.errEmpty;
    case 'INVALID_CHARS':
      return t.errInvalidChars;
    case 'FOREIGN_COUNTRY_CODE':
      return t.errForeignCountryCode;
    case 'SPECIAL_SERVICE':
      return t.errSpecialService;
    case 'UNKNOWN_PREFIX':
      return t.errUnknownPrefix;
    case 'INVALID_LENGTH':
      return t.errInvalidLength;
    default:
      return '';
  }
}

export function StatusBadge({ t, status }: { t: PhoneTranslation; status: AllocationStatus | null }) {
  if (!status) return <span className={styles.badgeInvalid}>{t.carrierUnknown}</span>;
  const cls =
    status === 'allocated' ? styles.badgeValid : status === 'partially-recalled' ? styles.badgeWarn : styles.badgeNeutral;
  return <span className={cls}>{t.allocationNames[status]}</span>;
}

interface SegmentedButtonsProps<T extends string | number> {
  items: readonly { id: T; label: string }[];
  current: T;
  onSelect: (id: T) => void;
  columns: string;
}

export function SegmentedButtons<T extends string | number>({ items, current, onSelect, columns }: SegmentedButtonsProps<T>) {
  return (
    <div className={`grid ${columns} gap-2`}>
      {items.map((item) => (
        <button
          key={String(item.id)}
          type="button"
          aria-pressed={current === item.id}
          className={`${styles.countBtn} ${current === item.id ? styles.countBtnActive : ''}`}
          onClick={() => onSelect(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
