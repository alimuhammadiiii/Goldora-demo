/* وضعیت مشترک فروشگاه و داشبورد — یک کلید LocalStorage، اشتراک رویداد، همگام‌سازی بین تب‌ها */
import { buildSeed, DEMO_VERSION } from '../data/seed.js';

const KEY = 'goldora_demo_state';
export const STATE_KEY = KEY;
let state = null;
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === DEMO_VERSION) return s;
    }
  } catch (e) {
    console.warn('خواندن دادهٔ ذخیره‌شده ممکن نشد', e);
  }
  const seeded = buildSeed();
  try { localStorage.setItem(KEY, JSON.stringify(seeded)); } catch (e) { /* حافظهٔ مرورگر در دسترس نیست */ }
  return seeded;
}

export function getState() {
  if (!state) state = load();
  return state;
}
export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.warn('ذخیره‌سازی ممکن نشد', e);
    return false;
  }
}
export function setState(mutator) {
  const s = getState();
  mutator(s);
  persist();
  emit();
  return s;
}
/** تغییر بدون بازرندر (مثلاً علاقه‌مندی در فروشگاه) */
export function setStateSilent(mutator) {
  const s = getState();
  mutator(s);
  persist();
  return s;
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function emit() {
  if (!state) return;
  listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
}
export function resetDemo() {
  state = buildSeed();
  persist();
  emit();
}
export function replaceState(next) {
  state = next;
  emit();
}

window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try {
    replaceState(JSON.parse(e.newValue));
  } catch (err) { /* دادهٔ نامعتبر نادیده گرفته می‌شود */ }
});
