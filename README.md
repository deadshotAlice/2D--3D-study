# EXPO LAB — 从 2D 网页到 3D 展厅

这是一个用于学习沉浸式网页交互的前端项目。它借鉴了 Shopify Editions 展示页的“平面内容进入 3D 空间”的视觉思路，但不是 Shopify 的官方源码，也不依赖 Shopify 的内部实现。

第一版使用 **Vite + Three.js + WebGL + GSAP**，重点是让你能运行、读懂、修改。

## 1. 运行项目

### 环境要求
- Node.js 18 或更高版本
- npm
- Chrome、Edge、Firefox 或 Safari 的较新版本
- 开启浏览器硬件加速（如果 WebGL 初始化失败）

### 安装和启动

在项目根目录打开终端：

```bash
npm install
npm run dev
```

终端会显示本地地址，通常是：

```text
http://localhost:5173
```

用浏览器打开它。

### 构建生产版本

```bash
npm run build
npm run preview
```

## 2. 你会看到什么

1. 首屏是普通的 2D HTML/CSS 页面。
2. 点击“进入 3D 展厅”，页面切换到 WebGL 场景。
3. 相机从较高视角平滑下降，形成有纵深的展览地板。
4. 滚动鼠标滚轮，相机沿着展厅向前移动。
5. 鼠标悬停在卡片上会高亮，点击卡片会打开详情面板。
6. 点击顶部“切换到 2D”，可切换到平面卡片目录；再次点击可回到 3D 展厅。
7. 2D / 3D 切换会保留当前 3D 浏览进度；点击“返回首页”或按 `Esc` 才会退出展厅。

## 3. 项目结构

```text
shopify-expo-learning/
├── index.html          # 页面结构：2D 页面和 3D HUD
├── package.json        # 依赖与命令
├── src/
│   ├── main.js         # 页面状态、按钮、详情面板
│   ├── scene.js        # Three.js 场景、相机、地板、卡片、拾取
│   ├── content.js      # 展区卡片的数据
│   └── style.css       # 2D 页面与 3D HUD 样式
└── README.md
```

## 4. 按这个顺序学习

### 第 1 课：先看普通网页

打开 `index.html` 和 `src/style.css`。

此时页面还只是 HTML/CSS：
- `hero-2d` 是普通网页首屏。
- `preview-card` 是 CSS 卡片。
- `enter-expo` 是进入 3D 的按钮。

建议先改标题、背景色和卡片样式，确认你理解普通页面结构。

### 第 2 课：理解 Three.js 的场景

打开 `src/scene.js`，找到：

```js
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(...);
const renderer = new THREE.WebGLRenderer(...);
```

可以把它们理解成：
- `Scene`：三维世界，所有物体都放在这里。
- `Camera`：观察这个世界的摄像机。
- `Renderer`：把摄像机看到的内容绘制到 `<canvas>`。

Three.js 的基本循环是：

```js
renderer.render(scene, camera);
```

项目在 `animate()` 中持续执行这件事。

### 第 3 课：理解 3D 地板和坐标轴

在 `scene.js` 搜索 `Floor`。

Three.js 常用坐标：
- X：左右
- Y：上下
- Z：前后

默认 `PlaneGeometry` 是 XY 平面。项目把它绕 X 轴旋转 `-Math.PI / 2`，让它躺在 XZ 平面上：

```js
floor.rotation.x = -Math.PI / 2;
```

卡片也做了同样的旋转，所以卡片像展览海报一样平放在地板上。

试着把 `floor` 的 `PlaneGeometry(18, 66)` 改成 `PlaneGeometry(24, 80)`，观察地板宽度和长度变化。

### 第 4 课：理解 2D 图像如何进入 3D

搜索 `makeCardTexture()`。

这个函数用 Canvas 2D API 绘制卡片的背景、文字和图形，然后：

```js
const texture = new THREE.CanvasTexture(canvas);
```

把 Canvas 变成 Three.js 可以使用的纹理。

接着将纹理交给材质：

```js
const material = new THREE.MeshStandardMaterial({
  map: texture
});
```

最后把材质放到一个平面 Mesh 上。

**重要：第一版的卡片是 Canvas 绘制的纹理，不是真实 HTML DOM 被直接映射进 3D。** 这是为了让基础项目容易运行和理解。真实 DOM 与 GPU 的同步、点击坐标映射，是更进阶的一课。

### 第 5 课：理解摄像机动画

搜索 `function enter()`。

GSAP 会把相机状态从初始值动画到目标值：

```js
gsap.to(cameraState, {
  y: 8.5,
  z: 13.5,
  targetZ: -7,
  duration: 1.7,
  ease: "power3.inOut"
});
```

相机高度降低，观察角度变平，就会看到更明显的空间透视。

你可以尝试：
- 把 `duration` 改为 `3`，让转场更慢。
- 把 `y` 改成 `12`，让视角更高。
- 把 `z` 改成 `18`，改变相机和展厅的距离。

### 第 6 课：理解滚动穿梭

搜索 `onWheel()` 和 `animate()`。

滚轮事件不会让浏览器滚动普通页面，而是更新 `targetScroll`：

```js
targetScroll = clamp(
  targetScroll + event.deltaY * 0.018,
  0,
  maxScroll
);
```

动画循环中再用线性插值让 `currentScroll` 慢慢追上目标：

```js
currentScroll += (targetScroll - currentScroll) * 0.075;
```

这就是相机移动看起来比较顺滑的原因。`0.075` 越大，追随越快；越小，惯性感越明显。

### 第 7 课：理解 2D / 3D 双向切换

顶部的“切换到 2D / 切换到 3D”按钮在两种展示方式之间切换：
- 3D 模式使用 Three.js 地板、纹理卡片和摄像机。
- 2D 模式使用真实 HTML 按钮卡片，适合快速浏览和键盘访问。
- `setExpoMode()` 负责切换 DOM 视图，`scene.js` 中的 `setMode()` 负责调整相机状态。
- `currentScroll` 和 `targetScroll` 不会在模式切换时清零，因此切回 3D 会回到之前的浏览位置。
- “返回首页”才会退出展厅并重置滚动进度。

这是一种适合学习的双视图实现：两种模式共享 `content.js` 中的展区数据，但 2D 视图是 HTML 卡片，3D 视图是 CanvasTexture 网格，并非同一个 DOM 节点直接变形。

### 第 8 课：理解鼠标拾取 Raycaster

搜索 `getIntersections()`。

鼠标屏幕坐标先被转换为 Three.js 的标准设备坐标（NDC，范围 -1 到 1），然后：

```js
raycaster.setFromCamera(pointer, camera);
const hits = raycaster.intersectObjects(cardMeshes, false);
```

Raycaster 会从摄像机向鼠标所在方向发射射线，判断它与哪些 3D 卡片相交。

- `pointermove`：判断悬停在哪张卡片。
- `click`：判断点击了哪张卡片。
- `setHovered()`：调整卡片缩放和发光。
- `onSelect`：把卡片数据传回页面，显示 HTML 详情面板。

## 5. 推荐的练习任务

按难度从低到高：

- [ ] 修改 `src/content.js`，把 15 张卡片换成你自己的内容。
- [ ] 改变卡片颜色、大小和间距。
- [ ] 调整相机动画的高度、距离和速度。
- [ ] 添加一个“返回入口”按钮，让相机平滑回到展厅开头。
- [ ] 为卡片添加独立的悬浮模型或粒子效果。
- [ ] 尝试让卡片不再平放，而是竖立在地板上。
- [ ] 研究如何把真实 DOM 元素与 3D 场景同步。

## 6. 下一阶段可以学什么

这个项目当前用的是 CanvasTexture + WebGL。它实现了 3D 视觉、相机移动和射线交互，但并不等同于 Shopify 的完整实现。

建议的进阶路线：

1. 用 GLTFLoader 加载真正的 3D 模型。
2. 用 ShaderMaterial / GLSL 编写自定义顶点和片元着色器。
3. 用 InstancedMesh 优化大量重复物体。
4. 研究 DOM 与 3D 坐标的同步、遮挡和点击映射。
5. 再研究 WebGPU、WGSL 和 HTML-in-Canvas 等更进阶技术。

## 7. 常见问题

**Q：打开页面只有黑屏？**

先检查终端是否有报错，再尝试更新浏览器、开启硬件加速。部分远程桌面或虚拟机环境可能不支持所需的 WebGL 能力。

**Q：为什么滚轮不滚动普通网页？**

这是设计行为：进入 3D 模式后，滚轮被接管，用来移动 3D 摄像机。退出后恢复普通页面。

**Q：为什么卡片文字不是 HTML？**

第一版为了容易入门，使用 Canvas 画文字，再生成 CanvasTexture。下一阶段可以继续研究真实 DOM 与 WebGL 的同步。

**Q：这是 Shopify 官方代码吗？**

不是。这是用于学习相似交互概念的独立示例项目，不包含 Shopify 的私有代码、素材或内部 API。
