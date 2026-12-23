/* موتور قیمت‌گذاری — توابع خالص و مستقل از داده و نمایش
   ارزش طلای خام = وزن معادل × نرخ
   اجرت: درصدی | گرمی | ثابت | بدون اجرت
   سود فروشنده: درصدی از (طلای خام + اجرت) یا مبلغ ثابت
   مالیات: درصدی از (طلای خام + اجرت + سود)
*/

import { num } from '../core/format.js';

export const RATE_BASE_KARAT = { gold18: 750, gold24: 999, silver925: 925, silver999: 999 };

export const MAKING_TYPES = [
  { id: 'percent', label: 'درصدی (٪ از طلای خام)' },
  { id: 'perGram', label: 'گرمی (تومان برای هر گرم)' },
  { id: 'fixed', label: 'ثابت (تومان)' },
  { id: 'none', label: 'بدون اجرت' },
];

export function rateKeyFor(product) {
  if (product.rateKey) return product.rateKey;
  if (product.metal === 'silver') return product.karat >= 999 ? 'silver999' : 'silver925';
  return product.karat >= 999 ? 'gold24' : 'gold18';
}

/** وزن معادل ۷۵۰ (فقط برای طلا؛ برای نقره null) */
export function equivalentWeight(product) {
  if (!product) return 0;
  if (product.metal === 'silver') return 0;
  return (Number(product.weight) || 0) * (Number(product.karat) || 750) / 750;
}

export function makingAmount(product, rawGold) {
  const m = product.making || { type: 'none', value: 0 };
  const v = Number(m.value) || 0;
  switch (m.type) {
    case 'percent': return (rawGold * v) / 100;
    case 'perGram': return (Number(product.weight) || 0) * v;
    case 'fixed': return v;
    default: return 0;
  }
}

export function profitAmount(product, rawGold, making, settings) {
  const p = product.profit;
  if (p && p.type === 'fixed') return Number(p.value) || 0;
  const rate = p && p.type === 'percent' && Number.isFinite(Number(p.value)) ? Number(p.value) : Number(settings.defaultProfit) || 0;
  return ((rawGold + making) * rate) / 100;
}

/**
 * محاسبهٔ کامل قیمت یک محصول
 * @returns {{mode:string, eqWeight:number, raw:number, making:number, profit:number, tax:number, round:number, total:number, rateKey:string, rateValue:number, vatRate:number, profitRate:number, computedAt:string}}
 */
export function calcPrice(product, rates, settings, now = new Date()) {
  const computedAt = now.toISOString();
  const eqWeight = equivalentWeight(product);
  if (!product) return null;
  if (product.pricingMode === 'manual') {
    const total = Math.round(Number(product.manualPrice) || 0);
    return { mode: 'manual', eqWeight, raw: 0, making: 0, profit: 0, tax: 0, round: 0, total, rateKey: null, rateValue: 0, vatRate: settings.vatRate, profitRate: 0, computedAt };
  }
  const rateKey = rateKeyFor(product);
  const base = RATE_BASE_KARAT[rateKey] || 750;
  const rateValue = Number(rates?.[rateKey]?.value) || 0;
  const karat = Number(product.karat) || base;
  const raw = (Number(product.weight) || 0) * (karat / base) * rateValue;
  const making = makingAmount(product, raw);
  const profit = profitAmount(product, raw, making, settings);
  const vatRate = Number(settings.vatRate) || 0;
  const tax = (raw + making + profit) * vatRate;
  const exact = raw + making + profit + tax;
  const step = Number(settings.roundTo) || 0;
  const total = step > 0 ? Math.round(exact / step) * step : Math.round(exact);
  return { mode: 'auto', eqWeight, raw, making, profit, tax, round: total - exact, total, rateKey, rateValue, vatRate, profitRate: settings.defaultProfit, computedAt };
}

export function makingLabel(product) {
  const m = product.making || { type: 'none', value: 0 };
  switch (m.type) {
    case 'percent': return `${num(m.value)}٪ درصدی`;
    case 'perGram': return `${num(m.value)} تومان/گرم`;
    case 'fixed': return `${num(m.value)} تومان ثابت`;
    default: return 'بدون اجرت';
  }
}

/** تخمین قیمت با پارامترهای دلخواه (محاسبه‌گر مشتری) */
export function calcCustom({ metal, karat, weight, makingType, makingValue, profitRate, vatRate }, rates) {
  const rateKey = metal === 'silver' ? (karat >= 999 ? 'silver999' : 'silver925') : karat >= 999 ? 'gold24' : 'gold18';
  const base = RATE_BASE_KARAT[rateKey];
  const rateValue = Number(rates?.[rateKey]?.value) || 0;
  const raw = weight * (karat / base) * rateValue;
  const making = makingType === 'percent' ? (raw * makingValue) / 100 : makingType === 'perGram' ? weight * makingValue : makingType === 'fixed' ? makingValue : 0;
  const profit = ((raw + making) * profitRate) / 100;
  const tax = (raw + making + profit) * vatRate;
  const exact = raw + making + profit + tax;
  const total = Math.round(exact / 1000) * 1000;
  return { eqWeight: metal === 'silver' ? 0 : (weight * karat) / 750, raw, making, profit, tax, round: total - exact, total, rateKey, rateValue };
}

/** نرخ‌های وابسته را از روی طلای ۱۸ عیار پیشنهاد می‌دهد (اعداد نمایشی) */
export function deriveRates(gold18, usd, ounce) {
  const r = (v) => Math.round(v / 1000) * 1000;
  return {
    gold24: r(gold18 * (999 / 750)),
    mesghal: r(gold18 * 4.6083 * (17 / 18)),
    ounceUsd: ounce,
    ounceToman: Math.round(((ounce * usd) / 31.1035) * (18 / 24)),
  };
}
