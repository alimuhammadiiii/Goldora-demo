/* نمودارهای SVG سبک و خوانا — بدون کتابخانه */
import { num, tomanCompact } from './format.js';

const INK = '#1C1C1B';
const GOLD = '#BF9742';
const GRID = '#ECECEA';
const MUTED = '#8E8E89';

const shortTick = (v) => {
  if (v >= 1e9) return num(v / 1e9, 0) + ' م‌ت';
  if (v >= 1e6) return num(v / 1e6, v >= 1e7 ? 0 : 1) + ' م';
  if (v >= 1e3) return num(v / 1e3, 0) + ' ه';
  return num(v);
};

export function barChart(data, { height = 220, valueKey = 'amount', labelKey = 'label', formatValue = (v) => tomanCompact(v), highlightLast = true, ticks = 4, money = true } = {}) {
  if (!data.length) return '';
  const W = 600;
  const padL = 8;
  const padB = 28;
  const padT = 16;
  const innerW = W - padL * 2;
  const innerH = height - padB - padT;
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const bw = innerW / data.length;
  const barW = Math.min(44, bw * 0.56);
  const grid = Array.from({ length: ticks + 1 }, (_, i) => {
    const y = padT + innerH - (i / ticks) * innerH;
    return `<line x1="${padL}" x2="${W - padL}" y1="${y}" y2="${y}" stroke="${GRID}" ${i === 0 ? '' : 'stroke-dasharray="3 4"'}/><text x="${W - padL}" y="${y - 4}" text-anchor="end" font-size="10" fill="${MUTED}">${money ? shortTick((max * i) / ticks) : num(Math.round((max * i) / ticks))}</text>`;
  }).join('');
  const bars = data
    .map((d, i) => {
      const h = Math.max(2, (d[valueKey] / max) * innerH);
      const x = padL + i * bw + (bw - barW) / 2;
      const y = padT + innerH - h;
      const isLast = highlightLast && i === data.length - 1;
      const r = Math.min(6, barW / 2);
      return `<g class="transition"><rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="${r}" fill="${isLast ? GOLD : INK}" opacity="${isLast ? 1 : 0.82}"><title>${d[labelKey]}: ${formatValue(d[valueKey])}</title></rect><text x="${x + barW / 2}" y="${height - 8}" text-anchor="middle" font-size="11" fill="${MUTED}">${d[labelKey]}</text></g>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${W} ${height}" class="h-auto w-full" role="img" aria-label="نمودار ستونی">${grid}${bars}</svg>`;
}

export function areaChart(data, { height = 220, valueKey = 'amount', labelKey = 'label', every = 1, ticks = 4, money = true } = {}) {
  if (!data.length) return '';
  const W = 600;
  const padL = 8;
  const padB = 26;
  const padT = 14;
  const innerW = W - padL * 2;
  const innerH = height - padB - padT;
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const step = data.length > 1 ? innerW / (data.length - 1) : innerW;
  const pts = data.map((d, i) => [padL + i * step, padT + innerH - (d[valueKey] / max) * innerH]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${padT + innerH} L${pts[0][0].toFixed(1)} ${padT + innerH} Z`;
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  const grid = Array.from({ length: ticks + 1 }, (_, i) => {
    const y = padT + innerH - (i / ticks) * innerH;
    return `<line x1="${padL}" x2="${W - padL}" y1="${y}" y2="${y}" stroke="${GRID}" ${i === 0 ? '' : 'stroke-dasharray="3 4"'}/><text x="${W - padL}" y="${y - 4}" text-anchor="end" font-size="10" fill="${MUTED}">${money ? shortTick((max * i) / ticks) : num(Math.round((max * i) / ticks))}</text>`;
  }).join('');
  const labels = data
    .map((d, i) => {
      const show = i % every === 0 || i === data.length - 1;
      return show ? `<text x="${pts[i][0].toFixed(1)}" y="${height - 7}" text-anchor="middle" font-size="10" fill="${MUTED}">${d[labelKey]}</text>` : '';
    })
    .join('');
  const dots = data.map((d, i) => `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"><title>${d[labelKey]}: ${tomanCompact(d[valueKey])}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${W} ${height}" class="h-auto w-full" role="img" aria-label="نمودار خطی"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${INK}" stop-opacity=".18"/><stop offset="100%" stop-color="${INK}" stop-opacity="0"/></linearGradient></defs>${grid}<path d="${area}" fill="url(#${gid})"/><path d="${line}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}</svg>`;
}

export function donut(segments, { size = 168, thickness = 20, centerLabel = '', centerValue = '' } = {}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  let offset = 0;
  const arcs = segments
    .map((s) => {
      const len = (s.value / total) * C;
      const el = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${thickness}" stroke-dasharray="${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})" stroke-linecap="butt"><title>${s.label}: ${tomanCompact(s.value)}</title></circle>`;
      offset += len;
      return el;
    })
    .join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="max-w-full" role="img" aria-label="نمودار دایره‌ای">${arcs}<text x="${size / 2}" y="${size / 2 - 4}" text-anchor="middle" font-size="11" fill="${MUTED}">${centerLabel}</text><text x="${size / 2}" y="${size / 2 + 16}" text-anchor="middle" font-size="18" font-weight="800" fill="${INK}">${centerValue}</text></svg>`;
}

export function sparkline(values, { width = 120, height = 36, color = GOLD, fill = true } = {}) {
  if (!values.length) return '';
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const pts = values.map((v, i) => [i * step, height - 3 - ((v - min) / (max - min || 1)) * (height - 6)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" class="max-w-full" aria-hidden="true">${fill ? `<path d="${area}" fill="${color}" opacity=".14"/>` : ''}<path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/** نوار افقی ساده (HTML) برای رتبه‌بندی‌ها */
export function hbar(label, value, max, display, { color = 'bg-ink-900', sub = '' } = {}) {
  const pct = max ? Math.max(2, (value / max) * 100) : 0;
  return `<div class="py-2"><div class="mb-1.5 flex items-center justify-between gap-3 text-sm"><span class="truncate font-medium text-ink-800">${label}</span><span class="shrink-0 font-bold tabular">${display}</span></div><div class="h-2 w-full overflow-hidden rounded-full bg-ink-100"><div class="h-full rounded-full ${color}" style="width:${pct}%"></div></div>${sub ? `<div class="mt-1 text-xs text-ink-500">${sub}</div>` : ''}</div>`;
}

export const PALETTE = ['#1C1C1B', '#BF9742', '#3B6EA5', '#2F7D5B', '#B7791F', '#8E8E89', '#B23A3A', '#D6C3A3'];
