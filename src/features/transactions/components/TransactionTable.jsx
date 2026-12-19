import React from 'react';
import { PAYMENT_METHODS } from '../../../../js/store.js';
import { formatDate } from '../../../../js/utils.js';
import { Icon } from '../../../components/Icon.jsx';

const { useEffect, useRef } = React;

function SortHeader({ name, label, sort, dir, onSort }) {
  return <th scope="col" className={name === 'amount' ? 'col-amount' : undefined} data-sort={name} aria-sort={sort === name ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
    <button className="sort-btn" type="button" onClick={() => onSort(name)}>{label} <Icon name="i-down" /></button>
  </th>;
}

export function TransactionTable({ store, money, rows, pageRows, totals, filters, sort, dir, selected, onSelect, onSelectAll, onSort, onEdit, onDelete, onClear, onNew }) {
  const allRef = useRef(null);
  const onPage = pageRows.filter(row => selected.has(row.id)).length;
  useEffect(() => { if (allRef.current) allRef.current.indeterminate = onPage > 0 && onPage < pageRows.length; }, [onPage, pageRows.length]);
  const filtered = Object.values(filters).some(value => value && value !== 'all');

  return (
    <div className="table-wrap">
      <table className="data-table stack" id="tx-table">
        <caption className="visually-hidden">Transactions matching the filters</caption>
        <thead><tr>
          <th className="col-check" scope="col"><input type="checkbox" id="select-all" aria-label="Select all on this page" ref={allRef} checked={pageRows.length > 0 && onPage === pageRows.length} onChange={event => onSelectAll(event.target.checked, pageRows)} /></th>
          <SortHeader name="date" label="Date" sort={sort} dir={dir} onSort={onSort} />
          <SortHeader name="note" label="Description" sort={sort} dir={dir} onSort={onSort} />
          <SortHeader name="category" label="Category" sort={sort} dir={dir} onSort={onSort} />
          <th scope="col">Paid with</th>
          <SortHeader name="amount" label="Amount" sort={sort} dir={dir} onSort={onSort} />
          <th scope="col" className="col-actions"><span className="visually-hidden">Actions</span></th>
        </tr></thead>
        <tbody id="tx-body">
          {!pageRows.length ? <tr><td colSpan="7"><div className="empty-state">
            <svg viewBox="0 0 120 80" aria-hidden="true"><rect x="10" y="10" width="100" height="60" rx="8" fill="var(--surface-2)"/><rect x="22" y="24" width="50" height="6" rx="3" fill="var(--rule-strong)"/><rect x="22" y="38" width="76" height="6" rx="3" fill="var(--rule)"/><rect x="22" y="52" width="36" height="6" rx="3" fill="var(--rule)"/></svg>
            <h3>{filtered ? 'No transactions match these filters' : 'No transactions yet'}</h3>
            <p>{filtered ? 'Try clearing a filter or searching for something else.' : 'Add an expense or your salary to get started.'}</p>
            {filtered ? <button className="btn btn-ghost" type="button" onClick={onClear}>Clear filters</button> : <button className="btn btn-primary" type="button" onClick={() => onNew()}>Add a transaction</button>}
          </div></td></tr> : pageRows.map(transaction => {
            const category = store.category(transaction.category);
            const income = transaction.type === 'income';
            return <tr key={transaction.id} data-id={transaction.id} className={selected.has(transaction.id) ? 'selected' : ''}
              onDoubleClick={event => { if (!event.target.closest('button, input')) onEdit(transaction); }}>
              <td className="col-check"><input type="checkbox" aria-label={`Select ${transaction.note || category.name}`} checked={selected.has(transaction.id)} onChange={event => onSelect(transaction.id, event.target.checked)} /></td>
              <td className="col-date num"><time dateTime={transaction.date}>{formatDate(transaction.date)}</time></td>
              <td className="note-cell">{transaction.note || category.name}
                {(transaction.recurring || transaction.recurringOf) && <span className="recurring-mark" title={transaction.recurring ? 'Repeats monthly' : 'Created from a monthly repeat'}><Icon name="i-repeat" /><span className="visually-hidden">recurring</span></span>}
                {transaction.tags?.length > 0 && <small>{transaction.tags.map(tag => <span className="tag" key={tag}>#{tag}</span>)}</small>}
              </td>
              <td className="col-cat"><span className="cat-chip"><i className="dot" style={{ background: category.color }} />{category.name}</span></td>
              <td className="col-method">{PAYMENT_METHODS[transaction.method] || 'Other'}</td>
              <td className={`col-amount ${income ? 'income-text' : ''}`}>{income ? '+' : '−'}{money(transaction.amount)}</td>
              <td className="col-actions">
                <button className="icon-btn" type="button" onClick={() => onEdit(transaction)} aria-label="Edit"><Icon name="i-edit" /></button>
                <button className="icon-btn danger" type="button" onClick={() => onDelete(transaction)} aria-label="Delete"><Icon name="i-trash" /></button>
              </td>
            </tr>;
          })}
        </tbody>
        <tfoot><tr>
          <th scope="row" colSpan="5" id="foot-label">Total of {rows.length} shown</th>
          <td className={`col-amount ${totals.net >= 0 ? 'income-text' : 'expense-text'}`} id="foot-total">{money(totals.net)}</td>
          <td className="hide-sm" />
        </tr></tfoot>
      </table>
    </div>
  );
}
