/* Booking fragments and saved legacy links share the same initialized form. */
(() => {
  'use strict';
  if (window.LOBookingState) return;

  const occasions = [
    {type: 'wedding', values: ['hochzeit', 'wedding', 'matrimonio'], labels: {de: 'Hochzeit', en: 'Wedding', it: 'Matrimonio'}},
    {values: ['geburtstag', 'birthday', 'compleanno'], labels: {de: 'Geburtstag', en: 'Birthday', it: 'Compleanno'}},
    {values: ['passfahrt', 'mountain-drive', 'passo-alpino'], labels: {de: 'Passfahrt', en: 'Mountain drive', it: 'Passo alpino'}},
    {values: ['firmenanlass', 'corporate-event', 'evento-aziendale'], labels: {de: 'Firmenanlass', en: 'Corporate event', it: 'Evento aziendale'}},
    {values: ['fotoshooting', 'photoshoot'], labels: {de: 'Fotoshooting', en: 'Photoshoot', it: 'Servizio fotografico'}},
    {values: ['gutschein', 'gift-voucher', 'buono-regalo'], labels: {de: 'Gutschein', en: 'Gift voucher', it: 'Buono regalo'}}
  ];
  const initialized = new WeakSet();
  const decode = value => {
    try { return decodeURIComponent(value || ''); } catch (_) { return ''; }
  };
  const fragmentState = hash => {
    const value = window.LOFleet ? window.LOFleet.split(hash) : hash.replace(/^#/, '');
    const packageMatch = /^request-([^/]+)(?:\/pickup-([^/]+))?(?:\/experience-(.+))?$/.exec(value);
    if (packageMatch) return {package: decode(packageMatch[1]), pickup: decode(packageMatch[2]), experience: decode(packageMatch[3])};
    const occasionMatch = /^experience-(.+)$/.exec(value);
    return occasionMatch ? {experience: decode(occasionMatch[1])} : {};
  };
  const format = state => state.package
    ? '#request-' + encodeURIComponent(state.package) + (state.pickup ? '/pickup-' + encodeURIComponent(state.pickup) : '') + (state.experience ? '/experience-' + encodeURIComponent(state.experience) : '')
    : '#experience-' + encodeURIComponent(state.experience);

  function init({lang} = {}) {
    const form = document.getElementById('quoteForm');
    const packageSelect = document.getElementById('packageId');
    const notes = document.getElementById('notes');
    if (!form || !packageSelect || !notes || initialized.has(form)) return;
    initialized.add(form);
    const language = ['de', 'en', 'it'].includes(lang) ? lang : 'en';
    const pickupSelect = document.getElementById('pickupLocation');
    let previousOccasionLine = '';
    let currentOccasion = '';
    let restoring = false;
    let chosen = false;
    let lastApplied = '';
    let scrollFrame = 0;

    function apply(event) {
      const url = new URL(window.location.href);
      const fragment = fragmentState(url.hash);
      const packageExists = value => value && Array.from(packageSelect.options).some(option => option.value === value);
      const occasionFor = value => occasions.find(occasion => occasion.values.includes(value));
      const oldPackage = url.searchParams.get('package');
      const oldExperience = url.searchParams.get('experience');
      const selectedPackage = packageExists(fragment.package) ? fragment.package : (packageExists(oldPackage) ? oldPackage : '');
      const experience = occasionFor(fragment.experience) ? fragment.experience : (occasionFor(oldExperience) ? oldExperience : '');
      if (!selectedPackage && !experience) {
        if (scrollFrame) cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
        lastApplied = '';
        return;
      }
      const pickup = selectedPackage && Array.from(pickupSelect?.options || []).some(option => option.value === fragment.pickup)
        ? fragment.pickup : '';
      const state = {package: selectedPackage, experience, pickup};
      const key = JSON.stringify(state);

      // Remove only understood booking parameters; retain language and attribution.
      if (packageExists(oldPackage) || occasionFor(oldExperience)) {
        if (packageExists(oldPackage)) url.searchParams.delete('package');
        if (occasionFor(oldExperience)) url.searchParams.delete('experience');
        url.hash = window.LOFleet?.current() === 'portofino' ? '#portofino/' + format(state).slice(1) : format(state);
        try { window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash); } catch (_) {}
      }
      chosen = true;
      if (key === lastApplied) {
        // Paid car cards and form edits use pushState/replaceState without a
        // hashchange. A return to the same offer still needs navigation, but
        // switching only the car in the header should keep the scroll position.
        if (window.LO_IS_ADS_LANDING && selectedPackage && event?.oldURL &&
            window.LOFleet.split(new URL(event.oldURL).hash) !== window.LOFleet.split(url.hash)) {
          showRequest(packageSelect);
        }
        return;
      }
      lastApplied = key;
      restoring = true;

      if (selectedPackage) {
        packageSelect.value = selectedPackage;
        packageSelect.dispatchEvent(new Event('input', {bubbles: true}));
        packageSelect.dispatchEvent(new Event('change', {bubbles: true}));
      }
      if (pickup) {
        pickupSelect.value = pickup;
        pickupSelect.dispatchEvent(new Event('change', {bubbles: true}));
      }
      if (experience) {
        currentOccasion = experience;
        const occasion = occasionFor(experience);
        if (occasion.type === 'wedding') form.dataset.enquiryOccasion = 'wedding';
        else delete form.dataset.enquiryOccasion;
        const prefix = {de: 'Anlass', en: 'Occasion', it: 'Occasione'}[language];
        const line = prefix + ': ' + occasion.labels[language];
        let existing = notes.value;
        // Replace only our untouched first line; never discard user-entered notes.
        if (previousOccasionLine && existing === previousOccasionLine) existing = '';
        else if (previousOccasionLine && existing.startsWith(previousOccasionLine + '\n\n')) existing = existing.slice(previousOccasionLine.length + 2);
        if (existing !== line && !existing.startsWith(line + '\n\n')) notes.value = line + (existing ? '\n\n' + existing : '');
        previousOccasionLine = line;
        notes.dispatchEvent(new Event('input', {bubbles: true}));
        notes.dispatchEvent(new Event('change', {bubbles: true}));
      }

      restoring = false;
      showRequest(selectedPackage ? packageSelect : notes);
    }

    function showRequest(focusTarget) {
      // One post-layout scroll after localized options and existing listeners exist.
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const target = document.getElementById('request') || form;
        const header = document.querySelector('header');
        const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - (header ? header.getBoundingClientRect().height : 0) - 16);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({top, behavior: reduced ? 'instant' : 'smooth'});
        focusTarget.focus({preventScroll: true});
      });
    }

    if (pickupSelect) {
      const paid = window.LO_IS_ADS_LANDING;
      const formHash = () => {
        const pkg = packageSelect.value;
        const pickup = pickupSelect.value;
        if (!/^[A-Z0-9_]+$/.test(pkg) || !/^[A-Z_]+$/.test(pickup)) return '';
        if (pkg !== 'RECOMMEND' && !window.LOFleet.rates().some(rate => rate.id === pkg)) return '';
        // Never serialise the notes. Only a validated incoming slug can travel.
        const tail = format({package:pkg, pickup, experience:currentOccasion}).slice(1);
        return '#' + window.LOFleet.current() + '/' + tail;
      };
      // In-page navigation (e.g. #pricing) can hide a live selection in the form.
      // Leave untouched landing pages at their current section.
      const languageHash = () => (chosen && formHash()) || location.hash;
      const syncLanguageLinks = window.__LO__.registerBookingHash(languageHash);
      window.LOBookingState.formHash = formHash;

      function updateLinks() {
        syncLanguageLinks();
        if (paid) return;
        // replaceState does not fire hashchange. Avoid restoring an old package
        // when the car menu is used immediately after editing the form.
        const tail = window.LOFleet.split(languageHash());
        for (const link of document.querySelectorAll('header a[data-car-choice]')) {
          link.hash = link.dataset.carChoice + (tail ? '/' + tail : '');
        }
      }
      function remember() {
        if (restoring) return;
        const hash = formHash();
        if (!hash) return;
        chosen = true;
        if (hash !== location.hash) {
          try { history.replaceState(history.state, '', hash); } catch (_) {}
        }
        lastApplied = '';
        updateLinks();
      }
      notes.addEventListener('input', () => {
        if (restoring || !previousOccasionLine || notes.value === previousOccasionLine ||
            notes.value.startsWith(previousOccasionLine + '\n')) return;
        currentOccasion = previousOccasionLine = '';
        delete form.dataset.enquiryOccasion;
        remember();
      });
      // Paid pages own their history entries and programme default offers.
      if (paid) {
        window.LOBookingState.recordSelection = () => { chosen = true; updateLinks(); };
      } else {
        form.addEventListener('change', event => {
          if (event.target === packageSelect || event.target === pickupSelect) remember();
        });
      }
      document.addEventListener('lo:modelchange', updateLinks);
      window.addEventListener('pageshow', updateLinks);
      window.addEventListener('hashchange', () => queueMicrotask(updateLinks));
    }

    window.addEventListener('hashchange', apply);
    apply();
  }
  window.LOBookingState = {init};
})();
