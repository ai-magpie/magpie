import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import realConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../lib/config-schema.ts";
import { renderThemeCss, THEME_CSS_FILE } from "../lib/theme-css.ts";
import { MODES, STORAGE_KEY, THEMES, isThemeId, nextMode, themeById } from "../../src/lib/theme.ts";
import { themeBootScript } from "../../src/lib/theme-boot.ts";
import { injectCspHashes } from "../../src/integrations/lib/html-assets.ts";
import { checkCspHashes } from "../lib/dist-invariants.ts";

const root = resolve(import.meta.dirname, "../..");
const readCss = (path: string) => readFile(resolve(root, path), "utf8");

/* 品牌色已从 tokens.css 迁到生成文件：两份都要读，合并后才是完整的调色板。 */
const [tokens, generated] = await Promise.all([
  readCss("src/styles/tokens.css"),
  readCss(THEME_CSS_FILE)
]);

test("注册表：只有浅色与深色两套", () => {
  assert.deepEqual(
    THEMES.map((theme) => theme.id),
    ["light", "dark"]
  );
});

test("生成文件：与 config.json 逐字节一致（手改或忘重新生成都会失败）", () => {
  assert.equal(generated, renderThemeCss(normalizeConfig(realConfig).brand));
});

test("生成文件：只含品牌色，不重复 tokens.css 的其它 token", () => {
  /* 生成物一旦开始承载其它 token，就会出现两个修改入口。 */
  assert.match(generated, /--color-bg:/);
  assert.match(generated, /--color-accent:/);
  assert.doesNotMatch(generated, /--color-surface:/);
  assert.doesNotMatch(generated, /--color-ink-/);
});

test("metaColor 与生成的 --color-bg 一一对应", () => {
  /* 浏览器 UI 色与页面背景色必须同源：只改一侧会让地址栏/状态栏和页面脱节。 */
  for (const theme of THEMES) {
    assert.ok(
      generated.includes(`--color-bg: ${theme.metaColor}`),
      `${THEME_CSS_FILE} 的 --color-bg 没有与 ${theme.id} 的 ${theme.metaColor} 对齐`
    );
  }
});

/** 取 marker 之后第一对平衡大括号之间的内容（两份 CSS 结构简单，够用）。 */
function blockAfter(css: string, marker: string): string {
  const start = css.indexOf(marker);
  assert.ok(start >= 0, `CSS 缺少 ${marker}`);
  let depth = 0;
  let from = -1;
  for (let at = start; at < css.length; at += 1) {
    if (css[at] === "{") {
      if (depth === 0) from = at + 1;
      depth += 1;
    } else if (css[at] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(from, at);
    }
  }
  throw new Error(`${marker} 的声明块未闭合`);
}

function declarations(block: string): string[] {
  return block
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(";")
    .map((item) => item.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

/** 单个文件里某个选择器的 token 表。 */
function tokensOf(css: string, marker: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const declaration of declarations(blockAfter(css, marker))) {
    const at = declaration.indexOf(":");
    map.set(declaration.slice(0, at).trim(), declaration.slice(at + 1).trim());
  }
  return map;
}

/** 两份 CSS 的同名块合并：品牌色在生成文件里，其余在 tokens.css 里。 */
function palette(marker: string): Map<string, string> {
  return new Map([...tokensOf(tokens, marker), ...tokensOf(generated, marker)]);
}

test("深色调色板：显式主题与系统偏好兜底逐条一致", () => {
  /* 同一个深色主题历史上有两份数据源（data-theme 与 prefers-color-scheme），
     “改色必改两处”一直靠注释约束；这里把它变成可失败的断言。 */
  const explicit = palette('[data-theme="dark"]');
  const fallback = palette(":root:not([data-theme])");

  assert.deepEqual(
    [...fallback].sort(),
    [...explicit].sort(),
    "系统偏好兜底的深色声明与 [data-theme=dark] 不一致"
  );
});

/* ------------------------------------------------------------------ 中性色阶 */

/** 取调色板里某个 token 的原始值（只用于 #rrggbb，color-mix 之类不参与）。 */
function tokenColor(palette: ReadonlyMap<string, string>, name: string): string {
  const value = palette.get(`--color-${name}`);
  assert.ok(value, `缺少 --color-${name}`);
  return value;
}

function channel(value: number): number {
  const unit = value / 255;
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
}

/** WCAG 相对亮度（sRGB → 线性）。 */
function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: string, b: string): number {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test("中性色阶：两套主题按同一对比度目标对齐", () => {
  /* 线条与背景不靠“各自调感觉”，而是按相对 surface / bg 的对比度对齐；
     改色时先定目标、再反算 hex，这条测试会拦住只改一侧导致的漂移。 */
  const targets: ReadonlyArray<[role: string, base: string, target: number]> = [
    ["line", "surface", 1.3],
    ["line-2", "surface", 1.9],
    ["field-line", "surface", 3.2],
    ["grid-line", "bg", 1.22],
    ["hover", "surface", 1.08]
  ];
  for (const [theme, light] of [
    ["light", palette("@theme")],
    ["dark", palette('[data-theme="dark"]')]
  ] as const) {
    for (const [role, base, target] of targets) {
      const ratio = contrastRatio(tokenColor(light, role), tokenColor(light, base));
      assert.ok(
        Math.abs(ratio - target) <= 0.05,
        `${theme}: --color-${role} 对 ${base} 的对比度应为 ${target}±0.05，实际 ${ratio.toFixed(2)}`
      );
    }
  }
});

test("高对比模式：线条整体强于常规档，且仍保持 line < line-2 < field-line", () => {
  const lightSurface = tokenColor(palette("@theme"), "surface");
  const darkSurface = tokenColor(palette('[data-theme="dark"]'), "surface");
  for (const [theme, block, surface] of [
    ["light", tokensOf(tokens, ":root:root"), lightSurface],
    ["dark", tokensOf(tokens, ":root:root:not([data-theme])"), darkSurface]
  ] as const) {
    const line = contrastRatio(tokenColor(block, "line"), surface);
    const line2 = contrastRatio(tokenColor(block, "line-2"), surface);
    const field = contrastRatio(tokenColor(block, "field-line"), surface);
    assert.ok(line >= 1.8, `${theme}: 高对比 line 仅 ${line.toFixed(2)}（应 ≥1.8）`);
    assert.ok(line2 >= 2.9, `${theme}: 高对比 line-2 仅 ${line2.toFixed(2)}（应 ≥2.9）`);
    assert.ok(field >= 5, `${theme}: 高对比 field-line 仅 ${field.toFixed(2)}（应 ≥5）`);
    assert.ok(
      line < line2 && line2 < field,
      `${theme}: 高对比档位顺序应为 line < line-2 < field-line`
    );
  }
});

test("循环顺序：跟随系统 → 浅色 → 深色 → 跟随系统", () => {
  assert.equal(nextMode("system"), "light");
  assert.equal(nextMode("light"), "dark");
  assert.equal(nextMode("dark"), "system");
  assert.equal(nextMode("unknown"), "system");
});

test("三种模式：跟随系统 / 浅色 / 深色（文案来自 config.json）", () => {
  assert.deepEqual(
    MODES.map((mode) => mode.id),
    ["system", "light", "dark"]
  );
  const messages = normalizeConfig(realConfig).messages;
  assert.deepEqual(
    MODES.map((mode) => mode.label),
    [messages["theme.system"], messages["theme.light"], messages["theme.dark"]]
  );
});

test("主题 id 判定：只认注册表里仍在的两套", () => {
  assert.equal(isThemeId("light"), true);
  assert.equal(isThemeId("dark"), true);
  assert.equal(isThemeId("paper"), false);
  assert.equal(isThemeId(""), false);
  assert.equal(isThemeId(null), false);
  assert.equal(isThemeId(42), false);
});

test("已知主题按 id 取回", () => {
  assert.equal(themeById("light").id, "light");
  assert.equal(themeById("dark").id, "dark");
});

test("未知主题（含已下线的纸色/夜色）回退到浅色", () => {
  assert.equal(themeById("nope").id, "light");
  assert.equal(themeById("paper").id, "light");
  assert.equal(themeById("midnight").id, "light");
  assert.equal(themeById(null).id, "light");
});

test("引导脚本：含全部主题与存储键，且两次生成逐字节一致（CSP 哈希的前提）", () => {
  const first = themeBootScript();
  const second = themeBootScript();
  assert.equal(first, second);
  assert.ok(first.includes(STORAGE_KEY));
  for (const theme of THEMES) {
    assert.ok(first.includes(`"${theme.id}"`), `缺少主题 ${theme.id}`);
    assert.ok(first.includes(theme.metaColor), `缺少 ${theme.id} 的 meta 颜色`);
  }
  assert.ok(first.includes('classList.add("js")'));
});

test("引导脚本注入页面后能通过 CSP 哈希校验（生产链路两端规则互通）", () => {
  const csp =
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'self'\">";
  const page = `${csp}<script>${themeBootScript()}</script>`;
  const { html, injected } = injectCspHashes(page);

  assert.equal(injected, 1);
  /* 若 theme-boot 输出与 checkCspHashes 的提取规则漂移，这里会出现「缺少 sha256」错误 */
  assert.deepEqual(checkCspHashes(html, "index.html", true), []);
});
