/* Organic voucher selection. The fleet controller owns the selected car, prices and form. */
(() => {
  'use strict';
  const root = document.documentElement;
  const lang = root.lang.slice(0, 2);
  if (root.dataset.fleetPage !== 'gift' || window.LO_IS_ADS_LANDING) return;
  const words = {
    de: {
      show: 'Modelldetails', close: 'Schliessen', hours: 'Stunden', unlimited: 'unbegrenzte km',
      amount: 'Du kannst auch einen Gutschein über einen Wunschbetrag verschenken.',
      models: {
        '458': ['Mittelmotor-Coupé', 'Für jemanden, der den Klang des frei saugenden V8 direkt hinter den Sitzen erleben möchte.'],
        portofino: ['Cabrio-GT', 'Für eine Ausfahrt zu zweit. Bei offenem Dach lässt sich der V8 unter freiem Himmel geniessen.']
      }
    },
    en: {
      show: 'Model details', close: 'Close details', hours: 'hours', unlimited: 'unlimited km',
      amount: 'You can also give a voucher for a custom amount.',
      models: {
        '458': ['Mid-engine supercar', 'For someone who would love to hear a naturally aspirated V8 just behind their seat.'],
        portofino: ['Convertible GT', 'For a roof-down afternoon together, with a twin-turbo V8 up front.']
      }
    },
    it: {
      show: 'Dettagli del modello', close: 'Chiudi dettagli', hours: 'ore', unlimited: 'km illimitati',
      amount: 'Puoi anche regalare un buono di un importo a scelta.',
      models: {
        '458': ['V8 centrale aspirato', 'Per chi sogna di sentire il suono di un V8 aspirato proprio dietro le spalle.'],
        portofino: ['Gran Turismo scoperta', 'Per un pomeriggio in due a cielo aperto, con il sound del V8 biturbo.']
      }
    }
  }[lang];
  const images = {
    '458': '/media/homepage/ferrari-458-hotel-compact-480.webp',
    portofino: '/media/portofino/portofino-roof-down-480.webp'
  };

  const path = location.pathname;
  const sessionKey = 'loVoucherEntry:' + path;
  let entry;
  let pageReady = false;
  let picker;

  // The temporary fragment follows a specific menu link, including when the
  // browser opens it in a new tab. The ordinary public URL stays shareable.
  function restoreEntry() {
    const url = new URL(location.href);
    const marked = /^#(458|portofino)\/voucher-(direct|internal)(?:\/(.*))?$/.exec(url.hash);
    const saved = history.state?.loVoucherEntry;
    if (marked) {
      entry = marked[2];
      url.hash = marked[1] + (marked[3] ? '/' + marked[3] : '');
    } else if (saved?.path === path && ['direct','internal'].includes(saved.mode)) {
      entry = saved.mode;
    } else if (!entry) {
      // On session restoration some browsers restore the URL but omit history.state.
      // An ordinary new navigation must always classify its own referring page.
      const navigation = performance.getEntriesByType('navigation')[0]?.type;
      if (navigation === 'reload' || navigation === 'back_forward') {
        try { entry = sessionStorage.getItem(sessionKey); } catch {}
      }
      if (entry !== 'direct' && entry !== 'internal') {
        entry = 'direct';
        try { if (document.referrer && new URL(document.referrer).origin === location.origin) entry = 'internal'; } catch {}
      }
    }
    if (marked || saved?.path !== path || saved.mode !== entry) {
      history.replaceState({...history.state, loVoucherEntry:{path,mode:entry}}, '', url);
      try { sessionStorage.setItem(sessionKey,entry); } catch {}
    }
    root.dataset.voucherEntry = entry;
  }
  restoreEntry();

  const giftChoice = () => {
    const id = document.getElementById('gift-package')?.value;
    return id === 'AMOUNT' || window.LOFleet.rates().some(rate => rate.id === id) ? id : '';
  };

  function restorePackage() {
    if (!pageReady || !window.LOFleet) return;
    const match = /^gift-request-([A-Z0-9_]+)$/.exec(window.LOFleet.split(location.hash));
    const select = document.getElementById('gift-package');
    if (!match || !select || !Array.from(select.options).some(option => option.value === match[1])) return;
    if (select.value !== match[1]) {
      select.value = match[1];
      select.dispatchEvent(new Event('change', {bubbles:true}));
    }
    document.getElementById('gift-request')?.scrollIntoView({block:'start'});
  }

  function markControl(link) {
    const model = link.dataset.carChoice || window.LOFleet.current();
    const selected = giftChoice();
    const section = selected ? 'gift-request-' + selected : window.LOFleet.split(location.hash);
    const url = new URL(link.hasAttribute('data-car-choice') ? location.href : link.href);
    url.hash = model + '/voucher-' + entry + (section ? '/' + section : '');
    link.setAttribute('data-model-link','');
    if (link.href !== url.href) link.href = url.href;
  }

  const controls = 'header a[data-car-choice], header a[data-lang]';
  function updateHeader() {
    document.querySelectorAll(controls).forEach(markControl);
  }

  function sync() {
    restoreEntry();
    if (!pageReady || !window.LOFleet) return;
    if (entry === 'direct' && !picker) picker = preparePicker();
    picker?.(entry === 'direct');
    updateHeader();
  }

  function create(tag, css, text) {
    const element = document.createElement(tag);
    element.className = css;
    if (text) element.textContent = text;
    return element;
  }

  function preparePicker() {
    const native = document.querySelector('#voucherModel');
    const original = native?.closest('label');
    const intro = original?.nextElementSibling;
    if (!words || !window.LOFleet || !intro?.matches('p')) return;
    const title = Array.from(original.childNodes).find(n => n.nodeType === Node.TEXT_NODE)?.textContent.trim();
    const section = create('div','vg-picker');
    const group = create('fieldset','vg-picker-group');
    const legend = create('legend','vg-picker-sr',title);
    const row = create('div','vg-picker-heading');
    const heading = create('span','vg-picker-label',title);
    heading.setAttribute('aria-hidden','true');
    const toggle = create('button','vg-picker-details', words.show);
    toggle.type = 'button';
    toggle.setAttribute('aria-controls','vg-car-details');
    toggle.setAttribute('aria-expanded','false');
    row.append(heading,toggle);
    const cards = create('div','vg-picker-cards');
    const detail = create('div','vg-picker-info');
    detail.id = 'vg-car-details';
    detail.hidden = true;
    const copy = create('p','vg-car-description');
    const priceLine = create('p','vg-car-package');
    const amount = create('p','vg-car-amount',words.amount);
    detail.append(copy,priceLine,amount);

    const choice = new Map();
    for (const item of native.options) {
      const model = item.value;
      if (!images[model] || !words.models[model]) return;
      const card = create('label','vg-car-option');
      const radio = create('input','vg-picker-sr');
      radio.type = 'radio';
      radio.name = 'voucher-ferrari';
      radio.value = model;
      radio.dataset.voucherCar = model;
      const frame = create('span','vg-car-frame');
      const shot = create('span','vg-car-shot');
      const img = create('img','vg-car-image');
      img.src = images[model];
      img.alt = '';
      img.width = 480;
      img.height = 240;
      const mark = create('span','vg-car-check');
      mark.setAttribute('aria-hidden','true');
      shot.append(img,mark);
      const body = create('span','vg-car-summary');
      const name = create('span','vg-car-name',item.text);
      const kind = create('span','vg-car-kind',words.models[model][0]);
      const rate = create('span','vg-car-rate');
      body.append(name,kind,rate);
      frame.append(shot,body);
      card.append(radio,frame);
      radio.addEventListener('change',() => {
        if (radio.checked && window.LOFleet.current() !== model) window.LOFleet.selectModel(model);
      });
      cards.append(card);
      choice.set(model,{radio,rate,card});
    }
    group.append(legend,cards);
    section.append(row,group,detail);

    function render() {
      const active = window.LOFleet.current();
      for (const [model, entry] of choice) {
        const packages = window.LOVehicleRates?.[model] || [];
        const rate = packages.reduce((lowest,current) => current.price < (lowest?.price ?? Infinity) ? current : lowest, null);
        entry.radio.checked = model === active;
        entry.rate.hidden = !rate;
        if (rate) {
          const shortDuration = rate.duration.replace(/^(\d+)h$/, '$1 h');
          entry.rate.replaceChildren(document.createTextNode(shortDuration + ' · '),create('strong','vg-car-money','CHF '+rate.price));
        }
        if (model !== active) continue;
        copy.textContent = words.models[model][1];
        if (rate) {
          const duration = rate.duration.endsWith('h') ? rate.duration.slice(0,-1) + ' ' + words.hours : rate.duration;
          const km = rate.km === 'Unlimited' ? words.unlimited : rate.km + ' km';
          priceLine.textContent = [duration,km,'CHF '+rate.price].join(' · ');
        }
        priceLine.hidden = !rate;
      }
    }
    function setOpen(open) {
      detail.hidden = !open;
      toggle.setAttribute('aria-expanded',String(open));
      toggle.textContent = open ? words.close : words.show;
    }
    toggle.addEventListener('click',() => setOpen(detail.hidden));
    section.addEventListener('keydown',event => {
      if (event.key === 'Escape' && !detail.hidden) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('pointerdown',event => {
      if (!detail.hidden && !section.contains(event.target)) setOpen(false);
    });

    original.before(section);
    return visible => {
      section.hidden = !visible;
      original.hidden = visible;
      intro.hidden = visible;
      section.parentElement.classList.toggle('vg-has-picker', visible);
      if (visible) render();
      else if (!detail.hidden) setOpen(false);
    };
  }

  document.addEventListener('click', event => {
    if (!pageReady || !window.LOFleet) return;
    const link = event.target.closest?.(controls);
    if (!link) return;
    markControl(link);
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hasAttribute('data-car-choice')) {
      // The shared menu closes and restores keyboard focus after the in-page change.
      window.LOFleet.selectModel(link.dataset.carChoice);
      return;
    }
    // The shared language handler reconstructs its destination without this entry marker.
    event.stopPropagation();
    if (link.dataset.lang === lang) {
      const trigger = document.getElementById(link.closest('#mobileMenu') ? 'hamburger' : 'langToggle');
      if (trigger?.getAttribute('aria-expanded') === 'true') trigger.click();
      trigger?.focus({preventScroll:true});
      return;
    }
    try { localStorage.setItem('lo_lang',link.dataset.lang); } catch {}
    location.assign(window.__LO__?.withAttributionParams(link.href) || link.href);
  },true);

  window.addEventListener('popstate',sync);
  window.addEventListener('hashchange',sync);
  window.addEventListener('pageshow',sync);
  document.addEventListener('lo:modelchange',sync);
  document.addEventListener('DOMContentLoaded', () => {
    pageReady = true;
    const choice = document.getElementById('gift-package');
    choice?.addEventListener('change', () => {
      const id = giftChoice();
      const hash = '#' + window.LOFleet.current() + '/gift-request' + (id ? '-' + id : '');
      if (hash !== location.hash) history.replaceState(history.state, '', hash);
      updateHeader();
    });
    // Inline card activation sets the native select before the link is followed.
    document.addEventListener('click', event => {
      const card = event.target.closest?.('[data-gift-package]');
      if (card && choice && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        choice.dispatchEvent(new Event('change', {bubbles:true}));
        document.getElementById('gift-request')?.scrollIntoView({block:'start'});
      }
    });
    window.addEventListener('hashchange', restorePackage);
    restorePackage();
    sync();
    const header = document.querySelector('header');
    if (!header || !window.LOFleet) return;
    // Shared navigation repaints car URLs and rebuilds mobile language choices.
    new MutationObserver(records => {
      if (records.some(record => record.type === 'childList' ||
          record.target.matches(controls))) updateHeader();
    }).observe(header,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  },{once:true});
})();
