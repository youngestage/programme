import { WEDDING_DATA } from "./content.js?v=22";

// =========================================================
// STATE
// =========================================================
let readingScale = Number(localStorage.getItem("ok26_scale") || 1);
let activeHymnKey = "great-is-thy-faithfulness";

// =========================================================
// DOM REFS
// =========================================================
const splash = document.getElementById("splash");
const enterBtn = document.getElementById("enterBtn");
const reopenSplashBtn = document.getElementById("reopenSplashBtn");
const appShell = document.getElementById("appShell");

const navTabs = document.querySelectorAll(".nav-tab");
const navIndicator = document.querySelector(".nav-indicator");
const tabPanels = document.querySelectorAll(".tab-panel");

const fontDownBtn = document.getElementById("fontDownBtn");
const fontUpBtn = document.getElementById("fontUpBtn");

const ministersList = document.getElementById("ministersList");
const serviceList = document.getElementById("serviceList");
const hymnSelector = document.getElementById("hymnSelector");
const hymnsReader = document.getElementById("hymnsReader");

// =========================================================
// HAPTICS (Android / supported mobile devices)
// =========================================================
function haptic(pattern = 8) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

// =========================================================
// SPLASH SCREEN
// =========================================================
function openApp() {
  splash.classList.add("is-hidden");
  document.body.classList.remove("splash-active");
  appShell.classList.add("is-visible");
  sessionStorage.setItem("ok26_entered", "1");
}

function showSplash() {
  haptic(8);
  splash.classList.remove("is-hidden");
  document.body.classList.add("splash-active");
}

enterBtn.addEventListener("pointerdown", () => haptic(10));
enterBtn.addEventListener("click", () => {
  enterBtn.classList.add("is-pressed");
  haptic([14, 32, 22]);
  setTimeout(() => {
    enterBtn.classList.remove("is-pressed");
    openApp();
  }, 150);
});

if (reopenSplashBtn) {
  reopenSplashBtn.addEventListener("click", showSplash);
}

if (window.location.hash && window.location.hash !== "#cover") {
  openApp();
}

// =========================================================
// NAVIGATION TABS
// =========================================================
function switchTab(tabName) {
  let activeIndex = 0;
  navTabs.forEach((btn, idx) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle("is-active", isActive);
    if (isActive) activeIndex = idx;
  });
  if (navIndicator) {
    navIndicator.style.transform = `translateX(${activeIndex * 100}%)`;
  }
  tabPanels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `panel-${tabName}`);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    haptic(8);
    switchTab(btn.dataset.tab);
  });
});

// =========================================================
// READING FONT SCALE (A- / A+)
// =========================================================
function applyFontScale() {
  readingScale = Math.min(1.35, Math.max(0.85, Number(readingScale.toFixed(2))));
  document.documentElement.style.setProperty("--reading-scale", String(readingScale));
  localStorage.setItem("ok26_scale", String(readingScale));
}

fontDownBtn.addEventListener("click", () => {
  haptic(6);
  readingScale -= 0.1;
  applyFontScale();
});

fontUpBtn.addEventListener("click", () => {
  haptic(6);
  readingScale += 0.1;
  applyFontScale();
});

applyFontScale();

// =========================================================
// RENDER: MINISTERS, ORDER OF SERVICE & HYMNBOOK
// =========================================================
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMinisters() {
  ministersList.innerHTML = WEDDING_DATA.ministers
    .map(
      (name) =>
        `<span class="roll-name"><span class="roll-sep" aria-hidden="true">✦</span><span>${escapeHtml(name)}</span></span>`
    )
    .join("");
}

function renderBlockHtml(block) {
  if (block.type === "heading") {
    return `<h4 class="liturgy-heading">${escapeHtml(block.text)}</h4>`;
  }
  if (block.type === "paragraph") {
    return `<p class="liturgy-p">${escapeHtml(block.text)}</p>`;
  }
  if (block.type === "quote") {
    return `<blockquote class="liturgy-quote">${escapeHtml(block.text)}</blockquote>`;
  }
  if (block.type === "note") {
    return `<div class="liturgy-note">${escapeHtml(block.text)}</div>`;
  }
  if (block.type === "dialogue") {
    return `
      <div class="dialogue-row ${block.highlight ? "is-highlight" : ""}">
        <span class="dialogue-speaker">${escapeHtml(block.speaker)}</span>
        <div>${escapeHtml(block.text)}</div>
      </div>`;
  }
  if (block.type === "scripture") {
    return `
      <div class="scripture-ref">${escapeHtml(block.reference)}</div>
      ${block.verses
        .map(
          (item) => `
        <p class="verse-line">
          <span class="verse-num">${escapeHtml(item.v)}</span>${escapeHtml(item.t)}
        </p>`
        )
        .join("")}`;
  }
  return "";
}

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function renderOrderOfService() {
  serviceList.innerHTML = WEDDING_DATA.orderOfService
    .map((item, idx) => {
      const roman = ROMAN_NUMERALS[idx] || item.number;
      let bodyHtml = "";
      if (item.hymnId) {
        const hymn = WEDDING_DATA.hymns.find((h) => h.id === item.hymnId);
        if (hymn) {
          bodyHtml = `
            <div style="margin-top: 8px;">
              ${hymn.stanzas
                .map(
                  (s) => `
                <div class="stanza ${s.isChorus ? "is-chorus" : ""}">
                  <span class="stanza-label">${escapeHtml(s.label)}</span>
                  ${s.lines.map((l) => `<div>${escapeHtml(l)}</div>`).join("")}
                </div>`
                )
                .join("")}
              <button class="btn-link-hymn" data-open-hymn="${hymn.id}" type="button">
                Open in Full Hymns View &rarr;
              </button>
            </div>`;
        }
      } else if (item.blocks) {
        bodyHtml = item.blocks.map(renderBlockHtml).join("");
      }

      const isExpandable =
        Boolean(item.hymnId) ||
        (Array.isArray(item.blocks) &&
          !(item.blocks.length === 1 && item.blocks[0].type === "note"));

      if (!isExpandable) {
        return `
          <div class="service-item is-static">
            <div class="service-row-static">
              <span class="service-num">${roman}</span>
              <span class="service-meta">
                <div class="service-title">${escapeHtml(item.title)}</div>
                <div class="service-sub">${escapeHtml(item.subtitle || item.summary)}</div>
              </span>
            </div>
          </div>`;
      }

      return `
        <div class="service-item">
          <button class="service-trigger" type="button" aria-expanded="false">
            <span class="service-num">${roman}</span>
            <span class="service-meta">
              <div class="service-title">${escapeHtml(item.title)}</div>
              <div class="service-sub">${escapeHtml(item.subtitle || item.summary)}</div>
            </span>
            <!-- Iconsax: arrow-down-1 -->
            <svg class="service-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19.92 8.95 13.4 15.47c-.77.77-2.03.77-2.8 0L4.08 8.95"/>
            </svg>
          </button>
          <div class="service-body">${bodyHtml}</div>
        </div>`;
    })
    .join("");

  serviceList.querySelectorAll(".service-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      haptic(6);
      const card = trigger.closest(".service-item");
      const willOpen = !card.classList.contains("is-open");
      card.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  });

  serviceList.querySelectorAll("[data-open-hymn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      haptic(8);
      activeHymnKey = btn.dataset.openHymn;
      renderHymnsAndScripture();
      switchTab("hymns");
    });
  });
}

const HYMNBOOK_ITEMS = [
  { key: "great-is-thy-faithfulness", shortLabel: "Hymn I" },
  { key: "to-god-be-the-glory", shortLabel: "Hymn II" },
  { key: "showers-of-blessing", shortLabel: "Hymn III" },
  { key: "scripture", shortLabel: "Ephesians 5" },
];

function renderHymnsAndScripture() {
  const currentIdx = Math.max(
    0,
    HYMNBOOK_ITEMS.findIndex((i) => i.key === activeHymnKey)
  );

  hymnSelector.innerHTML = HYMNBOOK_ITEMS.map(
    (item) => `
    <button
      class="hymn-pill ${item.key === activeHymnKey ? "is-active" : ""}"
      data-hymn-key="${item.key}"
      type="button"
      role="tab"
      aria-selected="${item.key === activeHymnKey ? "true" : "false"}"
    >${item.shortLabel}</button>`
  ).join("");

  hymnSelector.querySelectorAll(".hymn-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      haptic(6);
      activeHymnKey = btn.dataset.hymnKey;
      renderHymnsAndScripture();
    });
  });

  const prevItem = currentIdx > 0 ? HYMNBOOK_ITEMS[currentIdx - 1] : null;
  const nextItem =
    currentIdx < HYMNBOOK_ITEMS.length - 1 ? HYMNBOOK_ITEMS[currentIdx + 1] : null;

  const navFooterHtml = `
    <div class="hymnbook-nav">
      ${
        prevItem
          ? `<button class="hymnbook-nav-btn" data-nav-key="${prevItem.key}" type="button">&larr; ${prevItem.shortLabel}</button>`
          : `<span></span>`
      }
      ${
        nextItem
          ? `<button class="hymnbook-nav-btn" data-nav-key="${nextItem.key}" type="button">${nextItem.shortLabel} &rarr;</button>`
          : `<span></span>`
      }
    </div>`;

  if (activeHymnKey === "scripture") {
    const scriptureItem = WEDDING_DATA.orderOfService.find((i) => i.category === "scripture");
    const bodyHtml = scriptureItem?.blocks ? scriptureItem.blocks.map(renderBlockHtml).join("") : "";
    hymnsReader.innerHTML = `
      <div class="hymnbook-header">
        <span class="hymn-badge">Scripture Reading • VI</span>
        <h3 class="hymn-title">Ephesians 5:20–33</h3>
      </div>
      <div style="font-family: var(--font-serif); font-size: calc(1.12rem * var(--reading-scale)); line-height: 1.72;">
        ${bodyHtml}
      </div>
      ${navFooterHtml}`;
  } else {
    const hymn =
      WEDDING_DATA.hymns.find((h) => h.id === activeHymnKey) || WEDDING_DATA.hymns[0];
    hymnsReader.innerHTML = `
      <div class="hymnbook-header">
        <span class="hymn-badge">${escapeHtml(hymn.badge)}</span>
        <h3 class="hymn-title">${escapeHtml(hymn.title)}</h3>
      </div>
      <div class="hymn-stanzas">
        ${hymn.stanzas
          .map(
            (stanza) => `
          <div class="stanza ${stanza.isChorus ? "is-chorus" : ""}">
            <span class="stanza-label">${escapeHtml(stanza.label)}</span>
            ${stanza.lines.map((l) => `<div>${escapeHtml(l)}</div>`).join("")}
          </div>`
          )
          .join("")}
      </div>
      ${navFooterHtml}`;
  }

  hymnsReader.querySelectorAll("[data-nav-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      haptic(6);
      activeHymnKey = btn.dataset.navKey;
      renderHymnsAndScripture();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

// =========================================================
// INIT
// =========================================================
renderMinisters();
renderOrderOfService();
renderHymnsAndScripture();
