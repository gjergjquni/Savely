import React from 'react';
import { AppShell } from '../../components/AppShell.jsx';
import { Icon } from '../../components/Icon.jsx';
import { GoalsApp } from './GoalsApp.jsx';

const { useState } = React;

export function GoalsPage({ user, store, money }) {
  const [subtitle, setSubtitle] = useState('Put money aside for the things that matter.');
  return (
    <AppShell user={user} store={store} money={money} activePage="goals.html" title="Savings goals" subtitle={subtitle}
      renderActions={({ openTransaction, themeLabel, toggleTheme }) => <>
        <button className="btn btn-primary" type="button" onClick={() => openTransaction()}><Icon name="i-plus" /><span className="btn-label">New transaction</span></button>
        <button className="icon-btn" id="theme-toggle" type="button" aria-label={themeLabel} onClick={toggleTheme}><Icon name="i-moon" /></button>
      </>}
    >
      {({ showToast, confirm }) => <GoalsApp store={store} money={money} onSummaryChange={setSubtitle} showToast={showToast} confirm={confirm} />}
    </AppShell>
  );
}
