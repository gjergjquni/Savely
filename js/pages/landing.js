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

/* ---------- Savings calculator ---------- */
const form = $('#calc-form');
const fig = $('#calc-fig');
const euro = v => formatMoney(v, 'EUR').replace(/\.00$/, '');
const euroShort = v => formatMoney(v, 'EUR', { compact: v >= 1000 });

/**
 * Month-by-month compound interest.
 * Returns one row per year: how much was paid in and how much is interest.
 */
function project(monthly, years, yearlyRate) {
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

  rows = project(monthly, years, rate);
  const last = rows.at(-1);
  $('#calc-total').textContent = euro(Math.round(last.total));
  $('#calc-in').textContent = euro(last.paid);
  $('#calc-interest').textContent = euro(Math.round(last.interest));
  drawChart(rows);
}

form.addEventListener('input', update);
new ResizeObserver(() => rows.length && drawChart(rows)).observe(fig);
update();
