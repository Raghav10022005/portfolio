// RAG pipeline playground: a small demo of retrieve, rerank, answer.
// It runs in the browser on sample passages. It is not the real chatbot.
(() => {
  const root = document.getElementById("playground");
  if (!root) return;
  const passages = [
    "The chatbot answers questions about PDF, image and DOCX files.",
    "FastAPI endpoints handle document ingestion, retrieval and question answering.",
    "all-MiniLM-L6-v2 turns text into embeddings, and PGVector stores the vectors for semantic retrieval.",
    "A CrossEncoder reranks the retrieved passages so the most relevant ones come first.",
    "Groq vision models process images extracted from documents.",
    "Groq language models generate context-aware answers from the retrieved passages.",
  ];
  const STOP = new Set("a an and are do does for from how in is it of on or the to what which with".split(" "));
  const words = text => (text.toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter(w => !STOP.has(w))
    .map(w => w.replace(/(ing|ed|es|s)$/, ""));

  const docs = passages.map(words);
  const idf = t => Math.log((docs.length + 1) / (docs.filter(d => d.includes(t)).length + 1)) + 1;

  // Stage 1: fast and rough. Weighted count of shared words, favouring short passages.
  const retrieveScore = (q, d) =>
    [...new Set(q)].reduce((s, t) => s + d.filter(w => w === t).length * idf(t), 0) / Math.sqrt(d.length);

  // Stage 2: a closer look. How much of the question is covered, plus matching word pairs.
  const rerankScore = (q, d) => {
    const unique = [...new Set(q)];
    const covered = unique.filter(t => d.includes(t)).length / unique.length;
    const pairs = q.slice(1).filter((t, i) => d.some((w, j) => w === q[i] && d[j + 1] === t)).length;
    return covered + pairs * 0.25;
  };

  const list = root.querySelector(".passages");
  const status = root.querySelector(".status");
  const answer = root.querySelector(".answer");
  const steps = [...root.querySelectorAll(".stages li")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(done => setTimeout(done, reduce ? 0 : ms));
  let run = 0;

  const items = passages.map(text => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="text"></span><span class="value"></span>';
    li.querySelector(".text").textContent = text;
    list.append(li);
    return li;
  });

  // Re-order the list and slide each passage from its old place to its new one
  function reorder(order) {
    const before = new Map(items.map(li => [li, li.offsetTop]));
    order.forEach(i => list.append(items[i]));
    if (reduce) return;
    items.forEach(li => {
      const shift = before.get(li) - li.offsetTop;
      if (shift) li.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: 600, easing: "ease-in-out" });
    });
  }

  function stage(n, message) {
    steps.forEach((li, i) => li.classList.toggle("active", i === n));
    status.textContent = message;
  }

  async function play(question) {
    const mine = ++run; // a newer click cancels this run
    const q = words(question);
    answer.textContent = "";
    items.forEach((li, i) => {
      li.className = "";
      li.querySelector(".value").textContent = "";
      list.append(items[i]);
    });

    stage(0, "Retrieving: scoring every passage by shared words.");
    const first = docs.map((d, i) => ({ i, score: retrieveScore(q, d) })).sort((a, b) => b.score - a.score);
    await wait(500);
    if (mine !== run) return;
    reorder(first.map(r => r.i));
    const kept = first.slice(0, 3).filter(r => r.score > 0);
    first.forEach(r => {
      items[r.i].querySelector(".value").textContent = r.score.toFixed(2);
      items[r.i].classList.toggle("out", !kept.includes(r));
    });
    await wait(1600);
    if (mine !== run) return;

    stage(1, "Reranking: a closer second score for the passages that were kept.");
    const second = kept.map(r => ({ i: r.i, score: rerankScore(q, docs[r.i]) })).sort((a, b) => b.score - a.score);
    reorder([...second.map(r => r.i), ...first.filter(r => !kept.includes(r)).map(r => r.i)]);
    second.forEach(r => (items[r.i].querySelector(".value").textContent = r.score.toFixed(2)));
    await wait(1600);
    if (mine !== run) return;

    stage(2, "Answering: this demo quotes the top passage. The real chatbot writes a reply with a language model.");
    items[second[0].i].classList.add("best");
    answer.textContent = passages[second[0].i];
  }

  root.querySelectorAll(".questions button").forEach(button =>
    button.addEventListener("click", () => {
      root.querySelectorAll(".questions button").forEach(b => b.setAttribute("aria-pressed", b === button));
      play(button.firstChild.textContent);
    }));
})();
