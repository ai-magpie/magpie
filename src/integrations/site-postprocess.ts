import type { AstroIntegration } from "astro";
import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findRootRelativeAssets,
  findStylesheetLinks,
  injectCspHashes,
  inlineStylesheet,
  relativizeAssets
} from "./lib/html-assets.ts";

/**
 * 构建后处理：相对化、404 样式内联、CSP 哈希。
 * 任一不变量失败即让构建失败——静默发布残缺站点比报错更糟。
 */
export default function sitePostprocess(): AstroIntegration {
  const name = "site-postprocess";
  return {
    name,
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const htmlFiles = await listHtmlFiles(outDir);
        if (htmlFiles.length === 0) {
          throw new Error(`${name}: ${outDir} 下没有任何 HTML，构建产物不完整`);
        }

        /* 相对 base 只对根目录页面成立；子目录页面会解析错，宁可失败 */
        const nested = htmlFiles.filter((file) => dirname(relative(outDir, file)) !== ".");
        if (nested.length > 0) {
          const names = nested.slice(0, 3).map((file) => relative(outDir, file));
          throw new Error(
            `${name}: base './' 只支持根级页面，子目录页面无法相对化：${names.join("、")}`
          );
        }

        const pages = new Map<string, string>();
        const originals = new Map<string, string>();
        let rewritten = 0;
        for (const file of htmlFiles) {
          const raw = await readFile(file, "utf8");
          originals.set(file, raw);
          const { html, count } = relativizeAssets(raw);
          const leftovers = findRootRelativeAssets(html);
          if (leftovers.length > 0) {
            throw new Error(
              `${name}: ${relative(outDir, file)} 仍有根相对资源：${leftovers.slice(0, 3).join("、")}`
            );
          }
          rewritten += count;
          pages.set(file, html);
        }

        const file404 = join(outDir, "404.html");
        const page404 = pages.get(file404);
        if (!page404) {
          throw new Error(`${name}: 找不到 404.html（404 是构建必产物）`);
        }
        let html404 = page404;
        const links = findStylesheetLinks(html404);
        if (links.length === 0) {
          throw new Error(`${name}: 404.html 没有可内联的样式表，零请求策略已失效`);
        }

        const inlined: string[] = [];
        for (const { tag, href } of links) {
          const cssFile = join(outDir, href);
          let css: string;
          try {
            css = await readFile(cssFile, "utf8");
          } catch {
            throw new Error(`${name}: 读取 404 样式 ${href} 失败，无法内联`);
          }
          html404 = inlineStylesheet(html404, tag, css);
          inlined.push(href);
        }
        /* 必须替换掉所有外链样式，否则后面删 chunk 会产出坏 404 */
        if (findStylesheetLinks(html404).length > 0) {
          throw new Error(`${name}: 404 内联后仍残留外链样式表`);
        }

        /* 只在 HTML 间查引用；未来若 JS 也引 CSS，需要同步覆盖 */
        const others = [...pages.entries()].filter(([file]) => file !== file404);
        let removed = 0;
        for (const href of inlined) {
          const shared = others.some(([, html]) => html.includes(`"${href}"`));
          if (shared) continue;
          await rm(join(outDir, href), { force: true });
          removed += 1;
        }
        pages.set(file404, html404);

        let hashedPages = 0;
        for (const [file, html] of pages) {
          const { html: next, injected } = injectCspHashes(html);
          if (injected > 0) {
            pages.set(file, next);
            hashedPages += 1;
          }
        }

        for (const [file, html] of pages) {
          if (html !== originals.get(file)) {
            await writeFile(file, html);
          }
        }

        logger.info(
          `${name}: 相对化 ${rewritten} 处，404 内联 ${inlined.length} 个样式，回收 ${removed} 个 chunk，注入 CSP 哈希 ${hashedPages} 页`
        );
      }
    }
  };
}

async function listHtmlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listHtmlFiles(full)));
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}
