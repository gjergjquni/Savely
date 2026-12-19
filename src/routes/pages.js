import { PAGE_IDS } from '../config/app.js';
import { GoalsPage } from '../features/goals/GoalsPage.jsx';
import { TransactionsPage } from '../features/transactions/TransactionsPage.jsx';

const pages = {
  [PAGE_IDS.goals]: GoalsPage,
  [PAGE_IDS.transactions]: TransactionsPage,
};

export function resolvePage(page) {
  const component = pages[page];
  if (!component) throw new Error(`Unknown React page: ${page}`);
  return component;
}
