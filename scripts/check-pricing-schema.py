"""Check published JSON-LD price ranges against the rental catalogues."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://luxuryobsession.ch"
catalogues = {
    "Ferrari 458 Italia": "packages.json",
    "Ferrari Portofino": "portofino-packages.json",
}
prices = {
    model: [p["price"] for p in json.loads((ROOT / "data" / file).read_text())["packages"]]
    for model, file in catalogues.items()
}
fleet = [price for values in prices.values() for price in values]
service_pages = {
    "index.html", "en/index.html", "it/index.html",
    "pages/de/ferrari-mieten-uster.html", "pages/de/ferrari-mieten-schweiz.html",
}

def objects(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from objects(child)
    elif isinstance(value, list):
        for child in value:
            yield from objects(child)

checked = set()
for page in ROOT.rglob("*.html"):
    name = page.relative_to(ROOT).as_posix()
    for block in re.findall(r'<script\b[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', page.read_text(), re.S):
        for node in objects(json.loads(block)):
            if node.get("@id") == DOMAIN + "/#business" and "priceRange" in node:
                if node["priceRange"] != f"CHF {min(fleet)}-{max(fleet)}":
                    raise ValueError(f"Incorrect business price range in {name}")
            offer = node.get("offers")
            if not isinstance(offer, dict) or offer.get("@type") != "AggregateOffer":
                continue
            expected = prices.get(node.get("name"))
            if name in service_pages and node.get("@type") == "Service":
                expected = fleet
                checked.add(name)
            if expected and (int(offer["lowPrice"]), int(offer["highPrice"])) != (min(expected), max(expected)):
                raise ValueError(f"Incorrect aggregate offer in {name} for {node.get('name')}")
if checked != service_pages:
    raise ValueError(f"Missing shared service offers in {sorted(service_pages - checked)}")
