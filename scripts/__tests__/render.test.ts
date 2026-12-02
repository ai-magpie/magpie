import test from "node:test";
import assert from "node:assert/strict";
import realConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../lib/config-schema.ts";
import { renderIssueForm, renderReadme, type RenderInput } from "../lib/render.ts";
import type { Config, Section } from "../lib/types.ts";

const baseConfig = normalizeConfig(realConfig);

const section: Section = {
  id: "tools",
  title: "工具",
  description: "本节说明。",
  items: [{ name: "A [beta]", url: "https://example.com/a(b)", description: "示例工具。" }]
};

/** 渲染输入：只覆盖关心的字段，其余沿用仓库真实配置（README 标题/文案同源）。 */
function input(
  site: Partial<Config["site"]> = {},
  sections: Map<string, Section> = new Map([["tools", section]])
): RenderInput {
  return {
    config: { ...baseConfig, site: { ...baseConfig.site, updated: undefined, ...site } },
    index: { sections: ["tools"] },
    sections
  };
}

test("渲染生成标记、目录、分类与工具", () => {
  const md = renderReadme(input());

  assert.ok(md.startsWith("<!-- 本文件由 scripts/build.ts"));
  assert.ok(md.includes(`# ${baseConfig.site.name}`), "README 标题应取 site.name");
  assert.match(md, /- \[工具\]\(#工具\)/);
  assert.ok(md.includes("- [A \\[beta\\]](https://example.com/a%28b%29) — 示例工具。"));
  /* 维护信号：收录总数来自数据本身 */
  assert.match(md, /收录 1 个工具/);
  assert.match(md, /## 贡献/);
  assert.match(md, /## 许可/);
});

test("输出确定且以单个换行结尾", () => {
  const md = renderReadme(input());

  assert.equal(md, renderReadme(input()));
  assert.ok(md.endsWith("\n"));
  assert.ok(!md.endsWith("\n\n"));
});

test("不写生成时间戳（updated 缺省时全文没有日期）", () => {
  assert.doesNotMatch(renderReadme(input()), /\d{4}-\d{2}-\d{2}/);
});

test("site.updated 存在时渲染数据更新日期（配置驱动，非构建时间）", () => {
  const md = renderReadme(input({ updated: "2026-11-28" }));

  assert.ok(md.includes("数据更新 2026-11-28"));
});

test("块级正文保留代码段反引号，但列表项描述仍全量转义", () => {
  const md = renderReadme(input({ contributing: "提交前运行 `npm run format`。" }));

  /* contributing 里的代码段保持样式，不转成字面反引号 */
  assert.ok(md.includes("提交前运行 `npm run format`。"));
  /* 列表项描述的反引号仍被转义，防止打断列表结构 */
  const item = new Map([
    ["tools", { ...section, items: [{ ...section.items[0]!, description: "运行 `x` 工具。" }] }]
  ]);
  assert.ok(renderReadme(input({}, item)).includes("运行 \\`x\\` 工具。"));
});

test("段首的块级结构标记被中和，不会变成标题/引用/列表", () => {
  for (const [raw, expected] of [
    ["# 不是标题", "\\# 不是标题"],
    ["> 不是引用", "\\> 不是引用"],
    ["- 不是列表", "\\- 不是列表"],
    ["1. 不是列表", "1\\. 不是列表"]
  ] as const) {
    const md = renderReadme(input({}, new Map([["tools", { ...section, description: raw }]])));
    assert.ok(md.includes(expected), `段首「${raw}」应被中和`);
  }
});

test("段首带前导空格的块级标记同样被中和", () => {
  /* CommonMark 允许标记前有 1-3 个空格，转义符要插在空白与标记之间 */
  for (const [raw, expected] of [
    [" - 不是列表", " \\- 不是列表"],
    ["  > 不是引用", "  \\> 不是引用"],
    ["  1. 不是列表", "  1\\. 不是列表"]
  ] as const) {
    const md = renderReadme(input({}, new Map([["tools", { ...section, description: raw }]])));
    assert.ok(md.includes(expected), `段首「${raw}」应被中和`);
  }
});

test("tagline 属块级正文：反引号代码段保持样式", () => {
  const md = renderReadme(input({ tagline: "一份 `Magpie` 清单。" }));

  assert.ok(md.includes("> 一份 `Magpie` 清单。"));
});

test("空分类给出提示而非静默消失", () => {
  const md = renderReadme(input({}, new Map([["tools", { ...section, items: [] }]])));

  assert.match(md, /## 工具/);
  assert.match(md, /暂无收录/);
});

test("site.site 存在时顶部渲染在线浏览链接", () => {
  const md = renderReadme(input({ site: "https://example.com/magpie/" }));

  assert.ok(md.includes("**[在线浏览](https://example.com/magpie/)**"));
});

test("intro 渲染在描述之后、工具之前", () => {
  const md = renderReadme(input({}, new Map([["tools", { ...section, intro: "补充说明。" }]])));

  assert.ok(md.indexOf("本节说明。") < md.indexOf("补充说明。"));
  assert.ok(md.indexOf("补充说明。") < md.indexOf("- [A"));
});

test("目录里带方括号的标题按字面转义", () => {
  const md = renderReadme(input({}, new Map([["tools", { ...section, title: "工具 [beta]" }]])));

  assert.ok(md.includes("- [工具 \\[beta\\]](#工具-beta)"));
});

test("名称含反引号/括号时列表项不破版", () => {
  const md = renderReadme(
    input(
      {},
      new Map([
        [
          "tools",
          {
            ...section,
            items: [{ name: "A `x` 工具", url: "https://example.com/a(b)", description: "说明。" }]
          }
        ]
      ])
    )
  );

  /* 名称与描述里的反引号都被转义，链接 URL 括号仍按 escapeUrl 处理 */
  assert.ok(md.includes("- [A \\`x\\` 工具](https://example.com/a%28b%29) — 说明。"));
});

test("非字符串 intro 直接忽略，不写进正文", () => {
  const md = renderReadme(
    input({}, new Map([["tools", { ...section, intro: 42 as unknown as string }]]))
  );

  assert.ok(!md.includes("42"));
});

/* ------------------------------------------------------------------ issue 表单 */

const issueSource = `      options:
        # BEGIN GENERATED: sections
        - "旧分类（old）"
        # END GENERATED: sections
        - 不确定，请维护者判断
`;

test("issue 表单：生成区被 data/ 的分类替换，尾部兜底选项保留", () => {
  const next = renderIssueForm(issueSource, [
    { id: "tools", title: "工具", description: "", items: [], anchor: "工具" },
    { id: "llm", title: '带"引号"的分类', description: "", items: [], anchor: "x" }
  ]);

  assert.ok(!next.includes("旧分类"), "旧条目应被替换");
  assert.ok(next.includes('- "工具（tools）"'));
  /* YAML 双引号里必须转义，否则整份表单解析失败 */
  assert.ok(next.includes('- "带\\"引号\\"的分类（llm）"'));
  assert.ok(next.includes("- 不确定，请维护者判断"), "手工维护的兜底选项应保留");
});

test("issue 表单：同样输入得到同样输出（生成幂等）", () => {
  const entries = [{ id: "tools", title: "工具", description: "", items: [], anchor: "工具" }];

  assert.equal(renderIssueForm(issueSource, entries), renderIssueForm(issueSource, entries));
});

test("issue 表单：标记缺失时抛错，而不是静默跳过", () => {
  assert.throws(() => renderIssueForm("      options:\n", []), /生成区标记/);
});
