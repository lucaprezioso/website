/* Fit the editorial rail to the available space below the real masthead.
   CSS handles the narrow, end-of-article layout, including without scripts. */
(() => {
  const article = document.getElementById('main-content');
  const rail = article?.querySelector('[data-editorial-rail]');
  if (!rail) return;

  const masthead = document.querySelector('body > header');
  const wide = window.matchMedia('(min-width:54rem)');
  // Remove story four, then three, then chronology with the index, and
  // finally the model pair. The first two stories have the highest priority.
  const stages = ['four', 'three', 'two', 'models', 'topics'];
  let frame = 0;

  function measure() {
    frame = 0;
    const active = document.activeElement;
    const hadFocus = rail.contains(active);
    if (wide.matches) {
      const top = Math.ceil(masthead?.getBoundingClientRect().height || 0) + 20;
      const viewHeight = Math.min(document.documentElement.clientHeight,
        window.visualViewport?.height ?? document.documentElement.clientHeight);
      const available = viewHeight - top - 16;
      article.style.setProperty('--ed-sticky-top', top + 'px');

      // Measure the actual localized links and summaries after wrapping.
      // Start at full size each time so a growing viewport restores links.
      let fits = false;
      for (const stage of stages) {
        article.dataset.journalRail = stage;
        const height = rail.getBoundingClientRect().height;
        if (height > 0 && height <= available) {
          fits = true;
          break;
        }
      }
      rail.toggleAttribute('data-can-stick', fits);
      if (!fits) article.dataset.journalRail = 'off';
    } else {
      delete article.dataset.journalRail;
      article.style.removeProperty('--ed-sticky-top');
      rail.removeAttribute('data-can-stick');
    }

    if (hadFocus && !active.getClientRects().length) {
      // A focused recommendation can disappear on resize. Keep focus on a
      // visible link, preferring the same destination in the end navigation.
      const equivalent = Array.from(article.querySelectorAll('.ed-article-nav a'))
        .find(link => link.href === active.href && link.getClientRects().length);
      const firstStory = rail.querySelector('.ed-rec-link');
      const target = equivalent || (firstStory?.getClientRects().length ? firstStory : article);
      if (target === article && !article.hasAttribute('tabindex')) article.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(measure);
  }

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(queue);
    observer.observe(rail);
    if (masthead) observer.observe(masthead);
  }
  window.addEventListener('resize', queue);
  window.addEventListener('pageshow', queue);
  window.visualViewport?.addEventListener('resize', queue);
  wide.addEventListener('change', queue);
  document.fonts?.addEventListener('loadingdone', queue);
  measure();
})();

/* On small screens, keep both photographs in view and open one model's
   details below the pair. With scripts disabled every model link is visible. */
(() => {
  const garage = document.querySelector('.ed-garage');
  if (!garage) return;
  const controls = Array.from(garage.querySelectorAll('.ed-car-toggle'));

  function select(active) {
    for (const button of controls) {
      const open = button === active;
      button.setAttribute('aria-expanded', String(open));
      button.querySelector('span').textContent =
        open ? button.dataset.closeLabel : button.dataset.openLabel;
      button.closest('.ed-car').classList.toggle('is-open', open);
    }
  }

  garage.setAttribute('data-car-controls', '');
  for (const button of controls) {
    button.addEventListener('click', () => {
      select(button.getAttribute('aria-expanded') === 'true' ? null : button);
    });
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => {
      const open = controls.find(button => button.getAttribute('aria-expanded') === 'true');
      if (open && !open.getClientRects().length) select(null);
    });
    observer.observe(garage);
  }
})();

/* Direct references and citation anchors reveal their source disclosure
   before scrolling, including following the same citation twice. */
(() => {
  if (!document.querySelector('details.ed-source-disclosure')) return;

  function reveal(hash) {
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); }
    catch { return; }
    const target = document.getElementById(id);
    const disclosure = target?.closest('details.ed-source-disclosure');
    if (disclosure && !disclosure.open) {
      disclosure.open = true;
      return target;
    }
  }

  function followHash() {
    const target = reveal(location.hash);
    if (target) target.scrollIntoView({block:'start'});
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href^="#"]');
    if (link) reveal(link.hash);
  });
  window.addEventListener('hashchange', followHash);
  followHash();
})();

/* In the mobile reading layout, offer a shortcut when the reader turns back. */
(() => {
  const title = document.querySelector('#main-content h1');
  if (!title) return;

  const mobile = matchMedia('(width < 54rem)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('body > header');
  const labels = {
    de: ['Zum Artikelanfang', 'Zum Artikelanfang'],
    en: ['Back to top', 'Back to top of article'],
    it: ['Torna all’inizio', 'Torna all’inizio dell’articolo']
  };
  const [text, name] = labels[document.documentElement.lang.split('-')[0]] || labels.en;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ed-back-to-top';
  button.setAttribute('aria-label', name);
  button.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 10.5 12 3.5 19 10.5M12 4.5v16"/></svg>';
  button.append(text);

  let last = 0;
  let travel = 0;
  let returning = false;
  let frame = 0;

  function position() {
    // Ignore iOS rubber-banding at either end of the document.
    const root = document.scrollingElement;
    return Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
  }

  function reset() {
    button.hidden = true;
    last = position();
    travel = 0;
    returning = false;
  }

  function update() {
    frame = 0;
    const y = position();
    const delta = y - last;
    last = y;
    if (y < window.innerHeight) {
      reset();
      return;
    }
    if (returning || !delta) return;
    if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
    travel += delta;
    if (travel <= -24) button.hidden = false;
    if (travel >= 18) button.hidden = true;
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function interrupt() {
    if (returning) reset();
  }

  button.addEventListener('click', () => {
    const top = window.scrollY + title.getBoundingClientRect().top;
    const inset = Math.max(0, header?.getBoundingClientRect().bottom || 0) + 12;
    if (!title.hasAttribute('tabindex')) title.tabIndex = -1;
    title.focus({preventScroll:true});
    button.hidden = true;
    returning = true;
    window.scrollTo({top:Math.max(0, top - inset), behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  });

  function setLayout() {
    if (mobile.matches) {
      reset();
      document.body.append(button);
      window.addEventListener('scroll', queue, {passive:true});
      window.addEventListener('resize', queue);
      window.addEventListener('pageshow', reset);
      for (const event of ['wheel','touchstart','pointerdown','keydown']) {
        window.addEventListener(event, interrupt, {passive:true});
      }
    } else {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      window.removeEventListener('pageshow', reset);
      for (const event of ['wheel','touchstart','pointerdown','keydown']) {
        window.removeEventListener(event, interrupt);
      }
      cancelAnimationFrame(frame);
      frame = 0;
      button.remove();
    }
  }
  mobile.addEventListener('change', setLayout);
  setLayout();
})();

/* A third column for wide reading layouts. Prefer the editor's link titles.
   Give stories without an index shareable anchors even on narrow screens. */
(() => {
  const page = document.getElementById('main-content');
  const sheet = page?.querySelector('.jr-spread, .ed-edition-body, .f8Spread');
  const reading = sheet?.querySelector('.jr-reading, .ed-reading, .f8Reading');
  if (!reading || sheet.querySelector('.jr-outline')) return;

  const inline = Array.from(reading.querySelectorAll('details:not(.ed-source-disclosure), nav, .toc'))
    .find(block => block.querySelectorAll('a[href^="#"]').length > 1);
  const sections = [];
  if (inline) {
    for (const link of inline.querySelectorAll('a[href^="#"]')) {
      let id;
      try { id = decodeURIComponent(link.hash.slice(1)); }
      catch { return; }
      const target = document.getElementById(id);
      if (!target || inline.contains(target)) return;
      // Numbered Signature links keep the sequence badge outside the label.
      const text = link.querySelector(':scope > strong:has(+ span)') || link;
      sections.push({target, label:text.textContent.trim()});
    }
  } else {
    for (const target of reading.querySelectorAll('h2')) {
      if (target.closest('nav, aside, details, dialog, [hidden], .phCta, .vaCtaPanel, .ow-cta, .f12Cta')) continue;
      const label = target.textContent.trim().replace(/\s+/g,' ');
      if (!label) continue;
      if (!target.id) {
        const stem = 'jr-' + label.toLowerCase().normalize('NFD')
          .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
        let id = stem, suffix = 1;
        while (document.getElementById(id)) id = stem + '-' + (++suffix);
        target.id = id;
      }
      sections.push({target, label});
    }
  }
  if (sections.length < 2) return;

  const lang = document.documentElement.lang.split('-')[0];
  const title = {de:'In diesem Artikel', it:'In questo articolo'}[lang] || 'In this article';
  // Bound sticky positioning to the same reading rows as the recommendations.
  const track = document.createElement('div');
  track.className = 'jr-outline-track';
  const nav = document.createElement('nav');
  nav.className = 'jr-outline';
  track.append(nav);
  nav.setAttribute('aria-label', title);
  const heading = document.createElement('div');
  heading.textContent = title;
  const list = document.createElement('ol');
  nav.append(heading, list);
  for (const item of sections) {
    item.target.classList.add('jr-anchor');
    const li = document.createElement('li');
    item.link = document.createElement('a');
    item.link.href = '#' + encodeURIComponent(item.target.id);
    item.link.textContent = item.label;
    li.append(item.link);
    list.append(li);
  }

  const wide = matchMedia('screen and (min-width:85rem)');
  let frame = 0;
  let current;
  function update() {
    frame = 0;
    // The list starts to leave before the last section. Use the anchor
    // offset below the header as the reading line throughout the article.
    const start = (parseFloat(getComputedStyle(sections[0].target).scrollMarginTop) || 0) + 45;
    let active;
    for (const item of sections) {
      if (item.target.getBoundingClientRect().top <= start) active = item;
    }
    if (active === current) return;
    current?.link.removeAttribute('aria-current');
    current = active;
    if (!current) return;
    current.link.setAttribute('aria-current','location');
    // Keep the current entry in long outlines in view, unless the reader
    // is exploring a different link. Never scroll the page on their behalf.
    if (nav.scrollHeight <= nav.clientHeight || nav.matches(':hover, :focus-within')) return;
    const item = current.link.getBoundingClientRect(), bounds = nav.getBoundingClientRect();
    if (item.bottom > bounds.bottom) nav.scrollTop += item.bottom - bounds.bottom;
    else if (item.top < bounds.top) nav.scrollTop -= bounds.top - item.top;
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function layout() {
    if (wide.matches) {
      const hadFocus = inline?.contains(document.activeElement);
      sheet.prepend(track);
      inline?.classList.add('jr-index-in-rail');
      if (hadFocus) sections[0].link.focus({preventScroll:true});
      window.addEventListener('scroll', queue, {passive:true});
      window.addEventListener('resize', queue);
      queue();
    } else {
      if (nav.contains(document.activeElement)) page.focus({preventScroll:true});
      track.remove();
      inline?.classList.remove('jr-index-in-rail');
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  wide.addEventListener('change', layout);
  layout();
})();
