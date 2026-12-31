"""Check lastmod after the page generators have run, using only the standard library.

The XML remains the public source of dates. A digest covers main copy, title,
description and JSON-LD. Whitespace, CSS, styles, navigation and script bundles
do not set dates. A changed digest requests editorial review, never an automatic
date bump. After a review, update the XML only for substantive changes, then run
this script with --record in the built tree and commit the review file with it.
Use --strict in QA to treat outstanding editorial reviews as errors.
Explicit update labels, time values and structured modification dates must
agree in every mode, including --record. A page can be newer than its article.
"""
import argparse
import hashlib
from html.parser import HTMLParser
import json
import re
from pathlib import Path
from datetime import date, datetime
from zoneinfo import ZoneInfo
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / 'scripts' / 'sitemap-review.json'
DOMAIN = 'https://luxuryobsession.ch'
NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'


# A removed or hidden label on a guide must not silently disable its check.
GUIDES = {
    '/de/alpenpaesse-sportwagen-touren': 'de',
    '/en/supercar-alpine-routes': 'en',
    '/it/itinerari-alpini-supercar': 'it',
}
LABEL = {'de': 'Aktualisiert', 'en': 'Updated', 'it': 'Aggiornato'}
UPDATED = re.compile(r'\b(Aktualisiert|Updated|Aggiornato)\s*:?\s*$', re.I)
MONTHS = {
    'de': 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(),
    'en': 'January February March April May June July August September October November December'.split(),
    'it': 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(),
}
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())


def spellings(day, lang, guide):
    """Existing editorial formats. No dependency on the build machine's locale."""
    full = MONTHS[lang][day.month - 1]
    short = full[:3]
    if guide and lang == 'en':
        yield f'{day.day} {short} {day.year}'
        return
    yield day.strftime('%d/%m/%Y' if lang == 'it' else '%d.%m.%Y')
    if guide:
        return
    for month in (full, short, short + '.', 'Sept.' if day.month == 9 else short):
        for number in (str(day.day), f'{day.day:02}'):
            yield f"{number}{'.' if lang == 'de' else ''} {month} {day.year}"


def entities(value):
    # Only page-level records. Nested offers and related articles can have their own dates.
    if isinstance(value, list):
        for item in value:
            yield from entities(item)
    elif isinstance(value, dict):
        yield value
        if '@graph' in value:
            yield from entities(value['@graph'])


def check_updates(page, url, stamp):
    path = url[len(DOMAIN):]
    guide = GUIDES.get(path)
    articles = [item for item in page.items if item.get('@type') in ('Article', 'BlogPosting')]
    dates = [item for item in (articles or page.items) if 'dateModified' in item]
    if guide:
        if (page.lang != guide or len(articles) != 1 or articles[0].get('@type') != 'Article'
                or articles[0].get('mainEntityOfPage') != url
                or articles[0].get('inLanguage') != guide + '-CH'):
            raise ValueError(f'Check guide language and Article identity on {url}')
        if len(page.updates) != 1 or page.article_times != 1:
            raise ValueError(f'Expected one visible update date on {url}')
    if not page.updates:
        # An article with separate publication and update dates needs both roles distinguished.
        if any(a.get('datePublished') and a.get('dateModified')
               and a['datePublished'] != a['dateModified'] for a in articles):
            raise ValueError(f'Missing visible update label on {url}')
        return
    if len(dates) != 1:
        raise ValueError(f'Expected one matching dateModified on {url}')
    raw = dates[0]['dateModified']
    try:
        day = date.fromisoformat(raw)
    except (ValueError, TypeError):
        raise ValueError(f'Invalid dateModified on {url}: {raw!r}') from None
    if day.isoformat() != raw or raw > stamp:
        raise ValueError(f'Check dateModified {raw!r} against sitemap lastmod {stamp} on {url}')
    for label, iso, text in page.updates:
        if (LABEL.get(page.lang) != label or iso != raw
                or text not in spellings(day, page.lang, guide)):
            raise ValueError(f'Update mismatch on {url}: {label} {text!r}, '
                             f'datetime={iso!r}, dateModified={raw!r}')


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.parts = []
        self.section = None
        self.skip = False
        self.structured = False
        self.main = False
        self.lang = None
        self.items = []
        self.updates = []
        self.ancestors = []
        self.before = ''
        self.time = None
        self.article_times = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'html':
            self.lang = attrs.get('lang', '').split('-')[0]
        if tag not in VOID:
            hidden = ('hidden' in attrs or attrs.get('aria-hidden') == 'true'
                      or tag == 'template' or bool(re.search(r'display\s*:\s*none|visibility\s*:\s*hidden',
                                                             attrs.get('style') or '', re.I)))
            self.ancestors.append((tag, hidden, 'articleDates' in (attrs.get('class') or '').split()))
        if tag == 'time' and not any(el[1] for el in self.ancestors):
            self.time = (self.before, attrs.get('datetime'), [])
            if self.section == 'main' and any(el[2] for el in self.ancestors):
                self.article_times += 1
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
        if tag == 'time' and self.time is not None:
            prefix, iso, parts = self.time
            self.time = None
            text = ' '.join(''.join(parts).split())
            # Some templates put "Updated" inside <time>, others immediately before it.
            match = re.match(r'^(Aktualisiert|Updated|Aggiornato)\s*:?\s+', text, re.I)
            if match:
                self.updates.append((match[1], iso, text[match.end():]))
            elif match := UPDATED.search(prefix):
                self.updates.append((match[1], iso, text))
        for index in range(len(self.ancestors) - 1, -1, -1):
            if self.ancestors[index][0] == tag:
                del self.ancestors[index:]
                break
        if tag in ('script', 'style'):
            self.skip = self.structured = False
        if tag == self.section:
            self.section = None

    def handle_data(self, data):
        if not self.skip and not any(el[1] for el in self.ancestors):
            if data.strip():
                self.before = data.strip()
            if self.time is not None:
                self.time[2].append(data)
        if self.structured:
            value = json.loads(data)
            self.items.extend(entities(value))
            self.parts.append(json.dumps(value, sort_keys=True, ensure_ascii=False))
        elif self.section and not self.skip:
            self.parts.append(data)


def fingerprint(path, url, stamp):
    source = (ROOT / path).resolve()
    if ROOT not in source.parents or source.suffix != '.html' or not source.is_file():
        raise ValueError(f'Check sitemap destination for {url}')
    page = Page()
    page.feed(source.read_text(encoding='utf-8'))
    page.close()
    if page.canonical != [url] or not page.main:
        raise ValueError(f'Check canonical or main content for {url} in {path}')
    check_updates(page, url, stamp)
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
        results[path] = [stamp, fingerprint(routes.get(path, default), url, stamp)]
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
