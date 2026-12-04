(function(){
  "use strict";
  // The pricing and portfolio galleries share modal focus and background isolation.
  function galleryDialog(dialog) {
    const closeButton = dialog.querySelector(".lbClose");
    const background = [];
    let opener = null;

    function open(trigger) {
      if (opener) return;
      opener = trigger;
      dialog.classList.add("open");
      dialog.setAttribute("aria-hidden", "false");
      dialog.setAttribute("aria-modal", "true");
      document.body.classList.add("galleryLightboxOpen");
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
    const dialog = galleryDialog(lb);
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
    lbImg.addEventListener("click",()=>move(1));
    document.addEventListener("keydown",e=>{ if(!lb.classList.contains("open")) return; if(e.key==="Escape") close(); else if(e.key==="ArrowLeft") move(-1); else if(e.key==="ArrowRight") move(1); });
    let startX=null,startY=null;
    lb.addEventListener("touchstart",e=>{const t=e.touches&&e.touches[0];if(t){startX=t.clientX;startY=t.clientY;}},{passive:true});
    lb.addEventListener("touchend",e=>{if(startX===null)return;const t=e.changedTouches&&e.changedTouches[0];if(!t)return;const dx=t.clientX-startX,dy=t.clientY-startY;startX=startY=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))move(dx>0?-1:1);},{passive:true});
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
    const dialog = galleryDialog(lb);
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
    // Click image to advance (shift click goes back)
    lbImg.addEventListener("click", (e) => {
      if(e.shiftKey) step(-1);
      else step(1);
    });

    // Swipe support on touch devices
    let sx = null, sy = null;
    function tstart(e){
      const t = e.touches && e.touches[0];
      if(!t) return;
      sx = t.clientX; sy = t.clientY;
    }
    function tend(e){
      if(sx == null) return;
      const t = e.changedTouches && e.changedTouches[0];
      if(!t) { sx = sy = null; return; }
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      sx = sy = null;
      // horizontal swipe threshold
      if(Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      if(dx > 0) step(-1);
      else step(1);
    }
    lb.addEventListener("touchstart", tstart, { passive:true });
    lb.addEventListener("touchend", tend, { passive:true });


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
