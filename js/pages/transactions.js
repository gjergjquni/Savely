/* ==========================================================
   transactions.js — searchable, sortable, paginated table.
   Topics: event delegation, form events, debounce, sorting,
   URLSearchParams, CSV with regular expressions, FileReader.
   ========================================================== */

import { initApp, $, $$, toast, confirmDialog, openTransactionForm } from '../ui.js';
import { PAYMENT_METHODS } from '../store.js';
import { escapeHTML, formatDate, debounce, downloadFile, readFile, todayISO } from '../utils.js';
import { patterns, parseAmount } from '../validation.js';

const { store, money } = initApp();

const form = $('#filters');
const body = $('#tx-body');
const state = { sort: 'date', dir: 'desc', page: 1, pageSize: 15, selected: new Set() };

/* ---------- Filters (kept in the URL so a filtered view can be bookmarked) ---------- */

function fillCategoryFilter() {
  const select = form.elements.category;
  const current = select.value;
  const group = (type, label) => `<optgroup label="${label}">${store.categories(type)
    .map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('')}</optgroup>`;
  select.innerHTML = `<option value="all">All categories</option>${group('expense', 'Expenses')}${group('income', 'Income')}`;
  select.value = current || 'all';
}

function readFilters() {
  return Object.fromEntries(new FormData(form));
}

function loadFiltersFromURL() {
  const params = new URLSearchParams(location.search);
  for (const [key, value] of params) {
    if (form.elements[key]) form.elements[key].value = value;
  }
}

function saveFiltersToURL(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => { if (v && v !== 'all') params.set(k, v); });
  const query = params.toString();
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

/* ---------- Rendering ---------- */

function render() {
  const filters = readFilters();
  saveFiltersToURL(filters);
  const rows = store.query({ ...filters, sort: state.sort, dir: state.dir });
  const pages = Math.max(1, Math.ceil(rows.length / state.pageSize));
  state.page = Math.min(state.page, pages);
  const start = (state.page - 1) * state.pageSize;
  const pageRows = rows.slice(start, start + state.pageSize);

  // Remove selections that are no longer visible in the filtered list
  const visibleIds = new Set(rows.map(r => r.id));
  state.selected.forEach(id => { if (!visibleIds.has(id)) state.selected.delete(id); });

  const totals = store.totalsOf(rows);
  $('#tx-count').textContent = `${store.transactions.length} transactions recorded.`;
  $('#summary').innerHTML = `
    <span>${rows.length} shown</span>
    <span>Income <b class="income-text">${escapeHTML(money(totals.income))}</b></span>
    <span>Spent <b class="expense-text">${escapeHTML(money(totals.expense))}</b></span>
    <span>Net <b>${escapeHTML(money(totals.net))}</b></span>`;

  if (!pageRows.length) {
    const filtered = Object.values(filters).some(v => v && v !== 'all');
    body.innerHTML = `<tr><td colspan="7">
      <div class="empty-state">
        <svg viewBox="0 0 120 80" aria-hidden="true"><rect x="10" y="10" width="100" height="60" rx="8" fill="var(--surface-2)"/><rect x="22" y="24" width="50" height="6" rx="3" fill="var(--rule-strong)"/><rect x="22" y="38" width="76" height="6" rx="3" fill="var(--rule)"/><rect x="22" y="52" width="36" height="6" rx="3" fill="var(--rule)"/></svg>
        <h3>${filtered ? 'No transactions match these filters' : 'No transactions yet'}</h3>
        <p>${filtered ? 'Try clearing a filter or searching for something else.' : 'Add an expense or your salary to get started.'}</p>
        ${filtered ? '<button class="btn btn-ghost" type="button" data-clear>Clear filters</button>' : '<button class="btn btn-primary" type="button" data-new>Add a transaction</button>'}
      </div></td></tr>`;
  } else {
    body.innerHTML = pageRows.map(rowHTML).join('');
  }

  $('#foot-label').textContent = `Total of ${rows.length} shown`;
  $('#foot-total').textContent = money(totals.net);
  $('#foot-total').className = `col-amount ${totals.net >= 0 ? 'income-text' : 'expense-text'}`;

  renderPagination(rows.length, pages);
  renderSortHeaders();
  updateSelectionUI(pageRows);
}

function rowHTML(t) {
  const cat = store.category(t.category);
  const isIncome = t.type === 'income';
  const recurring = t.recurring || t.recurringOf
    ? `<span class="recurring-mark" title="${t.recurring ? 'Repeats monthly' : 'Created from a monthly repeat'}"><svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#i-repeat"/></svg><span class="visually-hidden">recurring</span></span>` : '';
  return `<tr data-id="${t.id}" class="${state.selected.has(t.id) ? 'selected' : ''}">
    <td class="col-check"><input type="checkbox" data-select aria-label="Select ${escapeHTML(t.note || cat.name)}" ${state.selected.has(t.id) ? 'checked' : ''}></td>
    <td class="col-date num"><time datetime="${t.date}">${formatDate(t.date)}</time></td>
    <td class="note-cell">${escapeHTML(t.note || cat.name)}${recurring}
      ${t.tags?.length ? `<small>${t.tags.map(tag => `<span class="tag">#${escapeHTML(tag)}</span>`).join('')}</small>` : ''}</td>
    <td class="col-cat"><span class="cat-chip"><i class="dot" style="background:${cat.color}"></i>${escapeHTML(cat.name)}</span></td>
    <td class="col-method">${PAYMENT_METHODS[t.method] || 'Other'}</td>
    <td class="col-amount ${isIncome ? 'income-text' : ''}">${isIncome ? '+' : '−'}${escapeHTML(money(t.amount))}</td>
    <td class="col-actions">
      <button class="icon-btn" type="button" data-edit aria-label="Edit"><svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#i-edit"/></svg></button>
      <button class="icon-btn danger" type="button" data-delete aria-label="Delete"><svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#i-trash"/></svg></button>
    </td>
  </tr>`;
}

function renderPagination(total, pages) {
  const from = total ? (state.page - 1) * state.pageSize + 1 : 0;
  const to = Math.min(total, state.page * state.pageSize);
  $('#page-info').textContent = total ? `Showing ${from}–${to} of ${total}` : '';
  const nums = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - state.page) <= 1) nums.push(p);
    else if (nums.at(-1) !== '…') nums.push('…');
  }
  $('#pages').innerHTML = pages < 2 ? '' : `
    <button class="btn btn-ghost btn-small" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
    ${nums.map(n => (n === '…' ? '<span class="muted" style="padding:6px 4px">…</span>'
      : `<button class="btn btn-ghost btn-small" data-page="${n}" ${n === state.page ? 'aria-current="page"' : ''}>${n}</button>`)).join('')}
    <button class="btn btn-ghost btn-small" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''} aria-label="Next page">›</button>`;
}

function renderSortHeaders() {
  $$('th[data-sort]').forEach(th => {
    if (th.dataset.sort === state.sort) th.setAttribute('aria-sort', state.dir === 'asc' ? 'ascending' : 'descending');
    else th.removeAttribute('aria-sort');
  });
}

function updateSelectionUI(pageRows = []) {
  const count = state.selected.size;
  $('#bulk').hidden = count === 0;
  $('#bulk-count').textContent = `${count} selected`;
  const all = $('#select-all');
  const onPage = pageRows.filter(r => state.selected.has(r.id)).length;
  all.checked = pageRows.length > 0 && onPage === pageRows.length;
  all.indeterminate = onPage > 0 && onPage < pageRows.length;
}

/* ---------- Events ---------- */

form.addEventListener('input', debounce(() => { state.page = 1; render(); }, 200));
form.addEventListener('reset', () => setTimeout(() => { state.page = 1; render(); }));

// Event delegation: one listener for every row button
body.addEventListener('click', async e => {
  if (e.target.closest('[data-clear]')) return form.reset();
  if (e.target.closest('[data-new]')) return openTransactionForm();
  const row = e.target.closest('tr[data-id]');
  if (!row) return;
  const tx = store.getTransaction(row.dataset.id);
  if (e.target.closest('[data-edit]')) openTransactionForm(tx);
  if (e.target.closest('[data-delete]')) {
    const backup = { ...tx };
    store.removeTransactions(tx.id);
    toast('Transaction deleted', {
      action: 'Undo',
      onAction: () => store.addMany([backup]),
    });
  }
});

body.addEventListener('change', e => {
  if (!e.target.matches('[data-select]')) return;
  const id = e.target.closest('tr').dataset.id;
  e.target.checked ? state.selected.add(id) : state.selected.delete(id);
  e.target.closest('tr').classList.toggle('selected', e.target.checked);
  updateSelectionUI($$('tr[data-id]', body).map(tr => ({ id: tr.dataset.id })));
});

body.addEventListener('dblclick', e => {
  const row = e.target.closest('tr[data-id]');
  if (row && !e.target.closest('button, input')) openTransactionForm(store.getTransaction(row.dataset.id));
});

$('#select-all').addEventListener('change', e => {
  $$('tr[data-id]', body).forEach(tr => {
    e.target.checked ? state.selected.add(tr.dataset.id) : state.selected.delete(tr.dataset.id);
  });
  render();
});

$('#bulk-delete').addEventListener('click', async () => {
  const n = state.selected.size;
  const ok = await confirmDialog({
    title: `Delete ${n} transaction${n > 1 ? 's' : ''}?`,
    message: 'They will be removed from your history and from every report.',
  });
  if (!ok) return;
  store.removeTransactions([...state.selected]);
  state.selected.clear();
  toast(`${n} transaction${n > 1 ? 's' : ''} deleted`, { type: 'success' });
});

$$('th[data-sort] .sort-btn').forEach(btn => btn.addEventListener('click', () => {
  const key = btn.closest('th').dataset.sort;
  state.dir = state.sort === key && state.dir === 'desc' ? 'asc' : 'desc';
  state.sort = key;
  render();
}));

$('#pages').addEventListener('click', e => {
  const btn = e.target.closest('[data-page]');
  if (!btn || btn.disabled) return;
  state.page = Number(btn.dataset.page);
  render();
  $('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('#page-size').addEventListener('change', e => {
  state.pageSize = Number(e.target.value);
  state.page = 1;
  render();
});

/* ---------- CSV export / import ---------- */

const csvCell = value => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

$('#csv-export').addEventListener('click', () => {
  const rows = store.query({ ...readFilters(), sort: state.sort, dir: state.dir });
  const header = ['Date', 'Type', 'Category', 'Description', 'Paid with', 'Amount', 'Tags'];
  const lines = rows.map(t => [t.date, t.type, store.categoryName(t.category), t.note,
    PAYMENT_METHODS[t.method] || t.method, t.amount.toFixed(2), (t.tags || []).join(' ')].map(csvCell).join(','));
  downloadFile(`savely-transactions-${todayISO()}.csv`, [header.join(','), ...lines].join('\n'), 'text/csv');
  toast(`Exported ${rows.length} transactions`, { type: 'success' });
});

/** Splits one CSV line into cells, respecting "quoted, values". */
function parseCSVLine(line) {
  const cells = [];
  const re = /("([^"]|"")*"|[^,]*)(,|$)/g;
  let match;
  while ((match = re.exec(line)) && match[0] !== '') {
    let cell = match[1];
    if (cell.startsWith('"')) cell = cell.slice(1, -1).replace(/""/g, '"');
    cells.push(cell.trim());
    if (match[3] === '') break;
  }
  return cells;
}

$('#csv-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await readFile(file);
    const [headerLine, ...lines] = text.split(/\r?\n/).filter(l => l.trim());
    const header = parseCSVLine(headerLine).map(h => h.toLowerCase());
    const col = name => header.findIndex(h => h.startsWith(name));
    const idx = { date: col('date'), type: col('type'), category: col('category'), note: col('desc'), amount: col('amount'), method: col('paid') };
    if (idx.date < 0 || idx.amount < 0) throw new Error('The file needs at least "Date" and "Amount" columns.');

    const byName = new Map(store.categories().map(c => [c.name.toLowerCase(), c]));
    const methodByLabel = Object.fromEntries(Object.entries(PAYMENT_METHODS).map(([k, v]) => [v.toLowerCase(), k]));
    let skipped = 0;
    const items = lines.map(parseCSVLine).map(cells => {
      const rawAmount = cells[idx.amount]?.replace(/[^\d.,-]/g, '') || '';
      const negative = rawAmount.startsWith('-');
      const amountText = rawAmount.replace('-', '');
      const date = cells[idx.date];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !patterns.amount.test(amountText)) { skipped++; return null; }
      let type = (cells[idx.type] || '').toLowerCase();
      if (type !== 'income' && type !== 'expense') type = negative ? 'expense' : 'income';
      const cat = byName.get((cells[idx.category] || '').toLowerCase());
      return {
        date, type,
        amount: parseAmount(amountText),
        category: cat && cat.type === type ? cat.id : (type === 'income' ? 'other-income' : 'other'),
        note: cells[idx.note] || '',
        method: methodByLabel[(cells[idx.method] || '').toLowerCase()] || 'other',
      };
    }).filter(Boolean);

    if (!items.length) throw new Error('No valid rows were found in this file.');
    store.addMany(items);
    toast(`Imported ${items.length} transactions${skipped ? `, skipped ${skipped} invalid rows` : ''}`, { type: 'success' });
  } catch (err) {
    toast(err.message, { type: 'error', timeout: 6000 });
  } finally {
    e.target.value = ''; // allow choosing the same file again
  }
});

/* ---------- Start ---------- */
fillCategoryFilter();
loadFiltersFromURL();
store.addEventListener('change', () => { fillCategoryFilter(); render(); });
render();
