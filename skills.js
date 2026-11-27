// Skill filter: click a skill to highlight the experience and projects that mention it.
(() => {
  // Other wording that counts as the same skill
  const ALIASES = {
    "llms": ["llm", "language model"],
    "rag": ["rag", "retrieval-augmented"],
    "vector embeddings": ["embeddings"],
    "semantic retrieval": ["semantic retrieval", "semantic search"],
    "reranking": ["rerank"],
    "document intelligence": ["document processing", "document ingestion"],
    "rest apis": ["rest api", "fastapi endpoints"],
  };
  const cards = [...document.querySelectorAll("#experience .role, #projects .project")];
  const texts = cards.map(card => {
    const copy = card.cloneNode(true);
    copy.querySelectorAll(".playground, a").forEach(n => n.remove());
    return copy.textContent.toLowerCase();
  });
  const matches = name => {
    const terms = ALIASES[name.toLowerCase()] || [name.toLowerCase()];
    const patterns = terms.map(t => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    return cards.filter((_, i) => patterns.some(p => p.test(texts[i])));
  };

  const bar = document.createElement("div");
  bar.className = "filterbar";
  bar.hidden = true;
  bar.innerHTML = '<span role="status"></span><button type="button" class="next">Next match</button><button type="button" class="clear">Clear</button>';
  document.body.append(bar);

  let active = null, found = [], position = 0;
  const show = card => {
    if (window.lenis) window.lenis.scrollTo(card, { offset: -100 });
    else card.scrollIntoView({ block: "start" });
  };
  function clear() {
    cards.forEach(c => c.classList.remove("dim", "match"));
    active?.setAttribute("aria-pressed", "false");
    active = null;
    bar.hidden = true;
  }
  function select(button, name) {
    if (active === button) return clear();
    clear();
    active = button;
    button.setAttribute("aria-pressed", "true");
    found = matches(name);
    position = 0;
    cards.forEach(c => {
      c.classList.remove("pre");
      c.classList.add(found.includes(c) ? "match" : "dim");
    });
    bar.querySelector("span").textContent = `${name}: ${found.length} ${found.length === 1 ? "match" : "matches"}`;
    bar.querySelector(".next").hidden = found.length < 2;
    bar.hidden = false;
    show(found[0]);
  }

  // Turn each skill that appears somewhere above into a button; the rest stay as text
  document.querySelectorAll(".skills dd").forEach(dd => {
    const names = dd.textContent.split(",").map(s => s.trim());
    dd.textContent = "";
    names.forEach(name => {
      const label = name.charAt(0).toUpperCase() + name.slice(1);
      let node;
      if (matches(name).length) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "skill";
        node.setAttribute("aria-pressed", "false");
        node.addEventListener("click", () => select(node, label));
      } else {
        node = document.createElement("span");
        node.className = "skill plain";
      }
      node.textContent = label;
      dd.append(node, " ");
    });
  });
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = "Select an outlined skill to see where I used it.";
  document.querySelector(".skills").before(hint);
  // Keep the hint and list together in the second grid column
  const column = document.createElement("div");
  hint.before(column);
  column.append(hint, document.querySelector(".skills"));

  bar.querySelector(".next").addEventListener("click", () => show(found[(position = (position + 1) % found.length)]));
  bar.querySelector(".clear").addEventListener("click", clear);
  addEventListener("keydown", e => { if (e.key === "Escape" && active) clear(); });
})();
