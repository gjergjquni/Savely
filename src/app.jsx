import React from 'react';
import { useApp } from './providers/AppProvider.jsx';
import { resolvePage } from './routes/pages.js';

export function App({ page }) {
  const { user, store, money } = useApp();
  const Page = resolvePage(page);
  return <Page user={user} store={store} money={money} />;
}
