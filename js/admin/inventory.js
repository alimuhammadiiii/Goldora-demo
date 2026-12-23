/* انبار و موجودی طلا: وزن، معادل ۷۵۰، رزرو/قابل فروش، حرکات، مغایرت و تفکیک انبار */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, openModal, openDrawer, field, formValues, stockBadge, emptyState, badge, clearFieldErrors, showFieldError } from '../core/ui.js';
import { priceOf, stockState, availableOf, reservedOf, soldOf, category, inventoryByCategory, inventoryByKarat, ledgerBalance, discrepancies, isInStock, MOVEMENT_TYPES, product } from '../core/selectors.js';
import { addMovement, directSale } from '../core/operations.js';
import { equivalentWeight } from '../pricing/engine.js';
import { num, toman, tomanCompact, weight, karatName, fmtDateTime } from '../core/format.js';
import { sum } from '../core/utils.js';
import { barChart, donut, PALETTE } from '../core/charts.js';

const ui = { tab: 'overview', wh: 'all', q: '', type: 'all' };

export function inventory(root, params = {}) {
  if (params.tab) ui.tab = params.tab;
  if (ui.tab === 'low') { ui.tab = 'overview'; ui.filterLow = true; } else ui.filterLow = false;
  const s = getState();
  const active = s.products.filter((p) => p.status === 'active');
  const wares = Object.entries(s.warehouses);
  const list = active.filter((p) => (ui.wh === 'all' || p.warehouse === ui.wh) && (!ui.q || p.name.includes(ui.q))).filter((p) => !ui.filterLow || ['low', 'out', 'held'].includes(stockState(p, s)));
  const kpi = {
    units: sum(active, (p) => p.stock), weight: sum(active, (p) => p.stock * p.weight), eq: sum(active, (p) => p.stock * equivalentWeight(p)),
    reserved: sum(active, (p) => reservedOf(p, s)), available: sum(active, (p) => availableOf(p, s)), value: sum(active.filter((p) => isInStock(p, s)), (p) => availableOf(p, s) * priceOf(p, s).total), sold: sum(active, (p) => soldOf(p, s)),
  };
  const tabs = [['overview', 'نمای کلی'], ['groups', 'گروه‌ها و عیار'], ['movements', 'حرکات انبار'], ['discrepancy', 'گزارش مغایرت', discrepancies(s).length]];
  const discCount = discrepancies(s).length;

  root.innerHTML = `
    <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      ${[['تعداد موجودی', num(kpi.units), 'عدد', 'box'], ['وزن کل', num(kpi.weight, 0), 'گرم', 'scale'], ['وزن معادل ۷۵۰', num(kpi.eq, 0), 'گرم', 'gem'], ['رزروشده', num(kpi.reserved), 'عدد', 'lock'], ['قابل فروش', num(kpi.available), 'عدد', 'check-circle'], ['ارزش تقریبی', tomanCompact(kpi.value), 'قابل فروش', 'banknote']].map(([l, v, u, ic]) => `<div class="card p-4"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">${l}</span>${icon(ic, 'w-4 h-4 text-gold-600')}</div><div class="mt-1.5 text-lg font-extrabold tabular xl:text-xl">${v}</div><div class="text-2xs text-ink-500">${u}</div></div>`).join('')}
    </div>
    <div class="sticky top-16 z-20 -mx-4 mt-4 border-b border-ink-100 bg-ivory-50/95 px-4 backdrop-blur md:top-[68px] md:mx-0 md:rounded-2xl md:border md:px-2">
      <div class="no-scrollbar flex gap-1 overflow-x-auto py-2">${tabs.map(([k, l, n]) => `<button class="tab ${ui.tab === k ? 'tab-active' : ''}" data-tab="${k}">${l}${n ? `<span class="ms-1.5 rounded-full bg-danger-500 px-1.5 text-[11px] text-white ${ui.tab === k ? '' : ''}">${num(n)}</span>` : ''}</button>`).join('')}</div>
    </div>
    <div class="mt-4">${({ overview: overview, groups: groups, movements: movements, discrepancy: discrepancy })[ui.tab](s, list, active, wares, kpi)}</div>`;

  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.tab; ui.filterLow = false; inventory(root, params); }));
  root.querySelector('[data-move-btn]')?.addEventListener('click', () => movementModal(s, () => inventory(root, params)));
  root.querySelector('[data-sale-btn]')?.addEventListener('click', () => saleModal(s, () => inventory(root, params)));
  root.querySelectorAll('[data-product]').forEach((r) => r.addEventListener('click', () => productDrawer(s, r.dataset.product)));
  const q = root.querySelector('[data-inv-q]');
  if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.q = q.value.trim(); inventory(root, params); }, 220); }); }
  root.querySelector('[data-inv-wh]')?.addEventListener('change', (e) => { ui.wh = e.target.value; inventory(root, params); });
  root.querySelectorAll('[data-mtype]').forEach((b) => b.addEventListener('click', () => { ui.type = b.dataset.mtype; inventory(root, params); }));
  root.querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', () => movementModal(s, () => inventory(root, params), b.dataset.fix, 'adjust')));
}

function overview(s, list, active, wares, kpi) {
  return `
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <div class="relative"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-inv-q class="input !min-h-[40px] w-52 ps-9" placeholder="جستجوی محصول…" value="${ui.q}"></div>
      <select data-inv-wh class="select !min-h-[40px] w-auto"><option value="all">همهٔ انبارها</option>${wares.map(([v, l]) => `<option value="${v}" ${ui.wh === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="flex-1"></div>
      <button class="btn btn-outline" data-move-btn>${icon('swap', 'w-4 h-4')} ثبت حرکت انبار</button>
      <button class="btn btn-primary" data-sale-btn>${icon('banknote', 'w-4 h-4')} ثبت فروش حضوری</button>
    </div>
    ${ui.filterLow ? `<div class="mb-3 flex items-center gap-2 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">${icon('alert', 'w-4 h-4')} فیلتر فعال: فقط محصولات کم‌موجودی، ناموجود یا کاملاً رزروشده.</div>` : ''}
    <div class="card hidden overflow-hidden md:block"><div class="overflow-x-auto"><table class="tbl min-w-[1000px]"><thead><tr><th>محصول</th><th>عیار</th><th>انبار</th><th class="text-end">تعداد</th><th class="text-end">وزن کل</th><th class="text-end">معادل ۷۵۰</th><th class="text-end">رزرو</th><th class="text-end">قابل فروش</th><th class="text-end">ارزش قابل فروش</th><th>وضعیت</th></tr></thead>
      <tbody>${list.map((p) => `<tr class="cursor-pointer hover:bg-ivory-50" data-product="${p.id}"><td><div class="flex items-center gap-3"><img src="${p.image}" class="h-10 w-10 rounded-lg object-cover" onerror="this.src='assets/img/placeholder.svg'"><div><div class="font-bold">${p.name}</div><div class="text-xs text-ink-500">${category(p.categoryId, s)?.name} · فروش کل ${num(soldOf(p, s))}</div></div></div></td><td class="whitespace-nowrap text-sm">${karatName(p.karat, p.metal)}</td><td class="text-sm">${s.warehouses[p.warehouse] || '—'}</td><td class="text-end font-bold tabular">${num(p.stock)}</td><td class="text-end tabular">${weight(p.stock * p.weight)}</td><td class="text-end tabular">${p.metal === 'silver' ? '—' : weight(p.stock * equivalentWeight(p))}</td><td class="text-end tabular">${num(reservedOf(p, s))}</td><td class="text-end font-bold tabular">${num(availableOf(p, s))}</td><td class="text-end tabular">${tomanCompact(isInStock(p, s) ? availableOf(p, s) * priceOf(p, s).total : 0)}</td><td>${stockBadge(stockState(p, s))}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid gap-3 md:hidden">${list.map((p) => `<div class="card cursor-pointer p-4" data-product="${p.id}"><div class="flex gap-3"><img src="${p.image}" class="h-14 w-14 rounded-xl object-cover"><div class="min-w-0 flex-1"><div class="truncate text-sm font-bold">${p.name}</div><div class="text-xs text-ink-500">${karatName(p.karat, p.metal)} · ${weight(p.weight)} · ${s.warehouses[p.warehouse]}</div><div class="mt-1">${stockBadge(stockState(p, s))}</div></div></div><div class="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-ivory-50 py-2 text-center text-xs"><div><div class="font-extrabold tabular">${num(p.stock)}</div><div class="text-ink-500">تعداد</div></div><div><div class="font-extrabold tabular">${weight(p.stock * p.weight)}</div><div class="text-ink-500">وزن</div></div><div><div class="font-extrabold tabular">${num(reservedOf(p, s))}</div><div class="text-ink-500">رزرو</div></div><div><div class="font-extrabold tabular">${num(availableOf(p, s))}</div><div class="text-ink-500">قابل فروش</div></div></div></div>`).join('')}</div>
    ${!list.length ? emptyState({ iconName: 'archive', title: 'محصولی در این فهرست نیست' }) : ''}`;
}

function groups(s) {
  const byCat = inventoryByCategory(s);
  const byK = inventoryByKarat(s);
  const maxV = Math.max(1, ...byCat.map((x) => x.value));
  return `<div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
    <div class="card"><div class="border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">موجودی بر اساس گروه محصولات</h2></div><div class="overflow-x-auto"><table class="tbl min-w-[640px]"><thead><tr><th>دسته</th><th class="text-end">محصول</th><th class="text-end">تعداد</th><th class="text-end">وزن</th><th class="text-end">معادل ۷۵۰</th><th class="text-end">ارزش</th><th>سهم ارزش</th></tr></thead><tbody>${byCat.map((x) => `<tr><td class="font-bold">${x.category.name}</td><td class="text-end tabular">${num(x.count)}</td><td class="text-end tabular">${num(x.available)} / ${num(x.stock)}</td><td class="text-end tabular">${weight(x.weight)}</td><td class="text-end tabular">${weight(x.eqWeight)}</td><td class="text-end font-bold tabular">${toman(x.value)}</td><td class="min-w-[140px]"><div class="h-2 rounded-full bg-ink-100"><div class="h-full rounded-full bg-gold-500" style="width:${(x.value / maxV) * 100}%"></div></div></td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><div class="border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">موجودی بر اساس عیار</h2></div><div class="p-5"><div class="flex justify-center">${donut(byK.map((x, i) => ({ label: `${karatName(x.karat, x.metal)}`, value: x.weight, color: PALETTE[i % PALETTE.length] })), { centerLabel: 'وزن کل (گرم)', centerValue: num(sum(byK, (x) => x.weight), 0) })}</div><ul class="mt-4 divide-y divide-ink-100">${byK.map((x, i) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm"><span class="h-3 w-3 shrink-0 rounded-sm" style="background:${PALETTE[i % PALETTE.length]}"></span><span class="font-semibold">${karatName(x.karat, x.metal)}</span><span class="text-xs text-ink-500">${num(x.count)} محصول</span><span class="ms-auto flex flex-wrap items-center gap-x-3"><b class="tabular">${weight(x.weight)}</b><span class="text-xs text-ink-500 tabular">معادل ${weight(x.eqWeight)}</span></span></li>`).join('')}</ul></div></div>
  </div>`;
}

function movements(s, list) {
  const types = Object.entries(MOVEMENT_TYPES);
  const mvs = [...s.movements].sort((a, b) => new Date(b.at) - new Date(a.at)).filter((m) => ui.type === 'all' || m.type === ui.type).slice(0, 80);
  return `<div class="card"><div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">تاریخچهٔ تغییرات موجودی</h2><div class="text-xs text-ink-500">${num(s.movements.length)} حرکت ثبت‌شده · جدیدترین‌ها اول</div></div><div class="flex gap-2 flex-wrap">${[['all', 'همه'], ...types.map(([k, v]) => [k, v.label])].map(([k, l]) => `<button class="chip ${ui.type === k ? 'chip-active' : ''}" data-mtype="${k}">${l}</button>`).join('')}</div></div>
    <div class="overflow-x-auto"><table class="tbl min-w-[760px]"><thead><tr><th>تاریخ</th><th>محصول</th><th>نوع حرکت</th><th class="text-end">تعداد</th><th>توضیح</th><th>ثبت‌کننده</th></tr></thead><tbody>${mvs.map((m) => { const p = product(m.productId, s); const t = MOVEMENT_TYPES[m.type]; const d = m.delta ?? t.sign * m.qty; return `<tr class="cursor-pointer" data-product="${m.productId}"><td class="whitespace-nowrap text-xs text-ink-500">${fmtDateTime(m.at)}</td><td class="font-semibold">${p?.name || '—'}</td><td>${badge(t.label, t.tone)}</td><td class="text-end font-bold tabular ${d > 0 ? 'text-success-600' : d < 0 ? 'text-danger-600' : ''}">${d > 0 ? '+' : ''}${num(d)}</td><td class="max-w-[260px] truncate text-xs text-ink-600">${m.note || ''}${m.resulting != null ? ` → مانده ${num(m.resulting)}` : ''}</td><td class="text-xs text-ink-500">${m.by || '—'} · ${s.warehouses[m.warehouse] || ''}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

function discrepancy(s) {
  const rows = discrepancies(s);
  return `<div class="card"><div class="border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">گزارش مغایرت موجودی</h2><p class="mt-1 text-xs text-ink-500">تفاوت بین موجودی سیستم و ماندهٔ دفتر حرکات انبار (ورود، خرید، فروش، مرجوعی و اصلاح).</p></div>
    ${rows.length ? `<div class="overflow-x-auto"><table class="tbl min-w-[640px]"><thead><tr><th>محصول</th><th class="text-end">موجودی سیستم</th><th class="text-end">ماندهٔ دفتر</th><th class="text-end">مغایرت</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr><td><div class="flex items-center gap-3"><img src="${r.product.image}" class="h-10 w-10 rounded-lg object-cover"><div><div class="font-bold">${r.product.name}</div><div class="text-xs text-ink-500">${karatName(r.product.karat, r.product.metal)} · ${weight(r.product.weight)}</div></div></div></td><td class="text-end font-bold tabular">${num(r.product.stock)}</td><td class="text-end font-bold tabular">${num(r.ledger)}</td><td class="text-end font-bold tabular ${r.diff > 0 ? 'text-success-600' : 'text-danger-600'}">${r.diff > 0 ? '+' : ''}${num(r.diff)} عدد</td><td class="text-end"><button class="btn btn-outline btn-sm" data-fix="${r.product.id}">ثبت شمارش و اصلاح</button></td></tr>`).join('')}</tbody></table></div>` : emptyState({ iconName: 'check-circle', title: 'مغایرتی ثبت نشده', text: 'موجودی سیستم همهٔ محصولات با ماندهٔ دفتر انبار یکسان است.' })}</div>`;
}

function productDrawer(s, id) {
  const p = product(id, s);
  if (!p) return;
  const mvs = s.movements.filter((m) => m.productId === id).sort((a, b) => new Date(b.at) - new Date(a.at));
  openDrawer({
    title: p.name, subtitle: `${category(p.categoryId, s)?.name} · ${weight(p.weight)} · ${karatName(p.karat, p.metal)}`,
    body: `<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">${[['موجودی', num(p.stock)], ['رزروشده', num(reservedOf(p, s))], ['قابل فروش', num(availableOf(p, s))], ['فروخته‌شده', num(soldOf(p, s))]].map(([l, v]) => `<div class="rounded-xl bg-white p-3 text-center shadow-card"><div class="text-lg font-extrabold tabular">${v}</div><div class="text-2xs text-ink-500">${l}</div></div>`).join('')}</div>
      <div class="mt-3 grid grid-cols-2 gap-2 text-xs"><div class="rounded-xl bg-white p-3 shadow-card">وزن کل: <b>${weight(p.stock * p.weight)}</b></div><div class="rounded-xl bg-white p-3 shadow-card">معادل ۷۵۰: <b>${p.metal === 'silver' ? '—' : weight(p.stock * equivalentWeight(p))}</b></div><div class="rounded-xl bg-white p-3 shadow-card">ارزش قابل فروش: <b>${toman(isInStock(p, s) ? availableOf(p, s) * priceOf(p, s).total : 0)}</b></div><div class="rounded-xl bg-white p-3 shadow-card">انبار: <b>${s.warehouses[p.warehouse]}</b> · ${stockBadge(stockState(p, s))}</div></div>
      <div class="mt-4 flex gap-2"><button class="btn btn-outline btn-sm flex-1" data-d-move>${icon('swap', 'w-4 h-4')} ثبت حرکت</button><button class="btn btn-primary btn-sm flex-1" data-d-sale>${icon('banknote', 'w-4 h-4')} فروش حضوری</button></div>
      <h3 class="mb-2 mt-5 text-sm font-extrabold">تاریخچهٔ تغییرات (${num(mvs.length)})</h3>
      <ol class="relative space-y-2 border-s-2 border-ink-100 ps-4">${mvs.map((m) => { const t = MOVEMENT_TYPES[m.type]; const d = m.delta ?? t.sign * m.qty; return `<li class="relative"><span class="absolute -start-[21px] top-2 h-2.5 w-2.5 rounded-full bg-${t.tone}-500 ring-2 ring-ivory-50"></span><div class="rounded-xl bg-white p-3 text-xs shadow-card"><div class="flex items-center justify-between gap-2"><span class="font-bold">${t.label} <span class="${d > 0 ? 'text-success-600' : d < 0 ? 'text-danger-600' : ''}">${d > 0 ? '+' : ''}${num(d)}</span></span><span class="text-ink-500">${fmtDateTime(m.at)}</span></div><div class="mt-1 text-ink-600">${m.note || ''}${m.resulting != null ? ` → مانده ${num(m.resulting)}` : ''}</div><div class="mt-0.5 text-ink-400">${m.by || ''}</div></div></li>`; }).join('')}</ol>`,
    onMount(api) {
      api.root.querySelector('[data-d-move]').onclick = () => movementModal(s, () => inventory(document.getElementById('app'), {}), p.id);
      api.root.querySelector('[data-d-sale]').onclick = () => saleModal(s, () => inventory(document.getElementById('app'), {}), p.id);
    },
  });
}

function productSelect(s, name, value) {
  return `<div class="field"><label class="label" for="f_${name}">محصول</label><select id="f_${name}" name="${name}" class="select">${s.products.filter((p) => p.status === 'active').map((p) => `<option value="${p.id}" ${p.id === value ? 'selected' : ''}>${p.name} — موجودی ${num(p.stock)}</option>`).join('')}</select></div>`;
}

function movementModal(s, done, productId, presetType = 'in') {
  const types = Object.entries(MOVEMENT_TYPES).filter(([k]) => k !== 'sell');
  openModal({
    title: 'ثبت حرکت انبار', subtitle: 'ورود، خروج، خرید، مرجوعی یا اصلاح موجودی', size: 'md',
    body: `<form data-mv class="grid gap-4 sm:grid-cols-2">${productSelect(s, 'productId', productId)}${field({ name: 'type', label: 'نوع حرکت', type: 'select', value: presetType, options: types.map(([k, v]) => ({ value: k, label: v.label })) })}<div data-qty>${field({ name: 'qty', label: 'تعداد', type: 'number', value: 1, min: 1 })}</div>${field({ name: 'note', label: 'توضیح', placeholder: 'مثلاً ورود از کارگاه، شمارش پایان ماه…' })}<div class="sm:col-span-2 rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-600" data-hint></div></form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ثبت حرکت</button>`,
    onMount(api) {
      const form = api.root.querySelector('[data-mv]');
      const sync = () => {
        const t = form.type.value;
        const p = product(form.productId.value, s);
        const isAdj = t === 'adjust';
        form.querySelector('[data-qty]').querySelector('label').textContent = isAdj ? 'موجودی شمارش‌شده' : 'تعداد';
        form.querySelector('[name=qty]').value = isAdj ? p.stock : 1;
        form.querySelector('[data-hint]').innerHTML = `${p.name}: موجودی فعلی <b>${num(p.stock)}</b> · رزروشده ${num(reservedOf(p, s))} · قابل فروش ${num(availableOf(p, s))}${isAdj ? '<br />ماندهٔ دفتر انبار: <b>' + num(ledgerBalance(p.id, s)) + '</b>' : ''}`;
      };
      form.querySelectorAll('select').forEach((el) => el.addEventListener('change', sync));
      sync();
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        clearFieldErrors(form);
        const v = formValues(form);
        const res = v.type === 'adjust' ? addMovement({ productId: v.productId, type: 'adjust', resulting: Number(v.qty), note: v.note }) : addMovement({ productId: v.productId, type: v.type, qty: Number(v.qty), note: v.note });
        if (!res.ok) { showFieldError(form, 'qty', res.message); return; }
        api.close();
        const t = MOVEMENT_TYPES[v.type];
        toast(`${t.label} برای «${product(v.productId, s).name}» ثبت شد (${res.delta > 0 ? '+' : ''}${num(res.delta)} عدد)`);
        done?.();
      };
    },
  });
}

function saleModal(s, done, productId) {
  openModal({
    title: 'ثبت فروش حضوری', subtitle: 'یک سفارش تکمیل‌شده ثبت و از موجودی کسر می‌شود', size: 'md',
    body: `<form data-sale class="grid gap-4 sm:grid-cols-2">${productSelect(s, 'productId', productId)}${field({ name: 'qty', label: 'تعداد', type: 'number', value: 1, min: 1 })}<div class="sm:col-span-2">${field({ name: 'customerId', label: 'مشتری (اختیاری)', type: 'select', options: [{ value: '', label: 'مشتری حضوری (بدون نام)' }, ...s.customers.map((c) => ({ value: c.id, label: `${c.name} — ${c.phone}` }))] })}</div><div class="sm:col-span-2">${field({ name: 'note', label: 'توضیح', placeholder: 'اختیاری' })}</div><div class="sm:col-span-2 rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-600" data-hint></div></form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ثبت فروش</button>`,
    onMount(api) {
      const form = api.root.querySelector('[data-sale]');
      const sync = () => { const p = product(form.productId.value, s); const q = Number(form.qty.value) || 0; form.querySelector('[data-hint]').innerHTML = `قیمت واحد: <b>${toman(priceOf(p, s).total)}</b> · مبلغ کل: <b>${toman(priceOf(p, s).total * q)}</b><br />موجودی فعلی ${num(p.stock)} — پس از فروش ${num(Math.max(0, p.stock - q))}`; };
      form.querySelectorAll('select,input').forEach((el) => el.addEventListener('input', sync));
      sync();
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        clearFieldErrors(form);
        const v = formValues(form);
        const res = directSale({ productId: v.productId, qty: Number(v.qty), customerId: v.customerId || null, note: v.note });
        if (!res.ok) { showFieldError(form, 'qty', res.message); return; }
        api.close();
        toast(`فروش با کد ${res.order.code} ثبت شد و از موجودی کسر شد`, 'success', { title: 'ثبت فروش' });
        done?.();
      };
    },
  });
}
