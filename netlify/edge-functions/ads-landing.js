import {offers} from '../../scripts/paid-entry-offers.mjs';
import {campaignOffers} from '../../scripts/paid-rental.mjs';
import {weddingSources, renderPaidWedding} from '../../scripts/paid-wedding.mjs';
import {voucherSource, renderPaidGift} from '../../scripts/paid-gift.mjs';

const LANGUAGE_URLS_BY_MODE = {
  rental: {
    de: "/ads/ferrari-mieten-zuerich",
    en: "/en/ads/ferrari-rental-zurich",
    it: "/it/ads/noleggio-ferrari-zurigo",
  },
  switzerland: {
    de: "/ads/ferrari-mieten-schweiz",
    en: "/en/ads/ferrari-rental-switzerland",
    it: "/it/ads/noleggio-ferrari-svizzera",
  },
  drive: {
    de: "/ads/ferrari-selber-fahren",
    en: "/en/ads/drive-a-ferrari-switzerland",
    it: "/it/ads/guidare-una-ferrari-svizzera",
  },
  wedding: {
    de: "/ads/ferrari-mieten-hochzeit-zuerich",
    en: "/en/ads/ferrari-wedding-car-rental-zurich",
    it: "/it/ads/noleggio-ferrari-matrimonio-zurigo",
  },
  gift: {
    de: "/ads/ferrari-gutschein-zuerich",
    en: "/en/ads/ferrari-gift-voucher-zurich",
    it: "/it/ads/buono-regalo-ferrari-zurigo",
  },

};

const CITY_CONFIG = {
  luzern: {
    delivery: 190,
    pickup: "LUCERNE",
    names: { de: "Luzern", en: "Lucerne", it: "Lucerna" },
    locative: { de: "in Luzern", en: "in Lucerne", it: "a Lucerna" },
    deliveryPhrase: { de: "nach Luzern", en: "to Lucerne", it: "a Lucerna" },
    slugs: { de: "ferrari-mieten-luzern", en: "ferrari-rental-lucerne", it: "noleggio-ferrari-lucerna" },
  },
  aargau: {
    delivery: 140,
    pickup: "AARGAU",
    names: { de: "Aargau", en: "Aargau", it: "Argovia" },
    locative: { de: "im Aargau", en: "in Aargau", it: "in Argovia" },
    handover: {
      names: { de: "Aarau", en: "Aarau", it: "Aarau" },
      locative: { de: "im Raum Aarau", en: "in the Aarau area", it: "nella zona di Aarau" },
    },
    deliveryPhrase: { de: "in den Raum Aarau", en: "to the Aarau area", it: "nella zona di Aarau" },
    slugs: { de: "ferrari-mieten-aargau", en: "ferrari-rental-aargau", it: "noleggio-ferrari-argovia" },
  },
  bern: {
    delivery: 290,
    pickup: "BERN",
    names: { de: "Bern", en: "Bern", it: "Berna" },
    locative: { de: "in Bern", en: "in Bern", it: "a Berna" },
    deliveryPhrase: { de: "nach Bern", en: "to Bern", it: "a Berna" },
    slugs: { de: "ferrari-mieten-bern", en: "ferrari-rental-bern", it: "noleggio-ferrari-berna" },
  },
  basel: {
    delivery: 290,
    pickup: "BASEL",
    names: { de: "Basel", en: "Basel", it: "Basilea" },
    locative: { de: "in Basel", en: "in Basel", it: "a Basilea" },
    deliveryPhrase: { de: "nach Basel", en: "to Basel", it: "a Basilea" },
    slugs: { de: "ferrari-mieten-basel", en: "ferrari-rental-basel", it: "noleggio-ferrari-basilea" },
  },
  st_gallen: {
    delivery: 190,
    pickup: "ST_GALLEN",
    names: { de: "St. Gallen", en: "St. Gallen", it: "San Gallo" },
    locative: { de: "in St. Gallen", en: "in St. Gallen", it: "a San Gallo" },
    deliveryPhrase: { de: "nach St. Gallen", en: "to St. Gallen", it: "a San Gallo" },
    slugs: { de: "ferrari-mieten-st-gallen", en: "ferrari-rental-st-gallen", it: "noleggio-ferrari-san-gallo" },
  },
  zug: {
    delivery: 140,
    pickup: "ZUG",
    names: { de: "Zug", en: "Zug", it: "Zugo" },
    locative: { de: "in Zug", en: "in Zug", it: "a Zugo" },
    deliveryPhrase: { de: "nach Zug", en: "to Zug", it: "a Zugo" },
    slugs: { de: "ferrari-mieten-zug", en: "ferrari-rental-zug", it: "noleggio-ferrari-zugo" },
  },
};

const ROUTES = {
  "/ads/ferrari-mieten-zuerich": { lang: "de", mode: "rental", source: "/", home: "/", languageUrls: LANGUAGE_URLS_BY_MODE.rental },
  "/en/ads/ferrari-rental-zurich": { lang: "en", mode: "rental", source: "/en/", home: "/en/", languageUrls: LANGUAGE_URLS_BY_MODE.rental },
  "/it/ads/noleggio-ferrari-zurigo": { lang: "it", mode: "rental", source: "/it/", home: "/it/", languageUrls: LANGUAGE_URLS_BY_MODE.rental },

  "/ads/ferrari-mieten-schweiz": { lang: "de", mode: "switzerland", source: "/", home: "/", languageUrls: LANGUAGE_URLS_BY_MODE.switzerland },
  "/en/ads/ferrari-rental-switzerland": { lang: "en", mode: "switzerland", source: "/en/", home: "/en/", languageUrls: LANGUAGE_URLS_BY_MODE.switzerland },
  "/it/ads/noleggio-ferrari-svizzera": { lang: "it", mode: "switzerland", source: "/it/", home: "/it/", languageUrls: LANGUAGE_URLS_BY_MODE.switzerland },

  "/ads/ferrari-selber-fahren": { lang: "de", mode: "drive", source: "/", home: "/", languageUrls: LANGUAGE_URLS_BY_MODE.drive },
  "/en/ads/drive-a-ferrari-switzerland": { lang: "en", mode: "drive", source: "/en/", home: "/en/", languageUrls: LANGUAGE_URLS_BY_MODE.drive },
  "/it/ads/guidare-una-ferrari-svizzera": { lang: "it", mode: "drive", source: "/it/", home: "/it/", languageUrls: LANGUAGE_URLS_BY_MODE.drive },

  "/ads/ferrari-mieten-hochzeit-zuerich": { lang: "de", mode: "wedding", source: "/", home: "/", languageUrls: LANGUAGE_URLS_BY_MODE.wedding },
  "/en/ads/ferrari-wedding-car-rental-zurich": { lang: "en", mode: "wedding", source: "/en/", home: "/en/", languageUrls: LANGUAGE_URLS_BY_MODE.wedding },
  "/it/ads/noleggio-ferrari-matrimonio-zurigo": { lang: "it", mode: "wedding", source: "/it/", home: "/it/", languageUrls: LANGUAGE_URLS_BY_MODE.wedding },

  "/ads/ferrari-gutschein-zuerich": { lang: "de", mode: "gift", source: "/", home: "/", languageUrls: LANGUAGE_URLS_BY_MODE.gift },
  "/en/ads/ferrari-gift-voucher-zurich": { lang: "en", mode: "gift", source: "/en/", home: "/en/", languageUrls: LANGUAGE_URLS_BY_MODE.gift },
  "/it/ads/buono-regalo-ferrari-zurigo": { lang: "it", mode: "gift", source: "/it/", home: "/it/", languageUrls: LANGUAGE_URLS_BY_MODE.gift },

};

function cityLanguageUrls(city) {
  return {
    de: `/ads/${city.slugs.de}`,
    en: `/en/ads/${city.slugs.en}`,
    it: `/it/ads/${city.slugs.it}`,
  };
}

for (const [cityKey, city] of Object.entries(CITY_CONFIG)) {
  const languageUrls = cityLanguageUrls(city);
  ROUTES[languageUrls.de] = { lang: "de", mode: "city", city: cityKey, source: "/", home: "/", defaultPickup: city.pickup, languageUrls };
  ROUTES[languageUrls.en] = { lang: "en", mode: "city", city: cityKey, source: "/en/", home: "/en/", defaultPickup: city.pickup, languageUrls };
  ROUTES[languageUrls.it] = { lang: "it", mode: "city", city: cityKey, source: "/it/", home: "/it/", defaultPickup: city.pickup, languageUrls };
}

const COPY = {
  de: {
    requestTitle: "Ferrari in Zürich anfragen",
    requestSub: "Sende Wunschdatum, Uhrzeit und Abholort. Wir bestätigen Verfügbarkeit, Preis und Details persönlich.",
    faqSub: "Antworten zur Ferrari Vermietung und zum Ferrari mieten in Zürich.",
  },
  en: {
    requestTitle: "Request your Ferrari in Zurich",
    requestSub: "Send your preferred date, time and pickup location. We confirm availability, price and details personally.",
    faqSub: "Answers about renting a Ferrari and Ferrari rental in Zurich.",
  },
  it: {
    requestTitle: "Richiedi la Ferrari a Zurigo",
    requestSub: "Indicaci data, orario e luogo di ritiro preferiti. Confermiamo personalmente disponibilità, prezzo e dettagli.",
    faqSub: "Risposte sul noleggio Ferrari e su come noleggiare una Ferrari a Zurigo.",
  },
};

const SWITZERLAND_COPY = {
  de: {
    requestTitle: "Ferrari Miete in der Schweiz anfragen",
    requestSub: "Wähle Tarif, Datum, Uhrzeit und Übergabeort. Wir bestätigen Verfügbarkeit, Gesamtpreis und Übergabedetails persönlich.",
    pickupTitle: "Abholung & Lieferung in der Schweiz",
    pickupNote: "Die Abholung in Nänikon ist inbegriffen. Regionale Übergaben kosten ab CHF 140. Für Zürich Flughafen, Zürich und Winterthur gelten je nach Mietpaket eigene Tarife.",
    faqSub: "Antworten zur Ferrari Vermietung, Abholung und Lieferung in der Schweiz.",
    faqQ7: "Wo kann ich den Ferrari in der Schweiz übernehmen?",
    faqA7: "Die Hauptabholung in Nänikon nahe Zürich ist kostenlos. Die Lieferung nach Zug und in den Raum Aarau kostet CHF 140, nach Luzern und St. Gallen CHF 190; nach Bern, Basel und Chur CHF 290. Weitere Orte prüfen wir auf Anfrage.",
  },
  en: {
    requestTitle: "Request your Ferrari rental in Switzerland",
    requestSub: "Choose your rate, date, time and handover location. We confirm availability, total price and handover details personally.",
    pickupTitle: "Pickup & delivery in Switzerland",
    pickupNote: "Pickup in Nänikon is included. Regional handover starts at CHF 140. Zurich Airport, Zurich and Winterthur have separate rates depending on the rental package.",
    faqSub: "Answers about Ferrari rental, pickup and delivery in Switzerland.",
    faqQ7: "Where can I collect the Ferrari in Switzerland?",
    faqA7: "Main pickup in Nänikon near Zurich is free. Delivery to Zug and the Aarau area costs CHF 140, and to Lucerne and St. Gallen CHF 190; delivery to Bern, Basel and Chur costs CHF 290. We can review other locations on request.",
  },
  it: {
    requestTitle: "Richiedi il noleggio Ferrari in Svizzera",
    requestSub: "Scegli tariffa, data, orario e luogo di consegna. Confermiamo personalmente disponibilità, prezzo totale e dettagli.",
    pickupTitle: "Ritiro & consegna in Svizzera",
    pickupNote: "Il ritiro a Nänikon è incluso. La consegna nelle altre regioni parte da CHF 140. Per Zurigo, Winterthur e l’aeroporto di Zurigo la tariffa dipende dal pacchetto scelto.",
    faqSub: "Risposte sul noleggio Ferrari, il ritiro e la consegna in Svizzera.",
    faqQ7: "Dove posso ritirare la Ferrari in Svizzera?",
    faqA7: "Il ritiro principale a Nänikon vicino a Zurigo è gratuito. La consegna a Zugo e nella zona di Aarau costa CHF 140, a Lucerna e San Gallo CHF 190; a Berna, Basilea e Coira CHF 290. Valutiamo altre località su richiesta.",
  },
};

const DRIVE_COPY = {
  de: {
    requestTitle: "Termin zum Ferrari selber fahren anfragen",
    requestSub: "Sende Wunschdatum, Uhrzeit, Paket und Abholort. Wir bestätigen Verfügbarkeit und alle Bedingungen persönlich.",
    formTitle: "Deine Ferrari-Fahrt",
    notesHint: "Gewünschte Route, Anlass und weitere Fragen zu deiner Ferrari-Fahrt",
    faqSub: "Antworten zum Ferrari selber fahren, zur Übergabe und zu den Voraussetzungen.",
    faqQ1: "Fahre ich den Ferrari selbst?",
    faqA1: "Ja. Du mietest den Ferrari als Selbstfahrer und sitzt selbst am Steuer. Vor der Abfahrt erhältst du eine persönliche Übergabe und Einweisung.",
  },
  en: {
    requestTitle: "Request a date to drive the Ferrari",
    requestSub: "Send your preferred date, time, package and pickup location. We confirm availability and all terms personally.",
    formTitle: "Your Ferrari drive",
    notesHint: "Preferred route, occasion and any questions about your Ferrari drive",
    faqSub: "Answers about driving the Ferrari yourself, the handover and driver requirements.",
    faqQ1: "Do I drive the Ferrari myself?",
    faqA1: "Yes. You rent the Ferrari as a self-drive vehicle and sit behind the wheel yourself. Before departure, you receive a personal handover and briefing.",
  },
  it: {
    requestTitle: "Richiedi una data per guidare la Ferrari",
    requestSub: "Indicaci data, orario, pacchetto e luogo di ritiro. Confermiamo personalmente disponibilità e condizioni.",
    formTitle: "La tua guida Ferrari",
    notesHint: "Percorso desiderato, occasione e domande sulla tua guida Ferrari",
    faqSub: "Risposte su come guidare la Ferrari, sulla consegna e sui requisiti del conducente.",
    faqQ1: "Guido personalmente la Ferrari?",
    faqA1: "Sì. Noleggi la Ferrari come vettura self-drive e sei tu al volante. Prima della partenza ricevi la consegna e un briefing personale.",
  },
};

const WEDDING_COPY = {
  de: {
    requestTitle: "Ferrari für eure Hochzeit anfragen",
    requestSub: "Nennt uns euer Hochzeitsdatum, die gewünschte Uhrzeit und den Ort. Wir bestätigen die Verfügbarkeit und stimmen die Übergabe mit euch ab.",
    formTitle: "Eure Hochzeitsanfrage",
    directBody: "Wenn ihr uns lieber schreibt oder anruft, helfen wir euch persönlich.",
    carNote: "Bei der Übergabe in Nänikon zeigen wir euch den Ferrari in Ruhe. Datum, Paket und Preis bestätigen wir euch persönlich.",
    notesHint: "Location, Ablauf, gewünschte Nutzung (Ankunft, Fotos, Fahrt) und weitere Wünsche",
    faqSub: "Antworten zur Ferrari Miete als Hochzeitsauto in Zürich.",
    faqQ1: "Kann ich den Ferrari als Hochzeitsauto selbst fahren?",
    faqA1: "Ja. Der Ferrari wird als Selbstfahrer-Mietwagen übergeben. Die fahrende Person muss die Mietbedingungen erfüllen und erhält vor der Fahrt eine persönliche Einweisung.",
  },
  en: {
    requestTitle: "Request the Ferrari for your wedding",
    requestSub: "Send your wedding date, preferred time, venue and planned use. We confirm availability and coordinate the handover personally with you.",
    formTitle: "Your wedding request",
    notesHint: "Venue, schedule, planned use (arrival, photos, drive) and any special wishes",
    faqSub: "Answers about renting the Ferrari as a wedding car in Zurich.",
    faqQ1: "Can I drive the Ferrari wedding car myself?",
    faqA1: "Yes. The Ferrari is handed over as a self-drive rental. The driver must meet the rental requirements and receives a personal briefing before departure.",
  },
  it: {
    requestTitle: "Richiedete la Ferrari per il vostro matrimonio",
    requestSub: "Indicate la data, l’orario e il luogo del matrimonio. Vi confermiamo la disponibilità e concordiamo con voi la consegna.",
    formTitle: "La vostra richiesta per il matrimonio",
    directBody: "Se preferite scriverci o chiamarci, siamo a vostra disposizione.",
    carNote: "Alla consegna a Nänikon vi mostriamo i comandi della Ferrari con calma. Vi confermiamo personalmente data, pacchetto e prezzo.",
    notesHint: "Location, programma, utilizzo previsto (arrivo, foto, guida) e richieste particolari",
    faqSub: "Risposte sul noleggio della Ferrari come auto per matrimonio a Zurigo.",
    faqQ1: "Posso guidare personalmente la Ferrari per il matrimonio?",
    faqA1: "Sì. La Ferrari viene consegnata come vettura self-drive. Il conducente deve soddisfare i requisiti di noleggio e riceve un briefing personale prima della partenza.",
  },
};

function buildCityCopy(lang, city) {
  const handover = city.handover || city;
  const name = handover.names[lang];
  const locative = handover.locative[lang];
  const deliveryPhrase = city.deliveryPhrase[lang];
  const fee = city.delivery;

  if (lang === "de") {
    return {
      requestTitle: `Ferrari ${locative} anfragen`,
      requestSub: `${name} ist im Formular als Übergabeort vorausgewählt. Wähle Tarif, Datum und Uhrzeit; die Lieferkosten betragen CHF ${fee}.`,
      pickupTitle: "Abholung & Lieferung",
      pickupNote: `Hauptabholung nahe Zürich. Lieferung ${deliveryPhrase}: CHF ${fee}.`,
      faqSub: `Häufige Fragen zur Ferrari Miete ${locative}.`,
      faqQ7: `Was kostet die Lieferung ${deliveryPhrase}?`,
      faqA7: `Die hier gezeigten Preise für die Übergabe ${locative} enthalten die Liefergebühr von CHF ${fee} bereits. Bei Abholung in Nänikon entfällt sie.`,
    };
  }

  if (lang === "it") {
    return {
      requestTitle: `Richiedi la Ferrari ${locative}`,
      requestSub: `${name} è preselezionata nel modulo come luogo di consegna. Scegli tariffa, data e orario; il costo di consegna è CHF ${fee}.`,
      pickupTitle: "Ritiro & consegna",
      pickupNote: `Ritiro principale vicino a Zurigo. Consegna ${deliveryPhrase}: CHF ${fee}.`,
      faqSub: `Domande frequenti sul noleggio Ferrari ${locative}.`,
      faqQ7: `Quanto costa la consegna ${deliveryPhrase}?`,
      faqA7: `I prezzi indicati per il ritiro ${locative} includono un supplemento di CHF ${fee} per la consegna e il ritiro. Se ritiri la vettura a Nänikon, risparmi CHF ${fee}.`,
    };
  }

  return {
    requestTitle: `Request the Ferrari ${locative}`,
    requestSub: `${name} is preselected in the form as the handover location. Choose your rate, date and time; delivery costs CHF ${fee}.`,
    pickupTitle: "Pickup & delivery",
    pickupNote: `Main pickup near Zurich. Delivery ${deliveryPhrase}: CHF ${fee}.`,
    faqSub: `Common questions about Ferrari rental ${locative}.`,
    faqQ7: `How much is delivery ${deliveryPhrase}?`,
    faqA7: `The prices shown for handover ${locative} already include the CHF ${fee} delivery fee. There is no delivery fee when you collect the car in Nänikon.`,
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceElementText(html, id, value) {
  const safeId = escapeRegExp(id);
  const re = new RegExp(
    `(<([a-zA-Z][\\w:-]*)\\b(?=[^>]*\\bid=["']${safeId}["'])[^>]*>)[\\s\\S]*?(<\\/\\2>)`,
    "i",
  );
  return html.replace(re, (_m, open, _tag, close) => `${open}${escapeHtml(value)}${close}`);
}

function setMetaContent(html, selectorAttr, selectorValue, value) {
  const attr = escapeRegExp(selectorAttr);
  const selector = escapeRegExp(selectorValue);
  const re = new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${selector}["'])[^>]*>`, "i");
  return html.replace(re, (tag) => {
    const contentRe = /\scontent=(?:"[^"]*"|'[^']*')/i;
    const encoded = escapeHtml(value);
    if (contentRe.test(tag)) return tag.replace(contentRe, ` content="${encoded}"`);
    return tag.replace(/\/?>(?=$)/, ` content="${encoded}"/>`);
  });
}

function removeOrganicDiscoveryLinks(html) {
  // Paid landing pages are deliberately noindex. Remove organic-only canonical and
  // hreflang tags from the transformed response so metadata does not still describe
  // the source homepage as if this were an indexable localized page.
  return html.replace(/<link\b[^>]*>/gi, (tag) => {
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    const relTokens = relMatch ? relMatch[1].toLowerCase().split(/\s+/) : [];
    if (relTokens.includes("canonical")) return "";
    if (relTokens.includes("alternate") && /\bhreflang=["'][^"']+["']/i.test(tag)) return "";
    return tag;
  });
}

function campaignSettings(copy, lang) {
  const keys = ["directBody", "carNote", "packagesTitle", "packagesSub", "packagesNote", "requestTitle", "requestSub", "formTitle", "notesHint", "date", "time", "pickupTitle", "pickupNote", "faqSub"];
  const text = Object.fromEntries(keys.filter(key => copy[key] != null).map(key => [key, copy[key]]));
  const faqs = Array.from({length: 10}, (_, index) => {
    const q = copy[`faqQ${index + 1}`];
    const a = copy[`faqA${index + 1}`];
    return q != null && a != null ? {q, a} : null;
  });
  return {lang, text, faqs};
}

function removeSectionById(html, id) {
  const safeId = escapeRegExp(id);
  const re = new RegExp(`<section\\b(?=[^>]*\\bid=["']${safeId}["'])[^>]*>[\\s\\S]*?<\\/section>`, "i");
  return html.replace(re, "");
}

function removeStyleById(html, id) {
  const safeId = escapeRegExp(id);
  const re = new RegExp(`<style\\b(?=[^>]*\\bid=["']${safeId}["'])[^>]*>[\\s\\S]*?<\\/style>`, "i");
  return html.replace(re, "");
}

function removeInlineScriptContaining(html, needle) {
  return html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, (script) => (
    script.includes(needle) ? "" : script
  ));
}

function removeLanguageSuggestion(html) {
  html = removeStyleById(html, "lo-language-suggest-style");
  html = html.replace(
    /<div\b(?=[^>]*\bid=["']loLangSuggest["'])[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*(?=<main\b)/i,
    "",
  );
  return removeInlineScriptContaining(html, "initLanguageSuggestion");
}

function removeSocialDistractions(html) {
  // These nodes are referenced by the homepage initializer. Make those calls safe
  // before removing the outbound social block from the paid-search response.
  html = html.replace(
    /\s*document\.getElementById\(["']follow["']\)\.textContent\s*=\s*t\.follow\s*;/,
    '\n      setText("follow", t.follow);',
  );
  html = html.replace(
    /\s*document\.getElementById\(["']followBody["']\)\.textContent\s*=\s*t\.followBody\s*;/,
    '\n      setText("followBody", t.followBody);',
  );
  html = html.replace(
    /\s*document\.getElementById\(["']socInstagram["']\)\.href\s*=\s*SOCIAL\.instagram\s*;\s*document\.getElementById\(["']socFacebook["']\)\.href\s*=\s*SOCIAL\.facebook\s*;\s*document\.getElementById\(["']socTiktok["']\)\.href\s*=\s*SOCIAL\.tiktok\s*;\s*document\.getElementById\(["']socYoutube["']\)\.href\s*=\s*SOCIAL\.youtube\s*;/,
    "",
  );
  return html.replace(
    /<div\s+style=["']margin-top:1\.2rem["']>\s*<div\b(?=[^>]*\bclass=["'][^"']*\bsocialRow\b)[^>]*>[\s\S]*?<\/div>\s*<p\b[^>]*>[\s\S]*?<\/p>\s*<\/div>/i,
    "",
  );
}

function injectAdsConfig(html, route, copy) {
  const defaultPickup = route.defaultPickup ? `window.LO_DEFAULT_PICKUP_LOCATION=${JSON.stringify(route.defaultPickup)};` : "";
  const navRatesUrl = "#pricing";
  const configScript = `<script>window.LOHomeCampaign=${JSON.stringify(campaignSettings(copy, route.lang)).replace(/</g, "\\u003c")};window.LO_IS_ADS_LANDING=true;window.LO_ADS_INTENT=${JSON.stringify(route.mode)};window.LO_LANGUAGE_URLS=${JSON.stringify(route.languageUrls)};window.LO_HOME_URL=${JSON.stringify(route.home)};window.LO_NAV_RATES_URL=${JSON.stringify(navRatesUrl)};window.LO_NAV_REQUEST_URL="#request";window.LO_CTA_PRICING_URL="#pricing";${defaultPickup}<\/script>`;
  return html.replace(/<script[^>]+src=["']\/assets\/lo\.js[^>]*><\/script>/i, `${configScript}$&`);
}

function patchRequestSummary(html, route) {
  const labels = {
    rental: "New Ferrari rental request",
    switzerland: "New Ferrari rental request – Switzerland",
    drive: "New Ferrari self-drive request",
    wedding: "New Ferrari wedding request",
  };
  const label = route.mode === "city" && route.city
    ? `New Ferrari rental request – ${CITY_CONFIG[route.city].names.en}`
    : (labels[route.mode] || labels.rental);
  return html.replace('"New Ferrari rental request",', `${JSON.stringify(label)},`);
}

function setBrandHome(html, home) {
  return html.replace(
    /(<a\b[^>]*class=["'][^"']*\bbrand\b[^"']*["'][^>]*\bhref=)["'][^"']*["']/i,
    `$1"${home}"`,
  );
}

// The campaign and the source homepage describe different pages and offers.
// Retain the actual business, scope the service to this campaign and leave
// voucher metadata to renderPaidGift, which already drops organic markup.
function campaignSchema(html, route, publicUrl, paid) {
  return html.replace(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    (script, content) => {
      let data;
      try { data = JSON.parse(content); } catch { return ""; }
      if (data["@type"] === "FAQPage") return route.mode === "rental" ? script : "";
      if (data["@type"] !== "AutoRental") return "";
      // Base rates can differ from the displayed regional handover totals.
      delete data.makesOffer;
      delete data.priceRange;
      const page = {
        "@type": "WebPage",
        "@id": publicUrl + "#page", url: publicUrl, inLanguage: route.lang,
        name: paid.heading, description: paid.lead,
        mainEntity: {
          "@type": "Service", name: paid.heading, url: publicUrl,
          provider: {"@id": data["@id"]},
        },
      };
      delete data["@context"];
      const json = JSON.stringify({"@context": "https://schema.org", "@graph": [data, page]}).replace(/</g, "\\u003c");
      return `<script type="application/ld+json">${json}</script>`;
    });
}

function transformHtml(html, route, publicUrl) {
  const lang = route.lang;
  const copyByMode = {
    rental: COPY,
    switzerland: SWITZERLAND_COPY,
    drive: DRIVE_COPY,
    wedding: WEDDING_COPY,

  };
  const c = route.mode === "city"
    ? buildCityCopy(lang, CITY_CONFIG[route.city])
    : {...copyByMode[route.mode][lang]};

  const paid = campaignOffers(route, CITY_CONFIG[route.city], offers);
  Object.assign(c, {
    title: paid.heading + " | Luxury Obsession", description: paid.lead,
    packagesTitle: paid.packagesTitle, packagesSub: paid.packagesSub, packagesNote: paid.packagesNote,
  });
  // Reuse the marked notice in the localized home enquiry; when it is removed there
  // the paid form automatically stops showing it as well.
  const season = html.match(/<span data-rental-season>([^<]+)<\/span>/)?.[1];
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(c.title)}</title>`);
  html = setMetaContent(html, "name", "description", c.description);
  html = setMetaContent(html, "property", "og:title", c.title);
  html = setMetaContent(html, "property", "og:description", c.description);
  html = setMetaContent(html, "property", "og:url", publicUrl);
  html = setMetaContent(html, "name", "twitter:title", c.title);
  html = setMetaContent(html, "name", "twitter:description", c.description);
  html = setMetaContent(html, "name", "robots", "noindex, nofollow, max-image-preview:large");
  html = removeOrganicDiscoveryLinks(html);
  html = campaignSchema(html, route, publicUrl, paid);

  if (route.mode === "wedding") {
    const weddingPhoto = "https://luxuryobsession.ch/media/wedding-portofino-lake-og.jpg";
    html = setMetaContent(html, "property", "og:image", weddingPhoto);
    html = setMetaContent(html, "property", "og:image:height", "630");
    html = setMetaContent(html, "name", "twitter:image", weddingPhoto);
  }

  const textKeys = [
    "showcaseEyebrow", "showcaseTitle", "showcaseMicro", "showcaseBody", "showcaseCta",
    "ctaRequest", "quoteOpen", "packagesTitle", "packagesSub", "packagesNote", "requestTitle",
    "requestSub", "formTitle", "directBody", "carNote", "notesHint", "date", "time", "pickupTitle", "pickupNote", "faqSub",
    ...Array.from({ length: 10 }, (_unused, index) => [`faqQ${index + 1}`, `faqA${index + 1}`]).flat(),
  ];
  for (const key of textKeys) {
    if (c[key] != null) html = replaceElementText(html, key, c[key]);
  }

  if (season) {
    html = html.replace(/(<p\b[^>]*\bid="requestSub"[^>]*>[\s\S]*?<\/p>)/, (_, lead) =>
      lead + '<p class="pricingNote" data-rental-season>' + season + '</p>');
  }
  const handoverLinks = [];
  if (route.mode === "switzerland") {
    const fees = {
      de: ["/preise", "Übergabetarife nach Paket ansehen"],
      en: ["/en/pricing", "View handover fees by package"],
      it: ["/it/pricing", "Tariffe di consegna per pacchetto"],
    }[lang];
    handoverLinks.push('<a href="' + fees[0] + '#pickupCard">' + fees[1] + '</a>');
  }
  if (lang === "en" && route.mode !== "rental") {
    html = removeSectionById(html, "airport-handover");
    handoverLinks.push('<a href="/en/ferrari-rental-zurich-airport">Zurich Airport handover guide</a>');
  }
  if (handoverLinks.length) {
    html = html.replace(/(<span id="pickupNote">[^<]*<\/span>)/,
      (_, note) => note + '<br>' + handoverLinks.join(' · '));
  }

  // Keep the full homepage implementation, but remove content that dilutes paid-search
  // intent. Organic SEO support remains available on the normal homepage.
  html = removeSectionById(html, "international-visitors");
  html = removeStyleById(html, "lo-visitor-style");
  html = removeSectionById(html, "seoSupport");
  html = removeSectionById(html, "occasionLinks");
  html = removeStyleById(html, "lo-occasion-links-style");
  html = removeLanguageSuggestion(html);
  html = removeSocialDistractions(html);
  html = removeSectionById(html, "personal-ferrari");
  html = html.replace(/<section\b(?=[^>]*\bid="showcase")[^>]*>[\s\S]*?(?=<section\b[^>]*\bid="pricing")/i, () => paid.html);
  html = html.replace(/<link\b(?=[^>]*\bdata-lo-showcase-poster)[^>]*>/gi, "");
  html = html.replace(/(<p\b[^>]*\bid="packagesSub"[^>]*>[\s\S]*?<\/p>)\s*<p>[^<]*<\/p>(?=\s*<div class="pricingGrid")/, "$1");
  html = html.replace("const list = isMobile ? PACKAGES : ((!pkgExpanded) ? PACKAGES.slice(0, collapsedCount) : PACKAGES);", "const list = PACKAGES;");
  if (route.mode === "city") {
    const city = CITY_CONFIG[route.city];
    const contactTitle = {de:"Kontakt & Übergabe", en:"Contact and handover", it:"Contatti e consegna"}[lang];
    html = replaceElementText(html, "contactTitle", contactTitle);
    html = html.replace('document.getElementById("contactTitle").textContent = t.navContact;', "");
    const question = {de:`Welcher Ferrari passt zu meiner Fahrt ${city.locative.de}?`,
      en:`Which Ferrari suits my drive ${city.locative.en}?`, it:`Quale Ferrari scegliere per una guida ${city.locative.it}?`}[lang];
    html = html.replace(/(<section id="faq">[\s\S]*?<summary\b[^>]*>)[^<]+(<\/summary>)/i,
      (_, open, close) => open + escapeHtml(question) + close);
    // The optional English organic FAQ quotes the base in Zurich. The local totals and
    // the city delivery FAQ already answer that question on paid regional pages.
    html = html.replace(/<details\b[^>]*>\s*<summary[^>]*>How much does it cost to rent a Ferrari in Zurich\?<\/summary>[\s\S]*?<\/details>/i, "");
    html = html.replace(/(<a\b[^>]*data-pkgid="([^"]+)"[^>]*>[\s\S]*?<div class="pricingPrice"><span>)[^<]+/g,
      (original, prefix, id) => offers['458'][id] ? prefix + (offers['458'][id].price + city.delivery).toLocaleString(lang === "en" ? "en-GB" : "de-CH") : original);
    html = html.replace(/(<select id="pickupLocation"[^>]*>)([\s\S]*?)(<\/select>)/, (_, open, options, close) =>
      open + options.replace(/ selected(?:="")?/g,"").replace(`value="${city.pickup}"`, `value="${city.pickup}" selected`) + close);
  }
  // Use the actual source form fields in their decision order: model, quote, personal details.
  html = html.replace(/(<div class="grid12">\s*<div class="fieldGroup [^"]+">\s*<label for="fullName"[\s\S]*?)(<div class="loBookingRateRow">[\s\S]*?)(?=<div class="loBookingDateRow">)/, "$2$1");
  // Move the original, localised eligibility, deposit and insurance information above contact fields.
  const conditions = html.match(/<details class="loBookingDetails">[\s\S]*?<\/details>/);
  if (conditions) {
    html = html.replace(conditions[0], "").replace(/<h3 id="formTitle"[^>]*>[\s\S]*?<\/h3>/, tag => tag + conditions[0]);
  }
  const focus = route.mode === "rental"
    ? '<script>if (/^#(458|portofino)$/.test(location.hash)) {document.documentElement.dataset.paidFocus="";document.documentElement.dataset.model=location.hash.slice(1);}</script>'
    : "";
  if (paid.filmHint && route.mode !== "wedding") {
    html = html.replace(/<meta\b(?=[^>]*\bname=["']viewport["'])[^>]*>/i, viewport => viewport + paid.filmHint);
  }
  html = html.replace("</head>", () => '<link rel="stylesheet" href="/assets/paid-offers.css">' + focus + '<script defer src="/assets/paid-journey.js?v=997673ffe460"><\/script></head>');
  html = setBrandHome(html, route.home);
  html = injectAdsConfig(html, route, c);
  html = patchRequestSummary(html, route);
  return html;
}

export default async function adsLanding(request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  const route = ROUTES[path];
  if (!route) return;

  const readSource = sourcePath => fetch(new URL(sourcePath, request.url), {
    headers: {
      accept: "text/html,application/xhtml+xml",
      // Paid vouchers use their own copy and the neutral form after Christmas.
      ...(route.mode === "gift" ? { "x-lo-voucher-template": "paid" } : {}),
      "user-agent": request.headers.get("user-agent") || "LuxuryObsession-AdsLanding",
    },
  });
  // The occasion page supplies the wedding editorial and photographs. The home
  // template supplies the shared rental form and its existing submission code.
  const paths = [route.mode === "gift" ? voucherSource[route.lang] : route.source];
  if (route.mode === "wedding") paths.push(weddingSources[route.lang]);
  const responses = await Promise.all(paths.map(readSource));
  if (responses.some(response => !response.ok || !response.headers.get("content-type")?.toLowerCase().includes("text/html"))) {
    return new Response("Landing page source unavailable", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  const upstream = responses[0];
  const [source, weddingSource] = await Promise.all(responses.map(response => response.text()));
  const publicUrl = new URL(path, "https://luxuryobsession.ch").href;
  let rendered;
  if (route.mode === "gift") {
    rendered = renderPaidGift(source, route, publicUrl, offers);
  } else {
    rendered = transformHtml(source, route, publicUrl);
    if (route.mode === "wedding") rendered = renderPaidWedding(weddingSource, rendered, route, offers);
  }
  // Pre-split the wordmark as the shared header expects, preserving its spoken space.
  const html = rendered.replace(/(<a\b[^>]*class="brand"[^>]*>[\s\S]*?<\/a>)/i, brand => brand
    .replace(/(<img\b[^>]*?)alt="[^"]*"([^>]*class="brandIcon"[^>]*>)/i, '$1alt=""$2')
    .replace('<span class="brandGold">Luxury Obsession</span>', '<span class="brandGold" data-lo-split="1"><span class="brandWord brandWord1">Luxury</span> <span class="brandWord brandWord2">Obsession</span></span>'));
  // Keep the organic location and journal navigation out of paid landing pages.
  const responseHtml = html
    .replace(/<style id="lo-regional-footer">[\s\S]*?<\/style>\n?/, "")
    .replace(/\n?<nav class="container rentalPlaces"[^>]*>[\s\S]*?<\/nav>/, "")
    .replace('</head>', '<link rel="stylesheet" href="/assets/paid-consent.css?v=662921d512da"></head>');
  const headers = new Headers(upstream.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  headers.delete("last-modified");
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("x-robots-tag", "noindex, nofollow");
  headers.set("x-lo-ads-landing", route.city ? `${route.lang}-${route.mode}-${route.city}` : `${route.lang}-${route.mode}`);
  // The transformed HTML is deterministic for a deployed version. Cache it at Netlify's
  // edge and ignore normal tracking parameters (gclid/utm_*) in the cache key. A deploy
  // automatically invalidates this cache.
  // Avoid serving the December gift prompt beyond its last day in Zurich.
  const untilBoxingDay = Math.floor((Date.parse("2026-12-26T00:00:00+01:00") - Date.now()) / 1000);
  const christmasGift = route.mode === "gift" && untilBoxingDay >= 0;
  headers.set("netlify-cdn-cache-control", christmasGift
    ? "public, max-age=" + Math.min(3600, untilBoxingDay) + ", must-revalidate"
    : "public, max-age=3600, stale-while-revalidate=86400");
  headers.set("netlify-vary", "query=lo_variant");

  return new Response(responseHtml, { status: 200, headers });
}

export const config = {
  cache: "manual",
  path: Object.keys(ROUTES).flatMap((routePath) => [routePath, `${routePath}/`]),
};
