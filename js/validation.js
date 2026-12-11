/* ==========================================================
   validation.js — regular expressions and form helpers.
   Topics: regular expressions, Constraint Validation API,
   form events, accessibility (aria-invalid, aria-describedby).
   ========================================================== */

export const patterns = {
  // name: letters (any language), spaces, apostrophes, hyphens — 2 to 40 chars
  name: /^[\p{L}][\p{L}' -]{1,39}$/u,
  email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i,
  // money: digits with optional 1–2 decimals, comma or dot
  amount: /^\d{1,9}([.,]\d{1,2})?$/,
  // password: min 8 chars, at least one letter and one number
  password: /^(?=.*[A-Za-z])(?=.*\d).{8,}$/,
  hexColor: /^#[0-9a-f]{6}$/i,
};

/** Returns a score 0–4 and a label for the password strength meter. */
export function passwordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ['Too weak', 'Weak', 'Okay', 'Strong', 'Very strong'];
  return { score, label: pw ? labels[score] : '' };
}

/** "12,50" → 12.5 */
export const parseAmount = text => Number(String(text).replace(',', '.'));

/**
 * Shows an error message under a field. The message element is found through
 * aria-describedby, so screen readers read it too.
 */
export function setFieldError(input, message = '') {
  const field = input.closest('.field') || input.parentElement;
  let msg = field.querySelector('.field-error');
  if (!msg) {
    msg = document.createElement('p');
    msg.className = 'field-error';
    msg.id = `${input.id}-error`;
    field.append(msg);
  }
  msg.textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (message) input.setAttribute('aria-describedby', msg.id);
  else input.removeAttribute('aria-describedby');
  input.setCustomValidity(message);
}

/**
 * Validates a whole form with a map of rules: { fieldName: value => errorOrEmpty }.
 * Returns true when every field is valid; focuses the first invalid field.
 */
export function validateForm(form, rules) {
  let firstInvalid = null;
  for (const [name, rule] of Object.entries(rules)) {
    const input = form.elements[name];
    if (!input) continue;
    const message = rule(input.value.trim(), form) || '';
    setFieldError(input, message);
    if (message && !firstInvalid) firstInvalid = input;
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

/** Clears an error as soon as the user corrects the field. */
export function liveValidate(form, rules) {
  form.addEventListener('input', e => {
    const rule = rules[e.target.name];
    if (rule && e.target.getAttribute('aria-invalid') === 'true') {
      setFieldError(e.target, rule(e.target.value.trim(), form) || '');
    }
  });
}
