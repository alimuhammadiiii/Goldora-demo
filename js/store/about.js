/* دربارهٔ فروشگاه و تماس با ما */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { field, formValues, clearFieldErrors, showFieldError, toast } from '../core/ui.js';
import { addConsult } from '../core/operations.js';
import { trustRow } from './components.js';

const FAQ = [
  ['عیار محصولات چگونه تضمین می‌شود؟', 'هر قطعه پیش از تحویل با دستگاه عیارسنج آزمایش می‌شود و کارت گواهی اصالت همراه آن است.'],
  ['اگر اندازه مناسب نبود؟', 'انگشترها تا یک اندازه به‌صورت رایگان تغییر سایز می‌شوند؛ دستبندها ظرف ۷ روز قابل تعویض‌اند.'],
  ['قیمت در لحظهٔ خرید چگونه محاسبه می‌شود؟', 'ارزش طلای خام بر اساس نرخ روز، به‌علاوهٔ اجرت ساخت، سود فروشنده و مالیات. همهٔ اجزا در صفحهٔ محصول با جزئیات نمایش داده می‌شود.'],
  ['ارسال چگونه انجام می‌شود؟', 'با پست پیشتاز بیمه‌شده به سراسر کشور؛ در تهران امکان پیک همان روز وجود دارد.'],
];

export function about(root) {
  const s = getState();
  const set = s.settings;
  root.innerHTML = `
    <section class="bg-ink-900 text-ivory-50"><div class="container-shell py-14 md:py-20"><div class="eyebrow !text-gold-300">دربارهٔ ${set.shopName}</div><h1 class="mt-3 max-w-3xl text-3xl font-extrabold leading-tight text-ivory-50 md:text-5xl">سنت زرگری، با شفافیتِ امروز</h1><p class="mt-5 max-w-2xl text-base leading-8 text-ivory-50/80">${set.aboutText}</p></div></section>
    <section class="container-shell py-12 md:py-16"><div class="grid gap-4 md:grid-cols-3"><img src="assets/img/bazaar.jpg" alt="بازار بزرگ تهران" loading="lazy" class="h-64 w-full rounded-3xl object-cover md:row-span-2 md:h-full" onerror="this.style.display='none'"><img src="assets/img/store-interior.jpg" alt="فضای فروشگاه" loading="lazy" class="h-64 w-full rounded-3xl object-cover" onerror="this.style.display='none'"><img src="assets/img/about-craft.jpg" alt="کارگاه ساخت" loading="lazy" class="h-64 w-full rounded-3xl object-cover" onerror="this.style.display='none'"></div></section>
    <section class="bg-white py-12 md:py-16"><div class="container-shell"><div class="grid gap-8 md:grid-cols-3">${[['gem', 'عیار تضمینی', 'آزمایش هر قطعه با عیارسنج و گواهی اصالت'], ['calculator', 'قیمت شفاف', 'تفکیک طلای خام، اجرت، سود و مالیات'], ['award', 'ساخت هنرمندان', 'همکاری با استادکاران بازار بزرگ']].map(([ic, t, d]) => `<div class="card p-6"><span class="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-gold-800">${icon(ic, 'w-5 h-5')}</span><h2 class="mt-4 text-lg font-extrabold">${t}</h2><p class="mt-2 text-sm leading-7 text-ink-600">${d}</p></div>`).join('')}</div><div class="mt-10">${trustRow()}</div></div></section>
    <section class="container-shell py-12 md:py-16"><div class="grid gap-8 lg:grid-cols-2">
      <div><div class="eyebrow">تماس با ما</div><h2 class="mt-2 text-2xl font-extrabold md:text-3xl">سؤالی دارید؟ بنویسید</h2><p class="mt-2 text-sm leading-7 text-ink-600">فرم زیر را پر کنید یا مستقیم تماس بگیرید؛ در ساعات کاری پاسخ می‌دهیم.</p>
        <ul class="mt-6 space-y-3 text-sm">${[['map-pin', set.address], ['phone', set.phone, 'ltr'], ['clock', set.hours], ['instagram', '@' + set.instagram, 'ltr']].map(([ic, t, dir]) => `<li class="flex gap-3">${icon(ic, 'w-5 h-5 mt-0.5 shrink-0 text-gold-600')}<span class="font-medium" ${dir ? `dir="${dir}"` : ''}>${t}</span></li>`).join('')}</ul>
        <div class="mt-6 aspect-[16/9] overflow-hidden rounded-3xl border border-ink-100"><img src="assets/img/mannequin.jpg" alt="ویترین فروشگاه" loading="lazy" class="h-full w-full object-cover" onerror="this.style.display='none'"></div></div>
      <form data-contact novalidate class="card p-6 md:p-8"><div class="grid gap-4 sm:grid-cols-2">${field({ name: 'name', label: 'نام', required: true })}${field({ name: 'phone', label: 'موبایل', type: 'tel', required: true })}<div class="sm:col-span-2">${field({ name: 'subject', label: 'موضوع', type: 'select', options: [['buy', 'استعلام قیمت'], ['custom', 'سفارش ساخت'], ['after', 'خدمات پس از فروش'], ['other', 'سایر']].map(([value, label]) => ({ value, label })) })}</div><div class="sm:col-span-2">${field({ name: 'message', label: 'پیام', type: 'textarea', required: true })}</div></div><button class="btn btn-primary mt-5 w-full">${icon('send', 'w-4 h-4')} ارسال پیام</button><p class="mt-3 text-center text-2xs text-ink-500">در این نسخهٔ نمایشی، پیام در پنل مدیریت فروشگاه ثبت می‌شود.</p></form>
    </div></section>
    <section class="bg-white py-12 md:py-16"><div class="container-shell max-w-3xl"><h2 class="text-center text-2xl font-extrabold">سؤال‌های پرتکرار</h2><div class="mt-6 divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-ivory-50">${FAQ.map(([q, a], i) => `<details class="group px-5 py-4" ${i ? '' : 'open'}><summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold">${q}${icon('chevron-down', 'w-4 h-4 shrink-0 text-ink-400 transition group-open:rotate-180')}</summary><p class="mt-3 text-sm leading-7 text-ink-600">${a}</p></details>`).join('')}</div></section>`;

  const form = root.querySelector('[data-contact]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    const v = formValues(form);
    const digits = v.phone.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
    let ok = true;
    if (!v.name.trim()) { showFieldError(form, 'name', 'نام را وارد کنید'); ok = false; }
    if (!/^09\d{9}$/.test(digits)) { showFieldError(form, 'phone', 'شماره موبایل معتبر وارد کنید'); ok = false; }
    if (!v.message.trim()) { showFieldError(form, 'message', 'پیام را بنویسید'); ok = false; }
    if (!ok) return;
    addConsult({ name: v.name.trim(), phone: digits, topic: `پیام از فرم تماس — ${{ buy: 'استعلام قیمت', custom: 'سفارش ساخت', after: 'خدمات پس از فروش', other: 'سایر' }[v.subject] || 'سایر'}`, message: v.message.trim() });
    form.reset();
    toast('پیام شما ثبت شد؛ به‌زودی پاسخ می‌دهیم.', 'success', { title: 'ارسال شد' });
  });
}
