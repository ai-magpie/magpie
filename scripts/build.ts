#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadSite } from "./lib/io.ts";
import { orderedSections } from "./lib/order.ts";
import { renderIssueForm, renderReadme } from "./lib/render.ts";
import { validateOrExit } from "./lib/schema.ts";

/**
 * 从 data/ 生成两处派生产物：
 * - `README.md`：整份文件由数据渲染
 * - `.github/ISSUE_TEMPLATE/tool-submission.yml`：只替换分类下拉那一段生成区
 *
 * 两者都必须是「同样输入 → 逐字节相同输出」，`--check` 用来在 CI 里拦下忘记重新生成。
 */
const root = resolve(import.meta.dirname, "..");
const checkOnly = process.argv.includes("--check");

const project = await loadSite(root);
validateOrExit(project, "README");

const readmePath = join(root, "README.md");
const issuePath = join(root, ".github/ISSUE_TEMPLATE/tool-submission.yml");

const issueSource = await readFile(issuePath, "utf8");
const entries = orderedSections({ index: project.index, sections: project.sections });

const outputs: ReadonlyArray<{ file: string; label: string; next: string }> = [
  { file: readmePath, label: "README.md", next: renderReadme(project) },
  { file: issuePath, label: "issue 表单", next: renderIssueForm(issueSource, entries) }
];

let stale = 0;
for (const { file, label, next } of outputs) {
  let current = "";
  try {
    current = await readFile(file, "utf8");
  } catch {
    // 首次生成时不存在
  }

  if (current === next) {
    console.log(`✓ ${label} 已是最新。`);
    continue;
  }
  stale += 1;

  if (checkOnly) {
    console.error(`✗ ${label} 与 data/ 不一致，请运行 \`npm run build\` 后提交。`);
    continue;
  }

  try {
    await writeFile(file, next);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`✗ 写入 ${label} 失败：${file}（${reason}）`);
    console.error("  常见原因：文件被占用、目录只读或权限不足。");
    process.exit(1);
  }
  console.log(`✓ 已生成 ${label}（${project.sections.size} 个分类）。`);
}

if (checkOnly && stale > 0) process.exit(1);
