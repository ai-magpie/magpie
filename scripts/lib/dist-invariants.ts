import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

/* index 的体积用「灾难上限」而非固定预算：清单只增不减，固定预算迟早误报
   （2026-11-29 教训：220 KB 上限时实际已 216 KB）。1 MB 约为当前体积的
   4.6 倍、按 ~1.2 KB/工具折合约 800 款工具，只有整段资源被内联、行渲染
   翻倍这类事故才会触到；日常漂移靠 notes 里的实际体积保持可见。 */
const INDEX_SIZE_CEILING = 1024 * 1024;
/* 404 增加了 8 个分类入口 + 1 个「更多见首页」兜底链接（纯静态、零请求）；
   24 KB 仍远小于一次网络往返的代价，超预算说明 404 被塞进了不该有的东西。 */
const NOT_FOUND_SIZE_BUDGET = 24 * 1024;

/** 产物契约的检查结果：errors 非空即构建失败，notes 只打印。 */
export interface DistReport {
  errors: string[];
  notes: string[];
}

/** 校验 dist 的产物契约。纯函数式：只读不写，返回错误列表。
 *  `requireCsp` 只对生产产物开启：单测 fixture 不必构造 CSP meta。 */
export async function checkDist(
  outDir: string,
  { requireCsp = false }: { requireCsp?: boolean } = {}
): Promise<DistReport> {
  const errors: string[] = [];
  const notes: string[] = [];

  let files: string[];
  try {
    files = await collectHtml(outDir);
  } catch (error) {
    /* 目录不可读时中止：文件级契约与 404 检查都无法进行，宁可少报也不假通过 */
    return { errors: [`扫描产物失败：${String(error)}`], notes };
  }
  if (files.length === 0) {
    return { errors: [`${outDir} 下没有 HTML 文件`], notes };
  }

  for (const file of files) {
    const html = await readFile(file, "utf8");
    const rel = relative(outDir, file).split(sep).join("/");

    for (const ref of rootRelativeAssets(html)) {
      errors.push(`${rel}: 根相对资源 ${ref}（子路径部署会 404）`);
    }

    for (const ref of collectLocalAssetRefs(html, rel)) {
      const target = join(outDir, ref.pathname.replace(/^\//, ""));
      if (!(await exists(target))) {
        errors.push(`${rel}: 引用的文件不存在 ${ref.raw}`);
      }
    }

    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    const idSet = new Set(ids);
    for (const match of html.matchAll(/href="#([^"]+)"/g)) {
      /* 链接里的锚点可能被百分号编码（中文标题），比对前先解码；解码失败按原文比对。 */
      const anchor = safeDecode(match[1] ?? "");
      if (!idSet.has(anchor) && !idSet.has(match[1] ?? "")) {
        errors.push(`${rel}: 锚点 #${match[1]} 没有对应的 id`);
      }
    }
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    for (const id of new Set(duplicates)) {
      errors.push(`${rel}: 重复 id "${id}"`);
    }

    errors.push(...checkCspHashes(html, rel, requireCsp));

    if (rel === "index.html") {
      const size = Buffer.byteLength(html);
      notes.push(
        `index.html ${(size / 1024).toFixed(1)} KB / 灾难上限 ${INDEX_SIZE_CEILING / 1024} KB`
      );
      if (size > INDEX_SIZE_CEILING) {
        errors.push(`${rel}: ${size} 字节超出灾难上限 ${INDEX_SIZE_CEILING}`);
      }
    }
  }

  errors.push(...(await checkNotFound(outDir, notes)));
  return { errors, notes };
}

/**
 * 404 是单文件零请求页：恰好 1 个 <style>、0 个外链样式、无外部 url()、带 noindex。
 */
async function checkNotFound(outDir: string, notes: string[]): Promise<string[]> {
  const errors: string[] = [];
  const file = join(outDir, "404.html");
  let html: string;
  try {
    html = await readFile(file, "utf8");
  } catch {
    return ["404.html 不存在"];
  }

  const styleCount = [...html.matchAll(/<style\b/g)].length;
  if (styleCount !== 1) errors.push(`404.html: 期望恰好 1 个内联 <style>，实际 ${styleCount}`);
  if (stylesheetHrefs(html).length > 0) errors.push("404.html: 仍有外链样式表");

  const style = html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/);
  if (style) {
    // 404 会停在任意丢失路径上：任何非 data:/# 的 url() 都会 404（相对路径也不例外）。
    const refs = [...style[1]!.matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/g)]
      .map((match) => match[2]!.trim())
      .filter((ref) => ref !== "" && !ref.startsWith("data:") && !ref.startsWith("#"));
    if (refs.length > 0) {
      errors.push(`404.html: 内联样式仍引用外部资源 ${refs.slice(0, 3).join("、")}`);
    }
  }
  if (!/noindex/i.test(html)) errors.push("404.html: 缺少 noindex");

  const size = Buffer.byteLength(html);
  notes.push(`404.html ${(size / 1024).toFixed(1)} KB / 预算 ${NOT_FOUND_SIZE_BUDGET / 1024} KB`);
  if (size > NOT_FOUND_SIZE_BUDGET) {
    errors.push(`404.html: ${size} 字节超出体积预算 ${NOT_FOUND_SIZE_BUDGET}`);
  }
  return errors;
}

/* ---------------------------------------------------------------------------
 * 产物级扫描器（刻意不复用生产侧 src/integrations/lib/html-assets.ts 的正则）。
 *
 * 检查器与改写器共用同一套匹配规则会形成共同失效：一处盲区同时骗过「修」与「查」，
 * 产物坏了而 CI 仍是绿的。这里按元素 + 属性独立解析，覆盖单双引号、srcset 候选、
 * 内联样式里的 url()/@import。站内导航（<a href="/magpie/">）不在资产之列：
 * 它必须按部署路径写成绝对地址，否则 404 停在任意丢失路径时会解析错。
 * ------------------------------------------------------------------------- */

const ASSET_ELEMENT =
  /<(?:link|script|img|source|video|audio|iframe|embed|object|input|track)\b[^>]*>/gi;
const ASSET_ATTRIBUTE = /(?<![\w:-])(href|src|srcset|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const STYLE_BLOCK = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"]*))\s*\)/gi;
const CSS_IMPORT = /@import\s+(?:"([^"]*)"|'([^']*)')/gi;

/** 根相对且不是协议相对（//host）才需要失败：base './' 下它无法在子路径部署。 */
function isRootRelative(ref: string): boolean {
  return ref.startsWith("/") && !ref.startsWith("//");
}

/** srcset 候选里的 URL：data: URI 里可能含逗号，不能直接按逗号切。 */
function srcsetUrls(value: string): string[] {
  const urls: string[] = [];
  let at = 0;
  while (at < value.length) {
    while (at < value.length && /[\s,]/.test(value[at]!)) at += 1;
    const start = at;
    while (at < value.length && !/\s/.test(value[at]!)) at += 1;
    if (at > start) urls.push(value.slice(start, at));
    while (at < value.length && value[at] !== ",") at += 1;
    at += 1;
  }
  return urls;
}

/** 页面里所有根相对资产引用（含内联样式）。 */
function rootRelativeAssets(html: string): string[] {
  const refs: string[] = [];
  for (const tag of html.matchAll(ASSET_ELEMENT)) {
    for (const attr of tag[0].matchAll(ASSET_ATTRIBUTE)) {
      const value = attr[2] ?? attr[3] ?? "";
      const candidates = attr[1]!.toLowerCase() === "srcset" ? srcsetUrls(value) : [value.trim()];
      refs.push(...candidates.filter(isRootRelative));
    }
  }
  for (const style of html.matchAll(STYLE_BLOCK)) {
    for (const match of style[1]!.matchAll(CSS_URL)) {
      const ref = (match[1] ?? match[2] ?? match[3] ?? "").trim();
      if (isRootRelative(ref)) refs.push(ref);
    }
    for (const match of style[1]!.matchAll(CSS_IMPORT)) {
      const ref = (match[1] ?? match[2] ?? "").trim();
      if (isRootRelative(ref)) refs.push(ref);
    }
  }
  return [...new Set(refs)];
}

/** rel 含 stylesheet 的 link（单双引号、大小写、多值 rel 都覆盖）。 */
function stylesheetHrefs(html: string): string[] {
  const hrefs: string[] = [];
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    const rel = tag.match(/(?<![\w:-])rel\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const relValue = (rel?.[1] ?? rel?.[2] ?? "").toLowerCase();
    if (!relValue.split(/\s+/).includes("stylesheet")) continue;
    const href = tag.match(/(?<![\w:-])href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const value = href?.[1] ?? href?.[2];
    if (value) hrefs.push(value);
  }
  return hrefs;
}

/**
 * 只检查“指向文件”的本地引用；页面链接（如 `./`）不在契约内。
 * @param pageRel 相对 dist 的页面路径
 */
function collectLocalAssetRefs(
  html: string,
  pageRel: string
): Array<{ raw: string; pathname: string }> {
  const pageDir = pageRel.includes("/") ? pageRel.slice(0, pageRel.lastIndexOf("/") + 1) : "";
  const base = new URL(`https://dist.invalid/${pageDir}`);
  const refs: Array<{ raw: string; pathname: string }> = [];
  for (const match of html.matchAll(
    /(?<![\w:-])(href|src|srcset|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
  )) {
    const value = match[2] ?? match[3] ?? "";
    const candidates = match[1]!.toLowerCase() === "srcset" ? srcsetUrls(value) : [value];
    for (const raw of candidates) {
      if (raw === "" || raw.startsWith("#") || raw.startsWith("?")) continue;
      if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("//")) continue;
      let url: URL;
      try {
        url = new URL(raw, base);
      } catch {
        continue;
      }
      if (!/\.[a-z0-9]{1,6}$/i.test(url.pathname)) continue;
      refs.push({ raw, pathname: safeDecode(url.pathname) });
    }
  }
  return refs;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function collectHtml(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    /* 不可读的目录向上抛错：checkDist 会中止检查并报「扫描产物失败」 */
    throw new Error(`collectHtml: 无法读取目录 ${dir}（${String(error)}）`);
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await collectHtml(full)));
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

/**
 * CSP 里的内联脚本/样式哈希必须与页面内容逐字节一致，否则浏览器会静默拦掉它们
 * （主题引导不执行 = 首屏闪白 + 主题不跟随）。
 *
 * 导出供测试与主题引导脚本做两端互通断言（见 __tests__/theme.test.ts）。
 */
export function checkCspHashes(html: string, rel: string, requireCsp: boolean): string[] {
  const errors: string[] = [];
  const tag = html.match(/<meta[^>]*http-equiv="Content-Security-Policy"[^>]*>/)?.[0];
  if (!tag) {
    if (requireCsp) errors.push(`${rel}: 缺少 CSP meta（生产产物必须带 CSP）`);
    return errors;
  }
  const content = tag.match(/content="([^"]*)"/)?.[1] ?? "";

  const hashOf = (text: string): string =>
    `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;

  const scripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1]!)
    .filter((text) => text.trim() !== "");
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]!);

  const groups: Array<[string, string[]]> = [
    ["脚本", scripts],
    ["样式", styles]
  ];
  for (const [kind, texts] of groups) {
    for (const text of texts) {
      if (!content.includes(hashOf(text))) {
        errors.push(`${rel}: CSP 缺少内联${kind}的 sha256（会被浏览器拦掉）`);
      }
    }
  }

  /* 元标签 CSP 只对文档中它之后的节点生效：排在首个脚本/样式之后就等于没保护它们，
     而哈希齐全仍会通过上面的检查，所以顺序必须单独断言。 */
  const firstProtected = Math.min(
    ...[html.indexOf("<script"), html.indexOf("<style")].filter((index) => index >= 0)
  );
  if (Number.isFinite(firstProtected) && html.indexOf(tag) > firstProtected) {
    errors.push(`${rel}: CSP meta 必须位于首个内联脚本/样式之前`);
  }
  return errors;
}
