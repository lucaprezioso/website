// Start verification while the visitor fills in a public enquiry. Only a
// validated submit can send the enquiry or use the single-use response.
// The server chooses the action independently and verifies each proof before forwarding.
(() => {
  'use strict';

  const messages = {
    en: {
      checking: 'Checking your request…',
      interactive: 'Please complete the security check to send your request.',
      sending: 'Sending your request…',
      received: 'Request received',
      captcha: 'The security check could not be completed. Please try again or contact us by WhatsApp or email.',
      invalid: 'Please check the details of your request and try again.',
      changed: 'You changed your details. Please review them and send your request again.',
      limit: 'Too many attempts. Please wait a minute before trying again.',
      unavailable: 'We couldn’t confirm receipt. Please try again later or contact us by WhatsApp or email.'
    },
    de: {
      checking: 'Deine Anfrage wird geprüft…',
      interactive: 'Schliesse bitte die Sicherheitsprüfung ab, um deine Anfrage zu senden.',
      sending: 'Deine Anfrage wird gesendet…',
      received: 'Anfrage erhalten',
      captcha: 'Die Sicherheitsprüfung konnte nicht abgeschlossen werden. Versuche es erneut oder kontaktiere uns per WhatsApp oder E-Mail.',
      invalid: 'Bitte prüfe deine Angaben und versuche es erneut.',
      changed: 'Du hast deine Angaben geändert. Bitte prüfe sie und sende deine Anfrage erneut.',
      limit: 'Zu viele Versuche. Bitte warte eine Minute und versuche es dann erneut.',
      unavailable: 'Wir konnten den Eingang nicht bestätigen. Versuche es später erneut oder kontaktiere uns per WhatsApp oder E-Mail.'
    },
    it: {
      checking: 'Verifica della richiesta in corso…',
      interactive: 'Completa il controllo di sicurezza per inviare la richiesta.',
      sending: 'Invio della richiesta in corso…',
      received: 'Richiesta ricevuta',
      captcha: 'Non è stato possibile completare il controllo di sicurezza. Riprova o contattaci via WhatsApp o email.',
      invalid: 'Controlla i dati della richiesta e riprova.',
      changed: 'Hai modificato i dati. Controllali e invia di nuovo la richiesta.',
      limit: 'Troppi tentativi. Attendi un minuto prima di riprovare.',
      unavailable: 'Non abbiamo potuto confermare la ricezione. Riprova più tardi o contattaci via WhatsApp o email.'
    }
  };

  let loading;
  function widgetApi() {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(fail, 15000);
      function finish() {
        clearTimeout(timer);
        script.onload = script.onerror = null;
      }
      function fail() {
        finish();
        script.remove();
        reject(new Error('captcha'));
      }
      script.async = true;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onerror = fail;
      script.onload = () => {
        const api = window.turnstile;
        if (typeof api?.render !== 'function' || typeof api.remove !== 'function') return fail();
        finish();
        resolve(api);
      };
      document.head.append(script);
    }).catch(error => {
      loading = undefined;
      throw error;
    });
    return loading;
  }

  async function proof(check) {
    const {form, button, lang, action, signal} = check;
    const sitekey = (await request('/api/enquiry-config', null, signal))?.siteKey;
    if (typeof sitekey !== 'string' || !/^0x[A-Za-z0-9_-]{20,28}$/.test(sitekey)) throw new Error('unavailable');
    if (signal.aborted || !form.isConnected) throw new Error('captcha');
    const api = await widgetApi();
    if (signal.aborted || !form.isConnected) throw new Error('captcha');
    const slot = document.createElement('div');
    slot.setAttribute('data-clarity-mask', 'true');
    // Avoid an empty row for the usual, silent check.
    slot.style.cssText = 'position:absolute;grid-column:1/-1';
    button.before(slot);
    const parent = slot.parentElement;
    const css = getComputedStyle(parent);
    const room = parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    let id, timer;
    try {
      return await new Promise((resolve, reject) => {
        const fail = () => { reject(new Error('captcha')); return true; };
        signal.addEventListener('abort', fail, {once:true});
        timer = setTimeout(fail, 120000);
        id = api.render(slot, {
          sitekey, action, language:lang, theme:'dark', size:room < 305 ? 'compact' : 'normal',
          appearance:'interaction-only', 'response-field':false, retry:'never',
          'refresh-expired':'manual', 'refresh-timeout':'manual',
          'before-interactive-callback': () => {
            if (!slot.isConnected || signal.aborted) return;
            slot.style.cssText = 'display:grid;justify-content:center;grid-column:1/-1;margin:10px 0;scroll-margin-block:86px';
            // Do not move the viewport while someone is still typing.
            check.prompt = () => {
              if (!check.update || !slot.isConnected || signal.aborted) return;
              check.update('interactive');
              requestAnimationFrame(() => {
                if (slot.isConnected && !signal.aborted) slot.scrollIntoView({block:'nearest'});
              });
            };
            check.prompt();
          },
          callback: token => {
            if (typeof token !== 'string' || !/^[!-~]{1,2048}$/.test(token)) return fail();
            resolve(token);
          },
          'expired-callback':fail, 'timeout-callback':fail,
          'error-callback':fail, 'unsupported-callback':fail
        });
        if (id == null) fail();
      });
    } finally {
      clearTimeout(timer);
      check.prompt = null;
      if (id != null) {
        try { api.remove(id); } catch { /* Discard the container below. */ }
      }
      slot.remove();
    }
  }

  async function request(url, body, signal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, body ? 22000 : 10000);
    signal.addEventListener('abort', abort, {once:true});
    try {
      if (signal.aborted) throw new Error('unavailable');
      const response = await fetch(url, {
        credentials:'omit', redirect:'error', cache:'no-store', signal:controller.signal,
        ...(body ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)} : {})
      });
      if (response.status === 429) throw new Error('limit');
      const result = await response.json();
      if (!response.ok || (body && result?.ok !== true)) {
        throw new Error(['limit','invalid','captcha'].includes(result?.error) ? result.error : 'unavailable');
      }
      return result;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }

  // One check per form. Do not retain a completed proof in browser storage,
  // reuse it after a failed POST, or refresh challenges in a background loop.
  const prepared = new WeakMap();
  const lifetime = 210000;
  function start(form, button, lang, action) {
    const controller = new AbortController();
    const check = {form, button, lang, action, signal:controller.signal, until:Infinity};
    const discard = () => {
      if (prepared.get(form) === check) prepared.delete(form);
      clearTimeout(check.expiry);
      window.removeEventListener('pagehide', discard);
      form.removeEventListener('reset', discard);
      controller.abort();
    };
    check.discard = discard;
    prepared.set(form, check);
    window.addEventListener('pagehide', discard, {once:true});
    form.addEventListener('reset', discard, {once:true});
    check.result = proof(check).then(token => {
      if (!check.signal.aborted) {
        check.until = Date.now() + lifetime;
        check.expiry = setTimeout(discard, lifetime);
      }
      return {token};
    }, error => {
      // A failed early attempt must not block typing or retry on each keystroke.
      // The next deliberate submit will request a fresh check.
      check.failed = true;
      return {error};
    });
    return check;
  }

  function prepare(event) {
    const field = event.target;
    if (!event.isTrusted || !field.matches?.('input, select, textarea') ||
        !field.name || field.name === 'bot-field' || field.type === 'hidden' ||
        field.disabled) return;
    const form = field.form;
    if (!form || prepared.has(form) || !form.isConnected) return;
    const action = form.id === 'quoteForm' ? 'rental' : form.id === 'gift-form' ? 'voucher' : '';
    if (!action || !field.value.trim() || form.elements.namedItem('bot-field')?.value) return;
    const button = form.querySelector('button[type="submit"]');
    if (!button || button.disabled) return;
    const lang = document.documentElement.lang;
    if (['en','de','it'].includes(lang)) start(form, button, lang, action);
  }
  document.addEventListener('input', prepare, true);
  document.addEventListener('change', prepare, true);

  // Only after an explicit valid submission. Bind the account check to the
  // exact draft and single-use proof. The frame gets no form fields. Neither
  // credentials nor an email address are read from the account by this page.
  async function membershipFor(fields, token, signal) {
    const origin = 'https://account.luxuryobsession.ch';
    const frame = document.querySelector('header iframe.loMemberMenu');
    if (!frame || location.origin !== 'https://luxuryobsession.ch' || window !== top) return null;
    try {
      const bytes = new TextEncoder().encode(JSON.stringify([token, fields]));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const binding = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
      if (signal.aborted || !frame.contentWindow || !frame.isConnected) return null;
      return await new Promise(resolve => {
        const {port1, port2} = new MessageChannel();
        let sent = false;
        function finish(value) {
          clearTimeout(timer);
          port1.close();
          signal.removeEventListener('abort', cancel);
          frame.removeEventListener('load', send);
          resolve(typeof value === 'string' && /^[A-Za-z0-9_-]{95}$/.test(value) ? value : null);
        }
        const cancel = () => finish(null);
        // A blocked, still-loading or older frame must not hold up an enquiry.
        let timer = setTimeout(cancel, 400);
        signal.addEventListener('abort', cancel, {once:true});
        port1.onmessage = event => {
          if (event.data !== 'checking') return finish(event.data);
          clearTimeout(timer);
          timer = setTimeout(cancel, 4500);
        };
        function send() {
          if (sent) return;
          sent = true;
          try { frame.contentWindow.postMessage({loMenu:'enquiry', binding}, origin, [port2]); }
          catch { cancel(); }
        }
        if (frame.style.visibility === 'visible') send();
        else frame.addEventListener('load', send, {once:true});
      });
    } catch { return null; }
  }

  window.LOEnquiry = {
    async send(form, formData, button, status, action) {
      const fields = Object.fromEntries(formData);
      const lang = ['en','de','it'].includes(fields.language) ? fields.language : 'en';
      const copy = messages[lang];
      let check = prepared.get(form);
      if (check?.update) return false;
      const update = (key, error = false) => {
        status.style.display = 'block';
        status.style.color = error ? '#f4c7a7' : 'rgba(255,255,255,0.78)';
        status.textContent = copy[key];
        if (error) {
          status.tabIndex = -1;
          status.focus({preventScroll:true});
          status.scrollIntoView({block:'nearest'});
        }
      };
      try {
        const snapshot = () => new URLSearchParams(new FormData(form)).toString();
        const initial = snapshot();
        if (fields['bot-field']) throw new Error('invalid');
        update('checking');
        if (check && (check.failed || check.button !== button || check.action !== action ||
            check.lang !== lang || Date.now() >= check.until)) {
          check.discard();
          check = null;
        }
        check ??= start(form, button, lang, action);
        check.update = update;
        check.prompt?.();
        const {token, error} = await check.result;
        if (error) throw error;
        clearTimeout(check.expiry);
        if (check.signal.aborted || Date.now() >= check.until) throw new Error('captcha');
        if (!form.isConnected || initial !== snapshot()) throw new Error('changed');
        update('sending');
        const membership = await membershipFor(fields, token, check.signal);
        if (check.signal.aborted || !form.isConnected || initial !== snapshot()) throw new Error('changed');
        if (Date.now() >= check.until) throw new Error('captcha');
        await request('/api/enquiry', {fields, token, membership}, check.signal);
        if (check.signal.aborted || !form.isConnected) return false;
        // Confirm receipt while the existing consent-aware redirect completes.
        update('received');
        button.textContent = copy.received;
        return true;
      } catch (error) {
        if (check?.signal.aborted || !form.isConnected) return false;
        const key = ['changed','invalid','limit','captcha'].includes(error?.message) ? error.message : 'unavailable';
        update(key, true);
        return false;
      } finally {
        check?.discard();
      }
    }
  };
})();
