import React from 'react';
import { describeGoal } from '../../../lib/goalMath.js';
import { patterns, parseAmount } from '../../../../js/validation.js';
const { useState } = React;

export function ContributeForm({ goal, money, direction, onDone, onCancel }) {
  const info = describeGoal(goal);
  const suggestion = direction > 0 ? (info.perMonth || 50) : goal.saved;
  const [amount, setAmount] = useState(String(Math.min(suggestion, direction > 0 ? info.left || suggestion : goal.saved)));
  const [record, setRecord] = useState(true);
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!patterns.amount.test(amount) || value <= 0) return setError('Enter an amount like 25.');
    if (direction < 0 && value > goal.saved) return setError(`You can withdraw up to ${money(goal.saved)}.`);
    onDone(value * direction, record);
  };

  const quick = direction > 0 ? [10, 25, 50, 100] : [];
  return (
    <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 16 }}>
      <p className="muted">{direction > 0 ? `${money(info.left)} left to reach ${money(goal.target)}.` : `${money(goal.saved)} saved in this goal.`}</p>
      <div className="field">
        <label htmlFor="c-amount">Amount</label>
        <input className="input" id="c-amount" inputMode="decimal" value={amount} autoFocus
          onChange={e => { setAmount(e.target.value); setError(''); }} aria-invalid={Boolean(error)} />
        {error && <p className="field-error">{error}</p>}
      </div>
      {quick.length > 0 && (
        <div className="preset-row">
          {quick.map(q => <button key={q} type="button" className="btn btn-ghost btn-small" onClick={() => setAmount(String(q))}>{money(q)}</button>)}
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={record} onChange={e => setRecord(e.target.checked)} />
        Record it as a transaction so my balance stays correct
      </label>
      <div className="dialog-actions">
        <button className="btn btn-ghost" type="button" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" type="submit">{direction > 0 ? 'Add money' : 'Withdraw'}</button>
      </div>
    </form>
  );
}
