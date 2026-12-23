/* صفحهٔ اصلی فروشگاه و فهرست کالکشن‌ها */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { productGrid, rail, sectionHead, ratesStrip, trustRow, collectionCard } from './components.js';
import { visibleBanners, visibleCollections, isInStock, priceOf, soldSince } from '../core/selectors.js';
import { toman, num } from '../core/format.js';
import { toast } from '../core/ui.js';

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const active = (s) => s.products.filter((p) => p.status === 'active');

function hero(banners, s) {
  if (!banners.length) {
    return `<section class="relative overflow-hidden bg-ink-900 text-ivory-50"><div class="container-shell py-20 text-center"><h1 class="text-3xl font-extrabold text-ivory-50 md:text-5xl">طلا و جواهر اصیل</h1><p class="mt-3 text-ivory-50/70">${s.settings.shopTagline}</p><a href="#/products" class="btn btn-gold mt-8">مشاهدهٔ محصولات</a></div></section>`;
  }
  const slides = banners.map((b, i) => {
    const href = b.linkType === 'collection' && b.collectionId ? `#/collection/${s.collections.find((c) => c.id === b.collectionId)?.slug || ''}` : b.linkType === 'catalog' ? `#/products${b.query ? '?' + b.query : ''}` : b.link || '#/products';
    const light = b.theme === 'light';
    return `<div class="hero-slide absolute inset-0 transition-opacity duration-700 ${i ? 'opacity-0 pointer-events-none' : 'opacity-100'}" data-slide="${i}">
      <img src="${b.image}" alt="${b.title}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} class="absolute inset-0 h-full w-full object-cover" onerror="this.src='assets/img/placeholder.svg'">
      <div class="absolute inset-0 ${light ? 'bg-gradient-to-l from-ivory-50/90 via-ivory-50/50 to-transparent' : 'bg-gradient-to-l from-ink-950/85 via-ink-950/40 to-ink-950/10'}"></div>
      <div class="container-shell relative flex h-full items-center py-12">
        <div class="max-w-xl ${light ? 'text-ink-900' : 'text-ivory-50'}">
          <div class="eyebrow ${light ? '' : '!text-gold-300'}">${b.collectionId ? 'کالکشن ویژه' : 'پیشنهاد ویژه'}</div>
          <h1 class="mt-3 text-3xl font-extrabold leading-tight md:text-5xl ${light ? 'text-ink-900' : 'text-ivory-50'}">${b.title}</h1>
          <p class="mt-4 text-base leading-8 md:text-lg ${light ? 'text-ink-600' : 'text-ivory-50/85'}">${b.subtitle || ''}</p>
          <div class="mt-7 flex flex-wrap gap-3"><a href="${href}" class="btn ${light ? 'btn-primary' : 'btn-gold'} btn-lg">${b.cta || 'مشاهده'}${icon('arrow-left', 'w-4 h-4')}</a><a href="#/calculator" class="btn btn-lg ${light ? 'btn-outline' : 'bg-white/10 text-ivory-50 ring-1 ring-white/30 hover:bg-white/20'}">محاسبه‌گر قیمت</a></div>
        </div>
      </div>
    </div>`;
  });
  return `<section class="relative h-[460px] overflow-hidden sm:h-[500px] md:h-[560px]" data-hero aria-label="بنرهای اصلی">
    ${slides.join('')}
    <div class="absolute inset-x-0 bottom-6 md:bottom-8"><div class="container-shell flex gap-2">${banners.map((_, i) => `<button type="button" data-dot="${i}" aria-label="اسلاید ${num(i + 1)}" class="h-2 rounded-full transition-all ${i ? 'w-2 bg-white/50' : 'w-8 bg-gold-400'}"></button>`).join('')}</div></div>
  </section>`;
}

function mountHero(root) {
  const h = root.querySelector('[data-hero]');
  if (!h) return;
  const slides = [...h.querySelectorAll('[data-slide]')];
  const dots = [...h.querySelectorAll('[data-dot]')];
  let idx = 0;
  let timer;
  const go = (n) => {
    idx = (n + slides.length) % slides.length;
    slides.forEach((sl, i) => { sl.classList.toggle('opacity-0', i !== idx); sl.classList.toggle('pointer-events-none', i !== idx); sl.classList.toggle('opacity-100', i === idx); });
    dots.forEach((d, i) => { d.className = `h-2 rounded-full transition-all ${i === idx ? 'w-8 bg-gold-400' : 'w-2 bg-white/50'}`; });
  };
  const start = () => { clearInterval(timer); timer = setInterval(() => go(idx + 1), 6500); };
  dots.forEach((d) => d.addEventListener('click', () => { go(+d.dataset.dot); start(); }));
  let sx = null;
  h.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  h.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(idx + (dx > 0 ? 1 : -1)); sx = null; start(); }, { passive: true });
  h.addEventListener('mouseenter', () => clearInterval(timer));
  h.addEventListener('mouseleave', start);
  start();
}

export function home(root) {
  const s = getState();
  const products = active(s);
  const banners = visibleBanners(s);
  const collections = visibleCollections(s);
  const newest = [...products].sort(byNewest).slice(0, 8);
  const best = products.filter((p) => p.tags.includes('best') || soldSince(p, 60, s) >= 2).slice(0, 8);
  const noMaking = products.filter((p) => p.making.type === 'none').slice(0, 8);
  const light = products.filter((p) => p.weight <= 3).sort((a, b) => a.weight - b.weight).slice(0, 8);
  const featured = products.filter((p) => p.tags.includes('featured')).slice(0, 4);
  const cats = s.categories;
  const gold = s.rates.gold18;

  root.innerHTML = `
    ${hero(banners, s)}

    <section class="container-shell mt-6 md:mt-10">${ratesStrip(s)}</section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'کالکشن‌های مناسبتی', title: 'برای هر بهانه، یک هدیهٔ ماندگار', link: '#/collections' })}
      ${collections.length ? `<div class="grid gap-4 md:grid-cols-2">${collections.map((c) => collectionCard(c, s)).join('')}</div>` : '<p class="text-sm text-ink-500">کالکشن فعالی وجود ندارد.</p>'}
    </section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'دسته‌بندی محصولات', title: 'دسته‌بندی‌ها', link: '#/products' })}
      <div class="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-8">
        ${cats.map((c) => `<a href="#/products?cat=${c.id}" class="group relative block w-[120px] shrink-0 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition hover:shadow-lift md:w-auto"><div class="aspect-square overflow-hidden bg-ivory-100"><img src="${c.image}" alt="${c.name}" loading="lazy" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" onerror="this.src='assets/img/placeholder.svg'"></div><div class="flex items-center justify-between px-3 py-2.5"><span class="text-sm font-bold">${c.name}</span>${icon('chevron-left', 'w-4 h-4 text-ink-400')}</div></a>`).join('')}
        <a href="#/products?cat=noMaking" class="group relative flex w-[120px] shrink-0 flex-col items-center justify-center rounded-2xl border border-gold-200 bg-gold-50 p-4 text-center transition hover:shadow-lift md:w-auto md:aspect-square"><span class="flex h-12 w-12 items-center justify-center rounded-full bg-gold-500 text-ink-950">${icon('percent', 'w-6 h-6')}</span><span class="mt-3 text-sm font-bold">بدون اجرت</span><span class="mt-1 text-2xs text-ink-500">اجرت صفر</span></a>
      </div>
    </section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'تازه‌های ویترین', title: 'جدیدترین محصولات', link: '#/products?sort=new' })}
      ${rail(newest, s)}
    </section>

    <section class="mt-12 bg-ink-900 py-14 text-ivory-50 md:mt-16 md:py-20">
      <div class="container-shell">
        <div class="grid items-center gap-8 lg:grid-cols-[1fr_1.6fr]">
          <div class="relative overflow-hidden rounded-3xl"><img src="assets/img/banners/offer.jpg" alt="پیشنهاد ویژه" loading="lazy" class="h-64 w-full object-cover md:h-80" onerror="this.style.display='none'"><div class="absolute inset-0 bg-gradient-to-t from-ink-950/80 to-transparent"></div><div class="absolute inset-x-0 bottom-0 p-6"><div class="eyebrow !text-gold-300">پیشنهاد ویژه</div><h2 class="mt-2 text-2xl font-extrabold text-ivory-50">قطعه‌هایی که این هفته ویترین را می‌درخشانند</h2><p class="mt-2 text-sm text-ivory-50/70">انتخاب کارشناس زرین‌گاه از میان نگین‌دارترین و پرداخت‌شده‌ترین طرح‌ها.</p></div></div>
          <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">${featured.map((p) => `<a href="#/product/${p.id}" class="group block overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10 transition hover:bg-white/10"><div class="aspect-square overflow-hidden"><img src="${p.image}" alt="${p.name}" loading="lazy" class="h-full w-full object-cover transition duration-500 group-hover:scale-105"></div><div class="p-3"><div class="truncate text-sm font-bold">${p.name}</div><div class="mt-1 text-xs tabular text-gold-200">${num(priceOf(p, s).total)} تومان</div></div></a>`).join('')}</div>
        </div>
      </div>
    </section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'محبوب مشتریان', title: 'پرفروش‌ترین‌ها', link: '#/products?sort=best' })}
      ${rail(best, s)}
    </section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'اجرت صفر', title: 'محصولات بدون اجرت', subtitle: 'طلای آب‌شده با اجرت ساخت صفر و سود فقط ۳٪ — مناسب هدیه و پس‌انداز.', link: '#/products?cat=noMaking' })}
      ${rail(noMaking, s)}
    </section>

    <section class="container-shell mt-12 md:mt-16">
      ${sectionHead({ eyebrow: 'سبک و اقتصادی', title: 'برای شروع، سبک‌ترها', subtitle: 'قطعه‌های زیر ۳ گرم با قیمت‌های دلپذیر.', link: '#/products?cat=light' })}
      ${rail(light, s)}
    </section>

    <section class="mt-12 bg-white py-14 md:mt-16 md:py-20">
      <div class="container-shell grid items-center gap-10 lg:grid-cols-2">
        <div class="order-2 grid grid-cols-2 gap-3 lg:order-1">
          <img src="assets/img/about-craft.jpg" alt="کارگاه زرگری" loading="lazy" class="row-span-2 h-full w-full rounded-3xl object-cover" onerror="this.style.display='none'">
          <img src="assets/img/about-polish.jpg" alt="پرداخت نهایی طلا" loading="lazy" class="aspect-square w-full rounded-3xl object-cover" onerror="this.style.display='none'">
          <div class="flex aspect-square flex-col justify-center rounded-3xl bg-ink-900 p-5 text-ivory-50"><div class="text-3xl font-extrabold text-gold-300">${num(22)}<span class="ms-1 text-base">سال</span></div><div class="mt-1 text-sm text-ivory-50/70">تجربهٔ زرگری و ساخت</div></div>
        </div>
        <div class="order-1 lg:order-2">
          <div class="eyebrow">دربارهٔ ${s.settings.shopName}</div>
          <h2 class="mt-3 text-2xl font-extrabold leading-tight md:text-3xl">سنت زرگری، با شفافیتِ امروز</h2>
          <p class="mt-4 text-sm leading-7 text-ink-600 md:text-base">${s.settings.aboutText}</p>
          <ul class="mt-6 space-y-3 text-sm">${[['gem', 'عیار تضمینی با گواهی اصالت برای هر قطعه'], ['calculator', 'قیمت شفاف: طلای خام، اجرت، سود و مالیات جدا نمایش داده می‌شود'], ['truck', 'ارسال بیمه‌شده و ۷ روز ضمانت بازگشت']].map(([ic, t]) => `<li class="flex items-start gap-3"><span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-800">${icon(ic, 'w-4 h-4')}</span><span class="font-medium">${t}</span></li>`).join('')}</ul>
          <div class="mt-7 flex flex-wrap gap-3"><a href="#/about" class="btn btn-primary">آشنایی بیشتر با ما</a><a href="tel:${s.settings.phone}" class="btn btn-outline">${icon('phone', 'w-4 h-4')} <span dir="ltr">${s.settings.phone}</span></a></div>
        </div>
      </div>
      <div class="container-shell mt-12 md:mt-16">${trustRow()}</div>
    </section>

    <section class="container-shell mt-12 md:mt-16">
      <div class="card overflow-hidden bg-ivory-100/60 p-0">
        <div class="grid md:grid-cols-[1.4fr_1fr]">
          <div class="p-7 md:p-10"><div class="eyebrow">محاسبه‌گر قیمت طلا</div><h2 class="mt-2 text-2xl font-extrabold">قیمت را خودتان حساب کنید</h2><p class="mt-3 text-sm leading-7 text-ink-600">وزن، عیار و نوع اجرت را وارد کنید تا هر جزء قیمت — از طلای خام تا مالیات — با نرخ روز (${toman(gold.value)} برای هر گرم طلای ۱۸ عیار) دقیق محاسبه شود.</p><a href="#/calculator" class="btn btn-gold mt-6">شروع محاسبه${icon('arrow-left', 'w-4 h-4')}</a></div>
          <img src="assets/img/mannequin.jpg" alt="نمایش گردنبندهای طلا" loading="lazy" class="h-56 w-full object-cover md:h-auto" onerror="this.style.display='none'">
        </div>
      </div>
    </section>
  `;
  mountHero(root);
}

export function collectionsPage(root) {
  const s = getState();
  const list = [...s.collections].sort((a, b) => a.order - b.order);
  const visible = (c) => c.active;
  root.innerHTML = `
    <section class="bg-ink-900 text-ivory-50"><div class="container-shell py-12 md:py-16"><div class="eyebrow !text-gold-300">کالکشن‌های مناسبتی</div><h1 class="mt-2 text-3xl font-extrabold text-ivory-50 md:text-4xl">برای هر مناسبت، یک انتخاب</h1><p class="mt-3 max-w-2xl text-ivory-50/70">از شب یلدا تا نوروز و روز مادر؛ کالکشن‌هایی که برای هدیه‌دادن آسان‌تر شده‌اند.</p></div></section>
    <section class="container-shell py-10 md:py-14"><div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">${list.filter(visible).map((c) => collectionCard(c, s)).join('')}</div></section>`;
}
