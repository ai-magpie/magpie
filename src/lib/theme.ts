/**
 * 主题注册表：两套调色板 + 三种模式（跟随系统 / 浅色 / 深色）。
 * 组件、引导脚本、meta 颜色都从这里派生。
 * @module
 */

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

/* metaColor 与 src/styles/tokens.css 的 --color-bg（light/dark 各对应一档）：改色必改两处。 */
export const THEMES: readonly Theme[] = [
  { id: "light", metaColor: "#fbfbfc" },
  { id: "dark", metaColor: "#0a0a0c" }
];

export const MODES: readonly ThemeModeEntry[] = [
  { id: "system", label: "跟随系统" },
  { id: "light", label: "浅色" },
  { id: "dark", label: "深色" }
];

export function nextMode(id: string): ThemeMode {
  const index = MODES.findIndex((mode) => mode.id === id);
  return MODES[(index + 1) % MODES.length]!.id;
}

export const STORAGE_KEY = "magpie-theme";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((theme) => theme.id === value);
}

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0]!;
}
