import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import realConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../lib/config-schema.ts";
import { normalizeUrl } from "../lib/format.ts";
import { loadSite } from "../lib/io.ts";
import { displayWidth, validateData } from "../lib/schema.ts";
import type { SiteData } from "../lib/types.ts";

const root = resolve(import.meta.dirname, "../..");

/** 合法配置：与仓库真实的 config.json 同源，避免测试与线上配置漂移。 */
const baseConfig = normalizeConfig(realConfig);

function fixture(overrides: Partial<SiteData> = {}): SiteData {
  return {
    config: baseConfig,
    index: { sections: ["tools"] },
    files: new Map([["tools", "data/sections/tools.json"]]),
    sections: new Map([
      [
        "tools",
        {
          id: "tools",
          title: "工具",
          description: "本节说明。",
          items: [{ name: "A", url: "https://example.com", description: "示例。" }]
        }
      ]
    ]),
    ...overrides
  };
}

test("合法数据没有错误", () => {
  const report = validateData(fixture());
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
});

test("重复 URL 报错，忽略末尾斜杠差异", () => {
  const project = fixture();
  project.sections.get("tools")!.items.push({
    name: "B",
    url: "https://example.com/",
    description: "示例。"
  });

  assert.match(validateData(project).errors.join("\n"), /重复/);
});

test("非 https 链接报错", () => {
  const project = fixture();
  project.sections.get("tools")!.items[0]!.url = "http://example.com";

  assert.match(validateData(project).errors.join("\n"), /https/);
});

test("分类 id 与文件名不一致报错", () => {
  const project = fixture();
  project.sections.get("tools")!.id = "other";

  assert.match(validateData(project).errors.join("\n"), /"id" 必须为 "tools"/);
});

test("未被引用的分类文件报错", () => {
  const project = fixture();
  project.files.set("orphan", "data/sections/orphan.json");

  assert.match(validateData(project).errors.join("\n"), /未被 data\/sections\.json 引用/);
});

test("引用了不存在的分类文件报错", () => {
  const project = fixture();
  project.index.sections.push("ghost");

  assert.match(validateData(project).errors.join("\n"), /缺少分类文件/);
});

test("描述过长给出警告而非错误", () => {
  const project = fixture();
  project.sections.get("tools")!.items[0]!.description = "长".repeat(161);

  const report = validateData(project);
  assert.deepEqual(report.errors, []);
  assert.match(report.warnings.join("\n"), /描述超过 160 字符/);
});

test("阈值来自 config.limits：调小后同一条描述改为报错以外的警告", () => {
  const project = fixture({
    config: normalizeConfig({ ...realConfig, limits: { itemName: 1, itemDescription: 2 } })
  });

  assert.match(validateData(project).warnings.join("\n"), /描述超过 2 字符/);
});

test("空 items 给出警告", () => {
  const project = fixture();
  project.sections.get("tools")!.items = [];

  const report = validateData(project);
  assert.match(report.warnings.join("\n"), /没有工具/);
});

test("配置错误与内容错误合并进同一份报告", () => {
  const project = fixture({
    config: normalizeConfig({ ...realConfig, site: { ...realConfig.site, repo: "magpie" } })
  });

  const report = validateData(project);
  assert.match(report.errors.join("\n"), /owner\/name/);
  assert.deepEqual(report.warnings, []);
});

test("normalizeUrl 忽略末尾斜杠", () => {
  assert.equal(normalizeUrl("https://Example.com/a/"), normalizeUrl("https://example.com/a"));
});

test("仓库真实数据通过校验", async () => {
  const report = validateData(await loadSite(root));

  assert.deepEqual(report.errors, []);
  /* 0 警告也是被守护的纪律：警告只提示不失败，放任就会慢慢堆积 */
  assert.deepEqual(report.warnings, []);
});

test("files 是仓库相对 POSIX 路径，且加载不依赖 cwd", async () => {
  const project = await loadSite(root);
  /* 取第一个真实分类：派生仓库可能清空过示例数据，不能钉死某个 id */
  const first = project.index.sections[0]!;
  assert.equal(project.files.get(first), `data/sections/${first}.json`);

  /* 调用方传的是绝对 root：相对路径必须拼回 root 再读，不能隐式交给 cwd 解析。 */
  const cwd = process.cwd();
  process.chdir(tmpdir());
  try {
    assert.ok((await loadSite(root)).sections.has(first));
  } finally {
    process.chdir(cwd);
  }
});

test("displayWidth：全角记 1、半角约 0.5", () => {
  assert.equal(displayWidth("IDE 插件"), 4);
  assert.equal(displayWidth("长".repeat(55)), 55);
});

test("分类描述显示宽度超限给出警告而非错误", () => {
  const project = fixture();
  project.sections.get("tools")!.description = "超".repeat(56);

  const report = validateData(project);
  assert.deepEqual(report.errors, []);
  assert.match(report.warnings.join("\n"), /显示宽度/);
});
