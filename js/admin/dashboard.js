/* داشبورد اصلی — نمای یک‌نگاه فروشگاه؛ همهٔ اعداد از همان دادهٔ سفارش‌ها/موجودی محاسبه می‌شوند */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, statusBadge, stockBadge, emptyState } from '../core/ui.js';
import { barChart, areaChart, sparkline } from '../core/charts.js';
import { dashboardStats, salesSeries, periodSales, PENDING_STATUSES, rateChange, stockState, availableOf, priceOf, ORDER_STATUSES } from '../core/selectors.js';
import { simulateRates, setConsultStatus } from '../core/operations.js';
import { num, tomanCompact, percent, weight, fmtDate, relative, fmtDateTime } from '../core/format.js';
import { formatPhone } from '../core/utils.js';

let tab = 'week';

const ACT_ICON = { order: ['receipt', 'info'], sms: ['message', 'success'], rate: ['activity', 'gold'], product: ['box', 'ink'], danger: ['alert', 'danger'], stock: ['archive', 'warning'], consult: ['phone', 'success'], banner: ['image', 'info'], settings: ['settings', 'ink'] };

export function dashboard(root) {
  const s = getState();
  const d = dashboardStats(s);
  const ps = periodSales(s);
  const week = salesSeries(s, 7);
  const month = salesSeries(s, 30).map((x) => ({ ...x, label: x.label.length ? num(Number(x.label)) : x.label }));
  const series = tab === 'week' ? week : month;
  const total = series.reduce((a, x) => a + x.amount, 0);
  const change = tab === 'week' ? ps.weekChange : ps.monthChange;
  const latest = [...s.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
  const pending = s.orders.filter((o) => PENDING_STATUSES.includes(o.status)).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const consults = s.consults.filter((q) => q.status === 'new');
  const low = d.lowStock.slice(0, 5);
  const acts = s.activities.slice(0, 9);
  const rates = ['gold18', 'gold24', 'mesghal', 'usd'].map((k) => s.rates[k]);
  const today = fmtDate(new Date(), { weekday: true });
  const hour = new Date().getHours();

  root.innerHTML = `
    <div class="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div><div class="text-sm text-ink-500">${hour < 12 ? 'صبح بخیر' : hour < 17 ? 'ظهر بخیر' : 'عصر بخیر'} — ${today}</div><h2 class="mt-0.5 text-xl font-extrabold md:text-2xl">خلاصهٔ وضعیت فروشگاه</h2></div>
      <div class="flex flex-wrap gap-2">
        <a href="#/products/new" class="btn btn-primary btn-sm md:btn">${icon('plus', 'w-4 h-4')} افزودن محصول</a>
        <a href="#/rates" class="btn btn-outline btn-sm md:btn">${icon('coins', 'w-4 h-4')} به‌روزرسانی نرخ</a>
        <a href="#/sms" class="btn btn-outline btn-sm md:btn">${icon('send', 'w-4 h-4')} ارسال پیامک</a>
      </div>
    </div>

    <div class="grid grid-cols-12 gap-3 md:gap-4">
      <div class="col-span-12 card relative overflow-hidden p-5 md:col-span-6 xl:col-span-4">
        <div class="flex items-start justify-between gap-3"><div><div class="text-xs font-semibold text-ink-500">فروش امروز</div><div class="mt-1.5 text-2xl font-extrabold tabular text-ink-900 md:text-3xl">${tomanCompact(d.todaySales)}</div><div class="mt-1 flex items-center gap-1.5 text-xs font-semibold ${d.salesChange == null ? 'text-ink-500' : d.salesChange >= 0 ? 'text-success-600' : 'text-danger-600'}">${d.salesChange == null ? 'بدون دادهٔ مقایسه با دیروز' : `${icon(d.salesChange >= 0 ? 'trend-up' : 'trend-down', 'w-3.5 h-3.5')}${percent(Math.abs(d.salesChange), 1)} نسبت به دیروز`}</div></div><span class="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700">${icon('banknote', 'w-5 h-5')}</span></div>
        <div class="mt-3 h-14">${sparkline(week.map((x) => x.amount), { width: 320, height: 56 })}</div>
        <div class="mt-2 flex items-center justify-between text-xs text-ink-500"><span>${num(d.todayOrders)} سفارش امروز</span><a href="#/orders" class="link">دیدن سفارش‌ها</a></div>
      </div>
      <a href="#/orders?tab=pending" class="col-span-6 card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:shadow-lift xl:col-span-2"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">سفارش‌های باز</span>${icon('receipt', 'w-4 h-4 text-ink-400')}</div><div class="mt-2 text-2xl font-extrabold tabular">${num(d.pendingOrders)}</div><div class="mt-1 text-2xs text-ink-500">${num(d.todayOrders)} مورد امروز</div></a>
      <a href="#/orders?tab=pending" class="col-span-6 card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:shadow-lift xl:col-span-2"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">درخواست‌های جدید</span><span class="relative">${icon('bell', 'w-4 h-4 text-ink-400')}${d.newRequests ? '<span class="absolute -end-0.5 -top-0.5 h-2 w-2 rounded-full bg-danger-500"></span>' : ''}</span></div><div class="mt-2 text-2xl font-extrabold tabular">${num(d.newRequests)}</div><div class="mt-1 text-2xs text-ink-500">${num(consults.length)} مشاوره + ${num(d.pendingOrders)} سفارش</div></a>
      <a href="#/customers" class="col-span-6 card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:shadow-lift xl:col-span-2"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">مشتریان جدید</span>${icon('users', 'w-4 h-4 text-ink-400')}</div><div class="mt-2 text-2xl font-extrabold tabular">${num(d.newCustomers)}</div><div class="mt-1 text-2xs text-ink-500">${num(d.newCustomersMonth)} در این ماه</div></a>
      <a href="#/inventory" class="col-span-12 card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:shadow-lift md:col-span-6 xl:col-span-2"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">وزن موجودی</span>${icon('scale', 'w-4 h-4 text-ink-400')}</div><div class="mt-2 text-2xl font-extrabold tabular">${num(d.inventoryWeight, 0)}<span class="ms-1 text-xs font-medium text-ink-500">گرم</span></div><div class="mt-1 text-2xs leading-5 text-ink-500">${num(d.productCount)} محصول · رزرو ${num(d.reservedCount)} · قابل فروش ${num(d.availableCount)}</div></a>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-3 md:gap-4">
      <div class="col-span-12 card xl:col-span-8">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4">
          <div><h2 class="text-base font-extrabold">نمودار فروش</h2><div class="mt-0.5 text-xs text-ink-500">${tab === 'week' ? 'هفتگی — ۷ روز اخیر' : 'ماهانه — ۳۰ روز اخیر'}</div></div>
          <div class="flex items-center gap-3">
            <div class="text-end"><div class="text-lg font-extrabold tabular">${tomanCompact(total)}</div>${change != null ? `<div class="text-2xs font-semibold ${change >= 0 ? 'text-success-600' : 'text-danger-600'}">${percent(Math.abs(change), 1)} ${change >= 0 ? 'رشد' : 'افت'}</div>` : ''}</div>
            <div class="flex rounded-xl bg-ink-100 p-1 text-xs font-bold"><button class="rounded-lg px-3 py-1.5 ${tab === 'week' ? 'bg-white shadow-card text-ink-900' : 'text-ink-500'}" data-tab="week">هفتگی</button><button class="rounded-lg px-3 py-1.5 ${tab === 'month' ? 'bg-white shadow-card text-ink-900' : 'text-ink-500'}" data-tab="month">ماهانه</button></div>
          </div>
        </div>
        <div class="p-5">${tab === 'week' ? barChart(week, { height: 220 }) : areaChart(month, { height: 220, every: 5 })}</div>
      </div>
      <div class="col-span-12 card xl:col-span-4">
        <div class="flex items-center justify-between border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">وضعیت نرخ بازار</h2><div class="mt-0.5 text-xs text-ink-500">به‌روزرسانی ${relative(s.rates.gold18.updatedAt)} · نمایشی</div></div>${icon('coins', 'w-5 h-5 text-gold-600')}</div>
        <div class="divide-y divide-ink-100 px-5">${rates.map((r) => { const ch = rateChange(r); return `<div class="flex items-center justify-between gap-3 py-3"><div><div class="text-sm font-semibold">${r.label}</div><div class="text-xs text-ink-500">${r.unit}</div></div><div class="text-end"><div class="text-sm font-extrabold tabular">${num(r.value)}</div><div class="text-2xs font-bold ${ch >= 0 ? 'text-success-600' : 'text-danger-600'}">${ch >= 0 ? '+' : '−'}${percent(Math.abs(ch), 1)}</div></div></div>`; }).join('')}</div>
        <div class="grid grid-cols-2 gap-2 border-t border-ink-100 p-4"><a href="#/rates" class="btn btn-outline btn-sm">تغییر دستی نرخ</a><button class="btn btn-soft-gold btn-sm" data-simulate>${icon('zap', 'w-4 h-4')} شبیه‌سازی نوسان</button></div>
        ${s.lastRateImpact ? `<div class="px-4 pb-4 text-2xs leading-5 text-ink-500">آخرین تغییر نرخ: قیمت ${num(s.lastRateImpact.changed)} محصول به‌روزرسانی شد (بیشترین تغییر ${s.lastRateImpact.maxChange >= 0 ? '+' : ''}${percent(s.lastRateImpact.maxChange, 1)}).</div>` : ''}
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-3 md:gap-4">
      <div class="col-span-12 card xl:col-span-8">
        <div class="flex items-center justify-between border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">آخرین سفارش‌ها</h2><a href="#/orders" class="link text-sm">همهٔ سفارش‌ها</a></div>
        <div class="overflow-x-auto"><table class="tbl min-w-[640px]"><thead><tr><th>شماره</th><th>مشتری</th><th>محصول</th><th>مبلغ</th><th>وضعیت</th><th>زمان</th></tr></thead><tbody>
          ${latest.map((o) => `<tr class="cursor-pointer" data-order="${o.id}"><td class="font-bold tabular">${o.code}</td><td><div class="font-semibold">${o.customerName}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(o.phone)}</div></td><td class="max-w-[200px] truncate">${o.items.map((i) => i.name).join('، ')}</td><td class="font-bold tabular">${num(o.total)}</td><td>${statusBadge(o.status)}</td><td class="text-xs text-ink-500 whitespace-nowrap">${relative(o.createdAt)}</td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="col-span-12 card xl:col-span-4">
        <div class="flex items-center justify-between border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">محصولات کم‌موجودی</h2><a href="#/inventory?tab=low" class="link text-sm">انبار</a></div>
        ${low.length ? `<div class="divide-y divide-ink-100 px-5">${low.map((p) => `<a href="#/products/${p.id}/edit" class="flex items-center gap-3 py-3"><img src="${p.image}" alt="" class="h-11 w-11 rounded-lg object-cover"><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">${p.name}</div><div class="text-xs text-ink-500">قابل فروش ${num(availableOf(p, s))} از ${num(p.stock)} · ${weight(p.weight)}</div></div>${stockBadge(stockState(p, s))}</a>`).join('')}</div>` : emptyState({ iconName: 'check-circle', title: 'همهٔ محصولات موجودی کافی دارند' })}
        <div class="border-t border-ink-100 p-4"><div class="mb-2 text-xs font-semibold text-ink-500">ارزش تقریبی موجودی قابل فروش</div><div class="text-xl font-extrabold tabular">${tomanCompact(d.inventoryValue)}</div><div class="mt-1 text-xs text-ink-500">وزن معادل ۷۵۰: ${num(d.inventoryEq, 0)} گرم · نقره: ${num(d.inventorySilver, 0)} گرم</div></div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-3 md:gap-4">
      <div class="col-span-12 card xl:col-span-6">
        <div class="border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">فعالیت‌های اخیر</h2></div>
        <ol class="px-5 py-2">${acts.map((a) => { const [ic, tone] = ACT_ICON[a.type] || ACT_ICON.order; return `<li class="flex gap-3 py-2.5"><span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-${tone}-50 text-${tone}-600">${icon(ic, 'w-4 h-4')}</span><div class="min-w-0 flex-1"><div class="text-sm leading-6">${a.text}</div><div class="text-2xs text-ink-500">${relative(a.at)} · ${fmtDateTime(a.at)}</div></div></li>`; }).join('')}</ol>
      </div>
      <div class="col-span-12 card xl:col-span-6">
        <div class="flex items-center justify-between border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">درخواست‌ها و اعلان‌های مهم</h2><span class="badge badge-red">${num(d.newRequests)} جدید</span></div>
        ${consults.length ? `<div class="border-b border-ink-100 px-5"><div class="pt-3 text-xs font-bold text-ink-500">درخواست مشاوره</div>${consults.map((q) => `<div class="flex items-start gap-3 py-3"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-50 text-success-600">${icon('phone', 'w-4 h-4')}</span><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">${q.name} — ${q.topic}</div><div class="truncate text-xs text-ink-500">${q.message || ''}</div><div class="mt-1 text-2xs text-ink-500">${relative(q.at)}</div></div><a href="tel:${q.phone}" class="btn btn-outline btn-sm">${icon('phone', 'w-3.5 h-3.5')} تماس</a><button class="btn btn-ghost btn-sm" data-done="${q.id}">انجام شد</button></div>`).join('')}</div>` : ''}
        <div class="px-5 py-3"><div class="text-xs font-bold text-ink-500">سفارش‌های در انتظار بررسی</div>
          ${pending.length ? pending.slice(0, 4).map((o) => `<a href="#/orders/${o.id}" class="flex items-center gap-3 py-2.5"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-info-50 text-info-600">${icon('receipt', 'w-4 h-4')}</span><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">${o.code} — ${o.customerName}</div><div class="text-xs text-ink-500">${o.items.map((i) => i.name).join('، ')}</div></div>${statusBadge(o.status)}</a>`).join('') : '<div class="py-3 text-sm text-ink-500">سفارش در انتظاری نیست.</div>'}
        </div>
        <div class="border-t border-ink-100 px-5 py-3 text-xs text-ink-500">${icon('info', 'w-4 h-4 inline ms-1 -mt-0.5 text-gold-600')} سفارش‌های تأییدشده با تغییر نرخ دست نمی‌خورند؛ فقط محصولات ویترین دوباره قیمت می‌گیرند.</div>
      </div>
    </div>`;

  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(root); }));
  root.querySelectorAll('[data-order]').forEach((tr) => tr.addEventListener('click', () => { location.hash = `#/orders/${tr.dataset.order}`; }));
  root.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', () => setConsult(b.dataset.done)));
  root.querySelector('[data-simulate]')?.addEventListener('click', () => {
    const r = simulateRates();
    toast(`قیمت ${num(r.impact.changed)} محصول دوباره محاسبه شد؛ بیشترین تغییر ${r.impact.maxChange >= 0 ? '+' : ''}${percent(r.impact.maxChange, 1)}. سفارش‌های تأییدشده بدون تغییر ماندند.`, 'info', { title: 'نوسان شبیه‌سازی‌شده اعمال شد', duration: 5000 });
  });
}
function render(root) { dashboard(root); }
function setConsult(id) { setConsultStatus(id, 'done'); toast('درخواست مشاوره به‌عنوان انجام‌شده ثبت شد'); }
