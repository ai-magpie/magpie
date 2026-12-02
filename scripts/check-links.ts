#!/usr/bin/env node
import { setDefaultResultOrder } from "node:dns";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadSite } from "./lib/io.ts";
import { classifyStatus, collectUrls, isKnownRestricted, type LinkKind } from "./lib/links.ts";
import { formatReport, validateData } from "./lib/schema.ts";

// 不少网络环境 IPv6 不通，Node 默认按解析顺序连接会卡在 IPv6 上。
setDefaultResultOrder("ipv4first");

const root = resolve(import.meta.dirname, "..");
const strict = process.argv.includes("--strict");
const showAll = process.argv.includes("--all");

/** 将任意输入钳制到合法区间，非法值（NaN/越界）回落到默认值。 */
function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/* 并发与超时可由环境变量覆盖，便于本地调试与 CI 调参，不必改源码。 */
const CONCURRENCY = clamp(Number(process.env.LINK_CHECK_CONCURRENCY ?? 8), 1, 32, 8);
const TIMEOUT_MS = clamp(
  Number(process.env.LINK_CHECK_TIMEOUT_MS ?? 15_000),
  1_000,
  60_000,
  15_000
);

/** 单个外链的检查结果；known 在收集完以后按已知受限清单回填。 */
interface LinkResult {
  url: string;
  status: number;
  kind: LinkKind;
  error?: string;
  known: boolean;
}

/** 合并仓库级与本机级已知受限域名。 */
async function loadKnownHosts(): Promise<Map<string, string>> {
  const hosts = new Map<string, string>();
  const files = [join(root, "data/link-check.json"), join(root, ".link-check.local.json")];

  for (const file of files) {
    let text: string;
    try {
      text = await readFile(file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      throw error;
    }

    let data: { knownRestricted?: Array<{ host?: unknown; reason?: unknown }> };
    try {
      data = JSON.parse(text);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`${file}: JSON 解析失败（${reason}）`);
    }

    for (const entry of data?.knownRestricted ?? []) {
      if (typeof entry?.host !== "string" || entry.host.trim() === "") continue;
      const reason = typeof entry.reason === "string" ? entry.reason : "";
      hosts.set(entry.host.trim().toLowerCase(), reason);
    }
  }

  return hosts;
}

const project = await loadSite(root);

/* UA 尾巴带站点 slug：外链方的日志里能分清是哪个清单在巡检，不必每换一个站改源码。 */
const USER_AGENT = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 ${project.config.site.slug}LinkCheck/1.0`;

const report = validateData(project);

if (report.errors.length > 0) {
  console.error(formatReport(report));
  console.error(`\n✗ 数据校验失败：${report.errors.length} 个错误，未检查外链。`);
  process.exit(1);
}

const knownHosts = await loadKnownHosts();
const urls = collectUrls(project);
console.log(`检查 ${urls.length} 个外链（并发 ${CONCURRENCY}，超时 ${TIMEOUT_MS / 1000}s）……`);

async function request(url: string): Promise<number> {
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "user-agent": USER_AGENT,
      accept: "text/html,application/xhtml+xml,*/*;q=0.8"
    }
  });
  const status = response.status;
  await response.body?.cancel();
  return status;
}

async function check(url: string): Promise<LinkResult> {
  let lastError = "network error";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const status = await request(url);
      const kind = classifyStatus(status);
      if (kind === "error" && attempt === 0) {
        lastError = `HTTP ${status}`;
        /* 与网络错误一致：重试前先退避，避免瞬时 5xx 连续两次打到同一故障。 */
        await new Promise((done) => setTimeout(done, 500));
        continue;
      }
      return { url, status, kind, known: false };
    } catch (error) {
      const cause = error as { name?: string; message?: string; cause?: { code?: string } };
      lastError =
        cause.name === "TimeoutError"
          ? "timeout"
          : (cause.cause?.code ?? cause.message ?? "network error");
      if (attempt === 0) await new Promise((done) => setTimeout(done, 500));
    }
  }
  return { url, status: 0, kind: "error", error: lastError, known: false };
}

const results: LinkResult[] = new Array(urls.length);
let cursor = 0;

async function worker(): Promise<void> {
  while (true) {
    const index = cursor;
    cursor += 1;
    if (index >= urls.length) return;
    const url = urls[index];
    if (url === undefined) return;
    results[index] = await check(url);
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));

for (const result of results) {
  // 已知受限只对「受限/不可达」生效：可访问就按 ok 计，404/410 仍按失效处理。
  result.known =
    (result.kind === "blocked" || result.kind === "error") &&
    isKnownRestricted(result.url, knownHosts.keys());
}

const labels: Record<Exclude<LinkKind, "ok">, string> = {
  blocked: "受限",
  broken: "失效",
  error: "不可达"
};
for (const result of results) {
  if (result.kind === "ok") continue;
  if (result.known && !showAll) continue;
  const detail = result.error ? ` (${result.error})` : "";
  const label = result.known ? "已知受限" : labels[result.kind];
  console.log(`${label}  ${String(result.status || "-").padEnd(3)}  ${result.url}${detail}`);
}

const counts = results.reduce(
  (acc, result) => {
    if (result.known) acc.known += 1;
    else acc[result.kind] += 1;
    return acc;
  },
  { ok: 0, known: 0, blocked: 0, broken: 0, error: 0 } as Record<LinkKind | "known", number>
);

console.log(
  `\n${counts.ok} 可访问 · ${counts.known} 已知受限 · ${counts.blocked} 受限 · ${counts.broken} 失效 · ${counts.error} 不可达`
);

if (counts.blocked + counts.error > 0 && !strict) {
  console.log("提示：常驻不可达的域名可加入 data/link-check.json 或 .link-check.local.json。");
}

const failed = counts.broken + (strict ? counts.blocked + counts.error : 0);
if (failed > 0) {
  console.error(strict ? "✗ 存在非可访问链接（--strict）。" : "✗ 存在失效链接，请替换或移除。");
  process.exit(1);
}
console.log("✓ 外链检查通过。");
