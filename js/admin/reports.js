/* گزارش‌ها و تحلیل فروش — نمودارهای ساده و خوانا با خروجی CSV */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, badge } from '../core/ui.js';
import { barChart, areaChart, hbar, donut, PALETTE } from '../core/charts.js';
import { salesSeries, weeklySeries, productSales, topProducts, lowProducts, inventoryByCategory, inventoryByKarat, campaignPerformance, newCustomersSeries, customerStats, customerGroup, CUSTOMER_GROUPS, category, availableOf, priceOf, stockState, isInStock } from '../core/selectors.js';
import { num, toman, tomanCompact, percent, weight, karatName, fmtDate, fmtMonth } from '../core/format.js';
import { csvDownload, sum, sortBy } from '../core/utils.js';

const ui = { tab: 'sales', period: 'day' };

export function reports(root, params = {}) {
  if (params.tab) ui.tab = params.tab;
  const s = getState();
  const tabs = [['sales', 'فروش', 'chart'], ['products', 'محصولات', 'box'], ['inventory', 'موجودی', 'archive'], ['customers', 'مشتریان', 'users'], ['campaigns', 'کمپین‌ها', 'megaphone']];
  root.innerHTML = `<div class="no-scrollbar mb-4 flex gap-2 overflow-x-auto">${tabs.map(([k, l, ic]) => `<button class="chip !min-h-[44px] ${ui.tab === k ? 'chip-active' : ''}" data-tab="${k}">${icon(ic, 'w-4 h-4')}${l}</button>`).join('')}</div><div data-panel></div>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.tab; reports(root, params); }));
  const panel = root.querySelector('[data-panel]');
  const views = { sales: salesView, products: productsView, inventory: inventoryView, customers: customersView, campaigns: campaignsView };
  panel.innerHTML = views[ui.tab](s);
  panel.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => { ui.period = b.dataset.period; reports(root, params); }));
  panel.querySelectorAll('[data-csv]').forEach((b) => b.addEventListener('click', () => { const rows = CSV[b.dataset.csv](s, ui.period); csvDownload(`goldora-${b.dataset.csv}.csv`, rows); toast('فایل CSV دانلود شد'); }));
}

const kpi = (l, v, sub = '') => `<div class="card p-4"><div class="text-xs font-semibold text-ink-500">${l}</div><div class="mt-1.5 text-xl font-extrabold tabular">${v}</div>${sub ? `<div class="text-2xs text-ink-500">${sub}</div>` : ''}</div>`;
const cardHead = (title, sub = '', action = '') => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">${title}</h2>${sub ? `<div class="text-xs text-ink-500">${sub}</div>` : ''}</div>${action}</div>`;

function salesView(s) {
  const period = ui.period;
  const series = period === 'day' ? salesSeries(s, 7) : period === 'week' ? weeklySeries(s, 6) : salesSeries(s, 30).map((x) => ({ ...x, label: num(Number(x.label)) }));
  const total = sum(series, (x) => x.amount);
  const orders = sum(series, (x) => x.orders);
  const weightTotal = sum(series, (x) => x.weight);
  const best = sortBy(series, (x) => x.amount, true)[0];
  return `<div class="grid grid-cols-2 gap-3 md:grid-cols-4">${kpi('مبلغ کل فروش', tomanCompact(total), period === 'day' ? '۷ روز اخیر' : period === 'week' ? '۶ هفتهٔ اخیر' : '۳۰ روز اخیر')}${kpi('تعداد سفارش', num(orders), 'تکمیل‌شده')}${kpi('میانگین هر سفارش', orders ? tomanCompact(total / orders) : '—', `${num(orders ? weightTotal / orders : 0, 1)} گرم در میانگین`)}${kpi('پرفروش‌ترین بازه', best ? best.label : '—', best ? tomanCompact(best.amount) : '')}</div>
    <div class="card mt-4">${cardHead('روند فروش', 'فقط سفارش‌های تکمیل‌شده', `<div class="flex rounded-xl bg-ink-100 p-1 text-xs font-bold">${[['day', 'روزانه (۷ روز)'], ['week', 'هفتگی (۶ هفته)'], ['month', 'ماهانه (۳۰ روز)']].map(([k, l]) => `<button class="rounded-lg px-3 py-1.5 ${period === k ? 'bg-white shadow-card text-ink-900' : 'text-ink-500'}" data-period="${k}">${l}</button>`).join('')}</div>`)}<div class="p-5">${period === 'month' ? areaChart(series, { height: 240, every: 5 }) : barChart(series, { height: 240 })}</div></div>
    <div class="card mt-4">${cardHead('جدول تفصیلی', 'به ترتیب زمان', `<button class="btn btn-outline btn-sm" data-csv="sales">${icon('download', 'w-4 h-4')} خروجی CSV</button>`)}<div class="overflow-x-auto"><table class="tbl min-w-[520px]"><thead><tr><th>بازه</th><th class="text-end">سفارش‌ها</th><th class="text-end">وزن فروش‌رفته</th><th class="text-end">مبلغ فروش</th><th class="text-end">میانگین سفارش</th></tr></thead><tbody>${[...series].reverse().map((x) => `<tr><td class="font-semibold">${period === 'day' ? fmtDate(x.date) : x.label}</td><td class="text-end tabular">${num(x.orders)}</td><td class="text-end tabular">${weight(x.weight)}</td><td class="text-end font-bold tabular">${num(x.amount)}</td><td class="text-end tabular text-ink-500">${x.orders ? num(x.amount / x.orders) : '—'}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function productsView(s) {
  const top = topProducts(s, 30, 8);
  const low = lowProducts(s, 30, 8).filter((x) => isInStock(x.product, s));
  const lowStock = s.products.filter((p) => p.status === 'active' && ['low', 'out', 'held'].includes(stockState(p, s)));
  const maxTop = Math.max(1, ...top.map((x) => x.revenue));
  return `<div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <div class="card">${cardHead('محصولات پرفروش', '۳۰ روز اخیر بر اساس مبلغ', `<button class="btn btn-outline btn-sm" data-csv="top">${icon('download', 'w-4 h-4')} CSV</button>`)}<div class="px-5 py-2">${top.map((x, i) => hbar(`${num(i + 1)}. ${x.product.name}`, x.revenue, maxTop, tomanCompact(x.revenue), { sub: `${num(x.qty)} عدد فروخته شده · ${weight(x.product.weight * x.qty)}` })).join('')}</div></div>
    <div class="card">${cardHead('محصولات کم‌فروش', 'بیشترین موجودی با کمترین فروش', `<button class="btn btn-outline btn-sm" data-csv="low">${icon('download', 'w-4 h-4')} CSV</button>`)}<div class="px-5 py-2">${low.map((x) => `<div class="flex items-center gap-3 border-b border-ink-50 py-2.5 last:border-0"><img src="${x.product.image}" class="h-10 w-10 rounded-lg object-cover"><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">${x.product.name}</div><div class="text-xs text-ink-500">${x.qty ? `${num(x.qty)} فروش · ` : 'بدون فروش در ۳۰ روز'}قابل فروش ${num(availableOf(x.product, s))}</div></div>${badge(tomanCompact(availableOf(x.product, s) * priceOf(x.product, s).total), 'gray')}</div>`).join('')}</div></div>
  </div>
  <div class="card mt-4">${cardHead('محصولات کم‌موجودی', 'هشدار خرید یا ورود کالا', `<a href="#/inventory?tab=low" class="btn btn-outline btn-sm">انبار</a>`)}<div class="overflow-x-auto"><table class="tbl min-w-[520px]"><thead><tr><th>محصول</th><th>دسته</th><th class="text-end">موجودی</th><th class="text-end">رزروشده</th><th class="text-end">قابل فروش</th><th>وضعیت</th></tr></thead><tbody>${lowStock.map((x) => `<tr><td class="font-semibold">${x.name}</td><td class="text-sm">${category(x.categoryId, s)?.name}</td><td class="text-end tabular">${num(x.stock)}</td><td class="text-end tabular">${num(sum(s.orders.filter((o) => ['reserved', 'paid', 'ready'].includes(o.status)), (o) => o.items.filter((i) => i.productId === x.id).reduce((a, i) => a + i.qty, 0)))}</td><td class="text-end font-bold tabular">${num(availableOf(x, s))}</td><td>${badge({ low: 'کم‌موجودی', out: 'ناموجود', held: 'رزروشده' }[stockState(x, s)], { low: 'amber', out: 'red', held: 'blue' }[stockState(x, s)])}</td></tr>`).join('') || '<tr><td colspan="6" class="text-center text-ink-500">همهٔ محصولات موجودی کافی دارند</td></tr>'}</tbody></table></div></div>`;
}

function inventoryView(s) {
  const byCat = inventoryByCategory(s);
  const byK = inventoryByKarat(s);
  const totalVal = sum(byCat, (x) => x.value);
  return `<div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
    <div class="card">${cardHead('ارزش و وزن موجودی بر اساس دسته', 'فقط موجودی قابل فروش', `<button class="btn btn-outline btn-sm" data-csv="inventory">${icon('download', 'w-4 h-4')} CSV</button>`)}<div class="overflow-x-auto"><table class="tbl min-w-[560px]"><thead><tr><th>دسته</th><th class="text-end">تعداد کل</th><th class="text-end">قابل فروش</th><th class="text-end">وزن کل</th><th class="text-end">معادل ۷۵۰</th><th class="text-end">ارزش قابل فروش</th><th>سهم</th></tr></thead><tbody>${byCat.map((x) => `<tr><td class="font-bold">${x.category.name}</td><td class="text-end tabular">${num(x.stock)}</td><td class="text-end tabular">${num(x.available)}</td><td class="text-end tabular">${weight(x.weight)}</td><td class="text-end tabular">${weight(x.eqWeight)}</td><td class="text-end font-bold tabular">${toman(x.value)}</td><td class="min-w-[120px]"><div class="h-2 rounded-full bg-ink-100"><div class="h-full rounded-full bg-gold-500" style="width:${totalVal ? (x.value / totalVal) * 100 : 0}%"></div></div></td></tr>`).join('')}<tr class="font-extrabold !bg-ivory-100"><td>جمع</td><td class="text-end tabular">${num(sum(byCat, (x) => x.stock))}</td><td class="text-end tabular">${num(sum(byCat, (x) => x.available))}</td><td class="text-end tabular">${weight(sum(byCat, (x) => x.weight))}</td><td class="text-end tabular">${weight(sum(byCat, (x) => x.eqWeight))}</td><td class="text-end tabular">${toman(totalVal)}</td><td></td></tr></tbody></table></div></div>
    <div class="card">${cardHead('توزیع وزن بر اساس عیار')}<div class="flex justify-center p-5">${donut(byK.map((x, i) => ({ label: karatName(x.karat, x.metal), value: x.weight, color: PALETTE[i % PALETTE.length] })), { centerLabel: 'وزن کل', centerValue: num(sum(byK, (x) => x.weight), 0) })}</div><ul class="divide-y divide-ink-100 px-5 pb-4 text-sm">${byK.map((x, i) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><span class="h-3 w-3 shrink-0 rounded-sm" style="background:${PALETTE[i % PALETTE.length]}"></span><span class="font-semibold">${karatName(x.karat, x.metal)}</span><span class="text-xs text-ink-500">${num(x.count)} محصول</span><span class="ms-auto flex flex-wrap items-center gap-x-3"><b class="tabular">${weight(x.weight)}</b><span class="text-xs text-ink-500 tabular">${tomanCompact(x.value)}</span></span></li>`).join('')}</ul></div>
  </div>`;
}

function customersView(s) {
  const series = newCustomersSeries(s, 8);
  const groups = Object.keys(CUSTOMER_GROUPS).map((g) => ({ label: CUSTOMER_GROUPS[g].label, value: s.customers.filter((c) => customerGroup(c, s) === g).length }));
  const topC = sortBy(s.customers.map((c) => ({ c, st: customerStats(c, s) })), (x) => x.st.total, true).slice(0, 8);
  const maxT = Math.max(1, ...topC.map((x) => x.st.total));
  return `<div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <div class="card">${cardHead('مشتریان جدید', 'به تفکیک هفته', `<button class="btn btn-outline btn-sm" data-csv="customers">${icon('download', 'w-4 h-4')} CSV</button>`)}<div class="p-5">${barChart(series, { height: 240, valueKey: 'count', formatValue: (v) => num(v) + ' مشتری', money: false })}</div></div>
    <div class="card">${cardHead('ترکیب گروه‌های مشتری')}<div class="flex justify-center p-5">${donut(groups.map((g, i) => ({ ...g, color: PALETTE[i % PALETTE.length] })), { centerLabel: 'کل مشتریان', centerValue: num(s.customers.length) })}</div><ul class="divide-y divide-ink-100 px-5 pb-4 text-sm">${groups.map((g, i) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><span class="h-3 w-3 shrink-0 rounded-sm" style="background:${PALETTE[i % PALETTE.length]}"></span><span class="font-semibold">${g.label}</span><span class="ms-auto flex items-center gap-x-3"><b class="tabular">${num(g.value)}</b><span class="text-xs text-ink-500 tabular">${percent(s.customers.length ? (g.value / s.customers.length) * 100 : 0)}</span></span></li>`).join('')}</ul></div>
  </div>
  <div class="card mt-4">${cardHead('مشتریان با بیشترین خرید', 'بر اساس مجموع خرید‌های تکمیل‌شده')}<div class="overflow-x-auto"><table class="tbl min-w=[560px]"><thead><tr><th>مشتری</th><th>گروه</th><th class="text-end">خرید</th><th class="text-end">مجموع خرید</th><th class="text-end">میانگین</th><th>آخرین خرید</th><th></th></tr></thead><tbody>${topC.map(({ c, st }) => `<tr><td class="font-semibold">${c.name}</td><td>${badge(CUSTOMER_GROUPS[customerGroup(c, s)].label, CUSTOMER_GROUPS[customerGroup(c, s)].tone)}</td><td class="text-end tabular">${num(st.purchases)}</td><td class="text-end font-bold tabular">${toman(st.total)}</td><td class="text-end tabular text-ink-500">${toman(st.avg)}</td><td class="text-xs text-ink-500">${st.lastAt ? fmtDate(st.lastAt) : '—'}</td><td class="text-end"><div class="h-2 w-24 rounded-full bg-ink-100 ms-auto"><div class="h-full rounded-full bg-gold-500" style="width:${(st.total / maxT) * 100}%"></div></div></td></tr>`).join('')}</tbody></table></div></div>`;
}

function campaignsView(s) {
  const rows = campaignPerformance(s);
  return `<div class="card">${cardHead('عملکرد کمپین‌های تبلیغاتی', 'سفارش‌های گیرندگان تا ۱۴ روز پس از ارسال', `<button class="btn btn-outline btn-sm" data-csv="campaigns">${icon('download', 'w-4 h-4')} CSV</button>`)}${rows.length ? `<div class="overflow-x-auto"><table class="tbl min-w=[760px]"><thead><tr><th>کمپین</th><th>تاریخ ارسال</th><th class="text-end">گیرندگان</th><th class="text-end">هزینه</th><th class="text-end">سفارش</th><th class="text-end">نرخ تبدیل</th><th class="text-end">درآمد</th><th class="text-end">بازگشت سرمایه</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="font-bold">${r.campaign.name}<div class="max-w-xs truncate text-xs font-normal text-ink-500">${r.campaign.message}</div></td><td class="text-xs text-ink-500">${fmtDate(r.campaign.sentAt)}</td><td class="text-end tabular">${num(r.recipients)}</td><td class="text-end tabular">${num(r.cost)}</td><td class="text-end tabular">${num(r.orders)}</td><td class="text-end tabular">${percent(r.conversion, 1)}</td><td class="text-end font-bold tabular">${toman(r.revenue)}</td><td class="text-end font-bold tabular ${r.roi >= 0 ? 'text-success-600' : 'text-danger-600'}">${r.roi >= 0 ? '+' : ''}${num(r.roi, 0)}٪</td></tr>`).join('')}</tbody></table></div>` : '<div class="p-8 text-center text-sm text-ink-500">کمپین ارسال‌شده‌ای برای تحلیل وجود ندارد.</div>'}</div>
    <div class="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">${kpi('جمع هزینهٔ کمپین‌ها', toman(sum(rows, (r) => r.cost))), kpi('درآمد اختصاص‌یافته', tomanCompact(sum(rows, (r) => r.revenue))), kpi('میانگین نرخ تبدیل', percent(rows.length ? sum(rows, (r) => r.conversion) / rows.length : 0, 1)), kpi('بازگشت سرمایه', rows.length ? `${sum(rows, (r) => r.cost) ? ((sum(rows, (r) => r.revenue) - sum(rows, (r) => r.cost)) / sum(rows, (r) => r.cost) * 100).toFixed(0) : 0}٪` : '—')}</div>`;
}

const CSV = {
  sales: (s, period) => { const series = period === 'day' ? salesSeries(s, 7) : period === 'week' ? weeklySeries(s, 6) : salesSeries(s, 30); return [['بازه', 'سفارش‌ها', 'وزن (گرم)', 'مبلغ (تومان)'], ...series.map((x) => [period === 'day' ? fmtDate(x.date) : x.label, x.orders, x.weight.toFixed(2), x.amount])]; },
  top: (s) => [['محصول', 'دسته', 'تعداد فروش', 'مبلغ (تومان)'], ...topProducts(s, 30, 50).map((x) => [x.product.name, category(x.product.categoryId, s)?.name, x.qty, x.revenue])],
  low: (s) => [['محصول', 'فروش ۳۰ روز', 'قابل فروش', 'ارزش (تومان)'], ...lowProducts(s, 30, 50).map((x) => [x.product.name, x.qty, availableOf(x.product, s), availableOf(x.product, s) * priceOf(x.product, s).total])],
  inventory: (s) => [['دسته', 'تعداد کل', 'قابل فروش', 'وزن (گرم)', 'معادل ۷۵۰', 'ارزش (تومان)'], ...inventoryByCategory(s).map((x) => [x.category.name, x.stock, x.available, x.weight.toFixed(2), x.eqWeight.toFixed(2), x.value])],
  customers: (s) => [['هفته', 'مشتری جدید'], ...newCustomersSeries(s, 8).map((x) => [x.label, x.count])],
  campaigns: (s) => [['کمپین', 'تاریخ', 'گیرندگان', 'هزینه', 'سفارش', 'نرخ تبدیل', 'درآمد', 'ROI'], ...campaignPerformance(s).map((r) => [r.campaign.name, fmtDate(r.campaign.sentAt), r.recipients, r.cost, r.orders, r.conversion.toFixed(1), r.revenue, r.roi.toFixed(0)])],
};
