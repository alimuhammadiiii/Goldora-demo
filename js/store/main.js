/* نقطهٔ ورود فروشگاه اینترنتی — چیدمان، هدر، فوتر، منوی موبایل و روتر */
import { getState, subscribe } from '../core/state.js';
import { icon } from '../core/icons.js';
import { createRouter } from '../core/router.js';
import { openDrawer, openModal, closeModal } from '../core/ui.js';
import { toggleFavorite } from '../core/operations.js';
import { faDigits, fmtDateTime } from '../core/format.js';

import { home, collectionsPage } from './home.js';
import { catalog } from './catalog.js';
import { productView } from './product.js';
import { collectionView } from './collection.js';
import { calculator } from './calculator.js';
import { ratesView } from './rates.js';
import { favoritesView } from './favorites.js';
import { requestView, requestSuccess } from './request.js';
import { about } from './about.js';

const app = document.getElementById('app');
const header = document.getElementById('header-root');
const footer = document.getElementById('footer-root');
const bottomNav = document.getElementById('bottomnav-root');

const NAV = [
  { key: 'home', label: 'خانه', href: '#/' },
  { key: 'products', label: 'محصولات', href: '#/products' },
  { key: 'collections', label: 'کالکشن‌ها', href: '#/collections' },
  { key: 'rates', label: 'نرخ روز', href: '#/rates' },
  { key: 'calculator', label: 'محاسبه‌گر', href: '#/calculator' },
  { key: 'about', label: 'دربارهٔ ما', href: '#/about' },
];
const POPULAR = [['انگشتر', 'cat=ring'], ['گردنبند', 'cat=necklace'], ['بدون اجرت', 'cat=noMaking'], ['گوشواره', 'cat=earrings'], ['نقره', 'cat=silver'], ['سرویس عروس', 'q=عروس']];

const logo = (cls = 'h-9 w-9') => `<span class="flex ${cls} items-center justify-center rounded-xl bg-ink-900 text-gold-400">${icon('gem', 'h-5 w-5', 1.8)}</span>`;

function renderHeader() {
  const s = getState();
  const set = s.settings;
  const favCount = s.favorites.length;
  header.innerHTML = `
    <div class="hidden bg-ink-900 text-ivory-50 sm:block">
      <div class="container-shell flex h-9 items-center justify-between text-xs">
        <span>ارسال بیمه‌شدهٔ رایگان برای خریدهای بالای ۵۰ میلیون تومان</span>
        <span class="flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-gold-400"></span>نسخهٔ نمایشی — نرخ‌ها و قیمت‌ها آزمایشی است</span>
      </div>
    </div>
    <div class="sticky top-0 z-40 border-b border-ink-100 bg-ivory-50/90 backdrop-blur safe-t">
      <div class="container-shell flex h-16 items-center gap-1.5 lg:h-[76px]">
        <button type="button" class="btn btn-ghost btn-icon lg:hidden" data-menu aria-label="باز کردن منو">${icon('menu')}</button>
        <a href="#/" class="flex items-center gap-2.5 pe-2" aria-label="صفحهٔ اصلی">${logo()}<span class="flex flex-col leading-none"><span class="text-xl font-extrabold tracking-tight text-ink-900">${set.shopName}</span><span class="mt-1 hidden text-[11px] font-semibold text-gold-700 sm:block">${set.shopTagline}</span></span></a>
        <nav class="ms-3 hidden items-center gap-0.5 lg:flex" aria-label="منوی اصلی">${NAV.map((n) => `<a href="${n.href}" class="rounded-lg px-3 py-2 text-sm font-semibold text-ink-600 transition hover:bg-ink-100/70 hover:text-ink-900" data-nav="${n.key}">${n.label}</a>`).join('')}</nav>
        <div class="flex-1"></div>
        <form data-search class="relative hidden w-64 md:block xl:w-80">
          <span class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span>
          <input name="q" type="search" class="input !min-h-[42px] rounded-full bg-white ps-10" placeholder="جستجوی محصول یا دسته‌بندی…" autocomplete="off" aria-label="جستجو">
        </form>
        <button type="button" class="btn btn-ghost btn-icon md:hidden" data-search-open aria-label="جستجو">${icon('search')}</button>
        <a href="#/favorites" class="btn btn-ghost btn-icon relative" aria-label="علاقه‌مندی‌ها">${icon('heart')}<span data-fav-count class="absolute end-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-ink-950 ${favCount ? '' : 'hidden'}">${faDigits(favCount)}</span></a>
        <a href="admin.html" class="btn btn-outline btn-sm hidden sm:inline-flex">${icon('settings', 'w-4 h-4')} پنل مدیریت</a>
      </div>
      <div class="hidden border-t border-ink-100 lg:block">
        <div class="container-shell no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-sm">
          <a href="#/products" class="flex h-8 items-center rounded-lg px-3 font-semibold text-ink-700 hover:bg-ink-100/70">همهٔ محصولات</a>
          ${s.categories.map((c) => `<a href="#/products?cat=${c.id}" class="flex h-8 items-center gap-1.5 rounded-lg px-3 font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900">${icon(c.icon, 'w-4 h-4 text-gold-600')}${c.name}</a>`).join('')}
          <a href="#/products?cat=noMaking" class="flex h-8 items-center rounded-lg px-3 font-medium text-success-700 hover:bg-ink-100/70">بدون اجرت</a>
          <a href="#/products?cat=silver" class="flex h-8 items-center rounded-lg px-3 font-medium text-ink-600 hover:bg-ink-100/70">نقره</a>
        </div>
      </div>
    </div>`;
}

function renderFooter() {
  const s = getState();
  const set = s.settings;
  const jy = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());
  footer.innerHTML = `
    <footer class="mt-16 border-t border-ink-100 bg-white">
      <div class="container-shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div>
          <a href="#/" class="flex items-center gap-2.5">${logo('h-10 w-10')}<span class="text-xl font-extrabold text-ink-900">${set.shopName}</span></a>
          <p class="mt-4 max-w-sm text-sm leading-7 text-ink-500">${set.aboutText}</p>
          <div class="mt-5 flex items-center gap-2">
            <a href="https://instagram.com/${set.instagram}" target="_blank" rel="noopener" class="btn btn-outline btn-icon btn-sm" aria-label="اینستاگرام">${icon('instagram')}</a>
            <a href="tel:${set.mobile}" class="btn btn-outline btn-icon btn-sm" aria-label="تماس تلفنی">${icon('phone')}</a>
            <a href="mailto:${set.email}" class="btn btn-outline btn-icon btn-sm" aria-label="ایمیل">${icon('mail')}</a>
          </div>
        </div>
        <div><h3 class="text-sm font-extrabold">دسته‌بندی‌ها</h3><ul class="mt-4 space-y-2.5 text-sm">${s.categories.map((c) => `<li><a href="#/products?cat=${c.id}" class="text-ink-600 hover:text-ink-900">${c.name}</a></li>`).join('')}<li><a href="#/products?cat=noMaking" class="text-ink-600 hover:text-ink-900">محصولات بدون اجرت</a></li></ul></div>
        <div><h3 class="text-sm font-extrabold">دسترسی سریع</h3><ul class="mt-4 space-y-2.5 text-sm">
          <li><a href="#/collections" class="text-ink-600 hover:text-ink-900">کالکشن‌های مناسبتی</a></li>
          <li><a href="#/rates" class="text-ink-600 hover:text-ink-900">نرخ روز طلا و نقره</a></li>
          <li><a href="#/calculator" class="text-ink-600 hover:text-ink-900">محاسبه‌گر قیمت طلا</a></li>
          <li><a href="#/favorites" class="text-ink-600 hover:text-ink-900">علاقه‌مندی‌ها</a></li>
          <li><a href="#/about" class="text-ink-600 hover:text-ink-900">دربارهٔ ما و تماس</a></li>
          <li><a href="admin.html" class="text-ink-600 hover:text-ink-900">پنل مدیریت فروشگاه</a></li>
        </ul></div>
        <div><h3 class="text-sm font-extrabold">تماس با ما</h3>
          <ul class="mt-4 space-y-3 text-sm text-ink-600">
            <li class="flex gap-2.5">${icon('map-pin', 'w-4 h-4 mt-1 shrink-0 text-gold-600')}<span>${set.address}</span></li>
            <li class="flex gap-2.5">${icon('phone', 'w-4 h-4 mt-1 shrink-0 text-gold-600')}<a href="tel:${set.phone}" class="hover:text-ink-900" dir="ltr">${set.phone}</a></li>
            <li class="flex gap-2.5">${icon('clock', 'w-4 h-4 mt-1 shrink-0 text-gold-600')}<span>${set.hours}</span></li>
            <li class="flex gap-2.5">${icon('mail', 'w-4 h-4 mt-1 shrink-0 text-gold-600')}<span dir="ltr">${set.email}</span></li>
          </ul>
        </div>
      </div>
      <div class="border-t border-ink-100">
        <div class="container-shell flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-500 md:flex-row">
          <span>© ${jy} ${set.shopName} — تمامی حقوق محفوظ است.</span>
          <span class="flex items-center gap-2">نسخهٔ نمایشی ساختهٔ ${set.brandName} · همهٔ داده‌ها، نرخ‌ها و قیمت‌ها آزمایشی است · آخرین به‌روزرسانی نرخ: ${fmtDateTime(s.rates.gold18.updatedAt)}</span>
        </div>
      </div>
    </footer>`;
}

function renderBottomNav(path) {
  const active = (k) => (k === 'home' ? path === '/' : path.startsWith('/' + k));
  const item = (k, label, ic, attrs) => `<button type="button" ${attrs} class="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold ${active(k) ? 'text-gold-700' : 'text-ink-500'}" ${k === 'home' || k === 'favorites' ? `data-go="${k === 'home' ? '#/' : '#/favorites'}"` : ''}>${icon(ic, 'w-5 h-5')}${label}</button>`;
  bottomNav.innerHTML = `<nav class="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 backdrop-blur lg:hidden safe-b" aria-label="ناوبری موبایل"><div class="grid grid-cols-4">
    ${item('home', 'خانه', 'home')}${item('products', 'دسته‌بندی', 'grid', 'data-menu')}${item('search', 'جستجو', 'search', 'data-search-open')}${item('favorites', 'علاقه‌مندی', 'heart')}
  </div></nav>`;
}

function menuDrawer() {
  const s = getState();
  const cats = s.categories.map((c) => `<a href="#/products?cat=${c.id}" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-100/70">${icon(c.icon, 'w-5 h-5 text-gold-600')}${c.name}<span class="ms-auto text-xs text-ink-400">${faDigits(s.products.filter((p) => p.categoryId === c.id && p.status === 'active').length)}</span></a>`).join('');
  const cols = s.collections.filter((c) => c.active).map((c) => `<a href="#/collection/${c.slug}" class="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-100/70">${c.title}</a>`).join('');
  const links = NAV.map((n) => `<a href="${n.href}" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-ink-800 hover:bg-ink-100/70">${icon(n.key === 'home' ? 'home' : n.key === 'products' ? 'grid' : n.key === 'collections' ? 'gift' : n.key === 'rates' ? 'activity' : n.key === 'calculator' ? 'calculator' : 'info', 'w-5 h-5 text-gold-600')}${n.label}</a>`).join('');
  openDrawer({
    title: 'منوی فروشگاه',
    body: `<form data-search class="relative mb-4"><span class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input name="q" class="input ps-10" placeholder="جستجو در محصولات…" autocomplete="off"></form>
      <div class="mb-5 grid gap-1">${links}</div>
      <h3 class="mb-2 px-3 text-xs font-extrabold text-ink-500">دسته‌بندی محصولات</h3><div class="mb-5 grid gap-0.5">${cats}<a href="#/products?cat=noMaking" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-success-700 hover:bg-ink-100/70">${icon('percent', 'w-5 h-5')}محصولات بدون اجرت</a></div>
      ${cols ? `<h3 class="mb-2 px-3 text-xs font-extrabold text-ink-500">کالکشن‌ها</h3><div class="grid gap-0.5">${cols}</div>` : ''}
      <div class="mt-6 rounded-2xl bg-ink-900 p-4 text-ivory-50"><div class="text-xs text-ivory-50/70">ساعت کاری</div><div class="mt-1 text-sm font-bold">${s.settings.hours}</div><a href="tel:${s.settings.phone}" class="mt-3 inline-flex items-center gap-2 text-sm font-bold text-gold-300" dir="ltr">${icon('phone', 'w-4 h-4')}${s.settings.phone}</a></div>`,
  });
}

function searchModal() {
  openModal({
    title: 'جستجو', size: 'sm',
    body: `<form data-search><input name="q" class="input" placeholder="نام محصول یا دسته‌بندی…" autocomplete="off" aria-label="جستجو"><button class="btn btn-primary mt-3 w-full">جستجو</button></form>
      <h3 class="mt-5 text-xs font-extrabold text-ink-500">جستجوهای پرطرفدار</h3><div class="mt-2 flex flex-wrap gap-2">${POPULAR.map(([t, q]) => `<a href="#/products?${q}" class="chip">${t}</a>`).join('')}</div>`,
  });
}

/* رویدادهای سراسری */
document.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-fav]');
  if (fav) { e.preventDefault(); toggleFavorite(fav.dataset.fav); return; }
  if (e.target.closest('[data-menu]')) { e.preventDefault(); menuDrawer(); return; }
  if (e.target.closest('[data-search-open]')) { e.preventDefault(); searchModal(); return; }
  const go = e.target.closest('[data-go]');
  if (go) { e.preventDefault(); location.hash = go.dataset.go; }
  const a = e.target.closest('a[href^="#/"]');
  if (a) { closeModal(); document.getElementById('drawer-root').innerHTML = ''; document.body.style.overflow = ''; }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-search]');
  if (!f) return;
  e.preventDefault();
  const q = new FormData(f).get('q')?.trim();
  document.getElementById('drawer-root').innerHTML = '';
  document.getElementById('modal-root').innerHTML = '';
  document.body.style.overflow = '';
  location.hash = `#/products${q ? `?q=${encodeURIComponent(q)}` : ''}`;
});
const syncFav = () => {
  const favs = getState().favorites;
  document.querySelectorAll('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', favs.includes(b.dataset.fav) ? 'true' : 'false'));
  document.querySelectorAll('[data-fav-count]').forEach((el) => { el.textContent = faDigits(favs.length); el.classList.toggle('hidden', !favs.length); });
};
window.addEventListener('favorites:changed', syncFav);

/* ---------- روتر ---------- */
let lastView = null;
function wrap(fn, title) {
  return ({ params, pathChanged }) => {
    const y = window.scrollY;
    fn(app, params);
    document.title = title(params);
    renderBottomNav(location.hash.replace(/^#/, '').split('?')[0] || '/');
    if (pathChanged) window.scrollTo(0, 0);
    else requestAnimationFrame(() => window.scrollTo(0, y));
  };
}
const routes = [
  { path: '/', view: wrap(home, () => `${getState().settings.shopName} | طلا و جواهر اصلی`) },
  { path: '/products', view: wrap(catalog, () => 'محصولات | ' + getState().settings.shopName) },
  { path: '/product/:id', view: wrap(productView, (p) => (getState().products.find((x) => x.id === p.id)?.name || 'محصول') + ' | ' + getState().settings.shopName) },
  { path: '/collection/:slug', view: wrap(collectionView, (p) => (getState().collections.find((c) => c.slug === p.slug)?.title || 'کالکشن') + ' | ' + getState().settings.shopName) },
  { path: '/collections', view: wrap(collectionsPage, () => 'کالکشن‌ها | ' + getState().settings.shopName) },
  { path: '/calculator', view: wrap(calculator, () => 'محاسبه‌گر قیمت طلا | ' + getState().settings.shopName) },
  { path: '/rates', view: wrap(ratesView, () => 'نرخ روز | ' + getState().settings.shopName) },
  { path: '/favorites', view: wrap(favoritesView, () => 'علاقه‌مندی‌ها | ' + getState().settings.shopName) },
  { path: '/request/:id', view: wrap(requestView, () => 'درخواست خرید | ' + getState().settings.shopName) },
  { path: '/request-success/:orderId', view: wrap(requestSuccess, () => 'درخواست ثبت شد | ' + getState().settings.shopName) },
  { path: '/about', view: wrap(about, () => 'دربارهٔ ما | ' + getState().settings.shopName) },
];
const router = createRouter(routes, {
  onNotFound: () => {
    app.innerHTML = `<div class="container-shell py-24 text-center"><h1 class="text-2xl font-extrabold">صفحه‌ای که دنبالش بودید پیدا نشد</h1><p class="mt-2 text-ink-500">شاید آدرس تغییر کرده باشد.</p><a href="#/" class="btn btn-primary mt-6">بازگشت به خانه</a></div>`;
    document.title = 'صفحه پیدا نشد';
  },
});

renderHeader();
renderFooter();
router.render();
subscribe(() => {
  renderHeader();
  renderFooter();
  router.render();
});
