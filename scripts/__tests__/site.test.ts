import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import realConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../lib/config-schema.ts";
import {
  escapeHtml,
  fullSiteLabel,
  hostOf,
  hueOf,
  initialOf,
  labelOf,
  repoPathFromGlob,
  siteOf,
  siteUrl
} from "../lib/site.ts";

/* 渲染已由 Astro 组件承担；纯工具函数仍是数据链的共享底座，保留单测。
   产物级断言依赖 `npm run site` 的产物：dist 不存在时跳过，避免单独跑 `npm test`
   时拿到 ENOENT 这种假失败（check:all 里由 site 步骤保证顺序）。 */
const distDir = resolve(import.meta.dirname, "../../dist");
/* 产物断言全部从配置派生：派生仓库改名/换语言/清空示例数据后仍然成立。 */
const config = normalizeConfig(realConfig);

async function hasDist(): Promise<boolean> {
  try {
    await access(join(distDir, "index.html"));
    return true;
  } catch {
    return false;
  }
}

const skipWithoutDist: false | string = (await hasDist())
  ? false
  : "dist 未生成（先运行 npm run site），跳过产物级断言";

test("escapeHtml 覆盖五个特殊字符", () => {
  assert.equal(escapeHtml("&<>\"'"), "&amp;&lt;&gt;&quot;&#39;");
});

test("glob key 统一成仓库相对路径", () => {
  assert.equal(repoPathFromGlob("../../data/sections/ai.json"), "data/sections/ai.json");
  assert.throws(() => repoPathFromGlob("data/sections/ai.json"), /src\/lib/);
});

test("无 site 时按仓库推导 Pages 地址", () => {
  assert.equal(siteUrl({ repo: "ai-magpie/magpie" }), "https://ai-magpie.github.io/magpie/");
  assert.equal(siteUrl({ repo: "a/b", site: "https://x.dev/" }), "https://x.dev/");
});

test("site 统一补尾斜杠并去掉 query/hash", () => {
  assert.equal(siteUrl({ repo: "a/b", site: "https://x.dev/proj" }), "https://x.dev/proj/");
  assert.equal(siteUrl({ repo: "a/b", site: "https://x.dev" }), "https://x.dev/");
  assert.equal(siteUrl({ repo: "a/b", site: "https://x.dev/p/?q=1#h" }), "https://x.dev/p/");
  assert.equal(siteUrl({ repo: "a/b", site: "  https://x.dev/p  " }), "https://x.dev/p/");
});

test("单字块首字优先拉丁字母", () => {
  assert.equal(initialOf("OpenAI GPT"), "O");
  assert.equal(initialOf("阿里 Qwen"), "Q");
  assert.equal(initialOf("快手 Kling"), "K");
  assert.equal(initialOf("本地推理"), "本");
});

test("色相档位稳定且落在 0..7", () => {
  for (const name of ["OpenAI GPT", "阿里 Qwen", "DeepSeek", "a", "很长很长的中文名字"]) {
    const step = hueOf(name);
    assert.ok(Number.isInteger(step));
    assert.ok(step >= 0 && step <= 7);
    assert.equal(hueOf(name), step);
  }
});

test("站点列去掉 www 与子域，保留两级后缀", () => {
  assert.equal(hostOf("https://www.Docs.Example.com/x"), "docs.example.com");
  assert.equal(siteOf("https://docs.example.com/x"), "example.com");
  assert.equal(siteOf("https://platform.openai.com/docs/models"), "openai.com");
  assert.equal(siteOf("https://registry.modelcontextprotocol.io/"), "modelcontextprotocol.io");
  assert.equal(siteOf("https://www.bbc.co.uk/news"), "bbc.co.uk");
  assert.equal(siteOf("不是链接"), "");
});

test("站点列：多租户域名取 owner/repo，单段产品页退回域名", () => {
  assert.equal(labelOf("https://github.com/ai-magpie/magpie"), "ai-magpie/magpie");
  assert.equal(labelOf("https://github.com/ai-magpie/magpie.git"), "ai-magpie/magpie");
  assert.equal(labelOf("https://huggingface.co/spaces/foo/bar"), "foo/bar");
  assert.equal(labelOf("https://huggingface.co/learn"), "huggingface.co");
  assert.equal(labelOf("https://ollama.com/library"), "ollama.com");
  /* owner/repo 超过 25 字符时压缩 owner（保留前 4+ 字符 + 省略号），repo 完整 */
  assert.equal(
    labelOf("https://github.com/deepseek-ai/deepseek-harness"),
    "deepsee…/deepseek-harness"
  );
  assert.equal(
    labelOf("https://github.com/strands-agents/sdk-python"),
    "strands-agents/sdk-python"
  );
  assert.equal(
    fullSiteLabel("https://github.com/deepseek-ai/deepseek-harness"),
    "deepseek-ai/deepseek-harness"
  );
});

test("产物：主页面结构与安全基线", { skip: skipWithoutDist }, async () => {
  const html = await readFile(join(distDir, "index.html"), "utf8");

  assert.ok(/^<!doctype html>/i.test(html));
  assert.ok(html.includes(`· ${config.site.name}</title>`), "title 应以站点名结尾");
  assert.ok(html.includes('rel="canonical"'));
  assert.ok((html.match(/class="row-link"/g) ?? []).length > 0, "至少渲染出一条条目");
  assert.ok(html.includes("data-search="));
  /* 用文案前缀而不是整句：换语言后配置跟着变，断言仍然有效 */
  const newTabHint = config.messages["row.newTab"]?.slice(0, 4) ?? "";
  assert.ok(newTabHint !== "" && html.includes(newTabHint), "缺少「新标签页打开」的读屏提示");
  /* CSP 基线：无内联样式、无内联脚本、无第三方资源 */
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /<style[\s>]/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
});

test("产物：404 保持单文件且无外链样式", { skip: skipWithoutDist }, async () => {
  const html = await readFile(join(distDir, "404.html"), "utf8");

  /* 只断言结构，不锁死文案：404 的说明文字会随文案迭代调整。 */
  assert.match(html, /<h1[^>]*>\s*404\s*<\/h1>/);
  assert.ok(html.includes(config.messages["notfound.home"] ?? "回到首页"));
  assert.ok(html.includes("<style>"));
  assert.ok(!html.includes('rel="stylesheet"'));
});
