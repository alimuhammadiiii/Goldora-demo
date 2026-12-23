/* ابزارهای عمومی کمکی */
import { enDigits } from './format.js';

export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const sum = (arr, fn = (x) => x) => (arr || []).reduce((a, b) => a + (Number(fn(b)) || 0), 0);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const unique = (arr) => [...new Set(arr)];
export const groupBy = (arr, fn) => (arr || []).reduce((acc, x) => { const k = fn(x); (acc[k] = acc[k] || []).push(x); return acc; }, {});
export const sortBy = (arr, fn, desc = false) => [...(arr || [])].sort((a, b) => { const x = fn(a); const y = fn(b); return (x > y ? 1 : x < y ? -1 : 0) * (desc ? -1 : 1); });
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function parseNum(v) {
  const n = parseFloat(enDigits(String(v ?? '').replace(/[^0-9.-]/g, '')));
  return Number.isFinite(n) ? n : 0;
}
export const phoneDigits = (v) => enDigits(String(v ?? '')).replace(/\D/g, '');
export const isValidPhone = (p) => /^09\d{9}$/.test(phoneDigits(p));
export const formatPhone = (p) => { const d = phoneDigits(p); return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`.replace(/\d/g, (x) => '۰۱۲۳۴۵۶۷۸۹'[+x]) : String(p ?? ''); };
export const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(' ');

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function csvDownload(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function loadImageFile(file, max = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('فایل انتخاب‌شده تصویر نیست'));
    if (file.size > 12 * 1024 * 1024) return reject(new Error('حجم تصویر باید کمتر از ۱۲ مگابایت باشد'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('خواندن تصویر ممکن نشد')); };
    img.src = url;
  });
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
