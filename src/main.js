import "./style.css";
import { createExpoScene } from "./scene.js";
import { exhibits } from "./content.js";

const hero = document.querySelector("#hero-2d");
const expoRoot = document.querySelector("#expo-root");
const canvas = document.querySelector("#webgl-canvas");
const enterButton = document.querySelector("#enter-expo");
const topEnterButton = document.querySelector("#top-enter");
const exitButton = document.querySelector("#exit-expo");
const modeToggle = document.querySelector("#mode-toggle");
const modeToggleLabel = document.querySelector("#mode-toggle-label");
const galleryView = document.querySelector("#expo-2d-view");
const galleryGrid = document.querySelector("#gallery-grid");
const detailPanel = document.querySelector("#detail-panel");
const closeDetailButton = document.querySelector("#close-detail");
const progressBar = document.querySelector("#progress-bar");
const progressLabel = document.querySelector("#progress-label");

const detailKicker = document.querySelector("#detail-kicker");
const detailTitle = document.querySelector("#detail-title");
const detailDescription = document.querySelector("#detail-description");

let expo = null;
let isInExpo = false;
let expoMode = "3d";

function showDetail(item) {
  detailKicker.textContent = `EXHIBIT / ${item.id} — ${item.category}`;
  detailTitle.textContent = item.title;
  detailDescription.textContent = item.description;
  detailPanel.classList.add("is-open");
  detailPanel.setAttribute("aria-hidden", "false");
}

function hideDetail() {
  detailPanel.classList.remove("is-open");
  detailPanel.setAttribute("aria-hidden", "true");
}

function updateProgress(progress) {
  const percentage = Math.round(progress * 100);
  progressBar.style.width = `${percentage}%`;
  const section = Math.min(5, Math.floor(progress * 5) + 1);
  progressLabel.textContent = `${String(section).padStart(2, "0")} / 05`;
}

function build2DGallery() {
  galleryGrid.replaceChildren();

  for (const item of exhibits) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "gallery-card";
    card.style.setProperty("--card-accent", item.accent);
    card.setAttribute("aria-label", `查看 ${item.title} 展区详情`);

    const meta = document.createElement("span");
    meta.className = "gallery-card-meta";
    meta.textContent = `${item.id} / ${item.category}`;

    const artwork = document.createElement("span");
    artwork.className = "gallery-card-art";
    artwork.setAttribute("aria-hidden", "true");
    artwork.textContent = item.number;

    const title = document.createElement("strong");
    title.className = "gallery-card-title";
    title.textContent = item.title;

    const subtitle = document.createElement("span");
    subtitle.className = "gallery-card-subtitle";
    subtitle.textContent = item.subtitle;

    const footer = document.createElement("span");
    footer.className = "gallery-card-footer";
    const footerLabel = document.createElement("span");
    footerLabel.textContent = "EXPLORE EXHIBIT";
    const footerArrow = document.createElement("span");
    footerArrow.setAttribute("aria-hidden", "true");
    footerArrow.textContent = "↗";
    footer.append(footerLabel, footerArrow);

    card.append(meta, artwork, title, subtitle, footer);
    card.addEventListener("click", () => showDetail(item));
    galleryGrid.append(card);
  }
}

function setExpoMode(nextMode) {
  if (!isInExpo || !expo || nextMode === expoMode) return;

  expoMode = nextMode;
  const is2D = expoMode === "2d";
  expoRoot.classList.toggle("is-2d", is2D);
  galleryView.setAttribute("aria-hidden", String(!is2D));
  modeToggle.setAttribute("aria-pressed", String(is2D));
  modeToggle.setAttribute(
    "aria-label",
    is2D ? "切换到三维视图" : "切换到二维视图"
  );
  modeToggleLabel.textContent = is2D ? "切换到 3D" : "切换到 2D";
  expo.setMode(expoMode);
}

function enterExpo() {
  if (isInExpo) return;
  isInExpo = true;

  if (!expo) {
    try {
      expo = createExpoScene(canvas, {
        onSelect: showDetail,
        onProgress: updateProgress
      });
    } catch (error) {
      console.error(error);
      alert("当前浏览器无法创建 WebGL 场景。请尝试更新浏览器或开启硬件加速。");
      isInExpo = false;
      return;
    }
  }

  expoMode = "3d";
  expoRoot.classList.remove("is-2d");
  galleryView.setAttribute("aria-hidden", "true");
  modeToggle.setAttribute("aria-pressed", "false");
  modeToggle.setAttribute("aria-label", "切换到二维视图");
  modeToggleLabel.textContent = "切换到 2D";
  expoRoot.classList.add("is-active");
  expoRoot.setAttribute("aria-hidden", "false");
  hero.classList.add("is-leaving");
  expo.enter();
  window.setTimeout(() => {
    hero.hidden = true;
  }, 720);
}

function exitExpo() {
  if (!isInExpo) return;
  isInExpo = false;
  hideDetail();

  hero.hidden = false;
  requestAnimationFrame(() => {
    hero.classList.remove("is-leaving");
  });

  expoRoot.classList.remove("is-active", "is-2d");
  expoRoot.setAttribute("aria-hidden", "true");
  galleryView.setAttribute("aria-hidden", "true");
  expoMode = "3d";
  modeToggle.setAttribute("aria-pressed", "false");
  modeToggle.setAttribute("aria-label", "切换到二维视图");
  modeToggleLabel.textContent = "切换到 2D";
  expo?.exit();
}

build2DGallery();

enterButton.addEventListener("click", enterExpo);
topEnterButton.addEventListener("click", enterExpo);
exitButton.addEventListener("click", exitExpo);
modeToggle.addEventListener("click", () => {
  setExpoMode(expoMode === "3d" ? "2d" : "3d");
});
closeDetailButton.addEventListener("click", hideDetail);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (detailPanel.classList.contains("is-open")) {
      hideDetail();
    } else if (isInExpo) {
      exitExpo();
    }
  }
});

// Respect reduced-motion preference by avoiding the long camera transition.
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reduce-motion");
}
