// Match keyboard and screen-reader order to the CSS layout. Only move the
// offers so crossing a breakpoint keeps the video element and its play state.
const composition = document.querySelector('.paid-location .drive-composition, .drive-cinematic');
if (composition) {
  const offersFirst = matchMedia('(width < 980px)');
  const offers = composition.querySelector('.drive-offers');
  const film = composition.querySelector('.drive-film');
  function alignReadingOrder() {
    if ((composition.firstElementChild === offers) === offersFirst.matches) return;
    const focused = document.activeElement;
    const restoreFocus = offers.contains(focused);
    if (offersFirst.matches) film.before(offers);
    else film.after(offers);
    if (restoreFocus) focused.focus({preventScroll: true});
  }
  alignReadingOrder();
  offersFirst.addEventListener('change', alignReadingOrder);
}

// The poster link works on its own. Download a preview only after the page has
// loaded and the film is visible on a desktop with a known suitable connection.
function enhanceDriveFilm(poster) {
  const stage = poster.parentElement;
  const desktop = matchMedia('(min-width:980px) and (hover:hover) and (pointer:fine)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const lessData = matchMedia('(prefers-reduced-data:reduce)');
  const connection = navigator.connection;
  const words = {
    de: ['Pause', 'Weiter abspielen', 'Noch einmal', 'Ganzer Film · 0:23'],
    en: ['Pause', 'Resume film', 'Replay', 'Full film · 0:23'],
    it: ['Pausa', 'Riprendi', 'Rivedi', 'Film completo · 0:23']
  }[document.documentElement.lang.slice(0, 2)];
  const panel = document.createElement('div');
  panel.className = 'drive-film-playing';
  panel.hidden = true;
  const label = document.createElement('span');
  label.className = 'drive-film-label';
  label.textContent = 'Ferrari 458 Italia';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'drive-film-toggle';
  const full = document.createElement('button');
  full.type = 'button';
  full.className = 'drive-film-full';
  full.textContent = words[3];
  panel.append(label, toggle, full);
  stage.append(panel);

  let video;
  let preview = false;
  let pausedByVisitor = false;
  let suppressAuto = false;
  let inView = false;
  let ready = document.readyState === 'complete';

  function eligible() {
    return desktop.matches && !reduced.matches && !lessData.matches &&
      connection?.downlink >= 5 && !connection.saveData &&
      !['slow-2g','2g','3g'].includes(connection.effectiveType) &&
      window.LOFleet?.current() === '458';
  }
  function updateControl() {
    if (!video) return;
    toggle.textContent = video.ended ? words[2] : video.paused ? words[1] : words[0];
  }
  function restorePoster() {
    const old = video;
    video = null;
    if (old) {
      old.pause();
      old.removeAttribute('src');
      old.load();
      old.remove();
    }
    const hadFocus = panel.contains(document.activeElement);
    panel.hidden = true;
    poster.hidden = false;
    if (hadFocus) poster.focus({preventScroll: true});
  }
  function play() {
    const current = video;
    if (!current) return;
    current.play().catch(error => {
      if (current !== video || error.name === 'AbortError') return;
      suppressAuto = true;
      restorePoster();
    });
  }
  function start(isPreview) {
    if (video) restorePoster();
    preview = isPreview;
    pausedByVisitor = false;
    const current = document.createElement('video');
    video = current;
    current.width = 1280;
    current.height = 720;
    current.muted = true;
    current.playsInline = true;
    current.loop = preview;
    current.controls = !preview;
    if (!preview) current.tabIndex = 0;
    current.preload = 'none';
    current.poster = poster.querySelector('img').currentSrc;
    current.setAttribute('aria-label', poster.dataset.description);
    current.addEventListener('playing', () => {
      if (current !== video) return;
      const moveFocus = document.activeElement === poster;
      poster.hidden = true;
      panel.hidden = false;
      full.hidden = !preview;
      toggle.hidden = !preview;
      updateControl();
      if (moveFocus) (preview ? toggle : current).focus({preventScroll: true});
    });
    current.addEventListener('pause', updateControl);
    current.addEventListener('ended', updateControl);
    current.addEventListener('error', () => {
      if (current !== video) return;
      suppressAuto = true;
      restorePoster();
      // An unsupported full-length film still has a normal browser download/link.
      if (!isPreview) delete poster.dataset.driveFilm;
    });
    stage.prepend(current);
    current.src = isPreview ? '/media/458-home-horizontal-cut-540p.mp4' : poster.href;
    play();
  }
  function sync() {
    if (preview && video && !eligible()) { restorePoster(); return; }
    if (document.hidden || !inView) {
      if (video && !video.paused) {
        if (!preview) pausedByVisitor = true;
        video.pause();
      }
      return;
    }
    if (!ready || !eligible() || suppressAuto || pausedByVisitor || document.activeElement === poster) return;
    if (!video) start(true);
    else if (preview && video.paused) play();
  }

  poster.addEventListener('click', event => {
    if (!poster.hasAttribute('data-drive-film') || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    suppressAuto = true;
    start(false);
  });
  full.addEventListener('click', () => {
    suppressAuto = true;
    start(false);
  });
  toggle.addEventListener('click', () => {
    if (!video) return;
    pausedByVisitor = !video.paused;
    if (pausedByVisitor) {
      suppressAuto = true;
      video.pause();
    } else {
      if (video.ended) video.currentTime = 0;
      if (preview) suppressAuto = false;
      play();
    }
    updateControl();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].intersectionRatio >= 0.5;
      sync();
    }, {threshold: [0, 0.5]}).observe(stage);
  }
  window.addEventListener('load', () => { ready = true; sync(); }, {once: true});
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('lo:modelchange', sync);
  [desktop, reduced, lessData, connection].forEach(signal => signal?.addEventListener?.('change', sync));
}

const filmPoster = document.querySelector('a[data-drive-film]');
if (filmPoster) enhanceDriveFilm(filmPoster);
