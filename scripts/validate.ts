#!/usr/bin/env node
import { resolve } from "node:path";
import { loadSite } from "./lib/io.ts";
import { formatReport, validateData } from "./lib/schema.ts";

const root = resolve(import.meta.dirname, "..");
const project = await loadSite(root);
const report = validateData(project);

if (report.errors.length > 0 || report.warnings.length > 0) {
  console.log(formatReport(report));
}

if (report.errors.length > 0) {
  console.error(
    `\n✗ 数据校验失败：${report.errors.length} 个错误，${report.warnings.length} 个警告。`
  );
  process.exit(1);
}

/* 校验已通过，schema 保证 items 是数组；这里只做统计，不再防御 */
const items = [...project.sections.values()].reduce(
  (total, section) => total + section.items.length,
  0
);
console.log(
  `✓ 数据校验通过：${project.sections.size} 个分类，${items} 个工具，${report.warnings.length} 个警告。`
);
