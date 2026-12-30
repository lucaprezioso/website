"""Render the public portal links during the static site build, before first paint.

This only reads local templates and assets. No customer state, trackers, provider
configuration or network access are needed. Run with --check on the built tree.
"""
import argparse
import hashlib
import re
from html import escape, unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXCLUDE = {'assets', 'data', 'media', 'netlify', 'node_modules', 'scripts', 'tests', 'vendor'}
PORTAL = 'https://account.luxuryobsession.ch'
LABELS = {
    'de': ('Mein Konto', 'Newsletter abonnieren', 'Sprache'),
    'en': ('My account', 'Subscribe to the newsletter', 'Language'),
    'it': ('Il mio account', 'Iscriviti alla newsletter', 'Lingua'),
}
PERSON = ('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
          'stroke-width="1.6" stroke-linecap="round" aria-hidden="true" focusable="false">'
          '<circle cx="12" cy="7.5" r="4"></circle><path d="M4 20.5c.35-8.7 15.65-8.7 16 0"></path></svg>')
SAFE = 'rel="nofollow noreferrer" referrerpolicy="no-referrer"'


def once(text, pattern):
    matches = list(re.finditer(pattern, text, re.S))
    if len(matches) != 1:
        raise ValueError(f'Expected one {pattern}, found {len(matches)}')
    return matches[0]


def mobile_languages(header, lang, title):
    """Keep the current page in each language even without JavaScript."""
    options = once(header, r'<div\b[^>]*id="langMenu"[^>]*>(.*?)</div>')[1]
    links = {}
    for attrs, label in re.findall(r'<a\b([^>]+)>([^<]+)</a>', options):
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs))
        code = attrs['data-lang']
        href = unescape(attrs['href'])
        if code in links or not href.startswith('/') or href.startswith('//'):
            raise ValueError('Check language destinations in the header')
        current = 'true' if code == lang else 'false'
        links[code] = (f'<a class="mobileLangBtn" href="{escape(href)}" hreflang="{code}" '
                       f'data-lang="{code}" lang="{code}" aria-current="{current}">{label}</a>')
    if set(links) != set(LABELS):
        raise ValueError('Expected all three language links')
    return ('<div class="mobileLangBlock loMenuLanguages">'
            f'<div class="mobileLangTitle">{title}</div><div class="mobileLangList">'
            + ''.join(links.values()) + '</div></div>')


def account_bootstrap():
    # Keep a single implementation for built pages and local source previews.
    # Only this fixed, reviewed section runs before deferred assets. It reads
    # no cookies or storage and never receives an icon code.
    source = (ROOT/'assets'/'lo.js').read_text(encoding='utf-8')
    script = once(source, r'// BEGIN ACCOUNT BOOTSTRAP\n(.*?)\n  // END ACCOUNT BOOTSTRAP')[1]
    if not script.strip().startswith('function initAccountMenu(){') or '</script' in script.lower():
        raise ValueError('Review the inline account bootstrap')
    return '<script data-lo-account-start="">(' + script.strip() + ')();</script>'


def render(text, versions, bootstrap):
    lang = once(text, r'<html\b[^>]*\slang="([^"]+)"')[1]
    account, newsletter, title = LABELS[lang]
    url = f'{PORTAL}/{lang}/'
    head = once(text, r'<header\b[^>]*>.*?</header>')[0]
    person = (f'<a class="loAccountLink" href="{url}" aria-label="{account}" '
              f'title="{account}" {SAFE}>{PERSON}</a>')
    signup = (f'<a class="loNewsletterLink" href="{url}?newsletter=1" '
              f'title="{newsletter}" {SAFE}>Newsletter</a>')
    languages = mobile_languages(head, lang, title)
    if 'data-lo-members' not in head:
        # Keep the native popover button, including all of its original attributes.
        burger = once(head, r'<button\b[^>]*id="hamburger"[^>]*>.*?</button>')[0]
        menu = once(head, r'<div\b[^>]*id="mobileMenu"[^>]*>.*?</div>')[0]
        if '<div' in menu[4:] or not head.startswith('<header>'):
            raise ValueError('Review the new header structure')
        tools = '<div class="loAccountTools">' + person + burger + '</div>'
        updated = head.replace('<header>', '<header data-lo-members="">')
        updated = updated.replace(burger, tools).replace(menu, menu[:-6] + languages + '</div>')
        text = text.replace(head, updated)
        legal = once(text, r'<div class="footerRight">.*?</div>')[0]
        text = text.replace(legal, legal[:-6] + signup + '\n</div>')
    for marker in (person, signup, languages, 'class="loAccountLink"', 'class="loNewsletterLink"'):
        if text.count(marker) != 1:
            raise ValueError('Unexpected or stale member links')
    # The complete header is available now, including the natural button size.
    # Replace an earlier copy as well, so repeated builds remain idempotent.
    start = once(text, r'</header>(?:<script data-lo-account-start="">.*?</script>)?')
    text = text[:start.start()] + '</header>' + bootstrap + text[start.end():]
    if text.count('data-lo-account-start=') != 1:
        raise ValueError('Duplicate account bootstrap')
    # Refresh these existing cache keys without adding another browser request.
    for name, digest in versions.items():
        asset = once(text, r'assets/' + re.escape(name) + r'(?:\?v=[\w.-]+)?(?=")')
        text = text[:asset.start()] + f'assets/{name}?v={digest}' + text[asset.end():]
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    versions = {name: hashlib.sha256((ROOT/'assets'/name).read_bytes()).hexdigest()[:12]
                for name in ('lo.js', 'car-navigation.css', 'typography.css')}
    bootstrap = account_bootstrap()
    pending = {}
    count = 0
    for path in sorted(ROOT.rglob('*.html')):
        rel = path.relative_to(ROOT)
        if path.is_symlink() or any(s.startswith('.') or s in EXCLUDE for s in rel.parts):
            continue
        text = path.read_bytes().decode('utf-8')
        if 'id="hamburger"' not in text and 'class="footerRight"' not in text:
            continue  # Redirect, standalone receipt or error page.
        try:
            updated = render(text, versions, bootstrap)
        except (ValueError, KeyError) as error:
            raise SystemExit(f'{rel} — {error}') from error
        count += 1
        if text != updated:
            pending[path] = updated
    if not count or (args.check and pending):
        raise SystemExit(f'Found {count} shared layouts, {len(pending)} need member links refreshed')
    for path, updated in pending.items():
        path.write_bytes(updated.encode('utf-8'))
    print(f'Checked {count} shared layouts. Updated {len(pending)}.')


if __name__ == '__main__':
    main()
