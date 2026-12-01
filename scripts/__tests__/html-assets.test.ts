import test from "node:test";
import assert from "node:assert/strict";
import {
  findRootRelativeAssets,
  findStylesheetLinks,
  injectCspHashes,
  inlineStylesheet,
  relativizeAssets
} from "../../src/integrations/lib/html-assets.ts";

test("相对化 Astro 的 /./ 前缀并计数", () => {
  const input =
    '<link rel="stylesheet" href="/./_astro/a.css"><script src="/./_astro/b.js"></script>';
  const { html, count } = relativizeAssets(input);
  assert.equal(count, 2);
  assert.ok(html.includes('href="./_astro/a.css"'));
  assert.ok(html.includes('src="./_astro/b.js"'));
  assert.deepEqual(findRootRelativeAssets(html), []);
});

test("残留的根相对资源会被发现", () => {
  assert.deepEqual(findRootRelativeAssets('<img src="/_astro/a.png">'), ["/_astro/a.png"]);
  assert.deepEqual(findRootRelativeAssets('<script src="/./_astro/x.js"></script>'), [
    "/./_astro/x.js"
  ]);
});

test("单引号属性不在契约内：不误改、也不误判为已修好", () => {
  const { html, count } = relativizeAssets("<script src='/./_astro/x.js'></script>");
  assert.equal(count, 0);
  assert.ok(html.includes("/./"));
  assert.deepEqual(findRootRelativeAssets(html), []);
});

test("只收集 rel=stylesheet 的 link", () => {
  const html =
    '<link rel="preload" as="font" href="/./_astro/f.woff2">' +
    '<link rel="stylesheet" href="/./_astro/a.css">' +
    '<link rel="icon" href="assets/favicon.svg">';
  const links = findStylesheetLinks(html);
  assert.equal(links.length, 1);
  assert.equal(links[0]!.href, "/./_astro/a.css");
});

test("内联样式只替换指定的那一个标签", () => {
  const html = '<link rel="stylesheet" href="./a.css"><link rel="stylesheet" href="./b.css">';
  const out = inlineStylesheet(html, '<link rel="stylesheet" href="./a.css">', "body{color:red}");
  assert.ok(out.includes("<style>\nbody{color:red}</style>"));
  assert.ok(out.includes('href="./b.css"'));
});

test("目标 link 不存在时失败，而不是静默 no-op", () => {
  /* 上层会据此删除对应 CSS 文件：no-op 会留下引用已删除资源的页面 */
  assert.throws(
    () =>
      inlineStylesheet(
        '<link rel="stylesheet" href="./a.css">',
        '<link rel="stylesheet" href="./b.css">',
        "body{}"
      ),
    /找不到/
  );
});

test("CSS 含 </style> 时拒绝内联（防标签逃逸）", () => {
  assert.throws(
    () => inlineStylesheet("<link>", "<link>", 'a::after{content:"</style>"}'),
    /<\/style/
  );
});

const CSP_META =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'self'; script-src 'self'\">";

test("CSP 注入内联脚本与样式的 sha256", () => {
  const { html, injected } = injectCspHashes(`${CSP_META}<style>a{}</style><script>x()</script>`);

  assert.equal(injected, 2);
  assert.match(html, /script-src 'self' 'sha256-[^']+'/);
  assert.match(html, /style-src 'self' 'sha256-[^']+'/);
});

test("CSP 注入是幂等的：同一页面重复注入不产生重复哈希", () => {
  const page = `${CSP_META}<style>a{}</style><script>x()</script>`;
  const first = injectCspHashes(page);
  const second = injectCspHashes(first.html);

  /* 第二次注入数必须为 0：哈希已在，重复注入会让 CSP 逐次膨胀且字节不稳定 */
  assert.equal(second.injected, 0);
  assert.equal(second.html, first.html);
});

test("CSP 缺少目标指令时直接失败，不静默跳过", () => {
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'">';
  assert.throws(() => injectCspHashes(`${csp}<script>x()</script>`), /无法注入/);
});

test("有内联内容却没有 CSP meta 时失败；没有内联内容时原样返回", () => {
  assert.throws(() => injectCspHashes("<script>x()</script>"), /没有可注入的 CSP/);

  const plain = "<p>hi</p>";
  assert.deepEqual(injectCspHashes(plain), { html: plain, injected: 0 });
});

test("哈希判重按指令进行：同内容跨指令不会漏注入", () => {
  const first = injectCspHashes(`${CSP_META}<script>same()</script>`);
  const second = injectCspHashes(`${first.html}<style>same()</style>`);

  /* script 与 style 内容相同 => 哈希相同；整串 includes 判重会跳过 style-src */
  assert.equal(second.injected, 1);
  assert.match(second.html, /style-src 'self' 'sha256-[^']+'/);
});

test("结束标签大小写不敏感，</STYLE> 同样拒绝", () => {
  assert.throws(
    () => inlineStylesheet("<link>", "<link>", 'a::after{content:"</STYLE>"}'),
    /<\/style/
  );
});
