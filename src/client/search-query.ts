/**
 * 搜索纯函数：分词 / 全命中判断 / 高亮区间。
 * 不碰 DOM，可直接单测；状态机在 search.ts。
 * @module
 */

/**
 * 搜索：分词 → 全命中 → 高亮 → 回写计数/空态/URL。
 * 纯函数（tokenize / matches / highlightRanges）不碰 DOM，可直接单测。
 */

/** 按空白切词并去重；大小写不敏感。 */
export function tokenize(query: string): string[] {
  return [...new Set(String(query).toLowerCase().split(/\s+/).filter(Boolean))];
}

/** 搜索词可能含 + . ( ) 等正则元字符（如 c++、a.b）；一律按字面处理。 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 全部命中才算命中（AND）；与高亮共用同一条大小写规则。 */
export function matches(haystack: string, tokens: string[]): boolean {
  return tokens.every((token) => new RegExp(escapeRegExp(token), "i").test(haystack));
}

/** 文本区间 [start, end)，用于把命中词包成 <mark>。 */
export type Range = [number, number];

/**
 * 把文本里所有命中位置合成若干不重叠区间。
 *
 * 用带 i 标志的正则而不是 toLowerCase + indexOf：后者在大小写折叠改变长度时
 * （如 İ → i̇）会让区间与原文错位；正则的 match.index 始终基于原串，
 * 且与 matches() 使用同一套转义/大小写规则，不会出现「命中了却高亮不到」。
 */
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
