import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { normalizeConfig } from "./scripts/lib/config-schema.ts";
import config from "./config.json";
import sitePostprocess from "./src/integrations/site-postprocess.ts";

/* 配置在构建入口先归一化一次：这里只取 canonical/og 需要的站点地址。 */
const site = normalizeConfig(config).site.site;

export default defineConfig({
  /* canonical 与 og 用 config.json 推导（site.site 优先，否则按 repo 推导 Pages 地址）；
     页面内资源走相对路径 */
  site: site || undefined,
  /* 相对 base：一次构建同时兼容 `<owner>.github.io/<repo>/` 子路径与自定义域名根路径。
     Astro 会注入 '/./_astro/…'，由 site-postprocess 相对化；该方案只对产物根目录的页面成立，
     新增子目录页面会被 site-postprocess 直接拒绝（见 base 的官方约束）。 */
  base: "./",
  /* 显式固化与 directory 格式配套的 URL 形态：静态托管（含 GitHub Pages）按
     目录索引解析 /foo，URL 不带尾斜杠；避免依赖默认值被大版本更改。 */
  trailingSlash: "never",
  outDir: "dist",
  build: {
    /* site-postprocess 依赖目录格式：404.html 位于产物根、页面为 a/b/index.html */
    format: "directory",
    /* 404 内联依赖页面仍输出外链样式；auto 会在 CSS < 4KB 时改内联，后处理将无样式可内联 */
    inlineStylesheets: "never"
  },
  integrations: [sitePostprocess()],
  vite: {
    plugins: [tailwindcss()]
  }
});
