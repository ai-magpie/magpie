import test from "node:test";
import assert from "node:assert/strict";
import realConfig from "../../config.json" with { type: "json" };
import { createTranslator, interpolate } from "../lib/i18n.ts";

test("interpolate 替换全部占位符，变量值按字符串拼接", () => {
  assert.equal(interpolate("{count} 个工具", { count: 17 }), "17 个工具");
  assert.equal(interpolate("{a}-{b}", { a: "x", b: "y" }), "x-y");
  assert.equal(interpolate("没有占位符"), "没有占位符");
});

test("缺变量直接抛错，而不是把 {name} 渲染到页面上", () => {
  assert.throws(() => interpolate("{count} 个工具", {}), /\{count\}/);
});

test("未知 key 抛错，避免拼错键名时静默出空串", () => {
  const t = createTranslator({ "nav.skip": "跳到内容" });

  assert.equal(t("nav.skip"), "跳到内容");
  assert.throws(() => t("nav.nope"), /缺少文案 key/);
});

test("真实文案：花括号成对，变量名只含字母数字下划线", () => {
  for (const [key, value] of Object.entries(realConfig.messages)) {
    const leftover = value.replace(/\{\w+\}/g, "");
    assert.ok(!/[{}]/.test(leftover), `文案 "${key}" 含未闭合或非法的花括号：${value}`);
  }
});

test("真实文案：每个被引用的变量都非空", () => {
  for (const [key, value] of Object.entries(realConfig.messages)) {
    assert.doesNotMatch(value, /\{\}/, `文案 "${key}" 含空占位符`);
  }
});

test("真实文案能通过同一份翻译器渲染（插值契约端到端）", () => {
  const t = createTranslator(realConfig.messages);

  /* 用一份万能变量表：只关心「模板里的占位符都能被替换」，不关心语义 */
  const vars = new Proxy({} as Record<string, string>, {
    has: () => true,
    get: (_target, name) => String(name)
  });
  for (const key of Object.keys(realConfig.messages)) {
    assert.equal(typeof t(key, vars), "string", `文案 "${key}" 渲染失败`);
  }
});
