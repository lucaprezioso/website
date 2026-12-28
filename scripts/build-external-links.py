"""Mark third-party links in the built pages, after the reviews have been rendered.

First-party navigation, fragments, telephone links, email and consent links are
left intact. Existing relationship tokens (e.g. license or nofollow) are kept.
"""
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SKIP = {'assets', 'data', 'media', 'netlify', 'node_modules', 'scripts', 'tests', 'vendor'}
HINTS = {
    'loTabHint': {
        'en': 'Opens in a new tab',
        'de': 'Öffnet sich in einem neuen Tab',
        'it': 'Si apre in una nuova scheda',
    },
    'loFilmTabHint': {
        'en': 'Plays here when available. The YouTube link opens in a new tab.',
        'de': 'Wiedergabe wenn möglich direkt hier. Der YouTube-Link öffnet sich in einem neuen Tab.',
        'it': 'Se possibile, il video si avvia qui. Il link a YouTube si apre in una nuova scheda.',
    },
}


def external(href):
    url = urlsplit(href.strip())
    host = (url.hostname or '').lower().rstrip('.')
    if not host or url.scheme not in ('https', 'http', ''):
        return False
    return not any(host == d or host.endswith('.' + d)
                   for d in ('luxuryobsession.ch', 'luxuryobsession.it'))


# Only change attributes of the current opening tag. Keep the rest byte-for-byte.
ATTR = re.compile(r'''(\s+)([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?''')


def attributes(raw, updates):
    def replace(match):
        key = match[2].lower()
        if key not in updates:
            return match[0]
        return f'{match[1]}{key}="{escape(updates.pop(key))}"'
    tag = ATTR.sub(replace, raw[:-1])
    return tag + ''.join(f' {key}="{escape(val)}"' for key, val in updates.items()) + '>'


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.source = source
        self.lines = [0] + [m.end() for m in re.finditer('\n', source)]
        self.lang = 'de'
        self.ids = set()
        self.hints = set()
        self.edits = []
        self.body_end = None
        self.external_count = 0

    def position(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'html':
            self.lang = (a.get('lang') or 'de').lower().split('-')[0]
        if a.get('id'):
            self.ids.add(a['id'])
        link = tag == 'a' and external(a.get('href') or '')
        # The voucher WhatsApp button uses window.open with noopener.
        if not link and not (tag == 'button' and a.get('id') == 'gift-whatsapp'):
            return
        raw = self.get_starttag_text()
        start = self.position()
        after = start + len(raw)
        updates = {}
        if link:
            self.external_count += 1
            if a.get('target') != '_blank':
                updates['target'] = '_blank'
            rel = (a.get('rel') or '').split()
            if 'noopener' not in rel:
                updates['rel'] = ' '.join(rel + ['noopener'])
        # Inline video players keep their click handlers and YouTube fallback.
        hint = 'loFilmTabHint' if 'filmLink' in (a.get('class') or '').split() else 'loTabHint'
        self.hints.add(hint)
        descriptions = (a.get('aria-describedby') or '').split()
        if hint not in descriptions:
            updates['aria-describedby'] = ' '.join(descriptions + [hint])
        end = self.source.find('</' + tag + '>', after)
        if end >= 0 and '↗' in unescape(self.source[after:end]) and 'data-lo-has-arrow' not in a:
            updates['data-lo-has-arrow'] = ''
        if updates:
            self.edits.append((start, after, attributes(raw, updates)))

    def handle_endtag(self, tag):
        if tag == 'body':
            self.body_end = self.position()

    def render(self):
        self.feed(self.source)
        self.close()
        missing = self.hints.difference(self.ids)
        if missing:
            if self.body_end is None:
                raise ValueError('Missing closing body tag')
            notes = ''.join(f'<span hidden id="{hint}">{HINTS[hint][self.lang]}</span>'
                            for hint in sorted(missing))
            self.edits.append((self.body_end, self.body_end, notes))
        chunks = []
        last = 0
        for start, end, replacement in self.edits:
            chunks.extend([self.source[last:start], replacement])
            last = end
        return ''.join(chunks) + self.source[last:]


if __name__ == '__main__':
    total = changed = 0
    for path in sorted(ROOT.rglob('*.html')):
        if path.is_symlink() or any(s.startswith('.') or s in SKIP for s in path.relative_to(ROOT).parts):
            continue
        original = path.read_bytes().decode('utf-8')
        page = Page(original)
        result = page.render()
        total += page.external_count
        if original != result:
            path.write_bytes(result.encode('utf-8'))
            changed += 1
    print(f'Checked {total} external links. Updated {changed} pages.')
