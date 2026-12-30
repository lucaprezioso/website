// Wedding photography, car descriptions and planning advice come from the localised
// wedding pages. The rental shell supplies the same masked form and booking logic.
export const weddingSources = {
  de: '/ferrari-mieten-hochzeit-zuerich',
  en: '/en/ferrari-wedding-car-rental-zurich',
  it: '/it/noleggio-ferrari-matrimonio-zurigo',
};

const copy = {
  de: {
    area: 'Ferrari zur Hochzeit · Zürich', heading: 'Eure Fahrt von der Trauung zum Fest',
    intro: 'Eine Ankunft im roten Coupé oder eine Fahrt zu zweit im offenen Portofino. Ihr sitzt selbst am Steuer.',
    cars: 'Ferrari für eure Hochzeit wählen', reasons: ['Supersportwagen-Coupé für einen grossen Auftritt und eure Paarfotos.', 'Bei schönem Wetter zu zweit im offenen Cabrio zum Fest fahren.'],
    sel: 'Eure Auswahl', date: 'Hochzeitsdatum anfragen', base: 'Abholung in Nänikon inklusive.',
    delivery: 'Übergabe am Hotel oder Festort', venueFee: 'Wenn wir den Ferrari zu euch bringen, spart ihr euch am Hochzeitsmorgen die Fahrt nach Nänikon. Für sechs Stunden kostet die Übergabe 2027 in Zürich oder Winterthur CHF 80, in Zug CHF 140 und in Luzern CHF 190. In Zürich und Winterthur ist sie ab zwölf Stunden inklusive. Den genauen Treffpunkt, die Uhrzeit und die Gebühr bestätigen wir euch persönlich.',
    tariff: '/preise', tariffLabel: 'Liefergebühren in den Tarifen ansehen',
    plans: 'Wie viel Zeit braucht ihr?', options: ['Für die Ankunft oder kurze Paarfotos', 'Unsere Empfehlung für die meisten Hochzeiten'],
    explain: ['Drei Stunden passen, wenn ihr nur zum Fest fahren möchtet oder euer Fototermin ganz in der Nähe liegt. Mit Trauung und Ortswechsel wird die Zeit schnell knapp.', 'Nach dem Ja-Wort möchten euch eure Gäste gratulieren. Mit sechs Stunden habt ihr auch Zeit für die Fahrt zum Fest und für eure Paarfotos, selbst wenn die Trauung etwas länger dauert.'],
    select: ['Drei Stunden anfragen', 'Sechs Stunden anfragen'], other: 'Alle Mietdauern ansehen',
    duration: n => n+' Stunden', unlimited: 'unbegrenzte Kilometer', inc: 'km inklusive',
    practical: 'Vor dem Hochzeitstag', venue: 'Ort der Trauung oder Feier (optional)', photo: 'Ein Moment für euch zwei.',
    choices: 'Die beiden Ferrari am Hochzeitstag', ask: 'Eure Hochzeit anfragen', lead: 'Welche Strecke habt ihr im Kopf? Nennt uns euer Datum und, wenn es schon feststeht, den Ort der Trauung oder der Feier. Wir stimmen die Übergabe mit euch ab.',
    noteVenue: 'Ort der Trauung oder Feier', faq: 'Fragen zur Hochzeit', planTitle: 'Ablauf vergleichen',
  },
  en: {
    area: 'Ferrari wedding cars · Zurich', heading: 'From the ceremony to the reception',
    intro: 'Arrive in a red coupé or take the scenic way to the reception with the roof down. The two of you have the car to yourselves.',
    cars: 'Choose your wedding Ferrari', reasons: ['A supercar coupé for a striking arrival and portraits together.', 'Drive away together with the roof down if the weather allows.'],
    sel: 'Your choice', date: 'Enquire about your wedding date', base: 'Collection in Nänikon is included.',
    delivery: 'Handover at your hotel or venue', venueFee: 'Having us bring the Ferrari to you saves a separate trip to Nänikon on your wedding morning. For a six-hour hire in 2027, handover is CHF 80 in Zurich or Winterthur, CHF 140 in Zug and CHF 190 in Lucerne. In Zurich and Winterthur it’s included from twelve hours. We’ll confirm your meeting point, time and fee with you.',
    tariff: '/en/pricing', tariffLabel: 'View handover and delivery fees',
    plans: 'How much time will you need?', options: ['For the arrival or a short portrait session', 'Our recommendation for most weddings'],
    explain: ['Three hours can work for a local arrival or a short portrait session nearby. Fitting in the ceremony and a drive between venues leaves little time to spare.', 'After the ceremony, you’ll want time for everyone to congratulate you. Six hours leaves room for the drive to the reception and your portraits together, even if the ceremony runs a little late.'],
    select: ['Enquire about three hours', 'Enquire about six hours'], other: 'See all rental durations',
    duration: n => n+' hours', unlimited: 'unlimited mileage', inc: 'km included',
    practical: 'Before the wedding day', venue: 'Ceremony or reception venue (optional)', photo: 'A moment together.',
    choices: 'How the two Ferraris fit your day', ask: 'Tell us about your wedding', lead: 'Share your date and, if you know it, the ceremony or reception venue. We’ll work out the handover and timing with you.',
    noteVenue: 'Ceremony or reception venue', faq: 'Wedding questions', planTitle: 'Compare timings',
  },
  it: {
    area: 'Ferrari per le nozze · Zurigo', heading: 'Dalla cerimonia al ricevimento',
    intro: 'Scegliete la coupé rossa per l’arrivo o la Portofino per godervi a cielo aperto il tragitto verso la festa. Al volante ci siete voi.',
    cars: 'Scegliete la Ferrari per il matrimonio', reasons: ['Una coupé supersportiva per un arrivo scenografico e le foto di coppia.', 'Se il tempo lo permette, partite insieme a cielo aperto.'],
    sel: 'La vostra scelta', date: 'Richiedete la disponibilità', base: 'Ritiro a Nänikon incluso.',
    delivery: 'Consegna in hotel o nel luogo del ricevimento', venueFee: 'Se vi portiamo la Ferrari, la mattina delle nozze vi risparmiate il viaggio a Nänikon. Per un noleggio di sei ore nel 2027, la consegna costa CHF 80 a Zurigo o Winterthur, CHF 140 a Zugo e CHF 190 a Lucerna. A Zurigo e Winterthur è inclusa a partire da dodici ore. Vi confermeremo il punto d’incontro, l’orario e il costo per il vostro itinerario.',
    tariff: '/it/pricing', tariffLabel: 'Tariffe di consegna',
    plans: 'Quanto tempo vi serve?', options: ['Per l’arrivo o qualche foto di coppia', 'La durata che consigliamo per la maggior parte dei matrimoni'],
    explain: ['Tre ore possono bastare per arrivare al ricevimento o per qualche ritratto nei dintorni. Se prevedete anche la cerimonia e uno spostamento, il tempo diventa stretto.', 'Dopo il sì ci sono gli abbracci e gli auguri degli invitati. Con sei ore avete tempo anche per il tragitto fino al ricevimento e le foto di coppia, con un po’ di margine se la cerimonia finisce più tardi.'],
    select: ['Richiedete tre ore', 'Richiedete sei ore'], other: 'Tutte le durate di noleggio',
    duration: n => n+' ore', unlimited: 'chilometri illimitati', inc: 'km inclusi',
    practical: 'Prima delle nozze', venue: 'Luogo della cerimonia o del ricevimento (facoltativo)', photo: 'Un momento per voi due.',
    choices: 'Le due Ferrari nel giorno delle nozze', ask: 'Raccontateci delle vostre nozze', lead: 'Indicate la data e, se lo avete già scelto, il luogo della cerimonia o del ricevimento. Concordiamo insieme orari e consegna.',
    noteVenue: 'Luogo della cerimonia o del ricevimento', faq: 'Domande sul matrimonio', planTitle: 'Confrontate le durate',
  },
};

function section(html, id) {
  const match = html.match(new RegExp('<section id="' + id + '">([\\s\\S]*?)</section>'));
  if (!match) throw new Error('Missing wedding source section: ' + id);
  return match[1];
}

function offer(rate, t) {
  const km = rate.km === 'Unlimited' ? t.unlimited : rate.km + ' ' + t.inc;
  return {price: 'CHF ' + rate.price, terms: t.duration(parseInt(rate.duration, 10)) + ' · ' + km, km};
}

export function renderPaidWedding(source, shell, route, rates) {
  const t = copy[route.lang];
  const entries = [...section(source, 'wedding-models').matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(m=>m[1]);
  if (entries.length !== 2) throw new Error('Expected the two wedding car introductions');
  const models = ['458','portofino'];
  const names = ['Ferrari 458 Italia','Ferrari Portofino'];
  const cards = models.map((key, i) => {
    const p = offer(rates[key].P3_U, t);
    const img = entries[i].match(/<img\b[^>]*>/)[0].replace('loading="lazy"', 'decoding="async"'+(i===0?' fetchpriority="high"':''))
      .replace(/sizes="[^"]*"/,'sizes="(max-width:680px) 45vw, (max-width:1100px) 43vw, 535px"');
    return '<button class="wd-car" data-paid-model="'+key+'" type="button" aria-pressed="'+(i===0)+'"><span class="wd-portrait">'+img+'<span class="wd-check" aria-hidden="true">✓</span></span><span class="wd-carcopy"><strong>'+names[i]+'</strong><span class="wd-reason">'+t.reasons[i]+'</span><span class="wd-price">'+p.price+'</span><span class="wd-terms">'+p.terms+'</span></span></button>';
  }).join('');
  const hero = '<section id="paid-hero" class="wedding-hero" data-package-id="P3_U" data-pickup="NANIKON" data-fee="0"><div class="container" id="top"><div class="wd-intro"><p class="paid-eyebrow">'+t.area+'</p><h1>'+t.heading+'</h1><p class="wd-intro-text">'+t.intro+'</p></div><div class="wd-diptych" role="group" aria-label="'+t.cars+'">'+cards+'</div><div class="wd-action"><p>'+t.sel+' · <strong data-paid-selection>Ferrari 458 Italia</strong><br>'+t.base+'</p><a class="btn btnPrimary" data-paid-request id="paid-request" href="#request">'+t.date+'</a><a class="wd-textlink" href="#wedding-duration">'+t.planTitle+'</a></div></div></section>';
  const options = ['P6_L','P3_U'].map(key => {
    const i = key === 'P6_L' ? 1 : 0;
    const quotes = models.map((model,j)=>{
      const p = offer(rates[model][key], t);
      return '<div data-wedding-rate="'+model+'"><dt>'+names[j]+'</dt><dd>'+p.price+' · '+p.km+'</dd></div>';
    }).join('');
    return '<article><p class="wd-kicker">'+t.duration(parseInt(rates['458'][key].duration,10))+'</p><h3>'+t.options[i]+'</h3><p>'+t.explain[i]+'</p><dl>'+quotes+'</dl><a class="wd-textlink" data-wedding-package="'+key+'" href="#458/request-'+key+'/pickup-NANIKON">'+t.select[i]+'</a></article>';
  }).join('');
  const plan = '<section class="wd-band" id="wedding-duration"><div class="container"><h2>'+t.plans+'</h2><p class="wd-base">'+t.base+'</p><div class="wd-options">'+options+'</div><a class="wd-textlink" href="#pricing">'+t.other+'</a><aside class="wd-delivery"><h3>'+t.delivery+'</h3><p>'+t.venueFee+'</p><a class="wd-textlink" data-wedding-delivery href="'+t.tariff+'#pickupCard">'+t.tariffLabel+'</a></aside></div></section>';
  const carAdvice = entries.map((entry,i) => '<p><strong>'+names[i]+'</strong> · '+entry.match(/<p>([\s\S]*?)<\/p>/)[1]+'</p>').join('');
  const details = ['wedding-timing','wedding-decoration','wedding-self-drive'].map(id=>{
    const contents=section(source,id);
    return '<details><summary>'+contents.match(/<h2>([\s\S]*?)<\/h2>/)[1]+'</summary>'+contents.replace(/<h2>[\s\S]*?<\/h2>/,'')+'</details>';
  }).join('');
  // Reuse the localized alt text and dimensions, with clean versions for the advice panel.
  const inside = source.match(/<img\b(?=[^>]*\bsrc="\/media\/gallery\/wedding-couple-inside-480\.webp")[^>]*>/)[0]
    .replaceAll('/media/gallery/wedding-couple-inside-', '/media/unwatermarked/gallery/wedding-couple-inside-')
    .replace(/srcset="[^"]*"/, 'srcset="/media/unwatermarked/gallery/wedding-couple-inside-480.webp 480w, /media/unwatermarked/gallery/wedding-couple-inside-960.webp 960w"')
    .replace(/sizes="[^"]*"/, 'sizes="(max-width:680px) 91vw, 420px"');
  const advice='<section class="wd-band wd-advice"><div class="container wd-advice-grid"><figure>'+inside+'<figcaption>'+t.photo+'</figcaption></figure><div><h2>'+t.practical+'</h2><details><summary>'+t.choices+'</summary>'+carAdvice+'</details>'+details+'</div></div></section>';
  // Keep the venue and wet-weather answers from the wedding FAQ. Other answers are
  // already covered by the offer examples, planning details and qualification terms.
  const venueAndWeather = [...source.matchAll(/<details><summary>([^<]+)<\/summary>[\s\S]*?<\/details>/g)]
    .filter(match => /Hotel|venue|rain|Regen|piove/i.test(match[1])).map(match => match[0]).join('');
  const faq = '<section id="faq" class="wd-band wd-advice"><div class="container"><h2>'+t.faq+'</h2>'+venueAndWeather+'</div></section>';
  const field = '<label for="wedding-venue">'+t.venue+'</label><input data-clarity-mask="true" id="wedding-venue" type="text" maxlength="240" autocomplete="off">';
  // Keep the Netlify submission schema and preserve venue in its masked notes field.
  if (route.lang === 'de') {
    shell = shell.replace('<summary>Vor deiner Buchung</summary>', '<summary>Vor der Buchung</summary>')
      .replace('Deine Angaben verwenden wir zur Bearbeitung dieser Anfrage.', 'Eure Angaben verwenden wir zur Bearbeitung dieser Anfrage.');
  } else if (route.lang === 'it') {
    shell = shell.replace('Scegli la Ferrari<select id="rateModel"', 'Modello Ferrari<select id="rateModel"')
      .replace('id="contactTitle">Richiedi il tuo noleggio Ferrari a Zurigo', 'id="contactTitle">Contatti');
  }
  return shell
    .replace(/<section id="paid-hero"[^>]*>[\s\S]*?(?=<section id="pricing">)/, () => hero + plan + advice)
    .replace(/<div class="container paid-film"><details>[\s\S]*?<\/details><\/div>/,'')
    .replace(/<section id="faq">[\s\S]*?<\/section>/, () => faq)
    .replace(/<div class="fieldGroup[^"]*">\s*<label for="notes"/, tag => '<div class="fieldGroup">'+field+'</div>'+tag)
    .replace('const notes = valueOf("notes");', () => 'const venue = valueOf("wedding-venue");\n          const notes = [venue && '+JSON.stringify(t.noteVenue+': ')+' + venue, valueOf("notes")].filter(Boolean).join("\\n");')
    .replace('</head>', '<link rel="stylesheet" href="/assets/paid-wedding.css"><script defer src="/assets/paid-wedding.js"></script></head>')
    .replace(/(<h2[^>]*id="requestTitle"[^>]*>)[\s\S]*?(<\/h2>)/, '$1'+t.ask+'$2')
    .replace(/(<p[^>]*id="requestSub"[^>]*>)[\s\S]*?(<\/p>)/, '$1'+t.lead+'$2')
    .replace(/("requestTitle":)"[^"]+"/, '$1'+JSON.stringify(t.ask))
    .replace(/("requestSub":)"[^"]+"/, '$1'+JSON.stringify(t.lead));
}
