/**
 * 窗口滚动动画：固定时长缓动 + 单一活动动画。
 *
 * anchor-scroll（锚点跳转）与 backtop（回到顶部）共用这一份实现：同一时刻只有一个滚动动画，
 * 新的滚动会取消旧的；wheel / touchstart / pointerdown / keydown 也会取消，
 * 避免用户中途改主意时两段动画互相抢位置。
 * （rail 的横向滚动是元素级、与窗口滚动无关，仍交给原生 scrollTo。）
 */

const MAX_DURATION = 650;
const MIN_DURATION = 280;

let frame = 0;
let bound = false;
let reduceMotion: MediaQueryList | null = null;

function prefersReducedMotion(): boolean {
  reduceMotion ??= matchMedia("(prefers-reduced-motion: reduce)");
  return reduceMotion.matches;
}

function cancel(): void {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
}

function bindCancel(): void {
  if (bound) return;
  bound = true;
  addEventListener("wheel", cancel, { passive: true });
  addEventListener("touchstart", cancel, { passive: true });
  /* 从半途改点别的锚点/回顶时不要两段动画叠加 */
  addEventListener("pointerdown", cancel, { passive: true });
  addEventListener("keydown", cancel);
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export interface ScrollOptions {
  /** 跳过缓动直接落位（后退/前进复位、搜索回位）。 */
  instant?: boolean;
}

/** 把窗口滚到 top。reduced-motion、instant 或距离过小时直接落位。 */
export function scrollWindowTo(top: number, { instant = false }: ScrollOptions = {}): void {
  bindCancel();
  cancel();

  const target = Math.max(0, top);
  const from = scrollY;
  const distance = Math.abs(target - from);
  if (instant || distance < 2 || prefersReducedMotion()) {
    scrollTo(0, target);
    return;
  }

  const duration = Math.min(MAX_DURATION, Math.max(MIN_DURATION, distance * 0.3));
  const started = performance.now();
  const step = (now: number): void => {
    const progress = Math.min(1, (now - started) / duration);
    scrollTo(0, from + (target - from) * easeOutCubic(progress));
    frame = progress < 1 ? requestAnimationFrame(step) : 0;
  };
  frame = requestAnimationFrame(step);
}
