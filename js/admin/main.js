/* نقطهٔ ورود داشبورد مدیریت — چیدمان واکنش‌گرا (موبایل/تبلت/دسکتاپ)، ناوبری، جستجوی سریع و روتر */
import { getState, subscribe, resetDemo } from '../core/state.js';
import { icon } from '../core/icons.js';
import { createRouter } from '../core/router.js';
import { toast, confirmDialog, openDrawer, closeDrawer, avatar, badge, stockBadge } from '../core/ui.js';
import { num, percent, fmtDateTime, relative, JALALI_MONTHS } from '../core/format.js';
import { PENDING_STATUSES, rateChange, stockState } from '../core/selectors.js';
import { escapeHtml, debounce } from '../core/utils.js';

import { dashboard } from './dashboard.js';
import { products, productForm } from './products.js';
import { categories } from './categories.js';
import { inventory } from './inventory.js';
import { ratesAdmin } from './rates.js';
import { orders, orderInvoice } from './orders.js';
import { customers } from './customers.js';
import { sms } from './sms.js';
import { banners } from './banners.js';
import { reports } from './reports.js';
import { settingsView } from './settings.js';

const app = document.getElementById('app');
const shell = document.getElementById('shell-root');

const NAV = [
  { title: 'عملیات روزانه', items: [
    { key: 'dashboard', path: '#/dashboard', label: 'داشبورد', icon: 'dashboard' },
    { key: 'orders', path: '#/orders', label: 'سفارش‌ها', icon: 'receipt', badge: (s) => s.orders.filter((o) => PENDING_STATUSES.includes(o.status)).length },
    { key: 'products', path: '#/products', label: 'محصولات', icon: 'box' },
    { key: 'inventory', path: '#/inventory', label: 'انبار و موجودی', icon: 'archive', badge: (s) => s.products.filter((p) => ['low', 'out'].includes(stockState(p, s))).length },
    { key: 'rates', path: '#/rates', label: 'قیمت روز بازار', icon: 'coins' },
  ] },
  { title: 'مشتریان و بازاریابی', items: [
    { key: 'customers', path: '#/customers', label: 'مشتریان', icon: 'users' },
    { key: 'sms', path: '#/sms', label: 'پیامک و کمپین‌ها', icon: 'message' },
    { key: 'banners', path: '#/banners', label: 'بنرها و جشنواره‌ها', icon: 'image' },
  ] },
  { title: 'تحلیل و تنظیمات', items: [
    { key: 'reports', path: '#/reports', label: 'گزارش‌ها', icon: 'chart' },
    { key: 'categories', path: '#/categories', label: 'دسته‌بندی‌ها', icon: 'tag' },
    { key: 'settings', path: '#/settings', label: 'تنظیمات فروشگاه', icon: 'settings' },
  ] },
];
const TITLES = {
  dashboard: ['داشبورد', 'نمای کلی فروشگاه در یک نگاه'],
  orders: ['سفارش‌ها', 'بررسی، تأیید و پیگیری سفارش‌ها'],
  products: ['محصولات', 'مدیریت ویترین و قیمت‌گذاری'],
  inventory: ['انبار و موجودی', 'موجودی به تفکیک وزن، عیار و انبار'],
  rates: ['قیمت روز بازار', 'نرخ‌های نمایشی و تأثیر آن‌ها بر قیمت محصولات'],
  customers: ['مشتریان', 'CRM ساده؛ گروه‌ها، تاریخچه و ارتباط'],
  sms: ['پیامک و کمپین‌ها', 'ارسال نمایشی پیامک و مدیریت کمپین‌ها'],
  banners: ['بنرها و جشنواره‌ها', 'بنرهای صفحهٔ اصلی و کالکشن‌های مناسبتی'],
  reports: ['گزارش‌ها', 'تحلیل فروش، محصولات، موجودی و مشتریان'],
  categories: ['دسته‌بندی‌ها', 'چیدمان دسته‌های ویترین'],
  settings: ['تنظیمات فروشگاه', 'اطلاعات، فرمول قیمت‌گذاری و داده‌های نمایشی'],
};
const ALERTS = (s) => {
  const pending = s.orders.filter((o) => PENDING_STATUSES.includes(o.status)).length;
  const low = s.products.filter((p) => p.status === 'active' && ['low', 'out'].includes(stockState(p, s))).length;
  const consults = s.consults.filter((q) => q.status === 'new').length;
  const scheduled = s.campaigns.filter((k) => k.status === 'scheduled').length;
  return [
    pending && { icon: 'receipt', text: `${num(pending)} سفارش جدید در انتظار بررسی`, href: '#/orders?tab=pending', tone: 'blue' },
    low && { icon: 'alert', text: `${num(low)} محصول کم‌موجودی یا ناموجود`, href: '#/inventory?tab=low', tone: 'amber' },
    consults && { icon: 'message', text: `${num(consults)} درخواست مشاورهٔ جدید`, href: '#/dashboard', tone: 'green' },
    scheduled && { icon: 'send', text: `${num(scheduled)} کمپین زمان‌بندی‌شده`, href: '#/sms?tab=campaigns', tone: 'gray' },
  ].filter(Boolean);
};

function rateChip(s) {
  const r = s.rates.gold18;
  const ch = rateChange(r);
  return `<a href="#/rates" class="hidden items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-1.5 text-xs hover:border-gold-300 sm:flex" title="نرخ نمایشی طلای ۱۸ عیار">
    <span class="font-semibold text-ink-500">طلای ۱۸ عیار</span><span class="font-extrabold tabular">${num(r.value)}</span><span class="flex items-center gap-0.5 font-bold ${ch >= 0 ? 'text-success-600' : 'text-danger-600'}">${icon(ch >= 0 ? 'trend-up' : 'trend-down', 'w-3.5 h-3.5')}${percent(Math.abs(ch), 1)}</span></a>`;
}

function renderShell(current) {
  const s = getState();
  const alerts = ALERTS(s);
  const navHtml = (withLabels) => NAV.map((g) => `<div class="mb-4"><div class="mb-1 px-3 text-[11px] font-bold tracking-wide text-ivory-50/40 ${withLabels ? '' : 'hidden xl:block'}">${g.title}</div>${g.items.map((it) => {
    const active = current === it.key || (it.key === 'products' && current === 'product-form') || (it.key === 'orders' && current === 'invoice') || (it.key === 'customers' && current === 'customer');
    const b = it.badge?.(s) || 0;
    return `<a href="${it.path}" class="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-white/10 text-gold-300' : 'text-ivory-50/70 hover:bg-white/5 hover:text-ivory-50'}" ${withLabels ? '' : `title="${it.label}"`}>
      ${active ? '<span class="absolute inset-y-2 start-0 w-1 rounded-full bg-gold-400"></span>' : ''}
      ${icon(it.icon, 'w-5 h-5 shrink-0')}<span class="${withLabels ? '' : 'hidden xl:inline'}">${it.label}</span>${b ? `<span class="ms-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-ink-950 ${withLabels ? '' : 'hidden xl:flex'}">${num(b)}</span>` : ''}</a>`;
  }).join('')}</div>`).join('');
  shell.innerHTML = `
    <div class="min-h-screen">
      <aside class="no-print fixed inset-y-0 start-0 z-40 hidden w-[76px] flex-col bg-ink-900 text-ivory-50 md:flex xl:w-64" aria-label="منوی اصلی">
        <div class="flex h-16 items-center gap-3 border-b border-white/10 px-4 xl:px-5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-ink-950">${icon('gem', 'w-5 h-5', 1.9)}</span>
          <div class="hidden xl:block leading-tight"><div class="text-sm font-extrabold">${s.settings.shopName}</div><div class="text-[11px] text-ivory-50/50">پنل مدیریت ${s.settings.brandName}</div></div>
        </div>
        <nav class="flex-1 overflow-y-auto px-2 py-4 no-scrollbar">${navHtml(true)}</nav>
        <div class="border-t border-white/10 p-3">
          <a href="index.html" target="_blank" rel="noopener" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ivory-50/70 hover:bg-white/5 hover:text-ivory-50">${icon('store', 'w-5 h-5 shrink-0')}<span class="hidden xl:inline">مشاهدهٔ فروشگاه</span>${icon('external', 'w-4 h-4 hidden xl:inline ms-auto opacity-50')}</a>
          <div class="mt-2 hidden rounded-xl bg-white/5 px-3 py-2 text-[11px] leading-5 text-ivory-50/50 xl:block">نسخهٔ نمایشی — همهٔ داده‌ها آزمایشی است.<br /><span class="text-ivory-50/70">نرخ‌ها: ${s.settings.rateSource}</span></div>
        </div>
      </aside>
      <div class="print-p-0 md:ps-[76px] xl:ps-64">
        <header class="no-print sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur safe-t">
          <div class="flex h-16 items-center gap-2 px-4 md:px-6 xl:px-8">
            <button type="button" class="btn btn-ghost btn-icon md:hidden" data-menu aria-label="منو">${icon('menu')}</button>
            <div class="min-w-0"><h1 class="truncate text-lg font-extrabold leading-tight md:text-xl">${TITLES[current]?.[0] || 'پنل مدیریت'}</h1><div class="hidden truncate text-xs text-ink-500 sm:block">${TITLES[current]?.[1] || ''}</div></div>
            <div class="flex-1"></div>
            <div class="relative hidden lg:block" data-gsearch>
              <span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span>
              <input type="search" class="input !min-h-[40px] w-72 ps-9" placeholder="جستجوی محصول، سفارش، مشتری…" autocomplete="off" aria-label="جستجوی سریع" data-gsearch-input>
              <div class="absolute inset-x-0 top-full z-40 mt-1 hidden overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-pop" data-gsearch-results></div>
            </div>
            ${rateChip(s)}
            <div class="relative" data-bell>
              <button type="button" class="btn btn-ghost btn-icon relative" data-bell-btn aria-label="اعلان‌ها">${icon('bell')}${alerts.length ? `<span class="absolute end-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white">${num(alerts.length)}</span>` : ''}</button>
              <div class="absolute end-0 top-full z-40 mt-1 hidden w-80 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-pop" data-bell-panel>
                <div class="border-b border-ink-100 px-4 py-3 text-sm font-bold">اعلان‌های مهم</div>
                ${alerts.length ? alerts.map((a) => `<a href="${a.href}" class="flex items-start gap-3 px-4 py-3 text-sm hover:bg-ivory-50" data-bell-close><span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-${a.tone}-50 text-${a.tone}-600">${icon(a.icon, 'w-4 h-4')}</span><span class="leading-6">${a.text}</span></a>`).join('') : '<div class="px-4 py-6 text-center text-sm text-ink-500">اعلان جدیدی ندارید</div>'}
              </div>
            </div>
            <div class="flex items-center gap-2 ps-1">${avatar('مدیر فروشگاه', 'h-9 w-9 text-xs')}<div class="hidden leading-tight xl:block"><div class="text-sm font-bold">مدیر فروشگاه</div><div class="text-[11px] text-ink-500">${fmtDateTime(new Date(), { weekday: false }).split('،')[0]}</div></div></div>
          </div>
        </header>
        <main id="app" class="mx-auto max-w-wide px-4 pb-28 pt-4 md:px-6 md:pb-10 xl:px-8"></main>
      </div>
      <nav class="no-print fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 backdrop-blur md:hidden safe-b" aria-label="ناوبری موبایل">
        <div class="grid grid-cols-5">
          ${[['dashboard', 'داشبورد', 'dashboard'], ['products', 'محصولات', 'box'], ['orders', 'سفارش‌ها', 'receipt']].map(([k, l, ic]) => `<a href="#/${k}" class="relative flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${current === k ? 'text-gold-700' : 'text-ink-500'}">${NAV.flatMap((g) => g.items).find((i) => i.key === k)?.badge?.(s) ? `<span class="absolute top-1 end-4 h-2 w-2 rounded-full bg-danger-500"></span>` : ''}${icon(ic, 'w-5 h-5')}${l}</a>`).join('')}
          <a href="#/rates" class="flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${current === 'rates' ? 'text-gold-700' : 'text-ink-500'}">${icon('coins', 'w-5 h-5')}قیمت روز</a>
          <button type="button" class="flex flex-col items-center gap-1 py-2 text-[11px] font-semibold text-ink-500" data-menu>${icon('menu', 'w-5 h-5')}بیشتر</button>
        </div>
      </nav>
    </div>`;
  bindShell();
  bindOutside();
}

function bindShell() {
  const s = getState();
  shell.querySelector('[data-menu]')?.addEventListener('click', () => {
    closeDrawer();
    openDrawer({
      title: 'منوی مدیریت', subtitle: s.settings.shopName,
      body: `${NAV.map((g) => `<div class="mb-4"><div class="mb-1 px-3 text-[11px] font-bold text-ink-500">${g.title}</div>${g.items.map((it) => { const b = it.badge?.(s) || 0; return `<a href="${it.path}" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-ink-800 hover:bg-ink-100/70">${icon(it.icon, 'w-5 h-5 text-gold-600')}${it.label}${b ? badge(num(b), 'amber', 'ms-auto') : ''}</a>`; }).join('')}</div>`).join('')}
        <a href="index.html" target="_blank" rel="noopener" class="mt-2 flex items-center gap-3 rounded-xl bg-ink-900 px-4 py-3 text-sm font-bold text-ivory-50">${icon('store', 'w-5 h-5 text-gold-400')}مشاهدهٔ فروشگاه ${icon('external', 'w-4 h-4 ms-auto opacity-60')}</a>`,
    });
  });
  const bell = shell.querySelector('[data-bell]');
  const bellBtn = shell.querySelector('[data-bell-btn]');
  const bellPanel = shell.querySelector('[data-bell-panel]');
  bellBtn?.addEventListener('click', (e) => { e.stopPropagation(); bellPanel.classList.toggle('hidden'); });
  bellPanel?.querySelectorAll('[data-bell-close]').forEach((a) => a.addEventListener('click', () => bellPanel.classList.add('hidden')));
  const gs = shell.querySelector('[data-gsearch]');
  if (gs) {
    const input = gs.querySelector('[data-gsearch-input]');
    const box = gs.querySelector('[data-gsearch-results]');
    const run = debounce(() => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) { box.classList.add('hidden'); return; }
      const st = getState();
      const prods = st.products.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)).slice(0, 4).map((p) => `<a href="#/products/${p.id}/edit" class="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-ivory-50">${icon('box', 'w-4 h-4 text-gold-600')}<span class="truncate">${p.name}</span><span class="ms-auto text-xs text-ink-400">محصول</span></a>`);
      const ords = st.orders.filter((o) => o.code.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.phone.includes(q)).slice(0, 4).map((o) => `<a href="#/orders/${o.id}" class="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-ivory-50">${icon('receipt', 'w-4 h-4 text-gold-600')}<span class="truncate">${o.code} — ${o.customerName}</span><span class="ms-auto text-xs text-ink-400">سفارش</span></a>`);
      const custs = st.customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, 3).map((c) => `<a href="#/customers/${c.id}" class="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-ivory-50">${icon('user', 'w-4 h-4 text-gold-600')}<span class="truncate">${c.name}</span><span class="ms-auto text-xs text-ink-400">مشتری</span></a>`);
      box.innerHTML = prods.concat(ords, custs).join('') || '<div class="px-4 py-5 text-center text-sm text-ink-500">نتیجه‌ای پیدا نشد</div>';
      box.classList.remove('hidden');
      box.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => box.classList.add('hidden')));
    }, 180);
    input.addEventListener('input', run);
    input.addEventListener('focus', run);
    currentOutside = { gs, bell };
  }
}
let currentOutside = null;
let outsideBound = false;
function bindOutside() {
  if (outsideBound) return;
  outsideBound = true;
  document.addEventListener('click', (e) => {
    const o = currentOutside;
    if (!o) return;
    if (o.gs && !o.gs.contains(e.target)) o.gs.querySelector('[data-gsearch-results]')?.classList.add('hidden');
    if (o.bell && !o.bell.contains(e.target)) o.bell.querySelector('[data-bell-panel]')?.classList.add('hidden');
  });
}

/* ---------- روتر ---------- */
let currentKey = 'dashboard';
const wrap = (fn, key) => ({ params, pathChanged }) => {
  currentKey = key;
  const y = window.scrollY;
  if (pathChanged) closeDrawer();
  renderShell(key);
  const main = document.getElementById('app');
  fn(main, params);
  document.title = `${TITLES[key]?.[0] || 'پنل مدیریت'} | ${getState().settings.shopName}`;
  if (pathChanged) window.scrollTo({ top: 0, behavior: 'instant' });
  else requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
};
const routes = [
  { path: '/', view: () => { location.replace('#/dashboard'); } },
  { path: '/dashboard', view: wrap(dashboard, 'dashboard') },
  { path: '/products', view: wrap(products, 'products') },
  { path: '/products/new', view: wrap(productForm, 'product-form') },
  { path: '/products/:id/edit', view: wrap(productForm, 'product-form') },
  { path: '/categories', view: wrap(categories, 'categories') },
  { path: '/inventory', view: wrap(inventory, 'inventory') },
  { path: '/rates', view: wrap(ratesAdmin, 'rates') },
  { path: '/orders', view: wrap(orders, 'orders') },
  { path: '/orders/:id', view: wrap(orders, 'orders') },
  { path: '/orders/:id/invoice', view: wrap(orderInvoice, 'invoice') },
  { path: '/customers', view: wrap(customers, 'customers') },
  { path: '/customers/:id', view: wrap(customers, 'customers') },
  { path: '/sms', view: wrap(sms, 'sms') },
  { path: '/banners', view: wrap(banners, 'banners') },
  { path: '/reports', view: wrap(reports, 'reports') },
  { path: '/settings', view: wrap(settingsView, 'settings') },
];
const router = createRouter(routes, {
  onNotFound: () => {
    app.innerHTML = `<div class="py-20 text-center"><h2 class="text-xl font-extrabold">صفحه پیدا نشد</h2><a href="#/dashboard" class="btn btn-primary mt-4">بازگشت به داشبورد</a></div>`;
  },
});
router.render();
subscribe(() => router.render());
