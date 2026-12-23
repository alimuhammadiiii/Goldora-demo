/* محاسبات مشتق‌شده — تنها منبعِ اعداد داشبورد، گزارش‌ها و فروشگاه تا همه‌جا با هم هماهنگ باشند */
import { calcPrice, equivalentWeight, rateKeyFor, MAKING_TYPES } from '../pricing/engine.js';
import { getState } from './state.js';
import { sum, groupBy, sortBy, unique } from './utils.js';
import { dayKey, daysAgo, toJalali, weekdayShort, JALALI_MONTHS } from './format.js';

export const ORDER_STATUSES = {
  new: { label: 'جدید', tone: 'blue', step: 1, hint: 'در فروشگاه ثبت شده و هنوز دیده نشده' },
  reviewing: { label: 'در انتظار بررسی', tone: 'amber', step: 2, hint: 'در حال بررسی موجودی و مشخصات' },
  pricePending: { label: 'در انتظار تأیید قیمت', tone: 'amber', step: 3, hint: 'قیمت نهایی باید بر اساس نرخ روز تأیید شود' },
  confirmed: { label: 'تأیید شده', tone: 'blue', step: 4, hint: 'قیمت تأیید و منتظر رزرو یا پرداخت' },
  reserved: { label: 'رزرو شده', tone: 'blue', step: 5, hint: 'محصول برای مشتری کنار گذاشته شد' },
  paid: { label: 'پرداخت شده', tone: 'green', step: 6, hint: 'پرداخت انجام شده' },
  ready: { label: 'آماده تحویل', tone: 'green', step: 7, hint: 'آمادهٔ تحویل یا ارسال' },
  completed: { label: 'تکمیل شده', tone: 'dark', step: 8, hint: 'تحویل شده' },
  canceled: { label: 'لغو شده', tone: 'red', step: 0, hint: 'لغو شد' },
};
export const STATUS_ORDER = ['new', 'reviewing', 'pricePending', 'confirmed', 'reserved', 'paid', 'ready', 'completed', 'canceled'];
export const HOLD_STATUSES = ['reserved', 'paid', 'ready'];
export const PENDING_STATUSES = ['new', 'reviewing', 'pricePending'];
export const PAID_STATUSES = ['paid', 'ready', 'completed'];
export const OPEN_STATUSES = [...PENDING_STATUSES, 'confirmed', ...HOLD_STATUSES];

export const CUSTOMER_GROUPS = {
  vip: { label: 'VIP', tone: 'gold' },
  loyal: { label: 'مشتری وفادار', tone: 'green' },
  regular: { label: 'مشتری عادی', tone: 'gray' },
  new: { label: 'مشتری جدید', tone: 'blue' },
  inactive: { label: 'مشتری غیرفعال', tone: 'amber' },
};

export const STOCK_STATES = {
  ok: { label: 'موجود', tone: 'green' },
  low: { label: 'کم‌موجودی', tone: 'amber' },
  held: { label: 'رزروشده', tone: 'blue' },
  out: { label: 'ناموجود', tone: 'red' },
};

export const MOVEMENT_TYPES = {
  in: { label: 'ورود کالا', sign: 1, tone: 'green' },
  buy: { label: 'ثبت خرید', sign: 1, tone: 'green' },
  out: { label: 'خروج کالا', sign: -1, tone: 'red' },
  sell: { label: 'فروش', sign: -1, tone: 'red' },
  return: { label: 'مرجوعی', sign: 1, tone: 'blue' },
  adjust: { label: 'اصلاح موجودی', sign: 0, tone: 'amber' },
};

export const product = (id, state = getState()) => state.products.find((p) => p.id === id);
export const category = (id, state = getState()) => state.categories.find((c) => c.id === id);
export const customer = (id, state = getState()) => state.customers.find((c) => c.id === id);
export const order = (id, state = getState()) => state.orders.find((o) => o.id === id);
export const categoryProducts = (catId, state = getState()) => state.products.filter((p) => p.categoryId === catId);

export function qtyInOrders(p, statuses, state = getState()) {
  return sum(state.orders.filter((o) => statuses.includes(o.status)), (o) => o.items.filter((i) => i.productId === p.id).reduce((a, i) => a + i.qty, 0));
}
export const reservedOf = (p, state) => qtyInOrders(p, HOLD_STATUSES, state);
export const soldOf = (p, state) => qtyInOrders(p, ['completed'], state);
export function soldSince(p, days, state = getState()) {
  const from = daysAgo(days).getTime();
  return sum(state.orders.filter((o) => o.status === 'completed' && new Date(o.createdAt).getTime() >= from), (o) => o.items.filter((i) => i.productId === p.id).reduce((a, i) => a + i.qty, 0));
}
export const availableOf = (p, state = getState()) => Math.max(0, (p.stock || 0) - reservedOf(p, state));
export function stockState(p, state = getState()) {
  const avail = availableOf(p, state);
  const th = p.lowStockThreshold ?? state.settings.lowStockThreshold;
  if ((p.stock || 0) <= 0) return 'out';
  if (avail <= 0) return 'held';
  if (avail <= th) return 'low';
  return 'ok';
}
export const isInStock = (p, state) => ['ok', 'low'].includes(stockState(p, state));

export const priceOf = (p, state = getState()) => (p ? calcPrice(p, state.rates, state.settings) : null);
export const isNoMaking = (p) => (p.making?.type || 'none') === 'none';
export const isLight = (p) => (p.weight || 0) <= 3;
export const makingTypeLabel = (p) => (MAKING_TYPES.find((m) => m.id === (p.making?.type || 'none')) || MAKING_TYPES[3]).label;

export function badgesOf(p, state = getState()) {
  const b = [];
  if (p.tags.includes('new')) b.push({ id: 'new', label: 'جدید', cls: 'badge-dark' });
  if (p.tags.includes('best') || soldSince(p, 60, state) >= 3) b.push({ id: 'best', label: 'پرفروش', cls: 'badge-gold' });
  if (!b.length && isNoMaking(p)) b.push({ id: 'noMaking', label: 'بدون اجرت', cls: 'badge-green' });
  if (!b.length && isLight(p)) b.push({ id: 'light', label: 'سبک و اقتصادی', cls: 'badge-outline' });
  return b.slice(0, 2);
}

/* ---------- مشتریان ---------- */
export function customerStats(c, state = getState()) {
  const orders = sortBy(state.orders.filter((o) => o.customerId === c.id), (o) => o.createdAt);
  const paid = orders.filter((o) => PAID_STATUSES.includes(o.status));
  const total = sum(paid, (o) => o.total);
  const cats = unique(paid.flatMap((o) => o.items.map((i) => product(i.productId, state)?.categoryId).filter(Boolean)));
  return {
    orders: orders.filter((o) => o.status !== 'canceled').length,
    purchases: paid.length,
    total,
    avg: paid.length ? total / paid.length : 0,
    lastAt: paid.length ? paid[paid.length - 1].createdAt : null,
    lastAmount: paid.length ? paid[paid.length - 1].total : 0,
    categories: cats,
    list: orders.slice().reverse(),
  };
}
export function customerGroup(c, state = getState()) {
  if (c.groupOverride) return c.groupOverride;
  const s = customerStats(c, state);
  if (s.total >= 200e6) return 'vip';
  if (s.purchases === 0) return 'new';
  if (s.lastAt && Date.now() - new Date(s.lastAt).getTime() > 90 * 86400e3) return 'inactive';
  if (s.purchases >= 3) return 'loyal';
  return 'regular';
}
export const birthdaysThisMonth = (state = getState()) => {
  const j = toJalali(new Date());
  return state.customers.filter((c) => c.birthday?.m === j.jm);
};

/* ---------- داشبورد ---------- */
export function dashboardStats(state = getState()) {
  const today = dayKey(new Date());
  const yest = dayKey(daysAgo(1));
  const done = (o) => o.status === 'completed';
  const todayOrders = state.orders.filter((o) => dayKey(o.createdAt) === today);
  const yOrders = state.orders.filter((o) => dayKey(o.createdAt) === yest);
  const todaySales = sum(todayOrders.filter(done), (o) => o.total);
  const ySales = sum(yOrders.filter(done), (o) => o.total);
  const active = state.products.filter((p) => p.status === 'active');
  const weekAgo = daysAgo(7).getTime();
  return {
    todaySales,
    yesterdaySales: ySales,
    salesChange: ySales ? ((todaySales - ySales) / ySales) * 100 : null,
    todayOrders: todayOrders.length,
    pendingOrders: state.orders.filter((o) => PENDING_STATUSES.includes(o.status)).length,
    newRequests: state.orders.filter((o) => PENDING_STATUSES.includes(o.status)).length + state.consults.filter((q) => q.status === 'new').length,
    newCustomers: state.customers.filter((c) => new Date(c.createdAt).getTime() >= weekAgo).length,
    newCustomersMonth: state.customers.filter((c) => new Date(c.createdAt).getTime() >= daysAgo(30).getTime()).length,
    productCount: active.length,
    productTotal: state.products.length,
    inventoryWeight: sum(active, (p) => p.stock * p.weight),
    inventoryEq: sum(active, (p) => p.stock * equivalentWeight(p)),
    inventorySilver: sum(active.filter((p) => p.metal === 'silver'), (p) => p.stock * p.weight),
    reservedCount: sum(active, (p) => reservedOf(p, state)),
    availableCount: sum(active, (p) => availableOf(p, state)),
    stockCount: sum(active, (p) => p.stock),
    inventoryValue: sum(active.filter((p) => isInStock(p, state)), (p) => availableOf(p, state) * priceOf(p, state).total),
    lowStock: active.filter((p) => ['low', 'out', 'held'].includes(stockState(p, state))),
    customerCount: state.customers.length,
  };
}

export function salesSeries(state = getState(), days = 7) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = daysAgo(i);
    const k = dayKey(d);
    const os = state.orders.filter((o) => o.status === 'completed' && dayKey(o.createdAt) === k);
    out.push({ date: d, key: k, label: days <= 7 ? weekdayShort(d) : String(toJalali(d).jd), amount: sum(os, (o) => o.total), orders: os.length, weight: sum(os, (o) => o.weight) });
  }
  return out;
}
export function weeklySeries(state = getState(), weeks = 6) {
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const days = salesSeries(state, 7 + w * 7).slice(0, 7);
    const j = toJalali(daysAgo(w * 7));
    out.push({ label: w === 0 ? 'این هفته' : `${w} هفته قبل`, short: `${JALALI_MONTHS[j.jm - 1].slice(0, 3)} ${String(j.jd)}`, amount: sum(days, (x) => x.amount), orders: sum(days, (x) => x.orders) });
  }
  return out;
}
export function periodSales(state = getState()) {
  const s = (days) => { const arr = salesSeries(state, days); return { amount: sum(arr, (x) => x.amount), orders: sum(arr, (x) => x.orders), days }; };
  const today = s(1);
  const week = s(7);
  const month = s(30);
  const lastWeek = (() => { const arr = salesSeries(state, 14).slice(0, 7); return sum(arr, (x) => x.amount); })();
  const lastMonth = (() => { const arr = salesSeries(state, 60).slice(0, 30); return sum(arr, (x) => x.amount); })();
  return { today, week, month, weekChange: lastWeek ? ((week.amount - lastWeek) / lastWeek) * 100 : null, monthChange: lastMonth ? ((month.amount - lastMonth) / lastMonth) * 100 : null };
}

export function productSales(state = getState(), days = 30) {
  const from = daysAgo(days).getTime();
  const map = {};
  state.orders.filter((o) => o.status === 'completed' && new Date(o.createdAt).getTime() >= from).forEach((o) => {
    o.items.forEach((it) => {
      map[it.productId] = map[it.productId] || { productId: it.productId, qty: 0, revenue: 0, orders: 0 };
      map[it.productId].qty += it.qty;
      map[it.productId].revenue += it.unitPrice * it.qty;
      map[it.productId].orders += 1;
    });
  });
  return state.products.filter((p) => p.status === 'active').map((p) => ({ product: p, ...(map[p.id] || { productId: p.id, qty: 0, revenue: 0, orders: 0 }) }));
}
export const topProducts = (state, days, limit = 8) => sortBy(productSales(state, days), (x) => x.revenue, true).slice(0, limit);
export const lowProducts = (state, days, limit = 8) => sortBy(productSales(state, days), (x) => x.revenue).slice(0, limit);

export function inventoryByCategory(state = getState()) {
  return state.categories.map((c) => {
    const ps = categoryProducts(c.id, state).filter((p) => p.status === 'active');
    return {
      category: c, count: ps.length, stock: sum(ps, (p) => p.stock), available: sum(ps, (p) => availableOf(p, state)), reserved: sum(ps, (p) => reservedOf(p, state)),
      weight: sum(ps, (p) => p.stock * p.weight), eqWeight: sum(ps, (p) => p.stock * equivalentWeight(p)),
      value: sum(ps, (p) => (isInStock(p, state) ? availableOf(p, state) : 0) * priceOf(p, state).total),
    };
  });
}
export function inventoryByKarat(state = getState()) {
  const groups = groupBy(state.products.filter((p) => p.status === 'active'), (p) => `${p.metal}-${p.karat}`);
  return Object.entries(groups).map(([k, ps]) => ({
    key: k, metal: ps[0].metal, karat: ps[0].karat, count: ps.length, stock: sum(ps, (p) => p.stock),
    weight: sum(ps, (p) => p.stock * p.weight), eqWeight: sum(ps, (p) => p.stock * equivalentWeight(p)),
    value: sum(ps.filter((p) => isInStock(p, state)), (p) => availableOf(p, state) * priceOf(p, state).total),
  }));
}

export function rateChange(rate) {
  if (!rate || !rate.prev) return 0;
  return ((rate.value - rate.prev) / rate.prev) * 100;
}

/* ---------- انبار ---------- */
export function ledgerBalance(productId, state = getState()) {
  return sum(state.movements.filter((m) => m.productId === productId), (m) => (MOVEMENT_TYPES[m.type]?.sign || 0) * m.qty);
}
export function discrepancies(state = getState()) {
  return state.products.filter((p) => p.status === 'active').map((p) => ({ product: p, ledger: ledgerBalance(p.id, state), diff: p.stock - ledgerBalance(p.id, state) })).filter((x) => x.diff !== 0);
}

/* ---------- کالکشن و بنر ---------- */
export function jalaliTodayStr() {
  const j = toJalali(new Date());
  return j.jy * 10000 + j.jm * 100 + j.jd;
}
const jnum = (s) => Number(String(s).replace(/\//g, ''));
export function collectionStatus(c) {
  if (!c.active) return 'inactive';
  const t = jalaliTodayStr();
  if (c.start && jnum(c.start) > t) return 'scheduled';
  if (c.end && jnum(c.end) < t) return 'expired';
  return 'active';
}
export const COLLECTION_STATUS = { active: { label: 'فعال', tone: 'green' }, scheduled: { label: 'زمان‌بندی‌شده', tone: 'blue' }, expired: { label: 'منقضی', tone: 'red' }, inactive: { label: 'غیرفعال', tone: 'gray' } };
export const visibleCollections = (state = getState()) => state.collections.filter((c) => collectionStatus(c) === 'active').sort((a, b) => a.order - b.order);
export const visibleBanners = (state = getState()) => state.banners.filter((b) => collectionStatus(b) === 'active').sort((a, b) => a.order - b.order);

/* ---------- پیامک ---------- */
export function smsParts(text) {
  const len = (text || '').length;
  if (len <= 70) return { chars: len, parts: len ? 1 : 0 };
  return { chars: len, parts: Math.ceil(len / 67) };
}
export function fillTemplate(text, vars = {}) {
  return String(text || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
}
export function resolveRecipients(audience = {}, state = getState()) {
  let list = state.customers;
  if (audience.groups?.length) list = list.filter((c) => audience.groups.includes(customerGroup(c, state)));
  if (audience.segment === 'birthday') { const j = toJalali(new Date()); list = list.filter((c) => c.birthday?.m === j.jm); }
  if (audience.segment === 'category' && audience.categoryId) list = list.filter((c) => customerStats(c, state).categories.includes(audience.categoryId));
  if (audience.customerIds?.length) list = state.customers.filter((c) => audience.customerIds.includes(c.id));
  return list;
}
export function campaignPerformance(state = getState()) {
  return state.campaigns.filter((k) => k.status === 'sent').map((k) => {
    const sentAt = new Date(k.sentAt).getTime();
    const until = sentAt + 14 * 86400e3;
    const orders = state.orders.filter((o) => k.recipients.includes(o.customerId) && new Date(o.createdAt).getTime() >= sentAt && new Date(o.createdAt).getTime() <= until && o.status !== 'canceled');
    const revenue = sum(orders.filter((o) => PAID_STATUSES.includes(o.status)), (o) => o.total);
    const cost = k.recipients.length * (k.parts || 1) * state.settings.smsCost;
    return { campaign: k, recipients: k.recipients.length, cost, orders: orders.length, revenue, conversion: k.recipients.length ? (orders.length / k.recipients.length) * 100 : 0, roi: cost ? ((revenue - cost) / cost) * 100 : 0 };
  });
}
export function newCustomersSeries(state = getState(), weeks = 8) {
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const from = daysAgo((w + 1) * 7).getTime();
    const to = daysAgo(w * 7).getTime();
    const cs = state.customers.filter((c) => { const t = new Date(c.createdAt).getTime(); return t >= from && t < to; });
    const j = toJalali(daysAgo(w * 7));
    out.push({ label: w === 0 ? 'این هفته' : `${w} هفته قبل`, short: `${JALALI_MONTHS[j.jm - 1].slice(0, 3)} ${String(j.jd)}`, count: cs.length });
  }
  return out;
}
