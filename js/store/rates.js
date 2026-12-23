/* صفحهٔ نرخ روز طلا و نقره (نمایشی) */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { rateChange } from '../core/selectors.js';
import { num, percent, fmtDateTime, relative } from '../core/format.js';

export function ratesView(root) {
  const s = getState();
  const order = ['gold18', 'gold24', 'mesghal', 'ounce', 'usd', 'silver925', 'silver999'];
  const last = s.rates.gold18;
  root.innerHTML = `
    <section class="border-b border-ink-100 bg-white"><div class="container-shell py-6 md:py-8"><div class="flex flex-wrap items-center gap-3"><h1 class="text-2xl font-extrabold md:text-3xl">نرخ روز طلا، نقره و ارز</h1><span class="badge badge-amber">نرخ‌های نمایشی — غیر واقعی</span></div><p class="mt-2 text-sm text-ink-500">آخرین به‌روزرسانی: ${fmtDateTime(last.updatedAt)} (${relative(last.updatedAt)}) · منبع: ${s.settings.rateSource}</p></div></section>
    <section class="container-shell py-8 md:py-12">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        ${order.map((k) => { const r = s.rates[k]; const ch = rateChange(r); const up = ch >= 0; return `<div class="card p-5 transition hover:border-gold-300"><div class="flex items-start justify-between gap-3"><div><div class="text-sm font-semibold text-ink-500">${r.label}</div><div class="mt-2 text-2xl font-extrabold tabular text-ink-900">${num(r.value)}</div><div class="mt-0.5 text-xs text-ink-500">${r.unit}</div></div><span class="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${up ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'}">${icon(up ? 'trend-up' : 'trend-down', 'w-3.5 h-3.5')}${percent(Math.abs(ch), 1)}</span></div><div class="mt-3 border-t border-ink-100 pt-3 text-xs leading-5 text-ink-500">${r.desc || ''}<div class="mt-1">نرخ قبلی: ${num(r.prev)}</div></div></div>`; }).join('')}
      </div>
      <div class="mt-8 grid gap-4 md:grid-cols-3">
        <a href="#/calculator" class="card group flex items-center gap-4 p-5 transition hover:border-gold-300"><span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-800">${icon('calculator', 'w-6 h-6')}</span><div><div class="font-extrabold">محاسبه‌گر قیمت</div><div class="mt-0.5 text-xs text-ink-500">وزن و اجرت را وارد کنید</div></div>${icon('chevron-left', 'w-5 h-5 ms-auto text-ink-300 group-hover:text-gold-600')}</a>
        <a href="#/products?cat=noMaking" class="card group flex items-center gap-4 p-5 transition hover:border-gold-300"><span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success-50 text-success-600">${icon('percent', 'w-6 h-6')}</span><div><div class="font-extrabold">پلاک بدون اجرت</div><div class="mt-0.5 text-xs text-ink-500">قیمت نزدیک به نرخ روز</div></div>${icon('chevron-left', 'w-5 h-5 ms-auto text-ink-300 group-hover:text-gold-600')}</a>
        <div class="card flex items-center gap-4 p-5"><span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ivory-100 text-ink-600">${icon('info', 'w-6 h-6')}</span><div><div class="font-extrabold">قیمت چگونه محاسبه می‌شود؟</div><div class="mt-0.5 text-xs leading-5 text-ink-500">طلای خام + اجرت ساخت + سود فروشنده + مالیات؛ با گرد کردن به هزار تومان.</div></div></div>
      </div>
      <p class="mt-6 text-xs leading-6 text-ink-500">${icon('alert', 'w-4 h-4 inline ms-1 -mt-0.5 text-warning-500')} این صفحه بخشی از یک نسخهٔ نمایشی است. نرخ‌ها به هیچ منبع زنده‌ای متصل نیستند و صرفاً برای نشان‌دادن نحوهٔ محاسبهٔ قیمت قرار گرفته‌اند.</p>
    </section>`;
}
