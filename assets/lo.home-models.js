// The URL selects the car. Opening or closing its description is local to the film panel.
(() => {
  const buttons = document.querySelectorAll('[data-pick]');
  let expanded = /^#(458|portofino)$/.test(location.hash);
  function paint() {
    const model = window.LOFleet.current();
    for (const button of buttons) {
      const selected = button.dataset.pick === model;
      button.dataset.selected = String(selected);
      button.setAttribute('aria-expanded', String(selected && expanded));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !(selected && expanded);
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      expanded = button.dataset.pick !== window.LOFleet.current() || !expanded;
      window.LOFleet.selectModel(button.dataset.pick, '');
      paint();
    });
  }
  document.addEventListener('lo:modelchange', paint);
  paint();
})();
