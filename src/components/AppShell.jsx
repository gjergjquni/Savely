import React from 'react';
import { logout, updateUser } from '../../js/auth.js';
import { applyTheme } from '../../js/ui.js';
import { Icon } from './Icon.jsx';
import { Sidebar } from './Sidebar.jsx';
import { TransactionDialog } from './TransactionDialog.jsx';
import { ToastList, ConfirmDialog } from './Feedback.jsx';

const { useCallback, useEffect, useRef, useState } = React;

export function AppShell({ user, store, money, activePage, title, subtitle, renderActions, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [transactionModal, setTransactionModal] = useState(null);
  const [theme, setTheme] = useState(user.settings?.theme || 'system');
  const [toasts, setToasts] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const toastId = useRef(0);
  const confirmationResolve = useRef(null);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    document.body.classList.toggle('nav-open', menuOpen);
    return () => document.body.classList.remove('nav-open');
  }, [menuOpen]);

  const showToast = useCallback((message, { type = 'info', action, onAction, timeout = 4000 } = {}) => {
    const id = ++toastId.current;
    setToasts(current => [...current, { id, message, type, action, onAction, leaving: false }]);
    timers.current.push(setTimeout(() => setToasts(current => current.map(item => item.id === id ? { ...item, leaving: true } : item)), timeout));
    timers.current.push(setTimeout(() => setToasts(current => current.filter(item => item.id !== id)), timeout + 300));
  }, []);

  const toastAction = useCallback(item => {
    item.onAction?.();
    setToasts(current => current.filter(toast => toast.id !== item.id));
  }, []);

  const confirm = useCallback(options => new Promise(resolve => {
    confirmationResolve.current = resolve;
    setConfirmation(options);
  }), []);

  const answerConfirmation = useCallback(answer => {
    confirmationResolve.current?.(answer);
    confirmationResolve.current = null;
    setConfirmation(null);
  }, []);

  const openTransaction = useCallback(transaction => setTransactionModal({ transaction: transaction || null }), []);
  const closeTransaction = useCallback(() => setTransactionModal(null), []);

  useEffect(() => {
    const handleKey = event => {
      if (event.key === 'Escape') setMenuOpen(false);
      const typing = event.target.closest('input, textarea, select, [contenteditable]');
      if (!typing && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'n' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        openTransaction();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [openTransaction]);

  const toggleTheme = () => {
    const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    const next = dark ? 'light' : 'dark';
    applyTheme(next);
    updateUser(user.id, { settings: { theme: next } });
    user.settings.theme = next;
    setTheme(next);
    document.dispatchEvent(new CustomEvent('themechange'));
  };

  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);

  const signOut = () => {
    logout();
    location.href = 'login.html';
  };

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Sidebar user={user} activePage={activePage} onNewTransaction={() => openTransaction()} onLogout={signOut} />
      <div className="nav-scrim" id="nav-scrim" onClick={() => setMenuOpen(false)} />
      <div className="main-wrap">
        <header className="topbar">
          <button className="icon-btn" id="menu-toggle" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><Icon name="i-menu" /></button>
          <div className="topbar-title">
            <h1 id="page-title">{title}</h1>
            <p className="sub" id="page-sub">{subtitle}</p>
          </div>
          <div className="topbar-actions">
            {renderActions({ openTransaction, showToast, confirm, themeLabel: dark ? 'Switch to light theme' : 'Switch to dark theme', toggleTheme })}
          </div>
        </header>
        <main id="main" className="content">
          {children({ openTransaction, showToast, confirm })}
        </main>
      </div>
      {transactionModal && <TransactionDialog key={transactionModal.transaction?.id || 'new'} store={store} money={money} showToast={showToast}
        transaction={transactionModal.transaction} onClose={closeTransaction} />}
      <ToastList items={toasts} onAction={toastAction} />
      {confirmation && <ConfirmDialog request={confirmation} onAnswer={answerConfirmation} />}
    </>
  );
}
