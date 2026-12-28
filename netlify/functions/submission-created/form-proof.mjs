// Server-only envelope for the two trusted submitters. The browser never receives
// the proof or relay header. A price proof on its own cannot authorise a request.
import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
export const validKey = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) && new Set(value).size>=6;
const mac=(key,kind,body)=>createHmac('sha256',Buffer.from(key,'hex')).update('lo-form-v1/'+kind+'\n'+body).digest('hex');
const bound=(prefix,f)=>JSON.stringify([prefix,f.email.trim().toLowerCase(),f.language,f.preferred_date,f.receipt_options]);
export function seal(params,key) {
  if(!validKey(key))throw Error('Form signing unavailable');
  const stamp=String(Date.now()), prefix=stamp+'.'+randomUUID();
  // The event sees Netlify's processed fields. Ignore display text, phone and
  // notes there. The edge separately authenticates every byte of the relay.
  params.set('receipt_proof',prefix+'.'+mac(key,'notice',bound(prefix,Object.fromEntries(params))));
  const body=params.toString();
  return {body,headers:{'Content-Type':'application/x-www-form-urlencoded',
    'X-LO-Relay':stamp+'.'+mac(key,'relay',stamp+'\n'+body)}};
}
export function receiptProof(data,created,key) {
  if(!validKey(key)||!Number.isFinite(created)||typeof data?.email!=='string' ||
    typeof data.receipt_proof!=='string' || !/^\d{13}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(data.receipt_proof))return null;
  const [ts,id,signature]=data.receipt_proof.split('.');
  if(Math.abs(created-Number(ts))>900000)return null;
  const expected=mac(key,'notice',bound(ts+'.'+id,data));
  return timingSafeEqual(Buffer.from(signature),Buffer.from(expected)) ? id : null;
}
