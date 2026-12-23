/* تنظیمات فروشگاه: اطلاعات، فرمول قیمت‌گذاری، پیامک و مدیریت داده‌های نمایشی */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, confirmDialog, field, formValues } from '../core/ui.js';
import { saveSettings } from '../core/operations.js';
import { resetDemo, STATE_KEY } from '../core/state.js';
import { DEMO_VERSION } from '../data/seed.js';
import { num, percent } from '../core/format.js';

const PEXELS = 'تصاویر محصولات و بنرها از Pexels (مجوز رایگان Pexels License) انتخاب شده‌اند.';

export function settingsView(root) {
  const s = getState();
  const set = s.settings;
  const usage = Math.round((JSON.stringify(s).length * 2) / 1024);
  root.innerHTML = `
    <div class="grid gap-4 xl:grid-cols-2">
      <form class="card p-5 md:p-6" data-shop novalidate><h2 class="text-lg font-extrabold">اطلاعات فروشگاه</h2><p class="mt-1 text-xs text-ink-500">در هدر، فوتر و پیش‌فاکتور فروشگاه استفاده می‌شود.</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">${field({ name: 'shopName', label: 'نام فروشگاه', value: set.shopName, required: true })}${field({ name: 'shopTagline', label: 'شعار کوتاه', value: set.shopTagline })}${field({ name: 'phone', label: 'تلفن', value: set.phone })}${field({ name: 'mobile', label: 'موبایل / واتس‌اپ', value: set.mobile })}${field({ name: 'email', label: 'ایمیل', value: set.email, type: 'email' })}${field({ name: 'instagram', label: 'اینستاگرام', value: set.instagram })}<div class="sm:col-span-2">${field({ name: 'address', label: 'آدرس', value: set.address })}</div><div class="sm:col-span-2">${field({ name: 'hours', label: 'ساعت کاری', value: set.hours })}</div><div class="sm:col-span-2">${field({ name: 'aboutText', label: 'معرفی فروشگاه', type: 'textarea', rows: 3, value: set.aboutText })}</div><div class="sm:col-span-2">${field({ name: 'deliveryText', label: 'متن ارسال و ضمانت', type: 'textarea', rows: 2, value: set.deliveryText })}</div></div>
        <div class="mt-5 flex justify-end"><button class="btn btn-primary" data-save-shop>ذخیرهٔ اطلاعات</button></div></form>

      <form class="card p-5 md:p-6" data-pricing novalidate><h2 class="text-lg font-extrabold">فرمول قیمت‌گذاری</h2><p class="mt-1 text-xs text-ink-500">قیمت نهایی = طلای خام + اجرت + سود + مالیات. این نرخ‌ها نمایشی‌اند و هر لحظه قابل تغییرند.</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">${field({ name: 'vatRate', label: 'نرخ مالیات بر ارزش افزوده (٪)', type: 'number', value: (set.vatRate * 100).toFixed(0), min: 0, step: 0.5, hint: 'نرخ نمایشی؛ نرخ واقعی را از مالیات استعلام کنید' })}${field({ name: 'defaultProfit', label: 'سود پیش‌فرض فروشنده (٪)', type: 'number', value: set.defaultProfit, min: 0, step: 0.5 })}${field({ name: 'roundTo', label: 'گرد کردن قیمت نهایی (تومان)', type: 'number', value: set.roundTo, min: 0, step: 500, hint: '۰ یعنی بدون گرد کردن' })}${field({ name: 'lowStockThreshold', label: 'آستانهٔ هشدار کم‌موجودی (عدد)', type: 'number', value: set.lowStockThreshold, min: 0 })}${field({ name: 'smsCost', label: 'هزینهٔ هر بخش پیامک (تومان)', type: 'number', value: set.smsCost, min: 0 })}${field({ name: 'smsSender', label: 'شمارهٔ فرستندهٔ پیامک', value: set.smsSender })}<div class="sm:col-span-2">${field({ name: 'rateSource', label: 'نام منبع نرخ نمایشی', value: set.rateSource })}</div></div>
        <div class="mt-4 rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-600">با ذخیره، قیمت همهٔ محصولات بر اساس فرمول جدید دوباره محاسبه می‌شود. سفارش‌های ثبت‌شده تغییری نمی‌کنند.</div>
        <div class="mt-5 flex justify-end"><button class="btn btn-primary" data-save-pricing>ذخیره و محاسبهٔ مجدد قیمت‌ها</button></div></form>

      <div class="card p-5 md:p-6"><h2 class="text-lg font-extrabold">دربارهٔ این نسخهٔ نمایشی</h2>
        <dl class="mt-4 divide-y divide-ink-100 text-sm">${[['نسخهٔ داده', num(DEMO_VERSION)], ['حجم دادهٔ ذخیره‌شده', `حدود ${num(usage)} کیلوبایت`], ['محصولات', num(s.products.length)], ['مشتریان', num(s.customers.length)], ['سفارش‌ها', num(s.orders.length)], ['محل ذخیره‌سازی', 'LocalStorage مرورگر (بدون سرور)'], ['تصاویر', PEXELS]].map(([k, v]) => `<div class="flex items-start justify-between gap-4 py-2.5"><dt class="text-ink-500">${k}</dt><dd class="text-end font-semibold">${v}</dd></div>`).join('')}</dl>
        <div class="mt-4 rounded-xl bg-gold-50 p-3 text-xs leading-6 text-gold-800">${icon('info', 'w-4 h-4 inline ms-1 -mt-0.5')} همهٔ داده‌ها فقط در مرورگر شما ذخیره می‌شوند و با پاک‌کردن داده‌های مرورگر از بین می‌روند. هیچ اطلاعاتی به سرور ارسال نمی‌شود.</div></div>

      <div class="card border-danger-100 p-5 md:p-6"><h2 class="text-lg font-extrabold text-danger-600">مدیریت داده‌های نمایشی</h2>
        <p class="mt-1 text-xs leading-6 text-ink-500">اگر داده‌ها را تغییر داده‌اید و می‌خواهید به حالت اولیهٔ نمونه برگردید، از بازنشانی استفاده کنید. این عمل برگشت‌پذیر نیست.</p>
        <div class="mt-4 flex flex-wrap gap-2"><button class="btn btn-outline" data-export>${icon('download', 'w-4 h-4')} دانلود نسخهٔ پشتیبان (JSON)</button><label class="btn btn-outline cursor-pointer">${icon('upload', 'w-4 h-4')} بازیابی از فایل<input type="file" accept="application/json" class="hidden" data-import></label><button class="btn btn-danger" data-reset>${icon('refresh', 'w-4 h-4')} بازنشانی داده‌های نمونه</button></div></div>
    </div>`;

  const save = (form, mapper, msg) => {
    const v = formValues(form);
    saveSettings(mapper(v));
    toast(msg, 'success', { duration: 4500 });
  };
  root.querySelector('[data-save-shop]').onclick = () => save(root.querySelector('[data-shop]'), (v) => ({ shopName: v.shopName.trim() || 'فروشگاه', shopTagline: v.shopTagline, phone: v.phone, mobile: v.mobile, email: v.email, instagram: v.instagram, address: v.address, hours: v.hours, aboutText: v.aboutText, deliveryText: v.deliveryText }), 'اطلاعات فروشگاه ذخیره شد و در فروشگاه اعمال شد');
  root.querySelector('[data-save-pricing]').onclick = () => save(root.querySelector('[data-pricing]'), (v) => ({ vatRate: Math.max(0, Number(v.vatRate)) / 100, defaultProfit: Math.max(0, Number(v.defaultProfit)), roundTo: Math.max(0, Number(v.roundTo)), lowStockThreshold: Math.max(0, Number(v.lowStockThreshold)), smsCost: Math.max(0, Number(v.smsCost)), smsSender: v.smsSender, rateSource: v.rateSource }), 'تنظیمات قیمت‌گذاری ذخیره شد و قیمت همهٔ محصولات دوباره محاسبه شد');
  root.querySelector('[data-reset]').onclick = async () => {
    if (!(await confirmDialog({ title: 'بازنشانی داده‌های نمونه', message: 'همهٔ تغییرات شما (محصولات، سفارش‌ها، مشتریان…) حذف و داده‌های نمونهٔ اولیه بازگردانده می‌شود.', confirmText: 'بازنشانی کن', danger: true }))) return;
    resetDemo();
    toast('داده‌های نمونه بازگردانده شد', 'success');
  };
  root.querySelector('[data-export]').onclick = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `goldora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('فایل پشتیبان دانلود شد');
  };
  root.querySelector('[data-import]').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.products || !data.orders) throw new Error('ساختار فایل معتبر نیست');
      localStorage.setItem(STATE_KEY, JSON.stringify(data));
      location.reload();
    } catch (err) { toast('فایل پشتیبان معتبر نیست', 'error'); }
  });
}
