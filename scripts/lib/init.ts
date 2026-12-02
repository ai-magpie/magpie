/**
 * 模板初始化：把一个「还是 Magpie」的克隆改造成用户的站点。
 *
 * 只做机械改写（配置、包元数据、许可、安全策略、issue 联系人、示例数据），
 * 派生文件（README / issue 表单 / 品牌产物）一律重新生成，不手拼内容——
 * 手拼的部分越多，init 与正常构建的产物就越容易分叉。
 */

import { execFile } from "node:child_process";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { normalizeConfig, validateConfig } from "./config-schema.ts";
import { isRecord } from "./guards.ts";
import { loadSite, readJson } from "./io.ts";
import { FAVICON_FILE, renderFaviconSvg } from "./logo.ts";
import { orderedSections } from "./order.ts";
import { renderIssueForm, renderReadme } from "./render.ts";
import { formatReport, validateData } from "./schema.ts";
import { slugify } from "./slug.ts";
import { renderThemeCss, THEME_CSS_FILE } from "./theme-css.ts";

const run = promisify(execFile);

export const MARKER_FILE = ".template-initialized";
const EXAMPLES_DIR = "examples/data";
const ISSUE_FORM = ".github/ISSUE_TEMPLATE/tool-submission.yml";
const ISSUE_CONFIG = ".github/ISSUE_TEMPLATE/config.yml";

/** 初始化失败：CLI 只打印 message，不打印堆栈。 */
export class InitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InitError";
  }
}

export interface InitInput {
  name: string;
  /** owner/name；站点地址与仓库链接都由它推导。 */
  repo: string;
  slug?: string;
  description?: string;
  site?: string;
  locale?: string;
  author?: string;
  license?: string;
  branch?: string;
}

export interface InitOptions {
  root: string;
  input: InitInput;
  /** 用 examples/data 替换 data/（默认 false，保留现有收录）。 */
  resetData?: boolean;
  /** 跳过「已初始化」「工作区不干净」两项检查。 */
  force?: boolean;
  /** 版权年；显式传入以便测试确定性。 */
  year?: number;
}

export interface InitResult {
  /** 被改写的文件（相对仓库根），按写入顺序。 */
  files: string[];
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** 工作区必须干净：init 会一次性改十几个文件，混着别人的改动很难分辨。 */
async function assertCleanGit(root: string): Promise<void> {
  if (!(await exists(join(root, ".git")))) return;
  const { stdout } = await run("git", ["status", "--porcelain"], { cwd: root });
  if (stdout.trim() !== "") {
    throw new InitError("工作区有未提交的改动。先提交/暂存，或加 --force 跳过检查。");
  }
}

/** 依次替换并登记：所有写盘都走这里，返回值即「改了哪些文件」。 */
function writer(root: string, files: string[]) {
  return async (relative: string, content: string): Promise<void> => {
    const file = join(root, relative);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
    files.push(relative);
  };
}

/**
 * 执行初始化。失败时抛 `InitError`，且**不写半成品**：
 * 所有校验（标记、git、新配置）都在第一次写盘之前完成。
 */
export async function runInit(options: InitOptions): Promise<InitResult> {
  const { root, input } = options;
  const resetData = options.resetData ?? false;
  const force = options.force ?? false;
  const year = options.year ?? new Date().getFullYear();

  if (!force) {
    if (await exists(join(root, MARKER_FILE))) {
      throw new InitError(`这个仓库已经初始化过（${MARKER_FILE} 存在）。要重跑请加 --force。`);
    }
    await assertCleanGit(root);
  }

  const rawConfig = await readJson(join(root, "config.json"));
  if (!isRecord(rawConfig)) throw new InitError("config.json 顶层必须是 JSON 对象");
  const previous = normalizeConfig(rawConfig);
  const rawSite = isRecord(rawConfig.site) ? rawConfig.site : {};

  const site: Record<string, unknown> = {
    ...rawSite,
    name: input.name,
    slug: input.slug ?? slugify(input.name),
    repo: input.repo,
    branch: input.branch ?? previous.site.branch,
    locale: input.locale ?? previous.site.locale,
    author: input.author ?? input.repo.split("/")[0] ?? "",
    license: input.license ?? previous.site.license,
    /* 初始化完成即不再是模板：README 里的「使用模板」提示随之消失 */
    template: false
  };
  if (input.description) {
    site.description = input.description;
    /* 旧的 seoDescription 描述的是上一份内容（分类数/工具数），不能再沿用 */
    delete site.seoDescription;
  }
  /* 没显式给地址就清掉旧的：否则会保留上一份仓库的 Pages 地址 */
  if (input.site) site.site = input.site;
  else delete site.site;
  /* 新仓库没有「内容更新日期」：清掉，等第一次真实更新再写 */
  delete site.updated;

  const nextRaw: Record<string, unknown> = { ...rawConfig, site };
  const next = normalizeConfig(nextRaw);
  const configReport = validateConfig(next);
  if (configReport.errors.length > 0) {
    throw new InitError(
      `新配置校验失败：\n${formatReport(configReport)}\n（检查 --repo 是否为 owner/name、--site 是否为 https 链接）`
    );
  }

  const files: string[] = [];
  const write = writer(root, files);

  /* 写归一化后的结果而不是原文：派生值（site / seoDescription / slug）落到文件里，
     用户能直接看到并修改，而不是"配了却没生效"的隐式派生。 */
  await write("config.json", `${JSON.stringify(next, null, 2)}\n`);

  /* package.json：名字/描述/作者/仓库链接，全部跟随新配置 */
  const pkgPath = join(root, "package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as Record<string, unknown>;
  pkg.name = next.site.slug;
  pkg.description = next.site.description || next.site.tagline;
  pkg.author = next.site.author;
  pkg.repository = { type: "git", url: `git+https://github.com/${next.site.repo}.git` };
  pkg.bugs = { url: `https://github.com/${next.site.repo}/issues` };
  pkg.homepage = next.site.site;
  await write("package.json", `${JSON.stringify(pkg, null, 2)}\n`);

  /* LICENSE：只改版权行，其余法律文本保持原样 */
  const licenseSource = await readFile(join(root, "LICENSE"), "utf8");
  const copyright = /^Copyright \(c\) \d{4} .*$/m;
  if (!copyright.test(licenseSource)) {
    throw new InitError("LICENSE 里找不到 「Copyright (c) <年份> <作者>」这一行，无法安全改写。");
  }
  await write(
    "LICENSE",
    licenseSource.replace(copyright, `Copyright (c) ${year} ${next.site.author}`)
  );

  /* SECURITY.md / issue 联系人：按「旧值 → 新值」整体替换，不解析 prose */
  const security = await readFile(join(root, "SECURITY.md"), "utf8");
  if (security.includes(`github.com/${previous.site.repo}`)) {
    await write(
      "SECURITY.md",
      security
        .replaceAll(`github.com/${previous.site.repo}`, `github.com/${next.site.repo}`)
        .replaceAll(`\`${previous.site.branch}\` 分支`, `\`${next.site.branch}\` 分支`)
    );
  }

  if (await exists(join(root, ISSUE_CONFIG))) {
    const issueConfig = await readFile(join(root, ISSUE_CONFIG), "utf8");
    await write(
      ISSUE_CONFIG,
      issueConfig
        .replaceAll(`github.com/${previous.site.repo}`, `github.com/${next.site.repo}`)
        .replaceAll(previous.site.site, next.site.site)
    );
  }

  if (resetData) {
    const from = join(root, EXAMPLES_DIR);
    if (!(await exists(from))) throw new InitError(`缺少示例数据目录：${EXAMPLES_DIR}`);
    /* 整目录替换：残留的旧分类会被 schema 的「未被引用」规则直接判错 */
    await rm(join(root, "data/sections"), { recursive: true, force: true });
    await cp(join(from, "sections"), join(root, "data/sections"), { recursive: true });
    await cp(join(from, "sections.json"), join(root, "data/sections.json"));
    await write("data/link-check.json", `${JSON.stringify({ knownRestricted: [] }, null, 2)}\n`);
  }

  /* 派生产物统一重算：与 `npm run build` / `sync:brand` 走同一条生成链路 */
  const project = await loadSite(root);
  const dataReport = validateData(project);
  if (dataReport.errors.length > 0) {
    throw new InitError(`初始化后的数据校验失败：\n${formatReport(dataReport)}`);
  }

  const formSource = await readFile(join(root, ISSUE_FORM), "utf8");
  await write(
    ISSUE_FORM,
    renderIssueForm(
      formSource,
      orderedSections({ index: project.index, sections: project.sections })
    )
  );
  await write("README.md", renderReadme(project));
  await write(THEME_CSS_FILE, renderThemeCss(project.config.brand));
  await write(FAVICON_FILE, renderFaviconSvg(project.config.brand));

  await write(MARKER_FILE, `initialized: ${next.site.slug}\n`);

  return { files };
}

/** 从 git remote 推导 owner/name，交互模式里当默认值用。 */
export async function repoFromGit(root: string): Promise<string | null> {
  try {
    const { stdout } = await run("git", ["remote", "get-url", "origin"], { cwd: root });
    const match = stdout.trim().match(/github\.com[:/]([^/]+\/[^/\s]+?)(?:\.git)?$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

/** 列出 data/sections 下的分类文件名（不含扩展名），供 CLI 提示残留数据。 */
export async function sectionIds(root: string): Promise<string[]> {
  try {
    const names = await readdir(join(root, "data/sections"));
    return names
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.replace(/\.json$/, ""));
  } catch {
    return [];
  }
}
