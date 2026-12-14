(function(){
  "use strict";
  // The pricing and portfolio galleries share modal focus and background isolation.
  function galleryDialog(dialog, move) {
    const resetPhoto = photoGestures(dialog, move);
    const closeButton = dialog.querySelector(".lbClose");
    const caption = dialog.querySelector(".lbCap");
    const image = dialog.querySelector("#lbImg");
    const imageLimit = document.querySelector("[data-gallery-page]") ? "80vh" : "78vh, 720px";
    const background = [];
    let opener = null;

    // Keep both panel gutters and the wrapped caption inside short screens.
    function fitPhoto() {
      if (!dialog.classList.contains("open")) return;
      const space = Math.ceil(caption.getBoundingClientRect().height);
      const vh = CSS.supports("height", "100dvh") ? "100dvh" : "100vh";
      image.style.maxHeight = `min(${imageLimit}, calc(${vh} - 2.75rem - ${space}px))`;
    }
    if ("ResizeObserver" in window) new ResizeObserver(fitPhoto).observe(caption);
    else window.addEventListener("resize", fitPhoto);

    function open(trigger) {
      resetPhoto();
      if (opener) return fitPhoto();
      opener = trigger;
      dialog.classList.add("open");
      dialog.setAttribute("aria-hidden", "false");
      dialog.setAttribute("aria-modal", "true");
      document.body.classList.add("galleryLightboxOpen");
      fitPhoto();
      closeButton.focus();
      for (let node = dialog; node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling === node || sibling.inert) continue;
          sibling.inert = true;
          background.push(sibling);
        }
      }
    }

    function close() {
      if (!opener) return;
      resetPhoto();
      const trigger = opener;
      opener = null;
      background.splice(0).forEach(element => { element.inert = false; });
      dialog.removeAttribute("aria-modal");
      dialog.classList.remove("open");
      document.body.classList.remove("galleryLightboxOpen");
      trigger.focus({ preventScroll: true });
      dialog.setAttribute("aria-hidden", "true");
    }

    dialog.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      const controls = dialog.querySelectorAll("button:not([disabled])");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
    return { open, close };
  }

  // Only the photo has custom pinch/pan. Leave browser zoom available elsewhere.
  function photoGestures(dialog, move) {
    const image = dialog.querySelector("#lbImg");
    const frame = document.createElement("div");
    frame.className = "lbViewport";
    frame.style.cssText = "overflow:hidden;border-radius:18px;touch-action:none;user-select:none";
    image.before(frame);
    frame.append(image);
    image.style.display = "block";
    image.draggable = false;
    for (const control of dialog.querySelectorAll("button")) control.style.zIndex = "1";

    const zoom = document.createElement("button");
    const labels = ({
      de: ["Bild vergrössern", "Zoom zurücksetzen"],
      it: ["Ingrandisci la foto", "Ripristina lo zoom"]
    })[document.documentElement.lang.split("-")[0]] || ["Zoom in", "Reset zoom"];
    zoom.type = "button";
    zoom.className = "lbZoom";
    zoom.style.cssText = "position:absolute;top:1rem;right:calc(1rem + 52px);z-index:1;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(5,5,9,.66);font:500 .875rem system-ui;color:white;cursor:pointer";
    dialog.querySelector(".lbClose").after(zoom);

    let scale = 1, x = 0, y = 0;
    let start = null, pinch = null, pan = null, multi = false, pendingTap = null;
    const limit = (v, max) => Math.min(max, Math.max(-max, v));
    const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const centre = (a, b = a) => {
      const rect = frame.getBoundingClientRect();
      return {
        x: (a.clientX + b.clientX - rect.width) / 2 - rect.left,
        y: (a.clientY + b.clientY - rect.height) / 2 - rect.top
      };
    };

    function render(factor, left, top) {
      if (scale === 1 && factor > 1 && image.srcset) {
        // Request a sharper candidate only after a visitor asks to zoom.
        image.sizes = Math.ceil(frame.clientWidth * 3) + "px";
      }
      scale = Math.max(1, Math.min(4, factor));
      if (scale === 1) {
        x = y = 0;
        image.style.removeProperty("transform");
      } else {
        // Clamp against the actual contained photo, excluding any letterboxing.
        const w = frame.clientWidth, h = frame.clientHeight;
        const ratio = image.naturalWidth / image.naturalHeight || w / h;
        x = limit(left, Math.max(0, (Math.min(w, h * ratio) * scale - w) / 2));
        y = limit(top, Math.max(0, (Math.min(h, w / ratio) * scale - h) / 2));
        image.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
      }
      const label = labels[scale > 1 ? 1 : 0];
      if (zoom.title !== label) {
        zoom.textContent = scale > 1 ? "1×" : "2×";
        zoom.title = label;
        zoom.setAttribute("aria-label", label);
      }
    }

    function cancelTap() {
      clearTimeout(pendingTap);
      pendingTap = null;
    }
    function reset() {
      cancelTap();
      start = pan = pinch = null;
      multi = false;
      render(1, 0, 0);
    }
    zoom.addEventListener("click", () => {
      cancelTap();
      render(scale === 1 ? 2 : 1, 0, 0);
    });
    image.addEventListener("click", e => {
      if (scale === 1 && !multi && !start) move(e.shiftKey ? -1 : 1);
    });
    window.addEventListener("resize", reset);
    image.addEventListener("load", () => {
      if (scale > 1) render(scale, x, y);
    });

    // Touch Events expose *all* fingers, including the ones still on the
    // photo after the first lift. Keep that entire sequence out of swipe.
    dialog.addEventListener("touchstart", e => {
      const [a, b] = e.touches;
      if (!a) return;
      if (!b) {
        start = a;
        multi = false;
        pan = scale > 1 && frame.contains(e.target) ? { x, y } : null;
        if (!frame.contains(e.target)) cancelTap();
        return;
      }
      cancelTap();
      multi = true;
      pan = null;
      if (e.touches.length === 2 && (frame.contains(a.target) || frame.contains(b.target))) {
        if (e.cancelable) e.preventDefault();
        pinch = { ...centre(a, b), left: x, top: y, scale, span: Math.max(1, distance(a, b)) };
      } else {
        pinch = null;
      }
    }, { passive: false });

    dialog.addEventListener("touchmove", e => {
      const [a, b] = e.touches;
      if (!a || !start) return;
      if (frame.contains(start.target) && e.cancelable) e.preventDefault();
      if (e.touches.length === 2 && pinch) {
        if (e.cancelable) e.preventDefault();
        const c = centre(a, b);
        const factor = Math.max(1, Math.min(4, pinch.scale * distance(a, b) / pinch.span));
        render(factor, c.x + (pinch.left - pinch.x) * factor / pinch.scale,
                       c.y + (pinch.top - pinch.y) * factor / pinch.scale);
      } else if (!b && pan) {
        if (e.cancelable) e.preventDefault();
        render(scale, pan.x + a.clientX - start.clientX, pan.y + a.clientY - start.clientY);
      }
    }, { passive: false });

    dialog.addEventListener("touchend", e => {
      if (!start) return;
      const photo = frame.contains(start.target);
      // Own photo taps so browsers cannot synthesize a second click.
      if ((multi || photo) && e.cancelable) e.preventDefault();
      pinch = null;
      if (e.touches.length) {
        multi = true;
        start = e.touches[0];
        pan = scale > 1 ? { x, y } : null;
        return;
      }
      const origin = start, end = e.changedTouches[0];
      start = pan = null;
      if (multi || !end) {
        multi = false;
        return;
      }
      const dx = end.clientX - origin.clientX, dy = end.clientY - origin.clientY;
      if (photo && Math.hypot(dx, dy) < 10) {
        if (pendingTap) {
          cancelTap();
          const c = centre(end);
          render(scale > 1 ? 1 : 2, -c.x, -c.y);
        } else {
          pendingTap = setTimeout(() => {
            pendingTap = null;
            if (!start && scale === 1) move(1);
          }, 300);
        }
      } else if (scale === 1 && !origin.target.closest("button") &&
                 Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (e.cancelable) e.preventDefault();
        move(dx > 0 ? -1 : 1);
      }
    }, { passive: false });
    dialog.addEventListener("touchcancel", () => {
      start = pan = pinch = null;
      cancelTap();
      multi = false;
    });
    return reset;
  }

  function init(){
    const page=document.querySelector("[data-gallery-page]");
    if(!page) {
      if(document.querySelector("#gallery .gItem")) initPricingGallery();
      return;
    }
    const items=Array.from(page.querySelectorAll("[data-gallery-item]"));
    const subjectInputs=Array.from(page.querySelectorAll('input[name="subject"]'));
    const locationInputs=Array.from(page.querySelectorAll('input[name="location"]'));
    const portofinoPhotos = items.filter(item => item.hasAttribute("data-portofino-photo"));
    const italiaPhotos = items.filter(item => !item.hasAttribute("data-portofino-photo"));
    function isPortofino(){ return document.documentElement.dataset.model === "portofino"; }
    const count=document.getElementById("galleryCount");
    const more=document.getElementById("galleryMore");
    const empty=document.getElementById("galleryEmpty");
    const initial=12, stepSize=8;
    let limit=initial;

    function selected(inputs){ return new Set(inputs.filter(i=>i.checked).map(i=>i.value)); }
    function matching(){
      const subjects=selected(subjectInputs), locations=selected(locationInputs);
      return (isPortofino() ? portofinoPhotos : italiaPhotos).filter(item=>subjects.has(item.dataset.subject) && locations.has(item.dataset.location));
    }
    function render(){
      const matches=matching();
      const matchSet=new Set(matches);
      items.forEach(item=>{ item.hidden=!matchSet.has(item); });
      matches.forEach((item,index)=>{ item.hidden=index>=limit; });
      const shown=Math.min(limit,matches.length);
      const template=page.dataset.showingTemplate || "Showing {shown} of {total} photos";
      count.textContent=template.replace("{shown}",String(shown)).replace("{total}",String(isPortofino() ? portofinoPhotos.length : italiaPhotos.length));
      empty.hidden=matches.length!==0;
      if(matches.length<=initial){ more.hidden=true; }
      else { more.hidden=false; more.textContent=limit>=matches.length ? page.dataset.lessLabel : page.dataset.moreLabel; }
    }
    [...subjectInputs,...locationInputs].forEach(input=>input.addEventListener("change",()=>{limit=initial;render();}));
    more.addEventListener("click",()=>{ const total=matching().length; limit=limit>=total ? initial : Math.min(limit+stepSize,total); render(); if(limit===initial) document.querySelector(".galleryFilters")?.scrollIntoView({behavior:"smooth",block:"start"}); });

    const lb=document.getElementById("lightbox"), lbImg=document.getElementById("lbImg"), lbCap=document.getElementById("lbCap");
    const prev=lb.querySelector(".lbPrev"), next=lb.querySelector(".lbNext");
    let lightboxItems=[], index=0;
    const dialog = galleryDialog(lb, move);
    const close = dialog.close;

    function refreshLightboxItems(){ lightboxItems=matching(); }
    function openAt(i){
      refreshLightboxItems(); if(!lightboxItems.length) return;
      index=(i+lightboxItems.length)%lightboxItems.length;
      const item=lightboxItems[index], img=item.querySelector("img");
      // Reuse the existing image family; let the browser choose for this lightbox.
      const candidates=item.getAttribute("data-photo-srcset") || img.getAttribute("srcset");
      const width=Number(img.getAttribute("width")), height=Number(img.getAttribute("height"));
      const ratio=Number(item.dataset.fullRatio) || (width>0 && height>0 ? width/height : 1);
      lbImg.sizes=`min(1100px, 92vw, ${(80*ratio).toFixed(3)}vh)`;
      if(candidates) lbImg.srcset=candidates;
      else lbImg.removeAttribute("srcset");
      lbImg.src=item.dataset.full || img.currentSrc || img.src;
      lbImg.alt=img.alt || item.dataset.caption || "";
      lbCap.textContent=[item.dataset.caption, `${index+1} / ${lightboxItems.length}`].filter(Boolean).join(" · ");
      dialog.open(item);
    }
    function move(delta){ openAt(index+delta); }
    items.forEach(item=>item.addEventListener("click",()=>{refreshLightboxItems();openAt(lightboxItems.indexOf(item));}));
    prev.addEventListener("click",()=>move(-1)); next.addEventListener("click",()=>move(1));
    lb.querySelectorAll("[data-lb-close]").forEach(el=>el.addEventListener("click",close));
    document.addEventListener("keydown",e=>{ if(!lb.classList.contains("open")) return; if(e.key==="Escape") close(); else if(e.key==="ArrowLeft") move(-1); else if(e.key==="ArrowRight") move(1); });
    document.addEventListener("lo:modelchange", () => {
      if(lb.classList.contains("open")) close();
      render();
    });
    const year=document.getElementById("year"); if(year) year.textContent=String(new Date().getFullYear());
    render();
  }
  function initPricingGallery() {
    const allItems = Array.from(document.querySelectorAll("#gallery .gItem"));
    const lb = document.getElementById("lightbox");
    const lbImg = document.getElementById("lbImg");
    const lbCap = document.getElementById("lbCap");
    const prev = lb.querySelector(".lbPrev");
    const next = lb.querySelector(".lbNext");
    const dialog = galleryDialog(lb, step);
    const close = dialog.close;

    let items = [];
    function syncGallery() {
      items = allItems.filter(item => item.dataset.onlyModel === window.LOFleet.current());
      close();
    }
    syncGallery();
    document.addEventListener('lo:modelchange', syncGallery);
    let idx = 0;

    const isMobileGallery = () => window.matchMedia("(max-width: 760px)").matches;

    function openAt(i){
      idx = (i + items.length) % items.length;
      const item = items[idx];
      const desktopFull = item.getAttribute("data-full");
      const mobileSrc = item.getAttribute("data-mobile-src");
      const mobileSrcset = item.getAttribute("data-mobile-srcset");
      const alt = item.querySelector("img")?.getAttribute("alt") || item.dataset.caption || "";
      const caption = isMobileGallery()
        ? (item.getAttribute("data-caption") || "")
        : (item.getAttribute("data-desktop-caption") || item.getAttribute("data-caption") || "");
      const description = isMobileGallery()
        ? (item.getAttribute("data-description") || "")
        : (item.getAttribute("data-desktop-description") || item.getAttribute("data-description") || "");

      if(isMobileGallery() && mobileSrc){
        lbImg.src = mobileSrc;
        lbImg.srcset = mobileSrcset || "";
        lbImg.sizes = "92vw";
      } else {
        lbImg.src = desktopFull;
        lbImg.srcset = "";
        lbImg.sizes = "";
      }

      lbImg.alt = alt;
      const captionParts = [caption, description, (idx + 1) + " / " + items.length].filter(Boolean);
      lbCap.textContent = captionParts.join(" · ");
      dialog.open(item);
    }
    function step(d){ openAt(idx + d); }
    allItems.forEach(btn => btn.addEventListener("click", () => openAt(items.indexOf(btn))));
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));

    lb.querySelectorAll("[data-lb-close]").forEach(el => el.addEventListener("click", close));

    document.addEventListener("keydown", (e) => {
      if(!lb.classList.contains("open")) return;
      if(e.key === "Escape") close();
      if(e.key === "ArrowLeft") step(-1);
      if(e.key === "ArrowRight") step(1);
    });
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();
