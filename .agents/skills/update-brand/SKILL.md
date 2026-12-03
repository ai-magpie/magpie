---
name: update-brand
description: 修改站点品牌（品牌色、logo 几何）并重新生成品牌产物的流程。在用户要求"改品牌色/换颜色/改 logo/换图标"或改完 config.json 的 brand 后使用。
---

# 修改品牌

## 品牌色

1. 改 `config.json` 的 `brand.accent` 与 `brand.background`（light/dark 各一组）。
2. 运行 `npm run sync:brand`，重新生成 `src/styles/theme.generated.css` 与
   `public/assets/favicon.svg`。
3. 运行 `npm run check:all` 确认一致性。

## Logo 几何

1. 改 `scripts/lib/logo.ts` 的 `MARK`——它是几何的唯一来源，组件与 favicon
   同时跟随，不要分开改两处。
2. 运行 `npm run sync:brand` 重新生成 favicon。
3. 运行 `npm run check:all`。

## 边界

- 生成产物（`theme.generated.css`、`favicon.svg`）不要手改。
- `dev` 与 `site` 构建会自动跑 `sync:brand`；`check:all` 会拦下忘记
  重新生成的情况。
