// Voucher delivery and driving dates use the Swiss calendar day.
(() => {
  'use strict';
  const form = document.getElementById('gift-form');
  if (!form) return;
  const dates = [form.elements.deadline, form.elements.preferred_date];
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function updateMinimum() {
    const parts = Object.fromEntries(clock.formatToParts(new Date()).map(p => [p.type, p.value]));
    const today = parts.year + '-' + parts.month + '-' + parts.day;
    dates.forEach(input => { input.min = today; });
  }

  function checkDates(event) {
    updateMinimum();
    for (const input of dates) {
      if (!input.reportValidity()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
    }
  }

  updateMinimum();
  window.addEventListener('pageshow', updateMinimum);
  form.addEventListener('focusin', updateMinimum);
  // Recheck even when the page has stayed open over midnight.
  form.addEventListener('submit', checkDates, true);
  for (const id of ['gift-whatsapp', 'gift-email']) {
    document.getElementById(id).addEventListener('click', checkDates, true);
  }
})();
