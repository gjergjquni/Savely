import { PAYMENT_METHODS } from '../../js/store.js';
import { patterns, parseAmount } from '../../js/validation.js';

const csvCell = value => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function formatTransactionsCSV(rows, store) {
  const header = ['Date', 'Type', 'Category', 'Description', 'Paid with', 'Amount', 'Tags'];
  const lines = rows.map(transaction => [
    transaction.date, transaction.type, store.categoryName(transaction.category), transaction.note,
    PAYMENT_METHODS[transaction.method] || transaction.method, transaction.amount.toFixed(2),
    (transaction.tags || []).join(' '),
  ].map(csvCell).join(','));
  return [header.join(','), ...lines].join('\n');
}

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

export function parseTransactionsCSV(text, store) {
  const [headerLine, ...lines] = text.split(/\r?\n/).filter(line => line.trim());
  if (!headerLine) throw new Error('No valid rows were found in this file.');
  const header = parseCSVLine(headerLine).map(value => value.toLowerCase());
  const col = name => header.findIndex(value => value.startsWith(name));
  const idx = { date: col('date'), type: col('type'), category: col('category'), note: col('desc'), amount: col('amount'), method: col('paid') };
  if (idx.date < 0 || idx.amount < 0) throw new Error('The file needs at least "Date" and "Amount" columns.');

  const byName = new Map(store.categories().map(category => [category.name.toLowerCase(), category]));
  const methodByLabel = Object.fromEntries(Object.entries(PAYMENT_METHODS).map(([key, value]) => [value.toLowerCase(), key]));
  let skipped = 0;
  const items = lines.map(parseCSVLine).map(cells => {
    const rawAmount = cells[idx.amount]?.replace(/[^\d.,-]/g, '') || '';
    const negative = rawAmount.startsWith('-');
    const amountText = rawAmount.replace('-', '');
    const date = cells[idx.date];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !patterns.amount.test(amountText)) { skipped++; return null; }
    let type = (cells[idx.type] || '').toLowerCase();
    if (type !== 'income' && type !== 'expense') type = negative ? 'expense' : 'income';
    const category = byName.get((cells[idx.category] || '').toLowerCase());
    return {
      date, type,
      amount: parseAmount(amountText),
      category: category && category.type === type ? category.id : (type === 'income' ? 'other-income' : 'other'),
      note: cells[idx.note] || '',
      method: methodByLabel[(cells[idx.method] || '').toLowerCase()] || 'other',
    };
  }).filter(Boolean);
  if (!items.length) throw new Error('No valid rows were found in this file.');
  return { items, skipped };
}
