#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { normalizeConfig, validateConfig } from "./lib/config-schema.ts";
import { readJson } from "./lib/io.ts";
import { FAVICON_FILE, renderFaviconSvg } from "./lib/logo.ts";
import { formatReport } from "./lib/schema.ts";
import { renderThemeCss, THEME_CSS_FILE } from "./lib/theme-css.ts";

/**
 * config.json + scripts/lib/logo.ts → 两个品牌产物：
 * - `src/styles/theme.generated.css`（品牌色 → Tailwind token）
 * - `public/assets/favicon.svg`（标记几何 + 品牌色 → 静态图标）
 *
 * 两种模式：
 * - 默认：写入生成物（dev / site 构建前自动跑，避免改了配置却看到旧颜色）
 * - `--check`：只比对，不一致就退出 1（CI 用，防止手改生成物或忘了重新生成）
 */
const root = resolve(import.meta.dirname, "..");
const checkOnly = process.argv.includes("--check");

const raw = await readJson(join(root, "config.json"));
const config = normalizeConfig(raw);
/* 与主校验同一份规则：颜色写错时给出与 npm run validate 一致的报错。 */
const report = validateConfig(config);
if (report.errors.length > 0) {
  console.error(formatReport(report));
  console.error("\n✗ 配置校验失败，未生成品牌产物。");
  process.exit(1);
}

const outputs: ReadonlyArray<[file: string, next: string]> = [
  [THEME_CSS_FILE, renderThemeCss(config.brand)],
  [FAVICON_FILE, renderFaviconSvg(config.brand)]
];

let stale = 0;
for (const [relative, next] of outputs) {
  const file = join(root, relative);
  let current = "";
  try {
    current = await readFile(file, "utf8");
  } catch {
    // 首次生成时尚不存在
  }
  if (current === next) {
    if (!checkOnly) console.log(`✓ ${relative} 已是最新。`);
    continue;
  }
  stale += 1;
  if (checkOnly) {
    console.error(`✗ ${relative} 与 config.json 不一致，请运行 \`npm run sync:brand\` 后提交。`);
    continue;
  }
  await writeFile(file, next);
  console.log(`✓ 已生成 ${relative}。`);
}

if (checkOnly) {
  if (stale > 0) process.exit(1);
  console.log("✓ 品牌产物与 config.json 一致。");
}
