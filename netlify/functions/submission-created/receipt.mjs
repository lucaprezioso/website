// Only fixed, localised text and validated catalogue data reach the customer.
// Never use request_summary, free-form notes, gift names or a collaborator's client.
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
export function receipt(data,created,key) {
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
  const day = date ? new Intl.DateTimeFormat(t('en-GB','de-CH','it-IT'),
    {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date)) :
    t('Flexible','Flexibel','Flessibile');
  const fee=gift ? ({post:5,pdf:0,help:null})[selection] : handover(selection,p);
  const base=amount ? (option ? Number(option) : null) : p?.price;
  const total=member ? signedAmount(fields,key,created,data.email,lang,date) :
    base==null || fee==null ? null : base+fee;
  const open=t('To be confirmed','Noch offen','Da confermare');
  const flexible=t('To be agreed','Nach Absprache','Da concordare');
  const duration=p && (/^\d+h$/.test(p.duration) ? p.duration.slice(0,-1)+t(' hours',' Stunden',' ore') :
    p.duration==='Mon-Fri' ? t('Monday to Friday','Montag bis Freitag','Da lunedì a venerdì') : p.label[lang]);
  const mileage=p && (p.km==='Unlimited' ?
    t('unlimited kilometres','unbegrenzte Kilometer','chilometri illimitati') : p.km+' km');
  const detail=p ? duration+' · '+mileage : '';
  const value=total==null ? open : money(total);
  const bullets=gift ? [
    [t('Voucher','Gutschein','Buono'),amount ? (base==null ? open : money(base)) : models[model],detail],
    [t('Driving date','Fahrttermin','Data della guida'),day],
    [t('Delivery','Versand','Consegna'),({pdf:t('PDF by email','PDF per E-Mail','PDF via email'),
      post:t('Printed card by post','Gedruckte Karte per Post','Buono cartaceo per posta'),help:flexible})[selection]],
    [t('Estimated total','Geschätzter Gesamtpreis','Totale stimato'),value]
  ] : [
    [t('Car','Modell','Modello'),models[model],detail],
    [t('Preferred date','Wunschdatum','Data desiderata'),day],
    [t('Pickup time','Abholzeit','Orario di ritiro'),option==='OTHER' ? flexible : option || t('Any time','Nach Absprache','Da concordare')],
    [t('Pickup location','Abholort','Luogo di ritiro'),selection==='OTHER' ? flexible : pickups[selection][lang]],
    [t('Estimated total','Geschätzter Gesamtpreis','Totale stimato'),value]
  ];
  const subject=(gift ?
    t('We’ve received your voucher request','Deine Gutscheinanfrage ist eingegangen','Abbiamo ricevuto la tua richiesta di un buono') :
    t('We’ve received your request','Deine Anfrage ist eingegangen','Abbiamo ricevuto la tua richiesta'))+' · Luxury Obsession';
  const kicker=t('Your request','Deine Anfrage','La tua richiesta');
  const heading=t('Thank you for your request','Danke für deine Anfrage','Grazie per la tua richiesta');
  const intro=gift ?
    t('We’ll review your voucher request and get back to you with the final price and delivery details.',
      'Wir prüfen deine Gutscheinanfrage und melden uns mit dem endgültigen Preis und den Versanddetails.',
      'Verificheremo la tua richiesta e ti comunicheremo il prezzo finale e le modalità di consegna del buono.') :
    t('We’ve received your enquiry. We’ll check availability and get back to you with the final price.',
      'Wir haben deine Anfrage erhalten. Wir prüfen die Verfügbarkeit und melden uns mit dem endgültigen Preis.',
      'Abbiamo ricevuto la tua richiesta. Verificheremo la disponibilità e ti comunicheremo il prezzo finale.');
  const after=(gift ? t('Your voucher hasn’t been issued yet.','Dein Gutschein wurde noch nicht ausgestellt.','Il buono non è ancora stato emesso.') :
    t('Your Ferrari isn’t reserved yet.','Dein Ferrari ist noch nicht reserviert.','La Ferrari non è ancora prenotata.'))+
    t(' To change any details, please contact us at ',' Für Änderungen schreib uns an ',' Per eventuali modifiche scrivici a ')+'info@luxuryobsession.ch.';
  const html=letter(lang,{kicker,heading,intro,bullets,after});
  const text=['LUXURY OBSESSION',heading,intro,bullets.map(([label,v,detail])=>
    '• '+label+' — '+v+(detail ? ' · '+detail : '')).join('\n'),after,footerText(lang)].join('\n\n');
  return {subject,html,text};
}
