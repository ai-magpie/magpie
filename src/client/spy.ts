import { $, $$, rafThrottle, scrollPadding, setState } from "./dom.ts";

/** 滚动高亮的对外接口：搜索模块用它接管头部标签与重测。 */
export interface Spy {
  /** 搜索统计变化时调用；空串表示回到“按分类显示”。 */
  setInfo(text: string): void;
  /** 过滤之后重新测量并定位（分类显隐会改变文档高度）。 */
  refresh(): void;
}

/**
 * 滚动高亮：跟随滚动更新「当前分类」，同步 rail 的 aria-current 与粘性导航的遮罩。
 * 搜索进行中时，头部标签优先显示搜索统计（由 setInfo 注入）。
 */
export function initSpy(): Spy {
  const hdr = $<HTMLElement>("[data-hdr]");
  const live = $<HTMLElement>("[data-live]");
  const railNav = $<HTMLElement>("[data-rail] nav");
  const railLinks = $$<HTMLAnchorElement>("[data-rail] a");
  const sections = $$<HTMLElement>("section[data-sec]");
  const titles = new Map<HTMLElement, HTMLHeadingElement | null>(
    sections.map((sec) => [sec, sec.querySelector("h2")])
  );
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let info = "";
  let line = 96;
  let current = "";
  let lastTitle: string | null = null;
  let lastOn: boolean | null = null;
  let railHold = 0;

  const syncRailMask = (): void => {
    if (!railNav) return;
    const max = railNav.scrollWidth - railNav.clientWidth;
    setState(railNav, "left", railNav.scrollLeft > 2);
    setState(railNav, "scrollable", max > 4 && railNav.scrollLeft < max - 2);
  };

  const measure = (): void => {
    /* 判定线与锚点补偿对齐：读 html 的 scroll-padding-top（解析与回退统一在 dom.ts）。
       移动端头部下方还压着一行 rail chips，锚点停在 118px 而头部只有 58px，
       用固定偏移会让「跳转后的那一节」永远不成为当前分类。 */
    line = scrollPadding() + 8;
    syncRailMask();
  };

  const holdRail = (): void => {
    railHold = performance.now() + 1200;
  };

  for (const type of ["wheel", "pointerdown", "touchstart"]) {
    railNav?.addEventListener(type, holdRail, { passive: true });
  }
  railNav?.addEventListener("scroll", syncRailMask, { passive: true });

  const scrollActiveIntoView = (force: boolean): void => {
    if (!railNav || railNav.scrollWidth <= railNav.clientWidth + 4) return;
    if (!force && performance.now() < railHold) return;
    const link = railLinks.find((item) => item.dataset.active === "true");
    if (!link) return;
    const navRect = railNav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const pad = 24;
    if (!force && linkRect.left >= navRect.left + pad && linkRect.right <= navRect.right - pad) {
      return;
    }
    const max = railNav.scrollWidth - railNav.clientWidth;
    const next = Math.min(max, Math.max(0, linkRect.left - navRect.left + railNav.scrollLeft - 40));
    if (!force && Math.abs(next - railNav.scrollLeft) <= 1) return;
    railNav.scrollTo({ left: next, behavior: reduceMotion.matches ? "instant" : "smooth" });
  };

  const spy = (): void => {
    let hit: HTMLElement | null = null;
    let real = false;
    for (const sec of sections) {
      if (sec.hidden) continue;
      if (sec.getBoundingClientRect().top <= line) {
        hit = sec;
        real = true;
      }
    }
    if (!hit) hit = sections.find((sec) => !sec.hidden) ?? null;

    const doc = document.documentElement;
    if (
      doc.scrollHeight > innerHeight + 8 &&
      Math.ceil(innerHeight + scrollY) >= doc.scrollHeight - 2
    ) {
      const visible = sections.filter((sec) => !sec.hidden);
      if (visible.length > 0) hit = visible[visible.length - 1]!;
    }

    const id = hit ? (hit.dataset.sec ?? "") : "";
    if (id !== current) {
      current = id;
      for (const link of railLinks) {
        const on = link.dataset.sec === id;
        setState(link, "active", on);
        if (on) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
      /* active 改动会改字号/字重，紧接着量 rail 几何会触发强制同步布局；
         放到下一帧再量，读到的就是已排好版的结果。 */
      requestAnimationFrame(() => scrollActiveIntoView(false));
    }

    const title = info || (real && hit ? (titles.get(hit)?.textContent ?? "") : "");
    if (title !== lastTitle) {
      if (live) live.textContent = title;
      lastTitle = title;
    }
    const on = title !== "";
    if (on !== lastOn) {
      setState(live, "on", on);
      setState(hdr, "running", on);
      lastOn = on;
    }
  };

  const frame = rafThrottle(() => {
    /* 先读后写：spy 要量区块位置，先把 scrolled 写进 DOM 会逼出一次强制同步布局。 */
    const scrolled = scrollY > 8;
    spy();
    setState(hdr, "scrolled", scrolled);
    /* 同步到根元素，便于让移动端筛选条与顶栏一起切换实色背景 */
    document.documentElement.toggleAttribute("data-scrolled", scrolled);
  });

  addEventListener("scroll", frame, { passive: true });
  /* 拖拽窗口时 resize 逐事件触发，而 measure() 每次都要读 getComputedStyle（强制同步布局）：
     并入 rafThrottle 每帧只量一次，scrollActiveIntoView(true) 顺延到同一帧。
     注册顺序在 frame() 之前，一帧内仍是 measure → spy 的先读后写次序。 */
  const reflow = rafThrottle(() => {
    measure();
    scrollActiveIntoView(true);
  });
  addEventListener("resize", () => {
    reflow();
    frame();
  });

  measure();
  frame();
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      measure();
      spy();
    });
  }

  return {
    setInfo(text: string) {
      info = text;
      frame();
    },
    refresh() {
      measure();
      frame();
    }
  };
}
