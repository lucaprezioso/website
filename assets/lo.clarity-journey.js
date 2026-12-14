// Optional page-local diagnostics for the existing GTM installation. No field
// contents, URLs, external IDs or history of events from before the grant.
const allowed = () => window.__LO_CONSENT__?.clarityAllowed?.() === true;
const sent = new Set();
function record(name) {
  if (!allowed() || typeof window.clarity !== "function" || sent.has(name)) return;
  window.clarity("event", name);
  sent.add(name);
}

// One observer per document, with a public condition for each group of labels.
// Grouping price and mileage prevents a partially visible card being called read.
function exposureTracker() {
  if (!("IntersectionObserver" in window)) return () => {};
  let groups = [];
  function visible(el) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) return false;
    return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }
  function check() {
    const active = !document.hidden && allowed();
    for (const group of groups) {
      if (!active || sent.has(group.name) || !group.parts.every(visible)) {
        clearTimeout(group.timer);
        group.timer = null;
      } else if (!group.timer) {
        group.timer = setTimeout(() => {
          group.timer = null;
          if (!document.hidden && group.parts.every(visible)) record(group.name);
        }, 1000);
      }
    }
    groups = groups.filter(g => !sent.has(g.name));
    if (!groups.length) observer.disconnect();
  }
  const observer = new IntersectionObserver(check, {threshold: [0, 0.99, 1]});
  const overlay = new MutationObserver(check);
  document.querySelectorAll("#loConsentBanner, #loConsentModal").forEach(el =>
    overlay.observe(el, {attributes: true, attributeFilter: ["aria-hidden", "hidden"]}));
  document.addEventListener("visibilitychange", check);
  return configure => {
    observer.disconnect();
    groups.forEach(g => clearTimeout(g.timer));
    groups = [];
    configure((name, ...parts) => {
      if (sent.has(name) || parts.some(el => !el)) return;
      groups.push({name, parts, timer: null});
      parts.forEach(el => observer.observe(el));
    });
  };
}

const dedicatedModels = {
  "/ferrari-mieten-zuerich": "458", "/en/ferrari-rental-zurich": "458", "/it/noleggio-ferrari-zurigo": "458",
  "/ferrari-portofino-mieten-zuerich": "portofino", "/en/ferrari-portofino-rental-zurich": "portofino",
  "/it/noleggio-ferrari-portofino-zurigo": "portofino"
};

function watchTerms(planningModel, form, formKind, dedicated) {
  if (!form && !document.querySelector("[data-paid-model], [data-pg-model], [data-rate-card], #ratesCard, #wedding-packages, .seoMain section > ul")) return;
  const reset = exposureTracker();
  function refresh() {
    reset(add => {
      const model = dedicated || planningModel();
      function offer(car, ...parts) {
        if (car === "458" || car === "portofino") add("offer_terms_" + car + "_visible", ...parts);
      }
      for (const car of ["458", "portofino"]) {
        const card = document.querySelector('[data-paid-model="' + car + '"], [data-pg-model="' + car + '"]');
        if (card) offer(car, card.querySelector(".paid-price, .wd-price, .pg-choice-copy b"),
          card.querySelector(".paid-terms, .wd-terms, .pg-choice-copy small"));
      }
      document.querySelectorAll(".pricingCard[data-pkgid]").forEach(card =>
        offer(model, card.querySelector(".pricingPrice"), card.querySelector(".pricingKm")));
      document.querySelectorAll("[data-rate-card], [data-catalogue-id]").forEach(card =>
        offer(model, card.querySelector("[data-rate-price]"), card.querySelector("[data-rate-km-label], [data-rate-name]")));
      document.querySelectorAll("#pkgBody tr").forEach(row =>
        offer(model, row.querySelector(".rateRequest .price"), row.cells[2]));
      document.querySelectorAll("#pkgMobileBody .rateRequest").forEach(a =>
        offer(model, a.querySelector(".price"), a.querySelector(".mobileRateMileage")));
      document.querySelectorAll(".vg-card [data-gift-package]").forEach(a => {
        if (a.dataset.giftPackage === "AMOUNT") return;
        const price = a.closest(".vg-card").querySelector(".vg-price");
        offer(model, price, price?.previousElementSibling);
      });
      // Each wedding quote has its model printed immediately before the amount.
      document.querySelectorAll("#wedding-packages .seoCard p strong").forEach(el => {
        const prefix = el.previousSibling?.textContent.trim() || "";
        if (/^(Ferrari )?458 Italia\b/.test(prefix)) offer("458", el);
        if (/^(Ferrari )?Portofino\b/.test(prefix)) offer("portofino", el);
      });
      if (dedicated === "portofino") {
        document.querySelectorAll(".seoMain section > ul > li").forEach(li => {
          if (li.querySelector("strong") && /\bCHF\b/.test(li.textContent) && /\bkm\b/i.test(li.textContent)) offer("portofino", li);
        });
      }
      document.querySelectorAll("#wedding-duration h2, #wedding-packages h2, #gift-options h2, #pricing h2, #ratesPreviewTitle, #pkgTitle")
        .forEach(h => add("packages_reached", h));
      if (form) add(formKind() + "_form_reached", form.querySelector("#carId"));
    });
  }
  // Home and tariff pages replace rate nodes. Observe the small hosts only.
  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; refresh(); });
  }
  const cards = new MutationObserver(schedule);
  document.querySelectorAll(".pricingGrid, #pkgBody, #pkgMobileBody").forEach(el => cards.observe(el, {childList:true}));
  if (form) cards.observe(form, {attributes:true, attributeFilter:["data-enquiry-occasion"]});
  document.addEventListener("lo:modelchange", schedule);
  refresh();
}
export function initClarityJourney(planningModel) {
  if (!allowed()) return;
  const dedicated = dedicatedModels[location.pathname.replace(/\/$/, "")];
  const form = document.querySelector("#quoteForm, #gift-form");
  const gift = form?.id === "gift-form";
  // The booking form owns its public occasion when an organic wedding visitor
  // changes package. The free-text note is never used to infer a purpose.
  function formKind() {
    if (gift) return "voucher";
    if (window.LO_ADS_INTENT) return window.LO_ADS_INTENT === "wedding" ? "wedding" : "rental";
    return form?.dataset.enquiryOccasion === "wedding" ? "wedding" : "rental";
  }
  watchTerms(planningModel, form, formKind, dedicated);
  if (form) {
    // Trusted edits distinguish filling in the form from automatic preselection.
    form.addEventListener("input", e => {
      if (!e.isTrusted || !e.target.matches("input:not([type=hidden]), select, textarea")) return;
      record(formKind() + "_form_reached");
      record(formKind() + "_form_started");
    });
    form.addEventListener("lo:claritysubmit", () => record(formKind() + "_form_submitted"));
  }

  function selectModel(model) {
    if ((model === "458" || model === "portofino") && model !== planningModel()) record("model_switch_to_" + model);
  }
  // City cards and city/voucher menus update in document capture. Use the window
  // phase, including native keyboard activation of the voucher radios.
  // Only count an actual change during this action, never a later refresh.
  window.addEventListener("click", e => {
    if (!e.isTrusted || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const card = e.target.closest("[data-city-car], [data-offer-model], input[data-voucher-car], :is([data-city-entry], [data-voucher-entry]) header a[data-car-choice]");
    if (!card || !allowed()) return;
    const {cityCar, offerModel, voucherCar, carChoice} = card.dataset;
    if (offerModel && e.target.closest("a, button:not(.offerSelect), .offerDisclosure")) return;
    const model = cityCar || offerModel || voucherCar || carChoice;
    if ((model !== "458" && model !== "portofino") || model === planningModel()) return;
    const confirmed = () => {
      if (planningModel() === model) record("model_switch_to_" + model);
    };
    document.addEventListener("lo:modelchange", confirmed, {once: true});
    setTimeout(() => document.removeEventListener("lo:modelchange", confirmed), 0);
  }, true);
  function choosePackage(isValueVoucher) {
    record(gift ? (isValueVoucher ? "voucher_value_chosen" : "voucher_package_chosen") : "package_chosen");
  }
  // Google may add a linker to an outbound href before its click handler runs.
  // The gate signals a trusted activation just before protecting that departure.
  // A press can be cancelled, so it never counts as a selected package or form.
  document.addEventListener("lo:claritydeparture", e => {
    const {link, activation} = e.detail || {};
    if (!(link instanceof HTMLAnchorElement) || !["press", "click"].includes(activation)) return;
    if (link.matches("a[data-rate-card][data-package-id], a.rateRequest, a[data-pkgid]")) {
      record("package_link_pressed");
    } else if (link.hasAttribute("data-car-choice")) {
      const car = link.dataset.carChoice;
      if (car === "458" || car === "portofino") record("model_link_" + car + "_pressed");
    } else if (/^#(?:(?:458|portofino)\/)?request$/.test(link.hash) && (dedicated || link.closest("#wedding-models"))) {
      const car = /^#(458|portofino)\//.exec(link.hash)?.[1] || dedicated;
      if (car) record("enquiry_link_" + car + "_pressed");
    }
  });
  document.addEventListener("click", e => {
    if (!e.isTrusted || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const link = e.target.closest("a[href]");
    if (link?.origin === location.origin && /^#(?:(?:458|portofino)\/)?request$/.test(link.hash) && (dedicated || link.closest("#wedding-models"))) {
      const car = /^#(458|portofino)\//.exec(link.hash)?.[1] || dedicated;
      if (car) record("enquiry_link_" + car + "_followed");
    }
    if (e.target.closest("[data-video]")) record("editorial_video_opened");
    const control = e.target.closest("[data-paid-model], [data-pg-model], [data-pick], [data-car-choice], [data-pkgid], [data-wedding-package], [data-gift-package], [data-pg-request], a[data-package-id][data-rate-card], a.rateRequest");
    if (!control) return;
    const d = control.dataset;
    if (d.carChoice && control.pathname !== location.pathname) {
      if (d.carChoice === "458" || d.carChoice === "portofino") record("model_link_" + d.carChoice + "_followed");
      return;
    }
    if (d.paidModel || d.pgModel || d.pick || d.carChoice) selectModel(d.paidModel || d.pgModel || d.pick || d.carChoice);
    else choosePackage(d.pgRequest === "AMOUNT" || d.giftPackage === "AMOUNT");
  }, true);
  document.addEventListener("change", e => {
    if (!e.isTrusted) return;
    if (e.target.matches("[data-model-select], [data-region-selector]")) selectModel(e.target.value);
    else if (e.target.matches("#packageId, #gift-package") && e.target.selectedIndex > 0) choosePackage(e.target.value === "AMOUNT");
  }, true);
  // A homepage ambience loop and the paid full-length film have different intent.
  let homePlayRequested = false;
  document.addEventListener("click", e => {
    if (e.isTrusted && e.target.closest("#showcasePlayback")) {
      homePlayRequested = document.querySelector("#showcaseVideo")?.paused === true;
    }
  }, true);
  function playback(film) {
    if (document.hidden) return;
    if (film.matches?.(".drive-film video")) record(film.loop ? "film_458_preview_started" : "film_458_full_started");
    if (film.id === "showcaseVideo" && /\/media\/458-home-(?:horizontal|vertical)[a-z0-9-]*\.mp4$/.test(new URL(film.currentSrc || location.href).pathname)) {
      record("home_458_film_playing");
      if (homePlayRequested) record("home_458_film_played_by_visitor");
      homePlayRequested = false;
    }
  }
  document.addEventListener("playing", e => playback(e.target), true);
  const film = document.querySelector(".drive-film video, #showcaseVideo");
  if (film && !film.paused && film.readyState >= 3) playback(film);
}
