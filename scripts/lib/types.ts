/**
 * 数据形状：`config.json` 与 `data/` 的契约，以及校验之后流转于构建端的结构。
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

/**
 * `config.json` 的 `site`：新仓库必然不同的身份信息。
 *
 * 归一化之后所有字段都是可渲染的字符串：`site`/`seoDescription`/`slug`/`author`
 * 由 repo 与 name 派生，缺省值见 config-schema.ts。
 */
export interface SiteConfig {
  name: string;
  /** localStorage 键前缀、日志前缀、UA 都由它派生，必须是小写连字符形式。 */
  slug: string;
  /** BCP 47 语言标签，驱动 `<html lang>`、`og:locale` 与 Intl 日期格式。 */
  locale: string;
  tagline: string;
  description: string;
  seoDescription: string;
  /** `owner/name`；Pages 地址与仓库链接都从它推导。 */
  repo: string;
  /** 默认分支：页脚 LICENSE 直链用，改名必须同步。 */
  branch: string;
  /** 规范化后的站点绝对地址（带尾斜杠）；推导失败时为空串，由校验报错。 */
  site: string;
  license: string;
  /** 版权人：LICENSE 与 README 的 © 用它。 */
  author: string;
  contributing: string;
  /** 是否仍在「模板」状态：README 会多一行使用指引，init 之后置为 false。 */
  template: boolean;
  /** YYYY-MM-DD，供 sitemap 的 lastmod 与页脚年份使用。 */
  updated?: string;
}

/** `config.json` 的 `brand`：与主题 token 一一对应的视觉身份。 */
export interface BrandConfig {
  /** 强调色；由 sync-theme 写进 theme.generated.css 的 --color-accent。 */
  accent: { light: string; dark: string };
  /** 页面底色；同时是 `theme-color` 与 `THEMES[].metaColor` 的唯一来源。 */
  background: { light: string; dark: string };
  /** 相对站点根的图标路径（`base: "./"` 下必须是相对路径）。 */
  favicon: string;
}

/** 内容校验阈值：换内容类型时最容易需要调整的一组数。 */
export interface Limits {
  itemName: number;
  itemDescription: number;
  sectionDescription: number;
}

/** 键 → 文案；键名即 `t()` 的入参，类型由 JSON 字面量推断。 */
export type Messages = Record<string, string>;

/** `config.json` 归一化后的整体形状。 */
export interface Config {
  site: SiteConfig;
  brand: BrandConfig;
  limits: Limits;
  messages: Messages;
}

/** `data/sections.json`：分类顺序的唯一来源。 */
export interface SectionIndex {
  sections: string[];
}

/** 校验通过后的完整站点数据：配置 + 内容。 */
export interface SiteData {
  config: Config;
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
