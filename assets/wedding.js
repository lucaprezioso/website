// LOFleet and the home cards own the selection. Preserve it on wedding-only
// fragments, which are outside the shared pricing and enquiry route map.
(() => {
  const fleet = window.LOFleet;
  if (!fleet) return;

  const anchors = Array.from(document.querySelectorAll('a[href^="#"]'), link => ({
    link, section: link.hash.slice(1)
  }));
  const selfLinks = Array.from(document.querySelectorAll('.relatedLinks a'))
    .filter(link => link.pathname === location.pathname);

  function sync() {
    const portofino = fleet.current() === 'portofino';
    for (const {link, section} of anchors) {
      link.hash = (portofino ? 'portofino/' : '') + section;
    }
    for (const link of selfLinks) link.hash = portofino ? 'portofino' : '';
  }

  // Repeating a compound fragment won't trigger a second hashchange.
  for (const {link, section} of anchors) {
    if (section !== 'wedding-models') continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (link.hash === location.hash) document.getElementById(section).scrollIntoView();
    });
  }
  document.addEventListener('lo:modelchange', sync);
  sync();
})();
