import { WEDDING_DATA } from "./content.js";

// =========================================================
// STATE
// =========================================================
let readingScale = Number(localStorage.getItem("ok26_scale") || 1);
let rawSelectedFile = null;
let processedDataUrl = null;
let isCloudConfigured = false;
const LOCAL_GALLERY_KEY = "ok26_local_memories";

// =========================================================
// DOM REFS
// =========================================================
const splash = document.getElementById("splash");
const enterBtn = document.getElementById("enterBtn");
const reopenSplashBtn = document.getElementById("reopenSplashBtn");
const appShell = document.getElementById("appShell");

const navTabs = document.querySelectorAll(".nav-tab");
const tabPanels = document.querySelectorAll(".tab-panel");
const quickPills = document.querySelectorAll("[data-jump]");

const fontDownBtn = document.getElementById("fontDownBtn");
const fontUpBtn = document.getElementById("fontUpBtn");
const countdownPill = document.getElementById("countdownPill");

const ministersList = document.getElementById("ministersList");
const serviceList = document.getElementById("serviceList");
const hymnsContainer = document.getElementById("hymnsContainer");
const scriptureContainer = document.getElementById("scriptureContainer");

// Camera elements
const takePhotoBtn = document.getElementById("takePhotoBtn");
const pickPhotoBtn = document.getElementById("pickPhotoBtn");
const cameraCaptureInput = document.getElementById("cameraCaptureInput");
const galleryPickInput = document.getElementById("galleryPickInput");
const camPreviewWrap = document.getElementById("camPreviewWrap");
const camPreviewImg = document.getElementById("camPreviewImg");
const stampToggle = document.getElementById("stampToggle");
const guestNameInput = document.getElementById("guestNameInput");
const guestWishInput = document.getElementById("guestWishInput");
const cancelPhotoBtn = document.getElementById("cancelPhotoBtn");
const uploadPhotoBtn = document.getElementById("uploadPhotoBtn");
const camStatusBanner = document.getElementById("camStatusBanner");
const galleryGrid = document.getElementById("galleryGrid");
const galleryCount = document.getElementById("galleryCount");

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
  splash.classList.remove("is-hidden");
  document.body.classList.add("splash-active");
}

enterBtn.addEventListener("click", openApp);
reopenSplashBtn.addEventListener("click", showSplash);

// If returning within the same session (e.g., from qr.html), allow instant access if hash is set
if (window.location.hash && window.location.hash !== "#cover") {
  openApp();
}

// =========================================================
// NAVIGATION TABS
// =========================================================
function switchTab(tabName, scrollTargetId = null) {
  navTabs.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === tabName);
  });
  tabPanels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `panel-${tabName}`);
  });

  if (scrollTargetId) {
    requestAnimationFrame(() => {
      const el = document.getElementById(scrollTargetId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

navTabs.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

quickPills.forEach((pill) => {
  pill.addEventListener("click", () => switchTab(pill.dataset.jump));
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
  readingScale -= 0.1;
  applyFontScale();
});

fontUpBtn.addEventListener("click", () => {
  readingScale += 0.1;
  applyFontScale();
});

applyFontScale();

// =========================================================
// COUNTDOWN BADGE
// =========================================================
function updateCountdown() {
  const target = new Date(WEDDING_DATA.isoDate).getTime();
  const now = Date.now();
  const diff = target - now;

  if (diff <= 0 && diff > -86400000) {
    countdownPill.textContent = "Today Is the Day! • Celebrating Forever in Christ";
    return;
  }
  if (diff <= -86400000) {
    countdownPill.textContent = "Joined in Holy Matrimony • 8th December 2026";
    return;
  }

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) {
    countdownPill.textContent = `${days} day${days === 1 ? "" : "s"}, ${hours} hr${hours === 1 ? "" : "s"} to #OKtillforever'26`;
  } else {
    const mins = Math.floor((diff % 3600000) / 60000);
    countdownPill.textContent = `${hours} hr${hours === 1 ? "" : "s"}, ${mins} min to Holy Matrimony`;
  }
}

updateCountdown();
setInterval(updateCountdown, 60000);

// =========================================================
// RENDER: MINISTERS, ORDER OF SERVICE, HYMNS, RSVP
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
      (name) => `
      <div class="minister-item">
        <span class="minister-dot"></span>
        <span>${escapeHtml(name)}</span>
      </div>`
    )
    .join("");
}

function renderHymnHtml(hymn) {
  return `
    <article id="hymn-${hymn.id}" class="hymn-card">
      <span class="hymn-badge">${escapeHtml(hymn.badge)}</span>
      <h3 class="hymn-title">${escapeHtml(hymn.title)}</h3>
      ${hymn.stanzas
        .map(
          (stanza) => `
        <div class="stanza ${stanza.isChorus ? "is-chorus" : ""}">
          <span class="stanza-label">${escapeHtml(stanza.label)}</span>
          ${stanza.lines.map((l) => `<div>${escapeHtml(l)}</div>`).join("")}
        </div>`
        )
        .join("")}
    </article>`;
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

function renderOrderOfService() {
  serviceList.innerHTML = WEDDING_DATA.orderOfService
    .map((item, idx) => {
      let bodyHtml = "";
      if (item.hymnId) {
        const hymn = WEDDING_DATA.hymns.find((h) => h.id === item.hymnId);
        if (hymn) {
          bodyHtml = `
            <div style="margin-top: 10px;">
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

      return `
        <div class="service-item ${idx === 1 ? "is-open" : ""}">
          <button class="service-trigger" type="button" aria-expanded="${idx === 1 ? "true" : "false"}">
            <span class="service-num">${escapeHtml(item.number)}</span>
            <span class="service-meta">
              <div class="service-title">${escapeHtml(item.title)}</div>
              <div class="service-sub">${escapeHtml(item.subtitle || item.summary)}</div>
            </span>
            <svg class="service-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>
          <div class="service-body">${bodyHtml}</div>
        </div>`;
    })
    .join("");

  serviceList.querySelectorAll(".service-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const card = trigger.closest(".service-item");
      const willOpen = !card.classList.contains("is-open");
      card.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  });

  serviceList.querySelectorAll("[data-open-hymn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab("hymns", `hymn-${btn.dataset.openHymn}`);
    });
  });
}

function renderHymnsAndScripture() {
  hymnsContainer.innerHTML = WEDDING_DATA.hymns.map(renderHymnHtml).join("");

  const scriptureItem = WEDDING_DATA.orderOfService.find((i) => i.category === "scripture");
  if (scriptureItem && scriptureItem.blocks) {
    scriptureContainer.innerHTML = `<div style="font-size: calc(0.96rem * var(--reading-scale));">${scriptureItem.blocks
      .map(renderBlockHtml)
      .join("")}</div>`;
  }
}

// =========================================================
// WEDDING CAM (CLIENT COMPRESSION + SUPABASE + GOOGLE DRIVE)
// =========================================================
function showCamStatus(message, type = "info") {
  camStatusBanner.textContent = message;
  camStatusBanner.className = `status-banner is-show is-${type}`;
}

function clearCamStatus() {
  camStatusBanner.className = "status-banner";
  camStatusBanner.textContent = "";
}

function processImageFile(file, withStamp = true) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const MAX_DIM = 1440;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        if (withStamp) {
          const pad = Math.round(Math.min(width, height) * 0.032);
          const fontSize = Math.max(18, Math.round(width * 0.026));
          ctx.save();
          // Subtle bottom gradient bar for legibility
          const grad = ctx.createLinearGradient(0, height - pad * 3.2, 0, height);
          grad.addColorStop(0, "rgba(7, 44, 33, 0)");
          grad.addColorStop(1, "rgba(7, 44, 33, 0.58)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, height - pad * 3.2, width, pad * 3.2);

          ctx.font = `600 ${fontSize}px Georgia, serif`;
          ctx.fillStyle = "#eedec0";
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText("#OKtillforever'26  •  08.12.2026", width - pad, height - pad * 0.85);
          ctx.restore();
        }

        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleFileSelected(file) {
  if (!file) return;
  rawSelectedFile = file;
  clearCamStatus();
  try {
    processedDataUrl = await processImageFile(file, stampToggle.checked);
    camPreviewImg.src = processedDataUrl;
    camPreviewWrap.classList.add("has-photo");
  } catch (err) {
    showCamStatus(err.message || "Could not process photo.", "error");
  }
}

takePhotoBtn.addEventListener("click", () => cameraCaptureInput.click());
pickPhotoBtn.addEventListener("click", () => galleryPickInput.click());

cameraCaptureInput.addEventListener("change", (e) => handleFileSelected(e.target.files?.[0]));
galleryPickInput.addEventListener("change", (e) => handleFileSelected(e.target.files?.[0]));

stampToggle.addEventListener("change", async () => {
  if (!rawSelectedFile) return;
  processedDataUrl = await processImageFile(rawSelectedFile, stampToggle.checked);
  camPreviewImg.src = processedDataUrl;
});

function resetComposer() {
  rawSelectedFile = null;
  processedDataUrl = null;
  cameraCaptureInput.value = "";
  galleryPickInput.value = "";
  camPreviewImg.removeAttribute("src");
  camPreviewWrap.classList.remove("has-photo");
}

cancelPhotoBtn.addEventListener("click", () => {
  resetComposer();
  clearCamStatus();
});

function getLocalMemories() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_GALLERY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalMemory(memory) {
  const list = getLocalMemories();
  list.unshift(memory);
  // Keep local demo cache light
  localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(list.slice(0, 12)));
}

function renderGallery(items) {
  if (!items || items.length === 0) {
    galleryCount.textContent = "0 Moments";
    galleryGrid.innerHTML = `
      <div class="card empty-gallery" style="grid-column: 1 / -1;">
        Be the first guest to snap and share a moment from <strong>#OKtillforever'26</strong>!
      </div>`;
    return;
  }

  galleryCount.textContent = `${items.length} Moment${items.length === 1 ? "" : "s"}`;
  galleryGrid.innerHTML = items
    .map(
      (item) => `
      <article class="memory-card">
        <img src="${escapeHtml(item.image_url)}" alt="Wedding moment by ${escapeHtml(item.guest_name || "Guest")}" loading="lazy" />
        <div class="memory-caption">
          <strong>${escapeHtml(item.guest_name || "Wedding Guest")}</strong>
          ${item.wish ? `<p>${escapeHtml(item.wish)}</p>` : ""}
        </div>
      </article>`
    )
    .join("");
}

async function loadGallery() {
  try {
    const res = await fetch("/api/photos");
    if (!res.ok) throw new Error("API unavailable");
    const data = await res.json();
    if (data.configured) {
      isCloudConfigured = true;
      renderGallery(data.photos || []);
      return;
    }
  } catch {
    // Running locally or env vars not set yet — use local preview mode
  }
  isCloudConfigured = false;
  renderGallery(getLocalMemories());
}

uploadPhotoBtn.addEventListener("click", async () => {
  if (!processedDataUrl) return;
  const guestName = guestNameInput.value.trim() || "Wedding Guest";
  const wish = guestWishInput.value.trim();

  uploadPhotoBtn.disabled = true;
  uploadPhotoBtn.textContent = "Uploading...";
  clearCamStatus();

  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: processedDataUrl,
        guestName,
        wish,
      }),
    });

    if (res.ok) {
      const result = await res.json();
      if (result.configured) {
        const driveNote = result.driveBackedUp ? " & backed up to Google Drive" : "";
        showCamStatus(`Memory shared to the live album${driveNote}!`, "success");
        resetComposer();
        guestWishInput.value = "";
        await loadGallery();
        return;
      }
    }

    // Fallback: local browser preview mode before Supabase/Vercel is connected
    saveLocalMemory({
      id: Date.now(),
      guest_name: guestName,
      wish,
      image_url: processedDataUrl,
      created_at: new Date().toISOString(),
    });
    showCamStatus(
      "Saved in Local Preview Mode! Once deployed to Vercel with your Supabase & Google Drive keys, every guest photo syncs live to both.",
      "info"
    );
    resetComposer();
    guestWishInput.value = "";
    renderGallery(getLocalMemories());
  } catch {
    saveLocalMemory({
      id: Date.now(),
      guest_name: guestName,
      wish,
      image_url: processedDataUrl,
      created_at: new Date().toISOString(),
    });
    showCamStatus(
      "Saved in Local Preview Mode! Connect Supabase & Google Drive on Vercel (see SETUP.md) to enable live cloud sync.",
      "info"
    );
    resetComposer();
    guestWishInput.value = "";
    renderGallery(getLocalMemories());
  } finally {
    uploadPhotoBtn.disabled = false;
    uploadPhotoBtn.textContent = "Share to Album";
  }
});

// =========================================================
// INIT
// =========================================================
renderMinisters();
renderOrderOfService();
renderHymnsAndScripture();
loadGallery();
