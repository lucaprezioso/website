// Anonymous rental and voucher intake. The account has its own authenticated
// submitter. Never send Turnstile tokens, server credentials or cookies to Forms.
import {configured} from './enquiry-config.mjs';
import {seal} from './submission-created/form-proof.mjs';
import {receipt} from './submission-created/receipt.mjs';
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
function check(f) {
  if(!obj(f)||Object.keys(f).length!==Object.keys(fields).length)return;
  for(const [k,max] of Object.entries(fields)){
    const v=f[k];
    if(typeof v!=='string'||v.length>max||
      /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(k==='notes'?v.replace(/[\t\n\r]/g,''):v))return;
  }
  if(f['form-name']!=='quote-request-summary-v6'||f['bot-field']!==''||!f.full_name.trim()||
     !f.request_summary.trim()||!f.package_id.trim()||/[<>]/.test(f.full_name)||
     !f.receipt_options.startsWith('p1|') || !receipt(f,Date.now()))return;
  const [,mode,model]=f.receipt_options.split('|');
  if(!f.car_id.includes(model==='458' ? '458' : 'Portofino'))return;
  const voucher=mode==='gift';
  if(voucher ? !f.request_summary.startsWith('New Ferrari gift voucher request') :
    !/^New Ferrari (?:wedding|rental|self-drive) request/.test(f.request_summary))return;
  return voucher?'voucher':'rental';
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
  let form,token,action;
  try{
    const raw=await req.text();
    if(raw.length>24576)return response(413,'invalid');
    const input=JSON.parse(raw);
    if(!obj(input)||Object.keys(input).length!==2||!Object.hasOwn(input,'fields')||!Object.hasOwn(input,'token'))return response(400,'invalid');
    form=input.fields;token=input.token;
    action=check(form);
    if(!action)return response(400,'invalid');
    if(typeof token!=='string'||!/^[!-~]{1,2048}$/.test(token))return response(403,'captcha');
  }catch{return response(400,'invalid');}
  try{
    const verified=await transport(verifyUrl,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
      headers:{'Content-Type':'application/json',Accept:'application/json'},signal:AbortSignal.timeout(5000),
      body:JSON.stringify({secret:env.LO_TURNSTILE_SECRET_KEY,response:token})});
    if(verified.status===429)return response(429,'limit');
    if(!verified.ok)return response(503,'unavailable');
    const proof=await verified.json();
    if(proof?.success!==true || proof.hostname!==url.hostname || proof.action!==action)
      return response(403,'captcha');
    // Only the allowlisted fields go to this project's existing staff form.
    // Let Forms keep Akismet, routing, submission storage and notifications.
    const submission=seal(new URLSearchParams(form),env.LO_ENQUIRY_SIGNING_KEY);
    const accepted=await transport(env.URL+'/',{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',
      signal:AbortSignal.timeout(7000),...submission});
    if(!accepted.ok||accepted.redirected)return response(503,'unavailable');
    return response(200);
  }catch{return response(503,'unavailable');}
}
export default async function handler(req,context){return submit(req,context);}
