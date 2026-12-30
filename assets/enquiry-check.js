// Start guest verification during entry only after checking the session. Only a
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

  const accountOrigin = 'https://account.luxuryobsession.ch';
  const sending = new WeakSet();
  const routing = new WeakMap();
  let generation = 0, dialogCancel;
  const frameFor = () => location.origin === 'https://luxuryobsession.ch' && window === top
    ? document.querySelector('header iframe.loMemberMenu') : null;

  // Communicate with exactly the currently mounted account frame. Only a
  // read can wait for frame initialisation. A dispatched write is never retried.
  function channel(message, frame, ms) {
    const probing = message.loMenu === 'enquiryRoute';
    return new Promise(resolve => {
      if (!frame?.isConnected || !frame.contentWindow) return resolve(probing ? 'unknown' : 'unavailable');
      const {port1,port2} = new MessageChannel();
      let posted = false, done = false;
      const timer = setTimeout(stop, ms);
      const observer = new MutationObserver(trySend);
      function finish(value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        observer.disconnect();
        window.removeEventListener('pagehide', stop);
        port1.close();
        if (!posted) port2.close();
        resolve(value);
      }
      function stop() { finish(probing ? 'unknown' : posted ? 'uncertain' : 'unavailable'); }
      function trySend() {
        if (posted || done) return;
        if (frame !== frameFor()) return stop();
        if (frame.style.visibility !== 'visible') return;
        observer.disconnect();
        try {
          frame.contentWindow.postMessage(message, accountOrigin, [port2]);
          posted = true;
        } catch { stop(); }
      }
      port1.onmessage = e => finish(e.data);
      port1.onmessageerror = stop;
      window.addEventListener('pagehide', stop, {once:true});
      observer.observe(frame, {attributes:true, attributeFilter:['style']});
      trySend();
    });
  }

  function route(form, submitting = false) {
    const previous = routing.get(form);
    if (!submitting && previous && previous.generation === generation) return previous.promise;
    const attempt = {generation};
    attempt.promise = (async () => {
      if (!frameFor() && document.readyState === 'loading') {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}));
      }
      const answer = await channel({loMenu:'enquiryRoute',submitting}, frameFor(), 5600);
      return generation === attempt.generation && ['member','guest'].includes(answer) ? answer : 'unknown';
    })().finally(() => { if (routing.get(form) === attempt) routing.delete(form); });
    routing.set(form, attempt);
    return attempt.promise;
  }

  function invalidate() {
    generation++;
    dialogCancel?.();
    for (const form of document.querySelectorAll('#quoteForm,#gift-form')) {
      if (!sending.has(form)) prepared.get(form)?.discard();
    }
  }
  window.addEventListener('message', event => {
    if (event.origin === accountOrigin && event.source && event.source === frameFor()?.contentWindow &&
        event.data?.loMenu === 'routingChanged') invalidate();
  });
  window.addEventListener('pagehide', invalidate);
  window.addEventListener('pageshow', event => { if (event.persisted) invalidate(); });

  const edited = new WeakMap();
  function prepare(event) {
    const field = event.target;
    if (!event.isTrusted || !field.matches?.('input, select, textarea') ||
        !field.name || field.name === 'bot-field' || field.type === 'hidden' ||
        field.disabled || event.isComposing) return;
    const form = field.form;
    if (!form || prepared.has(form) || !form.isConnected || sending.has(form)) return;
    const action = form.id === 'quoteForm' ? 'rental' : form.id === 'gift-form' ? 'voucher' : '';
    if (!action || !field.value.trim() || form.elements.namedItem('bot-field')?.value) return;
    const button = form.querySelector('button[type="submit"]');
    const lang = document.documentElement.lang;
    if (!button || button.disabled || !['en','de','it'].includes(lang) || edited.get(form) === generation) return;
    const revision = generation;
    edited.set(form, revision);
    form.addEventListener('reset', () => { edited.delete(form); routing.delete(form); }, {once:true});
    route(form).then(state => {
      if (state === 'guest' && revision === generation && edited.get(form) === revision &&
          form.isConnected && !button.disabled && !prepared.has(form) && !sending.has(form)) {
        start(form,button,lang,action);
      }
    });
  }
  document.addEventListener('input', prepare, true);
  document.addEventListener('change', prepare, true);

  const decisions = {
    en: {
      title:'Which email should we use?',
      body:'You entered a different email address. Your loyalty status and any member discount only apply if you use your account email.',
      account:'Send with my account email', other:'Send without loyalty benefits', edit:'Back to the form',
      verify:'We couldn’t verify your account',
      explanation:'Your details are still here. Go back and try again to keep your loyalty benefits, or continue as a guest without them.',
      guest:'Continue as a guest', retry:'Back to the form',
      expired:'Your session or choice has expired. Review your request before sending again.',
      uncertain:'We couldn’t confirm delivery. Please check your inbox or contact us before sending again.'
    },
    de: {
      title:'Welche E-Mail-Adresse möchtest du verwenden?',
      body:'Du hast eine andere E-Mail-Adresse eingegeben. Deine Treuestufe und ein allfälliger Rabatt gelten nur mit der E-Mail-Adresse deines Kontos.',
      account:'Mit der E-Mail-Adresse meines Kontos senden', other:'Ohne Treuevorteile senden', edit:'Zurück zum Formular',
      verify:'Wir konnten dein Konto nicht prüfen',
      explanation:'Deine Angaben bleiben erhalten. Versuche es erneut, um deine Treuevorteile zu nutzen, oder fahre ohne diese Vorteile als Gast fort.',
      guest:'Als Gast fortfahren', retry:'Zurück zum Formular',
      expired:'Deine Sitzung oder Auswahl ist abgelaufen. Prüfe deine Anfrage vor dem erneuten Senden.',
      uncertain:'Wir konnten den Eingang nicht bestätigen. Bitte prüfe deine E-Mails oder kontaktiere uns, bevor du die Anfrage erneut sendest.'
    },
    it: {
      title:'Quale indirizzo email vuoi usare?',
      body:'Hai inserito un indirizzo email diverso. Il tuo livello fedeltà e gli eventuali sconti si applicano solo se usi l’email del tuo account.',
      account:'Invia con l’email del mio account', other:'Invia senza vantaggi fedeltà', edit:'Torna al modulo',
      verify:'Non è stato possibile verificare il tuo account',
      explanation:'I dati inseriti sono ancora nel modulo. Riprova per usufruire dei vantaggi fedeltà oppure continua come ospite senza questi vantaggi.',
      guest:'Continua come ospite', retry:'Torna al modulo',
      expired:'La sessione o la scelta è scaduta. Controlla la richiesta prima di inviarla di nuovo.',
      uncertain:'Non abbiamo potuto confermare la ricezione. Controlla la tua posta o contattaci prima di inviare di nuovo la richiesta.'
    }
  };

  // No account address is sent to the public page. The server substitutes it
  // only after the visitor chooses that option and the same session is checked.
  function ask(form, copy, mismatched) {
    if (dialogCancel || !form.isConnected) return Promise.resolve('edit');
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.className = 'loEmailChoice';
      dialog.lang = document.documentElement.lang;
      dialog.setAttribute('aria-labelledby','loChoiceHeading');
      dialog.setAttribute('aria-describedby','loChoiceBody');
      dialog.setAttribute('data-clarity-mask','true');
      const style = document.createElement('style');
      style.textContent = `
        dialog.loEmailChoice { box-sizing:border-box;position:fixed;inset:0;width:min(440px,calc(100% - 32px));
          max-height:calc(100% - 32px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;
          margin:auto;padding:clamp(20px,5.5vw,32px);border-radius:20px;border:1px solid #ceb78b5c;
          color:#f5f1eb;background:linear-gradient(145deg,#1b1918,#101014 58%);text-align:left;
          box-shadow:0 24px 90px #0009;font:400 15px/1.55 Inter,system-ui,sans-serif;color-scheme:dark}
        .loEmailChoice::backdrop{background:rgba(5,5,8,.74)}
        dialog.loEmailChoice h2{font:500 clamp(24px,5vw,32px)/1.15 'Cormorant Garamond',Georgia,serif;
          letter-spacing:-.015em;margin:0;color:#fff8eb;text-wrap:balance;overflow-wrap:anywhere}
        dialog.loEmailChoice p{font:inherit;letter-spacing:normal;margin:14px 0 23px;color:#ddd9d3}
        dialog.loEmailChoice button{width:100%;border-radius:26px;border:1px solid #e5d7c252;
          padding:11px 14px;min-height:46px;cursor:pointer;-webkit-tap-highlight-color:transparent;color:#f5f1eb;background:transparent;
          font:600 14px/1.45 Inter,system-ui,sans-serif;white-space:normal;letter-spacing:0;overflow-wrap:anywhere}
        dialog.loEmailChoice button + button{margin-top:10px}
        dialog.loEmailChoice button:first-of-type{color:#1b1917;background:linear-gradient(104deg,#e6d5b9,#f7f3ec)}
        dialog.loEmailChoice button:last-of-type{border-color:transparent;color:#e0cfb1;font-weight:500}
        dialog.loEmailChoice button:focus-visible{outline:2px solid #f4d495;outline-offset:3px}
        @media(hover:hover){dialog.loEmailChoice button:hover{text-decoration:underline;text-underline-offset:3px}}
        html:has(dialog.loEmailChoice[open]){overflow:hidden}
      `;
      const heading = document.createElement('h2'), body = document.createElement('p');
      heading.id='loChoiceHeading'; heading.tabIndex=-1; body.id='loChoiceBody';
      heading.textContent = mismatched ? copy.title : copy.verify;
      body.textContent = mismatched ? copy.body : copy.explanation;
      dialog.append(style,heading,body);
      let done = false;
      const finish = choice => {
        if (done) return;
        done = true;
        dialogCancel = null;
        form.removeEventListener('reset',cancel);
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(choice);
      };
      const cancel = dialogCancel = () => finish('edit');
      form.addEventListener('reset',cancel,{once:true});
      dialog.addEventListener('cancel',cancel);
      dialog.addEventListener('close',cancel);
      for (const choice of mismatched ? ['account','other','edit'] : ['guest','retry']) {
        const option = document.createElement('button');
        option.type = 'button'; option.dataset.choice = choice;
        option.textContent = copy[choice];
        option.addEventListener('click', event => {
          if (event.isTrusted) finish(choice === 'retry' ? 'edit' : choice);
        });
        dialog.append(option);
      }
      document.body.append(dialog);
      try { dialog.showModal(); heading.focus({preventScroll:true}); }
      catch { finish('unsupported'); }
    });
  }

  window.LOEnquiry = {
    async send(form, formData, button, status, action) {
      if (sending.has(form)) return false;
      sending.add(form);
      const fields = Object.fromEntries(formData);
      const lang = ['en','de','it'].includes(fields.language) ? fields.language : 'en';
      const copy = {...messages[lang],...decisions[lang]};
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
      const revision = generation;
      const snapshot = () => new URLSearchParams(new FormData(form)).toString();
      const initial = snapshot();
      const unchanged = () => {
        if (!form.isConnected || initial !== snapshot()) throw new Error('changed');
        if (revision !== generation) throw new Error('expired');
      };
      const askOnce = async mismatch => {
        status.textContent = '';
        status.style.display = 'none';
        const choice = await ask(form,copy,mismatch);
        if (choice === 'unsupported') throw new Error('unavailable');
        if (choice === 'edit') {
          status.textContent = ''; status.style.display = 'none';
          form.elements.namedItem('email')?.focus();
          return '';
        }
        unchanged();
        return choice;
      };
      let check = prepared.get(form);
      try {
        if (fields['bot-field']) throw new Error('invalid');
        update('checking');
        const state = await route(form, true);
        unchanged();
        if (state === 'member') {
          check?.discard();
          check = null;
          // The account service accepts or requests a choice before delivery.
          // Both steps share the same draft and submission ID.
          const requestId = crypto.randomUUID();
          const send = (choice,confirmation = '') => {
            unchanged();
            update('sending');
            return channel({loMenu:'publicEnquiry',lang,fields,requestId,choice,confirmation},frameFor(),29500);
          };
          let result = await send('check');
          if (result?.confirmation) {
            unchanged();
            const choice = await askOnce(true);
            if (!choice) return false;
            result = await send(choice,result.confirmation);
          }
          if (result === 'unauthorized' || result === 'forbidden') throw new Error('expired');
          if (result !== 'accepted') {
            throw new Error(['limit','invalid','unavailable'].includes(result) ? result : 'uncertain');
          }
        } else {
          if (state === 'unknown' && !(await askOnce(false))) return false;
          update('checking');
          if (check && (check.failed || check.button !== button || check.action !== action ||
              check.lang !== lang || Date.now() >= check.until || check.signal.aborted)) {
            check.discard(); check = null;
          }
          check ??= start(form, button, lang, action);
          check.update = update;
          check.prompt?.();
          const {token, error} = await check.result;
          if (error) throw error;
          clearTimeout(check.expiry);
          unchanged();
          if (check.signal.aborted || Date.now() >= check.until) throw new Error('captcha');
          update('sending');
          // The public gateway still requires server-validated Turnstile.
          // A guest cannot ask for or assert a membership rate.
          await request('/api/enquiry', {fields,token}, check.signal);
          if (check.signal.aborted) return false;
        }
        if (!form.isConnected) return false;
        update('received');
        button.textContent = copy.received;
        return true;
      } catch (error) {
        if (check?.signal.aborted || !form.isConnected) return false;
        const key = ['changed','invalid','limit','captcha','expired','uncertain'].includes(error?.message)
          ? error.message : 'unavailable';
        update(key, true);
        return false;
      } finally {
        check?.discard();
        sending.delete(form);
        edited.delete(form);
      }
    }
  };
})();
