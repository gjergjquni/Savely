import React from 'react';
import { todayISO } from '../../js/utils.js';
import { patterns, parseAmount } from '../../js/validation.js';
import { Icon } from './Icon.jsx';

const { useEffect, useRef, useState } = React;

export function TransactionDialog({ store, money, showToast, transaction, onClose }) {
  const dialogRef = useRef(null);
  const amountRef = useRef(null);
  const dateRef = useRef(null);
  const noteRef = useRef(null);
  const [values, setValues] = useState(() => ({
    type: transaction?.type || 'expense', amount: transaction ? String(transaction.amount) : '', date: transaction?.date || todayISO(),
    category: transaction?.category || store.categories('expense')[0]?.id || '', method: transaction?.method || 'card',
    note: transaction?.note || '', tags: (transaction?.tags || []).join(', '), recurring: Boolean(transaction?.recurring),
  }));
  const [errors, setErrors] = useState({});
  const categories = store.categories(values.type);

  useEffect(() => {
    const dialog = dialogRef.current;
    const cancel = event => { event.preventDefault(); onClose(); };
    dialog.addEventListener('cancel', cancel);
    dialog.showModal();
    amountRef.current?.focus();
    return () => dialog.removeEventListener('cancel', cancel);
  }, [onClose]);

  const change = (name, value) => {
    setValues(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: '' }));
  };

  const changeType = type => {
    setValues(current => ({ ...current, type, category: store.categories(type)[0]?.id || '' }));
  };

  const submit = event => {
    event.preventDefault();
    const nextErrors = {
      amount: !values.amount.trim() ? 'Enter an amount.'
        : !patterns.amount.test(values.amount.trim()) ? 'Use a number like 12.50'
        : parseAmount(values.amount) <= 0 ? 'Amount must be more than zero.' : '',
      date: values.date ? '' : 'Pick a date.',
      note: values.note.length > 80 ? 'Keep the description under 80 characters.' : '',
    };
    setErrors(nextErrors);
    if (nextErrors.amount) return amountRef.current?.focus();
    if (nextErrors.date) return dateRef.current?.focus();
    if (nextErrors.note) return noteRef.current?.focus();

    const nextTransaction = {
      type: values.type,
      amount: parseAmount(values.amount),
      category: values.category,
      date: values.date,
      note: values.note.trim(),
      method: values.method,
      tags: values.tags.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean),
      recurring: values.recurring,
    };
    if (transaction) {
      store.updateTransaction(transaction.id, nextTransaction);
      showToast('Transaction updated', { type: 'success' });
    } else {
      const added = store.addTransaction(nextTransaction);
      showToast(`${nextTransaction.type === 'income' ? 'Income' : 'Expense'} of ${money(nextTransaction.amount)} added`, {
        type: 'success', action: 'Undo', onAction: () => store.removeTransactions(added.id),
      });
    }
    onClose();
  };

  return (
    <dialog className="dialog" id="tx-dialog" aria-labelledby="tx-dialog-title" ref={dialogRef}>
      <form id="tx-form" onSubmit={submit} noValidate>
        <div className="dialog-head">
          <h2 className="dialog-title" id="tx-dialog-title">{transaction ? 'Edit transaction' : 'New transaction'}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close"><Icon name="i-close" /></button>
        </div>
        <fieldset className="segmented full">
          <legend className="visually-hidden">Type</legend>
          <label><input type="radio" name="type" value="expense" checked={values.type === 'expense'} onChange={() => changeType('expense')} /><span>Expense</span></label>
          <label><input type="radio" name="type" value="income" checked={values.type === 'income'} onChange={() => changeType('income')} /><span>Income</span></label>
        </fieldset>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="tx-amount">Amount</label>
            <input className="input" id="tx-amount" name="amount" type="text" inputMode="decimal" autoComplete="off" placeholder="0.00" required ref={amountRef}
              value={values.amount} onChange={event => change('amount', event.target.value)} aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? 'tx-amount-error' : undefined} />
            {errors.amount && <p className="field-error" id="tx-amount-error">{errors.amount}</p>}
          </div>
          <div className="field">
            <label htmlFor="tx-date">Date</label>
            <input className="input" id="tx-date" name="date" type="date" required ref={dateRef}
              value={values.date} onChange={event => change('date', event.target.value)} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'tx-date-error' : undefined} />
            {errors.date && <p className="field-error" id="tx-date-error">{errors.date}</p>}
          </div>
          <div className="field">
            <label htmlFor="tx-category">Category</label>
            <select className="select" id="tx-category" name="category" value={values.category} onChange={event => change('category', event.target.value)}>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tx-method">Paid with</label>
            <select className="select" id="tx-method" name="method" value={values.method} onChange={event => change('method', event.target.value)}>
              <option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="other">Other</option>
            </select>
          </div>
          <div className="field span-2">
            <label htmlFor="tx-note">Description</label>
            <input className="input" id="tx-note" name="note" type="text" maxLength="80" placeholder="e.g. Weekly groceries" list="note-suggestions" ref={noteRef}
              value={values.note} onChange={event => change('note', event.target.value)} aria-invalid={Boolean(errors.note)} aria-describedby={errors.note ? 'tx-note-error' : undefined} />
            {errors.note && <p className="field-error" id="tx-note-error">{errors.note}</p>}
            <datalist id="note-suggestions">
              {['Groceries', 'Coffee', 'Rent', 'Salary', 'Bus ticket', 'Electricity bill'].map(note => <option key={note} value={note} />)}
            </datalist>
          </div>
          <div className="field span-2">
            <label htmlFor="tx-tags">Tags <span className="muted">(optional, separated by commas)</span></label>
            <input className="input" id="tx-tags" name="tags" type="text" placeholder="e.g. university, friends" value={values.tags} onChange={event => change('tags', event.target.value)} />
          </div>
          <label className="check span-2"><input type="checkbox" name="recurring" id="tx-recurring" checked={values.recurring} onChange={event => change('recurring', event.target.checked)} /> Repeat every month (rent, salary, subscriptions)</label>
        </div>
        <div className="dialog-actions">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" id="tx-submit" type="submit">{transaction ? 'Save changes' : 'Add transaction'}</button>
        </div>
      </form>
    </dialog>
  );
}
