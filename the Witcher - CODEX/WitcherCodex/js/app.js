(() => {
  const app = document.querySelector("#app");
  const modal = document.querySelector("#monster-modal");
  const modalContent = document.querySelector("#modal-content");
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");

  let monsters = [];
  let alchemyItems = [];
  let equipmentItems = [];
  let atlasEntries = [];
  let characterEntries = [];
  let usedFallback = false;
  let alchemyFallback = false;
  let equipmentFallback = false;

  const sectionDefinitions = [
    { id: "encyclopedia", icon: "I", title: "nav_encyclopedia" },
    { id: "bestiary", icon: "B", title: "nav_bestiary" },
    { id: "atlas", icon: "A", title: "nav_atlas" },
    { id: "chronicles", icon: "K", title: "nav_chronicles" },
    { id: "alchemy", icon: "Al", title: "nav_alchemy" },
    { id: "equipment", icon: "E", title: "nav_equipment" },
    { id: "characters", icon: "C", title: "nav_characters" }
  ];

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderHome() {
    app.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">${escapeHtml(CodexI18n.t("hero_eyebrow"))}</p>
          <h1>${escapeHtml(CodexI18n.t("hero_title"))}</h1>
          <p class="hero-text">${escapeHtml(CodexI18n.t("hero_text"))}</p>
          <a class="primary-button" href="#bestiary">${escapeHtml(CodexI18n.t("hero_action"))}</a>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="medallion"><span>W</span></div>
          <div class="trail trail-one"></div>
          <div class="trail trail-two"></div>
        </div>
      </section>

      <section class="home-section">
        <div class="section-heading">
          <span></span>
          <h2>${escapeHtml(CodexI18n.t("sections_title"))}</h2>
          <span></span>
        </div>
        <div class="section-grid">
          ${sectionDefinitions.map((section) => `
            <a class="section-card" href="#${section.id}">
              <span class="section-sigil">${section.icon}</span>
              <h3>${escapeHtml(CodexI18n.t(section.title))}</h3>
              <span class="card-arrow" aria-hidden="true">›</span>
            </a>
          `).join("")}
        </div>
      </section>

      <section class="development-banner">
        <div class="banner-rune" aria-hidden="true">✦</div>
        <div>
          <h2>${escapeHtml(CodexI18n.t("development_title"))}</h2>
          <p>${escapeHtml(CodexI18n.t("development_text"))}</p>
        </div>
      </section>
    `;
  }

  function monsterCategory(monster) {
    return CodexI18n.localize(monster.category);
  }

  function monsterName(monster) {
    return CodexI18n.localize(monster.name);
  }

  function renderBestiary() {
    const categories = [...new Set(monsters.map(monsterCategory).filter(Boolean))].sort();
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_bestiary"))}</p>
        <h1>${escapeHtml(CodexI18n.t("bestiary_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("bestiary_intro"))}</p>
      </section>

      <section class="bestiary-tools" aria-label="Filtry bestiariusza">
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input id="monster-search" type="search" placeholder="${escapeHtml(CodexI18n.t("search_placeholder"))}">
        </label>
        <label class="category-field">
          <select id="category-filter" aria-label="${escapeHtml(CodexI18n.t("all_categories"))}">
            <option value="">${escapeHtml(CodexI18n.t("all_categories"))}</option>
            ${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}
          </select>
        </label>
      </section>

      ${usedFallback ? `<p class="data-notice">${escapeHtml(CodexI18n.t("fallback_notice"))}</p>` : ""}
      <p class="result-count" id="result-count"></p>
      <div class="monster-grid" id="monster-grid"></div>
    `;

    const search = document.querySelector("#monster-search");
    const filter = document.querySelector("#category-filter");
    search.addEventListener("input", applyFilters);
    filter.addEventListener("change", applyFilters);
    applyFilters();
  }

  function applyFilters() {
    const query = (document.querySelector("#monster-search")?.value || "").trim().toLowerCase();
    const category = document.querySelector("#category-filter")?.value || "";
    const filtered = monsters.filter((monster) => {
      const matchesName = monsterName(monster).toLowerCase().includes(query);
      const matchesCategory = !category || monsterCategory(monster) === category;
      return matchesName && matchesCategory;
    });

    const grid = document.querySelector("#monster-grid");
    const count = document.querySelector("#result-count");
    if (count) count.textContent = `${filtered.length} ${CodexI18n.t("results")}`;
    if (!grid) return;
    grid.innerHTML = filtered.map((monster) => `
      <article class="monster-card" tabindex="0" role="button" data-monster-id="${escapeHtml(monster.id)}" aria-label="${escapeHtml(monsterName(monster))}">
        <div class="monster-image">
          <img src="${escapeHtml(monster.image)}" alt="${escapeHtml(monsterName(monster))}">
          <span>${escapeHtml(monsterCategory(monster))}</span>
        </div>
        <div class="monster-card-body">
          <h2>${escapeHtml(monsterName(monster))}</h2>
          <p>${escapeHtml(CodexI18n.localize(monster.description))}</p>
          <button type="button" data-monster-id="${escapeHtml(monster.id)}">
            ${escapeHtml(CodexI18n.t("open_section"))} <span aria-hidden="true">›</span>
          </button>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll("[data-monster-id]").forEach((element) => {
      const open = () => openMonster(element.dataset.monsterId);
      element.addEventListener("click", open);
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function openMonster(id) {
    const monster = monsters.find((item) => item.id === id);
    if (!monster) return;
    const vulnerabilities = CodexI18n.localize(monster.vulnerabilities);
    modalContent.innerHTML = `
      <div class="modal-grid">
        <div class="modal-image">
          <img src="${escapeHtml(monster.image)}" alt="${escapeHtml(monsterName(monster))}">
        </div>
        <div class="modal-body">
          <p class="eyebrow">${escapeHtml(monsterCategory(monster))}</p>
          <h2 id="modal-title">${escapeHtml(monsterName(monster))}</h2>
          <h3>${escapeHtml(CodexI18n.t("description"))}</h3>
          <p>${escapeHtml(CodexI18n.localize(monster.description))}</p>
          <h3>${escapeHtml(CodexI18n.t("occurrence"))}</h3>
          <p>${escapeHtml(CodexI18n.localize(monster.occurrence))}</p>
          <h3>${escapeHtml(CodexI18n.t("vulnerable"))}</h3>
          <ul>${(Array.isArray(vulnerabilities) ? vulnerabilities : []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        </div>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close").focus();
  }

  function catalogName(item) {
    return CodexI18n.localize(item.name);
  }

  function catalogCategory(item) {
    return CodexI18n.localize(item.category);
  }

  function renderAlchemy() {
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_alchemy"))}</p>
        <h1>${escapeHtml(CodexI18n.t("alchemy_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("alchemy_intro"))}</p>
      </section>
      <section class="bestiary-tools" aria-label="${escapeHtml(CodexI18n.t("nav_alchemy"))}">
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input id="catalog-search" type="search" placeholder="${escapeHtml(CodexI18n.t("search_item"))}">
        </label>
        <label class="category-field">
          <select id="catalog-filter" aria-label="${escapeHtml(CodexI18n.t("all_types"))}">
            <option value="">${escapeHtml(CodexI18n.t("all_types"))}</option>
            ${[...new Set(alchemyItems.map(catalogCategory).filter(Boolean))].sort().map((category) =>
              `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
            ).join("")}
          </select>
        </label>
      </section>
      ${alchemyFallback ? `<p class="data-notice">${escapeHtml(CodexI18n.t("fallback_notice"))}</p>` : ""}
      <p class="result-count" id="result-count"></p>
      <div class="catalog-grid" id="catalog-grid"></div>
    `;

    document.querySelector("#catalog-search").addEventListener("input", applyAlchemyFilter);
    document.querySelector("#catalog-filter").addEventListener("change", applyAlchemyFilter);
    applyAlchemyFilter();
  }

  function applyAlchemyFilter() {
    const query = (document.querySelector("#catalog-search")?.value || "").trim().toLowerCase();
    const category = document.querySelector("#catalog-filter")?.value || "";
    const filtered = alchemyItems.filter((item) =>
      catalogName(item).toLowerCase().includes(query) &&
      (!category || catalogCategory(item) === category)
    );
    const count = document.querySelector("#result-count");
    if (count) count.textContent = `${filtered.length} ${CodexI18n.t("results")}`;
    const grid = document.querySelector("#catalog-grid");
    if (!grid) return;

    grid.innerHTML = filtered.map((item) => `
      <article class="catalog-card" tabindex="0" role="button" data-alchemy-id="${escapeHtml(item.id)}">
        <div class="catalog-sigil" aria-hidden="true">A</div>
        <div class="catalog-card-body">
          <p class="eyebrow">${escapeHtml(catalogCategory(item))}</p>
          <h2>${escapeHtml(catalogName(item))}</h2>
          <p>${escapeHtml(CodexI18n.localize(item.effect))}</p>
          <button type="button" data-alchemy-id="${escapeHtml(item.id)}">${escapeHtml(CodexI18n.t("open_section"))} <span>›</span></button>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll("[data-alchemy-id]").forEach((element) => {
      const open = () => openAlchemy(element.dataset.alchemyId);
      element.addEventListener("click", open);
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function openAlchemy(id) {
    const item = alchemyItems.find((entry) => entry.id === id);
    if (!item) return;
    const ingredients = CodexI18n.localize(item.ingredients);
    modalContent.innerHTML = `
      <div class="catalog-modal">
        <p class="eyebrow">${escapeHtml(catalogCategory(item))}</p>
        <h2 id="modal-title">${escapeHtml(catalogName(item))}</h2>
        <h3>${escapeHtml(CodexI18n.t("effect"))}</h3>
        <p>${escapeHtml(CodexI18n.localize(item.effect))}</p>
        <h3>${escapeHtml(CodexI18n.t("ingredients"))}</h3>
        <ul>${(Array.isArray(ingredients) ? ingredients : []).map((ingredient) => `<li>${escapeHtml(ingredient)}</li>`).join("")}</ul>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close").focus();
  }

  function renderEquipment() {
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_equipment"))}</p>
        <h1>${escapeHtml(CodexI18n.t("equipment_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("equipment_intro"))}</p>
      </section>
      <section class="bestiary-tools" aria-label="${escapeHtml(CodexI18n.t("nav_equipment"))}">
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input id="catalog-search" type="search" placeholder="${escapeHtml(CodexI18n.t("search_item"))}">
        </label>
        <label class="category-field">
          <select id="catalog-filter" aria-label="${escapeHtml(CodexI18n.t("all_types"))}">
            <option value="">${escapeHtml(CodexI18n.t("all_types"))}</option>
            ${[...new Set(equipmentItems.map((item) => CodexI18n.localize(item.type)).filter(Boolean))].sort().map((type) =>
              `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`
            ).join("")}
          </select>
        </label>
      </section>
      ${equipmentFallback ? `<p class="data-notice">${escapeHtml(CodexI18n.t("fallback_notice"))}</p>` : ""}
      <p class="result-count" id="result-count"></p>
      <div class="catalog-grid equipment-grid" id="catalog-grid"></div>
    `;

    document.querySelector("#catalog-search").addEventListener("input", applyEquipmentFilter);
    document.querySelector("#catalog-filter").addEventListener("change", applyEquipmentFilter);
    applyEquipmentFilter();
  }

  function applyEquipmentFilter() {
    const query = (document.querySelector("#catalog-search")?.value || "").trim().toLowerCase();
    const type = document.querySelector("#catalog-filter")?.value || "";
    const filtered = equipmentItems.filter((item) =>
      catalogName(item).toLowerCase().includes(query) &&
      (!type || CodexI18n.localize(item.type) === type)
    );
    const count = document.querySelector("#result-count");
    if (count) count.textContent = `${filtered.length} ${CodexI18n.t("results")}`;
    const grid = document.querySelector("#catalog-grid");
    if (!grid) return;

    grid.innerHTML = filtered.map((item) => `
      <article class="catalog-card equipment-card ${item.kind === "weapon" ? "weapon-card" : "armor-card"}" tabindex="0" role="button" data-equipment-id="${escapeHtml(item.id)}">
        ${item.image ? `<div class="equipment-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(catalogName(item))}"></div>` : `<div class="equipment-image equipment-placeholder">E</div>`}
        <div class="catalog-card-body">
          <p class="eyebrow">${escapeHtml(CodexI18n.localize(item.type))}</p>
          <h2>${escapeHtml(catalogName(item))}</h2>
          <p>${escapeHtml(CodexI18n.localize(item.effects || item.damage))}</p>
          <button type="button" data-equipment-id="${escapeHtml(item.id)}">${escapeHtml(CodexI18n.t("open_section"))} <span>›</span></button>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll("[data-equipment-id]").forEach((element) => {
      const open = () => openEquipment(element.dataset.equipmentId);
      element.addEventListener("click", open);
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function openEquipment(id) {
    const item = equipmentItems.find((entry) => entry.id === id);
    if (!item) return;
    const type = CodexI18n.localize(item.type);
    modalContent.innerHTML = `
      <div class="catalog-modal equipment-modal">
        ${item.image ? `<div class="modal-equipment-image${item.kind === "weapon" ? " weapon-art" : ""}"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(catalogName(item))}"></div>` : ""}
        <p class="eyebrow">${escapeHtml(type)}</p>
        <h2 id="modal-title">${escapeHtml(catalogName(item))}</h2>
        <dl>
          <div><dt>${escapeHtml(CodexI18n.t("category"))}</dt><dd>${escapeHtml(CodexI18n.localize(item.category))}</dd></div>
          <div><dt>${escapeHtml(CodexI18n.t("type"))}</dt><dd>${escapeHtml(type)}</dd></div>
          <div><dt>${escapeHtml(item.kind === "armor" ? CodexI18n.t("protection") : CodexI18n.t("damage"))}</dt><dd>${escapeHtml(CodexI18n.localize(item.damage || item.protection))}</dd></div>
          <div><dt>${escapeHtml(CodexI18n.t("effect"))}</dt><dd>${escapeHtml(CodexI18n.localize(item.effects))}</dd></div>
          ${item.weight ? `<div><dt>${escapeHtml(CodexI18n.t("weight"))}</dt><dd>${escapeHtml(item.weight)} kg</dd></div>` : ""}
          ${item.price ? `<div><dt>${escapeHtml(CodexI18n.t("price"))}</dt><dd>${escapeHtml(item.price)} crowns</dd></div>` : ""}
        </dl>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close").focus();
  }

  function renderAtlas() {
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_atlas"))}</p>
        <h1>${escapeHtml(CodexI18n.t("atlas_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("atlas_intro"))}</p>
      </section>
      <section class="bestiary-tools">
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input id="atlas-search" type="search" placeholder="${escapeHtml(CodexI18n.t("search_location"))}">
        </label>
      </section>
      ${atlasEntries.length ? "" : `<p class="empty-catalog">${escapeHtml(CodexI18n.t("empty_entries"))}</p>`}
      <p class="result-count" id="result-count"></p>
      <div class="catalog-grid atlas-grid" id="atlas-grid"></div>
    `;
    document.querySelector("#atlas-search").addEventListener("input", applyAtlasFilter);
    applyAtlasFilter();
  }

  function applyAtlasFilter() {
    const query = (document.querySelector("#atlas-search")?.value || "").trim().toLowerCase();
    const filtered = atlasEntries.filter((entry) => [
      CodexI18n.localize(entry.name),
      CodexI18n.localize(entry.category),
      CodexI18n.localize(entry.region)
    ].some((value) => String(value || "").toLowerCase().includes(query)));
    const count = document.querySelector("#result-count");
    const grid = document.querySelector("#atlas-grid");
    if (count) count.textContent = `${filtered.length} ${CodexI18n.t("results")}`;
    if (!grid) return;
    grid.innerHTML = filtered.map((entry) => `
      <article class="catalog-card atlas-card" tabindex="0" role="button" data-atlas-id="${escapeHtml(entry.id)}">
        ${entry.image ? `<div class="archive-image"><img src="${escapeHtml(entry.image)}" alt="${escapeHtml(CodexI18n.localize(entry.name))}"></div>` : `<div class="catalog-sigil" aria-hidden="true">A</div>`}
        <div class="catalog-card-body">
          <p class="eyebrow">${escapeHtml(CodexI18n.localize(entry.category))}</p>
          <h2>${escapeHtml(CodexI18n.localize(entry.name))}</h2>
          <p>${escapeHtml(CodexI18n.localize(entry.region))}</p>
          <button type="button">${escapeHtml(CodexI18n.t("open_section"))} <span>›</span></button>
        </div>
      </article>
    `).join("");
    grid.querySelectorAll("[data-atlas-id]").forEach((element) => {
      const open = () => openAtlasEntry(element.dataset.atlasId);
      element.addEventListener("click", open);
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function openAtlasEntry(id) {
    const entry = atlasEntries.find((item) => item.id === id);
    if (!entry) return;
    modalContent.innerHTML = `
      <div class="catalog-modal">
        ${entry.image ? `<div class="modal-equipment-image"><img src="${escapeHtml(entry.image)}" alt="${escapeHtml(CodexI18n.localize(entry.name))}"></div>` : ""}
        <p class="eyebrow">${escapeHtml(CodexI18n.localize(entry.category))}</p>
        <h2 id="modal-title">${escapeHtml(CodexI18n.localize(entry.name))}</h2>
        <h3>${escapeHtml(CodexI18n.t("region"))}</h3>
        <p>${escapeHtml(CodexI18n.localize(entry.region))}</p>
        <h3>${escapeHtml(CodexI18n.t("description"))}</h3>
        <p>${escapeHtml(CodexI18n.localize(entry.description))}</p>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close").focus();
  }

  function renderCharacters() {
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_characters"))}</p>
        <h1>${escapeHtml(CodexI18n.t("characters_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("characters_intro"))}</p>
      </section>
      <section class="bestiary-tools">
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input id="character-search" type="search" placeholder="${escapeHtml(CodexI18n.t("search_character"))}">
        </label>
      </section>
      ${characterEntries.length ? "" : `<p class="empty-catalog">${escapeHtml(CodexI18n.t("empty_entries"))}</p>`}
      <p class="result-count" id="result-count"></p>
      <div class="catalog-grid character-grid" id="character-grid"></div>
    `;
    document.querySelector("#character-search").addEventListener("input", applyCharacterFilter);
    applyCharacterFilter();
  }

  function applyCharacterFilter() {
    const query = (document.querySelector("#character-search")?.value || "").trim().toLowerCase();
    const filtered = characterEntries.filter((entry) => [
      CodexI18n.localize(entry.name),
      CodexI18n.localize(entry.aliases),
      CodexI18n.localize(entry.race),
      CodexI18n.localize(entry.affiliation)
    ].some((value) => String(value || "").toLowerCase().includes(query)));
    const count = document.querySelector("#result-count");
    const grid = document.querySelector("#character-grid");
    if (count) count.textContent = `${filtered.length} ${CodexI18n.t("results")}`;
    if (!grid) return;
    grid.innerHTML = filtered.map((entry) => `
      <article class="catalog-card character-card" tabindex="0" role="button" data-character-id="${escapeHtml(entry.id)}">
        ${entry.image ? `<div class="archive-image"><img src="${escapeHtml(entry.image)}" alt="${escapeHtml(CodexI18n.localize(entry.name))}"></div>` : `<div class="catalog-sigil" aria-hidden="true">C</div>`}
        <div class="catalog-card-body">
          <p class="eyebrow">${escapeHtml(CodexI18n.localize(entry.role))}</p>
          <h2>${escapeHtml(CodexI18n.localize(entry.name))}</h2>
          <p>${escapeHtml(CodexI18n.localize(entry.affiliation))}</p>
          <button type="button">${escapeHtml(CodexI18n.t("open_section"))} <span>›</span></button>
        </div>
      </article>
    `).join("");
    grid.querySelectorAll("[data-character-id]").forEach((element) => {
      const open = () => openCharacter(element.dataset.characterId);
      element.addEventListener("click", open);
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function openCharacter(id) {
    const entry = characterEntries.find((item) => item.id === id);
    if (!entry) return;
    const alias = CodexI18n.localize(entry.aliases);
    const affiliation = CodexI18n.localize(entry.affiliation);
    modalContent.innerHTML = `
      <div class="catalog-modal">
        ${entry.image ? `<div class="modal-equipment-image"><img src="${escapeHtml(entry.image)}" alt="${escapeHtml(CodexI18n.localize(entry.name))}"></div>` : ""}
        <p class="eyebrow">${escapeHtml(CodexI18n.localize(entry.category))}</p>
        <h2 id="modal-title">${escapeHtml(CodexI18n.localize(entry.name))}</h2>
        <dl class="character-details">
          ${alias ? `<div><dt>${escapeHtml(CodexI18n.t("alias"))}</dt><dd>${escapeHtml(alias)}</dd></div>` : ""}
          <div><dt>${escapeHtml(CodexI18n.t("race"))}</dt><dd>${escapeHtml(CodexI18n.localize(entry.race))}</dd></div>
          ${affiliation ? `<div><dt>${escapeHtml(CodexI18n.t("affiliation"))}</dt><dd>${escapeHtml(affiliation)}</dd></div>` : ""}
          <div><dt>${escapeHtml(CodexI18n.t("role"))}</dt><dd>${escapeHtml(CodexI18n.localize(entry.role))}</dd></div>
        </dl>
        <h3>${escapeHtml(CodexI18n.t("description"))}</h3>
        <p>${escapeHtml(CodexI18n.localize(entry.description))}</p>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close").focus();
  }

  const devLanguages = ["pl", "en", "pt"];

  function localizedFields(field, labelKey, multiline, required = true) {
    return `
      <fieldset class="localized-fields" data-localized-field="${field}">
        <legend>${escapeHtml(CodexI18n.t(labelKey))}</legend>
        <div class="localized-fields-grid">
          ${devLanguages.map((language) => `
            <label>
              <span>${language.toUpperCase()}</span>
              ${multiline
                ? `<textarea name="${field}_${language}" data-locale="${language}" rows="3" maxlength="5000" ${required ? "required" : ""}></textarea>`
                : `<input name="${field}_${language}" data-locale="${language}" type="text" maxlength="5000" ${required ? "required" : ""}>`}
            </label>
          `).join("")}
        </div>
        <p class="translation-status" aria-live="polite"></p>
      </fieldset>
    `;
  }

  function renderDevTools() {
    app.innerHTML = `
      <section class="page-header">
        <p class="eyebrow">${escapeHtml(CodexI18n.t("nav_devtools"))}</p>
        <h1>${escapeHtml(CodexI18n.t("dev_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("dev_description"))}</p>
      </section>
      <section class="dev-tools-panel">
        <p class="dev-safety-note">${escapeHtml(CodexI18n.t("dev_safety"))}</p>
        <form id="dev-entry-form">
          <label class="dev-kind-field">
            <span>${escapeHtml(CodexI18n.t("dev_kind"))}</span>
            <select id="dev-entry-kind">
              <option value="monster">${escapeHtml(CodexI18n.t("dev_monster"))}</option>
              <option value="armor">${escapeHtml(CodexI18n.t("dev_armor"))}</option>
              <option value="atlas">${escapeHtml(CodexI18n.t("nav_atlas"))}</option>
              <option value="character">${escapeHtml(CodexI18n.t("nav_characters"))}</option>
            </select>
          </label>

          <div class="dev-form-grid">
            ${localizedFields("Name", "dev_name", false)}
            ${localizedFields("Category", "dev_category", false)}
          </div>

          <div id="dev-monster-fields">
            <div class="dev-form-grid">
              ${localizedFields("Description", "dev_description_label", true)}
              ${localizedFields("Occurrence", "dev_occurrence", false)}
              ${localizedFields("Vulnerabilities", "dev_vulnerabilities", false)}
            </div>
          </div>

          <div id="dev-armor-fields" hidden>
            <div class="dev-form-grid">
              ${localizedFields("Type", "dev_type", false)}
              ${localizedFields("Protection", "dev_protection", true)}
              ${localizedFields("Effects", "dev_effects", true)}
              <label class="dev-single-field">
                <span>${escapeHtml(CodexI18n.t("dev_weight"))}</span>
                <input name="Weight" type="number" min="0" step="0.1">
              </label>
              <label class="dev-single-field">
                <span>${escapeHtml(CodexI18n.t("dev_price"))}</span>
                <input name="Price" type="number" min="0" step="1">
              </label>
            </div>
          </div>

          <div id="dev-atlas-fields" hidden>
            <div class="dev-form-grid">
              ${localizedFields("Region", "region", false)}
              ${localizedFields("Description", "dev_description_label", true)}
            </div>
          </div>

          <div id="dev-character-fields" hidden>
            <div class="dev-form-grid">
              ${localizedFields("Alias", "alias", false, false)}
              ${localizedFields("Race", "race", false)}
              ${localizedFields("Affiliation", "affiliation", false, false)}
              ${localizedFields("Role", "role", false)}
              ${localizedFields("Description", "dev_description_label", true)}
            </div>
          </div>

          <label class="dev-single-field image-path-field">
            <span>${escapeHtml(CodexI18n.t("dev_image"))}</span>
            <input name="ImageUrl" type="text">
          </label>
          <button class="primary-button dev-submit" id="dev-submit" type="submit">${escapeHtml(CodexI18n.t("dev_save"))}</button>
          <p class="dev-status" id="dev-status" role="status" aria-live="polite"></p>
        </form>
      </section>
    `;

    const form = document.querySelector("#dev-entry-form");
    const kindSelect = document.querySelector("#dev-entry-kind");
    const groups = {
      monster: document.querySelector("#dev-monster-fields"),
      armor: document.querySelector("#dev-armor-fields"),
      atlas: document.querySelector("#dev-atlas-fields"),
      character: document.querySelector("#dev-character-fields")
    };

    function updateDevFields() {
      Object.entries(groups).forEach(([kind, group]) => {
        const enabled = kindSelect.value === kind;
        group.hidden = !enabled;
        group.querySelectorAll("input, textarea").forEach((input) => {
          input.disabled = !enabled;
        });
      });
    }

    kindSelect.addEventListener("change", updateDevFields);
    updateDevFields();
    setupAutoTranslation();
    form.addEventListener("submit", saveDevEntry);
  }

  function setupAutoTranslation() {
    document.querySelectorAll("[data-localized-field]").forEach((fieldset) => {
      const inputs = [...fieldset.querySelectorAll("[data-locale]")];
      const status = fieldset.querySelector(".translation-status");
      let timeoutId;
      let requestId = 0;

      async function translateFrom(source) {
        const text = source.value.trim();
        if (!text) return;

        const targets = inputs.filter((input) =>
          input !== source && input.dataset.userEdited !== "true"
        );
        if (!targets.length) return;

        const currentRequestId = ++requestId;
        status.textContent = CodexI18n.t("dev_translating");
        status.classList.remove("error");

        const results = await Promise.all(targets.map(async (target) => {
          try {
            const result = await CodexApi.translate(text, target.dataset.locale);
            return { target, translation: result.translation };
          } catch (error) {
            return { target, error };
          }
        }));

        if (currentRequestId !== requestId) return;
        const failures = [];
        results.forEach((result) => {
          if (result.error) {
            failures.push(result.error.message);
          } else if (result.target.dataset.userEdited !== "true") {
            result.target.value = result.translation;
            result.target.dataset.autoTranslated = "true";
          }
        });

        if (failures.length) {
          status.textContent = `${CodexI18n.t("dev_translate_error")}: ${[...new Set(failures)].join("; ")}`;
          status.classList.add("error");
        } else {
          status.textContent = CodexI18n.t("dev_translated");
          status.classList.remove("error");
        }
      }

      inputs.forEach((input) => {
        input.dataset.userEdited = "false";
        input.dataset.autoTranslated = "false";
        input.addEventListener("input", () => {
          input.dataset.userEdited = "true";
          input.dataset.autoTranslated = "false";
          requestId += 1;
          window.clearTimeout(timeoutId);
          status.classList.remove("error");
          if (!input.value.trim()) status.textContent = "";
          timeoutId = window.setTimeout(() => translateFrom(input), 900);
        });
        input.addEventListener("blur", () => {
          window.clearTimeout(timeoutId);
          translateFrom(input);
        });
      });
    });
  }

  async function saveDevEntry(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const kind = document.querySelector("#dev-entry-kind").value;
    const status = document.querySelector("#dev-status");
    const submit = document.querySelector("#dev-submit");
    const localized = (field) => Object.fromEntries(
      devLanguages.map((language) => [
        `${field}${language.toUpperCase()}`,
        form.elements.namedItem(`${field}_${language}`).value.trim()
      ])
    );
    const value = (name) => form.elements.namedItem(name).value.trim();
    const payload = {
      ...localized("Name"),
      ...localized("Category"),
      ImageUrl: value("ImageUrl")
    };

    if (kind === "monster") {
      Object.assign(payload,
        localized("Description"),
        localized("Occurrence"),
        localized("Vulnerabilities")
      );
    } else if (kind === "armor") {
      Object.assign(payload,
        localized("Type"),
        localized("Protection"),
        localized("Effects"),
        {
          Weight: value("Weight") ? Number(value("Weight")) : null,
          Price: value("Price") ? Number(value("Price")) : null
        }
      );
    } else if (kind === "atlas") {
      Object.assign(payload, localized("Region"), localized("Description"));
    } else if (kind === "character") {
      Object.assign(payload,
        localized("Alias"),
        localized("Race"),
        localized("Affiliation"),
        localized("Role"),
        localized("Description")
      );
    }

    submit.disabled = true;
    submit.textContent = CodexI18n.t("dev_saving");
    status.textContent = "";
    status.classList.remove("error");

    try {
      const entry = await CodexApi.createEntry(kind, payload);
      if (kind === "monster") monsters.push(entry);
      else if (kind === "armor") equipmentItems.push(entry);
      else if (kind === "atlas") atlasEntries.push(entry);
      else if (kind === "character") characterEntries.push(entry);
      status.textContent = `${CodexI18n.t("dev_success")} ${CodexI18n.localize(entry.name)}`;
      form.reset();
      form.querySelectorAll("[data-locale]").forEach((input) => {
        input.dataset.userEdited = "false";
        input.dataset.autoTranslated = "false";
      });
      document.querySelector("#dev-entry-kind").value = kind;
      document.querySelector("#dev-entry-kind").dispatchEvent(new Event("change"));
    } catch (error) {
      console.error("Could not save Codex entry", error);
      status.textContent = `${CodexI18n.t("dev_error")}: ${error.message}`;
      status.classList.add("error");
    } finally {
      submit.disabled = false;
      submit.textContent = CodexI18n.t("dev_save");
    }
  }

  function closeMonster() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function renderPlaceholder(sectionId) {
    const section = sectionDefinitions.find((item) => item.id === sectionId);
    app.innerHTML = `
      <section class="placeholder-page">
        <div class="placeholder-sigil">${section?.icon || "?"}</div>
        <p class="eyebrow">${escapeHtml(CodexI18n.t(section?.title || "nav_home"))}</p>
        <h1>${escapeHtml(CodexI18n.t("coming_title"))}</h1>
        <p>${escapeHtml(CodexI18n.t("coming_text"))}</p>
        <a class="primary-button" href="#home">${escapeHtml(CodexI18n.t("nav_home"))}</a>
      </section>
    `;
  }

  function route() {
    const routeName = (location.hash.replace("#", "") || "home").toLowerCase();
    nav.querySelectorAll("[data-nav]").forEach((link) => {
      link.classList.toggle("active", link.dataset.nav === routeName);
    });
    if (routeName === "home") renderHome();
    else if (routeName === "bestiary") renderBestiary();
    else if (routeName === "atlas") renderAtlas();
    else if (routeName === "alchemy") renderAlchemy();
    else if (routeName === "equipment") renderEquipment();
    else if (routeName === "characters") renderCharacters();
    else if (routeName === "dev-tools") renderDevTools();
    else if (sectionDefinitions.some((section) => section.id === routeName)) renderPlaceholder(routeName);
    else renderHome();
    app.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  async function initialize() {
    await CodexI18n.load();
    CodexI18n.setLanguage(CodexI18n.getLanguage());

    try {
      const result = await CodexApi.getMonsters();
      monsters = result.monsters;
      usedFallback = result.isFallback;
    } catch (error) {
      console.error("Could not load monster data", error);
      monsters = [];
    }

    try {
      const result = await CodexApi.getAlchemy();
      alchemyItems = result.items;
      alchemyFallback = result.isFallback;
    } catch (error) {
      console.error("Could not load alchemy data", error);
      alchemyItems = [];
    }

    try {
      const result = await CodexApi.getEquipment();
      equipmentItems = result.items;
      equipmentFallback = result.isFallback;
    } catch (error) {
      console.error("Could not load equipment data", error);
      equipmentItems = [];
    }

    try {
      const result = await CodexApi.getAtlas();
      atlasEntries = result.entries;
    } catch (error) {
      console.error("Could not load atlas data", error);
      atlasEntries = [];
    }

    try {
      const result = await CodexApi.getCharacters();
      characterEntries = result.entries;
    } catch (error) {
      console.error("Could not load character data", error);
      characterEntries = [];
    }

    document.querySelectorAll("[data-lang]").forEach((button) => {
      button.addEventListener("click", () => {
        CodexI18n.setLanguage(button.dataset.lang);
        route();
      });
    });
    menuToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelector(".modal-close").addEventListener("click", closeMonster);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeMonster();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) closeMonster();
    });
    window.addEventListener("hashchange", route);
    route();
  }

  initialize();
})();
