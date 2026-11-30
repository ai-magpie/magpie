import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { MODES, STORAGE_KEY, THEMES, isThemeId, nextMode, themeById } from "../../src/lib/theme.ts";
import { themeBootScript } from "../../src/lib/theme-boot.ts";
import { injectCspHashes } from "../../src/integrations/lib/html-assets.ts";
import { checkCspHashes } from "../lib/dist-invariants.ts";

test("注册表：只有浅色与深色两套", () => {
  assert.deepEqual(
    THEMES.map((theme) => theme.id),
    ["light", "dark"]
  );
});

test("metaColor 与 tokens.css 的 --color-bg 一一对应", async () => {
  /* 浏览器 UI 色与页面背景色必须同源：只改一侧会让地址栏/状态栏和页面脱节。 */
  const css = await readFile(resolve(import.meta.dirname, "../../src/styles/tokens.css"), "utf8");
  for (const theme of THEMES) {
    assert.ok(
      css.includes(`--color-bg: ${theme.metaColor}`),
      `tokens.css 的 --color-bg 没有与 ${theme.id} 的 ${theme.metaColor} 对齐`
    );
  }
});

/** 取 marker 之后第一对平衡大括号之间的内容（tokens.css 结构简单，够用）。 */
function blockAfter(css: string, marker: string): string {
  const start = css.indexOf(marker);
  assert.ok(start >= 0, `tokens.css 缺少 ${marker}`);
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

test("深色调色板：显式主题与系统偏好兜底逐条一致", async () => {
  /* 同一个深色主题历史上有两份数据源（data-theme 与 prefers-color-scheme），
     “改色必改两处”一直靠注释约束；这里把它变成可失败的断言。 */
  const css = await readFile(resolve(import.meta.dirname, "../../src/styles/tokens.css"), "utf8");
  const explicit = declarations(blockAfter(css, '[data-theme="dark"]'));
  const fallback = declarations(blockAfter(css, ":root:not([data-theme])"));

  assert.deepEqual(fallback, explicit, "系统偏好兜底的深色声明与 [data-theme=dark] 不一致");
});

test("循环顺序：跟随系统 → 浅色 → 深色 → 跟随系统", () => {
  assert.equal(nextMode("system"), "light");
  assert.equal(nextMode("light"), "dark");
  assert.equal(nextMode("dark"), "system");
  assert.equal(nextMode("unknown"), "system");
});

test("三种模式：跟随系统 / 浅色 / 深色", () => {
  assert.deepEqual(
    MODES.map((mode) => mode.id),
    ["system", "light", "dark"]
  );
  assert.deepEqual(
    MODES.map((mode) => mode.label),
    ["跟随系统", "浅色", "深色"]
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
