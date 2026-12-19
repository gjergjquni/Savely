import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pages = [
  'index', 'login', 'register', 'dashboard', 'transactions',
  'budgets', 'goals', 'reports', 'settings',
];

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: Object.fromEntries(pages.map(page => [page, resolve(import.meta.dirname, `${page}.html`)])),
    },
  },
});
