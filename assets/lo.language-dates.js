// Carry rental scheduling or voucher preferences on an explicit same-tab language switch.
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
  const delivery = gift?.elements.namedItem('format');
  // Localised option text is also the submitted value. The three templates
  // share this option order, so transfer only a code, never wording or prices.
  const formats = ['pdf', 'post', 'advice'];
  const day = /^\d{4}-\d{2}-\d{2}$/;
  const slot = gift ? day : /^\d{2}:\d{2}$/;
  function alternate(code) {
    if (!['de', 'en', 'it'].includes(code)) return '';
    const campaign = window.LO_LANGUAGE_URLS?.[code];
    const href = document.querySelector('link[rel="alternate"][hreflang="' + code + '"]')?.href;
    return campaign || (href && new URL(href).pathname) || '';
  }
  function sourceMatches(path, code) {
    const expected = alternate(code);
    // Netlify also serves campaigns with one trailing slash.
    return !!expected && (path === expected || (!expected.endsWith('/') && path === expected + '/'));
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
        link.dataset.lang === lang || link.pathname !== alternate(link.dataset.lang) ||
        !sourceMatches(location.pathname, lang)) return;
    const drive = day.test(date.value) && date.validity.valid ? date.value : '';
    const other = slot.test(second.value) && second.validity.valid ? second.value : '';
    const format = delivery?.options.length === formats.length ? formats[delivery.selectedIndex] : undefined;
    if (drive || other || format) {
      pending = {from: lang, source: location.pathname, to: link.pathname, at: Date.now(), drive, other, format};
    }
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
    // Campaign and query pages intentionally send only the origin. Check
    // the path pair against this page's own language map even in that case.
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate' ||
        !Number.isSafeInteger(data.at) || age < 0 || age > 30000 ||
        data.to !== location.pathname || data.to !== alternate(lang) ||
        data.from === lang || !sourceMatches(data.source, data.from) ||
        ref.origin !== location.origin || (ref.pathname !== '/' && ref.pathname !== data.source)) return;
  } catch (_) { return; }

  // Run after model, rate and pickup initialization. The Swiss calendar rechecks both
  // preferences together, including elapsed slots and the Weekday Privilege rule.
  window.addEventListener('DOMContentLoaded', () => {
    const index = formats.indexOf(data.format);
    if (delivery?.options.length === formats.length && delivery.selectedIndex === 0 && index > 0) {
      delivery.selectedIndex = index;
      delivery.dispatchEvent(new Event('change', {bubbles: true}));
    }
    if (date.value || second.value || (!data.drive && !data.other)) return;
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
