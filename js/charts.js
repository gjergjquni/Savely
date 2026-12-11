/* ==========================================================
   charts.js — hand-made SVG charts (no chart library).
   Each chart redraws itself when its box changes size
   (ResizeObserver) and shows a tooltip on hover/touch.
   Topics: DOM, SVG, events, closures, array functions.
   ========================================================== */

import { escapeHTML, parseDate } from './utils.js';

const NS = 'http://www.w3.org/2000/svg';

/** Calculates "nice" round axis ticks, e.g. 0, 500, 1000, 1500. */
export function niceTicks(min, max, count = 4) {
  if (max === min) max = min + 1;
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw);
  const start = Math.floor(min / step) * step;
  const ticks = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks.at(-1) < max) ticks.push(ticks.at(-1) + step);
  return ticks;
}

/** Sets up the svg + tooltip inside a .fig box and redraws on resize. */
function mount(container, draw) {
  container.innerHTML = '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.hidden = true;
  container.append(svg, tip);

  const render = () => {
    const W = container.clientWidth;
    const H = container.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    draw({ svg, tip, W, H });
  };
  // Disconnect the old observer if the chart is mounted again
  container._observer?.disconnect();
  const observer = new ResizeObserver(render);
  observer.observe(container);
  container._observer = observer;
  return render;
}

function showTip(tip, html, x, y, W) {
  tip.innerHTML = html;
  tip.hidden = false;
  const w = tip.offsetWidth;
  tip.style.left = `${Math.min(Math.max(x - w / 2, 4), W - w - 4)}px`;
  tip.style.top = `${Math.max(y - tip.offsetHeight - 12, 4)}px`;
}

/* ---------------------------------------------------------
   Area chart — balance over time
   --------------------------------------------------------- */
export function areaChart(container, points, { format = v => v, label = 'Balance' } = {}) {
  if (!points.length) return emptyChart(container, 'No data for this period yet.');
  return mount(container, ({ svg, tip, W, H }) => {
    const m = { top: 24, right: W < 520 ? 12 : 16, bottom: 28, left: W < 520 ? 48 : 60 };
    const values = points.map(p => p.value);
    const ticks = niceTicks(Math.min(0, ...values), Math.max(...values), H < 260 ? 3 : 4);
    const yMin = ticks[0], yMax = ticks.at(-1);
    const x = i => m.left + (i / Math.max(points.length - 1, 1)) * (W - m.left - m.right);
    const y = v => m.top + (1 - (v - yMin) / (yMax - yMin)) * (H - m.top - m.bottom);

    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
    const area = `${line}L${x(points.length - 1)},${y(Math.max(yMin, 0))}L${x(0)},${y(Math.max(yMin, 0))}Z`;

    // Month labels on the x axis: first day of each month
    const monthTicks = points.map((p, i) => ({ p, i })).filter(({ p }) => p.date.endsWith('-01'));
    const every = W < 520 ? 2 : 1;

    svg.setAttribute('aria-label', `${label} chart`);
    svg.innerHTML = `
      <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="var(--chart-area)" stop-opacity=".9"/>
        <stop offset="1" stop-color="var(--chart-area)" stop-opacity=".15"/></linearGradient></defs>
      ${ticks.map(t => `<line class="grid" x1="${m.left}" x2="${W - m.right}" y1="${y(t)}" y2="${y(t)}"/>
        <text class="axis" x="${m.left - 8}" y="${y(t) + 4}" text-anchor="end">${escapeHTML(format(t, true))}</text>`).join('')}
      ${monthTicks.filter((_, k) => k % every === 0).map(({ p, i }) => `
        <text class="axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${parseDate(p.date).toLocaleDateString('en-GB', { month: 'short' })}</text>`).join('')}
      <path d="${area}" fill="url(#areaFill)"/>
      <path d="${line}" class="series-line"/>
      <circle cx="${x(points.length - 1)}" cy="${y(values.at(-1))}" r="5" class="end-dot"/>
      <line class="crosshair" y1="${m.top}" y2="${H - m.bottom}" visibility="hidden"/>
      <circle class="hover-dot" r="5" visibility="hidden"/>
      <rect class="hit" x="${m.left}" y="0" width="${W - m.left - m.right}" height="${H}" fill="transparent"/>`;

    const cross = svg.querySelector('.crosshair');
    const dot = svg.querySelector('.hover-dot');
    const move = e => {
      const box = svg.getBoundingClientRect();
      const px = e.clientX - box.left;
      const i = Math.round(((px - m.left) / (W - m.left - m.right)) * (points.length - 1));
      const p = points[Math.min(Math.max(i, 0), points.length - 1)];
      const idx = points.indexOf(p);
      cross.setAttribute('x1', x(idx)); cross.setAttribute('x2', x(idx));
      dot.setAttribute('cx', x(idx)); dot.setAttribute('cy', y(p.value));
      cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
      showTip(tip, `<span>${parseDate(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span><b>${escapeHTML(format(p.value))}</b>`, x(idx), y(p.value), W);
    };
    const leave = () => {
      tip.hidden = true;
      cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden');
    };
    const hit = svg.querySelector('.hit');
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerleave', leave);
  });
}

/* ---------------------------------------------------------
   Grouped bar chart — income vs expenses per month
   --------------------------------------------------------- */
export function barChart(container, rows, { format = v => v } = {}) {
  if (!rows.length) return emptyChart(container, 'No data for this period yet.');
  return mount(container, ({ svg, tip, W, H }) => {
    const m = { top: 16, right: 8, bottom: 28, left: W < 520 ? 44 : 56 };
    const max = Math.max(1, ...rows.flatMap(r => [r.income, r.expense]));
    const ticks = niceTicks(0, max, 4);
    const top = ticks.at(-1);
    const band = (W - m.left - m.right) / rows.length;
    const barW = Math.max(4, Math.min(28, band * 0.32));
    const gap = 2;
    const y = v => m.top + (1 - v / top) * (H - m.top - m.bottom);
    const base = y(0);
    const bar = (cx, v, cls) => {
      const h = Math.max(0, base - y(v));
      const r = Math.min(4, h / 2, barW / 2);
      // Rounded top corners, square bottom: anchored to the baseline
      return `<path class="${cls}" d="M${cx},${base}V${base - h + r}q0,-${r} ${r},-${r}H${cx + barW - r}q${r},0 ${r},${r}V${base}Z"/>`;
    };
    const skip = W < 420 && rows.length > 6 ? 2 : 1;

    svg.setAttribute('aria-label', 'Income and expenses by month');
    svg.innerHTML = `
      ${ticks.map(t => `<line class="grid" x1="${m.left}" x2="${W - m.right}" y1="${y(t)}" y2="${y(t)}"/>
        <text class="axis" x="${m.left - 8}" y="${y(t) + 4}" text-anchor="end">${escapeHTML(format(t, true))}</text>`).join('')}
      ${rows.map((r, i) => {
        const cx = m.left + band * i + band / 2;
        return `<g class="bar-group" data-i="${i}">
          <rect class="hit" x="${m.left + band * i}" y="${m.top}" width="${band}" height="${H - m.top - m.bottom}" fill="transparent"/>
          ${bar(cx - barW - gap / 2, r.income, 'bar-income')}
          ${bar(cx + gap / 2, r.expense, 'bar-expense')}
          ${i % skip === 0 ? `<text class="axis" x="${cx}" y="${H - 8}" text-anchor="middle">${escapeHTML(r.label)}</text>` : ''}
        </g>`;
      }).join('')}
      <line class="baseline" x1="${m.left}" x2="${W - m.right}" y1="${base}" y2="${base}"/>`;

    svg.querySelectorAll('.bar-group').forEach(g => {
      const r = rows[g.dataset.i];
      const cx = m.left + band * Number(g.dataset.i) + band / 2;
      const show = () => {
        svg.querySelectorAll('.bar-group').forEach(o => o.classList.toggle('dim', o !== g));
        showTip(tip, `<span>${escapeHTML(r.fullLabel || r.label)}</span>
          <div class="tip-row"><i class="sw income"></i>Income <b>${escapeHTML(format(r.income))}</b></div>
          <div class="tip-row"><i class="sw expense"></i>Spent <b>${escapeHTML(format(r.expense))}</b></div>
          <div class="tip-row">Net <b>${escapeHTML(format(r.income - r.expense))}</b></div>`, cx, y(Math.max(r.income, r.expense)), W);
      };
      g.addEventListener('pointerenter', show);
      g.addEventListener('pointerleave', () => {
        tip.hidden = true;
        svg.querySelectorAll('.bar-group').forEach(o => o.classList.remove('dim'));
      });
    });
  });
}

/* ---------------------------------------------------------
   Donut chart — share of spending by category.
   More than `max` slices are folded into "Other".
   --------------------------------------------------------- */
export function donutChart(container, slices, { format = v => v, max = 6, centerLabel = 'Spent' } = {}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (!total) return emptyChart(container, 'Nothing spent in this period.');
  let data = slices;
  if (slices.length > max) {
    const rest = slices.slice(max - 1);
    data = [...slices.slice(0, max - 1), { label: `Other (${rest.length})`, value: rest.reduce((s, x) => s + x.value, 0), color: 'var(--muted-2)' }];
  }
  return mount(container, ({ svg, tip, W, H }) => {
    const R = Math.min(W, H) / 2 - 4;
    const r = R * 0.64;
    const cx = W / 2, cy = H / 2;
    let angle = -Math.PI / 2;
    const gapAngle = data.length > 1 ? 0.012 : 0;
    const arcs = data.map(d => {
      const a0 = angle + gapAngle, a1 = angle + (d.value / total) * Math.PI * 2 - gapAngle;
      angle += (d.value / total) * Math.PI * 2;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rad, a) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`;
      const path = data.length === 1
        ? `M${cx - R},${cy}a${R},${R} 0 1,0 ${R * 2},0a${R},${R} 0 1,0 -${R * 2},0M${cx - r},${cy}a${r},${r} 0 1,1 ${r * 2},0a${r},${r} 0 1,1 -${r * 2},0Z`
        : `M${p(R, a0)}A${R},${R} 0 ${large} 1 ${p(R, a1)}L${p(r, a1)}A${r},${r} 0 ${large} 0 ${p(r, a0)}Z`;
      return { ...d, path, mid: (a0 + a1) / 2 };
    });
    svg.setAttribute('aria-label', 'Spending by category');
    svg.innerHTML = `
      ${arcs.map((a, i) => `<path class="slice" data-i="${i}" d="${a.path}" fill="${a.color}" fill-rule="evenodd"/>`).join('')}
      <text class="donut-label" x="${cx}" y="${cy - 6}" text-anchor="middle">${escapeHTML(centerLabel)}</text>
      <text class="donut-value" x="${cx}" y="${cy + 18}" text-anchor="middle">${escapeHTML(format(total, true))}</text>`;
    svg.querySelectorAll('.slice').forEach(el => {
      const a = arcs[el.dataset.i];
      el.addEventListener('pointerenter', () => {
        svg.querySelectorAll('.slice').forEach(s => s.classList.toggle('dim', s !== el));
        const tx = cx + R * Math.cos(a.mid), ty = cy + R * Math.sin(a.mid);
        showTip(tip, `<span>${escapeHTML(a.label)}</span><b>${escapeHTML(format(a.value))}</b> · ${Math.round(a.value / total * 100)}%`, tx, ty, W);
      });
      el.addEventListener('pointerleave', () => {
        tip.hidden = true;
        svg.querySelectorAll('.slice').forEach(s => s.classList.remove('dim'));
      });
    });
  });
}

/* ---------------------------------------------------------
   HTML bar rows — simple, accessible horizontal bars
   --------------------------------------------------------- */
export function categoryBars(container, items, { format = v => v, total, limit = 6 } = {}) {
  const all = total ?? items.reduce((s, x) => s + x.value, 0);
  if (!items.length) {
    container.innerHTML = '<p class="empty-note">Nothing spent yet in this period.</p>';
    return;
  }
  const max = items[0].value;
  container.innerHTML = items.slice(0, limit).map(it => `
    <li class="hbar">
      <span class="hbar-label"><i class="dot" style="background:${it.color}"></i>${escapeHTML(it.label)}</span>
      <span class="hbar-track"><span class="hbar-fill" style="width:${(it.value / max) * 100}%;background:${it.color}"></span></span>
      <span class="hbar-value">${escapeHTML(format(it.value))}</span>
      <span class="hbar-pct">${Math.round((it.value / all) * 100)}%</span>
    </li>`).join('');
}

/* ---------------------------------------------------------
   Calendar heat map — spending per day of a month
   --------------------------------------------------------- */
export function heatCalendar(container, days, { format = v => v } = {}) {
  const max = Math.max(...days.map(d => d.value), 1);
  const first = parseDate(days[0].date);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const level = v => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  container.innerHTML = `
    ${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="cal-head">${d}</span>`).join('')}
    ${'<span></span>'.repeat(offset)}
    ${days.map(d => `<span class="cal-day l${level(d.value)}" title="${escapeHTML(`${d.date}: ${format(d.value)}`)}">
      <span>${Number(d.date.slice(8))}</span></span>`).join('')}`;
}

function emptyChart(container, message) {
  container._observer?.disconnect();
  container.innerHTML = `<p class="chart-empty">${escapeHTML(message)}</p>`;
}
