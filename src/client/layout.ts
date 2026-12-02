import { SITE } from "../lib/config.ts";
import { $ } from "./dom.ts";

/**
 * 头部高度是全局布局常量：scroll-padding、rail 粘性位置、锚点补偿都依赖它。
 * 不写死像素，实测后写回 --spacing-hdr；改字体、改站名、换语言都不会错位。
 * （CSSOM 赋值不受 style-src 内联样式限制。）
 */
export function initLayout(): void {
  const hdr = $<HTMLElement>("[data-hdr]");
  if (!hdr) {
    console.warn(`[${SITE.slug}] 缺少 [data-hdr]，头部高度将使用 CSS 默认值`);
    return;
  }

  const sync = (): void => {
    const height = Math.round(hdr.getBoundingClientRect().height);
    if (height > 0) document.documentElement.style.setProperty("--spacing-hdr", `${height}px`);
  };

  new ResizeObserver(sync).observe(hdr);
  /* 不再监听 window resize：视口尺寸变化最终都会体现为头部自身尺寸的变化，
     ResizeObserver 已经覆盖；双监听只会在同一帧对同一元素重复测量。 */
  document.fonts?.ready.then(sync);
  sync();
}
