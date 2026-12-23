/**
 * 台灣電話區碼與號碼長度對照表（資料由 NCC 局碼核配推導，靜態輸出供搜尋引擎索引）
 */
import React from 'react';
import styles from '../taiwan-phone-generator.module.css';
import type { PhoneTranslation } from '../translations';
import { formatPhone, getRegionSummaries, validateTaiwanPhone } from '../engine';
import { interpolate } from './display';

const REGION_SUMMARIES = getRegionSummaries();
const MOBILE_EXAMPLE = '0912-345-678';

export default function AreaCodeTable({ t }: { t: PhoneTranslation }) {
  return (
    <section className={`${styles.panel} mt-6 w-full`}>
      <h2 className="text-base font-bold">{t.refTitle}</h2>
      <p className="text-xs opacity-75 mt-1 mb-4">{t.refSubtitle}</p>
      <div className={styles.tableWrapper}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>{t.refColAreaCode}</th>
              <th>{t.refColRegion}</th>
              <th>{t.refColLength}</th>
              <th>{t.refColExample}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="font-mono font-bold">09</td>
              <td>{t.refMobileRow}</td>
              <td>{t.refMobileLength}</td>
              <td className="font-mono whitespace-nowrap">{MOBILE_EXAMPLE}</td>
            </tr>
            {REGION_SUMMARIES.map((row) => (
              <tr key={row.id}>
                <td className="font-mono font-bold">{row.areaCode}</td>
                <td>{t.regionNames[row.id]}</td>
                <td>{row.lengths.map((length) => interpolate(t.refLengthTemplate, { length })).join(' / ')}</td>
                <td className="font-mono whitespace-nowrap">
                  {formatPhone(validateTaiwanPhone(row.exampleNational), { countryCode: false, separator: 'dash' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
