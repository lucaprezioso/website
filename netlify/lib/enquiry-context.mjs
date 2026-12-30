import {createDecipheriv,createHash,hkdfSync,timingSafeEqual} from 'node:crypto';

// A display-only header hint is never consulted here. Both the server-checked
// single-use Turnstile token and the entire submitted draft bind this message.
// undefined = unknown (do not assert "Guest"), null = guest or another address.
export function resolveMembership(input,secret) {
  if (!Object.hasOwn(input,'membership')) return null; // pre-update clients
  const value=input.membership;
  if (typeof value!=='string' || !/^[A-Za-z0-9_-]{95}$/.test(value)) return;
  try {
    const bytes=Buffer.from(value,'base64url');
    if(bytes.toString('base64url')!==value || bytes.length!==71) return;
    const derived=hkdfSync('sha256',Buffer.from(secret,'hex'),Buffer.alloc(0),'lo-public-enquiry-member-v1',32);
    const decipher=createDecipheriv('aes-256-gcm',derived,bytes.subarray(0,12));
    const binding=createHash('sha256').update(JSON.stringify([input.token,input.fields])).digest();
    decipher.setAAD(binding);
    decipher.setAuthTag(bytes.subarray(12,28));
    const data=Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]);
    const remaining=Number(data.readBigUInt64BE(3))-Date.now();
    if (!(remaining>0 && remaining<=35000)) return;
    const [tier,rate,personal]=data;
    if (tier===255) return null;
    if (tier>4 || rate>100 || personal>1) return;
    const email=createHash('sha256').update(input.fields.email.trim().toLowerCase()).digest();
    if (!timingSafeEqual(data.subarray(11),email)) return null;
    return {role:'web-member',tier,rate,personal:personal===1};
  } catch { return undefined; }
}
