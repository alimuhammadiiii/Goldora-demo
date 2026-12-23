/* پنل پیامک و کمپین‌ها: ارسال تکی/گروهی (نمایشی)، کمپین، تاریخچه و پیامک‌های خودکار */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, openModal, openDrawer, field, formValues, badge, avatar, groupBadge, emptyState, confirmDialog } from '../core/ui.js';
import { customerGroup, CUSTOMER_GROUPS, resolveRecipients, smsParts, fillTemplate, customer, category } from '../core/selectors.js';
import { sendSms, saveCampaign, deleteCampaign, sendCampaign, saveTemplate } from '../core/operations.js';
import { num, toman, fmtDateTime, relative, percent, toJalali } from '../core/format.js';
import { formatPhone, sum } from '../core/utils.js';

const ui = { tab: 'compose', histQ: '', campQ: '' };
let cmp = null;
const STEPS = ['گیرندگان', 'متن پیامک', 'تأیید و ارسال'];

function newCompose(s, to) {
  return { step: 0, name: '', groups: [], birthday: false, customerIds: to ? [to] : [], q: '', message: '', templateId: '', campaignId: null, sending: false, done: null };
}

export function sms(root, params = {}) {
  if (params.tab) ui.tab = params.tab;
  const s = getState();
  if (!cmp || params.to != null || params.tab === 'compose') cmp = cmp && params.to == null ? cmp : newCompose(s, params.to);
  if (params.tab === 'compose' && cmp.done) cmp = newCompose(s);
  const tabs = [['compose', 'ارسال پیامک', 'send'], ['campaigns', 'کمپین‌ها', 'megaphone', s.campaigns.length], ['history', 'تاریخچهٔ ارسال', 'history', s.smsLog.length], ['auto', 'پیامک‌های خودکار', 'zap']];
  root.innerHTML = `
    <div class="no-scrollbar mb-4 flex gap-2 overflow-x-auto">${tabs.map(([k, l, ic, n]) => `<button class="chip !min-h-[44px] ${ui.tab === k ? 'chip-active' : ''}" data-tab="${k}">${icon(ic, 'w-4 h-4')}${l}${n != null ? `<span class="rounded-full ${ui.tab === k ? 'bg-white/20' : 'bg-ink-100'} px-1.5 text-2xs">${num(n)}</span>` : ''}</button>`).join('')}</div>
    <div class="mb-4 flex items-center gap-2 rounded-2xl border border-info-100 bg-info-50 px-4 py-3 text-xs leading-6 text-info-700">${icon('info', 'w-4 h-4 shrink-0')} ارسال در این نسخه شبیه‌سازی می‌شود؛ هیچ پیامکی واقعاً ارسال نمی‌شود اما هزینه، تعداد بخش‌ها و تاریخچه دقیق محاسبه و ثبت می‌شوند.</div>
    <div data-panel></div>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.tab; sms(root, params); }));
  const panel = root.querySelector('[data-panel]');
  if (ui.tab === 'compose') compose(panel, s, params);
  else if (ui.tab === 'campaigns') campaigns(panel, s, params);
  else if (ui.tab === 'history') history(panel, s, params);
  else autoTemplates(panel, s, params);
}

/* ---------- ارسال ---------- */
function recipientsOf(c, s) {
  const ids = new Set(c.customerIds);
  const jm = toJalali(new Date()).jm;
  s.customers.forEach((x) => {
    if (c.groups.includes(customerGroup(x, s))) ids.add(x.id);
    if (c.birthday && x.birthday?.m === jm) ids.add(x.id);
  });
  return s.customers.filter((x) => ids.has(x.id));
}

function compose(el, s, params) {
  const c = cmp;
  const list = recipientsOf(c, s);
  const parts = smsParts(c.message);
  const cost = list.length * parts.parts * s.settings.smsCost;
  const allChecked = list.length > 0 && s.customers.every((x) => c.customerIds.includes(x.id));
  el.innerHTML = `
    <div class="card p-5 md:p-6">
      <ol class="mb-5 grid grid-cols-3 gap-2">${STEPS.map((l, i) => `<li class="flex items-center gap-2 text-xs font-bold md:text-sm ${i === c.step ? 'text-ink-900' : 'text-ink-400'}"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${i < c.step ? 'bg-success-500 text-white' : i === c.step ? 'bg-gold-500 text-ink-950' : 'bg-ink-100 text-ink-500'}">${i < c.step ? icon('check', 'w-3.5 h-3.5') : num(i + 1)}</span><span class="hidden sm:inline">${l}</span></li>`).join('')}</ol>
      ${c.done ? doneHtml(c, s) : c.step === 0 ? stepRecipients(c, s, list, allChecked) : c.step === 1 ? stepMessage(c, s, list, parts, cost) : stepConfirm(c, s, list, parts, cost)}
    </div>`;
  if (c.done) { el.querySelector('[data-again]')?.addEventListener('click', () => { cmp = newCompose(s); compose(el, s, params); }); el.querySelector('[data-history]')?.addEventListener('click', () => { ui.tab = 'history'; sms(document.getElementById('app'), params); }); return; }
  if (c.step === 0) {
    const cn = el.querySelector('[name=campaignName]');
    cn?.addEventListener('input', () => { c.name = cn.value; });
    el.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', () => { c.name = cn?.value || c.name; const g = b.dataset.group; c.groups = c.groups.includes(g) ? c.groups.filter((x) => x !== g) : [...c.groups, g]; compose(el, s, params); }));
    el.querySelector('[data-birthday]')?.addEventListener('click', () => { c.birthday = !c.birthday; compose(el, s, params); });
    const q = el.querySelector('[data-cq]');
    if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { c.q = q.value.trim(); compose(el, s, params); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 200); }); }
    el.querySelectorAll('[data-pick]').forEach((cb) => cb.addEventListener('change', () => { const id = cb.dataset.pick; c.customerIds = cb.checked ? [...c.customerIds, id] : c.customerIds.filter((x) => x !== id); compose(el, s, params); }));
    el.querySelector('[data-check-all]')?.addEventListener('change', (e) => { c.customerIds = e.target.checked ? s.customers.filter((x) => !c.q || x.name.includes(c.q) || x.phone.includes(c.q)).map((x) => x.id) : []; compose(el, s, params); });
    el.querySelector('[data-clear]')?.addEventListener('click', () => { c.customerIds = []; c.groups = []; c.birthday = false; compose(el, s, params); });
  }
  if (c.step === 1) {
    const ta = el.querySelector('[data-msg]');
    ta.addEventListener('input', () => { c.message = ta.value; const p = smsParts(c.message); el.querySelector('[data-count]').innerHTML = countHtml(p, list.length, s); });
    el.querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => { const t = s.templates.find((x) => x.id === b.dataset.tpl); if (t) { c.message = t.text; ta.value = t.text; el.querySelector('[data-count]').innerHTML = countHtml(smsParts(c.message), list.length, s); } }));
    el.querySelectorAll('[data-var]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.var; const st = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, st) + `{${v}}` + ta.value.slice(st); ta.focus(); ta.dispatchEvent(new Event('input')); }));
  }
  el.querySelector('[data-prev]')?.addEventListener('click', () => { c.step--; compose(el, s, params); });
  el.querySelector('[data-next]')?.addEventListener('click', () => {
    if (c.step === 0 && !list.length) { toast('دست‌کم یک گیرنده انتخاب کنید', 'error'); return; }
    if (c.step === 1 && !c.message.trim()) { toast('متن پیامک را بنویسید', 'error'); return; }
    c.step++; compose(el, s, params);
  });
  el.querySelector('[data-send]')?.addEventListener('click', async () => {
    c.sending = true; compose(el, s, params);
    await new Promise((r) => setTimeout(r, 1400));
    const res = sendSms({ title: c.name || 'ارسال پیامک', message: c.message, recipientIds: list.map((x) => x.id), campaignId: c.campaignId });
    if (!res.ok) { c.sending = false; toast(res.message, 'error'); compose(el, s, params); return; }
    if (!c.campaignId && c.name) saveCampaign({ name: c.name, audience: { groups: c.groups, segment: c.birthday ? 'birthday' : '' }, message: c.message, status: 'sent', sentAt: res.entry.at, recipients: list.map((x) => x.id), parts: res.entry.parts });
    c.sending = false; c.done = res.entry;
    toast(`پیامک برای ${num(list.length)} گیرنده «ارسال» شد`, 'success', { title: 'ارسال نمایشی انجام شد' });
    compose(el, s, params);
  });
  el.querySelector('[data-schedule]')?.addEventListener('click', () => {
    if (!c.name.trim()) { toast('برای زمان‌بندی، نام کمپین را وارد کنید', 'error'); c.step = 2; compose(el, s, params); return; }
    const date = el.querySelector('[data-date]').value;
    if (!date) { toast('تاریخ ارسال را انتخاب کنید', 'error'); return; }
    saveCampaign({ name: c.name, audience: { groups: c.groups, segment: c.birthday ? 'birthday' : '' }, message: c.message, status: 'scheduled', scheduledAt: new Date(date).toISOString(), recipients: list.map((x) => x.id), parts });
    toast('کمپین ذخیره شد و در تاریخ مشخص‌شده ارسال می‌شود', 'success', { title: 'زمان‌بندی شد' });
    ui.tab = 'campaigns'; sms(document.getElementById('app'), params);
  });
}

const countHtml = (p, n, cost) => `<div class="flex flex-wrap items-center justify-between gap-2 text-xs"><span>${num(p.chars)} کاراکتر · ${num(p.parts)} بخش پیامک</span><span class="font-bold">${num(n)} گیرنده × ${num(p.parts)} بخش × ${num(cost.settings.smsCost)} تومان = <b class="tabular">${num(n * p.parts * cost.settings.smsCost)}</b> تومان</span></div>`;

function stepRecipients(c, s, list, allChecked) {
  const shown = s.customers.filter((x) => !c.q || x.name.includes(c.q) || x.phone.includes(c.q));
  return `<h2 class="text-lg font-extrabold">گیرندگان را انتخاب کنید</h2><p class="mt-1 text-sm text-ink-500">بر اساس گروه، تولد این ماه یا انتخاب تکی.</p>
    <div class="mt-4 sm:max-w-sm">${field({ name: 'campaignName', label: 'نام کمپین (اختیاری)', value: c.name, placeholder: 'مثلاً تبریک نوروز', hint: 'برای ذخیره در فهرست کمپین‌ها و زمان‌بندی، نام لازم است' })}</div>
    <div class="mt-4"><div class="mb-2 text-xs font-bold text-ink-500">گروه‌های مشتریان</div><div class="flex flex-wrap gap-2">${Object.entries(CUSTOMER_GROUPS).map(([k, g]) => `<button class="chip ${c.groups.includes(k) ? 'chip-active' : ''}" data-group="${k}">${g.label}<span class="rounded-full bg-ink-100 px-1.5 text-2xs ${c.groups.includes(k) ? '!bg-white/20 !text-ivory-50' : ''}">${num(s.customers.filter((x) => customerGroup(x, s) === k).length)}</span></button>`).join('')}<button class="chip ${c.birthday ? 'chip-active' : ''}" data-birthday>${icon('gift', 'w-4 h-4')} تولد این ماه<span class="rounded-full bg-ink-100 px-1.5 text-2xs ${c.birthday ? '!bg-white/20 !text-ivory-50' : ''}">${num(s.customers.filter((x) => x.birthday?.m === toJalali(new Date()).jm).length)}</span></button></div></div>
    <div class="mt-4 flex items-center gap-2"><div class="relative flex-1"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-cq class="input !min-h-[40px] ps-9" placeholder="جستجوی نام یا موبایل…" value="${c.q}"></div><button class="btn btn-ghost btn-sm" data-clear>پاک‌کردن انتخاب</button></div>
    <div class="mt-3 max-h-72 overflow-y-auto rounded-xl border border-ink-100 scrollbar-thin"><label class="flex items-center gap-3 border-b border-ink-100 bg-ivory-50 px-4 py-2.5 text-sm font-bold"><input type="checkbox" data-check-all class="h-4 w-4 accent-ink-900" ${allChecked ? 'checked' : ''}>انتخاب همهٔ نتایج (${num(shown.length)})</label>${shown.map((x) => `<label class="flex cursor-pointer items-center gap-3 border-b border-ink-50 px-4 py-2.5 text-sm hover:bg-ivory-50"><input type="checkbox" data-pick="${x.id}" class="h-4 w-4 accent-ink-900" ${c.customerIds.includes(x.id) ? 'checked' : ''}>${avatar(x.name, 'h-8 w-8 text-2xs')}<span class="font-semibold">${x.name}</span><span class="text-xs text-ink-500" dir="ltr">${formatPhone(x.phone)}</span><span class="ms-auto">${groupBadge(customerGroup(x, s))}</span></label>`).join('')}</div>
    <div class="mt-5 flex items-center justify-between gap-3 border-t border-ink-100 pt-4"><div class="text-sm">گیرندگان انتخاب‌شده: <b class="tabular">${num(list.length)}</b> نفر</div><button class="btn btn-primary" data-next>مرحلهٔ بعد ${icon('chevron-left', 'w-4 h-4')}</button></div>`;
}

function stepMessage(c, s, list, parts, cost) {
  return `<h2 class="text-lg font-extrabold">متن پیامک</h2><p class="mt-1 text-sm text-ink-500">هر بخش ۷۰ کاراکتر؛ بخش‌های بعدی ۶۷ کاراکتر. متغیرها با {نام} جایگذاری می‌شوند.</p>
    <div class="mt-4"><textarea data-msg class="textarea !min-h-[160px] leading-8" placeholder="متن پیامک را بنویسید…">${c.message}</textarea><div class="mt-2" data-count>${countHtml(parts, list.length, s)}</div></div>
    <div class="mt-3 flex flex-wrap items-center gap-2"><span class="text-xs font-bold text-ink-500">متغیرها:</span>${['name', 'order', 'amount', 'code', 'collection'].map((v) => `<button class="chip !min-h-[32px] !px-2.5 text-xs" data-var="${v}">{${v}}</button>`).join('')}</div>
    <div class="mt-3 flex flex-wrap gap-2"><span class="text-xs font-bold text-ink-500">قالب‌های آماده:</span>${s.templates.map((t) => `<button class="btn btn-outline btn-sm" data-tpl="${t.id}">${t.title}</button>`).join('')}</div>
    <div class="mt-5 flex items-center justify-between gap-3 border-t border-ink-100 pt-4"><button class="btn btn-outline" data-prev>${icon('chevron-right', 'w-4 h-4')} مرحلهٔ قبل</button><button class="btn btn-primary" data-next>مرحلهٔ بعد ${icon('chevron-left', 'w-4 h-4')}</button></div>`;
}

function stepConfirm(c, s, list, parts, cost) {
  if (c.sending) return `<div class="flex flex-col items-center py-14 text-center"><div class="h-12 w-12 animate-spin rounded-full border-4 border-gold-200 border-t-gold-600"></div><h2 class="mt-5 text-lg font-extrabold">در حال ارسال…</h2><p class="mt-1 text-sm text-ink-500">${num(list.length)} گیرنده · ${num(parts.parts)} بخش</p></div>`;
  return `<h2 class="text-lg font-extrabold">تأیید و ارسال</h2>
    <dl class="mt-4 divide-y divide-ink-100 text-sm">${[['نام کمپین (اختیاری)', c.name || '—'], ['گیرندگان', `${num(list.length)} نفر — ${list.slice(0, 4).map((x) => x.name).join('، ')}${list.length > 4 ? ' و …' : ''}`], ['تعداد کاراکتر', num(parts.chars)], ['بخش‌های پیامک', num(parts.parts)], ['هزینهٔ تخمینی', `${num(cost)} تومان (${num(list.length)} × ${num(parts.parts)} × ${num(s.settings.smsCost)})`], ['متن', `<div class="mt-1 whitespace-pre-wrap rounded-xl bg-ivory-50 p-3 leading-7">${c.message}</div>`]].map(([k, v]) => `<div class="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-6"><dt class="w-40 shrink-0 font-semibold text-ink-500">${k}</dt><dd class="flex-1">${v}</dd></div>`).join('')}</dl>
    <div class="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]"><div class="relative"><input type="datetime-local" data-date class="input" aria-label="زمان ارسال زمان‌بندی‌شده"></div><button class="btn btn-outline" data-schedule>${icon('calendar', 'w-4 h-4')} ذخیره به‌عنوان کمپین زمان‌بندی‌شده</button></div>
    <div class="mt-4 flex items-center justify-between gap-3 border-t border-ink-100 pt-4"><button class="btn btn-outline" data-prev>${icon('chevron-right', 'w-4 h-4')} مرحلهٔ قبل</button><button class="btn btn-gold btn-lg" data-send>${icon('send', 'w-5 h-5')} ارسال به ${num(list.length)} گیرنده</button></div>`;
}

function doneHtml(c, s) {
  const e = c.done;
  return `<div class="flex flex-col items-center py-10 text-center"><div class="flex h-16 w-16 items-center justify-center rounded-full bg-success-100 text-success-600">${icon('check', 'w-8 h-8', 2.2)}</div><h2 class="mt-5 text-xl font-extrabold">ارسال نمایشی انجام شد</h2><p class="mt-2 text-sm text-ink-500">پیامک برای ${num(e.recipientCount)} گیرنده در ${num(e.parts)} بخش «ارسال» و در تاریخچه ثبت شد.</p>
    <div class="mt-5 grid grid-cols-3 gap-2 text-center">${[['گیرندگان', num(e.recipientCount)], ['بخش‌ها', num(e.parts)], ['هزینه', num(e.cost) + ' ت']].map(([l, v]) => `<div class="rounded-xl bg-ivory-50 px-4 py-3"><div class="font-extrabold tabular">${v}</div><div class="text-2xs text-ink-500">${l}</div></div>`).join('')}</div>
    <div class="mt-6 flex gap-2"><button class="btn btn-outline" data-history>دیدن تاریخچه</button><button class="btn btn-primary" data-again>ارسال پیامک جدید</button></div></div>`;
}

/* ---------- کمپین‌ها ---------- */
function campaigns(el, s, params) {
  const list = [...s.campaigns].sort((a, b) => (b.sentAt || b.scheduledAt || '').localeCompare(a.sentAt || a.scheduledAt || '')).filter((k) => !ui.campQ || k.name.includes(ui.campQ));
  const statusHtml = (k) => (k.status === 'sent' ? badge('ارسال شده', 'green') : badge('زمان‌بندی‌شده', 'blue'));
  el.innerHTML = `<div class="card"><div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">کمپین‌های پیامکی</h2><div class="text-xs text-ink-500">کمپین، پیامک آماده‌ای برای گروهی از مشتریان است</div></div><div class="flex gap-2"><div class="relative"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-campq class="input !min-h-[40px] w-48 ps-9" placeholder="نام کمپین…" value="${ui.campq}"></div><button class="btn btn-primary" data-new>${icon('plus', 'w-4 h-4')} کمپین جدید</button></div></div>
    ${list.length ? `<div class="overflow-x-auto"><table class="tbl min-w-[760px]"><thead><tr><th>نام کمپین</th><th>مخاطبان</th><th class="text-end">گیرندگان</th><th class="text-end">هزینه</th><th>وضعیت</th><th>زمان</th><th></th></tr></thead><tbody>${list.map((k) => `<tr><td><div class="font-bold">${k.name}</div><div class="mt-0.5 max-w-xs truncate text-xs text-ink-500">${k.message}</div></td><td class="text-xs">${[...(k.audience?.groups || []).map((g) => CUSTOMER_GROUPS[g]?.label || g), k.audience?.segment === 'birthday' ? 'تولد این ماه' : ''].filter(Boolean).join('، ') || 'انتخاب دستی'}</td><td class="text-end font-bold tabular">${num(k.recipients.length)}</td><td class="text-end tabular">${num(k.recipients.length * (k.parts || 1) * s.settings.smsCost)}</td><td>${statusHtml(k)}</td><td class="text-xs text-ink-500 whitespace-nowrap">${k.sentAt ? fmtDateTime(k.sentAt) : k.scheduledAt ? fmtDateTime(k.scheduledAt) : '—'}</td><td class="text-end"><div class="flex justify-end gap-1"><button class="btn btn-ghost btn-icon btn-sm" data-edit="${k.id}" title="ویرایش در ارسال">${icon('edit')}</button>${k.status === 'scheduled' ? `<button class="btn btn-soft-gold btn-sm" data-run="${k.id}">ارسال اکنون</button>` : ''}<button class="btn btn-ghost btn-icon btn-sm hover:!text-danger-600" data-del="${k.id}" title="حذف">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table></div>` : emptyState({ iconName: 'megaphone', title: 'کمپینی تعریف نشده', action: '<button class="btn btn-primary" data-new>ساخت کمپین</button>' })}</div>`;
  const go = (k) => { cmp = { ...newCompose(s), name: k.name, groups: k.audience?.groups || [], birthday: k.audience?.segment === 'birthday', customerIds: [...k.recipients], message: k.message, campaignId: k.id, step: 0 }; ui.tab = 'compose'; sms(document.getElementById('app'), params); };
  el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => go(s.campaigns.find((k) => k.id === b.dataset.edit))));
  el.querySelectorAll('[data-run]').forEach((b) => b.addEventListener('click', async () => { if (await confirmDialog({ title: 'ارسال کمپین', message: 'کمپین برای همهٔ گیرندگانش «ارسال» می‌شود.', confirmText: 'ارسال کن' })) { const r = sendCampaign(b.dataset.run); if (r.ok) toast(`کمپین برای ${num(r.entry.recipientCount)} گیرنده ارسال شد`); sms(document.getElementById('app'), params); } }));
  el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => { if (await confirmDialog({ title: 'حذف کمپین', message: 'کمپین حذف می‌شود. تاریخچهٔ پیامک‌های ارسال‌شده باقی می‌ماند.', danger: true, confirmText: 'حذف کن' })) { deleteCampaign(b.dataset.del); sms(document.getElementById('app'), params); } }));
  el.querySelectorAll('[data-new]').forEach((b) => b.addEventListener('click', () => { cmp = newCompose(s); cmp.step = 0; ui.tab = 'compose'; sms(document.getElementById('app'), params); }));
  const q = el.querySelector('[data-campq]');
  if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.campq = q.value.trim(); sms(document.getElementById('app'), params); }, 200); }); }
}

/* ---------- تاریخچه ---------- */
function history(el, s, params) {
  const list = [...s.smsLog].sort((a, b) => new Date(b.at) - new Date(a.at)).filter((m) => !ui.histQ || (m.title || '').includes(ui.histQ) || m.message.includes(ui.histQ));
  const totalCost = sum(list, (m) => m.cost);
  el.innerHTML = `<div class="grid grid-cols-2 gap-3 md:grid-cols-4">${[['کل ارسال‌ها', num(s.smsLog.length), 'send'], ['گیرندگان', num(sum(s.smsLog, (m) => m.recipientCount)), 'users'], ['هزینهٔ کل', num(sum(s.smsLog, (m) => m.cost)) + ' ت', 'banknote'], ['تحویل‌شده', percent(s.smsLog.length ? (sum(s.smsLog, (m) => m.delivered) / Math.max(1, sum(s.smsLog, (m) => m.recipientCount))) * 100 : 0), 'check-circle']].map(([l, v, ic]) => `<div class="card p-4"><div class="flex items-center justify-between"><span class="text-xs font-semibold text-ink-500">${l}</span>${icon(ic, 'w-4 h-4 text-gold-600')}</div><div class="mt-1.5 text-lg font-extrabold tabular">${v}</div></div>`).join('')}</div>
    <div class="card mt-4"><div class="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-4"><h2 class="text-base font-extrabold">تاریخچهٔ ارسال</h2><div class="relative"><span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search', 'w-4 h-4')}</span><input data-hq class="input !min-h-[40px] w-56 ps-9" placeholder="جستجو در عنوان یا متن…" value="${ui.histq || ''}"></div></div>
    ${list.length ? `<div class="overflow-x-auto"><table class="tbl min-w-[760px]"><thead><tr><th>زمان</th><th>عنوان</th><th>کانال</th><th class="text-end">گیرندگان</th><th class="text-end">بخش</th><th class="text-end">هزینه</th><th>وضعیت</th><th></th></tr></thead><tbody>${list.slice(0, 60).map((m) => `<tr class="cursor-pointer" data-sms="${m.id}"><td class="text-xs text-ink-500 whitespace-nowrap">${fmtDateTime(m.at)}<div class="text-2xs">${relative(m.at)}</div></td><td class="font-semibold">${m.title || m.template || 'پیامک'}<div class="max-w-xs truncate text-xs font-normal text-ink-500">${m.message}</div></td><td>${m.channel === 'auto' ? badge('خودکار', 'blue') : badge('پنل', 'gray')}</td><td class="text-end tabular">${num(m.recipientCount)}</td><td class="text-end tabular">${num(m.parts)}</td><td class="text-end tabular">${num(m.cost)}</td><td>${badge(m.status === 'delivered' ? 'تحویل‌شده' : m.status === 'failed' ? 'ناموفق' : 'در صف', m.status === 'delivered' ? 'green' : m.status === 'failed' ? 'red' : 'amber')}</td><td class="text-end"><span class="btn btn-ghost btn-sm">جزئیات ${icon('chevron-left', 'w-4 h-4')}</span></td></tr>`).join('')}</tbody></table></div>` : emptyState({ iconName: 'history', title: 'ارسالی ثبت نشده', action: '<button class="btn btn-primary" data-go-compose>ارسال پیامک</button>' })}</div>`;
  el.querySelectorAll('[data-sms]').forEach((r) => r.addEventListener('click', () => smsDrawer(s, s.smsLog.find((m) => m.id === r.dataset.sms))));
  el.querySelector('[data-go-compose]')?.addEventListener('click', () => { ui.tab = 'compose'; cmp = newCompose(s); sms(document.getElementById('app'), params); });
  const q = el.querySelector('[data-hq]');
  if (q) { let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ui.histQ = q.value.trim(); history(el, s, params); }, 200); }); }
}

function smsDrawer(s, m) {
  const names = (m.recipients || []).map((id) => s.customers.find((c) => c.id === id)?.name).filter(Boolean);
  openDrawer({
    title: m.title || 'پیامک', subtitle: `${fmtDateTime(m.at)} · ${m.channel === 'auto' ? 'پیامک خودکار' : 'ارسال از پنل'}`,
    body: `<div class="card p-4"><div class="flex flex-wrap gap-2">${badge(m.status === 'delivered' ? 'تحویل‌شده' : m.status, m.status === 'delivered' ? 'green' : 'amber')}${badge(`${num(m.recipientCount)} گیرنده`, 'gray')}${badge(`${num(m.parts)} بخش`, 'gray')}${badge(`${num(m.cost)} تومان`, 'gold')}</div><div class="mt-3 whitespace-pre-wrap rounded-xl bg-ivory-50 p-4 text-sm leading-8">${m.message}</div><div class="mt-3 text-xs text-ink-500">فرستنده: ${m.sender || '—'} · تحویل ${num(m.delivered)} · ناموفق ${num(m.failed)}</div></div><h3 class="mb-2 mt-5 text-sm font-extrabold">گیرندگان</h3><ul class="card divide-y divide-ink-100">${names.map((n) => `<li class="flex items-center gap-3 p-3 text-sm">${avatar(n, 'h-8 w-8 text-2xs')}${n}<span class="ms-auto">${badge('تحویل شد', 'green')}</span></li>`).join('') || '<li class="p-4 text-sm text-ink-500">گیرنده‌ای ثبت نشده</li>'}</ul>`,
  });
}

/* ---------- پیامک‌های خودکار ---------- */
function autoTemplates(el, s, params) {
  el.innerHTML = `<div class="mb-3 flex items-center justify-between gap-2"><div><h2 class="text-base font-extrabold">پیامک‌های خودکار</h2><p class="text-xs text-ink-500">با رخدادهایی مثل ثبت سفارش یا تولد مشتری، خودکار ارسال می‌شوند.</p></div></div>
    <div class="grid gap-3 md:grid-cols-2">${s.templates.map((t) => `<div class="card p-4"><div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3"><span class="flex h-10 w-10 items-center justify-center rounded-xl ${t.enabled ? 'bg-success-50 text-success-600' : 'bg-ink-100 text-ink-500'}">${icon(t.id === 'birthday' || t.id === 'occasion' ? 'gift' : t.id === 'winback' ? 'refresh' : 'receipt', 'w-5 h-5')}</span><div><div class="text-sm font-extrabold">${t.title}</div><div class="text-2xs text-ink-500">${t.id === 'birthday' ? 'روز تولد مشتری' : t.id === 'occasion' ? 'مناسبت‌های خاص' : t.id === 'winback' ? '۹۰ روز بدون خرید' : 'رویداد سفارش'}</div></div></div><label class="switch"><input type="checkbox" data-toggle="${t.id}" ${t.enabled ? 'checked' : ''} aria-label="فعال‌سازی ${t.title}"><span></span></label></div><p class="mt-3 rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-600">${t.text.replace(/\{(\w+)\}/g, '<b class="text-gold-700">{$1}</b>')}</p><div class="mt-3 flex items-center justify-between"><span class="text-2xs text-ink-500">${num(s.smsLog.filter((m) => m.template === t.id).length)} ارسال تاکنون · ${num(smsParts(fillTemplate(t.text, { name: 'نام مشتری', order: 'ZG-1405-000', amount: '0000000' })).parts)} بخش</span><div class="flex gap-1"><button class="btn btn-outline btn-sm" data-preview="${t.id}">پیش‌نمایش</button><button class="btn btn-ghost btn-icon btn-sm" data-tedit="${t.id}" title="ویرایش متن">${icon('edit')}</button></div></div></div>`).join('')}</div>`;
  el.querySelectorAll('[data-toggle]').forEach((t) => t.addEventListener('change', () => { saveTemplate(t.dataset.toggle, { enabled: t.checked }); toast(t.checked ? 'قالب فعال شد' : 'قالب غیرفعال شد'); sms(document.getElementById('app'), params); }));
  el.querySelectorAll('[data-preview]').forEach((b) => b.addEventListener('click', () => { const t = s.templates.find((x) => x.id === b.dataset.preview); const sample = fillTemplate(t.text, { name: 'سارا', order: 'ZG-1405-102', amount: '۱۲٬۵۰۰٬۰۰۰', code: 'ZAR20', collection: 'یلدا' }); openModal({ title: `پیش‌نمایش: ${t.title}`, size: 'sm', body: `<div class="rounded-2xl bg-ink-900 p-4 text-sm leading-7 text-ivory-50">${sample}</div><div class="mt-3 text-xs text-ink-500">${num(sample.length)} کاراکتر · ${num(smsParts(sample).parts)} بخش</div>`, footer: '<button class="btn btn-primary" data-close>بستن</button>', onMount: (api) => (api.root.querySelector('[data-close]').onclick = api.close) }); }));
  el.querySelectorAll('[data-tedit]').forEach((b) => b.addEventListener('click', () => { const t = s.templates.find((x) => x.id === b.dataset.tedit); openModal({ title: `ویرایش قالب: ${t.title}`, size: 'md', body: `<div class="field"><label class="label">متن</label><textarea class="textarea" data-text>${t.text}</textarea><div class="hint">متغیرها: {name} {order} {amount} {code} {collection}</div></div>`, footer: '<button class="btn btn-outline" data-close>انصراف</button><button class="btn btn-primary" data-save>ذخیره</button>', onMount: (api) => { api.root.querySelector('[data-close]').onclick = api.close; api.root.querySelector('[data-save]').onclick = () => { saveTemplate(t.id, { text: api.root.querySelector('[data-text]').value }); api.close(); toast('قالب ذخیره شد'); sms(document.getElementById('app'), params); }; } }); }));
}

