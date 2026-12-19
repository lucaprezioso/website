// Rendering for the paid rental funnel. Prices and mileage are supplied by the catalogue build.
const wording = {
  de: {
    eyebrow: 'Selbst fahren · Zürich', selected: 'Deine Auswahl', choose: 'Ferrari für die Anfrage wählen',
    rates: 'Weitere Fahrpakete', cta: 'Verfügbarkeit anfragen', weddingCta: 'Hochzeitsdatum anfragen',
    unlimited: 'Unbegrenzte Kilometer', included: 'km inklusive', hours: 'Stunden',
    film: 'Den Ferrari 458 Italia in Fahrt sehen', alternative: 'Andere Fahrmöglichkeit',
    descriptor: ['Zweisitziges Mittelmotor-Coupé mit V8-Saugmotor.', 'Offener Gran Turismo mit V8-Biturbo.'],
    focused: ['Im 458 Italia sitzt du tief, den frei saugenden V8 direkt hinter dir. Wir zeigen dir in Nänikon das Cockpit, bevor du selbst losfährst.', 'Am Zürichsee das Hardtop öffnen, auf der längeren Etappe den Komfort eines Gran Turismo geniessen. Deinen Portofino übernimmst du in Nänikon.'],
    regional: (city, region) => [`Persönliche Übergabe · ${city.names.de}`, `Ferrari mieten ${region}`, `Wir vereinbaren den Treffpunkt ${city.locative.de} mit dir. Beide Preise enthalten die Übergabe für CHF ${city.delivery}. In Nänikon entfällt die Liefergebühr.`],
    rental: ['Selbst fahren · Zürich', 'Ferrari mieten in Zürich', 'Coupé oder Cabrio? Beide Ferrari fährst du selbst. Die Abholung in Nänikon bei Zürich ist in beiden Preisen enthalten.'],
    switzerland: ['Selbst fahren · Schweiz', 'Ferrari mieten in der Schweiz', 'Deine Fahrt beginnt in Nänikon bei Zürich. Für eine Übergabe an einem anderen Ort wählst du im Formular den gewünschten Treffpunkt.'],
    drive: ['Selbst fahren · Nänikon', 'Selbst am Steuer eines Ferrari', 'Wir zeigen dir vor der Fahrt Schaltung und Bedienelemente. Du brauchst einen gültigen Führerausweis seit mindestens drei Jahren und musst mindestens 21 Jahre alt sein.'],
    wedding: ['Hochzeit · Zürich', 'Welcher Ferrari passt zu eurer Hochzeit?', 'Für eure Fahrt von der Trauung zum Fest stehen ein zweisitziges Coupé und ein Cabrio zur Wahl. Ihr fahrt selbst. Die Preise gelten bei Abholung in Nänikon.'],
    rateTitle: 'Fahrpakete nach Dauer', rateLead: 'Wähle die Dauer und anschliessend das Paket für deine Anfrage. Die Preise gelten bei Abholung in Nänikon.',
    weddingRates: 'Wählt die Dauer und anschliessend das Paket für eure Anfrage. Die Preise gelten bei Abholung in Nänikon.',
    regionalRates: city => `Wähle die Dauer und dann dein Paket. Die angezeigten Preise enthalten CHF ${city.delivery} für die Übergabe ${city.locative.de}.`,
    rateNote: 'Mindestalter 21 Jahre, gültiger Führerausweis seit mindestens drei Jahren. Die rückzahlbare Kaution kommt separat hinzu.',
    location: 'Übergabe', base: 'Nänikon bei Zürich', focus458: 'Ferrari 458 Italia mieten', focusPort: 'Ferrari Portofino mieten',
  },
  en: {
    eyebrow: 'Self-drive · Zurich', selected: 'Your selection', choose: 'Choose a Ferrari for your enquiry',
    rates: 'Explore driving packages', cta: 'Request availability', weddingCta: 'Enquire about your wedding date',
    unlimited: 'Unlimited mileage', included: 'km included', hours: 'hours',
    film: 'Watch the Ferrari 458 Italia on the road', alternative: 'Another way to drive',
    descriptor: ['Two-seat, mid-engined coupé with a naturally aspirated V8.', 'Open-top grand tourer with a twin-turbo V8.'],
    focused: ['Sit low in the cockpit with the naturally aspirated V8 just behind your seat. We’ll show you around the 458 Italia before you set off from Nänikon.', 'Lower the hardtop by Lake Zurich and settle into the Portofino for a longer drive. Collect your twin-turbo V8 grand tourer in Nänikon.'],
    regional: (city, region) => [`Personal handover · ${city.names.en}`, `Drive a Ferrari ${region}`, `We’ll agree a meeting point ${city.locative.en} with you. Both prices include the CHF ${city.delivery} handover. Collection in Nänikon carries no delivery fee.`],
    rental: ['Self-drive · Zurich', 'Drive a Ferrari in Zurich', 'Choose a mid-engined coupé or an open-top grand tourer. You drive either car yourself, with collection in Nänikon near Zurich included.'],
    switzerland: ['Self-drive · Switzerland', 'Rent a Ferrari in Switzerland', 'Start your drive in Nänikon near Zurich. If another handover point suits your itinerary, choose it in the enquiry form.'],
    drive: ['Self-drive · Nänikon', 'Take the wheel of a Ferrari', 'We’ll take you through the controls and gearshift before your drive. Drivers must be at least 21 and have held a valid licence for at least three years.'],
    wedding: ['Wedding · Zurich', 'Your wedding arrival in a Ferrari', 'Drive from the ceremony to the reception together in a two-seat coupé or, when the weather suits, with the top down. Both offers include collection in Nänikon.'],
    rateTitle: 'Driving packages by duration', rateLead: 'Choose a duration, then a package for your enquiry. Prices include collection in Nänikon.',
    regionalRates: city => `Choose your duration, then a package. Each price includes the CHF ${city.delivery} handover ${city.locative.en}.`,
    rateNote: 'Drivers must be at least 21 and have held a valid licence for three years. A separate refundable deposit applies.',
    location: 'Handover', base: 'Nänikon near Zurich', focus458: 'Drive the Ferrari 458 Italia', focusPort: 'Drive the Ferrari Portofino',
  },
  it: {
    eyebrow: 'Alla guida · Zurigo', selected: 'La tua scelta', choose: 'Scegli la Ferrari per la tua richiesta',
    rates: 'Scopri i pacchetti di guida', cta: 'Richiedi disponibilità', weddingCta: 'Verifica la data delle nozze',
    unlimited: 'Chilometri illimitati', included: 'km inclusi', hours: 'ore',
    film: 'Guarda la Ferrari 458 Italia su strada', alternative: 'Un’altra esperienza di guida',
    descriptor: ['Coupé a due posti con V8 aspirato in posizione centrale.', 'Gran turismo a cielo aperto con V8 biturbo.'],
    focused: ['Siedi in basso, con il V8 aspirato alle tue spalle. Prima di partire da Nänikon ti mostriamo il posto di guida e i comandi della 458 Italia.', 'Sul lago di Zurigo puoi aprire il tetto rigido. Nelle tappe più lunghe ritrovi il comfort di una gran turismo con V8 biturbo. Il ritiro è a Nänikon.'],
    regional: (city, region) => [`Consegna di persona · ${city.names.it}`, `Noleggia una Ferrari ${region}`, `I prezzi indicati includono la consegna e il ritiro ${city.locative.it}. Se ritiri e riconsegni la Ferrari a Nänikon, risparmi CHF ${city.delivery}.`],
    rental: ['Alla guida · Zurigo', 'Noleggia una Ferrari a Zurigo', 'Una coupé a motore centrale o una gran turismo da guidare a cielo aperto. Al volante ci sei tu. Entrambi i prezzi includono il ritiro a Nänikon, vicino a Zurigo.'],
    switzerland: ['Alla guida · Svizzera', 'Noleggia una Ferrari in Svizzera', 'Parti da Nänikon, vicino a Zurigo. Se preferisci ricevere la vettura in un’altra località, indica il luogo di consegna nel modulo.'],
    drive: ['Alla guida · Nänikon', 'Al volante di una Ferrari', 'Prima della partenza ti illustriamo il cambio e i comandi. Per guidare occorrono almeno 21 anni e una patente valida conseguita da almeno tre anni.'],
    wedding: ['Matrimonio · Zurigo', 'Il vostro arrivo in Ferrari', 'Dalla cerimonia al ricevimento, potete guidare la coupé a due posti o, se la giornata lo permette, la cabrio a tetto aperto. Il ritiro a Nänikon è incluso.'],
    rateTitle: 'Pacchetti di guida per durata', rateLead: 'Scegli la durata e poi il pacchetto da indicare nella richiesta. I prezzi comprendono il ritiro a Nänikon.',
    weddingRates: 'Scegliete la durata e il pacchetto per il vostro matrimonio. I prezzi includono il ritiro a Nänikon.',
    regionalRates: city => `Scegli la durata e poi il pacchetto. Ogni prezzo include il supplemento di CHF ${city.delivery} per la consegna e il ritiro ${city.locative.it}.`,
    rateNote: 'Età minima 21 anni e patente valida da almeno tre anni. È prevista una cauzione rimborsabile separata.',
    location: 'Ritiro', base: 'Nänikon presso Zurigo', focus458: 'Guida la Ferrari 458 Italia', focusPort: 'Guida la Ferrari Portofino',
  },
};

const photos = {
  '458': ['/media/unwatermarked/ferrari-458-italia-front-', [[480,'480'],[810,'810'],[1080,'1080']],1080,720],
  location458: ['/media/homepage/ferrari-458-hotel-compact-', [[480,'480'],[640,'640'],[800,'800'],[1080,'1080'],[1382,'1382']],1382,747],
  portofino: ['/media/portofino/portofino-roof-down', [[480,'-480'],[800,'-800'],[1280,'']],1280,853],
  wedding: ['/media/gallery/wedding-couple-with-car-', [[480,'480'],[960,'960'],[1086,'1086']],1086,1448],
};

function photo(key) {
  const [base, variants, width, height] = photos[key];
  const srcset = variants.map(([w, suffix]) => `${base}${suffix}.webp ${w}w`).join(', ');
  return `<img class="paid-photo" alt="" width="${width}" height="${height}" src="${base}${variants[0][1]}.webp" srcset="${srcset}" sizes="(max-width:700px) 45vw, (max-width:979px) 47vw, (max-width:1400px) 20vw, 270px" decoding="async" fetchpriority="high">`;
}

const filmCopy = {
  de: ['Ferrari 458 Italia', 'Auf der Passstrasse', '458-Film abspielen', 'Ein roter Ferrari 458 Italia auf einer kurvigen Bergstrasse. Film ohne Ton.'],
  en: ['Ferrari 458 Italia', 'On the mountain pass', 'Play the 458 film', 'A red Ferrari 458 Italia follows a winding mountain road. Silent film.'],
  it: ['Ferrari 458 Italia', 'Sulla strada del passo', 'Guarda il film della 458', 'Una Ferrari 458 Italia rossa percorre i tornanti di una strada di montagna. Filmato senza audio.'],
};

// Match the container padding, desktop column and maximum width of the shared opening.
// The same candidates on the early hint and image prevent a second poster download.
const posterSrc = '/media/poster_720.webp';
const posterSrcset = [480, 720, 960, 1200].map(width => `/media/poster_${width}.webp ${width}w`).join(', ');
const posterSizes = '(max-width:700px) 100vw, (max-width:760px) calc(100vw - 2rem), (max-width:979px) calc(100vw - 3rem), (max-width:1179px) calc(54vw - 1.6rem), (max-width:1512px) calc(58.7vw - 1.2rem), 862px';
const filmHint = `<link rel="preload" as="image" href="${posterSrc}" imagesrcset="${posterSrcset}" imagesizes="${posterSizes}" fetchpriority="high">`;

function driveFilm(lang) {
  const [model, title, action, description] = filmCopy[lang];
  return `<div class="drive-film">
    <a href="/media/458-home-horizontal-720p.mp4" data-drive-film data-description="${description}">
      <img src="${posterSrc}" srcset="${posterSrcset}" sizes="${posterSizes}" fetchpriority="high" width="1280" height="720" alt="" decoding="async">
      <span class="drive-film-title"><span>${model}</span> <strong>${title}</strong></span> <span class="drive-film-action"><i aria-hidden="true"></i><span>${action} · 0:23</span></span>
    </a>
  </div>`;
}

function money(value, lang) {
  return 'CHF ' + String(value).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '’');
}

export function campaignOffers(route, city, offers) {
  const t = wording[route.lang];
  // A regional campaign can have a more specific meeting area for its quoted price.
  const handover = city?.handover ? { ...city, ...city.handover } : city;
  const [eyebrow, heading, lead] = city ? t.regional(handover, city.locative[route.lang]) : t[route.mode];
  const rentalId = ['bern', 'basel'].includes(route.city) ? 'P6_L' : 'P3_U';
  const location = city ? handover.names[route.lang] : t.base;
  let ferrari458Photo = '458';
  if (city || route.mode === 'rental') ferrari458Photo = 'location458';
  if (route.mode === 'wedding') ferrari458Photo = 'wedding';
  const cards = Object.entries(offers).map(([id, packages], index) => {
    const p = packages[rentalId];
    const terms = `${parseInt(p.duration,10)} ${t.hours} · ${p.km === 'Unlimited' ? t.unlimited : p.km + ' ' + t.included}`;
    const name = id === '458' ? 'Ferrari 458 Italia' : 'Ferrari Portofino';
    return `<button class="paid-model-card" type="button" data-paid-model="${id}" aria-pressed="${id === '458'}">
      <span class="paid-image-wrap">${photo(id === '458' ? ferrari458Photo : id)}<span class="paid-choice-sign" aria-hidden="true">✓</span></span>
      <span class="paid-model-copy"><span class="paid-car-name">${name}</span><span class="paid-car-detail">${t.descriptor[index]}</span><span class="paid-price">${money(p.price + (city?.delivery || 0), route.lang)}</span><span class="paid-terms">${terms}</span></span>
    </button>`;
  }).join('');
  const focusHeading = route.mode === 'rental' ? `<span class="paid-focused paid-for-458">${t.focus458}</span><span class="paid-focused paid-for-portofino">${t.focusPort}</span>` : '';
  const focusLead = route.mode === 'rental' ? `<span class="paid-focused paid-for-458">${t.focused[0]}</span><span class="paid-focused paid-for-portofino">${t.focused[1]}</span>` : '';
  const cinematic = route.mode === 'drive';
  const locationLayout = ['rental', 'city', 'switzerland'].includes(route.mode);
  const leadWithOffers = locationLayout || cinematic;
  const leadHtml = `<p class="paid-lead"><span class="paid-general">${lead}</span>${focusLead}</p>`;
  const film = driveFilm(route.lang);
  const html = `<section id="paid-hero" class="paid-drive" data-paid-offer data-package-id="${rentalId}" data-pickup="${city?.pickup || 'NANIKON'}" data-fee="${city?.delivery || 0}">
    <div class="container${locationLayout ? ' paid-location' : ''}" id="top"><div class="paid-intro"><p class="paid-eyebrow">${eyebrow}</p><h1><span class="paid-general">${heading}</span>${focusHeading}</h1>${leadWithOffers ? '' : leadHtml}</div>
    <div class="drive-composition${cinematic ? ' drive-cinematic' : ''}">${cinematic ? film : ''}<div class="drive-offers">${leadWithOffers ? leadHtml : ''}<div class="paid-offer-grid" role="group" aria-label="${t.choose}">${cards}</div>
    <div class="paid-decision"><div class="paid-current" aria-live="polite">${t.selected} · <strong data-paid-selection>Ferrari 458 Italia</strong> · ${location}</div>
      <a id="paid-request" class="btn btnPrimary" data-paid-request href="#request">${t.cta}</a><a class="paid-rates-link" href="#pricing">${t.rates}</a></div></div>${cinematic ? '' : film}</div></div><script defer src="/assets/paid-film.js"></script></section>`;
  let packagesSub = t.rateLead;
  if (city) packagesSub = t.regionalRates(handover);
  if (route.mode === 'wedding' && t.weddingRates) packagesSub = t.weddingRates;
  return { html, filmHint, heading, lead, packagesTitle: t.rateTitle, packagesSub, packagesNote: t.rateNote };
}
