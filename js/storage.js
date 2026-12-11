/* ==========================================================
   storage.js — a thin wrapper around the Web Storage API.
   localStorage only stores strings, so we convert to/from JSON.
   ========================================================== */

const PREFIX = 'savely:';

export const storage = {
  get(key, fallback = null, area = localStorage) {
    try {
      const raw = area.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn(`Could not read "${key}" from storage`, err);
      return fallback;
    }
  },

  set(key, value, area = localStorage) {
    try {
      area.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (err) {
      // QuotaExceededError happens when storage is full (~5 MB)
      console.error(`Could not save "${key}"`, err);
      alert('Your browser storage is full. Export your data and remove old items.');
      return false;
    }
  },

  remove(key, area = localStorage) {
    area.removeItem(PREFIX + key);
  },
};
