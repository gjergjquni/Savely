/* ==========================================================
   settings.js — profile, preferences, categories, password,
   backup / restore and account deletion.
   Topics: forms, FormData, FileReader, canvas (image resize),
   async/await, custom validation with regular expressions.
   ========================================================== */

import { initApp, $, $$, toast, confirmDialog, applyTheme, renderUserCard } from '../ui.js';
import { updateUser, changePassword, deleteUser, findUserByEmail, AuthError } from '../auth.js';
import { buildDemoData } from '../seed.js';
import { escapeHTML, downloadFile, readFile, todayISO } from '../utils.js';
import { patterns, validateForm, liveValidate, setFieldError, passwordStrength } from '../validation.js';

const { user, store } = initApp();

/** Saves changes to the user and keeps the store's copy in sync. */
function saveUser(changes) {
  const updated = updateUser(user.id, changes);
  Object.assign(user, updated);
  store.user = updated;
  renderUserCard(updated);
  return updated;
}

/* ---------- Profile ---------- */
const profileForm = $('#profile-form');
profileForm.elements.name.value = user.name;
profileForm.elements.email.value = user.email;

const profileRules = {
  name: v => (!patterns.name.test(v) ? 'Use 2–40 letters.' : ''),
  email: v => {
    if (!patterns.email.test(v)) return 'Enter a valid email address.';
    const other = findUserByEmail(v);
    return other && other.id !== user.id ? 'Another account already uses this email.' : '';
  },
};
liveValidate(profileForm, profileRules);

profileForm.addEventListener('submit', e => {
  e.preventDefault();
  if (!validateForm(profileForm, profileRules)) return;
  saveUser({ name: profileForm.elements.name.value.trim(), email: profileForm.elements.email.value.trim().toLowerCase() });
  toast('Profile saved', { type: 'success' });
});

/** Shrinks an uploaded photo to 160×160 with a canvas so it fits in localStorage. */
function resizeImage(dataURL, size = 160) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      const side = Math.min(img.width, img.height); // crop to a centred square
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('This image could not be read.'));
    img.src = dataURL;
  });
}

$('#avatar-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('Please choose an image file.', { type: 'error' });
  if (file.size > 5 * 1024 * 1024) return toast('Choose an image smaller than 5 MB.', { type: 'error' });
  try {
    saveUser({ avatar: await resizeImage(await readFile(file, 'dataURL')) });
    toast('Photo updated', { type: 'success' });
  } catch (err) {
    toast(err.message, { type: 'error' });
  }
  e.target.value = '';
});

$('#avatar-remove').addEventListener('click', () => {
  saveUser({ avatar: null });
  toast('Photo removed');
});

/* ---------- Preferences ---------- */
const prefForm = $('#pref-form');
const s = user.settings;
prefForm.elements.currency.value = s.currency;
prefForm.elements.openingBalance.value = s.openingBalance || 0;
prefForm.elements.savingsTarget.value = s.savingsTarget ?? 20;
prefForm.elements.theme.value = s.theme || 'system';
const targetOut = $('#pref-target-out');
const showTarget = () => (targetOut.value = `${prefForm.elements.savingsTarget.value}%`);
showTarget();

prefForm.addEventListener('input', e => {
  if (e.target.name === 'savingsTarget') showTarget();
  if (e.target.name === 'theme') applyTheme(e.target.value); // live preview
});

prefForm.addEventListener('submit', e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(prefForm));
  saveUser({ settings: {
    currency: data.currency,
    openingBalance: Number(data.openingBalance) || 0,
    savingsTarget: Number(data.savingsTarget),
    theme: data.theme,
  } });
  applyTheme(data.theme);
  toast('Preferences saved', { type: 'success' });
});

/* ---------- Categories ---------- */
const catBody = $('#cat-body');
const PROTECTED = ['other', 'other-income', 'savings'];
const catType = () => $('input[name="cat-type"]:checked').value;

function renderCategories() {
  catBody.innerHTML = store.categories(catType()).map(c => {
    const used = store.usageCount(c.id);
    return `<tr data-id="${escapeHTML(c.id)}">
      <td><input type="color" value="${escapeHTML(c.color)}" aria-label="Colour of ${escapeHTML(c.name)}" data-field="color"></td>
      <td><input class="input" type="text" value="${escapeHTML(c.name)}" maxlength="24" aria-label="Name" data-field="name" ${PROTECTED.includes(c.id) ? 'readonly title="Built-in category"' : ''}></td>
      <td class="num muted">${used}</td>
      <td class="col-actions">${PROTECTED.includes(c.id) ? '' : `<button class="icon-btn danger" type="button" data-delete aria-label="Delete ${escapeHTML(c.name)}"><svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#i-trash"/></svg></button>`}</td>
    </tr>`;
  }).join('');
}

$$('input[name="cat-type"]').forEach(r => r.addEventListener('change', renderCategories));

catBody.addEventListener('change', e => {
  const field = e.target.dataset.field;
  if (!field) return;
  const id = e.target.closest('tr').dataset.id;
  const value = e.target.value.trim();
  if (field === 'name' && value.length < 2) { renderCategories(); return toast('A name needs at least 2 characters.', { type: 'error' }); }
  store.updateCategory(id, { [field]: value });
  toast('Category updated', { type: 'success', timeout: 2000 });
});

catBody.addEventListener('click', async e => {
  if (!e.target.closest('[data-delete]')) return;
  const id = e.target.closest('tr').dataset.id;
  const cat = store.category(id);
  const used = store.usageCount(id);
  const ok = await confirmDialog({
    title: `Delete “${cat.name}”?`,
    message: used ? `${used} transaction${used > 1 ? 's' : ''} will move to “${cat.type === 'income' ? 'Other income' : 'Other'}”.` : 'This category has no transactions.',
  });
  if (ok) {
    store.removeCategory(id);
    toast('Category deleted');
  }
});

const catForm = $('#cat-form');
catForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = catForm.elements.name.value.trim();
  const exists = store.categories(catType()).some(c => c.name.toLowerCase() === name.toLowerCase());
  const error = name.length < 2 ? 'Enter a name with at least 2 characters.' : exists ? 'You already have this category.' : '';
  setFieldError(catForm.elements.name, error);
  if (error) return;
  store.addCategory({ name, type: catType(), color: catForm.elements.color.value });
  catForm.reset();
  toast(`Category “${name}” added`, { type: 'success' });
});

/* ---------- Password ---------- */
const pwForm = $('#password-form');
const pwRules = {
  currentPassword: v => (!v ? 'Enter your current password.' : ''),
  newPassword: v => (!patterns.password.test(v) ? 'At least 8 characters with a letter and a number.' : ''),
  confirmPassword: (v, f) => (v !== f.elements.newPassword.value ? 'Passwords do not match.' : ''),
};
liveValidate(pwForm, pwRules);
pwForm.elements.newPassword.addEventListener('input', e => {
  const { label } = passwordStrength(e.target.value);
  e.target.title = label;
});

pwForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (!validateForm(pwForm, pwRules)) return;
  try {
    await changePassword(user.id, pwForm.elements.currentPassword.value, pwForm.elements.newPassword.value);
    pwForm.reset();
    toast('Password changed', { type: 'success' });
  } catch (err) {
    if (err instanceof AuthError) setFieldError(pwForm.elements[err.field], err.message);
    else toast('Something went wrong. Try again.', { type: 'error' });
  }
});

/* ---------- Backup, restore, sample data ---------- */
$('#export-json').addEventListener('click', () => {
  downloadFile(`savely-backup-${todayISO()}.json`, store.exportJSON(), 'application/json');
  toast('Backup downloaded', { type: 'success' });
});

$('#import-json').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await readFile(file);
    const ok = await confirmDialog({ title: 'Restore this backup?', message: 'Your current data will be replaced by the backup.', confirmText: 'Restore', danger: false });
    if (ok) {
      store.importJSON(text);
      renderCategories();
      toast('Backup restored', { type: 'success' });
    }
  } catch (err) {
    toast(err instanceof SyntaxError ? 'This file is not valid JSON.' : err.message, { type: 'error' });
  }
  e.target.value = '';
});

$('#load-demo').addEventListener('click', async () => {
  const ok = await confirmDialog({ title: 'Load sample data?', message: 'Six months of example transactions, budgets and goals will replace your current data.', confirmText: 'Load sample data', danger: false });
  if (!ok) return;
  store.replaceAll(buildDemoData());
  renderCategories();
  toast('Sample data loaded', { type: 'success' });
});

$('#clear-data').addEventListener('click', async () => {
  const ok = await confirmDialog({ title: 'Clear all data?', message: 'Every transaction, budget, goal and custom category will be removed.', confirmText: 'Clear data' });
  if (!ok) return;
  store.clear();
  renderCategories();
  toast('All data cleared');
});

$('#delete-account').addEventListener('click', async () => {
  const ok = await confirmDialog({ title: 'Delete your account?', message: `The account ${user.email} and all of its data will be removed from this browser.`, confirmText: 'Delete account' });
  if (!ok) return;
  deleteUser(user.id);
  location.href = 'index.html';
});

store.addEventListener('change', renderCategories);
renderCategories();
