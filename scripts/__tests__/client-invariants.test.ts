import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { HUE_STEPS } from "../lib/site.ts";

/* 客户端脚本与 CSS/组件之间靠 data-* 属性耦合，这类跨文件契约没有类型系统保护：
   只改一侧不会报错，只会静默失效（`:target` 动画那次回归就是如此）。
   用源码断言钉住这几处约定，成本远低于引入 DOM 测试环境。 */
const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFile(resolve(root, path), "utf8");

test("到达高亮：脚本写入的 data-arrived 与 CSS 选择器同名", async () => {
  const [script, css] = await Promise.all([
    read("src/client/anchor-scroll.ts"),
    read("src/styles/home.css")
  ]);

  assert.ok(script.includes('"data-arrived"'), "anchor-scroll 应写入 data-arrived");
  assert.ok(
    css.includes('section[data-sec][data-arrived="true"]'),
    "home.css 应有 data-arrived 的动画选择器"
  );
});

test("色相档位：HUE_STEPS 与 global.css 清单、mechanics.css 的 mg-h 一致", async () => {
  const [global, mechanics] = await Promise.all([
    read("src/styles/global.css"),
    read("src/styles/mechanics.css")
  ]);
  const inline = global.match(/@source inline\("([^"]*)"\)/)?.[1] ?? "";
  const names = inline.split(/\s+/).filter(Boolean);
  assert.deepEqual(
    names,
    Array.from({ length: HUE_STEPS }, (_, index) => `mg-h${index}`),
    "global.css 的 @source inline 清单与 HUE_STEPS 不一致"
  );

  const utilities = [...mechanics.matchAll(/@utility mg-h(\d+)\s*\{/g)].map((match) =>
    Number(match[1])
  );
  assert.deepEqual(
    utilities,
    Array.from({ length: HUE_STEPS }, (_, index) => index),
    "mechanics.css 的 mg-hN 档位与 HUE_STEPS 不一致"
  );
});

test("rail 链接样式：标记的 rail-link 与 mechanics 的 @utility 同名且有状态选择器", async () => {
  /* 链接类名收进 CSS 后，改名只改一侧不会报错，只会整列丢样式（类存在但无规则）。 */
  const [rail, mechanics] = await Promise.all([
    read("src/components/Rail.astro"),
    read("src/styles/mechanics.css")
  ]);

  assert.ok(rail.includes('class="rail-link"'), "Rail.astro 应只输出 rail-link 类");
  const block = mechanics.match(/@utility rail-link \{([\s\S]*?)\n\}\n/)?.[1] ?? "";
  assert.ok(block, "mechanics.css 应定义 @utility rail-link");
  for (const selector of ['&[data-active="true"]', '&[data-empty="true"]', "&:focus-visible"]) {
    assert.ok(block.includes(selector), `rail-link 缺少 ${selector} 状态`);
  }
});

test("rail 计数：catalog 读取 data-rail-sr，search 同步 railSr", async () => {
  const [catalog, rail, search] = await Promise.all([
    read("src/client/catalog.ts"),
    read("src/components/Rail.astro"),
    read("src/client/search.ts")
  ]);

  assert.ok(catalog.includes('"[data-rail-sr]"'), "catalog.ts 应读取 data-rail-sr");
  assert.ok(rail.includes("data-rail-sr"), "Rail.astro 应输出 data-rail-sr");
  assert.ok(search.includes("railSr"), "search.ts 应同步 railSr");
});

test("窗口滚动：anchor-scroll 与 backtop 共用 scroll.ts", async () => {
  for (const file of ["anchor-scroll.ts", "backtop.ts"]) {
    const source = await read(`src/client/${file}`);
    assert.match(
      source,
      /import \{[^}]*scrollWindowTo[^}]*\} from "\.\/scroll\.ts"/,
      `${file} 应使用 scrollWindowTo`
    );
  }
});

test("站点索引：search 与 spy 共用 catalog.ts", async () => {
  for (const file of ["search.ts", "spy.ts"]) {
    const source = await read(`src/client/${file}`);
    assert.match(
      source,
      /import \{[^}]*siteCatalog[^}]*\} from "\.\/catalog\.ts"/,
      `${file} 应使用 siteCatalog`
    );
  }
});

test("搜索索引包含站点列的完整 owner/repo", async () => {
  const row = await read("src/components/Row.astro");

  assert.ok(row.includes("${siteTitle}"), "data-search 应索引 siteTitle（可见文本必须可搜）");
});

test("scroll-padding 只在 dom.ts 解析，三个消费方都走同一个 helper", async () => {
  const dir = resolve(root, "src/client");
  const files = (await readdir(dir)).filter((file) => file.endsWith(".ts"));
  const offenders: string[] = [];

  for (const file of files) {
    if (file === "dom.ts") continue;
    const source = await readFile(resolve(dir, file), "utf8");
    if (source.includes("scrollPaddingTop")) offenders.push(file);
  }
  assert.deepEqual(offenders, [], "除 dom.ts 外不应再各自解析 scroll-padding-top");

  for (const file of ["anchor-scroll.ts", "spy.ts", "search.ts"]) {
    const source = await readFile(resolve(dir, file), "utf8");
    assert.match(
      source,
      /import \{[^}]*scrollPadding[^}]*\} from "\.\/dom\.ts"/,
      `${file} 应使用 scrollPadding`
    );
  }
});

test("theme-color 同步：boot 与 client 使用同一条选择器", async () => {
  const [boot, client] = await Promise.all([
    read("src/lib/theme-boot.ts"),
    read("src/client/theme.ts")
  ]);
  const selector = 'meta[name="theme-color"]';

  assert.ok(boot.includes(selector), "theme-boot 应同步两条 theme-color");
  assert.ok(client.includes(selector), "client/theme.ts 应同步两条 theme-color");
});
