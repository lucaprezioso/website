(() => {
  const header = document.querySelector('.loReviewsHeader');
  const grid = document.querySelector('.loReviewsGrid');
  if (!header || !grid || grid.children.length < 2) return;
  const labels = {de: ['Vorherige Bewertung', 'Nächste Bewertung'], en: ['Previous review', 'Next review'], it: ['Recensione precedente', 'Recensione successiva']};
  const controls = document.createElement('div');
  controls.className = 'reviewPaging';
  const buttons = [-1, 1].map((direction, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = direction < 0 ? '←' : '→';
    button.setAttribute('aria-label', labels[document.documentElement.lang.slice(0, 2)][index]);
    button.addEventListener('click', () => {
      const step = grid.children[1].offsetLeft - grid.children[0].offsetLeft;
      grid.scrollBy({left: direction * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
    controls.append(button);
    return button;
  });
  header.append(controls);
  function sync() {
    buttons[0].disabled = grid.scrollLeft <= 1;
    buttons[1].disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 1;
  }
  grid.addEventListener('scroll', sync, {passive: true});
  new ResizeObserver(sync).observe(grid);
  sync();
})();
