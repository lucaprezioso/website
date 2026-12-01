// The hash selects the vehicle. The location and both model introductions are ordinary HTML.
(() => {
  function sync() {
    const url = new URL(location.href);
    const chosen = /^#(458|portofino)(?:\/|$)/.exec(url.hash)?.[1];
    const legacy = url.searchParams.get('car');
    const car = chosen || (legacy === 'portofino' ? legacy : '458');
    if (legacy === '458' || legacy === 'portofino') {
      url.searchParams.delete('car');
      if (!chosen) url.hash = car + (url.hash ? '/' + url.hash.slice(1) : '');
      history.replaceState(null, '', url);
    }
    document.documentElement.dataset.regionModel = car;
    document.querySelectorAll('[data-region-selector]').forEach(select => {select.value = car;});
    const packages = window.LOVehicleRates?.[car] || [];
    const ids = {P3:'P3_U',P6:'P6_L',GT:'P12_L',FD:'P24_L500'};
    document.querySelectorAll('[data-rate-card]').forEach(card => {
      if (card.matches('a[href]')) {
        const target = new URL(card.href);
        target.hash = target.hash.replace(/^#(?:458|portofino)\//, '#' + car + '/');
        if (card.hash !== target.hash) card.hash = target.hash;
      }
      const p = packages.find(x => x.id === (card.dataset.packageId || ids[card.dataset.rateCard]));
      const price = card.querySelector('[data-rate-price]');
      if (p && price) {
        const fee = Number(card.dataset.deliveryFee || (card.dataset.rateCard === 'P3' && document.querySelector('main').dataset.airportPickup) || 0);
        const name = card.querySelector('[data-rate-km-label], [data-rate-name]');
        if (name) {
          const lang = document.documentElement.lang.slice(0, 2);
          const km = p.km === 'Unlimited' ? ({de:'unbegrenzte km',en:'unlimited km',it:'km illimitati'}[lang] || '∞') : p.km + ' km';
          name.textContent = name.hasAttribute('data-rate-name') ? name.textContent.split(' · ')[0] + ' · ' + km : km;
        }
        price.textContent = 'CHF ' + (p.price + fee).toLocaleString('de-CH');
      }
    });
    document.dispatchEvent(new Event('lo:modelchange'));
  }
  function onNavigation() {
    sync();
    const section = /^#(?:458|portofino)\/(.+)$/.exec(location.hash)?.[1];
    if (!section) return;
    const target = document.getElementById(section);
    if (target) {
      target.scrollIntoView();
      if (section === 'main-content') target.focus({preventScroll:true});
    }
  }
  sync();
  document.addEventListener('DOMContentLoaded', onNavigation);
  window.addEventListener('hashchange', onNavigation);
  window.addEventListener('pageshow', sync);
  document.addEventListener('change', e => {
    if (e.target.matches('[data-region-selector]')) location.hash = e.target.value;
  });
})();
