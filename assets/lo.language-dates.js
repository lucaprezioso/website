// Only carry optional dates and pickup time across an explicit same-tab language switch.
// No form snapshot, URL parameters or persistent storage.
(() => {
  'use strict';
  const key = 'loLanguageDates';
  const lang = document.documentElement.lang.slice(0, 2);
  const gift = document.getElementById('gift-form');
  const form = gift || document.getElementById('quoteForm');
  if (!form || !form.elements.preferred_date) return;
  const date = form.elements.preferred_date;
  const second = gift ? form.elements.deadline : document.getElementById('pickupTime');
  const day = /^\d{4}-\d{2}-\d{2}$/;
  const slot = gift ? day : /^\d{2}:\d{2}$/;
  function alternate(code) {
    if (!['de', 'en', 'it'].includes(code)) return '';
    const campaign = window.LO_LANGUAGE_URLS?.[code];
    const href = document.querySelector('link[rel="alternate"][hreflang="' + code + '"]')?.href;
    return campaign || (href && new URL(href).pathname);
  }

  // Defer writing until this document actually leaves. A modified click or copied link
  // should never pass the preference to another tab.
  let pending;
  window.addEventListener('click', event => {
    pending = null;
    const link = event.target.closest?.('header a[data-lang]');
    if (!link || !event.isTrusted || event.button !== 0 || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        (link.target && link.target !== '_self') || link.origin !== location.origin ||
        link.dataset.lang === lang || link.pathname !== alternate(link.dataset.lang)) return;
    const drive = day.test(date.value) && date.validity.valid ? date.value : '';
    const other = slot.test(second.value) && second.validity.valid ? second.value : '';
    if (drive || other) pending = {from: lang, to: link.pathname, at: Date.now(), drive, other};
  }, true);
  window.addEventListener('pagehide', () => {
    if (!pending) return;
    try { if (Date.now() - pending.at < 10000) sessionStorage.setItem(key, JSON.stringify(pending)); } catch (_) {}
    pending = null;
  });

  // Consume once, even on a mismatch. Never restore on reload, back or forward.
  let data;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    data = JSON.parse(raw);
    const ref = new URL(document.referrer);
    const age = Date.now() - data.at;
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate' ||
        !Number.isSafeInteger(data.at) || age < 0 || age > 30000 ||
        data.to !== location.pathname || data.from === lang ||
        ref.origin !== location.origin || ref.pathname !== alternate(data.from)) return;
  } catch (_) { return; }

  // Run after model, rate and pickup initialization. The Swiss calendar rechecks both
  // preferences together, including elapsed slots and the Weekday Privilege rule.
  window.addEventListener('DOMContentLoaded', () => {
    if (date.value || second.value) return;
    if (typeof data.drive === 'string' && day.test(data.drive)) date.value = data.drive;
    if (typeof data.other === 'string' && slot.test(data.other)) second.value = data.other;
    date.dispatchEvent(new Event('change', {bubbles: true}));
    if (gift) {
      if (!date.validity.valid) {
        date.value = '';
        date.dispatchEvent(new Event('change', {bubbles: true}));
      }
      if (!second.validity.valid) second.value = '';
    }
  }, {once: true});
})();
