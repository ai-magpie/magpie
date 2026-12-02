import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { InitError, MARKER_FILE, runInit } from "../lib/init.ts";

const root = resolve(import.meta.dirname, "../..");

/** 只复制 init 真正会读写的文件，避免把整个仓库（含 dist / node_modules）搬进临时目录。 */
const FILES = [
  "config.json",
  "package.json",
  "LICENSE",
  "SECURITY.md",
  "README.md",
  "examples/data/sections.json",
  "examples/data/sections/tools.json",
  "examples/data/sections/resources.json",
  "public/assets/favicon.svg",
  "src/styles/theme.generated.css",
  ".github/ISSUE_TEMPLATE/config.yml",
  ".github/ISSUE_TEMPLATE/tool-submission.yml"
];

async function fixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "magpie-init-"));
  for (const relative of FILES) {
    const target = join(dir, relative);
    await mkdir(dirname(target), { recursive: true });
    await cp(join(root, relative), target);
  }
  await cp(join(root, "data"), join(dir, "data"), { recursive: true });
  return dir;
}

const read = (dir: string, relative: string) => readFile(join(dir, relative), "utf8");
const configOf = async (dir: string) => JSON.parse(await read(dir, "config.json"));
const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false
  );

test("基本改写：身份、包元数据、许可、安全策略、issue 联系人与 README 全部跟随配置", async () => {
  const dir = await fixture();
  try {
    const before = await read(dir, "config.json");
    const { files } = await runInit({
      root: dir,
      input: { name: "My List", repo: "me/my-list", description: "我的一句话说明。" },
      year: 2031
    });

    /* 幂等标记与派生文件都应在改写清单里 */
    assert.ok(files.includes("config.json"));
    assert.ok(files.includes("README.md"));
    assert.ok(files.includes(MARKER_FILE));

    const config = await configOf(dir);
    assert.equal(config.site.name, "My List");
    assert.equal(config.site.slug, "my-list", "slug 应由名称派生");
    assert.equal(config.site.repo, "me/my-list");
    assert.equal(config.site.site, "https://me.github.io/my-list/", "site 应由 repo 推导");
    assert.equal(config.site.author, "me", "author 缺省取 repo owner");
    assert.equal(config.site.template, false, "初始化后不再是模板");
    assert.equal(config.site.updated, undefined, "新仓库没有内容更新日期");
    assert.equal(
      config.site.seoDescription,
      "我的一句话说明。",
      "旧 seoDescription 应回落到新描述"
    );
    assert.notEqual(await read(dir, "config.json"), before);

    const pkg = JSON.parse(await read(dir, "package.json"));
    assert.equal(pkg.name, "my-list");
    assert.equal(pkg.description, "我的一句话说明。");
    assert.equal(pkg.repository.url, "git+https://github.com/me/my-list.git");
    assert.equal(pkg.bugs.url, "https://github.com/me/my-list/issues");
    assert.equal(pkg.homepage, "https://me.github.io/my-list/");

    assert.match(await read(dir, "LICENSE"), /^Copyright \(c\) 2031 me$/m);
    assert.ok((await read(dir, "SECURITY.md")).includes("github.com/me/my-list"));

    const issueConfig = await read(dir, ".github/ISSUE_TEMPLATE/config.yml");
    assert.ok(issueConfig.includes("github.com/me/my-list"));
    assert.ok(issueConfig.includes("https://me.github.io/my-list/"));

    const readme = await read(dir, "README.md");
    assert.match(readme, /^# My List$/m);
    assert.ok(!readme.includes("TEMPLATE.md"), "非模板仓库不该再带模板提示");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("--reset-data：用示例数据整体替换收录，并清空外链白名单", async () => {
  const dir = await fixture();
  try {
    await runInit({
      root: dir,
      input: { name: "My List", repo: "me/my-list" },
      resetData: true,
      year: 2031
    });

    const ids = JSON.parse(await read(dir, "data/sections.json")).sections;
    assert.deepEqual(ids, ["tools", "resources"]);
    assert.deepEqual(JSON.parse(await read(dir, "data/link-check.json")), { knownRestricted: [] });

    /* 旧分类文件必须被清掉，否则 schema 的「未被引用」规则会直接判错 */
    assert.equal(await exists(join(dir, "data/sections/llm.json")), false);
    assert.equal(await exists(join(dir, "data/sections/tools.json")), true);

    const readme = await read(dir, "README.md");
    assert.match(readme, /^## 工具$/m);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("重复执行报错，--force 可重跑", async () => {
  const dir = await fixture();
  try {
    await runInit({ root: dir, input: { name: "A", repo: "a/a" }, year: 2031 });
    await assert.rejects(
      () => runInit({ root: dir, input: { name: "B", repo: "b/b" }, year: 2031 }),
      /已经初始化过/
    );
    await runInit({ root: dir, input: { name: "B", repo: "b/b" }, year: 2031, force: true });
    assert.equal((await configOf(dir)).site.name, "B");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("非法配置在写盘前中止，不留下半成品", async () => {
  const dir = await fixture();
  try {
    const before = await read(dir, "config.json");
    await assert.rejects(
      () => runInit({ root: dir, input: { name: "X", repo: "not-a-repo" }, year: 2031 }),
      (error: unknown) => error instanceof InitError && /owner\/name/.test(error.message)
    );
    assert.equal(await read(dir, "config.json"), before, "校验失败时不应改动 config.json");
    assert.equal(await exists(join(dir, MARKER_FILE)), false, "失败时不应写初始化标记");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
