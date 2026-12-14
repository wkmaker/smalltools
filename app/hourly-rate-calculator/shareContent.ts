// app/hourly-rate-calculator/shareContent.ts
// 分享文字與限動卡片內容的單一來源：主計算器與 Rank 專屬頁共用，文案一律走 translations.ts。
import type { CountryMatch, Milestone } from './utils.ts';
import { formatPrCode, getTaiwanRank } from './utils.ts';
import type { ShareCardData } from './shareCardImage';
import type { TRANSLATIONS } from './translations';

type HourlyRateTranslations = (typeof TRANSLATIONS)['zh-TW'];

/** 分享當下要呈現的結果（Rank 頁未帶參數時用里程碑預設值） */
export interface ShareSnapshot {
  pr: number;
  milestone: Milestone;
  realHourlyRate: number;
  nominalPR: number | null;
  country: CountryMatch;
}

export interface ShareContext {
  t: HourlyRateTranslations;
  isEn: boolean;
  workforce: number;
  year: number;
  isEstimated: boolean;
  origin: string;
  queryParamsString: string;
}

/** 依 PR 給 0～5 顆星（PR 0 為隱藏彩蛋，無星級） */
export function getStarCount(pr: number): number {
  if (pr <= 0) return 0;
  if (pr < 20) return 1;
  if (pr < 40) return 2;
  if (pr < 65) return 3;
  if (pr < 85) return 4;
  return 5;
}

export function buildShareContent(snapshot: ShareSnapshot, ctx: ShareContext) {
  const { t, isEn, workforce, year, isEstimated, origin, queryParamsString } = ctx;
  const { pr, milestone, realHourlyRate, nominalPR, country } = snapshot;

  const prText = pr.toFixed(1);
  const rate = Math.max(0, Math.round(realHourlyRate));
  const locale = t.numberLocale;
  const workforceText = t.formatWorkforce(workforce);
  const rankText =
    pr <= 0
      ? `${workforce.toLocaleString(locale)}${t.zeroRankNote}`
      : getTaiwanRank(pr, workforce).toLocaleString(locale);
  const starCount = getStarCount(pr);
  const label = isEn && milestone.label_en ? milestone.label_en : milestone.label;
  const desc = isEn && milestone.desc_en ? milestone.desc_en : milestone.desc;
  const countryName = isEn && country.name_en ? country.name_en : country.name;
  const nominalText = nominalPR === null ? null : nominalPR.toFixed(1);

  const path = `/hourly-rate-calculator/${t.urlLangPrefix}rank/${formatPrCode(milestone.pr)}/`;
  const url = `${origin}${path}?${queryParamsString}`;

  const text = t.shareText({
    pr: prText,
    label,
    stars: starCount === 0 ? t.noStars : '★'.repeat(starCount),
    desc,
    rate: rate.toLocaleString(locale),
    minuteValue: (rate / 60).toFixed(2),
    boba: (rate / 65).toFixed(1),
    rank: rankText,
    workforce: workforceText,
    country: countryName,
    nominalPr: nominalText,
    url,
  });

  const rows: ShareCardData['rows'] = [
    { label: t.cardRealRate, value: `$${rate.toLocaleString(locale)} / hr` },
    ...(nominalText ? [{ label: t.cardNominalPr, value: `PR ${nominalText}` }] : []),
    { label: t.cardRank, value: t.cardRankValue(rankText, workforceText) },
    { label: t.cardCountry, value: countryName },
  ];

  const card: ShareCardData = {
    brand: t.cardBrand,
    basis: t.cardBasis(year, isEstimated),
    prCaption: t.cardPrCaption,
    pr: prText,
    label,
    desc,
    rows,
    footer: t.cardFooter,
    url: `${origin.replace(/^https?:\/\//, '')}/hourly-rate-calculator/${t.urlLangPrefix}`,
  };

  return {
    text,
    url,
    title: t.shareTitle(rate.toLocaleString(locale), prText),
    card,
    filename: `hourly-rate-${formatPrCode(milestone.pr)}.png`,
  };
}
