import { createTranslator, type Translator } from "./i18n.ts";
import { orderedSections } from "./order.ts";
import type { Config, OrderedSection, Section, SectionIndex } from "./types.ts";

function escapeText(text: string): string {
  return text.replace(/[\\[\]`]/g, "\\$&");
}

/**
 * 块级正文（description/intro/contributing/tagline）的行内转义：
 * 中和 `[`/`]` 防伪链接，但保留反引号——这些是可信文案，`npm run build`
 * 这类代码段应保持样式；列表项里才需要连反引号一起转义（见 escapeText）。
 */
function escapeProse(text: string): string {
  return text.replace(/[\\[\]]/g, "\\$&");
}

/**
 * 独立段落的转义：在 escapeProse 之上，额外中和段首的块级结构标记
 * （标题 `#`、引用 `>`、列表 `-`/`+`/`*`/`1.`，含带少量前导空格的形态——
 * CommonMark 允许标记前有 1-3 个空格），防止描述被解析成标题或列表项。
 * 转义后的字符在 Markdown 里仍按原字面渲染，不影响正常文案。
 */
function escapeParagraph(text: string): string {
  const escaped = escapeProse(text);
  const start = escaped.length - escaped.trimStart().length;
  const body = escaped.slice(start);
  if (/^[>*#+-]/.test(body)) return `${escaped.slice(0, start)}\\${body}`;
  if (/^\d+\./.test(body)) return `${escaped.slice(0, start)}${body.replace(".", "\\.")}`;
  return escaped;
}

function escapeUrl(url: string): string {
  return url.replace(/\(/g, "%28").replace(/\)/g, "%29");
}

function renderSection(section: Section, t: Translator): string {
  const lines = [`## ${section.title}`, "", escapeParagraph(section.description)];
  /* intro 可能来自脏数据：校验只警告不中止，这里同步忽略，避免把非字符串渲染进正文。 */
  if (typeof section.intro === "string" && section.intro.trim() !== "") {
    lines.push("", escapeParagraph(section.intro));
  }
  lines.push("");

  if (!Array.isArray(section.items) || section.items.length === 0) {
    lines.push(t("readme.emptySection"));
  } else {
    for (const item of section.items) {
      /* description 同样可能含 `[`、反引号甚至换行：转义行内标记，新行折叠为空格防止列表项断裂。 */
      const description = escapeText(item.description).replace(/\r?\n/g, " ");
      lines.push(`- [${escapeText(item.name)}](${escapeUrl(item.url)}) — ${description}`);
    }
  }
  return lines.join("\n");
}

/** 渲染所需的最小输入：只读 config / index / sections，不关心 files。 */
export interface RenderInput {
  config: Config;
  index: SectionIndex;
  sections: Map<string, Section>;
}

/** 渲染完整 README。纯函数，同样输入必得逐字节相同输出。 */
export function renderReadme({ config, index, sections }: RenderInput): string {
  const { site } = config;
  const t = createTranslator(config.messages);
  const entries = orderedSections({ index, sections });

  const blocks = [t("readme.generatedNote"), `# ${site.name}`, `> ${escapeProse(site.tagline)}`];
  if (site.site) blocks.push(`**[${t("readme.browse")}](${escapeUrl(site.site)})**`);
  if (site.description) blocks.push(escapeParagraph(site.description));

  /* 维护信号：总数与数据更新日期都来自 data/（确定性），刻意不写构建时间戳。 */
  const total = [...sections.values()].reduce(
    (count, section) => count + (Array.isArray(section.items) ? section.items.length : 0),
    0
  );
  const stats = [t("readme.stats", { count: total })];
  if (site.updated) stats.push(t("readme.updated", { date: site.updated }));
  blocks.push(stats.join(" · "));
  /* 模板仓库才提示用法：init 之后这条自动消失，派生仓库的 README 不该带它 */
  if (site.template) blocks.push(t("readme.templateHint"));

  const toc = [`## ${t("readme.toc")}`, ""];
  if (entries.length === 0) {
    toc.push(t("readme.noSections"));
  } else {
    for (const entry of entries) toc.push(`- [${escapeText(entry.title)}](#${entry.anchor})`);
  }
  blocks.push(toc.join("\n"));

  for (const entry of entries) blocks.push(renderSection(entry, t));

  blocks.push(
    [
      `## ${t("readme.contributing")}`,
      "",
      escapeParagraph(site.contributing),
      "",
      t("readme.editHint"),
      "",
      t("readme.linkHint")
    ].join("\n")
  );
  blocks.push(
    [`## ${t("readme.license")}`, "", `[${site.license}](LICENSE) © ${site.author}`].join("\n")
  );

  return `${blocks.join("\n\n")}\n`;
}

/* ------------------------------------------------------------------ issue 表单 */

/** 生成区标记：issue 表单里的分类下拉由 data/sections.json 派生，避免手抄漂移。 */
const ISSUE_START = "# BEGIN GENERATED: sections";
const ISSUE_END = "# END GENERATED: sections";

/** YAML 双引号字符串：反斜杠与双引号必须转义，否则分类标题带引号时会坏掉整份表单。 */
function yamlQuote(text: string): string {
  return `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** 分类下拉的条目：`标题（id）`——id 让维护者一眼知道该改哪个 JSON 文件。 */
export function renderIssueOptions(entries: readonly OrderedSection[]): string {
  const indent = "        ";
  const lines = [
    `${indent}${ISSUE_START}（由 scripts/build.ts 从 data/sections.json 生成，勿手改）`
  ];
  for (const entry of entries) {
    lines.push(`${indent}- ${yamlQuote(`${entry.title}（${entry.id}）`)}`);
  }
  lines.push(`${indent}${ISSUE_END}`);
  return lines.join("\n");
}

/**
 * 替换 issue 表单里的生成区。标记缺失时抛错而不是静默跳过：
 * 月经级文件被误删标记后，下拉会永远停在旧分类上，只有报错能让人发现。
 */
export function renderIssueForm(source: string, entries: readonly OrderedSection[]): string {
  const start = source.indexOf(ISSUE_START);
  const end = source.indexOf(ISSUE_END);
  if (start < 0 || end < 0 || end < start) {
    throw new Error(`issue 表单缺少生成区标记（${ISSUE_START} / ${ISSUE_END}），无法同步分类下拉`);
  }
  const from = source.lastIndexOf("\n", start) + 1;
  const to = source.indexOf("\n", end);
  const tail = to < 0 ? "" : source.slice(to);
  return source.slice(0, from) + renderIssueOptions(entries) + tail;
}
