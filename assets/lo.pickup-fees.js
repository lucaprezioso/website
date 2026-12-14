// Native popovers provide tap, light dismissal and Escape even without this script.
(() => {
  if (!('showPopover' in HTMLElement.prototype)) return;
  const buttons = document.querySelectorAll('.pickupLine > .pickupInfo[popovertarget]');
  if (!buttons.length) return;
  const header = document.querySelector('body > header');
  const gap = 10;
  const isOpen = tip => tip.matches(':popover-open');
  let current, leaveTimer;

  function place() {
    if (!current || !isOpen(current.tip)) return;
    const {button, tip} = current;
    const anchor = button.getBoundingClientRect();
    // Clear the city links or the pickup field, including its select.
    const block = (button.closest('.locList, .fieldGroup') || button.parentElement).getBoundingClientRect();
    const row = {top: Math.min(block.top, anchor.top), bottom: Math.max(block.bottom, anchor.bottom)};
    const top = Math.max(0, header?.getBoundingClientRect().bottom || 0) + gap;
    const bottom = document.documentElement.clientHeight - gap;
    if (anchor.bottom < top || anchor.top > bottom) {
      tip.hidePopover();
      return;
    }

    const x = anchor.left + anchor.width / 2;
    const left = Math.max(gap, Math.min(x - tip.offsetWidth / 2,
      document.documentElement.clientWidth - tip.offsetWidth - gap));
    const above = row.top - top, below = bottom - row.bottom;
    const useRow = Math.max(above, below) >= tip.scrollHeight + 2;
    const edge = useRow ? row : anchor;
    const roomAbove = edge.top - top, roomBelow = bottom - edge.bottom;
    const up = roomAbove >= tip.scrollHeight + 2 || roomAbove > roomBelow;
    tip.style.maxHeight = Math.max(44, up ? roomAbove : roomBelow) + 'px';
    tip.style.left = left + 'px';
    tip.style.top = (up ? edge.top - tip.offsetHeight : edge.bottom) + 'px';
  }

  for (const button of buttons) {
    const tip = document.getElementById(button.getAttribute('popovertarget'));
    if (!tip) continue;
    const show = () => {
      clearTimeout(leaveTimer);
      if (!isOpen(tip)) {
        tip.showPopover();
        current = {button, tip};
      }
      place();
    };
    const leave = () => {
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        if (current?.tip === tip && !current.pinned && isOpen(tip)
          && !button.matches(':focus-visible')) tip.hidePopover();
      }, 180);
    };
    button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
    button.addEventListener('pointerleave', leave);
    tip.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    tip.addEventListener('pointerleave', leave);
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) show();
    });
    button.addEventListener('blur', () => { if (isOpen(tip)) tip.hidePopover(); });
    button.addEventListener('click', e => {
      e.preventDefault();
      if (isOpen(tip) && (current?.pinned || e.detail === 0)) tip.hidePopover();
      else {
        show();
        current.pinned = true;
      }
    });
    tip.addEventListener('toggle', () => {
      if (!isOpen(tip) && current?.tip === tip) current = null;
    });
  }
  window.addEventListener('scroll', place, {passive:true});
  window.addEventListener('resize', place);
})();
