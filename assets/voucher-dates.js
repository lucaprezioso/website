// Voucher delivery and driving dates use the Swiss calendar day.
(() => {
  'use strict';
  const form = document.getElementById('gift-form');
  if (!form) return;
  const driving = form.elements.preferred_date;
  const dates = [form.elements.deadline, driving];
  const choice = form.elements.package_id;
  const lang = document.documentElement.lang.slice(0, 2);
  // The native option already gives assistive technology the complete label.
  // Show any clipped details without introducing a second pricing source.
  const details = document.createElement('span');
  details.className = 'loChoiceDetail';
  details.setAttribute('aria-hidden', 'true');
  choice.closest('label').after(details);
  details.classList.add('full');
  const probe = document.createElement('canvas').getContext('2d');
  function showDetails() {
    const label = choice.selectedOptions[0]?.label || '';
    const [name, ...terms] = label.split(' · ');
    let summary = '';
    if (choice.clientWidth && terms.length) {
      const css = getComputedStyle(choice);
      const room = choice.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 20;
      if (probe) probe.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
      const fits = text => probe && probe.measureText(text).width <= room;
      if (!fits(label)) {
        if (!fits(name)) terms.unshift(name);
        const unlimited = {de:'unbegrenzte km', en:'unlimited km', it:'km illimitati'};
        summary = terms.join(' · ').replace('∞', unlimited[lang] || '∞').replace(/CHF (\d)/, 'CHF $1');
      }
    }
    const short = document.getElementById('gift-short-package');
    if (short) {
      short.hidden = !summary;
      if (short.textContent !== name) short.textContent = name;
      choice.classList.toggle('vg-truncated', !!summary);
    }
    if (details.textContent !== summary) details.textContent = summary;
  }
  if (window.ResizeObserver) new ResizeObserver(showDetails).observe(choice);
  else window.addEventListener('resize', showDetails);
  document.fonts?.ready.then(showDetails);

  // Read the same model catalogue as the package picker. No calculated
  // amount is submitted; the server still calculates its own estimate.
  const estimate = document.getElementById('gift-estimate');
  const desktop = matchMedia('(min-width: 1080px)');
  const tr = (en, de, it) => ({en, de, it})[lang] || en;
  const pending = tr('To be confirmed', 'Noch offen', 'Da confermare');
  const money = n => n == null ? pending : 'CHF\u00a0' + n.toLocaleString('de-CH');
  function placeEstimate() {
    if (!estimate) return;
    if (desktop.matches) document.getElementById('gift-estimate-slot').append(estimate);
    else form.querySelector('.vg-submit').before(estimate);
  }
  placeEstimate();
  desktop.addEventListener('change', placeEstimate);
  document.addEventListener('DOMContentLoaded', () => {
    // The seasonal reminder has its own expiry logic in lo.language-dates.js.
    const note = document.getElementById('loDriveSeason');
    if (note) form.querySelector('.vg-help')?.append(' ', note);
  });

  function packageLabel(pack) {
    const duration = pack.id === 'WD' ? tr('Mon–Fri', 'Mo–Fr', 'Lun–ven') :
      pack.id === 'FW' ? tr('7 days', '7 Tage', '7 giorni') : String(pack.duration).replace('h', ' h');
    const distance = pack.km === 'Unlimited' ? tr('unlimited km', 'unbegrenzte km', 'km illimitati') : pack.km + ' km';
    return [pack.label[lang], duration, distance].join(' · ');
  }
  function updateLabels() {
    const rates = window.LOVehicleRates?.[form.elements.car_id.value];
    if (!rates) return;
    for (const option of choice.options) {
      const pack = rates.find(p => p.id === option.value);
      if (pack) option.label = packageLabel(pack) + ' · ' + money(pack.price);
    }
  }
  // Model changes rebuild the native select. Keep original values and draft text.
  document.addEventListener('lo:modelchange', updateLabels);
  updateLabels();
  function updateEstimate() {
    if (!estimate) return;
    const car = form.elements.car_id;
    const rates = window.LOVehicleRates?.[car.value];
    if (!rates) return;
    const pack = rates.find(p => p.id === choice.value);
    const fixed = choice.value === 'AMOUNT';
    const value = form.elements.budget.valueAsNumber;
    const base = pack ? pack.price :
      fixed && Number.isSafeInteger(value) && value > 0 && value <= 9999999999999 ? value : null;
    // Delivery values are localized. All three forms use PDF, post, advice in that order.
    const format = form.elements.format.selectedIndex;
    const fee = format === 0 ? 0 : format === 1 ? 5 : null;
    const image = estimate.querySelector('img');
    const porto = car.value === 'portofino';
    const path = porto ? '/media/portofino/portofino-profile-800.webp' : '/media/ferrari-458-rates-06-side-profile-768.webp';
    if (image.getAttribute('src') !== path) image.setAttribute('src', path);
    const set = (id, text) => {
      const node = document.getElementById(id);
      if (node.textContent !== text) node.textContent = text;
    };
    set('gift-model', car.selectedOptions[0].text);
    set('gift-summary', pack ? packageLabel(pack) : choice.selectedOptions[0]?.text || pending);
    set('gift-price-label', fixed ? tr('Voucher value', 'Gutscheinwert', 'Valore del buono') :
      tr('Package price', 'Paketpreis', 'Prezzo del pacchetto'));
    set('gift-price', money(base));
    set('gift-delivery-label', format === 0 ? tr('PDF by email', 'PDF per E-Mail', 'PDF via email') :
      format === 1 ? tr('Printed card by post', 'Karte per Post', 'Buono per posta') :
        tr('Delivery', 'Versand', 'Consegna'));
    set('gift-fee', fee === 0 ? tr('Included', 'Inklusive', 'Incluso') : money(fee));
    set('gift-total', money(base == null || fee == null ? null : base + fee));
    document.getElementById('gift-advisory').hidden = !fixed;
    document.getElementById('gift-budget-notice').hidden = !(pack && form.elements.budget.value);
    estimate.hidden = false;
  }

  const weekday = {
    de: 'Weekday Privilege beginnt am Montag, Dienstag oder Mittwoch.',
    en: 'Weekday Privilege starts on Monday, Tuesday or Wednesday.',
    it: 'Il pacchetto Weekday Privilege inizia il lunedì, il martedì o il mercoledì.'
  }[lang];
  const chooseDay = {
    de: 'Wähle für Weekday Privilege einen Montag, Dienstag oder Mittwoch oder lass das Datum offen.',
    en: 'For Weekday Privilege, choose a Monday, Tuesday or Wednesday, or leave the driving date blank.',
    it: 'Per Weekday Privilege scegli un lunedì, martedì o mercoledì oppure lascia la data in bianco.'
  }[lang];
  const hint = document.createElement('p');
  hint.id = 'gift-date-hint';
  hint.className = 'full pricingNote';
  hint.setAttribute('role', 'status');
  driving.closest('label').after(hint);
  driving.setAttribute('aria-describedby', hint.id);

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function updateMinimum() {
    const parts = Object.fromEntries(clock.formatToParts(new Date()).map(p => [p.type, p.value]));
    const today = parts.year + '-' + parts.month + '-' + parts.day;
    dates.forEach(input => { input.min = today; });
  }

  // Apply the rental calendar's start-day rule only to the optional drive.
  // An HTML date is a civil day, so never shift it to the visitor's time zone.
  function checkDrivingDay() {
    updateEstimate();
    showDetails();
    const restricted = choice.value === 'WD';
    const day = driving.valueAsDate?.getUTCDay();
    const invalid = restricted && day != null && (day < 1 || day > 3);
    driving.setCustomValidity(invalid ? chooseDay : '');
    if (invalid) driving.setAttribute('aria-invalid', 'true');
    else driving.removeAttribute('aria-invalid');
    hint.hidden = !restricted;
    const message = invalid ? chooseDay : restricted ? weekday : '';
    if (hint.textContent !== message) hint.textContent = message;
  }

  function refresh() {
    updateMinimum();
    checkDrivingDay();
  }

  function checkVoucherFields(event) {
    refresh();
    // Drafts bypass native form submission. Check the optional budget and dates
    // without requiring the contact fields used only by the web form.
    for (const input of [form.elements.budget, ...dates]) {
      if (!input.reportValidity()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
    }
  }

  refresh();
  for (const field of [choice, driving]) {
    field.addEventListener('input', checkDrivingDay);
    field.addEventListener('change', checkDrivingDay);
  }
  // Package cards and restored campaign fragments can assign .value directly.
  const afterSelection = () => queueMicrotask(checkDrivingDay);
  document.addEventListener('lo:modelchange', afterSelection);
  for (const field of [form.elements.budget, form.elements.format]) {
    field.addEventListener('input', updateEstimate);
    field.addEventListener('change', updateEstimate);
  }
  document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(checkDrivingDay));
  window.addEventListener('hashchange', () => requestAnimationFrame(checkDrivingDay));
  document.addEventListener('click', event => {
    if (event.target.closest('[data-gift-package],[data-pg-request]')) afterSelection();
  });
  form.addEventListener('reset', () => requestAnimationFrame(checkDrivingDay));
  window.addEventListener('pageshow', () => queueMicrotask(refresh));
  form.addEventListener('focusin', refresh);
  // Recheck even when the page has stayed open over midnight.
  form.addEventListener('submit', checkVoucherFields, true);
  for (const id of ['gift-whatsapp', 'gift-email']) {
    document.getElementById(id)?.addEventListener('click', checkVoucherFields, true);
  }
})();
