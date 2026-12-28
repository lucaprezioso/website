// Form handling also accepts posts outside the page where a form is displayed.
// Permit only fresh, server-authorised form deliveries. Leave non-form traffic
// (including the JSON challenge gateway and platform events) alone.
export const config = {path:'/*', method:'POST'};
const deny=(status=403)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
const encoder=new TextEncoder();
export async function checkFormPost(request,key,now=Date.now) {
  if(request.method!=='POST')return;
  const mime=(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(mime==='application/json')return;
  if(mime!=='application/x-www-form-urlencoded' || new URL(request.url).pathname!=='/')return deny();
  const auth=request.headers.get('x-lo-relay')||'';
  if(!/^\d{13}\.[a-f0-9]{64}$/.test(auth))return deny();
  const [timestamp,tag]=auth.split('.');
  if(Math.abs(now()-Number(timestamp))>120000)return deny();
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||new Set(key).size<6)return deny(503);
  if(Number(request.headers.get('content-length'))>64000)return deny(413);
  const body=await request.clone().text();
  if(body.length>64000)return deny(413);
  const values=new URLSearchParams(body);
  if(values.get('form-name')!=='quote-request-summary-v6'||values.get('bot-field')!==''||!values.get('receipt_proof'))return deny();
  const bytes=s=>Uint8Array.from(s.match(/../g),byte=>parseInt(byte,16));
  const hmac=await crypto.subtle.importKey('raw',bytes(key),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('HMAC',hmac,bytes(tag),encoder.encode('lo-form-v1/relay\n'+timestamp+'\n'+body)))return deny();
}
export default async function guard(request) {
  try {return await checkFormPost(request,Netlify.env.get('LO_ENQUIRY_SIGNING_KEY'));}
  catch {return deny(503);}
}
