// Paid rental pages use the same catalogues, booking fragments and form as the homepages.
(() => {
  'use strict';

  function init() {
    const hero = document.getElementById('paid-hero');
    const fleet = window.LOFleet;
    const grid = document.getElementById('packagesGrid');
    const form = document.getElementById('quoteForm');
    if (!hero || !grid || !form || !fleet) return;

    const lang = document.documentElement.lang.slice(0, 2);
    const words = {
      de: {
        filter: 'Mietdauer', featured: 'Ausgewählte Tarife', all: 'Alle Tarife',
        hours: 'Stunden', weekdays: 'Montag bis Freitag', week: 'Ganze Woche',
        unlimited: 'unbegrenzte Kilometer', included: 'km inklusive',
        base: 'Miete', delivery: 'Übergabe', total: 'Gesamtpreis', free: 'Übergabe inbegriffen',
        toConfirm: 'Übergabe und Gesamtpreis bestätigen wir persönlich.',
        recommend: 'Wir empfehlen dir ein passendes Paket.'
      },
      en: {
        filter: 'Rental duration', featured: 'Selected packages', all: 'All packages',
        hours: 'hours', weekdays: 'Monday to Friday', week: 'Full week',
        unlimited: 'unlimited mileage', included: 'km included',
        base: 'Rental', delivery: 'handover', total: 'Total', free: 'Handover included',
        toConfirm: 'We will confirm the handover fee and total with you.',
        recommend: 'We will recommend a package for your drive.'
      },
      it: {
        filter: 'Durata del noleggio', featured: 'Tariffe in evidenza', all: 'Tutte le tariffe',
        hours: 'ore', weekdays: 'Da lunedì a venerdì', week: 'Settimana intera',
        unlimited: 'chilometri illimitati', included: 'km inclusi',
        base: 'Noleggio', delivery: 'consegna', total: 'Totale', free: 'Consegna inclusa',
        toConfirm: 'Ti confermeremo il costo della consegna e il totale.',
        recommend: 'Ti consiglieremo il pacchetto più adatto.'
      }
    }[lang];
    const money = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'de-CH');
    const chf = value => 'CHF ' + money.format(value);
    const duration = value => {
      if (value === 'Mon-Fri') return words.weekdays;
      if (value === 'Full week') return words.week;
      return /^\d+h$/.test(value) ? value.slice(0, -1) + ' ' + words.hours : value;
    };
    const mileage = value => String(value).toLowerCase() === 'unlimited'
      ? words.unlimited : money.format(Number(value)) + ' ' + words.included;
    const packageSelect = document.getElementById('packageId');
    const pickupSelect = document.getElementById('pickupLocation');
    const carSelect = document.getElementById('carId');
    const offerId = hero.dataset.packageId;
    const offerPickup = hero.dataset.pickup;
    const offerFee = Number(hero.dataset.fee);
    const fragment = (model, pkg, pickup) => '#' + model + '/request-' +
      encodeURIComponent(pkg) + '/pickup-' + encodeURIComponent(pickup);
    const formFragment = () => fragment(fleet.current(), packageSelect.value, pickupSelect.value);
    const offerFragment = () => fragment(fleet.current(), offerId, offerPickup);
    const hasBooking = () => /^(request-|experience-)/.test(fleet.split(location.hash));
    const optionFor = (select, value) => Array.from(select.options).find(option => option.value === value);
    const textFor = select => select.selectedOptions[0]?.textContent || '';
    const placeName = label => label.split(' · ')[0].trim();
    const fieldChanged = field => field.dispatchEvent(new Event('change', {bubbles: true}));

    // Keep the form's existing Netlify field names and its consent/masking boundary.
    const summary = document.createElement('p');
    summary.id = 'paid-quote-summary';
    summary.className = 'paid-quote-summary';
    summary.setAttribute('aria-live', 'polite');
    form.querySelector('.loBookingRateRow').after(summary);

    const filterLabel = document.createElement('label');
    const filter = document.createElement('select');
    filter.id = 'paid-duration';
    filterLabel.className = 'fleetField paid-rate-filter';
    filterLabel.htmlFor = filter.id;
    filterLabel.append(words.filter, filter);
    grid.before(filterLabel);
    grid.classList.add('paid-rate-grid');
    let durationSignature = '';

    function styleCards() {
      const rates = fleet.rates();
      const durations = [...new Set(rates.map(rate => rate.duration))];
      const signature = JSON.stringify(durations);
      if (signature !== durationSignature) {
        const selected = filter.value;
        filter.replaceChildren(new Option(words.featured, 'featured'), new Option(words.all, 'all'));
        durations.forEach(value => filter.add(new Option(duration(value), value)));
        if (optionFor(filter, selected)) filter.value = selected;
        durationSignature = signature;
      }
      // One entry per duration in the compact initial selection; every rate remains accessible.
      const featured = new Set(durations.slice(0, 4).map(value =>
        rates.filter(rate => rate.duration === value).reduce((a, b) => a.price <= b.price ? a : b).id));
      for (const element of grid.querySelectorAll('[data-pkgid]')) {
        let card = element;
        // Native links preserve link previews, new tabs, keyboard activation and browser history.
        if (element.tagName !== 'A') {
          card = document.createElement('a');
          card.className = element.className;
          card.dataset.pkgid = element.dataset.pkgid;
          card.append(...element.childNodes);
          element.replaceWith(card);
        }
        card.setAttribute('href', fragment(fleet.current(), card.dataset.pkgid, offerPickup));
        const rate = rates.find(item => item.id === card.dataset.pkgid);
        if (!rate) continue;
        card.hidden = filter.value === 'featured' ? !featured.has(rate.id) :
          filter.value !== 'all' && filter.value !== rate.duration;
        const amount = card.querySelector('.pricingPrice span');
        if (amount) amount.textContent = money.format(rate.price + offerFee);
        const terms = card.querySelector('.pricingKm');
        if (terms) terms.textContent = duration(rate.duration) + ' · ' + mileage(rate.km);
        if (offerFee > 0 && !card.querySelector('.paid-rate-base')) {
          const detail = document.createElement('div');
          detail.className = 'paid-rate-base';
          detail.textContent = words.base + ' ' + chf(rate.price) + ' + ' + words.delivery + ' ' + chf(offerFee);
          card.querySelector('.pkgBot')?.append(detail);
        }
      }
    }
    filter.addEventListener('change', styleCards);
    // The inherited package renderer replaces its card nodes on resize and model changes.
    new MutationObserver(styleCards).observe(grid, {childList: true});

    function quote() {
      const selected = fleet.rates().find(item => item.id === packageSelect.value);
      const label = textFor(pickupSelect);
      const place = placeName(label);
      const lines = [textFor(carSelect), place];
      if (!selected) {
        lines.push(words.recommend);
      } else {
        lines.push(duration(selected.duration), mileage(selected.km));
        // The source form already applies package-specific surcharges to its pickup options.
        const feeText = / · CHF (\d+)$/.exec(label);
        const included = pickupSelect.value === 'NANIKON' || !label.includes(' · ');
        const fee = feeText ? Number(feeText[1]) : included && pickupSelect.value !== 'OTHER' ? 0 : null;
        if (fee === null) {
          lines.push(words.base + ' ' + chf(selected.price), words.toConfirm);
        } else {
          lines.push(words.total + ' ' + chf(selected.price + fee));
          lines.push(fee ? words.base + ' ' + chf(selected.price) + ' + ' + words.delivery + ' ' + chf(fee) : words.free);
        }
      }
      const text = lines.filter(Boolean).join(' · ');
      if (summary.textContent !== text) summary.textContent = text;
    }

    // Keep native links meaningful for opening in a new tab and browser Back.
    function updateLinks() {
      const model = fleet.current();
      const tail = fleet.split(location.hash);
      const booking = formFragment();
      for (const button of hero.querySelectorAll('[data-paid-model]')) {
        button.setAttribute('aria-pressed', String(button.dataset.paidModel === model));
      }
      const name = hero.querySelector('[data-paid-selection]');
      if (name) name.textContent = textFor(carSelect);
      for (const link of document.querySelectorAll('a[data-paid-request]')) link.setAttribute('href', offerFragment());
      for (const link of document.querySelectorAll('#navRequest, #mobileMenu a.navCta, a[data-paid-enquiry]')) {
        link.setAttribute('href', booking);
      }
      for (const link of document.querySelectorAll('#langMenu a[data-lang]')) {
        const path = window.LO_LANGUAGE_URLS?.[link.dataset.lang];
        if (path) link.setAttribute('href', window.__LO__.withAttributionParams(path + (location.hash || '')));
      }
      for (const link of document.querySelectorAll('a[data-car-choice]')) {
        link.setAttribute('href', location.pathname + location.search + '#' + link.dataset.carChoice + (tail ? '/' + tail : ''));
      }
      for (const link of document.querySelectorAll('a[href^="#"]')) {
        if (link.matches('.loSkipLink, [data-paid-request], [data-car-choice], [data-pkgid], [data-paid-enquiry], #navRequest, .navCta')) continue;
        const section = fleet.split(link.hash);
        if (section === 'request') {
          link.dataset.paidEnquiry = '';
          link.setAttribute('href', booking);
        } else if (section && document.getElementById(section) && link.hash !== '#' + model + '/' + section) {
          link.setAttribute('href', '#' + model + '/' + section);
        }
      }
    }

    let applyingDefaults = false;
    function applyOffer() {
      if (hasBooking() || !optionFor(packageSelect, offerId) || !optionFor(pickupSelect, offerPickup)) return;
      applyingDefaults = true;
      if (packageSelect.value !== offerId) {
        packageSelect.value = offerId;
        fieldChanged(packageSelect);
      }
      if (pickupSelect.value !== offerPickup) {
        pickupSelect.value = offerPickup;
        fieldChanged(pickupSelect);
      }
      applyingDefaults = false;
    }

    form.addEventListener('change', event => {
      if (applyingDefaults || ![packageSelect, pickupSelect].includes(event.target)) return;
      const start = location.href;
      // The shared booking-fragment reader sets package and pickup in succession.
      queueMicrotask(() => {
        const destination = formFragment();
        if (location.href === start && destination !== location.hash) {
          const hadBooking = /^request-/.test(fleet.split(location.hash));
          const method = hadBooking ? 'replaceState' : 'pushState';
          history[method](history.state, '', destination);
        }
        quote();
        updateLinks();
      });
    });

    hero.addEventListener('click', event => {
      const button = event.target.closest('button[data-paid-model]');
      if (button) {
        fleet.selectModel(button.dataset.paidModel, '');
        applyOffer();
        refresh();
      }
    });
    document.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || link.pathname !== location.pathname || link.search !== location.search ||
          link.hash !== location.hash || !/^request-/.test(fleet.split(link.hash)) ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      document.getElementById('request').scrollIntoView();
      packageSelect.focus({preventScroll: true});
    });
    function refresh() {
      quote();
      updateLinks();
    }
    document.addEventListener('lo:modelchange', () => queueMicrotask(refresh));
    window.addEventListener('hashchange', () => queueMicrotask(() => {
      const tail = fleet.split(location.hash);
      if (!tail) applyOffer();
      // The shared reader caches its last fragment. In-place form edits can change the
      // controls without changing that cache; revisiting the same offer must restore both.
      const match = /^request-([A-Z0-9_]+)\/pickup-([A-Z0-9_]+)(?:\/|$)/.exec(tail);
      if (match && optionFor(packageSelect, match[1]) && optionFor(pickupSelect, match[2])) {
        applyingDefaults = true;
        if (packageSelect.value !== match[1]) {
          packageSelect.value = match[1];
          fieldChanged(packageSelect);
        }
        if (pickupSelect.value !== match[2]) {
          pickupSelect.value = match[2];
          fieldChanged(pickupSelect);
        }
        applyingDefaults = false;
      }
      refresh();
    }));
    applyOffer();
    styleCards();
    refresh();
  }

  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
