"use strict";

document.documentElement.classList.add("js");
const translations = window.PORTFOLIO_I18N;
const languageButtons = [...document.querySelectorAll("[data-language]")];
let currentLanguage = "en";
let selectedFilter = "all";
const menu = document.querySelector(".menu-toggle");
const navigation = document.getElementById("navigation");
const mobile = window.matchMedia("(max-width: 800px)");

function closeMenu() {
  navigation.classList.remove("is-open");
  menu.setAttribute("aria-expanded", "false");
  updateMenuLabel();
}
function text(key, values = {}) {
  let value = translations[key]?.[currentLanguage] ?? translations[key]?.en ?? "";
  Object.entries(values).forEach(([name, replacement]) => {
    value = value.replaceAll(`{${name}}`, String(replacement));
  });
  return value;
}
function updateMenuLabel() {
  menu.setAttribute("aria-label", text(menu.getAttribute("aria-expanded") === "true" ? "closeMenu" : "openMenu"));
}
function syncMenu() {
  menu.hidden = !mobile.matches;
  closeMenu();
}
menu.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  navigation.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", String(open));
  updateMenuLabel();
});
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menu.focus();
  }
});
mobile.addEventListener("change", syncMenu);
syncMenu();

const tools = document.querySelector(".research-tools");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const researchCards = [...document.querySelectorAll(".research-card")];
const resultCount = document.getElementById("result-count");
tools.hidden = false;
function updateResults() {
  filterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.filter === selectedFilter)));
  let count = 0;
  researchCards.forEach((card) => {
    card.hidden = selectedFilter !== "all" && selectedFilter !== card.dataset.group;
    if (!card.hidden) count += 1;
  });
  resultCount.textContent = text(count === 1 ? "singleProjectCount" : "projectCount", { count });
}
filterButtons.forEach((button) => button.addEventListener("click", () => {
  selectedFilter = button.dataset.filter;
  updateResults();
}));

const dialog = document.getElementById("research-dialog");
let opener = null;
let currentCard = null;
function renderDialog(card) {
  dialog.querySelector("h2").textContent = card.querySelector("h3").textContent;
  const submission = card.querySelector(".submission").cloneNode(true);
  dialog.querySelector("#dialog-status").replaceChildren(...submission.childNodes);
  dialog.querySelector(".dialog-meta").textContent = `${card.querySelector(".card-category").textContent} · ${card.querySelector(".card-date").textContent}`;
  const content = [...card.querySelector(".research-details").children].map((node) => node.cloneNode(true));
  dialog.querySelector(".dialog-body").replaceChildren(...content);
}
if (typeof dialog.showModal === "function") {
  researchCards.forEach((card) => {
    const summary = card.querySelector("summary");
    summary.setAttribute("aria-haspopup", "dialog");
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      opener = summary;
      currentCard = card;
      renderDialog(card);
      document.body.classList.add("dialog-open");
      dialog.showModal();
    });
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    if (opener && opener.isConnected) opener.focus();
    currentCard = null;
  });
  dialog.addEventListener("click", (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

function setLanguage(language, { persist = false, updateUrl = false } = {}) {
  if (language !== "en" && language !== "zh") return;
  currentLanguage = language;
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = text(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", text(element.dataset.i18nAria));
  });
  document.title = text("pageTitle");
  document.querySelector('meta[name="description"]').content = text("pageDescription");
  languageButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.language === language)));
  updateMenuLabel();
  updateResults();
  researchCards.forEach((card) => card.querySelector("summary").setAttribute("aria-label", text("readDetailsLabel", { title: card.querySelector("h3").textContent })));
  if (dialog.open && currentCard) renderDialog(currentCard);
  if (persist) {
    try { window.localStorage.setItem("fengyu-wei-language", language); } catch { /* Switching also works with storage disabled. */ }
  }
  if (updateUrl) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", language);
      window.history.replaceState(null, "", url);
    } catch { /* Direct file previews may restrict history updates. */ }
  }
}

function preferredLanguage() {
  const requested = new URL(window.location.href).searchParams.get("lang");
  if (requested === "en" || requested === "zh") return requested;
  try {
    const saved = window.localStorage.getItem("fengyu-wei-language");
    if (saved === "en" || saved === "zh") return saved;
  } catch { /* Keep the English HTML fallback when storage is unavailable. */ }
  return "en";
}
languageButtons.forEach((button) => button.addEventListener("click", () => {
  setLanguage(button.dataset.language, { persist: true, updateUrl: true });
}));
setLanguage(preferredLanguage());
document.querySelector(".language-switch").hidden = false;
window.addEventListener("popstate", () => setLanguage(preferredLanguage()));

const sectionLinks = [...navigation.querySelectorAll('a[href^="#"]:not(.nav-contact)')];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach((link) => {
        if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-8% 0px -65% 0px", threshold: 0 });
  sectionLinks.forEach((link) => observer.observe(document.querySelector(link.hash)));
}
