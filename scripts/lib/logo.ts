import type { BrandConfig } from "./types.ts";

/**
 * 品牌标记（favicon）的几何与生成。**这是标记几何的唯一来源**：
 * `LogoMark.astro` 只负责把同一份几何渲染成跟随主题的 SVG，
 * favicon 则是同一份几何套上品牌色的静态版本。
 *
 * 改动入口：
 * - 换图形 → 改 `MARK`（一处，组件与 favicon 同时跟随）
 * - 换颜色 → 改 config.json 的 `brand`（favicon 由 sync:brand 重新生成）
 */

export const FAVICON_FILE = "public/assets/favicon.svg";

export const MARK = {
  size: 32,
  rect: { width: 32, height: 32, rx: 8.5 },
  strokeWidth: 2.6,
  path: "M10.2 21.2V11l5.8 5.8L21.8 11v10.2",
  dot: { cx: 24.4, cy: 8.6, r: 2 }
} as const;

/**
 * favicon 是个“迷你版主题”：底色用深色档、笔画用亮色档、点缀用强调色。
 * 因此换品牌色后 favicon 跟着变，不需要第二处手调。
 */
export function renderFaviconSvg(brand: BrandConfig): string {
  const ink = brand.background.dark;
  const paper = brand.background.light;
  const accent = brand.accent.light;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK.size} ${MARK.size}" width="${MARK.size}" height="${MARK.size}">
  <rect width="${MARK.rect.width}" height="${MARK.rect.height}" rx="${MARK.rect.rx}" fill="${ink}" />
  <path
    d="${MARK.path}"
    fill="none"
    stroke="${paper}"
    stroke-width="${MARK.strokeWidth}"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <circle cx="${MARK.dot.cx}" cy="${MARK.dot.cy}" r="${MARK.dot.r}" fill="${accent}" />
</svg>
`;
}
