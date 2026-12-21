import React from 'react';
import { describeGoal } from '../../../lib/goalMath.js';
import { percent } from '../../../../js/utils.js';
const { useMemo } = React;

export function Summary({ goals, money }) {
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
        <p style={{ marginTop: 0 }}>{`Saved across ${goals.length} goal${goals.length === 1 ? '' : 's'}`}</p>
        <p className="big">{money(totals.saved)}</p>
        <p>{`${pct}% of ${money(totals.target)} · ${totals.done} reached`}</p>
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
