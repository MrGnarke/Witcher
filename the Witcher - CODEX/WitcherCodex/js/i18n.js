// Lightweight translation layer. UI strings live in data/translations.json.
window.CodexI18n = (() => {
  let translations = {};
  const savedLanguage = localStorage.getItem("codex-language");
  let language = ["pl", "en", "pt"].includes(savedLanguage) ? savedLanguage : "pl";

  async function load() {
    const response = await fetch("data/translations.json");
    if (!response.ok) throw new Error("Could not load translations");
    const all = await response.json();
    translations = all;
  }

  function t(key) {
    return translations[language]?.[key] || translations.pl?.[key] || key;
  }

  function setLanguage(nextLanguage) {
    if (!translations[nextLanguage]) return;
    language = nextLanguage;
    localStorage.setItem("codex-language", language);
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
      element.setAttribute("aria-label", t(element.dataset.i18nAria));
    });
    document.querySelectorAll("[data-lang]").forEach((button) => {
      const active = button.dataset.lang === language;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    window.dispatchEvent(new CustomEvent("languagechange", { detail: { language } }));
  }

  function getLanguage() {
    return language;
  }

  function localize(value) {
    if (!value || typeof value !== "object") return value || "";
    return value[language] || value.pl || value.en || "";
  }

  return { load, t, setLanguage, getLanguage, localize };
})();
