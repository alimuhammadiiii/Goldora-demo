/* مدیریت سفارش‌ها: فهرست، جزئیات در کشو، تغییر وضعیت با کنترل موجودی، پیش‌فاکتور */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, confirmDialog, openDrawer, statusBadge, emptyState, avatar, field, formValues } from '../core/ui.js';
import { ORDER_STATUSES, STATUS_ORDER, PENDING_STATUSES, HOLD_STATUSES, customer } from '../core/selectors.js';
import { setOrderStatus, refreshOrderPrice, addMovement } from '../core/operations.js';
import { num, toman, weight, karatName, fmtDateTime, relative } from '../core/format.js';
import { formatPhone, sum } from '../core/utils.js';
import { priceBreakdown } from '../store/components.js';

const ui = { tab: 'all', q: '' };
const TABS = [['all', 'همه'], ['pending', 'در انتظار'], ['confirmed', 'تأیید و رزرو'], ['paid', 'پرداخت و تحویل'], ['completed', 'تکمیل‌شده'], ['canceled', 'لغوشده']];
const inTab = (o, t) => t === 'all' || (t === 'pending' ? PENDING_STATUSES.includes(o.status) : t === 'confirmed' ? ['confirmed', 'reserved'].includes(o.status) : t === 'paid' ? ['paid', 'ready'].includes(o.status) : o.status === t);

export function orders(root, params = {}) {
  if (params.tab) ui.tab = params.tab;
  const s = getState();
  const all = [...s.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const list = all.filter((o) => inTab(o, ui.tab) && (!ui.q || o.code.includes(ui.q) || o.customerName.includes(ui.q) || o.phone.includes(ui.q)));
  root.innerHTML = `
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <div class="no-scrollbar flex gap-1 overflow-x-auto">${TABS.map(([k, l]) => `<button class="tab ${ui.tab === k ? 'tab-active' : ''}" data-tab="${k}">${l}<span class="ms-1.5 rounded-full px-1.5 text-[11px] ${ui.tab === k ? 'bg-white/20' : 'bg-ink-100'}">${num(all.filter((o) => inTab(o, k)).length)}</span></button>`).join('')}</div>
      <div class="relative ms-auto"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-q class="input !min-h-[40px] w-60 ps-9" placeholder="کد سفارش، نام یا موبایل…" value="${ui.q}"></div>
    </div>
    ${list.length ? `
    <div class="card hidden overflow-hidden md:block"><div class="overflow-x-auto"><table class="tbl min-w-[900px]"><thead><tr><th>شماره</th><th>مشتری</th><th>محصول</th><th class="text-end">وزن</th><th class="text-end">مبلغ</th><th>تاریخ ثبت</th><th>وضعیت</th><th></th></tr></thead>
      <tbody>${list.map((o) => `<tr class="cursor-pointer hover:bg-ivory-50" data-order="${o.id}"><td class="font-bold tabular">${o.code}<div class="text-2xs text-ink-500">${o.channel === 'walkin' ? 'حضوری' : o.kind === 'reserve' ? 'رزرو از فروشگاه' : 'فروشگاه آنلاین'}</div></td><td><div class="font-semibold">${o.customerName}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(o.phone)}</div></td><td class="max-w-[240px]"><div class="truncate">${o.items.map((i) => i.name).join('، ')}</div><div class="text-xs text-ink-500">${o.items.reduce((a, i) => a + i.qty, 0)} عدد · ${o.items.map((i) => karatName(i.karat)).join(' / ')}</div></td><td class="text-end tabular">${weight(o.weight)}</td><td class="text-end font-bold tabular">${num(o.total)}<div class="text-[11px] font-normal text-ink-500">تومان</div></td><td class="whitespace-nowrap text-xs text-ink-500">${fmtDateTime(o.createdAt)}</td><td>${statusBadge(o.status)}</td><td class="text-end"><span class="btn btn-ghost btn-sm">جزئیات ${icon('chevron-left', 'w-4 h-4')}</span></td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid gap-3 md:hidden">${list.map((o) => `<div class="card cursor-pointer p-4" data-order="${o.id}"><div class="flex items-center justify-between gap-2"><div class="font-bold tabular">${o.code}</div>${statusBadge(o.status)}</div><div class="mt-1 text-sm text-ink-600">${o.customerName} · <span dir="ltr" class="text-xs">${formatPhone(o.phone)}</span></div><div class="mt-2 line-clamp-2 text-sm">${o.items.map((i) => i.name).join('، ')}</div><div class="mt-2 flex items-center justify-between text-xs text-ink-500"><span>${relative(o.createdAt)} · ${weight(o.weight)}</span><span class="font-extrabold tabular text-ink-900">${num(o.total)} تومان</span></div></div>`).join('')}</div>` : emptyState({ iconName: 'receipt', title: ui.q ? 'سفارشی با این مشخصات پیدا نشد' : 'در این بخش سفارشی نیست', text: 'با تغییر فیلتر یا ثبت درخواست خرید از فروشگاه، سفارش‌ها این‌جا نمایش داده می‌شوند.' })}`;

  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.tab; orders(root, params); }));
  const q = root.querySelector('[data-q]');
  if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.q = q.value.trim(); orders(root, params); }, 200); }); }
  root.querySelectorAll('[data-order]').forEach((r) => r.addEventListener('click', () => { location.hash = `#/orders/${r.dataset.order}`; }));
  if (params.id) {
    const o = s.orders.find((x) => x.id === params.id);
    if (o) openOrderDrawer(s, o);
  }
}

const NEXT = {
  new: [['reviewing', 'شروع بررسی', 'outline'], ['confirmed', 'تأیید سفارش', 'primary']],
  reviewing: [['pricePending', 'ارسال برای تأیید قیمت', 'outline'], ['confirmed', 'تأیید سفارش', 'primary']],
  pricePending: [['refresh', 'به‌روزرسانی قیمت از نرخ روز و تأیید', 'primary'], ['confirmed', 'تأیید با قیمت ثبت‌شده', 'outline']],
  confirmed: [['reserved', 'رزرو محصول', 'primary'], ['paid', 'ثبت پرداخت', 'outline']],
  reserved: [['paid', 'ثبت پرداخت', 'primary'], ['ready', 'آمادهٔ تحویل', 'outline']],
  paid: [['ready', 'آمادهٔ تحویل', 'primary']],
  ready: [['completed', 'تکمیل و تحویل', 'primary']],
  canceled: [['new', 'بازگشت به بررسی', 'outline']],
  completed: [],
};

export function openOrderDrawer(s, o) {
  const cust = customer(o.customerId, s);
  const steps = STATUS_ORDER.filter((k) => k !== 'canceled');
  const cur = steps.indexOf(o.status);
  const showBreakdown = o.items.length === 1;
  openDrawer({
    title: `سفارش ${o.code}`, subtitle: `${fmtDateTime(o.createdAt)} · ${o.channel === 'walkin' ? 'فروش حضوری' : o.kind === 'reserve' ? 'درخواست رزرو' : 'درخواست خرید از فروشگاه'}`,
    body: `
      <div class="card p-4">
        <div class="flex items-center justify-between gap-3">${statusBadge(o.status)}<span class="text-xs text-ink-500">${ORDER_STATUSES[o.status].hint}</span></div>
        <div class="mt-4 flex items-center gap-3">${avatar(o.customerName, 'h-11 w-11 text-sm')}<div class="min-w-0 flex-1"><div class="truncate font-bold">${o.customerName}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(o.phone)}</div></div>${o.phone ? `<a href="tel:${o.phone}" class="btn btn-outline btn-sm">${icon('phone', 'w-3.5 h-3.5')} تماس</a>` : ''}${cust ? `<a href="#/customers/${cust.id}" class="btn btn-ghost btn-sm">پروفایل</a>` : ''}</div>
        <div class="mt-3 grid grid-cols-2 gap-2 text-xs"><div class="rounded-lg bg-ivory-50 p-2.5"><span class="text-ink-500">روش دریافت:</span> <b>${o.fulfillment === 'delivery' ? 'ارسال' : 'تحویل حضوری'}</b></div><div class="rounded-lg bg-ivory-50 p-2.5"><span class="text-ink-500">نرخ ۱۸ عیار هنگام ثبت:</span> <b class="tabular">${num(o.rateAtOrder)}</b></div>${o.note ? `<div class="col-span-2 rounded-lg bg-ivory-50 p-2.5"><span class="text-ink-500">توضیح مشتری:</span> ${o.note}</div>` : ''}</div>
      </div>

      <h3 class="mb-2 mt-5 text-sm font-extrabold">اقلام سفارش</h3>
      <div class="card divide-y divide-ink-100">${o.items.map((it) => `<div class="flex gap-3 p-4"><img src="${it.image}" alt="" class="h-16 w-16 rounded-xl object-cover" onerror="this.src='assets/img/placeholder.svg'"><div class="min-w-0 flex-1"><div class="truncate text-sm font-bold">${it.name}</div><div class="mt-0.5 text-xs text-ink-500">${weight(it.weight)} · ${karatName(it.karat)} · تعداد ${num(it.qty)}</div>${it.pricing && it.pricing.mode === 'auto' ? `<div class="mt-1 text-2xs text-ink-500">اجرت ${it.pricing.making ? num(it.pricing.making) + ' ت' : 'صفر'} · مالیات ${num(it.pricing.tax)} ت</div>` : ''}</div><div class="text-end"><div class="text-sm font-extrabold tabular">${num(it.unitPrice * it.qty)}</div><div class="text-2xs text-ink-500">تومان · قیمت ثبت‌شده</div></div></div>`).join('')}
        <div class="flex items-center justify-between bg-ivory-50 px-4 py-3"><span class="text-sm font-bold">مبلغ کل</span><span class="text-lg font-extrabold tabular">${num(o.total)} <span class="text-xs font-medium text-ink-500">تومان</span></span></div></div>
      ${showBreakdown && o.items[0].pricing ? `<details class="card mt-2 p-4"><summary class="cursor-pointer text-sm font-bold">تفکیک قیمت در زمان ثبت</summary><div class="mt-3">${priceBreakdown(o.items[0].pricing)}</div></details>` : ''}

      <h3 class="mb-2 mt-5 text-sm font-extrabold">اقدام بعدی</h3>
      <div class="grid gap-2 sm:grid-cols-2">
        ${NEXT[o.status].map(([k, l, tone]) => `<button class="btn btn-${tone}" data-next="${k}">${icon(k === 'completed' ? 'check-circle' : k === 'refresh' ? 'refresh' : 'arrow-left', 'w-4 h-4')} ${l}</button>`).join('')}
        <a href="#/orders/${o.id}/invoice" class="btn btn-soft">${icon('file', 'w-4 h-4')} پیش‌فاکتور</a>
        ${o.status === 'completed' ? `<button class="btn btn-outline" data-return>${icon('refresh', 'w-4 h-4')} ثبت مرجوعی</button>` : ''}
        ${o.status !== 'completed' && o.status !== 'canceled' ? `<button class="btn btn-ghost hover:!text-danger-600 sm:col-span-2" data-cancel>${icon('close', 'w-4 h-4')} لغو سفارش</button>` : ''}
      </div>

      <h3 class="mb-2 mt-5 text-sm font-extrabold">وضعیت سفارش</h3>
      <ol class="card p-4">${steps.map((k, i) => `<li class="flex gap-3 ${i < steps.length - 1 ? 'border-s border-ink-100 pb-3' : ''}"><span class="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${k === o.status ? 'bg-gold-500 text-ink-950' : i < cur ? 'bg-success-500 text-white' : 'bg-ink-100 text-ink-500'}">${i < cur ? icon('check', 'w-3.5 h-3.5') : num(i + 1)}</span><div class="pt-0.5"><div class="text-sm font-semibold ${k === o.status ? '' : 'text-ink-600'}">${ORDER_STATUSES[k].label}</div><div class="text-2xs text-ink-500">${ORDER_STATUSES[k].hint}</div></div></li>`).join('')}</ol>
      ${o.status === 'canceled' ? `<div class="mt-2 flex items-center gap-2 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700">${icon('x-circle', 'w-4 h-4')} این سفارش لغو شده است.</div>` : ''}

      <h3 class="mb-2 mt-5 text-sm font-extrabold">تاریخچه</h3>
      <ol class="relative space-y-2 border-s-2 border-ink-100 ps-4">${[...o.history].reverse().map((h) => `<li class="relative"><span class="absolute -start-[21px] top-2 h-2.5 w-2.5 rounded-full bg-ink-900 ring-2 ring-ivory-50"></span><div class="rounded-xl bg-white p-3 text-xs shadow-card"><div class="flex items-center justify-between gap-2"><span class="font-bold">${ORDER_STATUSES[h.status].label}${h.priceRefresh ? ' (به‌روزرسانی قیمت)' : ''}</span><span class="text-ink-500">${fmtDateTime(h.at)}</span></div>${h.note ? `<div class="mt-1 text-ink-600">${h.note}</div>` : ''}<div class="mt-0.5 text-ink-400">${h.by}</div></div></li>`).join('')}</ol>`,
    onClose: () => { if (location.hash === `#/orders/${o.id}`) location.hash = '#/orders'; },
    onMount(api) {
      api.root.querySelectorAll('[data-next]').forEach((b) => b.addEventListener('click', async () => {
        const k = b.dataset.next;
        if (k === 'refresh') { const r = refreshOrderPrice(o.id); if (!r.ok) { toast(r.message, 'error'); return; } toast(`قیمت سفارش از ${num(r.oldTotal)} به ${num(r.newTotal)} تومان به‌روزرسانی شد`, 'info'); setOrderStatus(o.id, 'confirmed'); toast('سفارش تأیید شد و برای مشتری پیامک ارسال شد'); return; }
        const res = setOrderStatus(o.id, k);
        if (!res.ok) { toast(res.message, 'error'); return; }
        toast(`وضعیت به «${ORDER_STATUSES[k].label}» تغییر کرد${HOLD_STATUSES.includes(k) ? ' و محصول رزرو شد' : k === 'completed' ? ' و از موجودی کسر شد' : ''}`);
      }));
      api.root.querySelector('[data-cancel]')?.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'لغو سفارش', message: `سفارش ${o.code} لغو می‌شود${HOLD_STATUSES.includes(o.status) ? ' و رزرو محصولات آزاد می‌شود' : ''}.`, confirmText: 'لغو کن', danger: true }))) return;
        const res = setOrderStatus(o.id, 'canceled', { note: 'لغو توسط مدیر فروشگاه' });
        if (res.ok) toast('سفارش لغو شد');
      });
      api.root.querySelector('[data-return]')?.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'ثبت مرجوعی', message: 'کالای این سفارش به موجودی انبار برمی‌گردد و در حرکات انبار ثبت می‌شود.' }))) return;
        o.items.forEach((it) => addMovement({ productId: it.productId, type: 'return', qty: it.qty, note: `مرجوعی سفارش ${o.code}` }));
        toast('مرجوعی ثبت شد و به موجودی اضافه شد');
      });
    },
  });
}

export function orderInvoice(root, params) {
  const s = getState();
  const o = s.orders.find((x) => x.id === params.id);
  if (!o) { root.innerHTML = emptyState({ iconName: 'file', title: 'سفارش پیدا نشد', action: '<a href="#/orders" class="btn btn-primary">بازگشت</a>' }); return; }
  const set = s.settings;
  const taxable = sum(o.items, (it) => (it.pricing ? it.pricing.raw + it.pricing.making + it.pricing.profit : it.unitPrice));
  const tax = sum(o.items, (it) => (it.pricing ? it.pricing.tax : 0));
  root.innerHTML = `
    <div class="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
      <a href="#/orders/${o.id}" class="btn btn-ghost btn-sm">${icon('arrow-right', 'w-4 h-4')} بازگشت به سفارش</a>
      <div class="flex gap-2"><button class="btn btn-outline" data-print>${icon('print', 'w-4 h-4')} چاپ</button><a href="index.html#/request-success/${o.id}" target="_blank" rel="noopener" class="btn btn-outline">${icon('external', 'w-4 h-4')} دیدن از سمت مشتری</a></div>
    </div>
    <div class="print-sheet card mx-auto max-w-3xl bg-white p-7 md:p-10" data-sheet>
      <div class="flex flex-col items-start justify-between gap-4 border-b-2 border-ink-900 pb-5 md:flex-row md:items-center">
        <div class="flex items-center gap-3"><span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-gold-400">${icon('gem', 'w-6 h-6', 1.8)}</span><div><div class="text-xl font-extrabold">${set.shopName}</div><div class="text-xs text-ink-500">${set.address} · ${set.phone}</div></div></div>
        <div class="text-end"><div class="text-2xl font-extrabold tracking-wide">پیش‌فاکتور</div><div class="text-xs text-ink-500">شمارهٔ سفارش <b class="tabular">${o.code}</b> · ${fmtDateTime(o.createdAt)}</div><div class="mt-1 inline-block rounded-full bg-warning-100 px-2 py-0.5 text-2xs font-bold text-warning-700">نمایشی — سند مالی نیست</div></div>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-4 text-sm">
        <div class="rounded-xl bg-ivory-50 p-4"><div class="text-xs font-bold text-ink-500">مشتری</div><div class="mt-1 font-bold">${o.customerName}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(o.phone)}</div><div class="mt-1 text-xs text-ink-500">${o.fulfillment === 'delivery' ? 'ارسال به آدرس مشتری' : 'تحویل حضوری در فروشگاه'}</div></div>
        <div class="rounded-xl bg-ivory-50 p-4"><div class="text-xs font-bold text-ink-500">وضعیت</div><div class="mt-1 font-bold">${ORDER_STATUSES[o.status].label}</div><div class="text-xs text-ink-500">نرخ ۱۸ عیار هنگام ثبت: ${num(o.rateAtOrder)} تومان</div></div>
      </div>
      <div class="overflow-x-auto"><table class="tbl mt-6"><thead><tr><th>شرح</th><th>وزن</th><th>عیار</th><th class="text-end">تعداد</th><th class="text-end">قیمت واحد (تومان)</th><th class="text-end">مبلغ (تومان)</th></tr></thead><tbody>${o.items.map((it) => `<tr><td class="font-semibold">${it.name}</td><td>${weight(it.weight)}</td><td>${karatName(it.karat)}</td><td class="text-end tabular">${num(it.qty)}</td><td class="text-end tabular">${num(it.unitPrice)}</td><td class="text-end font-bold tabular">${num(it.unitPrice * it.qty)}</td></tr>`).join('')}</tbody></table></div>
      <div class="mt-4 flex flex-wrap justify-end gap-6"><dl class="w-64 space-y-1.5 text-sm">${[['جمع اقلام قبل از مالیات', taxable], ['مالیات بر ارزش افزوده', tax], ['مبلغ نهایی', o.total]].map(([k, v], i) => `<div class="flex justify-between gap-3 ${i === 2 ? 'border-t border-ink-200 pt-2 text-base font-extrabold' : ''}"><dt class="${i === 2 ? '' : 'text-ink-500'}">${k}</dt><dd class="tabular">${num(v)}</dd></div>`).join('')}</dl></div>
      <div class="mt-6 grid grid-cols-2 gap-4 text-xs leading-6 text-ink-500"><div class="rounded-xl border border-ink-100 p-4">${icon('info', 'w-4 h-4 inline ms-1 -mt-0.5 text-gold-600')} قیمت این پیش‌فاکتور در زمان ثبت سفارش تثبیت شده و با نوسان نرخ طلای بازار تغییر نمی‌کند. پرداخت پس از تأیید نهایی فروشگاه انجام می‌شود.</div><div class="flex items-end justify-between gap-4 border border-ink-100 p-4"><div><div class="mb-6 text-ink-400">امضای مشتری</div><div class="border-t border-ink-300"></div></div><div class="text-end"><div class="mb-6 text-ink-400">مهر و امضای ${set.shopName}</div><div class="border-t border-ink-300"></div></div></div></div>
    </div>`;
  root.querySelector('[data-print]').onclick = () => window.print();
}
