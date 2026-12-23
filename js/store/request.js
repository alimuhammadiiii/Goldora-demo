/* درخواست خرید / رزرو و صفحهٔ تأیید */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { priceBreakdown } from './components.js';
import { priceOf, isInStock, availableOf, order, category, ORDER_STATUSES } from '../core/selectors.js';
import { num, weight, karatName, fmtDateTime } from '../core/format.js';
import { field, formValues, clearFieldErrors, showFieldError } from '../core/ui.js';
import { createOrder } from '../core/operations.js';

export function requestView(root, params) {
  const s = getState();
  const p = s.products.find((x) => x.id === params.id);
  const kind = params.kind === 'reserve' ? 'reserve' : 'buy';
  if (!p || p.status !== 'active' || !isInStock(p, s)) {
    root.innerHTML = `<div class="container-shell py-24 text-center"><h1 class="text-2xl font-extrabold">این محصول اکنون قابل سفارش نیست</h1><p class="mt-2 text-ink-500">موجودی قابل فروش ندارد یا از ویترین برداشته شده است.</p><a href="#/products" class="btn btn-primary mt-6">دیدن محصولات دیگر</a></div>`;
    return;
  }
  const price = priceOf(p, s);
  root.innerHTML = `
    <section class="container-shell py-6 md:py-10">
      <nav class="mb-4 flex items-center gap-1.5 text-xs text-ink-500" aria-label="مسیر"><a href="#/" class="hover:text-ink-900">خانه</a>${icon('chevron-left', 'w-3.5 h-3.5')}<a href="#/product/${p.id}" class="hover:text-ink-900">${p.name}</a>${icon('chevron-left', 'w-3.5 h-3.5')}<span class="text-ink-800">${kind === 'reserve' ? 'رزرو محصول' : 'درخواست خرید'}</span></nav>
      <div class="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <form novalidate class="card p-5 md:p-7" data-form>
          <h1 class="text-xl font-extrabold md:text-2xl">${kind === 'reserve' ? 'رزرو این محصول' : 'درخواست خرید'}</h1>
          <p class="mt-1 text-sm leading-7 text-ink-500">${kind === 'reserve' ? 'محصول تا ۴۸ ساعت به نام شما کنار گذاشته می‌شود و در ویترین «رزروشده» نمایش داده خواهد شد.' : 'قیمت در همین لحظه ثبت می‌شود؛ فروشگاه پس از بررسی، قیمت نهایی را تأیید می‌کند.'}</p>
          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            ${field({ name: 'name', label: 'نام و نام خانوادگی', required: true })}
            ${field({ name: 'phone', label: 'شماره موبایل', type: 'tel', required: true, placeholder: '۰۹۱۲ ۱۲۳ ۴۵۶۷' })}
            <div class="field sm:col-span-2"><label class="label">روش دریافت</label><div class="grid grid-cols-2 gap-2" data-fulfill>
              <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-ink-200 px-4 py-3 text-sm font-semibold has-[:checked]:border-ink-900 has-[:checked]:bg-ink-50"><input type="radio" name="fulfillment" value="delivery" class="accent-ink-900" checked>${icon('truck', 'w-5 h-5 text-gold-600')} ارسال</label>
              <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-ink-200 px-4 py-3 text-sm font-semibold has-[:checked]:border-ink-900 has-[:checked]:bg-ink-50"><input type="radio" name="fulfillment" value="pickup" class="accent-ink-900">${icon('store', 'w-5 h-5 text-gold-600')} تحویل حضوری</label>
            </div></div>
            <div class="sm:col-span-2" data-address>${field({ name: 'address', label: 'آدرس ارسال', required: true, placeholder: 'شهر، خیابان، پلاک…' })}</div>
            <div class="sm:col-span-2">${field({ name: 'note', label: 'توضیحات (اختیاری)', type: 'textarea', rows: 3, placeholder: 'مثلاً: اندازهٔ انگشتر ۱۷، یا زمان مناسب تماس' })}</div>
          </div>
          <button class="btn btn-gold btn-lg mt-6 w-full">${icon(kind === 'reserve' ? 'lock' : 'bag', 'w-5 h-5')} ${kind === 'reserve' ? 'ثبت درخواست رزرو' : 'ثبت درخواست خرید'}</button>
          <p class="mt-3 text-center text-2xs leading-5 text-ink-500">با ثبت درخواست، سفارش در پنل مدیریت فروشگاه ثبت می‌شود. این یک نسخهٔ نمایشی است و پرداخت واقعی انجام نمی‌شود.</p>
        </form>
        <aside class="card sticky top-40 self-start p-5 md:p-6">
          <div class="text-xs font-semibold text-ink-500">خلاصهٔ درخواست</div>
          <div class="mt-3 flex gap-4"><img src="${p.image}" alt="${p.name}" class="h-20 w-20 rounded-xl object-cover"><div class="min-w-0"><div class="text-sm font-bold">${p.name}</div><div class="mt-0.5 text-xs text-ink-500">${weight(p.weight)} · ${karatName(p.karat, p.metal)} · ${category(p.categoryId, s)?.name}</div><div class="mt-1 text-xs text-ink-500">تعداد: ${num(1)} عدد</div></div></div>
          <div class="mt-4 border-t border-ink-100 pt-4">${priceBreakdown(price)}</div>
          <div class="mt-3 flex items-center gap-1.5 text-2xs text-ink-500">${icon('clock', 'w-3.5 h-3.5')} قیمت بر اساس نرخ ${fmtDateTime(price.computedAt)} · نمایشی</div>
        </aside>
      </div>
    </section>`;

  const form = root.querySelector('[data-form]');
  const addr = root.querySelector('[data-address]');
  form.querySelectorAll('input[name=fulfillment]').forEach((r) => r.addEventListener('change', () => { addr.classList.toggle('hidden', form.fulfillment.value !== 'delivery'); }));
  addr.classList.toggle('hidden', form.fulfillment.value !== 'delivery');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    const v = formValues(form);
    const digits = v.phone.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
    let ok = true;
    if (!v.name.trim()) { showFieldError(form, 'name', 'نام را وارد کنید'); ok = false; }
    if (!/^09\d{9}$/.test(digits)) { showFieldError(form, 'phone', 'شماره موبایل معتبر وارد کنید (۰۹…)'); ok = false; }
    if (v.fulfillment === 'delivery' && !v.address.trim()) { showFieldError(form, 'address', 'آدرس ارسال را وارد کنید'); ok = false; }
    if (!ok) return;
    const res = createOrder({ product: p, qty: 1, kind, name: v.name.trim(), phone: digits, note: v.note || '', fulfillment: v.fulfillment });
    if (!res.ok) return;
    location.hash = `#/request-success/${res.order.id}`;
  });
}

export function requestSuccess(root, params) {
  const s = getState();
  const o = order(params.orderId, s);
  if (!o) { root.innerHTML = '<div class="container-shell py-24 text-center">سفارش پیدا نشد.</div>'; return; }
  const it = o.items[0];
  const steps = [['eye', 'بررسی درخواست', 'کارشناس فروشگاه درخواست و موجودی را بررسی می‌کند'], ['check-circle', 'تأیید قیمت', 'قیمت نهایی بر اساس نرخ تأیید و برای شما پیامک می‌شود'], ['banknote', 'پرداخت', 'پس از تأیید، لینک پرداخت یا پرداخت حضوری'], ['truck', 'تحویل', 'ارسال بیمه‌شده یا تحویل در فروشگاه']];
  root.innerHTML = `
    <section class="container-shell py-10 md:py-16">
      <div class="mx-auto max-w-2xl">
        <div class="card p-6 text-center md:p-10">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-100 text-success-600">${icon('check', 'w-8 h-8', 2.2)}</div>
          <h1 class="mt-5 text-2xl font-extrabold md:text-3xl">${o.kind === 'reserve' ? 'درخواست رزرو شما ثبت شد' : 'درخواست خرید شما ثبت شد'}</h1>
          <p class="mt-2 text-sm leading-7 text-ink-500">${o.kind === 'reserve' ? 'محصول به نام شما کنار گذاشته شد.' : 'به‌زودی از طرف فروشگاه برای تأیید قیمت با شما تماس گرفته می‌شود.'}</p>
          <div class="mt-5 inline-flex items-center gap-3 rounded-2xl bg-ivory-100/70 px-5 py-3"><div class="text-2xs text-ink-500">کد پیگیری</div><div class="text-xl font-extrabold tabular tracking-wider">${o.code}</div><button type="button" class="btn btn-ghost btn-sm" data-copy>کپی</button></div>
        </div>
        <div class="card mt-4 p-5 md:p-6">
          <div class="text-xs font-semibold text-ink-500">جزئیات درخواست</div>
          <div class="mt-3 flex gap-4"><img src="${it.image}" alt="${it.name}" class="h-16 w-16 rounded-xl object-cover"><div class="flex-1"><div class="text-sm font-bold">${it.name}</div><div class="mt-0.5 text-xs text-ink-500">${weight(it.weight)} · ${karatName(it.karat, s.products.find((x) => x.id === it.productId)?.metal)}</div></div><div class="text-sm font-extrabold tabular">${num(o.total)} <span class="text-xs font-medium text-ink-500">تومان</span></div></div>
          <dl class="mt-4 space-y-2 border-t border-ink-100 pt-4 text-sm">${[['نام', o.customerName], ['موبایل', o.phone, 'ltr'], ['روش دریافت', o.fulfillment === 'delivery' ? 'ارسال' : 'تحویل حضوری'], ['وضعیت فعلی', ORDER_STATUSES[o.status].label], ['زمان ثبت', fmtDateTime(o.createdAt)]].map(([k, v, dir]) => `<div class="flex items-center justify-between gap-3"><dt class="text-ink-500">${k}</dt><dd class="font-semibold" ${dir ? `dir="${dir}"` : ''}>${v}</dd></div>`).join('')}</dl>
        </div>
        <div class="card mt-4 p-5 md:p-6"><div class="text-xs font-semibold text-ink-500">مراحل بعدی</div><ol class="mt-3 grid gap-3 sm:grid-cols-2">${steps.map(([ic, t, d], i) => `<li class="flex gap-3"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-gold-300">${icon(ic, 'w-4 h-4')}</span><div><div class="text-sm font-bold">${num(i + 1)}. ${t}</div><div class="mt-0.5 text-xs leading-5 text-ink-500">${d}</div></div></li>`).join('')}</ol></div>
        <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center"><a href="#/product/${it.productId}" class="btn btn-outline">بازگشت به محصول</a><a href="#/products" class="btn btn-primary">ادامهٔ خرید</a><a href="admin.html#/orders/${o.id}" class="btn btn-ghost">${icon('external', 'w-4 h-4')} دیدن این سفارش در پنل مدیریت</a></div>
      </div>
    </section>`;
  root.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(o.code); } catch (e) { /* clipboard may be blocked */ }
    const b = root.querySelector('[data-copy]'); b.textContent = 'کپی شد'; setTimeout(() => { b.textContent = 'کپی'; }, 1500);
  };
}
