// Server-only envelope for the two trusted submitters. The browser never receives
// the proof or relay header. A price proof on its own cannot authorise a request.
import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
export const validKey = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) && new Set(value).size>=6;
const mac=(key,kind,body)=>createHmac('sha256',Buffer.from(key,'hex')).update('lo-form-v1/'+kind+'\n'+body).digest('hex');
const bound=(prefix,f)=>JSON.stringify([prefix,f.email.trim().toLowerCase(),f.language,f.preferred_date,f.receipt_options]);
// Only the authenticated public-form relay derives a repeatable ID. Its
// server key binds the caller and the exact draft without exposing either
// in the provider's idempotency keys. All other senders keep random IDs.
export function noticeId(key,subject,requestId,draft) {
  if(!validKey(key))throw Error('Form signing unavailable');
  const hex=mac(key,'public-notice',JSON.stringify([subject,requestId,draft]));
  // Application-defined UUID (version 8, RFC variant).
  const variant=(8 | (parseInt(hex[16],16)&3)).toString(16);
  return [hex.slice(0,8),hex.slice(8,12),'8'+hex.slice(13,16),variant+hex.slice(17,20),hex.slice(20,32)].join('-');
}
export function seal(params,key,details,id=randomUUID()) {
  if(!validKey(key)||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))throw Error('Form signing unavailable');
  const stamp=String(Date.now()), prefix=stamp+'.'+id;
  // Keep the core proof compatible with existing senders. Only explicitly
  // selected, authenticated fields may supplement a notice. In particular
  // the private, composite Netlify notes are never a source of email text.
  params.delete('enquiry_details');
  params.set('receipt_proof',prefix+'.'+mac(key,'notice',bound(prefix,Object.fromEntries(params))));
  if(details){
    // Transport UTF-8 without platform normalisation of apostrophes or CRLF.
    // This is an encoding for transit through Forms, not encryption.
    const payload=Buffer.from(JSON.stringify(details),'utf8').toString('base64url');
    const tag=mac(key,'details',params.get('receipt_proof')+'.'+payload);
    params.set('enquiry_details',tag+'.'+payload);
  }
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

// Missing metadata (an older submission) or a damaged optional field must
// never cause us to quote raw notes, IDs, client contact data or a summary.
export function verifiedDetails(data,created,key) {
  const raw=data?.enquiry_details;
  if(typeof raw!=='string'||raw.length>64000||!receiptProof(data,created,key))return null;
  const match=/^([a-f0-9]{64})\.([A-Za-z0-9_-]+)$/.exec(raw);
  if(!match)return null;
  const [,tag,payload]=match;
  const expected=mac(key,'details',data.receipt_proof+'.'+payload);
  if(!timingSafeEqual(Buffer.from(tag),Buffer.from(expected)))return null;
  try {
    const value=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
    return value && typeof value==='object' && !Array.isArray(value) ? value : null;
  }catch{return null}
}
