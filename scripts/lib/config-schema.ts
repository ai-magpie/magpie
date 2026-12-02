/**
 * `config.json` 的归一化与校验。纯函数，不碰文件系统，便于单测。
 *
 * 归一化只做两件事：**补缺省值**、**派生可推导字段**（site / seoDescription /
 * slug / author）。非法值原样保留，交给 validateConfig 报错——若在这里悄悄
 * 替换成默认值，用户拼错的 locale 会被静默吞掉，模板最难排查的正是这类问题。
 *
 * 输入来自磁盘上的 JSON，参数类型用 `unknown`：归一化器要在形状不可信时也能跑完。
 */

import { isRecord, isText } from "./guards.ts";
import { isRealDate, normalizeUrl } from "./format.ts";
import { siteUrl } from "./site.ts";
import { slugify } from "./slug.ts";
import type { Config, Limits, Messages, Report, SiteConfig } from "./types.ts";

export const DEFAULT_LIMITS: Readonly<Limits> = {
  itemName: 60,
  itemDescription: 160,
  sectionDescription: 55
};

const DEFAULT_ACCENT = { light: "#0f766e", dark: "#23ab9c" } as const;
const DEFAULT_BACKGROUND = { light: "#fbfbfc", dark: "#0a0a0c" } as const;
const DEFAULT_FAVICON = "assets/favicon.svg";
const DEFAULT_LOCALE = "zh-CN";
const DEFAULT_BRANCH = "main";
const DEFAULT_LICENSE = "MIT";

const HEX = /^#[0-9a-fA-F]{6}$/;
const LOCALE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const REPO = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+$/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const BRANCH = /^[A-Za-z0-9._/-]+$/;

const CONFIG_FIELDS: readonly string[] = ["site", "brand", "limits", "messages"];
const SITE_FIELDS: readonly string[] = [
  "name",
  "slug",
  "locale",
  "tagline",
  "description",
  "seoDescription",
  "repo",
  "branch",
  "site",
  "license",
  "author",
  "contributing",
  "template",
  "updated"
];
const BRAND_FIELDS: readonly string[] = ["accent", "background", "favicon"];
const LIMIT_FIELDS: readonly string[] = ["itemName", "itemDescription", "sectionDescription"];

/** 必填字段：缺失就报错，`undefined` 之外的非法值也原样保留到校验。 */
function keep(value: unknown, fallback: string): string {
  return value === undefined ? fallback : (value as string);
}

/** 安全取字符串：只用于「拼路径/拆分」这类不能对非字符串动手的地方。 */
function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** 数值字段同上：只在缺失时补默认，非法类型留给校验。 */
function keepNumber(value: unknown, fallback: number): number {
  return value === undefined ? fallback : (value as number);
}

/** 成对的颜色：只补缺省的那一档，非法值原样保留交给校验统一报错。 */
function colorPair(
  value: unknown,
  fallback: Readonly<{ light: string; dark: string }>
): { light: string; dark: string } {
  const source = isRecord(value) ? value : {};
  return {
    light: keep(source.light, fallback.light),
    dark: keep(source.dark, fallback.dark)
  };
}

/** 站点地址：优先 meta.site，否则按 GitHub Pages 项目站点推导；失败留空由校验报错。 */
function resolveSite(repo: string, site: unknown): string {
  const repoInput = REPO.test(repo) ? repo : "owner/repo";
  const explicit = str(site).trim();
  if (explicit !== "") {
    try {
      return siteUrl({ repo: repoInput, site: explicit });
    } catch {
      return "";
    }
  }
  if (!REPO.test(repo)) return "";
  try {
    return siteUrl({ repo });
  } catch {
    return "";
  }
}

/**
 * 归一化配置：补缺省、派生字段，其余原样透传（含未知字段，供校验提示拼写错误）。
 *
 * 未知字段刻意保留：`validateData` 拿到的就是这份对象，只有留着它们才能报
 * 「未被识别的字段」。渲染端只读已知字段，多出来的键不影响产物。
 */
export function normalizeConfig(raw: unknown): Config {
  const source = isRecord(raw) ? raw : {};
  const rawSite = isRecord(source.site) ? source.site : {};
  const rawBrand = isRecord(source.brand) ? source.brand : {};
  const rawLimits = isRecord(source.limits) ? source.limits : {};

  const name = keep(rawSite.name, "");
  const repo = keep(rawSite.repo, "");
  const updated = keep(rawSite.updated, "");

  return {
    ...source,
    site: {
      ...rawSite,
      name,
      slug: keep(rawSite.slug, slugify(str(name)) || "site"),
      locale: keep(rawSite.locale, DEFAULT_LOCALE),
      tagline: keep(rawSite.tagline, ""),
      description: keep(rawSite.description, ""),
      seoDescription: keep(rawSite.seoDescription, str(rawSite.description)),
      repo,
      branch: keep(rawSite.branch, DEFAULT_BRANCH),
      site: resolveSite(str(repo), rawSite.site),
      license: keep(rawSite.license, DEFAULT_LICENSE),
      author: keep(rawSite.author, str(repo).split("/")[0] ?? ""),
      contributing: keep(rawSite.contributing, ""),
      template: rawSite.template === undefined ? false : (rawSite.template as boolean),
      ...(updated === "" ? {} : { updated })
    } satisfies SiteConfig,
    brand: {
      ...rawBrand,
      accent: colorPair(rawBrand.accent, DEFAULT_ACCENT),
      background: colorPair(rawBrand.background, DEFAULT_BACKGROUND),
      favicon: keep(rawBrand.favicon, DEFAULT_FAVICON)
    },
    limits: {
      itemName: keepNumber(rawLimits.itemName, DEFAULT_LIMITS.itemName),
      itemDescription: keepNumber(rawLimits.itemDescription, DEFAULT_LIMITS.itemDescription),
      sectionDescription: keepNumber(
        rawLimits.sectionDescription,
        DEFAULT_LIMITS.sectionDescription
      )
    },
    messages: isRecord(source.messages) ? (source.messages as Messages) : {}
  };
}

/** 阈值取值：校验前用归一化结果，非法值回落到默认，避免阈值本身把校验搞崩。 */
export function limitsOf(raw: unknown): Limits {
  const source = isRecord(raw) && isRecord(raw.limits) ? raw.limits : {};
  const pick = (value: unknown, fallback: number): number =>
    typeof value === "number" && Number.isInteger(value) && value > 0 ? value : fallback;
  return {
    itemName: pick(source.itemName, DEFAULT_LIMITS.itemName),
    itemDescription: pick(source.itemDescription, DEFAULT_LIMITS.itemDescription),
    sectionDescription: pick(source.sectionDescription, DEFAULT_LIMITS.sectionDescription)
  };
}

/**
 * 校验 `config.json`（通常是 normalizeConfig 的产物）。
 *
 * 未知字段只警告：模板使用者可能留着上一版的字段，不该因此构建失败。
 */
export function validateConfig(raw: unknown): Report {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isRecord(raw)) {
    errors.push("config.json 必须是一个 JSON 对象");
    return { errors, warnings };
  }

  for (const key of Object.keys(raw)) {
    if (!CONFIG_FIELDS.includes(key)) {
      warnings.push(`config.json 含未被识别的字段 "${key}"，将被忽略`);
    }
  }

  const site = raw.site;
  if (!isRecord(site)) {
    errors.push('config.json 缺少 "site" 对象');
  } else {
    for (const field of ["name", "tagline", "description", "license", "contributing"] as const) {
      if (!isText(site[field])) {
        errors.push(`config.json 的 "site.${field}" 必须是非空字符串`);
      }
    }

    const repo = site.repo;
    if (!isText(repo)) {
      errors.push('config.json 的 "site.repo" 必须是非空字符串');
    } else if (!REPO.test(repo)) {
      errors.push(
        `config.json 的 "site.repo" 必须是 owner/name 形式（当前为 ${JSON.stringify(repo)}）`
      );
    }

    /* site 是归一化后的绝对值：为空说明既没给 site，也无法从 repo 推导 */
    const url = site.site;
    if (!isText(url)) {
      errors.push(
        'config.json 无法确定站点地址：请提供 "site.site"，或让 "site.repo" 为 owner/name 形式'
      );
    } else if (!normalizeUrl(url)) {
      errors.push(
        `config.json 的 "site.site" 必须是可解析的 https 链接（当前为 ${JSON.stringify(url)}）`
      );
    }

    if (site.slug !== undefined && (!isText(site.slug) || !SLUG.test(site.slug))) {
      errors.push('config.json 的 "site.slug" 只能是小写字母、数字与连字符');
    }
    if (site.locale !== undefined && (!isText(site.locale) || !LOCALE.test(site.locale))) {
      errors.push('config.json 的 "site.locale" 必须是 BCP 47 语言标签（如 zh-CN、en-US）');
    }
    if (site.branch !== undefined && (!isText(site.branch) || !BRANCH.test(site.branch))) {
      errors.push('config.json 的 "site.branch" 必须是合法的分支名');
    }
    if (site.author !== undefined && !isText(site.author)) {
      errors.push('config.json 的 "site.author" 必须是非空字符串');
    }
    if (site.template !== undefined && typeof site.template !== "boolean") {
      errors.push('config.json 的 "site.template" 必须是布尔值');
    }
    if (site.seoDescription !== undefined && !isText(site.seoDescription)) {
      errors.push('config.json 的 "site.seoDescription" 必须是非空字符串');
    }
    if (site.updated !== undefined) {
      const updated = site.updated;
      const valid = isText(updated) && /^\d{4}-\d{2}-\d{2}$/.test(updated) && isRealDate(updated);
      if (!valid) errors.push('config.json 的 "site.updated" 必须是真实存在的 YYYY-MM-DD 日期');
    }

    for (const key of Object.keys(site)) {
      if (!SITE_FIELDS.includes(key)) {
        warnings.push(`config.json 的 "site" 含未被识别的字段 "${key}"，将被忽略`);
      }
    }
  }

  const brand = raw.brand;
  if (brand !== undefined) {
    if (!isRecord(brand)) {
      errors.push('config.json 的 "brand" 必须是对象');
    } else {
      for (const field of ["accent", "background"] as const) {
        const pair = brand[field];
        if (pair === undefined) continue;
        if (!isRecord(pair)) {
          errors.push(`config.json 的 "brand.${field}" 必须是对象`);
          continue;
        }
        for (const mode of ["light", "dark"] as const) {
          const value = pair[mode];
          if (!isText(value) || !HEX.test(value)) {
            errors.push(`config.json 的 "brand.${field}.${mode}" 必须是 #rrggbb 形式`);
          }
        }
        for (const key of Object.keys(pair)) {
          if (!["light", "dark"].includes(key)) {
            warnings.push(`config.json 的 "brand.${field}" 含未被识别的字段 "${key}"，将被忽略`);
          }
        }
      }
      if (brand.favicon !== undefined && !isText(brand.favicon)) {
        errors.push('config.json 的 "brand.favicon" 必须是非空字符串');
      }
      for (const key of Object.keys(brand)) {
        if (!BRAND_FIELDS.includes(key)) {
          warnings.push(`config.json 的 "brand" 含未被识别的字段 "${key}"，将被忽略`);
        }
      }
    }
  }

  const limits = raw.limits;
  if (limits !== undefined) {
    if (!isRecord(limits)) {
      errors.push('config.json 的 "limits" 必须是对象');
    } else {
      for (const field of LIMIT_FIELDS) {
        const value = limits[field];
        if (
          value !== undefined &&
          (typeof value !== "number" || !Number.isInteger(value) || value <= 0)
        ) {
          errors.push(`config.json 的 "limits.${field}" 必须是正整数`);
        }
      }
      for (const key of Object.keys(limits)) {
        if (!LIMIT_FIELDS.includes(key)) {
          warnings.push(`config.json 的 "limits" 含未被识别的字段 "${key}"，将被忽略`);
        }
      }
    }
  }

  const messages = raw.messages;
  if (messages === undefined) {
    errors.push('config.json 缺少 "messages" 对象');
  } else if (!isRecord(messages)) {
    errors.push('config.json 的 "messages" 必须是对象');
  } else {
    if (Object.keys(messages).length === 0) {
      errors.push('config.json 的 "messages" 不能为空');
    }
    for (const [key, value] of Object.entries(messages)) {
      if (!isText(value)) errors.push(`config.json 的文案 "messages.${key}" 必须是非空字符串`);
    }
  }

  return { errors, warnings };
}
