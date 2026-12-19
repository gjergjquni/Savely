import React from 'react';
export function SummaryStrip({ count, totals, money }) {
  return (
    <div className="summary-strip" id="summary" aria-live="polite">
      <span>{count} shown</span>
      <span>Income <b className="income-text">{money(totals.income)}</b></span>
      <span>Spent <b className="expense-text">{money(totals.expense)}</b></span>
      <span>Net <b>{money(totals.net)}</b></span>
    </div>
  );
}
