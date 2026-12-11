/* ==========================================================
   reports.js — trends for a chosen period.
   ========================================================== */

import { initApp, $ } from '../ui.js';
import { barChart, donutChart, categoryBars, heatCalendar } from '../charts.js';
import { monthKey, lastMonths, formatMonth, formatDate, escapeHTML, percent, round2, todayISO } from '../utils.js';

const { store, money } = initApp();
const periodSelect = $('#period');
const calMonth = $('#cal-month');
calMonth.value = monthKey();
calMonth.max = monthKey();

function periodMonths() {
  const value = periodSelect.value;
  if (value === 'year') {
    const now = Number(monthKey().slice(5, 7));
    return lastMonths(now);
  }
  return lastMonths(Number(value));
}

function render() {
  const months = periodMonths();
  const from = `${months[0]}-01`;
  const to = `${months.at(-1)}-31`;
  const list = store.inRange(from, to);
  const totals = store.totalsOf(list);
  const series = store.monthlySeries(months);

  $('#period-label').textContent = `${formatMonth(months[0])} to ${formatMonth(months.at(-1))}`;
  $('#page-title').textContent = totals.income
    ? `You saved ${money(totals.net)} in ${months.length} month${months.length > 1 ? 's' : ''}`
    : 'Reports';

  $('#r-income').textContent = money(totals.income);
  $('#r-expense').textContent = money(totals.expense);
  $('#r-net').textContent = money(totals.net);
  $('#r-net').className = totals.net >= 0 ? 'income-text' : 'expense-text';
  $('#r-avg').textContent = money(totals.expense / months.length);
  $('#r-rate').textContent = `${totals.rate}%`;

  barChart($('#r-flow'), series.map(m => ({ ...m, label: formatMonth(m.key, 'short'), fullLabel: formatMonth(m.key) })), { format: money });

  const cats = store.byCategory(list, 'expense');
  donutChart($('#r-donut'), cats, { format: money, centerLabel: 'Total spent' });
  categoryBars($('#r-cat-bars'), cats, { format: money, limit: 8 });

  /* ---- Top 5 single expenses ---- */
  // Show each description once (rent every month would otherwise fill the list)
  const seen = new Set();
  const top = list.filter(t => t.type === 'expense' && t.category !== 'savings')
    .sort((a, b) => b.amount - a.amount)
    .filter(t => {
      const key = (t.note || t.category).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5);
  $('#top-list').innerHTML = top.length ? top.map(t => `
    <li><span><strong>${escapeHTML(t.note || store.categoryName(t.category))}</strong>
      <small>${escapeHTML(store.categoryName(t.category))} · ${formatDate(t.date)}</small></span>
      <span class="num expense-text"><b>${escapeHTML(money(t.amount))}</b></span></li>`).join('')
    : '<li class="empty-note" style="display:block">No expenses in this period.</li>';

  renderTable(series);
  renderCalendar();
}

function renderTable(series) {
  const table = $('#month-table');
  table.tBodies[0].innerHTML = [...series].reverse().map(m => `
    <tr>
      <th scope="row">${formatMonth(m.key)}</th>
      <td class="col-amount">${escapeHTML(money(m.income))}</td>
      <td class="col-amount">${escapeHTML(money(m.expense))}</td>
      <td class="col-amount ${m.net >= 0 ? 'income-text' : 'expense-text'}">${escapeHTML(money(m.net))}</td>
      <td class="col-amount">${m.income ? `${m.rate}%` : '—'}</td>
    </tr>`).join('');
  const income = round2(series.reduce((s, m) => s + m.income, 0));
  const expense = round2(series.reduce((s, m) => s + m.expense, 0));
  table.tFoot.innerHTML = `<tr>
    <th scope="row">Total</th>
    <td class="col-amount">${escapeHTML(money(income))}</td>
    <td class="col-amount">${escapeHTML(money(expense))}</td>
    <td class="col-amount">${escapeHTML(money(income - expense))}</td>
    <td class="col-amount">${income ? `${percent(income - expense, income)}%` : '—'}</td>
  </tr>`;
}

function renderCalendar() {
  const month = calMonth.value || monthKey();
  const days = store.dailySpending(month);
  heatCalendar($('#calendar'), days, { format: money });
  const spendDays = days.filter(d => d.value > 0);
  const noSpend = days.filter(d => d.value === 0 && (month < monthKey() || d.date <= todayISO())).length;
  const busiest = [...days].sort((a, b) => b.value - a.value)[0];
  $('#cal-note').textContent = spendDays.length
    ? `${noSpend} no-spend day${noSpend === 1 ? '' : 's'}. Busiest day: ${formatDate(busiest.date, { day: 'numeric', month: 'long' })} (${money(busiest.value)}). Savings transfers are not counted.`
    : 'No spending recorded this month.';
}

periodSelect.addEventListener('change', render);
calMonth.addEventListener('change', renderCalendar);
$('#print').addEventListener('click', () => window.print());
store.addEventListener('change', render);
render();
