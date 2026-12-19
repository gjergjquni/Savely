import React from 'react';
import { Summary } from './components/Summary.jsx';
import { GoalCard } from './components/GoalCard.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from './components/Modal.jsx';
import { GoalForm } from './forms/GoalForm.jsx';
import { ContributeForm } from './forms/ContributeForm.jsx';
import { todayISO } from '../../../js/utils.js';
const { useState, useEffect, useMemo } = React;

function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#c8ef7a', '#00463c', '#ff6f59', '#257de0', '#f2a600'];
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    box.append(piece);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 2400);
}

/* ---------- Main component ---------- */

export function GoalsApp({ store, money, onSummaryChange, showToast, confirm }) {
  const [goals, setGoals] = useState(store.goals);
  const [filter, setFilter] = useState('active');
  const [sort, setSort] = useState('deadline');
  const [modal, setModal] = useState(null); // { type: 'new' | 'edit' | 'contribute', goal, direction }

  // Lifecycle: subscribe to store changes when the component mounts,
  // and unsubscribe when it unmounts.
  useEffect(() => {
    const sync = () => setGoals(store.goals);
    store.addEventListener('change', sync);
    return () => store.removeEventListener('change', sync);
  }, []);

  // Update the page subtitle whenever the number of goals changes
  useEffect(() => {
    const active = goals.filter(g => g.saved < g.target).length;
    onSummaryChange(goals.length
      ? `${active} active, ${goals.length - active} reached.`
      : 'Put money aside for the things that matter.');
  }, [goals, onSummaryChange]);

  const visible = useMemo(() => {
    const list = goals.filter(g => filter === 'all' || (filter === 'active' ? g.saved < g.target : g.saved >= g.target));
    const sorters = {
      deadline: (a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'),
      progress: (a, b) => b.saved / b.target - a.saved / a.target,
      amount: (a, b) => b.target - a.target,
    };
    return [...list].sort(sorters[sort]);
  }, [goals, filter, sort]);

  const close = useMemo(() => () => setModal(null), []);

  const saveGoal = data => {
    if (modal.type === 'edit') {
      store.updateGoal(modal.goal.id, { ...data, completedAt: data.saved >= data.target ? (modal.goal.completedAt || todayISO()) : undefined });
      showToast('Goal updated', { type: 'success' });
    } else {
      store.addGoal({ ...data, completedAt: data.saved >= data.target ? todayISO() : undefined });
      showToast(`Goal “${data.name}” created`, { type: 'success' });
      setFilter('active');
    }
    setModal(null);
  };

  const contribute = (amount, record) => {
    const goal = modal.goal;
    const wasDone = goal.saved >= goal.target;
    store.contribute(goal.id, amount, record);
    const nowDone = goal.saved + amount >= goal.target;
    if (!wasDone && nowDone) {
      celebrate();
      showToast(`You reached “${goal.name}”!`, { type: 'success', timeout: 5000 });
    } else {
      showToast(`${amount > 0 ? 'Added' : 'Withdrew'} ${money(Math.abs(amount))} ${amount > 0 ? 'to' : 'from'} “${goal.name}”`, { type: 'success' });
    }
    setModal(null);
  };

  const remove = async goal => {
    const ok = await confirm({
      title: `Delete “${goal.name}”?`,
      message: 'The goal is removed. Transactions you recorded for it stay in your history.',
    });
    if (ok) {
      store.removeGoal(goal.id);
      showToast('Goal deleted');
    }
  };

  return (
    <>
      {goals.length > 0 && <Summary goals={goals} money={money} />}

      <div className="goal-filters">
        <div className="segmented" role="radiogroup" aria-label="Show goals">
          {[['active', 'Active'], ['done', 'Reached'], ['all', 'All']].map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="goal-filter" value={value} checked={filter === value} onChange={() => setFilter(value)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label className="visually-hidden" htmlFor="goal-sort">Sort goals</label>
          <select className="select" id="goal-sort" value={sort} onChange={e => setSort(e.target.value)} style={{ width: 'auto', minHeight: 42 }}>
            <option value="deadline">Nearest date first</option>
            <option value="progress">Most progress first</option>
            <option value="amount">Biggest target first</option>
          </select>
          <button className="btn btn-primary" type="button" onClick={() => setModal({ type: 'new' })}><Icon name="i-plus" />New goal</button>
        </div>
      </div>

      {visible.length > 0 ? (
        <ul className="goal-grid">
          {visible.map(goal => (
            <GoalCard key={goal.id} goal={goal} money={money}
              onEdit={g => setModal({ type: 'edit', goal: g })}
              onDelete={remove}
              onContribute={(g, direction) => setModal({ type: 'contribute', goal: g, direction })} />
          ))}
        </ul>
      ) : (
        <div className="panel empty-state">
          <svg viewBox="0 0 120 90" aria-hidden="true">
            <ellipse cx="60" cy="80" rx="40" ry="6" fill="var(--surface-2)" />
            <rect x="30" y="30" width="60" height="48" rx="12" fill="var(--surface-3)" />
            <rect x="48" y="22" width="24" height="10" rx="4" fill="var(--rule-strong)" />
            <circle cx="60" cy="14" r="9" fill="var(--lime-strong)" />
          </svg>
          <h3>{filter === 'done' ? 'No goals reached yet' : 'No goals here yet'}</h3>
          <p>{filter === 'done' ? 'Keep going. Your first finished goal will show up here.' : 'Create a goal for something you want, and Savely will tell you how much to save each month.'}</p>
          <button className="btn btn-primary" type="button" onClick={() => setModal({ type: 'new' })}>Create a goal</button>
        </div>
      )}

      {(modal?.type === 'new' || modal?.type === 'edit') && (
        <Modal title={modal.type === 'edit' ? 'Edit goal' : 'New savings goal'} onClose={close}>
          <GoalForm goal={modal.goal} money={money} onSave={saveGoal} onCancel={close} />
        </Modal>
      )}
      {modal?.type === 'contribute' && (
        <Modal title={`${modal.direction > 0 ? 'Add money to' : 'Withdraw from'} “${modal.goal.name}”`} onClose={close}>
          <ContributeForm goal={modal.goal} money={money} direction={modal.direction} onDone={contribute} onCancel={close} />
        </Modal>
      )}
    </>
  );
}
