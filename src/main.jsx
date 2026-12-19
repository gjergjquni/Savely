import React from 'react';
import { createRoot } from 'react-dom/client';
import { currentUser } from '../js/auth.js';
import { formatMoney } from '../js/utils.js';
import { applyTheme } from '../js/ui.js';
import { APP_ROOT_ID } from './config/app.js';
import { DataStore } from './stores/index.js';
import { AppProvider } from './providers/AppProvider.jsx';
import { App } from './app.jsx';

const root = document.getElementById(APP_ROOT_ID);
if (!root) throw new Error('React root is missing');

const user = currentUser();
if (!user) {
  const next = encodeURIComponent(location.pathname.split('/').pop() || 'dashboard.html');
  location.replace(`login.html?next=${next}`);
} else {
  applyTheme(user.settings?.theme || 'system');
  const store = new DataStore(user);
  const money = (value, short = false) => formatMoney(value, store.currency, { compact: short && Math.abs(value) >= 1000 });

  createRoot(root).render(
    <AppProvider user={user} store={store} money={money}>
      <App page={root.dataset.page} />
    </AppProvider>,
  );
}
