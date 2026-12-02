#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { join, resolve } from "node:path";
import { normalizeConfig } from "./lib/config-schema.ts";
import { InitError, repoFromGit, runInit, sectionIds } from "./lib/init.ts";
import { readJson } from "./lib/io.ts";

/**
 * `npm run init`：把模板仓库改造成自己的站点。
 *
 * 交互模式只问三件事（名称 / 仓库 / 描述），其余全部可推导；CI 或脚本里用
 * `--yes --name … --repo …` 走非交互。所有改写逻辑在 scripts/lib/init.ts，
 * 本文件只负责参数解析与提示。
 */
const root = resolve(import.meta.dirname, "..");

const usage = `用法：npm run init [选项]

  --name <名称>        站点名称（必填）
  --repo <owner/name>  GitHub 仓库（必填，缺省取 git remote origin）
  --desc <描述>        一句话描述，替换 description 并重置 seoDescription
  --site <URL>         站点地址，缺省按 GitHub Pages 推导
  --slug <slug>        localStorage / 日志前缀，缺省由名称派生
  --locale <locale>    BCP 47 语言标签，缺省沿用（zh-CN）
  --author <作者>      版权人与 README 署名，缺省取 repo owner
  --license <许可>     缺省沿用（MIT）
  --branch <分支>      默认远端分支名，缺省沿用（main）
  --reset-data         用 examples/data 替换现有收录
  --keep-data          保留现有收录（默认）
  --year <年份>        版权年，缺省取当前年
  --yes                非交互（必须同时给 --name 与 --repo）
  --force              跳过「已初始化」「工作区不干净」检查
  --help               显示本帮助
`;

type Args = Map<string, string | true>;

function parseArgs(argv: readonly string[]): Args {
  const args: Args = new Map();
  for (let at = 0; at < argv.length; at += 1) {
    const arg = argv[at]!;
    if (!arg.startsWith("--")) throw new InitError(`无法识别的参数：${arg}`);
    const body = arg.slice(2);
    const [key, inline] = body.split("=", 2) as [string, string | undefined];
    if (inline !== undefined) {
      args.set(key, inline);
      continue;
    }
    const next = argv[at + 1];
    if (next !== undefined && !next.startsWith("--")) {
      args.set(key, next);
      at += 1;
    } else {
      args.set(key, true);
    }
  }
  return args;
}

/** 只取字符串参数：`--reset-data` 这类布尔开关在这里得到 undefined，不会误当成值。 */
function text(args: Args, key: string): string | undefined {
  const value = args.get(key);
  return typeof value === "string" ? value : undefined;
}

async function ask(
  rl: ReturnType<typeof createInterface>,
  question: string,
  fallback?: string
): Promise<string> {
  const suffix = fallback ? `（默认 ${fallback}）` : "";
  const answer = (await rl.question(`${question}${suffix}：`)).trim();
  return answer || fallback || "";
}

async function oldRepo(): Promise<string> {
  const config = normalizeConfig(await readJson(join(root, "config.json")));
  return config.site.repo;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has("help")) {
    console.log(usage);
    return;
  }

  const interactive = !args.has("yes") && process.stdin.isTTY === true;
  let name = text(args, "name");
  let repo = text(args, "repo") ?? (await repoFromGit(root)) ?? undefined;
  let description = text(args, "desc");
  let resetData = args.has("reset-data") ? true : args.has("keep-data") ? false : undefined;

  if (interactive) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      name = await ask(rl, "站点名称", name);
      repo = await ask(rl, "GitHub 仓库 owner/name", repo);
      description = await ask(rl, "一句话描述（回车跳过）", description);
      if (resetData === undefined) {
        const existing = await sectionIds(root);
        const answer = await ask(
          rl,
          `用示例数据替换现有 ${existing.length} 个分类？(y/N，即 --reset-data)`,
          "n"
        );
        resetData = /^y(es)?$/i.test(answer);
      }
    } finally {
      rl.close();
    }
  }

  if (!name) throw new InitError("缺少站点名称：加 --name，或省略 --yes 走交互模式");
  if (!repo) throw new InitError("缺少仓库：加 --repo owner/name，或先配置 git remote origin");

  const upstream = await oldRepo();
  const yearArg = text(args, "year");
  const year = yearArg === undefined ? undefined : Number(yearArg);

  const result = await runInit({
    root,
    input: {
      name,
      repo,
      slug: text(args, "slug"),
      description,
      site: text(args, "site"),
      locale: text(args, "locale"),
      author: text(args, "author"),
      license: text(args, "license"),
      branch: text(args, "branch")
    },
    resetData: resetData ?? false,
    force: args.has("force"),
    year
  });

  console.log(`\n✓ 初始化完成，改写了 ${result.files.length} 个文件：`);
  for (const file of result.files) console.log(`  · ${file}`);

  console.log(`
下一步（需要手动操作）：
  1. Settings → Pages → Source 选 "GitHub Actions"，推送后自动发布
  2. 想让这个仓库继续作为模板：Settings → 勾选 "Template repository"
  3. 本地验证：npm install && npm run check:all
  4. 跟进上游改进：git remote add upstream https://github.com/${upstream}.git
  5. tagline / contributing / messages 仍是模板文案，按需改 config.json；内容在 data/
`);
}

main().catch((error: unknown) => {
  if (error instanceof InitError) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
  throw error;
});
