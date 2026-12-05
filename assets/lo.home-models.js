// A model link selects the car. Only its disclosure in the film caption opens its description.
(() => {
  const video = document.getElementById('showcaseVideo');
  const buttons = document.querySelectorAll('#showcase .modelChoices [data-pick]');
  if (!video || !buttons.length) return;

  let openModel = null;
  function paint() {
    const model = window.LOFleet.current();
    if (openModel !== model) openModel = null;
    for (const button of buttons) {
      const selected = button.dataset.pick === model;
      const open = selected && model === openModel;
      button.dataset.selected = String(selected);
      button.setAttribute('aria-expanded', String(open));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    }
  }

  function close() {
    if (!openModel) return;
    openModel = null;
    paint();
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const next = button.dataset.pick === openModel ? null : button.dataset.pick;
      window.LOFleet.selectModel(button.dataset.pick, '');
      openModel = next;
      paint();
    });
  }
  document.addEventListener('lo:modelchange', paint);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  window.addEventListener('pagehide', close);
  window.addEventListener('pageshow', event => { if (event.persisted) close(); });
  window.matchMedia('(max-width: 760px)').addEventListener('change', close);

  // Once the last visible part of the film passes behind the sticky header,
  // close the description independently of playback and without moving focus.
  const header = document.querySelector('body > header');
  function closeIfOutOfView() {
    if (!openModel) return;
    const film = video.getBoundingClientRect();
    const visibleTop = Math.max(0, header?.getBoundingClientRect().bottom || 0);
    if (film.bottom <= visibleTop || film.top >= window.innerHeight ||
        film.right <= 0 || film.left >= window.innerWidth) close();
  }
  window.addEventListener('scroll', closeIfOutOfView, {passive: true});
  window.addEventListener('resize', closeIfOutOfView);
  if (header && 'ResizeObserver' in window) new ResizeObserver(closeIfOutOfView).observe(header);
  paint();
})();

// Move the continuation before its toggle so the expanded description reads as one paragraph.
for (const details of document.querySelectorAll('#top .offerStory > .offerDisclosure')) {
  const story = details.parentElement;
  const paragraph = story.querySelector('p');
  const continuation = details.querySelector('.offerContinuation');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'offerRead';
  toggle.setAttribute('aria-controls', continuation.id);
  toggle.append(...details.querySelector('summary').childNodes);

  function setExpanded(expanded) {
    continuation.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
  }
  setExpanded(details.open);
  toggle.addEventListener('click', () => setExpanded(continuation.hidden));
  paragraph.className = 'offerStory';
  paragraph.append(' ', continuation, ' ', toggle);
  story.replaceWith(paragraph);
}

// Each model card has one native selection button and two independent destination links.
(() => {
  const fleet = window.LOFleet;
  const group = document.querySelector('#top .offerCars');
  if (!fleet || !group) return;

  const cards = Array.from(group.querySelectorAll('[data-offer-model]'), card => ({
    card,
    button: card.querySelector('.offerSelect'),
    model: card.dataset.offerModel
  }));

  function paintSelection() {
    const model = fleet.current();
    for (const entry of cards) {
      const selected = entry.model === model;
      entry.card.toggleAttribute('data-selected', selected);
      entry.button.setAttribute('aria-pressed', String(selected));
    }
  }

  for (const {card, button, model} of cards) {
    card.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const control = event.target.closest('a, button, .offerDisclosure');
      if (control !== button) {
        if (control) return;
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && selection.containsNode(card, true)) return;
        button.focus({preventScroll: true});
      }
      fleet.selectModel(model);
    });
    button.hidden = false;
  }
  paintSelection();
  document.addEventListener('lo:modelchange', paintSelection);
})();
