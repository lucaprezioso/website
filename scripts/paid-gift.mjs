// The paid gift pages use the real, localised voucher form and its existing Netlify
// and conversion handlers. Only the presentation and paid-page navigation differ.
export const voucherSource = {
  de: '/ferrari-gutschein-zuerich',
  en: '/en/ferrari-gift-voucher-zurich',
  it: '/it/buono-regalo-ferrari-zurigo'
};

const wording = {
  de: {
    eyebrow: 'Ferrari-Gutschein · Zürich', title: 'Einmal selbst Ferrari fahren.',
    intro: 'Du schenkst die Fahrt. Den Termin vereinbart die beschenkte Person später mit uns. Die Fahrt beginnt mit der persönlichen Übergabe in Nänikon bei Zürich.',
    choose: 'Ferrari für den Gutschein auswählen', styles: ['Zweisitziges Coupé mit V8-Saugmotor.', 'Offener Gran Turismo mit V8-Biturbo.'],
    hours: 'Stunden', unlimited: 'unbegrenzte Kilometer', included: 'km inklusive',
    request: 'Gutschein anfragen', amount: 'Wunschbetrag verschenken', giftTitle: 'Für den Moment des Auspackens', delivery: 'Mit dem Namen der beschenkten Person und deinem Namen. Als PDF per E-Mail oder als gedruckte Karte per Post (+ CHF 5).', exterior: ['Unser roter Ferrari 458 Italia im Seitenprofil vor den Schweizer Bergen', 'Unser Ferrari Portofino in Rosso Corsa mit offenem Verdeck'],
    alt: 'Der persönliche Geschenkgutschein von Luxury Obsession'
  },
  en: {
    eyebrow: 'Ferrari gift vouchers · Zurich', title: 'Give them the driver’s seat.',
    intro: 'You choose the drive. They choose a date with us later. Both Ferraris are collected in Nänikon, near Zurich.',
    choose: 'Choose a Ferrari for the voucher', styles: ['A naturally aspirated V8 behind the seats', 'Open-top touring with a twin-turbo V8'],
    hours: 'hours', unlimited: 'unlimited mileage', included: 'km included',
    request: 'Enquire about a driving voucher', amount: 'Give a custom amount', giftTitle: 'Something they can unwrap', delivery: 'We add their name and yours. Choose a PDF by email or a printed gift card by post for an extra CHF 5.', exterior: ['Our red Ferrari 458 Italia in profile in the Swiss mountains', 'Our Rosso Corsa Ferrari Portofino with the roof down'],
    alt: 'Personalised Luxury Obsession gift voucher'
  },
  it: {
    eyebrow: 'Buoni regalo Ferrari · Zurigo', title: 'Regala una Ferrari da guidare.',
    intro: 'Tu scegli l’esperienza. Chi riceve il buono concorderà con noi la data della guida. Il ritiro è a Nänikon, vicino a Zurigo, per entrambe le Ferrari.',
    choose: 'Scegli la Ferrari per il buono', styles: ['Il V8 aspirato alle spalle', 'A cielo aperto con il V8 biturbo'],
    hours: 'ore', unlimited: 'km illimitati', included: 'km inclusi',
    request: 'Richiedi il buono regalo', amount: 'Regala un importo libero', giftTitle: 'Un regalo da scartare', delivery: 'Sul buono scriviamo il nome di chi lo riceve e di chi lo regala. Puoi scegliere il PDF via e-mail o il buono stampato per posta (+ CHF 5).', exterior: ['La nostra Ferrari 458 Italia rossa di profilo tra le montagne svizzere', 'La nostra Ferrari Portofino in Rosso Corsa a tetto aperto'],
    alt: 'Buono regalo personalizzato di Luxury Obsession'
  }
};

function hero(lang, offers) {
  const copy = wording[lang];
  const cards = ['458', 'portofino'].map((model, i) => {
    const offer = offers[model].P3_U;
    const km = offer.km === 'Unlimited' ? copy.unlimited : Number(offer.km) + ' ' + copy.included;
    const duration = offer.duration.replace(/^(\d+)h$/, '$1 ' + copy.hours);
    const family = i === 0 ? '/media/ferrari-458-model-profile-' : '/media/portofino/portofino-roof-down-';
    const small = i === 0 ? 400 : 480;
    return `<a class="pg-choice" data-pg-model="${model}" href="#${model}"${i === 0 ? ' aria-current="true"' : ''}>
      <img class="pg-car-photo" src="${family}${small}.webp" srcset="${family}${small}.webp ${small}w, ${family}800.webp 800w" sizes="(max-width:760px) 45vw, (max-width:1400px) 24vw, 330px" width="${small}" height="${i === 0 ? 600 : 320}" alt="${copy.exterior[i]}" decoding="async">
      <span class="pg-choice-copy"><strong>Ferrari ${i === 0 ? '458 Italia' : 'Portofino'}</strong><span class="pg-style">${copy.styles[i]}</span>
      <b>CHF ${Number(offer.price)}</b><small>${duration} · ${km}</small></span></a>`;
  }).join('');
  return `<section class="pg-hero"><div class="pg-intro"><p class="pg-eyebrow">${copy.eyebrow}</p><h1>${copy.title}</h1><p class="pg-lead">${copy.intro}</p></div>
    <figure class="pg-photo"><img src="/media/luxury-obsession-gutschein-900.webp" width="900" height="675" alt="${copy.alt}" decoding="async"><figcaption><strong>${copy.giftTitle}</strong><span>${copy.delivery}</span></figcaption></figure>
    <div class="pg-offers"><div class="pg-choices" role="group" aria-label="${copy.choose}">${cards}</div>
    <div class="pg-actions"><a class="btn btnPrimary" href="#458/gift-request-P3_U" data-pg-request="P3_U">${copy.request}</a>
    <a href="#458/gift-request-AMOUNT" data-pg-request="AMOUNT">${copy.amount}</a></div></div></section>`;
}

export function renderPaidGift(html, route, publicUrl, offers) {
  const { lang, languageUrls, home } = route;
  const config = `<script>window.LO_IS_ADS_LANDING=true;window.LO_ADS_INTENT="gift";window.LO_HOME_URL=${JSON.stringify(home)};window.LO_LANGUAGE_URLS=${JSON.stringify(languageUrls)};window.LO_NAV_REQUEST_URL="#458/gift-request";window.LO_NAV_VOUCHER_URL="#458/gift-options";</script>`;
  // The paid gift opening supplies its own model cards.
  html = html.replace(/<script\b[^>]*\bdata-lo-voucher-picker\b[^>]*><\/script>/gi, '');
  // Remove organic-only discovery metadata, selector styles and the old hero's mobile preload.
  html = html.replace(/<link\b[^>]*>/gi, tag => {
    if (/\bdata-lo-voucher-picker\b|\brel="canonical"|\bhreflang=|\bas="image"/i.test(tag)) return '';
    return tag;
  });
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, '')
    .replace(/<meta\b[^>]*>/gi, tag => {
      if (/name="robots"/i.test(tag)) return '<meta name="robots" content="noindex, nofollow, max-image-preview:large">';
      if (/property="og:url"/i.test(tag)) return `<meta property="og:url" content="${publicUrl}">`;
      return tag;
    })
    .replace(/<a\b[^>]*\bdata-lang="(de|en|it)"[^>]*>/gi, (tag, key) => tag.replace(/href="[^"]*"/i, `href="${languageUrls[key]}"`))
    .replace(/<section class="vg-hero">[\s\S]*?<\/section>/, hero(lang, offers));
  // Keep the organic driver-seat story and its selected-car cockpit image.
  // The photographed exteriors are now part of the offer choices above it.
  let driverStory = '';
  html = html.replace(/<section class="vg-section vg-story">[\s\S]*?<\/section>/, block => {
    driverStory = block.replace('<section class="vg-section vg-story">', '<section class="vg-section vg-story pg-driver-story">')
      .replace(/<figure>[\s\S]*?<\/figure>/, '');
    return '';
  });
  // Prioritise packages, preparation, genuine recipient reviews, FAQ and enquiry.
  // The long editorial stories, secondary gift article links and extra duplicate
  // voucher photograph remain on the organic voucher page.
  html = html.replace(/<p class="vg-lead">[\s\S]*?<\/p>/, '')
    .replace(/<section class="(?:vg-section vg-story|vg-section vg-voucher|vg-hosts)">[\s\S]*?<\/section>/g, '')
    .replace(/<section class="vg-section">(?:(?!<\/section>)[\s\S])*?<div class="vg-related">[\s\S]*?<\/section>/, '')
    .replace(/(<a\b[^>]*\bid="navRequest"[^>]*>)/, tag => tag.replace(/href="[^"]*"/, 'href="#458/gift-request"'))
    .replace('</head>', '<link rel="stylesheet" href="/assets/paid-gift.css">' + config + '<script defer src="/assets/paid-gift.js?v=ef058eb6980c"></script></head>');
  return html.replace(/(<section [^>]*\bid="gift-options"[^>]*>[\s\S]*?<\/section>)/, block => block + driverStory);
}
