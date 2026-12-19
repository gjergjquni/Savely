import React from 'react';
import { COLORS, PRESETS } from '../../../constants/goals.js';
import { monthsBetween } from '../../../lib/goalMath.js';
import { todayISO } from '../../../../js/utils.js';
import { patterns, parseAmount } from '../../../../js/validation.js';
const { useState } = React;

export function GoalForm({ goal, money, onSave, onCancel }) {
  const [name, setName] = useState(goal?.name || '');
  const [target, setTarget] = useState(goal ? String(goal.target) : '');
  const [saved, setSaved] = useState(goal ? String(goal.saved) : '0');
  const [deadline, setDeadline] = useState(goal?.deadline || '');
  const [color, setColor] = useState(goal?.color || COLORS[0]);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (name.trim().length < 2) e.name = 'Give your goal a name.';
    if (!patterns.amount.test(target) || parseAmount(target) <= 0) e.target = 'Enter a target like 500.';
    if (saved && !patterns.amount.test(saved)) e.saved = 'Enter a number like 50.';
    if (deadline && deadline <= todayISO() && !goal) e.deadline = 'Choose a date in the future.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!validate()) return;
    onSave({ name: name.trim(), target: parseAmount(target), saved: parseAmount(saved || '0'), deadline, color });
  };

  const field = (id, label, input, error) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {input}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 16 }}>
      {!goal && (
        <div className="preset-row" aria-label="Quick ideas">
          {PRESETS.map(p => (
            <button key={p.name} type="button" className="btn btn-ghost btn-small"
              onClick={() => { setName(p.name); setTarget(String(p.target)); }}>{p.name}</button>
          ))}
        </div>
      )}
      {field('g-name', 'Goal name',
        <input className="input" id="g-name" value={name} onChange={e => setName(e.target.value)} maxLength={40}
          placeholder="e.g. New phone" aria-invalid={Boolean(errors.name)} autoFocus />, errors.name)}
      <div className="form-grid">
        {field('g-target', 'Target amount',
          <input className="input" id="g-target" inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)}
            placeholder="0.00" aria-invalid={Boolean(errors.target)} />, errors.target)}
        {field('g-saved', 'Already saved',
          <input className="input" id="g-saved" inputMode="decimal" value={saved} onChange={e => setSaved(e.target.value)}
            aria-invalid={Boolean(errors.saved)} />, errors.saved)}
      </div>
      {field('g-deadline', 'Target date (optional)',
        <input className="input" id="g-deadline" type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
          aria-invalid={Boolean(errors.deadline)} />, errors.deadline)}
      <fieldset>
        <legend className="label" style={{ marginBottom: 8 }}>Colour</legend>
        <div className="color-swatches">
          {COLORS.map(c => (
            <label key={c}>
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} aria-label={c} />
              <span style={{ background: c }} />
            </label>
          ))}
        </div>
      </fieldset>
      {target && patterns.amount.test(target) && deadline && (
        <p className="goal-note">
          That is about <b>{money(Math.max(0, parseAmount(target) - parseAmount(saved || '0')) / Math.max(1, monthsBetween(todayISO(), deadline) + 1))}</b> a month.
        </p>
      )}
      <div className="dialog-actions">
        <button className="btn btn-ghost" type="button" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" type="submit">{goal ? 'Save changes' : 'Create goal'}</button>
      </div>
    </form>
  );
}
