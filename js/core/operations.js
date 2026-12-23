/* عملیات کسب‌وکار — تمام تغییرات وضعیت از این‌جا می‌گذرد تا موجودی، سفارش، قیمت و فعالیت‌ها همیشه هماهنگ بمانند */
import { setState, setStateSilent, getState } from './state.js';
import { uid, sum } from './utils.js';
import { calcPrice, deriveRates } from '../pricing/engine.js';
import { toJalali, num } from './format.js';
import { ORDER_STATUSES, HOLD_STATUSES, PENDING_STATUSES, product, availableOf, fillTemplate } from './selectors.js';

export function logActivity(s, type, text, link = null) {
  s.activities.unshift({ id: uid('act'), type, text, at: new Date().toISOString(), link });
  if (s.activities.length > 80) s.activities.length = 80;
}

function pushAutoSms(s, templateKey, order) {
  const t = s.templates.find((x) => x.id === templateKey);
  if (!t || !t.enabled) return;
  const first = (order.customerName || '').split(' ')[0];
  const text = fillTemplate(t.text, { name: first, order: order.code, amount: num(order.total) });
  s.smsLog.push({ id: uid('sms'), campaignId: null, template: templateKey, title: t.title, message: text, recipients: [order.customerId].filter(Boolean), recipientCount: 1, parts: Math.ceil(text.length / 70) || 1, cost: s.settings.smsCost, at: new Date().toISOString(), status: 'delivered', delivered: 1, failed: 0, channel: 'auto', orderId: order.id });
}

const nowIso = () => new Date().toISOString();

/** ثبت درخواست خرید یا رزرو از سمت فروشگاه */
export function createOrder({ product: p, qty = 1, kind = 'buy', name, phone, note = '', fulfillment = 'delivery', channel = 'store' }) {
  const s = getState();
  if (!p) return { ok: false, message: 'محصول پیدا نشد' };
  if (kind === 'reserve' && availableOf(p, s) < qty) return { ok: false, message: 'موجودی قابل فروش این محصول کافی نیست' };
  let created = null;
  setState((st) => {
    let c = st.customers.find((x) => x.phone === phone);
    if (!c) {
      c = { id: uid('c'), name, phone, groupOverride: null, birthday: null, interests: [p.categoryId], note: '', createdAt: nowIso() };
      st.customers.unshift(c);
    } else {
      if (name) c.name = name;
      if (!c.interests.includes(p.categoryId)) c.interests.push(p.categoryId);
    }
    const price = calcPrice(p, st.rates, st.settings);
    const status = kind === 'reserve' ? 'reserved' : 'new';
    const j = toJalali(new Date());
    created = {
      id: uid('o'), code: `ZG-${j.jy}-${String(st.orders.length + 1).padStart(3, '0')}`, customerId: c.id, customerName: name, phone,
      items: [{ productId: p.id, name: p.name, image: p.image, weight: p.weight, karat: p.karat, qty, unitPrice: price.total, pricing: price }],
      total: price.total * qty, weight: p.weight * qty, status, kind, channel, createdAt: nowIso(), updatedAt: nowIso(),
      history: [{ status, at: nowIso(), by: channel === 'store' ? 'فروشگاه آنلاین' : 'مدیر فروشگاه', note: '' }], note, fulfillment, rateAtOrder: st.rates.gold18.value,
    };
    st.orders.push(created);
    pushAutoSms(st, 'orderCreated', created);
    logActivity(st, 'order', `سفارش ${created.code} برای ${name} ثبت شد`, `#/orders/${created.id}`);
  });
  return { ok: true, order: created };
}

/** تغییر وضعیت سفارش با کنترل موجودی و ثبت تاریخچه */
export function setOrderStatus(orderId, status, { by = 'مدیر فروشگاه', note = '' } = {}) {
  const s = getState();
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return { ok: false, message: 'سفارش پیدا نشد' };
  if (o.status === status) return { ok: false, message: 'سفارش در همین وضعیت است' };
  if (o.status === 'completed') return { ok: false, message: 'سفارش تکمیل‌شده قابل تغییر نیست' };
  if (!ORDER_STATUSES[status]) return { ok: false, message: 'وضعیت نامعتبر است' };
  const willHold = HOLD_STATUSES.includes(status) && !HOLD_STATUSES.includes(o.status);
  for (const it of o.items) {
    const p = product(it.productId, s);
    if (!p) continue;
    if (status === 'completed' && p.stock < it.qty) return { ok: false, message: `موجودی انبار برای «${p.name}» کافی نیست (${num(p.stock)} عدد)` };
    if (willHold && availableOf(p, s) < it.qty) return { ok: false, message: `موجودی قابل فروش «${p.name}» کافی نیست` };
  }
  setState((st) => {
    const at = nowIso();
    o.status = status;
    o.updatedAt = at;
    o.history.push({ status, at, by, note });
    if (status === 'completed') {
      o.items.forEach((it) => {
        const p = product(it.productId, st);
        if (!p) return;
        p.stock = Math.max(0, p.stock - it.qty);
        st.movements.push({ id: uid('mv'), productId: p.id, type: 'sell', qty: it.qty, delta: -it.qty, at, note: `فروش — سفارش ${o.code}`, by, warehouse: p.warehouse, orderId: o.id });
      });
    }
    if (status === 'confirmed') pushAutoSms(st, 'orderConfirmed', o);
    if (status === 'ready') pushAutoSms(st, 'orderReady', o);
    logActivity(st, status === 'canceled' ? 'danger' : 'order', `وضعیت سفارش ${o.code} به «${ORDER_STATUSES[status].label}» تغییر کرد`, `#/orders/${o.id}`);
  });
  return { ok: true };
}

/** تثبیت دوبارهٔ قیمت سفارش بر اساس نرخ روز (فقط پیش از تأیید) */
export function refreshOrderPrice(orderId) {
  const s = getState();
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return { ok: false, message: 'سفارش پیدا نشد' };
  if (!PENDING_STATUSES.includes(o.status)) return { ok: false, message: 'فقط سفارش‌های در انتظار می‌توانند قیمت جدید بگیرند' };
  let result = null;
  setState((st) => {
    const at = nowIso();
    let oldTotal = o.total;
    o.items = o.items.map((it) => {
      const p = product(it.productId, st);
      if (!p) return it;
      const pricing = calcPrice(p, st.rates, st.settings);
      return { ...it, unitPrice: pricing.total, pricing };
    });
    o.total = sum(o.items, (it) => it.unitPrice * it.qty);
    o.rateAtOrder = st.rates.gold18.value;
    o.updatedAt = at;
    o.history.push({ status: o.status, at, by: 'مدیر فروشگاه', note: `قیمت بر اساس نرخ روز به‌روزرسانی شد (${num(oldTotal)} ← ${num(o.total)})`, priceRefresh: true });
    result = { oldTotal, newTotal: o.total };
    logActivity(st, 'order', `قیمت سفارش ${o.code} بر اساس نرخ روز به‌روزرسانی شد`, `#/orders/${o.id}`);
  });
  return { ok: true, ...result };
}

function applyRate(st, rateId, value, source, by, note) {
  const r = st.rates[rateId];
  if (!r) return null;
  const old = r.value;
  r.prev = old;
  r.value = Number(value) || 0;
  r.updatedAt = nowIso();
  r.source = source;
  st.rateHistory.unshift({ id: uid('rh'), rateId, oldValue: old, newValue: r.value, at: r.updatedAt, source, by, note: note || '' });
  return { rateId, old, value: r.value, label: r.label };
}

function snapshotPrices(st) {
  const map = {};
  st.products.forEach((p) => { if (p.status === 'active') map[p.id] = priceOfSafe(p, st); });
  return map;
}
function priceOfSafe(p, st) { return calcPrice(p, st.rates, st.settings).total; }

function refreshPriceCache(st, before) {
  const items = [];
  st.products.forEach((p) => {
    if (p.status !== 'active') return;
    const pr = calcPrice(p, st.rates, st.settings);
    const prev = before[p.id];
    st.priceCache[p.id] = { total: pr.total, computedAt: pr.computedAt, prevTotal: prev };
    if (prev != null && prev !== pr.total) items.push({ productId: p.id, name: p.name, oldTotal: prev, newTotal: pr.total, change: prev ? ((pr.total - prev) / prev) * 100 : 0 });
  });
  items.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const changed = items.length;
  st.lastRateImpact = { at: nowIso(), changed, up: items.filter((i) => i.change > 0).length, down: items.filter((i) => i.change < 0).length, maxChange: items[0]?.change || 0, items: items.slice(0, 60) };
  return st.lastRateImpact;
}

/** تغییر دستی نرخ؛ محصولات وابسته دوباره قیمت می‌گیرند اما سفارش‌ها دست نمی‌خورند */
export function updateRate(rateId, value, { source = 'ورود دستی مدیر', by = 'مدیر فروشگاه', cascade = false, note = '' } = {}) {
  const s = getState();
  if (!(rateId in s.rates)) return { ok: false, message: 'نرخ نامعتبر است' };
  if (!(Number(value) > 0)) return { ok: false, message: 'مقدار نرخ باید بزرگ‌تر از صفر باشد' };
  let impact = null;
  setState((st) => {
    const before = snapshotPrices(st);
    applyRate(st, rateId, value, source, by, note);
    if (cascade && rateId === 'gold18') {
      const d = deriveRates(Number(value), st.rates.usd.value, st.rates.ounce.value);
      applyRate(st, 'gold24', d.gold24, 'محاسبهٔ خودکار از طلای ۱۸ عیار', by);
      applyRate(st, 'mesghal', d.mesghal, 'محاسبهٔ خودکار از طلای ۱۸ عیار', by);
    }
    impact = refreshPriceCache(st, before);
    logActivity(st, 'rate', `نرخ ${st.rates[rateId].label} به ${num(st.rates[rateId].value)} تغییر کرد`, '#/rates');
  });
  return { ok: true, impact };
}

/** شبیه‌سازی نوسان بازار (نمایشی) */
export function simulateRates() {
  let impact = null;
  const changes = [];
  setState((st) => {
    const before = snapshotPrices(st);
    Object.keys(st.rates).forEach((id) => {
      const r = st.rates[id];
      const factor = 1 + (Math.random() - 0.48) * 0.028;
      const value = id === 'ounce' || id === 'usd' ? Math.round(r.value * factor) : Math.round((r.value * factor) / 1000) * 1000;
      changes.push(applyRate(st, id, value, 'شبیه‌سازی نوسان', 'سیستم'));
    });
    impact = refreshPriceCache(st, before);
    logActivity(st, 'rate', 'نوسان شبیه‌سازی‌شدهٔ بازار اعمال شد', '#/rates');
  });
  return { ok: true, impact, changes };
}

/* ---------- انبار ---------- */
export function addMovement({ productId, type, qty, note = '', by = 'مدیر فروشگاه', resulting = null }) {
  const s = getState();
  const p = product(productId, s);
  if (!p) return { ok: false, message: 'محصول انتخاب نشده است' };
  const signs = { in: 1, buy: 1, out: -1, return: 1 };
  let delta;
  if (type === 'adjust') {
    if (resulting == null || resulting < 0) return { ok: false, message: 'موجودی شمارش‌شده را وارد کنید' };
    delta = Number(resulting) - p.stock;
    if (delta === 0) return { ok: false, message: 'موجودی شمارش‌شده با موجودی فعلی یکسان است' };
  } else {
    const q = Math.floor(Number(qty));
    if (!(q > 0)) return { ok: false, message: 'تعداد را درست وارد کنید' };
    if (signs[type] < 0 && p.stock < q) return { ok: false, message: 'موجودی انبار برای این خروج کافی نیست' };
    delta = signs[type] * q;
  }
  setState((st) => {
    p.stock = Math.max(0, p.stock + delta);
    st.movements.unshift({ id: uid('mv'), productId: p.id, type, qty: Math.abs(delta), delta, at: nowIso(), note: note || '—', by, warehouse: p.warehouse, resulting: p.stock });
    logActivity(st, type === 'out' || type === 'sell' ? 'danger' : 'stock', `${type === 'adjust' ? 'اصلاح' : 'ثبت'} موجودی «${p.name}» (${delta > 0 ? '+' : ''}${num(delta)} عدد)`, '#/inventory');
  });
  return { ok: true, delta };
}

/** فروش حضوری: یک سفارش تکمیل‌شده ثبت می‌کند تا گزارش‌ها هم‌خوان بمانند */
export function directSale({ productId, qty, customerId = null, note = '', by = 'مدیر فروشگاه' }) {
  const s = getState();
  const p = product(productId, s);
  const q = Math.floor(Number(qty));
  if (!p) return { ok: false, message: 'محصول انتخاب نشده است' };
  if (!(q > 0)) return { ok: false, message: 'تعداد را درست وارد کنید' };
  if (p.stock < q) return { ok: false, message: 'موجودی انبار کافی نیست' };
  const c = customerId ? s.customers.find((x) => x.id === customerId) : null;
  let created = null;
  setState((st) => {
    const price = calcPrice(p, st.rates, st.settings);
    const j = toJalali(new Date());
    const at = nowIso();
    created = {
      id: uid('o'), code: `ZG-${j.jy}-${String(st.orders.length + 1).padStart(3, '0')}`, customerId: c?.id || null, customerName: c?.name || 'مشتری حضوری', phone: c?.phone || '',
      items: [{ productId: p.id, name: p.name, image: p.image, weight: p.weight, karat: p.karat, qty: q, unitPrice: price.total, pricing: price }],
      total: price.total * q, weight: p.weight * q, status: 'completed', kind: 'direct', channel: 'walkin', createdAt: at, updatedAt: at,
      history: [{ status: 'completed', at, by, note: note || 'فروش حضوری از انبار' }], note, fulfillment: 'pickup', rateAtOrder: st.rates.gold18.value,
    };
    st.orders.push(created);
    p.stock -= q;
    st.movements.unshift({ id: uid('mv'), productId: p.id, type: 'sell', qty: q, delta: -q, at, note: note || `فروش حضوری — سفارش ${created.code}`, by, warehouse: p.warehouse, orderId: created.id, resulting: p.stock });
    logActivity(st, 'order', `فروش حضوری «${p.name}» ثبت شد (${created.code})`, `#/orders/${created.id}`);
  });
  return { ok: true, order: created };
}

/* ---------- محصولات ---------- */
export function saveProduct(data) {
  let saved = null;
  setState((st) => {
    if (data.id) {
      const idx = st.products.findIndex((p) => p.id === data.id);
      if (idx >= 0) {
        const prev = st.products[idx];
        saved = { ...prev, ...data, updatedAt: nowIso() };
        if (!saved.images?.length) saved.images = [saved.image || 'assets/img/placeholder.svg'];
        saved.image = saved.images[0];
        st.products[idx] = saved;
        logActivity(st, 'product', `محصول «${saved.name}» ویرایش شد`, `#/products/${saved.id}/edit`);
      }
    } else {
      const id = uid('p');
      saved = {
        id, code: `ZG-${1001 + st.products.length}`, createdAt: nowIso(), updatedAt: nowIso(), status: 'active', tags: [], lowStockThreshold: st.settings.lowStockThreshold, warehouse: 'main',
        ...data,
      };
      if (!saved.images?.length) saved.images = [saved.image || 'assets/img/placeholder.svg'];
      saved.image = saved.images[0];
      st.products.unshift(saved);
      logActivity(st, 'product', `محصول جدید «${saved.name}» افزوده شد`, `#/products/${saved.id}/edit`);
    }
    const pr = calcPrice(saved, st.rates, st.settings);
    st.priceCache[saved.id] = { total: pr.total, computedAt: pr.computedAt };
  });
  return saved;
}
export function deleteProduct(id) {
  const s = getState();
  const p = product(id, s);
  if (!p) return { ok: false, message: 'محصول پیدا نشد' };
  setState((st) => {
    st.products = st.products.filter((x) => x.id !== id);
    st.favorites = st.favorites.filter((f) => f !== id);
    logActivity(st, 'danger', `محصول «${p.name}» حذف شد`, '#/products');
  });
  return { ok: true };
}
export function bulkUpdateProducts(ids, patch, label = 'ویرایش گروهی') {
  setState((st) => {
    st.products.forEach((p) => { if (ids.includes(p.id)) Object.assign(p, typeof patch === 'function' ? patch(p) : patch, { updatedAt: nowIso() }); });
    ids.forEach((id) => { const p = product(id, st); if (p) { const pr = calcPrice(p, st.rates, st.settings); st.priceCache[id] = { total: pr.total, computedAt: pr.computedAt }; } });
    logActivity(st, 'product', `${label} روی ${num(ids.length)} محصول اعمال شد`, '#/products');
  });
  return { ok: true };
}
export function saveCategory(data) {
  setState((st) => {
    if (data.id && st.categories.some((c) => c.id === data.id)) {
      const idx = st.categories.findIndex((c) => c.id === data.id);
      st.categories[idx] = { ...st.categories[idx], ...data };
    } else {
      st.categories.push({ id: uid('cat'), order: st.categories.length + 1, ...data });
    }
    st.categories.sort((a, b) => a.order - b.order);
  });
}
export function deleteCategory(id) {
  const s = getState();
  if (s.products.some((p) => p.categoryId === id)) return { ok: false, message: 'این دسته محصول دارد؛ اول محصولات را جابه‌جا کنید' };
  setState((st) => { st.categories = st.categories.filter((c) => c.id !== id); });
  return { ok: true };
}

/* ---------- بنر، کالکشن، کمپین ---------- */
export function saveBanner(data) {
  setState((st) => {
    if (data.id && st.banners.some((b) => b.id === data.id)) {
      const idx = st.banners.findIndex((b) => b.id === data.id);
      st.banners[idx] = { ...st.banners[idx], ...data };
      logActivity(st, 'banner', `بنر «${data.title}» ویرایش شد`, '#/banners');
    } else {
      st.banners.push({ id: uid('b'), order: st.banners.length + 1, active: true, createdAt: nowIso(), ...data });
      logActivity(st, 'banner', `بنر «${data.title}» ساخته شد`, '#/banners');
    }
  });
}
export function deleteBanner(id) {
  setState((st) => { st.banners = st.banners.filter((b) => b.id !== id); });
}
export function toggleBanner(id) {
  setState((st) => { const b = st.banners.find((x) => x.id === id); if (b) b.active = !b.active; });
}
export function saveCollection(data, { withBanner = false } = {}) {
  let id = null;
  setState((st) => {
    if (data.id && st.collections.some((c) => c.id === data.id)) {
      const idx = st.collections.findIndex((c) => c.id === data.id);
      st.collections[idx] = { ...st.collections[idx], ...data };
      id = data.id;
    } else {
      id = uid('col');
      st.collections.push({ id, slug: data.slug || id, order: st.collections.length + 1, createdAt: nowIso(), ...data });
      logActivity(st, 'banner', `کالکشن «${data.title}» ساخته شد`, '#/banners');
    }
    if (withBanner) {
      st.banners.unshift({ id: uid('b'), title: data.title, subtitle: data.subtitle || '', cta: 'مشاهدهٔ کالکشن', image: data.image, linkType: 'collection', collectionId: id, active: true, order: 1, start: data.start || null, end: data.end || null, theme: 'dark' });
      st.banners.forEach((b, i) => { b.order = i + 1; });
      logActivity(st, 'banner', `بنر کالکشن «${data.title}» در صفحهٔ اصلی فعال شد`, '#/banners');
    }
  });
  return id;
}
export function deleteCollection(id) {
  setState((st) => { st.collections = st.collections.filter((c) => c.id !== id); st.banners.forEach((b) => { if (b.collectionId === id) b.collectionId = null; }); });
}

export function saveCampaign(data) {
  setState((st) => {
    if (data.id && st.campaigns.some((k) => k.id === data.id)) {
      const idx = st.campaigns.findIndex((k) => k.id === data.id);
      st.campaigns[idx] = { ...st.campaigns[idx], ...data };
    } else {
      st.campaigns.unshift({ id: uid('k'), status: 'scheduled', createdAt: nowIso(), parts: 1, ...data });
    }
  });
}
export function sendCampaign(campaignId) {
  const s = getState();
  const k = s.campaigns.find((x) => x.id === campaignId);
  if (!k) return { ok: false, message: 'کمپین پیدا نشد' };
  return sendSms({ title: k.name, message: k.message, recipientIds: k.recipients, campaignId: k.id });
}
export function deleteCampaign(id) {
  setState((st) => { st.campaigns = st.campaigns.filter((k) => k.id !== id); });
}
export function sendSms({ title, message, recipientIds, campaignId = null, channel = 'panel' }) {
  const s = getState();
  const text = String(message || '').trim();
  if (!text) return { ok: false, message: 'متن پیامک را بنویسید' };
  if (!recipientIds?.length) return { ok: false, message: 'دست‌کم یک گیرنده انتخاب کنید' };
  const parts = text.length <= 70 ? 1 : Math.ceil(text.length / 67);
  const cost = parts * recipientIds.length * s.settings.smsCost;
  let entry = null;
  setState((st) => {
    entry = { id: uid('sms'), campaignId, title, message: text, recipients: recipientIds, recipientCount: recipientIds.length, parts, cost, at: nowIso(), status: 'delivered', delivered: recipientIds.length, failed: 0, channel, sender: st.settings.smsSender };
    st.smsLog.unshift(entry);
    if (campaignId) {
      const k = st.campaigns.find((x) => x.id === campaignId);
      if (k) { k.status = 'sent'; k.sentAt = entry.at; k.parts = parts; }
    }
    logActivity(st, 'sms', `پیامک «${title}» برای ${num(recipientIds.length)} گیرنده ارسال شد`, '#/sms');
  });
  return { ok: true, entry };
}
export function saveTemplate(id, patch) {
  setState((st) => { const t = st.templates.find((x) => x.id === id); if (t) Object.assign(t, patch); });
}

/* ---------- مشتریان، درخواست‌ها، تنظیمات ---------- */
export function saveCustomer(data) {
  setState((st) => {
    if (data.id) {
      const c = st.customers.find((x) => x.id === data.id);
      if (c) {
        Object.assign(c, data);
        st.orders.forEach((o) => { if (o.customerId === c.id) { o.customerName = c.name; o.phone = c.phone; } });
      }
    } else {
      st.customers.unshift({ id: uid('c'), groupOverride: null, birthday: null, interests: [], note: '', createdAt: nowIso(), ...data });
    }
  });
}
export function addCustomerNote(customerId, text) {
  setState((st) => {
    const c = st.customers.find((x) => x.id === customerId);
    if (!c) return;
    (c.notes = c.notes || []).unshift({ id: uid('n'), text, at: nowIso() });
  });
}
export function addConsult({ name, phone, topic, message, productId = null }) {
  setState((st) => {
    st.consults.unshift({ id: uid('q'), name, phone, topic, message, productId, at: nowIso(), status: 'new' });
    logActivity(st, 'consult', `درخواست مشاورهٔ جدید از ${name}`, '#/dashboard');
  });
}
export function setConsultStatus(id, status) {
  setState((st) => { const q = st.consults.find((x) => x.id === id); if (q) q.status = status; });
}
export function saveSettings(patch) {
  setState((st) => {
    Object.assign(st.settings, patch);
    if (patch.lowStockThreshold != null) st.products.forEach((p) => { if (!p.customThreshold) p.lowStockThreshold = patch.lowStockThreshold; });
    st.products.forEach((p) => { if (p.status === 'active') { const pr = calcPrice(p, st.rates, st.settings); st.priceCache[p.id] = { total: pr.total, computedAt: pr.computedAt }; } });
    logActivity(st, 'settings', 'تنظیمات فروشگاه به‌روزرسانی شد', '#/settings');
  });
}
export function toggleFavorite(productId) {
  setStateSilent((st) => {
    st.favorites = st.favorites.includes(productId) ? st.favorites.filter((f) => f !== productId) : [...st.favorites, productId];
  });
  window.dispatchEvent(new CustomEvent('favorites:changed'));
}
export { fillTemplate };
