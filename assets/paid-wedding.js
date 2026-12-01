// Keep the clicked duration together with the couple's car and handover choice.
(() => {
  function setWeddingLinks() {
    const model = window.LOFleet?.current();
    if (!model) return;
    for (const link of document.querySelectorAll('[data-wedding-package]')) {
      link.href = '#' + model + '/request-' + link.dataset.weddingPackage + '/pickup-NANIKON';
    }
  }
  document.addEventListener('DOMContentLoaded', setWeddingLinks);
  document.addEventListener('lo:modelchange', setWeddingLinks);
  window.addEventListener('hashchange', setWeddingLinks);
})();
