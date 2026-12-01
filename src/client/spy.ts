import { siteCatalog } from "./catalog.ts";
import { $, rafThrottle, scrollPadding, setState } from "./dom.ts";

export interface Spy {
  setInfo(text: string): void;
  refresh(): void;
}

/** 滚动高亮：更新当前分类、rail aria-current 与遮罩；搜索时头部优先显示统计。 */
export function initSpy(): Spy {
  const hdr = $<HTMLElement>("[data-hdr]");
  const live = $<HTMLElement>("[data-live]");
  const { sections, h2ById, railLinks, railNav } = siteCatalog();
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
    /* 判定线读 html 的 scroll-padding-top：移动端还压着一行 rail，固定偏移会错 */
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
      /* active 改动会改字重，下一帧再量避免强制同步布局 */
      requestAnimationFrame(() => scrollActiveIntoView(false));
    }

    const title = info || (real && hit ? (h2ById.get(id)?.textContent ?? "") : "");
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
    /* 先读后写，避免强制同步布局 */
    const scrolled = scrollY > 8;
    spy();
    setState(hdr, "scrolled", scrolled);
    document.documentElement.toggleAttribute("data-scrolled", scrolled);
  });

  addEventListener("scroll", frame, { passive: true });
  /* resize 并入 rafThrottle，每帧只量一次；注册在 frame() 前保持先读后写 */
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
