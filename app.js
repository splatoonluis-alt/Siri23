const API_URL = "https://stiri24.splatoonluis.workers.dev/publish";
const articlesEl = document.querySelector("#articles");
const emptyEl = document.querySelector("#empty");
const statusEl = document.querySelector("#status");
const articleDialog = document.querySelector("#articleDialog");
const publishDialog = document.querySelector("#publishDialog");
const publishButton = document.querySelector("#publishButton");
let articles = [];
let activeCategory = "Toate";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

function render() {
  const shown = articles.filter(a => activeCategory === "Toate" || a.category === activeCategory);
  articlesEl.innerHTML = shown.map(a => {
    const index = articles.indexOf(a);
    const media = a.images?.[0]
      ? `<img src="${escapeHTML(a.images[0])}" alt="">`
      : `<div class="placeholder-image"></div>`;
    return `<article class="card" tabindex="0" role="button" data-index="${index}">
      ${media}<div class="card-content"><span class="tag">${escapeHTML(a.category)}</span>
      <h2>${escapeHTML(a.title)}</h2><p class="excerpt">${escapeHTML(String(a.body || "").replace(/\\s+/g," ").slice(0,150))}</p>
      <p class="meta">De ${escapeHTML(a.author || "Redacția")} · ${escapeHTML(a.date || "")}</p></div></article>`;
  }).join("");
  emptyEl.hidden = shown.length !== 0;
}

function openArticle(index) {
  const a = articles[index];
  if (!a) return;
  const gallery = a.images?.length
    ? `<div class="detail-gallery">${a.images.map(src => `<img src="${escapeHTML(src)}" alt="Imagine din articol">`).join("")}</div>`
    : "";
  document.querySelector("#articleDetail").innerHTML = `
    <span class="tag">${escapeHTML(a.category)}</span><h2>${escapeHTML(a.title)}</h2>
    <p class="meta">${escapeHTML(a.date || "")}</p>${gallery}
    <p class="detail-body">${escapeHTML(a.body)}</p>
    <div class="author-line"><span>Publicat de</span><strong>@${escapeHTML(a.author || "Redacția")}</strong></div>`;
  articleDialog.showModal();
}

async function loadArticles() {
  const response = await fetch("data/articles.json", {cache:"no-store"});
  if (!response.ok) throw new Error("Nu s-a putut încărca lista de știri.");
  const data = await response.json();
  articles = Array.isArray(data) ? data : [];
  render();
}

articlesEl.addEventListener("click", e => {
  const card = e.target.closest("[data-index]");
  if (card) openArticle(Number(card.dataset.index));
});
articlesEl.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-index]")) {
    e.preventDefault(); openArticle(Number(e.target.dataset.index));
  }
});

document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  activeCategory = button.dataset.category;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  render();
}));
document.querySelector("#openPublish").addEventListener("click", () => publishDialog.showModal());
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => document.getElementById(b.dataset.close).close()));
document.querySelectorAll("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
document.querySelector("#year").textContent = new Date().getFullYear();

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Nu am putut citi o imagine."));
    reader.readAsDataURL(file);
  });
}

document.querySelector("#publishForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const fd = new FormData(form);
  const files = [...document.querySelector("#images").files];
  const errorEl = document.querySelector("#formError");
  errorEl.textContent = "";

  if (files.length > 3) { errorEl.textContent = "Poți atașa maximum 3 imagini."; return; }
  if (files.some(f => !["image/jpeg","image/png","image/webp"].includes(f.type))) {
    errorEl.textContent = "Folosește imagini JPG, PNG sau WebP."; return;
  }
  if (files.some(f => f.size > 2 * 1024 * 1024)) {
    errorEl.textContent = "Fiecare imagine trebuie să aibă maximum 2 MB."; return;
  }

  publishButton.disabled = true;
  publishButton.textContent = "Se publică…";
  try {
    const images = await Promise.all(files.map(readImage));
    const payload = {
      author: String(fd.get("author") || "").trim(),
      title: String(fd.get("title") || "").trim(),
      category: String(fd.get("category") || ""),
      body: String(fd.get("body") || "").trim(),
      images
    };

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
      throw new Error(result.error || `Eroare de la server (${response.status}).`);
    }

    form.reset();
    publishDialog.close();
    statusEl.textContent = "Știrea a fost salvată în GitHub! GitHub Pages o va afișa după finalizarea actualizării automate.";
    try { await loadArticles(); } catch (_) {}
  } catch (error) {
    errorEl.textContent = error.message || "Publicarea nu a reușit. Încearcă din nou.";
  } finally {
    publishButton.disabled = false;
    publishButton.textContent = "Publică știrea";
  }
});

loadArticles().catch(() => {
  statusEl.textContent = "Nu s-au putut încărca știrile. Verifică data/articles.json.";
  emptyEl.hidden = false;
});
