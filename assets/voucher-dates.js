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
  choice.after(details);
  const probe = document.createElement('canvas').getContext('2d');
  function showDetails() {
    const [name, ...terms] = (choice.selectedOptions[0]?.text || '').split(' · ');
    let summary = '';
    if (choice.clientWidth && terms.length) {
      const css = getComputedStyle(choice);
      const room = choice.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 20;
      if (probe) probe.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
      const fits = text => probe && probe.measureText(text).width <= room;
      if (!fits(choice.selectedOptions[0].text)) {
        if (!fits(name)) terms.unshift(name);
        const unlimited = {de:'unbegrenzte km', en:'unlimited km', it:'km illimitati'};
        summary = terms.join(' · ').replace('∞', unlimited[lang] || '∞').replace(/CHF (\d)/, 'CHF $1');
      }
    }
    if (details.textContent !== summary) details.textContent = summary;
  }
  if (window.ResizeObserver) new ResizeObserver(showDetails).observe(choice);
  else window.addEventListener('resize', showDetails);
  document.fonts?.ready.then(showDetails);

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

  function checkDates(event) {
    refresh();
    for (const input of dates) {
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
  document.addEventListener('click', event => {
    if (event.target.closest('[data-gift-package],[data-pg-request]')) afterSelection();
  });
  form.addEventListener('reset', () => requestAnimationFrame(checkDrivingDay));
  window.addEventListener('pageshow', () => queueMicrotask(refresh));
  form.addEventListener('focusin', refresh);
  // Recheck even when the page has stayed open over midnight.
  form.addEventListener('submit', checkDates, true);
  for (const id of ['gift-whatsapp', 'gift-email']) {
    document.getElementById(id)?.addEventListener('click', checkDates, true);
  }
})();
