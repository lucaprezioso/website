"""Check the organic source templates used to render the paid destinations."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path


class CampaignTemplate(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()
        self.sections = []
        self.section_classes = Counter()
        self.shared_script_count = 0
        self.masked_forms = 0
        self.images = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids[attrs['id']] += 1
        if tag == 'img':
            self.images.add(attrs.get('src', ''))
        if tag == 'section':
            self.sections.append(attrs.get('id'))
            self.section_classes.update(attrs.get('class', '').split())
        if tag == 'script' and attrs.get('src', '').split('?')[0] == '/assets/lo.js':
            self.shared_script_count += 1
        if tag == 'form' and attrs.get('data-clarity-mask') == 'true':
            self.masked_forms += 1


root = Path(__file__).resolve().parents[1]
rentals = ('index.html', 'en/index.html', 'it/index.html')
gifts = ('pages/de/ferrari-gutschein-zuerich.html', 'pages/ferrari-gift-voucher-zurich.html',
         'pages/it/buono-regalo-ferrari-zurigo.html')
for entry in rentals + gifts:
    template = CampaignTemplate()
    template.feed((root / entry).read_text(encoding='utf-8'))
    required = ('showcase', 'pricing', 'packagesGrid', 'request', 'carId', 'packageId',
                'pickupLocation', 'quoteForm', 'formTitle', 'contact') if entry in rentals else (
                    'gift-request', 'gift-package', 'carId', 'navRequest')
    for element_id in required:
        if template.ids[element_id] != 1:
            raise ValueError(f'{entry} must contain exactly one #{element_id} for paid landing pages')
    if template.shared_script_count != 1 or template.masked_forms < 1:
        raise ValueError(f'{entry} is missing the shared script or masked enquiry form')
    if entry in rentals and template.sections.index('showcase') >= template.sections.index('pricing'):
        raise ValueError(f'{entry} requires #showcase before #pricing for paid rendering')
    if entry in gifts and template.section_classes['vg-hero'] != 1:
        raise ValueError(f'{entry} requires exactly one vg-hero section for the gift landing page')

# These editorial blocks and photographs feed the wedding Edge renderer.
weddings = ('pages/de/ferrari-mieten-hochzeit-zuerich.html', 'pages/ferrari-wedding-car-rental-zurich.html',
            'pages/it/noleggio-ferrari-matrimonio-zurigo.html')
for entry in weddings:
    template = CampaignTemplate()
    template.feed((root / entry).read_text(encoding='utf-8'))
    for key in ('wedding-models', 'wedding-timing', 'wedding-decoration', 'wedding-self-drive'):
        if template.sections.count(key) != 1:
            raise ValueError(f'{entry} requires one wedding source section #{key}')
    for photo in ('/media/unwatermarked/gallery/wedding-couple-with-car-480.webp', '/media/wedding-portofino-lake-480.webp',
                  '/media/gallery/wedding-couple-inside-480.webp'):
        if photo not in template.images:
            raise ValueError(f'{entry} is missing wedding campaign source image {photo}')
