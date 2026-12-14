import React from 'react';
import styles from '../hourly-rate-calculator.module.css';

interface RankPurchasingPowerProps {
  displayHourlyRate: number;
  isEn: boolean;
}

/** 趣味時薪購買力自由度指數：珍奶、便當、拿鐵、電影票、iPhone（從 RankHeroBanner 拆出） */
export default function RankPurchasingPower({ displayHourlyRate, isEn }: RankPurchasingPowerProps) {
  const rate = displayHourlyRate;
  const zero = rate <= 0;

  const items = [
    {
      key: 'boba',
      icon: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L5.605 15.13a2 2 0 00-1.806.547M8 4h8l-1 5H9L8 4z',
      label: isEn ? 'Boba Milk Tea' : '珍珠奶茶自由',
      value: zero
        ? (isEn ? '1 hr = 0 cups' : '1小時 = 0 (抓空氣喝) 杯')
        : isEn ? `1 hr = ${(rate / 65).toFixed(1)} cups` : `1小時 = ${(rate / 65).toFixed(1)} 杯`,
    },
    {
      key: 'bento',
      icon: 'M12 8v13m0-13V3m0 0l-4 4m4-4l4 4M4 11h16M4 15h16M4 19h16',
      label: isEn ? 'Bento Lunchbox' : '排骨便當自由',
      value: zero
        ? (isEn ? '1 hr = 0 meals' : '1小時 = 0 (扒朋友白飯) 個')
        : isEn ? `1 hr = ${(rate / 100).toFixed(1)} meals` : `1小時 = ${(rate / 100).toFixed(1)} 個`,
    },
    {
      key: 'latte',
      icon: 'M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3',
      label: isEn ? 'Starbucks Latte' : '星巴克拿鐵自由',
      value: zero
        ? (isEn ? '1 hr = 0 cups' : '1小時 = 0 (白開水喝飽) 杯')
        : isEn ? `1 hr = ${(rate / 150).toFixed(1)} cups` : `1小時 = ${(rate / 150).toFixed(1)} 杯`,
    },
    {
      key: 'movie',
      icon: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z',
      label: isEn ? 'Movie Ticket' : '威秀電影票自由',
      value: zero
        ? (isEn ? 'Work ∞ hrs/ticket' : '幹活 ∞ (下輩子再看) 小時換1張')
        : isEn ? `Work ${(330 / rate).toFixed(1)} hrs/ticket` : `幹活 ${(330 / rate).toFixed(1)} 小時換1張`,
    },
    {
      key: 'iphone',
      icon: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z',
      label: 'iPhone 17 Pro 256G',
      value: zero
        ? (isEn ? 'Work ∞ hrs' : '需幹活 ∞ (做夢比較快) 小時')
        : isEn ? `Work ${Math.round(46900 / rate)} hrs` : `需幹活 ${Math.round(46900 / rate)} 小時`,
    },
  ];

  return (
    <div>
      <h3 className="text-xs font-bold text-text-sub mb-3 flex items-center gap-1.5 uppercase tracking-wider">
        <svg className={`w-4 h-4 ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
        {isEn ? 'Hourly Purchasing Power Index' : '趣味時薪購買力自由度指數'}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {items.map((item) => (
          <div key={item.key} className="p-3 rounded-xl bg-surface-glass border border-border-glass text-center">
            <svg className={`w-5 h-5 mb-1 mx-auto ${styles.themeAccentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={item.icon} />
            </svg>
            <span className="text-xs text-text-sub block mb-0.5">{item.label}</span>
            <span className="text-xs font-bold text-text-main font-mono">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
