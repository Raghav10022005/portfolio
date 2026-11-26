// Pointer effects. Skipped when the visitor prefers reduced motion.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Entrance on page load, then reveal each block the first time it scrolls into view
  const enter = (el, delay = 0) => {
    el.classList.remove("pre");
    el.animate([{ opacity: 0, translate: "0 32px" }, { opacity: 1, translate: "0 0" }],
      { duration: 700, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  };
  document.querySelectorAll(".top, .hero h1, .hero .lede, .hero .actions, #search")
    .forEach((el, i) => enter(el, i * 120));

  // Count from 0 up to the number in data-count
  const count = el => {
    const end = Number(el.dataset.count);
    const decimals = (el.dataset.count.split(".")[1] || "").length;
    const suffix = el.dataset.suffix || "";
    let start;
    const step = now => {
      start ??= now;
      const t = Math.min((now - start) / 1600, 1);
      el.textContent = (end * (1 - (1 - t) ** 3)).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Runs a callback once per element, when it first becomes visible
  const once = (elements, threshold, callback) => {
    const observer = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((e, i) => {
        observer.unobserve(e.target);
        callback(e.target, i);
      });
    }, { threshold });
    elements.forEach(el => observer.observe(el));
  };

  const blocks = document.querySelectorAll(".block > h2, .role, .project, .skills > div, [data-chunk='Certifications'], .contact .wrap");
  blocks.forEach(el => el.classList.add("pre"));
  once(blocks, .15, (el, i) => enter(el, i * 100));

  const numbers = document.querySelectorAll("[data-count]");
  numbers.forEach(el => (el.textContent = "0" + (el.dataset.suffix || "")));
  once(numbers, 1, el => setTimeout(() => count(el), 250));

  // Click ripple on buttons (event delegation covers search results too)
  document.addEventListener("pointerdown", e => {
    const button = e.target.closest("button, .button");
    if (!button) return;
    const box = button.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 2;
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - box.left - size / 2}px;top:${e.clientY - box.top - size / 2}px`;
    // Appended outside the label text so button.textContent stays unchanged
    button.append(dot);
    setTimeout(() => dot.remove(), 600);
  });

  // Everything below needs a real mouse, not touch
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  // Soft glow that trails the cursor, behind the page content
  const glow = document.createElement("div");
  glow.id = "glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.prepend(glow);
  let targetX = 0, targetY = 0, x = 0, y = 0, running = false;
  const follow = () => {
    x += (targetX - x) * .14;
    y += (targetY - y) * .14;
    glow.style.transform = `translate(${x}px, ${y}px)`;
    running = Math.hypot(targetX - x, targetY - y) > .5;
    if (running) requestAnimationFrame(follow);
  };
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    targetX = e.clientX;
    targetY = e.clientY;
    if (!glow.classList.contains("on")) { x = targetX; y = targetY; glow.classList.add("on"); }
    if (!running) { running = true; requestAnimationFrame(follow); }
  });
  document.documentElement.addEventListener("pointerleave", () => glow.classList.remove("on"));

  // Light that follows the pointer across project cards
  document.querySelectorAll(".project").forEach(card =>
    card.addEventListener("pointermove", e => {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--x", `${e.clientX - box.left}px`);
      card.style.setProperty("--y", `${e.clientY - box.top}px`);
    }));

  // Slight 3D tilt on the search panel; stays flat while someone is typing in it
  const panel = document.getElementById("search");
  const flat = () => (panel.style.transform = "");
  panel.addEventListener("pointermove", e => {
    if (panel.contains(document.activeElement)) return flat();
    const box = panel.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - .5;
    const y = (e.clientY - box.top) / box.height - .5;
    panel.style.transform = `perspective(900px) rotateX(${-y * 4}deg) rotateY(${x * 4}deg)`;
  });
  panel.addEventListener("pointerleave", flat);
  panel.addEventListener("focusin", flat);

  // Faint static dots behind the page (the moving shape is in shape.js)
  const canvas = document.createElement("canvas");
  canvas.id = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  function draw() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--accent");
    ctx.globalAlpha = .18;
    const gap = 56;
    for (let x = gap / 2; x < innerWidth; x += gap)
      for (let y = gap / 2; y < innerHeight; y += gap) ctx.fillRect(x, y, 2, 2);
  }
  document.getElementById("theme").addEventListener("click", draw);
  addEventListener("resize", draw);
  draw();
})();
