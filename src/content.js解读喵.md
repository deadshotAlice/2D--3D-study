
没多大用的数据们。<br>
下为AI解读喵。<br>
# content.js 逐段解读

`content.js` 是整个项目的数据源，只有一个导出：

```js
export const exhibits = [ ... ];
```

它是一个长度为 15 的数组，每个元素代表一个展区。`scene.js`（3D）和 `main.js`（2D 画廊 + 详情面板）都从这里读数据，所以内容与表现是分离的。

---

## 1. 单个展品的字段

以第一个为例（content.js:2-11）：

```js
{
  id: "01",
  category: "AI / ASSISTANT",
  title: "Sidekick",
  subtitle: "A smarter way to build.",
  description: "把复杂的工作交给智能助手。……",
  accent: "#9B7BFF",
  tag: "INTELLIGENCE",
  number: "01"
}
```

| 字段 | 类型 | 用在哪里 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 3D 贴图、2D 卡片、详情 | 展品编号，如 `"01"` |
| `category` | string | 3D 贴图、2D 卡片、详情 | 英文分类，如 `AI / ASSISTANT` |
| `title` | string | 3D 贴图、2D 卡片、详情 | 主标题 |
| `subtitle` | string | 3D 贴图、2D 卡片 | 一句英文副标题 |
| `description` | string | 详情面板 | 中文介绍，只有点开详情才看得到 |
| `accent` | string | 3D 光晕/边框/发光、2D 卡片主题色 | 十六进制颜色 |
| `tag` | string | 目前未使用 | 预留给筛选、标签等扩展 |
| `number` | string | 2D 卡片的装饰数字 | 与 `id` 目前相同 |

具体引用位置：

- `scene.js:72` 用 `item.title` 画到贴图，
- `scene.js:76` 用 `item.subtitle`，
- `scene.js:81` 用 `item.category`，
- `scene.js:32-64` 用 `item.accent` 拼出带透明度的颜色（如 `#9B7BFF66`），
- `scene.js:242`、`scene.js:337` 用 `accent` 做边框和悬停发光，
- `main.js:29-31` 把 `id / category / title / description` 填进详情面板，
- `main.js:55` 把 `accent` 写进 CSS 变量，
- `main.js:60-65` 用 `id / category / number` 生成卡片文字。

---

## 2. 15 个展品的主题

依次是：

| # | title | category | 主题色 |
| --- | --- | --- | --- |
| 01 | Sidekick | AI / ASSISTANT | 紫 `#9B7BFF` |
| 02 | Storefront | STOREFRONT / DESIGN | 橙 `#FF8B6A` |
| 03 | Checkout | CHECKOUT / FLOW | 青绿 `#6EE7C8` |
| 04 | Markets | GLOBAL / MARKETS | 黄 `#F6C85F` |
| 05 | Retail | RETAIL / SPACES | 蓝 `#72A7FF` |
| 06 | B2B | B2B / COMMERCE | 粉紫 `#E68BFF` |
| 07 | Analytics | ANALYTICS / DATA | 青 `#6ED7E8` |
| 08 | Automation | AUTOMATION / FLOW | 粉 `#FF9DCE` |
| 09 | Payments | PAYMENTS / TRUST | 黄绿 `#B9D77B` |
| 10 | Shipping | SHIPPING / DELIVERY | 橙 `#FFA76E` |
| 11 | Marketing | MARKETING / GROWTH | 蓝紫 `#8FA7FF` |
| 12 | Design | DESIGN / SYSTEM | 浅紫 `#E5B8FF` |
| 13 | Collabs | COLLABORATION / TEAM | 绿 `#7FE0B4` |
| 14 | Developer | DEVELOPERS / TOOLS | 金黄 `#F1C66D` |
| 15 | Beyond | FUTURE / EXPERIMENT | 蓝紫 `#9C9FFF` |

这些名字明显对应 Shopify 的产品线（Sidekick、Storefront、Checkout、Markets……），所以这是一个以电商主题为素材的 3D 展厅练习。

---

## 3. 数量如何影响布局

`scene.js:230-237`：

```js
const columns = [-4.45, 0, 4.45];
const rowGap = 7.15;
const row = Math.floor(index / 3);
const col = index % 3;
```

- 每行固定 3 个，所以 15 个正好 5 行。
- 这也是 `main.js` 进度显示 `xx / 05` 的来源。
- 如果以后把数组改成 16 个，会出现第 6 行，进度条就要从 5 段改成 6 段，`maxScroll` 也要相应调大。

---

## 4. 增加一个展品要改什么

只需在数组末尾追加一个对象：

```js
{
  id: "16",
  category: "YOUR / CATEGORY",
  title: "New Exhibit",
  subtitle: "One more idea.",
  description: "这里写中文介绍。",
  accent: "#7BD1FF",
  tag: "NEW",
  number: "16"
}
```

然后检查三处：

1. **3D 布局**：会多出一行，`scene.js` 的 `maxScroll = 30.5` 需要增大，否则滚不到最后一行。
2. **进度标签**：`main.js` 里 `Math.min(5, ...)` 和 `/ 05` 是写死的，需要改成按行数计算。
3. **2D 画廊**：自动生成，不用改。

---

## 5. 设计上的优点

- **数据与渲染分离**：改文案、换颜色不需要碰 Three.js 代码。
- **字段命名直观**：`accent`、`subtitle` 一看就懂。
- **每个展品自带主题色**：3D 贴图、悬停发光、2D 卡片光晕共用同一个值，视觉统一。
- **`description` 与 3D 贴图解耦**：3D 卡片上只放短文案，长描述留给详情面板，避免贴图文字太小。

---

## 6. 可以改进的点

1. **`tag` 没被使用**：可以用于 2D 画廊筛选，或作为详情面板的小标签。
2. **`number` 与 `id` 重复**：目前两者完全一样，可以只保留一个。
3. **`description` 是中文，其它字段是英文**：这是刻意的中英混排，但如果要做国际化，建议把文案抽成语言包。
4. **颜色是裸字符串**：可以考虑改成设计 token（如 `var(--accent-purple)`），但 Three.js 里需要解析颜色，当前写法更直接。
