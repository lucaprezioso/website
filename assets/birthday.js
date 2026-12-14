// Keep the real Kyburg account with the 458. The Portofino has its own invitation,
// photos and suggested outing. Inactive variants stay outside the rendered page.
(() => {
  const page = document.querySelector('.birthdayPage');
  const fleet = window.LOFleet;
  if (!page || !fleet) return;

  const alternate = page.querySelector('.birthdayAlternative');
  const toPortofino = alternate.textContent;
  const variants = [...page.querySelectorAll('template[data-birthday-portofino]')].map(template => ({
    active: template.previousElementSibling,
    template
  }));

  let displayed = '458';
  function render() {
    const model = fleet.current();
    if (displayed !== model) {
      // Move nodes rather than duplicating links, focus targets or image requests.
      for (const pair of variants) {
        const next = pair.template.content.firstElementChild;
        pair.active.replaceWith(next);
        pair.template.content.append(pair.active);
        pair.active = next;
      }
      displayed = model;
    }
    const isPortofino = model === 'portofino';
    alternate.hash = isPortofino ? '458' : 'portofino';
    alternate.textContent = isPortofino ? alternate.dataset.coupe : toPortofino;
  }

  // Without scripting the link still opens the other car’s rental page.
  alternate.href = location.pathname + location.search;
  document.addEventListener('lo:modelchange', render);
  render();
  page.querySelector('.birthdayInvite img').loading = 'eager';
})();
