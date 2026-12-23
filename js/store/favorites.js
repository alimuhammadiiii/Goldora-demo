/* علاقه‌مندی‌ها */
import { getState } from '../core/state.js';
import { productGrid } from './components.js';
import { emptyState } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { num } from '../core/format.js';

export function favoritesView(root) {
  const s = getState();
  const items = s.favorites.map((id) => s.products.find((p) => p.id === id && p.status === 'active')).filter(Boolean);
  root.innerHTML = `
    <section class="border-b border-ink-100 bg-white"><div class="container-shell py-6 md:py-8 flex items-center justify-between gap-4"><div><h1 class="text-2xl font-extrabold md:text-3xl">علاقه‌مندی‌ها</h1><p class="mt-1 text-sm text-ink-500">${items.length ? `${num(items.length)} محصول نشانه‌گذاری‌شده` : 'قطعه‌هایی که دوست دارید این‌جا جمع می‌شوند'}</p></div><span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-50 text-danger-500">${icon('heart', 'w-6 h-6', 0)}</span></div></section>
    <section class="container-shell py-8 md:py-10">
      ${items.length ? productGrid(items, s, { eager: 4 }) : emptyState({ iconName: 'heart', title: 'هنوز چیزی به علاقه‌مندی اضافه نکرده‌اید', text: 'روی قلبِ هر محصول بزنید تا این‌جا ذخیره شود و بعداً راحت پیدایش کنید.', action: '<a href="#/products" class="btn btn-primary">دیدن محصولات</a>' })}
    </section>`;
}
