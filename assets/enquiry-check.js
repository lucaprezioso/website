// Applies only to the two public forms. No third-party call until a validated submit.
// The server chooses the action independently and verifies each proof before forwarding.
(() => {
  'use strict';

  const messages = {
    en: {
      checking: 'Checking your request…',
      interactive: 'Please complete the security check to send your request.',
      sending: 'Sending your request…',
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

  async function proof({form, button, lang, action, sitekey, update, signal}) {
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
            if (!slot.isConnected) return;
            slot.style.cssText = 'display:grid;justify-content:center;grid-column:1/-1;margin:10px 0;scroll-margin-block:86px';
            update('interactive');
            requestAnimationFrame(() => {
              if (slot.isConnected) slot.scrollIntoView({block:'nearest'});
            });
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

  window.LOEnquiry = {
    async send(form, formData, button, status, action) {
      const fields = Object.fromEntries(formData);
      const lang = ['en','de','it'].includes(fields.language) ? fields.language : 'en';
      const copy = messages[lang];
      const controller = new AbortController();
      const cancel = () => controller.abort();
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
      window.addEventListener('pagehide', cancel, {once:true});
      try {
        const snapshot = () => new URLSearchParams(new FormData(form)).toString();
        const initial = snapshot();
        if (fields['bot-field']) throw new Error('invalid');
        update('checking');
        const sitekey = (await request('/api/enquiry-config', null, controller.signal))?.siteKey;
        if (typeof sitekey !== 'string' || !/^0x[A-Za-z0-9_-]{20,28}$/.test(sitekey)) throw new Error('unavailable');
        const token = await proof({form, button, lang, action, sitekey, update, signal:controller.signal});
        if (!form.isConnected || initial !== snapshot()) throw new Error('changed');
        update('sending');
        await request('/api/enquiry', {fields, token}, controller.signal);
        return !controller.signal.aborted && form.isConnected;
      } catch (error) {
        const key = ['changed','invalid','limit','captcha'].includes(error?.message) ? error.message : 'unavailable';
        update(key, true);
        return false;
      } finally {
        window.removeEventListener('pagehide', cancel);
      }
    }
  };
})();
