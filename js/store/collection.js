/* صفحهٔ اختصاصی هر کالکشن مناسبتی */
import { getState } from '../core/state.js';
import { productGrid } from './components.js';
import { collectionStatus } from '../core/selectors.js';
import { num } from '../core/format.js';
import { icon } from '../core/icons.js';
import { fmtJalaliStr, emptyState } from '../core/ui.js';

export function collectionView(root, params) {
  const s = getState();
  const c = s.collections.find((x) => x.slug === params.slug);
  if (!c || !c.active) {
    root.innerHTML = `<div class="container-shell py-24 text-center"><h1 class="text-2xl font-extrabold">این کالکشن دیگر فعال نیست</h1><a href="#/collections" class="btn btn-primary mt-6">دیدن کالکشن‌های فعال</a></div>`;
    return;
  }
  const items = c.productIds.map((id) => s.products.find((p) => p.id === id && p.status === 'active')).filter(Boolean);
  const status = collectionStatus(c);
  root.innerHTML = `
    <section class="relative overflow-hidden bg-ink-900 text-ivory-50">
      <img src="${c.image}" alt="${c.title}" fetchpriority="high" class="absolute inset-0 h-full w-full object-cover opacity-70" onerror="this.style.display='none'">
      <div class="absolute inset-0 bg-gradient-to-l from-ink-950/90 via-ink-950/60 to-ink-950/20"></div>
      <div class="container-shell relative py-16 md:py-24">
        <div class="max-w-2xl">
          <div class="eyebrow !text-gold-300">کالکشن مناسبتی ${status === 'scheduled' ? '· به‌زودی' : ''}</div>
          <h1 class="mt-3 text-3xl font-extrabold leading-tight text-ivory-50 md:text-5xl">${c.title}</h1>
          <p class="mt-4 text-base leading-8 text-ivory-50/85 md:text-lg">${c.description || c.subtitle || ''}</p>
          <div class="mt-5 flex flex-wrap gap-2 text-sm"><span class="badge badge-outline">${num(items.length)} محصول</span>${c.start ? `<span class="badge badge-outline">${icon('calendar', 'w-3.5 h-3.5')} ${fmtJalaliStr(c.start)} تا ${c.end ? fmtJalaliStr(c.end) : 'بدون محدودیت'}</span>` : ''}<span class="badge badge-amber">نرخ‌ها نمایشی است</span></div>
        </div>
      </div>
    </section>
    <section class="container-shell py-10 md:py-14">
      ${items.length ? productGrid(items, s, { eager: 2 }) : emptyState({ iconName: 'gift', title: 'محصولی برای این کالکشن اضافه نشده', text: 'مدیر فروشگاه می‌تواند از پنل مدیریت، محصولات این کالکشن را ویرایش کند.' })}
    </section>
    <section class="container-shell pb-6"><div class="card flex flex-col items-start gap-4 bg-ink-900 p-7 text-ivory-50 md:flex-row md:items-center md:justify-between md:p-9"><div><h2 class="text-xl font-extrabold">مطمئن نیستید؟ محاسبه‌گر را امتحان کنید</h2><p class="mt-1 text-sm text-ivory-50/70">با وزن و اجرت دلخواه، قیمت را دقیق ببینید.</p></div><a href="#/calculator" class="btn btn-gold">محاسبه‌گر قیمت طلا</a></div></section>`;
}
