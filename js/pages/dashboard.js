/* ==========================================================
   dashboard.js — the overview page.
   ========================================================== */

import { initApp, $, openTransactionForm } from '../ui.js';
import { areaChart, barChart, categoryBars } from '../charts.js';
import { getRates, convert, CURRENCY_NAMES } from '../currency.js';
import {
  monthKey, addMonths, lastMonths, formatMonth, todayISO, toISODate, relativeDay,
  greeting, escapeHTML, initials, percent, daysInMonth, parseDate,
} from '../utils.js';

const { user, store, money } = initApp();

$('#greeting').textContent = greeting();

function render() {
  const month = monthKey();
  const prev = addMonths(month, -1);
  const now = store.totals(month);
  const before = store.totals(prev);
  const today = todayISO();

  /* ---- Title states the finding of the month ---- */
  const monthName = formatMonth(month, 'long').split(' ')[0];
  let title;
  if (!now.count) title = `Nothing recorded in ${monthName} yet`;
  else if (now.income === 0) title = `${money(now.expense)} spent so far in ${monthName}`;
  else if (now.net >= 0) title = `You kept ${now.rate}% of your ${monthName} income`;
  else title = `You spent ${money(-now.net)} more than you earned in ${monthName}`;
  $('#page-title').textContent = title;

  /* ---- Balance card ---- */
  const balance = store.balance(today);
  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  const change = balance - store.balance(toISODate(monthAgo));
  $('#balance').textContent = money(balance);
  $('#balance-change').textContent = `${change >= 0 ? '▲' : '▼'} ${money(Math.abs(change))} in the last 30 days`;
  $('#kpi-income').textContent = money(now.income);
  $('#kpi-expense').textContent = money(now.expense);
  $('#kpi-net').textContent = money(now.net);
  $('#kpi-rate').textContent = `${now.rate}%`;

  // Compare spending with the same point of last month
  const dayOfMonth = Number(today.slice(8, 10));
  const prevSoFar = store.totalsOf(store.inRange(`${prev}-01`, `${prev}-${String(Math.min(dayOfMonth, daysInMonth(prev))).padStart(2, '0')}`)).expense;
  const delta = $('#kpi-expense-delta');
  if (prevSoFar > 0) {
    const diff = percent(now.expense - prevSoFar, prevSoFar);
    delta.textContent = `${diff > 0 ? '+' : ''}${diff}%`;
    delta.title = 'Compared with the same days last month';
    delta.classList.toggle('bad', diff > 0);
  } else delta.textContent = '';

  /* ---- Balance chart: last 6 months, day by day ---- */
  const from = `${addMonths(month, -5)}-01`;
  $('#balance-range').textContent = `${formatMonth(addMonths(month, -5), 'short')} – ${formatMonth(month, 'short')}`;
  areaChart($('#balance-chart'), store.balanceSeries(from, today), { format: money, label: 'Balance' });

  /* ---- Income vs spending ---- */
  const months = lastMonths(6);
  barChart($('#flow-chart'), store.monthlySeries(months).map(m => ({
    ...m, label: formatMonth(m.key, 'short'), fullLabel: formatMonth(m.key),
  })), { format: money });

  /* ---- Categories this month ---- */
  $('#cat-month').textContent = formatMonth(month);
  categoryBars($('#cat-bars'), store.byCategory(month, 'expense'), { format: money });

  renderRecent();
  renderBudgets(month);
  renderGoals();
  renderInsight(month, now, before);
}

function renderRecent() {
  const list = $('#recent-list');
  const recent = store.transactions.slice(0, 6);
  if (!recent.length) {
    list.innerHTML = `<li class="empty-note">No transactions yet. <button class="btn btn-small btn-primary" type="button" id="first-tx">Add your first one</button></li>`;
    $('#first-tx').addEventListener('click', () => openTransactionForm());
    return;
  }
  list.innerHTML = recent.map(t => {
    const cat = store.category(t.category);
    return `<li class="tx-item">
      <span class="tx-badge" style="background:${cat.color}" aria-hidden="true">${escapeHTML(initials(cat.name))}</span>
      <span class="tx-main"><strong>${escapeHTML(t.note || cat.name)}</strong><span>${escapeHTML(cat.name)} · ${relativeDay(t.date)}</span></span>
      <span class="tx-amount ${t.type === 'income' ? 'income-text' : ''}">${t.type === 'income' ? '+' : '−'}${escapeHTML(money(t.amount))}</span>
    </li>`;
  }).join('');
}

function renderBudgets(month) {
  const list = $('#budget-meters');
  const status = store.budgetStatus(month).slice(0, 4);
  if (!status.length) {
    list.innerHTML = '<li class="empty-note">No budgets yet. <a class="panel-link" href="budgets.html">Set one up</a></li>';
    return;
  }
  list.innerHTML = status.map(b => `
    <li class="meter-row">
      <div class="meter-top"><b>${escapeHTML(b.category.name)}</b>
        <span class="num">${escapeHTML(money(b.used))} of ${escapeHTML(money(b.limit))}</span></div>
      <div class="meter ${b.state}" role="progressbar" aria-label="${escapeHTML(b.category.name)} budget" aria-valuenow="${Math.min(b.pct, 100)}" aria-valuemin="0" aria-valuemax="100">
        <span style="width:${Math.min(b.pct, 100)}%"></span></div>
    </li>`).join('');
}

function renderGoals() {
  const box = $('#goal-list');
  const goals = store.goals.filter(g => !g.completedAt).slice(0, 3);
  if (!goals.length) {
    box.innerHTML = '<p class="empty-note">No active goals. <a class="panel-link" href="goals.html">Create one</a></p>';
    return;
  }
  box.innerHTML = goals.map(g => {
    const pct = Math.min(100, percent(g.saved, g.target));
    return `<div class="goal-mini">
      <strong>${escapeHTML(g.name)}</strong>
      <span class="num">${escapeHTML(money(g.saved))} / ${escapeHTML(money(g.target))}</span>
      <div class="meter" role="progressbar" aria-label="${escapeHTML(g.name)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%;background:${g.color}"></span></div>
    </div>`;
  }).join('');
}

/** One helpful sentence built from the data. */
function renderInsight(month, now, before) {
  const box = $('#insight');
  const top = store.byCategory(month, 'expense')[0];
  const over = store.budgetStatus(month).filter(b => b.state === 'over');
  const target = user.settings?.savingsTarget ?? 20;
  let text, warn = false;

  if (over.length) {
    warn = true;
    text = `${over.map(b => b.category.name).join(' and ')} ${over.length > 1 ? 'are' : 'is'} over budget this month by ${money(over.reduce((s, b) => s - b.left, 0))}.`;
  } else if (now.income && now.rate >= target) {
    text = `You are on track: you saved ${now.rate}% this month, above your ${target}% target.`;
  } else if (now.income && now.rate < target) {
    warn = true;
    const needed = Math.max(0, (now.income * target) / 100 - now.net);
    text = `Save ${money(needed)} more this month to reach your ${target}% savings target.`;
  } else if (top) {
    text = `Your biggest expense this month is ${top.label.toLowerCase()} (${money(top.value)}).`;
  } else {
    text = 'Add your income and expenses to see insights about your spending.';
  }
  if (!warn && top && before.expense && now.expense < before.expense) {
    text += ` Spending is lower than in ${formatMonth(addMonths(month, -1), 'long').split(' ')[0]}.`;
  }
  box.className = `insight${warn ? ' warn' : ''}`;
  box.innerHTML = `<svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#${warn ? 'i-alert' : 'i-check'}"/></svg><p>${escapeHTML(text)}</p>`;
}

/* ---------- Currency converter (external API) ---------- */
async function setupConverter() {
  const form = $('#fx-form');
  const { from, to, amount } = form.elements;
  const options = Object.entries(CURRENCY_NAMES)
    .map(([code, name]) => `<option value="${code}">${code} · ${name}</option>`).join('');
  from.innerHTML = options;
  to.innerHTML = options;
  from.value = store.currency;
  to.value = store.currency === 'USD' ? 'EUR' : 'USD';

  let data = null;
  const update = () => {
    if (!data) return;
    const value = convert(Number(amount.value) || 0, from.value, to.value, data.rates);
    $('#fx-result').textContent = Number.isFinite(value)
      ? new Intl.NumberFormat('en-IE', { style: 'currency', currency: to.value }).format(value) : '—';
  };
  const load = async force => {
    $('#fx-meta').textContent = 'Loading exchange rates…';
    data = await getRates({ force });
    const when = data.date ? parseDate(data.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
    $('#fx-meta').textContent = data.source === 'offline'
      ? 'Offline: using approximate rates.'
      : `European Central Bank rates from ${when}. ALL and MKD are approximate.`;
    update();
  };
  form.addEventListener('input', update);
  $('#fx-swap').addEventListener('click', () => {
    [from.value, to.value] = [to.value, from.value]; // swap with destructuring
    update();
  });
  $('#fx-refresh').addEventListener('click', () => load(true));
  await load(false);
}

store.addEventListener('change', render);
document.addEventListener('themechange', render);
render();
setupConverter();
