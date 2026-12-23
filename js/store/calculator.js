/* محاسبه‌گر قیمت طلا برای مشتری */
import { getState } from '../core/state.js';
import { icon } from '../core/icons.js';
import { calcCustom } from '../pricing/engine.js';
import { num, toman, percent } from '../core/format.js';
import { parseNum } from '../core/utils.js';

const KARATS = [
  ['750', 'طلای ۱۸ عیار (۷۵۰)'], ['875', 'طلای ۲۱ عیار (۸۷۵)'], ['999', 'طلای ۲۴ عیار (۹۹۹)'], ['925', 'نقره ۹۲۵'], ['999s', 'نقره ۹۹۹'],
];

export function calculator(root) {
  const s = getState();
  const set = s.settings;
  root.innerHTML = `
    <section class="border-b border-ink-100 bg-white"><div class="container-shell py-6 md:py-8"><div class="eyebrow">ابزار قیمت‌گذاری</div><h1 class="mt-2 text-2xl font-extrabold md:text-3xl">محاسبه‌گر قیمت طلا</h1><p class="mt-2 max-w-2xl text-sm leading-7 text-ink-500">وزن، عیار و اجرت را وارد کنید؛ هر جزء قیمت بر اساس نرخ‌های نمایشی روز جداگانه محاسبه می‌شود.</p></div></section>
    <section class="container-shell py-8 md:py-10">
      <div class="grid gap-6 lg:grid-cols-[1fr_1fr] lg:gap-10">
        <form class="card p-5 md:p-7" data-calc>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="field"><label class="label" for="c_w">وزن (گرم)</label><input id="c_w" name="weight" type="number" inputmode="decimal" step="0.01" min="0.1" value="4.5" class="input"><div class="hint">مثلاً ۴٫۵ گرم</div></div>
            <div class="field"><label class="label" for="c_k">عیار</label><select id="c_k" name="karat" class="select">${KARATS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
            <div class="field sm:col-span-2"><label class="label" for="c_mt">نوع اجرت ساخت</label><select id="c_mt" name="makingType" class="select"><option value="percent">درصدی — درصدی از ارزش طلای خام</option><option value="perGram">گرمی — تومان برای هر گرم</option><option value="fixed">ثابت — مبلغ ثابت</option><option value="none">بدون اجرت</option></select></div>
            <div class="field" data-making><label class="label" for="c_mv">مقدار اجرت</label><input id="c_mv" name="makingValue" type="number" inputmode="decimal" step="0.1" value="12" class="input"><div class="hint" data-making-hint>۱۲٪ از طلای خام</div></div>
            <div class="field"><label class="label" for="c_p">سود فروشنده (٪)</label><input id="c_p" name="profitRate" type="number" inputmode="decimal" step="0.5" min="0" value="${set.defaultProfit}" class="input"></div>
            <div class="field"><label class="label" for="c_v">نرخ مالیات (٪)</label><input id="c_v" name="vatRate" type="number" inputmode="decimal" step="0.5" min="0" value="${(set.vatRate * 100).toFixed(0)}" class="input"><div class="hint">نرخ نمایشی؛ در پنل مدیریت قابل تغییر است</div></div>
          </div>
          <div class="mt-5 flex flex-wrap gap-2"><span class="text-xs font-semibold text-ink-500">نمونه‌های سریع:</span><button type="button" class="chip" data-preset="ring">انگشتر ۳ گرم</button><button type="button" class="chip" data-preset="chain">زنجیر ۶ گرم</button><button type="button" class="chip" data-preset="bar">پلاک ۵ گرمی بدون اجرت</button><button type="button" class="chip" data-preset="silver">نقره ۱۰ گرمی</button></div>
        </form>
        <div class="card sticky top-40 self-start p-5 md:p-7" data-result></div>
      </div>
      <div class="mt-8 grid gap-3 sm:grid-cols-3">${[['info', 'نرخ‌ها نمایشی‌اند', 'این ابزار به بازار واقعی متصل نیست و اعداد آن آزمایشی است.'], ['lock', 'قیمت سفارش تثبیت می‌شود', 'قیمت درخواست شما در لحظهٔ ثبت ثبت می‌شود و با نوسان نرخ عوض نمی‌شود.'], ['percent', 'گرد کردن', 'قیمت نهایی به نزدیک‌ترین هزار تومان گرد می‌شود.']].map(([ic, t, d]) => `<div class="card flex gap-3 p-4"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">${icon(ic, 'w-4 h-4')}</span><div><div class="text-sm font-bold">${t}</div><div class="mt-0.5 text-xs leading-5 text-ink-500">${d}</div></div></div>`).join('')}</div>
    </section>`;

  const form = root.querySelector('[data-calc]');
  const result = root.querySelector('[data-result]');
  const update = () => {
    const f = new FormData(form);
    const kv = String(f.get('karat'));
    const metal = kv.endsWith('s') ? 'silver' : kv === '925' ? 'silver' : 'gold';
    const karat = Number(kv.replace('s', ''));
    const input = { metal, karat, weight: Math.max(0, parseNum(f.get('weight'))), makingType: f.get('makingType'), makingValue: parseNum(f.get('makingValue')), profitRate: parseNum(f.get('profitRate')), vatRate: parseNum(f.get('vatRate')) / 100 };
    const r = calcCustom(input, s.rates);
    const rate = s.rates[r.rateKey];
    const mt = { percent: `${num(input.makingValue)}٪ از طلای خام`, perGram: `${num(input.makingValue)} تومان برای هر گرم`, fixed: `${num(input.makingValue)} تومان ثابت`, none: 'بدون اجرت' }[input.makingType];
    const mv = form.querySelector('[data-making]');
    mv.style.display = input.makingType === 'none' ? 'none' : '';
    form.querySelector('[data-making-hint]').textContent = mt;
    result.innerHTML = `
      <div class="text-xs font-semibold text-ink-500">قیمت نهایی تخمینی</div>
      <div class="mt-1 flex flex-wrap items-baseline gap-2"><span class="text-3xl font-extrabold tabular text-ink-900">${num(r.total)}</span><span class="text-sm text-ink-500">تومان</span></div>
      <div class="mt-1 text-2xs text-ink-500">بر اساس ${rate.label} ${num(r.rateValue)} ${rate.unit} — نرخ نمایشی</div>
      <dl class="mt-5 space-y-2.5 text-sm">${[['وزن معادل ۷۵۰', r.eqWeight ? `${num(r.eqWeight, 2)} گرم` : '—'], ['ارزش طلای خام', toman(r.raw)], ['اجرت ساخت', toman(r.making)], [`سود فروشنده (${percent(input.profitRate)})`, toman(r.profit)], [`مالیات (${percent(input.vatRate * 100)})`, toman(r.tax)]].map(([k, v]) => `<div class="flex items-center justify-between gap-3"><dt class="text-ink-500">${k}</dt><dd class="font-semibold tabular">${v}</dd></div>`).join('')}</dl>
      ${r.round ? `<div class="mt-2 flex items-center justify-between text-xs text-ink-500"><span>گرد کردن</span><span class="tabular">${r.round > 0 ? '+' : ''}${num(r.round)} تومان</span></div>` : ''}
      <div class="mt-5 rounded-xl bg-ivory-100/70 p-3 text-xs leading-6 text-ink-600">${icon('info', 'w-4 h-4 inline ms-1 -mt-0.5 text-gold-600')} سهم هر جزء: طلای خام ${percent((r.raw / r.total) * 100)}، اجرت ${percent((r.making / r.total) * 100)}، سود ${percent((r.profit / r.total) * 100)}، مالیات ${percent((r.tax / r.total) * 100)}</div>
      <a href="#/products" class="btn btn-primary mt-5 w-full">دیدن محصولات با قیمت روز</a>`;
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => { e.preventDefault(); update(); });
  const presets = { ring: { weight: 3, karat: '750', makingType: 'percent', makingValue: 14 }, chain: { weight: 6, karat: '750', makingType: 'percent', makingValue: 9 }, bar: { weight: 5, karat: '750', makingType: 'none', makingValue: 0 }, silver: { weight: 10, karat: '925', makingType: 'percent', makingValue: 25 } };
  root.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => { Object.assign(form, {}); const pr = presets[b.dataset.preset]; form.weight.value = pr.weight; form.karat.value = pr.karat; form.makingType.value = pr.makingType; form.makingValue.value = pr.makingValue; update(); }));
  update();
}
