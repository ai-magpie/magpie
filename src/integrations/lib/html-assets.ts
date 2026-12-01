/** 产物 HTML 的纯字符串手术：可单测，不碰文件系统。 */

import { createHash } from "node:crypto";

const STYLESHEET_LINK = /<link\b[^>]*>/gi;
const ROOT_RELATIVE_ASSET = /(?:href|src)="(\/\.\/[^"]*|\/_astro\/[^"]*)"/g;

/** base:"./" 会注入 "/./_astro/…"；前导斜杠在子路径部署会 404，统一改 "./…" */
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

/** 只认双引号属性；格式变化时返回空数组，而不是静默改错 */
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

/** CSS 里出现 `</style>`（大小写不敏感）会提前闭合标签，必须直接失败 */
export function inlineStylesheet(html: string, tag: string, css: string): string {
  if (/<\/style/i.test(css)) {
    throw new Error("CSS 含 </style，无法安全内联");
  }
  /* 找不到 tag 时静默返回原串会让调用方删掉 CSS，宁可在构建期失败 */
  if (!html.includes(tag)) {
    throw new Error(`inlineStylesheet: 找不到要内联的 link 标签（${tag}）`);
  }
  return html.replace(tag, () => `<style>\n${css}</style>`);
}

/** 内联脚本/样式的 sha256；元标签 CSP 只能走哈希 */
const CSP_TAG = /<meta[^>]*http-equiv="Content-Security-Policy"[^>]*>/;

/** 必须在所有内联改写之后；无 CSP meta 时直接失败（静默返回 0 会被浏览器拦掉） */
export function injectCspHashes(html: string): { html: string; injected: number } {
  /* 无 src 的 script 都计入哈希（含 JSON-LD）；不要过滤 */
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
  /* 判重按 directive：同一内容作脚本与样式时哈希相同，整串判重会漏注入 */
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
  /* 依赖的 `<directive> 'self'` 缺失时直接失败，否则 replace 静默不生效 */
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
