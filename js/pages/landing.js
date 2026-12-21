/* ==========================================================
   landing.js — the public home page.
   Topics: DOM events, loops (compound interest), SVG drawing,
   ResizeObserver, IntersectionObserver, the <output> element.
   ========================================================== */

import { currentUser } from '../auth.js';
import { formatMoney, escapeHTML } from '../utils.js';
import { niceTicks } from '../charts.js';

const $ = sel => document.querySelector(sel);

/* ---------- Header ---------- */
$('#year').textContent = new Date().getFullYear();

const toggle = $('#nav-toggle');
const nav = $('#site-nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
nav.addEventListener('click', e => {
  if (e.target.closest('a')) {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

// Add a shadow to the sticky header once the hero has scrolled away
const header = $('.site-header');
new IntersectionObserver(([entry]) => header.classList.toggle('scrolled', !entry.isIntersecting))
  .observe($('.hero-text'));

// If the visitor is already signed in, offer a shortcut to the app
const user = currentUser();
if (user) {
  $('#nav-actions').innerHTML = `<a class="btn btn-lime" href="dashboard.html">Open my dashboard</a>`;
}

/* ---------- Search and filter the six feature cards ---------- */
// Topics: input / click events, regular expressions, Array.filter,
// the hidden attribute, aria-pressed and an aria-live message.
const featureSearch = $('#feature-search');
const featureCards = [...document.querySelectorAll('#feature-list > li')];
const filterButtons = [...document.querySelectorAll('.feature-filters [data-filter]')];
let featureGroup = 'all';

// Escapes characters such as "." or "(" so the user's text is matched literally
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function filterFeatures() {
  const query = featureSearch.value.trim().replace(/\s+/g, ' ');
  // Every word must appear somewhere in the card (case-insensitive), e.g. "csv report"
  const words = query ? query.split(' ').map(w => new RegExp(escapeRegExp(w), 'i')) : [];

  const visible = featureCards.filter(card => {
    const inGroup = featureGroup === 'all' || card.dataset.group === featureGroup;
    const text = `${card.textContent} ${card.dataset.keywords}`;
    const show = inGroup && words.every(re => re.test(text));
    card.hidden = !show;
    return show;
  });

  $('#feature-list').classList.toggle('is-filtered', visible.length < featureCards.length);
  $('#feature-count').textContent = `Showing ${visible.length} of ${featureCards.length} features`;
  $('#feature-empty').hidden = visible.length > 0;
  $('#feature-empty-text').textContent = query
    ? `No feature matches “${query}”.`
    : 'No feature matches your search.';
}

featureSearch.addEventListener('input', filterFeatures);
filterButtons.forEach(button => button.addEventListener('click', () => {
  featureGroup = button.dataset.filter;
  filterButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  filterFeatures();
}));
$('#feature-clear').addEventListener('click', () => {
  featureSearch.value = '';
  featureGroup = 'all';
  filterButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
  filterFeatures();
  featureSearch.focus();
});

/* ---------- Savings calculator ---------- */
// The three sliders are <input type="range">. Their HTML attributes set the limits:
//   min  = the smallest value allowed     (e.g. min="10"  → at least €10 a month)
//   max  = the largest value allowed      (e.g. max="1000"→ at most €1,000 a month)
//   step = how much one move changes it   (e.g. step="0.5" → 0%, 0.5%, 1% … for interest)
//   value= the starting position when the page loads
// The browser keeps the slider inside these limits, but project() below still
// checks its own parameters, so it is safe to call from anywhere.
const LIMITS = {
  monthly: { min: 10, max: 1000 },
  years: { min: 1, max: 30 },
  yearlyRate: { min: 0, max: 8 },
};
const form = $('#calc-form');
const fig = $('#calc-fig');
const euro = v => formatMoney(v, 'EUR').replace(/\.00$/, '');
const euroShort = v => formatMoney(v, 'EUR', { compact: v >= 1000 });

/**
 * Month-by-month compound interest.
 * Returns one row per year: how much was paid in and how much is interest.
 */
function project(monthly, years, yearlyRate) {
  // Independent parameter checks: each one must be a finite number inside its range,
  // and the number of years must be a whole number.
  const params = { monthly, years, yearlyRate };
  for (const [name, value] of Object.entries(params)) {
    const { min, max } = LIMITS[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError(`project(): "${name}" must be a number, got ${value}`);
    }
    if (value < min || value > max) {
      throw new RangeError(`project(): "${name}" must be between ${min} and ${max}, got ${value}`);
    }
  }
  if (!Number.isInteger(years)) throw new RangeError(`project(): "years" must be a whole number, got ${years}`);

  const r = yearlyRate / 100 / 12;
  let balance = 0;
  const rows = [];
  for (let month = 1; month <= years * 12; month++) {
    balance = balance * (1 + r) + monthly;
    if (month % 12 === 0) {
      const paid = monthly * month;
      rows.push({ year: month / 12, paid, interest: balance - paid, total: balance });
    }
  }
  return rows;
}

function drawChart(rows) {
  const W = fig.clientWidth;
  const H = fig.clientHeight;
  if (!W || !H) return;
  const m = { top: 28, right: 8, bottom: 26, left: W < 480 ? 44 : 56 };
  const ticks = niceTicks(0, rows.at(-1).total, 4);
  const top = ticks.at(-1);
  const band = (W - m.left - m.right) / rows.length;
  const barW = Math.max(3, Math.min(42, band - (rows.length > 15 ? 3 : 8)));
  const y = v => m.top + (1 - v / top) * (H - m.top - m.bottom);
  const labelEvery = Math.ceil(rows.length / (W < 480 ? 6 : 12));

  fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Savings growth by year">
    ${ticks.map(t => `<line class="grid" x1="${m.left}" x2="${W - m.right}" y1="${y(t)}" y2="${y(t)}"/>
      <text x="${m.left - 8}" y="${y(t) + 4}" text-anchor="end">${escapeHTML(euroShort(t))}</text>`).join('')}
    ${rows.map((row, i) => {
      const x = m.left + band * i + (band - barW) / 2;
      const hPaid = y(0) - y(row.paid);
      const hInt = y(row.paid) - y(row.total);
      return `<g><title>Year ${row.year}: ${euro(row.total)} (${euro(row.interest)} interest)</title>
        <rect class="in" x="${x}" y="${y(row.paid)}" width="${barW}" height="${Math.max(0, hPaid)}" rx="2"/>
        ${hInt > 1 ? `<rect class="int" x="${x}" y="${y(row.total)}" width="${barW}" height="${hInt - 2}" rx="2"/>` : ''}
        ${(i + 1) % labelEvery === 0 || i === rows.length - 1 ? `<text x="${x + barW / 2}" y="${H - 8}" text-anchor="middle">${row.year}y</text>` : ''}
      </g>`;
    }).join('')}
    <text class="total-label" x="${Math.min(W - m.right, m.left + band * (rows.length - 0.5))}" y="${y(rows.at(-1).total) - 10}" text-anchor="end">${escapeHTML(euro(rows.at(-1).total))}</text>
  </svg>`;
}

let rows = [];
function update() {
  const monthly = Number(form.elements.monthly.value);
  const years = Number(form.elements.years.value);
  const rate = Number(form.elements.rate.value);
  $('#out-monthly').value = euro(monthly);
  $('#out-years').value = `${years} year${years > 1 ? 's' : ''}`;
  $('#out-rate').value = `${rate}%`;

  try {
    rows = project(monthly, years, rate);
  } catch (err) {
    // Should never happen with the sliders, but never draw from bad input
    console.error(err);
    return;
  }
  const last = rows.at(-1);
  $('#calc-total').textContent = euro(Math.round(last.total));
  $('#calc-in').textContent = euro(last.paid);
  $('#calc-interest').textContent = euro(Math.round(last.interest));
  drawChart(rows);
}

form.addEventListener('input', update);
new ResizeObserver(() => rows.length && drawChart(rows)).observe(fig);
update();
