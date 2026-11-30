/**
 * 站内锚点平滑滚动。
 *
 * 浏览器原生的 `scroll-behavior: smooth` 时长跟距离成正比：从顶部跳到最后一章要 1.4s，
 * 期间 rail 高亮会扫过十几个分类。这里改成固定时长上限的缓动，长跳也能在 ~650ms 内完成。
 * 跳 `#main`（skip link）保持瞬时，避免键盘用户等动画。
 */

import { scrollPadding } from "./dom.ts";

const MAX_DURATION = 650;
const MIN_DURATION = 280;

/** 到达反馈：pushState 不会更新 :target，由脚本补一次与 target-in 相同的动画。 */
const ARRIVAL_ATTR = "data-arrived";
/** 与 mechanics.css 的 target-in 时长（1.6s）对齐，略留余量后摘掉标记。 */
const ARRIVAL_MS = 1700;
const arrivalTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** 安全解码 hash 片段；畸形 % 序列（如手输 #%E5）返回 null 而非抛 URIError。 */
function decodeHash(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/** 跳转后把键盘焦点移交目标节：Tab 起点、读屏光标跟随视口，而非留在原链接。 */
function moveFocusTo(target: HTMLElement): void {
  target.focus({ preventScroll: true });
}

/** 触发一次到达高亮；重复点同一节时先摘标记 + 强制布局，保证动画能重新开始。 */
function flashArrival(target: HTMLElement): void {
  /* 只有分类节（section[data-sec]）有到达高亮；#main 这类目标不必挂无用的标记。 */
  if (!target.dataset.sec) return;
  target.removeAttribute(ARRIVAL_ATTR);
  void target.offsetWidth;
  target.setAttribute(ARRIVAL_ATTR, "true");
  const timer = arrivalTimers.get(target);
  if (timer) clearTimeout(timer);
  arrivalTimers.set(
    target,
    setTimeout(() => {
      target.removeAttribute(ARRIVAL_ATTR);
      arrivalTimers.delete(target);
    }, ARRIVAL_MS)
  );
}

/** 初始化一次即可；重复调用会重复绑定，调用方注意。 */
export function initAnchorScroll(): void {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

  const cancel = (): void => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  addEventListener("wheel", cancel, { passive: true });
  addEventListener("touchstart", cancel, { passive: true });
  /* 从半途改点别的锚点时不要两段动画叠加；pointerdown 也覆盖鼠标拖选/点按。 */
  addEventListener("pointerdown", cancel, { passive: true });
  addEventListener("keydown", cancel);

  /**
   * 按当前 hash 复位视口。后退/前进、地址栏改 hash 都走这里。
   * 保持瞬移：浏览器在遍历历史时自己也会做滚动恢复，缓动会和它抢位置。
   */
  const jumpToHash = (): void => {
    const id = decodeHash(location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    scrollTo(0, Math.max(0, target.getBoundingClientRect().top + scrollY - scrollPadding()));
    moveFocusTo(target);
    flashArrival(target);
  };

  /* pushState 不触发 hashchange，点击路径在下面自己处理；这里兜住遍历与外部改 hash。
     同一次遍历可能先 popstate 再 hashchange，重复执行是幂等的（同目标、同落点）。 */
  addEventListener("popstate", jumpToHash);
  addEventListener("hashchange", jumpToHash);

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = (event.target as Element | null)?.closest?.("a[href]");
    if (!(anchor instanceof HTMLAnchorElement)) return;
    if (anchor.target && anchor.target !== "_self") return;

    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname !== location.pathname || !url.hash || url.hash === "#main") return;

    const id = decodeHash(url.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;

    event.preventDefault();
    cancel();
    history.pushState(null, "", url.hash);

    const pad = scrollPadding();
    const top = Math.max(0, target.getBoundingClientRect().top + scrollY - pad);

    /* preventScroll 不干扰接下来的滚动动画；#main（skip link）在上方已提前 return，不受影响。 */
    moveFocusTo(target);
    /* pushState 不会让 :target 生效，到达高亮由 data-arrived 补上（见 mechanics.css）。 */
    flashArrival(target);

    if (reduceMotion.matches) {
      scrollTo(0, top);
      return;
    }

    const from = scrollY;
    const distance = Math.abs(top - from);
    if (distance < 2) return;

    const duration = Math.min(MAX_DURATION, Math.max(MIN_DURATION, distance * 0.3));
    const started = performance.now();

    const step = (now: number): void => {
      const progress = Math.min(1, (now - started) / duration);
      scrollTo(0, from + (top - from) * easeOutCubic(progress));
      frame = progress < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  });
}
