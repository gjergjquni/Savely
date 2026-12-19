import React from 'react';
import { initials } from '../../js/utils.js';
import { Icon } from './Icon.jsx';

const links = [
  ['dashboard.html', 'Dashboard', 'i-home'],
  ['transactions.html', 'Transactions', 'i-list'],
  ['budgets.html', 'Budgets', 'i-wallet'],
  ['goals.html', 'Goals', 'i-target'],
  ['reports.html', 'Reports', 'i-chart'],
  ['settings.html', 'Settings', 'i-settings'],
];

export function Sidebar({ user, activePage, onNewTransaction, onLogout }) {
  return (
    <aside className="sidebar" id="sidebar" aria-label="Main navigation">
      <a className="logo" href="dashboard.html">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#00463c"/><circle cx="32" cy="27" r="13" fill="#c8ef7a"/><path d="M36.6 23.2c-.9-1.5-2.6-2.4-4.6-2.4-2.8 0-4.8 1.6-4.8 3.6 0 4.6 9.6 2.6 9.6 7.2 0 2-2 3.6-4.8 3.6-2 0-3.8-.9-4.7-2.4M32 18.5v2.3M32 35.2v2.3" fill="none" stroke="#00463c" strokeWidth="2.6" strokeLinecap="round"/><rect x="14" y="44" width="36" height="6" rx="3" fill="#e6f5c8"/></svg>
        Savely
      </a>
      <nav>
        <ul className="nav">
          {links.map(([href, label, icon]) => (
            <li key={href}><a href={href} aria-current={href === activePage ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a></li>
          ))}
        </ul>
      </nav>
      <button className="btn sidebar-add btn-block" type="button" onClick={onNewTransaction}><Icon name="i-plus" />New transaction</button>
      <p className="sidebar-tip">Tip: press <kbd>N</kbd> anywhere to add a transaction.</p>
      <div className="user-card">
        <div className="avatar">{user.avatar ? <img src={user.avatar} alt="" /> : <span>{initials(user.name)}</span>}</div>
        <div className="who"><strong>{user.name}</strong><span>{user.email}</span></div>
        <button className="icon-btn" id="logout" type="button" aria-label="Log out" title="Log out" onClick={onLogout}><Icon name="i-logout" /></button>
      </div>
    </aside>
  );
}
