import {receiptProof} from './form-proof.mjs';
// Reserved Netlify Forms event (legacy name), not a general mail endpoint.
// Netlify verifies the event before invoking this function. Off until configured.
import {receipt, validAddress} from './receipt.mjs';

const FORM = 'quote-request-summary-v6';
const SITE = 'https://luxuryobsession.ch';
const nonRetry = new Set([400,401,403,404,405,413,422]);
const wait = () => new Promise(resolve=>setTimeout(resolve,350));

export async function deliver(payload, {env=process.env, transport=fetch, now=Date.now, pause=wait, context={}}={}) {
  const mode=env.LO_RECEIPT_MODE;
  if(!mode || mode==='off')return 'off';
  if(payload?.form_name!==FORM || payload.spam || payload.verified===false || !payload.data ||
     payload.data['bot-field'] || !/^[a-z0-9_-]{8,100}$/i.test(payload.id||''))return 'ignored';
  // Only freshly accepted events qualify. The replay window stays strictly
  // inside the provider's 24 h idempotency period, even across a redeploy.
  const created=Date.parse(payload.created_at), age=now()-created;
  if(!Number.isFinite(age) || age < -300000 || age>20*3600000)return 'stale';
  const proofId=receiptProof(payload.data,created,env.LO_ENQUIRY_SIGNING_KEY);
  if(!proofId)return 'unverified';
  const test=env.LO_RECEIPT_TEST_TO, provider=env.LO_RECEIPT_RESEND_KEY, from=env.LO_RECEIPT_FROM;
  const live=mode==='live' && env.URL===SITE && !test &&
    (!context.deploy?.context || context.deploy.context==='production') && !env.NETLIFY_DEV;
  if(!(live || (mode==='test' && validAddress(test) && test!==from)) ||
     !validAddress(from) || !/^re_[a-zA-Z0-9_-]{12,180}$/.test(provider||''))return 'configuration';
  const message=receipt(payload.data,created,env.LO_ENQUIRY_SIGNING_KEY);
  if(!message)return 'invalid';
  const body=JSON.stringify({...message,from:'Luxury Obsession <'+from+'>',reply_to:'info@luxuryobsession.ch',
    to:[live?payload.data.email:test],subject:(live?'':'[TEST] ')+message.subject});
  const headers={'Content-Type':'application/json',Authorization:'Bearer '+provider,
    'Idempotency-Key':'lo-receipt-v2/'+proofId};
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

export default async function submissionCreated(req,context) {
  if(req.method!=='POST')return new Response(null,{status:405});
  let payload;
  try{({payload}=await req.json());}catch{return new Response(null,{status:400});}
  const state=await deliver(payload,{context});
  // Never log personal details, request bodies, keys or provider responses.
  if(!['off','ignored'].includes(state))console.info('LO receipt',state);
  const failed=['configuration','provider','conflict','uncertain'].includes(state);
  return new Response(null,{status:failed?503:204});
}
