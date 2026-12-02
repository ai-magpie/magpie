import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import realConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../lib/config-schema.ts";
import { FAVICON_FILE, MARK, renderFaviconSvg } from "../lib/logo.ts";

const root = resolve(import.meta.dirname, "../..");
const brand = normalizeConfig(realConfig).brand;

test("favicon：生成物与 config.json 逐字节一致（手改或忘重新生成都会失败）", async () => {
  const file = await readFile(resolve(root, FAVICON_FILE), "utf8");

  assert.equal(file, renderFaviconSvg(brand));
});

test("favicon：颜色全部来自 brand，且不含站点名", () => {
  const svg = renderFaviconSvg(brand);

  assert.ok(svg.includes(brand.background.dark), "底色应取 brand.background.dark");
  assert.ok(svg.includes(brand.background.light), "笔画应取 brand.background.light");
  assert.ok(svg.includes(brand.accent.light), "点缀应取 brand.accent.light");
  assert.doesNotMatch(svg, /aria-label/, "favicon 不该带站点名（克隆后就是别人的品牌）");
});

test("favicon：几何与 LogoMark 同源，而不是各抄一份 path", async () => {
  const [component, svg] = await Promise.all([
    readFile(resolve(root, "src/components/LogoMark.astro"), "utf8"),
    readFile(resolve(root, FAVICON_FILE), "utf8")
  ]);

  /* 组件必须引用 MARK 而不是硬编码路径数据：否则换图形时两处必然漂移 */
  assert.ok(component.includes("MARK.path"), "LogoMark 应引用 MARK.path");
  assert.ok(!component.includes(MARK.path), "LogoMark 不应再内联 path 字面量");
  assert.ok(svg.includes(MARK.path), "favicon 应包含同一段 path");
  assert.ok(svg.includes(`r="${MARK.dot.r}"`), "favicon 的点缀半径应来自 MARK");
});

test("404 内联的是 public 下的同一份 favicon，而不是第二份颜色写死的 SVG", async () => {
  const page = await readFile(resolve(root, "src/pages/404.astro"), "utf8");

  assert.match(page, /favicon\.svg\?raw/);
  assert.ok(!page.includes("#0f1115"), "404 不该再自带一份写死颜色的图标");
});
