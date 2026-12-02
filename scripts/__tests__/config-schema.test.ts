import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LIMITS, limitsOf, normalizeConfig, validateConfig } from "../lib/config-schema.ts";

const minimal = {
  site: {
    name: "Magpie",
    repo: "ai-magpie/magpie",
    tagline: "一句话。",
    description: "开篇说明。",
    license: "MIT",
    contributing: "欢迎提交 PR。"
  },
  messages: { "nav.skip": "跳到内容" }
};

test("缺省值：locale/branch/license 与 brand/limits 都有默认", () => {
  const config = normalizeConfig(minimal);

  assert.equal(config.site.locale, "zh-CN");
  assert.equal(config.site.branch, "main");
  assert.equal(config.site.slug, "magpie");
  assert.equal(config.brand.favicon, "assets/favicon.svg");
  assert.match(config.brand.background.light, /^#[0-9a-f]{6}$/i);
  assert.deepEqual(config.limits, { ...DEFAULT_LIMITS });
});

test("派生：site 按 repo 推导 Pages 地址，seoDescription 回落到 description", () => {
  const config = normalizeConfig(minimal);

  assert.equal(config.site.site, "https://ai-magpie.github.io/magpie/");
  assert.equal(config.site.seoDescription, "开篇说明。");
  /* author 缺省取 repo owner */
  assert.equal(config.site.author, "ai-magpie");
});

test("显式 site 优先，并规范化成带尾斜杠", () => {
  const config = normalizeConfig({
    ...minimal,
    site: { ...minimal.site, site: "https://example.com/proj" }
  });

  assert.equal(config.site.site, "https://example.com/proj/");
});

test("slug 缺省时由 name 派生（小写连字符）", () => {
  const config = normalizeConfig({
    ...minimal,
    site: { ...minimal.site, name: "AI Tools List" }
  });

  assert.equal(config.site.slug, "ai-tools-list");
});

test("未知字段保留（供校验提示），不静默丢弃", () => {
  const config = normalizeConfig({ ...minimal, extra: 1, site: { ...minimal.site, repo__: "x" } });

  const report = validateConfig(config);
  assert.match(report.warnings.join("\n"), /未被识别的字段 "extra"/);
  assert.match(report.warnings.join("\n"), /"site" 含未被识别的字段 "repo__"/);
});

test("合法配置没有错误也没有警告", () => {
  const report = validateConfig(normalizeConfig(minimal));

  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
});

test("缺少必填字段报错", () => {
  const config = normalizeConfig({ ...minimal, site: { ...minimal.site, name: "" } });

  assert.match(validateConfig(config).errors.join("\n"), /"site\.name"/);
});

test("repo 不是 owner/name 报错，且无法推导站点地址", () => {
  const config = normalizeConfig({ ...minimal, site: { ...minimal.site, repo: "magpie" } });
  const errors = validateConfig(config).errors.join("\n");

  assert.match(errors, /owner\/name/);
  assert.match(errors, /无法确定站点地址/);
});

test("非 https 的 site 报错", () => {
  const config = normalizeConfig({
    ...minimal,
    site: { ...minimal.site, site: "http://example.com" }
  });

  assert.match(validateConfig(config).errors.join("\n"), /https/);
});

test("locale/slug/branch 形状非法时报错", () => {
  const config = normalizeConfig({
    ...minimal,
    site: { ...minimal.site, locale: "zh_CN", slug: "Bad Slug", branch: "a b" }
  });
  const errors = validateConfig(config).errors.join("\n");

  assert.match(errors, /locale/);
  assert.match(errors, /slug/);
  assert.match(errors, /branch/);
});

test("brand 颜色必须是 #rrggbb", () => {
  const config = normalizeConfig({
    ...minimal,
    brand: { background: { light: "white", dark: "#0a0a0c" } }
  });

  assert.match(validateConfig(config).errors.join("\n"), /background\.light/);
});

test("limits 必须是正整数", () => {
  const config = normalizeConfig({ ...minimal, limits: { itemName: 0, itemDescription: "160" } });
  const errors = validateConfig(config).errors.join("\n");

  assert.match(errors, /limits\.itemName/);
  assert.match(errors, /limits\.itemDescription/);
});

test("messages 不能为空，值必须是非空字符串", () => {
  const empty = validateConfig(normalizeConfig({ ...minimal, messages: {} }));
  assert.match(empty.errors.join("\n"), /messages/);

  const bad = validateConfig(normalizeConfig({ ...minimal, messages: { "a.b": "", "c.d": 42 } }));
  assert.match(bad.errors.join("\n"), /messages\.a\.b/);
  assert.match(bad.errors.join("\n"), /messages\.c\.d/);
});

test("template 必须是布尔值，缺省为 false", () => {
  assert.equal(normalizeConfig(minimal).site.template, false);

  const config = normalizeConfig({ ...minimal, site: { ...minimal.site, template: "yes" } });
  assert.match(validateConfig(config).errors.join("\n"), /template/);
});

test("updated 必须是真实存在的日期", () => {
  const config = normalizeConfig({ ...minimal, site: { ...minimal.site, updated: "2026-02-30" } });

  assert.match(validateConfig(config).errors.join("\n"), /YYYY-MM-DD/);
});

test("limitsOf：非法值回落到默认，不把校验器自己搞崩", () => {
  assert.deepEqual(limitsOf({ limits: { itemName: "x", itemDescription: 0 } }), {
    ...DEFAULT_LIMITS
  });
  assert.deepEqual(limitsOf({ limits: { itemName: 10 } }), {
    ...DEFAULT_LIMITS,
    itemName: 10
  });
  assert.deepEqual(limitsOf(undefined), { ...DEFAULT_LIMITS });
});
