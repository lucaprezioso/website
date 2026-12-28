// Luxury Obsession • shared renderer. Static brand asset only, never recipient-specific.
export const signature = 'https://account.luxuryobsession.ch/assets/mail/lo-signature-v1.png';
const location = {en:'Nänikon, Switzerland', de:'Nänikon, Schweiz', it:'Nänikon, Svizzera'};
const home = {en:'https://luxuryobsession.ch/en/',de:'https://luxuryobsession.ch/',it:'https://luxuryobsession.ch/it/'};
const map = 'https://maps.app.goo.gl/NUBnAA8kKw68ugHv7';

export function footerText(lang) {
 if (!Object.hasOwn(location,lang)) throw Error('Unsupported language');
 return 'Luxury Obsession – '+home[lang]+'\n'+location[lang]+' – '+map;
}
const safe = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const sans = 'Arial,Helvetica,sans-serif';
const serif = "Georgia,'Times New Roman',serif";
const table = '<table role="presentation" cellpadding="0" cellspacing="0" border="0"';
const full = table+' width="100%"';
const titleText = 'font-family:'+serif+';font-size:32px;font-weight:400;line-height:1.13;color:#faf7ef;letter-spacing:-.45px;overflow-wrap:anywhere;word-break:break-word';
const para = 'font-family:'+sans+';font-size:16px;line-height:1.55;color:#e7e5e2';
const line = 'border-top:1px solid #363438;';
const compact = 'font-family:'+sans+';font-size:14px;line-height:1.5;color:#bcbabe';

function facts(rows) {
 if (!rows.length) return '';
 return full+' style="table-layout:fixed;border-bottom:1px solid #393638;border-collapse:collapse">'+rows.map(([name,value])=>
  '<tr><td width="42%" valign="top" style="'+line+compact+';overflow-wrap:anywhere;word-break:break-word;padding:10px 9px 10px 0">'+safe(name)+'</td>'+
  '<td valign="top" align="right" style="'+line+para+';font-size:15px;line-height:1.45;font-weight:bold;overflow-wrap:anywhere;word-break:break-word;padding:10px 0;color:#faf5eb">'+safe(value)+'</td></tr>'
 ).join('')+'</table>';
}
function benefits(lines) {
 if(!lines.length) return '';
 return full+' style="border-bottom:1px solid #393638;border-collapse:collapse">'+lines.map(s=>
 '<tr><td style="'+line+para+';padding:12px 0;font-size:15px;color:#e8e4de">'+safe(s)+'</td></tr>').join('')+'</table>';
}
function summary(bullets) {
 if (!bullets.length) return '';
 return '<ul style="padding:0 0 0 18px;margin:0;color:#e5d6b9;font:15px/1.45 Arial,sans-serif">'+
 bullets.map(([label,value,note])=>
   '<li style="margin:0;padding:9px 0 9px 2px;border-bottom:1px solid #353438;overflow-wrap:anywhere">'+
   '<span style="color:#c6c3c2">'+safe(label)+'</span> &nbsp;<strong style="color:#faf5eb">'+safe(value)+'</strong>'+
   (note?'<br><span style="font-size:14px;color:#bbb9b8">'+safe(note)+'</span>':'')+
   '</li>'
 ).join('')+'</ul>';
}
function action(label,url) {
 if (!label) return '';
 if (!/^https:\/\/(?:account\.luxuryobsession\.ch|[a-z0-9-]+\.netlify\.app)\/(?:en|de|it)\/$/.test(url)) throw Error('Invalid account link');
 return '<tr><td style="padding:25px 0 0">'+table+'><tr><td align="center" bgcolor="#e9dec8" style="border-radius:40px;mso-padding-alt:14px 23px">'+
 '<a href="'+safe(url)+'" style="background-color:#e9dec8;border-radius:40px;color:#141315;display:inline-block;font-family:'+sans+';font-size:15px;font-weight:700;line-height:20px;mso-padding-alt:0;padding:14px 23px;text-align:center;text-decoration:none">'+safe(label)+'</a></td></tr></table></td></tr>';
}
export function letter(lang, fields, url) {
 if (!Object.hasOwn(location,lang)) throw Error('Unsupported language');
 const {kicker,heading,intro,model,label,note,rows=[],lines=[],bullets=[],after,notes=[],button}=fields;
 const modelTitle=model?'<p style="margin:0 0 12px;font:400 24px/1.18 Georgia,serif;color:#f4e8d6">'+safe(model)+'</p>':'';
 const message=note?'<div style="border-left:2px solid #b3915a;margin:18px 0 0;padding:0 0 0 13px;font:15px/1.5 Arial,sans-serif;color:#e7e5e2;overflow-wrap:anywhere;word-break:break-word"><strong style="color:#e0c89e;font-size:13px">'+safe(label)+'</strong><br>'+safe(note).replaceAll('\n','<br>')+'</div>':'';
 const extra = modelTitle+facts(rows)+message+benefits(lines)+summary(bullets);
 const caption = kicker?'<p style="margin:0 0 9px;color:#ddc9a4;font-family:'+sans+';font-size:11px;line-height:1.5;font-weight:700;text-transform:uppercase;letter-spacing:2px">'+safe(kicker)+'</p>':'';
 return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${safe(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#07070a;font-family:${sans};color:#faf7ef;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
${full} bgcolor="#07070a"><tr><td align="center" style="padding:18px 8px">
<!--[if mso]><table role="presentation" cellspacing="0" cellpadding="0" border="0" width="560"><tr><td><![endif]-->
${full} bgcolor="#101014" style="max-width:560px;table-layout:fixed;border:1px solid #2d2c30;border-radius:14px;border-spacing:0">
<tr><td align="center" style="padding:23px 10px 22px;border-bottom:1px solid #403c35">
<img src="${signature}" width="258" height="44" alt="Luxury Obsession" style="display:block;margin:0 auto;border:0;width:258px;max-width:100%;height:auto;background:#101014;color:#e8dbc4;font-family:Georgia,serif;font-weight:bold;font-size:15px;letter-spacing:2px;line-height:44px;text-align:center;text-transform:uppercase">
</td></tr>
<tr><td style="padding:28px 6% 30px;text-align:left">
${full} style="border-collapse:collapse;table-layout:fixed"><tr><td style="overflow-wrap:anywhere;word-break:break-word">
${caption}<h1 style="margin:0 0 17px;${titleText}">${safe(heading)}</h1>
<p style="margin:0;${para}">${safe(intro)}</p>
</td></tr>
${extra?'<tr><td style="padding-top:21px">'+extra+'</td></tr>':''}
${after?'<tr><td style="padding-top:18px"><p style="margin:0;'+para+';font-size:15px;color:#d3d0ce">'+safe(after)+'</p></td></tr>':''}
${action(button,url)}
${notes.length?'<tr><td style="padding-top:24px">'+notes.map((t,i)=>'<p style="margin:'+(i?'10px 0 0':'0')+';'+compact+'">'+safe(t)+'</p>').join('')+'</td></tr>':''}
</table>
</td></tr>
<tr><td style="border-top:1px solid #302e31;padding:17px 8px;text-align:center;font-family:${sans};font-size:12px;color:#b7b4b3;line-height:1.55"><a style="white-space:nowrap;color:#b7b4b3;text-decoration:none" target="_blank" rel="noopener noreferrer" href="${home[lang]}">Luxury Obsession</a> &nbsp;·&nbsp; <a href="${map}" target="_blank" rel="noopener noreferrer" style="color:#b7b4b3;text-decoration:none;white-space:nowrap">${location[lang]}</a></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}
