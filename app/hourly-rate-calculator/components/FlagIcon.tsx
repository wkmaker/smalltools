import React from 'react';
import { flagEmojiToCodes } from '../utils';

interface FlagIconProps {
  /** 資料檔的國旗 emoji 欄位（可含多面，以空白分隔），或直接給 ISO 代碼 */
  flag?: string;
  codes?: string[];
  /** 國旗高度（px），寬度依 3:2 比例 */
  height?: number;
  className?: string;
}

/**
 * 以靜態 SVG 顯示國旗（檔案由 scripts/copy-flags.mjs 複製到 public/flags/）。
 * 國旗旁一律已有國名文字，所以圖片是裝飾性的 alt=""，不重複朗讀。
 */
export default function FlagIcon({ flag, codes, height = 16, className = '' }: FlagIconProps) {
  const list = codes ?? flagEmojiToCodes(flag ?? '');
  if (list.length === 0) return null;
  const width = Math.round((height * 3) / 2);

  return (
    <span className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
      {list.map((code) => (
        <img
          key={code}
          src={`/flags/${code}.svg`}
          alt=""
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="rounded-sm border border-border-glass object-cover"
        />
      ))}
    </span>
  );
}
