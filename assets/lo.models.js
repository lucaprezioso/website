// Shared pricing, gallery and enquiry pages use the URL as their model selection.
(() => {
  const names = {'458': 'Ferrari 458 Italia', portofino: 'Ferrari Portofino'};
  const lang = document.documentElement.lang.slice(0, 2);
  const page = document.documentElement.dataset.fleetPage;
  const shared = new Set(['/', '/en/', '/it/', '/preise', '/en/pricing', '/it/pricing', '/galerie', '/en/gallery', '/it/galleria', '/ferrari-gutschein-zuerich', '/en/ferrari-gift-voucher-zurich', '/it/buono-regalo-ferrari-zurigo', '/philosophie', '/en/philosophy', '/it/philosophy',
    '/en/experiences', '/en/ferrari-wedding-car-rental-zurich', '/en/ferrari-corporate-event-rental-zurich',
    '/en/ferrari-birthday-rental-zurich', '/it/experiences', '/erlebnisse',
    '/it/noleggio-ferrari-matrimonio-zurigo', '/it/noleggio-ferrari-evento-aziendale-zurigo', '/it/noleggio-ferrari-compleanno-zurigo',
    '/ferrari-mieten-hochzeit-zuerich', '/ferrari-mieten-geburtstag-zuerich', '/ferrari-mieten-firmenanlass-zuerich',
    '/de/alpenpaesse-sportwagen-touren', '/en/supercar-alpine-routes', '/it/itinerari-alpini-supercar', '/en/ferrari-photoshoot-rental-zurich', '/ferrari-mieten-fotoshooting-zuerich', '/it/noleggio-ferrari-fotoshooting-zurigo']);
  const prefix = /^(458|portofino)(?:\/|$)/;
  const split = hash => hash.replace(/^#/, '').replace(prefix, '');
  // Convert a legacy model query once on organic shared pages. Thereafter the fragment wins, including
  // on language changes, in-page anchors and back / forward navigation.
  if (page !== 'model' && !window.LO_IS_ADS_LANDING && shared.has(location.pathname)) {
    const u = new URL(location.href);
    const oldCar = u.searchParams.get('car');
    if (Object.hasOwn(names, oldCar)) {
      if (!prefix.test(u.hash.slice(1))) u.hash = oldCar + (u.hash ? '/' + u.hash.slice(1) : '');
      u.searchParams.delete('car');
      history.replaceState(history.state, '', u);
    }
  }
  function current() {
    return page === 'model' || /^#portofino(?:\/|$)/.test(location.hash) ? 'portofino' : '458';
  }
  function route(url, model, force = false) {
    const u = new URL(url, location.href);
    if (u.origin !== location.origin || !shared.has(u.pathname)) return url;
    const tail = split(u.hash);
    u.hash = model === 'portofino' || force || !tail ? model + (tail ? '/' + tail : '') : tail;
    return u.pathname + u.search + u.hash;
  }
  function selectModel(model, tail = split(location.hash)) {
    if (!Object.hasOwn(names, model)) return;
    const url = new URL(location.href);
    url.hash = model + (tail ? '/' + tail : '');
    if (url.href !== location.href) history.pushState(null, '', url);
    refresh();
  }
  window.LOFleet = {selectModel, current, split, route, rates: () => window.LOVehicleRates[current()]};
  function moneyLabel(p) {
    const duration = ({'Mon-Fri': {de:'Mo–Fr', en:'Mon–Fri', it:'Lun–Ven'}, 'Full week': {de:'7 Tage', en:'7 days', it:'7 giorni'}})[p.duration]?.[lang] || p.duration;
    return [p.label[lang], duration, p.km === 'Unlimited' ? '∞' : p.km + ' km', 'CHF ' + p.price].join(' · ');
  }
  function refresh() {
    const model = current();
    document.documentElement.dataset.model = model;
    document.querySelectorAll('[data-model-select]').forEach(s => {s.value = model;});
    document.querySelectorAll('[data-model-name]').forEach(el => {el.textContent = names[model];});
    const gift = document.getElementById('gift-package');
    if (gift) {
      const selected = gift.value;
      const other = [...gift.options].filter(o => !o.value || o.value === 'AMOUNT');
      gift.replaceChildren(...other.filter(o => !o.value));
      const rates = window.LOFleet.rates();
      rates.forEach(p => gift.add(new Option(moneyLabel(p), p.id)));
      other.filter(o => o.value).forEach(o => gift.add(o));
      gift.value = [...gift.options].some(o => o.value === selected) ? selected : '';
      document.querySelectorAll('[data-gift-package]').forEach(a => {
        const p = rates.find(p => p.id === a.dataset.giftPackage);
        const price = a.parentElement.querySelector('.vg-price');
        if (price && p) {
          price.textContent = 'CHF ' + p.price.toLocaleString(lang === 'en' ? 'en-GB' : 'de-CH');
          const terms = price.previousElementSibling;
          if (terms) {
            const duration = moneyLabel(p).split(' · ')[1].replace(/^(\d+)h$/, '$1 h');
            const mileage = p.km === 'Unlimited' ? {de:'unbegrenzte km', en:'unlimited km', it:'km illimitati'}[lang] : p.km + ' km';
            terms.textContent = duration + ', ' + mileage;
          }
        }
        if (a.dataset.giftPackage !== 'AMOUNT') a.parentElement.hidden = !p;
      });
    }
    document.dispatchEvent(new Event('lo:modelchange'));
    const contact = document.getElementById('btnWhatsApp');
    if (contact) {
      const text = {de:'Ich interessiere mich für den', en:'I would like to enquire about the', it:'Vorrei informazioni sulla'}[lang] + ' ' + names[model] + '.';
      const url = new URL(contact.href);
      url.searchParams.set('text', text);
      contact.href = url.href;
      const email = document.getElementById('btnEmail');
      if (email) email.href = 'mailto:info@luxuryobsession.ch?subject=' + encodeURIComponent(names[model]);
    }
  }
  function scrollToSection() {
    const tail = split(location.hash);
    if (prefix.test(location.hash.slice(1)) && tail && !tail.startsWith('request-') && !tail.startsWith('experience-')) {
      const target = document.getElementById(tail);
      if (tail === 'main-content') target?.focus({preventScroll: true});
      target?.scrollIntoView();
    }
  }
  function init() {
    document.querySelector('.loSkipLink')?.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const main = document.getElementById('main-content');
      if (!main) return;
      // Paid enquiry URLs carry the offer. Organic links retain native fragment history.
      if (window.LO_IS_ADS_LANDING) event.preventDefault();
      main.focus({preventScroll: true});
      main.scrollIntoView({block: 'start'});
    });

    document.addEventListener('change', e => {
      if (!e.target.matches('[data-model-select]')) return;
      selectModel(e.target.value);
    });
    refresh();
    // Paint from bundled tariffs, then consult the model's independently editable catalogue.
    if (['home', 'gift', 'rates'].includes(page)) {
      for (const [model, file] of Object.entries({'458':'packages.json',portofino:'portofino-packages.json'})) {
        fetch('/data/' + file, {cache:'no-cache'}).then(response => response.ok ? response.json() : null).then(data => {
          const rates = data?.packages;
          if (!Array.isArray(rates) || !rates.length || !rates.every(rate => typeof rate.id === 'string' && Number.isFinite(rate.price) && rate.label?.[lang])) return;
          if (JSON.stringify(rates) === JSON.stringify(window.LOVehicleRates[model])) return;
          window.LOVehicleRates[model] = rates;
          if (model === current()) refresh();
        }).catch(() => {});
      }
    }
    scrollToSection();
    window.addEventListener('hashchange', () => {refresh(); scrollToSection();});
    window.addEventListener('pageshow', refresh);
  }
  document.documentElement.dataset.model = current();
  document.addEventListener('DOMContentLoaded', init);
})();
