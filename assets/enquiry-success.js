// Only the rental and voucher handlers call finishEnquiry, after an accepted POST.
const completedEnquiryForms = new WeakSet();
const enquiryReceiptKey = "lo_pending_ga4_lead_v1";

function sendQualifiedEnquiry(kind, car, onSent) {
  const parameters = {
    send_to: "G-EKE8CWE8SN",
    event_category: "lead",
    event_label: kind === "voucher" ? "gift_voucher_form" : "quote_request_form",
    vehicle_model: car === "portofino" ? "Ferrari Portofino" : "Ferrari 458 Italia",
    enquiry_type: kind,
    form_name: "quote-request-summary-v6",
    value: 1,
    currency: "CHF",
    transport_type: "beacon"
  };
  if (onSent) {
    parameters.event_callback = onSent;
    parameters.event_timeout = 2000;
  }
  window.gtag("event", "qualify_lead", parameters);
}

function finishEnquiry(successPath, form, carLabel, kind) {
  if (completedEnquiryForms.has(form)) return;
  completedEnquiryForms.add(form);
  const destination = new URL(successPath, location.href);
  const car = carLabel === "Ferrari Portofino" ? "portofino" : "458";
  let redirected = false;
  const redirect = () => {
    if (!redirected) {
      redirected = true;
      location.assign(destination.href);
    }
  };
  if (!["rental", "voucher"].includes(kind) || !window.__LO_CONSENT__?.googleAllowed()) {
    redirect();
    return;
  }
  // A queued gtag command would be lost on navigation while the container is
  // still loading. Transfer this one event instead of firing it on both pages.
  if (!window.google_tag_manager?.["GTM-KRF75RLX"]) {
    try {
      const token = crypto.randomUUID();
      sessionStorage.setItem(enquiryReceiptKey, JSON.stringify({token, kind, car, time: Date.now()}));
      destination.hash = "receipt-" + token;
      redirect();
      return;
    } catch { /* Storage can be unavailable. Use the accepted form directly. */ }
  }
  // Submission and confirmation must succeed even if measurement is blocked.
  setTimeout(redirect, 2200);
  try {
    window.loadAnalytics?.();
    sendQualifiedEnquiry(kind, car, redirect);
  } catch {
    redirect();
  }
}

function readEnquiryReceipt() {
  const url = new URL(location.href);
  const match = /^#receipt-([a-f0-9-]{36})$/.exec(url.hash);
  const eligible = match && url.searchParams.get("submitted") === "1" &&
    !url.searchParams.has("local") && location.origin === "https://luxuryobsession.ch";
  if (match) url.hash = "";
  ["submitted", "local", "conversion_fallback"].forEach(key => url.searchParams.delete(key));
  if (url.href !== location.href) history.replaceState(history.state, "", url.href);
  if (!eligible) return;
  try {
    const receipt = JSON.parse(sessionStorage.getItem(enquiryReceiptKey));
    if (!receipt || receipt.token !== match[1]) return;
    sessionStorage.removeItem(enquiryReceiptKey);
    const age = Date.now() - receipt.time;
    if (!(age >= 0 && age < 5 * 60 * 1000) || !["rental", "voucher"].includes(receipt.kind) ||
        !["458", "portofino"].includes(receipt.car)) return;
    return receipt;
  } catch { /* A missing receipt cannot confirm a lead. */ }
}

// Runs before consent and GTM read the confirmation URL. The consent manager
// controls the actual loader, including its asynchronous referrer checks.
if (document.currentScript?.hasAttribute("data-lo-confirmation")) {
  const receipt = readEnquiryReceipt();
  if (receipt) document.addEventListener("DOMContentLoaded", () => {
    if (typeof window.gtag === "function") sendQualifiedEnquiry(receipt.kind, receipt.car);
  }, {once: true});
}
