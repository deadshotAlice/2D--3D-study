import "./style.css";
import { createExpoScene } from "./scene.js";

const hero = document.querySelector("#hero-2d");
const expoRoot = document.querySelector("#expo-root");
const canvas = document.querySelector("#webgl-canvas");
const enterButton = document.querySelector("#enter-expo");
const topEnterButton = document.querySelector("#top-enter");
const exitButton = document.querySelector("#exit-expo");
const detailPanel = document.querySelector("#detail-panel");
const closeDetailButton = document.querySelector("#close-detail");
const progressBar = document.querySelector("#progress-bar");
const progressLabel = document.querySelector("#progress-label");

const detailKicker = document.querySelector("#detail-kicker");
const detailTitle = document.querySelector("#detail-title");
const detailDescription = document.querySelector("#detail-description");

let expo = null;
let isInExpo = false;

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

  expoRoot.classList.remove("is-active");
  expoRoot.setAttribute("aria-hidden", "true");
  expo?.exit();
}

enterButton.addEventListener("click", enterExpo);
topEnterButton.addEventListener("click", enterExpo);
exitButton.addEventListener("click", exitExpo);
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
