/* ==========================================================
   utils.js — small helper functions shared by every page.
   Topics: functions, arrow functions, template literals,
   Intl API, regular expressions, closures (debounce).
   ========================================================== */

/** Creates a short unique id, e.g. "t_lq3k9z_4f2a". */
export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

/** Escapes text before it is put inside an HTML string (prevents XSS). */
export function escapeHTML(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, ch => map[ch]);
}

/* ---------- Money ---------- */

// Cache formatters: creating Intl objects is slow, so we keep them in a closure.
const formatters = new Map();

export function formatMoney(amount, currency = 'EUR', { sign = false, compact = false } = {}) {
  const key = `${currency}|${compact}`;
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency,
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : 2,
      minimumFractionDigits: compact ? 0 : 2,
    }));
  }
  const text = formatters.get(key).format(Math.abs(amount));
  if (!sign) return amount < 0 ? `−${text}` : text;
  return (amount < 0 ? '−' : '+') + text;
}

/** Rounds to cents to avoid floating point errors like 0.1 + 0.2. */
export const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/* ---------- Dates ----------
   We always store dates as "YYYY-MM-DD" strings in local time.
   new Date("2026-03-01") would be parsed as UTC, so we build dates manually. */

export const pad = n => String(n).padStart(2, '0');

export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}

export const todayISO = () => toISODate(new Date());
export const monthKey = (iso = todayISO()) => iso.slice(0, 7); // "2026-12"

export function addMonths(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Returns an array of month keys ending with `endKey`, e.g. last 6 months. */
export function lastMonths(count, endKey = monthKey()) {
  return Array.from({ length: count }, (_, i) => addMonths(endKey, i - count + 1));
}

export function daysInMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/* ---------- Dates in the chosen language (English or Albanian) ---------- */
// i18n.js sets <html lang="sq"> when Albanian is chosen. Not every browser
// ships Albanian month names in Intl, so they are written out here.
const SQ_MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const SQ_MONTHS_SHORT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'];
const SQ_DAYS = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];
const isAlbanian = () => typeof document !== 'undefined' && document.documentElement.lang === 'sq';
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

/** Like toLocaleDateString('en-GB', opts), but also speaks Albanian. */
export function localDate(date, opts = {}) {
  if (!isAlbanian()) return date.toLocaleDateString('en-GB', opts);
  const parts = [];
  if (opts.weekday) parts.push(SQ_DAYS[date.getDay()]);
  if (opts.day) parts.push(String(date.getDate()));
  if (opts.month) parts.push(opts.month === 'long' ? SQ_MONTHS[date.getMonth()] : SQ_MONTHS_SHORT[date.getMonth()]);
  if (opts.year) parts.push(String(date.getFullYear()));
  // A month on its own ("Dhjetor 2026", "Dhj") starts with a capital letter
  return opts.day || opts.weekday ? parts.join(' ') : capital(parts.join(' '));
}

export function formatMonth(key, style = 'long') {
  return localDate(parseDate(`${key}-01`), {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
  });
}

export function formatDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return localDate(parseDate(iso), opts);
}

/** "Today", "Yesterday", or a short date. */
export function relativeDay(iso) {
  const diff = Math.round((parseDate(todayISO()) - parseDate(iso)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff < 7) return localDate(parseDate(iso), { weekday: 'long' });
  return formatDate(iso, { day: 'numeric', month: 'short' });
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ---------- Misc ---------- */

/** Debounce: waits until the user stops typing before running fn (closure). */
export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const initials = name =>
  String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');

/** Groups an array into an object using a key function (uses reduce). */
export const groupBy = (list, keyFn) =>
  list.reduce((acc, item) => {
    const key = keyFn(item);
    (acc[key] ||= []).push(item);
    return acc;
  }, {});

export const sum = (list, fn = x => x) => round2(list.reduce((total, x) => total + fn(x), 0));

/** Seeded random generator, used to create the same demo data every time. */
export function seededRandom(seed = 42) {
  let s = seed % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Triggers a file download created in the browser (Blob + object URL). */
export function downloadFile(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Reads a File chosen in <input type="file"> as text or data URL (Promise). */
export function readFile(file, as = 'text') {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(reader.error));
    as === 'dataURL' ? reader.readAsDataURL(file) : reader.readAsText(file);
  });
}
