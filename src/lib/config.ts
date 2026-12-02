import rawConfig from "../../config.json" with { type: "json" };
import { normalizeConfig } from "../../scripts/lib/config-schema.ts";
import type { Config } from "../../scripts/lib/types.ts";

/**
 * 归一化后的站点配置：页面、组件与客户端模块一律从这里取，**不要直接 import
 * config.json**——直接引原文会绕过默认值派生（site / seoDescription / slug），
 * 每个消费方都得自己补一遍。`architecture.test.ts` 守着这条。
 *
 * 校验不在这里做：normalizeConfig 不抛错，坏配置由 loadSite() 交给 validateData
 * 统一以可读错误中止，保证「一次校验、一份报告」。
 */
export const CONFIG: Config = normalizeConfig(rawConfig);

export const SITE = CONFIG.site;
export const BRAND = CONFIG.brand;
export const LIMITS = CONFIG.limits;
export const MESSAGES = CONFIG.messages;

/** 仓库相关链接的唯一构造点，避免各处手拼 github.com。 */
export const links = {
  repo: `https://github.com/${SITE.repo}`,
  /** 子路径部署下的首页路径；404 停在任意丢失路径时用它回到正确位置。 */
  home: SITE.site ? new URL(SITE.site).pathname : "./"
};
