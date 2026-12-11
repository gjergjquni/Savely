/* ==========================================================
   budgets.js — monthly category limits, forecast, 50/30/20.
   ========================================================== */

import { initApp, $, toast } from '../ui.js';
import { categoryBars } from '../charts.js';
import { monthKey, formatMonth, daysInMonth, todayISO, escapeHTML, percent, round2, lastMonths, addMonths } from '../utils.js';

const { store, money } = initApp();
const monthInput = $('#month');
monthInput.value = monthKey();
monthInput.max = monthKey();

// Which categories count as needs / wants / savings for the 50/30/20 rule
const GROUPS = {
  needs: ['housing', 'groceries', 'utilities', 'transport', 'health', 'education'],
  wants: ['dining', 'entertainment', 'shopping', 'subscriptions', 'other'],
  savings: ['savings'],
};

function render() {
  const month = monthInput.value || monthKey();
  const isCurrent = month === monthKey();
  const status = store.budgetStatus(month);
  const totalLimit = status.reduce((s, b) => s + b.limit, 0);
  const totalUsed = status.reduce((s, b) => s + b.used, 0);
  const days = daysInMonth(month);
  const today = Number(todayISO().slice(8, 10));
  const daysLeft = isCurrent ? days - today + 1 : 0;

  $('#page-sub').textContent = `${formatMonth(month)} · ${isCurrent ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : 'past month'}`;

  /* ---- Summary card ---- */
  const pct = percent(totalUsed, totalLimit);
  $('#bt-label').textContent = totalLimit ? `Spent of your ${money(totalLimit)} budget` : 'No budgets set for this month';
  $('#bt-spent').textContent = money(totalUsed);
  const meter = $('#bt-meter');
  meter.classList.toggle('over', pct > 100);
  meter.setAttribute('aria-valuenow', Math.min(pct, 100));
  meter.firstElementChild.style.width = `${Math.min(pct, 100)}%`;
  const left = round2(totalLimit - totalUsed);
  $('#bt-facts').innerHTML = totalLimit ? `
    <span>${left >= 0 ? 'Left' : 'Over by'} <b>${escapeHTML(money(Math.abs(left)))}</b></span>
    <span>Used <b>${pct}%</b></span>
    ${isCurrent && left > 0 ? `<span>You can spend <b>${escapeHTML(money(left / daysLeft))}</b> a day</span>` : ''}` : '<span>Press “Set budgets” to add your first limits.</span>';

  /* ---- Category cards ---- */
  $('#budget-count').textContent = status.length ? `${status.filter(b => b.state === 'over').length} over · ${status.length} total` : '';
  $('#budget-list').innerHTML = status.length ? status.map(b => {
    // Forecast: if you keep spending at this speed, where will you end the month?
    const forecast = isCurrent && today > 3 ? round2((b.used / today) * days) : null;
    const label = { ok: 'On track', warning: 'Close to limit', over: 'Over budget' }[b.state];
    return `<li class="budget-card ${b.state}">
      <header>
        <h3><i class="dot" style="background:${b.category.color}"></i>${escapeHTML(b.category.name)}</h3>
        <span class="badge ${b.state}">${label}</span>
      </header>
      <div class="amounts"><b>${escapeHTML(money(b.used))}</b><span>of ${escapeHTML(money(b.limit))}</span></div>
      <div class="meter ${b.state}" role="progressbar" aria-label="${escapeHTML(b.category.name)}" aria-valuenow="${Math.min(b.pct, 100)}" aria-valuemin="0" aria-valuemax="100">
        <span style="width:${Math.min(b.pct, 100)}%"></span></div>
      <p class="forecast">${b.left >= 0 ? `${escapeHTML(money(b.left))} left` : `${escapeHTML(money(-b.left))} over`}${forecast !== null
        ? ` · on pace for ${escapeHTML(money(forecast))}${forecast > b.limit ? ' by month end' : ''}` : ''}</p>
    </li>`;
  }).join('') : '<li class="empty-note">No budgets yet. Press “Set budgets” to choose monthly limits.</li>';

  /* ---- Spending in categories with no limit ---- */
  const budgets = store.budgets;
  categoryBars($('#unbudgeted'), store.byCategory(month, 'expense').filter(c => !budgets[c.id] && c.id !== 'savings'), { format: money });
  if (!$('#unbudgeted').children.length || $('#unbudgeted').querySelector('.empty-note')) {
    $('#unbudgeted').innerHTML = '<li class="empty-note">All your spending this month has a budget.</li>';
  }

  renderRule(month);
}

/* ---------- 50/30/20 planner ---------- */
const ruleIncome = $('#rule-income');
$('#rule-currency').textContent = money(0).replace(/[\d.,\s]/g, '');

function renderRule(month = monthInput.value) {
  if (!ruleIncome.value) ruleIncome.value = store.totals(month).income || store.totals(addMonths(month, -1)).income || '';
  const income = Number(ruleIncome.value) || 0;
  $('#rule-needs').textContent = money(income * 0.5);
  $('#rule-wants').textContent = money(income * 0.3);
  $('#rule-save').textContent = money(income * 0.2);

  const spent = store.byCategory(month, 'expense');
  const actual = ids => spent.filter(s => ids.includes(s.id)).reduce((t, s) => t + s.value, 0);
  const totals = store.totals(month);
  const realIncome = totals.income || income;
  const share = v => (realIncome ? Math.round((v / realIncome) * 100) : 0);
  const savedActual = actual(GROUPS.savings) + Math.max(0, totals.net);
  $('#rule-needs-actual').textContent = `You: ${share(actual(GROUPS.needs))}%`;
  $('#rule-wants-actual').textContent = `You: ${share(actual(GROUPS.wants))}%`;
  $('#rule-save-actual').textContent = `You: ${share(savedActual)}%`;
}
ruleIncome.addEventListener('input', () => renderRule());

/* ---------- Edit budgets dialog ---------- */
const dialog = $('#budget-dialog');
const fields = $('#budget-fields');

function averageSpending(categoryId) {
  const months = lastMonths(3, addMonths(monthKey(), -1));
  const total = months.reduce((s, m) => s + (store.byCategory(m, 'expense').find(c => c.id === categoryId)?.value || 0), 0);
  return round2(total / months.length);
}

$('#edit-budgets').addEventListener('click', () => {
  const budgets = store.budgets;
  fields.innerHTML = store.categories('expense').filter(c => c.id !== 'savings').map(c => `
    <div class="budget-edit-row">
      <label for="b-${c.id}"><span class="cat-chip"><i class="dot" style="background:${c.color}"></i>${escapeHTML(c.name)}</span>
        <small class="muted" style="display:block">avg ${escapeHTML(money(averageSpending(c.id)))}/month</small></label>
      <input class="input" type="number" min="0" step="5" id="b-${c.id}" name="${c.id}" value="${budgets[c.id] ?? ''}" placeholder="No limit" data-avg="${averageSpending(c.id)}">
    </div>`).join('');
  dialog.showModal();
});

$('#budget-suggest').addEventListener('click', () => {
  // Suggest the average rounded up to the next 5, for categories that had spending
  fields.querySelectorAll('input').forEach(input => {
    const avg = Number(input.dataset.avg);
    if (avg > 0) input.value = Math.ceil(avg / 5) * 5;
  });
});

$('#budget-form').addEventListener('submit', e => {
  if (e.submitter?.value !== 'save') return;
  const map = {};
  new FormData(e.target).forEach((value, key) => { map[key] = Number(value) || 0; });
  store.setBudgets(map);
  toast('Budgets saved', { type: 'success' });
});

monthInput.addEventListener('change', () => { ruleIncome.value = ''; render(); });
store.addEventListener('change', render);
render();
