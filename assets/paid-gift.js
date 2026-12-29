// The model and optional package in the fragment travel with language changes,
// reloads and browser history. Personalised voucher details stay in the form.
(() => {
  function setup() {
    const fleet = window.LOFleet;
    const choice = document.getElementById('gift-package');
    if (!fleet || !choice) return;
    const section = document.getElementById('gift-request');
    const packageExists = id => [...choice.options].some(option => option.value === id);
    const requestHash = id => '#' + fleet.current() + '/gift-request' + (id ? '-' + id : '');
    // Existing ad links may still carry the rental template's request fragment.
    function restoreLegacyLink() {
      const url = new URL(location.href);
      const tail = fleet.split(url.hash);
      const explicit = /^gift-request(?:-([A-Z0-9_]+))?$/.exec(tail);
      const oldRequest = /^request(?:-([A-Z0-9_]+))?(?:\/pickup-[^/]+)?(?:\/experience-[^/]+)?$/.exec(tail);
      const oldPackage = url.searchParams.get('package');
      const oldModel = url.searchParams.get('car');
      const hasPackage = oldPackage && packageExists(oldPackage);
      const hasModel = oldModel === '458' || oldModel === 'portofino';
      if (!oldRequest && !hasPackage && !hasModel) return;
      const selectedModel = /^#(458|portofino)(?:\/|$)/.exec(url.hash)?.[1] || (hasModel ? oldModel : fleet.current());
      const id = oldRequest && packageExists(oldRequest[1]) ? oldRequest[1] : (hasPackage ? oldPackage : '');
      const destination = explicit && (!explicit[1] || packageExists(explicit[1])) ? tail :
        oldRequest || hasPackage ? 'gift-request' + (id ? '-' + id : '') : tail;
      if (hasPackage) url.searchParams.delete('package');
      if (hasModel) url.searchParams.delete('car');
      url.hash = selectedModel + (destination ? '/' + destination : '');
      history.replaceState(history.state, '', url);
      fleet.selectModel(selectedModel, destination);
    }
    const syncLanguageLinks = window.__LO__.registerBookingHash(() => {
      const id = choice.value;
      return id === 'AMOUNT' || fleet.rates().some(rate => rate.id === id)
        ? requestHash(id) : location.hash;
    });
    function updateLinks() {
      const path = fleet.split(location.hash);
      const match = /^gift-request(?:-([A-Z0-9_]+))?$/.exec(path);
      if (match && match[1] && packageExists(match[1])) choice.value = match[1];
      document.querySelectorAll('[data-pg-model]').forEach(link => {
        if (link.dataset.pgModel === fleet.current()) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      document.querySelectorAll('[data-pg-request],[data-gift-package]').forEach(link => {
        link.setAttribute('href', requestHash(link.dataset.pgRequest || link.dataset.giftPackage));
      });
      // Changing the package uses replaceState, so the header gets no hashchange.
      for (const link of document.querySelectorAll('header a[data-car-choice]')) {
        link.href = location.pathname + location.search + '#' + link.dataset.carChoice + (path ? '/' + path : '');
      }
      window.LO_NAV_REQUEST_URL = requestHash(choice.value);
      const nav = document.getElementById('navRequest');
      if (nav) nav.href = window.LO_NAV_REQUEST_URL;
      window.LO_NAV_VOUCHER_URL = '#' + fleet.current() + '/gift-options';
      const menuVoucher = document.getElementById('navVoucher');
      if (menuVoucher) menuVoucher.href = window.LO_NAV_VOUCHER_URL;
      syncLanguageLinks();
    }
    function showRequest() {
      if (!/^gift-request(?:-[A-Z0-9_]+)?$/.test(fleet.split(location.hash))) return;
      section.tabIndex = -1;
      section.focus({preventScroll:true});
      section.scrollIntoView({behavior:'instant', block:'start'});
    }
    choice.addEventListener('change', () => {
      history.replaceState(history.state, '', requestHash(choice.value));
      updateLinks();
    });
    document.addEventListener('lo:modelchange', updateLinks);
    window.addEventListener('hashchange', showRequest);
    window.addEventListener('pageshow', updateLinks);
    // Repeating a click on the same package produces no hashchange.
    document.addEventListener('click', event => {
      const link = event.target.closest('[data-pg-request],[data-gift-package],#navRequest');
      if (link && link.hash === location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        showRequest();
      }
    });
    restoreLegacyLink();
    updateLinks();
    showRequest();
  }
  document.addEventListener('DOMContentLoaded', setup);
})();
