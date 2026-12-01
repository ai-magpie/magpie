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

test("页面不直读 data/：统一走 loadMeta / loadSite", async () => {
  for (const file of await walk(resolve(root, "src/pages"))) {
    if (!/\.(astro|ts)$/.test(file)) continue;
    const source = await readFile(file, "utf8");
    assert.ok(
      !/from\s+["'][^"']*\/data\/(?:meta\.json|sections\.json)/.test(source),
      `${relative(root, file)} 直接 import 了 data/`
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
