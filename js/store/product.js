/* صفحهٔ جزئیات محصول: گالری، مشخصات، تفکیک قیمت، درخواست خرید/رزرو/مشاوره */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { productGrid, priceBreakdown } from './components.js';
import { priceOf, stockState, badgesOf, isInStock, category, categoryProducts, availableOf, makingTypeLabel } from '../core/selectors.js';
import { num, weight, karatName, fmtDateTime, relative } from '../core/format.js';
import { openModal, toast, field, formValues, clearFieldErrors, showFieldError } from '../core/ui.js';
import { addConsult } from '../core/operations.js';

function consultModal(p, s) {
  const m = openModal({
    title: 'درخواست مشاوره', subtitle: p ? `برای «${p.name}»` : '', size: 'md',
    body: `<div class="mb-5 grid grid-cols-2 gap-2">
        <a href="tel:${s.settings.phone}" class="btn btn-outline flex-col !h-auto py-3"><span class="text-2xs font-medium text-ink-500">تماس با فروشگاه</span><span class="text-sm font-bold" dir="ltr">${s.settings.phone}</span></a>
        <a href="https://wa.me/98${s.settings.mobile.replace(/\D/g, '').replace(/^0/, '')}?text=${encodeURIComponent('سلام، دربارهٔ ' + (p?.name || 'محصولات') + ' سؤال داشتم')}" target="_blank" rel="noopener" class="btn btn-outline flex-col !h-auto py-3"><span class="text-2xs font-medium text-ink-500">واتس‌اپ</span><span class="text-sm font-bold">${s.settings.hours.split('،')[0]}</span></a>
      </div>
      <form data-consult novalidate class="grid gap-4 sm:grid-cols-2">
        ${field({ name: 'name', label: 'نام و نام خانوادگی', required: true })}
        ${field({ name: 'phone', label: 'شماره موبایل', type: 'tel', required: true, placeholder: '۰۹۱۲…' })}
        <div class="sm:col-span-2">${field({ name: 'time', label: 'زمان مناسب برای تماس', type: 'select', options: [['', 'انتخاب کنید'], ['morning', '۱۰ تا ۱۳'], ['afternoon', '۱۳ تا ۱۶'], ['evening', '۱۶ تا ۱۹']].map(([v, l]) => ({ value: v, label: l })) })}</div>
        <div class="sm:col-span-2">${field({ name: 'message', label: 'سؤال شما', type: 'textarea', rows: 3, placeholder: 'مثلاً: اندازهٔ انگشتر قابل تغییر است؟' })}</div>
      </form>`,
    footer: `<button class="btn btn-primary" data-send>${icon('send', 'w-4 h-4')} ثبت درخواست مشاوره</button>`,
    onMount(api) {
      api.root.querySelector('[data-send]').onclick = () => {
        const form = api.root.querySelector('[data-consult]');
        clearFieldErrors(form);
        const v = formValues(form);
        const en = (x) => String(x).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
        const digits = en(v.phone).replace(/\D/g, '');
        let ok = true;
        if (!v.name.trim()) { showFieldError(form, 'name', 'نام را وارد کنید'); ok = false; }
        if (!/^09\d{9}$/.test(digits)) { showFieldError(form, 'phone', 'شماره موبایل معتبر وارد کنید (۰۹…)'); ok = false; }
        if (!ok) return;
        addConsult({ name: v.name.trim(), phone: digits, topic: `مشاورهٔ خرید${p ? ' — ' + p.name : ''}`, message: `${v.message || ''}${v.time ? ' | زمان تماس: ' + { morning: '۱۰ تا ۱۳', afternoon: '۱۳ تا ۱۶', evening: '۱۶ تا ۱۹' }[v.time] : ''}`, productId: p?.id || null });
        api.close();
        toast('درخواست شما ثبت شد؛ کارشناسان زرین‌گاه به‌زودی با شما تماس می‌گیرند.', 'success', { title: 'درخواست مشاوره' });
      };
    },
  });
  return m;
}

export function productView(root, params) {
  const s = getState();
  const p = s.products.find((x) => x.id === params.id);
  if (!p || p.status !== 'active') {
    root.innerHTML = `<div class="container-shell py-24 text-center"><h1 class="text-2xl font-extrabold">این محصول در ویترین نیست</h1><p class="mt-2 text-ink-500">ممکن است حذف یا غیرفعال شده باشد.</p><a href="#/products" class="btn btn-primary mt-6">بازگشت به محصولات</a></div>`;
    return;
  }
  const price = priceOf(p, s);
  const st = stockState(p, s);
  const inStock = isInStock(p, s);
  const cat = category(p.categoryId, s);
  const avail = availableOf(p, s);
  const gallery = [...new Set([p.image, ...(p.images || []), ...categoryProducts(p.categoryId, s).filter((x) => x.id !== p.id && x.status === 'active').map((x) => x.image)])].slice(0, 4);
  const related = categoryProducts(p.categoryId, s).filter((x) => x.id !== p.id && x.status === 'active').slice(0, 4);
  const cache = s.priceCache[p.id];
  const changed = cache?.prevTotal && cache.prevTotal !== price.total ? ((price.total - cache.prevTotal) / cache.prevTotal) * 100 : null;
  const stockText = { ok: 'موجود در ویترین', low: `فقط ${num(avail)} عدد مانده`, held: 'کامل رزرو شده', out: 'ناموجود' }[st];

  root.innerHTML = `
    <div class="border-b border-ink-100 bg-white"><div class="container-shell py-3"><nav class="flex items-center gap-1.5 text-xs text-ink-500 overflow-x-auto no-scrollbar" aria-label="مسیر"><a href="#/" class="shrink-0 hover:text-ink-900">خانه</a>${icon('chevron-left', 'w-3.5 h-3.5 shrink-0')}<a href="#/products" class="shrink-0 hover:text-ink-900">محصولات</a>${icon('chevron-left', 'w-3.5 h-3.5 shrink-0')}<a href="#/products?cat=${p.categoryId}" class="shrink-0 hover:text-ink-900">${cat?.name}</a>${icon('chevron-left', 'w-3.5 h-3.5 shrink-0')}<span class="shrink-0 text-ink-800">${p.name}</span></nav></div></div>

    <section class="container-shell py-6 md:py-10">
      <div class="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div data-gallery>
          <div class="relative aspect-square overflow-hidden rounded-3xl border border-ink-100 bg-ivory-100">
            <img data-main src="${gallery[0]}" alt="${p.name}" fetchpriority="high" class="h-full w-full object-cover">
            <div class="absolute top-3 start-3 flex flex-col gap-1.5">${badgesOf(p, s).map((b) => `<span class="badge ${b.cls}">${b.label}</span>`).join('')}</div>
            <span class="absolute top-3 end-3 rounded-full bg-white/85 px-2.5 py-1 text-2xs font-semibold text-ink-700 backdrop-blur">${karatName(p.karat, p.metal)}</span>
          </div>
          <div class="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">${gallery.map((g, i) => `<button type="button" data-thumb="${i}" class="h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${i ? 'border-transparent opacity-70 hover:opacity-100' : 'border-gold-500 opacity-100'}"><img src="${g}" alt="" loading="lazy" class="h-full w-full object-cover"></button>`).join('')}</div>
        </div>

        <div class="flex flex-col">
          <a href="#/products?cat=${p.categoryId}" class="eyebrow">${cat?.name}</a>
          <h1 class="mt-2 text-2xl font-extrabold leading-tight md:text-3xl">${p.name}</h1>
          <div class="mt-2 text-xs text-ink-500">کد محصول <span class="font-semibold text-ink-700">${p.code}</span> <span class="mx-1.5 text-ink-300">•</span> وزن ${weight(p.weight)} <span class="mx-1.5 text-ink-300">•</span> ${karatName(p.karat, p.metal)}</div>
          <p class="mt-4 text-sm leading-7 text-ink-600">${p.description}</p>

          <div class="mt-5 grid grid-cols-3 gap-2">
            ${[['scale', 'وزن', weight(p.weight)], ['gem', 'عیار', karatName(p.karat, p.metal)], ['percent', 'اجرت', makingTypeLabel(p).split(' ')[0]]].map(([ic, l, v]) => `<div class="rounded-xl bg-ivory-100/70 px-3 py-2.5"><div class="flex items-center gap-1 text-2xs text-ink-500">${icon(ic, 'w-3.5 h-3.5')}${l}</div><div class="mt-1 truncate text-sm font-bold">${v}</div></div>`).join('')}
          </div>

          <div class="card mt-5 p-4 md:p-5">
            <div class="flex items-center justify-between gap-3"><span class="text-sm font-semibold text-ink-600">قیمت نهایی</span><span class="badge ${inStock ? 'badge-green' : 'badge-red'}">${stockText}</span></div>
            <div class="mt-1 flex flex-wrap items-baseline gap-2"><span class="text-3xl font-extrabold tabular text-ink-900">${num(price.total)}</span><span class="text-sm text-ink-500">تومان</span>${changed != null ? `<span class="badge ${changed >= 0 ? 'badge-red' : 'badge-green'}">${changed >= 0 ? '+' : ''}${num(changed, 1)}٪ نسبت به نرخ قبلی</span>` : ''}</div>
            <div class="mt-2 flex items-center gap-1.5 text-xs text-ink-500">${icon('clock', 'w-3.5 h-3.5')} آخرین محاسبه: ${cache?.computedAt ? fmtDateTime(cache.computedAt) : fmtDateTime(price.computedAt)} <span class="mx-1 text-ink-300">•</span> نرخ ۱۸ عیار: ${num(price.rateValue)} تومان</div>
            <button type="button" data-breakdown class="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-700 hover:text-gold-800">${icon('calculator', 'w-4 h-4')} جزئیات قیمت (طلای خام، اجرت، سود، مالیات) ${icon('chevron-down', 'w-4 h-4 transition')}</button>
            <div data-breakdown-body class="hidden mt-3">${priceBreakdown(price)}</div>
            <p class="mt-3 text-2xs leading-5 text-ink-500">قیمت در لحظهٔ درخواست ثبت می‌شود و پیش از پرداخت توسط فروشگاه تأیید می‌گردد. تمام اعداد این نسخه نمایشی است.</p>
          </div>

          <div class="mt-5 grid gap-2 sm:grid-cols-3">
            <a href="#/request/${p.id}?kind=buy" class="btn btn-gold btn-lg sm:col-span-1 ${inStock ? '' : 'pointer-events-none opacity-50'}" ${inStock ? '' : 'aria-disabled="true"'}>${icon('bag', 'w-5 h-5')} درخواست خرید</a>
            <a href="#/request/${p.id}?kind=reserve" class="btn btn-outline btn-lg ${inStock ? '' : 'pointer-events-none opacity-50'}" ${inStock ? '' : 'aria-disabled="true"'}>${icon('lock', 'w-5 h-5')} رزرو محصول</a>
            <button type="button" class="btn btn-ghost btn-lg" data-consult>${icon('message', 'w-5 h-5')} مشاوره</button>
          </div>
          <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-500">${[['truck', 'ارسال بیمه‌شده'], ['shield-check', 'گواهی اصالت'], ['refresh', '۷ روز بازگشت']].map(([ic, t]) => `<span class="flex items-center gap-1.5">${icon(ic, 'w-4 h-4 text-gold-600')}${t}</span>`).join('')}</div>
        </div>
      </div>

      <div class="mt-10 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div class="card p-5 md:p-6"><h2 class="text-lg font-extrabold">مشخصات محصول</h2>
          <dl class="mt-4 divide-y divide-ink-100 text-sm">${[['نام', p.name], ['دسته‌بندی', cat?.name || '—'], ['وزن', weight(p.weight)], ['عیار', karatName(p.karat, p.metal)], ['وزن معادل ۷۵۰', price.eqWeight ? weight(price.eqWeight) : '—'], ['نوع اجرت', makingTypeLabel(p)], ['موجودی قابل فروش', `${num(avail)} عدد`], ['کد محصول', p.code]].map(([k, v]) => `<div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-ink-500">${k}</dt><dd class="font-semibold">${v}</dd></div>`).join('')}</dl></div>
        <div class="card p-5 md:p-6"><h2 class="text-lg font-extrabold">ارسال و ضمانت</h2><p class="mt-3 text-sm leading-7 text-ink-600">${s.settings.deliveryText}</p><ul class="mt-4 space-y-2.5 text-sm">${[['shield-check', 'هر قطعه با دستگاه عیارسنج آزمایش و گواهی اصالت دریافت می‌کند.'], ['refresh', 'تا ۷ روز پس از تحویل، برای محصولات دست‌نخورده بازگشت بدون قید است.'], ['info', 'قیمت سفارش در زمان ثبت تثبیت می‌شود و با نوسان نرخ تغییر نمی‌کند.']].map(([ic, t]) => `<li class="flex gap-3">${icon(ic, 'w-4 h-4 mt-1 shrink-0 text-gold-600')}<span>${t}</span></li>`).join('')}</ul></div>
      </div>

      ${related.length ? `<div class="mt-12"><div class="mb-5 flex items-end justify-between"><div><div class="eyebrow">${cat?.name}</div><h2 class="mt-1 text-xl font-extrabold md:text-2xl">محصولات مشابه</h2></div><a href="#/products?cat=${p.categoryId}" class="link text-sm">همهٔ ${cat?.name}ها</a></div>${productGrid(related, s)}</div>` : ''}
    </section>

    <div class="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-30 border-t border-ink-100 bg-white/95 backdrop-blur lg:hidden">
      <div class="container-shell flex items-center justify-between gap-3 py-2.5">
        <div><div class="text-2xs text-ink-500">قیمت نهایی</div><div class="text-base font-extrabold tabular">${num(price.total)} <span class="text-xs font-medium text-ink-500">تومان</span></div></div>
        <a href="#/request/${p.id}?kind=buy" class="btn btn-gold ${inStock ? '' : 'pointer-events-none opacity-50'}">${inStock ? 'درخواست خرید' : 'ناموجود'}</a>
      </div>
    </div>`;

  const main = root.querySelector('[data-main]');
  const thumbs = [...root.querySelectorAll('[data-thumb]')];
  let currentIdx = 0;
  const setImg = (i) => {
    currentIdx = (i + gallery.length) % gallery.length;
    main.src = gallery[currentIdx];
    thumbs.forEach((t, k) => { t.className = `h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${k === currentIdx ? 'border-gold-500 opacity-100' : 'border-transparent opacity-70 hover:opacity-100'}`; });
  };
  thumbs.forEach((t) => t.addEventListener('click', () => setImg(+t.dataset.thumb)));
  let sx = null;
  const gal = root.querySelector('[data-gallery]');
  gal.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  gal.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) setImg(currentIdx + (dx > 0 ? 1 : -1)); sx = null; }, { passive: true });

  const bd = root.querySelector('[data-breakdown]');
  bd.addEventListener('click', () => { const body = root.querySelector('[data-breakdown-body]'); const open = body.classList.toggle('hidden'); bd.querySelector('.transition').classList.toggle('rotate-180', !open); });
  root.querySelector('[data-consult]').addEventListener('click', () => consultModal(p, s));
}
