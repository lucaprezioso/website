(function () {
  "use strict";

  var script = document.currentScript;
  var trackingEnabled = Boolean(script && script.hasAttribute("data-lo-google-tracking"));
  var STORAGE_KEY = "lo_cookie_consent_v2";
  var COOKIE_NAME = "lo_cookie_consent";
  var CONSENT_VERSION = 3;
  var MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
  var MAX_AGE_SECONDS = Math.floor(MAX_AGE_MS / 1000);

  var googleTagLoaded = false;
  // A visitor can reject while this deferred script is still downloading.
  // Never start a previously granted session ahead of that decision.
  var pending = window.__LO_CONSENT_PENDING__;
  var currentChoice = pending === "reject" || pending === "page" ? null : readChoice(true);
  var consentChannel;
  var lastGoogleChoice = currentChoice;
  // Page URLs, referrers and clicked links can appear in a Clarity recording.
  // Changing Clarity eligibility must never rewrite Google's landing URL.
  var production = location.origin === 'https://luxuryobsession.ch';
  var clarityReleased = false;
  var clarityRetired = false;
  var releasedMode = '';
  var publicReferrerCandidate = '';
  var checkGoogleReferrer = false;
  var checkClarityReferrer = false;
  var googleLoadRequested = false;
  var googleRetired = false;
  var publicPage = document.querySelector('link[rel="canonical"][href], meta[property="og:url"][content]');
  var publicPath = publicPage && new URL(publicPage.href || publicPage.content, location.href).pathname;
  var navigationEvents = window.navigation;
  var canGuardNavigation = Boolean(navigationEvents && typeof navigationEvents.addEventListener === 'function');

  // Keep query strings out of the next document's referrer. Clean paid pages
  // also use origin-only referrals because organic pages do not link back to
  // their campaign destinations. Validated Google click fields and linker values stay intact.
  var paidPage = /^(?:\/(?:en|it))?\/ads\//.test(location.pathname);
  if (production && (location.search || paidPage)) {
    var referrerPolicy = document.createElement('meta');
    referrerPolicy.name = 'referrer';
    referrerPolicy.content = 'strict-origin';
    document.head.appendChild(referrerPolicy);
  }

  // Clean the public landing address before either vendor can read it.
  // Keep the strict referrer policy above even when no parameters remain.
  if (production && trackingEnabled && location.search) cleanCampaignEntry();

  var safeDocument = trackingEnabled && production && canGuardNavigation && safeClarityAddress(new URL(location.href));
  var safeEntry = safeDocument && safeClarityReferrer(document.referrer);

  var safeGoogleDocument = trackingEnabled && production && googleAddress(new URL(location.href));
  var safeGoogleEntry = safeGoogleDocument && safeClarityReferrer(document.referrer, true);
  if (safeGoogleDocument && checkGoogleReferrer) checkPublicReferrer();

  // The SDK reads location.href when it flushes. Stop on the old address,
  // before an unknown same-document navigation can commit private information.
  if (canGuardNavigation && (safeDocument || safeGoogleDocument)) {
    navigationEvents.addEventListener('navigate', function (event) {
      if (!event.destination.sameDocument) return;
      var destination = new URL(event.destination.url);
      if (safeGoogleDocument && !googleAddress(destination)) containGoogle();
      if (safeDocument && !safeClarityAddress(destination)) {
        clarityRetired = true;
        stopClarity();
      }
    });
  } else if (safeGoogleDocument) {
    // Older browsers can still measure ordinary public pages. These listeners
    // run before GTM's handlers for user navigation and history traversal.
    var checkCurrentAddress = function () {
      if (!googleAddress(new URL(location.href))) containGoogle();
    };
    window.addEventListener('hashchange', checkCurrentAddress, true);
    window.addEventListener('popstate', checkCurrentAddress, true);
    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[href]');
      if (!link) return;
      var target = new URL(link.href, location.href);
      if (target.origin === location.origin && target.pathname === location.pathname &&
          target.search === location.search && !googleAddress(target)) containGoogle();
    }, true);
  }
  // Google's same-domain linker can append GA identifiers to an outgoing
  // href. Clarity also snapshots DOM attribute changes, so waiting until the
  // destination loads or enabling vendor URL masking is too late. The current
  // Google linker mutates on document mousedown and keyup (including focus
  // keys). Keep normal touch scrolling and genuine same-document anchors.
  function beforeGoogleLinker(event) {
    if (!clarityReleased) return;
    var link = event.target.closest && event.target.closest('a[href], area[href]');
    if (!link || link.origin !== location.origin) return;
    if (link.hash && link.pathname === location.pathname && link.search === location.search) return;
    if (event.isTrusted && (event.type === 'click' ||
        (event.type === 'mousedown' && event.button === 0) ||
        (event.type === 'keyup' && event.key === 'Enter'))) {
      document.dispatchEvent(new CustomEvent('lo:claritydeparture', { detail: { link: link, activation: event.type === 'click' ? 'click' : 'press' } }));
    }
    clarityRetired = true;
    stopClarity();
  }
  if (safeDocument) {
    // Google decorates native form.action on submit as well as outbound links.
    // The original form, POST, confirmation URL and conversion events remain
    // untouched. Record only the validated submit attempt before stopping replay.
    window.addEventListener('submit', function (event) {
      var form = event.target;
      if (!clarityReleased || !(form instanceof HTMLFormElement) || !form.hasAttribute('action')) return;
      if (event.isTrusted && form.matches('#quoteForm:valid, #gift-form:valid')) {
        form.dispatchEvent(new Event('lo:claritysubmit'));
      }
      clarityRetired = true;
      stopClarity();
    }, true);
    ['mousedown', 'keyup', 'click'].forEach(function (event) {
      window.addEventListener(event, beforeGoogleLinker, true);
    });
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  // A tag flushing on the previous document's unload can recreate its
  // per-property cookie after the last cleanup. Reapply explicit withdrawals.
  if (production) clearDeclinedGoogleCookies(currentChoice);
  setDefaultConsent(currentChoice);
  // Do not automatically match form fields to Google accounts, even with Ads
  // measurement enabled. Set an explicit empty object before GTM starts.
  // Leave contact clicks and confirmed lead events independent of identifiers.
  if (trackingEnabled) window.gtag("set", "user_data", {});
  if (trackingEnabled) window.gtag("set", "url_passthrough", true);
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  // Keep measurement disabled on legal and error pages, including on reload.
  if (trackingEnabled) window.dataLayer.push({ event: "lo_measurement_ready" });
  var delayedGoogle = script && script.hasAttribute("data-lo-defer-gtm");
  if (delayedGoogle) scheduleGoogleTag(); else loadGoogleTag();

  // Ads contact actions use only the business destination and user activation.
  // Text, contact details, and voucher messages never enter this GTM event.
  if (trackingEnabled && production) document.addEventListener('click', function (event) {
    if (!event.isTrusted || !safeGoogleEntry || googleRetired || !googleAddress(new URL(location.href))) return;
    var control = event.target.closest && event.target.closest('a[href], #gift-whatsapp, #gift-email');
    if (!control) return;
    var channel;
    if (control.matches('#gift-whatsapp')) channel = 'whatsapp';
    else if (control.matches('#gift-email')) channel = 'email';
    else {
      var destination = new URL(control.href, location.href);
      if (destination.protocol === 'tel:' && destination.pathname.replace(/(?:%20|[\s().-])/gi, '') === '+41765870458') channel = 'phone';
      if (destination.protocol === 'mailto:' && destination.pathname.toLowerCase() === 'info@luxuryobsession.ch') channel = 'email';
      if (destination.origin === 'https://wa.me' && destination.pathname === '/41765870458') channel = 'whatsapp';
    }
    if (channel) window.dataLayer.push({event: 'lo_contact_' + channel});
  });

  syncClarity(currentChoice);
  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY || e.key === null) refreshConsent();
  });
  // A cookie or session write alone does not produce a cross-tab storage
  // event. Share only the preference record, including when storage is full.
  try {
    consentChannel = new BroadcastChannel(STORAGE_KEY);
    consentChannel.onmessage = function (e) { refreshConsent(parseChoice(e.data)); };
  } catch (_) {
    window.addEventListener("focus", function () { if (readChoice()) refreshConsent(); });
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) refreshConsent();
  });

  window.loadAnalytics = function () {
    loadGoogleTag();
  };

  window.__LO_CONSENT__ = {
    // The language switcher and enquiry receipt share the landing allowlist.
    canForwardAttribution: function (key, value) {
      return campaignValue(key, value) || (key === '_gl' && googleLinker(value));
    },
    googleAllowed: function () { return Boolean(safeGoogleEntry && !googleRetired && googleAddress(new URL(location.href))); },
    clarityAllowed: function () { return Boolean(clarityReleased && clarityPermitted()); },
    getChoice: function () {
      return currentChoice ? copyChoice(currentChoice) : null;
    },
    acceptAll: function () {
      initInterface();
      applyChoice(true, true, "full");
    },
    allowPageAnalytics: function () {
      initInterface();
      applyChoice(false, false, "page");
    },
    rejectAll: function () {
      initInterface();
      applyChoice(false, false);
    },
    openSettings: function (opener) {
      initInterface();
      openPreferences(opener);
    }
  };

  function startInterface() {
    initInterface();

    var pendingAction = window.__LO_CONSENT_PENDING__;
    window.__LO_CONSENT_PENDING__ = "";

    if (pendingAction === "page") applyChoice(false, false, "page");
    if (pendingAction === "accept") applyChoice(true, true, "full");
    if (pendingAction === "reject") applyChoice(false, false);
    if (pendingAction === "settings") openPreferences();
    // Opens the public preferences from an account link. It never grants consent.
    function settingsFromLink() {
      if (window.location.hash !== "#privacy-settings") return;
      try {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      } catch (_) { /* The dialog also works with the fragment left in place. */ }
      openPreferences();
    }
    window.addEventListener("hashchange", settingsFromLink);
    settingsFromLink();
  }

  function copyChoice(choice) {
    return {
      version: choice.version,
      necessary: true,
      clarity: choice.clarity === true,
      pageClarity: choice.pageClarity === true && !choice.clarity && !choice.analytics && !choice.ads,
      analytics: Boolean(choice.analytics),
      ads: Boolean(choice.ads),
      timestamp: choice.timestamp
    };
  }

  function parseChoice(raw) {
    if (!raw) return null;

    try {
      var parsed = JSON.parse(raw);
      var savedAt = Date.parse(parsed.timestamp || "");
      var valid = parsed.version === CONSENT_VERSION &&
        typeof parsed.analytics === "boolean" &&
        typeof parsed.ads === "boolean" &&
        Number.isFinite(savedAt) &&
        savedAt <= Date.now() + 5 * 60 * 1000 &&
        Date.now() - savedAt <= MAX_AGE_MS;
      return valid ? copyChoice(parsed) : null;
    } catch (error) {
      return null;
    }
  }

  function readConsentCookie() {
    var prefix = COOKIE_NAME + "=";
    var entries = document.cookie ? document.cookie.split(";") : [];

    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i].trim();
      if (entry.indexOf(prefix) !== 0) continue;
      try {
        return decodeURIComponent(entry.slice(prefix.length));
      } catch (error) {
        return "";
      }
    }
    return "";
  }

  function writeConsentCookie(raw) {
    var secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = COOKIE_NAME + "=" + encodeURIComponent(raw) +
      "; Max-Age=" + MAX_AGE_SECONDS + "; Path=/; SameSite=Lax" + secure;
  }

  function clearStoredChoice() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {}
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (error) {}
    try {
      document.cookie = COOKIE_NAME + "=; Max-Age=0; Path=/; SameSite=Lax";
    } catch (error) {}
  }

  function samePermissions(a, b) {
    return a === b || Boolean(a && b && a.analytics === b.analytics &&
      a.ads === b.ads && clarityMode(a) === clarityMode(b));
  }

  function newerChoice(a, b) {
    if (!a || !b) return a || b;
    var difference = Date.parse(a.timestamp) - Date.parse(b.timestamp);
    if (difference !== 0) return difference > 0 ? a : b;
    if (samePermissions(a, b)) return a;
    // Equally recent conflicting records may only retain shared permissions.
    return copyChoice({
      version: CONSENT_VERSION, timestamp: a.timestamp,
      analytics: a.analytics && b.analytics, ads: a.ads && b.ads,
      clarity: a.clarity && b.clarity, pageClarity: a.pageClarity && b.pageClarity
    });
  }

  function readChoice(reconcile) {
    var rawValues = [];
    try { rawValues.push(window.localStorage.getItem(STORAGE_KEY)); } catch (_) {}
    try { rawValues.push(readConsentCookie()); } catch (_) {}
    try { rawValues.push(window.sessionStorage.getItem(STORAGE_KEY)); } catch (_) {}

    var records = rawValues.map(parseChoice);
    var choice = records.reduce(newerChoice, null);
    // A restored tab may still have its own earlier session grant. Repair
    // conflicting copies now, before another store becomes unavailable.
    if (reconcile && choice && records.some(function (record) {
      return record && !samePermissions(record, choice);
    })) saveChoice(choice);
    if (!choice && rawValues.some(Boolean)) clearStoredChoice();
    return choice;
  }

  function writeStorage(name, raw) {
    try {
      var store = window[name];
      try {
        store.setItem(STORAGE_KEY, raw);
      } catch (_) {
        // A rejection takes a few more bytes than a grant. Recover that
        // space by omitting the constant restored by copyChoice on read.
        var compact = JSON.parse(raw);
        delete compact.necessary;
        raw = JSON.stringify(compact);
        store.setItem(STORAGE_KEY, raw);
      }
      if (store.getItem(STORAGE_KEY) === raw) return;
    } catch (_) {}
    // If even the compact record failed, invalidate the stale copy.
    try { window[name].removeItem(STORAGE_KEY); } catch (_) {}
  }

  function saveChoice(choice) {
    var raw = JSON.stringify(choice);
    writeStorage("localStorage", raw);
    writeStorage("sessionStorage", raw);
    var cookieSaved = false;
    try {
      writeConsentCookie(raw);
      cookieSaved = readConsentCookie() === raw;
    } catch (_) {}
    if (!cookieSaved) {
      try { document.cookie = COOKIE_NAME + "=; Max-Age=0; Path=/; SameSite=Lax"; } catch (_) {}
    }
    try { if (consentChannel) consentChannel.postMessage(raw); } catch (_) {}
  }

  function consentValues(choice) {
    var analytics = Boolean(choice && choice.analytics);
    var ads = Boolean(choice && choice.ads);

    return {
      analytics_storage: analytics ? "granted" : "denied",
      ad_storage: ads ? "granted" : "denied",
      ad_user_data: ads ? "granted" : "denied",
      ad_personalization: "denied"
    };
  }

  function setDefaultConsent(choice) {
    var values = consentValues(choice);
    values.functionality_storage = "granted";
    values.security_storage = "granted";
    values.wait_for_update = choice ? 0 : 500;
    window.gtag("consent", "default", values);
    // Retain campaign attribution for cookieless measurement. The Google Ads
    // choice grants measurement storage only; personalization stays denied.
    window.gtag("set", "ads_data_redaction", false);
  }

  function updateConsent(choice) {
    if (clarityReleased && samePermissions(lastGoogleChoice, choice)) return true;
    // Clarity listens to live Google updates. Retire it first, then apply
    // the new Google permissions here even if navigation is cancelled.
    var restart = clarityReleased;
    if (restart) retireClarity();
    lastGoogleChoice = choice;
    window.gtag("consent", "update", consentValues(choice));
    clearDeclinedGoogleCookies(choice);
    if (restart && samePermissions(choice, readChoice())) window.location.reload();
    return !restart;
  }

  function samePath(a, b) {
    return Boolean(a && b && a.replace(/\/$/, '') === b.replace(/\/$/, ''));
  }

  function publicCampaignLabel(value) {
    // Account-owned labels only. Extend this vocabulary for verified campaign
    // names, never for customer, CRM, search-query or free-text parameters.
    var words = value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var tokens = words.split(/[ _.|/–—-]+/);
    var publicWord = /^(?:ferrari|458|italia|portofino|v8|gt|luxury|obsession|rent|rental|hire|noleggio|noleggiare|mieten|miete|vermietung|auto|sport|sportwagen|sports|sportive|sportcar|car|cars|cabrio|convertible|cabriolet|selber|fahren|self|drive|driving|guida|guidare|gutschein|gift|voucher|buono|regalo|wedding|hochzeit|matrimonio|geburtstag|birthday|compleanno|fotoshooting|photoshoot|firmenevent|firmenanlass|corporate|event|evento|aziendale|passfahrt|mountain|passo|alpino|geschenk|experience|esperienza|erlebnis|zuerich|zurich|zurigo|bern|berna|zug|zugo|luzern|lucerne|lucerna|basel|basilea|aargau|argovia|davos|andermatt|chur|coira|biel|bienne|solothurn|soletta|altdorf|winterthur|uster|nanikon|naenikon|st|gallen|san|gallo|schweiz|swiss|switzerland|svizzera|flughafen|airport|aeroporto|ch|de|en|it|fr|brand|nonbrand|generic|search|paid|cpc|ads|google|bing|ig|fb|instagram|facebook|linkedin|tiktok|profile|bio|link|story|reel|reels|feed|post|organic|performance|pmax|max|remarketing|display|video|social|prospecting|campaign|campaigns|spring|summer|autumn|winter|fruhling|sommer|herbst|estate|primavera|launch|mobile|desktop|a|b|in|am|di|20[2-3][0-9]|v[1-9]|q[1-4])$/;
    return value.length <= 96 && tokens.length <= 14 && tokens.every(function (word) { return publicWord.test(word); });
  }

  function numericCampaignId(value) {
    return /^[1-9][0-9]{0,19}$/.test(value) && !/^41[1-9][0-9]{8}$/.test(value);
  }

  function campaignValue(key, value) {
    switch (key) {
      case '_gl':
        // The _up=1 marker contains no Google cookie fields. A true cross-
        // domain linker (e.g. _ga or _gcl_*) remains exclusive to Google.
        var marker = /^1\*([a-z0-9]{1,7})\*_up\*MQ\.\.$/.exec(value);
        return Boolean(marker && parseInt(marker[1], 36) <= 0xffffffff);
      case 'utm_source': return /^(google|googleads|adwords|bing|microsoft|ig|fb|instagram|facebook|meta|youtube|linkedin|tiktok|whatsapp|duckduckgo|qr|newsletter|soaktuell(?:\.ch)?|happytimes(?:\.ch)?|proudmag(?:\.com)?)$/i.test(value);
      case 'utm_medium': return /^(cpc|ppc|paid[-_ ]?(search|social)|display|video|email|referral|organic(?:[-_ ](?:search|social))?|social|messaging|qr)$/i.test(value);
      // These optional GA campaign fields name platforms, media and tactics.
      // Accept public enum values, never arbitrary parameter contents.
      case 'utm_source_platform':
        return /^(google(?:[-_ ]ads)?|search[-_ ]ads[-_ ]360|microsoft[-_ ](?:ads|advertising)|meta(?:[-_ ]ads)?|facebook|instagram|linkedin|youtube|tiktok|manual)$/i.test(value);
      case 'utm_creative_format':
        return /^(video|text|image|display|search|carousel|story|stories|native|responsive|banner|shopping)$/i.test(value);
      case 'utm_marketing_tactic':
        return /^(prospecting|retargeting|remarketing|awareness|consideration|conversion|acquisition|retention|branding)$/i.test(value);
      case 'utm_campaign': case 'utm_content': return publicCampaignLabel(value) || numericCampaignId(value);
      case 'utm_term': return publicCampaignLabel(value);
      case 'gclid': case 'dclid': case 'gbraid': case 'wbraid':
        // Linker tokens must be generated by the ad platform. Reject human-readable
        // labels, phones, email punctuation and nested URLs. TEST is the public QA link.
        return value === 'TEST' || (value.length >= 12 && value.length <= 256 &&
          /[A-Za-z]/.test(value) && /[0-9_-]/.test(value) && /^[A-Za-z0-9_-]+$/.test(value));
      case 'gad_source': return /^[1-9]$/.test(value);
      case 'gclsrc': return /^(aw\.ds|aw|ds)$/.test(value);
      case 'gad_campaignid': case 'campaignid': case 'adgroupid': case 'creative': case 'utm_id':
        return numericCampaignId(value);
      case 'matchtype': return /^[ebp]$/.test(value);
      case 'device': return /^[mct]$/.test(value);
      case 'network': return /^(g|s|d|vp|ytv|yts|x)$/.test(value);
      case 'car': return /^(458|portofino)$/.test(value);
      case 'package': return safePackage(value);
      case 'experience': return safeOccasion(value);
      default: return false;
    }
  }

  function privateLinkerPresent() {
    // Google can decorate an anchor on keyup before a user ever chooses a
    // recording mode. An initial replay snapshot would include that old href.
    return Array.from(document.querySelectorAll('a[href],area[href],form[action],input[name="_gl"]')).some(function (element) {
      if (element.tagName === 'INPUT') return !campaignValue('_gl', element.value);
      var address = element.getAttribute(element.tagName === 'FORM' ? 'action' : 'href');
      if (!address || !/(?:_|%5f)gl=/i.test(address)) return false;
      var url;
      try { url = new URL(address, location.href); } catch (_) { return true; }
      var query = url.searchParams.getAll('_gl');
      var fragment = new URLSearchParams(url.hash.slice(1)).getAll('_gl');
      return query.concat(fragment).some(function (value) { return !campaignValue('_gl', value); });
    });
  }

  function googleLinker(value) {
    // Google's _gl linker contains a version, checksum and one or more named
    // platform fields. A raw join value or arbitrary URL is never a linker.
    var parts = value.split('*');
    if (value.length > 1024 || parts.length < 4 || parts.length % 2 ||
        parts[0] !== '1' || !/^[a-zA-Z0-9]{1,16}$/.test(parts[1])) return false;
    for (var i = 2; i < parts.length; i += 2) {
      if (!/^_(?:up|ga(?:_[A-Z0-9]{4,20})?|gcl_(?:au|aw|dc|gb|gs|ag|ha)|gl)$/.test(parts[i]) ||
          !/^[a-zA-Z0-9_=-][a-zA-Z0-9_.=-]{0,255}$/.test(parts[i+1])) return false;
    }
    return true;
  }

  function googleOnlyField(key, value, url) {
    if (key === 'lang') return /^(?:de|en|it)$/.test(value);
    if (key === 'gtm_debug') return /^(?:x|[0-9]{10,13})$/.test(value);
    if (key === '_gl') return googleLinker(value);
    return samePath(url.pathname, '/enquiry-received') &&
      /^(?:submitted|local|conversion_fallback)$/.test(key) && value === '1';
  }

  function cleanCampaignEntry() {
    var url = new URL(location.href);
    if (url.search.length > 2048 || !samePath(url.pathname, publicPath) ||
        url.username || url.password || !safeFragment(url.hash)) return;

    // No Meta or Microsoft Ads pixel uses these identifiers. A click ID alone
    // is not evidence of paid traffic. Keep genuine campaign tags and Google's
    // validated linker intact, without passing Meta or Microsoft IDs to replay.
    var ignored = new Set(['fbclid', 'msclkid']);
    var utm = /^utm_(?:source|medium|campaign|id|content|term|source_platform|creative_format|marketing_tactic)$/;
    var drop = new Set();
    var repeated = false;
    var seen = new Map();
    for (var pair of url.searchParams) {
      var key = pair[0], value = pair[1];
      if (ignored.has(key)) {
        if (!/^[a-zA-Z0-9._~-]{1,512}$/.test(value)) return;
        drop.add(key);
      } else if (utm.test(key)) {
        // Drop unrecognised ordinary labels instead of forwarding free text.
        // Private-looking values and unrelated fields still fail closed.
        if (!campaignValue(key, value)) {
          if (!/^[\p{L}\d _./|–—-]{0,128}$/u.test(value) || /\d{7}/.test(value)) return;
          drop.add(key);
        }
        if (seen.has(key)) {
          if (seen.get(key) !== value) drop.add(key);
          else repeated = true;
        }
      } else if (seen.has(key) || !(campaignValue(key, value) || googleOnlyField(key, value, url))) {
        return;
      }
      seen.set(key, value);
    }
    if (!drop.size && !repeated) return;
    // Preserve the exact encoding of all retained fields and the booking hash.
    seen.clear();
    var keep = url.search.slice(1).split('&').filter(function (part) {
      var name = new URLSearchParams(part).keys().next().value;
      if (!name || drop.has(name) || seen.has(name)) return false;
      seen.set(name, true);
      return true;
    });
    url.search = keep.join('&');
    if (!googleAddress(url)) return;
    try { history.replaceState(history.state, '', url.href); }
    catch (_) { /* Eligibility below still checks the actual address. */ }
  }

  function safeQuery(url, google) {
    if (url.search.length > 2048) return false;
    var seen = new Set();
    for (var entry of url.searchParams) {
      if (seen.has(entry[0]) ||
          !(campaignValue(entry[0], entry[1]) || (google && googleOnlyField(entry[0], entry[1], url)))) return false;
      seen.add(entry[0]);
    }
    return true;
  }

  function safePackage(id) {
    return /^(?:P3_U|P6_[LU]|P12_(?:L|L500|U)|P24_(?:L200|L500|U)|WE_(?:500|800)|WD|FW|RECOMMEND|AMOUNT)$/.test(id);
  }

  function safeOccasion(name) {
    return /^(hochzeit|wedding|matrimonio|geburtstag|birthday|compleanno|passfahrt|mountain-drive|passo-alpino|firmenanlass|corporate-event|evento-aziendale|fotoshooting|photoshoot|gutschein|gift-voucher|buono-regalo)$/.test(name);
  }

  function safeFragment(hash) {
    var fragment = hash.slice(1).replace(/^(?:458|portofino)(?:\/|$)/, '');
    if (!fragment) return true;
    if (/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(fragment) && document.getElementById(fragment)) return true;
    if (fragment.startsWith('experience-')) return safeOccasion(fragment.slice(11));
    var gift = /^gift-request-([A-Z0-9_]+)$/.exec(fragment);
    if (gift) return safePackage(gift[1]);
    var booking = /^request-([A-Z0-9_]+)(?:\/pickup-([A-Z_]+))?(?:\/experience-([a-z-]+))?$/.exec(fragment);
    return Boolean(booking && safePackage(booking[1]) &&
      (!booking[2] || /^(NANIKON|ZURICH_AIRPORT|ZURICH|WINTERTHUR|ZUG|AARGAU|LUCERNE|ST_GALLEN|BERN|SOLOTHURN|BASEL|BIEL|CHUR|ALTDORF|CHUR_DAVOS|OTHER)$/.test(booking[2])) &&
      (!booking[3] || safeOccasion(booking[3])));
  }

  function safeClarityAddress(url) {
    return Boolean(publicPath && url.origin === location.origin && !url.username && !url.password &&
      samePath(url.pathname, publicPath) && !url.pathname.startsWith('/enquiry-received') &&
      safeQuery(url) && safeFragment(url.hash));
  }

  function googleAddress(url) {
    return url.origin === location.origin && !url.username && !url.password &&
      (samePath(url.pathname, publicPath) || samePath(url.pathname, '/enquiry-received')) &&
      safeQuery(url, true) && safeFragment(url.hash);
  }

  function containGoogle() {
    if (googleRetired) return;
    googleRetired = true;
    if (!googleTagLoaded) return;
    // A running Google tag reads the current document again on navigation.
    // On this unusual transition retire this document for measurement before
    // the private address commits. No normal commercial route receives this
    // extra policy. The site's own scripts, media, forms and links still work.
    var ref = document.createElement('meta');
    ref.name = 'referrer';
    ref.content = 'no-referrer';
    document.head.appendChild(ref);
    var fence = document.createElement('meta');
    fence.httpEquiv = 'Content-Security-Policy';
    fence.content = "connect-src 'self'; img-src 'self' data: blob: https://i.ytimg.com; script-src 'self' 'unsafe-inline'; " +
      "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com/maps/; worker-src 'self' blob:";
    document.head.appendChild(fence);
  }

  function safeClarityReferrer(referrer, google) {
    if (!referrer) return true;
    var url;
    try { url = new URL(referrer); } catch (_) { return false; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.hash) return false;
    if (url.pathname === '/' && !url.search) return true;
    if (url.origin !== location.origin || !safeQuery(url, google) || url.pathname.startsWith('/enquiry-received')) return false;
    // The current page and its authored internal links are known public
    // destinations. Never accept an arbitrary external path or private referrer.
    var linked = samePath(url.pathname, publicPath) || Array.from(document.links).some(function (link) {
      return link.origin === location.origin && samePath(link.pathname, url.pathname);
    });
    if (!linked && /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\/?$/.test(url.pathname)) {
      publicReferrerCandidate = url.pathname;
      if (google) checkGoogleReferrer = true; else checkClarityReferrer = true;
    }
    return linked;
  }

  function clarityMode(choice) {
    if (choice && choice.clarity) return 'full';
    if (choice && !choice.analytics && choice.pageClarity && !choice.ads) return 'page';
    return '';
  }

  function clarityPermitted() {
    return safeEntry && !clarityRetired && clarityMode(currentChoice) && safeClarityAddress(new URL(location.href));
  }

  function checkPublicReferrer() {
    // Organic articles need not be linked in both directions. Verify the
    // already-received referrer path against the actual public sitemap. Never
    // send the candidate path to a lookup service or put it in storage.
    var path = publicReferrerCandidate;
    publicReferrerCandidate = '';
    fetch('/sitemap.xml', { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (response) {
        if (!response.ok) throw new Error('Sitemap unavailable');
        return response.text();
      })
      .then(function (xml) {
        var sitemap = new DOMParser().parseFromString(xml, 'application/xml');
        var locations = sitemap.querySelectorAll('urlset > url > loc');
        var listedPublicly = Array.from(locations).some(function (node) {
          var listed = new URL(node.textContent);
          return listed.origin === location.origin && samePath(listed.pathname, path);
        });
        if (!listedPublicly) return;
        if (checkGoogleReferrer) {
          safeGoogleEntry = true;
          if (googleLoadRequested) loadGoogleTag();
        }
        if (checkClarityReferrer) {
          safeEntry = true;
          syncClarity(currentChoice);
        }
      })
      .catch(function () { /* Keep this document excluded. */ });
  }

  function stopClarity() {
    if (!clarityReleased) return;
    clarityReleased = false;
    if (typeof window.clarity === 'function') {
      // The tag can still be in flight. Clear pre-start commands as well as
      // retiring an already running SDK.
      if (window.clarity.q && !window.clarity.v) {
        window.clarity.q.length = 0;
        window.clarity.q.push(['stop']);
      }
      else window.clarity('stop');
    }
  }

  function retireClarity() {
    // Only a fresh document can start a different recording mode.
    clarityRetired = true;
    try {
      if (releasedMode === 'full') {
        window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
      }
    } catch (_) {}
    try { stopClarity(); } catch (_) {}
    clearClarityCookies();
  }

  function syncClarity(choice) {
    var mode = clarityMode(choice);
    if (clarityReleased && (mode !== releasedMode || !clarityPermitted())) {
      retireClarity();
      return;
    }
    if (production && mode !== 'full') clearClarityCookies();
    if (mode && safeDocument && !clarityRetired && publicReferrerCandidate) checkPublicReferrer();
    if (!clarityPermitted()) return;

    var first = !clarityReleased;
    if (first && (privateLinkerPresent() || !clearMicrosoftAdCookies())) {
      clarityRetired = true;
      return;
    }
    clarityReleased = true;
    releasedMode = mode;
    if (first && typeof window.clarity !== 'function') {
      // GTM remains the only vendor loader. Drop late commands on a retired page.
      var queue = function () { if (clarityReleased && !clarityRetired) queue.q.push(arguments); };
      queue.q = [];
      window.clarity = queue;
    }
    if (first) {
      window.clarity('consentv2', {
        analytics_Storage: mode === 'full' ? 'granted' : 'denied',
        ad_Storage: 'denied'
      });
      window.clarity('set', 'measurement_scope', mode === 'full' ? 'full' : 'page_only');
      window.dataLayer.push({ event: 'lo_clarity_ready' });
      document.dispatchEvent(new Event('lo:clarityready'));
    }
  }

  function clearMicrosoftAdCookies() {
    // Returning Clarity sessions can read the project's configured UET cookies
    // during SDK startup, before its consent queue is consumed.
    try {
      function names() {
        return document.cookie.split(";").map(function (entry) {
          return entry.split("=")[0].trim();
        }).filter(function (name) { return /^_(uetvid|uetmsclkid)$/i.test(name); });
      }
      var found = new Set(names());
      if (!found.size) return true;
      var paths = new Set(["/", location.pathname]);
      // A cookie visible here may belong to any matching ancestor path.
      for (var i = 1; i < location.pathname.length; i++) {
        if (location.pathname[i] === "/") {
          paths.add(location.pathname.slice(0, i));
          paths.add(location.pathname.slice(0, i + 1));
        }
      }
      found.forEach(function (name) {
        paths.forEach(function (path) {
          // Cookie paths are header fields; only serialize safe literals.
          if (/[;\x00-\x1f\x7f]/.test(path)) return;
          var expiry = name + "=; Max-Age=0; Path=" + path + "; Secure; SameSite=Lax";
          document.cookie = expiry;
          document.cookie = expiry + "; Domain=" + location.hostname;
        });
      });
      return names().length === 0;
    } catch (_) {
      return false;
    }
  }

  function clearClarityCookies() {
    try { window.sessionStorage.removeItem("_cltk"); } catch (_) {}
    try {
      if (!/(?:^|;\s*)_(?:clck|clsk)=/.test(document.cookie)) return;
      ["_clck", "_clsk"].forEach(function (name) {
        ["", "; Domain=" + window.location.hostname].forEach(function (domain) {
          document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax" + domain;
        });
      });
    } catch (_) { /* Cookie restrictions must not interrupt consent changes. */ }
  }

  function refreshConsent(notification) {
    var stored = newerChoice(readChoice(), notification || null);
    if (stored && currentChoice) stored = newerChoice(stored, currentChoice);
    if (stored) writeStorage("sessionStorage", JSON.stringify(stored));
    if (samePermissions(stored, currentChoice)) {
      currentChoice = stored;
      return;
    }
    currentChoice = stored;
    if (interfaceReady) {
      if (stored) closeBanner();
      else {
        document.documentElement.classList.remove("loConsentKnown");
        if (modal.hidden) openBanner();
      }
      if (!modal.hidden) populatePreferences();
    }
    if (updateConsent(stored)) syncClarity(stored);
  }

  function scheduleGoogleTag() {
    var timer;
    var idle;
    var done = false;
    var events = ["pointerdown", "keydown", "touchstart", "scroll"];
    function start() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (idle !== undefined && window.cancelIdleCallback) window.cancelIdleCallback(idle);
      window.removeEventListener("load", afterLoad);
      events.forEach(function (name) { window.removeEventListener(name, start, true); });
      loadGoogleTag();
    }
    function afterLoad() {
      if (done) return;
      if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 1000 });
      else setTimeout(start, 0);
    }
    events.forEach(function (name) { window.addEventListener(name, start, { capture: true, passive: true }); });
    // A bounded wait keeps tracking from depending on interaction or slow media.
    timer = setTimeout(start, 2500);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
  }


  function loadGoogleTag() {
    googleLoadRequested = true;
    if (!safeGoogleEntry || googleRetired || !googleAddress(new URL(location.href)) || googleTagLoaded) return;

    googleTagLoaded = true;
    window.__gtagLoaded = true;

    var tag = document.createElement("script");
    tag.async = true;
    tag.fetchPriority = "low";
    tag.setAttribute("fetchpriority", "low");
    tag.id = "loGoogleTag";
    tag.src = "https://www.googletagmanager.com/gtm.js?id=GTM-KRF75RLX";
    document.head.appendChild(tag);
  }

  function clearGoogleCookies(category) {
    var patterns = category === "ads"
      ? [/^_gac_/, /^_gcl_/]
      : [/^_ga(?:_|$)/, /^_gid$/, /^_gat(?:_|$)/];
    var hostname = window.location.hostname;
    var domains = [""];

    if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
      domains.push(hostname, "." + hostname);
      var parts = hostname.split(".");
      if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    }

    document.cookie.split(";").forEach(function (entry) {
      var name = entry.split("=")[0].trim();
      if (!patterns.some(function (pattern) { return pattern.test(name); })) return;

      domains.forEach(function (domain) {
        var domainPart = domain ? "; domain=" + domain : "";
        document.cookie = name + "=; Max-Age=0; path=/; SameSite=Lax" + domainPart;
      });
    });
  }

  function clearDeclinedGoogleCookies(choice) {
    if (!choice) return;
    try {
      if (!choice.analytics) clearGoogleCookies("analytics");
      if (!choice.ads) clearGoogleCookies("ads");
    } catch (_) { /* The consent selection applies even if cookies are inaccessible. */ }
  }

  function applyChoice(analytics, ads, mode) {
    var previous = newerChoice(currentChoice, readChoice());
    var now = Date.now();
    var timestamp = previous ? Math.max(now, Date.parse(previous.timestamp) + 1) : now;
    var choice = {
      version: CONSENT_VERSION,
      necessary: true,
      clarity: mode === "full",
      pageClarity: mode === "page" && !analytics && !ads,
      analytics: Boolean(analytics),
      ads: Boolean(ads),
      timestamp: new Date(Math.min(timestamp, now + 5 * 60 * 1000)).toISOString()
    };

    currentChoice = choice;
    closeBanner();
    closePreferences();
    saveChoice(choice);
    var continuing = updateConsent(choice);
    if (delayedGoogle) loadGoogleTag();

    try {
      window.dispatchEvent(new CustomEvent("lo:consentchange", { detail: copyChoice(choice) }));
    } catch (error) {
      // CustomEvent is not essential to consent handling.
    }
    if (continuing) syncClarity(choice);
  }

  var COPY = {
    de: {
      bannerLabel: "Datenschutz",
      title: "Mit deiner Zustimmung nutzen wir Statistiken und Sitzungsaufzeichnungen, um unsere Website zu verbessern. Ausserdem messen wir die Wirksamkeit unserer Google-Anzeigen.",
      reassurance: "Deine Formulareingaben bleiben in allen Sitzungsaufzeichnungen verborgen.",
      more: "Details",
      infoLabel: "Details zur Datennutzung",
      gaInfo: "zeigt uns, welche Seiten besucht werden.",
      clarityInfo: "erstellt Heatmaps und maskierte Aufzeichnungen. Du kannst die Analyse auf einzelne Seiten begrenzen.",
      adsInfo: "misst, wie erfolgreich unsere Anzeigen sind und ob sie zu Anfragen führen.",
      signals: "Auch wenn du ablehnst, kann Google begrenzte Messsignale ohne Cookies erhalten.",
      accept: "Alle akzeptieren",
      reject: "Alle ablehnen",
      deselect: "Alle abwählen",
      settings: "Einstellungen",
      privacy: "Datenschutzerklärung",
      manage: "Datenschutzeinstellungen",
      necessary: "Erforderlich",
      necessaryBody: "Speichert deine Auswahl.",
      alwaysOn: "Immer aktiv",
      gaBody: "Besuche mit Analyse-Cookies auswerten.",
      clarityBody: "Heatmaps und maskierte Aufzeichnungen.",
      off: "Aus",
      page: "Nur einzelne Seiten · ohne Analyse-Cookies",
      full: "Seitenübergreifend · mit Analyse-Cookies",
      ads: "Google Ads",
      adsBody: "Die Wirksamkeit unserer Google-Anzeigen messen.",
      providers: "Anbieter und Datenverarbeitung",
      providerBody: "Google Analytics und Google Ads können auch bei abgelehnten Cookies begrenzte Messsignale erhalten. Microsoft Clarity zeichnet nur mit deiner Erlaubnis auf.",
      footerInfo: "Deine Auswahl kannst du über die Datenschutzeinstellungen in der Fusszeile ändern.",
      clash: "Für die Analyse einzelner Seiten müssen Google Analytics und die Google-Ads-Messung ausgeschaltet sein. Bitte passe deine Auswahl an.",
      rejected: "Alle optionalen Dienste sind abgewählt. Bitte bestätige deine Auswahl.",
      save: "Auswahl bestätigen",
      close: "Schliessen"
    },
    en: {
      bannerLabel: "Privacy",
      title: "With your permission, we use analytics and session recordings to improve our website. We also measure the performance of our Google Ads campaigns.",
      reassurance: "Anything you enter in our forms is hidden in all session recordings.",
      more: "Details",
      infoLabel: "How we use your data",
      gaInfo: "shows us which pages people visit.",
      clarityInfo: "creates heatmaps and masked recordings. You can limit recordings to individual pages.",
      adsInfo: "measures how our ads perform and whether they lead to enquiries.",
      signals: "Even if you decline, Google may receive limited measurement signals without cookies.",
      accept: "Accept all",
      reject: "Reject all",
      deselect: "Deselect all",
      settings: "Settings",
      privacy: "Privacy policy",
      manage: "Privacy settings",
      necessary: "Essential",
      necessaryBody: "Saves your preferences.",
      alwaysOn: "Always active",
      gaBody: "Measure visits using analytics cookies.",
      clarityBody: "Heatmaps and masked recordings.",
      off: "Off",
      page: "Individual pages only · without analytics cookies",
      full: "Across pages · with analytics cookies",
      ads: "Google Ads",
      adsBody: "Measure the performance of our Google Ads campaigns.",
      providers: "Providers and data processing",
      providerBody: "Google Analytics and Google Ads may receive limited measurement signals even if you decline cookies. Microsoft Clarity only records with your permission.",
      footerInfo: "You can change your choices in the privacy settings in the footer.",
      clash: "To record individual pages only, Google Analytics and Google Ads measurement must both be off. Please adjust your selection.",
      rejected: "All optional services are switched off. Confirm to save your selection.",
      save: "Confirm selection",
      close: "Close"
    },
    it: {
      bannerLabel: "Privacy",
      title: "Con il tuo consenso utilizziamo statistiche e registrazioni delle sessioni per migliorare il nostro sito. Misuriamo anche l’efficacia delle nostre campagne Google Ads.",
      reassurance: "I dati che inserisci nei nostri moduli sono oscurati in tutte le registrazioni delle sessioni.",
      more: "Dettagli",
      infoLabel: "Dettagli sull’uso dei dati",
      gaInfo: "ci mostra quali pagine vengono visitate.",
      clarityInfo: "crea mappe di calore e registrazioni mascherate. Puoi limitare le registrazioni alle singole pagine.",
      adsInfo: "misura l’efficacia dei nostri annunci e se generano richieste.",
      signals: "Anche se rifiuti, Google può ricevere segnali di misurazione limitati senza cookie.",
      accept: "Accetta tutto",
      reject: "Rifiuta tutto",
      deselect: "Deseleziona tutto",
      settings: "Impostazioni",
      privacy: "Informativa sulla privacy",
      manage: "Impostazioni privacy",
      necessary: "Necessari",
      necessaryBody: "Memorizzano le tue preferenze.",
      alwaysOn: "Sempre attivi",
      gaBody: "Misura le visite con i cookie di analisi.",
      clarityBody: "Mappe di calore e registrazioni mascherate.",
      off: "Disattivato",
      page: "Solo singole pagine · senza cookie di analisi",
      full: "Su più pagine · con cookie di analisi",
      ads: "Google Ads",
      adsBody: "Misurare l’efficacia delle nostre campagne Google Ads.",
      providers: "Fornitori e trattamento dei dati",
      providerBody: "Google Analytics e Google Ads possono ricevere segnali di misurazione limitati anche se rifiuti i cookie. Microsoft Clarity registra solo con il tuo consenso.",
      footerInfo: "Puoi modificare le tue scelte nelle impostazioni privacy in fondo alla pagina.",
      clash: "Per registrare solo le singole pagine, Google Analytics e la misurazione con Google Ads devono essere disattivati. Modifica la tua scelta.",
      rejected: "Tutti i servizi facoltativi sono disattivati. Conferma per salvare la tua scelta.",
      save: "Conferma la scelta",
      close: "Chiudi"
    }
  };

  var interfaceReady = false;
  var banner;
  var modal;
  var analyticsToggle;
  var claritySelect;
  var adsToggle;
  var previousFocus;
  var modalBackground = [];
  var language;
  var text;

  function detectLanguage() {
    var queryLanguage = "";
    try {
      queryLanguage = new URLSearchParams(window.location.search).get("lang") || "";
    } catch (error) {
      queryLanguage = "";
    }

    var candidate = queryLanguage.toLowerCase().slice(0, 2);
    if (COPY[candidate]) return candidate;
    if (/^\/it(?:\/|$)/i.test(window.location.pathname)) return "it";
    if (/^\/en(?:\/|$)/i.test(window.location.pathname)) return "en";

    candidate = (document.documentElement.lang || "de").toLowerCase().slice(0, 2);
    return COPY[candidate] ? candidate : "de";
  }

  function privacyUrl() {
    if (language === "en") return "/privacy-policy";
    if (language === "it") return "/informativa-privacy";
    return "/datenschutz";
  }

  function initInterface() {
    if (interfaceReady || !document.body) return;
    interfaceReady = true;
    language = detectLanguage();
    text = COPY[language];

    if (!currentChoice) document.documentElement.classList.remove("loConsentKnown");
    renderBanner();
    renderPreferences();
    renderManageButton();

    if (!currentChoice &&
        window.__LO_CONSENT_PENDING__ !== "page" &&
        window.__LO_CONSENT_PENDING__ !== "accept" &&
        window.__LO_CONSENT_PENDING__ !== "reject") {
      openBanner();
    }
  }

  function privacyLink() {
    return '<a class="loConsentPrivacyLink" href="' + privacyUrl() + '" target="_blank" rel="noopener">' + text.privacy + '</a>';
  }

  function bannerContents() {
    return '<div class="loConsentBanner__inner"><div class="loConsentBanner__copy">' +
      '<div class="loConsentNotice"><div class="loConsentMessage"><p id="loConsentTitle">' + text.title + '</p>' +
        '<p class="loConsentReassurance">' + text.reassurance + '</p></div>' +
      '<button type="button" id="loConsentMore" aria-expanded="false" aria-controls="loConsentInfo">' +
        text.more + ' <span class="loConsentChevron" aria-hidden="true"></span></button></div>' +
      '<div id="loConsentInfo" role="region" aria-label="' + text.infoLabel + '" tabindex="0" hidden>' +
        '<p><strong>Google Analytics</strong> ' + text.gaInfo + '</p>' +
        '<p><strong>Microsoft Clarity</strong> ' + text.clarityInfo + '</p>' +
        '<p><strong>Google Ads</strong> ' + text.adsInfo + '</p>' +
        '<p class="loConsentFoot">' + text.signals + ' ' + privacyLink() + '</p></div></div>' +
      '<div class="loConsentBanner__actions">' +
        '<button type="button" class="loConsentTextButton" data-lo-consent="settings" aria-haspopup="dialog" aria-controls="loConsentModal">' + text.settings + '</button>' +
        '<button type="button" class="loConsentButton" data-lo-consent="reject">' + text.reject + '</button>' +
        '<button type="button" class="loConsentButton loConsentButton--primary" data-lo-consent="accept">' + text.accept + '</button></div></div>';
  }

  function renderBanner() {
    banner = document.getElementById("loConsentBanner");
    if (!banner) {
      banner = document.createElement("section");
      banner.className = "loConsentBanner";
      banner.id = "loConsentBanner";
      banner.hidden = true;
      document.body.appendChild(banner);
    }
    if (banner.lang !== language || !banner.querySelector(".loConsentReassurance")) {
      banner.lang = language;
      banner.setAttribute("aria-label", text.bannerLabel);
      banner.removeAttribute("aria-labelledby");
      banner.removeAttribute("aria-modal");
      banner.setAttribute("role", "region");
      banner.innerHTML = bannerContents();
    }
    if (currentChoice) closeBanner();

    var details = banner.querySelector("#loConsentMore");
    var info = banner.querySelector("#loConsentInfo");
    details.addEventListener("click", function () {
      info.hidden = !info.hidden;
      details.setAttribute("aria-expanded", String(!info.hidden));
      if (!info.hidden) info.scrollTop = 0;
    });
    banner.querySelector('[data-lo-consent="accept"]').addEventListener("click", function () {
      applyChoice(true, true, "full");
    });
    banner.querySelector('[data-lo-consent="reject"]').addEventListener("click", function () {
      applyChoice(false, false);
    });
    banner.querySelector('[data-lo-consent="settings"]').addEventListener("click", function (event) {
      openPreferences(event.currentTarget);
    });
  }

  function toggleRow(id, label, description) {
    return '<label class="loConsentCategory loConsentCategory--selectable" for="' + id + '">' +
      '<span><strong class="loConsentLabel" id="' + id + '-label">' + label + '</strong>' +
        '<span class="loConsentDescription" id="' + id + '-detail">' + description + '</span></span>' +
      '<span class="loConsentSwitch"><input id="' + id + '" type="checkbox" aria-labelledby="' + id + '-label" aria-describedby="' + id + '-detail">' +
        '<span aria-hidden="true"></span></span></label>';
  }

  function renderPreferences() {
    modal = document.createElement("div");
    modal.className = "loConsentModal";
    modal.id = "loConsentModal";
    modal.lang = language;
    modal.hidden = true;
    modal.innerHTML =
      '<div class="loConsentModal__backdrop" data-lo-modal-close></div>' +
      '<section class="loConsentPanel" role="dialog" aria-modal="true" aria-labelledby="loConsentPreferencesTitle">' +
        '<div class="loConsentPanel__header"><h2 id="loConsentPreferencesTitle">' + text.manage + '</h2>' +
          '<button class="loConsentClose" data-lo-modal-close type="button" aria-label="' + text.close + '">×</button></div>' +
        '<div class="loConsentPanel__body">' +
          '<div class="loConsentCategory"><div><strong class="loConsentLabel">' + text.necessary + '</strong>' +
          '<span class="loConsentDescription">' + text.necessaryBody + '</span></div><span class="loConsentAlwaysOn">' + text.alwaysOn + '</span></div>' +
          toggleRow("loConsentGoogle", "Google Analytics", text.gaBody) +
          '<div class="loConsentCategory loConsentCategory--mode"><label for="loConsentClarity">' +
            '<strong class="loConsentLabel" id="loConsentClarityLabel">Microsoft Clarity</strong>' +
            '<span class="loConsentDescription" id="loConsentClarityDetail">' + text.clarityBody + '</span></label>' +
            '<select id="loConsentClarity" aria-labelledby="loConsentClarityLabel" aria-describedby="loConsentClarityDetail">' +
            '<option value="off">' + text.off + '</option><option value="page">' + text.page + '</option><option value="full">' + text.full + '</option></select></div>' +
          toggleRow("loConsentAds", text.ads, text.adsBody) +
          '<details class="loConsentProvider"><summary>' + text.providers + '</summary><p>' + text.providerBody + '</p>' +
            '<p>' + text.footerInfo + ' ' + privacyLink() + '</p></details>' +
          '<p class="loConsentStatus" role="status" aria-live="polite" hidden></p></div>' +
        '<div class="loConsentPanel__actions">' +
          '<button type="button" class="loConsentButton" data-lo-preferences="reject">' + text.deselect + '</button>' +
          '<button type="button" class="loConsentButton loConsentButton--primary" data-lo-preferences="save">' + text.save + '</button></div></section>';
    document.body.appendChild(modal);
    analyticsToggle = modal.querySelector("#loConsentGoogle");
    claritySelect = modal.querySelector("#loConsentClarity");
    adsToggle = modal.querySelector("#loConsentAds");
    modal.querySelectorAll("[data-lo-modal-close]").forEach(function (element) {
      element.addEventListener("click", closePreferences);
    });
    modal.querySelector('[data-lo-preferences="save"]').addEventListener("click", function () {
      if (validatePreferences()) applyChoice(analyticsToggle.checked, adsToggle.checked, claritySelect.value);
    });
    modal.querySelector('[data-lo-preferences="reject"]').addEventListener("click", function () {
      analyticsToggle.checked = adsToggle.checked = false;
      claritySelect.value = "off";
      validatePreferences(text.rejected);
    });
    modal.addEventListener("change", function () { validatePreferences(); });
    modal.addEventListener("keydown", handleModalKeys);
  }

  function renderManageButton() {
    var button = document.createElement("button");
    button.className = "loConsentManage";
    button.type = "button";
    button.textContent = text.manage;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "loConsentModal");
    button.addEventListener("click", function () { openPreferences(button); });

    var footerHost = document.querySelector("footer .footerRight") ||
      document.querySelector("footer .footerInner") ||
      document.querySelector("footer");

    if (footerHost) {
      footerHost.appendChild(button);
    } else {
      button.classList.add("loConsentManage--floating");
      document.body.appendChild(button);
    }
  }

  function openBanner() {
    if (!banner) return;
    document.documentElement.classList.add("loConsentBannerOpen");
    banner.hidden = false;
    window.requestAnimationFrame(function () {
      if (!banner.hidden) banner.classList.add("is-visible");
    });
  }

  function closeBanner() {
    if (!banner || banner.hidden) return;
    banner.classList.remove("is-visible");
    banner.hidden = true;
    document.documentElement.classList.remove("loConsentBannerOpen");
  }

  function populatePreferences() {
    analyticsToggle.checked = Boolean(currentChoice && currentChoice.analytics);
    adsToggle.checked = Boolean(currentChoice && currentChoice.ads);
    claritySelect.value = clarityMode(currentChoice) || "off";
    validatePreferences();
  }

  function validatePreferences(message) {
    // Clarity also consumes Google's live storage signals. A Google grant
    // could otherwise turn a page-only recording into a linked observation.
    var conflict = claritySelect.value === "page" && (analyticsToggle.checked || adsToggle.checked);
    var status = modal.querySelector(".loConsentStatus");
    status.textContent = conflict ? text.clash : (message || "");
    status.hidden = !status.textContent;
    modal.querySelector('[data-lo-preferences="save"]').disabled = conflict;
    return !conflict;
  }

  function openPreferences(opener) {
    if (!interfaceReady) {
      initInterface();
      if (!interfaceReady) return;
    }
    if (!modal.hidden) return;
    previousFocus = opener instanceof HTMLElement ? opener : document.activeElement;
    if (!currentChoice && (previousFocus === document.body || !previousFocus)) {
      previousFocus = banner.querySelector('[data-lo-consent="settings"]');
    }
    closeBanner();
    populatePreferences();
    modal.querySelector(".loConsentProvider").open = false;
    modal.hidden = false;
    modal.removeAttribute("aria-hidden");
    modal.classList.add("is-visible");
    document.documentElement.classList.add("loConsentModalOpen");
    modal.querySelector(".loConsentPanel__body").scrollTop = 0;
    modal.querySelector(".loConsentClose").focus({ preventScroll: true });
    modalBackground = Array.from(document.body.children).filter(function (node) {
      return node instanceof HTMLElement && node !== modal && !node.inert;
    });
    modalBackground.forEach(function (node) { node.inert = true; });
  }

  function closePreferences() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("loConsentModalOpen");
    modalBackground.forEach(function (node) { node.inert = false; });
    modalBackground = [];
    if (!currentChoice) openBanner();
    if (previousFocus && previousFocus.isConnected && previousFocus.getClientRects().length) {
      previousFocus.focus({ preventScroll: true });
    }
    previousFocus = null;
  }

  function handleModalKeys(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePreferences();
      return;
    }
    if (event.key !== "Tab") return;
    var items = Array.from(modal.querySelectorAll('button:enabled, input:enabled, select:enabled, summary, a[href]')).filter(function (el) {
      return el.getClientRects().length && (!el.closest("details:not([open])") || el.tagName === "SUMMARY");
    });
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // Start only after all configuration, copy and interface state above has
  // been initialized. Deferred scripts can run while readyState is already
  // "interactive", so starting near the top of the file is unsafe.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startInterface, { once: true });
  } else {
    startInterface();
  }
})();
