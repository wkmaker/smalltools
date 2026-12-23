/**
 * 號碼結構與核配資訊面板：拆解國碼／區碼／局碼／用戶碼，並顯示原始核配業者與攜碼提醒
 */
import React from 'react';
import styles from '../taiwan-phone-generator.module.css';
import type { PhoneTranslation } from '../translations';
import { NCC_LANDLINE_UPDATED, NCC_MOBILE_UPDATED } from '../data/ncc-allocations';
import { formatPhone, type PhoneFormatOptions, type PhoneInfo } from '../engine';
import { StatusBadge, carrierText, errorText, interpolate, regionText } from './display';

interface Segment {
  label: string;
  digits: string;
  accent?: boolean;
}

function buildSegments(t: PhoneTranslation, info: PhoneInfo, countryCode: boolean): Segment[] {
  const national = info.normalized;
  const first: Segment = countryCode
    ? { label: t.segCountryCode, digits: '+886' }
    : { label: t.segTrunkPrefix, digits: '0' };
  if (info.kind === 'mobile') {
    return [
      first,
      { label: t.segMobileBlock, digits: national.slice(1, 5), accent: true },
      { label: t.segMobileLine, digits: national.slice(5) },
    ];
  }
  const exchange = info.blockPrefix ?? '';
  return [
    first,
    { label: t.segAreaCode, digits: info.areaCode ?? '', accent: true },
    { label: t.segExchange, digits: exchange, accent: true },
    { label: t.segLine, digits: (info.subscriber ?? '').slice(exchange.length) },
  ];
}

interface PhoneDetailPanelProps {
  t: PhoneTranslation;
  info: PhoneInfo;
  formatOptions: PhoneFormatOptions;
}

export default function PhoneDetailPanel({ t, info, formatOptions }: PhoneDetailPanelProps) {
  return (
    <section className={`${styles.panel} mt-6 w-full`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold">
            {t.detailTitle}
            {info.valid && <span className={`ml-2 font-mono ${styles.accentText}`}>{formatPhone(info, formatOptions)}</span>}
          </h2>
          <p className="text-xs opacity-75 mt-1">{t.detailSubtitle}</p>
        </div>
        <StatusBadge t={t} status={info.allocation} />
      </div>

      {info.valid && info.kind ? (
        <div className="flex flex-col gap-4">
          <div className={styles.structureRow}>
            {buildSegments(t, info, formatOptions.countryCode).map((seg) => (
              <div key={seg.label} className={`${styles.structureCell} ${seg.accent ? styles.structureCellAccent : ''}`}>
                <span className="text-xs opacity-75">{seg.label}</span>
                <span className={`${styles.structureDigits} ${seg.accent ? styles.accentText : ''}`}>{seg.digits}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                [t.detailKind, t.kindNames[info.kind]],
                [t.detailRegion, regionText(t, info)],
                [t.detailCarrier, carrierText(t, info.carrier)],
                [t.detailStatus, info.allocation ? t.allocationNames[info.allocation] : t.carrierUnknown],
                [t.detailDomestic, formatPhone(info, { countryCode: false, separator: 'dash' })],
                [t.detailInternational, formatPhone(info, { countryCode: true, separator: 'none' })],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={styles.summaryStatCard}>
                <div className="text-xs opacity-75">{label}</div>
                <div className="text-sm font-semibold mt-0.5 break-all">{value}</div>
              </div>
            ))}
          </div>

          {info.carrier && (
            <div className={styles.portNotice} role="note">
              <svg className={styles.portNoticeIcon} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{t.portNoticeTitle}</div>
                <p className="text-xs leading-relaxed opacity-90 mt-0.5">{t.portNoticeBody}</p>
                {info.allocation === 'partially-recalled' && (
                  <p className="text-xs leading-relaxed opacity-90 mt-1">{t.recalledNotice}</p>
                )}
              </div>
            </div>
          )}
          {info.allocation === 'unallocated' && <p className="text-xs leading-relaxed opacity-85">{t.unallocatedNotice}</p>}
          <p className="text-xs opacity-75">
            {interpolate(t.dataSourceTemplate, { mobile: NCC_MOBILE_UPDATED, landline: NCC_LANDLINE_UPDATED })}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <p className={styles.errorText}>{errorText(t, info.errorCode)}</p>
          <p className="text-sm opacity-75">{t.detailEmptyHint}</p>
        </div>
      )}
    </section>
  );
}
