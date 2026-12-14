function journalPublicationDate(article, lang) {
  return article.publicationDates?.[lang] || article.date || "";
}

function initJournalListing(lang) {
  const saved = history.state?.journalListing;
  const returning = saved?.url === location.href;
  if (returning) {
    STATE.q = saved.query;
    STATE.cat = saved.category;
    STATE.visible = Math.max(JOURNAL_PAGE_SIZE, saved.visible);
  }

  initControls(lang);
  renderArticles(lang);

  // Preserve everything already revealed. Fill an incomplete new row
  // without replacing focused cards, refetching images or resetting filters.
  JOURNAL_WIDE.addEventListener("change", ({matches}) => {
    JOURNAL_PAGE_SIZE = matches ? 9 : 8;
    const columns = matches ? 3 : 2;
    const remainder = STATE.visible % columns;
    if (remainder && STATE.visible < STATE.filteredCount) {
      revealNextArticleBatch(lang, columns - remainder);
    }
  });

  function rememberPosition() {
    const journalListing = {
      url: location.href,
      query: STATE.q,
      category: STATE.cat,
      visible: STATE.visible,
      scrollY: window.scrollY
    };
    history.replaceState({ ...history.state, journalListing }, "");
  }

  document.addEventListener("click", event => {
    if (event.target.closest("a[href]")) rememberPosition();
  }, true);
  window.addEventListener("pagehide", rememberPosition);

  if (returning) {
    window.addEventListener("pageshow", event => {
      if (!event.persisted) window.scrollTo({ top: saved.scrollY, behavior: "instant" });
    }, { once: true });
  }
}
