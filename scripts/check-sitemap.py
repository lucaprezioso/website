"""Check lastmod after the page generators have run, using only the standard library.

The XML remains the public source of dates. A digest covers main copy, title,
description and JSON-LD. Whitespace, CSS, styles, navigation and script bundles
do not set dates. A changed digest requests editorial review, never an automatic
date bump. After a review, update the XML only for substantive changes, then run
this script with --record in the built tree and commit the review file with it.
Use --strict in QA to treat outstanding editorial reviews as errors.
"""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
from datetime import date, datetime
from zoneinfo import ZoneInfo
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / 'scripts' / 'sitemap-review.json'
DOMAIN = 'https://luxuryobsession.ch'
NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.parts = []
        self.section = None
        self.skip = False
        self.structured = False
        self.main = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical.append(attrs.get('href'))
        if tag == 'meta' and attrs.get('name') == 'description':
            self.parts.append(attrs.get('content', ''))
        if tag == 'main':
            self.main = True
        if tag in ('title', 'main'):
            self.section = tag
        if tag in ('script', 'style'):
            self.skip = True
            self.structured = attrs.get('type') == 'application/ld+json'

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.skip = self.structured = False
        if tag == self.section:
            self.section = None

    def handle_data(self, data):
        if self.structured:
            self.parts.append(json.dumps(json.loads(data), sort_keys=True, ensure_ascii=False))
        elif self.section and not self.skip:
            self.parts.append(data)


def fingerprint(path, url):
    source = (ROOT / path).resolve()
    if ROOT not in source.parents or source.suffix != '.html' or not source.is_file():
        raise ValueError(f'Check sitemap destination for {url}')
    page = Page()
    page.feed(source.read_text(encoding='utf-8'))
    page.close()
    if page.canonical != [url] or not page.main:
        raise ValueError(f'Check canonical or main content for {url} in {path}')
    copy = ' '.join(' '.join(page.parts).split())
    return hashlib.sha256(copy.encode('utf-8')).hexdigest()


def collect():
    routes = {}
    for line in (ROOT / '_redirects').read_text(encoding='utf-8').splitlines():
        fields = line.split()
        if len(fields) >= 3 and fields[2].rstrip('!') == '200':
            routes.setdefault(fields[0], fields[1].lstrip('/'))
    today = datetime.now(ZoneInfo('Europe/Zurich')).date()
    results = {}
    for entry in ET.parse(ROOT / 'sitemap.xml').findall(NS + 'url'):
        url = entry.findtext(NS + 'loc', '').strip()
        stamp = entry.findtext(NS + 'lastmod', '').strip()
        if len(entry.findall(NS + 'loc')) != 1 or not url.startswith(DOMAIN + '/'):
            raise ValueError(f'Invalid sitemap location {url!r}')
        path = url[len(DOMAIN):]
        if path in results:
            raise ValueError(f'Duplicate URL in sitemap {url}')
        try:
            when = date.fromisoformat(stamp)
        except ValueError:
            raise ValueError(f'Invalid or missing lastmod for {url}: {stamp!r}') from None
        if len(entry.findall(NS + 'lastmod')) != 1 or when.isoformat() != stamp or when > today:
            raise ValueError(f'Check duplicate, malformed or future lastmod for {url}: {stamp!r}')
        default = path.lstrip('/') + ('index.html' if path.endswith('/') else '.html')
        results[path] = [stamp, fingerprint(routes.get(path, default), url)]
    if not results:
        raise ValueError('No URL entries in sitemap.xml')
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument('--record', action='store_true', help='Record a human-reviewed snapshot after the build')
    options.add_argument('--strict', action='store_true', help='Fail if date review is pending')
    args = parser.parse_args()
    current = collect()
    if args.record:
        lines = [f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(current[k])}' for k in sorted(current)]
        LOG.write_text('{\n' + ',\n'.join(lines) + '\n}\n', encoding='utf-8')
        print(f'Recorded date review for {len(current)} pages.')
        return
    prior = json.loads(LOG.read_text(encoding='utf-8'))
    missing = prior.keys() - current.keys()
    if missing:
        raise ValueError('Reviewed URLs missing from sitemap: ' + ', '.join(sorted(missing)))
    reviews = 0
    for location, (stamp, digest) in current.items():
        if location not in prior:
            reason = 'new sitemap URL'
        else:
            previous, before = prior[location]
            if stamp < previous:
                raise ValueError(f'Lastmod moved backwards on {location}: {previous} to {stamp}')
            if before != digest and previous == stamp:
                reason = 'page content changed without date review'
            elif previous != stamp:
                reason = 'lastmod changed, verify materiality and record the reviewed date'
            else:
                continue
        print(f'Sitemap review needed for {location} ({stamp}) — {reason}')
        reviews += 1
    print(f'Sitemap: {len(current)} canonical pages, {reviews} pending reviews.')
    if reviews and args.strict:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
