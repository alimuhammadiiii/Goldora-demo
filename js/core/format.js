/* قالب‌بندی اعداد فارسی، تومان، وزن و تاریخ شمسی (بدون هیچ وابستگی بیرونی) */

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

export const faDigits = (v) => String(v).replace(/\d/g, (d) => FA[+d]);
export const enDigits = (v) =>
  String(v)
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));

export function num(n, dec = 0) {
  const x = Number(n) || 0;
  const s = Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return faDigits((x < 0 ? '−' : '') + s).replace(/,/g, '٬').replace(/\./g, '٫');
}

export const toman = (n) => `${num(Math.round(Number(n) || 0))} تومان`;

export function tomanCompact(n) {
  n = Number(n) || 0;
  const a = Math.abs(n);
  if (a >= 1e9) return `${num(n / 1e9, a >= 1e10 ? 1 : 2)} میلیارد تومان`;
  if (a >= 1e6) return `${num(n / 1e6, a >= 1e8 ? 0 : 1)} میلیون تومان`;
  if (a >= 1e4) return `${num(n / 1e3)} هزار تومان`;
  return toman(n);
}

export function weight(g, dec) {
  g = Number(g) || 0;
  const d = dec ?? (Math.round(g * 100) % 100 ? 2 : Math.round(g * 10) % 10 ? 1 : 0);
  return `${num(g, d)} گرم`;
}

export const percent = (p, dec = 0) => `${num(p, dec)}٪`;

export function karatName(karat, metal) {
  if (metal === 'silver' || karat === 925) return karat >= 999 ? 'نقره ۹۹۹' : 'نقره ۹۲۵';
  return { 750: '۱۸ عیار', 875: '۲۱ عیار', 999: '۲۴ عیار' }[karat] || `${faDigits(karat)} عیار`;
}

/* ---------- تقویم جلالی (الگوریتم استاندارد jalaali) ---------- */

function div(a, b) { return ~~(a / b); }
function mod(a, b) { return a - ~~(a / b) * b; }

function jalCal(jy) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm, jump, leap, n, i;
  if (jy < jp || jy >= breaks[bl - 1]) return null;
  for (i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm, jd;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];

export const isLeapJalali = (jy) => jalCal(jy)?.leap === 0;
export function monthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalali(jy) ? 30 : 29;
}

export const toDate = (input) => (input instanceof Date ? input : input ? new Date(input) : new Date());
export function toJalali(input) {
  const d = toDate(input);
  return d2j(g2d(d.getFullYear(), d.getMonth() + 1, d.getDate()));
}
export function toGregorian(jy, jm, jd) {
  const r = d2g(j2d(jy, jm, jd));
  return new Date(r.gy, r.gm - 1, r.gd);
}

const pad2 = (n) => faDigits(String(n).padStart(2, '0'));

export function fmtDate(input, opts = {}) {
  if (!input) return '—';
  const { jy, jm, jd } = toJalali(input);
  let s = `${opts.pad ? pad2(jd) : faDigits(jd)} ${JALALI_MONTHS[jm - 1]}`;
  if (opts.year !== false) s += ` ${faDigits(jy)}`;
  if (opts.weekday) s = `${WEEKDAYS[toDate(input).getDay()]} ${s}`;
  return s;
}
export function fmtMonth(input) {
  const { jy, jm } = toJalali(input);
  return `${JALALI_MONTHS[jm - 1]} ${faDigits(jy)}`;
}
export function fmtShort(input) {
  if (!input) return '—';
  const { jy, jm, jd } = toJalali(input);
  return `${faDigits(jy)}/${pad2(jm)}/${pad2(jd)}`;
}
export function fmtTime(input) {
  const d = toDate(input);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
export function fmtDateTime(input) {
  if (!input) return '—';
  return `${fmtDate(input)}، ساعت ${fmtTime(input)}`;
}
export function relative(input, now = new Date()) {
  if (!input) return '—';
  const d = toDate(input);
  const diff = Math.max(0, (now - d) / 1000);
  if (diff < 60) return 'همین حالا';
  if (diff < 3600) return `${faDigits(Math.floor(diff / 60))} دقیقه پیش`;
  if (diff < 86400 && d.getDate() === now.getDate()) return `${faDigits(Math.floor(diff / 3600))} ساعت پیش`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `دیروز، ${fmtTime(d)}`;
  if (diff < 86400 * 7) return `${faDigits(Math.floor(diff / 86400))} روز پیش`;
  return fmtDate(d);
}

export function dayKey(input) {
  const d = toDate(input);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function isSameDay(a, b) {
  return dayKey(a) === dayKey(b);
}
export function daysAgo(n, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d;
}
export function hoursAgo(n, now = new Date()) {
  return new Date(now.getTime() - n * 3600 * 1000);
}
export function weekdayShort(input) {
  return WEEKDAYS[toDate(input).getDay()].replace('سه‌شنبه', 'سه‌ش').replace('پنجشنبه', 'پنجش').replace('چهارشنبه', 'چهارش');
}
