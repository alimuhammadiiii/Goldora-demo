/* اجزای رابط مشترک: توست، مودال، کشو، بدge، حالت خالی، فیلدها و انتخاب تاریخ شمسی */
import { icon } from './icons.js';
import { escapeHtml, loadImageFile, initials } from './utils.js';
import { JALALI_MONTHS, monthLength, toJalali, faDigits, enDigits } from './format.js';
import { ORDER_STATUSES, CUSTOMER_GROUPS, STOCK_STATES } from './selectors.js';

/* ---------- توست ---------- */
export function toast(message, type = 'success', { duration = 3400, title } = {}) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex w-full max-w-sm flex-col items-stretch gap-2 px-4 pointer-events-none';
    document.body.appendChild(root);
  }
  const cfg = { success: ['check-circle', 'text-success-100'], error: ['x-circle', 'text-danger-100'], info: ['info', 'text-info-100'], warning: ['alert', 'text-warning-100'] }[type] || ['info', 'text-ivory-50'];
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.className = 'pointer-events-auto flex items-start gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-ivory-50 shadow-pop animate-slide-up transition-all duration-200';
  el.innerHTML = `<span class="${cfg[1]} mt-1">${icon(cfg[0], 'w-5 h-5')}</span><div class="flex-1 text-sm leading-6">${title ? `<div class="mb-0.5 font-bold">${escapeHtml(title)}</div>` : ''}<div>${escapeHtml(message)}</div></div><button class="mt-1 text-ivory-50/60 hover:text-ivory-50" aria-label="بستن">${icon('close', 'w-4 h-4')}</button>`;
  root.appendChild(el);
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; setTimeout(() => el.remove(), 220); };
  el.querySelector('button').onclick = close;
  setTimeout(close, duration);
}

/* ---------- مودال و کشو ---------- */
export function closeModal() {
  const r = document.getElementById('modal-root');
  if (r) r.innerHTML = '';
  document.body.style.overflow = '';
}
export function openModal({ title, subtitle, body, footer = '', size = 'md', onMount, onClose, closable = true }) {
  closeModal();
  const root = document.getElementById('modal-root');
  const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl', full: 'sm:max-w-6xl' };
  root.innerHTML = `
    <div class="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4">
      <div class="absolute inset-0 bg-ink-950/50 backdrop-blur-[2px] animate-fade" data-close></div>
      <div role="dialog" aria-modal="true" aria-label="${escapeHtml(title || 'پنجره')}" class="relative flex max-h-[92vh] w-full flex-col bg-white shadow-pop sm:max-h-[88vh] sm:animate-scale-in sm:rounded-3xl ${sizes[size] || sizes.md} animate-slide-up rounded-t-3xl">
        <div class="flex items-start justify-between gap-4 border-b border-ink-100 px-5 pb-4 pt-5">
          <div class="min-w-0"><h2 class="text-lg font-bold">${title || ''}</h2>${subtitle ? `<p class="mt-0.5 text-sm text-ink-500">${subtitle}</p>` : ''}</div>
          ${closable ? `<button class="btn btn-ghost btn-icon btn-sm -me-2 -mt-1 shrink-0" data-close aria-label="بستن">${icon('close')}</button>` : ''}
        </div>
        <div class="flex-1 overflow-y-auto px-5 py-4" data-modal-body>${body}</div>
        ${footer ? `<div class="flex flex-wrap justify-end gap-2 border-t border-ink-100 bg-ivory-50/60 px-5 py-4 safe-b sm:rounded-b-3xl">${footer}</div>` : ''}
      </div>
    </div>`;
  const prevFocus = document.activeElement;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.innerHTML = '';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    prevFocus?.focus?.();
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape' && closable) close(); };
  root.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  document.body.style.overflow = 'hidden';
  const api = { root, body: root.querySelector('[data-modal-body]'), close };
  onMount?.(api);
  setTimeout(() => { const f = api.body.querySelector('input:not([type=hidden]),select,textarea'); f?.focus?.(); }, 60);
  return api;
}

export function confirmDialog({ title, message, confirmText = 'تأیید می‌کنم', cancelText = 'انصراف', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    openModal({
      title, size: 'sm',
      body: `<p class="text-sm leading-7 text-ink-600">${message}</p>`,
      footer: `<button class="btn btn-outline" data-no>${cancelText}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-yes>${confirmText}</button>`,
      onClose: () => { if (!answered) resolve(false); },
      onMount(api) {
        api.root.querySelector('[data-no]').onclick = () => { answered = true; api.close(); resolve(false); };
        api.root.querySelector('[data-yes]').onclick = () => { answered = true; api.close(); resolve(true); };
      },
    });
  });
}

export function closeDrawer() {
  const r = document.getElementById('drawer-root');
  if (r) r.innerHTML = '';
  document.body.style.overflow = '';
}
export function openDrawer({ title, subtitle, body, footer = '', onMount, onClose }) {
  closeDrawer();
  const root = document.getElementById('drawer-root');
  root.innerHTML = `
    <div class="fixed inset-0 z-[80]">
      <div class="absolute inset-0 bg-ink-950/40 animate-fade" data-close></div>
      <aside role="dialog" aria-modal="true" aria-label="${escapeHtml(title || '')}" class="absolute inset-y-0 start-0 flex w-full flex-col bg-ivory-50 shadow-pop sm:max-w-xl animate-slide-end">
        <div class="flex items-start justify-between gap-4 border-b border-ink-100 bg-white px-5 pb-4 pt-5">
          <div class="min-w-0"><h2 class="text-lg font-bold">${title || ''}</h2>${subtitle ? `<p class="mt-0.5 text-sm text-ink-500">${subtitle}</p>` : ''}</div>
          <button class="btn btn-ghost btn-icon btn-sm -me-2 -mt-1 shrink-0" data-close aria-label="بستن">${icon('close')}</button>
        </div>
        <div class="flex-1 overflow-y-auto px-5 py-4" data-drawer-body>${body}</div>
        ${footer ? `<div class="flex flex-wrap justify-end gap-2 border-t border-ink-100 bg-white px-5 py-4 safe-b">${footer}</div>` : ''}
      </aside>
    </div>`;
  let closed = false;
  const close = () => { if (closed) return; closed = true; root.innerHTML = ''; document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  root.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  document.body.style.overflow = 'hidden';
  const api = { root, body: root.querySelector('[data-drawer-body]'), close };
  onMount?.(api);
  return api;
}

/* ---------- اجزای کوچک ---------- */
export const badge = (text, tone = 'gray', cls = '') => `<span class="badge badge-${tone} ${cls}">${text}</span>`;
export const statusBadge = (status) => badge(ORDER_STATUSES[status]?.label || status, ORDER_STATUSES[status]?.tone || 'gray');
export const groupBadge = (group) => badge(CUSTOMER_GROUPS[group]?.label || group, CUSTOMER_GROUPS[group]?.tone || 'gray');
export const stockBadge = (state) => badge(STOCK_STATES[state]?.label || state, STOCK_STATES[state]?.tone || 'gray');
export const avatar = (name, cls = 'h-10 w-10 text-sm') => `<span class="avatar ${cls}" aria-hidden="true">${escapeHtml(initials(name))}</span>`;
export const spinner = (cls = 'w-5 h-5') => `<svg class="animate-spin ${cls}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity=".2" stroke-width="3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

export function emptyState({ iconName = 'box', title, text = '', action = '' }) {
  return `<div class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white/60 px-6 py-12 text-center animate-fade">
    <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-ivory-100 text-gold-600">${icon(iconName, 'w-7 h-7')}</div>
    <h3 class="text-base font-bold">${title}</h3>
    ${text ? `<p class="mt-1 max-w-sm text-sm leading-6 text-ink-500">${text}</p>` : ''}
    ${action ? `<div class="mt-5">${action}</div>` : ''}
  </div>`;
}

export function pageHead({ title, subtitle = '', actions = '' }) {
  return `<div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div><h1 class="text-xl font-extrabold md:text-2xl">${title}</h1>${subtitle ? `<p class="mt-1 text-sm text-ink-500">${subtitle}</p>` : ''}</div>
    ${actions ? `<div class="flex flex-wrap gap-2">${actions}</div>` : ''}
  </div>`;
}

export function statCard({ label, value, sub = '', iconName, tone = 'ink', href, subTone = 'ink' }) {
  const inner = `<div class="flex items-start justify-between gap-3">
      <div class="min-w-0"><div class="text-xs font-semibold text-ink-500">${label}</div><div class="mt-1.5 text-xl font-extrabold tabular text-ink-900 md:text-2xl">${value}</div>${sub ? `<div class="mt-1 text-xs font-medium text-${subTone}-500">${sub}</div>` : ''}</div>
      ${iconName ? `<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-${tone}-50 text-${tone}-600">${icon(iconName, 'w-5 h-5')}</span>` : ''}</div>`;
  return href ? `<a href="${href}" class="card p-4 transition hover:-translate-y-0.5 hover:shadow-lift md:p-5">${inner}</a>` : `<div class="card p-4 md:p-5">${inner}</div>`;
}

export const trendIcon = (v) => (v == null ? '' : v >= 0 ? icon('trend-up', 'w-4 h-4') : icon('trend-down', 'w-4 h-4'));
export const trendTone = (v) => (v == null ? 'text-ink-500' : v >= 0 ? 'text-success-600' : 'text-danger-600');

/* ---------- فیلدهای فرم ---------- */
export function field({ name, label, value = '', type = 'text', placeholder = '', hint = '', required = false, options = [], min, max, step, attrs = '', cls = '', readonly = false, rows = 4 }) {
  const req = required ? '<span class="text-danger-500 ms-1">*</span>' : '';
  const common = `name="${name}" id="f_${name}" ${required ? 'required' : ''} ${readonly ? 'readonly' : ''} ${attrs}`;
  let input = '';
  if (type === 'select') input = `<select ${common} class="select ${cls}">${options.map((o) => `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(value ?? '') ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}</select>`;
  else if (type === 'textarea') input = `<textarea ${common} rows="${rows}" placeholder="${placeholder}" class="textarea ${cls}">${escapeHtml(value)}</textarea>`;
  else input = `<input ${common} type="${type}" value="${escapeHtml(value)}" placeholder="${placeholder}" ${min != null ? `min="${min}"` : ''} ${max != null ? `max="${max}"` : ''} ${step != null ? `step="${step}"` : ''} class="input ${cls}">`;
  return `<div class="field" data-field="${name}"><label class="label" for="f_${name}">${label}${req}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="error hidden" data-error></div></div>`;
}

export function showFieldError(root, name, message) {
  const f = root.querySelector(`[data-field="${name}"]`);
  if (!f) return;
  f.querySelector('[data-error]').textContent = message;
  f.querySelector('[data-error]').classList.remove('hidden');
  const input = f.querySelector('input,select,textarea');
  input?.classList.add('input-invalid');
}
export function clearFieldErrors(root) {
  root.querySelectorAll('[data-field]').forEach((f) => { f.querySelector('[data-error]')?.classList.add('hidden'); f.querySelector('input,select,textarea')?.classList.remove('input-invalid'); });
}

/** سه انتخاب سال/ماه/روز شمسی؛ مقدار به شکل "YYYY/MM/DD" */
export function jalaliSelects(name, value, { label = 'تاریخ', required = false, hint = '', withEmpty = true } = {}) {
  const today = toJalali(new Date());
  const has = !!value;
  const [vy, vm, vd] = has ? String(value).split('/').map(Number) : [today.jy, today.jm, today.jd];
  const years = [today.jy - 1, today.jy, today.jy + 1];
  const len = monthLength(vy, vm);
  return `<div class="field" data-field="${name}">
    <label class="label">${label}${required ? '<span class="text-danger-500 ms-1">*</span>' : ''}</label>
    <div class="grid grid-cols-3 gap-2" data-jalali>
      <select class="select" data-part="y" aria-label="سال">${withEmpty && !required ? `<option value="" ${has ? '' : 'selected'}>—</option>` : ''}${years.map((y) => `<option value="${y}" ${has && y === vy ? 'selected' : ''}>${faDigits(y)}</option>`).join('')}</select>
      <select class="select" data-part="m" aria-label="ماه" ${has ? '' : 'disabled'}>${JALALI_MONTHS.map((m, i) => `<option value="${i + 1}" ${has && i + 1 === vm ? 'selected' : ''}>${m}</option>`).join('')}</select>
      <select class="select" data-part="d" aria-label="روز" ${has ? '' : 'disabled'}>${Array.from({ length: len }, (_, i) => `<option value="${i + 1}" ${has && i + 1 === vd ? 'selected' : ''}>${faDigits(i + 1)}</option>`).join('')}</select>
    </div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
}
export function mountJalali(root) {
  root.querySelectorAll('[data-jalali]').forEach((wrap) => {
    const y = wrap.querySelector('[data-part=y]');
    const m = wrap.querySelector('[data-part=m]');
    const d = wrap.querySelector('[data-part=d]');
    const fill = () => {
      const len = monthLength(Number(y.value) || toJalali(new Date()).jy, Number(m.value) || 1);
      const cur = Number(d.value) || 1;
      d.innerHTML = Array.from({ length: len }, (_, i) => `<option value="${i + 1}" ${i + 1 === cur ? 'selected' : ''}>${faDigits(i + 1)}</option>`).join('');
    };
    const toggle = () => { const on = !!y.value; m.disabled = !on; d.disabled = !on; };
    y.addEventListener('change', () => { toggle(); fill(); });
    m.addEventListener('change', fill);
  });
}
export function readJalali(root, name) {
  const wrap = root.querySelector(`[data-field="${name}"] [data-jalali]`);
  if (!wrap) return null;
  const y = wrap.querySelector('[data-part=y]').value;
  const m = wrap.querySelector('[data-part=m]').value;
  const d = wrap.querySelector('[data-part=d]').value;
  if (!y || !m || !d) return null;
  return `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
}
export const fmtJalaliStr = (s) => (s ? s.split('/').map((x) => faDigits(x)).join('/') : '—');

/** انتخاب تصویر: پیش‌نمایش + ورودی فایل + فیلد مخفی (dataURL یا مسیر) */
export function imagePicker(name, current = '') {
  return `<div class="field" data-field="${name}"><label class="label">تصویر</label>
    <div class="flex items-center gap-4">
      <img src="${escapeHtml(current || 'assets/img/placeholder.svg')}" alt="" class="h-24 w-24 rounded-2xl border border-ink-100 object-cover bg-ivory-100" data-img-preview onerror="this.src='assets/img/placeholder.svg'">
      <div class="flex-1">
        <input type="hidden" name="${name}" value="${escapeHtml(current)}" data-img-value>
        <label class="btn btn-outline btn-sm cursor-pointer">${icon('upload', 'w-4 h-4')} انتخاب تصویر<input type="file" accept="image/*" class="hidden" data-img-file></label>
        <button type="button" class="btn btn-ghost btn-sm" data-img-clear>حذف</button>
        <div class="hint">JPG یا PNG؛ به‌صورت خودکار کوچک می‌شود.</div>
      </div>
    </div></div>`;
}
export function mountImagePicker(root) {
  root.querySelectorAll('[data-img-file]').forEach((input) => {
    const wrap = input.closest('[data-field]');
    const preview = wrap.querySelector('[data-img-preview]');
    const value = wrap.querySelector('[data-img-value]');
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      try { const url = await loadImageFile(file, 1000, 0.82); preview.src = url; value.value = url; toast('تصویر بارگذاری شد'); }
      catch (e) { toast(e.message, 'error'); }
    });
    wrap.querySelector('[data-img-clear]')?.addEventListener('click', () => { preview.src = 'assets/img/placeholder.svg'; value.value = ''; input.value = ''; });
  });
}

export function toggleSwitch(name, checked, label = '', attrs = '') {
  return `<label class="flex items-center gap-3 cursor-pointer">${label ? `<span class="text-sm font-medium text-ink-700">${label}</span>` : ''}
    <span class="switch"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${attrs}><span></span></span></label>`;
}

export function formValues(form) {
  const out = {};
  new FormData(form).forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
  form.querySelectorAll('input[type=checkbox]:not([checked])').forEach((c) => { if (!(c.name in out)) out[c.name] = ''; });
  return out;
}

export const debounceInput = (el, fn, ms = 200) => {
  let t;
  el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => fn(el.value), ms); });
};

export { faDigits, enDigits, JALALI_MONTHS };
