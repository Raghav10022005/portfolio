// Theme: follows the system setting until the visitor picks one.
const root = document.documentElement;
const themeButton = document.getElementById("theme");
function setTheme(theme) {
  root.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "Light theme" : "Dark theme";
}
let saved = null;
try { saved = localStorage.getItem("theme"); } catch (e) {}
setTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
themeButton.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// Copy email
const copyButton = document.getElementById("copy");
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("raghavtiwari1002@gmail.com");
    copyButton.textContent = "Email copied";
  } catch (e) {
    copyButton.textContent = "Select the address above to copy";
  }
});

// Resume search: TF-IDF + cosine similarity over every [data-chunk] element.
const STOP = new Set("a an and are as at be been but by can did do does for from had has have how i in is it its me my now of on or tell that the this to was what when where which who with you your any about use used".split(" "));
const stem = w => w.length > 4 ? w.replace(/(ings?|ed|es|s)$/, "") : w.replace(/s$/, "");
const words = text => text.toLowerCase().match(/[a-z0-9²+]+/g) || [];
const tokens = text => words(text).filter(w => !STOP.has(w)).map(stem);

// "where do you work now" is mostly stop words, so map a few intents explicitly.
const INTENTS = [
  [/\b(now|current|currently)\b/i, "current"],
  [/\bwhere\b.*\bwork/i, "company"],
  [/\bbuil[dt]/i, "project"],
  [/\bbuil[dt]/i, "built"],
];

const chunks = [...document.querySelectorAll("[data-chunk]")].map(el => {
  // Leave the expandable stories and the demo out of the search text
  const copy = el.cloneNode(true);
  copy.querySelectorAll("details").forEach(n => n.remove());
  const parts = el.matches("p") ? [copy] : [...copy.querySelectorAll("h3, p, li, dt, dd")];
  const text = parts
    .filter(n => !n.closest(".pipeline") && !n.querySelector("a[href*='github.com']"))
    .map(n => n.textContent.trim().replace(/\.$/, ""))
    .join(". ") + ".";
  const title = el.dataset.chunk;
  return { el, title, text, terms: tokens(`${title} ${text} ${copy.textContent} ${el.dataset.keywords || ""}`) };
});

const df = {};
chunks.forEach(c => new Set(c.terms).forEach(t => df[t] = (df[t] || 0) + 1));
const idf = t => Math.log((chunks.length + 1) / ((df[t] || 0) + 1)) + 1;
function vector(terms) {
  const v = {};
  terms.forEach(t => v[t] = (v[t] || 0) + 1);
  for (const t in v) v[t] = (1 + Math.log(v[t])) * idf(t);
  return v;
}
const norm = v => Math.hypot(...Object.values(v)) || 1;
chunks.forEach(c => { c.vec = vector(c.terms); c.norm = norm(c.vec); });

function search(query) {
  const extra = INTENTS.filter(([re]) => re.test(query)).map(([, term]) => term);
  const terms = tokens(`${query} ${extra.join(" ")}`).filter(t => df[t]);
  if (!terms.length) return { terms, hits: [] };
  const q = vector(terms), qn = norm(q);
  const hits = chunks
    .map(c => ({ c, score: Object.keys(q).reduce((s, t) => s + q[t] * (c.vec[t] || 0), 0) / (qn * c.norm) }))
    .filter(h => h.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
  return { terms, hits };
}

function highlight(target, text, terms) {
  text.split(/([A-Za-z0-9²+]+)/).forEach(part => {
    if (terms.includes(stem(part.toLowerCase()))) {
      const m = document.createElement("mark");
      m.textContent = part;
      target.append(m);
    } else target.append(part);
  });
}

const results = document.getElementById("results");
const input = document.getElementById("q");
function render(query) {
  results.replaceChildren();
  if (!query.trim()) return;
  const { terms, hits } = search(query);
  if (!hits.length) {
    const p = document.createElement("p");
    p.textContent = "No passage matches that. Try a skill or project name such as FastAPI, PGVector or TenderCell.";
    results.append(p);
    return;
  }
  hits.forEach(({ c, score }) => {
    const box = document.createElement("article");
    box.className = "result";
    box.innerHTML = '<header><span></span><span class="score"></span></header><p></p><button type="button">Show on page</button>';
    box.querySelector("span").textContent = c.title;
    box.querySelector(".score").textContent = `similarity ${score.toFixed(2)}`;
    const shown = c.text.length > 240 ? c.text.slice(0, c.text.lastIndexOf(" ", 240)) + " …" : c.text;
    highlight(box.querySelector("p"), shown, terms);
    box.querySelector("button").addEventListener("click", () => {
      if (window.lenis) window.lenis.scrollTo(c.el, { offset: -innerHeight / 4 });
      else c.el.scrollIntoView({ block: "center" });
      c.el.classList.add("found");
      setTimeout(() => c.el.classList.remove("found"), 2500);
    });
    results.append(box);
  });
}
document.getElementById("ask").addEventListener("submit", e => { e.preventDefault(); render(input.value); });
document.querySelectorAll(".chips button").forEach(b =>
  b.addEventListener("click", () => { input.value = b.textContent; render(input.value); }));
document.getElementById("search").hidden = false;
