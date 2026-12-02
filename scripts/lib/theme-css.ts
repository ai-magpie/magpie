import type { BrandConfig } from "./types.ts";

/** 生成物相对仓库根的路径：sync 脚本、测试与文档都引用这一个常量。 */
export const THEME_CSS_FILE = "src/styles/theme.generated.css";

/**
 * 把 config.json 的品牌色渲染成 Tailwind 能静态提取的 CSS。
 *
 * 为什么必须生成而不是运行时注入：Tailwind v4 的 `@theme` 值要参与工具类生成
 * （`bg-bg` / `text-accent`），只能是静态字面量；而 CSP 又禁止内联 `<style>`。
 * 全站因此只保留这一个生成文件，其余 token 仍在 tokens.css 里手写。
 *
 * 输出必须是纯函数且逐字节稳定：`--check` 与单测都按内容比对。
 */
export function renderThemeCss(brand: BrandConfig): string {
  const { accent, background } = brand;
  return `/* 本文件由 \`npm run sync:theme\` 从 config.json 的 brand 生成，请勿手改。
   改色请改 config.json 后重新生成；手改会被 \`npm run check:all\` 里的 --check 拦下。 */

@theme {
  --color-bg: ${background.light};
  --color-accent: ${accent.light};
}

/* 显式深色；与下方系统偏好兜底逐条一致（theme.test.ts 断言两份声明相同） */
[data-theme="dark"] {
  --color-bg: ${background.dark};
  --color-accent: ${accent.dark};
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    --color-bg: ${background.dark};
    --color-accent: ${accent.dark};
  }
}
`;
}
