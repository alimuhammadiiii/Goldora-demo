/* فهرست محصولات با جستجو، فیلتر و مرتب‌سازی مبتنی بر URL */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { productGrid, productCard } from './components.js';
import { priceOf, isInStock, category, soldSince, isNoMaking } from '../core/selectors.js';
import { num, percent } from '../core/format.js';
import { emptyState } from '../core/ui.js';

const SMART = {
  noMaking: { name: 'بدون اجرت', desc: 'طلای آب‌شده و محصولات با اجرت صفر', icon: 'percent' },
  silver: { name: 'نقره', desc: 'محصولات نقره ۹۲۵', icon: 'sparkle' },
  light: { name: 'سبک و اقتصادی', desc: 'قطعه‌های زیر ۳ گرم', icon: 'zap' },
  featured: { name: 'پیشنهاد ویژه', desc: 'انتخاب ویترین این هفته', icon: 'star' },
};
const SORTS = [
  ['new', 'جدیدترین'], ['best', 'پرفروش‌ترین'], ['price-asc', 'ارزان‌ترین'], ['price-desc', 'گران‌ترین'], ['light', 'سبک‌ترین'],
];
const norm = (t) => String(t || '').toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

export function catalog(root, params = {}) {
  const s = getState();
  const q = (params.q || '').trim();
  const cat = params.cat || 'all';
  const sort = params.sort || 'new';
  const avail = params.avail === '1';
  const collection = s.collections.find((c) => c.id === params.collection);

  let list = s.products.filter((p) => p.status === 'active');
  if (collection) list = list.filter((p) => collection.productIds.includes(p.id));
  if (cat === 'noMaking') list = list.filter(isNoMaking);
  else if (cat === 'silver') list = list.filter((p) => p.metal === 'silver');
  else if (cat === 'light') list = list.filter((p) => p.weight <= 3);
  else if (cat === 'featured') list = list.filter((p) => p.tags.includes('featured'));
  else if (cat !== 'all') list = list.filter((p) => p.categoryId === cat);
  if (q) {
    const nq = norm(q);
    list = list.filter((p) => norm(`${p.name} ${category(p.categoryId, s)?.name || ''}`).includes(nq));
  }
  if (avail) list = list.filter((p) => isInStock(p, s));
  const price = (p) => priceOf(p, s).total;
  const sorters = {
    new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    best: (a, b) => soldSince(b, 60, s) - soldSince(a, 60, s),
    'price-asc': (a, b) => price(a) - price(b),
    'price-desc': (a, b) => price(b) - price(a),
    light: (a, b) => a.weight - b.weight,
  };
  list.sort(sorters[sort] || sorters.new);

  const title = collection ? collection.title : cat === 'all' ? 'همهٔ محصولات' : SMART[cat]?.name || category(cat, s)?.name || 'محصولات';
  const desc = collection ? collection.description : cat === 'all' ? 'همهٔ قطعه‌های ویترین با قیمت روز و جزئیات شفاف' : SMART[cat]?.desc || category(cat, s)?.desc || '';
  const url = (patch) => {
    const p = { q, cat, sort, avail: avail ? '1' : '', ...(collection ? { collection: collection.id } : {}), ...patch };
    const usp = new URLSearchParams();
    Object.entries(p).forEach(([k, v]) => { if (v && !(k === 'cat' && v === 'all') && !(k === 'sort' && v === 'new')) usp.set(k, v); });
    return `#/products${usp.toString() ? '?' + usp.toString() : ''}`;
  };
  const chips = [['all', 'همه', null], ...s.categories.map((c) => [c.id, c.name, c.icon]), ...Object.entries(SMART).map(([k, v]) => [k, v.name, v.icon])];

  root.innerHTML = `
    <section class="border-b border-ink-100 bg-white">
      <div class="container-shell py-6 md:py-8">
        <nav class="mb-3 flex items-center gap-1.5 text-xs text-ink-500" aria-label="مسیر"><a href="#/" class="hover:text-ink-900">خانه</a>${icon('chevron-left', 'w-3.5 h-3.5')}<a href="#/products" class="hover:text-ink-900">محصولات</a>${title !== 'همهٔ محصولات' ? `${icon('chevron-left', 'w-3.5 h-3.5')}<span class="text-ink-800">${title}</span>` : ''}</nav>
        <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><h1 class="text-2xl font-extrabold md:text-3xl">${title}</h1><p class="mt-1 text-sm text-ink-500">${desc}</p><div class="mt-2 text-xs font-semibold text-ink-500">${num(list.length)} محصول</div></div>
          <div class="relative md:w-80"><span class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input type="search" data-q class="input ps-10" placeholder="جستجو در این فهرست…" value="${q.replace(/"/g, '&quot;')}" aria-label="جستجو در محصولات"></div>
        </div>
      </div>
    </section>
    <div class="sticky top-16 z-30 border-b border-ink-100 bg-ivory-50/95 backdrop-blur lg:top-[120px]">
      <div class="container-shell flex items-center gap-3 py-3">
        <div class="no-scrollbar -ms-1 flex flex-1 gap-2 overflow-x-auto pb-0.5">
          ${chips.map(([id, name, ic]) => `<a href="${url({ cat: id })}" class="chip ${cat === id ? 'chip-active' : ''}">${ic ? icon(ic, 'w-4 h-4') : ''}${name}</a>`).join('')}
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <label class="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-ink-600"><input type="checkbox" data-avail class="h-4 w-4 accent-ink-900" ${avail ? 'checked' : ''}><span class="hidden sm:inline">فقط موجود</span><span class="sm:hidden">موجود</span></label>
          <select data-sort class="select !min-h-[40px] !w-auto py-1 text-sm" aria-label="مرتب‌سازی">${SORTS.map(([v, l]) => `<option value="${v}" ${v === sort ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div>
      </div>
    </div>
    <section class="container-shell py-6 md:py-8">
      ${list.length ? productGrid(list, s, { eager: 4 }) : emptyState({ iconName: 'search', title: q ? `چیزی برای «${q}» پیدا نشد` : 'محصولی در این بخش نیست', text: 'عبارت دیگری را جستجو کنید یا فیلترها را بردارید.', action: `<a href="#/products" class="btn btn-outline">پاک‌کردن فیلترها</a>` })}
      ${list.length && q ? `<p class="mt-6 text-xs text-ink-500">نتیجه برای «${q}» — ${percent(Math.min(100, Math.round((list.length / Math.max(1, s.products.length)) * 100)))} از کل محصولات</p>` : ''}
    </section>`;

  const input = root.querySelector('[data-q]');
  let t;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { sessionStorage.setItem('catalog:focus', '1'); location.hash = url({ q: input.value.trim() }); }, 280);
  });
  root.querySelector('[data-sort]').addEventListener('change', (e) => { location.hash = url({ sort: e.target.value }); });
  const av = root.querySelector('[data-avail]');
  av?.addEventListener('change', () => { location.hash = url({ avail: av.checked ? '1' : '' }); });
  if (sessionStorage.getItem('catalog:focus')) {
    sessionStorage.removeItem('catalog:focus');
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}
