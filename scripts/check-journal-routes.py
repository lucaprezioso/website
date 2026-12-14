"""Check Journal headers, article route illustrations and driving links offline."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
SVG = '{http://www.w3.org/2000/svg}'


def google_directions(url):
    parsed = urlsplit(url)
    if parsed.hostname not in {'maps.google.com', 'www.google.com', 'google.com'}:
        return False
    params = parse_qs(parsed.query)
    return '/dir/' in parsed.path or '/directions' in parsed.path or 'saddr' in params or 'daddr' in params


class RoutePanels(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.panels = []
        self.orphan_embeds = []
        self.header_car_selector = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get('class', '').split()
        if 'carSelect' in classes or 'carToggle' in classes:
            if any(name == 'header' for name, _ in self.stack):
                self.header_car_selector = True
        panel = self.stack[-1][1] if self.stack else None
        if 'routeMap' in classes:
            panel = {'images': [], 'links': []}
            self.panels.append(panel)
        if panel is not None:
            if tag == 'img':
                panel['images'].append(a)
            if tag == 'a' and google_directions(a.get('href', '')):
                panel['links'].append(a['href'])
        elif tag == 'iframe' and google_directions(a.get('src', '')):
            self.orphan_embeds.append(a['src'])
        if tag not in VOID:
            self.stack.append((tag, panel))

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break


def check_illustration(image, article):
    url = urlsplit(image.get('src', ''))
    if url.scheme or url.netloc or not url.path or not image.get('alt', '').strip():
        return False
    path = unquote(url.path)
    asset = (ROOT / path.lstrip('/') if path.startswith('/') else article.parent / path).resolve()
    if not asset.is_relative_to(ROOT) or not asset.is_file() or not asset.stat().st_size:
        return False
    if asset.suffix.lower() == '.svg':
        doc = ET.parse(asset).getroot()
        line = doc.find(f'.//{SVG}path[@id="route-line"]')
        # A map with only a background and waypoint markers is a known failure.
        return line is not None and bool(re.search('[LlHhVvQqCcAaSsTt]', line.get('d', '')))
    return asset.suffix.lower() in {'.webp', '.png', '.jpg', '.jpeg', '.avif'}


def check_directions(link):
    query = parse_qs(urlsplit(link).query)
    # Google Maps URLs on mobile browsers support up to three intermediate stops.
    return (query.get('api') == ['1'] and query.get('travelmode') == ['driving']
            and bool(query.get('origin')) and bool(query.get('destination'))
            and len(query.get('waypoints', [''])[0].split('|')) <= 3)


def main():
    failures = []
    n_articles = n_indexes = n_maps = 0
    for path in ROOT.rglob('*.html'):
        source = path.read_text(encoding='utf-8')
        is_article = '/assets/journal-reading.css' in source
        if not is_article and '/assets/journal-listing.js' not in source:
            continue
        parser = RoutePanels()
        parser.feed(source)
        name = path.relative_to(ROOT)
        if parser.header_car_selector:
            failures.append(f'{name}: Journal header contains a car selector')
        if not is_article:
            n_indexes += 1
            continue
        n_articles += 1
        for _ in parser.orphan_embeds:
            failures.append(f'{name}: directions embed needs a local route illustration in a routeMap panel')
        for index, panel in enumerate(parser.panels, 1):
            n_maps += 1
            if not any(check_illustration(image, path) for image in panel['images']):
                failures.append(f'{name}, map {index}: missing a local, labelled route illustration with a route line')
            if not panel['links'] or not all(check_directions(link) for link in panel['links']):
                failures.append(f'{name}, map {index}: check the driving link, endpoints and mobile waypoint limit')
    if failures:
        raise SystemExit('\n'.join(failures))
    print(f'Checked {n_maps} route panels across {n_articles} Journal articles and {n_indexes} Journal indexes.')


if __name__ == '__main__':
    main()
