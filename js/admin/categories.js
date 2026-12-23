/* مدیریت دسته‌بندی‌ها */
import { getState } from '../core/state.js';
import { icon, hasIcon } from '../core/icons.js';
import { toast, confirmDialog, openModal, field, formValues, imagePicker, mountImagePicker, clearFieldErrors, showFieldError, emptyState } from '../core/ui.js';
import { saveCategory, deleteCategory } from '../core/operations.js';
import { categoryProducts, availableOf, priceOf, isInStock, isNoMaking, isLight } from '../core/selectors.js';
import { num, weight, tomanCompact } from '../core/format.js';
import { sum } from '../core/utils.js';

const ICONS = ['ring', 'necklace', 'bracelet', 'earrings', 'chain', 'pendant', 'layers', 'bar', 'gem', 'sparkle', 'star', 'heart', 'gift', 'award'];

export function categories(root) {
  const s = getState();
  const smart = [
    ['بدون اجرت', s.products.filter((p) => p.status === 'active' && isNoMaking(p)).length, 'اجرت ساخت صفر', 'percent'],
    ['سبک و اقتصادی', s.products.filter((p) => p.status === 'active' && isLight(p)).length, 'وزن ۳ گرم یا کمتر', 'zap'],
    ['نقره', s.products.filter((p) => p.status === 'active' && p.metal === 'silver').length, 'محصولات نقره ۹۲۵', 'sparkle'],
    ['پیشنهاد ویژه', s.products.filter((p) => p.status === 'active' && p.tags.includes('featured')).length, 'برچسب «پیشنهاد ویژه»', 'star'],
  ];
  root.innerHTML = `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="text-sm text-ink-500">${num(s.categories.length)} دسته در ویترین · ترتیب نمایش در فروشگاه با فلش‌ها تغییر می‌کند</div>
      <button class="btn btn-primary" data-add>${icon('plus', 'w-4 h-4')} دستهٔ جدید</button>
    </div>
    <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      ${s.categories.map(catCard(s)).join('')}
      <button class="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 text-ink-500 transition hover:border-gold-400 hover:text-gold-700" data-add>${icon('plus', 'w-6 h-6')}<span class="text-sm font-bold">افزودن دستهٔ جدید</span></button>
    </div>
    <h2 class="mb-3 mt-8 text-lg font-extrabold">دسته‌های هوشمند</h2>
    <p class="mb-4 text-sm text-ink-500">این دسته‌ها به‌صورت خودکار از مشخصات محصولات ساخته می‌شوند و در فروشگاه نمایش داده می‌شوند.</p>
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">${smart.map(([t, c, d, ic]) => `<div class="card flex items-center gap-3 p-4"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">${icon(ic, 'w-5 h-5')}</span><div class="min-w-0 flex-1"><div class="truncate text-sm font-bold">${t}</div><div class="truncate text-xs text-ink-500">${d}</div></div><span class="text-lg font-extrabold tabular">${num(c)}</span></div>`).join('')}</div>`;

  const edit = (c) => categoryModal(s, c, () => categories(root));
  root.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => edit(null)));
  root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => edit(s.categories.find((c) => c.id === b.dataset.edit))));
  root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    const c = s.categories.find((x) => x.id === b.dataset.del);
    if (categoryProducts(c.id, s).length) { toast('این دسته محصول دارد؛ اول محصولات را به دستهٔ دیگر منتقل کنید', 'error'); return; }
    if (await confirmDialog({ title: `حذف «${c.name}»`, message: 'این دسته بدون محصول است و حذف می‌شود.', confirmText: 'حذف کن', danger: true })) { deleteCategory(c.id); toast('دسته حذف شد'); categories(root); }
  }));
  root.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => {
    const c = s.categories.find((x) => x.id === b.dataset.move);
    const sorted = [...s.categories].sort((a, z) => a.order - z.order);
    const i = sorted.findIndex((x) => x.id === c.id);
    const j = i + (b.dataset.moveDir === 'up' ? -1 : 1);
    if (j < 0 || j >= sorted.length) return;
    [sorted[i].order, sorted[j].order] = [sorted[j].order, sorted[i].order];
    sorted.forEach((x, k) => { x.order = k + 1; });
    s.categories.sort((a, z) => a.order - z.order);
    categories(root);
    toast('ترتیب دسته‌ها در فروشگاه به‌روزرسانی شد');
  }));
}

function catCard(s) {
  return (c) => {
    const ps = categoryProducts(c.id, s);
    const active = ps.filter((p) => p.status === 'active');
    return `<div class="card overflow-hidden">
      <div class="relative aspect-[16/7] bg-ivory-100"><img src="${c.image}" alt="${c.name}" class="h-full w-full object-cover" onerror="this.src='assets/img/placeholder.svg'"><span class="absolute top-3 start-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-gold-700 shadow-card">${icon(c.icon, 'w-5 h-5')}</span><span class="absolute top-3 end-3 rounded-full bg-ink-900/70 px-2.5 py-1 text-xs font-bold text-ivory-50 backdrop-blur">ترتیب ${num(c.order)}</span></div>
      <div class="p-4">
        <div class="flex items-start justify-between gap-2"><div class="min-w-0"><h3 class="truncate text-base font-extrabold">${c.name}</h3><p class="mt-0.5 line-clamp-2 text-xs leading-5 text-ink-500">${c.desc || ''}</p></div>
          <div class="flex shrink-0 gap-0.5"><button class="btn btn-ghost btn-icon btn-sm" data-move="${c.id}" data-move-dir="up" aria-label="بالا">${icon('chevron-up')}</button><button class="btn btn-ghost btn-icon btn-sm" data-move="${c.id}" data-move-dir="down" aria-label="پایین">${icon('chevron-down')}</button></div></div>
        <div class="mt-3 grid grid-cols-3 gap-2 text-center text-xs"><div class="rounded-lg bg-ivory-50 py-2"><div class="font-extrabold tabular">${num(active.length)}</div><div class="text-ink-500">محصول</div></div><div class="rounded-lg bg-ivory-50 py-2"><div class="font-extrabold tabular">${num(sum(active, (p) => availableOf(p, s)))}</div><div class="text-ink-500">قابل فروش</div></div><div class="rounded-lg bg-ivory-50 py-2"><div class="font-extrabold tabular">${tomanCompact(sum(active.filter((p) => isInStock(p, s)), (p) => availableOf(p, s) * priceOf(p, s).total))}</div><div class="text-ink-500">ارزش</div></div></div>
        <div class="mt-3 flex gap-2"><a href="#/products?x=1" class="btn btn-outline btn-sm flex-1" data-list="${c.id}">محصولات</a><button class="btn btn-outline btn-sm flex-1" data-edit="${c.id}">${icon('edit', 'w-3.5 h-3.5')} ویرایش</button><button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-del="${c.id}" aria-label="حذف">${icon('trash')}</button></div>
      </div></div>`;
  };
}

function categoryModal(s, c, done) {
  openModal({
    title: c ? `ویرایش «${c.name}»` : 'دستهٔ جدید', size: 'md',
    body: `<form data-cat class="grid gap-4 sm:grid-cols-2">${field({ name: 'name', label: 'نام دسته', value: c?.name || '', required: true })}${field({ name: 'icon', label: 'آیکون', type: 'select', value: c?.icon || 'gem', options: ICONS.filter(hasIcon).map((i) => ({ value: i, label: i })) })}<div class="sm:col-span-2">${field({ name: 'desc', label: 'توضیح کوتاه', type: 'textarea', value: c?.desc || '', rows: 2 })}</div><div class="sm:col-span-2">${imagePicker('image', c?.image || '')}</div></form>
      <div class="mt-3 flex items-center gap-1 text-xs text-ink-500">${icon('info', 'w-4 h-4 text-gold-600')} نام آیکون: ${ICONS.filter(hasIcon).join('، ')}</div>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(api) {
      mountImagePicker(api.body);
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        const form = api.root.querySelector('[data-cat]');
        clearFieldErrors(form);
        const v = formValues(form);
        if (!v.name.trim()) { showFieldError(form, 'name', 'نام دسته را وارد کنید'); return; }
        saveCategory({ id: c?.id, name: v.name.trim(), icon: hasIcon(v.icon) ? v.icon : 'gem', desc: v.desc, image: v.image || c?.image || 'assets/img/placeholder.svg' });
        api.close();
        toast(c ? 'دسته به‌روزرسانی شد' : 'دستهٔ جدید افزوده شد');
        done?.();
      };
    },
  });
}
