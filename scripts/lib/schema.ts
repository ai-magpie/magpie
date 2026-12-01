/**
 * 数据校验。纯函数，不碰文件系统，便于单测。
 *
 * 输入是磁盘上读来的 JSON，所以参数类型是 `unknown` 而不是 `Project`：
 * 校验器的职责正是审问不可信的形状，先断言成合法类型再检查就失去意义了。
 */

import { isRecord, isText } from "./guards.ts";
import type { Project, Report } from "./types.ts";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const META_FIELDS: readonly string[] = [
  "title",
  "tagline",
  "description",
  "repo",
  "license",
  "contributing"
];
const SECTION_FIELDS: readonly string[] = ["id", "title", "description", "intro", "items"];
const ITEM_FIELDS: readonly string[] = ["name", "url", "description"];
const META_ALLOWED = new Set<string>([...META_FIELDS, "site", "updated", "seoDescription"]);
const MAX_ITEM_NAME = 60;
const MAX_ITEM_DESCRIPTION = 160;
/* 分类描述的显示宽度上限：卡片头在页面上按单行排布，55 是桌面/手机
   全视口单行的经验阈值（本日无头浏览器实测：50 宽单行、56 宽在 640px 折行）。 */
const MAX_SECTION_DISPLAY = 55;

/** 校验入口的输入：字段可能缺失或形状错误，files/sections 由加载器保证存在。
 *  用只读 Map：校验器不修改数据，也让 Map<string, Section> 这类具体类型可直接传入。 */
export interface ValidationInput {
  meta?: unknown;
  index?: unknown;
  files: ReadonlyMap<string, string>;
  sections: ReadonlyMap<string, unknown>;
}

/**
 * 归一化 URL，用于判重：忽略协议大小写、末尾斜杠与 fragment。
 * 只接受可解析的 https 链接。
 *
 * 返回 null 的两种原因（不可解析 / 非 https）由调用方统一表述为
 * 「必须是可解析的 https 链接」；若要区分提示，可让本函数返回带原因的结果。
 */
export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;

  const path = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
}

/** YYYY-MM-DD 且真实存在（排除 2026-02-30 这类日期）。
 *  导出给 sitemap 的 lastmod 兜底复用：同一条规则只写一次，避免两处漂移。 */
export function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * 显示宽度估算：全角字符（中日韩文字与全角标点）记 1，其余约 0.5。
 * 页面按显示宽度排版，按字符数限制会被拉丁字符稀释（同是 55 字符，
 * 拉丁串远窄于中文串），宽度估才能对上「超长折行」的实际观感。
 */
const WIDE_CHAR =
  /[\u1100-\u115f\u2e80-\u30ff\u3100-\u318f\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/u;

export function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) width += WIDE_CHAR.test(char) ? 1 : 0.5;
  return width;
}

export function validateData({ meta, index, files, sections }: ValidationInput): Report {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isRecord(meta)) {
    errors.push("data/meta.json 必须是一个 JSON 对象");
  } else {
    for (const field of META_FIELDS) {
      if (!isText(meta[field])) errors.push(`data/meta.json 缺少非空字段 "${field}"`);
    }
    if (meta.site !== undefined && (!isText(meta.site) || !normalizeUrl(meta.site))) {
      errors.push('data/meta.json 的 "site" 必须是可解析的 https 链接');
    }
    if (meta.seoDescription !== undefined && !isText(meta.seoDescription)) {
      errors.push('data/meta.json 的 "seoDescription" 必须是非空字符串');
    }
    if (meta.updated !== undefined) {
      const updated = meta.updated;
      const valid = isText(updated) && /^\d{4}-\d{2}-\d{2}$/.test(updated) && isRealDate(updated);
      if (!valid) errors.push('data/meta.json 的 "updated" 必须是真实存在的 YYYY-MM-DD 日期');
    }
    for (const key of Object.keys(meta)) {
      if (!META_ALLOWED.has(key)) {
        warnings.push(`data/meta.json 含未被识别的字段 "${key}"，将被忽略`);
      }
    }
  }

  if (!isRecord(index) || !Array.isArray(index.sections)) {
    errors.push('data/sections.json 必须包含 "sections" 数组');
    return { errors, warnings };
  }

  const order: unknown[] = index.sections;
  if (order.length === 0) errors.push('data/sections.json 的 "sections" 不能为空');

  const ids = new Set<string>();
  order.forEach((id, position) => {
    if (!isText(id) || !ID_PATTERN.test(id)) {
      errors.push(
        `data/sections.json 第 ${position + 1} 个分类的 id 不合法（小写字母、数字、连字符）：${JSON.stringify(id)}`
      );
      return;
    }
    if (ids.has(id)) errors.push(`data/sections.json 重复引用分类 id "${id}"`);
    ids.add(id);
  });

  for (const id of files.keys()) {
    if (!ids.has(id)) errors.push(`分类文件 data/sections/${id}.json 未被 data/sections.json 引用`);
  }

  const titles = new Map<string, string>();
  const urls = new Map<string, string>();

  for (const id of ids) {
    const section = sections.get(id);
    const at = `data/sections/${id}.json`;

    if (!section) {
      errors.push(`缺少分类文件 ${at}`);
      continue;
    }
    if (!isRecord(section)) {
      errors.push(`${at} 必须是一个 JSON 对象`);
      continue;
    }
    if (section.id !== id) {
      errors.push(`${at} 的 "id" 必须为 "${id}"，实际为 ${JSON.stringify(section.id)}`);
    }

    if (!isText(section.title)) {
      errors.push(`${at} 缺少非空字段 "title"`);
    } else {
      const title = section.title.trim();
      if (titles.has(title)) {
        errors.push(`分类标题重复："${title}"（${titles.get(title)} 与 ${at}）`);
      } else {
        titles.set(title, at);
      }
      if (/[^\p{L}\p{N}\p{M}\s_-]/u.test(title)) {
        warnings.push(`${at} 的标题含 emoji 或符号，GitHub 锚点可能与目录不一致：${title}`);
      }
    }

    if (!isText(section.description)) {
      errors.push(`${at} 缺少非空字段 "description"`);
    } else {
      const width = displayWidth(section.description);
      if (width > MAX_SECTION_DISPLAY) {
        warnings.push(
          `${at} 的分类描述显示宽度约 ${Math.round(width)}，超过 ${MAX_SECTION_DISPLAY}（卡片头按单行排布，超宽会折行）`
        );
      }
    }
    if (section.intro !== undefined && !isText(section.intro)) {
      warnings.push(`${at} 的 "intro" 应为非空字符串，已忽略`);
    }

    for (const key of Object.keys(section)) {
      if (!SECTION_FIELDS.includes(key)) {
        warnings.push(`${at} 含未被识别的字段 "${key}"，将被忽略`);
      }
    }

    if (!Array.isArray(section.items)) {
      errors.push(`${at} 的 "items" 必须是数组`);
      continue;
    }
    if (section.items.length === 0) warnings.push(`${at} 没有工具`);

    section.items.forEach((item: unknown, position: number) => {
      const where = `${at} 第 ${position + 1} 个工具`;
      if (!isRecord(item)) {
        errors.push(`${where} 必须是对象`);
        return;
      }
      for (const field of ITEM_FIELDS) {
        if (!isText(item[field])) errors.push(`${where} 缺少非空字段 "${field}"`);
      }
      for (const key of Object.keys(item)) {
        if (!ITEM_FIELDS.includes(key)) {
          warnings.push(`${where} 含未被识别的字段 "${key}"，将被忽略`);
        }
      }
      if (isText(item.name) && item.name.length > MAX_ITEM_NAME) {
        warnings.push(`${where} 名称超过 ${MAX_ITEM_NAME} 字符`);
      }
      if (isText(item.description) && item.description.length > MAX_ITEM_DESCRIPTION) {
        warnings.push(`${where} 描述超过 ${MAX_ITEM_DESCRIPTION} 字符`);
      }
      if (!isText(item.url)) return;

      const normalized = normalizeUrl(item.url);
      if (!normalized) {
        errors.push(`${where} 的 URL 必须是可解析的 https 链接：${item.url}`);
        return;
      }
      if (urls.has(normalized)) {
        errors.push(`${where} 的 URL 与 ${urls.get(normalized)} 重复：${item.url}`);
      } else {
        urls.set(normalized, where);
      }
    });
  }

  return { errors, warnings };
}

/**
 * 校验并打印报告；有错误时打印并以非零码退出进程。
 * 供各入口脚本（build）复用，保证提示一致。
 */
export function validateOrExit(project: Project, what: string): void {
  const report = validateData(project);

  if (report.errors.length > 0) {
    console.error(formatReport(report));
    console.error(`\n✗ 数据校验失败：${report.errors.length} 个错误，未生成${what}。`);
    process.exit(1);
  }
  if (report.warnings.length > 0) console.warn(formatReport(report));
}

export function formatReport({ errors, warnings }: Report): string {
  return [
    ...errors.map((error) => `✗ ${error}`),
    ...warnings.map((warning) => `! ${warning}`)
  ].join("\n");
}
