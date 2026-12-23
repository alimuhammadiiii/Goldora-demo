/* بنرها و جشنواره‌ها: بنرهای صفحهٔ اصلی فروشگاه و کالکشن‌های مناسبتی (کمپین) */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, confirmDialog, openModal, field, formValues, imagePicker, mountImagePicker, jalaliSelects, mountJalali, readJalali, fmtJalaliStr, badge, emptyState, clearFieldErrors, showFieldError, toggleSwitch } from '../core/ui.js';
import { saveBanner, deleteBanner, toggleBanner, saveCollection, deleteCollection } from '../core/operations.js';
import { collectionStatus, COLLECTION_STATUS, category } from '../core/selectors.js';
import { num } from '../core/format.js';
import { escapeHtml } from '../core/utils.js';

const ui = { tab: 'banners', colQ: '' };

export function banners(root, params = {}) {
  if (params.tab) ui.tab = params.tab;
  const s = getState();
  root.innerHTML = `
    <div class="no-scrollbar mb-4 flex gap-2 overflow-x-auto">${[['banners', 'بنرهای صفحهٔ اصلی', 'image'], ['collections', 'کالکشن‌ها و جشنواره‌ها', 'gift']].map(([k, l, ic]) => `<button class="chip !min-h-[44px] ${ui.tab === k ? 'chip-active' : ''}" data-tab="${k}">${icon(ic, 'w-4 h-4')}${l}</button>`).join('')}</div>
    ${ui.tab === 'banners' ? bannersHtml(s) : collectionsHtml(s)}`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.tab; banners(root, params); }));
  if (ui.tab === 'banners') {
    root.querySelector('[data-add-banner]').addEventListener('click', () => bannerModal(s, null, () => banners(root, params)));
    root.querySelectorAll('[data-edit-banner]').forEach((b) => b.addEventListener('click', () => bannerModal(s, s.banners.find((x) => x.id === b.dataset.editBanner), () => banners(root, params))));
    root.querySelectorAll('[data-toggle-banner]').forEach((t) => t.addEventListener('change', () => { toggleBanner(t.dataset.toggleBanner); toast(t.checked ? 'بنر در فروشگاه فعال شد' : 'بنر از فروشگاه برداشته شد'); }));
    root.querySelectorAll('[data-del-banner]').forEach((b) => b.addEventListener('click', async () => { if (await confirmDialog({ title: 'حذف بنر', message: 'بنر از چرخهٔ صفحهٔ اصلی حذف می‌شود.', danger: true, confirmText: 'حذف کن' })) { deleteBanner(b.dataset.delBanner); toast('بنر حذف شد'); } }));
    root.querySelectorAll('[data-order-banner]').forEach((b) => b.addEventListener('click', () => {
      const sorted = [...s.banners].sort((a, z) => a.order - z.order);
      const i = sorted.findIndex((x) => x.id === b.dataset.orderBanner);
      const j = i + (b.dataset.dir === 'up' ? -1 : 1);
      if (j < 0 || j >= sorted.length) return;
      [sorted[i].order, sorted[j].order] = [sorted[j].order, sorted[i].order];
      sorted.forEach((x, k) => { x.order = k + 1; });
      banners(root, params);
      toast('ترتیب نمایش بنرها تغییر کرد');
    }));
  } else {
    root.querySelector('[data-add-col]').addEventListener('click', () => collectionModal(s, null, () => banners(root, params), true));
    root.querySelectorAll('[data-edit-col]').forEach((b) => b.addEventListener('click', () => collectionModal(s, s.collections.find((x) => x.id === b.dataset.editCol), () => banners(root, params), false)));
    root.querySelectorAll('[data-toggle-col]').forEach((t) => t.addEventListener('change', () => { const c = s.collections.find((x) => x.id === t.dataset.toggleCol); c.active = t.checked; toast(t.checked ? 'کالکشن فعال شد' : 'کالکشن غیرفعال شد'); }));
    root.querySelectorAll('[data-del-col]').forEach((b) => b.addEventListener('click', async () => { if (await confirmDialog({ title: 'حذف کالکشن', message: 'کالکشن و بنر وابستهٔ آن حذف می‌شوند. محصولات باقی می‌مانند.', danger: true, confirmText: 'حذف کن' })) { deleteCollection(b.dataset.delCol); toast('کالکشن حذف شد'); } }));
    const q = root.querySelector('[data-colq]');
    if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.colQ = q.value.trim(); banners(root, params); }, 200); }); }
  }
}

function bannersHtml(s) {
  const list = [...s.banners].sort((a, b) => a.order - b.order);
  return `<div class="mb-3 flex flex-wrap items-center justify-between gap-2"><div class="text-sm text-ink-500">${num(list.length)} بنر · ترتیب نمایش در اسلایدر صفحهٔ اصلی فروشگاه</div><button class="btn btn-primary" data-add-banner>${icon('plus', 'w-4 h-4')} افزودن بنر</button></div>
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">${list.map((b) => { const st = collectionStatus(b); const col = s.collections.find((c) => c.id === b.collectionId); return `<div class="card overflow-hidden">
      <div class="relative aspect-[16/8] bg-ivory-100"><img src="${b.image}" alt="${b.title}" class="h-full w-full object-cover" onerror="this.src='assets/img/placeholder.svg'"><div class="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-transparent"></div><div class="absolute inset-x-0 bottom-0 p-4 text-ivory-50"><div class="text-xs text-gold-200">ترتیب ${num(b.order)} · ${b.linkType === 'collection' ? `کالکشن: ${col?.title || '—'}` : b.linkType === 'catalog' ? 'فهرست محصولات' : b.linkType === 'product' ? 'صفحهٔ محصول' : 'لینک دلخواه'}</div><div class="mt-1 text-base font-extrabold">${b.title}</div><div class="text-xs text-ivory-50/80 line-clamp-1">${b.subtitle || ''}</div></div><span class="absolute top-3 start-3">${badge(COLLECTION_STATUS[st].label, COLLECTION_STATUS[st].tone)}</span></div>
      <div class="p-4"><dl class="grid grid-cols-2 gap-1 text-xs"><dt class="text-ink-500">شروع</dt><dd class="font-semibold">${fmtJalaliStr(b.start)}</dd><dt class="text-ink-500">پایان</dt><dd class="font-semibold">${b.end ? fmtJalaliStr(b.end) : 'بدون پایان'}</dd><dt class="text-ink-500">دکمه</dt><dd class="font-semibold">${b.cta || '—'}</dd></dl>
        <div class="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3"><label class="flex items-center gap-2 text-xs font-semibold text-ink-600">${toggleSwitch('active', b.active)} نمایش در فروشگاه</label><div class="flex items-center gap-0.5"><button class="btn btn-ghost btn-icon btn-sm" data-order-banner="${b.id}" data-dir="up" aria-label="بالا">${icon('chevron-up')}</button><button class="btn btn-ghost btn-icon btn-sm" data-order-banner="${b.id}" data-dir="down" aria-label="پایین">${icon('chevron-down')}</button><a href="index.html#/" target="_blank" rel="noopener" class="btn btn-ghost btn-icon btn-sm" title="دیدن در فروشگاه">${icon('external')}</a><button class="btn btn-outline btn-sm" data-edit-banner="${b.id}">ویرایش</button><button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-del-banner="${b.id}" aria-label="حذف">${icon('trash')}</button></div></div></div></div>`; }).join('') || emptyState({ iconName: 'image', title: 'بنری تعریف نشده', action: '<button class="btn btn-primary" data-add-banner>افزودن بنر</button>' })}</div>`;
}

function collectionsHtml(s) {
  const list = s.collections.filter((c) => !ui.colQ || c.title.includes(ui.colQ)).sort((a, b) => a.order - b.order);
  return `<div class="mb-3 flex flex-wrap items-center justify-between gap-2"><div class="relative"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-colq class="input !min-h-[40px] w-56 ps-9" placeholder="جستجوی کالکشن…" value="${ui.colQ}"></div><button class="btn btn-primary" data-add-col>${icon('gift', 'w-4 h-4')} ساخت کمپین مناسبتی</button></div>
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">${list.map((c) => { const st = collectionStatus(c); const n = c.productIds.filter((id) => s.products.some((p) => p.id === id)).length; return `<div class="card overflow-hidden"><div class="relative aspect-[16/9] bg-ivory-100"><img src="${c.image}" alt="${c.title}" class="h-full w-full object-cover" onerror="this.src='assets/img/placeholder.svg'"><div class="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-transparent"></div><div class="absolute inset-x-0 bottom-0 p-4 text-ivory-50"><div class="text-xs text-gold-200">${n ? num(n) + ' محصول' : ''} · ${c.start ? fmtJalaliStr(c.start) : 'بدون تاریخ'} ${c.end ? 'تا ' + fmtJalaliStr(c.end) : ''}</div><div class="text-base font-extrabold">${c.title}</div><div class="text-xs text-ivory-50/80 line-clamp-1">${c.subtitle || ''}</div></div><span class="absolute top-3 start-3">${badge(COLLECTION_STATUS[st].label, COLLECTION_STATUS[st].tone)}</span></div>
      <div class="p-4"><p class="line-clamp-2 text-xs leading-6 text-ink-500">${c.description || ''}</p><div class="mt-2 flex flex-wrap gap-1">${c.productIds.slice(0, 4).map((id) => badge(s.products.find((p) => p.id === id)?.name || id, 'gray')).join('')}${c.productIds.length > 4 ? badge(`+${num(c.productIds.length - 4)}`, 'gray') : ''}</div>
        <div class="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3"><label class="flex items-center gap-2 text-xs font-semibold text-ink-600">${toggleSwitch('active', c.active, '', `data-toggle-col="${c.id}"`)} فعال</label><div class="flex gap-1"><a href="index.html#/collection/${c.slug}" target="_blank" rel="noopener" class="btn btn-ghost btn-icon btn-sm" title="دیدن در فروشگاه">${icon('external')}</a><button class="btn btn-outline btn-sm" data-edit-col="${c.id}">ویرایش</button><button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-del-col="${c.id}" aria-label="حذف">${icon('trash')}</button></div></div></div></div>`; }).join('') || emptyState({ iconName: 'gift', title: 'کالکشنی پیدا نشد', action: '<button class="btn btn-primary" data-add-col>ساخت کمپین</button>' })}</div>`;
}

function bannerModal(s, b, done) {
  openModal({
    title: b ? 'ویرایش بنر' : 'افزودن بنر', subtitle: 'بنر در اسلایدر صفحهٔ اصلی فروشگاه نمایش داده می‌شود', size: 'lg',
    body: `<form data-banner class="grid gap-4 sm:grid-cols-2">
      <div class="sm:col-span-2">${imagePicker('image', b?.image || '')}</div>
      ${field({ name: 'title', label: 'عنوان', value: b?.title || '', required: true })}${field({ name: 'subtitle', label: 'زیرعنوان', value: b?.subtitle || '' })}
      ${field({ name: 'cta', label: 'متن دکمه', value: b?.cta || 'مشاهدهٔ کالکشن' })}${field({ name: 'linkType', label: 'لینک مقصد', type: 'select', value: b?.linkType || 'collection', options: [{ value: 'collection', label: 'کالکشن محصولات' }, { value: 'catalog', label: 'فهرست محصولات (فیلتر)' }, { value: 'product', label: 'صفحهٔ یک محصول' }, { value: 'url', label: 'لینک دلخواه' }] })}
      <div data-link-collection>${field({ name: 'collectionId', label: 'کالکشن', type: 'select', value: b?.collectionId || s.collections[0]?.id, options: s.collections.map((c) => ({ value: c.id, label: c.title })) })}</div>
      <div data-link-query>${field({ name: 'query', label: 'فیلتر فهرست', type: 'select', value: b?.query || 'cat=noMaking', options: [['cat=noMaking', 'بدون اجرت'], ['cat=silver', 'نقره'], ['cat=light', 'سبک و اقتصادی'], ['cat=featured', 'پیشنهاد ویژه'], ['sort=new', 'جدیدترین‌ها'], ['sort=best', 'پرفروش‌ترین‌ها'], ...s.categories.map((c) => [`cat=${c.id}`, c.name])].map(([v, l]) => ({ value: v, label: l })) })}</div>
      <div data-link-product>${field({ name: 'productId', label: 'محصول', type: 'select', value: b?.productId || s.products[0]?.id, options: s.products.filter((p) => p.status === 'active').map((p) => ({ value: p.id, label: p.name })) })}</div>
      <div data-link-url>${field({ name: 'url', label: 'لینک', value: b?.url || '', placeholder: '#/products' })}</div>
      <div data-jalali-wrap>${jalaliSelects('start', b?.start, { label: 'تاریخ شروع', hint: 'خالی یعنی بدون تاریخ شروع' })}</div><div data-jalali-wrap>${jalaliSelects('end', b?.end, { label: 'تاریخ پایان', hint: 'خالی یعنی بدون پایان' })}</div>
      ${field({ name: 'order', label: 'ترتیب نمایش', type: 'number', value: b?.order || s.banners.length + 1, min: 1 })}<div class="field"><label class="label">وضعیت</label>${toggleSwitch('active', b ? b.active : true, 'نمایش در فروشگاه')}</div>
    </form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ذخیرهٔ بنر</button>`,
    onMount(api) {
      const form = api.root.querySelector('[data-banner]');
      mountImagePicker(api.body);
      mountJalali(api.body);
      const sync = () => { const t = form.linkType.value; form.querySelector('[data-link-collection]').style.display = t === 'collection' ? '' : 'none'; form.querySelector('[data-link-query]').style.display = t === 'catalog' ? '' : 'none'; form.querySelector('[data-link-product]').style.display = t === 'product' ? '' : 'none'; form.querySelector('[data-link-url]').style.display = t === 'url' ? '' : 'none'; };
      form.linkType.addEventListener('change', sync); sync();
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        clearFieldErrors(form);
        const v = formValues(form);
        if (!v.title.trim()) { showFieldError(form, 'title', 'عنوان بنر را وارد کنید'); return; }
        if (!v.image) { showFieldError(form, 'image', 'تصویر بنر را انتخاب کنید'); return; }
        const data = { id: b?.id, title: v.title.trim(), subtitle: v.subtitle, cta: v.cta, image: v.image, linkType: v.linkType, collectionId: v.linkType === 'collection' ? v.collectionId : null, query: v.linkType === 'catalog' ? v.query : null, productId: v.linkType === 'product' ? v.productId : null, url: v.linkType === 'url' ? v.url : null, start: readJalali(api.body, 'start'), end: readJalali(api.body, 'end'), order: Number(v.order) || 1, active: v.active === 'on' };
        saveBanner(data);
        api.close();
        toast(b ? 'بنر به‌روزرسانی شد و در فروشگاه اعمال شد' : 'بنر ساخته شد و در صفحهٔ اصلی فروشگاه نمایش داده می‌شود');
        done?.();
      };
    },
  });
}

function collectionModal(s, c, done, withBannerDefault) {
  openModal({
    title: c ? 'ویرایش کالکشن' : 'ساخت کمپین مناسبتی', subtitle: 'کالکشن صفحهٔ اختصاصی در فروشگاه دارد و می‌تواند یک بنر هم داشته باشد', size: 'xl',
    body: `<form data-col class="grid gap-4 sm:grid-cols-2">
      <div class="sm:col-span-2">${imagePicker('image', c?.image || '')}</div>
      ${field({ name: 'title', label: 'عنوان کالکشن', value: c?.title || '', required: true, placeholder: 'مثلاً کالکشن شب یلدا' })}${field({ name: 'subtitle', label: 'زیرعنوان', value: c?.subtitle || '' })}
      <div class="sm:col-span-2">${field({ name: 'description', label: 'توضیحات', type: 'textarea', rows: 2, value: c?.description || '' })}</div>
      <div>${jalaliSelects('start', c?.start, { label: 'تاریخ شروع نمایش' })}</div><div>${jalaliSelects('end', c?.end, { label: 'تاریخ پایان نمایش' })}</div>
      <div class="field"><label class="label">وضعیت</label>${toggleSwitch('active', c ? c.active : true, 'فعال در فروشگاه')}</div>
      ${c ? '' : `<label class="flex items-start gap-3 rounded-xl bg-gold-50 p-3 text-sm"><input type="checkbox" name="withBanner" class="mt-1 accent-ink-900" ${withBannerDefault ? 'checked' : ''}><span><b>ساخت بنر برای این کالکشن</b><div class="text-xs text-ink-500">بنر به‌صورت خودکار به این کالکشن وصل و در اسلایدر صفحهٔ اصلی فعال می‌شود.</div></span></label>`}
      <div class="sm:col-span-2"><div class="label">محصولات این کالکشن (${num(c?.productIds.length || 0)} انتخاب‌شده)</div>
        <div class="relative mb-2"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-pq class="input !min-h-[38px] ps-9" placeholder="جستجوی محصول…"></div>
        <div class="grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-ink-100 p-2 scrollbar-thin sm:grid-cols-3">${s.products.filter((p) => p.status === 'active').map((p) => `<label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-ivory-50 has-[:checked]:bg-gold-50 has-[:checked]:ring-1 has-[:checked]:ring-gold-300" data-pitem data-name="${escapeHtml(p.name)}"><input type="checkbox" name="productIds" value="${p.id}" class="h-4 w-4 accent-ink-900" ${c?.productIds.includes(p.id) ? 'checked' : ''}><img src="${p.image}" class="h-8 w-8 rounded-md object-cover"><span class="truncate">${p.name}</span></label>`).join('')}</div></div>
    </form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>${c ? 'ذخیرهٔ تغییرات' : 'ساخت کالکشن'}</button>`,
    onMount(api) {
      const form = api.root.querySelector('[data-col]');
      mountImagePicker(api.body);
      mountJalali(api.body);
      const pq = api.body.querySelector('[data-pq]');
      pq.addEventListener('input', () => { const q = pq.value.trim(); api.body.querySelectorAll('[data-pitem]').forEach((el) => { el.style.display = !q || el.dataset.name.includes(q) ? '' : 'none'; }); });
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        clearFieldErrors(form);
        const v = formValues(form);
        if (!v.title.trim()) { showFieldError(form, 'title', 'عنوان را وارد کنید'); return; }
        if (!v.image) { showFieldError(form, 'image', 'تصویر کالکشن را انتخاب کنید'); return; }
        const ids = [...form.querySelectorAll('input[name=productIds]:checked')].map((i) => i.value);
        saveCollection({ id: c?.id, title: v.title.trim(), subtitle: v.subtitle, description: v.description, image: v.image, start: readJalali(api.body, 'start'), end: readJalali(api.body, 'end'), active: v.active === 'on', productIds: ids }, { withBanner: !c && v.withBanner === 'on' });
        api.close();
        toast(c ? 'کالکشن به‌روزرسانی شد' : 'کمپین مناسبتی ساخته شد؛ کالکشن و بنر آن در فروشگاه فعال شدند', 'success', { duration: 4500 });
        done?.();
      };
    },
  });
}
