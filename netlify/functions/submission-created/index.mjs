// Reserved Netlify Forms event. Both destinations are off until configured.
import {receiptProof} from './form-proof.mjs';
import {receipt, staffNotice, validAddress} from './receipt.mjs';

const FORM = 'quote-request-summary-v6';
const SITE = 'https://luxuryobsession.ch';
const STAGING = /^https:\/\/[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\.netlify\.app$/;
const nonRetry = new Set([400,401,403,404,405,413,422]);
const failures = new Set(['configuration','provider','conflict','uncertain','error']);
const wait = () => new Promise(resolve=>setTimeout(resolve,350));

// A verified event can result in two separate letters. Never forward the raw
// form, mixed notes or operational summary, even in a plain-text alternative.
async function sendOne(payload, {env=process.env, transport=fetch, now=Date.now, pause=wait, context={}}, staff) {
  const mode=staff ? env.LO_ENQUIRY_STAFF_MODE : env.LO_RECEIPT_MODE;
  if(!mode || mode==='off')return 'off';
  if(payload?.form_name!==FORM || payload.spam || payload.verified===false || !payload.data ||
     payload.data['bot-field'] || !/^[a-z0-9_-]{8,100}$/i.test(payload.id||''))return 'ignored';
  // Only freshly accepted events qualify. The replay window stays strictly
  // inside the provider's 24 h idempotency period, even across a redeploy.
  const created=Date.parse(payload.created_at), age=now()-created;
  if(!Number.isFinite(age) || age < -300000 || age>20*3600000)return 'stale';
  const proofId=receiptProof(payload.data,created,env.LO_ENQUIRY_SIGNING_KEY);
  if(!proofId)return 'unverified';
  const requester=payload.data.email;
  if(!validAddress(requester))return 'invalid';

  const test=env.LO_RECEIPT_TEST_TO, provider=env.LO_RECEIPT_RESEND_KEY, from=env.LO_RECEIPT_FROM;
  const live=mode==='live' && env.URL===SITE && !test && !env.NETLIFY_DEV &&
    (!context.deploy?.context || context.deploy.context==='production') && context.deploy?.published!==false;
  if(!validAddress(from) || !/^re_[a-zA-Z0-9_-]{12,180}$/.test(provider||''))return 'configuration';
  let to;
  if(staff) {
    // The only staff destination is the operator's explicit server setting.
    // The signed email belongs to the requester, including for a collaborator.
    to=env.LO_ENQUIRY_STAFF_TO;
    if(!live || !validAddress(to) || env.LO_RECEIPT_MODE==='test' || env.LO_ENQUIRY_STAFF_TEST_TO)return 'configuration';
    if(to.toLowerCase()===requester.toLowerCase())return 'collision';
  } else {
    // Never reroute production submissions to a test inbox.
    const isolated=mode==='test' && STAGING.test(env.URL||'') && validAddress(test) &&
      test.toLowerCase()!==from.toLowerCase();
    if(!live && !isolated)return 'configuration';
    to=live ? requester : test;
  }
  const render=staff ? staffNotice : receipt;
  const message=render(payload.data,created,env.LO_ENQUIRY_SIGNING_KEY);
  if(!message)return 'invalid';
  const name=staff ? 'Luxury Obsession · Enquiries' : 'Luxury Obsession';
  const body=JSON.stringify({
    from:name+' <'+from+'>', to:[to], reply_to:staff ? requester : 'info@luxuryobsession.ch',
    subject:(live?'':'[TEST] ')+message.subject, html:message.html, text:message.text
  });
  const headers={'Content-Type':'application/json',Authorization:'Bearer '+provider,
    'Idempotency-Key':(staff?'lo-enquiry-staff-v1/':'lo-receipt-v2/')+proofId};
  for(let attempt=0;attempt<2;attempt++){
    try{
      const reply=await transport('https://api.resend.com/emails',{method:'POST',redirect:'error',cache:'no-store',
        signal:AbortSignal.timeout(3600),headers,body});
      if(reply.ok)return 'accepted';
      if(nonRetry.has(reply.status))return 'provider';
      if(reply.status===409)return 'conflict';
    }catch{ /* Repeat only the same body and submission key. Never resubmit the form. */ }
    if(attempt===0)await pause();
  }
  return 'uncertain';
}

// Single customer letter, also used in the isolated receipt test harness.
export function deliver(payload,options={}) {
  return sendOne(payload,options,false);
}

export async function dispatch(payload,options={}) {
  // Do not let a failure on either route cancel or delay starting the other.
  const [customer,staff]=await Promise.allSettled([
    deliver(payload,options),
    sendOne(payload,options,true)
  ]);
  const state=result=>result.status==='fulfilled' ? result.value : 'error';
  return {customer:state(customer),staff:state(staff)};
}

export default async function submissionCreated(req,context) {
  if(req.method!=='POST')return new Response(null,{status:405});
  let payload;
  try{({payload}=await req.json());}catch{return new Response(null,{status:400});}
  const {customer,staff}=await dispatch(payload,{context});
  // Only fixed outcome codes. Never log personal details, keys or responses.
  if(!['off','ignored'].includes(customer))console.info('LO receipt',customer);
  if(!['off','ignored'].includes(staff))console.info('LO enquiry staff',staff);
  return new Response(null,{status:failures.has(customer)||failures.has(staff)?503:204});
}
