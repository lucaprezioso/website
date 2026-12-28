import {validKey} from './submission-created/form-proof.mjs';
export const config={path:'/api/enquiry-config',method:'GET'};
export function configured(env) {
  const site=env.LO_TURNSTILE_SITE_KEY, secret=env.LO_TURNSTILE_SECRET_KEY;
  return /^0x[A-Za-z0-9_-]{20,28}$/.test(site||'') && typeof secret==='string' &&
    /^[!-~]{24,256}$/.test(secret) && !/^[123]x0{20,}/.test(secret) && secret!==site &&
    validKey(env.LO_ENQUIRY_SIGNING_KEY) && env.LO_ENQUIRY_SIGNING_KEY!==secret;
}
export default async function enquiryConfig(req) {
  const ok=req.method==='GET' && configured(process.env);
  return Response.json(ok ? {siteKey:process.env.LO_TURNSTILE_SITE_KEY} : {ok:false,error:'unavailable'},
    {status:ok ? 200 : 503,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
}
