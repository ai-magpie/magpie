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
 * 构建后处理。产物级不变量都在这里守护，任何一条不满足都直接让构建失败——
 * 静默部署一个残缺站点，比构建报错更糟。
 *
 * 1. 资源 URL 相对化：base './' 下 Astro 会注入 '/./_astro/…'，前导斜杠使它
 *    退化为根相对，github.io 子路径部署会 404。
 * 2. 404 样式内联：GitHub Pages 会把 404 停在任意丢失路径上，相对资源随之失效，
 *    保持零请求单文件。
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

        /* 相对 base 只对产物根目录的页面成立：a/b/index.html 里的 './_astro/…'
           会从 a/b/ 解析，子路径部署必然 404。宁可构建失败，也不要静默发布坏链接。 */
        const nested = htmlFiles.filter((file) => dirname(relative(outDir, file)) !== ".");
        if (nested.length > 0) {
          const names = nested.slice(0, 3).map((file) => relative(outDir, file));
          throw new Error(
            `${name}: base './' 只支持根级页面，子目录页面无法相对化：${names.join("、")}`
          );
        }

        /* 1) 相对化，并断言没有残留 */
        const pages = new Map<string, string>();
        /* 各文件处理前的磁盘原文，第 4 步做 diff 时复用，省一次逐文件重读 IO */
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

        /* 2) 404 样式内联 */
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
        /* 内联必须真的替换掉所有外链样式：下面会删除不再被其他页面引用的 chunk，
           一旦有残留，就会产出引用已删除文件的 404。 */
        if (findStylesheetLinks(html404).length > 0) {
          throw new Error(`${name}: 404 内联后仍残留外链样式表`);
        }

        /* 只有确认没有别的页面引用时才删 chunk。注意这里只在 HTML 之间查引用；
           若未来 JS 侧也会引用这些 CSS（例如 import 一段样式），需要同步覆盖，
           否则会删掉仍被脚本依赖的文件。 */
        const others = [...pages.entries()].filter(([file]) => file !== file404);
        let removed = 0;
        for (const href of inlined) {
          const shared = others.some(([, html]) => html.includes(`"${href}"`));
          if (shared) continue;
          await rm(join(outDir, href), { force: true });
          removed += 1;
        }
        pages.set(file404, html404);

        /* 3) CSP 哈希：必须在所有内联改写之后，否则哈希与最终内容对不上 */
        let hashedPages = 0;
        for (const [file, html] of pages) {
          const { html: next, injected } = injectCspHashes(html);
          if (injected > 0) {
            pages.set(file, next);
            hashedPages += 1;
          }
        }

        /* 4) 写回（只写有变化的文件；原文取自第 1 步留存的内存副本，期间无其他写入方） */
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

/** 递归收集产物里的 HTML（Astro 默认目录格式会产出 a/b/index.html）。 */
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
