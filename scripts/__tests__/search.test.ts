import test from "node:test";
import assert from "node:assert/strict";
import { highlightRanges, matches, tokenize } from "../../src/client/search-query.ts";

test("分词：按空白切分、去重、大小写归一", () => {
  assert.deepEqual(tokenize("  AI   工具 ai "), ["ai", "工具"]);
  assert.deepEqual(tokenize(""), []);
  assert.deepEqual(tokenize("   "), []);
});

test("多词 AND：顺序无关", () => {
  const haystack = "moonshot kimi 长上下文 agent 办公".toLowerCase();
  assert.equal(matches(haystack, tokenize("kimi agent")), true);
  assert.equal(matches(haystack, tokenize("agent kimi")), true);
  assert.equal(matches(haystack, tokenize("kimi 不存在")), false);
  /* 空 query（tokenize 为空）恒匹配：UI 层靠「输入为空隐藏结果」来利用这一语义 */
  assert.equal(matches(haystack, []), true);
});

test("高亮区间：多处命中、大小写不敏感", () => {
  assert.deepEqual(highlightRanges("OpenAI GPT openai", ["openai"]), [
    [0, 6],
    [11, 17]
  ]);
});

test("高亮区间：相邻与重叠会合并，不产生嵌套标记", () => {
  assert.deepEqual(highlightRanges("aaaa", ["aa"]), [[0, 4]]);
  assert.deepEqual(highlightRanges("abc", ["ab", "bc"]), [[0, 3]]);
  assert.deepEqual(highlightRanges("aa-aa", ["aa"]), [
    [0, 2],
    [3, 5]
  ]);
});

test("正则特殊字符按字面处理", () => {
  assert.deepEqual(highlightRanges("c++ 与 c#", ["c++"]), [[0, 3]]);
  assert.deepEqual(highlightRanges("a.b(c)", ["(c)"]), [[3, 6]]);
});

test("CJK 子串命中", () => {
  assert.deepEqual(highlightRanges("本地模型与推理", ["模型"]), [[2, 4]]);
});

test("没有命中时返回空数组", () => {
  assert.deepEqual(highlightRanges("abc", ["x"]), []);
  assert.deepEqual(highlightRanges("abc", []), []);
});

test("大小写折叠改变长度时高亮区间仍落在原串内", () => {
  const text = "AİB";
  const ranges = highlightRanges(text, tokenize("b"));

  /* toLowerCase() 会把 İ 变成 i + combining dot（长度 +1）；区间必须基于原串 */
  assert.deepEqual(ranges, [[2, 3]]);
  assert.equal(text.slice(2, 3), "B");
  assert.equal(matches(text.toLowerCase(), tokenize("b")), true);
});

test("matches 与 highlightRanges 共用字面匹配规则", () => {
  assert.equal(matches("c++ 与 c#".toLowerCase(), tokenize("c++")), true);
  assert.equal(matches("a.b(c)".toLowerCase(), tokenize("(c)")), true);
  assert.equal(matches("abc", tokenize("a.c")), false);

  for (const text of ["OpenAI GPT", "AİB", "本地模型", "c++ 与 c#"]) {
    for (const token of tokenize("openai b 模型 c++")) {
      if (!matches(text.toLowerCase(), [token])) continue;
      for (const [start, end] of highlightRanges(text, [token])) {
        assert.ok(start >= 0 && end <= text.length && end > start, `${text} / ${token} 越界`);
      }
    }
  }
});

test("超长查询被截断，不会生成过大正则", () => {
  const long = "a".repeat(50_000);
  const tokens = tokenize(long);
  assert.equal(tokens.length, 1);
  assert.ok((tokens[0] ?? "").length <= 100);
  assert.equal(matches(long, tokens), true);
  assert.ok(highlightRanges(long, tokens).length > 0);
});
