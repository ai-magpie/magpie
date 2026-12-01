import type { APIRoute } from "astro";
import { loadMeta } from "../lib/data.ts";
import { isRealDate } from "../../scripts/lib/schema.ts";
import { siteUrl } from "../../scripts/lib/site.ts";

/** 最小 XML 转义：base/lastmod 来自数据，拼进 XML 前必须处理这五个字符。 */
function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** 单页站点：一条 <url> 足够；lastmod 用数据里的更新日期，避免每次构建都“有新内容”。 */
export const GET: APIRoute = () => {
  const meta = loadMeta();
  const base = siteUrl(meta);
  const lastmod = meta.updated ?? "";
  /* 校验脚本保证 updated 合法，这里仍兜底，并复用 schema 的 isRealDate：
     只测形状会让 2026-02-30 这类不存在的日期通过，sitemaps.org 的 XSD 不接受
     非法日历日期，搜索引擎对非法 lastmod 的处理也不如缺省安全——宁可省略节点。 */
  const lastmodNode =
    /^\d{4}-\d{2}-\d{2}$/.test(lastmod) && isRealDate(lastmod)
      ? `<lastmod>${escapeXml(lastmod)}</lastmod>`
      : "";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${escapeXml(base)}</loc>${lastmodNode}</url>
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
