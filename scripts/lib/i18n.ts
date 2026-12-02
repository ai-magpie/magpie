/**
 * 文案插值：纯字符串函数，服务端、客户端与 Node 脚本共用一份实现。
 *
 * 为什么不用模板字符串拼接：`config.json` 里的文案是整句（`{count} 个工具`），
 * 变量名与顺序由文案自己决定；拼接会把语序写死在代码里，换语言必坏。
 */

import type { Messages } from "./types.ts";

export type Vars = Record<string, string | number>;

export type Translator = (key: string, vars?: Vars) => string;

/**
 * 把 `{name}` 替换成变量值。
 *
 * 缺变量直接抛错而不是留下占位符：构建期出现在页面上就是坏产物，
 * 让它在第一次渲染时炸掉，比发布一个带 `{count}` 的首页便宜得多。
 */
export function interpolate(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
    if (!(name in vars)) throw new Error(`文案缺少变量 "{${name}}"：${template}`);
    return String(vars[name]);
  });
}

/** 从一份文案表生成 `t(key, vars)`；未知 key 直接抛错，避免拼错键名时静默出空串。 */
export function createTranslator(messages: Messages): Translator {
  return (key, vars) => {
    const template = messages[key];
    if (typeof template !== "string") throw new Error(`缺少文案 key "${key}"`);
    return interpolate(template, vars);
  };
}
