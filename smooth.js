// Gentle smooth scrolling with Lenis (vendor/lenis.min.js).
if (window.Lenis && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  window.lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: true });
}
