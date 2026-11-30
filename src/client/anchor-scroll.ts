/**
 * 站内锚点平滑滚动。
 *
 * 浏览器原生的 `scroll-behavior: smooth` 时长跟距离成正比：从顶部跳到最后一章要 1.4s，
 * 期间 rail 高亮会扫过十几个分类。这里改成固定时长上限的缓动，长跳也能在 ~650ms 内完成。
 * 跳 `#main`（skip link）保持瞬时，避免键盘用户等动画。
 *
 * `pushState` 不会更新 `:target`，所以到达高亮由 `data-arrived` 驱动（见 mechanics.css）；
 * `:target` 的 CSS 动画只在无 JS 时兜底。
 */

import { scrollPadding } from "./dom.ts";
import { scrollWindowTo } from "./scroll.ts";

/** 到达反馈：pushState 不会更新 :target，由脚本补一次与 target-in 相同的动画。 */
const ARRIVAL_ATTR = "data-arrived";
/** 与 mechanics.css 的 target-in 时长（1.6s）对齐，略留余量后摘掉标记。 */
const ARRIVAL_MS = 1700;
const arrivalTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

/** 安全解码 hash 片段；畸形 % 序列（如手输 #%E5）返回 null 而非抛 URIError。 */
function decodeHash(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/** 由 hash（不含 #）取目标节点；解码失败或不存在返回 null。 */
function targetFor(hash: string): HTMLElement | null {
  const id = decodeHash(hash);
  return id ? document.getElementById(id) : null;
}

/** 隐藏节（被搜索过滤掉）没有几何，跳过去只会得到错误落点。 */
function isVisible(target: HTMLElement): boolean {
  return target.getClientRects().length > 0;
}

/** 跳转后把键盘焦点移交目标节：Tab 起点、读屏光标跟随视口，而非留在原链接。 */
function moveFocusTo(target: HTMLElement): void {
  target.focus({ preventScroll: true });
}

/** 目标节相对视口的落点（已扣掉 scroll-padding-top）。 */
function scrollTopFor(target: HTMLElement): number {
  return Math.max(0, target.getBoundingClientRect().top + scrollY - scrollPadding());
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
  /**
   * 按当前 hash 复位视口。后退/前进、地址栏改 hash 都走这里。
   * 保持瞬移：浏览器在遍历历史时自己也会做滚动恢复，缓动会和它抢位置。
   */
  const jumpToHash = (): void => {
    const target = targetFor(location.hash.slice(1));
    if (!target || !isVisible(target)) return;
    scrollWindowTo(scrollTopFor(target), { instant: true });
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
    /* 只接管「纯 hash」跳转；链接自带不同 query 时交回浏览器，不能把 query 吞掉。 */
    if (url.search !== location.search) return;

    const target = targetFor(url.hash.slice(1));
    if (!target || !isVisible(target)) return;

    event.preventDefault();
    history.pushState(null, "", url.hash);

    const top = scrollTopFor(target);
    /* preventScroll 不干扰接下来的滚动动画；#main（skip link）在上方已提前 return，不受影响。 */
    moveFocusTo(target);
    /* pushState 不会让 :target 生效，到达高亮由 data-arrived 补上（见 mechanics.css）。 */
    flashArrival(target);
    scrollWindowTo(top);
  });

  /* 首屏带 hash：JS 模式下 :target 的 CSS 动画被关掉（mechanics.css），这里补一次到达高亮。 */
  const initial = targetFor(location.hash.slice(1));
  if (initial && isVisible(initial)) flashArrival(initial);
}
