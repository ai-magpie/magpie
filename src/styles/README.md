# 样式规范（src/styles）

这份文档是**可执行约定**：新增样式前先对照本页；`check:all` 与浏览器回归是最终裁决。

## 文件职责

| 文件             | 放什么                                                                                                     | 不放什么                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `tokens.css`     | 颜色、字号、圆角、间距、断点、阴影（数据）                                                                 | 任何选择器                                |
| `variants.css`   | `@custom-variant`（hoverless / landscape-short / no-transparency）                                         | 具体样式                                  |
| `base.css`       | `html` 级滚动行为、`scroll-padding`、全局 `prefers-reduced-motion`                                         | 组件外观                                  |
| `utilities.css`  | 单点机制工具：`focus-ring`、`page-wrap`、`theme-swap`、`scrollbar-thin`、`no-tap-highlight`、`rail-mask-*` | 组件结构                                  |
| `components.css` | 重复结构与交互：`rail-link`、`row-*`、`backtop-veil`、`text-link`、`icon-btn`、`chip`                      | 页面专属布局                              |
| `tints.css`      | `mg-h0..mg-h7`（数量 = `HUE_STEPS`）                                                                       | 其它颜色                                  |
| `print.css`      | 打印全局                                                                                                   | 组件内部打印细节（随组件 `@media print`） |
| `home.css`       | 主页专属：首屏、rail 滚动、到达高亮                                                                        | 共享组件样式                              |
| `404.css`        | 404 独立入口 + `@source` 清单                                                                              | 主页逻辑                                  |

## 为什么组件类用 `@utility` 而不是 `@layer components`

Tailwind 只生成**被扫描到的** `@utility` 类。404 使用 `@import "tailwindcss" source(none)`，只登记 404 自己引用的组件；如果 `row-*`、`rail-link` 放进 `@layer components`，它们会被整包写进 404 的内联样式（404 预算 24 KB，目前 ~18.3 KB）。

- 新增**共享**组件类 → 写进 `components.css`，继续用 `@utility`。
- 新增**页面专属**类 → 写进 `home.css`。
- 404 新引用任何组件 → 必须在 `404.css` 的 `@source` 登记（`notfound-sources.test.ts` 会拦）。
- 不要为了“看起来有层次”把组件类搬进 `@layer components`。

## 令牌与刻度

- **颜色**：先定对比度目标，再反算 hex；`theme.test.ts` 守两套主题：
  `grid 1.22 / line 1.30 / line-2 1.90 / field-line 3.20 / hover 1.08`（相对 `bg` 或 `surface`）。
  结构线（`line`）与控件边界（`field-line`）是两个角色，不能混用。
  例外：顶栏搜索框用 `line`（产品取舍），由可见焦点环补偿。
- **字号**：`base / note / row / meta / lead / h2 / h2-phone / brand`；组件里不写 `text-[Npx]`，打印/展示型极端值除外并注释原因。
- **尺寸刻度（4px 网格）**：`--size-logo` 22（≤640 用 `size-7` = 28）、控件 32/36、header 56、`--size-icon` 15、`--size-icon-sm` 13、`--size-dot` 5、`--size-backtop` 38（登记例外）。
  组件里用 `size-(--size-*)` 引用，不再写 `size-[Npx]`；新尺寸先对齐 4px，对不齐的进 `tokens.css` 例外区。
- **间距**：页面 gutter 20 / wrap 1180 / rail 224 / 卡片间距 32 / 行纵向 10·横向 20（≤640 16）。不写一次性 `calc` 魔法数。
- **断点**：`rail 1181 / compact 861 / phone 641 / wide 1340`，以及登记在案的一次性窄屏 `tiny 401`（≤400）、`narrow 341`（≤340）；语义是“窄侧含边界”（`max-rail` = ≤1180）。
  新增一次性断点必须先进 `@theme`（命名 `--breakpoint-*`）或在注释里登记为例外。

## 命名与结构

- 组件类：`<component>-<part>`（`row-link`、`rail-link`）。状态一律用 `data-*` 选择器（`&[data-active="true"]`），不用 BEM / JS 内联样式。
- 单职责工具：`focus-ring`、`page-wrap` 这类只有一件事的，放 `utilities.css`。
- 标记里不堆长类串：同一段 class 出现 2 次以上就抽成组件类；出现 10 次以上必须抽。
- 不新增单字母类名；rail 计数已改为 `rail-count`。

## 交互元素清单（每个可交互元素逐条过）

1. `focus-ring`（唯一的焦点环来源）。
2. `forced-colors:` 降级：边框用 `ButtonBorder`，焦点用 `Highlight`。
3. 热区 ≥44px：视觉高度不够时用 `::after` 扩；例外在组件注释写明。
4. hover 只在 `@media (hover: hover)`（或 `hoverless` 反向）下生效。
5. `:active` 有反馈；触屏 `no-tap-highlight`。
6. 打印 `print:hidden`（或随 `print.css` 隐藏）。
7. 统一用 `text-link` / `icon-btn` / `chip`（`components.css`），不再各写一套 border/hover/focus/forced-colors。

## 客户端契约

- `data-*` 只做行为钩子；JS 读取的选择器与 CSS/标记必须同名，一对一进 `client-invariants.test.ts`（backtop / theme / search / rail / header 已有契约测试）。
- 状态切 `data-*`（`setState`），不直接写行内样式；`aria-*` 与视觉状态同步。
- 新增一个 `data-*` 契约 = 一条测试，否则视为未完成。

## 验证矩阵

- `npm run check:all`（prettier → build → site → check:dist → astro check → node --test）。
- 浏览器：390 / 641 / 1181 / 1440 四个宽度；light / dark / forced-colors / print。
- 重构类改动必须给**计算样式对比**（如 rail 抽取那样逐属性比），不只截图目测。
- 404 预算 ≤ 24 KB；主页 index 上限见 `check:dist`（CSS/JS 预算待补）。

## 变更流程

1. 先判断归属：token / variant / base / utility / component / page / print。
2. 只改一处来源；同一规则不在组件与 CSS 里各写一份。
3. 跑验证矩阵；重构类改动附 before/after 证据。
4. 共享组件不掺页面逻辑（页面特性通过 props/slot 传入）。
