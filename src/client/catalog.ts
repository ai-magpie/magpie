/**
 * 站点索引：search 与 spy 共享的 DOM 结构。
 *
 * 两个模块各自查 `section[data-sec]`、`[data-rail] a`、标题与 rail 徽章，
 * 选择器或结构一改就要同步两处；这里集中读取一次，双方拿同一份映射。
 * 页面单次加载内结构不变，因此结果缓存；搜索改的是元素状态（hidden/文案），映射本身不动。
 */

import { $, $$ } from "./dom.ts";

export interface Catalog {
  sections: HTMLElement[];
  sectionById: Map<string, HTMLElement>;
  h2ById: Map<string, HTMLHeadingElement | null>;
  railNav: HTMLElement | null;
  railLinks: HTMLAnchorElement[];
  railById: Map<string, HTMLAnchorElement>;
  railCount: Map<HTMLAnchorElement, HTMLElement | null>;
  railSr: Map<HTMLAnchorElement, HTMLElement | null>;
}

function readCatalog(): Catalog {
  const sections = $$<HTMLElement>("section[data-sec]");
  const sectionById = new Map<string, HTMLElement>(
    sections.map((sec) => [sec.dataset.sec ?? "", sec])
  );
  const h2ById = new Map<string, HTMLHeadingElement | null>();
  for (const sec of sections) h2ById.set(sec.dataset.sec ?? "", sec.querySelector("h2"));

  const railLinks = $$<HTMLAnchorElement>("[data-rail] a");
  const railById = new Map<string, HTMLAnchorElement>(
    railLinks.map((link) => [link.dataset.sec ?? "", link])
  );
  const railCount = new Map<HTMLAnchorElement, HTMLElement | null>(
    railLinks.map((link) => [link, link.querySelector<HTMLElement>("[data-rail-count]")])
  );
  const railSr = new Map<HTMLAnchorElement, HTMLElement | null>(
    railLinks.map((link) => [link, link.querySelector<HTMLElement>("[data-rail-sr]")])
  );

  return {
    sections,
    sectionById,
    h2ById,
    railNav: $<HTMLElement>("[data-rail] nav"),
    railLinks,
    railById,
    railCount,
    railSr
  };
}

let cached: Catalog | null = null;

/** 第一次调用时读取并缓存；页面重载会重新初始化模块。 */
export function siteCatalog(): Catalog {
  return (cached ??= readCatalog());
}
