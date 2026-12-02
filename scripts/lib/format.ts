/**
 * 格式判定：URL 归一化与日期真实性。
 *
 * 从 schema.ts 抽出来：`config-schema.ts` 也要用这两条规则，留在 schema.ts
 * 会形成 schema ↔ config-schema 的循环依赖。这里只放与数据形状无关的
 * 纯字符串判定，谁都可以引。
 */

/**
 * 归一化 URL，用于判重：忽略协议大小写、末尾斜杠与 fragment。
 * 只接受可解析的 https 链接。
 *
 * 返回 null 的两种原因（不可解析 / 非 https）由调用方统一表述为
 * 「必须是可解析的 https 链接」；若要区分提示，可让本函数返回带原因的结果。
 */
export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;

  const path = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
}

/** YYYY-MM-DD 且真实存在（排除 2026-02-30 这类日期）。
 *  导出给 sitemap 的 lastmod 与配置校验复用：同一条规则只写一次，避免两处漂移。 */
export function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
