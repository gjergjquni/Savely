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
        <img className="logo-img" src="assets/img/logo-mark.svg" alt="Savely logo" width="32" height="32" />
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
