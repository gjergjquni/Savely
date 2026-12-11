/* ==========================================================
   seed.js — builds realistic sample data for the demo account
   (six months of history ending today). Uses a seeded random
   generator so the demo looks the same every time.
   ========================================================== */

import { seededRandom, todayISO, monthKey, addMonths, daysInMonth, pad, uid, round2 } from './utils.js';
import { DEFAULT_CATEGORIES } from './store.js';

export function buildDemoData(months = 6) {
  const rand = seededRandom(20261210);
  const between = (min, max) => round2(min + rand() * (max - min));
  const pick = list => list[Math.floor(rand() * list.length)];
  const today = todayISO();
  const current = monthKey(today);
  const transactions = [];

  const add = (date, type, category, amount, note, method = 'card', extra = {}) => {
    if (date > today) return;
    transactions.push({ id: uid('t'), date, type, category, amount: round2(amount), note, method,
      tags: [], recurring: false, createdAt: `${date}T12:00:00.000Z`, ...extra });
  };

  for (let i = months - 1; i >= 0; i--) {
    const m = addMonths(current, -i);
    const last = daysInMonth(m);
    const day = d => `${m}-${pad(Math.min(d, last))}`;
    const isCurrent = m === current;
    const rec = isCurrent ? { recurring: true, lastApplied: m } : {};

    add(day(1), 'income', 'salary', 1450, 'Monthly salary', 'bank', rec);
    add(day(2), 'expense', 'housing', 380, 'Apartment rent', 'bank', rec);
    add(day(5), 'expense', 'subscriptions', 9.99, 'Music streaming', 'card', rec);
    add(day(5), 'expense', 'subscriptions', 12.99, 'Video streaming', 'card', rec);
    add(day(8), 'expense', 'utilities', between(38, 62), 'Electricity bill', 'bank');
    add(day(9), 'expense', 'utilities', 25, 'Internet & phone', 'bank', rec);
    add(day(12), 'expense', 'transport', 20, 'Monthly bus pass', 'cash');

    if (rand() > 0.45) add(day(14 + Math.floor(rand() * 8)), 'income', 'freelance', between(120, 340),
      pick(['Logo design for a café', 'Website fixes', 'Translation work', 'Social media graphics']), 'bank');

    // Groceries roughly twice a week
    for (let d = 2; d <= last; d += 3 + Math.floor(rand() * 2)) {
      add(day(d), 'expense', 'groceries', between(9, 48), pick(['Supermarket', 'Green market', 'Bakery & dairy', 'Weekly shop']), rand() > 0.3 ? 'card' : 'cash');
    }
    // Eating out & coffee
    for (let k = 0; k < 5 + Math.floor(rand() * 4); k++) {
      add(day(1 + Math.floor(rand() * last)), 'expense', 'dining', between(3, 24), pick(['Coffee with friends', 'Lunch near campus', 'Pizza night', 'Macchiato & pastry', 'Dinner out']), rand() > 0.5 ? 'cash' : 'card');
    }
    // Occasional spending
    if (rand() > 0.3) add(day(10 + Math.floor(rand() * 15)), 'expense', 'entertainment', between(8, 35), pick(['Cinema tickets', 'Concert ticket', 'Board game café', 'Football match']));
    if (rand() > 0.4) add(day(3 + Math.floor(rand() * 20)), 'expense', 'shopping', between(18, 90), pick(['Winter jacket', 'Running shoes', 'Home supplies', 'Headphones']));
    if (rand() > 0.6) add(day(4 + Math.floor(rand() * 20)), 'expense', 'health', between(6, 40), pick(['Pharmacy', 'Dentist check-up', 'Gym day pass']));
    if (rand() > 0.5) add(day(15 + Math.floor(rand() * 10)), 'expense', 'transport', between(15, 45), pick(['Taxi home', 'Fuel', 'Bus ticket to Prizren']), 'cash');
    if (rand() > 0.55) add(day(6 + Math.floor(rand() * 15)), 'expense', 'education', between(12, 45), pick(['Online course', 'Textbook', 'Printing & copies']));
    add(day(28), 'expense', 'savings', 120, 'Saved for “Emergency fund”', 'bank', { tags: ['goal'] });
  }

  const budgets = { groceries: 260, dining: 90, transport: 60, entertainment: 50, shopping: 80, utilities: 100, subscriptions: 25 };

  const inMonths = n => `${addMonths(current, n)}-${pad(Math.min(28, Number(today.slice(8, 10))))}`;
  const goals = [
    { id: uid('g'), name: 'Emergency fund', target: 1500, saved: transactions.filter(t => t.category === 'savings').length * 120, deadline: inMonths(6), color: '#00463c', createdAt: `${addMonths(current, -months + 1)}-01`, history: [] },
    { id: uid('g'), name: 'New laptop', target: 950, saved: 410, deadline: inMonths(4), color: '#257de0', createdAt: `${addMonths(current, -3)}-10`, history: [] },
    { id: uid('g'), name: 'Summer trip to the coast', target: 600, saved: 600, deadline: inMonths(7), color: '#f47230', createdAt: `${addMonths(current, -5)}-03`, completedAt: `${addMonths(current, -1)}-20`, history: [] },
  ];

  return { transactions, budgets, goals, categories: structuredClone(DEFAULT_CATEGORIES) };
}
