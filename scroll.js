// Gliding scroll
"use strict";
{
  // The wheel moves a target and the page eases towards it. Touch and keyboard stay native.
  const GLIDE = 6;           // lower = longer glide
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) {
    let target = 0, at = 0, gliding = false, before = 0;
    const glide = now => {
      if (!gliding) return;
      const dt = Math.min(0.05, Math.max(0, (now - before) / 1000)); before = now;
      at += (target - at) * (1 - Math.exp(-dt * GLIDE));
      if (Math.abs(target - at) < 0.5) { at = target; gliding = false; }
      scrollTo(0, at);
      if (gliding) requestAnimationFrame(glide);
    };
    addEventListener("wheel", e => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   // zoom or sideways
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1;
      if (!gliding) at = target = scrollY;
      const end = document.documentElement.scrollHeight - innerHeight;
      target = Math.max(0, Math.min(end, target + e.deltaY * unit));
      if (!gliding) { gliding = true; before = performance.now(); requestAnimationFrame(glide); }
    }, { passive: false });
    for (const stop of ["keydown", "pointerdown", "touchstart"]) addEventListener(stop, () => { gliding = false; }, { passive: true });
  }
}
