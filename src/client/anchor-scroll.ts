/**
 * 站内锚点平滑滚动：固定时长上限（原生 smooth 会随距离变长）。
 * pushState 不更新 :target，到达高亮由 data-arrived 驱动（见 home.css）。
 */

import { scrollPadding } from "./dom.ts";
import { scrollWindowTo } from "./scroll.ts";

const ARRIVAL_ATTR = "data-arrived";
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

export function initAnchorScroll(): void {
  /* 按 hash 复位；历史遍历要瞬移，缓动会和浏览器的滚动恢复抢位置 */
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
    moveFocusTo(target);
    /* pushState 不会让 :target 生效，到达高亮由 data-arrived 补上（见 home.css）。 */
    flashArrival(target);
    scrollWindowTo(top);
  });

  /* 首屏带 hash：JS 模式下 :target 的 CSS 动画被关掉（home.css），这里补一次到达高亮。 */
  const initial = targetFor(location.hash.slice(1));
  if (initial && isVisible(initial)) flashArrival(initial);
}
