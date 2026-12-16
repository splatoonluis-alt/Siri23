
const API_URL = "https://stiri24.splatoonluis.workers.dev/publish";
const ARTICLES_URL = "https://splatoonluis-alt.github.io/Siri23/data/articles.json";

const articlesEl = document.querySelector("#articles");
const emptyEl = document.querySelector("#empty");
const statusEl = document.querySelector("#status");
const articleDialog = document.querySelector("#articleDialog");
const publishDialog = document.querySelector("#publishDialog");
const publishButton = document.querySelector("#publishButton");

let articles = [];
let activeCategory = "Toate";

const escapeHTML = value =>
  String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

function render() {
  const shown = articles.filter(article =>
    activeCategory === "Toate" ||
    article.category === activeCategory
  );

  articlesEl.innerHTML = shown.map(article => {
    const index = articles.indexOf(article);

    const media = article.images?.[0]
      ? `<img src="${escapeHTML(article.images[0])}" alt="">`
      : `<div class="placeholder-image"></div>`;

    return `
      <article class="card" tabindex="0"
        role="button" data-index="${index}">
        ${media}
        <div class="card-content">
          <span class="tag">${escapeHTML(article.category)}</span>
          <h2>${escapeHTML(article.title)}</h2>
          <p class="excerpt">
            ${escapeHTML(String(article.body || "").replace(/\s+/g, " ").slice(0, 150))}
          </p>
          <p class="meta">
            De ${escapeHTML(article.author || "Redacția")}
            · ${escapeHTML(article.date || "")}
          </p>
        </div>
      </article>
    `;
  }).join("");

  emptyEl.hidden = shown.length !== 0;
}

function openArticle(index) {
  const article = articles[index];
  if (!article) return;

  const gallery = article.images?.length
    ? `<div class="detail-gallery">
        ${article.images.map(src =>
          `<img src="${escapeHTML(src)}" alt="Imagine din articol">`
        ).join("")}
      </div>`
    : "";

  document.querySelector("#articleDetail").innerHTML = `
    <span class="tag">${escapeHTML(article.category)}</span>
    <h2>${escapeHTML(article.title)}</h2>
    <p class="meta">${escapeHTML(article.date || "")}</p>
    ${gallery}
    <p class="detail-body">${escapeHTML(article.body)}</p>
    <div class="author-line">
      <span>Publicat de</span>
      <strong>@${escapeHTML(article.author || "Redacția")}</strong>
    </div>
  `;

  articleDialog.showModal();
}

async function loadArticles() {
  const response = await fetch(
    ARTICLES_URL + "?t=" + Date.now(),
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Eroare la încărcarea articolelor: " + response.status);
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Fișierul articles.json nu conține o listă validă.");
  }

  articles = data;
  render();

  console.log("Siri23: articole încărcate:", articles.length);
}

// Deschiderea articolelor
articlesEl.addEventListener("click", event => {
  const card = event.target.closest("[data-index]");
  if (card) openArticle(Number(card.dataset.index));
});

articlesEl.addEventListener("keydown", event => {
  if (
    (event.key === "Enter" || event.key === " ") &&
    event.target.matches("[data-index]")
  ) {
    event.preventDefault();
    openArticle(Number(event.target.dataset.index));
  }
});

// Filtre categorii
document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;

    document.querySelectorAll(".filter").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    render();
  });
});

// Ferestre
document.querySelector("#openPublish").addEventListener("click", () => {
  publishDialog.showModal();
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.close).close();
  });
});

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

// Anul curent
document.querySelector("#year").textContent = new Date().getFullYear();

// Citire imagini
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Nu am putut citi imaginea."));

    reader.readAsDataURL(file);
  });
}

// Publicare
document.querySelector("#publishForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);
  const files = [...document.querySelector("#images").files];
  const errorEl = document.querySelector("#formError");

  errorEl.textContent = "";
  statusEl.textContent = "";

  if (files.length > 3) {
    errorEl.textContent = "Poți atașa maximum 3 imagini.";
    return;
  }

  if (files.some(file =>
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )) {
    errorEl.textContent = "Folosește imagini JPG, PNG sau WebP.";
    return;
  }

  if (files.some(file => file.size > 2 * 1024 * 1024)) {
    errorEl.textContent = "Fiecare imagine trebuie să aibă maximum 2 MB.";
    return;
  }

  publishButton.disabled = true;
  publishButton.textContent = "Se publică...";

  try {
    const images = await Promise.all(files.map(readImage));

    const payload = {
      author: String(formData.get("author") || "").trim(),
      title: String(formData.get("title") || "").trim(),
      category: String(formData.get("category") || ""),
      body: String(formData.get("body") || "").trim(),
      images
    };

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(
        result.details || result.error ||
        `Eroare server: ${response.status}`
      );
    }

    form.reset();
    publishDialog.close();

    statusEl.textContent = "Știrea a fost publicată!";

    // Reîncarcă articolele din GitHub
    await loadArticles();

  } catch (error) {
    console.error("Siri23:", error);
    errorEl.textContent =
      error.message || "Publicarea nu a reușit.";
  } finally {
    publishButton.disabled = false;
    publishButton.textContent = "Publică știrea";
  }
});

// Încărcarea inițială
loadArticles().catch(error => {
  console.error("Siri23 loading error:", error);

  statusEl.textContent =
    "Nu s-au putut încărca știrile. Verifică articles.json.";

  emptyEl.hidden = false;
});
