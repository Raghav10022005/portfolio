// A wireframe globe behind the page. It tilts with the cursor
// and spins when dragged on an empty part of the page. Plain canvas, no library.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.id = "shape";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  // Build an icosahedron, then split each face twice for an even sphere
  const g = (1 + Math.sqrt(5)) / 2;
  const unit = v => { const n = Math.hypot(...v); return v.map(c => c / n); };
  const verts = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit);
  let faces = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  const middles = new Map();
  const middle = (a, b) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!middles.has(key)) middles.set(key, verts.push(unit(verts[a].map((c, i) => c + verts[b][i]))) - 1);
    return middles.get(key);
  };
  for (let i = 0; i < 2; i++) {
    faces = faces.flatMap(([a, b, c]) => {
      const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
  }
  const edges = [...new Set(faces.flatMap(([a, b, c]) =>
    [[a, b], [b, c], [c, a]].map(e => e.sort((x, y) => x - y).join())))].map(e => e.split(",").map(Number));

  let width, height, radius, color;
  let rotX = -0.35, rotY = 0, spinX = 0, spinY = 0, tiltX = 0, tiltY = 0;
  let mouse = null, drag = null;

  const readColor = () => (color = getComputedStyle(document.documentElement).getPropertyValue("--accent"));
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    radius = Math.min(width, height) * 0.36;
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5, cy = height * 0.56;
    const ax = rotX + tiltX, ay = rotY + tiltY;
    const points = verts.map(([x, y, z]) => {
      const x1 = x * Math.cos(ay) + z * Math.sin(ay);
      const z1 = z * Math.cos(ay) - x * Math.sin(ay);
      const y1 = y * Math.cos(ax) - z1 * Math.sin(ax);
      const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
      const scale = 3 / (3 - z2); // perspective
      const px = cx + x1 * radius * scale, py = cy + y1 * radius * scale;
      return { x: px, y: py, depth: (z2 + 1) / 2 };
    });

    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = 1;
    edges.forEach(([a, b]) => {
      const p = points[a], q = points[b];
      ctx.globalAlpha = 0.05 + (p.depth + q.depth) * 0.09;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    });
    points.forEach(p => {
      ctx.globalAlpha = 0.12 + p.depth * 0.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1 + p.depth, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  addEventListener("resize", resize);
  document.getElementById("theme").addEventListener("click", () => { readColor(); draw(); });
  readColor();
  resize();
  if (reduce) return; // still shape, no movement

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    mouse = { x: e.clientX, y: e.clientY };
    if (drag) {
      spinY = (e.clientX - drag.x) * 0.005;
      spinX = -(e.clientY - drag.y) * 0.005;
      rotY += spinY;
      rotX += spinX;
      drag = { x: e.clientX, y: e.clientY };
    }
  });
  document.documentElement.addEventListener("pointerleave", () => (mouse = null));

  // Drag only from empty space, so text selection and buttons keep working
  const busy = "a, button, input, h1, h2, h3, p, li, dt, dd, .search, .project, .contact";
  addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest(busy)) return;
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY };
    document.documentElement.classList.add("dragging");
  });
  const release = () => { drag = null; document.documentElement.classList.remove("dragging"); };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("blur", release);

  (function frame() {
    if (!drag) {
      rotY += 0.0018 + spinY;
      rotX += spinX;
      spinX *= 0.94; // momentum fades out
      spinY *= 0.94;
    }
    const targetY = mouse ? (mouse.x / width - 0.5) * 0.7 : 0;
    const targetX = mouse ? -(mouse.y / height - 0.5) * 0.5 : 0;
    tiltY += (targetY - tiltY) * 0.05;
    tiltX += (targetX - tiltX) * 0.05;
    draw();
    requestAnimationFrame(frame);
  })();
})();
