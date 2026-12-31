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
    return (f'<table class="seoTable" tabindex="0" data-region-panel="{model}" aria-label="Tarife {MODELS[model]}">'
            f'<caption>{escape(MODELS[model])} ab Nänikon</caption>'
            '<thead><tr><th>Dauer</th><th>Km</th><th>Preis mit km-Limit</th><th>Preis unbegrenzt</th></tr></thead>'
            '<tbody>' + "".join(rows) + '</tbody></table>')
uster = ROOT / "pages/de/ferrari-mieten-uster.html"
result, count = re.subn(r"(<!-- uster-tariffs:start -->).*?(<!-- uster-tariffs:end -->)",
                        lambda m: m[1] + " ".join(uster_table(model) for model in MODELS) + m[2],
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


def regional_amount(amount, lang):
    value = format(amount, ",")
    return "CHF " + (value if lang == "en" else value.replace(",", "’"))


def regional_distance(package, lang):
    if package["km"] == "Unlimited":
        return {"de": "unbegrenzte km", "en": "unlimited km", "it": "km illimitati"}[lang]
    return f'{package["km"]} km'


def regional_duration(package, lang, *, compact=False):
    hours = re.fullmatch(r"(\d+)h", package["duration"])
    if hours:
        if compact and lang == "de":
            return hours[1] + " Std."
        units = {"de": ("Stunde", "Stunden"), "en": ("hour", "hours"), "it": ("ora", "ore")}
        singular, plural = units[lang]
        return hours[1] + " " + (singular if hours[1] == "1" else plural)
    # Preserve the catalogue's weekday and weekly formats if either becomes its entry offer.
    return package_terms(package, lang, regional_distance(package, lang)).split(", ", 1)[0]


def regional_terms(package, lang):
    return regional_duration(package, lang) + " · " + regional_distance(package, lang)


def mobile_hq_offer(package, lang):
    sentence = {
        "de": "<strong>Ab {price}</strong> für {duration} bei Abholung in Nänikon",
        "en": "<strong>From {price}</strong> for {duration} with pickup in Nänikon",
        "it": "<strong>Da {price}</strong> per {duration} con ritiro a Nänikon",
    }[lang]
    amount = escape(regional_amount(package["price"], lang))
    return sentence.format(price=amount,
                           duration=escape(regional_duration(package, lang, compact=True)))


CITY_CARD_COPY = {
    "de": {
        "group": "Ferrari-Modell auswählen", "from": "Ab", "more": "Mehr erfahren",
        "pickup": "Abholung in Nänikon",
        "458": "Im 458 Italia in Rosso Corsa sitzt der frei saugende V8 direkt hinter dir. Daytona-Sitze, Carbon im Cockpit und die Schalt-LEDs am Carbon-Lenkrad bringen ein Stück Formel 1 auf die Landstrasse.",
        "portofino": "Mit versenkbarem Hardtop und 600 PS starkem V8 lädt der Portofino zur Ausfahrt zu zweit ein. Das adaptive MagneRide-Fahrwerk sorgt für Komfort, im Cockpit erwarten euch beige Daytona-Sitze und ein Carbon-Lenkrad mit Schalt-LEDs. Auf dem Beifahrerdisplay lassen sich Drehzahl und eingelegter Gang mitverfolgen.",
    },
    "en": {
        "group": "Choose a Ferrari model", "from": "From", "more": "Learn more",
        "pickup": "Pickup in Nänikon",
        "458": "In the Rosso Corsa 458 Italia, the naturally aspirated V8 sits just behind you. Daytona seats, carbon-fibre cockpit trim and shift LEDs on the carbon-fibre steering wheel bring a little Formula 1 to a Swiss country road.",
        "portofino": "Lower the retractable hardtop to enjoy the sound of the 600 PS V8. Adaptive MagneRide suspension smooths the ride, while beige Daytona seats and a carbon-fibre steering wheel with shift LEDs set the scene for a grand tour for two. The passenger display shows the engine revs and the selected gear.",
    },
    "it": {
        "group": "Scegli un modello Ferrari", "from": "Da", "more": "Scopri di più",
        "pickup": "Ritiro a Nänikon",
        "458": "Sulla 458 Italia in Rosso Corsa il V8 aspirato è alle tue spalle. I sedili Daytona, gli inserti in carbonio e i LED di cambiata sul volante in carbonio portano un tocco di Formula 1 sulle strade svizzere.",
        "portofino": "A tetto rigido abbassato, il V8 da 600 CV accompagna la vostra gita in due. Le sospensioni adattive MagneRide rendono il viaggio confortevole. A bordo trovate sedili Daytona beige e un volante in carbonio con LED di cambiata. Il display del passeggero mostra il regime del motore e la marcia inserita.",
    },
}


def city_handover_label(desktop_card, local, lang):
    # Reuse the published meeting place and its preposition in each language.
    # The handover for Davos, for example, is in Chur.
    field = "cityPickup" if local else "cityAltPlace"
    match = re.search(rf'<span class="{field}"[^>]*>([^<]+)</span>', desktop_card)
    if not match:
        raise ValueError(f"Missing handover location in {field}")
    label = unescape(match[1]).strip()
    if local:
        prefix, suffix = {"de": ("inkl. ", ""), "en": ("includes ", ""), "it": ("", " inclusi")}[lang]
        label = label.removeprefix(prefix).removesuffix(suffix)
    return label[0].upper() + label[1:]


def city_card(model, lang, featured, fee, handover_label):
    copy = CITY_CARD_COPY[lang]
    entry = min(catalogues[model], key=lambda package: package["price"])
    starting = regional_amount(entry["price"], lang)
    rows = [(copy["pickup"], regional_terms(entry, lang), starting)]
    if handover_label:
        rows.append((handover_label, regional_terms(featured, lang), regional_amount(featured["price"] + fee, lang)))

    # Each desktop summary quotes the actual handover point. An HQ-only page
    # has just its Nänikon offer, without a second starting price beneath it.
    place, local_terms, local_amount = rows[-1]
    long_label, short_label = {
        "de": ("Übergabe und Rücknahme", "Übergabe"),
        "en": ("Pickup and return", "Pickup"),
        "it": ("Ritiro e riconsegna", "Ritiro"),
    }[lang]
    short_place = place.replace(long_label, short_label, 1)
    local_summary = (f'<span class="pd-local"><span class="pd-amount">{escape(local_amount)}</span>'
                     f'<span class="pd-terms">{escape(local_terms)} · {escape(short_place)}</span></span>')
    hq_summary = ""
    if handover_label:
        period = regional_duration(entry, lang, compact=True)
        hq_summary = (f'<span class="pd-hq">{escape(copy["pickup"])} · {escape(period)} '
                      f'{copy["from"].lower()} {escape(starting)}</span>')

    # Different tariffs need their own duration and mileage; equal tariffs share the line above.
    common_terms = len({terms for _, terms, _ in rows}) == 1
    duration = f'<p class="zm-duration">{escape(rows[0][1])}</p>' if common_terms else ""
    rates = []
    for place, terms, amount in rows:
        detail = "" if common_terms else f"<small>{escape(terms)}</small>"
        rates.append(f"<div><dt>{escape(place)}{detail}</dt><dd>{escape(amount)}</dd></div>")
    return (
        f'<article class="zm-card" data-model="{model}">\n'
        f'<button class="zm-toggle" type="button" data-city-car="{model}" aria-controls="zm-details-{model}" aria-expanded="false">\n'
        '<span class="zm-pic"></span><span class="zm-summary">'
        f'<span class="zm-name">{MODELS[model]}</span>'
        f'<span class="zm-price">{copy["from"]} {starting}</span>'
        f'{local_summary}{hq_summary}<span class="zm-more">{copy["more"]}</span></span></button>\n'
        f'<div class="zm-details" id="zm-details-{model}" hidden>'
        f'<p>{escape(copy[model])}</p>{duration}<dl class="zm-rates">'
        + "".join(rates) + "</dl></div>\n</article>"
    )


def update_city_opening(source, path, lang, package_id, fee):
    # The source identifies which handover is featured. The amount and mileage
    # for that model come from the same catalogue as the search description.
    city_cards = {}

    def update_card(match):
        model = match["model"]
        if model not in by_model or model in city_cards:
            raise ValueError(f"Unexpected city model {model} in {path}")
        primary = by_model[model][package_id]
        local = match["pickup"] == "local"
        fields = {
            "terms": regional_terms(primary, lang),
            "amount": regional_amount(primary["price"] + (fee if local else 0), lang),
        }
        card = match[0]
        if model == "458":
            # The wider source can fill half of the desktop comparison at 2x.
            card = card.replace("ferrari-458-hotel-compact-1080.webp 1080w\"",
                                "ferrari-458-hotel-compact-1080.webp 1080w, "
                                "/media/homepage/ferrari-458-hotel-compact-1280.webp 1280w, "
                                "/media/homepage/ferrari-458-hotel-compact-1382.webp 1382w\"")
        if fee:
            if local:
                entry = min(catalogues[model], key=lambda p: p["price"])
                prefix = {"de": "ab ", "en": "from ", "it": "da "}[lang]
                fields["alt-amount"] = prefix + regional_amount(entry["price"], lang)
                fields["alt-details"] = regional_terms(entry, lang)
                card, count = re.subn(r'(<span class="cityAltMobile">).*?(</span>)',
                                      lambda m: m[1] + mobile_hq_offer(entry, lang) + m[2],
                                      card, flags=re.S)
                if count != 1:
                    raise ValueError(f"Missing or duplicate mobile pickup offer in {path}")
            else:
                fields["alt-amount"] = regional_amount(primary["price"] + fee, lang)
                fee_note = {"de": "inkl. {} Übergabegebühr", "en": "includes the {} handover fee",
                            "it": "supplemento di {} incluso"}[lang]
                fields["alt-details"] = fee_note.format(regional_amount(fee, lang))

        def price_text(field):
            name = field["name"]
            if name not in fields:
                raise ValueError(f"Unexpected or duplicate city offer field {name} in {path}")
            return field["open"] + escape(fields.pop(name)) + "</span>"

        card = re.sub(r'(?P<open><span\b[^>]*\bdata-city-value="(?P<name>[^"]+)"[^>]*>)[^<]*</span>',
                      price_text, card)
        if fields:
            raise ValueError(f"Missing city offer fields {sorted(fields)} in {path}")
        handover = city_handover_label(card, local, lang) if fee else None
        city_cards[model] = city_card(model, lang, primary, fee, handover)
        return card

    pattern = (r'<button\b(?=[^>]*\bdata-city-car="(?P<model>[^"]+)")'
               r'(?=[^>]*\bdata-city-rate="(?P<pickup>local|hq)")[^>]*>.*?</button>')
    result = re.sub(pattern, update_card, source, flags=re.S)
    if set(city_cards) != set(MODELS):
        raise ValueError(f"Missing city opening model in {path}")
    # The same responsive pictures serve the native fallback and the enhanced city cards.
    template = ('<template data-city-cards>\n<div class="zm-cards" role="group" aria-label="'
                + CITY_CARD_COPY[lang]["group"] + '">\n'
                + "\n".join(city_cards[model] for model in MODELS) + "\n</div>\n</template>")
    pattern = r'(<div class="cityModels"[^>]*>.*?</button>\s*</div>)(?:\s*<template data-city-(?:mobile-)?cards>.*?</template>)?'
    result, count = re.subn(pattern, lambda match: match[1] + "\n" + template, result, flags=re.S)
    if count != 1:
        raise ValueError(f"Expected one city opening in {path}")
    return result


for region, (package_id, fee, places) in regional_examples.items():
    for lang, place, directory in zip(("de", "en", "it"), places, ("pages/de", "pages", "pages/it")):
        filename = "ferrari-rental-" + region
        if lang == "de" and region == "naenikon":
            filename = "ferrari-mieten-uster"
        path = ROOT / directory / (filename + ".html")
        examples = []
        for model in ("portofino", "458"):
            package = by_model[model][package_id]
            mileage = regional_distance(package, lang)
            amount = regional_amount(package["price"] + fee, lang)
            examples.append(f'{MODELS[model]} {amount} ({mileage})')
        hours = by_model["458"][package_id]["duration"][:-1]
        prep_it = "ad" if place.startswith("A") else "a"
        prefix = {"en":f"{hours} hours with handover in {place}", "it":f"{hours} ore con ritiro {prep_it} {place}",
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
        source = re.sub(r'<meta\b[^>]+>', update_meta, path.read_text())
        if lang == "de" and region in ("aargau", "st-gallen", "solothurn"):
            for model in MODELS:
                base_price = by_model[model][package_id]["price"]
                for pickup, total in (("base", base_price), ("local", base_price + fee)):
                    marker = f'<span data-intro-fare="{model}-{pickup}">'
                    pattern = re.escape(marker) + r'[^<]*</span>'
                    source, count = re.subn(pattern, marker + regional_amount(total, lang) + "</span>", source)
                    if count != 1:
                        raise ValueError(f"Expected one {model}/{pickup} opening fare in {path}")
        if region == "basel":
            seen_models = set()
            def upgrade_mileage(match):
                model = match["model"]
                if model in seen_models or model not in by_model:
                    raise ValueError(f"Unexpected Basel model {model} in {path}")
                seen_models.add(model)
                rates = by_model[model]
                difference = int(rates["P12_L"]["km"]) - int(rates["P6_L"]["km"])
                # Each model's alternative must also make sense in unstyled HTML.
                name = MODELS[model]
                sentence = {
                    "de": f"Beim {name} sind im 12-Stunden-Paket {difference} km mehr enthalten als im 6-Stunden-Paket.",
                    "en": f"For the {name}, the 12-hour package includes {difference} km more than the six-hour package.",
                    "it": f"Per la {name}, il pacchetto da 12 ore include {difference} km in più rispetto a quello da 6 ore.",
                }[lang]
                return match["opening"] + escape(sentence) + "</span>"
            pattern = (r'(?P<opening><span\b(?=[^>]*\bdata-region-panel="(?P<model>[^"]+)")'
                       r'(?=[^>]*\bdata-mileage-upgrade\b)[^>]*>)[^<]*</span>')
            source = re.sub(pattern, upgrade_mileage, source)
            if seen_models != set(MODELS):
                raise ValueError(f"Missing model-specific Basel mileage comparison in {path}")
        path.write_text(update_city_opening(source, path, lang, package_id, fee))

# Service-wide and model-specific offers use different price ranges.
bounds = {key: (min(p["price"] for p in rates), max(p["price"] for p in rates))
          for key, rates in catalogues.items()}

# The national selector quotes the lowest catalogue price in both its static
# fallback and its interactive card. Its delivery table is independent.
national_pages = {
    "de": "pages/de/ferrari-mieten-schweiz.html",
    "en": "en/ferrari-rental-switzerland.html",
    "it": "it/noleggio-ferrari-svizzera.html",
}
for lang, filename in national_pages.items():
    path = ROOT / filename
    source = path.read_text()
    updated = source
    for model, (lowest, _) in bounds.items():
        amount = escape(regional_amount(lowest, lang))
        pattern = rf'(<span\b[^>]*\bdata-swiss-price="{model}"[^>]*>[^<]*?)CHF[^<]*(</span>)'
        updated, count = re.subn(pattern, lambda m: m[1] + amount + m[2], updated)
        if count != 2:
            raise ValueError(f"Expected fallback and interactive starting prices for {model} in {filename}")
    if updated != source:
        path.write_text(updated)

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

# Journal cards quote the entry offer on both phone and desktop.
journal_entries = {model: min(rates, key=lambda p: p["price"]) for model, rates in catalogues.items()}

# The route advice compares actual trip lengths to specific packages. A change
# to the included distances or hours needs new advice, not a number swap.
drive_terms = {
    # ID          hours    458 Italia   Portofino
    "P3_U":     ("3h",   "Unlimited", "100"),
    "P6_L":     ("6h",   "200",       "150"),
    "P6_U":     ("6h",   "Unlimited", "Unlimited"),
    "P12_L":    ("12h",  "300",       "200"),
    "P12_L500": ("12h",  "500",       "500"),
    "P12_U":    ("12h",  "Unlimited", "Unlimited"),
}
for key, (duration, italia, portofino) in drive_terms.items():
    for model, mileage in (("458", italia), ("portofino", portofino)):
        package = by_model[model][key]
        if (package["duration"], package["km"]) != (duration, mileage):
            raise ValueError(f"Review the scenic guides and three-hour copy for {model} {key}: terms changed")


def sync_drive_prices(path, lang, models):
    source = path.read_text()
    for model in models:
        amount = regional_amount(by_model[model]["P3_U"]["price"], lang).replace(" ", "\u00a0")
        source, count = re.subn(
            fr'(<span data-drive-price="{model}">)[^<]*(</span>)',
            lambda match: match[1] + amount + match[2], source
        )
        if count != 1:
            raise ValueError(f"Missing or duplicate three-hour price for {model} in {path.name}")
    if path.name == "ferrari-rental-zurich.html" and lang == "en":
        start = regional_amount(journal_entries["458"]["price"], lang)
        source, count = re.subn(
            r'(<meta content="Ferrari 458 Italia rental from )CHF\s[\d,’]+(?=:)',
            lambda match: match[1] + start, source
        )
        if count != 3:
            raise ValueError("Check the English 458 search and social starting prices")
    if source != path.read_text():
        path.write_text(source)


for lang, folder in (("de", "de"), ("en", ""), ("it", "it")):
    sync_drive_prices(ROOT / "pages" / folder / "scenic_switzerland_drives_from_zurich.html", lang, MODELS)
sync_drive_prices(ROOT / "pages/de/ferrari-mieten-zuerich.html", "de", ("458",))
sync_drive_prices(ROOT / "pages/ferrari-rental-zurich.html", "en", ("458",))

journal_field = re.compile(
    r'(<span\b[^>]*\bdata-journal-(?P<field>from|terms)="(?P<model>458|portofino)"[^>]*>)[^<]*(</span>)'
)

def journal_offers(source, lang):
    def field_value(match):
        entry = journal_entries[match["model"]]
        if match["field"] == "from":
            value = CITY_CARD_COPY[lang]["from"] + " " + regional_amount(entry["price"], lang)
        else:
            distance = regional_distance(entry, lang)
            if lang == "de" and entry["km"] == "Unlimited":
                distance = "ohne Kilometerlimit"
            value = regional_duration(entry, lang) + " · " + distance
        return match[1] + escape(value) + "</span>"
    return journal_field.sub(field_value, source)

for path in ROOT.rglob("*.html"):
    source = path.read_text()
    if "data-journal-from=" in source:
        lang = re.search(r'<html\b[^>]*\blang="([^"-]+)', source)[1]
        updated = journal_offers(source, lang)
        if updated != source:
            path.write_text(updated)
            source = updated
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
    "de": "Zwölf Stunden im {car} kosten ab CHF {p12} mit {km12} km, 24 Stunden ab CHF {p24} mit {km24} km und 48 Stunden ab CHF {p48} mit {km48} km.",
    "en": "Twelve hours in the {car} start at CHF {p12} with {km12} km, 24 hours at CHF {p24} with {km24} km and 48 hours at CHF {p48} with {km48} km.",
    "it": "Per la {car}, il prezzo per 12 ore parte da CHF {p12} con {km12} km, per 24 ore da CHF {p24} con {km24} km e per 48 ore da CHF {p48} con {km48} km.",
}
italia_paths = {"de":"/ferrari-mieten-zuerich", "en":"/en/ferrari-rental-zurich", "it":"/it/noleggio-ferrari-zurigo"}
descriptions = {
    "de": "Preise für Ferrari 458 Italia (ab CHF {italia}) und Ferrari Portofino (ab CHF {portofino}): 3 Stunden bis eine Woche, Kilometer, Kaution und Liefergebühren im Vergleich.",
    "en": "Rates for the Ferrari 458 Italia (from CHF {italia}) and Ferrari Portofino (from CHF {portofino}): 3 hours to a full week, with mileage, deposit and delivery fees compared.",
    "it": "Tariffe della Ferrari 458 Italia (da CHF {italia}) e della Ferrari Portofino (da CHF {portofino}): da 3 ore a una settimana, con chilometri, cauzione e costi di consegna."
}
comparison = {
    "de": "Drei Stunden ab Nänikon kosten im {portofino} CHF {pf_price} mit {pf_km} und im {italia} CHF {it_price} mit {it_km}.",
    "en": "For three hours from Nänikon, the {portofino} costs CHF {pf_price} with {pf_km} and the {italia} CHF {it_price} with {it_km}.",
    "it": "Per tre ore da Nänikon, la {portofino} costa CHF {pf_price} con {pf_km} e la {italia} CHF {it_price} con {it_km}.",
}

# The active model controls the EN/IT answers just as it does the summary.
# Generate both from the same public catalogue and leave the German comparison intact.
def pricing_answers(lang, model):
    name = MODELS[model]
    packages = by_model[model]

    def distance(key):
        km = packages[key]["km"]
        if km == "Unlimited":
            return "unlimited kilometres" if lang == "en" else "chilometri illimitati"
        return km + " km"

    def rate(key):
        price = format(packages[key]["price"], ",").replace(",", "," if lang == "en" else "’")
        with_km = "with" if lang == "en" else "con"
        return f"CHF {price} {with_km} {distance(key)}"

    if lang == "en":
        return [
            f"A 12-hour rental of the {name} starts at {rate('P12_L')}. "
            f"For 24 hours, choose between {rate('P24_L200')}, {rate('P24_L500')} or {rate('P24_U')}.",
            f"The 48-hour Weekend Escape in the {name} costs {rate('WE_500')} or {rate('WE_800')}. "
            "We agree the exact pickup and return times when confirming your booking.",
            f"The 3-hour Brief Escape in the {name} includes {distance('P3_U')}. "
            "Unlimited mileage is available for 6, 12 and 24 hours. The mileage allowance covers the entire rental period. "
            "For packages with a mileage limit, additional kilometres cost CHF 5 each.",
        ]
    return [
        f"Il noleggio della {name} per 12 ore parte da {rate('P12_L')}. "
        f"Per 24 ore puoi scegliere tra {rate('P24_L200')}, {rate('P24_L500')} oppure {rate('P24_U')}.",
        f"Il pacchetto Weekend Escape di 48 ore con la {name} costa {rate('WE_500')} oppure {rate('WE_800')}. "
        "Gli orari esatti di ritiro e restituzione vengono concordati alla conferma della prenotazione.",
        f"Il pacchetto Breve Fuga di 3 ore con la {name} include {distance('P3_U')}. "
        "Per 6, 12 e 24 ore sono disponibili pacchetti con chilometri illimitati. "
        "I chilometri inclusi si riferiscono all’intera durata del noleggio. "
        "Nei pacchetti con un limite di chilometri, ogni chilometro aggiuntivo costa CHF 5.",
    ]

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
        fields["km3"] = ({"de":"unbegrenzten Kilometern","en":"unlimited km","it":"km illimitati"}[lang]
                         if fields["km3"] == "Unlimited" else fields["km3"] + " km")
        key, prefix = ("portofino", "pf") if model == "portofino" else ("italia", "it")
        entry_fields.update({key: fields["car"], prefix + "_price": fields["p3"], prefix + "_km": fields["km3"]})
        rows.append(f'<p data-only-model="{model}">{intro_templates[lang].format(**fields)}</p>')
    source, count = re.subn(r'(<!-- intro-tariffs:start -->).*?(<!-- intro-tariffs:end -->)',
                            lambda m:m[1]+"".join(rows)+m[2], path.read_text(), flags=re.S)
    if count != 1:
        raise ValueError(f"Missing price introduction in {path}")
    lead = comparison[lang].format(**entry_fields)
    source, count = re.subn(r"(<!-- entry-comparison:start -->).*?(<!-- entry-comparison:end -->)",
                            lambda m:m[1] + lead + m[2], source, flags=re.S)
    if count != 1:
        raise ValueError(f"Missing entry comparison in {path}")
    description = escape(descriptions[lang].format(italia=bounds["458"][0], portofino=bounds["portofino"][0]), quote=True)
    source = re.sub(r'<meta\b(?=[^>]*\b(?:name|property)="(?:description|og:description|twitter:description)")[^>]*>',
                    lambda m:re.sub(r'\bcontent="[^"]*"', f'content="{description}"', m[0]), source)
    def selector(match):
        def option(m):
            model = m[1]
            # The adjacent introduction and table already show prices.
            return f'<option value="{model}">{MODELS[model]}</option>'
        return re.sub(r'<option value="(458|portofino)">[^<]*</option>', option, match[0])
    source = re.sub(r'<select id="rateModel"[^>]*>.*?</select>', selector, source, flags=re.S)
    if lang in ("en", "it"):
        answers = {model: pricing_answers(lang, model) for model in MODELS}
        for index in range(3):
            content = " ".join(f'<span data-only-model="{model}">{escape(items[index])}</span>'
                               for model, items in answers.items())
            source, count = re.subn(
                fr'(<p class="pricingFaqAnswer" id="pricingFaqA{index + 1}">).*?(</p>)',
                lambda m:m[1] + content + m[2], source, flags=re.S)
            if count != 1:
                raise ValueError(f"Missing or duplicate FAQ answer {index + 1} in {path}")
    path.write_text(source)

    # Direct visits replace this introduction with the two cards. Internal
    # visits and clients without scripts keep the same comparison as text.
    gift = ROOT / vouchers[lang]
    source, count = re.subn(r"(<!-- voucher-comparison:start -->).*?(<!-- voucher-comparison:end -->)",
                            lambda m:m[1] + lead + m[2], gift.read_text(), flags=re.S)
    if count != 1:
        raise ValueError(f"Missing or duplicate voucher comparison in {gift}")
    gift.write_text(source)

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
