import { $, rafThrottle, setState } from "./dom.ts";

/** 回到顶部：滚过一屏后出现，点击平滑回顶（reduced-motion 时瞬移）。 */
export function initBackTop(): void {
  const button = $<HTMLButtonElement>("[data-backtop]");
  if (!button) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const update = rafThrottle(() => {
    const shown = button.dataset.show === "true";
    const show = scrollY > innerHeight * (shown ? 0.95 : 1.05);
    if (shown !== show) setState(button, "show", show);
  });

  button.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: reduceMotion.matches ? "instant" : "smooth" });
    /* 回到顶部后按钮会隐藏，焦点不掉回 body：交给主内容（#main 带 tabindex="-1"）。
       #main 缺失或聚焦失败时，兜底交给页首 Brand 链接。 */
    document.getElementById("main")?.focus({ preventScroll: true });
    if (document.activeElement !== document.getElementById("main")) {
      document.querySelector<HTMLAnchorElement>("header a[href]")?.focus({ preventScroll: true });
    }
  });

  addEventListener("scroll", update, { passive: true });
  /* 视口高度变了阈值也跟着变（旋转/拉窗）：只监听 scroll 会让按钮停在上一次的状态。 */
  addEventListener("resize", update, { passive: true });
  update();
}
