/* ==========================================================
   auth.js — user accounts that live in the browser.
   Every user has a profile in "savely:users" and their own
   data in "savely:data:<userId>".

   NOTE: this is a front-end-only project, so accounts are stored
   locally on this device. Passwords are never saved in plain text:
   we store a salted SHA-256 hash made with the Web Crypto API.
   A real product would do this on a server.
   ========================================================== */

import { storage } from './storage.js';
import { uid } from './utils.js';

const USERS_KEY = 'users';
const SESSION_KEY = 'session';

/* ---------- Password hashing (async / Promises) ---------- */

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for very old browsers / insecure contexts: a simple string hash.
  let h = 0x811c9dc5;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `fnv-${h.toString(16)}`;
}

const newSalt = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),
  b => b.toString(16).padStart(2, '0')).join('');

/* ---------- Users ---------- */

export const getUsers = () => storage.get(USERS_KEY, []);
const saveUsers = users => storage.set(USERS_KEY, users);

export const findUserByEmail = email =>
  getUsers().find(u => u.email === email.trim().toLowerCase());

export const getUser = id => getUsers().find(u => u.id === id) || null;

/** Custom error class so pages can show friendly messages. */
export class AuthError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'AuthError';
    this.field = field;
  }
}

export async function register({ name, email, password, currency = 'EUR' }) {
  email = email.trim().toLowerCase();
  if (findUserByEmail(email)) {
    throw new AuthError('An account with this email already exists.', 'email');
  }
  const salt = newSalt();
  const user = {
    id: uid('u'),
    name: name.trim(),
    email,
    salt,
    hash: await hashPassword(password, salt),
    avatar: null,
    createdAt: new Date().toISOString(),
    settings: { currency, theme: 'system', openingBalance: 0, savingsTarget: 20 },
  };
  saveUsers([...getUsers(), user]);
  return user;
}

export async function login(email, password, remember = false) {
  const user = findUserByEmail(email);
  if (!user) throw new AuthError('No account found with this email.', 'email');
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.hash) throw new AuthError('Wrong password. Try again.', 'password');
  startSession(user.id, remember);
  return user;
}

export function updateUser(id, changes) {
  const users = getUsers().map(u =>
    u.id === id ? { ...u, ...changes, settings: { ...u.settings, ...(changes.settings || {}) } } : u);
  saveUsers(users);
  return users.find(u => u.id === id);
}

export async function changePassword(id, currentPassword, newPassword) {
  const user = getUser(id);
  if ((await hashPassword(currentPassword, user.salt)) !== user.hash) {
    throw new AuthError('Your current password is not correct.', 'currentPassword');
  }
  const salt = newSalt();
  updateUser(id, { salt, hash: await hashPassword(newPassword, salt) });
}

export function deleteUser(id) {
  saveUsers(getUsers().filter(u => u.id !== id));
  storage.remove(`data:${id}`);
  logout();
}

/* ---------- Session ----------
   "Remember me" → localStorage (stays after closing the browser).
   Otherwise → sessionStorage (cleared when the tab is closed). */

function startSession(userId, remember) {
  const session = { userId, startedAt: Date.now() };
  storage.remove(SESSION_KEY);
  storage.remove(SESSION_KEY, sessionStorage);
  storage.set(SESSION_KEY, session, remember ? localStorage : sessionStorage);
}

export function currentUser() {
  const session = storage.get(SESSION_KEY, null, sessionStorage) || storage.get(SESSION_KEY);
  return session ? getUser(session.userId) : null;
}

export function logout() {
  storage.remove(SESSION_KEY);
  storage.remove(SESSION_KEY, sessionStorage);
}

/** Call at the top of every private page. Redirects to login if needed. */
export function requireAuth() {
  const user = currentUser();
  if (!user) {
    const next = encodeURIComponent(location.pathname.split('/').pop() || 'dashboard.html');
    location.replace(`login.html?next=${next}`);
    throw new Error('Not signed in'); // stops the rest of the page script
  }
  return user;
}

/** Signs in to the demo account, creating it (with sample data) the first time. */
export async function loginDemo() {
  const email = 'demo@savely.app';
  let user = findUserByEmail(email);
  let isNew = false;
  if (!user) {
    user = await register({ name: 'Arta Krasniqi', email, password: 'demo1234' });
    isNew = true;
  }
  startSession(user.id, false);
  return { user, isNew };
}
