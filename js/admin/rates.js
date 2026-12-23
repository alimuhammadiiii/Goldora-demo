/* قیمت روز بازار (نمایشی): نمایش، تغییر دستی، شبیه‌سازی، تاریخچه و تأثیر بر قیمت محصولات */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { toast, openModal, field, formValues, badge } from '../core/ui.js';
import { updateRate, simulateRates } from '../core/operations.js';
import { deriveRates, calcCustom } from '../pricing/engine.js';
import { rateChange, priceOf, product } from '../core/selectors.js';
import { num, percent, fmtDateTime, relative, weight, toman } from '../core/format.js';
import { parseNum } from '../core/utils.js';

const ui = { hist: 'gold18', calc: { weight: 5, karat: '750' } };
const ORDER = ['gold18', 'gold24', 'mesghal', 'ounce', 'usd', 'silver925', 'silver999'];
const ICONS = { gold18: 'gem', gold24: 'gem', mesghal: 'scale', ounce: 'globe', usd: 'banknote', silver925: 'sparkle', silver999: 'sparkle' };

export function ratesAdmin(root) {
  const s = getState();
  const imp = s.lastRateImpact;
  const hist = [...s.rateHistory].sort((a, b) => new Date(b.at) - new Date(a.at)).filter((h) => h.rateId === ui.hist).slice(0, 25);
  const calc = calcCustom({ metal: ui.calc.karat === '925' ? 'silver' : 'gold', karat: Number(ui.calc.karat), weight: ui.calc.weight, makingType: 'none', makingValue: 0, profitRate: s.settings.defaultProfit, vatRate: s.settings.vatRate }, s.rates);

  root.innerHTML = `
    <div class="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-center gap-3 rounded-2xl border border-amber-200 bg-warning-50 px-4 py-3 text-sm text-warning-700">${icon('alert', 'w-5 h-5 shrink-0')}<div><b>نرخ‌های نمایشی — به بازار واقعی متصل نیست.</b><div class="text-xs">منبع: ${s.settings.rateSource} · آخرین به‌روزرسانی ${relative(s.rates.gold18.updatedAt)}</div></div></div>
      <div class="flex gap-2"><button class="btn btn-outline" data-manual>${icon('edit', 'w-4 h-4')} ثبت نرخ دستی</button><button class="btn btn-gold" data-simulate>${icon('zap', 'w-4 h-4')} شبیه‌سازی نوسان بازار</button></div>
    </div>

    <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      ${ORDER.map((k) => { const r = s.rates[k]; const ch = rateChange(r); const up = ch >= 0; return `<div class="card p-4 transition hover:border-gold-300 md:p-5"><div class="flex items-start justify-between gap-2"><div class="flex items-center gap-2"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-50 text-gold-700">${icon(ICONS[k], 'w-4 h-4')}</span><div><div class="text-sm font-bold">${r.label}</div><div class="text-2xs text-ink-500">${r.unit}</div></div></div><span class="flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${up ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'}">${icon(up ? 'trend-up' : 'trend-down', 'w-3 h-3')}${percent(Math.abs(ch), 1)}</span></div><div class="mt-3 text-2xl font-extrabold tabular text-ink-900">${num(r.value)}</div><div class="mt-1 flex items-center justify-between gap-2 text-2xs text-ink-500"><span>${r.source} · ${relative(r.updatedAt)}</span><button class="link" data-edit="${k}">تغییر نرخ</button></div></div>`; }).join('')}
    </div>

    <div class="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
      <div class="card">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">تأثیر بر قیمت محصولات</h2><div class="mt-0.5 text-xs text-ink-500">با هر تغییر نرخ، قیمت همهٔ محصولات «فرمولی» دوباره محاسبه می‌شود. سفارش‌های تأییدشده و قیمت تثبیت‌شدهٔ آن‌ها تغییر نمی‌کند.</div></div>${imp ? badge(`${num(imp.changed)} محصول به‌روزرسانی شد`, 'green') : ''}</div>
        ${imp ? `<div class="overflow-x-auto"><table class="tbl min-w-[560px]"><thead><tr><th>محصول</th><th>وزن / عیار</th><th class="text-end">قیمت قبلی</th><th class="text-end">قیمت جدید</th><th class="text-end">تغییر</th></tr></thead><tbody>${imp.items.slice(0, 8).map((i) => { const p = product(i.productId, s); return `<tr><td class="font-semibold">${i.name}</td><td class="text-xs text-ink-500 whitespace-nowrap">${p ? weight(p.weight) + ' · ' + (p.metal === 'silver' ? 'نقره' : p.karat === 999 ? '۲۴ عیار' : p.karat === 875 ? '۲۱ عیار' : '۱۸ عیار') : ''}</td><td class="text-end tabular text-ink-500">${num(i.oldTotal)}</td><td class="text-end font-bold tabular">${num(i.newTotal)}</td><td class="text-end font-bold tabular ${i.change >= 0 ? 'text-danger-600' : 'text-success-600'}">${i.change >= 0 ? '+' : ''}${percent(i.change, 1)}</td></tr>`; }).join('')}</tbody></table></div><div class="border-t border-ink-100 px-5 py-3 text-xs text-ink-500">${imp.items.length > 8 ? `و ${num(imp.items.length - 8)} محصول دیگر… ` : ''}افزایش: ${num(imp.up)} · کاهش: ${num(imp.down)} · بیشترین تغییر: ${imp.maxChange >= 0 ? '+' : ''}${percent(imp.maxChange, 1)} · ${fmtDateTime(imp.at)}</div>` : `<div class="p-8 text-center text-sm text-ink-500">هنوز نرخي تغییر نکرده است. با «شبیه‌سازی نوسان» یا تغییر دستی، تأثیر آن را این‌جا ببینید.</div>`}
      </div>
      <div class="card p-5">
        <h2 class="text-base font-extrabold">محاسبهٔ سریع ارزش طلای خام</h2>
        <div class="mt-4 grid grid-cols-2 gap-3">${field({ name: 'weight', label: 'وزن (گرم)', type: 'number', value: ui.calc.weight, min: 0.01, step: 0.01, cls: 'calc' })}${field({ name: 'karat', label: 'عیار', type: 'select', value: ui.calc.karat, options: [['750', 'طلای ۱۸ عیار'], ['875', 'طلای ۲۱ عیار'], ['999', 'طلای ۲۴ عیار'], ['925', 'نقره ۹۲۵']].map(([v, l]) => ({ value: v, label: l })), cls: 'calc' })}</div>
        <dl class="mt-4 space-y-2 text-sm" data-calc-result>${calcRows(calc)}</dl>
      </div>
    </div>

    <div class="card mt-4">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4"><div><h2 class="text-base font-extrabold">تاریخچهٔ تغییرات نرخ</h2><div class="text-xs text-ink-500">منبع و ثبت‌کنندهٔ هر تغییر مشخص است</div></div><div class="no-scrollbar flex gap-2 overflow-x-auto">${ORDER.map((k) => `<button class="chip ${ui.hist === k ? 'chip-active' : ''}" data-hist="${k}">${s.rates[k].label}</button>`).join('')}</div></div>
      <div class="overflow-x-auto"><table class="tbl min-w-[640px]"><thead><tr><th>زمان</th><th>نرخ</th><th class="text-end">مقدار قبلی</th><th class="text-end">مقدار جدید</th><th class="text-end">تغییر</th><th>منبع</th><th>ثبت‌کننده</th></tr></thead><tbody>${hist.map((h) => { const d = h.newValue - h.oldValue; return `<tr><td class="whitespace-nowrap text-xs text-ink-500">${fmtDateTime(h.at)}<div class="text-2xs">${relative(h.at)}</div></td><td class="font-semibold">${s.rates[h.rateId]?.label}</td><td class="text-end tabular text-ink-500">${num(h.oldValue)}</td><td class="text-end font-bold tabular">${num(h.newValue)}</td><td class="text-end font-bold tabular ${d >= 0 ? 'text-danger-600' : 'text-success-600'}">${d >= 0 ? '+' : '−'}${percent(Math.abs(h.oldValue ? (d / h.oldValue) * 100 : 0), 2)}</td><td class="text-xs">${h.source}</td><td class="text-xs text-ink-500">${h.by || '—'}</td></tr>`; }).join('')}</tbody></table></div>
    </div>`;

  root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editModal(s, b.dataset.edit)));
  root.querySelector('[data-manual]').addEventListener('click', () => manualModal(s));
  root.querySelector('[data-simulate]').addEventListener('click', () => {
    const r = simulateRates();
    toast(`قیمت ${num(r.impact.changed)} محصول دوباره محاسبه شد (بیشترین تغییر ${r.impact.maxChange >= 0 ? '+' : ''}${percent(r.impact.maxChange, 1)}). سفارش‌های تأییدشده بدون تغییر ماندند.`, 'info', { title: 'نوسان شبیه‌سازی‌شده اعمال شد', duration: 5000 });
  });
  root.querySelectorAll('[data-hist]').forEach((b) => b.addEventListener('click', () => { ui.hist = b.dataset.hist; ratesAdmin(root); }));
  root.querySelectorAll('.calc').forEach((el) => el.addEventListener('input', () => {
    ui.calc.weight = parseNum(root.querySelector('[name=weight]').value) || 0;
    ui.calc.karat = root.querySelector('[name=karat]').value;
    const c = calcCustom({ metal: ui.calc.karat === '925' ? 'silver' : 'gold', karat: Number(ui.calc.karat), weight: ui.calc.weight, makingType: 'none', makingValue: 0, profitRate: s.settings.defaultProfit, vatRate: s.settings.vatRate }, s.rates);
    root.querySelector('[data-calc-result]').innerHTML = calcRows(c);
  }));
}
const calcRows = (c) => [['وزن معادل ۷۵۰', c.eqWeight ? weight(c.eqWeight) : '—'], ['ارزش طلای خام', toman(c.raw)], ['با سود و مالیات (بدون اجرت)', toman(c.total)]].map(([k, v]) => `<div class="flex justify-between gap-3"><dt class="text-ink-500">${k}</dt><dd class="font-bold tabular">${v}</dd></div>`).join('');

function editModal(s, rateId) {
  const r = s.rates[rateId];
  const d = deriveRates(r.value, s.rates.usd.value, s.rates.ounce.value);
  openModal({
    title: `تغییر نرخ ${r.label}`, subtitle: `مقدار فعلی: ${num(r.value)} ${r.unit} · نرخ نمایشی`, size: 'md',
    body: `<form data-rate class="grid gap-4">${field({ name: 'value', label: `مقدار جدید (${r.unit})`, type: 'number', value: r.value, min: 1, required: true, hint: 'قیمت همهٔ محصولات وابسته بلافاصله دوباره محاسبه می‌شود' })}${field({ name: 'note', label: 'توضیح (اختیاری)', placeholder: 'مثلاً به‌روزرسانی ساعت ۱۴ میزانه' })}
      ${rateId === 'gold18' ? `<label class="flex items-start gap-3 rounded-xl bg-ivory-50 p-3 text-sm"><input type="checkbox" name="cascade" class="mt-1 accent-ink-900" checked><span>نرخ‌های وابسته هم به‌روزرسانی شوند:<div class="mt-1 text-xs text-ink-500">طلای ۲۴ عیار → ${num(d.gold24)} · مثقال → ${num(d.mesghal)}</div></span></label>` : ''}
      <div class="rounded-xl bg-ivory-50 p-3 text-xs leading-6 text-ink-500">${icon('lock', 'w-4 h-4 inline ms-1 -mt-0.5 text-gold-600')} سفارش‌های ثبت‌شده قیمت تثبیت‌شدهٔ خود را نگه می‌دارند و تغییری نمی‌کنند.</div></form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>ثبت نرخ و محاسبهٔ مجدد قیمت‌ها</button>`,
    onMount(api) {
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        const v = formValues(api.root.querySelector('[data-rate]'));
        const res = updateRate(rateId, parseNum(v.value), { note: v.note, cascade: rateId === 'gold18' && v.cascade === 'on' });
        if (!res.ok) { toast(res.message, 'error'); return; }
        api.close();
        toast(`${num(res.impact.changed)} محصول قیمت جدید گرفتند؛ بیشترین تغییر ${res.impact.maxChange >= 0 ? '+' : ''}${percent(res.impact.maxChange, 1)}. سفارش‌ها بدون تغییر ماندند.`, 'success', { title: 'نرخ ثبت شد و قیمت‌ها به‌روزرسانی شد', duration: 5000 });
      };
    },
  });
}

function manualModal(s) {
  openModal({
    title: 'ثبت دستی نرخ‌ها', subtitle: 'فقط نرخ‌هایی که تغییر کرده‌اند اعمال می‌شوند', size: 'lg',
    body: `<form data-rates class="grid gap-4 sm:grid-cols-2">${ORDER.map((k) => field({ name: k, label: `${s.rates[k].label} (${s.rates[k].unit})`, type: 'number', value: s.rates[k].value, min: 1 })).join('')}</form>`,
    footer: `<button class="btn btn-outline" data-cancel>انصراف</button><button class="btn btn-primary" data-save>اعمال نرخ‌های تغییرکرده</button>`,
    onMount(api) {
      api.root.querySelector('[data-cancel]').onclick = api.close;
      api.root.querySelector('[data-save]').onclick = () => {
        const v = formValues(api.root.querySelector('[data-rates]'));
        const changed = ORDER.filter((k) => parseNum(v[k]) > 0 && parseNum(v[k]) !== s.rates[k].value);
        if (!changed.length) { toast('هیچ نرخی تغییر نکرده است', 'warning'); return; }
        api.close();
        let last = null;
        changed.forEach((k) => { last = updateRate(k, parseNum(v[k])); });
        toast(`${num(changed.length)} نرخ ثبت شد و قیمت ${num(last.impact.changed)} محصول به‌روزرسانی شد. سفارش‌ها بدون تغییر ماندند.`, 'success', { duration: 5000 });
      };
    },
  });
}
