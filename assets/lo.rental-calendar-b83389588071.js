/* Rental enquiry calendar. All start dates and pickup slots use Swiss local time. */
(() => {
  "use strict";
  const WEEKDAYS = {
    en:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    de:["Mo","Di","Mi","Do","Fr","Sa","So"],
    it:["Lun","Mar","Mer","Gio","Ven","Sab","Dom"]
  };

  function pad2(n){ return String(n).padStart(2,"0"); }
  function isoForDay(y,m,day){ return y + "-" + pad2(m+1) + "-" + pad2(day); }

  const zurichClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });

  function zurichNow() {
    const instant = new Date();
    const fields = Object.fromEntries(zurichClock.formatToParts(instant).map(p => [p.type, p.value]));
    const iso = fields.year + "-" + fields.month + "-" + fields.day;
    const milliseconds = ((Number(fields.hour) * 60 + Number(fields.minute)) * 60 + Number(fields.second)) * 1000 + instant.getMilliseconds();
    return { iso, milliseconds };
  }

  function civilDate(iso) {
    const [year, month, day] = iso.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function calendarISO(date) {
    return isoForDay(date.getFullYear(), date.getMonth(), date.getDate());
  }

  // Native selects cannot wrap. Repeat only clipped details from the active
  // option. Never copy the fee rules or change the form value or spoken label.
  function showClippedDetails(select){
    const detail = document.createElement("span");
    detail.className = "loChoiceDetail";
    detail.setAttribute("aria-hidden", "true");
    select.after(detail);
    function update(){
      const label = select.selectedOptions[0]?.text || "";
      let extra = "";
      if (select.clientWidth && label.includes(" · ")) {
        const css = getComputedStyle(select);
        const room = select.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 18;
        const probe = document.createElement("span");
        probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;white-space:nowrap;width:max-content";
        probe.style.font = css.fontWeight + " " + css.fontSize + " " + css.fontFamily;
        probe.textContent = label;
        document.body.append(probe);
        if (probe.getBoundingClientRect().width > room) extra = label.slice(label.indexOf(" · ") + 3);
        probe.remove();
      }
      if (detail.textContent !== extra) detail.textContent = extra;
    }
    select.addEventListener("change", update);
    select.form.addEventListener("reset", () => requestAnimationFrame(update));
    window.addEventListener("pageshow", update);
    new MutationObserver(update).observe(select, {childList:true, subtree:true, characterData:true});
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(select);
    else window.addEventListener("resize", update);
    document.fonts.ready.then(update);
  }

  function initCalendar(lang){
    const input = document.getElementById("preferredDate");
    const pop = document.getElementById("calPopup");
    const title = document.getElementById("calTitle");
    const grid = document.getElementById("calGrid");
    const wdays = document.getElementById("calWeekdays");

    const btnPrev = document.getElementById("calPrev");
    const btnNext = document.getElementById("calNext");
    const btnClose = document.getElementById("calClose");
    const pkg = document.getElementById("packageId");
    const time = document.getElementById("pickupTime");
    const copy = {
      de: { weekday: "Weekday Privilege beginnt am Montag, Dienstag oder Mittwoch.",
        date: "Der zuvor gewählte Abholtag ist nicht verfügbar. Wähle einen anderen Termin oder sende die Anfrage ohne Wunschtermin.",
        time: "Die gewählte Uhrzeit ist in Zürich bereits vorbei. Wähle eine spätere Uhrzeit oder sende die Anfrage ohne Wunschzeit." },
      en: { weekday: "Weekday Privilege starts on Monday, Tuesday or Wednesday.",
        date: "Your previous pickup date is unavailable. Choose another date or send your enquiry without a preferred date.",
        time: "Your pickup time has passed in Zurich. Choose a later time or send your enquiry without a preferred time." },
      it: { weekday: "Il pacchetto Weekday Privilege inizia il lunedì, il martedì o il mercoledì.",
        date: "La data di ritiro selezionata non è disponibile. Scegli un’altra data o invia la richiesta senza una data preferita.",
        time: "L’orario di ritiro scelto è già passato a Zurigo. Scegli un orario successivo o invia la richiesta senza indicarne uno." }
    }[lang];
    const field = document.createElement("div");
    field.className = "rentalDateField";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.id = "calClear";
    const clearLabel = {de:"Datum löschen", en:"Clear date", it:"Cancella data"}[lang];
    clear.textContent = "×";
    clear.setAttribute("aria-label", clearLabel);
    clear.title = clearLabel;
    clear.setAttribute("aria-controls", input.id);
    input.before(field);
    field.append(input, clear);
    const guidance = document.createElement("p");
    guidance.id = "loRentalDateHint";
    guidance.className = "pricingNote";
    guidance.setAttribute("role", "status");
    field.after(guidance);
    time.setAttribute("aria-describedby", guidance.id);

    // Retain the original opening date for rentals.
    const openingDate = "2026-04-01";
    let now = zurichNow();
    let view = civilDate(now.iso);
    view.setDate(1);
    let previousDate = input.value;
    let activePackage = pkg.value;
    let notice = "";
    let pendingReview = false;
    let clockTimer;

    function dateAllowed(iso) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < now.iso || iso < openingDate) return false;
      const date = civilDate(iso);
      const weekday = date.getDay();
      return calendarISO(date) === iso && (pkg.value !== "WD" || (weekday >= 1 && weekday <= 3));
    }

    function refresh() {
      const oldDay = now.iso;
      now = zurichNow();
      const beforeDate = input.value;
      const beforeTime = time.value;
      const packageChanged = activePackage !== pkg.value;
      const dateChanged = previousDate !== beforeDate;
      activePackage = pkg.value;
      if (beforeDate && !dateAllowed(beforeDate)) {
        input.value = "";
        time.value = "";
        notice = "date";
        pendingReview = true;
      }
      clear.hidden = !input.value;
      const today = input.value === now.iso;
      for (const option of time.options) {
        if (!/^\d{2}:\d{2}$/.test(option.value)) continue;
        const [hour, minute] = option.value.split(":").map(Number);
        option.disabled = today && (hour * 60 + minute) * 60000 < now.milliseconds;
        if (beforeTime === option.value && option.disabled) {
          time.value = "";
          notice = "time";
          pendingReview = true;
        }
      }
      const rules = pkg.value === "WD" ? copy.weekday : "";
      const message = [rules, copy[notice]].filter(Boolean).join(" ");
      guidance.hidden = !message;
      if (guidance.textContent !== message) guidance.textContent = message;
      if (calendarISO(view).slice(0, 7) < now.iso.slice(0, 7)) view = civilDate(now.iso.slice(0, 8) + "01");
      const repaint = oldDay !== now.iso || packageChanged || dateChanged || input.value !== previousDate;
      previousDate = input.value;
      if (pop.classList.contains("open") && repaint) {
        const wasGrid = grid.contains(document.activeElement);
        render();
        if (wasGrid) focusDate();
      }
    }

    function onClock() {
      refresh();
      clearTimeout(clockTimer);
      // Swiss civil half-hours (including midnight) align with UTC half-hours.
      // A slot scheduled for the exact boundary expires one millisecond later.
      const interval = 30 * 60000;
      const remainder = Date.now() % interval;
      clockTimer = setTimeout(onClock, remainder === 0 ? 1 : interval - remainder + 1);
    }

    function validate() {
      refresh();
      if (!pendingReview) return true;
      pendingReview = false;
      (notice === "time" ? time : input).focus();
      return false;
    }

    function close(restoreFocus=true){
      pop.classList.remove("open");
      input.setAttribute("aria-expanded","false");
      cancelAnimationFrame(positionFrame);positionFrame=0;
      if(restoreFocus) input.focus({preventScroll:true});
    }


    input.setAttribute("aria-expanded", "false");
    pop.setAttribute("aria-labelledby", "calTitle");
    pop.removeAttribute("aria-label");
    pop.setAttribute("aria-modal", "false");
    title.setAttribute("aria-live", "polite");
    title.setAttribute("aria-atomic", "true");
    const help = document.createElement("span");
    help.id = "calHelp";
    help.hidden = true;
    help.textContent = ({
      en:"Press Enter to open the calendar. Use the arrow keys to choose a date, Page Up or Page Down to change month, and Escape to close.",
      de:"Drücke Enter, um den Kalender zu öffnen. Mit den Pfeiltasten wählst du ein Datum, mit Bild auf oder Bild ab den Monat. Escape schliesst den Kalender.",
      it:"Premi Invio per aprire il calendario. Usa le frecce per scegliere una data, Pagina su o Pagina giù per cambiare mese ed Escape per chiudere."
    })[lang] || "Press Enter to open the calendar.";
    input.insertAdjacentElement("afterend",help);
    input.setAttribute("aria-describedby",help.id + " " + guidance.id);
    let focusedISO = "";
    let positionFrame = 0;
    function schedulePosition(){
      if(!pop.classList.contains("open") || positionFrame) return;
      positionFrame = requestAnimationFrame(() => {positionFrame=0;positionPopup();});
    }
    // Keep the active day or header control in view when the popup scrolls
    // internally (e.g. six-week months in landscape). Never scroll the page.
    function revealFocus(){
      const active = document.activeElement;
      if (!pop.contains(active) || pop.scrollHeight <= pop.clientHeight) return;
      const box = pop.getBoundingClientRect(), item = active.getBoundingClientRect();
      const top = box.top + pop.clientTop + 5;
      const bottom = top + pop.clientHeight - 10;
      if (item.top < top) pop.scrollTop -= top - item.top;
      else if (item.bottom > bottom) pop.scrollTop += item.bottom - bottom;
    }
    pop.addEventListener("focusin", revealFocus);
    function focusDate(){
      const target = grid.querySelector('[data-date="'+focusedISO+'"]:not(:disabled)') || grid.querySelector('.calDaySelected:not(:disabled)') || grid.querySelector('.calDay:not(:disabled)');
      if (!target) {
        btnNext.focus({ preventScroll: true });
        return;
      }
      grid.querySelectorAll("button").forEach(b=>{b.tabIndex=-1;});
      target.tabIndex=0;
      focusedISO=target.dataset.date;
      target.focus({preventScroll:true});
    }

    // Render the calendar as a fixed, top-layer popover attached to <body>
    // so it cannot be clipped or covered by any card/panel layers.

    function ensureInBody(){
      if(pop.parentElement !== document.body){
        document.body.appendChild(pop);
      }
    }

    function positionPopup(){
      // Must be called after pop is in the DOM (body) and either open or measurable.
      const r = input.getBoundingClientRect();
      const margin = 8;
      // Ensure width is known
      const popupBox = pop.getBoundingClientRect();
      const w = popupBox.width || 320;
      const h = popupBox.height || 360;

      let left = r.left;
      if(left + w + margin > window.innerWidth){
        left = Math.max(margin, window.innerWidth - w - margin);
      }
      if(left < margin) left = margin;

      let top = r.bottom + margin;
      // If would overflow bottom, place above
      if(top + h + margin > window.innerHeight){
        top = Math.max(margin, r.top - h - margin);
      }
      pop.style.left = left + "px";
      pop.style.top = top + "px";
      revealFocus();
    }

    function open(){
      ensureInBody();
      pop.classList.add("open");
      input.setAttribute("aria-expanded","true");
      focusDate();
      // Position after it becomes visible so sizes are correct
      schedulePosition();
    }

    function render(){
      const locale = ({en:"en-GB",de:"de-CH",it:"it-CH"})[lang] || "en-GB";
      title.textContent = view.toLocaleString(locale, { month:"long", year:"numeric" });

      wdays.innerHTML = "";
      (WEEKDAYS[lang] || WEEKDAYS.en).forEach(d => {
        const el = document.createElement("div");
        el.style.textAlign = "center";
        el.textContent = d;
        wdays.appendChild(el);
      });

      const y = view.getFullYear();
      const m = view.getMonth();
      const endOfPreviousMonth = calendarISO(new Date(y, m, 0));
      btnPrev.disabled = endOfPreviousMonth < now.iso || endOfPreviousMonth < openingDate;
      const first = new Date(y,m,1);
      const daysInMonth = new Date(y,m+1,0).getDate();
      const offset = (first.getDay() + 6) % 7;

      const cells = [];
      for(let i=0;i<offset;i++) cells.push(null);
      for(let d=1; d<=daysInMonth; d++) cells.push(d);
      while(cells.length % 7 !== 0) cells.push(null);
      while(cells.length < 42) cells.push(null);

      grid.innerHTML = "";
      cells.forEach(day => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "calDay";
        if(!day){
          btn.className = "calDay calDayOff";
          btn.tabIndex = -1;
          btn.disabled = true;
          btn.setAttribute("aria-hidden","true");
          grid.appendChild(btn);
          return;
        }
        const iso = isoForDay(y,m,day);
        const d = new Date(y,m,day);
        const disabled = !dateAllowed(iso);
        if(disabled) btn.classList.add("calDayDisabled");
        if(iso === input.value) btn.classList.add("calDaySelected");
        btn.textContent = String(day);
        btn.title = iso;
        btn.dataset.date=iso;
        btn.setAttribute("aria-label",d.toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long",year:"numeric"}));
        btn.setAttribute("aria-pressed",String(iso===input.value));
        if(iso === now.iso) btn.setAttribute("aria-current","date");
        btn.tabIndex = !disabled && iso===focusedISO ? 0 : -1;
        btn.disabled = disabled;
        btn.addEventListener("click", () => {
          refresh();
          if (!dateAllowed(iso)) { render(); focusDate(); return; }
          selectDate(iso);
        });
        grid.appendChild(btn);
      });
    }

    function selectDate(iso) {
      // Date and time are independent preferences. An explicit clear
      // keeps the time and lets refresh() re-enable elapsed slots.
      input.value = iso;
      focusedISO = iso;
      if (!iso) view = civilDate(now.iso.slice(0, 8) + "01");
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.dispatchEvent(new Event("change",{bubbles:true}));
      close();
      render();
    }

    clear.addEventListener("click", () => selectDate(""));
    input.form.addEventListener("reset", () => queueMicrotask(newSelection));
    input.addEventListener("click", (e) => {
      e.preventDefault();
      refresh();
      render();
      open();
    });

    btnClose.addEventListener("click", close);
    btnPrev.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth()-1, 1); render(); focusDate(); schedulePosition(); });
    btnNext.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth()+1, 1); render(); focusDate(); schedulePosition(); });


    window.addEventListener("scroll", () => {
      if(pop.classList.contains("open")) schedulePosition();
    }, { passive:true });

    window.addEventListener("resize", () => {
      if(pop.classList.contains("open")) schedulePosition();
    });
    document.addEventListener("click", (e) => {
      if(!pop.classList.contains("open")) return;
      if(e.target === input) return;
      if(pop.contains(e.target)) return;
      close(false);
    });

    input.addEventListener("keydown", e => {
      if ((e.key === "Backspace" || e.key === "Delete") && input.value) {
        e.preventDefault();
        selectDate("");
        return;
      }
      if(["Enter"," ","ArrowDown"].includes(e.key)){e.preventDefault();refresh();render();open();}
      if(e.key==="Escape") close();
    });
    pop.addEventListener("keydown", e => {
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();return;}
      if(e.key==="Tab"){
        const buttons=Array.from(pop.querySelectorAll("button:not(:disabled)")).filter(b=>b.tabIndex>=0);
        if(e.shiftKey && e.target===buttons[0]){e.preventDefault();close();}
        else if(!e.shiftKey && e.target===buttons[buttons.length-1]){
          e.preventDefault();close(false);
          const controls=Array.from(document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')).filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length&&!pop.contains(el));
          (controls[controls.indexOf(input)+1]||input).focus();
        }
        return;
      }
      if(!e.target.dataset.date) return;
      const parts=e.target.dataset.date.split("-").map(Number);
      let date=new Date(parts[0],parts[1]-1,parts[2]);
      const weekday=(date.getDay()+6)%7;
      const days=e.key==="Home"?-weekday:e.key==="End"?6-weekday:({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7})[e.key];
      if(days!=null) date.setDate(date.getDate()+days);
      else if(e.key==="PageUp"||e.key==="PageDown"){
        const month=date.getMonth()+(e.key==="PageUp"?-1:1);
        date=new Date(date.getFullYear(),month,Math.min(date.getDate(),new Date(date.getFullYear(),month+1,0).getDate()));
      }else return;
      e.preventDefault();
      refresh();
      const minimum = now.iso > openingDate ? now.iso : openingDate;
      // Home and End stay inside the current week when possible.
      const direction = ["ArrowLeft", "ArrowUp", "PageUp", "End"].includes(e.key) ? -1 : 1;
      if (calendarISO(date) < minimum) date = civilDate(minimum);
      let step = direction;
      while (pkg.value === "WD" && ![1, 2, 3].includes(date.getDay())) {
        if (calendarISO(date) <= minimum) step = 1;
        date.setDate(date.getDate() + step);
      }
      focusedISO=isoForDay(date.getFullYear(),date.getMonth(),date.getDate());
      view=new Date(date.getFullYear(),date.getMonth(),1);
      render();focusDate();schedulePosition();
    });
    document.addEventListener("focusin", e => {
      if(pop.classList.contains("open") && e.target!==input && !pop.contains(e.target)) close(false);
    });
    pkg.addEventListener("change", refresh);
    function newSelection() {
      notice = "";
      pendingReview = false;
      refresh();
    }
    input.addEventListener("change", newSelection);
    time.addEventListener("change", newSelection);
    time.addEventListener("focus", refresh);
    time.addEventListener("pointerdown", refresh);
    window.addEventListener("pageshow", onClock);
    window.addEventListener("focus", onClock);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) onClock(); });
    onClock();
    [pkg, document.getElementById("pickupLocation")].forEach(showClippedDetails);
    return { refresh, validate };
  }

  window.LORentalCalendar = { init: initCalendar };
})();
