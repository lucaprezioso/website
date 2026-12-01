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
  var currentChoice = readChoice();
  // Page URLs, referrers and clicked links can appear in a Clarity recording.
  // Changing Clarity eligibility must never rewrite Google's landing URL.
  var production = location.origin === 'https://luxuryobsession.ch';
  var clarityReleased = false;
  var clarityRetired = false;
  var lastClarityAds = null;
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
  // their campaign destinations. The current URL and Google linker stay intact.
  var paidPage = /^(?:\/(?:en|it))?\/ads\//.test(location.pathname);
  if (production && (location.search || paidPage)) {
    var referrerPolicy = document.createElement('meta');
    referrerPolicy.name = 'referrer';
    referrerPolicy.content = 'strict-origin';
    document.head.appendChild(referrerPolicy);
  }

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
    // The original form, POST, confirmation URL and enhanced conversions remain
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
  if (trackingEnabled) window.gtag("set", "url_passthrough", true);
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  // Keep measurement disabled on legal and error pages, including on reload.
  if (trackingEnabled) window.dataLayer.push({ event: "lo_measurement_ready" });
  var delayedGoogle = script && script.hasAttribute("data-lo-defer-gtm");
  if (delayedGoogle) scheduleGoogleTag(); else loadGoogleTag();

  syncClarity(currentChoice);
  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY || e.key === null) refreshConsent();
  });
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) refreshConsent();
  });

  window.loadAnalytics = function () {
    loadGoogleTag();
  };

  window.__LO_CONSENT__ = {
    googleAllowed: function () { return Boolean(safeGoogleEntry && !googleRetired && googleAddress(new URL(location.href))); },
    clarityAllowed: function () { return Boolean(clarityReleased && clarityPermitted()); },
    getChoice: function () {
      return currentChoice ? copyChoice(currentChoice) : null;
    },
    acceptAll: function () {
      initInterface();
      applyChoice(true, true);
    },
    allowPageAnalytics: function () {
      initInterface();
      applyChoice(false, false, true);
    },
    rejectAll: function () {
      initInterface();
      applyChoice(false, false);
    },
    openSettings: function () {
      initInterface();
      openPreferences();
    }
  };

  function startInterface() {
    initInterface();

    var pendingAction = window.__LO_CONSENT_PENDING__;
    window.__LO_CONSENT_PENDING__ = "";

    if (pendingAction === "page") applyChoice(false, false, true);
    if (pendingAction === "accept") applyChoice(true, true);
    if (pendingAction === "reject") applyChoice(false, false);
    if (pendingAction === "settings") openPreferences();
  }

  function copyChoice(choice) {
    return {
      version: choice.version,
      necessary: true,
      clarity: choice.clarity === true,
      pageClarity: choice.pageClarity === true && choice.analytics === false,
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

  function readChoice(mirror) {
    var rawValues = [];
    try {
      rawValues.push(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {}
    try {
      rawValues.push(readConsentCookie());
    } catch (error) {}
    try {
      rawValues.push(window.sessionStorage.getItem(STORAGE_KEY));
    } catch (error) {}

    for (var i = 0; i < rawValues.length; i += 1) {
      var choice = parseChoice(rawValues[i]);
      if (choice) {
        if (mirror !== false) saveChoice(choice);
        return choice;
      }
    }

    if (rawValues.some(function (raw) { return Boolean(raw); })) clearStoredChoice();
    return null;
  }

  function saveChoice(choice) {
    var raw = JSON.stringify(choice);
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch (error) {}
    try {
      window.sessionStorage.setItem(STORAGE_KEY, raw);
    } catch (error) {}
    try {
      writeConsentCookie(raw);
    } catch (error) {
      // The choice still applies to the current page when storage is unavailable.
    }
  }

  function consentValues(choice) {
    var analytics = Boolean(choice && choice.analytics);
    var ads = Boolean(choice && choice.ads);

    return {
      analytics_storage: analytics ? "granted" : "denied",
      ad_storage: ads ? "granted" : "denied",
      ad_user_data: ads ? "granted" : "denied",
      ad_personalization: ads ? "granted" : "denied"
    };
  }

  function setDefaultConsent(choice) {
    var values = consentValues(choice);
    values.functionality_storage = "granted";
    values.security_storage = "granted";
    values.wait_for_update = choice ? 0 : 500;
    window.gtag("consent", "default", values);
    // Keep ad-click information in cookieless measurement requests. Storage and
    // personalization remain governed by the user's explicit consent choice.
    window.gtag("set", "ads_data_redaction", false);
  }

  function updateConsent(choice) {
    // Microsoft's SDK also reads Google's live ad_storage. Retire page-only
    // observation before the new Google grant becomes visible to the old SDK.
    // The new document applies the saved Google choice as its initial default.
    if (clarityReleased && releasedMode !== clarityMode(choice)) {
      syncClarity(choice);
      return false;
    }
    window.gtag("consent", "update", consentValues(choice));
    return true;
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
    return samePath(url.pathname, '/submitted_form') &&
      /^(?:submitted|local|conversion_fallback)$/.test(key) && value === '1';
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
      samePath(url.pathname, publicPath) && !url.pathname.startsWith('/submitted_form') &&
      safeQuery(url) && safeFragment(url.hash));
  }

  function googleAddress(url) {
    return url.origin === location.origin && !url.username && !url.password &&
      (samePath(url.pathname, publicPath) || samePath(url.pathname, '/submitted_form')) &&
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
    if (url.origin !== location.origin || !safeQuery(url, google) || url.pathname.startsWith('/submitted_form')) return false;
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
    if (choice && choice.analytics && choice.clarity) return 'full';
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

  function syncClarity(choice) {
    var mode = clarityMode(choice);
    if (clarityReleased && (mode !== releasedMode || !clarityPermitted())) {
      // Never upgrade an existing page-only identity, or carry a previous
      // linked session into the limited mode. Resume in a fresh document.
      clarityRetired = true;
      try {
        if (releasedMode === 'full') {
          window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
        }
        stopClarity();
      } finally {
        try { clearClarityCookies(); } finally { window.location.reload(); }
      }
      return;
    }
    if (production && mode !== 'full') clearClarityCookies();
    if (mode && safeDocument && !clarityRetired && publicReferrerCandidate) checkPublicReferrer();
    if (!clarityPermitted()) return;

    var first = !clarityReleased;
    if (first && privateLinkerPresent()) {
      clarityRetired = true;
      return;
    }
    var microsoftAds = mode === 'full' && choice.ads;
    clarityReleased = true;
    releasedMode = mode;
    if (first && typeof window.clarity !== 'function') {
      // GTM remains the only vendor loader. Drop late commands on a retired page.
      var queue = function () { if (clarityReleased && !clarityRetired) queue.q.push(arguments); };
      queue.q = [];
      window.clarity = queue;
    }
    if (first || lastClarityAds !== microsoftAds) {
      window.clarity('consentv2', {
        analytics_Storage: mode === 'full' ? 'granted' : 'denied',
        ad_Storage: microsoftAds ? 'granted' : 'denied'
      });
      lastClarityAds = microsoftAds;
    }
    if (first) {
      window.clarity('set', 'measurement_scope', mode === 'full' ? 'full' : 'page_only');
      window.dataLayer.push({ event: 'lo_clarity_ready' });
      document.dispatchEvent(new Event('lo:clarityready'));
    }
  }

  function clearClarityCookies() {
    try { window.sessionStorage.removeItem("_cltk"); } catch (_) {}
    if (!/(?:^|;\s*)_(?:clck|clsk)=/.test(document.cookie)) return;
    ["_clck", "_clsk"].forEach(function (name) {
      ["", "; Domain=" + window.location.hostname].forEach(function (domain) {
        document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax" + domain;
      });
    });
  }

  function refreshConsent() {
    var stored = readChoice(false);
    currentChoice = stored;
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

  function applyChoice(analytics, ads, pageClarity, keepLegacyAnalytics) {
    var choice = {
      version: CONSENT_VERSION,
      necessary: true,
      clarity: Boolean(analytics),
      pageClarity: !analytics && pageClarity === true,
      analytics: Boolean(analytics || (keepLegacyAnalytics && currentChoice && currentChoice.analytics && !currentChoice.clarity)),
      ads: Boolean(ads),
      timestamp: new Date().toISOString()
    };

    currentChoice = choice;
    closeBanner();
    closePreferences();
    saveChoice(choice);
    var continuing = updateConsent(choice);
    if (delayedGoogle) loadGoogleTag();

    clearDeclinedGoogleCookies(choice);

    try {
      window.dispatchEvent(new CustomEvent("lo:consentchange", { detail: copyChoice(choice) }));
    } catch (error) {
      // CustomEvent is not essential to consent handling.
    }
    if (continuing) syncClarity(choice);
  }

  var COPY = {
    de: {
      bannerLabel: "Cookie-Einwilligung",
      title: "Deine Privatsphäre, deine Wahl",
      intro: "«Nur einzelne Seiten» erlaubt Microsoft Clarity Heatmaps und maskierte Aufzeichnungen pro Seite ohne Analyse-Cookies. «Alle akzeptieren» erlaubt zusätzlich Google Analytics, seitenübergreifende Analysen und Werbung. Google erhält auch ohne Zustimmung begrenzte Messdaten ohne Cookies.",
      detail: "Details in den Einstellungen und in unserer",
      accept: "Alle akzeptieren",
      reject: "Alle ablehnen",
      legacyTitle: "Bisherige Auswahl beibehalten",
      legacyBody: "Nur Google Analytics. Microsoft Clarity bleibt ausgeschaltet.",
      pageAction: "Nur einzelne Seiten",
      settings: "Einstellungen",
      privacy: "Datenschutzerklärung",
      manage: "Cookie-Einstellungen",
      preferencesTitle: "Cookie-Einstellungen",
      preferencesIntro: "Wähle, welche optionalen Technologien verwendet werden dürfen.",
      necessaryTitle: "Notwendig",
      necessaryBody: "Speichert deine Sprache und deine Cookie-Auswahl für bis zu 180 Tage. Diese Funktionen sind für den sicheren Betrieb erforderlich.",
      alwaysOn: "Immer aktiv",
      analyticsTitle: "Analyse",
      analyticsBody: "Erlaubt Google Analytics und Microsoft Clarity mit Analyse-Cookies. Damit können wir Besuche über mehrere Seiten, Klicks und maskierte Aufzeichnungen auswerten.",
      offTitle: "Aus",
      offBody: "Keine Heatmaps oder Aufzeichnungen. Google erhält begrenzte Messdaten ohne Analyse-Cookies.",
      pageTitle: "Einzelne Seiten",
      pageBody: "Microsoft Clarity erstellt Heatmaps und maskierte Aufzeichnungen einzelner Seiten. Clarity setzt dafür keine Analyse-Cookies und gleicht keine Werbekennungen ab. Wenn du Werbung erlaubst, bleiben diese Aufzeichnungen ausgeschaltet.",
      fullTitle: "Seitenübergreifende Analyse",
      adsTitle: "Werbung",
      adsBody: "Erlaubt Werbe-Cookies, vollständige Conversion- und Zielgruppenmessung sowie – abhängig von den Google-Ads-Einstellungen – personalisierte Werbung.",
      save: "Auswahl speichern",
      close: "Einstellungen schliessen"
    },
    en: {
      bannerLabel: "Cookie consent",
      title: "Your privacy, your choice",
      intro: "Page-only analytics allows Microsoft Clarity heatmaps and masked recordings of individual pages without analytics cookies. Accept all also allows Google Analytics, analysis across pages and advertising. Google receives limited cookieless measurements even without consent.",
      detail: "Details in Preferences and our",
      accept: "Accept all",
      reject: "Reject all",
      legacyTitle: "Keep my previous choice",
      legacyBody: "Google Analytics only. Microsoft Clarity stays off.",
      pageAction: "Page-only analytics",
      settings: "Preferences",
      privacy: "Privacy policy",
      manage: "Cookie settings",
      preferencesTitle: "Cookie settings",
      preferencesIntro: "Choose which optional technologies may be used.",
      necessaryTitle: "Essential",
      necessaryBody: "Stores your language and cookie choice for up to 180 days. These functions are required for secure website operation.",
      alwaysOn: "Always active",
      analyticsTitle: "Analytics",
      analyticsBody: "Allows Google Analytics and Microsoft Clarity to use analytics cookies. We can follow visits across pages and review clicks and masked recordings.",
      offTitle: "Off",
      offBody: "No heatmaps or recordings. Google receives limited measurements without analytics cookies.",
      pageTitle: "Individual pages",
      pageBody: "Microsoft Clarity creates heatmaps and masked recordings of individual pages, without analytics cookies or advertising ID matching. If you enable advertising, single-page recording stays off.",
      fullTitle: "Across pages",
      adsTitle: "Advertising",
      adsBody: "Allows advertising cookies, full conversion and audience measurement and, depending on Google Ads settings, personalized advertising.",
      save: "Save selection",
      close: "Close settings"
    },
    it: {
      bannerLabel: "Consenso ai cookie",
      title: "La tua privacy, la tua scelta",
      intro: "«Solo singole pagine» consente a Microsoft Clarity di creare mappe di calore e registrazioni mascherate di ogni pagina senza cookie di analisi. «Accetta tutto» consente anche Google Analytics, l’analisi tra più pagine e la pubblicità. Google riceve dati di misurazione limitati senza cookie anche senza consenso.",
      detail: "Dettagli nelle Preferenze e nella nostra",
      accept: "Accetta tutto",
      reject: "Rifiuta tutto",
      legacyTitle: "Mantieni la scelta precedente",
      legacyBody: "Solo Google Analytics. Microsoft Clarity resta disattivato.",
      pageAction: "Solo singole pagine",
      settings: "Preferenze",
      privacy: "Informativa privacy",
      manage: "Impostazioni cookie",
      preferencesTitle: "Impostazioni cookie",
      preferencesIntro: "Scegli quali tecnologie opzionali possono essere utilizzate.",
      necessaryTitle: "Necessari",
      necessaryBody: "Memorizzano la lingua e la scelta sui cookie fino a 180 giorni. Queste funzioni sono necessarie per il funzionamento sicuro del sito.",
      alwaysOn: "Sempre attivi",
      analyticsTitle: "Analisi",
      analyticsBody: "Consente a Google Analytics e Microsoft Clarity di usare cookie di analisi. Possiamo seguire una visita tra più pagine ed esaminare clic e registrazioni mascherate.",
      offTitle: "Disattivata",
      offBody: "Nessuna mappa di calore o registrazione. Google riceve dati di misurazione limitati senza cookie di analisi.",
      pageTitle: "Singole pagine",
      pageBody: "Microsoft Clarity crea mappe di calore e registrazioni mascherate delle singole pagine, senza cookie di analisi né associazione di identificatori pubblicitari. Se consenti la pubblicità, la registrazione delle singole pagine resta disattivata.",
      fullTitle: "Percorso tra le pagine",
      adsTitle: "Pubblicità",
      adsBody: "Consente i cookie pubblicitari, la misurazione completa di conversioni e segmenti di pubblico e, in base alle impostazioni Google Ads, la pubblicità personalizzata.",
      save: "Salva la selezione",
      close: "Chiudi le impostazioni"
    }
  };

  var interfaceReady = false;
  var banner;
  var modal;
  var analyticsToggle;
  var pageToggle;
  var offToggle;
  var legacyToggle;
  var adsToggle;
  var previousFocus;
  var language;
  var text;
  var reopenBannerAfterPreferences = false;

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

  function renderBanner() {
    banner = document.getElementById("loConsentBanner");

    if (!banner) {
      banner = document.createElement("section");
      banner.className = "loConsentBanner";
      banner.id = "loConsentBanner";
      banner.setAttribute("role", "dialog");
      banner.setAttribute("aria-modal", "false");
      banner.setAttribute("aria-labelledby", "loConsentTitle");
      banner.setAttribute("aria-label", text.bannerLabel);
      banner.hidden = true;
      banner.innerHTML =
        '<div class="loConsentBanner__inner">' +
          '<div class="loConsentBanner__copy">' +
            '<p class="loConsentEyebrow">Luxury Obsession</p>' +
            '<p class="loConsentTitle" id="loConsentTitle">' + text.title + '</p>' +
            '<p>' + text.intro + '</p>' +
            '<p class="loConsentDetail">' + text.detail + ' <a href="' + privacyUrl() + '">' + text.privacy + '</a>.</p>' +
          '</div>' +
          '<div class="loConsentBanner__actions">' +
            '<button class="loConsentButton" data-lo-consent="accept" type="button">' + text.accept + '</button>' +
            '<button class="loConsentButton" data-lo-consent="reject" type="button">' + text.reject + '</button>' +
            '<button class="loConsentButton" data-lo-consent="page" type="button">' + text.pageAction + '</button>' +
            '<button class="loConsentButton" data-lo-consent="settings" type="button">' + text.settings + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(banner);
    } else if (currentChoice) {
      banner.classList.remove("is-visible");
      banner.hidden = true;
      document.documentElement.classList.remove("loConsentBannerOpen");
    }

    banner.querySelector('[data-lo-consent="accept"]').addEventListener("click", function () {
      applyChoice(true, true);
    });
    banner.querySelector('[data-lo-consent="reject"]').addEventListener("click", function () {
      applyChoice(false, false);
    });
    banner.querySelector('[data-lo-consent="page"]').addEventListener("click", function () {
      applyChoice(false, false, true);
    });
    banner.querySelector('[data-lo-consent="settings"]').addEventListener("click", openPreferences);
  }

  function modeOption(id, title, description) {
    return '<label class="loConsentMode" for="' + id + '">' +
      '<input type="radio" name="lo-analytics-mode" id="' + id + '" aria-labelledby="' + id + '-label" aria-describedby="' + id + '-detail">' +
      '<span><strong id="' + id + '-label">' + title + '</strong><span id="' + id + '-detail">' + description + '</span></span></label>';
  }

  function renderPreferences() {
    modal = document.createElement("div");
    modal.className = "loConsentModal";
    modal.id = "loConsentModal";
    modal.setAttribute("aria-hidden", "true");
    modal.hidden = true;
    modal.innerHTML =
      '<div class="loConsentModal__backdrop" data-lo-modal-close></div>' +
      '<section class="loConsentPanel" role="dialog" aria-modal="true" aria-labelledby="loConsentPreferencesTitle">' +
        '<button class="loConsentClose" data-lo-modal-close type="button" aria-label="' + text.close + '">×</button>' +
        '<p class="loConsentEyebrow">Luxury Obsession</p>' +
        '<h2 id="loConsentPreferencesTitle" tabindex="-1">' + text.preferencesTitle + '</h2>' +
        '<p class="loConsentPanel__intro">' + text.preferencesIntro + '</p>' +
        '<div class="loConsentCategory">' +
          '<div><h3>' + text.necessaryTitle + '</h3><p>' + text.necessaryBody + '</p></div>' +
          '<span class="loConsentAlwaysOn">' + text.alwaysOn + '</span>' +
        '</div>' +
        '<fieldset class="loConsentModes"><legend>' + text.analyticsTitle + '</legend>' +
          modeOption('loConsentLegacy', text.legacyTitle, text.legacyBody) +
          modeOption('loConsentOff', text.offTitle, text.offBody) +
          modeOption('loConsentPage', text.pageTitle, text.pageBody) +
          modeOption('loConsentAnalytics', text.fullTitle, text.analyticsBody) +
        '</fieldset>' +
        '<label class="loConsentCategory loConsentCategory--selectable" for="loConsentAds">' +
          '<div><h3>' + text.adsTitle + '</h3><p>' + text.adsBody + '</p></div>' +
          '<span class="loConsentSwitch"><input id="loConsentAds" type="checkbox"/><span aria-hidden="true"></span></span>' +
        '</label>' +
        '<div class="loConsentPanel__actions">' +
          '<button class="loConsentButton loConsentButton--primary" data-lo-preferences="save" type="button">' + text.save + '</button>' +
          '<button class="loConsentButton" data-lo-preferences="reject" type="button">' + text.reject + '</button>' +
          '<button class="loConsentTextButton" data-lo-preferences="accept" type="button">' + text.accept + '</button>' +
        '</div>' +
        '<a class="loConsentPrivacyLink" href="' + privacyUrl() + '">' + text.privacy + '</a>' +
      '</section>';

    document.body.appendChild(modal);
    analyticsToggle = modal.querySelector("#loConsentAnalytics");
    pageToggle = modal.querySelector("#loConsentPage");
    offToggle = modal.querySelector("#loConsentOff");
    legacyToggle = modal.querySelector("#loConsentLegacy");
    adsToggle = modal.querySelector("#loConsentAds");

    modal.querySelectorAll("[data-lo-modal-close]").forEach(function (element) {
      element.addEventListener("click", closePreferences);
    });
    modal.querySelector('[data-lo-preferences="save"]').addEventListener("click", function () {
      applyChoice(analyticsToggle.checked, adsToggle.checked, pageToggle.checked, legacyToggle.checked);
    });
    modal.querySelector('[data-lo-preferences="reject"]').addEventListener("click", function () {
      applyChoice(false, false);
    });
    modal.querySelector('[data-lo-preferences="accept"]').addEventListener("click", function () {
      applyChoice(true, true);
    });
    modal.addEventListener("keydown", handleModalKeys);
  }

  function renderManageButton() {
    var button = document.createElement("button");
    button.className = "loConsentManage";
    button.type = "button";
    button.textContent = text.manage;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "loConsentModal");
    button.addEventListener("click", openPreferences);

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

  function openPreferences() {
    if (!interfaceReady) {
      initInterface();
      if (!interfaceReady) return;
    }

    if (!document.getElementById('loAnalyticsModesStyle')) {
      var style = document.createElement('link');
      style.id = 'loAnalyticsModesStyle';
      style.rel = 'stylesheet';
      style.href = '/assets/lo.analytics-options.css?v=b8b97fc43d8c';
      document.head.appendChild(style);
    }
    previousFocus = document.activeElement;
    reopenBannerAfterPreferences = Boolean(!currentChoice && banner && !banner.hidden);
    if (reopenBannerAfterPreferences) closeBanner();
    // Preserve pre-Clarity GA consent when a visitor only edits advertising.
    var legacy = Boolean(currentChoice && currentChoice.analytics && !currentChoice.clarity);
    legacyToggle.closest('label').hidden = !legacy;
    legacyToggle.checked = legacy;
    analyticsToggle.checked = Boolean(currentChoice && currentChoice.analytics && currentChoice.clarity);
    pageToggle.checked = Boolean(currentChoice && currentChoice.pageClarity);
    offToggle.checked = !legacy && !analyticsToggle.checked && !pageToggle.checked;
    adsToggle.checked = Boolean(currentChoice && currentChoice.ads);
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("loConsentModalOpen");
    window.requestAnimationFrame(function () {
      modal.classList.add("is-visible");
      var heading = modal.querySelector("#loConsentPreferencesTitle");
      if (heading) heading.focus();
    });
  }

  function closePreferences() {
    if (!modal || modal.hidden) return;
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("loConsentModalOpen");
    window.setTimeout(function () {
      if (modal.getAttribute("aria-hidden") !== "true") return;
      modal.hidden = true;
      if (reopenBannerAfterPreferences && !currentChoice) openBanner();
      reopenBannerAfterPreferences = false;
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    }, 180);
  }

  function handleModalKeys(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePreferences();
      return;
    }

    if (event.key !== "Tab") return;
    var focusable = Array.prototype.slice.call(modal.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    )).filter(function (element) {
      return element.offsetParent !== null;
    });

    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];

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
