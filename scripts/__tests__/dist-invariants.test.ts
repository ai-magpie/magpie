import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkDist } from "../lib/dist-invariants.ts";

async function fixture(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "magpie-dist-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, content);
  }
  return dir;
}

const OK_404 =
  '<!doctype html><html><head><meta name="robots" content="noindex"><style>body{}</style></head><body>404</body></html>';

/** 一份满足全部契约的最小产物。 */
function validFiles(extraIndex = ""): Record<string, string> {
  return {
    "index.html":
      '<!doctype html><html><head><link rel="stylesheet" href="./_astro/a.css"></head><body><a href="#main" id="main">x</a><script src="./_astro/a.js"></script>' +
      extraIndex +
      "</body></html>",
    "404.html": OK_404,
    "_astro/a.css": "body{}",
    "_astro/a.js": ""
  };
}

test("合格产物零错误", async (t) => {
  const dir = await fixture(validFiles());
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.deepEqual(errors, []);
});

test("根相对资源会失败", async (t) => {
  const dir = await fixture(validFiles('<img src="/_astro/a.png">'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("根相对资源")));
});

test("单引号属性里的根相对资源同样会失败", async (t) => {
  const dir = await fixture(validFiles("<img src='/_astro/a.png'>"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("根相对资源")));
});

test("srcset 里的根相对资源会失败", async (t) => {
  const dir = await fixture(validFiles('<img srcset="./_astro/a.png 1x, /_astro/b.png 2x">'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("根相对资源")));
});

test("内联样式里的根相对 url() 会失败", async (t) => {
  const dir = await fixture(validFiles("<style>.a{background:url(/_astro/a.png)}</style>"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("根相对资源")));
});

test("404 的站内导航绝对路径不算根相对资产", async (t) => {
  /* 404 停在任意丢失路径上，导航必须写成部署绝对路径；它不是资产，不该被误判 */
  const files = validFiles();
  files["404.html"] =
    '<!doctype html><html><head><meta name="robots" content="noindex"><style>body{}</style></head><body><a href="/magpie/">回首页</a></body></html>';
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.deepEqual(errors, []);
});

test("引用不存在的文件会失败", async (t) => {
  const dir = await fixture(validFiles('<img src="./_astro/missing.png">'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("不存在")));
});

test("锚点没有对应 id 会失败", async (t) => {
  const dir = await fixture(validFiles('<a href="#nope">y</a>'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("#nope")));
});

test("百分号编码的锚点按解码后比对", async (t) => {
  const dir = await fixture(validFiles('<a href="#%E5%B7%A5%E5%85%B7">z</a><div id="工具"></div>'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.deepEqual(errors, []);
});

test("重复 id 会失败", async (t) => {
  const dir = await fixture(validFiles('<div id="main"></div>'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("重复 id")));
});

test("嵌套页面按自身目录解析相对引用", async (t) => {
  const files = validFiles();
  files["sub/page.html"] =
    '<!doctype html><html><head><link rel="stylesheet" href="../_astro/a.css"></head><body></body></html>';
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.deepEqual(errors, []);
});

test("生产模式要求 CSP meta", async (t) => {
  const dir = await fixture(validFiles());
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir, { requireCsp: true });
  assert.ok(errors.some((e) => e.includes("缺少 CSP meta")));
});

test("CSP 缺少内联脚本哈希会失败", async (t) => {
  const files = validFiles(
    "<meta http-equiv=\"Content-Security-Policy\" content=\"script-src 'self' 'sha256-AAAA'\"><script>inlineGuard()</script>"
  );
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir, { requireCsp: true });
  assert.ok(errors.some((e) => e.includes("CSP 缺少内联脚本的 sha256")));
});

test("CSP meta 排在脚本之后会失败（哈希再全也保护不到前面的节点）", async (t) => {
  const inline = "inlineGuard()";
  const hash = `'sha256-${createHash("sha256").update(inline).digest("base64")}'`;
  const files = validFiles();
  files["index.html"] =
    `<!doctype html><html><head><script>${inline}</script>` +
    `<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${hash}">` +
    `</head><body></body></html>`;
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("必须位于首个内联脚本/样式之前")));
});

test("index 超出灾难上限会失败", async (t) => {
  /* 上限 1 MB，正常收录增长永远够不着，用超限 padding 直接触发 */
  const padding = `<!-- ${"x".repeat(1024 * 1024)} -->`;
  const dir = await fixture(validFiles(padding));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("超出灾难上限")));
});

test("404 缺少内联样式 / noindex 会失败", async (t) => {
  const files = validFiles();
  files["404.html"] = "<!doctype html><html><head></head><body>404</body></html>";
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("内联 <style>")));
  assert.ok(errors.some((e) => e.includes("noindex")));
});

test("404 引用外链样式会失败", async (t) => {
  const files = validFiles();
  files["404.html"] =
    '<!doctype html><html><head><meta name="robots" content="noindex"><style>body{}</style><link rel="stylesheet" href="./_astro/a.css"></head><body></body></html>';
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("外链样式")));
});

test("404 内联样式引用外部资源会失败", async (t) => {
  const files = validFiles();
  files["404.html"] =
    '<!doctype html><html><head><meta name="robots" content="noindex"><style>body{background:url(./x.png)}</style></head><body>404</body></html>';
  const dir = await fixture(files);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { errors } = await checkDist(dir);
  assert.ok(errors.some((e) => e.includes("外部资源")));
});
