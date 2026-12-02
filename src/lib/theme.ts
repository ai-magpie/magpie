/**
 * 主题注册表：两套调色板 + 三种模式（跟随系统 / 浅色 / 深色）。
 * 组件、引导脚本、meta 颜色都从这里派生。
 *
 * 色值与文案都不在本文件：底色来自 config.json 的 brand.background（与
 * tokens.css 的 --color-bg 由 theme.test.ts 钉住一致），档位名称来自 messages，
 * 存储键由 slug 派生。新增站点只要改 config.json。
 * @module
 */

import { BRAND, SITE } from "./config.ts";
import { t } from "./i18n.ts";

export type ThemeId = "light" | "dark";

export type ThemeMode = "system" | ThemeId;

export interface Theme {
  id: ThemeId;
  metaColor: string;
}

export interface ThemeModeEntry {
  id: ThemeMode;
  label: string;
}

/* metaColor 与 src/styles/tokens.css 的 --color-bg（light/dark 各对应一档）：
   P1 会把 CSS 也改成由 config.json 生成，届时这处注释与 theme.test.ts 的
   「两侧一致」断言一起退休。 */
export const THEMES: readonly Theme[] = [
  { id: "light", metaColor: BRAND.background.light },
  { id: "dark", metaColor: BRAND.background.dark }
];

export const MODES: readonly ThemeModeEntry[] = [
  { id: "system", label: t("theme.system") },
  { id: "light", label: t("theme.light") },
  { id: "dark", label: t("theme.dark") }
];

export function nextMode(id: string): ThemeMode {
  const index = MODES.findIndex((mode) => mode.id === id);
  return MODES[(index + 1) % MODES.length]!.id;
}

/* 多站点同域时（同一 GitHub Pages 账号）共用 localStorage：键必须带 slug 隔离。 */
export const STORAGE_KEY = `${SITE.slug}-theme`;

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((theme) => theme.id === value);
}

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0]!;
}
