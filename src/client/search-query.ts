/**
 * 搜索纯函数：分词 / 全命中判断 / 高亮区间。
 * 不碰 DOM，可直接单测；状态机在 search.ts。
 * @module
 */

export function tokenize(query: string): string[] {
  return [...new Set(String(query).toLowerCase().split(/\s+/).filter(Boolean))];
}

/** 搜索词可能含 + . ( ) 等正则元字符（如 c++、a.b）；一律按字面处理。 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matches(haystack: string, tokens: string[]): boolean {
  return tokens.every((token) => new RegExp(escapeRegExp(token), "i").test(haystack));
}

export type Range = [number, number];

/** 命中区间合并。用带 i 的正则而非 toLowerCase+indexOf：后者在大小写折叠改变长度时会错位。 */
export function highlightRanges(text: string, tokens: string[]): Range[] {
  const ranges: Range[] = [];
  for (const token of tokens) {
    if (!token) continue;
    const pattern = new RegExp(escapeRegExp(token), "gi");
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
