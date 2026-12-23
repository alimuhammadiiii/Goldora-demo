/* دادهٔ نمونهٔ نمایشی — همهٔ اعداد، نرخ‌ها و اسامی آزمایشی‌اند */
import { calcPrice } from '../pricing/engine.js';
import { toJalali, toGregorian, daysAgo, hoursAgo, monthLength, weight as fmtWeight, num } from '../core/format.js';
import { seededRandom, sum, sortBy } from '../core/utils.js';

export const DEMO_VERSION = 3;
const IMG = 'assets/img/products/';

export const CATEGORIES = [
  { id: 'ring', name: 'انگشتر', icon: 'ring', image: 'assets/img/cat-ring.jpg', desc: 'انگشتر و حلقه‌های طلا و نقره برای هر روز و هر مناسبت', order: 1 },
  { id: 'necklace', name: 'گردنبند', icon: 'necklace', image: 'assets/img/cat-necklace.jpg', desc: 'گردنبندهای ظریف و کلاسیک با طرح‌های ایرانی و مدرن', order: 2 },
  { id: 'bracelet', name: 'دستبند', icon: 'bracelet', image: 'assets/img/cat-bracelet.jpg', desc: 'دستبند النگویی، زنجیری و نگین‌دار', order: 3 },
  { id: 'earrings', name: 'گوشواره', icon: 'earrings', image: 'assets/img/cat-earrings.jpg', desc: 'گوشواره حلقه‌ای، میخی و آویزدار', order: 4 },
  { id: 'chain', name: 'زنجیر', icon: 'chain', image: 'assets/img/cat-chain.jpg', desc: 'زنجیر کارتیه، ونیزی و کلفت در عیارهای مختلف', order: 5 },
  { id: 'pendant', name: 'آویز', icon: 'pendant', image: 'assets/img/cat-pendant.jpg', desc: 'آویز و پلاک‌های طلا برای همراهی با زنجیر', order: 6 },
  { id: 'set', name: 'سرویس طلا', icon: 'layers', image: 'assets/img/cat-set.jpg', desc: 'ست‌های کامل طلا برای عروس و مهمانی', order: 7 },
  { id: 'plaque', name: 'پلاک', icon: 'bar', image: 'assets/img/cat-plaque.jpg', desc: 'پلاک و طلای آب‌شده بدون اجرت', order: 8 },
];

const TAG_LABELS = { new: 'جدید', best: 'پرفروش', light: 'سبک و اقتصادی', featured: 'پیشنهاد ویژه' };

const DESC = {
  ring: 'طراحی ظریف با پرداخت صیقلی و پرداخت دست‌ساز؛ مناسب استفادهٔ روزمره و هدیه.',
  necklace: 'زنجیر سبک با اتصال محکم و قفل امن؛ برای پوشش روزمره و مهمانی.',
  bracelet: 'بند تنظیم‌پذیر با قفل دوام‌دار؛ راحت روی مچ می‌نشیند.',
  earrings: 'پشت‌گوش امن و سبک؛ بدون حساسیت برای گوش‌های حساس.',
  chain: 'حلقه‌های جوش‌خورده با انعطاف بالا؛ مقاوم در برابر پیچ‌خوردگی.',
  pendant: 'آویز ظریف با جزئیات پرداخت‌شده؛ همراهی مناسب برای زنجیرهای ظریف.',
  set: 'ست هماهنگ با پرداخت یکدست؛ برای عروس، مهمانی و هدیه‌های خاص.',
  plaque: 'طلای آب‌شده با عیار تضمین‌شده و بدون اجرت ساخت؛ مناسب هدیه و پس‌انداز.',
};

/* [id, name, category, metal, karat, weight, makingType, makingValue, profit|null, stock, warehouse, tags] */
const PRODUCTS_RAW = [
  ['p01', 'انگشتر تک‌نگین یاقوت کبود', 'ring', 'gold', 750, 3.8, 'percent', 14, ['percent', 8], 4, 'main', ['new']],
  ['p02', 'حلقه ساده تخت', 'ring', 'gold', 750, 5.2, 'perGram', 180000, ['percent', 6], 7, 'main', ['best']],
  ['p03', 'انگشتر نگین‌دار برلیان', 'ring', 'gold', 750, 2.9, 'percent', 18, ['percent', 8], 2, 'main', ['new', 'best', 'featured']],
  ['p04', 'حلقه ازدواج جفتی', 'ring', 'gold', 750, 6.5, 'percent', 10, ['percent', 6], 5, 'main', []],
  ['p05', 'حلقه مردانه طرح کارتیه', 'ring', 'gold', 750, 8.4, 'percent', 12, ['percent', 6], 3, 'main', ['best']],
  ['p06', 'ست سه حلقه طلا', 'ring', 'gold', 750, 7.1, 'percent', 9, ['percent', 5], 2, 'branch', ['featured']],
  ['p07', 'انگشتر نگین مروارید', 'ring', 'gold', 750, 4.4, 'fixed', 1450000, ['percent', 7], 2, 'branch', ['new', 'featured']],
  ['p08', 'انگشتر فیروزه نقره', 'ring', 'silver', 925, 6.2, 'percent', 25, ['percent', 10], 6, 'main', []],
  ['p09', 'گردنبند قلب طلا', 'necklace', 'gold', 750, 3.4, 'percent', 15, ['percent', 7], 5, 'main', ['best']],
  ['p10', 'گردنبند طرح سکه عتیق', 'necklace', 'gold', 750, 5.1, 'fixed', 900000, ['percent', 6], 3, 'main', []],
  ['p11', 'گردنبند مروارید و طلا', 'necklace', 'gold', 750, 4.8, 'percent', 16, ['percent', 8], 3, 'branch', ['new', 'featured']],
  ['p12', 'گردنبند طلا طرح سنتی', 'necklace', 'gold', 875, 9.5, 'percent', 12, ['percent', 6], 2, 'main', []],
  ['p13', 'گردنبند ظریف پلاک', 'necklace', 'gold', 750, 2.1, 'fixed', 520000, ['percent', 7], 8, 'main', ['light', 'best']],
  ['p14', 'گردنبند فیلیمور', 'necklace', 'gold', 750, 4.6, 'percent', 14, ['percent', 7], 4, 'branch', []],
  ['p15', 'دستبند النگویی نگین‌دار', 'bracelet', 'gold', 750, 7.4, 'percent', 11, ['percent', 7], 4, 'main', ['best']],
  ['p16', 'دستبند زنجیر طلا', 'bracelet', 'gold', 750, 5.6, 'percent', 13, ['percent', 7], 3, 'main', []],
  ['p17', 'دستبند النگویی ساده', 'bracelet', 'gold', 750, 9.8, 'percent', 8, ['percent', 5], 3, 'main', []],
  ['p18', 'دستبند ظریف نگین‌دار', 'bracelet', 'gold', 750, 3.9, 'percent', 16, ['percent', 8], 4, 'branch', ['new']],
  ['p19', 'دستبند زنجیری جعبه‌ای', 'bracelet', 'gold', 750, 6.2, 'percent', 12, ['percent', 7], 2, 'main', []],
  ['p20', 'دستبند نقره ۹۲۵ مردانه', 'bracelet', 'silver', 925, 12.5, 'perGram', 18000, ['percent', 10], 5, 'main', []],
  ['p21', 'گوشواره حلقه‌ای بزرگ', 'earrings', 'gold', 750, 3.2, 'percent', 13, ['percent', 7], 5, 'main', ['best']],
  ['p22', 'گوشواره میخی نگین‌دار', 'earrings', 'gold', 750, 1.9, 'fixed', 420000, ['percent', 8], 9, 'main', ['light']],
  ['p23', 'گوشواره میخی ساده', 'earrings', 'gold', 750, 1.6, 'fixed', 380000, ['percent', 8], 12, 'main', ['light', 'best']],
  ['p24', 'گوشواره آویزدار عروس', 'earrings', 'gold', 750, 6.8, 'percent', 17, ['percent', 8], 1, 'branch', ['new', 'featured']],
  ['p25', 'گوشواره حلقه‌ای ظریف', 'earrings', 'gold', 750, 2.4, 'percent', 12, ['percent', 7], 7, 'main', ['light']],
  ['p26', 'گوشواره نقره سنتی', 'earrings', 'silver', 925, 5.4, 'percent', 22, ['percent', 10], 6, 'main', []],
  ['p27', 'زنجیر کارتیه ۵۰ سانتی', 'chain', 'gold', 750, 5.8, 'percent', 9, ['percent', 6], 5, 'main', ['best']],
  ['p28', 'زنجیر ظریف ونیزی', 'chain', 'gold', 750, 4.2, 'perGram', 160000, ['percent', 6], 6, 'main', []],
  ['p29', 'زنجیر کلفت ۲۱ عیار', 'chain', 'gold', 875, 11.3, 'percent', 8, ['percent', 5], 2, 'main', []],
  ['p30', 'آویز نگین یاقوت', 'pendant', 'gold', 750, 2.7, 'percent', 18, ['percent', 8], 4, 'main', ['new']],
  ['p31', 'آویز قلب طلا', 'pendant', 'gold', 750, 1.8, 'percent', 15, ['percent', 7], 6, 'main', ['light', 'best']],
  ['p32', 'آویز نگین‌دار برلیان', 'pendant', 'gold', 750, 2.3, 'percent', 18, ['percent', 8], 3, 'branch', []],
  ['p33', 'آویز طرح اژدها', 'pendant', 'gold', 750, 5.1, 'percent', 20, ['percent', 9], 2, 'main', ['featured']],
  ['p34', 'سرویس طلا سه‌تیکه', 'set', 'gold', 750, 18.6, 'percent', 12, ['percent', 6], 2, 'main', ['best', 'featured']],
  ['p35', 'سرویس گردنبند و دستبند', 'set', 'gold', 750, 14.2, 'percent', 11, ['percent', 6], 2, 'branch', []],
  ['p36', 'سرویس عروس نگین کبود', 'set', 'gold', 750, 24.5, 'percent', 15, ['percent', 7], 0, 'main', ['new', 'featured']],
  ['p37', 'سرویس طلا دوتیکه', 'set', 'gold', 750, 11.8, 'percent', 10, ['percent', 6], 3, 'main', []],
  ['p38', 'پلاک طلای آب‌شده ۵ گرمی', 'plaque', 'gold', 750, 5.0, 'none', 0, ['percent', 3], 10, 'main', ['best']],
  ['p39', 'پلاک طلای آب‌شده ۱۰ گرمی', 'plaque', 'gold', 750, 10.0, 'none', 0, ['percent', 3], 6, 'main', []],
  ['p40', 'پلاک یک گرمی آب‌شده', 'plaque', 'gold', 750, 1.0, 'none', 0, ['percent', 3], 15, 'main', ['light', 'best']],
  ['p41', 'پلاک ۲۴ عیار ۸ گرمی', 'plaque', 'gold', 999, 8.0, 'none', 0, ['percent', 3], 4, 'main', []],
  ['p42', 'پلاک آب‌شده ۲۰ گرمی', 'plaque', 'gold', 750, 20.0, 'none', 0, ['percent', 3], 3, 'main', []],
  ['p43', 'پلاک قلم‌زنی طرح سکه', 'plaque', 'gold', 750, 4.4, 'fixed', 300000, ['percent', 6], 4, 'branch', []],
  ['p44', 'سرویس نقره ۹۲۵ گردنبند و انگشتر', 'necklace', 'silver', 925, 9.8, 'percent', 20, ['percent', 10], 3, 'main', []],
];

const WAREHOUSES = { main: 'انبار اصلی', branch: 'ویترین شعبه' };

/* [name, phone, group|null, birthday(m,d,y), interests, note] */
const CUSTOMERS_RAW = [
  ['سارا محمدی', '09121234567', 'vip', [5, 12, 1371], ['ring', 'necklace'], 'ترجیح تماس: بعدازظهر'],
  ['علی رضایی', '09133445566', 'loyal', [7, 3, 1365], ['chain', 'plaque'], ''],
  ['مریم احمدی', '09124567890', null, [0, 0, 1375], ['earrings', 'pendant'], ''],
  ['حسین کریمی', '09145678901', 'loyal', [2, 20, 1360], ['plaque'], ''],
  ['نگار موسوی', '09126789012', null, [12, 2, 1378], ['set', 'necklace'], ''],
  ['رضا حسینی', '09156789012', 'inactive', [4, 8, 1358], ['ring'], ''],
  ['فاطمه نوری', '09127890123', 'vip', [8, 25, 1373], ['set', 'bracelet'], ''],
  ['امیر صادقی', '09167890123', null, [1, 19, 1368], ['chain'], ''],
  ['زهرا کاظمی', '09128901234', 'loyal', [6, 30, 1376], ['earrings'], ''],
  ['محمدتقی عباسی', '09128901245', null, [11, 11, 1355], ['plaque', 'ring'], ''],
  ['لیلا جعفری', '09334455667', 'new', [3, 9, 1379], ['necklace'], ''],
  ['کامران رحیمی', '09129012345', 'inactive', [9, 14, 1362], ['chain'], ''],
  ['شادی توکلی', '09123456789', 'loyal', [7, 21, 1374], ['pendant', 'earrings'], ''],
  ['پوریا نعمتی', '09194567890', null, [5, 2, 1369], ['ring'], ''],
  ['الهام حیدری', '09123567891', 'vip', [0, 0, 1372], ['set'], ''],
  ['سینا قاسمی', '09124678901', 'inactive', [2, 5, 1361], ['plaque'], ''],
  ['مینا فرهادی', '09125789012', null, [8, 8, 1377], ['bracelet', 'necklace'], ''],
  ['آرش ملکی', '09126890123', null, [12, 25, 1366], ['chain', 'ring'], ''],
  ['هانیه اکبری', '09127901234', 'loyal', [4, 17, 1372], ['earrings', 'pendant'], ''],
  ['بهزاد یوسفی', '09121234568', null, [6, 6, 1363], ['plaque'], ''],
  ['نرگس شریفی', '09123234567', 'new', [1, 2, 1380], ['necklace'], ''],
  ['فرشاد امینی', '09123678901', null, [11, 28, 1367], ['ring', 'chain'], ''],
];

const RATES_RAW = [
  ['gold18', 'طلای ۱۸ عیار', 'تومان / گرم', 4200000, 0],
  ['gold24', 'طلای ۲۴ عیار', 'تومان / گرم', 5594000, 0],
  ['mesghal', 'مثقال طلا', 'تومان / مثقال', 18282000, 0],
  ['ounce', 'اونس جهانی', 'دلار', 4350, 0],
  ['usd', 'دلار آمریکا', 'تومان', 110000, 0],
  ['silver925', 'نقره ۹۲۵', 'تومان / گرم', 52000, 0],
  ['silver999', 'نقره ۹۹۹', 'تومان / گرم', 56200, 0],
];
const RATE_DESC = {
  gold18: 'مبنای محاسبهٔ قیمت محصولات ۱۸ و ۲۱ عیار',
  gold24: 'مبنای محاسبهٔ محصولات ۲۴ عیار',
  mesghal: 'معادل ۴٫۶۰۸۳ گرم طلای ۱۷ عیار',
  ounce: 'قیمت جهانی اونس (نمایشی)',
  usd: 'نرخ دلار (نمایشی)',
  silver925: 'مبنای محاسبهٔ محصولات نقره',
  silver999: 'نقره خالص (نمایشی)',
};

const TEMPLATES = [
  { id: 'orderCreated', title: 'ثبت سفارش', text: 'زرین‌گاه: {name} عزیز، درخواست خرید شما با کد {order} ثبت شد. پس از تأیید قیمت با شما تماس می‌گیریم.', enabled: true },
  { id: 'orderConfirmed', title: 'تأیید سفارش', text: 'زرین‌گاه: سفارش {order} تأیید شد. مبلغ نهایی {amount} تومان است.', enabled: true },
  { id: 'orderReady', title: 'آماده شدن سفارش', text: 'زرین‌گاه: سفارش {order} آمادهٔ تحویل است. منتظر شما هستیم.', enabled: true },
  { id: 'birthday', title: 'تبریک تولد', text: 'زرین‌گاه: تولدتان مبارک! تا پایان هفتهٔ جاری ۲۰٪ تخفیف اجرت ساخت به شما تعلق دارد.', enabled: true },
  { id: 'occasion', title: 'مناسبت‌های خاص', text: 'زرین‌گاه: بهانهٔ هدیه دادن رسیده؛ کالکشن {collection} را از دست ندهید.', enabled: false },
  { id: 'winback', title: 'بازگشت مشتریان غیرفعال', text: 'زرین‌گاه: دلتنگتان هستیم! با کد {code} از تخفیف ویژهٔ مشتریان قدیمی استفاده کنید.', enabled: false },
];

/* سفارش‌های در جریان: [customerIndex, [[productId, qty]], status, hoursAgo, kind, note] */
const ACTIVE_ORDERS = [
  [11, [['p13', 1]], 'new', 2, 'buy', 'ارسال با پست پیشتاز'],
  [22, [['p22', 2]], 'new', 0.7, 'buy', ''],
  [2, [['p27', 1]], 'reviewing', 5, 'buy', ''],
  [1, [['p34', 1]], 'pricePending', 9, 'buy', 'درخواست تخفیف اجرت'],
  [4, [['p41', 1]], 'pricePending', 28, 'buy', ''],
  [7, [['p03', 1]], 'confirmed', 26, 'buy', 'تحویل حضوری'],
  [3, [['p24', 1]], 'reserved', 6, 'reserve', 'رزرو تا پایان هفته'],
  [12, [['p29', 1]], 'reserved', 30, 'reserve', ''],
  [9, [['p15', 1]], 'paid', 50, 'buy', ''],
  [13, [['p30', 1], ['p31', 1]], 'paid', 52, 'buy', ''],
  [15, [['p35', 1]], 'ready', 28, 'buy', ''],
  [10, [['p38', 2]], 'ready', 75, 'buy', ''],
  [6, [['p40', 3]], 'completed', 4, 'buy', ''],
  [5, [['p05', 1]], 'canceled', 50, 'buy', 'مشتری منصرف شد'],
  [5 + 3, [['p31', 1]], 'completed', 1.2, 'buy', ''],
  [19, [['p23', 1]], 'completed', 7, 'buy', ''],
  [17, [['p18', 1]], 'reviewing', 3, 'buy', ''],
];

const STATUS_FLOW = ['new', 'reviewing', 'pricePending', 'confirmed', 'reserved', 'paid', 'ready', 'completed'];

export function buildSeed(now = new Date()) {
  const rnd = seededRandom(1405);
  const settings = {
    brandName: 'گلدورا',
    shopName: 'زرین‌گاه',
    shopTagline: 'طلا و جواهر اصیل',
    phone: '۰۲۱-۲۶۷۰۱۲۳۴',
    mobile: '۰۹۱۲۰۰۰۰۰۰۰',
    email: 'info@zaringah.example',
    address: 'تهران، بازار بزرگ، سرای امیر، طبقهٔ دوم، پلاک ۲۴',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۱۹',
    instagram: 'zaringah.gold',
    vatRate: 0.09,
    defaultProfit: 7,
    roundTo: 1000,
    lowStockThreshold: 2,
    smsCost: 2000,
    smsSender: '۱۰۰۰۲۱۲۱',
    rateSource: 'منبع نمایشی گلدورا',
    aboutText: 'زرین‌گاه با بیش از بیست سال تجربه در بازار بزرگ تهران، طلا و جواهر را با عیار تضمینی، اجرت شفاف و قیمت روز محاسبه می‌کند. هر قطعه پیش از تحویل با دستگاه عیارسنج آزمایش و گواهی اصالت دریافت می‌کند.',
    deliveryText: 'ارسال با پست پیشتاز بیمه‌شده به سراسر کشور؛ تحویل حضوری در فروشگاه با وقت قبلی.',
  };

  const rates = {};
  const rateHistory = [];
  RATES_RAW.forEach(([id, label, unit, value], idx) => {
    const series = [];
    let v = value;
    for (let i = 6; i >= 0; i--) {
      series.unshift({ v: Math.round(v), at: hoursAgo(i * 7 + idx, now) });
      v = v / (1 + (rnd() - 0.45) * 0.012);
    }
    const prev = series[series.length - 2].v;
    rates[id] = { id, label, unit, value, prev, decimals: 0, source: idx % 2 ? 'شبیه‌سازی نوسان' : 'ورود دستی مدیر', updatedAt: series[series.length - 1].at, desc: RATE_DESC[id] };
    series.slice(1).forEach((s, i) => rateHistory.push({ id: `rh_${id}_${i}`, rateId: id, oldValue: series[i].v, newValue: s.v, at: s.at, source: (i + idx) % 3 === 0 ? 'ورود دستی مدیر' : 'شبیه‌سازی نوسان', by: 'مدیر فروشگاه' }));
  });

  const products = PRODUCTS_RAW.map(([id, name, categoryId, metal, karat, weight, makingType, makingValue, profit, stock, warehouse, tags], i) => {
    const isNew = tags.includes('new');
    const age = isNew ? 4 + Math.floor(rnd() * 20) : 30 + Math.floor(rnd() * 120);
    const createdAt = daysAgo(age, now).toISOString();
    return {
      id, code: `ZG-${1001 + i}`, name, categoryId, metal, karat, weight,
      making: { type: makingType, value: makingValue },
      profit: profit ? { type: profit[0], value: profit[1] } : null,
      pricingMode: 'auto', manualPrice: null,
      stock, warehouse, tags, status: 'active',
      images: [`${IMG}${id}.jpg`], image: `${IMG}${id}.jpg`,
      description: `${DESC[categoryId] || ''} ${name} با وزن ${fmtWeight(weight)} و ${karat >= 999 ? 'عیار ۲۴' : karat === 875 ? 'عیار ۲۱' : metal === 'silver' ? 'عیار ۹۲۵ نقره' : 'عیار ۱۸'} ساختهٔ کارگاه زرین‌گاه است.`,
      createdAt, updatedAt: createdAt,
      lowStockThreshold: settings.lowStockThreshold,
    };
  });

  const customers = CUSTOMERS_RAW.map(([name, phone, group, birthday, interests, note], i) => {
    let bd = birthday;
    if (bd[1] === 0) {
      const j = toJalali(now);
      const len = monthLength(j.jy, j.jm);
      const day = ((j.jd + (i % 2 ? 4 : 7) - 1) % len) + 1;
      bd = [j.jm, day, 1370 + (i % 10)];
    }
    return { id: `c${String(i + 1).padStart(2, '0')}`, name, phone, groupOverride: group, birthday: { m: bd[0], d: bd[1], y: bd[2] }, interests, note, createdAt: daysAgo(2 + Math.floor(rnd() * 320), now).toISOString() };
  });

  const orderDrafts = [];
  ACTIVE_ORDERS.forEach(([ci, items, status, h, kind, note]) => {
    orderDrafts.push({ customer: customers[ci - 1], items, status, at: hoursAgo(h, now), kind, note, channel: 'store' });
  });

  const popular = ['p01', 'p02', 'p03', 'p09', 'p13', 'p15', 'p21', 'p23', 'p27', 'p31', 'p34', 'p38', 'p40', 'p41', 'p16', 'p30', 'p35', 'p37', 'p04', 'p05'];
  for (let d = 1; d <= 30; d++) {
    const date = daysAgo(d, now);
    if (date.getDay() === 5) continue; // جمعه‌ها تعطیل
    const n = rnd() < 0.55 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const customer = customers[Math.floor(rnd() * customers.length)];
      const items = [];
      const itemCount = rnd() < 0.3 ? 2 : 1;
      for (let j = 0; j < itemCount; j++) {
        const pid = popular[Math.floor(rnd() * popular.length)];
        if (items.find((it) => it[0] === pid)) continue;
        const qty = ['p38', 'p39', 'p40', 'p41', 'p42'].includes(pid) ? 1 + Math.floor(rnd() * 3) : 1;
        items.push([pid, qty]);
      }
      const at = new Date(date);
      at.setHours(10 + Math.floor(rnd() * 8), Math.floor(rnd() * 60), 0, 0);
      orderDrafts.push({ customer, items, status: rnd() < 0.07 ? 'canceled' : 'completed', at, kind: 'buy', note: '', channel: rnd() < 0.2 ? 'walkin' : 'store', historical: true });
    }
  }

  const sorted = sortBy(orderDrafts, (o) => o.at.getTime());
  const orders = sorted.map((o, i) => makeOrder(o, i, products, rates, settings, now));
  const orderMap = Object.fromEntries(orders.map((o) => [o.id, o]));

  /* حرکات انبار: ترتیب طوری است که ماندهٔ دفتر با موجودی فیزیکی برابر شود (به‌جز دو محصول با مغایرت عمدی) */
  const movements = [];
  let mid = 0;
  const DISCREPANCY = { p19: +2, p28: -1 };
  products.forEach((p) => {
    const soldQty = sum(orders.filter((o) => o.status === 'completed').map((o) => o.items.filter((it) => it.productId === p.id).reduce((a, it) => a + it.qty, 0)));
    const returned = ['p02', 'p27', 'p38'].includes(p.id) ? 1 : 0;
    const bought = ['p01', 'p09', 'p21', 'p23', 'p27', 'p31', 'p40', 'p34'].includes(p.id) ? 2 : 0;
    const opening = p.stock - bought - returned + soldQty + (DISCREPANCY[p.id] || 0);
    const w = p.warehouse;
    movements.push({ id: `mv${++mid}`, productId: p.id, type: 'in', qty: opening, at: daysAgo(60, now).toISOString(), note: 'ورود اولیهٔ موجودی', by: 'مدیر فروشگاه', warehouse: w });
    if (bought) movements.push({ id: `mv${++mid}`, productId: p.id, type: 'buy', qty: bought, at: daysAgo(18, now).toISOString(), note: 'خرید از ساختنی‌ساز', by: 'مدیر فروشگاه', warehouse: w });
    orders.filter((o) => o.status === 'completed').forEach((o) => {
      o.items.filter((it) => it.productId === p.id).forEach((it) => {
        movements.push({ id: `mv${++mid}`, productId: p.id, type: 'sell', qty: it.qty, at: o.createdAt, note: `فروش — سفارش ${o.code}`, by: 'سیستم', warehouse: w, orderId: o.id });
      });
    });
    if (returned) movements.push({ id: `mv${++mid}`, productId: p.id, type: 'return', qty: 1, at: daysAgo(9, now).toISOString(), note: 'مرجوعی مشتری — بدون عیب', by: 'مدیر فروشگاه', warehouse: w });
  });

  const j = toJalali(now);
  const collections = [
    { id: 'yalda', slug: 'yalda', title: 'کالکشن شب یلدا', subtitle: 'هدیه‌ای گرم برای بلندترین شب سال', image: 'assets/img/collections/yalda.jpg', description: 'انار، شمع و هدیه‌ای که می‌درخشد. انتخاب‌های این کالکشن با سنگ‌های قرمز و طلای گرم برای شب یلدا چیده شده‌اند.', start: '1405/09/15', end: '1405/10/07', active: true, productIds: ['p30', 'p31', 'p24', 'p09', 'p07', 'p23'], order: 1 },
    { id: 'special', slug: 'special', title: 'مناسبت‌های ویژه', subtitle: 'برای لحظه‌هایی که تکرار نمی‌شوند', image: 'assets/img/collections/special.jpg', description: 'ست‌های عروس و قطعات نگین‌دار برای روزهایی که باید بی‌نقص باشند.', start: null, end: null, active: true, productIds: ['p36', 'p34', 'p03', 'p06', 'p33', 'p11'], order: 2 },
    { id: 'nowruz', slug: 'nowruz', title: 'کالکشن نوروز ۱۴۰۶', subtitle: 'سبزینه، آینه و طلای نو', image: 'assets/img/collections/nowruz.jpg', description: 'برای سال نو، هدیه‌ای که هر سال بهار را به یاد می‌آورد.', start: '1405/12/15', end: '1406/01/13', active: true, productIds: ['p13', 'p25', 'p31', 'p40', 'p09', 'p22'], order: 3 },
    { id: 'valentine', slug: 'valentine', title: 'کالکشن روز عشق', subtitle: 'قلبی از طلا برای عشق', image: 'assets/img/collections/valentine.jpg', description: 'آویزها و انگشترهای قلبی برای روز عشق.', start: '1405/11/20', end: '1405/11/25', active: false, productIds: ['p31', 'p09', 'p03', 'p32'], order: 4 },
    { id: 'mother', slug: 'mother', title: 'کالکشن روز مادر', subtitle: 'هدیه‌ای به‌قدر محبت', image: 'assets/img/collections/mother.jpg', description: 'گردنبندهای ظریف و مروارید برای مادر.', start: '1405/12/1', end: '1405/12/5', active: false, productIds: ['p11', 'p13', 'p35', 'p44'], order: 5 },
    { id: 'girls-day', slug: 'girls-day', title: 'کالکشن روز دختر', subtitle: 'ظریف، سبک و شاد', image: 'assets/img/collections/girls-day.jpg', description: 'گوشواره و آویزهای سبک برای دختران.', start: '1406/02/10', end: '1406/02/19', active: false, productIds: ['p22', 'p23', 'p25', 'p31'], order: 6 },
  ];

  const banners = [
    { id: 'b1', title: 'جشنوارهٔ یلدا', subtitle: 'تا پایان هفتهٔ یلدا؛ هدیه‌ای که همیشه می‌درخشد', cta: 'مشاهدهٔ کالکشن', image: 'assets/img/banners/hero-1.jpg', linkType: 'collection', collectionId: 'yalda', active: true, order: 1, start: '1405/09/15', end: '1405/10/07', theme: 'dark' },
    { id: 'b2', title: 'پلاک بدون اجرت', subtitle: 'طلای آب‌شده با اجرت صفر و سود فقط ۳٪', cta: 'مشاهدهٔ محصولات', image: 'assets/img/banners/hero-2.jpg', linkType: 'catalog', query: 'cat=noMaking', active: true, order: 2, start: null, end: null, theme: 'dark' },
    { id: 'b3', title: 'کالکشن عروس', subtitle: 'برای روزی که همه‌چیز باید بدرخشد', image: 'assets/img/banners/hero-3.jpg', cta: 'مشاهدهٔ کالکشن', linkType: 'collection', collectionId: 'special', active: true, order: 3, start: null, end: null, theme: 'light' },
  ];

  const groupOf = (c) => c.groupOverride;
  const campaignRecipients = (groups) => customers.filter((c) => groups.includes(groupOf(c))).map((c) => c.id);
  const campaigns = [
    { id: 'k1', name: 'جشنوارهٔ یلدا', audience: { groups: ['loyal', 'vip'] }, message: 'زرین‌گاه: {name} عزیز، جشنوارهٔ یلدا آغاز شد؛ تا پایان هفته ۱۵٪ تخفیف اجرت ساخت روی کالکشن یلدا.', status: 'sent', scheduledAt: daysAgo(6, now).toISOString(), sentAt: daysAgo(6, now).toISOString(), recipients: campaignRecipients(['loyal', 'vip']), parts: 1 },
    { id: 'k2', name: 'تبریک تولد ماه جاری', audience: { groups: [], segment: 'birthday' }, message: TEMPLATES.find((t) => t.id === 'birthday').text, status: 'sent', scheduledAt: daysAgo(3, now).toISOString(), sentAt: daysAgo(3, now).toISOString(), recipients: customers.filter((c) => c.birthday.m === j.jm).map((c) => c.id), parts: 1 },
    { id: 'k3', name: 'بازگشت مشتریان غیرفعال', audience: { groups: ['inactive'] }, message: TEMPLATES.find((t) => t.id === 'winback').text.replace('{code}', 'ZAR20'), status: 'sent', scheduledAt: daysAgo(12, now).toISOString(), sentAt: daysAgo(12, now).toISOString(), recipients: campaignRecipients(['inactive']), parts: 1 },
    { id: 'k4', name: 'اطلاع‌رسانی کالکشن نوروز', audience: { groups: ['vip', 'loyal', null] }, message: 'زرین‌گاه: کالکشن نوروز ۱۴۰۶ آماده شد؛ سبزوار با ما باشید.', status: 'scheduled', scheduledAt: toGregorian(1405, 12, 20).toISOString(), sentAt: null, recipients: customers.map((c) => c.id), parts: 1 },
  ];

  const smsLog = campaigns.filter((k) => k.status === 'sent').map((k) => ({
    id: `sms_${k.id}`, campaignId: k.id, title: k.name, message: k.message, recipients: k.recipients, recipientCount: k.recipients.length, parts: k.parts || 1,
    cost: k.recipients.length * (k.parts || 1) * settings.smsCost, at: k.sentAt, status: 'delivered', delivered: k.recipients.length, failed: 0, channel: 'panel', sender: settings.smsSender,
  }));
  // پیامک‌های خودکار وابسته به سفارش‌های نمونه
  const autoNames = { orderCreated: 'ثبت سفارش', orderConfirmed: 'تأیید سفارش', orderReady: 'آماده شدن سفارش' };
  orders.filter((o) => ['new', 'confirmed', 'ready'].includes(o.status)).forEach((o, i) => {
    const key = o.status === 'new' ? 'orderCreated' : o.status === 'confirmed' ? 'orderConfirmed' : 'orderReady';
    smsLog.push({ id: `sms_auto_${o.id}`, campaignId: null, template: key, title: autoNames[key], message: TEMPLATES.find((t) => t.id === key).text.replace('{name}', o.customerName.split(' ')[0]).replace('{order}', o.code).replace('{amount}', String(Math.round(o.total))), recipients: [o.customerId], recipientCount: 1, parts: 1, cost: settings.smsCost, at: o.updatedAt, status: 'delivered', delivered: 1, failed: 0, channel: 'auto', orderId: o.id });
  });

  const activities = [
    ...orders.slice(-10).map((o) => ({ id: `act_${o.id}`, type: o.status === 'canceled' ? 'danger' : 'order', text: `سفارش ${o.code} برای ${o.customerName} ثبت شد`, at: o.createdAt, link: `#/orders/${o.id}` })),
    ...campaigns.filter((k) => k.status === 'sent').map((k) => ({ id: `act_${k.id}`, type: 'sms', text: `کمپین «${k.name}» برای ${k.recipients.length} مشتری ارسال شد`, at: k.sentAt, link: '#/sms' })),
    ...rateHistory.filter((h) => h.rateId === 'gold18').slice(-3).map((h) => ({ id: `act_${h.id}`, type: 'rate', text: `نرخ طلای ۱۸ عیار از ${num(h.oldValue)} به ${num(h.newValue)} تومان تغییر کرد`, at: h.at, link: '#/rates' })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  const priceCache = {};
  products.forEach((p) => { const pr = calcPrice(p, rates, settings, now); priceCache[p.id] = { total: pr.total, computedAt: pr.computedAt }; });

  return {
    version: DEMO_VERSION,
    seededAt: now.toISOString(),
    settings, rates, rateHistory, products, categories: CATEGORIES.map((c) => ({ ...c })), warehouses: WAREHOUSES,
    customers, orders, collections, banners, campaigns, smsLog, templates: TEMPLATES.map((t) => ({ ...t })),
    movements, activities, priceCache, favorites: ['p03', 'p13', 'p31'],
    consults: [
      { id: 'q1', name: 'نیلوفر رستمی', phone: '09121112233', topic: 'استعلام قیمت سرویس عروس', message: 'برای عروسی هفتهٔ آینده به یک سرویس کامل نیاز دارم.', at: hoursAgo(20, now).toISOString(), status: 'new' },
      { id: 'q2', name: 'کیان مرادی', phone: '09123334455', topic: 'مشاوره خرید حلقه نامزدی', message: 'حلقه ۱۸ عیار با نگین برای نامزدی می‌خواهم.', at: hoursAgo(44, now).toISOString(), status: 'done' },
    ],
    tagLabels: TAG_LABELS,
  };
}

function makeOrder(o, i, products, rates, settings, now) {
  const histRates = o.historical ? { ...rates, gold18: { ...rates.gold18, value: rates.gold18.value * (1 + (Math.sin(i) * 0.012)) }, gold24: { ...rates.gold24, value: rates.gold24.value * (1 + Math.sin(i) * 0.012) }, silver925: { ...rates.silver925, value: rates.silver925.value * (1 + Math.sin(i) * 0.01) } } : rates;
  const items = o.items.map(([pid, qty]) => {
    const p = products.find((x) => x.id === pid);
    const pricing = calcPrice(p, histRates, settings, o.at);
    return { productId: p.id, name: p.name, image: p.image, weight: p.weight, karat: p.karat, qty, unitPrice: pricing.total, pricing };
  });
  const total = sum(items, (it) => it.unitPrice * it.qty);
  const flow = o.status === 'canceled' ? ['new', 'canceled'] : o.historical ? ['new', 'confirmed', 'completed'] : STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(o.status) + 1);
  const history = flow.map((s, k) => ({ status: s, at: new Date(o.at.getTime() + k * 25 * 60000).toISOString(), by: s === 'new' ? 'فروشگاه آنلاین' : 'مدیر فروشگاه', note: k === flow.length - 1 && o.note ? o.note : '' }));
  return {
    id: `o_${i + 101}`, code: `ZG-1405-${101 + i}`, customerId: o.customer.id, customerName: o.customer.name, phone: o.customer.phone,
    items, total, weight: sum(items, (it) => it.weight * it.qty), status: o.status, kind: o.kind, channel: o.channel,
    createdAt: o.at.toISOString(), updatedAt: history[history.length - 1].at, history, note: o.note,
    fulfillment: o.channel === 'walkin' ? 'pickup' : 'delivery', rateAtOrder: rates.gold18.value,
  };
}
