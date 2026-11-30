
1.完成大部分元素抓取喵。<br>

下为AI解读喵。<br>
# main.js 逐段解读

`main.js` 是"总控台"：它拿 DOM、管状态、创建 3D 场景，并把用户操作分发给 `scene.js` 和 2D 画廊。

结构上可以分成四块：

1. 抓 DOM 元素
2. 定义三个界面状态
3. 定义各种操作函数
4. 绑定事件

---

## 1. 导入与 DOM 引用（main.js:1-22）

```js
import "./style.css";
import { createExpoScene } from "./scene.js";
import { exhibits } from "./content.js";
```

- 引入 CSS，Vite 会把它注入页面。
- `createExpoScene` 是 3D 引擎入口。
- `exhibits` 是 15 条展品数据。

随后用 `document.querySelector` 抓取所有需要操作的节点：

| 变量 | 对应元素 | 用途 |
| --- | --- | --- |
| `hero` | `#hero-2d` | 首页 2D 大屏 |
| `expoRoot` | `#expo-root` | 整个 3D 展厅层 |
| `canvas` | `#webgl-canvas` | WebGL 画布 |
| `enterButton` / `topEnterButton` | 两个"进入 3D 展厅"按钮 | 进入展厅 |
| `exitButton` | `#exit-expo` | 返回首页 |
| `modeToggle` / `modeToggleLabel` | 2D/3D 切换按钮 | 切换视图 |
| `galleryView` / `galleryGrid` | 2D 画廊容器 | 展示 DOM 卡片 |
| `detailPanel` / `closeDetailButton` | 详情面板 | 显示展品详情 |
| `progressBar` / `progressLabel` | 底部进度条 | 显示滚动进度 |
| `detailKicker` / `detailTitle` / `detailDescription` | 详情面板文字 | 填充内容 |

> 这些元素在 `index.html` 里都是事先写好的，`main.js` 只负责改文字、加类名。

---

## 2. 三个状态变量（main.js:24-26）

```js
let expo = null;       // 3D 场景控制器，第一次进入时才创建
let isInExpo = false;  // 当前是否在展厅里
let expoMode = "3d";   // 当前是 3D 还是 2D
```

`expo` 延迟创建（懒加载）是有意为之：首页不需要 WebGL，等用户点"进入"再初始化，首屏更轻。

---

## 3. 详情面板（main.js:28-39）

```js
function showDetail(item) { ... }
function hideDetail() { ... }
```

`showDetail` 把展品数据填进面板：

- `detailKicker`：`EXHIBIT / 01 — AI / ASSISTANT`
- `detailTitle`：标题
- `detailDescription`：中文描述

然后加上 `is-open` 类（CSS 里负责淡入和位移），并把 `aria-hidden` 设为 `false`。

`hideDetail` 做相反的事。注意它不改文字，只隐藏，所以下次打开会覆盖。

---

## 4. 滚动进度（main.js:41-46）

```js
const percentage = Math.round(progress * 100);
progressBar.style.width = `${percentage}%`;
const section = Math.min(5, Math.floor(progress * 5) + 1);
progressLabel.textContent = `${String(section).padStart(2, "0")} / 05`;
```

- `progress` 来自 `scene.js` 的 `onProgress`，范围 `0 ~ 1`。
- 进度条宽度直接映射成百分比。
- 展厅共 5 行（15 个展品 ÷ 3 列），所以把 `0 ~ 1` 切成 5 段，显示 `01 / 05 ~ 05 / 05`。
- `padStart(2, "0")` 保证是两位数。

CSS 里进度条有 `transition: width .12s linear`，所以数值变化会很顺滑。

---

## 5. 构建 2D 画廊（main.js:48-88）

`build2DGallery()` 用原生 DOM API 生成 15 张卡片，每张结构如下：

```
button.gallery-card
├── span.gallery-card-meta      01 / AI / ASSISTANT
├── span.gallery-card-art       01（大号数字）
├── strong.gallery-card-title   Sidekick
├── span.gallery-card-subtitle  A smarter way to build.
└── span.gallery-card-footer    EXPLORE EXHIBIT ↗
```

两个值得注意的细节：

1. **主题色通过 CSS 变量传入**

   ```js
   card.style.setProperty("--card-accent", item.accent);
   ```

   CSS 里用 `var(--card-accent)` 画光晕、边框和数字颜色。这样每个卡片颜色不同，但样式规则只写一份。

2. **点击直接调用 `showDetail(item)`**

   ```js
   card.addEventListener("click", () => showDetail(item));
   ```

   2D 画廊和 3D 场景共用同一个详情面板。

`galleryGrid.replaceChildren()` 先清空，保证重复调用不会叠加卡片。

---

## 6. 2D / 3D 切换（main.js:90-104）

```js
function setExpoMode(nextMode) {
  if (!isInExpo || !expo || nextMode === expoMode) return;
  ...
}
```

流程：

1. 更新 `expoMode`。
2. 给 `expoRoot` 加/去 `is-2d` 类。
   - CSS 里 `is-2d` 会隐藏 canvas、显示 `#expo-2d-view`。
3. 更新 `aria-hidden`、`aria-pressed`、`aria-label` 和按钮文字。
4. 调用 `expo.setMode(...)`，让 3D 场景把相机抬起/落下，并暂停交互。

因为滚动值在 `scene.js` 里没有重置，所以从 2D 切回 3D 会回到原来的位置。

---

## 7. 进入展厅（main.js:106-137）

```js
function enterExpo() {
  if (isInExpo) return;
  isInExpo = true;
  ...
}
```

步骤：

1. 防重复进入。
2. 如果 `expo` 还不存在，调用 `createExpoScene(canvas, callbacks)`：
   - `onSelect: showDetail`：3D 里点卡片 → 打开详情。
   - `onProgress: updateProgress`：滚动 → 更新进度条。
   - 用 `try/catch` 包住，因为 WebGL 创建可能失败（老浏览器、关闭硬件加速）。
3. 重置为 3D 模式，显示 `expoRoot`。
4. 给 `hero` 加 `is-leaving` 类，触发 2D 首页淡出动画。
5. 调用 `expo.enter()`，相机飞入。
6. 720ms 后把 `hero.hidden = true`，彻底移出布局。

> 720ms 是配合 CSS 里 `transition: .65s` 的淡出时间，等动画基本结束再隐藏。

---

## 8. 退出展厅（main.js:139-157）

```js
function exitExpo() {
  if (!isInExpo) return;
  ...
}
```

步骤：

1. 关闭详情面板。
2. 取消 `hero.hidden`，让首页重新参与布局。
3. 用 `requestAnimationFrame` 再移除 `is-leaving` 类。
   - 为什么要等一帧？因为如果同步移除，浏览器可能认为元素从"隐藏"直接变成"显示"，淡入动画不会触发。
4. 去掉 `expoRoot` 的 `is-active` / `is-2d`，隐藏展厅。
5. 调用 `expo.exit()`，相机飞回、滚动归零。

---

## 9. 事件绑定（main.js:159-167）

```js
build2DGallery();

enterButton.addEventListener("click", enterExpo);
topEnterButton.addEventListener("click", enterExpo);
exitButton.addEventListener("click", exitExpo);
modeToggle.addEventListener("click", () => {
  setExpoMode(expoMode === "3d" ? "2d" : "3d");
});
closeDetailButton.addEventListener("click", hideDetail);
```

入口有两个按钮：首页大按钮和顶部栏按钮，行为一样。

---

## 10. 键盘与无障碍（main.js:169-182）

### Escape 键

```js
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (detailPanel.classList.contains("is-open")) {
      hideDetail();
    } else if (isInExpo) {
      exitExpo();
    }
  }
});
```

优先级：**先关详情，再退展厅**，符合逐层返回的直觉。

### 减少动态效果

```js
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reduce-motion");
}
```

用户系统开启"减少动态效果"时，给 `<html>` 加类。CSS 里会把所有动画/过渡时长压到 0.01ms：

```css
.reduce-motion * { animation-duration: .01ms !important; transition-duration: .01ms !important; }
```

不过 `scene.js` 里的 GSAP 相机动画不受这条 CSS 影响，所以严格来说只解决了一部分。

---

## 11. 整体数据流

```
用户点击"进入"
   → enterExpo()
   → createExpoScene(canvas, { onSelect, onProgress })
   → expo.enter()

鼠标滚动
   → scene.js 更新 currentScroll
   → onProgress(0~1)
   → updateProgress() 改进度条和 01/05

点击卡片（3D）
   → scene.js 射线命中
   → onSelect(item)
   → showDetail(item)

点击卡片（2D）
   → 卡片自己的 click
   → showDetail(item)

点击"切换 2D"
   → setExpoMode("2d")
   → expoRoot.is-2d + expo.setMode("2d")
```

状态始终只有三份：`expo`、`isInExpo`、`expoMode`，其余都是 DOM 类名和文字。

---

## 12. 可以继续改进的点

1. **`aria-hidden` 与焦点**：展厅隐藏时，里面的按钮仍可能被 Tab 聚焦，最好同时用 `inert`。
2. **两个入口按钮未区分**：顶部按钮在展厅打开后仍存在，但被固定层盖住，逻辑上没问题。
3. **`expo.setActive` 没被使用**：`scene.js` 暴露了它，`main.js` 目前没调用。
4. **进度标签写死 5**：如果展品数量变化（比如 16 个），`/ 05` 需要改成动态计算。
5. **减少动态效果只覆盖 CSS**：GSAP 动画应读取 `prefers-reduced-motion` 后缩短时长。
6. **错误提示用 `alert`**：可以换成页面内的提示条，体验更好。
