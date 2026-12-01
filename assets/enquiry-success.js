// Called only after the enquiry endpoint accepts a rental or voucher request.
function finishEnquiry(successPath, form, carLabel, kind) {
  let destination = successPath;
  try {
    sessionStorage.removeItem("lo_submit_form_conversion_sent");
    sessionStorage.setItem("lo_submit_form_conversion_allowed", "1");
  } catch {
    destination += "&conversion_fallback=1";
  }

  let redirected = false;
  function redirect() {
    if (redirected) return;
    redirected = true;
    location.assign(destination);
  }
  if (typeof window.gtag !== "function") {
    redirect();
    return;
  }
  window.gtag("event", "qualify_lead", {
    send_to: "G-EKE8CWE8SN",
    event_category: "lead",
    event_label: kind === "voucher" ? "gift_voucher_form" : "quote_request_form",
    vehicle_model: carLabel,
    enquiry_type: kind,
    form_name: form.getAttribute("name") || "quote-request-summary-v6",
    value: 1,
    currency: "CHF",
    event_callback: redirect,
    event_timeout: 2000
  });
  setTimeout(redirect, 2200);
}
