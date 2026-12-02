import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

/**
 * 跨文件架构契约：这两条在 review 里容易漏，靠类型系统也看不见。
 * 页面绕过数据校验、渲染层读时钟，都会让构建产物在某个时间点静默变化。
 */
const root = resolve(import.meta.dirname, "../..");

async function walk(dir: string, out: string[] = []): Promise<string[]> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

test("页面不直读 data/：统一走 loadSite / loadSiteConfig", async () => {
  for (const file of await walk(resolve(root, "src/pages"))) {
    if (!/\.(astro|ts)$/.test(file)) continue;
    const source = await readFile(file, "utf8");
    assert.ok(
      !/from\s+["'][^"']*\/data\/(?:meta\.json|sections\.json)/.test(source),
      `${relative(root, file)} 直接 import 了 data/`
    );
  }
});

test("页面不直读 config.json：统一走 src/lib/config.ts（否则绕过默认值派生）", async () => {
  for (const file of await walk(resolve(root, "src/pages"))) {
    if (!/\.(astro|ts)$/.test(file)) continue;
    const source = await readFile(file, "utf8");
    assert.ok(
      !/from\s+["'][^"']*config\.json/.test(source),
      `${relative(root, file)} 直接 import 了 config.json`
    );
  }
});

/**
 * 品牌名与 locale 是「模板必须能整体替换」的两类字面量。写回组件意味着新仓库
 * 克隆后仍叫 Magpie，而这不会有任何类型错误——只能靠源码断言兜住。
 * 白名单：本测试自身；以及不参与运行时的样式注释（只扫 astro/ts）。
 */
const IDENTITY_WHITELIST = new Set<string>();

test("src 内不出现站点身份字面量（品牌名 / locale）", async () => {
  for (const file of await walk(resolve(root, "src"))) {
    if (!/\.(astro|ts)$/.test(file) || IDENTITY_WHITELIST.has(file)) continue;
    const source = await readFile(file, "utf8");
    const rel = relative(root, file);

    /* 引号/反引号后紧跟品牌名的形态：注释里的普通叙述不算，字符串里的算 */
    assert.ok(!/["'`][^"'`\n]*magpie/i.test(source), `${rel} 出现品牌名硬编码`);
    assert.ok(
      !/["'`]zh-CN["'`]/.test(source),
      `${rel} 出现 locale 硬编码（应从 config.json 派生）`
    );
  }
});

test("渲染层不读时钟/随机：日期来自 data/ 或常量", async () => {
  for (const dir of ["src/components", "src/layouts", "src/pages", "src/lib"]) {
    for (const file of await walk(resolve(root, dir))) {
      if (!/\.(astro|ts)$/.test(file)) continue;
      const source = await readFile(file, "utf8");
      const rel = relative(root, file);
      assert.ok(!/new Date\(\s*\)/.test(source), `${rel} 使用了 new Date()`);
      assert.ok(!/Date\.now\(/.test(source), `${rel} 使用了 Date.now()`);
      assert.ok(!/Math\.random\(/.test(source), `${rel} 使用了 Math.random()`);
    }
  }
});
