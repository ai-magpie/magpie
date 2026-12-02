#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadSite } from "./lib/io.ts";
import { validateOrExit } from "./lib/schema.ts";
import { renderReadme } from "./lib/render.ts";

const root = resolve(import.meta.dirname, "..");
const readmePath = join(root, "README.md");
const checkOnly = process.argv.includes("--check");

const project = await loadSite(root);
validateOrExit(project, "README");

const next = renderReadme(project);
let current = "";
try {
  current = await readFile(readmePath, "utf8");
} catch {
  // 首次生成时不存在
}

if (current === next) {
  console.log("✓ README.md 已是最新。");
  process.exit(0);
}
if (checkOnly) {
  console.error("✗ README.md 与 data/ 不一致，请运行 `npm run build` 后提交。");
  process.exit(1);
}

try {
  await writeFile(readmePath, next);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`✗ 写入 README.md 失败：${readmePath}（${reason}）`);
  console.error("  常见原因：文件被占用、目录只读或权限不足。");
  process.exit(1);
}
console.log(`✓ 已生成 README.md（${project.sections.size} 个分类）。`);
