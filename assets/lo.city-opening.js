/* A short-lived fragment carries the directory choice across an ordinary link,
   including links opened in a new tab. The city itself keeps a clean URL. */
(() => {
  'use strict';

  const marker = 'from-locations';
  const models = ['458', 'portofino'];
  const root = document.documentElement;
  const path = location.pathname;

  if (document.currentScript.hasAttribute('data-city-directory')) {
    const updateDirectory = () => {
      const car = root.dataset.regionModel === 'portofino' ? 'portofino' : '458';
      document.querySelectorAll('a[data-city-directory-link]').forEach(link => {
        const hash = '#' + (link.dataset.regionCar || car) + '/' + marker;
        if (link.hash !== hash) link.hash = hash;
      });
    };
    document.addEventListener('lo:modelchange', updateDirectory);
    document.addEventListener('DOMContentLoaded', updateDirectory);
    window.addEventListener('pageshow', updateDirectory);
    return;
  }

  function internalArrival() {
    if (!document.referrer || location.protocol === 'file:') return false;
    try { return new URL(document.referrer).origin === location.origin; }
    catch (_) { return false; }
  }

  let compact = internalArrival();
  let syncFilm;
  let cityCards;
  let updateGallery;
  const desktop = window.matchMedia('(min-width: 980px)');

  function restoreEntry() {
    const url = new URL(location.href);
    const marked = /^#(458|portofino)\/(from-locations|city-direct)(?:\/(.+))?$/.exec(url.hash);
    if (marked) {
      compact = marked[2] === marker;
      url.hash = marked[1] + (marked[3] ? '/' + marked[3] : '');
    } else if (history.state?.loCityCompact === path) compact = true;
    else if (history.state?.loCityDirect === path) compact = false;
    const entryKey = compact ? 'loCityCompact' : 'loCityDirect';
    if (marked || history.state?.[entryKey] !== path) {
      // Preserve arrival on reload and BFCache traversal; a new clean URL has
      // its own entry and can classify its own referring site.
      const state = {...history.state, [entryKey]: path};
      delete state[compact ? 'loCityDirect' : 'loCityCompact'];
      history.replaceState(state, '', url);
    }
    root.dataset.cityEntry = compact ? 'compact' : 'direct';
  }

  // This runs in <head>, before consent initialization and the film stylesheet.
  restoreEntry();

  function currentCar() {
    return /^(?:#portofino)(?:\/|$)/.test(location.hash) ? 'portofino' : '458';
  }

  function languageHash() {
    const car = currentCar();
    const section = location.hash.slice(1).replace(/^(?:458|portofino)(?:\/|$)/, '');
    return '#' + car + '/' + (compact ? marker : 'city-direct') + (section ? '/' + section : '');
  }

  function decorateLanguageLinks() {
    for (const link of document.querySelectorAll('#langMenu a[data-lang], #mobileMenu a[data-lang]')) {
      link.setAttribute('data-model-link', '');
      if (link.hash !== languageHash()) link.hash = languageHash();
    }
  }

  function decorateCarChoices() {
    // Normal clicks select in place. A native new tab needs the same arrival
    // context in its URL, independently of the referring page.
    for (const link of document.querySelectorAll('header a[data-car-choice]')) {
      const url = new URL(location.href);
      url.hash = link.dataset.carChoice + '/' + (compact ? marker : 'city-direct');
      if (link.href !== url.href) link.href = url.href;
    }
  }

  function renderSelection() {
    const car = currentCar();
    syncFilm?.();
    for (const button of document.querySelectorAll('[data-city-car]')) {
      button.setAttribute('aria-pressed', String(button.dataset.cityCar === car));
    }
    cityCards?.render(car);
    updateGallery?.(car);
    decorateCarChoices();
    decorateLanguageLinks();
  }

  function selectCar(car) {
    if (!models.includes(car)) return;
    const url = new URL(location.href);
    const oldURL = url.href;
    url.hash = car;
    if (url.href === oldURL) return;
    history.pushState(history.state, '', url);
    // Reuse the regional model selection, rate, CTA and history handlers.
    window.dispatchEvent(new HashChangeEvent('hashchange', {oldURL, newURL: url.href}));
  }

  function prepareCityCards() {
    const template = document.querySelector('template[data-city-cards]');
    const original = template?.previousElementSibling;
    if (!original?.matches('.cityModels')) return;
    const source = template.content.querySelector('.zm-cards');
    if (!source || models.some(model => !source.querySelector('.zm-card[data-model="' + model + '"]'))) return;
    const group = source.cloneNode(true);
    const phone = window.matchMedia('(max-width: 600px)');
    const words = {
      de: {group: 'Ferrari-Modell auswählen', more: 'Mehr erfahren', less: 'Weniger anzeigen',
        change: 'Wechseln', switchAction: 'Zu diesem Modell wechseln und Details anzeigen',
        choose: 'Modell auswählen', chosen: 'Ausgewählt'},
      en: {group: 'Choose a Ferrari model', more: 'Learn more', less: 'Show less',
        change: 'Switch', switchAction: 'Switch to this model and show details',
        choose: 'Select model', chosen: 'Selected'},
      it: {group: 'Scegli un modello Ferrari', more: 'Scopri di più', less: 'Mostra meno',
        change: 'Cambia', switchAction: 'Passa a questo modello e mostra i dettagli',
        choose: 'Scegli il modello', chosen: 'Selezionato'}
    };
    const text = words[root.lang.slice(0, 2).toLowerCase()] || words.de;
    const cards = Array.from(group.querySelectorAll('.zm-card'), card => {
      const model = card.dataset.model;
      const button = card.querySelector('.zm-toggle');
      const summary = button.querySelector('.zm-summary');
      const shortName = document.createElement('span');
      shortName.className = 'zm-short';
      shortName.textContent = model === '458' ? '458 Italia' : 'Portofino';
      const switchLabel = document.createElement('span');
      switchLabel.className = 'zm-switch';
      switchLabel.textContent = text.change;
      summary.append(shortName, switchLabel);
      const check = document.createElement('span');
      check.className = 'zm-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = '✓';
      button.append(check);

      const slot = button.querySelector('.zm-pic');
      const picture = original.querySelector('[data-city-car="' + model + '"] .cityCarPhoto');
      const widePhoto = picture.querySelector('source[media="(max-width: 600px)"]');
      // Use the approved wide photograph for cards, retaining the fallback
      // image, alt text and the original source set for the no-script layout.
      const sources = Array.from(picture.querySelectorAll('source[sizes], img[sizes]'));
      const local = Array.from(summary.querySelectorAll('.pd-amount, .pd-terms'), el => el.textContent.trim());
      return {card, button, model, summary, slot, sources, picture, widePhoto, name: summary.querySelector('.zm-name').textContent.trim(),
              starting: summary.querySelector('.zm-price').textContent.trim(), local: local.join(', '),
              hq: summary.querySelector('.pd-hq')?.textContent.trim(), more: button.querySelector('.zm-more'),
              details: card.querySelector('.zm-details')};
    });
    let expanded = null;

    function sizePictures() {
      for (const entry of cards) {
        // During mobile expansion the summary immediately has its final line
        // length. Choose a candidate large enough for the actual zoomed crop.
        const mobileOpen = phone.matches && expanded === entry.model;
        const width = (mobileOpen ? entry.summary : entry.slot).getBoundingClientRect().width;
        const zoom = Number(getComputedStyle(entry.slot).getPropertyValue('--zm-zoom')) || 1;
        const sizes = Math.ceil(width * zoom) + 'px';
        if (width) {
          for (const node of entry.sources) {
            if (node.sizes !== sizes) node.sizes = sizes;
          }
        }
      }
    }

    function render(car) {
      const compare = compact && !phone.matches;
      if (compare) expanded = null;
      else if (expanded) expanded = car;
      group.dataset.presentation = compare ? 'compare' : 'disclosure';
      if (expanded) group.dataset.open = expanded;
      else delete group.dataset.open;
      for (const entry of cards) {
        const chosen = entry.model === car;
        const open = expanded === entry.model;
        const rail = Boolean(expanded) && !open;
        entry.card.toggleAttribute('data-selected', chosen);
        entry.card.toggleAttribute('data-rail', rail);
        entry.button.setAttribute('aria-pressed', String(chosen));
        entry.details.hidden = !compare && !open;
        if (compare) {
          entry.button.removeAttribute('aria-expanded');
          entry.button.removeAttribute('aria-controls');
          entry.more.textContent = chosen ? text.chosen : text.choose;
          entry.button.setAttribute('aria-label', [entry.name, entry.local ? '' : entry.starting, entry.more.textContent].filter(Boolean).join(', '));
        } else {
          entry.button.setAttribute('aria-controls', entry.details.id);
          entry.button.setAttribute('aria-expanded', String(open));
          entry.more.textContent = open ? text.less : (rail && !phone.matches ? text.change : text.more);
          const price = phone.matches || !entry.local ? entry.starting : entry.local;
          const hq = !phone.matches && !expanded ? entry.hq : '';
          entry.button.setAttribute('aria-label', [entry.name, price, hq, rail ? text.switchAction : entry.more.textContent].filter(Boolean).join(', '));
        }
      }
      sizePictures();
    }

    function close() {
      if (!expanded) return;
      expanded = null;
      render(currentCar());
    }

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !expanded) return;
      const current = cards.find(entry => entry.model === expanded);
      const restore = current.card.contains(document.activeElement);
      close();
      if (restore) {
        event.preventDefault();
        current.button.focus({preventScroll: true});
      }
    });
    template.after(group);
    // Finish validating both models before moving either fallback picture.
    for (const entry of cards) {
      if (entry.widePhoto) entry.widePhoto.media = 'all';
      entry.slot.append(entry.picture);
    }
    original.parentElement.setAttribute('data-city-cards-ready', '');
    phone.addEventListener('change', () => { expanded = null; render(currentCar()); });
    window.addEventListener('resize', sizePictures, {passive: true});
    return {
      render,
      closeOutside(target) { if (expanded && !group.contains(target)) close(); },
      toggle(model) {
        expanded = expanded === model ? null : model;
        if (currentCar() === model) render(model);
        else selectCar(model);
      }
    };
  }

  function prepareGallery() {
    const gallery = document.getElementById('ctaGallery');
    const row = gallery?.closest('.pa-row');
    if (!row || gallery.parentElement !== row) return;

    const px = value => Number.parseFloat(value) || 0;
    let frame = 0;

    function fit() {
      frame = 0;
      if (!row.getClientRects().length) return;
      row.setAttribute('data-pa-measure', '');
      const style = getComputedStyle(row);
      // Computed dimensions share CSS-pixel units with the gap, including when zoomed.
      let available = px(style.width);
      if (style.boxSizing === 'border-box') {
        available -= px(style.paddingLeft) + px(style.paddingRight) +
                     px(style.borderLeftWidth) + px(style.borderRightWidth);
      }
      const items = Array.from(row.children).filter(item => item.getClientRects().length);
      let required = Math.max(0, items.length - 1) * px(style.columnGap);
      for (const item of items) {
        const button = getComputedStyle(item);
        required += px(button.width) + px(button.marginLeft) + px(button.marginRight);
        if (button.boxSizing !== 'border-box') {
          required += px(button.paddingLeft) + px(button.paddingRight) +
                      px(button.borderLeftWidth) + px(button.borderRightWidth);
        }
      }
      row.removeAttribute('data-pa-measure');
      const hide = required > available;
      if (hide && document.activeElement === gallery) {
        row.querySelector('#ctaRequest, .pa-primary')?.focus({preventScroll: true});
      }
      gallery.hidden = hide;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(fit);
    }

    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      observer.observe(row);
      for (const link of row.children) observer.observe(link);
    }
    new MutationObserver(schedule).observe(row, {subtree: true, childList: true, characterData: true});
    window.addEventListener('resize', schedule, {passive: true});
    window.addEventListener('pageshow', schedule);
    document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    fit();
    const first = gallery.getAttribute('href');
    const second = gallery.dataset.galleryPortofino;
    return model => {
      const href = model === 'portofino' ? second : first;
      if (href && gallery.getAttribute('href') !== href) gallery.setAttribute('href', href);
    };
  }


  function prepareFilm() {
    const link = document.querySelector('.cityFilm a[data-city-play]');
    if (!link) return;
    const film = link.parentElement;
    const header = document.querySelector('header');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dataPreference = window.matchMedia('(prefers-reduced-data: reduce)');
    const connection = navigator.connection;
    const viewport = window.visualViewport;
    const initialLabel = link.querySelector('.cityFilmCaption').textContent.trim();
    const duration = initialLabel.match(/ · .+$/)?.[0] || '';
    const labels = {
      de: ['458-Film pausieren', '458-Film fortsetzen'],
      en: ['Pause the 458 film', 'Resume the 458 film'],
      it: ['Metti in pausa il filmato della 458', 'Riprendi il filmato della 458']
    };
    const [pauseLabel, resumeLabel] = labels[root.lang.slice(0, 2)] || labels.de;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.setAttribute('data-city-play', '');
    button.setAttribute('aria-label', initialLabel);
    button.replaceChildren(...Array.from(link.childNodes));
    link.replaceWith(button);

    let video;
    let activePage = true;
    let userPaused = false;
    let userStarted = false;
    let blocked = false;
    let starting = false;
    let attempt = 0;
    let scheduled = 0;

    function paint() {
      const playing = Boolean(video && (starting || !video.paused));
      const label = playing ? pauseLabel + duration : film.hasAttribute('data-film-frame') ? resumeLabel + duration : initialLabel;
      film.toggleAttribute('data-film-playing', playing);
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    }

    function pause() {
      if (video && (starting || !video.paused)) {
        attempt++;
        starting = false;
        video.pause();
        paint();
      }
    }

    function discard() {
      if (!video) return;
      pause();
      const old = video;
      video = null;
      old.remove();
      old.removeAttribute('src');
      old.load();
      film.removeAttribute('data-film-frame');
      paint();
    }

    function start() {
      if (starting || (video && !video.paused)) return;
      if (!video) {
        const media = document.createElement('video');
        media.className = 'cityFilmVideo';
        media.defaultMuted = true;
        media.muted = true;
        media.loop = true;
        media.playsInline = true;
        media.preload = 'none';
        // The button supplies the accessible play/pause action. The original
        // link remains the no-script and unsupported-media fallback.
        media.setAttribute('aria-hidden', 'true');
        media.addEventListener('playing', () => {
          if (video !== media) return;
          film.setAttribute('data-film-frame', '');
          paint();
        });
        media.addEventListener('pause', paint);
        media.addEventListener('error', () => {
          if (video !== media) return;
          const hadFocus = document.activeElement === button;
          discard();
          link.replaceChildren(...Array.from(button.childNodes));
          button.replaceWith(link);
          if (hadFocus) link.focus({preventScroll: true});
        });
        video = media;
        film.prepend(media);
        media.src = link.href;
      }
      const ticket = ++attempt;
      starting = true;
      paint();
      video.play().then(() => {
        if (ticket !== attempt) return;
        starting = false;
        paint();
      }).catch(() => {
        if (ticket !== attempt) return;
        starting = false;
        blocked = true;
        userStarted = false;
        paint();
      });
    }

    function sync(manual = false) {
      if (!button.isConnected) return;
      if (compact) {
        discard();
        film.removeAttribute('data-film-visible');
        return;
      }
      if (!activePage || document.hidden) {
        pause();
        return;
      }
      const rect = film.getBoundingClientRect();
      const x = viewport?.offsetLeft || 0;
      const y = viewport?.offsetTop || 0;
      const right = x + (viewport?.width || root.clientWidth);
      const bottom = y + (viewport?.height || root.clientHeight);
      const heading = header?.getBoundingClientRect();
      const top = heading && heading.top <= y + 1 ? Math.max(y, heading.bottom) : y;
      const width = Math.min(rect.right, right) - Math.max(rect.left, x);
      const height = Math.min(rect.bottom, bottom) - Math.max(rect.top, top);
      if (width <= 0 || height <= 0 || rect.height <= 0 || rect.width <= 0) {
        pause();
        return;
      }
      film.setAttribute('data-film-visible', '');
      const verySlow = connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g' ||
                      (Number.isFinite(connection?.downlink) && connection.downlink <= 0.5);
      const restricted = motion.matches || dataPreference.matches || connection?.saveData || verySlow;
      if (userPaused || (!manual && !userStarted && (restricted || blocked))) {
        pause();
        return;
      }
      // On short landscape screens the frame cannot fit. Start once it fills
      // the usable viewport. A running film continues until it leaves view.
      const fits = height + 1 >= Math.min(rect.height, bottom - top) &&
                   width + 1 >= Math.min(rect.width, right - x);
      if (manual || desktop.matches || fits) start();
    }

    function schedule() {
      if (scheduled) return;
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        sync();
      });
    }

    button.addEventListener('click', () => {
      if (video && (starting || !video.paused)) {
        userPaused = true;
        pause();
      } else {
        userPaused = false;
        userStarted = true;
        blocked = false;
        sync(true);
      }
    });
    const preferenceChanged = () => { userStarted = false; sync(); };
    motion.addEventListener('change', preferenceChanged);
    dataPreference.addEventListener('change', preferenceChanged);
    connection?.addEventListener?.('change', preferenceChanged);
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});
    viewport?.addEventListener('resize', schedule, {passive: true});
    viewport?.addEventListener('scroll', schedule, {passive: true});
    document.addEventListener('visibilitychange', () => sync());
    window.addEventListener('pagehide', () => { activePage = false; pause(); });
    window.addEventListener('pageshow', () => { activePage = true; schedule(); });
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      observer.observe(film.closest('.cityScene'));
      if (header) observer.observe(header);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(schedule, {threshold: [0, 1]}).observe(film);
    }
    schedule();
    return schedule;
  }

  function positionChoices() {
    const film = document.querySelector('.cityFilm');
    const choices = document.querySelector('.cityChoices');
    if (!film || !choices) return;
    // Match keyboard and reading order to the layout without reparenting media.
    const focused = choices.contains(document.activeElement) ? document.activeElement : null;
    if (desktop.matches && film.nextElementSibling !== choices) film.after(choices);
    if (!desktop.matches && film.previousElementSibling !== choices) film.before(choices);
    if (focused && document.activeElement !== focused && focused.getClientRects().length) {
      focused.focus({preventScroll: true});
    }
  }

  document.addEventListener('click', event => {
    cityCards?.closeOutside(event.target);
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const control = event.target.closest?.('[data-city-car], header [data-car-choice], header a[data-lang]');
    if (!control) return;
    if (control.matches('.zm-toggle')) {
      event.preventDefault();
      cityCards?.toggle(control.dataset.cityCar);
    } else if (control.hasAttribute('data-city-car') || control.hasAttribute('data-car-choice')) {
      event.preventDefault();
      selectCar(control.dataset.cityCar || control.dataset.carChoice);
    } else if (control.hasAttribute('data-lang')) {
      // Desktop and mobile language controls normally call setLang(), which
      // rebuilds the target from hreflang and the current (clean) fragment.
      event.preventDefault();
      event.stopPropagation();
      try { localStorage.setItem('lo_lang', control.dataset.lang); } catch (_) {}
      const url = new URL(control.href);
      url.hash = languageHash();
      if (url.pathname === path) return;
      location.assign(window.__LO__?.withAttributionParams(url.href) || url.href);
    }
  }, true);

  document.addEventListener('change', event => {
    if (event.target.matches('[data-region-selector]')) selectCar(event.target.value);
  }, true);

  function onHistory() {
    restoreEntry();
    renderSelection();
  }

  window.addEventListener('popstate', onHistory);
  window.addEventListener('hashchange', onHistory);
  window.addEventListener('pageshow', onHistory);
  desktop.addEventListener('change', positionChoices);
  document.addEventListener('lo:modelchange', renderSelection);
  document.addEventListener('DOMContentLoaded', () => {
    try {
      cityCards = prepareCityCards();
      updateGallery = prepareGallery();
      renderSelection();
    } finally {
      root.removeAttribute('data-city-cards-pending');
    }
    positionChoices();
    syncFilm = prepareFilm();
    const carMenu = document.querySelector('header .carSelect');
    if (carMenu) {
      // The shared header can repaint model hrefs after a regional model event.
      new MutationObserver(decorateCarChoices).observe(carMenu, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['href']
      });
    }
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenu) {
      // The shared header rebuilds this menu when it crosses a breakpoint.
      new MutationObserver(decorateLanguageLinks).observe(mobileMenu, {childList: true, subtree: true});
    }
  }, {once: true});
  // Keep the original aspect-ratio boxes in place while the controller selects
  // the rendition and source size. Only enable this once cleanup is registered.
  root.setAttribute('data-city-cards-pending', '');
})();
