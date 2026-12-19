// One campaign, on the existing organic voucher URLs. No client script or bot detection.
import { offers } from "../../scripts/paid-entry-offers.mjs";

const christmasEnd = Date.parse("2026-12-26T00:00:00+01:00");
const opens = "2027-01-10T00:00:00+01:00";
const closes = "2027-02-15T00:00:00+01:00";
const start = Date.parse(opens);
const end = Date.parse(closes);
const portofino = offers.portofino.P3_U.price;
const italia = offers["458"].P3_U.price;

const pages = {
  "/ferrari-gutschein-zuerich": {
    title: "Ferrari Gutschein Zürich | Geschenk zum Valentinstag",
    description: `Verschenke zum Valentinstag eine Ferrari-Fahrt in Zürich. Drei Stunden im Portofino ab CHF ${portofino} oder im 458 Italia ab CHF ${italia}. Gutschein als PDF oder Karte.`,
    eyebrow: "Zum Valentinstag am 14. Februar",
    heading: "Ein Valentinstagsgeschenk für zwei",
    body: "Am 14. Februar überreichst du den Gutschein mit euren Namen. Im Frühling sitzt dein Lieblingsmensch am Steuer und du auf dem Beifahrersitz. Wie wäre es mit einer Fahrt am Zürichsee entlang und einem Halt in Meilen? Den Fahrttermin vereinbart ihr später mit uns, je nach Verfügbarkeit.",
    reminder: "<strong>Für den 14. Februar?</strong> Sag uns, bis wann du den Gutschein brauchst. Vor der Zahlung bestätigen wir, ob der Versand per E-Mail oder per Post rechtzeitig möglich ist.",
    christmas: "<strong>Ein Geschenk zu Weihnachten?</strong> Gib an, bis wann du den Gutschein brauchst und ob du ihn per E-Mail oder als Karte per Post möchtest. Der Fahrttermin für die Saison 2027 kann offenbleiben."
  },
  "/en/ferrari-gift-voucher-zurich": {
    title: "Ferrari Gift Voucher in Zurich for Valentine’s Day",
    description: `Give a Ferrari experience in Zurich for Valentine’s Day. Three hours in the Portofino from CHF ${portofino} or the 458 Italia from CHF ${italia}. PDF or printed card.`,
    eyebrow: "For Valentine’s Day · 14 February",
    heading: "A Valentine’s Day gift for two",
    body: "On 14 February, surprise your partner with a voucher bearing both your names. In spring, they can take the wheel while you ride beside them along Lake Zurich, with a stop in Meilen for a walk by the water. Choose a date together later, subject to availability.",
    reminder: "<strong>Need it by 14 February?</strong> Tell us your deadline. Before you pay, we’ll confirm whether we can get the voucher to you in time by email or post.",
    christmas: "<strong>Giving it for Christmas?</strong> Tell us when you’d like the voucher in hand and choose email or a card by post. You can leave the driving date open for the 2027 season."
  },
  "/it/buono-regalo-ferrari-zurigo": {
    title: "Buono regalo Ferrari a Zurigo per San Valentino",
    description: `A San Valentino regala un giro in Ferrari a Zurigo. Tre ore in Portofino da CHF ${portofino} o in 458 Italia da CHF ${italia}. Buono personalizzato in PDF o su carta.`,
    eyebrow: "San Valentino · 14 febbraio",
    heading: "Un regalo di San Valentino da vivere in due",
    body: "Il 14 febbraio sorprendi chi ami con un buono che porta i vostri nomi. In primavera potrete partire insieme da Nänikon, costeggiare il lago di Zurigo e fermarvi a Meilen per una passeggiata. La data della gita potete sceglierla con calma, in base alla disponibilità.",
    reminder: "<strong>Ti serve per il 14 febbraio?</strong> Indicaci entro quando vuoi ricevere il buono. Prima del pagamento ti confermiamo se possiamo consegnartelo in tempo via e-mail o per posta.",
    christmas: "<strong>È un regalo di Natale?</strong> Indicaci entro quando vuoi ricevere il buono e se preferisci l’e-mail o il biglietto per posta. Puoi lasciare aperta la data della guida per la stagione 2027."
  }
};

const escape = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

// Do not backdate a newer edit when these templates are updated in future.
function mostRecent(existing, boundary) {
  return Date.parse(existing) > Date.parse(boundary) ? existing : boundary;
}

function sitemap(xml, boundary) {
  return xml.replace(/(<loc>https:\/\/luxuryobsession\.ch(\/[^<]*)<\/loc>\s*<lastmod>)([^<]+)(<\/lastmod>)/g,
    (all, prefix, path, previous, suffix) => Object.hasOwn(pages, path)
      ? prefix + mostRecent(previous, boundary) + suffix : all);
}

function pageMetadata(html, copy, boundary) {
  // The service, offers, FAQ and breadcrumb still describe the same product.
  return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (tag, source) => {
    let data;
    try { data = JSON.parse(source); } catch { return tag; }
    const page = data["@graph"]?.find(entry => entry["@type"] === "WebPage");
    if (!page) return tag;
    if (copy) {
      page.name = copy.title;
      page.description = copy.description;
    }
    page.dateModified = mostRecent(page.dateModified, boundary);
    return '<script type="application/ld+json">' + JSON.stringify(data).replaceAll("<", "\\u003c") + '</script>';
  });
}

function valentine(html, copy) {
  return html
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escape(copy.title) + '</title>')
    .replace(/<meta\b[^>]*>/gi, tag => {
      const key = tag.match(/(?:property|name)="((?:og:|twitter:)?(?:title|description))"/i)?.[1];
      if (!key) return tag;
      const text = key.endsWith("title") ? copy.title : copy.description;
      return tag.replace(/content="[^"]*"/, () => 'content="' + escape(text) + '"');
    })
    .replace(/<p class="vg-eyebrow">[^<]*<\/p>/, () => '<p class="vg-eyebrow">' + escape(copy.eyebrow) + '</p>')
    .replace(/<div class="vg-gift-copy"><h2>[^<]*<\/h2><p>[^<]*<\/p>/,
      () => '<div class="vg-gift-copy"><h2>' + escape(copy.heading) + '</h2><p>' + escape(copy.body) + '</p>')
    .replace(/<p class="vg-note full" data-gift-delivery>.*?<\/p>/,
      () => '<p class="vg-note full" data-gift-delivery>' + copy.reminder + '</p>');
}

export default async function voucherSeason(request, context) {
  if (request.method !== "GET") return;
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  const now = Date.now();
  const isMap = path === "/sitemap.xml";
  const paid = request.headers.get("x-lo-voucher-template") === "paid";
  if (!isMap && !Object.hasOwn(pages, path)) return;
  if (isMap && now < start) return;
  if (now >= christmasEnd && (now < start || paid)) return;

  // Netlify's context.next() obtains the full downstream body before revalidation.
  const res = await context.next();
  const type = (res.headers.get("content-type") || "").toLowerCase();
  if (res.status !== 200 || !(isMap ? type.includes("xml") : type.includes("text/html"))) return res;
  let body = await res.text();
  const boundary = now >= end ? closes : opens;
  if (isMap) {
    body = sitemap(body, boundary);
  } else if (now < christmasEnd) {
    body = body.replace(/<p class="vg-note full" data-gift-delivery>.*?<\/p>/,
      () => '<p class="vg-note full">' + pages[path].christmas + '</p>');
  } else {
    const active = now < end ? pages[path] : null;
    if (active) body = valentine(body, active);
    body = pageMetadata(body, active, boundary);
  }
  const headers = new Headers(res.headers);
  for (const key of ["content-length", "content-encoding", "etag", "last-modified", "netlify-cdn-cache-control", "cdn-cache-control"]) {
    headers.delete(key);
  }
  headers.set("cache-control", "no-cache, must-revalidate");
  return new Response(body, { headers });
}

export const config = {
  path: ["/sitemap.xml", ...Object.keys(pages).flatMap(path => [path, path + "/"])],
  onError: "bypass"
};
