/**
 * 搜索纯函数：分词 / 全命中判断 / 高亮区间。
 * 不碰 DOM，可直接单测；状态机在 search.ts。
 * @module
 */

/** 查询上限：防止超长 token 生成过大正则。 */
const MAX_QUERY = 100;

export function tokenize(query: string): string[] {
  return [...new Set(String(query).toLowerCase().slice(0, MAX_QUERY).split(/\s+/).filter(Boolean))];
}

/** 搜索词可能含 + . ( ) 等正则元字符（如 c++、a.b）；一律按字面处理。 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** token 级正则缓存：一次 apply 内按行/部件复用，避免每行重复编译。 */
let cachedKey = "";
let cached = { test: [] as RegExp[], highlight: [] as RegExp[] };

function compiled(tokens: string[]): typeof cached {
  const key = tokens.join("\u0000");
  if (key === cachedKey) return cached;
  cachedKey = key;
  cached = {
    test: tokens.map((token) => new RegExp(escapeRegExp(token), "i")),
    highlight: tokens.map((token) => new RegExp(escapeRegExp(token), "gi"))
  };
  return cached;
}

export function matches(haystack: string, tokens: string[]): boolean {
  return compiled(tokens).test.every((pattern) => pattern.test(haystack));
}

export type Range = [number, number];

/** 命中区间合并。用带 i 的正则而非 toLowerCase+indexOf：后者在大小写折叠改变长度时会错位。 */
export function highlightRanges(text: string, tokens: string[]): Range[] {
  const ranges: Range[] = [];
  for (const pattern of compiled(tokens).highlight) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const found = match[0];
      if (!found) continue;
      ranges.push([start, start + found.length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged: Range[] = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
