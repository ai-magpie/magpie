/**
 * 数据形状：`data/` 的 JSON 契约，以及在校验之后流转于构建端的结构。
 *
 * 这个模块刻意不 import 任何东西——它同时被 Node 脚本、Astro 页面与浏览器端
 * 模块引用，保持零依赖才能保证 `import type` 被完全擦除后不留下运行时边。
 */

/** 单个工具的字段契约。 */
export interface Item {
  name: string;
  url: string;
  description: string;
}

/** 单个分类的字段契约；`intro` 可选，`items` 允许为空数组。 */
export interface Section {
  id: string;
  title: string;
  description: string;
  intro?: string;
  items: Item[];
}

/** `data/meta.json` 的字段契约；`site` 与 `updated` 可选。 */
export interface Meta {
  title: string;
  tagline: string;
  description: string;
  /** SEO/分享描述；缺省时复用 description。 */
  seoDescription?: string;
  repo: string;
  license: string;
  contributing: string;
  /** 自定义域名；缺省时按 GitHub Pages 项目站点推导。 */
  site?: string;
  /** YYYY-MM-DD，供 sitemap 的 lastmod 使用。 */
  updated?: string;
}

/** `data/sections.json`：分类顺序的唯一来源。 */
export interface SectionIndex {
  sections: string[];
}

/** 校验通过后的完整项目数据。 */
export interface Project {
  meta: Meta;
  index: SectionIndex;
  /** 分类 id → 仓库相对 POSIX 路径（两种 loader 同语义）；渲染端不消费，供校验/链接检查脚本定位源文件。 */
  files: Map<string, string>;
  /** 分类 id → 已解析内容 */
  sections: Map<string, Section>;
}

/** 分类 + 计算出的 GitHub 兼容锚点。 */
export interface OrderedSection extends Section {
  anchor: string;
}

/** 校验结果：错误中止生成，警告只提示。 */
export interface Report {
  errors: string[];
  warnings: string[];
}
