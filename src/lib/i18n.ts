import rawConfig from "../../config.json" with { type: "json" };
import { createTranslator, type Vars } from "../../scripts/lib/i18n.ts";

/**
 * 类型化的 `t()`：键名从 config.json 的字面量推断（resolveJsonModule），
 * 拼错键名在 `astro check` 阶段就失败，而不是运行时渲染出空串。
 *
 * 客户端模块也用它：文案随 bundle 内联（约 1 KB gzip），换来「服务端与客户端
 * 共用同一份文案」——不必再用 data-* 把每句话从模板搬到脚本里。
 */
export type MessageKey = keyof typeof rawConfig.messages;

const translate = createTranslator(rawConfig.messages);

export function t(key: MessageKey, vars?: Vars): string {
  return translate(key, vars);
}
