import rawConfig from "../../config.json" with { type: "json" };
import index from "../../data/sections.json" with { type: "json" };
import { validateData } from "../../scripts/lib/schema.ts";
import { repoPathFromGlob } from "../../scripts/lib/site.ts";
import type { Section, SiteData } from "../../scripts/lib/types.ts";
import { CONFIG } from "./config.ts";

/**
 * 站点数据：构建期由 Vite 静态解析，不依赖 cwd、不读文件系统。
 * 形状与 scripts/lib/io.ts 的 loadSite 一致（README 生成仍走那边）：
 * files 是仓库相对 POSIX 路径，校验统一走 schema.ts。
 *
 * 校验放在这里而不是各页面里：index / 404 / sitemap / robots 都从这一个入口取数，
 * 直接 `astro build`（绕过 npm run site 的预校验）或 dev 下访问 404 时，
 * 坏数据同样会在渲染前以可读错误失败，而不是静默产出空标题/`#undefined` 锚点。
 *
 * 配置传的是**原文**（不是 CONFIG）：归一化会保留未知字段，交给校验才能报出
 * 拼写错误；渲染端用的仍是 CONFIG 那份补全过默认值的结果。
 */
const sectionModules = import.meta.glob<{ default: Section }>("../../data/sections/*.json", {
  eager: true
});

export function loadSite(): SiteData {
  const sections = new Map<string, Section>();
  const files = new Map<string, string>();
  for (const [path, module] of Object.entries(sectionModules)) {
    const id = path
      .split("/")
      .pop()!
      .replace(/\.json$/, "");
    sections.set(id, module.default);
    files.set(id, repoPathFromGlob(path));
  }

  const data: SiteData = { config: CONFIG, index, sections, files };
  /* 单次校验覆盖：配置字段/格式、id 与文件名一致、index ↔ 文件互不缺漏、字段/URL/重复等
     （schema.ts + config-schema.ts 是唯一规则源）。 */
  const report = validateData({ ...data, config: rawConfig });
  if (report.errors.length > 0) {
    throw new Error(`数据校验失败：\n${report.errors.map((error) => `  - ${error}`).join("\n")}`);
  }
  return data;
}

/** 只取校验后的配置：404 / sitemap / robots 用它，避免绕过校验直读 JSON。 */
export function loadSiteConfig(): SiteData["config"] {
  return loadSite().config;
}
