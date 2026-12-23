/* مدیریت محصولات: فهرست، جستجو/فیلتر/مرتب‌سازی، ویرایش گروهی و فرم مرحله‌بندی‌شدهٔ افزودن/ویرایش */
import { getState, setState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, confirmDialog, openModal, field, formValues, statusBadge, stockBadge, emptyState, imagePicker, mountImagePicker, showFieldError, clearFieldErrors, badge, debounceInput } from '../core/ui.js';
import { priceOf, stockState, availableOf, soldSince, category, isLight, makingTypeLabel } from '../core/selectors.js';
import { saveProduct, deleteProduct, bulkUpdateProducts } from '../core/operations.js';
import { MAKING_TYPES } from '../pricing/engine.js';
import { num, toman, weight, karatName, percent } from '../core/format.js';
import { priceBreakdown } from '../store/components.js';
import { parseNum } from '../core/utils.js';

const ui = { q: '', cat: 'all', status: 'all', sort: 'new', page: 1, selected: new Set() };
const PAGE = 10;

export function products(root, params = {}) {
  if (params.q != null) { ui.q = params.q; ui.page = 1; }
  const s = getState();
  let list = s.products.slice();
  if (ui.q) list = list.filter((p) => p.name.includes(ui.q) || p.code.toLowerCase().includes(ui.q.toLowerCase()));
  if (ui.cat !== 'all') list = list.filter((p) => p.categoryId === ui.cat);
  if (ui.status === 'active') list = list.filter((p) => p.status === 'active');
  if (ui.status === 'inactive') list = list.filter((p) => p.status === 'inactive');
  if (ui.status === 'out') list = list.filter((p) => stockState(p, s) === 'out' || stockState(p, s) === 'held');
  if (ui.status === 'low') list = list.filter((p) => stockState(p, s) === 'low');
  const price = (p) => priceOf(p, s).total;
  const sorters = { new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt), 'price-desc': (a, b) => price(b) - price(a), 'price-asc': (a, b) => price(a) - price(b), stock: (a, b) => availableOf(a, s) - availableOf(b, s), best: (a, b) => soldSince(b, 60, s) - soldSince(a, 60, s), weight: (a, b) => b.weight - a.weight };
  list.sort(sorters[ui.sort] || sorters.new);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  ui.page = Math.min(ui.page, pages);
  const rows = list.slice((ui.page - 1) * PAGE, ui.page * PAGE);
  const allChecked = rows.length && rows.every((p) => ui.selected.has(p.id));
  const countActive = s.products.filter((p) => p.status === 'active').length;

  root.innerHTML = `
    <div class="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex flex-wrap gap-2">
        <div class="relative"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-q class="input !min-h-[40px] w-56 ps-9" placeholder="نام یا کد محصول…" value="${ui.q.replace(/"/g, '&quot;')}"></div>
        <select data-cat class="select !min-h-[40px] w-auto"><option value="all">همهٔ دسته‌ها</option>${s.categories.map((c) => `<option value="${c.id}" ${ui.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
        <select data-status class="select !min-h-[40px] w-auto"><option value="all">همهٔ وضعیت‌ها</option>${[['active', 'فعال'], ['inactive', 'غیرفعال'], ['low', 'کم‌موجودی'], ['out', 'ناموجود / رزروشده']].map(([v, l]) => `<option value="${v}" ${ui.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-sort class="select !min-h-[40px] w-auto">${[['new', 'جدیدترین'], ['price-desc', 'گران‌ترین'], ['price-asc', 'ارزان‌ترین'], ['stock', 'کم‌موجودی‌ترین'], ['best', 'پرفروش‌ترین'], ['weight', 'سنگین‌ترین']].map(([v, l]) => `<option value="${v}" ${ui.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div>
      <div class="flex gap-2"><a href="#/products/new" class="btn btn-primary">${icon('plus', 'w-4 h-4')} افزودن محصول</a></div>
    </div>

    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
      <span>${num(list.length)} محصول${ui.selected.size ? ` · ${num(ui.selected.size)} انتخاب‌شده` : ''} · ${num(countActive)} فعال در ویترین</span>
      ${ui.selected.size ? `<div class="flex flex-wrap gap-2 animate-fade"><span class="badge badge-gold">${num(ui.selected.size)} محصول انتخاب شد</span><button class="btn btn-outline btn-sm" data-bulk-making>${icon('percent', 'w-3.5 h-3.5')} تغییر اجرت</button><button class="btn btn-outline btn-sm" data-bulk-active>فعال کردن</button><button class="btn btn-outline btn-sm" data-bulk-inactive">غیرفعال کردن</button><button class="btn btn-danger btn-sm" data-bulk-delete>${icon('trash', 'w-3.5 h-3.5')} حذف</button><button class="btn btn-ghost btn-sm" data-bulk-clear>لغو انتخاب</button></div>` : ''}
    </div>

    ${rows.length ? `
    <div class="card hidden overflow-hidden md:block">
      <div class="overflow-x-auto"><table class="tbl min-w-[960px]">
        <thead><tr><th class="w-10"><input type="checkbox" data-check-all class="h-4 w-4 accent-ink-900" ${allChecked ? 'checked' : ''} aria-label="انتخاب همه"></th><th>محصول</th><th>دسته</th><th>وزن / عیار</th><th>اجرت</th><th class="text-end">قیمت</th><th>موجودی</th><th>وضعیت ویترین</th><th></th></tr></thead>
        <tbody>${rows.map(rowHtml(s)).join('')}</tbody>
      </table></div>
      ${pager(pages)}
    </div>
    <div class="grid gap-3 md:hidden">${rows.map(cardHtml(s)).join('')}${pager(pages)}</div>` : emptyState({ iconName: 'box', title: 'محصولی با این فیلترها پیدا نشد', text: 'عبارت جستجو یا فیلترها را تغییر دهید.', action: `<button class="btn btn-outline" data-reset>پاک‌کردن فیلترها</button>` })}`;

  const rerender = () => products(root, params);
  debounceInput(root.querySelector('[data-q]'), (v) => { ui.q = v.trim(); ui.page = 1; rerender(); }, 220);
  root.querySelector('[data-cat]').addEventListener('change', (e) => { ui.cat = e.target.value; ui.page = 1; rerender(); });
  root.querySelector('[data-status]').addEventListener('change', (e) => { ui.status = e.target.value; ui.page = 1; rerender(); });
  root.querySelector('[data-sort]').addEventListener('change', (e) => { ui.sort = e.target.value; rerender(); });
  root.querySelector('[data-reset]')?.addEventListener('click', () => { Object.assign(ui, { q: '', cat: 'all', status: 'all', sort: 'new', page: 1 }); rerender(); });
  root.querySelector('[data-check-all]')?.addEventListener('change', (e) => { rows.forEach((p) => (e.target.checked ? ui.selected.add(p.id) : ui.selected.delete(p.id))); rerender(); });
  root.querySelectorAll('[data-check]').forEach((c) => c.addEventListener('change', () => { c.checked ? ui.selected.add(c.dataset.check) : ui.selected.delete(c.dataset.check); rerender(); }));
  root.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { ui.page = +b.dataset.page; rerender(); }));
  root.querySelectorAll('[data-toggle-status]').forEach((t) => t.addEventListener('change', () => {
    const p = s.products.find((x) => x.id === t.dataset.toggleStatus);
    p.status = p.status === 'active' ? 'inactive' : 'active';
    setState(() => {});
    toast(p.status === 'active' ? `«${p.name}» در ویترین فروشگاه نمایش داده می‌شود` : `«${p.name}» از ویترین فروشگاه برداشته شد`);
  }));
  root.querySelectorAll('[data-delete]').forEach((b) => b.addEventListener('click', async () => {
    const p = s.products.find((x) => x.id === b.dataset.delete);
    if (!(await confirmDialog({ title: 'حذف محصول', message: `«${p.name}» از فروشگاه و انبار حذف می‌شود. سفارش‌های ثبت‌شدهٔ قبلی حفظ خواهند شد.`, confirmText: 'حذف کن', danger: true }))) return;
    deleteProduct(p.id);
    toast('محصول حذف شد');
  }));
  const sel = () => s.products.filter((p) => ui.selected.has(p.id));
  root.querySelector('[data-bulk-clear]')?.addEventListener('click', () => { ui.selected.clear(); rerender(); });
  root.querySelector('[data-bulk-active]')?.addEventListener('click', () => { bulkUpdateProducts([...ui.selected], { status: 'active' }, 'فعال‌سازی گروهی'); toast(`${num(ui.selected.size)} محصول فعال شد`); });
  root.querySelector('[data-bulk-inactive]')?.addEventListener('click', () => { bulkUpdateProducts([...ui.selected], { status: 'inactive' }, 'غیرفعال‌سازی گروهی'); toast(`${num(ui.selected.size)} محصول از ویترین برداشته شد`); });
  root.querySelector('[data-bulk-delete]')?.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: 'حذف گروهی', message: `${num(ui.selected.size)} محصول حذف می‌شود. این عمل برگشت‌پذیر نیست.`, confirmText: 'حذف همه', danger: true }))) return;
    [...ui.selected].forEach((id) => deleteProduct(id));
    ui.selected.clear();
    toast('محصولات انتخاب‌شده حذف شدند');
  });
  root.querySelector('[data-bulk-making]')?.addEventListener('click', () => bulkMakingModal(sel(), rerender));
}

function rowHtml(s) {
  return (p) => {
    const st = stockState(p, s);
    return `<tr class="hover:bg-ivory-50/70">
      <td><input type="checkbox" data-check="${p.id}" class="h-4 w-4 accent-ink-900" ${ui.selected.has(p.id) ? 'checked' : ''} aria-label="انتخاب ${p.name}"></td>
      <td><a href="#/products/${p.id}/edit" class="flex items-center gap-3"><img src="${p.image}" alt="" class="h-11 w-11 rounded-lg object-cover" onerror="this.src='assets/img/placeholder.svg'"><div class="min-w-0"><div class="truncate font-bold hover:text-gold-700">${p.name}</div><div class="text-xs text-ink-500">${p.code}${p.tags.length ? ' · ' + p.tags.map((t) => s.tagLabels[t]).join('، ') : ''}</div></div></a></td>
      <td class="text-sm">${category(p.categoryId, s)?.name || '—'}</td>
      <td class="whitespace-nowrap text-sm">${weight(p.weight)}<div class="text-xs text-ink-500">${karatName(p.karat, p.metal)}</div></td>
      <td class="max-w-[140px] truncate text-xs text-ink-600">${p.pricingMode === 'manual' ? 'قیمت مقطوع' : makingTypeLabel(p)}</td>
      <td class="text-end font-bold tabular">${num(priceOf(p, s).total)}<div class="text-[11px] font-normal text-ink-500">تومان</div></td>
      <td><div class="font-bold tabular">${num(availableOf(p, s))}<span class="text-xs font-normal text-ink-500"> / ${num(p.stock)}</span></div><div class="mt-0.5">${stockBadge(st)}</div></td>
      <td><label class="switch"><input type="checkbox" data-toggle-status="${p.id}" ${p.status === 'active' ? 'checked' : ''} aria-label="نمایش در ویترین"><span></span></label></td>
      <td><div class="flex justify-end gap-1"><a href="#/products/${p.id}/edit" class="btn btn-ghost btn-icon btn-sm" title="ویرایش" aria-label="ویرایش">${icon('edit')}</a><a href="index.html#/product/${p.id}" target="_blank" rel="noopener" class="btn btn-ghost btn-icon btn-sm" title="دیدن در فروشگاه" aria-label="دیدن در فروشگاه">${icon('external')}</a><button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-delete="${p.id}" title="حذف" aria-label="حذف">${icon('trash')}</button></div></td>
    </tr>`;
  };
}
function cardHtml(s) {
  return (p) => {
    const st = stockState(p, s);
    return `<div class="card p-3.5">
      <div class="flex gap-3">
        <input type="checkbox" data-check="${p.id}" class="mt-1 h-5 w-5 accent-ink-900" ${ui.selected.has(p.id) ? 'checked' : ''} aria-label="انتخاب ${p.name}">
        <img src="${p.image}" alt="" class="h-16 w-16 rounded-xl object-cover" onerror="this.src='assets/img/placeholder.svg'">
        <div class="min-w-0 flex-1"><a href="#/products/${p.id}/edit" class="line-clamp-2 text-sm font-bold leading-6">${p.name}</a><div class="mt-0.5 text-xs text-ink-500">${category(p.categoryId, s)?.name} · ${weight(p.weight)} · ${karatName(p.karat, p.metal)}</div><div class="mt-1 text-sm font-extrabold tabular">${num(priceOf(p, s).total)} <span class="text-xs font-normal text-ink-500">تومان</span></div></div>
      </div>
      <div class="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
        <div class="flex items-center gap-2 text-xs text-ink-500">قابل فروش ${num(availableOf(p, s))} / ${num(p.stock)} ${stockBadge(st)}</div>
        <div class="flex items-center gap-1"><label class="switch"><input type="checkbox" data-toggle-status="${p.id}" ${p.status === 'active' ? 'checked' : ''} aria-label="نمایش در ویترین"><span></span></label><a href="#/products/${p.id}/edit" class="btn btn-outline btn-sm">ویرایش</a><button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-delete="${p.id}" aria-label="حذف">${icon('trash')}</button></div>
      </div></div>`;
  };
}
function pager(pages) {
  if (pages <= 1) return '';
  return `<div class="flex items-center justify-between border-t border-ink-100 px-4 py-3 text-xs text-ink-500">
    <button class="btn btn-outline btn-sm" data-page="${ui.page - 1}" ${ui.page <= 1 ? 'disabled' : ''}>${icon('chevron-right', 'w-4 h-4')} قبلی</button>
    <span>صفحهٔ ${num(ui.page)} از ${num(pages)}</span>
    <button class="btn btn-outline btn-sm" data-page="${ui.page + 1}" ${ui.page >= pages ? 'disabled' : ''}>بعدی ${icon('chevron-left', 'w-4 h-4')}</button></div>`;
}

function bulkMakingModal(list, done) {
  const s = getState();
  openModal({
    title: 'تغییر اجرت گروهی', subtitle: `برای ${num(list.length)} محصول انتخاب‌شده`, size: 'md',
    body: `<div class="mb-4 flex max-h-32 flex-col gap-1.5 overflow-y-auto rounded-xl bg-ivory-50 p-3">${list.map((p) => `<div class="flex items-center gap-2 text-xs"><img src="${p.image}" class="h-7 w-7 rounded-md object-cover"><span class="truncate">${p.name}</span><span class="ms-auto text-ink-500">${makingTypeLabel(p)}</span></div>`).join('')}</div>
      <div class="grid gap-4 sm:grid-cols-2">${field({ name: 'type', label: 'نوع اجرت جدید', type: 'select', options: MAKING_TYPES.map((m) => ({ value: m.id, label: m.label })) })}<div data-mv>${field({ name: 'value', label: 'مقدار اجرت', type: 'number', value: 12, min: 0, step: 0.5 })}</div></div>
      <div class="mt-4 rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-600" data-preview>پس از اعمال، قیمت هر ${num(list.length)} محصول دوباره محاسبه می‌شود.</div>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-apply>اعمال روی ${num(list.length)} محصول</button>`,
    onMount(api) {
      const form = api.body;
      const preview = () => {
        const t = form.querySelector('[name=type]').value;
        const v = parseNum(form.querySelector('[name=value]').value);
        form.querySelector('[data-mv]').style.display = t === 'none' ? 'none' : '';
        const sample = list.slice(0, 3).map((p) => { const old = priceOf(p, s).total; const np = priceOf({ ...p, making: { type: t, value: v } }, s).total; return `<div class="flex justify-between gap-3"><span class="truncate">${p.name}</span><span class="tabular font-semibold">${num(old)} ← ${num(np)}</span></div>`; }).join('');
        form.querySelector('[data-preview]').innerHTML = sample;
      };
      form.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', preview));
      preview();
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-apply]').onclick = () => {
        const t = form.querySelector('[name=type]').value;
        const v = parseNum(form.querySelector('[name=value]').value);
        if (t !== 'none' && !(v > 0)) { toast('مقدار اجرت را وارد کنید', 'error'); return; }
        bulkUpdateProducts(list.map((p) => p.id), { making: { type: t, value: v } }, 'تغییر گروهی اجرت');
        api.close();
        toast(`اجرت ${num(list.length)} محصول به «${MAKING_TYPES.find((m) => m.id === t).label}» تغییر کرد و قیمت‌ها به‌روزرسانی شد`);
        done?.();
      };
    },
  });
}

/* ---------- فرم مرحله‌بندی‌شده ---------- */
const STEPS = [['tag', 'مشخصات پایه'], ['scale', 'وزن و عیار'], ['percent', 'قیمت‌گذاری'], ['image', 'تصویر و موجودی']];
let draft = null;
let step = 0;
let editingId = null;

const emptyDraft = (s) => ({ name: '', categoryId: s.categories[0]?.id, code: `ZG-${1001 + s.products.length}`, tags: [], description: '', status: 'active', metal: 'gold', karat: 750, weight: 1, lowStockThreshold: s.settings.lowStockThreshold, warehouse: 'main', pricingMode: 'auto', manualPrice: '', makingType: 'percent', makingValue: 12, profitOverride: false, profitType: 'percent', profitValue: s.settings.defaultProfit, image: '', stock: 0 });

export function productForm(root, params = {}) {
  const s = getState();
  const id = params.id || null;
  if (id !== editingId) {
    editingId = id;
    step = 0;
    if (id) {
      const p = s.products.find((x) => x.id === id);
      if (!p) { root.innerHTML = emptyState({ iconName: 'box', title: 'محصول پیدا نشد', action: '<a href="#/products" class="btn btn-primary">بازگشت</a>' }); return; }
      draft = { name: p.name, categoryId: p.categoryId, code: p.code, tags: [...p.tags], description: p.description, status: p.status, metal: p.metal, karat: p.karat, weight: p.weight, lowStockThreshold: p.lowStockThreshold, warehouse: p.warehouse, pricingMode: p.pricingMode, manualPrice: p.manualPrice || '', makingType: p.making.type, makingValue: p.making.value, profitOverride: !!p.profit, profitType: p.profit?.type || 'percent', profitValue: p.profit?.value ?? s.settings.defaultProfit, image: p.image, stock: p.stock, images: p.images };
    } else draft = emptyDraft(s);
  }
  if (!draft) draft = emptyDraft(s);

  const toProduct = (d) => ({ ...d, metal: d.metal, karat: Number(d.karat), weight: Number(d.weight), making: { type: d.makingType, value: Number(d.makingValue) || 0 }, profit: d.profitOverride ? { type: d.profitType, value: Number(d.profitValue) || 0 } : null, images: d.image ? [d.image] : (d.images || []) });
  const preview = (d) => priceBreakdown(priceOf({ ...emptyDraft(s), ...toProduct(d), name: d.name || 'محصول' }, s));

  root.innerHTML = `
    <div class="mb-5 flex items-center justify-between gap-3">
      <a href="#/products" class="btn btn-ghost btn-sm">${icon('arrow-right', 'w-4 h-4')} فهرست محصولات</a>
      <span class="text-sm font-bold text-ink-500">${id ? 'ویرایش محصول' : 'محصول جدید'}</span>
    </div>
    <ol class="mb-6 grid grid-cols-4 gap-1.5 md:gap-3" aria-label="مراحل">${STEPS.map(([ic, l], i) => `<li><button type="button" data-step="${i}" class="flex w-full items-center gap-2 rounded-xl border px-2 py-2 text-start transition md:px-3 md:py-2.5 ${i === step ? 'border-gold-500 bg-gold-50' : i < step ? 'border-ink-200 bg-white hover:border-ink-300' : 'border-ink-100 bg-white opacity-60'} ${i > step ? 'cursor-not-allowed' : ''}"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i < step ? 'bg-success-500 text-white' : i === step ? 'bg-gold-500 text-ink-950' : 'bg-ink-100 text-ink-500'}">${i < step ? icon('check', 'w-3.5 h-3.5') : num(i + 1)}</span><span class="hidden text-sm font-bold sm:inline">${l}</span></button></li>`).join('')}</ol>
    <form class="grid gap-4 lg:grid-cols-[1.6fr_1fr]" data-form novalidate>
      <div class="card p-5 md:p-6">
        <h2 class="text-lg font-extrabold">${STEPS[step][1]}</h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2" data-step-body>${stepBody(s)}</div>
        <div class="mt-6 flex flex-wrap justify-between gap-2 border-t border-ink-100 pt-4">
          <button type="button" class="btn btn-outline" data-prev ${step === 0 ? 'disabled' : ''}>${icon('chevron-right', 'w-4 h-4')} مرحلهٔ قبل</button>
          ${step < 3 ? `<button type="button" class="btn btn-primary" data-next>مرحلهٔ بعد ${icon('chevron-left', 'w-4 h-4')}</button>` : `<div class="flex gap-2"><button type="button" class="btn btn-outline" data-save-add>${icon('plus', 'w-4 h-4')} ذخیره و محصول جدید</button><button type="button" class="btn btn-primary" data-save>${icon('check', 'w-4 h-4')} ${id ? 'ذخیرهٔ تغییرات' : 'افزودن محصول'}</button></div>`}
        </div>
      </div>
      <aside class="card sticky top-24 self-start p-5">
        <div class="text-xs font-semibold text-ink-500">پیش‌نمایش قیمت</div>
        <div data-preview class="mt-3">${preview(draft)}</div>
        <div class="mt-3 flex items-center gap-1.5 text-2xs text-ink-500">${icon('info', 'w-3.5 h-3.5')} بر اساس نرخ نمایشی فعلی؛ با تغییر نرخ، این قیمت هم به‌روز می‌شود.</div>
      </aside>
    </form>`;

  const form = root.querySelector('[data-form]');
  const bindStep = () => {
    const body = form.querySelector('[data-step-body]');
    const sync = () => { const mv = body.querySelector('[data-making-value]'); if (mv) mv.style.display = draft.makingType === 'none' ? 'none' : ''; };
    sync();
    body.querySelectorAll('input,select,textarea').forEach((el) => {
      el.addEventListener('input', () => {
        if (el.type === 'checkbox') { if (el.name === 'tags') { draft.tags = el.checked ? [...draft.tags, el.value] : draft.tags.filter((t) => t !== el.value); } else if (el.name === 'status') draft.status = el.checked ? 'active' : 'inactive'; else draft[el.name] = el.checked; }
        else if (el.type === 'radio') { if (el.checked) draft[el.name] = el.value; }
        else draft[el.name] = el.value;
        if (['metal', 'pricingMode', 'profitOverride', 'makingType'].includes(el.name)) { body.innerHTML = stepBody(s); bindStep(); } else sync();
        updatePreview();
      });
    });
    mountImagePicker(body);
  };
  const updatePreview = () => { form.querySelector('[data-preview]').innerHTML = preview(draft); };
  bindStep();

  const validate = () => {
    clearFieldErrors(form);
    let ok = true;
    if (step === 0) { if (!draft.name.trim()) { showFieldError(form, 'name', 'نام محصول را وارد کنید'); ok = false; } if (!draft.categoryId) { showFieldError(form, 'categoryId', 'دسته را انتخاب کنید'); ok = false; } }
    if (step === 1) { if (!(Number(draft.weight) > 0)) { showFieldError(form, 'weight', 'وزن را درست وارد کنید'); ok = false; } }
    if (step === 2) { if (draft.pricingMode === 'manual' && !(Number(draft.manualPrice) > 0)) { showFieldError(form, 'manualPrice', 'قیمت مقطوع را وارد کنید'); ok = false; } if (draft.pricingMode === 'auto' && draft.makingType !== 'none' && !(Number(draft.makingValue) >= 0)) { showFieldError(form, 'makingValue', 'مقدار اجرت را وارد کنید'); ok = false; } }
    if (!ok) toast('لطفاً موارد مشخص‌شده را اصلاح کنید', 'error');
    return ok;
  };
  form.querySelector('[data-prev]').addEventListener('click', () => { if (step > 0) { step--; productForm(root, params); } });
  form.querySelector('[data-next]')?.addEventListener('click', () => { if (validate()) { step++; productForm(root, params); } });
  form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.step; if (n <= step) { step = n; productForm(root, params); } }));
  const save = (addAnother) => {
    if (!validate()) return;
    const d = draft;
    const data = { name: d.name.trim(), categoryId: d.categoryId, code: d.code.trim() || undefined, tags: d.tags, description: d.description, status: d.status, metal: d.metal, karat: Number(d.karat), weight: Number(d.weight), lowStockThreshold: Number(d.lowStockThreshold), warehouse: d.warehouse, pricingMode: d.pricingMode, manualPrice: d.pricingMode === 'manual' ? Number(d.manualPrice) : null, making: { type: d.makingType, value: Number(d.makingValue) || 0 }, profit: d.profitOverride ? { type: d.profitType, value: Number(d.profitValue) || 0 } : null, stock: Math.max(0, Math.floor(Number(d.stock) || 0)), images: d.image ? [d.image] : d.images && d.images.length ? d.images : ['assets/img/placeholder.svg'], image: d.image || (d.images && d.images[0]) || 'assets/img/placeholder.svg' };
    if (id) data.id = id;
    saveProduct(data);
    toast(id ? 'تغییرات محصول ذخیره شد و در فروشگاه اعمال شد' : `«${data.name}» به ویترین اضافه شد`);
    if (addAnother && !id) { editingId = null; productForm(root, params); }
    else location.hash = '#/products';
  };
  form.querySelector('[data-save]')?.addEventListener('click', () => save(false));
  form.querySelector('[data-save-add]')?.addEventListener('click', () => save(true));
  form.addEventListener('submit', (e) => e.preventDefault());
}

function stepBody(s) {
  const d = draft;
  if (step === 0) return `
    <div class="sm:col-span-2">${field({ name: 'name', label: 'نام محصول', value: d.name, required: true, placeholder: 'مثلاً انگشتر تک‌نگین یاقوت' })}</div>
    ${field({ name: 'categoryId', label: 'دسته‌بندی', type: 'select', value: d.categoryId, options: s.categories.map((c) => ({ value: c.id, label: c.name })) })}
    ${field({ name: 'code', label: 'کد محصول', value: d.code, hint: 'برای جستجو و صورتحساب استفاده می‌شود' })}
    <div class="field sm:col-span-2"><label class="label">برچسب‌ها</label><div class="flex flex-wrap gap-2">${Object.entries(s.tagLabels).map(([k, l]) => `<label class="chip cursor-pointer has-[:checked]:!border-ink-900 has-[:checked]:!bg-ink-900 has-[:checked]:!text-ivory-50"><input type="checkbox" name="tags" value="${k}" class="sr-only" ${d.tags.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div><div class="hint">«بدون اجرت» و «سبک و اقتصادی» به‌صورت خودکار از نوع اجرت و وزن محاسبه می‌شوند.</div></div>
    <div class="sm:col-span-2">${field({ name: 'description', label: 'توضیحات', type: 'textarea', value: d.description, rows: 3 })}</div>
    <div class="sm:col-span-2 flex items-center gap-3"><label class="switch"><input type="checkbox" name="status" ${d.status === 'active' ? 'checked' : ''}><span></span></label><span class="text-sm font-medium text-ink-700">نمایش در فروشگاه (ویترین)</span></div>`;
  if (step === 1) {
    const karats = d.metal === 'silver' ? [['925', 'نقره ۹۲۵'], ['999', 'نقره ۹۹۹']] : [['750', 'طلای ۱۸ عیار (۷۵۰)'], ['875', 'طلای ۲۱ عیار (۸۷۵)'], ['999', 'طلای ۲۴ عیار (۹۹۹)']];
    if (!karats.some(([v]) => String(v) === String(d.karat))) d.karat = Number(karats[0][0]);
    return `
      <div class="field sm:col-span-2"><label class="label">جنس فلز</label><div class="grid grid-cols-2 gap-2">${[['gold', 'gem', 'طلا'], ['silver', 'sparkle', 'نقره']].map(([v, ic, l]) => `<label class="flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold has-[:checked]:border-ink-900 has-[:checked]:bg-ink-50"><input type="radio" name="metal" value="${v}" class="accent-ink-900" ${d.metal === v ? 'checked' : ''}>${icon(ic, 'w-5 h-5 text-gold-600')}${l}</label>`).join('')}</div></div>
      ${field({ name: 'karat', label: 'عیار', type: 'select', value: d.karat, options: karats.map(([v, l]) => ({ value: v, label: l })) })}
      ${field({ name: 'weight', label: 'وزن (گرم)', type: 'number', value: d.weight, required: true, min: 0.01, step: 0.01 })}
      ${field({ name: 'lowStockThreshold', label: 'آستانهٔ هشدار کم‌موجودی', type: 'number', value: d.lowStockThreshold, min: 0, hint: `پیش‌فرض فروشگاه: ${num(s.settings.lowStockThreshold)} عدد` })}
      ${field({ name: 'warehouse', label: 'محل نگهداری', type: 'select', value: d.warehouse, options: Object.entries(s.warehouses).map(([v, l]) => ({ value: v, label: l })) })}
      <div class="sm:col-span-2 rounded-xl bg-ivory-100/70 px-4 py-3 text-xs leading-6 text-ink-600">وزن معادل ۷۵۰: <b class="tabular">${d.metal === 'silver' ? '—' : weight(Number(d.weight) * (Number(d.karat) / 750))}</b> — مبنای محاسبهٔ ارزش طلای خام.</div>`;
  }
  if (step === 2) return `
    <div class="field sm:col-span-2"><label class="label">روش قیمت‌گذاری</label><div class="grid grid-cols-2 gap-2">${[['auto', 'calculator', 'فرمولی (بر اساس نرخ روز)'], ['manual', 'banknote', 'قیمت مقطوع (دستی)']].map(([v, ic, l]) => `<label class="flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold has-[:checked]:border-ink-900 has-[:checked]:bg-ink-50"><input type="radio" name="pricingMode" value="${v}" class="accent-ink-900" ${d.pricingMode === v ? 'checked' : ''}>${icon(ic, 'w-5 h-5 text-gold-600')}${l}</label>`).join('')}</div></div>
    ${d.pricingMode === 'manual' ? `<div class="sm:col-span-2">${field({ name: 'manualPrice', label: 'قیمت مقطوع (تومان)', type: 'number', value: d.manualPrice, min: 0, hint: 'با تغییر نرخ بازار، این قیمت تغییر نمی‌کند' })}</div>` : `
      ${field({ name: 'makingType', label: 'نوع اجرت ساخت', type: 'select', value: d.makingType, options: MAKING_TYPES.map((m) => ({ value: m.id, label: m.label })) })}
      <div data-making-value>${field({ name: 'makingValue', label: 'مقدار اجرت', type: 'number', value: d.makingValue, min: 0, step: 0.5, hint: { percent: 'درصدی از ارزش طلای خام', perGram: 'تومان برای هر گرم', fixed: 'مبلغ ثابت به تومان', none: 'این محصول بدون اجرت است' }[d.makingType] })}</div>
      <div class="field sm:col-span-2"><label class="flex items-center gap-3 text-sm font-medium text-ink-700"><input type="checkbox" name="profitOverride" class="h-4 w-4 accent-ink-900" ${d.profitOverride ? 'checked' : ''}>سود ویژه برای این محصول (پیش‌فرض فروشگاه: ${percent(s.settings.defaultProfit)})</label></div>
      ${d.profitOverride ? `${field({ name: 'profitType', label: 'نوع سود', type: 'select', value: d.profitType, options: [{ value: 'percent', label: 'درصدی از (طلای خام + اجرت)' }, { value: 'fixed', label: 'مبلغ ثابت (تومان)' }] })}${field({ name: 'profitValue', label: 'مقدار سود', type: 'number', value: d.profitValue, min: 0, step: 0.5 })}` : ''}
    `}`;
  return `
    <div class="sm:col-span-2">${imagePicker('image', d.image)}</div>
    ${field({ name: 'stock', label: 'تعداد موجودی در انبار', type: 'number', value: d.stock, min: 0, hint: 'موجودی رزروشده به‌صورت خودکار از سفارش‌های رزروشده محاسبه می‌شود' })}
    <div class="sm:col-span-2 rounded-xl bg-ivory-100/70 p-4 text-sm"><div class="mb-2 text-xs font-bold text-ink-500">خلاصه</div><dl class="grid grid-cols-2 gap-x-4 gap-y-1.5">${[['نام', d.name || '—'], ['دسته', category(d.categoryId, s)?.name || '—'], ['وزن', weight(Number(d.weight))], ['عیار', karatName(Number(d.karat), d.metal)], ['اجرت', d.pricingMode === 'manual' ? 'قیمت مقطوع' : MAKING_TYPES.find((m) => m.id === d.makingType)?.label], ['موجودی', `${num(Math.floor(Number(d.stock) || 0))} عدد`]].map(([k, v]) => `<dt class="text-ink-500">${k}</dt><dd class="font-semibold">${v}</dd>`).join('')}</dl></div>`;
}
