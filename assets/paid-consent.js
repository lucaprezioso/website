// On a narrow paid landing, keep every consent action visible. The disclosure
// contains the original explanation and privacy link, shared with the desktop UI.
(() => {
  const notice = document.querySelector('#loConsentBanner .loConsentBanner__copy');
  const heading = notice?.querySelector('.loConsentTitle');
  const explanation = heading?.nextElementSibling;
  const policy = notice?.querySelector('.loConsentDetail');
  if (!heading || !explanation || !policy) return;

  const labels = {
    de: 'Maskierte Aufzeichnungen einzelner Seiten und optionale Werbung · Details',
    en: 'Masked recordings of individual pages and optional advertising · Details',
    it: 'Registrazioni mascherate di singole pagine e pubblicità facoltativa · Dettagli'
  };
  const disclosure = document.createElement('details');
  disclosure.className = 'paid-consent-details';
  const summary = document.createElement('summary');
  summary.textContent = labels[document.documentElement.lang.slice(0, 2)] || labels.en;
  disclosure.append(summary);

  const mobile = window.matchMedia('(max-width:760px)');
  function fitNotice() {
    if (mobile.matches) {
      heading.after(disclosure);
      disclosure.append(explanation, policy);
    } else {
      heading.after(explanation, policy);
      disclosure.remove();
      disclosure.open = false;
    }
  }
  fitNotice();
  mobile.addEventListener('change', fitNotice);
})();
