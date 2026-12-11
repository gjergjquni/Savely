/* ==========================================================
   store.js — all of a user's money data and the maths on it.
   Topics: ES6 classes, inheritance (extends EventTarget),
   modules, array functions (map, filter, reduce, sort, find),
   spread syntax, destructuring, custom events.
   ========================================================== */

import { storage } from './storage.js';
import { uid, round2, sum, monthKey, todayISO, addMonths, daysInMonth, pad, percent } from './utils.js';

export const DEFAULT_CATEGORIES = [
  // Expenses
  { id: 'housing', name: 'Housing', type: 'expense', color: '#257de0' },
  { id: 'groceries', name: 'Groceries', type: 'expense', color: '#00b894' },
  { id: 'transport', name: 'Transport', type: 'expense', color: '#f2a600' },
  { id: 'dining', name: 'Eating out', type: 'expense', color: '#f47230' },
  { id: 'utilities', name: 'Bills & utilities', type: 'expense', color: '#6a4ce2' },
  { id: 'entertainment', name: 'Entertainment', type: 'expense', color: '#ee7fac' },
  { id: 'health', name: 'Health', type: 'expense', color: '#ec4647' },
  { id: 'shopping', name: 'Shopping', type: 'expense', color: '#008a17' },
  { id: 'subscriptions', name: 'Subscriptions', type: 'expense', color: '#0e93a8' },
  { id: 'education', name: 'Education', type: 'expense', color: '#a0703a' },
  { id: 'savings', name: 'Savings transfer', type: 'expense', color: '#00463c' },
  { id: 'other', name: 'Other', type: 'expense', color: '#8c918e' },
  // Income
  { id: 'salary', name: 'Salary', type: 'income', color: '#0a8a5a' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#257de0' },
  { id: 'gifts', name: 'Gifts', type: 'income', color: '#ee7fac' },
  { id: 'investments', name: 'Investments', type: 'income', color: '#6a4ce2' },
  { id: 'other-income', name: 'Other income', type: 'income', color: '#8c918e' },
];

export const PAYMENT_METHODS = { card: 'Card', cash: 'Cash', bank: 'Bank transfer', other: 'Other' };

const emptyData = () => ({
  version: 1,
  transactions: [],
  categories: structuredClone(DEFAULT_CATEGORIES),
  budgets: {},          // { categoryId: monthlyLimit }
  goals: [],
});

export class DataStore extends EventTarget {
  #key;               // private class field
  #data;

  constructor(user) {
    super();
    this.user = user;
    this.#key = `data:${user.id}`;
    this.#data = { ...emptyData(), ...storage.get(this.#key, {}) };
    this.applyRecurring();

    // If the same account is open in another tab, keep this tab in sync.
    window.addEventListener('storage', e => {
      if (e.key === `savely:${this.#key}` && e.newValue) {
        this.#data = JSON.parse(e.newValue);
        this.#emit('sync');
      }
    });
  }

  get currency() { return this.user.settings?.currency || 'EUR'; }
  get openingBalance() { return Number(this.user.settings?.openingBalance) || 0; }

  #save(action, detail = {}) {
    storage.set(this.#key, this.#data);
    this.#emit(action, detail);
  }

  #emit(action, detail = {}) {
    this.dispatchEvent(new CustomEvent('change', { detail: { action, ...detail } }));
  }

  /* ================= Transactions ================= */

  get transactions() {
    // newest first; copy so callers cannot mutate our data by accident
    return [...this.#data.transactions].sort((a, b) =>
      b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }

  getTransaction(id) { return this.#data.transactions.find(t => t.id === id); }

  addTransaction(tx) {
    const item = {
      id: uid('t'),
      type: 'expense',
      method: 'card',
      note: '',
      tags: [],
      recurring: false,
      createdAt: new Date().toISOString(),
      ...tx,
      amount: round2(tx.amount),
    };
    if (item.recurring) item.lastApplied = monthKey(item.date);
    this.#data.transactions.push(item);
    this.#save('transaction:add', { item });
    return item;
  }

  addMany(list) {
    const items = list.map(tx => ({ id: uid('t'), method: 'other', note: '', tags: [], recurring: false,
      createdAt: new Date().toISOString(), ...tx, amount: round2(tx.amount) }));
    this.#data.transactions.push(...items);
    this.#save('transaction:import', { count: items.length });
    return items.length;
  }

  updateTransaction(id, changes) {
    this.#data.transactions = this.#data.transactions.map(t => {
      if (t.id !== id) return t;
      const updated = { ...t, ...changes, amount: round2(changes.amount ?? t.amount) };
      if (updated.recurring && !t.recurring) updated.lastApplied = monthKey(updated.date);
      return updated;
    });
    this.#save('transaction:update', { id });
  }

  removeTransactions(ids) {
    const set = new Set([].concat(ids));
    const before = this.#data.transactions.length;
    this.#data.transactions = this.#data.transactions.filter(t => !set.has(t.id));
    this.#save('transaction:remove', { count: before - this.#data.transactions.length });
  }

  /**
   * Recurring transactions (rent, salary, subscriptions) are copied into every
   * new month automatically when the user opens the app.
   */
  applyRecurring() {
    const today = todayISO();
    const thisMonth = monthKey(today);
    const created = [];
    for (const tpl of this.#data.transactions.filter(t => t.recurring)) {
      let month = tpl.lastApplied || monthKey(tpl.date);
      while (month < thisMonth) {
        const next = addMonths(month, 1);
        const day = Math.min(Number(tpl.date.slice(8, 10)), daysInMonth(next));
        const date = `${next}-${pad(day)}`;
        if (date > today) break;          // this month's copy is not due yet
        const { lastApplied, ...copy } = tpl;
        created.push({ ...copy, id: uid('t'), date, recurring: false, recurringOf: tpl.id,
          createdAt: new Date().toISOString() });
        month = next;
      }
      tpl.lastApplied = month;
    }
    if (created.length) {
      this.#data.transactions.push(...created);
      storage.set(this.#key, this.#data);
    }
    return created.length;
  }

  /**
   * Filters + sorts transactions. Every option is optional.
   * @param {{search?:string,type?:string,category?:string,from?:string,to?:string,sort?:string,dir?:string}} o
   */
  query({ search = '', type = 'all', category = 'all', method = 'all', from = '', to = '', sort = 'date', dir = 'desc' } = {}) {
    const q = search.trim().toLowerCase();
    const factor = dir === 'asc' ? 1 : -1;
    return this.transactions
      .filter(t => type === 'all' || t.type === type)
      .filter(t => category === 'all' || t.category === category)
      .filter(t => method === 'all' || t.method === method)
      .filter(t => (!from || t.date >= from) && (!to || t.date <= to))
      .filter(t => !q || [t.note, this.categoryName(t.category), ...(t.tags || [])]
        .some(text => text?.toLowerCase().includes(q)))
      .sort((a, b) => {
        let cmp;
        if (sort === 'amount') cmp = this.signed(a) - this.signed(b);
        else if (sort === 'category') cmp = this.categoryName(a.category).localeCompare(this.categoryName(b.category));
        else if (sort === 'note') cmp = (a.note || '').localeCompare(b.note || '');
        else cmp = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        return cmp * factor;
      });
  }

  /** Income is positive, expense negative. */
  signed = t => (t.type === 'income' ? t.amount : -t.amount);

  /* ================= Categories ================= */

  categories(type) {
    return type ? this.#data.categories.filter(c => c.type === type) : [...this.#data.categories];
  }

  category(id) {
    return this.#data.categories.find(c => c.id === id)
      || { id, name: 'Unknown', type: 'expense', color: '#8c918e' };
  }

  categoryName = id => this.category(id).name;

  addCategory({ name, type, color }) {
    const cat = { id: uid('c'), name: name.trim(), type, color };
    this.#data.categories.push(cat);
    this.#save('category:add', { cat });
    return cat;
  }

  updateCategory(id, changes) {
    this.#data.categories = this.#data.categories.map(c => (c.id === id ? { ...c, ...changes } : c));
    this.#save('category:update', { id });
  }

  /** Deletes a category and moves its transactions to another one. */
  removeCategory(id, moveTo) {
    const cat = this.category(id);
    const fallback = moveTo || (cat.type === 'income' ? 'other-income' : 'other');
    this.#data.transactions.forEach(t => { if (t.category === id) t.category = fallback; });
    this.#data.categories = this.#data.categories.filter(c => c.id !== id);
    delete this.#data.budgets[id];
    this.#save('category:remove', { id });
  }

  usageCount = id => this.#data.transactions.filter(t => t.category === id).length;

  /* ================= Budgets ================= */

  get budgets() { return { ...this.#data.budgets }; }

  setBudget(categoryId, limit) {
    if (limit > 0) this.#data.budgets[categoryId] = round2(limit);
    else delete this.#data.budgets[categoryId];
    this.#save('budget:set', { categoryId });
  }

  setBudgets(map) {
    this.#data.budgets = Object.fromEntries(Object.entries(map).filter(([, v]) => v > 0));
    this.#save('budget:set');
  }

  /** Budget status for each category with a limit in the given month. */
  budgetStatus(month = monthKey()) {
    const spent = this.byCategory(month, 'expense');
    return Object.entries(this.#data.budgets).map(([categoryId, limit]) => {
      const used = spent.find(s => s.id === categoryId)?.value || 0;
      const pct = percent(used, limit);
      return {
        category: this.category(categoryId),
        limit, used, left: round2(limit - used), pct,
        state: pct >= 100 ? 'over' : pct >= 80 ? 'warning' : 'ok',
      };
    }).sort((a, b) => b.pct - a.pct);
  }

  /* ================= Goals ================= */

  get goals() { return structuredClone(this.#data.goals); }

  addGoal(goal) {
    const item = { id: uid('g'), saved: 0, color: '#00463c', createdAt: todayISO(), history: [], ...goal };
    this.#data.goals.push(item);
    this.#save('goal:add', { item });
    return item;
  }

  updateGoal(id, changes) {
    this.#data.goals = this.#data.goals.map(g => (g.id === id ? { ...g, ...changes } : g));
    this.#save('goal:update', { id });
  }

  removeGoal(id) {
    this.#data.goals = this.#data.goals.filter(g => g.id !== id);
    this.#save('goal:remove', { id });
  }

  /**
   * Adds (or withdraws, with a negative amount) money to a goal.
   * Optionally records it as a "Savings transfer" so the balance stays correct.
   */
  contribute(goalId, amount, record = true) {
    const goal = this.#data.goals.find(g => g.id === goalId);
    if (!goal) return;
    const value = round2(amount);
    goal.saved = Math.max(0, round2(goal.saved + value));
    goal.history = [...(goal.history || []), { date: todayISO(), amount: value }];
    if (goal.saved >= goal.target && !goal.completedAt) goal.completedAt = todayISO();
    if (goal.saved < goal.target) delete goal.completedAt;
    if (record) {
      this.#data.transactions.push({
        id: uid('t'), date: todayISO(), createdAt: new Date().toISOString(),
        type: value >= 0 ? 'expense' : 'income',
        category: value >= 0 ? 'savings' : 'other-income',
        amount: Math.abs(value), method: 'bank', tags: ['goal'], recurring: false,
        note: `${value >= 0 ? 'Saved for' : 'Withdrawn from'} “${goal.name}”`,
      });
    }
    this.#save('goal:contribute', { goalId, amount: value });
  }

  /* ================= Statistics ================= */

  inMonth(month) { return this.#data.transactions.filter(t => t.date.startsWith(month)); }

  inRange(from, to) { return this.#data.transactions.filter(t => t.date >= from && t.date <= to); }

  totals(month = monthKey()) {
    return this.totalsOf(this.inMonth(month));
  }

  totalsOf(list) {
    const income = sum(list.filter(t => t.type === 'income'), t => t.amount);
    const expense = sum(list.filter(t => t.type === 'expense'), t => t.amount);
    const net = round2(income - expense);
    return { income, expense, net, rate: income > 0 ? Math.round((net / income) * 100) : 0, count: list.length };
  }

  /** Total by category, biggest first. `period` is a month key or a list. */
  byCategory(period, type = 'expense') {
    const list = Array.isArray(period) ? period : this.inMonth(period);
    const totals = list.filter(t => t.type === type).reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});
    return Object.entries(totals)
      .map(([id, value]) => ({ id, label: this.categoryName(id), color: this.category(id).color, value: round2(value) }))
      .sort((a, b) => b.value - a.value);
  }

  /** Income, expense and net for each month key. */
  monthlySeries(keys) {
    return keys.map(key => ({ key, ...this.totals(key) }));
  }

  /** Balance on a date = opening balance + all income − all expenses up to that date. */
  balance(upTo = todayISO()) {
    return round2(this.openingBalance + sum(this.#data.transactions.filter(t => t.date <= upTo), this.signed));
  }

  /** Daily balance values between two dates (for the balance chart). */
  balanceSeries(from, to) {
    const sorted = this.#data.transactions.filter(t => t.date <= to).sort((a, b) => a.date.localeCompare(b.date));
    let running = this.openingBalance;
    let i = 0;
    while (i < sorted.length && sorted[i].date < from) running += this.signed(sorted[i++]);
    const points = [];
    for (let d = new Date(from + 'T00:00'); ; d.setDate(d.getDate() + 1)) {
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (iso > to) break;
      while (i < sorted.length && sorted[i].date === iso) running += this.signed(sorted[i++]);
      points.push({ date: iso, value: round2(running) });
    }
    return points;
  }

  /** Spending per day in a month (for the calendar heat map). */
  dailySpending(month) {
    const days = Array.from({ length: daysInMonth(month) }, (_, i) => ({ date: `${month}-${pad(i + 1)}`, value: 0 }));
    this.inMonth(month).filter(t => t.type === 'expense' && t.category !== 'savings')
      .forEach(t => { days[Number(t.date.slice(8, 10)) - 1].value += t.amount; });
    return days.map(d => ({ ...d, value: round2(d.value) }));
  }

  /* ================= Import / export ================= */

  exportJSON() {
    return JSON.stringify({ app: 'Savely', exportedAt: new Date().toISOString(), data: this.#data }, null, 2);
  }

  importJSON(text) {
    const parsed = JSON.parse(text);
    const data = parsed.data || parsed;
    if (!Array.isArray(data.transactions) || !Array.isArray(data.categories)) {
      throw new Error('This file is not a Savely backup.');
    }
    this.#data = { ...emptyData(), ...data };
    this.#save('import');
  }

  replaceAll(data) {
    this.#data = { ...emptyData(), ...data };
    this.applyRecurring();
    this.#save('reset');
  }

  clear() { this.replaceAll(emptyData()); }
}
