/* اجزای مشترک بخش فروشگاه */
import { icon } from '../core/icons.js';
import { escapeHtml } from '../core/utils.js';
import { num, tomanCompact, weight, karatName, percent } from '../core/format.js';
import { priceOf, stockState, badgesOf, isInStock, category, rateChange, STOCK_STATES } from '../core/selectors.js';

export function productCard(p, state, { eager = false, compact = false } = {}) {
  const price = priceOf(p, state);
  const st = stockState(p, state);
  const inStock = isInStock(p, state);
  const fav = state.favorites.includes(p.id);
  const cat = category(p.categoryId, state);
  const srcset = p.image.startsWith('assets/img/products/') ? `srcset="${p.image.replace('.jpg', '-sm.jpg')} 400w, ${p.image} 800w" sizes="(max-width: 767px) 46vw, 320px"` : '';
  return `<article class="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
    <a href="#/product/${p.id}" class="relative block aspect-square overflow-hidden bg-ivory-100" aria-label="${escapeHtml(p.name)}">
      <img src="${p.image}" ${srcset} alt="${escapeHtml(p.name)}" ${eager ? '' : 'loading="lazy"'} decoding="async" class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" onerror="this.onerror=null;this.src='assets/img/placeholder.svg'">
      <div class="absolute top-2.5 start-2.5 flex flex-col items-start gap-1.5">${badgesOf(p, state).map((b) => `<span class="badge ${b.cls}">${b.label}</span>`).join('')}</div>
      ${!inStock ? `<div class="absolute inset-0 flex items-center justify-center bg-ivory-50/55 backdrop-blur-[1px]"><span class="badge badge-red px-3 py-1 text-sm">${STOCK_STATES[st].label}</span></div>` : ''}
    </a>
    <button type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'حذف از' : 'افزودن به'} علاقه‌مندی" class="absolute top-2.5 end-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-500 shadow-card backdrop transition hover:text-danger-500 ${fav ? '!text-danger-500' : ''}">${icon('heart', 'w-[18px] h-[18px]', fav ? 0 : 1.7)}</button>
    <div class="flex flex-1 flex-col p-3.5 md:p-4">
      <a href="#/products?cat=${p.categoryId}" class="text-2xs font-bold text-gold-700">${cat?.name || ''}</a>
      <h3 class="mt-1 line-clamp-2 text-sm font-bold leading-6 md:text-[15px]"><a href="#/product/${p.id}">${escapeHtml(p.name)}</a></h3>
      <div class="mt-1 text-xs text-ink-500">${weight(p.weight)} <span class="mx-1 text-ink-300">•</span> ${karatName(p.karat, p.metal)}</div>
      <div class="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-3">
        <div><div class="text-[11px] text-ink-500">قیمت</div><div class="text-[15px] font-extrabold tabular text-ink-900 md:text-base">${num(price.total)}<span class="ms-1 text-xs font-medium text-ink-500">تومان</span></div></div>
        <span class="mb-1 flex items-center gap-1 text-2xs font-semibold ${inStock ? 'text-success-600' : 'text-danger-600'}"><span class="h-1.5 w-1.5 rounded-full bg-current"></span>${inStock ? (st === 'low' ? 'کم‌مانده' : 'موجود') : STOCK_STATES[st].label}</span>
      </div>
    </div>
  </article>`;
}

export function productGrid(products, state, { eager = 0, cols = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4' } = {}) {
  if (!products.length) return '';
  return `<div class="grid ${cols} gap-3 md:gap-5">${products.map((p, i) => productCard(p, state, { eager: i < eager })).join('')}</div>`;
}

export function rail(products, state, { eager = 1 } = {}) {
  return `<div class="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 xl:grid-cols-4">${products.map((p, i) => `<div class="w-[46vw] max-w-[220px] shrink-0 snap-start md:w-auto md:max-w-none">${productCard(p, state, { eager: i < eager })}</div>`).join('')}</div>`;
}

export function sectionHead({ eyebrow = '', title, subtitle = '', link = '', linkText = 'مشاهدهٔ همه' }) {
  return `<div class="mb-5 flex items-end justify-between gap-4 md:mb-6">
    <div>${eyebrow ? `<div class="eyebrow mb-1.5">${eyebrow}</div>` : ''}<h2 class="text-xl font-extrabold md:text-2xl">${title}</h2>${subtitle ? `<p class="mt-1 text-sm text-ink-500">${subtitle}</p>` : ''}</div>
    ${link ? `<a href="${link}" class="link flex shrink-0 items-center gap-1 text-sm">${linkText}${icon('chevron-left', 'w-4 h-4')}</a>` : ''}
  </div>`;
}

export function rateCard(r, { compact = false } = {}) {
  const ch = rateChange(r);
  const up = ch >= 0;
  return `<a href="#/rates" class="flex min-w-[150px] flex-col rounded-2xl border border-ink-100 bg-white px-4 py-3 shadow-card transition hover:border-gold-300 md:min-w-0">
    <div class="flex items-center justify-between gap-2"><span class="text-xs font-semibold text-ink-500">${r.label}</span><span class="flex items-center gap-0.5 text-2xs font-bold ${up ? 'text-success-600' : 'text-danger-600'}">${icon(up ? 'trend-up' : 'trend-down', 'w-3.5 h-3.5')}${percent(Math.abs(ch), 1)}</span></div>
    <div class="mt-1.5 text-base font-extrabold tabular text-ink-900 md:text-lg">${num(r.value)}</div>
    <div class="text-2xs text-ink-500">${r.unit}</div>
  </a>`;
}

export function ratesStrip(state, { limit = 6, title = 'نرخ لحظه‌ای بازار', showHead = true } = {}) {
  const list = ['gold18', 'gold24', 'mesghal', 'ounce', 'usd', 'silver925'].map((k) => state.rates[k]).filter(Boolean).slice(0, limit);
  return `${showHead ? `<div class="mb-4 flex items-center justify-between gap-3"><div class="flex items-center gap-2"><h2 class="text-lg font-extrabold">${title}</h2><span class="badge badge-amber">نمایشی</span></div><a href="#/rates" class="link text-sm">جزئیات نرخ‌ها</a></div>` : ''}
    <div class="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:px-0 xl:grid-cols-6">${list.map((r) => rateCard(r)).join('')}</div>`;
}

export function trustRow() {
  const items = [['shield-check', 'گواهی اصالت و عیارسنجی', 'هر قطعه پیش از تحویل آزمایش می‌شود'], ['refresh', '۷ روز ضمانت بازگشت', 'بدون قید و شرط برای محصولات دست‌نخورده'], ['truck', 'ارسال بیمه‌شده', 'پست پیشتاز به سراسر کشور'], ['gem', 'اجرت شفاف', 'جزئیات قیمت را دقیق ببینید']];
  return `<div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">${items.map(([ic, t, s]) => `<div class="card flex items-start gap-3 p-4"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">${icon(ic, 'w-5 h-5')}</span><div><div class="text-sm font-bold">${t}</div><div class="mt-0.5 text-xs leading-5 text-ink-500">${s}</div></div></div>`).join('')}</div>`;
}

export function collectionCard(c, state) {
  const count = c.productIds.filter((id) => state.products.some((p) => p.id === id && p.status === 'active')).length;
  return `<a href="#/collection/${c.slug}" class="group relative block overflow-hidden rounded-3xl border border-ink-100 shadow-card aspect-[4/3] md:aspect-[16/10]">
    <img src="${c.image}" alt="${escapeHtml(c.title)}" loading="lazy" class="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" onerror="this.src='assets/img/placeholder.svg'">
    <div class="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/20 to-transparent"></div>
    <div class="absolute inset-x-0 bottom-0 p-5 text-ivory-50 md:p-7">
      <div class="text-xs font-bold text-gold-200">${num(count)} محصول</div>
      <h3 class="mt-1 text-xl font-extrabold md:text-2xl">${escapeHtml(c.title)}</h3>
      <p class="mt-1 text-sm text-ivory-50/80 line-clamp-2">${escapeHtml(c.subtitle || c.description || '')}</p>
      <span class="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-200">دیدن کالکشن ${icon('arrow-left', 'w-4 h-4')}</span>
    </div>
  </a>`;
}

export function priceBreakdown(price, { compact = false } = {}) {
  if (!price) return '';
  const rows = [['ارزش طلای خام', price.raw], ['اجرت ساخت', price.making], ['سود فروشنده', price.profit], ['مالیات', price.tax]];
  return `<dl class="space-y-2 ${compact ? 'text-sm' : ''}">${rows.map(([l, v]) => `<div class="flex items-center justify-between gap-3"><dt class="text-ink-500">${l}</dt><dd class="font-semibold tabular">${num(v)} <span class="text-xs font-normal text-ink-500">تومان</span></dd></div>`).join('')}${price.round ? `<div class="flex items-center justify-between gap-3"><dt class="text-ink-500">گرد کردن</dt><dd class="font-semibold tabular">${price.round > 0 ? '+' : ''}${num(price.round)}</dd></div>` : ''}<div class="mt-3 flex items-center justify-between gap-3 border-t border-ink-100 pt-3"><dt class="font-bold">قیمت نهایی</dt><dd class="text-lg font-extrabold tabular text-ink-900">${num(price.total)} <span class="text-xs font-medium text-ink-500">تومان</span></dd></div></dl>`;
}

export function kpiToman(v) { return tomanCompact(v); }
