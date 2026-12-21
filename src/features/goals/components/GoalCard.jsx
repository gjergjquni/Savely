import React from 'react';
import { ProgressRing } from './ProgressRing.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { describeGoal } from '../../../lib/goalMath.js';
import { formatDate } from '../../../../js/utils.js';

export function GoalCard({ goal, money, onContribute, onEdit, onDelete }) {
  const info = describeGoal(goal);
  return (
    <li className={`goal-card${info.done ? ' done' : ''}`}>
      <div className="goal-card-head">
        <ProgressRing pct={info.pct} color={goal.color} />
        <div>
          <h3>{goal.name}</h3>
          <p className="deadline">
            {goal.deadline ? `Target date ${formatDate(goal.deadline)}` : 'No target date'}
          </p>
        </div>
        <div>
          <button className="icon-btn" type="button" onClick={() => onEdit(goal)} aria-label={`Edit ${goal.name}`}><Icon name="i-edit" /></button>
          <button className="icon-btn danger" type="button" onClick={() => onDelete(goal)} aria-label={`Delete ${goal.name}`}><Icon name="i-trash" /></button>
        </div>
      </div>

      <div className="goal-stats">
        <div>Saved<b>{money(goal.saved)}</b></div>
        <div>Target<b>{money(goal.target)}</b></div>
        <div>Left<b>{money(info.left)}</b></div>
      </div>

      {info.done && (
        <p className="goal-done-mark"><Icon name="i-check" /> {`Goal reached${goal.completedAt ? ` on ${formatDate(goal.completedAt)}` : ''}`}</p>
      )}
      {!info.done && info.late && (
        <p className="goal-note late">The target date has passed. Pick a new date or keep saving.</p>
      )}
      {!info.done && !info.late && info.perMonth !== null && (
        <p className="goal-note">Save <b>{money(info.perMonth)}</b> {`a month for ${info.monthsLeft} month${info.monthsLeft === 1 ? '' : 's'} to make it.`}</p>
      )}

      <div className="goal-actions">
        <button className="btn btn-primary btn-small" type="button" onClick={() => onContribute(goal, 1)}><Icon name="i-plus" />Add money</button>
        <button className="btn btn-ghost btn-small" type="button" onClick={() => onContribute(goal, -1)} disabled={goal.saved <= 0}>Withdraw</button>
      </div>
    </li>
  );
}
