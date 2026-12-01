import type { APIRoute } from "astro";
import { loadMeta } from "../lib/data.ts";
import { siteUrl } from "../../scripts/lib/site.ts";

export const GET: APIRoute = () => {
  const meta = loadMeta();
  const base = siteUrl(meta);
  /* Sitemap 文件名与 src/pages/sitemap.xml.ts 强耦合：路由由那边文件名决定，
     单独改名（如拆分多个 sitemap）时这里必须同步，否则 robots 指向 404。 */
  /* 部署形态限制：项目站点只能把本文件发布在 /magpie/robots.txt，而爬虫只读 host 根的
     /robots.txt（RFC 9309 §2.3，实测 https://ai-magpie.github.io/robots.txt 为 404），
     因此下面的 Allow / Sitemap 在换成自定义域名（或用户/组织站点）之前不会被读取，
     sitemap 现阶段只能在 Search Console 手动提交。规则本身对根站点是正确的，故保留。 */
  const body = `User-agent: *\nAllow: /\nSitemap: ${new URL("sitemap.xml", base).href}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
