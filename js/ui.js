/* ==========================================================
   ui.js — the shared app "shell" used by every private page:
   sidebar, user menu, theme, toasts, confirm dialog and the
   add/edit transaction dialog.
   Topics: DOM selection & modification, events, event
   delegation, <dialog>, forms in JavaScript, Promises.
   ========================================================== */

import { requireAuth, logout, updateUser } from './auth.js';
import { DataStore } from './store.js';
import { storage } from './storage.js';
import { formatMoney, todayISO, escapeHTML, initials } from './utils.js';
import { patterns, parseAmount, validateForm, liveValidate, setFieldError } from './validation.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Theme ---------- */

export function applyTheme(theme = 'system') {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  storage.set('theme', theme); // read by the tiny inline script in <head> to avoid a flash
}

const isDark = () => document.documentElement.dataset.theme === 'dark'
  || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);

/* ---------- Toasts ---------- */

export function toast(message, { type = 'info', action, onAction, timeout = 4000 } = {}) {
  let region = $('#toasts');
  if (!region) {
    region = Object.assign(document.createElement('div'), { id: 'toasts', className: 'toasts' });
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${escapeHTML(message)}</span>`;
  if (action) {
    const btn = Object.assign(document.createElement('button'), { className: 'toast-action', textContent: action });
    btn.addEventListener('click', () => { onAction?.(); el.remove(); });
    el.append(btn);
  }
  region.append(el);
  setTimeout(() => el.classList.add('leaving'), timeout);
  setTimeout(() => el.remove(), timeout + 300);
}

/* ---------- Confirm dialog (returns a Promise<boolean>) ---------- */

export function confirmDialog({ title, message, confirmText = 'Delete', danger = true }) {
  return new Promise(resolve => {
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog dialog-small';
    dlg.innerHTML = `
      <form method="dialog">
        <h2 class="dialog-title">${escapeHTML(title)}</h2>
        <p>${escapeHTML(message)}</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" value="cancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${escapeHTML(confirmText)}</button>
        </div>
      </form>`;
    document.body.append(dlg);
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'ok'); dlg.remove(); });
    dlg.showModal();
  });
}

/* ---------- App initialisation ---------- */

/**
 * Runs on every private page. Returns the signed-in user, their data store
 * and a money formatter in their currency.
 */
export function initApp() {
  const user = requireAuth();
  applyTheme(user.settings?.theme || 'system');
  const store = new DataStore(user);
  const money = (v, short = false) => formatMoney(v, store.currency, { compact: short && Math.abs(v) >= 1000 });

  renderUserCard(user);
  setupSidebar();
  setupThemeToggle(user);
  setupTransactionDialog(store, money);

  $('#logout')?.addEventListener('click', () => {
    logout();
    location.href = 'login.html';
  });

  return { user, store, money };
}

export function renderUserCard(user) {
  $$('[data-user-name]').forEach(el => (el.textContent = user.name));
  $$('[data-user-first]').forEach(el => (el.textContent = user.name.split(' ')[0]));
  $$('[data-user-email]').forEach(el => (el.textContent = user.email));
  $$('[data-avatar]').forEach(el => {
    el.innerHTML = user.avatar
      ? `<img src="${escapeHTML(user.avatar)}" alt="">`
      : `<span>${escapeHTML(initials(user.name))}</span>`;
  });
}

function setupSidebar() {
  const body = document.body;
  const toggle = $('#menu-toggle');
  const close = () => {
    body.classList.remove('nav-open');
    toggle?.setAttribute('aria-expanded', 'false');
  };
  toggle?.addEventListener('click', () => {
    const open = body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $('#nav-scrim')?.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

function setupThemeToggle(user) {
  const btn = $('#theme-toggle');
  if (!btn) return;
  const sync = () => btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  sync();
  btn.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark';
    applyTheme(theme);
    updateUser(user.id, { settings: { theme } });
    user.settings.theme = theme;
    sync();
    document.dispatchEvent(new CustomEvent('themechange'));
  });
}

/* ---------- Add / edit transaction dialog ---------- */

let openTxForm = () => {};

/** Opens the dialog. Pass a transaction to edit it, or defaults for a new one. */
export const openTransactionForm = (tx, defaults) => openTxForm(tx, defaults);

function setupTransactionDialog(store, money) {
  const dlg = $('#tx-dialog');
  if (!dlg) return;
  const form = $('#tx-form', dlg);
  const title = $('#tx-dialog-title', dlg);
  const category = form.elements.category;
  let editingId = null;

  const fillCategories = (type, selected) => {
    category.innerHTML = store.categories(type)
      .map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
    if (selected) category.value = selected;
  };

  const rules = {
    amount: v => (!v ? 'Enter an amount.' : !patterns.amount.test(v) ? 'Use a number like 12.50' : parseAmount(v) <= 0 ? 'Amount must be more than zero.' : ''),
    date: v => (!v ? 'Pick a date.' : ''),
    note: v => (v.length > 80 ? 'Keep the description under 80 characters.' : ''),
  };
  liveValidate(form, rules);

  openTxForm = (tx = null, defaults = {}) => {
    editingId = tx?.id || null;
    form.reset();
    $$('[aria-invalid]', form).forEach(el => setFieldError(el, ''));
    const data = tx || { type: 'expense', date: todayISO(), method: 'card', ...defaults };
    form.elements.type.value = data.type;
    fillCategories(data.type, data.category);
    form.elements.amount.value = data.amount ?? '';
    form.elements.date.value = data.date;
    form.elements.note.value = data.note || '';
    form.elements.method.value = data.method || 'card';
    form.elements.tags.value = (data.tags || []).join(', ');
    form.elements.recurring.checked = Boolean(data.recurring);
    title.textContent = tx ? 'Edit transaction' : 'New transaction';
    $('#tx-submit', dlg).textContent = tx ? 'Save changes' : 'Add transaction';
    dlg.showModal();
    form.elements.amount.focus();
  };

  // Changing income/expense swaps the list of categories
  form.addEventListener('change', e => {
    if (e.target.name === 'type') fillCategories(e.target.value);
  });

  form.addEventListener('submit', e => {
    if (e.submitter?.value === 'cancel') return; // let the dialog close
    e.preventDefault();
    if (!validateForm(form, rules)) return;
    const f = form.elements;
    const tx = {
      type: f.type.value,
      amount: parseAmount(f.amount.value),
      category: f.category.value,
      date: f.date.value,
      note: f.note.value.trim(),
      method: f.method.value,
      tags: f.tags.value.split(',').map(t => t.trim().toLowerCase()).filter(Boolean),
      recurring: f.recurring.checked,
    };
    if (editingId) {
      store.updateTransaction(editingId, tx);
      toast('Transaction updated', { type: 'success' });
    } else {
      const added = store.addTransaction(tx);
      toast(`${tx.type === 'income' ? 'Income' : 'Expense'} of ${money(tx.amount)} added`, {
        type: 'success', action: 'Undo', onAction: () => store.removeTransactions(added.id),
      });
    }
    dlg.close();
  });

  $$('[data-action="new-transaction"]').forEach(btn =>
    btn.addEventListener('click', () => openTxForm(null, { type: btn.dataset.type || 'expense' })));

  // Keyboard shortcut: press "N" anywhere (not while typing) to add a transaction
  document.addEventListener('keydown', e => {
    const typing = e.target.closest('input, textarea, select, [contenteditable]');
    if (!typing && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'n' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      openTxForm();
    }
  });
}
