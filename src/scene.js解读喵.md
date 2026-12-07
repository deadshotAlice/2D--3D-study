
废话真多。<br>
scene后对两个数值：background对于地面背景颜色，fog同时控制清晰度，决定亮度与可见范围。


## 一句话总结
`scene.js` = **用 Canvas 贴图造内容 + 用 Three.js 造空间 + 用 GSAP 造动效 + 用滚动值驱动相机前进**，最后把"选中了哪张卡"和"滚到哪了"通过回调交给 `main.js`。

# scene.js 逐段解读
`scene.js` 是整个 3D 展馆的"引擎"：它不关心 DOM 长什么样，只负责在 `<canvas>` 上画出一个可以滚动、悬停、点击的 Three.js 场景，再把事件通过回调交给 `main.js`。

对外只暴露一个函数：

```js
createExpoScene(canvas, { onSelect, onProgress })
```

调用后返回一个控制器对象（`enter / exit / setMode / setActive / dispose`），由 `main.js` 在进入、退出、切换 2D/3D 时调用。

---

## 1. 小工具函数（scene.js:5-16）

```js
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
```

把数值限制在区间内，主要用于滚动距离和进度。

`roundedRect(ctx, x, y, width, height, radius)` 用 Canvas 2D 的 `arcTo` 画圆角矩形，给展卡贴图画边框用。

---

## 2. 用 Canvas 生成贴图（scene.js:18-106）

这是本文件最有"手作感"的部分：所有卡片内容不是 HTML，而是先画到离屏 canvas 上，再作为纹理贴到 3D 平面。

### makeCardTexture(item)（scene.js:18-87）

1. 新建 `900 x 1100` 的 canvas（竖版卡片比例）。
2. 画深色线性渐变背景。
3. 用 `createRadialGradient` 在右上角画一圈以 `item.accent` 为主色的光晕。
4. 画细边框、顶部编号 `EXPO LAB / 01`、右上角小圆点。
5. 在中央画 6 层旋转的椭圆，形成一个抽象图形。
6. 写标题、副标题、分类，颜色都来自 `content.js` 里的数据。
7. 最后包成 `THREE.CanvasTexture`，设置：
   - `colorSpace = SRGBColorSpace`：颜色不被二次伽马校正，避免发灰。
   - `anisotropy = 8`：斜看贴图时更清晰。

> 注意：这里只是"截图"，文字被栅格化了。所以卡片上的字不能选中、不能改字体渲染方式，但性能好、实现简单。

### makeBannerTexture()（scene.js:89-106）

同样的思路，画一张 `1800 x 360` 的透明贴图，内容是 "IDEAS IN MOTION"，贴在地面入口处当标题。

---

## 3. 渲染器、场景、相机（scene.js:108-142）

```js
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
```

- `alpha: true`：canvas 背景透明，透出下面的 CSS 背景。
- `setPixelRatio(Math.min(devicePixelRatio, 1.8))`：限制像素比，兼顾清晰度和性能。
- `ACESFilmicToneMapping` + `exposure = 1.15`：让高光更柔和，整体更有电影感。
- `scene.fog = FogExp2("#090b13", 0.012)`：远处淡出，掩盖"展厅尽头"的空旷。

相机：

```js
const cameraState = { y: 18, z: 17, targetZ: -7 };
```

重点是 **相机不直接存 position，而是存 `cameraState`**。原因：

- GSAP 可以动画这个普通对象（`gsap.to(cameraState, ...)`）。
- 滚动逻辑每帧再叠加 `currentScroll`。
- `animate()` 里统一根据这个状态计算 `camera.position` 和 `lookAt`。

所以"动画"和"滚动"不会互相打架。

坐标系约定：

- 地面是 XZ 平面（`y ≈ 0`）。
- 展馆向 **-Z** 方向延伸。
- 相机在 +Y 上方，低头看向 -Z，形成俯视走廊。
- 滚动 = 相机位置和注视点同时向 -Z 平移。

---

## 4. 灯光（scene.js:144-157）

| 灯光 | 作用 |
| --- | --- |
| `AmbientLight(0xffffff, 1.35)` | 整体提亮，避免死黑 |
| `DirectionalLight(0xb8c7ff, 2.4)` | 主光，从左上前方打下来 |
| `PointLight(0x745cff, 42, 55)` | 紫色轮廓光，制造冷色氛围 |
| `PointLight(0xff8a62, 28, 42)` | 橙色暖光，和紫色形成对比 |

展卡材质是 `MeshStandardMaterial`，所以会被这些灯真实照亮（而不是像 `MeshBasicMaterial` 那样自发光不变）。

---

## 5. 地面与装饰（scene.js:159-224）

- **地板**：`PlaneGeometry(18, 66)`，绕 X 轴转 `-90°` 平躺，颜色深蓝黑。
- **网格**：`GridHelper(66, 66, ...)` 本身就躺在 XZ 平面上，透明度 0.34，提供空间纵深感。
- **轨道**：左右两条细长的 `BoxGeometry`，带紫色自发光（`emissive`），像展厅的地灯。
- **入口横幅**：`PlaneGeometry` 平铺在地面上，用 `makeBannerTexture()` 的贴图，`depthWrite: false` 防止和地面闪面。
- **地面圆环**：9 个 `TorusGeometry`，绕 X 轴转 `Math.PI / 2` 平放，奇偶交替紫/橙色，做路径标记。

这里有个统一的思路：**所有平面都旋转 `-Math.PI / 2` 平铺在地面**，所以这个展厅更像"低头看地板上的展品"，而不是墙上挂画。

---

## 6. 展卡（scene.js:226-272）

15 个展品来自 `content.js`，按每行 3 列排布：

```js
const columns = [-4.45, 0, 4.45];
const rowGap = 7.15;
const row = Math.floor(index / 3);
const col = index % 3;
const z = -1.1 - row * rowGap;
```

每个展品创建两块平面：

1. **frame**：比卡片大 0.12 的彩色底板，稍微透明，当作卡片发光边。
2. **card**：真正显示贴图的卡片，`userData.exhibit` 存原始数据。

`userData` 是 Three.js 留给业务数据的口子，射线拾取命中后可以反查是哪个展品。

15 个展品 → 5 行 → 最后一行 `z ≈ -29.7`，这也是为什么最大滚动距离 `maxScroll = 30.5` 左右刚好够看完全部。

---

## 7. 粒子（scene.js:274-296）

420 个随机点，分布范围大致 `x ∈ [-12.5, 12.5]`、`y ∈ [0.5, 7.5]`、`z ∈ [-50, 8]`。

用 `BufferGeometry` + `Float32Array` 一次性塞入，`Points` 渲染，成本很低。

`animate()` 里每帧 `particles.rotation.y += 0.00012`，让星空/灰尘缓慢旋转。

---

## 8. 交互状态（scene.js:298-306）

```js
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(2, 2); // 故意在屏幕外
let hoveredCard = null;
let active = false;
let mode = "3d";
let disposed = false;
let targetScroll = 1;
let currentScroll = 0;
const maxScroll = 30.5;
```

关键点：

- `pointer` 初始值是 `(2, 2)`，归一化坐标范围是 `[-1, 1]`，所以一开始不会误命中任何卡片。
- `active` 是交互总开关：没进入展厅、或切到 2D 时，悬停/点击/滚动全部忽略。
- `targetScroll` 是"目标位置"，`currentScroll` 是"当前位置"，两者之间做插值，就有惯性效果。

---

## 9. 射线拾取与悬停（scene.js:308-357）

```js
function getIntersections() {
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(cardMeshes, false);
}
```

- `setFromCamera` 把鼠标位置变成一条从相机出发的射线。
- 只检测 `cardMeshes`，`false` 表示不递归子对象，性能更好。

`setHovered(nextCard)`：

- 离开旧卡片：GSAP 把 `scale` 拉回 1，`emissive` 设回黑色。
- 进入新卡片：`scale` 放大到 1.035，`emissive` 设成该展品的主色，光标变 `pointer`。
- 用 GSAP 而不是直接赋值，所以进出都有 0.22s 左右的缓动。

`onPointerMove` 负责把屏幕坐标转成 NDC（`-1 ~ 1`），再判断是否命中。

---

## 10. 点击、滚轮、触摸（scene.js:359-396）

- **点击**：命中卡片就调用 `callbacks.onSelect(item)`，`main.js` 收到后弹出详情面板。
- **滚轮**：`targetScroll += event.deltaY * 0.018`，然后 `clamp(0, maxScroll)`。
- **触摸**：记录上一次 Y，手指上滑时增加滚动，系数 `0.055`。

事件绑定有个细节：

```js
const inputRoot = canvas.parentElement || canvas;
canvas.addEventListener("pointermove", ...);
inputRoot.addEventListener("wheel", onWheel, { passive: false });
inputRoot.addEventListener("touchmove", onTouchMove, { passive: true });
```

- 指针事件绑在 canvas 上，因为只有画布区域需要悬停。
- 滚轮/触摸绑在**父元素**上，这样即使鼠标停在 HUD 文字上也能滚动。
- `wheel` 必须 `passive: false`，否则 `preventDefault()` 无效，页面会跟着滚。

---

## 11. 窗口缩放（scene.js:398-406）

更新 `camera.aspect`、`updateProjectionMatrix()`、像素比和渲染尺寸。

注意尺寸取的是 `window.innerWidth / innerHeight`，说明 canvas 预期是全屏铺满的。

---

## 12. enter / setMode / exit（scene.js:408-476）

### enter()

- 重置滚动到 0。
- 相机从"高处俯视"（y=18）飞到"走廊视角"（y=8.5, z=13.5）。
- 用 `power3.inOut`，1.7 秒，有电影开场感。

### setMode(nextMode)

- `2d`：`active = false`，相机抬回高处（y=22），**但不重置滚动**，所以切回 3D 会回到原位。
- `3d`：`active = true`，相机飞回走廊视角。

同时把 `targetScroll` 固定为 `currentScroll`，避免切到 2D 时还在惯性滑动。

### exit()

- 相机飞回初始俯视位置。
- 用一个临时对象 `scrollState` 让 `currentScroll` 缓动到 0（GSAP 不能直接 tween 普通数字变量，所以包一层对象）。

---

## 13. 动画循环（scene.js:478-493）

```js
currentScroll += (targetScroll - currentScroll) * 0.075;
camera.position.set(0, cameraState.y, cameraState.z - currentScroll);
cameraTarget.set(0, 0, cameraState.targetZ - currentScroll);
camera.lookAt(cameraTarget);
```

这是整个滚动效果的核心：

1. 每帧向目标滚动值靠近 7.5%，形成平滑惯性。
2. 相机位置和注视点**同时**减去 `currentScroll`，所以只是沿 -Z 前进，视角方向不变。
3. `onProgress(progress)` 把 `0 ~ 1` 的进度交给 `main.js`，用来更新进度条和 "01 / 05" 文案。

最后渲染一帧，并让粒子缓慢旋转。

---

## 14. 对外 API（scene.js:495-514）

| 方法 | 用途 |
| --- | --- |
| `enter()` | 进入 3D 展厅，相机飞入 |
| `exit()` | 退出，相机飞回并归零滚动 |
| `setMode("2d" / "3d")` | 切换 2D DOM 画廊 / 3D 场景 |
| `setActive(bool)` | 外部临时开关交互 |
| `dispose()` | 停止循环、移除所有监听、释放渲染器 |

---

## 15. 可以继续改进的点

1. **dispose 不彻底**：目前只 `renderer.dispose()`，没有释放 geometry / material / texture。单页应用反复创建场景时会泄漏显存。
2. **animation frame 没有取消句柄**：靠 `disposed` 标志让下一帧直接 return，够用但不够优雅。
3. **触摸事件是 passive**：`touchmove` 用 `{ passive: true }`，无法 `preventDefault()`，在某些浏览器上页面可能跟着滚。
4. **anisotropy 写死 8**：更稳妥的写法是 `renderer.capabilities.getMaxAnisotropy()`。
5. **`letterSpacing` 兼容性**：Canvas 2D 的 `ctx.letterSpacing` 在部分浏览器不生效，字距会退回默认。
6. **尺寸只认 window**：如果以后 canvas 不再是全屏，应改用 `canvas.clientWidth / clientHeight`。
7. **减少动态效果**：`main.js` 会加 `reduce-motion` 类，但 `scene.js` 本身没有据此缩短相机动画时长，可以再补一层判断。

---


