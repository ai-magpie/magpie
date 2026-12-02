/**
 * 数据校验。纯函数，不碰文件系统，便于单测。
 *
 * 输入是磁盘上读来的 JSON，所以参数类型是 `unknown` 而不是 `SiteData`：
 * 校验器的职责正是审问不可信的形状，先断言成合法类型再检查就失去意义了。
 *
 * 配置校验不在这里重写：`validateData` 把 `config` 交给 config-schema.ts，
 * 再把两份报告合并成一份，调用方仍然只有一个入口、一份输出格式。
 */

import { limitsOf, validateConfig } from "./config-schema.ts";
import { normalizeUrl } from "./format.ts";
import { isRecord, isText } from "./guards.ts";
import type { Report, SiteData } from "./types.ts";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const SECTION_FIELDS: readonly string[] = ["id", "title", "description", "intro", "items"];
const ITEM_FIELDS: readonly string[] = ["name", "url", "description"];

/** 校验入口的输入：字段可能缺失或形状错误，files/sections 由加载器保证存在。
 *  用只读 Map：校验器不修改数据，也让 Map<string, Section> 这类具体类型可直接传入。 */
export interface ValidationInput {
  /** 归一化后的配置（含未知字段，供拼写检查）；缺省时跳过配置校验。 */
  config?: unknown;
  index?: unknown;
  files: ReadonlyMap<string, string>;
  sections: ReadonlyMap<string, unknown>;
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

export function validateData({ config, index, files, sections }: ValidationInput): Report {
  /* 配置与内容共用一份报告：调用方（build / validate / 页面）只需处理一种输出。 */
  const configReport = validateConfig(config);
  const errors: string[] = [...configReport.errors];
  const warnings: string[] = [...configReport.warnings];
  const limits = limitsOf(config);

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
      if (width > limits.sectionDescription) {
        warnings.push(
          `${at} 的分类描述显示宽度约 ${Math.round(width)}，超过 ${limits.sectionDescription}（卡片头按单行排布，超宽会折行）`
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
      if (isText(item.name) && item.name.length > limits.itemName) {
        warnings.push(`${where} 名称超过 ${limits.itemName} 字符`);
      }
      if (isText(item.description) && item.description.length > limits.itemDescription) {
        warnings.push(`${where} 描述超过 ${limits.itemDescription} 字符`);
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
export function validateOrExit(project: SiteData, what: string): void {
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
