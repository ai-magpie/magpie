/**
 * 站点地址与列表展示用的字符串工具。纯函数，浏览器端与服务端共用。
 */

/** HTML 转义：文本节点与属性值共用。 */
export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * 站点地址：优先 meta.site，否则按 GitHub Pages 项目站点推导。
 * site 一律规范化成“带尾斜杠、无 query/hash”：否则子路径站点上
 * `new URL("sitemap.xml", site)` 会解析到域名根，canonical/sitemap 也会与实际地址不一致。
 */
export function siteUrl(meta: { site?: string; repo: string }): string {
  const raw = meta.site?.trim();
  if (raw) {
    /* 本函数是多租户共享底座：即便调用方漏了前置校验，也不能把
       SyntaxError 裸抛给上层，必须带上 site 原文定位问题。 */
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new Error(`siteUrl: meta.site 不是可解析的 URL（${raw}）`);
    }
    if (!url.pathname.endsWith("/")) url.pathname = `${url.pathname}/`;
    url.search = "";
    url.hash = "";
    return url.href;
  }
  /* repo 同样是共享底座的输入：缺斜杠时别生成 undefined 域名，报出原文便于定位。 */
  const [owner, name] = String(meta.repo).split("/");
  if (!owner || !name) {
    throw new Error(`siteUrl: meta.repo 不是 owner/name 形式（${String(meta.repo)}）`);
  }
  return `https://${owner}.github.io/${name}/`;
}

/**
 * Vite `import.meta.glob` 的 key（相对 src/lib）→ 仓库相对 POSIX 路径。
 *
 * 站点侧（src/lib/data.ts）与脚本侧（scripts/lib/io.ts）的 Project.files 必须是
 * 同一种语义，否则将来按路径读源文件的消费方会拿到错的位置。key 的层级是入口
 * 文件所在目录决定的，移动 src/lib/data.ts 时这里必须同步，因此直接在 guard 里失败。
 */
const GLOB_PREFIX = "../../";

export function repoPathFromGlob(key: string): string {
  if (!key.startsWith(GLOB_PREFIX)) {
    throw new Error(`repoPathFromGlob: 不是相对 src/lib 的 glob key（${key}）`);
  }
  return key.slice(GLOB_PREFIX.length);
}

/** 取链接的主机名，去掉 www 前缀。 */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * 两级公共后缀：这些域名要保留三段。
 *
 * 注意：这是保守的手工近似，不是完整 PSL（publicsuffix.org）。已覆盖数据里
 * 出现的域名；新增类似 com.tw / co.in / gov.uk 的站点时需手动补充此清单，
 * 否则站点列会被截成两级（如 `xxx.com.tw` 显示成 `com.tw`）。
 */
const MULTI_SUFFIX = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "com.cn",
  "net.cn",
  "org.cn",
  "com.br",
  "co.jp",
  "co.kr",
  "com.au"
]);

/** 可注册域名（去掉子域），用于列表里的站点列。 */
export function siteOf(url: string): string {
  const host = hostOf(url);
  if (!host || !host.includes(".")) return host;
  const parts = host.split(".");
  if (MULTI_SUFFIX.has(parts.slice(-2).join("."))) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

/** 稳定的 32 位字符串哈希（FNV-1a），用于确定性地派生颜色。 */
function hashOf(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** 色相档位数量，与 mechanics.css 里的 @utility mg-h* 一一对应；
 *  global.css 的 @source inline("mg-h0 … mg-h7") 登记清单也按这个数量列满
 *  （`mg-h${hueOf()}` 拼出的类名扫描器看不到）。client-invariants 测试会断言三处一致。 */
export const HUE_STEPS = 8;

/**
 * 名称到色相档位（0..7）的确定性映射。
 * 用工具类而不是内联样式，是为了在 style-src 'self' 的 CSP 下仍然生效。
 */
export function hueOf(name: string): number {
  return hashOf(name) % HUE_STEPS;
}

/** 单字块的首字：优先拉丁字母，纯中文名才退回首个汉字。 */
export function initialOf(name: string): string {
  const latin = String(name).match(/[A-Za-z]/);
  if (latin) return latin[0].toUpperCase();
  return [...String(name).trim()][0] ?? "·";
}

/** 多租户域名：站点列显示 owner/repo 比重复的域名更有信息量。 */
const MULTI_TENANT = new Set(["github.com", "gitee.com", "gitlab.com", "huggingface.co", "hf.co"]);
const TENANT_PREFIX = new Set(["spaces", "datasets", "models", "collections"]);

/**
 * 列表「站点」列：多租户域名取路径前两段（去掉 spaces/datasets 这类前缀），
 * 其余仍显示可注册域名。只有一段路径的产品页（如 huggingface.co/learn）
 * 退回域名本身，避免只显示一个「learn」这样无信息量的词。
 */
/** 多租户域名的完整 owner/repo（或域名）标签，不做长度收敛，用于 title。 */
export function fullSiteLabel(url: string): string {
  const host = hostOf(url);
  const site = siteOf(url);
  if (!MULTI_TENANT.has(host)) return site;
  try {
    const parts = new URL(url).pathname
      .split("/")
      .filter(Boolean)
      .filter((part) => !TENANT_PREFIX.has(part));
    if (parts.length >= 2) return `${parts[0]}/${parts[1]!.replace(/\.git$/, "")}`;
    return site;
  } catch {
    return site;
  }
}

/**
 * 列表「站点」列：多租户域名统一成 owner/repo。目标宽度 25 字符（181px 列宽），
 * 超长时压缩 owner（保留前几个字符 + 省略号），repo 名始终完整。
 * 注意：owner 保留下限 4 字符，当 repo 本身极长（≥21 字符）时总宽仍可能到
 * 26+ 字符——这是刻意取舍：压缩 repo 比超宽更有可读性，列布局允许轻微溢出。
 */
export function labelOf(url: string): string {
  const full = fullSiteLabel(url);
  const slash = full.indexOf("/");
  if (slash === -1 || full.length <= 25) return full;
  const repo = full.slice(slash + 1);
  const keep = Math.max(4, 25 - repo.length - 2);
  return `${full.slice(0, keep)}…/${repo}`;
}
