"""Generate public model prices from data/*packages.json before publishing the site."""
import json
import re
from html import escape, unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://luxuryobsession.ch"
MODELS = {"458": "Ferrari 458 Italia", "portofino": "Ferrari Portofino"}
catalogues = {
    model: json.loads((ROOT / "data" / filename).read_text())["packages"]
    for model, filename in [("458", "packages.json"), ("portofino", "portofino-packages.json")]
}
pages = [
    ("de", "ferrari-portofino-mieten-zuerich", "pages/de/pricing", "/preise",
     "Was kostet die Miete des Ferrari Portofino?", "Alle Portofino-Tarife ansehen", "unbegrenzte Kilometer"),
    ("en", "en/ferrari-portofino-rental-zurich", "pages/pricing", "/en/pricing",
     "How much does it cost to rent the Ferrari Portofino?", "See all Portofino rental rates", "unlimited kilometres"),
    ("it", "it/noleggio-ferrari-portofino-zurigo", "pages/it/pricing", "/it/pricing",
     "Quanto costa noleggiare la Ferrari Portofino?", "Vedi tutte le tariffe della Portofino", "chilometri illimitati"),
]

def package_terms(package, lang, unlimited):
    duration = package["duration"]
    duration = {"Mon-Fri": {"de":"Mo–Fr","en":"Mon–Fri","it":"Lun–Ven"}[lang],
                "Full week": {"de":"7 Tage","en":"7 days","it":"7 giorni"}[lang]}.get(duration, duration)
    duration = re.sub(r"^(\d+)h$", r"\1 h", duration)
    mileage = unlimited if package["km"] == "Unlimited" else f'{package["km"]} km'
    return f"{duration}, {mileage}"

def offers(model, lang, url, unlimited):
    items = []
    for position, package in enumerate(catalogues[model], 1):
        offer = {"@type":"Offer", "name":f'{MODELS[model]} · {package["label"][lang]}',
                 "description":package_terms(package, lang, unlimited), "price":package["price"],
                 "priceCurrency":"CHF", "url":SITE + url + "#" + model,
                 "itemOffered":{"@type":"Service", "name":MODELS[model] + " · " + {"de":"Miete","en":"Rental","it":"Noleggio"}[lang],
                                "provider":{"@id":SITE+"/#business"}}}
        items.append({"@type":"ListItem","position":position,"item":offer})
    return {"@type":"ItemList", "@id":SITE + url + "#rates-" + model,
            "name":MODELS[model] + " · " + {"de":"Mietpreise","en":"Rental rates","it":"Tariffe di noleggio"}[lang],
            "itemListElement":items}

for lang, model_file, pricing_file, url, heading, link, unlimited in pages:
    packages = catalogues["portofino"]
    cheapest = min(packages, key=lambda p:p["price"])
    picks = [cheapest] + [p for p in packages if p["id"] in ("P6_L","P12_L") and p != cheapest]
    rows = []
    for p in picks:
        price = format(p["price"], ",").replace(",", "’")
        rows.append(f'<li>{escape(package_terms(p, lang, unlimited))} · <strong>CHF {price}</strong></li>')
    summary = f'<h2>{heading}</h2><ul>{"".join(rows)}</ul><p><a href="{url}#portofino">{link}</a></p>'
    model_path = ROOT / (model_file + ".html")
    pattern = r"(<!-- portofino-prices:start -->).*?(<!-- portofino-prices:end -->)"
    if lang == "it":
        # This page already has a four-card price preview.
        by_id = {p["id"]: p for p in packages}
        def update_card(match):
            package = by_id[match[1]]
            values = {
                "duration": package["duration"].replace("h", " ore"),
                "km-label": "km illimitati" if package["km"] == "Unlimited" else f'{package["km"]} km',
                "price": "CHF " + format(package["price"], ",").replace(",", "’"),
            }
            card = match[0]
            for field, value in values.items():
                card = re.sub(fr'(data-rate-{field}="">)[^<]+', lambda m:m[1] + escape(value), card)
            return card
        result, count = re.subn(r'<article[^>]*data-catalogue-id="([^"]+)"[^>]*>.*?</article>',
                                update_card, model_path.read_text(), flags=re.S)
        if count != 4:
            raise ValueError("Missing Italian price cards")
    else:
        result, count = re.subn(pattern, lambda m:m[1]+"<section>"+summary+"</section>"+m[2],
                                model_path.read_text(), flags=re.S)
        if count != 1:
            raise ValueError(f"Missing price section in {model_file}")
    model_path.write_text(result)

    def update_graph(match):
        obj = json.loads(match[2])
        graph = obj.get("@graph", [])
        if not any(n.get("@type") == "ItemList" for n in graph):
            return match[0]
        ids = {SITE + url + suffix for suffix in ("#rates", "#rates-458", "#rates-portofino")}
        graph[:] = [n for n in graph if n.get("@id") not in ids]
        graph.extend(offers(model, lang, url, unlimited) for model in MODELS)
        return match[1] + json.dumps(obj, ensure_ascii=False, separators=(",",":")) + match[3]

    path = ROOT / (pricing_file + ".html")
    path.write_text(re.sub(r'(<script[^>]+type="application/ld\+json"[^>]*>)(.*?)(</script>)',
                           update_graph, path.read_text(), flags=re.S))
(ROOT / "assets/lo.rates.js").write_text("window.LOVehicleRates = " + json.dumps(catalogues, ensure_ascii=False, indent=2) + ";\n")

# Shared voucher metadata quotes the fleet minimum. Initial cards show the
# default 458 tariff, then the selector paints them from the chosen catalogue.
vouchers = {
    "de": "pages/de/ferrari-gutschein-zuerich.html",
    "en": "pages/ferrari-gift-voucher-zurich.html",
    "it": "pages/it/buono-regalo-ferrari-zurigo.html",
}
fleet_minimum = min(p["price"] for catalogue in catalogues.values() for p in catalogue)
default_packages = {p["id"]: p for p in catalogues["458"]}
for lang, filename in vouchers.items():
    path = ROOT / filename
    source = path.read_text()
    def voucher_card(match):
        card = match.group()
        identifier = re.search(r'data-gift-package="([^"]+)"', card)
        if not identifier or identifier[1] == "AMOUNT":
            return card
        package = default_packages[identifier[1]]
        unlimited = {"de":"unbegrenzte km", "en":"unlimited km", "it":"km illimitati"}[lang]
        terms = package_terms(package, lang, unlimited)
        price = format(package["price"], ",")
        if lang != "en":
            price = price.replace(",", "’")
        return re.sub(r'(</h3><p>).*?(</p><p class="vg-price">).*?(</p>)',
                      lambda m: m[1] + escape(terms) + m[2] + "CHF " + price + m[3], card, count=1)
    source = re.sub(r'<article class="vg-card[^"]*">.*?</article>', voucher_card, source, flags=re.S)
    head, rest = source.split("</head>", 1)
    head = re.sub(r'(?i)((?:from|ab|da) CHF )[0-9’ ,]+(?=\s*[<"|])',
                  lambda m:m[1] + str(fleet_minimum), head)
    path.write_text(head + "</head>" + rest)


# Preserve the package identity even when its historical ID contains a mileage.
by_model = {model: {p["id"]: p for p in rows} for model, rows in catalogues.items()}
for model, records in by_model.items():
    if len(records) != len(catalogues[model]):
        raise ValueError(f"Duplicate package ID in {model}")

# Bundle only the rental offers rendered before JavaScript executes. Both the
# Edge response and browser package selectors are produced from the same files.
paid_offers = {
    model: {
        key: {field: records[key][field] for field in ("duration", "price", "km")}
        for key in ("P3_U", "P6_L", "P6_U", "P12_L")
    }
    for model, records in by_model.items()
}
(ROOT / "scripts/paid-entry-offers.mjs").write_text(
    "// Generated by build-model-prices.py from the public rental catalogues.\n"
    + "export const offers = " + json.dumps(paid_offers, indent=2) + ";\n"
)

# Uster has its own compact, crawlable table. Keep its original selection of durations.
groups = [
    ("3h", ["P3_U"]), ("6h", ["P6_L", "P6_U"]),
    ("12h", ["P12_L", "P12_L500", "P12_U"]),
    ("24h", ["P24_L200", "P24_L500", "P24_U"]),
    ("48h Wochenende", ["WE_500", "WE_800"]), ("Mo–Fr", ["WD"])
]
def uster_table(model):
    def francs(p):
        return "CHF " + format(p["price"], ",").replace(",", "’")
    rows = []
    for duration, identifiers in groups:
        packages = [by_model[model][key] for key in identifiers]
        limited = [p for p in packages if p["km"] != "Unlimited"]
        unlimited = [p for p in packages if p["km"] == "Unlimited"]
        cells = [duration, " / ".join(p["km"] for p in limited) + " km" if limited else "Unbegrenzt",
                 " / ".join(map(francs, limited)) or "—", " / ".join(map(francs, unlimited)) or "—"]
        rows.append("<tr>" + "".join(f"<td>{escape(value)}</td>" for value in cells) + "</tr>")
    return (f'<table class="seoTable" data-region-panel="{model}" aria-label="Tarife {MODELS[model]}">'
            '<thead><tr><th>Dauer</th><th>Km</th><th>Preis mit km-Limit</th><th>Preis unbegrenzt</th></tr></thead>'
            '<tbody>' + "".join(rows) + '</tbody></table>')
uster = ROOT / "pages/de/ferrari-mieten-uster.html"
result, count = re.subn(r"(<!-- uster-tariffs:start -->).*?(<!-- uster-tariffs:end -->)",
                        lambda m: m[1] + "".join(uster_table(model) for model in MODELS) + m[2],
                        uster.read_text(), flags=re.S)
if count != 1:
    raise ValueError("Missing Uster price table")
uster.write_text(result)

# A regional search result is shared by both car selections. Quote a named
# package for both cars, with the fee for the actual handover point.
regional_examples = {
    "lucerne": ("P3_U", 190, ("Luzern", "Lucerne", "Lucerna")),
    "st-gallen": ("P3_U", 190, ("St. Gallen", "St. Gallen", "San Gallo")),
    "winterthur": ("P3_U", 80, ("Winterthur",) * 3),
    "biel": ("P3_U", 290, ("Biel", "Biel", "Bienne")),
    "chur": ("P3_U", 290, ("Chur", "Chur", "Coira")),
    "basel": ("P6_L", 290, ("Basel", "Basel", "Basilea")),
    "naenikon": ("P3_U", 0, ("Nänikon bei Uster", "Nänikon near Uster", "Nänikon presso Uster")),
    "zug": ("P3_U", 140, ("Zug", "Zug", "Zugo")),
    "aargau": ("P3_U", 140, ("Aarau", "Aarau", "Aarau")),
    "andermatt": ("P12_L", 290, ("Altdorf für Andermatt", "Altdorf for Andermatt", "Altdorf per Andermatt")),
    "zurich-airport": ("P3_U", 50, ("Flughafen Zürich", "Zurich Airport", "Aeroporto di Zurigo")),
    "solothurn": ("P3_U", 290, ("Solothurn", "Solothurn", "Soletta")),
    "bern": ("P6_L", 290, ("Bern", "Bern", "Berna")),
    "davos": ("P12_L", 290, ("Chur für Davos", "Chur for Davos", "Coira per Davos")),
}
for region, (package_id, fee, places) in regional_examples.items():
    for lang, place, directory in zip(("de", "en", "it"), places, ("pages/de", "pages", "pages/it")):
        filename = "ferrari-rental-" + region
        if lang == "de" and region == "naenikon":
            filename = "ferrari-mieten-uster"
        path = ROOT / directory / (filename + ".html")
        examples = []
        for model in ("portofino", "458"):
            package = by_model[model][package_id]
            mileage = package["km"] + " km" if package["km"] != "Unlimited" else {
                "de":"unbegrenzte km", "en":"unlimited km", "it":"km illimitati"}[lang]
            amount = format(package["price"] + fee, ",")
            if lang != "en":
                amount = amount.replace(",", "’")
            examples.append(f'{MODELS[model]} CHF {amount} ({mileage})')
        hours = by_model["458"][package_id]["duration"][:-1]
        prefix = {"en":f"{hours} hours with handover in {place}", "it":f"{hours} ore con ritiro a {place}",
                  "de":f"{hours} Stunden mit Übergabe in {place}"}[lang]
        if region == "zurich-airport":
            prefix = {"en":f"{hours} hours with handover at {place}", "it":f"{hours} ore con ritiro all’aeroporto di Zurigo",
                      "de":f"{hours} Stunden mit Übergabe am Flughafen Zürich"}[lang]
        description = prefix + ": " + ", ".join(examples) + "."
        def update_meta(match):
            tag = match[0]
            if re.search(r'(?:name|property)="(?:description|og:description|twitter:description)"', tag):
                tag = re.sub(r'content="[^"]*"', lambda _: 'content="' + escape(description, quote=True) + '"', tag)
            return tag
        path.write_text(re.sub(r'<meta\b[^>]+>', update_meta, path.read_text()))

# Service-wide and model-specific offers use different price ranges.
bounds = {key: (min(p["price"] for p in rates), max(p["price"] for p in rates))
          for key, rates in catalogues.items()}
fleet_range = min(lo for lo, hi in bounds.values()), max(hi for lo, hi in bounds.values())
shared_services = {"/", "/en/", "/it/", "/ferrari-mieten-uster", "/ferrari-mieten-schweiz"}

def sync_ranges(node, canonical):
    if isinstance(node, list):
        for item in node:
            sync_ranges(item, canonical)
    elif isinstance(node, dict):
        if node.get("@id") == SITE + "/#business" and "priceRange" in node:
            node["priceRange"] = "CHF %d-%d" % fleet_range
        offer = node.get("offers")
        if isinstance(offer, dict) and offer.get("@type") == "AggregateOffer":
            limits = next((bounds[m] for m in MODELS if node.get("name") == MODELS[m]), None)
            if canonical in shared_services and node.get("@type") == "Service":
                limits = fleet_range
            if limits:
                offer.update(lowPrice=str(limits[0]), highPrice=str(limits[1]))
        for child in node.values():
            sync_ranges(child, canonical)

for path in ROOT.rglob("*.html"):
    source = path.read_text()
    if "priceRange" not in source and "AggregateOffer" not in source:
        continue
    canonical_tag = re.search(r'<link\b(?=[^>]*\brel="canonical")[^>]*\bhref="([^"]+)"', source)
    canonical = canonical_tag[1].removeprefix(SITE) if canonical_tag else ""
    def schema(match):
        data = json.loads(match[2])
        before = json.dumps(data)
        sync_ranges(data, canonical)
        if json.dumps(data) == before:
            return match[0]
        return match[1] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + match[3]
    result = re.sub(r'(<script\b[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', schema, source, flags=re.S)
    if result != source:
        path.write_text(result)

intro_templates = {
    "de": "Den {car} mietest du für drei Stunden ab CHF {p3} mit {km3}. Zwölf Stunden kosten ab CHF {p12} mit {km12} km, 24 Stunden ab CHF {p24} mit {km24} km und 48 Stunden ab CHF {p48} mit {km48} km.",
    "en": "Rent the {car} for three hours from CHF {p3} with {km3}. Twelve-hour packages start at CHF {p12} with {km12} km, 24 hours at CHF {p24} with {km24} km and 48 hours at CHF {p48} with {km48} km.",
    "it": "Puoi noleggiare la {car} per tre ore da CHF {p3} con {km3}. Per 12 ore i prezzi partono da CHF {p12} con {km12} km, per 24 ore da CHF {p24} con {km24} km e per 48 ore da CHF {p48} con {km48} km.",
}
italia_paths = {"de":"/ferrari-mieten-zuerich", "en":"/en/ferrari-rental-zurich", "it":"/it/noleggio-ferrari-zurigo"}
descriptions = {
    "de": "Preise für Ferrari 458 Italia (ab CHF {italia}) und Ferrari Portofino (ab CHF {portofino}): 3 Stunden bis eine Woche, Kilometer, Kaution und Liefergebühren im Vergleich.",
    "en": "Rates for the Ferrari 458 Italia (from CHF {italia}) and Ferrari Portofino (from CHF {portofino}): 3 hours to a full week, with mileage, deposit and delivery fees compared.",
    "it": "Tariffe della Ferrari 458 Italia (da CHF {italia}) e della Ferrari Portofino (da CHF {portofino}): da 3 ore a una settimana, con chilometri, cauzione e costi di consegna."
}
comparison = {
    "de": "Für drei Stunden mietest du den {portofino} ab CHF {pf_price} mit {pf_km} und den {italia} ab CHF {it_price} mit {it_km}.",
    "en": "For three hours, the {portofino} starts at CHF {pf_price} with {pf_km}, and the {italia} at CHF {it_price} with {it_km}.",
    "it": "Per tre ore, la {portofino} parte da CHF {pf_price} con {pf_km} e la {italia} da CHF {it_price} con {it_km}.",
}
for lang, model_file, pricing_file, *_ in pages:
    path = ROOT / (pricing_file + ".html")
    rows = []
    entry_fields = {}
    for model, rates in catalogues.items():
        target = "/" + model_file if model == "portofino" else italia_paths[lang]
        fields = {"car": f'<a href="{target}">{MODELS[model]}</a>'}
        for hours in (3, 12, 24, 48):
            p = min((r for r in rates if r["duration"] == f"{hours}h"), key=lambda r:r["price"])
            fields[f"p{hours}"] = format(p["price"], ",").replace(",", "," if lang == "en" else "’")
            fields[f"km{hours}"] = p["km"]
        fields["km3"] = ({"de":"unbegrenzten Kilometern","en":"unlimited kilometres","it":"chilometri illimitati"}[lang]
                         if fields["km3"] == "Unlimited" else fields["km3"] + " km")
        key, prefix = ("portofino", "pf") if model == "portofino" else ("italia", "it")
        entry_fields.update({key: fields["car"], prefix + "_price": fields["p3"], prefix + "_km": fields["km3"]})
        rows.append(f'<p data-only-model="{model}">{intro_templates[lang].format(**fields)}</p>')
    source, count = re.subn(r'(<!-- intro-tariffs:start -->).*?(<!-- intro-tariffs:end -->)',
                            lambda m:m[1]+"".join(rows)+m[2], path.read_text(), flags=re.S)
    if count != 1:
        raise ValueError(f"Missing price introduction in {path}")
    source, count = re.subn(r"(<!-- entry-comparison:start -->).*?(<!-- entry-comparison:end -->)",
                            lambda m:m[1] + comparison[lang].format(**entry_fields) + m[2], source, flags=re.S)
    if count != 1:
        raise ValueError(f"Missing entry comparison in {path}")
    description = escape(descriptions[lang].format(italia=bounds["458"][0], portofino=bounds["portofino"][0]), quote=True)
    source = re.sub(r'<meta\b(?=[^>]*\b(?:name|property)="(?:description|og:description|twitter:description)")[^>]*>',
                    lambda m:re.sub(r'\bcontent="[^"]*"', f'content="{description}"', m[0]), source)
    def selector(match):
        def option(m):
            model = m[1]
            prefix = {"de":"ab", "en":"from", "it":"da"}[lang]
            return f'<option value="{model}">{MODELS[model]} · {prefix} CHF {bounds[model][0]}</option>'
        return re.sub(r'<option value="(458|portofino)">[^<]*</option>', option, match[0])
    source = re.sub(r'<select id="rateModel"[^>]*>.*?</select>', selector, source, flags=re.S)
    path.write_text(source)

# The German FAQ has one canonical URL. Keep the visible answers and structured
# data identical for both vehicle selections, including the no-JavaScript view.
def german_rate(package):
    price = format(package["price"], ",").replace(",", "’")
    mileage = "unbegrenzten Kilometern" if package["km"] == "Unlimited" else package["km"] + " km"
    return f"CHF {price} mit {mileage}"

day = []
weekend = ["Das Wochenendpaket umfasst 48 Stunden."]
for model, packages in by_model.items():
    name = MODELS[model]
    day.append(
        f"Zwölf Stunden im {name} kosten ab {german_rate(packages['P12_L'])}. "
        f"Für 24 Stunden zahlst du {german_rate(packages['P24_L200'])}, "
        f"{german_rate(packages['P24_L500'])} oder {german_rate(packages['P24_U'])}."
    )
    weekend.append(
        f"Beim {name} wählst du zwischen {german_rate(packages['WE_500'])} "
        f"und {german_rate(packages['WE_800'])}."
    )
weekend.append("Die genauen Abhol- und Rückgabezeiten stimmen wir bei der Buchung ab.")
faq_answers = [
    " ".join(day),
    " ".join(weekend),
    f"Drei Stunden im Ferrari 458 Italia kosten {german_rate(by_model['458']['P3_U'])}, "
    f"im Ferrari Portofino {german_rate(by_model['portofino']['P3_U'])}. "
    "Bei beiden Modellen sind für 6, 12 und 24 Stunden Pakete mit unbegrenzten Kilometern verfügbar. "
    "Das Kilometerpaket gilt für die gesamte Mietdauer. Bei Paketen mit Kilometerlimit kostet "
    "jeder zusätzliche Kilometer CHF 5.",
]
faq_page = ROOT / "pages/de/pricing.html"
source = faq_page.read_text()
for n, answer in enumerate(faq_answers, 1):
    source, count = re.subn(
        fr'(<p class="pricingFaqAnswer" id="pricingFaqA{n}">)[^<]*(</p>)',
        lambda m: m[1] + escape(answer) + m[2], source
    )
    if count != 1:
        raise ValueError(f"Missing or duplicated German pricing FAQ answer {n}")

# All six existing questions, including shared booking conditions, come from
# the same public accordion. A missing pair should fail the build.
cards = re.findall(r'<details class="pricingFaqItem">(.*?)</details>', source, flags=re.S)
questions = []
for card in cards:
    question = re.search(r'<summary[^>]*>([^<]+)</summary>', card)
    answer = re.search(r'<p class="pricingFaqAnswer"[^>]*>([^<]+)</p>', card)
    if not question or not answer:
        raise ValueError("Incomplete German pricing FAQ item")
    questions.append({"@type": "Question", "name": unescape(question[1]),
                      "acceptedAnswer": {"@type": "Answer", "text": unescape(answer[1])}})
if len(questions) != 6 or len({q["name"] for q in questions}) != len(questions):
    raise ValueError("Expected six distinct German pricing FAQ items")
faq_schema = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": questions}
source, count = re.subn(r'(<script id="pricing-faq-schema" type="application/ld\+json">).*?(</script>)',
                        lambda m: m[1] + json.dumps(faq_schema, ensure_ascii=False, separators=(",", ":")) + m[2],
                        source, flags=re.S)
if count != 1:
    raise ValueError("Missing or duplicated German pricing FAQ schema")
faq_page.write_text(source)
