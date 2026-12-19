import { todayISO, parseDate, percent, round2 } from '../../js/utils.js';

export function monthsBetween(fromISO, toISO) {
  const a = parseDate(fromISO), b = parseDate(toISO);
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + (b.getDate() >= a.getDate() ? 0 : -1));
}

/** Everything the UI needs to know about a goal, calculated from its data. */
export function describeGoal(goal) {
  const left = round2(Math.max(0, goal.target - goal.saved));
  const pct = Math.min(100, percent(goal.saved, goal.target));
  const done = goal.saved >= goal.target;
  const today = todayISO();
  const late = !done && goal.deadline && goal.deadline < today;
  const monthsLeft = goal.deadline ? Math.max(1, monthsBetween(today, goal.deadline) + 1) : null;
  const perMonth = monthsLeft ? round2(left / monthsLeft) : null;
  return { left, pct, done, late, monthsLeft, perMonth };
}
