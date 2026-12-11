/* ==========================================================
   goals.jsx — the Savings Goals page, built with React.
   Babel (in the browser) turns this JSX into JavaScript.

   React topics used here:
   - function components and JSX
   - props (data passed from parent to child)
   - state with useState, derived values with useMemo
   - lifecycle with useEffect (subscribe / unsubscribe)
   - controlled form inputs and lifting state up
   - lists with keys and conditional rendering
   ========================================================== */

// This file runs as a module, so it can import our normal JavaScript modules.
// Paths are relative to goals.html, because Babel inserts the code into that page.
import { initApp, toast, confirmDialog } from './js/ui.js';
import { todayISO, parseDate, percent, round2, formatDate } from './js/utils.js';
import { patterns, parseAmount } from './js/validation.js';

const { useState, useEffect, useMemo, useRef } = React;
const { store, money } = initApp();

const COLORS = ['#00463c', '#257de0', '#f47230', '#6a4ce2', '#ee7fac', '#00b894', '#f2a600', '#ec4647'];
const PRESETS = [
  { name: 'Emergency fund', target: 1500 },
  { name: 'New laptop', target: 900 },
  { name: 'Holiday', target: 600 },
  { name: 'Driving licence', target: 450 },
];

/* ---------- Helpers (plain functions) ---------- */

function monthsBetween(fromISO, toISO) {
  const a = parseDate(fromISO), b = parseDate(toISO);
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + (b.getDate() >= a.getDate() ? 0 : -1));
}

/** Everything the UI needs to know about a goal, calculated from its data. */
function describeGoal(goal) {
  const left = round2(Math.max(0, goal.target - goal.saved));
  const pct = Math.min(100, percent(goal.saved, goal.target));
  const done = goal.saved >= goal.target;
  const today = todayISO();
  const late = !done && goal.deadline && goal.deadline < today;
  const monthsLeft = goal.deadline ? Math.max(1, monthsBetween(today, goal.deadline) + 1) : null;
  const perMonth = monthsLeft ? round2(left / monthsLeft) : null;
  return { left, pct, done, late, monthsLeft, perMonth };
}

/* ---------- Small components ---------- */

/** Circular progress made with SVG; the offset of the stroke shows the percentage. */
function ProgressRing({ pct, color }) {
  const r = 27;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 64 64" role="img" aria-label={`${pct}% saved`}>
      <circle className="track" cx="32" cy="32" r={r} />
      <circle className="value" cx="32" cy="32" r={r} stroke={color}
        strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
      <text x="32" y="37" textAnchor="middle">{pct}%</text>
    </svg>
  );
}

function Icon({ name }) {
  return <svg className="icon" aria-hidden="true"><use href={`assets/img/icons.svg#${name}`} /></svg>;
}

function Summary({ goals }) {
  // useMemo: only recalculate when the goals list changes
  const totals = useMemo(() => {
    const active = goals.filter(g => g.saved < g.target);
    return {
      saved: goals.reduce((s, g) => s + g.saved, 0),
      target: goals.reduce((s, g) => s + g.target, 0),
      monthly: active.reduce((s, g) => s + (describeGoal(g).perMonth || 0), 0),
      done: goals.length - active.length,
    };
  }, [goals]);
  const pct = Math.min(100, percent(totals.saved, totals.target));

  return (
    <section className="goals-top" aria-label="All goals">
      <div>
        <p style={{ marginTop: 0 }}>Saved across {goals.length} goal{goals.length === 1 ? '' : 's'}</p>
        <p className="big">{money(totals.saved)}</p>
        <p>{pct}% of {money(totals.target)} · {totals.done} reached</p>
        <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Total progress">
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div>
        <p style={{ marginTop: 0 }}>To stay on schedule, save</p>
        <p className="big">{money(totals.monthly)}</p>
        <p>per month</p>
      </div>
    </section>
  );
}

/* ---------- Goal card ---------- */

function GoalCard({ goal, onContribute, onEdit, onDelete }) {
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
        <p className="goal-done-mark"><Icon name="i-check" /> Goal reached{goal.completedAt ? ` on ${formatDate(goal.completedAt)}` : ''}</p>
      )}
      {!info.done && info.late && (
        <p className="goal-note late">The target date has passed. Pick a new date or keep saving.</p>
      )}
      {!info.done && !info.late && info.perMonth !== null && (
        <p className="goal-note">Save <b>{money(info.perMonth)}</b> a month for {info.monthsLeft} month{info.monthsLeft === 1 ? '' : 's'} to make it.</p>
      )}

      <div className="goal-actions">
        <button className="btn btn-primary btn-small" type="button" onClick={() => onContribute(goal, 1)}><Icon name="i-plus" />Add money</button>
        <button className="btn btn-ghost btn-small" type="button" onClick={() => onContribute(goal, -1)} disabled={goal.saved <= 0}>Withdraw</button>
      </div>
    </li>
  );
}

/* ---------- Dialog wrapper: opens a native <dialog> when mounted ---------- */

function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    const handleCancel = e => { e.preventDefault(); onClose(); };
    dlg.addEventListener('cancel', handleCancel); // Escape key
    return () => dlg.removeEventListener('cancel', handleCancel); // cleanup
  }, [onClose]);

  return (
    <dialog className="dialog" ref={ref} aria-label={title}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 className="dialog-title">{title}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close"><Icon name="i-close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ---------- Create / edit goal form (controlled inputs) ---------- */

function GoalForm({ goal, onSave, onCancel }) {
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

/* ---------- Add / withdraw money form ---------- */

function ContributeForm({ goal, direction, onDone, onCancel }) {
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

/* ---------- Little celebration when a goal is reached ---------- */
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

function GoalsApp() {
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
    document.getElementById('page-sub').textContent = goals.length
      ? `${active} active, ${goals.length - active} reached.`
      : 'Put money aside for the things that matter.';
  }, [goals]);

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
      toast('Goal updated', { type: 'success' });
    } else {
      store.addGoal({ ...data, completedAt: data.saved >= data.target ? todayISO() : undefined });
      toast(`Goal “${data.name}” created`, { type: 'success' });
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
      toast(`You reached “${goal.name}”!`, { type: 'success', timeout: 5000 });
    } else {
      toast(`${amount > 0 ? 'Added' : 'Withdrew'} ${money(Math.abs(amount))} ${amount > 0 ? 'to' : 'from'} “${goal.name}”`, { type: 'success' });
    }
    setModal(null);
  };

  const remove = async goal => {
    const ok = await confirmDialog({
      title: `Delete “${goal.name}”?`,
      message: 'The goal is removed. Transactions you recorded for it stay in your history.',
    });
    if (ok) {
      store.removeGoal(goal.id);
      toast('Goal deleted');
    }
  };

  return (
    <>
      {goals.length > 0 && <Summary goals={goals} />}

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
            <GoalCard key={goal.id} goal={goal}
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
          <GoalForm goal={modal.goal} onSave={saveGoal} onCancel={close} />
        </Modal>
      )}
      {modal?.type === 'contribute' && (
        <Modal title={`${modal.direction > 0 ? 'Add money to' : 'Withdraw from'} “${modal.goal.name}”`} onClose={close}>
          <ContributeForm goal={modal.goal} direction={modal.direction} onDone={contribute} onCancel={close} />
        </Modal>
      )}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('goals-root')).render(<GoalsApp />);
