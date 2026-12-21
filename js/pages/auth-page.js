/* ==========================================================
   auth-page.js — logic for login.html and register.html.
   Topics: form validation with regular expressions,
   async/await with try/catch, the <meter> element,
   URLSearchParams (redirect back after login).
   ========================================================== */

import { login, register, loginDemo, currentUser, updateUser, logout, AuthError } from '../auth.js';
import { DataStore } from '../store.js';
import { buildDemoData } from '../seed.js';
import { patterns, passwordStrength, validateForm, liveValidate, setFieldError } from '../validation.js';

const $ = sel => document.querySelector(sel);
const alertBox = $('#form-alert');

// Where to go after logging in (e.g. login.html?next=budgets.html)
const next = new URLSearchParams(location.search).get('next');
const destination = next && /^[a-z-]+\.html$/.test(next) ? next : 'dashboard.html';

// Already logged in? Stay on this page (so you can still create another
// account or log in as someone else) and show a small note with a shortcut.
const signedIn = currentUser();
if (signedIn) {
  const note = document.createElement('p');
  note.className = 'auth-session';
  note.innerHTML = '<span>You are already logged in as <b></b>.</span>'
    + '<a href="dashboard.html">Open dashboard</a> <button type="button" class="link-btn">Log out</button>';
  note.querySelector('b').textContent = signedIn.name;
  note.querySelector('button').addEventListener('click', () => {
    logout();
    note.remove();
  });
  const card = document.querySelector('.auth-card');
  card.insertBefore(note, card.firstChild);
}

/* ---------- Show / hide password ---------- */
document.querySelectorAll('[data-toggle-password]').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.togglePassword);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
});

function setLoading(button, loading) {
  button.classList.toggle('loading', loading);
  button.disabled = loading;
}

/* ---------- Login ---------- */
const loginForm = $('#login-form');
if (loginForm) {
  const rules = {
    email: v => (!v ? 'Enter your email.' : !patterns.email.test(v) ? 'This email does not look right.' : ''),
    password: v => (!v ? 'Enter your password.' : ''),
  };
  liveValidate(loginForm, rules);

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    alertBox.textContent = '';
    if (!validateForm(loginForm, rules)) return;
    const button = loginForm.querySelector('[type="submit"]');
    setLoading(button, true);
    try {
      const { email, password, remember } = loginForm.elements;
      await login(email.value, password.value, remember.checked);
      location.href = destination;
    } catch (err) {
      if (err instanceof AuthError) setFieldError(loginForm.elements[err.field], err.message);
      else alertBox.textContent = 'Something went wrong. Please try again.';
      setLoading(button, false);
    }
  });

  const openDemo = async () => {
    const { user, isNew } = await loginDemo();
    if (isNew) new DataStore(user).replaceAll(buildDemoData());
    location.href = destination;
  };
  $('#demo-btn').addEventListener('click', openDemo);
  // "Try the demo" on the home page links to login.html#demo
  if (location.hash === '#demo') openDemo();
}

/* ---------- Register ---------- */
// After a successful sign-up the form is replaced by a clear confirmation
// that explains the account only exists in this browser (local demo).
function showRegisterSuccess(name) {
  const card = $('.auth-card');
  [card.firstElementChild, alertBox, registerForm, $('.auth-switch')].forEach(el => { el.hidden = true; });
  $('#success-text').textContent = `Welcome, ${name}. Your account was created on this device only.`;
  const panel = $('#register-success');
  panel.hidden = false;
  panel.focus();
  document.title = 'Account created · Savely';
}

const registerForm = $('#register-form');
if (registerForm) {
  const rules = {
    name: v => (!v ? 'Enter your name.' : !patterns.name.test(v) ? 'Use 2–40 letters (spaces and hyphens are fine).' : ''),
    email: v => (!v ? 'Enter your email.' : !patterns.email.test(v) ? 'Enter a valid email, like name@example.com.' : ''),
    password: v => (!patterns.password.test(v) ? 'Use at least 8 characters with a letter and a number.' : ''),
    confirm: (v, form) => (!v ? 'Repeat your password.' : v !== form.elements.password.value ? 'The passwords do not match.' : ''),
  };
  liveValidate(registerForm, rules);

  const meter = $('#strength-meter');
  const label = $('#strength-label');
  registerForm.elements.password.addEventListener('input', e => {
    const { score, label: text } = passwordStrength(e.target.value);
    meter.value = score;
    label.textContent = text || 'At least 8 characters, with a letter and a number';
  });

  registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    alertBox.textContent = '';
    const termsOk = registerForm.elements.terms.checked;
    setFieldError(registerForm.elements.terms, termsOk ? '' : 'Please tick this box to continue.');
    if (!validateForm(registerForm, rules) || !termsOk) return;

    const button = registerForm.querySelector('[type="submit"]');
    setLoading(button, true);
    const f = registerForm.elements;
    try {
      const user = await register({ name: f.name.value, email: f.email.value, password: f.password.value, currency: f.currency.value });
      const updated = updateUser(user.id, { settings: { openingBalance: Number(f.opening.value) || 0 } });
      await login(f.email.value, f.password.value, true);
      if (f.sample.checked) new DataStore(updated).replaceAll(buildDemoData());
      showRegisterSuccess(user.name);
    } catch (err) {
      if (err instanceof AuthError) setFieldError(f[err.field], err.message);
      else alertBox.textContent = 'Your account could not be created. Please try again.';
      setLoading(button, false);
    }
  });
}
