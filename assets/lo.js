/* Luxury Obsession shared scripts (header and footer) */
(function(){
  "use strict";

  document.documentElement.classList.add("lojs");

  const LANGS = ["en","de","it"];

  const LO_SLUG_MAP = {
    en: {
      "": "", "pricing": "pricing", "gallery": "gallery", "blog": "journal", "journal": "journal", "experiences": "experiences", "philosophy": "philosophy", "locations": "locations", "about-us": "about-us",
      "impressum": "impressum", "datenschutz": "datenschutz", "agb": "agb",
      "ferrari-rental-zurich": "ferrari-rental-zurich", "ferrari-rental-zurich-airport": "ferrari-rental-zurich-airport", "ferrari-rental-lucerne": "ferrari-rental-lucerne", "ferrari-rental-bern": "ferrari-rental-bern", "ferrari-rental-winterthur": "ferrari-rental-winterthur", "ferrari-rental-zug": "ferrari-rental-zug", "ferrari-rental-st-gallen": "ferrari-rental-st-gallen", "ferrari-rental-basel": "ferrari-rental-basel", "ferrari-rental-chur": "ferrari-rental-chur", "ferrari-rental-davos": "ferrari-rental-davos", "ferrari-rental-andermatt": "ferrari-rental-andermatt", "ferrari-rental-aargau": "ferrari-rental-aargau", "ferrari-rental-solothurn": "ferrari-rental-solothurn", "ferrari-rental-biel": "ferrari-rental-biel", "ferrari-rental-naenikon": "ferrari-rental-naenikon", "ferrari-gift-voucher-zurich": "ferrari-gift-voucher-zurich", "ferrari-wedding-car-rental-zurich": "ferrari-wedding-car-rental-zurich", "ferrari-birthday-rental-zurich": "ferrari-birthday-rental-zurich", "ferrari-photoshoot-rental-zurich": "ferrari-photoshoot-rental-zurich", "ferrari-corporate-event-rental-zurich": "ferrari-corporate-event-rental-zurich", "ferrari-458-experiences-video": "ferrari-458-experiences-video"
    },
    de: {
      "": "", "pricing": "preise", "gallery": "galerie", "blog": "journal", "journal": "journal", "experiences": "erlebnisse", "philosophy": "philosophie", "locations": "standorte", "about-us": "ueber-uns",
      "impressum": "impressum", "datenschutz": "datenschutz", "agb": "agb",
      "ferrari-rental-zurich": "ferrari458-mieten-zuerich",
      "ferrari-mieten-zuerich": "ferrari-mieten-zuerich",
      "ferrari-rental-zurich-airport": "ferrari-mieten-zuerich-flughafen",
      "ferrari-rental-lucerne": "ferrari-mieten-luzern",
      "ferrari-rental-bern": "ferrari-mieten-bern",
      "ferrari-rental-winterthur": "ferrari-mieten-winterthur",
      "ferrari-rental-zug": "ferrari-mieten-zug",
      "ferrari-rental-st-gallen": "ferrari-mieten-st-gallen",
      "ferrari-rental-basel": "ferrari-mieten-basel",
      "ferrari-rental-chur": "ferrari-mieten-chur",
      "ferrari-rental-davos": "ferrari-mieten-davos",
      "ferrari-rental-andermatt": "ferrari-mieten-andermatt",
      "ferrari-rental-aargau": "ferrari-mieten-aargau",
      "ferrari-rental-solothurn": "ferrari-mieten-solothurn",
      "ferrari-rental-biel": "ferrari-mieten-biel",
      "ferrari-rental-naenikon": "ferrari-mieten-uster",
      "luxusauto-mieten-zuerich": "luxusauto-mieten-zuerich", "sportwagen-mieten-zuerich": "sportwagen-mieten-zuerich",
      "ferrari-mieten-schweiz": "ferrari-mieten-schweiz", "ferrari-458-italia": "ferrari-458-italia",
      "ferrari-vermietung-zuerich": "ferrari-mieten-zuerich", "ferrari-gift-voucher-zurich": "ferrari-gutschein-zuerich", "ferrari-wedding-car-rental-zurich": "ferrari-mieten-hochzeit-zuerich", "ferrari-birthday-rental-zurich": "ferrari-mieten-geburtstag-zuerich", "ferrari-photoshoot-rental-zurich": "ferrari-mieten-fotoshooting-zuerich", "ferrari-corporate-event-rental-zurich": "ferrari-mieten-firmenanlass-zuerich", "ferrari-458-experiences-video": "ferrari-458-erlebnisse-video"
    },
    it: {
      "": "", "pricing": "pricing", "gallery": "galleria", "blog": "blog", "journal": "blog", "experiences": "experiences", "philosophy": "philosophy", "locations": "locations", "about-us": "chi-siamo",
      "impressum": "impressum", "datenschutz": "datenschutz", "agb": "agb",
      "ferrari-rental-zurich": "noleggio-ferrari-zurigo",
      "ferrari-rental-zurich-airport": "noleggio-ferrari-aeroporto-zurigo",
      "ferrari-rental-lucerne": "noleggio-ferrari-lucerna",
      "ferrari-rental-bern": "noleggio-ferrari-berna",
      "ferrari-rental-winterthur": "noleggio-ferrari-winterthur",
      "ferrari-rental-zug": "noleggio-ferrari-zugo",
      "ferrari-rental-st-gallen": "noleggio-ferrari-san-gallo",
      "ferrari-rental-basel": "noleggio-ferrari-basilea",
      "ferrari-rental-chur": "noleggio-ferrari-coira",
      "ferrari-rental-davos": "noleggio-ferrari-davos",
      "ferrari-rental-andermatt": "noleggio-ferrari-andermatt",
      "ferrari-rental-aargau": "noleggio-ferrari-argovia",
      "ferrari-rental-solothurn": "noleggio-ferrari-soletta",
      "ferrari-rental-biel": "noleggio-ferrari-bienne",
      "ferrari-rental-naenikon": "noleggio-ferrari-uster", "ferrari-gift-voucher-zurich": "buono-regalo-ferrari-zurigo", "ferrari-wedding-car-rental-zurich": "noleggio-ferrari-matrimonio-zurigo", "ferrari-birthday-rental-zurich": "noleggio-ferrari-compleanno-zurigo", "ferrari-photoshoot-rental-zurich": "noleggio-ferrari-fotoshooting-zurigo", "ferrari-corporate-event-rental-zurich": "noleggio-ferrari-evento-aziendale-zurigo", "ferrari-458-experiences-video": "video-esperienze-ferrari-458"
    }
  };

  function loSlugKeyFromSlug(slug){
    slug = String(slug || "").replace(/^\/+|\/+$/g, "");
    for(const lang of Object.keys(LO_SLUG_MAP)){
      const map = LO_SLUG_MAP[lang] || {};
      for(const key of Object.keys(map)){
        if(map[key] === slug || key === slug) return key;
      }
    }
    return slug;
  }

  function loSlugForLang(slugOrKey, lang){
    const key = loSlugKeyFromSlug(slugOrKey);
    const map = LO_SLUG_MAP[lang] || {};
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : key;
  }


const __LO_IS_FILE__ = window.location.protocol === "file:";

function loBasePathname(){
  try{
    let p = (__LO_SITE_ROOT__ && __LO_SITE_ROOT__.pathname) ? __LO_SITE_ROOT__.pathname : "/";
    if(!p.endsWith("/")) p += "/";
    const m = p.match(/^(.*\/)(en|de|it)\/$/i);
    if(m) p = m[1];
    return p;
  } catch(_e){
    return "/";
  }
}

function loLangFromPath(){
  if(__LO_IS_FILE__) return null;
  try{
    const base = loBasePathname();
    let p = window.location.pathname || "/";
    if(p.startsWith(base)) p = p.slice(base.length);
    if(p.startsWith("/")) p = p.slice(1);
    const seg = p.split("/").filter(Boolean)[0] || "";
    if(LANGS.includes(seg)) return seg;

    // German-first clean URLs live at root. These pages are intentionally not under /de/.
    const deRootSlugs = new Set([
      "preise", "galerie", "erlebnisse", "philosophie", "journal", "standorte", "ueber-uns",
      "impressum", "datenschutz", "agb", "ferrari-458-italia",
      "ferrari-mieten-zuerich-preise-anforderungen-ablauf", "autostrecken-schweiz-ferrari-zuerich", "ferrari-gutschein-zuerich", "ferrari-mieten-hochzeit-zuerich", "ferrari-mieten-geburtstag-zuerich", "ferrari-mieten-fotoshooting-zuerich", "ferrari-mieten-firmenanlass-zuerich"
    ]);
    if(deRootSlugs.has(seg) || seg.startsWith("ferrari-mieten-") || seg.startsWith("ferrari458-mieten-") || seg.startsWith("sportwagen-mieten-") || seg.startsWith("luxusauto-mieten-") || seg.startsWith("ferrari-vermietung-")) return "de";

    // Legacy root Italian location URLs may still be seen before their 301 redirect.
    if(seg.startsWith("noleggio-ferrari-")) return "it";
  } catch(_e) {}
  return null;
}

function loSlugFromTarget(target){
  let t = String(target || "");
  t = t.split("#")[0].split("?")[0];
  t = t.replace(/^\//, "");
  t = t.replace(/^\.\//, "");
  t = t.replace(/^pages\//i, "");
  const parts = t.split("/").filter(Boolean);
  const last = parts.length ? parts[parts.length - 1] : "";
  if(!last || (parts.length === 1 && /^(de|en|it)$/i.test(last))) return "";
  if(last.toLowerCase() === "index.html") return "";
  if(last.toLowerCase().endsWith(".html")) return last.slice(0, -5);
  return last;
}

// Resolve known legacy aliases without changing language, query strings or booking fragments.
function loCanonicalInternalHref(href){
  const match = /^([^?#]*)([?#].*)?$/.exec(String(href || ""));
  if(!match) return href;
  const aliases = {
    "/en/blog": "/en/journal",
    "/en/impressum": "/imprint",
    "/it/impressum": "/note-legali",
    "/de/impressum": "/impressum",
    "/de/pricing": "/preise",
    "/de/": "/",
    "/de": "/",
    "/en": "/en/",
    "/it": "/it/"
  };
  return (aliases[match[1]] || match[1]) + (match[2] || "");
}

function loPrettyUrl(target, lang, hash){
  const effectiveLang = lang || getLang();
  const base = loBasePathname();
  const rawSlug = loSlugFromTarget(target);
  const slug = loSlugForLang(rawSlug, effectiveLang);

  let out = base;
  if(effectiveLang !== "de"){
    out += effectiveLang;
    // Language homepages should be /en/ and /it/ rather than /en or /it.
    // This avoids an unnecessary Netlify 301 and prevents local redirect-loop edge cases.
    if(!slug && !out.endsWith("/")) out += "/";
  }
  if(slug){
    if(!out.endsWith("/")) out += "/";
    out += slug;
  }
  out = out.replace(/\/+/g, "/");
  if(!out.startsWith("/")) out = "/" + out;

  if(hash){
    const h = String(hash).replace(/^#/, "");
    if(h) out += "#" + h;
  }
  return loCanonicalInternalHref(out);
}

function loRewriteInternalLinks(effectiveLang){
  if(__LO_IS_FILE__) return;

  const base = loBasePathname();
  const rootMap = {
    "index.html": "",
    "gallery.html": "gallery",
    "experiences.html": "experiences",
    "philosophy.html": "philosophy",
    "about-us.html": "about-us",
    "impressum.html": "impressum",
    "datenschutz.html": "datenschutz",
    "agb.html": "agb"
  };

  try{
    const brand = document.querySelector("a.brand");
    if(brand){
      const explicitHome = (typeof window.LO_HOME_URL === "string" && window.LO_HOME_URL) ? window.LO_HOME_URL : "";
      brand.setAttribute("href", explicitHome || loPrettyUrl("index.html", effectiveLang));
    }
  } catch(_e) {}

  document.querySelectorAll("a[href]:not([hreflang])").forEach(a => {
    const href = a.getAttribute("href");
    if(!href) return;
    const canonicalHref = loCanonicalInternalHref(href);
    if(canonicalHref !== href){
      a.setAttribute("href", canonicalHref);
      return;
    }
    if(href.startsWith("#")) return;

    const low = href.toLowerCase();
    if(low.startsWith("http:") || low.startsWith("https:") || low.startsWith("mailto:") || low.startsWith("tel:")) return;

    const parts = href.split("#");
    const pathPart = (parts[0] || "").trim();
    const hashPart = parts.length > 1 ? parts.slice(1).join("#") : "";

    // Absolute internal links should still be normalised if they point to old /pages/*.html
    // or to a root clean URL that has a language-specific equivalent (e.g. /locations -> /standorte in German).
    let cleaned = pathPart.replace(/^\.\//, "");
    if(cleaned.startsWith("/")){
      const absoluteClean = cleaned.replace(/^\/+/g, "");
      const segs = absoluteClean.split("/").filter(Boolean);
      const first = segs[0] || "";
      if(first === "pages"){
        cleaned = absoluteClean;
      } else if(segs.length === 1 && (/^[a-z0-9\-]+(\.html)?$/i.test(first))){
        cleaned = first;
      } else {
        return;
      }
    }

    if(rootMap.hasOwnProperty(cleaned)){
      const slug = rootMap[cleaned];
      const target = slug ? (slug + ".html") : "index.html";
      a.setAttribute("href", loPrettyUrl(target, effectiveLang, hashPart));
      return;
    }

    if(/^pages\/.*\.html$/i.test(cleaned) || /^[a-z0-9\-]+\.html$/i.test(cleaned)){
      const slug = loSlugFromTarget(cleaned);
      if(!slug) return;
      a.setAttribute("href", loPrettyUrl(slug + ".html", effectiveLang, hashPart));
      return;
    }
  });
}


  function getLang(){
    // 0) Path language for clean URLs online
    try{
      const p = loLangFromPath();
      if(p) return p;
    } catch(_e) {}

    // 1) URL query string (legacy and local)
    try{
      const p = new URLSearchParams(window.location.search);
      const q = p.get("lang");
      if(q && LANGS.includes(q)) return q;
    } catch(_e) {}

    // 2) Static document language is authoritative for clean, server-rendered pages
    try{
      const dl = (document.documentElement.getAttribute("lang") || "").slice(0,2).toLowerCase();
      if(dl && LANGS.includes(dl)) return dl;
    } catch(_e) {}

    // 3) localStorage is only a fallback for legacy/local browsing
    try{
      const s = localStorage.getItem("lo_lang");
      if(s && LANGS.includes(s)) return s;
    } catch(_e) {}

    return "de";
  }

  const LO_ATTRIBUTION_PARAMS = new Set([
    "gclid", "dclid", "gclsrc", "wbraid", "gbraid", "_gl"
  ]);

  function withAttributionParams(target){
    try{
      const current = new URL(window.location.href);
      const destination = new URL(target, current);
      if(destination.origin !== current.origin) return target;

      current.searchParams.forEach((value, key) => {
        const regionalCar = key === "car" && regionalFleetPaths.has(destination.pathname);
        if(!regionalCar && !LO_ATTRIBUTION_PARAMS.has(key) && !key.startsWith("utm_")) return;
        if(destination.searchParams.has(key) || current.searchParams.getAll(key).length !== 1) return;
        if(regionalCar ? !/^(458|portofino)$/.test(value) :
          !window.__LO_CONSENT__?.canForwardAttribution?.(key, value)) return;
        destination.searchParams.append(key, value);
      });

      return destination.pathname + destination.search + destination.hash;
    } catch(_e) {
      return target;
    }
  }


  function loAlternateHrefForLang(lang){
    try{
      const wanted = String(lang || "").toLowerCase();
      if(!LANGS.includes(wanted)) return "";

      // Optional page-specific destinations for UI language switching.
      // These do not create hreflang relationships and are useful for standalone SEO pages.
      const explicit = window.LO_LANGUAGE_URLS && window.LO_LANGUAGE_URLS[wanted];
      if(explicit){
        const explicitUrl = new URL(explicit, window.location.href);
        return explicitUrl.pathname + explicitUrl.search;
      }
      const links = Array.from(document.querySelectorAll('link[rel~="alternate"][hreflang][href]'));
      const hit = links.find(l => {
        const h = (l.getAttribute("hreflang") || "").toLowerCase();
        return h === wanted || h.startsWith(wanted + "-");
      });
      if(!hit) return document.querySelector('#langMenu a[hreflang="' + wanted + '"]')?.pathname || "";
      const url = new URL(hit.getAttribute("href"), window.location.href);
      return url.pathname + url.search;
    } catch(_e) { return ""; }
  }

  // Use the same destination for ordinary clicks, copied links and new tabs.
  // Only forms with a catalogue selection register a fragment provider.
  let bookingHash;
  function registerBookingHash(readHash){
    bookingHash = readHash;
    return () => {
      const hash = readHash();
      for (const link of document.querySelectorAll("header a[data-lang]")) {
        const path = loAlternateHrefForLang(link.dataset.lang);
        if (!path) continue;
        const target = withAttributionParams(path + hash);
        if (link.getAttribute("href") !== target) link.setAttribute("href", target);
      }
    };
  }

  function setLang(next){
    if(!LANGS.includes(next)) return;
    try{ localStorage.setItem("lo_lang", next); } catch(_e) {}

    const hash = bookingHash?.() ?? window.location.hash;
    // Prefer explicit hreflang alternates when they are present on the page.
    // This is the safest way to switch between /, /en/ and /it/ from the German-first homepage,
    // and it also prevents accidental slug guesses on specialist landing pages.
    if(!__LO_IS_FILE__){
      const altHref = loAlternateHrefForLang(next);
      if(altHref){
        window.location.href = withAttributionParams(altHref + hash);
        return;
      }
    }

    // Local file browsing keeps legacy query string
    if(__LO_IS_FILE__){
      const u = new URL(window.location.href);
      u.searchParams.set("lang", next);
      window.location.href = u.pathname + u.search + u.hash;
      return;
    }

    // Online: switch language segment in the path and keep current slug
    const base = loBasePathname();
    const currentLang = loLangFromPath();

    let slug = "";
    try{
      let p = window.location.pathname || "/";
      if(p.startsWith(base)) p = p.slice(base.length);
      if(p.startsWith("/")) p = p.slice(1);
      const parts = p.split("/").filter(Boolean);

      if(currentLang){
        slug = parts.slice(1).join("/");
      } else {
        slug = loSlugFromTarget(window.location.pathname || "");
      }
    } catch(_e) {}

    const nextSlug = loSlugForLang(slug, next);
    let dest = base;
    if(next !== "de") dest += next;
    if(nextSlug){
      if(!dest.endsWith("/")) dest += "/";
      dest += nextSlug;
    }
    dest = dest.replace(/\/+/g, "/");
    if(!dest.startsWith("/")) dest = "/" + dest;

    window.location.href = withAttributionParams(dest + hash);
  }

  function buildUrl(path, lang, hash){
    if(!__LO_IS_FILE__){
      return loPrettyUrl(path, lang, hash);
    }

    const effectiveLang = lang || getLang();
    const u = new URL(path, window.location.href);
    u.searchParams.set("lang", effectiveLang);
    if(hash) u.hash = hash;
    return u.pathname + u.search + u.hash;
  }


  // Determine the site root based on where this script is loaded from.
  // This works for:
  // - hosting under a subfolder (e.g. GitHub Pages: /<repo>/...)
  // - local servers
  // - opening files directly (file://)
  function getSiteRootUrl(){
    try{
      const cs = document.currentScript;
      if(cs && cs.src){
        const u = new URL(cs.src, window.location.href);       // .../assets/lo.js
        const assetsDir = new URL("./", u);                    // .../assets/
        return new URL("../", assetsDir);                      // .../
      }
    } catch(_e) {}

    // Fallback: first script that looks like lo.js
    try{
      const s = document.querySelector('script[src*="lo.js"]');
      if(s && s.src){
        const u = new URL(s.src, window.location.href);
        const assetsDir = new URL("./", u);
        return new URL("../", assetsDir);
      }
    } catch(_e) {}

    // Last resort: current directory
    return new URL("./", window.location.href);
  }

  const __LO_SITE_ROOT__ = getSiteRootUrl();

  // Build a URL relative to the site root (not the current page), and keep language.
  function buildRootUrl(path, lang, hash){
    if(!__LO_IS_FILE__){
      return loPrettyUrl(String(path || ""), lang, hash);
    }

    const effectiveLang = lang || getLang();
    const u = new URL(String(path || ""), __LO_SITE_ROOT__);
    u.searchParams.set("lang", effectiveLang);
    if(hash){
      const h = String(hash).replace(/^#/, "");
      if(h) u.hash = h;
    }
    return u.pathname + u.search + u.hash;
  }

  // Both header pickers keep their options available until a click has completed.
  function bindHeaderPicker(button, panel, onChoice) {
    if (button.dataset.loBound === '1') return;
    button.dataset.loBound = '1';
    const wrapper = button.parentElement;
    const options = Array.from(panel.querySelectorAll('a'));
    function close() {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }
    function open() {
      const hamburger = document.getElementById('hamburger');
      if (hamburger?.getAttribute('aria-expanded') === 'true') hamburger.click();
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
    }
    button.addEventListener('click', () => panel.hidden ? open() : close());
    document.addEventListener('click', event => {
      if (!wrapper.contains(event.target)) close();
    }, true);
    document.addEventListener('focusin', event => {
      if (!panel.hidden && !wrapper.contains(event.target)) close();
    });
    wrapper.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) {
        event.preventDefault();
        close();
        button.focus();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (panel.hidden) open();
        const index = options.indexOf(document.activeElement);
        const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? -1 : index - 1;
        options[(next + options.length) % options.length].focus();
      }
    });
    panel.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (onChoice) onChoice(event, link);
      close();
      button.focus({preventScroll:true});
    });
  }

  function initCarMenu() {
    const wrapper = document.querySelector('header .carSelect');
    if (!wrapper) return;
    const button = wrapper.querySelector('.carToggle');
    if (button.dataset.loBound === '1') return;
    const panel = wrapper.querySelector('.carChoices');
    const shared = window.LOFleet && document.documentElement.dataset.fleetPage !== 'model';
    function paint() {
      const model = planningModel();
      button.firstElementChild.dataset.car = model;
      const name = model === 'portofino' ? 'Ferrari Portofino' : 'Ferrari 458 Italia';
      button.title = wrapper.dataset.label + ' · ' + name;
      button.setAttribute('aria-label', button.title);
      for (const link of panel.querySelectorAll('[data-car-choice]')) {
        const key = link.dataset.carChoice;
        if (shared) {
          const tail = window.LOFleet.split(location.hash);
          link.href = location.pathname + location.search + '#' + key + (tail ? '/' + tail : '');
        }
        if (key === model) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      }
    }
    bindHeaderPicker(button, panel);
    document.addEventListener('lo:modelchange', paint);
    window.addEventListener('pageshow', paint);
    paint();
  }

  function initLangMenu(lang) {
    const button = document.getElementById('langToggle');
    const panel = document.getElementById('langMenu');
    const code = document.getElementById('langCode');
    if (!button || !panel || !code) return;
    code.textContent = ({en:'EN', de:'DE', it:'IT'})[lang] || 'EN';
    for (const link of panel.querySelectorAll('[data-lang]')) {
      link.setAttribute('aria-current', String(link.dataset.lang === lang));
    }
    bindHeaderPicker(button, panel, (event, link) => {
      event.preventDefault();
      setLang(link.dataset.lang);
    });
  }

  // A local server may serve source HTML before scripts/sync-member-links.py runs.
  // Built pages already have these links, including when scripting is disabled.
  function ensureMemberLinks(){
    const header = document.querySelector("body > header:not([data-lo-members])");
    if(!header) return;
    const lang = document.documentElement.lang;
    const burger = header.querySelector(".navRight > button#hamburger");
    const footer = document.querySelector("body > footer .footerRight");
    if(!LANGS.includes(lang) || !burger || !footer || !header.querySelector("#mobileMenu") ||
       header.querySelector(".loAccountLink") || footer.querySelector(".loNewsletterLink")) return;

    const [account, newsletter] = {
      de: ["Mein Konto", "Newsletter abonnieren"],
      en: ["My account", "Subscribe to the newsletter"],
      it: ["Il mio account", "Iscriviti alla newsletter"]
    }[lang];
    const url = "https://account.luxuryobsession.ch/" + lang + "/";
    const safe = 'rel="nofollow noreferrer" referrerpolicy="no-referrer"';
    const tools = document.createElement("div");
    tools.className = "loAccountTools";
    tools.innerHTML = `<a class="loAccountLink" href="${url}" aria-label="${account}" title="${account}" ${safe}>` +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" aria-hidden="true" focusable="false">' +
      '<circle cx="12" cy="7.5" r="4"></circle><path d="M4 20.5c.35-8.7 15.65-8.7 16 0"></path></svg></a>';
    burger.before(tools);
    tools.append(burger);
    footer.insertAdjacentHTML("beforeend",
      `<a class="loNewsletterLink" href="${url}?newsletter=1" title="${newsletter}" ${safe}>Newsletter</a>`);
    header.setAttribute("data-lo-members", "");
  }

  // The host-only session and the tier artwork stay in the account origin.
  // The original link always reserves its exact place and works on its own.
  // Keep this function self-contained. sync-member-links.py places the same
  // code just after the header so it can run before the deferred site scripts.
  // BEGIN ACCOUNT BOOTSTRAP
  function initAccountMenu(){
    "use strict";
    const origin = "https://account.luxuryobsession.ch";
    const lang = document.documentElement.lang;
    const link = document.querySelector("body > header .loAccountTools > a.loAccountLink");
    if(location.origin !== "https://luxuryobsession.ch" || window !== window.top ||
        !link || !["en","de","it"].includes(lang) || link.href !== origin+"/"+lang+"/") return;
    const tools = link.parentElement;
    if(tools.querySelector("iframe.loMemberMenu")) return;
    const frame = document.createElement("iframe");
    frame.className = "loMemberMenu";
    frame.title = link.getAttribute("aria-label");
    frame.referrerPolicy = "no-referrer";
    frame.loading = "eager";
    frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-top-navigation-by-user-activation");
    frame.src = origin+"/member-menu?lang="+lang+"&v=8223";
    frame.style.cssText = "position:absolute;top:0;left:0;border:0;margin:0;padding:0;display:block;max-width:none;z-index:110;visibility:hidden";
    tools.style.position = "relative";
    let ready = false, open = false, pending = false, starting = true;
    const send = data => frame.contentWindow?.postMessage(data,origin);
    // The neutral placeholder uses the same SVG box as the native link. Its
    // width also controls the account frame's layout protocol.
    const icon = link.querySelector("svg");
    icon.style.color = "transparent";
    icon.style.borderRadius = "50%";
    icon.style.boxShadow = "inset 0 0 0 1px rgba(231,220,198,.36)";
    link.setAttribute("aria-busy","true");
    function stopWaiting(){
      starting = false;
      icon.style.color = icon.style.borderRadius = icon.style.boxShadow = "";
      link.removeAttribute("aria-busy");
    }
    function follow(){
      if(!pending) return;
      pending = false;
      link.click();
    }
    // Plain activations wait for the account frame. Modified clicks and
    // disabled JavaScript retain the original, localized link.
    link.addEventListener("click",event=>{
      if(!starting || !event.isTrusted || event.defaultPrevented || event.button!==0 ||
          event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      pending = true;
    });
    const fallback = setTimeout(()=>{
      stopWaiting();
      follow();
    },3500);

    function layout(){
      const rect = link.getBoundingClientRect();
      const base = tools.getBoundingClientRect();
      const size = Math.round(rect.width);
      if(!size) return;
      const viewport = document.documentElement.clientWidth;
      const width = open ? Math.min(320,viewport-20) : size;
      const panelX = Math.max(10,Math.min(rect.right-width,viewport-width-10));
      const left = open ? rect.x-panelX : 0;
      const top = Math.ceil(link.closest("header").getBoundingClientRect().bottom-rect.y)+8;
      const height = open ? Math.min(top+480,Math.max(size,window.innerHeight-rect.y-12)) : rect.height;
      Object.assign(frame.style,{
        left:(rect.x-base.x-left)+"px", top:(rect.y-base.y)+"px",
        width:width+"px",height:height+"px",
        // Only the icon and the panel accept taps. Leave the adjacent
        // hamburger, vehicle and language controls accessible while open.
        clipPath:open ? "polygon("+left+"px 0,"+(left+size)+"px 0,"+(left+size)+"px "+rect.height+"px,"+
          left+"px "+rect.height+"px,"+left+"px "+top+"px,100% "+top+"px,100% 100%,0 100%,0 "+top+"px,"+left+"px "+top+"px)" : "none"
      });
      if(!ready) return;
      const message = {loMenu:"layout",size,icon:Math.round(icon.getBoundingClientRect().width),left,top,open};
      if(open){
        // Read the current selection when the shortcuts appear. Shared pages
        // publish it before painting the header. Model pages have a fixed icon.
        const {regionModel,model} = document.documentElement.dataset;
        const car = regionModel || model || link.closest("header").querySelector(".carToggle .carIcon")?.dataset.car;
        if(car === "458" || car === "portofino") message.car = car;
      }
      send(message);
    }
    function close(focus = false){
      if(!open && !pending) return;
      pending = open = false;
      send({loMenu:"close",focus});
      layout();
    }
    window.addEventListener("message",event=>{
      if(event.origin!==origin || !frame.contentWindow || event.source!==frame.contentWindow) return;
      const state = event.data?.loMenu;
      if(state==="ready"){
        clearTimeout(fallback);
        stopWaiting();
        ready = true;
        open = false;
        layout();
        frame.style.visibility = "visible";
        if(document.activeElement===link) frame.focus({preventScroll:true});
        link.style.opacity = "0";
        link.tabIndex = -1;
        link.setAttribute("aria-hidden","true");
        if(pending && event.data.activate===true) send({loMenu:"activate"});
        else follow();
      } else if(ready && state==="waiting" && !open && navigator.userActivation?.isActive && document.activeElement===frame){
        pending = true;
      } else if(ready && state==="fallback"){
        follow();
      } else if(ready && state==="open"){
        pending = false;
        for(const picker of tools.closest("header").querySelectorAll('.carToggle[aria-expanded="true"], #langToggle[aria-expanded="true"], #hamburger[aria-expanded="true"]')) picker.click();
        open = true;
        layout();
      } else if(state==="close") close();
    });
    const dismiss = event => { if(event.target!==frame && !link.contains(event.target)) close(); };
    for(const type of ["pointerdown","focusin","click"]) document.addEventListener(type,dismiss,true);
    document.addEventListener("keydown",event=>{ if(event.key==="Escape") close(true); });
    document.addEventListener("lo:modelchange",()=>{ if(open) layout(); });
    window.addEventListener("pagehide",()=>close());
    window.addEventListener("pageshow",event=>{
      if(event.persisted && ready){layout();send({loMenu:"refresh"});}
    });
    link.after(frame);
    layout();
    if(typeof ResizeObserver==="function"){
      const observer = new ResizeObserver(layout);
      for(const item of [link,tools,link.closest("header")]) observer.observe(item);
    }
    window.addEventListener("resize",layout,{passive:true});
  }
  // END ACCOUNT BOOTSTRAP

  function initFooterYear(){
    const yearEl = document.getElementById("year");
    if(!yearEl) return;
    yearEl.textContent = String(new Date().getFullYear());
  }

function initFooterLegalLinks(lang){
  const footerRight = document.querySelector("footer .footerRight");
  if(!footerRight) return;
  const consentManage = footerRight.querySelector(".loConsentManage");

  const effectiveLang = lang || getLang();

  const itemsByLang = {
    en: [
      { id:"footerImpressum", text:"Imprint", href:"/imprint#top" },
      { id:"footerPrivacy", text:"Privacy", href:"/privacy-policy#top" },
      { id:"footerTerms", text:"Terms", href:"/terms-and-conditions#top" }
    ],
    de: [
      { id:"footerImpressum", text:"Impressum", href:"/impressum#top" },
      { id:"footerPrivacy", text:"Datenschutz", href:"/datenschutz#top" },
      { id:"footerTerms", text:"AGB", href:"/agb#top" }
    ],
    it: [
      { id:"footerImpressum", text:"Note legali", href:"/note-legali#top" },
      { id:"footerPrivacy", text:"Privacy", href:"/informativa-privacy#top" },
      { id:"footerTerms", text:"Condizioni", href:"/condizioni-generali#top" }
    ]
  };

  const items = itemsByLang[effectiveLang] || itemsByLang.de;

  const newsletter = footerRight.querySelector("a.loNewsletterLink");
  if(newsletter){
    // Keep the real localized link and the consent button's original listeners.
    // The consent script may append its button before or after this script.
    let legal = footerRight.querySelector(".footerLegal");
    if(!legal){
      legal = document.createElement("span");
      legal.className = "footerLegal";
      footerRight.prepend(legal);
      if(!consentManage){
        const pending = new MutationObserver(() => {
          const button = footerRight.querySelector(".loConsentManage");
          if(!button) return;
          pending.disconnect();
          footerRight.insertBefore(button, newsletter);
        });
        pending.observe(footerRight, {childList:true});
      }
    }
    for(const item of items){
      const a = footerRight.querySelector("#" + item.id) || document.createElement("a");
      a.id = item.id;
      a.textContent = item.text;
      a.href = item.href;
      if(a.parentElement !== legal) legal.appendChild(a);
    }
    if(consentManage && consentManage.nextElementSibling !== newsletter){
      footerRight.insertBefore(consentManage, newsletter);
    }
    return;
  }

  footerRight.innerHTML = "";
  items.forEach((it, idx) => {
    const a = document.createElement("a");
    a.id = it.id;
    a.textContent = it.text;
    a.href = it.href;
    footerRight.appendChild(a);
    if(idx < items.length - 1){
      footerRight.appendChild(document.createTextNode(" · "));
    }
  });
  if(consentManage){
    footerRight.appendChild(document.createTextNode(" · "));
    footerRight.appendChild(consentManage);
  }
}


  function primaryNavItems(lang){
    const effectiveLang = lang || getLang();
    const labels = {
      en: { rates:"Rates", gallery:"Gallery", voucher:"Gift voucher", about:"About us" },
      de: { rates:"Tarife", gallery:"Galerie", voucher:"Gutschein", about:"Über uns" },
      it: { rates:"Tariffe", gallery:"Galleria", voucher:"Buono regalo", about:"Chi siamo" }
    };
    const t = labels[effectiveLang] || labels.de;
    const ratesOverride = typeof window.LO_NAV_RATES_URL === "string" ? window.LO_NAV_RATES_URL : "";
    const voucherOverride = typeof window.LO_NAV_VOUCHER_URL === "string" ? window.LO_NAV_VOUCHER_URL : "";
    return [
      { id:"navRates", text:t.rates, href:ratesOverride || buildRootUrl("pricing.html", effectiveLang) },
      { id:"navGallery", text:t.gallery, href:buildRootUrl("gallery.html", effectiveLang) },
      { id:"navVoucher", text:t.voucher, href:voucherOverride || buildRootUrl("ferrari-gift-voucher-zurich.html", effectiveLang) },
      { id:"navAbout", text:t.about, href:buildRootUrl("about-us.html", effectiveLang) }
    ];
  }

  function simplifyPrimaryNav(lang){
    const navLinks = document.querySelector(".navLinks");
    if(!navLinks) return;

    const effectiveLang = lang || getLang();
    const request = navLinks.querySelector("a.navCta, a#navRequest");
    const currentId = navLinks.querySelector('[aria-current="page"]')?.id || "";
    navLinks.innerHTML = "";
    // The replacement links need fresh visibility measurements at the current width.
    loNavLayoutKey = "";

    for(const item of primaryNavItems(effectiveLang)){
      const a = document.createElement("a");
      a.id = item.id;
      a.textContent = item.text;
      a.href = item.href;
      if(item.id === currentId) a.setAttribute("aria-current", "page");
      navLinks.appendChild(a);
    }

    if(request) navLinks.appendChild(request);
  }

  function initMobileOccasionAccordion(){
    const details = document.getElementById("occasionLinksDetails");
    if(!details || details.dataset.loAccordionBound === "1") return;

    details.dataset.loAccordionBound = "1";
    const mq = window.matchMedia("(max-width: 760px)");
    let lastMobile = null;

    const sync = () => {
      const isMobile = mq.matches;
      if(isMobile === lastMobile) return;
      lastMobile = isMobile;
      details.open = !isMobile;
    };

    sync();
    if(typeof mq.addEventListener === "function") mq.addEventListener("change", sync);
    else if(typeof mq.addListener === "function") mq.addListener(sync);
  }

  // Make LUXURY and OBSESSION addressable for wrapping
  function splitBrandWords(){
    const el = document.querySelector(".brandGold");
    if(!el || el.dataset.loSplit === "1") return;

    const raw = (el.textContent || "").trim().replace(/\s+/g," ");
    const parts = raw.split(" ");
    if(parts.length < 2){
      el.dataset.loSplit = "1";
      return;
    }

    const first = parts[0];
    const second = parts.slice(1).join(" ");

    el.textContent = "";
    const s1 = document.createElement("span");
    s1.className = "brandWord brandWord1";
    s1.textContent = first;

    const s2 = document.createElement("span");
    s2.className = "brandWord brandWord2";
    s2.textContent = second;

    el.appendChild(s1);
    el.appendChild(s2);
    el.dataset.loSplit = "1";
  }

  // Request must never be hidden. Promote it out of the nav list into the right cluster.
  function promoteRequest(){
    const navLinks = document.querySelector(".navLinks");
    const navRight = document.querySelector(".navRight");
    if(!navLinks || !navRight) return;

    const alreadyRight = navRight.querySelector("a.navCta, a#navRequest");
    if(alreadyRight && !alreadyRight.closest(".navLinks")) return;

    const req = navLinks.querySelector("a.navCta") || navLinks.querySelector("a#navRequest");
    if(!req) return;

    // Avoid repeated moves
    if(req.dataset.loPromoted === "1") return;
    req.dataset.loPromoted = "1";

    try{ navLinks.removeChild(req); } catch(_e) { return; }

    const langSel = navRight.querySelector(".langSelect");
    const burger = navRight.querySelector("#hamburger");

    if(langSel) navRight.insertBefore(req, langSel);
    else if(burger) navRight.insertBefore(req, burger);
    else navRight.appendChild(req);
  }

  const mobileNavCopies = new WeakMap();

  function copyNavLink(source){
    const copy = source.cloneNode(true);
    copy.removeAttribute("id");
    // The source owns vehicle, package and pickup routing for both menus.
    copy.setAttribute("data-model-link", "");
    mobileNavCopies.set(source, copy);
    return copy;
  }

  function buildMobileMenu(lang){
    const menu = document.getElementById("mobileMenu");
    const navLinks = document.querySelector(".navLinks");
    if(!menu || !navLinks) return;

    const effectiveLang = lang || getLang();

    // Navigation layout changes do not change menu content. Preserve nodes and
    // their focus/listeners across resize and font-ready callbacks.
    const requestLink = document.querySelector(".navRight a.navCta, .navRight a#navRequest, a.navCta#navRequest");
    const links = Array.from(navLinks.querySelectorAll("a")).filter(a => !a.classList.contains("navCta"));
    const sources = requestLink ? [...links, requestLink] : links;
    const menuSignature = JSON.stringify([effectiveLang,
      sources.map(a => [a.textContent, a.className, a.getAttribute("aria-current")])
    ]);
    if(menu.dataset.loContent === menuSignature &&
       sources.every(a => mobileNavCopies.get(a)?.parentNode === menu)) return;
    menu.dataset.loContent = menuSignature;

    // Preserve open state
    const wasOpen = menu.getAttribute("data-open") === "1";

    menu.innerHTML = "";

    // 1) Primary links only. Legal and editorial pages live in the About hub and footer.
    for(const a of links) menu.appendChild(copyNavLink(a));

    // Divider
    const div1 = document.createElement("div");
    div1.className = "mobileMenuDivider";
    menu.appendChild(div1);

    // 3) Language selector inside burger (since top language hides in burger modes)
    const langBlock = document.createElement("div");
    langBlock.className = "mobileLangBlock";

    const title = document.createElement("div");
    title.className = "mobileLangTitle";
    title.textContent = (effectiveLang === "de" ? "Sprache" : (effectiveLang === "it" ? "Lingua" : "Language"));
    langBlock.appendChild(title);

    const list = document.createElement("div");
    list.className = "mobileLangList";

    const choices = [
      { code:"en", label:"English" },
      { code:"de", label:"Deutsch" },
      { code:"it", label:"Italiano" }
    ];

    for(const c of choices){
      const btn = document.createElement("a");
      btn.href = loAlternateHrefForLang(c.code) || (c.code === "de" ? "/" : "/" + c.code + "/");
      if (bookingHash) btn.href = withAttributionParams(btn.href + bookingHash());
      btn.hreflang = c.code;
      btn.className = "mobileLangBtn";
      btn.setAttribute("data-lang", c.code);
      btn.setAttribute("aria-current", c.code === effectiveLang ? "true" : "false");
      const desktopOption = document.querySelector('#langMenu a[data-lang="' + c.code + '"]');
      btn.textContent = desktopOption?.textContent.trim() || c.label;
      btn.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        e.stopPropagation();
        setLang(c.code);
      });
      list.appendChild(btn);
    }

    langBlock.appendChild(list);
    menu.appendChild(langBlock);

    // Divider
    const div2 = document.createElement("div");
    div2.className = "mobileMenuDivider";
    menu.appendChild(div2);

    // 4) Request CTA inside menu (in addition to always-visible one)
    if(requestLink){
      const reqClone = copyNavLink(requestLink);
      reqClone.classList.add("mobileMenuCta");
      menu.appendChild(reqClone);
    }

    // Restore open state if it was open
    if(wasOpen) menu.setAttribute("data-open","1");
  }

  function setHamburgerOpen(button, menu, open){
    menu.style.removeProperty("display");
    menu.setAttribute("data-open", open ? "1" : "0");
    button.setAttribute("aria-expanded", String(open));
  }

  function initHamburger(){
    const btn = document.getElementById("hamburger");
    const menu = document.getElementById("mobileMenu");
    if(!btn || !menu) return;

    if(btn.dataset.loBound === "1") return;
    btn.dataset.loBound = "1";

    // The static hamburger uses a native popover. Switch to the enhanced
    // menu only after its localized links and bindings are ready.
    btn.removeAttribute("popovertarget");
    menu.removeAttribute("popover");

    const close = () => setHamburgerOpen(btn, menu, false);

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = menu.getAttribute("data-open") === "1";
      setHamburgerOpen(btn, menu, !isOpen);
    });

    // Let Tab move to its intended destination without leaving it covered.
    document.addEventListener("focusin", (event) => {
      if (menu.getAttribute("data-open") === "1" && !btn.contains(event.target) &&
          !menu.contains(event.target)) close();
    });

    // Close when clicking outside
    document.addEventListener("click", () => close(), { passive:true });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || menu.getAttribute("data-open") !== "1") return;
      const focusInMenu = menu.contains(document.activeElement);
      close();
      if (focusInMenu) btn.focus({preventScroll: true});
    });

    // Close when clicking an item inside
    menu.addEventListener("click", (e) => {
      const t = e.target;
      if(!t) return;
      const isLink = t.closest && t.closest("a");
      const isLangBtn = t.closest && t.closest("button.mobileLangBtn");
      if(isLink || isLangBtn) close();
    });

    // Ensure closed on init
    close();
  }

// Responsive nav without layout thrashing (avoids forced reflow warnings).
let __loNavMeasureHost = null;

function loGetNavMeasureHost(){
  try{
    if(__loNavMeasureHost && __loNavMeasureHost.isConnected) return __loNavMeasureHost;
    const host = document.createElement("div");
    host.id = "loNavMeasureHost";
    host.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;contain:layout style size;";
    document.body.appendChild(host);
    __loNavMeasureHost = host;
    return host;
  } catch(_e){
    return null;
  }
}

function loNumPx(v){
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function loOuterWidth(node){
  if(!node) return 0;
  const r = node.getBoundingClientRect();
  const cs = getComputedStyle(node);
  return r.width + loNumPx(cs.marginLeft) + loNumPx(cs.marginRight);
}

function loMeasureNav({ width, burger, wrap, hideKeys, measureWidths = true }){
  const header = document.querySelector("header");
  const host = loGetNavMeasureHost();
  if(!header || !host) return null;

  host.innerHTML = "";

  // Clone header so data attributes affect layout exactly like the real one.
  const clone = header.cloneNode(true);
  clone.querySelectorAll("iframe.loMemberMenu").forEach(node=>node.remove());

  clone.setAttribute("data-burger", burger ? "1" : "0");
  clone.setAttribute("data-brand-wrap", wrap ? "1" : "0");

  // Key elements by their id, then remove ids to avoid duplicates in the document.
  clone.querySelectorAll("[id]").forEach(n => {
    const id = n.getAttribute("id");
    if(id) n.setAttribute("data-lo-key", id);
    n.removeAttribute("id");
  });

  // Language selector has no id, give it a key.
  const cloneLang = clone.querySelector(".langSelect");
  if(cloneLang) cloneLang.setAttribute("data-lo-key", "langSelect");

  // Apply hidden state in the clone only.
  const hideSet = new Set(Array.isArray(hideKeys) ? hideKeys : []);
  const setHiddenClone = (node, hidden) => {
    if(!node) return;
    node.setAttribute("data-lo-hidden", hidden ? "1" : "0");
  };

  ["navRates","navGallery","navVoucher","navAbout","navContact","navPhilosophy","navExperiences","navBlog","navJournal"].forEach(k => {
    setHiddenClone(clone.querySelector('[data-lo-key="' + k + '"]'), hideSet.has(k));
  });
  setHiddenClone(cloneLang, hideSet.has("langSelect"));

  // Constrain width to the live nav width so scrollWidth comparison is meaningful.
  const inner = clone.querySelector(".navInner");
  if(inner) inner.style.width = String(Math.max(0, width)) + "px";

  host.appendChild(clone);

  const navInner = clone.querySelector(".navInner");
  const navLinks = clone.querySelector(".navLinks");
  if(!navInner || !navLinks) return null;

  const csLinks = getComputedStyle(navLinks);
  const gap = loNumPx(csLinks.columnGap || csLinks.gap || "0");

  const widths = measureWidths ? {
    navRates: loOuterWidth(clone.querySelector('[data-lo-key="navRates"]')),
    navGallery: loOuterWidth(clone.querySelector('[data-lo-key="navGallery"]')),
    navVoucher: loOuterWidth(clone.querySelector('[data-lo-key="navVoucher"]')),
    navAbout: loOuterWidth(clone.querySelector('[data-lo-key="navAbout"]')),
    navContact: loOuterWidth(clone.querySelector('[data-lo-key="navContact"]')),
    navPhilosophy: loOuterWidth(clone.querySelector('[data-lo-key="navPhilosophy"]')),
    navExperiences: loOuterWidth(clone.querySelector('[data-lo-key="navExperiences"]')),
    navBlog: loOuterWidth(clone.querySelector('[data-lo-key="navBlog"]')) || loOuterWidth(clone.querySelector('[data-lo-key="navJournal"]')),
    langSelect: loOuterWidth(cloneLang)
  } : {};

  const overflow = navInner.scrollWidth - navInner.clientWidth;

  host.innerHTML = "";

  return { overflow, gap, widths };
}

function applyPriorityNav(){
  const header = document.querySelector("header");
  const navInner = document.querySelector(".navInner");
  const navLinks = document.querySelector(".navLinks");
  if(!header || !navInner || !navLinks) return;

  const langSel = document.querySelector(".langSelect");
  const el = (id) => document.getElementById(id);

  const rates = el("navRates");
  const gallery = el("navGallery");
  const voucher = el("navVoucher");
  const about = el("navAbout");
  const contact = el("navContact");
  const philosophy = el("navPhilosophy");
  const experiences = el("navExperiences");
  const journal = el("navBlog") || el("navJournal");

  const links = Array.from(navLinks.querySelectorAll("a"));

  const setHidden = (node, hidden) => {
    if(!node) return;
    node.setAttribute("data-lo-hidden", hidden ? "1" : "0");
  };

  const width = Math.ceil(navInner.clientWidth || 0);
  if(width <= 0) return;

  // On compact headers the actions share one row. Stack just the two words
  // in the brand if the single-line wordmark would run into those controls.
  const compact = window.matchMedia("(max-width: 1120px)").matches;
  if(compact){
    const mobileOneLine = loMeasureNav({ width, burger:true, wrap:false, hideKeys:[], measureWidths:false });
    const shouldWrapBrand = !mobileOneLine || mobileOneLine.overflow > 1;

    header.setAttribute("data-burger", "1");
    header.setAttribute("data-brand-wrap", shouldWrapBrand ? "1" : "0");
    for(const a of links) setHidden(a, false);
    if(langSel) setHidden(langSel, false);
    return;
  }

  // 1) Try full layout (no hamburger).
  const m0 = loMeasureNav({ width, burger:false, wrap:false, hideKeys:[] });
  if(m0 && m0.overflow <= 1){
    header.setAttribute("data-brand-wrap", "0");
    header.setAttribute("data-burger", "0");
    for(const a of links) setHidden(a, false);
    if(langSel) setHidden(langSel, false);
    // When a resize exposes the inline navigation, retire any open compact menu.
    const button = el("hamburger");
    const menu = el("mobileMenu");
    if(menu && button?.getAttribute("aria-expanded") === "true"){
      const focused = menu.contains(document.activeElement) ? document.activeElement : null;
      setHamburgerOpen(button, menu, false);
      if(focused){
        const target = links.find(link => link.href === focused.href) || el("navRequest");
        target?.focus({preventScroll:true});
      }
    }
    return;
  }

  // 2) Hamburger enabled, hide low priority links as needed.
  const lowKeys = [];
  if(philosophy && philosophy.id) lowKeys.push(philosophy.id);
  if(experiences && experiences.id) lowKeys.push(experiences.id);
  if(journal && journal.id) lowKeys.push(journal.id);
  if(about && about.id) lowKeys.push(about.id);
  if(voucher && voucher.id) lowKeys.push(voucher.id);
  if(gallery && gallery.id) lowKeys.push(gallery.id);

  const m1 = loMeasureNav({ width, burger:true, wrap:false, hideKeys:[] }) || m0;
  let overflow = m1 ? m1.overflow : 0;
  const gap1 = m1 ? m1.gap : 0;
  const w1 = m1 ? m1.widths : {};

  const hide = [];
  for(const k of lowKeys){
    if(overflow <= 1) break;
    const w = w1[k] || 0;
    if(w <= 0) continue;
    hide.push(k);
    overflow -= (w + gap1);
  }

  // If it fits with burger and low priority hidden, apply.
  if(overflow <= 1){
    header.setAttribute("data-burger", "1");
    header.setAttribute("data-brand-wrap", "0");
    for(const a of links) setHidden(a, hide.includes(a.id));
    if(langSel) setHidden(langSel, false);
    return;
  }

  // 3) Allow brand wrap, then hide language selector, Contact, Rates if still needed.
  const m2 = loMeasureNav({ width, burger:true, wrap:true, hideKeys:hide });
  let overflow2 = m2 ? m2.overflow : overflow;
  const gap2 = m2 ? m2.gap : gap1;
  const w2 = m2 ? m2.widths : w1;

  const moreKeys = ["langSelect"];
  if(contact && contact.id) moreKeys.push(contact.id);
  if(rates && rates.id) moreKeys.push(rates.id);

  for(const k of moreKeys){
    if(overflow2 <= 1) break;
    const w = w2[k] || 0;
    if(w <= 0) continue;
    hide.push(k);
    overflow2 -= (w + gap2);
  }

  // Final confirmation, and last resort if still overflowing.
  const mFinal = loMeasureNav({ width, burger:true, wrap:true, hideKeys:hide });
  if(mFinal && mFinal.overflow > 1){
    for(const k of moreKeys){
      if(!hide.includes(k)) hide.push(k);
    }
  }

  header.setAttribute("data-burger", "1");
  header.setAttribute("data-brand-wrap", "1");

  for(const a of links) setHidden(a, hide.includes(a.id));
  if(langSel) setHidden(langSel, hide.includes("langSelect"));
}

// Shared planning links carry the selected vehicle in the fragment, before any section ID.
const aboutPaths = new Set(['/ueber-uns', '/en/about-us', '/it/chi-siamo']);
const fleetPaths = new Set(['/', '/en/', '/it/', '/preise', '/en/pricing', '/it/pricing', '/galerie', '/en/gallery', '/it/galleria', '/ferrari-gutschein-zuerich', '/en/ferrari-gift-voucher-zurich', '/it/buono-regalo-ferrari-zurigo', '/philosophie', '/en/philosophy', '/it/philosophy',
    '/en/experiences', '/en/ferrari-wedding-car-rental-zurich', '/en/ferrari-corporate-event-rental-zurich',
    '/en/ferrari-birthday-rental-zurich', '/it/experiences', '/erlebnisse',
    '/it/noleggio-ferrari-matrimonio-zurigo', '/it/noleggio-ferrari-evento-aziendale-zurigo', '/it/noleggio-ferrari-compleanno-zurigo',
    '/ferrari-mieten-hochzeit-zuerich', '/ferrari-mieten-geburtstag-zuerich', '/ferrari-mieten-firmenanlass-zuerich',
    '/de/alpenpaesse-sportwagen-touren', '/en/supercar-alpine-routes', '/it/itinerari-alpini-supercar', '/en/ferrari-photoshoot-rental-zurich', '/ferrari-mieten-fotoshooting-zuerich', '/it/noleggio-ferrari-fotoshooting-zurigo']);
const regionalFleetPaths = new Set(["/standorte", "/en/locations", "/it/locations", "/ferrari-mieten-uster", "/ferrari-mieten-zuerich-flughafen", "/ferrari-mieten-winterthur", "/en/ferrari-rental-naenikon", "/en/ferrari-rental-zurich-airport", "/en/ferrari-rental-winterthur", "/it/noleggio-ferrari-uster", "/it/noleggio-ferrari-aeroporto-zurigo", "/it/noleggio-ferrari-winterthur", "/ferrari-mieten-zug", "/ferrari-mieten-aargau", "/ferrari-mieten-luzern", "/ferrari-mieten-st-gallen", "/ferrari-mieten-bern", "/ferrari-mieten-biel", "/ferrari-mieten-basel", "/ferrari-mieten-solothurn", "/ferrari-mieten-chur", "/ferrari-mieten-davos", "/ferrari-mieten-andermatt", "/en/ferrari-rental-zug", "/en/ferrari-rental-aargau", "/en/ferrari-rental-lucerne", "/en/ferrari-rental-st-gallen", "/en/ferrari-rental-bern", "/en/ferrari-rental-biel", "/en/ferrari-rental-basel", "/en/ferrari-rental-solothurn", "/en/ferrari-rental-chur", "/en/ferrari-rental-davos", "/en/ferrari-rental-andermatt", "/it/noleggio-ferrari-zugo", "/it/noleggio-ferrari-argovia", "/it/noleggio-ferrari-lucerna", "/it/noleggio-ferrari-san-gallo", "/it/noleggio-ferrari-berna", "/it/noleggio-ferrari-bienne", "/it/noleggio-ferrari-basilea", "/it/noleggio-ferrari-soletta", "/it/noleggio-ferrari-coira", "/it/noleggio-ferrari-davos", "/it/noleggio-ferrari-andermatt", "/ferrari-mieten-schweiz", "/en/ferrari-rental-switzerland", "/it/noleggio-ferrari-svizzera"]);
function planningModel(){
  if(document.documentElement.dataset.regionModel) return document.documentElement.dataset.regionModel;
  if (window.LOFleet) return window.LOFleet.current();
  // A model-specific page switches cars by following the other vehicle's URL.
  // A legacy query must never repaint its menu or change the car on its CTAs.
  if (new URLSearchParams(location.search).get('car') === 'portofino') {
    const ownChoice = document.querySelector('header [data-car-choice="458"]');
    if (ownChoice?.pathname === location.pathname) return '458';
  }
  return /portofino/.test(location.pathname) || new URLSearchParams(location.search).get("car") === "portofino" ? "portofino" : "458";
}
function initPlanningLinks(){
  if (window.__loPlanningLinks) return;
  window.__loPlanningLinks = true;
  const sources = new WeakMap();
  function update(link){
    const raw = link.getAttribute("href");
    if (!raw || link.hasAttribute("data-model-link")) return;
    const prev = sources.get(link);
    const original = prev?.rendered === raw ? prev.original : raw;
    let url;
    try { url = new URL(original, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    let target = original;
    if (window.LOFleet && /^(?:\/|#|https:\/\/luxuryobsession\.ch\/)/.test(original) && !/^#(?:458|portofino)(?:$|\/)/.test(url.hash)) {
      target = window.LOFleet.route(original, planningModel());
    }
    if (planningModel() === "portofino"){
      // Carry a real vehicle selection through About, never a model inferred from an article slug.
      const aboutLink = aboutPaths.has(url.pathname) && !window.LO_IS_ADS_LANDING &&
        (window.LOFleet || document.documentElement.dataset.regionModel);
      if (regionalFleetPaths.has(url.pathname) || aboutLink){
        url.searchParams.delete("car");
        if (!/^#(?:458|portofino)(?:$|\/)/.test(url.hash)) {
          url.hash = "portofino" + (url.hash ? "/" + url.hash.slice(1) : "");
        }
        target = url.pathname + url.search + url.hash;
      } else if (!window.LOFleet && fleetPaths.has(url.pathname) && !/^#(?:458|portofino)(?:$|\/)/.test(url.hash)){
        url.hash = "portofino" + (url.hash ? "/" + url.hash.slice(1) : "");
        target = url.pathname + url.search + url.hash;
      }
    }
    sources.set(link, {original, rendered:target});
    if (target !== raw) link.setAttribute("href", target);
  }
  const updateAll = () => document.querySelectorAll("a[href]").forEach(update);
  updateAll();
  document.addEventListener("lo:modelchange", updateAll);
  new MutationObserver(records => {
    for (const record of records){
      if (record.type === "attributes") update(record.target);
      for (const node of record.addedNodes){
        if (node.nodeType !== 1) continue;
        if (node.matches("a[href]")) update(node);
        node.querySelectorAll("a[href]").forEach(update);
      }
    }
  }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:["href"]});
}
document.addEventListener("DOMContentLoaded", initPlanningLinks);

// The consent gate controls site-wide coverage, including organic and referral visits.
document.addEventListener("DOMContentLoaded", () => {
  function loadClarityJourney() {
    if (!window.__LO_CONSENT__?.clarityAllowed?.()) return;
    document.removeEventListener("lo:clarityready", loadClarityJourney);
    import("/assets/lo.clarity-journey.js?v=776be0a12977")
      .then(module => module.initClarityJourney(planningModel))
      .catch(() => {});
  }
  document.addEventListener("lo:clarityready", loadClarityJourney);
  loadClarityJourney();
});
function initAnalyticsEvents(){
  if(window.__loAnalyticsEventsBound === true) return;
  window.__loAnalyticsEventsBound = true;

  const meta = document.querySelector('link[rel="canonical"][href], meta[property="og:url"][content]');
  const published = meta && new URL(meta.href || meta.content, location.origin);
  const pagePath = published?.origin === "https://luxuryobsession.ch" ? published.pathname : null;

  function sendLoEvent(eventName, params){
    if(typeof window.gtag !== "function" || !window.__LO_CONSENT__?.googleAllowed?.()) return;

    // The consent layer vets Google's native page and campaign attribution.
    // Custom events carry only the published path and fixed commercial labels.
    const payload = Object.assign({
      ...(pagePath ? {page_path: pagePath} : {}),
      language: getLang(),
      transport_type: "beacon"
    }, params || {});

    window.gtag("event", eventName, payload);
  }

  const knownControls = new Set(["btnWhatsApp", "contactWhatsApp", "btnCall", "contactPhone", "btnEmail", "contactEmail", "btnOpenMaps", "navRequest", "showcaseCta", "ctaRequest", "navRates", "ctaPricing", "navGallery"]);
  function publicDestination(url){
    if(url.origin !== location.origin || url.username || url.password) return null;
    const path = url.pathname;
    if(path === pagePath || fleetPaths.has(path) || regionalFleetPaths.has(path)) return "https://luxuryobsession.ch" + path;
    return null;
  }

  // Voucher contacts are buttons. Listen after the date validator and never
  // read the personalised message or the generated WhatsApp / email URL.
  for (const [id, name] of [["gift-whatsapp", "whatsapp_click"], ["gift-email", "email_click"]]) {
    document.getElementById(id)?.addEventListener("click", event => {
      if (!event.isTrusted || event.defaultPrevented) return;
      sendLoEvent(name, {
        link_id: id,
        vehicle_model: planningModel() === "portofino" ? "Ferrari Portofino" : "Ferrari 458 Italia",
        enquiry_type: "voucher"
      });
    });
  }

  document.addEventListener("click", function(event){
    const link = event.target.closest && event.target.closest("a");
    if(!link) return;

    const hrefRaw = link.getAttribute("href") || "";
    const href = hrefRaw.toLowerCase();
    const id = link.id || "";
    const destination = new URL(link.href, location.href);
    const action = destination.hash.slice(1).replace(/^(458|portofino)\/?/, "");
    const vehicle = /^#(458|portofino)(?:$|\/)/.exec(destination.hash)?.[1] || planningModel();

    const params = {
      vehicle_model: vehicle === "458" ? "Ferrari 458 Italia" : "Ferrari Portofino",
      enquiry_type: /gift|gutschein|buono/.test(destination.pathname + location.pathname + action) ? "voucher" : "rental",
      ...(knownControls.has(id) ? {link_id: id} : {})
    };

    const isWhatsApp =
      id === "btnWhatsApp" ||
      id === "contactWhatsApp" ||
      href.includes("wa.me/") ||
      href.includes("whatsapp.com");

    if(isWhatsApp){
      sendLoEvent("whatsapp_click", params);
      return;
    }

    const isPhone =
      id === "btnCall" ||
      id === "contactPhone" ||
      href.startsWith("tel:");

    if(isPhone){
      sendLoEvent("phone_click", params);
      return;
    }

    const isEmail =
      id === "btnEmail" ||
      id === "contactEmail" ||
      href.startsWith("mailto:");

    if(isEmail){
      sendLoEvent("email_click", params);
      return;
    }

    const isDirections =
      id === "btnOpenMaps" ||
      href.includes("maps.app.goo.gl") ||
      href.includes("google.com/maps");

    if(isDirections){
      sendLoEvent("directions_click", params);
      return;
    }

    const publicUrl = publicDestination(destination);
    if (publicUrl) params.link_url = publicUrl;

    const isRequestCta =
      id === "navRequest" ||
      id === "showcaseCta" ||
      id === "ctaRequest" ||
      href === "#request" ||
      /^(?:gift-request|request)(?:$|-)/.test(action);

    if(isRequestCta){
      sendLoEvent("request_cta_click", params);
      return;
    }

    const isPricing =
      id === "navRates" ||
      id === "ctaPricing" ||
      (action === "pricing" && destination.origin === location.origin && destination.pathname === location.pathname) ||
      /\/(?:preise|pricing)\/?$/.test(destination.pathname) ||
      href.includes("pricing.html");

    if(isPricing){
      sendLoEvent("pricing_click", params);
      return;
    }

    const isGallery =
      id === "navGallery" ||
      href.includes("gallerytitle") ||
      /\/(?:galerie|gallery|galleria)\/?$/.test(destination.pathname) ||
      href.includes("gallery.html");

    if(isGallery){
      sendLoEvent("gallery_click", params);
      return;
    }
  }, true);

  document.addEventListener("submit", function(event){
    const form = event.target;
    if(!form || !["quoteForm","gift-form"].includes(form.id)) return;
    if(form.querySelector('button[type="submit"]:disabled')) return;

    if(typeof form.checkValidity === "function" && !form.checkValidity()) return;

    const gift = form.id === "gift-form";
    const name = form.elements.namedItem("full_name");
    const email = form.elements.namedItem("email");
    const pkg = document.getElementById(gift ? "gift-package" : "packageId");

    if(!name || !email || !pkg) return;
    // The voucher's first option ("Help me choose") has an empty HTML value.
    const packageId = gift && pkg.selectedIndex === 0 && pkg.value === "" ? "RECOMMEND" : pkg.value;
    if(!name.value.trim() || !email.value.trim() || !packageId.trim()) return;

    sendLoEvent("request_form_submit", {
      form_id: form.id,
      vehicle_model: planningModel() === "portofino" ? "Ferrari Portofino" : "Ferrari 458 Italia",
      enquiry_type: gift ? "voucher" : "rental",
      ...((window.LOVehicleRates?.[planningModel()]?.some(rate => rate.id === packageId) ||
        packageId === "RECOMMEND" || (gift && packageId === "AMOUNT")) ? {package_id: packageId} : {})
    });
  }, true);
}

function applyNavigationOverrides(){
    const pairs = [
      ["navRates", "LO_NAV_RATES_URL"],
      ["navRequest", "LO_NAV_REQUEST_URL"],
      ["ctaPricing", "LO_CTA_PRICING_URL"]
    ];
    for(const [id, key] of pairs){
      const value = window[key];
      if(typeof value !== "string" || !value) continue;
      const node = document.getElementById(id);
      if(node) node.setAttribute("href", value);
    }
  }

let loNavSchedule = null;
let loNavLanguage = "de";
let loNavFontRevision = 0;
let loNavLayoutKey = "";
function initSharedUI
(lang){
    const effectiveLang = lang || getLang();

    ensureMemberLinks();
    try{ loRewriteInternalLinks(effectiveLang); } catch(_e) {}
    try{ simplifyPrimaryNav(effectiveLang); } catch(_e) {}

    // Keep the Experiences label consistent with the homepage without rewriting every page.
    try{
      const experiencesLabel = { en: "Experiences", de: "Anlässe", it: "Esperienze" }[effectiveLang];
      const navExperiences = document.getElementById("navExperiences");
      if(navExperiences && experiencesLabel) navExperiences.textContent = experiencesLabel;
    } catch(_e) {}

    splitBrandWords();
    promoteRequest();
    initCarMenu();
    applyNavigationOverrides();

    initLangMenu(effectiveLang);
    initFooterYear();
    initFooterLegalLinks(effectiveLang);

    buildMobileMenu(effectiveLang);
    initHamburger();
    initAccountMenu();
    initAnalyticsEvents();
    initMobileOccasionAccordion();


loNavLanguage = effectiveLang;
if(loNavSchedule){loNavSchedule();return;}

// Apply mode after fonts and translated text settle
let __loNavScheduled = false;
const schedule = () => {
  if(__loNavScheduled) return;
  __loNavScheduled = true;
  window.requestAnimationFrame(() => {
    __loNavScheduled = false;
    const nav = document.querySelector(".navInner");
    const links = document.querySelector(".navLinks");
    const right = document.querySelector(".navRight");
    const key = JSON.stringify([nav && nav.clientWidth, window.innerWidth,
      loNavLanguage, loNavFontRevision, links && links.textContent,
      right && right.textContent]);
    if(key !== loNavLayoutKey){
      applyPriorityNav();
      loNavLayoutKey = key;
    }
    buildMobileMenu(loNavLanguage);
  });
};

// Run now
loNavSchedule=schedule;
schedule();

// Re run on resize (debounced via rAF)
window.addEventListener("resize", schedule, { passive:true });

// Observe header size changes when available (captures font swaps and layout changes)
if("ResizeObserver" in window){
  try{
    const ro = new ResizeObserver(() => schedule());
    const h = document.querySelector("header");
    if(h) ro.observe(h);
  } catch(_e) {}
}

// Re run after fonts load (Cinzel changes width)
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(() => {loNavFontRevision++;schedule();}).catch(() => {});
  document.fonts.addEventListener?.("loadingdone", () => {loNavFontRevision++;schedule();});
}

// Page controllers update the main header links when a car or package changes.
const navInner = document.querySelector(".navInner");
if(navInner){
  const mo = new MutationObserver(records => {
    for(const record of records){
      if(record.type !== "attributes"){
        schedule();
        continue;
      }
      const copy = mobileNavCopies.get(record.target);
      if(!copy) continue;
      const href = record.target.getAttribute("href");
      if(href === null) copy.removeAttribute("href");
      else if(copy.getAttribute("href") !== href) copy.setAttribute("href", href);
    }
  });
  mo.observe(navInner, { subtree:true, childList:true, characterData:true,
    attributes:true, attributeFilter:["href"] });
}
  }

  // After Tab, reveal a control hidden by the sticky header. Leave native
  // section links, package navigation and nested scrolling areas alone.
  document.addEventListener("keydown", event => {
    if (event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const previous = document.activeElement;
    requestAnimationFrame(() => {
      const target = document.activeElement;
      if (target === previous || !target?.closest("main, footer") ||
          target.closest('dialog, [role="dialog"], [popover]')) return;
      const header = document.querySelector("body > header");
      if (!header) return;
      const edge = header.getBoundingClientRect().bottom;
      const rect = target.getBoundingClientRect();
      // Include the field label when both fit in the visible space.
      const label = target.labels?.[0]?.getBoundingClientRect();
      const top = label?.height && rect.bottom - label.top <= window.innerHeight - edge - 16
        ? Math.min(rect.top, label.top) : rect.top;
      if (edge > 0 && rect.bottom > 0 && top < edge + 8) {
        window.scrollBy({top: top - edge - 8, behavior: "instant"});
      }
    });
  });

  // WebKit does not consistently scroll a focused table or scroll-snap gallery
  // on the first arrow press. Let nested links and controls keep their own keys.
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const region = event.target;
    if (!(region instanceof HTMLElement) || region.tabIndex !== 0 ||
        !region.matches(".tableWrap, .modelGallery, .ratesPreviewGrid, table.seoTable") ||
        region.scrollWidth <= region.clientWidth) return;
    const step = region.matches(".modelGallery, .ratesPreviewGrid") ? region.clientWidth : 48;
    event.preventDefault();
    region.scrollBy({ left: event.key === "ArrowRight" ? step : -step, behavior: "instant" });
  });

  // Auto init
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", () => initSharedUI(), { once:true });
  } else {
    initSharedUI();
  }

  // Public API used by page scripts
  window.__LO__ = {
    getLang,
    setLang,
    buildUrl,
    canonicalInternalHref: loCanonicalInternalHref,
    withAttributionParams,
    registerBookingHash,
    initLangMenu,
    initFooterYear,
    initFooterLegalLinks,
    initHamburger,
    initSharedUI
  };
})();
