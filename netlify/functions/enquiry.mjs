// Public rental and voucher intake. The account has its own authenticated
// submitter. Never send Turnstile tokens, server credentials or cookies to Forms.
import {resolveMembership} from '../lib/enquiry-context.mjs';
import {configured} from './enquiry-config.mjs';
import {seal} from './submission-created/form-proof.mjs';
import {validEnquiry} from './submission-created/receipt.mjs';
export const config={path:'/api/enquiry',method:'POST',
  rateLimit:{windowLimit:6,windowSize:60,aggregateBy:['ip','domain']}};

const SITE='https://luxuryobsession.ch';
const verifyUrl='https://challenges.cloudflare.com/turnstile/v0/siteverify';
const fields={'form-name':40,'bot-field':0,language:2,receipt_options:210,request_summary:600,
  car_id:80,full_name:120,email:254,phone:40,package_id:250,preferred_date:18,pickup_time:100,
  pickup_location:190,notes:2900};
const obj=o=>o!==null && typeof o==='object' && !Array.isArray(o);
const response=(status,error)=>Response.json(error ? {ok:false,error} : {ok:true},
 {status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
// Older open tabs can still send the original schema. New pages must supply
// exactly their own fields. Browser data cannot supply account or staff fields.
const rental={source_page:120,message:2000,venue:240};
const gift={source_page:120,message:1200,recipient_name:160,giver_names:160,deadline:10,budget:210};
function matches(f,schema) {
  if(!obj(f)||Object.keys(f).length!==Object.keys(schema).length)return false;
  return Object.entries(schema).every(([k,max])=>{
    const v=f[k];
    return typeof v==='string' && v.length<=max &&
      !/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(k==='notes'||k==='message'?v.replace(/[\t\n\r]/g,''):v);
  });
}

// A source is a reporting hint, never an account or pricing signal. Limit it
// to actual form paths. Never store the referrer, query or fragment.
const sources={
  en:{home:'/en/',gift:'ferrari-gift-voucher-zurich',wedding:'ferrari-wedding-car-rental-zurich',
    drive:/^(?:drive-a-ferrari-switzerland|ferrari-rental-(?:zurich|switzerland|lucerne|aargau|bern|basel|st-gallen|zug))$/},
  de:{home:'/',gift:'ferrari-gutschein-zuerich',wedding:'ferrari-mieten-hochzeit-zuerich',
    drive:/^(?:ferrari-selber-fahren|ferrari-mieten-(?:zuerich|schweiz|luzern|aargau|bern|basel|st-gallen|zug))$/},
  it:{home:'/it/',gift:'buono-regalo-ferrari-zurigo',wedding:'noleggio-ferrari-matrimonio-zurigo',
    drive:/^(?:guidare-una-ferrari-svizzera|noleggio-ferrari-(?:zurigo|svizzera|lucerna|argovia|berna|basilea|san-gallo|zugo))$/}
};
function sourcePage(f,voucher) {
  if(!f.source_page.startsWith('/'))return;
  const {home,gift,wedding,drive}=sources[f.language];
  const path=f.source_page.replace(/\/$/,'');
  if(!voucher && (path===home.slice(0,-1)||path===home+'index.html'))return home;
  if(voucher && path===home+gift)return path;
  const prefix=home+'ads/';
  if(!path.startsWith(prefix))return;
  const slug=path.slice(prefix.length);
  if(voucher ? slug===gift : slug===wedding || drive.test(slug))return path;
}
function check(f) {
  if(!obj(f))return;
  const legacy=matches(f,fields);
  if(!legacy && !matches(f,{...fields,...rental}) && !matches(f,{...fields,...gift}))return;
  if(f['form-name']!=='quote-request-summary-v6'||f['bot-field']!==''||!f.full_name.trim()||
     !f.request_summary.trim()||!f.package_id.trim()||/[<>]/.test(f.full_name)||
     !f.receipt_options.startsWith('p1|') || !validEnquiry(f))return;
  const [,mode,model]=f.receipt_options.split('|');
  if(!f.car_id.includes(model==='458' ? '458' : 'Portofino'))return;
  const voucher=mode==='gift';
  if(voucher ? !f.request_summary.startsWith('New Ferrari gift voucher request') :
    !/^New Ferrari (?:wedding|rental|self-drive) request/.test(f.request_summary))return;
  const action=voucher?'voucher':'rental';
  if(legacy)return {action,params:new URLSearchParams(f)};
  if(voucher!==Object.hasOwn(f,'recipient_name'))return;
  const path=sourcePage(f,voucher);
  if(!path || (f.venue && !path.endsWith('/ads/'+sources[f.language].wedding)))return;
  const deadline=f.deadline||'';
  if(deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    !Number.isFinite(Date.parse(deadline)) || new Date(deadline).toISOString().slice(0,10)!==deadline))return;
  const budget=f.budget ? String(Number(f.budget)) : '';
  if(f.budget && (!/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i.test(f.budget) ||
    !/^[1-9]\d{0,12}$/.test(budget)))return;
  const options=f.receipt_options.split('|');
  if(options[3]==='AMOUNT' && budget!==(options[5] ? String(Number(options[5])) : ''))return;
  const params=new URLSearchParams();
  for(const k of Object.keys(fields))params.set(k,f[k]);
  params.set('source_page',path);
  // Only independently captured fields enter the email. Leave the original
  // formatted Netlify notes intact for internal reference.
  return {action,params,details:{
    name:f.full_name.trim(),phone:f.phone==='Not provided'?'':f.phone.trim(),
    message:f.message.trim(),recipient:(f.recipient_name||'').trim(),giver:(f.giver_names||'').trim(),
    deadline,budget,venue:(f.venue||'').trim()
  }};
}
export async function submit(req,context,{env=process.env,transport=fetch}={}) {
  if(req.method!=='POST')return response(405,'invalid');
  const url=new URL(req.url);
  if(req.headers.get('origin')!==url.origin||env.URL!==url.origin||
    (url.origin!==SITE && !/^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(url.origin))||
    (context?.deploy?.context && context.deploy.context!=='production') || context?.deploy?.published===false)
    return response(403,'invalid');
  if(!configured(env))return response(503,'unavailable');
  const size=Number(req.headers.get('content-length'));
  if(size>24576 || !/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return response(400,'invalid');
  let checked,token,input;
  try{
    const raw=await req.text();
    if(raw.length>24576)return response(413,'invalid');
    input=JSON.parse(raw);
    if(!obj(input)||Object.keys(input).some(k=>!['fields','token','membership'].includes(k))||
       (Object.hasOwn(input,'membership') && input.membership!==null &&
         (typeof input.membership!=='string'||input.membership.length>180))||!Object.hasOwn(input,'fields')||!Object.hasOwn(input,'token'))return response(400,'invalid');
    token=input.token;
    checked=check(input.fields);
    if(!checked)return response(400,'invalid');
    if(typeof token!=='string'||!/^[!-~]{1,2048}$/.test(token))return response(403,'captcha');
  }catch{return response(400,'invalid');}
  try{
    const verified=await transport(verifyUrl,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
      headers:{'Content-Type':'application/json',Accept:'application/json'},signal:AbortSignal.timeout(5000),
      body:JSON.stringify({secret:env.LO_TURNSTILE_SECRET_KEY,response:token})});
    if(verified.status===429)return response(429,'limit');
    if(!verified.ok)return response(503,'unavailable');
    const proof=await verified.json();
    if(proof?.success!==true || proof.hostname!==url.hostname || proof.action!==checked.action)
      return response(403,'captcha');
    // Only the allowlisted fields go to this project's existing staff form.
    // Let Forms keep Akismet, routing, submission storage and notifications.
    const member=resolveMembership(input,env.LO_ENQUIRY_SIGNING_KEY);
    if (checked.details && member) {
      Object.assign(checked.details,member);
      const tier=['Spettatore','Tifoso','Test driver','Pilota','Commendatore'][member.tier];
      checked.params.set('request_summary',checked.params.get('request_summary')+' · Verified member: '+tier+' · '+member.rate+'%');
    } else if (checked.details && member===undefined) {
      // Account service or browser unavailable. Preserve the enquiry without
      // making a false guest assertion or granting an unverified discount.
      checked.details.membershipPending=true;
      checked.params.set('request_summary',checked.params.get('request_summary')+' · Check membership before confirming');
    }
    const submission=seal(checked.params,env.LO_ENQUIRY_SIGNING_KEY,checked.details);
    const accepted=await transport(env.URL+'/',{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',
      signal:AbortSignal.timeout(7000),...submission});
    if(!accepted.ok||accepted.redirected)return response(503,'unavailable');
    return response(200);
  }catch{return response(503,'unavailable');}
}
export default async function handler(req,context){return submit(req,context);}
