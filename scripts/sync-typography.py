"""Include shared type on static pages, including new pages. Use --check for read-only CI."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
CSS = '/assets/typography.css'
LINK = f'<link rel="stylesheet" href="{CSS}">'
EXCLUDE = {'assets', 'data', 'media', 'netlify', 'node_modules', 'scripts', 'tests', 'vendor'}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.end = None
        self.in_head = False
        self.redirect = False
        self.linked = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'head':
            self.in_head = True
        if tag == 'meta' and (a.get('http-equiv') or '').lower() == 'refresh':
            self.redirect = True
        if tag == 'link' and 'stylesheet' in (a.get('rel') or '').lower().split():
            url = urlsplit(urljoin('/' + self.path.as_posix(), a.get('href') or ''))
            if url.netloc or url.scheme or url.path != CSS:
                return
            if self.linked or not self.in_head:
                raise ValueError(f'{self.path} needs a single {CSS} link inside the head')
            self.linked = True

    def handle_endtag(self, tag):
        if tag == 'head' and self.in_head:
            self.end = self.getpos()
            self.in_head = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if a link is missing')
    check = parser.parse_args().check
    stylesheet = ROOT / CSS.lstrip('/')
    if not stylesheet.is_file() or not stylesheet.stat().st_size:
        raise SystemExit(f'Missing or empty {CSS}')

    pending = []
    count = 0
    for path in sorted(ROOT.rglob('*.html')):
        relative = path.relative_to(ROOT)
        if any(part.startswith('.') or part in EXCLUDE for part in relative.parts) or path.is_symlink():
            continue
        text = path.read_bytes().decode('utf-8')
        page = Page(relative)
        page.feed(text)
        page.close()
        if page.redirect:
            continue
        if page.end is None:
            raise SystemExit(f'{relative} needs an explicit <head> and </head>')
        count += 1
        if not page.linked:
            # Insert at the parsed closing tag, preserving all source bytes and line endings.
            line, column = page.end
            offset = sum(len(s) + 1 for s in text.split('\n', line - 1)[:-1]) + column
            newline = '\r\n' if '\r\n' in text else '\n'
            pending.append((path, text[:offset] + LINK + newline + text[offset:]))

    if check and pending:
        raise SystemExit(f'Missing {CSS} in ' + ', '.join(str(p.relative_to(ROOT)) for p, _ in pending))
    for path, updated in pending:
        path.write_bytes(updated.encode('utf-8'))
    print(f'Checked {count} pages for {CSS}. Added {len(pending)} links.')


if __name__ == '__main__':
    main()
