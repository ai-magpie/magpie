/**
 * 产物 HTML 的纯字符串手术：可被单测直接调用，不碰文件系统。
 * @module
 */

import { createHash } from "node:crypto";

const STYLESHEET_LINK = /<link\b[^>]*>/gi;
const ROOT_RELATIVE_ASSET = /(?:href|src)="(\/\.\/[^"]*|\/_astro\/[^"]*)"/g;

/**
 * base: "./" 会让 Astro 注入 `="/./_astro/…"`，前导斜杠使它退化为根相对，
 * 子路径部署会 404。这里统一改写成 `="./_astro/…"`。
 */
export function relativizeAssets(html: string): { html: string; count: number } {
  let count = 0;
  const next = html.replaceAll('="/./', () => {
    count += 1;
    return '="./';
  });
  return { html: next, count };
}

/** 相对化之后仍残留的根相对资源（任何一条都意味着构建产物不可用）。 */
export function findRootRelativeAssets(html: string): string[] {
  return [...html.matchAll(ROOT_RELATIVE_ASSET)].map((match) => match[1]!);
}

/**
 * 找出所有 rel=stylesheet 的 link 标签。只认双引号属性——Astro 的产物格式固定，
 * 若将来格式变化，这里会返回空数组而不是静默改错。
 */
export function findStylesheetLinks(html: string): Array<{ tag: string; href: string }> {
  const links: Array<{ tag: string; href: string }> = [];
  for (const match of html.matchAll(STYLESHEET_LINK)) {
    const tag = match[0];
    if (!/\brel="stylesheet"/i.test(tag)) continue;
    const href = tag.match(/\bhref="([^"]*)"/i);
    if (href) links.push({ tag, href: href[1]! });
  }
  return links;
}

/**
 * 把某个 link 标签替换成内联 style。CSS 里出现 `</style>` 会提前闭合标签
 * （HTML 对结束标签大小写不敏感，`</STYLE>` 同样致命），这种输入必须直接失败
 * 而不是悄悄产出坏 HTML。
 * @param tag 完整的 link 标签
 */
export function inlineStylesheet(html: string, tag: string, css: string): string {
  if (/<\/style/i.test(css)) {
    throw new Error("CSS 含 </style，无法安全内联");
  }
  /* replace 找不到 tag 时静默返回原串：调用方会误以为内联成功并删掉对应 CSS，
     留下一个引用已删除文件的页面。宁可在构建期失败。 */
  if (!html.includes(tag)) {
    throw new Error(`inlineStylesheet: 找不到要内联的 link 标签（${tag}）`);
  }
  return html.replace(tag, () => `<style>\n${css}</style>`);
}

/** 内联脚本 / 样式的 CSP 哈希。元标签 CSP 不支持 nonce 的可靠分发，哈希是静态站的正解。 */
const CSP_TAG = /<meta[^>]*http-equiv="Content-Security-Policy"[^>]*>/;

/**
 * 把页面里的内联 <script> / <style> 的 sha256 注入 CSP。
 * 必须在所有内联改写（例如 404 样式内联）完成之后调用。
 *
 * 页面有内联内容却没有可注入的 CSP meta 时直接失败：静默返回 0 会让浏览器
 * 拦掉这些脚本/样式，而构建看起来仍然成功。
 */
export function injectCspHashes(html: string): { html: string; injected: number } {
  /* 注意：这里按「无 src 的 script」提取，JSON-LD 数据块（type="application/ld+json"）
     也会计入哈希——这是刻意行为：CSP 对所有无 src 的 script 一视同仁，单独过滤反而
     会让数据块被拦。不要在这里实现过滤。 */
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1]!)
    .filter((text) => text.trim() !== "");
  const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(
    (match) => match[1]!
  );

  const tag = html.match(CSP_TAG)?.[0];
  const content = tag?.match(/content="([^"]*)"/);
  if (!tag || !content) {
    if (inlineScripts.length > 0 || inlineStyles.length > 0) {
      throw new Error("页面含内联脚本/样式但没有可注入的 CSP meta，无法计算哈希");
    }
    return { html, injected: 0 };
  }

  const hashesOf = (texts: string[]): string[] => [
    ...new Set(
      texts.map((text) => `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`)
    )
  ];

  let csp = content[1]!;
  /* 过滤已存在的哈希：重复注入（如对同一页面二次处理）必须是无操作，否则 CSP
     会逐次膨胀、产物字节不稳定。判重按指令（directive）进行，而不是在整条 CSP
     里 includes：同一段内容若同时作为脚本与样式出现，哈希完全相同，整串判重
     会让后一个指令漏注入。 */
  const directiveValue = (directive: string): string => {
    const match = csp.match(new RegExp(`(?:^|;)\\s*${directive}\\s+([^;]*)`));
    return match?.[1] ?? "";
  };
  const scriptHashes = hashesOf(inlineScripts).filter(
    (hash) => !directiveValue("script-src").includes(hash)
  );
  const styleHashes = hashesOf(inlineStyles).filter(
    (hash) => !directiveValue("style-src").includes(hash)
  );
  /* 注入依赖策略里存在精确的 `<directive> 'self'`；缺了就直接失败，
     否则 replace 静默不生效，产物里脚本还会被拦掉。 */
  const inject = (directive: string, hashes: string[]): void => {
    if (hashes.length === 0) return;
    const marker = `${directive} 'self'`;
    if (!csp.includes(marker)) {
      throw new Error(`CSP 缺少 ${marker}，无法注入内联哈希`);
    }
    csp = csp.replace(marker, `${marker} ${hashes.join(" ")}`);
  };
  inject("script-src", scriptHashes);
  inject("style-src", styleHashes);

  const nextTag = tag.replace(content[0], `content="${csp}"`);
  return {
    html: html.replace(tag, () => nextTag),
    injected: scriptHashes.length + styleHashes.length
  };
}
