// Transactional data is restricted to the catalogue, verified price and signed display fields.
import {verifiedDetails} from './form-proof.mjs';
import {createHmac, timingSafeEqual} from 'node:crypto';
import {packages,pickups,handover,validBudget} from './catalog.mjs';
import {letter,footerText} from './email-design.mjs';

const models = {'458':'Ferrari 458 Italia',portofino:'Ferrari Portofino'};
const money = amount => 'CHF ' + amount.toFixed(Number.isInteger(amount) ? 0 : 2);
export const validAddress = email => typeof email==='string' && email.length<=254 &&
  !email.startsWith('.') && !email.includes('..') && !email.includes('.@') &&
  /^[a-z0-9_!#$%&'*+/=?^`{|}~.-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email);
function signedAmount(fields,key,created,email,lang,date) {
  if(fields.length!==9 || !/^[a-f0-9]{64}$/.test(key || '') || new Set(key).size<6) return null;
  const [cents,stamp,signature] = fields.slice(6);
  if(!/^\d{1,16}$/.test(cents) || !Number.isSafeInteger(Number(cents)) ||
     !/^\d{13}$/.test(stamp) || Math.abs(Number(stamp)-created)>900000 ||
     !/^[\w-]{43}$/.test(signature)) return null;
  const data = JSON.stringify([email.trim().toLowerCase(),lang,date,...fields.slice(0,8)]);
  const expected = createHmac('sha256',Buffer.from(key,'hex')).update(data).digest('base64url');
  return timingSafeEqual(Buffer.from(expected),Buffer.from(signature)) ? Number(cents)/100 : null;
}

function validDay(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
}
function selectionFor(data,created,key) {
  const lang=data?.language;
  if(!['en','de','it'].includes(lang) || !validAddress(data.email) ||
    typeof data.receipt_options!=='string' || data.receipt_options.length>210) return null;
  const t=(en,de,it)=>({en,de,it})[lang];
  const fields=data.receipt_options.split('|');
  const [version,mode,model,id,selection,option]=fields;
  const gift=mode==='gift', member=version==='m1';
  if(!(member ? [6,9].includes(fields.length) : version==='p1' && fields.length===6) ||
    !['drive','gift'].includes(mode) || !Object.hasOwn(models,model))return null;
  const p=packages[model].find(item=>item.id===id);
  const amount=gift && id==='AMOUNT';
  if(!p && !amount && id!=='RECOMMEND')return null;
  // A visitor may leave the voucher amount open or type a whole number
  // with trailing decimal zeros. Never echo the raw amount field.
  const publicAmount = !member && amount && /^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i.test(option)
    && validBudget(String(Number(option)));
  if(gift) {
    if(!['pdf','post','help'].includes(selection) ||
      (amount ? (member ? !validBudget(option) : option!=='' && !publicAmount) : option!==''))return null;
  } else if(!Object.hasOwn(pickups,selection) ||
     !/^(?:|OTHER|(?:0[789]|1\d):(?:00|30)|20:00)$/.test(option))return null;
  const date=data.preferred_date==='Not provided' ? '' : data.preferred_date;
  if(typeof date!=='string' || (date && !validDay(date)))return null;
  const fee=gift ? ({post:5,pdf:0,help:null})[selection] : handover(selection,p);
  const base=amount ? (option ? Number(option) : null) : p?.price;
  const total=member ? signedAmount(fields,key,created,data.email,lang,date) :
    base==null || fee==null ? null : base+fee;
  return {t,lang,gift,member,amount,p,fee,base,total,selection,option,date,model:models[model],advice:id==='RECOMMEND'};
}

// Intake validates the selection before Turnstile. Rendering is a separate
// step and happens only on the authenticated post-submission event.
export const validEnquiry=data=>!!selectionFor(data,Date.now());
const tiers=['Spettatore','Tifoso','Test driver','Pilota','Commendatore'];
const clean=(s,max)=>typeof s==='string'&&s.length<=max?s.trim().replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu,' '):'';
// Keep user-written content as text. Discourage email apps from turning
// untrusted links in names or notes into clickable links in the receipt.
const inert=s=>s.replace(/(:\/\/|@|\.(?=\p{L}{2,}\b))/gu,'$1\u200b');
const plain=(s,max)=>inert(clean(s,max));
function readableName(name){
  const n=clean(name,200);
  return /[\p{L}]/u.test(n)&&!/[<>@]|:\/\//u.test(n)?inert(n):'';
}
function messageText(v,limit){
  if(typeof v!=='string'||v.length>limit)return '';
  return inert(v.replace(/\r\n?/g,'\n').trim().replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,''));
}
function summary(data,created,key){
  const parsed=selectionFor(data,created,key);
  if(!parsed)return null;
  const {t,lang,gift,member,amount,p,fee,base,selection,option,date,model,advice}=parsed;
  let total=parsed.total;
  const signed=verifiedDetails(data,created,key);
  // Only the authenticated account service can set role, tier and benefits.
  const webMember=!member && signed?.role==='web-member' &&
    Number.isInteger(signed.tier) && !!tiers[signed.tier] &&
    Number.isInteger(signed.rate) && signed.rate>=0 && signed.rate<=100;
  const x=signed&&(member?['member','collaborator'].includes(signed.role):!signed.role||webMember)?signed:null;
  if(!member && x?.membershipPending)total=null;
  if(webMember && base!=null && fee!=null) total=(base*100-base*x.rate+fee*100)/100;
  const partner=member&&x?.role==='collaborator';
  const namedMember=webMember||member&&x?.role==='member'&&Number.isInteger(x.tier)&&!!tiers[x.tier];
  const name=readableName(x?.name);
  const first=name.split(/\s+/)[0];
  const phone=clean(x?.phone,40).replace(/\p{Zs}/gu,' ');
  const contact=x?[name,data.email,/^\+?[\d ()./–-]+(?:(?:ext\.?|x) *\d+)?$/i.test(phone)&&/\d/.test(phone)?phone:''].filter(Boolean):[];
  const note=messageText(x?.message,gift?1200:2000);
  const agree=t('To be agreed','Nach Absprache','Da concordare');
  const open=t('To be confirmed','Noch offen','Da confermare');
  const other=note?t('Other · See message','Andere Angabe · siehe Nachricht','Altro · vedi messaggio'):agree;
  const included=t('Included','Inbegriffen','Incluso');
  const when=d=>new Intl.DateTimeFormat(t('en-GB','de-CH','it-IT'),
    {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d));
  const venue=!member&&!gift?plain(x?.venue,240):'';
  const kind=gift?t('Gift voucher enquiry','Gutscheinanfrage','Richiesta di un buono regalo'):
    venue?t('Wedding enquiry','Hochzeitsanfrage','Richiesta per un matrimonio'):
    t('Rental enquiry','Mietanfrage','Richiesta di noleggio');
  const heading=amount?t('Fixed-value gift voucher','Wertgutschein','Buono regalo a importo fisso'):model;
  const rows=[];
  const add=(label,value)=>{if(value)rows.push([label,value]);};
  if(partner)add(t('Request type','Anfrageart','Tipo di richiesta'),t('For a client','Für einen Kunden','Per un cliente'));
  else if(!member && x?.membershipPending)add(t('Loyalty tier','Treuestufe','Livello fedeltà'),open);
  else if(!member||namedMember)add(t('Loyalty tier','Treuestufe','Livello fedeltà'),
    namedMember?tiers[x.tier]:t('Guest','Gast','Ospite'));
  if(amount){
    add(t('Model preference','Wunschmodell','Modello preferito'),model);
    add(t('Voucher value','Gutscheinwert','Valore del buono'),base==null?open:money(base));
  }else{
    add(t('Package','Paket','Pacchetto'),advice?
      t('Recommendation requested','Empfehlung gewünscht','Consiglio richiesto'):p.label[lang]);
    if(p){
      const h=/^(\d+)h$/.exec(p.duration);
      const duration=h?h[1]+t(' hours',' Stunden',' ore'):p.duration==='Mon-Fri'?
        t('Monday to Friday','Montag bis Freitag','Da lunedì a venerdì'):t('7 days','7 Tage','7 giorni');
      const mileage=p.km==='Unlimited'?t('unlimited kilometres','unbegrenzte Kilometer','chilometri illimitati'):p.km+' km';
      add(t('Duration & distance','Dauer und Strecke','Durata e chilometri'),duration+' · '+mileage);
    }
  }
  if(gift){
    if(!amount&&validBudget(x?.budget))add('Budget',money(Number(x.budget)));
    add(t('Gift recipient','Beschenkte Person','Destinatario del buono'),plain(x?.recipient,160));
    add(t('Gift from','Geschenk von','Regalo da parte di'),plain(x?.giver,160));
    add(t('Format','Format','Formato'),{
      pdf:t('PDF by email','PDF per E-Mail','PDF via email'),
      post:t('Printed card by post','Gedruckte Karte per Post','Buono cartaceo per posta'),
      help:t('Advice requested','Beratung gewünscht','Consiglio richiesto')}[selection]);
    if(x?.deadline&&validDay(x.deadline))add(t('Voucher needed by','Gutschein benötigt bis','Buono richiesto entro'),when(x.deadline));
    add(t('Preferred driving date','Wunschtermin für die Fahrt','Data desiderata per la guida'),date?when(date):t('Open','Offen','Da decidere'));
  }else{
    add(t('Preferred date','Wunschdatum','Data desiderata'),date?when(date):agree);
    add(t('Wedding venue','Hochzeitslocation','Luogo del matrimonio'),venue);
    add(t('Pickup time (Zurich)','Abholzeit (Zürich)','Orario di ritiro (Zurigo)'),option==='OTHER'?other:option||agree);
    add(t('Pickup & return','Abholung & Rückgabe','Ritiro e riconsegna'),selection==='OTHER'?other:pickups[selection][lang]);
  }
  const selected=member&&namedMember&&p&&!gift&&Array.isArray(x.benefits)?x.benefits:[];
  const pending=t('Pending','Noch offen','Da confermare');
  let hours=0;
  for(const item of selected){
    const title=plain(item?.title,240);
    if(item?.kind==='gift'&&title)add(t('Requested gift','Gewünschtes Geschenk','Omaggio richiesto'),title+' · '+pending);
    if(item?.kind==='hours'&&Number.isInteger(item.hours)&&item.hours>0){
      hours+=item.hours;
      const unit=item.hours===1?t(' extra hour',' Zusatzstunde',' ora extra'):t(' extra hours',' Zusatzstunden',' ore extra');
      add(t('Requested extra','Gewünschtes Extra','Extra richiesto'),[item.hours+unit,title,pending].filter(Boolean).join(' · '));
    }
  }
  if(hours&&/^\d+h$/.test(p.duration)){
    const length=parseInt(p.duration,10);
    add(t('Requested duration','Gewünschte Dauer','Durata richiesta'),length+' h + '+hours+' h = '+(length+hours)+' h');
  }
  // Never derive a private partner rate or replace a signed member estimate
  // with the public price. Only show a breakdown that matches the estimate.
  const rate=namedMember&&Number.isInteger(x.rate)&&x.rate>=0&&x.rate<=100?x.rate:0;
  const saving=base==null?0:base*rate/100;
  const breakdown=!member||namedMember&&(base==null||fee==null||
    (total!=null&&Math.round(total*100)===Math.round(base*100-base*rate+fee*100)));
  if(breakdown){
    if(!amount&&p)add(t('Package price','Paketpreis','Prezzo del pacchetto'),money(base));
    if(saving>0){
      const label=x.personal?t('Personal saving','Persönlicher Rabatt','Sconto personale'):
        t('Member saving','Mitgliederrabatt','Sconto fedeltà');
      add(label+' · '+rate+'%','− '+money(saving));
    }
    const label=gift?(selection==='post'?t('Postage','Porto','Spedizione'):t('Delivery','Versand','Consegna')):
      t('Handover fee','Übergabegebühr','Costo di consegna');
    add(label,fee==null?open:fee===0?included:money(fee));
  }else if(partner&&fee===0){
    add(gift?t('Delivery','Versand','Consegna'):t('Handover fee','Übergabegebühr','Costo di consegna'),included);
  }
  add(t('Estimated total','Geschätzter Gesamtpreis','Totale stimato'),total==null?open:money(total));
  return {t,lang,gift,kind,heading,rows,advice,date,first,contact,note,amount,partner,venue,
    hasBenefits:!!selected.length,deadline:!!x?.deadline};
}
const plainRows=rows=>rows.map(([label,value])=>'• '+label+' — '+value).join('\n');
const quoteText=(label,note)=>note?label+'\n'+note.split('\n').map(s=>'  '+s).join('\n'):'';
export function receipt(data,created,key) {
  const info=summary(data,created,key);
  if(!info)return null;
  const {t,lang,gift,heading,rows,advice,date,first,note,amount,partner,venue,hasBenefits,deadline}=info;
  const subject=(gift ?
    t('We’ve received your voucher request','Deine Gutscheinanfrage ist eingegangen','Abbiamo ricevuto la tua richiesta di un buono') :
    t('We’ve received your request','Deine Anfrage ist eingegangen','Abbiamo ricevuto la tua richiesta'))+' · Luxury Obsession';
  const kicker=gift?t('Your voucher request','Deine Gutscheinanfrage','La tua richiesta di un buono'):
    t('Your enquiry','Deine Anfrage','La tua richiesta');
  const greeting=first&&/^[\p{L}\p{M}’'\u2010\u2011-]{1,36}$/u.test(first)
    ? t('Thank you, ','Vielen Dank, ','Grazie, ')+first+'.'
    : t('Thank you.','Vielen Dank.','Grazie.');
  let intro;
  if(gift) {
    intro=advice?t('We’ll suggest a driving experience and confirm the price and delivery details.',
      'Wir schlagen dir ein Fahrerlebnis vor und klären den Preis und den Versand mit dir.',
      'Ti proporremo un’esperienza di guida e concorderemo con te il prezzo e la consegna.'):
      deadline?t('We’ll confirm the voucher wording, price and delivery date with you.',
      'Wir stimmen den Gutscheintext, den Preis und den Liefertermin mit dir ab.',
      'Concorderemo con te il testo del buono, il prezzo e la data di consegna.'):
      t('We’ll get back to you with the final price and delivery details.',
      'Wir melden uns mit dem endgültigen Preis und den Versanddetails.',
      'Ti comunicheremo il prezzo finale e le modalità di consegna del buono.');
  } else if(advice) {
    intro=date ? t('We’ll check availability for your preferred date and recommend a package for your drive.',
      'Wir prüfen die Verfügbarkeit an deinem Wunschtermin und empfehlen dir ein passendes Paket.',
      'Verificheremo la disponibilità per la data che hai indicato e ti consiglieremo il pacchetto più adatto.') :
      t('We’ll get in touch to discuss a date and recommend a package for your drive.',
        'Wir melden uns bei dir, um einen Termin zu besprechen und dir ein passendes Paket zu empfehlen.',
        'Ti contatteremo per concordare una data e consigliarti il pacchetto più adatto.');
  } else if(venue){
    intro=t('We’ll check availability and the handover arrangements for your wedding.',
      'Wir prüfen die Verfügbarkeit und die Übergabe für eure Hochzeit.',
      'Verificheremo la disponibilità e le modalità di consegna per il vostro matrimonio.');
  } else {
    intro=date?t('We’ll check availability and get back to you with the final price.',
      'Wir prüfen die Verfügbarkeit und melden uns mit dem endgültigen Preis.',
      'Verificheremo la disponibilità e ti comunicheremo il prezzo finale.'):
      t('We’ll get in touch to agree on a date and confirm the final price.',
        'Wir melden uns bei dir, um den Termin abzustimmen und den endgültigen Preis zu bestätigen.',
        'Ti contatteremo per concordare una data e confermare il prezzo finale.');
  }
  const after=[
    partner?t('We’ll reply directly to you.','Wir antworten dir direkt.','Risponderemo direttamente a te.'):'',
    hasBenefits?t('We’ll confirm the requested benefits separately. They remain in your account for now.',
      'Wir bestätigen die gewünschten Vorteile separat. Sie bleiben vorerst in deinem Konto.',
      'Confermeremo a parte i vantaggi richiesti. Per ora restano nel tuo account.'):'',
    amount?t('The voucher keeps its full face value.','Der volle Gutscheinwert bleibt erhalten.','Il buono mantiene il suo intero valore.'):'',
    gift?t('Your voucher hasn’t been issued yet.','Dein Gutschein wurde noch nicht ausgestellt.','Il buono non è ancora stato emesso.'):
      t('Your Ferrari isn’t reserved yet.','Dein Ferrari ist noch nicht reserviert.','La Ferrari non è ancora prenotata.'),
    t('To change any details, just reply to this email.','Für Änderungen antworte einfach auf diese E-Mail.','Per modificare la richiesta, rispondi a questa email.')
  ].filter(Boolean).join(' ');
  const label=t('Your message','Deine Nachricht','Il tuo messaggio');
  const html=letter(lang,{kicker,heading:greeting,intro,model:heading,rows,after,label,note});
  const text=['LUXURY OBSESSION',kicker,greeting,intro,heading,plainRows(rows),quoteText(label,note),after,footerText(lang)].filter(Boolean).join('\n\n');
  return {subject,html,text};
}

// This entire email can be quoted on Reply. No operational instructions,
// raw Netlify summary, client fields, source, internal IDs or proof material.
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function staffNotice(data,created,key){
  const info=summary(data,created,key);
  if(!info)return null;
  const {t,lang,gift,kind,heading,rows,contact,note,amount,venue}=info;
  const subject=amount?t('Your Luxury Obsession gift voucher enquiry','Deine Anfrage zu einem Wertgutschein','La tua richiesta di un buono regalo'):
    gift?t('Your '+heading+' gift voucher enquiry','Deine Gutscheinanfrage für den '+heading,'La tua richiesta di un buono regalo per la '+heading):
    venue?t('Your '+heading+' wedding enquiry','Deine Hochzeitsanfrage für den '+heading,'La tua richiesta per il matrimonio in '+heading):
    t('Your '+heading+' enquiry','Deine Anfrage zum '+heading,'La tua richiesta per la '+heading);
  const label=t('Message','Nachricht','Messaggio');
  const text=[kind,heading,contact.join(' · '),plainRows(rows),quoteText(label,note),'Luxury Obsession'].filter(Boolean).join('\n\n');
  const lines=rows.map(([k,v],i)=>
    '<tr><td width="41%" valign="top" style="font-size:14px;line-height:1.45;color:#605c57;border-top:1px solid #e2ded6;padding:10px 7px 10px 0;overflow-wrap:anywhere;word-break:break-word">'+esc(k)+'</td>'+
    '<td valign="top" align="right" style="font-size:'+(i===rows.length-1?16:14)+'px;line-height:1.45;font-weight:600;color:#211f1e;border-top:1px solid #e2ded6;overflow-wrap:anywhere;word-break:break-word;padding:10px 0">'+esc(v)+'</td></tr>'
  ).join('');
  const html=`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#fffefa;color:#1c1b1b;font-family:Arial,Helvetica,sans-serif">
<!--[if mso]><table role="presentation" cellspacing="0" cellpadding="0" border="0" width="560"><tr><td><![endif]-->
<table role="presentation" bgcolor="#fffefa" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;table-layout:fixed">
<tr><td style="padding:23px 5% 21px;font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere;word-break:break-word">
<p style="margin:0 0 6px;color:#745930;font:600 11px/1.5 Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase">${esc(kind)} &nbsp; / &nbsp; ${lang.toUpperCase()}</p>
<h1 style="margin:0 0 10px;font:400 30px/1.15 Georgia,serif;color:#211f1e">${esc(heading)}</h1>
${contact.length?'<p style="font-size:14px;line-height:1.6;margin:0 0 15px;color:#45423e">'+contact.map((c,i)=>i===0?'<strong>'+esc(c)+'</strong>':esc(c)).join(' &nbsp;·&nbsp; ')+'</p>':''}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;table-layout:fixed;font-family:Arial,Helvetica,sans-serif;border-bottom:1px solid #e2ded6">${lines}</table>
${note?'<div style="border-left:2px solid #af884f;margin:18px 0 0;padding:0 0 0 13px;font:15px/1.5 Arial,sans-serif;overflow-wrap:anywhere;word-break:break-word"><strong style="color:#775323;font-size:13px">'+label+'</strong><br>'+esc(note).replaceAll('\n','<br>')+'</div>':''}
</td></tr></table><!--[if mso]></td></tr></table><![endif]-->
</body></html>`;
  return {subject,html,text};
}
