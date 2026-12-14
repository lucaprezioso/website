// The HTML constraints still work without JavaScript. Use the page language
// for both hover hints and the browser's validation message.
(() => {
  const emailHints = {
    de: { missing: 'Gib bitte deine E-Mail-Adresse ein.', invalid: 'Gib bitte eine gültige E-Mail-Adresse ein.' },
    en: { missing: 'Please enter your email address.', invalid: 'Please enter a valid email address.' },
    it: { missing: 'Inserisci il tuo indirizzo email.', invalid: 'Inserisci un indirizzo email valido.' }
  };
  const hints = emailHints[document.documentElement.lang.slice(0, 2)] || emailHints.en;

  function localize(field, missing, invalid) {
    function refresh() {
      const { valueMissing, typeMismatch, patternMismatch } = field.validity;
      const message = valueMissing ? missing : typeMismatch || patternMismatch ? invalid : '';
      field.setCustomValidity(message);
      if (message) field.title = message;
      else field.removeAttribute('title');
    }

    for (const event of ['input', 'change', 'invalid', 'focus', 'pointerenter']) {
      field.addEventListener(event, refresh);
    }
    // A password manager may silently replace a value. Refresh before the
    // submit button's default action, including its implicit click on Enter.
    field.form.addEventListener('click', event => {
      if (event.target.closest('[type="submit"]')) refresh();
    });
    // A reset fires before the browser replaces the current field values.
    field.form.addEventListener('reset', () => queueMicrotask(refresh));
    window.addEventListener('pageshow', refresh);
    refresh();
  }

  for (const name of document.querySelectorAll('form input[name="full_name"][title]')) {
    localize(name, name.title, name.title);
  }
  for (const email of document.querySelectorAll('form input[type="email"][name="email"]')) {
    localize(email, hints.missing, hints.invalid);
  }
})();
