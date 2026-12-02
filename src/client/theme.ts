import {
  MODES,
  STORAGE_KEY,
  isThemeId,
  nextMode,
  themeById,
  type ThemeMode
} from "../lib/theme.ts";
import { t } from "../lib/i18n.ts";

function writeStored(value: string | null): void {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 隐私模式：只在本次会话生效 */
  }
}

/** 主题按钮：循环跟随系统 → 浅色 → 深色；只存 light/dark，回到跟随系统即清存储。 */
export function initTheme(): void {
  /* 历史版本可能留下已下线的 id（如 paper）：boot 会忽略，这里顺手清掉，避免它永远躺在存储里。 */
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null && !isThemeId(stored)) localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 隐私模式：没有可清理的存储 */
  }

  const root = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  const icons = [...document.querySelectorAll<SVGElement>("[data-theme-icon]")];
  /* Head.astro 输出两条 theme-color（无 JS 时靠 media 查询兜底深色）；
     换肤时两条都要改成当前生效色：浏览器取「匹配媒体查询的最后一条」，
     只改第一条的话，「强制浅色 + 系统深色」时浏览器 UI 仍会取到深色那条。 */
  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  const live = document.querySelector<HTMLElement>("[data-theme-live]");
  const mql = matchMedia("(prefers-color-scheme: dark)");

  const chosen = (): string | null => root.dataset.theme ?? null;
  const mode = (): string => chosen() ?? "system";
  const effective = (): string => chosen() ?? (mql.matches ? "dark" : "light");

  /* 档位文案只在 MODES 维护一份：按钮 aria-label 与兜底都从这里取，避免两处漂移。 */
  const labelOf = (id: string): string =>
    MODES.find((entry) => entry.id === id)?.label ?? MODES[0]!.label;

  const sync = (): void => {
    const theme = themeById(effective());
    if (theme.metaColor) for (const meta of metas) meta.content = theme.metaColor;
    const current = mode();
    if (toggle) toggle.setAttribute("aria-label", t("nav.toggleTheme", { mode: labelOf(current) }));
    for (const icon of icons) {
      icon.classList.toggle("hidden", icon.dataset.themeIcon !== current);
    }
  };

  const apply = (): void => {
    /* 换肤那一帧整体禁过渡，避免任何补间闪烁（见 utilities.css 的 theme-swap） */
    root.classList.add("theme-swap");
    sync();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-swap"));
    });
  };

  const setMode = (value: ThemeMode): void => {
    if (value === "system") delete root.dataset.theme;
    else root.dataset.theme = value;
    writeStored(value === "system" ? null : value);
    apply();
    if (live) live.textContent = t("theme.announce", { mode: labelOf(mode()) });
  };

  toggle?.addEventListener("click", () => {
    setMode(nextMode(mode()));
  });

  mql.addEventListener("change", () => {
    if (!chosen()) apply();
  });

  sync();
}
