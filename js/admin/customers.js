/* مدیریت مشتریان (CRM): گروه‌ها، تاریخچهٔ سفارش و تعاملات، یادداشت و ویرایش */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, openDrawer, groupBadge, statusBadge, emptyState, avatar, badge, field, formValues, clearFieldErrors, showFieldError } from '../core/ui.js';
import { customerStats, customerGroup, CUSTOMER_GROUPS, category, order } from '../core/selectors.js';
import { saveCustomer, addCustomerNote } from '../core/operations.js';
import { num, toman, tomanCompact, fmtDate, relative, JALALI_MONTHS, faDigits, toJalali } from '../core/format.js';
import { formatPhone, sortBy } from '../core/utils.js';

const ui = { group: 'all', q: '' };

export function customers(root, params = {}) {
  const s = getState();
  const withStats = s.customers.map((c) => ({ c, group: customerGroup(c, s), st: customerStats(c, s) }));
  const jm = toJalali(new Date()).jm;
  const thisMonthBd = s.customers.filter((c) => c.birthday?.m === jm).length;
  const counts = (g) => withStats.filter((x) => x.group === g).length;
  let list = withStats.filter((x) => (ui.group === 'all' || x.group === ui.group) && (!ui.q || x.c.name.includes(ui.q) || x.c.phone.includes(ui.q)));
  list = sortBy(list, (x) => x.st.total, true);
  root.innerHTML = `
    <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      ${[['همهٔ مشتریان', s.customers.length, 'users', 'ink'], ['VIP', counts('vip'), 'award', 'gold'], ['وفادار', counts('loyal'), 'heart', 'success'], ['غیرفعال', counts('inactive'), 'clock', 'warning'], ['تولد این ماه', thisMonthBd, 'gift', 'info']].map(([l, v, ic, t]) => `<div class="card p-4"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">${l}</span>${icon(ic, 'w-4 h-4', 1.7).replace('class="', `class="text-${t}-600 `)}</div><div class="mt-1.5 text-xl font-extrabold tabular">${num(v)}</div></div>`).join('')}
    </div>
    <div class="mb-3 mt-4 flex flex-wrap items-center gap-2">
      <div class="no-scrollbar flex gap-2 overflow-x-auto"><button class="chip ${ui.group === 'all' ? 'chip-active' : ''}" data-group="all">همه</button>${Object.entries(CUSTOMER_GROUPS).map(([k, g]) => `<button class="chip ${ui.group === k ? 'chip-active' : ''}" data-group="${k}">${g.label}<span class="text-2xs opacity-70">${num(counts(k))}</span></button>`).join('')}</div>
      <div class="relative ms-auto"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-q class="input !min-h-[40px] w-56 ps-9" placeholder="نام یا موبایل…" value="${ui.q}"></div>
      <button class="btn btn-primary" data-add>${icon('plus', 'w-4 h-4')} مشتری جدید</button>
    </div>
    ${list.length ? `
    <div class="card hidden overflow-hidden md:block"><div class="overflow-x-auto"><table class="tbl min-w-[860px]"><thead><tr><th>مشتری</th><th>گروه</th><th class="text-end">خرید</th><th class="text-end">مجموع خرید</th><th>آخرین خرید</th><th>تولد</th><th></th></tr></thead>
      <tbody>${list.map(({ c, group, st }) => `<tr class="cursor-pointer hover:bg-ivory-50" data-customer="${c.id}"><td><div class="flex items-center gap-3">${avatar(c.name, 'h-10 w-10 text-xs')}<div><div class="font-bold">${c.name}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(c.phone)}</div></div></div></td><td>${groupBadge(group)}</td><td class="text-end tabular">${num(st.purchases)}</td><td class="text-end font-bold tabular">${tomanCompact(st.total)}</td><td class="text-xs whitespace-nowrap text-ink-500">${st.lastAt ? relative(st.lastAt) : '—'}</td><td class="text-xs text-ink-500 whitespace-nowrap">${c.birthday ? `${faDigits(c.birthday.d)} ${JALALI_MONTHS[c.birthday.m - 1]}` : '—'}</td><td class="text-end"><a href="#/sms?tab=compose&to=${c.id}" class="btn btn-ghost btn-sm" title="ارسال پیامک">${icon('message', 'w-4 h-4')}</a><span class="btn btn-ghost btn-sm">جزئیات ${icon('chevron-left', 'w-4 h-4')}</span></td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid gap-3 md:hidden">${list.map(({ c, group, st }) => `<div class="card cursor-pointer p-4" data-customer="${c.id}"><div class="flex items-center gap-3">${avatar(c.name, 'h-11 w-11 text-sm')}<div class="min-w-0 flex-1"><div class="truncate font-bold">${c.name}</div><div class="text-xs text-ink-500" dir="ltr">${formatPhone(c.phone)}</div></div>${groupBadge(group)}</div><div class="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-ivory-50 py-2 text-center text-xs"><div><div class="font-extrabold tabular">${num(st.purchases)}</div><div class="text-ink-500">خرید</div></div><div><div class="font-extrabold tabular">${tomanCompact(st.total)}</div><div class="text-ink-500">مجموع</div></div><div><div class="font-extrabold">${st.lastAt ? relative(st.lastAt) : '—'}</div><div class="text-ink-500">آخرین خرید</div></div></div></div>`).join('')}</div>` : emptyState({ iconName: 'users', title: 'مشتری‌ای با این فیلتر پیدا نشد', action: '<button class="btn btn-outline" data-add>افزودن مشتری</button>' })}`;

  root.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', () => { ui.group = b.dataset.group; customers(root, params); }));
  const q = root.querySelector('[data-q]');
  if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.q = q.value.trim(); customers(root, params); }, 200); }); }
  root.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => customerModal(s, null, () => customers(root, params))));
  root.querySelectorAll('[data-customer]').forEach((r) => r.addEventListener('click', () => { location.hash = `#/customers/${r.dataset.customer}`; }));
  if (params.id) { const c = s.customers.find((x) => x.id === params.id); if (c) openCustomerDrawer(s, c); }
}

export function openCustomerDrawer(s, c) {
  const st = customerStats(c, s);
  const group = customerGroup(c, s);
  const sms = s.smsLog.filter((m) => m.recipients?.includes(c.id)).sort((a, b) => new Date(b.at) - new Date(a.at));
  const timeline = sortBy([...st.list.map((o) => ({ at: o.updatedAt, type: 'order', text: `سفارش ${o.code} — ${o.items.map((i) => i.name).join('، ')}`, status: o.status, id: o.id })), ...sms.map((m) => ({ at: m.at, type: 'sms', text: `پیامک «${m.title || m.template || ''}» ارسال شد`, status: m.status }))], (x) => x.at, true);
  openDrawer({
    title: c.name, subtitle: `${formatPhone(c.phone)} · مشتری از ${fmtDate(c.createdAt)}`,
    body: `
      <div class="card p-4">
        <div class="flex flex-wrap items-center gap-3">${avatar(c.name, 'h-14 w-14 text-lg')}<div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2">${groupBadge(group)}${c.birthday ? badge(`${faDigits(c.birthday.d)} ${JALALI_MONTHS[c.birthday.m - 1]} تولد`, 'blue') : ''}</div><div class="mt-1 text-xs text-ink-500" dir="ltr">${c.phone}</div></div><div class="flex gap-1"><a href="tel:${c.phone}" class="btn btn-outline btn-sm">${icon('phone', 'w-3.5 h-3.5')} تماس</a><a href="#/sms?tab=compose&to=${c.id}" class="btn btn-outline btn-sm">${icon('message', 'w-3.5 h-3.5')} پیامک</a><button class="btn btn-ghost btn-icon btn-sm" data-edit title="ویرایش">${icon('edit')}</button></div></div>
        <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">${[['تعداد خرید', num(st.purchases)], ['مجموع خرید', tomanCompact(st.total)], ['میانگین هر خرید', tomanCompact(st.avg)], ['آخرین خرید', st.lastAt ? relative(st.lastAt) : '—']].map(([l, v]) => `<div class="rounded-xl bg-ivory-50 p-3 text-center"><div class="text-base font-extrabold tabular">${v}</div><div class="text-2xs text-ink-500">${l}</div></div>`).join('')}</div>
        ${st.categories.length ? `<div class="mt-3 text-xs"><span class="font-bold text-ink-500">علاقه‌مندی‌ها: </span>${st.categories.map((id) => badge(category(id, s)?.name || id, 'gray')).join(' ')}</div>` : ''}
        ${c.note ? `<div class="mt-2 text-xs text-ink-600">${icon('info', 'w-3.5 h-3.5 inline ms-1 -mt-0.5 text-gold-600')} ${c.note}</div>` : ''}
      </div>
      <div class="mt-5 flex items-center justify-between"><h3 class="text-sm font-extrabold">تاریخچهٔ سفارش‌ها (${num(st.orders)})</h3><span class="text-xs text-ink-500">مجموع ${toman(st.total)} تومان</span></div>
      <div class="mt-2 card divide-y divide-ink-100">${st.list.slice().reverse().map((o) => `<a href="#/orders/${o.id}" class="flex items-center gap-3 p-3.5 hover:bg-ivory-50"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-600">${icon('receipt', 'w-4 h-4')}</span><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">${o.code} · ${o.items.map((i) => i.name).join('، ')}</div><div class="text-2xs text-ink-500">${fmtDate(o.createdAt)} · ${o.channel === 'walkin' ? 'حضوری' : 'آنلاین'}</div></div><div class="text-end"><div class="text-sm font-bold tabular">${num(o.total)}</div><div class="mt-0.5">${statusBadge(o.status)}</div></div></a>`).join('') || '<div class="p-5 text-center text-sm text-ink-500">سفارشی ثبت نشده است.</div>'}</div>
      <h3 class="mb-2 mt-5 text-sm font-extrabold">یادداشت‌ها</h3>
      <form data-note class="flex gap-2"><input name="text" class="input" placeholder="یادداشت جدید دربارهٔ مشتری…" aria-label="یادداشت"><button class="btn btn-primary shrink-0">افزودن</button></form>
      <ul class="mt-2 space-y-2">${(c.notes || []).map((n) => `<li class="card p-3 text-xs"><div class="leading-6">${n.text}</div><div class="mt-1 text-ink-400">${relative(n.at)}</div></li>`).join('') || '<li class="text-xs text-ink-500">یادداشتی ثبت نشده است.</li>'}</ul>
      <h3 class="mb-2 mt-5 text-sm font-extrabold">خط زمانی تعاملات</h3>
      <ol class="relative space-y-2 border-s-2 border-ink-100 ps-4">${timeline.slice(0, 12).map((t) => `<li class="relative"><span class="absolute -start-[21px] top-2 h-2.5 w-2.5 rounded-full ${t.type === 'sms' ? 'bg-success-500' : 'bg-info-500'} ring-2 ring-ivory-50"></span><div class="rounded-xl bg-white p-3 text-xs shadow-card"><div class="leading-6">${t.text}</div><div class="mt-0.5 text-ink-400">${relative(t.at)} · ${fmtDate(t.at)}</div></div></li>`).join('') || '<li class="text-xs text-ink-500">تعاملی ثبت نشده است.</li>'}</ol>`,
    onClose: () => { if (location.hash === `#/customers/${c.id}`) location.hash = '#/customers'; },
    onMount(api) {
      api.root.querySelector('[data-edit]').onclick = () => customerModal(s, c, () => openCustomerDrawer(s, c));
      api.root.querySelector('[data-note]').addEventListener('submit', (e) => {
        e.preventDefault();
        const text = e.target.text.value.trim();
        if (!text) return;
        addCustomerNote(c.id, text);
        e.target.reset();
        toast('یادداشت ذخیره شد');
      });
    },
  });
}

function customerModal(s, c, done) {
  openModal({
    title: c ? 'ویرایش مشتری' : 'مشتری جدید', size: 'md',
    body: `<form data-c class="grid gap-4 sm:grid-cols-2">${field({ name: 'name', label: 'نام و نام خانوادگی', value: c?.name || '', required: true })}${field({ name: 'phone', label: 'موبایل', type: 'tel', value: c?.phone || '', required: true, placeholder: '۰۹۱۲…' })}${field({ name: 'groupOverride', label: 'گروه (دستی)', type: 'select', value: c?.groupOverride || '', options: [{ value: '', label: 'خودکار بر اساس خریدها' }, ...Object.entries(CUSTOMER_GROUPS).map(([k, g]) => ({ value: k, label: g.label }))] })}${field({ name: 'birthday', label: 'تولد (ماه / روز شمسی)', type: 'select', value: c?.birthday ? `${c.birthday.m}/${c.birthday.d}` : '', options: [{ value: '', label: 'ثبت نشده' }, ...JALALI_MONTHS.flatMap((m, i) => Array.from({ length: 30 }, (_, d) => ({ value: `${i + 1}/${d + 1}`, label: `${faDigits(d + 1)} ${m}` })))] })}<div class="sm:col-span-2">${field({ name: 'note', label: 'یادداشت', type: 'textarea', rows: 2, value: c?.note || '' })}</div></form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(api) {
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        const form = api.root.querySelector('[data-c]');
        clearFieldErrors(form);
        const v = formValues(form);
        const digits = v.phone.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
        let ok = true;
        if (!v.name.trim()) { showFieldError(form, 'name', 'نام را وارد کنید'); ok = false; }
        if (!/^09\d{9}$/.test(digits)) { showFieldError(form, 'phone', 'موبایل معتبر وارد کنید (۰۹…)'); ok = false; }
        if (s.customers.some((x) => x.phone === digits && x.id !== c?.id)) { showFieldError(form, 'phone', 'این شماره قبلاً ثبت شده است'); ok = false; }
        if (!ok) return;
        const [m, d] = v.birthday ? v.birthday.split('/').map(Number) : [null, null];
        saveCustomer({ id: c?.id, name: v.name.trim(), phone: digits, groupOverride: v.groupOverride || null, birthday: m ? { m, d, y: c?.birthday?.y || 1370 } : null, note: v.note, interests: c?.interests || [] });
        api.close();
        toast(c ? 'اطلاعات مشتری به‌روزرسانی شد' : 'مشتری جدید افزوده شد');
        done?.();
      };
    },
  });
}
