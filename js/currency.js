/* ==========================================================
   currency.js — live exchange rates from an external API.
   API: Frankfurter (free, no key, rates from the European
   Central Bank) — https://frankfurter.dev
   Topics: fetch, Promises, async/await, try/catch,
   AbortController (timeout), caching in localStorage.
   ========================================================== */

import { storage } from './storage.js';

const ENDPOINTS = [
  'https://api.frankfurter.dev/v1/latest?base=EUR',
  'https://api.frankfurter.app/latest?from=EUR',
];
const CACHE_KEY = 'fx-rates';
const CACHE_HOURS = 12;

// Approximate rates (1 EUR = …) used when the user is offline,
// and for currencies the European Central Bank does not publish (ALL, MKD).
const FALLBACK = { EUR: 1, USD: 1.08, GBP: 0.85, CHF: 0.94, TRY: 37.5, ALL: 98.5, MKD: 61.5, JPY: 162, CAD: 1.5, SEK: 11.4, NOK: 11.7, PLN: 4.3 };

export const CURRENCY_NAMES = {
  EUR: 'Euro', USD: 'US dollar', GBP: 'British pound', CHF: 'Swiss franc', TRY: 'Turkish lira',
  ALL: 'Albanian lek', MKD: 'Macedonian denar', JPY: 'Japanese yen', CAD: 'Canadian dollar',
  SEK: 'Swedish krona', NOK: 'Norwegian krone', PLN: 'Polish złoty',
};

async function fetchWithTimeout(url, ms = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Returns { rates, date, source } where rates are "1 EUR = x".
 * source is 'live', 'cache' or 'offline'.
 */
export async function getRates({ force = false } = {}) {
  const cached = storage.get(CACHE_KEY);
  const fresh = cached && Date.now() - cached.savedAt < CACHE_HOURS * 3600 * 1000;
  if (cached && fresh && !force) return { ...cached, source: 'cache' };

  for (const url of ENDPOINTS) {
    try {
      const json = await fetchWithTimeout(url);
      const result = { rates: { ...FALLBACK, ...json.rates, EUR: 1 }, date: json.date, savedAt: Date.now() };
      storage.set(CACHE_KEY, result);
      return { ...result, source: 'live' };
    } catch (err) {
      console.warn(`Exchange rates from ${url} failed:`, err.message);
    }
  }
  if (cached) return { ...cached, source: 'cache' };
  return { rates: FALLBACK, date: null, source: 'offline' };
}

/** Converts between any two currencies using EUR as the bridge. */
export function convert(amount, from, to, rates) {
  if (!rates[from] || !rates[to]) return NaN;
  return (amount / rates[from]) * rates[to];
}
